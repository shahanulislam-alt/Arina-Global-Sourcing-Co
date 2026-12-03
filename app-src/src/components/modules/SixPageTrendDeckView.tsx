import React, { useState, useEffect } from 'react';
import {
  Sparkles,
  Globe,
  Calendar,
  Layers,
  ChevronLeft,
  ChevronRight,
  Copy,
  Check,
  Download,
  Maximize2,
  Minimize2,
  RefreshCw,
  FileCode,
  ShieldCheck,
  Building2,
  CheckCircle2,
  AlertCircle,
  Camera,
  Scissors,
  Tag,
  Palette,
  ExternalLink,
  FileText,
  Eye,
  Bookmark,
  X,
  Printer,
  SlidersHorizontal,
  Shirt,
  Users,
  FileSpreadsheet,
  Archive,
  ArrowUp,
  ArrowDown,
  EyeOff,
  Upload,
  Edit2,
  Save,
  DollarSign,
  AlertTriangle,
} from 'lucide-react';
import {
  SixPageTrendPresentation,
  TargetMarketRegion,
  PresentationSeason,
  TargetDivision,
  CommercialStyleSpec,
  ColorPaletteItem,
  SlideCustomizationConfig,
} from '../../types';
import { trendPresentationService, PRESET_COLLECTIONS } from '../../services/trendPresentationService';
import { exportPresentationToPDF } from '../../services/pdfExportService';
import { exportPresentationToPPTX } from '../../services/pptxExportService';
import { exportPresentationAssetZip } from '../../services/zipExportService';
import { providerService } from '../../services/providerService';
import { DemoBadge } from '../common/DemoBadge';
import { generateStandaloneProductSvg, generateEditorialModelSvg } from '../../services/styleVisualAssets';

interface SixPageTrendDeckViewProps {
  onSelectStyleForCosting?: (styleNumber: string) => void;
}

export const SixPageTrendDeckView: React.FC<SixPageTrendDeckViewProps> = ({
  onSelectStyleForCosting,
}) => {
  // Presentation state
  const [presentation, setPresentation] = useState<SixPageTrendPresentation>(() =>
    trendPresentationService.getActivePresentation()
  );

  // Form selections for generation
  const [targetMarket, setTargetMarket] = useState<TargetMarketRegion>(
    presentation.metadata.targetMarket || 'UK'
  );
  const [season, setSeason] = useState<PresentationSeason>(
    presentation.metadata.season || 'AW27'
  );
  const [division, setDivision] = useState<TargetDivision>(
    presentation.metadata.division || 'Ladies'
  );
  const [productCategory, setProductCategory] = useState<string>(
    presentation.metadata.productCategory || 'Elevated Heavyweight Knitwear & Heritage Textures'
  );

  // View mode: 'document' (shows all pages continuously) vs 'carousel' (slide by slide)
  const [viewMode, setViewMode] = useState<'document' | 'carousel'>('document');

  // Slide navigation for carousel (0 = Cover, 1 = Trend Intelligence, 2 = Mood & Colors, 3-6 = Styles 1-4, 7 = Commercial Terms)
  const [activeSlide, setActiveSlide] = useState<number>(0);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [isParamsOpen, setIsParamsOpen] = useState<boolean>(false);
  const [isPreviewModalOpen, setIsPreviewModalOpen] = useState<boolean>(false);

  // Generation & Export status
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [isExportingPdf, setIsExportingPdf] = useState<boolean>(false);
  const [statusMessage, setStatusMessage] = useState<{
    type: 'success' | 'error' | 'info';
    text: string;
  } | null>(null);

  // Copy feedback
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Slide management state
  const [slidesConfig, setSlidesConfig] = useState<SlideCustomizationConfig>(() => {
    return (
      presentation.slidesConfig || {
        hiddenSlideIds: [],
        slideOrder: ['cover', 'research', 'mood', 'style-0', 'style-1', 'style-2', 'style-3', 'terms'],
        editedTitles: {},
        editedNotes: {},
      }
    );
  });

  // Single-Style Visual Regeneration Modal
  const [regenModalStyleIndex, setRegenModalStyleIndex] = useState<number | null>(null);
  const [regenPrompt, setRegenPrompt] = useState<string>('');
  const [regenNegativePrompt, setRegenNegativePrompt] = useState<string>('deformed, blurry, low quality, watermark');
  const [regenTargetType, setRegenTargetType] = useState<'standalone' | 'editorial'>('editorial');
  const [regenAspectRatio, setRegenAspectRatio] = useState<'1:1' | '3:4' | '16:9'>('3:4');
  const [isRegeneratingSingle, setIsRegeneratingSingle] = useState<boolean>(false);

  // In-place slide editing
  const [editingSlideId, setEditingSlideId] = useState<string | null>(null);
  const [tempTitle, setTempTitle] = useState<string>('');
  const [tempNotes, setTempNotes] = useState<string>('');

  // Canva / Gamma Handoff
  const [handoffModal, setHandoffModal] = useState<'canva' | 'gamma' | null>(null);

  // Sync slides config into presentation
  const updatePresentationConfig = (newConfig: SlideCustomizationConfig) => {
    setSlidesConfig(newConfig);
    const updated = { ...presentation, slidesConfig: newConfig };
    setPresentation(updated);
    trendPresentationService.savePresentation(updated);
  };

  // Slide Reordering
  const handleMoveSlide = (slideId: string, direction: 'up' | 'down') => {
    const currentOrder = [...slidesConfig.slideOrder];
    const index = currentOrder.indexOf(slideId);
    if (index === -1) return;

    if (direction === 'up' && index > 0) {
      const temp = currentOrder[index - 1];
      currentOrder[index - 1] = currentOrder[index];
      currentOrder[index] = temp;
    } else if (direction === 'down' && index < currentOrder.length - 1) {
      const temp = currentOrder[index + 1];
      currentOrder[index + 1] = currentOrder[index];
      currentOrder[index] = temp;
    }

    updatePresentationConfig({ ...slidesConfig, slideOrder: currentOrder });
    setStatusMessage({ type: 'info', text: 'Slide order updated.' });
    setTimeout(() => setStatusMessage(null), 3000);
  };

  // Toggle Hide / Show Slide
  const handleToggleHideSlide = (slideId: string) => {
    const hidden = [...slidesConfig.hiddenSlideIds];
    const exists = hidden.includes(slideId);
    const updated = exists ? hidden.filter((id) => id !== slideId) : [...hidden, slideId];
    updatePresentationConfig({ ...slidesConfig, hiddenSlideIds: updated });
    setStatusMessage({
      type: 'info',
      text: exists ? 'Slide unhidden.' : 'Slide hidden from presentation view.',
    });
    setTimeout(() => setStatusMessage(null), 3000);
  };

  // Start in-place slide title edit
  const handleStartEditSlide = (slideId: string, currentTitle: string) => {
    setEditingSlideId(slideId);
    setTempTitle(slidesConfig.editedTitles?.[slideId] || currentTitle);
    setTempNotes(slidesConfig.editedNotes?.[slideId] || '');
  };

  const handleSaveEditSlide = (slideId: string) => {
    const editedTitles = { ...slidesConfig.editedTitles, [slideId]: tempTitle };
    const editedNotes = { ...slidesConfig.editedNotes, [slideId]: tempNotes };
    updatePresentationConfig({ ...slidesConfig, editedTitles, editedNotes });
    setEditingSlideId(null);
    setStatusMessage({ type: 'success', text: 'Slide metadata saved.' });
    setTimeout(() => setStatusMessage(null), 3000);
  };

  // Export Slide/Document to PDF via html2pdf
  const handleExportPdf = async () => {
    setIsExportingPdf(true);
    setStatusMessage({
      type: 'info',
      text: 'Generating landscape A4 PDF presentation proposal via html2pdf.js...',
    });
    try {
      await exportPresentationToPDF();
      setStatusMessage({
        type: 'success',
        text: 'Downloaded Arina_Global_Buyer_Proposal.pdf successfully in high-resolution A4 landscape format!',
      });
    } catch (err: any) {
      console.error('PDF Export Error:', err);
      setStatusMessage({
        type: 'error',
        text: `PDF Export: ${err?.message || 'Download initiated'}`,
      });
    } finally {
      setIsExportingPdf(false);
      setTimeout(() => setStatusMessage(null), 5000);
    }
  };

  // Export to Native PPTX
  const handleExportPptx = async () => {
    setStatusMessage({ type: 'info', text: 'Generating native PowerPoint PPTX presentation...' });
    try {
      await exportPresentationToPPTX(presentation);
      setStatusMessage({ type: 'success', text: 'PowerPoint PPTX downloaded successfully!' });
    } catch (err: any) {
      setStatusMessage({ type: 'error', text: `PPTX Error: ${err?.message}` });
    } finally {
      setTimeout(() => setStatusMessage(null), 4000);
    }
  };

  // Export Asset ZIP
  const handleExportZip = async () => {
    setStatusMessage({ type: 'info', text: 'Packaging images, CSV specs, and README manifest into ZIP...' });
    try {
      await exportPresentationAssetZip(presentation);
      setStatusMessage({ type: 'success', text: 'Asset package ZIP downloaded successfully!' });
    } catch (err: any) {
      setStatusMessage({ type: 'error', text: `ZIP Error: ${err?.message}` });
    } finally {
      setTimeout(() => setStatusMessage(null), 4000);
    }
  };

  // Single-Style Visual Regeneration Handler
  const handleOpenRegenModal = (styleIdx: number, type: 'standalone' | 'editorial') => {
    const style = presentation.commercialStyles[styleIdx];
    if (!style) return;
    setRegenModalStyleIndex(styleIdx);
    setRegenTargetType(type);
    setRegenPrompt(
      type === 'editorial'
        ? style.aiImagePrompts.editorialLifestylePrompt
        : style.aiImagePrompts.cleanFlatSketchPrompt
    );
  };

  const handleExecuteSingleRegen = async () => {
    if (regenModalStyleIndex === null) return;
    setIsRegeneratingSingle(true);

    const style = presentation.commercialStyles[regenModalStyleIndex];

    try {
      const res = await providerService.generateSingleStyleImage({
        prompt: regenPrompt,
        negativePrompt: regenNegativePrompt,
        aspectRatio: regenAspectRatio,
        styleNumber: style.styleNumber,
        isFlatCad: regenTargetType === 'standalone',
      });

      if (res.success && res.imageUrl) {
        const updatedStyles = [...presentation.commercialStyles] as [
          CommercialStyleSpec,
          CommercialStyleSpec,
          CommercialStyleSpec,
          CommercialStyleSpec
        ];

        if (regenTargetType === 'editorial') {
          updatedStyles[regenModalStyleIndex] = {
            ...updatedStyles[regenModalStyleIndex],
            modelWearingProductImage: res.imageUrl,
          };
        } else {
          updatedStyles[regenModalStyleIndex] = {
            ...updatedStyles[regenModalStyleIndex],
            standaloneProductImage: res.imageUrl,
          };
        }

        const updatedPres = { ...presentation, commercialStyles: updatedStyles };
        setPresentation(updatedPres);
        trendPresentationService.savePresentation(updatedPres);
        setStatusMessage({
          type: 'success',
          text: `Updated visual for Style ${style.styleNumber}!`,
        });
        setRegenModalStyleIndex(null);
      } else {
        setStatusMessage({
          type: 'error',
          text: res.message || 'Image generation completed without visual output.',
        });
      }
    } catch (err: any) {
      setStatusMessage({ type: 'error', text: err?.message || 'Failed to regenerate image.' });
    } finally {
      setIsRegeneratingSingle(false);
      setTimeout(() => setStatusMessage(null), 4000);
    }
  };

  // Single-Style Custom Image Upload Handler
  const handleUploadImageForStyle = (
    e: React.ChangeEvent<HTMLInputElement>,
    styleIdx: number,
    targetType: 'standalone' | 'editorial'
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      const base64Data = reader.result as string;
      const updatedStyles = [...presentation.commercialStyles] as [
        CommercialStyleSpec,
        CommercialStyleSpec,
        CommercialStyleSpec,
        CommercialStyleSpec
      ];

      if (targetType === 'editorial') {
        updatedStyles[styleIdx] = {
          ...updatedStyles[styleIdx],
          modelWearingProductImage: base64Data,
        };
      } else {
        updatedStyles[styleIdx] = {
          ...updatedStyles[styleIdx],
          standaloneProductImage: base64Data,
        };
      }

      const updatedPres = { ...presentation, commercialStyles: updatedStyles };
      setPresentation(updatedPres);
      trendPresentationService.savePresentation(updatedPres);
      setStatusMessage({
        type: 'success',
        text: `Custom ${targetType} photo uploaded for ${updatedStyles[styleIdx].styleNumber}!`,
      });
      setTimeout(() => setStatusMessage(null), 3500);
    };
    reader.readAsDataURL(file);
  };

  // Handle copy to clipboard
  const handleCopy = (text: string, key: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => {
      setCopiedKey(null);
    }, 2500);
  };

  // Export JSON
  const handleExportJson = () => {
    const jsonString = `data:text/json;charset=utf-8,${encodeURIComponent(
      JSON.stringify(presentation, null, 2)
    )}`;
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute('href', jsonString);
    downloadAnchor.setAttribute(
      'download',
      `ArinaGlobal_${presentation.metadata.targetMarket}_${presentation.metadata.season}_${presentation.metadata.division}_6PagePresentation.json`
    );
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  // --------------------------------------------------------------------
  // Modular Slide Renderers
  // --------------------------------------------------------------------

  // Slide Controls Toolbar (Move up/down, hide, edit)
  const renderSlideControls = (slideId: string, title: string) => (
    <div className="flex items-center justify-between bg-slate-100/90 border border-slate-200 px-3 py-1.5 rounded-lg text-xs mb-2 print:hidden">
      <div className="flex items-center gap-2">
        <span className="font-bold text-slate-700">Slide ID: {slideId}</span>
        {slidesConfig.editedTitles?.[slideId] && (
          <span className="text-[10px] text-teal-800 bg-teal-100 px-1.5 py-0.2 rounded font-semibold">
            Custom Title
          </span>
        )}
      </div>

      <div className="flex items-center gap-1.5">
        <button
          onClick={() => handleStartEditSlide(slideId, title)}
          className="rounded p-1 text-slate-600 hover:text-slate-900 hover:bg-slate-200 transition-colors"
          title="Edit Slide Title & Notes"
        >
          <Edit2 className="h-3.5 w-3.5" />
        </button>

        <button
          onClick={() => handleMoveSlide(slideId, 'up')}
          className="rounded p-1 text-slate-600 hover:text-slate-900 hover:bg-slate-200 transition-colors"
          title="Move Slide Up"
        >
          <ArrowUp className="h-3.5 w-3.5" />
        </button>

        <button
          onClick={() => handleMoveSlide(slideId, 'down')}
          className="rounded p-1 text-slate-600 hover:text-slate-900 hover:bg-slate-200 transition-colors"
          title="Move Slide Down"
        >
          <ArrowDown className="h-3.5 w-3.5" />
        </button>

        <button
          onClick={() => handleToggleHideSlide(slideId)}
          className="rounded p-1 text-slate-600 hover:text-slate-900 hover:bg-slate-200 transition-colors"
          title="Hide from Presentation View"
        >
          <EyeOff className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );

  // 1. Cover Slide
  const renderCoverSlide = (pageNum: number = 1, totalPages: number = 7) => (
    <div
      id="slide-page-1"
      className="rounded-2xl border border-slate-700/60 bg-gradient-to-br from-[#0c1527] via-[#101c36] to-[#16274a] text-white p-8 sm:p-12 shadow-xl min-h-[520px] flex flex-col justify-between relative overflow-hidden print:min-h-screen"
      style={{ breakAfter: 'page', pageBreakAfter: 'always' }}
    >
      <div className="absolute inset-0 bg-[radial-gradient(#38bdf8_1px,transparent_1px)] [background-size:24px_24px] opacity-10 pointer-events-none" />

      {/* Top Header Credentials */}
      <div className="relative z-10 flex flex-wrap items-center justify-between gap-4 border-b border-slate-700/60 pb-6">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="rounded bg-teal-400/20 text-teal-300 border border-teal-400/40 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-widest font-mono">
              EXECUTIVE PITCH DECK · PAGE {pageNum} OF {totalPages}
            </span>
            <span className="rounded bg-slate-800 text-slate-300 px-2 py-0.5 text-[10px] font-bold font-mono">
              {presentation.metadata.confidentiality || 'STRICTLY CONFIDENTIAL'}
            </span>
          </div>
          <p className="text-xs text-slate-400 font-mono">
            Target Market: <span className="text-white font-bold">{presentation.metadata.targetMarket}</span> · Season:{' '}
            <span className="text-white font-bold">{presentation.metadata.season}</span> · Division:{' '}
            <span className="text-white font-bold">{presentation.metadata.division}</span>
          </p>
        </div>

        <div className="text-right">
          <div className="flex items-center gap-1.5 justify-end text-xs font-bold text-teal-300">
            <Building2 className="h-4 w-4 text-teal-400" />
            <span>{presentation.metadata.companyName}</span>
          </div>
          <p className="text-[11px] font-mono text-slate-400">
            {presentation.metadata.factoryUnits}
          </p>
        </div>
      </div>

      {/* Center Title Content */}
      <div className="relative z-10 my-8 space-y-4 max-w-4xl">
        <div className="inline-flex items-center gap-2 rounded-full bg-teal-500/10 border border-teal-400/30 px-3.5 py-1 text-xs text-teal-300 font-semibold">
          <Sparkles className="h-3.5 w-3.5 text-teal-400" />
          <span>{presentation.metadata.productCategory}</span>
        </div>

        <h1 className="text-3xl sm:text-5xl font-black tracking-tight text-white leading-tight">
          {slidesConfig.editedTitles?.['cover'] || presentation.metadata.deckTitle}
        </h1>

        <p className="text-base sm:text-lg text-slate-300 leading-relaxed font-light">
          {presentation.metadata.deckSubtitle}
        </p>

        <div className="pt-4 flex flex-wrap items-center gap-4 text-xs font-mono text-slate-400">
          <div className="rounded-lg bg-slate-800/80 border border-slate-700 px-3 py-2">
            <span className="text-slate-500 block text-[10px] uppercase font-bold">Client Target Profile</span>
            <span className="text-white font-sans font-medium">{presentation.metadata.buyerName || presentation.metadata.clientTargetProfile}</span>
          </div>
          <div className="rounded-lg bg-slate-800/80 border border-slate-700 px-3 py-2">
            <span className="text-slate-500 block text-[10px] uppercase font-bold">Lead Merchandiser</span>
            <span className="text-white font-sans font-medium">{presentation.metadata.leadMerchandiser}</span>
          </div>
          <div className="rounded-lg bg-slate-800/80 border border-slate-700 px-3 py-2">
            <span className="text-slate-500 block text-[10px] uppercase font-bold">Date Generated</span>
            <span className="text-teal-300 font-mono font-medium">{presentation.metadata.dateGenerated}</span>
          </div>
        </div>
      </div>

      {/* Bottom Footer Credentials */}
      <div className="relative z-10 flex flex-wrap items-center justify-between gap-4 border-t border-slate-700/60 pt-6 text-xs text-slate-400 font-mono">
        <span>Arina Global Sourcing Co. • Ashulia & Gazipur Units • DEPZ Dhaka</span>
        <span>Confidential Export Production Allocation Deck</span>
      </div>
    </div>
  );

  // 2. Sourced Trend Intelligence Slide
  const renderTrendIntelligenceSlide = (pageNum: number = 2, totalPages: number = 7) => {
    const research = presentation.trendResearch;
    return (
      <div
        id="slide-page-2"
        className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-sm space-y-6 print:min-h-screen"
        style={{ breakAfter: 'page', pageBreakAfter: 'always' }}
      >
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="rounded bg-teal-100 text-teal-800 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider font-mono">
                PAGE {pageNum} OF {totalPages}
              </span>
              <h2 className="text-xl font-bold tracking-tight text-slate-900">
                {slidesConfig.editedTitles?.['research'] || 'Trend Intelligence & Sourced Research'}
              </h2>
            </div>
            <p className="text-xs text-slate-500">
              Traceable Trade Intelligence as of {research?.asOfDate || '2026'} · {presentation.metadata.targetMarket} Market · Season {presentation.metadata.season}
            </p>
          </div>

          <span
            className={`rounded px-2.5 py-1 text-xs font-bold uppercase tracking-wider ${
              research?.isDeskHypothesis
                ? 'bg-amber-50 text-amber-800 border border-amber-200'
                : 'bg-emerald-50 text-emerald-800 border border-emerald-200'
            }`}
          >
            {research?.isDeskHypothesis ? 'Desk Hypothesis (Validation Pending)' : 'Trade Assortment Grounded'}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-2">
            <span className="text-[10px] uppercase font-bold text-slate-500 block">
              Macroeconomic & Regulatory Drivers
            </span>
            <p className="text-xs text-slate-700 leading-relaxed font-normal">
              {research?.macroeconomicDrivers || presentation.moodAndColorDirection.macroeconomicDrivers}
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-2">
            <span className="text-[10px] uppercase font-bold text-slate-500 block">
              Consumer Lifestyle Shifts & Silhouette Direction
            </span>
            <p className="text-xs text-slate-700 leading-relaxed font-normal">
              {research?.consumerLifestyleShifts || presentation.moodAndColorDirection.consumerLifestyleShifts}
            </p>
          </div>
        </div>

        {/* Traceable Sources Table */}
        <div className="space-y-3">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800">
            Dated Trade Citations & Industry Assortments
          </h3>

          <div className="border border-slate-200 rounded-xl overflow-hidden divide-y divide-slate-100 bg-white">
            {research?.sources?.map((s, idx) => (
              <div key={idx} className="p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-slate-900">{s.title}</span>
                    <span className="rounded bg-slate-100 text-slate-600 px-2 py-0.5 text-[10px] font-mono">
                      {s.publisher} • {s.publicationDate}
                    </span>
                  </div>
                  <p className="text-slate-600 text-[11px]">{s.claimSupported}</p>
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
                    className="text-teal-700 hover:text-teal-900 inline-flex items-center gap-1 text-[11px] font-semibold"
                  >
                    <span>Verify</span>
                    <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Risks Note */}
        {research?.risksAndCounterSignals && (
          <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-3.5 text-xs text-amber-900 space-y-1">
            <span className="font-bold flex items-center gap-1.5">
              <AlertTriangle className="h-4 w-4 text-amber-700" />
              <span>Sourcing Risk Analysis & Counter-Signals</span>
            </span>
            <p className="text-[11px] text-amber-800 leading-relaxed">
              {research.risksAndCounterSignals}
            </p>
          </div>
        )}
      </div>
    );
  };

  // 3. Mood & Color Direction Slide
  const renderMoodSlide = (pageNum: number = 3, totalPages: number = 7) => (
    <div
      id="slide-page-3"
      className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-sm space-y-6 print:min-h-screen"
      style={{ breakAfter: 'page', pageBreakAfter: 'always' }}
    >
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="rounded bg-teal-100 text-teal-800 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider font-mono">
              PAGE {pageNum} OF {totalPages}
            </span>
            <h2 className="text-xl font-bold tracking-tight text-slate-900">
              {slidesConfig.editedTitles?.['mood'] || 'Mood, Fabrication & 6-Color Direction'}
            </h2>
          </div>
          <p className="text-xs text-slate-500">
            Tailored 6-color commercial palette for {presentation.metadata.targetMarket} · Season {presentation.metadata.season}
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs font-mono text-slate-600 bg-slate-100 px-3 py-1.5 rounded-lg">
          <Palette className="h-4 w-4 text-teal-600" />
          <span>{presentation.moodAndColorDirection.colorStoryTitle}</span>
        </div>
      </div>

      {/* Core Fabric Directions */}
      <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-1.5 text-xs">
        <span className="text-[10px] uppercase font-bold text-slate-500 block">
          Core & Seasonal Fabric Directions
        </span>
        <p className="text-slate-800 leading-relaxed font-normal">
          {presentation.moodAndColorDirection.fabricAndTextileDirections}
        </p>
      </div>

      {/* Tailored 6-Color Palette Grid */}
      <div className="space-y-3 pt-2">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
            <span>Tailored 6-Color Palette</span>
            <span className="text-xs font-mono font-normal text-slate-500">
              (TCX Standard Codes & HEX Values)
            </span>
          </h3>
          <span className="text-[11px] font-mono text-teal-700 bg-teal-50 border border-teal-200 px-2.5 py-0.5 rounded">
            Strict Colorfastness & Reactive Dye Standards
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
          {presentation.moodAndColorDirection.palette.map((color: ColorPaletteItem) => (
            <div
              key={color.id}
              className="rounded-xl border border-slate-200 bg-white overflow-hidden shadow-2xs hover:shadow-md transition-shadow flex flex-col justify-between"
            >
              <div
                className="h-28 w-full p-2.5 flex flex-col justify-between relative group"
                style={{ backgroundColor: color.hexCode }}
              >
                <span className="inline-block rounded bg-black/50 backdrop-blur-xs px-2 py-0.5 text-[9px] font-bold text-white uppercase tracking-wider self-start">
                  {color.usageRole}
                </span>

                <button
                  onClick={() => handleCopy(color.hexCode, `hex-${color.id}`)}
                  className="self-end rounded bg-black/60 hover:bg-black/80 p-1 text-white opacity-0 group-hover:opacity-100 transition-opacity"
                  title="Copy HEX Code"
                >
                  {copiedKey === `hex-${color.id}` ? (
                    <Check className="h-3 w-3 text-emerald-400" />
                  ) : (
                    <Copy className="h-3 w-3" />
                  )}
                </button>
              </div>

              <div className="p-3 space-y-1.5 flex-1 flex flex-col justify-between bg-white text-xs">
                <div>
                  <h4 className="font-bold text-slate-900 leading-snug line-clamp-1">
                    {color.name}
                  </h4>
                  <p className="text-[11px] font-mono font-medium text-slate-500">
                    {color.pantoneCode}
                  </p>
                  <p className="text-[11px] font-mono font-bold text-teal-700">
                    {color.hexCode}
                  </p>
                </div>
                <p className="text-[10px] text-slate-600 line-clamp-3 leading-relaxed pt-1 border-t border-slate-100">
                  {color.description}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );

  // 4. Commercial Style Slide (Side-by-side CAD and on-model visual)
  const renderStyleSlide = (
    style: CommercialStyleSpec,
    styleIndex: number,
    pageNum: number,
    totalPages: number = 7
  ) => {
    const slideId = `style-${styleIndex}`;
    const customTitle = slidesConfig.editedTitles?.[slideId];

    return (
      <div
        id={`slide-page-${pageNum}`}
        className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-sm space-y-6 print:min-h-screen"
        style={{ breakAfter: 'page', pageBreakAfter: 'always' }}
      >
        {renderSlideControls(slideId, style.commercialName)}

        {/* Style Header Bar */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-200 pb-5">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="rounded bg-teal-100 text-teal-800 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider font-mono">
                PAGE {pageNum} OF {totalPages} · STYLE 0{styleIndex + 1} OF 04
              </span>
              <span className="rounded bg-slate-900 text-white px-2 py-0.5 text-[11px] font-mono font-bold">
                {style.styleNumber}
              </span>
              <span className="rounded bg-slate-100 text-slate-700 px-2 py-0.5 text-[11px] font-medium">
                {style.category}
              </span>
            </div>
            <h2 className="text-2xl font-black tracking-tight text-slate-900">
              {customTitle || style.commercialName}
            </h2>
            <p className="text-xs text-slate-600 font-medium">
              Silhouette: <span className="text-slate-900 font-semibold">{style.silhouette}</span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {onSelectStyleForCosting && (
              <button
                onClick={() => onSelectStyleForCosting(style.styleNumber)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-teal-300 bg-teal-50 px-3 py-1.5 text-xs font-bold text-teal-800 hover:bg-teal-100 transition-colors"
              >
                <Scissors className="h-3.5 w-3.5" />
                <span>Costing in FOB Engine</span>
              </button>
            )}

            <button
              onClick={() => handleCopy(JSON.stringify(style, null, 2), `style-${style.styleNumber}`)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
            >
              {copiedKey === `style-${style.styleNumber}` ? (
                <Check className="h-3.5 w-3.5 text-emerald-600" />
              ) : (
                <Copy className="h-3.5 w-3.5 text-slate-500" />
              )}
              <span>{copiedKey === `style-${style.styleNumber}` ? 'Specs Copied' : 'Copy Specs'}</span>
            </button>
          </div>
        </div>

        {/* Side-by-Side Visual Renderings: Standalone Garment Photo & On-Model Editorial Photo */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
          {/* Visual 1: Standalone Apparel Product Photo */}
          <div className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-2xs space-y-2.5">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-900 flex items-center gap-1.5">
                <Scissors className="h-3.5 w-3.5 text-teal-600" />
                <span>Original Garment CAD / Flat View</span>
              </span>
              <div className="flex items-center gap-1.5">
                <label className="cursor-pointer text-[10px] text-teal-700 hover:text-teal-900 font-bold border border-teal-200 bg-teal-50 px-2 py-0.5 rounded">
                  <span>Upload</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => handleUploadImageForStyle(e, styleIndex, 'standalone')}
                  />
                </label>
                <button
                  onClick={() => handleOpenRegenModal(styleIndex, 'standalone')}
                  className="text-[10px] text-slate-600 hover:text-slate-900 border border-slate-200 bg-slate-50 px-2 py-0.5 rounded font-semibold"
                >
                  Regenerate
                </button>
              </div>
            </div>
            <div className="relative aspect-[4/3] rounded-lg overflow-hidden bg-slate-50 border border-slate-100 flex items-center justify-center">
              <img
                src={
                  style.standaloneProductImage ||
                  generateStandaloneProductSvg({
                    styleCode: style.styleNumber,
                    garmentName: style.commercialName,
                    category: style.category,
                    primaryColor: '#638271',
                    fabricText: `${style.technicalFabrication.composition} · ${style.technicalFabrication.weightGsmOrGauge}`,
                  })
                }
                alt={`${style.commercialName} - Standalone Product`}
                className="w-full h-full object-contain"
              />
            </div>
            <div className="flex items-center justify-between text-[11px] text-slate-500 pt-0.5">
              <span className="font-mono font-bold text-slate-800">{style.styleNumber}</span>
              <span className="text-teal-700 font-semibold">{style.technicalFabrication.weightGsmOrGauge}</span>
            </div>
          </div>

          {/* Visual 2: Editorial On-Model Lifestyle Photo */}
          <div className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-2xs space-y-2.5">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-900 flex items-center gap-1.5">
                <Camera className="h-3.5 w-3.5 text-sky-600" />
                <span>Editorial On-Model Lifestyle View</span>
              </span>
              <div className="flex items-center gap-1.5">
                <label className="cursor-pointer text-[10px] text-sky-700 hover:text-sky-900 font-bold border border-sky-200 bg-sky-50 px-2 py-0.5 rounded">
                  <span>Upload</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => handleUploadImageForStyle(e, styleIndex, 'editorial')}
                  />
                </label>
                <button
                  onClick={() => handleOpenRegenModal(styleIndex, 'editorial')}
                  className="text-[10px] text-slate-600 hover:text-slate-900 border border-slate-200 bg-slate-50 px-2 py-0.5 rounded font-semibold"
                >
                  Regenerate
                </button>
              </div>
            </div>
            <div className="relative aspect-[4/3] rounded-lg overflow-hidden bg-slate-50 border border-slate-100 flex items-center justify-center">
              <img
                src={
                  style.modelWearingProductImage ||
                  generateEditorialModelSvg({
                    styleCode: style.styleNumber,
                    garmentName: style.commercialName,
                    modelGender: presentation.metadata.division === 'Ladies' ? 'women' : 'men',
                    settingTitle: `${presentation.metadata.targetMarket} Retail Campaign Shoot`,
                    primaryColor: '#638271',
                    seasonBadge: `${presentation.metadata.season} ${presentation.metadata.division.toUpperCase()}`,
                  })
                }
                alt={`${style.commercialName} - Model Wearing`}
                className="w-full h-full object-contain"
              />
            </div>
            <div className="flex items-center justify-between text-[11px] text-slate-500 pt-0.5">
              <span className="truncate max-w-[220px] font-medium text-slate-700">
                {presentation.metadata.targetMarket} Retail Campaign Aesthetic
              </span>
              <span className="font-bold text-slate-900">{presentation.metadata.season}</span>
            </div>
          </div>
        </div>

        {/* Technical Fabrication & Construction Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 space-y-4">
            {/* Fabrication */}
            <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 space-y-3">
              <div className="flex items-center justify-between border-b border-slate-200/80 pb-2">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900 flex items-center gap-2">
                  <Scissors className="h-4 w-4 text-teal-600" />
                  <span>Technical Fabrication</span>
                </h3>
                <span className="rounded bg-teal-600 text-white font-mono px-2 py-0.5 text-[10px] font-bold">
                  {style.technicalFabrication.weightGsmOrGauge}
                </span>
              </div>

              <div className="space-y-2 text-xs">
                <div>
                  <span className="text-[11px] text-slate-500 font-medium block">Yarn / Composition:</span>
                  <span className="font-semibold text-slate-900">{style.technicalFabrication.composition}</span>
                </div>
                <div>
                  <span className="text-[11px] text-slate-500 font-medium block">Structure & Gauge:</span>
                  <span className="font-medium text-slate-800">{style.technicalFabrication.fabricWeaveOrKnit}</span>
                </div>
                <div>
                  <span className="text-[11px] text-slate-500 font-medium block">Yarn Count / Finish:</span>
                  <span className="font-medium text-slate-800">{style.technicalFabrication.yarnCountOrFinish}</span>
                </div>
                <div className="pt-1">
                  <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-1">
                    Certifications:
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {style.technicalFabrication.certifications.map((cert: string) => (
                      <span
                        key={cert}
                        className="rounded-full bg-emerald-100 text-emerald-800 px-2.5 py-0.5 text-[10px] font-bold flex items-center gap-1"
                      >
                        <ShieldCheck className="h-3 w-3 text-emerald-600" />
                        {cert}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Fit Block */}
            <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 space-y-3">
              <div className="flex items-center justify-between border-b border-slate-200/80 pb-2">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900 flex items-center gap-2">
                  <Tag className="h-4 w-4 text-sky-600" />
                  <span>Fit Block & Sizing Scale</span>
                </h3>
                <span className="rounded bg-sky-100 text-sky-800 font-mono px-2 py-0.5 text-[10px] font-bold">
                  {style.fitBlockAndSizing.fitBlockName}
                </span>
              </div>
              <div className="space-y-2 text-xs">
                <div>
                  <span className="text-[11px] text-slate-500 font-medium block">Sizing Scale:</span>
                  <span className="font-bold text-slate-900">{style.fitBlockAndSizing.sizingScale}</span>
                </div>
                <div>
                  <span className="text-[11px] text-slate-500 font-medium block">Sample POM Spec:</span>
                  <span className="font-mono text-slate-800 text-[11px]">
                    {style.fitBlockAndSizing.targetMeasurementsSample}
                  </span>
                </div>
                <div>
                  <span className="text-[11px] text-slate-500 font-medium block">Grading Summary:</span>
                  <span className="text-slate-700 text-xs">
                    {style.fitBlockAndSizing.gradingRatioSummary}
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7 space-y-4">
            {/* Construction Specs */}
            <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900 border-b border-slate-200 pb-2 flex items-center gap-2">
                <Scissors className="h-4 w-4 text-slate-700" />
                <span>Key Details & Construction Specs</span>
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="rounded-lg bg-slate-50 p-2.5 space-y-1">
                  <span className="text-[10px] uppercase font-bold text-slate-500 block">Seams & Stitching</span>
                  <p className="text-slate-800 leading-snug">{style.keyDetailsAndConstruction.seamAndStitchSpecs}</p>
                </div>
                <div className="rounded-lg bg-slate-50 p-2.5 space-y-1">
                  <span className="text-[10px] uppercase font-bold text-slate-500 block">Neckline / Collar</span>
                  <p className="text-slate-800 leading-snug">{style.keyDetailsAndConstruction.necklineOrCollar}</p>
                </div>
                <div className="rounded-lg bg-slate-50 p-2.5 space-y-1">
                  <span className="text-[10px] uppercase font-bold text-slate-500 block">Sleeve & Cuff</span>
                  <p className="text-slate-800 leading-snug">{style.keyDetailsAndConstruction.sleeveAndCuff}</p>
                </div>
                <div className="rounded-lg bg-slate-50 p-2.5 space-y-1">
                  <span className="text-[10px] uppercase font-bold text-slate-500 block">Closures & Trims</span>
                  <p className="text-slate-800 leading-snug">{style.keyDetailsAndConstruction.closureAndHardware}</p>
                </div>
              </div>

              {/* Feasibility Note */}
              <div className="rounded-lg bg-teal-50/60 border border-teal-100 p-2.5 text-xs text-teal-900">
                <span className="font-bold block text-[11px] mb-0.5">Factory Production Feasibility Note:</span>
                <p className="text-[11px] text-teal-800">
                  {style.productionFeasibilityNote || 'Standard line balancing in Gazipur RMG facility. Dedicated needle inspection & reactive dye wash lot control.'}
                </p>
              </div>
            </div>

            {/* AI Prompts */}
            <div className="rounded-xl border border-teal-200 bg-teal-50/30 p-4 space-y-2 text-xs">
              <span className="font-bold uppercase tracking-wider text-teal-950 flex items-center justify-between">
                <span>Garment AI Image Prompts</span>
                <span className="text-[10px] text-teal-700 font-mono">1-Click Copy Ready</span>
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                <div className="rounded-lg bg-white border border-teal-200 p-2.5 space-y-1">
                  <span className="text-[10px] font-bold text-slate-600 block">CAD Flat Prompt</span>
                  <p className="text-[11px] text-slate-700 line-clamp-3 font-mono">
                    {style.aiImagePrompts.cleanFlatSketchPrompt}
                  </p>
                </div>
                <div className="rounded-lg bg-white border border-teal-200 p-2.5 space-y-1">
                  <span className="text-[10px] font-bold text-slate-600 block">Editorial Lifestyle Prompt</span>
                  <p className="text-[11px] text-slate-700 line-clamp-3 font-mono">
                    {style.aiImagePrompts.editorialLifestylePrompt}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  };

  // 5. Commercial Sourcing Terms Slide (Final Page / Page 7)
  const renderCommercialTermsSlide = (pageNum: number = 7, totalPages: number = 7) => {
    const terms = presentation.commercialTermsEstimate || {
      targetCostBand: '$4.20 - $7.80 FOB Chittagong',
      estimatedMoq: '1,200 pcs / colorway (3,000 pcs / style)',
      leadTimeWindow: '60 - 75 days ex-factory post lab dip approval',
      samplingTime: '7 - 10 working days for proto sample',
      disclaimer: 'Preliminary estimates for buyer budgeting. Final price confirmed upon sample seal and tech pack review.',
    };

    return (
      <div
        id="slide-page-7"
        className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-sm space-y-6 print:min-h-screen"
        style={{ breakAfter: 'page', pageBreakAfter: 'always' }}
      >
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="rounded bg-teal-100 text-teal-800 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider font-mono">
                PAGE {pageNum} OF {totalPages}
              </span>
              <h2 className="text-xl font-bold tracking-tight text-slate-900">
                {slidesConfig.editedTitles?.['terms'] || 'Commercial Sourcing Terms & Execution'}
              </h2>
            </div>
            <p className="text-xs text-slate-500">
              Arina Global Sourcing Co. • Ashulia & Gazipur Units • DEPZ Dhaka
            </p>
          </div>
        </div>

        {/* 4 Metrics */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 text-center space-y-1">
            <span className="text-[10px] uppercase font-bold text-teal-700 block">Target FOB Cost Band</span>
            <span className="text-lg font-black text-slate-900 block">{terms.targetCostBand}</span>
            <span className="text-[11px] text-slate-500">FOB Chittagong Port (USD)</span>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 text-center space-y-1">
            <span className="text-[10px] uppercase font-bold text-teal-700 block">Minimum Order Qty</span>
            <span className="text-lg font-black text-slate-900 block">{terms.estimatedMoq}</span>
            <span className="text-[11px] text-slate-500">Fabric dyeing batch efficiency</span>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 text-center space-y-1">
            <span className="text-[10px] uppercase font-bold text-teal-700 block">Production Lead Time</span>
            <span className="text-lg font-black text-slate-900 block">{terms.leadTimeWindow}</span>
            <span className="text-[11px] text-slate-500">From fabric signoff to ex-factory</span>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 text-center space-y-1">
            <span className="text-[10px] uppercase font-bold text-teal-700 block">Proto Sampling Turnaround</span>
            <span className="text-lg font-black text-slate-900 block">{terms.samplingTime}</span>
            <span className="text-[11px] text-slate-500">Dedicated pattern room</span>
          </div>
        </div>

        {/* Manufacturing Facilities Box */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-3">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900">
            Manufacturing Units & Compliance Accreditations
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs text-slate-700">
            <div className="space-y-1.5 rounded-lg bg-slate-50 p-3">
              <span className="font-bold text-slate-900 block">Ashulia Knitwear Division</span>
              <p className="text-[11px] text-slate-600 leading-relaxed">
                24 circular knitting lines (Mayer & Cie / Terrot), in-house reactive piece dyeing, stenter finishing, and compacting. Daily capacity: 35,000 pcs.
              </p>
            </div>

            <div className="space-y-1.5 rounded-lg bg-slate-50 p-3">
              <span className="font-bold text-slate-900 block">Gazipur Woven & Outerwear Unit</span>
              <p className="text-[11px] text-slate-600 leading-relaxed">
                32 sewing lines, automated Gerber CAD spreading & cutting, seam-sealing machinery, and dedicated QA audit tunnels. Daily capacity: 22,000 pcs.
              </p>
            </div>
          </div>

          <div className="pt-2 flex flex-wrap items-center gap-2 text-xs">
            <span className="rounded-full bg-emerald-100 text-emerald-800 px-3 py-1 font-bold flex items-center gap-1 text-[11px]">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
              OEKO-TEX Standard 100 Class 1
            </span>
            <span className="rounded-full bg-sky-100 text-sky-800 px-3 py-1 font-bold flex items-center gap-1 text-[11px]">
              <ShieldCheck className="h-3.5 w-3.5 text-sky-600" />
              BSCI & SEDEX SMETA Audited
            </span>
            <span className="rounded-full bg-amber-100 text-amber-800 px-3 py-1 font-bold flex items-center gap-1 text-[11px]">
              <ShieldCheck className="h-3.5 w-3.5 text-amber-600" />
              WRAP Gold Certified
            </span>
            <span className="rounded-full bg-purple-100 text-purple-800 px-3 py-1 font-bold flex items-center gap-1 text-[11px]">
              <Globe className="h-3.5 w-3.5 text-purple-600" />
              UK DCTS / EU GSP Duty Benefits
            </span>
          </div>
        </div>

        <p className="text-[11px] text-slate-500 text-center leading-relaxed">
          {terms.disclaimer}
        </p>
      </div>
    );
  };

  return (
    <div
      className={`space-y-6 ${
        isFullscreen
          ? 'fixed inset-0 z-50 bg-slate-950 text-white p-6 overflow-y-auto'
          : ''
      }`}
    >
      {/* Top Controls Bar */}
      <div className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-xs flex flex-wrap items-center justify-between gap-4">
        {/* View Mode Toggle */}
        <div className="flex items-center gap-2">
          <div className="flex items-center bg-slate-100 p-1 rounded-xl">
            <button
              onClick={() => setViewMode('document')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all ${
                viewMode === 'document'
                  ? 'bg-teal-600 text-white shadow-2xs'
                  : 'text-slate-700 hover:text-slate-900'
              }`}
            >
              <FileText className="h-3.5 w-3.5" />
              <span>Full Proposal View (All Slides Visible)</span>
            </button>

            <button
              onClick={() => setViewMode('carousel')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all ${
                viewMode === 'carousel'
                  ? 'bg-[#0f1c3f] text-white shadow-2xs'
                  : 'text-slate-700 hover:text-slate-900'
              }`}
            >
              <Layers className="h-3.5 w-3.5" />
              <span>Slide Carousel</span>
            </button>
          </div>
        </div>

        {/* Global Export Suite */}
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            onClick={handleExportPptx}
            className="inline-flex items-center gap-1.5 rounded-lg bg-teal-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-teal-700 transition-colors shadow-2xs"
            title="Download native PowerPoint presentation"
          >
            <FileSpreadsheet className="h-3.5 w-3.5" />
            <span>PPTX</span>
          </button>

          <button
            onClick={handleExportPdf}
            disabled={isExportingPdf}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#0f1c3f] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 transition-colors shadow-2xs disabled:opacity-60"
            title="Download landscape PDF"
          >
            <Download className="h-3.5 w-3.5 text-teal-400" />
            <span>PDF</span>
          </button>

          <button
            onClick={handleExportZip}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors shadow-2xs"
            title="Export ZIP Package with images, CSV specs & manifest"
          >
            <Archive className="h-3.5 w-3.5 text-slate-500" />
            <span>Asset ZIP</span>
          </button>

          <button
            onClick={handleExportJson}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
          >
            <FileCode className="h-3.5 w-3.5 text-slate-500" />
            <span>JSON</span>
          </button>

          <button
            onClick={() => setIsFullscreen(!isFullscreen)}
            className="rounded-lg border border-slate-300 p-1.5 text-slate-700 hover:bg-slate-100"
            title={isFullscreen ? 'Exit Fullscreen' : 'View Fullscreen Presentation'}
          >
            {isFullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Slide Navigation Ribbon (when in Carousel mode) */}
      {viewMode === 'carousel' && (
        <div className="rounded-xl border border-slate-200 bg-white p-3 shadow-xs flex flex-wrap items-center justify-between gap-3 animate-in fade-in">
          <div className="flex items-center gap-1.5 overflow-x-auto py-1">
            {[
              { index: 0, label: '1: Cover' },
              { index: 1, label: '2: Research & Sources' },
              { index: 2, label: '3: Mood & Colors' },
              { index: 3, label: `4: Style 1 (${presentation.commercialStyles[0]?.styleNumber || '01'})` },
              { index: 4, label: `5: Style 2 (${presentation.commercialStyles[1]?.styleNumber || '02'})` },
              { index: 5, label: `6: Style 3 (${presentation.commercialStyles[2]?.styleNumber || '03'})` },
              { index: 6, label: `7: Style 4 (${presentation.commercialStyles[3]?.styleNumber || '04'})` },
              { index: 7, label: '8: Terms & Execution' },
            ].map((tab) => (
              <button
                key={tab.index}
                onClick={() => setActiveSlide(tab.index)}
                className={`rounded-lg px-3 py-1.5 text-xs font-bold transition-all shrink-0 ${
                  activeSlide === tab.index
                    ? 'bg-[#0f1c3f] text-white shadow-2xs'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setActiveSlide((prev) => Math.max(prev - 1, 0))}
              disabled={activeSlide === 0}
              className="rounded-lg border border-slate-300 p-1.5 text-slate-700 hover:bg-slate-100 disabled:opacity-30 disabled:pointer-events-none"
              title="Previous Slide"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>

            <span className="text-xs font-mono font-bold text-slate-700">
              Slide {activeSlide + 1} of 8
            </span>

            <button
              onClick={() => setActiveSlide((prev) => Math.min(prev + 1, 7))}
              disabled={activeSlide === 7}
              className="rounded-lg border border-slate-300 p-1.5 text-slate-700 hover:bg-slate-100 disabled:opacity-30 disabled:pointer-events-none"
              title="Next Slide"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* Live Notification Banner */}
      {statusMessage && (
        <div
          className={`rounded-lg p-3 text-xs flex items-center justify-between gap-2 animate-in fade-in ${
            statusMessage.type === 'success'
              ? 'bg-emerald-50 border border-emerald-200 text-emerald-900'
              : statusMessage.type === 'error'
              ? 'bg-rose-50 border border-rose-200 text-rose-900'
              : 'bg-teal-50 border border-teal-200 text-teal-900'
          }`}
        >
          <div className="flex items-center gap-2">
            {statusMessage.type === 'success' ? (
              <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
            ) : (
              <AlertCircle className="h-4 w-4 text-teal-600 shrink-0" />
            )}
            <span>{statusMessage.text}</span>
          </div>
          <button
            onClick={() => setStatusMessage(null)}
            className="text-slate-400 hover:text-slate-700 font-bold"
          >
            ✕
          </button>
        </div>
      )}

      {/* ========================================================================= */}
      {/* PRESENTATION CONTAINER (id: presentation-deck-container for PDF & View)   */}
      {/* ========================================================================= */}
      <div id="presentation-deck-container" className="w-full space-y-8">
        {viewMode === 'document' ? (
          <div className="space-y-8">
            {/* Page 1: Cover */}
            {!slidesConfig.hiddenSlideIds.includes('cover') && (
              <div>
                <div className="flex items-center justify-between text-[11px] font-mono text-slate-500 mb-1 px-1">
                  <span className="font-bold uppercase tracking-wider text-teal-700">Slide 1 · Cover</span>
                  <span>Arina Global Sourcing Co.</span>
                </div>
                {renderCoverSlide(1, 7)}
              </div>
            )}

            {/* Page 2: Sourced Trend Intelligence */}
            {!slidesConfig.hiddenSlideIds.includes('research') && (
              <div>
                <div className="flex items-center justify-between text-[11px] font-mono text-slate-500 mb-1 px-1">
                  <span className="font-bold uppercase tracking-wider text-teal-700">Slide 2 · Trend Intelligence & Sources</span>
                  <span>Traceable Trade Assortment</span>
                </div>
                {renderTrendIntelligenceSlide(2, 7)}
              </div>
            )}

            {/* Page 3: Mood & Colors */}
            {!slidesConfig.hiddenSlideIds.includes('mood') && (
              <div>
                <div className="flex items-center justify-between text-[11px] font-mono text-slate-500 mb-1 px-1">
                  <span className="font-bold uppercase tracking-wider text-teal-700">Slide 3 · Mood & 6-Color Palette</span>
                  <span>{presentation.moodAndColorDirection.colorStoryTitle}</span>
                </div>
                {renderMoodSlide(3, 7)}
              </div>
            )}

            {/* Pages 4 - 7: Commercial Styles */}
            {presentation.commercialStyles.map((style, idx) => {
              const slideId = `style-${idx}`;
              if (slidesConfig.hiddenSlideIds.includes(slideId)) return null;

              return (
                <div key={style.styleNumber}>
                  <div className="flex items-center justify-between text-[11px] font-mono text-slate-500 mb-1 px-1">
                    <span className="font-bold uppercase tracking-wider text-teal-700">
                      Slide {idx + 4} · Commercial Style 0{idx + 1} ({style.styleNumber})
                    </span>
                    <span className="font-medium text-slate-700">{style.commercialName}</span>
                  </div>
                  {renderStyleSlide(style, idx, idx + 4, 7)}
                </div>
              );
            })}

            {/* Page 8: Commercial Sourcing Terms */}
            {!slidesConfig.hiddenSlideIds.includes('terms') && (
              <div>
                <div className="flex items-center justify-between text-[11px] font-mono text-slate-500 mb-1 px-1">
                  <span className="font-bold uppercase tracking-wider text-teal-700">Slide 8 · Sourcing Terms & Execution</span>
                  <span>Gazipur & Ashulia Facilities</span>
                </div>
                {renderCommercialTermsSlide(8, 8)}
              </div>
            )}
          </div>
        ) : (
          /* CAROUSEL VIEW */
          <div>
            {activeSlide === 0 && renderCoverSlide(1, 8)}
            {activeSlide === 1 && renderTrendIntelligenceSlide(2, 8)}
            {activeSlide === 2 && renderMoodSlide(3, 8)}
            {activeSlide >= 3 && activeSlide <= 6 && (
              renderStyleSlide(
                presentation.commercialStyles[activeSlide - 3] || presentation.commercialStyles[0],
                activeSlide - 3,
                activeSlide + 1,
                8
              )
            )}
            {activeSlide === 7 && renderCommercialTermsSlide(8, 8)}
          </div>
        )}
      </div>

      {/* ----------------------------------------------------------------- */}
      {/* SINGLE-STYLE VISUAL REGENERATION MODAL                            */}
      {/* ----------------------------------------------------------------- */}
      {regenModalStyleIndex !== null && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-6 max-w-lg w-full shadow-2xl space-y-4 animate-in fade-in">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <Camera className="h-5 w-5 text-teal-600" />
                <h3 className="text-sm font-bold text-slate-900">
                  Regenerate Visual for Style {presentation.commercialStyles[regenModalStyleIndex]?.styleNumber}
                </h3>
              </div>
              <button
                onClick={() => setRegenModalStyleIndex(null)}
                className="text-slate-400 hover:text-slate-700 font-bold"
              >
                ✕
              </button>
            </div>

            <div className="space-y-3 text-xs text-slate-600">
              <div>
                <label className="block text-[11px] font-bold text-slate-800 mb-1">
                  Visual Type
                </label>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setRegenTargetType('editorial')}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold border ${
                      regenTargetType === 'editorial'
                        ? 'bg-teal-50 border-teal-300 text-teal-900'
                        : 'bg-white border-slate-200 text-slate-600'
                    }`}
                  >
                    Editorial On-Model Lifestyle Photo
                  </button>
                  <button
                    type="button"
                    onClick={() => setRegenTargetType('standalone')}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold border ${
                      regenTargetType === 'standalone'
                        ? 'bg-teal-50 border-teal-300 text-teal-900'
                        : 'bg-white border-slate-200 text-slate-600'
                    }`}
                  >
                    Clean Garment CAD Flat
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-800 mb-1">
                  Aspect Ratio
                </label>
                <select
                  value={regenAspectRatio}
                  onChange={(e) => setRegenAspectRatio(e.target.value as any)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 font-medium"
                >
                  <option value="3:4">3:4 Portrait (Editorial Lookbook Standard)</option>
                  <option value="1:1">1:1 Square (E-Commerce Product Tile)</option>
                  <option value="16:9">16:9 Widescreen (Campaign Banner)</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-800 mb-1">
                  AI Image Prompt
                </label>
                <textarea
                  rows={4}
                  value={regenPrompt}
                  onChange={(e) => setRegenPrompt(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 p-3 text-xs text-slate-800 focus:outline-none focus:border-teal-600 font-mono"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-800 mb-1">
                  Negative Prompt
                </label>
                <input
                  type="text"
                  value={regenNegativePrompt}
                  onChange={(e) => setRegenNegativePrompt(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-800 font-mono"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                onClick={() => setRegenModalStyleIndex(null)}
                className="rounded-lg border border-slate-200 bg-white hover:bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700"
              >
                Cancel
              </button>

              <button
                onClick={handleExecuteSingleRegen}
                disabled={isRegeneratingSingle}
                className="rounded-lg bg-teal-600 text-white px-4 py-1.5 text-xs font-semibold hover:bg-teal-700 transition-colors flex items-center gap-1.5 disabled:opacity-60"
              >
                {isRegeneratingSingle ? (
                  <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Sparkles className="h-3.5 w-3.5" />
                )}
                <span>{isRegeneratingSingle ? 'Generating...' : 'Regenerate Style Visual'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ----------------------------------------------------------------- */}
      {/* IN-PLACE SLIDE TITLE & NOTES EDIT MODAL                           */}
      {/* ----------------------------------------------------------------- */}
      {editingSlideId && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-6 max-w-md w-full shadow-2xl space-y-4 animate-in fade-in">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-sm font-bold text-slate-900">
                Edit Slide: {editingSlideId}
              </h3>
              <button
                onClick={() => setEditingSlideId(null)}
                className="text-slate-400 hover:text-slate-700 font-bold"
              >
                ✕
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block text-[11px] font-bold text-slate-800 mb-1">
                  Custom Slide Title
                </label>
                <input
                  type="text"
                  value={tempTitle}
                  onChange={(e) => setTempTitle(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-800"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-800 mb-1">
                  Internal Merchandiser Notes
                </label>
                <textarea
                  rows={3}
                  value={tempNotes}
                  onChange={(e) => setTempNotes(e.target.value)}
                  placeholder="Notes for buyer pitch or technical team..."
                  className="w-full rounded-xl border border-slate-200 p-3 text-xs text-slate-800"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                onClick={() => setEditingSlideId(null)}
                className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-600"
              >
                Cancel
              </button>
              <button
                onClick={() => handleSaveEditSlide(editingSlideId)}
                className="rounded-lg bg-teal-600 text-white px-4 py-1.5 text-xs font-semibold hover:bg-teal-700"
              >
                Save Changes
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
