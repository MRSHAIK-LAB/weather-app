import html
import logging
from typing import List

from app.core.cache import api_cache
from app.core.config import get_settings
from app.core.exceptions import AppError
from app.core.http_client import fetch_json
from app.schemas.weather import VideoItem, VideosResponse

logger = logging.getLogger(__name__)

YOUTUBE_SEARCH_URL = "https://www.googleapis.com/youtube/v3/search"


async def get_travel_videos(query: str, max_results: int = 6) -> VideosResponse:
    cleaned = (query or "").strip()
    if not cleaned:
        raise AppError(400, "Invalid query", "Place query 'q' cannot be empty.")

    settings = get_settings()
    api_key = settings.YOUTUBE_API_KEY.strip()
    if not api_key:
        return VideosResponse(
            query=cleaned,
            available=False,
            reason="YouTube travel videos are hidden because YOUTUBE_API_KEY is not configured.",
            videos=[],
        )

    cache_key = f"yt:{cleaned.lower()}:{max_results}"
    cached = api_cache.get(cache_key)
    if cached is not None:
        return cached

    # Keep primary place + country (avoid noisy intermediate admin regions in YouTube search)
    parts = [p.strip() for p in cleaned.split(",") if p.strip()]
    search_place = f"{parts[0]} {parts[-1]}" if len(parts) >= 2 else cleaned

    try:
        data = await fetch_json(
            YOUTUBE_SEARCH_URL,
            params={
                "part": "snippet",
                "q": f"{search_place} travel guide places to visit",
                "type": "video",
                "maxResults": min(max(max_results, 3), 6),
                "safeSearch": "moderate",
                "relevanceLanguage": "en",
                "key": api_key,
            },
            service_name="YouTube Data API",
            retries=1,
        )
    except AppError as exc:
        logger.warning("YouTube lookup failed for '%s': %s", cleaned, exc.detail)
        return VideosResponse(
            query=cleaned,
            available=False,
            reason="YouTube travel videos are temporarily unavailable (API quota or network limit).",
            videos=[],
        )

    items = data.get("items") or []
    videos: List[VideoItem] = []
    for item in items:
        video_id = (item.get("id") or {}).get("videoId")
        snippet = item.get("snippet") or {}
        if not video_id:
            continue
        thumbs = snippet.get("thumbnails") or {}
        thumb_url = (
            (thumbs.get("medium") or {}).get("url")
            or (thumbs.get("high") or {}).get("url")
            or (thumbs.get("default") or {}).get("url")
            or ""
        )
        videos.append(
            VideoItem(
                video_id=video_id,
                title=html.unescape(snippet.get("title", "Travel Video")),
                channel_title=html.unescape(snippet.get("channelTitle", "")),
                published_at=snippet.get("publishedAt", ""),
                thumbnail_url=thumb_url,
                video_url=f"https://www.youtube.com/watch?v={video_id}",
            )
        )

    response = VideosResponse(
        query=cleaned,
        available=True,
        reason=None if videos else f"No travel videos found for '{cleaned}'.",
        videos=videos,
    )
    api_cache.set(cache_key, response, ttl_seconds=settings.CACHE_TTL_SECONDS)
    return response
