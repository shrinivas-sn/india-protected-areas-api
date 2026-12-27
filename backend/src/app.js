import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import cors from 'cors';
import { rateLimit } from 'express-rate-limit';
import { ApiError, AreasService, ATTRIBUTION_FALLBACK } from './areas-service.js';

const NAME = 'India Protected Areas & Wildlife Directory API';

const ENDPOINTS = [
  'GET /',
  'GET /health',
  'GET /v1/areas[?q=&state=&type=national_park|wildlife_sanctuary|national_park_and_sanctuary&zone=&min_area=&max_area=&established_after=&sort_by=name|area_sqkm|established_year|state&order=asc|desc&limit=&offset=]',
  'GET /v1/areas/:id',
  'GET /v1/states[?q=&sort_by=code|name|area_count|total_area_sqkm&order=asc|desc]',
  'GET /v1/states/:code',
  'GET /v1/states/:code/areas[?q=&type=&zone=&min_area=&max_area=&established_after=&sort_by=&order=&limit=&offset=]',
  'GET /v1/types',
  'GET /v1/zones',
  'GET /v1/sources',
  'GET /v1/meta',
];

const distDir = fileURLToPath(new URL('../../frontend/dist', import.meta.url));
const SUBPAGES = ['/docs', '/playground', '/status', '/guides'];

export function createApp(options = {}) {
  const app = express();
  const svc = options.areasService ?? new AreasService({ dataDir: options.dataDir });

  app.set('trust proxy', options.trustProxy ?? 1);
  app.disable('x-powered-by');
  app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    next();
  });
  app.use(cors({ origin: '*', methods: ['GET', 'HEAD', 'OPTIONS'], allowedHeaders: ['Content-Type', 'Accept'] }));

  const limiter =
    options.rateLimit !== false
      ? rateLimit({
          windowMs: 15 * 60 * 1000,
          limit: options.rateLimitMax ?? 100,
          standardHeaders: false,
          legacyHeaders: false,
          handler: (req, res) => {
            res.setHeader('Cache-Control', 'no-store');
            return res.set('Retry-After', String(Math.ceil((req.rateLimit.resetTime - Date.now()) / 1000))).status(429).json({
              success: false,
              error: {
                code: 'RATE_LIMITED',
                message: 'Too many requests. The limit is 100 requests per 15 minutes per IP address on each server instance.',
              },
            });
          },
        })
      : (req, res, next) => next();

  const resolveLicenseLabel = () => {
    const lic = svc.meta?.license;
    if (typeof lic === 'string') return lic;
    if (lic && typeof lic === 'object') return lic.short || lic.name || 'CC0-1.0';
    return 'CC0-1.0';
  };

  const ok = (res, data, meta = {}) => {
    const { fetched_at, attribution, snapshot_year } = svc.meta || {};
    res.status(200).json({
      success: true,
      data,
      meta: {
        ...meta,
        attribution: attribution ?? ATTRIBUTION_FALLBACK,
        license: resolveLicenseLabel(),
        snapshot_year: snapshot_year ?? 2024,
        latest_fetched_at: fetched_at,
      },
    });
  };

  const info = (req, res) =>
    ok(res, {
      name: NAME,
      description:
        "Free, keyless REST API for India's National Parks and Wildlife Sanctuaries (PM GatiShakti / MoEFCC via Bharatlas, CC0-1.0).",
      snapshot_year: svc.meta?.snapshot_year ?? 2024,
      scope: svc.meta?.scope,
      not_provided: svc.meta?.not_provided,
      counts: svc.coverage(),
      endpoints: ENDPOINTS,
      rate_limit: '100 requests per 15 minutes per IP address, counted on each server instance',
      status: 'operational',
    });

  const staticDistDir = options.distDir ?? distDir;
  if (fs.existsSync(staticDistDir)) {
    app.use(express.static(staticDistDir, { index: false, redirect: false }));

    app.get('/', (req, res, next) => {
      const indexFile = path.join(staticDistDir, 'index.html');
      return req.accepts(['json', 'html']) === 'html' && fs.existsSync(indexFile) ? res.sendFile(indexFile) : next();
    });

    const sendSubpage = (file) => (req, res, next) => {
      const target = path.join(staticDistDir, file);
      return req.accepts(['html', 'json']) === 'html' && fs.existsSync(target) ? res.sendFile(target) : next();
    };

    for (const page of SUBPAGES) {
      app.get(page, sendSubpage(`${page.slice(1)}/index.html`));
    }

    app.get('/guides/:id', (req, res, next) => {
      const target = path.join(staticDistDir, 'guides', req.params.id, 'index.html');
      return req.accepts(['html', 'json']) === 'html' && /^[a-z0-9-]+$/.test(req.params.id) && fs.existsSync(target)
        ? res.sendFile(target)
        : next();
    });
  }

  app.get('/', limiter, info);
  app.get('/health', limiter, (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    return info(req, res);
  });

  const v1 = express.Router();
  v1.use(limiter);

  v1.get('/areas', (req, res) => {
    const result = svc.queryAreas(req.query);
    ok(res, result.items, {
      count: result.items.length,
      total_matched: result.total_matched,
      ...result.filters,
    });
  });

  v1.get('/areas/:id', (req, res) => {
    const record = svc.getArea(req.params.id);
    ok(res, record, { count: 1 });
  });

  v1.get('/states', (req, res) => {
    const result = svc.queryStates(req.query);
    ok(res, result.items, {
      count: result.items.length,
      ...result.filters,
    });
  });

  v1.get('/states/:code', (req, res) => {
    const record = svc.getState(req.params.code);
    ok(res, record, { count: 1 });
  });

  v1.get('/states/:code/areas', (req, res) => {
    const result = svc.getStateAreas(req.params.code, req.query);
    ok(res, result.items, {
      count: result.items.length,
      total_matched: result.total_matched,
      ...result.filters,
    });
  });

  v1.get('/types', (req, res) => {
    ok(res, svc.types, { count: svc.types.length });
  });

  v1.get('/zones', (req, res) => {
    ok(res, svc.zones, { count: svc.zones.length });
  });

  v1.get('/sources', (req, res) => {
    ok(res, svc.sources, { count: svc.sources.length });
  });

  v1.get('/meta', (req, res) => {
    const counts = svc.coverage();
    ok(res, svc.provenance(), { count: counts.areas ?? svc.areas.length });
  });

  app.use('/v1', v1);

  app.use((req, res) => {
    if (
      req.accepts(['json', 'html']) === 'html' &&
      req.path !== '/v1' &&
      !req.path.startsWith('/v1/') &&
      fs.existsSync(path.join(staticDistDir, '404.html'))
    ) {
      return res.status(404).sendFile(path.join(staticDistDir, '404.html'));
    }
    return res.status(404).json({
      success: false,
      error: {
        code: 'NOT_FOUND',
        message: `Route '${req.method} ${req.path}' not found. See GET /health for the endpoint list.`,
      },
    });
  });

  app.use((err, req, res, next) => { // eslint-disable-line no-unused-vars
    if (err instanceof ApiError) {
      return res.status(err.status).json({
        success: false,
        error: { code: err.code, message: err.message, ...err.extra },
      });
    }
    if (!options.quiet) console.error(err);
    res.setHeader('Cache-Control', 'no-store');
    return res.status(500).json({
      success: false,
      error: { code: 'INTERNAL_ERROR', message: 'An unexpected internal server error occurred.' },
    });
  });

  return { app, svc };
}
