import React, { useState } from 'react';

const templates: Record<string, [string, number][]> = {
  'T-shirt': [['Shoulder join',0.6],['Neck rib attach',1.2],['Sleeve attach',1.4],['Side seam',1.4],['Sleeve hem',1],['Bottom hem',1],['Labels and finishing',1.4]],
  'Polo': [['Shoulder join',0.65],['Placket preparation',1.5],['Placket attach',1.2],['Collar attach',1.25],['Shoulder tape',0.8],['Sleeve preparation',0.8],['Sleeve attach',1.1],['Side seam',1],['Bottom hem',0.85],['Label',0.4],['Buttonhole',0.6],['Button attach',0.5],['Topstitch',1.1],['Thread trim',0.75],['Inspection',0.7]],
  'Sweatshirt': [['Shoulder join',1],['Neck rib',1.5],['Sleeves',2],['Side seams',2],['Cuffs',2],['Waist rib',1.5],['Finishing',2]],
  'Custom': [['Operation 1',0]]
};
export const SmvCmCosting: React.FC<{orderQty:number; onApply:(cost:number)=>void}> = ({orderQty,onApply}) => {
  const [product,setProduct]=useState('Polo');
  const [ops,setOps]=useState<[string,number][]>(templates.Polo.map(x=>[...x] as [string,number]));
  const [workers,setWorkers]=useState(40);
  const [hours,setHours]=useState(8);
  const [eff,setEff]=useState(65);
  const [daily,setDaily]=useState(500);
  const [extra,setExtra]=useState(0);
  const smv=ops.reduce((s,x)=>s+x[1],0);
  const valid=ops.length>0 && ops.every(x=>x[0].trim() && Number.isFinite(x[1]) && x[1]>=0) && [workers,hours,eff,daily,extra,orderQty].every(Number.isFinite) && smv>0 && Number.isInteger(workers) && workers>0 && hours>0 && hours<=24 && eff>0 && eff<=100 && daily>0 && extra>=0 && orderQty>0;
  const minutes=workers*hours*60;
  const capacity=valid?minutes*eff/100/smv:0;
  const cm=valid?daily/capacity+extra:0;
  const field=(label:string,value:number,set:(n:number)=>void)=><label className="text-xs text-slate-600">{label}<input type="number" min="0" step="any" className="block w-full border rounded p-2" value={Number.isFinite(value)?value:''} onChange={e=>set(e.target.valueAsNumber)}/></label>;
  return <section className="rounded-xl border border-teal-200 bg-white p-4 space-y-3">
    <h2 className="font-bold text-teal-800">SMV &amp; CM Costing</h2>
    <p className="text-xs text-slate-600">Indicative operation templates only. Replace minutes with approved IE standards. Daily line cost must include only costs not already entered elsewhere in FOB.</p>
    <label className="text-sm">Product <select className="border rounded p-2" value={product} onChange={e=>{setProduct(e.target.value);setOps(templates[e.target.value].map(x=>[...x] as [string,number]));}}>{Object.keys(templates).map(p=><option key={p}>{p}</option>)}</select></label>
    {ops.map(([name,time],i)=><div key={i} className="flex gap-2"><input aria-label={'Operation '+(i+1)} className="border rounded p-2 flex-1 min-w-0" value={name} onChange={e=>setOps(old=>old.map((x,j)=>j===i?[e.target.value,x[1]]:x))}/><input aria-label={'Standard minutes '+(i+1)} type="number" min="0" step="0.01" className="border rounded p-2 w-24" value={Number.isFinite(time)?time:''} onChange={e=>setOps(old=>old.map((x,j)=>j===i?[x[0],e.target.valueAsNumber]:x))}/><button type="button" onClick={()=>setOps(old=>old.filter((_,j)=>j!==i))}>Remove</button></div>)}
    <button type="button" className="text-teal-700" onClick={()=>setOps(old=>[...old,['New operation',0]])}>+ Add operation</button>
    <div className="grid grid-cols-2 md:grid-cols-3 gap-3">{field('Line workers',workers,setWorkers)}{field('Net hours/day',hours,setHours)}{field('Efficiency %',eff,setEff)}{field('Daily line cost (USD)',daily,setDaily)}{field('Additional CM / pc (USD)',extra,setExtra)}</div>
    <div className="grid grid-cols-2 md:grid-cols-4 gap-2 text-sm"><div>SMV: {Number.isFinite(smv)?smv.toFixed(2):'—'} min</div><div>Capacity/day: {valid?Math.floor(capacity):'—'}</div><div>CM/pc: {valid?'$'+cm.toFixed(4):'—'}</div><div>Order CM: {valid?'$'+(cm*orderQty).toFixed(2):'—'}</div></div>
    <p className="text-xs">CM = daily line cost ÷ (workers × net hours × 60 × efficiency ÷ SMV) + additional CM. Efficiency is a fraction.</p>
    {!valid && <p className="text-red-700 text-xs">Enter valid positive line parameters and operation minutes.</p>}
    <button type="button" disabled={!valid} className="bg-teal-700 text-white rounded px-4 py-2 disabled:opacity-50" onClick={()=>onApply(cm)}>Apply CM to FOB sewing cost</button>
  </section>;
};
