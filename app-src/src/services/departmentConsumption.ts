import type { MeasurementExtractionResult, UniversalCadPipelineResult } from './cad/universalCadTypes';
import { executeUniversalCadPipeline, type RunUniversalPipelineInput } from './cad/universalPipelineService';
import { completeCadReport, type StyleCadSnapshot } from './cad/styleCadSnapshot';
import { findTemplateById } from './cad/productTaxonomy';
import { cadResultToRecord, templateToInitialExtraction, type StyleConsumptionRecord } from './styleConsumptionRegistry';
import { validWastagePct, withFabricWastage } from './wastagePolicy';

export interface DepartmentForm {
  styleNumber: string;
  buyerName: string;
  templateId: string;
  orderQuantity: number;
  fabricName: string;
  gsm: number;
  usableWidthInches: number;
  constructionType: 'Open-Width' | 'Tubular';
  wastagePct: number;
  priceUSD: number;
}

export function usesStandardMeasurements(chart: Pick<MeasurementExtractionResult, 'sourceFileName'>): boolean {
  return /_Standard_Spec\.xlsx$/i.test(chart.sourceFileName);
}

/**
 * Calculates a style for the Knit or Woven tab without saving it. When CAD Studio has a saved project for the
 * style, its measurements, size ratio, fabrics and pieces are used. Otherwise the template's standard sizes
 * are used and the record says so.
 */
export async function runDepartmentConsumption(
  form: DepartmentForm,
  department: 'knit' | 'woven',
  snapshot: StyleCadSnapshot | null
): Promise<{ inputs: RunUniversalPipelineInput; result: UniversalCadPipelineResult; record: StyleConsumptionRecord }> {
  const styleNumber = form.styleNumber.trim();
  if (!styleNumber) throw new Error('Enter a style number first.');
  if (!(form.usableWidthInches >= 12)) throw new Error('Enter the usable fabric width in inches.');
  if (!(form.gsm > 0)) throw new Error('Enter the fabric GSM.');
  if (!(form.priceUSD > 0)) throw new Error('Enter the fabric price.');
  if (!validWastagePct(form.wastagePct)) throw new Error('Enter a wastage percentage from 0 to 50.');

  const template = findTemplateById(snapshot?.inputs.templateId ?? form.templateId);
  const base: RunUniversalPipelineInput = snapshot?.inputs ?? {
    styleNumber,
    buyerName: form.buyerName,
    productDescription: template.name,
    season: '',
    templateId: template.id,
    orderQuantity: form.orderQuantity,
    images: [],
    measurementExtraction: templateToInitialExtraction(template.id),
    fabrics: template.defaultFabrics,
    sizeRatios: { ...template.defaultSizeRatios },
    approvedByTechnician: false,
    compareMultipleWidths: false,
  };
  const mainIndex = Math.max(0, base.fabrics.findIndex((f) => f.role === 'Shell'));
  const inputs: RunUniversalPipelineInput = {
    ...base,
    buyerName: form.buyerName.trim() || base.buyerName,
    orderQuantity: Math.max(1, Math.round(form.orderQuantity) || 1),
    fabrics: base.fabrics.map((f, i) => {
      const fabric = withFabricWastage(f, form.wastagePct);
      return i !== mainIndex ? fabric : {
        ...fabric,
        fabrication: form.fabricName.trim() || f.fabrication,
        gsm: form.gsm,
        usableWidthInches: form.usableWidthInches,
        nominalWidthInches: Math.max(f.nominalWidthInches, form.usableWidthInches),
        constructionType: form.constructionType,
        priceUnit: department === 'woven' ? 'yard' as const : 'kg' as const,
        priceUSD: form.priceUSD,
      };
    }),
  };
  const result = await executeUniversalCadPipeline(inputs);
  if (result.blockedReason || !completeCadReport(result)) {
    throw new Error(result.blockedReason || 'The marker is incomplete. Open the style in CAD Studio and check the fabric width and measurements.');
  }
  return { inputs, result, record: cadResultToRecord(result, department) };
}

export interface SweaterPanels {
  frontBodyGrams: number;
  backBodyGrams: number;
  sleevesPairGrams: number;
  neckRibGrams: number;
  cuffAndBottomRibGrams: number;
}

/** Net knitted panel weights per piece from a CAD sweater report. */
export function sweaterPanelsFromReport(report: UniversalCadPipelineResult): SweaterPanels | null {
  if (!report.sweaterYarnSummary) return null;
  const out: SweaterPanels = { frontBodyGrams: 0, backBodyGrams: 0, sleevesPairGrams: 0, neckRibGrams: 0, cuffAndBottomRibGrams: 0 };
  for (const p of report.sweaterYarnSummary.panels) {
    const key: keyof SweaterPanels = /sleeve/i.test(p.panelName) && !/cuff/i.test(p.panelName) ? 'sleevesPairGrams'
      : /neck|collar/i.test(p.panelName) ? 'neckRibGrams'
      : /cuff|hem|rib/i.test(p.panelName) ? 'cuffAndBottomRibGrams'
      : /back/i.test(p.panelName) ? 'backBodyGrams' : 'frontBodyGrams';
    out[key] = Number((out[key] + p.netGrams).toFixed(1));
  }
  return out;
}
