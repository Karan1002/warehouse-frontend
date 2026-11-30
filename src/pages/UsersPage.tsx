import { FormEvent, useState } from 'react';
import { api } from '../api';
import { usePolling } from '../hooks';
import type { User } from '../types';

export default function UsersPage() {
  const { data: users, error, refresh } = usePolling(() => api<User[]>('/api/users/'), 10000);
  const [form, setForm] = useState({ username: '', password: '', role: 'technician' });
  const [msg, setMsg] = useState<{ type: 'ok' | 'error'; text: string } | null>(null);
  const [pwFor, setPwFor] = useState<number | null>(null);
  const [newPw, setNewPw] = useState('');
  const [removing, setRemoving] = useState<number | null>(null);

  async function run(fn: () => Promise<unknown>, ok: string) {
    try {
      await fn();
      setMsg({ type: 'ok', text: ok });
      await refresh();
    } catch (e) {
      setMsg({ type: 'error', text: (e as Error).message });
    }
  }

  async function create(e: FormEvent) {
    e.preventDefault();
    await run(() => api('/api/users/', 'POST', form), `User ${form.username} created.`);
    setForm((f) => ({ ...f, username: '', password: '' }));
  }

  return (
    <section>
      <h1>User administration</h1>
      {error && <p className="msg error" role="alert">{error}</p>}
      {msg && <p className={`msg ${msg.type}`} role={msg.type === 'error' ? 'alert' : 'status'} data-testid="user-msg">{msg.text}</p>}

      <form className="card" onSubmit={create} aria-label="Create user">
        <h2>Create user</h2>
        <label>Username<input value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} required /></label>
        <label>Password (8+ chars, no spaces)<input type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} autoComplete="new-password" required /></label>
        <label>Role
          <select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>
            <option value="technician">Technician</option>
            <option value="auditor">Auditor</option>
          </select>
        </label>
        <button className="primary" type="submit">Create user</button>
      </form>

      <div className="card scroll">
        <table data-testid="user-table">
          <thead><tr><th>User</th><th>Role</th><th>Status</th><th>Actions</th></tr></thead>
          <tbody>
            {users?.map((u) => (
              <tr key={u.id} data-testid={`user-${u.username}`}>
                <td>{u.username}</td>
                <td>
                  {u.role === 'admin' ? 'Admin' : (
                    <select aria-label={`Role for ${u.username}`} value={u.role ?? ''}
                      onChange={(e) => run(() => api(`/api/users/${u.id}/`, 'PATCH', { role: e.target.value }), `Role updated for ${u.username}.`)}>
                      <option value="technician">Technician</option>
                      <option value="auditor">Auditor</option>
                    </select>
                  )}
                </td>
                <td>{u.is_active ? 'Active' : 'Disabled'}</td>
                <td>
                  {u.role === 'admin' ? <span className="muted">Protected</span> : (
                    <div className="row">
                      <button onClick={() => run(() => api(`/api/users/${u.id}/`, 'PATCH', { is_active: !u.is_active }), `${u.username} ${u.is_active ? 'disabled' : 'enabled'}.`)}>
                        {u.is_active ? 'Disable' : 'Enable'}
                      </button>
                      <button onClick={() => { setPwFor(pwFor === u.id ? null : u.id); setNewPw(''); }}>Set password</button>
                      {removing === u.id ? (
                        <>
                          <button className="danger" onClick={() => { setRemoving(null); run(() => api(`/api/users/${u.id}/`, 'DELETE'), `${u.username} removed.`); }}>Confirm remove</button>
                          <button onClick={() => setRemoving(null)}>Cancel</button>
                        </>
                      ) : <button className="danger" onClick={() => setRemoving(u.id)}>Remove</button>}
                      {pwFor === u.id && (
                        <form className="row" onSubmit={(e) => { e.preventDefault(); run(() => api(`/api/users/${u.id}/set-password/`, 'POST', { password: newPw }), `Password updated for ${u.username}.`); setPwFor(null); }}>
                          <input type="password" aria-label={`New password for ${u.username}`} value={newPw} onChange={(e) => setNewPw(e.target.value)} autoComplete="new-password" required />
                          <button className="primary" type="submit">Save</button>
                        </form>
                      )}
                    </div>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
