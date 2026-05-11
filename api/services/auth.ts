import { v4 as uuidv4 } from 'uuid';
import * as crypto from 'crypto';
import db from '../db';
import type { User, ApiKey } from './types';

export function hashApiKey(key: string): string {
  return crypto.createHash('sha256').update(key).digest('hex');
}

export function generateApiKey(): { keyId: string; key: string; keyHash: string } {
  const keyId = uuidv4();
  const key = `ay_${uuidv4().replace(/-/g, '')}${uuidv4().replace(/-/g, '')}`;
  const keyHash = hashApiKey(key);
  return { keyId, key, keyHash };
}

export function registerUser(walletAddress: string): { user: User; apiKey: string } {
  const existingUser = db.prepare('SELECT * FROM users WHERE wallet_address = ?').get(walletAddress);
  if (existingUser) {
    throw new Error('User already exists');
  }

  const userId = uuidv4();
  const now = Date.now();
  const { keyId, key, keyHash } = generateApiKey();

  db.prepare('INSERT INTO users (id, wallet_address, created_at, tier) VALUES (?, ?, ?, ?)').run(userId, walletAddress, now, 'free');
  db.prepare('INSERT INTO api_keys (key_id, user_id, key_hash, created_at) VALUES (?, ?, ?, ?)').run(keyId, userId, keyHash, now);

  return {
    user: { id: userId, walletAddress, createdAt: now, tier: 'free', totalFeesEarned: 0 },
    apiKey: key
  };
}

export function validateApiKey(key: string): ApiKey | null {
  const keyHash = hashApiKey(key);
  const result = db.prepare(`
    SELECT ak.*, u.wallet_address 
    FROM api_keys ak 
    JOIN users u ON ak.user_id = u.id 
    WHERE ak.key_hash = ? AND ak.active = 1
  `).get(keyHash) as any;

  if (result) {
    db.prepare('UPDATE api_keys SET last_used_at = ? WHERE key_id = ?').run(Date.now(), result.key_id);
    return {
      keyId: result.key_id,
      userId: result.user_id,
      walletAddress: result.wallet_address,
      createdAt: result.created_at,
      lastUsedAt: result.last_used_at,
      rateLimit: result.rate_limit
    };
  }
  return null;
}

export function loginUser(walletAddress: string): { apiKey: ApiKey } | null {
  const result = db.prepare(`
    SELECT ak.*, u.wallet_address 
    FROM api_keys ak 
    JOIN users u ON ak.user_id = u.id 
    WHERE u.wallet_address = ? AND ak.active = 1
    ORDER BY ak.created_at DESC LIMIT 1
  `).get(walletAddress) as any;

  if (result) {
    db.prepare('UPDATE api_keys SET last_used_at = ? WHERE key_id = ?').run(Date.now(), result.key_id);
    return {
      apiKey: {
        keyId: result.key_id,
        userId: result.user_id,
        walletAddress: result.wallet_address,
        createdAt: result.created_at,
        lastUsedAt: result.last_used_at,
        rateLimit: result.rate_limit
      }
    };
  }
  return null;
}