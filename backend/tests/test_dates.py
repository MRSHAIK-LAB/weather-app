from datetime import date, timedelta
from unittest.mock import AsyncMock, patch

from app.schemas.record import DailyTemperatureEntry
from app.schemas.weather import GeoLocation


def test_create_record_rejects_end_before_start(client):
    resp = client.post(
        "/api/records",
        json={
            "location": "Paris",
            "start_date": "2025-05-10",
            "end_date": "2025-05-05",
            "notes": "bad range",
        },
    )
    assert resp.status_code == 422
    assert "start_date must be on or before end_date" in resp.json()["detail"]


def test_create_record_rejects_before_1940(client):
    resp = client.post(
        "/api/records",
        json={
            "location": "London",
            "start_date": "1939-12-31",
            "end_date": "1940-01-05",
        },
    )
    assert resp.status_code == 422
    assert "1940-01-01" in resp.json()["detail"]


def test_create_record_rejects_beyond_16_days_future(client):
    too_far = (date.today() + timedelta(days=17)).isoformat()
    start = date.today().isoformat()
    resp = client.post(
        "/api/records",
        json={
            "location": "Tokyo",
            "start_date": start,
            "end_date": too_far,
        },
    )
    assert resp.status_code == 422
    assert "16 days from today" in resp.json()["detail"]


def test_create_record_rejects_over_31_days_span(client):
    resp = client.post(
        "/api/records",
        json={
            "location": "Berlin",
            "start_date": "2024-01-01",
            "end_date": "2024-02-05",
        },
    )
    assert resp.status_code == 422
    assert "31 days" in resp.json()["detail"]


def test_update_record_rejects_invalid_date_combination(client):
    mock_loc = GeoLocation(
        name="Paris",
        display_name="Paris, France",
        country="France",
        lat=48.8566,
        lon=2.3522,
    )
    mock_temps = [
        DailyTemperatureEntry(
            date="2025-01-10", temp_min_c=2.0, temp_max_c=8.0, temp_mean_c=5.0, source="archive"
        )
    ]
    with (
        patch("app.routers.records.resolve_location", new=AsyncMock(return_value=(mock_loc, []))),
        patch("app.routers.records.fetch_daily_temperatures", new=AsyncMock(return_value=mock_temps)),
    ):
        created = client.post(
            "/api/records",
            json={"location": "Paris", "start_date": "2025-01-10", "end_date": "2025-01-10"},
        )
        assert created.status_code == 201
        rec_id = created.json()["id"]

        # Update end_date to be earlier than stored start_date
        bad_patch = client.patch(f"/api/records/{rec_id}", json={"end_date": "2025-01-05"})
        assert bad_patch.status_code == 400
        assert bad_patch.json()["error"] == "Invalid date range"
