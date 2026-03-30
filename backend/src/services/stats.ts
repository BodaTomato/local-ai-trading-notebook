import { Trade } from '../types';

export interface StrategyStats {
  tradeCount: number;
  closedTrades: number;
  openTrades: number;
  winRate: number;
  totalPnl: number;
  avgPnl: number;
  bestTrade: number;
  worstTrade: number;
  maxDrawdown: number;
  avgPositionSize: number;
}

export function computeStats(trades: Trade[]): StrategyStats {
  const closed = trades.filter((t) => t.pnl !== null);
  const open = trades.filter((t) => t.pnl === null);

  if (closed.length === 0) {
    return {
      tradeCount: trades.length,
      closedTrades: 0,
      openTrades: open.length,
      winRate: 0,
      totalPnl: 0,
      avgPnl: 0,
      bestTrade: 0,
      worstTrade: 0,
      maxDrawdown: 0,
      avgPositionSize: trades.length > 0
        ? Math.round((trades.reduce((sum, t) => sum + t.size, 0) / trades.length) * 100) / 100
        : 0,
    };
  }

  const pnls = closed.map((t) => t.pnl!);
  const winners = pnls.filter((p) => p > 0);
  const totalPnl = pnls.reduce((sum, p) => sum + p, 0);

  // Max drawdown: largest peak-to-trough decline in cumulative PnL
  let peak = 0;
  let maxDrawdown = 0;
  let cumulative = 0;
  const sortedClosed = [...closed].sort((a, b) =>
    a.timestamp.localeCompare(b.timestamp)
  );
  for (const trade of sortedClosed) {
    cumulative += trade.pnl!;
    if (cumulative > peak) peak = cumulative;
    const drawdown = peak - cumulative;
    if (drawdown > maxDrawdown) maxDrawdown = drawdown;
  }

  return {
    tradeCount: trades.length,
    closedTrades: closed.length,
    openTrades: open.length,
    winRate: Math.round((winners.length / closed.length) * 100 * 100) / 100,
    totalPnl: Math.round(totalPnl * 100) / 100,
    avgPnl: Math.round((totalPnl / closed.length) * 100) / 100,
    bestTrade: Math.round(Math.max(...pnls) * 100) / 100,
    worstTrade: Math.round(Math.min(...pnls) * 100) / 100,
    maxDrawdown: Math.round(maxDrawdown * 100) / 100,
    avgPositionSize: Math.round(
      (trades.reduce((sum, t) => sum + t.size, 0) / trades.length) * 100
    ) / 100,
  };
}
