export function getWeatherScene(code, isDay = true) {
  if (code === null || code === undefined) {
    return "home";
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

export function getWeatherTheme(code, isDay = true) {
  return `weather-${getWeatherScene(code, isDay)}`;
}
