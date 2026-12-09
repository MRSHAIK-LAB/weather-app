import csv
import io
import json
import xml.etree.ElementTree as ET
from unittest.mock import AsyncMock, patch

from app.schemas.record import DailyTemperatureEntry
from app.schemas.weather import GeoLocation


def _seed_record(client, name="Bengaluru", note="Tech trip"):
    mock_loc = GeoLocation(
        name=name,
        display_name=f"{name}, India",
        country="India",
        lat=12.9716,
        lon=77.5946,
    )
    mock_temps = [
        DailyTemperatureEntry(
            date="2025-03-01",
            temp_min_c=19.5,
            temp_max_c=31.2,
            temp_mean_c=25.4,
            source="archive",
        )
    ]
    with (
        patch("app.routers.records.resolve_location", new=AsyncMock(return_value=(mock_loc, []))),
        patch("app.routers.records.fetch_daily_temperatures", new=AsyncMock(return_value=mock_temps)),
    ):
        resp = client.post(
            "/api/records",
            json={
                "location": name,
                "start_date": "2025-03-01",
                "end_date": "2025-03-01",
                "notes": note,
            },
        )
        assert resp.status_code == 201
        return resp.json()["id"]


def test_export_all_five_formats(client):
    rec_id = _seed_record(client)

    # 1. JSON
    r_json = client.get("/api/export", params={"format": "json"})
    assert r_json.status_code == 200
    assert "application/json" in r_json.headers["content-type"]
    assert "weather_records.json" in r_json.headers["content-disposition"]
    parsed_json = json.loads(r_json.text)
    assert len(parsed_json) == 1
    assert parsed_json[0]["id"] == rec_id

    # 2. CSV
    r_csv = client.get("/api/export", params={"format": "csv"})
    assert r_csv.status_code == 200
    assert "text/csv" in r_csv.headers["content-type"]
    assert "weather_records.csv" in r_csv.headers["content-disposition"]
    rows = list(csv.reader(io.StringIO(r_csv.text)))
    assert rows[0][0] == "record_id"
    assert rows[1][2] == "Bengaluru, India"

    # 3. XML
    r_xml = client.get("/api/export", params={"format": "xml"})
    assert r_xml.status_code == 200
    assert "application/xml" in r_xml.headers["content-type"]
    assert "weather_records.xml" in r_xml.headers["content-disposition"]
    root = ET.fromstring(r_xml.text)
    assert root.tag == "weather_records"
    assert root.find("record").attrib["id"] == str(rec_id)

    # 4. Markdown
    r_md = client.get("/api/export", params={"format": "md"})
    assert r_md.status_code == 200
    assert "text/markdown" in r_md.headers["content-type"]
    assert "weather_records.md" in r_md.headers["content-disposition"]
    assert "# Weather Records Export" in r_md.text
    assert "Bengaluru, India" in r_md.text

    # 5. PDF
    r_pdf = client.get("/api/export", params={"format": "pdf", "ids": str(rec_id)})
    assert r_pdf.status_code == 200
    assert r_pdf.headers["content-type"] == "application/pdf"
    assert "weather_records.pdf" in r_pdf.headers["content-disposition"]
    assert r_pdf.content.startswith(b"%PDF-")


def test_export_invalid_format_and_ids(client):
    r_bad_fmt = client.get("/api/export", params={"format": "xlsx"})
    assert r_bad_fmt.status_code == 400
    assert r_bad_fmt.json()["error"] == "Invalid export format"

    r_bad_ids = client.get("/api/export", params={"format": "json", "ids": "1,abc"})
    assert r_bad_ids.status_code == 400
    assert r_bad_ids.json()["error"] == "Invalid record IDs"
