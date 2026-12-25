import React, { useState } from 'react';
import { calculateSmvCm, totalOperationSmv, type CpmSource, type CpmBasis, type SmvCmResult, type SmvOperation } from '../../services/smvCmCosting';

const templates: Record<string, [string, number][]> = {
  'T-shirt': [['Shoulder join',0.6],['Neck rib attach',1.2],['Sleeve attach',1.4],['Side seam',1.4],['Sleeve hem',1],['Bottom hem',1],['Labels and finishing',1.4]],
  'Polo': [['Shoulder join',0.65],['Placket preparation',1.5],['Placket attach',1.2],['Collar attach',1.25],['Shoulder tape',0.8],['Sleeve preparation',0.8],['Sleeve attach',1.1],['Side seam',1],['Bottom hem',0.85],['Label',0.4],['Buttonhole',0.6],['Button attach',0.5],['Topstitch',1.1],['Thread trim',0.75],['Inspection',0.7]],
  'Sweatshirt': [['Shoulder join',1],['Neck rib',1.5],['Sleeves',2],['Side seams',2],['Cuffs',2],['Waist rib',1.5],['Finishing',2]],
  'Hoodie': [['Shoulder join',1],['Sleeve join',2],['Side seams',2],['Hood preparation and attach',5],['Pocket attach',3],['Cuffs and hem rib',3],['Labels and finishing',2]],
  'Custom': []
};

const ranges: Record<string, [number,number]> = {
  'T-shirt':[5,8], 'Polo':[9,16], 'Sweatshirt':[10,18], 'Hoodie':[15,25],
  'Woven shirt':[18,28], 'Jeans':[18,30], 'Cargo pants':[25,40], 'Blouse':[15,30],
  'Dress':[20,45], 'Blazer':[45,80], 'Puffer jacket':[35,65], 'Winter jacket':[40,90],
  'Boxers':[5,10], 'Leggings':[6,12], 'Briefs':[3,7], 'Bra':[12,25], 'Sweater':[15,40]
};
const inputClass = 'block mt-1 w-full min-w-0 rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-slate-900 focus:border-teal-600 focus:outline-none';
const numeric = (value: string) => value.trim() ? Number(value) : NaN;
const usd = (value: number, digits=4) => '$' + value.toLocaleString('en-US',{minimumFractionDigits:digits,maximumFractionDigits:digits});

export const SmvCmCosting: React.FC<{
  styleNumber: string;
  orderQty: number;
  current: number | null;
  onApply: (result: SmvCmResult) => void;
}> = ({styleNumber, orderQty, current, onApply}) => {
  const [product,setProduct]=useState('Custom');
  const [smvMode,setSmvMode]=useState<'direct'|'operations'>('direct');
  const [minutes,setMinutes]=useState('');
  const [ops,setOps]=useState<SmvOperation[]>([]);
  const [basis,setBasis]=useState<CpmBasis>('standard');
  const [standardCpm,setStandardCpm]=useState('');
  const [availableCpm,setAvailableCpm]=useState('');
  const [workers,setWorkers]=useState('');
  const [hours,setHours]=useState('');
  const [eff,setEff]=useState('');
  const [daily,setDaily]=useState('');
  const [extra,setExtra]=useState('0');
  const [confirmed,setConfirmed]=useState(false);

  const changeProduct=(next:string)=>{
    setProduct(next);
    setConfirmed(false);
    const range=ranges[next];
    setMinutes(range?String((range[0]+range[1])/2):'');
    setOps((templates[next] ?? []).map(([name,time])=>({name,minutes:String(time)})));
  };
  const smv=smvMode==='operations'?totalOperationSmv(ops):numeric(minutes);
  const source:CpmSource=basis==='standard'?{basis,cpm:numeric(standardCpm)}:
    basis==='available'?{basis,cpm:numeric(availableCpm),efficiencyPct:numeric(eff)}:
    {basis,dailyCost:numeric(daily),workers:numeric(workers),netHours:numeric(hours),efficiencyPct:numeric(eff)};
  const result=calculateSmvCm(smv,source,orderQty,numeric(extra));
  const field=(label:string,value:string,set:(v:string)=>void,placeholder='')=>
    <label className="block text-xs font-medium text-slate-700">{label}
      <input type="number" min="0" step="any" className={inputClass} value={value} placeholder={placeholder} onChange={e=>{set(e.target.value);setConfirmed(false)}}/>
    </label>;
  return <section className="rounded-xl border border-teal-200 bg-teal-50/40 p-4 space-y-4 text-slate-800" aria-label="SMV & CPM costing">
    <div>
      <h3 className="text-sm font-bold text-teal-900">SMV × CPM → CM Costing</h3>
      <p className="mt-1 text-xs text-slate-600">Style: {styleNumber || 'Select a style'} · All costs in USD per piece. Use confirmed factory IE minutes and CPM.</p>
    </div>
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
      <label className="text-xs font-medium">Product category
        <select className={inputClass} value={product} onChange={e=>changeProduct(e.target.value)}>
          <option value="Custom">Custom / enter actual SMV</option>
          {Object.entries(ranges).map(([p,r])=><option key={p} value={p}>{p} ({r.join('–')} min indicative)</option>)}
        </select>
      </label>
      <label className="text-xs font-medium">SMV input method
        <select className={inputClass} value={smvMode} onChange={e=>{setConfirmed(false);setSmvMode(e.target.value as 'direct'|'operations')}}>
          <option value="direct">Enter total garment SMV</option>
          <option value="operations">Operation-wise SMV bulletin</option>
        </select>
      </label>
    </div>
    {product!=='Custom' && <p className="text-xs text-amber-800">Product ranges and templates are illustrative starting estimates only. Replace with verified IE time-study values.</p>}
    {smvMode==='direct'?field('Total SMV (standard minutes / garment)',minutes,setMinutes,'e.g. 13.2'):
      <div className="space-y-2">
        <div className="flex justify-between text-xs font-semibold"><span>Operation (all repeats per piece)</span><span>Standard min / pc</span></div>
        {ops.map((row,i)=><div key={i} className="flex items-center gap-2">
          <input aria-label={'Operation '+(i+1)} value={row.name} className={inputClass+' flex-1'} onChange={e=>{setConfirmed(false);setOps(prev=>prev.map((r,j)=>i===j?{...r,name:e.target.value}:r))}}/>
          <input aria-label={'Standard minutes '+(i+1)} type="number" step="any" min="0" value={row.minutes} className="w-24 min-w-0 rounded border border-slate-300 p-2 font-mono" onChange={e=>{setConfirmed(false);setOps(prev=>prev.map((r,j)=>i===j?{...r,minutes:e.target.value}:r))}}/>
          <button type="button" className="text-xs text-red-700" onClick={()=>{setConfirmed(false);setOps(prev=>prev.filter((_,j)=>i!==j))}}>Remove</button>
        </div>)}
        <button type="button" className="text-xs font-semibold text-teal-700" onClick={()=>{setConfirmed(false);setOps(prev=>[...prev,{name:'',minutes:''}])}}>+ Add operation</button>
        <p className="text-xs font-semibold">Total garment SMV: {Number.isFinite(smv)?smv.toFixed(3)+' min':'Complete all operations'}</p>
      </div>}
    <div className="border-t border-teal-200 pt-3 space-y-3">
      <label className="block text-xs font-medium">CPM (Cost Per Minute) method
        <select aria-label="CPM (Cost Per Minute) method" className={inputClass} value={basis} onChange={e=>{setBasis(e.target.value as CpmBasis);setConfirmed(false)}}>
          <option value="standard">Factory CPM — per standard minute (efficiency included)</option>
          <option value="available">Factory CPM — per available minute (adjust efficiency)</option>
          <option value="daily">Calculate CPM from daily sewing line cost</option>
        </select>
      </label>
      {basis==='standard' && <>
        {field('Factory CPM (USD / standard minute)',standardCpm,setStandardCpm,'e.g. 0.045')}
        <p className="text-xs text-slate-600">CM = SMV × CPM. Do not divide by efficiency again.</p>
      </>}
      {basis==='available' && <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">{field('CPM (USD / available minute)',availableCpm,setAvailableCpm,'e.g. 0.030')}{field('Line efficiency (%)',eff,setEff,'e.g. 65')}</div>}
      {basis==='daily' && <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {field('Daily sewing line cost (USD)',daily,setDaily,'e.g. 500')}
        {field('Direct line workers',workers,setWorkers,'e.g. 40')}
        {field('Net working hours/day',hours,setHours,'e.g. 8')}
        {field('Line efficiency (%)',eff,setEff,'e.g. 65')}
      </div>}
      {basis!=='standard' && <p className="text-xs text-slate-600">{basis==='daily'?'Available CPM = daily line cost ÷ available worker minutes. ':''}Effective CPM = available CPM ÷ (efficiency % / 100).</p>}
      <details className="border border-slate-200 bg-white rounded-lg p-3 text-xs">
        <summary className="cursor-pointer font-medium">Optional separately costed cutting / finishing labour{numeric(extra)>0?' · '+usd(numeric(extra))+'/pc':''}</summary>
        <div className="mt-2 space-y-2">{field('Additional direct CM (USD / piece)',extra,setExtra)}
          <p>Keep zero for pure SMV × CPM. Add only costs outside your CPM and other FOB lines; do not double-count overheads, QC, trims or packing material.</p>
        </div>
      </details>
    </div>
    {result?<div className="rounded-lg border border-teal-200 bg-white p-3 space-y-3" aria-live="polite">
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        <div><p className="text-xs text-slate-500">Total SMV</p><strong className="font-mono">{result.smv.toFixed(3)} min</strong></div>
        <div><p className="text-xs text-slate-500">Effective CPM (USD)</p><strong className="font-mono">{usd(result.effectiveCpm,6)}</strong></div>
        <div><p className="text-xs text-slate-500">SMV × CPM</p><strong className="font-mono">{usd(result.baseCmPerPiece)}</strong></div>
        <div><p className="text-xs text-slate-500">Final CM / pc</p><strong className="font-mono text-lg text-teal-800">{usd(result.cmPerPiece)}</strong></div>
        <div><p className="text-xs text-slate-500">CM / dozen</p><strong className="font-mono">{usd(result.cmPerDozen,3)}</strong></div>
        <div><p className="text-xs text-slate-500">Order CM ({orderQty.toLocaleString()} pcs)</p><strong className="font-mono">{usd(result.orderCm,2)}</strong></div>
        {result.dailyCapacity!==undefined && <div><p className="text-xs text-slate-500">Planned pieces/day</p><strong className="font-mono">{Math.floor(result.dailyCapacity).toLocaleString()}</strong></div>}
        {result.productionDays!==undefined && <div><p className="text-xs text-slate-500">Estimated sewing days</p><strong className="font-mono">{result.productionDays.toFixed(2)}</strong></div>}
      </div>
      <p className="text-xs text-slate-600">Current CM included in FOB: {current===null?'Not using the itemized CM / review required':usd(current)}. The preview replaces, not adds to, the CM line when applied.</p>
      <label className="flex items-start gap-2 text-xs"><input type="checkbox" checked={confirmed} onChange={e=>setConfirmed(e.target.checked)}/> I reviewed the style SMV, CPM basis and excluded duplicate costs.</label>
      <button type="button" disabled={!confirmed||!styleNumber.trim()} className="w-full rounded-lg bg-teal-700 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50" onClick={()=>onApply(result)}>Apply CM to FOB costing</button>
    </div>:<p className="text-xs text-slate-600" role="status">Enter positive SMV, CPM (or daily cost and valid line parameters), and a positive whole-piece order quantity to calculate CM.</p>}
  </section>;
};
