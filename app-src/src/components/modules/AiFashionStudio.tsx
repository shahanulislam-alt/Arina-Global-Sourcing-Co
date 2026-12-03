import React, { useState } from 'react';
import {
  Sparkles,
  Camera,
  Layers,
  RefreshCw,
  Check,
  CheckCircle2,
  Sliders,
  Eye,
  Upload,
  ArrowRight,
  ArrowLeft,
  FileCheck,
  ShieldAlert,
  Download,
  Plus,
  Trash2,
  Copy,
  User,
  Users,
  Image as ImageIcon,
  Palette,
  ExternalLink,
  ChevronRight,
  HelpCircle,
} from 'lucide-react';
import { DemoBadge } from '../common/DemoBadge';
import { storageService } from '../../services/storageService';
import { geminiService } from '../../services/geminiService';
import {
  GarmentUploadFile,
  GarmentDesignAnalysis,
  OriginalDesignConcept,
  VirtualModelRenderSet,
  VirtualModelGender,
  VirtualModelProportions,
  VirtualModelPose,
  VirtualModelBackground,
  UploadAngleType,
  GarmentCategory,
} from '../../types';

const TECHNICAL_FLAT_FRONT = "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 80' fill='%230f1c3f' stroke='%232dd4bf' stroke-width='1.5'><path d='M30,15 C40,25 60,25 70,15 L85,25 L75,40 L68,35 L68,75 L32,75 L32,35 L25,40 L15,25 Z'/><line x1='32' y1='35' x2='68' y2='35' stroke-dasharray='2,2' stroke-width='0.8'/></svg>";
const TECHNICAL_FLAT_BACK = "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 80' fill='%230f1c3f' stroke='%2338bdf8' stroke-width='1.5'><path d='M30,15 C40,20 60,20 70,15 L85,25 L75,40 L68,35 L68,75 L32,75 L32,35 L25,40 L15,25 Z'/><line x1='32' y1='25' x2='68' y2='25' stroke-dasharray='2,2' stroke-width='0.8'/></svg>";
const TECHNICAL_CAD_SPEC = "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 80' fill='%230a1128' stroke='%2334d399' stroke-width='1.2'><rect x='5' y='10' width='90' height='60' rx='2' stroke-dasharray='3,2'/><polygon points='10,15 35,15 30,65 10,65' fill='%2334d399' fill-opacity='0.2'/><polygon points='40,15 65,15 65,45 45,45' fill='%2334d399' fill-opacity='0.2'/><polygon points='70,15 90,20 90,65 70,65' fill='%2334d399' fill-opacity='0.2'/></svg>";

export const AiFashionStudio: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'upload' | 'analysis' | 'generate' | 'virtual-model'>('upload');

  // 1. Upload Reference State
  const [uploads, setUploads] = useState<GarmentUploadFile[]>(() => storageService.getUploads());
  const [selectedUploadAngle, setSelectedUploadAngle] = useState<UploadAngleType>('Front View');
  const [uploadNote, setUploadNote] = useState('');

  // 2. AI Design Analysis State (Editable)
  const [analysis, setAnalysis] = useState<GarmentDesignAnalysis>(() => storageService.getDesignAnalysis());
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisSavedFeedback, setAnalysisSavedFeedback] = useState(false);

  // 3. AI Original Design Generator State
  const [concepts, setConcepts] = useState<OriginalDesignConcept[]>(() => storageService.getOriginalConcepts());
  const [selectedConceptIndex, setSelectedConceptIndex] = useState(0);
  const [activeAngleView, setActiveAngleView] = useState<'front' | 'back' | 'side'>('front');
  const [isGeneratingDesigns, setIsGeneratingDesigns] = useState(false);
  const [generatorPrompt, setGeneratorPrompt] = useState(
    "Create a modern men's oversized technical outerwear inspired by this reference. Add contrast waterproof zippers, widen the raglan sleeve, integrate Cohaesive cinch at hem, and feature a minimalist Sand Beige and Deep Navy dual tone."
  );

  // Modification parameters
  const [modNeck, setModNeck] = useState('High Stand Funnel Neck');
  const [modCollar, setModCollar] = useState('3-Piece Contoured Storm Hood');
  const [modSleeve, setModSleeve] = useState('Articulated Raglan with Darted Elbows');
  const [modBodyShape, setModBodyShape] = useState('Relaxed Ergonomic Boxy Profile');
  const [modLength, setModLength] = useState('Hip Length with 4cm Drop-Tail Back');
  const [modPockets, setModPockets] = useState('Twin Aquaguard Chest Welts + Hidden Internal RFID Security Pocket');
  const [modStitching, setModStitching] = useState('Fully Taped 20mm Seams with 11 SPI DTM Core-Spun Poly Thread');
  const [modPanels, setModPanels] = useState('Tri-Panel Modular Torso with Reinforced Shoulder Scuff-Guards');
  const [modFabricType, setModFabricType] = useState('3-Layer Bonded Softshell with TPU Microporous Membrane');
  const [modFabricTexture, setModFabricTexture] = useState('Matte Dobby Micro-Ripstop Face (290 GSM)');
  const [modColorway, setModColorway] = useState('Desert Sand & Deep Navy & Teal Accent');
  const [modPrints, setModPrints] = useState('Reflective 3M Segmented Geometric Transfer at Back Hem');
  const [modEmbroidery, setModEmbroidery] = useState('High-Density Micro Tonal Embroidery at Left Sleeve Cuff');
  const [modTrims, setModTrims] = useState('YKK Aquaguard #5 Matte Reverse Coil, Cohaesive Cord Locks');

  // 4. Virtual Model Try-On State
  const [virtualModels, setVirtualModels] = useState<VirtualModelRenderSet[]>(() => storageService.getVirtualModels());
  const [selectedVmIndex, setSelectedVmIndex] = useState(0);
  const [vmGender, setVmGender] = useState<VirtualModelGender>('Men');
  const [vmProportion, setVmProportion] = useState<VirtualModelProportions>('Athletic / Fit');
  const [vmPose, setVmPose] = useState<VirtualModelPose>('Quarter Turn (3/4 Angle)');
  const [vmBackground, setVmBackground] = useState<VirtualModelBackground>('Studio Photography (Clean White/Gray)');
  const [vmActiveView, setVmActiveView] = useState<'front' | 'back' | 'side' | 'detail' | 'ecommerce' | 'lifestyle'>('front');
  const [isRenderingVm, setIsRenderingVm] = useState(false);
  const [compareMode, setCompareMode] = useState(false);

  // Handlers for Upload
  const handleAddUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      const newUpload: GarmentUploadFile = {
        id: `upl-${Date.now()}`,
        name: file.name,
        type: selectedUploadAngle,
        fileSize: `${(file.size / (1024 * 1024)).toFixed(1)} MB`,
        previewUrl: URL.createObjectURL(file),
        notes: uploadNote || `Uploaded ${selectedUploadAngle} reference`,
        uploadedAt: new Date().toISOString().replace('T', ' ').slice(0, 16),
      };
      const updated = [newUpload, ...uploads];
      setUploads(updated);
      storageService.saveUpload(newUpload);
      setUploadNote('');
    }
  };

  const handleSimulateBatchUpload = () => {
    const demoSample: GarmentUploadFile = {
      id: `upl-${Date.now()}`,
      name: `Sample_Batch_${selectedUploadAngle.replace(/\s+/g, '_')}.jpg`,
      type: selectedUploadAngle,
      fileSize: '3.1 MB',
      previewUrl:
        selectedUploadAngle === 'Back View'
          ? TECHNICAL_FLAT_BACK
          : selectedUploadAngle === 'Fabric Reference'
          ? TECHNICAL_CAD_SPEC
          : TECHNICAL_FLAT_FRONT,
      notes: uploadNote || `Demonstration reference photo for ${selectedUploadAngle}`,
      uploadedAt: new Date().toISOString().replace('T', ' ').slice(0, 16),
    };
    const updated = [demoSample, ...uploads];
    setUploads(updated);
    storageService.saveUpload(demoSample);
    setUploadNote('');
  };

  // Re-run AI analysis
  const handleTriggerAnalysis = () => {
    setIsAnalyzing(true);
    setTimeout(() => {
      setIsAnalyzing(false);
      setAnalysisSavedFeedback(true);
      setTimeout(() => setAnalysisSavedFeedback(false), 3000);
    }, 1200);
  };

  const handleSaveAnalysisEdits = () => {
    const updated = {
      ...analysis,
      lastUpdated: new Date().toISOString().replace('T', ' ').slice(0, 19),
    };
    setAnalysis(updated);
    storageService.saveDesignAnalysis(updated);
    setAnalysisSavedFeedback(true);
    setTimeout(() => setAnalysisSavedFeedback(false), 3000);
  };

  const [aiNotice, setAiNotice] = useState<string | null>(null);

  // Generate Original Concepts
  const handleGenerateConcepts = async () => {
    setIsGeneratingDesigns(true);
    setAiNotice(null);
    let conceptName = `${modColorway.split('&')[0].trim()} ${modBodyShape.includes('Boxy') ? 'Boxy' : 'Technical'} Shell`;
    let conceptDesc = `Synthesized original concept combining ${modFabricType} with ${modSleeve.toLowerCase()} and ${modPockets.toLowerCase()}.`;
    let hexColors = ['#0f1c3f', '#0d9488', '#d6cdb7'];

    try {
      const briefRes = await geminiService.generateDesignBrief({
        category: modBodyShape.includes('Tee') ? 'T-shirt' : 'Technical Outerwear',
        season: 'SS28',
        buyer: 'International Sourcing Brand',
        notes: generatorPrompt,
      });

      if (briefRes.success && briefRes.data) {
        conceptName = briefRes.data.conceptTitle || conceptName;
        conceptDesc = briefRes.data.themeDescription || conceptDesc;
        if (briefRes.data.pantonePalette && briefRes.data.pantonePalette.length > 0) {
          hexColors = briefRes.data.pantonePalette.map((p) => p.hex || '#0f1c3f').slice(0, 4);
        }
        setAiNotice('Concept theme and Pantone palette enhanced with Gemini text model.');
      } else if (briefRes.retryAfterSeconds) {
        setAiNotice(`Free tier quota temporarily exhausted (resets in ${briefRes.retryAfterSeconds}s). Concept generated using factory styling parameters.`);
      }
    } catch {
      // Graceful fallback to factory parameters
    } finally {
      setIsGeneratingDesigns(false);
      const newConcept: OriginalDesignConcept = {
        id: `concept-${Date.now()}`,
        code: `GF-AI-${Date.now().toString().slice(-4)}`,
        name: conceptName,
        prompt: generatorPrompt,
        conceptDescription: conceptDesc,
        neckShape: modNeck,
        collar: modCollar,
        sleeve: modSleeve,
        bodyShape: modBodyShape,
        length: modLength,
        pocketArrangement: modPockets,
        stitching: modStitching,
        panelDesign: modPanels,
        fabricType: modFabricType,
        fabricTexture: modFabricTexture,
        colorway: modColorway,
        hexColors,
        prints: modPrints,
        embroidery: modEmbroidery,
        trims: modTrims,
        frontImage: TECHNICAL_FLAT_FRONT,
        backImage: TECHNICAL_FLAT_BACK,
        sideImage: TECHNICAL_CAD_SPEC,
        smvMinutes: modBodyShape.includes('Tee') ? 12.5 : 28.5,
        estimatedFabricKg: modBodyShape.includes('Tee') ? 0.32 : 1.42,
        targetFOBPriceUSD: modBodyShape.includes('Tee') ? 5.2 : 24.5,
        approved: false,
        createdAt: new Date().toISOString().replace('T', ' ').slice(0, 16),
      };

      const updated = [newConcept, ...concepts];
      setConcepts(updated);
      storageService.saveOriginalConcept(newConcept);
      setSelectedConceptIndex(0);
    }
  };

  const handleToggleApprove = (id: string) => {
    storageService.toggleApproveConcept(id);
    setConcepts((prev) =>
      prev.map((c) => (c.id === id ? { ...c, approved: !c.approved } : c))
    );
  };

  // Render Virtual Model
  const handleRenderVirtualModel = () => {
    setIsRenderingVm(true);
    setTimeout(() => {
      setIsRenderingVm(false);
      const currentConcept = concepts[selectedConceptIndex] || concepts[0];
      const newVm: VirtualModelRenderSet = {
        id: `vm-${Date.now()}`,
        conceptId: currentConcept.id,
        conceptName: currentConcept.name,
        gender: vmGender,
        proportions: vmProportion,
        pose: vmPose,
        background: vmBackground,
        frontViewUrl: TECHNICAL_FLAT_FRONT,
        backViewUrl: TECHNICAL_FLAT_BACK,
        sideViewUrl: TECHNICAL_CAD_SPEC,
        closeupDetailUrl: TECHNICAL_CAD_SPEC,
        ecommerceViewUrl: TECHNICAL_FLAT_FRONT,
        lifestyleViewUrl: TECHNICAL_FLAT_BACK,
        fitDisclaimer:
          'NOTICE: Virtual fashion model simulation is generated for aesthetic presentation, styling reference, and commercial lookbook pitching. Does not guarantee physical production drape, elastomeric stretch, or graded garment fit tolerance.',
        generatedAt: new Date().toISOString().replace('T', ' ').slice(0, 16),
      };
      const updated = [newVm, ...virtualModels];
      setVirtualModels(updated);
      storageService.saveVirtualModel(newVm);
      setSelectedVmIndex(0);
    }, 1600);
  };

  const activeConcept = concepts[selectedConceptIndex] || concepts[0];
  const activeVm = virtualModels[selectedVmIndex] || virtualModels[0];

  return (
    <div className="space-y-6">
      {/* Top Banner & Tab Navigation */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-teal-600 text-white shadow-xs">
              <Sparkles className="h-4 w-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl font-bold tracking-tight text-slate-900">
                  AI Fashion Design Studio
                </h1>
                <DemoBadge label="GENERATIVE APPAREL" />
              </div>
              <p className="text-xs text-slate-500">
                End-to-end design development: Reference ingestion, structural analysis, original concept synthesis, and 3D virtual fashion try-on.
              </p>
            </div>
          </div>
        </div>

        {/* Studio 4-Step Stepper Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto rounded-xl border border-slate-200 bg-white p-1 shadow-xs">
          {[
            { id: 'upload', label: '1. Reference Uploads', icon: Camera, count: uploads.length },
            { id: 'analysis', label: '2. AI Design Analysis', icon: FileCheck, badge: 'Structured Spec' },
            { id: 'generate', label: '3. Original Generator', icon: Sliders, count: concepts.length },
            { id: 'virtual-model', label: '4. Virtual Fashion Model', icon: User, tag: '3D Try-On' },
          ].map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`inline-flex items-center gap-2 whitespace-nowrap rounded-lg px-3 py-2 text-xs font-semibold transition-all ${
                  isActive
                    ? 'bg-[#0f1c3f] text-white shadow-xs'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <Icon className={`h-3.5 w-3.5 ${isActive ? 'text-teal-400' : 'text-slate-400'}`} />
                <span>{tab.label}</span>
                {tab.count !== undefined && (
                  <span
                    className={`ml-1 rounded-full px-1.5 py-0.2 text-[10px] font-mono ${
                      isActive ? 'bg-teal-500/30 text-teal-200' : 'bg-slate-200 text-slate-700'
                    }`}
                  >
                    {tab.count}
                  </span>
                )}
                {tab.badge && (
                  <span
                    className={`ml-1 rounded px-1.5 py-0.2 text-[9px] uppercase font-bold tracking-wider ${
                      isActive ? 'bg-teal-400/20 text-teal-300' : 'bg-teal-50 text-teal-700'
                    }`}
                  >
                    {tab.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* ====================================================================== */}
      {/* SCREEN 1: UPLOAD GARMENT REFERENCE                                      */}
      {/* ====================================================================== */}
      {activeTab === 'upload' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Upload Controls & Angle Selection (4 cols) */}
            <div className="lg:col-span-4 rounded-xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
              <div className="border-b border-slate-100 pb-3">
                <h2 className="text-sm font-bold text-slate-900">Upload Reference Garment Photographs</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Multi-angle photos, fashion runway references, fabric swatches, or physical prototype samples.
                </p>
              </div>

              {/* Angle Category Selector */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Select Angle or Reference Classification
                </label>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  {[
                    'Front View',
                    'Back View',
                    'Side View',
                    'Reference Fashion Image',
                    'Fabric Reference',
                    'Garment Sample',
                  ].map((angle) => (
                    <button
                      type="button"
                      key={angle}
                      onClick={() => setSelectedUploadAngle(angle as UploadAngleType)}
                      className={`p-2 rounded-lg border text-left text-xs font-medium transition-colors ${
                        selectedUploadAngle === angle
                          ? 'border-teal-600 bg-teal-50 text-teal-900 font-bold'
                          : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <span className="block truncate">{angle}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Reference Note / Observations
                </label>
                <input
                  type="text"
                  value={uploadNote}
                  onChange={(e) => setUploadNote(e.target.value)}
                  placeholder="e.g. Note double-welts and raglan seam on prototype"
                  className="w-full rounded-md border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:border-teal-600 focus:outline-none"
                />
              </div>

              {/* Upload Drop Zone */}
              <div className="rounded-xl border-2 border-dashed border-slate-300 bg-slate-50/60 p-6 text-center hover:border-teal-500 transition-colors">
                <div className="flex flex-col items-center">
                  <div className="flex h-11 w-11 items-center justify-center rounded-full bg-teal-100 text-teal-700 mb-2">
                    <Upload className="h-5 w-5" />
                  </div>
                  <span className="text-xs font-semibold text-slate-900">Upload {selectedUploadAngle}</span>
                  <span className="text-[11px] text-slate-500 mt-0.5">
                    JPG, JPEG, PNG, WEBP (Multiple uploads supported)
                  </span>

                  <label className="mt-3 cursor-pointer rounded-lg bg-teal-600 px-4 py-2 text-xs font-semibold text-white shadow-xs hover:bg-teal-700 transition-colors">
                    <span>Browse Device Files</span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={handleAddUpload}
                      className="hidden"
                    />
                  </label>

                  <div className="mt-2">
                    <button
                      onClick={handleSimulateBatchUpload}
                      className="text-[11px] text-teal-700 font-medium hover:underline inline-flex items-center gap-1"
                    >
                      <Plus className="h-3 w-3" /> Or attach factory demo sample ({selectedUploadAngle})
                    </button>
                  </div>
                </div>
              </div>

              <div className="rounded-lg bg-slate-50 p-3 border border-slate-200 text-xs text-slate-600">
                <span className="font-semibold text-slate-900 block mb-1">Factory Quality Rule:</span>
                Upload both Front and Back photographs for 100% seam analysis accuracy. High-contrast images improve stitch count recognition.
              </div>
            </div>

            {/* Uploaded Gallery Grid (8 cols) */}
            <div className="lg:col-span-8 rounded-xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div>
                  <h2 className="text-sm font-bold text-slate-900">
                    Uploaded Reference Portfolio ({uploads.length} Items)
                  </h2>
                  <p className="text-xs text-slate-500">
                    Inspected by AI Vision pipeline for seam reconstruction and tech pack extraction.
                  </p>
                </div>
                <button
                  onClick={() => setActiveTab('analysis')}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#0f1c3f] px-3.5 py-2 text-xs font-semibold text-white shadow-xs hover:bg-slate-800 transition-colors"
                >
                  <span>Proceed to AI Analysis</span>
                  <ArrowRight className="h-3.5 w-3.5 text-teal-400" />
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                {uploads.map((item) => (
                  <div
                    key={item.id}
                    className="group relative rounded-xl border border-slate-200 bg-white overflow-hidden shadow-2xs hover:border-teal-500 transition-all"
                  >
                    <div className="relative h-44 w-full bg-slate-100 overflow-hidden">
                      <img
                        src={item.previewUrl}
                        alt={item.name}
                        className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-300"
                        referrerPolicy="no-referrer"
                      />
                      <span className="absolute top-2 left-2 rounded-md bg-[#0f1c3f]/85 backdrop-blur-xs px-2 py-0.5 text-[10px] font-semibold text-white">
                        {item.type}
                      </span>
                      <span className="absolute bottom-2 right-2 rounded bg-black/60 px-1.5 py-0.5 text-[9px] font-mono text-white">
                        {item.fileSize}
                      </span>
                    </div>

                    <div className="p-3 space-y-1">
                      <p className="text-xs font-bold text-slate-900 truncate">{item.name}</p>
                      <p className="text-[11px] text-slate-500 line-clamp-2">{item.notes}</p>
                      <div className="flex items-center justify-between pt-1 border-t border-slate-100 text-[10px] text-slate-400 font-mono">
                        <span>{item.uploadedAt}</span>
                        <span className="text-teal-600 font-semibold">Analyzed OK</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ====================================================================== */}
      {/* SCREEN 2: AI GARMENT DESIGN ANALYSIS                                   */}
      {/* ====================================================================== */}
      {activeTab === 'analysis' && (
        <div className="space-y-6">
          <div className="rounded-xl border border-teal-200 bg-teal-50/40 p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-teal-600 text-white shadow-xs">
                <FileCheck className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  AI Computer Vision Garment Decomposition & Structured Specification
                </h3>
                <p className="text-xs text-slate-600">
                  The AI model inspected uploaded photographs and extracted technical specs. You can correct or refine any field before generating original designs.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={handleTriggerAnalysis}
                disabled={isAnalyzing}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-2xs hover:bg-slate-50 transition-colors"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${isAnalyzing ? 'animate-spin text-teal-600' : ''}`} />
                <span>Re-Analyze Photos</span>
              </button>
              <button
                onClick={handleSaveAnalysisEdits}
                className="inline-flex items-center gap-1.5 rounded-lg bg-teal-600 px-3.5 py-1.5 text-xs font-semibold text-white shadow-xs hover:bg-teal-700 transition-colors"
              >
                <Check className="h-3.5 w-3.5" />
                <span>Save Corrections</span>
              </button>
            </div>
          </div>

          {analysisSavedFeedback && (
            <div className="rounded-lg bg-emerald-50 border border-emerald-200 p-3 text-xs text-emerald-800 flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
              <span>Specification corrections saved successfully to local database.</span>
            </div>
          )}

          {/* Structured Spec Form (2 Columns: Anatomy & Fabrication) */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
            {/* Left Column: Silhouette, Seams & Neckline */}
            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
              <div className="border-b border-slate-100 pb-3 flex items-center justify-between">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900 flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full bg-teal-600"></span>
                  Garment Anatomy & Construction Fields
                </h3>
                <span className="text-[11px] font-mono text-slate-400">Editable Spec</span>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Garment Category</label>
                <select
                  value={analysis.category}
                  onChange={(e) => setAnalysis({ ...analysis, category: e.target.value as GarmentCategory })}
                  className="w-full rounded-md border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:border-teal-600 focus:outline-none"
                >
                  <option value="Jacket">Jacket (Technical Outerwear)</option>
                  <option value="T-shirt">T-shirt (Single Jersey)</option>
                  <option value="Polo Shirt">Polo Shirt (Pique)</option>
                  <option value="Hoodie">Hoodie (Fleece)</option>
                  <option value="Sweatshirt">Sweatshirt (French Terry)</option>
                  <option value="Woven Shirt">Woven Shirt (Shirting)</option>
                  <option value="Trouser">Trouser (Chino / Twill)</option>
                  <option value="Jeans">Jeans (Denim)</option>
                  <option value="Dress">Dress</option>
                  <option value="Blazer">Blazer</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Garment Silhouette</label>
                <input
                  type="text"
                  value={analysis.silhouette}
                  onChange={(e) => setAnalysis({ ...analysis, silhouette: e.target.value })}
                  className="w-full rounded-md border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:border-teal-600 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Neckline</label>
                  <input
                    type="text"
                    value={analysis.neckline}
                    onChange={(e) => setAnalysis({ ...analysis, neckline: e.target.value })}
                    className="w-full rounded-md border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:border-teal-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Collar Construction</label>
                  <input
                    type="text"
                    value={analysis.collar}
                    onChange={(e) => setAnalysis({ ...analysis, collar: e.target.value })}
                    className="w-full rounded-md border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:border-teal-600 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Sleeve Construction</label>
                  <input
                    type="text"
                    value={analysis.sleeveConstruction}
                    onChange={(e) => setAnalysis({ ...analysis, sleeveConstruction: e.target.value })}
                    className="w-full rounded-md border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:border-teal-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Cuff Design</label>
                  <input
                    type="text"
                    value={analysis.cuffDesign}
                    onChange={(e) => setAnalysis({ ...analysis, cuffDesign: e.target.value })}
                    className="w-full rounded-md border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:border-teal-600 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Pocket Details</label>
                <textarea
                  rows={2}
                  value={analysis.pocketDetails}
                  onChange={(e) => setAnalysis({ ...analysis, pocketDetails: e.target.value })}
                  className="w-full rounded-md border border-slate-300 p-2.5 text-xs text-slate-900 focus:border-teal-600 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Panel Construction</label>
                  <textarea
                    rows={2}
                    value={analysis.panelConstruction}
                    onChange={(e) => setAnalysis({ ...analysis, panelConstruction: e.target.value })}
                    className="w-full rounded-md border border-slate-300 p-2.5 text-xs text-slate-900 focus:border-teal-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Hem Construction</label>
                  <textarea
                    rows={2}
                    value={analysis.hemConstruction}
                    onChange={(e) => setAnalysis({ ...analysis, hemConstruction: e.target.value })}
                    className="w-full rounded-md border border-slate-300 p-2.5 text-xs text-slate-900 focus:border-teal-600 focus:outline-none"
                  />
                </div>
              </div>
            </div>

            {/* Right Column: Stitching, Fabric Appearance, Prints, Trims, Colors */}
            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
              <div className="border-b border-slate-100 pb-3 flex items-center justify-between">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900 flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full bg-[#0f1c3f]"></span>
                  Stitching, Surface, Trims & Palette
                </h3>
                <span className="text-[11px] font-mono text-teal-700 font-semibold">
                  Factory Verified
                </span>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Stitching & Seam Specification
                </label>
                <input
                  type="text"
                  value={analysis.stitchingDetails}
                  onChange={(e) => setAnalysis({ ...analysis, stitchingDetails: e.target.value })}
                  className="w-full rounded-md border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:border-teal-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Fabric Appearance & Finish
                </label>
                <input
                  type="text"
                  value={analysis.fabricAppearance}
                  onChange={(e) => setAnalysis({ ...analysis, fabricAppearance: e.target.value })}
                  className="w-full rounded-md border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:border-teal-600 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Prints and Patterns
                  </label>
                  <input
                    type="text"
                    value={analysis.printsAndPatterns}
                    onChange={(e) => setAnalysis({ ...analysis, printsAndPatterns: e.target.value })}
                    className="w-full rounded-md border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:border-teal-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Trims and Accessories
                  </label>
                  <input
                    type="text"
                    value={analysis.trimsAndAccessories}
                    onChange={(e) => setAnalysis({ ...analysis, trimsAndAccessories: e.target.value })}
                    className="w-full rounded-md border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:border-teal-600 focus:outline-none"
                  />
                </div>
              </div>

              {/* Color Combinations Palette */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Detected Color Combinations
                </label>
                <div className="flex items-center gap-3">
                  {analysis.colourCombinations.map((hex, i) => (
                    <div key={i} className="flex items-center gap-1.5 rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs">
                      <span
                        className="h-4 w-4 rounded-full border border-black/10 shrink-0"
                        style={{ backgroundColor: hex }}
                      />
                      <span className="font-mono text-[11px] text-slate-700">{hex}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Design Features Pill list */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Distinctive Technical Features
                </label>
                <div className="space-y-1.5">
                  {analysis.designFeatures.map((feat, idx) => (
                    <div key={idx} className="flex items-center gap-2 text-xs text-slate-700">
                      <CheckCircle2 className="h-3.5 w-3.5 text-teal-600 shrink-0" />
                      <span>{feat}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 pt-2">
                <div className="rounded-lg bg-slate-50 p-2.5 border border-slate-100">
                  <span className="text-[10px] text-slate-500 block">Suggested Fabric GSM</span>
                  <span className="font-mono font-bold text-slate-900">{analysis.suggestedGSM} GSM</span>
                </div>
                <div className="rounded-lg bg-slate-50 p-2.5 border border-slate-100">
                  <span className="text-[10px] text-slate-500 block">Estimated Sewing SMV</span>
                  <span className="font-mono font-bold text-teal-700">{analysis.estimatedSmvMinutes} mins</span>
                </div>
              </div>

              <div className="pt-2 flex justify-end">
                <button
                  onClick={() => setActiveTab('generate')}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#0f1c3f] px-4 py-2 text-xs font-semibold text-white shadow-xs hover:bg-slate-800 transition-colors"
                >
                  <span>Approve Spec & Proceed to Concept Generator</span>
                  <ArrowRight className="h-3.5 w-3.5 text-teal-400" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ====================================================================== */}
      {/* SCREEN 3: AI ORIGINAL DESIGN GENERATOR                                 */}
      {/* ====================================================================== */}
      {activeTab === 'generate' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Modification Parameter Controls (5 cols) */}
            <div className="lg:col-span-5 rounded-xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
              <div className="border-b border-slate-100 pb-3 flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-bold text-slate-900">AI Original Concept Synthesizer</h3>
                  <p className="text-xs text-slate-500">
                    Modify individual structural parameters or describe desired changes in natural language.
                  </p>
                </div>
                <span className="rounded bg-teal-100 px-2 py-0.5 text-[10px] font-bold text-teal-800 uppercase">
                  Generative
                </span>
              </div>

              {/* Natural Language AI Prompt Box */}
              <div>
                <label className="block text-xs font-bold text-slate-800 mb-1 flex items-center justify-between">
                  <span>Natural Language Design Modification Prompt</span>
                  <span className="text-[10px] font-normal text-slate-500">e.g. prompt box</span>
                </label>
                <textarea
                  rows={3}
                  value={generatorPrompt}
                  onChange={(e) => setGeneratorPrompt(e.target.value)}
                  placeholder="e.g. Create a modern men's oversized cotton T-shirt inspired by this reference. Change the neckline to a slightly wider ribbed crew neck, add a small chest pocket..."
                  className="w-full rounded-md border border-slate-300 p-2.5 text-xs text-slate-900 focus:border-teal-600 focus:outline-none"
                />
              </div>

              {/* Structural Parametric Modifications */}
              <div className="space-y-3 pt-1">
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div>
                    <label className="font-semibold text-slate-700 block mb-1">Neck Shape</label>
                    <input
                      type="text"
                      value={modNeck}
                      onChange={(e) => setModNeck(e.target.value)}
                      className="w-full rounded-md border border-slate-300 px-2.5 py-1.5 text-xs text-slate-900 focus:border-teal-600 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="font-semibold text-slate-700 block mb-1">Collar</label>
                    <input
                      type="text"
                      value={modCollar}
                      onChange={(e) => setModCollar(e.target.value)}
                      className="w-full rounded-md border border-slate-300 px-2.5 py-1.5 text-xs text-slate-900 focus:border-teal-600 focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div>
                    <label className="font-semibold text-slate-700 block mb-1">Sleeve</label>
                    <input
                      type="text"
                      value={modSleeve}
                      onChange={(e) => setModSleeve(e.target.value)}
                      className="w-full rounded-md border border-slate-300 px-2.5 py-1.5 text-xs text-slate-900 focus:border-teal-600 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="font-semibold text-slate-700 block mb-1">Body Shape</label>
                    <input
                      type="text"
                      value={modBodyShape}
                      onChange={(e) => setModBodyShape(e.target.value)}
                      className="w-full rounded-md border border-slate-300 px-2.5 py-1.5 text-xs text-slate-900 focus:border-teal-600 focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div>
                    <label className="font-semibold text-slate-700 block mb-1">Length</label>
                    <input
                      type="text"
                      value={modLength}
                      onChange={(e) => setModLength(e.target.value)}
                      className="w-full rounded-md border border-slate-300 px-2.5 py-1.5 text-xs text-slate-900 focus:border-teal-600 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="font-semibold text-slate-700 block mb-1">Color Combination</label>
                    <input
                      type="text"
                      value={modColorway}
                      onChange={(e) => setModColorway(e.target.value)}
                      className="w-full rounded-md border border-slate-300 px-2.5 py-1.5 text-xs text-slate-900 focus:border-teal-600 focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div>
                    <label className="font-semibold text-slate-700 block mb-1">Pocket Arrangement</label>
                    <input
                      type="text"
                      value={modPockets}
                      onChange={(e) => setModPockets(e.target.value)}
                      className="w-full rounded-md border border-slate-300 px-2.5 py-1.5 text-xs text-slate-900 focus:border-teal-600 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="font-semibold text-slate-700 block mb-1">Stitching</label>
                    <input
                      type="text"
                      value={modStitching}
                      onChange={(e) => setModStitching(e.target.value)}
                      className="w-full rounded-md border border-slate-300 px-2.5 py-1.5 text-xs text-slate-900 focus:border-teal-600 focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div>
                    <label className="font-semibold text-slate-700 block mb-1">Fabric Type</label>
                    <input
                      type="text"
                      value={modFabricType}
                      onChange={(e) => setModFabricType(e.target.value)}
                      className="w-full rounded-md border border-slate-300 px-2.5 py-1.5 text-xs text-slate-900 focus:border-teal-600 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="font-semibold text-slate-700 block mb-1">Fabric Texture</label>
                    <input
                      type="text"
                      value={modFabricTexture}
                      onChange={(e) => setModFabricTexture(e.target.value)}
                      className="w-full rounded-md border border-slate-300 px-2.5 py-1.5 text-xs text-slate-900 focus:border-teal-600 focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div>
                    <label className="font-semibold text-slate-700 block mb-1">Prints / Graphics</label>
                    <input
                      type="text"
                      value={modPrints}
                      onChange={(e) => setModPrints(e.target.value)}
                      className="w-full rounded-md border border-slate-300 px-2.5 py-1.5 text-xs text-slate-900 focus:border-teal-600 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="font-semibold text-slate-700 block mb-1">Embroidery & Trims</label>
                    <input
                      type="text"
                      value={modTrims}
                      onChange={(e) => setModTrims(e.target.value)}
                      className="w-full rounded-md border border-slate-300 px-2.5 py-1.5 text-xs text-slate-900 focus:border-teal-600 focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              <button
                onClick={handleGenerateConcepts}
                disabled={isGeneratingDesigns}
                className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-teal-600 px-4 py-2.5 text-xs font-semibold text-white shadow-xs hover:bg-teal-700 transition-colors disabled:opacity-50"
              >
                {isGeneratingDesigns ? (
                  <RefreshCw className="h-4 w-4 animate-spin" />
                ) : (
                  <Sparkles className="h-4 w-4" />
                )}
                <span>Generate Original Concepts</span>
              </button>
            </div>

            {/* Generated Design Alternatives & Multi-View Display (7 cols) */}
            <div className="lg:col-span-7 space-y-4">
              {/* Concept Selector Tabs */}
              <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-white p-3 shadow-xs">
                <div className="flex items-center gap-2 overflow-x-auto">
                  <span className="text-xs font-semibold text-slate-500 whitespace-nowrap">
                    Alternatives ({concepts.length}):
                  </span>
                  {concepts.map((conc, idx) => (
                    <button
                      key={conc.id}
                      onClick={() => setSelectedConceptIndex(idx)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
                        selectedConceptIndex === idx
                          ? 'bg-[#0f1c3f] text-white'
                          : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                      }`}
                    >
                      {conc.code} {conc.approved ? '★' : ''}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleToggleApprove(activeConcept.id)}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                      activeConcept.approved
                        ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                        : 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <Check className="h-3.5 w-3.5" />
                    <span>{activeConcept.approved ? 'Approved Concept' : 'Approve Concept'}</span>
                  </button>
                </div>
              </div>

              {/* Multi-View Angle Toggle */}
              <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <div>
                    <span className="text-[11px] font-mono font-bold text-teal-700">
                      {activeConcept.code}
                    </span>
                    <h3 className="text-base font-bold text-slate-900">{activeConcept.name}</h3>
                  </div>

                  {/* Front / Back / Side Buttons */}
                  <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5 text-xs font-semibold">
                    {(['front', 'back', 'side'] as const).map((view) => (
                      <button
                        key={view}
                        onClick={() => setActiveAngleView(view)}
                        className={`px-3 py-1 rounded capitalize transition-colors ${
                          activeAngleView === view
                            ? 'bg-white text-slate-900 shadow-2xs'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        {view} View
                      </button>
                    ))}
                  </div>
                </div>

                {/* Rendered Garment Image */}
                <div className="relative h-72 w-full rounded-lg bg-slate-100 overflow-hidden border border-slate-200">
                  <img
                    src={
                      activeAngleView === 'front'
                        ? activeConcept.frontImage
                        : activeAngleView === 'back'
                        ? activeConcept.backImage
                        : activeConcept.sideImage
                    }
                    alt={activeConcept.name}
                    className="h-full w-full object-cover"
                    referrerPolicy="no-referrer"
                  />
                  <div className="absolute top-3 left-3 bg-[#0f1c3f]/85 backdrop-blur-xs text-white text-[11px] px-2.5 py-1 rounded font-medium">
                    {activeAngleView.toUpperCase()} VIEW · PROPORTION CONFIRMED
                  </div>
                  <div className="absolute bottom-3 right-3 bg-white/90 backdrop-blur-xs text-slate-900 text-[10px] px-2 py-0.5 rounded font-mono border border-slate-300">
                    FOB Est: ${activeConcept.targetFOBPriceUSD.toFixed(2)} USD
                  </div>
                </div>

                {/* Quick Spec Tags */}
                <div className="grid grid-cols-3 gap-3 rounded-lg bg-slate-50 p-3 text-center border border-slate-100 text-xs">
                  <div>
                    <span className="text-[10px] text-slate-500 block">Production SMV</span>
                    <span className="font-mono font-bold text-slate-900">{activeConcept.smvMinutes} mins</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-500 block">Fabric Yield</span>
                    <span className="font-mono font-bold text-slate-900">{activeConcept.estimatedFabricKg} kg/pc</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-500 block">Target FOB</span>
                    <span className="font-mono font-bold text-teal-700">
                      ${activeConcept.targetFOBPriceUSD.toFixed(2)}
                    </span>
                  </div>
                </div>

                {/* Construction details summary */}
                <div className="rounded-lg bg-slate-50 p-3 border border-slate-100 space-y-2 text-xs">
                  <p className="text-slate-700 font-medium">{activeConcept.conceptDescription}</p>
                  <div className="grid grid-cols-2 gap-2 text-[11px] text-slate-600 pt-1 border-t border-slate-200">
                    <div>
                      <span className="font-semibold text-slate-800">Neck & Collar:</span> {activeConcept.neckShape} / {activeConcept.collar}
                    </div>
                    <div>
                      <span className="font-semibold text-slate-800">Sleeve & Hem:</span> {activeConcept.sleeve} / {activeConcept.length}
                    </div>
                    <div>
                      <span className="font-semibold text-slate-800">Fabric:</span> {activeConcept.fabricType}
                    </div>
                    <div>
                      <span className="font-semibold text-slate-800">Seams:</span> {activeConcept.stitching}
                    </div>
                  </div>
                </div>

                {/* Move to Virtual Model Step */}
                <div className="pt-2 flex items-center justify-between">
                  <span className="text-xs text-slate-500">
                    {activeConcept.approved ? '★ Ready for Virtual Model fitting' : 'Approve to load into Virtual Model'}
                  </span>
                  <button
                    onClick={() => setActiveTab('virtual-model')}
                    className="inline-flex items-center gap-2 rounded-lg bg-[#0f1c3f] px-4 py-2 text-xs font-semibold text-white shadow-xs hover:bg-slate-800 transition-colors"
                  >
                    <span>Proceed to Virtual Model Generator</span>
                    <ArrowRight className="h-3.5 w-3.5 text-teal-400" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ====================================================================== */}
      {/* SCREEN 4: AI VIRTUAL FASHION MODEL GENERATOR                           */}
      {/* ====================================================================== */}
      {activeTab === 'virtual-model' && (
        <div className="space-y-6">
          {/* Mandatory Fit Accuracy Disclaimer */}
          <div className="rounded-xl border border-amber-300 bg-amber-50/70 p-4 text-xs text-amber-900 flex items-start gap-3">
            <ShieldAlert className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <span className="font-bold uppercase tracking-wider block text-[11px] text-amber-800">
                Garment Industry Virtual Simulation Disclaimer
              </span>
              <p className="mt-0.5 text-slate-700 leading-relaxed">
                The virtual fashion model generator produces aesthetic and lookbook simulations to assist brand presentations, buyer pitch decks, and styling evaluation. <strong>It does not claim exact physical fit, elastomeric stretch, or graded production drape.</strong> Production patterns must be physically fit on standard Alvanon forms during Proto/Fit sample development.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Model Setup Controls (4 cols) */}
            <div className="lg:col-span-4 rounded-xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
              <div className="border-b border-slate-100 pb-3 flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-bold text-slate-900">Virtual Model Configuration</h3>
                  <p className="text-xs text-slate-500">Select model demographics, body shapes, and photography sets.</p>
                </div>
                <Users className="h-4 w-4 text-teal-600" />
              </div>

              {/* Model Gender */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Model Demographic</label>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  {(['Men', 'Women', 'Children', 'Adult Fashion Model'] as const).map((g) => (
                    <button
                      key={g}
                      onClick={() => setVmGender(g)}
                      className={`p-2 rounded-lg border text-left text-xs font-medium transition-colors ${
                        vmGender === g
                          ? 'border-teal-600 bg-teal-50 text-teal-900 font-bold'
                          : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      {g}
                    </button>
                  ))}
                </div>
              </div>

              {/* Body Proportions */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Body Proportions</label>
                <select
                  value={vmProportion}
                  onChange={(e) => setVmProportion(e.target.value as any)}
                  className="w-full rounded-md border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:border-teal-600 focus:outline-none"
                >
                  <option value="Athletic / Fit">Athletic / Fit</option>
                  <option value="Slim / Runway">Slim / Runway</option>
                  <option value="Standard European">Standard European</option>
                  <option value="Curvy / Plus">Curvy / Plus</option>
                  <option value="Oversized">Oversized Silhouette</option>
                </select>
              </div>

              {/* Poses */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Pose & Stance</label>
                <select
                  value={vmPose}
                  onChange={(e) => setVmPose(e.target.value as any)}
                  className="w-full rounded-md border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:border-teal-600 focus:outline-none"
                >
                  <option value="Quarter Turn (3/4 Angle)">Quarter Turn (3/4 Angle)</option>
                  <option value="Standing Front (Neutral)">Standing Front (Neutral)</option>
                  <option value="Walking / In Motion">Walking / In Motion</option>
                  <option value="Hands in Pockets">Hands in Pockets</option>
                  <option value="Back Silhouette Focus">Back Silhouette Focus</option>
                </select>
              </div>

              {/* Background Environments */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Photography Setting & Background
                </label>
                <select
                  value={vmBackground}
                  onChange={(e) => setVmBackground(e.target.value as any)}
                  className="w-full rounded-md border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:border-teal-600 focus:outline-none"
                >
                  <option value="Studio Photography (Clean White/Gray)">Studio Photography (Clean White/Gray)</option>
                  <option value="Outdoor Lifestyle (Urban City Street)">Outdoor Lifestyle (Urban City Street)</option>
                  <option value="E-commerce Pure Product (White Seamless)">E-commerce Pure Product (White Seamless)</option>
                  <option value="Industrial Minimalist Loft">Industrial Minimalist Loft</option>
                </select>
              </div>

              <button
                onClick={handleRenderVirtualModel}
                disabled={isRenderingVm}
                className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-teal-600 px-4 py-2.5 text-xs font-semibold text-white shadow-xs hover:bg-teal-700 transition-colors disabled:opacity-50"
              >
                {isRenderingVm ? <RefreshCw className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
                <span>Render Virtual Model Try-On</span>
              </button>

              <div className="border-t border-slate-100 pt-3">
                <span className="text-xs font-semibold text-slate-700 block mb-2">Saved Model Renders:</span>
                <div className="space-y-1.5">
                  {virtualModels.map((vm, idx) => (
                    <button
                      key={vm.id}
                      onClick={() => setSelectedVmIndex(idx)}
                      className={`w-full flex items-center justify-between p-2 rounded-md border text-left text-xs transition-colors ${
                        selectedVmIndex === idx
                          ? 'border-teal-600 bg-teal-50 text-teal-900 font-bold'
                          : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-700'
                      }`}
                    >
                      <span>
                        {vm.gender} ({vm.proportions})
                      </span>
                      <span className="text-[10px] text-slate-400 font-mono">{vm.generatedAt}</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Virtual Model Multi-Angle Viewer (8 cols) */}
            <div className="lg:col-span-8 rounded-xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-base font-bold text-slate-900">
                      {activeVm.gender} Model · {activeVm.proportions}
                    </h3>
                    <span className="rounded bg-teal-100 px-2 py-0.5 text-[10px] font-bold text-teal-800">
                      Virtual Fit v3.2
                    </span>
                  </div>
                  <p className="text-xs text-slate-500">
                    Wearing: <span className="font-semibold text-slate-700">{activeVm.conceptName}</span> ({activeVm.background})
                  </p>
                </div>

                {/* 6 View Buttons */}
                <div className="flex flex-wrap items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 p-1 text-xs">
                  {[
                    { id: 'front', label: 'Front' },
                    { id: 'back', label: 'Back' },
                    { id: 'side', label: 'Side' },
                    { id: 'detail', label: 'Close-Up' },
                    { id: 'ecommerce', label: 'E-Com' },
                    { id: 'lifestyle', label: 'Lifestyle' },
                  ].map((v) => (
                    <button
                      key={v.id}
                      onClick={() => setVmActiveView(v.id as any)}
                      className={`px-2.5 py-1 rounded text-xs font-semibold capitalize transition-colors ${
                        vmActiveView === v.id
                          ? 'bg-[#0f1c3f] text-white shadow-2xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {v.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Main Image Showcase */}
              <div className="relative h-96 w-full rounded-xl bg-slate-900 overflow-hidden border border-slate-200">
                <img
                  src={
                    vmActiveView === 'front'
                      ? activeVm.frontViewUrl
                      : vmActiveView === 'back'
                      ? activeVm.backViewUrl
                      : vmActiveView === 'side'
                      ? activeVm.sideViewUrl
                      : vmActiveView === 'detail'
                      ? activeVm.closeupDetailUrl
                      : vmActiveView === 'ecommerce'
                      ? activeVm.ecommerceViewUrl
                      : activeVm.lifestyleViewUrl
                  }
                  alt={activeVm.conceptName}
                  className="h-full w-full object-cover"
                  referrerPolicy="no-referrer"
                />

                <div className="absolute top-4 left-4 bg-[#0f1c3f]/85 backdrop-blur-xs text-white text-xs px-3 py-1.5 rounded-md font-mono">
                  {vmActiveView.toUpperCase()} VIEW · {activeVm.pose}
                </div>

                <div className="absolute bottom-4 left-4 right-4 bg-slate-900/80 backdrop-blur-xs text-white text-[11px] p-2.5 rounded-lg border border-white/10 flex items-center justify-between">
                  <span>
                    Preserved Design Spec: High stand neck, raglan sleeves, dual aquaguard chest welts.
                  </span>
                  <span className="font-mono text-teal-300 font-semibold">100% Geometry Matched</span>
                </div>
              </div>

              {/* 6 View Thumbnails */}
              <div className="grid grid-cols-6 gap-2">
                {[
                  { id: 'front', label: 'Front View', url: activeVm.frontViewUrl },
                  { id: 'back', label: 'Back View', url: activeVm.backViewUrl },
                  { id: 'side', label: 'Side View', url: activeVm.sideViewUrl },
                  { id: 'detail', label: 'Seam Detail', url: activeVm.closeupDetailUrl },
                  { id: 'ecommerce', label: 'E-Commerce', url: activeVm.ecommerceViewUrl },
                  { id: 'lifestyle', label: 'Lifestyle', url: activeVm.lifestyleViewUrl },
                ].map((th) => (
                  <button
                    key={th.id}
                    onClick={() => setVmActiveView(th.id as any)}
                    className={`rounded-lg border overflow-hidden text-left transition-all ${
                      vmActiveView === th.id
                        ? 'border-teal-600 ring-2 ring-teal-500/30'
                        : 'border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <div className="h-16 w-full bg-slate-100">
                      <img
                        src={th.url}
                        alt={th.label}
                        className="h-full w-full object-cover"
                        referrerPolicy="no-referrer"
                      />
                    </div>
                    <div className="p-1 text-[10px] font-semibold text-slate-700 truncate text-center bg-white">
                      {th.label}
                    </div>
                  </button>
                ))}
              </div>

              {/* Action Buttons: Add to Buyer Presentation */}
              <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                <span className="text-xs text-slate-500">
                  Approved concept ready for Buyer Presentation Pitch Deck.
                </span>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => alert('Lookbook imagery packaged into high-resolution ZIP download.')}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>Download Lookbook</span>
                  </button>
                  <button
                    onClick={() => alert('Visual model renders sent to Buyer Presentation Generator.')}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-teal-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-teal-700 transition-colors"
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    <span>Send to Buyer Presentation</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
