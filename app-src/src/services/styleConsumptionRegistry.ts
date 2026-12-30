import {
  ExtractedPomRow,
  FabricGroupSpec,
  MeasurementExtractionResult,
  UniversalCadPipelineResult,
  UniversalProductFamily,
} from './cad/universalCadTypes';
import { findTemplateById } from './cad/productTaxonomy';
import { executeUniversalCadPipeline } from './cad/universalPipelineService';

export type ConsumptionDepartment = 'knit' | 'woven' | 'sweater';
export type RegistryConstructionType = 'Open-Width' | 'Tubular' | 'Flat Knit';

export interface FabricGroupSummaryLine {
  role: string;
  fabrication: string;
  gsm: number;
  constructionType: RegistryConstructionType;
  usableWidthMeters: number;
  markerLengthMeters: number;
  markerEfficiencyPct: number;
  netKgPerPc: number;
  grossKgPerPc: number;
  grossKgPerDzn: number;
  netYardsPerPc: number;
  grossYardsPerPc: number;
  grossYardsPerDzn: number;
  fabricCostPerPcUSD: number;
}

export interface StyleConsumptionRecord {
  styleNumber: string;
  styleName: string;
  buyerName: string;
  department: ConsumptionDepartment;
  productCategory: string;
  templateId?: string;
  cadUnit: 'kg' | 'yards';
  netConsumptionPerPc: number;
  grossConsumptionPerPc: number;
  netKgPerPc: number;
  netKgPerDzn: number;
  grossKgPerPc: number;
  grossKgPerDzn: number;
  grossYardsPerPc: number;
  grossYardsPerDzn: number;
  grossMetresPerPc: number;
  grossMetresPerDzn: number;
  fabricCostPerPcUSD: number;
  fabricCostPerDznUSD: number;
  impliedFabricUnitPriceUSD: number;
  fabricName: string;
  gsm: number;
  usableWidthInches: number;
  constructionType: RegistryConstructionType;
  markerLengthMeters?: number;
  markerEfficiencyPct?: number;
  wastagePct: number;
  orderQuantity: number;
  totalOrderGrossKg: number;
  totalOrderGrossYards: number;
  fabricGroups: FabricGroupSummaryLine[];
  sourceEngine: 'Universal AI CAD Engine' | 'Sweater Panel Yarn Engine';
  updatedAt: string;
}

const STYLE_CONSUMPTION_STORAGE_KEY = 'arina_style_consumption_reports_v1';
const ACTIVE_CAD_CONSUMPTION_KEY = 'arina_active_cad_consumption';

export function normalizeStyleKey(styleNo: string): string {
  return String(styleNo || '').trim().toUpperCase();
}

export function inferDepartmentFromProductFamily(
  family: UniversalProductFamily | string
): ConsumptionDepartment {
  const lower = String(family || '').toLowerCase();
  if (lower.includes('sweater') || lower.includes('flat knit')) return 'sweater';
  if (
    lower.includes('woven') ||
    lower.includes('denim') ||
    lower.includes('outerwear') ||
    lower.includes('tailoring')
  ) {
    return 'woven';
  }
  return 'knit';
}

export function templateToInitialExtraction(templateId: string): MeasurementExtractionResult {
  const tpl = findTemplateById(templateId);
  const baseIdx = Math.max(0, tpl.defaultSizeColumns.indexOf(tpl.defaultBaseSize));

  const rows: ExtractedPomRow[] = tpl.defaultPomsCm.map((p) => {
    const valuesBySize: Record<string, number | null> = {};
    const rawValuesBySize: Record<string, string> = {};
    tpl.defaultSizeColumns.forEach((sz, idx) => {
      const val = Number((p.baseValueCm + (idx - baseIdx) * p.gradeStepCm).toFixed(2));
      valuesBySize[sz] = val;
      rawValuesBySize[sz] = String(val);
    });
    return {
      id: `pom-${tpl.id}-${p.code}`,
      code: p.code,
      description: p.description,
      unit: 'cm',
      tolerancePlus: p.tolCm,
      toleranceMinus: p.tolCm,
      measurementBasis: 'Finished Garment',
      mappedParam: p.param,
      mappingConfidence: 0.99,
      valuesBySize,
      rawValuesBySize,
      sourceSheetOrPage: `${tpl.name} Standard Spec`,
      isVerified: !tpl.geometryParent,
    };
  });

  return {
    sourceFileName: `${tpl.id}_Standard_Spec.xlsx`,
    sourceFormat: 'XLSX',
    sheetsOrPagesProcessed: ['Specification'],
    detectedUnit: 'cm',
    measurementBasis: 'Finished Garment',
    sizeColumns: [...tpl.defaultSizeColumns],
    baseSize: tpl.defaultBaseSize,
    sizeDomain: tpl.sizeDomain,
    department: tpl.department,
    rows,
    missingCriticalParams: [],
    extractionWarnings: [],
  };
}

const memoryRegistryFallback = new Map<string, string>();

function getStorageAdapter(): {
  getItem: (k: string) => string | null;
  setItem: (k: string, v: string) => void;
} {
  try {
    const candidate =
      typeof window !== 'undefined' && window.localStorage
        ? window.localStorage
        : typeof globalThis !== 'undefined' && (globalThis as { localStorage?: Storage }).localStorage
          ? (globalThis as { localStorage?: Storage }).localStorage
          : null;
    if (candidate && typeof candidate.getItem === 'function' && typeof candidate.setItem === 'function') {
      return candidate;
    }
  } catch {
    // ignore Node experimental warning if localStorage getter throws
  }
  return {
    getItem: (k: string) => (memoryRegistryFallback.has(k) ? memoryRegistryFallback.get(k)! : null),
    setItem: (k: string, v: string) => {
      memoryRegistryFallback.set(k, v);
    },
  };
}

function readRegistryMap(): Record<string, StyleConsumptionRecord> {
  try {
    const raw = getStorageAdapter().getItem(STYLE_CONSUMPTION_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, StyleConsumptionRecord>) : {};
  } catch {
    return {};
  }
}

function writeRegistryMap(map: Record<string, StyleConsumptionRecord>): void {
  try {
    getStorageAdapter().setItem(STYLE_CONSUMPTION_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // ignore quota issues
  }
}

function writeActiveCostingBridge(record: StyleConsumptionRecord): void {
  try {
    const bridgePayload = {
      styleNumber: record.styleNumber,
      styleName: record.styleName,
      buyerName: record.buyerName,
      department: record.department,
      productCategory: record.productCategory,
      cadUnit: record.cadUnit,
      cadConsumptionPerPc: record.grossConsumptionPerPc,
      cadConsumptionPerDoz:
        record.cadUnit === 'yards' ? record.grossYardsPerDzn : record.grossKgPerDzn,
      wovenYardsPerDoz: record.grossYardsPerDzn,
      totalFabricBookingKg: record.totalOrderGrossKg,
      fabricType: record.fabricName,
      gsm: record.gsm,
      fabricUnitPriceUSD: record.impliedFabricUnitPriceUSD,
      orderQty: record.orderQuantity,
      sourceEngine: record.sourceEngine,
      updatedAt: record.updatedAt,
    };
    getStorageAdapter().setItem(ACTIVE_CAD_CONSUMPTION_KEY, JSON.stringify(bridgePayload));
  } catch {
    // ignore storage limits
  }
}

export function saveStyleConsumptionRecord(
  record: StyleConsumptionRecord
): StyleConsumptionRecord {
  const key = normalizeStyleKey(record.styleNumber);
  if (!key) return record;
  const map = readRegistryMap();
  map[key] = record;
  writeRegistryMap(map);
  writeActiveCostingBridge(record);
  return record;
}

export function saveStyleConsumptionFromCadResult(
  result: UniversalCadPipelineResult,
  departmentOverride?: 'knit' | 'woven'
): StyleConsumptionRecord {
  if(result.developmentEstimate) throw new Error('Development estimates cannot enter the verified consumption registry. Use the separate draft FOB handoff.');
  const dept =
    departmentOverride || inferDepartmentFromProductFamily(result.styleMeta.productFamily);
  const cadUnit: 'kg' | 'yards' = dept === 'woven' ? 'yards' : 'kg';
  const primaryFabric = result.fabrics[0];
  const primaryMarker = result.markersByFabric[0];
  const avgEfficiency =
    result.consumptionByFabric.length > 0
      ? result.consumptionByFabric.reduce((s, c) => s + c.markerEfficiencyPct, 0) /
        result.consumptionByFabric.length
      : 0;
  const totalMarkerLen = result.consumptionByFabric.reduce((s, c) => s + c.markerLengthMeters, 0);
  const netYardsPerPc = result.consumptionByFabric.reduce(
    (s, c) => s + c.netYardsPerPc,
    0
  );
  const grossConsumptionPerPc =
    cadUnit === 'yards' ? result.totals.grossYardsPerPc : result.totals.grossKgPerPc;
  const netConsumptionPerPc =
    cadUnit === 'yards' ? Number(netYardsPerPc.toFixed(4)) : result.totals.netKgPerPc;
  const impliedUnitPrice =
    grossConsumptionPerPc > 0
      ? Number((result.totals.totalFabricCostPerPcUSD / grossConsumptionPerPc).toFixed(2))
      : primaryFabric?.priceUSD || 0;

  const primaryWastagePct = primaryFabric
    ? (primaryFabric.processWastagePct.knittingOrWeavingPct || 0) +
      (primaryFabric.processWastagePct.dyeingFinishingPct || 0) +
      (primaryFabric.processWastagePct.cuttingRoomEndRemnantPct || 0)
    : 5.5;

  const fabricGroups: FabricGroupSummaryLine[] = result.consumptionByFabric.map((c) => {
    const netYdsPc = c.netYardsPerPc ?? 0;
    return {
      role: c.fabricRole,
      fabrication: c.fabrication,
      gsm: c.gsm,
      constructionType: c.constructionType,
      usableWidthMeters: c.usableWidthMeters,
      markerLengthMeters: c.markerLengthMeters,
      markerEfficiencyPct: c.markerEfficiencyPct,
      netKgPerPc: c.netKgPerPc,
      grossKgPerPc: c.grossKgPerPc,
      grossKgPerDzn: c.grossKgPerDzn,
      netYardsPerPc: netYdsPc,
      grossYardsPerPc: c.grossYardsPerPc,
      grossYardsPerDzn: c.grossYardsPerDzn,
      fabricCostPerPcUSD: c.fabricCostPerPcUSD,
    };
  });

  const record: StyleConsumptionRecord = {
    styleNumber: result.styleMeta.styleNumber.trim(),
    styleName: result.styleMeta.productDescription,
    buyerName: result.styleMeta.buyerName,
    department: dept,
    productCategory: result.styleMeta.productFamily,
    templateId: result.styleMeta.templateId,
    cadUnit,
    netConsumptionPerPc,
    grossConsumptionPerPc,
    netKgPerPc: result.totals.netKgPerPc,
    netKgPerDzn: result.totals.netKgPerDzn,
    grossKgPerPc: result.totals.grossKgPerPc,
    grossKgPerDzn: result.totals.grossKgPerDzn,
    grossYardsPerPc: result.totals.grossYardsPerPc,
    grossYardsPerDzn: result.totals.grossYardsPerDzn,
    grossMetresPerPc: result.totals.grossMetresPerPc,
    grossMetresPerDzn: result.totals.grossMetresPerDzn,
    fabricCostPerPcUSD: result.totals.totalFabricCostPerPcUSD,
    fabricCostPerDznUSD: result.totals.totalFabricCostPerDznUSD,
    impliedFabricUnitPriceUSD: impliedUnitPrice,
    fabricName: primaryFabric?.fabrication || '',
    gsm: primaryFabric?.gsm || 180,
    usableWidthInches: primaryFabric?.usableWidthInches || 58,
    constructionType: primaryFabric?.constructionType || 'Open-Width',
    markerLengthMeters: Number(totalMarkerLen.toFixed(3)),
    markerEfficiencyPct: Number((primaryMarker?.markerEfficiencyPct ?? avgEfficiency).toFixed(1)),
    wastagePct: Number(primaryWastagePct.toFixed(2)),
    orderQuantity: result.styleMeta.orderQuantity,
    totalOrderGrossKg: Number((result.totals.grossKgPerPc * result.styleMeta.orderQuantity).toFixed(1)),
    totalOrderGrossYards: Number((result.totals.grossYardsPerPc * result.styleMeta.orderQuantity).toFixed(1)),
    fabricGroups,
    sourceEngine: 'Universal AI CAD Engine',
    updatedAt: result.generatedAt || new Date().toISOString(),
  };

  return saveStyleConsumptionRecord(record);
}

export function getStyleConsumptionByStyleNo(
  styleNo: string
): StyleConsumptionRecord | null {
  const key = normalizeStyleKey(styleNo);
  if (!key) return null;
  const map = readRegistryMap();
  return map[key] || null;
}

export function listStyleConsumptionRecords(
  department?: ConsumptionDepartment
): StyleConsumptionRecord[] {
  const all = Object.values(readRegistryMap()).sort((a, b) =>
    String(b.updatedAt || '').localeCompare(String(a.updatedAt || ''))
  );
  return department ? all.filter((r) => r.department === department) : all;
}

export function getLatestStyleConsumption(
  department?: ConsumptionDepartment
): StyleConsumptionRecord | null {
  return listStyleConsumptionRecords(department)[0] || null;
}

export interface QuickUniversalCadRunParams {
  styleNumber: string;
  buyerName: string;
  templateId: string;
  orderQuantity: number;
  department: 'knit' | 'woven';
  fabricName?: string;
  gsm?: number;
  usableWidthInches?: number;
  constructionType?: 'Open-Width' | 'Tubular';
  wastagePct?: number;
  priceUSD?: number;
}

export async function runUniversalCadConsumptionByStyle(
  params: QuickUniversalCadRunParams
): Promise<{ result: UniversalCadPipelineResult; record: StyleConsumptionRecord }> {
  const tpl = findTemplateById(params.templateId);
  const extraction = templateToInitialExtraction(params.templateId);

  const fabrics: FabricGroupSpec[] = tpl.defaultFabrics.map((f, idx) => {
    if (idx !== 0) return { ...f, processWastagePct: { ...f.processWastagePct } };
    const totalWastage =
      typeof params.wastagePct === 'number' && params.wastagePct >= 0
        ? params.wastagePct
        : (f.processWastagePct.knittingOrWeavingPct || 0) +
          (f.processWastagePct.dyeingFinishingPct || 0) +
          (f.processWastagePct.cuttingRoomEndRemnantPct || 0);

    return {
      ...f,
      fabrication: params.fabricName?.trim() || f.fabrication,
      gsm: params.gsm && params.gsm > 0 ? params.gsm : f.gsm,
      usableWidthInches:
        params.usableWidthInches && params.usableWidthInches > 0
          ? params.usableWidthInches
          : f.usableWidthInches,
      constructionType: params.constructionType || f.constructionType,
      priceUnit: params.department === 'woven' ? 'yard' : f.priceUnit,
      priceUSD: params.priceUSD && params.priceUSD > 0 ? params.priceUSD : f.priceUSD,
      processWastagePct: {
        knittingOrWeavingPct: Number((totalWastage * 0.35).toFixed(2)),
        dyeingFinishingPct: Number((totalWastage * 0.4).toFixed(2)),
        cuttingRoomEndRemnantPct: Number((totalWastage * 0.25).toFixed(2)),
      },
    };
  });

  const result = await executeUniversalCadPipeline({
    buyerName: params.buyerName || 'Arina Sourcing Buyer',
    styleNumber: params.styleNumber.trim(),
    productDescription: tpl.name,
    season: 'SS27',
    templateId: tpl.id,
    orderQuantity: Math.max(1, params.orderQuantity || 3000),
    images: [],
    measurementExtraction: extraction,
    fabrics,
    sizeRatios: { ...tpl.defaultSizeRatios },
    approvedByTechnician: true,
    compareMultipleWidths: false,
  });

  const record = saveStyleConsumptionFromCadResult(result, params.department);
  return { result, record };
}
