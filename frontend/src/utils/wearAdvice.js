export function getWearAdvice(current, todayForecast) {
  if (!current) return [];
  const temp = current.temperature_c;
  const feels = current.feels_like_c ?? temp;
  const wind = current.wind_speed_kmh ?? 0;
  const uv = current.uv_index ?? 0;
  const precipProb = todayForecast?.precipitation_probability_max ?? 0;
  const code = current.weather_code ?? 0;

  const items = [];

  if (feels >= 30) {
    items.push({
      title: "Light & Breathable",
      detail: "Wear loose cotton/linen clothing and stay hydrated.",
    });
  } else if (feels >= 20) {
    items.push({
      title: "Comfortable Casual",
      detail: "Short sleeves or a light shirt works great; keep a thin layer for evening.",
    });
  } else if (feels >= 10) {
    items.push({
      title: "Layered Outfit",
      detail: "Pair a long-sleeve base with a light jacket or cardigan.",
    });
  } else if (feels >= 0) {
    items.push({
      title: "Warm Outerwear",
      detail: "Wear a thermal layer, insulated jacket, and closed shoes.",
    });
  } else {
    items.push({
      title: "Heavy Cold Protection",
      detail: "Bundle up with a heavy winter coat, scarf, beanie, and gloves.",
    });
  }

  const isRainyCode = (code >= 51 && code <= 67) || (code >= 80 && code <= 82) || code >= 95;
  if (isRainyCode || precipProb >= 45 || (current.precipitation_mm ?? 0) > 0.2) {
    items.push({
      title: "Rain Gear",
      detail: "Pack an umbrella and water-resistant jacket or footwear.",
    });
  }

  if (uv >= 6) {
    items.push({
      title: "Sun & UV Shield",
      detail: `UV index is ${uv.toFixed(1)} — pack SPF 30+ sunscreen, sunglasses, and a cap.`,
    });
  }

  if (wind >= 30) {
    items.push({
      title: "Wind Protection",
      detail: "Breezy to windy outside; bring a windproof outer layer.",
    });
  }

  return items;
}

export function getExtremeAlerts(current, todayForecast) {
  if (!current) return [];
  const alerts = [];
  const temp = current.temperature_c;
  const wind = current.wind_speed_kmh ?? 0;
  const gusts = current.wind_gusts_kmh ?? 0;
  const precip = current.precipitation_mm ?? 0;
  const precipSum = todayForecast?.precipitation_sum_mm ?? 0;
  const code = current.weather_code ?? 0;
  const uv = current.uv_index ?? 0;

  if (temp >= 35) {
    alerts.push({
      severity: "danger",
      title: "Extreme Heat Advisory",
      message: `Temperature has reached ${temp.toFixed(1)}°C. Limit midday sun exposure and drink water frequently.`,
    });
  } else if (temp <= 0) {
    alerts.push({
      severity: "warning",
      title: "Freezing Temperature Alert",
      message: `Temperature is ${temp.toFixed(1)}°C. Watch for frost or icy surfaces.`,
    });
  }

  if (code >= 95 || precip >= 8 || precipSum >= 20) {
    alerts.push({
      severity: "danger",
      title: code >= 95 ? "Thunderstorm Warning" : "Heavy Rain Alert",
      message:
        code >= 95
          ? "Active thunderstorm conditions detected. Seek indoor shelter and monitor local advisories."
          : "Significant rainfall expected. Allow extra travel time and watch for localized pooling.",
    });
  }

  if (wind >= 40 || gusts >= 55) {
    alerts.push({
      severity: "warning",
      title: "High Wind Advisory",
      message: `Strong winds (${wind.toFixed(0)} km/h, gusts ${gusts.toFixed(0)} km/h). Secure loose outdoor items.`,
    });
  }

  if (uv >= 8) {
    alerts.push({
      severity: "warning",
      title: "Very High UV Index",
      message: `UV index is ${uv.toFixed(1)}. Wear sun protection if outdoors for more than 15 minutes.`,
    });
  }

  return alerts;
}
