import math
from typing import Optional

from fastapi import APIRouter, Depends, Query, Request, Response, status
from sqlalchemy import asc, desc, or_
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.exceptions import AppError
from app.core.limiter import limiter
from app.models.weather_record import WeatherRecord, utcnow
from app.schemas.record import (
    RecordCreate,
    RecordListResponse,
    RecordOut,
    RecordUpdate,
    validate_date_bounds,
)
from app.services.geocoding import resolve_location
from app.services.weather import fetch_daily_temperatures

router = APIRouter(prefix="/records", tags=["Saved Records"])

SORTABLE_COLUMNS = {
    "id": WeatherRecord.id,
    "created_at": WeatherRecord.created_at,
    "updated_at": WeatherRecord.updated_at,
    "start_date": WeatherRecord.start_date,
    "resolved_name": WeatherRecord.resolved_name,
}


def _get_record_or_404(db: Session, record_id: int) -> WeatherRecord:
    record = db.query(WeatherRecord).filter(WeatherRecord.id == record_id).first()
    if record is None:
        raise AppError(
            404,
            "Record not found",
            f"Weather record with id {record_id} does not exist.",
        )
    return record


@router.post("", response_model=RecordOut, status_code=status.HTTP_201_CREATED)
@limiter.limit("60/minute")
async def create_record(
    request: Request,
    payload: RecordCreate,
    db: Session = Depends(get_db),
) -> WeatherRecord:
    location, _alternatives = await resolve_location(q=payload.location)
    daily_temps = await fetch_daily_temperatures(
        location.lat, location.lon, payload.start_date, payload.end_date
    )

    record = WeatherRecord(
        location_input=payload.location,
        resolved_name=location.display_name or location.name,
        country=location.country or "",
        lat=location.lat,
        lon=location.lon,
        start_date=payload.start_date,
        end_date=payload.end_date,
        temperature_data=[entry.model_dump() for entry in daily_temps],
        notes=payload.notes,
    )
    db.add(record)
    db.commit()
    db.refresh(record)
    return record


@router.get("", response_model=RecordListResponse)
@limiter.limit("120/minute")
def list_records(
    request: Request,
    search: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    sort_order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    limit: int = Query(default=10, ge=1, le=100),
    db: Session = Depends(get_db),
) -> RecordListResponse:
    query = db.query(WeatherRecord)

    if search and search.strip():
        term = f"%{search.strip()}%"
        query = query.filter(
            or_(
                WeatherRecord.location_input.ilike(term),
                WeatherRecord.resolved_name.ilike(term),
                WeatherRecord.country.ilike(term),
                WeatherRecord.notes.ilike(term),
            )
        )

    sort_col = SORTABLE_COLUMNS.get(sort_by)
    if sort_col is None:
        raise AppError(
            400,
            "Invalid sort field",
            f"sort_by must be one of: {', '.join(SORTABLE_COLUMNS.keys())}.",
        )

    order_fn = asc if sort_order.lower() == "asc" else desc
    total = query.count()
    pages = max(1, math.ceil(total / limit)) if total > 0 else 1
    offset = (page - 1) * limit

    items = query.order_by(order_fn(sort_col), desc(WeatherRecord.id)).offset(offset).limit(limit).all()
    return RecordListResponse(
        items=items,
        total=total,
        page=page,
        limit=limit,
        pages=pages,
    )


@router.get("/{record_id}", response_model=RecordOut)
@limiter.limit("120/minute")
def get_record(
    request: Request,
    record_id: int,
    db: Session = Depends(get_db),
) -> WeatherRecord:
    return _get_record_or_404(db, record_id)


async def _update_record_impl(
    record_id: int,
    payload: RecordUpdate,
    db: Session,
) -> WeatherRecord:
    record = _get_record_or_404(db, record_id)

    new_start = payload.start_date if payload.start_date is not None else record.start_date
    new_end = payload.end_date if payload.end_date is not None else record.end_date

    try:
        validate_date_bounds(new_start, new_end)
    except ValueError as exc:
        raise AppError(400, "Invalid date range", str(exc)) from exc

    location_changed = (
        payload.location is not None and payload.location != record.location_input
    )
    dates_changed = (new_start != record.start_date) or (new_end != record.end_date)

    if location_changed and payload.location is not None:
        loc, _ = await resolve_location(q=payload.location)
        record.location_input = payload.location
        record.resolved_name = loc.display_name or loc.name
        record.country = loc.country or ""
        record.lat = loc.lat
        record.lon = loc.lon

    if location_changed or dates_changed:
        daily_temps = await fetch_daily_temperatures(
            record.lat, record.lon, new_start, new_end
        )
        record.start_date = new_start
        record.end_date = new_end
        record.temperature_data = [entry.model_dump() for entry in daily_temps]

    if payload.notes is not None:
        record.notes = payload.notes

    record.updated_at = utcnow()
    db.commit()
    db.refresh(record)
    return record


@router.put("/{record_id}", response_model=RecordOut)
@limiter.limit("60/minute")
async def put_record(
    request: Request,
    record_id: int,
    payload: RecordUpdate,
    db: Session = Depends(get_db),
) -> WeatherRecord:
    return await _update_record_impl(record_id, payload, db)


@router.patch("/{record_id}", response_model=RecordOut)
@limiter.limit("60/minute")
async def patch_record(
    request: Request,
    record_id: int,
    payload: RecordUpdate,
    db: Session = Depends(get_db),
) -> WeatherRecord:
    return await _update_record_impl(record_id, payload, db)


@router.delete("/{record_id}", status_code=status.HTTP_204_NO_CONTENT)
@limiter.limit("60/minute")
def delete_record(
    request: Request,
    record_id: int,
    db: Session = Depends(get_db),
) -> Response:
    record = _get_record_or_404(db, record_id)
    db.delete(record)
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)
