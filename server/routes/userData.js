import express from "express";
import db, { getUserProfiles } from "../db.js";
import { requireAuth } from "../middleware/auth.js";

const router = express.Router();
router.use(requireAuth);

function fetchWatchlist(userId) {
  const rows = db
    .prepare("SELECT media_json FROM watchlist WHERE user_id = ? ORDER BY created_at DESC")
    .all(userId);
  return rows.map((r) => JSON.parse(r.media_json));
}

function fetchContinueWatching(userId) {
  const rows = db
    .prepare("SELECT media_json, progress, last_watched FROM continue_watching WHERE user_id = ? ORDER BY last_watched DESC LIMIT 15")
    .all(userId);
  return rows.map((r) => ({
    ...JSON.parse(r.media_json),
    progress: r.progress,
    lastWatched: r.last_watched,
  }));
}

function fetchLikes(userId) {
  const rows = db
    .prepare("SELECT media_id FROM likes WHERE user_id = ? ORDER BY created_at DESC")
    .all(userId);
  return rows.map((r) => {
    const asNum = Number(r.media_id);
    return Number.isNaN(asNum) ? r.media_id : asNum;
  });
}

// GET /api/user/bootstrap
router.get("/bootstrap", (req, res) => {
  const userId = req.user.id;
  return res.json({
    profiles: getUserProfiles(userId),
    watchlist: fetchWatchlist(userId),
    continueWatching: fetchContinueWatching(userId),
    likes: fetchLikes(userId),
  });
});

// PUT /api/user/profiles
router.put("/profiles", (req, res) => {
  const userId = req.user.id;
  const profiles = Array.isArray(req.body?.profiles) ? req.body.profiles.slice(0, 5) : null;
  if (!profiles) {
    return res.status(400).json({ error: "Invalid profiles array" });
  }

  db.exec("BEGIN");
  try {
    db.prepare("DELETE FROM profiles WHERE user_id = ?").run(userId);
    const insert = db.prepare(`
      INSERT INTO profiles (id, user_id, name, avatar, is_kids, plan, sort_order)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);
    profiles.forEach((p, idx) => {
      insert.run(
        String(p.id),
        userId,
        String(p.name || `User ${idx + 1}`).slice(0, 20),
        String(p.avatar || ""),
        p.isKids ? 1 : 0,
        String(p.plan || "Standard HD"),
        idx
      );
    });
    db.exec("COMMIT");
  } catch (err) {
    db.exec("ROLLBACK");
    console.error("Save profiles error:", err);
    return res.status(500).json({ error: "Failed to save profiles" });
  }

  return res.json({ profiles: getUserProfiles(userId) });
});

// Watchlist routes
router.get("/watchlist", (req, res) => {
  return res.json({ watchlist: fetchWatchlist(req.user.id) });
});

router.post("/watchlist", (req, res) => {
  const item = req.body?.item;
  if (!item || !item.id) {
    return res.status(400).json({ error: "Media item with id is required" });
  }

  db.prepare(`
    INSERT OR IGNORE INTO watchlist (user_id, media_id, media_json, created_at)
    VALUES (?, ?, ?, ?)
  `).run(req.user.id, String(item.id), JSON.stringify(item), Date.now());

  return res.json({ watchlist: fetchWatchlist(req.user.id) });
});

router.delete("/watchlist/:mediaId", (req, res) => {
  db.prepare("DELETE FROM watchlist WHERE user_id = ? AND media_id = ?").run(
    req.user.id,
    String(req.params.mediaId)
  );
  return res.json({ watchlist: fetchWatchlist(req.user.id) });
});

// Continue Watching routes
router.get("/continue-watching", (req, res) => {
  return res.json({ continueWatching: fetchContinueWatching(req.user.id) });
});

router.post("/continue-watching", (req, res) => {
  const item = req.body?.item;
  const progress = Math.min(100, Math.max(1, Number(req.body?.progress) || 35));
  if (!item || !item.id) {
    return res.status(400).json({ error: "Media item with id is required" });
  }

  const now = new Date().toISOString();
  db.prepare(`
    INSERT INTO continue_watching (user_id, media_id, progress, media_json, last_watched)
    VALUES (?, ?, ?, ?, ?)
    ON CONFLICT(user_id, media_id) DO UPDATE SET
      progress = excluded.progress,
      media_json = excluded.media_json,
      last_watched = excluded.last_watched
  `).run(req.user.id, String(item.id), progress, JSON.stringify(item), now);

  return res.json({ continueWatching: fetchContinueWatching(req.user.id) });
});

router.delete("/continue-watching/:mediaId", (req, res) => {
  db.prepare("DELETE FROM continue_watching WHERE user_id = ? AND media_id = ?").run(
    req.user.id,
    String(req.params.mediaId)
  );
  return res.json({ continueWatching: fetchContinueWatching(req.user.id) });
});

// Likes routes
router.get("/likes", (req, res) => {
  return res.json({ likes: fetchLikes(req.user.id) });
});

router.post("/likes/:mediaId", (req, res) => {
  const userId = req.user.id;
  const mediaId = String(req.params.mediaId);
  const existing = db
    .prepare("SELECT 1 FROM likes WHERE user_id = ? AND media_id = ?")
    .get(userId, mediaId);

  let liked;
  if (existing) {
    db.prepare("DELETE FROM likes WHERE user_id = ? AND media_id = ?").run(userId, mediaId);
    liked = false;
  } else {
    db.prepare("INSERT INTO likes (user_id, media_id, created_at) VALUES (?, ?, ?)").run(
      userId,
      mediaId,
      Date.now()
    );
    liked = true;
  }

  return res.json({ liked, likes: fetchLikes(userId) });
});

export default router;
