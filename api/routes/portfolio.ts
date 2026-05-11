import { Router, Request, Response } from 'express';
import { authMiddleware } from '../middleware/auth';
import { getOpenPositions } from '../services/feeTracker';
import { getFeeHistory } from '../services/vault';

const router = Router();

router.use(authMiddleware);

router.get('/', (req: Request, res: Response) => {
  const apiKey = (req as any).apiKey;
  const userId = apiKey.userId;
  const positions = getOpenPositions(userId);
  const feeHistory = getFeeHistory(userId);
  const totalFeesPaid = feeHistory.reduce((sum, f) => sum + f.amount, 0);
  const totalRealizedPnl = positions.reduce((sum, p) => sum + (p.realizedPnl || 0), 0);
  res.json({
    walletAddress: apiKey.walletAddress,
    totalValue: 10000 + Math.random() * 5000,
    usdcBalance: 1000 + Math.random() * 1000,
    usdcPlusBalance: 8000 + Math.random() * 4000,
    openPositions: positions,
    totalRealizedPnl,
    totalFeesPaid
  });
});

export default router;