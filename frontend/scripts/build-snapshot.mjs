import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const frontendDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dataDir = path.resolve(frontendDir, '..', 'data', 'areas');
const outFile = path.join(frontendDir, 'src', 'generated', 'snapshot.json');

const areas = JSON.parse(fs.readFileSync(path.join(dataDir, 'areas.json'), 'utf8'));
const states = JSON.parse(fs.readFileSync(path.join(dataDir, 'states.json'), 'utf8'));
const types = JSON.parse(fs.readFileSync(path.join(dataDir, 'types.json'), 'utf8'));
const zones = JSON.parse(fs.readFileSync(path.join(dataDir, 'zones.json'), 'utf8'));
const sources = JSON.parse(fs.readFileSync(path.join(dataDir, 'sources.json'), 'utf8'));
const meta = JSON.parse(fs.readFileSync(path.join(dataDir, 'meta.json'), 'utf8'));

const FEATURED_PRIORITY = [
  'kaziranga-national-park',
  'kanha-national-park',
  'gir-national-park',
  'corbett-national-park',
  'sundarbans-national-park',
  'periyar-national-park',
  'bandhavgarh-national-park',
  'ranthambore-national-park',
  'mudumalai-tiger-resrve',
  'silent-valley-national-park',
  'hemis-national-park',
  'keoladeo-ghana-national-park',
  'shravathy-valley-ltm-wildlife-sanctuary',
  'dr-salim-ali-bird-sanctuary-pitti-bird-sanctuary',
];

const picked = [];
const seen = new Set();

for (const slug of FEATURED_PRIORITY) {
  const hit = areas.find((a) => a.slug === slug || a.slug.startsWith(slug));
  if (hit && !seen.has(hit.id)) {
    seen.add(hit.id);
    picked.push(hit);
  }
}

const byAreaDesc = [...areas]
  .filter((a) => a.area_sqkm !== null)
  .sort((a, b) => b.area_sqkm - a.area_sqkm || a.id.localeCompare(b.id));

for (const a of byAreaDesc) {
  if (picked.length >= 40) break;
  if (!seen.has(a.id)) {
    seen.add(a.id);
    picked.push(a);
  }
}

const sampleDetail = picked[0] || areas[0];

fs.mkdirSync(path.dirname(outFile), { recursive: true });
fs.writeFileSync(
  outFile,
  `${JSON.stringify(
    {
      meta,
      states,
      types,
      zones,
      sources,
      featured_areas: picked,
      sample_detail: sampleDetail,
    },
    null,
    2,
  )}\n`,
  'utf8',
);

console.log(
  `[snapshot] Wrote ${states.length} states, ${types.length} designations, ${zones.length} zones, ${picked.length} featured areas (${areas.length} total).`,
);
