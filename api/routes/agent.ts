import { Router, Request, Response } from 'express';
import { z } from 'zod';
import { authMiddleware } from '../middleware/auth.js';
import { createAgent, getAgent, getUserAgents, type AgentConfig } from '../services/tradingAgent.js';
import { TIER_CONFIG } from '../services/subscription.js';

const router = Router();

router.use(authMiddleware);

const createAgentSchema = z.object({
  strategy: z.enum(['shark', 'wolf', 'grid']),
  maxLeverage: z.number().min(1).max(10).optional(),
  maxPositionSize: z.number().min(0.1).max(100).optional(),
  stopLossPct: z.number().min(0).max(1).optional(),
  takeProfitPct: z.number().min(0).max(1).optional()
});

const tradeSchema = z.object({
  agentId: z.string(),
  direction: z.enum(['long', 'short']),
  size: z.number().positive(),
  leverage: z.number().min(1).max(10),
  market: z.string().default('SOL-PERP')
});

router.post('/create', (req: Request, res: Response) => {
  try {
    const body = createAgentSchema.parse(req.body);
    const apiKey = (req as any).apiKey;
    
    const agent = createAgent(apiKey.userId, apiKey.walletAddress, body);
    const state = agent.getState();
    
    console.log(`[AGENT] Created for user ${apiKey.walletAddress.slice(0, 8)}... with ${body.strategy} strategy`);
    
    res.json({
      success: true,
      agent: {
        agentId: state.agentId,
        strategy: state.config.strategy,
        isActive: state.isActive,
        maxLeverage: state.config.maxLeverage
      }
    });
  } catch (err) {
    res.status(400).json({ error: 'Invalid request' });
  }
});

router.post('/trade', async (req: Request, res: Response) => {
  try {
    const body = tradeSchema.parse(req.body);
    const apiKey = (req as any).apiKey;
    
    const agent = getAgent(body.agentId);
    if (!agent || agent.getState().userId !== apiKey.userId) {
      res.status(404).json({ error: 'Agent not found' });
      return;
    }

    const result = await agent.executeTrade(body.direction, body.size, body.leverage, body.market);
    
    res.json({
      success: true,
      ...result,
      feeNote: '10% performance fee on profitable trades'
    });
  } catch (err: any) {
    res.status(400).json({ error: err.message || 'Trade failed' });
  }
});

router.post('/close', async (req: Request, res: Response) => {
  try {
    const { agentId, positionId } = req.body;
    const apiKey = (req as any).apiKey;
    
    const agent = getAgent(agentId);
    if (!agent || agent.getState().userId !== apiKey.userId) {
      res.status(404).json({ error: 'Agent not found' });
      return;
    }

    const result = await agent.monitorAndClose(positionId);
    
    res.json({
      success: true,
      ...result
    });
  } catch (err) {
    res.status(400).json({ error: 'Failed to close position' });
  }
});

router.get('/list', (req: Request, res: Response) => {
  const apiKey = (req as any).apiKey;
  const agents = getUserAgents(apiKey.userId);
  
  res.json({
    agents: agents.map(a => a.getState())
  });
});

router.get('/:agentId', (req: Request, res: Response) => {
  const apiKey = (req as any).apiKey;
  const agent = getAgent(req.params.agentId);
  
  if (!agent || agent.getState().userId !== apiKey.userId) {
    res.status(404).json({ error: 'Agent not found' });
    return;
  }
  
  res.json({ agent: agent.getState() });
});

router.post('/:agentId/start', (req: Request, res: Response) => {
  const apiKey = (req as any).apiKey;
  const agent = getAgent(req.params.agentId);
  
  if (!agent || agent.getState().userId !== apiKey.userId) {
    res.status(404).json({ error: 'Agent not found' });
    return;
  }
  
  agent.activate();
  res.json({ success: true, status: 'active' });
});

router.post('/:agentId/stop', (req: Request, res: Response) => {
  const apiKey = (req as any).apiKey;
  const agent = getAgent(req.params.agentId);
  
  if (!agent || agent.getState().userId !== apiKey.userId) {
    res.status(404).json({ error: 'Agent not found' });
    return;
  }
  
  agent.deactivate();
  res.json({ success: true, status: 'inactive' });
});

router.post('/:agentId/strategy', (req: Request, res: Response) => {
  const { strategy } = req.body;
  const apiKey = (req as any).apiKey;
  const agent = getAgent(req.params.agentId);
  
  if (!agent || agent.getState().userId !== apiKey.userId) {
    res.status(404).json({ error: 'Agent not found' });
    return;
  }
  
  if (!['shark', 'wolf', 'grid'].includes(strategy)) {
    res.status(400).json({ error: 'Invalid strategy' });
    return;
  }
  
  agent.setStrategy(strategy);
  res.json({ success: true, strategy });
});

export default router;