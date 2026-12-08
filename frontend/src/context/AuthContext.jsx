import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AuthContext } from '@/context/authContextValue';
import { useToast } from '@/hooks/useToast';
import { registerUnauthorizedHandler } from '@/services/api';
import * as authService from '@/services/authService';
import {
  clearStoredToken,
  getStoredToken,
  setStoredToken,
} from '@/utils/authSession';

export function AuthProvider({ children }) {
  const { addToast } = useToast();
  const [user, setUser] = useState(null);
  const [isInitializing, setIsInitializing] = useState(() => Boolean(getStoredToken()));
  const unauthorizedNotifiedRef = useRef(false);

  useEffect(() => {
    let cancelled = false;
    const token = getStoredToken();

    if (!token) {
      return undefined;
    }

    authService
      .fetchCurrentUser()
      .then((currentUser) => {
        if (!cancelled) {
          setUser(currentUser);
          unauthorizedNotifiedRef.current = false;
        }
      })
      .catch(() => {
        clearStoredToken();
        if (!cancelled) {
          setUser(null);
        }
      })
      .finally(() => {
        if (!cancelled) {
          setIsInitializing(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    return registerUnauthorizedHandler((apiError) => {
      clearStoredToken();
      setUser(null);

      if (!unauthorizedNotifiedRef.current) {
        unauthorizedNotifiedRef.current = true;
        addToast({
          title: 'Session ended',
          description:
            apiError?.message || 'Your session expired or was revoked. Please sign in again.',
          tone: 'error',
        });
      }
    });
  }, [addToast]);

  const login = useCallback(async (credentials) => {
    const data = await authService.loginUser(credentials);
    setStoredToken(data.token);
    unauthorizedNotifiedRef.current = false;
    setUser(data.user);
    return data.user;
  }, []);

  const register = useCallback(async (payload) => {
    const data = await authService.registerUser(payload);
    setStoredToken(data.token);
    unauthorizedNotifiedRef.current = false;
    setUser(data.user);
    return data.user;
  }, []);

  const logout = useCallback(async () => {
    try {
      if (getStoredToken()) {
        await authService.logoutCurrentSession();
      }
    } catch {
      // Clear local session regardless if server token already expired/revoked
    } finally {
      clearStoredToken();
      setUser(null);
    }
  }, []);

  const logoutAll = useCallback(async () => {
    try {
      if (getStoredToken()) {
        await authService.logoutAllSessions();
      }
    } catch {
      // Clear local session regardless
    } finally {
      clearStoredToken();
      setUser(null);
    }
  }, []);

  const clearSession = useCallback(() => {
    clearStoredToken();
    setUser(null);
  }, []);

  const refreshUser = useCallback(async () => {
    const current = await authService.fetchCurrentUser();
    setUser(current);
    return current;
  }, []);

  const value = useMemo(
    () => ({
      user,
      isAuthenticated: Boolean(user),
      isInitializing,
      login,
      register,
      logout,
      logoutAll,
      clearSession,
      refreshUser,
      setUser,
    }),
    [user, isInitializing, login, register, logout, logoutAll, clearSession, refreshUser],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
