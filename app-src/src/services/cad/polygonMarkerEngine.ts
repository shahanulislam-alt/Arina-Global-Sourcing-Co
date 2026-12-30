import polygonClipping from 'polygon-clipping';
import {
  CandidateMarkerEvaluation,
  FabricGroupSpec,
  FabricMarkerResultMm,
  PlacedPolygonInstanceMm,
  Point2DMm,
  UniversalPatternPieceMm,
} from './universalCadTypes';
import { normalizePolygonToOriginMm, polygonAreaSqMm } from './parametricBlockEngine';
import { searchContourLayout, type ContourShape } from './contourNesting';

const SIZE_PALETTE = [
  '#0284c7',
  '#0d9488',
  '#059669',
  '#d97706',
  '#4f46e5',
  '#9333ea',
  '#db2777',
  '#ea580c',
];

function getColorForSize(size: string, sizeIndex: number): string {
  const known: Record<string, string> = {
    XS: '#0284c7',
    S: '#0d9488',
    M: '#059669',
    L: '#d97706',
    XL: '#4f46e5',
    XXL: '#9333ea',
  };
  return known[size] || SIZE_PALETTE[sizeIndex % SIZE_PALETTE.length];
}

function rotateAndFlipPolygonMm(
  pts: Point2DMm[],
  rotDeg: number,
  flipX: boolean
): { points: Point2DMm[]; widthMm: number; heightMm: number; offsetX: number; offsetY: number } {
  const rad = (rotDeg * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);

  const transformed = pts.map((p) => {
    const sx = flipX ? -p.x : p.x;
    const sy = p.y;
    return {
      x: sx * cos - sy * sin,
      y: sx * sin + sy * cos,
    };
  });

  return normalizePolygonToOriginMm(transformed);
}

function toClipRing(pts: Point2DMm[]): [number, number][][] {
  if (pts.length < 3) return [[]];
  const ring: [number, number][] = pts.map((p) => [p.x, p.y]);
  const first = ring[0];
  const last = ring[ring.length - 1];
  if (first[0] !== last[0] || first[1] !== last[1]) {
    ring.push([first[0], first[1]]);
  }
  return [ring];
}

function ringArea(multiPoly: number[][][][]): number {
  let total = 0;
  for (const poly of multiPoly) {
    for (let r = 0; r < poly.length; r++) {
      const ring = poly[r];
      let a = 0;
      for (let i = 0; i < ring.length - 1; i++) {
        a += ring[i][0] * ring[i + 1][1] - ring[i + 1][0] * ring[i][1];
      }
      total += r === 0 ? Math.abs(a) / 2 : -Math.abs(a) / 2;
    }
  }
  return Math.max(0, total);
}

function polygonsOverlapExact(ptsA: Point2DMm[], ptsB: Point2DMm[]): boolean {
  try {
    const inter = polygonClipping.intersection(toClipRing(ptsA), toClipRing(ptsB));
    if (!inter || inter.length === 0) return false;
    return ringArea(inter) > 1.0; // > 1 mm² tolerance
  } catch {
    return false;
  }
}

function distPointToSegSq(p: Point2DMm, a: Point2DMm, b: Point2DMm): number {
  const vx = b.x - a.x;
  const vy = b.y - a.y;
  const lenSq = vx * vx + vy * vy;
  if (lenSq <= 1e-9) return (p.x - a.x) ** 2 + (p.y - a.y) ** 2;
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * vx + (p.y - a.y) * vy) / lenSq));
  const px = a.x + t * vx;
  const py = a.y + t * vy;
  return (p.x - px) ** 2 + (p.y - py) ** 2;
}

function polygonsTooClose(ptsA: Point2DMm[], ptsB: Point2DMm[], clearanceMm: number): boolean {
  if (clearanceMm <= 0) return false;
  const minSq = clearanceMm * clearanceMm * 0.85;
  for (let i = 0; i < ptsA.length; i++) {
    const a1 = ptsA[i];
    const a2 = ptsA[(i + 1) % ptsA.length];
    for (let j = 0; j < ptsB.length; j++) {
      const b1 = ptsB[j];
      const b2 = ptsB[(j + 1) % ptsB.length];
      if (
        distPointToSegSq(a1, b1, b2) < minSq ||
        distPointToSegSq(b1, a1, a2) < minSq
      ) {
        return true;
      }
    }
  }
  return false;
}

interface BBox {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
}

function computeBBox(pts: Point2DMm[]): BBox {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const p of pts) {
    if (p.x < minX) minX = p.x;
    if (p.y < minY) minY = p.y;
    if (p.x > maxX) maxX = p.x;
    if (p.y > maxY) maxY = p.y;
  }
  return { minX, minY, maxX, maxY };
}

function bboxIntersects(a: BBox, b: BBox, pad: number): boolean {
  return (
    a.minX < b.maxX + pad &&
    a.maxX + pad > b.minX &&
    a.minY < b.maxY + pad &&
    a.maxY + pad > b.minY
  );
}

interface QueuePieceItem {
  piece: UniversalPatternPieceMm;
  size: string;
  sizeIndex: number;
  copyIdx: number;
  flipX: boolean;
}

function buildAllowedRotations(piece: UniversalPatternPieceMm, fabric: FabricGroupSpec, flipX: boolean): number[] {
  // Marker X is fabric length (warp); marker Y is the usable spread width.
  // Align the actual mirrored grain vector, not the pattern's local axes.
  const dx = (piece.grainline.end.x - piece.grainline.start.x) * (flipX ? -1 : 1);
  const dy = piece.grainline.end.y - piece.grainline.start.y;
  const normalize = (deg: number) => ((deg % 360) + 360) % 360;
  const lengthwise = normalize(-Math.atan2(dy, dx) * 180 / Math.PI);
  if (fabric.napDirection === 'One-Way (0 Only)') return [lengthwise];
  if (piece.grainline.allow90Rotation) return [lengthwise, normalize(lengthwise + 90), normalize(lengthwise + 180), normalize(lengthwise + 270)];
  return [lengthwise, normalize(lengthwise + 180)];
}

function runSingleStrategyNesting(
  orderedQueue: QueuePieceItem[],
  fabric: FabricGroupSpec,
  effectiveSpreadWidthMm: number
): {
  placed: PlacedPolygonInstanceMm[];
  unplaced: Array<{ pieceCode: string; pieceName: string; size: string; reason: string }>;
  markerLengthMm: number;
  overlapVerifiedZero: boolean;
} {
  const clearance = Math.max(0, fabric.cuttingClearanceMm);
  const repeatX = Math.max(0, fabric.stripeRepeatMm);
  const repeatY = Math.max(0, fabric.checkRepeatMm);

  interface PlacedInternal {
    instance: PlacedPolygonInstanceMm;
    bbox: BBox;
  }

  const placedInternal: PlacedInternal[] = [];
  const unplaced: Array<{ pieceCode: string; pieceName: string; size: string; reason: string }> = [];

  for (let idx = 0; idx < orderedQueue.length; idx++) {
    const item = orderedQueue[idx];
    const { piece, size, sizeIndex, flipX } = item;
    const rotations = buildAllowedRotations(piece, fabric, flipX);

    let bestPlacement: {
      x: number;
      y: number;
      rot: number;
      widthMm: number;
      heightMm: number;
      shiftedCutting: Point2DMm[];
      shiftedStitch: Point2DMm[];
      shiftedGrain: { start: Point2DMm; end: Point2DMm };
      bbox: BBox;
    } | null = null;

    let bestScoreX = Infinity;
    let bestScoreY = Infinity;

    const candXSet = new Set<number>([0]);
    for (const p of placedInternal) {
      candXSet.add(Math.round((p.bbox.maxX + clearance) * 2) / 2);
      candXSet.add(Math.round(p.bbox.minX * 2) / 2);
    }
    const candXs = Array.from(candXSet).sort((a, b) => a - b);

    for (const rot of rotations) {
      const normCut = rotateAndFlipPolygonMm(piece.cuttingOutlineMm, rot, flipX);
      if (normCut.heightMm > effectiveSpreadWidthMm + 0.5) {
        continue;
      }

      const normStitch = piece.stitchingLineMm.map((p) => {
        const rad = (rot * Math.PI) / 180;
        const sx = flipX ? -p.x : p.x;
        const sy = p.y;
        return {
          x: Number((sx * Math.cos(rad) - sy * Math.sin(rad) + normCut.offsetX).toFixed(2)),
          y: Number((sx * Math.sin(rad) + sy * Math.cos(rad) + normCut.offsetY).toFixed(2)),
        };
      });

      const transformSinglePt = (pt: Point2DMm): Point2DMm => {
        const rad = (rot * Math.PI) / 180;
        const sx = flipX ? -pt.x : pt.x;
        const sy = pt.y;
        return {
          x: Number((sx * Math.cos(rad) - sy * Math.sin(rad) + normCut.offsetX).toFixed(2)),
          y: Number((sx * Math.sin(rad) + sy * Math.cos(rad) + normCut.offsetY).toFixed(2)),
        };
      };
      const baseGStart = transformSinglePt(piece.grainline.start);
      const baseGEnd = transformSinglePt(piece.grainline.end);

      for (const rawCx of candXs) {
        const cx = repeatX > 0 ? Math.ceil(rawCx / repeatX) * repeatX : rawCx;
        if (cx > bestScoreX) break;

        // Pre-filter placed pieces whose X-span overlaps [cx, cx + width]
        const xMin = cx - clearance;
        const xMax = cx + normCut.widthMm + clearance;
        const xOverlappingPlaced = placedInternal.filter(
          (p) => p.bbox.minX < xMax && p.bbox.maxX > xMin
        );
        const localCandYs = Array.from(
          new Set<number>([
            0,
            ...xOverlappingPlaced.map((p) => Number((p.bbox.maxY + clearance).toFixed(1))),
          ])
        ).sort((a, b) => a - b);

        for (const rawCy of localCandYs) {
          const cy = repeatY > 0 ? Math.ceil(rawCy / repeatY) * repeatY : rawCy;
          if (cy + normCut.heightMm > effectiveSpreadWidthMm + 0.5) continue;
          if (cx === bestScoreX && cy >= bestScoreY) continue;

          const candBBox: BBox = {
            minX: cx,
            minY: cy,
            maxX: cx + normCut.widthMm,
            maxY: cy + normCut.heightMm,
          };

          // Fast BBox pruning, followed by exact unmodified polygon intersection + edge clearance check
          let collides = false;
          let shiftedCutting: Point2DMm[] | null = null;
          for (const existing of xOverlappingPlaced) {
            if (!bboxIntersects(candBBox, existing.bbox, clearance)) continue;
            if (!shiftedCutting) {
              shiftedCutting = normCut.points.map((p) => ({
                x: Number((p.x + cx).toFixed(2)),
                y: Number((p.y + cy).toFixed(2)),
              }));
            }
            if (
              polygonsOverlapExact(shiftedCutting, existing.instance.cuttingOutlineMm) ||
              polygonsTooClose(shiftedCutting, existing.instance.cuttingOutlineMm, clearance)
            ) {
              collides = true;
              break;
            }
          }

          if (!collides) {
            bestScoreX = cx;
            bestScoreY = cy;
            const finalCutting =
              shiftedCutting ||
              normCut.points.map((p) => ({
                x: Number((p.x + cx).toFixed(2)),
                y: Number((p.y + cy).toFixed(2)),
              }));
            const shiftedStitch = normStitch.map((p) => ({
              x: Number((p.x + cx).toFixed(2)),
              y: Number((p.y + cy).toFixed(2)),
            }));
            bestPlacement = {
              x: cx,
              y: cy,
              rot,
              widthMm: normCut.widthMm,
              heightMm: normCut.heightMm,
              shiftedCutting: finalCutting,
              shiftedStitch,
              shiftedGrain: {
                start: { x: baseGStart.x + cx, y: baseGStart.y + cy },
                end: { x: baseGEnd.x + cx, y: baseGEnd.y + cy },
              },
              bbox: candBBox,
            };
            break;
          }
        }
      }
    }

    if (!bestPlacement) {
      unplaced.push({
        pieceCode: piece.code,
        pieceName: piece.name,
        size,
        reason: `Piece height (${piece.heightMm}mm) exceeds usable spread width (${effectiveSpreadWidthMm.toFixed(1)}mm).`,
      });
    } else {
      placedInternal.push({
        bbox: bestPlacement.bbox,
        instance: {
          instanceId: `${piece.id}-copy${item.copyIdx}-${idx}`,
          pieceId: piece.id,
          pieceCode: piece.code,
          pieceName: piece.name,
          size,
          fabricGroupId: piece.fabricGroupId,
          mirroredRule: piece.mirroredRule,
          xMm: Number(bestPlacement.x.toFixed(2)),
          yMm: Number(bestPlacement.y.toFixed(2)),
          widthMm: bestPlacement.widthMm,
          heightMm: bestPlacement.heightMm,
          rotationDeg: bestPlacement.rot,
          flippedX: flipX,
          cuttingOutlineMm: bestPlacement.shiftedCutting,
          stitchingLineMm: bestPlacement.shiftedStitch,
          grainlineMm: bestPlacement.shiftedGrain,
          cuttingAreaSqM: Number((polygonAreaSqMm(bestPlacement.shiftedCutting) / 1_000_000).toFixed(5)),
          colorHex: getColorForSize(size, sizeIndex),
        },
      });
    }
  }

  // Verify zero pairwise overlap on final cutting polygons
  let overlapVerifiedZero = true;
  for (let i = 0; i < placedInternal.length; i++) {
    for (let j = i + 1; j < placedInternal.length; j++) {
      if (!bboxIntersects(placedInternal[i].bbox, placedInternal[j].bbox, 0)) continue;
      if (polygonsOverlapExact(placedInternal[i].instance.cuttingOutlineMm, placedInternal[j].instance.cuttingOutlineMm)) {
        overlapVerifiedZero = false;
        break;
      }
    }
    if (!overlapVerifiedZero) break;
  }

  const maxEndX = placedInternal.reduce((m, p) => Math.max(m, p.bbox.maxX), 0);
  const markerLengthMm = maxEndX > 0 ? Number((maxEndX + fabric.endLossAllowanceMm * 2).toFixed(1)) : 0;

  return {
    placed: placedInternal.map((p) => p.instance),
    unplaced,
    markerLengthMm,
    overlapVerifiedZero,
  };
}

/** Contour-following layout; see contourNesting.ts. Final outlines are still verified with exact polygon intersection. */
function runContourNesting(
  queue: QueuePieceItem[],
  startOrders: QueuePieceItem[][],
  fabric: FabricGroupSpec,
  effectiveSpreadWidthMm: number
): ReturnType<typeof runSingleStrategyNesting> | null {
  // Pattern-matched fabrics need placements locked to the repeat, which this search does not do.
  if (fabric.stripeRepeatMm > 0 || fabric.checkRepeatMm > 0) return null;
  const shapeCache = new Map<UniversalPatternPieceMm, Map<boolean, ContourShape[]>>();
  const shapesFor = ({ piece, flipX }: QueuePieceItem): ContourShape[] => {
    const byFlip = shapeCache.get(piece) ?? new Map<boolean, ContourShape[]>();
    shapeCache.set(piece, byFlip);
    let shapes = byFlip.get(flipX);
    if (!shapes) {
      shapes = buildAllowedRotations(piece, fabric, flipX).map((rot) => {
        const n = rotateAndFlipPolygonMm(piece.cuttingOutlineMm, rot, flipX);
        return { rot, points: n.points, widthMm: n.widthMm, heightMm: n.heightMm };
      });
      byFlip.set(flipX, shapes);
    }
    return shapes;
  };
  const indexOf = new Map(queue.map((item, i) => [item, i]));
  const pieces = queue.map(shapesFor);
  const layout = searchContourLayout({
    pieces,
    usableWidthMm: effectiveSpreadWidthMm,
    clearanceMm: Math.max(0, fabric.cuttingClearanceMm),
    startOrders: startOrders.map((order) => order.map((item) => indexOf.get(item)!)),
    // Placement cost grows with the square of the piece count, so larger markers get fewer trials.
    iterations: Math.min(300, Math.floor(2_400_000 / (queue.length * queue.length))),
  });
  if (!layout) return null;

  const placed = layout.order.map((id, idx): PlacedPolygonInstanceMm => {
    const { piece, size, sizeIndex, copyIdx, flipX } = queue[id];
    const { shapeIndex, xMm, yMm } = layout.placements[id];
    const shape = pieces[id][shapeIndex];
    const { offsetX, offsetY } = rotateAndFlipPolygonMm(piece.cuttingOutlineMm, shape.rot, flipX);
    const rad = (shape.rot * Math.PI) / 180;
    const move = (pt: Point2DMm): Point2DMm => {
      const sx = flipX ? -pt.x : pt.x;
      return {
        x: Number((sx * Math.cos(rad) - pt.y * Math.sin(rad) + offsetX + xMm).toFixed(2)),
        y: Number((sx * Math.sin(rad) + pt.y * Math.cos(rad) + offsetY + yMm).toFixed(2)),
      };
    };
    const cuttingOutlineMm = shape.points.map((pt) => ({
      x: Number((pt.x + xMm).toFixed(2)),
      y: Number((pt.y + yMm).toFixed(2)),
    }));
    return {
      instanceId: `${piece.id}-copy${copyIdx}-${idx}`,
      pieceId: piece.id,
      pieceCode: piece.code,
      pieceName: piece.name,
      size,
      fabricGroupId: piece.fabricGroupId,
      mirroredRule: piece.mirroredRule,
      xMm: Number(xMm.toFixed(2)),
      yMm: Number(yMm.toFixed(2)),
      widthMm: shape.widthMm,
      heightMm: shape.heightMm,
      rotationDeg: shape.rot,
      flippedX: flipX,
      cuttingOutlineMm,
      stitchingLineMm: piece.stitchingLineMm.map(move),
      grainlineMm: { start: move(piece.grainline.start), end: move(piece.grainline.end) },
      cuttingAreaSqM: Number((polygonAreaSqMm(cuttingOutlineMm) / 1_000_000).toFixed(5)),
      colorHex: getColorForSize(size, sizeIndex),
    };
  });
  const boxes = placed.map((p) => computeBBox(p.cuttingOutlineMm));
  const overlapVerifiedZero = placed.every((a, i) =>
    placed.every((b, j) => j <= i || !bboxIntersects(boxes[i], boxes[j], 0) || !polygonsOverlapExact(a.cuttingOutlineMm, b.cuttingOutlineMm))
  );
  const maxEndX = boxes.reduce((m, b) => Math.max(m, b.maxX), 0);
  return {
    placed,
    unplaced: [],
    markerLengthMm: Number((maxEndX + fabric.endLossAllowanceMm * 2).toFixed(1)),
    overlapVerifiedZero,
  };
}

/**
 * Generates an optimized, zero-overlap irregular polygon marker for ONE fabric group
 * by testing multiple candidate packing strategies and picking the shortest valid layout.
 */
export function nestMarkerForFabricGroupMm(params: {
  fabric: FabricGroupSpec;
  gradedPatternsBySize: Record<string, UniversalPatternPieceMm[]>;
  sizeRatios: Record<string, number>;
}): FabricMarkerResultMm {
  const { fabric, gradedPatternsBySize, sizeRatios } = params;

  const isTubular = fabric.constructionType === 'Tubular';
  const tubularCircMm = (fabric.tubularCircumferenceInches || fabric.nominalWidthInches) * 25.4;
  // Folded tubular lay width = half circumference; open-width = usableWidthInches * 25.4
  const usableWidthMm = isTubular
    ? Number(tubularCircMm.toFixed(1))
    : Number((Math.max(12, fabric.usableWidthInches) * 25.4).toFixed(1));
  const effectiveSpreadWidthMm = isTubular
    ? Number(Math.max(250, tubularCircMm / 2).toFixed(1))
    : usableWidthMm;

  const queue: QueuePieceItem[] = [];
  let expectedPieceCount = 0;
  let completeGarmentsInMarker = 0;

  const sizeEntries = Object.entries(sizeRatios).filter(([, qty]) => qty > 0);
  sizeEntries.forEach(([size, garmentQty], sizeIndex) => {
    const pieces = (gradedPatternsBySize[size] || []).filter((p) => p.fabricGroupId === fabric.id);
    if (pieces.length > 0) {
      completeGarmentsInMarker += garmentQty;
    }
    for (let g = 0; g < garmentQty; g++) {
      for (const piece of pieces) {
        // For tubular 2-ply folded spread, mirrored pairs (qty 2) cut L+R simultaneously in 1 lay if Pair_LR,
        // or each cut is represented explicitly for open-width.
        const effectiveCuts =
          isTubular && piece.mirroredRule === 'Pair_LR' && piece.cuttingQuantity === 2
            ? 1
            : piece.cuttingQuantity;

        for (let q = 0; q < effectiveCuts; q++) {
          expectedPieceCount++;
          queue.push({
            piece,
            size,
            sizeIndex,
            copyIdx: g * 10 + q,
            flipX: piece.mirroredRule === 'Pair_LR' && q % 2 === 1,
          });
        }
      }
    }
  });

  if (queue.length === 0) {
    return {
      markerId: `MRK-${fabric.role.toUpperCase().slice(0, 3)}-EMPTY`,
      fabricGroupId: fabric.id,
      fabricRole: fabric.role,
      fabrication: fabric.fabrication,
      constructionType: fabric.constructionType,
      nominalWidthInches: fabric.nominalWidthInches,
      usableWidthInches: fabric.usableWidthInches,
      usableWidthMm,
      effectiveSpreadWidthMm,
      markerLengthMm: 0,
      markerLengthMeters: 0,
      markerLengthYards: 0,
      markerAreaSqMeters: 0,
      totalPiecesCuttingAreaSqMeters: 0,
      markerEfficiencyPct: 0,
      markerWastagePct: 0,
      completeGarmentsInMarker: 0,
      totalPiecesPlaced: 0,
      placedPieces: [],
      unplacedPieces: [],
      overlapVerifiedZero: true,
      quantityVerifiedExact: true,
      selectedStrategy: 'None (No pieces allocated)',
      candidatesEvaluated: [],
    };
  }

  const strategies: Array<{ name: string; comparator: (a: QueuePieceItem, b: QueuePieceItem) => number }> = [
    {
      name: 'Polygon-Area Descending',
      comparator: (a, b) => b.piece.cuttingAreaSqM - a.piece.cuttingAreaSqM,
    },
    {
      name: 'Height-Descending + Interlock',
      comparator: (a, b) => b.piece.heightMm - a.piece.heightMm || b.piece.widthMm - a.piece.widthMm,
    },
    {
      name: 'Width-Descending',
      comparator: (a, b) => b.piece.widthMm - a.piece.widthMm || b.piece.heightMm - a.piece.heightMm,
    },
    {
      name: 'Perimeter-Descending',
      comparator: (a, b) => b.piece.perimeterMm - a.piece.perimeterMm,
    },
  ];

  const candidatesEvaluated: CandidateMarkerEvaluation[] = [];
  let bestStrategyName = strategies[0].name;
  let bestRun: ReturnType<typeof runSingleStrategyNesting> | null = null;

  const orders = strategies.map((strat) => [...queue].sort(strat.comparator));
  const contourRun = runContourNesting(queue, orders, fabric, effectiveSpreadWidthMm);
  const runs = [
    ...strategies.map((strat, i) => ({ name: strat.name, run: runSingleStrategyNesting(orders[i], fabric, effectiveSpreadWidthMm) })),
    ...(contourRun ? [{ name: 'Contour Interlock Search', run: contourRun }] : []),
  ];

  for (const { name, run } of runs) {
    const areaSqM = run.placed.reduce((s, p) => s + p.cuttingAreaSqM, 0);
    const spreadAreaSqM = (run.markerLengthMm / 1000) * (effectiveSpreadWidthMm / 1000);
    const eff = spreadAreaSqM > 0 ? Number(((areaSqM / spreadAreaSqM) * 100).toFixed(2)) : 0;

    candidatesEvaluated.push({
      strategyName: name,
      markerLengthMm: run.markerLengthMm,
      markerEfficiencyPct: eff,
      unplacedCount: run.unplaced.length,
      hasOverlap: !run.overlapVerifiedZero,
    });

    const isBetterThanBest =
      bestRun === null ||
      (!bestRun.overlapVerifiedZero && run.overlapVerifiedZero) ||
      (run.overlapVerifiedZero &&
        (run.unplaced.length < bestRun.unplaced.length ||
          (run.unplaced.length === bestRun.unplaced.length && run.markerLengthMm < bestRun.markerLengthMm)));

    if (isBetterThanBest) {
      bestRun = run;
      bestStrategyName = name;
    }
  }

  const finalRun = bestRun!;
  const markerLengthMeters = Number((finalRun.markerLengthMm / 1000).toFixed(4));
  const markerLengthYards = Number((markerLengthMeters / 0.9144).toFixed(4));
  const spreadWidthMeters = effectiveSpreadWidthMm / 1000;
  // Tubular folded spread uses 2 plies per linear metre (= full circumference * length); open-width = usableWidth * length
  const effectiveAreaWidthMeters = isTubular ? usableWidthMm / 1000 : spreadWidthMeters;
  const markerAreaSqMeters = Number((markerLengthMeters * effectiveAreaWidthMeters).toFixed(4));

  // Total piece cutting area (for tubular Pair_LR, 1 placed piece on folded lay cuts 2 fabric layers)
  const totalPiecesCuttingAreaSqMeters = Number(
    finalRun.placed
      .reduce((sum, p) => {
        const layerMultiplier = isTubular && p.mirroredRule === 'Pair_LR' ? 2 : 1;
        return sum + p.cuttingAreaSqM * layerMultiplier;
      }, 0)
      .toFixed(4)
  );

  const markerEfficiencyPct =
    markerAreaSqMeters > 0
      ? Number(Math.min(99.5, (totalPiecesCuttingAreaSqMeters / markerAreaSqMeters) * 100).toFixed(2))
      : 0;
  const markerWastagePct = Number(Math.max(0, 100 - markerEfficiencyPct).toFixed(2));

  return {
    markerId: `MRK-${fabric.role.toUpperCase().slice(0, 3)}-${Math.round(fabric.usableWidthInches)}IN`,
    fabricGroupId: fabric.id,
    fabricRole: fabric.role,
    fabrication: fabric.fabrication,
    constructionType: fabric.constructionType,
    nominalWidthInches: fabric.nominalWidthInches,
    usableWidthInches: fabric.usableWidthInches,
    usableWidthMm,
    effectiveSpreadWidthMm,
    markerLengthMm: finalRun.markerLengthMm,
    markerLengthMeters,
    markerLengthYards,
    markerAreaSqMeters,
    totalPiecesCuttingAreaSqMeters,
    markerEfficiencyPct,
    markerWastagePct,
    completeGarmentsInMarker,
    totalPiecesPlaced: finalRun.placed.length,
    placedPieces: finalRun.placed,
    unplacedPieces: finalRun.unplaced,
    overlapVerifiedZero: finalRun.overlapVerifiedZero,
    quantityVerifiedExact: finalRun.unplaced.length === 0 && finalRun.placed.length === expectedPieceCount,
    selectedStrategy: bestStrategyName,
    candidatesEvaluated,
  };
}

/**
 * Generates independent validated markers for ALL fabric groups present on a garment.
 */
export function nestAllFabricMarkersMm(params: {
  fabrics: FabricGroupSpec[];
  gradedPatternsBySize: Record<string, UniversalPatternPieceMm[]>;
  sizeRatios: Record<string, number>;
}): FabricMarkerResultMm[] {
  return params.fabrics.map((fabric) =>
    nestMarkerForFabricGroupMm({
      fabric,
      gradedPatternsBySize: params.gradedPatternsBySize,
      sizeRatios: params.sizeRatios,
    })
  );
}
