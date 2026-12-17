import axios from "axios";
import { BACKEND_BASE } from "./backend";

const useBackendProxy = import.meta.env.DEV || Boolean(BACKEND_BASE);

const api = axios.create({
  baseURL: useBackendProxy
    ? `${BACKEND_BASE}/api/tmdb`
    : "https://api.themoviedb.org/3",
});

if (useBackendProxy) {
  api.interceptors.request.use((config) => {
    if (config.url && config.url.includes("api_key=")) {
      const [path, query = ""] = config.url.split("?");
      const params = new URLSearchParams(query);
      params.delete("api_key");
      const cleanQuery = params.toString();
      config.url = cleanQuery ? `${path}?${cleanQuery}` : path;
    }
    return config;
  });
}

export default api;
