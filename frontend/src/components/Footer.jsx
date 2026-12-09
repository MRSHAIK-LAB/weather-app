import React from "react";

export const PM_ACCELERATOR_TEXT =
  "Product Manager Accelerator is a mentoring and training program, led by Dr. Nancy Li, that guides people into product management, with a special focus on building web-based GenAI products. It combines mentorship with hands-on experience in cutting-edge technologies, and shares free training content on YouTube (youtube.com/c/drnancyli) and Instagram (@drnancyli).";

export const PM_ACCELERATOR_LINKEDIN =
  "https://www.linkedin.com/school/pmaccelerator/";

const SCENE_OPTIONS = [
  { id: "auto", label: "Auto" },
  { id: "clear-day", label: "Clear" },
  { id: "clear-night", label: "Night" },
  { id: "cloudy", label: "Cloudy" },
  { id: "rain", label: "Rain" },
  { id: "storm", label: "Storm" },
  { id: "snow", label: "Snow" },
  { id: "fog", label: "Fog" },
];

export default function Footer({
  onOpenAbout,
  scenePreview,
  onChangeScenePreview,
  windSpeed,
  onChangeWindSpeed,
  intensity,
  onChangeIntensity,
}) {
  return (
    <footer className="site-footer">
      <div className="container footer-grid">
        <div style={{ maxWidth: "700px" }}>
          <p style={{ margin: "0 0 6px", fontWeight: 700, color: "var(--text-primary)" }}>
            About PM Accelerator
          </p>
          <p style={{ margin: "0 0 8px" }}>{PM_ACCELERATOR_TEXT}</p>
          <p style={{ margin: 0 }}>
            LinkedIn:{" "}
            <a
              href={PM_ACCELERATOR_LINKEDIN}
              target="_blank"
              rel="noopener noreferrer"
            >
              Product Manager Accelerator
            </a>{" "}
            &bull;{" "}
            <button
              type="button"
              className="btn btn-sm"
              style={{ padding: "2px 8px", marginLeft: 4 }}
              onClick={onOpenAbout}
            >
              View Details
            </button>
          </p>
        </div>

        <div className="footer-controls-col">
          <p style={{ margin: 0, fontWeight: 700, color: "var(--text-primary)" }}>
            Developer: SHAIK CHARAN
          </p>

          <div className="scene-preview-bar" role="group" aria-label="Preview weather scene">
            <span className="scene-preview-label">Preview scene</span>
            <div className="scene-pill-group">
              {SCENE_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  className={`scene-pill ${scenePreview === opt.id ? "active" : ""}`}
                  aria-pressed={scenePreview === opt.id}
                  onClick={() => onChangeScenePreview(opt.id)}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="demo-sliders">
            <label className="slider-field" htmlFor="demo-wind-slider">
              <span>Wind: {Math.round(windSpeed)} km/h</span>
              <input
                id="demo-wind-slider"
                type="range"
                min="0"
                max="80"
                step="1"
                value={Math.round(windSpeed)}
                onChange={(e) => onChangeWindSpeed(Number(e.target.value))}
              />
            </label>
            <label className="slider-field" htmlFor="demo-intensity-slider">
              <span>Intensity: {Math.round(intensity * 100)}%</span>
              <input
                id="demo-intensity-slider"
                type="range"
                min="20"
                max="100"
                step="5"
                value={Math.round(intensity * 100)}
                onChange={(e) => onChangeIntensity(Number(e.target.value) / 100)}
              />
            </label>
          </div>
        </div>
      </div>
    </footer>
  );
}
