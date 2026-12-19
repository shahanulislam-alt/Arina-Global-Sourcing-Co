import type {UniversalCadPipelineResult, FabricGroupSpec} from './universalCadTypes';
import type {UniversalGarmentTemplate, ComponentRecipeItem} from './productTaxonomy';

export interface ExtraPanel {
  id:string; name:string; fabricId:string; width:number; length:number; qty:number;
}
export interface PiecePlan {
  assignments:Record<string,string>;
  extras:ExtraPanel[];
}
export function applyPiecePlan(base:UniversalGarmentTemplate, fabrics:FabricGroupSpec[], plan?:PiecePlan) {
  if (!plan || base.isFlatKnitYarnEngine) return base;
  const find = (id:string) => {
    const f=fabrics.find(f=>f.id===id);
    if (!f) throw new Error('A part has a missing fabric. Reassign it on the Fabrics tab.');
    return f;
  };
  const components:ComponentRecipeItem[]=base.components.map(c=>{
    const id=plan.assignments[c.codeSuffix];
    return id ? {...c, assignedFabricId:find(id).id} : c;
  });
  const used=new Set(components.map(c=>c.codeSuffix));
  for (const p of plan.extras) {
    if (!p.name.trim() || !/^EXT[0-9]+$/.test(p.id) || used.has(p.id) ||
      ![p.width,p.length].every(n=>Number.isFinite(n)&&n>0&&n<=2000) ||
      !Number.isInteger(p.qty)||p.qty<1||p.qty>100) throw new Error('Check added panel names, cut dimensions and quantities (1–100).');
    used.add(p.id);
    const f=find(p.fabricId);
    if(f.priceUnit==='set') throw new Error('Choose roll fabric for added panels.');
    components.push({name:p.name.trim(),codeSuffix:p.id,assignedFabricId:f.id,blockType:'Custom',
      rectangle:{widthMm:p.width*10,lengthMm:p.length*10},fabricRole:f.role,cuttingQuantity:p.qty,
      mirroredRule:'Single',seamAllowanceMm:0,hemAllowanceMm:0,notes:'Fixed cut size including allowances, before fabric compensation.'});
  }
  return {...base, components, productionValidated:base.productionValidated && !plan.extras.length && !Object.values(plan.assignments).some(Boolean)};
}

// Each fabric has its own nested marker. Allocate its gross usage by ratio-weighted physical cut area.
export function partUsage(result:UniversalCadPipelineResult) {
  return result.consumptionByFabric.flatMap(c=>{
    const fabric=result.fabrics.find(f=>f.id===c.fabricGroupId);
    if(!fabric || fabric.priceUnit==='set') return [];
    const marker=result.markersByFabric.find(m=>m.fabricGroupId===fabric.id);
    if(!marker?.quantityVerifiedExact || !marker.overlapVerifiedZero || !marker.completeGarmentsInMarker) return [];
    const parts=new Map<string,{name:string;qty:number;area:number}>();
    for(const [size,pieces] of Object.entries(result.gradedPatternsBySize)){
      const ratio=result.sizeRatios[size]||0;
      if(ratio<=0) continue;
      pieces.forEach((p,index)=>{
        if(p.fabricGroupId!==fabric.id) return;
        const key=String(index);
        const row=parts.get(key)??{name:p.name,qty:p.cuttingQuantity,area:0};
        row.area+=p.cuttingAreaSqM*p.cuttingQuantity*ratio/marker.completeGarmentsInMarker;
        parts.set(key,row);
      });
    }
    const total=Array.from(parts.values()).reduce((sum,p)=>sum+p.area,0);
    if(!(total>0)) return [];
    return Array.from(parts.values()).map(p=>{
      const share=p.area/total;
      const unit=fabric.priceUnit;
      const gross=unit==='kg'?c.grossKgPerPc:unit==='yard'?c.grossYardsPerPc:c.grossMetresPerPc;
      const dozen=unit==='kg'?c.grossKgPerDzn:unit==='yard'?c.grossYardsPerDzn:c.grossMetresPerDzn;
      const order=unit==='kg'?c.totalOrderGrossKg:unit==='yard'?c.totalOrderGrossYards:c.totalOrderGrossMetres;
      return {...p,quality:fabric.fabrication,role:fabric.role,gsm:fabric.gsm,unit,share,
        pc:gross*share,dozen:dozen*share,order:order*share,cost:c.fabricCostPerPcUSD*share};
    });
  });
}
