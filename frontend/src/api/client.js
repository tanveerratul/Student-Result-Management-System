import axios from "axios";

const api = axios.create({
  // Change this if your API shows a different port
  baseURL: import.meta.env.VITE_API_URL ?? "http://localhost:5230",
});

// Attach the saved token to every request
api.interceptors.request.use((config) => {
  const saved = localStorage.getItem("auth");
  if (saved) {
    const { token } = JSON.parse(saved);
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// If the server says "not logged in" (for example the token expired), go to login
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const isLoginRequest = error.config?.url?.includes("/api/auth/login");
    if (error.response?.status === 401 && !isLoginRequest) {
      localStorage.removeItem("auth");
      window.location.href = "/login";
    }
    return Promise.reject(error);
  }
);

export default api;