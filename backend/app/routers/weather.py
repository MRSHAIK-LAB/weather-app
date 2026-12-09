from typing import Optional

from fastapi import APIRouter, Query, Request

from app.core.limiter import limiter
from app.schemas.weather import (
    AiBriefResponse,
    AirQualityResponse,
    CurrentWeatherResponse,
    ForecastResponse,
    GeocodeResponse,
    MapInfoResponse,
    VideosResponse,
)
from app.services.ai import generate_ai_brief
from app.services.geocoding import resolve_location, search_locations, validate_lat_lon
from app.services.weather import (
    get_air_quality,
    get_current_weather,
    get_forecast_weather,
    get_map_info,
)
from app.services.youtube import get_travel_videos

router = APIRouter(tags=["Weather"])


@router.get("/geocode", response_model=GeocodeResponse)
@limiter.limit("120/minute")
async def geocode_endpoint(
    request: Request,
    q: str = Query(..., min_length=1, description="City, postal code, landmark, address, or coordinates"),
) -> GeocodeResponse:
    is_coord, results = await search_locations(q)
    return GeocodeResponse(query=q.strip(), is_coordinate=is_coord, results=results)


@router.get("/weather/current", response_model=CurrentWeatherResponse)
@limiter.limit("120/minute")
async def current_weather_endpoint(
    request: Request,
    q: Optional[str] = Query(default=None),
    lat: Optional[float] = Query(default=None),
    lon: Optional[float] = Query(default=None),
) -> CurrentWeatherResponse:
    location, alternatives = await resolve_location(q=q, lat=lat, lon=lon)
    return await get_current_weather(location, alternatives)


@router.get("/weather/forecast", response_model=ForecastResponse)
@limiter.limit("120/minute")
async def forecast_weather_endpoint(
    request: Request,
    q: Optional[str] = Query(default=None),
    lat: Optional[float] = Query(default=None),
    lon: Optional[float] = Query(default=None),
) -> ForecastResponse:
    location, alternatives = await resolve_location(q=q, lat=lat, lon=lon)
    return await get_forecast_weather(location, alternatives)


@router.get("/weather/air-quality", response_model=AirQualityResponse)
@limiter.limit("120/minute")
async def air_quality_endpoint(
    request: Request,
    lat: float = Query(...),
    lon: float = Query(...),
) -> AirQualityResponse:
    validate_lat_lon(lat, lon)
    return await get_air_quality(lat, lon)


@router.get("/maps", response_model=MapInfoResponse)
@limiter.limit("120/minute")
async def maps_endpoint(
    request: Request,
    lat: float = Query(...),
    lon: float = Query(...),
) -> MapInfoResponse:
    validate_lat_lon(lat, lon)
    return await get_map_info(lat, lon)


@router.get("/videos", response_model=VideosResponse)
@limiter.limit("60/minute")
async def videos_endpoint(
    request: Request,
    q: str = Query(..., min_length=1, description="Place name for travel videos"),
) -> VideosResponse:
    return await get_travel_videos(q)


@router.get("/ai-brief", response_model=AiBriefResponse)
@limiter.limit("60/minute")
async def ai_brief_endpoint(
    request: Request,
    lat: float = Query(...),
    lon: float = Query(...),
    place: Optional[str] = Query(default=None),
) -> AiBriefResponse:
    validate_lat_lon(lat, lon)
    return await generate_ai_brief(lat, lon, place=place)
