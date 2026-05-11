import { Router, Request, Response } from 'express';
import { z } from 'zod';
import { authMiddleware } from '../middleware/auth';
import { closePosition } from '../services/feeTracker';

const router = Router();

router.use(authMiddleware);

const closeSchema = z.object({
  positionId: z.string().uuid()
});

router.post('/close', (req: Request, res: Response) => {
  try {
    const { positionId } = closeSchema.parse(req.body);
    const closePrice = 150 + Math.random() * 20;
    const result = closePosition(positionId, closePrice);
    res.json({ success: true, ...result });
  } catch (err) {
    res.status(400).json({ error: 'Invalid request or position not found' });
  }
});

export default router;