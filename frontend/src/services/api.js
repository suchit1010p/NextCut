import axios from 'axios';
const API = import.meta.env.VITE_API_URL || process.env.BACKEND_URL || "http://localhost:8000";

const api = axios.create({
  baseURL: `${API}/api/v1`,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Add a response interceptor for global error handling
api.interceptors.response.use(
  (response) => response.data,
  (error) => {
    if (error.response?.status === 401) {
      // Don't redirect globally. Let components handle auth state.
      console.warn('Unauthorized access');
    }
    console.error('API Error:', error.response?.data?.message || error.message);
    return Promise.reject(error);
  }
);

export default api;
