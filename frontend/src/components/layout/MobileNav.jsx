import { NavLink } from 'react-router-dom';
import { APP_NAV_ITEMS } from '../../utils/constants';
import { NavIcon } from './Sidebar';

export function MobileNav() {
  return (
    <nav className="mobile-nav" aria-label="Mobile navigation">
      {APP_NAV_ITEMS.map((item) => (
        <NavLink
          key={item.to}
          to={item.to}
          className={({ isActive }) =>
            `mobile-nav-link ${isActive ? 'is-active' : ''}`
          }
        >
          <NavIcon name={item.icon} />
          <span>{item.label}</span>
        </NavLink>
      ))}
    </nav>
  );
}
