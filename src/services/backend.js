import axios from "axios";

const RAW_API_URL = import.meta.env.VITE_API_URL || "";
export const BACKEND_BASE = RAW_API_URL.replace(/\/+$/, "");

const TOKEN_KEY = "movieshub_auth_token";
const USER_KEY = "movieshub_auth_user";

export const backendApi = axios.create({
  baseURL: BACKEND_BASE || "",
});

backendApi.interceptors.request.use((config) => {
  const token = getAuthToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export function getAuthToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function getAuthUser() {
  const raw = localStorage.getItem(USER_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export function setAuthSession(token, user) {
  localStorage.setItem(TOKEN_KEY, token);
  localStorage.setItem(USER_KEY, JSON.stringify(user));
  localStorage.setItem("isLoggedIn", "true");
  if (user?.email) {
    localStorage.setItem("userEmail", user.email);
  }
}

export function clearAuthSession() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
  localStorage.removeItem("isLoggedIn");
  localStorage.removeItem("userEmail");
}

export async function registerUser(email, password) {
  const res = await backendApi.post("/api/auth/register", { email, password });
  return res.data;
}

export async function loginUser(email, password) {
  const res = await backendApi.post("/api/auth/login", { email, password });
  return res.data;
}

export async function fetchCurrentUser() {
  const res = await backendApi.get("/api/auth/me");
  return res.data;
}

export async function bootstrapUserData() {
  const res = await backendApi.get("/api/user/bootstrap");
  return res.data;
}

export async function syncProfilesToServer(profiles) {
  const res = await backendApi.put("/api/user/profiles", { profiles });
  return res.data;
}

export async function syncAddWatchlist(item) {
  const res = await backendApi.post("/api/user/watchlist", { item });
  return res.data;
}

export async function syncRemoveWatchlist(mediaId) {
  const res = await backendApi.delete(`/api/user/watchlist/${mediaId}`);
  return res.data;
}

export async function syncSaveProgress(item, progress) {
  const res = await backendApi.post("/api/user/continue-watching", { item, progress });
  return res.data;
}

export async function syncRemoveProgress(mediaId) {
  const res = await backendApi.delete(`/api/user/continue-watching/${mediaId}`);
  return res.data;
}

export async function syncToggleLike(mediaId) {
  const res = await backendApi.post(`/api/user/likes/${mediaId}`);
  return res.data;
}

export async function fetchHealthyStreams({
  id,
  type = "movie",
  season = 1,
  episode = 1,
  mobile = false,
}) {
  const res = await backendApi.get("/api/streams", {
    params: { id, type, season, episode, mobile: mobile ? 1 : 0 },
    timeout: 7500,
  });
  return res.data;
}
