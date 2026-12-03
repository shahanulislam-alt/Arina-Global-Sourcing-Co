// src/components/modules/PresentationLibrary.tsx
// Enterprise Presentation Library for Arina Global Sourcing Co.
// Enables uploading, managing, previewing, and downloading PDF & PPT/PPTX presentation decks.

import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  FileText,
  Presentation,
  Upload,
  Download,
  Trash2,
  Search,
  Filter,
  Plus,
  RefreshCw,
  Eye,
  CheckCircle2,
  Clock,
  Sparkles,
  Layers,
  ArrowUpDown,
  X,
  ExternalLink,
  Tag,
  Calendar,
  Building2,
  HardDrive,
  FileCheck,
  AlertCircle,
  FolderOpen,
} from 'lucide-react';
import { StoredPresentationFile } from '../../types';
import { presentationLibraryService } from '../../services/presentationLibraryService';

interface PresentationLibraryProps {
  onNavigateToGenerator?: () => void;
}

const BUYER_OPTIONS = [
  'Zara (Inditex)',
  'M&S (Marks & Spencer)',
  'Next UK',
  'Mango',
  'H&M',
  'COS',
  'Reiss',
  'Target USA',
  'Primark',
  'Massimo Dutti',
  'Other / Custom',
];

const SEASON_OPTIONS = [
  'SS27',
  'AW27',
  'SS28',
  'AW28',
  'SS26',
  'AW26',
  'Core / Carryover',
];

const CATEGORY_OPTIONS = [
  'Knitwear & Sweaters',
  'Tops & Blouses',
  'Woven & Shirts',
  'Outerwear & Jackets',
  'Denim & Trousers',
  'Activewear & Athleisure',
  'Dresses & Skirts',
];

export const PresentationLibrary: React.FC<PresentationLibraryProps> = ({
  onNavigateToGenerator,
}) => {
  const [presentations, setPresentations] = useState<StoredPresentationFile[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [typeFilter, setTypeFilter] = useState<'all' | 'pptx' | 'pdf'>('all');
  const [buyerFilter, setBuyerFilter] = useState<string>('all');
  const [seasonFilter, setSeasonFilter] = useState<string>('all');
  const [sortBy, setSortBy] = useState<'newest' | 'oldest' | 'name' | 'size'>('newest');
  const [viewMode, setViewMode] = useState<'grid' | 'table'>('grid');

  // Upload Modal State
  const [isUploadModalOpen, setIsUploadModalOpen] = useState<boolean>(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploadTitle, setUploadTitle] = useState<string>('');
  const [uploadBuyer, setUploadBuyer] = useState<string>('Zara (Inditex)');
  const [uploadSeason, setUploadSeason] = useState<string>('SS27');
  const [uploadCategory, setUploadCategory] = useState<string>('Knitwear & Sweaters');
  const [uploadSlideCount, setUploadSlideCount] = useState<number>(7);
  const [uploadNotes, setUploadNotes] = useState<string>('');
  const [isUploading, setIsUploading] = useState<boolean>(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [isDragOver, setIsDragOver] = useState<boolean>(false);

  // Preview Modal State
  const [previewItem, setPreviewItem] = useState<StoredPresentationFile | null>(null);
  const [previewBlobUrl, setPreviewBlobUrl] = useState<string | null>(null);

  // Download feedback states
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Load presentations on mount
  const loadPresentations = async () => {
    setIsLoading(true);
    try {
      await presentationLibraryService.ensureInitialized();
      const items = await presentationLibraryService.getAllPresentations();
      setPresentations(items);
    } catch (err) {
      console.error('[PresentationLibrary] Load error:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadPresentations();
  }, []);

  // Show auto-dismissing toast
  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  // -------------------------------------------------------------
  // STATS CALCULATIONS
  // -------------------------------------------------------------
  const stats = useMemo(() => {
    const totalCount = presentations.length;
    const pptxCount = presentations.filter((p) => p.fileType === 'pptx' || p.fileType === 'ppt').length;
    const pdfCount = presentations.filter((p) => p.fileType === 'pdf').length;
    const totalBytes = presentations.reduce((acc, curr) => acc + (curr.fileSizeBytes || 0), 0);
    const totalMb = (totalBytes / (1024 * 1024)).toFixed(1);
    return { totalCount, pptxCount, pdfCount, totalMb };
  }, [presentations]);

  // -------------------------------------------------------------
  // FILTERING & SORTING
  // -------------------------------------------------------------
  const filteredPresentations = useMemo(() => {
    return presentations
      .filter((item) => {
        // Type filter
        if (typeFilter === 'pptx' && item.fileType !== 'pptx' && item.fileType !== 'ppt') return false;
        if (typeFilter === 'pdf' && item.fileType !== 'pdf') return false;

        // Buyer filter
        if (buyerFilter !== 'all' && !item.buyerName.toLowerCase().includes(buyerFilter.toLowerCase())) {
          return false;
        }

        // Season filter
        if (seasonFilter !== 'all' && item.season !== seasonFilter) {
          return false;
        }

        // Search query
        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase();
          const matches =
            item.title.toLowerCase().includes(q) ||
            item.fileName.toLowerCase().includes(q) ||
            item.buyerName.toLowerCase().includes(q) ||
            item.season.toLowerCase().includes(q) ||
            item.category.toLowerCase().includes(q) ||
            (item.notes && item.notes.toLowerCase().includes(q)) ||
            (item.tags && item.tags.some((t) => t.toLowerCase().includes(q)));
          if (!matches) return false;
        }

        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'newest') {
          return new Date(b.uploadedAt).getTime() - new Date(a.uploadedAt).getTime();
        } else if (sortBy === 'oldest') {
          return new Date(a.uploadedAt).getTime() - new Date(b.uploadedAt).getTime();
        } else if (sortBy === 'name') {
          return a.title.localeCompare(b.title);
        } else if (sortBy === 'size') {
          return (b.fileSizeBytes || 0) - (a.fileSizeBytes || 0);
        }
        return 0;
      });
  }, [presentations, typeFilter, buyerFilter, seasonFilter, searchQuery, sortBy]);

  // -------------------------------------------------------------
  // UPLOAD HANDLERS
  // -------------------------------------------------------------
  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      processSelectedFile(e.target.files[0]);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      processSelectedFile(e.dataTransfer.files[0]);
    }
  };

  const processSelectedFile = (file: File) => {
    const name = file.name.toLowerCase();
    if (!name.endsWith('.pdf') && !name.endsWith('.pptx') && !name.endsWith('.ppt')) {
      setUploadError('Invalid file format. Please upload a PDF (.pdf) or PowerPoint (.pptx, .ppt) presentation.');
      return;
    }
    setUploadError(null);
    setSelectedFile(file);

    // Auto-populate Title from filename
    const cleanTitle = file.name
      .replace(/\.[^/.]+$/, '')
      .replace(/[_.-]+/g, ' ')
      .split(' ')
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
      .join(' ');
    setUploadTitle(cleanTitle);

    // Infer buyer
    if (/zara|inditex/i.test(name)) setUploadBuyer('Zara (Inditex)');
    else if (/m&s|marks/i.test(name)) setUploadBuyer('M&S (Marks & Spencer)');
    else if (/next/i.test(name)) setUploadBuyer('Next UK');
    else if (/mango/i.test(name)) setUploadBuyer('Mango');
    else if (/h&m|hm/i.test(name)) setUploadBuyer('H&M');
    else if (/cos/i.test(name)) setUploadBuyer('COS');

    // Infer season
    if (/ss27/i.test(name)) setUploadSeason('SS27');
    else if (/aw27/i.test(name)) setUploadSeason('AW27');
    else if (/ss28/i.test(name)) setUploadSeason('SS28');
    else if (/aw28/i.test(name)) setUploadSeason('AW28');
  };

  const handleUploadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFile) {
      setUploadError('Please select a PDF or PowerPoint file to upload.');
      return;
    }

    setIsUploading(true);
    setUploadError(null);

    try {
      const newRecord = await presentationLibraryService.uploadPresentationFile(selectedFile, {
        title: uploadTitle.trim() || selectedFile.name,
        buyerName: uploadBuyer,
        season: uploadSeason,
        category: uploadCategory,
        slideCount: uploadSlideCount || 7,
        notes: uploadNotes.trim() || `Uploaded on ${new Date().toLocaleDateString()}`,
        uploadedBy: 'Apparel Merchandiser',
      });

      setPresentations((prev) => [newRecord, ...prev]);
      showToast(`Successfully uploaded "${newRecord.title}" to Presentation Library!`);
      setIsUploadModalOpen(false);
      resetUploadForm();
    } catch (err: any) {
      console.error('[PresentationLibrary] Upload error:', err);
      setUploadError(err.message || 'Failed to upload presentation. Please try again.');
    } finally {
      setIsUploading(false);
    }
  };

  const resetUploadForm = () => {
    setSelectedFile(null);
    setUploadTitle('');
    setUploadBuyer('Zara (Inditex)');
    setUploadSeason('SS27');
    setUploadCategory('Knitwear & Sweaters');
    setUploadSlideCount(7);
    setUploadNotes('');
    setUploadError(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  // -------------------------------------------------------------
  // DOWNLOAD HANDLER
  // -------------------------------------------------------------
  const handleDownload = async (item: StoredPresentationFile) => {
    setDownloadingId(item.id);
    try {
      await presentationLibraryService.downloadPresentation(item.id);
      showToast(`Downloading "${item.fileName}"...`);
    } catch (err: any) {
      console.error('[PresentationLibrary] Download error:', err);
      alert(`Could not initiate download for ${item.fileName}: ${err.message}`);
    } finally {
      setDownloadingId(null);
    }
  };

  // -------------------------------------------------------------
  // DELETE HANDLER
  // -------------------------------------------------------------
  const handleDelete = async (item: StoredPresentationFile) => {
    if (window.confirm(`Are you sure you want to remove "${item.title}" from the library?`)) {
      try {
        await presentationLibraryService.deletePresentation(item.id);
        setPresentations((prev) => prev.filter((p) => p.id !== item.id));
        showToast(`Removed "${item.title}" from library.`);
        if (previewItem?.id === item.id) {
          setPreviewItem(null);
        }
      } catch (err: any) {
        alert(`Failed to delete: ${err.message}`);
      }
    }
  };

  // -------------------------------------------------------------
  // PREVIEW MODAL HANDLER
  // -------------------------------------------------------------
  const handleOpenPreview = async (item: StoredPresentationFile) => {
    setPreviewItem(item);
    if (item.dataUrl) {
      setPreviewBlobUrl(item.dataUrl);
    } else {
      setPreviewBlobUrl(null);
    }
  };

  const handleClosePreview = () => {
    setPreviewItem(null);
    setPreviewBlobUrl(null);
  };

  return (
    <div className="space-y-6">
      {/* --------------------------------------------------------- */}
      {/* 1. TOP HEADER & HERO SECTION */}
      {/* --------------------------------------------------------- */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#071329] via-[#0f284e] to-[#0a1e3b] p-6 text-white shadow-xl border border-teal-500/20">
        <div className="relative z-10 flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-start gap-4">
            <div className="rounded-xl bg-white/10 p-2.5 backdrop-blur-md border border-white/15 shadow-inner shrink-0">
              <img
                src="/assets/aistudio/Arina_Global_Sourcing_Emblem_8679e497.png"
                alt="Arina Global Sourcing Co. Emblem"
                className="h-12 w-12 object-contain"
              />
            </div>
            <div>
              <div className="flex items-center gap-2.5">
                <span className="rounded-md bg-teal-500/20 px-2 py-0.5 text-[11px] font-bold tracking-wider text-teal-300 uppercase border border-teal-400/30">
                  Commercial Sourcing Deck Vault
                </span>
                <span className="text-xs text-slate-300">Ashulia & Gazipur Units • DEPZ Dhaka</span>
              </div>
              <h1 className="mt-1 text-2xl font-black tracking-tight text-white sm:text-3xl">
                Presentation & Pitch Deck Library
              </h1>
              <p className="mt-1 text-sm text-slate-300 max-w-2xl leading-relaxed">
                Centralized repository for buyer proposals, trend pitch decks, and styling presentations in{' '}
                <strong className="text-teal-300 font-semibold">PDF</strong> and{' '}
                <strong className="text-teal-300 font-semibold">PowerPoint (.pptx / .ppt)</strong> formats. Upload,
                organize, and download presentation files anytime.
              </p>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            {onNavigateToGenerator && (
              <button
                onClick={onNavigateToGenerator}
                className="flex items-center gap-2 rounded-xl bg-white/10 hover:bg-white/15 px-4 py-2.5 text-xs font-bold text-white backdrop-blur-md border border-white/20 shadow-sm transition-all hover:border-teal-400/50"
              >
                <Sparkles className="h-4 w-4 text-teal-300" />
                <span>AI Presentation Generator</span>
              </button>
            )}

            <button
              onClick={() => setIsUploadModalOpen(true)}
              className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-teal-500 to-emerald-500 hover:from-teal-400 hover:to-emerald-400 px-5 py-2.5 text-xs font-bold text-white shadow-lg shadow-teal-500/25 transition-all transform hover:-translate-y-0.5 active:translate-y-0"
            >
              <Upload className="h-4 w-4" />
              <span>Upload Presentation (PDF / PPT)</span>
            </button>
          </div>
        </div>

        {/* METRICS ROW */}
        <div className="mt-6 grid grid-cols-2 gap-3 border-t border-white/10 pt-5 sm:grid-cols-4">
          <div className="rounded-xl bg-white/5 p-3.5 backdrop-blur-xs border border-white/10">
            <div className="flex items-center gap-2 text-xs text-slate-400">
              <FolderOpen className="h-3.5 w-3.5 text-teal-400" />
              <span>Total Presentations</span>
            </div>
            <div className="mt-1 text-2xl font-black text-white">{stats.totalCount}</div>
            <div className="text-[11px] text-teal-300 font-medium">Decks in Library</div>
          </div>

          <div className="rounded-xl bg-white/5 p-3.5 backdrop-blur-xs border border-white/10">
            <div className="flex items-center gap-2 text-xs text-slate-400">
              <Presentation className="h-3.5 w-3.5 text-amber-400" />
              <span>PowerPoint (.pptx)</span>
            </div>
            <div className="mt-1 text-2xl font-black text-amber-300">{stats.pptxCount}</div>
            <div className="text-[11px] text-slate-300">Editable Slide Decks</div>
          </div>

          <div className="rounded-xl bg-white/5 p-3.5 backdrop-blur-xs border border-white/10">
            <div className="flex items-center gap-2 text-xs text-slate-400">
              <FileText className="h-3.5 w-3.5 text-rose-400" />
              <span>PDF Documents</span>
            </div>
            <div className="mt-1 text-2xl font-black text-rose-300">{stats.pdfCount}</div>
            <div className="text-[11px] text-slate-300">Pitch & Spec Proposals</div>
          </div>

          <div className="rounded-xl bg-white/5 p-3.5 backdrop-blur-xs border border-white/10">
            <div className="flex items-center gap-2 text-xs text-slate-400">
              <HardDrive className="h-3.5 w-3.5 text-emerald-400" />
              <span>Local Storage</span>
            </div>
            <div className="mt-1 text-2xl font-black text-emerald-300">{stats.totalMb} MB</div>
            <div className="text-[11px] text-slate-300">IndexedDB Vault Active</div>
          </div>
        </div>
      </div>

      {/* --------------------------------------------------------- */}
      {/* 2. SEARCH, FILTERS, AND CONTROLS TOOLBAR */}
      {/* --------------------------------------------------------- */}
      <div className="flex flex-col gap-4 rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          {/* Search Input */}
          <div className="relative flex-1 max-w-lg">
            <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search presentations by title, buyer, season, category, or keyword..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-2.5 pl-10 pr-10 text-xs text-slate-800 placeholder-slate-400 transition-colors focus:border-teal-500 focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-teal-500/20"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          {/* Quick Format Filter Tabs */}
          <div className="flex items-center gap-1.5 rounded-xl bg-slate-100 p-1 self-start lg:self-auto">
            <button
              onClick={() => setTypeFilter('all')}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-all ${
                typeFilter === 'all'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              All Files ({presentations.length})
            </button>
            <button
              onClick={() => setTypeFilter('pptx')}
              className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-all ${
                typeFilter === 'pptx'
                  ? 'bg-[#0f284e] text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Presentation className="h-3.5 w-3.5 text-amber-400" />
              <span>PowerPoint ({stats.pptxCount})</span>
            </button>
            <button
              onClick={() => setTypeFilter('pdf')}
              className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-all ${
                typeFilter === 'pdf'
                  ? 'bg-rose-700 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <FileText className="h-3.5 w-3.5 text-rose-300" />
              <span>PDF ({stats.pdfCount})</span>
            </button>
          </div>
        </div>

        {/* Dropdowns row */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3 text-xs">
          <div className="flex flex-wrap items-center gap-2.5">
            {/* Buyer Dropdown */}
            <div className="flex items-center gap-1.5">
              <span className="text-slate-500 font-medium">Buyer:</span>
              <select
                value={buyerFilter}
                onChange={(e) => setBuyerFilter(e.target.value)}
                className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:border-teal-500 focus:outline-hidden"
              >
                <option value="all">All Buyers</option>
                <option value="Zara">Zara (Inditex)</option>
                <option value="M&S">M&S</option>
                <option value="Next">Next UK</option>
                <option value="Mango">Mango</option>
                <option value="Inditex">Inditex Group</option>
                <option value="H&M">H&M</option>
              </select>
            </div>

            {/* Season Dropdown */}
            <div className="flex items-center gap-1.5">
              <span className="text-slate-500 font-medium">Season:</span>
              <select
                value={seasonFilter}
                onChange={(e) => setSeasonFilter(e.target.value)}
                className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:border-teal-500 focus:outline-hidden"
              >
                <option value="all">All Seasons</option>
                {SEASON_OPTIONS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            {/* Sort Dropdown */}
            <div className="flex items-center gap-1.5">
              <span className="text-slate-500 font-medium">Sort:</span>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as any)}
                className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:border-teal-500 focus:outline-hidden"
              >
                <option value="newest">Newest Uploads First</option>
                <option value="oldest">Oldest First</option>
                <option value="name">Title (A-Z)</option>
                <option value="size">File Size (Largest)</option>
              </select>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={loadPresentations}
              className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100 transition-colors"
              title="Reload library presentations"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>Refresh</span>
            </button>

            <span className="text-slate-400 font-medium">
              Showing {filteredPresentations.length} of {presentations.length}
            </span>
          </div>
        </div>
      </div>

      {/* --------------------------------------------------------- */}
      {/* 3. TOAST NOTIFICATION */}
      {/* --------------------------------------------------------- */}
      {toastMessage && (
        <div className="flex items-center gap-2.5 rounded-xl border border-teal-200 bg-teal-50 px-4 py-3 text-xs font-semibold text-teal-900 shadow-sm animate-fade-in">
          <CheckCircle2 className="h-4 w-4 text-teal-600 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* --------------------------------------------------------- */}
      {/* 4. PRESENTATION CARDS GRID */}
      {/* --------------------------------------------------------- */}
      {filteredPresentations.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-200 bg-white p-12 text-center">
          <div className="rounded-full bg-slate-100 p-4 text-slate-400">
            <FolderOpen className="h-8 w-8" />
          </div>
          <h3 className="mt-3 text-sm font-bold text-slate-900">No presentations found</h3>
          <p className="mt-1 text-xs text-slate-500 max-w-sm">
            {searchQuery || buyerFilter !== 'all' || seasonFilter !== 'all'
              ? 'No presentations matched your active search or filters. Try adjusting your query.'
              : 'Your presentation library is currently empty. Upload your first PDF or PowerPoint deck above!'}
          </p>
          <div className="mt-4 flex items-center gap-2">
            {(searchQuery || buyerFilter !== 'all' || seasonFilter !== 'all') && (
              <button
                onClick={() => {
                  setSearchQuery('');
                  setBuyerFilter('all');
                  setSeasonFilter('all');
                  setTypeFilter('all');
                }}
                className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Clear Filters
              </button>
            )}
            <button
              onClick={() => setIsUploadModalOpen(true)}
              className="flex items-center gap-1.5 rounded-lg bg-teal-600 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-teal-700"
            >
              <Upload className="h-3.5 w-3.5" />
              <span>Upload New Deck</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filteredPresentations.map((item) => {
            const isPptx = item.fileType === 'pptx' || item.fileType === 'ppt';
            const isPdf = item.fileType === 'pdf';
            const isDownloading = downloadingId === item.id;

            return (
              <div
                key={item.id}
                className="group relative flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition-all hover:border-teal-400/80 hover:shadow-md"
              >
                <div>
                  {/* Format Badge & Action row */}
                  <div className="flex items-start justify-between gap-2">
                    {isPptx ? (
                      <span className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500/10 px-2.5 py-1 text-[11px] font-bold text-amber-800 border border-amber-300/60">
                        <Presentation className="h-3.5 w-3.5 text-amber-600" />
                        <span>PowerPoint (.pptx)</span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 rounded-lg bg-rose-500/10 px-2.5 py-1 text-[11px] font-bold text-rose-800 border border-rose-300/60">
                        <FileText className="h-3.5 w-3.5 text-rose-600" />
                        <span>Adobe PDF (.pdf)</span>
                      </span>
                    )}

                    <div className="flex items-center gap-1 opacity-80 group-hover:opacity-100 transition-opacity">
                      {item.isAiGenerated && (
                        <span className="rounded-md bg-teal-50 px-1.5 py-0.5 text-[10px] font-bold text-teal-700 border border-teal-200">
                          AI Deck
                        </span>
                      )}
                      <button
                        onClick={() => handleDelete(item)}
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 transition-colors"
                        title="Remove presentation from library"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Title & Filename */}
                  <h3 className="mt-3 text-sm font-bold text-slate-900 group-hover:text-[#0f284e] line-clamp-2 leading-snug">
                    {item.title}
                  </h3>
                  <p className="mt-1 text-[11px] font-mono text-slate-500 truncate" title={item.fileName}>
                    {item.fileName}
                  </p>

                  {/* Badges / Metadata */}
                  <div className="mt-3 flex flex-wrap items-center gap-1.5 text-[11px]">
                    <span className="rounded-md bg-slate-100 px-2 py-0.5 font-semibold text-slate-700 flex items-center gap-1">
                      <Building2 className="h-3 w-3 text-slate-400" />
                      {item.buyerName}
                    </span>
                    <span className="rounded-md bg-teal-50 px-2 py-0.5 font-bold text-teal-800 border border-teal-200">
                      {item.season}
                    </span>
                    <span className="rounded-md bg-slate-50 px-2 py-0.5 text-slate-600 border border-slate-200">
                      {item.category}
                    </span>
                  </div>

                  {/* Brief Notes */}
                  {item.notes && (
                    <p className="mt-2.5 text-xs text-slate-600 line-clamp-2 leading-relaxed">
                      {item.notes}
                    </p>
                  )}
                </div>

                {/* Footer Information & Download Bar */}
                <div className="mt-5 border-t border-slate-100 pt-3">
                  <div className="flex items-center justify-between text-[11px] text-slate-400 mb-3">
                    <span className="flex items-center gap-1">
                      <Layers className="h-3 w-3" />
                      {item.slideCount || 7} Slides
                    </span>
                    <span className="font-semibold text-slate-600">{item.fileSizeFormatted}</span>
                    <span className="flex items-center gap-1">
                      <Clock className="h-3 w-3" />
                      {new Date(item.uploadedAt).toLocaleDateString()}
                    </span>
                  </div>

                  {/* Action Buttons: Preview & Download */}
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      onClick={() => handleOpenPreview(item)}
                      className="flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 transition-colors"
                    >
                      <Eye className="h-3.5 w-3.5 text-slate-500" />
                      <span>Preview</span>
                    </button>

                    <button
                      onClick={() => handleDownload(item)}
                      disabled={isDownloading}
                      className={`flex items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold text-white shadow-xs transition-all ${
                        isPptx
                          ? 'bg-[#0f284e] hover:bg-[#1a3d75]'
                          : 'bg-rose-700 hover:bg-rose-800'
                      }`}
                    >
                      {isDownloading ? (
                        <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Download className="h-3.5 w-3.5" />
                      )}
                      <span>Download</span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* --------------------------------------------------------- */}
      {/* 5. UPLOAD PRESENTATION MODAL */}
      {/* --------------------------------------------------------- */}
      {isUploadModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-xs">
          <div className="relative w-full max-w-xl rounded-2xl bg-white p-6 shadow-2xl border border-slate-200 animate-scale-up max-h-[90vh] overflow-y-auto">
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div className="flex items-center gap-3">
                <div className="rounded-xl bg-teal-500/10 p-2 text-teal-700 border border-teal-200">
                  <Upload className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">Upload Presentation Deck</h3>
                  <p className="text-xs text-slate-500">
                    Supports Adobe PDF (.pdf) and Microsoft PowerPoint (.pptx, .ppt)
                  </p>
                </div>
              </div>
              <button
                onClick={() => {
                  setIsUploadModalOpen(false);
                  resetUploadForm();
                }}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Upload Form */}
            <form onSubmit={handleUploadSubmit} className="mt-4 space-y-4">
              {uploadError && (
                <div className="flex items-center gap-2 rounded-xl bg-rose-50 p-3 text-xs text-rose-700 border border-rose-200">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  <span>{uploadError}</span>
                </div>
              )}

              {/* Drag and Drop Dropzone */}
              <div
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
                className={`relative flex flex-col items-center justify-center rounded-2xl border-2 border-dashed p-6 text-center cursor-pointer transition-all ${
                  isDragOver
                    ? 'border-teal-500 bg-teal-50/50 scale-[1.01]'
                    : selectedFile
                    ? 'border-teal-400 bg-teal-50/20'
                    : 'border-slate-300 bg-slate-50/60 hover:border-teal-400 hover:bg-slate-50'
                }`}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".pdf,.pptx,.ppt,application/pdf,application/vnd.openxmlformats-officedocument.presentationml.presentation,application/vnd.ms-powerpoint"
                  onChange={handleFileSelect}
                  className="hidden"
                />

                {selectedFile ? (
                  <div className="flex flex-col items-center">
                    <div className="flex items-center gap-2 rounded-xl bg-teal-100/80 px-4 py-2 text-teal-800">
                      <FileCheck className="h-5 w-5 text-teal-600" />
                      <span className="text-xs font-bold">{selectedFile.name}</span>
                    </div>
                    <span className="mt-1 text-[11px] text-slate-500">
                      {(selectedFile.size / (1024 * 1024)).toFixed(2)} MB • Click to change file
                    </span>
                  </div>
                ) : (
                  <>
                    <div className="rounded-full bg-teal-50 p-3 text-teal-600">
                      <Upload className="h-6 w-6" />
                    </div>
                    <p className="mt-2 text-xs font-bold text-slate-800">
                      Drag and drop your presentation file here
                    </p>
                    <p className="mt-0.5 text-[11px] text-slate-500">
                      Or <span className="text-teal-600 underline font-semibold">browse files</span> from your computer
                    </p>
                    <div className="mt-3 flex items-center gap-2 text-[10px] text-slate-400">
                      <span className="rounded bg-slate-200/60 px-1.5 py-0.5 font-mono">.pdf</span>
                      <span className="rounded bg-slate-200/60 px-1.5 py-0.5 font-mono">.pptx</span>
                      <span className="rounded bg-slate-200/60 px-1.5 py-0.5 font-mono">.ppt</span>
                      <span>• Max 100MB</span>
                    </div>
                  </>
                )}
              </div>

              {/* Metadata Form Fields */}
              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700">Presentation Title</label>
                  <input
                    type="text"
                    value={uploadTitle}
                    onChange={(e) => setUploadTitle(e.target.value)}
                    placeholder="e.g. Zara SS27 Elevated Knitwear Proposal Deck"
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 focus:border-teal-500 focus:outline-hidden"
                    required
                  />
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-bold text-slate-700">Target Buyer</label>
                    <select
                      value={uploadBuyer}
                      onChange={(e) => setUploadBuyer(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 focus:border-teal-500 focus:outline-hidden"
                    >
                      {BUYER_OPTIONS.map((b) => (
                        <option key={b} value={b}>
                          {b}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700">Target Season</label>
                    <select
                      value={uploadSeason}
                      onChange={(e) => setUploadSeason(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 focus:border-teal-500 focus:outline-hidden"
                    >
                      {SEASON_OPTIONS.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-bold text-slate-700">Product Category</label>
                    <select
                      value={uploadCategory}
                      onChange={(e) => setUploadCategory(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 focus:border-teal-500 focus:outline-hidden"
                    >
                      {CATEGORY_OPTIONS.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700">Approx. Slide Count</label>
                    <input
                      type="number"
                      min={1}
                      max={100}
                      value={uploadSlideCount}
                      onChange={(e) => setUploadSlideCount(parseInt(e.target.value) || 1)}
                      className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 focus:border-teal-500 focus:outline-hidden"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700">Notes / Brief (Optional)</label>
                  <textarea
                    rows={2}
                    value={uploadNotes}
                    onChange={(e) => setUploadNotes(e.target.value)}
                    placeholder="Key selling points, styling focus, fabric weights, or merchandiser remarks..."
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 focus:border-teal-500 focus:outline-hidden"
                  />
                </div>
              </div>

              {/* Submit Buttons */}
              <div className="flex items-center justify-end gap-2 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={() => {
                    setIsUploadModalOpen(false);
                    resetUploadForm();
                  }}
                  className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isUploading || !selectedFile}
                  className="flex items-center gap-1.5 rounded-xl bg-teal-600 px-5 py-2 text-xs font-bold text-white hover:bg-teal-700 disabled:opacity-50 transition-all"
                >
                  {isUploading ? (
                    <>
                      <RefreshCw className="h-4 w-4 animate-spin" />
                      <span>Saving to Library...</span>
                    </>
                  ) : (
                    <>
                      <Upload className="h-4 w-4" />
                      <span>Save Presentation</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* --------------------------------------------------------- */}
      {/* 6. PRESENTATION PREVIEW MODAL */}
      {/* --------------------------------------------------------- */}
      {previewItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-xs">
          <div className="relative flex flex-col w-full max-w-4xl max-h-[92vh] rounded-2xl bg-white shadow-2xl border border-slate-200 overflow-hidden animate-scale-up">
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50/80 px-6 py-4">
              <div className="flex items-center gap-3">
                <div
                  className={`rounded-xl p-2.5 ${
                    previewItem.fileType === 'pdf'
                      ? 'bg-rose-100 text-rose-700'
                      : 'bg-[#0f284e]/10 text-[#0f284e]'
                  }`}
                >
                  {previewItem.fileType === 'pdf' ? (
                    <FileText className="h-5 w-5" />
                  ) : (
                    <Presentation className="h-5 w-5" />
                  )}
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900 leading-tight">
                    {previewItem.title}
                  </h3>
                  <div className="flex items-center gap-2 text-xs text-slate-500 mt-0.5">
                    <span className="font-mono">{previewItem.fileName}</span>
                    <span>•</span>
                    <span>{previewItem.fileSizeFormatted}</span>
                    <span>•</span>
                    <span>{previewItem.slideCount} Slides</span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => handleDownload(previewItem)}
                  className={`flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold text-white shadow-sm transition-all ${
                    previewItem.fileType === 'pptx' || previewItem.fileType === 'ppt'
                      ? 'bg-[#0f284e] hover:bg-[#1a3d75]'
                      : 'bg-rose-700 hover:bg-rose-800'
                  }`}
                >
                  <Download className="h-4 w-4" />
                  <span>Download File</span>
                </button>

                <button
                  onClick={handleClosePreview}
                  className="rounded-lg p-2 text-slate-400 hover:bg-slate-200/60 hover:text-slate-600"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            {/* Modal Body */}
            <div className="flex-1 overflow-y-auto p-6 space-y-5 bg-slate-50/50">
              {/* Metadata Highlights Card */}
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 rounded-xl border border-slate-200 bg-white p-4">
                <div>
                  <div className="text-[11px] text-slate-500 font-medium">Buyer / Client</div>
                  <div className="text-xs font-bold text-slate-900 mt-0.5">{previewItem.buyerName}</div>
                </div>
                <div>
                  <div className="text-[11px] text-slate-500 font-medium">Season / Drop</div>
                  <div className="text-xs font-bold text-teal-700 mt-0.5">{previewItem.season}</div>
                </div>
                <div>
                  <div className="text-[11px] text-slate-500 font-medium">Product Category</div>
                  <div className="text-xs font-bold text-slate-900 mt-0.5">{previewItem.category}</div>
                </div>
                <div>
                  <div className="text-[11px] text-slate-500 font-medium">Date Uploaded</div>
                  <div className="text-xs font-bold text-slate-900 mt-0.5">
                    {new Date(previewItem.uploadedAt).toLocaleDateString()}
                  </div>
                </div>
              </div>

              {/* PDF Previewer or PPT Overview */}
              {previewItem.fileType === 'pdf' && previewBlobUrl ? (
                <div className="rounded-xl border border-slate-200 bg-white p-2 shadow-inner h-[500px]">
                  <object
                    data={previewBlobUrl}
                    type="application/pdf"
                    className="w-full h-full rounded-lg"
                  >
                    <div className="flex flex-col items-center justify-center h-full text-slate-500 p-6 text-center">
                      <FileText className="h-10 w-10 text-rose-500 mb-2" />
                      <p className="text-xs font-medium">Inline PDF preview is ready.</p>
                      <button
                        onClick={() => handleDownload(previewItem)}
                        className="mt-3 flex items-center gap-1.5 rounded-lg bg-rose-700 px-3.5 py-1.5 text-xs font-bold text-white"
                      >
                        <Download className="h-3.5 w-3.5" />
                        <span>Download PDF to View</span>
                      </button>
                    </div>
                  </object>
                </div>
              ) : (
                <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
                  <div className="flex items-center gap-3">
                    <img
                      src="/assets/aistudio/Arina_Global_Sourcing_Emblem_8679e497.png"
                      alt="Arina Emblem"
                      className="h-10 w-10 object-contain rounded-lg border border-slate-200 bg-white p-0.5"
                    />
                    <div>
                      <h4 className="text-sm font-bold text-slate-900">
                        Arina Global Sourcing Co. • {previewItem.title}
                      </h4>
                      <p className="text-xs text-slate-500">
                        {previewItem.fileType.toUpperCase()} Slide Deck Presentation
                      </p>
                    </div>
                  </div>

                  <div className="mt-4 rounded-xl bg-slate-50 p-4 border border-slate-100 text-xs text-slate-700 space-y-2">
                    <div className="font-semibold text-slate-900">Deck Specifications:</div>
                    <p className="leading-relaxed">{previewItem.notes}</p>
                    <div className="flex flex-wrap gap-1.5 pt-2">
                      {previewItem.tags?.map((tag) => (
                        <span
                          key={tag}
                          className="rounded-md bg-white px-2 py-0.5 text-[11px] font-medium text-slate-600 border border-slate-200"
                        >
                          #{tag}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="mt-6 flex flex-col sm:flex-row items-center justify-between gap-3 rounded-xl bg-teal-50/70 p-4 border border-teal-200">
                    <div className="text-xs text-teal-900">
                      <strong>Ready for Buyer Review:</strong> Download this deck and present directly in
                      Microsoft PowerPoint, Keynote, or Google Slides.
                    </div>
                    <button
                      onClick={() => handleDownload(previewItem)}
                      className="shrink-0 flex items-center gap-2 rounded-xl bg-[#0f284e] px-4 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-[#1a3d75] transition-all"
                    >
                      <Download className="h-4 w-4" />
                      <span>Download {previewItem.fileName}</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
