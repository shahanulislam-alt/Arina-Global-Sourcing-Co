import React, { useEffect, useState } from 'react';
import { calculateSmvCm, type CpmBasis, type CpmSource } from '../../services/smvCmCosting';
import {
  CM_DEPARTMENTS, PRODUCT_SMV_KEY, FACTORY_CPM_KEY, calculateDepartmentCm, calculateCommonDepartmentCm, expandCommonCpm, getCommonCpmSource,
  departmentSmvFromOperations, readCmProfiles, saveCmProfile, deleteCmProfile,
  validProductProfile, validFactoryProfile,
  type CmDepartment, type DepartmentValues, type DepartmentOperation, type ProductSmvProfile, type FactoryCpmProfile, type DepartmentCmResult,
} from '../../services/departmentCmCosting';

const names:DepartmentValues<string>={cutting:'Cutting',sewing:'Sewing',finishing:'Finishing'};
const starterSmv: [string,number,number,number][] = [["Basic T-shirt",1,6,1.5],["Polo shirt",2,13.2,3],["Crewneck sweatshirt",1.5,10,2],["Hoodie",2,15,3],["Jogger",1.8,12,2.2],["Ladies blouse",2,18,3],["Formal shirt",2,20,4],["Cargo pant",3,28,4],["Denim jeans",2.5,23,4.5],["Padded jacket",4,40,6],["Tailored blazer",5,55,8],["Boxer shorts",1,5,1]];
const blankSmv=():DepartmentValues<string>=>({cutting:'',sewing:'',finishing:''});
type RateDraft={basis:CpmBasis; cpm:string; efficiency:string; dailyCost:string; workers:string; netHours:string};
const blankRate=():RateDraft=>({basis:'standard',cpm:'',efficiency:'',dailyCost:'',workers:'',netHours:''});
const blankRates=():DepartmentValues<RateDraft>=>({cutting:blankRate(),sewing:blankRate(),finishing:blankRate()});
const numeric=(value:string)=>value.trim()?Number(value):NaN;
const toSource=(r:RateDraft):CpmSource=>r.basis==='standard'?{basis:'standard',cpm:numeric(r.cpm)}:
  r.basis==='available'?{basis:'available',cpm:numeric(r.cpm),efficiencyPct:numeric(r.efficiency)}:
  {basis:'daily',dailyCost:numeric(r.dailyCost),workers:numeric(r.workers),netHours:numeric(r.netHours),efficiencyPct:numeric(r.efficiency)};
const toDraft=(s:CpmSource):RateDraft=>s.basis==='standard'?{...blankRate(),basis:s.basis,cpm:String(s.cpm)}:
  s.basis==='available'?{...blankRate(),basis:s.basis,cpm:String(s.cpm),efficiency:String(s.efficiencyPct)}:
  {...blankRate(),basis:s.basis,dailyCost:String(s.dailyCost),workers:String(s.workers),netHours:String(s.netHours),efficiency:String(s.efficiencyPct)};
const amount=(n:number,digits=4)=>'$'+n.toLocaleString('en-US',{minimumFractionDigits:digits,maximumFractionDigits:digits});
const inputClass='block mt-1 w-full min-w-0 rounded-lg border border-slate-300 bg-white px-2.5 py-2 font-mono text-slate-900 focus:border-teal-600 focus:outline-none';
const buttonClass='rounded-md border border-teal-600 bg-white px-2.5 py-1.5 text-teal-800 text-xs font-semibold disabled:opacity-40';
const errorText=(error:unknown)=>error instanceof Error?error.message:'Profile could not be saved.';

export const SmvCmCosting: React.FC<{
  styleNumber:string;orderQty:number;current:number|null;
  onApply:(result:DepartmentCmResult)=>void;
}>=({styleNumber,orderQty,current,onApply})=>{
  const [products,setProducts]=useState<ProductSmvProfile[]>([]);
  const [factories,setFactories]=useState<FactoryCpmProfile[]>([]);
  const [productId,setProductId]=useState('');
  const [factoryId,setFactoryId]=useState('');
  const [productName,setProductName]=useState(styleNumber);
  const [factoryName,setFactoryName]=useState('');
  const [smvMode,setSmvMode]=useState<'totals'|'operations'>('totals');
  const [smvDraft,setSmvDraft]=useState(blankSmv);
  const [ops,setOps]=useState<DepartmentOperation[]>([]);
  const [rates,setRates]=useState(blankRates);
  const [cpmMode,setCpmMode]=useState<'common'|'department'>('common');
  const [commonRate,setCommonRate]=useState(()=>({...blankRate(),basis:'available' as const}));
  const [confirmed,setConfirmed]=useState(false);
  const [notice,setNotice]=useState('');
  const [error,setError]=useState('');

  const resetReview=()=>{setConfirmed(false);setNotice('');setError('')};
  const smv:DepartmentValues<number>=smvMode==='operations'?departmentSmvFromOperations(ops):{
    cutting:numeric(smvDraft.cutting),sewing:numeric(smvDraft.sewing),finishing:numeric(smvDraft.finishing)
  };
  const sources:DepartmentValues<CpmSource>={cutting:toSource(rates.cutting),sewing:toSource(rates.sewing),finishing:toSource(rates.finishing)};
  const commonSource=toSource(commonRate);
  const commonRates=expandCommonCpm(commonSource);
  const activeRates=cpmMode==='common'?commonRates:sources;
  const selectedProduct=products.find(p=>p.id===productId);
  const selectedFactory=factories.find(p=>p.id===factoryId);
  const productMatches=selectedProduct && selectedProduct.name===productName.trim() && CM_DEPARTMENTS.every(d=>selectedProduct.smv[d]===smv[d]);
  const savedCommon=selectedFactory?getCommonCpmSource(selectedFactory):undefined;
  const factoryMatches=selectedFactory && activeRates && selectedFactory.name===factoryName.trim() &&
    (cpmMode==='common'?JSON.stringify(savedCommon)===JSON.stringify(commonSource):!savedCommon) &&
    CM_DEPARTMENTS.every(d=>JSON.stringify(selectedFactory.rates[d])===JSON.stringify(activeRates[d]));
  const result=cpmMode==='common'
    ?calculateCommonDepartmentCm(smv,commonSource,orderQty,productName,factoryName.trim()||'Unsaved factory',productMatches?productId:undefined,factoryMatches?factoryId:undefined)
    :calculateDepartmentCm(smv,sources,orderQty,productName,factoryName,productMatches?productId:undefined,factoryMatches?factoryId:undefined);

  const refreshProfiles=()=>{
    try {
      setProducts(readCmProfiles(localStorage,PRODUCT_SMV_KEY,validProductProfile));
      setFactories(readCmProfiles(localStorage,FACTORY_CPM_KEY,validFactoryProfile));
    } catch(e){setError(errorText(e))}
  };
  useEffect(()=>{refreshProfiles();const onStorage=(e:StorageEvent)=>{if(!e.key||e.key===PRODUCT_SMV_KEY||e.key===FACTORY_CPM_KEY)refreshProfiles()};window.addEventListener('storage',onStorage);return()=>window.removeEventListener('storage',onStorage)},[]);

  const loadProduct=(id:string)=>{
    resetReview();setProductId(id);
    const p=products.find(item=>item.id===id);
    setProductName(p?.name??styleNumber);
    setSmvDraft(p?{cutting:String(p.smv.cutting),sewing:String(p.smv.sewing),finishing:String(p.smv.finishing)}:blankSmv());
    setOps(p?.operations?.map(r=>({...r}))??[]);
    setSmvMode(p?.operations?.length?'operations':'totals');
  };
  const loadFactory=(id:string)=>{
    resetReview();setFactoryId(id);
    const f=factories.find(item=>item.id===id);
    setFactoryName(f?.name??'');
    const common=f?getCommonCpmSource(f):undefined;
    setCpmMode(!f||common?'common':'department');
    setCommonRate(common?toDraft(common):{...blankRate(),basis:'available'});
    setRates(f?{cutting:toDraft(f.rates.cutting),sewing:toDraft(f.rates.sewing),finishing:toDraft(f.rates.finishing)}:blankRates());
  };
  const saveProduct=(update:boolean)=>{
    resetReview();
    try {
      const record:ProductSmvProfile={id:update&&productId?productId:crypto.randomUUID(),name:productName.trim(),smv:{...smv},updatedAt:new Date().toISOString(),
        ...(smvMode==='operations'?{operations:ops.map(r=>({...r}))}:{})};
      const next=saveCmProfile(localStorage,PRODUCT_SMV_KEY,validProductProfile,record);
      setProducts(next);setProductId(record.id);setNotice('Product SMV profile saved to workspace.');
    } catch(e){setError(errorText(e))}
  };
  const saveFactory=(update:boolean)=>{
    resetReview();
    try{
      if(!activeRates)throw new Error('Enter a valid common factory CPM.');
      const record:FactoryCpmProfile={id:update&&factoryId?factoryId:crypto.randomUUID(),name:factoryName.trim(),rates:activeRates,updatedAt:new Date().toISOString(),...(cpmMode==='common'?{commonCpmSource:commonSource}:{})};
      setFactories(saveCmProfile(localStorage,FACTORY_CPM_KEY,validFactoryProfile,record));setFactoryId(record.id);setNotice('Factory CPM profile saved to workspace.');
    }catch(e){setError(errorText(e))}
  };
  const removeProfile=(kind:'product'|'factory')=>{
    const id=kind==='product'?productId:factoryId;
    if(!id||!window.confirm('Delete this saved '+kind+' profile? Previously applied costing records remain unchanged.'))return;
    try{
      if(kind==='product'){setProducts(deleteCmProfile(localStorage,PRODUCT_SMV_KEY,validProductProfile,id));loadProduct('')}
      else {setFactories(deleteCmProfile(localStorage,FACTORY_CPM_KEY,validFactoryProfile,id));loadFactory('')}
      setNotice('Profile deleted.');
    }catch(e){setError(errorText(e))}
  };
  const field=(label:string,value:string,set:(v:string)=>void,placeholder='')=><label className="block text-xs font-medium text-slate-700">{label}<input aria-label={label} type="number" min="0" step="any" className={inputClass} value={value} placeholder={placeholder} onChange={e=>{resetReview();set(e.target.value)}}/></label>;
  const changeRate=(department:CmDepartment,key:keyof RateDraft,value:string)=>{resetReview();setRates(prev=>({...prev,[department]:{...prev[department],[key]:value}}))};
  const editOperation=(index:number,patch:Partial<DepartmentOperation>)=>{resetReview();setOps(prev=>prev.map((r,i)=>i===index?{...r,...patch}:r))};
  const canSaveProduct=!!productName.trim()&&CM_DEPARTMENTS.every(d=>Number.isFinite(smv[d])&&smv[d]>0);
  const canSaveFactory=!!factoryName.trim()&&!!activeRates&&CM_DEPARTMENTS.every(d=>!!calculateSmvCm(1,activeRates[d],1));
  const changeCommon=(key:keyof RateDraft,value:string)=>{resetReview();setCommonRate(prev=>({...prev,[key]:value}))};
  const changeMode=(mode:'common'|'department')=>{
    resetReview();
    if(mode==='department'&&commonRates)setRates({cutting:toDraft(commonRates.cutting),sewing:toDraft(commonRates.sewing),finishing:toDraft(commonRates.finishing)});
    if(mode==='common'){
      // Never silently average unequal rates; the user must enter a common rate.
      const common=getCommonCpmSource({id:'draft',name:'draft',updatedAt:'',rates:sources});
      setCommonRate(common?toDraft(common):blankRate());
    }
    setCpmMode(mode);
  };

  return <section className="rounded-xl border border-teal-200 bg-teal-50/40 p-4 space-y-4 text-slate-800" aria-label="Department CM costing">
    <div><h3 className="text-base font-bold text-teal-900">SMV &amp; Factory CPM — Complete CM Costing</h3>
      <p className="mt-1 text-xs text-slate-600">Style: {styleNumber||'Select a style'} · CM = cutting + sewing + finishing. Use approved department minutes and non-overlapping factory costs.</p>
    </div>
    <div className="rounded-lg border border-teal-200 bg-white p-3 space-y-3">
      <h4 className="font-semibold text-teal-900 text-sm">Product SMV master</h4><label className="block text-xs">Select standard product<select aria-label="Select standard product" className={inputClass} value="" onChange={e=>{const p=starterSmv.find(row=>row[0]===e.target.value);if(!p)return;resetReview();setProductId('');setProductName(p[0]);setSmvMode('totals');setOps([]);setSmvDraft({cutting:String(p[1]),sewing:String(p[2]),finishing:String(p[3])});}}><option value="">Choose product to load SMV</option>{starterSmv.map(p=><option key={p[0]} value={p[0]}>{p[0]} — {(p[1]+p[2]+p[3]).toFixed(2)} min</option>)}</select></label><details className="text-xs"><summary>View indicative product SMV chart</summary><table className="w-full text-left"><thead><tr><th>Product</th><th>Cut</th><th>Sew</th><th>Finish</th><th>Total</th></tr></thead><tbody>{starterSmv.map(p=><tr key={p[0]}><td>{p[0]}</td><td>{p[1]}</td><td>{p[2]}</td><td>{p[3]}</td><td>{(p[1]+p[2]+p[3]).toFixed(2)}</td></tr>)}</tbody></table></details><p className="text-xs text-slate-600">Indicative starting values only. Edit and save an approved product profile before quoting.</p>
      <label className="block text-xs">Saved product profile<select aria-label="Saved product SMV profile" className={inputClass} value={productId} onChange={e=>loadProduct(e.target.value)}><option value="">New product / style</option>{products.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
      <label className="block text-xs">Product / style profile name<input aria-label="Product SMV profile name" className={inputClass} value={productName} onChange={e=>{resetReview();setProductName(e.target.value)}} placeholder="e.g. Polo style P-101"/></label>
      <label className="block text-xs">SMV input method<select aria-label="SMV input method" className={inputClass} value={smvMode} onChange={e=>{
        resetReview();const mode=e.target.value as 'totals'|'operations';
        if(mode==='totals'&&smvMode==='operations') setSmvDraft({cutting:Number.isFinite(smv.cutting)?String(smv.cutting):'',sewing:Number.isFinite(smv.sewing)?String(smv.sewing):'',finishing:Number.isFinite(smv.finishing)?String(smv.finishing):''});
        if(mode==='operations'&&!ops.length)setOps(CM_DEPARTMENTS.map(d=>({department:d,name:names[d]+' operations',minutes:smvDraft[d]})));
        setSmvMode(mode)
      }}><option value="totals">Enter approved department totals</option><option value="operations">Build operation-wise bulletin</option></select></label>
      {smvMode==='totals'?<div className="grid grid-cols-1 sm:grid-cols-3 gap-2">{CM_DEPARTMENTS.map(d=><div key={d}>{field(names[d]+' SMV (min/pc)',smvDraft[d],v=>setSmvDraft(prev=>({...prev,[d]:v})))}</div>)}</div>:
        <div className="space-y-2">
          {ops.map((op,i)=><div key={i} className="grid grid-cols-1 sm:grid-cols-[100px_1fr_84px_auto] gap-2 items-center">
            <select aria-label={'Department '+(i+1)} className={inputClass} value={op.department} onChange={e=>editOperation(i,{department:e.target.value as CmDepartment})}>{CM_DEPARTMENTS.map(d=><option key={d} value={d}>{names[d]}</option>)}</select>
            <input aria-label={'Operation '+(i+1)} className={inputClass} value={op.name} placeholder="Operation name" onChange={e=>editOperation(i,{name:e.target.value})}/>
            <input aria-label={'Operation SMV '+(i+1)} type="number" min="0" step="any" className={inputClass} value={op.minutes} onChange={e=>editOperation(i,{minutes:e.target.value})}/>
            <button type="button" className="text-xs text-red-700" onClick={()=>{resetReview();setOps(prev=>prev.filter((_,j)=>j!==i))}}>Remove</button>
          </div>)}
          <button type="button" className={buttonClass} onClick={()=>{resetReview();setOps(prev=>[...prev,{department:'sewing',name:'',minutes:''}])}}>+ Add operation</button>
          <div className="grid grid-cols-3 gap-2 text-xs">{CM_DEPARTMENTS.map(d=><div key={d}>{names[d]}: <strong>{Number.isFinite(smv[d])?smv[d].toFixed(3):'—'}</strong> min</div>)}</div>
        </div>}
      <div className="flex flex-wrap gap-2">
        <button type="button" className={buttonClass} disabled={!canSaveProduct} onClick={()=>saveProduct(false)}>Save new product SMV</button>
        {productId&&<><button type="button" className={buttonClass} disabled={!canSaveProduct} onClick={()=>saveProduct(true)}>Update selected product</button><button type="button" className="text-red-700 text-xs" onClick={()=>removeProfile('product')}>Delete selected product</button></>}
      </div>
      <p className="text-xs text-slate-500">Enter standard labour minutes per finished piece for each department, including all repetitions. Saved profiles are reusable; do not use another style’s SMV without review.</p>
    </div>
    <div className="rounded-lg border border-teal-200 bg-white p-3 space-y-3">
      <h4 className="font-semibold text-teal-900 text-sm">Factory CPM master</h4>
      <label className="block text-xs">Saved factory profile<select aria-label="Saved factory CPM profile" className={inputClass} value={factoryId} onChange={e=>loadFactory(e.target.value)}><option value="">New factory</option>{factories.map(f=><option key={f.id} value={f.id}>{f.name}</option>)}</select></label>
      <label className="block text-xs">Factory name<input aria-label="Factory CPM profile name" className={inputClass} value={factoryName} onChange={e=>{resetReview();setFactoryName(e.target.value)}} placeholder="Enter factory name"/></label>
      <label className="block text-xs font-medium">Factory CPM method<select aria-label="Factory CPM method" className={inputClass} value={cpmMode} onChange={e=>changeMode(e.target.value as 'common'|'department')}><option value="common">Common factory CPM (all departments)</option><option value="department">Advanced: separate department CPM</option></select></label>
      {cpmMode==='common'?<div className="border border-teal-200 bg-teal-50 rounded-md p-3 space-y-2">
        <div className="flex justify-between items-center gap-2"><strong className="text-sm text-teal-900">Common factory CPM</strong><span className="text-xs text-teal-800 font-mono">{commonRates?amount((commonRates.cutting as {cpm:number}).cpm,6)+'/standard min':'—'}</span></div>
        <select aria-label="Common CPM basis" value={commonRate.basis} className={inputClass} onChange={e=>changeCommon('basis',e.target.value)}>
          <option value="standard">USD per standard minute (efficiency included)</option>
          <option value="available">USD per available minute (efficiency excluded)</option>
          <option value="daily">Calculate from combined factory daily cost</option>
        </select>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {commonRate.basis!=='daily'?field('Common CPM (USD/min)',commonRate.cpm,v=>changeCommon('cpm',v)):
            <>{field('Combined daily CM cost (USD)',commonRate.dailyCost,v=>changeCommon('dailyCost',v))}{field('Combined direct workers',commonRate.workers,v=>changeCommon('workers',v))}{field('Net hours/day',commonRate.netHours,v=>changeCommon('netHours',v))}</>}
          {commonRate.basis!=='standard'&&field('Factory efficiency (%)',commonRate.efficiency,v=>changeCommon('efficiency',v))}
        </div>
        <p className="text-xs text-teal-800">One effective CPM × (cutting SMV + sewing SMV + finishing SMV). Enter the combined factory cost and labour minutes once, not separately for each department.</p>
      </div>:<>{CM_DEPARTMENTS.map(d=><div key={d} className="border border-slate-200 rounded-md p-3 space-y-2">
        <div className="flex justify-between items-center gap-2"><strong className="text-xs">{names[d]} CPM</strong><span className="text-xs text-teal-800 font-mono">{(()=>{const r=calculateSmvCm(1,sources[d],1);return r?amount(r.effectiveCpm,6)+'/standard min':'—'})()}</span></div>
        <select aria-label={names[d]+' CPM basis'} value={rates[d].basis} onChange={e=>changeRate(d,'basis',e.target.value)} className={inputClass}>
          <option value="standard">USD per standard minute (efficiency included)</option>
          <option value="available">USD per available minute (efficiency excluded)</option>
          <option value="daily">Calculate from department daily cost</option>
        </select>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {rates[d].basis!=='daily'?field(names[d]+' CPM (USD/min)',rates[d].cpm,v=>changeRate(d,'cpm',v)):
            <>{field(names[d]+' daily cost (USD)',rates[d].dailyCost,v=>changeRate(d,'dailyCost',v))}{field(names[d]+' direct workers',rates[d].workers,v=>changeRate(d,'workers',v))}{field(names[d]+' net hours/day',rates[d].netHours,v=>changeRate(d,'netHours',v))}</>}
          {rates[d].basis!=='standard'&&field(names[d]+' efficiency (%)',rates[d].efficiency,v=>changeRate(d,'efficiency',v))}
        </div>
      </div>)}
      </>}
      <div className="flex flex-wrap gap-2">
        <button type="button" className={buttonClass} disabled={!canSaveFactory} onClick={()=>saveFactory(false)}>Save new factory CPM</button>
        {factoryId&&<><button type="button" className={buttonClass} disabled={!canSaveFactory} onClick={()=>saveFactory(true)}>Update selected factory</button><button type="button" className="text-red-700 text-xs" onClick={()=>removeProfile('factory')}>Delete selected factory</button></>}
      </div>
      <p className="text-xs text-slate-500">Standard-minute CPM already includes efficiency. Otherwise divide available-minute CPM by efficiency. For daily cost, include only the relevant combined or department costs. Allocate shared overhead once; do not repeat it in Other Cost.</p>
    </div>
    {notice&&<p role="status" className="rounded bg-emerald-100 p-2 text-xs text-emerald-900">{notice}</p>}
    {error&&<p role="alert" className="rounded bg-red-50 p-2 text-xs text-red-800">{error}</p>}
    {result?<div className="rounded-xl border border-teal-300 bg-white p-3 space-y-3" aria-live="polite">
      <h4 className="font-bold text-teal-900 text-sm">Department CM breakdown</h4>
      <div className="overflow-x-auto"><table className="w-full text-xs text-left"><thead className="bg-slate-50 text-slate-700"><tr><th className="p-2">Department</th><th className="p-2 text-right">SMV</th><th className="p-2 text-right">Effective CPM</th><th className="p-2 text-right">CM / pc</th></tr></thead><tbody>
      {CM_DEPARTMENTS.map(d=>{const r=result.departmentBreakdown.departments[d];return <tr className="border-b border-slate-100 font-mono" key={d}><td className="p-2 font-sans">{names[d]}</td><td className="p-2 text-right">{r.smv.toFixed(3)}</td><td className="p-2 text-right">{amount(r.effectiveCpm,6)}</td><td className="p-2 text-right">{amount(r.cmPerPiece)}</td></tr>})}
      </tbody><tfoot><tr className="font-bold text-teal-900"><td className="p-2">Total CM</td><td className="p-2 text-right">{result.smv.toFixed(3)}</td><td className="p-2 text-right text-xs">{cpmMode==='common'?'Common: ':'Weighted: '}{amount(result.effectiveCpm,6)}</td><td className="p-2 text-right" data-testid="department-total-cm">{amount(result.cmPerPiece)}</td></tr></tfoot></table></div>
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
        <div className="rounded bg-teal-50 p-2"><div className="text-xs text-slate-500">CM / piece</div><strong className="text-lg text-teal-900">{amount(result.cmPerPiece)}</strong></div>
        <div className="rounded bg-slate-50 p-2"><div className="text-xs text-slate-500">CM / dozen</div><strong>{amount(result.cmPerDozen,3)}</strong></div>
        <div className="rounded bg-slate-50 p-2"><div className="text-xs text-slate-500">Order CM ({orderQty.toLocaleString()} pcs)</div><strong>{amount(result.orderCm,2)}</strong></div>
      </div>
      <p className="text-xs text-slate-600">Current FOB CM: {current===null?'Review required':amount(current)}. Applying replaces the existing CM line. Fabric, trims, washing, print, commercial and other non-overlapping costs remain separate.</p>
      <label className="flex gap-2 items-start text-xs"><input type="checkbox" checked={confirmed} onChange={e=>setConfirmed(e.target.checked)}/> I reviewed the product SMV, factory CPM and excluded duplicate costs.</label>
      <button type="button" className="w-full rounded-lg bg-teal-700 px-4 py-2 text-sm text-white font-semibold disabled:opacity-40" disabled={!confirmed||!styleNumber.trim()} onClick={()=>{onApply(result);setNotice('Complete department CM applied to current FOB costing.')}}>Apply total CM to FOB costing</button>
    </div>:<p role="status" className="text-xs text-slate-600">Select or enter product and factory names, positive SMV for all three departments and a valid common or departmental CPM, and a positive whole-piece order quantity.</p>}
  </section>;
};
