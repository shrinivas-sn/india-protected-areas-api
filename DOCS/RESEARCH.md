# Candidate: India Protected Areas & Wildlife Directory API

Date: 2026-09-25
Researched by: api-idea-scout (discovery mode, deep research via subagent)

## Idea

A free, keyless REST API serving India's complete Protected Area Network: 106 National Parks,
567 Wildlife Sanctuaries, 105 Conservation Reserves, 220+ Community Reserves, 56 Tiger
Reserves, and 18 Biosphere Reserves — with official gazette notification details, area,
state/district location, habitat type, biogeographic zone, and visitor travel information.

Eco-tourism platforms, wildlife photography apps, conservation research tools, environmental
impact assessment dashboards, and educational projects all need structured access to India's
protected area registry. Today there is no dedicated, developer-friendly REST API for this.

## Data source

Multiple complementary official sources, all openly licensed:

1. **PM GatiShakti National Master Plan / MoEFCC layer** — 665 National Parks + Wildlife
   Sanctuaries with geospatial boundaries, gazette notification details, and area data.
   Mirrored by Bharatlas and ramSeraph on GitHub.
   - Bharatlas: `https://bharatlas.com/view/gs_wildlife`
   - ramSeraph: `https://github.com/ramSeraph/indian_admin_boundaries/releases/tag/forests`
   - Live API endpoint: `https://bharatlas.com/api/v1/layers/gs_wildlife/query`

2. **data.gov.in** — Tabular datasets: "State-wise List of National Parks" (106 parks),
   "State-wise List and Area of Wildlife Sanctuaries."

3. **Wildlife Institute of India (WII) / ENVIS** — Master registry with Conservation Reserves,
   Community Reserves, Tiger Reserves, Biosphere Reserves. Published as HTML tables and PDFs
   (no API, but copyright permits free reproduction).

Sources:
- https://bharatlas.com/api/v1/layers/gs_wildlife/query
- https://github.com/ramSeraph/indian_admin_boundaries/releases/tag/forests
- https://data.gov.in
- http://wiienvis.nic.in/Database/Protected_Area_854.aspx

## License findings

**PM GatiShakti / Bharatlas / ramSeraph dataset:**
Licensed under **CC0-1.0 (Public Domain)** — the most permissive license possible. Zero
restrictions on use, redistribution, or derivative works.

**data.gov.in datasets:**
Licensed under **Government Open Data License - India (GODL)**:
> "All users are provided a worldwide, royalty-free, non-exclusive license to use, adapt,
> publish, translate, display, add value, and create derivative works for all lawful
> commercial and non-commercial purposes."

**Wildlife Institute of India website copyright:**
> "Material featured on this site may be reproduced free of charge in any format or media
> without requiring specific permission. This is subject to the material being reproduced
> accurately and not being used in a derogatory manner or in a misleading context."

All three sources — CC0, GODL, and WII's standard NIC policy — cleanly permit redistribution.

Criterion 1 is a clean **pass**.

## Duplication check

**public-apis.io & public-apis GitHub:** Zero results for Indian wildlife, national parks,
or protected areas. The only "National Park" entry is the US NPS API.

**Global alternatives:**
- Protected Planet API (UNEP-WCMC): Requires token, **strictly forbids commercial use**.
  Commercial access redirected to IBAT ($5,000+/year).
- IBAT: Enterprise pricing starting at $5,000/year.
- Google Places / Mapbox: Return parks as generic tourist POIs without gazette data, area,
  conservation designations, or boundaries. Pay-per-request pricing.

**Bharatlas `gs_wildlife` API:**
A raw GIS query endpoint exists at `bharatlas.com/api/v1/layers/gs_wildlife/query` — keyless,
120 req/min. However, it returns raw parquet column/row arrays (not RESTful JSON resources),
covers only 665 parks + sanctuaries (no Conservation Reserves, Community Reserves, Tiger
Reserves, Biosphere Reserves), and has sparse metadata fields outside southern states.
This is a GIS data layer, not a developer-facing domain API.

**GitHub repos:** Only static data archives (ramSeraph, datameet) and student frontend demos.
No hosted REST service.

Criterion 2 is a clean **pass** — no developer-facing domain API exists. Bharatlas is a GIS
layer dump, not the same product.

## Update cadence

Protected area declarations are gazette notifications — new parks, redesignations, and
boundary revisions happen infrequently (a handful per year across the country). The GatiShakti
dataset timestamp is 2024. WII's ENVIS database updates when new gazette notifications are
issued.

No fixed published schedule exists for updates. Quarterly or semi-annual verification is more
than sufficient, but the cadence claim rests on the nature of gazette-paced administrative
data rather than a documented SLA.

Criterion 3 is **unconfirmed** — no published update schedule, same profile as LGD and RTO.

## Scope sketch

A clean, 5-endpoint v1:
- `GET /v1/areas` — List all protected areas, filterable by type (national_park,
  wildlife_sanctuary, tiger_reserve, biosphere_reserve, conservation_reserve, community_reserve),
  state, and biogeographic zone
- `GET /v1/areas/{slug}` — Detailed record: gazette notification, area (sq km), habitat,
  travel info, species highlights
- `GET /v1/states/{state_code}/areas` — All protected areas within a state
- `GET /v1/types` — Enum of designation types with counts
- `GET /v1/search?q=kaziranga` — Free-text search by name

Data volume: ~1,000 protected areas total across all categories. ~500 KB–1 MB flat JSON.
Directly comparable to calendar-api/lgd-admin-hierarchy-api.

Criterion 4 is a clean **pass**.

## Scorecard

| # | Criterion | Result |
|---|---|---|
| 1 | Data source exists & is legally redistributable | **pass** — CC0-1.0 (GatiShakti/Bharatlas), GODL (data.gov.in), and WII NIC open reproduction policy all permit redistribution |
| 2 | Not already well-served | **pass** — No developer-facing domain API exists; Bharatlas is a raw GIS layer, Protected Planet forbids commercial use, Google/Mapbox lack conservation metadata |
| 3 | Sane update cadence | **unconfirmed** — Gazette-paced, infrequent changes, but no published schedule |
| 4 | Buildable v1 scope | **pass** — ~1,000 records across 5 endpoints, sub-1 MB dataset |
| 5 | Awesome-list submission fit | **pass** — Keyless, CORS-enabled, HTTPS, zero auth, CC0/GODL data |

## Verdict: go

Criteria 1, 2, 5 pass cleanly. Strong niche serving eco-tourism developers, conservation
researchers, environmental impact tools, and educational platforms. Triple-redundant legal
basis (CC0 + GODL + NIC policy). Modest scope, clean build.

## 2026-12-01 — Live Ingestion Path & Criterion 1 Re-Verification

Re-verified all source URLs prior to scaffolding (`E:\OSC\api-projects\projects\india-protected-areas-api\`):
- **`https://bharatlas.com/api/v1/layers/gs_wildlife/query?limit=2000`** (`200 OK`, JSON): live and returns all **665** PM GatiShakti / MoEFCC `india_sanctuary_nationalpark_final` records (`101` National Parks, `560` Wildlife Sanctuaries, `4` dual-listed `National Park/Sanctuary`; `36` States/UTs; centroids `_lat`/`_lng`, WII PA codes, gazette notification fields, `area_sqkm`, `area_ha`, `habitat`, `biogr_zone`, `animals`, `plants`, and visitor travel fields).
- **`https://bharatlas.com/view/gs_wildlife`** (`200 OK`): Schema.org JSON-LD explicitly declares `"license": "https://creativecommons.org/publicdomain/zero/1.0/"` (**CC0-1.0**). Mirrors `ramSeraph/indian_admin_boundaries` (`forests` release, `GatiShakti_Wildlife_Sanctuaries_and_National_Parks`, CC0-1.0).
- **`wiienvis.nic.in`** (`fetch failed`) & **`eiacp.moef.gov.in/drc/eiacp/centre/WII`** (`404`): unreachable/404; **`https://wii.gov.in/copyright-policy`** (`200 OK`) confirms WII's open reproduction policy with attribution.
- **Pinned v1 Ingestion Scope:** v1 ingests the **665** CC0-1.0 National Parks & Wildlife Sanctuaries from `bharatlas.com/api/v1/layers/gs_wildlife/query` with MoEFCC / PM GatiShakti / DataMeet / Bharatlas attribution. Conservation Reserves, Community Reserves, Biosphere Reserves, standalone Tiger Reserve zones outside NP/WLS entries, and polygon GeoJSON geometries are explicitly excluded in v1 (`not_provided`). Upstream data anomalies (`area_sqkm <= 0` sentinel zeros, scientific-notation `area_ha` outliers like `2.2E8` on Shravathy Valley LTM, and state typos `Jammu & Kashamir` / `West Bangal`) are sanitized cleanly (`null` for missing/zero areas, canonical state names).
