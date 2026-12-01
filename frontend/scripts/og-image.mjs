import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const frontendDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dataDir = path.resolve(frontendDir, '..', 'data', 'areas');
const meta = JSON.parse(fs.readFileSync(path.join(dataDir, 'meta.json'), 'utf8'));
const publicDir = path.join(frontendDir, 'public');
const outPng = path.join(publicDir, 'og-image.png');
const tempHtml = path.join(publicDir, '.og-image-render.html');

const chromeCandidates = [
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
  '/usr/bin/chromium-browser',
];

const browser = chromeCandidates.find((p) => fs.existsSync(p));
if (!browser) {
  throw new Error(`No headless Chrome/Edge binary found in: ${chromeCandidates.join(', ')}`);
}

const c = meta.counts || {};
const fmt = (n) => Number(n).toLocaleString('en-IN');

const html = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <style>
      * { box-sizing: border-box; margin: 0; padding: 0; }
      html, body {
        width: 1200px;
        height: 630px;
        overflow: hidden;
        background: #F7F7F2;
        color: #17201B;
        font-family: "Segoe UI", system-ui, -apple-system, sans-serif;
      }
      .frame {
        width: 1200px;
        height: 630px;
        padding: 44px 52px;
        display: flex;
        flex-direction: column;
        justify-content: space-between;
        background: linear-gradient(180deg, #F7F7F2 0%, #EAECE2 100%);
        border: 2px solid #D5D9C8;
      }
      .top {
        display: flex;
        align-items: center;
        justify-content: space-between;
        border-bottom: 1.5px solid #D5D9C8;
        padding-bottom: 18px;
      }
      .brand {
        display: flex;
        align-items: center;
        gap: 14px;
        font-size: 22px;
        font-weight: 700;
        color: #17201B;
      }
      .seal {
        padding: 6px 12px;
        border-radius: 5px;
        background: #1E4D3B;
        color: #F7F7F2;
        font-family: Consolas, monospace;
        font-size: 14px;
        font-weight: 700;
        letter-spacing: 0.04em;
      }
      .badge {
        font-family: Consolas, monospace;
        font-size: 14px;
        font-weight: 600;
        color: #9C4A1A;
        border: 1.5px solid #9C4A1A;
        padding: 6px 14px;
        border-radius: 4px;
        background: #FFFFFF;
      }
      .main {
        display: grid;
        grid-template-columns: 1.12fr 0.88fr;
        gap: 36px;
        align-items: center;
      }
      h1 {
        font-family: Georgia, "Times New Roman", serif;
        font-size: 46px;
        line-height: 1.1;
        color: #17201B;
        margin-bottom: 16px;
      }
      p {
        font-size: 21px;
        line-height: 1.45;
        color: #4D5952;
      }
      .gazette-card {
        background: #FFFFFF;
        border: 1.5px solid #D5D9C8;
        border-top: 4px solid #1E4D3B;
        border-radius: 6px;
        padding: 22px 24px;
      }
      .card-title {
        font-family: Consolas, monospace;
        font-size: 13.5px;
        color: #1E4D3B;
        margin-bottom: 14px;
        font-weight: 700;
      }
      .row {
        display: flex;
        justify-content: space-between;
        padding: 9px 0;
        border-top: 1px solid #EAECE2;
        font-size: 16.5px;
      }
      .row strong {
        font-family: Consolas, monospace;
        color: #17201B;
      }
      .footer {
        display: flex;
        justify-content: space-between;
        align-items: center;
        border-top: 1.5px solid #D5D9C8;
        padding-top: 16px;
        font-size: 15.5px;
        color: #4D5952;
      }
      .mono {
        font-family: Consolas, monospace;
        color: #1E4D3B;
        font-weight: 600;
      }
    </style>
  </head>
  <body>
    <div class="frame">
      <div class="top">
        <div class="brand">
          <span class="seal">PA 2024</span>
          <span>India Protected Areas &amp; Wildlife Directory API</span>
        </div>
        <div class="badge">KEYLESS • CORS * • CC0-1.0</div>
      </div>

      <div class="main">
        <div>
          <h1>Field Gazette of India&apos;s National Parks &amp; Sanctuaries</h1>
          <p>Query ${c.areas ?? 653} protected areas across ${c.states ?? 36} States/UTs and ${c.biogeographic_zones ?? 10} biogeographic zones with WII codes and habitats.</p>
        </div>

        <div class="gazette-card">
          <div class="card-title">GET /v1/meta • PM GatiShakti gs_wildlife</div>
          <div class="row"><span>Protected Areas (Deduplicated)</span><strong>${fmt(c.areas ?? 653)}</strong></div>
          <div class="row"><span>National Parks / Dual</span><strong>${c.national_parks ?? 95} / ${c.dual_designation ?? 4}</strong></div>
          <div class="row"><span>Wildlife Sanctuaries</span><strong>${c.wildlife_sanctuaries ?? 554}</strong></div>
          <div class="row"><span>States &amp; Union Territories</span><strong>${c.states ?? 36}</strong></div>
          <div class="row"><span>Total Known Area</span><strong>${fmt(Math.round(c.total_known_area_sqkm ?? 152866))} km²</strong></div>
        </div>
      </div>

      <div class="footer">
        <span>Source: MoEFCC &amp; PM GatiShakti via Bharatlas / DataMeet • CC0-1.0 Public Domain</span>
        <span class="mono">/v1/areas • /v1/states • /v1/zones</span>
      </div>
    </div>
  </body>
</html>`;

await fs.promises.mkdir(publicDir, { recursive: true });
await fs.promises.writeFile(tempHtml, html);

try {
  execFileSync(
    browser,
    [
      '--headless',
      '--disable-gpu',
      '--hide-scrollbars',
      '--window-size=1200,630',
      `--screenshot=${outPng}`,
      `file:///${tempHtml.replace(/\\/g, '/')}`,
    ],
    { stdio: 'pipe' },
  );
  const stat = await fs.promises.stat(outPng);
  console.log(`[og-image] Generated ${outPng} (${(stat.size / 1024).toFixed(1)} KB)`);
} finally {
  await fs.promises.rm(tempHtml, { force: true });
}
