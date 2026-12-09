from typing import List, Optional

from fastapi import APIRouter, Depends, Query, Request, Response
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.exceptions import AppError
from app.core.limiter import limiter
from app.models.weather_record import WeatherRecord
from app.services.export import EXPORTERS

router = APIRouter(tags=["Export"])


@router.get("/export")
@limiter.limit("60/minute")
def export_records(
    request: Request,
    format: str = Query(..., description="Export format: json, csv, xml, md, or pdf"),
    ids: Optional[str] = Query(default=None, description="Comma-separated record IDs"),
    db: Session = Depends(get_db),
) -> Response:
    fmt = format.strip().lower()
    exporter = EXPORTERS.get(fmt)
    if exporter is None:
        raise AppError(
            400,
            "Invalid export format",
            f"Unsupported export format '{format}'. Supported formats: json, csv, xml, md, pdf.",
        )

    query = db.query(WeatherRecord)
    if ids is not None and ids.strip():
        parsed_ids: List[int] = []
        for token in ids.split(","):
            token = token.strip()
            if not token:
                continue
            try:
                parsed_ids.append(int(token))
            except ValueError as exc:
                raise AppError(
                    400,
                    "Invalid record IDs",
                    f"'{token}' is not a valid integer record ID.",
                ) from exc
        if parsed_ids:
            query = query.filter(WeatherRecord.id.in_(parsed_ids))

    records = query.order_by(WeatherRecord.id.asc()).all()
    content, media_type, filename = exporter(records)
    return Response(
        content=content,
        media_type=media_type,
        headers={
            "Content-Disposition": f'attachment; filename="{filename}"',
        },
    )
