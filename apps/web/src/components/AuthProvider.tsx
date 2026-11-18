'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  useSyncExternalStore,
} from 'react';
import { useQueryClient } from '@tanstack/react-query';
import apiClient, { type ActiveSandboxRef, type AuthUserDto } from '../lib/api-client';

interface AuthContextValue {
  user: AuthUserDto | null;
  isLoading: boolean;
  isAdmin: boolean;
  setAuthSession: (token: string, user: AuthUserDto) => void;
  logout: () => void;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue>({
  user: null,
  isLoading: true,
  isAdmin: false,
  setAuthSession: () => {},
  logout: () => {},
  refreshUser: async () => {},
});

const AUTH_TOKEN_KEY = 'sg_auth_token';
const ACTIVE_SANDBOX_STORAGE_KEY = 'sg_active_sandbox';

function subscribeSandboxStorage(cb: () => void) {
  window.addEventListener('storage', cb);
  return () => window.removeEventListener('storage', cb);
}

export function useActiveSandboxRef(): ActiveSandboxRef | null {
  const raw = useSyncExternalStore(
    subscribeSandboxStorage,
    () => localStorage.getItem(ACTIVE_SANDBOX_STORAGE_KEY),
    () => null
  );
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as ActiveSandboxRef;
    return parsed.previewSlug && parsed.token ? parsed : null;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const queryClient = useQueryClient();
  const [user, setUser] = useState<AuthUserDto | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const loadSession = useCallback(async () => {
    if (typeof window === 'undefined') return;
    const token = localStorage.getItem(AUTH_TOKEN_KEY);
    if (!token) {
      setUser(null);
      setIsLoading(false);
      return;
    }

    try {
      const { data } = await apiClient.get<{ user: AuthUserDto }>('/auth/me');
      setUser(data.user);
    } catch {
      localStorage.removeItem(AUTH_TOKEN_KEY);
      setUser(null);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    const token = typeof window !== 'undefined' ? localStorage.getItem(AUTH_TOKEN_KEY) : null;

    const timer = window.setTimeout(() => {
      if (!active) return;
      if (!token) {
        setUser(null);
        setIsLoading(false);
        return;
      }
      void loadSession();
    }, 0);

    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [loadSession]);

  const setAuthSession = useCallback(
    (token: string, nextUser: AuthUserDto) => {
      localStorage.setItem(AUTH_TOKEN_KEY, token);
      setUser(nextUser);
      setIsLoading(false);
      void queryClient.invalidateQueries();
    },
    [queryClient]
  );

  const logout = useCallback(() => {
    localStorage.removeItem(AUTH_TOKEN_KEY);
    setUser(null);
    queryClient.clear();
  }, [queryClient]);

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        isAdmin: Boolean(user?.isAdmin),
        setAuthSession,
        logout,
        refreshUser: loadSession,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
