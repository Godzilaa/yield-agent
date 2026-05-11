import { v4 as uuidv4 } from 'uuid';
import db from '../db';
import type { Position, FeeTransaction, NewPosition } from './types';

const PERFORMANCE_FEE_RATE = 0.10;

export function calculateFee(realizedPnl: number): number {
  if (realizedPnl <= 0) return 0;
  return realizedPnl * PERFORMANCE_FEE_RATE;
}

export function recordPosition(position: NewPosition): string {
  const positionId = uuidv4();
  db.prepare(`
    INSERT INTO positions (position_id, user_id, market, direction, size, entry_price, leverage, opened_at, status, strategy)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'open', ?)
  `).run(positionId, position.userId, position.market, position.direction, position.size, position.entryPrice, position.leverage, position.openedAt, position.strategy);
  return positionId;
}

export function closePosition(positionId: string, closePrice: number): { feeCharged: number; netPnl: number } {
  const position = db.prepare('SELECT * FROM positions WHERE position_id = ?').get(positionId) as any;
  if (!position) throw new Error('Position not found');

  const pnl = position.direction === 'long'
    ? (closePrice - position.entry_price) * position.size
    : (position.entry_price - closePrice) * position.size;

  const feeCharged = calculateFee(pnl);
  const netPnl = pnl - feeCharged;
  const now = Date.now();

  db.prepare(`
    UPDATE positions 
    SET status = 'closed', closed_at = ?, realized_pnl = ?, fee_charged = ?
    WHERE position_id = ?
  `).run(now, pnl, feeCharged, positionId);

  db.prepare('UPDATE users SET total_fees_earned = total_fees_earned + ? WHERE id = ?').run(feeCharged, position.user_id);

  const feeTx: Omit<FeeTransaction, 'id'> = {
    userId: position.user_id,
    positionId,
    amount: feeCharged,
    createdAt: now
  };
  recordFeeTransaction(feeTx);

  return { feeCharged, netPnl };
}

export function recordFeeTransaction(tx: Omit<FeeTransaction, 'id'>): void {
  const id = uuidv4();
  db.prepare('INSERT INTO fee_transactions (id, user_id, position_id, amount, created_at) VALUES (?, ?, ?, ?, ?)').run(id, tx.userId, tx.positionId, tx.amount, tx.createdAt);
}

export function getOpenPositions(userId: string): Position[] {
  const rows = db.prepare("SELECT * FROM positions WHERE user_id = ? AND status = 'open'").all(userId) as any[];
  return rows.map(mapRowToPosition);
}

export function getPositionHistory(userId: string, limit = 50): Position[] {
  const rows = db.prepare("SELECT * FROM positions WHERE user_id = ? ORDER BY opened_at DESC LIMIT ?").all(userId, limit) as any[];
  return rows.map(mapRowToPosition);
}

function mapRowToPosition(row: any): Position {
  return {
    positionId: row.position_id,
    userId: row.user_id,
    market: row.market,
    direction: row.direction as 'long' | 'short',
    size: row.size,
    entryPrice: row.entry_price,
    leverage: row.leverage,
    openedAt: row.opened_at,
    status: row.status as 'open' | 'closed',
    closedAt: row.closed_at,
    realizedPnl: row.realized_pnl,
    feeCharged: row.fee_charged,
    strategy: row.strategy
  };
}