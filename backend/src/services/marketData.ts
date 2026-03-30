import { MarketTicker, Kline } from '../types';

interface CacheEntry<T> {
  data: T;
  expiry: number;
}

const cache = new Map<string, CacheEntry<unknown>>();
const CACHE_TTL = 60_000; // 60 seconds

function getCached<T>(key: string): T | null {
  const entry = cache.get(key);
  if (entry && entry.expiry > Date.now()) {
    return entry.data as T;
  }
  cache.delete(key);
  return null;
}

function setCache<T>(key: string, data: T): void {
  cache.set(key, { data, expiry: Date.now() + CACHE_TTL });
}

const SYMBOL_MAPPINGS: Record<string, string> = {
  BTC: 'BTCUSDT',
  ETH: 'ETHUSDT',
  SOL: 'SOLUSDT',
  ADA: 'ADAUSDT',
  DOT: 'DOTUSDT',
  DOGE: 'DOGEUSDT',
  XRP: 'XRPUSDT',
  AVAX: 'AVAXUSDT',
  MATIC: 'MATICUSDT',
  LINK: 'LINKUSDT',
};

export function resolveSymbol(symbol: string): string {
  const upper = symbol.toUpperCase();
  return SYMBOL_MAPPINGS[upper] || upper;
}

export async function getTicker(symbol: string): Promise<MarketTicker> {
  const resolved = resolveSymbol(symbol);
  const cacheKey = `ticker:${resolved}`;

  const cached = getCached<MarketTicker>(cacheKey);
  if (cached) return cached;

  const response = await fetch(
    `https://api.binance.com/api/v3/ticker/24hr?symbol=${resolved}`
  );

  if (!response.ok) {
    throw new Error(
      `Market data not available for ${symbol} (${response.status})`
    );
  }

  const data = await response.json() as Record<string, string>;
  const ticker: MarketTicker = {
    symbol: data.symbol,
    lastPrice: data.lastPrice,
    priceChangePercent: data.priceChangePercent,
    highPrice: data.highPrice,
    lowPrice: data.lowPrice,
    volume: data.volume,
    quoteVolume: data.quoteVolume,
  };

  setCache(cacheKey, ticker);
  return ticker;
}

export async function getKlines(
  symbol: string,
  interval: string = '1h',
  limit: number = 24
): Promise<Kline[]> {
  const resolved = resolveSymbol(symbol);
  const cacheKey = `klines:${resolved}:${interval}:${limit}`;

  const cached = getCached<Kline[]>(cacheKey);
  if (cached) return cached;

  const response = await fetch(
    `https://api.binance.com/api/v3/klines?symbol=${resolved}&interval=${interval}&limit=${limit}`
  );

  if (!response.ok) {
    throw new Error(
      `Kline data not available for ${symbol} (${response.status})`
    );
  }

  const data = await response.json() as unknown[][];
  const klines: Kline[] = data.map((k) => ({
    openTime: k[0] as number,
    open: k[1] as string,
    high: k[2] as string,
    low: k[3] as string,
    close: k[4] as string,
    volume: k[5] as string,
    closeTime: k[6] as number,
  }));

  setCache(cacheKey, klines);
  return klines;
}
