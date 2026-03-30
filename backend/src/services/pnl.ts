export function computePnl(
  side: string,
  entryPrice: number,
  exitPrice: number | null,
  size: number,
  fees: number
): number | null {
  if (exitPrice === null || exitPrice === undefined) return null;

  let pnl: number;
  if (side === 'long' || side === 'buy') {
    pnl = (exitPrice - entryPrice) * size - fees;
  } else {
    pnl = (entryPrice - exitPrice) * size - fees;
  }

  return Math.round(pnl * 100) / 100;
}

export interface CumulativePnlPoint {
  timestamp: string;
  pnl: number;
  cumulative: number;
}

export function computeCumulativePnl(
  trades: Array<{ timestamp: string; pnl: number | null }>
): CumulativePnlPoint[] {
  const closedTrades = trades
    .filter((t) => t.pnl !== null)
    .sort((a, b) => a.timestamp.localeCompare(b.timestamp));

  let cumulative = 0;
  return closedTrades.map((t) => {
    cumulative += t.pnl!;
    return {
      timestamp: t.timestamp,
      pnl: t.pnl!,
      cumulative: Math.round(cumulative * 100) / 100,
    };
  });
}
