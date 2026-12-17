import express from "express";
import bcrypt from "bcryptjs";
import db, { seedDefaultProfiles, getUserProfiles } from "../db.js";
import { signToken, requireAuth } from "../middleware/auth.js";

const router = express.Router();

function normalizeEmail(email) {
  return String(email || "").trim().toLowerCase();
}

// POST /api/auth/register
router.post("/register", async (req, res) => {
  try {
    const email = normalizeEmail(req.body?.email);
    const password = String(req.body?.password || "");

    if (!email || !email.includes("@")) {
      return res.status(400).json({ error: "Please enter a valid email address" });
    }
    if (password.length < 6) {
      return res.status(400).json({ error: "Password must be at least 6 characters" });
    }

    const existing = db.prepare("SELECT id FROM users WHERE email = ?").get(email);
    if (existing) {
      return res.status(409).json({ error: "An account with this email already exists" });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const result = db
      .prepare("INSERT INTO users (email, password_hash) VALUES (?, ?)")
      .run(email, passwordHash);

    const userId = Number(result.lastInsertRowid);
    seedDefaultProfiles(userId);

    const user = { id: userId, email };
    const token = signToken(user);
    const profiles = getUserProfiles(userId);

    return res.status(201).json({ token, user, profiles });
  } catch (err) {
    console.error("Register error:", err);
    return res.status(500).json({ error: "Failed to create account" });
  }
});

// POST /api/auth/login
router.post("/login", async (req, res) => {
  try {
    const email = normalizeEmail(req.body?.email);
    const password = String(req.body?.password || "");

    if (!email || !password) {
      return res.status(400).json({ error: "Email and password are required" });
    }

    const row = db
      .prepare("SELECT id, email, password_hash FROM users WHERE email = ?")
      .get(email);

    if (!row) {
      return res.status(401).json({ error: "Invalid email or password" });
    }

    const valid = await bcrypt.compare(password, row.password_hash);
    if (!valid) {
      return res.status(401).json({ error: "Invalid email or password" });
    }

    const user = { id: row.id, email: row.email };
    const token = signToken(user);
    let profiles = getUserProfiles(row.id);
    if (profiles.length === 0) {
      seedDefaultProfiles(row.id);
      profiles = getUserProfiles(row.id);
    }

    return res.json({ token, user, profiles });
  } catch (err) {
    console.error("Login error:", err);
    return res.status(500).json({ error: "Failed to sign in" });
  }
});

// GET /api/auth/me
router.get("/me", requireAuth, (req, res) => {
  const row = db.prepare("SELECT id, email, created_at FROM users WHERE id = ?").get(req.user.id);
  if (!row) {
    return res.status(404).json({ error: "User not found" });
  }
  const profiles = getUserProfiles(row.id);
  return res.json({ user: row, profiles });
});

export default router;
