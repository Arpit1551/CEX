import { Link } from 'react-router-dom';
import { ROUTES } from '../../utils/constants';
import { formatCurrency, formatNumber, formatPercent, formatPrice } from '../../utils/format';
import { Button } from '../ui/Button';

export function PositionsTable({ positions, onClosePosition = null }) {
  if (!positions || positions.length === 0) {
    return (
      <div className="empty-inline">
        <span className="text-muted">No open positions.</span>
        <Link to={ROUTES.MARKETS} style={{ color: 'var(--accent)', fontSize: 'var(--text-sm)' }}>
          Browse markets
        </Link>
      </div>
    );
  }

  return (
    <div className="ui-table-wrap">
      <table className="ui-table">
        <thead>
          <tr>
            <th>Asset</th>
            <th className="is-right">Amount</th>
            <th className="is-right">Available</th>
            <th className="is-right">Avg Entry</th>
            <th className="is-right">Mark</th>
            <th className="is-right">Value</th>
            <th className="is-right">Unrealized P&amp;L</th>
            {onClosePosition && <th className="is-right" />}
          </tr>
        </thead>
        <tbody>
          {positions.map((pos) => {
            const pnlClass =
              pos.unrealizedPnl === null
                ? 'text-muted'
                : pos.unrealizedPnl >= 0
                  ? 'text-up'
                  : 'text-down';

            return (
              <tr key={pos.symbol}>
                <td>
                  <Link to={`/markets/${pos.symbol}`} style={{ fontWeight: 600 }}>
                    {pos.symbol}
                  </Link>
                </td>
                <td className="is-right tabular">{formatNumber(pos.quantity, 6)}</td>
                <td className="is-right tabular text-muted">{formatNumber(pos.availableQty, 6)}</td>
                <td className="is-right tabular">{formatPrice(pos.avgEntryPrice)}</td>
                <td className="is-right tabular">{formatPrice(pos.currentPrice)}</td>
                <td className="is-right tabular">{formatCurrency(pos.marketValue)}</td>
                <td className={`is-right tabular ${pnlClass}`}>
                  {formatCurrency(pos.unrealizedPnl, true)} ({formatPercent(pos.unrealizedPnlPct)})
                </td>
                {onClosePosition && (
                  <td className="is-right">
                    <Button
                      size="sm"
                      variant="danger"
                      disabled={pos.availableQty <= 0}
                      onClick={() => onClosePosition(pos)}
                    >
                      Close
                    </Button>
                  </td>
                )}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
