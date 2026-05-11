import { Router, Request, Response } from 'express';
import { z } from 'zod';
import { authMiddleware } from '../middleware/auth';
import { recordPosition, getOpenPositions, getPositionHistory } from '../services/feeTracker';

const router = Router();

router.use(authMiddleware);

const executeSchema = z.object({
  strategy: z.enum(['shark', 'wolf', 'grid']),
  size: z.number().positive(),
  leverage: z.number().min(1).max(10),
  direction: z.enum(['long', 'short']),
  market: z.string().default('SOL-PERP')
});

router.post('/execute', async (req: Request, res: Response) => {
  try {
    const body = executeSchema.parse(req.body);
    const apiKey = (req as any).apiKey;
    const userId = apiKey.userId;
    const entryPrice = 150 + Math.random() * 20;
    const positionId = recordPosition({
      userId,
      market: body.market,
      direction: body.direction,
      size: body.size,
      entryPrice,
      leverage: body.leverage,
      openedAt: Date.now(),
      strategy: body.strategy
    });
    res.json({ success: true, positionId, entryPrice });
  } catch (err) {
    res.status(400).json({ error: 'Invalid request' });
  }
});

router.get('/positions', (req: Request, res: Response) => {
  const apiKey = (req as any).apiKey;
  const userId = apiKey.userId;
  const positions = getOpenPositions(userId);
  res.json({ positions });
});

router.get('/history', (req: Request, res: Response) => {
  const apiKey = (req as any).apiKey;
  const userId = apiKey.userId;
  const limit = parseInt(req.query.limit as string) || 50;
  const history = getPositionHistory(userId, limit);
  res.json({ history });
});

export default router;