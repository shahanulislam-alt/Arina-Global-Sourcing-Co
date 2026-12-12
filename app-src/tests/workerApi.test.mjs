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

const issuer = 'https://test-team.cloudflareaccess.com';
const audience = 'test-audience';
const email = 'admin@example.com';
const keys = await crypto.subtle.generateKey({ name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1,0,1]), hash: 'SHA-256' }, true, ['sign', 'verify']);
const jwk = { ...await crypto.subtle.exportKey('jwk', keys.publicKey), kid: 'test-key' };
const encode = value => Buffer.from(JSON.stringify(value)).toString('base64url');
async function token(overrides = {}) {
  const input = encode({ alg: 'RS256', kid: 'test-key' }) + '.' + encode({ iss: issuer, aud: [audience], email, exp: Math.floor(Date.now()/1000) + 300, ...overrides });
  const sig = await crypto.subtle.sign('RSASSA-PKCS1-v1_5', keys.privateKey, new TextEncoder().encode(input));
  return input + '.' + Buffer.from(sig).toString('base64url');
}
const realFetch = globalThis.fetch;
test.before(() => { globalThis.fetch = async url => {
  assert.equal(String(url), issuer + '/cdn-cgi/access/certs');
  return Response.json({ keys: [jwk] });
}; });
test.after(() => { globalThis.fetch = realFetch; });
const adminHeaders = async () => ({ 'Cf-Access-Jwt-Assertion': await token() });

function createMockEnv() {
  return {
    ARINA_KV: createMemoryKv(),
    NODE_ENV: 'production',
    ACCESS_TEAM_DOMAIN: issuer,
    ACCESS_AUD: audience,
    ACCESS_ADMIN_EMAILS: email,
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

test('Cloudflare Worker requires verified administrator on PUT /api/product-albums and persists 20 slots in KV', async () => {
  const env = createMockEnv();

  const unauthRes = await worker.fetch(
    new Request('https://example.workers.dev/api/product-albums/jersey', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', 'x-arina-admin-email': email },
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
        ...await adminHeaders(),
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
      headers: { 'Content-Type': 'application/json', ...await adminHeaders() },
      body: JSON.stringify({
        records: { arina_test_key: 'ok', arina_vault_secret: 'must-ignore' },
      }),
    }),
    env
  );
  assert.equal(putWs.status, 200);

  const getWs = await worker.fetch(new Request('https://example.workers.dev/api/workspace-state', { headers: await adminHeaders() }), env);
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

test('private routes reject anonymous and forged credentials; public catalogue remains accessible', async () => {
  const env = createMockEnv();
  for (const [path, method] of [
    ['/api/workspace-state','GET'], ['/api/workspace-state','PUT'], ['/api/workspace-state','DELETE'],
    ['/api/inquiries','GET'], ['/api/presentations/test','GET'], ['/api/presentations/test','PUT'],
    ['/api/presentations/test','DELETE'], ['/api/providers/status','GET'], ['/api/auth/session','GET']
  ]) {
    const response = await worker.fetch(new Request('https://example.workers.dev' + path, { method, headers: { 'x-arina-admin-email': email } }), env);
    assert.equal(response.status, 403, method + ' ' + path);
  }
  for (const overrides of [{ aud: ['other'] }, { email: 'other@example.com' }, { exp: 1 }, { iss: 'https://other.cloudflareaccess.com' }]) {
    const response = await worker.fetch(new Request('https://example.workers.dev/api/auth/session', { headers: { 'Cf-Access-Jwt-Assertion': await token(overrides) } }), env);
    assert.equal(response.status, 403);
  }
  const valid = await token();
  const forged = valid.slice(0, valid.lastIndexOf('.') + 1) + 'AAAA';
  assert.equal((await worker.fetch(new Request('https://example.workers.dev/api/auth/session', {headers: {'Cf-Access-Jwt-Assertion': forged}}), env)).status, 403);
  assert.equal((await worker.fetch(new Request('https://example.workers.dev/api/auth/session', {headers: await adminHeaders()}), env)).status, 200);
  assert.equal((await worker.fetch(new Request('https://example.workers.dev/api/workspace-state', {method:'DELETE', headers: {...await adminHeaders(), Origin:'https://other.example'}}), env)).status, 403);
  assert.equal((await worker.fetch(new Request('https://example.workers.dev/api/product-albums'), env)).status, 200);
});

test('reconciled Worker retains AI, provider and CAD routes and rejects anonymous AI calls', async () => {
  const env = createMockEnv();
  const headers = await adminHeaders();
  const status = await worker.fetch(new Request('https://example.workers.dev/api/providers/status', {headers}), env);
  assert.equal(status.status, 200);
  const providers = await status.json();
  assert.equal(typeof providers.budget.monthlyBudgetUsd, 'number');
  assert.equal(typeof providers.gemini.configured, 'boolean');
  for (const route of ['/api/gemini/design-brief','/api/gemini/parse-measurements','/api/ai/editorial-buyer-deck','/api/ai/generate-image','/api/ai/trend-research','/api/cad-universal/vision-spec']) {
    const anonymous = await worker.fetch(new Request('https://example.workers.dev'+route,{method:'POST'}),env);
    assert.equal(anonymous.status,403,route);
  }
});
test('presentation JSON round trip preserves browser contract', async () => {
  const env = createMockEnv();
  const headers = {...await adminHeaders(),'Content-Type':'application/json'};
  const url = 'https://example.workers.dev/api/presentations/test-deck';
  const body = {fileName:'deck.pdf',mimeType:'application/pdf',dataUrl:'data:application/pdf;base64,JVBERg=='};
  assert.equal((await worker.fetch(new Request(url,{method:'PUT',headers,body:JSON.stringify(body)}),env)).status,200);
  const response = await worker.fetch(new Request(url,{headers}),env);
  assert.equal(response.status,200);
  assert.equal((await response.json()).dataUrl,body.dataUrl);
  assert.equal((await worker.fetch(new Request(url,{method:'DELETE',headers}),env)).status,200);
  assert.equal((await worker.fetch(new Request(url,{headers}),env)).status,404);
});

test('login accepts a valid application cookie even when assertion header is stale', async () => {
  const env = createMockEnv();
  const good = await token();
  const wrong = await token({aud:['another-app']});
  const req = new Request('https://example.workers.dev/api/auth/login', {
    headers: {'Cf-Access-Jwt-Assertion':wrong, Cookie:'CF_Authorization='+wrong+'; CF_Authorization='+encodeURIComponent(good)}
  });
  const response = await worker.fetch(req,env);
  assert.equal(response.status,302);
  assert.equal(response.headers.get('location'),'/?portal=1');
  const session = await worker.fetch(new Request('https://example.workers.dev/api/auth/session',{headers:{Cookie:'CF_Authorization='+good}}),env);
  assert.equal(session.status,200);
  assert.equal((await session.json()).email,email);
});
test('login failure is actionable but never bypasses signature checks', async () => {
  const env = createMockEnv();
  const response = await worker.fetch(new Request('https://example.workers.dev/api/auth/login'),env);
  assert.equal(response.status,403);
  const body = await response.text();
  assert.match(body,/token_missing/);
  assert.match(body,/Secure sign-in could not be completed/);
  assert.equal((await worker.fetch(new Request('https://example.workers.dev/api/workspace-state'),env)).status,403);
});

test('homepage showcase is explicitly published, ordered and removable; only admin may write', async () => {
  const env = createMockEnv();
  const base = 'https://example.workers.dev/api/product-albums';
  const url = base + '/homepage-presentations';
  const initial = await (await worker.fetch(new Request(base), env)).json();
  assert.equal(initial.albums['homepage-presentations'], undefined);
  const slots = [
    {slotNumber:'03',title:'Third',imageUrl:'/assets/website/third.jpg'},
    {slotNumber:'01',title:'First',imageUrl:'/assets/website/first.jpg'}
  ];
  const body = JSON.stringify({slots});
  assert.equal((await worker.fetch(new Request(url,{method:'PUT',headers:{'Content-Type':'application/json'},body}),env)).status,403);
  const headers = {'Content-Type':'application/json',...await adminHeaders()};
  assert.equal((await worker.fetch(new Request(url,{method:'PUT',headers,body}),env)).status,200);
  const publicData = await (await worker.fetch(new Request(base),env)).json();
  const published = publicData.albums['homepage-presentations'].filter(slot=>slot.imageUrl);
  assert.deepEqual(published.map(slot=>slot.title),['First','Third']);
  assert.equal((await worker.fetch(new Request(url,{method:'PUT',headers,body:JSON.stringify({slots:[]})}),env)).status,200);
  const cleared = await (await worker.fetch(new Request(base),env)).json();
  assert.equal(cleared.albums['homepage-presentations'].filter(slot=>slot.imageUrl).length,0);
});

test('approved users have isolated workspaces, cannot publish or administer, and lose access when revoked', async () => {
  const env = createMockEnv();
  const member = 'member@example.com';
  const admin = await adminHeaders();
  const memberHeader = {'Cf-Access-Jwt-Assertion': await token({email:member})};
  const host = 'https://example.workers.dev';
  const req = (path,headers,method='GET',body) => worker.fetch(new Request(host+path,{method,headers:{...headers,'Content-Type':'application/json'},...(body===undefined?{}:{body:JSON.stringify(body)})}),env);
  assert.equal((await req('/api/auth/session',memberHeader)).status,403);
  assert.equal((await req('/api/access-members',admin,'POST',{email:member,active:true})).status,200);
  assert.equal((await (await req('/api/auth/session',memberHeader)).json()).role,'Merchandiser');
  assert.equal((await req('/api/workspace-state',admin,'PUT',{records:{arina_buyers_v2:'admin-data'}})).status,200);
  assert.equal((await req('/api/workspace-state',memberHeader,'PUT',{records:{arina_buyers_v2:'member-data',arina_vault_key:'secret',arina_company_v2:'forbidden'}})).status,200);
  assert.deepEqual((await (await req('/api/workspace-state',memberHeader)).json()).records,{arina_buyers_v2:'member-data'});
  assert.equal((await (await req('/api/workspace-state',admin)).json()).records.arina_buyers_v2,'admin-data');
  for (const [path,method] of [['/api/access-members','GET'],['/api/access-members','POST'],['/api/product-albums/homepage-presentations','PUT'],['/api/workspace-state','DELETE'],['/api/inquiries','GET'],['/api/providers/budget','POST'],['/api/marketing/draft','POST']]) {
    assert.equal((await req(path,memberHeader,method,method==='POST'||method==='PUT'?{}:undefined)).status,403,path);
  }
  const file={fileName:'private.pdf',mimeType:'application/pdf',dataUrl:'data:application/pdf;base64,YQ=='};
  assert.equal((await req('/api/presentations/shared-id',admin,'PUT',file)).status,200);
  assert.equal((await req('/api/presentations/shared-id',memberHeader)).status,404);
  assert.equal((await req('/api/presentations/shared-id',memberHeader,'PUT',{...file,fileName:'member.pdf'})).status,200);
  assert.equal((await (await req('/api/presentations/shared-id',admin)).json()).fileName,'private.pdf');
  assert.equal((await req('/api/access-members',admin,'POST',{email:member,active:false})).status,200);
  assert.equal((await req('/api/auth/session',memberHeader)).status,403);
});
test('second configured admin is recognized but cannot be modified as an ordinary member', async () => {
  const env=createMockEnv();
  env.ACCESS_ADMIN_EMAILS=email+',second@example.com';
  const headers={'Cf-Access-Jwt-Assertion':await token({email:'second@example.com'}),'Content-Type':'application/json'};
  const host='https://example.workers.dev';
  const session=await worker.fetch(new Request(host+'/api/auth/session',{headers}),env);
  assert.equal((await session.json()).role,'Administrator');
  const change=await worker.fetch(new Request(host+'/api/access-members',{method:'POST',headers,body:JSON.stringify({email:'second@example.com',active:false})}),env);
  assert.equal(change.status,400);
});
