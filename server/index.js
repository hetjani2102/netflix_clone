import "./env.js";
import express from "express";
import cors from "cors";
import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";

import "./db.js";
import authRoutes from "./routes/auth.js";
import userDataRoutes from "./routes/userData.js";
import tmdbRoutes from "./routes/tmdb.js";
import streamsRoutes from "./routes/streams.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = Number(process.env.PORT) || 5000;

const allowedOrigins = (process.env.CORS_ORIGIN || "http://localhost:5173")
  .split(",")
  .map((o) => o.trim())
  .filter(Boolean);

app.use(
  cors({
    origin: (origin, callback) => {
      if (
        !origin ||
        allowedOrigins.includes("*") ||
        allowedOrigins.includes(origin) ||
        /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)
      ) {
        callback(null, true);
      } else {
        callback(new Error("Not allowed by CORS"));
      }
    },
    credentials: true,
  })
);

app.use(express.json({ limit: "1mb" }));

app.get("/api/health", (req, res) => {
  res.json({ ok: true, service: "movieshub-api", database: "sqlite" });
});

app.use("/api/auth", authRoutes);
app.use("/api/user", userDataRoutes);
app.use("/api/tmdb", tmdbRoutes);
app.use("/api/streams", streamsRoutes);

// Optional static frontend serving when deployed as a single Node service
const distDir = path.join(__dirname, "..", "dist");
if (process.env.SERVE_STATIC === "true" && fs.existsSync(distDir)) {
  app.use(express.static(distDir));
  app.use((req, res) => {
    res.sendFile(path.join(distDir, "index.html"));
  });
}

app.use((err, req, res, next) => {
  console.error("Unhandled server error:", err);
  res.status(500).json({ error: "Internal server error" });
});

app.listen(PORT, () => {
  console.log(`MoviesHub API listening on http://localhost:${PORT}`);
});
