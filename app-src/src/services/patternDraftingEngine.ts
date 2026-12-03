// Real 2D CAD Pattern Drafting Engine
// Computes exact 2D vector polygons from garment measurement specifications

export interface Point2D {
  x: number;
  y: number;
}

export interface Notch {
  id: string;
  type: 'single' | 'double' | 'center';
  position: Point2D;
  angleDeg: number;
  label: string;
}

export interface Grainline {
  start: Point2D;
  end: Point2D;
  angleDeg: number;
}

export interface VectorPatternPiece {
  id: string;
  code: string;
  name: string;
  category: 'Front Body' | 'Back Body' | 'Sleeve' | 'Neck Rib' | 'Pocket' | 'Collar';
  size: 'XS' | 'S' | 'M' | 'L' | 'XL' | 'XXL';
  cutQuantity: number;
  points: Point2D[]; // in cm
  seamAllowanceCm: number;
  grainline: Grainline;
  notches: Notch[];
  widthCm: number;
  heightCm: number;
  areaSqMeters: number;
  perimeterCm: number;
  revision: string;
  status: 'Draft' | 'Technician Approved';
  approvedBy?: string;
  approvalDate?: string;
  shrinkageAdjusted: boolean;
}

export interface MeasurementInputs {
  bodyLengthHps: number; // cm
  halfChestWidth: number; // cm
  acrossShoulder: number; // cm
  sleeveLength: number; // cm
  armholeStraight: number; // cm
  neckWidth: number; // cm
  frontNeckDrop: number; // cm
  backNeckDrop: number; // cm
  bottomHemWidth: number; // cm
  sleeveOpeningWidth: number; // cm
  unit: 'cm' | 'inches';
  shrinkageLengthPct: number; // e.g. -3.0
  shrinkageWidthPct: number; // e.g. -2.0
  seamAllowanceCm: number; // standard 1.0cm
  hemAllowanceCm: number; // standard 2.5cm
}

export const DEFAULT_TSHIRT_MEASUREMENTS_M: MeasurementInputs = {
  bodyLengthHps: 72,
  halfChestWidth: 55,
  acrossShoulder: 46,
  sleeveLength: 24,
  armholeStraight: 25,
  neckWidth: 19.5,
  frontNeckDrop: 8.5,
  backNeckDrop: 2.5,
  bottomHemWidth: 54,
  sleeveOpeningWidth: 18.5,
  unit: 'cm',
  shrinkageLengthPct: -3.0,
  shrinkageWidthPct: -2.0,
  seamAllowanceCm: 1.0,
  hemAllowanceCm: 2.5,
};

// Calculate polygon area using Shoelace formula
export function calculatePolygonAreaSqCm(points: Point2D[]): number {
  let area = 0;
  const n = points.length;
  if (n < 3) return 0;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    area += points[i].x * points[j].y;
    area -= points[j].x * points[i].y;
  }
  return Math.abs(area) / 2;
}

export function calculatePerimeterCm(points: Point2D[]): number {
  let p = 0;
  for (let i = 0; i < points.length; i++) {
    const next = points[(i + 1) % points.length];
    const dx = next.x - points[i].x;
    const dy = next.y - points[i].y;
    p += Math.sqrt(dx * dx + dy * dy);
  }
  return Math.round(p * 10) / 10;
}

export function pointsToSvgPath(points: Point2D[]): string {
  if (points.length === 0) return '';
  return points.map((pt, i) => `${i === 0 ? 'M' : 'L'} ${pt.x.toFixed(2)} ${pt.y.toFixed(2)}`).join(' ') + ' Z';
}

/**
 * Geometric Pattern Drafting Generator for Basic Short-Sleeve T-shirt Block
 */
export function draftTShirtPattern(
  m: MeasurementInputs,
  size: 'XS' | 'S' | 'M' | 'L' | 'XL' | 'XXL' = 'M',
  revision: string = 'Rev 1.0',
  isApproved: boolean = false
): VectorPatternPiece[] {
  // Convert inches to cm if unit is inches
  const factor = m.unit === 'inches' ? 2.54 : 1.0;

  // Shrinkage multipliers (if fabric shrinks 3%, we enlarge pattern by ~3.09%)
  const lenMultiplier = 1 / (1 - Math.abs(m.shrinkageLengthPct) / 100);
  const widthMultiplier = 1 / (1 - Math.abs(m.shrinkageWidthPct) / 100);

  const sa = m.seamAllowanceCm;
  const hemSa = m.hemAllowanceCm;

  // Adjusted dimensions in CM
  const halfChest = m.halfChestWidth * factor * widthMultiplier + sa;
  const bodyLen = m.bodyLengthHps * factor * lenMultiplier + sa + hemSa;
  const halfAcrossShoulder = (m.acrossShoulder * factor * widthMultiplier) / 2 + sa;
  const halfNeckWidth = (m.neckWidth * factor * widthMultiplier) / 2 + sa;
  const frontNeckDrop = m.frontNeckDrop * factor * lenMultiplier;
  const backNeckDrop = m.backNeckDrop * factor * lenMultiplier;
  const shoulderSlope = 4.0 * lenMultiplier; // standard shoulder slope drop in cm
  const armholeDepth = (m.armholeStraight * factor * lenMultiplier) * 0.95;
  const bottomWidth = m.bottomHemWidth * factor * widthMultiplier + sa;

  // 1. FRONT BODY (Drawn on fold / half-block or full symmetrical block)
  // Full symmetrical pattern piece:
  // Origin (0,0) at Center Front Neck Top
  const frontPoints: Point2D[] = [
    // Center Front neck
    { x: halfChest, y: frontNeckDrop },
    // Right neck point
    { x: halfChest + halfNeckWidth, y: 0 },
    // Right shoulder point
    { x: halfChest + halfAcrossShoulder, y: shoulderSlope },
    // Right armhole curve points
    { x: halfChest + halfAcrossShoulder - 1.5, y: shoulderSlope + armholeDepth * 0.4 },
    { x: halfChest + halfAcrossShoulder - 1.0, y: shoulderSlope + armholeDepth * 0.7 },
    { x: halfChest * 2, y: shoulderSlope + armholeDepth }, // Underarm point
    // Right side seam
    { x: halfChest + bottomWidth, y: bodyLen },
    // Bottom hem center
    { x: halfChest, y: bodyLen },
    // Left bottom hem
    { x: halfChest - bottomWidth, y: bodyLen },
    // Left underarm point
    { x: 0, y: shoulderSlope + armholeDepth },
    // Left armhole curve points
    { x: halfChest - halfAcrossShoulder + 1.0, y: shoulderSlope + armholeDepth * 0.7 },
    { x: halfChest - halfAcrossShoulder + 1.5, y: shoulderSlope + armholeDepth * 0.4 },
    // Left shoulder point
    { x: halfChest - halfAcrossShoulder, y: shoulderSlope },
    // Left neck point
    { x: halfChest - halfNeckWidth, y: 0 },
  ];

  const frontAreaCm2 = calculatePolygonAreaSqCm(frontPoints);
  const frontWidth = halfChest * 2;
  const frontHeight = bodyLen;

  const frontPiece: VectorPatternPiece = {
    id: `pat-front-${size}`,
    code: `PAT-TS-${size}-01`,
    name: 'Front Body Panel',
    category: 'Front Body',
    size,
    cutQuantity: 1,
    points: frontPoints,
    seamAllowanceCm: sa,
    grainline: {
      start: { x: halfChest, y: frontNeckDrop + 6 },
      end: { x: halfChest, y: bodyLen - 6 },
      angleDeg: 0,
    },
    notches: [
      {
        id: 'n-front-r',
        type: 'single',
        position: { x: halfChest + halfAcrossShoulder - 1.2, y: shoulderSlope + armholeDepth * 0.55 },
        angleDeg: 0,
        label: 'Front Armhole Notch (Right)',
      },
      {
        id: 'n-front-l',
        type: 'single',
        position: { x: halfChest - halfAcrossShoulder + 1.2, y: shoulderSlope + armholeDepth * 0.55 },
        angleDeg: 0,
        label: 'Front Armhole Notch (Left)',
      },
    ],
    widthCm: Math.round(frontWidth * 10) / 10,
    heightCm: Math.round(frontHeight * 10) / 10,
    areaSqMeters: Math.round((frontAreaCm2 / 10000) * 10000) / 10000,
    perimeterCm: calculatePerimeterCm(frontPoints),
    revision,
    status: isApproved ? 'Technician Approved' : 'Draft',
    approvedBy: isApproved ? 'Engr. M. Rahman (CAD Master)' : undefined,
    approvalDate: isApproved ? new Date().toISOString().slice(0, 10) : undefined,
    shrinkageAdjusted: true,
  };

  // 2. BACK BODY (Shallower neck drop)
  const backPoints: Point2D[] = [
    // Center Back neck
    { x: halfChest, y: backNeckDrop },
    // Right neck point
    { x: halfChest + halfNeckWidth, y: 0 },
    // Right shoulder point
    { x: halfChest + halfAcrossShoulder, y: shoulderSlope },
    // Right armhole curve points (gentler curve than front)
    { x: halfChest + halfAcrossShoulder - 0.8, y: shoulderSlope + armholeDepth * 0.4 },
    { x: halfChest + halfAcrossShoulder - 0.5, y: shoulderSlope + armholeDepth * 0.7 },
    { x: halfChest * 2, y: shoulderSlope + armholeDepth },
    // Right side seam
    { x: halfChest + bottomWidth, y: bodyLen },
    // Bottom hem center
    { x: halfChest, y: bodyLen },
    // Left bottom hem
    { x: halfChest - bottomWidth, y: bodyLen },
    // Left underarm
    { x: 0, y: shoulderSlope + armholeDepth },
    // Left armhole curve points
    { x: halfChest - halfAcrossShoulder + 0.5, y: shoulderSlope + armholeDepth * 0.7 },
    { x: halfChest - halfAcrossShoulder + 0.8, y: shoulderSlope + armholeDepth * 0.4 },
    // Left shoulder point
    { x: halfChest - halfAcrossShoulder, y: shoulderSlope },
    // Left neck point
    { x: halfChest - halfNeckWidth, y: 0 },
  ];

  const backAreaCm2 = calculatePolygonAreaSqCm(backPoints);
  const backPiece: VectorPatternPiece = {
    id: `pat-back-${size}`,
    code: `PAT-TS-${size}-02`,
    name: 'Back Body Panel',
    category: 'Back Body',
    size,
    cutQuantity: 1,
    points: backPoints,
    seamAllowanceCm: sa,
    grainline: {
      start: { x: halfChest, y: backNeckDrop + 6 },
      end: { x: halfChest, y: bodyLen - 6 },
      angleDeg: 0,
    },
    notches: [
      {
        id: 'n-back-r',
        type: 'double',
        position: { x: halfChest + halfAcrossShoulder - 0.7, y: shoulderSlope + armholeDepth * 0.55 },
        angleDeg: 0,
        label: 'Back Armhole Double Notch (Right)',
      },
      {
        id: 'n-back-l',
        type: 'double',
        position: { x: halfChest - halfAcrossShoulder + 0.7, y: shoulderSlope + armholeDepth * 0.55 },
        angleDeg: 0,
        label: 'Back Armhole Double Notch (Left)',
      },
    ],
    widthCm: Math.round(frontWidth * 10) / 10,
    heightCm: Math.round(frontHeight * 10) / 10,
    areaSqMeters: Math.round((backAreaCm2 / 10000) * 10000) / 10000,
    perimeterCm: calculatePerimeterCm(backPoints),
    revision,
    status: isApproved ? 'Technician Approved' : 'Draft',
    approvedBy: isApproved ? 'Engr. M. Rahman (CAD Master)' : undefined,
    approvalDate: isApproved ? new Date().toISOString().slice(0, 10) : undefined,
    shrinkageAdjusted: true,
  };

  // 3. SLEEVE (Cut 2, Left & Right)
  const sleeveLen = m.sleeveLength * factor * lenMultiplier + sa + hemSa;
  const bicepWidth = (m.armholeStraight * factor * 1.55 * widthMultiplier) / 2 + sa; // half bicep
  const capHeight = 13.5 * lenMultiplier; // sleeve crown height
  const halfCuff = (m.sleeveOpeningWidth * factor * widthMultiplier) / 2 + sa;

  const sleevePoints: Point2D[] = [
    // Center sleeve crown
    { x: bicepWidth, y: 0 },
    // Right cap curve
    { x: bicepWidth + bicepWidth * 0.5, y: capHeight * 0.35 },
    { x: bicepWidth * 2, y: capHeight }, // Right underarm point
    // Right underarm seam down to cuff
    { x: bicepWidth + halfCuff, y: sleeveLen },
    // Cuff opening bottom
    { x: bicepWidth - halfCuff, y: sleeveLen },
    // Left underarm point
    { x: 0, y: capHeight },
    // Left cap curve
    { x: bicepWidth * 0.5, y: capHeight * 0.35 },
  ];

  const sleeveAreaCm2 = calculatePolygonAreaSqCm(sleevePoints);
  const sleevePiece: VectorPatternPiece = {
    id: `pat-sleeve-${size}`,
    code: `PAT-TS-${size}-03`,
    name: 'Short Sleeve (Pair)',
    category: 'Sleeve',
    size,
    cutQuantity: 2, // 1 pair
    points: sleevePoints,
    seamAllowanceCm: sa,
    grainline: {
      start: { x: bicepWidth, y: 4 },
      end: { x: bicepWidth, y: sleeveLen - 4 },
      angleDeg: 0,
    },
    notches: [
      {
        id: 'n-sleeve-crown',
        type: 'center',
        position: { x: bicepWidth, y: 0.5 },
        angleDeg: 90,
        label: 'Shoulder Seam Crown Notch',
      },
    ],
    widthCm: Math.round(bicepWidth * 2 * 10) / 10,
    heightCm: Math.round(sleeveLen * 10) / 10,
    areaSqMeters: Math.round((sleeveAreaCm2 / 10000) * 10000) / 10000,
    perimeterCm: calculatePerimeterCm(sleevePoints),
    revision,
    status: isApproved ? 'Technician Approved' : 'Draft',
    approvedBy: isApproved ? 'Engr. M. Rahman (CAD Master)' : undefined,
    approvalDate: isApproved ? new Date().toISOString().slice(0, 10) : undefined,
    shrinkageAdjusted: true,
  };

  // 4. NECK RIB (Cut 1, 1x1 Rib Band)
  // Rib length is 82% of total neckline circumference to provide clean stretch and recovery
  const neckCircumference = (m.neckWidth * 2 + frontNeckDrop * 1.5 + backNeckDrop) * factor;
  const ribLength = neckCircumference * 0.82 + sa * 2;
  const ribHeight = 2.5 * 2 + sa * 2; // Folded 2.5cm visible band + seam allowance

  const ribPoints: Point2D[] = [
    { x: 0, y: 0 },
    { x: ribLength, y: 0 },
    { x: ribLength, y: ribHeight },
    { x: 0, y: ribHeight },
  ];

  const ribAreaCm2 = ribLength * ribHeight;
  const ribPiece: VectorPatternPiece = {
    id: `pat-rib-${size}`,
    code: `PAT-TS-${size}-04`,
    name: '1x1 Rib Neckband',
    category: 'Neck Rib',
    size,
    cutQuantity: 1,
    points: ribPoints,
    seamAllowanceCm: sa,
    grainline: {
      start: { x: 3, y: ribHeight / 2 },
      end: { x: ribLength - 3, y: ribHeight / 2 },
      angleDeg: 90,
    },
    notches: [
      {
        id: 'n-rib-center',
        type: 'center',
        position: { x: ribLength / 2, y: 0.5 },
        angleDeg: 90,
        label: 'Center Front Alignment Notch',
      },
    ],
    widthCm: Math.round(ribLength * 10) / 10,
    heightCm: Math.round(ribHeight * 10) / 10,
    areaSqMeters: Math.round((ribAreaCm2 / 10000) * 10000) / 10000,
    perimeterCm: Math.round((ribLength * 2 + ribHeight * 2) * 10) / 10,
    revision,
    status: isApproved ? 'Technician Approved' : 'Draft',
    approvedBy: isApproved ? 'Engr. M. Rahman (CAD Master)' : undefined,
    approvalDate: isApproved ? new Date().toISOString().slice(0, 10) : undefined,
    shrinkageAdjusted: true,
  };

  return [frontPiece, backPiece, sleevePiece, ribPiece];
}

/**
 * Generates ASTM / AAMA DXF text with actual 2D POLYLINE coordinates
 */
export function exportPiecesToRealDxf(pieces: VectorPatternPiece[]): string {
  const lines: string[] = [
    '0', 'SECTION',
    '2', 'HEADER',
    '9', '$ACADVER',
    '1', 'AC1009',
    '0', 'ENDSEC',
    '0', 'SECTION',
    '2', 'TABLES',
    '0', 'TABLE',
    '2', 'LAYER',
    '70', '2',
    '0', 'LAYER',
    '2', 'PATTERN_OUTLINE',
    '70', '0',
    '62', '7',
    '6', 'CONTINUOUS',
    '0', 'LAYER',
    '2', 'GRAINLINE',
    '70', '0',
    '62', '1',
    '6', 'CONTINUOUS',
    '0', 'ENDTAB',
    '0', 'ENDSEC',
    '0', 'SECTION',
    '2', 'ENTITIES',
  ];

  let offsetX = 0;
  pieces.forEach((piece) => {
    // 1. Text header for piece
    lines.push(
      '0', 'TEXT',
      '8', 'PATTERN_OUTLINE',
      '10', `${offsetX.toFixed(2)}`,
      '20', '-10.00',
      '40', '5.0',
      '1', `${piece.name} [${piece.size}] ${piece.code} QTY:${piece.cutQuantity}`
    );

    // 2. POLYLINE for perimeter
    lines.push(
      '0', 'POLYLINE',
      '8', 'PATTERN_OUTLINE',
      '66', '1',
      '70', '1' // Closed polyline
    );

    piece.points.forEach((pt) => {
      lines.push(
        '0', 'VERTEX',
        '8', 'PATTERN_OUTLINE',
        '10', `${(pt.x + offsetX).toFixed(3)}`,
        '20', `${pt.y.toFixed(3)}`,
        '30', '0.0'
      );
    });

    lines.push('0', 'SEQEND');

    // 3. Grainline LINE
    lines.push(
      '0', 'LINE',
      '8', 'GRAINLINE',
      '10', `${(piece.grainline.start.x + offsetX).toFixed(3)}`,
      '20', `${piece.grainline.start.y.toFixed(3)}`,
      '30', '0.0',
      '11', `${(piece.grainline.end.x + offsetX).toFixed(3)}`,
      '20', `${piece.grainline.end.y.toFixed(3)}`,
      '30', '0.0'
    );

    offsetX += piece.widthCm + 15; // 15cm gap between pieces
  });

  lines.push('0', 'ENDSEC', '0', 'EOF');
  return lines.join('\n');
}
