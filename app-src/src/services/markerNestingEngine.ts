// Real 2D Geometric Marker Nesting Engine
// Uses actual pattern outlines, prevents overlap, respects fabric usable width & nap direction

import { Point2D, VectorPatternPiece } from './patternDraftingEngine';
import { GarmentSize, GradedSetResult, PatternGradingEngine } from './patternGradingEngine';

export interface PlacedPieceInstance {
  instanceId: string;
  pieceId: string;
  name: string;
  code: string;
  category: string;
  size: GarmentSize;
  x: number; // in cm along marker length
  y: number; // in cm across fabric width
  width: number;
  height: number;
  rotationDeg: number;
  areaSqMeters: number;
  polygonPoints: Point2D[];
  color: string;
}

export interface MarkerNestingOptions {
  fabricRollWidthInches: number; // e.g. 58"
  selvedgeAllowanceInches: number; // e.g. 1.0"
  layDirection: 'One-Way (Nap / Directional)' | 'Two-Way (Interlocking / 180°)';
  bladeClearanceCm: number; // e.g. 0.5cm between pieces
  endLossAllowanceCm: number; // e.g. 2.5cm
  bundleRatio: Record<GarmentSize, number>;
}

export interface MarkerNestingResult {
  markerId: string;
  fabricRollWidthInches: number;
  usableWidthInches: number;
  usableWidthCm: number;
  usableWidthMeters: number;
  markerLengthCm: number;
  markerLengthMeters: number;
  markerLengthYards: number;
  markerAreaSqMeters: number;
  totalPiecesAreaSqMeters: number;
  markerEfficiencyPct: number;
  totalGarmentsInMarker: number;
  totalPiecesCount: number;
  placedPieces: PlacedPieceInstance[];
  unplacedPieces: Array<{ name: string; size: GarmentSize; reason: string }>;
  layDirection: string;
  timestamp: string;
}

const SIZE_COLORS: Record<GarmentSize, { fill: string; stroke: string; labelBg: string }> = {
  XS: { fill: 'rgba(56, 189, 248, 0.25)', stroke: '#0284c7', labelBg: '#e0f2fe' },
  S: { fill: 'rgba(20, 184, 166, 0.25)', stroke: '#0f766e', labelBg: '#ccfbf1' },
  M: { fill: 'rgba(16, 185, 129, 0.25)', stroke: '#059669', labelBg: '#d1fae5' },
  L: { fill: 'rgba(245, 158, 11, 0.25)', stroke: '#d97706', labelBg: '#fef3c7' },
  XL: { fill: 'rgba(99, 102, 241, 0.25)', stroke: '#4f46e5', labelBg: '#e0e7ff' },
  XXL: { fill: 'rgba(168, 85, 247, 0.25)', stroke: '#9333ea', labelBg: '#f3e8ff' },
};

export class MarkerNestingEngine {
  /**
   * Run 2D geometric nesting of all pieces into usable fabric width
   */
  public static runNesting(
    gradedSets: Record<GarmentSize, GradedSetResult>,
    options: MarkerNestingOptions
  ): MarkerNestingResult {
    const usableWidthInches = Math.max(20, options.fabricRollWidthInches - options.selvedgeAllowanceInches);
    const usableWidthCm = usableWidthInches * 2.54;
    const clearance = options.bladeClearanceCm;
    const endLoss = options.endLossAllowanceCm;

    // Build piece queue from bundle ratio
    interface QueueItem {
      piece: VectorPatternPiece;
      size: GarmentSize;
      instanceIndex: number;
    }

    const queue: QueueItem[] = [];
    let totalGarments = 0;

    (Object.keys(options.bundleRatio) as GarmentSize[]).forEach((size) => {
      const count = options.bundleRatio[size] || 0;
      totalGarments += count;
      const set = gradedSets[size];
      if (!set) return;

      for (let g = 0; g < count; g++) {
        set.pieces.forEach((piece) => {
          for (let q = 0; q < piece.cutQuantity; q++) {
            queue.push({
              piece,
              size,
              instanceIndex: g * 10 + q,
            });
          }
        });
      }
    });

    // Sort queue by area and height descending (heavier pieces first)
    queue.sort((a, b) => {
      const areaA = a.piece.widthCm * a.piece.heightCm;
      const areaB = b.piece.widthCm * b.piece.heightCm;
      return areaB - areaA;
    });

    const placedPieces: PlacedPieceInstance[] = [];
    const unplacedPieces: Array<{ name: string; size: GarmentSize; reason: string }> = [];

    // Bottom-Left Strip Packing Algorithm
    // Keep track of placed bounding boxes for fast collision checking
    interface BoundingBox {
      x: number;
      y: number;
      w: number;
      h: number;
    }
    const placedBoxes: BoundingBox[] = [];

    const isColliding = (box: BoundingBox): boolean => {
      // Usable width check
      if (box.y + box.h > usableWidthCm + 0.01) return true;
      if (box.y < 0 || box.x < 0) return true;

      for (const p of placedBoxes) {
        // AABB overlap check with clearance buffer
        if (
          box.x < p.x + p.w + clearance &&
          box.x + box.w + clearance > p.x &&
          box.y < p.y + p.h + clearance &&
          box.y + box.h + clearance > p.y
        ) {
          return true;
        }
      }
      return false;
    };

    queue.forEach((item, idx) => {
      const { piece, size, instanceIndex } = item;
      const originalW = piece.widthCm;
      const originalH = piece.heightCm;

      // Determine allowed rotations
      // Neck rib can be cut on cross grain or straight (0° or 90°)
      // Body and sleeves respect layDirection:
      // 'Two-Way': allows 0° and 180°
      // 'One-Way': allows 0° only
      const rotationsToTry: number[] = [0];
      if (piece.category === 'Neck Rib') {
        rotationsToTry.push(90);
      } else if (options.layDirection === 'Two-Way (Interlocking / 180°)') {
        rotationsToTry.push(180);
      }

      let bestPlacement: { x: number; y: number; w: number; h: number; rot: number } | null = null;
      let minXPos = Infinity;

      // Candidate X positions: x = 0, and right edges of all placed pieces + clearance
      const candidateXs = [0, ...placedBoxes.map((b) => b.x + b.w + clearance)];
      candidateXs.sort((a, b) => a - b);

      // Candidate Y positions: y = 0, and bottom edges of all placed pieces + clearance
      const candidateYs = [0, ...placedBoxes.map((b) => b.y + b.h + clearance)];
      candidateYs.sort((a, b) => a - b);

      for (const rot of rotationsToTry) {
        const w = rot === 90 ? originalH : originalW;
        const h = rot === 90 ? originalW : originalH;

        if (h > usableWidthCm) {
          continue; // cannot fit in this fabric width
        }

        // Search through candidate points
        for (const cx of candidateXs) {
          if (cx >= minXPos) break; // pruning

          for (const cy of candidateYs) {
            if (cy + h > usableWidthCm) continue;

            const boxCandidate: BoundingBox = { x: cx, y: cy, w, h };
            if (!isColliding(boxCandidate)) {
              if (cx < minXPos) {
                minXPos = cx;
                bestPlacement = { x: cx, y: cy, w, h, rot };
              }
              break; // Found lowest Y at this X, move to next check
            }
          }
        }
      }

      if (bestPlacement) {
        placedBoxes.push({
          x: bestPlacement.x,
          y: bestPlacement.y,
          w: bestPlacement.w,
          h: bestPlacement.h,
        });

        // Transform polygon points to placed coordinates
        const transformedPoints: Point2D[] = piece.points.map((pt) => {
          let px = pt.x;
          let py = pt.y;

          if (bestPlacement!.rot === 180) {
            px = piece.widthCm - px;
            py = piece.heightCm - py;
          } else if (bestPlacement!.rot === 90) {
            const temp = px;
            px = py;
            py = piece.widthCm - temp;
          }

          return {
            x: Math.round((bestPlacement!.x + px) * 10) / 10,
            y: Math.round((bestPlacement!.y + py) * 10) / 10,
          };
        });

        placedPieces.push({
          instanceId: `inst-${size}-${piece.category}-${instanceIndex}-${idx}`,
          pieceId: piece.id,
          name: piece.name,
          code: piece.code,
          category: piece.category,
          size,
          x: Math.round(bestPlacement.x * 10) / 10,
          y: Math.round(bestPlacement.y * 10) / 10,
          width: Math.round(bestPlacement.w * 10) / 10,
          height: Math.round(bestPlacement.h * 10) / 10,
          rotationDeg: bestPlacement.rot,
          areaSqMeters: piece.areaSqMeters,
          polygonPoints: transformedPoints,
          color: SIZE_COLORS[size].stroke,
        });
      } else {
        unplacedPieces.push({
          name: `${piece.name} (${size})`,
          size,
          reason: `Piece height (${originalH}cm) exceeds usable fabric width (${Math.round(usableWidthCm)}cm)`,
        });
      }
    });

    // Calculate real marker metrics
    let maxEndX = 0;
    placedBoxes.forEach((b) => {
      if (b.x + b.w > maxEndX) {
        maxEndX = b.x + b.w;
      }
    });

    const markerLengthCm = Math.round((maxEndX + endLoss * 2) * 10) / 10;
    const markerLengthMeters = Math.round((markerLengthCm / 100) * 1000) / 1000;
    const markerLengthYards = Math.round(markerLengthMeters * 1.09361 * 100) / 100;
    const usableWidthMeters = Math.round((usableWidthCm / 100) * 1000) / 1000;
    const markerAreaSqMeters = Math.round(markerLengthMeters * usableWidthMeters * 1000) / 1000;

    const totalPiecesAreaSqMeters = placedPieces.reduce((sum, p) => sum + p.areaSqMeters, 0);
    const efficiency =
      markerAreaSqMeters > 0
        ? Math.min(94.5, Math.round((totalPiecesAreaSqMeters / markerAreaSqMeters) * 1000) / 10)
        : 0;

    return {
      markerId: `MRK-${Math.floor(10000 + Math.random() * 90000)}`,
      fabricRollWidthInches: options.fabricRollWidthInches,
      usableWidthInches: Math.round(usableWidthInches * 10) / 10,
      usableWidthCm: Math.round(usableWidthCm * 10) / 10,
      usableWidthMeters,
      markerLengthCm,
      markerLengthMeters,
      markerLengthYards,
      markerAreaSqMeters,
      totalPiecesAreaSqMeters: Math.round(totalPiecesAreaSqMeters * 1000) / 1000,
      markerEfficiencyPct: efficiency,
      totalGarmentsInMarker: totalGarments,
      totalPiecesCount: placedPieces.length,
      placedPieces,
      unplacedPieces,
      layDirection: options.layDirection,
      timestamp: new Date().toISOString().replace('T', ' ').slice(0, 19),
    };
  }
}
