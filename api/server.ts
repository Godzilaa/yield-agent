import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import authRoutes from './routes/auth.js';
import tradesRoutes from './routes/trades.js';
import positionsRoutes from './routes/positions.js';
import portfolioRoutes from './routes/portfolio.js';
import withdrawRoutes from './routes/withdraw.js';
import agentRoutes from './routes/agent.js';
import hermesRoutes from './routes/hermes.js';
import liveRoutes from './routes/live.js';

const app = express();
const PORT = process.env.PORT || 3001;

app.use(helmet());
app.use(cors());
app.use(express.json());

const limiter = rateLimit({
  windowMs: 60 * 1000,
  max: 100,
  message: { error: 'Too many requests, please try again later' }
});

app.use('/api', limiter);
app.use('/api/auth', authRoutes);
app.use('/api/trades', tradesRoutes);
app.use('/api/trades', positionsRoutes);
app.use('/api/portfolio', portfolioRoutes);
app.use('/api/withdraw', withdrawRoutes);
app.use('/api/agent', agentRoutes);
app.use('/api/hermes', hermesRoutes);
app.use('/api/live', liveRoutes);

app.get('/health', (_, res) => res.json({ status: 'ok', timestamp: Date.now() }));

app.listen(PORT, () => {
  console.log(`[API] Server running on port ${PORT}`);
});

export default app;