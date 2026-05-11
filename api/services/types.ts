export interface User {
  id: string;
  walletAddress: string;
  createdAt: number;
  tier: 'free' | 'pro' | 'enterprise';
  totalFeesEarned: number;
}

export interface ApiKey {
  keyId: string;
  userId: string;
  walletAddress: string;
  createdAt: number;
  lastUsedAt: number;
  rateLimit: number;
}

export interface Position {
  positionId: string;
  userId: string;
  market: string;
  direction: 'long' | 'short';
  size: number;
  entryPrice: number;
  leverage: number;
  openedAt: number;
  status: 'open' | 'closed';
  closedAt?: number;
  realizedPnl?: number;
  feeCharged?: number;
  strategy: string;
}

export type NewPosition = {
  userId: string;
  market: string;
  direction: 'long' | 'short';
  size: number;
  entryPrice: number;
  leverage: number;
  openedAt: number;
  strategy: string;
};

export interface FeeTransaction {
  id: string;
  userId: string;
  positionId: string;
  amount: number;
  createdAt: number;
}

export interface Portfolio {
  userId: string;
  walletAddress: string;
  totalValue: number;
  usdcBalance: number;
  usdcPlusBalance: number;
  openPositions: Position[];
  totalRealizedPnl: number;
  totalFeesPaid: number;
}