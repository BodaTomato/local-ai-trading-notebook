import { Trade } from '../types';
import { StrategyStats } from './stats';

interface LlmResponse {
  summary: string;
  what_works: string;
  what_fails: string;
  risks_and_psychology: string;
  suggestions: string;
}

export async function generateAiReview(
  strategyName: string,
  instrument: string,
  trades: Trade[],
  stats: StrategyStats
): Promise<{ parsed: LlmResponse; raw: string; model: string }> {
  const apiKey = process.env.OPENROUTER_API_KEY;
  if (!apiKey || apiKey === 'your_openrouter_api_key_here') {
    throw new Error(
      'AI features require an OPENROUTER_API_KEY in your .env file'
    );
  }

  const model = process.env.LLM_MODEL || 'meta-llama/llama-3.1-8b-instruct:free';

  const recentTrades = trades.slice(-20).map((t) => ({
    timestamp: t.timestamp,
    side: t.side,
    size: t.size,
    entry: t.entry_price,
    exit: t.exit_price,
    pnl: t.pnl,
    tags: t.tags ? JSON.parse(t.tags) : [],
  }));

  const prompt = `You are a trading performance analyst. Analyze the following paper trading strategy and provide actionable feedback.

Strategy: "${strategyName}" on ${instrument}

Performance Statistics:
- Total trades: ${stats.tradeCount} (${stats.closedTrades} closed, ${stats.openTrades} open)
- Win rate: ${stats.winRate}%
- Total PnL: $${stats.totalPnl}
- Average PnL per trade: $${stats.avgPnl}
- Best trade: $${stats.bestTrade}
- Worst trade: $${stats.worstTrade}
- Max drawdown: $${stats.maxDrawdown}
- Average position size: ${stats.avgPositionSize}

Recent Trades (last ${recentTrades.length}):
${JSON.stringify(recentTrades, null, 2)}

Respond ONLY with a valid JSON object (no markdown, no code fences) with these exact fields:
{
  "summary": "2-3 sentence overall assessment",
  "what_works": "What patterns or behaviors are working well",
  "what_fails": "What patterns or behaviors need improvement",
  "risks_and_psychology": "Risk management and psychological observations",
  "suggestions": "Specific actionable suggestions for improvement"
}`;

  const response = await fetch(
    'https://openrouter.ai/api/v1/chat/completions',
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
        'HTTP-Referer': 'http://localhost:3001',
        'X-Title': 'Local AI Trading Notebook',
      },
      body: JSON.stringify({
        model,
        messages: [{ role: 'user', content: prompt }],
        temperature: 0.7,
        max_tokens: 1000,
      }),
    }
  );

  if (!response.ok) {
    const errorBody = await response.text();
    throw new Error(`LLM API error (${response.status}): ${errorBody}`);
  }

  const data = await response.json() as { choices?: Array<{ message?: { content?: string } }> };
  const rawContent = data.choices?.[0]?.message?.content || '';

  let parsed: LlmResponse;
  try {
    // Try to extract JSON from the response
    const jsonMatch = rawContent.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      parsed = JSON.parse(jsonMatch[0]);
    } else {
      throw new Error('No JSON found in response');
    }
  } catch {
    parsed = {
      summary: rawContent,
      what_works: 'Unable to parse structured response',
      what_fails: 'Unable to parse structured response',
      risks_and_psychology: 'Unable to parse structured response',
      suggestions: 'Unable to parse structured response',
    };
  }

  return { parsed, raw: rawContent, model };
}
