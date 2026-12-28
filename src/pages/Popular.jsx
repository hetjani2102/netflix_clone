import React from "react";
import { Sparkles } from "lucide-react";
import Navbar from "../components/Navbar";
import Row from "../components/Row";
import Footer from "../components/Footer";
import ToastContainer from "../components/Toast";
import requests from "../services/requests";

function Popular() {
  return (
    <div className="ott_popular_page">
      <Navbar />
      <ToastContainer />

      <header className="category_editorial_header">
        <div className="category_editorial_top">
          <div className="category_title_lead">
            <div className="category_icon_tile tone_crimson" aria-hidden="true">
              <Sparkles size={24} />
            </div>
            <div className="category_title_copy">
              <h1>New &amp; Popular</h1>
              <p>
                Explore what everyone is watching right now, top weekly charts, and upcoming hits.
              </p>
            </div>
          </div>
        </div>
      </header>

      <div className="ott_rows_container">
        <Row
          title="Top 10 Movies This Week"
          fetchUrl={requests.fetchTrendingMovies}
          explorePath="/movies"
          isTop10={true}
        />

        <Row
          title="Top 10 TV Shows This Week"
          fetchUrl={requests.fetchTrendingTV}
          explorePath="/tv"
          isTop10={true}
        />

        <Row
          title="Worth the Wait (Upcoming Blockbusters)"
          fetchUrl={requests.fetchUpcoming}
          explorePath="/movies"
          isLarge={true}
        />

        <Row
          title="Popular On The Air Series"
          fetchUrl={requests.fetchOnTheAirTV}
          explorePath="/tv"
          isBackdrop={true}
        />

        <Row
          title="Global Top Rated"
          fetchUrl={requests.fetchTopRated}
          explorePath="/movies"
        />
      </div>

      <Footer />
    </div>
  );
}

export default Popular;
