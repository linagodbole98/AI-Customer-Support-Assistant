/**
 * Axios API Service
 * Centralized HTTP client with request/response interceptors
 */

import axios from "axios";

const API_BASE_URL =
  import.meta.env.VITE_API_URL || "http://localhost:5000/api";

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 60000, // 60s timeout (LLM calls can be slow)
  headers: {
    "Content-Type": "application/json",
  },
});

// ─── Request Interceptor: Attach JWT ──────────────────────────────────────────
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("token");
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// ─── Response Interceptor: Handle Auth Errors ─────────────────────────────────
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      // Token expired or invalid - clear storage and redirect
      localStorage.removeItem("token");
      window.location.href = "/login";
    }

    // Normalize error message
    const message =
      error.response?.data?.error ||
      error.response?.data?.message ||
      error.message ||
      "An unexpected error occurred";

    return Promise.reject(new Error(message));
  }
);

// ─── API Methods ──────────────────────────────────────────────────────────────

// Auth
export const authAPI = {
  login: (data) => api.post("/auth/login", data),
  register: (data) => api.post("/auth/register", data),
  getMe: () => api.get("/auth/me"),
};

// Documents
export const documentsAPI = {
  upload: (formData, onUploadProgress) =>
    api.post("/documents/upload", formData, {
      headers: { "Content-Type": "multipart/form-data" },
      onUploadProgress,
    }),
  getAll: () => api.get("/documents"),
  getById: (id) => api.get(`/documents/${id}`),
  getStatus: (id) => api.get(`/documents/${id}/status`),
  delete: (id) => api.delete(`/documents/${id}`),
};

// Chat
export const chatAPI = {
  sendMessage: (data) => api.post("/chat/message", data),
  getSessions: () => api.get("/chat/sessions"),
  getSession: (chatId) => api.get(`/chat/sessions/${chatId}`),
  deleteSession: (chatId) => api.delete(`/chat/sessions/${chatId}`),
  summarizeDocument: (documentId) =>
    api.post("/chat/agent/summarize", { documentId }),
  generateEmailReply: (documentId, emailContext) =>
    api.post("/chat/agent/email-reply", { documentId, emailContext }),
};

export default api;
