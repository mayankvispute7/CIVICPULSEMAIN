---
name: civic-pulse-engineering
description: >
  Project-specific engineering standards, core intelligence engines, processing
  pipeline, data-integrity taxonomy, MapLibre geospatial rules, municipal UI
  direction, and performance constraints for the Civic Pulse platform. Use on
  any Civic Pulse feature, bugfix, data pipeline, API, or UI/map change.
---

# Civic Pulse Engineering

**Civic Pulse** is an **Urban Infrastructure Intelligence & Coordination Platform** built for city planners, civil engineers, and municipal rapid-response teams.

Reference docs (read on demand rather than duplicating here):
- [README.md](../../../README.md) — product overview, stack, local setup, deployment
- [API_CONTRACT.md](../../../API_CONTRACT.md) — strict backend/frontend API contract (`success`/`data`/`meta` & error envelopes)
- [frontend/AGENTS.md](../../../frontend/AGENTS.md) — Next.js version-specific guidance (`node_modules/next/dist/docs/`)
- [backend/CLUSTERING_AUDIT.md](../../../backend/CLUSTERING_AUDIT.md) & [backend/BACKEND_MANUAL_TEST_GUIDE.md](../../../backend/BACKEND_MANUAL_TEST_GUIDE.md)

---

## Core Engines

1. **Connected Infrastructure Intelligence** — spatial/temporal clustering, geolocation, and infrastructure asset matching.
2. **Coordination & Intervention Intelligence** — cross-problem analysis, department coordination, and ranked intervention options.
3. **Evidence & Accountability Intelligence** — immutable audit trails, verification checks, and evidence ledgers.
4. **Decision & Learning Intelligence** — human-approved execution, outcome tracking, and institutional memory.

## Engineering Standards

- **Frontend:** Next.js (App Router), React, TypeScript, Tailwind CSS, React Query.
- **Backend:** Python, FastAPI, SQLAlchemy, Alembic, Pydantic.
- **Database & Geospatial:** PostgreSQL + PostGIS (spatial indexing); SQLite only where configured for local/test compatibility.
- **Mapping:** MapLibre GL JS (migrating/standardising from existing Leaflet views in `frontend/src/components/maps/`).
- **Architecture:** Modular monolith (`backend/app/api/routers`, `backend/app/services`, `backend/app/models`, `backend/app/schemas`).
- **Environment:** Docker-based development (and local `venv` / `npm` workflows); build reusable, testable components.
- **Contract Discipline:** Frontend MUST NOT invent backend fields; backend MUST NOT silently alter response envelopes defined in [API_CONTRACT.md](../../../API_CONTRACT.md).

## Core Processing Workflow

Every failure lifecycle must preserve all intelligence stages in sequence:

`Intake → Validation → Normalisation → Duplicate Detection → Geolocation → Infrastructure Matching → Cross-Problem Analysis → Historical Checks → Department Analysis → Investigation → Coordination → Recommendation → Human Approval → Execution → Verification → Outcome Tracking`

- **Never skip intelligence stages to improve processing speed.**

## Data Integrity

Explicitly label and separate provenance across storage, API responses, and UI:

- `REAL_DATA`
- `SYNTHETIC_DATA`
- `MODEL_ESTIMATE`
- `ASSUMPTION`
- `AI_GENERATED`
- `EVIDENCE`

- **Never present AI-generated conclusions or model estimates as verified facts.**

## Map Requirements

- Satellite and hybrid basemaps with readable geographic locality and road labels.
- MapLibre GL JS vector and raster sources (pair with `maplibre-tile-sources`, `maplibre-cartography`, and `maplibre-fonts-glyphs` skills).
- Infrastructure overlays and complaint clustering (inserting data layers below symbol layers so labels remain legible).
- Readable labels/markers across bright and dark imagery (high-contrast text + semi-transparent halos).
- Reliable geographic data and proper basemap/data attribution.

## Design Requirements

- **Premium professional light theme first** — enterprise municipal operations experience.
- Clear typography, strong information hierarchy, and restrained semantic colours.
- Map-centred infrastructure workflows (Situation Map, Case Workspace, Intervention Lab, Evidence Ledger, Execution & Memory).
- Avoid generic AI dashboard aesthetics (cliché gradients, neon dark-mode defaults, decorative card clutter). Pair with `ui-ux-pro-max`, `frontend-design`, and `web-design-guidelines`.

## Performance & Reliability

- Designed to support **12,500+ complaints** cleanly.
- Efficient bulk processing (CSV/batch intake) and PostGIS spatial indexing.
- Server-side pagination for large complaint, cluster, and ledger queries.
- Idempotent processing, controlled concurrency, safe caching/result reuse, and auditable retries and failure recovery.

## Development Rules

1. **Inspect before changing:** read the target module, schemas, callers, and tests before editing.
2. **Preserve existing functionality:** keep working routes, contracts, and data flows intact.
3. **Avoid unnecessary dependencies** and **do not overengineer.**
4. **Test changes:** run relevant `pytest` / verification scripts and `npm run lint` / `npm run build`.
5. **Never claim unverified results:** report only observed tool/test output (pair with `gravitas` skill).
