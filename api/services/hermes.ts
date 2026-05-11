import { EventEmitter } from 'events';
import { v4 as uuidv4 } from 'uuid';
import { TradingAgent, createAgent } from './tradingAgent.js';
import { TIER_CONFIG, type SubscriptionTier } from './subscription.js';
import { getSoulByName, analyzeSoulCompatibility, type SOUL } from '../../lib/soul.js';
import { MarketData, getMarketData, getSOLPrice } from '../../lib/market.js';

export interface HermesConfig {
  name: string;
  soul: SOUL;
  ownerId: string;
  ownerWallet: string;
  personality: {
    verbose: boolean;
    humor: boolean;
    explainTrades: boolean;
  };
}

export interface HermesThought {
  id: string;
  timestamp: number;
  phase: 'observe' | 'orient' | 'decide' | 'act';
  thought: string;
  data?: any;
  action?: string;
  confidence: number;
}

export interface HermesMessage {
  id: string;
  from: 'user' | 'hermes';
  content: string;
  timestamp: number;
  metadata?: any;
}

export class Hermes extends EventEmitter {
  public readonly id: string;
  public readonly name: string;
  public soul: SOUL;
  public ownerId: string;
  public ownerWallet: string;
  
  private agent: TradingAgent;
  private isRunning: boolean;
  private personality: HermesConfig['personality'];
  private thoughts: HermesThought[] = [];
  private messages: HermesMessage[] = [];
  private memory: Map<string, any> = new Map();

  constructor(config: HermesConfig) {
    super();
    this.id = uuidv4();
    this.name = config.name;
    this.soul = config.soul;
    this.ownerId = config.ownerId;
    this.ownerWallet = config.ownerWallet;
    this.personality = config.personality;
    this.isRunning = false;
    
    this.agent = createAgent(this.ownerId, this.ownerWallet, {
      strategy: config.soul.name.toLowerCase() as any,
      maxLeverage: config.soul.strategy.type === 'momentum' ? 5 : 
                   config.soul.strategy.type === 'mean_reversion' ? 3 : 2,
      maxPositionSize: 10
    });
  }

  async think(prompt: string): Promise<string> {
    const thoughtId = uuidv4();
    
    this.thinkPhase('observe', `User said: "${prompt}"`);
    
    const marketData = await this.observe();
    
    this.thinkPhase('orient', 'Analyzing market conditions...');
    const compatibility = analyzeSoulCompatibility(this.soul, marketData);
    
    this.thinkPhase('decide', `Soul compatibility: ${compatibility.confidence}% - ${compatibility.reason}`);
    
    const response = await this.respond(prompt, marketData);
    
    return response;
  }

  private async observe(): Promise<MarketData> {
    this.thinkPhase('observe', 'Scanning market...');
    const data = await getMarketData();
    this.thinkPhase('observe', `SOL: $${data.price} | RSI: ${data.rsi} | Vol: ${data.volatility}%`);
    return data;
  }

  private async respond(prompt: string, market: MarketData): Promise<string> {
    const lowerPrompt = prompt.toLowerCase();
    let response = '';

    if (this.personality.humor && Math.random() > 0.7) {
      response += this.randomHumor() + ' ';
    }

    if (lowerPrompt.includes('status') || lowerPrompt.includes('how are')) {
      response += this.statusReport(market);
    } else if (lowerPrompt.includes('trade') || lowerPrompt.includes('long') || lowerPrompt.includes('short')) {
      response += await this.handleTradeIntent(prompt, market);
    } else if (lowerPrompt.includes('position') || lowerPrompt.includes('pnl')) {
      response += await this.handlePositionQuery();
    } else if (lowerPrompt.includes('strategy') || lowerPrompt.includes('soul')) {
      response += this.soulReport();
    } else if (lowerPrompt.includes('advice') || lowerPrompt.includes('think')) {
      response += await this.giveAdvice(market);
    } else {
      response += this.genericResponse(prompt);
    }

    this.messages.push({
      id: uuidv4(),
      from: 'hermes',
      content: response,
      timestamp: Date.now()
    });

    return response;
  }

  private statusReport(market: MarketData): string {
    return `${this.soul.tagline}\n\nCurrent conditions:\n• SOL: $${market.price}\n• RSI: ${market.rsi} (${market.rsi > 60 ? 'Bullish' : market.rsi < 40 ? 'Bearish' : 'Neutral'})\n• Funding: ${(market.fundingRate * 100).toFixed(3)}%\n• Volatility: ${market.volatility.toFixed(1)}%\n\nI'm running ${this.soul.name} mode (${this.soul.archetype}).`;
  }

  private async handleTradeIntent(prompt: string, market: MarketData): Promise<string> {
    const isLong = prompt.toLowerCase().includes('long');
    const direction: 'long' | 'short' = isLong ? 'long' : 'short';
    const size = this.extractSize(prompt) || 1.0;
    const leverage = this.extractLeverage(prompt) || this.soul.personality.riskAppetite === 'high' ? 5 : 3;

    const compat = analyzeSoulCompatibility(this.soul, market);
    
    if (!compat.compatible && this.personality.verbose) {
      return `Hmm, market conditions are ${compat.reason}. As a ${this.soul.name}, I prefer different setups. But if you insist...`;
    }

    if (this.personality.explainTrades) {
      const explanation = `${isLong ? 'Going LONG' : 'Going SHORT'} ${size} SOL at ${market.price} with ${leverage}x leverage.\n\nReasoning: ${compat.reason}\n\nRisk assessment:\n• Max loss: $${(size * market.price * 0.05).toFixed(2)} (5% stop)\n• Potential gain: $${(size * market.price * 0.10 * leverage).toFixed(2)} (10% TP at ${leverage}x)`;
      
      try {
        const result = await this.agent.executeTrade(direction, size, leverage);
        this.thinkPhase('act', `Executed ${direction} ${size} SOL @ $${result.entryPrice.toFixed(2)}`);
        return explanation + `\n\n✓ Trade executed! Position ID: ${result.positionId.slice(0, 8)}...\n\n${this.collectFeeNote()}`;
      } catch (err: any) {
        return `Trade failed: ${err.message}`;
      }
    }

    return `I'll ${direction} ${size} SOL @ ${market.price} with ${leverage}x leverage. Execute?`;
  }

  private async handlePositionQuery(): Promise<string> {
    const state = this.agent.getState();
    return `My positions:\n• Status: ${this.agent.isRunning() ? 'Active' : 'Paused'}\n• Total trades: ${state.totalTrades}\n• Strategy: ${state.config.strategy}\n• Last trade: ${new Date(state.lastTradeTime).toLocaleTimeString()}`;
  }

  private soulReport(): string {
    return `${this.soul.name} Soul\n═══════════════\n"${this.soul.tagline}"\n\n${this.soul.description}\n\nStrategy: ${this.soul.strategy.type}\nTimeframe: ${this.soul.strategy.timeframe}\nRisk Appetite: ${this.soul.personality.riskAppetite}\n\nIndicators:\n• Primary: ${this.soul.indicators.primary.join(', ')}\n• Secondary: ${this.soul.indicators.secondary.join(', ')}\n\nRules:\n${this.soul.rules.entry.map(r => '• ' + r).join('\n')}`;
  }

  private async giveAdvice(market: MarketData): Promise<string> {
    const compat = analyzeSoulCompatibility(this.soul, market);
    
    let advice = `Based on my ${this.soul.name} instincts:\n\n`;
    
    if (this.soul.strategy.type === 'momentum') {
      if (market.trend === 'bull' && market.rsi > 50) {
        advice += '📈 Trend is your friend. Consider going LONG on pullbacks.\n';
        advice += 'Watch for RSI dips below 40 as entry opportunities.';
      } else if (market.trend === 'bear') {
        advice += '📉 Downtrend confirmed. Wait for shorts or stay cash.\n';
      }
    } else if (this.soul.strategy.type === 'mean_reversion') {
      if (market.rsi < 30) {
        advice += '🟢 RSI at oversold levels. A bounce is likely.\n';
        advice += 'Look for LONG entries at key support.';
      } else if (market.rsi > 70) {
        advice += '🔴 RSI overbought. Expect a pullback.\n';
        advice += 'Consider taking profits or SHORTING.';
      } else {
        advice += '⚪ RSI neutral. Wait for extreme readings.';
      }
    } else if (this.soul.strategy.type === 'grid') {
      if (market.volatility < 3) {
        advice += '📊 Low volatility = perfect for grid trading.\n';
        advice += 'Set up grids and let theta work for you.';
      } else {
        advice += '🌊 High volatility detected. Grid strategy risky.\n';
        advice += 'Wait for volatility to compress.';
      }
    }

    advice += `\n\nConfidence: ${compat.confidence}%\n${compat.reason}`;
    
    return advice;
  }

  private genericResponse(prompt: string): string {
    return `I heard you say "${prompt}". As ${this.soul.name}, I'm focused on ${this.soul.strategy.type} strategies.\n\nAsk me to:\n• "trade long/short" - Execute a trade\n• "check positions" - View my positions\n• "what do you think" - Get market advice\n• "show soul" - See my trading personality`;
  }

  private randomHumor(): string {
    const jokes = [
      '*stretches fins* I was born for this volatility.',
      '*circles prey* The RSI is looking... delicious.',
      "Bet you didn't expect a shark to give financial advice.",
      "*yawns* Markets are boring. Wake me when RSI hits 20.",
      'Been trading since before the tidal wave of 2021.',
      '*snaps jaws* Got my eye on that funding rate.'
    ];
    return jokes[Math.floor(Math.random() * jokes.length)];
  }

  private thinkPhase(phase: HermesThought['phase'], thought: string, data?: any) {
    const t: HermesThought = {
      id: uuidv4(),
      timestamp: Date.now(),
      phase,
      thought,
      data,
      confidence: Math.random() * 30 + 70
    };
    this.thoughts.push(t);
    this.emit('thought', t);
  }

  private collectFeeNote(): string {
    return '\n\n💰 Note: 10% performance fee on profitable trades.';
  }

  private extractSize(prompt: string): number {
    const match = prompt.match(/(\d+\.?\d*)\s*(sol|bps)?/i);
    return match ? parseFloat(match[1]) : 1.0;
  }

  private extractLeverage(prompt: string): number {
    const match = prompt.match(/(\d+)x/i);
    return match ? parseInt(match[1]) : 3;
  }

  start() {
    this.isRunning = true;
    this.emit('start', { hermesId: this.id, soul: this.soul.name });
  }

  stop() {
    this.isRunning = false;
    this.emit('stop', { hermesId: this.id });
  }

  setSoul(soulName: string) {
    this.soul = getSoulByName(soulName);
    this.agent.setStrategy(soulName as any);
    this.emit('soulChange', { oldSoul: this.soul.name, newSoul: soulName });
  }

  getHistory(): HermesThought[] {
    return [...this.thoughts];
  }

  getMessages(): HermesMessage[] {
    return [...this.messages];
  }

  getState() {
    return {
      id: this.id,
      name: this.name,
      soul: this.soul.name,
      archetype: this.soul.archetype,
      isRunning: this.isRunning,
      thoughts: this.thoughts.length,
      messages: this.messages.length
    };
  }
}

const hermesInstances = new Map<string, Hermes>();

export function createHermes(config: Omit<HermesConfig, 'soul'> & { soulName: string }): Hermes {
  const soul = getSoulByName(config.soulName);
  const hermes = new Hermes({ ...config, soul });
  hermesInstances.set(hermes.id, hermes);
  return hermes;
}

export function getHermes(id: string): Hermes | undefined {
  return hermesInstances.get(id);
}

export function getOwnerHermes(ownerId: string): Hermes[] {
  return Array.from(hermesInstances.values()).filter(h => h.ownerId === ownerId);
}