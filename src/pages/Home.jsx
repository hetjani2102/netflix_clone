import React, { useState, useEffect } from "react";
import Navbar from "../components/Navbar";
import Banner from "../components/Banner";
import Row from "../components/Row";
import MediaModal from "../components/MediaModal";
import ProfileSelect from "../components/ProfileSelect";
import Footer from "../components/Footer";
import ToastContainer from "../components/Toast";
import requests from "../services/requests";
import {
  getContinueWatching,
  getActiveProfile,
} from "../services/storage";

function Home() {
  const [selectedMedia, setSelectedMedia] = useState(null);
  const [continueWatchingList, setContinueWatchingList] = useState([]);
  const [showProfileSelect, setShowProfileSelect] = useState(false);
  const [currentProfile, setCurrentProfile] = useState(getActiveProfile());

  useEffect(() => {
    setContinueWatchingList(getContinueWatching());
    const handleUpdate = () => setContinueWatchingList(getContinueWatching());
    const handleProfileSessionReset = () => setShowProfileSelect(true);
    const handleProfileUpdated = () => setCurrentProfile(getActiveProfile());

    window.addEventListener("continueWatchingUpdated", handleUpdate);
    window.addEventListener("profileSessionReset", handleProfileSessionReset);
    window.addEventListener("profileUpdated", handleProfileUpdated);

    return () => {
      window.removeEventListener("continueWatchingUpdated", handleUpdate);
      window.removeEventListener("profileSessionReset", handleProfileSessionReset);
      window.removeEventListener("profileUpdated", handleProfileUpdated);
    };
  }, []);

  // If user explicitly triggers switch profile modal
  if (showProfileSelect) {
    return (
      <>
        <ToastContainer />
        <ProfileSelect onProfileSelected={() => setShowProfileSelect(false)} />
      </>
    );
  }

  return (
    <div className="ott_home_page">
      <Navbar onSwitchProfile={() => setShowProfileSelect(true)} />
      <ToastContainer />

      <Banner
        onOpenModal={setSelectedMedia}
        isPaused={Boolean(selectedMedia)}
      />

      <div className="ott_rows_container">
        {/* Continue Watching for Active User */}
        {continueWatchingList.length > 0 && (
          <Row
            title="Continue Watching"
            customItems={continueWatchingList}
            isBackdrop={true}
            isContinueWatching={true}
            onOpenModal={setSelectedMedia}
          />
        )}

        {/* Global Chart-Toppers */}
        <Row
          title="Top 10 Movies Today"
          fetchUrl={requests.fetchTrendingMovies}
          explorePath="/movies"
          isTop10={true}
          onOpenModal={setSelectedMedia}
        />

        {/* Top 10 TV Shows */}
        <Row
          title="Top 10 Series This Week"
          fetchUrl={requests.fetchTrendingTV}
          explorePath="/tv"
          isTop10={true}
          onOpenModal={setSelectedMedia}
        />

        <Row
          title="Premieres & Trending Now"
          fetchUrl={requests.fetchTrending}
          explorePath="/popular"
          isLarge={true}
          onOpenModal={setSelectedMedia}
        />

        <Row
          title="Critically Acclaimed Masterpieces"
          fetchUrl={requests.fetchTopRated}
          explorePath="/movies"
          onOpenModal={setSelectedMedia}
        />

        <Row
          title="Adrenaline & Action Blockbusters"
          fetchUrl={requests.fetchActionMovies}
          explorePath="/movies?genre=28"
          onOpenModal={setSelectedMedia}
        />

        <Row
          title="Binge-Worthy Premium Dramas"
          fetchUrl={requests.fetchDramaTV}
          explorePath="/tv?genre=18"
          isBackdrop={true}
          onOpenModal={setSelectedMedia}
        />

        <Row
          title="Sci-Fi & Cyberpunk Universes"
          fetchUrl={requests.fetchSciFiMovies}
          explorePath="/movies?genre=878"
          onOpenModal={setSelectedMedia}
        />

        <Row
          title="Smart & Hilarious Comedies"
          fetchUrl={requests.fetchComedyMovies}
          explorePath="/movies?genre=35"
          onOpenModal={setSelectedMedia}
        />

        <Row
          title="Chilling Horrors & Dark Thrillers"
          fetchUrl={requests.fetchHorrorMovies}
          explorePath="/movies?genre=27"
          onOpenModal={setSelectedMedia}
        />

        <Row
          title="Deep Romances & Connections"
          fetchUrl={requests.fetchRomanceMovies}
          explorePath="/movies?genre=10749"
          onOpenModal={setSelectedMedia}
        />

        <Row
          title="Eye-Opening Docuseries"
          fetchUrl={requests.fetchDocumentaries}
          explorePath="/movies?genre=99"
          onOpenModal={setSelectedMedia}
        />
      </div>

      {/* Media Modal */}
      {selectedMedia && (
        <MediaModal
          media={selectedMedia}
          onClose={() => setSelectedMedia(null)}
          onSelectMedia={(newMedia) => setSelectedMedia(newMedia)}
        />
      )}

      {/* Global OTT Footer */}
      <Footer />
    </div>
  );
}

export default Home;