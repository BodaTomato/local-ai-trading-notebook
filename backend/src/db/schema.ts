import Database from 'better-sqlite3';

export function initializeSchema(db: Database.Database): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS strategy_runs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      instrument TEXT NOT NULL,
      timeframe TEXT NOT NULL,
      account_type TEXT NOT NULL DEFAULT 'paper',
      start_date TEXT NOT NULL,
      end_date TEXT,
      notes TEXT,
      status TEXT NOT NULL DEFAULT 'active',
      tags TEXT,
      template TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS trades (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      strategy_run_id INTEGER NOT NULL,
      timestamp TEXT NOT NULL,
      side TEXT NOT NULL,
      size REAL NOT NULL,
      entry_price REAL NOT NULL,
      exit_price REAL,
      fees REAL DEFAULT 0,
      tags TEXT,
      notes TEXT,
      pnl REAL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (strategy_run_id) REFERENCES strategy_runs(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS ai_commentaries (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      strategy_run_id INTEGER NOT NULL,
      summary TEXT,
      what_works TEXT,
      what_fails TEXT,
      risks_and_psychology TEXT,
      suggestions TEXT,
      raw_response TEXT,
      model_used TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (strategy_run_id) REFERENCES strategy_runs(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS diary_entries (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      strategy_run_id INTEGER NOT NULL,
      date TEXT NOT NULL,
      risk_discipline INTEGER NOT NULL CHECK(risk_discipline BETWEEN 1 AND 5),
      emotion TEXT NOT NULL,
      notes TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (strategy_run_id) REFERENCES strategy_runs(id) ON DELETE CASCADE
    );
  `);
}
