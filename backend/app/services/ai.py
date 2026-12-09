import json
import logging
from typing import Optional

from app.core.cache import api_cache
from app.core.config import get_settings
from app.core.exceptions import AppError
from app.core.http_client import post_json
from app.schemas.weather import AiBriefResponse, GeoLocation
from app.services.geocoding import reverse_geocode
from app.services.weather import get_air_quality, get_current_weather, get_forecast_weather

logger = logging.getLogger(__name__)

ANTHROPIC_MESSAGES_URL = "https://api.anthropic.com/v1/messages"


def _build_rule_based_brief(
    place_name: str,
    temp_c: float,
    feels_c: float,
    condition: str,
    wind_kmh: float,
    humidity: int,
    uv: float,
    precip_prob: int,
    aqi_category: str,
    next_days_summary: str,
) -> AiBriefResponse:
    # Summary
    if temp_c >= 33:
        temp_phrase = "hot"
    elif temp_c >= 24:
        temp_phrase = "warm"
    elif temp_c >= 15:
        temp_phrase = "mild"
    elif temp_c >= 5:
        temp_phrase = "cool"
    else:
        temp_phrase = "cold"

    summary = (
        f"{place_name} is currently experiencing {condition.lower()} with {temp_phrase} "
        f"temperatures at {temp_c:.1f}°C (feels like {feels_c:.1f}°C), {humidity}% humidity, "
        f"and winds near {wind_kmh:.0f} km/h. {next_days_summary}"
    )

    # Packing advice
    packing_items = []
    if temp_c >= 28:
        packing_items.append("breathable cotton or linen clothing")
    elif temp_c >= 18:
        packing_items.append("light layers (t-shirt plus a light cardigan or overshirt)")
    elif temp_c >= 8:
        packing_items.append("a medium jacket or sweater with long pants")
    else:
        packing_items.append("a warm insulated coat, thermal base layers, and gloves")

    if precip_prob >= 45 or "rain" in condition.lower() or "drizzle" in condition.lower() or "shower" in condition.lower():
        packing_items.append("a compact umbrella and waterproof outer shell")
    if uv >= 6:
        packing_items.append("SPF 30+ sunscreen, UV-blocking sunglasses, and a sun hat")
    if wind_kmh >= 30:
        packing_items.append("a windbreaker")

    packing_advice = "Pack " + ", ".join(packing_items) + "."

    # Travel tips
    tips = []
    if precip_prob >= 60:
        tips.append("Prioritize indoor museums, cafes, or transit-connected stops during peak rain hours.")
    elif uv >= 7:
        tips.append("Schedule outdoor sightseeing for early morning or late afternoon to avoid peak UV.")
    else:
        tips.append("Conditions are well-suited for walking tours and outdoor exploration.")

    if wind_kmh >= 35:
        tips.append("Expect gusty conditions along exposed waterfronts or viewpoints.")
    if aqi_category not in ("Good", "Moderate", "Unavailable"):
        tips.append(f"Air quality is {aqi_category}; consider limiting strenuous outdoor activity.")
    else:
        tips.append(f"Air quality is {aqi_category.lower()}, supporting comfortable outdoor travel.")

    return AiBriefResponse(
        location=place_name,
        provider="rule-based",
        summary=summary,
        packing_advice=packing_advice,
        travel_tips=" ".join(tips),
    )


async def generate_ai_brief(
    lat: float, lon: float, place: Optional[str] = None
) -> AiBriefResponse:
    settings = get_settings()
    cache_key = f"aibrief:{lat:.3f}:{lon:.3f}:{(place or '').strip().lower()}"
    cached = api_cache.get(cache_key)
    if cached is not None:
        return cached

    loc: GeoLocation
    if place and place.strip():
        loc = GeoLocation(
            name=place.strip(),
            display_name=place.strip(),
            lat=lat,
            lon=lon,
        )
    else:
        loc = await reverse_geocode(lat, lon)

    current_resp = await get_current_weather(loc, [])
    forecast_resp = await get_forecast_weather(loc, [])
    aqi_resp = await get_air_quality(lat, lon)

    c = current_resp.current
    daily = forecast_resp.daily
    max_precip_prob = max(
        (d.precipitation_probability_max or 0 for d in daily[:2]),
        default=0,
    )
    if len(daily) >= 3:
        next_days_summary = (
            f"Over the next few days, expect highs around {daily[1].temp_max_c:.0f}°C "
            f"and lows near {daily[1].temp_min_c:.0f}°C ({daily[1].condition.lower()})."
        )
    else:
        next_days_summary = ""

    place_name = loc.display_name or loc.name
    anthropic_key = settings.ANTHROPIC_API_KEY.strip()

    if anthropic_key:
        prompt = (
            f"Write a concise weather & travel brief for {place_name}.\n"
            f"Live weather: {c.temperature_c}°C (feels like {c.feels_like_c}°C), "
            f"{c.condition}, humidity {c.humidity}%, wind {c.wind_speed_kmh} km/h, "
            f"UV {c.uv_index}, precip probability next 48h up to {max_precip_prob}%, "
            f"Air Quality {aqi_resp.category} (US AQI {aqi_resp.us_aqi}).\n"
            f"3-day outlook: "
            + "; ".join(
                f"{d.date}: {d.condition}, {d.temp_min_c}..{d.temp_max_c}°C, precip {d.precipitation_probability_max}%"
                for d in daily[:3]
            )
            + "\nRespond ONLY with valid JSON having keys: summary, packing_advice, travel_tips (each 1-2 crisp sentences)."
        )
        try:
            resp = await post_json(
                ANTHROPIC_MESSAGES_URL,
                headers={
                    "x-api-key": anthropic_key,
                    "anthropic-version": "2023-06-01",
                    "content-type": "application/json",
                },
                json_body={
                    "model": "claude-3-5-haiku-latest",
                    "max_tokens": 350,
                    "messages": [{"role": "user", "content": prompt}],
                },
                service_name="Anthropic API",
            )
            text_blocks = [
                blk.get("text", "")
                for blk in (resp.get("content") or [])
                if blk.get("type") == "text"
            ]
            raw_text = "\n".join(text_blocks).strip()
            # Strip optional markdown fences
            if raw_text.startswith("```"):
                raw_text = raw_text.strip("`").lstrip("json").strip()
            parsed = json.loads(raw_text)
            brief = AiBriefResponse(
                location=place_name,
                provider="anthropic",
                summary=str(parsed["summary"]),
                packing_advice=str(parsed["packing_advice"]),
                travel_tips=str(parsed["travel_tips"]),
            )
            api_cache.set(cache_key, brief, ttl_seconds=settings.CACHE_TTL_SECONDS)
            return brief
        except (AppError, KeyError, ValueError, TypeError) as exc:
            logger.warning("Anthropic brief fallback to rule-based: %s", exc)

    brief = _build_rule_based_brief(
        place_name=place_name,
        temp_c=c.temperature_c,
        feels_c=c.feels_like_c,
        condition=c.condition,
        wind_kmh=float(c.wind_speed_kmh or 0.0),
        humidity=int(c.humidity or 0),
        uv=float(c.uv_index or 0.0),
        precip_prob=int(max_precip_prob),
        aqi_category=aqi_resp.category,
        next_days_summary=next_days_summary,
    )
    api_cache.set(cache_key, brief, ttl_seconds=settings.CACHE_TTL_SECONDS)
    return brief
