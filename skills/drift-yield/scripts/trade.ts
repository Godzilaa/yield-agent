import { Connection, Keypair, PublicKey } from "@solana/web3.js";
import {
  DriftClient,
  User,
  getMarketOrderParams,
  PositionDirection,
  convertToNumber,
  BASE_PRECISION,
  PRICE_PRECISION,
  QUOTE_PRECISION,
  BulkAccountLoader,
} from "@drift-labs/sdk";
import { BN } from "bn.js";
import { getRiskConfig } from "../../configs/settings.js";
import { createDriftClient } from "./market.js";

const DRIFT_PROGRAM_ID = new PublicKey("ioPLPPRsMRg2sT5kiL5RM4QUQaRd4SkFMhcXEkeJQWp");

export interface TradeResult {
  success: boolean;
  signature?: string;
  direction?: "long" | "short";
  size?: number;
  leverage?: number;
  message: string;
  error?: string;
}

export interface TradeParams {
  connection: Connection;
  wallet: Keypair;
  symbol: string;
  direction: "long" | "short";
  sizeInSol: number;
  leverage: number;
  orderType?: "market" | "limit";
  limitPrice?: number;
}

export async function openPosition(params: TradeParams): Promise<TradeResult> {
  const { connection, wallet, symbol, direction, sizeInSol, leverage, orderType = "market", limitPrice } = params;
  const riskConfig = getRiskConfig();

  if (leverage > riskConfig.maxLeverage) {
    return {
      success: false,
      message: `Leverage ${leverage}x exceeds max ${riskConfig.maxLeverage}x`,
      error: "LEVERAGE_EXCEEDED",
    };
  }

  try {
    const client = await createDriftClient(connection, wallet);
    const { PerpMarkets } = await import("@drift-labs/sdk");
    const markets = PerpMarkets["mainnet-beta"];
    const market = markets.find((m) => m.baseAssetSymbol === symbol);
    if (!market) {
      return { success: false, message: `Market ${symbol} not found`, error: "MARKET_NOT_FOUND" };
    }

    const userAccountPublicKey = await client.getUserAccountPublicKey();
    const user = new User({
      driftClient: client,
      userAccountPublicKey,
      accountSubscription: { type: "polling", accountLoader: (client as any).bulkAccountLoader },
    });
    await user.subscribe();

    const totalCollateral = convertToNumber(user.getTotalCollateral() ?? new BN(0), QUOTE_PRECISION);
    const riskCheck = await validateRisk(totalCollateral, sizeInSol, leverage, riskConfig);
    if (!riskCheck.allowed) {
      return { success: false, message: riskCheck.reason || "Risk check failed", error: "RISK_CHECK_FAILED" };
    }

    const orderParams = getMarketOrderParams({
      baseAssetAmount: new BN(sizeInSol * 1e9),
      direction: direction === "long" ? PositionDirection.LONG : PositionDirection.SHORT,
      marketIndex: market.marketIndex,
      orderType,
      price: limitPrice ? new BN(Math.floor(limitPrice * PRICE_PRECISION)) : undefined,
      leverage,
    });

    const signature = await client.placePerpOrder(orderParams);
    await client.connection.confirmTransaction(signature, { timeout: 30000 });

    return {
      success: true,
      signature,
      direction,
      size: sizeInSol,
      leverage,
      message: `Opened ${direction.toUpperCase()} ${sizeInSol} SOL @ ${leverage}x leverage on ${symbol}-PERP. Tx: ${signature.slice(0, 16)}...`,
    };
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    return { success: false, message: `Trade failed: ${msg}`, error: msg };
  }
}

export async function closePosition(
  connection: Connection,
  wallet: Keypair,
  symbol: string
): Promise<TradeResult> {
  try {
    const client = await createDriftClient(connection, wallet);
    const { PerpMarkets } = await import("@drift-labs/sdk");
    const markets = PerpMarkets["mainnet-beta"];
    const market = markets.find((m) => m.baseAssetSymbol === symbol);
    if (!market) {
      return { success: false, message: `Market ${symbol} not found`, error: "MARKET_NOT_FOUND" };
    }

    const userAccountPublicKey = await client.getUserAccountPublicKey();
    const user = new User({
      driftClient: client,
      userAccountPublicKey,
      accountSubscription: { type: "polling", accountLoader: (client as any).bulkAccountLoader },
    });
    await user.subscribe();

    const position = user.getPerpPosition(market.marketIndex);
    if (!position || position.baseAssetAmount.isZero()) {
      return { success: false, message: `No open position on ${symbol}`, error: "NO_POSITION" };
    }

    const closeDirection = position.direction === PositionDirection.LONG
      ? PositionDirection.SHORT
      : PositionDirection.LONG;

    const orderParams = getMarketOrderParams({
      baseAssetAmount: position.baseAssetAmount.abs(),
      direction: closeDirection,
      marketIndex: market.marketIndex,
      orderType: "market",
    });

    const signature = await client.placePerpOrder(orderParams);
    await client.connection.confirmTransaction(signature, { timeout: 30000 });

    return {
      success: true,
      signature,
      message: `Closed ${symbol} position. Tx: ${signature.slice(0, 16)}...`,
    };
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    return { success: false, message: `Close failed: ${msg}`, error: msg };
  }
}

export async function reducePosition(
  connection: Connection,
  wallet: Keypair,
  symbol: string,
  reducePercent: number
): Promise<TradeResult> {
  try {
    const client = await createDriftClient(connection, wallet);
    const { PerpMarkets } = await import("@drift-labs/sdk");
    const markets = PerpMarkets["mainnet-beta"];
    const market = markets.find((m) => m.baseAssetSymbol === symbol);
    if (!market) {
      return { success: false, message: `Market ${symbol} not found`, error: "MARKET_NOT_FOUND" };
    }

    const userAccountPublicKey = await client.getUserAccountPublicKey();
    const user = new User({
      driftClient: client,
      userAccountPublicKey,
      accountSubscription: { type: "polling", accountLoader: (client as any).bulkAccountLoader },
    });
    await user.subscribe();

    const position = user.getPerpPosition(market.marketIndex);
    if (!position || position.baseAssetAmount.isZero()) {
      return { success: false, message: `No open position on ${symbol}`, error: "NO_POSITION" };
    }

    const currentSize = convertToNumber(position.baseAssetAmount.abs(), BASE_PRECISION);
    const reduceSize = currentSize * reducePercent;
    const closeDirection = position.direction === PositionDirection.LONG
      ? PositionDirection.SHORT
      : PositionDirection.LONG;

    const orderParams = getMarketOrderParams({
      baseAssetAmount: new BN(reduceSize * 1e9),
      direction: closeDirection,
      marketIndex: market.marketIndex,
      orderType: "market",
    });

    const signature = await client.placePerpOrder(orderParams);
    await client.connection.confirmTransaction(signature, { timeout: 30000 });

    return {
      success: true,
      signature,
      message: `Reduced ${symbol} position by ${(reducePercent * 100).toFixed(0)}%. Tx: ${signature.slice(0, 16)}...`,
    };
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    return { success: false, message: `Reduce failed: ${msg}`, error: msg };
  }
}

export async function validateRisk(
  totalCollateral: number,
  sizeInSol: number,
  leverage: number,
  riskConfig: ReturnType<typeof getRiskConfig>
): Promise<{ allowed: boolean; reason?: string }> {
  if (totalCollateral < riskConfig.minCollateralUsdc) {
    return { allowed: false, reason: `Collateral $${totalCollateral.toFixed(2)} below minimum $${riskConfig.minCollateralUsdc}` };
  }
  if (leverage > riskConfig.maxLeverage) {
    return { allowed: false, reason: `Leverage ${leverage}x > max ${riskConfig.maxLeverage}x` };
  }
  return { allowed: true };
}
