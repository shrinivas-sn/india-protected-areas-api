# Implementation Plan: India Protected Areas & Wildlife Directory API

Date: 2026-12-01
Spec: `DOCS/superpowers/specs/2026-12-01-india-protected-areas-api-design.md`

## Phase 1: Ingestion & Normalization (`ingest/` + `data/areas/`)
- Write unit tests (`ingest/test/normalize.test.js`) covering state canonicalization, area null/unit-anomaly guards (`<= 0`, square-meter `area_ha` outliers), biogeographic zone mapping, and multi-polygon deduplication (`Core Zone` + `Buffer Zone` / split fragments).
- Implement `ingest/lib/normalize.js` and `ingest/ingest.js` (`--check-only` + live fetch from `https://bharatlas.com/api/v1/layers/gs_wildlife/query?limit=2000`, SHA-256 provenance, deterministic JSON output to `data/areas/*.json`).
- Run `npm run ingest` and write dataset integrity tests (`ingest/test/data.test.js`).

## Phase 2: Backend API (`backend/` + `api/index.js`)
- Write service & HTTP integration tests (`backend/test/service.test.js`, `backend/test/api.test.js`) covering `/`, `/health`, `/v1/areas`, `/v1/areas/:id`, `/v1/states`, `/v1/states/:code/areas`, `/v1/types`, `/v1/zones`, `/v1/sources`, `/v1/meta`, `400`/`404` envelopes, CORS `*`, `nosniff`, `no-store` on `/health`, rate limit `429`, and prerendered HTML routing.
- Implement `backend/src/areas-service.js`, `backend/src/app.js`, `backend/src/index.js`, and `api/index.js`.

## Phase 3: Field Conservation Gazette Portal (`frontend/`)
- Build `frontend/` React 18 + Vite 5 + `react-router-dom@^6.28.0` portal with `build-snapshot.mjs`, `og-image.png` (`og-image.mjs`), `prerender.mjs` (emitting 8 pages + `sitemap.xml` + `robots.txt` + `404.html` with `noindex`), and `verify-seo.mjs`.
- Implement pages: `HomePage` (National Parks & Sanctuaries Directory Explorer + Area Dossier + State/Type/Zone quick filters), `PlaygroundPage`, `DocsPage`, `GuidesPage` (3 data-backed technical guides), `StatusPage`, `NotFoundPage`.
- Add `snapshot.test.mjs`, `ssr.test.mjs`, `guides.test.mjs`, and `after-build/dist.test.mjs`.

## Phase 4: Verification, Quality Gates & §4e E2E
- Run `npm run verify`, `manifest.js validate`, `portal-routing-config`, `docs-route-parity`, `guide-claims`, §4d gates (`no-ai-slop`, `no-ai-slop-writing`, `security-review`, `prod-bug-auditor`), and §4e local HTTP + Chromium Playwright checks (`1280x800` & `390x844`).
- Stop at `prod-audit-passed` per §5.
