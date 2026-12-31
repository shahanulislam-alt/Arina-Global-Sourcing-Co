import React from 'react';
import type {SmvInputs} from '../../services/costingInputs';
import {PRODUCT_SMV_CATALOGUE,calculateProductCm,type ProductCmResult} from '../../services/productSmvCatalogue';
const money=(n:number)=>'$'+n.toFixed(4);
export const SmvCmCosting:React.FC<{inputs:SmvInputs;onInputs:(next:SmvInputs)=>void;styleNumber:string;orderQty:number;current:number|null;onQuantityChange:(n:number)=>void;onApply:(r:ProductCmResult)=>void}>=({inputs,onInputs,styleNumber,orderQty,current,onQuantityChange,onApply})=>{
 const {product,cpm,eff}=inputs;
 const p=PRODUCT_SMV_CATALOGUE.find(r=>r.id===product);
 const result=p?calculateProductCm(p,Number(cpm),Number(eff),orderQty):null;
 const cls='block w-full rounded border border-slate-300 bg-white p-2 mt-1';
 return <section aria-label="Quick CM costing" className="rounded-xl border border-teal-200 bg-teal-50 p-4 space-y-3">
 <h3 className="font-bold text-teal-900">Product SMV &amp; CM Costing</h3>
 <label className="block">Select product<select aria-label="Select product" className={cls} value={product} onChange={e=>onInputs({...inputs,product:e.target.value})}><option value="">Choose product</option>{[...new Set(PRODUCT_SMV_CATALOGUE.map(r=>r.family))].map(family=><optgroup key={family} label={family}>{PRODUCT_SMV_CATALOGUE.filter(r=>r.family===family).map(r=><option key={r.id} value={r.id}>{r.name} — {r.smv===null?'SMV not set':r.smv.toFixed(2)+' SMV'}</option>)}</optgroup>)}</select></label>
 <div className="bg-white rounded p-3">Product SMV (automatic): <strong>{p?.smv!=null?p.smv.toFixed(2)+' min':'—'}</strong></div>
 <label className="block">Factory CPM (USD/min)<input className={cls} type="number" min="0" step="any" value={cpm} onChange={e=>onInputs({...inputs,cpm:e.target.value})}/></label>
 <label className="block">Efficiency (%)<input className={cls} type="number" min="1" max="100" step="any" value={eff} onChange={e=>onInputs({...inputs,eff:e.target.value})}/></label>
 <label className="block">Order quantity (pcs)<input className={cls} type="number" min="1" step="1" value={orderQty||''} onChange={e=>onQuantityChange(Number(e.target.value))}/></label>
 <p className="text-xs text-slate-600">Indicative total product SMV covers garment making, including cutting, sewing/linking and finishing. For flat knit, confirm knitting machine costs separately if they are not included in factory CPM. Verify against approved IE standards before quoting. CPM must exclude efficiency; do not adjust an already efficiency-adjusted CPM again.</p>
 {result?<div className="bg-white rounded p-3 space-y-2"><div>CM per piece: <strong data-testid="department-total-cm">{money(result.cmPerPiece)}</strong></div><div>CM per dozen: {money(result.cmPerDozen)}</div><div>Total order CM: ${result.orderCm.toFixed(2)}</div><button type="button" disabled={!styleNumber.trim()} className="w-full rounded bg-teal-700 text-white p-2 disabled:opacity-50" onClick={()=>onApply(result)}>Apply CM to FOB costing</button>{!styleNumber.trim()&&<p className="text-xs text-amber-900">Enter the style number at the top of the costing first.</p>}</div>:<p>{p?.smv===null?'SMV not set for this template; obtain an IE benchmark before quoting.':'Choose a product and enter valid CPM, efficiency and quantity.'}</p>}
 <details><summary>Product SMV chart ({PRODUCT_SMV_CATALOGUE.length} products)</summary><table className="w-full text-left"><thead><tr><th>Family</th><th>Product</th><th>Total SMV</th></tr></thead><tbody>{PRODUCT_SMV_CATALOGUE.map(r=><tr key={r.id}><td>{r.family}</td><td>{r.name}</td><td>{r.smv?.toFixed(2)??'Not set'}</td></tr>)}</tbody></table></details>
 </section>;
};