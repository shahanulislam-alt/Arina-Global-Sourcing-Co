/**
 * Yards of different fabrics must never be added together: 2.0 yds of twill and 0.2 yds of pocketing are
 * bought at different prices and widths. Length-based consumption is therefore the main fabric only,
 * and the other fabrics are carried as a separate cost.
 */
export interface FabricLine {
  role: string;
  netYardsPerPc: number;
  grossYardsPerPc: number;
  fabricCostPerPcUSD: number;
}

export function splitMainFabric<T extends FabricLine>(lines: T[]): { main: T | null; others: T[]; othersCostPerPcUSD: number } {
  const used = lines.filter((l) => l.grossYardsPerPc > 0);
  const main = used.find((l) => l.role === 'Shell') ?? [...used].sort((a, b) => b.grossYardsPerPc - a.grossYardsPerPc)[0] ?? null;
  const others = lines.filter((l) => l !== main && (l.grossYardsPerPc > 0 || l.fabricCostPerPcUSD > 0));
  return { main, others, othersCostPerPcUSD: Number(others.reduce((s, l) => s + l.fabricCostPerPcUSD, 0).toFixed(4)) };
}
