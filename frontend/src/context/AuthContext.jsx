import React, { createContext, useCallback, useContext, useRef, useState, useEffect } from 'react';
import { getMe, login as loginApi, register as registerApi, logout as logoutApi } from '../services/authService';
import { clearAuthTokens, setAuthTokens } from '../services/api';

const AuthContext = createContext();

const getUserFromResponse = (response) => response?.user || response?.data?.user || null;

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const authRequestId = useRef(0);

  const clearAuth = useCallback(() => {
    authRequestId.current += 1;
    clearAuthTokens();
    setUser(null);
    setLoading(false);
  }, []);

  const checkAuth = useCallback(async () => {
    const requestId = authRequestId.current + 1;
    authRequestId.current = requestId;
    setLoading(true);

    try {
      const userData = await getMe();
      if (requestId === authRequestId.current) {
        setUser(getUserFromResponse(userData));
      }
    } catch {
      if (requestId === authRequestId.current) {
        clearAuthTokens();
        setUser(null);
      }
    } finally {
      if (requestId === authRequestId.current) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    checkAuth();
  }, [checkAuth]);

  useEffect(() => {
    window.addEventListener('nextcut:unauthorized', clearAuth);
    return () => window.removeEventListener('nextcut:unauthorized', clearAuth);
  }, [clearAuth]);

  const login = async (email, password) => {
    const requestId = authRequestId.current + 1;
    authRequestId.current = requestId;
    const response = await loginApi(email, password);
    if (requestId === authRequestId.current) {
      setAuthTokens(response);
      setUser(getUserFromResponse(response));
      setLoading(false);
    }
    return response;
  };

  const register = async (name, email, phone, password) => {
    const requestId = authRequestId.current + 1;
    authRequestId.current = requestId;
    const response = await registerApi(name, email, phone, password);
    if (requestId === authRequestId.current) {
      setAuthTokens(response);
      setUser(getUserFromResponse(response));
      setLoading(false);
    }
    return response;
  };

  const logout = async () => {
    authRequestId.current += 1;
    await logoutApi();
    clearAuthTokens();
    setUser(null);
    setLoading(false);
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout, checkAuth, clearAuth }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
