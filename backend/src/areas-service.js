import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const defaultDataDir = fileURLToPath(new URL('../../data/areas', import.meta.url));

export const ATTRIBUTION_FALLBACK =
  'Ministry of Environment, Forest and Climate Change (MoEFCC) & PM GatiShakti via Bharatlas / DataMeet (CC0-1.0)';

const VALID_AREA_SORTS = ['name', 'area_sqkm', 'established_year', 'state'];
const VALID_STATE_SORTS = ['code', 'name', 'area_count', 'total_area_sqkm'];
const VALID_ORDERS = ['asc', 'desc'];

export class ApiError extends Error {
  constructor(status, code, message, extra = {}) {
    super(message);
    this.status = status;
    this.code = code;
    this.extra = extra;
  }
}

function readJson(filePath) {
  return JSON.parse(fs.readFileSync(filePath, 'utf8'));
}

function assertScalar(val, name) {
  if (Array.isArray(val) || (val !== null && typeof val === 'object')) {
    throw new ApiError(400, 'INVALID_PARAM', `Parameter '${name}' must be a single scalar value.`);
  }
  return typeof val === 'string' ? val.trim() : val;
}

function parseIntRange(raw, name, { min, max, fallback }) {
  const val = assertScalar(raw, name);
  if (val === undefined || val === '') return fallback;
  if (!/^-?\d+$/.test(String(val))) {
    throw new ApiError(400, 'INVALID_PARAM', `Parameter '${name}' must be an integer between ${min} and ${max}.`);
  }
  const num = Number.parseInt(val, 10);
  if (num < min || num > max) {
    throw new ApiError(400, 'INVALID_PARAM', `Parameter '${name}' must be between ${min} and ${max}.`);
  }
  return num;
}

function parseNumberRange(raw, name, { min = 0, max = Infinity } = {}) {
  const val = assertScalar(raw, name);
  if (val === undefined || val === '') return null;
  if (!/^-?\d+(\.\d+)?$/.test(String(val))) {
    throw new ApiError(400, 'INVALID_PARAM', `Parameter '${name}' must be a valid finite number.`);
  }
  const num = Number.parseFloat(val);
  if (!Number.isFinite(num) || num < min || num > max) {
    const bound = Number.isFinite(max) ? `between ${min} and ${max}` : `>= ${min}`;
    throw new ApiError(400, 'INVALID_PARAM', `Parameter '${name}' must be ${bound}.`);
  }
  return num;
}

function parseEnumParam(raw, name, allowed, errorCode, fallback = null) {
  const val = assertScalar(raw, name);
  if (val === undefined || val === '') return fallback;
  const low = String(val).toLowerCase();
  if (!allowed.includes(low)) {
    throw new ApiError(404, errorCode, `Unknown ${name} '${val}'. Valid values: ${allowed.join(', ')}.`);
  }
  return low;
}

function parseOrder(raw) {
  const val = assertScalar(raw, 'order');
  if (val === undefined || val === '') return 'asc';
  const low = String(val).toLowerCase();
  if (!VALID_ORDERS.includes(low)) {
    throw new ApiError(400, 'INVALID_PARAM', "Parameter 'order' must be 'asc' or 'desc'.");
  }
  return low;
}

function sortRecords(items, extractor, order, tieKey) {
  const dir = order === 'desc' ? -1 : 1;
  return [...items].sort((a, b) => {
    const va = extractor(a);
    const vb = extractor(b);
    if (va === null && vb === null) return String(a[tieKey]).localeCompare(String(b[tieKey]));
    if (va === null) return 1;
    if (vb === null) return -1;
    const cmp =
      typeof va === 'number' && typeof vb === 'number'
        ? (va - vb) * dir
        : String(va).localeCompare(String(vb)) * dir;
    return cmp !== 0 ? cmp : String(a[tieKey]).localeCompare(String(b[tieKey]));
  });
}

export class AreasService {
  constructor(options = {}) {
    const dir = options.dataDir ?? defaultDataDir;
    this.meta = readJson(path.join(dir, 'meta.json'));
    this.areas = readJson(path.join(dir, 'areas.json'));
    this.states = readJson(path.join(dir, 'states.json'));
    this.types = readJson(path.join(dir, 'types.json'));
    this.zones = readJson(path.join(dir, 'zones.json'));
    this.sources = readJson(path.join(dir, 'sources.json'));

    this.stateByCode = new Map(this.states.map((s) => [s.state_code.toLowerCase(), s]));
    this.stateBySlug = new Map(this.states.map((s) => [s.slug.toLowerCase(), s]));
    this.stateByName = new Map(this.states.map((s) => [s.name.toLowerCase(), s]));

    this.areaById = new Map(this.areas.map((a) => [a.id.toLowerCase(), a]));
    this.areaBySlug = new Map(this.areas.map((a) => [a.slug.toLowerCase(), a]));
    this.areasByWiiCode = new Map();
    for (const a of this.areas) {
      if (!a.wii_code) continue;
      const k = a.wii_code.toLowerCase();
      if (!this.areasByWiiCode.has(k)) this.areasByWiiCode.set(k, []);
      this.areasByWiiCode.get(k).push(a);
    }

    this.validTypes = this.types.map((t) => t.id);
    this.validZones = this.zones.map((z) => z.id);
  }

  coverage() {
    return { ...(this.meta.counts || {}) };
  }

  provenance() {
    return { ...this.meta };
  }

  validStateSummary() {
    return this.states.map((s) => `${s.state_code} (${s.slug})`).join(', ');
  }

  resolveState(raw, paramName = 'state') {
    const val = assertScalar(raw, paramName);
    if (val === undefined || val === '') return null;
    const str = String(val);
    const low = str.toLowerCase();
    const found =
      this.stateByCode.get(low) ||
      this.stateBySlug.get(low) ||
      this.stateByName.get(low) ||
      null;
    if (!found) {
      throw new ApiError(
        404,
        'UNKNOWN_STATE',
        `Unknown state '${str}'. Valid states: ${this.validStateSummary()}.`,
      );
    }
    return found;
  }

  queryAreas(query = {}, forcedState = null) {
    const q = assertScalar(query.q, 'q') || '';
    const stateRecord = forcedState ?? this.resolveState(query.state, 'state');
    if (forcedState && query.state !== undefined) {
      const reqState = this.resolveState(query.state, 'state');
      if (reqState && reqState.state_code !== forcedState.state_code) {
        throw new ApiError(
          400,
          'INVALID_PARAM',
          `Query parameter 'state=${reqState.state_code}' conflicts with route state '${forcedState.state_code}'.`,
        );
      }
    }

    const type = parseEnumParam(query.type, 'type', this.validTypes, 'UNKNOWN_TYPE', null);
    const zone = parseEnumParam(query.zone, 'zone', this.validZones, 'UNKNOWN_ZONE', null);
    const minArea = parseNumberRange(query.min_area, 'min_area', { min: 0 });
    const maxArea = parseNumberRange(query.max_area, 'max_area', { min: 0 });
    const estAfter = parseIntRange(query.established_after, 'established_after', {
      min: 1850,
      max: 2026,
      fallback: null,
    });
    const sortBy = parseEnumParam(query.sort_by, 'sort_by', VALID_AREA_SORTS, 'UNKNOWN_SORT_FIELD', 'name');
    const order = parseOrder(query.order);
    const limit = parseIntRange(query.limit, 'limit', { min: 1, max: 700, fallback: 50 });
    const offset = parseIntRange(query.offset, 'offset', { min: 0, max: 10000, fallback: 0 });

    if (minArea !== null && maxArea !== null && minArea > maxArea) {
      throw new ApiError(400, 'INVALID_PARAM', "Parameter 'min_area' must be less than or equal to 'max_area'.");
    }

    const qLow = q.toLowerCase();
    const filtered = this.areas.filter((a) => {
      if (stateRecord && a.state_code !== stateRecord.state_code) return false;
      if (type && a.designation !== type) return false;
      if (zone && a.biogeographic_zone !== zone) return false;
      if (minArea !== null && (a.area_sqkm === null || a.area_sqkm < minArea)) return false;
      if (maxArea !== null && (a.area_sqkm === null || a.area_sqkm > maxArea)) return false;
      if (estAfter !== null && (a.established_year === null || a.established_year < estAfter)) return false;

      if (qLow) {
        const hay = `${a.id} ${a.wii_code || ''} ${a.name} ${a.official_name} ${a.slug} ${a.state_name} ${a.district || ''} ${a.habitat || ''} ${a.fauna_highlights || ''}`.toLowerCase();
        if (!hay.includes(qLow)) return false;
      }
      return true;
    });

    const extractor = (a) => {
      switch (sortBy) {
        case 'area_sqkm':
          return a.area_sqkm;
        case 'established_year':
          return a.established_year;
        case 'state':
          return a.state_name;
        case 'name':
        default:
          return a.name;
      }
    };

    const sorted = sortRecords(filtered, extractor, order, 'id');
    const items = sorted.slice(offset, offset + limit);

    return {
      items,
      total_matched: sorted.length,
      filters: {
        ...(q ? { q } : {}),
        ...(stateRecord ? { state_code: stateRecord.state_code, state_name: stateRecord.name } : {}),
        ...(type ? { type } : {}),
        ...(zone ? { zone } : {}),
        ...(minArea !== null ? { min_area: minArea } : {}),
        ...(maxArea !== null ? { max_area: maxArea } : {}),
        ...(estAfter !== null ? { established_after: estAfter } : {}),
        sort_by: sortBy,
        order,
        limit,
        offset,
      },
    };
  }

  getArea(rawId) {
    const val = assertScalar(rawId, 'id');
    if (!val) {
      throw new ApiError(400, 'MISSING_PARAM', 'Protected area id, slug, or WII code is required.');
    }
    const low = String(val).toLowerCase();
    const direct = this.areaById.get(low) || this.areaBySlug.get(low) || null;
    if (direct) return direct;

    const byCode = this.areasByWiiCode.get(low);
    if (byCode && byCode.length === 1) return byCode[0];
    if (byCode && byCode.length > 1) {
      throw new ApiError(
        404,
        'AMBIGUOUS_WII_CODE',
        `WII code '${val}' matches ${byCode.length} records. Query by id or slug instead: ${byCode.map((x) => `${x.id} (${x.slug})`).join(', ')}.`,
      );
    }

    throw new ApiError(
      404,
      'NOT_FOUND',
      `Protected area '${val}' was not found. Query /v1/areas?q=${encodeURIComponent(val)} to search.`,
    );
  }

  queryStates(query = {}) {
    const q = assertScalar(query.q, 'q') || '';
    const sortBy = parseEnumParam(query.sort_by, 'sort_by', VALID_STATE_SORTS, 'UNKNOWN_SORT_FIELD', 'code');
    const order = parseOrder(query.order);

    const qLow = q.toLowerCase();
    const filtered = qLow
      ? this.states.filter((s) => `${s.state_code} ${s.name} ${s.slug}`.toLowerCase().includes(qLow))
      : this.states;

    const extractor = (s) => {
      switch (sortBy) {
        case 'name':
          return s.name;
        case 'area_count':
          return s.area_count;
        case 'total_area_sqkm':
          return s.total_known_area_sqkm;
        case 'code':
        default:
          return s.state_code;
      }
    };

    const items = sortRecords(filtered, extractor, order, 'state_code');
    return {
      items,
      filters: {
        ...(q ? { q } : {}),
        sort_by: sortBy,
        order,
      },
    };
  }

  getState(rawCode) {
    const val = assertScalar(rawCode, 'code');
    if (!val) {
      throw new ApiError(400, 'MISSING_PARAM', 'State code or slug is required.');
    }
    return this.resolveState(val, 'code');
  }

  getStateAreas(rawStateCode, query = {}) {
    const stateRecord = this.getState(rawStateCode);
    return this.queryAreas(query, stateRecord);
  }
}
