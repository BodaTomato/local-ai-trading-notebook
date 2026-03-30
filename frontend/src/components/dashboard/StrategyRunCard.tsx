import { Link } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { formatCurrency, pnlColor } from '@/lib/utils';
import { TrendingUp, TrendingDown, BarChart2 } from 'lucide-react';

interface StrategyRunCardProps {
  run: {
    id: number;
    name: string;
    instrument: string;
    timeframe: string;
    status: string;
    total_pnl: number;
    trade_count: number;
    tags: string | null;
    created_at: string;
  };
}

export function StrategyRunCard({ run }: StrategyRunCardProps) {
  const tags = run.tags ? JSON.parse(run.tags) : [];
  const isProfit = (run.total_pnl || 0) >= 0;

  return (
    <Link to={`/strategy/${run.id}`}>
      <Card className="hover:shadow-md transition-shadow cursor-pointer">
        <CardHeader className="pb-2">
          <div className="flex items-start justify-between">
            <CardTitle className="text-lg">{run.name}</CardTitle>
            <Badge variant={run.status === 'active' ? 'success' : 'secondary'}>
              {run.status}
            </Badge>
          </div>
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <span>{run.instrument}</span>
            <span>-</span>
            <span>{run.timeframe}</span>
          </div>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              {isProfit ? (
                <TrendingUp className="h-5 w-5 text-green-500" />
              ) : (
                <TrendingDown className="h-5 w-5 text-red-500" />
              )}
              <span className={`text-xl font-bold ${pnlColor(run.total_pnl)}`}>
                {formatCurrency(run.total_pnl)}
              </span>
            </div>
            <div className="flex items-center gap-1 text-sm text-muted-foreground">
              <BarChart2 className="h-4 w-4" />
              <span>{run.trade_count} trades</span>
            </div>
          </div>
          {tags.length > 0 && (
            <div className="flex flex-wrap gap-1 mt-3">
              {tags.slice(0, 3).map((tag: string) => (
                <Badge key={tag} variant="outline" className="text-xs">
                  {tag}
                </Badge>
              ))}
              {tags.length > 3 && (
                <Badge variant="outline" className="text-xs">
                  +{tags.length - 3}
                </Badge>
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </Link>
  );
}
