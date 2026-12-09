import axios from 'axios';

const rawUrl = import.meta.env.VITE_API_URL || 'https://love-verse-backend.onrender.com';
export const API_URL = (rawUrl && !rawUrl.includes('localhost')) ? rawUrl : 'https://love-verse-backend.onrender.com';
export const AGORA_APP_ID = import.meta.env.VITE_AGORA_APP_ID || 'a5839042b3224b1a8d052b610c666579';

export const getStoredToken = () => sessionStorage.getItem('token') || localStorage.getItem('token');
export const getStoredUserRaw = () => sessionStorage.getItem('user') || localStorage.getItem('user');

export const saveAuthSession = (token, userObj, remember = true) => {
  const userStr = typeof userObj === 'string' ? userObj : JSON.stringify(userObj);
  if (remember) {
    sessionStorage.removeItem('token');
    sessionStorage.removeItem('user');
    localStorage.setItem('token', token);
    localStorage.setItem('user', userStr);
  } else {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    sessionStorage.setItem('token', token);
    sessionStorage.setItem('user', userStr);
  }
};

export const updateStoredUser = (userObj) => {
  const userStr = typeof userObj === 'string' ? userObj : JSON.stringify(userObj);
  if (sessionStorage.getItem('token')) {
    sessionStorage.setItem('user', userStr);
  } else {
    localStorage.setItem('user', userStr);
  }
};

export const clearAuthSession = () => {
  sessionStorage.removeItem('token');
  sessionStorage.removeItem('user');
  localStorage.removeItem('token');
  localStorage.removeItem('user');
};

// Attach JWT Bearer token ONLY to Love-Verse backend API requests (never third-party URLs)
axios.interceptors.request.use(
  (config) => {
    const token = getStoredToken();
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

// Auto-logout on 401 Unauthorized and auto-retry once on Render cold-start GET failures
axios.interceptors.response.use(
  (response) => response,
  async (error) => {
    const config = error?.config;
    const status = error?.response?.status;

    if (status === 401) {
      const reqUrl = config?.url || '';
      if (!reqUrl.includes('/google-login') && getStoredToken()) {
        clearAuthSession();
        if (window.location.pathname !== '/') {
          window.location.href = '/';
        }
      }
      return Promise.reject(error);
    }

    const isTransient = !error?.response || status === 502 || status === 503 || status === 504;
    if (config && config.method === 'get' && isTransient && !config.__retried) {
      config.__retried = true;
      await new Promise((resolve) => setTimeout(resolve, 1500));
      return axios(config);
    }

    return Promise.reject(error);
  }
);

let warmUpSent = false;
export const warmUpServer = () => {
  if (warmUpSent) return;
  warmUpSent = true;
  fetch(`${API_URL}/`, { method: 'GET' }).catch(() => {});
};

export const fetchWithColdStartRetry = async (
  url,
  options = {},
  { onColdStart, retries = 1, coldStartDelayMs = 3500 } = {}
) => {
  let timerId = null;
  if (onColdStart) {
    timerId = setTimeout(() => onColdStart(true), coldStartDelayMs);
  }

  try {
    let lastError;
    for (let attempt = 0; attempt <= retries; attempt += 1) {
      try {
        const res = await fetch(url, options);
        const isGatewayColdStart = res.status === 502 || res.status === 503 || res.status === 504;
        if (!isGatewayColdStart || attempt === retries) {
          return res;
        }
      } catch (err) {
        lastError = err;
        if (attempt === retries) throw err;
      }
      if (onColdStart) onColdStart(true);
      await new Promise((resolve) => setTimeout(resolve, 1500));
    }
    throw lastError;
  } finally {
    if (timerId) clearTimeout(timerId);
    if (onColdStart) onColdStart(false);
  }
};

export default API_URL;
