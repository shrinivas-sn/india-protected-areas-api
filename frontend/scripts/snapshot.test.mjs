import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const scriptsDir = path.dirname(fileURLToPath(import.meta.url));
const snapFile = path.resolve(scriptsDir, '..', 'src', 'generated', 'snapshot.json');

test('build-snapshot generates verified Protected Areas counts and null missing areas', () => {
  const snap = JSON.parse(fs.readFileSync(snapFile, 'utf8'));
  assert.equal(snap.meta.counts.areas, 653);
  assert.equal(snap.meta.counts.states, 36);
  assert.equal(snap.states.length, 36);
  assert.equal(snap.types.length, 3);
  assert.equal(snap.featured_areas.length, 40);

  const shravathy = snap.featured_areas.find((a) => a.id === 'pa-662');
  assert.ok(shravathy, 'Expected Shravathy Valley LTM in featured_areas');
  assert.strictEqual(shravathy.area_sqkm, null);
  assert.strictEqual(shravathy.area_ha, null);
});
