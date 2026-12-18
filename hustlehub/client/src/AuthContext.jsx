import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api, setToken, setUnauthorizedHandler } from './api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);

  const logout = useCallback(() => {
    setToken(null);
    setUser(null);
  }, []);

  // if the API ever rejects the token, the app falls back to the login screen
  useEffect(() => {
    setUnauthorizedHandler(logout);
  }, [logout]);

  async function login(email, password) {
    const { token } = await api('/auth/login', { method: 'POST', body: { email, password } });
    setToken(token);
    try {
      // the role comes from the server, which has verified the JWT
      // the API enforces access on every request.
      const { user: me } = await api('/auth/me');
      setUser(me);
    } catch (err) {
      setToken(null);
      throw err;
    }
  }

  async function register(email, password, role) {
    await api('/auth/register', { method: 'POST', body: { email, password, role } });
    await login(email, password);
  }

  return <AuthContext.Provider value={{ user, login, register, logout }}>{children}</AuthContext.Provider>;
}

// the hook is colocated with its provider so consumers share one context
// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  return useContext(AuthContext);
}