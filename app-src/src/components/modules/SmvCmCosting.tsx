import React,{useState} from 'react';
import {calculateCommonDepartmentCm,type DepartmentCmResult} from '../../services/departmentCmCosting';
const starterSmv: [string,number,number,number][] = [["Basic T-shirt",1,6,1.5],["Polo shirt",2,13.2,3],["Crewneck sweatshirt",1.5,10,2],["Hoodie",2,15,3],["Jogger",1.8,12,2.2],["Ladies blouse",2,18,3],["Formal shirt",2,20,4],["Cargo pant",3,28,4],["Denim jeans",2.5,23,4.5],["Padded jacket",4,40,6],["Tailored blazer",5,55,8],["Boxer shorts",1,5,1],["Long-sleeve polo",2.2,15,3.3],["Woven-collar polo",2.5,17,3.5],["Long-sleeve woven-collar polo",2.7,19,3.8],["Rugby shirt",2.5,18,3.5],["Long-sleeve T-shirt",1.3,8,1.7],["Tank top",1,5,1.5],["V-neck T-shirt",1,7,1.5],["Zip hoodie",2.5,20,3.5],["Knit dress",2,17,3],["Leggings",1.5,8,1.5],["Knit shorts",1.5,9,2],["Sports bra",1.5,14,2],["Briefs",1,6,1],["Bra",2,24,4],["Camisole",1,7,1.5],["Pyjama set",3,23,4],["Woven shorts",2,15,3],["Chino trousers",2.5,23,4],["Formal trousers",3,28,5],["Woven skirt",2,15,3],["Woven dress",3,30,5],["Denim jacket",3.5,38,5.5],["Bomber jacket",3,32,5],["Softshell jacket",3,35,5],["Rain jacket",3,40,6],["Trench coat",5,60,9],["Waistcoat",3,25,4],["Kids T-shirt",1,5,1.5],["Kids romper",1.5,12,2.5],["Baby bodysuit",1,9,2],["Swim shorts",1.5,12,2.5],["Swimsuit",2,17,3]];
const money=(n:number)=>'$'+n.toFixed(4);
export const SmvCmCosting:React.FC<{styleNumber:string;orderQty:number;current:number|null;onQuantityChange:(n:number)=>void;onApply:(r:DepartmentCmResult)=>void}>=({styleNumber,orderQty,current,onQuantityChange,onApply})=>{
 const [product,setProduct]=useState('');
 const [cpm,setCpm]=useState('');
 const [eff,setEff]=useState('');
 const p=starterSmv.find(r=>r[0]===product);
 const result=p?calculateCommonDepartmentCm({cutting:p[1],sewing:p[2],finishing:p[3]},{basis:'available',cpm:Number(cpm),efficiencyPct:Number(eff)},orderQty,p[0],'Common factory CPM'):null;
 const cls='block w-full rounded border border-slate-300 bg-white p-2 mt-1';
 return <section aria-label="Quick CM costing" className="rounded-xl border border-teal-200 bg-teal-50 p-4 space-y-3">
 <h3 className="font-bold text-teal-900">Product SMV &amp; CM Costing</h3>
 <label className="block">Select product<select className={cls} value={product} onChange={e=>setProduct(e.target.value)}><option value="">Choose product</option>{starterSmv.map(r=><option key={r[0]} value={r[0]}>{r[0]} — {(r[1]+r[2]+r[3]).toFixed(2)} SMV</option>)}</select></label>
 <div className="bg-white rounded p-3">Product SMV (automatic): <strong>{p?(p[1]+p[2]+p[3]).toFixed(2)+' min':'—'}</strong></div>
 <label className="block">Factory CPM (USD/min)<input className={cls} type="number" min="0" step="any" value={cpm} onChange={e=>setCpm(e.target.value)}/></label>
 <label className="block">Efficiency (%)<input className={cls} type="number" min="1" max="100" step="any" value={eff} onChange={e=>setEff(e.target.value)}/></label>
 <label className="block">Order quantity (pcs)<input className={cls} type="number" min="1" step="1" value={orderQty||''} onChange={e=>onQuantityChange(Number(e.target.value))}/></label>
 <p className="text-xs text-slate-600">Indicative total product SMV includes all manufacturing operations. Verify against approved IE standards before quoting. CPM must exclude efficiency; do not adjust an already efficiency-adjusted CPM again.</p>
 {result?<div className="bg-white rounded p-3 space-y-2"><div>CM per piece: <strong data-testid="department-total-cm">{money(result.cmPerPiece)}</strong></div><div>CM per dozen: {money(result.cmPerDozen)}</div><div>Total order CM: ${result.orderCm.toFixed(2)}</div><button type="button" disabled={!styleNumber.trim()} className="w-full rounded bg-teal-700 text-white p-2 disabled:opacity-50" onClick={()=>onApply(result)}>Apply CM to FOB costing</button></div>:<p>Choose a product and enter valid CPM, efficiency and quantity.</p>}
 <details><summary>Product SMV chart</summary><table className="w-full text-left"><thead><tr><th>Product</th><th>Total SMV</th></tr></thead><tbody>{starterSmv.map(r=><tr key={r[0]}><td>{r[0]}</td><td>{(r[1]+r[2]+r[3]).toFixed(2)}</td></tr>)}</tbody></table></details>
 </section>;
};