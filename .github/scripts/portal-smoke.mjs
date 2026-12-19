import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import path from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
const require = createRequire(path.join(process.env.PLAYWRIGHT_ROOT, 'package.json'));
const { chromium } = require('playwright');
const origin = 'http://127.0.0.1:4173';
for (let n = 0; n < 40; n++) {
  try { if ((await fetch(origin)).ok) break; } catch {}
  if (n === 39) throw new Error('Preview server did not start');
  await delay(500);
}
const browser = await chromium.launch({ headless: true });
const errors = [];
let authenticated = false;
try {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  // All API calls are intercepted. No production network, secrets, or company data are used.
  await context.route('**/api/**', async route => {
    const url = new URL(route.request().url());
    const p = url.pathname, method = route.request().method();
    const send = (json, status = 200) => route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(json) });
    if (p === '/api/health') return send({ ok: true, runtime: 'cloudflare-workers' });
    if (p === '/api/product-albums' && method === 'GET') return send({ albums: {}, updatedAt: '' });
    if (p === '/api/auth/session') return authenticated ? send({ email:'admin@example.test', role:'Administrator' }) : send({ error:'Unauthorized' },403);
    if (!authenticated) return send({ error:'Unauthorized' },403);
    if (p === '/api/workspace-state') return send(method==='GET' ? {records:{},updatedAt:''} : {ok:true,updatedAt:new Date().toISOString(),keyCount:0});
    if (p === '/api/providers/status') return send({activeProvider:'none',gemini:{configured:false,connected:false,model:'test'},openai:{configured:false,connected:false,model:'test'},cloudflare:{configured:false},gamma:{configured:false},pollinations:{available:false},budget:{monthlyBudgetUsd:5,monthlySpentUsd:0,textCallsThisMonth:0,imagesGeneratedThisMonth:0}});
    if (p === '/api/gemini/status') return send({connected:false,model:'test'});
    if (p === '/api/cad/status' || p === '/api/cad-universal/status') return send({connected:true,mode:'browser-deterministic-cad-engine',pythonBackendReachable:false,features:{parametricBlocks:true,polygonMarkerNesting:true,aamaDxfExport:true,multiFabricConsumption:true}});
    if (p === '/api/inquiries') return send({inquiries:[]});
    return send({error:'Provider unavailable in isolated browser test'},503);
  });
  const page = await context.newPage();
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(origin, { waitUntil:'domcontentloaded' });
  await page.getByText(/Arina Global Sourcing Co\./i).first().waitFor({timeout:15000});
  assert.match(await page.title(), /Arina Global Sourcing/);
  console.log('PASS public website renders');
  await page.goto(origin+'/?portal=1');
  await page.getByRole('link',{name:'Sign in securely'}).waitFor({timeout:15000});
  assert.equal(await page.locator('aside').count(),0);
  console.log('PASS anonymous portal is gated');
  authenticated = true;
  await page.goto(origin+'/?portal=1');
  await page.locator('aside').waitFor({timeout:20000});
  const main = page.locator('main');
  await main.waitFor();
  assert.ok((await main.innerText()).trim().length>20);
  console.log('PASS authenticated dashboard with mock identity');
  const labels = [
    'Buyer management','Style Library (Style Picture, Style detail, Measurement & FOB Price)',
    'Fabrics Library (Composition, Fabrics width, Price & Supplier)','Yarn Library (Composition, Yarn Count, Price & Supplier)',
    'Buyer Proposal & Presentation Generator','Presentation Library (PDF & PPT)','Universal AI CAD Studio',
    'Consumption (Knit/Woven/Sweater dept)','Costing (Knit/Woven/Sweater)','FOB Price offering',
    'Order entry (Size wise & Color qty)','Pattern Grading','Production Consumption','Bulk fabric requirement',
    'Production Plan & T&A','Documents Repository','Inspection Report','Shipping Documents','Product Album Manager','Key Input'
  ];
  const visited=[];
  for(const label of labels) {
    const prior = await main.innerText();
    const button = page.locator('aside button').filter({has:page.getByText(label,{exact:true})}).first();
    await button.click({timeout:10000});
    await page.waitForFunction(previous => {
      const m = document.querySelector('main');
      return m && m.innerText.trim().length>20 && m.innerText !== previous;
    },prior,{timeout:15000});
    assert.ok((await main.innerText()).trim().length>20, label+' did not render');
    if(label==='Universal AI CAD Studio'){
      await main.getByRole('button',{name:/3\. Fabrics & Ratios/}).click();
      const editor=main.locator('section').filter({has:page.getByText('Fabric by garment part',{exact:true})}).last();
      const first=editor.locator('select').first();
      await first.selectOption({index:1});
      const assigned=await first.inputValue();
      assert.ok(assigned);
      await editor.getByText('+ Add rectangular part',{exact:true}).click();
      await editor.locator('input[type=text], input:not([type])').first().fill('Contrast patch');
      await editor.getByText('Remove',{exact:true}).click();
      await main.getByRole('button',{name:/2\. Measurement Chart/}).click();
      await main.getByRole('button',{name:/3\. Fabrics & Ratios/}).click();
      assert.equal(await first.inputValue(),assigned);
      console.log('PASS per-part fabric selection and extra panel controls');
    }
    visited.push(label);
    console.log('PASS module mounts: '+label);
  }
  assert.equal(visited.length,labels.length);
  assert.deepEqual(errors,[], 'Uncaught browser errors: '+errors.join('; '));
  console.log('PASS '+visited.length+' sidebar modules; no uncaught JavaScript errors');
  await context.close();
  const mobile = await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
  await mobile.route('**/api/**',route=>route.fulfill({status:403,contentType:'application/json',body:'{"error":"test only"}'}));
  const m = await mobile.newPage();
  await m.goto(origin);
  await m.getByText(/Arina Global Sourcing Co\./i).filter({visible:true}).first().waitFor({timeout:15000});
  const width = await m.evaluate(()=>({width:innerWidth,scroll:document.documentElement.scrollWidth}));
  assert.ok(width.scroll<=width.width+2,'Public mobile horizontal overflow: '+JSON.stringify(width));
  console.log('PASS mobile public layout');
  await mobile.close();
} finally {
  await browser.close();
}
