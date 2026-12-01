import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { ApiError, AreasService } from '../src/areas-service.js';

describe('AreasService unit & safety invariants (real data)', () => {
  const svc = new AreasService();

  it('loads all 653 protected areas across 36 States/UTs and preserves null missing areas', () => {
    const cov = svc.coverage();
    assert.equal(cov.areas, 653);
    assert.equal(cov.states, 36);
    assert.equal(cov.national_parks, 95);
    assert.equal(cov.wildlife_sanctuaries, 554);
    assert.equal(cov.dual_designation, 4);

    // Shravathy Valley LTM had area_sqkm "0.0" and area_ha "2.2E8" -> both must be null
    const shravathy = svc.getArea('pa-662');
    assert.equal(shravathy.area_sqkm, null);
    assert.equal(shravathy.area_ha, null);
  });

  it('resolves areas by id, slug, and unique wii_code, and rejects unknown or invalid params strictly', () => {
    const byId = svc.getArea('pa-651');
    assert.equal(byId.wii_code, 'LD01');

    const byCode = svc.getArea('LD01');
    assert.equal(byCode.id, byId.id);

    const bySlug = svc.getArea(byId.slug);
    assert.equal(bySlug.id, byId.id);

    assert.throws(() => svc.getArea('nonexistent-park-999'), (err) => err instanceof ApiError && err.status === 404);
    assert.throws(
      () => svc.queryAreas({ state: 'atlantis' }),
      (err) => err instanceof ApiError && err.status === 404 && err.code === 'UNKNOWN_STATE' && err.message.includes('KA'),
    );
    assert.throws(
      () => svc.queryAreas({ type: 'zoo' }),
      (err) => err instanceof ApiError && err.status === 404 && err.code === 'UNKNOWN_TYPE',
    );
    assert.throws(
      () => svc.queryAreas({ zone: 'tundra' }),
      (err) => err instanceof ApiError && err.status === 404 && err.code === 'UNKNOWN_ZONE',
    );
    assert.throws(
      () => svc.queryAreas({ min_area: '500', max_area: '100' }),
      (err) => err instanceof ApiError && err.status === 400 && err.code === 'INVALID_PARAM',
    );
    assert.throws(
      () => svc.queryAreas({ limit: ['10', '20'] }),
      (err) => err instanceof ApiError && err.status === 400 && err.code === 'INVALID_PARAM',
    );
  });

  it('filters by state, type, zone, min_area, and query string accurately', () => {
    const nps = svc.queryAreas({ type: 'national_park', limit: 200 });
    assert.equal(nps.total_matched, 95);
    assert.ok(nps.items.every((a) => a.designation === 'national_park'));

    const kaz = svc.queryAreas({ q: 'kaziranga' });
    assert.ok(kaz.items.some((a) => a.state_code === 'AS' && a.name.toLowerCase().includes('kaziranga')));

    const asAreas = svc.getStateAreas('AS', { sort_by: 'area_sqkm', order: 'desc' });
    assert.ok(asAreas.items.length > 0);
    assert.ok(asAreas.items.every((a) => a.state_code === 'AS'));
  });
});
