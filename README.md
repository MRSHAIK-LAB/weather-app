# AeroPulse Weather — Full-Stack Weather Intelligence Platform

**Assessments completed: Tech Assessment 1 and Tech Assessment 2 (Full Stack)**  
**Developer:** SHAIK CHARAN  
**Repository:** [https://github.com/MRSHAIK-LAB/weather-app-pm-accelerator](https://github.com/MRSHAIK-LAB/weather-app-pm-accelerator)

A production-ready full-stack Weather Intelligence & Historical Records web application built with **React + Vite** (frontend) and **FastAPI + SQLAlchemy** (backend). It aggregates real-time forecasts, historical climate archives, air quality metrics, live precipitation radar, location travel videos, AI-assisted weather briefings, and multi-format data exports.

---

## Table of Contents
1. [Screenshots](#screenshots)
2. [About PM Accelerator](#about-pm-accelerator)
3. [System Architecture](#system-architecture)
4. [Features](#features)
5. [Database Schema](#database-schema)
6. [Tech Stack & Project Structure](#tech-stack--project-structure)
7. [Quick Start (One-Click)](#quick-start-one-click)
8. [Manual Setup (Alternative)](#manual-setup-alternative)
9. [API Endpoints](#api-endpoints)
10. [Deployment (Render + Vercel)](#deployment-render--vercel)
11. [Error-Handling Examples](#error-handling-examples)
12. [Demo Video & Repository Access](#demo-video--repository-access)

---

## Screenshots

> _Replace placeholders below with screenshots after deployment:_

- **Weather Dashboard (Desktop & Mobile):** `![Dashboard Screenshot](./docs/screenshots/dashboard-placeholder.png)`
- **48-Hour Hourly Chart & Rain Radar:** `![Forecast & Map Screenshot](./docs/screenshots/forecast-map-placeholder.png)`
- **Saved Records, CRUD & Multi-Format Export:** `![Saved Records Screenshot](./docs/screenshots/saved-records-placeholder.png)`

---

## About PM Accelerator

Product Manager Accelerator is a mentoring and training program, led by Dr. Nancy Li, that guides people into product management, with a special focus on building web-based GenAI products. It combines mentorship with hands-on experience in cutting-edge technologies, and shares free training content on YouTube (`youtube.com/c/drnancyli`) and Instagram (`@drnancyli`).

- LinkedIn: [Product Manager Accelerator](https://www.linkedin.com/school/pmaccelerator/)

---

## System Architecture

### High-Level Component Diagram

```mermaid
flowchart LR
    U["User Browser (360px / 768px / 1280px)"] --> FE["React + Vite SPA\n(Recharts, Leaflet, Glass UI)"]
    FE -->|"REST JSON /api/*\n(Timeout + Cold-Start Retry)"| API["FastAPI Backend\n(SlowAPI, Pydantic v2, TTL Cache)"]

    subgraph BackendServices["Backend Services"]
        API --> GEO["Geocoding Service\n(Regex Coords + Resolver)"]
        API --> WX["Weather & AQI Service\n(Archive + Forecast Merger)"]
        API --> AI["AI Brief Service\n(Anthropic or Rule Engine)"]
        API --> YT["YouTube Service\n(Data API v3)"]
        API --> EXP["Export Service\n(JSON, CSV, XML, MD, PDF)"]
        API --> DB[("SQLAlchemy ORM\nSQLite / PostgreSQL")]
    end

    GEO --> OM_GEO["Open-Meteo Geocoding"]
    GEO --> NOM["Nominatim OSM\n(<= 1 req/sec)"]
    WX --> OM_WX["Open-Meteo Forecast,\nArchive & Air Quality"]
    WX --> RV["RainViewer Radar API"]
    AI --> CLAUDE["Anthropic Messages API\n(Optional)"]
    YT --> YT_API["YouTube Data API v3\n(Optional)"]
```

### Key Architectural Decisions
- **Smart Location Resolution Pipeline**: Inputs are first checked with coordinate regexes (`"12.97, 77.59"`, `"12.97N 77.59E"`) and validated (`lat ∈ [-90, 90]`, `lon ∈ [-180, 180]`), then reverse-geocoded via Nominatim. Text queries hit Open-Meteo Geocoding first and automatically fall back to throttled Nominatim (`<= 1 req/sec`, compliant `User-Agent`) for landmarks, street addresses, and postal codes. Ambiguous matches return `"Did you mean?"` candidates.
- **Unified Historical + Forecast Date Merger**: Saved record queries spanning past and future dates (`1940-01-01` through `today + 16 days`, max 31 days) split seamlessly across Open-Meteo's **Archive API** and **Forecast API**, merging daily `min`/`max`/`mean` temperatures chronologically.
- **Resilience & Rate Protection**: Outbound HTTP requests use `httpx.AsyncClient` with timeouts and exponential backoff retries, paired with a 10-minute in-memory TTL cache and `slowapi` rate limiting. The frontend handles Render free-tier cold starts (`~30–60s`) with automatic retries and status banners.
- **Zero-Key Graceful Degradation**: Core weather, forecasts, air quality, rain radar, maps, CRUD records, exports, and rule-based AI weather briefs work with **zero paid API keys**. Adding `YOUTUBE_API_KEY`, `GOOGLE_MAPS_API_KEY`, or `ANTHROPIC_API_KEY` unlocks enhanced integrations without code changes.

---

## Features

### Frontend (Tech Assessment 1)
- **Smart Location Search**: Debounced autocomplete, keyboard navigation, and `"Use my location"` browser Geolocation with reverse geocoding.
- **Ambiguity Disambiguation**: `"Did you mean?"` choices with region/country when multiple places match (e.g. Springfield).
- **Rich Current Weather Card**: Temperature, feels-like, condition text, animated SVG icons (WMO codes with day/night and wind variants), humidity, wind speed & compass direction, pressure, visibility, UV index, cloud cover, sunrise/sunset, and local time/timezone of the searched place.
- **5-Day Forecast & 48-Hour Chart**: Responsive 5-day cards plus interactive Recharts temperature + precipitation chart.
- **Air Quality (AQI)**: Color-coded US AQI badge with health guidance, PM2.5, PM10, EU AQI, and Ozone.
- **What to Wear / Pack & Extreme Alerts**: Rule-based clothing/packing advice and automatic alert banners for extreme heat, freezing temperatures, thunderstorms, heavy rain, high wind, and high UV.
- **AI Weather Brief**: Natural-language summary, packing advice, and travel tips (Claude API on backend when `ANTHROPIC_API_KEY` is configured; rule-based fallback otherwise).
- **Interactive Map & Rain Radar**: Leaflet + OpenStreetMap marker with live RainViewer precipitation radar toggle, plus optional Google Maps Embed view.
- **YouTube Travel Videos**: Displays 3–6 location travel videos when `YOUTUBE_API_KEY` is set (graceful fallback message if missing or quota-limited).
- **Compare Mode**: Side-by-side current weather and AQI comparison for any 2 locations.
- **Animated Layered Weather Background**: Fixed `z-index: -1` pure SVG/CSS/60fps `<canvas>` engine with 3 parallax hills, wind-swaying pine & leafy trees, windmill/cottage silhouettes, crystal snowflakes, rain + ground splashes, storm lightning, fog banks, night shooting stars & fireflies, and footer scene/wind/intensity demo controls.
- **Personalization & Accessibility**: `°C / °F` toggle, favorites, recent searches (`localStorage`), Dark/Light mode, glassmorphism cards with WCAG-checked contrast, `prefers-reduced-motion` support, mobile particle caps, and ARIA landmarks.

### Backend (Tech Assessment 2)
- **RESTful FastAPI Service** under `/api` with interactive OpenAPI docs at `/docs`.
- **Database Persistence (`weather_records`)**: SQLAlchemy models supporting SQLite locally (`weather.db`) and PostgreSQL in production (`DATABASE_URL` with automatic `postgres://` → `postgresql://` normalization).
- **Full CRUD + Search/Sort/Pagination**: Create, read, update (re-validating & re-fetching on date/location edits), and delete saved records.
- **5-Format Data Export**: Export all or selected (`?ids=1,2,3`) records as **JSON**, **CSV**, **XML**, **Markdown**, and **PDF** (ReportLab) with proper `Content-Type` and `Content-Disposition` headers.
- **Production Hardening**: Pydantic v2 validation, uniform `{ "error", "detail" }` error responses, global exception handlers, and `pytest` unit/integration suite.

---

## Database Schema

Table: `weather_records`

| Column | Type | Description |
| --- | --- | --- |
| `id` | `Integer` (PK) | Auto-incrementing record identifier |
| `location_input` | `String(255)` | Original query entered by the user |
| `resolved_name` | `String(255)` | Canonical place name from geocoder |
| `country` | `String(120)` | Resolved country name |
| `lat`, `lon` | `Float` | Validated geographic coordinates |
| `start_date`, `end_date` | `Date` | ISO date range (`1940-01-01` to `today + 16d`, max 31 days) |
| `temperature_data` | `JSON` | Daily `{ date, temp_min_c, temp_max_c, temp_mean_c, source }` list |
| `notes` | `Text` | Optional user notes |
| `created_at`, `updated_at` | `DateTime(TZ)` | UTC audit timestamps |

---

## Tech Stack & Project Structure

```text
weather-app-pm-accelerator/
├── .github/workflows/ci.yml   # CI: backend pytest + frontend Vite build
├── render.yaml                # Render Blueprint (FastAPI + PostgreSQL)
├── run.bat / stop.bat         # Windows one-click launcher & stopper
├── run.sh                     # macOS/Linux one-click launcher
├── backend/
│   ├── Dockerfile
│   ├── requirements.txt
│   ├── .env.example
│   ├── app/
│   │   ├── core/              # Config, DB engine, TTL cache, httpx client, rate limiter, exception handlers
│   │   ├── models/            # SQLAlchemy WeatherRecord model
│   │   ├── schemas/           # Pydantic request/response & validation schemas
│   │   ├── services/          # Geocoding, weather/AQI/radar, YouTube, AI brief, 5-format export
│   │   └── routers/           # /api/health, /api/geocode, /api/weather/*, /api/maps, /api/videos, /api/ai-brief, /api/records, /api/export
│   └── tests/                 # pytest suite (coordinates, dates, CRUD, export)
└── frontend/
    ├── .env.example
    ├── vercel.json            # SPA rewrite rules for Vercel
    └── src/
        ├── api/               # Fetch client with timeouts, retries & cold-start status hook
        ├── components/        # Dashboard, WeatherBackground, Compare Mode, Saved Records UI, Map, Charts, Modal
        ├── styles/            # Custom CSS variables, glassmorphism, light/dark & weather-adaptive themes
        └── utils/             # Unit conversions, WMO/scene helpers, wear/alert rules
```

---

## Quick Start (One-Click)

Make sure **Python 3.10+** and **Node.js 18+** are installed, then clone and run the launcher for your OS:

```bash
git clone https://github.com/MRSHAIK-LAB/weather-app-pm-accelerator.git
cd weather-app-pm-accelerator
```

- **Windows**: Double-click `run.bat` (or run `.\run.bat` in PowerShell / Command Prompt). To stop both servers, run `stop.bat`.
- **macOS / Linux**:
  ```bash
  chmod +x run.sh
  ./run.sh
  ```

The script automatically creates `backend/venv`, installs Python & npm dependencies, creates `.env` files from `.env.example`, launches both servers, waits for `/api/health`, and opens `http://localhost:5173`.

---

## Manual Setup (Alternative)

### 1. Backend Setup (FastAPI)
```bash
cd backend
python -m venv venv
# Windows:
venv\Scripts\activate
# macOS/Linux:
# source venv/bin/activate

pip install -r requirements.txt
cp .env.example .env
uvicorn app.main:app --reload --port 8000
```
- API Docs: `http://localhost:8000/docs`
- Run tests: `pytest -v`

### 2. Frontend Setup (React + Vite)
```bash
cd frontend
npm install
cp .env.example .env
npm run dev
```
- App URL: `http://localhost:5173`

### Environment Variables

#### Backend (`backend/.env`)
| Variable | Required | Default / Example | Description |
| --- | --- | --- | --- |
| `DATABASE_URL` | No | `sqlite:///./weather.db` | SQLite locally or PostgreSQL URL on Render |
| `ALLOWED_ORIGINS` | Yes (prod) | `http://localhost:5173,http://127.0.0.1:5173` | Comma-separated allowed CORS origins |
| `YOUTUBE_API_KEY` | Optional | `""` | YouTube Data API v3 key for travel videos |
| `GOOGLE_MAPS_API_KEY` | Optional | `""` | Enables Google Maps Embed alternative |
| `ANTHROPIC_API_KEY` | Optional | `""` | Enables Claude AI Weather Brief (falls back to rule-based) |

#### Frontend (`frontend/.env`)
| Variable | Required | Default / Example | Description |
| --- | --- | --- | --- |
| `VITE_API_BASE_URL` | Yes | `http://localhost:8000` | Base URL of the FastAPI backend |

---

## API Endpoints

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/health` | Health check, DB check, cache size, enabled integrations |
| `GET` | `/api/geocode?q=...` | Smart geocoding (coordinates, Open-Meteo, Nominatim fallback) |
| `GET` | `/api/weather/current?q=...` or `?lat=&lon=` | Live current weather + alternatives |
| `GET` | `/api/weather/forecast?q=...` or `?lat=&lon=` | 5-day daily + 48-hour hourly forecast |
| `GET` | `/api/weather/air-quality?lat=&lon=` | Live US/EU AQI, PM2.5, PM10, Ozone & health note |
| `GET` | `/api/maps?lat=&lon=` | OSM, RainViewer radar tile URL, optional Google Maps embed URL |
| `GET` | `/api/videos?q=<place>` | 3–6 YouTube travel videos (graceful fallback if unconfigured) |
| `GET` | `/api/ai-brief?lat=&lon=&place=...` | AI or rule-based natural-language brief & packing tips |
| `POST` | `/api/records` | Validate location & date range, fetch daily temps, save record (`201`) |
| `GET` | `/api/records` | List records with `search`, `sort_by`, `sort_order`, `page`, `limit` |
| `GET` | `/api/records/{id}` | Retrieve a single saved record (`404` if missing) |
| `PUT` / `PATCH` | `/api/records/{id}` | Update location/dates/notes and re-fetch temperatures |
| `DELETE` | `/api/records/{id}` | Delete a saved record (`204`; `404` if missing) |
| `GET` | `/api/export?format=json\|csv\|xml\|md\|pdf&ids=...` | Download records in all 5 formats with attachment headers |

---

## Deployment (Render + Vercel)

- **Live Frontend URL:** _`<https://your-vercel-app.vercel.app>`_
- **Live Backend URL:** _`<https://your-render-service.onrender.com>`_

### Backend on Render
1. Push repository to GitHub (`MRSHAIK-LAB/weather-app-pm-accelerator`).
2. Create a Blueprint from `render.yaml` (or create a Web Service + PostgreSQL database manually with Root Directory `backend`, Build `pip install -r requirements.txt`, Start `uvicorn app.main:app --host 0.0.0.0 --port $PORT`).
3. Set `DATABASE_URL` (from Render Postgres), `ALLOWED_ORIGINS` (your Vercel URL), and optional `YOUTUBE_API_KEY`, `GOOGLE_MAPS_API_KEY`, `ANTHROPIC_API_KEY`.

### Frontend on Vercel
1. Import the GitHub repository on Vercel with **Root Directory** set to `frontend` and **Framework Preset** set to `Vite`.
2. Set environment variable `VITE_API_BASE_URL` to your Render backend URL (e.g. `https://your-render-service.onrender.com`).
3. Deploy, then update `ALLOWED_ORIGINS` on Render to include the deployed Vercel URL.
4. _Note:_ Render free-tier services sleep after inactivity (~30–60s cold start). The frontend automatically retries and informs the user while waking up.

---

## Error-Handling Examples

- **Location not found (`404`)**:
  ```json
  {
    "error": "Location not found",
    "detail": "No matching place found for 'zzzznotacity'. Try a city name, postal code, landmark, or coordinates (e.g. '12.97, 77.59')."
  }
  ```
- **Invalid coordinates (`400`)**:
  ```json
  {
    "error": "Invalid coordinates",
    "detail": "Latitude 95.0 is out of range. Latitude must be between -90 and 90."
  }
  ```
- **Invalid date range (`422`)**:
  ```json
  {
    "error": "Validation error",
    "detail": "start_date must be on or before end_date."
  }
  ```

---

## Demo Video & Repository Access

- **Demo Video Link:** _`<Add Loom / YouTube unlisted demo link here>`_
- **Repository Visibility:** This repository ([https://github.com/MRSHAIK-LAB/weather-app-pm-accelerator](https://github.com/MRSHAIK-LAB/weather-app-pm-accelerator)) is **public**. *(If ever switched to private, share access with `community@pmaccelerator.io` and `hr@pmaccelerator.io`.)*
