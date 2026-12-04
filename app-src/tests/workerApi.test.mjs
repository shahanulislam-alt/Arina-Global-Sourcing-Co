import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../worker/index.ts';

function createMemoryKv() {
  const map = new Map();
  return {
    async get(key, type) {
      if (!map.has(key)) return null;
      const val = map.get(key);
      return type === 'json' ? JSON.parse(val) : val;
    },
    async put(key, value) {
      map.set(key, String(value));
    },
    async delete(key) {
      map.delete(key);
    },
  };
}

function createMockEnv() {
  return {
    ARINA_KV: createMemoryKv(),
    NODE_ENV: 'production',
    ASSETS: {
      async fetch() {
        return new Response('<html>SPA</html>', { status: 200 });
      },
    },
  };
}

test('Cloudflare Worker serves /api/health and delegates static SPA routes to ASSETS', async () => {
  const env = createMockEnv();

  const healthRes = await worker.fetch(new Request('https://example.workers.dev/api/health'), env);
  assert.equal(healthRes.status, 200);
  const health = await healthRes.json();
  assert.equal(health.ok, true);
  assert.equal(health.runtime, 'cloudflare-workers');

  const spaRes = await worker.fetch(new Request('https://example.workers.dev/'), env);
  assert.equal(spaRes.status, 200);
  assert.match(await spaRes.text(), /SPA/);
});

test('Cloudflare Worker enforces Admin email on PUT /api/product-albums and persists 20 slots in KV', async () => {
  const env = createMockEnv();

  const unauthRes = await worker.fetch(
    new Request('https://example.workers.dev/api/product-albums/jersey', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ slots: [] }),
    }),
    env
  );
  assert.equal(unauthRes.status, 403);

  const authRes = await worker.fetch(
    new Request('https://example.workers.dev/api/product-albums/jersey', {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'x-arina-admin-email': 'shahanul.islam@gmail.com',
      },
      body: JSON.stringify({
        slots: [{ slotNumber: '01', title: 'Look 01', imageUrl: '/assets/website/jersey-album-01.jpg' }],
      }),
    }),
    env
  );
  assert.equal(authRes.status, 200);
  const saved = await authRes.json();
  assert.equal(saved.slots.length, 20);
  assert.equal(saved.slots[0].title, 'Look 01');

  const getRes = await worker.fetch(new Request('https://example.workers.dev/api/product-albums'), env);
  assert.equal(getRes.status, 200);
  const list = await getRes.json();
  assert.equal(list.albums.jersey.length, 20);
});

test('Cloudflare Worker handles /api/workspace-state and /api/inquiries in KV', async () => {
  const env = createMockEnv();

  const putWs = await worker.fetch(
    new Request('https://example.workers.dev/api/workspace-state', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        records: { arina_test_key: 'ok', arina_vault_secret: 'must-ignore' },
      }),
    }),
    env
  );
  assert.equal(putWs.status, 200);

  const getWs = await worker.fetch(new Request('https://example.workers.dev/api/workspace-state'), env);
  const wsData = await getWs.json();
  assert.equal(wsData.records.arina_test_key, 'ok');
  assert.equal(wsData.records.arina_vault_secret, undefined);

  const postInq = await worker.fetch(
    new Request('https://example.workers.dev/api/inquiries', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ contactName: 'Alice', email: 'alice@buyer.com' }),
    }),
    env
  );
  assert.equal(postInq.status, 201);
});
