import React, { useState, useEffect, useRef } from "react";
import { Link, NavLink, useNavigate, useLocation } from "react-router-dom";
import {
  Search,
  ChevronDown,
  Sparkles,
  Zap,
  Compass,
  Film,
  ShieldAlert,
  Globe,
  Smile,
  Flame,
  Heart,
  Home as HomeIcon,
  Tv,
  Bookmark,
} from "lucide-react";
import SearchSuggestions from "./SearchSuggestions";
import BrandLogo from "./BrandLogo";

const HEADER_CATEGORIES = [
  { name: "Action & Thrillers", path: "/topic/action", tag: "Popular", icon: Zap },
  { name: "Sci-Fi & Future", path: "/topic/scifi", tag: "4K UHD", icon: Compass },
  { name: "Binge Dramas", path: "/topic/drama", tag: "Series", icon: ShieldAlert },
  { name: "Smart Comedy", path: "/topic/comedy", tag: "Laughs", icon: Smile },
  { name: "Horror & Dark", path: "/topic/horror", tag: "Dark", icon: Flame },
  { name: "Romance Stories", path: "/topic/romance", tag: "Stories", icon: Heart },
  { name: "Animation & Anime", path: "/movies?genre=16", tag: "Family", icon: Film },
  { name: "Docuseries & Nature", path: "/movies?genre=99", tag: "Reality", icon: Globe },
  { name: "Spotlight Hits", path: "/popular", tag: "Trending", icon: Sparkles },
];

function Navbar() {
  const [isScrolled, setIsScrolled] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [suggestionsOpen, setSuggestionsOpen] = useState(false);
  const [categoriesOpen, setCategoriesOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navigate = useNavigate();
  const location = useLocation();
  const isCategoryRoute =
    location.pathname.startsWith("/topic") ||
    ((location.pathname === "/movies" || location.pathname === "/tv") &&
      location.search.includes("genre="));
  const searchInputRef = useRef(null);
  const searchContainerRef = useRef(null);
  const categoriesRef = useRef(null);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 40);
    };
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (categoriesRef.current && !categoriesRef.current.contains(e.target)) {
        setCategoriesOpen(false);
      }
      if (searchContainerRef.current && !searchContainerRef.current.contains(e.target)) {
        setSuggestionsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/search?q=${encodeURIComponent(searchQuery.trim())}`);
      setSearchOpen(false);
      setSuggestionsOpen(false);
    }
  };

  return (
    <>
      <nav className={`ott_navbar ${isScrolled ? "scrolled" : ""} ${searchOpen ? "mobile_search_active" : ""}`}>
      <div className="navbar_left">
        <Link to="/home" className="ott_logo_link" aria-label="VeloxPlay Home">
          <BrandLogo />
        </Link>

        <div className="ott_nav_links">
          <NavLink to="/home" className={({ isActive }) => (isActive ? "nav_item active" : "nav_item")}>
            Home
          </NavLink>
          <NavLink to="/tv" className={({ isActive }) => (isActive ? "nav_item active" : "nav_item")}>
            TV Shows
          </NavLink>
          <NavLink to="/movies" className={({ isActive }) => (isActive ? "nav_item active" : "nav_item")}>
            Movies
          </NavLink>
          <NavLink to="/popular" className={({ isActive }) => (isActive ? "nav_item active" : "nav_item")}>
            New &amp; Popular
          </NavLink>

          <div className="nav_categories_wrapper" ref={categoriesRef}>
            <button
              type="button"
              className={`nav_item nav_categories_btn ${
                categoriesOpen || isCategoryRoute ? "active" : ""
              }`}
              onClick={() => setCategoriesOpen(!categoriesOpen)}
            >
              <span>Categories</span>
              <ChevronDown size={14} className={`chevron ${categoriesOpen ? "rotate" : ""}`} />
            </button>

            {categoriesOpen && (
              <div className="categories_dropdown_menu">
                <div className="categories_dropdown_header">
                  <span>Browse by Channel &amp; Genre</span>
                </div>
                <div className="categories_dropdown_grid">
                  {HEADER_CATEGORIES.map((cat) => {
                    const Icon = cat.icon;
                    return (
                      <Link
                        key={cat.name}
                        to={cat.path}
                        className="category_dropdown_item"
                        onClick={() => setCategoriesOpen(false)}
                      >
                        <div className="cat_item_icon_box">
                          <Icon size={16} />
                        </div>
                        <div className="cat_item_text">
                          <span className="cat_item_name">{cat.name}</span>
                          <span className="cat_item_tag">{cat.tag}</span>
                        </div>
                      </Link>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          <NavLink to="/watchlist" className={({ isActive }) => (isActive ? "nav_item active" : "nav_item")}>
            My List
          </NavLink>
        </div>
      </div>

      <div className="navbar_right">
        {/* Search Bar with Live Suggestions */}
        <div
          className={`ott_search_container always_visible ${searchOpen ? "open" : ""}`}
          ref={searchContainerRef}
        >
          <button
            type="button"
            className="search_toggle_btn"
            onClick={() => {
              setSearchOpen(true);
              setSuggestionsOpen(true);
              setTimeout(() => searchInputRef.current?.focus(), 100);
            }}
            aria-label="Search"
          >
            <Search size={18} />
          </button>
          <form onSubmit={handleSearchSubmit}>
            <input
              ref={searchInputRef}
              type="text"
              className="search_input"
              placeholder="Search movies, series..."
              value={searchQuery}
              autoComplete="off"
              spellCheck={false}
              onFocus={() => {
                setSearchOpen(true);
                setSuggestionsOpen(true);
              }}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setSearchOpen(true);
                setSuggestionsOpen(true);
              }}
              onKeyDown={(e) => {
                if (e.key === "Escape") {
                  setSuggestionsOpen(false);
                  if (!searchQuery) setSearchOpen(false);
                }
              }}
              onBlur={() => {
                setTimeout(() => {
                  setSuggestionsOpen(false);
                  if (!searchQuery) setSearchOpen(false);
                }, 260);
              }}
            />
          </form>

          <SearchSuggestions
            query={searchQuery}
            isOpen={suggestionsOpen}
            align="right"
            onSelectItem={(item) => {
              setSuggestionsOpen(false);
              setSearchOpen(false);
              navigate(`/movie/${item.id}/${item.media_type}`);
            }}
            onViewAll={() => {
              setSuggestionsOpen(false);
              setSearchOpen(false);
              navigate(`/search?q=${encodeURIComponent(searchQuery.trim())}`);
            }}
          />
        </div>

        {/* Mobile Hamburger */}
        <button
          type="button"
          className="mobile_hamburger"
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          aria-label="Menu"
        >
          <span className="bar" />
          <span className="bar" />
          <span className="bar" />
        </button>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="mobile_nav_drawer">
          <NavLink to="/home" onClick={() => setMobileMenuOpen(false)}>Home</NavLink>
          <NavLink to="/tv" onClick={() => setMobileMenuOpen(false)}>TV Shows</NavLink>
          <NavLink to="/movies" onClick={() => setMobileMenuOpen(false)}>Movies</NavLink>
          <NavLink to="/popular" onClick={() => setMobileMenuOpen(false)}>New &amp; Popular</NavLink>
          <NavLink to="/watchlist" onClick={() => setMobileMenuOpen(false)}>My List</NavLink>

          <div className="mobile_categories_group">
            <span className="mobile_cat_title">Categories:</span>
            {HEADER_CATEGORIES.map((cat) => (
              <Link
                key={cat.name}
                to={cat.path}
                className="mobile_cat_link"
                onClick={() => setMobileMenuOpen(false)}
              >
                {cat.name}
              </Link>
            ))}
          </div>
        </div>
      )}
    </nav>

      {/* Mobile Bottom Tab Navigation (sibling of nav so backdrop-filter does not trap fixed bottom) */}
      <div className="mobile_bottom_nav" role="navigation" aria-label="Mobile navigation">
        <NavLink to="/home" className={({ isActive }) => `mobile_tab_item ${isActive ? "active" : ""}`}>
          <HomeIcon size={19} />
          <span>Home</span>
        </NavLink>
        <NavLink to="/movies" className={({ isActive }) => `mobile_tab_item ${isActive ? "active" : ""}`}>
          <Film size={19} />
          <span>Movies</span>
        </NavLink>
        <NavLink to="/tv" className={({ isActive }) => `mobile_tab_item ${isActive ? "active" : ""}`}>
          <Tv size={19} />
          <span>TV</span>
        </NavLink>
        <NavLink to="/search" className={({ isActive }) => `mobile_tab_item ${isActive ? "active" : ""}`}>
          <Search size={19} />
          <span>Search</span>
        </NavLink>
        <NavLink to="/watchlist" className={({ isActive }) => `mobile_tab_item ${isActive ? "active" : ""}`}>
          <Bookmark size={19} />
          <span>My List</span>
        </NavLink>
      </div>
    </>
  );
}

export default Navbar;
