import axios from "axios";
import { clearSession, loadSession, saveSession } from "./authStorage";

let session = loadSession();

const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || "/api/v1",
  withCredentials: true,
});

export function getSession() {
  return session;
}

export function setSession(nextSession) {
  session = nextSession ? saveSession(nextSession) : clearSession();
  return session;
}

apiClient.interceptors.request.use((config) => {
  const currentSession = getSession();

  if (currentSession?.accessToken) {
    config.headers.Authorization = `Bearer ${currentSession.accessToken}`;
  }

  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    const currentSession = getSession();
    const statusCode = error.response?.status;

    if (
      statusCode !== 401 ||
      !currentSession?.refreshToken ||
      !currentSession?.role ||
      originalRequest?._retry
    ) {
      return Promise.reject(error);
    }

    originalRequest._retry = true;

    try {
      const refreshResponse = await axios.post(
        `${apiClient.defaults.baseURL}/${currentSession.role}s/refresh-token`,
        { refreshToken: currentSession.refreshToken },
        {
          withCredentials: true,
        }
      );

      const refreshData = refreshResponse.data?.data ?? {};

      setSession({
        role: currentSession.role,
        user: refreshData.user ?? currentSession.user ?? null,
        accessToken: refreshData.accessToken,
        refreshToken: refreshData.refreshToken,
      });

      originalRequest.headers.Authorization = `Bearer ${refreshData.accessToken}`;

      return apiClient(originalRequest);
    } catch (refreshError) {
      setSession(null);
      return Promise.reject(refreshError);
    }
  }
);

export default apiClient;
