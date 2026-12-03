// Maps to Rust backend endpoints:
// GET    /account
// POST   /account/reset
// GET    /positions
// GET    /orders
// POST   /orders          { symbol, side, type: 'LIMIT' | 'MARKET', price?, quantity }
// DELETE /orders/:id

import { ASSET_MAP, FEE_RATE, STARTING_BALANCE } from '../utils/constants';
import { roundMoney, roundQty } from '../utils/format';

function storageKey(userId) {
  return `cex_paper_account_${userId}`;
}

function todayKey() {
  return new Date().toISOString().slice(0, 10);
}

function createInitialAccount() {
  return {
    cashBalance: STARTING_BALANCE, // available USD not locked in open buy orders
    positions: {},                 // { [symbol]: { symbol, productId, quantity, lockedQty, avgEntryPrice } }
    orders: [],                    // newest first
    realizedPnl: 0,
    startOfDayEquity: STARTING_BALANCE,
    dayKey: todayKey(),
  };
}

function readAccount(userId) {
  if (!userId) return createInitialAccount();
  try {
    const raw = localStorage.getItem(storageKey(userId));
    if (!raw) {
      const initial = createInitialAccount();
      localStorage.setItem(storageKey(userId), JSON.stringify(initial));
      return initial;
    }
    return JSON.parse(raw);
  } catch {
    return createInitialAccount();
  }
}

function saveAccount(userId, account) {
  if (userId) localStorage.setItem(storageKey(userId), JSON.stringify(account));
}

function matchAgainstLevels(levels, targetQty, canFillAtPrice, decimals) {
  let remaining = targetQty;
  let filledQty = 0;
  let totalValue = 0;

  for (const level of levels) {
    if (remaining <= 1e-8) break;
    if (!canFillAtPrice(level.price)) break;

    const take = Math.min(remaining, level.size);
    filledQty = roundQty(filledQty + take, decimals);
    totalValue += take * level.price;
    remaining = roundQty(remaining - take, decimals);
  }

  return {
    filledQty,
    remainingQty: Math.max(0, remaining),
    totalValue: roundMoney(totalValue),
    avgFillPrice: filledQty > 0 ? totalValue / filledQty : 0,
  };
}

export const tradingService = {
  getAccount(userId) {
    return readAccount(userId);
  },

  placeOrder(userId, { symbol, side, type = 'LIMIT', price, quantity, book }) {
    if (!userId) throw new Error('Sign in required.');

    const asset = ASSET_MAP[symbol];
    if (!asset) throw new Error(`Unsupported asset: ${symbol}`);

    const orderSide = side.toUpperCase();
    const orderType = type.toUpperCase();
    const decimals = asset.qtyDecimals + 2;
    const qty = roundQty(Number(quantity), decimals);

    if (!Number.isFinite(qty) || qty <= 0) {
      throw new Error('Quantity must be greater than zero.');
    }

    const account = readAccount(userId);
    const positions = { ...account.positions };
    const existingPos = positions[symbol];

    if (orderSide === 'BUY') {
      const asks = book?.asks || [];
      if (orderType === 'MARKET') {
        if (asks.length === 0) throw new Error('Order book has no asks right now.');

        const fill = matchAgainstLevels(asks, qty, () => true, decimals);
        if (fill.remainingQty > 1e-8) {
          throw new Error('Order size exceeds visible ask depth on the book.');
        }

        const fee = roundMoney(fill.totalValue * FEE_RATE);
        const totalCost = roundMoney(fill.totalValue + fee);
        if (totalCost > account.cashBalance) {
          throw new Error('Insufficient available cash for this market order.');
        }

        const prevQty = existingPos?.quantity || 0;
        const prevAvg = existingPos?.avgEntryPrice || 0;
        const nextQty = roundQty(prevQty + fill.filledQty, decimals);
        const nextAvg = (prevQty * prevAvg + fill.totalValue) / nextQty;

        positions[symbol] = {
          symbol,
          productId: asset.productId,
          quantity: nextQty,
          lockedQty: existingPos?.lockedQty || 0,
          avgEntryPrice: Number(nextAvg.toFixed(6)),
        };

        const order = {
          id: `ord_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
          symbol,
          productId: asset.productId,
          side: 'BUY',
          type: 'MARKET',
          status: 'FILLED',
          quantity: fill.filledQty,
          filledQty: fill.filledQty,
          remainingQty: 0,
          price: Number(fill.avgFillPrice.toFixed(4)),
          total: totalCost,
          lockedCash: 0,
          fee,
          realizedPnl: 0,
          createdAt: new Date().toISOString(),
        };

        const nextAccount = {
          ...account,
          cashBalance: roundMoney(account.cashBalance - totalCost),
          positions,
          orders: [order, ...account.orders],
        };
        saveAccount(userId, nextAccount);
        return { account: nextAccount, order };
      }

      // LIMIT BUY
      const limitPrice = Number(price);
      if (!Number.isFinite(limitPrice) || limitPrice <= 0) {
        throw new Error('Enter a valid limit price.');
      }

      const maxCost = roundMoney(qty * limitPrice * (1 + FEE_RATE));
      if (maxCost > account.cashBalance) {
        throw new Error('Insufficient available cash for this limit order.');
      }

      const fill = matchAgainstLevels(asks, qty, (askPrice) => askPrice <= limitPrice, decimals);
      const fillFee = roundMoney(fill.totalValue * FEE_RATE);
      const spentOnFill = roundMoney(fill.totalValue + fillFee);
      const lockForRest = roundMoney(fill.remainingQty * limitPrice * (1 + FEE_RATE));

      if (fill.filledQty > 0) {
        const prevQty = existingPos?.quantity || 0;
        const prevAvg = existingPos?.avgEntryPrice || 0;
        const nextQty = roundQty(prevQty + fill.filledQty, decimals);
        const nextAvg = (prevQty * prevAvg + fill.totalValue) / nextQty;

        positions[symbol] = {
          symbol,
          productId: asset.productId,
          quantity: nextQty,
          lockedQty: existingPos?.lockedQty || 0,
          avgEntryPrice: Number(nextAvg.toFixed(6)),
        };
      }

      const status =
        fill.remainingQty <= 1e-8 ? 'FILLED' : fill.filledQty > 0 ? 'PARTIAL' : 'OPEN';

      const order = {
        id: `ord_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        symbol,
        productId: asset.productId,
        side: 'BUY',
        type: 'LIMIT',
        status,
        quantity: qty,
        filledQty: fill.filledQty,
        remainingQty: fill.remainingQty,
        price: limitPrice,
        avgFillPrice: fill.filledQty > 0 ? Number(fill.avgFillPrice.toFixed(4)) : null,
        total: roundMoney(spentOnFill + lockForRest),
        lockedCash: lockForRest,
        fee: fillFee,
        realizedPnl: 0,
        createdAt: new Date().toISOString(),
      };

      const nextAccount = {
        ...account,
        cashBalance: roundMoney(account.cashBalance - spentOnFill - lockForRest),
        positions,
        orders: [order, ...account.orders],
      };
      saveAccount(userId, nextAccount);
      return { account: nextAccount, order };
    }

    // SELL
    const availableQty = existingPos
      ? roundQty(existingPos.quantity - (existingPos.lockedQty || 0), decimals)
      : 0;

    if (availableQty <= 0 || qty > availableQty + 1e-8) {
      throw new Error(`Insufficient available ${symbol} balance.`);
    }

    const bids = book?.bids || [];
    if (orderType === 'MARKET') {
      if (bids.length === 0) throw new Error('Order book has no bids right now.');

      const fill = matchAgainstLevels(bids, qty, () => true, decimals);
      if (fill.remainingQty > 1e-8) {
        throw new Error('Order size exceeds visible bid depth on the book.');
      }

      const fee = roundMoney(fill.totalValue * FEE_RATE);
      const netProceeds = roundMoney(fill.totalValue - fee);
      const realized = roundMoney(fill.totalValue - existingPos.avgEntryPrice * fill.filledQty - fee);
      const nextQty = roundQty(existingPos.quantity - fill.filledQty, decimals);

      if (nextQty <= 1e-8) delete positions[symbol];
      else positions[symbol] = { ...existingPos, quantity: nextQty };

      const order = {
        id: `ord_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        symbol,
        productId: asset.productId,
        side: 'SELL',
        type: 'MARKET',
        status: 'FILLED',
        quantity: fill.filledQty,
        filledQty: fill.filledQty,
        remainingQty: 0,
        price: Number(fill.avgFillPrice.toFixed(4)),
        total: netProceeds,
        lockedCash: 0,
        fee,
        realizedPnl: realized,
        createdAt: new Date().toISOString(),
      };

      const nextAccount = {
        ...account,
        cashBalance: roundMoney(account.cashBalance + netProceeds),
        positions,
        orders: [order, ...account.orders],
        realizedPnl: roundMoney((account.realizedPnl || 0) + realized),
      };
      saveAccount(userId, nextAccount);
      return { account: nextAccount, order };
    }

    // LIMIT SELL
    const limitPrice = Number(price);
    if (!Number.isFinite(limitPrice) || limitPrice <= 0) {
      throw new Error('Enter a valid limit price.');
    }

    const fill = matchAgainstLevels(bids, qty, (bidPrice) => bidPrice >= limitPrice, decimals);
    const fillFee = roundMoney(fill.totalValue * FEE_RATE);
    const netProceeds = roundMoney(fill.totalValue - fillFee);
    const realized =
      fill.filledQty > 0
        ? roundMoney(fill.totalValue - existingPos.avgEntryPrice * fill.filledQty - fillFee)
        : 0;

    const nextTotalQty = roundQty(existingPos.quantity - fill.filledQty, decimals);
    const nextLockedQty = roundQty((existingPos.lockedQty || 0) + fill.remainingQty, decimals);

    if (nextTotalQty <= 1e-8) delete positions[symbol];
    else {
      positions[symbol] = {
        ...existingPos,
        quantity: nextTotalQty,
        lockedQty: nextLockedQty,
      };
    }

    const status =
      fill.remainingQty <= 1e-8 ? 'FILLED' : fill.filledQty > 0 ? 'PARTIAL' : 'OPEN';

    const order = {
      id: `ord_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      symbol,
      productId: asset.productId,
      side: 'SELL',
      type: 'LIMIT',
      status,
      quantity: qty,
      filledQty: fill.filledQty,
      remainingQty: fill.remainingQty,
      price: limitPrice,
      avgFillPrice: fill.filledQty > 0 ? Number(fill.avgFillPrice.toFixed(4)) : null,
      total: roundMoney(netProceeds + fill.remainingQty * limitPrice),
      lockedCash: 0,
      fee: fillFee,
      realizedPnl: realized,
      createdAt: new Date().toISOString(),
    };

    const nextAccount = {
      ...account,
      cashBalance: roundMoney(account.cashBalance + netProceeds),
      positions,
      orders: [order, ...account.orders],
      realizedPnl: roundMoney((account.realizedPnl || 0) + realized),
    };
    saveAccount(userId, nextAccount);
    return { account: nextAccount, order };
  },

  cancelOrder(userId, orderId) {
    if (!userId) throw new Error('Sign in required.');
    const account = readAccount(userId);
    const idx = account.orders.findIndex((o) => o.id === orderId);
    if (idx === -1) throw new Error('Order not found.');

    const target = account.orders[idx];
    if (target.status !== 'OPEN' && target.status !== 'PARTIAL') {
      throw new Error('Only open orders can be cancelled.');
    }

    const positions = { ...account.positions };
    let nextCash = account.cashBalance;

    if (target.side === 'BUY') {
      nextCash = roundMoney(nextCash + (target.lockedCash || 0));
    } else if (target.side === 'SELL' && positions[target.symbol]) {
      const pos = positions[target.symbol];
      const decimals = (ASSET_MAP[target.symbol]?.qtyDecimals || 4) + 2;
      positions[target.symbol] = {
        ...pos,
        lockedQty: Math.max(0, roundQty((pos.lockedQty || 0) - target.remainingQty, decimals)),
      };
    }

    const updatedOrders = [...account.orders];
    updatedOrders[idx] = {
      ...target,
      status: 'CANCELLED',
      lockedCash: 0,
      remainingQty: 0,
    };

    const nextAccount = {
      ...account,
      cashBalance: nextCash,
      positions,
      orders: updatedOrders,
    };
    saveAccount(userId, nextAccount);
    return nextAccount;
  },

  // Settles resting OPEN/PARTIAL limit orders when live market price crosses their limit price
  matchRestingOrders(userId, prices) {
    if (!userId) return null;
    const account = readAccount(userId);
    let changed = false;
    let cashBalance = account.cashBalance;
    let realizedPnl = account.realizedPnl || 0;
    const positions = { ...account.positions };

    const orders = account.orders.map((order) => {
      if (order.status !== 'OPEN' && order.status !== 'PARTIAL') return order;
      const livePrice = prices[order.productId]?.price;
      if (!Number.isFinite(livePrice) || order.remainingQty <= 1e-8) return order;

      const crossed =
        order.side === 'BUY' ? livePrice <= order.price : livePrice >= order.price;
      if (!crossed) return order;

      changed = true;
      const asset = ASSET_MAP[order.symbol];
      const decimals = (asset?.qtyDecimals || 4) + 2;
      const fillQty = order.remainingQty;
      const fillValue = roundMoney(fillQty * order.price);
      const fee = roundMoney(fillValue * FEE_RATE);

      if (order.side === 'BUY') {
        const prevPos = positions[order.symbol];
        const prevQty = prevPos?.quantity || 0;
        const prevAvg = prevPos?.avgEntryPrice || 0;
        const nextQty = roundQty(prevQty + fillQty, decimals);
        const nextAvg = (prevQty * prevAvg + fillValue) / nextQty;

        positions[order.symbol] = {
          symbol: order.symbol,
          productId: order.productId,
          quantity: nextQty,
          lockedQty: prevPos?.lockedQty || 0,
          avgEntryPrice: Number(nextAvg.toFixed(6)),
        };

        const refundDiff = roundMoney((order.lockedCash || 0) - fillValue - fee);
        if (refundDiff > 0) cashBalance = roundMoney(cashBalance + refundDiff);

        return {
          ...order,
          status: 'FILLED',
          filledQty: order.quantity,
          remainingQty: 0,
          lockedCash: 0,
          fee: roundMoney((order.fee || 0) + fee),
        };
      }

      // Resting SELL limit filled
      const pos = positions[order.symbol];
      const proceeds = roundMoney(fillValue - fee);
      cashBalance = roundMoney(cashBalance + proceeds);

      if (pos) {
        const orderRealized = roundMoney(fillValue - pos.avgEntryPrice * fillQty - fee);
        realizedPnl = roundMoney(realizedPnl + orderRealized);

        const nextQty = roundQty(pos.quantity - fillQty, decimals);
        const nextLocked = Math.max(0, roundQty((pos.lockedQty || 0) - fillQty, decimals));
        if (nextQty <= 1e-8) delete positions[order.symbol];
        else positions[order.symbol] = { ...pos, quantity: nextQty, lockedQty: nextLocked };

        return {
          ...order,
          status: 'FILLED',
          filledQty: order.quantity,
          remainingQty: 0,
          fee: roundMoney((order.fee || 0) + fee),
          realizedPnl: roundMoney((order.realizedPnl || 0) + orderRealized),
        };
      }

      return { ...order, status: 'FILLED', filledQty: order.quantity, remainingQty: 0 };
    });

    if (!changed) return null;
    const nextAccount = { ...account, cashBalance, positions, orders, realizedPnl };
    saveAccount(userId, nextAccount);
    return nextAccount;
  },

  resetAccount(userId) {
    const fresh = createInitialAccount();
    saveAccount(userId, fresh);
    return fresh;
  },
};
