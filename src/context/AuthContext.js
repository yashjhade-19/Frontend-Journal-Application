import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { getCurrentUser } from '../services/api';

const AuthContext = createContext(null);
const TOKEN_KEY = 'journalToken';
const USER_KEY = 'journalUser';
const AUTH_EXPIRED_EVENT = 'journal:auth-expired';

// Decode the JWT payload only to read exp. The backend remains responsible
// for verifying the token's signature and deciding whether it is valid.
const getTokenExpiryMs = (token) => {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    const payload = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const paddedPayload = payload.padEnd(payload.length + ((4 - (payload.length % 4)) % 4), '=');
    const claims = JSON.parse(window.atob(paddedPayload));
    return typeof claims.exp === 'number' ? claims.exp * 1000 : null;
  } catch {
    return null;
  }
};

const readStoredUser = () => {
  try {
    const storedUser = localStorage.getItem(USER_KEY);
    return storedUser ? JSON.parse(storedUser) : null;
  } catch {
    localStorage.removeItem(USER_KEY);
    return null;
  }
};

const getInitialToken = () => {
  const storedToken = localStorage.getItem(TOKEN_KEY);
  if (!storedToken) return null;

  const expiryMs = getTokenExpiryMs(storedToken);
  if (expiryMs !== null && expiryMs <= Date.now()) {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    return null;
  }

  return storedToken;
};

export const AuthProvider = ({ children }) => {
  const [token, setToken] = useState(getInitialToken);
  const [user, setUser] = useState(() => readStoredUser());

  const logout = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    setToken(null);
    setUser(null);
  }, []);

  const login = useCallback((newToken, userData) => {
    if (!newToken) {
      logout();
      return;
    }

    const expiryMs = getTokenExpiryMs(newToken);
    if (expiryMs !== null && expiryMs <= Date.now()) {
      logout();
      return;
    }

    localStorage.setItem(TOKEN_KEY, newToken);
    if (userData) {
      localStorage.setItem(USER_KEY, JSON.stringify(userData));
    } else {
      localStorage.removeItem(USER_KEY);
    }
    setToken(newToken);
    setUser(userData || null);
  }, [logout]);

  // Automatically clear local auth state when the JWT's exp time is reached.
  useEffect(() => {
    if (!token) return undefined;

    const expiryMs = getTokenExpiryMs(token);
    if (expiryMs === null) return undefined;

    const remainingMs = expiryMs - Date.now();
    if (remainingMs <= 0) {
      logout();
      return undefined;
    }

    const timerId = window.setTimeout(logout, remainingMs);
    return () => window.clearTimeout(timerId);
  }, [token, logout]);

  // The login providers only return basic identity details. Fetch the
  // authenticated profile so role-gated UI reflects the roles stored in MongoDB.
  useEffect(() => {
    if (!token) return undefined;

    let cancelled = false;
    getCurrentUser()
      .then(profile => {
        if (cancelled) return;
        localStorage.setItem(USER_KEY, JSON.stringify(profile));
        setUser(profile);
      })
      .catch(error => {
        console.error('Failed to load current user profile:', error);
      });

    return () => {
      cancelled = true;
    };
  }, [token]);

  // API interceptor dispatches this event if the backend rejects an expired or
  // otherwise invalid token with 401. AuthProvider clears the UI state here.
  useEffect(() => {
    const handleAuthExpired = () => logout();
    window.addEventListener(AUTH_EXPIRED_EVENT, handleAuthExpired);
    return () => window.removeEventListener(AUTH_EXPIRED_EVENT, handleAuthExpired);
  }, [logout]);

  // Keep auth state in sync if another browser tab logs out or the token changes.
  useEffect(() => {
    const handleStorage = (event) => {
      if (event.key === TOKEN_KEY || event.key === USER_KEY) {
        const nextToken = getInitialToken();
        setToken(nextToken);
        setUser(nextToken ? readStoredUser() : null);
      }
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  const value = useMemo(() => ({
    token,
    user,
    isAuthenticated: Boolean(token),
    login,
    logout,
  }), [token, user, login, logout]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within an AuthProvider');
  return context;
};
