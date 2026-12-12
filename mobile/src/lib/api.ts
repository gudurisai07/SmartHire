import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

export type UserRole = 'CANDIDATE' | 'RECRUITER' | 'ADMIN';

export type AuthSession = {
  token: string;
  refreshToken?: string;
  userId: number;
  name: string;
  email: string;
  role: UserRole;
};

const TOKEN_KEY = 'smarthire_access_token';
const REFRESH_TOKEN_KEY = 'smarthire_refresh_token';
const USER_KEY = 'smarthire_user';
const isNative = Platform.OS !== 'web';
const mobileClientHeader = 'X-SmartHire-Client';
export const API_URL = (process.env.EXPO_PUBLIC_API_URL || 'https://smarthire-yldp.onrender.com')
  .replace(/\/+$/, '');

let accessToken: string | null = null;
let refreshToken: string | null = null;
let refreshInFlight: Promise<string> | null = null;
let authExpiredHandler: (() => void) | null = null;

export async function restoreSession(): Promise<AuthSession | null> {
  const [token, storedRefreshToken, userJson] = await Promise.all([
    SecureStore.getItemAsync(TOKEN_KEY),
    SecureStore.getItemAsync(REFRESH_TOKEN_KEY),
    SecureStore.getItemAsync(USER_KEY),
  ]);
  if (!token || !userJson) return null;
  try {
    const user = JSON.parse(userJson) as Omit<AuthSession, 'token'>;
    if (!user.userId || !user.email || !user.role) return null;
    accessToken = token;
    refreshToken = storedRefreshToken;
    return { ...user, token };
  } catch {
    return null;
  }
}

export async function persistSession(session: AuthSession): Promise<void> {
  accessToken = session.token;
  const { token, refreshToken: nextRefreshToken, ...user } = session;
  if (nextRefreshToken) refreshToken = nextRefreshToken;
  await Promise.all([
    SecureStore.setItemAsync(TOKEN_KEY, token),
    SecureStore.setItemAsync(USER_KEY, JSON.stringify(user)),
    nextRefreshToken
      ? SecureStore.setItemAsync(REFRESH_TOKEN_KEY, nextRefreshToken)
      : Promise.resolve(),
  ]);
}

export async function clearSession(): Promise<void> {
  accessToken = null;
  refreshToken = null;
  await Promise.all([
    SecureStore.deleteItemAsync(TOKEN_KEY),
    SecureStore.deleteItemAsync(REFRESH_TOKEN_KEY),
    SecureStore.deleteItemAsync(USER_KEY),
  ]);
}

export function setAuthExpiredHandler(handler: (() => void) | null): void {
  authExpiredHandler = handler;
}

export function getAccessToken(): string | null {
  return accessToken;
}

export function getRefreshToken(): string | null {
  return refreshToken;
}

export async function responseErrorMessage(response: Response): Promise<string> {
  let message = `Request failed (${response.status})`;
  try {
    const body = await response.json() as { error?: string; message?: string; detail?: string };
    message = body.error || body.message || body.detail || message;
  } catch {
    // Keep the HTTP status when the server does not return JSON.
  }
  return message;
}

async function refreshAccessToken(): Promise<string> {
  if (!refreshInFlight) {
    refreshInFlight = (async () => {
      const headers = new Headers({ 'Content-Type': 'application/json' });
      if (isNative) headers.set(mobileClientHeader, 'mobile');
      const response = await fetch(`${API_URL}/api/auth/refresh`, {
        method: 'POST',
        headers,
        body: JSON.stringify(isNative ? { refreshToken } : {}),
        credentials: 'include',
      });
      if (!response.ok) {
        const message = await responseErrorMessage(response);
        if (response.status === 401 || response.status === 403) {
          await clearSession();
          authExpiredHandler?.();
        }
        throw new Error(message);
      }
      const session = await response.json() as AuthSession;
      if (!session.token) throw new Error('The server did not return a refreshed access token.');
      await persistSession(session);
      return session.token;
    })().finally(() => {
      refreshInFlight = null;
    });
  }
  return refreshInFlight;
}

function isAuthRequest(path: string): boolean {
  return path.startsWith('/api/auth/') || path === '/api/account/password';
}

export async function apiFetch(path: string, options: RequestInit = {}): Promise<Response> {
  const isFormData = typeof FormData !== 'undefined' && options.body instanceof FormData;
  const baseHeaders = new Headers(options.headers);
  if (isNative && path.startsWith('/api/auth/')) {
    baseHeaders.set(mobileClientHeader, 'mobile');
  }
  if (!isFormData && options.body != null && !baseHeaders.has('Content-Type')) {
    baseHeaders.set('Content-Type', 'application/json');
  }

  const send = (token: string | null) => {
    const headers = new Headers(baseHeaders);
    if (token) headers.set('Authorization', `Bearer ${token}`);
    else headers.delete('Authorization');
    return fetch(`${API_URL}${path}`, {
      ...options,
      headers,
      credentials: 'include',
    });
  };

  let response = await send(accessToken);
  if (response.status !== 401 || !accessToken || isAuthRequest(path)) return response;

  try {
    const token = await refreshAccessToken();
    response = await send(token);
  } catch (error) {
    throw error instanceof Error ? error : new Error('Your session expired. Please sign in again.');
  }
  if (response.status === 401) {
    await clearSession();
    authExpiredHandler?.();
  }
  return response;
}

export async function apiJson<T>(path: string, options: RequestInit = {}): Promise<T> {
  const response = await apiFetch(path, options);
  if (!response.ok) throw new Error(await responseErrorMessage(response));
  if (response.status === 204) return null as T;
  return response.json() as Promise<T>;
}
