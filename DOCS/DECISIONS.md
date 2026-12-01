# Decisions Log

Decisions for `india-protected-areas-api`. Written before the code that follows them.

## 2026-12-01 — Scaffold & Criterion 1 Re-Verification

- **Project location:** `E:\OSC\api-projects\projects\india-protected-areas-api\` (slug `india-protected-areas`), standalone git repo on `main`, matching sibling repos inside `E:\OSC\api-projects\`.
- **Tech stack:** Node.js >=22 + Express 5 (`"type": "module"`), `cors`, `express-rate-limit`, React 18 + Vite 5 + `react-router-dom@^6.28.0` per `CONVENTIONS.md` and `DOCS/SEO-AND-INDEXING-GUIDE.md`.
- **Criterion 1 Re-Verification (Live Ingestion Path):**
  - `https://bharatlas.com/api/v1/layers/gs_wildlife/query?limit=2000` (`200 OK`, JSON) serves all 665 PM GatiShakti / MoEFCC `india_sanctuary_nationalpark_final` features (2024 snapshot).
  - `https://bharatlas.com/view/gs_wildlife` (`200 OK`) explicitly declares `"license": "https://creativecommons.org/publicdomain/zero/1.0/"` (**CC0-1.0**), matching `ramSeraph/indian_admin_boundaries` (`forests` release, `GatiShakti_Wildlife_Sanctuaries_and_National_Parks`, CC0-1.0).
  - `wiienvis.nic.in` is unreachable (`fetch failed`) and `eiacp.moef.gov.in/drc/eiacp/centre/WII` returns `404`; `https://wii.gov.in/copyright-policy` (`200 OK`) confirms WII's open reproduction policy with prominent source acknowledgement.
  - **Pinned v1 Scope:** v1 ingests exclusively from the CC0-1.0 `bharatlas` `gs_wildlife` endpoint (665 raw features -> 653 deduplicated National Parks & Wildlife Sanctuaries across 36 States/UTs) with attribution to MoEFCC / PM GatiShakti, WII, DataMeet, and Bharatlas. Conservation Reserves, Community Reserves, Biosphere Reserves, standalone Tiger Reserve zones outside NP/WLS entries, and full polygon GeoJSON geometries are excluded from v1 (`not_provided`).

## 2026-12-01 — Design & Data Contract Decisions (Stage 4a)

- **Multi-Polygon Consolidation & Exact-Duplicate Removal (`ingest/lib/normalize.js`):**
  - Raw `gs_wildlife` contains 665 rows including exact duplicate `gid: "105"` (`Buhvum Wildlife Sanctuary`) and split Core/Buffer/fragment polygons sharing identical `(state_code, normalized_name)` (Pench MP, Satpura, Kanha, Bhoramdeo, Bandhavgarh, Panna, Sanjay, Kathlaur-Kushlian, Sohagibarwa).
  - Consolidating identical `(state_code, normalized_name)` rows yields **653** unique protected areas without double-counting area or duplicating search results, while preserving `source_gids`, `zones`, and `source_feature_count`.
- **Missing Area & Unit-Anomaly Null Safety:**
  - `area_sqkm <= 0` sentinel values (e.g. `0.0` on Binog, Saraswati, Flat, Snark, Shravathy Valley) emit `area_sqkm: null` — never `0`.
  - Upstream Karnataka `area_ha` values stored in square meters (`2.2E8`, `4.6E8`, `1.7E7`, `2300000.0`) fail the `area_ha` vs `area_sqkm * 100` consistency guard and emit `area_ha: null` (keeping `area_sqkm` authoritative).
- **State & Biogeographic Zone Canonicalization:**
  - Canonicalizes upstream typos (`Jammu & Kashamir` -> `Jammu & Kashmir`, `West Bangal` -> `West Bengal`, `Lakshadweep (UT)` -> `Lakshadweep`, `Ladakh UT` -> `Ladakh`, `Andaman & Nicobar` -> `Andaman & Nicobar Islands`) with 2-letter state codes (`36` States/UTs).
  - Maps 73 raw `biogr_zone` text variants into canonical Rodgers & Panwar biogeographic zones (`trans-himalaya`, `himalaya`, `desert`, `semi-arid`, `western-ghats`, `deccan-peninsula`, `gangetic-plain`, `coasts`, `north-east`, `islands`, or `unspecified` when missing), preserving `biogeographic_zone_raw`.
- **Storage Choice (Committed Normalized JSON + In-Memory `Map` Indexes):**
  - Chosen over SQLite/Postgres: ~1.2 MB static dataset (653 records) loads in `<10 ms`, requires zero external DB or native ABI on Vercel Serverless (`bom1`), and produces deterministic diffs.
- **API Endpoints (`/v1`):**
  - `GET /`, `GET /health`, `GET /v1/areas`, `GET /v1/areas/:id`, `GET /v1/states`, `GET /v1/states/:code/areas`, `GET /v1/types`, `GET /v1/zones`, `GET /v1/sources`, `GET /v1/meta`.
- **Visual Identity (Field Conservation Gazette & Biogeographic Survey):**
  - Differentiated from Bharatlas and all 12 sibling portals: warm parchment-moss canvas (`#F7F7F2`), crisp field card (`#FFFFFF`), pressed-sage band (`#EAECE2`), pine-charcoal ink (`#17201B`), Forest Reserve Pine (`#1E4D3B`), Ochre Laterite (`#9C4A1A`), Riverine Slate-Blue (`#2B5B75`), hairline border (`#D5D9C8`).
  - Typography: `Fraunces` (headings), `Plus Jakarta Sans` (body), `JetBrains Mono` (`tabular-nums` coordinates, area sq km, WII codes, SHA-256). Light-mode only, zero eyebrow labels, zero centered hero stack, zero emoji icons, max 110ms transitions disabled under `prefers-reduced-motion`.
- **Manifest (`api.json`):** `deploy.*` is `null`, `repo` is `null`, `routes` is `[]`, and `submission.targets` is `[]` pre-deploy.
- **Implementation Workflow Choice (Stage 4b/4c):** Executing directly via TDD (`superpowers:test-driven-development`) inside `E:\OSC\api-projects\projects\india-protected-areas-api\` with strict `npm run verify`, §4d quality gates, and §4e local HTTP + Chromium Playwright verification.

## 2026-12-01 — Quality Gates & Verification Audit (Stage 4d & 4e)

- `prod-bug-auditor` attempt 1: STARTED (fixing `kaziranga-national-park` -> `kaziranga-national-park-core` and `AS01` -> `AS02` in portal presets/examples/guides caught by §4e Playwright)
