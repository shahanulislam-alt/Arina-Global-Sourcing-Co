// Universal Apparel CAD, Grading, Marker & Consumption Types
// Internal geometric coordinate unit: millimetres (mm)

export type EngineeringMaturityStatus =
  | 'Draft'
  | 'Estimated'
  | 'Validated'
  | 'Production-Approved';

export type DepartmentDivision =
  | 'Menswear'
  | 'Ladieswear'
  | 'Kidswear'
  | 'Babywear'
  | 'Unisex';

export type SizeDomainType =
  | 'Alpha (XS-6XL)'
  | 'Numeric (28-46)'
  | 'UK'
  | 'EU'
  | 'US'
  | 'Kidswear (Age)'
  | 'Babywear (Months)'
  | 'Custom';

export type UniversalProductFamily =
  | 'Circular Knit'
  | 'Light Woven'
  | 'Heavy Woven'
  | 'Denim'
  | 'Outerwear'
  | 'Tailoring'
  | 'Activewear'
  | 'Sportswear'
  | 'Swimwear'
  | 'Underwear'
  | 'Lingerie'
  | 'Sleepwear'
  | 'Kidswear'
  | 'Babywear'
  | 'Flat Knit & Sweater'
  | 'Multi-Fabric Garment';

export type PatternBlockLibraryType =
  | 'Bodice'
  | 'FrontBody'
  | 'BackBody'
  | 'Sleeve'
  | 'Collar'
  | 'Hood'
  | 'Trouser'
  | 'Skirt'
  | 'Dress'
  | 'Pocket'
  | 'Placket'
  | 'Waistband'
  | 'Cuff'
  | 'Lining'
  | 'Interlining'
  | 'Tailoring'
  | 'Gusset'
  | 'Yoke'
  | 'Custom';

export type FabricRole =
  | 'Shell'
  | 'Rib'
  | 'Collar & Cuff'
  | 'Flat-Knit Rib'
  | 'Collar'
  | 'Cuff'
  | 'Lining'
  | 'Pocketing'
  | 'Contrast'
  | 'Padding'
  | 'Interlining';

export type MirroredComponentRule =
  | 'Single'
  | 'Pair_LR'
  | 'OnFold_Half'
  | 'OnFold_Full';

export interface Point2DMm {
  x: number;
  y: number;
}

export interface NotchMm {
  id: string;
  type: 'single' | 'double' | 'center' | 't-notch';
  position: Point2DMm;
  angleDeg: number;
  label: string;
}

export interface FoldLineMm {
  id: string;
  start: Point2DMm;
  end: Point2DMm;
  label: string;
}

export interface DrillPointMm {
  id: string;
  position: Point2DMm;
  diameterMm: number;
  label: string;
}

export interface DartDefinitionMm {
  id: string;
  apex: Point2DMm;
  legStart: Point2DMm;
  legEnd: Point2DMm;
  label: string;
}

export interface InternalLineMm {
  id: string;
  kind: 'construction' | 'placement' | 'roll-line' | 'pleat' | 'gather' | 'button-line';
  points: Point2DMm[];
  label: string;
}

export interface GrainlineMm {
  start: Point2DMm;
  end: Point2DMm;
  angleDeg: number;
  allow90Rotation?: boolean;
}

export interface PatternManualAdjustment {
  pieceCode: string;
  lengthDeltaMm: number;
  widthDeltaMm: number;
  seamAllowanceMm?: number;
  hemAllowanceMm?: number;
  rotationLock?: 'auto' | '0-only' | '0-180';
  fabricGroupId?: string;
}

export interface UniversalPatternPieceMm {
  developmentOnly?: boolean;
  id: string;
  code: string;
  name: string;
  blockType: PatternBlockLibraryType;
  size: string;
  fabricGroupId: string;
  fabricRole: FabricRole;
  cuttingQuantity: number;
  mirroredRule: MirroredComponentRule;
  /** Closed outer cutting perimeter in mm */
  cuttingOutlineMm: Point2DMm[];
  /** Net stitching line inside seam/hem allowance in mm */
  stitchingLineMm: Point2DMm[];
  seamAllowanceMm: number;
  hemAllowanceMm: number;
  grainline: GrainlineMm;
  notches: NotchMm[];
  foldLines: FoldLineMm[];
  drillPoints: DrillPointMm[];
  darts: DartDefinitionMm[];
  internalLines: InternalLineMm[];
  widthMm: number;
  heightMm: number;
  netAreaSqM: number;
  cuttingAreaSqM: number;
  perimeterMm: number;
  shrinkageCompensationPct: { lengthPct: number; widthPct: number };
  stretchCompensationPct: { lengthPct: number; widthPct: number };
  maturityStatus: EngineeringMaturityStatus;
  sourceEngine: 'Parametric-Math' | 'FreeSewing-Core' | 'SewFormer-Draft' | 'Imported-CAD';
  notes?: string;
}

export interface SeamCompatibilityIssue {
  severity: 'error' | 'warning';
  pieceA: string;
  pieceB: string;
  seamName: string;
  lengthAMm: number;
  lengthBMm: number;
  deltaMm: number;
  message: string;
}

export interface PatternValidationReport {
  isValid: boolean;
  canApproveForProduction: boolean;
  seamIssues: SeamCompatibilityIssue[];
  geometryIssues: string[];
  missingMeasurements: string[];
  statusRecommendation: EngineeringMaturityStatus;
}

export interface GarmentVisionImageInput {
  id: string;
  angle: 'Front' | 'Back' | 'Side' | 'Internal' | 'Technical Flat' | 'Tech Pack Page';
  fileName: string;
  mimeType: string;
  dataUrl?: string;
  widthPx?: number;
  heightPx?: number;
}

export interface VisionFeaturePrediction {
  feature: string;
  value: string;
  confidence: number; // 0 to 1
  uncertainOrHidden: boolean;
  note?: string;
}

export interface GarmentConstructionSpec {
  sourceImagesCount: number;
  analyzerMode: 'OpenCV+Deterministic' | 'OpenCV+GeminiVision' | 'SewFormer-Research-Adapter';
  productFamily: UniversalProductFamily;
  department: DepartmentDivision;
  garmentTypeName: string;
  silhouetteAndFit: string;
  necklineAndCollar: string;
  sleeveTypeAndShape: string;
  shoulderConstruction: string;
  frontBackPanels: string;
  sidePanels: string;
  yokeAndGussets: string;
  pocketsAndBags: string;
  placketsAndClosures: string;
  cuffsAndWaistbands: string;
  hoods: string;
  dartsPleatsGathers: string;
  liningsAndInterlinings: string;
  ribComponents: string;
  contrastFabricPanels: string;
  visibleStitchingAndSeams: string;
  overallConfidence: number;
  features: VisionFeaturePrediction[];
  proposedComponents: Array<{
    code: string;
    name: string;
    blockType: PatternBlockLibraryType;
    fabricRole: FabricRole;
    cuttingQuantity: number;
    mirroredRule: MirroredComponentRule;
    confidence: number;
    requiresConfirmation: boolean;
    reason?: string;
  }>;
  hiddenOrUncertainFlags: string[];
  unscaledImageWarning: string;
  imageDiagnostics?: {
    aspectRatio: number;
    edgeDensityScore: number;
    symmetryScore: number;
    contrastZonesDetected: number;
  };
}

export type MeasurementBasis = 'Finished Garment' | 'Body Measurement';

export type CanonicalGeometryParam =
  | 'halfChestMm'
  | 'bodyLengthHpsMm'
  | 'backLengthCbMm'
  | 'acrossShoulderMm'
  | 'shoulderSlopeMm'
  | 'armholeStraightMm'
  | 'sleeveLengthMm'
  | 'bicepWidthMm'
  | 'sleeveOpeningMm'
  | 'neckWidthMm'
  | 'frontNeckDropMm'
  | 'backNeckDropMm'
  | 'collarLengthMm'
  | 'collarHeightMm'
  | 'bottomHemWidthMm'
  | 'waistHalfMm'
  | 'hipHalfMm'
  | 'thighHalfMm'
  | 'kneeHalfMm'
  | 'legOpeningHalfMm'
  | 'inseamMm'
  | 'outseamMm'
  | 'frontRiseMm'
  | 'backRiseMm'
  | 'skirtLengthMm'
  | 'dressLengthMm'
  | 'hoodHeightMm'
  | 'hoodDepthMm'
  | 'pocketWidthMm'
  | 'pocketHeightMm'
  | 'placketLengthMm'
  | 'placketWidthMm'
  | 'waistbandHeightMm'
  | 'cuffHeightMm'
  | 'acrossFrontMm'
  | 'acrossBackMm'
  | 'collarPointMm'
  | 'topButtonPositionMm'
  | 'buttonSpacingMm'
  | 'stripeWidthMm'
  | 'stripeInsetMm'
  | 'hemTurnbackMm'
  | 'unmapped';

export interface ExtractedPomRow {
  measurementMethod?: string;
  id: string;
  code: string;
  description: string;
  unit: 'mm' | 'cm' | 'inches';
  tolerancePlus: number;
  toleranceMinus: number;
  measurementBasis: MeasurementBasis;
  mappedParam: CanonicalGeometryParam;
  mappingConfidence: number;
  valuesBySize: Record<string, number | null>;
  rawValuesBySize: Record<string, string>;
  sourceSheetOrPage: string;
  isVerified: boolean;
  notes?: string;
}

export interface MeasurementExtractionResult {
  sourceFileName: string;
  sourceFormat: 'XLSX' | 'XLS' | 'CSV' | 'PDF' | 'OCR-Image' | 'Pasted';
  sheetsOrPagesProcessed: string[];
  detectedUnit: 'mm' | 'cm' | 'inches';
  measurementBasis: MeasurementBasis;
  sizeColumns: string[];
  baseSize: string;
  sizeDomain: SizeDomainType;
  department: DepartmentDivision;
  rows: ExtractedPomRow[];
  missingCriticalParams: Array<{
    param: CanonicalGeometryParam;
    label: string;
    reason: string;
  }>;
  extractionWarnings: string[];
  ocrConfidence?: number;
}

export interface FabricGroupSpec {
  id: string;
  role: FabricRole;
  fabrication: string;
  composition: string;
  gsm: number;
  nominalWidthInches: number;
  usableWidthInches: number;
  constructionType: 'Open-Width' | 'Tubular';
  /** For tubular knit, circumference = 2 * tubular lay width */
  tubularCircumferenceInches?: number;
  lengthShrinkagePct: number;
  widthShrinkagePct: number;
  lengthStretchPct: number;
  widthStretchPct: number;
  grainDirection: 'Warp/Lengthwise' | 'Weft/Crosswise' | 'Bias';
  napDirection: 'None (Two-Way 0/180)' | 'One-Way (0 Only)';
  stripeRepeatMm: number;
  checkRepeatMm: number;
  cuttingClearanceMm: number;
  endLossAllowanceMm: number;
  /** Separate process wastage applied after marker math (no double counting) */
  processWastagePct: {
    knittingOrWeavingPct: number;
    dyeingFinishingPct: number;
    cuttingRoomEndRemnantPct: number;
  };
  priceUnit: 'kg' | 'metre' | 'yard' | 'set';
  priceUSD: number;
}

export interface PlacedPolygonInstanceMm {
  instanceId: string;
  pieceId: string;
  pieceCode: string;
  pieceName: string;
  size: string;
  fabricGroupId: string;
  mirroredRule: MirroredComponentRule;
  xMm: number;
  yMm: number;
  widthMm: number;
  heightMm: number;
  rotationDeg: number;
  flippedX: boolean;
  cuttingOutlineMm: Point2DMm[];
  stitchingLineMm: Point2DMm[];
  grainlineMm: { start: Point2DMm; end: Point2DMm };
  cuttingAreaSqM: number;
  colorHex: string;
}

export interface CandidateMarkerEvaluation {
  strategyName: string;
  markerLengthMm: number;
  markerEfficiencyPct: number;
  unplacedCount: number;
  hasOverlap: boolean;
}

export interface FabricMarkerResultMm {
  markerId: string;
  fabricGroupId: string;
  fabricRole: FabricRole;
  fabrication: string;
  constructionType: 'Open-Width' | 'Tubular';
  nominalWidthInches: number;
  usableWidthInches: number;
  usableWidthMm: number;
  effectiveSpreadWidthMm: number;
  markerLengthMm: number;
  markerLengthMeters: number;
  markerLengthYards: number;
  markerAreaSqMeters: number;
  totalPiecesCuttingAreaSqMeters: number;
  markerEfficiencyPct: number;
  markerWastagePct: number;
  completeGarmentsInMarker: number;
  totalPiecesPlaced: number;
  placedPieces: PlacedPolygonInstanceMm[];
  unplacedPieces: Array<{ pieceCode: string; pieceName: string; size: string; reason: string }>;
  overlapVerifiedZero: boolean;
  quantityVerifiedExact: boolean;
  selectedStrategy: string;
  candidatesEvaluated: CandidateMarkerEvaluation[];
}

export interface FabricGroupConsumptionResult {
  fabricGroupId: string;
  fabricRole: FabricRole;
  fabrication: string;
  gsm: number;
  constructionType: 'Open-Width' | 'Tubular';
  usableWidthMeters: number;
  markerLengthMeters: number;
  completeGarmentsInMarker: number;
  markerEfficiencyPct: number;
  markerWastagePct: number;
  netMetresPerPc: number;
  netMetresPerDzn: number;
  netYardsPerPc: number;
  netYardsPerDzn: number;
  netKgPerPc: number;
  netKgPerDzn: number;
  additionalProcessWastagePct: number;
  grossMetresPerPc: number;
  grossMetresPerDzn: number;
  grossYardsPerPc: number;
  grossYardsPerDzn: number;
  grossKgPerPc: number;
  grossKgPerDzn: number;
  fabricCostPerPcUSD: number;
  fabricCostPerDznUSD: number;
  totalOrderNetKg: number;
  totalOrderGrossKg: number;
  totalOrderGrossMetres: number;
  totalOrderGrossYards: number;
  totalOrderCostUSD: number;
}

export interface WidthComparisonOption {
  nominalWidthInches: number;
  usableWidthInches: number;
  markerLengthMeters: number;
  markerEfficiencyPct: number;
  grossKgPerPc: number;
  grossYardsPerPc: number;
  costPerPcUSD: number;
  totalOrderCostUSD: number;
  isFeasible: boolean;
  isRecommendedLowestCost: boolean;
}

export interface SweaterYarnConsumptionSummary {
  gauge: string;
  yarnCount: string;
  yarnComposition: string;
  walesPerCm: number;
  coursesPerCm: number;
  netYarnGramsPerPc: number;
  knittingWastagePct: number;
  linkingWastagePct: number;
  grossYarnGramsPerPc: number;
  grossKgPerPc: number;
  grossKgPerDzn: number;
  grossLbsPerDzn: number;
  yarnPricePerKgUSD: number;
  yarnCostPerPcUSD: number;
  totalOrderYarnKg: number;
  totalOrderYarnCostUSD: number;
  panels: Array<{
    panelName: string;
    widthMm: number;
    lengthMm: number;
    courses: number;
    wales: number;
    netGrams: number;
  }>;
}

export interface UniversalCadPipelineResult {
  developmentEstimate?: import('./barrelDevelopment').BarrelDevelopmentEstimate;
  piecePlan?: import('./piecePlan').PiecePlan;
  projectId: string;
  generatedAt: string;
  maturityStatus: EngineeringMaturityStatus;
  styleMeta: {
    buyerName: string;
    styleNumber: string;
    productDescription: string;
    department: DepartmentDivision;
    season: string;
    productFamily: UniversalProductFamily;
    templateId: string;
    orderQuantity: number;
    primaryImageDataUrl?: string;
  };
  visionSpec: GarmentConstructionSpec | null;
  measurementExtraction: MeasurementExtractionResult;
  gradedPatternsBySize: Record<string, UniversalPatternPieceMm[]>;
  validationReport: PatternValidationReport;
  fabrics: FabricGroupSpec[];
  sizeRatios: Record<string, number>;
  markersByFabric: FabricMarkerResultMm[];
  consumptionByFabric: FabricGroupConsumptionResult[];
  widthComparisonForShell: WidthComparisonOption[];
  sweaterYarnSummary?: SweaterYarnConsumptionSummary;
  totals: {
    netKgPerPc: number;
    netKgPerDzn: number;
    grossKgPerPc: number;
    grossKgPerDzn: number;
    grossMetresPerPc: number;
    grossMetresPerDzn: number;
    grossYardsPerPc: number;
    grossYardsPerDzn: number;
    totalFabricCostPerPcUSD: number;
    totalFabricCostPerDznUSD: number;
    totalOrderCostUSD: number;
  };
  pipelineSteps: Array<{
    step: number;
    name: string;
    status: 'completed' | 'blocked' | 'skipped' | 'warning';
    detail: string;
  }>;
  blockedReason?: string;
}
