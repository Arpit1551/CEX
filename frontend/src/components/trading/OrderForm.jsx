import { useState } from 'react';
import { useTrading } from '../../hooks/useTrading';
import { FEE_RATE } from '../../utils/constants';
import { formatCurrency, formatNumber, formatPrice, roundMoney } from '../../utils/format';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';

const QUICK_PCTS = [25, 50, 75, 100];

function floorQty(value, decimals) {
  if (!Number.isFinite(value) || value <= 0) return 0;
  const factor = 10 ** decimals;
  return Math.floor(value * factor) / factor;
}

export function OrderForm({
  asset,
  livePrice,
  book,
  limitPrice,
  onLimitPriceChange,
  onOrderResult,
}) {
  const { cashBalance, positionsBySymbol, placeOrder } = useTrading();
  const [side, setSide] = useState('BUY');
  const [orderType, setOrderType] = useState('LIMIT');
  const [quantity, setQuantity] = useState('');
  const [error, setError] = useState('');

  const pos = positionsBySymbol[asset.symbol];
  const availableAsset = pos ? Math.max(0, pos.quantity - (pos.lockedQty || 0)) : 0;

  const refPrice =
    orderType === 'LIMIT'
      ? Number(limitPrice)
      : side === 'BUY'
        ? book?.bestAsk ?? livePrice
        : book?.bestBid ?? livePrice;

  const parsedQty = Number(quantity);
  const validPrice = Number.isFinite(refPrice) && refPrice > 0;
  const estimatedTotal =
    validPrice && Number.isFinite(parsedQty) && parsedQty > 0
      ? roundMoney(parsedQty * refPrice * (1 + (side === 'BUY' ? FEE_RATE : -FEE_RATE)))
      : 0;

  const handlePercent = (pct) => {
    setError('');
    if (side === 'BUY') {
      if (!validPrice) {
        setError('Enter a limit price or wait for the order book.');
        return;
      }
      const budget = (cashBalance * pct) / 100;
      const q = floorQty(budget / refPrice, asset.qtyDecimals);
      setQuantity(q > 0 ? String(q) : '');
    } else {
      const q =
        pct === 100
          ? availableAsset
          : floorQty((availableAsset * pct) / 100, asset.qtyDecimals);
      setQuantity(q > 0 ? String(q) : '');
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setError('');

    if (!Number.isFinite(parsedQty) || parsedQty <= 0) {
      const msg = 'Enter a quantity greater than zero.';
      setError(msg);
      onOrderResult?.({ type: 'error', message: msg });
      return;
    }

    if (orderType === 'LIMIT' && !validPrice) {
      const msg = 'Enter a valid limit price.';
      setError(msg);
      onOrderResult?.({ type: 'error', message: msg });
      return;
    }

    try {
      const order = placeOrder({
        symbol: asset.symbol,
        side,
        type: orderType,
        price: orderType === 'LIMIT' ? Number(limitPrice) : undefined,
        quantity: parsedQty,
        book,
      });

      setQuantity('');
      const verb =
        order.status === 'FILLED'
          ? `${order.side === 'BUY' ? 'Bought' : 'Sold'} ${formatNumber(order.filledQty, asset.qtyDecimals)} ${asset.symbol}`
          : order.status === 'PARTIAL'
            ? `Partially filled ${formatNumber(order.filledQty, asset.qtyDecimals)} / ${formatNumber(order.quantity, asset.qtyDecimals)} ${asset.symbol}`
            : `Placed ${order.side.toLowerCase()} limit for ${formatNumber(order.quantity, asset.qtyDecimals)} ${asset.symbol} at ${formatPrice(order.price)}`;

      onOrderResult?.({ type: 'success', message: verb });
    } catch (err) {
      const msg = err.message || 'Order rejected.';
      setError(msg);
      onOrderResult?.({ type: 'error', message: msg });
    }
  };

  const submitLabel =
    orderType === 'LIMIT'
      ? `Place ${side === 'BUY' ? 'Buy' : 'Sell'} Limit`
      : `${side === 'BUY' ? 'Buy' : 'Sell'} Market`;

  return (
    <div className="panel stack-md">
      <div className="tabs-row" role="tablist" aria-label="Order side">
        <button
          type="button"
          role="tab"
          aria-selected={side === 'BUY'}
          className={`tab-btn ${side === 'BUY' ? 'is-buy' : ''}`}
          onClick={() => {
            setSide('BUY');
            setError('');
          }}
        >
          Buy
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={side === 'SELL'}
          className={`tab-btn ${side === 'SELL' ? 'is-sell' : ''}`}
          onClick={() => {
            setSide('SELL');
            setError('');
          }}
        >
          Sell
        </button>
      </div>

      <div className="order-type-row" role="group" aria-label="Order type">
        {['LIMIT', 'MARKET'].map((t) => (
          <button
            key={t}
            type="button"
            className={`tf-btn ${orderType === t ? 'is-active' : ''}`}
            onClick={() => {
              setOrderType(t);
              setError('');
            }}
          >
            {t === 'LIMIT' ? 'Limit' : 'Market'}
          </button>
        ))}
      </div>

      <form onSubmit={handleSubmit} className="stack-md" noValidate>
        {orderType === 'LIMIT' ? (
          <Input
            label="Limit Price (USD)"
            type="number"
            step="any"
            min="0"
            placeholder={livePrice ? String(livePrice) : '0.00'}
            value={limitPrice}
            suffix={
              livePrice ? (
                <button
                  type="button"
                  className="ui-input-suffix"
                  onClick={() => onLimitPriceChange(String(livePrice))}
                >
                  Last
                </button>
              ) : null
            }
            onChange={(e) => {
              onLimitPriceChange(e.target.value);
              if (error) setError('');
            }}
          />
        ) : (
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 'var(--text-xs)' }}>
            <span className="text-muted">Best {side === 'BUY' ? 'Ask' : 'Bid'}</span>
            <span className="tabular" style={{ fontWeight: 600 }}>
              {formatPrice(side === 'BUY' ? book?.bestAsk : book?.bestBid)}
            </span>
          </div>
        )}

        <Input
          label={`Amount (${asset.symbol})`}
          type="number"
          step="any"
          min="0"
          placeholder="0.00"
          value={quantity}
          error={error}
          onChange={(e) => {
            setQuantity(e.target.value);
            if (error) setError('');
          }}
        />

        <div className="pct-row" role="group" aria-label="Percentage size">
          {QUICK_PCTS.map((pct) => (
            <button
              key={pct}
              type="button"
              className="pct-btn"
              onClick={() => handlePercent(pct)}
            >
              {pct}%
            </button>
          ))}
        </div>

        <div className="ticket-summary">
          <div>
            <span className="text-muted">
              {side === 'BUY' ? 'Available' : `Available ${asset.symbol}`}
            </span>
            <span className="tabular">
              {side === 'BUY'
                ? formatCurrency(cashBalance)
                : `${formatNumber(availableAsset, asset.qtyDecimals)} ${asset.symbol}`}
            </span>
          </div>
          {side === 'SELL' && (pos?.lockedQty || 0) > 0 && (
            <div>
              <span className="text-muted">In open orders</span>
              <span className="tabular">
                {formatNumber(pos.lockedQty, asset.qtyDecimals)} {asset.symbol}
              </span>
            </div>
          )}
          <div>
            <span className="text-muted">Total</span>
            <span className="tabular" style={{ fontWeight: 600 }}>
              {formatCurrency(estimatedTotal)}
            </span>
          </div>
        </div>

        <Button
          type="submit"
          variant={side === 'BUY' ? 'success' : 'danger'}
          fullWidth
          disabled={orderType === 'MARKET' && !book}
        >
          {submitLabel}
        </Button>
      </form>
    </div>
  );
}
