import React from 'react';
import CodeSnippet from '../components/CodeSnippet.jsx';
import {
  AUTHORITY_LABEL,
  BHARATLAS_VIEW_URL,
  CC0_URL,
  GATISHAKTI_MIRROR_URL,
  WII_COPYRIGHT_URL,
} from '../content/site.js';
import { useOrigin } from '../lib/site.jsx';

const ROUTES = [
  {
    method: 'GET',
    path: '/health',
    summary: 'Service status, dataset counts, v1 exclusions, and CC0-1.0 attribution. Mirrored at GET /.',
    params: 'None',
  },
  {
    method: 'GET',
    path: '/v1/areas',
    summary: 'Search and filter all 653 National Parks and Wildlife Sanctuaries across 36 States/UTs.',
    params:
      'q, state, type (national_park|wildlife_sanctuary|national_park_and_sanctuary), zone, min_area, max_area, established_after, sort_by (name|area_sqkm|established_year|state), order (asc|desc), limit (1-700, default 50), offset',
  },
  {
    method: 'GET',
    path: '/v1/areas/:id',
    summary: 'Single protected area dossier by id (pa-651), unique slug (kaziranga-national-park-core), or unique WII code (LD01).',
    params: ':id (record id, unique slug, or unique WII code)',
  },
  {
    method: 'GET',
    path: '/v1/states',
    summary: 'List all 36 States and Union Territories with National Park/Sanctuary counts and known area totals.',
    params: 'q, sort_by (code|name|area_count|total_area_sqkm), order (asc|desc)',
  },
  {
    method: 'GET',
    path: '/v1/states/:code',
    summary: 'Single State/UT summary by 2-letter code (AS, KA, WB) or slug (assam, karnataka).',
    params: ':code (2-letter state code, name, or slug)',
  },
  {
    method: 'GET',
    path: '/v1/states/:code/areas',
    summary: 'List protected areas within a State/UT using the same query filters and sorting as /v1/areas.',
    params: ':code (State/UT code or slug), plus /v1/areas query filters',
  },
  {
    method: 'GET',
    path: '/v1/types',
    summary: 'Designation breakdown (national_park, wildlife_sanctuary, national_park_and_sanctuary) with counts.',
    params: 'None',
  },
  {
    method: 'GET',
    path: '/v1/zones',
    summary: 'Rodgers & Panwar biogeographic zone distribution (10 zones plus unspecified) with counts.',
    params: 'None',
  },
  {
    method: 'GET',
    path: '/v1/sources',
    summary: 'CC0-1.0 dataset source manifest with raw SHA-256 digest, byte size, and mirror links.',
    params: 'None',
  },
  {
    method: 'GET',
    path: '/v1/meta',
    summary: 'Global counts, v1 scope boundaries, excluded reserve types, and CC0-1.0 license links.',
    params: 'None',
  },
];

export default function DocsPage() {
  const origin = useOrigin();

  return (
    <div className="container page-stack">
      <div className="page-intro">
        <h1>API Documentation</h1>
        <p className="hero-lead">
          Free, keyless, CORS-enabled REST JSON endpoints for India&apos;s National Parks and Wildlife Sanctuaries. No
          API key or authentication header is required.
        </p>
      </div>

      <section className="doc-section">
        <h2>Endpoints</h2>
        <div className="table-scroll">
          <table className="data-table compact">
            <thead>
              <tr>
                <th>Method</th>
                <th>Path</th>
                <th>Query / Path Parameters</th>
                <th>Description</th>
              </tr>
            </thead>
            <tbody>
              {ROUTES.map((r) => (
                <tr key={r.path}>
                  <td className="mono-cell">{r.method}</td>
                  <td className="mono-cell">{r.path}</td>
                  <td>{r.params}</td>
                  <td>{r.summary}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="doc-section">
        <h2>Quickstart Examples</h2>
        <div className="snippets-stack">
          <CodeSnippet
            label="cURL — Kaziranga National Park"
            code={`curl "${origin}/v1/areas/kaziranga-national-park-core"`}
          />
          <CodeSnippet
            label="JavaScript (fetch) — Largest Parks & Sanctuaries in Karnataka"
            code={`const res = await fetch('${origin}/v1/states/KA/areas?sort_by=area_sqkm&order=desc&limit=5');\nconst { data, meta } = await res.json();\nconsole.log(data[0].name, data[0].area_sqkm, meta.license);`}
          />
          <CodeSnippet
            label="Python (requests) — Western Ghats National Parks"
            code={`import requests\nr = requests.get("${origin}/v1/areas", params={"zone": "western-ghats", "type": "national_park"})\nfor a in r.json()["data"]:\n    print(a["wii_code"], a["name"], a["area_sqkm"])`}
          />
        </div>
      </section>

      <section className="doc-section">
        <h2>Response Envelope, Errors &amp; Rate Limit</h2>
        <ul className="plain-list">
          <li>
            <strong>Success (200):</strong>{' '}
            <code>{`{ "success": true, "data": ..., "meta": { "attribution": "...", "license": "CC0-1.0", "snapshot_year": 2024, "latest_fetched_at": "..." } }`}</code>
          </li>
          <li>
            <strong>Error (400 / 404 / 429):</strong>{' '}
            <code>{`{ "success": false, "error": { "code": "...", "message": "..." } }`}</code>
          </li>
          <li>
            <strong>Validation:</strong> Invalid numeric, range, or array query parameters return{' '}
            <code>400 INVALID_PARAM</code>. Unknown protected areas return <code>404 NOT_FOUND</code> (or{' '}
            <code>404 AMBIGUOUS_WII_CODE</code> if a WII code spans multiple sub-units); unknown <code>state</code>,{' '}
            <code>type</code>, <code>zone</code>, or <code>sort_by</code> values return <code>404</code> listing all
            valid values.
          </li>
          <li>
            <strong>Rate limit:</strong> 100 requests per 15 minutes per IP address on each server instance (HTTP 429{' '}
            <code>RATE_LIMITED</code>).
          </li>
        </ul>
      </section>

      <section className="doc-section">
        <h2>Scope Boundaries, Deduplication &amp; CC0 Attribution</h2>
        <ul className="plain-list">
          <li>
            <strong>v1 Coverage:</strong> Covers 653 deduplicated National Parks and Wildlife Sanctuaries across 36
            States/UTs. Conservation Reserves, Community Reserves, Biosphere Reserves, standalone Project Tiger
            boundaries, and full polygon GeoJSON geometries are excluded in v1.
          </li>
          <li>
            <strong>Area &amp; Deduplication Safety:</strong> Core/Buffer and split multi-polygon rows sharing{' '}
            <code>(state_code, name)</code> are merged without double-counting area. Missing/zero areas (<code>0.0</code>)
            and square-meter unit anomalies in raw <code>area_ha</code> emit <code>null</code>.
          </li>
          <li>
            <strong>Attribution:</strong> Sourced from {AUTHORITY_LABEL} via{' '}
            <a href={BHARATLAS_VIEW_URL} target="_blank" rel="noopener noreferrer">
              Bharatlas gs_wildlife
            </a>{' '}
            and{' '}
            <a href={GATISHAKTI_MIRROR_URL} target="_blank" rel="noopener noreferrer">
              DataMeet / GatiShakti mirror
            </a>{' '}
            under{' '}
            <a href={CC0_URL} target="_blank" rel="noopener noreferrer">
              CC0-1.0 Public Domain
            </a>{' '}
            (
            <a href={WII_COPYRIGHT_URL} target="_blank" rel="noopener noreferrer">
              WII Copyright Policy
            </a>
            ).
          </li>
        </ul>
      </section>
      <section className="panel">
        <h2>Machine-Readable Specifications</h2>
        <p>
          Download the <a href="/openapi.json">OpenAPI 3.1 specification</a> (<code>/openapi.json</code>) or the{' '}
          <a href="/llms.txt">LLMs index</a> (<code>/llms.txt</code>).
        </p>
      </section>
    </div>
  );
}
