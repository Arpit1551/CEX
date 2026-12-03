import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { CandleChart } from '../components/market/CandleChart';
import { OrderBook } from '../components/market/OrderBook';
import { OrderForm } from '../components/trading/OrderForm';
import { OrderHistoryTable } from '../components/trading/OrderHistoryTable';
import { PositionsTable } from '../components/trading/PositionsTable';
import { Button } from '../components/ui/Button';
import { EmptyState } from '../components/ui/EmptyState';
import { Toast } from '../components/ui/Toast';
import { usePrices } from '../hooks/usePrices';
import { useTrading } from '../hooks/useTrading';
import { fetchOrderBook } from '../services/orderBookService';
import { ASSET_MAP, ASSETS, ROUTES } from '../utils/constants';
import { formatPercent, formatPrice, formatVolume } from '../utils/format';

export default function Trade() {
  const { symbol } = useParams();
  const asset = ASSET_MAP[(symbol || '').toUpperCase()];

  const { prices } = usePrices();
  const { positions, orders, openOrders, cancelOrder } = useTrading();

  const [bookState, setBookState] = useState({
    productId: null,
    book: null,
    loading: true,
    error: '',
  });
  const [limitPriceState, setLimitPriceState] = useState({ symbol: '', value: '' });
  const [bottomTab, setBottomTab] = useState('open');
  const [toast, setToast] = useState(null);

  const productId = asset?.productId;

  useEffect(() => {
    if (!asset || !productId) return;
    let active = true;

    async function poll() {
      try {
        const nextBook = await fetchOrderBook(asset.symbol, productId, 12);
        if (!active) return;
        setBookState({ productId, book: nextBook, loading: false, error: '' });
      } catch (err) {
        if (!active) return;
        setBookState((prev) => ({
          productId,
          book: prev.productId === productId ? prev.book : null,
          loading: false,
          error: err.message || 'Order book unavailable.',
        }));
      }
    }

    poll();
    const timer = setInterval(poll, 2000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [asset, productId]);

  if (!asset) {
    return (
      <div className="panel">
        <EmptyState
          title="Market not found"
          description={`"${symbol}" is not a supported trading pair.`}
          action={
            <Link to={ROUTES.MARKETS}>
              <Button size="sm" variant="primary">
                Back to Markets
              </Button>
            </Link>
          }
        />
      </div>
    );
  }

  const ticker = prices[asset.productId];
  const livePrice = ticker?.price;
  const open24h = ticker?.open_24h;
  const changePct =
    Number.isFinite(livePrice) && Number.isFinite(open24h) && open24h > 0
      ? ((livePrice - open24h) / open24h) * 100
      : null;

  const changeCls =
    changePct === null ? 'text-muted' : changePct >= 0 ? 'text-up' : 'text-down';

  const activeBook = bookState.productId === productId ? bookState.book : null;
  const activeBookLoading = bookState.productId !== productId || bookState.loading;
  const activeBookError = bookState.productId === productId ? bookState.error : '';

  const currentLimitPrice =
    limitPriceState.symbol === asset.symbol
      ? limitPriceState.value
      : Number.isFinite(livePrice)
        ? String(livePrice)
        : '';

  const setLimitPrice = (value) => {
    setLimitPriceState({ symbol: asset.symbol, value });
  };

  const assetOpenOrders = openOrders.filter((o) => o.symbol === asset.symbol);
  const assetOrders = orders.filter((o) => o.symbol === asset.symbol);
  const assetPositions = positions.filter((p) => p.symbol === asset.symbol);

  const handleCancel = (orderId) => {
    try {
      cancelOrder(orderId);
      setToast({ type: 'success', message: 'Order cancelled.' });
    } catch (err) {
      setToast({ type: 'error', message: err.message });
    }
  };

  return (
    <div className="stack-md">
      <div className="panel pair-strip">
        <div className="pair-strip-left">
          <span className="pair-name">{asset.pair}</span>
          <span className="pair-price tabular">{formatPrice(livePrice)}</span>
          <span className={`tabular ${changeCls}`} style={{ fontSize: 'var(--text-sm)', fontWeight: 600 }}>
            {formatPercent(changePct)}
          </span>
          <div className="pair-metrics text-muted">
            <span>
              24h High <strong className="tabular">{formatPrice(ticker?.high_24h)}</strong>
            </span>
            <span>
              24h Low <strong className="tabular">{formatPrice(ticker?.low_24h)}</strong>
            </span>
            <span>
              24h Vol <strong className="tabular">{formatVolume(ticker?.volume_24h)}</strong>
            </span>
          </div>
        </div>

        <div className="pair-switcher">
          {ASSETS.map((a) => (
            <Link key={a.symbol} to={`/markets/${a.symbol}`}>
              <Button size="sm" variant={a.symbol === asset.symbol ? 'primary' : 'secondary'}>
                {a.symbol}
              </Button>
            </Link>
          ))}
        </div>
      </div>

      <div className="terminal-grid">
        <div className="terminal-chart">
          <CandleChart productId={asset.productId} livePrice={livePrice} />
        </div>

        <div className="terminal-book">
          <OrderBook
            symbol={asset.symbol}
            book={activeBook}
            loading={activeBookLoading}
            error={activeBookError}
            onSelectPrice={(p) => setLimitPrice(String(p))}
          />
        </div>

        <div className="terminal-ticket">
          <OrderForm
            key={asset.symbol}
            asset={asset}
            livePrice={livePrice}
            book={activeBook}
            limitPrice={currentLimitPrice}
            onLimitPriceChange={setLimitPrice}
            onOrderResult={setToast}
          />
        </div>
      </div>

      <div className="panel">
        <div className="panel-head">
          <div className="subtabs" role="tablist" aria-label="Account activity">
            <button
              type="button"
              role="tab"
              aria-selected={bottomTab === 'open'}
              className={`subtab ${bottomTab === 'open' ? 'is-active' : ''}`}
              onClick={() => setBottomTab('open')}
            >
              Open Orders ({assetOpenOrders.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={bottomTab === 'positions'}
              className={`subtab ${bottomTab === 'positions' ? 'is-active' : ''}`}
              onClick={() => setBottomTab('positions')}
            >
              Position ({assetPositions.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={bottomTab === 'history'}
              className={`subtab ${bottomTab === 'history' ? 'is-active' : ''}`}
              onClick={() => setBottomTab('history')}
            >
              Order History ({assetOrders.length})
            </button>
          </div>
        </div>

        {bottomTab === 'open' && (
          <OrderHistoryTable orders={assetOpenOrders} onCancelOrder={handleCancel} />
        )}
        {bottomTab === 'positions' && <PositionsTable positions={assetPositions} />}
        {bottomTab === 'history' && <OrderHistoryTable orders={assetOrders.slice(0, 15)} />}
      </div>

      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}
