import { useCallback, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

// Sidebar view state, synced to the URL hash (#bookings) like the original app.
export function useView(keys) {
  const [view, setViewState] = useState(() => {
    const h = window.location.hash.slice(1);
    return keys.includes(h) ? h : keys[0];
  });
  const setView = useCallback((k) => {
    setViewState(k);
    window.history.replaceState(null, '', '#' + k);
    window.scrollTo(0, 0);
  }, []);
  return [view, setView];
}

export default function DashboardShell({ brand = 'Dispatch', subtitle, items, view, onView, children }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);

  return (
    <>
      <div className="mobile-bar">
        <button className="btn btn-sm" onClick={() => setOpen((o) => !o)} aria-label="Menu">☰</button>
        <b>{brand === 'Admin' ? 'Dispatch Admin' : 'Dispatch'}</b>
      </div>
      <div className="shell">
        <aside className={'side' + (open ? ' open' : '')}>
          <Link to="/" className="brand"><span className="brand-mark">D</span>{brand}</Link>
          <nav>
            {items.map((i) => (
              <button key={i.key} className={view === i.key ? 'on' : ''} onClick={() => { onView(i.key); setOpen(false); }}>
                {i.icon} {i.label}
              </button>
            ))}
          </nav>
          <div className="who">
            <b>{user.name}</b><span className="muted">{subtitle}</span>
            <div className="mt">
              <button className="btn btn-sm btn-block" onClick={() => { logout(); navigate('/'); }}>Log out</button>
            </div>
          </div>
        </aside>
        <main className="main">{children}</main>
      </div>
    </>
  );
}
