import type { FabricGroupSpec } from './cad/universalCadTypes';
import type { UniversalGarmentTemplate } from './cad/productTaxonomy';

/** Company standard fabric wastage, added on top of marker consumption. Change the rates here only. */
export const STANDARD_WASTAGE_PCT = { 'Circular Knit': 8, Woven: 8, Knitwear: 9 } as const;
export type WastageCategory = keyof typeof STANDARD_WASTAGE_PCT;
export const WASTAGE_CATEGORIES = Object.keys(STANDARD_WASTAGE_PCT) as WastageCategory[];
export const MAX_WASTAGE_PCT = 50;

const WOVEN_FAMILIES = ['Light Woven', 'Heavy Woven', 'Denim', 'Outerwear', 'Tailoring'];

/** Knitwear = flat-knit sweaters. Mixed families (kidswear, activewear) follow how the main fabric is bought. */
export function wastageCategoryForTemplate(
  template: Pick<UniversalGarmentTemplate, 'isFlatKnitYarnEngine' | 'productFamily' | 'defaultFabrics'>
): WastageCategory {
  if (template.isFlatKnitYarnEngine) return 'Knitwear';
  if (WOVEN_FAMILIES.includes(template.productFamily)) return 'Woven';
  const main = template.defaultFabrics.find((f) => f.role === 'Shell') ?? template.defaultFabrics[0];
  return main && main.priceUnit !== 'kg' ? 'Woven' : 'Circular Knit';
}

export function validWastagePct(pct: number): boolean {
  return Number.isFinite(pct) && pct >= 0 && pct <= MAX_WASTAGE_PCT;
}

export function totalFabricWastagePct(fabric: Pick<FabricGroupSpec, 'processWastagePct'>): number {
  const w = fabric.processWastagePct;
  return Number(((w.knittingOrWeavingPct || 0) + (w.dyeingFinishingPct || 0) + (w.cuttingRoomEndRemnantPct || 0)).toFixed(2));
}

/** Returns a copy whose three process allowances add up to exactly `pct`. */
export function withFabricWastage<T extends Pick<FabricGroupSpec, 'processWastagePct'>>(fabric: T, pct: number): T {
  if (!validWastagePct(pct)) throw new Error(`Enter a wastage percentage from 0 to ${MAX_WASTAGE_PCT}.`);
  const knittingOrWeavingPct = Number((pct * 0.35).toFixed(2));
  const dyeingFinishingPct = Number((pct * 0.4).toFixed(2));
  return {
    ...fabric,
    processWastagePct: {
      knittingOrWeavingPct,
      dyeingFinishingPct,
      cuttingRoomEndRemnantPct: Number((pct - knittingOrWeavingPct - dyeingFinishingPct).toFixed(2)),
    },
  };
}

/** Replaces the wastage already included in a gross value, so allowances never stack. */
export function adjustForWastage(gross: number, includedPct: number, newPct: number): number {
  return Number((gross / (1 + includedPct / 100) * (1 + newPct / 100)).toFixed(4));
}
