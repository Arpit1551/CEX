import { formatCurrency } from '../../utils/format';

export function BalanceSummary({ totalEquity, cashBalance, lockedCash = 0, unrealizedPnl }) {
  const pnlClass = !Number.isFinite(unrealizedPnl)
    ? ''
    : unrealizedPnl > 0
      ? 'text-up'
      : unrealizedPnl < 0
        ? 'text-down'
        : '';

  return (
    <div className="stats-grid">
      <div className="panel stat-box">
        <span className="stat-label">Total Equity</span>
        <span className="stat-num tabular">{formatCurrency(totalEquity)}</span>
      </div>
      <div className="panel stat-box">
        <span className="stat-label">Available Cash</span>
        <span className="stat-num tabular">{formatCurrency(cashBalance)}</span>
      </div>
      <div className="panel stat-box">
        <span className="stat-label">In Open Orders</span>
        <span className="stat-num tabular">{formatCurrency(lockedCash)}</span>
      </div>
      <div className="panel stat-box">
        <span className="stat-label">Unrealized P&amp;L</span>
        <span className={`stat-num tabular ${pnlClass}`}>
          {formatCurrency(unrealizedPnl, true)}
        </span>
      </div>
    </div>
  );
}
