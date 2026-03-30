import { Router, Request, Response } from 'express';
import { getDb } from '../db/connection';
import { computePnl } from '../services/pnl';

const router = Router();

// GET /api/strategy-runs/:id/trades
router.get('/strategy-runs/:id/trades', (req: Request, res: Response) => {
  const db = getDb();
  const { side, tags, start_date, end_date } = req.query;

  let query = 'SELECT * FROM trades WHERE strategy_run_id = ?';
  const params: unknown[] = [Number(req.params.id)];

  if (side) {
    query += ' AND side = ?';
    params.push(side);
  }

  if (start_date) {
    query += ' AND timestamp >= ?';
    params.push(start_date);
  }

  if (end_date) {
    query += ' AND timestamp <= ?';
    params.push(end_date);
  }

  query += ' ORDER BY timestamp DESC';

  let trades = db.prepare(query).all(...params) as Array<Record<string, unknown>>;

  if (tags) {
    const filterTags = (tags as string).split(',');
    trades = trades.filter((t) => {
      if (!t.tags) return false;
      try {
        const tradeTags = JSON.parse(t.tags as string);
        return filterTags.some((ft) => tradeTags.includes(ft));
      } catch {
        return false;
      }
    });
  }

  res.json(trades);
});

// POST /api/strategy-runs/:id/trades
router.post('/strategy-runs/:id/trades', (req: Request, res: Response) => {
  const db = getDb();
  const strategyRunId = Number(req.params.id);

  const run = db.prepare('SELECT id FROM strategy_runs WHERE id = ?').get(strategyRunId);
  if (!run) {
    res.status(404).json({ error: 'Not found', message: 'Strategy run not found' });
    return;
  }

  const { timestamp, side, size, entry_price, exit_price, fees, tags, notes } = req.body;

  if (!timestamp || !side || !size || entry_price === undefined) {
    res.status(400).json({
      error: 'Validation error',
      message: 'timestamp, side, size, and entry_price are required',
    });
    return;
  }

  const pnl = computePnl(side, entry_price, exit_price ?? null, size, fees || 0);

  const result = db
    .prepare(
      `INSERT INTO trades (strategy_run_id, timestamp, side, size, entry_price, exit_price, fees, tags, notes, pnl)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      strategyRunId,
      timestamp,
      side,
      size,
      entry_price,
      exit_price ?? null,
      fees || 0,
      tags ? JSON.stringify(tags) : null,
      notes || null,
      pnl
    );

  const created = db.prepare('SELECT * FROM trades WHERE id = ?').get(result.lastInsertRowid);
  res.status(201).json(created);
});

// PUT /api/trades/:id
router.put('/trades/:id', (req: Request, res: Response) => {
  const db = getDb();
  const existing = db.prepare('SELECT * FROM trades WHERE id = ?').get(Number(req.params.id)) as Record<string, unknown> | undefined;

  if (!existing) {
    res.status(404).json({ error: 'Not found', message: 'Trade not found' });
    return;
  }

  const { timestamp, side, size, entry_price, exit_price, fees, tags, notes } = req.body;

  const newSide = side || existing.side;
  const newEntryPrice = entry_price !== undefined ? entry_price : existing.entry_price;
  const newExitPrice = exit_price !== undefined ? exit_price : existing.exit_price;
  const newSize = size !== undefined ? size : existing.size;
  const newFees = fees !== undefined ? fees : existing.fees;

  const pnl = computePnl(
    newSide as string,
    newEntryPrice as number,
    newExitPrice as number | null,
    newSize as number,
    newFees as number
  );

  db.prepare(
    `UPDATE trades SET
      timestamp = COALESCE(?, timestamp),
      side = COALESCE(?, side),
      size = COALESCE(?, size),
      entry_price = COALESCE(?, entry_price),
      exit_price = ?,
      fees = COALESCE(?, fees),
      tags = ?,
      notes = ?,
      pnl = ?
    WHERE id = ?`
  ).run(
    timestamp,
    side,
    size,
    entry_price,
    newExitPrice,
    fees,
    tags !== undefined ? (tags ? JSON.stringify(tags) : null) : (existing.tags as string | null),
    notes !== undefined ? notes : (existing.notes as string | null),
    pnl,
    req.params.id
  );

  const updated = db.prepare('SELECT * FROM trades WHERE id = ?').get(Number(req.params.id));
  res.json(updated);
});

// DELETE /api/trades/:id
router.delete('/trades/:id', (req: Request, res: Response) => {
  const db = getDb();
  const existing = db.prepare('SELECT id FROM trades WHERE id = ?').get(Number(req.params.id));

  if (!existing) {
    res.status(404).json({ error: 'Not found', message: 'Trade not found' });
    return;
  }

  db.prepare('DELETE FROM trades WHERE id = ?').run(Number(req.params.id));
  res.json({ message: 'Deleted successfully' });
});

// POST /api/strategy-runs/:id/trades/import - CSV import
router.post('/strategy-runs/:id/trades/import', (req: Request, res: Response) => {
  const db = getDb();
  const strategyRunId = Number(req.params.id);

  const run = db.prepare('SELECT id FROM strategy_runs WHERE id = ?').get(strategyRunId);
  if (!run) {
    res.status(404).json({ error: 'Not found', message: 'Strategy run not found' });
    return;
  }

  const { trades } = req.body;
  if (!Array.isArray(trades) || trades.length === 0) {
    res.status(400).json({ error: 'Validation error', message: 'trades array is required' });
    return;
  }

  const insert = db.prepare(
    `INSERT INTO trades (strategy_run_id, timestamp, side, size, entry_price, exit_price, fees, tags, notes, pnl)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  );

  const importTx = db.transaction((rows: typeof trades) => {
    const imported = [];
    for (const row of rows) {
      const pnl = computePnl(
        row.side,
        row.entry_price,
        row.exit_price ?? null,
        row.size,
        row.fees || 0
      );

      const result = insert.run(
        strategyRunId,
        row.timestamp,
        row.side,
        row.size,
        row.entry_price,
        row.exit_price ?? null,
        row.fees || 0,
        row.tags ? JSON.stringify(row.tags) : null,
        row.notes || null,
        pnl
      );
      imported.push(result.lastInsertRowid);
    }
    return imported;
  });

  const ids = importTx(trades);
  res.status(201).json({ imported: ids.length, ids });
});

export default router;
