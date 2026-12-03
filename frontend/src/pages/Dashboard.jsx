import { useState } from 'react';
import { Link } from 'react-router-dom';
import { PriceCard } from '../components/market/PriceCard';
import { BalanceSummary } from '../components/trading/BalanceSummary';
import { OrderHistoryTable } from '../components/trading/OrderHistoryTable';
import { PositionsTable } from '../components/trading/PositionsTable';
import { Toast } from '../components/ui/Toast';
import { usePrices } from '../hooks/usePrices';
import { useTrading } from '../hooks/useTrading';
import { ASSETS, ROUTES } from '../utils/constants';

export default function Dashboard() {
  const { prices } = usePrices();
  const {
    totalEquity,
    cashBalance,
    lockedCash,
    unrealizedPnl,
    positions,
    openOrders,
    orders,
    cancelOrder,
  } = useTrading();
  const [toast, setToast] = useState(null);

  const handleCancel = (orderId) => {
    try {
      cancelOrder(orderId);
      setToast({ type: 'success', message: 'Order cancelled.' });
    } catch (err) {
      setToast({ type: 'error', message: err.message });
    }
  };

  return (
    <div className="stack-lg">
      <BalanceSummary
        totalEquity={totalEquity}
        cashBalance={cashBalance}
        lockedCash={lockedCash}
        unrealizedPnl={unrealizedPnl}
      />

      <section className="stack-sm" aria-label="Markets">
        <div className="section-head">
          <h2 className="section-title">Markets</h2>
          <Link to={ROUTES.MARKETS} className="section-link">
            View all
          </Link>
        </div>
        <div className="cards-3-grid">
          {ASSETS.map((asset) => (
            <PriceCard key={asset.symbol} asset={asset} ticker={prices[asset.productId]} />
          ))}
        </div>
      </section>

      <div className="panel">
        <div className="panel-head">
          <span className="panel-title">Open Orders ({openOrders.length})</span>
          <Link to={ROUTES.ORDERS} className="section-link">
            All orders
          </Link>
        </div>
        <OrderHistoryTable orders={openOrders} onCancelOrder={handleCancel} />
      </div>

      <div className="panel">
        <div className="panel-head">
          <span className="panel-title">Positions ({positions.length})</span>
          <Link to={ROUTES.PORTFOLIO} className="section-link">
            Portfolio
          </Link>
        </div>
        <PositionsTable positions={positions} />
      </div>

      {openOrders.length === 0 && orders.length > 0 && (
        <div className="panel">
          <div className="panel-head">
            <span className="panel-title">Recent Fills</span>
            <Link to={ROUTES.ORDERS} className="section-link">
              History
            </Link>
          </div>
          <OrderHistoryTable orders={orders.slice(0, 5)} />
        </div>
      )}

      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}
