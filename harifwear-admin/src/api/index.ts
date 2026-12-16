import axios from "axios";

export const ADMIN_TOKEN_KEY = "__admin_access_token";

export const api = axios.create({
<<<<<<< HEAD
  baseURL: import.meta.env.VITE_SERVER_URL || "http://localhost:5000",
  withCredentials: true,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem(ADMIN_TOKEN_KEY);
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
=======
  baseURL: import.meta.env.VITE_SERVER_URL,
  withCredentials: true, // Send cookies
>>>>>>> 40a510bb83e370e9570320c42887622f16cd2a1f
});
