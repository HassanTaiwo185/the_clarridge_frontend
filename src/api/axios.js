import axios from "axios";
import { ACCESS_TOKEN, REFRESH_TOKEN } from "./constants";

const apiUrl = import.meta.env.VITE_API_URL;

const api = axios.create({
  baseURL: apiUrl,
  // Never spin forever. Long enough for a sleeping free server (about 50s) to wake.
  timeout: 70000,
});

function isTokenExpired(token) {
  try {
    const payload = JSON.parse(atob(token.split(".")[1]));
    const now = Date.now() / 1000;
    return payload.exp < now;
  } catch {
    return true;
  }
}

// Several requests can get 401 together: they all wait for one refresh
let refreshing = null;
function refreshAccessToken(refresh) {
  refreshing ??= axios
    .post(`${apiUrl}/token/refresh/`, { refresh }, { timeout: 70000 })
    .then((res) => res.data.access)
    .finally(() => { refreshing = null; });
  return refreshing;
}

// Request interceptor
api.interceptors.request.use(
  (config) => {
    if (config.data instanceof FormData) config.timeout = 180000; // uploads on slow connections
    const token = localStorage.getItem(ACCESS_TOKEN) || sessionStorage.getItem(ACCESS_TOKEN);
    if (token && !isTokenExpired(token)) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    // Handle expired access token
    if (
      error.response &&
      error.response.status === 401 &&
      !originalRequest._retry
    ) {
      originalRequest._retry = true;
      const refreshToken = localStorage.getItem(REFRESH_TOKEN) || sessionStorage.getItem(REFRESH_TOKEN);

      if (refreshToken && !isTokenExpired(refreshToken)) {
        try {
          const newAccessToken = await refreshAccessToken(refreshToken);

          // Save new access token
          if (localStorage.getItem(REFRESH_TOKEN)) {
            localStorage.setItem(ACCESS_TOKEN, newAccessToken);
          } else {
            sessionStorage.setItem(ACCESS_TOKEN, newAccessToken);
          }

          // Retry original request with new token
          originalRequest.headers.Authorization = `Bearer ${newAccessToken}`;
          return api(originalRequest);
        } catch (refreshError) {
          // Only sign out if the server rejected the token, not because it was asleep or offline
          if ([400, 401].includes(refreshError.response?.status)) {
            localStorage.clear();
            sessionStorage.clear();
          }
          return Promise.reject(refreshError);
        }
      } else {
        // Refresh token missing or also expired — clear stale session silently
        localStorage.clear();
        sessionStorage.clear();
      }
    }

    return Promise.reject(error);
  }
);

export default api;