import { Connection, Keypair, PublicKey } from '@solana/web3.js';
import { PerpMarkets, calculateBidAskPrice, convertToNumber, PRICE_PRECISION, getMarketOrderParams, PositionDirection, BN, BASE_PRECISION, QUOTE_PRECISION } from '@drift-labs/sdk';
import { RiskConfig } from '../../lib/types.js';
import { clamp } from '../../lib/utils.js';

export interface PerpClawContext {
  connection: Connection;
  wallet: Keypair;
  driftClient: any;
  marketIndex: number;
  symbol: string;
  riskConfig: RiskConfig;
}

export async function getPriceData(connection: Connection, marketIndex: number, env: 'mainnet-beta' | 'devnet' = 'mainnet-beta') {
  const { calculateBidAskPrice } = await import('@drift-labs/sdk');
  const { convertToNumber } = await import('@drift-labs/sdk');
  const perpMarket = null;
  const oracleData = null;
  const [bid, ask] = calculateBidAskPrice(perpMarket?.amm, oracleData);
  return {
    bid: convertToNumber(bid, PRICE_PRECISION),
    ask: convertToNumber(ask, PRICE_PRECISION),
  };
}

export async function checkDriftAccount(connection: Connection, wallet: PublicKey, driftClient: any) {
  const { User } = await import('@drift-labs/sdk');
  const user = new User({
    driftClient: driftClient,
    userAccountPublicKey: await driftClient.getUserAccountPublicKey(),
  });
  const exists = await user.exists();
  return exists;
}

export function validateTrade(size: number, leverage: number, collateral: number, riskConfig: RiskConfig): { valid: boolean; reason?: string } {
  if (leverage > riskConfig.maxLeverage) {
    return { valid: false, reason: `Leverage ${leverage}x exceeds max ${riskConfig.maxLeverage}x` };
  }
  if (size * leverage > collateral * riskConfig.maxPositionPct) {
    return { valid: false, reason: `Position size exceeds ${(riskConfig.maxPositionPct * 100).toFixed(0)}% of collateral` };
  }
  return { valid: true };
}

export async function placeMarketOrder(driftClient: any, marketIndex: number, direction: 'long' | 'short', size: number, leverage: number = 1) {
  const params = getMarketOrderParams({
    baseAssetAmount: new BN(size).mul(BASE_PRECISION),
    direction: direction === 'long' ? PositionDirection.LONG : PositionDirection.SHORT,
    marketIndex,
    orderType: 'market',
    leverage: leverage > 1 ? leverage : undefined,
  });
  return driftClient.placePerpOrder(params);
}

export async function placeLimitOrder(driftClient: any, marketIndex: number, direction: 'long' | 'short', size: number, price: number, leverage: number = 1) {
  const params = getMarketOrderParams({
    baseAssetAmount: new BN(size).mul(BASE_PRECISION),
    direction: direction === 'long' ? PositionDirection.LONG : PositionDirection.SHORT,
    marketIndex,
    orderType: 'limit',
    price: new BN(Math.floor(price * PRICE_PRECISION)),
    leverage: leverage > 1 ? leverage : undefined,
  });
  return driftClient.placePerpOrder(params);
}

export async function cancelAllOrders(driftClient: any, marketIndex: number) {
  return driftClient.cancelAllOrders(marketIndex);
}

export async function reducePosition(driftClient: any, marketIndex: number, reduceSize: number) {
  const { User } = await import('@drift-labs/sdk');
  const user = new User({
    driftClient: driftClient,
    userAccountPublicKey: await driftClient.getUserAccountPublicKey(),
  });
  await user.subscribe();
  const position = user.getPerpPosition(marketIndex);
  if (!position || position.baseAssetAmount.isZero()) return '';

  const currentSize = convertToNumber(position.baseAssetAmount.abs(), BASE_PRECISION);
  const closeSize = Math.min(reduceSize, currentSize);

  const direction = position.direction === PositionDirection.LONG
    ? PositionDirection.SHORT
    : PositionDirection.LONG;

  const params = getMarketOrderParams({
    baseAssetAmount: new BN(closeSize).mul(BASE_PRECISION),
    direction,
    marketIndex,
    orderType: 'market',
  });
  return driftClient.placePerpOrder(params);
}
