import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  FolderUp,
  Image as ImageIcon,
  Images,
  Lock,
  RotateCcw,
  Save,
  ShieldCheck,
  Trash2,
  Upload,
  AlertCircle,
} from 'lucide-react';
import { PRODUCT_CATEGORIES, ProductCategorySpec } from '../../data/websiteCatalogData';
import {
  buildDefaultAlbumSlots,
  HOMEPAGE_PRESENTATION_CATEGORY,
  normalizeAlbumSlots,
  ProductAlbumSlot,
  productAlbumService,
} from '../../services/productAlbumService';

const ADMIN_ALBUM_CATEGORIES = [HOMEPAGE_PRESENTATION_CATEGORY, ...PRODUCT_CATEGORIES];

interface AdminProductAlbumManagerProps {
  adminEmail: string;
  homepageOnly?: boolean;
}

function formatTitleFromFilename(fileName: string, fallback: string): string {
  const base = fileName.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim();
  return base || fallback;
}

async function readImageFileOptimized(file: File): Promise<string> {
  const rawDataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : '');
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.readAsDataURL(file);
  });

  if (!rawDataUrl || file.size <= 750 * 1024) {
    return rawDataUrl;
  }

  return new Promise<string>((resolve) => {
    const img = new Image();
    img.onload = () => {
      const maxDim = 1600;
      const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
      const w = Math.max(1, Math.round(img.width * scale));
      const h = Math.max(1, Math.round(img.height * scale));
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(rawDataUrl);
        return;
      }
      ctx.drawImage(img, 0, 0, w, h);
      resolve(canvas.toDataURL('image/jpeg', 0.88));
    };
    img.onerror = () => resolve(rawDataUrl);
    img.src = rawDataUrl;
  });
}

export const AdminProductAlbumManager: React.FC<AdminProductAlbumManagerProps> = ({
  adminEmail,
  homepageOnly = false,
}) => {
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>(
    ADMIN_ALBUM_CATEGORIES[0].id
  );
  const [albumsByCategory, setAlbumsByCategory] = useState<
    Record<string, ProductAlbumSlot[]>
  >(() => {
    const initial: Record<string, ProductAlbumSlot[]> = {};
    for (const cat of ADMIN_ALBUM_CATEGORIES) {
      initial[cat.id] = productAlbumService.getCachedCategorySlots(cat);
    }
    return initial;
  });
  const [dirtyCategories, setDirtyCategories] = useState<Record<string, boolean>>({});
  const [isLoadingServer, setIsLoadingServer] = useState<boolean>(true);
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [isImporting, setIsImporting] = useState(false);
  const [serverReady, setServerReady] = useState(false);
  const presentationInput = useRef<HTMLInputElement | null>(null);
  const [statusBanner, setStatusBanner] = useState<{
    type: 'success' | 'error' | 'info';
    text: string;
  } | null>(null);

  const singleFileInputRef = useRef<HTMLInputElement | null>(null);
  const bulkFileInputRef = useRef<HTMLInputElement | null>(null);
  const [pendingSlotNumber, setPendingSlotNumber] = useState<string | null>(null);

  const selectedCategory: ProductCategorySpec = useMemo(
    () =>
      ADMIN_ALBUM_CATEGORIES.find((c) => c.id === selectedCategoryId) || ADMIN_ALBUM_CATEGORIES[0],
    [selectedCategoryId]
  );

  const activeSlots = useMemo(
    () => albumsByCategory[selectedCategory.id] || buildDefaultAlbumSlots(selectedCategory),
    [albumsByCategory, selectedCategory]
  );

  useEffect(() => {
    let active = true;
    setIsLoadingServer(true);
    const loadAlbums = homepageOnly ? fetch('/api/product-albums', { cache: 'no-store' }).then(async res => {
      if (!res.ok) throw new Error('Unable to load published slides. Reload before editing.');
      const data = await res.json();
      if (!data.albums || typeof data.albums !== 'object') throw new Error('Invalid album response.');
      return data.albums as Record<string, ProductAlbumSlot[]>;
    }) : productAlbumService.fetchAllAlbumsFromServer();
    loadAlbums
      .then((serverMap) => {
        if (!active) return;
        setServerReady(true);
        setAlbumsByCategory(() => {
          const next: Record<string, ProductAlbumSlot[]> = {};
          for (const cat of ADMIN_ALBUM_CATEGORIES) {
            next[cat.id] = normalizeAlbumSlots(cat, serverMap[cat.id]);
          }
          return next;
        });
      })
      .catch(() => { if (active) setStatusBanner({ type: 'error', text: 'Unable to load published slides. Reload before editing.' }); })
      .finally(() => {
        if (active) setIsLoadingServer(false);
      });

    return () => {
      active = false;
    };
  }, [homepageOnly]);

  const updateCategorySlots = (
    categoryId: string,
    updater: (prev: ProductAlbumSlot[]) => ProductAlbumSlot[]
  ) => {
    const catSpec = ADMIN_ALBUM_CATEGORIES.find((c) => c.id === categoryId) || selectedCategory;
    setAlbumsByCategory((prev) => {
      const current = prev[categoryId] || buildDefaultAlbumSlots(catSpec);
      return {
        ...prev,
        [categoryId]: updater(current),
      };
    });
    setDirtyCategories((prev) => ({ ...prev, [categoryId]: true }));
    setStatusBanner(null);
  };

  const handleOpenSingleUpload = (slotNumber: string) => {
    setPendingSlotNumber(slotNumber);
    singleFileInputRef.current?.click();
  };

  const handleSingleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    const targetSlot = pendingSlotNumber;
    e.target.value = '';
    setPendingSlotNumber(null);

    if (!file || !targetSlot) return;

    try {
      const dataUrl = await readImageFileOptimized(file);
      updateCategorySlots(selectedCategory.id, (prev) =>
        prev.map((slot) =>
          slot.slotNumber === targetSlot
            ? {
                ...slot,
                imageUrl: dataUrl,
                title: formatTitleFromFilename(file.name, slot.title),
                isCustomUpload: true,
              }
            : slot
        )
      );
      setStatusBanner({
        type: 'info',
        text: `Loaded image into Picture ${targetSlot}. Click "Save & Publish Album to Website" to push live.`,
      });
    } catch {
      setStatusBanner({
        type: 'error',
        text: `Could not read image file for slot ${targetSlot}.`,
      });
    }
  };

  const handleBulkUploadChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    if (files.length === 0) return;

    const current = [...activeSlots];
    const targetIndices = current
      .map((slot, idx) => (!slot.imageUrl ? idx : -1))
      .filter((idx) => idx >= 0);

    if (targetIndices.length === 0) {
      setStatusBanner({
        type: 'error',
        text: `All 20 presentation slots in ${selectedCategory.title} are already filled. Clear or replace an individual slot first.`,
      });
      return;
    }

    const filesToAssign = files.slice(0, targetIndices.length);
    const encoded = await Promise.all(
      filesToAssign.map(async (f) => ({
        name: f.name,
        url: await readImageFileOptimized(f),
      }))
    );

    const updated = current.map((s) => ({ ...s }));
    encoded.forEach((item, i) => {
      const slotIdx = targetIndices[i];
      updated[slotIdx] = {
        ...updated[slotIdx],
        imageUrl: item.url,
        title: formatTitleFromFilename(item.name, updated[slotIdx].title),
        isCustomUpload: true,
      };
    });

    updateCategorySlots(selectedCategory.id, () => updated);

    const skipped = files.length - filesToAssign.length;
    setStatusBanner({
      type: 'info',
      text:
        skipped > 0
          ? `Added ${filesToAssign.length} pictures into empty slots (01–20). ${skipped} extra file(s) exceeded the 20-picture limit. Click "Save & Publish" to go live.`
          : `Added ${filesToAssign.length} picture(s) into empty slots. Click "Save & Publish Album to Website" to push live.`,
    });
  };

  const handleTitleChange = (slotNumber: string, title: string) => {
    updateCategorySlots(selectedCategory.id, (prev) =>
      prev.map((slot) => (slot.slotNumber === slotNumber ? { ...slot, title } : slot))
    );
  };

  const handleClearSlot = (slotNumber: string) => {
    updateCategorySlots(selectedCategory.id, (prev) =>
      prev.map((slot) =>
        slot.slotNumber === slotNumber
          ? {
              slotNumber,
              title: `${selectedCategory.title} — Picture ${slotNumber}`,
              imageUrl: null,
              isCustomUpload: false,
            }
          : slot
      )
    );
  };

  const handleResetSlot01 = () => {
    const defaultSlot01 = buildDefaultAlbumSlots(selectedCategory)[0];
    updateCategorySlots(selectedCategory.id, (prev) =>
      prev.map((slot) => (slot.slotNumber === '01' ? defaultSlot01 : slot))
    );
  };

  const handleSaveCategory = async () => {
    if (isImporting || isLoadingServer || !serverReady || isSaving) return;
    if (homepageOnly && !window.confirm('Publish these selected slides on the public company website? Only use materials approved for public viewing.')) return;
    setIsSaving(true);
    setStatusBanner(null);
    const result = await productAlbumService.saveCategoryAlbumAsAdmin(
      selectedCategory,
      activeSlots,
      adminEmail
    );
    setIsSaving(false);

    if (result.ok) {
      setAlbumsByCategory((prev) => ({
        ...prev,
        [selectedCategory.id]: result.slots,
      }));
      setDirtyCategories((prev) => ({ ...prev, [selectedCategory.id]: false }));
      setStatusBanner({
        type: 'success',
        text: result.message,
      });
    } else {
      setStatusBanner({
        type: 'error',
        text: result.message,
      });
    }
  };

  const handlePresentationImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    if (!files.length || isImporting || isSaving || isLoadingServer || !serverReady) return;
    const emptySlots = activeSlots.filter(slot => !slot.imageUrl);
    if (!emptySlots.length) { setStatusBanner({ type: 'error', text: 'All 20 slots are occupied. Clear slides before importing.' }); return; }
    setIsImporting(true);
    setStatusBanner({ type: 'info', text: 'Converting your presentations locally. No files have been published.' });
    try {
      const { importWebsitePresentation } = await import('../../services/websitePresentationImport');
      const imported: { title: string; imageUrl: string }[] = [];
      for (const file of files) {
        imported.push(...await importWebsitePresentation(file, emptySlots.length - imported.length));
      }
      const additions = new Map(emptySlots.slice(0, imported.length).map((slot,i) => [slot.slotNumber, imported[i]]));
      updateCategorySlots(HOMEPAGE_PRESENTATION_CATEGORY.id, prev => prev.map(slot => {
        const item = additions.get(slot.slotNumber);
        return item ? { ...slot, ...item, isCustomUpload: true } : slot;
      }));
      setStatusBanner({ type: 'info', text: 'Imported ' + imported.length + ' slides. Review the previews, adjust the sequence, then Save & Publish. Nothing is public until you publish.' });
    } catch (err) {
      setStatusBanner({ type: 'error', text: (err instanceof Error ? err.message : 'Presentation import failed.') + ' No slides were added.' });
    } finally { setIsImporting(false); }
  };
  const isHomepage = selectedCategory.id === HOMEPAGE_PRESENTATION_CATEGORY.id;
  const existingImages = PRODUCT_CATEGORIES.flatMap(cat =>
    (albumsByCategory[cat.id] || []).filter(slot => slot.imageUrl).map(slot => ({
      key: cat.id + ':' + slot.slotNumber, title: cat.title + ' — ' + slot.title, slot
    }))
  );
  const moveSlot = (number: string, delta: number) => {
    updateCategorySlots(selectedCategory.id, prev => {
      const i = prev.findIndex(slot => slot.slotNumber === number);
      const j = i + delta;
      if (i < 0 || j < 0 || j >= prev.length) return prev;
      const next = [...prev];
      next[i] = { ...prev[j], slotNumber: prev[i].slotNumber };
      next[j] = { ...prev[i], slotNumber: prev[j].slotNumber };
      return next;
    });
  };
  const publishedCount = activeSlots.filter((s) => Boolean(s.imageUrl)).length;
  const isDirty = Boolean(dirtyCategories[selectedCategory.id]);

  return (
    <fieldset disabled={isImporting || isSaving || isLoadingServer || !serverReady} className="mx-auto max-w-7xl min-w-0 space-y-6 border-0 p-0 pb-12">
      {/* Hidden File Inputs */}
      {homepageOnly && <input ref={presentationInput} type="file" multiple accept=".pdf,.pptx" onChange={handlePresentationImport} className="hidden" />}
      <input
        ref={singleFileInputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/jpg"
        onChange={handleSingleFileChange}
        className="hidden"
      />
      <input
        ref={bulkFileInputRef}
        type="file"
        multiple
        accept="image/png,image/jpeg,image/webp,image/jpg"
        onChange={handleBulkUploadChange}
        className="hidden"
      />

      {/* Admin Control Header Banner */}
      <div className="rounded-2xl border border-emerald-200 bg-gradient-to-r from-[#13291F] via-[#183528] to-[#1F4433] p-6 text-white shadow-lg">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#D4AF37]/40 bg-[#D4AF37]/15 px-3 py-1 text-[11px] font-bold uppercase tracking-widest text-[#D4AF37]">
              <ShieldCheck className="h-3.5 w-3.5" />
              Admin-Only Website Catalog Control
            </div>
            <h1 className="text-2xl font-bold tracking-tight">
              {homepageOnly ? "Website Presentation Manager" : "Product Album Manager (01–20 Pictures per Category)"}
            </h1>
            <p className="max-w-2xl text-xs leading-relaxed text-emerald-100/80">
              Upload, reorder/replace, caption, or remove up to 20 style presentation pictures per
              website product category. Public website visitors only see a locked read-only album
              and cannot make edits.
            </p>
          </div>

          <div className="flex flex-col items-end gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs font-medium text-emerald-100">
              <Lock className="h-3.5 w-3.5 text-[#D4AF37]" />
              Admin: {adminEmail}
            </span>
            <span className="text-[11px] text-emerald-200/80">
              {isLoadingServer ? 'Syncing with server...' : 'Synced with public website store'}
            </span>
          </div>
        </div>
      </div>

      {/* Category Switcher Tabs */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {(homepageOnly ? [HOMEPAGE_PRESENTATION_CATEGORY] : ADMIN_ALBUM_CATEGORIES).map((cat) => {
          const catSlots = albumsByCategory[cat.id] || buildDefaultAlbumSlots(cat);
          const count = catSlots.filter((s) => Boolean(s.imageUrl)).length;
          const active = cat.id === selectedCategory.id;
          const catDirty = Boolean(dirtyCategories[cat.id]);

          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => {
                setSelectedCategoryId(cat.id);
                setStatusBanner(null);
              }}
              className={`flex flex-col justify-between rounded-xl border p-3.5 text-left transition ${
                active
                  ? 'border-[#13291F] bg-[#13291F] text-white shadow-md'
                  : 'border-slate-200 bg-white text-slate-800 hover:border-emerald-300 hover:bg-emerald-50/40'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span
                  className={`text-[10px] font-bold uppercase tracking-widest ${
                    active ? 'text-[#D4AF37]' : 'text-slate-400'
                  }`}
                >
                  {cat.index}
                </span>
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                    active
                      ? 'bg-white/15 text-white'
                      : 'bg-emerald-100 text-emerald-800'
                  }`}
                >
                  {count}/20
                </span>
              </div>
              <p className="mt-2 truncate text-sm font-semibold">{cat.title}</p>
              {catDirty && (
                <p className="mt-1 text-[10px] font-medium text-amber-400">
                  Unsaved changes
                </p>
              )}
            </button>
          );
        })}
      </div>

      {/* Active Category Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
            <Images className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900">
              {selectedCategory.title} — Album Slots 01–20
            </h2>
            <p className="text-xs text-slate-500">
              {publishedCount} of 20 slides loaded · {homepageOnly ? "PDF, flattened PPTX, JPG, PNG, WebP" : "JPG, PNG, WebP"}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {homepageOnly && <button type="button" disabled={!publishedCount} onClick={() => {
            if (window.confirm('Clear all homepage slides from this draft? Click Save & Publish to remove them from the website.')) {
              updateCategorySlots(HOMEPAGE_PRESENTATION_CATEGORY.id, () => buildDefaultAlbumSlots(HOMEPAGE_PRESENTATION_CATEGORY));
            }
          }} className="rounded-lg border border-red-200 px-3 py-2 text-xs font-bold text-red-700 disabled:opacity-40">Clear All Slides</button>}
          {homepageOnly && <button type="button" disabled={isImporting || isSaving || !serverReady} onClick={() => presentationInput.current?.click()} className="inline-flex items-center gap-2 rounded-lg bg-[#163b30] px-4 py-2 text-xs font-bold text-white disabled:opacity-50"><FolderUp className="h-4 w-4" />{isImporting ? "Converting slides..." : "Upload PDF / PPTX"}</button>}
          <button
            type="button"
            onClick={() => bulkFileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
          >
            <FolderUp className="h-4 w-4 text-emerald-700" />
            Bulk Upload to Empty Slots
          </button>

          <button
            type="button"
            onClick={handleResetSlot01}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset Picture 01
          </button>

          <button
            type="button"
            disabled={isSaving || isLoadingServer}
            onClick={handleSaveCategory}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-bold uppercase tracking-wider text-white shadow-sm transition ${
              isDirty
                ? 'bg-emerald-700 hover:bg-emerald-800'
                : 'bg-[#13291F] hover:bg-[#1e3d2f]'
            } disabled:opacity-60`}
          >
            <Save className="h-4 w-4 text-[#D4AF37]" />
            {isSaving ? 'Publishing...' : 'Save & Publish Album to Website'}
          </button>
        </div>
      </div>

      {/* Inline Status Banner */}
      {statusBanner && (
        <div
          className={`flex items-center gap-2.5 rounded-xl border px-4 py-3 text-xs font-medium ${
            statusBanner.type === 'success'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
              : statusBanner.type === 'error'
                ? 'border-red-200 bg-red-50 text-red-800'
                : 'border-amber-200 bg-amber-50 text-amber-900'
          }`}
        >
          {statusBanner.type === 'success' ? (
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
          ) : (
            <AlertCircle className="h-4 w-4 shrink-0" />
          )}
          <span>{statusBanner.text}</span>
        </div>
      )}

      {isHomepage && <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900">
        <strong>Homepage slideshow:</strong> Upload approved JPG, PNG or WebP presentation slides, or select a picture from an existing product album. Use the order controls, then Save &amp; Publish. The public homepage displays nonempty slots in order, one every five seconds. Remove any slot to unpublish it on the next save. Never publish confidential buyer materials.
        <p className="mt-1 text-xs">{homepageOnly ? "PDF pages are converted automatically. PPTX works for flattened full-slide picture decks; export editable or complex decks as PDF for accurate rendering. Maximum 25 MB per source file and 20 homepage slides total. The original files remain on your device; only the selected image previews are published." : "For PDF or PPTX import, open Website Presentations in the GarmentFlow AI sidebar."}</p>
      </div>}
      {/* 20-Slot Grid (01 through 20) */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
        {activeSlots.map((slot) => (
          <div
            key={slot.slotNumber}
            className="flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm transition hover:border-emerald-300"
          >
            <div className="relative aspect-[4/3] w-full shrink-0 overflow-hidden bg-slate-100">
              {slot.imageUrl ? (
                <img
                  src={slot.imageUrl}
                  alt={slot.title}
                  className="h-full w-full object-contain p-1"
                />
              ) : (
                <button
                  type="button"
                  onClick={() => handleOpenSingleUpload(slot.slotNumber)}
                  className="flex h-full w-full flex-col items-center justify-center gap-1.5 text-slate-400 transition hover:bg-emerald-50/60 hover:text-emerald-700"
                >
                  <ImageIcon className="h-7 w-7 opacity-70" />
                  <span className="text-xs font-semibold">Upload Picture {slot.slotNumber}</span>
                  <span className="text-[10px] text-slate-400">JPG / PNG / WebP</span>
                </button>
              )}

              <span className="absolute left-2.5 top-2.5 rounded-md bg-[#13291F]/90 px-2 py-0.5 text-[11px] font-bold text-[#D4AF37]">
                #{slot.slotNumber} / 20
              </span>

              {slot.isCustomUpload && (
                <span className="absolute right-2.5 top-2.5 rounded-md bg-emerald-600/90 px-2 py-0.5 text-[10px] font-semibold text-white">
                  Custom
                </span>
              )}
            </div>

            <div className="flex flex-1 flex-col justify-between gap-2.5 p-3">
              <div>
                <label
                  htmlFor={`slot-title-${slot.slotNumber}`}
                  className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-slate-400"
                >
                  Picture {slot.slotNumber} Title
                </label>
                <input
                  id={`slot-title-${slot.slotNumber}`}
                  type="text"
                  value={slot.title}
                  onChange={(e) => handleTitleChange(slot.slotNumber, e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs text-slate-800 focus:border-emerald-600 focus:outline-none"
                  placeholder={`Picture ${slot.slotNumber} caption`}
                />
              </div>

              {isHomepage && <div className="space-y-2">
                <label className="block text-[10px] font-bold uppercase text-slate-500">
                  Select existing product image
                  <select value="" disabled={isLoadingServer} className="mt-1 w-full rounded border border-slate-200 p-1.5 text-xs normal-case" onChange={e => {
                    const chosen = existingImages.find(item => item.key === e.target.value);
                    if (chosen) updateCategorySlots(selectedCategory.id, prev => prev.map(item => item.slotNumber === slot.slotNumber
                      ? { ...chosen.slot, slotNumber: item.slotNumber } : item));
                  }}>
                    <option value="">Choose from product albums…</option>
                    {existingImages.map(item => <option key={item.key} value={item.key}>{item.title}</option>)}
                  </select>
                </label>
                <div className="flex gap-2">
                  <button type="button" disabled={slot.slotNumber === '01'} onClick={() => moveSlot(slot.slotNumber,-1)} className="flex-1 rounded border border-slate-200 p-1 text-xs disabled:opacity-40" aria-label={'Move slide ' + slot.slotNumber + ' earlier'}>Move earlier</button>
                  <button type="button" disabled={slot.slotNumber === '20'} onClick={() => moveSlot(slot.slotNumber,1)} className="flex-1 rounded border border-slate-200 p-1 text-xs disabled:opacity-40" aria-label={'Move slide ' + slot.slotNumber + ' later'}>Move later</button>
                </div>
              </div>}
              <div className="flex items-center justify-between gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => handleOpenSingleUpload(slot.slotNumber)}
                  className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-emerald-50 px-2.5 py-1.5 text-[11px] font-semibold text-emerald-800 transition hover:bg-emerald-100"
                >
                  <Upload className="h-3.5 w-3.5" />
                  {slot.imageUrl ? 'Replace' : 'Upload'}
                </button>

                {slot.imageUrl && (
                  <button
                    type="button"
                    onClick={() => handleClearSlot(slot.slotNumber)}
                    aria-label={`Clear Picture ${slot.slotNumber}`}
                    className="inline-flex items-center justify-center rounded-lg border border-red-200 bg-red-50 px-2.5 py-1.5 text-[11px] font-semibold text-red-700 transition hover:bg-red-100"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>
    </fieldset>
  );
};
