export function tempValue(tempC, unit) {
  if (tempC === null || tempC === undefined || Number.isNaN(Number(tempC))) {
    return null;
  }
  const n = Number(tempC);
  return unit === "F" ? Number(((n * 9) / 5 + 32).toFixed(1)) : Number(n.toFixed(1));
}

export function formatTemp(tempC, unit, decimals = 1) {
  if (tempC === null || tempC === undefined || Number.isNaN(Number(tempC))) {
    return "—";
  }
  const n = Number(tempC);
  const converted = unit === "F" ? (n * 9) / 5 + 32 : n;
  return `${converted.toFixed(decimals)}°${unit}`;
}

export function formatSpeed(kmh, unit) {
  if (kmh === null || kmh === undefined) return "—";
  const val = Number(kmh);
  if (unit === "F") {
    return `${(val * 0.621371).toFixed(1)} mph`;
  }
  return `${val.toFixed(1)} km/h`;
}

export function formatVisibility(meters, unit) {
  if (meters === null || meters === undefined) return "—";
  const m = Number(meters);
  if (unit === "F") {
    return `${(m / 1609.34).toFixed(1)} mi`;
  }
  return `${(m / 1000).toFixed(1)} km`;
}

export function windDirectionLabel(deg) {
  if (deg === null || deg === undefined) return "—";
  const dirs = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];
  const idx = Math.round(((Number(deg) % 360) / 45)) % 8;
  return `${dirs[idx]} (${Math.round(Number(deg))}°)`;
}

export function formatPlaceTime(timezone) {
  try {
    return new Intl.DateTimeFormat("en-US", {
      timeZone: timezone || "UTC",
      weekday: "short",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date());
  } catch {
    return new Date().toLocaleString();
  }
}

export function formatClockOnly(isoString) {
  if (!isoString) return "—";
  const parts = isoString.split("T");
  return parts[1] ? parts[1].slice(0, 5) : isoString;
}

export function formatDayName(dateStr, index) {
  if (index === 0) return "Today";
  try {
    const [y, m, d] = dateStr.split("-").map(Number);
    const dt = new Date(Date.UTC(y, m - 1, d));
    return new Intl.DateTimeFormat("en-US", { weekday: "short", timeZone: "UTC" }).format(dt);
  } catch {
    return dateStr;
  }
}
