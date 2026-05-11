import { PublicKey } from '@solana/web3.js';
import { getAssociatedTokenAddress } from '@solana/spl-token';

export async function getTokenAddress(mint: string, owner: string): Promise<PublicKey> {
  return getAssociatedTokenAddress(new PublicKey(mint), new PublicKey(owner));
}

export function formatUsd(amount: number): string {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(amount);
}

export function formatPct(amount: number): string {
  return `${(amount * 100).toFixed(2)}%`;
}

export function formatTimestamp(ts: number): string {
  return new Date(ts * 1000).toISOString();
}

export function sleep(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

export function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

export function calculatePositionSize(
  portfolioValue: number,
  maxPositionPct: number,
  price: number,
  leverage: number = 1
): number {
  const maxNotional = portfolioValue * maxPositionPct * leverage;
  return maxNotional / price;
}

export function calculateLeverage(
  positionSize: number,
  entryPrice: number,
  collateral: number
): number {
  return (positionSize * entryPrice) / collateral;
}

export async function getPriorityFee(connection: any, recentFee: number = 50000): Promise<number> {
  try {
    const fees = await connection.getRecentPrioritizationFees();
    if (fees && fees.length > 0) {
      const avgFee = fees.reduce((a: number, b: any) => a + b.prioritizationFee, 0) / fees.length;
      return Math.max(avgFee, recentFee);
    }
  } catch {}
  return recentFee;
}
