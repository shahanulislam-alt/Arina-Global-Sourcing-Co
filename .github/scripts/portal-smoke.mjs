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
    if(label==='Costing (Knit/Woven/Sweater)'){
      const panel=main.getByRole('region',{name:'Department CM costing'});
      await panel.getByLabel('Product SMV profile name',{exact:true}).fill('Polo test');
      const departments=['Cutting','Sewing','Finishing'];
      for (const [i,dept] of departments.entries()) await panel.getByLabel(dept+' SMV (min/pc)',{exact:true}).fill(['2','13.2','3'][i]);
      await panel.getByRole('button',{name:'Save new product SMV',exact:true}).click();
      const productSelect=panel.getByLabel('Saved product SMV profile',{exact:true});
      const productId=await productSelect.inputValue();
      assert.ok(productId);
      await productSelect.selectOption('');
      await productSelect.selectOption(productId);
      assert.equal(await panel.getByLabel('Sewing SMV (min/pc)',{exact:true}).inputValue(),'13.2');
      await panel.getByLabel('Factory CPM profile name',{exact:true}).fill('Factory test');
      const mode=panel.getByLabel('Factory CPM method',{exact:true});
      assert.equal(await mode.inputValue(),'common');
      assert.equal(await panel.getByLabel('Sewing CPM (USD/min)',{exact:true}).count(),0);
      await panel.getByLabel('Common CPM (USD/min)',{exact:true}).fill('0.04');
      await panel.getByRole('button',{name:'Save new factory CPM',exact:true}).click();
      const factorySelect=panel.getByLabel('Saved factory CPM profile',{exact:true});
      const factoryId=await factorySelect.inputValue();
      assert.ok(factoryId);
      await factorySelect.selectOption('');
      await factorySelect.selectOption(factoryId);
      assert.equal(await mode.inputValue(),'common');
      assert.equal(await panel.getByLabel('Common CPM (USD/min)',{exact:true}).inputValue(),'0.04');
      assert.equal((await panel.getByTestId('department-total-cm').textContent()).trim(),'$0.7280');
      const apply=panel.getByRole('button',{name:'Apply total CM to FOB costing',exact:true});
      assert.equal(await apply.isDisabled(),true);
      await panel.getByLabel(/I reviewed the product SMV/).check();
      await apply.click();
      const cm=main.getByLabel('CM cost USD per piece',{exact:true});
      assert.ok(Math.abs(Number(await cm.inputValue())-0.728)<1e-9);
      await panel.getByLabel('Common CPM basis',{exact:true}).selectOption('available');
      await panel.getByLabel('Common CPM (USD/min)',{exact:true}).fill('0.04');
      await panel.getByLabel('Factory efficiency (%)',{exact:true}).fill('80');
      assert.equal((await panel.getByTestId('department-total-cm').textContent()).trim(),'$0.9100');
      await panel.getByLabel(/I reviewed the product SMV/).check();
      await apply.click();
      assert.ok(Math.abs(Number(await cm.inputValue())-0.91)<1e-9);
      await mode.selectOption('department');
      assert.ok(Math.abs(Number(await panel.getByLabel('Sewing CPM (USD/min)',{exact:true}).inputValue())-0.05)<1e-9);
      for (const [i,dept] of departments.entries()) await panel.getByLabel(dept+' CPM (USD/min)',{exact:true}).fill(['0.025','0.045','0.03'][i]);
      assert.equal((await panel.getByTestId('department-total-cm').textContent()).trim(),'$0.7340');
      await panel.getByLabel(/I reviewed the product SMV/).check();
      await apply.click();
      assert.ok(Math.abs(Number(await cm.inputValue())-0.734)<1e-9);
      await mode.selectOption('common');
      assert.equal(await panel.getByLabel('Common CPM (USD/min)',{exact:true}).inputValue(),'');
      assert.equal(await apply.count(),0);
      console.log('PASS common factory CPM default, profile reuse, efficiency and optional department rates');
    }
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
      await main.getByRole('button',{name:/2\. Measurement Chart/}).click();
      const upload=main.locator('input[type=file][accept*="xlsx"]').first();
      const csv="CG–01    /    MEN’S STRAIGHT CARGO     •     OLIVE COTTON TWILL     /     SAMPLE SPEC 01,,,,,,,,,\nFinished garment in cm after wash   •   Lay flat, fasten and smooth without stretching. Check both sides. W labels are nominal inches.,,,,,,,,,\nW32 is the base. Grade is the change per two waist sizes (2 inches). Apply ± tolerance to each listed measure. Confirm fit and shrinkage before bulk cutting.,,,,,,,,,\nID,Point of measure,± cm,Grade,W28,W30,W32,W34,W36,W38\nP01,Half waist,0.7,2.5,36.5,39,41.5,44,46.5,49\nP02,Half hip,1,2.5,48,50.5,53,55.5,58,60.5\nP03,Front rise,0.5,0.7,26.6,27.3,28,28.7,29.4,30.1\nP04,Back rise,0.7,1,37,38,39,40,41,42\nP05,Half thigh,0.7,1.25,30.5,31.75,33,34.25,35.5,36.75\nP06,Half knee,0.5,0.6,21.8,22.4,23,23.6,24.2,24.8\nP07,Half opening,0.5,0.5,19,19.5,20,20.5,21,21.5\nP08,Inseam,1,0,81,81,81,81,81,81\nP09,Outseam,1,0.7,105.6,106.3,107,107.7,108.4,109.1\nP10,Waistband height,0.2,0,4,4,4,4,4,4\nP11,Loop width,0.1,0,1.2,1.2,1.2,1.2,1.2,1.2\nP12,Loop clearance,0.2,0,4.5,4.5,4.5,4.5,4.5,4.5\nP13,Fly length,0.5,0.5,15,15.5,16,16.5,17,17.5\nP14,Fly width,0.2,0,3.5,3.5,3.5,3.5,3.5,3.5\nP15,Front opening,0.5,0.3,16.4,16.7,17,17.3,17.6,17.9\nP16,Front pocket inset,0.3,0.2,5.6,5.8,6,6.2,6.4,6.6\nP17,Front bag depth,0.5,0.5,26,26.5,27,27.5,28,28.5\nP18,Cargo flap position,0.5,0.5,30,30.5,31,31.5,32,32.5\nP19,Cargo width,0.3,0.5,18,18.5,19,19.5,20,20.5\nP20,Cargo height,0.3,0.5,19,19.5,20,20.5,21,21.5\nP21,Cargo pleat intake,0.3,0,6,6,6,6,6,6\nP22,Cargo flap width,0.3,0.5,18.6,19.1,19.6,20.1,20.6,21.1\nP23,Cargo flap depth,0.2,0,6,6,6,6,6,6\nP24,Cargo mouth drop,0.2,0,1,1,1,1,1,1\nP25,Back flap drop,0.3,0.2,4.6,4.8,5,5.2,5.4,5.6\nP26,Back pocket offset,0.3,0.3,3.4,3.7,4,4.3,4.6,4.9\nP27,Back pocket width,0.3,0.4,14.7,15.1,15.5,15.9,16.3,16.7\nP28,Back pocket depth,0.3,0.4,15.2,15.6,16,16.4,16.8,17.2\nP29,Back flap width,0.3,0.4,15.2,15.6,16,16.4,16.8,17.2\nP30,Back flap depth,0.2,0,5,5,5,5,5,5\nP31,Back mouth drop,0.2,0,1,1,1,1,1,1\nP32,Hem turn-up,0.2,0,3,3,3,3,3,3";
      await upload.setInputFiles({name:'Cargo.csv',mimeType:'text/csv',buffer:Buffer.from(csv)});
      await main.getByText('W32 ★',{exact:true}).waitFor({timeout:5000});
      assert.equal(await main.locator('tbody tr').count(),32);
      assert.equal(await main.getByText(/Missing Critical Measurements/i).count(),0);
      await upload.setInputFiles({name:'empty.csv',mimeType:'text/csv',buffer:Buffer.from('bad header')});
      await main.getByText(/No usable measurements found/).waitFor({timeout:5000});
      assert.equal(await main.locator('tbody tr').count(),32);
      const blocks=main.getByLabel('Garment Block Template',{exact:true});
      assert.equal(await blocks.inputValue(),'cargo_pant');
      assert.ok(await blocks.locator('option').count()>=70);
      page.once('dialog',dialog=>dialog.accept());
      await blocks.selectOption('rash');
      assert.equal(await blocks.inputValue(),'rash');
      await blocks.selectOption('cargo_pant');
      await main.getByText('W32 ★',{exact:true}).waitFor({timeout:5000});
      assert.equal(await main.locator('tbody tr').count(),32);
      console.log('PASS garment library, cargo auto-selection, W32 and empty import protection');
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
