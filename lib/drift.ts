import { Connection, Keypair, PublicKey, TransactionInstruction } from '@solana/web3.js';
import { DriftClient, User, PerpMarkets, getMarketOrderParams, PositionDirection, calculateBidAskPrice, calculateEstimatedPerpEntryPrice, convertToNumber, PRICE_PRECISION, BASE_PRECISION, QUOTE_PRECISION } from '@drift-labs/sdk';
import { JupiterClient } from '@drift-labs/sdk';
import BN from 'bn.js';
import { RiskConfig, MarketData, PositionInfo } from './types.js';

const sdkConfig = {
  DRIFT_PROGRAM_ID: new PublicKey(process.env.DRIFT_PROGRAM_ID!),
  USDC_MINT_ADDRESS: 'EPjFWdd5AufqSSqeM2qN1xzybapC8DH4F9pED1LW1Nfx',
  USDC_MINT: new PublicKey('EPjFWdd5AufqSSqeM2qN1xzybapC8DH4F9pED1LW1Nfx'),
};

export async function getDriftClient(wallet: Keypair, rpcUrl: string) {
  const connection = new Connection(rpcUrl, 'confirmed');
  const driftPublicKey = sdkConfig.DRIFT_PROGRAM_ID;

  const { DriftClient } = await import('@drift-labs/sdk');
  const { BulkAccountLoader } = await import('@drift-labs/sdk');

  const bulkAccountLoader = new BulkAccountLoader(connection, 'confirmed', 1000);
  const driftClient = new DriftClient({
    connection,
    wallet,
    programID: driftPublicKey,
    accountSubscription: { type: 'polling', accountLoader: bulkAccountLoader },
  });

  await driftClient.subscribe();
  return driftClient;
}

export async function getUser(client: DriftClient, wallet: PublicKey) {
  const { User } = await import('@drift-labs/sdk');
  const user = new User({
    driftClient: client,
    userAccountPublicKey: await client.getUserAccountPublicKey(),
    accountSubscription: { type: 'polling', accountLoader: (client as any).bulkAccountLoader },
  });
  await user.subscribe();
  return user;
}

export async function initializeUserAccount(client: DriftClient, depositAmountUsdc: number) {
  const { getTokenAddress } = await import('./utils.js');
  const usdcTokenAddress = await getTokenAddress(sdkConfig.USDC_MINT_ADDRESS, client.wallet.publicKey.toString());
  const depositAmount = new BN(depositAmountUsdc).mul(QUOTE_PRECISION);
  const signature = await client.initializeUserAccountAndDepositCollateral(depositAmount, usdcTokenAddress);
  return signature;
}

export async function getPerpMarketIndex(symbol: string, env: 'mainnet-beta' | 'devnet' = 'mainnet-beta') {
  const markets = PerpMarkets[env];
  const market = markets.find(m => m.baseAssetSymbol === symbol);
  if (!market) throw new Error(`Market ${symbol} not found`);
  return market.marketIndex;
}

export async function getMarketPrice(client: DriftClient, marketIndex: number): Promise<{ bid: number; ask: number; last: number }> {
  const { calculateBidAskPrice, convertToNumber } = await import('@drift-labs/sdk');
  const perpMarket = client.getPerpMarketAccount(marketIndex);
  const oracleData = client.getOracleDataForPerpMarket(marketIndex);
  const [bid, ask] = calculateBidAskPrice(perpMarket.amm, oracleData);
  return {
    bid: convertToNumber(bid, PRICE_PRECISION),
    ask: convertToNumber(ask, PRICE_PRECISION),
    last: convertToNumber(oracleData.price, PRICE_PRECISION),
  };
}

export async function getMarketData(client: DriftClient, marketIndex: number, symbol: string): Promise<MarketData> {
  const perpMarket = client.getPerpMarketAccount(marketIndex);
  const oracleData = client.getOracleDataForPerpMarket(marketIndex);
  const [bid, ask] = calculateBidAskPrice(perpMarket.amm, oracleData);

  const bidPrice = convertToNumber(bid, PRICE_PRECISION);
  const askPrice = convertToNumber(ask, PRICE_PRECISION);
  const lastPrice = convertToNumber(oracleData.price, PRICE_PRECISION);

  const fundingRate = convertToNumber(perpMarket.amm.lastFundingRate, new BN(1_000_000)) * 100;
  const openInterest = convertToNumber(perpMarket.amm.baseAssetAmountShort.add(perpMarket.amm.baseAssetAmountLong), BASE_PRECISION);

  const longOi = convertToNumber(perpMarket.amm.baseAssetAmountLong, BASE_PRECISION);
  const shortOi = convertToNumber(perpMarket.amm.baseAssetAmountShort, BASE_PRECISION);
  const totalOi = longOi + shortOi;
  const longPct = totalOi > 0 ? (longOi / totalOi) * 100 : 50;
  const shortPct = totalOi > 0 ? (shortOi / totalOi) * 100 : 50;

  return {
    symbol,
    bid: bidPrice,
    ask: askPrice,
    lastPrice,
    fundingRate,
    openInterest,
    longPct,
    shortPct,
    sma20: bidPrice,
    sma50: bidPrice,
    rsi: 50,
    volatility: convertToNumber(perpMarket.amm.historicalOracleData.result.mapOracleLastPrice, PRICE_PRECISION) || 0,
  };
}

export async function openPosition(
  client: DriftClient,
  marketIndex: number,
  direction: 'long' | 'short',
  amount: number,
  leverage: number = 1,
  orderType: 'market' | 'limit' = 'market',
  limitPrice?: number
): Promise<string> {
  const baseAmount = new BN(amount).mul(BASE_PRECISION);
  const params = getMarketOrderParams({
    baseAssetAmount: baseAmount,
    direction: direction === 'long' ? PositionDirection.LONG : PositionDirection.SHORT,
    marketIndex,
    orderType: orderType === 'limit' ? 'limit' : 'market',
    price: limitPrice ? new BN(Math.floor(limitPrice * PRICE_PRECISION)) : undefined,
    leverage: leverage > 1 ? leverage : undefined,
  });
  return client.placePerpOrder(params);
}

export async function closePosition(client: DriftClient, marketIndex: number): Promise<string> {
  const user = await getUser(client, client.wallet.publicKey);
  const position = user.getPerpPosition(marketIndex);
  if (!position) return '';

  const currentPosition = position.baseAssetAmount;
  const direction = position.direction === PositionDirection.LONG
    ? PositionDirection.SHORT
    : PositionDirection.LONG;

  const closeParams = getMarketOrderParams({
    baseAssetAmount: currentPosition.abs(),
    direction,
    marketIndex,
    orderType: 'market',
  });

  return client.placePerpOrder(closeParams);
}

export async function getOpenPositions(client: DriftClient): Promise<PositionInfo[]> {
  const { User } = await import('@drift-labs/sdk');
  const { convertToNumber } = await import('@drift-labs/sdk');
  const user = new User({
    driftClient: client,
    userAccountPublicKey: await client.getUserAccountPublicKey(),
    accountSubscription: { type: 'polling', accountLoader: (client as any).bulkAccountLoader },
  });
  await user.subscribe();

  const positions: PositionInfo[] = [];
  const perpPositions = user.getPerpPositions();
  const markets = PerpMarkets['mainnet-beta'];

  for (const pos of perpPositions) {
    if (pos.baseAssetAmount.isZero()) continue;
    const market = markets.find(m => m.marketIndex === pos.marketIndex);
    if (!market) continue;

    const perpMarket = client.getPerpMarketAccount(pos.marketIndex);
    const oracleData = client.getOracleDataForPerpMarket(pos.marketIndex);
    const [bid, ask] = calculateBidAskPrice(perpMarket.amm, oracleData);
    const currentPrice = convertToNumber(bid, PRICE_PRECISION);

    positions.push({
      market: market.baseAssetSymbol,
      direction: pos.direction === PositionDirection.LONG ? 'long' : 'short',
      size: convertToNumber(pos.baseAssetAmount.abs(), BASE_PRECISION),
      entryPrice: convertToNumber(pos.openOrdersCost, QUOTE_PRECISION) / convertToNumber(pos.baseAssetAmount.abs(), BASE_PRECISION),
      currentPrice,
      unrealizedPnL: convertToNumber(pos.unsettledPnl, QUOTE_PRECISION),
      leverage: convertToNumber(pos.openOrdersCost.abs(), QUOTE_PRECISION) / convertToNumber(pos.baseAssetAmount.abs(), BASE_PRECISION),
      openedAt: pos.openedTs.toNumber(),
      orderId: pos.orderId.toString(),
    });
  }

  return positions;
}

export async function getTotalCollateral(client: DriftClient): Promise<number> {
  const { convertToNumber } = await import('@drift-labs/sdk');
  const netValue = convertToNumber(client.getUser()?.getTotalCollateral() ?? new BN(0), QUOTE_PRECISION);
  return netValue;
}

export async function checkRiskLimits(positions: PositionInfo[], config: RiskConfig, dailyPnL: number): Promise<{ allowed: boolean; reason?: string }> {
  if (dailyPnL <= config.circuitBreaker) {
    return { allowed: false, reason: 'CIRCUIT_BREAKER: Daily loss exceeds threshold' };
  }

  if (dailyPnL < config.maxDailyLoss) {
    return { allowed: false, reason: 'MAX_DAILY_LOSS: Risk limit exceeded' };
  }

  const totalPositionValue = positions.reduce((sum, p) => sum + p.size * p.currentPrice, 0);
  if (positions.length >= config.maxConcurrentPositions) {
    return { allowed: false, reason: 'MAX_POSITIONS: Too many open positions' };
  }

  for (const pos of positions) {
    if (pos.unrealizedPnL < -(pos.size * pos.currentPrice * config.autoSlPct)) {
      return { allowed: false, reason: `STOP_LOSS: Position ${pos.market} hit stop-loss` };
    }
  }

  return { allowed: true };
}
