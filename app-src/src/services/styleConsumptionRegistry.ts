import {
  ExtractedPomRow,
  MeasurementExtractionResult,
  UniversalCadPipelineResult,
  UniversalProductFamily,
} from './cad/universalCadTypes';
import { findTemplateById } from './cad/productTaxonomy';
import { CAD_ENGINE_REVISION } from './cad/styleCadSnapshot';
import { splitMainFabric } from './mainFabric';
import { totalFabricWastagePct } from './wastagePolicy';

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
  /** Cost of fabrics other than the main one. Consumption × unit price + this = fabric cost per piece. */
  otherFabricsCostPerPcUSD?: number;
  mainFabricPriceUSD?: number;
  /** Missing on records from before the marker corrections. */
  engineRevision?: number;
  measurementSource?: 'buyer' | 'standard';
  isEstimate?: boolean;
  sizeRatios?: Record<string, number>;
  sweaterPanels?: { frontBodyGrams: number; backBodyGrams: number; sleevesPairGrams: number; neckRibGrams: number; cuffAndBottomRibGrams: number };
}

/**
 * Length-based records hold the main fabric only. Older records added the yards of every fabric together;
 * their per-fabric lines are intact, so the correct figures are rebuilt from those.
 */
export function normalizeConsumptionRecord(record: StyleConsumptionRecord): StyleConsumptionRecord {
  if (record.cadUnit !== 'yards' || !Array.isArray(record.fabricGroups)) return record;
  const { main, othersCostPerPcUSD } = splitMainFabric(record.fabricGroups);
  if (!main) return record;
  const gross = main.grossYardsPerPc;
  const price = Number((main.fabricCostPerPcUSD / gross).toFixed(3));
  return {
    ...record,
    netConsumptionPerPc: main.netYardsPerPc,
    grossConsumptionPerPc: gross,
    grossYardsPerPc: gross,
    grossYardsPerDzn: main.grossYardsPerDzn,
    grossMetresPerPc: Number((gross * 0.9144).toFixed(4)),
    grossMetresPerDzn: Number((gross * 0.9144 * 12).toFixed(3)),
    impliedFabricUnitPriceUSD: price,
    mainFabricPriceUSD: record.mainFabricPriceUSD ?? price,
    otherFabricsCostPerPcUSD: othersCostPerPcUSD,
    totalOrderGrossYards: Number((gross * record.orderQuantity).toFixed(1)),
  };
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
    if (!parsed || typeof parsed !== 'object') return {};
    return Object.fromEntries(
      Object.entries(parsed as Record<string, StyleConsumptionRecord>).map(([key, record]) => [key, normalizeConsumptionRecord(record)])
    );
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
  return saveStyleConsumptionRecord(cadResultToRecord(result, departmentOverride));
}

/** Builds the department and costing record for a CAD report without saving it. */
export function cadResultToRecord(
  result: UniversalCadPipelineResult,
  departmentOverride?: 'knit' | 'woven',
  engineRevision: number | undefined = CAD_ENGINE_REVISION
): StyleConsumptionRecord {
  const dept =
    departmentOverride || inferDepartmentFromProductFamily(result.styleMeta.productFamily);
  const cadUnit: 'kg' | 'yards' = dept === 'woven' ? 'yards' : 'kg';
  const primaryFabric = result.fabrics.find((f) => f.role === 'Shell') ?? result.fabrics[0];
  const primaryMarker = result.markersByFabric.find((m) => m.fabricGroupId === primaryFabric?.id) ?? result.markersByFabric[0];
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
      ? Number((result.totals.totalFabricCostPerPcUSD / grossConsumptionPerPc).toFixed(4))
      : primaryFabric?.priceUSD || 0;

  const primaryWastagePct = primaryFabric ? totalFabricWastagePct(primaryFabric) : 0;
  const primaryLine = result.consumptionByFabric.find((c) => c.fabricGroupId === primaryFabric?.id);
  const priceInCadUnit = primaryFabric?.priceUnit === (cadUnit === 'yards' ? 'yard' : 'kg');
  const primaryUsage = (cadUnit === 'yards' ? primaryLine?.grossYardsPerPc : primaryLine?.grossKgPerPc) ?? 0;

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
    otherFabricsCostPerPcUSD: 0,
    mainFabricPriceUSD: priceInCadUnit || !primaryLine || primaryUsage <= 0
      ? primaryFabric?.priceUSD ?? 0
      : Number((primaryLine.fabricCostPerPcUSD / primaryUsage).toFixed(3)),
    engineRevision,
    measurementSource: /_Standard_Spec\.xlsx$/i.test(result.measurementExtraction.sourceFileName) ? 'standard' : 'buyer',
    isEstimate: !!result.developmentEstimate,
    sizeRatios: result.sizeRatios,
  };

  return normalizeConsumptionRecord(record);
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
