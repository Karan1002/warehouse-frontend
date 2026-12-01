const BASE = 'https://warehouse-backend-hgqo.onrender.com';
const KEY = 'wms_token';

export const getToken = () => localStorage.getItem(KEY);
export const setToken = (t: string | null) =>
  t ? localStorage.setItem(KEY, t) : localStorage.removeItem(KEY);

export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

let onUnauthorized: () => void = () => {};
export const setUnauthorizedHandler = (fn: () => void) => {
  onUnauthorized = fn;
};

// DRF returns {detail: "..."} or {field: ["..."]}; turn either into one readable string.
function flatten(body: unknown): string {
  if (!body || typeof body !== 'object') return 'Request failed.';
  const b = body as Record<string, unknown>;
  if (typeof b.detail === 'string') return b.detail;
  return Object.entries(b)
    .map(([k, v]) => `${k.replace(/_/g, ' ')}: ${Array.isArray(v) ? v.join(' ') : String(v)}`)
    .join('\n');
}

export async function api<T = unknown>(path: string, method = 'GET', body?: unknown): Promise<T> {
  const token = getToken();
  let res: Response;
  try {
    res = await fetch(BASE + path, {
      method,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Token ${token}` } : {}),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError(0, 'Cannot reach the server. Check your connection and try again.');
  }
  if (res.status === 204) return undefined as T;
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    if (res.status === 401 && path !== '/api/auth/login/') onUnauthorized();
    throw new ApiError(res.status, flatten(data));
  }
  return data as T;
}
