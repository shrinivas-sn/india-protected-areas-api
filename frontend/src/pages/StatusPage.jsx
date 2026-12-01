import React, { useEffect, useState } from 'react';
import StatusBadge from '../components/StatusBadge.jsx';
import snapshot from '../generated/snapshot.json' with { type: 'json' };

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
function formatDisplayDate(value) {
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value || '');
  return `${String(d.getUTCDate()).padStart(2, '0')} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
}

export default function StatusPage() {
  const [healthState, setHealthState] = useState('operational');
  const [meta, setMeta] = useState(snapshot.meta);
  const [sources, setSources] = useState(snapshot.sources);
  const [probeError, setProbeError] = useState('');

  useEffect(() => {
    const ctrl = new AbortController();
    setHealthState('checking');
    Promise.all([
      fetch('/health', { signal: ctrl.signal }).then(async (r) => {
        if (!r.ok) throw new Error(`GET /health returned ${r.status}`);
        return r.json();
      }),
      fetch('/v1/meta', { signal: ctrl.signal }).then(async (r) => {
        if (!r.ok) throw new Error(`GET /v1/meta returned ${r.status}`);
        return r.json();
      }),
      fetch('/v1/sources', { signal: ctrl.signal }).then(async (r) => {
        if (!r.ok) throw new Error(`GET /v1/sources returned ${r.status}`);
        return r.json();
      }),
    ])
      .then(([hJson, mJson, sJson]) => {
        setHealthState(hJson?.data?.status === 'operational' ? 'operational' : 'degraded');
        if (mJson?.data) setMeta(mJson.data);
        if (Array.isArray(sJson?.data)) setSources(sJson.data);
        setProbeError('');
      })
      .catch((err) => {
        if (err.name !== 'AbortError') {
          setHealthState('degraded');
          setProbeError(err.message || 'Health probe failed.');
        }
      });
    return () => ctrl.abort();
  }, []);

  const c = meta.counts || {};

  return (
    <div className="container page-stack">
      <div className="status-top">
        <div>
          <h1>Service Status &amp; Provenance</h1>
          <p className="hero-lead">
            Live /health, /v1/meta, and /v1/sources verification against the CC0-1.0 PM GatiShakti gs_wildlife snapshot.
          </p>
          <p style={{ fontSize: '0.88rem', opacity: 0.78, margin: '4px 0 0' }}>{`Last updated: ${formatDisplayDate(meta.fetched_at)}`}</p>
        </div>
        <StatusBadge status={healthState} />
      </div>

      {probeError ? (
        <div className="alert-banner alert-warn" role="alert">
          {probeError}
        </div>
      ) : null}

      <div className="provenance-grid">
        <div className="detail-card">
          <h2>Dataset Coverage &amp; Counts</h2>
          <dl className="kv-list">
            <div>
              <dt>Dataset</dt>
              <dd>{meta.dataset}</dd>
            </div>
            <div>
              <dt>Snapshot Year &amp; License</dt>
              <dd className="mono-cell">
                {meta.snapshot_year} • {meta.license?.name}
              </dd>
            </div>
            <div>
              <dt>Deduplicated Protected Areas</dt>
              <dd className="mono-cell">
                {c.areas} ({c.raw_features} raw GIS features)
              </dd>
            </div>
            <div>
              <dt>National Parks / Sanctuaries / Dual</dt>
              <dd className="mono-cell">
                {c.national_parks} / {c.wildlife_sanctuaries} / {c.dual_designation}
              </dd>
            </div>
            <div>
              <dt>States/UTs &amp; Biogeographic Zones</dt>
              <dd className="mono-cell">
                {c.states} States/UTs • {c.biogeographic_zones} Zones
              </dd>
            </div>
            <div>
              <dt>Total Known Area</dt>
              <dd className="mono-cell">
                {Number(c.total_known_area_sqkm || 0).toLocaleString('en-IN')} km² ({c.areas_with_known_area} areas)
              </dd>
            </div>
            <div>
              <dt>Last Fetched</dt>
              <dd className="mono-cell">{meta.fetched_at}</dd>
            </div>
          </dl>
        </div>

        <div className="detail-card">
          <h2>Attribution &amp; Excluded Scope</h2>
          <p>{meta.attribution}</p>
          <p className="muted-text">{meta.scope}</p>
          {Array.isArray(meta.not_provided) && meta.not_provided.length ? (
            <ul className="plain-list">
              {meta.not_provided.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          ) : null}
        </div>
      </div>

      <section className="doc-section">
        <h2>Source Manifest ({sources.length})</h2>
        <div className="table-scroll">
          <table className="data-table compact">
            <thead>
              <tr>
                <th>ID</th>
                <th>Title</th>
                <th className="num-col">Raw Rows</th>
                <th className="num-col">Bytes</th>
                <th>SHA-256 Digest</th>
                <th>Links</th>
              </tr>
            </thead>
            <tbody>
              {sources.map((src) => (
                <tr key={src.id}>
                  <td className="mono-cell">{src.id}</td>
                  <td>{src.title}</td>
                  <td className="mono-cell num-col">{src.raw_feature_count}</td>
                  <td className="mono-cell num-col">{Number(src.bytes).toLocaleString('en-IN')}</td>
                  <td className="mono-cell break-all">{src.sha256}</td>
                  <td>
                    <a href={src.view_url} target="_blank" rel="noopener noreferrer">
                      Bharatlas
                    </a>{' '}
                    •{' '}
                    <a href={src.mirror_url} target="_blank" rel="noopener noreferrer">
                      Mirror
                    </a>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
