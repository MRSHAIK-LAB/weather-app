import React from "react";

export default function ErrorBanner({ error, onRetry, onDismiss }) {
  if (!error) return null;

  return (
    <div className="banner banner-error" role="alert">
      <div>
        <strong>{error.error || "Something went wrong"}:</strong>{" "}
        <span>{error.detail || error.message}</span>
      </div>
      <div style={{ display: "flex", gap: 8 }}>
        {onRetry && (
          <button type="button" className="btn btn-sm btn-primary" onClick={onRetry}>
            Retry
          </button>
        )}
        {onDismiss && (
          <button type="button" className="btn btn-sm" onClick={onDismiss}>
            Dismiss
          </button>
        )}
      </div>
    </div>
  );
}
