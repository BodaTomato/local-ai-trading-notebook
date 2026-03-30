import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';

// Vitest hoists imports above top-level code, so we use vi.hoisted + dynamic import
let app: any;
let closeDbFn: () => void;

beforeAll(async () => {
  // Set env vars before loading the app module
  process.env.NODE_ENV = 'test';
  process.env.DB_PATH = ':memory:';

  // Dynamic import to ensure env vars are set first
  const mod = await import('../src/index');
  app = mod.default;
  const dbMod = await import('../src/db/connection');
  closeDbFn = dbMod.closeDb;
});

afterAll(() => {
  closeDbFn?.();
});

describe('Strategy Runs API', () => {
  it('GET /api/strategy-runs returns empty list initially', async () => {
    const res = await request(app).get('/api/strategy-runs');
    expect(res.status).toBe(200);
    expect(res.body).toEqual([]);
  });

  it('POST /api/strategy-runs creates a new run', async () => {
    const res = await request(app)
      .post('/api/strategy-runs')
      .send({
        name: 'Test Strategy',
        instrument: 'BTCUSDT',
        timeframe: '1h',
        start_date: '2024-01-01',
        tags: ['test', 'scalping'],
      });

    expect(res.status).toBe(201);
    expect(res.body.name).toBe('Test Strategy');
    expect(res.body.instrument).toBe('BTCUSDT');
    expect(res.body.status).toBe('active');
    expect(JSON.parse(res.body.tags)).toEqual(['test', 'scalping']);
  });

  it('GET /api/strategy-runs returns created runs', async () => {
    const res = await request(app).get('/api/strategy-runs');
    expect(res.status).toBe(200);
    expect(res.body.length).toBe(1);
    expect(res.body[0].name).toBe('Test Strategy');
    expect(res.body[0].trade_count).toBe(0);
  });

  it('GET /api/strategy-runs/:id returns a single run', async () => {
    const res = await request(app).get('/api/strategy-runs/1');
    expect(res.status).toBe(200);
    expect(res.body.name).toBe('Test Strategy');
  });

  it('GET /api/strategy-runs/:id returns 404 for missing run', async () => {
    const res = await request(app).get('/api/strategy-runs/999');
    expect(res.status).toBe(404);
  });

  it('POST /api/strategy-runs validates required fields', async () => {
    const res = await request(app)
      .post('/api/strategy-runs')
      .send({ name: 'Missing fields' });

    expect(res.status).toBe(400);
  });

  it('PUT /api/strategy-runs/:id updates a run', async () => {
    const res = await request(app)
      .put('/api/strategy-runs/1')
      .send({ status: 'completed' });

    expect(res.status).toBe(200);
    expect(res.body.status).toBe('completed');
  });
});

describe('Trades API', () => {
  it('POST /api/strategy-runs/:id/trades creates a trade with PnL', async () => {
    const res = await request(app)
      .post('/api/strategy-runs/1/trades')
      .send({
        timestamp: '2024-01-15T10:00:00Z',
        side: 'long',
        size: 1.0,
        entry_price: 42000,
        exit_price: 42500,
        fees: 5,
      });

    expect(res.status).toBe(201);
    expect(res.body.pnl).toBe(495); // (42500 - 42000) * 1 - 5
    expect(res.body.side).toBe('long');
  });

  it('POST creates short trade with correct PnL', async () => {
    const res = await request(app)
      .post('/api/strategy-runs/1/trades')
      .send({
        timestamp: '2024-01-15T14:00:00Z',
        side: 'short',
        size: 0.5,
        entry_price: 42800,
        exit_price: 42200,
        fees: 3,
      });

    expect(res.status).toBe(201);
    expect(res.body.pnl).toBe(297); // (42800 - 42200) * 0.5 - 3
  });

  it('POST creates open trade with null PnL', async () => {
    const res = await request(app)
      .post('/api/strategy-runs/1/trades')
      .send({
        timestamp: '2024-01-16T09:00:00Z',
        side: 'long',
        size: 2.0,
        entry_price: 41500,
      });

    expect(res.status).toBe(201);
    expect(res.body.pnl).toBeNull();
  });

  it('GET /api/strategy-runs/:id/trades lists trades', async () => {
    const res = await request(app).get('/api/strategy-runs/1/trades');
    expect(res.status).toBe(200);
    expect(res.body.length).toBe(3);
  });

  it('GET /api/strategy-runs/:id/trades filters by side', async () => {
    const res = await request(app).get('/api/strategy-runs/1/trades?side=long');
    expect(res.status).toBe(200);
    expect(res.body.length).toBe(2);
    expect(res.body.every((t: any) => t.side === 'long')).toBe(true);
  });

  it('GET /api/strategy-runs/:id/stats returns statistics', async () => {
    const res = await request(app).get('/api/strategy-runs/1/stats');
    expect(res.status).toBe(200);
    expect(res.body.tradeCount).toBe(3);
    expect(res.body.closedTrades).toBe(2);
    expect(res.body.openTrades).toBe(1);
    expect(res.body.totalPnl).toBe(792); // 495 + 297
    expect(res.body.winRate).toBe(100);
  });

  it('DELETE /api/trades/:id deletes a trade', async () => {
    const res = await request(app).delete('/api/trades/3');
    expect(res.status).toBe(200);

    const list = await request(app).get('/api/strategy-runs/1/trades');
    expect(list.body.length).toBe(2);
  });
});

describe('Diary API', () => {
  it('POST /api/strategy-runs/:id/diary creates entry', async () => {
    const res = await request(app)
      .post('/api/strategy-runs/1/diary')
      .send({
        date: '2024-01-15',
        risk_discipline: 4,
        emotion: 'confidence',
        notes: 'Good day',
      });

    expect(res.status).toBe(201);
    expect(res.body.emotion).toBe('confidence');
  });

  it('validates emotion values', async () => {
    const res = await request(app)
      .post('/api/strategy-runs/1/diary')
      .send({
        date: '2024-01-15',
        risk_discipline: 3,
        emotion: 'invalid',
      });

    expect(res.status).toBe(400);
  });
});

describe('Templates API', () => {
  it('GET /api/templates returns templates', async () => {
    const res = await request(app).get('/api/templates');
    expect(res.status).toBe(200);
    expect(res.body.length).toBeGreaterThan(0);
    expect(res.body[0]).toHaveProperty('name');
    expect(res.body[0]).toHaveProperty('timeframe');
    expect(res.body[0]).toHaveProperty('tags');
  });
});

describe('Delete Strategy Run', () => {
  it('DELETE /api/strategy-runs/:id cascades', async () => {
    const res = await request(app).delete('/api/strategy-runs/1');
    expect(res.status).toBe(200);

    const list = await request(app).get('/api/strategy-runs');
    expect(list.body.length).toBe(0);
  });
});
