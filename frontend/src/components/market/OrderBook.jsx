import { formatNumber, formatPrice } from '../../utils/format';

export function OrderBook({ book, loading, error, onSelectPrice, symbol }) {
  const asks = [...(book?.asks || [])].slice(0, 8).reverse();
  const bids = (book?.bids || []).slice(0, 8);

  const maxAskTotal = asks[0]?.total || 1;
  const maxBidTotal = bids[bids.length - 1]?.total || 1;

  const spread =
    book?.bestAsk != null && book?.bestBid != null
      ? book.bestAsk - book.bestBid
      : null;

  const spreadPct =
    spread !== null && book?.bestAsk > 0 ? (spread / book.bestAsk) * 100 : null;

  return (
    <div className="panel orderbook-panel">
      <div className="panel-head">
        <span className="panel-title">Order Book</span>
        <span className="text-muted" style={{ fontSize: 'var(--text-xs)' }}>
          {symbol}/USD
        </span>
      </div>

      {error ? (
        <div className="text-muted" style={{ padding: 16, fontSize: 'var(--text-xs)' }}>
          {error}
        </div>
      ) : loading && !book ? (
        <div className="text-muted" style={{ padding: 16, fontSize: 'var(--text-xs)' }}>
          Loading book...
        </div>
      ) : (
        <>
          <div className="ob-header">
            <span>Price (USD)</span>
            <span>Size ({symbol})</span>
            <span>Total</span>
          </div>

          <div className="ob-side">
            {asks.map((level) => {
              const depthPct = Math.min(100, (level.total / maxAskTotal) * 100);
              return (
                <button
                  key={`a-${level.price}`}
                  type="button"
                  className="ob-row ob-row--ask"
                  onClick={() => onSelectPrice?.(level.price)}
                >
                  <span
                    className="ob-depth ob-depth--ask"
                    style={{ width: `${depthPct}%` }}
                  />
                  <span className="tabular text-down">{formatPrice(level.price)}</span>
                  <span className="tabular">{formatNumber(level.size, 4)}</span>
                  <span className="tabular text-muted">{formatNumber(level.total, 3)}</span>
                </button>
              );
            })}
          </div>

          <div className="ob-spread">
            <span className="text-muted">Spread</span>
            <span className="tabular">
              {spread !== null ? `${formatPrice(spread)} (${spreadPct.toFixed(2)}%)` : '—'}
            </span>
          </div>

          <div className="ob-side">
            {bids.map((level) => {
              const depthPct = Math.min(100, (level.total / maxBidTotal) * 100);
              return (
                <button
                  key={`b-${level.price}`}
                  type="button"
                  className="ob-row ob-row--bid"
                  onClick={() => onSelectPrice?.(level.price)}
                >
                  <span
                    className="ob-depth ob-depth--bid"
                    style={{ width: `${depthPct}%` }}
                  />
                  <span className="tabular text-up">{formatPrice(level.price)}</span>
                  <span className="tabular">{formatNumber(level.size, 4)}</span>
                  <span className="tabular text-muted">{formatNumber(level.total, 3)}</span>
                </button>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
