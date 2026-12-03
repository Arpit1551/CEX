import { Link } from 'react-router-dom';
import { formatCurrency, formatDate, formatNumber, formatPrice } from '../../utils/format';
import { Button } from '../ui/Button';

const STATUS_CLASS = {
  OPEN: 'ui-badge--accent',
  PARTIAL: 'ui-badge--accent',
  FILLED: 'ui-badge--success',
  CANCELLED: '',
};

export function OrderHistoryTable({ orders, onCancelOrder = null }) {
  if (!orders || orders.length === 0) {
    return (
      <div className="empty-inline">
        <span className="text-muted">No orders recorded yet.</span>
      </div>
    );
  }

  return (
    <div className="ui-table-wrap">
      <table className="ui-table">
        <thead>
          <tr>
            <th>Time</th>
            <th>Pair</th>
            <th>Type</th>
            <th>Side</th>
            <th className="is-right">Filled / Qty</th>
            <th className="is-right">Price</th>
            <th className="is-right">Total</th>
            <th>Status</th>
            {onCancelOrder && <th className="is-right" />}
          </tr>
        </thead>
        <tbody>
          {orders.map((order) => {
            const isOpen = order.status === 'OPEN' || order.status === 'PARTIAL';
            const filled = order.filledQty ?? order.quantity;
            return (
              <tr key={order.id}>
                <td className="text-muted tabular">{formatDate(order.createdAt)}</td>
                <td>
                  <Link to={`/markets/${order.symbol}`} style={{ fontWeight: 600 }}>
                    {order.symbol}/USD
                  </Link>
                </td>
                <td className="text-muted">{order.type || 'MARKET'}</td>
                <td>
                  <span className={order.side === 'BUY' ? 'text-up' : 'text-down'} style={{ fontWeight: 600 }}>
                    {order.side === 'BUY' ? 'Buy' : 'Sell'}
                  </span>
                </td>
                <td className="is-right tabular">
                  {formatNumber(filled, 5)} / {formatNumber(order.quantity, 5)}
                </td>
                <td className="is-right tabular">{formatPrice(order.price)}</td>
                <td className="is-right tabular">{formatCurrency(order.total)}</td>
                <td>
                  <span className={`ui-badge ${STATUS_CLASS[order.status] || ''}`}>
                    {order.status || 'FILLED'}
                  </span>
                </td>
                {onCancelOrder && (
                  <td className="is-right">
                    {isOpen && (
                      <Button size="sm" variant="secondary" onClick={() => onCancelOrder(order.id)}>
                        Cancel
                      </Button>
                    )}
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
