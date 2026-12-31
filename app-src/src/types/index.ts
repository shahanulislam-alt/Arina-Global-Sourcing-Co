export type NavigationModule =
  | 'overview'
  | 'erp'
  | 'buyers'
  | 'styles'
  | 'fabrics-library'
  | 'yarn-library'
  | 'yarn-fabric-library'
  | 'buyer-presentation'
  | 'presentation-library'
  | 'inquiry-consumption'
  | 'orders'
  | 'ai-studio'
  | 'market-intelligence'
  | 'image-upload'
  | 'measurements'
  | 'universal-cad'
  | 'tech-pack-reader'
  | 'cad-pattern'
  | 'pattern-grading'
  | 'cad-marker'
  | 'ai-fabric-width'
  | 'fabric-consumption'
  | 'sweater-engine'
  | 'quantity-calculator'
  | 'consumption-report'
  | 'bulk-fabric-requirement'
  | 'fob-costing'
  | 'quotation-generator'
  | 'production-plan'
  | 'accessories-status'
  | 'documents'
  | 'inspection-report'
  | 'shipping-documents'
  | 'reports'
  | 'marketing-studio'
  | 'user-access'
  | 'website-presentations'
  | 'product-albums'
  | 'settings'
  | 'key-input';

export type GarmentCategory =
  | 'T-shirt'
  | 'Polo Shirt'
  | 'Woven Shirt'
  | 'Trouser'
  | 'Jeans'
  | 'Jacket'
  | 'Hoodie'
  | 'Sweatshirt'
  | 'Dress'
  | 'Skirt'
  | 'Blazer'
  | 'Knit'
  | 'Woven'
  | 'Denim'
  | 'Outerwear'
  | 'Activewear';

export type SampleStatus = 'Proto' | 'Fit' | 'SMS' | 'PP' | 'Size Set' | 'Production' | 'Approved';

export type DevelopmentStatus =
  | 'Concept'
  | 'Tech Pack In Review'
  | 'Pattern Ready'
  | 'Costing Done'
  | 'Production Ready'
  | 'Dropped';

export type OrderStatus =
  | 'Inquiry'
  | 'Quotation'
  | 'Confirmed'
  | 'Fabric Sourcing'
  | 'Production'
  | 'Quality Inspection'
  | 'Shipment'
  | 'Completed'
  // Backward compatibility aliases
  | 'Proto Sample'
  | 'Costing Pending'
  | 'PO Issued'
  | 'Fabric Booking'
  | 'PP Approved'
  | 'Cutting'
  | 'Sewing'
  | 'Finishing'
  | 'Final Inspection'
  | 'Ex-Factory'
  | 'Shipped';

export type BuyerCategory =
  | 'Fashion Brand'
  | 'Department Store'
  | 'Retailer'
  | 'Buying House'
  | 'Wholesaler'
  | 'Private Label'
  | 'E-Commerce';

export type BuyerStatus = 'Active' | 'Inactive' | 'Lead' | 'Suspended';

export interface Buyer {
  id: string;
  name: string; // Buyer Company Name
  code: string;
  country: string; // Buyer Country
  contactPerson: string;
  email: string;
  phone: string;
  officeAddress?: string;
  headquarters?: string; // alias for officeAddress
  buyerCategory?: BuyerCategory;
  paymentTerms: string;
  currency: 'USD' | 'EUR' | 'GBP' | 'BDT';
  status: BuyerStatus;
  market?: 'USA' | 'UK' | 'EU' | 'Other';
  website?: string;
  productCategories?: string[];
  preferredDepartments?: string[];
  targetRetailPrice?: number;
  targetFOBPrice?: number;
  complianceRequirements?: string;
  qualityRequirements?: string;
  createdAt?: string;
  updatedAt?: string;
  isArchived?: boolean;
  remarks?: string;
  notes?: string; // alias
  incoTerms?: string;
  targetMarginPct?: number;
  activeStylesCount?: number;
  totalOrdersCount?: number;
  totalOrderValueUSD?: number;
  isDemo?: boolean;
}

export interface StyleImage {
  id: string;
  url: string;
  caption?: string;
  isPrimary?: boolean;
  uploadedAt?: string;
}

export interface StyleDocument {
  id: string;
  name: string;
  fileType?: string;
  fileSize?: string;
  uploadedAt?: string;
  url?: string;
}

export interface GarmentStyle {
  id: string;
  buyerId: string;
  buyerName: string;
  styleNumber: string;
  styleDescription?: string;
  styleName: string; // alias
  category: GarmentCategory;
  season: string;
  gender: 'Men' | 'Women' | 'Kids' | 'Unisex';
  fabricComposition: string;
  fabricType?: string;
  fabricDescription?: string;
  fabricGSM?: number;
  gsm?: number; // alias
  sampleStatus: SampleStatus;
  developmentStatus?: DevelopmentStatus;
  targetFOBPrice: number;
  quotedFOBPrice?: number;
  referenceImages?: StyleImage[];
  imageUrl?: string;
  technicalDocuments?: StyleDocument[];
  totalOrderQty?: number;
  leadTimeDays?: number;
  createdAt: string;
  isDemo?: boolean;
}

export interface ColourBreakdown {
  colourName: string;
  hexCode?: string;
  sizeBreakdown: Record<string, number>; // e.g. { 'XS': 500, 'S': 1000, 'M': 1500, 'L': 1000, 'XL': 500, 'XXL': 500 }
  colourQuantity: number; // Stated total for this colour
}

export interface PurchaseOrder {
  id: string;
  buyerId: string;
  buyerName: string;
  orderNumber: string; // PO Number
  poNumber?: string; // alias
  styleId: string;
  styleNumber: string;
  orderDate: string;
  deliveryDate?: string;
  shipmentDate: string;
  totalOrderQuantity: number;
  orderQty?: number; // alias
  sizeRange: string[]; // e.g. ['XS', 'S', 'M', 'L', 'XL', 'XXL']
  colours: ColourBreakdown[];
  unitFOBPrice: number;
  fobPriceUSD?: number; // alias
  currency: 'USD' | 'EUR' | 'GBP' | 'BDT';
  totalOrderValue: number;
  totalAmountUSD?: number; // alias
  status: OrderStatus;
  factoryUnit?: string;
  lineAllocation?: string;
  ppApprovalDate?: string;
  fabricInHouseDate?: string;
  cutDate?: string;
  deliveryPort?: string;
  remarks?: string;
  isDemo?: boolean;
}

export interface PomSpec {
  code: string;
  description: string;
  tol: number; // +/- tolerance in cm
  xs: number;
  s: number;
  m: number;
  l: number;
  xl: number;
  xxl: number;
}

export interface PatternPiece {
  id: string;
  name: string;
  code: string;
  quantity: number;
  seamAllowanceCm: number;
  grainLineAngle: number;
  notchesCount: number;
  areaSqMeters: number;
  svgPath: string;
}

export interface GradingRule {
  pomCode: string;
  description: string;
  baseSize: string;
  dxPerSizeCm: number;
  dyPerSizeCm: number;
}

export interface CadMarkerResult {
  id: string;
  markerCode: string;
  styleNumber: string;
  cadEngine: 'Gerber AccuMark v16' | 'Lectra Modaris V8R3' | 'Optitex PDS' | 'Assyst Bullmer' | 'Native DXF/AAMA';
  engineStatus: 'Connected (Live API)' | 'Imported via DXF/AAMA' | 'Standby';
  fabricWidthInches: number;
  cuttableWidthInches: number;
  markerLengthMeters: number;
  markerEfficiencyPct: number;
  shrinkageAllowancePct: { length: number; width: number };
  bundleRatio: string;
  totalPcsInMarker: number;
  layHeightPlies: number;
  fabricType: string;
  fabricGSM: number;
  calculatedCutWeightKg: number;
  endLossWastePct: number;
  timestamp: string;
  isSimulatedAdapter: boolean;
}

export interface FabricConsumptionCalculation {
  styleNumber: string;
  type: 'Knit' | 'Woven';
  bodyLengthCm: number;
  halfChestCm: number;
  sleeveLengthCm: number;
  allowanceCm: number;
  gsm: number;
  fabricWidthInches: number;
  wastagePct: number;
  consumptionPerDoz: number; // kg for knit, yards for woven
  consumptionPerPc: number;
  fabricCostPerUnit: number; // $/kg or $/yd
  totalFabricCostPerDoz: number;
}

export interface FobCostingSheet {
  /** Set on every save since costs are kept automatically. */
  updatedAt?: string;
  /** Typed values and what they replaced, so the breakdown reopens as it was left. */
  inputs?: import('../services/costingInputs').CostingInputs;
  id: string;
  quoteRef: string;
  styleNumber: string;
  buyerName: string;
  orderQty: number;
  currency: 'USD' | 'EUR' | 'GBP';
  fabricCostPerPc: number;
  trimsCostPerPc: number;
  costOfMakingCMPerPc: number;
  washAndPrintCostPerPc: number;
  commercialAndTestingPerPc: number;
  freightCostPerPc: number;
  factoryMarginPct: number;
  fobUpliftPct?: number;
  fabricWastagePct?: number;
  sizeRatio?: Record<string, number>;
  isEstimate?: boolean;
  calculatedFOBPerPc: number;
  calculatedFOBPerDoz: number;
  status: 'Draft' | 'Sent to Buyer' | 'Approved' | 'Revision Requested';
  // Enhanced CAD & Making Cost Fields
  cadConsumptionPerPc?: number;
  cadConsumptionUnit?: 'kg' | 'yards';
  fabricUnitPrice?: number;
  sewingCostPerPc?: number;
  // Inputs captured when an SMV/CPM result was applied to the itemized CM line.
  smvCm?: {
    productId?: string;
    productName?: string;
    smv: number;
    basis: 'standard' | 'available' | 'daily';
    effectiveCpm: number;
    availableCpm?: number;
    efficiencyPct?: number;
    additionalCmPerPiece: number;
    cmPerPiece: number;
    departmentBreakdown?: import('../services/departmentCmCosting').DepartmentCmBreakdown;
  };
  accessoriesCostPerPc?: number;
  otherCostPerPc?: number;
  printEmbroideryCostPerPc?: number;
  washingCostPerPc?: number;
  commercialCostPerPc?: number;
  commercialCostPct?: number;
  commercialCostBasePerPc?: number;
  totalMakingCostPerPc?: number;
}


export interface BuyerQuotation {
  id: string;
  quotationNumber: string;
  date: string;
  validUntil: string;
  buyerName: string;
  buyerContact: string;
  buyerAddress: string;
  companyName: string;
  companyAddress: string;
  paymentTerms: string;
  incoTerms: string;
  shipmentPort: string;
  moq: number;
  styles: Array<{
    styleNumber: string;
    description: string;
    fabric: string;
    quantity: number;
    fobUnitPrice: number;
    totalUSD: number;
  }>;
  totalAmountUSD: number;
  /** Priced from an estimated development marker; must be shown as indicative. */
  isEstimate?: boolean;
  /** Costing behind this quotation, for the internal and customer sheets. Internal data: never print it on the customer copy. */
  costSheet?: import('../services/fobCostSheet').CostSheetInput;
  specialNotes: string;
  status: 'Pending' | 'Sent' | 'Accepted' | 'Declined';
}

export interface DocumentItem {
  id: string;
  fileName: string;
  fileType: 'Tech Pack' | 'Lab Dip' | 'Test Report' | 'Trim Card' | 'Inspection Certificate' | 'Purchase Order' | 'Shipping Doc';
  styleNumber: string;
  buyerName: string;
  fileSize: string;
  uploadDate: string;
  uploadedBy: string;
  status: 'Verified' | 'Pending Review' | 'Revision Needed';
  downloadUrl?: string;
}

export interface CompanyProfile {
  companyName: string;
  tradeLicense: string;
  bgmeaMemberId: string;
  bkmeaMemberId: string;
  factoryAddress: string;
  officeAddress: string;
  contactEmail: string;
  phone: string;
  certifications: string[];
  defaultCurrency: 'USD' | 'EUR' | 'GBP' | 'BDT';
  cadEngineApiUrl: string;
  cadEngineApiKeyConfigured: boolean;
  cadEngineType: string;
}

// ----------------------------------------------------------------------
// AI Fashion Design Studio Types
// ----------------------------------------------------------------------

export type UploadAngleType =
  | 'Front View'
  | 'Back View'
  | 'Side View'
  | 'Reference Fashion Image'
  | 'Fabric Reference'
  | 'Garment Sample';

export interface GarmentUploadFile {
  id: string;
  name: string;
  type: UploadAngleType;
  fileSize: string;
  previewUrl: string;
  notes?: string;
  uploadedAt: string;
}

export interface GarmentDesignAnalysis {
  category: GarmentCategory;
  silhouette: string;
  neckline: string;
  collar: string;
  sleeveConstruction: string;
  cuffDesign: string;
  pocketDetails: string;
  stitchingDetails: string;
  panelConstruction: string;
  hemConstruction: string;
  fabricAppearance: string;
  printsAndPatterns: string;
  trimsAndAccessories: string;
  colourCombinations: string[];
  designFeatures: string[];
  suggestedGSM: number;
  estimatedSmvMinutes: number;
  lastUpdated: string;
}

export interface OriginalDesignConcept {
  id: string;
  code: string;
  name: string;
  prompt: string;
  conceptDescription: string;
  neckShape: string;
  collar: string;
  sleeve: string;
  bodyShape: string;
  length: string;
  pocketArrangement: string;
  stitching: string;
  panelDesign: string;
  fabricType: string;
  fabricTexture: string;
  colorway: string;
  hexColors: string[];
  prints: string;
  embroidery: string;
  trims: string;
  frontImage: string;
  backImage: string;
  sideImage: string;
  smvMinutes: number;
  estimatedFabricKg: number;
  targetFOBPriceUSD: number;
  approved: boolean;
  createdAt: string;
}

export type VirtualModelGender = 'Men' | 'Women' | 'Children' | 'Adult Fashion Model';
export type VirtualModelProportions = 'Slim / Runway' | 'Athletic / Fit' | 'Standard European' | 'Curvy / Plus' | 'Oversized';
export type VirtualModelPose = 'Standing Front (Neutral)' | 'Quarter Turn (3/4 Angle)' | 'Walking / In Motion' | 'Hands in Pockets' | 'Back Silhouette Focus';
export type VirtualModelBackground = 'Studio Photography (Clean White/Gray)' | 'Outdoor Lifestyle (Urban City Street)' | 'E-commerce Pure Product (White Seamless)' | 'Industrial Minimalist Loft';

export interface VirtualModelRenderSet {
  id: string;
  conceptId: string;
  conceptName: string;
  gender: VirtualModelGender;
  proportions: VirtualModelProportions;
  pose: VirtualModelPose;
  background: VirtualModelBackground;
  frontViewUrl: string;
  backViewUrl: string;
  sideViewUrl: string;
  closeupDetailUrl: string;
  ecommerceViewUrl: string;
  lifestyleViewUrl: string;
  fitDisclaimer: string;
  generatedAt: string;
}

// ----------------------------------------------------------------------
// AI Fashion Market Intelligence Types
// ----------------------------------------------------------------------

export type TargetMarketCountry =
  | 'Bangladesh'
  | 'United Kingdom'
  | 'United States'
  | 'Germany'
  | 'France'
  | 'Italy'
  | 'Spain'
  | 'Japan'
  | 'South Korea'
  | 'Australia';

export type CopyrightSafeRiskLevel = 'Safe / Original' | 'Moderate / Recommend Modifications' | 'High IP Risk / Avoid Distinctive Elements';

export interface MarketResearchRecord {
  id: string;
  sourceUrl: string;
  brandName: string;
  targetMarket: TargetMarketCountry;
  category: GarmentCategory;
  collectionSeason: string;
  observationDate: string;
  observedCharacteristics: {
    silhouette: string;
    fabrication: string;
    dominantColors: string[];
    retailPriceLocal: string;
    retailPriceUSD: number;
    keyTrims: string;
    consumerRating?: string;
  };
  aiRecommendation: string;
  copyrightRiskLevel: CopyrightSafeRiskLevel;
  copyrightAnalysis: string;
  suggestedOriginalTwist: string;
}

// ----------------------------------------------------------------------
// 20-Section Buyer Presentation Types
// ----------------------------------------------------------------------

export interface BuyerPresentationSection {
  sectionNumber: number;
  key: string;
  title: string;
  subtitle: string;
  content: string;
  tags?: string[];
  tableHeaders?: string[];
  tableRows?: string[][];
  visualPlaceholder?: string;
}

export interface BuyerPresentationProject {
  id: string;
  buyerName: string;
  buyerCompany: string;
  season: string;
  collectionTitle: string;
  styleCode: string;
  generatedDate: string;
  status: 'Draft' | 'Finalized' | 'Exported';
  sections: BuyerPresentationSection[];
}

export interface Ss28ProposalProduct {
  id: string;
  division: 'Men' | 'Ladies' | 'Kids';
  productType: 'Knit' | 'Woven' | 'Sweater';
  productName: string;
  styleCode: string;
  inspiredBrand: string;
  brandOrigin: 'United Kingdom' | 'Europe' | 'United States';
  observedSilhouette: string;
  originalAiModification: string;
  ipSafetyStatus: '100% Original IP · Safe' | 'Patent & Trademark Cleared';
  fabricSpecs: string;
  gsmOrGauge: string;
  targetFOBPriceUSD: number;
  moq: number;
  imageUrl?: string;
  pantoneColor: string;
  hexColor: string;
  features: string[];
}

// ----------------------------------------------------------------------
// Sweater and Yarn Weight Engine Types
// ----------------------------------------------------------------------


export type SweaterType =
  | 'Crew Neck Pullover'
  | 'V-Neck Pullover'
  | 'Cardigan (Buttoned)'
  | 'Hooded Sweater'
  | 'Jacquard Pattern Knit'
  | 'Ribbed Turtleneck'
  | 'Full Cardigan Stitch Knit';

export type SweaterGauge = '3GG' | '5GG' | '7GG' | '10GG' | '12GG' | '14GG';

export interface SweaterPanelCalculation {
  panelName: 'Front Body' | 'Back Body' | 'Sleeves (Pair)' | 'Collar / Neck Rib' | 'Bottom Hem Rib' | 'Cuff Ribs (Pair)';
  lengthCm: number;
  widthCm: number;
  totalCourses: number;
  totalWales: number;
  estimatedWeightGrams: number;
}

export interface SweaterCalculationResult {
  id: string;
  styleNumber: string;
  sweaterType: SweaterType;
  gauge: SweaterGauge;
  yarnCount: string; // e.g. "2/28 Nm Acrylic/Cotton", "2/32 Nm Merino Wool"
  yarnComposition: string;
  stitchDensityWalesPerCm: number;
  stitchDensityCoursesPerCm: number;
  panels: SweaterPanelCalculation[];
  netGarmentWeightGrams: number;
  knittingWastagePct: number;
  linkingWastagePct: number;
  totalGrossYarnWeightGrams: number;
  grossWeightKgPerDozen: number;
  yarnCostPerKgUSD: number;
  totalYarnCostPerDozenUSD: number;
  technicianVerified: boolean;
  technicianName?: string;
  verificationNotes?: string;
}

// ----------------------------------------------------------------------
// Validation & Accuracy Rules
// ----------------------------------------------------------------------

export type CalculationValidationStatus =
  | 'AI Initial Estimate'
  | 'CAD Algorithmic Calculation'
  | 'Computed Nesting Marker'
  | 'Garment Technician Verified'
  | 'Production Factory Approved';

// ----------------------------------------------------------------------
// 6-Page Trend & Commercial Style Pitch Presentation Types
// ----------------------------------------------------------------------

export type TargetMarketRegion = 'UK' | 'USA' | 'Europe' | (string & {});
export type PresentationSeason = 'AW27' | 'SS28' | 'AW26' | 'SS27' | (string & {});
export type TargetDivision = 'Ladies' | "Women's" | "Men's" | 'Kids' | 'Unisex' | (string & {});

export interface ColorPaletteItem {
  id: string;
  name: string;
  pantoneCode: string;
  hexCode: string;
  usageRole: 'Core Base' | 'Seasonal Accent' | 'Commercial Neutral' | 'Highlight Trim';
  description: string;
}

export interface StyleColorVariant {
  name: string;
  hexCode: string;
  pantoneCode?: string;
  imageUrl?: string;
}

export interface TrendResearchSource {
  title: string;
  publisher: string;
  publicationDate: string;
  url: string;
  claimSupported: string;
  confidence: 'High' | 'Medium' | 'Low';
}

export interface TrendResearchReport {
  asOfDate: string;
  isDeskHypothesis: boolean;
  cachedTimestamp?: number;
  market: string;
  season: string;
  department: string;
  category: string;
  themeTitle: string;
  buyerRelevance: string;
  macroeconomicDrivers: string;
  consumerLifestyleShifts: string;
  fabricAndKnitDirections: string;
  colorAndPrintDirection: string;
  commercialOpportunity: string;
  risksAndCounterSignals: string;
  sources: TrendResearchSource[];
}

export type ResearchPriority = 'High' | 'Medium' | 'Low' | 'Benchmark';
export type ResearchStatus = 'Idle' | 'Ready' | 'Scanning' | 'Completed' | 'Error';

export interface WebsiteSourceCitation {
  id: string;
  title: string;
  url: string;
  pageType: 'collection' | 'product' | 'runway' | 'lookbook' | 'editorial' | 'general';
  snippet?: string;
  discoveredTrends?: string[];
  accessedAt: string;
}

export interface FashionResearchWebsite {
  id: string;
  name: string;
  url: string;
  countryMarket: string;
  retailSegment: string;
  productCategories: string[];
  researchPriority: ResearchPriority;
  enabled: boolean;
  lastResearchDate?: string;
  researchStatus: ResearchStatus;
  statusMessage?: string;
  sourceCitations: WebsiteSourceCitation[];
  discoveredInsights?: {
    trendingSilhouettes?: string[];
    colorPalette?: string[];
    materialsAndYarns?: string[];
    pricePointObservation?: string;
    keyTakeaway?: string;
  };
  createdAt: string;
  updatedAt: string;
}

export interface WebsiteResearchScanResult {
  success: boolean;
  websiteId: string;
  lastResearchDate: string;
  researchStatus: ResearchStatus;
  statusMessage?: string;
  sourceCitations: WebsiteSourceCitation[];
  discoveredInsights?: {
    trendingSilhouettes?: string[];
    colorPalette?: string[];
    materialsAndYarns?: string[];
    pricePointObservation?: string;
    keyTakeaway?: string;
  };
  error?: string;
}

export interface CommercialStyleSpec {
  styleNumber: string;
  commercialName: string;
  category: string;
  silhouette: string;
  fitLabel?: string;
  detailsSummary?: string;
  sizeRangeLabel?: string;
  standaloneProductImage?: string;
  modelWearingProductImage?: string;
  detailCloseUpTopImage?: string;
  detailCloseUpBottomImage?: string;
  colorVariants?: StyleColorVariant[];
  targetWearer?: string;
  occasion?: string;
  designRationale?: string;
  productionFeasibilityNote?: string;
  stylingAndMerchandisingNotes?: string;
  estimatedFobBand?: string;
  targetMoq?: string;
  estimatedLeadTime?: string;
  technicalFabrication: {
    composition: string;
    fabricWeaveOrKnit: string;
    weightGsmOrGauge: string;
    yarnCountOrFinish: string;
    certifications: string[];
  };
  fitBlockAndSizing: {
    fitBlockName: string;
    sizingScale: string;
    targetMeasurementsSample: string;
    gradingRatioSummary: string;
  };
  keyDetailsAndConstruction: {
    seamAndStitchSpecs: string;
    necklineOrCollar: string;
    sleeveAndCuff: string;
    closureAndHardware: string;
    hemsAndFinishing: string;
    testingAndQualityBenchmarks: string[];
  };
  aiImagePrompts: {
    cleanFlatSketchPrompt: string;
    editorialLifestylePrompt: string;
    detailTopPrompt?: string;
    detailBottomPrompt?: string;
    negativePrompt?: string;
    aspectRatio?: '1:1' | '3:4' | '16:9';
    imageRole?: 'editorial' | 'flat-cad' | 'detail';
  };
}

export interface SlideCustomizationConfig {
  hiddenSlideIds: string[];
  slideOrder: string[];
  editedTitles?: Record<string, string>;
  editedNotes?: Record<string, string>;
}

export interface CommercialTermsEstimate {
  targetCostBand: string;
  estimatedMoq: string;
  leadTimeWindow: string;
  samplingTime: string;
  disclaimer: string;
}

export interface SixPageTrendPresentation {
  id: string;
  metadata: {
    targetMarket: TargetMarketRegion;
    season: PresentationSeason;
    division: TargetDivision;
    productCategory: string;
    deckTitle: string;
    deckSubtitle: string;
    seasonFullLabel?: string;
    headlineTitle?: string;
    seasonBadge?: string;
    tagline?: string;
    styleQuality?: string;
    imageQuality?: string;
    coverHeroModelImage?: string;
    coverSwatchImages?: string[];
    clientTargetProfile: string;
    companyName: string;
    factoryUnits: string;
    leadMerchandiser: string;
    dateGenerated: string;
    confidentiality: string;
    buyerName?: string;
    presentationSize?: '16:9 Widescreen' | 'A4 Landscape';
  };
  trendResearch?: TrendResearchReport;
  moodAndColorDirection: {
    macroeconomicDrivers: string;
    consumerLifestyleShifts: string;
    fabricAndTextileDirections: string;
    colorStoryTitle: string;
    keyTrends?: string[];
    moodBoardImages?: string[];
    palette: ColorPaletteItem[];
  };
  commercialStyles: [CommercialStyleSpec, CommercialStyleSpec, CommercialStyleSpec, CommercialStyleSpec];
  commercialTermsEstimate?: CommercialTermsEstimate;
  slidesConfig?: SlideCustomizationConfig;
}

export interface ProviderStatusReport {
  gemini: {
    configured: boolean;
    keySource: string;
    model: string;
    imageModel: string;
    estimatedTextCostPerCall: number;
    estimatedImageCostPerCall: number;
  };
  openai: {
    configured: boolean;
    keySource: string;
    model: string;
    estimatedTextCostPerCall: number;
  };
  cloudflare: {
    configured: boolean;
    accountId?: string;
    model: string;
  };
  pollinations: {
    available: boolean;
    freeZeroConfig: boolean;
    model: string;
  };
  gamma: {
    configured: boolean;
    supportsDirectApi: boolean;
    exportHandoffAvailable: boolean;
  };
  budget: {
    monthlyBudgetUsd: number;
    monthlySpentUsd: number;
    imagesGeneratedThisMonth: number;
    textCallsThisMonth: number;
  };
}

// ----------------------------------------------------------------------
// Production Plan & Critical Path (Order Placement to Shipment) Types
// ----------------------------------------------------------------------

export type ProductionMilestoneCategory =
  | 'Order & Technical Clearances'
  | 'Sample Approvals'
  | 'Raw Materials & Lab Testing'
  | 'PPM & Cutting'
  | 'Sewing & In-Line QA'
  | 'Washing, Finishing & Packing'
  | 'Final Audit & Inspection'
  | 'Logistics & Ex-Factory';

export type MilestoneStatus = 'Pending' | 'In Progress' | 'Completed' | 'Delayed' | 'Critical';

export interface ProductionMilestone {
  id: string;
  category: ProductionMilestoneCategory;
  name: string;
  description: string;
  plannedDate: string;
  actualDate?: string;
  status: MilestoneStatus;
  varianceDays: number; // positive = delayed, negative = ahead of schedule
  responsibleParty: string; // e.g. 'Lead Merchandiser', 'Fabric Sourcing Dept', 'QA Head', etc.
  remarks?: string;
  isCriticalPath: boolean;
  completionPercentage?: number;
}

export interface DailyProductionLog {
  date: string;
  cuttingTarget: number;
  cuttingActual: number;
  sewingTarget: number;
  sewingActual: number;
  finishingTarget: number;
  finishingActual: number;
  packingTarget: number;
  packingActual: number;
  lineEfficiencyPct: number;
  notes?: string;
}

export interface ProductionPlan {
  id: string;
  orderId: string;
  poNumber: string;
  buyerName: string;
  styleNumber: string;
  styleDescription: string;
  orderQuantity: number;
  unitPriceUSD: number;
  totalOrderValueUSD: number;
  factoryUnit: string;
  lineAllocation: string;
  orderPlacementDate: string;
  exFactoryDate: string;
  totalLeadTimeDays: number;
  templateType: 'Local Fabric (70 Days)' | 'Import Fabric (90 Days)' | 'Standard Knitwear (90 Days)' | 'Woven Outerwear (120 Days)' | 'Fast-Track Repeat (60 Days)' | 'Fully Fashioned Sweater (105 Days)';
  overallStatus: 'On Schedule' | 'At Risk' | 'Delayed' | 'Completed';
  currentStage: ProductionMilestoneCategory;
  progressPercentage: number;
  milestones: ProductionMilestone[];
  dailyLogs: DailyProductionLog[];
  lastUpdated: string;
}

export interface FabricLibraryItem {
  id: string;
  fabricCode: string;
  fabricName: string;
  composition: string;
  fabricType: 'Knit' | 'Woven' | 'Sweater Knit' | 'Denim';
  weightGsm: number;
  cuttableWidthInch: number;
  totalWidthInch: number;
  finishType: string;
  pricePerKgOrMtrUSD: number;
  unit: 'KG' | 'MTR' | 'YDS';
  leadTimeDays: number;
  supplierName: string;
  supplierOrigin: string;
  certifications: string[];
  inStockQty: number;
  notes: string;
  priceCurrency?: string;
  minimumOrderQuantity?: number;
  shrinkageLengthPct?: number;
  shrinkageWidthPct?: number;
  swatchImageDataUrl?: string;
  createdAt?: string;
  updatedAt?: string;
  isArchived?: boolean;
}

export interface YarnLibraryItem {
  id: string;
  yarnCode: string;
  yarnName: string;
  composition: string;
  yarnCount: string;
  spinningSystem: 'Ring Spun' | 'Combed Compact' | 'Open End' | 'Vortex' | 'Worsted';
  colorType: 'Raw White' | 'Solid Dyed' | 'Melange' | 'Slub';
  pricePerKgUSD: number;
  moqKg: number;
  leadTimeDays: number;
  supplierName: string;
  supplierOrigin: string;
  certifications: string[];
  inStockKg: number;
  notes: string;
  priceCurrency?: string;
  priceUnit?: 'KG' | 'LB' | 'OTHER';
  swatchImageDataUrl?: string;
  linkedStyleIds?: string[];
  createdAt?: string;
  updatedAt?: string;
  isArchived?: boolean;
}

export interface BulkFabricBookingItem {
  id: string;
  poNumber: string;
  buyerName: string;
  styleNumber: string;
  orderQuantityPcs: number;
  netConsumptionKgOrMtr: number;
  unit: 'KG' | 'MTR' | 'YDS';
  cuttingWastagePct: number;
  dyeingShrinkagePct: number;
  endBitAllowancePct: number;
  totalFabricRequired: number;
  allocatedInventory: number;
  netBookingRequired: number;
  fabricDescription: string;
  nominatedMill: string;
  bookingStatus: 'Draft' | 'Submitted' | 'PI Received' | 'LC Opened' | 'In-House';
}

export interface QualityInspectionItem {
  id: string;
  poNumber: string;
  styleNumber: string;
  buyerName: string;
  inspectionType: 'Fabric 4-Point System' | 'In-Line Sewing DHU' | 'Pre-Final AQL' | 'Final Buyer Audit';
  standard: 'AQL 1.0' | 'AQL 1.5' | 'AQL 2.5' | 'ASTM D5430';
  lotSizePcs: number;
  sampleSizePcs: number;
  criticalDefects: number;
  majorDefects: number;
  minorDefects: number;
  maxAllowedMajor: number;
  result: 'PASSED' | 'PENDING' | 'REJECTED' | 'RE-INSPECTION';
  inspectorName: string;
  inspectionAgency: string;
  date: string;
  certificateNumber: string;
  remarks: string;
}

export interface ShippingDocumentItem {
  id: string;
  invoiceNumber: string;
  poNumber: string;
  buyerName: string;
  buyerCountry: string;
  destinationPort: string;
  exportStyleNumber: string;
  shipmentQuantityPcs: number;
  cartonCount: number;
  grossWeightKg: number;
  netWeightKg: number;
  cbmTotal: number;
  fobTotalAmountUSD: number;
  forwarderName: string;
  blNumber: string;
  fcrNumber: string;
  shippingBillNumber: string;
  expNumber: string;
  countryOfOriginFormA: string;
  vesselFlightName: string;
  etdDhaka: string;
  etaDestination: string;
  status: 'Drafting' | 'Customs Passed' | 'On Board' | 'Documents Released' | 'Dispatched';
}

export interface VaultUserAccount {
  id: string;
  email: string;
  fullName: string;
  role: string;
  passwordHash: string;
  createdAt: string;
  lastLoginAt: string;
}

export interface StoredPresentationFile {
  id: string;
  title: string;
  fileName: string;
  fileType: 'pdf' | 'pptx' | 'ppt';
  mimeType: string;
  fileSizeBytes: number;
  fileSizeFormatted: string;
  buyerName: string;
  season: string;
  category: string;
  slideCount: number;
  uploadedAt: string;
  uploadedBy: string;
  notes?: string;
  tags?: string[];
  isAiGenerated?: boolean;
  source: 'upload' | 'ai-generator' | 'seeded';
  dataUrl?: string; // Stored base64 / data URL
}

export interface AccessoryStatusItem {
  id: string;
  orderId: string;
  orderNumber: string;
  styleNumber: string;
  buyerName: string;
  accessoryName: string;
  category:
    | 'Labels'
    | 'Thread'
    | 'Buttons & Rivets'
    | 'Zippers'
    | 'Elastic & Tape'
    | 'Interlining'
    | 'Packaging & Polybag'
    | 'Cartons';
  itemSpecification: string;
  supplier: string;
  sourceType: 'Local' | 'Import';
  unit: string; // 'Pcs' | 'Sets' | 'Cones' | 'Yards' | 'Rolls'
  requiredQuantity: number;
  bookedQuantity: number;
  receivedQuantity: number;
  balanceQuantity: number;
  targetInHouseDate: string;
  actualInHouseDate?: string;
  qualityApprovalStatus: 'Approved' | 'Pending Testing' | 'Rejected';
  inHouseStatus: 'Fully In-House' | 'Partial In-House' | 'Pending In-House' | 'Delayed Shortfall';
  chalanNumber?: string;
  remarks?: string;
}

export interface WorkflowStepItem {
  step: number;
  id: NavigationModule;
  title: string;
  shortTitle: string;
  description: string;
  badge: string;
  category: 'Commercial & Pre-Production' | 'CAD & Technical Consumption' | 'Costing & Orders' | 'Production & Execution';
}

export const WORKFLOW_STEPS: WorkflowStepItem[] = [
  {
    step: 1,
    id: 'buyers',
    title: '1. Buyer Registration',
    shortTitle: 'Buyer Registration',
    description: 'Buyer profile, company details, contacts & payment terms',
    badge: 'Step 01',
    category: 'Commercial & Pre-Production',
  },
  {
    step: 2,
    id: 'buyer-presentation',
    title: '2. AI Style Presentation Create',
    shortTitle: 'AI Style Presentation',
    description: 'AI Senior Fashion Designer & Trend Forecaster for UK, USA & EU',
    badge: 'Step 02',
    category: 'Commercial & Pre-Production',
  },
  {
    step: 3,
    id: 'styles',
    title: '3. Style Library',
    shortTitle: 'Style Library',
    description: 'Style Name, item detail, fabrication, specs & attachments',
    badge: 'Step 03',
    category: 'Commercial & Pre-Production',
  },
  {
    step: 4,
    id: 'presentation-library',
    title: '4. Presentation Library',
    shortTitle: 'Presentation Library',
    description: 'Upload and download PDF & PPT presentation files',
    badge: 'Step 04',
    category: 'Commercial & Pre-Production',
  },
  {
    step: 5,
    id: 'yarn-fabric-library',
    title: '5. Yarn & Fabric Library',
    shortTitle: 'Yarn & Fabric Library',
    description: 'Yarn & fabric specifications, price/kg, and mill suppliers',
    badge: 'Step 05',
    category: 'Commercial & Pre-Production',
  },
  {
    step: 6,
    id: 'measurements',
    title: '6. Measurement & CAD Maker',
    shortTitle: 'Measurement & CAD',
    description: 'Auto CAD marker & part-wise multi-fabric consumption',
    badge: 'Step 06',
    category: 'CAD & Technical Consumption',
  },
  {
    step: 7,
    id: 'inquiry-consumption',
    title: '7. Consumption (Knit/Woven/Sweater)',
    shortTitle: 'Inquiry Consumption',
    description: 'Finalize fabric composition & total consumption with cutting wastage',
    badge: 'Step 07',
    category: 'CAD & Technical Consumption',
  },
  {
    step: 8,
    id: 'fob-costing',
    title: '8. Costing (Knit/Woven/Sweater)',
    shortTitle: 'FOB Costing',
    description: 'Formula costing for Knit, Woven & Sweater to generate FOB price',
    badge: 'Step 08',
    category: 'Costing & Orders',
  },
  {
    step: 9,
    id: 'orders',
    title: '9. Order Entry',
    shortTitle: 'Order Entry',
    description: 'Order sheet entry with size-wise & color-wise quantity matrix',
    badge: 'Step 09',
    category: 'Costing & Orders',
  },
  {
    step: 10,
    id: 'production-plan',
    title: '10. Production Plan & T&A',
    shortTitle: 'Production Plan & T&A',
    description: 'Local fabric (70 Days) & Import fabric (90 Days) T&A schedule',
    badge: 'Step 10',
    category: 'Production & Execution',
  },
  {
    step: 11,
    id: 'fabric-consumption',
    title: '11. Production Consumption',
    shortTitle: 'Production Consumption',
    description: 'Actual marker-based production consumption reconciliation',
    badge: 'Step 11',
    category: 'Production & Execution',
  },
  {
    step: 12,
    id: 'bulk-fabric-requirement',
    title: '12. Bulk Fabric Booking',
    shortTitle: 'Bulk Fabric Booking',
    description: 'Bulk fabric requirement booking, shrinkage & roll requisitions',
    badge: 'Step 12',
    category: 'Production & Execution',
  },
  {
    step: 13,
    id: 'accessories-status',
    title: '13. Accessories In-house Status',
    shortTitle: 'Accessories Status',
    description: 'Trim & accessories in-house tracking, received vs shortfall',
    badge: 'Step 13',
    category: 'Production & Execution',
  },
  {
    step: 14,
    id: 'documents',
    title: '14. Documents Repository',
    shortTitle: 'Documents Repository',
    description: 'Central tech pack, test reports, POs & compliance files',
    badge: 'Step 14',
    category: 'Production & Execution',
  },
  {
    step: 15,
    id: 'inspection-report',
    title: '15. Inspection Report',
    shortTitle: 'Inspection Report',
    description: 'Inline, mid & final AQL 2.5/4.0 quality inspection reports',
    badge: 'Step 15',
    category: 'Production & Execution',
  },
  {
    step: 16,
    id: 'shipping-documents',
    title: '16. Shipping Documents',
    shortTitle: 'Shipping Documents',
    description: 'Commercial invoice, packing list, BL & export documentation',
    badge: 'Step 16',
    category: 'Production & Execution',
  },
];

