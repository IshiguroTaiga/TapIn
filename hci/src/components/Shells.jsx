import { BarChart3, LogOut, MapPinned, Smartphone } from 'lucide-react';
import { go, ROUTES } from '../router';
import { useStore } from '../store';

function Logo({ light }) {
  return (
    <span className={`logo ${light ? 'logo-light' : ''}`}>
      <span className="logo-mark" aria-hidden>
        <svg viewBox="0 0 32 32" width="22" height="22">
          <rect width="32" height="32" rx="8" fill="#0d9488" />
          <path d="M9 16.5l4.5 4.5L23 11.5" stroke="#fff" strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </span>
      TapIn
    </span>
  );
}

/** Mobile-sized frame for the student screens (1, 2, 4, 5). */
export function StudentShell({ title, children, showLogout = true }) {
  const { student, logout } = useStore();
  return (
    <div className="student-stage">
      <div className="phone">
        <header className="appbar">
          <Logo light />
          <span className="appbar-title">{title}</span>
          {showLogout && student ? (
            <button
              className="icon-btn"
              aria-label="Log out"
              onClick={() => {
                logout();
                go(ROUTES.login);
              }}
            >
              <LogOut size={18} />
            </button>
          ) : (
            <span style={{ width: 36 }} />
          )}
        </header>
        <main className="phone-body">{children}</main>
      </div>
    </div>
  );
}

const NAV = [
  { path: ROUTES.geofence, label: 'Geofence', icon: MapPinned },
  { path: ROUTES.reports, label: 'Reports', icon: BarChart3 },
];

/** Desktop layout with navy sidebar for the organizer screens (3, 6). */
export function AdminShell({ route, title, subtitle, actions, children }) {
  return (
    <div className="admin">
      <aside className="sidebar">
        <Logo light />
        <p className="sidebar-role">Organizer</p>
        <nav>
          {NAV.map(({ path, label, icon: Icon }) => (
            <a key={path} href={`#${path}`} className={`side-link ${route === path ? 'active' : ''}`}>
              <Icon size={18} aria-hidden />
              {label}
            </a>
          ))}
        </nav>
        <a href={`#${ROUTES.login}`} className="side-link side-bottom">
          <Smartphone size={18} aria-hidden />
          Student view
        </a>
      </aside>
      <div className="admin-main">
        <header className="admin-head">
          <div>
            <h1>{title}</h1>
            {subtitle && <p className="muted">{subtitle}</p>}
          </div>
          <div className="admin-actions">{actions}</div>
        </header>
        {children}
      </div>
    </div>
  );
}
