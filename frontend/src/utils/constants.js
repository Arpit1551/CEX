export const STARTING_BALANCE = 100000;
export const FEE_RATE = 0;

export const ASSETS = [
  {
    symbol: 'SOL',
    name: 'Solana',
    pair: 'SOL/USD',
    productId: 'SOL-USD',
    qtyDecimals: 4,
  },
  {
    symbol: 'BTC',
    name: 'Bitcoin',
    pair: 'BTC/USD',
    productId: 'BTC-USD',
    qtyDecimals: 6,
  },
  {
    symbol: 'ETH',
    name: 'Ethereum',
    pair: 'ETH/USD',
    productId: 'ETH-USD',
    qtyDecimals: 5,
  },
];

export const ASSET_MAP = Object.fromEntries(ASSETS.map((a) => [a.symbol, a]));
export const PRODUCT_TO_ASSET = Object.fromEntries(ASSETS.map((a) => [a.productId, a]));

export const ROUTES = {
  LANDING: '/',
  LOGIN: '/login',
  SIGNUP: '/signup',
  DASHBOARD: '/dashboard',
  MARKETS: '/markets',
  TRADE: '/markets/:symbol',
  PORTFOLIO: '/portfolio',
  ORDERS: '/orders',
  SETTINGS: '/settings',
};

export const APP_NAV_ITEMS = [
  { to: ROUTES.DASHBOARD, label: 'Dashboard', icon: 'grid' },
  { to: ROUTES.MARKETS, label: 'Markets', icon: 'chart' },
  { to: ROUTES.PORTFOLIO, label: 'Portfolio', icon: 'briefcase' },
  { to: ROUTES.ORDERS, label: 'Orders', icon: 'list' },
  { to: ROUTES.SETTINGS, label: 'Settings', icon: 'sliders' },
];

export const TIMEFRAMES = [
  { label: '1m', granularity: 60 },
  { label: '5m', granularity: 300 },
  { label: '15m', granularity: 900 },
  { label: '1h', granularity: 3600 },
  { label: '1d', granularity: 86400 },
];
