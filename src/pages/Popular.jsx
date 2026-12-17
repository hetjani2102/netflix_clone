import React from "react";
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

      <div className="popular_page_header">
        <h1>New & Popular</h1>
        <p>Explore what everyone is watching right now, plus upcoming releases worth waiting for.</p>
      </div>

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
