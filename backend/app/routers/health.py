from fastapi import APIRouter, Depends, Request
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.core.cache import api_cache
from app.core.config import get_settings
from app.core.database import get_db
from app.core.limiter import limiter

router = APIRouter(tags=["Health"])


@router.get("/health")
@limiter.limit("240/minute")
def health_check(request: Request, db: Session = Depends(get_db)) -> dict:
    db_status = "ok"
    try:
        db.execute(text("SELECT 1"))
    except Exception:
        db_status = "error"

    settings = get_settings()
    return {
        "status": "ok" if db_status == "ok" else "degraded",
        "database": db_status,
        "environment": settings.ENVIRONMENT,
        "cache_size": api_cache.size(),
        "features": {
            "youtube": bool(settings.YOUTUBE_API_KEY.strip()),
            "google_maps": bool(settings.GOOGLE_MAPS_API_KEY.strip()),
            "anthropic": bool(settings.ANTHROPIC_API_KEY.strip()),
        },
    }
