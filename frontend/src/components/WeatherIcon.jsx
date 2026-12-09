import React from "react";

export default function WeatherIcon({
  code = 0,
  isDay = true,
  windSpeed = 0,
  size = 64,
  label = "Weather icon",
}) {
  const c = Number(code);
  const isClear = c === 0 || c === 1;
  const isPartlyCloudy = c === 2;
  const isOvercast = c === 3;
  const isFog = c === 45 || c === 48;
  const isRain = (c >= 51 && c <= 67) || (c >= 80 && c <= 82);
  const isSnow = (c >= 71 && c <= 77) || c === 85 || c === 86;
  const isStorm = c >= 95;
  const showWind = Number(windSpeed || 0) >= 28;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      role="img"
      aria-label={label}
      className="weather-icon-anim"
      style={{ flexShrink: 0 }}
    >
      <defs>
        <linearGradient id="sunGrad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#fef08a" />
          <stop offset="55%" stopColor="#fde047" />
          <stop offset="100%" stopColor="#f59e0b" />
        </linearGradient>
        <linearGradient id="cloudGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="100%" stopColor="#cbd5e1" />
        </linearGradient>
        <linearGradient id="stormCloudGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#94a3b8" />
          <stop offset="100%" stopColor="#475569" />
        </linearGradient>
      </defs>

      {/* Sun */}
      {(isClear || isPartlyCloudy) && isDay && (
        <g>
          <circle
            cx={isPartlyCloudy ? 23 : 32}
            cy={isPartlyCloudy ? 23 : 32}
            r={isPartlyCloudy ? 14 : 18}
            fill="rgba(250, 204, 21, 0.26)"
          />
          <circle
            cx={isPartlyCloudy ? 23 : 32}
            cy={isPartlyCloudy ? 23 : 32}
            r={isPartlyCloudy ? 10 : 13}
            fill="url(#sunGrad)"
          />
          <g
            className="icon-sun-rays"
            style={{
              transformOrigin: `${isPartlyCloudy ? 23 : 32}px ${isPartlyCloudy ? 23 : 32}px`,
            }}
          >
            {[0, 45, 90, 135, 180, 225, 270, 315].map((angle) => {
              const cx = isPartlyCloudy ? 23 : 32;
              const cy = isPartlyCloudy ? 23 : 32;
              const r1 = isPartlyCloudy ? 13 : 17;
              const r2 = isPartlyCloudy ? 16 : 22;
              const rad = (angle * Math.PI) / 180;
              return (
                <line
                  key={angle}
                  x1={cx + Math.cos(rad) * r1}
                  y1={cy + Math.sin(rad) * r1}
                  x2={cx + Math.cos(rad) * r2}
                  y2={cy + Math.sin(rad) * r2}
                  stroke="#f59e0b"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                />
              );
            })}
          </g>
        </g>
      )}

      {/* Moon & Stars */}
      {(isClear || isPartlyCloudy) && !isDay && (
        <g>
          <circle cx="32" cy="32" r="18" fill="rgba(226, 232, 240, 0.16)" />
          <path
            d={
              isPartlyCloudy
                ? "M25 14a10 10 0 1 0 11 14 8 8 0 1 1-11-14z"
                : "M35 15a16 16 0 1 0 15 21 13 13 0 1 1-15-21z"
            }
            fill="#e2e8f0"
          />
          <circle className="icon-star-pulse" cx="44" cy="18" r="1.8" fill="#fde047" />
          <circle className="icon-star-pulse" cx="20" cy="20" r="1.4" fill="#fde047" />
        </g>
      )}

      {/* Cloud base */}
      {(isPartlyCloudy || isOvercast || isRain || isSnow || isStorm) && (
        <g className="icon-cloud-drift">
          <path
            d="M19 43h26a9 9 0 0 0 1.4-17.9A12 12 0 0 0 23 23a10 10 0 0 0-4 20z"
            fill={isStorm ? "url(#stormCloudGrad)" : "url(#cloudGrad)"}
            stroke={isStorm ? "#475569" : "#94a3b8"}
            strokeWidth="1.2"
          />
        </g>
      )}

      {/* Fog */}
      {isFog && (
        <g className="icon-cloud-drift" stroke="#94a3b8" strokeWidth="3.5" strokeLinecap="round">
          <line x1="14" y1="24" x2="50" y2="24" />
          <line x1="10" y1="32" x2="54" y2="32" />
          <line x1="16" y1="40" x2="48" y2="40" />
          <line x1="20" y1="48" x2="44" y2="48" />
        </g>
      )}

      {/* Raindrops */}
      {isRain && (
        <g className="icon-rain-fall" stroke="#38bdf8" strokeWidth="2.8" strokeLinecap="round">
          <line x1="23" y1="47" x2="20" y2="55" />
          <line x1="33" y1="47" x2="30" y2="56" />
          <line x1="43" y1="47" x2="40" y2="55" />
        </g>
      )}

      {/* Snowflakes */}
      {isSnow && (
        <g className="icon-snow-fall" stroke="#38bdf8" strokeWidth="1.6" strokeLinecap="round">
          {[22, 33, 44].map((sx, idx) => {
            const sy = idx === 1 ? 54 : 50;
            return (
              <g key={sx} transform={`translate(${sx}, ${sy})`}>
                <line x1="0" y1="-3.5" x2="0" y2="3.5" />
                <line x1="-3" y1="-1.8" x2="3" y2="1.8" />
                <line x1="-3" y1="1.8" x2="3" y2="-1.8" />
              </g>
            );
          })}
        </g>
      )}

      {/* Lightning */}
      {isStorm && (
        <polygon
          className="icon-bolt-flash"
          points="33,38 26,50 32,50 29,59 41,46 34,46"
          fill="#facc15"
        />
      )}

      {/* Swirling Wind Lines */}
      {showWind && (
        <g className="icon-cloud-drift" stroke="#60a5fa" strokeWidth="2" strokeLinecap="round" fill="none">
          <path d="M8 50 H36 C40 50 40 44 35 44" />
          <path d="M12 56 H46 C50 56 50 61 45 61" />
        </g>
      )}
    </svg>
  );
}
