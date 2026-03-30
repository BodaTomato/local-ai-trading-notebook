import { Router, Request, Response } from 'express';
import { getDb } from '../db/connection';
import { computeStats } from '../services/stats';
import { generateAiReview } from '../services/llm';
import { Trade, StrategyRun } from '../types';

const router = Router();

// POST /api/strategy-runs/:id/ai-review
router.post('/:id/ai-review', async (req: Request, res: Response) => {
  try {
    const db = getDb();
    const strategyRunId = Number(req.params.id);

    const run = db
      .prepare('SELECT * FROM strategy_runs WHERE id = ?')
      .get(strategyRunId) as StrategyRun | undefined;

    if (!run) {
      res.status(404).json({ error: 'Not found', message: 'Strategy run not found' });
      return;
    }

    const trades = db
      .prepare('SELECT * FROM trades WHERE strategy_run_id = ? ORDER BY timestamp ASC')
      .all(strategyRunId) as Trade[];

    if (trades.length === 0) {
      res.status(400).json({
        error: 'No trades',
        message: 'Add some trades before generating an AI review',
      });
      return;
    }

    const stats = computeStats(trades);
    const { parsed, raw, model } = await generateAiReview(
      run.name,
      run.instrument,
      trades,
      stats
    );

    const result = db
      .prepare(
        `INSERT INTO ai_commentaries (strategy_run_id, summary, what_works, what_fails, risks_and_psychology, suggestions, raw_response, model_used)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        strategyRunId,
        parsed.summary,
        parsed.what_works,
        parsed.what_fails,
        parsed.risks_and_psychology,
        parsed.suggestions,
        raw,
        model
      );

    const created = db
      .prepare('SELECT * FROM ai_commentaries WHERE id = ?')
      .get(result.lastInsertRowid);
    res.status(201).json(created);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    if (message.includes('OPENROUTER_API_KEY')) {
      res.status(400).json({ error: 'Configuration required', message });
    } else {
      res.status(500).json({ error: 'AI review failed', message });
    }
  }
});

// GET /api/strategy-runs/:id/ai-reviews
router.get('/:id/ai-reviews', (req: Request, res: Response) => {
  const db = getDb();
  const reviews = db
    .prepare(
      'SELECT * FROM ai_commentaries WHERE strategy_run_id = ? ORDER BY created_at DESC'
    )
    .all(Number(req.params.id));
  res.json(reviews);
});

export default router;
