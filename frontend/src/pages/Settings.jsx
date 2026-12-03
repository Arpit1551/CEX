import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Input } from '../components/ui/Input';
import { Modal } from '../components/ui/Modal';
import { Toast } from '../components/ui/Toast';
import { useAuth } from '../hooks/useAuth';
import { useTheme } from '../hooks/useTheme';
import { useTrading } from '../hooks/useTrading';
import { ROUTES } from '../utils/constants';

export default function Settings() {
  const { user, logout } = useAuth();
  const { theme, setTheme } = useTheme();
  const { resetAccount } = useTrading();
  const navigate = useNavigate();

  const [modalOpen, setModalOpen] = useState(false);
  const [toast, setToast] = useState(null);

  const handleReset = () => {
    resetAccount();
    setModalOpen(false);
    setToast({ type: 'success', message: 'Account reset to $100,000.00.' });
  };

  const handleLogout = async () => {
    await logout();
    navigate(ROUTES.LOGIN, { replace: true });
  };

  return (
    <div className="stack-lg" style={{ maxWidth: 600 }}>
      <Card className="stack-md">
        <h2 style={{ margin: 0, fontSize: 'var(--text-base)' }}>Account</h2>
        <Input label="Name" value={user?.name || ''} readOnly />
        <Input label="Email" value={user?.email || ''} readOnly />
      </Card>

      <Card className="stack-md">
        <h2 style={{ margin: 0, fontSize: 'var(--text-base)' }}>Theme</h2>
        <div style={{ display: 'flex', gap: 10 }}>
          <Button
            variant={theme === 'dark' ? 'primary' : 'secondary'}
            onClick={() => setTheme('dark')}
          >
            Dark
          </Button>
          <Button
            variant={theme === 'light' ? 'primary' : 'secondary'}
            onClick={() => setTheme('light')}
          >
            Light
          </Button>
        </div>
      </Card>

      <Card className="stack-md">
        <div className="stack-sm">
          <h2 style={{ margin: 0, fontSize: 'var(--text-base)' }}>Paper Account</h2>
          <p className="text-muted" style={{ margin: 0, fontSize: 'var(--text-sm)' }}>
            Restore virtual cash to $100,000.00 and clear open orders and positions.
          </p>
        </div>

        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
          <Button variant="danger" onClick={() => setModalOpen(true)}>
            Reset account
          </Button>
          <Button variant="secondary" onClick={handleLogout}>
            Sign out
          </Button>
        </div>
      </Card>

      <Modal
        open={modalOpen}
        title="Reset paper account?"
        description="This clears all open orders, order history, and positions and restores $100,000.00 virtual USD."
        confirmLabel="Reset"
        confirmVariant="danger"
        onConfirm={handleReset}
        onClose={() => setModalOpen(false)}
      />

      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}
