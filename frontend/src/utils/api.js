import axios from 'axios';

// In Electron / production the React build is served from the same Express server
const getBaseUrl = () => { if (process.env.REACT_APP_API_URL && process.env.REACT_APP_API_URL !== 'http://localhost:5000/api') { return process.env.REACT_APP_API_URL; } if (typeof window !== 'undefined') { if (window.location.port === '3000' || window.location.port === '3001') { return 'http://' + window.location.hostname + ':5000/api'; } if (window.location.protocol.startsWith('http')) { return window.location.origin + '/api'; } } return 'http://localhost:5000/api'; }; const API_URL = getBaseUrl();

const api = axios.create({
  baseURL: API_URL,
  timeout: 15000,
  headers: { 'Content-Type': 'application/json' }
});

// Attach JWT token to every request
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('authToken');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Handle auth errors globally
api.interceptors.response.use(
  (response) => response,
  (error) => {
    // 401 Unauthorized – token expired, invalid, or not provided
    if (error.response?.status === 401) {
      console.log('[API] 401 Unauthorized – clearing session');
      localStorage.removeItem('authToken');
      localStorage.removeItem('user');
      localStorage.removeItem('loginTime');
      localStorage.removeItem('isPlatformOwner');
      localStorage.removeItem('companyName');
      if (typeof window !== 'undefined' && window.location.pathname !== '/login') { 
        window.location.href = '/login'; 
      }
    }

    // 403 Forbidden – licence expired or other permission issue
    if (error.response?.status === 403) {
      if (error.response?.data?.code === 'LICENCE_EXPIRED') {
        console.log('[API] Licence expired – logging out');
        localStorage.removeItem('authToken');
        localStorage.removeItem('user');
        localStorage.removeItem('loginTime');
        localStorage.removeItem('isPlatformOwner');
        localStorage.removeItem('companyName');
        localStorage.setItem('licenceExpired', '1');
        if (typeof window !== 'undefined' && window.location.pathname !== '/login') { 
          window.location.href = '/login'; 
        }
      }
    }

    return Promise.reject(error);
  }
);

export default api;
