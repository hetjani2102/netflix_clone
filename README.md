# 🎬 MoviesHub Pro — Full-Stack Movie & TV Streaming Platform

[![Live Demo](https://img.shields.io/badge/Live%20Demo-GitHub%20Pages-f59e0b?style=for-the-badge&logo=github&logoColor=black)](https://hetjani2102.github.io/netflix_clone/dist/)
[![React](https://img.shields.io/badge/React-18.3-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://react.dev/)
[![Express](https://img.shields.io/badge/Express-5.3-000000?style=for-the-badge&logo=express&logoColor=white)](https://expressjs.com/)
[![SQLite](https://img.shields.io/badge/SQLite-Node%2024-003B57?style=for-the-badge&logo=sqlite&logoColor=white)](https://nodejs.org/api/sqlite.html)
[![TMDB API](https://img.shields.io/badge/TMDB-API-01B4E4?style=for-the-badge&logo=themoviedatabase&logoColor=white)](https://www.themoviedb.org/)

**MoviesHub Pro** is a full-stack movie and TV series streaming web application built with **React**, **Vite**, **Express**, and **SQLite**. It features an original **Midnight Velvet & Cinema Amber** streaming UI, a multi-slide Hero Spotlight carousel with ambient official trailers, a dedicated Theater Watch page with multiple streaming servers, full season/episode navigation, and persistent user accounts backed by SQLite.

---

## 🚀 Live Demo

Try the frontend preview on GitHub Pages:  
👉 **[Launch MoviesHub Pro](https://hetjani2102.github.io/netflix_clone/dist/)**

> **Note:** GitHub Pages hosts the static frontend in local demo mode. Run the project locally (or deploy `server/` to Render/Railway and set `VITE_API_URL`) for full Express + SQLite authentication, database persistence, and server-side TMDB proxying.

---

## ✨ Key Features

- 🎞️ **Hero Spotlight Carousel:**
  - Multi-slide featured showcase with previous/next controls, indicator dots, and ambient **official YouTube trailer** playback.
  - Automatically pauses trailer playback when scrolling down or opening a detail modal.
- 🎥 **Theater Watch Page & Multi-Server Streaming:**
  - Clean 16:9 widescreen theater stage with **Lights Off** focus mode and **one-click server switching** (*AutoEmbed, 2Embed, VidSrc SU, VidSrc PM, Official Trailer, Custom Stream URL*).
  - Non-blocking pre-release notices with instant fallback to Official Trailers so every movie and series card is playable.
- 📺 **TV Series Seasons & Episode Guide:**
  - Season tabs and episode grid right below the video player with thumbnails, episode synopses, and **Prev / Next Episode** navigation.
  - **Continue Watching** automatically remembers your last watched season and episode.
- 🎯 **Official Trailer Filtering (`src/utils/trailers.js`):**
  - Strictly scores and selects official `Trailer` videos for each title while filtering out `#shorts`, reactions, featurettes, clips, and TV spots.
- 🔐 **Full-Stack Auth & SQLite Persistence (`server/`):**
  - Email + password registration & login using `bcryptjs` and `jsonwebtoken` (JWT).
  - Syncs multi-profiles (including Kids mode), **My List (Watchlist)**, **Continue Watching**, and **Likes** in SQLite (`node:sqlite`).
  - Server-side `/api/tmdb` proxy with IPv4 retry handling and 5-minute in-memory caching.
- 🔍 **Discovery, Search & Genre Filtering:**
  - Horizontal scrollable category rows with `See All ›` navigation, responsive Movies/TV Shows grids with **Load More** pagination, real-time debounced Search, and a global `ErrorBoundary`.

---

## 🛠️ Tech Stack

| Layer | Technology | Purpose |
| :--- | :--- | :--- |
| **Frontend** | React 18, Vite 5, React Router 7 | UI components, routing (`HashRouter`), fast bundling |
| **Styling & Icons** | Custom CSS3, Lucide React | Midnight Velvet & Cinema Amber streaming design system |
| **Video & Media** | React YouTube, Multi-Host Embeds | Official trailer previews & multi-server streaming player |
| **Backend API** | Node.js 24, Express 5, CORS, dotenv | REST API for auth, user data sync, and TMDB proxy |
| **Auth & Security** | `bcryptjs`, `jsonwebtoken` (JWT) | Password hashing and Bearer token route protection |
| **Database** | Built-in `node:sqlite` (`DatabaseSync`) | Zero-config local relational database (`server/database.sqlite`) |
| **Metadata** | TMDB API v3 | Live movie/TV metadata, posters, cast, seasons & trailers |

---

## 📂 Project Structure

```text
movieshub-pro-full-scaffold/
├── server/                     # Express + SQLite backend
│   ├── middleware/auth.js          # JWT verification middleware
│   ├── routes/
│   │   ├── auth.js                 # /api/auth/register, /login, /me
│   │   ├── userData.js             # /api/user/bootstrap, profiles, watchlist, progress, likes
│   │   └── tmdb.js                 # /api/tmdb/* proxy with caching & retries
│   ├── db.js                       # SQLite schema & default profile seeding
│   ├── env.js                      # Loads server/.env configuration
│   ├── index.js                    # Express app entry point (port 5000)
│   └── .env.example                # Environment variable template
├── src/
│   ├── components/
│   │   ├── Banner.jsx              # Multi-slide hero spotlight & scroll-aware trailer
│   │   ├── ErrorBoundary.jsx       # Crash recovery boundary
│   │   ├── Footer.jsx              # Platform footer
│   │   ├── MediaModal.jsx          # Detail, cast, episodes & official trailer modal
│   │   ├── MovieCard.jsx           # Streaming card with Play, Watchlist, Info & resume tag
│   │   ├── Navbar.jsx              # Header navigation, genre menu, search & profile switcher
│   │   ├── ProfileSelect.jsx       # Multi-profile selector & editor
│   │   ├── ProtectedRoute.jsx      # Auth token route guard
│   │   ├── Row.jsx                 # Horizontal scrollable category carousel
│   │   └── Toast.jsx               # Toast notifications
│   ├── pages/
│   │   ├── Home.jsx                # Main streaming dashboard
│   │   ├── BrowseCategory.jsx      # Movies & TV Shows multi-column grids + Load More
│   │   ├── Popular.jsx             # Trending & upcoming charts
│   │   ├── Search.jsx              # Debounced multi-search page
│   │   ├── Watch.jsx               # Theater watch page, server bar & episode grid
│   │   ├── Watchlist.jsx           # Saved My List page with filters & sorting
│   │   ├── MovieDetails.jsx        # Full title detail page
│   │   └── Login.jsx               # Sign In & Create Account screen
│   ├── services/
│   │   ├── api.js                  # Axios client (uses /api/tmdb proxy in dev/configured prod)
│   │   ├── backend.js              # Backend auth & user-sync API client
│   │   ├── requests.js             # TMDB endpoint paths
│   │   └── storage.js              # Reactive cache + SQLite backend synchronization
│   ├── utils/
│   │   └── trailers.js             # Official trailer ranking & Shorts/Clips filter
│   ├── App.css                     # Velvet Cinema design system & responsive layouts
│   └── App.jsx                     # Router & ErrorBoundary configuration
├── docs/                       # Static build output for GitHub Pages
├── dist/                       # Vite production build output
├── vite.config.js              # Vite config with /api dev proxy & relative base
└── package.json                # Full-stack scripts (dev, server, build)
```

---

## 💻 Getting Started Locally

### 1. Clone the repository
```bash
git clone https://github.com/hetjani2102/netflix_clone.git
cd netflix_clone
```

### 2. Install dependencies
Requires **Node.js 22.5+** (built-in `node:sqlite`, tested on Node 24).
```bash
npm install
```

### 3. Configure backend environment
Copy `server/.env.example` to `server/.env` and add your TMDB v3 API key and a JWT secret:
```env
PORT=5000
JWT_SECRET=your_random_secret_key
TMDB_API_KEY=your_tmdb_v3_api_key
CORS_ORIGIN=http://localhost:5173
```

### 4. Start both Backend & Frontend
```bash
npm run dev
```
- **Frontend:** `http://localhost:5173`
- **Backend API:** `http://localhost:5000/api/health`

### 5. Build for production
```bash
npm run build
```

---

## ⚠️ Disclaimer

This project is built strictly for **educational and portfolio purposes**.
- All movie/TV show posters, titles, and metadata are provided by [The Movie Database (TMDB)](https://www.themoviedb.org/).
- The application does not host or distribute copyrighted video files on its servers; playback embeds external third-party public players and official YouTube trailers.

---

## 👤 Author

- **Het Jani** — [GitHub Profile](https://github.com/hetjani2102)
