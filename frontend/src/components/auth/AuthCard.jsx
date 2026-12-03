import { Card } from '../ui/Card';

export function AuthCard({ title, subtitle, children, footer }) {
  return (
    <div className="auth-page">
      <Card className="auth-card stack-md">
        <div className="stack-sm">
          <h1 style={{ margin: 0, fontSize: 'var(--text-xl)' }}>{title}</h1>
          {subtitle && (
            <p className="text-muted" style={{ margin: 0, fontSize: 'var(--text-sm)' }}>
              {subtitle}
            </p>
          )}
        </div>
        {children}
        {footer && (
          <div style={{ fontSize: 'var(--text-sm)', textAlign: 'center' }}>
            {footer}
          </div>
        )}
      </Card>
    </div>
  );
}
