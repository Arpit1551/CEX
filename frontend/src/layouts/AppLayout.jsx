import { Outlet, useLocation, useParams } from 'react-router-dom';
import { MobileNav } from '../components/layout/MobileNav';
import { Sidebar } from '../components/layout/Sidebar';
import { Topbar } from '../components/layout/Topbar';

function getPageTitle(pathname, symbol) {
  if (pathname.startsWith('/markets/') && symbol) {
    return `${symbol.toUpperCase()} / USD`;
  }
  if (pathname === '/markets') return 'Markets';
  if (pathname === '/portfolio') return 'Portfolio';
  if (pathname === '/orders') return 'Orders';
  if (pathname === '/settings') return 'Settings';
  return 'Dashboard';
}

export function AppLayout() {
  const { pathname } = useLocation();
  const { symbol } = useParams();
  const title = getPageTitle(pathname, symbol);

  return (
    <div className="app-shell">
      <Sidebar />
      <div className="app-main">
        <Topbar title={title} />
        <main className="app-content">
          <Outlet />
        </main>
      </div>
      <MobileNav />
    </div>
  );
}
