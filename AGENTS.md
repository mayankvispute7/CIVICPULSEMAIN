# AGENTS.md — Civic Pulse

## Project Overview

**Civic Pulse** is an Urban Infrastructure Intelligence & Coordination Platform that ingests municipal infrastructure complaints, clusters spatial/temporal failures, audits evidence, recommends interventions, and tracks execution outcomes.

See [README.md](README.md) for product overview and setup, and [API_CONTRACT.md](API_CONTRACT.md) for the backend/frontend API envelope contract.

## Essential Architecture

Modular monolith split into `backend/` and `frontend/`:

- **Backend (`backend/app/`):** Python + FastAPI (`api/routers/`), services (`services/`), SQLAlchemy/Alembic (`models/`, `db/`), Pydantic (`schemas/`), PostgreSQL + PostGIS (with SQLite support in local/test setups), scikit-learn + HDBSCAN spatial clustering.
- **Frontend (`frontend/src/`):** Next.js App Router + React + TypeScript (`app/`), Tailwind CSS, React Query, API clients (`services/api/`), UI & map components (`components/maps/` — Leaflet currently, standardising on MapLibre GL JS). Note [frontend/AGENTS.md](frontend/AGENTS.md) for Next.js version-specific docs (`node_modules/next/dist/docs/`).

## Important Constraints

- **Token & Context Efficiency (Progressive Disclosure):** Do NOT read the entire repository for small tasks; inspect only the relevant files, schemas, callers, and tests first. Load a skill's `SKILL.md` only when the task requires that domain expertise.
- **API Contract:** Frontend MUST NOT invent backend fields; backend MUST NOT silently change response envelopes (`API_CONTRACT.md`).
- **Processing Integrity:** Never skip intelligence stages (`Intake → Validation → Normalisation → Duplicate Detection → Geolocation → Infrastructure Matching → Cross-Problem Analysis → Historical Checks → Department Analysis → Investigation → Coordination → Recommendation → Human Approval → Execution → Verification → Outcome Tracking`).
- **Data Provenance:** Keep `REAL_DATA`, `SYNTHETIC_DATA`, `MODEL_ESTIMATE`, `ASSUMPTION`, `AI_GENERATED`, and `EVIDENCE` explicitly separated; never present AI/model outputs as verified facts.
- **Scale & UI:** Design for 12,500+ complaints (PostGIS spatial indexing, server-side pagination, idempotent retries) and a light-first enterprise municipal operations UI.

## Development Commands

**Backend (`backend/`):**
```bash
cd backend
venv\Scripts\activate          # Linux/macOS: source venv/bin/activate
uvicorn app.main:app --reload  # http://localhost:8000
```

**Frontend (`frontend/`):**
```bash
cd frontend
npm run dev                    # http://localhost:3000
```

## Testing Requirements

Run targeted checks for every code change and report only observed results:

- **Backend unit/integration tests:** `cd backend` → `pytest` (runs `backend/tests/`)
- **Backend E2E / verification scripts (when applicable):** `backend/e2e_test.py`, `backend/e2e_test_full.py`, `scripts/verify_*.py`
- **Frontend lint & production build:** `cd frontend` → `npm run lint` and `npm run build`

## Project Skills (`.agents/skills/`)

Load on demand when the task matches:

- **Civic Pulse Standards:** [civic-pulse-engineering](.agents/skills/civic-pulse-engineering/SKILL.md) — domain engines, pipeline, data integrity, scale, and rules.
- **Reliability & Verification:** [gravitas](.agents/skills/gravitas/SKILL.md) — scoped reconnaissance, contract-checked verification, evidence-backed reporting.
- **UI/UX Design Intelligence:** [ui-ux-pro-max](.agents/skills/ui-ux-pro-max/SKILL.md) — design systems, tokens, accessibility, and stack guidance (`scripts/search.py`).
- **Visual Direction:** [frontend-design](.agents/skills/frontend-design/SKILL.md) — intentional typography, palette, layout, and anti-cliché UI polish.
- **UI Audit:** [web-design-guidelines](.agents/skills/web-design-guidelines/SKILL.md) — Web Interface Guidelines review (`file:line` audit).
- **MapLibre Cartography:** [maplibre-cartography](.agents/skills/maplibre-cartography/SKILL.md) — label/halo legibility on imagery, marker contrast, layer ordering.
- **MapLibre Sources:** [maplibre-tile-sources](.agents/skills/maplibre-tile-sources/SKILL.md) — GeoJSON vs vector/raster tiles, thresholds, hybrid basemap + overlay composition.
- **MapLibre Fonts & Glyphs:** [maplibre-fonts-glyphs](.agents/skills/maplibre-fonts-glyphs/SKILL.md) — `glyphs` URL, `font-faces`, local-font fallback, non-Latin script rendering.
