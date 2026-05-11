export interface RiskConfig {
  maxLeverage: number;
  maxPositionPct: number;
  maxDailyLoss: number;
  circuitBreaker: number;
  minSolReserve: number;
  minCollateralUsdc: number;
  autoTpPct: number;
  autoSlPct: number;
  maxSlippageBps: number;
  maxConcurrentPositions: number;
}

export interface LoopConfig {
  intervalMs: number;
  strategy: 'shark' | 'wolf' | 'grid' | 'hybrid';
  dryRun: boolean;
  autoCompound: boolean;
  useReflectYield: boolean;
  targetMarkets: string[];
}

export interface AgentState {
  initialized: boolean;
  walletPubkey: string;
  totalDeposited: number;
  totalPnL: number;
  dailyPnL: number;
  openPositions: PositionInfo[];
  lastTradeTime: number;
  lastCompoundTime: number;
  dailyLossHits: number;
  circuitBreakerTriggered: boolean;
  errors: string[];
}

export interface PositionInfo {
  market: string;
  direction: 'long' | 'short';
  size: number;
  entryPrice: number;
  currentPrice: number;
  unrealizedPnL: number;
  leverage: number;
  openedAt: number;
  orderId: string;
}

export interface MarketData {
  symbol: string;
  bid: number;
  ask: number;
  lastPrice: number;
  fundingRate: number;
  openInterest: number;
  longPct: number;
  shortPct: number;
  sma20: number;
  sma50: number;
  rsi: number;
  volatility: number;
}

export interface Decision {
  action: 'long' | 'short' | 'close' | 'hold' | 'compound';
  confidence: number;
  market: string;
  size?: number;
  leverage?: number;
  reason: string;
  timestamp: number;
}

export interface ReflectBalance {
  usdcBalance: number;
  usdcPlusBalance: number;
  totalValue: number;
  dailyYield: number;
  annualizedYield: number;
}
