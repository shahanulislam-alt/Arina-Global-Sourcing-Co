/** Commercial charges are a percentage of fabric plus making before commercial. */
export const DEFAULT_COMMERCIAL_COST_PCT = 3;

export function normalizeCommercialCostPct(value: number): number {
  return Number.isFinite(value) ? Math.min(100, Math.max(0, value)) : DEFAULT_COMMERCIAL_COST_PCT;
}

/**
 * All monetary inputs/outputs are USD per piece and kept unrounded.
 * An explicitly negotiated total making amount includes commercial cost.
 * Solve C = r × (fabric + negotiatedTotal - C) without a circular charge.
 */
export function calculateCommercialCosting(
  fabricCost: number,
  nonCommercialMakingCost: number,
  commercialPct: number = DEFAULT_COMMERCIAL_COST_PCT,
  negotiatedTotalMakingCost?: number,
) {
  const r = normalizeCommercialCostPct(commercialPct) / 100;
  const itemizedBase = Math.max(0, fabricCost + nonCommercialMakingCost);
  const itemizedCommercialCost = itemizedBase * r;
  const sumOfMakingLineItems = nonCommercialMakingCost + itemizedCommercialCost;
  if (negotiatedTotalMakingCost === undefined || !Number.isFinite(negotiatedTotalMakingCost)) {
    return {
      commercialCost: itemizedCommercialCost,
      commercialCostBase: itemizedBase,
      sumOfMakingLineItems,
      effectiveMakingCost: sumOfMakingLineItems,
    };
  }
  // A negotiated all-in making total cannot be lower than the charge on fabric alone.
  const effectiveMakingCost = Math.max(negotiatedTotalMakingCost, Math.max(0, fabricCost) * r);
  const commercialCost = Math.max(0, fabricCost + effectiveMakingCost) * r / (1 + r);
  return {
    commercialCost,
    commercialCostBase: Math.max(0, fabricCost + effectiveMakingCost - commercialCost),
    sumOfMakingLineItems,
    effectiveMakingCost,
  };
}
