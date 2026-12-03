import { Link } from 'react-router-dom';
import { Sparkline } from '../components/market/Sparkline';
import { Button } from '../components/ui/Button';
import { useAuth } from '../hooks/useAuth';
import { usePrices } from '../hooks/usePrices';
import { ASSETS, ROUTES } from '../utils/constants';
import { formatPercent, formatPrice, formatVolume } from '../utils/format';

export default function Landing() {
  const { isAuthenticated } = useAuth();
  const { prices } = usePrices();

  return (
    <div className="landing-container">
      <section className="hero">
        <h1 className="hero-title">Spot crypto markets, order book execution.</h1>
        <p className="hero-sub">
          Trade SOL, BTC, and ETH against live L2 depth with $100,000 in paper funds.
        </p>
        <div className="hero-cta">
          <Link to={isAuthenticated ? ROUTES.DASHBOARD : ROUTES.SIGNUP}>
            <Button size="lg" variant="primary">
              {isAuthenticated ? 'Go to Dashboard' : 'Create Account'}
            </Button>
          </Link>
          {!isAuthenticated && (
            <Link to={ROUTES.LOGIN}>
              <Button size="lg" variant="secondary">
                Sign in
              </Button>
            </Link>
          )}
        </div>
      </section>

      <section aria-label="Spot markets" className="panel">
        <div className="panel-head">
          <span className="panel-title">Spot Markets</span>
          <span className="text-muted" style={{ fontSize: 'var(--text-xs)' }}>
            Coinbase Live Feed
          </span>
        </div>
        <div className="ui-table-wrap">
          <table className="ui-table">
            <thead>
              <tr>
                <th>Pair</th>
                <th className="is-right">Last Price</th>
                <th className="is-right">24h Change</th>
                <th className="is-right">24h Volume</th>
                <th>Trend</th>
                <th className="is-right" />
              </tr>
            </thead>
            <tbody>
              {ASSETS.map((asset) => {
                const ticker = prices[asset.productId];
                const price = ticker?.price;
                const open24h = ticker?.open_24h;
                const changePct =
                  Number.isFinite(price) && Number.isFinite(open24h) && open24h > 0
                    ? ((price - open24h) / open24h) * 100
                    : null;
                const changeCls =
                  changePct === null ? 'text-muted' : changePct >= 0 ? 'text-up' : 'text-down';

                return (
                  <tr key={asset.symbol}>
                    <td>
                      <strong>{asset.pair}</strong>{' '}
                      <span className="text-muted" style={{ fontSize: 'var(--text-xs)' }}>
                        {asset.name}
                      </span>
                    </td>
                    <td className="is-right tabular">{formatPrice(price)}</td>
                    <td className={`is-right tabular ${changeCls}`}>
                      {formatPercent(changePct)}
                    </td>
                    <td className="is-right tabular">{formatVolume(ticker?.volume_24h)}</td>
                    <td style={{ width: 120 }}>
                      <div style={{ width: 100, height: 28 }}>
                        <Sparkline history={ticker?.history} changePct={changePct} />
                      </div>
                    </td>
                    <td className="is-right">
                      <Link to={`/markets/${asset.symbol}`}>
                        <Button size="sm" variant="secondary">
                          Trade
                        </Button>
                      </Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
