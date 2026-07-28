import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { api } from '../lib/api';

const BASE = (import.meta.env.BASE_URL?.replace(/\/$/, '') || '');

interface AuthUser { phone: string; userId: number }
interface AuthCtx {
  user: AuthUser | null;
  loading: boolean;
  subscriptionActive: boolean;
  login: (phone: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthCtx | null>(null);

async function fetchSubscriptionStatus(): Promise<boolean> {
  try {
    const res = await fetch(`${BASE}/api/super/subscription/public-status`, { credentials: 'include' });
    if (!res.ok) return true;
    const d = await res.json();
    return d.active !== false;
  } catch {
    return true;
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [subscriptionActive, setSubscriptionActive] = useState(true);

  useEffect(() => {
    Promise.all([
      api.auth.me().catch(() => null),
      fetchSubscriptionStatus(),
    ]).then(([u, active]) => {
      setUser(u);
      setSubscriptionActive(active);
    }).finally(() => setLoading(false));
  }, []);

  const login = async (phone: string, password: string) => {
    await api.auth.login(phone, password);
    const [u, active] = await Promise.all([api.auth.me(), fetchSubscriptionStatus()]);
    setUser(u);
    setSubscriptionActive(active);
  };

  const logout = async () => {
    await api.auth.logout();
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, loading, subscriptionActive, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthCtx {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be inside AuthProvider');
  return ctx;
}
