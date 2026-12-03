import { useState } from 'react';
import { BalanceSummary } from '../components/trading/BalanceSummary';
import { PositionsTable } from '../components/trading/PositionsTable';
import { Toast } from '../components/ui/Toast';
import { useTrading } from '../hooks/useTrading';
import { fetchOrderBook } from '../services/orderBookService';
import { formatNumber, formatPrice } from '../utils/format';

export default function Portfolio() {
  const {
    totalEquity,
    cashBalance,
    lockedCash,
    unrealizedPnl,
    positions,
    placeOrder,
  } = useTrading();
  const [toast, setToast] = useState(null);

  const handleClosePosition = async (pos) => {
    try {
      const book = await fetchOrderBook(pos.symbol, pos.productId, 14);
      const order = placeOrder({
        symbol: pos.symbol,
        side: 'SELL',
        type: 'MARKET',
        quantity: pos.availableQty,
        book,
      });
      setToast({
        type: 'success',
        message: `Sold ${formatNumber(order.filledQty, 6)} ${pos.symbol} at ${formatPrice(order.price)}`,
      });
    } catch (err) {
      setToast({
        type: 'error',
        message: err.message || 'Unable to close position.',
      });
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

      <div className="panel">
        <div className="panel-head">
          <span className="panel-title">Positions ({positions.length})</span>
        </div>
        <PositionsTable positions={positions} onClosePosition={handleClosePosition} />
      </div>

      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}
