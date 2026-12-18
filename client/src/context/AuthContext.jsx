import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api, setSessionExpiredHandler, tokens } from '../api';

const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(!!tokens.access);

  // Restore the session on first load.
  useEffect(() => {
    setSessionExpiredHandler(() => setUser(null));
    if (!tokens.access) return;
    api.get('/auth/me')
      .then((r) => setUser(r.user))
      .catch(() => tokens.clear())
      .finally(() => setLoading(false));
  }, []);

  const login = useCallback(async (email, password) => {
    const r = await api.post('/auth/login', { email: email.trim(), password }, { auth: false });
    tokens.set(r);
    setUser(r.user);
    return r.user;
  }, []);

  const register = useCallback(async (payload) => {
    const r = await api.post('/auth/register', payload, { auth: false });
    tokens.set(r);
    setUser(r.user);
    return r.user;
  }, []);

  const logout = useCallback(() => { tokens.clear(); setUser(null); }, []);

  const value = useMemo(
    () => ({ user, loading, login, register, logout, updateUser: setUser }),
    [user, loading, login, register, logout]
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
