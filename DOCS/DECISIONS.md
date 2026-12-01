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
