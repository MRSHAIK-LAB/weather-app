from unittest.mock import AsyncMock, patch

from app.schemas.record import DailyTemperatureEntry
from app.schemas.weather import GeoLocation


def test_crud_records_happy_path(client):
    loc_london = GeoLocation(
        name="London",
        display_name="London, England, United Kingdom",
        admin1="England",
        country="United Kingdom",
        lat=51.5074,
        lon=-0.1278,
    )
    loc_tokyo = GeoLocation(
        name="Tokyo",
        display_name="Tokyo, Japan",
        country="Japan",
        lat=35.6762,
        lon=139.6503,
    )
    temps_london = [
        DailyTemperatureEntry(
            date="2025-02-01", temp_min_c=3.1, temp_max_c=9.4, temp_mean_c=6.2, source="archive"
        ),
        DailyTemperatureEntry(
            date="2025-02-02", temp_min_c=4.0, temp_max_c=10.1, temp_mean_c=7.0, source="archive"
        ),
    ]
    temps_tokyo = [
        DailyTemperatureEntry(
            date="2025-02-03", temp_min_c=5.0, temp_max_c=13.5, temp_mean_c=9.2, source="archive"
        ),
    ]

    with (
        patch("app.routers.records.resolve_location", new=AsyncMock(return_value=(loc_london, []))),
        patch("app.routers.records.fetch_daily_temperatures", new=AsyncMock(return_value=temps_london)),
    ):
        # CREATE
        create_resp = client.post(
            "/api/records",
            json={
                "location": "London",
                "start_date": "2025-02-01",
                "end_date": "2025-02-02",
                "notes": "Winter conference",
            },
        )
        assert create_resp.status_code == 201
        created = create_resp.json()
        rec_id = created["id"]
        assert created["resolved_name"] == "London, England, United Kingdom"
        assert len(created["temperature_data"]) == 2
        assert created["notes"] == "Winter conference"

    # READ list + search + pagination
    list_resp = client.get("/api/records", params={"search": "London", "page": 1, "limit": 5})
    assert list_resp.status_code == 200
    list_body = list_resp.json()
    assert list_body["total"] == 1
    assert list_body["items"][0]["id"] == rec_id

    # READ detail
    get_resp = client.get(f"/api/records/{rec_id}")
    assert get_resp.status_code == 200
    assert get_resp.json()["country"] == "United Kingdom"

    # UPDATE (location + dates + notes)
    with (
        patch("app.routers.records.resolve_location", new=AsyncMock(return_value=(loc_tokyo, []))),
        patch("app.routers.records.fetch_daily_temperatures", new=AsyncMock(return_value=temps_tokyo)),
    ):
        patch_resp = client.patch(
            f"/api/records/{rec_id}",
            json={
                "location": "Tokyo",
                "start_date": "2025-02-03",
                "end_date": "2025-02-03",
                "notes": "Moved trip to Tokyo",
            },
        )
        assert patch_resp.status_code == 200
        updated = patch_resp.json()
        assert updated["resolved_name"] == "Tokyo, Japan"
        assert updated["notes"] == "Moved trip to Tokyo"
        assert len(updated["temperature_data"]) == 1
        assert updated["temperature_data"][0]["date"] == "2025-02-03"

    # DELETE
    del_resp = client.delete(f"/api/records/{rec_id}")
    assert del_resp.status_code == 204

    # Subsequent GET returns 404
    missing_resp = client.get(f"/api/records/{rec_id}")
    assert missing_resp.status_code == 404
    assert missing_resp.json()["error"] == "Record not found"
