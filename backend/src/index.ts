import dotenv from 'dotenv';
dotenv.config(); // Does not override existing env vars by default

import express from 'express';
import cors from 'cors';
import path from 'path';
import { getDb } from './db/connection';
import { initializeSchema } from './db/schema';
import { errorHandler } from './middleware/errorHandler';
import strategyRunsRouter from './routes/strategyRuns';
import tradesRouter from './routes/trades';
import aiCommentaryRouter from './routes/aiCommentary';
import diaryRouter from './routes/diary';
import marketDataRouter from './routes/marketData';
import templatesRouter from './routes/templates';
import pdfExportRouter from './routes/pdfExport';

const app = express();
const PORT = parseInt(process.env.PORT || '3001', 10);

// Middleware
app.use(cors({ origin: ['http://localhost:5173', 'http://127.0.0.1:5173'] }));
app.use(express.json({ limit: '10mb' }));

// Initialize database
const db = getDb();
initializeSchema(db);

// API Routes
app.use('/api/strategy-runs', strategyRunsRouter);
app.use('/api', tradesRouter);
app.use('/api/strategy-runs', aiCommentaryRouter);
app.use('/api', diaryRouter);
app.use('/api/market-data', marketDataRouter);
app.use('/api/templates', templatesRouter);
app.use('/api/strategy-runs', pdfExportRouter);

// Serve frontend in production
if (process.env.NODE_ENV === 'production') {
  const frontendPath = path.join(__dirname, '../../frontend/dist');
  app.use(express.static(frontendPath));
  app.get('*', (_req, res) => {
    res.sendFile(path.join(frontendPath, 'index.html'));
  });
}

// Error handler
app.use(errorHandler);

// Start server
if (process.env.NODE_ENV !== 'test') {
  app.listen(PORT, () => {
    console.log(`Backend server running on http://localhost:${PORT}`);
    console.log(`Database: ${process.env.DB_PATH || './data/trading.db'}`);
    if (!process.env.OPENROUTER_API_KEY || process.env.OPENROUTER_API_KEY === 'your_openrouter_api_key_here') {
      console.log('Warning: OPENROUTER_API_KEY not set — AI features will be disabled');
    }
  });
}

export default app;
