import React, { useState, useEffect, useMemo, useRef } from 'react';
import { getSessionSecret } from '../../services/sessionSecrets';
import { providerService } from '../../services/providerService';
import { geminiService } from '../../services/geminiService';
import { ProviderStatusReport } from '../../types';
import {
  Download,
  Presentation,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  Maximize2,
  Minimize2,
  FileText,
  Printer,
  Grid,
  Layers,
  Loader2,
  ExternalLink,
  Compass,
  Palette,
  Truck,
  Shirt,
  ShoppingBag,
  FolderOpen,
  BookmarkCheck,
  Plus,
  Power,
  RefreshCw,
  Pencil,
  SlidersHorizontal,
  MessageSquare,
  Trash2,
  Save,
} from 'lucide-react';
import { Slide1TrendConceptCard } from './presentationSlides/Slide1TrendConceptCard';
import { Slide2ColorPaletteCard } from './presentationSlides/Slide2ColorPaletteCard';
import { SlideFinalMoqLeadTimeCard } from './presentationSlides/SlideFinalMoqLeadTimeCard';
import { BuyerProductSlide } from './BuyerProductSlide';
import { BuyerProductSlideData } from '../../data/productSlidesData';
import {
  buyerTrendPresentationService,
  BuyerPresentationDeck,
  ProposedCommercialStyle,
} from '../../services/buyerTrendPresentationService';
import {
  editorialDeckService,
  ExtendedBuyerPresentationDeck,
  buildEditorialSlideList,
  deleteEditorialSlide,
  createEmptyPresentation,
} from '../../services/editorialDeckService';
import { EditorialSlideRenderer } from './presentationSlides/EditorialDeckSlides';
import { exportFullBuyerDeckToPPTX } from '../../services/pptxExportService';
import { exportPresentationToPDF } from '../../services/pdfExportService';
import { presentationLibraryService } from '../../services/presentationLibraryService';
import { PresentationLibrary } from './PresentationLibrary';
import { ChatGptConnectionModal } from '../common/ChatGptConnectionModal';

interface BuyerPresentationGeneratorProps {
  draftOwner?: string;
  onNavigateToCosting?: () => void;
  onNavigateToLibrary?: () => void;
  onOpenApiVault?: () => void;
}

const POPULAR_BUYERS = [
  'Zara',
  'M&S (Marks & Spencer)',
  'Next UK',
  'Mango',
  'H&M',
  'COS',
  'Reiss',
  'Target USA',
  'Primark',
];

function extractPromptHints(
  rawPrompt: string,
  fallback: {
    buyerName: string;
    season: string;
    targetMarket: string;
    department: string;
    productCategory: string;
  }
) {
  const text = (rawPrompt || '').trim();
  if (!text) return fallback;

  const knownBuyers = [
    'Marks & Spencer',
    'M&S',
    'Next UK',
    'Next',
    'Zara',
    'Mango',
    'H&M',
    'COS',
    'Reiss',
    'Target USA',
    'Target',
    'Primark',
    'Nordstrom',
    'Massimo Dutti',
    'Uniqlo',
    'River Island',
    'Tesco',
    'Sainsbury',
  ];
  const matchedBuyer = knownBuyers.find((b) => new RegExp(`\\b${b.replace('&', '\\&')}\\b`, 'i').test(text));
  const forMatch = text.match(/\bfor\s+([A-Z][A-Za-z0-9&'\- ]{1,28}?)(?=\s+(?:focus|with|in|ss\d|aw\d|mens|ladies|women|uk|eu|usa|collection|deck|presentation)|\s*[,.]|$)/);

  const seasonMatch = text.match(/\b(SS2[7-9]|AW2[7-9])\b/i);
  const hasUk = /\bUK\b/i.test(text);
  const hasEu = /\bEU\b|europe/i.test(text);
  const hasUsa = /\bUSA?\b|america/i.test(text);
  const inferredMarket = hasUk && hasEu
    ? 'UK & EU'
    : hasUsa
      ? 'USA'
      : hasUk
        ? 'UK'
        : hasEu
          ? 'EU'
          : fallback.targetMarket;

  const hasMen = /\bmenswear|\bmen'?s\b/i.test(text);
  const hasWomen = /\bladieswear|\bwomenswear|\bwomen'?s\b/i.test(text);
  const inferredDept = hasMen && hasWomen
    ? 'Menswear + Ladieswear'
    : hasWomen
      ? 'Ladieswear'
      : hasMen
        ? 'Menswear'
        : /gym|active/i.test(text)
          ? 'Activewear / Gymwear'
          : fallback.department;

  const inferredCategory = /gym|activewear|legging/i.test(text)
    ? 'Gymwear & Activewear'
    : /knit|sweater|cardigan|pullover/i.test(text)
      ? 'Knitwear & Sweaters'
      : /outerwear|jacket|coat|parka/i.test(text)
        ? 'Outerwear & Jackets'
        : /shirt|blouse/i.test(text)
          ? 'Woven Shirts & Blouses'
          : /t-shirt|tee|jersey/i.test(text)
            ? 'T-Shirts & Jersey Tops'
            : fallback.productCategory;

  return {
    buyerName: matchedBuyer || (forMatch ? forMatch[1].trim() : fallback.buyerName),
    season: seasonMatch ? seasonMatch[1].toUpperCase() : fallback.season,
    targetMarket: inferredMarket,
    department: inferredDept,
    productCategory: inferredCategory,
  };
}

type PresentationDraft = { version: 1; deck: ExtendedBuyerPresentationDeck; prompt: string; savedAt: string };

export const BuyerPresentationGenerator: React.FC<BuyerPresentationGeneratorProps> = ({
  draftOwner,
  onNavigateToCosting,
  onOpenApiVault,
}) => {
  // -------------------------------------------------------------
  // 1. SIMPLE PROMPT & OPTIONAL OVERRIDES STATE
  // -------------------------------------------------------------
  const [buyerName, setBuyerName] = useState<string>('Zara');
  const [season, setSeason] = useState<string>('SS28');
  const [targetMarket, setTargetMarket] = useState<string>('UK & EU');
  const [productCategory, setProductCategory] = useState<string>('Full Collection (Menswear + Ladieswear)');
  const [priceTier, setPriceTier] = useState<'Value / Commercial' | 'Mid-Market / Elevated' | 'Premium / Designer-Inspired'>(
    'Mid-Market / Elevated'
  );
  const [prompt, setPrompt] = useState<string>('');
  const [department, setDepartment] = useState<string>('Menswear + Ladieswear');
  const [targetRetailPrice, setTargetRetailPrice] = useState<string>('');
  const [targetFOBPrice, setTargetFOBPrice] = useState<string>('');
  const [customerRequirements, setCustomerRequirements] = useState<string>('');
  const [preferredMaterials, setPreferredMaterials] = useState<string>('');
  const [preferredColors, setPreferredColors] = useState<string>('');
  const [fitPreference, setFitPreference] = useState<string>('');
  const [provider, setProvider] = useState<'gemini' | 'openai'>(() =>
    getSessionSecret('secure_openai_api_key') ? 'openai' : 'gemini'
  );
  const [isAiEnabled, setIsAiEnabled] = useState<boolean>(() =>
    Boolean(getSessionSecret('secure_openai_api_key') || getSessionSecret('secure_gemini_api_key'))
  );
  const [providerStatus, setProviderStatus] = useState<ProviderStatusReport | null>(null);
  const [connectionMessage, setConnectionMessage] = useState('');
  const [isTestingProvider, setIsTestingProvider] = useState(false);
  const [isRegeneratingSlide, setIsRegeneratingSlide] = useState(false);
  const [generatingStyleIdx, setGeneratingStyleIdx] = useState<number | null>(null);
  const [showAdvancedOptions, setShowAdvancedOptions] = useState<boolean>(false);
  const [showEditDrawer, setShowEditDrawer] = useState<boolean>(false);

  // -------------------------------------------------------------
  // 2. PRESENTATION DECK STATE (15-20 Editorial Slides)
  // -------------------------------------------------------------
  const [slideCount, setSlideCount] = useState<number>(20);
  const [deck, setDeck] = useState<ExtendedBuyerPresentationDeck>(createEmptyPresentation);

  const [activeSlideIndex, setActiveSlideIndex] = useState<number>(0);
  const [viewMode, setViewMode] = useState<'slide' | 'overview'>('slide');
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [generationStep, setGenerationStep] = useState<string>('');
  const [generationProgress, setGenerationProgress] = useState<number>(0);
  const [apiNotice, setApiNotice] = useState<string | null>(null);
  const [isExportingPptx, setIsExportingPptx] = useState<boolean>(false);
  const [isExportingPdf, setIsExportingPdf] = useState<boolean>(false);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [activeSubTab, setActiveSubTab] = useState<'generator' | 'library'>('generator');
  const [isSavingToLibrary, setIsSavingToLibrary] = useState<boolean>(false);
  const [saveNotice, setSaveNotice] = useState<string | null>(null);

  // ChatGPT & OpenAI Account Connection Modal
  const [isChatGptModalOpen, setIsChatGptModalOpen] = useState<boolean>(false);
  const [isOpenAiConnected, setIsOpenAiConnected] = useState<boolean>(() => {
    return Boolean(getSessionSecret('secure_openai_api_key'));
  });

  const refreshProviderStatus = async () => {
    try {
      const status = await providerService.getProviderStatus();
      setProviderStatus(status);
      const hasOpenAi = Boolean(status?.openai.configured || getSessionSecret('secure_openai_api_key'));
      const hasGemini = Boolean(status?.gemini.configured || getSessionSecret('secure_gemini_api_key'));
      if (hasOpenAi && !hasGemini) {
        setProvider('openai');
        setIsAiEnabled(true);
      } else if (hasGemini && !getSessionSecret('secure_openai_api_key')) {
        setIsAiEnabled(true);
      }
    } catch {
      setProviderStatus(null);
    }
  };
  useEffect(() => { void refreshProviderStatus(); }, []);
  const openAiConfigured = Boolean(providerStatus?.openai.configured || getSessionSecret('secure_openai_api_key'));
  const geminiConfigured = Boolean(providerStatus?.gemini.configured || getSessionSecret('secure_gemini_api_key'));
  const selectedProviderConfigured = provider === 'gemini' ? geminiConfigured : openAiConfigured;

  const editorialSlides = useMemo(() => buildEditorialSlideList(deck), [deck]);
  const totalSlides = deck.editorial ? editorialSlides.length : deck.styles.length + 3;

  // Browser-tab scoped recovery; never store API keys or automatically publish a draft.
  const draftKey = draftOwner ? 'arina.presentation.draft.v1:' + draftOwner.trim().toLowerCase() : '';
  const [recoveryDraft, setRecoveryDraft] = useState<PresentationDraft | null>(null);
  const [draftReady, setDraftReady] = useState(false);
  const [draftStatus, setDraftStatus] = useState('');
  useEffect(() => {
    setDraftReady(false);
    setRecoveryDraft(null);
    setDraftStatus('');
    if (!draftKey) return;
    try {
      const raw = sessionStorage.getItem(draftKey);
      if (raw) {
        const saved = JSON.parse(raw) as PresentationDraft;
        if (saved.version === 1 && saved.deck?.metadata && Array.isArray(saved.deck.styles) &&
            (saved.deck.editorial ? buildEditorialSlideList(saved.deck).length : saved.deck.styles.length + 3) > 0) {
          setRecoveryDraft(saved);
        }
      }
    } catch {
      setDraftStatus('Draft recovery unavailable in this browser.');
    }
    setDraftReady(true);
  }, [draftKey]);
  useEffect(() => {
    if (!draftKey || !draftReady || recoveryDraft) return;
    try {
      if (!totalSlides) {
        sessionStorage.removeItem(draftKey);
        setDraftStatus('');
        return;
      }
      sessionStorage.setItem(draftKey, JSON.stringify({ version: 1, deck, prompt, savedAt: new Date().toISOString() }));
      setDraftStatus('Draft auto-saved in this browser tab');
    } catch {
      setDraftStatus('Draft could not be auto-saved. Use Save Presentation or download a copy.');
    }
  }, [draftKey, draftReady, recoveryDraft, deck, prompt, totalSlides]);
  const restoreDraft = () => {
    if (!recoveryDraft || (totalSlides && !window.confirm('Replace current slides with the recovered draft?'))) return;
    const saved = recoveryDraft;
    setDeck(saved.deck);
    setPrompt(saved.prompt || '');
    setActiveSlideIndex(0);
    setViewMode('slide');
    setRecoveryDraft(null);
    setSaveNotice(null);
  };
  const discardDraft = () => {
    if (!window.confirm('Discard the previous unsaved draft? Saved library files will remain.')) return;
    try { if (draftKey) sessionStorage.removeItem(draftKey); } catch {}
    setRecoveryDraft(null);
  };


  // Add a style slide dynamically as per buyer requirement
  const handleAddStyleSlide = () => {
    const nextIdx = deck.styles.length + 1;
    const num = String(nextIdx).padStart(2, '0');
    if (isGenerating || isSavingToLibrary || isRegeneratingSlide || generatingStyleIdx !== null || isExportingPdf || isExportingPptx) return;
    const newStyle: ProposedCommercialStyle = {
      styleNumber: 'AGS-' + season + '-' + (typeof crypto.randomUUID === 'function' ? crypto.randomUUID().slice(0,8) : Date.now().toString(36)),
      styleCode: 'S' + num,
      commercialName: '', category: '', silhouette: '', keySellingPoints: [],
      constructionDetails: '', fabricComposition: '', fabricGsmOrGauge: '',
      estimatedFobPriceUSD: '', targetRetailBenchmark: '', colorways: [],
      modelPhotoUrl: '', productPhotoUrl: '', detailFabricPhotoUrl: '', detailHemPhotoUrl: '',
      visualSource: 'user-uploaded',
    };
    const updated = { ...deck, metadata: totalSlides ? deck.metadata : { ...deck.metadata, buyerName, season, targetMarket, productCategory, priceTier, department }, styles: [...deck.styles, newStyle] };
    setDeck(updated);
    const addedIndex = updated.editorial ? buildEditorialSlideList(updated).findIndex(d => d.kind === 'style' && d.styleIndex === updated.styles.length - 1) : updated.styles.length + 1;
    setActiveSlideIndex(Math.max(0, addedIndex));
    setViewMode('slide');
    setShowEditDrawer(true);
    setSaveNotice(null);
  };

  // Remove only the selected slide, not the last style.
  const slideEditBusy = isSavingToLibrary || isGenerating || isRegeneratingSlide || generatingStyleIdx !== null || isExportingPdf || isExportingPptx;
  const canDeleteSlideAt = (index: number) => totalSlides > 0 && index >= 0 && index < totalSlides &&
    (Boolean(deck.editorial) || (index >= 2 && index < totalSlides - 1));
  const canDeleteSlide = canDeleteSlideAt(activeSlideIndex);
  const handleDeleteSlide = (index: number = activeSlideIndex) => {
    if (!canDeleteSlideAt(index) || slideEditBusy) return;
    if (!window.confirm('Delete slide ' + (index + 1) + ': ' + getSlideTitle(index) + '? Save the revised presentation to keep a new copy.')) return;
    setDeck(prev => totalSlides === 1 ? createEmptyPresentation() : prev.editorial ? deleteEditorialSlide(prev, index) : {
      ...prev, styles: prev.styles.filter((_, i) => i !== index - 2)
    });
    setActiveSlideIndex(i => Math.max(0, Math.min(i > index ? i - 1 : i, totalSlides - 2)));
    setViewMode('slide');
    setSaveNotice(null);
  };

  // Select target count without creating or replacing a deck.
  const handleSelectSlideCount = (count: number) => {
    setSlideCount(Math.min(20, Math.max(15, count)));
  };
  const handleClearSlides = () => {
    if (!totalSlides || slideEditBusy) return;
    if (!window.confirm('Clear all slides from the current editor? Saved library files will not be deleted.')) return;
    try { if (draftKey) sessionStorage.removeItem(draftKey); } catch {}
    setRecoveryDraft(null);
    setDeck(createEmptyPresentation());
    setActiveSlideIndex(0);
    setViewMode('slide');
    setShowEditDrawer(false);
    setIsFullscreen(false);
    setSaveNotice(null);
    setApiNotice(null);
  };

  // Keyboard navigation for presentation
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (document.activeElement?.tagName === 'INPUT' || document.activeElement?.tagName === 'TEXTAREA') {
        return;
      }
      if (!totalSlides) return;
      if (e.key === 'ArrowRight' || e.key === 'PageDown') {
        setActiveSlideIndex((prev) => Math.min(totalSlides - 1, prev + 1));
      } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
        setActiveSlideIndex((prev) => Math.max(0, prev - 1));
      } else if (e.key === 'Escape' && isFullscreen) {
        setIsFullscreen(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isFullscreen, totalSlides]);

  // Handle generation directly from Prompt (auto-inferring buyer/season/market unless customized)
  const handleGenerateBuyerPresentation = async () => {
    if (!prompt.trim() || slideEditBusy) return;
    if (totalSlides && !window.confirm('Replace the current slides with a new presentation? Save your current deck first if needed.')) return;
    setIsGenerating(true);
    setApiNotice(null);
    setConnectionMessage('');

    const inferred = extractPromptHints(prompt, {
      buyerName,
      season,
      targetMarket,
      department,
      productCategory,
    });
    setBuyerName(inferred.buyerName);
    setSeason(inferred.season);
    setTargetMarket(inferred.targetMarket);
    setDepartment(inferred.department);
    setProductCategory(inferred.productCategory);

    const activeProvider =
      provider === 'openai' && openAiConfigured
        ? 'openai'
        : provider === 'gemini' && geminiConfigured
          ? 'gemini'
          : openAiConfigured
            ? 'openai'
            : geminiConfigured
              ? 'gemini'
              : provider;
    const useLiveAi = isAiEnabled && (activeProvider === 'openai' ? openAiConfigured : geminiConfigured);

    setGenerationProgress(20);
    setGenerationStep(
      useLiveAi
        ? `Creating ${slideCount}-slide presentation via ${activeProvider === 'openai' ? 'ChatGPT / OpenAI' : 'Google Gemini'}...`
        : `Building ${slideCount}-slide presentation from your prompt...`
    );

    try {
      setGenerationProgress(45);
      const proposalParams = {
        buyerName: inferred.buyerName,
        season: inferred.season,
        targetMarket: inferred.targetMarket,
        productCategory: inferred.productCategory,
        priceTier,
        prompt,
        targetSlideCount: slideCount,
        department: inferred.department,
        targetRetailPrice,
        targetFOBPrice,
        customerRequirements,
        preferredMaterials,
        preferredColors,
        fitPreference,
        provider: activeProvider,
      } as const;

      const result = useLiveAi
        ? await editorialDeckService.generateEditorialDeckWithAi(proposalParams)
        : editorialDeckService.synthesizeEditorialDeck(proposalParams);

      setGenerationProgress(85);
      setGenerationStep('Assembling slide deck...');

      const builtSlides = buildEditorialSlideList(result);
      setDeck({
        ...result,
        metadata: {
          ...result.metadata,
          buyerName: inferred.buyerName,
          season: inferred.season,
          targetMarket: inferred.targetMarket,
          productCategory: inferred.productCategory,
          department: inferred.department,
          targetRetailPrice,
          targetFOBPrice,
          customerRequirements,
          targetSlideCount: builtSlides.length,
          providerLabel: useLiveAi
            ? activeProvider === 'openai'
              ? providerStatus?.openai.model || 'ChatGPT / OpenAI'
              : providerStatus?.gemini.model || 'Google Gemini'
            : 'Prompt Presentation Builder',
        },
      });
      setActiveSlideIndex(0);
      setGenerationProgress(100);
      setSlideCount(builtSlides.length);

      setApiNotice(
        `${useLiveAi ? (activeProvider === 'openai' ? 'ChatGPT Presentation' : 'Gemini Presentation') : 'Presentation'} ready for ${inferred.buyerName} (${inferred.season} · ${inferred.targetMarket}) — ${builtSlides.length} slides.`
      );
    } catch (err: any) {
      console.error('Presentation generation error:', err);
      setApiNotice(`Generation failed: ${err?.message || 'Provider error. Check configuration and try again.'}`);
      setConnectionMessage(err?.message || 'AI provider error.');
    } finally {
      setIsGenerating(false);
      setGenerationStep('');
    }
  };

  const handleGenerateImagesForStyle = async (styleIdx: number) => {
    const style = deck.styles[styleIdx];
    if (!style || generatingStyleIdx !== null) return;
    setGeneratingStyleIdx(styleIdx);
    setApiNotice(null);
    try {
      const imgProvider = isAiEnabled && provider === 'gemini' && selectedProviderConfigured ? 'gemini' : 'pollinations';
      const [prodRes, modelRes] = await Promise.all([
        providerService.generateSingleStyleImage({
          prompt: `Clean standalone studio flatlay/hanger product photograph of ${style.commercialName} (${style.fabricComposition}, ${style.constructionDetails}) on a warm minimal off-white backdrop, soft studio daylight, no text`,
          aspectRatio: '3:4',
          provider: imgProvider,
          mode: 'product',
        }),
        providerService.generateSingleStyleImage({
          prompt: `High-fashion editorial full-body photograph of a model wearing ${style.commercialName} (${style.fabricComposition}, ${style.silhouette}) in ${targetMarket} street daylight, soft natural styling, no text`,
          aspectRatio: '3:4',
          provider: imgProvider,
          mode: 'model',
        }),
      ]);

      setDeck((current) => ({
        ...current,
        styles: current.styles.map((s, idx) =>
          idx === styleIdx
            ? {
                ...s,
                productPhotoUrl: prodRes.imageUrl || s.productPhotoUrl,
                modelPhotoUrl: modelRes.imageUrl || s.modelPhotoUrl,
                visualSource: 'generated',
              }
            : s
        ),
      }));
      setApiNotice(
        `Generated editorial model & garment visuals for ${style.styleCode} (${style.commercialName}) via ${prodRes.providerUsed || imgProvider}.`
      );
    } catch (err: any) {
      setApiNotice(`Image generation warning: ${err?.message || 'Could not generate images.'}`);
    } finally {
      setGeneratingStyleIdx(null);
    }
  };

  const handleTestProvider = async () => {
    if (!isAiEnabled) return;
    setIsTestingProvider(true);
    setConnectionMessage('Testing provider through the app server…');
    try {
      const result = provider === 'gemini'
        ? await geminiService.testConnection()
        : await providerService.testOpenAiConnection();
      setConnectionMessage(result.success ? `Connected: ${result.message}` : `Connection failed: ${result.message}`);
      await refreshProviderStatus();
    } catch (error: any) {
      setConnectionMessage(`Connection failed: ${error?.message || 'Unknown provider error.'}`);
    } finally {
      setIsTestingProvider(false);
    }
  };

  const updateDeck = (update: (current: ExtendedBuyerPresentationDeck) => ExtendedBuyerPresentationDeck) => setDeck(update);
  const getSlideTitle = (index: number) => {
    if (deck.editorial && editorialSlides[index]) {
      const desc = editorialSlides[index];
      if (desc.kind === 'style') {
        return deck.styles[desc.styleIndex]?.commercialName || desc.label;
      }
      return desc.label;
    }
    return index === 0
      ? deck.slide1TrendConcept.conceptTitle
      : index === 1
        ? deck.slide2ColorPalette.storyTitle
        : index === totalSlides - 1
          ? 'MOQ, timeline & commercial terms'
          : deck.styles[index - 2]?.commercialName || `Style ${index - 1}`;
  };

  const activeDescriptor = deck.editorial ? editorialSlides[activeSlideIndex] : undefined;
  const activeStyleIndexForEdit =
    activeDescriptor?.kind === 'style'
      ? activeDescriptor.styleIndex
      : !deck.editorial && activeSlideIndex >= 2 && activeSlideIndex < totalSlides - 1
        ? activeSlideIndex - 2
        : -1;

  const updateActiveStyle = (field: keyof ProposedCommercialStyle, value: string) => {
    if (activeStyleIndexForEdit < 0 || activeStyleIndexForEdit >= deck.styles.length) return;
    updateDeck((current) => ({
      ...current,
      styles: current.styles.map((style, index) =>
        index === activeStyleIndexForEdit ? { ...style, [field]: value } : style
      ),
    }));
  };

  const handleStyleImageUploadByIdx = (
    styleIdx: number,
    field: 'modelPhotoUrl' | 'productPhotoUrl' | 'detailFabricPhotoUrl' | 'detailHemPhotoUrl',
    file?: File
  ) => {
    if (!file || styleIdx < 0) return;
    if (!file.type.startsWith('image/') || file.size > 1024 * 1024) {
      setApiNotice('Choose an image under 1 MB. Uploaded reference images stay in this page session.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setDeck((current) => ({
        ...current,
        styles: current.styles.map((style, index) =>
          index === styleIdx
            ? { ...style, [field]: String(reader.result || ''), visualSource: 'user-uploaded' }
            : style
        ),
      }));
    };
    reader.onerror = () => setApiNotice('Could not read the selected reference image.');
    reader.readAsDataURL(file);
  };

  const handleStyleImageUpload = (
    field: 'modelPhotoUrl' | 'productPhotoUrl' | 'detailFabricPhotoUrl' | 'detailHemPhotoUrl',
    file?: File
  ) => handleStyleImageUploadByIdx(activeStyleIndexForEdit, field, file);

  const handleRegenerateActiveSlide = async () => {
    if (!isAiEnabled || !selectedProviderConfigured || isRegeneratingSlide) return;
    setIsRegeneratingSlide(true);
    setApiNotice(null);
    try {
      const result: ExtendedBuyerPresentationDeck = deck.editorial
        ? await editorialDeckService.generateEditorialDeckWithAi({
            buyerName, season, targetMarket, productCategory, priceTier,
            prompt: `${prompt}\nRegenerate focused section for slide ${activeSlideIndex + 1}: ${getSlideTitle(activeSlideIndex)}. Keep overall assortment aligned.`,
            targetSlideCount: totalSlides, department, targetRetailPrice, targetFOBPrice,
            customerRequirements, preferredMaterials, preferredColors, fitPreference, provider,
          })
        : await buyerTrendPresentationService.generatePresentation({
            buyerName, season, targetMarket, productCategory, priceTier,
            prompt: `${prompt}\nRegenerate only slide ${activeSlideIndex + 1}: ${getSlideTitle(activeSlideIndex)}. Keep other slides unchanged.`,
            targetSlideCount: totalSlides, department, targetRetailPrice, targetFOBPrice,
            customerRequirements, preferredMaterials, preferredColors, fitPreference, provider,
          });
      const styleIndex = activeStyleIndexForEdit;
      const resultEditorial = result.editorial;
      setDeck((current) => {
        if (current.editorial && resultEditorial && activeDescriptor) {
          if (activeDescriptor.kind === 'cover') {
            return { ...current, editorial: { ...current.editorial, cover: resultEditorial.cover } };
          }
          if (activeDescriptor.kind === 'intent') {
            return {
              ...current,
              slide1TrendConcept: result.slide1TrendConcept,
              editorial: { ...current.editorial, collectionIntent: resultEditorial.collectionIntent },
            };
          }
          if (activeDescriptor.kind === 'colour-materials') {
            return {
              ...current,
              slide2ColorPalette: result.slide2ColorPalette,
              editorial: { ...current.editorial, materialPlatforms: resultEditorial.materialPlatforms },
            };
          }
          if (activeDescriptor.kind === 'development-plan') {
            return {
              ...current,
              slideFinalMoqLeadTime: result.slideFinalMoqLeadTime,
              editorial: { ...current.editorial, developmentPlan: resultEditorial.developmentPlan },
            };
          }
          if (activeDescriptor.kind === 'style' && styleIndex >= 0 && result.styles[styleIndex]) {
            return { ...current, styles: current.styles.map((style, i) => i === styleIndex ? result.styles[styleIndex] : style) };
          }
          return current;
        }
        if (activeSlideIndex === 0) return { ...current, slide1TrendConcept: result.slide1TrendConcept };
        if (activeSlideIndex === 1) return { ...current, slide2ColorPalette: result.slide2ColorPalette };
        if (activeSlideIndex === totalSlides - 1) return { ...current, slideFinalMoqLeadTime: result.slideFinalMoqLeadTime };
        if (styleIndex >= 0 && result.styles[styleIndex]) return { ...current, styles: current.styles.map((style, i) => i === styleIndex ? result.styles[styleIndex] : style) };
        return current;
      });
      setApiNotice(`Slide ${activeSlideIndex + 1} regenerated with ${provider.toUpperCase()}. Review all AI-proposed details before use.`);
    } catch (error: any) {
      setApiNotice(`Could not regenerate slide: ${error?.message || 'Provider error.'}`);
    } finally {
      setIsRegeneratingSlide(false);
    }
  };

  // PowerPoint Export (All 7 Slides)
  const handleExportPPTX = async () => {
    if (!totalSlides || slideEditBusy) return;
    setIsExportingPptx(true);
    try {
      await exportFullBuyerDeckToPPTX(
        deck,
        `Arina_Global_${deck.metadata.season}_${deck.metadata.buyerName.replace(/\s+/g, '_')}_Buyer_Presentation.pptx`
      );
    } catch (err) {
      console.error('PPTX Export failed:', err);
      alert('PPTX export encountered an error. Please try Print / Save as PDF.');
    } finally {
      setIsExportingPptx(false);
    }
  };

  // PDF Export / Print
  const handlePrintOrPdf = async () => {
    if (!totalSlides || slideEditBusy) return;
    setIsExportingPdf(true);
    try {
      // First try html2pdf with sanitized canvas
      await exportPresentationToPDF({
        filename: `Arina_Global_${deck.metadata.season}_${deck.metadata.buyerName.replace(/\s+/g, '_')}_Presentation.pdf`,
        elementId: 'presentation-deck-container',
      });
    } catch (err) {
      console.warn('Direct PDF canvas download notice, triggering clean browser print:', err);
      // Fallback directly to native browser print
      window.print();
    } finally {
      setIsExportingPdf(false);
    }
  };

  // Save generated presentation deck into Presentation Library
  const handleSaveToLibrary = async () => {
    if (!totalSlides || slideEditBusy) return;
    setIsSavingToLibrary(true);
    setSaveNotice(null);
    try {
      await presentationLibraryService.saveAiGeneratedDeckToLibrary(deck);
      setSaveNotice(
        `Saved ${totalSlides}-slide "${deck.metadata.buyerName} ${deck.metadata.season} Proposal" as a new copy in your Presentation Library!`
      );
      setTimeout(() => setSaveNotice(null), 6000);
    } catch (err: any) {
      console.error('Save to library error:', err);
      alert(`Could not save presentation to library: ${err.message}`);
    } finally {
      setIsSavingToLibrary(false);
    }
  };

  // Convert a ProposedCommercialStyle into BuyerProductSlideData for Slides 3-6
  const getSlideDataForStyle = (style: ProposedCommercialStyle, styleIndex: number): BuyerProductSlideData => {
    return {
      id: `style-slide-${style.styleNumber}`,
      styleCode: style.styleCode,
      badgeLabel: style.styleCode,
      styleNumber: style.styleNumber,
      productName: style.commercialName,
      fabrication: style.fabricComposition,
      fit: style.silhouette,
      details: style.constructionDetails,
      sizeRange: 'XS - XXL (UK 6-18 / US 2-14)',
      season: deck.metadata.season,
      department: deck.metadata.buyerName,
      category: style.category,
      modelPhotoUrl: style.modelPhotoUrl,
      productPhotoUrl: style.productPhotoUrl,
      detailFabricPhotoUrl: style.detailFabricPhotoUrl,
      detailHemPhotoUrl: style.detailHemPhotoUrl,
      visualSource: style.visualSource || 'illustrative-reference',
      colorOptions: style.colorways.map((c) => ({
        name: `${c.name} (${c.pantoneCode})`,
        hex: c.hex,
      })),
      keySellingPoints: style.keySellingPoints,
      estimatedFobPriceUSD: style.estimatedFobPriceUSD,
      targetRetailBenchmark: style.targetRetailBenchmark,
      buyerName: deck.metadata.buyerName,
    };
  };

  // Helper to render the active slide dynamically
  const renderSlideContent = (index: number, isPrint: boolean = false) => {
    if (deck.editorial && editorialSlides[index]) {
      return (
        <EditorialSlideRenderer
          deck={deck}
          descriptor={editorialSlides[index]}
          allDescriptors={editorialSlides}
          onJumpToSlide={(targetSlideIdx) => {
            setActiveSlideIndex(targetSlideIdx);
            setViewMode('slide');
          }}
          onUpdateStyle={
            isPrint
              ? undefined
              : (sIdx, field, val) =>
                  updateDeck((current) => ({
                    ...current,
                    styles: current.styles.map((st, i) =>
                      i === sIdx ? { ...st, [field]: val } : st
                    ),
                  }))
          }
          onUploadStyleImage={isPrint ? undefined : handleStyleImageUploadByIdx}
          onGenerateStyleImages={isPrint ? undefined : handleGenerateImagesForStyle}
          generatingStyleIdx={generatingStyleIdx}
        />
      );
    }

    if (index === 0) {
      return <Slide1TrendConceptCard deck={deck} isPrintView={isPrint} />;
    }
    if (index === 1) {
      return <Slide2ColorPaletteCard deck={deck} isPrintView={isPrint} />;
    }
    if (index === totalSlides - 1) {
      return <SlideFinalMoqLeadTimeCard deck={deck} isPrintView={isPrint} />;
    }
    const styleIndex = index - 2;
    const style = deck.styles[styleIndex] || deck.styles[0];
    const slideData = getSlideDataForStyle(style, styleIndex);
    return (
      <BuyerProductSlide
        slide={slideData}
        slideNumber={index + 1}
        totalSlides={totalSlides}
        isPrintView={isPrint}
      />
    );
  };

  if (activeSubTab === 'library') {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between border-b border-slate-200 pb-3">
          <div className="flex items-center gap-2">
            <button
              onClick={() => setActiveSubTab('generator')}
              className="flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all text-slate-600 hover:text-slate-900 hover:bg-slate-100"
            >
              <Sparkles className="h-4 w-4 text-teal-600" />
              <span>AI Senior Fashion Designer Generator</span>
            </button>
            <button
              onClick={() => setActiveSubTab('library')}
              className="flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all bg-[#0f284e] text-white shadow-xs"
            >
              <FolderOpen className="h-4 w-4 text-teal-300" />
              <span>Presentation Library (PDF & PPT)</span>
            </button>
          </div>
        </div>
        <PresentationLibrary onNavigateToGenerator={() => setActiveSubTab('generator')} />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Sub-tab Navigation */}
      <div className="flex items-center justify-between border-b border-slate-200 pb-3">
        <div className="flex items-center gap-2">
          <button
            onClick={() => setActiveSubTab('generator')}
            className="flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all bg-[#0f284e] text-white shadow-xs"
          >
            <Sparkles className="h-4 w-4 text-teal-300" />
            <span>AI Senior Fashion Designer Generator</span>
          </button>
          <button
            onClick={() => setActiveSubTab('library')}
            className="flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all text-slate-600 hover:text-slate-900 hover:bg-slate-100"
          >
            <FolderOpen className="h-4 w-4 text-teal-600" />
            <span>Presentation Library (PDF & PPT)</span>
            <span className="rounded bg-teal-100 px-1.5 py-0.5 text-[10px] font-mono text-teal-800 font-bold">
              Upload & Download
            </span>
          </button>
        </div>
      </div>

      {recoveryDraft && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-teal-200 bg-teal-50 p-3 text-xs text-teal-900">
          <span>Previous unsaved draft available. Restore or discard it to enable auto-save for your new work.</span>
          <div className="flex gap-2">
            <button type="button" disabled={slideEditBusy} onClick={restoreDraft} className="rounded-lg bg-teal-700 px-3 py-2 font-bold text-white">Restore Draft</button>
            <button type="button" disabled={slideEditBusy} onClick={discardDraft} className="rounded-lg border border-teal-300 bg-white px-3 py-2 font-bold">Discard Draft</button>
          </div>
        </div>
      )}
      {draftStatus && !recoveryDraft && <p role="status" className="text-xs text-slate-600">{draftStatus}</p>}

      {/* Save Success Banner */}
      {saveNotice && (
        <div className="flex items-center justify-between gap-3 rounded-2xl border border-teal-200 bg-teal-50 px-4 py-3 text-xs font-semibold text-teal-900 shadow-sm animate-fade-in">
          <div className="flex items-center gap-2">
            <BookmarkCheck className="h-4 w-4 text-teal-600 shrink-0" />
            <span>{saveNotice}</span>
          </div>
          <button
            onClick={() => setActiveSubTab('library')}
            className="rounded-lg bg-teal-700 px-3 py-1 text-xs font-bold text-white hover:bg-teal-800 transition-colors"
          >
            Open in Presentation Library &rarr;
          </button>
        </div>
      )}

      {/* ----------------------------------------------------------- */}
      {/* SIMPLE HEADER & EXPORT ACTIONS                              */}
      {/* ----------------------------------------------------------- */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 bg-white px-5 py-4 rounded-2xl border border-slate-200/90 shadow-2xs">
        <div className="flex items-center gap-3">
          <img
            src="/assets/aistudio/Arina_Global_Sourcing_Emblem_8679e497.png"
            alt="Arina Global Sourcing Co. Emblem"
            className="h-11 w-11 object-contain rounded-xl border border-slate-200/80 bg-white p-0.5 shrink-0"
          />
          <div>
            <h1 className="text-lg sm:text-xl font-bold text-slate-900 tracking-tight">
              Buyer Proposal & Presentation Generator
            </h1>
            <p className="text-xs text-slate-500">
              Write your presentation prompt, connect your ChatGPT account, and view or export slides directly.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setIsChatGptModalOpen(true)}
            className={`px-3.5 py-2 rounded-xl font-bold text-xs flex items-center gap-1.5 transition-all shadow-xs border ${
              openAiConfigured
                ? 'bg-emerald-50 text-emerald-800 border-emerald-300 hover:bg-emerald-100'
                : 'bg-[#163b30] text-white border-[#163b30] hover:bg-[#1e4d3f]'
            }`}
            title="Connect your ChatGPT / OpenAI account or use chatgpt.com"
          >
            <MessageSquare className="h-3.5 w-3.5" />
            <span>{openAiConfigured ? 'ChatGPT Connected' : 'Connect ChatGPT'}</span>
          </button>

          <button
            type="button"
            onClick={handleSaveToLibrary}
            disabled={!totalSlides || slideEditBusy}
            className="px-3.5 py-2 rounded-xl font-bold text-xs flex items-center gap-1.5 transition-all shadow-xs bg-teal-700 hover:bg-teal-800 text-white active:scale-95 disabled:opacity-50"
          >
            {isSavingToLibrary ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <FolderOpen className="h-3.5 w-3.5" />}
            <span>{isSavingToLibrary ? 'Saving...' : 'Save to Library'}</span>
          </button>

          <button
            type="button"
            onClick={handlePrintOrPdf}
            disabled={!totalSlides || slideEditBusy}
            className="px-3.5 py-2 rounded-xl font-bold text-xs flex items-center gap-1.5 transition-all shadow-xs bg-rose-700 hover:bg-rose-800 text-white active:scale-95 disabled:opacity-50"
          >
            {isExportingPdf ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Printer className="h-3.5 w-3.5" />}
            <span>{isExportingPdf ? 'Preparing PDF...' : 'Save PDF'}</span>
          </button>

          <button
            type="button"
            onClick={handleExportPPTX}
            disabled={!totalSlides || slideEditBusy}
            className="px-3.5 py-2 rounded-xl font-bold text-xs flex items-center gap-1.5 transition-all shadow-xs bg-[#0f284e] hover:bg-[#18396e] text-white active:scale-95 disabled:opacity-50"
          >
            {isExportingPptx ? <Loader2 className="h-3.5 w-3.5 animate-spin text-teal-400" /> : <Presentation className="h-3.5 w-3.5 text-teal-400" />}
            <span>{isExportingPptx ? 'Exporting...' : 'Download .pptx'}</span>
          </button>
        </div>
      </div>

      {/* ----------------------------------------------------------- */}
      {/* TWO-SPACE SIMPLE WORKSPACE:                                 */}
      {/* Space 1 (Left): Prompt Box & ChatGPT Connection             */}
      {/* Space 2 (Right): Presentation Slide View                    */}
      {/* ----------------------------------------------------------- */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* SPACE 1: WRITE PROMPT & CHATGPT CONNECT */}
        <section
          aria-label="Write presentation prompt"
          className="xl:col-span-4 bg-white rounded-2xl border border-slate-200/90 p-5 shadow-2xs space-y-4 xl:sticky xl:top-4"
        >
          <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-[#0f284e] text-white text-xs font-bold">
                1
              </span>
              <h2 className="text-sm font-bold text-slate-900">Write Prompt</h2>
            </div>
            <span
              className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                isAiEnabled && selectedProviderConfigured
                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                  : 'bg-slate-100 text-slate-600'
              }`}
            >
              {isAiEnabled && selectedProviderConfigured
                ? provider === 'openai'
                  ? 'ChatGPT Active'
                  : 'Gemini Active'
                : 'Prompt Template'}
            </span>
          </div>

          {/* ChatGPT Connection Shortcut Card */}
          <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-3 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-bold text-slate-800">ChatGPT Account</span>
              <button
                type="button"
                onClick={() => setIsChatGptModalOpen(true)}
                className="text-[11px] font-bold text-teal-700 hover:text-teal-900 underline"
              >
                {openAiConfigured ? 'Manage / Switch' : 'Connect Account →'}
              </button>
            </div>
            <p className="text-[11px] text-slate-500 leading-relaxed">
              Connect your OpenAI API key for 1-click creation inside this app, or launch <strong>chatgpt.com</strong> with your prompt and paste back.
            </p>
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => setIsChatGptModalOpen(true)}
                className="flex-1 px-2.5 py-1.5 rounded-lg bg-[#0f284e] hover:bg-[#18396e] text-white text-[11px] font-bold flex items-center justify-center gap-1.5 transition-colors"
              >
                <Sparkles className="h-3 w-3 text-teal-300" />
                <span>{openAiConfigured ? 'ChatGPT Web / API' : 'Connect ChatGPT'}</span>
              </button>
              <button
                type="button"
                onClick={() => onOpenApiVault?.()}
                className="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 text-[11px] font-semibold"
                title="Optional: manage Gemini API key"
              >
                Gemini Key
              </button>
            </div>
          </div>

          {/* Single Clean Prompt Textarea */}
          <div>
            <label htmlFor="presentation-prompt-input" className="block text-xs font-bold text-slate-800 mb-1.5">
              Presentation Prompt
            </label>
            <textarea
              id="presentation-prompt-input"
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              rows={7}
              placeholder="Write your prompt here...&#10;&#10;Example: Create a 20-slide SS28 buyer presentation for Zara UK & EU covering Menswear and Ladieswear breathable linen-cotton shirts, resort polos, and lightweight knitwear in stone, sage, and navy."
              className="w-full rounded-xl border border-slate-300 bg-white p-3.5 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-teal-600 focus:ring-1 focus:ring-teal-600 leading-relaxed"
            />
          </div>

          {/* Compact Slide Count Row */}
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-bold text-slate-600">Slides:</span>
            <div className="inline-flex items-center rounded-lg border border-slate-200 bg-slate-50 p-0.5">
              {[15, 16, 18, 20].map((cnt) => (
                <button
                  key={cnt}
                  type="button"
                  onClick={() => handleSelectSlideCount(cnt)}
                  className={`px-2.5 py-1 text-[11px] rounded-md font-bold transition-all ${
                    slideCount === cnt
                      ? 'bg-[#163b30] text-white shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {cnt}
                </button>
              ))}
            </div>
          </div>

          {/* Single Primary CTA */}
          <button
            type="button"
            onClick={handleGenerateBuyerPresentation}
            disabled={!prompt.trim() || slideEditBusy}
            className="w-full py-3 px-4 rounded-xl bg-[#0f284e] hover:bg-[#18396e] text-white font-bold text-xs flex items-center justify-center gap-2 transition-all shadow-md active:scale-98 disabled:opacity-50"
          >
            {isGenerating ? (
              <Loader2 className="h-4 w-4 animate-spin text-teal-400" />
            ) : (
              <Sparkles className="h-4 w-4 text-teal-400" />
            )}
            <span>
              {isGenerating
                ? 'Creating Presentation...'
                : `Create ${slideCount}-Slide Presentation`}
            </span>
          </button>

          {isGenerating && (
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-[11px] text-teal-700 font-semibold">
                <span>{generationStep}</span>
                <span>{generationProgress}%</span>
              </div>
              <div className="w-full h-1.5 rounded-full bg-slate-100 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-teal-500 to-[#0f284e] transition-all duration-300"
                  style={{ width: `${generationProgress}%` }}
                />
              </div>
            </div>
          )}

          {apiNotice && (
            <div className="rounded-xl bg-teal-50/80 border border-teal-200 p-3 text-[11px] text-teal-900 flex items-start gap-2">
              <CheckCircle2 className="h-4 w-4 text-teal-600 shrink-0 mt-0.5" />
              <span className="font-medium leading-relaxed">{apiNotice}</span>
            </div>
          )}

          {connectionMessage && (
            <p role="status" className="text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
              {connectionMessage}
            </p>
          )}

          {/* Optional Collapsed Overrides (Zero clutter by default) */}
          <div className="pt-1 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setShowAdvancedOptions((v) => !v)}
              className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-500 hover:text-slate-800"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              <span>{showAdvancedOptions ? 'Hide optional settings' : 'Optional buyer & provider settings'}</span>
            </button>

            {showAdvancedOptions && (
              <div className="mt-3 space-y-2.5 pt-2 border-t border-slate-100 text-xs">
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-600 mb-0.5">Buyer Name</label>
                    <input
                      type="text"
                      value={buyerName}
                      onChange={(e) => setBuyerName(e.target.value)}
                      className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-600 mb-0.5">Season</label>
                    <select value={season} onChange={(e) => setSeason(e.target.value)} className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs bg-white">
                      <option value="SS27">SS27</option>
                      <option value="AW27">AW27</option>
                      <option value="SS28">SS28</option>
                      <option value="AW28">AW28</option>
                      <option value="SS29">SS29</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-600 mb-0.5">Market</label>
                    <select value={targetMarket} onChange={(e) => setTargetMarket(e.target.value)} className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs bg-white">
                      <option value="UK & EU">UK & EU</option>
                      <option value="UK">UK</option>
                      <option value="EU">EU</option>
                      <option value="USA">USA</option>
                      <option value="Global">Global</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-600 mb-0.5">AI Provider</label>
                    <select
                      value={provider}
                      onChange={(e) => setProvider(e.target.value as 'gemini' | 'openai')}
                      className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs bg-white"
                    >
                      <option value="openai">ChatGPT / OpenAI</option>
                      <option value="gemini">Google Gemini</option>
                    </select>
                  </div>
                </div>
                <div className="flex items-center justify-between gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setIsAiEnabled((v) => !v)}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-[11px] font-bold ${
                      isAiEnabled ? 'bg-emerald-700 text-white' : 'bg-slate-200 text-slate-700'
                    }`}
                  >
                    <Power className="h-3 w-3" /> Live AI {isAiEnabled ? 'ON' : 'OFF'}
                  </button>
                  <button
                    type="button"
                    onClick={handleTestProvider}
                    disabled={!isAiEnabled || isTestingProvider}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-[11px] font-semibold text-slate-600 disabled:opacity-40"
                  >
                    {isTestingProvider ? <Loader2 className="h-3 w-3 animate-spin" /> : <RefreshCw className="h-3 w-3" />} Test
                  </button>
                </div>
              </div>
            )}
          </div>
        </section>

        {/* SPACE 2: PRESENTATION SLIDE VIEW */}
        <section aria-label="Presentation slide viewer" className="xl:col-span-8 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 bg-white px-4 py-3 rounded-2xl border border-slate-200/90 shadow-2xs">
            <div className="flex items-center gap-2">
              <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-[#163b30] text-white text-xs font-bold">
                2
              </span>
              <h2 className="text-sm font-bold text-slate-900">Presentation Slide View</h2>
              <span className="text-xs font-semibold text-slate-500 ml-1">
                · {totalSlides ? 'Slide ' + (activeSlideIndex + 1) + ' of ' + totalSlides : '0 slides'}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <div className="flex items-center bg-slate-100 p-0.5 rounded-lg text-xs">
                <button
                  type="button"
                  onClick={() => setViewMode('slide')}
                  className={`px-2.5 py-1 rounded-md font-semibold transition-all ${
                    viewMode === 'slide' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Slide View
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('overview')}
                  className={`px-2.5 py-1 rounded-md font-semibold transition-all ${
                    viewMode === 'overview' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  All {totalSlides} Slides
                </button>
              </div>

              <button
                type="button"
                onClick={handleAddStyleSlide}
                disabled={slideEditBusy}
                className="px-2.5 py-1.5 rounded-lg bg-teal-50 hover:bg-teal-100 text-teal-800 text-[11px] font-bold border border-teal-200 flex items-center gap-1"
                title="Add style slide"
              >
                <Plus className="h-3 w-3" />
                <span>Style</span>
              </button>
              <button type="button" onClick={() => handleDeleteSlide()}
                disabled={!canDeleteSlide || isSavingToLibrary || isGenerating || isRegeneratingSlide || generatingStyleIdx !== null || isExportingPdf || isExportingPptx}
                className="flex items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-2.5 py-1.5 text-[11px] font-bold text-red-700 hover:bg-red-100 disabled:opacity-40"
                title="Delete selected slide">
                <Trash2 className="h-3.5 w-3.5" /> Delete Slide
              </button>
              <button type="button" onClick={handleClearSlides} disabled={!totalSlides || slideEditBusy}
                className="rounded-lg border border-red-200 px-2.5 py-1.5 text-[11px] font-bold text-red-700 hover:bg-red-50 disabled:opacity-40">
                Clear All Slides
              </button>
              <button type="button" onClick={handleSaveToLibrary} disabled={!totalSlides || slideEditBusy}
                className="flex items-center gap-1 rounded-lg bg-[#163b30] px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-[#224d3e] disabled:opacity-40"
                title="Save revised presentation as a new library copy">
                {isSavingToLibrary ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
                {isSavingToLibrary ? 'Saving…' : 'Save Presentation'}
              </button>

              <button
                type="button"
                onClick={() => setShowEditDrawer((v) => !v)}
                disabled={!totalSlides}
                className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold border flex items-center gap-1 transition-colors ${
                  showEditDrawer
                    ? 'bg-[#0f284e] text-white border-[#0f284e]'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                }`}
              >
                <Pencil className="h-3 w-3" />
                <span>{showEditDrawer ? 'Hide Editor' : 'Edit Slide'}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setActiveSlideIndex((prev) => Math.max(0, prev - 1));
                  setViewMode('slide');
                }}
                disabled={activeSlideIndex === 0}
                className="p-1.5 rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-30"
                title="Previous Slide"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>

              <button
                type="button"
                onClick={() => {
                  setActiveSlideIndex((prev) => Math.min(totalSlides - 1, prev + 1));
                  setViewMode('slide');
                }}
                disabled={!totalSlides || activeSlideIndex >= totalSlides - 1}
                className="p-1.5 rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-30"
                title="Next Slide"
              >
                <ChevronRight className="h-4 w-4" />
              </button>

              <button
                type="button"
                onClick={() => setIsFullscreen(!isFullscreen)}
                disabled={!totalSlides}
                className="p-1.5 rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                title={isFullscreen ? 'Exit Fullscreen' : 'Fullscreen'}
              >
                {isFullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
              </button>
            </div>
          </div>

          {/* Slide Thumbnail Selector */}
          <div className="flex gap-2 overflow-x-auto pb-1">
            {Array.from({ length: totalSlides }, (_, i) => i).map((idx) => {
              const desc = deck.editorial ? editorialSlides[idx] : undefined;
              const isPaletteThumb = desc ? desc.kind === 'colour-materials' : idx === 1;
              const styleThumb = desc?.kind === 'style' ? deck.styles[desc.styleIndex] : !deck.editorial && idx >= 2 && idx < totalSlides - 1 ? deck.styles[idx - 2] : undefined;
              return (
                <div key={desc?.kind === 'style' ? 'style-' + styleThumb?.styleNumber + '-' + idx : 'thumb-' + idx} className="relative w-28 min-w-28 shrink-0 rounded-xl">
                <button
                  type="button"
                  onClick={() => { setActiveSlideIndex(idx); setViewMode('slide'); }}
                  aria-label={`Preview slide ${idx + 1}: ${getSlideTitle(idx)}`}
                  className={`w-full rounded-xl border bg-white p-2 text-left transition-all ${
                    activeSlideIndex === idx
                      ? 'border-teal-600 ring-2 ring-teal-100 shadow-xs'
                      : 'border-slate-200 hover:border-slate-400'
                  }`}
                >
                  <div className="flex h-11 items-end justify-between rounded-lg bg-gradient-to-br from-[#f7f5ee] to-emerald-50 p-1.5 pr-6 overflow-hidden">
                    <span className="text-[9px] font-bold text-[#163b30]">{String(idx + 1).padStart(2, '0')}</span>
                    {isPaletteThumb && (
                      <span className="flex gap-0.5">
                        {deck.slide2ColorPalette.palette.slice(0, 4).map((c) => (
                          <i key={c.name} className="h-2 w-2 rounded-full border border-white" style={{ backgroundColor: c.hexCode }} />
                        ))}
                      </span>
                    )}
                    {styleThumb?.modelPhotoUrl && (
                      <img src={styleThumb.modelPhotoUrl} alt="" className="h-8 w-6 rounded object-cover border border-white" />
                    )}
                  </div>
                  <span className="mt-1 block truncate text-[9px] font-semibold text-slate-700">{getSlideTitle(idx)}</span>
                </button>
                <button type="button" onClick={() => handleDeleteSlide(idx)}
                  disabled={!canDeleteSlideAt(idx) || slideEditBusy}
                  aria-label={`Delete slide ${idx + 1}: ${getSlideTitle(idx)}`}
                  title={`Delete slide ${idx + 1}`}
                  className="absolute right-1 top-1 z-10 flex h-6 w-6 items-center justify-center rounded-md border border-red-200 bg-white text-red-700 shadow-sm hover:bg-red-100 focus-visible:ring-2 focus-visible:ring-red-500 disabled:opacity-30 disabled:cursor-not-allowed">
                  <Trash2 className="h-3 w-3" />
                </button>
                </div>
              );
            })}
          </div>

          {/* Slide Canvas */}
          {!totalSlides ? (
            <div className="flex min-h-72 flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center">
              <Presentation className="h-10 w-10 text-slate-400" />
              <h3 className="text-base font-bold text-slate-800">No slides yet</h3>
              <p className="max-w-sm text-xs text-slate-500">Write a prompt and create a presentation, import a deck, or use + Style to add a blank product slide.</p>
            </div>
          ) : viewMode === 'slide' ? (
            <div
              className={`transition-all ${
                isFullscreen
                  ? 'fixed inset-0 z-50 bg-slate-950/95 p-6 flex flex-col items-center justify-center overflow-y-auto'
                  : 'w-full'
              }`}
            >
              {isFullscreen && (
                <div className="w-full max-w-6xl flex justify-between items-center mb-2 px-2 text-white text-xs">
                  <span>{deck.metadata.deckTitle} • Slide {activeSlideIndex + 1} of {totalSlides}</span>
                  <button
                    type="button"
                    onClick={() => setIsFullscreen(false)}
                    className="px-3 py-1 bg-white/20 text-white rounded-lg text-xs hover:bg-white/30"
                  >
                    Close Fullscreen [Esc]
                  </button>
                </div>
              )}

              <div className={isFullscreen ? 'w-full max-w-6xl aspect-[16/9]' : 'w-full'}>
                {renderSlideContent(activeSlideIndex)}
              </div>
            </div>
          ) : (
            <div className="space-y-6">
              {Array.from({ length: totalSlides }, (_, i) => i).map((idx) => (
                <div
                  key={idx}
                  onClick={() => { setActiveSlideIndex(idx); setViewMode('slide'); }}
                  className="cursor-pointer transition-transform hover:scale-[1.005]"
                >
                  {renderSlideContent(idx)}
                </div>
              ))}
            </div>
          )}

          {/* Collapsible Slide Editor (Only visible when clicking "Edit Slide") */}
          {totalSlides > 0 && showEditDrawer && (
            <section aria-label="Edit current slide" className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
                <div>
                  <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900">
                    <Pencil className="h-4 w-4 text-teal-700" />
                    Edit Slide {activeSlideIndex + 1}
                  </h3>
                  <p className="mt-0.5 text-[11px] text-slate-500">Changes update exports (PPTX & PDF) automatically.</p>
                </div>
                <button
                  type="button"
                  onClick={handleRegenerateActiveSlide}
                  disabled={!isAiEnabled || !selectedProviderConfigured || isRegeneratingSlide}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#0f284e] px-3 py-2 text-xs font-bold text-white disabled:opacity-40"
                >
                  {isRegeneratingSlide ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
                  Regenerate this slide
                </button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <label className="text-[11px] font-semibold text-slate-700">Presentation title<input value={deck.metadata.deckTitle} onChange={(e) => updateDeck((d) => ({ ...d, metadata: { ...d.metadata, deckTitle: e.target.value } }))} className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-xs font-normal" /></label>
                <label className="text-[11px] font-semibold text-slate-700">Presentation subtitle<input value={deck.metadata.deckSubtitle} onChange={(e) => updateDeck((d) => ({ ...d, metadata: { ...d.metadata, deckSubtitle: e.target.value } }))} className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-xs font-normal" /></label>
              </div>
              {(activeDescriptor?.kind === 'cover' && deck.editorial) && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <label className="text-[11px] font-semibold text-slate-700">Cover season badge<input value={deck.editorial.cover.seasonBadge} onChange={(e) => updateDeck((d) => d.editorial ? ({ ...d, editorial: { ...d.editorial, cover: { ...d.editorial.cover, seasonBadge: e.target.value } } }) : d)} className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-xs font-normal" /></label>
                  <label className="text-[11px] font-semibold text-slate-700">Cover headline<input value={deck.editorial.cover.title} onChange={(e) => updateDeck((d) => d.editorial ? ({ ...d, editorial: { ...d.editorial, cover: { ...d.editorial.cover, title: e.target.value } } }) : d)} className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-xs font-normal" /></label>
                </div>
              )}
              {activeStyleIndexForEdit >= 0 && deck.styles[activeStyleIndexForEdit] && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {([['commercialName', 'Style name'], ['silhouette', 'Silhouette / fit'], ['fabricComposition', 'Fabric / composition'], ['constructionDetails', 'Construction details'], ['estimatedFobPriceUSD', 'FOB estimate'], ['targetRetailBenchmark', 'Retail benchmark']] as const).map(([field, label]) => (
                    <label key={field} className="text-[11px] font-semibold text-slate-700">
                      {label}
                      <input value={String(deck.styles[activeStyleIndexForEdit][field] || '')} onChange={(e) => updateActiveStyle(field, e.target.value)} className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-normal" />
                    </label>
                  ))}
                  <div className="md:col-span-2 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-dashed border-slate-300 bg-slate-50 p-3">
                    <div className="flex flex-wrap gap-2">
                      {([['modelPhotoUrl', 'Upload Model'], ['productPhotoUrl', 'Upload Garment']] as const).map(([field, label]) => (
                        <label key={field} className="cursor-pointer rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-100">
                          {label}
                          <input type="file" accept="image/*" onChange={(e) => handleStyleImageUpload(field, e.target.files?.[0])} className="hidden" />
                        </label>
                      ))}
                    </div>
                    <button
                      type="button"
                      onClick={() => handleGenerateImagesForStyle(activeStyleIndexForEdit)}
                      disabled={generatingStyleIdx !== null}
                      className="inline-flex items-center gap-1 rounded-lg bg-[#163b30] px-3 py-1.5 text-[11px] font-bold text-white hover:bg-[#1e4d3f] disabled:opacity-50"
                    >
                      {generatingStyleIdx === activeStyleIndexForEdit ? <Loader2 className="h-3 w-3 animate-spin" /> : <Sparkles className="h-3 w-3 text-[#b5d66b]" />}
                      <span>Generate AI Visuals</span>
                    </button>
                  </div>
                </div>
              )}
            </section>
          )}
        </section>
      </div>

      {/* ----------------------------------------------------------- */}
      {/* OFFSCREEN CONTAINER FOR MULTI-PAGE PDF & PRINT CAPTURE      */}
      {/* Renders all slides cleanly in DOM for print / export        */}
      {/* ----------------------------------------------------------- */}
      <div
        id="presentation-deck-container"
        data-presentation-deck
        aria-hidden="true"
        style={{
          position: 'absolute',
          left: '-9999px',
          top: '0',
          width: '1122px',
          backgroundColor: '#ffffff',
          zIndex: -999,
        }}
      >
        {Array.from({ length: totalSlides }, (_, i) => i).map((idx) => (
          <div key={`print-deck-${idx}`} className="mb-6">
            {renderSlideContent(idx, true)}
          </div>
        ))}
      </div>

      {/* ChatGPT & Gemini Web Sync / OpenAI Connection Modal */}
      <ChatGptConnectionModal
        isOpen={isChatGptModalOpen}
        allowTest={isAiEnabled}
        onClose={() => setIsChatGptModalOpen(false)}
        prompt={prompt}
        onPromptChange={setPrompt}
        season={season}
        department={buyerName}
        category={productCategory}
        styleQuality={priceTier}
        buyerName={buyerName}
        targetMarket={targetMarket}
        departmentScope={department}
        targetSlideCount={slideCount}
        preferredMaterials={preferredMaterials}
        preferredColors={preferredColors}
        fitPreference={fitPreference}
        onOpenAiKeyUpdated={(connected) => {
          setIsOpenAiConnected(connected);
          if (connected) {
            setProvider('openai');
            setIsAiEnabled(true);
            setConnectionMessage('ChatGPT / OpenAI API key connected. Ready to create presentations from your prompt.');
          }
          void refreshProviderStatus();
        }}
        onApplyEditorialDeck={(importedDeck) => {
          const builtSlides = buildEditorialSlideList(importedDeck);
          setDeck(importedDeck);
          setSlideCount(builtSlides.length);
          setActiveSlideIndex(0);
          setApiNotice(
            `Imported ${builtSlides.length}-slide editorial presentation from ChatGPT / Gemini response for ${buyerName}!`
          );
        }}
        onApplyCustomSlides={(customSlides) => {
          if (customSlides.length > 0) {
            const synthesized = editorialDeckService.synthesizeEditorialDeck({
              buyerName,
              season,
              targetMarket,
              productCategory,
              department,
              priceTier,
              targetSlideCount: slideCount,
              prompt,
            });
            const mergedStyles = synthesized.styles.map((fb, idx) => {
              const cs = customSlides[idx];
              if (!cs) return fb;
              return {
                ...fb,
                commercialName: cs.productName || fb.commercialName,
                category: cs.category || fb.category,
                silhouette: cs.fit || fb.silhouette,
                constructionDetails: cs.details || fb.constructionDetails,
                fabricComposition: cs.fabrication || fb.fabricComposition,
              };
            });
            setDeck({ ...synthesized, styles: mergedStyles });
            setActiveSlideIndex(0);
            setApiNotice(`Applied ${mergedStyles.length} style proposals into your ${slideCount}-slide editorial presentation!`);
          }
        }}
      />
    </div>
  );
};
