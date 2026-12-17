import React, { useState } from "react";
import { Globe, Shield, PhoneCall } from "lucide-react";
import { showToast } from "./Toast";

function Footer() {
  const [language, setLanguage] = useState("en");
  const [serviceCode, setServiceCode] = useState(null);

  const generateServiceCode = () => {
    const code = `${Math.floor(100 + Math.random() * 900)}-${Math.floor(100 + Math.random() * 900)}`;
    setServiceCode(code);
    showToast(`Service Diagnostic Code: ${code}`, "info");
  };

  const handleLangChange = (e) => {
    setLanguage(e.target.value);
    showToast("Language updated to " + e.target.options[e.target.selectedIndex].text, "info");
  };

  return (
    <footer className="ott_footer">
      <div className="ott_footer_content">
        <p className="footer_contact">
          Questions? Call{" "}
          <a href="tel:0008009191694" className="footer_phone">
            000-800-919-1694 (Toll Free)
          </a>
        </p>

        <div className="footer_links_grid">
          <ul className="footer_column">
            <li><button type="button" onClick={() => showToast("FAQ section coming soon", "info")}>FAQ</button></li>
            <li><button type="button" onClick={() => showToast("Investor Relations", "info")}>Investor Relations</button></li>
            <li><button type="button" onClick={() => showToast("Privacy Policy", "info")}>Privacy</button></li>
            <li><button type="button" onClick={() => showToast("Connection Speed: Optimal HD", "success")}>Speed Test</button></li>
          </ul>

          <ul className="footer_column">
            <li><button type="button" onClick={() => showToast("Help Centre", "info")}>Help Centre</button></li>
            <li><button type="button" onClick={() => showToast("Careers at MoviesHub", "info")}>Jobs</button></li>
            <li><button type="button" onClick={() => showToast("Cookie Preferences saved", "info")}>Cookie Preferences</button></li>
            <li><button type="button" onClick={() => showToast("Legal Notices", "info")}>Legal Notices</button></li>
          </ul>

          <ul className="footer_column">
            <li><button type="button" onClick={() => showToast("Account Settings", "info")}>Account</button></li>
            <li><button type="button" onClick={() => showToast("Watch on Web, TV & Mobile", "info")}>Ways to Watch</button></li>
            <li><button type="button" onClick={() => showToast("Corporate Information", "info")}>Corporate Information</button></li>
            <li><button type="button" onClick={() => showToast("MoviesHub Pro Exclusives", "info")}>Only on MoviesHub</button></li>
          </ul>

          <ul className="footer_column">
            <li><button type="button" onClick={() => showToast("Media Centre", "info")}>Media Centre</button></li>
            <li><button type="button" onClick={() => showToast("Terms of Use", "info")}>Terms of Use</button></li>
            <li><button type="button" onClick={() => showToast("Contact Support", "info")}>Contact Us</button></li>
            <li><button type="button" onClick={() => showToast("Audio Description Supported", "info")}>Audio Description</button></li>
          </ul>
        </div>

        <div className="footer_controls_row">
          <div className="lang_select_box">
            <Globe size={16} className="globe_icon" />
            <select
              value={language}
              onChange={handleLangChange}
              className="lang_dropdown"
              aria-label="Language selector"
            >
              <option value="en">English</option>
              <option value="es">Español</option>
              <option value="fr">Français</option>
              <option value="de">Deutsch</option>
              <option value="hi">हिन्दी (Hindi)</option>
              <option value="ja">日本語 (Japanese)</option>
            </select>
          </div>

          <button className="service_code_btn" onClick={generateServiceCode}>
            {serviceCode ? `Service Code: ${serviceCode}` : "Service Code"}
          </button>
        </div>

        <p className="footer_copyright">
          © 2026 MoviesHub Pro Streaming Platform • Ultra HD 4K • Dolby Atmos Audio
        </p>
      </div>
    </footer>
  );
}

export default Footer;
