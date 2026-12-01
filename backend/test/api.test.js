import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { createApp } from '../src/app.js';

let server;
let baseUrl;

async function getJson(pathname, headers = {}) {
  const res = await fetch(`${baseUrl}${pathname}`, {
    headers: { Origin: 'https://example.invalid', Accept: 'application/json', ...headers },
  });
  const body = await res.json();
  return { status: res.status, headers: res.headers, body };
}

before(async () => {
  const { app } = createApp({ rateLimit: false, quiet: true });
  server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  if (server) await new Promise((resolve) => server.close(resolve));
});

describe('India Protected Areas API HTTP integration', () => {
  it('returns 200 JSON on / and /health with CORS *, nosniff, and Cache-Control: no-store on /health', async () => {
    for (const route of ['/', '/health']) {
      const { status, headers, body } = await getJson(route);
      assert.equal(status, 200);
      assert.equal(headers.get('access-control-allow-origin'), '*');
      assert.equal(headers.get('x-content-type-options'), 'nosniff');
      assert.equal(body.success, true);
      assert.equal(body.data.status, 'operational');
      assert.equal(body.data.counts.areas, 653);
      assert.equal(body.data.counts.states, 36);
      assert.equal(body.meta.license, 'CC0-1.0');
      if (route === '/health') {
        assert.equal(headers.get('cache-control'), 'no-store');
      }
    }
  });

  it('serves /v1/areas, /v1/areas/:id, /v1/states, /v1/states/:code/areas, /v1/types, /v1/zones, /v1/sources, /v1/meta', async () => {
    const areasRes = await getJson('/v1/areas?type=national_park&limit=10');
    assert.equal(areasRes.status, 200);
    assert.equal(areasRes.body.data.length, 10);
    assert.equal(areasRes.body.meta.total_matched, 95);

    const firstId = areasRes.body.data[0].id;
    const oneRes = await getJson(`/v1/areas/${firstId}`);
    assert.equal(oneRes.status, 200);
    assert.equal(oneRes.body.data.id, firstId);

    const statesRes = await getJson('/v1/states');
    assert.equal(statesRes.status, 200);
    assert.equal(statesRes.body.data.length, 36);

    const kaRes = await getJson('/v1/states/KA/areas?limit=5');
    assert.equal(kaRes.status, 200);
    assert.ok(kaRes.body.data.every((a) => a.state_code === 'KA'));

    const typesRes = await getJson('/v1/types');
    assert.equal(typesRes.status, 200);
    assert.equal(typesRes.body.data.length, 3);

    const zonesRes = await getJson('/v1/zones');
    assert.equal(zonesRes.status, 200);
    assert.equal(zonesRes.body.data.length, 11);

    const sourcesRes = await getJson('/v1/sources');
    assert.equal(sourcesRes.status, 200);
    assert.equal(sourcesRes.body.data[0].license, 'CC0-1.0 Public Domain');

    const metaRes = await getJson('/v1/meta');
    assert.equal(metaRes.status, 200);
    assert.equal(metaRes.body.data.counts.areas, 653);
  });

  it('returns proper 400/404 JSON envelopes on invalid params and unknown routes, plus 429 rate-limit', async () => {
    const badLimit = await getJson('/v1/areas?limit=9999');
    assert.equal(badLimit.status, 400);
    assert.equal(badLimit.body.error.code, 'INVALID_PARAM');

    const badState = await getJson('/v1/states/XX');
    assert.equal(badState.status, 404);
    assert.equal(badState.body.error.code, 'UNKNOWN_STATE');

    const unknownV1 = await getJson('/v1/missing-endpoint');
    assert.equal(unknownV1.status, 404);
    assert.equal(unknownV1.body.error.code, 'NOT_FOUND');

    const { app: limitedApp } = createApp({ rateLimitMax: 2, quiet: true });
    const limitedServer = http.createServer(limitedApp);
    await new Promise((resolve) => limitedServer.listen(0, '127.0.0.1', resolve));
    const limBase = `http://127.0.0.1:${limitedServer.address().port}`;
    try {
      assert.equal((await fetch(`${limBase}/v1/types`)).status, 200);
      assert.equal((await fetch(`${limBase}/v1/types`)).status, 200);
      const third = await fetch(`${limBase}/v1/types`);
      assert.equal(third.status, 429);
      assert.equal(third.headers.get('cache-control'), 'no-store');
      const body = await third.json();
      assert.equal(body.error.code, 'RATE_LIMITED');
    } finally {
      await new Promise((resolve) => limitedServer.close(resolve));
    }
  });
});
