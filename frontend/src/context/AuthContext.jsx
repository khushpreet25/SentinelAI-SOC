import { createContext, useContext, useEffect, useState } from 'react';
import { api, getToken, setUnauthorizedHandler } from '../services/api.js';

const Ctx = createContext(null);
export const useAuth = () => useContext(Ctx);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null); const [ready, setReady] = useState(false);
  const logout = () => { localStorage.removeItem('sentinel_token'); setUser(null); };
  useEffect(() => {
    setUnauthorizedHandler(logout);
    if (!getToken()) { setReady(true); return; }
    api.get('/auth/me').then((d) => setUser(d.user)).catch(() => logout()).finally(() => setReady(true));
  }, []);
  async function login(email, password) { const d = await api.post('/auth/login', { email, password }); localStorage.setItem('sentinel_token', d.token); setUser(d.user); }
  return <Ctx.Provider value={{ user, ready, login, logout, isAdmin: user?.role === 'admin' }}>{children}</Ctx.Provider>;
}
