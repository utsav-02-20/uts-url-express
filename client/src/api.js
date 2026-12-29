const API_BASE = (import.meta.env.VITE_API_URL ?? '').trim().replace(/\/+$/, '');
const CREDENTIALS_MODE = API_BASE ? 'include' : 'same-origin';

let accessToken = null;
let pendingRefresh = null;
let onUnauthorized = null;

function buildUrl(path) {
  return API_BASE ? `${API_BASE}${path}` : path;
}

export class ApiError extends Error {
  constructor(status, code, message) {
    super(message || code || `Request failed with status ${status}`);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
  }
}

export function setAccessToken(token) {
  accessToken = token ?? null;
}

export function getAccessToken() {
  return accessToken;
}

export function setUnauthorizedHandler(handler) {
  onUnauthorized = handler;
}

async function parseError(res) {
  try {
    const data = await res.json();
    if (data?.error) {
      return new ApiError(res.status, data.error.code, data.error.message);
    }
  } catch {
    // Non-JSON error response
  }
  return new ApiError(res.status, 'REQUEST_FAILED', `Request failed (${res.status})`);
}

async function doRefresh() {
  const res = await fetch(buildUrl('/auth/refresh'), {
    method: 'POST',
    credentials: CREDENTIALS_MODE,
  });

  if (!res.ok) {
    accessToken = null;
    throw await parseError(res);
  }

  const data = await res.json();
  accessToken = data.accessToken ?? null;
  if (!accessToken) {
    throw new ApiError(401, 'UNAUTHORIZED', 'Missing access token in refresh response');
  }
  return accessToken;
}

export const refreshOnce = () =>
  (pendingRefresh ??= doRefresh().finally(() => {
    pendingRefresh = null;
  }));

export async function apiFetch(path, options = {}, canRetry = true) {
  const headers = new Headers(options.headers);
  if (options.body !== undefined && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  if (accessToken && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${accessToken}`);
  }

  const res = await fetch(buildUrl(path), {
    ...options,
    headers,
    credentials: CREDENTIALS_MODE,
  });

  if (res.status === 401 && canRetry && !path.startsWith('/auth/')) {
    try {
      const freshToken = await refreshOnce();
      const retryHeaders = new Headers(options.headers);
      if (options.body !== undefined && !retryHeaders.has('Content-Type')) {
        retryHeaders.set('Content-Type', 'application/json');
      }
      retryHeaders.set('Authorization', `Bearer ${freshToken}`);
      return apiFetch(path, { ...options, headers: retryHeaders }, false);
    } catch (err) {
      accessToken = null;
      onUnauthorized?.();
      throw err;
    }
  }

  if (!res.ok) {
    throw await parseError(res);
  }

  if (res.status === 204) {
    return null;
  }

  return res.json();
}

export async function registerUser(email, password) {
  return apiFetch('/auth/register', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
}

export async function loginUser(email, password) {
  const data = await apiFetch('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
  setAccessToken(data.accessToken);
  return data;
}

export async function logoutUser() {
  try {
    await apiFetch('/auth/logout', { method: 'POST' }, false);
  } finally {
    setAccessToken(null);
  }
}

export async function createShortUrl(longUrl, expiresAt) {
  const payload = { longUrl };
  if (expiresAt) {
    payload.expiresAt = new Date(expiresAt).toISOString();
  }
  return apiFetch('/api/urls', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function listShortUrls(page = 1) {
  return apiFetch(`/api/urls?page=${encodeURIComponent(page)}`);
}

export async function deleteShortUrl(id) {
  return apiFetch(`/api/urls/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}
