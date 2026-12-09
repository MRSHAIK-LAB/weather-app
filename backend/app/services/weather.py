import logging
from datetime import date, timedelta
from typing import Any, Dict, List, Optional, Tuple

from app.core.cache import api_cache
from app.core.config import get_settings
from app.core.exceptions import AppError
from app.core.http_client import fetch_json
from app.schemas.record import DailyTemperatureEntry
from app.schemas.weather import (
    AirQualityResponse,
    CurrentWeatherMetrics,
    CurrentWeatherResponse,
    DailyForecastItem,
    ForecastResponse,
    GeoLocation,
    HourlyForecastItem,
    MapInfoResponse,
)

logger = logging.getLogger(__name__)

OPEN_METEO_FORECAST_URL = "https://api.open-meteo.com/v1/forecast"
OPEN_METEO_ARCHIVE_URL = "https://archive-api.open-meteo.com/v1/archive"
OPEN_METEO_AQI_URL = "https://air-quality-api.open-meteo.com/v1/air-quality"
RAINVIEWER_MANIFEST_URL = "https://api.rainviewer.com/public/weather-maps.json"

WMO_CODES: Dict[int, str] = {
    0: "Clear sky",
    1: "Mainly clear",
    2: "Partly cloudy",
    3: "Overcast",
    45: "Fog",
    48: "Depositing rime fog",
    51: "Light drizzle",
    53: "Moderate drizzle",
    55: "Dense drizzle",
    56: "Light freezing drizzle",
    57: "Dense freezing drizzle",
    61: "Slight rain",
    63: "Moderate rain",
    65: "Heavy rain",
    66: "Light freezing rain",
    67: "Heavy freezing rain",
    71: "Slight snow fall",
    73: "Moderate snow fall",
    75: "Heavy snow fall",
    77: "Snow grains",
    80: "Slight rain showers",
    81: "Moderate rain showers",
    82: "Violent rain showers",
    85: "Slight snow showers",
    86: "Heavy snow showers",
    95: "Thunderstorm",
    96: "Thunderstorm with slight hail",
    99: "Thunderstorm with heavy hail",
}


def describe_wmo(code: Optional[int]) -> str:
    if code is None:
        return "Unknown"
    return WMO_CODES.get(int(code), f"Weather code {code}")


def _find_hourly_index(hourly_times: List[str], target_time: str) -> int:
    if not hourly_times:
        return -1
    hour_prefix = target_time[:13]  # YYYY-MM-DDTHH
    for idx, t in enumerate(hourly_times):
        if t.startswith(hour_prefix):
            return idx
    return 0


def _safe_idx(arr: Optional[List[Any]], idx: int) -> Any:
    if not arr or idx < 0 or idx >= len(arr):
        return None
    return arr[idx]


async def _fetch_forecast_bundle(lat: float, lon: float) -> Dict[str, Any]:
    cache_key = f"forecast_raw:{lat:.3f}:{lon:.3f}"
    cached = api_cache.get(cache_key)
    if cached is not None:
        return cached

    params = {
        "latitude": lat,
        "longitude": lon,
        "current": ",".join(
            [
                "temperature_2m",
                "relative_humidity_2m",
                "apparent_temperature",
                "is_day",
                "precipitation",
                "weather_code",
                "cloud_cover",
                "surface_pressure",
                "wind_speed_10m",
                "wind_direction_10m",
                "wind_gusts_10m",
            ]
        ),
        "hourly": ",".join(
            [
                "temperature_2m",
                "apparent_temperature",
                "precipitation_probability",
                "precipitation",
                "weather_code",
                "wind_speed_10m",
                "visibility",
                "uv_index",
                "is_day",
            ]
        ),
        "daily": ",".join(
            [
                "weather_code",
                "temperature_2m_max",
                "temperature_2m_min",
                "sunrise",
                "sunset",
                "uv_index_max",
                "precipitation_sum",
                "precipitation_probability_max",
                "wind_speed_10m_max",
            ]
        ),
        "forecast_days": 7,
        "timezone": "auto",
    }
    data = await fetch_json(
        OPEN_METEO_FORECAST_URL,
        params=params,
        service_name="Open-Meteo Forecast",
    )
    api_cache.set(cache_key, data, ttl_seconds=get_settings().CACHE_TTL_SECONDS)
    return data


async def get_current_weather(
    location: GeoLocation, alternatives: List[GeoLocation]
) -> CurrentWeatherResponse:
    data = await _fetch_forecast_bundle(location.lat, location.lon)
    current = data.get("current") or {}
    hourly = data.get("hourly") or {}
    daily = data.get("daily") or {}

    cur_time = current.get("time", "")
    hourly_times = hourly.get("time") or []
    h_idx = _find_hourly_index(hourly_times, cur_time)

    visibility_m = _safe_idx(hourly.get("visibility"), h_idx)
    uv_index = _safe_idx(hourly.get("uv_index"), h_idx)

    sunrises = daily.get("sunrise") or []
    sunsets = daily.get("sunset") or []
    w_code = int(current.get("weather_code", 0))

    metrics = CurrentWeatherMetrics(
        time=cur_time,
        timezone=data.get("timezone", location.timezone or "UTC"),
        timezone_abbreviation=data.get("timezone_abbreviation", "UTC"),
        utc_offset_seconds=int(data.get("utc_offset_seconds", 0)),
        temperature_c=float(current.get("temperature_2m", 0.0)),
        feels_like_c=float(current.get("apparent_temperature", current.get("temperature_2m", 0.0))),
        humidity=current.get("relative_humidity_2m"),
        wind_speed_kmh=current.get("wind_speed_10m"),
        wind_direction_deg=current.get("wind_direction_10m"),
        wind_gusts_kmh=current.get("wind_gusts_10m"),
        pressure_hpa=current.get("surface_pressure"),
        visibility_m=visibility_m,
        uv_index=uv_index,
        cloud_cover=current.get("cloud_cover"),
        precipitation_mm=current.get("precipitation"),
        weather_code=w_code,
        condition=describe_wmo(w_code),
        is_day=bool(current.get("is_day", 1)),
        sunrise=sunrises[0] if sunrises else None,
        sunset=sunsets[0] if sunsets else None,
    )
    enriched_loc = location.model_copy(
        update={"timezone": data.get("timezone", location.timezone)}
    )
    return CurrentWeatherResponse(
        location=enriched_loc,
        alternatives=alternatives,
        current=metrics,
    )


async def get_forecast_weather(
    location: GeoLocation, alternatives: List[GeoLocation]
) -> ForecastResponse:
    data = await _fetch_forecast_bundle(location.lat, location.lon)
    current = data.get("current") or {}
    daily = data.get("daily") or {}
    hourly = data.get("hourly") or {}

    daily_times = daily.get("time") or []
    daily_items: List[DailyForecastItem] = []
    # Return 5-day forecast (starting from today, max 5 items)
    for idx, day_str in enumerate(daily_times[:5]):
        code = int(_safe_idx(daily.get("weather_code"), idx) or 0)
        daily_items.append(
            DailyForecastItem(
                date=day_str,
                weather_code=code,
                condition=describe_wmo(code),
                temp_max_c=float(_safe_idx(daily.get("temperature_2m_max"), idx) or 0.0),
                temp_min_c=float(_safe_idx(daily.get("temperature_2m_min"), idx) or 0.0),
                precipitation_probability_max=_safe_idx(
                    daily.get("precipitation_probability_max"), idx
                ),
                precipitation_sum_mm=_safe_idx(daily.get("precipitation_sum"), idx),
                wind_speed_max_kmh=_safe_idx(daily.get("wind_speed_10m_max"), idx),
                uv_index_max=_safe_idx(daily.get("uv_index_max"), idx),
                sunrise=_safe_idx(daily.get("sunrise"), idx),
                sunset=_safe_idx(daily.get("sunset"), idx),
            )
        )

    hourly_times = hourly.get("time") or []
    start_idx = max(0, _find_hourly_index(hourly_times, current.get("time", "")))
    hourly_items: List[HourlyForecastItem] = []
    for idx in range(start_idx, min(start_idx + 48, len(hourly_times))):
        code = int(_safe_idx(hourly.get("weather_code"), idx) or 0)
        hourly_items.append(
            HourlyForecastItem(
                time=hourly_times[idx],
                temperature_c=float(_safe_idx(hourly.get("temperature_2m"), idx) or 0.0),
                apparent_temperature_c=_safe_idx(hourly.get("apparent_temperature"), idx),
                precipitation_probability=_safe_idx(
                    hourly.get("precipitation_probability"), idx
                ),
                precipitation_mm=_safe_idx(hourly.get("precipitation"), idx),
                weather_code=code,
                condition=describe_wmo(code),
                wind_speed_kmh=_safe_idx(hourly.get("wind_speed_10m"), idx),
                is_day=bool(_safe_idx(hourly.get("is_day"), idx) if _safe_idx(hourly.get("is_day"), idx) is not None else 1),
            )
        )

    timezone_str = data.get("timezone", location.timezone or "UTC")
    enriched_loc = location.model_copy(update={"timezone": timezone_str})
    return ForecastResponse(
        location=enriched_loc,
        alternatives=alternatives,
        timezone=timezone_str,
        daily=daily_items,
        hourly=hourly_items,
    )


def _classify_aqi(us_aqi: Optional[int]) -> Tuple[str, str, str]:
    if us_aqi is None:
        return (
            "Unavailable",
            "#64748b",
            "Air quality index is currently unavailable for this location.",
        )
    if us_aqi <= 50:
        return (
            "Good",
            "#16a34a",
            "Air quality is satisfactory with little or no health risk.",
        )
    if us_aqi <= 100:
        return (
            "Moderate",
            "#ca8a04",
            "Acceptable air quality; unusually sensitive individuals should limit prolonged outdoor exertion.",
        )
    if us_aqi <= 150:
        return (
            "Unhealthy for Sensitive Groups",
            "#ea580c",
            "Sensitive groups (children, elderly, respiratory conditions) should reduce heavy outdoor activity.",
        )
    if us_aqi <= 200:
        return (
            "Unhealthy",
            "#dc2626",
            "Everyone may begin to experience health effects; limit prolonged outdoor exertion.",
        )
    if us_aqi <= 300:
        return (
            "Very Unhealthy",
            "#9333ea",
            "Health alert: avoid prolonged or heavy outdoor exertion.",
        )
    return (
        "Hazardous",
        "#7f1d1d",
        "Emergency conditions: remain indoors with air filtration if possible.",
    )


async def get_air_quality(lat: float, lon: float) -> AirQualityResponse:
    cache_key = f"aqi:{lat:.3f}:{lon:.3f}"
    cached = api_cache.get(cache_key)
    if cached is not None:
        return cached

    data = await fetch_json(
        OPEN_METEO_AQI_URL,
        params={
            "latitude": lat,
            "longitude": lon,
            "current": "us_aqi,european_aqi,pm10,pm2_5,ozone,nitrogen_dioxide",
            "timezone": "auto",
        },
        service_name="Open-Meteo Air Quality",
    )
    current = data.get("current") or {}
    us_aqi = current.get("us_aqi")
    category, color, health_note = _classify_aqi(us_aqi)

    result = AirQualityResponse(
        lat=lat,
        lon=lon,
        time=current.get("time"),
        us_aqi=us_aqi,
        european_aqi=current.get("european_aqi"),
        pm2_5=current.get("pm2_5"),
        pm10=current.get("pm10"),
        ozone=current.get("ozone"),
        nitrogen_dioxide=current.get("nitrogen_dioxide"),
        category=category,
        color=color,
        health_note=health_note,
    )
    api_cache.set(cache_key, result, ttl_seconds=get_settings().CACHE_TTL_SECONDS)
    return result


async def get_map_info(lat: float, lon: float) -> MapInfoResponse:
    settings = get_settings()
    radar_url: Optional[str] = None
    radar_ts: Optional[int] = None

    cache_key = "rainviewer_latest"
    cached_rv = api_cache.get(cache_key)
    if cached_rv is not None:
        radar_url, radar_ts = cached_rv
    else:
        try:
            rv = await fetch_json(
                RAINVIEWER_MANIFEST_URL,
                service_name="RainViewer",
                retries=1,
            )
            host = rv.get("host", "https://tilecache.rainviewer.com")
            past_frames = (rv.get("radar") or {}).get("past") or []
            if past_frames:
                latest = past_frames[-1]
                radar_ts = latest.get("time")
                path = latest.get("path")
                if path:
                    radar_url = f"{host}{path}/256/{{z}}/{{x}}/{{y}}/2/1_1.png"
                    api_cache.set(cache_key, (radar_url, radar_ts), ttl_seconds=300)
        except AppError as exc:
            logger.warning("RainViewer fetch failed: %s", exc.detail)

    gmaps_key = settings.GOOGLE_MAPS_API_KEY.strip()
    gmaps_embed = (
        f"https://www.google.com/maps/embed/v1/view?key={gmaps_key}&center={lat},{lon}&zoom=11"
        if gmaps_key
        else None
    )

    return MapInfoResponse(
        lat=lat,
        lon=lon,
        osm_tile_url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",
        rainviewer_manifest_url=RAINVIEWER_MANIFEST_URL,
        rainviewer_radar_tile_url=radar_url,
        rainviewer_timestamp=radar_ts,
        google_maps_available=bool(gmaps_key),
        google_maps_embed_url=gmaps_embed,
    )


def _parse_daily_entries(
    daily: Dict[str, Any], source: str
) -> List[DailyTemperatureEntry]:
    dates = daily.get("time") or []
    mins = daily.get("temperature_2m_min") or []
    maxs = daily.get("temperature_2m_max") or []
    means = daily.get("temperature_2m_mean") or []

    entries: List[DailyTemperatureEntry] = []
    for idx, d_str in enumerate(dates):
        t_min = _safe_idx(mins, idx)
        t_max = _safe_idx(maxs, idx)
        t_mean = _safe_idx(means, idx)
        if t_mean is None and t_min is not None and t_max is not None:
            t_mean = round((float(t_min) + float(t_max)) / 2.0, 2)
        entries.append(
            DailyTemperatureEntry(
                date=d_str,
                temp_min_c=round(float(t_min), 2) if t_min is not None else None,
                temp_max_c=round(float(t_max), 2) if t_max is not None else None,
                temp_mean_c=round(float(t_mean), 2) if t_mean is not None else None,
                source=source,
            )
        )
    return entries


async def fetch_daily_temperatures(
    lat: float, lon: float, start_date: date, end_date: date
) -> List[DailyTemperatureEntry]:
    """Fetch daily min/max/mean temperatures across Archive (past) and Forecast (future) APIs."""
    today = date.today()
    entries_by_date: Dict[str, DailyTemperatureEntry] = {}

    # Past dates: Archive API (up to min(end_date, today - 1 day) or today)
    past_end = min(end_date, today - timedelta(days=1))
    if start_date <= past_end:
        archive_data = await fetch_json(
            OPEN_METEO_ARCHIVE_URL,
            params={
                "latitude": lat,
                "longitude": lon,
                "start_date": start_date.isoformat(),
                "end_date": past_end.isoformat(),
                "daily": "temperature_2m_max,temperature_2m_min,temperature_2m_mean",
                "timezone": "auto",
            },
            service_name="Open-Meteo Archive",
        )
        for entry in _parse_daily_entries(archive_data.get("daily") or {}, "archive"):
            entries_by_date[entry.date] = entry

    # Today & future dates (and any very recent days where ERA5 archive has null): Forecast API
    forecast_start = max(start_date, today)
    missing_recent = [
        d
        for d, e in entries_by_date.items()
        if e.temp_min_c is None and e.temp_max_c is None
    ]
    if missing_recent:
        earliest_missing = date.fromisoformat(min(missing_recent))
        if earliest_missing >= today - timedelta(days=7):
            forecast_start = min(forecast_start, earliest_missing)

    if forecast_start <= end_date:
        forecast_data = await fetch_json(
            OPEN_METEO_FORECAST_URL,
            params={
                "latitude": lat,
                "longitude": lon,
                "start_date": forecast_start.isoformat(),
                "end_date": end_date.isoformat(),
                "daily": "temperature_2m_max,temperature_2m_min,temperature_2m_mean",
                "timezone": "auto",
            },
            service_name="Open-Meteo Forecast Range",
        )
        for entry in _parse_daily_entries(forecast_data.get("daily") or {}, "forecast"):
            existing = entries_by_date.get(entry.date)
            if existing is None or (
                existing.temp_min_c is None and existing.temp_max_c is None
            ):
                entries_by_date[entry.date] = entry

    return [entries_by_date[k] for k in sorted(entries_by_date.keys())]
