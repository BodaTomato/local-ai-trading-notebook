export interface StrategyRun {
  id: number;
  name: string;
  instrument: string;
  timeframe: string;
  account_type: string;
  start_date: string;
  end_date: string | null;
  notes: string | null;
  status: 'active' | 'completed';
  tags: string | null;
  template: string | null;
  created_at: string;
  updated_at: string;
}

export interface StrategyRunWithStats extends StrategyRun {
  total_pnl: number | null;
  trade_count: number;
}

export interface Trade {
  id: number;
  strategy_run_id: number;
  timestamp: string;
  side: 'long' | 'short';
  size: number;
  entry_price: number;
  exit_price: number | null;
  fees: number;
  tags: string | null;
  notes: string | null;
  pnl: number | null;
  created_at: string;
}

export interface AiCommentary {
  id: number;
  strategy_run_id: number;
  summary: string | null;
  what_works: string | null;
  what_fails: string | null;
  risks_and_psychology: string | null;
  suggestions: string | null;
  raw_response: string | null;
  model_used: string | null;
  created_at: string;
}

export interface DiaryEntry {
  id: number;
  strategy_run_id: number;
  date: string;
  risk_discipline: number;
  emotion: string;
  notes: string | null;
  created_at: string;
}

export interface ExperimentTemplate {
  id: string;
  name: string;
  timeframe: string;
  tags: string[];
  notes: string;
  description: string;
}

export interface MarketTicker {
  symbol: string;
  lastPrice: string;
  priceChangePercent: string;
  highPrice: string;
  lowPrice: string;
  volume: string;
  quoteVolume: string;
}

export interface Kline {
  openTime: number;
  open: string;
  high: string;
  low: string;
  close: string;
  volume: string;
  closeTime: number;
}

export interface ApiError {
  error: string;
  message: string;
}
