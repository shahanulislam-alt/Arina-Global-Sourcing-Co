import React, { useState, useEffect } from 'react';
import {
  Globe,
  Plus,
  Search,
  Filter,
  CheckCircle2,
  AlertCircle,
  ExternalLink,
  RefreshCw,
  Edit2,
  Trash2,
  Check,
  ChevronDown,
  ChevronUp,
  SlidersHorizontal,
  Bookmark,
  Sparkles,
  Layers,
  ArrowRight,
  RotateCcw,
  Tag,
  ShieldCheck,
  X,
  Compass,
  FileText,
  DollarSign,
  Palette,
  Eye,
} from 'lucide-react';
import {
  FashionResearchWebsite,
  ResearchPriority,
  ResearchStatus,
  WebsiteSourceCitation,
} from '../../types';
import {
  websiteResearchService,
  DEFAULT_FASHION_WEBSITES,
} from '../../services/websiteResearchService';

interface AiWebsiteResearchLibraryProps {
  onSelectForProposal?: (selectedSites: FashionResearchWebsite[]) => void;
  onNavigateToStudio?: () => void;
}

export const AiWebsiteResearchLibrary: React.FC<AiWebsiteResearchLibraryProps> = ({
  onSelectForProposal,
  onNavigateToStudio,
}) => {
  const [websites, setWebsites] = useState<FashionResearchWebsite[]>(() =>
    websiteResearchService.getWebsites()
  );

  // Search & Filter state
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSegment, setSelectedSegment] = useState<string>('All');
  const [selectedMarket, setSelectedMarket] = useState<string>('All');
  const [selectedPriority, setSelectedPriority] = useState<string>('All');
  const [statusFilter, setStatusFilter] = useState<'All' | 'Enabled' | 'Disabled'>('All');
  const [viewMode, setViewMode] = useState<'grid' | 'table'>('grid');

  // Expanded card state for source citations
  const [expandedSiteIds, setExpandedSiteIds] = useState<Record<string, boolean>>({
    'site-zara-uk': true,
    'site-uniqlo-global': true,
  });

  // Batch selection
  const [selectedSiteIds, setSelectedSiteIds] = useState<string[]>(() =>
    websites.filter((w) => w.enabled).map((w) => w.id)
  );

  // Live scanning states
  const [scanningSiteId, setScanningSiteId] = useState<string | null>(null);
  const [isBatchScanning, setIsBatchScanning] = useState<boolean>(false);
  const [batchProgress, setBatchProgress] = useState<{ current: number; total: number; siteName: string } | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Add / Edit Modal state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingSiteId, setEditingSiteId] = useState<string | null>(null);
  const [formName, setFormName] = useState('');
  const [formUrl, setFormUrl] = useState('');
  const [formMarket, setFormMarket] = useState('UK / Europe');
  const [formSegment, setFormSegment] = useState('Contemporary High-Street Retail');
  const [formCategories, setFormCategories] = useState('Knitwear, Polos, T-Shirts');
  const [formPriority, setFormPriority] = useState<ResearchPriority>('High');
  const [formEnabled, setFormEnabled] = useState(true);

  // Reload websites from service
  const refreshList = () => {
    const list = websiteResearchService.getWebsites();
    setWebsites(list);
  };

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 4000);
  };

  const toggleExpand = (siteId: string) => {
    setExpandedSiteIds((prev) => ({ ...prev, [siteId]: !prev[siteId] }));
  };

  const handleToggleEnable = (siteId: string) => {
    const newState = websiteResearchService.toggleEnable(siteId);
    refreshList();
    showToast(`Website ${newState ? 'enabled' : 'disabled'} for research.`);
  };

  const handleDelete = (siteId: string, siteName: string) => {
    if (confirm(`Remove "${siteName}" from the Fashion Research Library?`)) {
      websiteResearchService.deleteWebsite(siteId);
      refreshList();
      showToast(`Removed "${siteName}" from research library.`);
    }
  };

  const handleResetDefaults = () => {
    if (confirm('Reset to the 9 default curated fashion research websites (Zara, Uniqlo, H&M, Mango, Prada, Vogue, Pinterest, Lululemon, Alo Yoga)?')) {
      const reset = websiteResearchService.resetToDefaults();
      setWebsites(reset);
      setSelectedSiteIds(reset.filter((w) => w.enabled).map((w) => w.id));
      showToast('Research library restored to default curated websites.');
    }
  };

  const openAddModal = () => {
    setEditingSiteId(null);
    setFormName('');
    setFormUrl('');
    setFormMarket('UK / Europe');
    setFormSegment('Contemporary High-Street Retail');
    setFormCategories('Knitwear, Polos, T-Shirts');
    setFormPriority('High');
    setFormEnabled(true);
    setIsModalOpen(true);
  };

  const openEditModal = (site: FashionResearchWebsite) => {
    setEditingSiteId(site.id);
    setFormName(site.name);
    setFormUrl(site.url);
    setFormMarket(site.countryMarket);
    setFormSegment(site.retailSegment);
    setFormCategories(site.productCategories.join(', '));
    setFormPriority(site.researchPriority);
    setFormEnabled(site.enabled);
    setIsModalOpen(true);
  };

  const handleSaveModal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formName.trim() || !formUrl.trim()) return;

    const categoriesArray = formCategories
      .split(',')
      .map((c) => c.trim())
      .filter((c) => c.length > 0);

    if (editingSiteId) {
      websiteResearchService.updateWebsite(editingSiteId, {
        name: formName.trim(),
        url: formUrl.trim(),
        countryMarket: formMarket.trim(),
        retailSegment: formSegment.trim(),
        productCategories: categoriesArray,
        researchPriority: formPriority,
        enabled: formEnabled,
      });
      showToast(`Updated "${formName}".`);
    } else {
      websiteResearchService.addWebsite({
        name: formName.trim(),
        url: formUrl.trim(),
        countryMarket: formMarket.trim(),
        retailSegment: formSegment.trim(),
        productCategories: categoriesArray,
        researchPriority: formPriority,
        enabled: formEnabled,
      });
      showToast(`Added "${formName}" to Research Library.`);
    }

    refreshList();
    setIsModalOpen(false);
  };

  // Live Deep Scan Single Site
  const handleScanSite = async (siteId: string) => {
    setScanningSiteId(siteId);
    try {
      const res = await websiteResearchService.scanWebsite(siteId);
      refreshList();
      if (res.success) {
        setExpandedSiteIds((prev) => ({ ...prev, [siteId]: true }));
        showToast(`AI Deep scan completed for ${websites.find((w) => w.id === siteId)?.name || 'website'}!`);
      } else {
        showToast(res.error || 'Research scan completed with catalogue baseline.');
      }
    } catch {
      showToast('Scan concluded.');
    } finally {
      setScanningSiteId(null);
    }
  };

  // Batch Live Scan
  const handleBatchScan = async () => {
    const toScan = selectedSiteIds.length > 0 ? selectedSiteIds : websites.filter((w) => w.enabled).map((w) => w.id);
    if (toScan.length === 0) {
      showToast('No enabled websites selected to scan.');
      return;
    }

    setIsBatchScanning(true);
    setBatchProgress({ current: 0, total: toScan.length, siteName: 'Initializing scan...' });

    try {
      const res = await websiteResearchService.scanAllSelected(toScan, (curr, tot, name) => {
        setBatchProgress({ current: curr, total: tot, siteName: name });
      });
      refreshList();
      showToast(`Batch research scan finished: ${res.succeeded} updated successfully.`);
    } catch {
      showToast('Batch scan finished.');
    } finally {
      setIsBatchScanning(false);
      setBatchProgress(null);
    }
  };

  const handleSelectAll = () => {
    if (selectedSiteIds.length === filteredWebsites.length) {
      setSelectedSiteIds([]);
    } else {
      setSelectedSiteIds(filteredWebsites.map((w) => w.id));
    }
  };

  const toggleSelectOne = (id: string) => {
    setSelectedSiteIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  // Unique lists for filters
  const allSegments = ['All', ...Array.from(new Set(websites.map((w) => w.retailSegment)))];
  const allMarkets = ['All', 'UK / Europe', 'Global / Japan / UK', 'Spain / EU / UK', 'Italy / Global Luxury', 'USA / Canada / UK', 'USA / Global'];

  // Filtered websites
  const filteredWebsites = websites.filter((site) => {
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      const matchName = site.name.toLowerCase().includes(q);
      const matchUrl = site.url.toLowerCase().includes(q);
      const matchCat = site.productCategories.some((c) => c.toLowerCase().includes(q));
      const matchMarket = site.countryMarket.toLowerCase().includes(q);
      if (!matchName && !matchUrl && !matchCat && !matchMarket) return false;
    }
    if (selectedSegment !== 'All' && site.retailSegment !== selectedSegment) return false;
    if (selectedMarket !== 'All' && !site.countryMarket.includes(selectedMarket)) return false;
    if (selectedPriority !== 'All' && site.researchPriority !== selectedPriority) return false;
    if (statusFilter === 'Enabled' && !site.enabled) return false;
    if (statusFilter === 'Disabled' && site.enabled) return false;
    return true;
  });

  const totalCitationsCount = websites.reduce((acc, site) => acc + (site.sourceCitations?.length || 0), 0);
  const enabledCount = websites.filter((w) => w.enabled).length;

  return (
    <div className="space-y-6 animate-in fade-in pb-16 font-sans">
      {/* 1. Header & Statistical Overview Banner */}
      <div className="bg-gradient-to-br from-[#0c1527] via-[#101f3b] to-[#14294d] text-white rounded-2xl p-6 sm:p-7 shadow-xl border border-slate-700/50 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-500 text-slate-950 font-bold shadow-xs">
                <Compass className="h-5 w-5" />
              </span>
              <h1 className="text-xl sm:text-2xl font-black tracking-tight text-white">
                AI Fashion Website Research Library
              </h1>
              <span className="rounded-full bg-teal-400/20 text-teal-300 border border-teal-400/40 px-2.5 py-0.5 text-[10px] font-bold font-mono">
                GOOGLE SEARCH & URL CONTEXT
              </span>
            </div>
            <p className="text-xs sm:text-sm text-slate-300 max-w-3xl leading-relaxed">
              Register, manage, and research global fashion retailer websites. The AI explores deep collection pages, product catalogues, and runway archives beyond the homepage to synthesize verified garment silhouettes, colorways, and fabric directions.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={openAddModal}
              className="inline-flex items-center gap-1.5 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-bold px-3.5 py-2 text-xs shadow-xs transition-colors"
            >
              <Plus className="h-4 w-4" />
              <span>Add Fashion Website</span>
            </button>

            <button
              onClick={handleBatchScan}
              disabled={isBatchScanning}
              className="inline-flex items-center gap-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold px-3.5 py-2 text-xs border border-slate-600 shadow-xs transition-colors disabled:opacity-50"
            >
              <RefreshCw className={`h-3.5 w-3.5 text-teal-400 ${isBatchScanning ? 'animate-spin' : ''}`} />
              <span>{isBatchScanning ? 'Scanning Batch...' : 'Run Deep AI Scan (Selected)'}</span>
            </button>

            {onNavigateToStudio && (
              <button
                onClick={onNavigateToStudio}
                className="inline-flex items-center gap-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white font-bold px-3.5 py-2 text-xs border border-white/20 shadow-xs transition-colors"
                title="Return to the Proposal Studio to build presentations"
              >
                <span>Return to Studio</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Library Metrics Ribbon */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 border-t border-slate-700/60 text-xs">
          <div className="bg-slate-800/60 rounded-xl p-3 border border-slate-700/80">
            <span className="text-[10px] uppercase font-bold text-slate-400 block font-mono">
              Registered Sources
            </span>
            <div className="flex items-center gap-2 mt-0.5">
              <span className="text-lg font-black text-white">{websites.length}</span>
              <span className="text-[11px] text-teal-300 font-medium">Retailers & Portals</span>
            </div>
          </div>

          <div className="bg-slate-800/60 rounded-xl p-3 border border-slate-700/80">
            <span className="text-[10px] uppercase font-bold text-slate-400 block font-mono">
              Active For Research
            </span>
            <div className="flex items-center gap-2 mt-0.5">
              <span className="text-lg font-black text-emerald-400">{enabledCount}</span>
              <span className="text-[11px] text-slate-300 font-medium">of {websites.length} enabled</span>
            </div>
          </div>

          <div className="bg-slate-800/60 rounded-xl p-3 border border-slate-700/80">
            <span className="text-[10px] uppercase font-bold text-slate-400 block font-mono">
              Verified Collection URLs
            </span>
            <div className="flex items-center gap-2 mt-0.5">
              <span className="text-lg font-black text-teal-300">{totalCitationsCount}</span>
              <span className="text-[11px] text-slate-300 font-medium">deep page citations</span>
            </div>
          </div>

          <div className="bg-slate-800/60 rounded-xl p-3 border border-slate-700/80">
            <span className="text-[10px] uppercase font-bold text-slate-400 block font-mono">
              Crawl Methodology
            </span>
            <div className="flex items-center gap-1.5 mt-0.5">
              <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse"></span>
              <span className="text-xs font-bold text-slate-200">Non-Homepage Deep Search</span>
            </div>
          </div>
        </div>
      </div>

      {/* Progress banner for batch scanning */}
      {isBatchScanning && batchProgress && (
        <div className="rounded-xl bg-teal-50 border border-teal-200 p-4 text-xs text-teal-900 shadow-sm animate-in fade-in flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <RefreshCw className="h-5 w-5 text-teal-600 animate-spin shrink-0" />
            <div>
              <p className="font-bold">
                Conducting Live AI Search & URL Grounding ({batchProgress.current} / {batchProgress.total})
              </p>
              <p className="text-[11px] text-teal-700 mt-0.5">
                Scanning sub-category collections on <span className="font-bold">{batchProgress.siteName}</span>...
              </p>
            </div>
          </div>
          <span className="font-mono text-xs font-bold bg-teal-200/70 text-teal-900 px-2.5 py-1 rounded-lg">
            {Math.round((batchProgress.current / batchProgress.total) * 100)}%
          </span>
        </div>
      )}

      {/* Toast message */}
      {toastMessage && (
        <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-3 text-xs text-emerald-900 flex items-center justify-between shadow-xs animate-in fade-in">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
            <span className="font-medium">{toastMessage}</span>
          </div>
          <button onClick={() => setToastMessage(null)} className="text-emerald-700 hover:text-emerald-900 font-bold">
            ✕
          </button>
        </div>
      )}

      {/* 2. Search, Filter, and Action Bar */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-4 shadow-xs space-y-3">
        <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
          {/* Search box */}
          <div className="relative flex-1">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
              <Search className="h-4 w-4" />
            </div>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search website name, URL, product categories (e.g. Zara, Polos, Linen, Uniqlo)..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50/50 pl-9 pr-3 py-2 text-xs text-slate-800 placeholder-slate-400 focus:bg-white focus:outline-none focus:border-teal-600 transition-colors shadow-2xs"
            />
          </div>

          {/* Quick Filter Selectors */}
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <select
              value={selectedSegment}
              onChange={(e) => setSelectedSegment(e.target.value)}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 focus:outline-none focus:border-teal-600 shadow-2xs"
            >
              <option value="All">All Retail Segments</option>
              {allSegments.filter((s) => s !== 'All').map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>

            <select
              value={selectedPriority}
              onChange={(e) => setSelectedPriority(e.target.value)}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 focus:outline-none focus:border-teal-600 shadow-2xs"
            >
              <option value="All">All Priorities</option>
              <option value="High">High Priority</option>
              <option value="Benchmark">Benchmark / Directional</option>
              <option value="Medium">Medium Priority</option>
              <option value="Low">Low Priority</option>
            </select>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as any)}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 focus:outline-none focus:border-teal-600 shadow-2xs"
            >
              <option value="All">All Status</option>
              <option value="Enabled">Enabled Only ({enabledCount})</option>
              <option value="Disabled">Disabled Only ({websites.length - enabledCount})</option>
            </select>

            <button
              onClick={handleResetDefaults}
              className="inline-flex items-center gap-1 text-slate-500 hover:text-slate-800 bg-slate-100 hover:bg-slate-200 px-3 py-2 rounded-xl text-xs font-medium transition-colors"
              title="Reset to 9 default curated websites"
            >
              <RotateCcw className="h-3 w-3" />
              <span>Reset Defaults</span>
            </button>
          </div>
        </div>

        {/* Selection summary bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 text-xs text-slate-600">
          <div className="flex items-center gap-3">
            <label className="flex items-center gap-1.5 cursor-pointer select-none font-semibold text-slate-700">
              <input
                type="checkbox"
                checked={selectedSiteIds.length > 0 && selectedSiteIds.length === filteredWebsites.length}
                onChange={handleSelectAll}
                className="rounded border-slate-300 text-teal-600 focus:ring-teal-500 h-3.5 w-3.5"
              />
              <span>Select All Filtered ({filteredWebsites.length})</span>
            </label>
            <span className="text-slate-300">|</span>
            <span className="text-slate-500">
              {selectedSiteIds.length} of {websites.length} sources selected for batch actions
            </span>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-[11px] text-slate-400">View Layout:</span>
            <div className="flex rounded-lg bg-slate-100 p-0.5 border border-slate-200">
              <button
                onClick={() => setViewMode('grid')}
                className={`px-2.5 py-1 rounded text-xs font-medium transition-colors ${
                  viewMode === 'grid' ? 'bg-white text-slate-900 shadow-2xs font-bold' : 'text-slate-600'
                }`}
              >
                Cards
              </button>
              <button
                onClick={() => setViewMode('table')}
                className={`px-2.5 py-1 rounded text-xs font-medium transition-colors ${
                  viewMode === 'table' ? 'bg-white text-slate-900 shadow-2xs font-bold' : 'text-slate-600'
                }`}
              >
                Table
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* 3. Cards Grid View */}
      {viewMode === 'grid' ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-5">
          {filteredWebsites.map((site) => {
            const isScanning = scanningSiteId === site.id;
            const isExpanded = !!expandedSiteIds[site.id];
            const isSelected = selectedSiteIds.includes(site.id);

            return (
              <div
                key={site.id}
                className={`bg-white rounded-2xl border transition-all shadow-xs flex flex-col justify-between overflow-hidden ${
                  !site.enabled
                    ? 'border-slate-200/70 bg-slate-50/40 opacity-75'
                    : isSelected
                    ? 'border-teal-300 ring-2 ring-teal-500/20 shadow-sm'
                    : 'border-slate-200 hover:border-slate-300'
                }`}
              >
                {/* Card Header */}
                <div className="p-5 space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3">
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => toggleSelectOne(site.id)}
                        className="mt-1 rounded border-slate-300 text-teal-600 focus:ring-teal-500 h-4 w-4"
                      />
                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className="font-bold text-slate-900 text-sm leading-snug">
                            {site.name}
                          </h3>
                          <span
                            className={`rounded px-1.5 py-0.5 text-[10px] font-bold font-mono uppercase tracking-wider ${
                              site.researchPriority === 'Benchmark'
                                ? 'bg-purple-100 text-purple-800 border border-purple-200'
                                : site.researchPriority === 'High'
                                ? 'bg-rose-100 text-rose-800 border border-rose-200'
                                : 'bg-slate-100 text-slate-700 border border-slate-200'
                            }`}
                          >
                            {site.researchPriority}
                          </span>
                        </div>

                        {/* Retail segment & market */}
                        <p className="text-[11px] text-slate-500 font-medium mt-0.5">
                          {site.retailSegment} · <span className="text-slate-700 font-semibold">{site.countryMarket}</span>
                        </p>
                      </div>
                    </div>

                    {/* Enable / Disable switch */}
                    <button
                      onClick={() => handleToggleEnable(site.id)}
                      className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                        site.enabled ? 'bg-teal-600' : 'bg-slate-300'
                      }`}
                      title={site.enabled ? 'Disable website research' : 'Enable website research'}
                    >
                      <span
                        className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow-xs ring-0 transition duration-200 ease-in-out ${
                          site.enabled ? 'translate-x-4' : 'translate-x-0'
                        }`}
                      />
                    </button>
                  </div>

                  {/* URL Row */}
                  <div className="flex items-center justify-between text-xs bg-slate-50 rounded-xl px-3 py-2 border border-slate-100 font-mono">
                    <span className="text-slate-600 truncate text-[11px] select-all">
                      {site.url}
                    </span>
                    <a
                      href={site.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-slate-400 hover:text-teal-600 ml-2 shrink-0 p-0.5"
                      title="Open external website safely in new tab"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  </div>

                  {/* Product Category Tags */}
                  <div className="space-y-1">
                    <span className="text-[10px] uppercase font-bold text-slate-400 block font-mono">
                      Target Product Categories
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {site.productCategories.map((cat, idx) => (
                        <span
                          key={idx}
                          className="bg-slate-100 text-slate-700 text-[10px] font-semibold px-2 py-0.5 rounded-md border border-slate-200/80"
                        >
                          {cat}
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* Research Status & Last Date */}
                  <div className="flex items-center justify-between text-xs pt-2 border-t border-slate-100">
                    <div className="flex items-center gap-1.5">
                      <span
                        className={`h-2 w-2 rounded-full ${
                          site.researchStatus === 'Completed'
                            ? 'bg-emerald-500'
                            : site.researchStatus === 'Scanning'
                            ? 'bg-teal-500 animate-ping'
                            : 'bg-amber-400'
                        }`}
                      />
                      <span className="text-[11px] font-semibold text-slate-700">
                        {site.researchStatus === 'Completed' ? 'Crawled' : site.researchStatus}
                      </span>
                      {site.lastResearchDate && (
                        <span className="text-[10px] text-slate-400 font-mono">
                          ({site.lastResearchDate})
                        </span>
                      )}
                    </div>

                    <span className="text-[10px] font-mono text-teal-800 bg-teal-50 border border-teal-200 px-2 py-0.5 rounded font-bold">
                      {site.sourceCitations?.length || 0} citations
                    </span>
                  </div>

                  {/* Source Citations Toggle Header */}
                  {site.sourceCitations && site.sourceCitations.length > 0 && (
                    <button
                      type="button"
                      onClick={() => toggleExpand(site.id)}
                      className="w-full flex items-center justify-between text-xs font-semibold text-teal-800 bg-teal-50/70 hover:bg-teal-100/60 p-2.5 rounded-xl border border-teal-200/80 transition-colors"
                    >
                      <div className="flex items-center gap-1.5">
                        <FileText className="h-3.5 w-3.5 text-teal-600" />
                        <span>Discovered Collection Citations ({site.sourceCitations.length})</span>
                      </div>
                      {isExpanded ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                    </button>
                  )}

                  {/* Expandable Citations Drawer */}
                  {isExpanded && site.sourceCitations && site.sourceCitations.length > 0 && (
                    <div className="space-y-2.5 pt-1 animate-in fade-in">
                      {site.sourceCitations.map((cite) => (
                        <div
                          key={cite.id}
                          className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/80 text-xs space-y-1.5"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <span className="font-bold text-slate-800 text-[11px] leading-snug">
                              {cite.title}
                            </span>
                            <span className="text-[9px] uppercase font-mono font-bold px-1.5 py-0.5 rounded bg-slate-200 text-slate-700 shrink-0">
                              {cite.pageType}
                            </span>
                          </div>

                          <a
                            href={cite.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-[10px] font-mono text-teal-700 hover:text-teal-900 truncate block underline"
                          >
                            {cite.url}
                          </a>

                          {cite.snippet && (
                            <p className="text-[11px] text-slate-600 leading-relaxed italic bg-white p-2 rounded-lg border border-slate-100">
                              "{cite.snippet}"
                            </p>
                          )}

                          {cite.discoveredTrends && cite.discoveredTrends.length > 0 && (
                            <div className="flex flex-wrap gap-1 pt-0.5">
                              {cite.discoveredTrends.map((tr, i) => (
                                <span
                                  key={i}
                                  className="text-[9px] font-semibold bg-teal-100/80 text-teal-900 px-1.5 py-0.5 rounded font-mono"
                                >
                                  #{tr}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                      ))}

                      {/* Discovered Insights Snapshot */}
                      {site.discoveredInsights && (
                        <div className="p-3 bg-amber-50/70 border border-amber-200/80 rounded-xl text-xs space-y-1.5">
                          <span className="text-[10px] uppercase font-bold text-amber-900 block font-mono flex items-center gap-1">
                            <Sparkles className="h-3 w-3 text-amber-600" />
                            <span>Catalog Takeaway & Sourcing Intel</span>
                          </span>

                          {site.discoveredInsights.keyTakeaway && (
                            <p className="text-[11px] text-slate-700 font-medium">
                              {site.discoveredInsights.keyTakeaway}
                            </p>
                          )}

                          {site.discoveredInsights.materialsAndYarns && (
                            <div className="text-[10px] text-slate-600">
                              <span className="font-bold text-slate-700">Fabrics/Yarns: </span>
                              {site.discoveredInsights.materialsAndYarns.join(' · ')}
                            </div>
                          )}

                          {site.discoveredInsights.pricePointObservation && (
                            <div className="text-[10px] text-slate-600">
                              <span className="font-bold text-slate-700">Retail Benchmark: </span>
                              {site.discoveredInsights.pricePointObservation}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* Card Action Footer */}
                <div className="px-5 py-3 bg-slate-50/80 border-t border-slate-100 flex items-center justify-between text-xs">
                  <button
                    onClick={() => handleScanSite(site.id)}
                    disabled={isScanning}
                    className="inline-flex items-center gap-1.5 font-bold text-teal-700 hover:text-teal-900 bg-white hover:bg-teal-50 border border-teal-200 px-3 py-1.5 rounded-lg transition-colors shadow-2xs disabled:opacity-50"
                  >
                    <RefreshCw className={`h-3 w-3 ${isScanning ? 'animate-spin' : ''}`} />
                    <span>{isScanning ? 'Deep Scanning...' : 'Live AI Scan'}</span>
                  </button>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => openEditModal(site)}
                      className="p-1.5 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-white border border-transparent hover:border-slate-200 transition-colors"
                      title="Edit website details"
                    >
                      <Edit2 className="h-3.5 w-3.5" />
                    </button>
                    <button
                      onClick={() => handleDelete(site.id, site.name)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-white border border-transparent hover:border-slate-200 transition-colors"
                      title="Delete website"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* 4. Compact Table View */
        <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-600 uppercase font-mono text-[10px] border-b border-slate-200">
                <tr>
                  <th className="py-3 px-4 w-10">
                    <input
                      type="checkbox"
                      checked={selectedSiteIds.length > 0 && selectedSiteIds.length === filteredWebsites.length}
                      onChange={handleSelectAll}
                      className="rounded border-slate-300 text-teal-600 focus:ring-teal-500 h-3.5 w-3.5"
                    />
                  </th>
                  <th className="py-3 px-4">Website & Brand</th>
                  <th className="py-3 px-4">Market</th>
                  <th className="py-3 px-4">Retail Segment</th>
                  <th className="py-3 px-4">Categories</th>
                  <th className="py-3 px-4">Priority</th>
                  <th className="py-3 px-4">Citations</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredWebsites.map((site) => (
                  <tr key={site.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3 px-4">
                      <input
                        type="checkbox"
                        checked={selectedSiteIds.includes(site.id)}
                        onChange={() => toggleSelectOne(site.id)}
                        className="rounded border-slate-300 text-teal-600 focus:ring-teal-500 h-3.5 w-3.5"
                      />
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-bold text-slate-900">{site.name}</div>
                      <a
                        href={site.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[11px] text-teal-700 hover:underline font-mono truncate block max-w-xs"
                      >
                        {site.url}
                      </a>
                    </td>
                    <td className="py-3 px-4 text-slate-700 font-medium whitespace-nowrap">
                      {site.countryMarket}
                    </td>
                    <td className="py-3 px-4 text-slate-600 text-[11px]">
                      {site.retailSegment}
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex flex-wrap gap-1 max-w-xs">
                        {site.productCategories.slice(0, 3).map((c, i) => (
                          <span key={i} className="bg-slate-100 text-slate-700 text-[9px] px-1.5 py-0.5 rounded">
                            {c}
                          </span>
                        ))}
                        {site.productCategories.length > 3 && (
                          <span className="text-[9px] text-slate-400">+{site.productCategories.length - 3}</span>
                        )}
                      </div>
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span
                        className={`rounded px-1.5 py-0.5 text-[9px] font-bold font-mono uppercase ${
                          site.researchPriority === 'Benchmark'
                            ? 'bg-purple-100 text-purple-800'
                            : site.researchPriority === 'High'
                            ? 'bg-rose-100 text-rose-800'
                            : 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {site.researchPriority}
                      </span>
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap font-mono text-[11px] text-teal-800 font-bold">
                      {site.sourceCitations?.length || 0}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <button
                        onClick={() => handleToggleEnable(site.id)}
                        className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                          site.enabled ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-500'
                        }`}
                      >
                        {site.enabled ? 'Enabled' : 'Disabled'}
                      </button>
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap space-x-1">
                      <button
                        onClick={() => handleScanSite(site.id)}
                        className="text-teal-700 hover:text-teal-900 bg-teal-50 px-2 py-1 rounded text-[11px] font-semibold"
                      >
                        Scan
                      </button>
                      <button
                        onClick={() => openEditModal(site)}
                        className="text-slate-600 hover:text-slate-900 p-1"
                      >
                        <Edit2 className="h-3.5 w-3.5 inline" />
                      </button>
                      <button
                        onClick={() => handleDelete(site.id, site.name)}
                        className="text-rose-500 hover:text-rose-700 p-1"
                      >
                        <Trash2 className="h-3.5 w-3.5 inline" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 5. Add / Edit Website Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-lg w-full p-6 space-y-4 animate-in fade-in">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <Globe className="h-5 w-5 text-teal-600" />
                <h3 className="font-bold text-slate-900 text-base">
                  {editingSiteId ? 'Edit Fashion Research Website' : 'Register New Fashion Website'}
                </h3>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 font-bold p-1 rounded"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveModal} className="space-y-4 text-xs">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Website / Brand Name *
                </label>
                <input
                  type="text"
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  placeholder="e.g. Zara UK, Cos, Massimo Dutti, Reformation"
                  className="w-full rounded-xl border border-slate-200 bg-white p-2.5 text-xs text-slate-800 focus:outline-none focus:border-teal-600 shadow-2xs"
                  required
                  autoFocus
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Website URL *
                </label>
                <input
                  type="url"
                  value={formUrl}
                  onChange={(e) => setFormUrl(e.target.value)}
                  placeholder="https://www.zara.com/uk/"
                  className="w-full rounded-xl border border-slate-200 bg-white p-2.5 text-xs text-slate-800 font-mono focus:outline-none focus:border-teal-600 shadow-2xs"
                  required
                />
                <span className="text-[10px] text-slate-400 block mt-1">
                  Base URL or specific regional store URL. Deep collection pages will be explored during AI scan.
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Country / Market
                  </label>
                  <input
                    type="text"
                    value={formMarket}
                    onChange={(e) => setFormMarket(e.target.value)}
                    placeholder="e.g. UK / Europe, USA, Global"
                    className="w-full rounded-xl border border-slate-200 bg-white p-2.5 text-xs text-slate-800 focus:outline-none focus:border-teal-600 shadow-2xs"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Retail Segment
                  </label>
                  <input
                    type="text"
                    value={formSegment}
                    onChange={(e) => setFormSegment(e.target.value)}
                    placeholder="e.g. Fast Fashion, Luxury, Athleisure"
                    className="w-full rounded-xl border border-slate-200 bg-white p-2.5 text-xs text-slate-800 focus:outline-none focus:border-teal-600 shadow-2xs"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Product Categories (comma-separated)
                </label>
                <input
                  type="text"
                  value={formCategories}
                  onChange={(e) => setFormCategories(e.target.value)}
                  placeholder="Knitwear, Polos, T-Shirts, Outerwear"
                  className="w-full rounded-xl border border-slate-200 bg-white p-2.5 text-xs text-slate-800 focus:outline-none focus:border-teal-600 shadow-2xs"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-center">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Research Priority
                  </label>
                  <select
                    value={formPriority}
                    onChange={(e) => setFormPriority(e.target.value as any)}
                    className="w-full rounded-xl border border-slate-200 bg-white p-2.5 text-xs text-slate-800 focus:outline-none focus:border-teal-600 shadow-2xs"
                  >
                    <option value="High">High (Core Commercial Benchmark)</option>
                    <option value="Benchmark">Benchmark / Directional Runway</option>
                    <option value="Medium">Medium</option>
                    <option value="Low">Low</option>
                  </select>
                </div>

                <div className="pt-4">
                  <label className="flex items-center gap-2 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={formEnabled}
                      onChange={(e) => setFormEnabled(e.target.checked)}
                      className="rounded border-slate-300 text-teal-600 focus:ring-teal-500 h-4 w-4"
                    />
                    <span className="font-semibold text-slate-700 text-xs">
                      Enable for AI Proposal Grounding
                    </span>
                  </label>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-[#0f1c3f] hover:bg-slate-800 text-white px-5 py-2 text-xs font-bold transition-colors shadow-xs"
                >
                  {editingSiteId ? 'Save Changes' : 'Add to Library'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
