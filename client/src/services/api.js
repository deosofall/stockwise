import axios from 'axios';

/**
 * One configured Axios instance for the whole app.
 * VITE_API_URL can point at a deployed backend; in development the Vite
 * proxy forwards "/api" to the local Express server.
 */
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  timeout: 10000,
  headers: { 'Content-Type': 'application/json' },
});

/**
 * Turn every failed request into an Error with a readable message and,
 * for validation failures, a map of field -> message from the server.
 */
api.interceptors.response.use(
  (response) => response,
  (error) => {
    let message = 'Something went wrong. Please try again.';
    let fieldErrors = {};

    // A 502/503/504 without our JSON body comes from the dev proxy when the
    // backend is down, so report it as a connection problem.
    const fromProxy =
      error.response && [502, 503, 504].includes(error.response.status) && !error.response.data?.message;

    if (fromProxy) {
      message = 'Cannot reach the server. Is the backend running?';
    } else if (error.response) {
      message = error.response.data?.message || `Request failed (${error.response.status})`;
      fieldErrors = error.response.data?.errors || {};
    } else if (error.code === 'ECONNABORTED') {
      message = 'The server took too long to respond.';
    } else if (error.request) {
      message = 'Cannot reach the server. Is the backend running?';
    }

    const normalized = new Error(message);
    normalized.status = error.response?.status;
    normalized.fieldErrors = fieldErrors;
    return Promise.reject(normalized);
  }
);

export default api;
