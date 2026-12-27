import React, { useEffect, useState } from 'react';
import { ArrowRight, Images, Maximize2, Minimize2 } from 'lucide-react';
import { ProductCategorySpec } from '../../data/websiteCatalogData';
import {
  normalizeAlbumSlots,
  ProductAlbumSlot,
  productAlbumService,
} from '../../services/productAlbumService';

interface GalleryProps {
  category: ProductCategorySpec;
  onRequestQuote: (categoryTitle: string, prefillNote?: string) => void;
}

interface GalleryViewProps extends GalleryProps {
  slots: ProductAlbumSlot[];
  syncing?: boolean;
}

// Render saved presentations, not the administrator's empty upload slots.
export const CategoryAlbumGalleryView: React.FC<GalleryViewProps> = ({
  category,
  slots,
  syncing = false,
  onRequestQuote,
}) => {
  const [expandedSlot, setExpandedSlot] = useState<string | null>(null);
  const visibleSlots = slots.filter(
    (slot) => typeof slot.imageUrl === 'string' && slot.imageUrl.trim().length > 0
  );

  return (
    <section
      id="category-product-album"
      aria-labelledby="category-product-album-title"
      className="scroll-mt-3 rounded-2xl border border-[#dce3db] bg-white p-4 sm:p-5"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 id="category-product-album-title" className="flex items-center gap-2 font-serif text-2xl text-[#163b30]">
            <Images className="h-5 w-5 shrink-0 text-[#668046]" aria-hidden="true" />
            Product album
          </h3>
          <p className="mt-1 text-xs leading-relaxed text-[#52615a]">
            Browse the available product presentations. Select an image to view it at a larger size.
          </p>
        </div>
        <p role="status" className="rounded-full bg-[#e9eee5] px-3 py-1 text-xs font-semibold text-[#163b30]">
          {visibleSlots.length} {visibleSlots.length === 1 ? 'presentation' : 'presentations'}
          {syncing ? ' · Checking for updates…' : ''}
        </p>
      </div>

      {visibleSlots.length > 0 ? (
        <div className="mt-5 grid grid-cols-1 items-start gap-4 md:grid-cols-2">
          {visibleSlots.map((slot) => {
            const expanded = expandedSlot === slot.slotNumber;
            return (
              <article
                key={slot.slotNumber}
                className={`min-w-0 overflow-hidden rounded-xl border border-[#dce3db] bg-[#f6f7f1] ${expanded ? 'md:col-span-2' : ''}`}
              >
                <button
                  type="button"
                  aria-expanded={expanded}
                  aria-label={`${expanded ? 'Reduce' : 'Enlarge'} ${slot.title}`}
                  onClick={() => setExpandedSlot(expanded ? null : slot.slotNumber)}
                  className="group relative flex w-full items-center justify-center bg-[#eef1e9] text-left focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#163b30]"
                >
                  <img
                    src={slot.imageUrl!}
                    alt={slot.title}
                    loading="lazy"
                    decoding="async"
                    className={`block w-full object-contain ${expanded ? 'max-h-[72vh]' : 'aspect-[4/3]'}`}
                  />
                  <span className="absolute bottom-2 right-2 inline-flex items-center gap-1 rounded-full bg-[#163b30] px-2.5 py-1.5 text-[11px] font-semibold text-white">
                    {expanded ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
                    {expanded ? 'Reduce' : 'Enlarge'}
                  </span>
                </button>
                <div className="space-y-3 p-3 sm:p-4">
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-wider text-[#668046]">
                      Picture {slot.slotNumber} · {category.title}
                    </p>
                    <h4 className="mt-1 text-sm font-semibold leading-snug text-[#163b30]">
                      {slot.title}
                    </h4>
                  </div>
                  <button
                    type="button"
                    onClick={() => onRequestQuote(category.title, `Interested in ${category.title} — Album Picture ${slot.slotNumber} (${slot.title}).`)}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#aebbb1] bg-white px-3 py-2 text-xs font-bold text-[#163b30] transition-colors hover:bg-[#163b30] hover:text-white"
                  >
                    Request Sample / Price
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <p className="mt-4 rounded-xl border border-[#dce3db] bg-[#f6f7f1] p-4 text-sm text-[#52615a]">
          {syncing ? 'Loading product presentations…' : 'No product presentations are currently available for this category. Contact us for product information.'}
        </p>
      )}
    </section>
  );
};

export const CategoryAlbumGallery: React.FC<GalleryProps> = ({ category, onRequestQuote }) => {
  const [slots, setSlots] = useState(() => productAlbumService.getCachedCategorySlots(category));
  const [syncing, setSyncing] = useState(true);

  useEffect(() => {
    let active = true;
    setSlots(productAlbumService.getCachedCategorySlots(category));
    setSyncing(true);
    productAlbumService.fetchAllAlbumsFromServer()
      .then((albums) => {
        if (active) setSlots(normalizeAlbumSlots(category, albums[category.id]));
      })
      .catch(() => {
        // Keep the available cached/default pictures if the catalogue is temporarily offline.
      })
      .finally(() => {
        if (active) setSyncing(false);
      });
    return () => { active = false; };
  }, [category]);

  return (
    <CategoryAlbumGalleryView
      key={category.id}
      category={category}
      slots={slots}
      syncing={syncing}
      onRequestQuote={onRequestQuote}
    />
  );
};
