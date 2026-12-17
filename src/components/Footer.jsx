import React from "react";
import { Link } from "react-router-dom";

export default function Footer() {
  return (
    <footer className="ott_footer">
      <div className="ott_footer_content">
        <div className="footer_top_row">
          <div className="footer_brand_block">
            <Link to="/home" className="footer_brand_logo">
              <span className="logo_text">MOVIES HUB</span>
              <span className="logo_pro_badge">PRO</span>
            </Link>
            <p className="footer_tagline">
              Stream movies and series seamlessly with multi-server playback.
            </p>
          </div>

          <nav className="footer_nav_links" aria-label="Footer navigation">
            <Link to="/home">Home</Link>
            <Link to="/movies">Movies</Link>
            <Link to="/tv">TV Shows</Link>
            <Link to="/popular">New &amp; Popular</Link>
            <Link to="/watchlist">My List</Link>
            <Link to="/search">Search</Link>
          </nav>
        </div>

        <div className="footer_bottom_row">
          <p className="footer_copyright">
            © {new Date().getFullYear()} MoviesHub Pro • Movie &amp; TV metadata provided by TMDB.
          </p>
        </div>
      </div>
    </footer>
  );
}
