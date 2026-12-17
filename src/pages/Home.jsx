import React, { useState, useEffect } from "react";
import Navbar from "../components/Navbar";
import Banner from "../components/Banner";
import Row from "../components/Row";
import Footer from "../components/Footer";
import ToastContainer from "../components/Toast";
import requests from "../services/requests";
import { getContinueWatching } from "../services/storage";

function Home() {
  const [continueWatchingList, setContinueWatchingList] = useState([]);

  useEffect(() => {
    setContinueWatchingList(getContinueWatching());
    const handleUpdate = () => setContinueWatchingList(getContinueWatching());

    window.addEventListener("continueWatchingUpdated", handleUpdate);

    return () => {
      window.removeEventListener("continueWatchingUpdated", handleUpdate);
    };
  }, []);

  return (
    <div className="ott_home_page">
      <Navbar />
      <ToastContainer />

      <Banner />

      <div className="ott_rows_container">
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
          title="Premieres & Trending Now"
          fetchUrl={requests.fetchTrending}
          explorePath="/popular"
          isLarge={true}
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