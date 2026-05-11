import { Router, Request, Response } from 'express';
import { z } from 'zod';
import { authMiddleware } from '../middleware/auth.js';
import { createHermes, getHermes, getOwnerHermes, type Hermes } from '../services/hermes.js';
import { getSoulByName } from '../../lib/soul.js';

const router = Router();

router.use(authMiddleware);

const createHermesSchema = z.object({
  name: z.string().min(2).max(20),
  soulName: z.enum(['shark', 'wolf', 'grid']).default('shark'),
  personality: z.object({
    verbose: z.boolean().default(true),
    humor: z.boolean().default(true),
    explainTrades: z.boolean().default(true)
  }).optional()
});

const chatSchema = z.object({
  hermesId: z.string(),
  message: z.string().min(1).max(500)
});

const thinkSchema = z.object({
  hermesId: z.string(),
  prompt: z.string().min(1).max(500)
});

router.post('/create', async (req: Request, res: Response) => {
  try {
    const body = createHermesSchema.parse(req.body);
    const apiKey = (req as any).apiKey;
    
    const existingHermes = getOwnerHermes(apiKey.userId);
    const maxHermes = apiKey.rateLimit >= 100 ? 5 : 2;
    
    if (existingHermes.length >= maxHermes) {
      res.status(403).json({ error: `Maximum ${maxHermes} Hermeses allowed on your plan` });
      return;
    }
    
    const hermes = createHermes({
      name: body.name,
      soulName: body.soulName,
      ownerId: apiKey.userId,
      ownerWallet: apiKey.walletAddress,
      personality: body.personality || {
        verbose: true,
        humor: true,
        explainTrades: true
      }
    });
    
    console.log(`[HERMES] Created ${hermes.name} with ${hermes.soul.name} soul for ${apiKey.walletAddress.slice(0, 8)}...`);
    
    res.json({
      success: true,
      hermes: hermes.getState()
    });
  } catch (err) {
    res.status(400).json({ error: 'Invalid request' });
  }
});

router.post('/chat', async (req: Request, res: Response) => {
  try {
    const body = chatSchema.parse(req.body);
    const apiKey = (req as any).apiKey;
    
    const hermes = getHermes(body.hermesId);
    if (!hermes || hermes.ownerId !== apiKey.userId) {
      res.status(404).json({ error: 'Hermes not found' });
      return;
    }
    
    const response = await hermes.think(body.message);
    
    res.json({
      success: true,
      response,
      hermesId: hermes.id
    });
  } catch (err) {
    res.status(400).json({ error: 'Chat failed' });
  }
});

router.post('/think', async (req: Request, res: Response) => {
  try {
    const body = thinkSchema.parse(req.body);
    const apiKey = (req as any).apiKey;
    
    const hermes = getHermes(body.hermesId);
    if (!hermes || hermes.ownerId !== apiKey.userId) {
      res.status(404).json({ error: 'Hermes not found' });
      return;
    }
    
    const response = await hermes.think(body.prompt);
    const thoughts = hermes.getHistory().slice(-10);
    
    res.json({
      success: true,
      response,
      thoughts: thoughts.map(t => ({
        phase: t.phase,
        thought: t.thought,
        confidence: t.confidence
      })),
      hermesId: hermes.id
    });
  } catch (err) {
    res.status(400).json({ error: 'Thinking failed' });
  }
});

router.get('/list', (req: Request, res: Response) => {
  const apiKey = (req as any).apiKey;
  const hermesList = getOwnerHermes(apiKey.userId);
  
  res.json({
    hermes: hermesList.map(h => h.getState())
  });
});

router.get('/:hermesId', (req: Request, res: Response) => {
  const apiKey = (req as any).apiKey;
  const hermes = getHermes(req.params.hermesId);
  
  if (!hermes || hermes.ownerId !== apiKey.userId) {
    res.status(404).json({ error: 'Hermes not found' });
    return;
  }
  
  const state = hermes.getState();
  const thoughts = hermes.getHistory().slice(-10);
  const messages = hermes.getMessages().slice(-5);
  
  res.json({
    hermes: state,
    recentThoughts: thoughts,
    recentMessages: messages
  });
});

router.post('/:hermesId/start', (req: Request, res: Response) => {
  const apiKey = (req as any).apiKey;
  const hermes = getHermes(req.params.hermesId);
  
  if (!hermes || hermes.ownerId !== apiKey.userId) {
    res.status(404).json({ error: 'Hermes not found' });
    return;
  }
  
  hermes.start();
  res.json({ success: true, status: 'running' });
});

router.post('/:hermesId/stop', (req: Request, res: Response) => {
  const apiKey = (req as any).apiKey;
  const hermes = getHermes(req.params.hermesId);
  
  if (!hermes || hermes.ownerId !== apiKey.userId) {
    res.status(404).json({ error: 'Hermes not found' });
    return;
  }
  
  hermes.stop();
  res.json({ success: true, status: 'stopped' });
});

router.post('/:hermesId/soul', (req: Request, res: Response) => {
  const { soulName } = req.body;
  const apiKey = (req as any).apiKey;
  const hermes = getHermes(req.params.hermesId);
  
  if (!hermes || hermes.ownerId !== apiKey.userId) {
    res.status(404).json({ error: 'Hermes not found' });
    return;
  }
  
  if (!['shark', 'wolf', 'grid'].includes(soulName)) {
    res.status(400).json({ error: 'Invalid soul name' });
    return;
  }
  
  hermes.setSoul(soulName);
  
  res.json({
    success: true,
    soul: hermes.soul.name,
    soulData: hermes.soul
  });
});

export default router;