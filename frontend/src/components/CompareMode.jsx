import React, { useEffect, useState } from "react";
import { apiRequest } from "../api/client";
import WeatherIcon from "./WeatherIcon";
import ErrorBanner from "./ErrorBanner";
import { formatSpeed, formatTemp, windDirectionLabel } from "../utils/units";

export default function CompareMode({ defaultLocation, unit, onWakeStatus }) {
  const [queryA, setQueryA] = useState(defaultLocation?.name || "London");
  const [queryB, setQueryB] = useState("Tokyo");
  const [dataA, setDataA] = useState(null);
  const [dataB, setDataB] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const fetchPair = async (locA, locB) => {
    if (!locA.trim() || !locB.trim()) return;
    setLoading(true);
    setError(null);
    try {
      const [curA, curB] = await Promise.all([
        apiRequest(`/weather/current?q=${encodeURIComponent(locA.trim())}`, { onWakeStatus }),
        apiRequest(`/weather/current?q=${encodeURIComponent(locB.trim())}`, { onWakeStatus }),
      ]);
      const [aqiA, aqiB] = await Promise.all([
        apiRequest(`/weather/air-quality?lat=${curA.location.lat}&lon=${curA.location.lon}`),
        apiRequest(`/weather/air-quality?lat=${curB.location.lat}&lon=${curB.location.lon}`),
      ]);
      setDataA({ ...curA, aqi: aqiA });
      setDataB({ ...curB, aqi: aqiB });
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPair(queryA, queryB);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSubmit = (e) => {
    e.preventDefault();
    fetchPair(queryA, queryB);
  };

  const tempDiff =
    dataA && dataB
      ? Math.abs(dataA.current.temperature_c - dataB.current.temperature_c)
      : null;

  return (
    <div>
      <section className="card" style={{ marginBottom: 18 }}>
        <h2 className="card-title">Compare Two Locations Side by Side</h2>
        <form className="search-form" onSubmit={handleSubmit}>
          <div className="form-field" style={{ flex: 1 }}>
            <label htmlFor="compare-loc-a">Location A</label>
            <input
              id="compare-loc-a"
              type="text"
              className="form-input"
              value={queryA}
              onChange={(e) => setQueryA(e.target.value)}
              placeholder="e.g. London or 51.50, -0.12"
            />
          </div>
          <div className="form-field" style={{ flex: 1 }}>
            <label htmlFor="compare-loc-b">Location B</label>
            <input
              id="compare-loc-b"
              type="text"
              className="form-input"
              value={queryB}
              onChange={(e) => setQueryB(e.target.value)}
              placeholder="e.g. Tokyo or 10001"
            />
          </div>
          <div style={{ display: "flex", alignItems: "flex-end" }}>
            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading ? "Comparing..." : "Compare"}
            </button>
          </div>
        </form>
      </section>

      <ErrorBanner error={error} onRetry={() => fetchPair(queryA, queryB)} />

      {dataA && dataB && (
        <div className="banner banner-info" role="status">
          <span>
            <strong>Temperature Difference:</strong>{" "}
            {unit === "F" ? `${(tempDiff * 1.8).toFixed(1)}°F` : `${tempDiff.toFixed(1)}°C`} —{" "}
            <strong>
              {dataA.current.temperature_c >= dataB.current.temperature_c
                ? dataA.location.name
                : dataB.location.name}
            </strong>{" "}
            is warmer right now.
          </span>
        </div>
      )}

      <div className="compare-grid">
        {[dataA, dataB].map((item, idx) => (
          <section key={idx} className="card" aria-label={`Comparison location ${idx + 1}`}>
            {!item ? (
              <div className="skeleton" style={{ height: 220 }} />
            ) : (
              <>
                <h3 style={{ margin: "0 0 4px" }}>{item.location.display_name}</h3>
                <p style={{ margin: "0 0 14px", fontSize: "0.82rem", color: "var(--text-muted)" }}>
                  {item.current.timezone} &bull; {item.location.lat.toFixed(2)},{" "}
                  {item.location.lon.toFixed(2)}
                </p>

                <div className="current-main" style={{ marginBottom: 14 }}>
                  <WeatherIcon
                    code={item.current.weather_code}
                    isDay={item.current.is_day}
                    size={64}
                    label={item.current.condition}
                  />
                  <div className="temp-display" style={{ fontSize: "2.4rem" }}>
                    {formatTemp(item.current.temperature_c, unit, 1)}
                  </div>
                  <div>
                    <div style={{ fontWeight: 700 }}>{item.current.condition}</div>
                    <div style={{ fontSize: "0.84rem", color: "var(--text-secondary)" }}>
                      Feels like {formatTemp(item.current.feels_like_c, unit, 1)}
                    </div>
                  </div>
                </div>

                <div className="metrics-grid" style={{ gridTemplateColumns: "repeat(2, 1fr)" }}>
                  <div className="metric-box">
                    <div className="metric-label">Humidity</div>
                    <div className="metric-value">{item.current.humidity ?? "—"}%</div>
                  </div>
                  <div className="metric-box">
                    <div className="metric-label">Wind</div>
                    <div className="metric-value">
                      {formatSpeed(item.current.wind_speed_kmh, unit)}
                    </div>
                    <div style={{ fontSize: "0.72rem", color: "var(--text-muted)" }}>
                      {windDirectionLabel(item.current.wind_direction_deg)}
                    </div>
                  </div>
                  <div className="metric-box">
                    <div className="metric-label">UV Index</div>
                    <div className="metric-value">
                      {item.current.uv_index !== null && item.current.uv_index !== undefined
                        ? Number(item.current.uv_index).toFixed(1)
                        : "—"}
                    </div>
                  </div>
                  <div className="metric-box">
                    <div className="metric-label">Air Quality</div>
                    <div className="metric-value">
                      US AQI {item.aqi?.us_aqi ?? "—"} ({item.aqi?.category || "—"})
                    </div>
                  </div>
                </div>
              </>
            )}
          </section>
        ))}
      </div>
    </div>
  );
}
