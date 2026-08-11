import api from './api';

export const login = async (email, password) => {
  const response = await api.post('/customers/login', { email, password });
  return response.data;
};

export const register = async (name, email, phone, password) => {
  const response = await api.post('/customers/register', { name, email, phone, password });
  return response.data;
};

export const logout = async () => {
  await api.post('/customers/logout');
};

export const getMe = async () => {
  const response = await api.get('/customers/me');
  return response.data;
};

export const changePassword = async (currentPassword, newPassword) => {
  return api.patch('/customers/me/password', {
    currentPassword,
    newPassword,
  });
};
