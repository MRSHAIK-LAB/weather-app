import React from "react";
import WeatherIcon from "./WeatherIcon";
import {
  formatClockOnly,
  formatPlaceTime,
  formatSpeed,
  formatTemp,
  formatVisibility,
  windDirectionLabel,
} from "../utils/units";

export default function CurrentWeatherCard({
  location,
  alternatives,
  current,
  unit,
  isFavorite,
  onToggleFavorite,
  onPickAlternative,
}) {
  if (!location || !current) return null;

  const localTime = formatPlaceTime(current.timezone);

  return (
    <section className="card current-hero" aria-label="Current weather">
      {alternatives && alternatives.length > 0 && (
        <div className="banner banner-info" style={{ marginBottom: 0 }}>
          <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 8 }}>
            <strong>Did you mean?</strong>
            {alternatives.map((alt, idx) => (
              <button
                key={`${alt.lat}-${alt.lon}-${idx}`}
                type="button"
                className="chip"
                onClick={() => onPickAlternative(alt)}
              >
                {alt.display_name}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="current-header">
        <div>
          <h2 className="place-name">{location.display_name || location.name}</h2>
          <p className="place-meta">
            Local time: <strong>{localTime}</strong> ({current.timezone} &bull;{" "}
            {current.timezone_abbreviation})
          </p>
          <p className="place-meta">
            Coordinates: {location.lat.toFixed(4)}, {location.lon.toFixed(4)}
          </p>
        </div>
        <button
          type="button"
          className={`btn btn-sm ${isFavorite ? "btn-primary" : ""}`}
          onClick={() => onToggleFavorite(location)}
          aria-pressed={isFavorite}
        >
          {isFavorite ? "★ Favorited" : "☆ Save Favorite"}
        </button>
      </div>

      <div className="current-main">
        <div className="current-icon-halo">
          <WeatherIcon
            code={current.weather_code}
            isDay={current.is_day}
            windSpeed={current.wind_speed_kmh}
            size={96}
            label={`${current.condition} icon`}
          />
        </div>
        <div className="temp-display">{formatTemp(current.temperature_c, unit, 1)}</div>
        <div className="condition-block">
          <span className="condition-label">{current.condition}</span>
          <span className="feels-like">
            Feels like {formatTemp(current.feels_like_c, unit, 1)}
          </span>
        </div>
      </div>

      <div className="metrics-grid">
        <div className="metric-box">
          <div className="metric-label">Humidity</div>
          <div className="metric-value">
            {current.humidity !== null && current.humidity !== undefined
              ? `${current.humidity}%`
              : "—"}
          </div>
        </div>
        <div className="metric-box">
          <div className="metric-label">Wind</div>
          <div className="metric-value">
            {formatSpeed(current.wind_speed_kmh, unit)}
          </div>
          <div style={{ fontSize: "0.75rem", color: "var(--text-secondary)" }}>
            {windDirectionLabel(current.wind_direction_deg)}
          </div>
        </div>
        <div className="metric-box">
          <div className="metric-label">Pressure</div>
          <div className="metric-value">
            {current.pressure_hpa !== null && current.pressure_hpa !== undefined
              ? `${Math.round(current.pressure_hpa)} hPa`
              : "—"}
          </div>
        </div>
        <div className="metric-box">
          <div className="metric-label">Visibility</div>
          <div className="metric-value">{formatVisibility(current.visibility_m, unit)}</div>
        </div>
        <div className="metric-box">
          <div className="metric-label">UV Index</div>
          <div className="metric-value">
            {current.uv_index !== null && current.uv_index !== undefined
              ? Number(current.uv_index).toFixed(1)
              : "—"}
          </div>
        </div>
        <div className="metric-box">
          <div className="metric-label">Cloud Cover</div>
          <div className="metric-value">
            {current.cloud_cover !== null && current.cloud_cover !== undefined
              ? `${current.cloud_cover}%`
              : "—"}
          </div>
        </div>
        <div className="metric-box">
          <div className="metric-label">Sunrise</div>
          <div className="metric-value">{formatClockOnly(current.sunrise)}</div>
        </div>
        <div className="metric-box">
          <div className="metric-label">Sunset</div>
          <div className="metric-value">{formatClockOnly(current.sunset)}</div>
        </div>
      </div>
    </section>
  );
}
