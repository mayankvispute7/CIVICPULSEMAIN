# Civic Pulse

**From Disconnected Complaints to Coordinated, Verified Resolution.**

Civic Pulse is an **Urban Infrastructure Intelligence & Coordination Platform** that ingests citizen infrastructure complaints, clusters spatial and temporal failure hotspots, audits supporting evidence with explicit data provenance, screens 5-year recurrence exposure, compares costed engineering interventions, and tracks work-order execution, photographic verification, post-event outcomes, and institutional learning.

![Civic Pulse Overview](docs/screenshots/1.png)

---

## Problem Statement & Motivation

Municipal agencies often manage infrastructure failures through fragmented ticketing queues where hundreds of individual complaints describe the same underlying drainage bottleneck, road cave-in, or recurring flood pocket. Without spatial clustering, longitudinal memory, or verification gates:

- Duplicate emergency dispatches treat recurring symptoms repeatedly instead of fixing root causes.
- Teams lack trace-backed evidence linking terrain, rainfall correlation, complaint clusters, and prior interventions.
- Completed work orders are rarely checked against photographic proof or monitored under subsequent weather stress to build institutional memory.

## How Civic Pulse Differs from a Standard Complaint Portal

| Traditional Complaint Portal | Civic Pulse |
| :--- | :--- |
| Tracks isolated citizen tickets one by one | Clusters dense geographic and temporal reports (`DBSCAN` / `HDBSCAN`) into failure corridors |
| Stops at "ticket closed" | Connects investigation → simulation → work order → field photo verification → outcome → memory |
| Mixes observations and guesses | Enforces explicit provenance tags (`REAL_DATA`, `SYNTHETIC_DATA`, `MODEL_ESTIMATION`, `ASSUMPTION`, `AI_GENERATED`, `EVIDENCE`) |
| Repeats temporary cleanings endlessly | Tracks relapse cadence (`45–180 days`) and compares structural vs reactive interventions against budget/crew caps |
| Static pin drops on plain maps | MapLibre GL JS Hybrid satellite imagery paired with OpenFreeMap vector roads, localities, and search |

---

## Key Implemented Features

- **CSV & Individual Complaint Intake (`/intake`):** Validates and ingests bulk municipal CSV uploads, normalizes fields, and prepares geographic records for clustering.
- **MapLibre GL JS Hybrid Situation Map (`/situation`):** Renders Esri World Imagery beneath transparent OpenFreeMap / OpenMapTiles vector roads, boundaries, POIs, and neighborhood labels (`Hybrid`, `Streets`, and `Satellite` modes), Nominatim location search, cluster `flyTo` camera animations, paginated Cluster Explorer, and overview reset.
- **Ten-Stage Case Intelligence Workspace (`/cases/[id]`):** Connected workflow spanning `Understand → Investigate → History → Predict → Simulate & Decision Copilot → Execute → Verify → Outcome → Memory → What Did We Learn?`.
- **Sequential Failure Chain & Evidence Ledger:** Animates domain failure mechanisms (trigger → runoff → terrain → bottleneck → impact → complaints) paired with confidence scores, sources, assumptions, and limitations.
- **Auditable Recurrence Screening & Intervention Simulator:** Computes a transparent weighted screening probability (`Historical 25%`, `Infrastructure 25%`, `Rainfall 20%`, `Complaints 15%`, `Prior Fixes 15%`), compares 8 candidate interventions across cost, duration, and risk reduction under dynamic budget/worker constraints, and persists decisions.
- **Work Order Execution Gantt & Replanning Copilot:** Persists approved resolution plans into active work orders with task dependencies, crew/equipment metadata, field checklist updates, and weather/delay replanning logs.
- **Field Photo Verification & Human Sign-Off:** Accepts multipart image uploads and browser camera snapshots, runs non-conclusive heuristic quality/manipulation checks, preserves original files, and gates `VERIFIED` status behind human engineering approval.
- **Simulated Weather Trigger Outcomes & Searchable Memory (`/memory`):** Logs before/after outcome observations under controlled scenario triggers (`Monsoon 2026 — Phase 1`, `Cyclone Warning — Red Alert`, `Unseasonal Heavy Downpour`), reconciles prediction vs reality, and indexes verified institutional lessons.

---

## End-to-End Platform Workflow

```text
  Observe ──▶ Understand ──▶ Simulate ──▶ Decide ──▶ Act ──▶ Verify ──▶ Learn
     │            │             │           │         │        │          │
  CSV/Report   Clustering,   5-Yr Risk &  Executive  Work     Photo      Outcome
  Ingestion &  Fingerprint   8 Costed     Copilot &  Order    Upload &   Triggers &
  GIS Map      & History     Options      Approval   Gantt    Human Gate Memory Search
```

---

## System Architecture (Implemented)

```text
+-----------------------------------------------------------------------+
|                Frontend: Next.js 16 App Router + React 19             |
|  TypeScript · Tailwind CSS v4 · React Query · Recharts · Framer Motion |
|                                                                       |
|   / (Overview)    /intake    /situation (MapLibre GL JS)    /cases    |
|   /cases/[id] (10-stage Workspace)      /execution          /memory   |
+-----------------------------------+-----------------------------------+
                                    | REST JSON + Multipart Uploads
                                    | (NEXT_PUBLIC_API_URL -> /api/v1)
                                    v
+-----------------------------------------------------------------------+
|                    Backend: Python 3.13 + FastAPI                     |
|   Routers: ingestion · complaints · analysis · execution · outcomes    |
|   Services: Clustering · FailureAnalysis · InterventionEngine ·        |
|             Execution · Verification · Outcome · Learning · Geospatial |
|   ORM & Migrations: SQLAlchemy 2 + Pydantic v2 + Alembic               |
+------------------------+-----------------------------+----------------+
                         |                             |
                         v                             v
      +----------------------------------+   +--------------------------+
      | Database Layer                   |   | External Tile & Geocode  |
      | · SQLite WAL (local default)     |   | Services (Client Map):   |
      | · PostgreSQL + PostGIS (config)  |   | · Esri World Imagery     |
      | · Local disk /uploads/evidence   |   | · OpenFreeMap Vector/PBF |
      +----------------------------------+   | · OSM Nominatim Search   |
                                             +--------------------------+
```

---

## Technology Stack

### A. Currently Implemented in Repository

| Layer | Technologies Used |
| :--- | :--- |
| **Frontend Framework** | Next.js `16.3.8` (App Router), React `19.2.8`, TypeScript `5`, Tailwind CSS `4` |
| **Frontend Data & Visualization** | `@tanstack/react-query` `5`, Recharts `3`, Framer Motion `14`, Lucide React, `date-fns` `4` |
| **Geospatial & Mapping** | `maplibre-gl` `6` (`Hybrid` Esri Imagery + OpenFreeMap OpenMapTiles vector labels & Nominatim search); `leaflet` / `react-leaflet` retained in `package.json` |
| **Backend API & Validation** | Python `3.13`, FastAPI, Uvicorn, Pydantic `2`, `pydantic-settings`, `python-multipart`, `aiofiles` |
| **Data & Spatial Clustering** | Pandas, NumPy, `scikit-learn`, `hdbscan`, Shapely |
| **Database & Migrations** | SQLAlchemy `2`, Alembic (`backend/alembic/versions/61c646e9ca50_initial_schema.py`), `psycopg2-binary`, `geoalchemy2`, SQLite (local development default) |
| **Verification & Testing** | `pytest`, `pytest-asyncio`, `httpx` / FastAPI `TestClient`, ESLint `9` (`eslint-config-next`) |

### B. Planned Engineering Roadmap (Not Yet Implemented)

- **Containerization & Orchestration:** `Dockerfile` and `docker-compose.yml` for reproducible multi-service local and cloud environments (no Docker files currently exist in the repository).
- **CI/CD & Cloud Deployment Pipelines:** GitHub Actions workflows for automated lint/test/build gates and managed Vercel / Render / PostgreSQL deployment definitions.
- **External Telemetry & AI Adapters:** Production connectors for live IMD/OpenMeteo rainfall feeds, Copernicus EO change detection, and optional LLM synthesis (`LLM_PROVIDER`, `EO_PROVIDER`, `WEATHER_PROVIDER`).
- **Hydraulic Modeling & Municipal ERP Sync:** Calibrated SWMM/2D flood-depth simulation and bi-directional integration with municipal work-order ERP systems.

---

## Application Screenshots

All screenshots below reflect the implemented UI workflow in strict sequence:

### 1. Civic Pulse Landing Overview
![Civic Pulse Home](docs/screenshots/1.png)

### 2. Complaint Ingestion & Processing Summary
![Complaint Ingestion](docs/screenshots/2.1.png)
![Complaint Ingestion Results](docs/screenshots/2.2.png)

### 3. Hybrid MapLibre Situation Map & Cluster Explorer
![Situation Map](docs/screenshots/3.png)

### 4. Case Overview — Understand Stage
![Understand Stage](docs/screenshots/4.png)

### 5. Investigation Screening & Animated Failure Chain
![Investigate Stage](docs/screenshots/5.png)

### 6. Historical Relapse Timeline (Synthetic Context)
![History Stage](docs/screenshots/6.png)

### 7. Screening Recurrence Forecast & 5-Year Baseline
![Predict Stage](docs/screenshots/7.png)

### 8. Intervention Simulator & Constraint Ranking
![Simulate Stage](docs/screenshots/8.png)

### 9. Active Work Order & Execution Gantt Timeline
![Execute Stage](docs/screenshots/9.png)

### 10. Impact Analysis — Simulated Trigger Outcomes
![Outcome Stage](docs/screenshots/10.png)

---

## Local Development Setup

### Prerequisites
- **Node.js:** v18+ (tested with Next.js 16)
- **Python:** 3.10+ (tested on Python 3.13)

### 1. Backend Setup (`backend/`)

```bash
cd backend
python -m venv venv
# Windows:
venv\Scripts\activate
# Linux / macOS:
# source venv/bin/activate

pip install -r requirements.txt
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

Interactive OpenAPI documentation is automatically served by FastAPI once running:
- **Swagger UI:** `http://localhost:8000/docs`
- **ReDoc:** `http://localhost:8000/redoc`
- **Health Check:** `http://localhost:8000/health`

### 2. Frontend Setup (`frontend/`)

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:3000` in your browser.

---

## Environment Variables

Copy the committed safe example files without adding real secrets to Git:

- **Backend:** copy `backend/.env.example` → `backend/.env`
  ```ini
  USE_SQLITE=true
  DATABASE_URL=postgresql://postgres:postgres@localhost:5432/civicpulse
  CORS_ORIGINS=http://localhost:3000,http://localhost:3001
  UPLOAD_DIR=./uploads
  CLUSTERING_MIN_SAMPLES=2
  CLUSTERING_SPATIAL_EPS_METERS=500
  CLUSTERING_TEMPORAL_DAYS=90
  ```
- **Frontend:** copy `frontend/.env.example` → `frontend/.env.local`
  ```ini
  NEXT_PUBLIC_API_URL=http://localhost:8000/api/v1
  ```

---

## Database & Migrations

- **Local Development (Default):** When `USE_SQLITE=true` (configured in `backend/app/core/config.py`), SQLAlchemy initializes tables in local SQLite WAL mode at `backend/app/civicpulse.db`.
- **PostgreSQL / PostGIS Mode:** Set `USE_SQLITE=false`, configure `DATABASE_URL` in `backend/.env`, and apply Alembic schema migrations from `backend/`:
  ```bash
  cd backend
  alembic upgrade head
  ```

---

## Architecture & API Contracts

- [`API_CONTRACT.md`](API_CONTRACT.md) — Backend/frontend resource identifiers and contract expectations
- [`Architecture.md`](Architecture.md) — Platform module structure and engineering design notes
- [`DATA_CONTRACT.md`](DATA_CONTRACT.md) — Data provenance and schema rules
- [`DATA_SOURCES.md`](DATA_SOURCES.md) — External dataset, basemap attribution, and source disclosures

---

## Testing & Verification Commands

Run these checks directly from the repository directories:

```bash
# Backend isolated end-to-end case workflow regression test
cd backend
pytest tests/test_case_workflow.py -v

# Frontend TypeScript check, ESLint, and production build
cd frontend
npx tsc --noEmit
npm run lint
npm run build
```

*(Note: `backend/tests/test_health.py` runs `Base.metadata.drop_all()` against the configured engine in `teardown_module`; run `pytest tests/test_case_workflow.py -v` for isolated regression verification with a temporary SQLite database.)*

---

## Deployment & Container Status

- **Docker:** Not currently configured in this repository (`Dockerfile` / `docker-compose.yml` are planned on the roadmap).
- **Cloud Hosting:** The frontend (`frontend/`) is compatible with Next.js hosting (such as Vercel, configured with Root Directory = `frontend` and `NEXT_PUBLIC_API_URL` pointing to the deployed FastAPI backend) and the backend (`backend/`) runs under standard Uvicorn/FastAPI hosts (configured with `CORS_ORIGINS` and PostgreSQL `DATABASE_URL`). No verified live deployment URL is attached in this baseline repository.

---

## Limitations & Data Provenance Disclosures

- **Provenance Separation:** Records are tagged throughout the backend and UI using `REAL_DATA`, `SYNTHETIC_DATA`, `MODEL_ESTIMATION`, `ASSUMPTION`, `AI_GENERATED`, and `EVIDENCE`.
- **Screening Estimates:** The 5-year recurrence model (`82%`, `8–12` events, `150–282` complaints) is a deterministic weighted screening heuristic, not a calibrated flood-depth or weather forecast.
- **Simulated Triggers & Heuristics:** Historical relapse examples (`2024–2025`) and post-intervention weather stress triggers (`Monsoon 2026 — Phase 1`, `Cyclone Warning — Red Alert`, `Unseasonal Heavy Downpour`) are clearly labeled simulation/synthetic records rather than live meteorological feeds.
- **Verification Safeguards:** Image manipulation/AI-synthesis checks are probabilistic indicators only; evidence is never auto-rejected and requires human engineering approval before entering verified Infrastructure Memory.

---

## Contributing & Project Information

- **Repository:** `https://github.com/mayankvispute7/CIVICPULSEMAIN`
- **Maintainer:** Mayank Vispute (`visputemayank007@gmail.com`)
- Contributions should preserve API contracts (`API_CONTRACT.md`), keep provenance fields intact, and verify both `pytest tests/test_case_workflow.py -v` and `npm run build` before opening a pull request.
