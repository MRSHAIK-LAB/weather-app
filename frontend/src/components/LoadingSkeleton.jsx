import React from "react";

export default function LoadingSkeleton() {
  return (
    <div className="dashboard-grid" aria-busy="true" aria-label="Loading weather data">
      <div className="card">
        <div className="skeleton" style={{ height: 28, width: "55%", marginBottom: 12 }} />
        <div className="skeleton" style={{ height: 64, width: "40%", marginBottom: 18 }} />
        <div className="metrics-grid">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="skeleton" style={{ height: 58 }} />
          ))}
        </div>
      </div>
      <div className="card">
        <div className="skeleton" style={{ height: 24, width: "50%", marginBottom: 12 }} />
        <div className="skeleton" style={{ height: 140, marginBottom: 14 }} />
        <div className="skeleton" style={{ height: 120 }} />
      </div>
      <div className="card full-span">
        <div className="skeleton" style={{ height: 24, width: "30%", marginBottom: 12 }} />
        <div className="skeleton" style={{ height: 220 }} />
      </div>
    </div>
  );
}
