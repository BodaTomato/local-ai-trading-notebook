import { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { api } from '@/api/client';
import { formatCurrency, formatPercent } from '@/lib/utils';

interface StatsPanelProps {
  runId: number;
}

export function StatsPanel({ runId }: StatsPanelProps) {
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.getStats(runId)
      .then(setStats)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [runId]);

  if (loading) return <div>Loading stats...</div>;
  if (!stats) return null;

  const items = [
    { label: 'Total Trades', value: stats.tradeCount },
    { label: 'Closed', value: stats.closedTrades },
    { label: 'Open', value: stats.openTrades },
    { label: 'Win Rate', value: formatPercent(stats.winRate) },
    { label: 'Total PnL', value: formatCurrency(stats.totalPnl), color: stats.totalPnl >= 0 ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400' },
    { label: 'Avg PnL', value: formatCurrency(stats.avgPnl) },
    { label: 'Best Trade', value: formatCurrency(stats.bestTrade), color: 'text-green-600 dark:text-green-400' },
    { label: 'Worst Trade', value: formatCurrency(stats.worstTrade), color: 'text-red-600 dark:text-red-400' },
    { label: 'Max Drawdown', value: formatCurrency(stats.maxDrawdown) },
    { label: 'Avg Position Size', value: stats.avgPositionSize },
  ];

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-lg">Statistics</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-2 gap-3">
          {items.map(({ label, value, color }) => (
            <div key={label} className="flex justify-between">
              <span className="text-sm text-muted-foreground">{label}</span>
              <span className={`text-sm font-medium ${color || ''}`}>{value}</span>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
