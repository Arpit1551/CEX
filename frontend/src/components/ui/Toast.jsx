import { useEffect } from 'react';
import { Button } from './Button';

export function Toast({ toast, onDismiss }) {
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(onDismiss, 4000);
    return () => clearTimeout(timer);
  }, [toast, onDismiss]);

  if (!toast) return null;

  return (
    <div
      className={`ui-toast ui-toast--${toast.type || 'success'}`}
      role="status"
      aria-live="polite"
    >
      <span className={toast.type === 'error' ? 'text-down' : 'text-up'}>
        {toast.type === 'error' ? 'Failed' : 'Success'}
      </span>
      <span>{toast.message}</span>
      <Button variant="ghost" size="sm" onClick={onDismiss} aria-label="Dismiss notification">
        ✕
      </Button>
    </div>
  );
}
