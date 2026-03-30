import { Router, Request, Response } from 'express';
import { getDb } from '../db/connection';

const router = Router();

// GET /api/strategy-runs/:id/diary
router.get('/strategy-runs/:id/diary', (req: Request, res: Response) => {
  const db = getDb();
  const entries = db
    .prepare(
      'SELECT * FROM diary_entries WHERE strategy_run_id = ? ORDER BY date DESC'
    )
    .all(Number(req.params.id));
  res.json(entries);
});

// POST /api/strategy-runs/:id/diary
router.post('/strategy-runs/:id/diary', (req: Request, res: Response) => {
  const db = getDb();
  const strategyRunId = Number(req.params.id);

  const run = db.prepare('SELECT id FROM strategy_runs WHERE id = ?').get(strategyRunId);
  if (!run) {
    res.status(404).json({ error: 'Not found', message: 'Strategy run not found' });
    return;
  }

  const { date, risk_discipline, emotion, notes } = req.body;

  if (!date || risk_discipline === undefined || !emotion) {
    res.status(400).json({
      error: 'Validation error',
      message: 'date, risk_discipline, and emotion are required',
    });
    return;
  }

  if (risk_discipline < 1 || risk_discipline > 5) {
    res.status(400).json({
      error: 'Validation error',
      message: 'risk_discipline must be between 1 and 5',
    });
    return;
  }

  const validEmotions = ['fear', 'greed', 'boredom', 'confidence', 'anxiety', 'calm'];
  if (!validEmotions.includes(emotion)) {
    res.status(400).json({
      error: 'Validation error',
      message: `emotion must be one of: ${validEmotions.join(', ')}`,
    });
    return;
  }

  const result = db
    .prepare(
      `INSERT INTO diary_entries (strategy_run_id, date, risk_discipline, emotion, notes)
       VALUES (?, ?, ?, ?, ?)`
    )
    .run(strategyRunId, date, risk_discipline, emotion, notes || null);

  const created = db
    .prepare('SELECT * FROM diary_entries WHERE id = ?')
    .get(result.lastInsertRowid);
  res.status(201).json(created);
});

// DELETE /api/diary/:id
router.delete('/diary/:id', (req: Request, res: Response) => {
  const db = getDb();
  const existing = db
    .prepare('SELECT id FROM diary_entries WHERE id = ?')
    .get(Number(req.params.id));

  if (!existing) {
    res.status(404).json({ error: 'Not found', message: 'Diary entry not found' });
    return;
  }

  db.prepare('DELETE FROM diary_entries WHERE id = ?').run(Number(req.params.id));
  res.json({ message: 'Deleted successfully' });
});

export default router;
