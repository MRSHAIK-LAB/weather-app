import React from "react";
import WeatherIcon from "./WeatherIcon";
import { formatDayName, formatSpeed, formatTemp } from "../utils/units";

export default function ForecastList({ daily, unit }) {
  if (!daily || daily.length === 0) return null;

  return (
    <section className="card full-span" aria-label="5-day weather forecast">
      <h3 className="card-title">5-Day Forecast</h3>
      <div className="forecast-row">
        {daily.slice(0, 5).map((day, idx) => (
          <article key={day.date} className="forecast-day">
            <div className="forecast-day-name">{formatDayName(day.date, idx)}</div>
            <div style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>{day.date}</div>
            <WeatherIcon
              code={day.weather_code}
              isDay
              size={48}
              label={`${day.condition} on ${day.date}`}
            />
            <div style={{ fontSize: "0.82rem", fontWeight: 600 }}>{day.condition}</div>
            <div className="forecast-temps">
              {formatTemp(day.temp_max_c, unit, 0)}{" "}
              <span className="forecast-low">/ {formatTemp(day.temp_min_c, unit, 0)}</span>
            </div>
            <div className="forecast-sub">
              Rain: {day.precipitation_probability_max ?? 0}% &bull; Wind:{" "}
              {formatSpeed(day.wind_speed_max_kmh, unit)}
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
