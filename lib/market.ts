export interface MarketData {
  price: number;
  bid: number;
  ask: number;
  rsi: number;
  sma20: number;
  sma50: number;
  fundingRate: number;
  volatility: number;
  trend: 'bull' | 'bear' | 'neutral';
  longPct: number;
  shortPct: number;
  volume24h: number;
  timestamp: number;
}

const SIMULATED_PRICE = 180;

export async function getMarketData(): Promise<MarketData> {
  const price = SIMULATED_PRICE + (Math.random() - 0.5) * 10;
  const rsi = 30 + Math.random() * 40;
  const fundingRate = (Math.random() - 0.5) * 0.01;
  const longPct = 40 + Math.random() * 20;
  
  return {
    price,
    bid: price - 0.1,
    ask: price + 0.1,
    rsi: Math.round(rsi * 10) / 10,
    sma20: price * (1 + (Math.random() - 0.5) * 0.02),
    sma50: price * (1 + (Math.random() - 0.5) * 0.03),
    fundingRate: Math.round(fundingRate * 10000) / 10000,
    volatility: Math.round(Math.random() * 8 * 10) / 10,
    trend: price > SIMULATED_PRICE * 1.02 ? 'bull' : price < SIMULATED_PRICE * 0.98 ? 'bear' : 'neutral',
    longPct: Math.round(longPct * 10) / 10,
    shortPct: Math.round((100 - longPct) * 10) / 10,
    volume24h: 500000000 + Math.random() * 1000000000,
    timestamp: Date.now()
  };
}

export async function getSOLPrice(): Promise<number> {
  const data = await getMarketData();
  return data.price;
}

export function calculatePnL(
  direction: 'long' | 'short',
  entryPrice: number,
  exitPrice: number,
  size: number
): number {
  if (direction === 'long') {
    return (exitPrice - entryPrice) * size;
  } else {
    return (entryPrice - exitPrice) * size;
  }
}

export function shouldEnterPosition(market: MarketData, soul: string): { enter: boolean; direction: 'long' | 'short'; confidence: number; reason: string } {
  if (soul === 'shark') {
    if (market.trend === 'bull' && market.rsi > 55) {
      return { enter: true, direction: 'long', confidence: 75, reason: 'Bull trend with RSI confirmation' };
    }
    if (market.trend === 'bear' && market.rsi < 45) {
      return { enter: true, direction: 'short', confidence: 70, reason: 'Bear trend, RSI showing weakness' };
    }
  }
  
  if (soul === 'wolf') {
    if (market.rsi < 30) {
      return { enter: true, direction: 'long', confidence: 85, reason: 'RSI oversold - mean reversion play' };
    }
    if (market.rsi > 70) {
      return { enter: true, direction: 'short', confidence: 85, reason: 'RSI overbought - reversal incoming' };
    }
  }
  
  if (soul === 'grid') {
    if (market.volatility < 3 && market.trend === 'neutral') {
      return { enter: true, direction: 'long', confidence: 80, reason: 'Low volatility range - grid setup' };
    }
  }
  
  return { enter: false, direction: 'long', confidence: 0, reason: 'Conditions not favorable' };
}