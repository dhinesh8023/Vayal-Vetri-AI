import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { apiClient } from '../services/apiClient';

const AuthContext = createContext(null);

export function getDashboardPath(role) {
  if (role === 'buyer') return '/buyer';
  if (role === 'admin') return '/admin';
  return '/farmer';
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(() => localStorage.getItem('vv_token'));
  const [loading, setLoading] = useState(Boolean(localStorage.getItem('vv_token')));

  const clearSession = useCallback(() => {
    localStorage.removeItem('vv_token');
    setToken(null);
    setUser(null);
  }, []);

  useEffect(() => {
    const onUnauthorized = () => clearSession();
    window.addEventListener('vayalvetri:unauthorized', onUnauthorized);
    return () => window.removeEventListener('vayalvetri:unauthorized', onUnauthorized);
  }, [clearSession]);

  useEffect(() => {
    if (!token) {
      setLoading(false);
      return;
    }

    apiClient
      .get('/auth/me', { token })
      .then((data) => setUser(data.user))
      .catch(() => clearSession())
      .finally(() => setLoading(false));
  }, [token, clearSession]);

  async function login(identifier, password) {
    const data = await apiClient.post(
      '/auth/login',
      { identifier, password },
      { skipAuth: true }
    );
    localStorage.setItem('vv_token', data.token);
    setToken(data.token);
    setUser(data.user);
    return data;
  }

  async function register(payload) {
    const data = await apiClient.post('/auth/register', payload, { skipAuth: true });
    localStorage.setItem('vv_token', data.token);
    setToken(data.token);
    setUser(data.user);
    return data;
  }

  async function logout() {
    try {
      await apiClient.post('/auth/logout', {}, { token });
    } catch {
      // Ignore network errors on logout
    }
    clearSession();
  }

  return (
    <AuthContext.Provider value={{ user, token, loading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}
