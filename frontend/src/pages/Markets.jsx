import { useMemo, useState } from 'react';
import { MarketRow } from '../components/market/MarketRow';
import { Card } from '../components/ui/Card';
import { EmptyState } from '../components/ui/EmptyState';
import { Input } from '../components/ui/Input';
import { usePrices } from '../hooks/usePrices';
import { ASSETS } from '../utils/constants';

function SortHeader({ label, sortKey, currentSort, onSort, alignRight = false }) {
  const active = currentSort.key === sortKey;
  const indicator = active ? (currentSort.dir === 'asc' ? ' ↑' : ' ↓') : '';
  return (
    <th className={alignRight ? 'is-right' : ''}>
      <button type="button" className="ui-sort-btn" onClick={() => onSort(sortKey)}>
        {label}
        {indicator}
      </button>
    </th>
  );
}

export default function Markets() {
  const { prices } = usePrices();
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState({ key: 'name', dir: 'asc' });

  const handleSort = (key) => {
    setSort((prev) =>
      prev.key === key
        ? { key, dir: prev.dir === 'asc' ? 'desc' : 'asc' }
        : { key, dir: key === 'name' ? 'asc' : 'desc' },
    );
  };

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    const filtered = ASSETS.filter(
      (a) =>
        !q ||
        a.symbol.toLowerCase().includes(q) ||
        a.name.toLowerCase().includes(q) ||
        a.pair.toLowerCase().includes(q),
    );

    return [...filtered].sort((a, b) => {
      const ta = prices[a.productId];
      const tb = prices[b.productId];
      const dir = sort.dir === 'asc' ? 1 : -1;

      if (sort.key === 'name') {
        return a.name.localeCompare(b.name) * dir;
      }

      const getMetric = (asset, ticker) => {
        if (!ticker) return -Infinity;
        if (sort.key === 'change') {
          return ticker.open_24h > 0
            ? ((ticker.price - ticker.open_24h) / ticker.open_24h) * 100
            : -Infinity;
        }
        return ticker[sort.key] ?? -Infinity;
      };

      const va = getMetric(a, ta);
      const vb = getMetric(b, tb);
      return (va - vb) * dir;
    });
  }, [prices, query, sort]);

  return (
    <Card className="stack-md">
      <div className="toolbar">
        <h2 style={{ margin: 0, fontSize: 'var(--text-lg)' }}>Markets</h2>

        <div style={{ width: 240, maxWidth: '100%' }}>
          <Input
            aria-label="Search markets"
            placeholder="Search SOL, BTC, ETH..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
      </div>

      {rows.length === 0 ? (
        <EmptyState
          title="No matching markets"
          description={`No assets found matching "${query}".`}
        />
      ) : (
        <div className="ui-table-wrap">
          <table className="ui-table">
            <thead>
              <tr>
                <SortHeader label="Asset" sortKey="name" currentSort={sort} onSort={handleSort} />
                <SortHeader label="Price" sortKey="price" currentSort={sort} onSort={handleSort} alignRight />
                <SortHeader label="24h Change" sortKey="change" currentSort={sort} onSort={handleSort} alignRight />
                <SortHeader label="24h High" sortKey="high_24h" currentSort={sort} onSort={handleSort} alignRight />
                <SortHeader label="24h Low" sortKey="low_24h" currentSort={sort} onSort={handleSort} alignRight />
                <SortHeader label="Volume" sortKey="volume_24h" currentSort={sort} onSort={handleSort} alignRight />
                <th>Trend</th>
                <th className="is-right">Action</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((asset) => (
                <MarketRow key={asset.symbol} asset={asset} ticker={prices[asset.productId]} />
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );
}
