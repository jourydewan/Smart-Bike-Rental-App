// PLACEHOLDER (owned by Division 1 — Auth).
// Minimal fetch wrapper so Division 2 pages work now. Division 1 replaces the internals
// (token storage via AuthContext, 401 handling, etc.) but should keep the same export:
//   apiGet(path, { signal }) -> parsed JSON, or throws ApiError { status, message }

const BASE_URL = import.meta.env.VITE_API_URL || '/api/v1';

export class ApiError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status; // 0 = network/offline
  }
}

export async function apiGet(path, { signal } = {}) {
  const token = localStorage.getItem('token');
  let res;
  try {
    res = await fetch(`${BASE_URL}${path}`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      signal,
    });
  } catch (err) {
    if (err.name === 'AbortError') throw err;
    throw new ApiError(0, 'You appear to be offline. Check your connection and try again.');
  }

  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    // Backend sends either { message } (validation) or { error } (auth / errorHandler)
    const message = body.message || body.error || `Request failed (${res.status})`;
    if (res.status === 401) {
      localStorage.removeItem('token');
      window.location.assign('/login');
    }
    throw new ApiError(res.status, message);
  }
  return body;
}
