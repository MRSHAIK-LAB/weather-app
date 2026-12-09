from datetime import date, datetime, timedelta
from typing import List, Optional

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator

MIN_ALLOWED_DATE = date(1940, 1, 1)
MAX_RANGE_DAYS = 31


def get_max_allowed_date() -> date:
    return date.today() + timedelta(days=16)


def validate_date_bounds(start_date: date, end_date: date) -> None:
    if start_date > end_date:
        raise ValueError("start_date must be on or before end_date.")
    if start_date < MIN_ALLOWED_DATE:
        raise ValueError(f"start_date cannot be earlier than {MIN_ALLOWED_DATE.isoformat()}.")
    max_date = get_max_allowed_date()
    if end_date > max_date:
        raise ValueError(
            f"end_date cannot be later than {max_date.isoformat()} (16 days from today)."
        )
    inclusive_days = (end_date - start_date).days + 1
    if inclusive_days > MAX_RANGE_DAYS:
        raise ValueError(
            f"Date range cannot exceed {MAX_RANGE_DAYS} days (requested {inclusive_days} days)."
        )


class DailyTemperatureEntry(BaseModel):
    date: str
    temp_min_c: Optional[float] = None
    temp_max_c: Optional[float] = None
    temp_mean_c: Optional[float] = None
    source: str = "archive"  # "archive" | "forecast"


class RecordCreate(BaseModel):
    location: str = Field(..., min_length=1, max_length=255)
    start_date: date
    end_date: date
    notes: str = Field(default="", max_length=2000)

    @field_validator("location")
    @classmethod
    def strip_location(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("Location cannot be empty.")
        return cleaned

    @field_validator("notes", mode="before")
    @classmethod
    def clean_notes(cls, value: Optional[str]) -> str:
        return (value or "").strip()

    @model_validator(mode="after")
    def validate_dates(self) -> "RecordCreate":
        validate_date_bounds(self.start_date, self.end_date)
        return self


class RecordUpdate(BaseModel):
    location: Optional[str] = Field(default=None, min_length=1, max_length=255)
    start_date: Optional[date] = None
    end_date: Optional[date] = None
    notes: Optional[str] = Field(default=None, max_length=2000)

    @field_validator("location")
    @classmethod
    def strip_location(cls, value: Optional[str]) -> Optional[str]:
        if value is None:
            return None
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("Location cannot be empty.")
        return cleaned

    @field_validator("notes")
    @classmethod
    def clean_notes(cls, value: Optional[str]) -> Optional[str]:
        return value.strip() if value is not None else None


class RecordOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    location_input: str
    resolved_name: str
    country: str
    lat: float
    lon: float
    start_date: date
    end_date: date
    temperature_data: List[DailyTemperatureEntry]
    notes: str
    created_at: datetime
    updated_at: datetime


class RecordListResponse(BaseModel):
    items: List[RecordOut]
    total: int
    page: int
    limit: int
    pages: int
