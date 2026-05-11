export interface SOUL {
  name: string;
  archetype: string;
  tagline: string;
  description: string;
  personality: {
    riskAppetite: 'low' | 'medium' | 'high';
    aggression: number;
    patience: number;
    greed: number;
    fear: number;
  };
  strategy: {
    type: 'momentum' | 'mean_reversion' | 'grid' | 'mixed';
    timeframe: 'scalp' | 'swing' | 'position';
    preferredEntry: 'pullback' | 'breakout' | 'range' | 'any';
    maxDrawdown: number;
  };
  indicators: {
    primary: string[];
    secondary: string[];
    confirmation: string[];
  };
  rules: {
    entry: string[];
    exit: string[];
    risk: string[];
  };
}

export const SHARK_SOUL: SOUL = {
  name: 'Shark',
  archetype: 'Momentum Hunter',
  tagline: 'Blood in the water. Feed.',
  description: 'Aggressive momentum trader that strikes on breakouts and trend continuations. High risk, high reward. Feeds on volatility.',
  personality: {
    riskAppetite: 'high',
    aggression: 85,
    patience: 30,
    greed: 70,
    fear: 20
  },
  strategy: {
    type: 'momentum',
    timeframe: 'swing',
    preferredEntry: 'breakout',
    maxDrawdown: 0.15
  },
  indicators: {
    primary: ['RSI', 'MACD', 'Volume'],
    secondary: ['EMA 20/50', 'Bollinger Bands'],
    confirmation: ['Price action', 'Volume surge', 'Funding rate']
  },
  rules: {
    entry: [
      'RSI > 60 for longs, RSI < 40 for shorts',
      'Price above 20 EMA for longs, below for shorts',
      'Volume > 1.5x average',
      'No news blacklist'
    ],
    exit: [
      'RSI > 80 = take profit',
      'RSI < 20 = stop loss',
      'MA crossover reversal',
      'Volume divergence'
    ],
    risk: [
      'Max 5x leverage',
      'Risk 2% per trade',
      'Stop loss 3-5%',
      'No trades during low volume'
    ]
  }
};

export const WOLF_SOUL: SOUL = {
  name: 'Wolf',
  archetype: 'Pack Hunter',
  tagline: 'Wait for the pack. Strike as one.',
  description: 'Patient mean reversion trader. Hunts extremes in RSI and waits for pullbacks to key levels. Conservative but deadly.',
  personality: {
    riskAppetite: 'medium',
    aggression: 45,
    patience: 80,
    greed: 40,
    fear: 50
  },
  strategy: {
    type: 'mean_reversion',
    timeframe: 'swing',
    preferredEntry: 'pullback',
    maxDrawdown: 0.10
  },
  indicators: {
    primary: ['RSI', 'Stochastic', 'Support/Resistance'],
    secondary: ['Fibonacci', 'VWAP', 'Volume Profile'],
    confirmation: ['Oversold bounce', 'Bull/Bear div', 'Index correlation']
  },
  rules: {
    entry: [
      'RSI < 30 for longs, RSI > 70 for shorts',
      'Price at support for longs, resistance for shorts',
      'Wait for candle confirmation',
      'Funding rate neutral or favorable'
    ],
    exit: [
      'RSI > 50 = take profit',
      'RSI > 70 = force close',
      'Break support/resistance',
      'Time-based exit after 24h'
    ],
    risk: [
      'Max 3x leverage',
      'Risk 1% per trade',
      'Stop loss 5-8%',
      'Maximum 2 concurrent positions'
    ]
  }
};

export const GRID_SOUL: SOUL = {
  name: 'Grid',
  archetype: 'Systematic Harvester',
  tagline: 'Harvest the range. Earn the theta.',
  description: 'Grid market-maker that profits from oscillation. Places systematic buys/sells in ranges. Slow but steady returns.',
  personality: {
    riskAppetite: 'low',
    aggression: 20,
    patience: 95,
    greed: 20,
    fear: 30
  },
  strategy: {
    type: 'grid',
    timeframe: 'position',
    preferredEntry: 'range',
    maxDrawdown: 0.08
  },
  indicators: {
    primary: ['Price Range', 'Bollinger Bands', 'ATR'],
    secondary: ['Volume weighted avg', 'Pivot points'],
    confirmation: ['Sideways market', 'Low funding', 'Stable volatility']
  },
  rules: {
    entry: [
      'Price in established range',
      'Bollinger squeeze',
      'Low funding rate',
      'Volatility stable (ATR < 5%)'
    ],
    exit: [
      'Price hits grid edge',
      'Range breakout confirmation',
      'Volatility spike > 2x',
      'Weekly rebalance'
    ],
    risk: [
      'Max 2x leverage',
      'Grid spacing 2-3%',
      'Max 5 grid levels',
      'Hedge with 1x inverse'
    ]
  }
};

export function getSoulByName(name: string): SOUL {
  const souls: Record<string, SOUL> = {
    shark: SHARK_SOUL,
    wolf: WOLF_SOUL,
    grid: GRID_SOUL
  };
  return souls[name.toLowerCase()] || SHARK_SOUL;
}

export function analyzeSoulCompatibility(soul: SOUL, marketData: {
  rsi: number;
  fundingRate: number;
  volatility: number;
  trend: 'bull' | 'bear' | 'neutral';
}): { compatible: boolean; confidence: number; reason: string } {
  const reasons: string[] = [];

  if (soul.strategy.type === 'momentum') {
    if (marketData.trend === 'bull' && marketData.rsi > 50) {
      return { compatible: true, confidence: 85, reason: 'Trending market favors momentum' };
    }
    if (marketData.rsi > 70 || marketData.rsi < 30) {
      return { compatible: false, confidence: 70, reason: 'Extreme RSI not ideal for momentum' };
    }
  }

  if (soul.strategy.type === 'mean_reversion') {
    if (marketData.rsi < 30 || marketData.rsi > 70) {
      return { compatible: true, confidence: 90, reason: 'Extreme RSI perfect for mean reversion' };
    }
    if (marketData.trend === 'strong') {
      return { compatible: false, confidence: 80, reason: 'Strong trend not ideal for reversion' };
    }
  }

  if (soul.strategy.type === 'grid') {
    if (marketData.volatility < 3 && marketData.trend === 'neutral') {
      return { compatible: true, confidence: 85, reason: 'Range-bound market perfect for grid' };
    }
    if (marketData.volatility > 10) {
      return { compatible: false, confidence: 75, reason: 'High volatility breaks grid strategy' };
    }
  }

  return { compatible: true, confidence: 50, reason: 'Market conditions neutral' };
}