import { DatabaseSync } from "node:sqlite";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dbPath = process.env.SQLITE_PATH || path.join(__dirname, "database.sqlite");

const db = new DatabaseSync(dbPath);
db.exec("PRAGMA journal_mode = WAL;");
db.exec("PRAGMA foreign_keys = ON;");

db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    email TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS profiles (
    id TEXT NOT NULL,
    user_id INTEGER NOT NULL,
    name TEXT NOT NULL,
    avatar TEXT NOT NULL,
    is_kids INTEGER DEFAULT 0,
    plan TEXT DEFAULT 'Standard HD',
    sort_order INTEGER DEFAULT 0,
    PRIMARY KEY (user_id, id),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS watchlist (
    user_id INTEGER NOT NULL,
    media_id TEXT NOT NULL,
    media_json TEXT NOT NULL,
    created_at INTEGER NOT NULL,
    PRIMARY KEY (user_id, media_id),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS continue_watching (
    user_id INTEGER NOT NULL,
    media_id TEXT NOT NULL,
    progress INTEGER NOT NULL DEFAULT 35,
    media_json TEXT NOT NULL,
    last_watched TEXT NOT NULL,
    PRIMARY KEY (user_id, media_id),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS likes (
    user_id INTEGER NOT NULL,
    media_id TEXT NOT NULL,
    created_at INTEGER NOT NULL,
    PRIMARY KEY (user_id, media_id),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  );
`);

export const DEFAULT_PROFILES = [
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

export function seedDefaultProfiles(userId) {
  const insert = db.prepare(`
    INSERT OR IGNORE INTO profiles (id, user_id, name, avatar, is_kids, plan, sort_order)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);

  DEFAULT_PROFILES.forEach((profile, index) => {
    insert.run(
      profile.id,
      userId,
      profile.name,
      profile.avatar,
      profile.isKids ? 1 : 0,
      profile.plan,
      index
    );
  });
}

export function getUserProfiles(userId) {
  const rows = db
    .prepare("SELECT id, name, avatar, is_kids, plan FROM profiles WHERE user_id = ? ORDER BY sort_order ASC")
    .all(userId);

  return rows.map((r) => ({
    id: r.id,
    name: r.name,
    avatar: r.avatar,
    isKids: Boolean(r.is_kids),
    plan: r.plan,
  }));
}

export default db;
