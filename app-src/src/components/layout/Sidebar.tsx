import React, { useState } from 'react';
import {
  Users,
  Shirt,
  Layers,
  Sparkles,
  Presentation,
  Ruler,
  Calculator,
  DollarSign,
  FileSpreadsheet,
  ShoppingBag,
  Scissors,
  PackageCheck,
  CalendarCheck,
  FolderOpen,
  ShieldCheck,
  FileText,
  Key,
  ChevronRight,
  ChevronDown,
  X,
  AppWindow,
  LayoutDashboard,
  Images,
  Globe,
} from 'lucide-react';
import { NavigationModule } from '../../types';

interface SidebarProps {
  isAdmin?: boolean;
  activeModule: NavigationModule;
  onSelectModule: (module: NavigationModule) => void;
  isOpenMobile: boolean;
  onCloseMobile: () => void;
  onOpenApiVault?: () => void;
  onBackToWebsite?: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  isAdmin = true,
  activeModule,
  onSelectModule,
  isOpenMobile,
  onCloseMobile,
  onOpenApiVault,
  onBackToWebsite,
}) => {
  const [isAppExpanded, setIsAppExpanded] = useState(true);
  const handleItemClick = (id: NavigationModule) => {
    onSelectModule(id);
    onCloseMobile();
  };

  return (
    <>
      {/* Mobile Backdrop */}
      {isOpenMobile && (
        <div
          className="fixed inset-0 z-40 bg-slate-950/60 backdrop-blur-xs lg:hidden"
          onClick={onCloseMobile}
        />
      )}

      {/* Sidebar Container */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-72 flex-col bg-[#0b1329] text-slate-100 shadow-2xl transition-transform duration-200 ease-in-out lg:static lg:translate-x-0 ${
          isOpenMobile ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Brand Header */}
        <div className="flex h-16 shrink-0 items-center justify-between border-b border-white/10 px-4 bg-[#080e1e]">
          <div className="flex items-center gap-2.5">
            <img
              src="/assets/aistudio/Arina_Global_Sourcing_Emblem_8679e497.png"
              alt="Arina Global Sourcing Co. Logo"
              className="h-10 w-auto max-w-[66px] object-contain rounded-lg bg-white px-1.5 py-0.5 border border-white/20 shadow-sm shrink-0"
            />
            <div className="min-w-0">
              <span className="text-xs font-black tracking-tight text-white block truncate leading-tight uppercase">
                Arina Global Sourcing Co.
              </span>
              <span className="text-[10px] text-teal-300 font-medium block truncate">
                Apparel Merchandising AI work Process
              </span>
            </div>
          </div>
          <button
            onClick={onCloseMobile}
            className="rounded-lg p-1 text-slate-300 hover:bg-white/10 lg:hidden"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Scrollable Navigation List */}
        <div className="flex-1 overflow-y-auto px-2.5 py-3 space-y-4 text-xs font-medium">
          <button
            onClick={() => handleItemClick('overview')}
            className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left transition-colors ${activeModule === 'overview' ? 'bg-white/10 text-white font-bold' : 'text-slate-300 hover:bg-white/5 hover:text-white'}`}
          >
            <span className="h-4 w-4 shrink-0 text-center">⌂</span>
            <span>Home</span>
          </button>

          {onBackToWebsite && (
            <button type="button" onClick={onBackToWebsite}
              className="flex w-full items-center gap-2.5 rounded-lg border border-teal-500/35 bg-teal-950/40 px-3 py-2.5 text-left font-bold text-teal-200 hover:bg-teal-900/60 focus-visible:ring-2 focus-visible:ring-teal-300"
              title="Return to the public Arina Global Sourcing website without signing out">
              <Globe className="h-4 w-4 shrink-0" />
              <span>Company Website</span>
            </button>
          )}

          {isAdmin && <>
            <button type="button" onClick={() => handleItemClick('marketing-studio')} className="flex w-full items-center gap-2 rounded-lg border border-teal-500/30 px-3 py-2.5 text-left font-bold text-teal-200 hover:bg-teal-900/50"><Sparkles className="h-4 w-4" /> AI Marketing Studio</button>
            <button type="button" onClick={() => handleItemClick('user-access')} className="flex w-full items-center gap-2 rounded-lg border border-teal-500/30 px-3 py-2.5 text-left font-bold text-teal-200 hover:bg-teal-900/50"><ShieldCheck className="h-4 w-4" /> User Access Manager</button>
          <button type="button" onClick={() => handleItemClick('website-presentations')}
            className={`flex w-full items-center gap-2.5 rounded-lg border px-3 py-2.5 text-left font-bold transition-colors ${activeModule === 'website-presentations' ? 'border-teal-400 bg-teal-500/20 text-teal-100' : 'border-teal-500/30 bg-teal-950/30 text-teal-200 hover:bg-teal-900/50'}`}>
            <Presentation className="h-4 w-4 shrink-0" />
            <span>Website Presentations</span>
          </button>

          {/* TOP-LEVEL ADMIN PRODUCT ALBUM SHORTCUT (Always visible without scrolling) */}
          <button
            onClick={() => handleItemClick('product-albums')}
            className={`group flex w-full items-center justify-between rounded-xl border px-3 py-2.5 text-left transition-colors ${
              activeModule === 'product-albums'
                ? 'border-emerald-400 bg-emerald-600/25 text-emerald-200 font-bold shadow-sm'
                : 'border-emerald-500/35 bg-emerald-950/50 text-emerald-100 hover:bg-emerald-900/50 hover:border-emerald-400/60'
            }`}
          >
            <div className="flex items-center gap-2.5 truncate">
              <Images className={`h-4 w-4 shrink-0 ${activeModule === 'product-albums' ? 'text-emerald-300' : 'text-emerald-400'}`} />
              <span className="truncate font-bold">Product Album Manager</span>
            </div>
            <span className="text-[9px] bg-emerald-500/25 text-emerald-200 border border-emerald-400/50 px-1.5 py-0.5 rounded font-mono font-bold">
              ADMIN
            </span>
          </button>

          </>}
          <section className="rounded-xl border border-teal-500/20 bg-slate-900/40 p-1.5">
            <button
              type="button"
              onClick={() => setIsAppExpanded((expanded) => !expanded)}
              aria-expanded={isAppExpanded}
              className={`flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-left transition-colors ${activeModule !== 'overview' ? 'bg-teal-500/15 text-teal-200' : 'text-white hover:bg-white/5'}`}
            >
              <span className="flex items-center gap-2.5 font-extrabold">
                <AppWindow className="h-4 w-4 text-teal-300" />
                <span>Merchandising AI App</span>
              </span>
              <ChevronDown className={`h-4 w-4 text-teal-300 transition-transform ${isAppExpanded ? '' : '-rotate-90'}`} />
            </button>
            {isAppExpanded && <div className="ml-1 mt-1 border-l border-teal-500/20 pl-2 space-y-4">
          {/* TOP STANDALONE MODULES */}
          <div className="space-y-1">
            <button
              onClick={() => handleItemClick('erp')}
              className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left font-bold transition-colors ${activeModule === 'erp' ? 'bg-teal-500/20 text-teal-300 border border-teal-500/40' : 'text-white hover:bg-white/5'}`}
            >
              <LayoutDashboard className="h-4 w-4 shrink-0 text-teal-300" />
              <span className="truncate">ERP Control Center</span>
            </button>

            {/* 1. Buyer management */}
            <button
              onClick={() => handleItemClick('buyers')}
              className={`group flex w-full items-center justify-between rounded-lg px-3 py-2 text-left transition-colors ${
                activeModule === 'buyers'
                  ? 'bg-teal-500/20 text-teal-300 border border-teal-500/40 font-bold'
                  : 'text-slate-200 hover:bg-white/5 hover:text-white'
              }`}
            >
              <div className="flex items-center gap-2.5 truncate">
                <Users className={`h-4 w-4 shrink-0 ${activeModule === 'buyers' ? 'text-teal-400' : 'text-slate-400'}`} />
                <span className="truncate">Buyer management</span>
              </div>
              <ChevronRight className={`h-3 w-3 shrink-0 ${activeModule === 'buyers' ? 'opacity-100 text-teal-400' : 'opacity-0 group-hover:opacity-100 text-slate-500'}`} />
            </button>

            {/* 2. Style Library */}
            <button
              onClick={() => handleItemClick('styles')}
              className={`group flex w-full items-center justify-between rounded-lg px-3 py-2 text-left transition-colors ${
                activeModule === 'styles'
                  ? 'bg-teal-500/20 text-teal-300 border border-teal-500/40 font-bold'
                  : 'text-slate-200 hover:bg-white/5 hover:text-white'
              }`}
            >
              <div className="flex items-center gap-2.5 truncate">
                <Shirt className={`h-4 w-4 shrink-0 ${activeModule === 'styles' ? 'text-teal-400' : 'text-slate-400'}`} />
                <span className="truncate" title="Style Library (Style Picture, Style detail, Measurement & FOB Price)">
                  Style Library (Style Picture, Style detail, Measurement & FOB Price)
                </span>
              </div>
              <ChevronRight className={`h-3 w-3 shrink-0 ${activeModule === 'styles' ? 'opacity-100 text-teal-400' : 'opacity-0 group-hover:opacity-100 text-slate-500'}`} />
            </button>

            {/* 3. Fabrics Library */}
            <button
              onClick={() => handleItemClick('fabrics-library')}
              className={`group flex w-full items-center justify-between rounded-lg px-3 py-2 text-left transition-colors ${
                activeModule === 'fabrics-library'
                  ? 'bg-teal-500/20 text-teal-300 border border-teal-500/40 font-bold'
                  : 'text-slate-200 hover:bg-white/5 hover:text-white'
              }`}
            >
              <div className="flex items-center gap-2.5 truncate">
                <Layers className={`h-4 w-4 shrink-0 ${activeModule === 'fabrics-library' ? 'text-teal-400' : 'text-slate-400'}`} />
                <span className="truncate" title="Fabrics Library (Composition, Fabrics width, Price & Supplier)">
                  Fabrics Library (Composition, Fabrics width, Price & Supplier)
                </span>
              </div>
              <ChevronRight className={`h-3 w-3 shrink-0 ${activeModule === 'fabrics-library' ? 'opacity-100 text-teal-400' : 'opacity-0 group-hover:opacity-100 text-slate-500'}`} />
            </button>

            {/* 4. Yarn Library */}
            <button
              onClick={() => handleItemClick('yarn-library')}
              className={`group flex w-full items-center justify-between rounded-lg px-3 py-2 text-left transition-colors ${
                activeModule === 'yarn-library'
                  ? 'bg-teal-500/20 text-teal-300 border border-teal-500/40 font-bold'
                  : 'text-slate-200 hover:bg-white/5 hover:text-white'
              }`}
            >
              <div className="flex items-center gap-2.5 truncate">
                <Layers className={`h-4 w-4 shrink-0 ${activeModule === 'yarn-library' ? 'text-teal-400' : 'text-slate-400'}`} />
                <span className="truncate" title="Yarn Library (Composition, Yarn Count, Price & Supplier)">
                  Yarn Library (Composition, Yarn Count, Price & Supplier)
                </span>
              </div>
              <ChevronRight className={`h-3 w-3 shrink-0 ${activeModule === 'yarn-library' ? 'opacity-100 text-teal-400' : 'opacity-0 group-hover:opacity-100 text-slate-500'}`} />
            </button>

            {/* 5. Buyer Proposal & Presentation Generator */}
            <button
              onClick={() => handleItemClick('buyer-presentation')}
              className={`group flex w-full items-center justify-between rounded-lg px-3 py-2 text-left transition-colors ${
                activeModule === 'buyer-presentation'
                  ? 'bg-teal-500/20 text-teal-300 border border-teal-500/40 font-bold'
                  : 'text-slate-200 hover:bg-white/5 hover:text-white'
              }`}
            >
              <div className="flex items-center gap-2.5 truncate">
                <Presentation className={`h-4 w-4 shrink-0 ${activeModule === 'buyer-presentation' ? 'text-teal-400' : 'text-slate-400'}`} />
                <span className="truncate">Buyer Proposal & Presentation Generator</span>
              </div>
              <ChevronRight className={`h-3 w-3 shrink-0 ${activeModule === 'buyer-presentation' ? 'opacity-100 text-teal-400' : 'opacity-0 group-hover:opacity-100 text-slate-500'}`} />
            </button>

            {/* 6. Presentation Library (PDF & PPT) */}
            <button
              onClick={() => handleItemClick('presentation-library')}
              className={`group flex w-full items-center justify-between rounded-lg px-3 py-2 text-left transition-colors ${
                activeModule === 'presentation-library'
                  ? 'bg-teal-500/20 text-teal-300 border border-teal-500/40 font-bold'
                  : 'text-slate-200 hover:bg-white/5 hover:text-white'
              }`}
            >
              <div className="flex items-center gap-2.5 truncate">
                <FolderOpen className={`h-4 w-4 shrink-0 ${activeModule === 'presentation-library' ? 'text-teal-400' : 'text-slate-400'}`} />
                <span className="truncate">Presentation Library (PDF & PPT)</span>
              </div>
              <span className="rounded bg-teal-500/20 px-1.5 py-0.5 text-[9px] font-mono text-teal-300 border border-teal-500/30">
                PDF/PPT
              </span>
            </button>
          </div>

          {/* SECTION: Inquiry */}
          <div className="pt-2">
            <div className="px-3 pb-1.5 text-[11px] font-extrabold tracking-wider text-teal-400 uppercase flex items-center justify-between">
              <span>Inquiry</span>
              <span className="text-[9px] bg-teal-500/20 text-teal-300 px-1.5 py-0.2 rounded font-mono font-bold">4 Steps</span>
            </div>
            <div className="space-y-0.5 pl-1.5">
              {/* Universal AI CAD Studio */}
              <button
                onClick={() => handleItemClick('universal-cad')}
                className={`group flex w-full items-center justify-between rounded-lg px-3 py-1.5 text-left text-xs transition-colors ${
                  activeModule === 'universal-cad'
                    ? 'bg-teal-500/20 text-teal-300 border border-teal-500/40 font-bold'
                    : 'text-slate-300 hover:bg-white/5 hover:text-white'
                }`}
              >
                <div className="flex items-center gap-2.5 truncate">
                  <Scissors className={`h-3.5 w-3.5 shrink-0 ${activeModule === 'universal-cad' ? 'text-teal-300' : 'text-teal-400'}`} />
                  <span className="truncate">Universal AI CAD Studio</span>
                </div>
                <span className="rounded bg-teal-500/20 px-1 py-0.5 text-[9px] font-mono text-teal-300 border border-teal-500/30">
                  CAD
                </span>
              </button>

              {/* Consumption (Knit/Woven/Sweater dept) */}
              <button
                onClick={() => handleItemClick('inquiry-consumption')}
                className={`group flex w-full items-center justify-between rounded-lg px-3 py-1.5 text-left text-xs transition-colors ${
                  activeModule === 'inquiry-consumption'
                    ? 'bg-teal-500/20 text-teal-300 border border-teal-500/40 font-bold'
                    : 'text-slate-300 hover:bg-white/5 hover:text-white'
                }`}
              >
                <div className="flex items-center gap-2.5 truncate">
                  <span className="text-teal-400 text-base leading-none">•</span>
                  <span className="truncate">Consumption (Knit/Woven/Sweater dept)</span>
                </div>
                <ChevronRight className={`h-3 w-3 shrink-0 ${activeModule === 'inquiry-consumption' ? 'opacity-100 text-teal-400' : 'opacity-0 group-hover:opacity-100 text-slate-500'}`} />
              </button>

              {/* Costing (Knit/Woven/Sweater) */}
              <button
                onClick={() => handleItemClick('fob-costing')}
                className={`group flex w-full items-center justify-between rounded-lg px-3 py-1.5 text-left text-xs transition-colors ${
                  activeModule === 'fob-costing'
                    ? 'bg-teal-500/20 text-teal-300 border border-teal-500/40 font-bold'
                    : 'text-slate-300 hover:bg-white/5 hover:text-white'
                }`}
              >
                <div className="flex items-center gap-2.5 truncate">
                  <span className="text-teal-400 text-base leading-none">•</span>
                  <span className="truncate">Costing (Knit/Woven/Sweater)</span>
                </div>
                <ChevronRight className={`h-3 w-3 shrink-0 ${activeModule === 'fob-costing' ? 'opacity-100 text-teal-400' : 'opacity-0 group-hover:opacity-100 text-slate-500'}`} />
              </button>

              {/* FOB Price offering */}
              <button
                onClick={() => handleItemClick('quotation-generator')}
                className={`group flex w-full items-center justify-between rounded-lg px-3 py-1.5 text-left text-xs transition-colors ${
                  activeModule === 'quotation-generator'
                    ? 'bg-teal-500/20 text-teal-300 border border-teal-500/40 font-bold'
                    : 'text-slate-300 hover:bg-white/5 hover:text-white'
                }`}
              >
                <div className="flex items-center gap-2.5 truncate">
                  <span className="text-teal-400 text-base leading-none">•</span>
                  <span className="truncate">FOB Price offering</span>
                </div>
                <ChevronRight className={`h-3 w-3 shrink-0 ${activeModule === 'quotation-generator' ? 'opacity-100 text-teal-400' : 'opacity-0 group-hover:opacity-100 text-slate-500'}`} />
              </button>
            </div>
          </div>

          {/* SECTION: Order Detail */}
          <div className="pt-2">
            <div className="px-3 pb-1.5 text-[11px] font-extrabold tracking-wider text-sky-400 uppercase flex items-center justify-between">
              <span>Order Detail</span>
              <span className="text-[9px] bg-sky-500/20 text-sky-300 px-1.5 py-0.2 rounded font-mono font-bold">7 Stages</span>
            </div>
            <div className="space-y-0.5 pl-1.5">
              {/* Order entry (Size wise & Color qty) */}
              <button
                onClick={() => handleItemClick('orders')}
                className={`group flex w-full items-center justify-between rounded-lg px-3 py-1.5 text-left text-xs transition-colors ${
                  activeModule === 'orders'
                    ? 'bg-teal-500/20 text-teal-300 border border-teal-500/40 font-bold'
                    : 'text-slate-300 hover:bg-white/5 hover:text-white'
                }`}
              >
                <div className="flex items-center gap-2.5 truncate">
                  <span className="text-sky-400 text-base leading-none">•</span>
                  <span className="truncate">Order entry (Size wise & Color qty)</span>
                </div>
                <ChevronRight className={`h-3 w-3 shrink-0 ${activeModule === 'orders' ? 'opacity-100 text-teal-400' : 'opacity-0 group-hover:opacity-100 text-slate-500'}`} />
              </button>

              {/* Pattern Grading */}
              <button
                onClick={() => handleItemClick('pattern-grading')}
                className={`group flex w-full items-center justify-between rounded-lg px-3 py-1.5 text-left text-xs transition-colors ${
                  activeModule === 'pattern-grading'
                    ? 'bg-teal-500/20 text-teal-300 border border-teal-500/40 font-bold'
                    : 'text-slate-300 hover:bg-white/5 hover:text-white'
                }`}
              >
                <div className="flex items-center gap-2.5 truncate">
                  <span className="text-sky-400 text-base leading-none">•</span>
                  <span className="truncate">Pattern Grading</span>
                </div>
                <ChevronRight className={`h-3 w-3 shrink-0 ${activeModule === 'pattern-grading' ? 'opacity-100 text-teal-400' : 'opacity-0 group-hover:opacity-100 text-slate-500'}`} />
              </button>

              {/* Production Consumption */}
              <button
                onClick={() => handleItemClick('fabric-consumption')}
                className={`group flex w-full items-center justify-between rounded-lg px-3 py-1.5 text-left text-xs transition-colors ${
                  activeModule === 'fabric-consumption'
                    ? 'bg-teal-500/20 text-teal-300 border border-teal-500/40 font-bold'
                    : 'text-slate-300 hover:bg-white/5 hover:text-white'
                }`}
              >
                <div className="flex items-center gap-2.5 truncate">
                  <span className="text-sky-400 text-base leading-none">•</span>
                  <span className="truncate">Production Consumption</span>
                </div>
                <ChevronRight className={`h-3 w-3 shrink-0 ${activeModule === 'fabric-consumption' ? 'opacity-100 text-teal-400' : 'opacity-0 group-hover:opacity-100 text-slate-500'}`} />
              </button>

              {/* Bulk fabric requirement */}
              <button
                onClick={() => handleItemClick('bulk-fabric-requirement')}
                className={`group flex w-full items-center justify-between rounded-lg px-3 py-1.5 text-left text-xs transition-colors ${
                  activeModule === 'bulk-fabric-requirement'
                    ? 'bg-teal-500/20 text-teal-300 border border-teal-500/40 font-bold'
                    : 'text-slate-300 hover:bg-white/5 hover:text-white'
                }`}
              >
                <div className="flex items-center gap-2.5 truncate">
                  <span className="text-sky-400 text-base leading-none">•</span>
                  <span className="truncate">Bulk fabric requirement</span>
                </div>
                <ChevronRight className={`h-3 w-3 shrink-0 ${activeModule === 'bulk-fabric-requirement' ? 'opacity-100 text-teal-400' : 'opacity-0 group-hover:opacity-100 text-slate-500'}`} />
              </button>

              {/* Production Plan & T&A */}
              <button
                onClick={() => handleItemClick('production-plan')}
                className={`group flex w-full items-center justify-between rounded-lg px-3 py-1.5 text-left text-xs transition-colors ${
                  activeModule === 'production-plan'
                    ? 'bg-teal-500/20 text-teal-300 border border-teal-500/40 font-bold'
                    : 'text-slate-300 hover:bg-white/5 hover:text-white'
                }`}
              >
                <div className="flex items-center gap-2.5 truncate">
                  <span className="text-sky-400 text-base leading-none">•</span>
                  <span className="truncate">Production Plan & T&A</span>
                </div>
                <ChevronRight className={`h-3 w-3 shrink-0 ${activeModule === 'production-plan' ? 'opacity-100 text-teal-400' : 'opacity-0 group-hover:opacity-100 text-slate-500'}`} />
              </button>

              {/* Documents Repository */}
              <button
                onClick={() => handleItemClick('documents')}
                className={`group flex w-full items-center justify-between rounded-lg px-3 py-1.5 text-left text-xs transition-colors ${
                  activeModule === 'documents'
                    ? 'bg-teal-500/20 text-teal-300 border border-teal-500/40 font-bold'
                    : 'text-slate-300 hover:bg-white/5 hover:text-white'
                }`}
              >
                <div className="flex items-center gap-2.5 truncate">
                  <span className="text-sky-400 text-base leading-none">•</span>
                  <span className="truncate">Documents Repository</span>
                </div>
                <ChevronRight className={`h-3 w-3 shrink-0 ${activeModule === 'documents' ? 'opacity-100 text-teal-400' : 'opacity-0 group-hover:opacity-100 text-slate-500'}`} />
              </button>

              {/* Inspection Report */}
              <button
                onClick={() => handleItemClick('inspection-report')}
                className={`group flex w-full items-center justify-between rounded-lg px-3 py-1.5 text-left text-xs transition-colors ${
                  activeModule === 'inspection-report'
                    ? 'bg-teal-500/20 text-teal-300 border border-teal-500/40 font-bold'
                    : 'text-slate-300 hover:bg-white/5 hover:text-white'
                }`}
              >
                <div className="flex items-center gap-2.5 truncate">
                  <span className="text-sky-400 text-base leading-none">•</span>
                  <span className="truncate">Inspection Report</span>
                </div>
                <ChevronRight className={`h-3 w-3 shrink-0 ${activeModule === 'inspection-report' ? 'opacity-100 text-teal-400' : 'opacity-0 group-hover:opacity-100 text-slate-500'}`} />
              </button>
            </div>
          </div>

          {/* FINAL ITEM: Shipping Documents */}
          <div className="pt-2 border-t border-white/5 space-y-1">
            <button
              onClick={() => handleItemClick('shipping-documents')}
              className={`group flex w-full items-center justify-between rounded-lg px-3 py-2 text-left transition-colors ${
                activeModule === 'shipping-documents'
                  ? 'bg-teal-500/20 text-teal-300 border border-teal-500/40 font-bold'
                  : 'text-slate-200 hover:bg-white/5 hover:text-white'
              }`}
            >
              <div className="flex items-center gap-2.5 truncate">
                <FileText className={`h-4 w-4 shrink-0 ${activeModule === 'shipping-documents' ? 'text-teal-400' : 'text-slate-400'}`} />
                <span className="truncate font-semibold">Shipping Documents</span>
              </div>
              <ChevronRight className={`h-3 w-3 shrink-0 ${activeModule === 'shipping-documents' ? 'opacity-100 text-teal-400' : 'opacity-0 group-hover:opacity-100 text-slate-500'}`} />
            </button>

            {isAdmin && <>
            {/* ADMIN PRODUCT ALBUM MANAGER TAB */}
            <button
              onClick={() => handleItemClick('product-albums')}
              className={`group flex w-full items-center justify-between rounded-lg px-3 py-2 text-left transition-colors ${
                activeModule === 'product-albums'
                  ? 'bg-emerald-500/25 text-emerald-300 border border-emerald-400/50 font-bold shadow-xs'
                  : 'text-emerald-200/90 hover:bg-white/5 hover:text-emerald-100'
              }`}
            >
              <div className="flex items-center gap-2.5 truncate">
                <Images className={`h-4 w-4 shrink-0 ${activeModule === 'product-albums' ? 'text-emerald-400' : 'text-emerald-300/80'}`} />
                <span className="truncate font-semibold">Product Album Manager</span>
              </div>
              <span className="text-[9px] bg-emerald-500/20 text-emerald-300 border border-emerald-400/40 px-1.5 py-0.2 rounded font-mono font-bold">
                ADMIN
              </span>
            </button>

            {/* DEDICATED KEY INPUT TAB */}
            <button
              onClick={() => handleItemClick('key-input')}
              className={`group flex w-full items-center justify-between rounded-lg px-3 py-2 text-left transition-colors ${
                activeModule === 'key-input'
                  ? 'bg-amber-500/25 text-amber-300 border border-amber-400/50 font-bold shadow-xs'
                  : 'text-amber-200/90 hover:bg-white/5 hover:text-amber-100'
              }`}
            >
              <div className="flex items-center gap-2.5 truncate">
                <Key className={`h-4 w-4 shrink-0 ${activeModule === 'key-input' ? 'text-amber-400' : 'text-amber-300/80'}`} />
                <span className="truncate font-bold">Key Input</span>
              </div>
              <span className="text-[9px] bg-amber-500/20 text-amber-300 border border-amber-400/40 px-1.5 py-0.2 rounded font-mono font-bold">
                VAULT
              </span>
            </button>
            </>}
          </div>
            </div>}
          </section>
        </div>

        {/* API Key Vault Quick Access Button */}
        {onOpenApiVault && (
          <div className="px-3 py-2 border-t border-white/10 bg-[#080e1e]/80">
            <button
              onClick={onOpenApiVault}
              className="flex w-full items-center justify-between gap-2 bg-slate-900/90 hover:bg-slate-800 text-slate-200 hover:text-white px-3 py-2 rounded-lg border border-slate-700/80 text-xs font-semibold transition-colors shadow-xs"
            >
              <div className="flex items-center gap-2">
                <span className="flex h-5 w-5 items-center justify-center rounded bg-amber-500/20 text-amber-300">
                  <Key className="h-3 w-3" />
                </span>
                <span>🔑 API Keys Vault</span>
              </div>
              <span className="text-[10px] bg-slate-800 text-slate-400 px-1.5 py-0.5 rounded font-mono">
                Secure
              </span>
            </button>
          </div>
        )}

        {/* Factory Trust Footnote (Matching Attachment image_2a7d88a7.png) */}
        <div className="border-t border-white/10 p-3 bg-[#060a16]">
          <div className="flex items-center gap-2.5">
            <div className="flex h-7 w-7 items-center justify-center rounded-md bg-teal-500/20 text-teal-400 shrink-0">
              <ShieldCheck className="h-4 w-4" />
            </div>
            <div className="truncate">
              <p className="text-xs font-bold text-slate-200 truncate">Ashulia & Gazipur Units</p>
              <p className="text-[10px] text-slate-400 font-mono tracking-tight">BGMEA #4821 • DEPZ Dhaka</p>
            </div>
          </div>
        </div>
      </aside>
    </>
  );
};
