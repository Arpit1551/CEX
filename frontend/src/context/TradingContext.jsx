import { createContext, useCallback, useEffect, useMemo, useState } from 'react';
import { useAuth } from '../hooks/useAuth';
import { usePrices } from '../hooks/usePrices';
import { tradingService } from '../services/tradingService';
import { ASSET_MAP } from '../utils/constants';
import { roundMoney, roundQty } from '../utils/format';

// eslint-disable-next-line react-refresh/only-export-components
export const TradingContext = createContext(null);

function TradingStateProvider({ userId, children }) {
  const { prices } = usePrices();
  const [account, setAccount] = useState(() => tradingService.getAccount(userId));

  const hasOpenOrders = useMemo(
    () => (account.orders || []).some((o) => o.status === 'OPEN' || o.status === 'PARTIAL'),
    [account.orders],
  );

  useEffect(() => {
    if (!userId || !hasOpenOrders) return;
    const id = setTimeout(() => {
      const updated = tradingService.matchRestingOrders(userId, prices);
      if (updated) setAccount(updated);
    }, 0);
    return () => clearTimeout(id);
  }, [userId, hasOpenOrders, prices]);

  const positionsList = useMemo(() => {
    return Object.values(account.positions || {}).map((pos) => {
      const asset = ASSET_MAP[pos.symbol];
      const decimals = (asset?.qtyDecimals || 4) + 2;
      const livePrice = prices[pos.productId]?.price;
      const hasLivePrice = Number.isFinite(livePrice);
      const lockedQty = pos.lockedQty || 0;
      const availableQty = Math.max(0, roundQty(pos.quantity - lockedQty, decimals));
      const marketValue = hasLivePrice ? roundMoney(pos.quantity * livePrice) : null;
      const costBasis = roundMoney(pos.quantity * pos.avgEntryPrice);
      const unrealizedPnl = hasLivePrice
        ? roundMoney((livePrice - pos.avgEntryPrice) * pos.quantity)
        : null;
      const unrealizedPnlPct =
        unrealizedPnl !== null && costBasis > 0 ? (unrealizedPnl / costBasis) * 100 : null;

      return {
        ...pos,
        availableQty,
        lockedQty,
        name: asset?.name ?? pos.symbol,
        pair: asset?.pair ?? `${pos.symbol}/USD`,
        currentPrice: hasLivePrice ? livePrice : null,
        marketValue,
        costBasis,
        unrealizedPnl,
        unrealizedPnlPct,
      };
    });
  }, [account.positions, prices]);

  const openOrders = useMemo(
    () => (account.orders || []).filter((o) => o.status === 'OPEN' || o.status === 'PARTIAL'),
    [account.orders],
  );

  const metrics = useMemo(() => {
    const cashBalance = roundMoney(account.cashBalance);
    const lockedCash = roundMoney(
      openOrders.reduce((sum, o) => sum + (o.lockedCash || 0), 0),
    );
    const totalCash = roundMoney(cashBalance + lockedCash);
    const hasAllPositionPrices = positionsList.every((p) => p.marketValue !== null);
    const positionsValue = hasAllPositionPrices
      ? roundMoney(positionsList.reduce((sum, p) => sum + p.marketValue, 0))
      : null;

    const totalEquity =
      positionsValue !== null ? roundMoney(totalCash + positionsValue) : totalCash;

    const unrealizedPnl = hasAllPositionPrices
      ? roundMoney(positionsList.reduce((sum, p) => sum + (p.unrealizedPnl || 0), 0))
      : null;

    const startOfDay = account.startOfDayEquity ?? totalCash;
    const todaysPnl =
      positionsValue !== null ? roundMoney(totalEquity - startOfDay) : null;

    return {
      cashBalance,
      lockedCash,
      totalCash,
      positionsValue,
      totalEquity,
      unrealizedPnl,
      todaysPnl,
      realizedPnl: roundMoney(account.realizedPnl || 0),
    };
  }, [account.cashBalance, account.realizedPnl, account.startOfDayEquity, openOrders, positionsList]);

  const placeOrder = useCallback(
    (payload) => {
      const result = tradingService.placeOrder(userId, payload);
      setAccount(result.account);
      return result.order;
    },
    [userId],
  );

  const cancelOrder = useCallback(
    (orderId) => {
      const next = tradingService.cancelOrder(userId, orderId);
      setAccount(next);
      return next;
    },
    [userId],
  );

  const resetAccount = useCallback(() => {
    const fresh = tradingService.resetAccount(userId);
    setAccount(fresh);
    return fresh;
  }, [userId]);

  return (
    <TradingContext.Provider
      value={{
        ...metrics,
        positions: positionsList,
        positionsBySymbol: account.positions || {},
        orders: account.orders || [],
        openOrders,
        placeOrder,
        cancelOrder,
        resetAccount,
      }}
    >
      {children}
    </TradingContext.Provider>
  );
}

export function TradingProvider({ children }) {
  const { user } = useAuth();
  const userId = user?.id ?? null;

  return (
    <TradingStateProvider key={userId ?? 'guest'} userId={userId}>
      {children}
    </TradingStateProvider>
  );
}
