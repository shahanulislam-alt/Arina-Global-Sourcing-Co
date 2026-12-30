import type { Point2DMm } from './universalCadTypes';

/** One orientation of a pattern piece, normalized to a (0,0) origin. X = fabric length, Y = fabric width. */
export interface ContourShape { rot: number; points: Point2DMm[]; widthMm: number; heightMm: number }
export interface ContourPlacement { shapeIndex: number; xMm: number; yMm: number }

const ROW_MM = 5;

interface RowProfile {
  rows: number;
  widthMm: number;
  left: Float64Array;
  right: Float64Array;
  /** Occupied extents including the cutting clearance; index 0 is `pad` rows before the piece. */
  pad: number;
  blockedLeft: Float64Array;
  blockedRight: Float64Array;
}

/** Minimum and maximum X of the outline inside the closed band [y0, y1]. */
function bandExtent(points: Point2DMm[], y0: number, y1: number): [number, number] {
  let min = Infinity, max = -Infinity;
  for (let i = 0; i < points.length; i++) {
    const a = points[i], b = points[(i + 1) % points.length];
    const lo = Math.max(y0, Math.min(a.y, b.y)), hi = Math.min(y1, Math.max(a.y, b.y));
    if (lo > hi) continue;
    const xAt = (y: number) => a.x + (b.x - a.x) * (y - a.y) / (b.y - a.y);
    const xs = Math.abs(a.y - b.y) < 1e-9 ? [a.x, b.x] : [xAt(lo), xAt(hi)];
    for (const x of xs) { if (x < min) min = x; if (x > max) max = x; }
  }
  return [min, max];
}

function buildProfile(shape: ContourShape, clearanceMm: number): RowProfile {
  const rows = Math.max(1, Math.ceil(shape.heightMm / ROW_MM - 1e-6));
  const pad = Math.ceil(clearanceMm / ROW_MM);
  const left = new Float64Array(rows), right = new Float64Array(rows);
  for (let r = 0; r < rows; r++) [left[r], right[r]] = bandExtent(shape.points, r * ROW_MM, (r + 1) * ROW_MM);
  const blockedLeft = new Float64Array(rows + 2 * pad), blockedRight = new Float64Array(rows + 2 * pad);
  for (let r = -pad; r < rows + pad; r++) {
    const [lo, hi] = bandExtent(shape.points, r * ROW_MM - clearanceMm, (r + 1) * ROW_MM + clearanceMm);
    blockedLeft[r + pad] = lo - clearanceMm;
    blockedRight[r + pad] = hi + clearanceMm;
  }
  return { rows, widthMm: shape.widthMm, left, right, pad, blockedLeft, blockedRight };
}

/**
 * Deterministic contour-following marker search. Pieces slide along the fabric until their real outline
 * meets a neighbour's outline, so curved legs interlock instead of being separated by rectangles.
 * Outline rows are rounded outwards, which keeps every result overlap-free. Only the supplied
 * orientations are used, so grain and nap rules set by the caller are preserved.
 * Returns null when a piece cannot fit the usable width.
 */
export function searchContourLayout(params: {
  /** Allowed orientations for each queued piece. Identical pieces should share the same array. */
  pieces: ContourShape[][];
  usableWidthMm: number;
  clearanceMm: number;
  /** Starting sequences, as indexes into `pieces`. */
  startOrders: number[][];
  iterations: number;
}): { placements: ContourPlacement[]; order: number[]; lengthMm: number } | null {
  const { pieces, usableWidthMm, clearanceMm, startOrders, iterations } = params;
  const cache = new Map<ContourShape[], RowProfile[]>();
  const profiles = pieces.map((shapes) => {
    let list = cache.get(shapes);
    if (!list) { list = shapes.map((s) => buildProfile(s, clearanceMm)); cache.set(shapes, list); }
    return list;
  });
  const maxRow = pieces.map((shapes) => shapes.map((s) => Math.floor((usableWidthMm - s.heightMm) / ROW_MM + 1e-6)));
  if (maxRow.some((list) => list.every((r) => r < 0))) return null;
  const rowCount = Math.ceil(usableWidthMm / ROW_MM) + 1;

  const place = (order: number[], abortAbove: number) => {
    // Sorted, disjoint [start, end] pairs of occupied fabric length for each row.
    const occupied: number[][] = Array.from({ length: rowCount }, () => []);
    const placements = new Array<ContourPlacement>(pieces.length);
    let lengthMm = 0;
    for (const id of order) {
      let bestEnd = Infinity, bestX = 0, bestRow = 0, bestShape = -1;
      for (let s = 0; s < profiles[id].length; s++) {
        const p = profiles[id][s];
        for (let row = 0; row <= maxRow[id][s]; row++) {
          let x = 0, clear = 0, r = 0;
          while (clear < p.rows && x + p.widthMm < bestEnd - 1e-6) {
            const spans = occupied[row + r];
            let moved = false;
            for (let k = 0; k < spans.length; k += 2) {
              if (spans[k + 1] <= x + p.left[r] + 1e-6) continue;
              if (spans[k] >= x + p.right[r] - 1e-6) break;
              x = spans[k + 1] - p.left[r];
              moved = true;
            }
            clear = moved ? 1 : clear + 1;
            r = r + 1 === p.rows ? 0 : r + 1;
          }
          if (clear >= p.rows && x + p.widthMm < bestEnd - 1e-6) {
            bestEnd = x + p.widthMm; bestX = x; bestRow = row; bestShape = s;
          }
        }
      }
      lengthMm = Math.max(lengthMm, bestEnd);
      if (lengthMm >= abortAbove) return null;
      placements[id] = { shapeIndex: bestShape, xMm: bestX, yMm: bestRow * ROW_MM };
      const p = profiles[id][bestShape];
      for (let i = 0; i < p.blockedLeft.length; i++) {
        const row = bestRow + i - p.pad;
        if (row < 0 || row >= rowCount || p.blockedLeft[i] > p.blockedRight[i]) continue;
        const spans = occupied[row];
        let start = bestX + p.blockedLeft[i], end = bestX + p.blockedRight[i], k = 0;
        while (k < spans.length && spans[k + 1] < start) k += 2;
        let n = k;
        while (n < spans.length && spans[n] <= end) {
          start = Math.min(start, spans[n]); end = Math.max(end, spans[n + 1]); n += 2;
        }
        spans.splice(k, n - k, start, end);
      }
    }
    return { placements, lengthMm };
  };

  let best: { placements: ContourPlacement[]; order: number[]; lengthMm: number } | null = null;
  for (const order of startOrders) {
    const run = place(order, best?.lengthMm ?? Infinity);
    if (run) best = { ...run, order };
  }
  if (!best || pieces.length < 3) return best;

  // Fixed seed: the same style inputs must always produce the same consumption.
  let seed = 20261231;
  const random = (n: number) => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return Math.floor((seed / 4294967296) * n);
  };
  for (let i = 0; i < iterations; i++) {
    const order: number[] = best.order.slice();
    for (let m = 1 + random(3); m > 0; m--) {
      const a = random(order.length), b = random(order.length);
      if (random(2)) [order[a], order[b]] = [order[b], order[a]];
      else order.splice(b, 0, order.splice(a, 1)[0]);
    }
    const run: ReturnType<typeof place> = place(order, best.lengthMm - 0.05);
    if (run) best = { ...run, order };
  }
  return best;
}
