import { api } from '../api';
import { usePolling } from '../hooks';
import type { Shuttle } from '../types';

export default function ShuttlePage() {
  const { data, error } = usePolling(() => api<Shuttle>('/api/shuttle/'), 5000);
  return (
    <section>
      <h1>Shuttle status</h1>
      {error && <p className="msg error" role="alert">{error}</p>}
      {data && (
        <dl className="card facts" data-testid="shuttle-card">
          <dt>Identifier</dt><dd>{data.identifier}</dd>
          <dt>Status</dt><dd style={{ textTransform: 'capitalize' }}>{data.status}</dd>
          <dt>Battery</dt>
          <dd>
            <div className="bar" role="progressbar" aria-valuenow={data.battery} aria-valuemin={0} aria-valuemax={100}>
              <span style={{ width: `${data.battery}%` }} />
            </div>
            {data.battery}%
          </dd>
        </dl>
      )}
    </section>
  );
}
