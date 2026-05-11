import { Router, Request, Response } from 'express';
import { z } from 'zod';
import { registerUser, loginUser } from '../services/auth';

const router = Router();

const registerSchema = z.object({
  walletAddress: z.string().min(32).max(64)
});

const loginSchema = z.object({
  walletAddress: z.string().min(32).max(64),
  signature: z.string().optional()
});

router.post('/register', (req: Request, res: Response) => {
  try {
    const body = registerSchema.parse(req.body);
    const { user, apiKey } = registerUser(body.walletAddress);
    res.json({ success: true, user, apiKey });
  } catch (err: any) {
    if (err.message === 'User already exists') {
      res.status(409).json({ error: err.message });
    } else {
      res.status(400).json({ error: 'Invalid request' });
    }
  }
});

router.post('/login', (req: Request, res: Response) => {
  try {
    const body = loginSchema.parse(req.body);
    const result = loginUser(body.walletAddress);
    if (!result) {
      res.status(404).json({ error: 'User not found' });
      return;
    }
    res.json({ success: true, apiKey: result.apiKey });
  } catch (err) {
    res.status(400).json({ error: 'Invalid request' });
  }
});

export default router;