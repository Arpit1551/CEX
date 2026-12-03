import { CandlestickSeries, createChart } from 'lightweight-charts';
import { useEffect, useRef, useState } from 'react';
import { useTheme } from '../../hooks/useTheme';
import { TIMEFRAMES } from '../../utils/constants';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';
import { EmptyState } from '../ui/EmptyState';
import { Skeleton } from '../ui/Skeleton';

function getChartPalette(theme) {
  if (theme === 'light') {
    return {
      bg: '#ffffff',
      text: '#5a6575',
      grid: '#eef2f6',
      border: '#dce1e8',
      up: '#169c68',
      down: '#dc3545',
    };
  }
  return {
    bg: '#14181d',
    text: '#8b94a1',
    grid: '#1f252e',
    border: '#262c35',
    up: '#2ebd85',
    down: '#f6465d',
  };
}

export function CandleChart({ productId, livePrice }) {
  const { theme } = useTheme();
  const [granularity, setGranularity] = useState(TIMEFRAMES[2].granularity);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [empty, setEmpty] = useState(false);
  const [reloadNonce, setReloadNonce] = useState(0);

  const containerRef = useRef(null);
  const chartRef = useRef(null);
  const seriesRef = useRef(null);
  const lastBarRef = useRef(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const currentTheme =
      document.documentElement.dataset.theme === 'light' ? 'light' : 'dark';
    const palette = getChartPalette(currentTheme);
    const chart = createChart(container, {
      layout: {
        background: { color: palette.bg },
        textColor: palette.text,
      },
      grid: {
        vertLines: { color: palette.grid },
        horzLines: { color: palette.grid },
      },
      rightPriceScale: { borderColor: palette.border },
      timeScale: {
        borderColor: palette.border,
        timeVisible: true,
        secondsVisible: false,
      },
      width: container.clientWidth,
      height: 380,
    });

    const series = chart.addSeries(CandlestickSeries, {
      upColor: palette.up,
      downColor: palette.down,
      borderVisible: false,
      wickUpColor: palette.up,
      wickDownColor: palette.down,
    });

    chartRef.current = chart;
    seriesRef.current = series;

    const resizeObserver = new ResizeObserver((entries) => {
      const width = entries[0]?.contentRect?.width;
      if (width) chart.applyOptions({ width });
    });
    resizeObserver.observe(container);

    const controller = new AbortController();

    async function loadCandles() {
      setLoading(true);
      setError('');
      setEmpty(false);
      lastBarRef.current = null;

      try {
        const res = await fetch(
          `https://api.exchange.coinbase.com/products/${productId}/candles?granularity=${granularity}`,
          { signal: controller.signal },
        );
        if (!res.ok) {
          throw new Error(`Unable to load chart history (${res.status})`);
        }
        const raw = await res.json();
        if (!Array.isArray(raw) || raw.length === 0) {
          setEmpty(true);
          series.setData([]);
          return;
        }

        const formatted = raw
          .map(([time, low, high, open, close]) => ({
            time,
            open,
            high,
            low,
            close,
          }))
          .sort((a, b) => a.time - b.time);

        series.setData(formatted);
        lastBarRef.current = formatted[formatted.length - 1];
        chart.timeScale().fitContent();
      } catch (err) {
        if (err.name !== 'AbortError') {
          setError(err.message || 'Failed to load candle data.');
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    loadCandles();

    return () => {
      controller.abort();
      resizeObserver.disconnect();
      chartRef.current = null;
      seriesRef.current = null;
      chart.remove();
    };
  }, [productId, granularity, reloadNonce]);

  useEffect(() => {
    if (!chartRef.current || !seriesRef.current) return;
    const palette = getChartPalette(theme);
    chartRef.current.applyOptions({
      layout: {
        background: { color: palette.bg },
        textColor: palette.text,
      },
      grid: {
        vertLines: { color: palette.grid },
        horzLines: { color: palette.grid },
      },
      rightPriceScale: { borderColor: palette.border },
      timeScale: { borderColor: palette.border },
    });
    seriesRef.current.applyOptions({
      upColor: palette.up,
      downColor: palette.down,
      wickUpColor: palette.up,
      wickDownColor: palette.down,
    });
  }, [theme]);

  useEffect(() => {
    if (!Number.isFinite(livePrice) || !seriesRef.current || !lastBarRef.current) return;

    const nowSec = Math.floor(Date.now() / 1000);
    const bucket = Math.floor(nowSec / granularity) * granularity;
    const prev = lastBarRef.current;

    const nextBar =
      bucket > prev.time
        ? { time: bucket, open: livePrice, high: livePrice, low: livePrice, close: livePrice }
        : {
            ...prev,
            high: Math.max(prev.high, livePrice),
            low: Math.min(prev.low, livePrice),
            close: livePrice,
          };

    lastBarRef.current = nextBar;
    seriesRef.current.update(nextBar);
  }, [livePrice, granularity]);

  return (
    <Card className="stack-md">
      <div className="toolbar">
        <span style={{ fontWeight: 600, fontSize: 'var(--text-sm)' }}>Price Chart</span>
        <div className="timeframe-bar" role="group" aria-label="Timeframe">
          {TIMEFRAMES.map((tf) => (
            <button
              key={tf.label}
              type="button"
              className={`tf-btn ${granularity === tf.granularity ? 'is-active' : ''}`}
              onClick={() => setGranularity(tf.granularity)}
            >
              {tf.label}
            </button>
          ))}
        </div>
      </div>

      {error ? (
        <EmptyState
          title="Chart unavailable"
          description={error}
          action={
            <Button size="sm" variant="secondary" onClick={() => setReloadNonce((n) => n + 1)}>
              Retry
            </Button>
          }
        />
      ) : empty ? (
        <EmptyState title="No candle data" description="No recent candles returned for this timeframe." />
      ) : (
        <div style={{ position: 'relative' }}>
          {loading && (
            <div style={{ position: 'absolute', inset: 0, zIndex: 2, background: 'var(--bg-surface)' }}>
              <Skeleton width="100%" height={380} />
            </div>
          )}
          <div ref={containerRef} className="chart-container" />
        </div>
      )}
    </Card>
  );
}
