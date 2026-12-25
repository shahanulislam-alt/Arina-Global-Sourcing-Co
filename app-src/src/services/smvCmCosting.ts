// CM values are in USD. A standard-minute CPM already includes efficiency.
export type CpmBasis = 'standard' | 'available' | 'daily';
export type CpmSource =
  | { basis: 'standard'; cpm: number }
  | { basis: 'available'; cpm: number; efficiencyPct: number }
  | { basis: 'daily'; dailyCost: number; workers: number; netHours: number; efficiencyPct: number };

export interface SmvCmResult {
  smv: number;
  basis: CpmBasis;
  effectiveCpm: number;
  availableCpm?: number;
  efficiencyPct?: number;
  dailyCapacity?: number;
  productionDays?: number;
  baseCmPerPiece: number;
  additionalCmPerPiece: number;
  cmPerPiece: number;
  cmPerDozen: number;
  orderCm: number;
}

export interface SmvOperation { name: string; minutes: string }
export function totalOperationSmv(operations: SmvOperation[]): number {
  if (!operations.length || operations.some(row => !row.name.trim() || !row.minutes.trim() || !Number.isFinite(Number(row.minutes)) || Number(row.minutes) <= 0)) return NaN;
  return operations.reduce((total, row) => total + Number(row.minutes), 0);
}

const positive = (value: number) => Number.isFinite(value) && value > 0;

export function calculateSmvCm(smv: number, source: CpmSource, quantity: number, additionalCmPerPiece = 0): SmvCmResult | null {
  if (!positive(smv) || !Number.isSafeInteger(quantity) || quantity <= 0 || !Number.isFinite(additionalCmPerPiece) || additionalCmPerPiece < 0) return null;
  let effectiveCpm: number;
  let availableCpm: number | undefined;
  let efficiencyPct: number | undefined;
  let dailyCapacity: number | undefined;
  let productionDays: number | undefined;
  if (source.basis === 'standard') {
    if (!positive(source.cpm)) return null;
    effectiveCpm = source.cpm;
  } else {
    efficiencyPct = source.efficiencyPct;
    if (!positive(efficiencyPct) || efficiencyPct > 100) return null;
    if (source.basis === 'available') {
      if (!positive(source.cpm)) return null;
      availableCpm = source.cpm;
    } else {
      if (!positive(source.dailyCost) || !Number.isSafeInteger(source.workers) || source.workers <= 0 || !positive(source.netHours) || source.netHours > 24) return null;
      const availableMinutes = source.workers * source.netHours * 60;
      if (!positive(availableMinutes)) return null;
      availableCpm = source.dailyCost / availableMinutes;
      dailyCapacity = availableMinutes * (efficiencyPct / 100) / smv;
      productionDays = quantity / dailyCapacity;
      if (!positive(dailyCapacity) || !positive(productionDays)) return null;
    }
    effectiveCpm = availableCpm / (efficiencyPct / 100);
  }
  const baseCmPerPiece = smv * effectiveCpm;
  const cmPerPiece = baseCmPerPiece + additionalCmPerPiece;
  const cmPerDozen = cmPerPiece * 12;
  const orderCm = cmPerPiece * quantity;
  if (![effectiveCpm, baseCmPerPiece, cmPerPiece, cmPerDozen, orderCm].every(positive)) return null;
  return { smv, basis: source.basis, effectiveCpm, availableCpm, efficiencyPct, dailyCapacity, productionDays, baseCmPerPiece, additionalCmPerPiece, cmPerPiece, cmPerDozen, orderCm };
}
