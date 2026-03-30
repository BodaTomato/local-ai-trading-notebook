import { Router, Request, Response } from 'express';
import { getDb } from '../db/connection';
import { computeStats } from '../services/stats';
import { computeCumulativePnl } from '../services/pnl';
import { generatePostMortem } from '../services/postmortem';
import { Trade, StrategyRun, AiCommentary } from '../types';

const router = Router();

// GET /api/strategy-runs
router.get('/', (_req: Request, res: Response) => {
  const db = getDb();
  const runs = db
    .prepare(
      `SELECT sr.*,
        COALESCE(SUM(t.pnl), 0) as total_pnl,
        COUNT(t.id) as trade_count
      FROM strategy_runs sr
      LEFT JOIN trades t ON t.strategy_run_id = sr.id
      GROUP BY sr.id
      ORDER BY sr.created_at DESC`
    )
    .all();
  res.json(runs);
});

// GET /api/strategy-runs/:id
router.get('/:id', (req: Request, res: Response) => {
  const db = getDb();
  const run = db
    .prepare('SELECT * FROM strategy_runs WHERE id = ?')
    .get(req.params.id);

  if (!run) {
    res.status(404).json({ error: 'Not found', message: 'Strategy run not found' });
    return;
  }

  res.json(run);
});

// POST /api/strategy-runs
router.post('/', (req: Request, res: Response) => {
  const db = getDb();
  const { name, instrument, timeframe, account_type, start_date, end_date, notes, status, tags, template } = req.body;

  if (!name || !instrument || !timeframe || !start_date) {
    res.status(400).json({
      error: 'Validation error',
      message: 'name, instrument, timeframe, and start_date are required',
    });
    return;
  }

  const result = db
    .prepare(
      `INSERT INTO strategy_runs (name, instrument, timeframe, account_type, start_date, end_date, notes, status, tags, template)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      name,
      instrument,
      timeframe,
      account_type || 'paper',
      start_date,
      end_date || null,
      notes || null,
      status || 'active',
      tags ? JSON.stringify(tags) : null,
      template || null
    );

  const created = db
    .prepare('SELECT * FROM strategy_runs WHERE id = ?')
    .get(result.lastInsertRowid);
  res.status(201).json(created);
});

// PUT /api/strategy-runs/:id
router.put('/:id', (req: Request, res: Response) => {
  const db = getDb();
  const existing = db
    .prepare('SELECT * FROM strategy_runs WHERE id = ?')
    .get(req.params.id);

  if (!existing) {
    res.status(404).json({ error: 'Not found', message: 'Strategy run not found' });
    return;
  }

  const { name, instrument, timeframe, account_type, start_date, end_date, notes, status, tags, template } = req.body;

  db.prepare(
    `UPDATE strategy_runs SET
      name = COALESCE(?, name),
      instrument = COALESCE(?, instrument),
      timeframe = COALESCE(?, timeframe),
      account_type = COALESCE(?, account_type),
      start_date = COALESCE(?, start_date),
      end_date = ?,
      notes = ?,
      status = COALESCE(?, status),
      tags = ?,
      template = ?,
      updated_at = datetime('now')
    WHERE id = ?`
  ).run(
    name,
    instrument,
    timeframe,
    account_type,
    start_date,
    end_date !== undefined ? end_date : null,
    notes !== undefined ? notes : null,
    status,
    tags !== undefined ? (tags ? JSON.stringify(tags) : null) : null,
    template !== undefined ? template : null,
    req.params.id
  );

  const updated = db
    .prepare('SELECT * FROM strategy_runs WHERE id = ?')
    .get(req.params.id);
  res.json(updated);
});

// DELETE /api/strategy-runs/:id
router.delete('/:id', (req: Request, res: Response) => {
  const db = getDb();
  const existing = db
    .prepare('SELECT * FROM strategy_runs WHERE id = ?')
    .get(req.params.id);

  if (!existing) {
    res.status(404).json({ error: 'Not found', message: 'Strategy run not found' });
    return;
  }

  db.prepare('DELETE FROM strategy_runs WHERE id = ?').run(req.params.id);
  res.json({ message: 'Deleted successfully' });
});

// GET /api/strategy-runs/:id/stats
router.get('/:id/stats', (req: Request, res: Response) => {
  const db = getDb();

  const trades = db
    .prepare('SELECT * FROM trades WHERE strategy_run_id = ? ORDER BY timestamp ASC')
    .all(Number(req.params.id)) as Trade[];

  const stats = computeStats(trades);
  res.json(stats);
});

// GET /api/strategy-runs/:id/cumulative-pnl
router.get('/:id/cumulative-pnl', (req: Request, res: Response) => {
  const db = getDb();

  const trades = db
    .prepare('SELECT * FROM trades WHERE strategy_run_id = ? ORDER BY timestamp ASC')
    .all(Number(req.params.id)) as Trade[];

  const cumulativePnl = computeCumulativePnl(trades);
  res.json(cumulativePnl);
});

// POST /api/strategy-runs/:id/postmortem
router.post('/:id/postmortem', (req: Request, res: Response) => {
  const db = getDb();

  const run = db
    .prepare('SELECT * FROM strategy_runs WHERE id = ?')
    .get(Number(req.params.id)) as StrategyRun | undefined;

  if (!run) {
    res.status(404).json({ error: 'Not found', message: 'Strategy run not found' });
    return;
  }

  const trades = db
    .prepare('SELECT * FROM trades WHERE strategy_run_id = ? ORDER BY timestamp ASC')
    .all(Number(req.params.id)) as Trade[];

  const stats = computeStats(trades);

  const latestCommentary = (db
    .prepare(
      'SELECT * FROM ai_commentaries WHERE strategy_run_id = ? ORDER BY created_at DESC LIMIT 1'
    )
    .get(Number(req.params.id)) as AiCommentary | undefined) || null;

  const markdown = generatePostMortem(run, trades, stats, latestCommentary);
  res.json({ markdown });
});

// GET /api/tags - get all unique tags
router.get('/meta/tags', (_req: Request, res: Response) => {
  const db = getDb();

  const runTags = db
    .prepare("SELECT tags FROM strategy_runs WHERE tags IS NOT NULL AND tags != 'null'")
    .all() as Array<{ tags: string }>;

  const tradeTags = db
    .prepare("SELECT tags FROM trades WHERE tags IS NOT NULL AND tags != 'null'")
    .all() as Array<{ tags: string }>;

  const allTags = new Set<string>();
  for (const row of [...runTags, ...tradeTags]) {
    try {
      const parsed = JSON.parse(row.tags);
      if (Array.isArray(parsed)) {
        parsed.forEach((t: string) => allTags.add(t));
      }
    } catch {
      // skip invalid
    }
  }

  res.json([...allTags].sort());
});

// GET /api/tags/summary - PnL by tag
router.get('/meta/tags-summary', (_req: Request, res: Response) => {
  const db = getDb();

  const trades = db
    .prepare("SELECT tags, pnl FROM trades WHERE tags IS NOT NULL AND tags != 'null' AND pnl IS NOT NULL")
    .all() as Array<{ tags: string; pnl: number }>;

  const tagStats: Record<string, { totalPnl: number; count: number; wins: number }> = {};

  for (const trade of trades) {
    try {
      const parsed = JSON.parse(trade.tags);
      if (Array.isArray(parsed)) {
        for (const tag of parsed) {
          if (!tagStats[tag]) {
            tagStats[tag] = { totalPnl: 0, count: 0, wins: 0 };
          }
          tagStats[tag].totalPnl += trade.pnl;
          tagStats[tag].count += 1;
          if (trade.pnl > 0) tagStats[tag].wins += 1;
        }
      }
    } catch {
      // skip
    }
  }

  const summary = Object.entries(tagStats).map(([tag, s]) => ({
    tag,
    totalPnl: Math.round(s.totalPnl * 100) / 100,
    tradeCount: s.count,
    winRate: s.count > 0 ? Math.round((s.wins / s.count) * 100 * 100) / 100 : 0,
  }));

  res.json(summary);
});

export default router;
