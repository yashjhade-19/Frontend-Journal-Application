import axios from 'axios';

const TOKEN_KEY = 'journalToken';
const AUTH_EXPIRED_EVENT = 'journal:auth-expired';

const api = axios.create({
  baseURL: process.env.REACT_APP_API_URL,
  timeout: 15000,
  headers: { 'Content-Type': 'application/json' },
});

// Attach the JWT to API requests when one is present.
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem(TOKEN_KEY);
    if (token) {
      config.headers = config.headers || {};
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// A 401 from a protected API means the stored authentication is no longer
// accepted. Notify AuthProvider, which clears local state and redirects PrivateRoute.
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const requestUrl = error.config?.url || '';
    const isLoginOrSignup = /\/public\/(login|signup)(?:\?|$)/.test(requestUrl);

    if (status === 401 && localStorage.getItem(TOKEN_KEY) && !isLoginOrSignup) {
      window.dispatchEvent(new Event(AUTH_EXPIRED_EVENT));
    }

    if (error.response) {
      console.error(`[API Error] ${status}:`, error.response.data);
    } else if (error.request) {
      console.error('[Network Error] No response:', error.request);
    } else {
      console.error('[Request Error]', error.message);
    }

    return Promise.reject(error);
  }
);

// AUTH
export const signup = async (userData) => api.post('/public/signup', userData);

export const login = async (credentials) => {
  const response = await api.post('/public/login', credentials);

  // The current backend returns the JWT as a plain string for normal login.
  if (typeof response.data === 'string') {
    return {
      ...response,
      data: {
        token: response.data,
        user: {
          userName: credentials.userName,
          // This field is a compatibility placeholder; username is not necessarily an email.
          email: null,
        },
      },
    };
  }

  return response;
};

export const getGoogleAuthUrl = async () => {
  const response = await api.get('/auth/google/url');
  return response.data;
};

export const getCurrentUser = async () => {
  const response = await api.get('/user/me');
  return response.data;
};

// JOURNALS
export const journalAPI = {
  create: async (journalData) => {
    const response = await api.post('/journal', {
      title: journalData.title,
      content: journalData.content,
      sentiment: journalData.sentiment,
    });
    return response.data;
  },

  getAll: async () => {
    const response = await api.get('/journal');
    return response.data;
  },

  getById: async (id) => {
    const response = await api.get(`/journal/id/${id}`);
    return response.data;
  },

  update: async (id, journalData) => {
    const response = await api.put(`/journal/id/${id}`, {
      title: journalData.title,
      content: journalData.content,
      sentiment: journalData.sentiment,
    });
    return response.data;
  },

  delete: async (id) => {
    const response = await api.delete(`/journal/id/${id}`);
    return response.data;
  },
};

// WEATHER
export const getWeather = async (location = 'Mumbai') => {
  const response = await api.get(`/api/weather/${encodeURIComponent(location)}`);
  return response;
};

// ADMIN
export const createAdmin = async (adminData, token) => api.post(
  '/admin/create-admin-user',
  adminData,
  { headers: { Authorization: `Bearer ${token}` } }
);

export const getAllUsers = async (token) => api.get(
  '/admin/all-users',
  { headers: { Authorization: `Bearer ${token}` } }
);
