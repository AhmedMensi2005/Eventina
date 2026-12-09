import axios from "axios";

const api = axios.create({
  // Service paths already contain /api. Keep the Docker proxy prefix (/api/backend).
  baseURL: process.env.NEXT_PUBLIC_API_URL?.replace(/\/api\/?$/, ""),
  headers: {
    "Content-Type": "application/json",
  },
  timeout: 10000,
});

// Credential-based authentication must not inherit an old session.
api.interceptors.request.use(
  (config) => {
    const endpoint = (config.url ?? "").split("?")[0];
    const isPublicAuth = endpoint === "/api/auth/login" || endpoint === "/api/auth/register";

    if (isPublicAuth) {
      config.headers.delete("Authorization");
    } else if (typeof window !== "undefined") {
      const token = localStorage.getItem("access_token");

      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }
    }

    return config;
  },
  (error) => Promise.reject(error)
);

// Handle authentication errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && typeof window !== "undefined") {
      localStorage.removeItem("access_token");
    }

    return Promise.reject(error);
  }
);

export default api;
