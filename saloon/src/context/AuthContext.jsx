import React, { createContext, useContext, useState, useEffect } from 'react';
import { getOwnerMe, getBarberMe, logoutOwner, logoutBarber } from '../services/authService';

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [role, setRole] = useState(localStorage.getItem('userRole') || null);
  const [loading, setLoading] = useState(true);

  const login = (userData, userRole) => {
    setUser(userData);
    setRole(userRole);
    localStorage.setItem('userRole', userRole);
  };

  const logout = async () => {
    try {
      if (role === 'owner') await logoutOwner();
      else if (role === 'barber') await logoutBarber();
    } catch (error) {
      console.error('Logout error:', error);
    } finally {
      setUser(null);
      setRole(null);
      localStorage.removeItem('userRole');
    }
  };

  const checkAuth = async () => {
    const savedRole = localStorage.getItem('userRole');
    if (!savedRole) {
      setLoading(false);
      return;
    }

    try {
      let data;
      if (savedRole === 'owner') {
        data = await getOwnerMe();
      } else {
        data = await getBarberMe();
      }
      setUser(data.data.user);
      setRole(savedRole);
    } catch (error) {
      console.error('Auth check failed:', error);
      localStorage.removeItem('userRole');
      setRole(null);
      setUser(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    checkAuth();
  }, []);

  return (
    <AuthContext.Provider value={{ user, role, loading, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
