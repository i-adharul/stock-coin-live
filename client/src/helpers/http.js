import axios from "axios";

const http = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
});

http.interceptors.request.use((config) => {
  const token = localStorage.getItem("access_token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

http.interceptors.response.use(
  (response) => response,
  (err) => {
    // A stored token was rejected (expired, or the user is gone after the daily demo reset).
    if (err.response?.status === 401 && localStorage.getItem("access_token")) {
      localStorage.clear();
      window.location.href = "/";
      // Never settles, so the caller does not show an error before the page reloads.
      return new Promise(() => {});
    }
    return Promise.reject(err);
  }
);

// The one way in: log in as the demo user and keep the session.
export async function startDemo() {
  const { data } = await http.post("/demo-login");
  localStorage.setItem("access_token", data.access_token);
  localStorage.setItem("email", data.email);
}

export default http;
