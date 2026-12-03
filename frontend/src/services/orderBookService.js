// Maps to Rust backend endpoint:
// GET /markets/:symbol/orderbook

const API_BASE_URL = import.meta.env.VITE_API_URL || '';

function normalizeLevels(levels = [], limit = 14) {
  let runningTotal = 0;
  return levels.slice(0, limit).map(([rawPrice, rawSize]) => {
    const price = Number(rawPrice);
    const size = Number(rawSize);
    runningTotal += size;
    return { price, size, total: runningTotal };
  });
}

export async function fetchOrderBook(symbol, productId, limit = 14) {
  if (API_BASE_URL) {
    const res = await fetch(`${API_BASE_URL}/markets/${symbol}/orderbook`);
    if (!res.ok) throw new Error(`Order book error (${res.status})`);
    return res.json();
  }

  const res = await fetch(
    `https://api.exchange.coinbase.com/products/${productId}/book?level=2`,
  );
  if (!res.ok) {
    throw new Error(`Order book unavailable (${res.status})`);
  }

  const data = await res.json();
  const bids = normalizeLevels(data.bids, limit);
  const asks = normalizeLevels(data.asks, limit);

  return {
    bids, // sorted highest -> lowest
    asks, // sorted lowest -> highest
    bestBid: bids[0]?.price ?? null,
    bestAsk: asks[0]?.price ?? null,
  };
}
