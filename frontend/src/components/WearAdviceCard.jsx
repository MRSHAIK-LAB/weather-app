import React from "react";
import { getWearAdvice } from "../utils/wearAdvice";

export default function WearAdviceCard({ current, todayForecast }) {
  const items = getWearAdvice(current, todayForecast);
  if (items.length === 0) return null;

  return (
    <section className="card" aria-label="What to wear and pack">
      <h3 className="card-title">What to Wear &amp; Pack</h3>
      <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        {items.map((item, idx) => (
          <div
            key={idx}
            style={{
              padding: "10px 12px",
              borderRadius: "var(--radius-sm)",
              background: "var(--surface-muted)",
              border: "1px solid var(--border)",
            }}
          >
            <div style={{ fontWeight: 700, fontSize: "0.9rem" }}>{item.title}</div>
            <div style={{ fontSize: "0.84rem", color: "var(--text-secondary)", marginTop: 2 }}>
              {item.detail}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
