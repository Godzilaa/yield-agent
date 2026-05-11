const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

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
  market: string;
  direction: 'long' | 'short';
  size: number;
  entryPrice: number;
  leverage: number;
  openedAt: number;
  status: 'open' | 'closed';
  realizedPnl?: number;
  feeCharged?: number;
  strategy: string;
}

export interface Portfolio {
  walletAddress: string;
  totalValue: number;
  usdcBalance: number;
  usdcPlusBalance: number;
  openPositions: Position[];
  totalRealizedPnl: number;
  totalFeesPaid: number;
}

export interface TradeResult {
  success: boolean;
  positionId: string;
  entryPrice: number;
}

async function request<T>(endpoint: string, options: RequestInit = {}, apiKey?: string): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(apiKey ? { 'Authorization': `Bearer ${apiKey}` } : {})
  };

  const res = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    headers
  });

  if (!res.ok) {
    const error = await res.json().catch(() => ({ error: 'Request failed' }));
    throw new Error(error.error || 'Request failed');
  }

  return res.json();
}

export const api = {
  auth: {
    register: (walletAddress: string) =>
      request<{ success: boolean; user: any; apiKey: string }>('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify({ walletAddress })
      }),

    login: (walletAddress: string) =>
      request<{ success: boolean; apiKey: ApiKey }>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ walletAddress })
      }),
  },

  trades: {
    execute: (strategy: string, size: number, leverage: number, direction: 'long' | 'short', apiKey: string) =>
      request<TradeResult>('/api/trades/execute', {
        method: 'POST',
        body: JSON.stringify({ strategy, size, leverage, direction }),
      }, apiKey),

    getPositions: (apiKey: string) =>
      request<{ positions: Position[] }>('/api/trades/positions', {}, apiKey),

    getHistory: (apiKey: string, limit = 50) =>
      request<{ history: Position[] }>(`/api/trades/history?limit=${limit}`, {}, apiKey),
  },

  portfolio: {
    get: (apiKey: string) =>
      request<Portfolio>('/api/portfolio', {}, apiKey),
  }
};

export function getStoredApiKey(): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem('autoyield_api_key');
}

export function storeApiKey(key: string): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem('autoyield_api_key', key);
}

export function clearApiKey(): void {
  if (typeof window === 'undefined') return;
  localStorage.removeItem('autoyield_api_key');
}