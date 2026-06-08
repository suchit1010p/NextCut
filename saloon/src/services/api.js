import axios from 'axios';

const API = import.meta.env.VITE_API_URL || 'http://localhost:8000';

const api = axios.create({
  baseURL: `${API}/api/v1`,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.response.use(
  (response) => response.data,
  (error) => {
    if (error.response?.status === 401 && window.location.pathname !== '/login') {
      localStorage.removeItem('userRole');
      window.location.href = '/login';
    }
    const message = error.response?.data?.message || error.message;
    console.error('API Error:', message);
    return Promise.reject(message);
  }
);

export default api;
