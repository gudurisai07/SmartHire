import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { PropsWithChildren } from 'react';
import { Alert } from 'react-native';
import {
  apiJson,
  clearSession,
  getRefreshToken,
  persistSession,
  restoreSession,
  setAuthExpiredHandler,
} from '@/lib/api';
import type { AuthSession, UserRole } from '@/lib/api';

type RegisterPayload = {
  name: string;
  email: string;
  password: string;
  role: Exclude<UserRole, 'ADMIN'>;
  companyName?: string;
};

type AuthContextValue = {
  session: AuthSession | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (payload: RegisterPayload) => Promise<void>;
  logout: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: PropsWithChildren) {
  const [session, setSession] = useState<AuthSession | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setAuthExpiredHandler(() => {
      if (active) setSession(null);
    });
    restoreSession()
      .then((savedSession) => {
        if (active) setSession(savedSession);
      })
      .catch(() => {
        if (active) setSession(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
      setAuthExpiredHandler(null);
    };
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const authenticated = await apiJson<AuthSession>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email: email.trim(), password }),
    });
    await persistSession(authenticated);
    setSession(authenticated);
  }, []);

  const register = useCallback(async (payload: RegisterPayload) => {
    const authenticated = await apiJson<AuthSession>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({
        ...payload,
        name: payload.name.trim(),
        email: payload.email.trim(),
        companyName: payload.companyName?.trim(),
      }),
    });
    await persistSession(authenticated);
    setSession(authenticated);
  }, []);

  const logout = useCallback(async () => {
    let remoteError: unknown = null;
    try {
      await apiJson<void>('/api/auth/logout', {
        method: 'POST',
        body: JSON.stringify({ refreshToken: getRefreshToken() }),
      });
    } catch (error) {
      remoteError = error;
    } finally {
      await clearSession();
      setSession(null);
    }
    if (remoteError) {
      const message = remoteError instanceof Error ? remoteError.message : 'The server could not confirm sign-out.';
      Alert.alert('Signed out on this device', `The local session was cleared, but the server could not confirm sign-out. ${message}`);
    }
  }, []);

  const value = useMemo(() => ({ session, loading, login, register, logout }), [
    session, loading, login, register, logout,
  ]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used inside AuthProvider');
  return context;
}
