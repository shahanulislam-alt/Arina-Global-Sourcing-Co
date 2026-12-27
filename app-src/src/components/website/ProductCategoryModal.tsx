import React, { useEffect, useState } from 'react';
import {
  X,
  ArrowRight,
  Clock,
  ShieldCheck,
  Sparkles,
  Images,
} from 'lucide-react';
import { CategoryAlbumGallery } from './CategoryAlbumGallery';
import { ProductCategorySpec } from '../../data/websiteCatalogData';
import { INITIAL_PRODUCT_SLIDES, BuyerProductSlideData } from '../../data/productSlidesData';

interface ProductCategoryModalProps {
  category: ProductCategorySpec | null;
  onClose: () => void;
  onRequestQuote: (categoryTitle: string, prefillNote?: string) => void;
}

export const ProductCategoryModal: React.FC<ProductCategoryModalProps> = ({
  category,
  onClose,
  onRequestQuote,
}) => {
  const [selectedSlide, setSelectedSlide] = useState<BuyerProductSlideData | null>(null);

  useEffect(() => {
    if (!category) return;
    setSelectedSlide(null);
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [category, onClose]);

  if (!category) return null;

  const relatedSlides = INITIAL_PRODUCT_SLIDES.filter((s) =>
    category.relatedSlideIds.includes(s.id)
  );
  const activeLookbook = selectedSlide || relatedSlides[0] || null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0d1f18]/75 p-3 sm:p-6 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="category-modal-title"
      onClick={onClose}
    >
      <div
        className="relative flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-3xl border border-[#dce3db] bg-[#f6f7f1] text-[#17231f] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Modal Bar */}
        <div className="flex items-center justify-between border-b border-[#dce3db] bg-white/80 px-5 py-4 sm:px-7">
          <div>
            <span className="block text-[10px] font-extrabold uppercase tracking-[0.2em] text-[#668046]">
              {category.index} · {category.eyebrow}
            </span>
            <h2
              id="category-modal-title"
              className="mt-0.5 font-serif text-2xl font-normal tracking-tight text-[#163b30] sm:text-3xl"
            >
              {category.title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close product category details"
            className="flex h-10 w-10 items-center justify-center rounded-full border border-[#cdd7cc] bg-white text-[#163b30] transition-colors hover:bg-[#163b30] hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="overflow-y-auto p-5 sm:p-7 space-y-7">
          {/* Hero Grid: Photo + Key Commercial Specs */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <div className="relative overflow-hidden rounded-2xl border border-[#dce3db] bg-[#e5ebe0] aspect-[4/3]">
                <img
                  src={category.photoSrc}
                  alt={category.photoAlt}
                  className="h-full w-full object-cover"
                />
                <span className="absolute bottom-3 left-3 rounded-full bg-[#0e2018]/80 px-3 py-1 text-[10px] font-semibold uppercase tracking-wider text-white">
                  {category.photoLabel}
                </span>
              </div>

              {/* Swatch Palette */}
              <div className="mt-4 rounded-2xl border border-[#dce3db] bg-white p-4">
                <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#65736c]">
                  Seasonal Colour Direction
                </p>
                <div className="mt-2.5 flex flex-wrap gap-3">
                  {category.swatches.map((swatch) => (
                    <div key={swatch.name} className="flex items-center gap-2">
                      <span
                        className="h-5 w-5 rounded-full border border-black/15 shadow-2xs"
                        style={{ backgroundColor: swatch.hex }}
                      />
                      <span className="text-xs font-medium text-[#17231f]">{swatch.name}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="lg:col-span-7 flex flex-col justify-between gap-4">
              <div>
                <p className="text-sm leading-relaxed text-[#52615a]">{category.summary}</p>
                <p className="mt-1 text-xs font-semibold text-[#163b30]">
                  Departments: {category.departmentScope}
                </p>

                <button
                  type="button"
                  onClick={() => document.getElementById('category-product-album')?.scrollIntoView({ block: 'start' })}
                  className="mt-3 inline-flex items-center gap-2 rounded-full bg-[#163b30] px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-[#224d3e]"
                >
                  <Images className="h-4 w-4" aria-hidden="true" />
                  View all product presentations
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>

                {/* Lead Time Metric */}
                <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="rounded-xl border border-[#dce3db] bg-white p-3">
                    <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-[#65736c]">
                      <Clock className="h-3.5 w-3.5 text-[#163b30]" />
                      <span>Sample Lead Time</span>
                    </div>
                    <p className="mt-1.5 text-xs font-bold text-[#163b30]">
                      {category.sampleLeadTime}
                    </p>
                  </div>
                  <div className="rounded-xl border border-[#dce3db] bg-white p-3">
                    <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-[#65736c]">
                      <Clock className="h-3.5 w-3.5 text-[#163b30]" />
                      <span>Bulk Lead Time</span>
                    </div>
                    <p className="mt-1.5 text-xs font-bold text-[#163b30]">
                      {category.bulkLeadTime}
                    </p>
                  </div>
                </div>

                {/* Fabrications & Construction */}
                <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="rounded-2xl border border-[#dce3db] bg-white p-4">
                    <h3 className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-[#163b30]">
                      Core Fabrications
                    </h3>
                    <ul className="mt-2.5 space-y-1.5 text-xs text-[#52615a]">
                      {category.typicalFabrications.map((fab) => (
                        <li key={fab} className="flex items-start gap-2">
                          <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#668046]" />
                          <span>{fab}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div className="rounded-2xl border border-[#dce3db] bg-white p-4">
                    <h3 className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-[#163b30]">
                      Construction &amp; Finishes
                    </h3>
                    <ul className="mt-2.5 space-y-1.5 text-xs text-[#52615a]">
                      {category.keyConstructions.map((item) => (
                        <li key={item} className="flex items-start gap-2">
                          <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#163b30]" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>

              {/* Compliance Pills */}
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#163b30]">
                  <ShieldCheck className="h-3.5 w-3.5 text-[#668046]" />
                  Standards:
                </span>
                {category.certifications.map((cert) => (
                  <span
                    key={cert}
                    className="rounded-full border border-[#c6d1c4] bg-[#e9eee5] px-2.5 py-0.5 text-[11px] font-semibold text-[#163b30]"
                  >
                    {cert}
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* All available album presentations, directly within the category detail page */}
          <CategoryAlbumGallery
            key={category.id}
            category={category}
            onRequestQuote={onRequestQuote}
          />

          {/* Curated Lookbook Styles */}
          {relatedSlides.length > 0 && (
            <div className="rounded-2xl border border-[#dce3db] bg-white p-5">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <span className="inline-flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-[0.18em] text-[#668046]">
                    <Sparkles className="h-3.5 w-3.5" />
                    Curated SS28 Lookbook Reference Styles
                  </span>
                  <h3 className="mt-1 font-serif text-xl text-[#163b30]">
                    Inspect sample silhouettes in this category
                  </h3>
                </div>
                <div className="flex flex-wrap gap-2">
                  {relatedSlides.map((slide) => {
                    const isSelected = activeLookbook?.id === slide.id;
                    return (
                      <button
                        key={slide.id}
                        type="button"
                        onClick={() => setSelectedSlide(slide)}
                        className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition-colors ${
                          isSelected
                            ? 'bg-[#163b30] text-white'
                            : 'border border-[#cdd7cc] bg-[#f6f7f1] text-[#163b30] hover:bg-[#e8ede3]'
                        }`}
                      >
                        {slide.styleNumber} · {slide.productName}
                      </button>
                    );
                  })}
                </div>
              </div>

              {activeLookbook && (
                <div className="mt-5 grid grid-cols-1 gap-5 border-t border-[#ebf0ea] pt-5 md:grid-cols-12">
                  <div className="md:col-span-5 grid grid-cols-2 gap-3">
                    <div className="overflow-hidden rounded-xl border border-[#dce3db] bg-[#f6f7f1] aspect-[3/4]">
                      <img
                        src={activeLookbook.modelPhotoUrl}
                        alt={`${activeLookbook.productName} editorial model view`}
                        className="h-full w-full object-cover"
                      />
                    </div>
                    <div className="overflow-hidden rounded-xl border border-[#dce3db] bg-[#f6f7f1] aspect-[3/4]">
                      <img
                        src={activeLookbook.productPhotoUrl}
                        alt={`${activeLookbook.productName} standalone product view`}
                        className="h-full w-full object-cover"
                      />
                    </div>
                  </div>
                  <div className="md:col-span-7 flex flex-col justify-between space-y-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-full bg-[#e8ede3] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#163b30]">
                          {activeLookbook.styleNumber}
                        </span>
                        <span className="rounded-full bg-[#f6f7f1] border border-[#dce3db] px-2.5 py-0.5 text-[10px] font-semibold text-[#52615a]">
                          {activeLookbook.department} · {activeLookbook.season}
                        </span>
                      </div>
                      <h4 className="mt-2 font-serif text-2xl text-[#163b30]">
                        {activeLookbook.productName}
                      </h4>
                      <dl className="mt-3 grid grid-cols-1 gap-2 text-xs sm:grid-cols-2">
                        <div className="rounded-lg bg-[#f6f7f1] p-2.5">
                          <dt className="font-bold text-[#65736c]">Fabrication</dt>
                          <dd className="mt-0.5 font-semibold text-[#17231f]">
                            {activeLookbook.fabrication}
                          </dd>
                        </div>
                        <div className="rounded-lg bg-[#f6f7f1] p-2.5">
                          <dt className="font-bold text-[#65736c]">Fit &amp; Size Run</dt>
                          <dd className="mt-0.5 font-semibold text-[#17231f]">
                            {activeLookbook.fit} ({activeLookbook.sizeRange})
                          </dd>
                        </div>
                        <div className="rounded-lg bg-[#f6f7f1] p-2.5 sm:col-span-2">
                          <dt className="font-bold text-[#65736c]">Key Details</dt>
                          <dd className="mt-0.5 text-[#17231f]">{activeLookbook.details}</dd>
                        </div>
                      </dl>
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                      <div className="flex items-center gap-2">
                        {activeLookbook.colorOptions.map((color) => (
                          <span
                            key={color.name}
                            title={color.name}
                            className="h-5 w-5 rounded-full border border-black/15"
                            style={{ backgroundColor: color.hex }}
                          />
                        ))}
                        <span className="text-[11px] text-[#65736c]">
                          {activeLookbook.colorOptions.length} colourways
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          onRequestQuote(
                            category.title,
                            `Interested in ${activeLookbook.styleNumber} (${activeLookbook.productName}) — ${activeLookbook.fabrication}.`
                          )
                        }
                        className="inline-flex items-center gap-1.5 rounded-full bg-[#163b30] px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-[#224d3e]"
                      >
                        <span>Request Sample / Quote for {activeLookbook.styleNumber}</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer Action Bar */}
        <div className="flex flex-col gap-3 border-t border-[#dce3db] bg-white px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-7">
          <p className="text-xs text-[#65736c]">
            Ready to develop a style in <strong className="text-[#163b30]">{category.title}</strong>?
            Send your brief for costing &amp; mill options.
          </p>
          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="rounded-full border border-[#aebbb1] px-4 py-2 text-xs font-bold text-[#163b30] hover:bg-[#f6f7f1]"
            >
              Close
            </button>
            <button
              type="button"
              onClick={() => onRequestQuote(category.title)}
              className="inline-flex items-center gap-2 rounded-full bg-[#163b30] px-5 py-2 text-xs font-bold text-white transition-colors hover:bg-[#224d3e]"
            >
              <span>Start Sourcing Brief for {category.title}</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
