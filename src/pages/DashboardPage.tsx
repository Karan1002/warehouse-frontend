import { useState } from 'react';
import { api } from '../api';
import { usePolling } from '../hooks';
import type { Dashboard, HistoryPoint } from '../types';

const short = (d: string) => d.slice(5);

function Chart({ history, total }: { history: HistoryPoint[]; total: number }) {
  const W = 700, H = 260, top = 16, bottom = 34, left = 8;
  const slot = (W - left) / history.length;
  const bw = Math.min(56, slot * 0.7);
  const unit = (H - top - bottom) / total;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Occupied and free storage locations over the last seven days"
      className="chart" data-testid="history-chart">
      {history.map((p, i) => {
        const x = left + i * slot + (slot - bw) / 2;
        const base = H - bottom;
        return (
          <g key={p.date}>
            {p.occupied === null ? (
              <text x={x + bw / 2} y={base - 8} textAnchor="middle" fontSize="12">n/a</text>
            ) : (
              <>
                <rect x={x} y={base - p.occupied * unit} width={bw} height={p.occupied * unit} fill="#c0392b">
                  <title>{`${p.date}: ${p.occupied} occupied`}</title>
                </rect>
                <rect x={x} y={base - total * unit} width={bw} height={(p.free ?? 0) * unit} fill="#2e8b57">
                  <title>{`${p.date}: ${p.free} free`}</title>
                </rect>
                <text x={x + bw / 2} y={base - (p.occupied * unit) / 2 + 4} textAnchor="middle" fill="#fff" fontSize="12">
                  {p.occupied}
                </text>
              </>
            )}
            <text x={x + bw / 2} y={H - 12} textAnchor="middle" fontSize="12">{short(p.date)}</text>
          </g>
        );
      })}
    </svg>
  );
}

export default function DashboardPage() {
  const { data, error } = usePolling(() => api<Dashboard>('/api/dashboard/'), 5000);
  const [q, setQ] = useState('');

  if (!data) return <section><h1>Dashboard</h1>{error ? <p className="msg error" role="alert">{error}</p> : <p>Loading…</p>}</section>;

  const needle = q.trim().toLowerCase();
  const pallets = data.pallets.filter((p) =>
    !needle || [p.pallet_number, p.barcode, p.item_name, p.location].some((v) => v.toLowerCase().includes(needle)));

  return (
    <section>
      <h1>Auditor dashboard</h1>
      {error && <p className="msg error" role="alert">{error}</p>}
      <div className="stats">
        <div className="card stat"><span>Occupied</span><b data-testid="stat-occupied">{data.occupied}</b></div>
        <div className="card stat"><span>Free</span><b data-testid="stat-free">{data.free}</b></div>
        <div className="card stat"><span>Utilisation</span><b>{data.utilisation_pct}%</b></div>
        <div className="card stat"><span>Units in stock</span><b>{data.total_units}</b></div>
      </div>

      <div className="card">
        <h2>Last 7 days</h2>
        <p className="muted">
          Each bar is one UTC day: occupied storage locations at the end of that day (today is live), stacked with free
          capacity. <i className="sw occupied" /> occupied <i className="sw free" /> free
        </p>
        <Chart history={data.history} total={data.total_storage} />
        <div className="scroll">
          <table data-testid="history-table">
            <thead><tr><th>Date</th><th>Occupied</th><th>Free</th></tr></thead>
            <tbody>
              {data.history.map((h) => (
                <tr key={h.date}><td>{h.date}</td><td>{h.occupied ?? 'n/a'}</td><td>{h.free ?? 'n/a'}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="card">
        <h2>Pallets in warehouse</h2>
        <input placeholder="Filter by pallet, barcode, item, location" aria-label="Filter pallets"
          value={q} onChange={(e) => setQ(e.target.value)} />
        <div className="scroll">
          <table data-testid="pallet-table">
            <thead><tr><th>Location</th><th>Pallet</th><th>Barcode</th><th>Item</th><th>Qty</th><th>Loaded</th><th>By</th></tr></thead>
            <tbody>
              {pallets.map((p) => (
                <tr key={p.id}>
                  <td>{p.location}</td><td>{p.pallet_number}</td><td>{p.barcode}</td><td>{p.item_name}</td>
                  <td>{p.quantity}</td><td>{new Date(p.loaded_at).toLocaleString()}</td><td>{p.loaded_by ?? 'n/a'}</td>
                </tr>
              ))}
              {!pallets.length && <tr><td colSpan={7}>No pallets match.</td></tr>}
            </tbody>
          </table>
        </div>
      </div>

      <div className="card">
        <h2>Recent movements</h2>
        <div className="scroll">
          <table>
            <thead><tr><th>When</th><th>Action</th><th>Pallet</th><th>Location</th><th>By</th></tr></thead>
            <tbody>
              {data.recent_movements.map((m) => (
                <tr key={m.id}>
                  <td>{new Date(m.at).toLocaleString()}</td><td>{m.action}</td>
                  <td>{m.pallet_number} ({m.item_name})</td><td>{m.location}</td><td>{m.by ?? 'n/a'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
