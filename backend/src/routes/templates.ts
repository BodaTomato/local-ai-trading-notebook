import { Router, Request, Response } from 'express';
import { ExperimentTemplate } from '../types';

const router = Router();

const TEMPLATES: ExperimentTemplate[] = [
  {
    id: 'mean-reversion',
    name: 'Mean Reversion',
    timeframe: '1h',
    tags: ['mean-reversion'],
    description: 'Trading strategy based on price returning to its mean or average level after significant deviations.',
    notes: `Mean Reversion Strategy

Setup: Identify instruments trading significantly above or below their moving average.
Entry: Enter when price reaches 2+ standard deviations from the mean.
Exit: Target a return to the mean or moving average.
Stop Loss: Set beyond the recent extreme.

Key metrics to track:
- Distance from mean at entry
- Time to mean reversion
- Win rate vs magnitude of deviation`,
  },
  {
    id: 'breakout',
    name: 'Breakout Trading',
    timeframe: '15m',
    tags: ['breakout'],
    description: 'Capturing momentum when price breaks through established support or resistance levels.',
    notes: `Breakout Trading Strategy

Setup: Identify consolidation ranges, triangles, or key S/R levels.
Entry: Enter on confirmed break of the level with volume confirmation.
Exit: Use measured move targets or trailing stops.
Stop Loss: Place below/above the broken level.

Key metrics to track:
- Volume at breakout vs average
- False breakout rate
- Average run after breakout`,
  },
  {
    id: 'news-reaction',
    name: 'News Reaction',
    timeframe: '5m',
    tags: ['news-driven'],
    description: 'Trading the immediate price reaction to significant news events and announcements.',
    notes: `News Reaction Strategy

Setup: Monitor news feeds for market-moving events.
Entry: Trade the initial reaction or the fade after overreaction.
Exit: Quick targets — news reactions are often short-lived.
Stop Loss: Tight stops given high volatility.

Key metrics to track:
- Event type classification
- Reaction magnitude
- Fade success rate`,
  },
  {
    id: 'scalping',
    name: 'Scalping',
    timeframe: '1m',
    tags: ['scalping'],
    description: 'High-frequency short-term trading targeting small price movements with quick entries and exits.',
    notes: `Scalping Strategy

Setup: Focus on highly liquid instruments with tight spreads.
Entry: Use order flow, tape reading, or short-term momentum signals.
Exit: Small fixed targets (a few ticks/pips).
Stop Loss: Very tight — risk/reward often close to 1:1 but high win rate.

Key metrics to track:
- Number of trades per session
- Average hold time
- Win rate (should be > 60%)
- Commission impact on profitability`,
  },
  {
    id: 'swing',
    name: 'Swing Trading',
    timeframe: '1d',
    tags: ['swing'],
    description: 'Multi-day positions capturing larger market swings using daily chart analysis.',
    notes: `Swing Trading Strategy

Setup: Identify trend direction on daily charts, look for pullbacks.
Entry: Enter on pullback to support in uptrend, or resistance in downtrend.
Exit: Target previous swing highs/lows or Fibonacci extensions.
Stop Loss: Below recent swing low (long) or above swing high (short).

Key metrics to track:
- Average holding period
- R-multiple distribution
- Trend alignment accuracy`,
  },
];

// GET /api/templates
router.get('/', (_req: Request, res: Response) => {
  res.json(TEMPLATES);
});

export default router;
