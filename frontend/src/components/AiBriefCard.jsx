import React from "react";

export default function AiBriefCard({ brief, loading }) {
  if (loading) {
    return (
      <section className="card" aria-label="AI Weather Brief loading">
        <h3 className="card-title">AI Weather Brief</h3>
        <div className="skeleton" style={{ height: 90 }} />
      </section>
    );
  }

  if (!brief) return null;

  return (
    <section className="card" aria-label="AI Weather Brief">
      <div className="card-title">
        <span>AI Weather Brief</span>
        <span
          className="chip"
          style={{ cursor: "default", fontSize: "0.72rem" }}
          title="Generated on backend"
        >
          {brief.provider === "anthropic" ? "Claude AI" : "Smart Rule Brief"}
        </span>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 10, fontSize: "0.9rem" }}>
        <p style={{ margin: 0 }}>{brief.summary}</p>
        <div
          style={{
            padding: "9px 12px",
            borderRadius: "var(--radius-sm)",
            background: "var(--accent-soft)",
          }}
        >
          <strong>Packing Advice:</strong> {brief.packing_advice}
        </div>
        <div
          style={{
            padding: "9px 12px",
            borderRadius: "var(--radius-sm)",
            background: "var(--surface-muted)",
            border: "1px solid var(--border)",
          }}
        >
          <strong>Travel Tips:</strong> {brief.travel_tips}
        </div>
      </div>
    </section>
  );
}
