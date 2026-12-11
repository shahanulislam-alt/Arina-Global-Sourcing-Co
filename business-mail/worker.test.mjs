import test from 'node:test';
import assert from 'node:assert/strict';
import {handle,identity} from './worker.mjs';
const issuer='https://mail-test.cloudflareaccess.com',aud='mail-test-audience',host='mail.example.test';
const env={ACCESS_TEAM_DOMAIN:issuer,ACCESS_AUD:aud,MAIL_HOST:host};
const pair=await crypto.subtle.generateKey({name:'RSASSA-PKCS1-v1_5',modulusLength:2048,publicExponent:new Uint8Array([1,0,1]),hash:'SHA-256'},true,['sign','verify']);
const jwk={...await crypto.subtle.exportKey('jwk',pair.publicKey),kid:'test'};
const originalFetch=globalThis.fetch;
test.before(()=>{globalThis.fetch=async url=>{assert.equal(url,issuer+'/cdn-cgi/access/certs');return Response.json({keys:[jwk]})}});
test.after(()=>globalThis.fetch=originalFetch);
async function token(overrides={}){const enc=x=>Buffer.from(JSON.stringify(x)).toString('base64url');const p=enc({alg:'RS256',kid:'test'})+'.'+enc({iss:issuer,aud:[aud],email:'owner@example.test',exp:Math.floor(Date.now()/1000)+300,...overrides});return p+'.'+Buffer.from(await crypto.subtle.sign('RSASSA-PKCS1-v1_5',pair.privateKey,new TextEncoder().encode(p))).toString('base64url')}
const req=(path,headers={},other={})=>new Request('https://'+host+path,{headers,...other});
test('anonymous users and wrong hosts cannot access a mailbox',async()=>{assert.equal((await handle(req('/api/me'),env)).status,403);assert.equal((await handle(new Request('https://wrong.example.test/'),env)).status,403)});
test('accepts signed Access identity and rejects wrong audience, expiry and forged signature',async()=>{const good=await token();assert.equal(await identity(req('/',{Cookie:'CF_Authorization='+good}),env),'owner@example.test');assert.equal(await identity(req('/',{'Cf-Access-Jwt-Assertion':await token({aud:['wrong']})}),env),null);assert.equal(await identity(req('/',{'Cf-Access-Jwt-Assertion':await token({exp:1})}),env),null);assert.equal(await identity(req('/',{'Cf-Access-Jwt-Assertion':good.slice(0,good.lastIndexOf('.')+1)+'AAAA'}),env),null)});
test('drafts are scoped to authenticated mailbox and cross-origin writes blocked',async()=>{let calls=[];const db={prepare(sql){return {bind(...args){calls.push({sql,args});return {first:async()=>sql.includes('FROM mailboxes')?{address:'owner@company.test',display_name:'Owner'}:null,all:async()=>({results:[]}),run:async()=>({meta:{changes:1}})}}}}};const e={...env,DB:db};const auth={'Cf-Access-Jwt-Assertion':await token(),'Content-Type':'application/json',Origin:'https://'+host};assert.equal((await handle(req('/api/me',auth),e)).status,200);assert.equal((await handle(req('/api/drafts',{...auth,Origin:'https://other.test'},{method:'POST',body:'{}'}),e)).status,403);const r=await handle(req('/api/drafts',auth,{method:'POST',body:JSON.stringify({recipient:'buyer@example.test',subject:'Test draft',body:'Private test'})}),e);assert.equal(r.status,201);const insert=calls.find(x=>x.sql.startsWith('INSERT INTO messages'));assert.equal(insert.args[1],'owner@company.test');assert.equal(insert.args[3],'owner@company.test');await handle(req('/api/messages?folder=drafts',auth),e);assert.ok(calls.some(x=>x.sql.includes('WHERE mailbox=? AND folder=?')&&x.args[0]==='owner@company.test'));assert.equal((await handle(req('/api/send',auth,{method:'POST',body:'{}'}),e)).status,404)});

test('native Access context requires the correct application audience and a verified identity',async()=>{
 const native={access:{aud,getIdentity:async()=>({email:'Owner@Example.Test'})}};
 assert.equal(await identity(req('/'),env,native),'owner@example.test');
 assert.equal(await identity(req('/'),env,{access:{aud:'wrong',getIdentity:async()=>({email:'owner@example.test'})}}),null);
 assert.equal(await identity(req('/'),env,{access:{aud,getIdentity:async()=>({})}}),null);
 assert.equal(await identity(req('/',{'Cf-Access-Authenticated-User-Email':'owner@example.test'}),env),null);
 const db={prepare(sql){return {bind(login){assert.equal(login,'owner@example.test');return {first:async()=>({address:'owner@company.test',display_name:'Owner'})}}}}};
 assert.equal((await handle(req('/api/me'),{...env,DB:db},native)).status,200);
});
