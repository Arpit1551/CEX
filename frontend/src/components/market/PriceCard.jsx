import { useNavigate } from 'react-router-dom';
import { formatPercent, formatPrice, formatVolume } from '../../utils/format';
import { Card } from '../ui/Card';
import { Skeleton } from '../ui/Skeleton';
import { Sparkline } from './Sparkline';

export function PriceCard({ asset, ticker }) {
  const navigate = useNavigate();
  const price = ticker?.price;
  const open24h = ticker?.open_24h;
  const changePct =
    Number.isFinite(price) && Number.isFinite(open24h) && open24h > 0
      ? ((price - open24h) / open24h) * 100
      : null;

  const changeClass =
    changePct === null ? 'text-muted' : changePct >= 0 ? 'text-up' : 'text-down';

  const handleOpen = () => navigate(`/markets/${asset.symbol}`);

  return (
    <Card
      compact
      className="price-card stack-sm"
      role="button"
      tabIndex={0}
      onClick={handleOpen}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          handleOpen();
        }
      }}
      aria-label={`Open ${asset.symbol} trade view`}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <div style={{ fontWeight: 700 }}>{asset.symbol}</div>
          <div className="text-muted" style={{ fontSize: 'var(--text-xs)' }}>
            {asset.name} · {asset.pair}
          </div>
        </div>
        <span className={`tabular ${changeClass}`} style={{ fontWeight: 600, fontSize: 'var(--text-sm)' }}>
          {formatPercent(changePct)}
        </span>
      </div>

      <div className="tabular" style={{ fontSize: 'var(--text-xl)', fontWeight: 700 }}>
        {Number.isFinite(price) ? formatPrice(price) : <Skeleton width="120px" height={28} />}
      </div>

      <div className="sparkline-box">
        <Sparkline history={ticker?.history} changePct={changePct} />
      </div>

      <div className="stack-sm" style={{ borderTop: '1px solid var(--border-color)', paddingTop: 10, fontSize: 'var(--text-xs)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
          <span className="text-muted">24h High</span>
          <span className="tabular">{formatPrice(ticker?.high_24h)}</span>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
          <span className="text-muted">24h Low</span>
          <span className="tabular">{formatPrice(ticker?.low_24h)}</span>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
          <span className="text-muted">24h Volume</span>
          <span className="tabular">{formatVolume(ticker?.volume_24h)}</span>
        </div>
      </div>
    </Card>
  );
}
