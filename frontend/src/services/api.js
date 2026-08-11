import axios from 'axios';
const API = import.meta.env.VITE_API_URL || "http://localhost:8000";

const ACCESS_TOKEN_KEY = 'nextcutCustomerAccessToken';
const REFRESH_TOKEN_KEY = 'nextcutCustomerRefreshToken';

export const setAuthTokens = ({ accessToken, refreshToken } = {}) => {
  if (accessToken) {
    localStorage.setItem(ACCESS_TOKEN_KEY, accessToken);
  }

  if (refreshToken) {
    localStorage.setItem(REFRESH_TOKEN_KEY, refreshToken);
  }
};

export const clearAuthTokens = () => {
  localStorage.removeItem(ACCESS_TOKEN_KEY);
  localStorage.removeItem(REFRESH_TOKEN_KEY);
};

const getAccessToken = () => localStorage.getItem(ACCESS_TOKEN_KEY);
const getRefreshToken = () => localStorage.getItem(REFRESH_TOKEN_KEY);


const api = axios.create({
  baseURL: `${API}/api/v1`,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

let refreshRequest = null;

const notifyUnauthorized = () => {
  window.dispatchEvent(new Event('nextcut:unauthorized'));
};

api.interceptors.request.use((config) => {
  const accessToken = getAccessToken();

  if (accessToken && !config.headers?.Authorization) {
    config.headers.Authorization = `Bearer ${accessToken}`;
  }

  return config;
});

// Add a response interceptor for global error handling
api.interceptors.response.use(
  (response) => response.data,
  async (error) => {
    const originalRequest = error.config;
    const requestUrl = originalRequest?.url || '';
    const isLoginRequest = requestUrl.includes('/customers/login');
    const isRegisterRequest = requestUrl.includes('/customers/register');
    const isRefreshRequest = requestUrl.includes('/customers/refresh-token');
    const isCurrentUserRequest = requestUrl.includes('/customers/me');
    const refreshToken = getRefreshToken();

    if (
      error.response?.status === 401 &&
      originalRequest &&
      !originalRequest._retry &&
      !isLoginRequest &&
      !isRegisterRequest &&
      !isRefreshRequest &&
      refreshToken
    ) {
      originalRequest._retry = true;

      try {
        refreshRequest = refreshRequest || api.post('/customers/refresh-token', { refreshToken });
        const refreshResponse = await refreshRequest;
        setAuthTokens(refreshResponse.data);
        refreshRequest = null;
        return api(originalRequest);
      } catch (refreshError) {
        refreshRequest = null;
        clearAuthTokens();
        notifyUnauthorized();
        return Promise.reject(refreshError);
      }
    }

    if (error.response?.status === 401 && !isCurrentUserRequest) {
      clearAuthTokens();
      notifyUnauthorized();
      console.warn('Unauthorized access');
    }

    console.error('API Error:', error.response?.data?.message || error.message);
    return Promise.reject(error);
  }
);

export default api;
