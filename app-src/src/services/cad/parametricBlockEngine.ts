import {
  CanonicalGeometryParam,
  DartDefinitionMm,
  DepartmentDivision,
  DrillPointMm,
  EngineeringMaturityStatus,
  FabricGroupSpec,
  FoldLineMm,
  InternalLineMm,
  MeasurementExtractionResult,
  NotchMm,
  PatternBlockLibraryType,
  PatternManualAdjustment,
  PatternValidationReport,
  Point2DMm,
  SeamCompatibilityIssue,
  UniversalPatternPieceMm,
} from './universalCadTypes';
import { ComponentRecipeItem, UniversalGarmentTemplate } from './productTaxonomy';
import { convertMeasurementToMm } from './measurementExtractor';

export interface ResolvedGeometryParamsMm {
  size: string;
  halfChestMm: number;
  bodyLengthHpsMm: number;
  backLengthCbMm: number;
  backHpsMm?: number;
  acrossFront?: {width:number; depth:number};
  acrossBack?: {width:number; depth:number};
  acrossShoulderMm: number;
  shoulderSlopeMm: number;
  armholeStraightMm: number;
  sleeveLengthMm: number;
  bicepWidthMm: number;
  // A flat half opening is already half the width of the unfolded sleeve.
  flatHalfOpening?: boolean;
  sleeveOpeningMm: number;
  neckWidthMm: number;
  frontNeckDropMm: number;
  backNeckDropMm: number;
  collarLengthMm: number;
  collarHeightMm: number;
  bottomHemWidthMm: number;
  waistHalfMm: number;
  hipHalfMm: number;
  thighHalfMm: number;
  kneeHalfMm: number;
  legOpeningHalfMm: number;
  inseamMm: number;
  outseamMm: number;
  frontRiseMm: number;
  backRiseMm: number;
  skirtLengthMm: number;
  dressLengthMm: number;
  hoodHeightMm: number;
  hoodDepthMm: number;
  pocketWidthMm: number;
  pocketHeightMm: number;
  placketLengthMm: number;
  placketWidthMm: number;
  waistbandHeightMm: number;
  cuffHeightMm: number;
}

export function polygonAreaSqMm(pts: Point2DMm[]): number {
  let area = 0;
  for (let i = 0; i < pts.length; i++) {
    const j = (i + 1) % pts.length;
    area += pts[i].x * pts[j].y - pts[j].x * pts[i].y;
  }
  return Math.abs(area) / 2;
}

export function polygonPerimeterMm(pts: Point2DMm[]): number {
  let perim = 0;
  for (let i = 0; i < pts.length; i++) {
    const next = pts[(i + 1) % pts.length];
    perim += Math.hypot(next.x - pts[i].x, next.y - pts[i].y);
  }
  return Math.round(perim * 10) / 10;
}

export function normalizePolygonToOriginMm(pts: Point2DMm[]): {
  points: Point2DMm[];
  widthMm: number;
  heightMm: number;
  offsetX: number;
  offsetY: number;
} {
  if (pts.length === 0) {
    return { points: [], widthMm: 0, heightMm: 0, offsetX: 0, offsetY: 0 };
  }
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
  const shifted = pts.map((p) => ({
    x: Number((p.x - minX).toFixed(2)),
    y: Number((p.y - minY).toFixed(2)),
  }));
  return {
    points: shifted,
    widthMm: Number((maxX - minX).toFixed(2)),
    heightMm: Number((maxY - minY).toFixed(2)),
    offsetX: -minX,
    offsetY: -minY,
  };
}

/**
 * Computes an inward polygon inset around the centroid / edge normals so
 * cutting boundary and stitching line are both preserved accurately in mm.
 */
export function buildInsetStitchingPolygon(
  cuttingPts: Point2DMm[],
  seamAllowanceMm: number,
  hemAllowanceMm: number
): Point2DMm[] {
  if (cuttingPts.length < 3 || seamAllowanceMm <= 0) return cuttingPts;
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const p of cuttingPts) {
    if (p.x < minX) minX = p.x;
    if (p.y < minY) minY = p.y;
    if (p.x > maxX) maxX = p.x;
    if (p.y > maxY) maxY = p.y;
  }
  const w = Math.max(1, maxX - minX);
  const h = Math.max(1, maxY - minY);
  const cx = (minX + maxX) / 2;
  const cy = (minY + maxY) / 2;
  const bottomInset = Math.max(seamAllowanceMm, hemAllowanceMm || seamAllowanceMm);

  return cuttingPts.map((p) => {
    // Bottom edge points receive hemAllowanceMm, all other edges receive seamAllowanceMm
    const isBottomEdge = Math.abs(p.y - maxY) < 4;
    const dx = p.x - cx;
    const dy = p.y - cy;
    const scaleX = Math.max(0.25, (w - seamAllowanceMm * 2) / w);
    const scaleY = Math.max(0.25, (h - seamAllowanceMm - bottomInset) / h);
    const insetX = cx + dx * scaleX;
    const insetY = isBottomEdge ? p.y - bottomInset : cy + dy * scaleY;
    return {
      x: Number(insetX.toFixed(2)),
      y: Number(insetY.toFixed(2)),
    };
  });
}

/**
 * Resolves all geometric parameters in millimetres for a given size from the
 * extracted customer measurement chart, applying body-to-garment ease if needed.
 */
export function resolveGeometryParamsMm(
  extraction: MeasurementExtractionResult,
  template: UniversalGarmentTemplate,
  size: string,
  department: DepartmentDivision
): ResolvedGeometryParamsMm {
  const isBodyBasis = extraction.measurementBasis === 'Body Measurement';
  const easeHalfChestMm = isBodyBasis ? (department === 'Ladieswear' ? 40 : 55) : 0;
  const easeWaistMm = isBodyBasis ? 20 : 0;
  const easeHipMm = isBodyBasis ? 30 : 0;

  const findMm = (param: CanonicalGeometryParam, fallbackMm: number): number => {
    const row = extraction.rows.find((r) => r.mappedParam === param);
    if (row) {
      const val = row.valuesBySize[size];
      if (val !== null && val !== undefined && val > 0) {
        return convertMeasurementToMm(val, row.unit);
      }
      const baseVal = row.valuesBySize[extraction.baseSize];
      if (baseVal !== null && baseVal !== undefined && baseVal > 0) {
        return convertMeasurementToMm(baseVal, row.unit);
      }
    }
    const def = template.defaultPomsCm.find((p) => p.param === param);
    if (def) return def.baseValueCm * 10;
    return fallbackMm;
  };

  const explicitHalf = (param: CanonicalGeometryParam) => {
    const row = extraction.rows.find(r => r.mappedParam === param);
    return !!row && /^(?:half\b|1\s*\/\s*2\b|½)/i.test(row.description.trim()) &&
      (Number(row.valuesBySize[size]) > 0 || Number(row.valuesBySize[extraction.baseSize]) > 0);
  };

  // Only use across widths when the chart gives an explicit vertical reference.
  const acrossAtHps = (key:'acrossFrontMm'|'acrossBackMm') => {
    const row = extraction.rows.find(r=>r.mappedParam===key);
    const val = row?.valuesBySize[size];
    if (!row || !val || val<=0 || isBodyBasis) return undefined;
    const ref = (row.description+' '+(row.measurementMethod||'')).match(/(\d+(?:\.\d+)?)\s*(mm|cm|inches|inch|in)\s+below\s+HPS\b/i);
    if (!ref) return undefined;
    const depth = Number(ref[1]) * (/^mm$/i.test(ref[2]) ? 1 : /^cm$/i.test(ref[2]) ? 10 : 25.4);
    return {width:convertMeasurementToMm(val,row.unit),depth};
  };
  const halfChestMm = findMm('halfChestMm', 540) + easeHalfChestMm;
  const bodyLengthHpsMm = findMm('bodyLengthHpsMm', findMm('backLengthCbMm',705)+15);
  const backLengthCbMm = findMm('backLengthCbMm', bodyLengthHpsMm - 15);
  const backRow = extraction.rows.find(r => r.mappedParam === 'backLengthCbMm');
  const backHpsMm = backRow && Number(backRow.valuesBySize[size]) > 0 &&
    /\bHPS\b|high point shoulder/i.test(backRow.description + ' ' + (backRow.measurementMethod || ''))
    ? backLengthCbMm : undefined;
  const acrossShoulderMm = findMm('acrossShoulderMm', Math.round(halfChestMm * 0.85));
  const armholeStraightMm = findMm('armholeStraightMm', Math.round(halfChestMm * 0.46));
  const sleeveLengthMm = findMm('sleeveLengthMm', 240);
  const neckWidthMm = findMm('neckWidthMm', Math.round(acrossShoulderMm * 0.41));
  const frontNeckDropMm = findMm('frontNeckDropMm', Math.round(neckWidthMm * 0.44));
  const backNeckDropMm = findMm('backNeckDropMm', 25);
  const bottomHemWidthMm = findMm('bottomHemWidthMm', halfChestMm);
  const waistHalfMm = findMm('waistHalfMm', Math.round(halfChestMm * 0.84)) + easeWaistMm;
  const hipHalfMm = findMm('hipHalfMm', Math.round(waistHalfMm * 1.22)) + easeHipMm;
  const thighHalfMm = findMm('thighHalfMm', Math.round(hipHalfMm * 0.6));
  const kneeHalfMm = findMm('kneeHalfMm', Math.round(thighHalfMm * 0.72));
  const legOpeningHalfMm = findMm('legOpeningHalfMm', Math.round(kneeHalfMm * 0.82));
  const inseamMm = findMm('inseamMm', 790);
  const frontRiseMm = findMm('frontRiseMm', 270);
  const backRiseMm = findMm('backRiseMm', 375);

  return {
    size,
    halfChestMm,
    bodyLengthHpsMm,
    backLengthCbMm,
    backHpsMm,
    acrossFront: acrossAtHps('acrossFrontMm'),
    acrossBack: acrossAtHps('acrossBackMm'),
    acrossShoulderMm,
    shoulderSlopeMm: findMm('shoulderSlopeMm', department === 'Babywear' ? 22 : 40),
    armholeStraightMm,
    sleeveLengthMm,
    bicepWidthMm: findMm('bicepWidthMm', Math.round(armholeStraightMm * 1.52)) * (explicitHalf('bicepWidthMm') ? 2 : 1),
    flatHalfOpening: explicitHalf('sleeveOpeningMm'),
    sleeveOpeningMm: findMm('sleeveOpeningMm', sleeveLengthMm > 400 ? 125 : Math.round(armholeStraightMm * 0.74)),
    neckWidthMm,
    frontNeckDropMm,
    backNeckDropMm,
    collarLengthMm: findMm('collarLengthMm', Math.round(neckWidthMm * 2 + frontNeckDropMm + backNeckDropMm)),
    collarHeightMm: findMm('collarHeightMm', 25),
    bottomHemWidthMm,
    waistHalfMm,
    hipHalfMm,
    thighHalfMm,
    kneeHalfMm,
    legOpeningHalfMm,
    inseamMm,
    outseamMm: findMm('outseamMm', inseamMm + frontRiseMm),
    frontRiseMm,
    backRiseMm,
    skirtLengthMm: findMm('skirtLengthMm', 620),
    dressLengthMm: findMm('dressLengthMm', 1040),
    hoodHeightMm: findMm('hoodHeightMm', 360),
    hoodDepthMm: findMm('hoodDepthMm', 265),
    pocketWidthMm: findMm('pocketWidthMm', 140),
    pocketHeightMm: findMm('pocketHeightMm', 165),
    placketLengthMm: findMm('placketLengthMm', 180),
    placketWidthMm: findMm('placketWidthMm', 32),
    waistbandHeightMm: findMm('waistbandHeightMm', 55),
    cuffHeightMm: findMm('cuffHeightMm', 60),
  };
}

export function resolveComponentFabric(fabrics: FabricGroupSpec[], recipe: ComponentRecipeItem): FabricGroupSpec {
  if(recipe.assignedFabricId){
    const assigned=fabrics.find(f=>f.id===recipe.assignedFabricId);
    if(!assigned) throw new Error('Unknown fabric for '+recipe.name);
    return assigned;
  }
  const {blockType, fabricRole} = recipe;
  if (blockType === 'Collar' || blockType === 'Cuff') {
    const trim = fabrics.find(f => f.role === blockType)
      || fabrics.find(f => f.role === 'Collar & Cuff');
    if (trim) return trim;
  }
  if (fabricRole === 'Rib') {
    const flat = fabrics.find(f => f.role === 'Flat-Knit Rib');
    if (flat) return flat;
  }
  return getFabricForRole(fabrics, fabricRole);
}

function getFabricForRole(fabrics: FabricGroupSpec[], role: string): FabricGroupSpec {
  return (
    fabrics.find((f) => f.role === role) ||
    fabrics.find((f) => f.role === 'Shell') ||
    fabrics[0]
  );
}

/**
 * Generates a single modular CAD pattern piece in mm for the requested block type,
 * applying directional shrinkage & stretch compensation and manual pattern offsets.
 */
function buildBlockGeometryMm(params: {
  recipe: ComponentRecipeItem;
  pieceIndex: number;
  geom: ResolvedGeometryParamsMm;
  fabric: FabricGroupSpec;
  template: UniversalGarmentTemplate;
  maturityStatus: EngineeringMaturityStatus;
  sourceEngine: UniversalPatternPieceMm['sourceEngine'];
  manualAdj?: PatternManualAdjustment;
}): UniversalPatternPieceMm {
  const { recipe, pieceIndex, geom, fabric, template, maturityStatus, sourceEngine, manualAdj } = params;

  const sa = manualAdj?.seamAllowanceMm ?? recipe.seamAllowanceMm;
  const hem = manualAdj?.hemAllowanceMm ?? recipe.hemAllowanceMm;
  const lenShrinkMult = 1 / Math.max(0.5, 1 - Math.abs(fabric.lengthShrinkagePct) / 100);
  const widShrinkMult = 1 / Math.max(0.5, 1 - Math.abs(fabric.widthShrinkagePct) / 100);
  // Stretch compensation: fabrics with active stretch allow slight negative pattern reduction (capped safely)
  const lenStretchMult = 1 - Math.min(0.22, Math.max(0, fabric.lengthStretchPct) / 100 * 0.45);
  const widStretchMult = 1 - Math.min(0.22, Math.max(0, fabric.widthStretchPct) / 100 * 0.45);

  const lScale = lenShrinkMult * lenStretchMult;
  const wScale = widShrinkMult * widStretchMult;
  const dLen = manualAdj?.lengthDeltaMm ?? 0;
  const dWid = manualAdj?.widthDeltaMm ?? 0;

  const halfChest = geom.halfChestMm * wScale + dWid;
  const quarterChest = halfChest / 2;
  const halfShoulder = (geom.acrossShoulderMm * wScale + dWid) / 2;
  const halfNeck = (geom.neckWidthMm * wScale) / 2;
  const frontDrop = geom.frontNeckDropMm * lScale;
  const backDrop = geom.backNeckDropMm * lScale;
  const slope = geom.shoulderSlopeMm * lScale;
  const armholeDepth = geom.armholeStraightMm * lScale * 0.94;
  const acrossPoint = (cx:number, side:1|-1, ref:ResolvedGeometryParamsMm['acrossFront'], inset:number) => {
    if (ref && (template.geometryParent ?? template.id)==='polo_pique') {
      const y = ref.depth*lScale;
      const x = (ref.width*wScale+dWid)/2+sa;
      if (y>slope && y<slope+armholeDepth*0.74 && x>halfNeck+sa && x<=cx)
        return {x:cx+side*x,y};
    }
    return {x:cx+side*(halfShoulder+sa-inset),y:slope+armholeDepth*0.42};
  };
  const bottomHalf = geom.bottomHemWidthMm * wScale + dWid;
  const quarterHem = bottomHalf / 2;
  const isDress = recipe.blockType === 'Dress' || (template.geometryParent ?? template.id) === 'dress_aline';
  const bodyLen = (isDress ? geom.dressLengthMm : geom.bodyLengthHpsMm) * lScale + dLen;

  let rawPoints: Point2DMm[] = [];
  const notches: NotchMm[] = [];
  const foldLines: FoldLineMm[] = [];
  const drillPoints: DrillPointMm[] = [];
  const darts: DartDefinitionMm[] = [];
  const internalLines: InternalLineMm[] = [];
  let grainAngle = 0;

  const bt: PatternBlockLibraryType = recipe.blockType;

  if (recipe.rectangle) {
    const w=recipe.rectangle.widthMm*wScale+dWid;
    const h=recipe.rectangle.lengthMm*lScale+dLen;
    if(!(w>0 && h>0)) throw new Error('Invalid rectangle dimensions for '+recipe.name);
    rawPoints=[{x:0,y:0},{x:w,y:0},{x:w,y:h},{x:0,y:h}];
  } else if (bt === 'FrontBody' || bt === 'Bodice' || bt === 'Dress' || (bt === 'Tailoring' && recipe.codeSuffix === 'TF')) {
    const isSplitFront =
      (template.geometryParent ?? template.id) === 'woven_shirt' ||
      (template.geometryParent ?? template.id) === 'outerwear_parka' ||
      bt === 'Tailoring' ||
      recipe.cuttingQuantity === 2;

    if (isSplitFront) {
      const halfW = quarterChest + sa * 2;
      const lapelExt = bt === 'Tailoring' ? 35 : 15;
      const totalH = bodyLen + sa + hem;
      rawPoints = [
        { x: 0, y: frontDrop },
        { x: halfNeck + sa, y: 0 },
        { x: halfShoulder + sa, y: slope },
        { x: halfShoulder + sa - 14, y: slope + armholeDepth * 0.42 },
        { x: halfShoulder + sa - 8, y: slope + armholeDepth * 0.75 },
        { x: halfW, y: slope + armholeDepth },
        { x: quarterHem + sa + lapelExt, y: totalH },
        { x: -lapelExt, y: totalH },
        { x: -lapelExt, y: frontDrop + 12 },
      ];
      notches.push({
        id: 'n-arm-f',
        type: 'single',
        position: { x: halfShoulder + sa - 10, y: slope + armholeDepth * 0.55 },
        angleDeg: 0,
        label: 'Front Armhole Notch',
      });
      if (bt === 'Tailoring' || bt === 'Bodice' || bt === 'Dress') {
        darts.push({
          id: 'd-waist',
          apex: { x: halfW * 0.45, y: slope + armholeDepth + 45 },
          legStart: { x: halfW * 0.42, y: totalH * 0.65 },
          legEnd: { x: halfW * 0.48, y: totalH * 0.65 },
          label: 'Front Waist Shaping Dart',
        });
        drillPoints.push({
          id: 'dp-dart-apex',
          position: { x: halfW * 0.45, y: slope + armholeDepth + 45 },
          diameterMm: 3,
          label: 'Dart Apex Drill',
        });
      }
      if (bt === 'Tailoring') {
        internalLines.push({
          id: 'il-roll',
          kind: 'roll-line',
          points: [
            { x: halfNeck, y: 8 },
            { x: -lapelExt + 8, y: totalH * 0.42 },
          ],
          label: 'Lapel Roll Line',
        });
      }
    } else {
      const cx = quarterChest + sa;
      const totalH = bodyLen + sa + hem;
      const hemEdge = isDress ? quarterHem * 1.18 + sa : quarterHem + sa;
      rawPoints = [
        { x: cx, y: frontDrop },
        { x: cx + halfNeck + sa, y: 0 },
        { x: cx + halfShoulder + sa, y: slope },
        acrossPoint(cx, 1, geom.acrossFront, 14),
        { x: cx + halfShoulder + sa - 8, y: slope + armholeDepth * 0.74 },
        { x: cx * 2, y: slope + armholeDepth },
        { x: cx + hemEdge, y: totalH },
        { x: cx, y: totalH },
        { x: cx - hemEdge, y: totalH },
        { x: 0, y: slope + armholeDepth },
        { x: cx - halfShoulder - sa + 8, y: slope + armholeDepth * 0.74 },
        acrossPoint(cx, -1, geom.acrossFront, 14),
        { x: cx - halfShoulder - sa, y: slope },
        { x: cx - halfNeck - sa, y: 0 },
      ];
      foldLines.push({
        id: 'fl-cf',
        start: { x: cx, y: frontDrop + 10 },
        end: { x: cx, y: totalH - 10 },
        label: 'Center Front Symmetry / Fold Axis',
      });
      notches.push(
        {
          id: 'n-arm-fr',
          type: 'single',
          position: { x: cx + halfShoulder + sa - 10, y: slope + armholeDepth * 0.55 },
          angleDeg: 0,
          label: 'Front Armhole Notch (R)',
        },
        {
          id: 'n-arm-fl',
          type: 'single',
          position: { x: cx - halfShoulder - sa + 10, y: slope + armholeDepth * 0.55 },
          angleDeg: 180,
          label: 'Front Armhole Notch (L)',
        }
      );
      if ((template.geometryParent ?? template.id) === 'hoodie_pullover') {
        drillPoints.push(
          { id: 'dp-kp-l', position: { x: cx - 155, y: totalH - hem - 180 }, diameterMm: 3, label: 'Kangaroo Pocket Top-L' },
          { id: 'dp-kp-r', position: { x: cx + 155, y: totalH - hem - 180 }, diameterMm: 3, label: 'Kangaroo Pocket Top-R' }
        );
        internalLines.push({
          id: 'il-kp',
          kind: 'placement',
          points: [
            { x: cx - 155, y: totalH - hem - 180 },
            { x: cx + 155, y: totalH - hem - 180 },
            { x: cx + 175, y: totalH - hem },
            { x: cx - 175, y: totalH - hem },
          ],
          label: 'Kangaroo Pocket Placement',
        });
      }
      if ((template.geometryParent ?? template.id) === 'dress_aline' || (template.geometryParent ?? template.id) === 'ladies_blouse') {
        darts.push({
          id: 'd-bust-r',
          apex: { x: cx + 95, y: slope + armholeDepth + 20 },
          legStart: { x: cx * 2 - 4, y: slope + armholeDepth + 55 },
          legEnd: { x: cx * 2 - 4, y: slope + armholeDepth + 85 },
          label: 'Right Bust Dart',
        });
      }
    }
  } else if (bt === 'BackBody' || (bt === 'Tailoring' && (recipe.codeSuffix === 'TB' || recipe.codeSuffix === 'SB'))) {
    if (recipe.codeSuffix === 'SB') {
      // Tailored Side Body Panel
      const sbW = Math.max(90, halfChest * 0.28);
      const sbH = bodyLen * 0.72 + sa + hem;
      rawPoints = [
        { x: 10, y: 0 },
        { x: sbW, y: 12 },
        { x: sbW + 8, y: sbH },
        { x: 0, y: sbH },
        { x: 14, y: sbH * 0.45 },
      ];
    } else {
      const cx = quarterChest + sa;
      const polo = (template.geometryParent ?? template.id) === 'polo_pique';
      const specifiedBack = polo ? geom.backHpsMm : undefined;
      const dropTail = polo && specifiedBack == null ? 25 : 0;
      const totalH = (specifiedBack == null ? bodyLen : specifiedBack * lScale + dLen) + dropTail + sa + hem;
      const hemEdge = isDress ? quarterHem * 1.18 + sa : quarterHem + sa;
      rawPoints = [
        { x: cx, y: backDrop },
        { x: cx + halfNeck + sa, y: 0 },
        { x: cx + halfShoulder + sa, y: slope },
        acrossPoint(cx, 1, geom.acrossBack, 8),
        { x: cx + halfShoulder + sa - 5, y: slope + armholeDepth * 0.74 },
        { x: cx * 2, y: slope + armholeDepth },
        { x: cx + hemEdge, y: totalH },
        { x: cx, y: totalH + dropTail * 0.2 },
        { x: cx - hemEdge, y: totalH },
        { x: 0, y: slope + armholeDepth },
        { x: cx - halfShoulder - sa + 5, y: slope + armholeDepth * 0.74 },
        acrossPoint(cx, -1, geom.acrossBack, 8),
        { x: cx - halfShoulder - sa, y: slope },
        { x: cx - halfNeck - sa, y: 0 },
      ];
      foldLines.push({
        id: 'fl-cb',
        start: { x: cx, y: backDrop + 10 },
        end: { x: cx, y: totalH - 10 },
        label: 'Center Back Symmetry / Fold Axis',
      });
      notches.push(
        {
          id: 'n-arm-br',
          type: 'double',
          position: { x: cx + halfShoulder + sa - 6, y: slope + armholeDepth * 0.55 },
          angleDeg: 0,
          label: 'Back Armhole Double Notch (R)',
        },
        {
          id: 'n-arm-bl',
          type: 'double',
          position: { x: cx - halfShoulder - sa + 6, y: slope + armholeDepth * 0.55 },
          angleDeg: 180,
          label: 'Back Armhole Double Notch (L)',
        }
      );
    }
  } else if (bt === 'Sleeve') {
    const slLen = geom.sleeveLengthMm * lScale + sa + hem + dLen;
    const halfBicep = (geom.bicepWidthMm * wScale) / 2 + sa + dWid / 2;
    const capH = Math.min(slLen * 0.65, Math.max(95, geom.armholeStraightMm * 0.56) * lScale);
    const halfCuff = (geom.sleeveOpeningMm * wScale) / (geom.flatHalfOpening ? 1 : 2) + sa;
    const isUnderSleeve = recipe.codeSuffix === 'US';
    const widthFactor = isUnderSleeve ? 0.65 : 1.0;

    rawPoints = [
      { x: halfBicep * widthFactor, y: 0 },
      { x: halfBicep * widthFactor * 1.55, y: capH * 0.35 },
      { x: halfBicep * widthFactor * 2, y: capH },
      { x: halfBicep * widthFactor + halfCuff * widthFactor, y: slLen },
      { x: halfBicep * widthFactor - halfCuff * widthFactor, y: slLen },
      { x: 0, y: capH },
      { x: halfBicep * widthFactor * 0.45, y: capH * 0.35 },
    ];
    notches.push(
      {
        id: 'n-slv-crown',
        type: 'center',
        position: { x: halfBicep * widthFactor, y: 4 },
        angleDeg: 90,
        label: 'Shoulder Crown Notch',
      },
      {
        id: 'n-slv-front',
        type: 'single',
        position: { x: halfBicep * widthFactor * 1.55, y: capH * 0.35 },
        angleDeg: 45,
        label: 'Front Sleeve Cap Single Notch',
      },
      {
        id: 'n-slv-back',
        type: 'double',
        position: { x: halfBicep * widthFactor * 0.45, y: capH * 0.35 },
        angleDeg: 135,
        label: 'Back Sleeve Cap Double Notch',
      }
    );
  } else if (bt === 'Collar') {
    const isRib = recipe.fabricRole === 'Rib';
    const neckCirc = (geom.collarLengthMm || (geom.neckWidthMm * 2 + geom.frontNeckDropMm * 1.5 + geom.backNeckDropMm)) * wScale;
    const colLen = (isRib ? neckCirc * 0.82 : neckCirc) + sa * 2 + dWid;
    const colH = (isRib ? geom.collarHeightMm * 2 : Math.max(45, geom.collarHeightMm * 2.2)) + sa * 2 + dLen;
    grainAngle = 90;
    rawPoints = [
      { x: 0, y: 0 },
      { x: colLen, y: 0 },
      { x: colLen, y: colH },
      { x: 0, y: colH },
    ];
    foldLines.push({
      id: 'fl-collar',
      start: { x: 0, y: colH / 2 },
      end: { x: colLen, y: colH / 2 },
      label: 'Collar Fold Crease',
    });
    notches.push({
      id: 'n-col-center',
      type: 'center',
      position: { x: colLen / 2, y: 3 },
      angleDeg: 90,
      label: 'Center Back / Front Notch',
    });
  } else if (bt === 'Hood') {
    const hH = geom.hoodHeightMm * lScale + sa * 2 + dLen;
    const hD = geom.hoodDepthMm * wScale + sa + hem + dWid;
    rawPoints = [
      { x: 0, y: hH * 0.15 },
      { x: hD * 0.45, y: 0 },
      { x: hD, y: hH * 0.12 },
      { x: hD, y: hH },
      { x: hD * 0.25, y: hH - 25 },
      { x: 0, y: hH * 0.65 },
    ];
    notches.push({
      id: 'n-hood-cb',
      type: 'center',
      position: { x: hD * 0.25, y: hH - 25 },
      angleDeg: 90,
      label: 'Hood Neckline CB Notch',
    });
  } else if (bt === 'Trouser') {
    const isBack = recipe.codeSuffix === 'BL';
    // Rise follows the curved crotch seam. For cargo use side length less the separate band.
    const cargo=template.id==='cargo_pant'||template.id==='cargo_shorts';
    const rise = cargo ? (geom.outseamMm-geom.waistbandHeightMm-geom.inseamMm)*lScale
      : (isBack ? geom.backRiseMm : geom.frontRiseMm) * lScale;
    if(cargo && rise<=0) throw new Error('Check cargo outseam, inseam and waistband height.');
    const inseam = geom.inseamMm * lScale + hem + dLen;
    const totalLen = rise + inseam + sa;
    const topHalfW = (isBack ? geom.hipHalfMm * 0.56 : geom.hipHalfMm * 0.48) * wScale + sa + dWid / 2;
    const thighW = (isBack ? geom.thighHalfMm * 1.12 : geom.thighHalfMm * 0.94) * wScale + sa * 2;
    const kneeW = (isBack ? geom.kneeHalfMm * 1.1 : geom.kneeHalfMm * 0.92) * wScale + sa * 2;
    const hemW = (isBack ? geom.legOpeningHalfMm * 1.08 : geom.legOpeningHalfMm * 0.92) * wScale + sa * 2;
    const crotchHook = isBack ? 65 : 40;
    const waistLift=cargo ? Math.max(0,(isBack?geom.backRiseMm:geom.frontRiseMm)*lScale-geom.waistbandHeightMm*lScale-rise)*0.25 : 0;
    const legCenterX = Math.max(topHalfW, thighW) * 0.55;

    rawPoints = [
      { x: legCenterX - topHalfW * 0.45, y: cargo ? -waistLift : isBack ? 0 : 18 },
      { x: legCenterX + topHalfW * 0.5, y: 12 },
      { x: legCenterX + thighW * 0.5 + crotchHook, y: rise },
      { x: legCenterX + kneeW * 0.5, y: rise + inseam * 0.48 },
      { x: legCenterX + hemW * 0.5, y: totalLen },
      { x: legCenterX - hemW * 0.5, y: totalLen },
      { x: legCenterX - kneeW * 0.5, y: rise + inseam * 0.48 },
      { x: legCenterX - thighW * 0.5, y: rise },
    ];
    notches.push(
      {
        id: 'n-knee-out',
        type: 'single',
        position: { x: legCenterX - kneeW * 0.5, y: rise + inseam * 0.48 },
        angleDeg: 180,
        label: 'Outseam Knee Notch',
      },
      {
        id: 'n-knee-in',
        type: 'single',
        position: { x: legCenterX + kneeW * 0.5, y: rise + inseam * 0.48 },
        angleDeg: 0,
        label: 'Inseam Knee Notch',
      }
    );
    internalLines.push({
      id: 'il-crease',
      kind: 'construction',
      points: [
        { x: legCenterX, y: 30 },
        { x: legCenterX, y: totalLen - hem },
      ],
      label: 'Leg Crease / Grain Axis',
    });
  } else if (bt === 'Skirt') {
    const skLen = geom.skirtLengthMm * lScale + sa + hem + dLen;
    const wHalf = (geom.waistHalfMm * wScale) / 2 + sa + 20;
    const hHalf = (geom.hipHalfMm * wScale) / 2 + sa + 35;
    rawPoints = [
      { x: 0, y: 0 },
      { x: wHalf, y: 12 },
      { x: hHalf, y: 200 },
      { x: hHalf * 1.12, y: skLen },
      { x: 0, y: skLen },
    ];
    foldLines.push({ id: 'fl-sk', start: { x: 0, y: 0 }, end: { x: 0, y: skLen }, label: 'Center Fold Line' });
  } else if (bt === 'Waistband') {
    const wbLen = geom.waistHalfMm * 2 * wScale + 60 + sa * 2 + dWid;
    const wbH = geom.waistbandHeightMm * 2 * lScale + sa * 2 + dLen;
    grainAngle = 90;
    rawPoints = [
      { x: 0, y: 0 },
      { x: wbLen, y: 0 },
      { x: wbLen, y: wbH },
      { x: 0, y: wbH },
    ];
    foldLines.push({
      id: 'fl-wb',
      start: { x: 0, y: wbH / 2 },
      end: { x: wbLen, y: wbH / 2 },
      label: 'Waistband Fold Line',
    });
  } else if (bt === 'Cuff') {
    const cuffLen = geom.sleeveOpeningMm * 2 * wScale + sa * 2 + dWid;
    const cuffH = geom.cuffHeightMm * 2 * lScale + sa * 2 + dLen;
    grainAngle = 90;
    rawPoints = [
      { x: 0, y: 0 },
      { x: cuffLen, y: 0 },
      { x: cuffLen, y: cuffH },
      { x: 0, y: cuffH },
    ];
    foldLines.push({ id: 'fl-cuff', start: { x: 0, y: cuffH / 2 }, end: { x: cuffLen, y: cuffH / 2 }, label: 'Cuff Fold Line' });
  } else if (bt === 'Pocket') {
    const pw = geom.pocketWidthMm * wScale + sa * 2 + dWid;
    const ph = geom.pocketHeightMm * lScale + sa + hem + dLen;
    if (recipe.codeSuffix === 'KP') {
      // Kangaroo pocket trapezoid
      rawPoints = [
        { x: 35, y: 0 },
        { x: 310 + sa * 2, y: 0 },
        { x: 345 + sa * 2, y: 85 },
        { x: 345 + sa * 2, y: 205 },
        { x: 0, y: 205 },
        { x: 0, y: 85 },
      ];
    } else if (recipe.codeSuffix === 'PB') {
      // Curved slant pocket bag
      rawPoints = [
        { x: 0, y: 0 },
        { x: 175 + sa * 2, y: 0 },
        { x: 195 + sa * 2, y: 265 },
        { x: 45, y: 295 },
        { x: 0, y: 220 },
      ];
    } else {
      // Spade / patch pocket
      rawPoints = [
        { x: 0, y: 0 },
        { x: pw, y: 0 },
        { x: pw, y: ph * 0.78 },
        { x: pw / 2, y: ph },
        { x: 0, y: ph * 0.78 },
      ];
    }
  } else if (bt === 'Placket') {
    const pLen = geom.placketLengthMm * lScale + sa * 2 + dLen;
    const pW = geom.placketWidthMm * 2 * wScale + sa * 2 + dWid;
    rawPoints = [
      { x: 0, y: 0 },
      { x: pW, y: 0 },
      { x: pW, y: pLen },
      { x: 0, y: pLen },
    ];
    drillPoints.push(
      { id: 'dp-btn-1', position: { x: pW / 2, y: 35 }, diameterMm: 2.5, label: 'Buttonhole 1' },
      { id: 'dp-btn-2', position: { x: pW / 2, y: pLen * 0.5 }, diameterMm: 2.5, label: 'Buttonhole 2' },
      { id: 'dp-btn-3', position: { x: pW / 2, y: pLen - 35 }, diameterMm: 2.5, label: 'Buttonhole 3' }
    );
  } else if (bt === 'Yoke') {
    const yW = geom.acrossShoulderMm * wScale + sa * 2 + dWid;
    const yH = 125 * lScale + sa * 2 + dLen;
    grainAngle = 90;
    rawPoints = [
      { x: 0, y: 24 },
      { x: yW * 0.35, y: 0 },
      { x: yW * 0.65, y: 0 },
      { x: yW, y: 24 },
      { x: yW - 12, y: yH },
      { x: 12, y: yH },
    ];
  } else if (bt === 'Gusset') {
    const gW = 110 * wScale + sa * 2;
    const gH = 175 * lScale + sa * 2;
    rawPoints = [
      { x: gW / 2, y: 0 },
      { x: gW, y: gH / 2 },
      { x: gW / 2, y: gH },
      { x: 0, y: gH / 2 },
    ];
  } else {
    // Lining / Interlining / Custom
    const isHoodLining = recipe.codeSuffix === 'HL';
    const w = isHoodLining ? geom.hoodDepthMm * wScale + sa * 2 : halfChest * 0.92 + sa * 2;
    const h = isHoodLining ? geom.hoodHeightMm * lScale + sa * 2 : bodyLen * 0.88 + sa + hem;
    rawPoints = [
      { x: 0, y: 0 },
      { x: w, y: 0 },
      { x: w, y: h },
      { x: 0, y: h },
    ];
  }

  const normalized = normalizePolygonToOriginMm(rawPoints);
  const shiftPoint = (pt: Point2DMm): Point2DMm => ({
    x: Number((pt.x + normalized.offsetX).toFixed(2)),
    y: Number((pt.y + normalized.offsetY).toFixed(2)),
  });

  const cuttingOutlineMm = normalized.points;
  const stitchingLineMm = buildInsetStitchingPolygon(cuttingOutlineMm, sa, hem);

  const cuttingAreaSqMm = polygonAreaSqMm(cuttingOutlineMm);
  const netAreaSqMm = polygonAreaSqMm(stitchingLineMm);

  const gx = normalized.widthMm / 2;
  const gy = normalized.heightMm / 2;
  const grainStart: Point2DMm =
    grainAngle === 90
      ? { x: Math.min(25, normalized.widthMm * 0.15), y: gy }
      : { x: gx, y: Math.min(35, normalized.heightMm * 0.15) };
  const grainEnd: Point2DMm =
    grainAngle === 90
      ? { x: Math.max(normalized.widthMm - 25, normalized.widthMm * 0.85), y: gy }
      : { x: gx, y: Math.max(normalized.heightMm - 35, normalized.heightMm * 0.85) };

  return {
    id: `pat-${template.id}-${geom.size}-${recipe.codeSuffix}-${pieceIndex}`,
    code: `${template.id.toUpperCase().slice(0, 4)}-${geom.size}-${recipe.codeSuffix}`,
    name: recipe.name,
    blockType: recipe.blockType,
    size: geom.size,
    fabricGroupId: manualAdj?.fabricGroupId || fabric.id,
    fabricRole: fabric.role,
    cuttingQuantity: recipe.cuttingQuantity,
    mirroredRule: recipe.mirroredRule,
    cuttingOutlineMm,
    stitchingLineMm,
    seamAllowanceMm: sa,
    hemAllowanceMm: hem,
    grainline: {
      start: { x: Number(grainStart.x.toFixed(1)), y: Number(grainStart.y.toFixed(1)) },
      end: { x: Number(grainEnd.x.toFixed(1)), y: Number(grainEnd.y.toFixed(1)) },
      angleDeg: grainAngle,
      allow90Rotation: fabric.role === 'Rib' || fabric.role === 'Interlining',
    },
    notches: notches.map((n) => ({ ...n, position: shiftPoint(n.position) })),
    foldLines: foldLines.map((f) => ({ ...f, start: shiftPoint(f.start), end: shiftPoint(f.end) })),
    drillPoints: drillPoints.map((d) => ({ ...d, position: shiftPoint(d.position) })),
    darts: darts.map((d) => ({
      ...d,
      apex: shiftPoint(d.apex),
      legStart: shiftPoint(d.legStart),
      legEnd: shiftPoint(d.legEnd),
    })),
    internalLines: internalLines.map((il) => ({ ...il, points: il.points.map(shiftPoint) })),
    widthMm: normalized.widthMm,
    heightMm: normalized.heightMm,
    netAreaSqM: Number((netAreaSqMm / 1_000_000).toFixed(5)),
    cuttingAreaSqM: Number((cuttingAreaSqMm / 1_000_000).toFixed(5)),
    perimeterMm: polygonPerimeterMm(cuttingOutlineMm),
    shrinkageCompensationPct: {
      lengthPct: fabric.lengthShrinkagePct,
      widthPct: fabric.widthShrinkagePct,
    },
    stretchCompensationPct: {
      lengthPct: fabric.lengthStretchPct,
      widthPct: fabric.widthStretchPct,
    },
    maturityStatus,
    sourceEngine,
    notes: recipe.notes,
  };
}

/**
 * Generates all modular CAD pattern pieces for a single garment size in mm.
 */
export function generatePatternSetForSizeMm(params: {
  template: UniversalGarmentTemplate;
  extraction: MeasurementExtractionResult;
  size: string;
  fabrics: FabricGroupSpec[];
  maturityStatus: EngineeringMaturityStatus;
  sourceEngine?: UniversalPatternPieceMm['sourceEngine'];
  manualAdjustments?: PatternManualAdjustment[];
}): UniversalPatternPieceMm[] {
  const {
    template,
    extraction,
    size,
    fabrics,
    maturityStatus,
    sourceEngine = 'Parametric-Math',
    manualAdjustments = [],
  } = params;

  const geom = resolveGeometryParamsMm(extraction, template, size, template.department);

  return template.components.map((recipe, idx) => {
    if(template.id==='cargo_pant'||template.id==='cargo_shorts'){
      // Dimensions in mm by size. Add seam allowances once before fabric compensation.
      const dim=(code:string)=>{
        const spec=template.defaultPomsCm.find(p=>p.code===code)!;
        const row=extraction.rows.find(r=>r.description.trim().toLowerCase()===spec.description.toLowerCase());
        const v=row?.valuesBySize[size];
        if(row && v!=null && v>0) return convertMeasurementToMm(v,row.unit);
        const step=extraction.sizeColumns.indexOf(size)-extraction.sizeColumns.indexOf(extraction.baseSize);
        return (spec.baseValueCm+step*spec.gradeStepCm)*10;
      };
      if(recipe.blockType==='Trouser') recipe={...recipe,hemAllowanceMm:dim('P32')};
      const cut:Record<string,[number,number]>={
        CP:[dim('P19')+dim('P21')+20,dim('P20')+30],
        CFP:[dim('P22')+20,dim('P23')+20],
        BP:[dim('P27')+20,dim('P28')+30],
        BFP:[dim('P29')+20,dim('P30')+20],
        LOOP:[2*dim('P11')+10,dim('P12')+20],
        PB:[dim('P15')+40,dim('P17')+20],
        FY:[dim('P14')+20,dim('P13')+30]
      };
      const rect=cut[recipe.codeSuffix];
      if(rect) recipe={...recipe,rectangle:{widthMm:rect[0],lengthMm:rect[1]}};
    }
    const fabric = resolveComponentFabric(fabrics, recipe);
    const expectedCode = `${template.id.toUpperCase().slice(0, 4)}-${size}-${recipe.codeSuffix}`;
    const adj = manualAdjustments.find(
      (a) => a.pieceCode === expectedCode || a.pieceCode.endsWith(`-${recipe.codeSuffix}`)
    );
    return buildBlockGeometryMm({
      recipe,
      pieceIndex: idx,
      geom,
      fabric,
      template,
      maturityStatus,
      sourceEngine,
      manualAdj: adj,
    });
  });
}

/**
 * Validates closed contours, positive geometry areas, seam allowance margins,
 * and seam-to-seam length compatibility across mating pattern pieces.
 */
export function validatePatternGeometryAndSeams(
  pieces: UniversalPatternPieceMm[],
  missingMeasurements: string[]
): PatternValidationReport {
  const seamIssues: SeamCompatibilityIssue[] = [];
  const geometryIssues: string[] = [];

  for (const p of pieces) {
    if (p.cuttingOutlineMm.length < 3) {
      geometryIssues.push(`${p.code} (${p.name}) does not have a closed polygon contour.`);
    }
    if (p.cuttingAreaSqM <= 0 || p.netAreaSqM <= 0) {
      geometryIssues.push(`${p.code} (${p.name}) has zero or invalid surface area.`);
    }
    if (p.cuttingAreaSqM <= p.netAreaSqM && p.seamAllowanceMm > 0) {
      geometryIssues.push(`${p.code} (${p.name}) seam allowance inset failed to stay inside cutting boundary.`);
    }
  }

  // Seam compatibility checks for upper-body garments
  const front = pieces.find((p) => p.blockType === 'FrontBody' || p.blockType === 'Bodice' || p.blockType === 'Dress');
  const back = pieces.find((p) => p.blockType === 'BackBody');
  const sleeve = pieces.find((p) => p.blockType === 'Sleeve');

  if (front && back) {
    const sideDelta = Math.abs(front.heightMm - back.heightMm);
    const allowedDelta = front.notes?.toLowerCase().includes('drop') || back.notes?.toLowerCase().includes('drop') ? 35 : 8;
    if (sideDelta > allowedDelta) {
      seamIssues.push({
        severity: 'warning',
        pieceA: front.code,
        pieceB: back.code,
        seamName: 'Side Seam Height Balance',
        lengthAMm: front.heightMm,
        lengthBMm: back.heightMm,
        deltaMm: Number(sideDelta.toFixed(1)),
        message: `Front (${front.heightMm}mm) vs Back (${back.heightMm}mm) height difference is ${sideDelta.toFixed(1)}mm.`,
      });
    }
  }

  if (front && sleeve) {
    // Verify sleeve bicep / cap reasonably matches body armhole
    if (sleeve.widthMm < 120) {
      seamIssues.push({
        severity: 'error',
        pieceA: sleeve.code,
        pieceB: front.code,
        seamName: 'Sleeve Bicep vs Armhole',
        lengthAMm: sleeve.widthMm,
        lengthBMm: front.heightMm,
        deltaMm: 0,
        message: `Sleeve width (${sleeve.widthMm}mm) is abnormally narrow for armhole attachment.`,
      });
    }
  }

  // Seam compatibility check for lower-body garments
  const frontLeg = pieces.find((p) => p.blockType === 'Trouser' && p.name.toLowerCase().includes('front'));
  const backLeg = pieces.find((p) => p.blockType === 'Trouser' && p.name.toLowerCase().includes('back'));
  if (frontLeg && backLeg) {
    // Back leg rises higher in seat, so compare outseam delta safely
    const diff = Math.abs(backLeg.heightMm - frontLeg.heightMm);
    if (diff > 150) {
      seamIssues.push({
        severity: 'error',
        pieceA: frontLeg.code,
        pieceB: backLeg.code,
        seamName: 'Front vs Back Leg Rise/Inseam Balance',
        lengthAMm: frontLeg.heightMm,
        lengthBMm: backLeg.heightMm,
        deltaMm: Number(diff.toFixed(1)),
        message: `Front leg (${frontLeg.heightMm}mm) and Back leg (${backLeg.heightMm}mm) height differential exceeds 150mm.`,
      });
    }
  }

  const hasBlockingError =
    geometryIssues.length > 0 ||
    missingMeasurements.length > 0 ||
    seamIssues.some((s) => s.severity === 'error');

  return {
    isValid: geometryIssues.length === 0 && !seamIssues.some((s) => s.severity === 'error'),
    canApproveForProduction: !hasBlockingError,
    seamIssues,
    geometryIssues,
    missingMeasurements,
    statusRecommendation: hasBlockingError ? 'Draft' : 'Validated',
  };
}
