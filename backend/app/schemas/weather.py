from typing import List, Optional
from pydantic import BaseModel, Field


class GeoLocation(BaseModel):
    name: str
    display_name: str
    admin1: Optional[str] = None
    country: str = ""
    country_code: Optional[str] = None
    lat: float
    lon: float
    timezone: Optional[str] = None
    source: str = "open-meteo"


class GeocodeResponse(BaseModel):
    query: str
    is_coordinate: bool = False
    results: List[GeoLocation]


class CurrentWeatherMetrics(BaseModel):
    time: str
    timezone: str
    timezone_abbreviation: str
    utc_offset_seconds: int
    temperature_c: float
    feels_like_c: float
    humidity: Optional[int] = None
    wind_speed_kmh: Optional[float] = None
    wind_direction_deg: Optional[int] = None
    wind_gusts_kmh: Optional[float] = None
    pressure_hpa: Optional[float] = None
    visibility_m: Optional[float] = None
    uv_index: Optional[float] = None
    cloud_cover: Optional[int] = None
    precipitation_mm: Optional[float] = None
    weather_code: int
    condition: str
    is_day: bool
    sunrise: Optional[str] = None
    sunset: Optional[str] = None


class CurrentWeatherResponse(BaseModel):
    location: GeoLocation
    alternatives: List[GeoLocation] = Field(default_factory=list)
    current: CurrentWeatherMetrics


class DailyForecastItem(BaseModel):
    date: str
    weather_code: int
    condition: str
    temp_max_c: float
    temp_min_c: float
    precipitation_probability_max: Optional[int] = None
    precipitation_sum_mm: Optional[float] = None
    wind_speed_max_kmh: Optional[float] = None
    uv_index_max: Optional[float] = None
    sunrise: Optional[str] = None
    sunset: Optional[str] = None


class HourlyForecastItem(BaseModel):
    time: str
    temperature_c: float
    apparent_temperature_c: Optional[float] = None
    precipitation_probability: Optional[int] = None
    precipitation_mm: Optional[float] = None
    weather_code: int
    condition: str
    wind_speed_kmh: Optional[float] = None
    is_day: bool = True


class ForecastResponse(BaseModel):
    location: GeoLocation
    alternatives: List[GeoLocation] = Field(default_factory=list)
    timezone: str
    daily: List[DailyForecastItem]
    hourly: List[HourlyForecastItem]


class AirQualityResponse(BaseModel):
    lat: float
    lon: float
    time: Optional[str] = None
    us_aqi: Optional[int] = None
    european_aqi: Optional[int] = None
    pm2_5: Optional[float] = None
    pm10: Optional[float] = None
    ozone: Optional[float] = None
    nitrogen_dioxide: Optional[float] = None
    category: str
    color: str
    health_note: str


class MapInfoResponse(BaseModel):
    lat: float
    lon: float
    osm_tile_url: str
    rainviewer_manifest_url: str
    rainviewer_radar_tile_url: Optional[str] = None
    rainviewer_timestamp: Optional[int] = None
    google_maps_available: bool
    google_maps_embed_url: Optional[str] = None


class VideoItem(BaseModel):
    video_id: str
    title: str
    channel_title: str
    published_at: str
    thumbnail_url: str
    video_url: str


class VideosResponse(BaseModel):
    query: str
    available: bool
    reason: Optional[str] = None
    videos: List[VideoItem] = Field(default_factory=list)


class AiBriefResponse(BaseModel):
    location: str
    provider: str  # "anthropic" | "rule-based"
    summary: str
    packing_advice: str
    travel_tips: str
