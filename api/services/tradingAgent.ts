import { v4 as uuidv4 } from 'uuid';
import db from '../db/index.js';
import { TIER_CONFIG, type SubscriptionTier } from './subscription.js';
import { calculateFee, recordPosition, closePosition } from './feeTracker.js';

export interface AgentConfig {
  strategy: 'shark' | 'wolf' | 'grid';
  maxLeverage: number;
  maxPositionSize: number;
  stopLossPct: number;
  takeProfitPct: number;
}

export interface AgentState {
  agentId: string;
  userId: string;
  walletAddress: string;
  config: AgentConfig;
  isActive: boolean;
  totalTrades: number;
  profitableTrades: number;
  lastTradeTime: number;
}

const DEFAULT_CONFIG: AgentConfig = {
  strategy: 'shark',
  maxLeverage: 5,
  maxPositionSize: 10,
  stopLossPct: 0.05,
  takeProfitPct: 0.10
};

export class TradingAgent {
  private agentId: string;
  private userId: string;
  private walletAddress: string;
  private config: AgentConfig;
  private isActive: boolean;

  constructor(userId: string, walletAddress: string, config?: Partial<AgentConfig>) {
    this.agentId = uuidv4();
    this.userId = userId;
    this.walletAddress = walletAddress;
    this.config = { ...DEFAULT_CONFIG, ...config };
    this.isActive = true;
  }

  getState(): AgentState {
    return {
      agentId: this.agentId,
      userId: this.userId,
      walletAddress: this.walletAddress,
      config: this.config,
      isActive: this.isActive,
      totalTrades: 0,
      profitableTrades: 0,
      lastTradeTime: Date.now()
    };
  }

  setStrategy(strategy: AgentConfig['strategy']) {
    this.config.strategy = strategy;
  }

  async executeTrade(direction: 'long' | 'short', size: number, leverage: number, market = 'SOL-PERP') {
    if (!this.isActive) throw new Error('Agent is not active');

    const entryPrice = this.getSimulatedPrice(market);
    
    const positionId = recordPosition({
      userId: this.userId,
      market,
      direction,
      size: Math.min(size, this.config.maxPositionSize),
      entryPrice,
      leverage: Math.min(leverage, this.config.maxLeverage),
      openedAt: Date.now(),
      strategy: this.config.strategy
    });

    console.log(`[AGENT ${this.agentId.slice(0,8)}] Opened ${direction} position: ${size} SOL @ ${entryPrice.toFixed(2)} (${leverage}x)`);

    return {
      positionId,
      entryPrice,
      direction,
      size,
      leverage,
      strategy: this.config.strategy,
      timestamp: Date.now()
    };
  }

  async monitorAndClose(positionId: string): Promise<{ feeCharged: number; netPnl: number }> {
    const exitPrice = this.getSimulatedPrice('SOL-PERP');
    const result = closePosition(positionId, exitPrice);
    
    console.log(`[AGENT ${this.agentId.slice(0,8)}] Closed position: Fee=${
      result.feeCharged?.toFixed(4) || 0}, Net PnL=$${result.netPnl?.toFixed(4) || 0}`);
    
    return result;
  }

  private getSimulatedPrice(market: string): number {
    const basePrices: Record<string, number> = {
      'SOL-PERP': 180,
      'BTC-PERP': 65000,
      'ETH-PERP': 3500
    };
    return (basePrices[market] || 100) + (Math.random() - 0.5) * 20;
  }

  activate() { this.isActive = true; }
  deactivate() { this.isActive = false; }
  isRunning() { return this.isActive; }
}

const activeAgents = new Map<string, TradingAgent>();

export function createAgent(userId: string, walletAddress: string, config?: Partial<AgentConfig>): TradingAgent {
  const agent = new TradingAgent(userId, walletAddress, config);
  activeAgents.set(agent.agentId, agent);
  return agent;
}

export function getAgent(agentId: string): TradingAgent | undefined {
  return activeAgents.get(agentId);
}

export function getUserAgents(userId: string): TradingAgent[] {
  return Array.from(activeAgents.values()).filter(a => a.getState().userId === userId);
}