import React from "react";

export default function Header({
  activeTab,
  onTabChange,
  unit,
  onToggleUnit,
  theme,
  onToggleTheme,
  onOpenAbout,
}) {
  return (
    <header className="site-header">
      <div className="container header-inner">
        <div className="brand">
          <div className="brand-mark" aria-hidden="true">
            WX
          </div>
          <div>
            <h1 className="brand-title">AeroPulse Weather</h1>
            <p className="brand-sub">
              Developer: <strong>SHAIK CHARAN</strong> &bull; PM Accelerator
            </p>
          </div>
        </div>

        <nav className="header-nav" aria-label="Primary navigation">
          <div className="nav-tabs" role="tablist" aria-label="Views">
            {[
              { id: "dashboard", label: "Dashboard" },
              { id: "compare", label: "Compare (2)" },
              { id: "records", label: "Saved Records" },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={activeTab === tab.id}
                className={`nav-tab ${activeTab === tab.id ? "active" : ""}`}
                onClick={() => onTabChange(tab.id)}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="header-controls">
            <button
              type="button"
              className="btn btn-sm btn-pill"
              onClick={onOpenAbout}
              aria-label="About PM Accelerator"
            >
              About PM Accelerator
            </button>
            <button
              type="button"
              className="btn btn-sm btn-pill"
              onClick={onToggleUnit}
              aria-label={`Switch temperature unit to ${unit === "C" ? "Fahrenheit" : "Celsius"}`}
              title="Toggle °C / °F"
            >
              °{unit}
            </button>
            <button
              type="button"
              className="btn btn-sm btn-pill"
              onClick={onToggleTheme}
              aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}
              title="Toggle light/dark mode"
            >
              {theme === "dark" ? "Light" : "Dark"}
            </button>
          </div>
        </nav>
      </div>
    </header>
  );
}
