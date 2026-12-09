import React, { useEffect, useRef, useState } from "react";
import { apiRequest } from "../api/client";

export default function SearchBar({
  onSearchQuery,
  onSelectLocation,
  onUseMyLocation,
  favorites,
  recentSearches,
  onRemoveFavorite,
  loading,
}) {
  const [input, setInput] = useState("");
  const [suggestions, setSuggestions] = useState([]);
  const [showDropdown, setShowDropdown] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [geoLoading, setGeoLoading] = useState(false);
  const wrapRef = useRef(null);

  useEffect(() => {
    const handleOutside = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) {
        setShowDropdown(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  useEffect(() => {
    const q = input.trim();
    if (q.length < 2) {
      setSuggestions([]);
      setShowDropdown(false);
      return undefined;
    }

    const timer = setTimeout(async () => {
      try {
        const res = await apiRequest(`/geocode?q=${encodeURIComponent(q)}`, {
          retries: 0,
          timeoutMs: 8000,
        });
        const items = res?.results || [];
        setSuggestions(items);
        setShowDropdown(items.length > 0);
        setActiveIndex(-1);
      } catch {
        setSuggestions([]);
      }
    }, 320);

    return () => clearTimeout(timer);
  }, [input]);

  const handleSubmit = (e) => {
    e.preventDefault();
    const q = input.trim();
    if (!q) return;
    setShowDropdown(false);
    onSearchQuery(q);
  };

  const handlePickSuggestion = (loc) => {
    setInput(loc.display_name || loc.name);
    setShowDropdown(false);
    onSelectLocation(loc);
  };

  const handleKeyDown = (e) => {
    if (!showDropdown || suggestions.length === 0) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((prev) => (prev + 1) % suggestions.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((prev) => (prev <= 0 ? suggestions.length - 1 : prev - 1));
    } else if (e.key === "Enter" && activeIndex >= 0) {
      e.preventDefault();
      handlePickSuggestion(suggestions[activeIndex]);
    } else if (e.key === "Escape") {
      setShowDropdown(false);
    }
  };

  const handleGeoClick = () => {
    setGeoLoading(true);
    onUseMyLocation(() => setGeoLoading(false));
  };

  return (
    <section className="card search-section" aria-label="Location search">
      <form className="search-form" onSubmit={handleSubmit}>
        <div className="search-input-wrap" ref={wrapRef}>
          <label htmlFor="weather-search-input" className="sr-only">
            Search city, postal code, landmark, address, or GPS coordinates
          </label>
          <input
            id="weather-search-input"
            type="text"
            className="search-input"
            placeholder="Search city, zip/postal code, landmark, or coordinates (e.g. 12.97, 77.59)..."
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            onFocus={() => suggestions.length > 0 && setShowDropdown(true)}
            role="combobox"
            aria-expanded={showDropdown}
            aria-autocomplete="list"
            aria-controls="location-autocomplete-listbox"
          />

          {showDropdown && suggestions.length > 0 && (
            <ul
              id="location-autocomplete-listbox"
              role="listbox"
              className="autocomplete-list"
            >
              {suggestions.map((loc, idx) => (
                <li key={`${loc.lat}-${loc.lon}-${idx}`} role="option" aria-selected={idx === activeIndex}>
                  <button
                    type="button"
                    className={`autocomplete-item ${idx === activeIndex ? "active" : ""}`}
                    onClick={() => handlePickSuggestion(loc)}
                  >
                    <span>
                      <strong>{loc.name}</strong>
                      {loc.admin1 ? `, ${loc.admin1}` : ""}
                      {loc.country ? `, ${loc.country}` : ""}
                    </span>
                    <span style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>
                      {loc.lat.toFixed(2)}, {loc.lon.toFixed(2)}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="search-actions">
          <button type="submit" className="btn btn-primary" disabled={loading || !input.trim()}>
            {loading ? "Loading..." : "Search"}
          </button>
          <button
            type="button"
            className="btn"
            onClick={handleGeoClick}
            disabled={loading || geoLoading}
          >
            {geoLoading ? "Locating..." : "Use my location"}
          </button>
        </div>
      </form>

      {(favorites.length > 0 || recentSearches.length > 0) && (
        <div className="quick-chips">
          {favorites.length > 0 && (
            <>
              <span style={{ fontSize: "0.76rem", fontWeight: 700, color: "var(--text-muted)" }}>
                Favorites:
              </span>
              {favorites.map((fav) => (
                <span key={`${fav.lat}-${fav.lon}`} className="chip">
                  <button
                    type="button"
                    style={{ border: "none", background: "transparent", padding: 0, cursor: "pointer" }}
                    onClick={() => onSelectLocation(fav)}
                  >
                    ★ {fav.name}
                  </button>
                  <button
                    type="button"
                    className="chip-remove"
                    aria-label={`Remove ${fav.name} from favorites`}
                    onClick={() => onRemoveFavorite(fav)}
                  >
                    ×
                  </button>
                </span>
              ))}
            </>
          )}

          {recentSearches.length > 0 && (
            <>
              <span style={{ fontSize: "0.76rem", fontWeight: 700, color: "var(--text-muted)" }}>
                Recent:
              </span>
              {recentSearches.map((rec) => (
                <button
                  key={rec.label}
                  type="button"
                  className="chip"
                  onClick={() =>
                    rec.lat !== undefined ? onSelectLocation(rec) : onSearchQuery(rec.label)
                  }
                >
                  {rec.label}
                </button>
              ))}
            </>
          )}
        </div>
      )}
    </section>
  );
}
