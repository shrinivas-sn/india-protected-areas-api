import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

const dataDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../data/areas');

describe('Ingested Protected Areas dataset integrity (data/areas)', () => {
  it('contains all 6 JSON artifacts with exact counts, unique slugs/ids, and zero sentinel-area leaks', () => {
    const areas = JSON.parse(fs.readFileSync(path.join(dataDir, 'areas.json'), 'utf8'));
    const states = JSON.parse(fs.readFileSync(path.join(dataDir, 'states.json'), 'utf8'));
    const types = JSON.parse(fs.readFileSync(path.join(dataDir, 'types.json'), 'utf8'));
    const zones = JSON.parse(fs.readFileSync(path.join(dataDir, 'zones.json'), 'utf8'));
    const sources = JSON.parse(fs.readFileSync(path.join(dataDir, 'sources.json'), 'utf8'));
    const meta = JSON.parse(fs.readFileSync(path.join(dataDir, 'meta.json'), 'utf8'));

    assert.equal(areas.length, 653);
    assert.equal(states.length, 36);
    assert.equal(types.length, 3);
    assert.equal(sources.length, 1);
    assert.equal(sources[0].raw_feature_count, 665);
    assert.equal(meta.counts.areas, 653);
    assert.equal(meta.counts.states, 36);

    const ids = new Set(areas.map((a) => a.id));
    const slugs = new Set(areas.map((a) => a.slug));
    assert.equal(ids.size, areas.length);
    assert.equal(slugs.size, areas.length);

    const stateSum = states.reduce((s, st) => s + st.area_count, 0);
    assert.equal(stateSum, areas.length);
    const typeSum = types.reduce((s, t) => s + t.count, 0);
    assert.equal(typeSum, areas.length);
    const zoneSum = zones.reduce((s, z) => s + z.count, 0);
    assert.equal(zoneSum, areas.length);

    for (const a of areas) {
      if (a.area_sqkm !== null) assert.ok(a.area_sqkm > 0, `${a.slug} area_sqkm must be > 0 or null`);
      if (a.area_ha !== null) assert.ok(a.area_ha > 0 && a.area_ha <= 5_000_000, `${a.slug} area_ha outlier`);
      assert.ok(typeof a.centroid.lat === 'number' && typeof a.centroid.lng === 'number');
    }
  });
});
