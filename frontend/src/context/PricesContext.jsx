import { createContext, useEffect, useRef, useState } from 'react';
import { ASSETS } from '../utils/constants';

const WS_URL = import.meta.env.VITE_WS_URL || 'wss://ws-feed.exchange.coinbase.com';
const PRODUCT_IDS = ASSETS.map((a) => a.productId);
const FLUSH_INTERVAL_MS = 500;
const RECONNECT_DELAY_MS = 2000;
const MAX_HISTORY = 120;

// eslint-disable-next-line react-refresh/only-export-components
export const PricesContext = createContext(null);

export function PricesProvider({ children }) {
  const [prices, setPrices] = useState({});
  const [connected, setConnected] = useState(false);
  const bufferRef = useRef({});
  const dirtyRef = useRef(false);

  useEffect(() => {
    let disposed = false;
    let socket = null;
    let reconnectTimer = null;

    const flushBuffer = () => {
      if (!dirtyRef.current) return;
      const pending = bufferRef.current;
      bufferRef.current = {};
      dirtyRef.current = false;

      setPrices((prev) => {
        const next = { ...prev };
        for (const [productId, update] of Object.entries(pending)) {
          const prevHistory = prev[productId]?.history ?? [];
          const mergedHistory = [...prevHistory, ...update.ticks].slice(-MAX_HISTORY);
          next[productId] = {
            price: update.price,
            open_24h: update.open_24h,
            high_24h: update.high_24h,
            low_24h: update.low_24h,
            volume_24h: update.volume_24h,
            history: mergedHistory,
          };
        }
        return next;
      });
    };

    const connect = () => {
      if (disposed) return;

      const ws = new WebSocket(WS_URL);
      socket = ws;

      ws.onopen = () => {
        if (disposed) {
          ws.close();
          return;
        }
        setConnected(true);
        ws.send(
          JSON.stringify({
            type: 'subscribe',
            product_ids: PRODUCT_IDS,
            channels: ['ticker'],
          }),
        );
      };

      ws.onmessage = (event) => {
        if (disposed) return;
        let msg;
        try {
          msg = JSON.parse(event.data);
        } catch {
          return;
        }

        if (msg.type !== 'ticker' || !msg.product_id) return;
        const price = Number(msg.price);
        if (!Number.isFinite(price)) return;

        const open_24h = Number(msg.open_24h);
        const high_24h = Number(msg.high_24h);
        const low_24h = Number(msg.low_24h);
        const volume_24h = Number(msg.volume_24h);

        const existing = bufferRef.current[msg.product_id];
        const ticks = existing ? existing.ticks : [];
        ticks.push(price);
        if (ticks.length > MAX_HISTORY) ticks.shift();

        bufferRef.current[msg.product_id] = {
          price,
          open_24h: Number.isFinite(open_24h) ? open_24h : existing?.open_24h,
          high_24h: Number.isFinite(high_24h) ? high_24h : existing?.high_24h,
          low_24h: Number.isFinite(low_24h) ? low_24h : existing?.low_24h,
          volume_24h: Number.isFinite(volume_24h) ? volume_24h : existing?.volume_24h,
          ticks,
        };
        dirtyRef.current = true;
      };

      ws.onerror = () => {};

      ws.onclose = () => {
        if (disposed) return;
        setConnected(false);
        reconnectTimer = setTimeout(connect, RECONNECT_DELAY_MS);
      };
    };

    const flushTimer = setInterval(flushBuffer, FLUSH_INTERVAL_MS);
    connect();

    return () => {
      disposed = true;
      clearInterval(flushTimer);
      if (reconnectTimer !== null) clearTimeout(reconnectTimer);
      if (socket) {
        socket.onmessage = null;
        socket.onerror = null;
        socket.onclose = null;
        if (socket.readyState === WebSocket.CONNECTING) {
          socket.onopen = () => socket.close();
        } else {
          socket.onopen = null;
          if (socket.readyState === WebSocket.OPEN) socket.close();
        }
      }
    };
  }, []);

  return (
    <PricesContext.Provider value={{ prices, connected }}>
      {children}
    </PricesContext.Provider>
  );
}
