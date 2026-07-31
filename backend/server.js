import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import rateLimit from 'express-rate-limit';

import './src/config/db.js'; // ensures DB + schema are initialized on boot
import analyzeRoutes from './src/routes/analyze.js';
import historyRoutes from './src/routes/history.js';
import reportRoutes from './src/routes/reports.js';
import { errorHandler } from './src/middleware/errorHandler.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 4000;

app.use(
  cors({
    origin: process.env.FRONTEND_ORIGIN || 'http://localhost:5173',
  })
);
app.use(express.json({ limit: '2mb' }));

// Basic rate limiting on the expensive LLM-backed endpoint
const analyzeLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 10,
  message: { error: 'Too many analysis requests. Please wait a moment and try again.' },
});

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.use('/api/analyze', analyzeLimiter, analyzeRoutes);
app.use('/api/history', historyRoutes);
app.use('/api/reports', reportRoutes);

app.use((req, res) => {
  res.status(404).json({ error: 'Not found.' });
});

app.use(errorHandler);

app.listen(PORT, () => {
  console.log(`🚀 AI Code Review backend listening on http://localhost:${PORT}`);
});
