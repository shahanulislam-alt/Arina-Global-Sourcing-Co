export type SizeRatio = Record<string, number>;

/** Splits an order by size ratio. Rounding goes to the sizes with the largest remainder, so the total is exact. */
export function splitQuantityByRatio(ratio: SizeRatio, quantity: number): SizeRatio {
  const entries = Object.entries(ratio).filter(([, r]) => r > 0);
  const sum = entries.reduce((s, [, r]) => s + r, 0);
  if (!sum || !(quantity > 0)) return {};
  const rows = entries.map(([size, r]) => {
    const exact = (quantity * r) / sum;
    return { size, qty: Math.floor(exact), rest: exact - Math.floor(exact) };
  });
  let left = quantity - rows.reduce((s, r) => s + r.qty, 0);
  for (const row of [...rows].sort((a, b) => b.rest - a.rest)) {
    if (left <= 0) break;
    row.qty += 1;
    left -= 1;
  }
  return Object.fromEntries(rows.map((r) => [r.size, r.qty]));
}

export function parseSizeRatio(text: string): SizeRatio {
  const out: SizeRatio = {};
  for (const part of text.split(/[,;\n]/).map((p) => p.trim()).filter(Boolean)) {
    const m = part.match(/^(.+?)\s*[:=]\s*(\d+(?:\.\d+)?)$/);
    if (!m) throw new Error('Write the size ratio like S:1, M:2, L:2, XL:1.');
    out[m[1].trim()] = Number(m[2]);
  }
  return out;
}

export const formatSizeRatio = (ratio: SizeRatio) =>
  Object.entries(ratio).filter(([, r]) => r > 0).map(([s, r]) => `${s}:${r}`).join(', ');
