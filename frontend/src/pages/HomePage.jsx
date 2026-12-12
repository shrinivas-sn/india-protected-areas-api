import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import CustomSelect from '../components/CustomSelect.jsx';
import snapshot from '../generated/snapshot.json' with { type: 'json' };

const counts = snapshot.meta?.counts || {};
const states = snapshot.states || [];
const types = snapshot.types || [];
const zones = snapshot.zones || [];

const QUICK_STATE_CODES = ['MH', 'MP', 'AN', 'KA', 'AS', 'RJ', 'UK', 'KL'];
const QUICK_STATES = QUICK_STATE_CODES.map((code) => states.find((s) => s.state_code === code)).filter(Boolean);

function fmtSqkm(val) {
  if (val === null || val === undefined || Number.isNaN(Number(val))) {
    return { isNull: true, text: 'N/A (missing)' };
  }
  return { isNull: false, text: `${Number(val).toLocaleString('en-IN', { maximumFractionDigits: 2 })} km²` };
}

function fmtCoord(centroid) {
  if (!centroid || typeof centroid.lat !== 'number' || typeof centroid.lng !== 'number') return 'Unavailable';
  return `${centroid.lat.toFixed(4)}° N, ${centroid.lng.toFixed(4)}° E`;
}

function badgeClassForDesignation(designation) {
  if (designation === 'national_park') return 'pill-pine';
  if (designation === 'national_park_and_sanctuary') return 'pill-ochre';
  return 'pill-river';
}

export default function HomePage() {
  const [q, setQ] = useState('');
  const [debouncedQ, setDebouncedQ] = useState('');
  const [stateFilter, setStateFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [zoneFilter, setZoneFilter] = useState('');
  const [sortMode, setSortMode] = useState('name:asc');

  const [rows, setRows] = useState(() => snapshot.featured_areas);
  const [selectedId, setSelectedId] = useState(() => snapshot.sample_detail?.id || snapshot.featured_areas[0]?.id || '');
  const [detail, setDetail] = useState(() => snapshot.sample_detail || snapshot.featured_areas[0] || null);
  const [listLoading, setListLoading] = useState(false);
  const [detailLoading, setDetailLoading] = useState(false);
  const [listError, setListError] = useState('');
  const [detailError, setDetailError] = useState('');

  useEffect(() => {
    const id = setTimeout(() => setDebouncedQ(q.trim()), 220);
    return () => clearTimeout(id);
  }, [q]);

  useEffect(() => {
    const isDefault = !debouncedQ && !stateFilter && !typeFilter && !zoneFilter && sortMode === 'name:asc';
    if (isDefault) {
      setRows(snapshot.featured_areas);
      setListError('');
      setListLoading(false);
      return;
    }

    const [sortBy, order] = sortMode.split(':');
    const ctrl = new AbortController();
    const params = new URLSearchParams({
      limit: '60',
      sort_by: sortBy,
      order,
    });
    if (debouncedQ) params.set('q', debouncedQ);
    if (stateFilter) params.set('state', stateFilter);
    if (typeFilter) params.set('type', typeFilter);
    if (zoneFilter) params.set('zone', zoneFilter);

    setListLoading(true);
    setListError('');
    fetch(`/v1/areas?${params.toString()}`, { signal: ctrl.signal })
      .then(async (res) => {
        const json = await res.json();
        if (!res.ok || !json.success) throw new Error(json?.error?.message || `HTTP ${res.status}`);
        setRows(json.data);
        if (json.data.length > 0 && !json.data.some((item) => item.id === selectedId)) {
          setSelectedId(json.data[0].id);
        }
      })
      .catch((err) => {
        if (err.name !== 'AbortError') {
          setListError(err.message || 'Failed to query /v1/areas.');
          const localFiltered = snapshot.featured_areas.filter((a) => {
            if (stateFilter && a.state_code !== stateFilter) return false;
            if (typeFilter && a.designation !== typeFilter) return false;
            if (zoneFilter && a.biogeographic_zone !== zoneFilter) return false;
            if (debouncedQ) {
              const hay = `${a.id} ${a.wii_code || ''} ${a.name} ${a.state_name} ${a.district || ''}`.toLowerCase();
              if (!hay.includes(debouncedQ.toLowerCase())) return false;
            }
            return true;
          });
          setRows(localFiltered);
        }
      })
      .finally(() => {
        if (!ctrl.signal.aborted) setListLoading(false);
      });

    return () => ctrl.abort();
  }, [debouncedQ, stateFilter, typeFilter, zoneFilter, sortMode]);

  useEffect(() => {
    if (!selectedId) return;
    const snapMatch = snapshot.featured_areas.find((a) => a.id === selectedId);
    const rowMatch = rows.find((a) => a.id === selectedId);
    if (snapMatch) {
      setDetail(snapMatch);
      setDetailError('');
      setDetailLoading(false);
      return;
    }
    if (rowMatch) {
      setDetail(rowMatch);
      setDetailError('');
      setDetailLoading(false);
      return;
    }

    const ctrl = new AbortController();
    setDetailLoading(true);
    setDetailError('');
    fetch(`/v1/areas/${encodeURIComponent(selectedId)}`, { signal: ctrl.signal })
      .then(async (res) => {
        const json = await res.json();
        if (!res.ok || !json.success) throw new Error(json?.error?.message || `HTTP ${res.status}`);
        setDetail(json.data);
      })
      .catch((err) => {
        if (err.name !== 'AbortError') {
          setDetailError(err.message || 'Failed to load protected area record.');
        }
      })
      .finally(() => {
        if (!ctrl.signal.aborted) setDetailLoading(false);
      });

    return () => ctrl.abort();
  }, [selectedId, rows]);

  const resetFilters = () => {
    setQ('');
    setDebouncedQ('');
    setStateFilter('');
    setTypeFilter('');
    setZoneFilter('');
    setSortMode('name:asc');
    setRows(snapshot.featured_areas);
    setSelectedId(snapshot.sample_detail?.id || snapshot.featured_areas[0]?.id || '');
    setDetail(snapshot.sample_detail || snapshot.featured_areas[0] || null);
    setListError('');
  };

  return (
    <div className="container page-stack">
      <section className="gazette-masthead">
        <div className="masthead-copy">
          <h1>India National Parks and Wildlife Sanctuaries API</h1>
          <p className="hero-lead">
            Keyless JSON directory of India&apos;s {counts.areas ?? 653} National Parks and Wildlife Sanctuaries across{' '}
            {counts.states ?? 36} States and Union Territories, normalized from PM GatiShakti / MoEFCC under CC0-1.0.
          </p>
          <div className="hero-actions">
            <Link to="/national-parks-list" className="btn btn-primary">
              National parks and wildlife sanctuaries in India, state wise
            </Link>
            <Link to="/playground" className="btn btn-secondary">
              Open API Playground
            </Link>
            <Link to="/docs" className="btn btn-secondary">
              Read Endpoint Docs
            </Link>
          </div>
        </div>
        <div className="gazette-metrics" aria-label="Dataset coverage">
          <div className="metric-cell">
            <span className="metric-num">{counts.areas ?? 653}</span>
            <span className="metric-label">Deduplicated Protected Areas</span>
          </div>
          <div className="metric-cell">
            <span className="metric-num">
              {counts.national_parks ?? 95} NP / {counts.wildlife_sanctuaries ?? 554} WLS
            </span>
            <span className="metric-label">+ {counts.dual_designation ?? 4} Dual-Designated Reserves</span>
          </div>
          <div className="metric-cell">
            <span className="metric-num">{counts.states ?? 36} States/UTs</span>
            <span className="metric-label">{counts.biogeographic_zones ?? 10} Biogeographic Zones</span>
          </div>
          <div className="metric-cell">
            <span className="metric-num">
              {Number(Math.round(counts.total_known_area_sqkm ?? 152866)).toLocaleString('en-IN')} km²
            </span>
            <span className="metric-label">Across {counts.areas_with_known_area ?? 643} Measured Reserves</span>
          </div>
        </div>
      </section>

      <section className="directory-workbench" aria-label="Protected areas explorer">
        <div className="workbench-head">
          <div>
            <h2>National Parks &amp; Wildlife Sanctuaries Explorer</h2>
            <p className="muted-text">
              Filter by designation, State/UT, biogeographic zone, or fauna/habitat keywords; select any row for its full
              field dossier.
            </p>
          </div>
          <div className="workbench-controls">
            <div className="type-toggle" role="group" aria-label="Designation filter">
              {[
                ['', 'All'],
                ['national_park', 'National Parks'],
                ['wildlife_sanctuary', 'Sanctuaries'],
              ].map(([val, label]) => (
                <button
                  key={label}
                  type="button"
                  className={`seg-btn${typeFilter === val ? ' active' : ''}`}
                  aria-pressed={typeFilter === val}
                  onClick={() => setTypeFilter(val)}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="filter-bar">
          <div className="input-wrap">
            <label className="field-label" htmlFor="area-search">
              Search Reserve, District, Fauna, or WII Code
            </label>
            <input
              id="area-search"
              type="search"
              className="text-input"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="e.g. kaziranga, tiger, AS02, western ghats"
            />
          </div>
          <CustomSelect
            id="state-select"
            label="State / Union Territory"
            value={stateFilter}
            onChange={setStateFilter}
            options={states.map((s) => ({
              value: s.state_code,
              label: `${s.state_code} — ${s.name} (${s.area_count})`,
            }))}
            placeholder="All 36 States/UTs"
          />
          <CustomSelect
            id="zone-select"
            label="Biogeographic Zone"
            value={zoneFilter}
            onChange={setZoneFilter}
            options={zones.map((z) => ({
              value: z.id,
              label: `${z.label} (${z.count})`,
            }))}
            placeholder="All Biogeographic Zones"
          />
          <CustomSelect
            id="sort-select"
            label="Sort Order"
            value={sortMode}
            onChange={setSortMode}
            allowEmpty={false}
            options={[
              { value: 'name:asc', label: 'Reserve Name (A–Z)' },
              { value: 'area_sqkm:desc', label: 'Area sq km (Largest)' },
              { value: 'established_year:asc', label: 'Established Year (Oldest)' },
              { value: 'state:asc', label: 'State Name (A–Z)' },
            ]}
          />
        </div>

        {listError ? (
          <div className="alert-banner alert-warn" role="alert">
            {listError}
          </div>
        ) : null}

        <div className="directory-grid">
          <div className="directory-left">
            {listLoading ? <p className="muted-text">Querying /v1/areas…</p> : null}
            {rows.length === 0 && !listLoading ? (
              <div className="empty-box">
                <p>No protected areas matched those filters.</p>
                <button type="button" className="btn btn-secondary" onClick={resetFilters}>
                  Reset filters
                </button>
              </div>
            ) : (
              <div className="table-scroll">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>WII</th>
                      <th>Protected Area &amp; State</th>
                      <th>Zone</th>
                      <th className="num-col">Area</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((item) => {
                      const areaFmt = fmtSqkm(item.area_sqkm);
                      return (
                        <tr
                          key={item.id}
                          tabIndex={0}
                          className={selectedId === item.id ? 'selected-row' : ''}
                          onClick={() => setSelectedId(item.id)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              setSelectedId(item.id);
                            }
                          }}
                        >
                          <td className="mono-cell">{item.wii_code || '—'}</td>
                          <td>
                            <span className="row-title">{item.name}</span>
                            <span className="row-sub">
                              {item.state_name} • {item.designation_label}
                            </span>
                          </td>
                          <td>{item.biogeographic_zone_label}</td>
                          <td className="mono-cell num-col">
                            {areaFmt.isNull ? <span className="pill pill-ochre">{areaFmt.text}</span> : areaFmt.text}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div className="directory-right">
            {detailLoading ? <p className="muted-text">Loading reserve dossier…</p> : null}
            {detailError ? (
              <div className="alert-banner alert-warn" role="alert">
                {detailError}
              </div>
            ) : null}
            {detail ? (
              <div className="detail-card">
                <div className="detail-head">
                  <div>
                    <span className="code-line">
                      {detail.id.toUpperCase()} • {detail.state_code}
                      {detail.wii_code ? ` • WII ${detail.wii_code}` : ''}
                    </span>
                    <h3>{detail.name}</h3>
                    <p className="muted-text">
                      {detail.state_name}
                      {detail.district ? ` (${detail.district})` : ''} • Slug: <code>{detail.slug}</code>
                    </p>
                  </div>
                  <div className="detail-badges">
                    <span className={`pill ${badgeClassForDesignation(detail.designation)}`}>
                      {detail.designation_label}
                    </span>
                    <span className="pill pill-river">{detail.biogeographic_zone_label}</span>
                  </div>
                </div>

                <div className="reserve-callout">
                  <div>
                    <span className="callout-figure">
                      {detail.area_sqkm !== null
                        ? `${Number(detail.area_sqkm).toLocaleString('en-IN')} km²`
                        : 'Area N/A'}
                    </span>
                    <span className="callout-sub">
                      {detail.established_year ? `Est. ${detail.established_year}` : 'Est. year unrecorded'} •{' '}
                      {fmtCoord(detail.centroid)}
                    </span>
                  </div>
                  {detail.source_feature_count > 1 ? (
                    <span className="pill pill-ochre">
                      Merged {detail.source_feature_count} GIS zones
                    </span>
                  ) : null}
                </div>

                {detail.area_sqkm === null ? (
                  <p className="notice-line notice-caution">
                    Area is recorded as <code>0.0</code> or missing in the upstream GatiShakti feature, so{' '}
                    <code>area_sqkm</code> is emitted as <code>null</code> rather than <code>0</code>.
                  </p>
                ) : null}

                <dl className="kv-list">
                  <div>
                    <dt>Official PA Name</dt>
                    <dd>{detail.official_name}</dd>
                  </div>
                  <div>
                    <dt>Habitat</dt>
                    <dd>{detail.habitat || 'Not recorded in source'}</dd>
                  </div>
                  <div>
                    <dt>Key Fauna</dt>
                    <dd>{detail.fauna_highlights || 'Not recorded in source'}</dd>
                  </div>
                  <div>
                    <dt>Key Flora</dt>
                    <dd>{detail.flora_highlights || 'Not recorded in source'}</dd>
                  </div>
                  <div>
                    <dt>Best Time to Visit</dt>
                    <dd>{detail.best_time_to_visit || 'Not recorded in source'}</dd>
                  </div>
                  <div>
                    <dt>Nearest Access</dt>
                    <dd>
                      {[detail.access?.by_air, detail.access?.by_rail, detail.access?.by_road]
                        .filter(Boolean)
                        .slice(0, 2)
                        .join(' | ') || 'Not recorded in source'}
                    </dd>
                  </div>
                  <div>
                    <dt>API Resource</dt>
                    <dd className="mono-cell">/v1/areas/{detail.id}</dd>
                  </div>
                </dl>

                <div className="dossier-links">
                  <Link to="/playground" className="btn btn-secondary">
                    Inspect JSON in Playground
                  </Link>
                  <Link to="/docs" className="btn btn-secondary">
                    Filter Parameters
                  </Link>
                </div>
              </div>
            ) : null}
          </div>
        </div>
      </section>

      <section className="states-overview" aria-label="State and UT quick filters">
        <div className="workbench-head">
          <div>
            <h2>State &amp; UT Protected Area Index</h2>
            <p className="muted-text">
              Select a State/UT plate below to filter the directory, or query all {states.length} States/UTs via{' '}
              <code>/v1/states</code>.
            </p>
          </div>
          {stateFilter ? (
            <button type="button" className="btn btn-secondary" onClick={() => setStateFilter('')}>
              Show All States
            </button>
          ) : null}
        </div>
        <div className="state-grid">
          {QUICK_STATES.map((st) => (
            <button
              key={st.state_code}
              type="button"
              className={`state-tile${stateFilter === st.state_code ? ' active-tile' : ''}`}
              onClick={() => setStateFilter(stateFilter === st.state_code ? '' : st.state_code)}
            >
              <span className="mono-cell tile-code">
                {st.state_code} • {st.area_count} reserves
              </span>
              <span className="tile-name">{st.name}</span>
              <span className="tile-meta">
                {st.national_park_count + st.dual_designation_count} NP • {st.wildlife_sanctuary_count} WLS
              </span>
              <span className="tile-proof">
                {Number(Math.round(st.total_known_area_sqkm)).toLocaleString('en-IN')} km² known
              </span>
            </button>
          ))}
        </div>
      </section>

      <section className="scope-banner" aria-label="CC0-1.0 attribution and v1 scope">
        <h3>CC0-1.0 Public Domain Provenance &amp; v1 Scope</h3>
        <p>{snapshot.meta?.attribution}</p>
        <p className="muted-text">{snapshot.meta?.scope}</p>
      </section>
    </div>
  );
}
