import { FormEvent, useCallback, useEffect, useState } from 'react';
import { api, getToken, setToken, setUnauthorizedHandler } from './api';
import type { Role, User } from './types';
import MapPage from './pages/MapPage';
import ShuttlePage from './pages/ShuttlePage';
import DashboardPage from './pages/DashboardPage';
import UsersPage from './pages/UsersPage';

interface NavItem {
  id: string;
  label: string;
  roles: Role[];
}

const NAV: NavItem[] = [
  { id: 'map', label: 'Warehouse map', roles: ['admin', 'auditor', 'technician'] },
  { id: 'shuttle', label: 'Shuttle', roles: ['admin', 'auditor', 'technician'] },
  { id: 'dashboard', label: 'Dashboard', roles: ['admin', 'auditor'] },
  { id: 'users', label: 'Users', roles: ['admin'] },
];

function Login({ onLogin }: { onLogin: (u: User) => void }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const r = await api<{ token: string; user: User }>('/api/auth/login/', 'POST', { username, password });
      setToken(r.token);
      onLogin(r.user);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="login">
      <form className="card" onSubmit={submit}>
        <h1>Warehouse Management</h1>
        <label>
          Username
          <input value={username} onChange={(e) => setUsername(e.target.value)} autoComplete="username" required />
        </label>
        <label>
          Password
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)}
            autoComplete="current-password" required />
        </label>
        {error && <p className="msg error" role="alert">{error}</p>}
        <button className="primary" type="submit" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
      </form>
    </main>
  );
}

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [booting, setBooting] = useState(!!getToken());
  const [page, setPage] = useState(window.location.hash.slice(1) || 'map');

  const logout = useCallback(() => {
    setToken(null);
    setUser(null);
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(logout);
    if (!getToken()) return;
    api<User>('/api/auth/me/')
      .then(setUser)
      .catch(() => setToken(null))
      .finally(() => setBooting(false));
  }, [logout]);

  useEffect(() => {
    const onHash = () => setPage(window.location.hash.slice(1) || 'map');
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  if (booting) return <p className="center">Loading…</p>;
  if (!user || !user.role) return <Login onLogin={setUser} />;

  const role = user.role;
  const items = NAV.filter((n) => n.roles.includes(role));
  const current = items.find((n) => n.id === page) ?? items[0];

  async function doLogout() {
    try {
      await api('/api/auth/logout/', 'POST');
    } catch {
      /* token may already be invalid; log out locally either way */
    }
    logout();
  }

  return (
    <>
      <header className="topbar">
        <strong>WMS</strong>
        <nav aria-label="Main">
          {items.map((n) => (
            <a key={n.id} href={`#${n.id}`} aria-current={n.id === current.id ? 'page' : undefined}>
              {n.label}
            </a>
          ))}
        </nav>
        <span className="who" data-testid="whoami">{user.username} ({role})</span>
        <button onClick={doLogout}>Log out</button>
      </header>
      <main className="page">
        {current.id === 'map' && <MapPage role={role} />}
        {current.id === 'shuttle' && <ShuttlePage />}
        {current.id === 'dashboard' && <DashboardPage />}
        {current.id === 'users' && <UsersPage />}
      </main>
    </>
  );
}
