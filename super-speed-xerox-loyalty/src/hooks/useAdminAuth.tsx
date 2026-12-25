import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { isBackendConfigured, loyaltyApi } from '../services/api';
import type { AdminProfile } from '../types/loyalty';

const SESSION_KEY = 'ssx_loyalty_admin_token';

interface AdminAuthContextValue {
  token: string | null;
  admin: AdminProfile | null;
  checking: boolean;
  isAuthenticated: boolean;
  login: (username: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  clearInvalidSession: () => void;
}

const AdminAuthContext = createContext<AdminAuthContextValue | null>(null);

export function AdminAuthProvider({ children }: { children: ReactNode }) {
  const [token, setToken] = useState<string | null>(() => {
    try {
      return sessionStorage.getItem(SESSION_KEY);
    } catch {
      return null;
    }
  });
  const [admin, setAdmin] = useState<AdminProfile | null>(null);
  const [checking, setChecking] = useState<boolean>(Boolean(token && isBackendConfigured()));

  const clearInvalidSession = useCallback(() => {
    setToken(null);
    setAdmin(null);
    try {
      sessionStorage.removeItem(SESSION_KEY);
    } catch {
      // ignore storage errors
    }
  }, []);

  useEffect(() => {
    if (!token || !isBackendConfigured()) {
      setChecking(false);
      if (!isBackendConfigured()) {
        setAdmin(null);
      }
      return;
    }

    let cancelled = false;
    setChecking(true);
    loyaltyApi
      .verifyAdminSession(token)
      .then((res) => {
        if (!cancelled) {
          setAdmin(res.admin);
        }
      })
      .catch(() => {
        if (!cancelled) {
          clearInvalidSession();
        }
      })
      .finally(() => {
        if (!cancelled) setChecking(false);
      });

    return () => {
      cancelled = true;
    };
  }, [token, clearInvalidSession]);

  const login = useCallback(async (username: string, password: string) => {
    const res = await loyaltyApi.adminLogin(username, password);
    try {
      sessionStorage.setItem(SESSION_KEY, res.token);
    } catch {
      // ignore
    }
    setToken(res.token);
    setAdmin(res.admin);
  }, []);

  const logout = useCallback(async () => {
    const currentToken = token;
    clearInvalidSession();
    if (currentToken && isBackendConfigured()) {
      try {
        await loyaltyApi.adminLogout(currentToken);
      } catch {
        // already cleared locally
      }
    }
  }, [token, clearInvalidSession]);

  return (
    <AdminAuthContext.Provider
      value={{
        token,
        admin,
        checking,
        isAuthenticated: Boolean(token && admin),
        login,
        logout,
        clearInvalidSession,
      }}
    >
      {children}
    </AdminAuthContext.Provider>
  );
}

export function useAdminAuth(): AdminAuthContextValue {
  const ctx = useContext(AdminAuthContext);
  if (!ctx) {
    throw new Error('useAdminAuth must be used inside AdminAuthProvider');
  }
  return ctx;
}
