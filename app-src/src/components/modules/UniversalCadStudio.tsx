import {PieceEditor,PieceReport} from './PieceFabric';
import { ConsumptionSteps } from './ConsumptionSteps';
import { rememberCadStyle } from '../../services/cadStyleIndex';
import { applyReportWastage } from '../../services/cad/reportWastage';
import { STANDARD_WASTAGE_PCT, totalFabricWastagePct, wastageCategoryForTemplate, withFabricWastage } from '../../services/wastagePolicy';
import { getPanelledTrouserPlan } from '../../services/cad/fashionPatternPlan';
import { barrelDevelopmentTemplate } from '../../services/cad/barrelDevelopment';
import { DEVELOPMENT_FOB_KEY, developmentFobHandoff } from '../../services/cad/developmentFobBridge';
import type {PiecePlan} from '../../services/cad/piecePlan';
import { getSessionSecret } from '../../services/sessionSecrets';
import { resolveComponentFabric } from '../../services/cad/parametricBlockEngine';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { storageService } from '../../services/storageService';
import { clearLargeDraft, readLargeDraft, writeLargeDraft } from '../../services/workDrafts';
import { useKeptState } from '../../hooks/useKeptWork';
import { cadStyleKey, validCadStyleKey, completeCadReport, makeCadSnapshot, loadCadSnapshot, saveCadSnapshot, isOutdatedCadSnapshot, predatesWastageStandard, type StyleCadSnapshot } from '../../services/cad/styleCadSnapshot';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clipboard,
  Cpu,
  Download,
  Eye,
  FileSpreadsheet,
  FileText,
  Grid,
  Image as ImageIcon,
  Layers,
  Lock,
  Plus,
  Printer,
  RefreshCw,
  Ruler,
  Scissors,
  ShieldAlert,
  ShieldCheck,
  Sliders,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import { NavigationModule, GarmentStyle } from '../../types';
import { catalogTemplateId, catalogFabricDefaults, catalogReferenceImages, readCatalogChart, saveCatalogChart } from '../../services/cad/catalogCadHandoff';
import {
  CanonicalGeometryParam,
  DepartmentDivision,
  ExtractedPomRow,
  FabricGroupSpec,
  FabricRole,
  GarmentVisionImageInput,
  MeasurementBasis,
  MeasurementExtractionResult,
  PatternManualAdjustment,
  UniversalCadPipelineResult,
  UniversalPatternPieceMm,
  UniversalProductFamily,
} from '../../services/cad/universalCadTypes';
import {
  findTemplateById,
  UNIVERSAL_GARMENT_TEMPLATES,
  UNIVERSAL_PRODUCT_FAMILIES,
} from '../../services/cad/productTaxonomy';
import {
  analyzeGarmentDesignImages,
  resolveCatalogImageDataUrl,
  SEWFORMER_LICENSE_AUDIT,
} from '../../services/cad/garmentVisionAnalyzer';
import {
  repairCustomerChart,
  extractMeasurementChartFile,
  extractMeasurementChartFromText,
  inferSizeDomainAndDepartment,
  mapDescriptionToCanonicalParam,
  validateCriticalMeasurements,
} from '../../services/cad/measurementExtractor';
import { executeUniversalCadPipeline, type RunUniversalPipelineInput } from '../../services/cad/universalPipelineService';
import {
  exportConsumptionExcelWorkbook,
  exportConsumptionReportPdf,
  exportFullScalePatternPdf,
  exportMarkerLayoutPdf,
  exportPatternsToAamaDxf,
  exportPatternsToSvg,
  exportProjectJsonBackup,
  triggerBrowserDownload,
  validateAamaDxfSyntax,
} from '../../services/cad/cadExportService';
import {
  saveStyleConsumptionFromCadResult,
  templateToInitialExtraction,
} from '../../services/styleConsumptionRegistry';

interface UniversalCadStudioProps {
  onNavigate?: (module: NavigationModule) => void;
  catalogStyle?: GarmentStyle;
  cloudBacked?: boolean;
}

type StudioTab = 'vision' | 'measurements' | 'fabrics' | 'patterns' | 'markers' | 'report';

const CANONICAL_PARAM_OPTIONS: Array<{ value: CanonicalGeometryParam; label: string }> = [
  { value: 'halfChestMm', label: '1/2 Chest / Bust Width' },
  { value: 'bodyLengthHpsMm', label: 'Body Length (HPS)' },
  { value: 'backLengthCbMm', label: 'Back Length' },
  { value: 'acrossShoulderMm', label: 'Across Shoulder' },
  { value: 'armholeStraightMm', label: 'Armhole Straight' },
  { value: 'sleeveLengthMm', label: 'Sleeve Length' },
  { value: 'sleeveOpeningMm', label: 'Sleeve Opening' },
  { value: 'neckWidthMm', label: 'Neck Width' },
  { value: 'frontNeckDropMm', label: 'Front Neck Drop' },
  { value: 'backNeckDropMm', label: 'Back Neck Drop' },
  { value: 'collarLengthMm', label: 'Collar Length' },
  { value: 'collarHeightMm', label: 'Collar / Rib Height' },
  { value: 'bottomHemWidthMm', label: 'Bottom Hem Width' },
  { value: 'waistHalfMm', label: '1/2 Waist Width' },
  { value: 'hipHalfMm', label: '1/2 Hip / Seat Width' },
  { value: 'thighHalfMm', label: '1/2 Thigh Width' },
  { value: 'kneeHalfMm', label: '1/2 Knee Width' },
  { value: 'legOpeningHalfMm', label: '1/2 Leg Opening' },
  { value: 'inseamMm', label: 'Inseam' },
  { value: 'frontRiseMm', label: 'Front Rise' },
  { value: 'backRiseMm', label: 'Back Rise' },
  { value: 'dressLengthMm', label: 'Dress Length' },
  { value: 'skirtLengthMm', label: 'Skirt Length' },
  { value: 'hoodHeightMm', label: 'Hood Height' },
  { value: 'hoodDepthMm', label: 'Hood Depth' },
  { value: 'placketLengthMm', label: 'Placket Length' },
  { value: 'waistbandHeightMm', label: 'Waistband Height' },
  { value: 'cuffHeightMm', label: 'Cuff Height' },
  { value: 'shoulderSlopeMm', label: 'Shoulder Slope' },
  { value: 'bicepWidthMm', label: 'Bicep Width' },
  { value: 'outseamMm', label: 'Outseam' },
  { value: 'pocketWidthMm', label: 'Pocket Width' },
  { value: 'pocketHeightMm', label: 'Pocket Height' },
  { value: 'placketWidthMm', label: 'Placket Width' },
  { value: 'acrossFrontMm', label: 'Across front' },
  { value: 'acrossBackMm', label: 'Across back' },
  { value: 'collarPointMm', label: 'Collar point (QC)' },
  { value: 'topButtonPositionMm', label: 'Top button position (QC)' },
  { value: 'buttonSpacingMm', label: 'Button spacing (QC)' },
  { value: 'stripeWidthMm', label: 'Cream stripe width (QC)' },
  { value: 'stripeInsetMm', label: 'Stripe inset (QC)' },
  { value: 'hemTurnbackMm', label: 'Hem turnback (QC)' },
  { value: 'unmapped', label: 'Unmapped (Preserve Only)' },
];

export const UniversalCadStudio: React.FC<UniversalCadStudioProps> = ({ onNavigate, catalogStyle, cloudBacked = true }) => {
  const [savedCatalog] = useState(() => catalogStyle ? readCatalogChart(catalogStyle.id) : null);
  const initialTemplate = findTemplateById(catalogStyle ? (savedCatalog?.templateId || catalogTemplateId(catalogStyle)) : 'tshirt_basic');
  const blankCatalogChart = (templateId: string): MeasurementExtractionResult => {
    const standard = templateToInitialExtraction(templateId);
    return {...standard, sourceFileName:'No customer chart imported',rows:[],
      missingCriticalParams:validateCriticalMeasurements([],standard.baseSize,findTemplateById(templateId).criticalMeasurements),
      extractionWarnings:['Upload the actual customer measurement chart. Standard benchmark measurements are not treated as customer specifications.']};
  };
  const initialChart = useMemo(() => catalogStyle ? (savedCatalog ? repairCustomerChart(savedCatalog.chart,initialTemplate.criticalMeasurements).chart : blankCatalogChart(initialTemplate.id)) : templateToInitialExtraction(initialTemplate.id), [catalogStyle,savedCatalog,initialTemplate.id]);
  const isCatalogStyle = (number: string) => !!catalogStyle && number.trim().toUpperCase()===catalogStyle.styleNumber.trim().toUpperCase();

  const [activeTab, setActiveTab] = useState<StudioTab>('vision');
  const [selectedFamily, setSelectedFamily] = useState<UniversalProductFamily | 'All'>('All');
  const [templateId, setTemplateId] = useState<string>(initialTemplate.id);

  // Style Meta
  const [buyerName, setBuyerName] = useState(catalogStyle?.buyerName || 'H&M Hennes & Mauritz GBC');
  const [styleNumber, setStyleNumber] = useState(catalogStyle?.styleNumber || storageService.getActiveCadStyle() || 'AGS-CAD-2026-TS01');
  const [productDescription, setProductDescription] = useState(catalogStyle?.styleName || catalogStyle?.styleDescription || initialTemplate.name);
  const [season, setSeason] = useState(catalogStyle?.season || 'SS27');
  const [orderQuantity, writeQuantity] = useState<number>(catalogStyle ? (Number(catalogStyle.totalOrderQty) || 0) : 12000);

  // Vision Images & Options
  const [images, setImages] = useState<GarmentVisionImageInput[]>(() => catalogStyle ? catalogReferenceImages(catalogStyle) : []);
  const [selectedAngle, setSelectedAngle] = useState<GarmentVisionImageInput['angle']>('Front');
  const [useSewFormerAdapter, setUseSewFormerAdapter] = useState(false);
  const [preferRemoteVision, setPreferRemoteVision] = useState(false);

  // Measurements
  const [extraction, writeExtraction] = useState<MeasurementExtractionResult>(() =>
    initialChart
  );
  const [pasteText, setPasteText] = useState('');
  const [isPasteOpen, setIsPasteOpen] = useState(false);
  const [newSizeColName, setNewSizeColName] = useState('');
  const [isExtractingFile, setIsExtractingFile] = useState(false);

  // Fabrics & Size Ratios
  const [fabrics, writeFabrics] = useState<FabricGroupSpec[]>(() =>
    catalogStyle ? catalogFabricDefaults(catalogStyle,initialTemplate.defaultFabrics) : structuredClone(initialTemplate.defaultFabrics)
  );
  const [sizeRatios, writeRatios] = useState<Record<string, number>>(() => ({
    ...(savedCatalog ? Object.fromEntries(initialChart.sizeColumns.map(size=>[size,size===initialChart.baseSize?3:1])) : initialTemplate.defaultSizeRatios),
  }));

  // Pattern Master Controls
  const [manualAdjustments, setManualAdjustments] = useState<PatternManualAdjustment[]>([]);
  const [piecePlan,setPiecePlan]=useState<PiecePlan>({assignments:{},extras:[]});
  const [activePatternSizeView, setActivePatternSizeView] = useState<string>(initialChart.baseSize);
  const [patternDisplayMode, setPatternDisplayMode] = useState<'individual' | 'nested'>('individual');
  const [selectedPieceCode, setSelectedPieceCode] = useState<string>('');
  const [approvedByTechnician, setApprovedByTechnician] = useState(false);
  const [constructionConfirmed, setConstructionConfirmed] = useState(false);
  const [compareWidths, setCompareWidths] = useState(true);
  const [developmentMode,setDevelopmentMode] = useState(true);
  const [developmentError,setDevelopmentError] = useState('');

  // Pipeline Output & Status
  const [isRunning, setIsRunning] = useState(false);
  const [rawPipelineResult, setPipelineResult] = useState<UniversalCadPipelineResult | null>(null);
  const [resultStale, setResultStale] = useState(false);
  // Preserve the old geometry preview only while editing manual pattern adjustments. Never export/sync it.
  const calculatedResult = resultStale && activeTab !== 'patterns' ? null : rawPipelineResult;
  // Wastage typed in the report. Applies only to the report it was entered on, until saved.
  const [wastageDraft, setWastageDraft] = useKeptState<{ generatedAt: string; pct: number } | null>('cad-report-wastage', null);
  const activeWastageDraft = calculatedResult && wastageDraft?.generatedAt === calculatedResult.generatedAt ? wastageDraft : null;
  const pipelineResult = useMemo(
    () => calculatedResult && activeWastageDraft ? applyReportWastage(calculatedResult, activeWastageDraft.pct) : calculatedResult,
    [calculatedResult, activeWastageDraft]
  );
  const [savedSnapshot, setSavedSnapshot] = useState<StyleCadSnapshot | null>(null);
  const [pendingSnapshot, setPendingSnapshot] = useState<StyleCadSnapshot | null>(null);
  const [snapshotBusy, setSnapshotBusy] = useState(true);
  const [snapshotError, setSnapshotError] = useState('');
  const loadEpoch = useRef(0);
  const [notice, setNotice] = useState<string | null>(() => catalogStyle ? (savedCatalog ? `Loaded ${catalogStyle.styleNumber} with ${savedCatalog.chart.rows.length} saved customer POMs. Review measurements, ratios and fabric details.` : `Loaded catalog style ${catalogStyle.styleNumber}, its reference images and fabric details. Upload the customer measurement chart in Tab 2; benchmark values are not substituted.`) : null);
  const [dxfAuditResult, setDxfAuditResult] = useState<ReturnType<typeof validateAamaDxfSyntax> | null>(null);
  const jsonBackupInputRef = useRef<HTMLInputElement | null>(null);

  const filteredTemplates = useMemo(() => {
    if (selectedFamily === 'All') return UNIVERSAL_GARMENT_TEMPLATES;
    return UNIVERSAL_GARMENT_TEMPLATES.filter((t) => t.productFamily === selectedFamily);
  }, [selectedFamily]);

  const invalidatePlan=()=>{
    setPipelineResult(null);
    setResultStale(false);
    setPendingSnapshot(null);
    setApprovedByTechnician(false);
    setDxfAuditResult(null);
  };
  const savedForStyle = savedSnapshot && cadStyleKey(savedSnapshot.inputs.styleNumber) === cadStyleKey(styleNumber) ? savedSnapshot : null;
  const savedReportShown = !!savedForStyle && !resultStale && rawPipelineResult?.generatedAt === savedForStyle.report.generatedAt;
  // A report from an earlier calculation engine stays visible but must be recalculated before reuse.
  const savedReportOutdated = savedReportShown && !!savedForStyle && isOutdatedCadSnapshot(savedForStyle);
  const savedReportCurrent = savedReportShown && !savedReportOutdated;
  const currentInputs = (): RunUniversalPipelineInput => ({
    templateId, buyerName, styleNumber, productDescription, season, orderQuantity, images, measurementExtraction: extraction,
    fabrics, sizeRatios, manualAdjustments, piecePlan, developmentMode, useSewFormerResearchAdapter: useSewFormerAdapter,
    preferRemoteVision, compareMultipleWidths: compareWidths,
  });
  // Edits not calculated yet are kept per style, together with the saved report they started from.
  const cadDraftKey = (style: string) => 'cad:' + cadStyleKey(style);
  const draftStyle = useRef('');
  const inputsBaseline = useRef('');
  const inputsKey = JSON.stringify({ ...currentInputs(), images: images.map((i) => [i.id, i.angle, i.fileName, i.dataUrl?.length]) });
  const applyDraftInputs = (input: RunUniversalPipelineInput) => {
    setTemplateId(input.templateId); setBuyerName(input.buyerName); setStyleNumber(input.styleNumber);
    setProductDescription(input.productDescription); setSeason(input.season); writeQuantity(input.orderQuantity);
    setImages(input.images); writeExtraction(input.measurementExtraction); writeFabrics(input.fabrics); writeRatios(input.sizeRatios);
    setManualAdjustments(input.manualAdjustments ?? []); setPiecePlan(input.piecePlan ?? { assignments: {}, extras: [] });
    setUseSewFormerAdapter(!!input.useSewFormerResearchAdapter); setPreferRemoteVision(!!input.preferRemoteVision);
    setCompareWidths(input.compareMultipleWidths ?? true); setDevelopmentMode(input.developmentMode ?? true);
    setActivePatternSizeView(input.measurementExtraction.baseSize);
    rememberCadStyle(input.styleNumber, { sizeRatio: input.sizeRatios });
    invalidatePlan();
    setActiveTab('measurements');
    setNotice(`Your unfinished changes for ${input.styleNumber} are back. Generate to update the consumption, or select Load Saved Report to discard them.`);
  };
  const restoreSavedProject = (saved: StyleCadSnapshot) => {
    const input = saved.inputs;
    const report = saved.report;
    const outdated = isOutdatedCadSnapshot(saved);
    setSelectedFamily('All');
    setTemplateId(input.templateId);
    setBuyerName(input.buyerName);
    setStyleNumber(input.styleNumber);
    setProductDescription(input.productDescription);
    setSeason(input.season);
    writeQuantity(input.orderQuantity);
    setImages(input.images);
    writeExtraction(input.measurementExtraction);
    const savedCategory = wastageCategoryForTemplate(findTemplateById(input.templateId));
    writeFabrics(predatesWastageStandard(saved) ? input.fabrics.map(f => withFabricWastage(f, STANDARD_WASTAGE_PCT[savedCategory])) : input.fabrics);
    writeRatios(input.sizeRatios);
    rememberCadStyle(input.styleNumber, { sizeRatio: input.sizeRatios });
    setManualAdjustments(input.manualAdjustments ?? []);
    setPiecePlan(input.piecePlan ?? {assignments:{},extras:[]});
    setUseSewFormerAdapter(!!input.useSewFormerResearchAdapter);
    setPreferRemoteVision(!!input.preferRemoteVision);
    setApprovedByTechnician(!outdated && report.maturityStatus === 'Production-Approved');
    setConstructionConfirmed(false);
    setCompareWidths(input.compareMultipleWidths ?? true);
    setDevelopmentMode(report.developmentEstimate ? true : (input.developmentMode ?? true));
    setDevelopmentError('');
    const size = report.measurementExtraction.baseSize;
    setActivePatternSizeView(size);
    setSelectedPieceCode(report.gradedPatternsBySize[size]?.[0]?.code || '');
    setDxfAuditResult(null);
    setResultStale(false);
    setPendingSnapshot(null);
    setPipelineResult(report);
    setSavedSnapshot(saved);
    setActiveTab('report');
    storageService.setActiveCadStyle(input.styleNumber);
    setNotice(outdated ? `The saved report for ${input.styleNumber} was calculated with earlier marker or wastage rules, so its consumption is out of date. Select RECALCULATE CONSUMPTION to update it from your saved inputs${predatesWastageStandard(saved) ? ' at the standard wastage for its product category' : ''}.` : `Loaded the saved ${report.developmentEstimate ? 'development estimate' : 'consumption report'} for ${input.styleNumber}. No regeneration required. Select Refresh / Edit Inputs to revise it.`);
  };
  const handleLoadSaved = async (number = styleNumber, confirmDiscard = false) => {
    if (confirmDiscard && !savedReportShown && !window.confirm('Reload the saved report? Unsaved input changes will be discarded if a saved report exists.')) return;
    const epoch = ++loadEpoch.current;
    inputsBaseline.current = '';
    setSnapshotBusy(true);
    setSnapshotError('');
    try {
      const saved = await loadCadSnapshot(number, cloudBacked);
      if (epoch !== loadEpoch.current) return;
      if (saved) {
        restoreSavedProject(saved);
      } else {
        if (savedSnapshot && cadStyleKey(savedSnapshot.inputs.styleNumber) === cadStyleKey(number)) setSavedSnapshot(null);
        setNotice(`No saved consumption report for ${number}. Enter or review the style inputs, then generate once to save the report.`);
      }
      if (confirmDiscard) await clearLargeDraft(cadDraftKey(number));
      else {
        const draft = await readLargeDraft<RunUniversalPipelineInput>(cadDraftKey(number));
        if (epoch !== loadEpoch.current) return;
        // A report saved since then, here or on another computer, is newer than the draft.
        if (draft && draft.base === (saved?.savedAt ?? '')) { applyDraftInputs(draft.value); draftStyle.current = number; }
        else if (draft) void clearLargeDraft(cadDraftKey(number));
      }
    } catch (error) {
      if (epoch === loadEpoch.current) setSnapshotError(error instanceof Error ? error.message : 'Could not load the saved report.');
    } finally {
      if (epoch === loadEpoch.current) setSnapshotBusy(false);
    }
  };
  // Catalogue cards remount the studio per style. Direct refresh restores the last active style number.
  useEffect(() => {
    void handleLoadSaved(styleNumber);
    return () => { loadEpoch.current++; };
  }, []);
  // Keep every edit until it is calculated and saved.
  const flushDraft = useRef<(() => void) | null>(null);
  useEffect(() => {
    if (snapshotBusy) return;
    if (!inputsBaseline.current) { inputsBaseline.current = inputsKey; return; }
    if (inputsBaseline.current === inputsKey || isRunning) return;
    const style = styleNumber.trim(), inputs = currentInputs(), base = savedForStyle?.savedAt ?? '';
    const write = () => {
      flushDraft.current = null;
      if (!style) return;
      // The style number was edited: move the draft rather than leaving one per typed letter.
      if (draftStyle.current && cadStyleKey(draftStyle.current) !== cadStyleKey(style)) void clearLargeDraft(cadDraftKey(draftStyle.current));
      draftStyle.current = style;
      void writeLargeDraft(cadDraftKey(style), inputs, base);
    };
    flushDraft.current = write;
    const timer = setTimeout(write, 100);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [inputsKey, snapshotBusy, isRunning, savedReportShown]);
  useEffect(() => {
    // Other modules, and the next visit, open the style that was being worked on.
    const leave = () => { flushDraft.current?.(); if (draftStyle.current) storageService.setActiveCadStyle(draftStyle.current); };
    window.addEventListener('pagehide', leave);
    return () => { window.removeEventListener('pagehide', leave); leave(); };
  }, []);
  const handleRefreshInputs = () => {
    invalidatePlan();
    setSnapshotError('');
    setActiveTab('measurements');
    setNotice('Edit only the measurements, fabrics, ratios, quantity or other inputs that changed. The last saved report stays intact until successful regeneration and save.');
  };
  const persistGeneratedSnapshot = async (snapshot: StyleCadSnapshot) => {
    setPendingSnapshot(snapshot);
    setSnapshotError('');
    const expected = savedForStyle?.savedAt ?? null;
    try {
      const saved = await saveCadSnapshot(snapshot, expected, cloudBacked);
      setSavedSnapshot(saved);
      setPendingSnapshot(null);
      flushDraft.current = null;
      draftStyle.current = '';
      inputsBaseline.current = '';
      void clearLargeDraft(cadDraftKey(saved.inputs.styleNumber));
      storageService.setActiveCadStyle(saved.inputs.styleNumber);
      if (catalogStyle && isCatalogStyle(saved.inputs.styleNumber)) {
        saveCatalogChart(catalogStyle.id,saved.inputs.templateId,saved.inputs.measurementExtraction);
      }
      if (!saved.report.developmentEstimate) saveStyleConsumptionFromCadResult(saved.report);
      setNotice(`Saved ${saved.report.developmentEstimate ? 'development estimate (not for bulk production)' : 'consumption report'} for ${saved.inputs.styleNumber}. Reopen this style to view it without recalculation.`);
      return true;
    } catch (error) {
      setSnapshotError(error instanceof Error ? error.message : 'Could not save the generated report.');
      setNotice('Calculation completed, but the saved report has not been replaced. Retry saving or download a backup.');
      return false;
    }
  };
  const retrySave = async () => {
    if (!pendingSnapshot || resultStale) return;
    setSnapshotBusy(true);
    try { await persistGeneratedSnapshot(pendingSnapshot); } finally { setSnapshotBusy(false); }
  };
  const setExtraction:typeof writeExtraction=(update)=>{invalidatePlan();writeExtraction(update);};
  const setSizeRatios:typeof writeRatios=(update)=>{invalidatePlan();writeRatios(update);};
  const setOrderQuantity:typeof writeQuantity=(update)=>{invalidatePlan();writeQuantity(update);};
  const setFabrics:typeof writeFabrics=(update)=>{ invalidatePlan(); writeFabrics(update); };
  const activeTemplate = useMemo(() => findTemplateById(templateId), [templateId]);
  const fashionPlan = useMemo(() => getPanelledTrouserPlan(extraction), [extraction]);
  const isDevelopment = !!fashionPlan && developmentMode;
  const fabricWastageRates = [...new Set(fabrics.map(totalFabricWastagePct))];
  const reportWastageRates = pipelineResult ? [...new Set(pipelineResult.fabrics.map(totalFabricWastagePct))] : [];
  const handleReportWastageChange = (pct: number) => {
    if (calculatedResult) setWastageDraft({ generatedAt: calculatedResult.generatedAt, pct });
  };
  /** Saves the wastage entered in the report. Returns the saved report, or null when saving failed. */
  const saveReportWastage = async (): Promise<UniversalCadPipelineResult | null> => {
    const source = pendingSnapshot ?? savedForStyle;
    if (!pipelineResult || !activeWastageDraft || !source || savedReportOutdated) return null;
    const report = { ...pipelineResult, generatedAt: new Date().toISOString() };
    setSnapshotBusy(true);
    try {
      const snapshot = makeCadSnapshot({ ...source.inputs, fabrics: report.fabrics }, report);
      writeFabrics(report.fabrics);
      setPipelineResult(report);
      setWastageDraft(null);
      return await persistGeneratedSnapshot(snapshot) ? report : null;
    } catch (error) {
      setSnapshotError(error instanceof Error ? error.message : 'Could not save the wastage.');
      return null;
    } finally {
      setSnapshotBusy(false);
    }
  };
  const pieceTemplate = fashionPlan ? barrelDevelopmentTemplate(activeTemplate) : activeTemplate;
  const generateLabel = savedReportOutdated ? 'RECALCULATE CONSUMPTION' : savedReportCurrent ? 'VIEW SAVED CONSUMPTION REPORT' : fashionPlan ? (developmentMode ? 'GENERATE DEVELOPMENT MARKER & COSTING' : 'CHECK PRODUCTION REQUIREMENTS') : 'GENERATE CAD, MARKER & CONSUMPTION';
  const developmentSummary = pipelineResult?.developmentEstimate;
  const fashionPanel = fashionPlan && (
    <div className="rounded-xl border border-teal-300 bg-white p-4 space-y-3 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2"><h3 className="font-bold text-teal-900">Fashion Pattern Component Plan — Panelled / Barrel Leg</h3><span className="text-amber-800 font-semibold">Development review · Base {fashionPlan.baseSize}</span></div>
      <p className="text-slate-700">Dedicated panelled / barrel-leg development block detected from the customer chart. Generate quotation-only geometry and markers, or review requirements for production CAD.</p>
      <div className="overflow-x-auto"><table className="w-full text-left text-[11px]"><thead className="bg-slate-100"><tr><th className="p-2">Fashion component</th><th className="p-2">Proposed cut quantity</th><th className="p-2">Pattern requirements</th></tr></thead><tbody>{fashionPlan.components.map(c=><tr key={c.name} className="border-b border-slate-100"><td className="p-2 font-semibold">{c.name}</td><td className="p-2">{c.qty}</td><td className="p-2">{c.note}</td></tr>)}</tbody></table></div>
      <div className="overflow-x-auto"><table className="w-full text-left text-[11px]"><thead className="bg-slate-100"><tr><th className="p-2">POM</th><th className="p-2">Fashion / fit control</th><th className="p-2">Base {fashionPlan.baseSize}</th><th className="p-2">Sizes requiring confirmation</th></tr></thead><tbody>{fashionPlan.controls.map(c=><tr key={c.label} className="border-b border-slate-100"><td className="p-2">{c.code}</td><td className="p-2">{c.label}</td><td className="p-2 font-mono">{c.display}</td><td className="p-2 text-amber-800">{c.pendingSizes.length?c.pendingSizes.join(' / '):'—'}</td></tr>)}</tbody></table></div>
      <div className="grid gap-2 sm:grid-cols-2" role="group" aria-label="CAD generation mode">
        <button type="button" aria-pressed={developmentMode} onClick={()=>{setDevelopmentMode(true);invalidatePlan();setDevelopmentError('');}} className={'rounded-lg border p-3 text-left font-bold '+(developmentMode?'border-teal-600 bg-teal-50 text-teal-900':'border-slate-200')}>Development &amp; FOB Costing <span className="block text-xs font-normal">Estimated pattern, marker and inquiry cost</span></button>
        <button type="button" aria-pressed={!developmentMode} onClick={()=>{setDevelopmentMode(false);invalidatePlan();setDevelopmentError('');}} className={'rounded-lg border p-3 text-left font-bold '+(!developmentMode?'border-amber-500 bg-amber-50 text-amber-900':'border-slate-200')}>Production CAD <span className="block text-xs font-normal">Sample-verified pattern engineering required</span></button>
      </div>
      <p className="rounded bg-amber-50 p-2 text-amber-900">{developmentMode ? 'Development estimates missing panel length/grades and pocket dimensions without changing the buyer chart. Review actual fabric price, width and shrinkage in Tab 3. No production DXF, approval or bulk cutting.' : 'Production block: confirm actual sample, panel length, join curves, elastic construction, grading and pocket placement; seam-trued production geometry is not yet implemented.'}</p>
      {developmentError && <p role="alert" className="rounded bg-rose-50 border border-rose-200 p-3 text-rose-800">{developmentError}</p>}
      {developmentSummary && <div className="space-y-2">
        <h4 className="font-bold text-amber-900">Development assumptions (mm, before seam/shrink allowances)</h4>
        <div className="overflow-x-auto"><table className="w-full text-left text-[11px]"><thead className="bg-slate-100"><tr><th className="p-2">Size</th><th>Panel length</th><th>Top / mid / hem</th><th>Mid from top</th><th>Pocket W × L</th><th>Estimated fields</th></tr></thead>
        <tbody>{developmentSummary.sizes.map(v=><tr key={v.size} className="border-b"><td className="p-2 font-semibold">{v.size}</td><td>{v.panelLengthMm}</td><td>{v.topMm} / {v.midMm} / {v.bottomMm}</td><td>{v.midPositionMm}</td><td>{v.pocketWidthMm} × {v.pocketLengthMm}</td><td className="text-amber-800">{v.estimatedFields.join(', ')||'Supplied dimensions; shape still estimated'}</td></tr>)}</tbody></table></div>
        <ul className="list-disc pl-5 text-slate-700 space-y-1">{developmentSummary.assumptions.map(a=><li key={a}>{a}</li>)}</ul>
      </div>}
    </div>
  );

  const handleSelectTemplate = (nextId: string) => {
    const tpl = findTemplateById(nextId);
    setTemplateId(tpl.id);
    if (!isCatalogStyle(styleNumber) && (styleNumber==='AGS-CAD-2026-TS01' || UNIVERSAL_GARMENT_TEMPLATES.some(t=>styleNumber==='DEV-'+t.id.toUpperCase()) || styleNumber==='CG-01')) {
      setStyleNumber(tpl.id==='cargo_pant'?'CG-01':'DEV-'+tpl.id.toUpperCase());
    }
    setPiecePlan({assignments:{},extras:[]});
    if (!isCatalogStyle(styleNumber)) setProductDescription(tpl.name);
    setFabrics(isCatalogStyle(styleNumber) && catalogStyle ? catalogFabricDefaults(catalogStyle,tpl.defaultFabrics) : structuredClone(tpl.defaultFabrics));
    setExtraction(isCatalogStyle(styleNumber) ? blankCatalogChart(tpl.id) : templateToInitialExtraction(tpl.id));
    setSizeRatios({ ...tpl.defaultSizeRatios });
    setActivePatternSizeView(tpl.defaultBaseSize);
    setManualAdjustments([]);
    setApprovedByTechnician(false);
    setConstructionConfirmed(false);
    setPipelineResult(null);
    setDxfAuditResult(null);
    setNotice(`Loaded template "${tpl.name}" (${tpl.productFamily} · ${tpl.department}). Click GENERATE CAD, MARKER & CONSUMPTION to compute geometry & markers.`);
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    const loaded: GarmentVisionImageInput[] = [];
    for (const file of files) {
      const dataUrl = await new Promise<string>((resolve) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ''));
        reader.readAsDataURL(file);
      });
      loaded.push({
        id: `img-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        angle: selectedAngle,
        fileName: file.name,
        mimeType: file.type || 'image/png',
        dataUrl,
      });
    }
    const nextImgs = [...images, ...loaded];
    invalidatePlan();
    setImages(nextImgs);
    const vision = await analyzeGarmentDesignImages({
      images: nextImgs,
      styleHint: `${styleNumber} ${productDescription}`,
      selectedTemplateId: templateId,
      useSewFormerResearchAdapter: useSewFormerAdapter,
      preferRemoteVision,
    });
    setNotice(
      `Analyzed ${nextImgs.length} garment image(s): ${vision.garmentTypeName} (confidence ${(vision.overallConfidence * 100).toFixed(0)}%).`
    );
    e.target.value = '';
  };

  const applyImportedChart = (chart: MeasurementExtractionResult) => {
    if (!chart.rows.some(row=>Object.values(row.valuesBySize).some(v=>v!=null && v>0))) {
      setNotice('No usable measurements found. Check the size headers and values. The current chart was kept.');
      return false;
    }
    const params=new Set(chart.rows.map(row=>row.mappedParam));
    const pants=params.has('waistHalfMm') && params.has('inseamMm') &&
      (params.has('frontRiseMm') || params.has('backRiseMm')) && !params.has('halfChestMm');
    const cargo=pants && (chart.rows.some(r=>/\bcargo\b/i.test(r.description)) || /cargo/i.test(chart.sourceFileName));
    const inside=chart.rows.find(r=>r.mappedParam==='inseamMm')?.valuesBySize[chart.baseSize];
    const cm=Number(inside)*(chart.detectedUnit==='mm'?0.1:chart.detectedUnit==='inches'?2.54:1);
    const target=cargo?(cm>0 && cm<40?'cargo_shorts':'cargo_pant'):
      pants && (!activeTemplate.components.some(c=>c.blockType==='Trouser') || activeTemplate.id.startsWith('cargo_'))?'trouser_chino':templateId;
    const switchBlock=target!==templateId;
    const block=findTemplateById(target);
    if(switchBlock){
      handleSelectTemplate(block.id);
      setSelectedFamily('All');

    }
    setSelectedPieceCode('');
    setManualAdjustments([]);
    setConstructionConfirmed(false);
    setDxfAuditResult(null);
    const importedChart = {...chart,missingCriticalParams:validateCriticalMeasurements(chart.rows,chart.baseSize,block.criticalMeasurements)};
    setExtraction(importedChart);
    const saved = catalogStyle && isCatalogStyle(styleNumber) ? saveCatalogChart(catalogStyle.id,block.id,importedChart) : false;
    setSizeRatios(Object.fromEntries(chart.sizeColumns.map(size=>[size,size===chart.baseSize?3:1])));
    setActivePatternSizeView(chart.baseSize);
    setNotice((switchBlock?'Loaded '+block.name+'. Review fabric assignments, pockets and style number. ':'')+
      `Imported ${chart.rows.length} POMs in ${chart.detectedUnit} · base ${chart.baseSize}. ${saved ? 'Saved to selected style. ' : ''}Confirm size ratios before nesting.`);
    return true;
  };

  const handleMeasurementUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsExtractingFile(true);
    try {
      const extracted = await extractMeasurementChartFile(file, activeTemplate.criticalMeasurements);
      applyImportedChart(extracted);
    } catch (err: any) {
      setNotice(`Measurement extraction warning: ${err?.message || 'Unable to parse file'}`);
    } finally {
      setIsExtractingFile(false);
      e.target.value = '';
    }
  };

  const handleApplyPasteMeasurements = () => {
    if (!pasteText.trim()) return;
    const extracted = extractMeasurementChartFromText(
      pasteText,
      'Pasted_Measurement_Chart.tsv',
      activeTemplate.criticalMeasurements
    );
    if (!applyImportedChart(extracted)) return;
    setIsPasteOpen(false);
    setPasteText('');
  };

  const handleAddCustomSizeColumn = () => {
    const clean = newSizeColName.trim();
    if (!clean || extraction.sizeColumns.includes(clean)) return;
    const nextCols = [...extraction.sizeColumns, clean];
    const { sizeDomain, department } = inferSizeDomainAndDepartment(nextCols);
    setExtraction((prev) => ({
      ...prev,
      sizeColumns: nextCols,
      sizeDomain,
      department,
      rows: prev.rows.map((r) => ({
        ...r,
        valuesBySize: { ...r.valuesBySize, [clean]: r.valuesBySize[prev.baseSize] ?? null },
        rawValuesBySize: { ...r.rawValuesBySize, [clean]: String(r.valuesBySize[prev.baseSize] ?? '') },
      })),
    }));
    setSizeRatios((prev) => ({ ...prev, [clean]: 1 }));
    setNewSizeColName('');
  };

  const handleUpdatePomCell = (rowId: string, size: string, raw: string) => {
    const num = raw.trim() === '' ? null : Number(raw);
    setExtraction((prev) => {
      const nextRows = prev.rows.map((r) =>
        r.id === rowId
          ? {
              ...r,
              valuesBySize: { ...r.valuesBySize, [size]: Number.isFinite(num) ? num : null },
              rawValuesBySize: { ...r.rawValuesBySize, [size]: raw },
            }
          : r
      );
      return {
        ...prev,
        rows: nextRows,
        missingCriticalParams: validateCriticalMeasurements(
          nextRows,
          prev.baseSize,
          activeTemplate.criticalMeasurements
        ),
      };
    });
    setApprovedByTechnician(false);
  };

  const handleAddPomRow = () => {
    const code = `POM-${String(extraction.rows.length + 1).padStart(2, '0')}`;
    const valuesBySize: Record<string, number | null> = {};
    const rawValuesBySize: Record<string, string> = {};
    extraction.sizeColumns.forEach((s) => {
      valuesBySize[s] = null;
      rawValuesBySize[s] = '';
    });
    const newRow: ExtractedPomRow = {
      id: `pom-custom-${Date.now()}`,
      code,
      description: 'Custom Measurement Point',
      unit: extraction.detectedUnit,
      tolerancePlus: 1.0,
      toleranceMinus: 1.0,
      measurementBasis: extraction.measurementBasis,
      mappedParam: 'unmapped',
      mappingConfidence: 0.5,
      valuesBySize,
      rawValuesBySize,
      sourceSheetOrPage: 'Manual Entry',
      isVerified: false,
    };
    setExtraction((prev) => ({ ...prev, rows: [...prev.rows, newRow] }));
  };

  const handleAddFabricGroup = () => {
    const roles: FabricRole[] = ['Shell', 'Rib', 'Lining', 'Pocketing', 'Contrast', 'Padding', 'Interlining'];
    const unusedRole = roles.find((r) => !fabrics.some((f) => f.role === r)) || 'Contrast';
    setFabrics((prev) => [
      ...prev,
      {
        id: `fab-${unusedRole.toLowerCase()}-${Date.now()}`,
        role: unusedRole,
        fabrication: `${unusedRole} Fabric Spec`,
        composition: '100% Cotton / Poly Blend',
        gsm: 180,
        nominalWidthInches: 58,
        usableWidthInches: 56.5,
        constructionType: 'Open-Width',
        lengthShrinkagePct: -2.0,
        widthShrinkagePct: -2.0,
        lengthStretchPct: 0,
        widthStretchPct: 0,
        grainDirection: 'Warp/Lengthwise',
        napDirection: 'None (Two-Way 0/180)',
        stripeRepeatMm: 0,
        checkRepeatMm: 0,
        cuttingClearanceMm: 5,
        endLossAllowanceMm: 25,
        processWastagePct: withFabricWastage(
          { processWastagePct: { knittingOrWeavingPct: 0, dyeingFinishingPct: 0, cuttingRoomEndRemnantPct: 0 } },
          fabricWastageRates.length === 1 ? fabricWastageRates[0] : STANDARD_WASTAGE_PCT[wastageCategoryForTemplate(activeTemplate)]
        ).processWastagePct,
        priceUnit: 'kg',
        priceUSD: 7.5,
      },
    ]);
  };

  // MAIN 12-STEP PIPELINE EXECUTION BUTTON HANDLER
  const handleRunPipeline = async (overrideApproved?: boolean) => {
    if (snapshotBusy || isRunning) return;
    if (savedReportCurrent && overrideApproved === undefined) { setActiveTab('report'); return; }
    if (!validCadStyleKey(cadStyleKey(styleNumber))) { setNotice('Enter a valid style number before generating consumption.'); return; }
    setIsRunning(true);
    setPendingSnapshot(null);
    setSnapshotError('');
    setNotice(null);
    setDevelopmentError('');
    try {
      if(fashionPlan && !developmentMode){const msg='Production CAD requires sample-verified, seam-trued barrel geometry. Select Development & FOB Costing to create a quotation estimate.'; setNotice(msg);setDevelopmentError(msg);return;}
      if (!isDevelopment && isCatalogStyle(styleNumber) && !(orderQuantity>0)) { setNotice('Enter the actual order quantity before generating consumption.'); return; }
      if(!activeTemplate.isFlatKnitYarnEngine && (!Object.values(sizeRatios).some(v=>v>0) ||
        Object.entries(sizeRatios).some(([size,v])=>!Number.isInteger(v)||v<0||(v>0&&!extraction.sizeColumns.includes(size))))) {
        setNotice('Enter a positive marker ratio using sizes from the current measurement chart.');
        if(isDevelopment)setDevelopmentError('Set a positive marker ratio in Tab 3.');
        return;
      }
      const input: RunUniversalPipelineInput = {
        buyerName,
        styleNumber,
        productDescription,
        season,
        templateId,
        orderQuantity,
        images,
        measurementExtraction: extraction,
        fabrics,
        sizeRatios,
        manualAdjustments,
        piecePlan,
        developmentMode: isDevelopment,
        useSewFormerResearchAdapter: useSewFormerAdapter,
        preferRemoteVision,
        approvedByTechnician: overrideApproved ?? approvedByTechnician,
        compareMultipleWidths: !isDevelopment && compareWidths,
      };
      const result = await executeUniversalCadPipeline(input);

      setResultStale(false);
      setPipelineResult(result);
      if(result.blockedReason) {
        setNotice(result.blockedReason);
        setActiveTab('measurements');
        return;
      }
      if (!completeCadReport(result)) {
        setNotice('Incomplete or invalid consumption report. Review markers and inputs. The previous saved report was not changed.');
        setActiveTab('markers');
        return;
      }
      if(result.developmentEstimate){
        setDxfAuditResult(null);
        setActivePatternSizeView(result.measurementExtraction.baseSize);
        setSelectedPieceCode(result.gradedPatternsBySize[result.measurementExtraction.baseSize]?.[0]?.code||'');
        setActiveTab('report');
        await persistGeneratedSnapshot(makeCadSnapshot(input, result));
        return;
      }
      const basePieces = result.gradedPatternsBySize[result.measurementExtraction.baseSize] || [];
      setActivePatternSizeView(result.measurementExtraction.baseSize);
      if (basePieces.length > 0) setSelectedPieceCode(basePieces[0].code);
      const dxf = exportPatternsToAamaDxf(basePieces);
      setDxfAuditResult(validateAamaDxfSyntax(dxf));
      setActiveTab('report');
      await persistGeneratedSnapshot(makeCadSnapshot(input, result));
    } catch(error) {
      const message=error instanceof Error ? error.message : 'CAD generation failed.';
      setNotice(message);
      if(isDevelopment){setDevelopmentError(message);setPipelineResult(null);}
    } finally {
      setIsRunning(false);
    }
  };

  const handleUpdateManualAdj = (pieceCode: string, patch: Partial<PatternManualAdjustment>) => {
    setResultStale(true);
    setPendingSnapshot(null);
    setNotice('Pattern adjustments changed. The visible geometry is the previous preview; regenerate before accessing markers, consumption or costing.');
    setManualAdjustments((prev) => {
      const existing = prev.find((p) => p.pieceCode === pieceCode);
      if (existing) {
        return prev.map((p) => (p.pieceCode === pieceCode ? { ...p, ...patch } : p));
      }
      return [
        ...prev,
        {
          pieceCode,
          lengthDeltaMm: 0,
          widthDeltaMm: 0,
          ...patch,
        },
      ];
    });
    setApprovedByTechnician(false);
  };

  const handleImportJsonBackup = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const parsed: UniversalCadPipelineResult = JSON.parse(await file.text());
      if (parsed.styleMeta && parsed.measurementExtraction && parsed.fabrics) {
        setBuyerName(parsed.styleMeta.buyerName);
        setStyleNumber(parsed.styleMeta.styleNumber);
        setProductDescription(parsed.styleMeta.productDescription);
        setSeason(parsed.styleMeta.season);
        setTemplateId(parsed.styleMeta.templateId);
        setOrderQuantity(parsed.styleMeta.orderQuantity);
        const repaired = repairCustomerChart(parsed.measurementExtraction,findTemplateById(parsed.styleMeta.templateId).criticalMeasurements);
        setExtraction(repaired.chart);
        setActivePatternSizeView(repaired.chart.baseSize);
        setFabrics(parsed.fabrics);
        setSizeRatios(parsed.sizeRatios);
        setPiecePlan(parsed.piecePlan ?? {assignments:{},extras:[]});
        setManualAdjustments([]);
        if (repaired.changed || repaired.chart.missingCriticalParams.length || getPanelledTrouserPlan(repaired.chart)) {
          setPipelineResult(null);
          setConstructionConfirmed(false);
          setActiveTab('measurements');
          setNotice(`Rechecked ${repaired.chart.rows.length} measurements. Updated ${repaired.changed} mappings. Review before regenerating CAD.`);
          return;
        }
        setPipelineResult(null);
        setActiveTab('measurements');
        setNotice(`Imported inputs from JSON backup for ${parsed.styleMeta.styleNumber}. Regenerate to validate and save a new consumption report.`);
      }
    } catch {
      setNotice('Invalid JSON project backup file.');
    }
    e.target.value = '';
  };

  const handleSyncToCosting = async () => {
    if (!pipelineResult || resultStale) return;
    if (savedReportOutdated) {setNotice('This saved consumption is out of date. Recalculate it before syncing to FOB costing.');return;}
    if (!savedReportCurrent || !completeCadReport(pipelineResult)) {setNotice('Save the completed report for this style before syncing to FOB costing.');return;}
    const report = activeWastageDraft ? await saveReportWastage() : pipelineResult;
    if (!report) return;
    if(report.developmentEstimate){
      try{ sessionStorage.setItem(DEVELOPMENT_FOB_KEY,JSON.stringify(developmentFobHandoff(report))); onNavigate?.('fob-costing'); }
      catch(e){setNotice(e instanceof Error?e.message:'Could not open development costing.');}
      return;
    }
    if (getPanelledTrouserPlan(report.measurementExtraction)) {setNotice('Fashion panels require a completed development marker.');return;}
    if(report.markersByFabric.some(m=>!m.quantityVerifiedExact||!m.overlapVerifiedZero||m.unplacedPieces.length)){
      setNotice('Correct the incomplete marker before syncing.');return;
    }
    saveStyleConsumptionFromCadResult(report);
    setNotice(
      `Synced ${report.styleMeta.styleNumber}: ${report.totals.grossKgPerPc} kg/pc (${report.totals.grossYardsPerDzn} yds/dzn) to FOB Costing.`
    );
    onNavigate?.('fob-costing');
  };

  const basePieces: UniversalPatternPieceMm[] = useMemo(() => {
    if (!pipelineResult) return [];
    return (
      pipelineResult.gradedPatternsBySize[activePatternSizeView] ||
      pipelineResult.gradedPatternsBySize[pipelineResult.measurementExtraction.baseSize] ||
      []
    );
  }, [pipelineResult, activePatternSizeView]);

  const activePiece: UniversalPatternPieceMm | undefined =
    basePieces.find((p) => p.code === selectedPieceCode) || basePieces[0];

  return (
    <fieldset disabled={snapshotBusy || isRunning} className="space-y-5 min-w-0">
      {/* TOP CONTROL BANNER */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#0f1c3f] text-teal-400 shrink-0 shadow-xs">
              <Scissors className="h-6 w-6" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-lg font-bold text-slate-900 tracking-tight">
                  Universal AI Apparel CAD, Grading, Marker &amp; Consumption Studio
                </h1>
                <span className="rounded-full bg-teal-50 border border-teal-200 px-2.5 py-0.5 text-[10px] font-bold text-teal-800 font-mono">
                  INTERNAL UNIT: MM · OPEN-SOURCE CAD
                </span>
                {pipelineResult && (
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold border ${
                      pipelineResult.maturityStatus === 'Production-Approved'
                        ? 'bg-emerald-100 text-emerald-900 border-emerald-300'
                        : pipelineResult.maturityStatus === 'Validated'
                        ? 'bg-sky-100 text-sky-900 border-sky-300'
                        : pipelineResult.maturityStatus === 'Estimated'
                        ? 'bg-amber-100 text-amber-900 border-amber-300'
                        : 'bg-rose-100 text-rose-900 border-rose-300'
                    }`}
                  >
                    {pipelineResult.maturityStatus.toUpperCase()}
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Multi-angle garment analysis, Excel/PDF/OCR chart extraction, parametric mm blocks, department-accurate grading, irregular-polygon multi-fabric nesting &amp; AAMA DXF/PDF/XLSX exports.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => handleRunPipeline()}
              disabled={isRunning}
              className="inline-flex items-center gap-2 rounded-xl bg-[#0f1c3f] hover:bg-slate-800 px-5 py-2.5 text-xs font-extrabold tracking-wide text-white shadow-sm transition-all disabled:opacity-50"
            >
              {isRunning ? (
                <RefreshCw className="h-4 w-4 animate-spin text-teal-400" />
              ) : (
                <Sparkles className="h-4 w-4 text-teal-400" />
              )}
              <span>{generateLabel}</span>
            </button>
            {savedForStyle && <button type="button" onClick={handleRefreshInputs} className="inline-flex items-center gap-1.5 rounded-lg border border-teal-300 bg-teal-50 px-3 py-2 text-xs font-bold text-teal-900"><RefreshCw className="h-4 w-4"/>Refresh / Edit Inputs</button>}
            <button type="button" onClick={()=>void handleLoadSaved(styleNumber,true)} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700"><Download className="h-4 w-4"/>Load Saved Report</button>
            {pendingSnapshot && !resultStale && <button type="button" onClick={()=>void retrySave()} className="rounded-lg bg-amber-600 px-3 py-2 text-xs font-bold text-white">Retry Save Report</button>}

            <label className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer">
              <Upload className="h-3.5 w-3.5 text-slate-600" />
              <span>Restore JSON</span>
              <input
                ref={jsonBackupInputRef}
                type="file"
                accept=".json"
                onChange={handleImportJsonBackup}
                className="hidden"
              />
            </label>
          </div>
        </div>

        {/* PRODUCT & STYLE SELECTOR BAR */}
        <div className="grid grid-cols-1 md:grid-cols-6 gap-2.5 pt-3 border-t border-slate-100 text-xs">
          <div>
            <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">Product Family</label>
            <select
              value={selectedFamily}
              onChange={(e) => setSelectedFamily(e.target.value as any)}
              className="w-full rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-1.5 font-semibold text-slate-800"
            >
              <option value="All">All families ({UNIVERSAL_GARMENT_TEMPLATES.length} blocks)</option>
              {UNIVERSAL_PRODUCT_FAMILIES.map((f) => (
                <option key={f} value={f}>{f} ({UNIVERSAL_GARMENT_TEMPLATES.filter(t=>t.productFamily===f).length})</option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">Garment Block Template</label>
            <select
              aria-label="Garment Block Template"
              value={filteredTemplates.some(t=>t.id===templateId)?templateId:''}
              onChange={(e) => {
                if(!e.target.value) return;
                const imported = extraction.rows.length>0 && !extraction.sourceFileName.endsWith('_Standard_Spec.xlsx');
                if(imported && !window.confirm('Keep customer measurements and load the selected block’s fabric defaults?')) return;
                const tpl = findTemplateById(e.target.value);
                handleSelectTemplate(tpl.id);
                if (imported) {
                  setExtraction(repairCustomerChart(extraction,tpl.criticalMeasurements).chart);
                  setSizeRatios(sizeRatios);
                  setActivePatternSizeView(extraction.baseSize);
                  setNotice('Customer chart retained. Review measurements and fabric assignments for '+tpl.name+'.');
                }
              }}
              className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-semibold text-slate-900"
            >
              <option value="" disabled>Choose a garment block</option>
              {filteredTemplates.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name} · {t.department} · {t.defaultPomsCm.length} POMs
                </option>
              ))}
            </select>
            <p className="mt-1 text-[11px] leading-4 text-slate-600">Active: {activeTemplate.name} · {extraction.rows.length} POMs · Base {extraction.baseSize} · {extraction.sizeColumns.length} sizes</p>
            {activeTemplate.geometryParent && <p className="text-[11px] text-amber-800">Development block. Check fit, fabric and pattern pieces before costing.</p>}
          </div>

          <div>
            <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">Buyer Name</label>
            <input
              type="text"
              value={buyerName}
              onChange={(e) => {invalidatePlan();setBuyerName(e.target.value);}}
              className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-slate-900"
            />
          </div>

          <div>
            <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">Style Name</label>
            <input type="text" value={productDescription} onChange={(e) => {setProductDescription(e.target.value); invalidatePlan();}}
              className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-slate-900" />
          </div>

          <div>
            <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">Style Number</label>
            <input
              type="text"
              value={styleNumber}
              onChange={(e) => {invalidatePlan();setSnapshotError('');setStyleNumber(e.target.value);}}
              className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 font-mono font-bold text-slate-900"
            />
          </div>

          <div>
            <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">Order Qty (Pcs)</label>
            <input
              type="number"
              min={isDevelopment?0:1}
              value={orderQuantity}
              onChange={(e) => setOrderQuantity(Math.max(isDevelopment?0:1, parseInt(e.target.value, 10) || (isDevelopment?0:1)))}
              className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 font-mono font-bold text-slate-900"
            />
          </div>
        </div>

        <div role="status" className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs flex flex-wrap gap-x-4 gap-y-1 justify-between">
          <span className="font-bold text-slate-800">{snapshotBusy ? 'Loading / saving style report…' : savedReportOutdated ? 'Saved report out of date · recalculate' : savedReportCurrent ? 'Saved report · '+(cloudBacked?'Cloud':'Local') : pendingSnapshot ? 'Report generated · save pending' : savedForStyle ? 'Editing inputs · previous report retained' : 'No saved report loaded'}</span>
          {savedForStyle && <span className="text-slate-600">Style {savedForStyle.inputs.styleNumber} · Last saved {new Date(savedForStyle.savedAt).toLocaleString()} {savedForStyle.report.developmentEstimate?' · Development estimate':''}</span>}
        </div>
        {snapshotError && <div role="alert" className="rounded border border-rose-300 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-800">{snapshotError}</div>}

        {/* NOTICE / BLOCKED REASON */}
        {notice && (
          <div
            className={`rounded-xl border p-3 text-xs flex items-center justify-between gap-2 ${
              pipelineResult?.blockedReason
                ? 'border-rose-300 bg-rose-50 text-rose-900'
                : 'border-teal-200 bg-teal-50 text-teal-900'
            }`}
          >
            <div className="flex items-center gap-2 font-semibold">
              {pipelineResult?.blockedReason ? (
                <ShieldAlert className="h-4 w-4 text-rose-600 shrink-0" />
              ) : (
                <CheckCircle2 className="h-4 w-4 text-teal-600 shrink-0" />
              )}
              <span>{notice}</span>
            </div>
            <button onClick={() => setNotice(null)} className="text-[11px] font-bold hover:underline">
              Dismiss
            </button>
          </div>
        )}

        <FabricReview images={images} chart={extraction} block={templateId} key={JSON.stringify([styleNumber, templateId])} />
        {/* 12-STEP PIPELINE EXECUTION TRACE */}
        {pipelineResult && (
          <div className="space-y-2 pt-2">
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-1.5">
              {pipelineResult.pipelineSteps.map((st) => {
                const targetTab: StudioTab =
                  st.step === 2 || st.step === 3
                    ? 'vision'
                    : st.step === 1 || st.step === 5
                    ? 'measurements'
                    : st.step === 4 || st.step === 6 || st.step === 7
                    ? 'patterns'
                    : st.step === 8 || st.step === 9 || st.step === 10
                    ? 'markers'
                    : 'report';
                const displayStatus =
                  st.step === 3 && st.status === 'warning' && constructionConfirmed
                    ? 'completed'
                    : st.status;
                return (
                  <button
                    type="button"
                    key={st.step}
                    onClick={() => setActiveTab(targetTab)}
                    title={`${st.detail} (Click to inspect)`}
                    className={`text-left rounded-lg border px-2 py-1.5 text-[10px] transition-colors cursor-pointer hover:ring-1 hover:ring-teal-500 ${
                      displayStatus === 'completed'
                        ? 'border-emerald-200 bg-emerald-50/70 text-emerald-900'
                        : displayStatus === 'warning'
                        ? 'border-amber-300 bg-amber-50 text-amber-900'
                        : displayStatus === 'blocked'
                        ? 'border-rose-300 bg-rose-50 text-rose-900 font-bold'
                        : 'border-slate-200 bg-slate-50 text-slate-400'
                    }`}
                  >
                    <span className="font-mono font-bold block">
                      {st.step}. {displayStatus.toUpperCase()}
                    </span>
                    <span className="truncate block">{st.name}</span>
                  </button>
                );
              })}
            </div>

            {/* Explicit warning details strip */}
            {!constructionConfirmed &&
              pipelineResult.pipelineSteps.some((s) => s.status === 'warning') && (
                <div className="rounded-xl border border-amber-300 bg-amber-50/90 p-3 text-xs text-amber-950 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-1">
                    <div className="font-bold flex items-center gap-1.5 text-amber-900">
                      <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0" />
                      <span>
                        Step 3 Warning — Hidden or Unverified Garment Construction Details:
                      </span>
                    </div>
                    <ul className="list-disc pl-5 text-[11px] text-amber-900 space-y-0.5">
                      {(pipelineResult.visionSpec?.hiddenOrUncertainFlags || []).map((flag, i) => (
                        <li key={i}>{flag}</li>
                      ))}
                    </ul>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => setActiveTab('vision')}
                      className="rounded-lg border border-amber-400 bg-white px-3 py-1.5 text-[11px] font-bold text-amber-900 hover:bg-amber-100"
                    >
                      Upload Photos / Inspect
                    </button>
                    <button
                      type="button"
                      onClick={() => setConstructionConfirmed(true)}
                      className="rounded-lg bg-amber-600 px-3 py-1.5 text-[11px] font-bold text-white hover:bg-amber-700"
                    >
                      Confirm Construction
                    </button>
                  </div>
                </div>
              )}
          </div>
        )}
      </div>

      {/* STUDIO NAVIGATION TABS */}
      <div className="flex flex-wrap items-center gap-1.5 bg-white p-1.5 rounded-xl border border-slate-200 shadow-2xs text-xs">
        {[
          { id: 'vision', label: '1. Garment Vision & Spec', icon: ImageIcon },
          { id: 'measurements', label: `2. Measurement Chart (${extraction.rows.length})`, icon: Ruler },
          { id: 'fabrics', label: `3. Fabrics & Ratios (${fabrics.length})`, icon: Layers },
          { id: 'patterns', label: '4. CAD Patterns & Grading (mm)', icon: Scissors },
          { id: 'markers', label: activeTemplate.isFlatKnitYarnEngine ? '5. Sweater Yarn Engine' : '5. Polygon Markers', icon: Grid },
          { id: 'report', label: '6. Consumption Report & Exports', icon: FileSpreadsheet },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id as StudioTab)}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 font-semibold transition-all ${
                active
                  ? 'bg-[#0f1c3f] text-white shadow-xs'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              <Icon className={`h-3.5 w-3.5 ${active ? 'text-teal-400' : 'text-slate-500'}`} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: GARMENT DESIGN IMAGE ANALYSIS */}
      {activeTab === 'vision' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-4 rounded-xl border border-slate-200 bg-white p-5 space-y-4 text-xs">
            <h3 className="font-bold text-slate-900 uppercase tracking-wider border-b border-slate-100 pb-2">
              Upload Multi-Angle Garment Pictures / Flats
            </h3>

            <div className="space-y-2">
              <label className="font-semibold text-slate-700 block">Image Angle / Source Type</label>
              <select
                value={selectedAngle}
                onChange={(e) => setSelectedAngle(e.target.value as any)}
                className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5"
              >
                <option value="Front">Front View</option>
                <option value="Back">Back View</option>
                <option value="Side">Side Profile</option>
                <option value="Internal">Internal Construction / Lining</option>
                <option value="Technical Flat">Technical Flat Drawing</option>
                <option value="Tech Pack Page">Tech Pack PDF / Image</option>
              </select>

              <label className="block cursor-pointer rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 p-4 text-center hover:border-teal-500 transition-colors">
                <Upload className="h-5 w-5 text-teal-600 mx-auto mb-1" />
                <span className="font-bold text-slate-800 block">Upload JPG, PNG, WebP or Flat</span>
                <span className="text-[10px] text-slate-500">Multiple angles improve confidence score</span>
                <input
                  type="file"
                  multiple
                  accept=".jpg,.jpeg,.png,.webp,image/*"
                  onChange={handleImageUpload}
                  className="hidden"
                />
              </label>
            </div>

            <div className="space-y-2 border-t border-slate-100 pt-3">
              <label className="flex items-start gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={useSewFormerAdapter}
                  onChange={(e) => {invalidatePlan();setUseSewFormerAdapter(e.target.checked);}}
                  className="mt-0.5 rounded text-teal-600"
                />
                <span>
                  <strong className="block text-slate-800">Enable SewFormer Research Adapter</strong>
                  <span className="text-[10px] text-amber-700">
                    {SEWFORMER_LICENSE_AUDIT.licenseStatus}. Outputs capped at Estimated maturity.
                  </span>
                </span>
              </label>

              <label className="flex items-start gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={preferRemoteVision}
                  onChange={(e) => {invalidatePlan();setPreferRemoteVision(e.target.checked);}}
                  className="mt-0.5 rounded text-teal-600"
                />
                <span>
                  <strong className="block text-slate-800">Optional Hosted Gemini Vision Enrichment</strong>
                  <span className="text-[10px] text-slate-500">
                    Uses API Key Vault if configured; core math remains 100% deterministic.
                  </span>
                </span>
              </label>
            </div>

            {images.length > 0 && (
              <div className="space-y-2 border-t border-slate-100 pt-3">
                <span className="font-bold text-slate-700 block">Uploaded Angles ({images.length})</span>
                <div className="grid grid-cols-2 gap-2">
                  {images.map((img) => (
                    <div key={img.id} className="relative rounded-lg border border-slate-200 p-1.5 bg-slate-50">
                      {img.dataUrl && (
                        <img
                          src={img.dataUrl}
                          alt={img.angle}
                          className="h-20 w-full object-contain rounded bg-white"
                        />
                      )}
                      <span className="text-[10px] font-bold text-slate-800 block mt-1 truncate">{img.angle}</span>
                      <button
                        type="button"
                        onClick={() => {invalidatePlan();setImages((prev) => prev.filter((x) => x.id !== img.id));}}
                        className="absolute top-1 right-1 rounded bg-white/90 p-0.5 text-rose-600 hover:bg-rose-50"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="lg:col-span-8 rounded-xl border border-slate-200 bg-white p-5 space-y-4 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2.5">
              <div>
                <h3 className="font-bold text-slate-900 uppercase tracking-wider">
                  Structured Garment Construction Specification &amp; Component Proposal
                </h3>
                <p className="text-[11px] text-slate-500">
                  Unscaled image protection active: exact measurements are never invented from images.
                </p>
              </div>
              {pipelineResult?.visionSpec && (
                <span className="rounded bg-teal-50 border border-teal-200 px-2.5 py-1 font-mono font-bold text-teal-800">
                  Overall Confidence: {(pipelineResult.visionSpec.overallConfidence * 100).toFixed(0)}%
                </span>
              )}
            </div>

            {!pipelineResult?.visionSpec ? (
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-6 text-center space-y-2">
                <Cpu className="h-8 w-8 text-teal-600 mx-auto" />
                <p className="font-semibold text-slate-800">
                  Ready to analyze "{activeTemplate.name}" ({activeTemplate.components.length} modular blocks).
                </p>
                <p className="text-slate-500">
                  Upload garment photos or click <strong>GENERATE CAD, MARKER &amp; CONSUMPTION</strong> above to run full inspection.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {pipelineResult.visionSpec.hiddenOrUncertainFlags.length > 0 && (
                  <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 space-y-1">
                    <span className="font-bold text-amber-900 flex items-center gap-1.5">
                      <AlertTriangle className="h-4 w-4 text-amber-600" />
                      Hidden / Uncertain Construction Flags Requiring Confirmation
                    </span>
                    <ul className="list-disc pl-5 text-[11px] text-amber-900 space-y-0.5">
                      {pipelineResult.visionSpec.hiddenOrUncertainFlags.map((f, i) => (
                        <li key={i}>{f}</li>
                      ))}
                    </ul>
                  </div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                  {pipelineResult.visionSpec.features.map((feat, idx) => (
                    <div key={idx} className="rounded-lg border border-slate-200 p-2.5 flex items-start justify-between gap-2">
                      <div>
                        <span className="text-[10px] font-bold uppercase text-slate-500 block">{feat.feature}</span>
                        <span className="font-medium text-slate-900">{feat.value}</span>
                      </div>
                      <span
                        className={`shrink-0 rounded px-1.5 py-0.5 font-mono text-[10px] font-bold ${
                          feat.uncertainOrHidden
                            ? 'bg-amber-100 text-amber-900'
                            : 'bg-emerald-100 text-emerald-900'
                        }`}
                      >
                        {(feat.confidence * 100).toFixed(0)}%
                      </span>
                    </div>
                  ))}
                </div>

                <div>
                  <h4 className="font-bold text-slate-900 mb-2">
                    Proposed Pattern Component List ({pipelineResult.visionSpec.proposedComponents.length})
                  </h4>
                  <div className="overflow-x-auto rounded-lg border border-slate-200">
                    <table className="w-full text-left text-[11px]">
                      <thead className="bg-slate-100 text-slate-700">
                        <tr>
                          <th className="p-2">Code</th>
                          <th className="p-2">Component</th>
                          <th className="p-2">Block Type</th>
                          <th className="p-2">Fabric Role</th>
                          <th className="p-2 text-center">Cut Qty</th>
                          <th className="p-2">Mirror Rule</th>
                          <th className="p-2 text-right">Confidence</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {pipelineResult.visionSpec.proposedComponents.map((comp) => (
                          <tr key={comp.code}>
                            <td className="p-2 font-mono font-bold text-slate-800">{comp.code}</td>
                            <td className="p-2 font-semibold text-slate-900">{comp.name}</td>
                            <td className="p-2 font-mono">{comp.blockType}</td>
                            <td className="p-2">{comp.fabricRole}</td>
                            <td className="p-2 text-center font-mono">{comp.cuttingQuantity}</td>
                            <td className="p-2 font-mono">{comp.mirroredRule}</td>
                            <td className="p-2 text-right">
                              <span
                                className={`rounded px-1.5 py-0.5 font-mono font-bold ${
                                  comp.requiresConfirmation
                                    ? 'bg-amber-100 text-amber-900'
                                    : 'bg-emerald-100 text-emerald-800'
                                }`}
                              >
                                {(comp.confidence * 100).toFixed(0)}%
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: MEASUREMENT CHART EXTRACTION & AI POM MAPPING */}
      {activeTab === 'measurements' && (
        <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-4 text-xs">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-slate-100 pb-3">
            <div>
              <h3 className="font-bold text-slate-900 uppercase tracking-wider">
                Customer Measurement Chart ({extraction.sourceFileName} · {extraction.sizeDomain})
              </h3>
              <p className="text-[11px] text-slate-500">
                Supports Excel (.xlsx/.xls), CSV, PDF (all pages) &amp; Scanned Images (Tesseract OCR). Fractional values like 28 1/2 are auto-converted; zero rows discarded.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <label className="inline-flex items-center gap-1.5 rounded-lg bg-teal-600 hover:bg-teal-700 px-3 py-1.5 font-bold text-white cursor-pointer">
                {isExtractingFile ? <RefreshCw className="h-3.5 w-3.5 animate-spin" /> : <Upload className="h-3.5 w-3.5" />}
                <span>{isExtractingFile ? 'Extracting...' : 'Upload XLSX / CSV / PDF / Scan'}</span>
                <input
                  type="file"
                  accept=".xlsx,.xls,.xlsm,.csv,.tsv,.pdf,image/png,image/jpeg,image/webp"
                  onChange={handleMeasurementUpload}
                  className="hidden"
                />
              </label>

              <button
                type="button"
                onClick={() => setIsPasteOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-semibold text-slate-700 hover:bg-slate-50"
              >
                <Clipboard className="h-3.5 w-3.5" />
                <span>Paste Spec Table</span>
              </button>

              <button
                type="button"
                onClick={handleAddPomRow}
                className="inline-flex items-center gap-1 rounded-lg border border-teal-300 bg-teal-50 px-3 py-1.5 font-bold text-teal-900 hover:bg-teal-100"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Add POM</span>
              </button>
            </div>
          </div>

          {/* Controls: Unit, Basis, Base Size, Custom Size Column */}
          <div className="flex flex-wrap items-center gap-4 bg-slate-50 rounded-lg border border-slate-200 p-3">
            <div>
              <span className="text-[10px] font-bold uppercase text-slate-500 block mb-0.5">Measurement Unit</span>
              <select
                value={extraction.detectedUnit}
                onChange={(e) => {
                  const u = e.target.value as 'mm' | 'cm' | 'inches';
                  setExtraction((prev) => ({
                    ...prev,
                    detectedUnit: u,
                    rows: prev.rows.map((r) => ({ ...r, unit: u })),
                  }));
                }}
                className="rounded border border-slate-300 bg-white px-2 py-1 font-semibold"
              >
                <option value="cm">Centimetres (cm)</option>
                <option value="inches">Inches (in)</option>
                <option value="mm">Millimetres (mm)</option>
              </select>
            </div>

            <div>
              <span className="text-[10px] font-bold uppercase text-slate-500 block mb-0.5">Measurement Basis</span>
              <select
                value={extraction.measurementBasis}
                onChange={(e) => {
                  const b = e.target.value as MeasurementBasis;
                  setExtraction((prev) => ({
                    ...prev,
                    measurementBasis: b,
                    rows: prev.rows.map((r) => ({ ...r, measurementBasis: b })),
                  }));
                }}
                className="rounded border border-slate-300 bg-white px-2 py-1 font-semibold"
              >
                <option value="Finished Garment">Finished Garment Spec</option>
                <option value="Body Measurement">Body Measurement (Auto-Apply Ease)</option>
              </select>
            </div>

            <div>
              <span className="text-[10px] font-bold uppercase text-slate-500 block mb-0.5">Base Size</span>
              <select
                value={extraction.baseSize}
                onChange={(e) => {
                  const baseSize = e.target.value;
                  setExtraction((prev) => ({
                    ...prev,
                    baseSize,
                    missingCriticalParams: validateCriticalMeasurements(
                      prev.rows,
                      baseSize,
                      activeTemplate.criticalMeasurements
                    ),
                  }));
                }}
                className="rounded border border-slate-300 bg-white px-2 py-1 font-mono font-bold text-teal-800"
              >
                {extraction.sizeColumns.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>

            <div className="flex items-end gap-1.5">
              <div>
                <span className="text-[10px] font-bold uppercase text-slate-500 block mb-0.5">Add Custom Size</span>
                <input
                  type="text"
                  placeholder="e.g. 3XL / 14Y / UK20"
                  value={newSizeColName}
                  onChange={(e) => setNewSizeColName(e.target.value)}
                  className="w-36 rounded border border-slate-300 bg-white px-2 py-1 font-mono"
                />
              </div>
              <button
                type="button"
                onClick={handleAddCustomSizeColumn}
                className="rounded bg-slate-900 px-2.5 py-1 font-bold text-white hover:bg-slate-800"
              >
                + Size
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-teal-50 p-3 text-xs text-teal-950">
            <div>
              <strong>{extraction.rows.filter(r=>r.mappedParam !== 'unmapped').length} of {extraction.rows.length} points recognized · Base {extraction.baseSize}</strong>
              <p>QC points retain customer specifications for inspection. Review unchecked rows before cutting.</p>
            </div>
            {catalogStyle && isCatalogStyle(styleNumber) && <button type="button" disabled={!extraction.rows.length} className="rounded border border-teal-400 bg-white px-3 py-2 font-bold text-teal-900 disabled:opacity-40" onClick={()=>{
              setNotice(saveCatalogChart(catalogStyle.id,templateId,extraction) ? `Saved ${extraction.rows.length} customer POMs for ${styleNumber}.` : 'Could not save customer chart. Retry or export a JSON project backup.');
            }}>Save customer chart to style</button>}
            <button type="button" className="rounded bg-teal-800 px-3 py-2 font-bold text-white" onClick={()=>{
              const result = repairCustomerChart(extraction,activeTemplate.criticalMeasurements);
              setExtraction(result.chart);
              setConstructionConfirmed(false);
              setNotice(`Rechecked ${result.chart.rows.length} points. Updated ${result.changed} mappings. Customer values and manual mappings retained.`);
            }}>Recheck customer chart</button>
          </div>
          {/* Missing Critical Measurements Warning */}
          {extraction.missingCriticalParams.length > 0 && (
            <div className="rounded-lg border border-rose-300 bg-rose-50 p-3 text-rose-900 space-y-1">
              <div className="font-bold flex items-center gap-1.5">
                <ShieldAlert className="h-4 w-4 text-rose-600" />
                <span>Missing Critical Measurements — Pattern Generation Blocked Until Confirmed:</span>
              </div>
              <ul className="list-disc pl-5 text-[11px]">
                {extraction.missingCriticalParams.map((m) => (
                  <li key={m.param}>
                    <strong>{m.label}:</strong> {m.reason}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {fashionPanel}
          {/* Full Extracted Table */}
          <div className="overflow-x-auto rounded-lg border border-slate-200 max-h-[460px] overflow-y-auto">
            <table className="w-full text-left text-[11px]">
              <thead className="sticky top-0 bg-[#0f1c3f] text-white z-10">
                <tr>
                  <th className="p-2">Verify</th>
                  <th className="p-2">Code</th>
                  <th className="p-2 min-w-[180px]">Customer Description</th>
                  <th className="p-2 min-w-[160px]">AI Geometry Mapping</th>
                  <th className="p-2 text-center">Tol ±</th>
                  {extraction.sizeColumns.map((sz) => (
                    <th
                      key={sz}
                      className={`p-2 text-center font-mono ${
                        sz === extraction.baseSize ? 'bg-teal-700 font-bold' : ''
                      }`}
                    >
                      {sz} {sz === extraction.baseSize ? '★' : ''}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {extraction.rows.map((row) => (
                  <tr key={row.id} className="hover:bg-slate-50">
                    <td className="p-2 text-center">
                      <input
                        type="checkbox"
                        checked={row.isVerified}
                        onChange={(e) =>
                          setExtraction((prev) => ({
                            ...prev,
                            rows: prev.rows.map((r) =>
                              r.id === row.id ? { ...r, isVerified: e.target.checked } : r
                            ),
                          }))
                        }
                      />
                    </td>
                    <td className="p-2 font-mono font-bold text-slate-800">{row.code}</td>
                    <td className="p-2">
                      <input
                        type="text"
                        title={row.measurementMethod}
                        value={row.description}
                        onChange={(e) => {
                          const desc = e.target.value;
                          const remapped = mapDescriptionToCanonicalParam(desc);
                          setExtraction((prev) => {
                            const rows = prev.rows.map(r => r.id === row.id
                              ? { ...r, description: desc, mappedParam: remapped.param, mappingConfidence: remapped.confidence, isVerified: false }
                              : r);
                            return { ...prev, rows, missingCriticalParams: validateCriticalMeasurements(
                              rows, prev.baseSize, activeTemplate.criticalMeasurements
                            ) };
                          });
                        }}
                        className="w-full rounded border border-slate-200 px-1.5 py-0.5"
                      />
                    </td>
                    <td className="p-2">
                      <select
                        value={row.mappedParam}
                        onChange={(e) => {
                          const mappedParam = e.target.value as CanonicalGeometryParam;
                          setExtraction((prev) => {
                            const nextRows = prev.rows.map((r) =>
                              r.id === row.id ? { ...r, mappedParam, mappingConfidence: 1.0 } : r
                            );
                            return {
                              ...prev,
                              rows: nextRows,
                              missingCriticalParams: validateCriticalMeasurements(
                                nextRows,
                                prev.baseSize,
                                activeTemplate.criticalMeasurements
                              ),
                            };
                          });
                        }}
                        className={`w-full rounded border px-1.5 py-0.5 font-mono text-[10px] ${
                          row.mappedParam === 'unmapped'
                            ? 'border-amber-300 bg-amber-50 text-amber-900'
                            : 'border-slate-200 bg-white text-slate-800'
                        }`}
                      >
                        {CANONICAL_PARAM_OPTIONS.map((opt) => (
                          <option key={opt.value} value={opt.value}>{opt.label}</option>
                        ))}
                      </select>
                    </td>
                    <td className="p-2 text-center font-mono">{row.tolerancePlus}</td>
                    {extraction.sizeColumns.map((sz) => (
                      <td
                        key={sz}
                        className={`p-1 text-center ${sz === extraction.baseSize ? 'bg-teal-50/50' : ''}`}
                      >
                        <input
                          type="text"
                          value={row.rawValuesBySize[sz] ?? (row.valuesBySize[sz] ?? '')}
                          onChange={(e) => handleUpdatePomCell(row.id, sz, e.target.value)}
                          className="w-14 rounded border border-slate-200 px-1 py-0.5 text-center font-mono"
                        />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: MULTI-FABRIC & SIZE RATIOS */}
      {activeTab === 'fabrics' && (
        <div className="space-y-5 text-xs">
          {fashionPlan && <div className="rounded border border-amber-200 bg-amber-50 p-3 font-semibold text-amber-900">Barrel development: assign each shaped cut piece below. Patch pockets default to shell; choose pocketing or add actual extra parts if your sample requires them.</div>}
          <PieceEditor template={pieceTemplate} fabrics={fabrics} plan={piecePlan}
            change={next=>{invalidatePlan();setPiecePlan(next);}} />
          {/* Size Ratio Bar */}
          <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-3">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <h3 className="font-bold text-slate-900 uppercase tracking-wider">
                Marker Size Ratio ({Object.values(sizeRatios).reduce((a, b) => a + b, 0)} Complete Garments per Marker)
              </h3>
              {!fashionPlan && <label className="inline-flex items-center gap-2 font-semibold text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={compareWidths}
                  onChange={(e) => {invalidatePlan();setCompareWidths(e.target.checked);}}
                />
                <span>Compare Multiple Roll Widths (45"–68") for Lowest Cost</span>
              </label>}
            </div>
            <div className="flex flex-wrap gap-2">
              {extraction.sizeColumns.map((sz) => (
                <div key={sz} className="w-20 rounded-lg border border-slate-200 bg-slate-50 p-2 text-center">
                  <span className="font-bold text-slate-700 block mb-1">{sz}</span>
                  <input
                    type="number"
                    min="0"
                    value={sizeRatios[sz] ?? 0}
                    onChange={(e) => {
                      const next = { ...sizeRatios, [sz]: Math.max(0, parseInt(e.target.value, 10) || 0) };
                      setSizeRatios(next);
                      // Costing, quotations and orders read the ratio typed here straight away.
                      if (styleNumber.trim()) rememberCadStyle(styleNumber, { sizeRatio: next });
                    }}
                    className="w-full rounded border border-slate-300 bg-white py-1 text-center font-mono font-bold text-teal-800"
                  />
                </div>
              ))}
            </div>
          </div>

          {/* Multi-Fabric Cards */}
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-slate-900 uppercase tracking-wider">
              Garment Fabrics &amp; Trims ({fabrics.length} Independent Marker Groups)
            </h3>
            <button
              type="button"
              onClick={handleAddFabricGroup}
              className="inline-flex items-center gap-1 rounded-lg bg-teal-600 px-3 py-1.5 font-bold text-white hover:bg-teal-700"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add Fabric Group</span>
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {fabrics.map((fab, idx) => (
              <div key={fab.id} className="rounded-xl border border-slate-200 bg-white p-4 space-y-3 shadow-2xs">
                <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                  <div className="flex flex-wrap min-w-0 items-center gap-2">
                    <select
                      value={fab.role}
                      onChange={(e) => {
                        const role = e.target.value as FabricRole;
                        setPipelineResult(null);
                        setFabrics(prev => prev.map((f,i) => i !== idx ? f : {
                          ...f, role,
                          ...(f.priceUnit === 'set' && role !== 'Collar & Cuff' ? {priceUnit:'kg' as const, priceUSD:0} : {}),
                          fabrication: f.fabrication === '1x1 Cotton/Spandex Neck Rib' || f.fabrication.endsWith(' Fabric Spec')
                            ? role + ' Fabric Spec' : f.fabrication
                        }));
                      }}
                      className="rounded bg-[#0f1c3f] px-2 py-1 text-xs font-bold text-white"
                    >
                      {['Shell', 'Rib', 'Collar & Cuff', 'Flat-Knit Rib', 'Collar', 'Cuff', 'Lining', 'Pocketing', 'Contrast', 'Padding', 'Interlining'].map((r) => (
                        <option key={r} value={r}>{r}</option>
                      ))}
                    </select>
                    <input
                      type="text"
                      value={fab.fabrication}
                      onChange={(e) =>
                        setFabrics((prev) =>
                          prev.map((f, i) => (i === idx ? { ...f, fabrication: e.target.value } : f))
                        )
                      }
                      className="font-bold text-slate-900 border-b border-transparent focus:border-teal-600 focus:outline-none w-56"
                    />
                  </div>
                  {fabrics.length > 1 && (
                    <button
                      type="button"
                      onClick={() => { setPipelineResult(null); if(piecePlan.extras.some(p=>p.fabricId===fab.id)||Object.values(piecePlan.assignments).includes(fab.id)){setNotice('Reassign parts before removing this quality.');return;} setFabrics((prev) => prev.filter((_, i) => i !== idx)); }}
                      className="text-rose-600 hover:bg-rose-50 p-1 rounded"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>

                <div className="text-xs text-teal-800">
                  <strong>Assigned pieces · </strong>
                  {pieceTemplate.components.filter(c => (piecePlan.assignments[c.codeSuffix] || resolveComponentFabric(fabrics,c)?.id) === fab.id)
                    .map(c => c.name + ' × ' + c.cuttingQuantity)
                    .concat(piecePlan.extras.filter(p=>p.fabricId===fab.id).map(p=>p.name+' × '+p.qty)).join(', ') ||
                    'None. Check the block or overlapping fabric roles.'}
                  {fab.priceUnit === 'set' ? <p className="mt-1 font-semibold">
                    1 set = 1 collar + 2 cuffs per garment · {orderQuantity} sets · USD {(fab.priceUSD * orderQuantity).toFixed(2)} total.
                    Set purchases are excluded from roll consumption.
                  </p> : ['Collar & Cuff','Flat-Knit Rib','Collar','Cuff'].includes(fab.role) &&
                    <p className="mt-1 text-amber-800">Check composition, GSM and width. Marker estimates assume cut fabric. Confirm fully fashioned trims separately by piece or set.</p>}
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <div className="col-span-2">
                    <label className="text-[10px] font-semibold text-slate-500 block">Composition</label>
                    <input
                      type="text"
                      value={fab.composition}
                      onChange={(e) =>
                        setFabrics((prev) =>
                          prev.map((f, i) => (i === idx ? { ...f, composition: e.target.value } : f))
                        )
                      }
                      className="w-full rounded border border-slate-300 px-2 py-1"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-semibold text-slate-500 block">GSM</label>
                    <input
                      type="number"
                      value={fab.gsm}
                      onChange={(e) =>
                        setFabrics((prev) =>
                          prev.map((f, i) => (i === idx ? { ...f, gsm: Number(e.target.value) || 0 } : f))
                        )
                      }
                      className="w-full rounded border border-slate-300 px-2 py-1 font-mono"
                    />
                  </div>

                  <div>
                    <label className="text-[10px] font-semibold text-slate-500 block">Construction</label>
                    <select
                      value={fab.constructionType}
                      onChange={(e) =>
                        setFabrics((prev) =>
                          prev.map((f, i) =>
                            i === idx ? { ...f, constructionType: e.target.value as any } : f
                          )
                        )
                      }
                      className="w-full rounded border border-slate-300 px-2 py-1"
                    >
                      <option value="Open-Width">Open-Width</option>
                      <option value="Tubular">Tubular</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-[10px] font-semibold text-slate-500 block">Nominal Width (in)</label>
                    <input
                      type="number"
                      value={fab.nominalWidthInches}
                      onChange={(e) => {
                        const nom = Number(e.target.value) || 0;
                        setFabrics((prev) =>
                          prev.map((f, i) =>
                            i === idx
                              ? { ...f, nominalWidthInches: nom, usableWidthInches: Math.max(20, nom - 1.5) }
                              : f
                          )
                        );
                      }}
                      className="w-full rounded border border-slate-300 px-2 py-1 font-mono"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-semibold text-slate-500 block">Usable Width (in)</label>
                    <input
                      type="number"
                      step="0.5"
                      value={fab.usableWidthInches}
                      onChange={(e) =>
                        setFabrics((prev) =>
                          prev.map((f, i) =>
                            i === idx ? { ...f, usableWidthInches: Number(e.target.value) || 0 } : f
                          )
                        )
                      }
                      className="w-full rounded border border-slate-300 px-2 py-1 font-mono"
                    />
                  </div>

                  <div>
                    <label className="text-[10px] font-semibold text-slate-500 block">Shrink L % / W %</label>
                    <div className="flex gap-1">
                      <input
                        type="number"
                        step="0.5"
                        value={fab.lengthShrinkagePct}
                        onChange={(e) =>
                          setFabrics((prev) =>
                            prev.map((f, i) =>
                              i === idx ? { ...f, lengthShrinkagePct: Number(e.target.value) || 0 } : f
                            )
                          )
                        }
                        className="w-1/2 rounded border border-slate-300 px-1 py-1 font-mono"
                      />
                      <input
                        type="number"
                        step="0.5"
                        value={fab.widthShrinkagePct}
                        onChange={(e) =>
                          setFabrics((prev) =>
                            prev.map((f, i) =>
                              i === idx ? { ...f, widthShrinkagePct: Number(e.target.value) || 0 } : f
                            )
                          )
                        }
                        className="w-1/2 rounded border border-slate-300 px-1 py-1 font-mono"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="text-[10px] font-semibold text-slate-500 block">Stretch L % / W %</label>
                    <div className="flex gap-1">
                      <input
                        type="number"
                        step="1"
                        value={fab.lengthStretchPct}
                        onChange={(e) =>
                          setFabrics((prev) =>
                            prev.map((f, i) =>
                              i === idx ? { ...f, lengthStretchPct: Number(e.target.value) || 0 } : f
                            )
                          )
                        }
                        className="w-1/2 rounded border border-slate-300 px-1 py-1 font-mono"
                      />
                      <input
                        type="number"
                        step="1"
                        value={fab.widthStretchPct}
                        onChange={(e) =>
                          setFabrics((prev) =>
                            prev.map((f, i) =>
                              i === idx ? { ...f, widthStretchPct: Number(e.target.value) || 0 } : f
                            )
                          )
                        }
                        className="w-1/2 rounded border border-slate-300 px-1 py-1 font-mono"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="text-[10px] font-semibold text-slate-500 block">Nap / Lay Rule</label>
                    <select
                      value={fab.napDirection}
                      onChange={(e) =>
                        setFabrics((prev) =>
                          prev.map((f, i) => (i === idx ? { ...f, napDirection: e.target.value as any } : f))
                        )
                      }
                      className="w-full rounded border border-slate-300 px-1.5 py-1"
                    >
                      <option value="None (Two-Way 0/180)">Two-Way (0/180°)</option>
                      <option value="One-Way (0 Only)">One-Way Nap (0° Only)</option>
                    </select>
                  </div>

                  <div>
                    <label className="text-[10px] font-semibold text-slate-500 block">Stripe / Check Repeat (mm)</label>
                    <div className="flex gap-1">
                      <input
                        type="number"
                        value={fab.stripeRepeatMm}
                        onChange={(e) =>
                          setFabrics((prev) =>
                            prev.map((f, i) =>
                              i === idx ? { ...f, stripeRepeatMm: Number(e.target.value) || 0 } : f
                            )
                          )
                        }
                        className="w-1/2 rounded border border-slate-300 px-1 py-1 font-mono"
                        title="Stripe repeat mm"
                      />
                      <input
                        type="number"
                        value={fab.checkRepeatMm}
                        onChange={(e) =>
                          setFabrics((prev) =>
                            prev.map((f, i) =>
                              i === idx ? { ...f, checkRepeatMm: Number(e.target.value) || 0 } : f
                            )
                          )
                        }
                        className="w-1/2 rounded border border-slate-300 px-1 py-1 font-mono"
                        title="Check repeat mm"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="text-[10px] font-semibold text-slate-500 block">Clearance (mm)</label>
                    <input
                      type="number"
                      value={fab.cuttingClearanceMm}
                      onChange={(e) =>
                        setFabrics((prev) =>
                          prev.map((f, i) =>
                            i === idx ? { ...f, cuttingClearanceMm: Number(e.target.value) || 0 } : f
                          )
                        )
                      }
                      className="w-full rounded border border-slate-300 px-2 py-1 font-mono"
                    />
                  </div>

                  <div>
                    <label className="text-[10px] font-semibold text-slate-500 block">Price (USD)</label>
                    <div className="flex gap-1">
                      <input
                        type="number"
                        step="0.01" min="0"
                        value={fab.priceUSD}
                        onChange={(e) => {
                          const priceUSD = Math.max(0, Number(e.target.value) || 0);
                          setPipelineResult(null);
                          setFabrics(prev => prev.map((f,i) => i === idx ? {...f, priceUSD} : f));
                        }}
                        className="w-1/2 rounded border border-slate-300 px-1 py-1 font-mono"
                      />
                      <select
                        value={fab.priceUnit}
                        onChange={(e) => {
                          const priceUnit = e.target.value as FabricGroupSpec['priceUnit'];
                          setPipelineResult(null);
                          setFabrics(prev => prev.map((f,i) => i === idx ? {...f, priceUnit,
                            priceUSD: priceUnit === 'set' || f.priceUnit === 'set' ? 0 : f.priceUSD
                          } : f));
                        }}
                        className="w-1/2 rounded border border-slate-300 px-1 py-1"
                      >
                        <option value="kg">/kg</option>
                        <option value="metre">/m</option>
                        <option value="yard">/yd</option>
                        {fab.role === 'Collar & Cuff' && <option value="set">/set</option>}
                      </select>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 4: 2D CAD PATTERNS, GRADING & MANUAL ADJUSTMENT */}
      {activeTab === 'patterns' && (
        <div className="space-y-4 text-xs">
          {fashionPanel}
          {!pipelineResult || Object.keys(pipelineResult.gradedPatternsBySize).length === 0 ? (
            <div className="rounded-xl border border-slate-200 bg-white p-8 text-center space-y-3">
              <Scissors className="h-8 w-8 text-teal-600 mx-auto" />
              {pipelineResult?.blockedReason ? (
                <>
                  <p className="font-bold text-rose-700">{pipelineResult.blockedReason}</p>
                  <button
                    type="button"
                    onClick={() => setActiveTab('measurements')}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 px-4 py-2 text-xs font-bold text-white shadow-xs"
                  >
                    <Ruler className="h-3.5 w-3.5" />
                    <span>Review &amp; Map Missing Measurements (Tab 2)</span>
                  </button>
                </>
              ) : (
                <>
                  <p className="font-bold text-slate-800">
                    Vector patterns in mm have not been generated yet.
                  </p>
                  <button
                    type="button"
                    onClick={() => handleRunPipeline()}
                    disabled={isRunning}
                    className="inline-flex items-center gap-2 rounded-xl bg-[#0f1c3f] hover:bg-slate-800 px-5 py-2.5 text-xs font-extrabold text-white shadow-sm disabled:opacity-50"
                  >
                    {isRunning ? (
                      <RefreshCw className="h-4 w-4 animate-spin text-teal-400" />
                    ) : (
                      <Sparkles className="h-4 w-4 text-teal-400" />
                    )}
                    <span>{generateLabel}</span>
                  </button>
                </>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
              {/* Left: Piece List, Validation & Manual Pattern Master Controls */}
              <div className="lg:col-span-5 space-y-4">
                <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                    <span className="font-bold text-slate-900 uppercase">Size &amp; Mode</span>
                    <div className="flex gap-1 bg-slate-100 p-0.5 rounded-lg">
                      <button
                        type="button"
                        onClick={() => setPatternDisplayMode('individual')}
                        className={`px-2 py-1 rounded text-[11px] font-semibold ${
                          patternDisplayMode === 'individual' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600'
                        }`}
                      >
                        Individual Size
                      </button>
                      <button
                        type="button"
                        onClick={() => setPatternDisplayMode('nested')}
                        className={`px-2 py-1 rounded text-[11px] font-semibold ${
                          patternDisplayMode === 'nested' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600'
                        }`}
                      >
                        Nested Graded Stack
                      </button>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-1">
                    {pipelineResult.measurementExtraction.sizeColumns.map((sz) => (
                      <button
                        key={sz}
                        type="button"
                        onClick={() => setActivePatternSizeView(sz)}
                        className={`px-2.5 py-1 rounded font-mono font-bold text-[11px] ${
                          activePatternSizeView === sz
                            ? 'bg-[#0f1c3f] text-white'
                            : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                        }`}
                      >
                        {sz}
                      </button>
                    ))}
                  </div>

                  <div className="divide-y divide-slate-100 max-h-64 overflow-y-auto border rounded-lg border-slate-200">
                    {basePieces.map((p) => (
                      <div
                        key={p.id}
                        onClick={() => setSelectedPieceCode(p.code)}
                        className={`p-2.5 cursor-pointer flex items-center justify-between ${
                          activePiece?.code === p.code ? 'bg-teal-50 border-l-3 border-teal-600' : 'hover:bg-slate-50'
                        }`}
                      >
                        <div>
                          <span className="font-mono font-bold text-slate-900">{p.code}</span>
                          <span className="ml-2 font-semibold text-slate-800">{p.name}</span>
                          <span className="block text-[10px] text-slate-500">
                            {p.widthMm} × {p.heightMm} mm · Cut {p.cuttingQuantity} ({p.mirroredRule}) · {p.fabricRole}
                          </span>
                        </div>
                        <span className="font-mono text-[10px] text-teal-800 font-bold">{p.cuttingAreaSqM} m²</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Pattern Master Manual Adjustment Tool */}
                {activePiece && !pipelineResult.developmentEstimate && (
                  <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
                    <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                      <span className="font-bold text-slate-900 uppercase flex items-center gap-1.5">
                        <Sliders className="h-3.5 w-3.5 text-teal-600" />
                        Pattern Master Manual Tool ({activePiece.code})
                      </span>
                      <button
                        type="button"
                        onClick={() => handleRunPipeline()}
                        className="rounded bg-teal-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-teal-700"
                      >
                        Apply &amp; Re-Nest
                      </button>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="text-[10px] text-slate-500 block">Length Delta (mm)</label>
                        <input
                          type="number"
                          value={manualAdjustments.find((a) => a.pieceCode === activePiece.code)?.lengthDeltaMm ?? 0}
                          onChange={(e) =>
                            handleUpdateManualAdj(activePiece.code, { lengthDeltaMm: Number(e.target.value) || 0 })
                          }
                          className="w-full rounded border border-slate-300 px-2 py-1 font-mono"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] text-slate-500 block">Width Delta (mm)</label>
                        <input
                          type="number"
                          value={manualAdjustments.find((a) => a.pieceCode === activePiece.code)?.widthDeltaMm ?? 0}
                          onChange={(e) =>
                            handleUpdateManualAdj(activePiece.code, { widthDeltaMm: Number(e.target.value) || 0 })
                          }
                          className="w-full rounded border border-slate-300 px-2 py-1 font-mono"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] text-slate-500 block">Seam Allowance (mm)</label>
                        <input
                          type="number"
                          value={
                            manualAdjustments.find((a) => a.pieceCode === activePiece.code)?.seamAllowanceMm ??
                            activePiece.seamAllowanceMm
                          }
                          onChange={(e) =>
                            handleUpdateManualAdj(activePiece.code, { seamAllowanceMm: Number(e.target.value) || 0 })
                          }
                          className="w-full rounded border border-slate-300 px-2 py-1 font-mono"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] text-slate-500 block">Hem Allowance (mm)</label>
                        <input
                          type="number"
                          value={
                            manualAdjustments.find((a) => a.pieceCode === activePiece.code)?.hemAllowanceMm ??
                            activePiece.hemAllowanceMm
                          }
                          onChange={(e) =>
                            handleUpdateManualAdj(activePiece.code, { hemAllowanceMm: Number(e.target.value) || 0 })
                          }
                          className="w-full rounded border border-slate-300 px-2 py-1 font-mono"
                        />
                      </div>
                    </div>
                  </div>
                )}

                {/* Seam & Geometry Validation + Production Approval */}
                <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-900 uppercase">CAD Validation &amp; Sign-Off</span>
                    <button
                      type="button"
                      disabled={resultStale || !pipelineResult.validationReport.canApproveForProduction || useSewFormerAdapter}
                      onClick={() => {
                        const next = !approvedByTechnician;
                        setApprovedByTechnician(next);
                        void handleRunPipeline(next);
                      }}
                      className={`inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-[11px] font-bold ${
                        approvedByTechnician && pipelineResult.maturityStatus === 'Production-Approved'
                          ? 'bg-emerald-600 text-white'
                          : 'bg-amber-100 text-amber-900 border border-amber-300 disabled:opacity-40'
                      }`}
                    >
                      <ShieldCheck className="h-3.5 w-3.5" />
                      <span>
                        {pipelineResult.maturityStatus === 'Production-Approved'
                          ? 'Production-Approved'
                          : 'Approve for Production'}
                      </span>
                    </button>
                  </div>
                  {pipelineResult.validationReport.seamIssues.map((si, i) => (
                    <div key={i} className="rounded bg-amber-50 border border-amber-200 p-2 text-[11px] text-amber-900">
                      <strong>{si.seamName}:</strong> {si.message}
                    </div>
                  ))}
                  {pipelineResult.validationReport.seamIssues.length === 0 &&
                    pipelineResult.validationReport.geometryIssues.length === 0 && (
                      <div className="rounded bg-emerald-50 border border-emerald-200 p-2 text-[11px] text-emerald-900">
                        All closed contours, seam allowances, and mating seam lengths verified in mm.
                      </div>
                    )}
                </div>
              </div>

              {/* Right: Interactive mm CAD Vector Canvas */}
              <div className="lg:col-span-7 rounded-xl border border-slate-200 bg-slate-950 p-5 text-white space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                  <span className="font-mono font-bold text-teal-300">
                    {patternDisplayMode === 'nested'
                      ? `NESTED GRADED STACK (${Object.keys(pipelineResult.gradedPatternsBySize).length} SIZES)`
                      : `${activePiece?.code} · ${activePiece?.name} (${activePiece?.size})`}
                  </span>
                  <div className="flex items-center gap-3 text-[10px] font-mono text-slate-300">
                    <span>■ Cutting Line</span>
                    <span className="text-teal-400">--- Stitching Line</span>
                    <span className="text-rose-400">— Grainline</span>
                    <span className="text-amber-400">● Notches / Drills</span>
                  </div>
                </div>

                {activePiece && (
                  <div className="w-full h-[460px] rounded-lg border border-slate-800 bg-[#0b132b] p-3 flex items-center justify-center">
                    <svg
                      className="w-full h-full"
                      viewBox={`-30 -30 ${Math.max(400, activePiece.widthMm + 120)} ${Math.max(400, activePiece.heightMm + 120)}`}
                    >
                      {patternDisplayMode === 'nested'
                        ? Object.entries(pipelineResult.gradedPatternsBySize).map(([sz, list], idx) => {
                            const match = list.find((x) => x.blockType === activePiece.blockType && x.name === activePiece.name) || list[0];
                            if (!match) return null;
                            const colors = ['#38bdf8', '#14b8a6', '#10b981', '#f59e0b', '#6366f1', '#a855f7'];
                            const col = colors[idx % colors.length];
                            const d =
                              match.cuttingOutlineMm.map((pt, i) => `${i === 0 ? 'M' : 'L'} ${pt.x} ${pt.y}`).join(' ') + ' Z';
                            return (
                              <path
                                key={sz}
                                d={d}
                                fill="none"
                                stroke={col}
                                strokeWidth={sz === activePatternSizeView ? 3 : 1.5}
                                opacity={0.9}
                              />
                            );
                          })
                        : (
                          <g>
                            <path
                              d={
                                activePiece.cuttingOutlineMm
                                  .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${pt.x} ${pt.y}`)
                                  .join(' ') + ' Z'
                              }
                              fill="rgba(20,184,166,0.12)"
                              stroke="#f8fafc"
                              strokeWidth="2.5"
                            />
                            <path
                              d={
                                activePiece.stitchingLineMm
                                  .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${pt.x} ${pt.y}`)
                                  .join(' ') + ' Z'
                              }
                              fill="none"
                              stroke="#2dd4bf"
                              strokeWidth="1.6"
                              strokeDasharray="8 5"
                            />
                            <line
                              x1={activePiece.grainline.start.x}
                              y1={activePiece.grainline.start.y}
                              x2={activePiece.grainline.end.x}
                              y2={activePiece.grainline.end.y}
                              stroke="#fb7185"
                              strokeWidth="2"
                            />
                            {activePiece.foldLines.map((fl) => (
                              <line
                                key={fl.id}
                                x1={fl.start.x}
                                y1={fl.start.y}
                                x2={fl.end.x}
                                y2={fl.end.y}
                                stroke="#38bdf8"
                                strokeWidth="1.5"
                                strokeDasharray="10 6"
                              />
                            ))}
                            {activePiece.notches.map((n) => (
                              <circle key={n.id} cx={n.position.x} cy={n.position.y} r="6" fill="#f59e0b" />
                            ))}
                            {activePiece.drillPoints.map((dp) => (
                              <circle
                                key={dp.id}
                                cx={dp.position.x}
                                cy={dp.position.y}
                                r="5"
                                fill="none"
                                stroke="#ef4444"
                                strokeWidth="2"
                              />
                            ))}
                            {activePiece.darts.map((dt) => (
                              <polyline
                                key={dt.id}
                                points={`${dt.legStart.x},${dt.legStart.y} ${dt.apex.x},${dt.apex.y} ${dt.legEnd.x},${dt.legEnd.y}`}
                                fill="none"
                                stroke="#eab308"
                                strokeWidth="1.8"
                              />
                            ))}
                          </g>
                        )}
                    </svg>
                  </div>
                )}

                {activePiece && (
                  <div className="grid grid-cols-4 gap-2 text-[10px] font-mono bg-slate-900 rounded-lg p-2.5">
                    <div>Width: <strong>{activePiece.widthMm} mm</strong></div>
                    <div>Height: <strong>{activePiece.heightMm} mm</strong></div>
                    <div>Seam / Hem: <strong>{activePiece.seamAllowanceMm} / {activePiece.hemAllowanceMm} mm</strong></div>
                    <div>Shrink Comp: <strong>{activePiece.shrinkageCompensationPct.lengthPct}% L / {activePiece.shrinkageCompensationPct.widthPct}% W</strong></div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 5: MULTI-FABRIC POLYGON MARKERS OR SWEATER YARN ENGINE */}
      {activeTab === 'markers' && (
        <div className="space-y-5 text-xs">
          {fashionPlan && fashionPanel}
          {developmentSummary && <p className="rounded border border-amber-300 bg-amber-50 p-3 font-bold text-amber-900">DEVELOPMENT MARKER — ESTIMATED ONLY. Verified placement and quantity do not verify seam shape or fit. Do not use for cutting or bulk booking.</p>}
          {!pipelineResult || (pipelineResult.markersByFabric.length === 0 && !pipelineResult.sweaterYarnSummary) ? (
            <div className="rounded-xl border border-slate-200 bg-white p-8 text-center space-y-3">
              <Grid className="h-8 w-8 text-teal-600 mx-auto" />
              {pipelineResult?.blockedReason ? (
                <>
                  <p className="font-bold text-rose-700">{pipelineResult.blockedReason}</p>
                  <button
                    type="button"
                    onClick={() => setActiveTab('measurements')}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 px-4 py-2 text-xs font-bold text-white shadow-xs"
                  >
                    <Ruler className="h-3.5 w-3.5" />
                    <span>Review &amp; Map Missing Measurements (Tab 2)</span>
                  </button>
                </>
              ) : (
                <>
                  <p className="font-bold text-slate-800">
                    Optimized polygon markers have not been computed yet.
                  </p>
                  <button
                    type="button"
                    onClick={() => handleRunPipeline()}
                    disabled={isRunning}
                    className="inline-flex items-center gap-2 rounded-xl bg-[#0f1c3f] hover:bg-slate-800 px-5 py-2.5 text-xs font-extrabold text-white shadow-sm disabled:opacity-50"
                  >
                    {isRunning ? (
                      <RefreshCw className="h-4 w-4 animate-spin text-teal-400" />
                    ) : (
                      <Sparkles className="h-4 w-4 text-teal-400" />
                    )}
                    <span>{generateLabel}</span>
                  </button>
                </>
              )}
            </div>
          ) : pipelineResult.sweaterYarnSummary ? (
            <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div>
                  <h3 className="font-bold text-slate-900 uppercase">
                    Flat-Knit &amp; Sweater Yarn Consumption Engine ({pipelineResult.sweaterYarnSummary.gauge})
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    Fully fashioned panel stitch density math ({pipelineResult.sweaterYarnSummary.walesPerCm} wales/cm × {pipelineResult.sweaterYarnSummary.coursesPerCm} courses/cm).
                  </p>
                </div>
                <span className="rounded bg-teal-100 px-3 py-1 font-mono font-bold text-teal-900">
                  {pipelineResult.sweaterYarnSummary.grossKgPerDzn} kg/dzn ({pipelineResult.sweaterYarnSummary.grossLbsPerDzn} lbs/dzn)
                </span>
              </div>
              <table className="w-full text-left text-xs border border-slate-200 rounded-lg overflow-hidden">
                <thead className="bg-[#0f1c3f] text-white">
                  <tr>
                    <th className="p-2.5">Knitted Panel</th>
                    <th className="p-2.5 text-right">Width (mm)</th>
                    <th className="p-2.5 text-right">Length (mm)</th>
                    <th className="p-2.5 text-right">Wales</th>
                    <th className="p-2.5 text-right">Courses</th>
                    <th className="p-2.5 text-right">Net Yarn (g)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {pipelineResult.sweaterYarnSummary.panels.map((p, i) => (
                    <tr key={i}>
                      <td className="p-2.5 font-semibold">{p.panelName}</td>
                      <td className="p-2.5 text-right font-mono">{p.widthMm}</td>
                      <td className="p-2.5 text-right font-mono">{p.lengthMm}</td>
                      <td className="p-2.5 text-right font-mono">{p.wales}</td>
                      <td className="p-2.5 text-right font-mono">{p.courses}</td>
                      <td className="p-2.5 text-right font-mono font-bold">{p.netGrams} g</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="space-y-5">
              {pipelineResult.markersByFabric.map((marker) => (
                <div key={marker.fabricGroupId} className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="rounded bg-[#0f1c3f] px-2.5 py-0.5 font-mono font-bold text-white">
                          {marker.fabricRole}
                        </span>
                        <span className="font-bold text-slate-900">{marker.fabrication}</span>
                        <span className="rounded bg-slate-100 px-2 py-0.5 font-mono text-[10px]">
                          {marker.constructionType} · Spread {(marker.effectiveSpreadWidthMm / 25.4).toFixed(1)}"
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500 mt-1">
                        Strategy: <strong>{marker.selectedStrategy}</strong> · Zero Overlap:{' '}
                        <strong className={marker.overlapVerifiedZero ? 'text-emerald-700' : 'text-rose-700'}>
                          {marker.overlapVerifiedZero ? 'VERIFIED' : 'FAILED'}
                        </strong>{' '}
                        · Exact Qty: <strong>{marker.quantityVerifiedExact ? 'VERIFIED' : 'CHECK'}</strong>
                      </p>
                    </div>
                    <div className="flex items-center gap-3 font-mono">
                      <div className="rounded-lg bg-teal-50 border border-teal-200 px-3 py-1.5 text-center">
                        <span className="text-[10px] text-teal-700 block">Efficiency</span>
                        <strong className="text-sm text-teal-900">{marker.markerEfficiencyPct}%</strong>
                      </div>
                      <div className="rounded-lg bg-slate-50 border border-slate-200 px-3 py-1.5 text-center">
                        <span className="text-[10px] text-slate-500 block">Marker Length</span>
                        <strong className="text-sm text-slate-900">{marker.markerLengthMeters} m</strong>
                      </div>
                    </div>
                  </div>

                  {marker.totalPiecesPlaced > 0 ? (
                    <div className="rounded-xl bg-slate-950 p-3 border border-slate-800">
                      <svg
                        className="w-full h-56"
                        viewBox={`0 0 ${Math.max(500, marker.markerLengthMm)} ${Math.max(200, marker.effectiveSpreadWidthMm)}`}
                        preserveAspectRatio="xMidYMid meet"
                      >
                        <rect
                          x={0}
                          y={0}
                          width={marker.markerLengthMm}
                          height={marker.effectiveSpreadWidthMm}
                          fill="#0b132b"
                          stroke="#334155"
                          strokeWidth="4"
                        />
                        {marker.placedPieces.map((pc) => {
                          const d =
                            pc.cuttingOutlineMm.map((pt, i) => `${i === 0 ? 'M' : 'L'} ${pt.x} ${pt.y}`).join(' ') + ' Z';
                          return (
                            <g key={pc.instanceId}>
                              <path
                                d={d}
                                fill={`${pc.colorHex}33`}
                                stroke={pc.colorHex}
                                strokeWidth="4"
                              />
                              <line
                                x1={pc.grainlineMm.start.x}
                                y1={pc.grainlineMm.start.y}
                                x2={pc.grainlineMm.end.x}
                                y2={pc.grainlineMm.end.y}
                                stroke="#ffffff"
                                strokeOpacity="0.45"
                                strokeWidth="2.5"
                              />
                              <text
                                x={pc.xMm + pc.widthMm / 2}
                                y={pc.yMm + pc.heightMm / 2}
                                fill="#ffffff"
                                fontSize={Math.max(18, Math.min(48, pc.heightMm * 0.16))}
                                fontFamily="monospace"
                                fontWeight="bold"
                                textAnchor="middle"
                              >
                                {pc.pieceCode}
                              </text>
                            </g>
                          );
                        })}
                      </svg>
                    </div>
                  ) : (
                    <div className="p-4 rounded-lg bg-slate-50 text-slate-500">
                      No pattern pieces allocated to this fabric group.
                    </div>
                  )}
                </div>
              ))}

              {/* Optional Multi-Width Comparison Table */}
              {pipelineResult.widthComparisonForShell.length > 0 && (
                <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-3">
                  <h3 className="font-bold text-slate-900 uppercase">
                    Shell Fabric Width Cost Optimization Comparison
                  </h3>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-slate-100 text-slate-700">
                        <tr>
                          <th className="p-2">Nominal Width</th>
                          <th className="p-2">Usable Width</th>
                          <th className="p-2 text-right">Marker Length</th>
                          <th className="p-2 text-right">Efficiency</th>
                          <th className="p-2 text-right">Gross Kg/Pc</th>
                          <th className="p-2 text-right">Cost / Garment</th>
                          <th className="p-2 text-right">Order Cost</th>
                          <th className="p-2 text-center">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {pipelineResult.widthComparisonForShell.map((opt) => (
                          <tr
                            key={opt.nominalWidthInches}
                            className={opt.isRecommendedLowestCost ? 'bg-emerald-50/70 font-semibold' : ''}
                          >
                            <td className="p-2 font-mono">{opt.nominalWidthInches}"</td>
                            <td className="p-2 font-mono">{opt.usableWidthInches}"</td>
                            <td className="p-2 text-right font-mono">{opt.markerLengthMeters} m</td>
                            <td className="p-2 text-right font-mono">{opt.markerEfficiencyPct}%</td>
                            <td className="p-2 text-right font-mono">{opt.grossKgPerPc} kg</td>
                            <td className="p-2 text-right font-mono">${opt.costPerPcUSD}</td>
                            <td className="p-2 text-right font-mono">${opt.totalOrderCostUSD.toLocaleString()}</td>
                            <td className="p-2 text-center">
                              {opt.isRecommendedLowestCost ? (
                                <span className="rounded bg-emerald-600 px-2 py-0.5 text-[10px] font-bold text-white">
                                  LOWEST COST
                                </span>
                              ) : opt.isFeasible ? (
                                <span className="text-slate-500">Feasible</span>
                              ) : (
                                <span className="text-rose-600">Too Narrow</span>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* TAB 6: FINAL CONSUMPTION REPORT & EXPORTS */}
      {activeTab === 'report' && (
        <div className="space-y-5 text-xs">
          {!pipelineResult || pipelineResult.blockedReason ? (
            <div className="rounded-xl border border-slate-200 bg-white p-8 text-center space-y-3">
              <FileSpreadsheet className="h-8 w-8 text-teal-600 mx-auto" />
              {pipelineResult?.blockedReason ? (
                <>
                  <p className="font-bold text-rose-700">{pipelineResult.blockedReason}</p>
                  <button
                    type="button"
                    onClick={() => setActiveTab('measurements')}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 px-4 py-2 text-xs font-bold text-white shadow-xs"
                  >
                    <Ruler className="h-3.5 w-3.5" />
                    <span>Review &amp; Map Missing Measurements (Tab 2)</span>
                  </button>
                </>
              ) : (
                <>
                  <p className="font-bold text-slate-800">
                    Consumption report and exports will appear once CAD &amp; Markers are generated.
                  </p>
                  <button
                    type="button"
                    onClick={() => handleRunPipeline()}
                    disabled={isRunning}
                    className="inline-flex items-center gap-2 rounded-xl bg-[#0f1c3f] hover:bg-slate-800 px-5 py-2.5 text-xs font-extrabold text-white shadow-sm disabled:opacity-50"
                  >
                    {isRunning ? (
                      <RefreshCw className="h-4 w-4 animate-spin text-teal-400" />
                    ) : (
                      <Sparkles className="h-4 w-4 text-teal-400" />
                    )}
                    <span>{generateLabel}</span>
                  </button>
                </>
              )}
            </div>
          ) : (
            <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-6 shadow-xs">
              {developmentSummary && <section className="rounded border border-amber-300 bg-amber-50 p-3 text-amber-900"><h3 className="font-bold">DEVELOPMENT COSTING ESTIMATE — NOT FOR BULK PRODUCTION</h3><p>Review assumptions and actual fabric prices before quoting. Transfer to estimated FOB only; the standard production consumption registry is not updated.</p></section>}
              {developmentSummary && fashionPanel}
              {/* Report Header + Export Buttons */}
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-200 pb-4">
                <div>
                  <span className="text-[10px] font-mono font-bold uppercase text-teal-700">
                    ARINA GLOBAL SOURCING CO. · CONSUMPTION REPORT
                  </span>
                  <h2 className="text-lg font-bold text-slate-900">
                    {pipelineResult.styleMeta.styleNumber} — {pipelineResult.styleMeta.productDescription}
                  </h2>
                  <p className="text-slate-500">
                    Buyer: <strong>{pipelineResult.styleMeta.buyerName}</strong> · {pipelineResult.styleMeta.department} · {pipelineResult.styleMeta.season} · Order:{' '}
                    <strong>{pipelineResult.styleMeta.orderQuantity.toLocaleString()} pcs</strong>
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={!!developmentSummary} title={developmentSummary?'Production cutting export unavailable for development estimates':undefined}
                    onClick={() => {
                      const dxf = exportPatternsToAamaDxf(basePieces);
                      triggerBrowserDownload(dxf, `${styleNumber}_AAMA_ASTM.dxf`, 'application/dxf');
                    }}
                    className="inline-flex items-center gap-1 rounded-lg bg-[#0f1c3f] px-3 py-1.5 font-bold text-white hover:bg-slate-800"
                  >
                    <Download className="h-3.5 w-3.5 text-teal-400" />
                    <span>DXF (AAMA)</span>
                  </button>
                  <button
                    type="button"
                    disabled={!!developmentSummary} title={developmentSummary?'Production cutting export unavailable for development estimates':undefined}
                    onClick={() => {
                      const svg = exportPatternsToSvg(basePieces, `${styleNumber} (${activePatternSizeView})`);
                      triggerBrowserDownload(svg, `${styleNumber}_${activePatternSizeView}.svg`, 'image/svg+xml');
                    }}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-semibold text-slate-800 hover:bg-slate-50"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>SVG Pattern</span>
                  </button>
                  <button
                    type="button"
                    disabled={!!developmentSummary} title={developmentSummary?'Production cutting export unavailable for development estimates':undefined}
                    onClick={() => {
                      const pdfBytes = exportFullScalePatternPdf(basePieces, `${styleNumber} ${activePatternSizeView}`);
                      triggerBrowserDownload(new Uint8Array(pdfBytes), `${styleNumber}_1to1_Pattern.pdf`, 'application/pdf');
                    }}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-semibold text-slate-800 hover:bg-slate-50"
                  >
                    <Printer className="h-3.5 w-3.5" />
                    <span>1:1 PDF Pattern</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const pdfBytes = exportMarkerLayoutPdf(pipelineResult.markersByFabric, styleNumber, buyerName, !!developmentSummary);
                      triggerBrowserDownload(new Uint8Array(pdfBytes), `${styleNumber}${developmentSummary?'_DEVELOPMENT':''}_Markers.pdf`, 'application/pdf');
                    }}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-semibold text-slate-800 hover:bg-slate-50"
                  >
                    <Grid className="h-3.5 w-3.5" />
                    <span>Marker PDF</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const xlsxBytes = exportConsumptionExcelWorkbook(pipelineResult);
                      triggerBrowserDownload(
                        new Uint8Array(xlsxBytes),
                        `${styleNumber}${developmentSummary?'_DEVELOPMENT':''}_Arina_Consumption_Report.xlsx`,
                        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
                      );
                    }}
                    className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 font-bold text-white hover:bg-emerald-700"
                  >
                    <FileSpreadsheet className="h-3.5 w-3.5" />
                    <span>Excel Report</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const pdfBytes = exportConsumptionReportPdf(pipelineResult);
                      triggerBrowserDownload(new Uint8Array(pdfBytes), `${styleNumber}${developmentSummary?'_DEVELOPMENT':''}_Consumption_Report.pdf`, 'application/pdf');
                    }}
                    className="inline-flex items-center gap-1 rounded-lg bg-teal-600 px-3 py-1.5 font-bold text-white hover:bg-teal-700"
                  >
                    <FileText className="h-3.5 w-3.5" />
                    <span>PDF Report</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const json = exportProjectJsonBackup(pipelineResult);
                      triggerBrowserDownload(json, `${styleNumber}_CAD_Backup.json`, 'application/json');
                    }}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-semibold text-slate-800 hover:bg-slate-50"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>JSON Backup</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleSyncToCosting}
                    disabled={!savedReportCurrent || !completeCadReport(pipelineResult)}
                    title={savedReportOutdated?'Recalculate this out-of-date report before syncing to costing':!savedReportCurrent?'Save the report before syncing to costing':undefined}
                    className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-3 py-1.5 font-bold text-white hover:bg-indigo-700"
                  >
                    <ArrowRight className="h-3.5 w-3.5" />
                    <span>{developmentSummary?'Open Estimated FOB Costing':'Sync FOB Costing'}</span>
                  </button>
                </div>
              </div>

              <ConsumptionSteps
                report={pipelineResult}
                pct={reportWastageRates.length === 1 ? reportWastageRates[0] : null}
                outdated={savedReportOutdated}
                unsaved={!!activeWastageDraft}
                onChange={handleReportWastageChange}
                onSave={() => void saveReportWastage()}
                onRecalculate={() => void handleRunPipeline()}
              />

              {/* Fabric cost at the final consumption */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="rounded-xl border border-teal-200 bg-teal-50 p-3">
                  <span className="text-xs text-teal-800 font-bold block">Final weight / dozen</span>
                  <strong className="text-base font-mono text-teal-900">{pipelineResult.totals.grossKgPerDzn} kg</strong>
                  <span className="text-xs text-teal-700 block">{pipelineResult.totals.grossKgPerPc} kg/pc</span>
                </div>
                <div className="rounded-xl border border-indigo-200 bg-indigo-50 p-3">
                  <span className="text-xs text-indigo-800 font-bold block">Fabric cost / piece</span>
                  <strong className="text-base font-mono text-indigo-900">${pipelineResult.totals.totalFabricCostPerPcUSD}</strong>
                  <span className="text-xs text-indigo-700 block">${pipelineResult.totals.totalFabricCostPerDznUSD}/dzn</span>
                </div>
                <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3">
                  <span className="text-xs text-emerald-800 font-bold block">Total order fabric</span>
                  <strong className="text-base font-mono text-emerald-900">${pipelineResult.totals.totalOrderCostUSD.toLocaleString()}</strong>
                  <span className="text-xs text-emerald-700 block">
                    {(pipelineResult.totals.grossKgPerPc * pipelineResult.styleMeta.orderQuantity).toFixed(1)} kg total
                  </span>
                </div>
              </div>

              {/* DXF Interoperability Verification Status */}
              {dxfAuditResult && (
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                  <span className="font-bold text-slate-800">
                    AAMA / ASTM D6673 DXF Interoperability Check:
                  </span>
                  <span className="font-mono text-emerald-800 font-semibold">
                    {dxfAuditResult.valid ? 'PASSED' : 'CHECK'} · Closed Cutting Polylines: {dxfAuditResult.closedCuttingPolylines} · Stitching Lines: {dxfAuditResult.stitchingPolylines} · Grainlines: {dxfAuditResult.grainlinesCount} · Notches: {dxfAuditResult.notchesCount}
                  </span>
                </div>
              )}

              <PieceReport result={pipelineResult}/>
              {/* Multi-Fabric Consumption Table */}
              {pipelineResult.consumptionByFabric.length > 0 && (
                <div className="overflow-x-auto rounded-xl border border-slate-200">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-[#0f1c3f] text-white">
                      <tr>
                        <th className="p-2.5">Fabric Role</th>
                        <th className="p-2.5">Fabrication (GSM)</th>
                        <th className="p-2.5 text-right">Marker (m)</th>
                        <th className="p-2.5 text-right">Eff %</th>
                        <th className="p-2.5 text-right">Net Kg/Pc</th>
                        <th className="p-2.5 text-right">Gross Kg/Pc</th>
                        <th className="p-2.5 text-right">Gross Kg/Dzn</th>
                        <th className="p-2.5 text-right">Gross Yds/Dzn</th>
                        <th className="p-2.5 text-right">Cost/Pc</th>
                        <th className="p-2.5 text-right">Order Kg</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {pipelineResult.consumptionByFabric.map((c) => (
                        <tr key={c.fabricGroupId}>
                          <td className="p-2.5 font-bold">{c.fabricRole}</td>
                          <td className="p-2.5">{c.fabrication} ({c.gsm} GSM · {c.constructionType})</td>
                          <td className="p-2.5 text-right font-mono">{c.markerLengthMeters}</td>
                          <td className="p-2.5 text-right font-mono">{c.markerEfficiencyPct}%</td>
                          <td className="p-2.5 text-right font-mono">{c.netKgPerPc}</td>
                          <td className="p-2.5 text-right font-mono font-semibold">{c.grossKgPerPc}</td>
                          <td className="p-2.5 text-right font-mono font-bold text-teal-800">{c.grossKgPerDzn}</td>
                          <td className="p-2.5 text-right font-mono">{c.grossYardsPerDzn}</td>
                          <td className="p-2.5 text-right font-mono">${c.fabricCostPerPcUSD}</td>
                          <td className="p-2.5 text-right font-mono font-bold">{c.totalOrderGrossKg}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* MODAL: PASTE MEASUREMENT TABLE */}
      {isPasteOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
          <div className="w-full max-w-2xl rounded-2xl bg-white p-6 shadow-xl space-y-4 text-xs">
            <h3 className="text-base font-bold text-slate-900">Paste Measurement Chart (Any Size Columns / Fractions)</h3>
            <textarea
              rows={8}
              value={pasteText}
              onChange={(e) => setPasteText(e.target.value)}
              placeholder={`POM Code\tDescription\tTol\tXS\tS\tM\tL\tXL\t2XL\t3XL\nPOM-01\t1/2 Chest Width\t1.0\t49\t51.5\t54\t57\t60\t63\t66`}
              className="w-full rounded-xl border border-slate-300 bg-slate-50 p-3 font-mono"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setIsPasteOpen(false)}
                className="rounded-lg border border-slate-300 px-4 py-2 font-semibold"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleApplyPasteMeasurements}
                className="rounded-lg bg-teal-600 px-4 py-2 font-bold text-white hover:bg-teal-700"
              >
                Parse &amp; Load Chart
              </button>
            </div>
          </div>
        </div>
      )}
    </fieldset>
  );
};


const reviewFields = {
  body: 'Body and sleeve fabric', collar: 'Collar', cuff: 'Cuffs',
  rib: 'Flat-knit rib and tipping', other: 'Placket, trims and other fabrics',
  feasibility: 'Sampling feasibility and conflicts', checks: 'Evidence still needed'
};
type FabricReport = Record<keyof typeof reviewFields, string>;

function FabricReview({images, chart, block}: {
  images: GarmentVisionImageInput[], chart: MeasurementExtractionResult, block: string
}) {
  const inputs = useMemo(() => ({images, chart, block}), [images, chart, block]);
  const [state, setState] = useState<{inputs: typeof inputs, report?: FabricReport, error?: string}>();
  const current = state?.inputs === inputs ? state : undefined;
  const busy = !!state && !state.report && !state.error;
  const ready = images.length > 0 && !/_Standard_Spec\.xlsx$/i.test(chart.sourceFileName)
    && chart.rows.some(row => chart.sizeColumns.some(size => Number.isFinite(row.valuesBySize[size])));
  async function review() {
    setState({inputs});
    try {
      const headers: Record<string,string> = {'Content-Type':'application/json'};
      const key = getSessionSecret('secure_gemini_api_key');
      if (key) headers['x-gemini-api-key'] = key;
      const res = await fetch('/api/cad-universal/vision-spec', {
        method:'POST', headers, signal: AbortSignal.timeout(90000),
        body:JSON.stringify({
          images: await Promise.all(images.slice(0, 6).map(async ({dataUrl,angle}) => ({dataUrl:await resolveCatalogImageDataUrl(dataUrl),angle}))),
          fabricReview: {block, baseSize:chart.baseSize, sizes:chart.sizeColumns,
            rows:chart.rows.map(({description,unit,measurementBasis,valuesBySize}) =>
              ({description,unit,measurementBasis,valuesBySize}))}
        })
      });
      const result = await res.json();
      if (!res.ok || !result.success || !Object.keys(reviewFields).every(k =>
        typeof result.data?.[k] === 'string' && result.data[k].trim())) {
        setState({inputs,error:res.status === 400 ? 'Check your Gemini key and image formats.' :
          'Incomplete review. Check Gemini access and quota, then retry.'});
        return;
      }
      setState({inputs,report:result.data});
    } catch {
      setState({inputs,error:'Review unavailable. Check your connection and retry.'});
    }
  }
  return <section className="rounded-xl border border-teal-200 bg-teal-50 p-4 text-sm text-slate-800 space-y-2">
    <h3 className="font-bold">Step 3 · AI fabric and construction review</h3>
    <p>{chart.sourceFileName} · {chart.rows.length} rows · {chart.sizeColumns.join(' / ')}</p>
    <p>{ready ? 'Review sends the first '+Math.min(images.length,6)+' photos and current measurement rows to Gemini. API charges may apply.' :
      'Add garment photos and import or paste your measurement chart. Include close-ups of the body, collar and cuffs.'}</p>
    <button type="button" disabled={!ready || busy} onClick={review}
      className="rounded-lg bg-teal-700 px-4 py-2 text-white disabled:opacity-50">
      {busy ? 'Reviewing…' : 'Analyse fabric with Gemini'}</button>
    <div aria-live="polite">{current?.error}
      {current?.report && <dl>{(Object.keys(reviewFields) as (keyof FabricReport)[]).map(k =>
        <div key={k} className="border-t border-teal-200 py-2">
          <dt className="font-bold">{reviewFields[k]}</dt><dd>{current.report?.[k]}</dd>
        </div>)}</dl>}
    </div>
    <p className="text-xs">Advisory only. Confirm fibre content, GSM, gauge, shrinkage and recovery with the mill or sample tests. This review does not approve construction or change costing.</p>
  </section>;
}
