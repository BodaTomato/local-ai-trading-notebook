import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { formatCurrency, pnlColor } from '@/lib/utils';
import { Trash2 } from 'lucide-react';

interface TradeTableProps {
  trades: any[];
  onDelete?: (id: number) => void;
}

export function TradeTable({ trades, onDelete }: TradeTableProps) {
  if (trades.length === 0) {
    return (
      <div className="text-center py-8 text-muted-foreground">
        No trades recorded yet
      </div>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b">
            <th className="text-left py-3 px-2">Timestamp</th>
            <th className="text-left py-3 px-2">Side</th>
            <th className="text-right py-3 px-2">Size</th>
            <th className="text-right py-3 px-2">Entry</th>
            <th className="text-right py-3 px-2">Exit</th>
            <th className="text-right py-3 px-2">PnL</th>
            <th className="text-left py-3 px-2">Tags</th>
            {onDelete && <th className="py-3 px-2"></th>}
          </tr>
        </thead>
        <tbody>
          {trades.map((trade) => {
            const tags = trade.tags ? JSON.parse(trade.tags) : [];
            return (
              <tr key={trade.id} className="border-b hover:bg-muted/50">
                <td className="py-2 px-2">
                  {new Date(trade.timestamp).toLocaleString()}
                </td>
                <td className="py-2 px-2">
                  <Badge variant={trade.side === 'long' ? 'success' : 'destructive'}>
                    {trade.side}
                  </Badge>
                </td>
                <td className="text-right py-2 px-2">{trade.size}</td>
                <td className="text-right py-2 px-2">{formatCurrency(trade.entry_price)}</td>
                <td className="text-right py-2 px-2">
                  {trade.exit_price ? formatCurrency(trade.exit_price) : 'Open'}
                </td>
                <td className={`text-right py-2 px-2 font-medium ${pnlColor(trade.pnl)}`}>
                  {trade.pnl !== null ? formatCurrency(trade.pnl) : '-'}
                </td>
                <td className="py-2 px-2">
                  <div className="flex flex-wrap gap-1">
                    {tags.map((tag: string) => (
                      <Badge key={tag} variant="outline" className="text-xs">
                        {tag}
                      </Badge>
                    ))}
                  </div>
                </td>
                {onDelete && (
                  <td className="py-2 px-2">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8"
                      onClick={() => onDelete(trade.id)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </td>
                )}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
