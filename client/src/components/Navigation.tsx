/**
 * The main navigation between the views of the application.
 * NavLink marks the link of the current view with aria-current="page".
 */
import { NavLink } from 'react-router';

const NAVIGATION_LINKS = [
  { to: '/', label: 'Tasks', end: true },
  { to: '/tags', label: 'Tags' },
  { to: '/summary', label: 'Summary' },
  { to: '/intervals', label: 'Intervals' },
  { to: '/chart', label: 'Chart' },
  { to: '/settings', label: 'Settings' },
  { to: '/about', label: 'About' },
];

export function Navigation() {
  return (
    <nav aria-label="Main">
      <ul className="nav-list">
        {NAVIGATION_LINKS.map((link) => (
          <li key={link.to}>
            <NavLink to={link.to} end={link.end} className="nav-link">
              {link.label}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}
