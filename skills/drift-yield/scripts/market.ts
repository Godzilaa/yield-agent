import { Connection, Keypair, PublicKey } from "@solana/web3.js";
import {
  DriftClient,
  User,
  PerpMarkets,
  getMarketOrderParams,
  PositionDirection,
  calculateBidAskPrice,
  convertToNumber,
  PRICE_PRECISION,
  BASE_PRECISION,
  QUOTE_PRECISION,
} from "@drift-labs/sdk";
import { BN } from "bn.js";
import { getRiskConfig } from "../../../configs/settings.js";

const DRIFT_PROGRAM_ID = new PublicKey("ioPLPPRsMRg2sT5kiL5RM4QUQaRd4SkFMhcXEkeJQWp");
const USDC_MINT = new PublicKey("EPjFWdd5AufqSSqeM2qN1xzybapC8DH4F9pED1LW1NFX");

export interface MarketInfo {
  symbol: string;
  bid: number;
  ask: number;
  lastPrice: number;
  fundingRate: number;
  openInterest: number;
  longPct: number;
  shortPct: number;
  rsi: number;
  sma20: number;
  volatility: number;
}

export interface PositionInfo {
  market: string;
  direction: "long" | "short";
  size: number;
  entryPrice: number;
  currentPrice: number;
  unrealizedPnL: number;
  leverage: number;
  liquidationPrice: number;
  marginUsed: number;
  openedAt: number;
}

export async function createDriftClient(connection: Connection, wallet: Keypair): Promise<DriftClient> {
  const client = new DriftClient({
    connection,
    wallet,
    programID: DRIFT_PROGRAM_ID,
    accountSubscription: { type: "websocket", resubTimeoutMs: 10000 },
  });
  await client.subscribe();
  return client;
}

export async function initializeUser(client: DriftClient, wallet: PublicKey): Promise<{ exists: boolean; needsDeposit: boolean }> {
  const userAccountPublicKey = await client.getUserAccountPublicKey(wallet);
  const accountInfo = await client.connection.getAccountInfo(userAccountPublicKey);
  const exists = accountInfo !== null;

  if (!exists) {
    return { exists: false, needsDeposit: true };
  }

  const user = new User({
    driftClient: client,
    userAccountPublicKey,
    accountSubscription: { type: "websocket", resubTimeoutMs: 10000 },
  });
  await user.subscribe();

  const totalCollateral = convertToNumber(user.getTotalCollateral() ?? new BN(0), QUOTE_PRECISION);
  return { exists: true, needsDeposit: totalCollateral < 10 };
}

export async function depositCollateral(client: DriftClient, amount: number): Promise<string> {
  const { getAssociatedTokenAddress } = await import("@solana/spl-token");
  const usdcAta = await getAssociatedTokenAddress(USDC_MINT, client.wallet.publicKey);
  const depositAmount = new BN(amount * 1_000_000).mul(QUOTE_PRECISION);
  return client.initializeUserAccountAndDepositCollateral(depositAmount, usdcAta);
}

export async function getMarketData(client: DriftClient, symbol: string, env: "mainnet-beta" | "devnet" = "mainnet-beta"): Promise<MarketInfo> {
  const markets = PerpMarkets[env];
  const market = markets.find((m) => m.baseAssetSymbol === symbol);
  if (!market) throw new Error(`Market ${symbol} not found`);

  const subscriber = (client as any).accountSubscriber as any;
  const perpData = subscriber?.perpMarketAccountSubscribers?.get(market.marketIndex)?.dataAndSlot?.data;
  
  if (!perpData) {
    return {
      symbol,
      bid: 0,
      ask: 0,
      lastPrice: 0,
      fundingRate: 0,
      openInterest: 0,
      longPct: 50,
      shortPct: 50,
      rsi: 50,
      sma20: 0,
      volatility: 0,
    };
  }
  
  const oracleData = client.getOracleDataForPerpMarket(market.marketIndex);
  const [bid, ask] = calculateBidAskPrice(perpData.amm, oracleData);

  const bidPrice = convertToNumber(bid, PRICE_PRECISION);
  const askPrice = convertToNumber(ask, PRICE_PRECISION);
  const lastPrice = convertToNumber(oracleData.price, PRICE_PRECISION);
  const fundingRate = convertToNumber(perpData.amm.lastFundingRate, new BN(1_000_000)) * 100;

  const longOi = convertToNumber(perpData.amm.baseAssetAmountLong, BASE_PRECISION);
  const shortOi = convertToNumber(perpData.amm.baseAssetAmountShort, BASE_PRECISION);
  const totalOi = longOi + shortOi;
  const longPct = totalOi > 0 ? (longOi / totalOi) * 100 : 50;

  return {
    symbol,
    bid: bidPrice,
    ask: askPrice,
    lastPrice,
    fundingRate,
    openInterest: totalOi,
    longPct,
    shortPct: 100 - longPct,
    rsi: 50,
    sma20: bidPrice,
    volatility: 0,
  };
}

export async function getPositions(client: DriftClient): Promise<PositionInfo[]> {
  try {
    const userAccountPublicKey = await client.getUserAccountPublicKey();
    if (!userAccountPublicKey) return [];
    const user = new User({
      driftClient: client,
      userAccountPublicKey,
      accountSubscription: { type: "websocket", resubTimeoutMs: 10000 },
    });
    await user.subscribe();

    const positions: PositionInfo[] = [];
    const perpPositions = user.getPerpPositions();
    const markets = PerpMarkets["mainnet-beta"];

    for (const pos of perpPositions) {
      if (pos.baseAssetAmount.isZero()) continue;
      const market = markets.find((m) => m.marketIndex === pos.marketIndex);
      if (!market) continue;

      const perpData = (client as any).accountSubscriber?.perpMarketAccountSubscribers?.get(pos.marketIndex)?.dataAndSlot?.data;
      if (!perpData) continue;
      const oracleData = client.getOracleDataForPerpMarket(pos.marketIndex);
      const [bid] = calculateBidAskPrice(perpData.amm, oracleData);
      const currentPrice = convertToNumber(bid, PRICE_PRECISION);
      const entryNotional = convertToNumber(pos.openOrdersCost.abs(), QUOTE_PRECISION);
      const entryPrice = pos.baseAssetAmount.isZero()
        ? 0
        : entryNotional / convertToNumber(pos.baseAssetAmount.abs(), BASE_PRECISION);

      positions.push({
        market: market.baseAssetSymbol,
        direction: pos.direction === PositionDirection.LONG ? "long" : "short",
        size: convertToNumber(pos.baseAssetAmount.abs(), BASE_PRECISION),
        entryPrice,
        currentPrice,
        unrealizedPnL: convertToNumber(pos.unsettledPnl, QUOTE_PRECISION),
        leverage: entryNotional / (convertToNumber(pos.totalCollateral, QUOTE_PRECISION) || 1),
        liquidationPrice: 0,
        marginUsed: convertToNumber(pos.openOrdersCost.abs(), QUOTE_PRECISION),
        openedAt: pos.openedTs.toNumber(),
      });
    }

    return positions;
  } catch {
    return [];
  }
}

export async function getTotalCollateral(client: DriftClient): Promise<number> {
  try {
    const userAccountPublicKey = await client.getUserAccountPublicKey();
    if (!userAccountPublicKey) return 0;
    const user = new User({
      driftClient: client,
      userAccountPublicKey,
      accountSubscription: { type: "websocket", resubTimeoutMs: 10000 },
    });
    await user.subscribe();
    return convertToNumber(user.getTotalCollateral() ?? new BN(0), QUOTE_PRECISION);
  } catch {
    return 0;
  }
}
