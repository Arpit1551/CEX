import { usePrices } from '../../hooks/usePrices';
import { useTheme } from '../../hooks/useTheme';
import { useTrading } from '../../hooks/useTrading';
import { formatCurrency } from '../../utils/format';
import { UserMenu } from './UserMenu';

function ThemeIcon({ isDark }) {
  return isDark ? (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32l1.41 1.41M2 12h2m16 0h2M4.93 19.07l1.41-1.41m11.32-11.32l1.41-1.41" />
    </svg>
  ) : (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
    </svg>
  );
}

export function Topbar({ title }) {
  const { connected } = usePrices();
  const { cashBalance } = useTrading();
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === 'dark';

  return (
    <header className="topbar">
      <h1 className="topbar-title">{title}</h1>

      <div className="topbar-right">
        <span className="topbar-cash tabular">
          Available<strong>{formatCurrency(cashBalance)}</strong>
        </span>

        <span
          className={`live-pill ${connected ? 'is-live' : ''}`}
          role="status"
          aria-live="polite"
        >
          <span className="live-dot" aria-hidden="true" />
          <span>{connected ? 'Live' : 'Connecting'}</span>
        </span>

        <button
          type="button"
          className="theme-toggle"
          onClick={toggleTheme}
          aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
        >
          <ThemeIcon isDark={isDark} />
        </button>

        <UserMenu />
      </div>
    </header>
  );
}
