import db from '../db';
import type { FeeTransaction } from './types';

const VAULT_WALLET = process.env.VAULT_WALLET || '';

export function getVaultBalance(): number {
  const result = db.prepare('SELECT SUM(amount) as total FROM fee_transactions').get() as any;
  return result?.total || 0;
}

export function getFeeHistory(userId: string): FeeTransaction[] {
  const rows = db.prepare('SELECT * FROM fee_transactions WHERE user_id = ? ORDER BY created_at DESC').all(userId) as any[];
  return rows.map(row => ({
    id: row.id,
    userId: row.user_id,
    positionId: row.position_id,
    amount: row.amount,
    createdAt: row.created_at
  }));
}

export function getTotalFeesCollected(): number {
  const result = db.prepare('SELECT SUM(amount) as total FROM fee_transactions').get() as any;
  return result?.total || 0;
}

export function getFeeByPosition(positionId: string): number {
  const row = db.prepare('SELECT fee_charged FROM positions WHERE position_id = ?').get(positionId) as any;
  return row?.fee_charged || 0;
}