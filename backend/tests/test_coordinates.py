from unittest.mock import AsyncMock, patch

import pytest

from app.core.exceptions import AppError
from app.schemas.weather import GeoLocation
from app.services.geocoding import parse_coordinates


def test_parse_coordinates_plain_and_hemisphere():
    assert parse_coordinates("12.97, 77.59") == (12.97, 77.59)
    assert parse_coordinates("-33.8688 151.2093") == (-33.8688, 151.2093)
    assert parse_coordinates("12.97N 77.59E") == (12.97, 77.59)
    assert parse_coordinates("40.7128° S, 74.0060° W") == (-40.7128, -74.006)
    # Single postal code must NOT be parsed as a coordinate pair
    assert parse_coordinates("10001") is None
    assert parse_coordinates("Bengaluru") is None


def test_parse_coordinates_out_of_range():
    with pytest.raises(AppError) as exc_lat:
        parse_coordinates("95.0, 12.0")
    assert exc_lat.value.status_code == 400
    assert "Latitude" in exc_lat.value.detail

    with pytest.raises(AppError) as exc_lon:
        parse_coordinates("12.0, 185.0")
    assert exc_lon.value.status_code == 400
    assert "Longitude" in exc_lon.value.detail


def test_geocode_coordinates_endpoint(client):
    mock_loc = GeoLocation(
        name="Bengaluru",
        display_name="Bengaluru, Karnataka, India",
        admin1="Karnataka",
        country="India",
        country_code="IN",
        lat=12.97,
        lon=77.59,
        source="nominatim-reverse",
    )
    with patch(
        "app.services.geocoding.reverse_geocode",
        new=AsyncMock(return_value=mock_loc),
    ):
        resp = client.get("/api/geocode", params={"q": "12.97N 77.59E"})
        assert resp.status_code == 200
        body = resp.json()
        assert body["is_coordinate"] is True
        assert body["results"][0]["name"] == "Bengaluru"


def test_geocode_invalid_coordinates_returns_400(client):
    resp = client.get("/api/geocode", params={"q": "91.5, 200.2"})
    assert resp.status_code == 400
    body = resp.json()
    assert body["error"] == "Invalid coordinates"


def test_weather_current_not_found_returns_404(client):
    with patch(
        "app.services.geocoding.search_locations",
        new=AsyncMock(return_value=(False, [])),
    ):
        resp = client.get("/api/weather/current", params={"q": "zzzznonexistentplace123"})
        assert resp.status_code == 404
        body = resp.json()
        assert body["error"] == "Location not found"
