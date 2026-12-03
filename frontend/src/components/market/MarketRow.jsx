import { Link } from 'react-router-dom';
import { formatPercent, formatPrice, formatVolume } from '../../utils/format';
import { Button } from '../ui/Button';
import { Sparkline } from './Sparkline';

export function MarketRow({ asset, ticker }) {
  const price = ticker?.price;
  const open24h = ticker?.open_24h;
  const changePct =
    Number.isFinite(price) && Number.isFinite(open24h) && open24h > 0
      ? ((price - open24h) / open24h) * 100
      : null;

  const changeClass =
    changePct === null ? 'text-muted' : changePct >= 0 ? 'text-up' : 'text-down';

  return (
    <tr>
      <td>
        <div style={{ fontWeight: 600 }}>{asset.name}</div>
        <div className="text-muted" style={{ fontSize: 'var(--text-xs)' }}>
          {asset.pair}
        </div>
      </td>
      <td className="is-right tabular">{formatPrice(price)}</td>
      <td className={`is-right tabular ${changeClass}`}>{formatPercent(changePct)}</td>
      <td className="is-right tabular">{formatPrice(ticker?.high_24h)}</td>
      <td className="is-right tabular">{formatPrice(ticker?.low_24h)}</td>
      <td className="is-right tabular">{formatVolume(ticker?.volume_24h)}</td>
      <td style={{ width: 130 }}>
        <div style={{ width: 110, height: 32 }}>
          <Sparkline history={ticker?.history} changePct={changePct} />
        </div>
      </td>
      <td className="is-right">
        <Link to={`/markets/${asset.symbol}`}>
          <Button size="sm" variant="primary">
            Trade
          </Button>
        </Link>
      </td>
    </tr>
  );
}
