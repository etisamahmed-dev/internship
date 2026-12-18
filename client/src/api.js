// Thin fetch wrapper for the Express API: JWT header, automatic token refresh,
// and consistent error messages (server errors look like { success:false, message }).
const API_URL = import.meta.env.VITE_API_URL || ''; // '' = same origin (Vite proxy in dev)
export const SOCKET_URL = API_URL || undefined;

const KEYS = { access: 'dispatch_access', refresh: 'dispatch_refresh' };

export const tokens = {
  get access() { return localStorage.getItem(KEYS.access); },
  get refresh() { return localStorage.getItem(KEYS.refresh); },
  set({ accessToken, refreshToken }) {
    if (accessToken) localStorage.setItem(KEYS.access, accessToken);
    if (refreshToken) localStorage.setItem(KEYS.refresh, refreshToken);
  },
  clear() {
    localStorage.removeItem(KEYS.access);
    localStorage.removeItem(KEYS.refresh);
  }
};

let onSessionExpired = () => {};
export const setSessionExpiredHandler = (fn) => { onSessionExpired = fn; };

export class ApiError extends Error {
  constructor(message, status) { super(message); this.status = status; }
}

let refreshing = null;
function refreshAccessToken() {
  if (!tokens.refresh) return Promise.resolve(false);
  if (!refreshing) {
    refreshing = fetch(`${API_URL}/api/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken: tokens.refresh })
    })
      .then(async (r) => {
        if (!r.ok) return false;
        tokens.set(await r.json());
        return true;
      })
      .catch(() => false)
      .finally(() => { refreshing = null; });
  }
  return refreshing;
}

async function request(path, { method = 'GET', body, auth = true } = {}, retried = false) {
  const headers = {};
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (auth && tokens.access) headers.Authorization = `Bearer ${tokens.access}`;

  let res;
  try {
    res = await fetch(`${API_URL}/api${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined
    });
  } catch {
    throw new ApiError('Cannot reach the server. Is it running?', 0);
  }

  if (res.status === 401 && auth && !retried && (await refreshAccessToken())) {
    return request(path, { method, body, auth }, true);
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 401 && auth) { tokens.clear(); onSessionExpired(); }
    throw new ApiError(data.message || `Request failed (${res.status})`, res.status);
  }
  return data;
}

export const api = {
  get: (path, opts) => request(path, { ...opts }),
  post: (path, body, opts) => request(path, { method: 'POST', body: body ?? {}, ...opts }),
  put: (path, body, opts) => request(path, { method: 'PUT', body: body ?? {}, ...opts }),
  patch: (path, body, opts) => request(path, { method: 'PATCH', body: body ?? {}, ...opts }),
  del: (path, opts) => request(path, { method: 'DELETE', ...opts })
};
