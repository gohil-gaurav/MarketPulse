import axios from 'axios';
import { extractApiError } from '@/utils/apiError';
import { clearStoredToken, getStoredToken } from '@/utils/authSession';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

let unauthorizedHandler = null;
let lastUnauthorizedAt = 0;

export function registerUnauthorizedHandler(handler) {
  unauthorizedHandler = typeof handler === 'function' ? handler : null;
  return () => {
    if (unauthorizedHandler === handler) {
      unauthorizedHandler = null;
    }
  };
}

function isCredentialCheckEndpoint(url = '') {
  return (
    url.includes('/auth/login') ||
    url.includes('/auth/register') ||
    url.includes('/auth/password')
  );
}

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 65000, // Accommodates Render free-tier cold starts (VER-03)
  headers: {
    'Content-Type': 'application/json',
  },
});

apiClient.interceptors.request.use((config) => {
  const token = getStoredToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const normalized = extractApiError(error);
    error.normalizedError = normalized;

    const status = error.response?.status;
    const requestUrl = error.config?.url || '';
    const skipGlobalUnauthorized = Boolean(error.config?.skipAuthRedirect);

    if (status === 401 && !skipGlobalUnauthorized && !isCredentialCheckEndpoint(requestUrl)) {
      const hadToken = Boolean(getStoredToken());
      clearStoredToken();

      const now = Date.now();
      if (hadToken && unauthorizedHandler && now - lastUnauthorizedAt > 1200) {
        lastUnauthorizedAt = now;
        unauthorizedHandler(normalized);
      }
    }

    return Promise.reject(error);
  },
);

export default apiClient;
