import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import areasData from '../generated/national-parks-list.json';

export default function NationalParksListPage() {
  const [selectedType, setSelectedType] = useState('ALL');
  const [selectedState, setSelectedState] = useState('ALL');
  const [filterText, setFilterText] = useState('');

  const filteredAreas = useMemo(() => {
    const q = filterText.trim().toLowerCase();
    return areasData.areas.filter((a) => {
      if (selectedType !== 'ALL' && a.designation !== selectedType) return false;
      if (selectedState !== 'ALL' && a.state_code !== selectedState) return false;
      if (q && !`${a.name} ${a.state_name} ${a.habitat} ${a.wii_code}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [selectedType, selectedState, filterText]);

  return (
    <div className="container page-stack">
      <section className="gazette-masthead">
        <div className="masthead-copy">
          <h1>National parks and wildlife sanctuaries in India, state wise</h1>
          <p className="hero-lead">
            {areasData.meta.counts.areas} deduplicated protected areas across {areasData.meta.counts.states} States and
            Union Territories from {areasData.meta.attribution} (snapshot year {areasData.meta.snapshot_year}). Covers
            National Parks and Wildlife Sanctuaries only; standalone tiger reserves are not listed as a separate
            category.
          </p>

          <div className="gazette-metrics" aria-label="Designation breakdown" style={{ marginTop: 12, marginBottom: 14 }}>
            {areasData.types.map((t) => (
              <div key={t.id} className="metric-cell">
                <span className="metric-num">{t.count}</span>
                <span className="metric-label">{t.label}</span>
              </div>
            ))}
          </div>

          <div className="hero-actions" role="tablist" aria-label="Protected area type tabs">
            <button
              type="button"
              role="tab"
              aria-selected={selectedType === 'ALL'}
              className={selectedType === 'ALL' ? 'btn btn-primary' : 'btn btn-secondary'}
              onClick={() => setSelectedType('ALL')}
            >
              All ({areasData.meta.counts.areas})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={selectedType === 'national_park'}
              className={selectedType === 'national_park' ? 'btn btn-primary' : 'btn btn-secondary'}
              onClick={() => setSelectedType('national_park')}
            >
              National Park ({areasData.meta.counts.national_parks})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={selectedType === 'wildlife_sanctuary'}
              className={selectedType === 'wildlife_sanctuary' ? 'btn btn-primary' : 'btn btn-secondary'}
              onClick={() => setSelectedType('wildlife_sanctuary')}
            >
              Wildlife Sanctuary ({areasData.meta.counts.wildlife_sanctuaries})
            </button>
          </div>
        </div>
      </section>

      <section className="panel">
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, marginBottom: 14 }}>
          <label>
            <span>State / UT</span>
            <select value={selectedState} onChange={(e) => setSelectedState(e.target.value)}>
              <option value="ALL">All States / UTs ({areasData.states.length})</option>
              {areasData.states.map((s) => (
                <option key={s.state_code} value={s.state_code}>
                  {s.state_name} ({s.area_count ?? s.count ?? ''})
                </option>
              ))}
            </select>
          </label>
          <label>
            <span>Filter by park name or habitat</span>
            <input
              type="search"
              value={filterText}
              onChange={(e) => setFilterText(e.target.value)}
              placeholder="e.g. Kaziranga, Gir, Karnataka"
            />
          </label>
        </div>

        <p className="muted">
          Showing {filteredAreas.length} of {areasData.areas.length} protected areas.
        </p>

        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Name</th>
                <th>Type</th>
                <th>State / UT</th>
                <th>Area (km²)</th>
                <th>Established</th>
                <th>WII Code</th>
                <th>Habitat</th>
              </tr>
            </thead>
            <tbody>
              {filteredAreas.map((a) => (
                <tr key={a.id}>
                  <td>{a.name}</td>
                  <td>{a.designation_label}</td>
                  <td>{a.state_name}</td>
                  <td>{a.area_sqkm != null ? Number(a.area_sqkm).toLocaleString('en-IN') : 'N/A'}</td>
                  <td>{a.established_year || '—'}</td>
                  <td>{a.wii_code || '—'}</td>
                  <td>{a.habitat || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="panel">
        <h2>Use this as an API</h2>
        <p>Filter national parks and sanctuaries by state or designation over keyless JSON.</p>
        <pre>
          <code>curl &quot;https://india-protected-areas-api.vercel.app/v1/areas?type=national_park&amp;limit=25&quot;</code>
        </pre>
        <p>
          <Link to="/docs">Read /v1/areas &amp; /v1/states documentation</Link>
        </p>
      </section>
    </div>
  );
}
