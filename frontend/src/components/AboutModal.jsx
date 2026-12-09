import React, { useEffect } from "react";
import { PM_ACCELERATOR_LINKEDIN, PM_ACCELERATOR_TEXT } from "./Footer";

export default function AboutModal({ isOpen, onClose }) {
  useEffect(() => {
    if (!isOpen) return undefined;
    const handleKey = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="modal-backdrop"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="modal-panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby="about-pma-title"
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            marginBottom: 12,
          }}
        >
          <h2 id="about-pma-title" style={{ margin: 0, fontSize: "1.2rem" }}>
            About PM Accelerator
          </h2>
          <button
            type="button"
            className="btn btn-sm"
            onClick={onClose}
            aria-label="Close About PM Accelerator modal"
          >
            Close
          </button>
        </div>

        <p style={{ marginTop: 0, color: "var(--text-secondary)" }}>
          {PM_ACCELERATOR_TEXT}
        </p>

        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: 10,
            marginTop: 14,
            marginBottom: 16,
          }}
        >
          <a
            className="btn btn-primary btn-sm"
            href={PM_ACCELERATOR_LINKEDIN}
            target="_blank"
            rel="noopener noreferrer"
          >
            Product Manager Accelerator (LinkedIn)
          </a>
          <a
            className="btn btn-sm"
            href="https://www.youtube.com/c/drnancyli"
            target="_blank"
            rel="noopener noreferrer"
          >
            YouTube: @drnancyli
          </a>
          <a
            className="btn btn-sm"
            href="https://www.instagram.com/drnancyli"
            target="_blank"
            rel="noopener noreferrer"
          >
            Instagram: @drnancyli
          </a>
        </div>

        <div
          style={{
            padding: 12,
            borderRadius: "var(--radius-sm)",
            background: "var(--surface-muted)",
            border: "1px solid var(--border)",
            fontSize: "0.86rem",
          }}
        >
          <strong>Developer:</strong> SHAIK CHARAN
          <br />
          <strong>Scope:</strong> Tech Assessment 1 (Frontend) &amp; Tech Assessment 2 (Backend)
        </div>
      </div>
    </div>
  );
}
