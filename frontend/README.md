# CEX — Paper Trading Web App

A multi-page crypto paper trading web application built with React, Vite, React Router, and TradingView Lightweight Charts. Streams live `SOL-USD`, `BTC-USD`, and `ETH-USD` ticker data from Coinbase and provides a simulated $100,000 USD trading account persisted per user in `localStorage`.

## Running the App

```bash
npm install
npm run dev
```

Other scripts:
- `npm run build` — build production bundle into `dist/`
- `npm run lint` — run ESLint checks

Environment variables (optional):
- `VITE_WS_URL` — override the default Coinbase WebSocket (`wss://ws-feed.exchange.coinbase.com`)
- `VITE_API_URL` — base URL for the Rust REST API (used by `src/services/api.js`)

## Folder Structure

```text
src/
  main.jsx                 App entry point
  App.jsx                  Providers (Auth, Prices, Trading) + BrowserRouter
  routes/                  Route table, ProtectedRoute, PublicOnlyRoute
  layouts/                 PublicLayout (landing/auth) & AppLayout (sidebar/topbar)
  pages/                   Lazy-loaded route pages (Landing, Login, Signup, Dashboard, Markets, Trade, Portfolio, Orders, Settings, NotFound)
  components/
    ui/                    Reusable primitives (Button, Input, Card, Badge, Table, Modal, Skeleton, Toast, EmptyState)
    layout/                Sidebar, Topbar, UserMenu, MobileNav
    market/                PriceCard, Sparkline, CandleChart, MarketRow
    trading/               OrderForm, PositionsTable, OrderHistoryTable, BalanceSummary
    auth/                  AuthCard, PasswordInput
  context/                 AuthContext, PricesContext (single shared WebSocket), TradingContext, ThemeContext
  hooks/                   useAuth, usePrices, useTrading, useTheme
  services/                API & persistence layer (mocked with localStorage until Rust backend integration)
  utils/                   Constants and number/date formatters
  styles/                  tokens.css (dark/light design tokens) & global.css
```

## Connecting the Rust Backend

All backend integration is isolated in `src/services/`:
- `src/services/api.js` — shared `apiRequest` fetch wrapper configured with `import.meta.env.VITE_API_URL`.
- `src/services/authService.js` — replace mock `localStorage` auth with `POST /auth/login`, `POST /auth/signup`, `POST /auth/logout`, and `GET /auth/me`.
- `src/services/orderBookService.js` — fetches L2 depth from `GET /markets/:symbol/orderbook` when `VITE_API_URL` is set (falls back to Coinbase public L2 book).
- `src/services/tradingService.js` — replace simulated order-book matching with `GET /account`, `POST /account/reset`, `GET /positions`, `GET /orders`, `POST /orders`, and `DELETE /orders/:id`.
- `src/context/PricesContext.jsx` — point `VITE_WS_URL` at your Rust WebSocket feed when ready.
