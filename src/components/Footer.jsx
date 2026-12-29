import React from "react";
import { Link } from "react-router-dom";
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
        </div>

        <div className="footer_bottom_row">
          <p className="footer_copyright">
            © {new Date().getFullYear()} VeloxPlay • Movie &amp; TV metadata provided by TMDB.
          </p>
        </div>
      </div>
    </footer>
  );
}
