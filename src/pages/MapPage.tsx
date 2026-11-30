import { FormEvent, useEffect, useMemo, useState } from 'react';
import { api } from '../api';
import { usePolling } from '../hooks';
import type { Cell, Role, Warehouse } from '../types';

interface Notice {
  type: 'ok' | 'error';
  text: string;
}

const fmt = (iso: string) => new Date(iso).toLocaleString();

function LoadDialog(props: {
  freeLocations: string[];
  initial: string;
  onClose: () => void;
  onDone: (w: Warehouse, text: string) => void;
}) {
  const [f, setF] = useState({
    pallet_number: '',
    barcode: '',
    item_name: '',
    quantity: '1',
    destination: props.initial || props.freeLocations[0] || '',
  });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value });

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const r = await api<{ warehouse: Warehouse }>('/api/pallets/load/', 'POST', {
        ...f,
        quantity: Number(f.quantity),
      });
      props.onDone(r.warehouse, `Pallet ${f.pallet_number.toUpperCase()} loaded to ${f.destination}.`);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="overlay" role="presentation">
      <form className="dialog card" role="dialog" aria-modal="true" aria-label="Load pallet" onSubmit={submit}>
        <h2>Load pallet</h2>
        <label>Pallet number<input value={f.pallet_number} onChange={set('pallet_number')} maxLength={32} required /></label>
        <label>Barcode<input value={f.barcode} onChange={set('barcode')} maxLength={64} required /></label>
        <label>Item / product name<input value={f.item_name} onChange={set('item_name')} maxLength={120} required /></label>
        <label>Quantity<input type="number" min={1} max={1000000} step={1} value={f.quantity} onChange={set('quantity')} required /></label>
        <label>
          Destination location
          <select value={f.destination} onChange={set('destination')} required>
            {props.freeLocations.map((l) => <option key={l} value={l}>{l}</option>)}
          </select>
        </label>
        {error && <p className="msg error" role="alert">{error}</p>}
        <div className="row">
          <button type="button" onClick={props.onClose}>Cancel</button>
          <button className="primary" type="submit" disabled={busy || !f.destination}>
            {busy ? 'Loading…' : 'Load pallet'}
          </button>
        </div>
      </form>
    </div>
  );
}

export default function MapPage({ role }: { role: Role }) {
  const canOperate = role === 'admin' || role === 'technician';
  const { data: wh, error, setData } = usePolling(() => api<Warehouse>('/api/warehouse/'), 3000);
  const [selected, setSelected] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [notice, setNotice] = useState<Notice | null>(null);

  const freeLocations = useMemo(
    () => (wh ? wh.cells.filter((c) => c.kind === 'storage' && !c.occupied).map((c) => c.location) : []),
    [wh],
  );
  const cell: Cell | undefined = wh?.cells.find((c) => c.location === selected);

  useEffect(() => setConfirming(false), [selected]);

  async function unload(location: string) {
    try {
      const r = await api<{ warehouse: Warehouse }>(`/api/locations/${location}/unload/`, 'POST');
      setData(r.warehouse);
      setNotice({ type: 'ok', text: `Pallet unloaded from ${location} and returned to A1.` });
    } catch (err) {
      setNotice({ type: 'error', text: (err as Error).message });
    }
    setConfirming(false);
  }

  return (
    <section>
      <div className="row between">
        <h1>Warehouse map</h1>
        {canOperate && (
          <button className="primary" onClick={() => setLoading(true)} disabled={!freeLocations.length}>
            Load pallet
          </button>
        )}
      </div>

      {error && <p className="msg error" role="alert">{error}</p>}
      {notice && (
        <p className={`msg ${notice.type}`} role={notice.type === 'error' ? 'alert' : 'status'} data-testid="notice">
          {notice.text}
        </p>
      )}

      <ul className="legend" aria-label="Legend">
        <li><i className="sw free" /> Free</li>
        <li><i className="sw occupied" /> Occupied</li>
        <li><i className="sw transfer" /> A1 transfer point</li>
        {wh && <li data-testid="counts">{wh.occupied} occupied / {wh.free} free of {wh.total_storage}</li>}
      </ul>

      {wh && (
        <div className="grid" role="group" aria-label="Warehouse floor, columns A to E, rows 1 to 5">
          {wh.cells.map((c) => {
            const state = c.kind === 'transfer' ? 'transfer' : c.occupied ? 'occupied' : 'free';
            return (
              <button
                key={c.location}
                className={`cell ${state}${selected === c.location ? ' sel' : ''}`}
                data-testid={`cell-${c.location}`}
                data-state={state}
                aria-pressed={selected === c.location}
                aria-label={`${c.location}, ${state === 'transfer' ? 'transfer point' : state}`}
                onClick={() => setSelected(c.location)}
              >
                <b>{c.location}</b>
                <span>{state === 'transfer' ? 'Transfer' : state === 'occupied' ? 'Occupied' : 'Free'}</span>
                {c.pallet && <small>{c.pallet.pallet_number}</small>}
              </button>
            );
          })}
        </div>
      )}

      {cell && (
        <aside className="card detail" data-testid="detail" aria-live="polite">
          <h2>Location {cell.location}</h2>
          {cell.kind === 'transfer' && <p>Transfer point: pallets enter and leave here. It never stores stock.</p>}
          {cell.kind === 'storage' && !cell.pallet && <p>This location is free.</p>}
          {cell.pallet && (
            <dl className="facts">
              <dt>Pallet</dt><dd>{cell.pallet.pallet_number}</dd>
              <dt>Barcode</dt><dd>{cell.pallet.barcode}</dd>
              <dt>Item</dt><dd>{cell.pallet.item_name}</dd>
              <dt>Quantity</dt><dd>{cell.pallet.quantity}</dd>
              <dt>Loaded</dt><dd>{fmt(cell.pallet.loaded_at)} by {cell.pallet.loaded_by ?? 'n/a'}</dd>
            </dl>
          )}
          {canOperate && cell.kind === 'storage' && !cell.pallet && (
            <button className="primary" onClick={() => setLoading(true)}>Load here</button>
          )}
          {canOperate && cell.pallet && !confirming && (
            <button className="danger" onClick={() => setConfirming(true)}>Unload</button>
          )}
          {canOperate && cell.pallet && confirming && (
            <div className="row">
              <button className="danger" onClick={() => unload(cell.location)}>Confirm unload</button>
              <button onClick={() => setConfirming(false)}>Cancel</button>
            </div>
          )}
        </aside>
      )}

      {loading && wh && (
        <LoadDialog
          freeLocations={freeLocations}
          initial={cell && cell.kind === 'storage' && !cell.occupied ? cell.location : ''}
          onClose={() => setLoading(false)}
          onDone={(w, text) => {
            setData(w);
            setLoading(false);
            setNotice({ type: 'ok', text });
          }}
        />
      )}
    </section>
  );
}
