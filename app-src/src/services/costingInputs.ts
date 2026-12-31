import type { ProductCmResult } from './productSmvCatalogue';
import type { BuyerQuotation, FobCostingSheet } from '../types';

export interface SmvInputs { product: string; cpm: string; eff: string }
export const EMPTY_SMV: SmvInputs = { product: '', cpm: '', eff: '' };

/** Fields that CAD Studio, the Style Library or a purchase order fill in, and the user may change. */
export interface CostingFields {
  orderQty: number; buyerName: string; description: string; fabric: string;
  unit: 'kg' | 'yards'; consumption: number; wastagePct: number | null; fabricPrice: number;
}
/** Everything typed in Costing that the priced sheet itself does not hold. */
export interface CostingInputs {
  auto: CostingFields;
  values: CostingFields;
  smv: SmvInputs;
  smvApplied: ProductCmResult | null;
  manualTotal: number | null;
  sheet: { season?: string; seasonAuto?: string; ratioText?: string; ratioAuto?: string; picture?: string };
}

/**
 * Typed values to put back. One is kept only while the figure it replaced is still the same, so a new
 * CAD calculation or purchase order is never hidden behind an old typed value.
 */
export function keptFields(saved: Pick<CostingInputs, 'auto' | 'values'>, now: CostingFields): { keep: Partial<CostingFields>; superseded: boolean } {
  const keep: Partial<CostingFields> = {};
  let superseded = false;
  const take = (keys: Array<keyof CostingFields>, changed: boolean) => {
    if (!changed) return;
    if (keys.every((k) => saved.auto[k] === now[k])) for (const k of keys) Object.assign(keep, { [k]: saved.values[k] });
    else superseded = true;
  };
  const differs = (k: keyof CostingFields) => saved.values[k] !== saved.auto[k];
  for (const k of ['orderQty', 'buyerName', 'description', 'fabric', 'fabricPrice'] as const) take([k], differs(k));
  // Consumption, unit and wastage describe one figure and move together.
  take(['unit', 'consumption', 'wastagePct'], differs('unit') || differs('consumption') || differs('wastagePct'));
  return { keep, superseded };
}

export interface SavedMakingCosts {
  cm: number; accessories: number; other: number; print: number; washing: number;
  commercialPct?: number; upliftPct?: number; manualTotal: number | null;
}
/** The style's making costs. Before costs were kept automatically, the quotation was the only complete copy. */
export function savedMakingCosts(sheet: FobCostingSheet | undefined, quotes: BuyerQuotation[], isStyle: (n: string) => boolean): SavedMakingCosts | null {
  const quoted = sheet?.updatedAt ? undefined : quotes.find((q) => q.costSheet && isStyle(q.costSheet.styleNumber))?.costSheet;
  if (quoted) return { cm: quoted.cm, accessories: quoted.accessories, other: quoted.other, print: quoted.printEmbroidery, washing: quoted.washing,
    commercialPct: quoted.commercialPct, upliftPct: quoted.upliftPct, manualTotal: quoted.manualMakingCost };
  return sheet ? { cm: sheet.sewingCostPerPc ?? 0, accessories: sheet.accessoriesCostPerPc ?? 0, other: sheet.otherCostPerPc ?? 0,
    print: sheet.printEmbroideryCostPerPc ?? 0, washing: sheet.washingCostPerPc ?? 0,
    commercialPct: sheet.commercialCostPct, upliftPct: sheet.fobUpliftPct, manualTotal: sheet.inputs?.manualTotal ?? null } : null;
}
