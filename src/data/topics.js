import { Flame, Compass, Clapperboard, Smile, Ghost, Heart } from "lucide-react";
import { API_KEY } from "../services/requests";

export const STREAM_TOPICS = [
  {
    slug: "action",
    title: "Action & Thrillers",
    sub: "View Movies",
    tone: "teal",
    accent: "#ef4444",
    accentGlow: "rgba(239, 68, 68, 0.32)",
    Icon: Flame,
    tagline:
      "High-octane blockbusters, tactical heists, martial arts, and edge-of-your-seat espionage thrillers.",
    defaultMediaType: "movie",
    movieGenreId: 28,
    tvGenreId: 10759,
    curatedRows: [
      {
        title: "Top 10 Action Blockbusters",
        fetchUrl: `/discover/movie?api_key=${API_KEY}&with_genres=28&sort_by=popularity.desc`,
        explorePath: "/movies?genre=28",
        isTop10: true,
      },
      {
        title: "Adrenaline & Spy Thrillers",
        fetchUrl: `/discover/movie?api_key=${API_KEY}&with_genres=53,28&sort_by=vote_count.desc`,
        explorePath: "/movies?genre=53",
        isBackdrop: true,
      },
      {
        title: "Action & Adventure Series",
        fetchUrl: `/discover/tv?api_key=${API_KEY}&with_genres=10759&sort_by=popularity.desc`,
        explorePath: "/tv?genre=10759",
      },
    ],
  },
  {
    slug: "scifi",
    title: "Sci-Fi & Future",
    sub: "View Movies",
    tone: "ocean",
    accent: "#0ea5e9",
    accentGlow: "rgba(14, 165, 233, 0.32)",
    Icon: Compass,
    tagline:
      "Interstellar epics, cyberpunk futures, artificial intelligence, and mind-bending time-travel worlds.",
    defaultMediaType: "movie",
    movieGenreId: 878,
    tvGenreId: 10765,
    curatedRows: [
      {
        title: "Top 10 Sci-Fi Worlds",
        fetchUrl: `/discover/movie?api_key=${API_KEY}&with_genres=878&sort_by=popularity.desc`,
        explorePath: "/movies?genre=878",
        isTop10: true,
      },
      {
        title: "Space Odysseys & Dystopia",
        fetchUrl: `/discover/movie?api_key=${API_KEY}&with_genres=878,12&sort_by=vote_count.desc`,
        explorePath: "/movies?genre=878",
        isBackdrop: true,
      },
      {
        title: "Sci-Fi & Fantasy Series",
        fetchUrl: `/discover/tv?api_key=${API_KEY}&with_genres=10765&sort_by=popularity.desc`,
        explorePath: "/tv?genre=10765",
      },
    ],
  },
  {
    slug: "drama",
    title: "Binge Dramas",
    sub: "View Series",
    tone: "indigo",
    accent: "#6366f1",
    accentGlow: "rgba(99, 102, 241, 0.32)",
    Icon: Clapperboard,
    tagline:
      "Prestige television, gripping crime sagas, character-driven stories, and acclaimed dramatic cinema.",
    defaultMediaType: "tv",
    movieGenreId: 18,
    tvGenreId: 18,
    curatedRows: [
      {
        title: "Top 10 Binge Drama Series",
        fetchUrl: `/discover/tv?api_key=${API_KEY}&with_genres=18&sort_by=popularity.desc`,
        explorePath: "/tv?genre=18",
        isTop10: true,
      },
      {
        title: "Crime & Mystery Dramas",
        fetchUrl: `/discover/tv?api_key=${API_KEY}&with_genres=80,18&sort_by=vote_count.desc`,
        explorePath: "/tv?genre=80",
        isBackdrop: true,
      },
      {
        title: "Acclaimed Drama Films",
        fetchUrl: `/discover/movie?api_key=${API_KEY}&with_genres=18&sort_by=vote_count.desc`,
        explorePath: "/movies?genre=18",
      },
    ],
  },
  {
    slug: "comedy",
    title: "Smart Comedy",
    sub: "View Movies",
    tone: "amber",
    accent: "#f59e0b",
    accentGlow: "rgba(245, 158, 11, 0.32)",
    Icon: Smile,
    tagline:
      "Sharp wit, feel-good buddy comedies, satire, and laugh-out-loud sitcoms for every mood.",
    defaultMediaType: "movie",
    movieGenreId: 35,
    tvGenreId: 35,
    curatedRows: [
      {
        title: "Top 10 Comedy Favorites",
        fetchUrl: `/discover/movie?api_key=${API_KEY}&with_genres=35&sort_by=popularity.desc`,
        explorePath: "/movies?genre=35",
        isTop10: true,
      },
      {
        title: "Action-Comedy & Buddy Hits",
        fetchUrl: `/discover/movie?api_key=${API_KEY}&with_genres=35,28&sort_by=vote_count.desc`,
        explorePath: "/movies?genre=35",
        isBackdrop: true,
      },
      {
        title: "Comedy Series & Sitcoms",
        fetchUrl: `/discover/tv?api_key=${API_KEY}&with_genres=35&sort_by=popularity.desc`,
        explorePath: "/tv?genre=35",
      },
    ],
  },
  {
    slug: "horror",
    title: "Horror & Dark",
    sub: "View Movies",
    tone: "crimson",
    accent: "#e11d48",
    accentGlow: "rgba(225, 29, 72, 0.34)",
    Icon: Ghost,
    tagline:
      "Chilling supernatural nightmares, slasher classics, psychological dread, and dark mystery series.",
    defaultMediaType: "movie",
    movieGenreId: 27,
    tvGenreId: 9648,
    curatedRows: [
      {
        title: "Top 10 Horror Picks",
        fetchUrl: `/discover/movie?api_key=${API_KEY}&with_genres=27&sort_by=popularity.desc`,
        explorePath: "/movies?genre=27",
        isTop10: true,
      },
      {
        title: "Psychological & Survival Dread",
        fetchUrl: `/discover/movie?api_key=${API_KEY}&with_genres=27,53&sort_by=vote_count.desc`,
        explorePath: "/movies?genre=27",
        isBackdrop: true,
      },
      {
        title: "Dark Mystery Series",
        fetchUrl: `/discover/tv?api_key=${API_KEY}&with_genres=9648&sort_by=popularity.desc`,
        explorePath: "/tv?genre=9648",
      },
    ],
  },
  {
    slug: "romance",
    title: "Romance Stories",
    sub: "View Movies",
    tone: "rose",
    accent: "#db2777",
    accentGlow: "rgba(219, 39, 119, 0.32)",
    Icon: Heart,
    tagline:
      "Sweeping love stories, timeless romantic comedies, heartfelt dramas, and global romance hits.",
    defaultMediaType: "movie",
    movieGenreId: 10749,
    tvGenreId: 18,
    curatedRows: [
      {
        title: "Top 10 Romance Picks",
        fetchUrl: `/discover/movie?api_key=${API_KEY}&with_genres=10749&sort_by=popularity.desc`,
        explorePath: "/movies?genre=10749",
        isTop10: true,
      },
      {
        title: "Feel-Good Rom-Coms",
        fetchUrl: `/discover/movie?api_key=${API_KEY}&with_genres=10749,35&sort_by=vote_count.desc`,
        explorePath: "/movies?genre=10749",
        isBackdrop: true,
      },
      {
        title: "Emotional Drama Series",
        fetchUrl: `/discover/tv?api_key=${API_KEY}&with_genres=18&sort_by=vote_count.desc`,
        explorePath: "/tv?genre=18",
      },
    ],
  },
];

export function getTopicBySlug(slug) {
  return STREAM_TOPICS.find((t) => t.slug === slug) || STREAM_TOPICS[0];
}
