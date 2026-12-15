import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { apiRequest } from '../api/client';

const AuthContext = createContext(null);
const IDLE_TIMEOUT_MS = 5 * 60 * 1000; // 5 minutos (RNF-06)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [needsSetup, setNeedsSetup] = useState(false);
  const idleTimerRef = useRef(null);

  const checkSession = useCallback(async () => {
    try {
      const setup = await apiRequest('/auth/setup-status');
      setNeedsSetup(Boolean(setup.requiere_asistente_inicial));

      const token = localStorage.getItem('z3dgina_token');
      if (token && !setup.requiere_asistente_inicial) {
        const me = await apiRequest('/auth/me');
        setUser(me.usuario);
      }
    } catch {
      localStorage.removeItem('z3dgina_token');
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    checkSession();
  }, [checkSession]);

  const logout = useCallback(async () => {
    try {
      await apiRequest('/auth/logout', { method: 'POST' });
    } catch {
      // ignore
    } finally {
      localStorage.removeItem('z3dgina_token');
      setUser(null);
    }
  }, []);

  // Cierre automático tras 5 minutos de inactividad en caja (RNF-06)
  useEffect(() => {
    if (!user) return;
    const resetTimer = () => {
      if (idleTimerRef.current) clearTimeout(idleTimerRef.current);
      idleTimerRef.current = setTimeout(() => {
        logout();
      }, IDLE_TIMEOUT_MS);
    };
    const events = ['mousemove', 'keydown', 'click', 'touchstart'];
    events.forEach((ev) => window.addEventListener(ev, resetTimer));
    resetTimer();
    return () => {
      if (idleTimerRef.current) clearTimeout(idleTimerRef.current);
      events.forEach((ev) => window.removeEventListener(ev, resetTimer));
    };
  }, [user, logout]);

  const setAuthenticated = (token, usuario) => {
    localStorage.setItem('z3dgina_token', token);
    setUser(usuario);
    setNeedsSetup(false);
  };

  return (
    <AuthContext.Provider
      value={{ user, loading, needsSetup, setAuthenticated, logout, refreshAuth: checkSession }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
