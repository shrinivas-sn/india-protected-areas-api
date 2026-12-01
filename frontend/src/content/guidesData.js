import snapshot from '../generated/snapshot.json' with { type: 'json' };

const counts = snapshot.meta?.counts || {
  areas: 653,
  raw_features: 665,
  states: 36,
  national_parks: 95,
  wildlife_sanctuaries: 554,
  dual_designation: 4,
};

export const GUIDES = [
  {
    id: 'pm-gatishakti-protected-areas-taxonomy',
    title: 'How PM GatiShakti Wildlife Features Are Consolidated Into 653 Areas',
    seoTitle: 'Deduplicating GatiShakti Wildlife Polygons — PA API',
    summary: `Consolidating ${counts.raw_features} CC0-1.0 GIS features into ${counts.areas} National Parks and Wildlife Sanctuaries across ${counts.states} States/UTs.`,
    readTime: '4 min read',
    category: 'Data Normalization',
    date: '2026-12-01',
    keywords: ['PM GatiShakti wildlife', 'Indian National Parks API', 'Core Buffer deduplication', 'CC0-1.0'],
    sections: [
      {
        heading: 'Consolidating Core, Buffer, and Split Polygon Rows',
        content: `The upstream PM GatiShakti gs_wildlife layer emits ${counts.raw_features} raw rows because reserves such as Kanha, Bandhavgarh, Satpura, Panna, Sanjay, and Bhoramdeo appear twice (Core Zone and Buffer Zone), Sohagibarwa appears four times across split fragments, and Buhvum (gid 105) is duplicated verbatim. Grouping identical (state_code, name) records yields ${counts.areas} deduplicated entities (${counts.national_parks} National Parks, ${counts.wildlife_sanctuaries} Wildlife Sanctuaries, and ${counts.dual_designation} dual-designated reserves) while preserving source_gids and zones.`,
        code: 'curl "https://india-protected-areas-api.vercel.app/v1/areas/kanha-national-park"',
      },
      {
        heading: 'Explicit v1 Scope Boundaries (What This API Excludes)',
        content:
          'This v1 API is scoped strictly to National Parks and Wildlife Sanctuaries from the CC0-1.0 PM GatiShakti layer and does not include Conservation Reserves, Community Reserves, or Biosphere Reserves. Standalone Project Tiger core/buffer boundary tables outside National Park and Wildlife Sanctuary records are not included in v1. Full polygon GeoJSON boundary geometries are also excluded from v1 — every record returns centroid coordinates (lat, lng) alongside verified area metadata.',
        code: 'curl "https://india-protected-areas-api.vercel.app/v1/meta"',
      },
      {
        heading: 'Cross-State Parks With Shared Names',
        content:
          'When a park spans a state border with separate state notifications — such as Pench National Park in Madhya Pradesh (MP04, gid 600/601) and Pench National Park in Maharashtra (MH04, gid 4) — both state entities are preserved with globally unique slugs (pench-national-park-mp and pench-national-park-mh).',
        code: 'curl "https://india-protected-areas-api.vercel.app/v1/areas?q=pench"',
      },
    ],
  },
  {
    id: 'handling-missing-areas-and-hectare-unit-anomalies',
    title: 'Handling Missing Areas and Hectare Unit Anomalies Safely',
    seoTitle: 'Null-Safe Area & Hectare Guards — PA API',
    summary:
      'Why 10 zero-sentinel records emit area_sqkm: null and why upstream square-meter hectare outliers are never served as raw numbers.',
    readTime: '4 min read',
    category: 'Data Integrity',
    date: '2026-12-01',
    keywords: ['area_sqkm null safety', 'wildlife sanctuary area India', 'Shravathy Valley LTM', 'Bhadra Tiger Reserve'],
    sections: [
      {
        heading: 'Sentinel Zero Values Emit null, Never 0',
        content:
          'Ten records in the upstream GatiShakti layer — including Shravathy Valley LTM Wildlife Sanctuary (pa-662), Siroy National Park (pa-63), Binog (pa-663), and Kondakarla Bird Wildlife Sanctuary (pa-627) — encode missing area_sqkm as null or 0.0. Ingestion converts any area_sqkm <= 0 to null so downstream area filters (?min_area=) and state totals never treat missing measurements as 0 km².',
        code: 'curl "https://india-protected-areas-api.vercel.app/v1/areas/pa-662"',
      },
      {
        heading: 'Rejecting Square-Meter Values Stored in Hectare Columns',
        content:
          'Four Karnataka records (Bhadra Tiger Reserve 4.6E8, Shravathy Valley LTM 2.2E8, Arabithittu 1.7E7, and Attiveri 2300000.0) store square meters inside the raw area_ha field rather than hectares. Every area_ha value above 5,000,000 ha or inconsistent with area_sqkm * 100 is normalized to null while keeping verified area_sqkm intact.',
        code: 'curl "https://india-protected-areas-api.vercel.app/v1/states/KA/areas?sort_by=area_sqkm&order=desc&limit=5"',
      },
      {
        heading: 'State Typo Canonicalization Across 36 States and UTs',
        content:
          'Raw upstream attributes spell Jammu & Kashmir as "Jammu & Kashamir" and West Bengal as "West Bangal", and mix UT suffixes. Ingestion normalizes all 36 States/UTs to canonical names and 2-letter codes (JK, WB, LD, LA, AN) so /v1/states/WB/areas and /v1/states/west-bengal/areas always match reliably.',
        code: 'curl "https://india-protected-areas-api.vercel.app/v1/states/WB/areas"',
      },
    ],
  },
  {
    id: 'biogeographic-zones-and-wii-codes',
    title: 'Querying India’s 10 Biogeographic Zones and WII Protected Area Codes',
    seoTitle: 'Biogeographic Zones & WII Codes — PA API',
    summary:
      'How 73 raw habitat zone labels map to Rodgers & Panwar’s 10 biogeographic zones and how /v1/areas/:id resolves WII codes.',
    readTime: '4 min read',
    category: 'Biogeography',
    date: '2026-12-01',
    keywords: ['biogeographic zones India', 'Rodgers Panwar', 'WII PA code', 'Western Ghats sanctuaries'],
    sections: [
      {
        heading: 'Normalizing 73 Text Variants Into 10 Biogeographic Zones',
        content:
          'The raw biogr_zone column uses 73 inconsistent strings such as "Gangetic plain", "Lower Gangetic plain.", "Indo-Gangetic Plains", and "Southern Highlands: Western Ghats". Ingestion maps every string onto India’s 10 canonical Rodgers & Panwar biogeographic zones (trans-himalaya through islands) plus unspecified for 22 unlabelled reserves, while preserving biogeographic_zone_raw.',
        code: 'curl "https://india-protected-areas-api.vercel.app/v1/zones"',
      },
      {
        heading: 'Filtering Sanctuaries and Parks by Zone and Area',
        content:
          'Combine ?zone=, ?type=, and ?min_area= on /v1/areas to query large Western Ghats parks or high-altitude Himalayan reserves without client-side text matching. Unknown zone or type parameters return HTTP 404 listing every valid value.',
        code: 'curl "https://india-protected-areas-api.vercel.app/v1/areas?zone=western-ghats&type=national_park"',
      },
      {
        heading: 'Resolving Unique vs Shared WII Codes on /v1/areas/:id',
        content:
          'Most reserves carry a unique Wildlife Institute of India code such as LD01 (Dr. Salim Ali Pitti Bird Sanctuary) or AS01 (Kaziranga), which /v1/areas/:id resolves directly alongside id (pa-651) and slug. Where the GatiShakti shapefile reuses a code across split sub-units (such as AP08 or MH12), /v1/areas/:id returns 404 AMBIGUOUS_WII_CODE listing the exact id and slug choices.',
        code: 'curl "https://india-protected-areas-api.vercel.app/v1/areas/LD01"',
      },
    ],
  },
];
