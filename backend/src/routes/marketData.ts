import { Router, Request, Response } from 'express';
import { getTicker, getKlines } from '../services/marketData';

const router = Router();

// GET /api/market-data/:symbol
router.get('/:symbol', async (req: Request, res: Response) => {
  try {
    const symbol = req.params.symbol as string;
    const ticker = await getTicker(symbol);
    res.json(ticker);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    res.status(400).json({
      error: 'Market data error',
      message: `Market data not available for this instrument. ${message}`,
    });
  }
});

// GET /api/market-data/:symbol/klines
router.get('/:symbol/klines', async (req: Request, res: Response) => {
  try {
    const symbol = req.params.symbol as string;
    const interval = (req.query.interval as string) || '1h';
    const limit = parseInt(req.query.limit as string) || 24;
    const klines = await getKlines(symbol, interval, limit);
    res.json(klines);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    res.status(400).json({
      error: 'Market data error',
      message: `Kline data not available for this instrument. ${message}`,
    });
  }
});

export default router;
