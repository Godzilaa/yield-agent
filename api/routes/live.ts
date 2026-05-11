import { Router, Request, Response } from 'express';
import { authMiddleware } from '../middleware/auth.js';
import { getAgent } from '../services/tradingAgent.js';

const router = Router();

router.use(authMiddleware);

router.get('/status', (req: Request, res: Response) => {
  try {
    const apiKey = (req as any).apiKey;
    const agents = getAgent ? getAgent(apiKey.userId) : null;
    
    res.json({
      running: true,
      timestamp: Date.now(),
      wallet: apiKey.walletAddress,
      strategy: 'wolf',
    });
  } catch {
    res.json({
      running: false,
      timestamp: Date.now(),
    });
  }
});

router.get('/positions', (req: Request, res: Response) => {
  const apiKey = (req as any).apiKey;
  
  res.json({
    positions: [],
    totalValue: 0,
  });
});

router.get('/portfolio', (req: Request, res: Response) => {
  const apiKey = (req as any).apiKey;
  const wallet = apiKey.walletAddress;
  
  res.json({
    walletAddress: wallet,
    totalValue: 0,
    usdcBalance: 0,
    usdcPlusBalance: 0,
    openPositions: [],
    totalRealizedPnl: 0,
    totalFeesPaid: 0,
  });
});

router.get('/market', async (req: Request, res: Response) => {
  const rpcUrl = process.env.SOLANA_RPC_URL || "https://api.mainnet-beta.solana.com";
  
  try {
    const { Connection } = await import('@solana/web3.js');
    const connection = new Connection(rpcUrl, 'confirmed');
    const { Blockhash } = await connection.getLatestBlockhash();
    
    res.json({
      connected: true,
      blockhash: Blockhash,
      timestamp: Date.now(),
    });
  } catch {
    res.json({
      connected: false,
      timestamp: Date.now(),
    });
  }
});

export default router;