import React from "react";
import { getExtremeAlerts } from "../utils/wearAdvice";

export default function WeatherAlertBanner({ current, todayForecast }) {
  const alerts = getExtremeAlerts(current, todayForecast);
  if (alerts.length === 0) return null;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 8, marginBottom: 16 }}>
      {alerts.map((alert, idx) => (
        <div
          key={idx}
          role="status"
          className={`banner ${alert.severity === "danger" ? "banner-error" : "banner-warning"}`}
          style={{ marginBottom: 0 }}
        >
          <div>
            <strong>{alert.title}:</strong> <span>{alert.message}</span>
          </div>
        </div>
      ))}
    </div>
  );
}
