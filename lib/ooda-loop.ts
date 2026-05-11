import { Connection, Keypair, PublicKey } from "@solana/web3.js";
import { getMarketData, getPositions, getTotalCollateral, createDriftClient } from "../skills/drift-yield/scripts/market.js";
import { openPosition, closePosition } from "../skills/drift-yield/scripts/trade.js";
import { getReflectBalances } from "../skills/reflect-yield/scripts/balance.js";
import { compoundYield } from "../skills/reflect-yield/scripts/compound.js";
import { getRiskConfig, getLoopConfig } from "../configs/settings.js";
import { RiskConfig, MarketData, PositionInfo, Decision, AgentState, ReflectBalance } from "./types.js";
import { clamp, formatUsd, formatPct } from "./utils.js";

const STRATEGIES = {
  shark: {
    name: "Shark",
    tpPct: 0.03,
    slPct: 0.05,
    leverage: 5,
    minConfidence: 0.65,
  },
  wolf: {
    name: "Wolf",
    tpPct: 0.05,
    slPct: 0.03,
    leverage: 3,
    minConfidence: 0.70,
  },
  grid: {
    name: "Grid",
    tpPct: 0.02,
    slPct: 0.07,
    leverage: 2,
    minConfidence: 0.60,
  },
} as const;

export interface OODAContext {
  connection: Connection;
  wallet: Keypair;
  strategy: "shark" | "wolf" | "grid";
  intervalMs: number;
  dryRun: boolean;
  autoCompound: boolean;
}

export class OODALoop {
  private ctx: OODAContext;
  private state: AgentState;
  private riskConfig: RiskConfig;
  private client: any;
  private marketIndex: number = 0;
  private lastMarketData: MarketData | null = null;
  private lastBalances: ReflectBalance | null = null;
  private lastPositions: PositionInfo[] = [];
  private cycleCount: number = 0;

  constructor(ctx: OODAContext) {
    this.ctx = ctx;
    this.riskConfig = getRiskConfig();
    this.state = {
      initialized: false,
      walletPubkey: ctx.wallet.publicKey.toString(),
      totalDeposited: 0,
      totalPnL: 0,
      dailyPnL: 0,
      openPositions: [],
      lastTradeTime: 0,
      lastCompoundTime: 0,
      dailyLossHits: 0,
      circuitBreakerTriggered: false,
      errors: [],
    };
  }

  async initialize(): Promise<void> {
    console.log(`[${ts()}] [INIT] AutoYield Agent starting...`);
    this.client = await createDriftClient(this.ctx.connection, this.ctx.wallet);
    await new Promise(r => setTimeout(r, 3000));
    const { PerpMarkets } = await import("@drift-labs/sdk");
    const market = PerpMarkets["mainnet-beta"].find((m) => m.baseAssetSymbol === "SOL");
    this.marketIndex = market?.marketIndex ?? 0;
    this.state.initialized = true;
    console.log(`[${ts()}] [INIT] Ready. Wallet: ${this.state.walletPubkey} | Strategy: ${this.ctx.strategy.toUpperCase()}`);
  }

  async observe(): Promise<{
    marketData: MarketData;
    positions: PositionInfo[];
    reflectBalances: ReflectBalance;
    totalCollateral: number;
  }> {
    const [marketData, positions, reflectBalances, totalCollateral] = await Promise.all([
      getMarketData(this.client, "SOL"),
      getPositions(this.client),
      getReflectBalances(this.ctx.connection, this.ctx.wallet.publicKey),
      getTotalCollateral(this.client),
    ]);

    this.lastMarketData = marketData;
    this.lastPositions = positions;
    this.lastBalances = reflectBalances;
    this.state.openPositions = positions;
    this.state.totalDeposited = totalCollateral;

    const pnl = positions.reduce((s, p) => s + p.unrealizedPnL, 0);
    this.state.dailyPnL = pnl;

    console.log(
      `[${ts()}] [OBSERVE] SOL: $${marketData.lastPrice.toFixed(2)} | ` +
      `Funding: ${marketData.fundingRate >= 0 ? "+" : ""}${marketData.fundingRate.toFixed(4)}% | ` +
      `Long: ${marketData.longPct.toFixed(1)}% | ` +
      `Positions: ${positions.length} | ` +
      `USDC+: ${formatUsd(reflectBalances.usdcPlus)} | ` +
      `Drift: ${formatUsd(totalCollateral)} | ` +
      `PnL: ${formatUsd(pnl)}`
    );

    return { marketData, positions, reflectBalances, totalCollateral };
  }

  orient(marketData: MarketData, positions: PositionInfo[]): {
    signal: "bullish" | "bearish" | "neutral";
    confidence: number;
    reason: string;
  } {
    const strategy = STRATEGIES[this.ctx.strategy];
    const trend = marketData.lastPrice > marketData.sma20 ? "above_sma20" : "below_sma20";
    const fundingNegative = marketData.fundingRate < 0;
    const longDominance = marketData.longPct > 60;
    const shortDominance = marketData.longPct < 40;

    switch (this.ctx.strategy) {
      case "shark": {
        if (marketData.lastPrice > marketData.sma20 * 1.02 && marketData.rsi > 60 && !longDominance) {
          return {
            signal: "bullish",
            confidence: 0.80,
            reason: `Breakout above SMA20, RSI ${marketData.rsi.toFixed(0)}, short squeeze likely`,
          };
        }
        if (fundingNegative && !longDominance) {
          return {
            signal: "bullish",
            confidence: 0.70,
            reason: `Negative funding (longs pay shorts), short dominance ${marketData.longPct.toFixed(0)}%`,
          };
        }
        return { signal: "neutral", confidence: 0.50, reason: `No momentum signal. ${trend}, RSI ${marketData.rsi.toFixed(0)}` };
      }

      case "wolf": {
        if (marketData.rsi > 70 && longDominance) {
          return {
            signal: "bearish",
            confidence: 0.78,
            reason: `RSI overbought ${marketData.rsi.toFixed(0)}, long dominance ${marketData.longPct.toFixed(0)}%`,
          };
        }
        if (marketData.rsi < 30 && fundingNegative) {
          return {
            signal: "bullish",
            confidence: 0.75,
            reason: `RSI oversold ${marketData.rsi.toFixed(0)}, negative funding`,
          };
        }
        if (marketData.rsi < 40 && shortDominance) {
          return {
            signal: "bullish",
            confidence: 0.68,
            reason: `Approaching oversold, short dominance ${marketData.longPct.toFixed(0)}%`,
          };
        }
        return { signal: "neutral", confidence: 0.50, reason: `No extreme signal. RSI ${marketData.rsi.toFixed(0)}` };
      }

      case "grid": {
        return { signal: "neutral", confidence: 0.60, reason: "Grid: direction-agnostic, accumulating from oscillation" };
      }

      default:
        return { signal: "neutral", confidence: 0.50, reason: "Unknown strategy" };
    }
  }

  decide(
    signal: "bullish" | "bearish" | "neutral",
    confidence: number,
    marketData: MarketData,
    positions: PositionInfo[],
    totalCollateral: number,
    reflectBalances: ReflectBalance
  ): Decision {
    const strategy = STRATEGIES[this.ctx.strategy];
    const now = Date.now();

    if (this.state.circuitBreakerTriggered) {
      return { action: "hold", confidence: 0, market: "SOL", reason: "Circuit breaker active", timestamp: now };
    }

    if (this.state.dailyPnL <= this.riskConfig.circuitBreaker) {
      this.state.circuitBreakerTriggered = true;
      return { action: "hold", confidence: 0, market: "SOL", reason: "CIRCUIT_BREAKER: Daily loss exceeded", timestamp: now };
    }

    if (positions.length > 0) {
      const pos = positions[0];
      const notional = pos.size * pos.entryPrice;
      const pnlPct = notional > 0 ? pos.unrealizedPnL / notional : 0;

      if (pnlPct >= strategy.tpPct) {
        return {
          action: "close",
          confidence: 0.90,
          market: "SOL",
          reason: `Take profit: ${formatPct(pnlPct)} >= ${formatPct(strategy.tpPct)}`,
          timestamp: now,
        };
      }
      if (pnlPct <= -strategy.slPct) {
        return {
          action: "close",
          confidence: 0.95,
          market: "SOL",
          reason: `Stop loss: ${formatPct(pnlPct)} <= -${formatPct(strategy.slPct)}`,
          timestamp: now,
        };
      }
    }

    if (signal === "bullish" && confidence >= strategy.minConfidence && positions.length === 0) {
      const size = clamp(totalCollateral * 0.5, this.riskConfig.minCollateralUsdc, totalCollateral * this.riskConfig.maxPositionPct);
      return {
        action: "long",
        confidence,
        market: "SOL",
        size: size / marketData.lastPrice,
        leverage: strategy.leverage,
        reason: `LONG ${this.ctx.strategy}: ${(confidence * 100).toFixed(0)}% confidence`,
        timestamp: now,
      };
    }

    if (signal === "bearish" && confidence >= 0.70 && positions.length === 0) {
      return {
        action: "short",
        confidence,
        market: "SOL",
        size: 0.5 / marketData.lastPrice,
        leverage: 2,
        reason: `SHORT ${this.ctx.strategy}: ${(confidence * 100).toFixed(0)}% confidence`,
        timestamp: now,
      };
    }

    if (this.ctx.autoCompound) {
      return {
        action: "compound",
        confidence: 0.5,
        market: "SOL",
        reason: "Holding. USDC+ accruing yield.",
        timestamp: now,
      };
    }

    return {
      action: "hold",
      confidence,
      market: "SOL",
      reason: `Hold: signal=${signal}, conf=${(confidence * 100).toFixed(0)}%, pos=${positions.length}`,
      timestamp: now,
    };
  }

  async act(decision: Decision): Promise<{ success: boolean; signature?: string; message?: string }> {
    if (this.ctx.dryRun) {
      console.log(
        `[${ts()}] [DRY-RUN] ${decision.action.toUpperCase()} ${decision.market} ` +
        `${decision.size ? `${decision.size.toFixed(4)} SOL` : ""} ` +
        `${decision.leverage ? `@ ${decision.leverage}x` : ""} — ${decision.reason}`
      );
      return { success: true, message: `[DRY-RUN] ${decision.action}` };
    }

    try {
      switch (decision.action) {
        case "long":
        case "short": {
          const result = await openPosition({
            connection: this.ctx.connection,
            wallet: this.ctx.wallet,
            symbol: decision.market,
            direction: decision.action,
            sizeInSol: decision.size!,
            leverage: decision.leverage!,
          });
          if (result.success) {
            this.state.lastTradeTime = Date.now();
            console.log(`[${ts()}] [ACT] ${result.message}`);
          } else {
            console.error(`[${ts()}] [ACT] Trade failed: ${result.error}`);
          }
          return { success: result.success, signature: result.signature, message: result.message };
        }

        case "close": {
          const result = await closePosition(this.ctx.connection, this.ctx.wallet, decision.market);
          if (result.success) {
            this.state.lastTradeTime = Date.now();
            console.log(`[${ts()}] [ACT] ${result.message}`);
          } else {
            console.error(`[${ts()}] [ACT] Close failed: ${result.error}`);
          }
          return { success: result.success, signature: result.signature, message: result.message };
        }

        case "compound": {
          const result = await compoundYield(this.ctx.connection, this.ctx.wallet);
          this.state.lastCompoundTime = Date.now();
          console.log(`[${ts()}] [ACT] ${result.message}`);
          return { success: result.success, message: result.message };
        }

        default:
          return { success: true, message: "No action needed" };
      }
    } catch (e) {
      const err = e instanceof Error ? e.message : String(e);
      console.error(`[${ts()}] [ACT] Error: ${err}`);
      this.state.errors.push(err);
      return { success: false, message: err };
    }
  }

  async runCycle(): Promise<void> {
    this.cycleCount++;
    console.log(`\n[${ts()}] ═══ Cycle #${this.cycleCount} ═══`);

    const { marketData, positions, reflectBalances, totalCollateral } = await this.observe();
    const { signal, confidence, reason } = this.orient(marketData, positions);
    console.log(`[${ts()}] [ORIENT] ${signal.toUpperCase()} (${(confidence * 100).toFixed(0)}%) — ${reason}`);

    const decision = this.decide(signal, confidence, marketData, positions, totalCollateral, reflectBalances);
    console.log(`[${ts()}] [DECIDE] ${decision.action.toUpperCase()} — ${decision.reason}`);

    await this.act(decision);

    if (this.state.errors.length > 10) {
      this.state.errors = this.state.errors.slice(-10);
    }
  }

  start(): void {
    console.log(`[${ts()}] [START] OODA loop every ${this.ctx.intervalMs}ms (${this.ctx.dryRun ? "DRY-RUN" : "LIVE"})`);
    this.runCycle();
    setInterval(() => this.runCycle(), this.ctx.intervalMs);
  }
}

function ts(): string {
  return new Date().toISOString().slice(11, 19);
}
