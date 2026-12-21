// A few hosting dashboards escape `:` as `\:` when values are copied from
// shell examples. Browsers treat that as a malformed fetch URL, so normalize
// the configured base once and share it with callers that perform file calls.
const defaultApiHost = typeof window === 'undefined' ? 'localhost' : window.location.hostname;
const isVercelApp = typeof window !== 'undefined' && window.location.hostname.endsWith('.vercel.app');
const defaultApiUrl = isVercelApp ? 'https://smarthire-yldp.onrender.com' : `http://${defaultApiHost}:8081`;
export const API_URL = (import.meta.env.VITE_API_URL || defaultApiUrl)
  .replaceAll('\\', '')
  .replace(/\/$/, '');

function apiRequestUrl(path) {
  // The refresh token is an HttpOnly cookie. Route only authentication calls
  // through Vercel so that cookie remains first-party to the frontend. All
  // other requests can go straight to Render with the access token, avoiding
  // an extra proxy hop (and Vercel request limits for uploads/media).
  const usesSameOriginProxy = import.meta.env.DEV
    || (isVercelApp && (path.startsWith('/api/auth/') || path === '/api/account/password' || path === '/api/health'));
  return `${usesSameOriginProxy ? '' : API_URL}${path}`;
}

let refreshInFlight = null;

function clearClientSession() {
  localStorage.removeItem('smarthire_token');
  localStorage.removeItem('smarthire_user');
}

function goToLogin() {
  clearClientSession();
  if (window.location.pathname !== '/login') {
    window.location.assign('/login?reason=session-expired');
  }
}

async function fetchWithNetworkRetry(path, options, token) {
  const headers = new Headers(options.headers || {});
  if (token) headers.set('Authorization', `Bearer ${token}`);
  if (!(options.body instanceof FormData) && options.body != null && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  const request = { ...options, headers, credentials: 'include' };
  try {
    return await fetch(apiRequestUrl(path), request);
  } catch (error) {
    const method = (options.method || 'GET').toUpperCase();
    if (error instanceof TypeError && (method === 'GET' || method === 'HEAD')) {
      await new Promise((resolve) => window.setTimeout(resolve, 1200));
      try {
        return await fetch(apiRequestUrl(path), request);
      } catch (retryError) {
        error = retryError;
      }
    }
    if (error?.name === 'AbortError') {
      throw new Error(`The request timed out while waiting for the backend at ${API_URL}. Render may be waking the server after inactivity; wait a minute and try again. If it keeps happening, check the backend logs and database connection.`);
    }
    if (error instanceof TypeError) {
      if (import.meta.env.DEV || isVercelApp) {
        const proxyName = isVercelApp ? 'Vercel API rewrite' : 'Vite development proxy';
        throw new Error(`Cannot reach the backend through the ${proxyName}. Check the backend service and proxy configuration.`);
      }
      throw new Error(`Cannot reach the backend at ${API_URL} from ${window.location.origin}. Check that it is running and this exact origin is allowed in CORS_ALLOWED_ORIGINS.`);
    }
    throw error;
  }
}

async function refreshAccessToken() {
  if (!refreshInFlight) {
    const refreshRequest = (async () => {
      const response = await fetch(apiRequestUrl('/api/auth/refresh'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: '{}',
        credentials: 'include'
      });
      if (!response.ok) {
        let message = `Session refresh failed (${response.status}).`;
        try {
          const body = await response.json();
          message = body.error || body.message || body.detail || message;
        } catch {}
        const error = new Error(message);
        error.status = response.status;
        throw error;
      }
      const data = await response.json();
      if (!data.token) throw new Error('The server did not return a refreshed access token.');
      localStorage.setItem('smarthire_token', data.token);
      localStorage.setItem('smarthire_user', JSON.stringify(data));
      return data.token;
    })();
    refreshInFlight = refreshRequest.finally(() => { refreshInFlight = null; });
  }
  return refreshInFlight;
}

export async function authorizedFetch(path, options = {}) {
  let token = localStorage.getItem('smarthire_token');
  let response = await fetchWithNetworkRetry(path, options, token);
  const isAuthEndpoint = path.startsWith('/api/auth/');

  if (response.status === 401 && token && !isAuthEndpoint) {
    try {
      const currentToken = localStorage.getItem('smarthire_token');
      token = currentToken && currentToken !== token
        ? currentToken
        : await refreshAccessToken();
    } catch (error) {
      const currentToken = localStorage.getItem('smarthire_token');
      if (currentToken && currentToken !== token) {
        token = currentToken;
      } else if (error.status === 401 || error.status === 403) {
        goToLogin();
        const sessionError = new Error('Your session expired. Please sign in again.');
        sessionError.status = 401;
        throw sessionError;
      } else {
        throw error;
      }
    }
    response = await fetchWithNetworkRetry(path, options, token);
    if (response.status === 401) {
      goToLogin();
      const sessionError = new Error('Your session expired. Please sign in again.');
      sessionError.status = 401;
      throw sessionError;
    }
  }

  if (response.status === 401 && token && isAuthEndpoint && path !== '/api/auth/logout') {
    clearClientSession();
  }
  return response;
}

export async function api(path, options = {}) {
  const headers = new Headers(options.headers || {});
  if (!(options.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  const response = await authorizedFetch(path, { ...options, headers });
  if (!response.ok) {
    let message = `Request failed (${response.status} ${response.statusText})`;
    try {
      const body = await response.json();
      message = body.error || body.message || body.detail || message;
    } catch {}
    throw new Error(message);
  }
  if (response.status === 204) return null;
  return response.json();
}

export async function endSession() {
  try {
    await api('/api/auth/logout', { method: 'POST' });
  } catch (error) {
    clearClientSession();
    window.alert(`Signed out on this device, but the server could not revoke the refresh session: ${error.message}`);
    window.location.assign('/');
    return;
  }
  localStorage.clear();
  window.location.assign('/');
}
