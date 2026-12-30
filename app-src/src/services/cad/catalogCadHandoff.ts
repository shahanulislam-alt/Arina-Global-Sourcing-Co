import type { GarmentStyle } from '../../types';
import type { FabricGroupSpec, GarmentVisionImageInput, MeasurementExtractionResult } from './universalCadTypes';

const CHART_KEY = 'arina_cad_customer_charts_v1';

export function catalogTemplateId(style: GarmentStyle): string {
  const names = (style.styleName+' '+(style.styleDescription||'')).toLowerCase();
  switch(style.category) {
    case 'Trouser': return /\bcargo\b/.test(names) ? 'cargo_pant' : 'trouser_chino';
    case 'Jeans': case 'Denim': return 'denim_5pocket';
    case 'Polo Shirt': return 'polo_pique';
    case 'Woven Shirt': case 'Woven': return 'woven_shirt';
    case 'Hoodie': return 'hoodie_pullover';
    case 'Sweatshirt': return 'sweatshirt_crew';
    case 'Jacket': case 'Outerwear': return 'outerwear_parka';
    case 'Dress': return 'dress_aline';
    case 'Skirt': return 'skirt';
    case 'Blazer': return 'tailoring_blazer';
    case 'Activewear': return 'activewear_legging';
    default: return 'tshirt_basic';
  }
}

export function catalogFabricDefaults(style: GarmentStyle, defaults: FabricGroupSpec[]): FabricGroupSpec[] {
  const result=structuredClone(defaults);
  const shell = result.find(f=>f.role==='Shell');
  if (shell) {
    if (style.fabricType?.trim()) shell.fabrication=style.fabricType;
    if (style.fabricComposition?.trim()) shell.composition=style.fabricComposition;
    const gsm=Number(style.fabricGSM || style.gsm);
    if (Number.isFinite(gsm) && gsm>0) shell.gsm=gsm;
  }
  return result;
}

export function catalogReferenceImages(style: GarmentStyle): GarmentVisionImageInput[] {
  const refs=style.referenceImages?.filter(img=>!!img.url) || [];
  const unique = refs.length ? refs : style.imageUrl ? [{id:'primary',url:style.imageUrl,caption:'Catalog reference'}] : [];
  const seen=new Set<string>();
  return unique.filter(img=>!seen.has(img.url) && !!seen.add(img.url)).map(img=>{
    const caption=img.caption||'Catalog reference';
    const views = ['front','back','side','internal'].filter(view=>new RegExp('\\b'+view+'\\b','i').test(caption));
    const angle=views.length===1 ? (views[0][0].toUpperCase()+views[0].slice(1)) as GarmentVisionImageInput['angle'] : 'Technical Flat';
    return {id:'catalog-'+img.id,angle,fileName:caption,mimeType:img.url.match(/^data:(image\/[^;,]+)/)?.[1]||'image',dataUrl:img.url};
  });
}

export interface SavedCatalogChart { templateId:string; chart: MeasurementExtractionResult }
export function readCatalogChart(styleId:string): SavedCatalogChart | null {
  try {
    const raw=localStorage.getItem(CHART_KEY);
    const stored=raw?JSON.parse(raw):{};
    const record=stored[styleId];
    if (!record || !record.templateId || !Array.isArray(record.chart?.rows) || !Array.isArray(record.chart?.sizeColumns)) return null;
    return record;
  } catch {return null;}
}

export function saveCatalogChart(styleId:string, templateId:string, chart: MeasurementExtractionResult):boolean {
  if (!styleId || !chart.rows.length) return false;
  try {
    const raw=localStorage.getItem(CHART_KEY);
    const stored=raw?JSON.parse(raw):{};
    stored[styleId]={templateId,chart};
    localStorage.setItem(CHART_KEY,JSON.stringify(stored));
    return true;
  } catch {return false;}
}
