import type {UniversalCadPipelineResult} from './universalCadTypes';
import {reportMainFabric} from './reportWastage';
import {totalFabricWastagePct} from '../wastagePolicy';
export const DEVELOPMENT_FOB_KEY='ags-development-fob-handoff-v1';
export interface DevelopmentFobHandoff {
  styleNumber:string; buyerName:string; description:string; fabric:string; orderQuantity:number;
  grossYardsPerPc:number; fabricCostPerPcUSD:number; /** Part of fabricCostPerPcUSD for fabrics other than the main one. */ otherFabricsCostPerPcUSD?:number; /** Wastage already included in grossYardsPerPc. */ wastagePct?:number; assumptions:string[];
}
/** This is intentionally a session-only handoff, not a verified production-consumption registry entry. */
export function developmentFobHandoff(result:UniversalCadPipelineResult):DevelopmentFobHandoff {
  if(!result.developmentEstimate||result.blockedReason||result.maturityStatus!=='Estimated'||
     !result.markersByFabric.some(m=>m.totalPiecesPlaced>0)||
     result.markersByFabric.some(m=>!m.overlapVerifiedZero||!m.quantityVerifiedExact||m.unplacedPieces.length)||
     !Number.isFinite(result.totals.grossYardsPerPc)||result.totals.grossYardsPerPc<=0||
     !Number.isFinite(result.totals.totalFabricCostPerPcUSD)||result.totals.totalFabricCostPerPcUSD<0) throw new Error('Generate a complete development marker before transferring an estimate.');
  const rates=[...new Set(result.fabrics.filter(f=>result.markersByFabric.some(m=>m.fabricGroupId===f.id&&m.totalPiecesPlaced>0)).map(totalFabricWastagePct))];
  const {main,othersCostPerPcUSD}=reportMainFabric(result);
  return {otherFabricsCostPerPcUSD:othersCostPerPcUSD,wastagePct:rates.length===1?rates[0]:undefined,styleNumber:result.styleMeta.styleNumber,buyerName:result.styleMeta.buyerName,description:result.styleMeta.productDescription,
    fabric:result.fabrics.filter(f=>result.markersByFabric.some(m=>m.fabricGroupId===f.id&&m.totalPiecesPlaced>0)).map(f=>f.fabrication).join(' + '),
    orderQuantity:result.styleMeta.orderQuantity,grossYardsPerPc:main?.grossYardsPerPc??result.totals.grossYardsPerPc,
    fabricCostPerPcUSD:result.totals.totalFabricCostPerPcUSD,assumptions:result.developmentEstimate.assumptions};
}
export function readDevelopmentFobHandoff():DevelopmentFobHandoff|null{
  try{
    const raw=sessionStorage.getItem(DEVELOPMENT_FOB_KEY);if(!raw)return null;
    sessionStorage.removeItem(DEVELOPMENT_FOB_KEY);
    const x=JSON.parse(raw) as DevelopmentFobHandoff;
    if(typeof x.styleNumber!=='string'||!Number.isFinite(x.grossYardsPerPc)||x.grossYardsPerPc<=0||!Number.isFinite(x.fabricCostPerPcUSD)||x.fabricCostPerPcUSD<0||!Array.isArray(x.assumptions))return null;
    return x;
  }catch{return null;}
}
