import axios from 'axios';

const rawBase = import.meta.env.VITE_API_BASE_URL?.replace(/\/+$/, '');
const BASE_URL = rawBase ? `${rawBase}/api/v1` : '/api/v1';

export const apiClient = axios.create({
  baseURL: BASE_URL,
  headers: { 'Content-Type': 'application/json' },
});

// Request/response interceptors for error normalisation
apiClient.interceptors.response.use(
  (res) => res,
  (err) => {
    const detail = err?.response?.data?.detail;
    if (typeof detail === 'object' && detail?.message) {
      err.friendlyMessage = detail.message;
      err.fieldErrors = detail.errors ?? [];
    } else if (typeof detail === 'string') {
      err.friendlyMessage = detail;
    } else {
      err.friendlyMessage = 'An unexpected error occurred.';
    }
    return Promise.reject(err);
  }
);
