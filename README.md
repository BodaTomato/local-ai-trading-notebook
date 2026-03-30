# 📊 Local AI Trading Notebook

> A local-first web app for paper trade logging, AI-powered analysis, and performance visualization.

**⚠️ Disclaimer**: This tool is for educational paper trading analysis only. It does not place real orders and is not financial advice. Not suitable for live trading.

## Screenshots

### Dashboard
Manage all your strategy runs, start from experiment templates, and track performance at a glance.

![Dashboard](docs/screenshots/dashboard.png)

### Strategy Detail — Equity Curve & Statistics
Interactive equity curve with cumulative PnL, alongside a comprehensive statistics panel.

![Strategy Detail](docs/screenshots/strategy-detail.png)

### Trade Log
Full trade history with PnL computation, side indicators, tags, CSV import, and filtering.

![Trade Log](docs/screenshots/trades-table.png)

### Risk & Emotion Diary
Track discipline scores and emotions alongside your trading activity.

![Diary](docs/screenshots/diary.png)

### Dark Mode
Full dark mode support across all pages.

![Dark Mode](docs/screenshots/dashboard-dark.png)

## Features

- **Strategy Runs** - Create and manage paper trading experiments with status tracking, tags, and templates
- **Trade Logging** - Record trades with PnL computation (long/short), cumulative tracking, and filters
- **AI Commentary** - Get AI-powered analysis of your trading performance via OpenRouter (free models available)
- **Equity Curve** - Interactive Recharts visualization of cumulative PnL over time
- **Statistics Panel** - Win rate, max drawdown, average PnL, best/worst trade metrics
- **Risk & Emotion Diary** - Track discipline and emotions alongside your trades
- **Market Data** - Live price data from Binance public API with 60s cache and sparkline charts
- **Experiment Templates** - Quick-start with Mean Reversion, Breakout, News Reaction, Scalping, or Swing Trading setups
- **Tagging System** - Multi-select tags with autocomplete and PnL-by-tag summary
- **Post-Mortem Generator** - Generate comprehensive Markdown reports with one click
- **Dark Mode** - Full dark mode support, persisted in localStorage
- **CSV Import** - Import trades from CSV files with preview and sample template download
- **Export to PDF** - Generate professional PDF reports of strategy runs with stats, trades, commentary, and diary
- **Docker Support** - Single command deployment with Docker Compose

## Quick Start

### Prerequisites

- Node.js 18+ and npm

### Setup

```bash
# Clone the repo
git clone https://github.com/BodaTomato/local-ai-trading-notebook.git
cd local-ai-trading-notebook

# Install dependencies
npm install
cd backend && npm install && cd ..
cd frontend && npm install && cd ..

# Configure environment (optional - works without AI key)
cp .env.example backend/.env

# Start development servers
npm run dev
```

The app will be running at:
- Frontend: http://localhost:5173
- Backend API: http://localhost:3001

### Docker

```bash
docker compose up --build
```

Access the app at http://localhost:3001

## Configuration

Create a `backend/.env` file (or copy `.env.example`):

| Variable | Default | Description |
|----------|---------|-------------|
| `PORT` | `3001` | Backend server port |
| `NODE_ENV` | `development` | Environment mode |
| `OPENROUTER_API_KEY` | - | OpenRouter API key for AI features (optional) |
| `LLM_MODEL` | `meta-llama/llama-3.1-8b-instruct:free` | LLM model to use |
| `DB_PATH` | `./data/trading.db` | SQLite database path |

**Note**: The app works fully without an AI key - market data, trade logging, and all other features function without it. Only the AI Commentary feature requires an OpenRouter API key.

## Architecture

```
local-ai-trading-notebook/
├── backend/          # Express + TypeScript + SQLite
│   ├── src/
│   │   ├── db/       # Schema & connection
│   │   ├── routes/   # API endpoints
│   │   ├── services/ # Business logic (PnL, stats, LLM, market data)
│   │   └── types/    # TypeScript types
│   └── tests/        # Integration tests (vitest + supertest)
├── frontend/         # React + Vite + TypeScript + Tailwind
│   ├── src/
│   │   ├── api/      # API client
│   │   ├── components/
│   │   │   ├── ui/       # shadcn-style primitives
│   │   │   ├── layout/   # Header, Sidebar, Layout
│   │   │   ├── dashboard/
│   │   │   ├── strategy/ # Strategy detail components
│   │   │   ├── diary/    # Emotion diary
│   │   │   ├── templates/
│   │   │   └── common/   # TagInput, CSV Import, PostMortem
│   │   ├── pages/    # Dashboard, StrategyRunPage, NotFound
│   │   └── hooks/    # Custom React hooks
│   └── tests/        # Component tests (vitest + testing-library)
└── docs/             # Documentation & screenshots
```

### Tech Stack

- **Backend**: Express, TypeScript, better-sqlite3 (WAL mode)
- **Frontend**: React 18, Vite, TypeScript, Tailwind CSS, Recharts
- **UI Components**: shadcn/ui-style (Radix UI primitives)
- **Market Data**: Binance public API (no auth required)
- **AI**: OpenRouter API (configurable model, free tier available)

## Testing

```bash
# Run all tests
npm test

# Backend tests only
cd backend && npm test

# Frontend tests only
cd frontend && npm test
```

## Roadmap

- [ ] Real-time WebSocket price streaming
- [ ] Multiple portfolio support
- [x] Export to PDF reports
- [ ] Backtesting integration
- [ ] Mobile app (React Native)
- [ ] Social sharing of anonymized strategy results

## Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/my-feature`)
3. Commit your changes (`git commit -am 'Add my feature'`)
4. Push to the branch (`git push origin feature/my-feature`)
5. Open a Pull Request

## License

MIT
