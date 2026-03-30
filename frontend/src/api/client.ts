const BASE_URL = '/api';

async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const response = await fetch(`${BASE_URL}${url}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ message: response.statusText }));
    throw new Error(error.message || 'Request failed');
  }

  return response.json();
}

export const api = {
  // Strategy Runs
  getStrategyRuns: () => request<any[]>('/strategy-runs'),
  getStrategyRun: (id: number) => request<any>(`/strategy-runs/${id}`),
  createStrategyRun: (data: any) =>
    request<any>('/strategy-runs', { method: 'POST', body: JSON.stringify(data) }),
  updateStrategyRun: (id: number, data: any) =>
    request<any>(`/strategy-runs/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteStrategyRun: (id: number) =>
    request<any>(`/strategy-runs/${id}`, { method: 'DELETE' }),

  // Trades
  getTrades: (runId: number, params?: Record<string, string>) => {
    const qs = params ? '?' + new URLSearchParams(params).toString() : '';
    return request<any[]>(`/strategy-runs/${runId}/trades${qs}`);
  },
  createTrade: (runId: number, data: any) =>
    request<any>(`/strategy-runs/${runId}/trades`, { method: 'POST', body: JSON.stringify(data) }),
  updateTrade: (id: number, data: any) =>
    request<any>(`/trades/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteTrade: (id: number) =>
    request<any>(`/trades/${id}`, { method: 'DELETE' }),
  importTrades: (runId: number, trades: any[]) =>
    request<any>(`/strategy-runs/${runId}/trades/import`, {
      method: 'POST',
      body: JSON.stringify({ trades }),
    }),

  // Stats & PnL
  getStats: (runId: number) => request<any>(`/strategy-runs/${runId}/stats`),
  getCumulativePnl: (runId: number) => request<any[]>(`/strategy-runs/${runId}/cumulative-pnl`),

  // AI Commentary
  generateAiReview: (runId: number) =>
    request<any>(`/strategy-runs/${runId}/ai-review`, { method: 'POST' }),
  getAiReviews: (runId: number) => request<any[]>(`/strategy-runs/${runId}/ai-reviews`),

  // Diary
  getDiary: (runId: number) => request<any[]>(`/strategy-runs/${runId}/diary`),
  createDiary: (runId: number, data: any) =>
    request<any>(`/strategy-runs/${runId}/diary`, { method: 'POST', body: JSON.stringify(data) }),
  deleteDiary: (id: number) => request<any>(`/diary/${id}`, { method: 'DELETE' }),

  // Market Data
  getMarketData: (symbol: string) => request<any>(`/market-data/${symbol}`),
  getKlines: (symbol: string, interval = '1h', limit = 24) =>
    request<any[]>(`/market-data/${symbol}/klines?interval=${interval}&limit=${limit}`),

  // Templates
  getTemplates: () => request<any[]>('/templates'),

  // Tags
  getTags: () => request<string[]>('/strategy-runs/meta/tags'),
  getTagsSummary: () => request<any[]>('/strategy-runs/meta/tags-summary'),

  // Post-Mortem
  generatePostMortem: (runId: number) =>
    request<{ markdown: string }>(`/strategy-runs/${runId}/postmortem`, { method: 'POST' }),

  // PDF Export
  exportPdf: async (runId: number): Promise<Blob> => {
    const response = await fetch(`${BASE_URL}/strategy-runs/${runId}/export-pdf`);
    if (!response.ok) {
      const error = await response.json().catch(() => ({ message: response.statusText }));
      throw new Error(error.message || 'PDF export failed');
    }
    return response.blob();
  },
};
