import { useMemo, useState } from 'react';
import { OrderHistoryTable } from '../components/trading/OrderHistoryTable';
import { Toast } from '../components/ui/Toast';
import { useTrading } from '../hooks/useTrading';
import { ASSETS } from '../utils/constants';

export default function Orders() {
  const { orders, cancelOrder } = useTrading();
  const [assetFilter, setAssetFilter] = useState('ALL');
  const [sideFilter, setSideFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [toast, setToast] = useState(null);

  const filteredOrders = useMemo(() => {
    return orders.filter((order) => {
      if (assetFilter !== 'ALL' && order.symbol !== assetFilter) return false;
      if (sideFilter !== 'ALL' && order.side !== sideFilter) return false;
      if (statusFilter !== 'ALL' && order.status !== statusFilter) return false;
      return true;
    });
  }, [orders, assetFilter, sideFilter, statusFilter]);

  const handleCancel = (orderId) => {
    try {
      cancelOrder(orderId);
      setToast({ type: 'success', message: 'Order cancelled.' });
    } catch (err) {
      setToast({ type: 'error', message: err.message });
    }
  };

  return (
    <div className="panel">
      <div className="panel-head">
        <span className="panel-title">Orders ({filteredOrders.length})</span>

        <div className="orders-filters">
          <select
            aria-label="Filter by status"
            className="ui-select"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="ALL">All statuses</option>
            <option value="OPEN">Open</option>
            <option value="PARTIAL">Partial</option>
            <option value="FILLED">Filled</option>
            <option value="CANCELLED">Cancelled</option>
          </select>

          <select
            aria-label="Filter by asset"
            className="ui-select"
            value={assetFilter}
            onChange={(e) => setAssetFilter(e.target.value)}
          >
            <option value="ALL">All pairs</option>
            {ASSETS.map((a) => (
              <option key={a.symbol} value={a.symbol}>
                {a.symbol}/USD
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by side"
            className="ui-select"
            value={sideFilter}
            onChange={(e) => setSideFilter(e.target.value)}
          >
            <option value="ALL">All sides</option>
            <option value="BUY">Buy</option>
            <option value="SELL">Sell</option>
          </select>
        </div>
      </div>

      <OrderHistoryTable orders={filteredOrders} onCancelOrder={handleCancel} />
      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}
