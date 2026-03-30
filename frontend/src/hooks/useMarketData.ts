import { useState, useEffect, useCallback } from 'react';
import { api } from '@/api/client';

export function useMarketData(symbol: string) {
  const [ticker, setTicker] = useState<any>(null);
  const [klines, setKlines] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    if (!symbol) return;
    try {
      setLoading(true);
      const [tickerData, klinesData] = await Promise.all([
        api.getMarketData(symbol).catch(() => null),
        api.getKlines(symbol, '1h', 24).catch(() => []),
      ]);
      setTicker(tickerData);
      setKlines(klinesData);
      setError(null);
    } catch (err) {
      setError('Market data not available for this instrument');
    } finally {
      setLoading(false);
    }
  }, [symbol]);

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 60000);
    return () => clearInterval(interval);
  }, [fetchData]);

  return { ticker, klines, loading, error, refetch: fetchData };
}
