/**
 * Normalization, multi-polygon consolidation, area unit-anomaly guards, and
 * canonical JSON dataset assembly for India Protected Areas (PM GatiShakti / Bharatlas gs_wildlife, CC0-1.0).
 */

export const LICENSE_NAME = 'CC0-1.0 Public Domain';
export const LICENSE_URL = 'https://creativecommons.org/publicdomain/zero/1.0/';
export const DATASET_VIEW_URL = 'https://bharatlas.com/view/gs_wildlife';
export const DATASET_API_URL = 'https://bharatlas.com/api/v1/layers/gs_wildlife/query?limit=2000';
export const GATISHAKTI_MIRROR_URL =
  'https://github.com/ramSeraph/indian_admin_boundaries/releases/tag/forests';
export const WII_COPYRIGHT_URL = 'https://wii.gov.in/copyright-policy';

export const ATTRIBUTION =
  'Source: Ministry of Environment, Forest and Climate Change (MoEFCC) & PM GatiShakti (india_sanctuary_nationalpark_final) via Bharatlas / DataMeet (CC0-1.0), incorporating Wildlife Institute of India (WII) PA codes.';

export const SCOPE =
  'Covers 653 deduplicated National Parks and Wildlife Sanctuaries (from 665 PM GatiShakti / Bharatlas gs_wildlife features) across 36 Indian States/UTs with centroids, WII codes, gazette metadata, area (sq km), biogeographic zones, and visitor access details.';

export const NOT_PROVIDED = [
  'Conservation Reserves, Community Reserves, and Biosphere Reserves (v1 is scoped to National Parks and Wildlife Sanctuaries)',
  'Standalone Project Tiger core/buffer boundary tables outside National Park and Wildlife Sanctuary records',
  'Full polygon GeoJSON boundary geometries (v1 exposes latitude/longitude centroids and area metadata)',
];

const STATE_CANONICAL_MAP = new Map([
  ['andaman & nicobar', { code: 'AN', name: 'Andaman & Nicobar Islands' }],
  ['andaman & nicobar islands', { code: 'AN', name: 'Andaman & Nicobar Islands' }],
  ['andhra pradesh', { code: 'AP', name: 'Andhra Pradesh' }],
  ['arunachal pradesh', { code: 'AR', name: 'Arunachal Pradesh' }],
  ['assam', { code: 'AS', name: 'Assam' }],
  ['bihar', { code: 'BR', name: 'Bihar' }],
  ['chandigarh', { code: 'CH', name: 'Chandigarh' }],
  ['chhattisgarh', { code: 'CG', name: 'Chhattisgarh' }],
  ['dadra & nagar haveli', { code: 'DN', name: 'Dadra & Nagar Haveli' }],
  ['daman & diu', { code: 'DD', name: 'Daman & Diu' }],
  ['delhi', { code: 'DL', name: 'Delhi' }],
  ['goa', { code: 'GA', name: 'Goa' }],
  ['gujarat', { code: 'GJ', name: 'Gujarat' }],
  ['haryana', { code: 'HR', name: 'Haryana' }],
  ['himachal pradesh', { code: 'HP', name: 'Himachal Pradesh' }],
  ['jammu & kashamir', { code: 'JK', name: 'Jammu & Kashmir' }],
  ['jammu & kashmir', { code: 'JK', name: 'Jammu & Kashmir' }],
  ['jharkhand', { code: 'JH', name: 'Jharkhand' }],
  ['karnataka', { code: 'KA', name: 'Karnataka' }],
  ['kerala', { code: 'KL', name: 'Kerala' }],
  ['ladakh', { code: 'LA', name: 'Ladakh' }],
  ['ladakh ut', { code: 'LA', name: 'Ladakh' }],
  ['lakshadweep', { code: 'LD', name: 'Lakshadweep' }],
  ['lakshadweep (ut)', { code: 'LD', name: 'Lakshadweep' }],
  ['madhya pradesh', { code: 'MP', name: 'Madhya Pradesh' }],
  ['maharashtra', { code: 'MH', name: 'Maharashtra' }],
  ['manipur', { code: 'MN', name: 'Manipur' }],
  ['meghalaya', { code: 'ML', name: 'Meghalaya' }],
  ['mizoram', { code: 'MZ', name: 'Mizoram' }],
  ['nagaland', { code: 'NL', name: 'Nagaland' }],
  ['odisha', { code: 'OD', name: 'Odisha' }],
  ['orissa', { code: 'OD', name: 'Odisha' }],
  ['puducherry', { code: 'PY', name: 'Puducherry' }],
  ['pondicherry', { code: 'PY', name: 'Puducherry' }],
  ['punjab', { code: 'PB', name: 'Punjab' }],
  ['rajasthan', { code: 'RJ', name: 'Rajasthan' }],
  ['sikkim', { code: 'SK', name: 'Sikkim' }],
  ['tamil nadu', { code: 'TN', name: 'Tamil Nadu' }],
  ['telangana', { code: 'TS', name: 'Telangana' }],
  ['tripura', { code: 'TR', name: 'Tripura' }],
  ['uttar pradesh', { code: 'UP', name: 'Uttar Pradesh' }],
  ['uttarakhand', { code: 'UK', name: 'Uttarakhand' }],
  ['west bangal', { code: 'WB', name: 'West Bengal' }],
  ['west bengal', { code: 'WB', name: 'West Bengal' }],
]);

export const BIOGEOGRAPHIC_ZONES = [
  { id: 'trans-himalaya', label: 'Trans-Himalaya', wii_zone_number: 1 },
  { id: 'himalaya', label: 'Himalaya', wii_zone_number: 2 },
  { id: 'desert', label: 'Desert', wii_zone_number: 3 },
  { id: 'semi-arid', label: 'Semi-Arid', wii_zone_number: 4 },
  { id: 'western-ghats', label: 'Western Ghats', wii_zone_number: 5 },
  { id: 'deccan-peninsula', label: 'Deccan Peninsula', wii_zone_number: 6 },
  { id: 'gangetic-plain', label: 'Gangetic Plain', wii_zone_number: 7 },
  { id: 'coasts', label: 'Coasts', wii_zone_number: 8 },
  { id: 'north-east', label: 'North-East', wii_zone_number: 9 },
  { id: 'islands', label: 'Islands', wii_zone_number: 10 },
  { id: 'unspecified', label: 'Unspecified in Source', wii_zone_number: null },
];

const ZONE_META = new Map(BIOGEOGRAPHIC_ZONES.map((z) => [z.id, z]));

export const DESIGNATIONS = [
  {
    id: 'national_park',
    label: 'National Park',
    description: 'Areas notified under Section 35 of the Wild Life (Protection) Act, 1972.',
  },
  {
    id: 'wildlife_sanctuary',
    label: 'Wildlife Sanctuary',
    description: 'Areas notified under Section 18/26A of the Wild Life (Protection) Act, 1972.',
  },
  {
    id: 'national_park_and_sanctuary',
    label: 'National Park & Sanctuary',
    description: 'Areas carrying dual National Park and Wildlife Sanctuary designation in the PM GatiShakti layer.',
  },
];

export function cleanText(val) {
  if (val === null || val === undefined) return null;
  const s = String(val).replace(/\s+/g, ' ').trim();
  return s || null;
}

export function slugifyName(name) {
  return String(name || '')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/\./g, '')
    .replace(/&/g, ' and ')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function normalizeState(raw) {
  const cleaned = cleanText(raw);
  if (!cleaned) {
    throw new Error('Missing state in protected area record');
  }
  const hit = STATE_CANONICAL_MAP.get(cleaned.toLowerCase());
  if (!hit) {
    throw new Error(`Unmapped state '${cleaned}'`);
  }
  return {
    code: hit.code,
    name: hit.name,
    slug: slugifyName(hit.name),
  };
}

export function normalizeDesignation(rawCategory) {
  const s = String(rawCategory || '').trim().toLowerCase();
  if (s === 'national park/sanctuary') {
    return { designation: 'national_park_and_sanctuary', label: 'National Park & Sanctuary' };
  }
  if (s.includes('national park')) {
    return { designation: 'national_park', label: 'National Park' };
  }
  if (s.includes('sanctuary')) {
    return { designation: 'wildlife_sanctuary', label: 'Wildlife Sanctuary' };
  }
  throw new Error(`Unknown designation '${rawCategory}'`);
}

export function normalizeBiogeographicZone(rawZone) {
  const cleaned = cleanText(rawZone);
  if (!cleaned) return ZONE_META.get('unspecified');
  const low = cleaned.toLowerCase();

  let id = 'unspecified';
  if (low.includes('trans-himalay')) id = 'trans-himalaya';
  else if (low.includes('island')) id = 'islands';
  else if (low.includes('western ghat')) id = 'western-ghats';
  else if (low.includes('semi-arid') || low.includes('punjab')) id = 'semi-arid';
  else if (low.includes('desert') || low.includes('arid zone')) id = 'desert';
  else if (low.includes('coast') || low.includes('marine')) id = 'coasts';
  else if (low.includes('north-east') || low.includes('north east') || low.includes('garo hills')) id = 'north-east';
  else if (low.includes('himalay') || low.includes('shivalik, himalayan')) id = 'himalaya';
  else if (
    low.includes('deccan') ||
    low.includes('eastern ghats') ||
    low.includes('central plateau') ||
    low.includes('chota nagpur') ||
    low.includes('satpura') ||
    low.includes('southern tropical mixed')
  ) {
    id = 'deccan-peninsula';
  } else if (low.includes('gangetic')) {
    id = 'gangetic-plain';
  }

  return ZONE_META.get(id);
}

export function parseAreaSqkm(raw) {
  if (raw === null || raw === undefined || raw === '') return null;
  const num = Number(raw);
  if (!Number.isFinite(num) || num <= 0) return null;
  return Math.round(num * 100) / 100;
}

export function parseAreaHa(raw, areaSqkm) {
  if (raw === null || raw === undefined || raw === '') return null;
  const num = Number(raw);
  // Reject <=0 and >5M ha (4.6E8 m^2 corruption in upstream Karnataka rows)
  if (!Number.isFinite(num) || num <= 0 || num > 5_000_000) return null;
  if (areaSqkm !== null && areaSqkm > 0) {
    const expectedHa = areaSqkm * 100;
    const ratio = num / expectedHa;
    if (ratio > 10 || ratio < 0.01) return null;
  }
  return Math.round(num * 100) / 100;
}

export function parseYear(raw) {
  const s = cleanText(raw);
  if (!s || !/^\d{4}$/.test(s)) return null;
  const yr = Number.parseInt(s, 10);
  if (yr < 1850 || yr > 2026) return null;
  return yr;
}

function roundCoord(val) {
  if (typeof val !== 'number' || !Number.isFinite(val)) return null;
  return Math.round(val * 1_000_000) / 1_000_000;
}

function padCode(raw, width) {
  const s = cleanText(raw);
  if (!s || !/^\d+$/.test(s)) return null;
  return s.padStart(width, '0');
}

function pickBestText(existing, incoming) {
  if (!existing) return incoming || null;
  if (!incoming) return existing;
  return incoming.length > existing.length ? incoming : existing;
}

function normalizeRawFeature(row) {
  const state = normalizeState(row.state);
  const name = cleanText(row.name);
  if (!name) throw new Error(`Missing name on gid=${row.gid}`);

  const officialName = cleanText(row.pa_name) || name;
  const desig = normalizeDesignation(row.category);
  const zone = normalizeBiogeographicZone(row.biogr_zone);
  const areaSqkm = parseAreaSqkm(row.area_sqkm);
  const areaHa = parseAreaHa(row.area_ha, areaSqkm);

  return {
    gid: String(row.gid),
    state,
    name,
    official_name: officialName,
    designation: desig.designation,
    designation_label: desig.label,
    raw_category: cleanText(row.category),
    wii_code: cleanText(row.code),
    district: cleanText(row.district),
    circle: cleanText(row.circle),
    division: cleanText(row.division),
    census_2011_state_code: padCode(row.st_2011, 2),
    census_2011_district_code: padCode(row.dt_2011, 3),
    area_sqkm: areaSqkm,
    area_ha: areaHa,
    established_year: parseYear(row.esta_year),
    notification_no: cleanText(row.notif_no),
    notification_date: cleanText(row.notif_dat),
    notification_year: parseYear(row.notif_year),
    biogeographic_zone: zone.id,
    biogeographic_zone_label: zone.label,
    biogeographic_zone_raw: cleanText(row.biogr_zone),
    habitat: cleanText(row.habitat),
    fauna_highlights: cleanText(row.animals),
    flora_highlights: cleanText(row.plants),
    best_time_to_visit: cleanText(row.best_time),
    access: {
      by_air: cleanText(row.by_air),
      by_rail: cleanText(row.by_rail),
      by_road: cleanText(row.by_road),
      by_sea: cleanText(row.by_sea),
    },
    stay: cleanText(row.stay),
    office_address: cleanText(row.address),
    contact: cleanText(row.contact),
    centroid: {
      lat: roundCoord(row._lat),
      lng: roundCoord(row._lng),
    },
    zone_tag: cleanText(row.zone),
    upstream_source: cleanText(row.source),
  };
}

export function buildDataset(rawRows, provenance) {
  const groups = new Map();

  for (const raw of rawRows) {
    const feat = normalizeRawFeature(raw);
    const key = `${feat.state.code}::${feat.name.toLowerCase()}`;
    if (!groups.has(key)) {
      groups.set(key, [feat]);
    } else {
      const existingList = groups.get(key);
      // Skip exact duplicate gid (e.g. Buhvum gid 105)
      if (!existingList.some((x) => x.gid === feat.gid)) {
        existingList.push(feat);
      }
    }
  }

  const prelim = [];
  const baseSlugCounts = new Map();

  for (const list of groups.values()) {
    list.sort((a, b) => Number(a.gid) - Number(b.gid));
    const primary = list[0];
    const baseSlug = slugifyName(primary.name);
    baseSlugCounts.set(baseSlug, (baseSlugCounts.get(baseSlug) || 0) + 1);

    const zones = [...new Set(list.map((x) => x.zone_tag).filter(Boolean))];
    const rawCats = [...new Set(list.map((x) => x.raw_category).filter(Boolean))];
    const gids = list.map((x) => x.gid);

    const avgLat =
      list.every((x) => x.centroid.lat !== null)
        ? roundCoord(list.reduce((s, x) => s + x.centroid.lat, 0) / list.length)
        : primary.centroid.lat;
    const avgLng =
      list.every((x) => x.centroid.lng !== null)
        ? roundCoord(list.reduce((s, x) => s + x.centroid.lng, 0) / list.length)
        : primary.centroid.lng;

    let merged = { ...primary };
    for (const other of list.slice(1)) {
      merged.area_sqkm = merged.area_sqkm ?? other.area_sqkm;
      merged.area_ha = merged.area_ha ?? other.area_ha;
      merged.established_year = merged.established_year ?? other.established_year;
      merged.notification_no = merged.notification_no ?? other.notification_no;
      merged.notification_date = merged.notification_date ?? other.notification_date;
      merged.notification_year = merged.notification_year ?? other.notification_year;
      merged.habitat = pickBestText(merged.habitat, other.habitat);
      merged.fauna_highlights = pickBestText(merged.fauna_highlights, other.fauna_highlights);
      merged.flora_highlights = pickBestText(merged.flora_highlights, other.flora_highlights);
      merged.best_time_to_visit = pickBestText(merged.best_time_to_visit, other.best_time_to_visit);
      merged.stay = pickBestText(merged.stay, other.stay);
      merged.office_address = pickBestText(merged.office_address, other.office_address);
      merged.contact = pickBestText(merged.contact, other.contact);
    }

    prelim.push({
      id: `pa-${primary.gid}`,
      baseSlug,
      wii_code: merged.wii_code,
      name: merged.name,
      official_name: merged.official_name,
      designation: merged.designation,
      designation_label: merged.designation_label,
      raw_categories: rawCats,
      state_code: merged.state.code,
      state_name: merged.state.name,
      state_slug: merged.state.slug,
      district: merged.district,
      circle: merged.circle,
      division: merged.division,
      census_2011_state_code: merged.census_2011_state_code,
      census_2011_district_code: merged.census_2011_district_code,
      area_sqkm: merged.area_sqkm,
      area_ha: merged.area_ha,
      established_year: merged.established_year,
      notification_no: merged.notification_no,
      notification_date: merged.notification_date,
      notification_year: merged.notification_year,
      biogeographic_zone: merged.biogeographic_zone,
      biogeographic_zone_label: merged.biogeographic_zone_label,
      biogeographic_zone_raw: merged.biogeographic_zone_raw,
      habitat: merged.habitat,
      fauna_highlights: merged.fauna_highlights,
      flora_highlights: merged.flora_highlights,
      best_time_to_visit: merged.best_time_to_visit,
      access: merged.access,
      stay: merged.stay,
      office_address: merged.office_address,
      contact: merged.contact,
      centroid: { lat: avgLat, lng: avgLng },
      zones,
      source_gids: gids,
      source_feature_count: gids.length,
      upstream_source: merged.upstream_source,
    });
  }

  const usedSlugs = new Set();
  const areas = prelim
    .map((rec) => {
      let slug = baseSlugCounts.get(rec.baseSlug) > 1 ? `${rec.baseSlug}-${rec.state_code.toLowerCase()}` : rec.baseSlug;
      if (usedSlugs.has(slug)) slug = `${slug}-${rec.id}`;
      usedSlugs.add(slug);
      const { baseSlug, ...rest } = rec;
      return { ...rest, slug };
    })
    .sort((a, b) => a.state_code.localeCompare(b.state_code) || a.name.localeCompare(b.name));

  // Build state summaries
  const stateMap = new Map();
  for (const a of areas) {
    if (!stateMap.has(a.state_code)) {
      stateMap.set(a.state_code, {
        state_code: a.state_code,
        slug: a.state_slug,
        name: a.state_name,
        area_count: 0,
        national_park_count: 0,
        wildlife_sanctuary_count: 0,
        dual_designation_count: 0,
        areas_with_known_area: 0,
        total_known_area_sqkm: 0,
      });
    }
    const st = stateMap.get(a.state_code);
    st.area_count += 1;
    if (a.designation === 'national_park') st.national_park_count += 1;
    else if (a.designation === 'wildlife_sanctuary') st.wildlife_sanctuary_count += 1;
    else st.dual_designation_count += 1;

    if (a.area_sqkm !== null) {
      st.areas_with_known_area += 1;
      st.total_known_area_sqkm = Math.round((st.total_known_area_sqkm + a.area_sqkm) * 100) / 100;
    }
  }
  const states = [...stateMap.values()].sort((a, b) => a.state_code.localeCompare(b.state_code));

  const types = DESIGNATIONS.map((d) => ({
    ...d,
    count: areas.filter((a) => a.designation === d.id).length,
  }));

  const zones = BIOGEOGRAPHIC_ZONES.map((z) => ({
    ...z,
    count: areas.filter((a) => a.biogeographic_zone === z.id).length,
  })).filter((z) => z.count > 0);

  const fetchedAt = provenance.fetched_at;
  const sources = [
    {
      id: 'bharatlas-gs-wildlife',
      title: 'Wildlife Sanctuaries + National Parks (PM GatiShakti / MoEFCC Snapshot 2024)',
      provider: 'Bharatlas / DataMeet (PM GatiShakti india_sanctuary_nationalpark_final)',
      api_url: DATASET_API_URL,
      view_url: DATASET_VIEW_URL,
      mirror_url: GATISHAKTI_MIRROR_URL,
      copyright_url: LICENSE_URL,
      wii_copyright_url: WII_COPYRIGHT_URL,
      license: LICENSE_NAME,
      raw_feature_count: rawRows.length,
      deduplicated_area_count: areas.length,
      bytes: provenance.raw_bytes,
      sha256: provenance.raw_sha256,
      fetched_at: fetchedAt,
    },
  ];

  const totalKnownSqkm =
    Math.round(areas.reduce((sum, a) => sum + (a.area_sqkm ?? 0), 0) * 100) / 100;

  const meta = {
    dataset: 'PM GatiShakti / MoEFCC National Parks & Wildlife Sanctuaries (gs_wildlife)',
    snapshot_year: 2024,
    fetched_at: fetchedAt,
    license: {
      short: 'CC0-1.0',
      name: LICENSE_NAME,
      url: LICENSE_URL,
      view_url: DATASET_VIEW_URL,
      wii_copyright_url: WII_COPYRIGHT_URL,
    },
    attribution: ATTRIBUTION,
    scope: SCOPE,
    not_provided: NOT_PROVIDED,
    counts: {
      areas: areas.length,
      raw_features: rawRows.length,
      states: states.length,
      national_parks: types.find((t) => t.id === 'national_park')?.count ?? 0,
      wildlife_sanctuaries: types.find((t) => t.id === 'wildlife_sanctuary')?.count ?? 0,
      dual_designation: types.find((t) => t.id === 'national_park_and_sanctuary')?.count ?? 0,
      biogeographic_zones: zones.filter((z) => z.id !== 'unspecified').length,
      areas_with_known_area: areas.filter((a) => a.area_sqkm !== null).length,
      total_known_area_sqkm: totalKnownSqkm,
    },
  };

  return { areas, states, types, zones, sources, meta };
}
