import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  buildDataset,
  normalizeBiogeographicZone,
  normalizeDesignation,
  normalizeState,
  parseAreaHa,
  parseAreaSqkm,
  parseYear,
  slugifyName,
} from '../lib/normalize.js';

describe('Protected Areas normalization & safety invariants', () => {
  it('canonicalizes upstream state typos and assigns 2-letter codes', () => {
    assert.deepEqual(normalizeState('Jammu & Kashamir'), {
      code: 'JK',
      name: 'Jammu & Kashmir',
      slug: 'jammu-and-kashmir',
    });
    assert.deepEqual(normalizeState('West Bangal'), {
      code: 'WB',
      name: 'West Bengal',
      slug: 'west-bengal',
    });
    assert.deepEqual(normalizeState('Lakshadweep (UT)'), {
      code: 'LD',
      name: 'Lakshadweep',
      slug: 'lakshadweep',
    });
    assert.deepEqual(normalizeState('Ladakh UT'), {
      code: 'LA',
      name: 'Ladakh',
      slug: 'ladakh',
    });
  });

  it('rejects sentinel zero areas and square-meter unit anomalies in area_ha', () => {
    assert.strictEqual(parseAreaSqkm('0.0'), null);
    assert.strictEqual(parseAreaSqkm(null), null);
    assert.strictEqual(parseAreaSqkm('103.23'), 103.23);

    // Upstream Karnataka rows stored m^2 in area_ha (e.g. 2.2E8 with area_sqkm 0, or 4.6E8 with 500.16)
    assert.strictEqual(parseAreaHa('2.2E8', null), null);
    assert.strictEqual(parseAreaHa('4.6E8', 500.16), null);
    assert.strictEqual(parseAreaHa('1.7E7', 13.5), null);
    assert.strictEqual(parseAreaHa('427.61', null), 427.61);
    assert.strictEqual(parseAreaHa('10323', 103.23), 10323);
    assert.strictEqual(parseAreaHa('0.0', 10), null);
  });

  it('normalizes designations, years, slugs, and biogeographic zones cleanly', () => {
    assert.equal(normalizeDesignation('National Park').designation, 'national_park');
    assert.equal(normalizeDesignation('Sanctuary').designation, 'wildlife_sanctuary');
    assert.equal(normalizeDesignation('National Park/Sanctuary').designation, 'national_park_and_sanctuary');

    assert.equal(parseYear('1995'), 1995);
    assert.equal(parseYear('0'), null);
    assert.equal(parseYear(''), null);

    assert.equal(slugifyName('Dr. Salim Ali Bird Sanctuary - (Pitti Bird Sanctuary)'), 'dr-salim-ali-bird-sanctuary-pitti-bird-sanctuary');
    assert.equal(normalizeBiogeographicZone('Eastern Ghats').id, 'deccan-peninsula');
    assert.equal(normalizeBiogeographicZone('Islands—Nicobars').id, 'islands');
    assert.equal(normalizeBiogeographicZone(null).id, 'unspecified');
  });

  it('consolidates Core/Buffer multi-polygon rows and exact duplicate gids without double-counting', () => {
    const sample = [
      {
        gid: '596',
        name: 'Kanha National Park',
        pa_name: 'Kanha NP',
        state: 'Madhya Pradesh',
        district: 'Mandla & Balaghat',
        category: 'National Park',
        category1: 'National park',
        code: 'MP05',
        zone: 'Core Zone',
        area_sqkm: '940.0',
        area_ha: '94000',
        esta_year: '1955',
        biogr_zone: 'Central Highlands province of the Deccan Peninsula',
        _lat: 22.239,
        _lng: 80.773,
      },
      {
        gid: '597',
        name: 'Kanha National Park',
        pa_name: 'Kanha NP',
        state: 'Madhya Pradesh',
        district: 'Mandla & Balaghat',
        category: 'National Park',
        category1: 'National park',
        code: 'MP05',
        zone: 'Buffer Zone',
        area_sqkm: '940.0',
        area_ha: '94000',
        esta_year: '1955',
        biogr_zone: 'Central Highlands province of the Deccan Peninsula',
        _lat: 22.257,
        _lng: 80.777,
      },
      {
        gid: '105',
        name: 'Buhvum Wildlife Sanctuary',
        pa_name: 'Buhvum',
        state: 'Mizoram',
        district: 'Lawngtlai',
        category: 'Sanctuary',
        category1: 'Sanctuary',
        code: 'MZ03',
        zone: null,
        area_sqkm: '94.0',
        area_ha: null,
        esta_year: null,
        biogr_zone: 'North-East Zone',
        _lat: 22.436,
        _lng: 92.694,
      },
      {
        gid: '105',
        name: 'Buhvum Wildlife Sanctuary',
        pa_name: 'Buhvum',
        state: 'Mizoram',
        district: 'Lawngtlai',
        category: 'Sanctuary',
        category1: 'Sanctuary',
        code: 'MZ03',
        zone: null,
        area_sqkm: '94.0',
        area_ha: null,
        esta_year: null,
        biogr_zone: 'North-East Zone',
        _lat: 22.436,
        _lng: 92.694,
      },
      {
        gid: '600',
        name: 'Pench National Park',
        pa_name: 'Indira Priyadarshini Pench NP',
        state: 'Madhya Pradesh',
        district: 'Seoni',
        category: 'National Park',
        code: 'MP04',
        zone: 'Core Zone',
        area_sqkm: '292.85',
        _lat: 21.773,
        _lng: 79.34,
      },
      {
        gid: '4',
        name: 'Pench National Park',
        pa_name: 'Pench (Jawaharlal Nehru) NP',
        state: 'Maharashtra',
        district: 'Nagpur',
        category: 'National Park',
        code: 'MH04',
        zone: null,
        area_sqkm: '257.26',
        _lat: 21.628,
        _lng: 79.204,
      },
    ];

    const ds = buildDataset(sample, {
      fetched_at: '2026-12-01T10:30:00.000Z',
      raw_sha256: 'abc123',
      raw_bytes: 1234,
    });

    assert.equal(ds.areas.length, 4);
    const kanha = ds.areas.find((a) => a.wii_code === 'MP05');
    assert.deepEqual(kanha.source_gids, ['596', '597']);
    assert.deepEqual(kanha.zones, ['Core Zone', 'Buffer Zone']);
    assert.equal(kanha.source_feature_count, 2);
    assert.equal(kanha.area_sqkm, 940);

    const buhvum = ds.areas.find((a) => a.wii_code === 'MZ03');
    assert.deepEqual(buhvum.source_gids, ['105']);
    assert.equal(buhvum.source_feature_count, 1);

    const penchSlugs = ds.areas.filter((a) => a.name === 'Pench National Park').map((a) => a.slug);
    assert.equal(new Set(penchSlugs).size, 2);
    assert.ok(penchSlugs.includes('pench-national-park-mp'));
    assert.ok(penchSlugs.includes('pench-national-park-mh'));
  });
});
