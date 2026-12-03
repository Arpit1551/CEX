import { Link } from 'react-router-dom';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { EmptyState } from '../components/ui/EmptyState';
import { useAuth } from '../hooks/useAuth';
import { ROUTES } from '../utils/constants';

export default function NotFound() {
  const { isAuthenticated } = useAuth();

  return (
    <div className="auth-page">
      <Card className="auth-card">
        <EmptyState
          title="404 — Page not found"
          description="The page you requested does not exist or has moved."
          action={
            <Link to={isAuthenticated ? ROUTES.DASHBOARD : ROUTES.LANDING}>
              <Button variant="primary">
                {isAuthenticated ? 'Go to Dashboard' : 'Back to Home'}
              </Button>
            </Link>
          }
        />
      </Card>
    </div>
  );
}
