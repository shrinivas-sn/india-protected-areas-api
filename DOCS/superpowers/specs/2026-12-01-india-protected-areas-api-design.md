# Design Specification: India Protected Areas & Wildlife Directory API

Date: 2026-12-01
Status: Approved (Stage 4a)

## 1. Purpose & Pinned Scope

Serve a free, keyless, CORS-enabled REST JSON API and developer portal for India's National Parks and Wildlife Sanctuaries using the CC0-1.0 PM GatiShakti / MoEFCC `india_sanctuary_nationalpark_final` layer published via Bharatlas (`https://bharatlas.com/api/v1/layers/gs_wildlife/query`).

- **Included in v1:** 665 raw GIS features consolidated into 653 unique National Parks, Wildlife Sanctuaries, and dual-designated National Park/Sanctuary entities across 36 States/UTs, with WII PA codes, gazette notification metadata, area (`area_sqkm` / `area_ha`), centroids (`lat`, `lng`), 2011 Census state/district codes, biogeographic zones, habitat/fauna/flora highlights, and visitor access metadata.
- **Explicitly excluded (`not_provided`):** Conservation Reserves, Community Reserves, Biosphere Reserves, standalone Tiger Reserve zones outside National Park/Wildlife Sanctuary entries, and full polygon GeoJSON boundary geometries (v1 exposes centroids only).

## 2. Architecture & Storage Choice

- **Runtime & Frameworks:** Node.js >=22 + Express 5 (`"type": "module"`), `cors`, `express-rate-limit` (`100 req / 15 min / IP`); React 18 + Vite 5 + `react-router-dom@^6.28.0` SSG portal with `scripts/prerender.mjs`, `sitemap.xml`, `robots.txt`, `404.html`, and `og-image.png`.
- **Storage:** Committed normalized JSON (`data/areas/{areas,states,types,zones,sources,meta}.json`, ~1.2 MB) loaded into in-memory `Map` indexes (`ProtectedAreasService`). Selected over SQLite/Postgres because 653 records load in `<10 ms`, require zero external DB or native ABI compilation on Vercel Serverless (`bom1`), and yield clear git diffs under periodic SHA-256 ingest checks.

## 3. Data Integrity & Normalization Invariants

1. **Deduplication:** Exact duplicate `gid` (`105`) and multi-polygon rows sharing `(state_code, normalized_name)` (Core/Buffer zones and split sanctuary polygons) are consolidated into one area record with `source_gids`, `zones`, and `source_feature_count`.
2. **Area Null Safety:** `area_sqkm <= 0` sentinel values emit `null` (never `0`). `area_ha` values exceeding `5,000,000` or inconsistent with `area_sqkm * 100` by >100x (square-meter unit errors in upstream Karnataka rows) emit `null`.
3. **State & Zone Normalization:** Fixes upstream typos (`Jammu & Kashamir`, `West Bangal`), normalizes all 36 States/UTs to canonical names and 2-letter codes, and normalizes 73 raw `biogr_zone` strings into canonical biogeographic zones while preserving `biogeographic_zone_raw`.

## 4. API Endpoints (`/v1`)

- `GET /` (JSON info for `curl`, prerendered HTML for browser `Accept: text/html`) & `GET /health` (`Cache-Control: no-store`)
- `GET /v1/areas` (`?q=`, `?state=`, `?type=`, `?zone=`, `?min_area=`, `?max_area=`, `?established_after=`, `?sort_by=`, `?order=`, `?limit=`, `?offset=`)
- `GET /v1/areas/:id` (`pa-<gid>`, unique `slug`, or unique `wii_code`)
- `GET /v1/states` (`?q=`, `?sort_by=`, `?order=`)
- `GET /v1/states/:code/areas`
- `GET /v1/types`
- `GET /v1/zones`
- `GET /v1/sources`
- `GET /v1/meta`

All routes return `{ success: true, data, meta }` on 200 and `{ success: false, error: { code, message } }` on 400/404/429/500. Unknown enum filters return `404` listing all valid values.

## 5. Visual Identity (Field Conservation Gazette & Biogeographic Survey)

- **Palette:** `#F7F7F2` canvas, `#FFFFFF` card surface, `#EAECE2` band, `#17201B` ink, `#4D5952` muted, `#1E4D3B` Forest Reserve Pine primary, `#9C4A1A` Ochre Laterite secondary, `#2B5B75` Riverine Slate-Blue accent, `#D5D9C8` hairline borders.
- **Typography:** `Fraunces` (headings), `Plus Jakarta Sans` (body), `JetBrains Mono` (`tabular-nums` coordinates, areas, codes, SHA-256). Light-mode only, zero eyebrow labels, zero centered hero stack, zero emoji icons, max 110ms transitions disabled under `prefers-reduced-motion`.
