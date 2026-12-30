import React from 'react';
import type { FabricGroupSpec, UniversalCadPipelineResult } from '../../services/cad/universalCadTypes';
import type { UniversalGarmentTemplate } from '../../services/cad/productTaxonomy';
import { resolveComponentFabric } from '../../services/cad/parametricBlockEngine';
import { partUsage, type PiecePlan } from '../../services/cad/piecePlan';

export function PieceEditor({template, fabrics, plan, change}:{
  template:UniversalGarmentTemplate; fabrics:FabricGroupSpec[]; plan:PiecePlan; change:(p:PiecePlan)=>void
}) {
  if(template.isFlatKnitYarnEngine) return <p>Fully fashioned panels use the sweater yarn calculation. Fabric markers apply to cut-and-sew templates.</p>;
  const field='rounded border border-slate-300 bg-white p-2 min-w-0 w-full';
  const options=fabrics.map((f,i)=><option key={f.id} value={f.id}>{i+1}. {f.role} · {f.fabrication} · {f.gsm} GSM</option>);
  return <section className="rounded-xl border bg-white p-5 space-y-3">
    <h3 className="font-bold text-base text-slate-900">Fabric by garment part</h3>
    <p>Add qualities below. Select a fabric for each part across all graded sizes, then regenerate CAD. Auto follows the template and may fall back to shell.</p>
    {template.components.map(c=><label className="grid grid-cols-2 items-center gap-2" key={c.codeSuffix}>
      <span>{c.name} × {c.cuttingQuantity}</span>
      <select className={field} value={plan.assignments[c.codeSuffix]||''} onChange={e=>change({...plan,assignments:{...plan.assignments,[c.codeSuffix]:e.target.value}})}>
        <option value="">Auto · {resolveComponentFabric(fabrics,c)?.fabrication}</option>{options}
      </select>
    </label>)}
    <p className="pt-2 text-slate-600">Extra rectangles use one cut size for every garment size. Include seam, hem and pleat allowances in cm before shrinkage compensation.</p>
    {plan.extras.map(p=>{
      const patch=(changes:Partial<typeof p>)=>change({...plan,extras:plan.extras.map(x=>x.id===p.id?{...x,...changes}:x)});
      return <div key={p.id} className="grid gap-2 md:grid-cols-6 items-end bg-slate-50 p-2">
        <label>Part<input className={field} value={p.name} onChange={e=>patch({name:e.target.value})}/></label>
        <label>Fabric<select className={field} value={p.fabricId} onChange={e=>patch({fabricId:e.target.value})}>{options}</select></label>
        {(['width','length','qty'] as const).map(k=><label key={k}>{k==='qty'?'Cuts / pc':k+' (cm)'}<input className={field} type="number" min={k==='qty'?1:0.01} step={k==='qty'?1:0.01} value={p[k]||''} onChange={e=>patch({[k]:Number(e.target.value)})}/></label>)}
        <button className="p-2 text-red-700" onClick={()=>change({...plan,extras:plan.extras.filter(x=>x.id!==p.id)})}>Remove</button>
      </div>
    })}
    <button className="rounded bg-teal-800 text-white px-4 py-2" disabled={!fabrics.length} onClick={()=>change({...plan,extras:[...plan.extras,{id:'EXT'+Date.now(),name:'Extra panel',fabricId:fabrics[0].id,width:0,length:0,qty:1}]})}>+ Add rectangular part</button>
  </section>;
}

export function PieceReport({result}:{result:UniversalCadPipelineResult}){
  const rows=partUsage(result);
  if(result.sweaterYarnSummary) return null;
  if(result.markersByFabric.some(m=>m.unplacedPieces.length||!m.overlapVerifiedZero||!m.quantityVerifiedExact))
    return <p role="alert">Incomplete marker. Check fabric width and placement before costing.</p>;
  if(!rows.length) return null;
  const headings=['Part','Cuts/pc','Quality','GSM','Cut m²/pc','Share %','Unit','Gross/pc','Gross/dz','Order','USD/pc'];
  const values=rows.map(r=>[r.name,r.qty,r.role+' · '+r.quality,r.gsm,r.area.toFixed(5),(100*r.share).toFixed(2),r.unit,r.pc.toFixed(5),r.dozen.toFixed(4),r.order.toFixed(3),r.cost.toFixed(4)]);
  function download(){
    const csv=[...(result.developmentEstimate?[['DEVELOPMENT ESTIMATE ONLY — NOT FOR BULK CUTTING OR BOOKING']]:[]),headings,...values].map(row=>row.map(v=>{
      const s=String(v);
      return '"'+(/^[\s]*[=+@-]/.test(s)?"'":'')+s.replaceAll('"','""')+'"';
    }).join(',')).join('\r\n');
    const a=document.createElement('a');
    a.href=URL.createObjectURL(new Blob(['\uFEFF',csv],{type:'text/csv;charset=utf-8'}));
    a.download=result.styleMeta.styleNumber+(result.developmentEstimate?'-DEVELOPMENT':'')+'-part-usage.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
  }
  return <section className="overflow-auto bg-white rounded-xl p-4 border text-xs space-y-3">
    <button onClick={download} className="float-right rounded bg-teal-800 px-3 py-2 text-white">Download parts CSV</button>
    <h3 className="font-bold text-base">{result.developmentEstimate?'Estimated consumption by garment part':'Consumption by garment part'}</h3>
    <p>Cut area uses the marker size ratio. Gross usage and cost allocate each quality’s marker losses by cut area. Purchased sets are listed separately in fabric totals. Values are rounded.</p>
    <table className="w-full text-right whitespace-nowrap"><thead className="bg-slate-900 text-white"><tr>{headings.map(h=><th key={h} className="p-2">{h}</th>)}</tr></thead>
    <tbody>{values.map((row,i)=><tr key={i} className="border-b">{row.map((v,j)=><td key={j} className="p-2">{v}</td>)}</tr>)}</tbody></table>
  </section>;
}
