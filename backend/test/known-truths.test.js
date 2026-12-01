import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../src/app.js';

async function getJson(server, path) {
  const { port } = server.address();
  const res = await fetch(`http://127.0.0.1:${port}${path}`);
  return { status: res.status, json: await res.json() };
}

describe('known-truths (independent secondary sources)', () => {
  let server;

  before(async () => {
    const { app } = createApp({ rateLimit: false, quiet: true });
    server = app.listen(0, '127.0.0.1');
    await new Promise((r) => server.once('listening', r));
  });

  after(async () => {
    await new Promise((r) => server.close(r));
  });

  // Source: https://en.wikipedia.org/wiki/Kaziranga_National_Park
  // Quote: "Location: Golaghat and Nagaon districts, Assam, India"
  it('Kaziranga National Park is in Assam (AS)', async () => {
    const { status, json } = await getJson(server, '/v1/areas?q=Kaziranga');
    assert.equal(status, 200);
    const hit = json.data.find((a) => /kaziranga/i.test(a.name));
    assert.ok(hit);
    assert.equal(hit.state_code, 'AS');
  });

  // Source: https://en.wikipedia.org/wiki/Jim_Corbett_National_Park
  // Quote: "Location: Nainital , Uttarakhand, India | Area: 520.8 km 2"
  it('Corbett National Park is in Uttarakhand (UK) with area ~520.8 sq km', async () => {
    const { status, json } = await getJson(server, '/v1/areas?q=Corbett');
    assert.equal(status, 200);
    const hit = json.data.find((a) => /corbett/i.test(a.name));
    assert.ok(hit);
    assert.equal(hit.state_code, 'UK');
    assert.ok(Math.abs(hit.area_sqkm - 520.8) < 1, `area ${hit.area_sqkm}`);
  });

  // Source: https://en.wikipedia.org/wiki/Gir_National_Park
  // Quote: "Location: Junagadh , Gir Somnath and Amreli Districts, Gujarat, India"
  it('Gir National Park is in Gujarat (GJ)', async () => {
    const { status, json } = await getJson(server, '/v1/areas?q=Gir');
    assert.equal(status, 200);
    const hit = json.data.find((a) => a.name === 'Gir National Park');
    assert.ok(hit);
    assert.equal(hit.state_code, 'GJ');
  });

  // Source: https://en.wikipedia.org/wiki/Silent_Valley_National_Park
  // Quote: "Location: Kerala | Area: 89.52 km 2"
  it('Silent Valley National Park is in Kerala (KL) with area 89.52 sq km', async () => {
    const { status, json } = await getJson(server, '/v1/areas?q=Silent%20Valley');
    assert.equal(status, 200);
    const hit = json.data.find((a) => /silent valley/i.test(a.name));
    assert.ok(hit);
    assert.equal(hit.state_code, 'KL');
    assert.equal(hit.area_sqkm, 89.52);
  });

  // Source: https://en.wikipedia.org/wiki/Bandipur_National_Park
  // Quote: "Location: Chamarajanagar district , Karnataka , India"
  it('Bandipur National Park is in Karnataka (KA)', async () => {
    const { status, json } = await getJson(server, '/v1/areas?q=Bandipur');
    assert.equal(status, 200);
    const hit = json.data.find((a) => /bandipur/i.test(a.name));
    assert.ok(hit);
    assert.equal(hit.state_code, 'KA');
  });
});
