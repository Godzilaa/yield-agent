import { Router, Request, Response } from 'express';
import { z } from 'zod';
import { authMiddleware } from '../middleware/auth';
import * as nacl from 'tweetnacl';

const router = Router();

router.use(authMiddleware);

const withdrawSchema = z.object({
  amount: z.number().positive(),
  signature: z.string(),
  message: z.string()
});

router.post('/withdraw', (req: Request, res: Response) => {
  try {
    const body = withdrawSchema.parse(req.body);
    const apiKey = (req as any).apiKey;
    
    const decodedSig = Buffer.from(body.signature, 'base64');
    const decodedMsg = new TextEncoder().encode(body.message);
    const walletAddressBytes = Buffer.from(apiKey.walletAddress, 'base64');

    const isValid = nacl.sign.detached.verify(
      decodedMsg,
      decodedSig,
      walletAddressBytes
    );

    if (!isValid) {
      res.status(403).json({ error: 'Invalid signature' });
      return;
    }

    console.log(`[WITHDRAW] User ${apiKey.walletAddress} withdrawing ${body.amount} USDC`);
    
    res.json({
      success: true,
      message: `Withdrawal request for ${body.amount} USDC submitted. Will be processed on-chain.`
    });
  } catch (err) {
    res.status(400).json({ error: 'Invalid request' });
  }
});

export default router;