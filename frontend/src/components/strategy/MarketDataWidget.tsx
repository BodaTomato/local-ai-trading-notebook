import { useMarketData } from '@/hooks/useMarketData';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { LineChart, Line, ResponsiveContainer } from 'recharts';
import { TrendingUp, TrendingDown, Activity } from 'lucide-react';

interface MarketDataWidgetProps {
  instrument: string;
}

export function MarketDataWidget({ instrument }: MarketDataWidgetProps) {
  const { ticker, klines, loading, error } = useMarketData(instrument);

  if (loading) return <Card><CardContent className="p-6 text-center">Loading market data...</CardContent></Card>;
  if (error || !ticker) {
    return (
      <Card>
        <CardContent className="p-6 text-center text-muted-foreground">
          Market data not available for this instrument
        </CardContent>
      </Card>
    );
  }

  const priceChange = parseFloat(ticker.priceChangePercent);
  const isPositive = priceChange >= 0;
  const sparkData = klines.map((k: any) => ({ price: parseFloat(k.close) }));

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-lg flex items-center gap-2">
          <Activity className="h-5 w-5" />
          {ticker.symbol} Market Data
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="flex items-center gap-4 mb-4">
          <div>
            <div className="text-2xl font-bold">
              ${parseFloat(ticker.lastPrice).toLocaleString()}
            </div>
            <div className={`flex items-center gap-1 text-sm ${isPositive ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'}`}>
              {isPositive ? <TrendingUp className="h-4 w-4" /> : <TrendingDown className="h-4 w-4" />}
              {priceChange.toFixed(2)}%
            </div>
          </div>
          <div className="flex-1">
            <ResponsiveContainer width="100%" height={60}>
              <LineChart data={sparkData}>
                <Line
                  type="monotone"
                  dataKey="price"
                  stroke={isPositive ? '#22c55e' : '#ef4444'}
                  strokeWidth={1.5}
                  dot={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-2 text-sm">
          <div className="flex justify-between">
            <span className="text-muted-foreground">24h High</span>
            <span>${parseFloat(ticker.highPrice).toLocaleString()}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">24h Low</span>
            <span>${parseFloat(ticker.lowPrice).toLocaleString()}</span>
          </div>
          <div className="flex justify-between col-span-2">
            <span className="text-muted-foreground">24h Volume</span>
            <span>${parseFloat(ticker.quoteVolume).toLocaleString(undefined, { maximumFractionDigits: 0 })}</span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
