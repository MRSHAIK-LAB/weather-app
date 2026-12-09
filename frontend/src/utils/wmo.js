export function getWeatherTheme(code, isDay = true) {
  const c = Number(code ?? 0);
  if (c === 0 || c === 1) {
    return isDay ? "weather-clear-day" : "weather-clear-night";
  }
  if (c === 2 || c === 3) {
    return "weather-cloudy";
  }
  if (c === 45 || c === 48) {
    return "weather-fog";
  }
  if ((c >= 51 && c <= 67) || (c >= 80 && c <= 82)) {
    return "weather-rain";
  }
  if ((c >= 71 && c <= 77) || c === 85 || c === 86) {
    return "weather-snow";
  }
  if (c >= 95) {
    return "weather-storm";
  }
  return isDay ? "weather-clear-day" : "weather-clear-night";
}
