import api from './api';

export const login = async (email, password) => {
  try {
    const response = await api.post('/customers/login', { email, password });
    return response.data;
  } catch (error) {
    throw error;
  }
};

export const register = async (name, email, phone, password) => {
  try {
    const response = await api.post('/customers/register', { name, email, phone, password });
    return response.data;
  } catch (error) {
    throw error;
  }
};

export const logout = async () => {
  try {
    await api.post('/customers/logout');
  } catch (error) {
    throw error;
  }
};

export const getMe = async () => {
  try {
    const response = await api.get('/customers/me');
    return response.data;
  } catch (error) {
    throw error;
  }
};
