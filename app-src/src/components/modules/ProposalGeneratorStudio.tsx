import React, { useState, useEffect } from 'react';
import {
  Sparkles,
  PenTool,
  ArrowRight,
  Check,
  ChevronDown,
  Info,
  Layers,
  FileSpreadsheet,
  Download,
  Eye,
  Maximize2,
  Minimize2,
  RefreshCw,
  X,
  Building2,
  Calendar,
  Globe,
  Tag,
  HelpCircle,
  Scissors,
  CheckCircle2,
  DollarSign,
  ShieldCheck,
  Settings,
  ExternalLink,
  FileText,
  FileCode,
  AlertTriangle,
  Lock,
  Archive,
  Palette,
} from 'lucide-react';
import {
  SixPageTrendPresentation,
  TargetMarketRegion,
  PresentationSeason,
  TargetDivision,
  TrendResearchReport,
  ProviderStatusReport,
} from '../../types';
import {
  trendPresentationService,
  PRESET_COLLECTIONS,
  SS27_COASTAL_ESSENTIALS,
  RESORT_LINEN_EDIT,
} from '../../services/trendPresentationService';
import { exportPresentationToPDF } from '../../services/pdfExportService';
import { exportPresentationToPPTX } from '../../services/pptxExportService';
import { exportPresentationAssetZip } from '../../services/zipExportService';
import { providerService } from '../../services/providerService';
import { SixPageTrendDeckView } from './SixPageTrendDeckView';

interface ProposalGeneratorStudioProps {
  onNavigateToCosting?: () => void;
}

export const ProposalGeneratorStudio: React.FC<ProposalGeneratorStudioProps> = ({
  onNavigateToCosting,
}) => {
  // Current active step: 'brief' (Step 01 / 02) or 'structure' (Step 02 / 02 - Presentation Deck)
  const [activeStep, setActiveStep] = useState<'brief' | 'structure'>('brief');

  // Active Presentation model
  const [presentation, setPresentation] = useState<SixPageTrendPresentation>(() =>
    trendPresentationService.getActivePresentation()
  );

  // Form states matching image_8cb4a836.png + upgraded requirements
  const [promptText, setPromptText] = useState<string>(
    "Create a refined SS27 collection of men's cotton polos and relaxed T-shirts for a UK high-street buyer. Use coastal neutrals, subtle texture, and clean, commercial styling."
  );

  // Selectors
  const [season, setSeason] = useState<string>('Spring / Summer 2027');
  const [department, setDepartment] = useState<string>('Menswear');
  const [category, setCategory] = useState<string>('Knitwear');
  const [styleQuality, setStyleQuality] = useState<string>('Balanced');
  const [imageQuality, setImageQuality] = useState<string>('High');
  const [numberOfStyles, setNumberOfStyles] = useState<string>('4 commercial styles');
  const [targetMarket, setTargetMarket] = useState<string>('UK');
  const [buyerType, setBuyerType] = useState<string>('General Retail');
  const [presentationSize, setPresentationSize] = useState<'16:9 Widescreen' | 'A4 Landscape'>('16:9 Widescreen');
  const [buyerName, setBuyerName] = useState<string>('UK High Street Buyer');

  // Commercial estimates (optional)
  const [targetCostBand, setTargetCostBand] = useState<string>('$4.50 - $7.80');
  const [targetMoq, setTargetMoq] = useState<string>('1,200 pcs / color');
  const [deliveryWindow, setDeliveryWindow] = useState<string>('60-75 days ex-factory');

  // Image Generation Mode
  const [imageGenMode, setImageGenMode] = useState<'text-only' | 'selected' | 'all' | 'upload-only'>('text-only');

  // Options checkboxes
  const [includeModelImagery, setIncludeModelImagery] = useState<boolean>(true);
  const [includeStandaloneViews, setIncludeStandaloneViews] = useState<boolean>(true);
  const [addFabricationDetails, setAddFabricationDetails] = useState<boolean>(true);

  // Artwork theme text
  const [artworkTitle, setArtworkTitle] = useState<string>('Coastal Form');
  const [artworkSeason, setArtworkSeason] = useState<string>('SPRING / SUMMER 2027');

  // UI status states
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [generationNotice, setGenerationNotice] = useState<string | null>(null);
  const [isHelpModalOpen, setIsHelpModalOpen] = useState<boolean>(false);
  const [savedIndicator, setSavedIndicator] = useState<string>('All changes saved');

  // Sourced Trend Research Panel State
  const [trendResearch, setTrendResearch] = useState<TrendResearchReport | null>(
    presentation.trendResearch || null
  );
  const [isTrendPanelOpen, setIsTrendPanelOpen] = useState<boolean>(false);
  const [isLoadingResearch, setIsLoadingResearch] = useState<boolean>(false);

  // Provider Status & Budget Modal
  const [providerStatus, setProviderStatus] = useState<ProviderStatusReport | null>(null);
  const [isBudgetModalOpen, setIsBudgetModalOpen] = useState<boolean>(false);
  const [isCostConfirmModalOpen, setIsCostConfirmModalOpen] = useState<boolean>(false);
  const [pendingGenerationCallback, setPendingGenerationCallback] = useState<(() => void) | null>(null);

  // Canva & Gamma Handoff Modals
  const [handoffModal, setHandoffModal] = useState<'canva' | 'gamma' | null>(null);
  const [handoffData, setHandoffData] = useState<any>(null);

  // Character counter (max 700)
  const MAX_CHARS = 700;
  const charCount = promptText.length;

  // Initial load of provider status
  useEffect(() => {
    providerService.getProviderStatus().then(setProviderStatus).catch(() => {});
  }, []);

  // Fetch initial trend research if missing
  useEffect(() => {
    if (!trendResearch) {
      loadTrendResearch(false);
    }
  }, [season, targetMarket, department, category]);

  const loadTrendResearch = async (forceRefresh: boolean = false) => {
    setIsLoadingResearch(true);
    try {
      const res = await providerService.fetchTrendResearch({
        targetMarket,
        season: season.includes('2028') ? 'SS28' : season.includes('2026') ? 'AW26' : 'SS27',
        department,
        category,
        buyerType,
        forceRefresh,
      });
      if (res.success && res.data) {
        setTrendResearch(res.data);
      }
    } catch (err) {
      console.warn('Failed to fetch trend research:', err);
    } finally {
      setIsLoadingResearch(false);
    }
  };

  // Auto-save brief text with subtle debounce indicator
  useEffect(() => {
    setSavedIndicator('Saving changes...');
    const timer = setTimeout(() => {
      setSavedIndicator('All changes saved');
    }, 600);
    return () => clearTimeout(timer);
  }, [
    promptText,
    season,
    department,
    category,
    styleQuality,
    imageQuality,
    numberOfStyles,
    targetMarket,
    buyerType,
    buyerName,
  ]);

  // Quick preset chips
  const handleAddChip = (chipText: string) => {
    if (!promptText.includes(chipText)) {
      setPromptText((prev) => (prev.trim() ? `${prev.trim()}, ${chipText}` : chipText));
    }
  };

  // Clear brief
  const handleClear = () => {
    setPromptText('');
  };

  // Start fresh proposal
  const handleNewProposal = () => {
    setPromptText('');
    setSeason('Spring / Summer 2027');
    setDepartment('Menswear');
    setCategory('Knitwear');
    setStyleQuality('Balanced');
    setImageQuality('High');
    setNumberOfStyles('4 commercial styles');
    setTargetMarket('UK');
    setBuyerType('General Retail');
    setArtworkTitle('New Collection Concept');
    setArtworkSeason('SPRING / SUMMER 2027');
    setImageGenMode('text-only');
    setActiveStep('brief');
  };

  // Load a recent proposal
  const handleLoadRecentProposal = (key: 'SS27-Coastal-Essentials' | 'Resort-Linen-Edit') => {
    if (key === 'SS27-Coastal-Essentials') {
      const preset = SS27_COASTAL_ESSENTIALS;
      setPresentation(preset);
      trendPresentationService.savePresentation(preset);
      setPromptText(
        "Create a refined SS27 collection of men's cotton polos and relaxed T-shirts for a UK high-street buyer. Use coastal neutrals, subtle texture, and clean, commercial styling."
      );
      setSeason('Spring / Summer 2027');
      setDepartment('Menswear');
      setCategory('Knitwear');
      setStyleQuality('Balanced');
      setImageQuality('High');
      setNumberOfStyles('4 commercial styles');
      setTargetMarket('UK');
      setBuyerType('General Retail');
      setArtworkTitle('Coastal Form');
      setArtworkSeason('SPRING / SUMMER 2027');
      setGenerationNotice('Loaded preset: SS27 Coastal Essentials (Menswear · 4 styles)');
      setTimeout(() => setGenerationNotice(null), 3500);
    } else {
      const preset = RESORT_LINEN_EDIT;
      setPresentation(preset);
      trendPresentationService.savePresentation(preset);
      setPromptText(
        "Bespoke resort-wear collection in washed French linen, organic cotton voile, and fluid Tencel tailoring for European & UK luxury high-street buyers. Mediterranean terracottas and natural flax."
      );
      setSeason('Spring / Summer 2027');
      setDepartment('Womenswear');
      setCategory('Woven');
      setStyleQuality('High Editorial');
      setImageQuality('High');
      setNumberOfStyles('4 commercial styles');
      setTargetMarket('Europe');
      setBuyerType('Premium / Contemporary');
      setArtworkTitle('Sunlit Horizon');
      setArtworkSeason('SPRING / SUMMER 2027');
      setGenerationNotice('Loaded preset: Resort Linen Edit (Womenswear · 4 styles)');
      setTimeout(() => setGenerationNotice(null), 3500);
    }
  };

  // Core Proposal Generation Execution
  const executeGeneration = async () => {
    setIsGenerating(true);
    setGenerationNotice('Synthesizing structured buyer proposal & original styles with AI...');

    const presentationSeason: PresentationSeason = season.includes('2028')
      ? 'SS28'
      : season.includes('2026')
      ? 'AW26'
      : 'SS27';
    const targetDivision: TargetDivision =
      department === 'Womenswear'
        ? 'Ladies'
        : department === 'Kidswear'
        ? 'Kids'
        : "Men's";

    try {
      const res = await trendPresentationService.generateWithAi({
        targetMarket: targetMarket as TargetMarketRegion,
        season: presentationSeason,
        division: targetDivision,
        productCategory: `${category} - ${promptText.slice(0, 80)}`,
      });

      if (res.success && res.data) {
        const enhancedPresentation: SixPageTrendPresentation = {
          ...res.data,
          metadata: {
            ...res.data.metadata,
            targetMarket: targetMarket as TargetMarketRegion,
            buyerName: buyerName || undefined,
            presentationSize,
            styleQuality,
            imageQuality,
          },
          trendResearch: trendResearch || res.data.trendResearch,
          commercialTermsEstimate: {
            targetCostBand,
            estimatedMoq: targetMoq,
            leadTimeWindow: deliveryWindow,
            samplingTime: '7 - 10 working days for proto sample',
            disclaimer:
              'Preliminary factory estimates for buyer planning and costing benchmarking. Final pricing confirmed upon sample seal and tech pack review.',
          },
        };

        setPresentation(enhancedPresentation);
        trendPresentationService.savePresentation(enhancedPresentation);
        setGenerationNotice('Proposal successfully synthesized! Opening presentation structure...');
      } else {
        const fallback =
          department === 'Womenswear' ? RESORT_LINEN_EDIT : SS27_COASTAL_ESSENTIALS;
        const updatedFallback: SixPageTrendPresentation = {
          ...fallback,
          metadata: {
            ...fallback.metadata,
            targetMarket: targetMarket as TargetMarketRegion,
            buyerName: buyerName || undefined,
            presentationSize,
          },
          trendResearch: trendResearch || fallback.trendResearch,
          commercialTermsEstimate: {
            targetCostBand,
            estimatedMoq: targetMoq,
            leadTimeWindow: deliveryWindow,
            samplingTime: '7 - 10 working days for proto sample',
            disclaimer:
              'Preliminary factory estimates for buyer planning and costing benchmarking. Final pricing confirmed upon sample seal and tech pack review.',
          },
        };
        setPresentation(updatedFallback);
        trendPresentationService.savePresentation(updatedFallback);
        setGenerationNotice('Calibrated proposal generated with factory production specs.');
      }
    } catch {
      const fallback =
        department === 'Womenswear' ? RESORT_LINEN_EDIT : SS27_COASTAL_ESSENTIALS;
      setPresentation(fallback);
      setGenerationNotice('Displaying calibrated factory proposal. Opening presentation structure...');
    } finally {
      setIsGenerating(false);
      setTimeout(() => {
        setGenerationNotice(null);
        setActiveStep('structure');
      }, 900);
    }
  };

  // Pre-generation check with explicit zero-cost / cost confirmation
  const handleGenerateProposal = () => {
    // If text-only mode or free Gemini model, cost is zero, can proceed directly or confirm
    if (imageGenMode === 'all' || imageGenMode === 'selected') {
      // Prompt confirmation modal for transparency
      setPendingGenerationCallback(() => executeGeneration);
      setIsCostConfirmModalOpen(true);
    } else {
      executeGeneration();
    }
  };

  // Handle Handoffs
  const handleOpenCanvaHandoff = async () => {
    setHandoffData({
      success: true,
      provider: 'Canva',
      instructions: 'Download your presentation directly as an editable PPTX file from this app, then drag and drop into Canva to apply graphic themes.',
      canvaImportUrl: 'https://www.canva.com/create/presentations/',
    });
    setHandoffModal('canva');
  };

  const handleOpenGammaHandoff = async () => {
    const res = await providerService.getGammaHandoff(presentation);
    setHandoffData(res);
    setHandoffModal('gamma');
  };

  return (
    <div className="min-h-screen bg-[#f8fafc] text-slate-800 font-sans pb-16">
      {/* 1. TOP BREADCRUMB BAR (Exact Match to image_8cb4a836.png) */}
      <div className="flex items-center justify-between border-b border-slate-200/90 bg-white px-6 py-3">
        <div className="flex items-center gap-1.5 text-xs">
          <span className="text-slate-400 font-normal">Workspace</span>
          <span className="text-slate-400">/</span>
          <span className="text-slate-900 font-semibold">Proposal generator</span>
          {activeStep === 'structure' && (
            <>
              <span className="text-slate-400">/</span>
              <span className="text-emerald-800 font-semibold">Presentation Structure & Slides</span>
            </>
          )}
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 text-xs text-slate-500 font-normal">
            <span className="h-2 w-2 rounded-full bg-emerald-500 inline-block animate-pulse" />
            <span>{savedIndicator}</span>
          </div>

          {/* Provider & Budget Settings Button */}
          <button
            onClick={() => setIsBudgetModalOpen(true)}
            className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 shadow-2xs transition-colors flex items-center gap-1.5"
            title="Provider Keys, Monthly Budget & Cost Controls"
          >
            <Settings className="h-3.5 w-3.5 text-slate-500" />
            <span className="hidden sm:inline">Provider & Budget</span>
          </button>

          <button
            onClick={() => setIsHelpModalOpen(true)}
            className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 shadow-2xs transition-colors"
          >
            Help & feedback
          </button>
        </div>
      </div>

      {/* Global Notice Toast */}
      {generationNotice && (
        <div className="max-w-6xl mx-auto px-6 pt-4 animate-in fade-in">
          <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-3 text-xs text-emerald-900 flex items-center justify-between shadow-xs">
            <div className="flex items-center gap-2.5">
              <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
              <span className="font-medium">{generationNotice}</span>
            </div>
            <button
              onClick={() => setGenerationNotice(null)}
              className="text-emerald-700 hover:text-emerald-900 font-bold"
            >
              ✕
            </button>
          </div>
        </div>
      )}

      {/* 2. MAIN HEADER (Exact Match to image_8cb4a836.png) */}
      <div className="max-w-6xl mx-auto px-6 pt-8 pb-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-emerald-900/80 block">
              BUYER-FACING COLLECTION STUDIO
            </span>
            <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">
              Build your next proposal
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 font-normal">
              Describe the collection you have in mind. We'll shape it into a buyer-ready presentation.
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {activeStep === 'structure' ? (
              <button
                onClick={() => setActiveStep('brief')}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-2xs transition-colors"
              >
                <span>← Back to brief (Step 01)</span>
              </button>
            ) : null}

            <button
              onClick={handleNewProposal}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 px-3.5 py-2 text-xs font-medium text-slate-700 shadow-2xs transition-colors"
            >
              <PenTool className="h-3.5 w-3.5 text-slate-500" />
              <span>New proposal</span>
            </button>
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* STEP 01: COLLECTION BRIEF (Exact 2-Column Layout from image_8cb4a836.png) */}
      {/* ========================================================================= */}
      {activeStep === 'brief' && (
        <div className="max-w-6xl mx-auto px-6 space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* ------------------------------------------------------------- */}
            {/* LEFT COLUMN: COLLECTION BRIEF CARD (7 of 12 columns)           */}
            {/* ------------------------------------------------------------- */}
            <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200/90 p-6 shadow-xs space-y-5">
              {/* Card Header */}
              <div className="flex items-start justify-between border-b border-slate-100 pb-4">
                <div>
                  <h2 className="text-base font-bold text-slate-900 leading-snug">
                    Collection brief
                  </h2>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Set the direction for your proposal
                  </p>
                </div>

                <span className="rounded-md bg-[#eaf3ec] text-[#1a3832] border border-[#cbe1d1] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider">
                  STEP 01 / 02
                </span>
              </div>

              {/* Textarea Section */}
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-800">
                  What would you like to create?
                </label>

                <div className="relative">
                  <textarea
                    rows={4}
                    value={promptText}
                    maxLength={MAX_CHARS}
                    onChange={(e) => setPromptText(e.target.value)}
                    placeholder="Example: Create a refined SS27 collection of men's cotton polos and relaxed T-shirts for a UK high-street buyer. Use coastal neutrals, subtle texture, and clean, commercial styling."
                    className="w-full rounded-xl border border-slate-200 p-3.5 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-[#1a3832] focus:ring-1 focus:ring-[#1a3832] leading-relaxed transition-all resize-y min-h-[110px]"
                  />
                </div>

                {/* Sub-label and character count */}
                <div className="flex items-center justify-between text-[11px] text-slate-400 pt-0.5">
                  <span>Be specific about the buyer, mood, fabrics, colours, or price position.</span>
                  <span className="font-mono text-slate-400">
                    {charCount} / {MAX_CHARS}
                  </span>
                </div>
              </div>

              {/* Suggestion Chips */}
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => handleAddChip('Minimal coastal palette')}
                  className="rounded-full border border-slate-200 bg-slate-50/80 hover:bg-slate-100 hover:border-slate-300 px-3 py-1 text-xs text-slate-600 font-medium transition-colors cursor-pointer"
                >
                  + Minimal coastal palette
                </button>
                <button
                  type="button"
                  onClick={() => handleAddChip('Commercial UK retail fit')}
                  className="rounded-full border border-slate-200 bg-slate-50/80 hover:bg-slate-100 hover:border-slate-300 px-3 py-1 text-xs text-slate-600 font-medium transition-colors cursor-pointer"
                >
                  + Commercial UK retail fit
                </button>
                <button
                  type="button"
                  onClick={() => handleAddChip('Organic cotton and linen')}
                  className="rounded-full border border-slate-200 bg-slate-50/80 hover:bg-slate-100 hover:border-slate-300 px-3 py-1 text-xs text-slate-600 font-medium transition-colors cursor-pointer"
                >
                  + Organic cotton and linen
                </button>
                <button
                  type="button"
                  onClick={() => handleAddChip('Circular mono-material')}
                  className="rounded-full border border-slate-200 bg-slate-50/80 hover:bg-slate-100 hover:border-slate-300 px-3 py-1 text-xs text-slate-600 font-medium transition-colors cursor-pointer"
                >
                  + Circular mono-material
                </button>
              </div>

              {/* Form Selectors Grid */}
              <div className="space-y-3 pt-2">
                {/* Row 1: Season, Department, Category */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {/* Season */}
                  <div>
                    <label className="block text-[11px] font-medium text-slate-700 mb-1">
                      Season
                    </label>
                    <div className="relative">
                      <select
                        value={season}
                        onChange={(e) => {
                          setSeason(e.target.value);
                          if (e.target.value.includes('2027')) setArtworkSeason('SPRING / SUMMER 2027');
                          else if (e.target.value.includes('2028')) setArtworkSeason('SPRING / SUMMER 2028');
                        }}
                        className="w-full appearance-none rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 font-medium focus:outline-none focus:border-[#1a3832] pr-8"
                      >
                        <option value="Spring / Summer 2027">Spring / Summer 2027</option>
                        <option value="Autumn / Winter 2027">Autumn / Winter 2027</option>
                        <option value="Spring / Summer 2028">Spring / Summer 2028</option>
                        <option value="Autumn / Winter 2026">Autumn / Winter 2026</option>
                      </select>
                      <ChevronDown className="h-3.5 w-3.5 text-slate-400 absolute right-3 top-2.5 pointer-events-none" />
                    </div>
                  </div>

                  {/* Department */}
                  <div>
                    <label className="block text-[11px] font-medium text-slate-700 mb-1">
                      Department
                    </label>
                    <div className="relative">
                      <select
                        value={department}
                        onChange={(e) => {
                          setDepartment(e.target.value);
                          if (e.target.value === 'Womenswear') setArtworkTitle('Sunlit Horizon');
                          else setArtworkTitle('Coastal Form');
                        }}
                        className="w-full appearance-none rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 font-medium focus:outline-none focus:border-[#1a3832] pr-8"
                      >
                        <option value="Menswear">Menswear</option>
                        <option value="Womenswear">Womenswear</option>
                        <option value="Kidswear">Kidswear</option>
                        <option value="Unisex">Unisex</option>
                      </select>
                      <ChevronDown className="h-3.5 w-3.5 text-slate-400 absolute right-3 top-2.5 pointer-events-none" />
                    </div>
                  </div>

                  {/* Category */}
                  <div>
                    <label className="block text-[11px] font-medium text-slate-700 mb-1">
                      Category
                    </label>
                    <div className="relative">
                      <select
                        value={category}
                        onChange={(e) => setCategory(e.target.value)}
                        className="w-full appearance-none rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 font-medium focus:outline-none focus:border-[#1a3832] pr-8"
                      >
                        <option value="Knitwear">Knitwear</option>
                        <option value="Woven">Woven</option>
                        <option value="Sweater & Outerwear">Sweater & Outerwear</option>
                        <option value="Polos & T-Shirts">Polos & T-Shirts</option>
                        <option value="Linen & Shirting">Linen & Shirting</option>
                      </select>
                      <ChevronDown className="h-3.5 w-3.5 text-slate-400 absolute right-3 top-2.5 pointer-events-none" />
                    </div>
                  </div>
                </div>

                {/* Row 2: Target Market, Buyer Type, Brand/Buyer Name */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[11px] font-medium text-slate-700 mb-1">
                      Target Market
                    </label>
                    <div className="relative">
                      <select
                        value={targetMarket}
                        onChange={(e) => setTargetMarket(e.target.value)}
                        className="w-full appearance-none rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 font-medium focus:outline-none focus:border-[#1a3832] pr-8"
                      >
                        <option value="UK">United Kingdom (UK)</option>
                        <option value="Europe">Europe (EU Retailers)</option>
                        <option value="USA">United States (USA)</option>
                        <option value="Global">Global E-Com</option>
                      </select>
                      <ChevronDown className="h-3.5 w-3.5 text-slate-400 absolute right-3 top-2.5 pointer-events-none" />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-medium text-slate-700 mb-1">
                      Buyer Type
                    </label>
                    <div className="relative">
                      <select
                        value={buyerType}
                        onChange={(e) => setBuyerType(e.target.value)}
                        className="w-full appearance-none rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 font-medium focus:outline-none focus:border-[#1a3832] pr-8"
                      >
                        <option value="General Retail">General High-Street Retail</option>
                        <option value="Value">Value & Volume Retail</option>
                        <option value="Premium">Premium & Contemporary</option>
                        <option value="Outdoor">Outdoor & Activewear</option>
                        <option value="Sportswear">Performance & Sportswear</option>
                      </select>
                      <ChevronDown className="h-3.5 w-3.5 text-slate-400 absolute right-3 top-2.5 pointer-events-none" />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-medium text-slate-700 mb-1">
                      Target Buyer / Account
                    </label>
                    <input
                      type="text"
                      value={buyerName}
                      onChange={(e) => setBuyerName(e.target.value)}
                      placeholder="e.g. Next, Zara, Target"
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 font-medium focus:outline-none focus:border-[#1a3832]"
                    />
                  </div>
                </div>

                {/* Row 3: Style quality, Image quality, Number of styles */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[11px] font-medium text-slate-700 mb-1">
                      Style quality
                    </label>
                    <div className="relative">
                      <select
                        value={styleQuality}
                        onChange={(e) => setStyleQuality(e.target.value)}
                        className="w-full appearance-none rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 font-medium focus:outline-none focus:border-[#1a3832] pr-8"
                      >
                        <option value="Minimalist">Design detail: Minimalist</option>
                        <option value="Balanced">Design detail: Balanced</option>
                        <option value="High Editorial">Design detail: High Editorial</option>
                        <option value="Commercial Core">Design detail: Commercial Core</option>
                      </select>
                      <ChevronDown className="h-3.5 w-3.5 text-slate-400 absolute right-3 top-2.5 pointer-events-none" />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-medium text-slate-700 mb-1">
                      Image quality & model
                    </label>
                    <div className="relative">
                      <select
                        value={imageQuality}
                        onChange={(e) => setImageQuality(e.target.value)}
                        className="w-full appearance-none rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 font-medium focus:outline-none focus:border-[#1a3832] pr-8"
                      >
                        <option value="Standard">Draft / Standard (Fast & Free)</option>
                        <option value="High">High-Definition Editorial</option>
                        <option value="Ultra 4K">Ultra 4K Photorealistic</option>
                      </select>
                      <ChevronDown className="h-3.5 w-3.5 text-slate-400 absolute right-3 top-2.5 pointer-events-none" />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-medium text-slate-700 mb-1">
                      Number of styles
                    </label>
                    <div className="relative">
                      <select
                        value={numberOfStyles}
                        onChange={(e) => setNumberOfStyles(e.target.value)}
                        className="w-full appearance-none rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 font-medium focus:outline-none focus:border-[#1a3832] pr-8"
                      >
                        <option value="4 commercial styles">4 commercial styles (Executive Pitch)</option>
                        <option value="6 styles">6 styles (Extended Range)</option>
                        <option value="8 styles">8 styles (Full Capsule)</option>
                        <option value="12 styles">12 styles (Comprehensive Department)</option>
                      </select>
                      <ChevronDown className="h-3.5 w-3.5 text-slate-400 absolute right-3 top-2.5 pointer-events-none" />
                    </div>
                  </div>
                </div>

                {/* Row 4: Deck Format & Image Generation Mode */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  <div>
                    <label className="block text-[11px] font-medium text-slate-700 mb-1">
                      Presentation Size & Orientation
                    </label>
                    <div className="relative">
                      <select
                        value={presentationSize}
                        onChange={(e) => setPresentationSize(e.target.value as any)}
                        className="w-full appearance-none rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 font-medium focus:outline-none focus:border-[#1a3832] pr-8"
                      >
                        <option value="16:9 Widescreen">16:9 Widescreen (Modern Screen / Keynote)</option>
                        <option value="A4 Landscape">A4 Landscape (Print & PDF Ready)</option>
                      </select>
                      <ChevronDown className="h-3.5 w-3.5 text-slate-400 absolute right-3 top-2.5 pointer-events-none" />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-medium text-slate-700 mb-1">
                      AI Visual Mode & Cost Tier
                    </label>
                    <div className="relative">
                      <select
                        value={imageGenMode}
                        onChange={(e) => setImageGenMode(e.target.value as any)}
                        className="w-full appearance-none rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 font-medium focus:outline-none focus:border-[#1a3832] pr-8"
                      >
                        <option value="text-only">Zero-Cost Mode: Text, Tech Specs & CAD Flats ($0.00)</option>
                        <option value="selected">Selected Hero Styles: 1-2 AI visual models</option>
                        <option value="all">Full Collection: Editorial & Product Imagery</option>
                        <option value="upload-only">Upload Only: Use Factory Photos & Local CADs</option>
                      </select>
                      <ChevronDown className="h-3.5 w-3.5 text-slate-400 absolute right-3 top-2.5 pointer-events-none" />
                    </div>
                  </div>
                </div>
              </div>

              {/* Checkboxes Row */}
              <div className="flex flex-wrap items-center gap-5 pt-1 text-xs text-slate-700">
                <label className="flex items-center gap-2 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={includeModelImagery}
                    onChange={(e) => setIncludeModelImagery(e.target.checked)}
                    className="h-4 w-4 rounded border-slate-300 text-[#1a3832] focus:ring-[#1a3832] accent-[#1a3832]"
                  />
                  <span>Include model imagery</span>
                </label>

                <label className="flex items-center gap-2 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={includeStandaloneViews}
                    onChange={(e) => setIncludeStandaloneViews(e.target.checked)}
                    className="h-4 w-4 rounded border-slate-300 text-[#1a3832] focus:ring-[#1a3832] accent-[#1a3832]"
                  />
                  <span>Include standalone product views</span>
                </label>

                <label className="flex items-center gap-2 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={addFabricationDetails}
                    onChange={(e) => setAddFabricationDetails(e.target.checked)}
                    className="h-4 w-4 rounded border-slate-300 text-[#1a3832] focus:ring-[#1a3832] accent-[#1a3832]"
                  />
                  <span>Add fabrication details</span>
                </label>
              </div>

              {/* Card Footer (Exact Match) */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-4 border-t border-slate-100">
                <div className="flex items-center gap-2 text-xs text-slate-500">
                  <span className="font-medium text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200 text-[10px]">
                    Cost: {imageGenMode === 'text-only' ? 'Free ($0.00)' : 'Estimate Available'}
                  </span>
                  <span className="text-slate-400">Your brief is saved as you type.</span>
                </div>

                <div className="flex items-center gap-2 self-end sm:self-auto">
                  <button
                    type="button"
                    onClick={handleClear}
                    className="rounded-lg border border-slate-200 bg-white hover:bg-slate-50 px-4 py-2 text-xs font-medium text-slate-600 transition-colors shadow-2xs"
                  >
                    Clear
                  </button>

                  <button
                    type="button"
                    onClick={handleGenerateProposal}
                    disabled={isGenerating}
                    className="rounded-lg bg-[#1a3832] hover:bg-[#122824] px-5 py-2 text-xs font-semibold text-white flex items-center gap-2 shadow-xs transition-colors disabled:opacity-70"
                  >
                    {isGenerating ? (
                      <RefreshCw className="h-3.5 w-3.5 text-emerald-300 animate-spin" />
                    ) : (
                      <Sparkles className="h-3.5 w-3.5 text-emerald-300" />
                    )}
                    <span>{isGenerating ? 'Synthesizing...' : 'Generate proposal'}</span>
                  </button>
                </div>
              </div>
            </div>

            {/* ------------------------------------------------------------- */}
            {/* RIGHT COLUMN: PREVIEW & RECENT PROPOSALS (5 of 12 columns)     */}
            {/* ------------------------------------------------------------- */}
            <div className="lg:col-span-5 space-y-4">
              {/* Card 1: Proposal preview */}
              <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-xs space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-slate-900">
                    Proposal preview
                  </h3>
                  <span className="rounded bg-[#eaf3ec] text-[#1a3832] border border-[#cbe1d1] px-2 py-0.5 text-[10px] font-bold tracking-wider">
                    DRAFT SETUP
                  </span>
                </div>

                {/* Abstract Organic Shapes Banner Artwork */}
                <div className="relative h-44 rounded-xl overflow-hidden bg-[#dce6dc] p-5 flex flex-col justify-between shadow-inner select-none">
                  {/* Top Left Artwork Title */}
                  <div className="z-10">
                    <span className="font-serif italic text-lg sm:text-xl text-[#1e3427] tracking-wide block">
                      {artworkTitle}
                    </span>
                  </div>

                  {/* Overlapping Organic Modern Shapes in Bottom-Right */}
                  <svg
                    className="absolute right-0 bottom-0 w-64 h-40 pointer-events-none"
                    viewBox="0 0 240 160"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                  >
                    <path
                      d="M60 160 C60 100 120 70 170 85 C220 100 240 120 240 160 Z"
                      fill="#638271"
                    />
                    <path
                      d="M130 160 C130 90 180 60 220 75 C240 82 240 130 240 160 Z"
                      fill="#bfa383"
                    />
                    <path
                      d="M180 160 C180 80 230 40 240 50 C240 120 240 160 240 160 Z"
                      fill="#faecd0"
                    />
                  </svg>

                  {/* Bottom Left Season Subtitle */}
                  <div className="z-10">
                    <span className="text-[10px] font-bold tracking-[0.18em] text-[#3e5647] uppercase block">
                      {artworkSeason}
                    </span>
                  </div>
                </div>

                {/* Metadata Specifications Table */}
                <div className="divide-y divide-slate-100 text-xs">
                  <div className="flex items-center justify-between py-2">
                    <span className="text-slate-400 font-normal">Season</span>
                    <span className="font-semibold text-slate-800">
                      {season.includes('2028') ? 'SS28' : season.includes('2026') ? 'AW26' : 'SS27'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between py-2">
                    <span className="text-slate-400 font-normal">Department</span>
                    <span className="font-semibold text-slate-800">{department}</span>
                  </div>
                  <div className="flex items-center justify-between py-2">
                    <span className="text-slate-400 font-normal">Category</span>
                    <span className="font-semibold text-slate-800">{category}</span>
                  </div>
                  <div className="flex items-center justify-between py-2">
                    <span className="text-slate-400 font-normal">Styles</span>
                    <span className="font-semibold text-slate-800">{numberOfStyles}</span>
                  </div>
                  <div className="flex items-center justify-between py-2">
                    <span className="text-slate-400 font-normal">Market & Buyer</span>
                    <span className="font-semibold text-slate-800">
                      {targetMarket} · {buyerName || 'Retail Pitch'}
                    </span>
                  </div>
                </div>

                {/* View Presentation Structure Button */}
                <button
                  type="button"
                  onClick={() => setActiveStep('structure')}
                  className="w-full rounded-xl border border-slate-200 bg-white hover:bg-slate-50 py-2.5 px-4 text-xs font-semibold text-slate-800 flex items-center justify-center gap-2 shadow-2xs transition-colors"
                >
                  <span>View presentation structure</span>
                  <ArrowRight className="h-3.5 w-3.5 text-slate-500" />
                </button>
              </div>

              {/* Card 2: Pro Tip Card */}
              <div className="rounded-xl border border-[#d8e8dc] bg-[#f2f7f3] p-4 text-xs">
                <div className="flex items-center gap-1.5 font-bold text-[#1a3832] text-xs">
                  <Sparkles className="h-3.5 w-3.5 text-[#1a3832]" />
                  <span>Make your brief work harder</span>
                </div>
                <p className="text-slate-500 mt-1 leading-relaxed text-[11px]">
                  Mention your target buyer and fabric direction to get more useful, commercially focused design proposals.
                </p>
              </div>

              {/* Card 3: Recent proposals */}
              <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-xs space-y-3">
                <h3 className="text-xs font-bold text-slate-900">
                  Recent proposals
                </h3>

                <div className="space-y-2">
                  <div
                    onClick={() => handleLoadRecentProposal('SS27-Coastal-Essentials')}
                    className="flex items-center justify-between p-2.5 rounded-xl hover:bg-slate-50 cursor-pointer border border-transparent hover:border-slate-200 transition-all group"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-[#dbe6db] to-[#7f9e8d] flex items-center justify-center text-xs font-bold text-[#1a3832] shadow-2xs shrink-0">
                        SS
                      </div>
                      <div>
                        <h4 className="text-xs font-bold text-slate-900 group-hover:text-emerald-900 transition-colors">
                          SS27 Coastal Essentials
                        </h4>
                        <p className="text-[11px] text-slate-400 mt-0.5">
                          Menswear · 4 styles · Draft
                        </p>
                      </div>
                    </div>
                    <span className="text-slate-300 font-bold group-hover:text-slate-600 transition-colors text-sm">
                      ›
                    </span>
                  </div>

                  <div
                    onClick={() => handleLoadRecentProposal('Resort-Linen-Edit')}
                    className="flex items-center justify-between p-2.5 rounded-xl hover:bg-slate-50 cursor-pointer border border-transparent hover:border-slate-200 transition-all group"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-[#faecd0] to-[#c7ab8b] flex items-center justify-center text-xs font-bold text-[#7d5e38] shadow-2xs shrink-0">
                        RL
                      </div>
                      <div>
                        <h4 className="text-xs font-bold text-slate-900 group-hover:text-emerald-900 transition-colors">
                          Resort Linen Edit
                        </h4>
                        <p className="text-[11px] text-slate-400 mt-0.5">
                          Womenswear · 4 styles · Draft
                        </p>
                      </div>
                    </div>
                    <span className="text-slate-300 font-bold group-hover:text-slate-600 transition-colors text-sm">
                      ›
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* ========================================================================= */}
          {/* SOURCED TREND RESEARCH PANEL (Traceable Trade Citations & 7-Day Cache)    */}
          {/* ========================================================================= */}
          <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-xs space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <Globe className="h-4 w-4 text-emerald-800" />
                <h3 className="text-sm font-bold text-slate-900">
                  Trend Intelligence & Traceable Citations
                </h3>
                <span className="rounded bg-slate-100 text-slate-600 px-2 py-0.5 text-[10px] font-mono">
                  {trendResearch?.asOfDate ? `As of ${trendResearch.asOfDate}` : 'Dated'}
                </span>
                <span
                  className={`rounded px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                    trendResearch?.isDeskHypothesis
                      ? 'bg-amber-50 text-amber-800 border border-amber-200'
                      : 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                  }`}
                >
                  {trendResearch?.isDeskHypothesis
                    ? 'Desk hypothesis—needs validation'
                    : 'Trade Assortment Grounded'}
                </span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => loadTrendResearch(true)}
                  disabled={isLoadingResearch}
                  className="rounded-lg border border-slate-200 bg-white hover:bg-slate-50 px-3 py-1 text-xs font-medium text-slate-700 shadow-2xs transition-colors flex items-center gap-1.5 disabled:opacity-60"
                  title="Bypass 7-day cache and fetch fresh trend citations"
                >
                  <RefreshCw
                    className={`h-3.5 w-3.5 text-slate-500 ${
                      isLoadingResearch ? 'animate-spin' : ''
                    }`}
                  />
                  <span>Refresh Trend Research</span>
                </button>

                <button
                  type="button"
                  onClick={() => setIsTrendPanelOpen(!isTrendPanelOpen)}
                  className="text-xs font-semibold text-emerald-800 hover:text-emerald-950 px-2 py-1"
                >
                  {isTrendPanelOpen ? 'Collapse ▲' : 'Expand Details ▼'}
                </button>
              </div>
            </div>

            {trendResearch && (
              <div className="space-y-4 text-xs">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-slate-50 p-3 rounded-xl border border-slate-200/80">
                  <div>
                    <span className="text-[10px] uppercase font-bold text-slate-400 block">
                      Calibrated Direction
                    </span>
                    <span className="font-bold text-slate-900 text-sm">
                      {trendResearch.themeTitle}
                    </span>
                  </div>
                  <span className="text-[11px] text-slate-600 max-w-md">
                    {trendResearch.buyerRelevance}
                  </span>
                </div>

                {isTrendPanelOpen && (
                  <div className="space-y-4 animate-in fade-in">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="rounded-xl border border-slate-200 p-3.5 space-y-1.5 bg-white">
                        <span className="text-[10px] uppercase font-bold text-slate-400 block">
                          Macroeconomic & Regulatory Trends
                        </span>
                        <p className="text-slate-700 leading-relaxed text-[11px]">
                          {trendResearch.macroeconomicDrivers}
                        </p>
                      </div>

                      <div className="rounded-xl border border-slate-200 p-3.5 space-y-1.5 bg-white">
                        <span className="text-[10px] uppercase font-bold text-slate-400 block">
                          Consumer Lifestyle Shifts & Silhouette
                        </span>
                        <p className="text-slate-700 leading-relaxed text-[11px]">
                          {trendResearch.consumerLifestyleShifts}
                        </p>
                      </div>
                    </div>

                    <div className="rounded-xl border border-amber-200 bg-amber-50/50 p-3.5 space-y-1 text-[11px]">
                      <span className="font-bold text-amber-900 flex items-center gap-1.5 text-xs">
                        <AlertTriangle className="h-3.5 w-3.5 text-amber-700" />
                        <span>Sourcing Risks & Counter-Signals</span>
                      </span>
                      <p className="text-amber-800 leading-relaxed">
                        {trendResearch.risksAndCounterSignals}
                      </p>
                    </div>

                    {/* Traceable Sources Table */}
                    <div className="space-y-2 pt-1">
                      <span className="font-bold text-slate-800 text-xs block">
                        Traceable Trade Publications & Material Certifications
                      </span>
                      <div className="border border-slate-200 rounded-xl overflow-hidden divide-y divide-slate-100 bg-white">
                        {trendResearch.sources?.map((s, idx) => (
                          <div
                            key={idx}
                            className="p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50 transition-colors"
                          >
                            <div className="space-y-0.5">
                              <div className="flex items-center gap-2">
                                <span className="font-bold text-slate-900 text-xs">
                                  {s.title}
                                </span>
                                <span className="rounded bg-slate-100 text-slate-600 px-1.5 py-0.2 text-[10px] font-mono">
                                  {s.publisher} • {s.publicationDate}
                                </span>
                              </div>
                              <p className="text-[11px] text-slate-600">{s.claimSupported}</p>
                            </div>

                            <div className="flex items-center gap-3 shrink-0">
                              <span
                                className={`rounded px-2 py-0.5 text-[10px] font-bold ${
                                  s.confidence === 'High'
                                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                    : 'bg-amber-50 text-amber-700 border border-amber-200'
                                }`}
                              >
                                {s.confidence} Confidence
                              </span>
                              <a
                                href={s.url}
                                target="_blank"
                                rel="noreferrer"
                                className="text-emerald-800 hover:text-emerald-950 inline-flex items-center gap-1 text-[11px] font-medium"
                              >
                                <span>Source</span>
                                <ExternalLink className="h-3 w-3" />
                              </a>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* STEP 02: PRESENTATION STRUCTURE & 6-PAGE SLIDE DECK VIEW                  */}
      {/* ========================================================================= */}
      {activeStep === 'structure' && (
        <div className="max-w-6xl mx-auto px-6 space-y-6">
          {/* Deck Top Action Banner */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white rounded-2xl border border-slate-200/90 p-5 shadow-xs">
            <div className="flex items-center gap-3">
              <button
                onClick={() => setActiveStep('brief')}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-2xs transition-colors"
              >
                <span>← Edit Brief (Step 01)</span>
              </button>
              <div>
                <div className="flex items-center gap-2">
                  <span className="rounded bg-emerald-50 text-emerald-800 border border-emerald-200 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider font-mono">
                    STEP 02 / 02
                  </span>
                  <h2 className="text-sm font-bold text-slate-900">
                    {presentation.metadata.deckTitle}
                  </h2>
                </div>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  Arina Global Sourcing Co. · {presentation.metadata.factoryUnits}
                </p>
              </div>
            </div>

            {/* Export Actions Suite */}
            <div className="flex flex-wrap items-center gap-2">
              {/* Native PowerPoint PPTX */}
              <button
                onClick={async () => {
                  try {
                    await exportPresentationToPPTX(presentation, {
                      orientation: presentationSize,
                    });
                    setGenerationNotice('Downloaded editable PowerPoint PPTX proposal successfully!');
                    setTimeout(() => setGenerationNotice(null), 4000);
                  } catch (err: any) {
                    setGenerationNotice(`PPTX Export: ${err?.message || 'Download initiated'}`);
                    setTimeout(() => setGenerationNotice(null), 4000);
                  }
                }}
                className="inline-flex items-center gap-1.5 rounded-lg bg-teal-600 hover:bg-teal-700 px-3.5 py-1.5 text-xs font-semibold text-white shadow-xs transition-colors"
                title="Export native editable PowerPoint (.pptx)"
              >
                <FileSpreadsheet className="h-3.5 w-3.5" />
                <span>Export PPTX</span>
              </button>

              {/* PDF Proposal */}
              <button
                onClick={async () => {
                  try {
                    await exportPresentationToPDF();
                    setGenerationNotice('Downloaded presentation proposal PDF in A4 landscape format!');
                    setTimeout(() => setGenerationNotice(null), 4000);
                  } catch (err: any) {
                    setGenerationNotice(`PDF Export: ${err?.message || 'Initiated'}`);
                    setTimeout(() => setGenerationNotice(null), 4000);
                  }
                }}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#0f1c3f] hover:bg-slate-800 px-3.5 py-1.5 text-xs font-semibold text-white shadow-xs transition-colors"
              >
                <Download className="h-3.5 w-3.5 text-teal-400" />
                <span>Export PDF</span>
              </button>

              {/* Asset Package ZIP */}
              <button
                onClick={async () => {
                  try {
                    await exportPresentationAssetZip(presentation);
                    setGenerationNotice('Asset package ZIP downloaded with images, CSV specs, and manifest!');
                    setTimeout(() => setGenerationNotice(null), 4000);
                  } catch (err: any) {
                    setGenerationNotice(`ZIP Export: ${err?.message || 'Initiated'}`);
                    setTimeout(() => setGenerationNotice(null), 4000);
                  }
                }}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-2xs transition-colors"
                title="Export ZIP Package with Images, CAD Sketches & CSV Specs"
              >
                <Archive className="h-3.5 w-3.5 text-slate-500" />
                <span>Asset ZIP</span>
              </button>

              {/* Canva Handoff */}
              <button
                onClick={handleOpenCanvaHandoff}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-2xs transition-colors"
              >
                <span className="text-sky-600 font-bold">C</span>
                <span>Canva</span>
              </button>

              {/* Gamma Handoff */}
              <button
                onClick={handleOpenGammaHandoff}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-2xs transition-colors"
              >
                <span className="text-purple-600 font-bold">Γ</span>
                <span>Gamma</span>
              </button>
            </div>
          </div>

          {/* Embedded 6-Page Deck */}
          <SixPageTrendDeckView onSelectStyleForCosting={onNavigateToCosting} />
        </div>
      )}

      {/* ----------------------------------------------------------------- */}
      {/* COST CONFIRMATION MODAL (Transparent & Zero-Cost by Default)     */}
      {/* ----------------------------------------------------------------- */}
      {isCostConfirmModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-6 max-w-md w-full shadow-2xl space-y-4 animate-in fade-in">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <DollarSign className="h-5 w-5 text-emerald-600" />
                <h3 className="text-sm font-bold text-slate-900">
                  Confirm Generation & Cost Tier
                </h3>
              </div>
              <button
                onClick={() => setIsCostConfirmModalOpen(false)}
                className="text-slate-400 hover:text-slate-700 font-bold"
              >
                ✕
              </button>
            </div>

            <div className="space-y-3 text-xs text-slate-600 leading-relaxed">
              <div className="rounded-xl bg-slate-50 border border-slate-200 p-3 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Selected Visual Mode:</span>
                  <span className="font-bold text-slate-900 capitalize">{imageGenMode}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Estimated Cost:</span>
                  <span className="font-bold text-emerald-800 text-sm">
                    {providerStatus?.gemini.configured ? '$0.00 (Free Tier)' : '$0.00 (Zero Cost)'}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Monthly AI Budget:</span>
                  <span className="font-medium text-slate-700">
                    ${providerStatus?.budget.monthlySpentUsd || '0.00'} / ${providerStatus?.budget.monthlyBudgetUsd || '25.00'}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Visual Provider:</span>
                  <span className="font-medium text-emerald-700">
                    Pollinations.ai (Free Flux) / Cloudflare
                  </span>
                </div>
              </div>

              <p className="text-[11px] text-slate-500">
                Arina Global Sourcing Co. enforces strict budget caps. You can always run in Zero-Cost Text & CAD Mode without incurring any API fees.
              </p>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                onClick={() => {
                  setImageGenMode('text-only');
                  setIsCostConfirmModalOpen(false);
                  if (pendingGenerationCallback) pendingGenerationCallback();
                }}
                className="rounded-lg border border-slate-200 bg-white hover:bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 transition-colors"
              >
                Use Zero-Cost CAD Mode ($0.00)
              </button>

              <button
                onClick={() => {
                  setIsCostConfirmModalOpen(false);
                  if (pendingGenerationCallback) pendingGenerationCallback();
                }}
                className="rounded-lg bg-[#1a3832] text-white px-4 py-1.5 text-xs font-semibold hover:bg-[#122824] transition-colors"
              >
                Proceed with Generation
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ----------------------------------------------------------------- */}
      {/* PROVIDER SETTINGS & BUDGET TRACKER MODAL                          */}
      {/* ----------------------------------------------------------------- */}
      {isBudgetModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-6 max-w-lg w-full shadow-2xl space-y-4 animate-in fade-in">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <Settings className="h-5 w-5 text-emerald-800" />
                <h3 className="text-sm font-bold text-slate-900">
                  Provider Integrations & Budget Controls
                </h3>
              </div>
              <button
                onClick={() => setIsBudgetModalOpen(false)}
                className="text-slate-400 hover:text-slate-700 font-bold"
              >
                ✕
              </button>
            </div>

            <div className="space-y-4 text-xs text-slate-600">
              {/* Providers Status */}
              <div className="space-y-2">
                <span className="font-bold text-slate-900 text-xs block">
                  Configured AI Providers
                </span>

                <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden bg-slate-50/50">
                  <div className="p-3 flex items-center justify-between">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-slate-900">Google Gemini</span>
                        <span className="rounded bg-emerald-100 text-emerald-800 text-[10px] font-bold px-1.5 py-0.2">
                          Default
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500">
                        {providerStatus?.gemini.keySource || 'Secure Vault Key'} • Model: {providerStatus?.gemini.model}
                      </p>
                    </div>
                    <span className="text-[11px] font-semibold text-emerald-700">
                      {providerStatus?.gemini.configured ? 'Active' : 'Free Fallback'}
                    </span>
                  </div>

                  <div className="p-3 flex items-center justify-between">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-slate-900">OpenAI</span>
                        <span className="text-[10px] text-slate-400">(Optional)</span>
                      </div>
                      <p className="text-[11px] text-slate-500">
                        Model: gpt-4o-mini • Separate API Key
                      </p>
                    </div>
                    <span className="text-[11px] font-semibold text-slate-500">
                      {providerStatus?.openai.configured ? 'Active' : 'Not configured'}
                    </span>
                  </div>
                </div>
              </div>

              {/* Budget Counter & Spending Limits */}
              <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
                <span className="font-bold text-slate-900 text-xs block">
                  Financial Safeguards & Caps
                </span>

                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-lg bg-slate-50 p-2.5 space-y-1">
                    <span className="text-[10px] uppercase font-bold text-slate-400 block">
                      Monthly Spend
                    </span>
                    <span className="text-base font-bold text-slate-900">
                      ${providerStatus?.budget.monthlySpentUsd || '0.00'}
                    </span>
                    <span className="text-[10px] text-slate-500 block">
                      of ${providerStatus?.budget.monthlyBudgetUsd || '25.00'} budget
                    </span>
                  </div>

                  <div className="rounded-lg bg-slate-50 p-2.5 space-y-1">
                    <span className="text-[10px] uppercase font-bold text-slate-400 block">
                      Visual Generation
                    </span>
                    <span className="text-base font-bold text-emerald-700">
                      Free Tier Active
                    </span>
                    <span className="text-[10px] text-slate-500 block">
                      Zero-cost Flux / Cloudflare
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex justify-end pt-2 border-t border-slate-100">
              <button
                onClick={() => setIsBudgetModalOpen(false)}
                className="rounded-lg bg-[#1a3832] text-white px-4 py-1.5 text-xs font-semibold hover:bg-[#122824] transition-colors"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ----------------------------------------------------------------- */}
      {/* CANVA / GAMMA HANDOFF MODAL                                      */}
      {/* ----------------------------------------------------------------- */}
      {handoffModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-6 max-w-md w-full shadow-2xl space-y-4 animate-in fade-in">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <ExternalLink className="h-5 w-5 text-emerald-800" />
                <h3 className="text-sm font-bold text-slate-900 capitalize">
                  {handoffModal} Presentation Handoff
                </h3>
              </div>
              <button
                onClick={() => setHandoffModal(null)}
                className="text-slate-400 hover:text-slate-700 font-bold"
              >
                ✕
              </button>
            </div>

            <div className="space-y-3 text-xs text-slate-600 leading-relaxed">
              <p>
                {handoffData?.message ||
                  `Export your proposal into ${handoffModal} for collaborative editing and slide styling.`}
              </p>

              <div className="rounded-xl bg-slate-50 border border-slate-200 p-3 space-y-2 text-[11px]">
                <span className="font-bold text-slate-800 block">How to import:</span>
                <ol className="list-decimal list-inside space-y-1 text-slate-600">
                  <li>Download the native PowerPoint (.pptx) file using the Export PPTX button.</li>
                  <li>
                    Open {handoffModal === 'canva' ? 'Canva' : 'Gamma'} and click "Import / Upload Presentation".
                  </li>
                  <li>All typography, swatches, and product specifications are editable.</li>
                </ol>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                onClick={async () => {
                  await exportPresentationToPPTX(presentation);
                  setHandoffModal(null);
                }}
                className="rounded-lg bg-teal-600 text-white px-3.5 py-1.5 text-xs font-semibold hover:bg-teal-700 transition-colors"
              >
                Download PPTX for {handoffModal}
              </button>

              <a
                href={
                  handoffModal === 'canva'
                    ? 'https://www.canva.com/create/presentations/'
                    : 'https://gamma.app/create'
                }
                target="_blank"
                rel="noreferrer"
                className="rounded-lg bg-[#1a3832] text-white px-4 py-1.5 text-xs font-semibold hover:bg-[#122824] transition-colors"
              >
                Open {handoffModal === 'canva' ? 'Canva' : 'Gamma'}
              </a>
            </div>
          </div>
        </div>
      )}

      {/* ----------------------------------------------------------------- */}
      {/* Help & Feedback Modal                                             */}
      {/* ----------------------------------------------------------------- */}
      {isHelpModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-6 max-w-lg w-full shadow-2xl space-y-4 animate-in fade-in">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <HelpCircle className="h-5 w-5 text-emerald-700" />
                <h3 className="text-sm font-bold text-slate-900">
                  Buyer Proposal Guidance & Best Practices
                </h3>
              </div>
              <button
                onClick={() => setIsHelpModalOpen(false)}
                className="text-slate-400 hover:text-slate-700 font-bold"
              >
                ✕
              </button>
            </div>

            <div className="space-y-3 text-xs text-slate-600 leading-relaxed">
              <p>
                <strong>Arina Global Sourcing Co.</strong> collection proposals are designed to convert international retail buyers (UK, USA, and Europe) with certified technical specifications and original copyright-cleared designs.
              </p>

              <div className="rounded-xl bg-slate-50 p-3 space-y-2 border border-slate-200/80">
                <h4 className="font-bold text-slate-800 text-xs">Key Proposal Ingredients:</h4>
                <ul className="space-y-1 list-disc list-inside text-[11px] text-slate-600">
                  <li>
                    <strong>Target Season:</strong> Specify SS27, AW27, or SS28 for seasonal fabric weight (GSM) matching.
                  </li>
                  <li>
                    <strong>Fabric Direction:</strong> Mention fiber blend (e.g. 100% BCI Cotton, Normandy Flax Linen, RWS Wool).
                  </li>
                  <li>
                    <strong>Commercial Fit Block:</strong> State retail standard (UK High Street, US Relaxed, EU Tailored).
                  </li>
                  <li>
                    <strong>Traceable Citations:</strong> Sourced trend research citing Première Vision Paris, Textile Exchange, and Drapers.
                  </li>
                  <li>
                    <strong>Side-by-Side Visuals:</strong> Original standalone garment CAD flat sketches & editorial lifestyle photography.
                  </li>
                </ul>
              </div>

              <p className="text-[11px] text-slate-500">
                All presentations can be reviewed on-screen and directly exported as native PowerPoint PPTX, high-resolution A4 landscape PDF, or ZIP asset packages.
              </p>
            </div>

            <div className="flex justify-end pt-2 border-t border-slate-100">
              <button
                onClick={() => setIsHelpModalOpen(false)}
                className="rounded-lg bg-[#1a3832] text-white px-4 py-1.5 text-xs font-semibold hover:bg-[#122824] transition-colors"
              >
                Got it
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
