import axios from 'axios';

const rawUrl = import.meta.env.VITE_API_URL || 'https://love-verse-backend.onrender.com';
export const API_URL = (rawUrl && !rawUrl.includes('localhost')) ? rawUrl : 'https://love-verse-backend.onrender.com';

// Attach JWT Bearer token ONLY to Love-Verse backend API requests (never third-party URLs)
axios.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    const url = String(config.url || '');
    const isBackendApi = url.startsWith(API_URL) || url.startsWith('/api');
    if (token && isBackendApi && !config.headers?.Authorization) {
      config.headers = config.headers || {};
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Auto-logout on 401 Unauthorized (expired or invalid session)
axios.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error?.response?.status === 401) {
      const reqUrl = error?.config?.url || '';
      if (!reqUrl.includes('/google-login') && localStorage.getItem('token')) {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        if (window.location.pathname !== '/') {
          window.location.href = '/';
        }
      }
    }
    return Promise.reject(error);
  }
);

export default API_URL;
