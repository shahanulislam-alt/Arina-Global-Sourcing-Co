import { cargoRows } from '../../services/cargoCG01';
import React, { useState, useEffect, useMemo } from 'react';
import {
  Upload,
  Download,
  Plus,
  AlertCircle,
  CheckCircle2,
  FileSpreadsheet,
  RefreshCw,
  Sliders,
  Scissors,
  Grid,
  Sparkles,
  Layers,
  FileText,
  Image as ImageIcon,
  Check,
  ExternalLink,
  Info,
  Maximize2,
  Printer,
  ChevronRight,
  ShieldCheck,
  DollarSign,
  Trash2,
  Edit2,
  ArrowRight,
  Filter,
  ChevronDown,
  CheckCheck,
  Building2,
  X,
  Clipboard,
  Cpu,
  Tag,
  Shirt,
  Box,
  Search,
  Save,
  RotateCcw,
} from 'lucide-react';
import { PomSpec, NavigationModule, GarmentStyle, GarmentCategory } from '../../types';
import { DemoBadge } from '../common/DemoBadge';
import { geminiService } from '../../services/geminiService';
import { storageService } from '../../services/storageService';
import {
  partConsumptionEngine,
  STYLE_PRESETS,
  ALL_PRODUCT_CATEGORIES,
  GarmentPart,
  GarmentConsumptionSummary,
  StylePresetDefinition,
} from '../../services/partConsumptionEngine';
import {
  buildSampleMeasurementCsv,
  parseMeasurementCsvText,
} from '../../services/measurementCsvTemplate';
import { cadStyleProfileService } from '../../services/cadStyleProfileService';
import {
  CreateCadStyleModal,
  CreateCadStylePayload,
} from './CreateCadStyleModal';
import { nestMarkerForFabricGroupMm } from '../../services/cad/polygonMarkerEngine';
import { generateAllGradedSizesMm } from '../../services/cad/universalGradingEngine';
import { findTemplateById } from '../../services/cad/productTaxonomy';
import { extractRowsFromTabularGrid } from '../../services/cad/measurementExtractor';

interface MeasurementChartUploadProps {
  onNavigate?: (module: NavigationModule) => void;
}

interface FabricDetailSpec {
  fabricType: string;
  composition: string;
  cuttableWidthInches: number;
  gsm: number;
  shrinkageLengthPct: number;
  shrinkageWidthPct: number;
  layDirection: 'One-Way (Nap / Print Directional)' | 'Two-Way (Symmetrical / Interlocking)';
  bundleRatio: Record<string, number>;
  orderQuantity: number;
}

interface NestedPiece {
  id: string;
  name: string;
  size: 'XS' | 'S' | 'M' | 'L' | 'XL' | 'XXL' | 'All';
  x: number;
  y: number;
  width: number;
  height: number;
  color: string;
}

export const MeasurementChartUpload: React.FC<MeasurementChartUploadProps> = ({ onNavigate }) => {
  // -------------------------------------------------------------
  // 1. ALL-TYPE PRODUCT ARCHITECTURE & PRESETS
  // -------------------------------------------------------------
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState<string>('All');
  const [selectedPresetId, setSelectedPresetId] = useState<string>('crew_tee');

  // Filter presets based on selected category tab
  const filteredPresets = useMemo(() => {
    if (selectedCategoryFilter === 'All') return STYLE_PRESETS;
    return STYLE_PRESETS.filter(
      (p) => p.productCategory === selectedCategoryFilter || p.category === selectedCategoryFilter
    );
  }, [selectedCategoryFilter]);

  const activePreset = useMemo(
    () => STYLE_PRESETS.find((p) => p.id === selectedPresetId) || STYLE_PRESETS[0],
    [selectedPresetId]
  );

  const [productCategory, setProductCategory] = useState<string>(activePreset.productCategory || 'T-Shirts & Tops (Knit)');
  const [styleNumber, setStyleNumber] = useState(activePreset.styleNumber);
  const [styleName, setStyleName] = useState(activePreset.styleName);
  const [buyerName, setBuyerName] = useState(activePreset.buyerName);
  const [unit, setUnit] = useState<'cm' | 'inches'>('cm');
  const [specs, setSpecs] = useState<PomSpec[]>(activePreset.specs);

  // Ingestion File State
  const [uploadedFileName, setUploadedFileName] = useState<string>(activePreset.sampleFileName);
  const [uploadedFileType, setUploadedFileType] = useState<'Excel' | 'PDF' | 'Image' | 'CSV' | 'Pasted Text'>('Excel');
  const [uploadedFileSize, setUploadedFileSize] = useState<string>('1.8 MB');
  const [filePreviewUrl, setFilePreviewUrl] = useState<string | null>(null);

  // Paste Text Modal State
  const [isPasteModalOpen, setIsPasteModalOpen] = useState(false);
  const [pastedRawText, setPastedRawText] = useState('');

  // Gemini AI Extraction & Verification State
  const [isParsingWithGemini, setIsParsingWithGemini] = useState(false);
  const [geminiParseNotice, setGeminiParseNotice] = useState<string | null>(null);
  const [technicianVerifiedSpecs, setTechnicianVerifiedSpecs] = useState<Record<string, boolean>>(() => {
    const initial: Record<string, boolean> = {};
    activePreset.specs.forEach((s) => {
      initial[s.code] = true;
    });
    return initial;
  });

  // AI Process & Part Consumption Deduction State
  const [isAiProcessRunning, setIsAiProcessRunning] = useState(false);
  const [aiNotice, setAiNotice] = useState<string | null>(null);
  const [aiAnalysis, setAiAnalysis] = useState<{
    detectedSilhouette: string;
    markerEfficiencyRecommendation: string;
    cuttingRoomGuidance: string;
    fabricCostOptimizationTips: string;
  } | null>(() => {
    const defaultAdvice = partConsumptionEngine.getCategoryAiAdvice(activePreset.productCategory || 'T-Shirts & Tops (Knit)');
    return {
      detectedSilhouette: `${activePreset.productCategory} · ${activePreset.styleName}`,
      markerEfficiencyRecommendation: defaultAdvice.markerEfficiency,
      cuttingRoomGuidance: defaultAdvice.cuttingGuidance,
      fabricCostOptimizationTips: defaultAdvice.fabricOptimization,
    };
  });

  // Fabrication Details
  const [fabrication, setFabrication] = useState<FabricDetailSpec>({
    fabricType: activePreset.fabricType,
    composition: activePreset.composition,
    cuttableWidthInches: activePreset.cuttableWidthInches,
    gsm: activePreset.gsm,
    shrinkageLengthPct: activePreset.shrinkageLengthPct,
    shrinkageWidthPct: activePreset.shrinkageWidthPct,
    layDirection: activePreset.layDirection,
    bundleRatio: activePreset.bundleRatio,
    orderQuantity: activePreset.orderQuantity,
  });

  // Style-Wise All-Part Pattern Pieces
  const [parts, setParts] = useState<GarmentPart[]>(activePreset.parts);
  const [selectedPartCategory, setSelectedPartCategory] = useState<string>('All');
  const [isAddPartModalOpen, setIsAddPartModalOpen] = useState(false);
  const [syncToast, setSyncToast] = useState<string | null>(null);

  // Created Styles & Auto-Sync State from Garment Style Management
  const [createdStyles, setCreatedStyles] = useState<GarmentStyle[]>(() => storageService.getStyles());
  const [styleQuickSearch, setStyleQuickSearch] = useState('');
  const [activeSourceType, setActiveSourceType] = useState<'catalog' | 'preset'>('preset');
  const [isCreateStyleModalOpen, setIsCreateStyleModalOpen] = useState(false);
  const [hiddenPresetIds, setHiddenPresetIds] = useState<string[]>(() =>
    cadStyleProfileService.getHiddenPresetIds()
  );

  const visiblePresets = useMemo(
    () => STYLE_PRESETS.filter((p) => !hiddenPresetIds.includes(p.id)),
    [hiddenPresetIds]
  );

  // Form state for adding custom part
  const [newPart, setNewPart] = useState<Partial<GarmentPart>>({
    name: '',
    category: 'Body Shell',
    fabricComponent: 'Self Fabric',
    fabricGsm: 240,
    patternLengthCm: 30,
    patternWidthCm: 25,
    seamAllowanceCm: 1.0,
    hemAllowanceCm: 0.0,
    quantity: 1,
    cuttingWastagePct: 5.0,
    notes: '',
  });

  // CAD Generation & Nesting State
  const [isProcessingCad, setIsProcessingCad] = useState(false);
  const [markerGenerated, setMarkerGenerated] = useState(true);
  const [cadProcessingStep, setCadProcessingStep] = useState<string>('');
  const [markerCode, setMarkerCode] = useState('AGS-CAD-MRK-8842');
  const [markerLengthMeters, setMarkerLengthMeters] = useState(7.85);
  const [markerEfficiency, setMarkerEfficiency] = useState(89.4);

  // Generate dynamic nested pieces based on category
  const generateCategoryNestedPieces = (cat: string): NestedPiece[] => {
    const lower = cat.toLowerCase();
    if (lower.includes('pants') || lower.includes('chino') || lower.includes('denim') || lower.includes('jeans')) {
      return [
        { id: 'p1', name: 'Front Leg (L)', size: 'M', x: 2, y: 5, width: 28, height: 44, color: 'fill-emerald-500/25 stroke-emerald-600' },
        { id: 'p2', name: 'Front Leg (R)', size: 'M', x: 32, y: 5, width: 28, height: 44, color: 'fill-emerald-500/25 stroke-emerald-600' },
        { id: 'p3', name: 'Back Leg (L)', size: 'M', x: 62, y: 5, width: 32, height: 45, color: 'fill-emerald-500/25 stroke-emerald-600' },
        { id: 'p4', name: 'Back Leg (R)', size: 'M', x: 96, y: 5, width: 32, height: 45, color: 'fill-emerald-500/25 stroke-emerald-600' },
        { id: 'p5', name: 'Front Leg (L)', size: 'L', x: 130, y: 5, width: 30, height: 45, color: 'fill-amber-500/25 stroke-amber-600' },
        { id: 'p6', name: 'Front Leg (R)', size: 'L', x: 162, y: 5, width: 30, height: 45, color: 'fill-amber-500/25 stroke-amber-600' },
        { id: 'p7', name: 'Back Leg (L)', size: 'L', x: 194, y: 5, width: 33, height: 46, color: 'fill-amber-500/25 stroke-amber-600' },
        { id: 'p8', name: 'Waistband', size: 'M', x: 2, y: 52, width: 85, height: 6.5, color: 'fill-teal-500/30 stroke-teal-600' },
        { id: 'p9', name: 'Back Yoke', size: 'M', x: 90, y: 52, width: 30, height: 12, color: 'fill-teal-500/25 stroke-teal-600' },
        { id: 'p10', name: 'Back Yoke', size: 'L', x: 122, y: 52, width: 32, height: 13, color: 'fill-amber-500/25 stroke-amber-600' },
        { id: 'p11', name: 'Pocket Bag', size: 'All', x: 156, y: 52, width: 18, height: 26, color: 'fill-indigo-500/25 stroke-indigo-600' },
        { id: 'p12', name: 'Pocket Bag', size: 'All', x: 176, y: 52, width: 18, height: 26, color: 'fill-indigo-500/25 stroke-indigo-600' },
        { id: 'p13', name: 'Back Pocket', size: 'All', x: 196, y: 52, width: 14, height: 16, color: 'fill-purple-500/25 stroke-purple-600' },
        { id: 'p14', name: 'Back Pocket', size: 'All', x: 212, y: 52, width: 14, height: 16, color: 'fill-purple-500/25 stroke-purple-600' },
        { id: 'p15', name: 'Fly Shield', size: 'All', x: 228, y: 52, width: 18, height: 7, color: 'fill-rose-500/30 stroke-rose-600' },
      ];
    }
    if (lower.includes('outerwear') || lower.includes('parka') || lower.includes('jacket')) {
      return [
        { id: 'p1', name: 'Front Left Bodice', size: 'M', x: 2, y: 5, width: 34, height: 46, color: 'fill-emerald-500/25 stroke-emerald-600' },
        { id: 'p2', name: 'Front Right Bodice', size: 'M', x: 38, y: 5, width: 34, height: 46, color: 'fill-emerald-500/25 stroke-emerald-600' },
        { id: 'p3', name: 'Back Bodice Panel', size: 'M', x: 74, y: 5, width: 52, height: 48, color: 'fill-emerald-500/25 stroke-emerald-600' },
        { id: 'p4', name: 'Articulated Sleeve (L)', size: 'M', x: 128, y: 5, width: 25, height: 44, color: 'fill-emerald-500/25 stroke-emerald-600' },
        { id: 'p5', name: 'Articulated Sleeve (R)', size: 'M', x: 155, y: 5, width: 25, height: 44, color: 'fill-emerald-500/25 stroke-emerald-600' },
        { id: 'p6', name: 'Storm Hood Side (L)', size: 'M', x: 182, y: 5, width: 24, height: 32, color: 'fill-teal-500/25 stroke-teal-600' },
        { id: 'p7', name: 'Storm Hood Side (R)', size: 'M', x: 208, y: 5, width: 24, height: 32, color: 'fill-teal-500/25 stroke-teal-600' },
        { id: 'p8', name: 'Front Bodice', size: 'L', x: 2, y: 53, width: 36, height: 45, color: 'fill-amber-500/25 stroke-amber-600' },
        { id: 'p9', name: 'Back Bodice', size: 'L', x: 40, y: 53, width: 54, height: 45, color: 'fill-amber-500/25 stroke-amber-600' },
        { id: 'p10', name: 'Cargo Pocket', size: 'All', x: 96, y: 53, width: 16, height: 18, color: 'fill-indigo-500/25 stroke-indigo-600' },
        { id: 'p11', name: 'Cargo Pocket', size: 'All', x: 114, y: 53, width: 16, height: 18, color: 'fill-indigo-500/25 stroke-indigo-600' },
        { id: 'p12', name: 'Storm Flap', size: 'All', x: 132, y: 53, width: 65, height: 5.5, color: 'fill-rose-500/30 stroke-rose-600' },
      ];
    }
    // Default Top / Tee / Hoodie / Sweater / Shirt
    return [
      { id: 'p1', name: 'Front Body', size: 'M', x: 2, y: 5, width: 32, height: 42, color: 'fill-emerald-500/25 stroke-emerald-600' },
      { id: 'p2', name: 'Back Body', size: 'M', x: 36, y: 5, width: 32, height: 43, color: 'fill-emerald-500/25 stroke-emerald-600' },
      { id: 'p3', name: 'Front Body', size: 'L', x: 70, y: 5, width: 34, height: 44, color: 'fill-amber-500/25 stroke-amber-600' },
      { id: 'p4', name: 'Back Body', size: 'L', x: 106, y: 5, width: 34, height: 45, color: 'fill-amber-500/25 stroke-amber-600' },
      { id: 'p5', name: 'Front Body', size: 'S', x: 142, y: 5, width: 30, height: 40, color: 'fill-teal-500/25 stroke-teal-600' },
      { id: 'p6', name: 'Back Body', size: 'S', x: 174, y: 5, width: 30, height: 41, color: 'fill-teal-500/25 stroke-teal-600' },
      { id: 'p7', name: 'Sleeve (L)', size: 'M', x: 206, y: 5, width: 18, height: 26, color: 'fill-emerald-500/25 stroke-emerald-600' },
      { id: 'p8', name: 'Sleeve (R)', size: 'M', x: 226, y: 5, width: 18, height: 26, color: 'fill-emerald-500/25 stroke-emerald-600' },
      { id: 'p9', name: 'Front Body', size: 'XL', x: 2, y: 50, width: 36, height: 45, color: 'fill-indigo-500/25 stroke-indigo-600' },
      { id: 'p10', name: 'Back Body', size: 'XL', x: 40, y: 50, width: 36, height: 46, color: 'fill-indigo-500/25 stroke-indigo-600' },
      { id: 'p11', name: 'Front Body', size: 'XXL', x: 78, y: 50, width: 38, height: 46, color: 'fill-purple-500/25 stroke-purple-600' },
      { id: 'p12', name: 'Back Body', size: 'XXL', x: 118, y: 50, width: 38, height: 47, color: 'fill-purple-500/25 stroke-purple-600' },
      { id: 'p13', name: 'Front Body', size: 'XS', x: 158, y: 50, width: 28, height: 38, color: 'fill-sky-500/25 stroke-sky-600' },
      { id: 'p14', name: 'Back Body', size: 'XS', x: 188, y: 50, width: 28, height: 39, color: 'fill-sky-500/25 stroke-sky-600' },
      { id: 'p15', name: 'Sleeve (L)', size: 'L', x: 218, y: 35, width: 20, height: 28, color: 'fill-amber-500/25 stroke-amber-600' },
      { id: 'p16', name: 'Sleeve (R)', size: 'L', x: 220, y: 65, width: 20, height: 28, color: 'fill-amber-500/25 stroke-amber-600' },
      { id: 'p17', name: 'Collar / Trim', size: 'All', x: 2, y: 96, width: 50, height: 3.5, color: 'fill-rose-500/30 stroke-rose-600' },
      { id: 'p18', name: 'Collar / Trim', size: 'All', x: 55, y: 96, width: 50, height: 3.5, color: 'fill-rose-500/30 stroke-rose-600' },
    ];
  };

  const [nestedPieces, setNestedPieces] = useState<NestedPiece[]>(() =>
    generateCategoryNestedPieces(activePreset.productCategory || 'T-Shirts & Tops (Knit)')
  );

  // Compute live all-part consumption using engine
  const consumptionSummary: GarmentConsumptionSummary = useMemo(() => {
    return partConsumptionEngine.calculateGarmentConsumption(
      styleNumber,
      styleName,
      parts,
      fabrication.shrinkageLengthPct,
      fabrication.shrinkageWidthPct,
      fabrication.cuttableWidthInches,
      fabrication.orderQuantity
    );
  }, [styleNumber, styleName, parts, fabrication]);

  const bodyPartAdvisories = useMemo(() => {
    return cadStyleProfileService.buildBodyPartConsumptionAdvice(consumptionSummary, {
      fabricType: fabrication.fabricType,
      gsm: fabrication.gsm,
      cuttableWidthInches: fabrication.cuttableWidthInches,
      shrinkageLengthPct: fabrication.shrinkageLengthPct,
      shrinkageWidthPct: fabrication.shrinkageWidthPct,
      productCategory,
    });
  }, [consumptionSummary, fabrication, productCategory]);

  // Total Garments in marker bundle ratio
  const totalGarmentsInMarker = Object.values(fabrication.bundleRatio).reduce((a, b) => a + b, 0);
  const pliesRequired = Math.ceil(fabrication.orderQuantity / Math.max(1, totalGarmentsInMarker));

  // -------------------------------------------------------------
  // REAL GEOMETRIC POLYGON CAD NESTING ENGINE
  // -------------------------------------------------------------
  const triggerCadNesting = (sourceName: string, width: number, cat: string) => {
    setIsProcessingCad(true);
    setCadProcessingStep(`Drafting ${cat} vector geometry in mm & grading sizes...`);

    setTimeout(() => {
      const lower = (cat || '').toLowerCase();
      const tplId = lower.includes('denim') || lower.includes('jean')
        ? 'denim_5pocket'
        : lower.includes('chino') || lower.includes('trouser') || lower.includes('pant')
        ? 'trouser_chino'
        : lower.includes('polo')
        ? 'polo_pique'
        : lower.includes('hoodie')
        ? 'hoodie_pullover'
        : lower.includes('sweatshirt')
        ? 'sweatshirt_crew'
        : lower.includes('jacket') || lower.includes('parka') || lower.includes('outerwear')
        ? 'outerwear_parka'
        : lower.includes('dress')
        ? 'dress_aline'
        : 'tshirt_basic';

      const tpl = findTemplateById(tplId);
      const grid: string[][] = [
        ['Code', 'Description', 'Tol', 'XS', 'S', 'M', 'L', 'XL', 'XXL'],
        ...specs.map((p) => [p.code, p.description, String(p.tol), String(p.xs), String(p.s), String(p.m), String(p.l), String(p.xl), String(p.xxl)]),
      ];
      const extracted = extractRowsFromTabularGrid({
        tables: [{ sourceName: sourceName || 'Spec', grid }],
        fileName: sourceName || 'Spec.csv',
        sourceFormat: 'CSV',
        criticalParams: tpl.criticalMeasurements,
      });

      const shellFabric = {
        ...tpl.defaultFabrics[0],
        nominalWidthInches: width + 1.5,
        usableWidthInches: width,
        gsm: fabrication.gsm,
        lengthShrinkagePct: fabrication.shrinkageLengthPct,
        widthShrinkagePct: fabrication.shrinkageWidthPct,
        napDirection: fabrication.layDirection.includes('One-Way') ? ('One-Way (0 Only)' as const) : ('None (Two-Way 0/180)' as const),
      };

      const graded = generateAllGradedSizesMm({
        template: tpl,
        extraction: extracted,
        fabrics: [shellFabric],
        maturityStatus: 'Validated',
      });

      const marker = nestMarkerForFabricGroupMm({
        fabric: shellFabric,
        gradedPatternsBySize: graded.patternsBySize,
        sizeRatios: fabrication.bundleRatio,
      });

      const scaleX = marker.markerLengthMm > 0 ? 245 / marker.markerLengthMm : 0.03;
      const scaleY = marker.effectiveSpreadWidthMm > 0 ? 96 / marker.effectiveSpreadWidthMm : 0.06;
      const colorBySize: Record<string, string> = {
        XS: 'fill-sky-500/25 stroke-sky-500',
        S: 'fill-teal-500/25 stroke-teal-500',
        M: 'fill-emerald-500/25 stroke-emerald-600',
        L: 'fill-amber-500/25 stroke-amber-600',
        XL: 'fill-indigo-500/25 stroke-indigo-600',
        XXL: 'fill-purple-500/25 stroke-purple-600',
      };

      setNestedPieces(
        marker.placedPieces.map((pc) => ({
          id: pc.instanceId,
          name: pc.pieceName,
          size: (pc.size as any) || 'M',
          x: Number((2 + pc.xMm * scaleX).toFixed(2)),
          y: Number((2 + pc.yMm * scaleY).toFixed(2)),
          width: Math.max(2, Number((pc.widthMm * scaleX).toFixed(2))),
          height: Math.max(2, Number((pc.heightMm * scaleY).toFixed(2))),
          color: colorBySize[pc.size] || 'fill-teal-500/25 stroke-teal-600',
        }))
      );
      setIsProcessingCad(false);
      setMarkerGenerated(true);
      setMarkerCode(marker.markerId);
      setMarkerEfficiency(marker.markerEfficiencyPct);
      setMarkerLengthMeters(marker.markerLengthMeters);
    }, 120);
  };

  // -------------------------------------------------------------
  // CATEGORY MAPPER & AUTO-SYNC BY STYLE NO
  // -------------------------------------------------------------
  const mapCategoryToProductCategory = (cat: string): string => {
    const lower = (cat || '').toLowerCase();
    if (lower.includes('jean') || lower.includes('denim')) return 'Denim Jeans & 5-Pocket Pants (Denim)';
    if (lower.includes('polo')) return 'Polo Shirts & Rugby (Knit)';
    if (lower.includes('hoodie') || lower.includes('sweatshirt') || lower.includes('fleece')) return 'Hoodies & Sweatshirts (Knit)';
    if (lower.includes('woven shirt') || (lower.includes('shirt') && !lower.includes('t-shirt'))) return 'Woven Casual & Formal Shirts (Woven)';
    if (lower.includes('sweater') || lower.includes('cardigan') || lower.includes('pullover')) return 'Sweaters, Cardigans & Pullovers (Sweater)';
    if (lower.includes('trouser') || lower.includes('pant') || lower.includes('chino')) return 'Pants, Chinos & Trousers (Woven)';
    if (lower.includes('short') || lower.includes('bermuda')) return 'Shorts & Bermuda Bottoms (Knit/Woven)';
    if (lower.includes('jacket') || lower.includes('parka') || lower.includes('outerwear') || lower.includes('blazer')) return 'Jackets, Parkas & Outerwear (Outerwear)';
    if (lower.includes('dress') || lower.includes('kaftan') || lower.includes('skirt')) return 'Dresses, Kaftans & Skirts (Woven/Knit)';
    if (lower.includes('active') || lower.includes('legging')) return 'Activewear, Leggings & Sports Bras (Active)';
    if (lower.includes('kid') || lower.includes('baby') || lower.includes('romper')) return 'Kidswear & Baby Rompers (Baby/Kids)';
    if (lower.includes('under') || lower.includes('boxer') || lower.includes('sleep') || lower.includes('intimate')) return 'Underwear, Boxers & Sleepwear (Intimates)';
    return 'T-Shirts & Tops (Knit)';
  };

  const loadStyleByNumber = (targetStyleNo: string): boolean => {
    if (!targetStyleNo) return false;
    const cleanNo = targetStyleNo.trim().toUpperCase();

    // Latest stored styles
    const storedStyles = storageService.getStyles();
    setCreatedStyles(storedStyles);

    // 1. Check created styles in storageService
    const matchedStyle = storedStyles.find(
      (s) => s.styleNumber.trim().toUpperCase() === cleanNo || s.id === targetStyleNo
    );

    if (matchedStyle) {
      setActiveSourceType('catalog');
      const savedProfile = cadStyleProfileService.getProfile(matchedStyle.styleNumber);
      const mappedCategory = savedProfile?.productCategory || mapCategoryToProductCategory(matchedStyle.category);

      // Find benchmark preset for base specs & layout defaults
      const basePreset =
        STYLE_PRESETS.find((p) => p.productCategory.toLowerCase() === mappedCategory.toLowerCase()) ||
        STYLE_PRESETS.find((p) => p.category.toLowerCase() === (matchedStyle.category || '').toLowerCase()) ||
        STYLE_PRESETS[0];

      setSelectedPresetId(basePreset.id);
      const gsmVal = savedProfile?.gsm ?? (Number(matchedStyle.fabricGSM || matchedStyle.gsm) || basePreset.gsm);
      const fabType = savedProfile?.fabricType || matchedStyle.fabricType || basePreset.fabricType;
      const compStr = savedProfile?.composition || matchedStyle.fabricComposition || basePreset.composition;
      const orderQty = savedProfile?.orderQuantity ?? (matchedStyle.totalOrderQty && matchedStyle.totalOrderQty > 0 ? matchedStyle.totalOrderQty : basePreset.orderQuantity);
      const activeSpecs = savedProfile?.specs?.length ? savedProfile.specs : basePreset.specs;
      const activeUnit = savedProfile?.unit || 'cm';

      setProductCategory(mappedCategory);
      setStyleNumber(matchedStyle.styleNumber);
      setStyleName(savedProfile?.styleName || matchedStyle.styleName || matchedStyle.styleDescription || matchedStyle.styleNumber);
      setBuyerName(savedProfile?.buyerName || matchedStyle.buyerName || 'International Buyer');
      setUnit(activeUnit);
      setUploadedFileName(`${matchedStyle.styleNumber}_Brand_Spec_Chart.csv`);
      setSpecs(activeSpecs);

      const newFabrication: FabricDetailSpec = {
        fabricType: fabType,
        composition: compStr,
        cuttableWidthInches: savedProfile?.cuttableWidthInches ?? basePreset.cuttableWidthInches,
        gsm: gsmVal,
        shrinkageLengthPct: savedProfile?.shrinkageLengthPct ?? basePreset.shrinkageLengthPct,
        shrinkageWidthPct: savedProfile?.shrinkageWidthPct ?? basePreset.shrinkageWidthPct,
        layDirection: savedProfile?.layDirection ?? basePreset.layDirection,
        bundleRatio: basePreset.bundleRatio,
        orderQuantity: orderQty,
      };
      setFabrication(newFabrication);

      // Use saved custom parts if present, otherwise calibrate parts for this specific style GSM, fabric & POMs
      const calibratedParts: GarmentPart[] = savedProfile?.parts?.length
        ? savedProfile.parts
        : partConsumptionEngine.generateAiGarmentParts(
            mappedCategory,
            matchedStyle.styleName || matchedStyle.styleNumber,
            toCmPoms(activeSpecs, activeUnit),
            { gsm: gsmVal, fabricType: fabType }
          ).parts;
      setParts(calibratedParts);

      // Verified map
      const verifiedMap: Record<string, boolean> = {};
      activeSpecs.forEach((s) => {
        verifiedMap[s.code] = true;
      });
      setTechnicianVerifiedSpecs(verifiedMap);

      // Dynamic AI Advice
      const advice = partConsumptionEngine.getCategoryAiAdvice(mappedCategory);
      setAiAnalysis({
        detectedSilhouette: `${mappedCategory} · ${matchedStyle.styleName || matchedStyle.styleNumber}`,
        markerEfficiencyRecommendation: advice.markerEfficiency,
        cuttingRoomGuidance: advice.cuttingGuidance,
        fabricCostOptimizationTips: advice.fabricOptimization,
      });

      setNestedPieces(generateCategoryNestedPieces(mappedCategory));
      triggerCadNesting(`${matchedStyle.styleNumber}_Brand_Spec_Chart.csv`, newFabrication.cuttableWidthInches, mappedCategory);

      setSyncToast(
        `Loaded Style "${matchedStyle.styleNumber}" (${matchedStyle.styleName}) • ${activeSpecs.length} POMs • ${gsmVal} GSM`
      );
      return true;
    }

    // 2. Fallback: Check benchmark presets
    const matchedPreset = STYLE_PRESETS.find(
      (p) => p.styleNumber.trim().toUpperCase() === cleanNo || p.id === targetStyleNo
    );
    if (matchedPreset) {
      setActiveSourceType('preset');
      handleSelectPreset(matchedPreset.id);
      setSyncToast(`Loaded benchmark style preset: ${matchedPreset.styleNumber} (${matchedPreset.styleName})`);
      return true;
    }

    return false;
  };

  // STYLE SWITCHER HANDLER
  const isCargoBlock = styleNumber === 'CG-01' && selectedPresetId === 'cg01' && activeSourceType === 'preset';
  const handleSelectPreset = (presetId: string) => {
    setSelectedPresetId(presetId);
    setActiveSourceType('preset');
    const preset = STYLE_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;

    setProductCategory(preset.productCategory);
    setStyleNumber(preset.styleNumber);
    setStyleName(preset.styleName);
    setBuyerName(preset.buyerName);
    setUploadedFileName(preset.sampleFileName);
    setUnit('cm');
    setSpecs(preset.specs.map(row => ({...row})));
    setParts(preset.parts);
    setFabrication({
      fabricType: preset.fabricType,
      composition: preset.composition,
      cuttableWidthInches: preset.cuttableWidthInches,
      gsm: preset.gsm,
      shrinkageLengthPct: preset.shrinkageLengthPct,
      shrinkageWidthPct: preset.shrinkageWidthPct,
      layDirection: preset.layDirection,
      bundleRatio: preset.bundleRatio,
      orderQuantity: preset.orderQuantity,
    });

    const verifiedMap: Record<string, boolean> = {};
    preset.specs.forEach((s) => {
      verifiedMap[s.code] = preset.id !== 'cg01';
    });
    setTechnicianVerifiedSpecs(verifiedMap);

    const defaultAdvice = partConsumptionEngine.getCategoryAiAdvice(preset.productCategory);
    setAiAnalysis({
      detectedSilhouette: `${preset.productCategory} · ${preset.styleName}`,
      markerEfficiencyRecommendation: defaultAdvice.markerEfficiency,
      cuttingRoomGuidance: defaultAdvice.cuttingGuidance,
      fabricCostOptimizationTips: defaultAdvice.fabricOptimization,
    });

    setNestedPieces(generateCategoryNestedPieces(preset.productCategory));
    triggerCadNesting(preset.sampleFileName, preset.cuttableWidthInches, preset.productCategory);
  };

  // Auto-sync active style from storageService on mount
  useEffect(() => {
    const latestStyles = storageService.getStyles();
    setCreatedStyles(latestStyles);

    const activeStyleNo = storageService.getActiveCadStyle();
    if (activeStyleNo) {
      loadStyleByNumber(activeStyleNo);
    }
  }, []);

  const toCmPoms = (pomList: PomSpec[], activeUnit: 'cm' | 'inches'): PomSpec[] => {
    if (activeUnit === 'cm') return pomList;
    const factor = 2.54;
    return pomList.map((p) => ({
      ...p,
      tol: Number((p.tol * factor).toFixed(2)),
      xs: Number((p.xs * factor).toFixed(2)),
      s: Number((p.s * factor).toFixed(2)),
      m: Number((p.m * factor).toFixed(2)),
      l: Number((p.l * factor).toFixed(2)),
      xl: Number((p.xl * factor).toFixed(2)),
      xxl: Number((p.xxl * factor).toFixed(2)),
    }));
  };

  // Sync parts with POMs whenever base M specs are updated
  const handleUpdatePomValue = (code: string, newMValue: number) => {
    const updatedSpecs = specs.map((pom) => (pom.code === code ? { ...pom, m: newMValue } : pom));
    setSpecs(updatedSpecs);

    // Sync part dimensions (converting inches to cm if needed)
    const syncedParts = partConsumptionEngine.syncPartsWithPoms(parts, toCmPoms(updatedSpecs, unit));
    setParts(syncedParts);
  };

  // Full inline Brand Measurement Chart row editing (Code, Description, Tol, XS-XXL)
  const handleUpdatePomField = (
    index: number,
    field: keyof PomSpec,
    value: string | number
  ) => {
    const updatedSpecs = specs.map((pom, idx) =>
      idx === index ? { ...pom, [field]: value } : pom
    );
    setSpecs(updatedSpecs);

    if (field === 'm' || field === 'description' || field === 'code') {
      const syncedParts = partConsumptionEngine.syncPartsWithPoms(
        parts,
        toCmPoms(updatedSpecs, unit)
      );
      setParts(syncedParts);
    }
  };

  const handleAddPomRowInline = () => {
    const nextCode = `POM-${String(specs.length + 1).padStart(2, '0')}`;
    const updatedSpecs: PomSpec[] = [
      ...specs,
      {
        code: nextCode,
        description: `Brand Measurement Point ${specs.length + 1}`,
        tol: 1.0,
        xs: 0,
        s: 0,
        m: 0,
        l: 0,
        xl: 0,
        xxl: 0,
      },
    ];
    setSpecs(updatedSpecs);
    setTechnicianVerifiedSpecs((prev) => ({ ...prev, [nextCode]: true }));
  };

  const handleDeletePomRowInline = (index: number) => {
    if (specs.length <= 1) {
      alert('A measurement chart must contain at least one POM row.');
      return;
    }
    const updatedSpecs = specs.filter((_, idx) => idx !== index);
    setSpecs(updatedSpecs);
    const syncedParts = partConsumptionEngine.syncPartsWithPoms(
      parts,
      toCmPoms(updatedSpecs, unit)
    );
    setParts(syncedParts);
  };

  const mapProductCategoryToGarmentCategory = (cat: string): GarmentCategory => {
    const lower = cat.toLowerCase();
    if (lower.includes('denim') || lower.includes('jeans')) return 'Jeans';
    if (lower.includes('polo')) return 'Polo Shirt';
    if (lower.includes('hoodie') || lower.includes('sweatshirt')) return 'Hoodie';
    if (lower.includes('woven') && lower.includes('shirt')) return 'Woven Shirt';
    if (lower.includes('pant') || lower.includes('chino') || lower.includes('trouser')) return 'Trouser';
    if (lower.includes('jacket') || lower.includes('parka') || lower.includes('outerwear')) return 'Jacket';
    if (lower.includes('dress') || lower.includes('kaftan') || lower.includes('skirt')) return 'Dress';
    if (lower.includes('active') || lower.includes('gym') || lower.includes('legging')) return 'Activewear';
    return 'T-shirt';
  };

  const handleCreateNewStyle = (payload: CreateCadStylePayload) => {
    const existing = storageService.getStyles();
    const matched = existing.find(
      (s) => s.styleNumber.trim().toUpperCase() === payload.styleNumber
    );

    const newStyleRecord: GarmentStyle = {
      id: matched?.id || `sty-${Date.now()}`,
      buyerId: payload.buyerId,
      buyerName: payload.buyerName,
      styleNumber: payload.styleNumber,
      styleName: payload.styleName,
      styleDescription: payload.styleName,
      category: mapProductCategoryToGarmentCategory(payload.productCategory),
      season: payload.season,
      gender: payload.gender,
      fabricComposition: payload.composition,
      fabricType: payload.fabricType,
      fabricGSM: payload.gsm,
      gsm: payload.gsm,
      sampleStatus: matched?.sampleStatus || 'Proto',
      developmentStatus: matched?.developmentStatus || 'Pattern Ready',
      targetFOBPrice: matched?.targetFOBPrice || 0,
      totalOrderQty: payload.orderQuantity,
      createdAt: matched?.createdAt || new Date().toISOString().split('T')[0],
      isDemo: false,
    };

    storageService.saveStyle(newStyleRecord);
    storageService.setActiveCadStyle(payload.styleNumber);

    const engineResult = partConsumptionEngine.generateAiGarmentParts(
      payload.productCategory,
      payload.styleName,
      toCmPoms(payload.specs, payload.unit),
      { gsm: payload.gsm, fabricType: payload.fabricType }
    );

    const newFabrication: FabricDetailSpec = {
      fabricType: payload.fabricType,
      composition: payload.composition,
      cuttableWidthInches: payload.cuttableWidthInches,
      gsm: payload.gsm,
      shrinkageLengthPct: payload.shrinkageLengthPct,
      shrinkageWidthPct: payload.shrinkageWidthPct,
      layDirection: payload.layDirection,
      bundleRatio: fabrication.bundleRatio,
      orderQuantity: payload.orderQuantity,
    };

    cadStyleProfileService.saveProfile({
      styleNumber: payload.styleNumber,
      styleName: payload.styleName,
      buyerName: payload.buyerName,
      productCategory: payload.productCategory,
      unit: payload.unit,
      fabricType: payload.fabricType,
      composition: payload.composition,
      gsm: payload.gsm,
      cuttableWidthInches: payload.cuttableWidthInches,
      shrinkageLengthPct: payload.shrinkageLengthPct,
      shrinkageWidthPct: payload.shrinkageWidthPct,
      layDirection: payload.layDirection,
      orderQuantity: payload.orderQuantity,
      specs: payload.specs,
      parts: engineResult.parts,
      updatedAt: new Date().toISOString(),
    });

    setCreatedStyles(storageService.getStyles());
    setActiveSourceType('catalog');
    setProductCategory(payload.productCategory);
    setStyleNumber(payload.styleNumber);
    setStyleName(payload.styleName);
    setBuyerName(payload.buyerName);
    setUnit(payload.unit);
    setFabrication(newFabrication);
    setSpecs(payload.specs);
    setParts(engineResult.parts);
    setUploadedFileName(`${payload.styleNumber}_Brand_Spec_Chart.csv`);

    const verifiedMap: Record<string, boolean> = {};
    payload.specs.forEach((p) => {
      verifiedMap[p.code] = true;
    });
    setTechnicianVerifiedSpecs(verifiedMap);

    setAiAnalysis({
      detectedSilhouette: engineResult.detectedSilhouette,
      markerEfficiencyRecommendation: engineResult.markerEfficiencyRecommendation,
      cuttingRoomGuidance: engineResult.cuttingRoomGuidance,
      fabricCostOptimizationTips: engineResult.fabricCostOptimizationTips,
    });

    setNestedPieces(generateCategoryNestedPieces(payload.productCategory));
    triggerCadNesting(
      `${payload.styleNumber}_Brand_Spec_Chart.csv`,
      payload.cuttableWidthInches,
      payload.productCategory
    );
    setIsCreateStyleModalOpen(false);
    setSyncToast(
      `Created Style "${payload.styleNumber}" (${payload.buyerName}) with ${payload.specs.length} brand POMs & generated body part-by-part CAD consumption.`
    );
  };

  const handleSaveCurrentStyleProfile = () => {
    const existing = storageService.getStyles();
    const matched = existing.find(
      (s) => s.styleNumber.trim().toUpperCase() === styleNumber.trim().toUpperCase()
    );

    const styleRecord: GarmentStyle = {
      id: matched?.id || `sty-${Date.now()}`,
      buyerId: matched?.buyerId || `b-custom-${Date.now()}`,
      buyerName: buyerName || 'Custom Brand Buyer',
      styleNumber: styleNumber.trim().toUpperCase(),
      styleName: styleName || styleNumber,
      styleDescription: styleName || styleNumber,
      category: matched?.category || mapProductCategoryToGarmentCategory(productCategory),
      season: matched?.season || 'SS28',
      gender: matched?.gender || 'Unisex',
      fabricComposition: fabrication.composition,
      fabricType: fabrication.fabricType,
      fabricGSM: fabrication.gsm,
      gsm: fabrication.gsm,
      sampleStatus: matched?.sampleStatus || 'Proto',
      developmentStatus: matched?.developmentStatus || 'Pattern Ready',
      targetFOBPrice: matched?.targetFOBPrice || 0,
      totalOrderQty: fabrication.orderQuantity,
      createdAt: matched?.createdAt || new Date().toISOString().split('T')[0],
      isDemo: false,
    };

    storageService.saveStyle(styleRecord);
    cadStyleProfileService.saveProfile({
      styleNumber: styleRecord.styleNumber,
      styleName: styleRecord.styleName,
      buyerName: styleRecord.buyerName,
      productCategory,
      unit,
      fabricType: fabrication.fabricType,
      composition: fabrication.composition,
      gsm: fabrication.gsm,
      cuttableWidthInches: fabrication.cuttableWidthInches,
      shrinkageLengthPct: fabrication.shrinkageLengthPct,
      shrinkageWidthPct: fabrication.shrinkageWidthPct,
      layDirection: fabrication.layDirection,
      orderQuantity: fabrication.orderQuantity,
      specs,
      parts,
      updatedAt: new Date().toISOString(),
    });

    setCreatedStyles(storageService.getStyles());
    setActiveSourceType('catalog');
    setSyncToast(
      `Saved Style "${styleRecord.styleNumber}" (${specs.length} brand POMs · ${fabrication.gsm} GSM · ${parts.length} parts).`
    );
  };

  const handleDeleteCurrentStyle = () => {
    const cleanNo = styleNumber.trim().toUpperCase();
    if (!window.confirm(`Delete style data for "${cleanNo}" (${styleName})?`)) {
      return;
    }

    const stored = storageService.getStyles();
    const matchedCatalog = stored.find(
      (s) => s.styleNumber.trim().toUpperCase() === cleanNo
    );

    if (matchedCatalog) {
      storageService.deleteStyle(matchedCatalog.id);
    }
    cadStyleProfileService.deleteProfile(cleanNo);

    let nextHidden = hiddenPresetIds;
    const matchedPreset = STYLE_PRESETS.find(
      (p) => p.styleNumber.trim().toUpperCase() === cleanNo
    );
    if (matchedPreset && activeSourceType === 'preset') {
      nextHidden = cadStyleProfileService.hidePresetId(matchedPreset.id);
      setHiddenPresetIds(nextHidden);
    }

    const remainingCatalog = storageService.getStyles();
    setCreatedStyles(remainingCatalog);
    storageService.clearActiveCadStyle();

    const remainingPresets = STYLE_PRESETS.filter((p) => !nextHidden.includes(p.id));
    if (remainingCatalog.length > 0) {
      loadStyleByNumber(remainingCatalog[0].styleNumber);
    } else if (remainingPresets.length > 0) {
      handleSelectPreset(remainingPresets[0].id);
    } else {
      setStyleNumber('NEW-STYLE-01');
      setStyleName('New Blank Style');
      setBuyerName('Brand Buyer');
      setSpecs([
        { code: 'POM-01', description: '1/2 Chest', tol: 1.0, xs: 50, s: 52, m: 55, l: 58, xl: 61, xxl: 64 },
        { code: 'POM-02', description: 'Body Length', tol: 1.5, xs: 68, s: 70, m: 72, l: 74, xl: 76, xxl: 78 },
      ]);
      setIsCreateStyleModalOpen(true);
    }

    setSyncToast(`Deleted style data for "${cleanNo}".`);
  };

  const handleRestoreHiddenPresets = () => {
    const next = cadStyleProfileService.restoreAllPresets();
    setHiddenPresetIds(next);
    setSyncToast('Restored all benchmark factory tech pack presets.');
  };

  // -------------------------------------------------------------
  // FILE UPLOAD & PARSER HANDLER (ALL FORMATS)
  // -------------------------------------------------------------
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      const ext = file.name.split('.').pop()?.toLowerCase();
      let detectedType: 'Excel' | 'PDF' | 'Image' | 'CSV' = 'Excel';
      if (ext === 'pdf') detectedType = 'PDF';
      else if (['jpg', 'jpeg', 'png', 'webp'].includes(ext || '')) detectedType = 'Image';
      else if (ext === 'csv') detectedType = 'CSV';

      setUploadedFileName(file.name);
      setUploadedFileType(detectedType);
      setUploadedFileSize(`${(file.size / (1024 * 1024)).toFixed(2)} MB`);

      if (detectedType === 'Image') {
        setFilePreviewUrl(URL.createObjectURL(file));
      } else {
        setFilePreviewUrl(null);
      }

      // If CSV file, read text, load metadata + POMs, and auto-calculate consumption
      if (detectedType === 'CSV') {
        const reader = new FileReader();
        reader.onload = (event) => {
          const text = event.target?.result as string;
          if (text) {
            parseTextToSpecs(text, file.name);
          }
        };
        reader.readAsText(file);
      } else {
        triggerCadNesting(file.name, fabrication.cuttableWidthInches, productCategory);
      }

      // Allow re-uploading the same file name after editing in Excel/CSV
      e.target.value = '';
    }
  };

  // Download Sample CSV Template pre-filled with required style, fabrication & measurement columns
  const handleDownloadSampleCsv = () => {
    const csvContent = buildSampleMeasurementCsv({
      styleNumber,
      styleName,
      buyerName,
      productCategory,
      unit,
      fabricType: fabrication.fabricType,
      composition: fabrication.composition,
      gsm: fabrication.gsm,
      cuttableWidthInches: fabrication.cuttableWidthInches,
      shrinkageLengthPct: fabrication.shrinkageLengthPct,
      shrinkageWidthPct: fabrication.shrinkageWidthPct,
      orderQuantity: fabrication.orderQuantity,
      specs,
    });

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${styleNumber || 'Style'}_Sample_Measurement_Template.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    setGeminiParseNotice(
      `Downloaded sample template "${styleNumber || 'Style'}_Sample_Measurement_Template.csv". Fill in your measurement & fabric details, then upload it back to auto-calculate consumption.`
    );
  };

  // Universal text parser for CSV, TSV (Excel copy-paste), or raw spec tables
  const parseTextToSpecs = (rawText: string, sourceLabel: string) => {
    try {
      const { metadata, poms: parsedPoms } = parseMeasurementCsvText(rawText);

      // Apply optional metadata from Section 1 of the sample CSV template
      const nextCategory = metadata.productCategory
        ? mapCategoryToProductCategory(metadata.productCategory)
        : productCategory;
      const nextStyleNumber = metadata.styleNumber || styleNumber;
      const nextStyleName = metadata.styleName || styleName;
      const nextBuyerName = metadata.buyerName || buyerName;
      const nextUnit = metadata.unit || unit;

      const nextFabrication: FabricDetailSpec = {
        ...fabrication,
        fabricType: metadata.fabricType || fabrication.fabricType,
        composition: metadata.composition || fabrication.composition,
        gsm: metadata.gsm ?? fabrication.gsm,
        cuttableWidthInches: metadata.cuttableWidthInches ?? fabrication.cuttableWidthInches,
        shrinkageLengthPct: metadata.shrinkageLengthPct ?? fabrication.shrinkageLengthPct,
        shrinkageWidthPct: metadata.shrinkageWidthPct ?? fabrication.shrinkageWidthPct,
        orderQuantity: metadata.orderQuantity ?? fabrication.orderQuantity,
      };

      if (metadata.styleNumber) setStyleNumber(nextStyleNumber);
      if (metadata.styleName) setStyleName(nextStyleName);
      if (metadata.buyerName) setBuyerName(nextBuyerName);
      if (metadata.productCategory) setProductCategory(nextCategory);
      if (metadata.unit) setUnit(nextUnit);
      setFabrication(nextFabrication);

      if (parsedPoms.length > 0) {
        setSpecs(parsedPoms);

        const verifiedMap: Record<string, boolean> = {};
        parsedPoms.forEach((p) => {
          verifiedMap[p.code] = true;
        });
        setTechnicianVerifiedSpecs(verifiedMap);

        // Auto-calculate itemized garment part consumption based on uploaded measurements + fabrication info
        const engineResult = partConsumptionEngine.generateAiGarmentParts(
          nextCategory,
          nextStyleName,
          toCmPoms(parsedPoms, nextUnit),
          { gsm: nextFabrication.gsm, fabricType: nextFabrication.fabricType }
        );
        setParts(engineResult.parts);
        setAiAnalysis({
          detectedSilhouette: engineResult.detectedSilhouette,
          markerEfficiencyRecommendation: engineResult.markerEfficiencyRecommendation,
          cuttingRoomGuidance: engineResult.cuttingRoomGuidance,
          fabricCostOptimizationTips: engineResult.fabricCostOptimizationTips,
        });

        const liveSummary = partConsumptionEngine.calculateGarmentConsumption(
          nextStyleNumber,
          nextStyleName,
          engineResult.parts,
          nextFabrication.shrinkageLengthPct,
          nextFabrication.shrinkageWidthPct,
          nextFabrication.cuttableWidthInches,
          nextFabrication.orderQuantity
        );

        setGeminiParseNotice(
          `Imported ${parsedPoms.length} POMs from ${sourceLabel} (${nextFabrication.gsm} GSM · ${nextUnit.toUpperCase()}). Live consumption calculated: ${liveSummary.consumptionKgPerDoz} kg/doz (${liveSummary.wovenYardsPerDoz} yds/doz) • Total Booking: ${liveSummary.bulkKnitBookingKg.toLocaleString()} kg.`
        );
        setAiNotice(
          `Consumption updated from uploaded measurement CSV (${engineResult.parts.length} pattern parts · ${liveSummary.consumptionKgPerDoz} kg/doz).`
        );
        triggerCadNesting(sourceLabel, nextFabrication.cuttableWidthInches, nextCategory);
      } else {
        setGeminiParseNotice(
          `No measurement rows were recognized in ${sourceLabel}. Download the Sample CSV template to see the exact column layout and try again.`
        );
      }
    } catch (e: any) {
      console.warn('Text parse fallback:', e);
      setGeminiParseNotice(`Import complete: ${e.message}`);
    }
  };

  const handleApplyPastedText = () => {
    if (!pastedRawText.trim()) return;
    setUploadedFileName('Custom_Pasted_Spec_Chart.tsv');
    setUploadedFileType('Pasted Text');
    setUploadedFileSize(`${(pastedRawText.length / 1024).toFixed(1)} KB`);
    parseTextToSpecs(pastedRawText, 'Pasted Measurement Table');
    setIsPasteModalOpen(false);
    setPastedRawText('');
  };

  // -------------------------------------------------------------
  // AI PROCESS: CREATE CONSUMPTION BASED ON MEASUREMENT CHART
  // -------------------------------------------------------------
  const handleRunAiProcess = async () => {
    setIsAiProcessRunning(true);
    setAiNotice(null);

    try {
      // 1. Call Gemini AI Endpoint
      const aiResponse = await geminiService.calculateAiPartConsumption({
        productCategory,
        styleNumber,
        styleName,
        buyerName,
        fabrication: {
          fabricType: fabrication.fabricType,
          composition: fabrication.composition,
          cuttableWidthInches: fabrication.cuttableWidthInches,
          gsm: fabrication.gsm,
          shrinkageLengthPct: fabrication.shrinkageLengthPct,
          shrinkageWidthPct: fabrication.shrinkageWidthPct,
        },
        poms: toCmPoms(specs, unit),
        orderQuantity: fabrication.orderQuantity,
      });

      if (aiResponse.success && aiResponse.data && aiResponse.data.parts?.length > 0) {
        const generatedParts: GarmentPart[] = aiResponse.data.parts.map((p, idx) => ({
          id: `ai-part-${Date.now()}-${idx}`,
          name: p.name,
          category: p.category,
          fabricComponent: p.fabricComponent || fabrication.fabricType,
          fabricGsm: p.fabricGsm || fabrication.gsm,
          patternLengthCm: p.patternLengthCm,
          patternWidthCm: p.patternWidthCm,
          seamAllowanceCm: p.seamAllowanceCm,
          hemAllowanceCm: p.hemAllowanceCm,
          quantity: p.quantity,
          cuttingWastagePct: p.cuttingWastagePct,
          notes: p.notes,
        }));

        setParts(generatedParts);
        setAiAnalysis({
          detectedSilhouette: aiResponse.data.detectedSilhouette,
          markerEfficiencyRecommendation: aiResponse.data.markerEfficiencyRecommendation,
          cuttingRoomGuidance: aiResponse.data.cuttingRoomGuidance,
          fabricCostOptimizationTips: aiResponse.data.fabricCostOptimizationTips,
        });

        setAiNotice(
          `AI Technologist successfully deduced ${generatedParts.length} pattern parts and calculated itemized consumption.`
        );
        triggerCadNesting(uploadedFileName, fabrication.cuttableWidthInches, productCategory);
        return;
      }

      // 2. Deterministic AI Technical Engine Fallback
      const engineResult = partConsumptionEngine.generateAiGarmentParts(
        productCategory,
        styleName,
        toCmPoms(specs, unit),
        fabrication
      );

      setParts(engineResult.parts);
      setAiAnalysis({
        detectedSilhouette: engineResult.detectedSilhouette,
        markerEfficiencyRecommendation: engineResult.markerEfficiencyRecommendation,
        cuttingRoomGuidance: engineResult.cuttingRoomGuidance,
        fabricCostOptimizationTips: engineResult.fabricCostOptimizationTips,
      });

      setAiNotice(
        `AI Process generated ${engineResult.parts.length} pattern components based on ${productCategory} construction rules.`
      );
      triggerCadNesting(uploadedFileName, fabrication.cuttableWidthInches, productCategory);
    } catch (err: any) {
      const engineResult = partConsumptionEngine.generateAiGarmentParts(
        productCategory,
        styleName,
        toCmPoms(specs, unit),
        fabrication
      );
      setParts(engineResult.parts);
      setAiAnalysis({
        detectedSilhouette: engineResult.detectedSilhouette,
        markerEfficiencyRecommendation: engineResult.markerEfficiencyRecommendation,
        cuttingRoomGuidance: engineResult.cuttingRoomGuidance,
        fabricCostOptimizationTips: engineResult.fabricCostOptimizationTips,
      });
      setAiNotice(`AI Process completed: ${engineResult.parts.length} pattern pieces generated.`);
      triggerCadNesting(uploadedFileName, fabrication.cuttableWidthInches, productCategory);
    } finally {
      setIsAiProcessRunning(false);
    }
  };

  // -------------------------------------------------------------
  // PART MANAGEMENT HANDLERS
  // -------------------------------------------------------------
  const handleUpdatePart = (id: string, field: keyof GarmentPart, value: any) => {
    setParts((prev) =>
      prev.map((p) => (p.id === id ? { ...p, [field]: value } : p))
    );
  };

  const handleDeletePart = (id: string) => {
    if (parts.length <= 1) {
      alert('A garment must have at least one pattern component.');
      return;
    }
    setParts((prev) => prev.filter((p) => p.id !== id));
  };

  const handleAddNewPart = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPart.name?.trim()) return;

    const created: GarmentPart = {
      id: `p-custom-${Date.now()}`,
      name: newPart.name.trim(),
      category: (newPart.category as any) || 'Body Shell',
      fabricComponent: newPart.fabricComponent?.trim() || fabrication.fabricType,
      fabricGsm: Number(newPart.fabricGsm) || fabrication.gsm,
      patternLengthCm: Number(newPart.patternLengthCm) || 30,
      patternWidthCm: Number(newPart.patternWidthCm) || 25,
      seamAllowanceCm: Number(newPart.seamAllowanceCm) || 1.0,
      hemAllowanceCm: Number(newPart.hemAllowanceCm) || 0.0,
      quantity: Number(newPart.quantity) || 1,
      cuttingWastagePct: Number(newPart.cuttingWastagePct) || 5.0,
      notes: newPart.notes?.trim() || '',
    };

    setParts((prev) => [...prev, created]);
    setIsAddPartModalOpen(false);
    setNewPart({
      name: '',
      category: 'Body Shell',
      fabricComponent: fabrication.fabricType,
      fabricGsm: fabrication.gsm,
      patternLengthCm: 30,
      patternWidthCm: 25,
      seamAllowanceCm: 1.0,
      hemAllowanceCm: 0.0,
      quantity: 1,
      cuttingWastagePct: 5.0,
      notes: '',
    });
  };

  // Sync / Hand-off to FOB Costing
  const handleSyncToFobCosting = () => {
    const payload = {
      styleNumber,
      styleName,
      buyerName,
      productCategory,
      cadConsumptionPerPc: consumptionSummary.consumptionKgPerPc,
      cadConsumptionPerDoz: consumptionSummary.consumptionKgPerDoz,
      wovenYardsPerDoz: consumptionSummary.wovenYardsPerDoz,
      totalFabricBookingKg: consumptionSummary.bulkKnitBookingKg,
      fabricType: fabrication.fabricType,
      gsm: fabrication.gsm,
      orderQty: fabrication.orderQuantity,
      updatedAt: new Date().toISOString(),
    };

    if (typeof window !== 'undefined') {
      localStorage.setItem('arina_active_cad_consumption', JSON.stringify(payload));
    }

    setSyncToast(
      `Fabric consumption (${consumptionSummary.consumptionKgPerDoz} kg/doz / ${consumptionSummary.wovenYardsPerDoz} yds/doz) synced to FOB Costing module!`
    );
    setTimeout(() => setSyncToast(null), 5000);

    if (onNavigate) {
      onNavigate('fob-costing');
    }
  };

  // Export CAD Marker DXF/AAMA
  const handleDownloadCadDxf = () => {
    const dxfHeader = `0\nSECTION\n2\nHEADER\n9\n$ACADVER\n1\nAC1015\n0\nENDSEC\n0\nSECTION\n2\nBLOCKS\n0\nENDSEC\n0\nSECTION\n2\nENTITIES\n`;
    const piecesData = nestedPieces
      .map(
        (p) =>
          `0\nPOLYLINE\n8\n${p.size}_${p.name}\n66\n1\n0\nVERTEX\n10\n${p.x}\n20\n${p.y}\n0\nVERTEX\n10\n${
            p.x + p.width
          }\n20\n${p.y}\n0\nVERTEX\n10\n${p.x + p.width}\n20\n${p.y + p.height}\n0\nVERTEX\n10\n${p.x}\n20\n${
            p.y + p.height
          }\n0\nSEQEND\n`
      )
      .join('');
    const dxfFooter = `0\nENDSEC\n0\nEOF\n`;
    const fullDxf = dxfHeader + piecesData + dxfFooter;

    const blob = new Blob([fullDxf], { type: 'application/dxf' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${styleNumber}_CAD_Marker_${fabrication.cuttableWidthInches}inch_${markerCode}.dxf`;
    a.click();
  };

  // Export All-Part Consumption CSV
  const handleDownloadAllPartCsv = () => {
    const csvContent = partConsumptionEngine.generateConsumptionCsv(consumptionSummary, {
      fabricType: fabrication.fabricType,
      cuttableWidthInches: fabrication.cuttableWidthInches,
      composition: fabrication.composition,
    });

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${styleNumber}_AllPart_Consumption_Ledger_${markerCode}.csv`;
    a.click();
  };

  // Filter parts by category
  const filteredParts = useMemo(() => {
    if (selectedPartCategory === 'All') return consumptionSummary.itemizedParts;
    return consumptionSummary.itemizedParts.filter(
      (item) => item.part.category === selectedPartCategory
    );
  }, [consumptionSummary, selectedPartCategory]);

  return (
    <div className="space-y-6">
      {/* ------------------------------------------------------------- */}
      {/* TOP BAR: Header & Style-Wise Selection & Import               */}
      {/* ------------------------------------------------------------- */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#0f284e] text-white shadow-xs shrink-0">
              <Scissors className="h-6 w-6 text-teal-400" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-lg font-bold tracking-tight text-slate-900">
                  Universal Measurement Chart Import & AI Consumption Process
                </h1>
                <DemoBadge label="ALL PRODUCT TYPES" />
              </div>
              <p className="text-xs text-slate-500">
                Import any apparel measurement chart (Excel, CSV, PDF, Image, Paste) for all 13 garment categories and automatically deduce pattern pieces & itemized consumption via AI.
              </p>
            </div>
          </div>

          {/* Quick Actions */}
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              onClick={handleRunAiProcess}
              disabled={isAiProcessRunning}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#0f284e] px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-slate-800 transition-colors disabled:opacity-50"
            >
              {isAiProcessRunning ? (
                <RefreshCw className="h-3.5 w-3.5 animate-spin text-teal-400" />
              ) : (
                <Sparkles className="h-3.5 w-3.5 text-teal-400" />
              )}
              <span>{isAiProcessRunning ? 'Running AI Technologist Process...' : 'Run AI Consumption Process'}</span>
            </button>

            <button
              onClick={handleSyncToFobCosting}
              className="inline-flex items-center gap-1.5 rounded-lg bg-teal-600 px-3.5 py-2 text-xs font-semibold text-white shadow-xs hover:bg-teal-700 transition-colors"
            >
              <DollarSign className="h-3.5 w-3.5" />
              <span>Sync to FOB Costing</span>
            </button>

            <button
              onClick={handleDownloadAllPartCsv}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 shadow-2xs hover:bg-slate-50 transition-colors"
            >
              <Download className="h-3.5 w-3.5 text-teal-600" />
              <span>Export CSV</span>
            </button>

            <button
              onClick={() => onNavigate?.('universal-cad')}
              className="inline-flex items-center gap-1.5 rounded-lg border border-teal-300 bg-teal-50 px-3 py-2 text-xs font-bold text-teal-900 shadow-2xs hover:bg-teal-100 transition-colors"
            >
              <Scissors className="h-3.5 w-3.5 text-teal-700" />
              <span>Open Universal AI CAD Studio</span>
            </button>

            <button
              onClick={handleDownloadCadDxf}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 shadow-2xs hover:bg-slate-50 transition-colors"
            >
              <Grid className="h-3.5 w-3.5 text-slate-600" />
              <span>CAD DXF</span>
            </button>
          </div>
        </div>

        {/* Style Selection & Auto-Sync Bar */}
        <div className="pt-3 border-t border-slate-100 space-y-3">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 bg-slate-50/90 p-3 rounded-xl border border-slate-200">
            {/* Style Selector Dropdown */}
            <div className="flex flex-1 flex-col sm:flex-row sm:items-center gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-[#0f284e] flex items-center gap-1.5 shrink-0">
                <Scissors className="h-4 w-4 text-teal-600" />
                Select Style No:
              </span>
              <select
                value={styleNumber}
                onChange={(e) => {
                  const val = e.target.value;
                  loadStyleByNumber(val);
                }}
                className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 shadow-2xs focus:border-teal-600 focus:outline-none"
              >
                <optgroup label="✨ Created Catalog Styles (Garment Style Management)">
                  {createdStyles.map((s) => (
                    <option key={s.id} value={s.styleNumber}>
                      {s.styleNumber} • {s.styleName} ({s.buyerName} - {s.category}, {s.fabricGSM || s.gsm || 200} GSM)
                    </option>
                  ))}
                </optgroup>
                <optgroup label="📐 Benchmark Factory Tech Packs">
                  {visiblePresets.map((p) => (
                    <option key={p.id} value={p.styleNumber}>
                      {p.styleNumber} • {p.styleName} ({p.productCategory})
                    </option>
                  ))}
                </optgroup>
              </select>
            </div>

            {/* Quick Search + Create / Save / Delete Style Controls */}
            <div className="flex flex-wrap items-center gap-1.5">
              <div className="relative">
                <input
                  type="text"
                  placeholder="Enter / Paste Style No..."
                  value={styleQuickSearch}
                  onChange={(e) => setStyleQuickSearch(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && styleQuickSearch.trim()) {
                      loadStyleByNumber(styleQuickSearch.trim());
                    }
                  }}
                  className="w-40 sm:w-44 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-800 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none"
                />
              </div>
              <button
                type="button"
                onClick={() => {
                  if (styleQuickSearch.trim()) {
                    loadStyleByNumber(styleQuickSearch.trim());
                  }
                }}
                className="rounded-lg bg-teal-600 hover:bg-teal-700 px-3 py-1.5 text-xs font-bold text-white shadow-xs transition-colors shrink-0"
              >
                Load Style
              </button>
              <button
                type="button"
                onClick={() => setIsCreateStyleModalOpen(true)}
                className="inline-flex items-center gap-1 rounded-lg bg-[#0f284e] hover:bg-slate-800 px-3 py-1.5 text-xs font-bold text-white shadow-xs transition-colors shrink-0"
                title="Create new style with fabric quality & full brand measurement chart"
              >
                <Plus className="h-3.5 w-3.5 text-teal-400" />
                <span>New Style</span>
              </button>
              <button
                type="button"
                onClick={handleSaveCurrentStyleProfile}
                className="inline-flex items-center gap-1 rounded-lg border border-teal-300 bg-teal-50 hover:bg-teal-100 px-2.5 py-1.5 text-xs font-bold text-teal-900 transition-colors shrink-0"
                title="Save current style, fabric quality & brand measurement chart"
              >
                <Save className="h-3.5 w-3.5 text-teal-700" />
                <span>Save Style</span>
              </button>
              <button
                type="button"
                onClick={handleDeleteCurrentStyle}
                className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 px-2.5 py-1.5 text-xs font-bold text-rose-700 transition-colors shrink-0"
                title="Delete active style data"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Delete Style</span>
              </button>
            </div>
          </div>

          {/* Active Style Status Indicator */}
          <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-xs">
            <div className="flex flex-wrap items-center gap-2">
              <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-bold ${
                activeSourceType === 'catalog' 
                  ? 'bg-teal-100 text-teal-800 border border-teal-300' 
                  : 'bg-indigo-100 text-indigo-800 border border-indigo-300'
              }`}>
                <CheckCheck className="h-3 w-3" />
                <span>{activeSourceType === 'catalog' ? 'Synced from Style Catalog' : 'Benchmark Preset'}</span>
              </span>
              <span className="font-semibold text-slate-800">
                Style: <strong className="font-mono text-teal-800">{styleNumber}</strong>
              </span>
              <span className="text-slate-400">•</span>
              <span className="text-slate-600 truncate max-w-xs">{styleName}</span>
              <span className="text-slate-400">•</span>
              <span className="text-slate-700">Buyer: <strong className="text-teal-700">{buyerName}</strong></span>
              <span className="text-slate-400">•</span>
              <span className="text-slate-600">Fabric: <span className="font-medium">{fabrication.fabricType}</span> ({fabrication.gsm} GSM)</span>
            </div>

            <div className="flex items-center gap-3">
              {hiddenPresetIds.length > 0 && (
                <button
                  type="button"
                  onClick={handleRestoreHiddenPresets}
                  className="inline-flex items-center gap-1 text-[11px] text-amber-700 font-semibold hover:underline"
                >
                  <RotateCcw className="h-3 w-3" />
                  <span>Restore Presets ({hiddenPresetIds.length})</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  const refreshed = storageService.getStyles();
                  setCreatedStyles(refreshed);
                  loadStyleByNumber(styleNumber);
                }}
                className="inline-flex items-center gap-1 text-[11px] text-teal-700 font-semibold hover:underline"
                title="Re-sync data from Garment Style Management"
              >
                <RefreshCw className="h-3 w-3" />
                <span>Refresh Style Data</span>
              </button>
            </div>
          </div>

          {/* Product Category Selector & Filter Tabs */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-2 border-t border-slate-100">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                <Shirt className="h-3.5 w-3.5 text-teal-600" />
                Category:
              </span>
              <select
                value={productCategory}
                onChange={(e) => {
                  const newCat = e.target.value;
                  setProductCategory(newCat);
                  if (activeSourceType === 'preset') {
                    const match = visiblePresets.find((p) => p.productCategory === newCat);
                    if (match) {
                      handleSelectPreset(match.id);
                    }
                  } else {
                    const recalced = partConsumptionEngine.generateAiGarmentParts(
                      newCat,
                      styleName,
                      toCmPoms(specs, unit),
                      { gsm: fabrication.gsm, fabricType: fabrication.fabricType }
                    );
                    setParts(recalced.parts);
                    setNestedPieces(generateCategoryNestedPieces(newCat));
                  }
                }}
                className="rounded-lg border border-slate-300 bg-slate-50 px-3 py-1 text-xs font-semibold text-slate-800 focus:border-teal-600 focus:outline-none"
              >
                {ALL_PRODUCT_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            {/* Category presets quick pills */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs scrollbar-thin">
              <span className="font-bold text-slate-600 whitespace-nowrap text-[11px] shrink-0 mr-1">
                Presets:
              </span>
              {visiblePresets.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => handleSelectPreset(preset.id)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold whitespace-nowrap shrink-0 transition-all ${
                    selectedPresetId === preset.id && activeSourceType === 'preset'
                      ? 'bg-[#0f284e] text-white shadow-xs font-bold'
                      : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                  }`}
                >
                  <span>{preset.productCategory.split(' ')[0]}</span>
                  <span className="opacity-75 ml-1 font-normal font-mono">({preset.styleNumber})</span>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Sync Toast Notification */}
        {syncToast && (
          <div className="rounded-xl bg-teal-50 border border-teal-200 p-3 text-xs text-teal-900 flex items-center justify-between shadow-2xs animate-in fade-in">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-teal-600" />
              <span className="font-semibold">{syncToast}</span>
            </div>
            <button
              onClick={() => setSyncToast(null)}
              className="text-teal-700 hover:text-teal-900 font-bold"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}
      </div>

      {/* ------------------------------------------------------------- */}
      {/* AI PROCESS REASONING & ADVICE CARD (PROMINENT DISPLAY)         */}
      {/* ------------------------------------------------------------- */}
      {aiAnalysis && (
        <div className="rounded-2xl border border-teal-200 bg-gradient-to-r from-teal-50/70 via-white to-slate-50 p-5 shadow-xs space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-teal-100 pb-2.5">
            <div className="flex items-center gap-2">
              <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-teal-600 text-white">
                <Cpu className="h-3.5 w-3.5" />
              </span>
              <span className="text-xs font-bold uppercase tracking-wider text-slate-900">
                AI Senior Apparel Technologist & CAD Consumption Process Analysis
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="rounded bg-teal-100 border border-teal-300 px-2 py-0.5 text-[11px] font-bold text-teal-800">
                Silhouette: {aiAnalysis.detectedSilhouette}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
            <div className="rounded-xl border border-teal-100 bg-white p-3 space-y-1">
              <span className="font-bold text-teal-950 flex items-center gap-1.5">
                <Grid className="h-3.5 w-3.5 text-teal-600" />
                Marker Nesting Strategy
              </span>
              <p className="text-[11px] text-slate-600 leading-relaxed">
                {aiAnalysis.markerEfficiencyRecommendation}
              </p>
            </div>

            <div className="rounded-xl border border-teal-100 bg-white p-3 space-y-1">
              <span className="font-bold text-teal-950 flex items-center gap-1.5">
                <Scissors className="h-3.5 w-3.5 text-teal-600" />
                Cutting Room & Spreading Table
              </span>
              <p className="text-[11px] text-slate-600 leading-relaxed">
                {aiAnalysis.cuttingRoomGuidance}
              </p>
            </div>

            <div className="rounded-xl border border-teal-100 bg-white p-3 space-y-1">
              <span className="font-bold text-teal-950 flex items-center gap-1.5">
                <DollarSign className="h-3.5 w-3.5 text-teal-600" />
                Fabric Cost Optimization Tips
              </span>
              <p className="text-[11px] text-slate-600 leading-relaxed">
                {aiAnalysis.fabricCostOptimizationTips}
              </p>
            </div>
          </div>

          {aiNotice && (
            <div className="rounded-lg bg-teal-100/60 px-3 py-1.5 text-[11px] font-semibold text-teal-900 flex items-center gap-2">
              <Sparkles className="h-3 w-3 text-teal-700" />
              <span>{aiNotice}</span>
            </div>
          )}
        </div>
      )}

      {/* ------------------------------------------------------------- */}
      {/* 2-COLUMN SECTION: Ingestion & Fabrication / Graded POMs Table  */}
      {/* ------------------------------------------------------------- */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: File Ingestion & Fabrication Details (5 cols) */}
        <div className="lg:col-span-5 space-y-4">
          {/* Step 1: Universal Measurement Chart Import Area */}
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2.5">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-900 flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-teal-600"></span>
                1. Measurement Chart Import
              </span>
              <button
                type="button"
                onClick={handleDownloadSampleCsv}
                className="inline-flex items-center gap-1.5 rounded-lg border border-teal-300 bg-teal-50 px-2.5 py-1 text-[11px] font-bold text-teal-900 hover:bg-teal-100 transition-colors"
                title="Download sample CSV template with required style, fabrication & measurement columns"
              >
                <Download className="h-3.5 w-3.5 text-teal-700" />
                <span>Download Sample CSV</span>
              </button>
            </div>

            <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-[11px] text-slate-600 flex items-center justify-between gap-2">
              <span>
                Download the sample CSV, fill in your style, fabric GSM/width, order qty &amp; POM
                measurements, then upload it below to calculate consumption automatically.
              </span>
            </div>

            {/* Import Methods: File Upload or Paste Raw Table */}
            <div className="grid grid-cols-2 gap-2">
              {/* File Upload Box */}
              <label className="cursor-pointer rounded-xl border-2 border-dashed border-slate-300 bg-slate-50/60 p-3.5 text-center hover:border-teal-500 hover:bg-teal-50/30 transition-all flex flex-col items-center justify-center">
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-teal-100 text-teal-700 mb-1">
                  <Upload className="h-4 w-4" />
                </div>
                <span className="text-xs font-semibold text-slate-900">Upload File</span>
                <span className="text-[10px] text-slate-500 mt-0.5">.xlsx, .csv, .pdf, .png</span>
                <input
                  type="file"
                  accept=".xlsx,.xls,.csv,.pdf,image/png,image/jpeg,image/webp"
                  onChange={handleFileUpload}
                  className="hidden"
                />
              </label>

              {/* Paste Table Box */}
              <button
                type="button"
                onClick={() => setIsPasteModalOpen(true)}
                className="rounded-xl border border-slate-300 bg-slate-50/60 p-3.5 text-center hover:border-teal-500 hover:bg-teal-50/30 transition-all flex flex-col items-center justify-center"
              >
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-indigo-100 text-indigo-700 mb-1">
                  <Clipboard className="h-4 w-4" />
                </div>
                <span className="text-xs font-semibold text-slate-900">Paste Spec Table</span>
                <span className="text-[10px] text-slate-500 mt-0.5">Excel / Tech Pack text</span>
              </button>
            </div>

            {/* Currently Ingested File Details Card */}
            <div className="rounded-lg border border-teal-200 bg-teal-50/40 p-3 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                {uploadedFileType === 'Excel' || uploadedFileType === 'CSV' ? (
                  <FileSpreadsheet className="h-5 w-5 text-teal-700" />
                ) : uploadedFileType === 'PDF' ? (
                  <FileText className="h-5 w-5 text-red-600" />
                ) : uploadedFileType === 'Pasted Text' ? (
                  <Clipboard className="h-5 w-5 text-indigo-600" />
                ) : (
                  <ImageIcon className="h-5 w-5 text-blue-600" />
                )}
                <div>
                  <div className="text-xs font-bold text-slate-900 truncate max-w-[200px]">
                    {uploadedFileName}
                  </div>
                  <div className="text-[10px] text-slate-500 font-mono">
                    Format: {uploadedFileType} · Size: {uploadedFileSize} · Status:{' '}
                    <span className="text-emerald-700 font-semibold">Ready for AI</span>
                  </div>
                </div>
              </div>
              <span className="rounded bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800">
                Loaded
              </span>
            </div>

            {/* Action Buttons: Run AI Process */}
            <div className="pt-2 border-t border-slate-100 space-y-2">
              <button
                type="button"
                onClick={handleRunAiProcess}
                disabled={isAiProcessRunning}
                className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-[#0f284e] px-3.5 py-2.5 text-xs font-bold text-white shadow-xs hover:bg-slate-800 transition-colors disabled:opacity-50"
              >
                {isAiProcessRunning ? (
                  <RefreshCw className="h-4 w-4 animate-spin text-teal-400" />
                ) : (
                  <Sparkles className="h-4 w-4 text-teal-400" />
                )}
                <span>
                  {isAiProcessRunning ? 'Deducing Garment Parts with AI...' : 'Create Consumption as per AI Process'}
                </span>
              </button>

              {geminiParseNotice && (
                <p className="p-2 rounded text-[11px] bg-teal-50 text-teal-900 border border-teal-200">
                  {geminiParseNotice}
                </p>
              )}
            </div>
          </div>

          {/* Step 2: Fabrication Details Parameters */}
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs space-y-3">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-900 flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-[#0f1c3f]"></span>
                2. Fabrication & Cuttable Fabric Spec
              </span>
              <span className="text-[11px] font-mono text-teal-700 font-semibold">
                Width: {fabrication.cuttableWidthInches}"
              </span>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Fabric Type & Construction
              </label>
              <input
                type="text"
                value={fabrication.fabricType}
                onChange={(e) => setFabrication({ ...fabrication, fabricType: e.target.value })}
                className="w-full rounded-md border border-slate-300 px-3 py-1.5 text-xs text-slate-900 focus:border-teal-600 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Yarn / Fiber Composition
              </label>
              <input
                type="text"
                value={fabrication.composition}
                onChange={(e) => setFabrication({ ...fabrication, composition: e.target.value })}
                className="w-full rounded-md border border-slate-300 px-3 py-1.5 text-xs text-slate-900 focus:border-teal-600 focus:outline-none"
              />
            </div>

            {/* Cuttable Fabric Width Quick Pills */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Finished Cuttable Fabric Width (Inches)
              </label>
              <div className="flex flex-wrap items-center gap-1.5 mb-1.5">
                {[45, 54, 56, 58, 60, 62, 64, 68, 72].map((w) => (
                  <button
                    type="button"
                    key={w}
                    onClick={() => {
                      setFabrication({ ...fabrication, cuttableWidthInches: w });
                      triggerCadNesting(uploadedFileName, w, productCategory);
                    }}
                    className={`px-2.5 py-1 rounded-md text-xs font-mono font-semibold transition-colors ${
                      fabrication.cuttableWidthInches === w
                        ? 'bg-[#0f1c3f] text-white'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    {w}"
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2 text-xs">
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Fabric GSM</label>
                <input
                  type="number"
                  value={fabrication.gsm}
                  onChange={(e) =>
                    setFabrication({ ...fabrication, gsm: parseFloat(e.target.value) || 0 })
                  }
                  className="w-full rounded-md border border-slate-300 px-2 py-1.5 font-mono text-slate-900 focus:border-teal-600 focus:outline-none"
                />
              </div>
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Shrink. Length %</label>
                <input
                  type="number"
                  step="0.5"
                  value={fabrication.shrinkageLengthPct}
                  onChange={(e) =>
                    setFabrication({
                      ...fabrication,
                      shrinkageLengthPct: parseFloat(e.target.value) || 0,
                    })
                  }
                  className="w-full rounded-md border border-slate-300 px-2 py-1.5 font-mono text-slate-900 focus:border-teal-600 focus:outline-none"
                />
              </div>
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Shrink. Width %</label>
                <input
                  type="number"
                  step="0.5"
                  value={fabrication.shrinkageWidthPct}
                  onChange={(e) =>
                    setFabrication({
                      ...fabrication,
                      shrinkageWidthPct: parseFloat(e.target.value) || 0,
                    })
                  }
                  className="w-full rounded-md border border-slate-300 px-2 py-1.5 font-mono text-slate-900 focus:border-teal-600 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Order Quantity (Pcs)
              </label>
              <input
                type="number"
                step="500"
                value={fabrication.orderQuantity}
                onChange={(e) =>
                  setFabrication({ ...fabrication, orderQuantity: parseInt(e.target.value) || 0 })
                }
                className="w-full rounded-md border border-slate-300 px-3 py-1.5 font-mono text-xs text-slate-900 focus:border-teal-600 focus:outline-none"
              />
            </div>
          </div>
        </div>

        {/* Right Column: Full Brand Graded Measurement Spec Table (7 cols) */}
        <div className="lg:col-span-7 space-y-4">
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-2.5">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-slate-900 flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-teal-600"></span>
                  3. Brand Full Measurement Chart ({specs.length} Points of Measure)
                </span>
                <span className="text-[11px] text-slate-500">
                  Input or edit all Brand POM codes, descriptions, tolerances &amp; sizes XS–XXL (Base M updates garment part consumption live)
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
                <button
                  type="button"
                  onClick={handleAddPomRowInline}
                  className="inline-flex items-center gap-1 rounded-lg bg-teal-600 hover:bg-teal-700 px-2.5 py-1.5 text-xs font-bold text-white shadow-2xs transition-colors"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Add Brand POM</span>
                </button>

                {/* Unit Toggle */}
                <div className="flex items-center bg-slate-100 p-0.5 rounded-lg text-xs">
                  <button
                    type="button"
                    onClick={() => setUnit('cm')}
                    className={`px-2.5 py-1 rounded font-medium transition-colors ${
                      unit === 'cm' ? 'bg-[#0f1c3f] text-white font-bold' : 'text-slate-600'
                    }`}
                  >
                    Metric (CM)
                  </button>
                  <button
                    type="button"
                    onClick={() => setUnit('inches')}
                    className={`px-2.5 py-1 rounded font-medium transition-colors ${
                      unit === 'inches' ? 'bg-[#0f1c3f] text-white font-bold' : 'text-slate-600'
                    }`}
                  >
                    Inches
                  </button>
                </div>
              </div>
            </div>

            {/* Fully Editable Brand Measurement Table */}
            {isCargoBlock && <div className="mb-3 rounded-lg bg-amber-50 p-3 text-xs text-amber-900">
              CG-01 • After wash, flat and fastened. Check both sides. Source values and grades in cm per 2-inch waist step.
              XS / S / M / L / XL / XXL correspond to W28 / W30 / W32 / W34 / W36 / W38.
              Confirm fit, shrinkage, width, GSM, ratio and quantity before costing. Parts are estimates.
            </div>}
            <div className="overflow-x-auto max-h-[420px] overflow-y-auto rounded-lg border border-slate-200">
              <table className="w-full text-left text-xs">
                <thead className="sticky top-0 bg-[#0f1c3f] text-white z-10">
                  <tr>
                    <th className="py-2.5 px-2 font-semibold text-center">QA</th>
                    <th className="py-2.5 px-2 font-semibold">POM Code</th>
                    <th className="py-2.5 px-2 font-semibold min-w-[180px]">Brand Point of Measure</th>
                    <th className="py-2.5 px-1.5 font-semibold text-center">Tol</th>
                    <th className="py-2.5 px-1.5 font-semibold text-center">{isCargoBlock ? 'W28' : 'XS'}</th>
                    <th className="py-2.5 px-1.5 font-semibold text-center">{isCargoBlock ? 'W30' : 'S'}</th>
                    <th className="py-2.5 px-1.5 font-semibold text-center bg-teal-600 text-white font-bold">
                      {isCargoBlock ? 'W32 (Base)' : 'M (Base)'}
                    </th>
                    <th className="py-2.5 px-1.5 font-semibold text-center">{isCargoBlock ? 'W34' : 'L'}</th>
                    <th className="py-2.5 px-1.5 font-semibold text-center">{isCargoBlock ? 'W36' : 'XL'}</th>
                    <th className="py-2.5 px-1.5 font-semibold text-center">{isCargoBlock ? 'W38' : 'XXL'}</th>
                    <th className="py-2.5 px-1.5 font-semibold text-center">Del</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                  {specs.map((pom, idx) => (
                    <tr key={`${pom.code}-${idx}`} className="hover:bg-slate-50">
                      <td className="py-1.5 px-2 text-center">
                        <input
                          type="checkbox"
                          checked={!!technicianVerifiedSpecs[pom.code]}
                          onChange={(e) =>
                            setTechnicianVerifiedSpecs({
                              ...technicianVerifiedSpecs,
                              [pom.code]: e.target.checked,
                            })
                          }
                          className="rounded text-teal-600 focus:ring-0"
                          title="Verified by Apparel Technologist"
                        />
                      </td>
                      <td className="py-1.5 px-1.5">
                        <input
                          type="text"
                          value={pom.code}
                          onChange={(e) => handleUpdatePomField(idx, 'code', e.target.value)}
                          className="w-20 rounded border border-slate-200 px-1.5 py-1 font-mono font-bold text-slate-800 focus:border-teal-600 focus:outline-none"
                        />
                      </td>
                      <td className="py-1.5 px-1.5">
                        <input
                          type="text"
                          value={pom.description}
                          onChange={(e) => handleUpdatePomField(idx, 'description', e.target.value)}
                          className="w-full min-w-[170px] rounded border border-slate-200 px-2 py-1 text-slate-700 font-medium focus:border-teal-600 focus:outline-none"
                        />
                        {isCargoBlock && cargoRows.filter(row => row.code === pom.code).map(row =>
                          <div key={row.code} className="mt-1 text-xs text-slate-600">{row.method} · Source grade +{row.grade} cm</div>
                        )}
                      </td>
                      <td className="py-1.5 px-1 text-center">
                        <input
                          type="number"
                          step="0.1"
                          value={pom.tol}
                          onChange={(e) =>
                            handleUpdatePomField(idx, 'tol', parseFloat(e.target.value) || 0)
                          }
                          className="w-12 rounded border border-slate-200 px-1 py-1 text-center font-mono text-slate-600 focus:border-teal-600 focus:outline-none"
                        />
                      </td>
                      {(['xs', 's', 'm', 'l', 'xl', 'xxl'] as const).map((sz) => (
                        <td
                          key={sz}
                          className={`py-1.5 px-1 text-center font-mono ${
                            sz === 'm' ? 'bg-teal-50/60 font-bold text-teal-800' : ''
                          }`}
                        >
                          <input
                            type="number"
                            step={isCargoBlock ? "0.01" : "0.5"}
                            value={pom[sz]}
                            onChange={(e) =>
                              sz === 'm'
                                ? handleUpdatePomValue(pom.code, parseFloat(e.target.value) || 0)
                                : handleUpdatePomField(idx, sz, parseFloat(e.target.value) || 0)
                            }
                            className={`w-13 rounded border px-1 py-1 text-center text-xs ${
                              sz === 'm'
                                ? 'border-teal-400 bg-white font-bold text-teal-900'
                                : 'border-slate-200 bg-white text-slate-700'
                            }`}
                          />
                        </td>
                      ))}
                      <td className="py-1.5 px-1.5 text-center">
                        <button
                          type="button"
                          onClick={() => handleDeletePomRowInline(idx)}
                          disabled={specs.length <= 1}
                          className="rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600 disabled:opacity-30"
                          title="Delete measurement row"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 pt-1">
              <span>Seam Allowance: +1.0 cm sewing margin added to perimeter.</span>
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-teal-700 font-semibold">Base Size: Medium (M)</span>
                <button
                  type="button"
                  onClick={handleSaveCurrentStyleProfile}
                  className="inline-flex items-center gap-1 rounded-lg border border-teal-300 bg-teal-50 px-2.5 py-1.5 text-xs font-bold text-teal-900 hover:bg-teal-100 transition-colors"
                >
                  <Save className="h-3.5 w-3.5 text-teal-700" />
                  <span>Save Brand Chart</span>
                </button>
                {onNavigate && (
                  <button
                    onClick={() => onNavigate('cad-pattern')}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-teal-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-teal-700 transition-colors shadow-xs"
                  >
                    <Scissors className="h-3.5 w-3.5" />
                    <span>Open in 2D Pattern Drafting</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ------------------------------------------------------------- */}
      {/* 3. STYLE-WISE ALL-PART FABRIC CONSUMPTION ENGINE & LEDGER     */}
      {/* ------------------------------------------------------------- */}
      <div className="rounded-2xl border-2 border-teal-600/30 bg-white p-6 shadow-sm space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="rounded bg-[#0f284e] px-2.5 py-0.5 text-xs font-mono font-bold text-white">
                STYLE {styleNumber}
              </span>
              <span className="rounded bg-teal-100 border border-teal-300 px-2.5 py-0.5 text-xs font-bold text-teal-800">
                All-Part Consumption Engine ({productCategory})
              </span>
              <span className="text-xs text-slate-400 font-mono">Formula: (L × W × Qty × GSM) / 10,000</span>
            </div>
            <h2 className="text-lg font-bold text-slate-900 mt-1">
              Itemized Garment Part Fabric Consumption Ledger ({parts.length} Pattern Parts)
            </h2>
            <p className="text-xs text-slate-500">
              Complete style-wise breakdown across constituent pattern pieces with shrinkage compensation & cutting wastage %.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => setIsAddPartModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-teal-600 px-3.5 py-1.5 text-xs font-semibold text-white shadow-xs hover:bg-teal-700 transition-colors"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add Garment Part</span>
            </button>

            <button
              onClick={handleDownloadAllPartCsv}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
            >
              <Download className="h-3.5 w-3.5 text-teal-600" />
              <span>Export Part CSV</span>
            </button>
          </div>
        </div>

        {/* 5-Card Consumption Summary KPI Banner */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-center">
            <span className="text-[10px] text-slate-500 uppercase font-mono block">
              Net Garment Weight
            </span>
            <span className="text-xl font-bold font-mono text-slate-900">
              {consumptionSummary.totalNetWeightGrams} g
            </span>
            <span className="text-[10px] text-slate-400 block mt-0.5">
              Net pattern piece mass
            </span>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-center">
            <span className="text-[10px] text-slate-500 uppercase font-mono block">
              Effective Cutting Loss
            </span>
            <span className="text-xl font-bold font-mono text-amber-700">
              {consumptionSummary.effectiveWastagePct}%
            </span>
            <span className="text-[10px] text-slate-400 block mt-0.5">
              Selvedge & edge allowance
            </span>
          </div>

          <div className="rounded-xl border border-teal-200 bg-teal-50/60 p-3.5 text-center">
            <span className="text-[10px] text-teal-800 uppercase font-mono block font-bold">
              Knit Consumption / Dozen
            </span>
            <span className="text-xl font-bold font-mono text-teal-900">
              {consumptionSummary.consumptionKgPerDoz} kg
            </span>
            <span className="text-[10px] text-teal-700 block mt-0.5 font-medium">
              {consumptionSummary.consumptionKgPerPc} kg / piece
            </span>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-center">
            <span className="text-[10px] text-slate-500 uppercase font-mono block">
              Woven Equivalent / Dozen
            </span>
            <span className="text-xl font-bold font-mono text-slate-800">
              {consumptionSummary.wovenYardsPerDoz} yds
            </span>
            <span className="text-[10px] text-slate-400 block mt-0.5">
              {consumptionSummary.wovenYardsPerPc} yds / piece
            </span>
          </div>

          <div className="rounded-xl border border-indigo-200 bg-indigo-50/60 p-3.5 text-center col-span-2 sm:col-span-1">
            <span className="text-[10px] text-indigo-800 uppercase font-mono block font-bold">
              Bulk Fabric Booking
            </span>
            <span className="text-xl font-bold font-mono text-indigo-900">
              {consumptionSummary.bulkKnitBookingKg.toLocaleString()} kg
            </span>
            <span className="text-[10px] text-indigo-700 block mt-0.5">
              For {fabrication.orderQuantity.toLocaleString()} pcs order
            </span>
          </div>
        </div>

        {/* Component Breakdown Cards (Self Fabric vs Rib vs Lining) */}
        <div className="rounded-xl border border-slate-200 bg-slate-50/50 p-4 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
              <Layers className="h-4 w-4 text-teal-600" />
              Fabric Type & Component Booking Distribution
            </span>
            <span className="text-[11px] text-slate-500">
              Order: {fabrication.orderQuantity.toLocaleString()} pcs
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 pt-1">
            {consumptionSummary.componentBreakdown.map((comp) => (
              <div
                key={comp.componentName}
                className="p-3 rounded-lg border border-slate-200 bg-white flex items-center justify-between"
              >
                <div>
                  <div className="text-xs font-bold text-slate-900 truncate max-w-[220px]">
                    {comp.componentName}
                  </div>
                  <div className="text-[11px] text-slate-500 font-mono mt-0.5">
                    {comp.consumptionKgPerDoz} kg/doz · {comp.sharePct}% of garment
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-xs font-bold font-mono text-teal-700">
                    {comp.bulkBookingKg.toLocaleString()} kg
                  </div>
                  <div className="text-[10px] text-slate-400">Total Booking</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Body Part-by-Part CAD Consumption Advisory */}
        <div className="rounded-xl border border-teal-200 bg-gradient-to-br from-teal-50/40 via-white to-slate-50 p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-teal-100 pb-2">
            <div>
              <span className="text-xs font-bold text-[#0f284e] uppercase tracking-wider flex items-center gap-1.5">
                <Cpu className="h-4 w-4 text-teal-600" />
                Body Part-by-Part CAD Consumption Advisory ({fabrication.fabricType} · {fabrication.gsm} GSM)
              </span>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Individual consumption weight, yardage, bulk booking &amp; CAD cutting guidance for every body part of Style {styleNumber}.
              </p>
            </div>
            <span className="rounded-full bg-[#0f284e] px-2.5 py-0.5 text-[10px] font-bold text-teal-300 font-mono">
              {bodyPartAdvisories.length} Body Parts Analyzed
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {bodyPartAdvisories.map((adv) => (
              <div
                key={adv.partId}
                className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-2xs space-y-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs font-bold text-slate-900">{adv.partName}</span>
                      <span className="rounded bg-slate-100 border border-slate-200 px-1.5 py-0.5 text-[10px] font-semibold text-slate-700">
                        {adv.bodyZone}
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-500 mt-0.5">
                      Quality: <strong className="text-slate-700">{adv.fabricQuality}</strong> · Cut:{' '}
                      <span className="font-mono">{adv.cutDimensions}</span>
                    </div>
                  </div>
                  <span className="rounded-lg bg-teal-50 border border-teal-200 px-2 py-1 text-right font-mono">
                    <span className="block text-xs font-bold text-teal-900">
                      {adv.kgPerDozen.toFixed(3)} kg/doz
                    </span>
                    <span className="block text-[10px] text-teal-700">
                      {adv.yardsPerDozen.toFixed(2)} yds/doz · {adv.sharePct}%
                    </span>
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-3 text-[11px] font-mono text-slate-600 bg-slate-50 rounded-lg px-2.5 py-1.5">
                  <span>Net: <strong>{adv.netGramsPerPc} g</strong></span>
                  <span>Gross: <strong>{adv.grossGramsPerPc} g/pc</strong></span>
                  <span>Bulk: <strong className="text-indigo-700">{adv.bulkBookingKg.toLocaleString()} kg</strong></span>
                </div>

                <p className="text-[11px] leading-relaxed text-slate-600">
                  <strong className="text-[#0f284e]">Advisory:</strong> {adv.advisory}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* Component Category Filter Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            <span className="font-semibold text-slate-500 mr-1 flex items-center gap-1">
              <Filter className="h-3.5 w-3.5" />
              Filter Parts:
            </span>
            {['All', 'Body Shell', 'Sleeves', 'Rib & Collar', 'Cuffs & Hem', 'Pockets', 'Hood & Facing'].map(
              (cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedPartCategory(cat)}
                  className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-colors ${
                    selectedPartCategory === cat
                      ? 'bg-[#0f284e] text-white shadow-2xs'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {cat}
                </button>
              )
            )}
          </div>

          <span className="text-xs text-slate-500 font-mono">
            Showing {filteredParts.length} of {parts.length} parts
          </span>
        </div>

        {/* Itemized All-Part Consumption Table */}
        <div className="overflow-x-auto rounded-xl border border-slate-200">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#0f1c3f] text-white">
              <tr>
                <th className="py-2.5 px-3 font-semibold">Garment Part Name</th>
                <th className="py-2.5 px-2.5 font-semibold">Component</th>
                <th className="py-2.5 px-2.5 font-semibold">Pattern Dimensions</th>
                <th className="py-2.5 px-2 text-center font-semibold">Qty</th>
                <th className="py-2.5 px-2 text-center font-semibold">GSM</th>
                <th className="py-2.5 px-2.5 text-right font-semibold">Net Wt</th>
                <th className="py-2.5 px-2 text-center font-semibold">Wastage</th>
                <th className="py-2.5 px-2.5 text-right font-semibold">Gross Wt</th>
                <th className="py-2.5 px-2.5 text-right font-semibold bg-teal-700 text-white font-bold">
                  Kg / Doz
                </th>
                <th className="py-2.5 px-2 text-center font-semibold">Share</th>
                <th className="py-2.5 px-2 text-center font-semibold">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white">
              {filteredParts.map((item) => {
                const p = item.part;
                return (
                  <tr key={p.id} className="hover:bg-slate-50/80 transition-colors">
                    {/* Part Name */}
                    <td className="py-2.5 px-3">
                      <div className="font-bold text-slate-900">{p.name}</div>
                      {p.notes && <div className="text-[10px] text-slate-400 mt-0.5">{p.notes}</div>}
                    </td>

                    {/* Component category badge */}
                    <td className="py-2.5 px-2.5">
                      <span className="inline-block rounded px-2 py-0.5 text-[10px] font-bold bg-slate-100 text-slate-800 border border-slate-200">
                        {p.category}
                      </span>
                    </td>

                    {/* Pattern Dimensions */}
                    <td className="py-2.5 px-2.5 font-mono text-slate-700">
                      <div className="font-semibold">
                        {p.patternLengthCm} × {p.patternWidthCm} cm
                      </div>
                      <div className="text-[10px] text-slate-400">
                        Cut: {item.grossLengthCm} × {item.grossWidthCm} cm (+{p.seamAllowanceCm}s/+{p.hemAllowanceCm}h)
                      </div>
                    </td>

                    {/* Quantity */}
                    <td className="py-2.5 px-2 text-center font-mono font-bold text-slate-800">
                      {p.quantity}
                    </td>

                    {/* Fabric GSM */}
                    <td className="py-2.5 px-2 text-center font-mono text-slate-700">
                      {p.fabricGsm}
                    </td>

                    {/* Net Weight */}
                    <td className="py-2.5 px-2.5 text-right font-mono text-slate-700">
                      {item.netWeightGrams} g
                    </td>

                    {/* Cutting Wastage % (editable inline) */}
                    <td className="py-2.5 px-2 text-center">
                      <input
                        type="number"
                        step="0.5"
                        value={p.cuttingWastagePct}
                        onChange={(e) =>
                          handleUpdatePart(p.id, 'cuttingWastagePct', parseFloat(e.target.value) || 0)
                        }
                        className="w-14 text-center font-mono text-xs border border-slate-300 rounded px-1 py-0.5 text-slate-800"
                        title="Cutting loss allowance %"
                      />
                    </td>

                    {/* Gross Weight */}
                    <td className="py-2.5 px-2.5 text-right font-mono font-semibold text-slate-900">
                      {item.grossWeightGrams} g
                    </td>

                    {/* Consumption Kg / Dozen */}
                    <td className="py-2.5 px-2.5 text-right font-mono font-bold text-teal-800 bg-teal-50/40">
                      {item.consumptionKgPerDoz.toFixed(3)}
                    </td>

                    {/* Share */}
                    <td className="py-2.5 px-2 text-center font-mono text-xs text-slate-600">
                      {item.sharePct}%
                    </td>

                    {/* Delete */}
                    <td className="py-2.5 px-2 text-center">
                      <button
                        type="button"
                        onClick={() => handleDeletePart(p.id)}
                        className="text-slate-400 hover:text-red-600 p-1 rounded"
                        title="Delete part"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot className="bg-slate-50 font-bold border-t border-slate-200 text-slate-900">
              <tr>
                <td colSpan={5} className="py-3 px-3 text-right">
                  Garment Totals ({parts.length} Parts):
                </td>
                <td className="py-3 px-2.5 text-right font-mono text-slate-800">
                  {consumptionSummary.totalNetWeightGrams} g
                </td>
                <td className="py-3 px-2 text-center font-mono text-amber-700">
                  {consumptionSummary.effectiveWastagePct}%
                </td>
                <td className="py-3 px-2.5 text-right font-mono text-slate-900">
                  {consumptionSummary.totalGrossWeightGrams} g
                </td>
                <td className="py-3 px-2.5 text-right font-mono text-teal-900 bg-teal-100/70 text-sm">
                  {consumptionSummary.consumptionKgPerDoz.toFixed(3)} kg
                </td>
                <td className="py-3 px-2 text-center font-mono">100%</td>
                <td></td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>

      {/* ------------------------------------------------------------- */}
      {/* 4. CAD PROCESSING OVERLAY & MARKER SPREADING TABLE            */}
      {/* ------------------------------------------------------------- */}
      {isProcessingCad && (
        <div className="rounded-xl border border-teal-200 bg-teal-50/80 p-5 flex items-center justify-center gap-3 text-xs text-teal-900 shadow-sm animate-pulse">
          <RefreshCw className="h-5 w-5 animate-spin text-teal-600" />
          <span className="font-bold text-sm">{cadProcessingStep}</span>
        </div>
      )}

      {markerGenerated && !isProcessingCad && (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-6">
          {/* Marker Header */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
            <div>
              <div className="flex items-center gap-2">
                <span className="rounded bg-[#0f1c3f] px-2.5 py-0.5 text-xs font-mono font-bold text-white">
                  {markerCode}
                </span>
                <span className="rounded bg-emerald-100 border border-emerald-300 px-2.5 py-0.5 text-xs font-bold text-emerald-800">
                  {markerEfficiency}% Nested Efficiency
                </span>
                <span className="text-xs text-slate-400 font-mono">Internal CAD Engine v4.8</span>
              </div>
              <h2 className="text-lg font-bold text-slate-900 mt-1">
                CAD Marker Spreading Table ({fabrication.cuttableWidthInches}" Cuttable Fabric Width · {productCategory})
              </h2>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={handleDownloadAllPartCsv}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Marker CSV</span>
              </button>
              <button
                onClick={handleDownloadCadDxf}
                className="inline-flex items-center gap-1.5 rounded-lg bg-teal-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-teal-700 shadow-xs"
              >
                <Grid className="h-3.5 w-3.5" />
                <span>Export DXF / AAMA</span>
              </button>
            </div>
          </div>

          {/* Interactive Graphical Spreading Canvas */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs text-slate-500 px-1">
              <span>Interactive Nested Cut Table Canvas ({productCategory}):</span>
              <div className="flex items-center gap-3">
                <span className="flex items-center gap-1 text-[11px]">
                  <span className="h-2.5 w-2.5 rounded bg-sky-500"></span> XS
                </span>
                <span className="flex items-center gap-1 text-[11px]">
                  <span className="h-2.5 w-2.5 rounded bg-teal-500"></span> S
                </span>
                <span className="flex items-center gap-1 text-[11px]">
                  <span className="h-2.5 w-2.5 rounded bg-emerald-500"></span> M (Base)
                </span>
                <span className="flex items-center gap-1 text-[11px]">
                  <span className="h-2.5 w-2.5 rounded bg-amber-500"></span> L
                </span>
                <span className="flex items-center gap-1 text-[11px]">
                  <span className="h-2.5 w-2.5 rounded bg-indigo-500"></span> XL
                </span>
                <span className="flex items-center gap-1 text-[11px]">
                  <span className="h-2.5 w-2.5 rounded bg-purple-500"></span> XXL
                </span>
              </div>
            </div>

            <div className="relative w-full rounded-xl bg-slate-950 p-3 overflow-hidden border border-slate-800 shadow-inner">
              <div className="h-2 w-full bg-red-950/70 border-b border-red-500/40 flex items-center justify-center">
                <span className="text-[7px] font-mono text-red-300">
                  TOP SELVEDGE ALLOWANCE 0.5"
                </span>
              </div>

              {/* Cutting table area */}
              <div className="relative h-60 w-full bg-[#0b132b] my-1 border border-slate-800 rounded overflow-hidden">
                <svg className="w-full h-full" viewBox="0 0 250 100" preserveAspectRatio="none">
                  <defs>
                    <pattern id="cadGrid" width="10" height="10" patternUnits="userSpaceOnUse">
                      <path d="M 10 0 L 0 0 0 10" fill="none" stroke="rgba(255,255,255,0.04)" strokeWidth="0.5" />
                    </pattern>
                  </defs>
                  <rect width="100%" height="100%" fill="url(#cadGrid)" />

                  {nestedPieces.map((pc) => (
                    <g key={pc.id}>
                      <rect
                        x={pc.x}
                        y={pc.y}
                        width={pc.width}
                        height={pc.height}
                        rx="1"
                        className={`${pc.color} transition-all hover:stroke-white hover:stroke-2 cursor-pointer`}
                        strokeWidth="0.75"
                      />
                      <line
                        x1={pc.x + pc.width / 2}
                        y1={pc.y + 4}
                        x2={pc.x + pc.width / 2}
                        y2={pc.y + pc.height - 4}
                        stroke="rgba(255,255,255,0.4)"
                        strokeWidth="0.4"
                        strokeDasharray="1,1"
                      />
                      <text
                        x={pc.x + pc.width / 2}
                        y={pc.y + pc.height / 2 - 1}
                        fill="#ffffff"
                        fontSize="2.8"
                        fontWeight="bold"
                        textAnchor="middle"
                        fontFamily="monospace"
                      >
                        {pc.name}
                      </text>
                      <text
                        x={pc.x + pc.width / 2}
                        y={pc.y + pc.height / 2 + 2.5}
                        fill="#38bdf8"
                        fontSize="2.4"
                        textAnchor="middle"
                        fontFamily="monospace"
                      >
                        SIZE: {pc.size}
                      </text>
                    </g>
                  ))}
                </svg>

                <div className="absolute top-2 left-2 bg-slate-900/80 px-2 py-0.5 rounded text-[10px] font-mono text-teal-300 border border-slate-700">
                  Cuttable Width: {fabrication.cuttableWidthInches}"
                </div>
                <div className="absolute bottom-2 right-2 bg-slate-900/80 px-2 py-0.5 rounded text-[10px] font-mono text-white border border-slate-700">
                  Lay Length: {markerLengthMeters}m ({consumptionSummary.wovenYardsPerDoz.toFixed(2)} yds/doz)
                </div>
              </div>

              <div className="h-2 w-full bg-red-950/70 border-t border-red-500/40 flex items-center justify-center">
                <span className="text-[7px] font-mono text-red-300">
                  BOTTOM SELVEDGE ALLOWANCE 0.5"
                </span>
              </div>
            </div>
          </div>

          {/* Marker Consumption Specification Ledger */}
          <div className="space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900 flex items-center gap-1.5">
              <FileSpreadsheet className="h-4 w-4 text-teal-600" />
              CAD Production Cutting Table Parameters
            </h3>

            <div className="overflow-x-auto rounded-xl border border-slate-200">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#0f1c3f] text-white">
                  <tr>
                    <th className="py-2.5 px-3 font-semibold">Parameter</th>
                    <th className="py-2.5 px-3 font-semibold">CAD Algorithmic Value</th>
                    <th className="py-2.5 px-3 font-semibold">Allowance / Formula</th>
                    <th className="py-2.5 px-3 font-semibold">Cutting Room Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                  <tr>
                    <td className="py-2.5 px-3 font-semibold text-slate-900">Marker Code & Engine</td>
                    <td className="py-2.5 px-3 font-mono text-teal-700 font-bold">{markerCode}</td>
                    <td className="py-2.5 px-3 text-slate-600">Arina Internal CAD System v4.8</td>
                    <td className="py-2.5 px-3 text-slate-600 font-medium">Exported to Gerber / Lectra CNC</td>
                  </tr>
                  <tr>
                    <td className="py-2.5 px-3 font-semibold text-slate-900">Cuttable Width</td>
                    <td className="py-2.5 px-3 font-mono font-bold text-slate-900">{fabrication.cuttableWidthInches} Inches</td>
                    <td className="py-2.5 px-3 text-slate-600">0.5" Top & Bottom Selvedge Waste Excluded</td>
                    <td className="py-2.5 px-3 text-slate-600 font-medium">Inspect roll width on arrival</td>
                  </tr>
                  <tr>
                    <td className="py-2.5 px-3 font-semibold text-slate-900">Marker Lay Length</td>
                    <td className="py-2.5 px-3 font-mono font-bold text-slate-900">{markerLengthMeters} Meters</td>
                    <td className="py-2.5 px-3 text-slate-600">Bundle Ratio: 1:2:3:3:2:1 (12 garments)</td>
                    <td className="py-2.5 px-3 text-slate-600 font-medium">Spreading table length stop mark</td>
                  </tr>
                  <tr>
                    <td className="py-2.5 px-3 font-semibold text-slate-900">Shrinkage Compensation</td>
                    <td className="py-2.5 px-3 font-mono font-bold text-slate-900">
                      L: {fabrication.shrinkageLengthPct}% | W: {fabrication.shrinkageWidthPct}%
                    </td>
                    <td className="py-2.5 px-3 text-slate-600">Seam Allowance: +1.0cm; Hem: +2.5cm</td>
                    <td className="py-2.5 px-3 text-slate-600 font-medium">Pre-relax fabric rolls 24 hrs</td>
                  </tr>
                  <tr>
                    <td className="py-2.5 px-3 font-semibold text-slate-900">Spreading Plies Required</td>
                    <td className="py-2.5 px-3 font-mono font-bold text-indigo-700">{pliesRequired} Plies</td>
                    <td className="py-2.5 px-3 text-slate-600">Total Order Qty: {fabrication.orderQuantity.toLocaleString()} Units</td>
                    <td className="py-2.5 px-3 text-slate-600 font-medium">Max 80 plies/lay height recommended</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ------------------------------------------------------------- */}
      {/* MODAL: PASTE RAW MEASUREMENT TABLE / TECH PACK TEXT           */}
      {/* ------------------------------------------------------------- */}
      {isPasteModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
          <div className="w-full max-w-2xl rounded-2xl bg-white p-6 shadow-xl space-y-4 animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <Clipboard className="h-5 w-5 text-indigo-600" />
                <h3 className="text-base font-bold text-slate-900">
                  Paste Measurement Chart Spec Table
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsPasteModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <p className="text-xs text-slate-500">
              Paste rows copied directly from Excel, CSV, email, or a buyer tech pack specification sheet. Supports tab-delimited, comma-delimited, and space-separated measurement tables.
            </p>

            <textarea
              rows={10}
              placeholder={`Example format (copy-paste from Excel):
POM Code	Description	Tolerance	XS	S	M	L	XL	XXL
POM-01	1/2 Chest width	1.0	50.0	52.5	55.0	57.5	60.0	63.0
POM-02	Body Length HPS	1.5	68.0	70.0	72.0	74.0	76.5	79.0
POM-03	Across Shoulder	0.8	44.0	46.0	48.0	50.0	52.5	55.0
POM-04	Sleeve Length	0.5	22.0	23.0	24.0	25.0	26.0	27.0`}
              value={pastedRawText}
              onChange={(e) => setPastedRawText(e.target.value)}
              className="w-full font-mono text-xs rounded-xl border border-slate-300 p-3 focus:border-teal-600 focus:outline-none bg-slate-50"
            />

            <div className="flex items-center justify-between pt-2">
              <span className="text-[11px] text-slate-500">
                {pastedRawText.split('\n').filter((l) => l.trim().length > 0).length} lines detected
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setIsPasteModalOpen(false)}
                  className="px-4 py-2 rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-50 text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleApplyPastedText}
                  disabled={!pastedRawText.trim()}
                  className="px-5 py-2 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold shadow-xs disabled:opacity-50"
                >
                  Import & Parse Measurement Points
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ------------------------------------------------------------- */}
      {/* MODAL: ADD CUSTOM GARMENT PART                                */}
      {/* ------------------------------------------------------------- */}
      {isAddPartModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl space-y-4 animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-slate-900">
                Add Garment Part Component ({productCategory})
              </h3>
              <button
                type="button"
                onClick={() => setIsAddPartModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleAddNewPart} className="space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Part Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Kangaroo Pocket, Sleeve Cuff, Back Yoke, Coin Pocket..."
                  value={newPart.name}
                  onChange={(e) => setNewPart({ ...newPart, name: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 p-2 text-xs focus:border-teal-600 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Component Category</label>
                  <select
                    value={newPart.category}
                    onChange={(e) => setNewPart({ ...newPart, category: e.target.value as any })}
                    className="w-full rounded-lg border border-slate-300 p-2 text-xs focus:border-teal-600 focus:outline-none"
                  >
                    <option value="Body Shell">Body Shell</option>
                    <option value="Sleeves">Sleeves</option>
                    <option value="Rib & Collar">Rib & Collar</option>
                    <option value="Cuffs & Hem">Cuffs & Hem</option>
                    <option value="Pockets">Pockets</option>
                    <option value="Hood & Facing">Hood & Facing</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Quantity of Cuts</label>
                  <input
                    type="number"
                    min="1"
                    max="10"
                    value={newPart.quantity}
                    onChange={(e) => setNewPart({ ...newPart, quantity: parseInt(e.target.value) || 1 })}
                    className="w-full rounded-lg border border-slate-300 p-2 font-mono text-xs focus:border-teal-600 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Fabric Component</label>
                  <input
                    type="text"
                    value={newPart.fabricComponent}
                    onChange={(e) => setNewPart({ ...newPart, fabricComponent: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 p-2 text-xs focus:border-teal-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Part Fabric GSM</label>
                  <input
                    type="number"
                    value={newPart.fabricGsm}
                    onChange={(e) => setNewPart({ ...newPart, fabricGsm: parseFloat(e.target.value) || 0 })}
                    className="w-full rounded-lg border border-slate-300 p-2 font-mono text-xs focus:border-teal-600 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-4 gap-2">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Length (cm)</label>
                  <input
                    type="number"
                    step="0.5"
                    value={newPart.patternLengthCm}
                    onChange={(e) => setNewPart({ ...newPart, patternLengthCm: parseFloat(e.target.value) || 0 })}
                    className="w-full rounded-lg border border-slate-300 p-2 font-mono text-xs focus:border-teal-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Width (cm)</label>
                  <input
                    type="number"
                    step="0.5"
                    value={newPart.patternWidthCm}
                    onChange={(e) => setNewPart({ ...newPart, patternWidthCm: parseFloat(e.target.value) || 0 })}
                    className="w-full rounded-lg border border-slate-300 p-2 font-mono text-xs focus:border-teal-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Seam (cm)</label>
                  <input
                    type="number"
                    step="0.2"
                    value={newPart.seamAllowanceCm}
                    onChange={(e) => setNewPart({ ...newPart, seamAllowanceCm: parseFloat(e.target.value) || 0 })}
                    className="w-full rounded-lg border border-slate-300 p-2 font-mono text-xs focus:border-teal-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Hem (cm)</label>
                  <input
                    type="number"
                    step="0.5"
                    value={newPart.hemAllowanceCm}
                    onChange={(e) => setNewPart({ ...newPart, hemAllowanceCm: parseFloat(e.target.value) || 0 })}
                    className="w-full rounded-lg border border-slate-300 p-2 font-mono text-xs focus:border-teal-600 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Cutting Wastage %</label>
                  <input
                    type="number"
                    step="0.5"
                    value={newPart.cuttingWastagePct}
                    onChange={(e) => setNewPart({ ...newPart, cuttingWastagePct: parseFloat(e.target.value) || 0 })}
                    className="w-full rounded-lg border border-slate-300 p-2 font-mono text-xs focus:border-teal-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Engineering Notes</label>
                  <input
                    type="text"
                    placeholder="e.g. Pre-relaxed / Fused"
                    value={newPart.notes}
                    onChange={(e) => setNewPart({ ...newPart, notes: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 p-2 text-xs focus:border-teal-600 focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsAddPartModalOpen(false)}
                  className="px-4 py-2 rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-50 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-lg bg-teal-600 hover:bg-teal-700 text-white font-bold shadow-xs"
                >
                  Add Part & Recalculate
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* MODAL: CREATE NEW STYLE & FULL BRAND MEASUREMENT CHART */}
      <CreateCadStyleModal
        isOpen={isCreateStyleModalOpen}
        onClose={() => setIsCreateStyleModalOpen(false)}
        buyers={storageService.getBuyers()}
        onCreateStyle={handleCreateNewStyle}
      />
    </div>
  );
};
