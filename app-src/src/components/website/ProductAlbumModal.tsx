import React, { useEffect, useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Image as ImageIcon,
  Lock,
  Sparkles,
  X,
} from 'lucide-react';
import { ProductCategorySpec } from '../../data/websiteCatalogData';
import {
  normalizeAlbumSlots,
  ProductAlbumSlot,
  productAlbumService,
} from '../../services/productAlbumService';

interface ProductAlbumModalProps {
  category: ProductCategorySpec | null;
  onClose: () => void;
  onRequestQuote: (categoryTitle: string, prefillNote?: string) => void;
}

export const ProductAlbumModal: React.FC<ProductAlbumModalProps> = ({
  category,
  onClose,
  onRequestQuote,
}) => {
  const [slots, setSlots] = useState<ProductAlbumSlot[]>(() =>
    category ? productAlbumService.getCachedCategorySlots(category) : []
  );
  const [activeIndex, setActiveIndex] = useState<number>(0);
  const [syncing, setSyncing] = useState<boolean>(false);

  useEffect(() => {
    if (!category) return;
    let active = true;
    const cached = productAlbumService.getCachedCategorySlots(category);
    setSlots(cached);
    const firstPopulated = cached.findIndex((s) => Boolean(s.imageUrl));
    setActiveIndex(firstPopulated >= 0 ? firstPopulated : 0);
    setSyncing(true);

    productAlbumService
      .fetchAllAlbumsFromServer()
      .then((albums) => {
        if (!active) return;
        const serverSlots = normalizeAlbumSlots(category, albums[category.id]);
        setSlots(serverSlots);
        const firstServerImg = serverSlots.findIndex((s) => Boolean(s.imageUrl));
        setActiveIndex((prev) =>
          serverSlots[prev]?.imageUrl ? prev : firstServerImg >= 0 ? firstServerImg : 0
        );
      })
      .finally(() => {
        if (active) setSyncing(false);
      });

    return () => {
      active = false;
    };
  }, [category]);

  useEffect(() => {
    if (!category || slots.length === 0) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight') {
        setActiveIndex((prev) => (prev + 1) % slots.length);
      }
      if (e.key === 'ArrowLeft') {
        setActiveIndex((prev) => (prev - 1 + slots.length) % slots.length);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [category, onClose, slots.length]);

  const populatedCount = useMemo(
    () => slots.filter((s) => Boolean(s.imageUrl)).length,
    [slots]
  );

  if (!category) return null;

  const activeSlot = slots[activeIndex] || slots[0];

  const handlePrev = () => {
    if (slots.length === 0) return;
    setActiveIndex((prev) => (prev - 1 + slots.length) % slots.length);
  };

  const handleNext = () => {
    if (slots.length === 0) return;
    setActiveIndex((prev) => (prev + 1) % slots.length);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-3 backdrop-blur-sm md:p-6"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`${category.title} Product Album`}
    >
      <div
        className="relative flex h-[90vh] max-h-[820px] w-full max-w-6xl flex-col overflow-hidden rounded-3xl border border-[#223e31] bg-[#0e2017] text-[#F5EFE6] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Bar (Strictly Read-Only for Public Visitors) */}
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-white/10 bg-[#13291F] px-5 py-3.5">
          <div className="flex flex-wrap items-center gap-3">
            <span className="rounded-full border border-[#D4AF37]/40 bg-[#D4AF37]/10 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.2em] text-[#D4AF37]">
              {category.index} / Product Album
            </span>
            <div>
              <h3 className="font-serif text-lg text-[#F5EFE6] md:text-xl">
                {category.title} — Presentation Gallery (01–20)
              </h3>
              <p className="text-xs text-[#A8B7A2]">
                {populatedCount} of 20 presentation slots published · Showing Picture{' '}
                {activeSlot?.slotNumber || '01'}
                {syncing ? ' · Syncing latest album…' : ''}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span
              className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/30 bg-emerald-500/10 px-3 py-1.5 text-[11px] font-medium text-emerald-200"
              title="Only Arina Global Sourcing Admin users can modify album pictures"
            >
              <Lock className="h-3.5 w-3.5" />
              Managed by Arina Admin
            </span>
            <button
              type="button"
              onClick={() => {
                const slotNote = activeSlot
                  ? `Interested in ${category.title} — Album Picture ${activeSlot.slotNumber} (${activeSlot.title}).`
                  : undefined;
                onClose();
                onRequestQuote(category.title, slotNote);
              }}
              className="inline-flex items-center gap-2 rounded-full bg-[#D4AF37] px-4 py-2 text-xs font-bold uppercase tracking-wider text-[#13291F] transition hover:bg-[#E7C95B]"
            >
              <Sparkles className="h-3.5 w-3.5" />
              Request Quote
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close product album"
              className="flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-white/5 text-[#F5EFE6] transition hover:bg-white/15"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Main Content: Compact Left Preview + 3-Column 20-Picture Shelf */}
        <div className="grid min-h-0 flex-1 grid-cols-1 overflow-y-auto lg:grid-cols-12 lg:overflow-hidden">
          {/* Left: Short / Compact Presentation Image Stage */}
          <div className="relative flex flex-col justify-start gap-3 bg-[#08130e] p-4 lg:col-span-5 lg:overflow-y-auto lg:p-5">
            <div className="relative flex h-[240px] w-full shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-white/10 bg-[#102119] sm:h-[270px] lg:h-[300px]">
              {activeSlot?.imageUrl ? (
                <img
                  src={activeSlot.imageUrl}
                  alt={activeSlot.title}
                  className="h-full w-full object-contain p-2"
                />
              ) : (
                <div className="flex flex-col items-center justify-center px-5 py-6 text-center">
                  <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl border border-dashed border-[#D4AF37]/40 bg-[#163024] text-[#D4AF37]">
                    <ImageIcon className="h-6 w-6" />
                  </div>
                  <p className="font-serif text-lg text-[#F5EFE6]">
                    Picture {activeSlot?.slotNumber} / 20 — Pending Presentation
                  </p>
                  <p className="mt-1 max-w-xs text-[11px] leading-relaxed text-[#A8B7A2]">
                    This slot is managed from the Arina Merchandising Admin Panel. Select any
                    published thumbnail on the right to inspect styles.
                  </p>
                </div>
              )}

              {/* Prev / Next Navigation Arrows */}
              <button
                type="button"
                onClick={handlePrev}
                aria-label="Previous picture"
                className="absolute left-2.5 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-white/15 bg-black/60 text-white backdrop-blur transition hover:bg-black/85"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={handleNext}
                aria-label="Next picture"
                className="absolute right-2.5 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-white/15 bg-black/60 text-white backdrop-blur transition hover:bg-black/85"
              >
                <ChevronRight className="h-4 w-4" />
              </button>

              {/* Bottom-left Badge */}
              <div className="pointer-events-none absolute bottom-2.5 left-2.5 right-2.5 flex items-center gap-2 rounded-full border border-white/15 bg-black/70 px-3 py-1 text-[11px] font-semibold text-white backdrop-blur">
                <span className="shrink-0 text-[#D4AF37]">
                  Picture {activeSlot?.slotNumber} / 20
                </span>
                <span className="text-white/40">·</span>
                <span className="truncate">{activeSlot?.title}</span>
              </div>
            </div>

            {/* Compact Info Card */}
            <div className="rounded-2xl border border-white/10 bg-[#11241b] px-4 py-3 text-xs">
              <p className="font-semibold text-[#F5EFE6]">
                {activeSlot?.slotNumber}. {activeSlot?.title}
              </p>
              <p className="mt-1 text-[11px] text-[#A8B7A2]">
                {category.departmentScope} · Sample {category.sampleLeadTime} · Bulk{' '}
                {category.bulkLeadTime}
              </p>
              <div className="mt-2.5 flex items-center justify-between border-t border-white/10 pt-2 text-[11px] text-[#A8B7A2]">
                <span>Admin-verified presentation catalog</span>
                <span className="font-semibold text-[#D4AF37]">Slot {activeSlot?.slotNumber}/20</span>
              </div>
            </div>
          </div>

          {/* Right: 3-Column Grid for Pictures 01-20 */}
          <div className="flex min-h-0 flex-col border-t border-white/10 bg-[#13291F] p-4 lg:col-span-7 lg:border-l lg:border-t-0 lg:p-5">
            <div className="mb-3 flex shrink-0 items-center justify-between">
              <div>
                <h4 className="text-xs font-bold uppercase tracking-[0.2em] text-[#D4AF37]">
                  Pictures 01 – 20
                </h4>
                <p className="text-[11px] text-[#A8B7A2]">
                  Select any slot to view full style presentation
                </p>
              </div>
              <span className="rounded-full border border-white/15 bg-white/5 px-2.5 py-0.5 text-[11px] font-semibold text-[#F5EFE6]">
                {populatedCount}/20
              </span>
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto pr-1">
              <div className="grid grid-cols-2 gap-2.5 pb-1 sm:grid-cols-3">
                {slots.map((slot, idx) => {
                  const isSelected = idx === activeIndex;
                  return (
                    <button
                      key={slot.slotNumber}
                      type="button"
                      onClick={() => setActiveIndex(idx)}
                      className={`group relative overflow-hidden rounded-xl border text-left transition ${
                        isSelected
                          ? 'border-[#D4AF37] bg-[#1b3a2c] ring-2 ring-[#D4AF37]/40'
                          : 'border-white/10 bg-[#0d1f17] hover:border-white/30'
                      }`}
                    >
                      <div className="relative aspect-[4/3] w-full shrink-0 overflow-hidden bg-[#09150f]">
                        {slot.imageUrl ? (
                          <img
                            src={slot.imageUrl}
                            alt={slot.title}
                            className="h-full w-full object-contain p-1 transition duration-300 group-hover:scale-105"
                          />
                        ) : (
                          <div className="flex h-full w-full flex-col items-center justify-center gap-1 text-[#6e816b]">
                            <ImageIcon className="h-4 w-4 opacity-70" />
                            <span className="text-[10px]">Slot {slot.slotNumber}</span>
                          </div>
                        )}
                        <span
                          className={`absolute left-1.5 top-1.5 rounded-md px-1.5 py-0.5 text-[10px] font-bold ${
                            isSelected
                              ? 'bg-[#D4AF37] text-[#13291F]'
                              : 'bg-black/75 text-[#F5EFE6]'
                          }`}
                        >
                          {slot.slotNumber}
                        </span>
                      </div>
                      <div className="px-2 py-1.5">
                        <p className="truncate text-[10px] font-medium text-[#F5EFE6]">
                          {slot.imageUrl ? slot.title : `Picture ${slot.slotNumber} (Empty)`}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
