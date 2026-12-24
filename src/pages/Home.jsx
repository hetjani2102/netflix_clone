import React, { useState, useEffect } from "react";
import { Globe } from "lucide-react";
import Navbar from "../components/Navbar";
import Banner from "../components/Banner";
import Row from "../components/Row";
import Footer from "../components/Footer";
import ToastContainer from "../components/Toast";
import requests from "../services/requests";
import { STREAM_LANGUAGES, buildHomeFilteredUrl } from "../utils/languages";
import { getContinueWatching } from "../services/storage";

const HOME_QUICK_FILTERS = [
  { id: "trending", label: "All Trending", fetchUrl: requests.fetchTrending, explorePath: "/popular", mediaType: "movie" },
  { id: "movies", label: "Movies", fetchUrl: requests.fetchPopular, explorePath: "/movies", mediaType: "movie" },
  { id: "tv", label: "TV Series", fetchUrl: requests.fetchPopularTV, explorePath: "/tv", mediaType: "tv" },
  { id: "action", label: "Action", fetchUrl: requests.fetchActionMovies, explorePath: "/movies?genre=28", mediaType: "movie", genreId: 28 },
  { id: "scifi", label: "Sci-Fi", fetchUrl: requests.fetchSciFiMovies, explorePath: "/movies?genre=878", mediaType: "movie", genreId: 878 },
  { id: "drama", label: "Drama", fetchUrl: requests.fetchDramaTV, explorePath: "/tv?genre=18", mediaType: "tv", genreId: 18 },
  { id: "comedy", label: "Comedy", fetchUrl: requests.fetchComedyMovies, explorePath: "/movies?genre=35", mediaType: "movie", genreId: 35 },
  { id: "thriller", label: "Thriller", fetchUrl: requests.fetchThrillerMovies, explorePath: "/movies?genre=53", mediaType: "movie", genreId: 53 },
  { id: "horror", label: "Horror", fetchUrl: requests.fetchHorrorMovies, explorePath: "/movies?genre=27", mediaType: "movie", genreId: 27 },
];

function Home() {
  const [continueWatchingList, setContinueWatchingList] = useState([]);
  const [activeFilterId, setActiveFilterId] = useState("trending");
  const [activeLang, setActiveLang] = useState("all");

  useEffect(() => {
    setContinueWatchingList(getContinueWatching());
    const handleUpdate = () => setContinueWatchingList(getContinueWatching());

    window.addEventListener("continueWatchingUpdated", handleUpdate);

    return () => {
      window.removeEventListener("continueWatchingUpdated", handleUpdate);
    };
  }, []);

  const activeFilter =
    HOME_QUICK_FILTERS.find((f) => f.id === activeFilterId) || HOME_QUICK_FILTERS[0];
  const activeLangObj =
    STREAM_LANGUAGES.find((l) => l.code === activeLang) || STREAM_LANGUAGES[0];
  const spotlightFetchUrl = buildHomeFilteredUrl({
    filter: activeFilter,
    langCode: activeLang,
  });
  const baseExplorePath =
    activeLang !== "all" && activeFilter.id === "trending" ? "/movies" : activeFilter.explorePath;
  const spotlightExplorePath =
    activeLang !== "all"
      ? `${baseExplorePath}${baseExplorePath.includes("?") ? "&" : "?"}lang=${activeLang}`
      : activeFilter.explorePath;

  return (
    <div className="ott_home_page">
      <Navbar />
      <ToastContainer />

      <Banner />

      <div className="ott_rows_container">
        {/* Quick Channel, Genre & Language Filter Bar */}
        <section className="home_filter_section" aria-label="Quick genre and language filter">
          <div className="home_quick_filters">
            {HOME_QUICK_FILTERS.map((filter) => (
              <button
                key={filter.id}
                type="button"
                className={`home_filter_chip ${activeFilterId === filter.id ? "active" : ""}`}
                onClick={() => setActiveFilterId(filter.id)}
              >
                {filter.label}
              </button>
            ))}
          </div>

          <div className="home_lang_filters" aria-label="Language filter">
            <span className="home_lang_label">
              <Globe size={14} /> Language
            </span>
            <div className="home_lang_pills">
              {STREAM_LANGUAGES.map((lang) => (
                <button
                  key={lang.code}
                  type="button"
                  className={`home_lang_chip ${activeLang === lang.code ? "active" : ""}`}
                  onClick={() => setActiveLang(lang.code)}
                >
                  {lang.label}
                </button>
              ))}
            </div>
          </div>

          <Row
            title={
              activeLang !== "all"
                ? `${activeLangObj.label} ${
                    activeFilter.id === "trending" ? "Movies" : activeFilter.label
                  }`
                : activeFilter.id === "trending"
                ? "Premieres & Trending Now"
                : `${activeFilter.label} Picks`
            }
            fetchUrl={spotlightFetchUrl}
            explorePath={spotlightExplorePath}
            isLarge={true}
          />
        </section>
        {/* Continue Watching for Active User */}
        {continueWatchingList.length > 0 && (
          <Row
            title="Continue Watching"
            customItems={continueWatchingList}
            isBackdrop={true}
            isContinueWatching={true}
          />
        )}

        {/* Global Chart-Toppers */}
        <Row
          title="Top 10 Movies Today"
          fetchUrl={requests.fetchTrendingMovies}
          explorePath="/movies"
          isTop10={true}
        />

        {/* Top 10 TV Shows */}
        <Row
          title="Top 10 Series This Week"
          fetchUrl={requests.fetchTrendingTV}
          explorePath="/tv"
          isTop10={true}
        />

        <Row
          title="Critically Acclaimed Masterpieces"
          fetchUrl={requests.fetchTopRated}
          explorePath="/movies"
        />

        <Row
          title="Adrenaline & Action Blockbusters"
          fetchUrl={requests.fetchActionMovies}
          explorePath="/movies?genre=28"
        />

        <Row
          title="Binge-Worthy Premium Dramas"
          fetchUrl={requests.fetchDramaTV}
          explorePath="/tv?genre=18"
          isBackdrop={true}
        />

        <Row
          title="Sci-Fi & Cyberpunk Universes"
          fetchUrl={requests.fetchSciFiMovies}
          explorePath="/movies?genre=878"
        />

        <Row
          title="Smart & Hilarious Comedies"
          fetchUrl={requests.fetchComedyMovies}
          explorePath="/movies?genre=35"
        />

        <Row
          title="Chilling Horrors & Dark Thrillers"
          fetchUrl={requests.fetchHorrorMovies}
          explorePath="/movies?genre=27"
        />

        <Row
          title="Deep Romances & Connections"
          fetchUrl={requests.fetchRomanceMovies}
          explorePath="/movies?genre=10749"
        />

        <Row
          title="Eye-Opening Docuseries"
          fetchUrl={requests.fetchDocumentaries}
          explorePath="/movies?genre=99"
        />
      </div>

      {/* Global OTT Footer */}
      <Footer />
    </div>
  );
}

export default Home;