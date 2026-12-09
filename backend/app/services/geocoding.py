import logging
import re
from typing import List, Optional, Tuple

from app.core.cache import api_cache
from app.core.config import get_settings
from app.core.exceptions import AppError
from app.core.http_client import NOMINATIM_USER_AGENT, fetch_json, throttle_nominatim
from app.schemas.weather import GeoLocation

logger = logging.getLogger(__name__)

OPEN_METEO_GEOCODE_URL = "https://geocoding-api.open-meteo.com/v1/search"
NOMINATIM_SEARCH_URL = "https://nominatim.openstreetmap.org/search"
NOMINATIM_REVERSE_URL = "https://nominatim.openstreetmap.org/reverse"

# Matches e.g. "12.97, 77.59", "-33.86 151.20", "12.97N 77.59E", "12.97° N, 77.59° W"
_COORD_HEMI_RE = re.compile(
    r"^\s*([+-]?\d+(?:\.\d+)?)\s*°?\s*([NSns])\s*[,;\s]+\s*([+-]?\d+(?:\.\d+)?)\s*°?\s*([EWew])\s*$"
)
_COORD_PLAIN_RE = re.compile(
    r"^\s*([+-]?\d+(?:\.\d+)?)\s*[,;\s]+\s*([+-]?\d+(?:\.\d+)?)\s*$"
)


def parse_coordinates(query: str) -> Optional[Tuple[float, float]]:
    """Detect and validate latitude/longitude pairs from user input."""
    text = (query or "").strip()
    if not text:
        return None

    lat: Optional[float] = None
    lon: Optional[float] = None

    hemi_match = _COORD_HEMI_RE.match(text)
    if hemi_match:
        lat_val = float(hemi_match.group(1))
        lat_dir = hemi_match.group(2).upper()
        lon_val = float(hemi_match.group(3))
        lon_dir = hemi_match.group(4).upper()
        lat = -abs(lat_val) if lat_dir == "S" else abs(lat_val)
        lon = -abs(lon_val) if lon_dir == "W" else abs(lon_val)
    else:
        plain_match = _COORD_PLAIN_RE.match(text)
        if plain_match:
            lat = float(plain_match.group(1))
            lon = float(plain_match.group(2))

    if lat is None or lon is None:
        return None

    validate_lat_lon(lat, lon)
    return round(lat, 6), round(lon, 6)


def validate_lat_lon(lat: float, lon: float) -> None:
    if not (-90.0 <= lat <= 90.0):
        raise AppError(
            400,
            "Invalid coordinates",
            f"Latitude {lat} is out of range. Latitude must be between -90 and 90.",
        )
    if not (-180.0 <= lon <= 180.0):
        raise AppError(
            400,
            "Invalid coordinates",
            f"Longitude {lon} is out of range. Longitude must be between -180 and 180.",
        )


def _format_display_name(
    name: str, admin1: Optional[str], country: str
) -> str:
    parts = [p for p in (name, admin1, country) if p]
    # Deduplicate adjacent identical segments (e.g. Singapore, Singapore)
    deduped: List[str] = []
    for part in parts:
        if not deduped or deduped[-1].lower() != part.lower():
            deduped.append(part)
    return ", ".join(deduped)


async def reverse_geocode(lat: float, lon: float) -> GeoLocation:
    """Resolve coordinates to a human-readable place name using Nominatim."""
    validate_lat_lon(lat, lon)
    cache_key = f"revgeo:{lat:.4f}:{lon:.4f}"
    cached = api_cache.get(cache_key)
    if cached is not None:
        return cached

    fallback = GeoLocation(
        name=f"Coordinates ({lat:.4f}, {lon:.4f})",
        display_name=f"{lat:.4f}, {lon:.4f}",
        country="",
        lat=lat,
        lon=lon,
        source="coordinates",
    )

    try:
        await throttle_nominatim()
        data = await fetch_json(
            NOMINATIM_REVERSE_URL,
            params={"lat": lat, "lon": lon, "format": "jsonv2", "zoom": 10},
            headers={"User-Agent": NOMINATIM_USER_AGENT, "Accept-Language": "en"},
            service_name="Nominatim Reverse Geocoder",
            retries=1,
        )
    except AppError as exc:
        logger.warning("Reverse geocode fallback for (%s, %s): %s", lat, lon, exc.detail)
        return fallback

    address = data.get("address") or {}
    city = (
        address.get("city")
        or address.get("town")
        or address.get("village")
        or address.get("municipality")
        or address.get("county")
        or address.get("state_district")
        or data.get("name")
    )
    admin1 = address.get("state") or address.get("region")
    country = address.get("country") or ""
    country_code = (address.get("country_code") or "").upper() or None

    if not city:
        if data.get("display_name"):
            city = data["display_name"].split(",")[0].strip()
        else:
            return fallback

    loc = GeoLocation(
        name=city,
        display_name=_format_display_name(city, admin1, country),
        admin1=admin1,
        country=country,
        country_code=country_code,
        lat=lat,
        lon=lon,
        source="nominatim-reverse",
    )
    api_cache.set(cache_key, loc, ttl_seconds=get_settings().CACHE_TTL_SECONDS)
    return loc


async def _search_open_meteo(query: str, limit: int) -> List[GeoLocation]:
    data = await fetch_json(
        OPEN_METEO_GEOCODE_URL,
        params={"name": query, "count": limit, "language": "en", "format": "json"},
        service_name="Open-Meteo Geocoder",
    )
    raw_results = data.get("results") or []
    locations: List[GeoLocation] = []
    for item in raw_results:
        name = item.get("name") or query
        admin1 = item.get("admin1")
        country = item.get("country") or ""
        locations.append(
            GeoLocation(
                name=name,
                display_name=_format_display_name(name, admin1, country),
                admin1=admin1,
                country=country,
                country_code=item.get("country_code"),
                lat=float(item["latitude"]),
                lon=float(item["longitude"]),
                timezone=item.get("timezone"),
                source="open-meteo",
            )
        )
    return locations


async def _search_nominatim(query: str, limit: int) -> List[GeoLocation]:
    await throttle_nominatim()
    data = await fetch_json(
        NOMINATIM_SEARCH_URL,
        params={
            "q": query,
            "format": "jsonv2",
            "addressdetails": 1,
            "limit": limit,
        },
        headers={"User-Agent": NOMINATIM_USER_AGENT, "Accept-Language": "en"},
        service_name="Nominatim Geocoder",
    )
    if not isinstance(data, list):
        return []

    locations: List[GeoLocation] = []
    for item in data:
        address = item.get("address") or {}
        short_name = (
            item.get("name")
            or address.get("city")
            or address.get("town")
            or address.get("village")
            or address.get("tourism")
            or address.get("amenity")
            or (item.get("display_name") or query).split(",")[0].strip()
        )
        admin1 = address.get("state") or address.get("region") or address.get("county")
        country = address.get("country") or ""
        country_code = (address.get("country_code") or "").upper() or None
        locations.append(
            GeoLocation(
                name=short_name,
                display_name=_format_display_name(short_name, admin1, country)
                or item.get("display_name", short_name),
                admin1=admin1,
                country=country,
                country_code=country_code,
                lat=float(item["lat"]),
                lon=float(item["lon"]),
                source="nominatim",
            )
        )
    return locations


async def search_locations(query: str, limit: int = 8) -> Tuple[bool, List[GeoLocation]]:
    """Smart location resolver: coordinates -> Open-Meteo -> Nominatim fallback."""
    cleaned = (query or "").strip()
    if not cleaned:
        raise AppError(400, "Invalid query", "Location query cannot be empty.")

    coords = parse_coordinates(cleaned)
    if coords is not None:
        loc = await reverse_geocode(coords[0], coords[1])
        return True, [loc]

    cache_key = f"geocode:{cleaned.lower()}:{limit}"
    cached = api_cache.get(cache_key)
    if cached is not None:
        return False, cached

    results = await _search_open_meteo(cleaned, limit)
    if not results:
        results = await _search_nominatim(cleaned, min(limit, 5))

    if results:
        api_cache.set(cache_key, results, ttl_seconds=get_settings().CACHE_TTL_SECONDS)

    return False, results


async def resolve_location(
    q: Optional[str] = None,
    lat: Optional[float] = None,
    lon: Optional[float] = None,
) -> Tuple[GeoLocation, List[GeoLocation]]:
    """Resolve either coordinates or a search query into primary + alternative locations."""
    if lat is not None or lon is not None:
        if lat is None or lon is None:
            raise AppError(
                400,
                "Incomplete coordinates",
                "Both 'lat' and 'lon' query parameters must be provided together.",
            )
        loc = await reverse_geocode(lat, lon)
        return loc, []

    if q and q.strip():
        _is_coord, results = await search_locations(q.strip(), limit=8)
        if not results:
            raise AppError(
                404,
                "Location not found",
                f"No matching place found for '{q.strip()}'. Try a city name, postal code, landmark, or coordinates (e.g. '12.97, 77.59').",
            )
        return results[0], results[1:6]

    raise AppError(
        400,
        "Missing location",
        "Please provide either a location query 'q' or 'lat' and 'lon' coordinates.",
    )
