import React from "react";

export default function AirQualityCard({ airQuality }) {
  if (!airQuality) return null;

  return (
    <section className="card" aria-label="Air quality index">
      <div className="card-title">
        <span>Air Quality</span>
        <span
          className="aqi-pill"
          style={{ backgroundColor: airQuality.color || "#64748b" }}
        >
          US AQI {airQuality.us_aqi ?? "—"} &bull; {airQuality.category}
        </span>
      </div>

      <p style={{ margin: "0 0 10px", fontSize: "0.88rem", color: "var(--text-secondary)" }}>
        {airQuality.health_note}
      </p>

      <div className="aqi-stats">
        <div className="metric-box">
          <div className="metric-label">PM2.5</div>
          <div className="metric-value">
            {airQuality.pm2_5 !== null && airQuality.pm2_5 !== undefined
              ? `${airQuality.pm2_5} µg/m³`
              : "—"}
          </div>
        </div>
        <div className="metric-box">
          <div className="metric-label">PM10</div>
          <div className="metric-value">
            {airQuality.pm10 !== null && airQuality.pm10 !== undefined
              ? `${airQuality.pm10} µg/m³`
              : "—"}
          </div>
        </div>
        <div className="metric-box">
          <div className="metric-label">EU AQI</div>
          <div className="metric-value">{airQuality.european_aqi ?? "—"}</div>
        </div>
        <div className="metric-box">
          <div className="metric-label">Ozone (O₃)</div>
          <div className="metric-value">
            {airQuality.ozone !== null && airQuality.ozone !== undefined
              ? `${airQuality.ozone} µg/m³`
              : "—"}
          </div>
        </div>
      </div>
    </section>
  );
}
