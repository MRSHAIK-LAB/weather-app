import React from "react";
import WeatherIcon from "./WeatherIcon";
import { sceneToIconProps } from "../utils/wmo";

const FEATURE_TILES = [
  {
    title: "Live Forecast",
    desc: "5-day outlook and interactive 48-hour temperature & rain charts.",
    icon: (
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
        <circle cx="12" cy="12" r="4" />
        <path d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32 1.41 1.41M2 12h2m16 0h2M4.93 19.07l1.41-1.41m11.32-11.32 1.41-1.41" />
      </svg>
    ),
  },
  {
    title: "Air Quality",
    desc: "Real-time US & EU AQI, PM2.5, PM10, and tailored health guidance.",
    icon: (
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
        <path d="M9.59 4.59A2 2 0 1 1 11 8H2m10.59 11.41A2 2 0 1 0 14 16H2m15.73-8.27A2.5 2.5 0 1 1 19.5 12H2" />
      </svg>
    ),
  },
  {
    title: "Rain Radar",
    desc: "Interactive OpenStreetMap with toggleable RainViewer live radar.",
    icon: (
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
        <path d="M12 22s8-4 8-10a8 8 0 1 0-16 0c0 6 8 10 8 10z" />
        <circle cx="12" cy="12" r="3" />
      </svg>
    ),
  },
  {
    title: "Travel Videos",
    desc: "Location travel guides alongside AI-powered packing briefings.",
    icon: (
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
        <rect x="2" y="5" width="20" height="14" rx="3" />
        <polygon points="10,9 16,12 10,15" fill="currentColor" stroke="none" />
      </svg>
    ),
  },
];

export default function HomeHero({
  popularCities,
  onQuickSearch,
  scene = "clear-day",
  windSpeed = 14,
}) {
  const iconProps = sceneToIconProps(scene);

  return (
    <div className="home-hero-stack">
      <section className="card hero-card" aria-label="Welcome">
        <div className="hero-content">
          <div className="hero-icon-badge">
            <WeatherIcon
              code={iconProps.code}
              isDay={iconProps.isDay}
              windSpeed={windSpeed}
              size={104}
              label={`Animated ${scene} weather icon`}
            />
          </div>

          <div className="hero-text">
            <h2 className="hero-title">Real-Time Global Weather &amp; Travel Intelligence</h2>
            <p className="hero-subtitle">
              Search any city, postal/zip code, landmark, address, or GPS coordinates (e.g.{" "}
              <code>12.97, 77.59</code> or <code>12.97N 77.59E</code>) to explore live conditions,
              air quality, rain radar, travel videos, and AI weather briefings.
            </p>

            <div className="quick-chips">
              <span style={{ fontSize: "0.82rem", fontWeight: 700, color: "var(--text-muted)" }}>
                Try searching:
              </span>
              {popularCities.map((city) => (
                <button
                  key={city}
                  type="button"
                  className="chip"
                  onClick={() => onQuickSearch(city)}
                >
                  {city}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="feature-tiles-grid" aria-label="Platform highlights">
        {FEATURE_TILES.map((tile) => (
          <article key={tile.title} className="card feature-tile">
            <div className="feature-tile-icon">{tile.icon}</div>
            <h3 className="feature-tile-title">{tile.title}</h3>
            <p className="feature-tile-desc">{tile.desc}</p>
          </article>
        ))}
      </section>
    </div>
  );
}
