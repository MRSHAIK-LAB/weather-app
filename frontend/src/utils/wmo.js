export function getWeatherScene(code, isDay = true, theme = "light") {
  if (code === null || code === undefined) {
    if (theme === "dark") {
      return "clear-night";
    }
    const hour = new Date().getHours();
    return hour < 6 || hour >= 19 ? "clear-night" : "clear-day";
  }

  const c = Number(code);
  if (c === 0 || c === 1) {
    return isDay ? "clear-day" : "clear-night";
  }
  if (c === 2 || c === 3) {
    return "cloudy";
  }
  if (c === 45 || c === 48) {
    return "fog";
  }
  if ((c >= 51 && c <= 67) || (c >= 80 && c <= 82)) {
    return "rain";
  }
  if ((c >= 71 && c <= 77) || c === 85 || c === 86) {
    return "snow";
  }
  if (c >= 95) {
    return "storm";
  }
  return isDay ? "clear-day" : "clear-night";
}

export function getWeatherTheme(code, isDay = true, theme = "light") {
  return `weather-${getWeatherScene(code, isDay, theme)}`;
}

export function getFoliageSeason(tempC, scene) {
  if (scene === "snow") return "snow";
  if (tempC === null || tempC === undefined) return "summer";
  const t = Number(tempC);
  if (t <= 4) return "winter";
  if (t <= 14) return "autumn";
  return "summer";
}

export function sceneToIconProps(scene) {
  switch (scene) {
    case "clear-night":
      return { code: 0, isDay: false };
    case "cloudy":
      return { code: 3, isDay: true };
    case "rain":
      return { code: 63, isDay: true };
    case "storm":
      return { code: 95, isDay: true };
    case "snow":
      return { code: 73, isDay: true };
    case "fog":
      return { code: 45, isDay: true };
    case "clear-day":
    default:
      return { code: 2, isDay: true };
  }
}
