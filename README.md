# India Protected Areas & Wildlife Directory API

Free, keyless REST JSON API and developer portal for India's **National Parks and Wildlife Sanctuaries**, normalized from the **CC0-1.0 PM GatiShakti / MoEFCC (`gs_wildlife`)** layer (`653` deduplicated protected areas from `665` raw GIS features across `36` States and Union Territories).

> **Scope & License Notice:** v1 covers National Parks (`95`), Wildlife Sanctuaries (`554`), and dual-designated National Park/Sanctuary entities (`4`) under **CC0-1.0 Public Domain** via [Bharatlas](https://bharatlas.com/view/gs_wildlife) and [DataMeet / ramSeraph](https://github.com/ramSeraph/indian_admin_boundaries/releases/tag/forests), with attribution to MoEFCC, PM GatiShakti, and the Wildlife Institute of India ([WII Copyright Policy](https://wii.gov.in/copyright-policy)). Conservation Reserves, Community Reserves, Biosphere Reserves, standalone Project Tiger boundary tables, and polygon GeoJSON geometries are excluded in v1. Missing or zero-sentinel `area_sqkm` values and square-meter `area_ha` unit anomalies emit `null`, never `0`.

## Endpoints (`/v1`)

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/health` (and `/`) | Service status, dataset counts, exclusions, and CC0-1.0 attribution |
| `GET` | `/v1/areas` | Search & filter all 653 protected areas (`?q=`, `?state=`, `?type=`, `?zone=`, `?min_area=`, `?max_area=`, `?established_after=`, `?sort_by=`, `?order=`, `?limit=`, `?offset=`) |
| `GET` | `/v1/areas/:id` | Single protected area dossier by `id` (`pa-651`), unique `slug` (`kaziranga-national-park`), or unique WII code (`LD01`) |
| `GET` | `/v1/states` | All 36 States/UTs with park/sanctuary counts and known area totals (`?q=`, `?sort_by=`, `?order=`) |
| `GET` | `/v1/states/:code` | Single State/UT summary by 2-letter code (`AS`, `KA`, `WB`) or slug |
| `GET` | `/v1/states/:code/areas` | Protected areas within a State/UT with `/v1/areas` filters and sorting |
| `GET` | `/v1/types` | Designation counts (`national_park`, `wildlife_sanctuary`, `national_park_and_sanctuary`) |
| `GET` | `/v1/zones` | Rodgers & Panwar biogeographic zone distribution (`10` zones plus `unspecified`) |
| `GET` | `/v1/sources` | CC0-1.0 source manifest and raw SHA-256 digest |
| `GET` | `/v1/meta` | Global counts, scope boundaries, and CC0-1.0 license metadata |

## Development & Verification

```bash
npm install
npm test
npm run test:frontend
npm run build
npm --prefix frontend run test:build
npm --prefix frontend run verify:seo
```

## Licence

Code: MIT (see LICENSE). Data: CC0-1.0 Public Domain (https://creativecommons.org/publicdomain/zero/1.0/) with attribution to MoEFCC, PM GatiShakti, WII, DataMeet, and Bharatlas

Attribution: Source: Ministry of Environment, Forest and Climate Change (MoEFCC) & PM GatiShakti (india_sanctuary_nationalpark_final) via Bharatlas / DataMeet (CC0-1.0), incorporating Wildlife Institute of India (WII) PA codes.

<!-- identity:start -->
## Built by

Built and maintained by [Shrinivas Nemagoudar](https://www.shrinivasn.com/) ([GitHub](https://github.com/shrinivas-sn)). Why this API exists, and how to report a bug, a data error or a feature request: [About page](https://india-protected-areas-api.vercel.app/about).
More free India data APIs by Shrinivas Nemagoudar: [23 more on the About page](https://india-protected-areas-api.vercel.app/about#more-apis).
<!-- identity:end -->
