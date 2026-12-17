// Storage helper for OTT features: Multi-Profiles, Continue Watching, Watchlist, Likes
// Syncs with Express + SQLite backend when authenticated, with localStorage cache for fast UI reads.

import {
  BACKEND_BASE,
  getAuthToken,
  clearAuthSession,
  bootstrapUserData,
  syncProfilesToServer,
  syncAddWatchlist,
  syncRemoveWatchlist,
  syncSaveProgress,
  syncRemoveProgress,
  syncToggleLike,
} from "./backend";

const WATCHLIST_KEY = "movieshub_watchlist";
const CONTINUE_WATCHING_KEY = "movieshub_continue_watching";
const LIKED_KEY = "movieshub_liked";
const PROFILES_KEY = "movieshub_profiles";
const ACTIVE_PROFILE_KEY = "movieshub_active_profile";

const DEFAULT_PROFILES = [
  {
    id: "profile-1",
    name: "Alex",
    avatar: "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=120&auto=format&fit=crop&q=80",
    isKids: false,
    plan: "Premium 4K HDR",
  },
  {
    id: "profile-2",
    name: "Kids",
    avatar: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=120&auto=format&fit=crop&q=80",
    isKids: true,
    plan: "Kids Safe Mode",
  },
  {
    id: "profile-3",
    name: "Cinephile",
    avatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=120&auto=format&fit=crop&q=80",
    isKids: false,
    plan: "Director's Cut",
  },
  {
    id: "profile-4",
    name: "Family",
    avatar: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=120&auto=format&fit=crop&q=80",
    isKids: false,
    plan: "Shared Library",
  },
];

export function applyServerUserData(data) {
  if (!data) return;

  if (Array.isArray(data.profiles) && data.profiles.length > 0) {
    localStorage.setItem(PROFILES_KEY, JSON.stringify(data.profiles));
    const currentActive = getActiveProfile();
    const matched = data.profiles.find((p) => p.id === currentActive?.id) || data.profiles[0];
    localStorage.setItem(ACTIVE_PROFILE_KEY, JSON.stringify(matched));
    window.dispatchEvent(new Event("profilesChanged"));
    window.dispatchEvent(new Event("profileUpdated"));
  }

  if (Array.isArray(data.watchlist)) {
    localStorage.setItem(WATCHLIST_KEY, JSON.stringify(data.watchlist));
    window.dispatchEvent(new Event("watchlistUpdated"));
  }

  if (Array.isArray(data.continueWatching)) {
    localStorage.setItem(CONTINUE_WATCHING_KEY, JSON.stringify(data.continueWatching));
    window.dispatchEvent(new Event("continueWatchingUpdated"));
  }

  if (Array.isArray(data.likes)) {
    localStorage.setItem(LIKED_KEY, JSON.stringify(data.likes));
    window.dispatchEvent(new Event("likesUpdated"));
  }
}

function hasActiveBackend() {
  const token = getAuthToken();
  if (!token || token.startsWith("demo-local-")) return false;
  return import.meta.env.DEV || Boolean(BACKEND_BASE);
}

export async function hydrateFromServer() {
  if (!hasActiveBackend()) return null;
  try {
    const data = await bootstrapUserData();
    applyServerUserData(data);
    return data;
  } catch (err) {
    if (err?.response?.status === 401) {
      clearAuthSession();
      clearUserCache();
    }
    console.warn("Could not sync user data from backend:", err?.message || err);
    return null;
  }
}

export function clearUserCache() {
  localStorage.removeItem(WATCHLIST_KEY);
  localStorage.removeItem(CONTINUE_WATCHING_KEY);
  localStorage.removeItem(LIKED_KEY);
  localStorage.removeItem(PROFILES_KEY);
  localStorage.removeItem(ACTIVE_PROFILE_KEY);
}

// Profile Management
export function getProfiles() {
  const saved = localStorage.getItem(PROFILES_KEY);
  if (saved) return JSON.parse(saved);
  localStorage.setItem(PROFILES_KEY, JSON.stringify(DEFAULT_PROFILES));
  return DEFAULT_PROFILES;
}

export function saveProfiles(profiles) {
  localStorage.setItem(PROFILES_KEY, JSON.stringify(profiles));
  window.dispatchEvent(new Event("profilesChanged"));
  if (hasActiveBackend()) {
    syncProfilesToServer(profiles).catch((err) =>
      console.warn("Failed to sync profiles to server:", err?.message || err)
    );
  }
}

export function getActiveProfile() {
  const saved = localStorage.getItem(ACTIVE_PROFILE_KEY);
  if (saved) return JSON.parse(saved);
  const profiles = getProfiles();
  const first = profiles[0] || DEFAULT_PROFILES[0];
  localStorage.setItem(ACTIVE_PROFILE_KEY, JSON.stringify(first));
  return first;
}

export function setActiveProfile(profile) {
  localStorage.setItem(ACTIVE_PROFILE_KEY, JSON.stringify(profile));
  sessionStorage.setItem("profile_selected", "true");
  window.dispatchEvent(new Event("profileUpdated"));
}

export function hasSelectedProfileThisSession() {
  return sessionStorage.getItem("profile_selected") === "true";
}

export function resetProfileSession() {
  sessionStorage.removeItem("profile_selected");
  window.dispatchEvent(new Event("profileSessionReset"));
}

// Watchlist
export function getWatchlist() {
  const data = localStorage.getItem(WATCHLIST_KEY);
  return data ? JSON.parse(data) : [];
}

export function addToWatchlist(item) {
  const current = getWatchlist();
  if (!current.some((m) => String(m.id) === String(item.id))) {
    const updated = [item, ...current];
    localStorage.setItem(WATCHLIST_KEY, JSON.stringify(updated));
    window.dispatchEvent(new Event("watchlistUpdated"));
    if (hasActiveBackend()) {
      syncAddWatchlist(item).catch((err) =>
        console.warn("Failed to save watchlist item to server:", err?.message || err)
      );
    }
    return true;
  }
  return false;
}

export function removeFromWatchlist(id) {
  const current = getWatchlist();
  const updated = current.filter((m) => String(m.id) !== String(id));
  localStorage.setItem(WATCHLIST_KEY, JSON.stringify(updated));
  window.dispatchEvent(new Event("watchlistUpdated"));
  if (hasActiveBackend()) {
    syncRemoveWatchlist(id).catch((err) =>
      console.warn("Failed to remove watchlist item on server:", err?.message || err)
    );
  }
}

export function isInWatchlist(id) {
  const current = getWatchlist();
  return current.some((m) => String(m.id) === String(id));
}

// Continue Watching
export function getContinueWatching() {
  const data = localStorage.getItem(CONTINUE_WATCHING_KEY);
  const parsed = data ? JSON.parse(data) : [];
  return parsed.map((item) =>
    item.progressSource === "actual"
      ? item
      : { ...item, progress: 2 }
  );
}

export function saveProgress(item, progressPercent = 2) {
  const list = getContinueWatching();
  const filtered = list.filter((m) => String(m.id) !== String(item.id));
  const updated = [
    {
      ...item,
      progress: progressPercent,
      lastWatched: new Date().toISOString(),
    },
    ...filtered,
  ].slice(0, 15);
  localStorage.setItem(CONTINUE_WATCHING_KEY, JSON.stringify(updated));
  window.dispatchEvent(new Event("continueWatchingUpdated"));
  if (hasActiveBackend()) {
    syncSaveProgress(item, progressPercent).catch((err) =>
      console.warn("Failed to sync watch progress to server:", err?.message || err)
    );
  }
}

export function removeFromContinueWatching(id) {
  const list = getContinueWatching();
  const updated = list.filter((m) => String(m.id) !== String(id));
  localStorage.setItem(CONTINUE_WATCHING_KEY, JSON.stringify(updated));
  window.dispatchEvent(new Event("continueWatchingUpdated"));
  if (hasActiveBackend()) {
    syncRemoveProgress(id).catch((err) =>
      console.warn("Failed to remove continue watching item on server:", err?.message || err)
    );
  }
}

// Liked items
export function getLikedItems() {
  const data = localStorage.getItem(LIKED_KEY);
  return data ? JSON.parse(data) : [];
}

export function toggleLike(id) {
  const liked = getLikedItems();
  const exists = liked.some((i) => String(i) === String(id));
  const updated = exists
    ? liked.filter((i) => String(i) !== String(id))
    : [...liked, id];
  localStorage.setItem(LIKED_KEY, JSON.stringify(updated));
  window.dispatchEvent(new Event("likesUpdated"));
  if (hasActiveBackend()) {
    syncToggleLike(id).catch((err) =>
      console.warn("Failed to sync like to server:", err?.message || err)
    );
  }
  return !exists;
}

export function isLiked(id) {
  return getLikedItems().some((i) => String(i) === String(id));
}

// Legacy profile compatibility
export function getUserProfile() {
  return getActiveProfile();
}

export function setUserProfile(profile) {
  setActiveProfile(profile);
}
