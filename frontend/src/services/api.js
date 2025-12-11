import axios from "axios";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";

const api = axios.create({
  baseURL: API_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

// Add token to requests
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("token");
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Handle auth errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem("token");
      window.location.href = "/login";
    }
    return Promise.reject(error);
  }
);

export const authAPI = {
  signUp: (data) => api.post("/auth/sign-up", data),
  signIn: (data) => api.post("/auth/sign-in", data),
  googleLogin: (userInfo) => api.post("/auth/google-login", userInfo),
  getMe: () => api.get("/auth/me"),
};

export const landingPageAPI = {
  generate: async (prompt, sessionId, onStream) => {
    const token = localStorage.getItem("token");

    const response = await fetch(`${API_URL}/api/landing-page/generate`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ prompt, sessionId }),
    });

    if (!response.ok) {
      // Try to parse error message from response
      let errorMessage = "Failed to generate landing page";
      try {
        const errorData = await response.json();
        errorMessage = errorData.error || errorData.message || errorMessage;
      } catch (e) {
        // If response is not JSON, use status text
        errorMessage = response.statusText || errorMessage;
      }
      throw new Error(errorMessage);
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let fullContent = "";
    let buffer = ""; // Buffer for incomplete lines
    let receivedSessionId = null;

    while (true) {
      const { done, value } = await reader.read();
      if (done) {
        // Process any remaining buffer
        if (buffer.trim()) {
          const lines = buffer.split("\n");
          for (const line of lines) {
            if (line.startsWith("data: ")) {
              try {
                const data = JSON.parse(line.slice(6));
                if (data.error) {
                  const errorMessage =
                    data.error + (data.details ? `: ${data.details}` : "");
                  throw new Error(errorMessage);
                }
                if (data.done) {
                  return {
                    content: fullContent,
                    sessionId: receivedSessionId || sessionId,
                  };
                } else if (data.content && data.isHtml) {
                  fullContent += data.content;
                  if (onStream) {
                    onStream(
                      data.content,
                      data.fullContent || fullContent,
                      data.intro,
                      data.sessionId,
                      data.introComplete
                    );
                  }
                } else if (data.intro !== undefined && data.introComplete) {
                  if (onStream) {
                    onStream(null, null, data.intro, data.sessionId, true);
                  }
                }
              } catch (e) {
                if (e instanceof Error && e.message) {
                  if (
                    e.message.toLowerCase().includes("error") ||
                    e.message.toLowerCase().includes("failed") ||
                    e.message.toLowerCase().includes("denied")
                  ) {
                    throw e;
                  }
                }
              }
            }
          }
        }
        break;
      }

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split("\n");

      // Keep the last incomplete line in buffer
      buffer = lines.pop() || "";

      for (const line of lines) {
        if (line.startsWith("data: ")) {
          try {
            const jsonStr = line.slice(6);
            // Skip empty data lines
            if (!jsonStr.trim()) continue;

            const data = JSON.parse(jsonStr);
            if (data.error) {
              // Handle error from server
              const errorMessage =
                data.error + (data.details ? `: ${data.details}` : "");
              throw new Error(errorMessage);
            }
            if (data.sessionId) {
              receivedSessionId = data.sessionId;
            }
            if (data.done) {
              return {
                content: fullContent,
                sessionId: receivedSessionId || sessionId,
              };
            } else if (data.content && data.isHtml) {
              fullContent += data.content;
              if (onStream) {
                onStream(
                  data.content,
                  data.fullContent || fullContent,
                  data.intro,
                  data.sessionId,
                  data.introComplete
                );
              }
            } else if (data.intro !== undefined && data.introComplete) {
              if (onStream) {
                onStream(null, null, data.intro, data.sessionId, true);
              }
            }
          } catch (e) {
            // If it's an Error object we created (checking for our error pattern), re-throw it
            if (e instanceof Error && e.message) {
              // If the error message contains "error" or looks like a server error, re-throw
              if (
                e.message.toLowerCase().includes("error") ||
                e.message.toLowerCase().includes("failed") ||
                e.message.toLowerCase().includes("denied")
              ) {
                throw e;
              }
            }
            // Otherwise, skip invalid JSON (parsing errors) - might be incomplete chunk
            // Only log in development to avoid console spam
            if (import.meta.env.DEV) {
              console.warn(
                "Skipping invalid JSON line (likely incomplete chunk):",
                line.substring(0, 100)
              );
            }
          }
        }
      }
    }

    return { content: fullContent, sessionId: receivedSessionId || sessionId };
  },

  get: (sessionId) => api.get(`/api/landing-page/${sessionId}`),
  update: (sessionId, data) => api.put(`/api/landing-page/${sessionId}`, data),
  getAll: (userId) => api.get(`/api/landing-page/user/${userId}`),
  delete: (sessionId) => api.delete(`/api/landing-page/${sessionId}`),
};

export const chatAPI = {
  sendMessage: (message, sessionId) =>
    api.post("/api/chat/message", { message, sessionId }),
  getHistory: (sessionId) => api.get(`/api/chat/${sessionId}`),
};

export default api;
