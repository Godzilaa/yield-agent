import { RiskConfig, LoopConfig, AgentState } from '../lib/types.js';

export function getRiskConfig(): RiskConfig {
  return {
    maxLeverage: parseFloat(process.env.MAX_LEVERAGE || '5'),
    maxPositionPct: parseFloat(process.env.MAX_POSITION_PCT || '0.25'),
    maxDailyLoss: parseFloat(process.env.MAX_DAILY_LOSS || '-0.15'),
    circuitBreaker: parseFloat(process.env.CIRCUIT_BREAKER || '-0.20'),
    minSolReserve: parseFloat(process.env.MIN_SOL_RESERVE || '0.1'),
    minCollateralUsdc: parseFloat(process.env.MIN_COLLATERAL_USDC || '10'),
    autoTpPct: parseFloat(process.env.AUTO_TP_PCT || '0.03'),
    autoSlPct: parseFloat(process.env.AUTO_SL_PCT || '0.05'),
    maxSlippageBps: parseInt(process.env.MAX_SLIPPAGE_BPS || '100'),
    maxConcurrentPositions: parseInt(process.env.MAX_CONCURRENT_POSITIONS || '1'),
  };
}

export function getLoopConfig(): LoopConfig {
  return {
    intervalMs: parseInt(process.env.LOOP_INTERVAL_MS || '30000'),
    strategy: (process.env.STRATEGY as any) || 'shark',
    dryRun: process.env.DRY_RUN === 'true',
    autoCompound: process.env.AUTO_COMPOUND !== 'false',
    useReflectYield: process.env.USE_REFLECT_YIELD !== 'false',
    targetMarkets: (process.env.TARGET_MARKETS || 'SOL').split(','),
  };
}

export function createAgentState(): AgentState {
  return {
    initialized: false,
    walletPubkey: '',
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

export function validateConfig(): void {
  const risk = getRiskConfig();
  const loop = getLoopConfig();

  const errors: string[] = [];
  if (risk.maxLeverage < 1 || risk.maxLeverage > 100) errors.push('MAX_LEVERAGE must be 1-100');
  if (risk.maxPositionPct <= 0 || risk.maxPositionPct > 1) errors.push('MAX_POSITION_PCT must be 0-1');
  if (risk.maxDailyLoss >= 0) errors.push('MAX_DAILY_LOSS must be negative');
  if (risk.circuitBreaker >= 0) errors.push('CIRCUIT_BREAKER must be negative');
  if (loop.intervalMs < 5000) errors.push('LOOP_INTERVAL_MS must be >= 5000ms');
  if (errors.length > 0) {
    console.error('[CONFIG] Invalid config:', errors);
    process.exit(1);
  }
}
