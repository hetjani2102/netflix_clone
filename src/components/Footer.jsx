import React from "react";
import { Link } from "react-router-dom";
import { ChevronUp } from "lucide-react";
import BrandLogo from "./BrandLogo";

export default function Footer() {
  return (
    <footer className="ott_footer">
      <div className="ott_footer_content">
        <div className="footer_top_row">
          <div className="footer_brand_block">
            <Link to="/home" className="ott_logo_link" aria-label="VeloxPlay Home">
              <BrandLogo />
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
            © {new Date().getFullYear()} VeloxPlay • Movie &amp; TV metadata provided by TMDB.
          </p>
          <button
            type="button"
            className="footer_scroll_top_btn"
            onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
            aria-label="Scroll to top"
            title="Back to top"
          >
            <ChevronUp size={18} />
          </button>
        </div>
      </div>
    </footer>
  );
}
