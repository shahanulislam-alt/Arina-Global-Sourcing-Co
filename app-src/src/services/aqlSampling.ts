/** ISO 2859-1 single sampling, normal inspection, general level II, for lots from 281 pieces. */
const CODES: Array<[maxLot: number, sample: number]> = [[500, 50], [1200, 80], [3200, 125], [10000, 200], [35000, 315], [150000, 500], [500000, 800], [Infinity, 1250]];
const ACCEPT: Record<number, number[]> = {
  1: [1, 2, 3, 5, 7, 10, 14, 21],
  1.5: [2, 3, 5, 7, 10, 14, 21],
  2.5: [3, 5, 7, 10, 14, 21],
  4: [5, 7, 10, 14, 21],
};

export interface AqlPlan { sampleSize: number; accept: number; reject: number }

export function aqlPlan(lotSize: number, aql: number): AqlPlan | null {
  const row = ACCEPT[aql];
  if (!row || !(lotSize >= 281)) return null;
  // Past the end of the table the standard points back to the last sample size with an acceptance number.
  const i = Math.min(CODES.findIndex(([max]) => lotSize <= max), row.length - 1);
  return { sampleSize: CODES[i][1], accept: row[i], reject: row[i] + 1 };
}

export function inspectionResult(p: { critical: number; major: number; accept: number }): 'PASSED' | 'RE-INSPECTION' | 'REJECTED' {
  if (p.critical > 0) return 'REJECTED';
  return p.major <= p.accept ? 'PASSED' : p.major > p.accept * 1.5 ? 'REJECTED' : 'RE-INSPECTION';
}
