import type { Request, Response, NextFunction } from 'express';
import { validateApiKey } from '../services/auth.js';

export function authMiddleware(req: Request, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Missing or invalid authorization header' });
    return;
  }

  const key = authHeader.slice(7);
  const apiKey = validateApiKey(key);
  
  if (!apiKey) {
    res.status(401).json({ error: 'Invalid API key' });
    return;
  }

  (req as any).apiKey = apiKey;
  next();
}