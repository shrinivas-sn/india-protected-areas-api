import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DATASET_API_URL, buildDataset } from './lib/normalize.js';

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const USER_AGENT = 'india-protected-areas-api-ingest/1.0';

async function fetchWithRetry(url, attempts = 3) {
  let lastErr;
  for (let i = 0; i < attempts; i++) {
    try {
      const res = await fetch(url, {
        headers: { 'User-Agent': USER_AGENT, Accept: 'application/json', Connection: 'close' },
        signal: AbortSignal.timeout(30000),
      });
      if (!res.ok && res.status >= 500 && i < attempts - 1) {
        lastErr = new Error(`HTTP ${res.status} for ${url}`);
        continue;
      }
      return res;
    } catch (err) {
      lastErr = err;
      if (i < attempts - 1) {
        await new Promise((r) => setTimeout(r, 300 * (i + 1)));
      }
    }
  }
  throw lastErr;
}

function parseArgs(argv) {
  const out = {
    rawFile: null,
    outDir: path.join(rootDir, 'data', 'areas'),
    checkOnly: false,
  };
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--raw-file' && argv[i + 1]) out.rawFile = path.resolve(argv[++i]);
    else if (argv[i] === '--out-dir' && argv[i + 1]) out.outDir = path.resolve(argv[++i]);
    else if (argv[i] === '--check-only') out.checkOnly = true;
  }
  return out;
}

async function fetchPayload(rawFile) {
  if (rawFile) {
    const rawText = fs.readFileSync(rawFile, 'utf8');
    return {
      rawText,
      sha256: crypto.createHash('sha256').update(rawText).digest('hex'),
      bytes: Buffer.byteLength(rawText, 'utf8'),
    };
  }
  const res = await fetchWithRetry(DATASET_API_URL);
  if (!res.ok) throw new Error(`GET ${DATASET_API_URL} returned HTTP ${res.status}`);
  const rawText = await res.text();
  const targetRaw = path.join(rootDir, 'ingest', 'raw', 'gs_wildlife.json');
  fs.mkdirSync(path.dirname(targetRaw), { recursive: true });
  fs.writeFileSync(targetRaw, rawText, 'utf8');
  return {
    rawText,
    sha256: crypto.createHash('sha256').update(rawText).digest('hex'),
    bytes: Buffer.byteLength(rawText, 'utf8'),
  };
}

async function checkOnly(outDir) {
  const sourcesPath = path.join(outDir, 'sources.json');
  const existing = fs.existsSync(sourcesPath) ? JSON.parse(fs.readFileSync(sourcesPath, 'utf8')) : [];
  const prev = existing[0] || null;
  const { rawText, sha256, bytes } = await fetchPayload(null);
  const json = JSON.parse(rawText);
  const rows = json?.data?.rows || [];
  const unchanged = Boolean(prev) && prev.raw_feature_count === rows.length && prev.bytes === bytes;
  console.log(
    JSON.stringify(
      {
        unchanged,
        remote_rows: rows.length,
        remote_bytes: bytes,
        remote_sha256: sha256,
        previous_bytes: prev?.bytes ?? null,
        previous_sha256: prev?.sha256 ?? null,
      },
      null,
      2,
    ),
  );
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  if (args.checkOnly) {
    await checkOnly(args.outDir);
    return;
  }

  const { rawText, sha256, bytes } = await fetchPayload(args.rawFile);
  const parsed = JSON.parse(rawText);
  const rows = parsed?.data?.rows;
  if (!Array.isArray(rows) || rows.length === 0) {
    throw new Error('Upstream gs_wildlife payload returned zero rows');
  }

  const dataset = buildDataset(rows, {
    fetched_at: new Date().toISOString(),
    raw_sha256: sha256,
    raw_bytes: bytes,
  });

  fs.mkdirSync(args.outDir, { recursive: true });
  for (const [name, payload] of Object.entries(dataset)) {
    fs.writeFileSync(path.join(args.outDir, `${name}.json`), `${JSON.stringify(payload, null, 2)}\n`, 'utf8');
  }

  console.log(
    `[ingest] Wrote ${dataset.areas.length} deduplicated protected areas (${rows.length} raw features) across ${dataset.states.length} States/UTs to ${args.outDir}`,
  );
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
