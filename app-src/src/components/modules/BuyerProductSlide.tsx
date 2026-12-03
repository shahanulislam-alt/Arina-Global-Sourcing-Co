import React from 'react';
import { BuyerProductSlideData } from '../../data/productSlidesData';

interface BuyerProductSlideProps {
  slide: BuyerProductSlideData;
  slideNumber: number;
  totalSlides: number;
  isPrintView?: boolean;
}

export const BuyerProductSlide: React.FC<BuyerProductSlideProps> = ({
  slide,
  slideNumber,
  totalSlides,
  isPrintView = false,
}) => {
  return (
    <div
      id={`slide-page-${slideNumber}`}
      className={`presentation-slide bg-white text-slate-900 flex flex-col justify-between overflow-hidden select-none ${
        isPrintView
          ? 'w-[1122px] h-[631px] p-8 mb-6 border border-slate-200 shadow-none'
          : 'w-full aspect-[16/9] p-4 sm:p-6 md:p-8 lg:p-10 rounded-2xl shadow-xl border border-slate-200/80'
      }`}
      style={{
        boxSizing: 'border-box',
        backgroundColor: '#ffffff',
        color: '#0f172a',
      }}
    >
      {/* 1. TOP HEADER (Exact Picture 2 layout with company logo emblem) */}
      <div className="flex items-center justify-between border-b border-slate-200/90 pb-3 mb-4 shrink-0">
        <div className="flex items-center gap-2.5">
          <img
            src="/assets/aistudio/Arina_Global_Sourcing_Emblem_8679e497.png"
            alt="Arina Global Sourcing Co. Emblem"
            className="h-7 w-7 sm:h-8 sm:w-8 object-contain rounded-md shrink-0 shadow-2xs"
          />
          <span className="font-bold text-xs sm:text-sm tracking-widest text-[#0f284e] uppercase">
            ARINA GLOBAL SOURCING CO.
          </span>
          <span className="hidden sm:inline-block text-[10px] text-slate-400 font-mono tracking-normal">
            • {slide.season} {slide.department.toUpperCase()}
          </span>
        </div>
        <div className="font-bold text-xs sm:text-sm tracking-wider text-[#0f284e] uppercase">
          {slide.styleCode} · {slide.productName.toUpperCase()}
        </div>
      </div>

      {/* 2. MAIN 3-COLUMN BODY (Exact Picture 2 layout) */}
      <div className="flex-1 grid grid-cols-12 gap-3 sm:gap-4 md:gap-6 items-center min-h-0">
        {/* Left Column: Large Fashion Model Photograph (4 cols ~ 33%) */}
        <div className="col-span-4 h-full flex flex-col justify-center">
          <div className="relative w-full h-full max-h-[460px] rounded-lg overflow-hidden bg-slate-50 border border-slate-200/80 shadow-xs">
            <img
              src={slide.modelPhotoUrl}
              alt={`${slide.productName} on Fashion Model`}
              className="w-full h-full object-cover object-top"
              loading="eager"
              crossOrigin="anonymous"
              onError={(e) => {
                // Fallback to high quality fashion portrait if cross-origin fails
                (e.currentTarget as HTMLImageElement).src =
                  'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=800&q=80';
              }}
            />
            <span className="absolute bottom-2 left-2 rounded bg-black/70 px-2 py-1 text-[9px] font-bold uppercase tracking-wide text-white">{slide.visualSource === 'user-uploaded' ? 'User-uploaded model reference' : slide.visualSource === 'generated' ? 'AI-generated model visual' : 'Illustrative model reference'}</span>
          </div>
        </div>

        {/* Center Column: Standalone Product Photo + Specs + Colour Options (5 cols ~ 42%) */}
        <div className="col-span-5 h-full flex flex-col justify-between py-1">
          {/* Top Row inside Center Column: Standalone Product (left) & Specs (right) */}
          <div className="grid grid-cols-12 gap-3 items-center">
            {/* Standalone Product Photograph */}
            <div className="col-span-5 flex items-center justify-center">
              <div className="relative w-full aspect-square max-h-[220px] rounded-lg bg-slate-50/50 border border-slate-100 flex items-center justify-center p-1.5 shadow-2xs overflow-hidden">
                <img
                  src={slide.productPhotoUrl}
                  alt={`${slide.productName} Flat Lay Product`}
                  className="max-h-full max-w-full object-contain"
                  loading="eager"
                  crossOrigin="anonymous"
                  onError={(e) => {
                    (e.currentTarget as HTMLImageElement).src =
                      'https://images.unsplash.com/photo-1586363104862-3a5e2ab60d99?auto=format&fit=crop&w=800&q=80';
                  }}
                />
                <span className="absolute bottom-1 left-1 right-1 rounded bg-black/70 px-1.5 py-1 text-center text-[8px] font-bold uppercase text-white">{slide.visualSource === 'user-uploaded' ? 'User-uploaded product reference' : slide.visualSource === 'generated' ? 'AI-generated product visual' : 'Illustrative product reference · not an approved sample'}</span>
              </div>
            </div>

            {/* Specs & Style Title */}
            <div className="col-span-7 flex flex-col justify-center space-y-2">
              {/* Style Badge (Soft Peach/Pink pill) */}
              <div>
                <span className="inline-block px-3 py-0.5 rounded-md text-[11px] sm:text-xs font-semibold bg-[#fde2e2] text-[#842029] tracking-wide shadow-2xs">
                  {slide.badgeLabel || slide.styleCode}
                </span>
              </div>

              {/* Product Title */}
              <h2 className="text-base sm:text-lg md:text-xl font-serif font-bold text-[#0f284e] tracking-tight leading-snug">
                {slide.productName}
              </h2>

              {/* Specs Table */}
              <div className="space-y-1 sm:space-y-1.5 text-[10px] sm:text-[11px] md:text-xs text-slate-700 leading-tight">
                <div className="grid grid-cols-12 gap-1 items-start">
                  <span className="col-span-4 font-bold text-[#0f284e]">Fabrication</span>
                  <span className="col-span-1 text-slate-400">:</span>
                  <span className="col-span-7 text-slate-800 font-medium">{slide.fabrication}</span>
                </div>

                <div className="grid grid-cols-12 gap-1 items-start">
                  <span className="col-span-4 font-bold text-[#0f284e]">Fit</span>
                  <span className="col-span-1 text-slate-400">:</span>
                  <span className="col-span-7 text-slate-800 font-medium">{slide.fit}</span>
                </div>

                <div className="grid grid-cols-12 gap-1 items-start">
                  <span className="col-span-4 font-bold text-[#0f284e]">Details</span>
                  <span className="col-span-1 text-slate-400">:</span>
                  <span className="col-span-7 text-slate-800 font-medium">{slide.details}</span>
                </div>

                <div className="grid grid-cols-12 gap-1 items-start">
                  <span className="col-span-4 font-bold text-[#0f284e]">Size</span>
                  <span className="col-span-1 text-slate-400">:</span>
                  <span className="col-span-7 text-slate-800 font-medium">{slide.sizeRange}</span>
                </div>

                {slide.estimatedFobPriceUSD && (
                  <div className="grid grid-cols-12 gap-1 items-start">
                    <span className="col-span-4 font-bold text-teal-800">Est. FOB</span>
                    <span className="col-span-1 text-slate-400">:</span>
                    <span className="col-span-7 font-bold text-teal-700 font-mono">{slide.estimatedFobPriceUSD}</span>
                  </div>
                )}

                {slide.targetRetailBenchmark && (
                  <div className="grid grid-cols-12 gap-1 items-start">
                    <span className="col-span-4 font-bold text-slate-500">Retail RRP</span>
                    <span className="col-span-1 text-slate-400">:</span>
                    <span className="col-span-7 text-slate-700 font-medium">{slide.targetRetailBenchmark}</span>
                  </div>
                )}
              </div>

              {/* Key Selling Points / USPs for End-Customers */}
              {slide.keySellingPoints && slide.keySellingPoints.length > 0 && (
                <div className="pt-1.5 border-t border-slate-100">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-0.5 flex items-center gap-1">
                    <span className="text-teal-600">★</span> Key USPs for End-Customers:
                  </div>
                  <ul className="space-y-0.5 text-[9px] sm:text-[10px] text-slate-600 leading-snug">
                    {slide.keySellingPoints.slice(0, 3).map((usp, i) => (
                      <li key={i} className="flex items-start gap-1">
                        <span className="text-teal-600 font-bold">•</span>
                        <span className="line-clamp-1">{usp}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>

          {/* Bottom Area of Center Column: Colour Options */}
          <div className="mt-3 pt-3 border-t border-slate-100">
            <div className="text-[11px] sm:text-xs font-bold text-[#0f284e] mb-1.5">
              Colour Options
            </div>

            {/* If Style 01 is actually the Eyelet Peplum Top, render verified photo swatches */}
            {slide.productName.toLowerCase().includes('peplum') && slide.id.includes('style-01') ? (
              <div className="flex items-center gap-2">
                <img
                  src="/assets/presentation/style1/color_options.jpg"
                  alt="Colour Options Swatches"
                  className="h-14 sm:h-16 w-auto object-contain rounded-md border border-slate-200/80 shadow-2xs"
                  loading="eager"
                  crossOrigin="anonymous"
                  onError={(e) => {
                    // Fallback to swatch cards
                    (e.currentTarget as HTMLElement).style.display = 'none';
                  }}
                />
                <div className="flex flex-col gap-0.5 text-[9px] sm:text-[10px] text-slate-500 font-medium">
                  {slide.colorOptions.map((c) => (
                    <span key={c.name} className="flex items-center gap-1.5">
                      <span
                        className="inline-block w-2.5 h-2.5 rounded-full border border-slate-300"
                        style={{ backgroundColor: c.hex }}
                      />
                      {c.name}
                    </span>
                  ))}
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-4 gap-2">
                {slide.colorOptions.map((color, idx) => (
                  <div
                    key={idx}
                    className="flex flex-col items-center p-1.5 rounded-lg border border-slate-200/80 bg-slate-50/50 shadow-2xs text-center"
                  >
                    <div
                      className="w-6 h-6 sm:w-7 sm:h-7 rounded-full shadow-2xs border border-white ring-1 ring-slate-200 mb-1"
                      style={{ backgroundColor: color.hex }}
                    />
                    <span className="text-[9px] sm:text-[10px] font-medium text-slate-700 truncate w-full">
                      {color.name}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Two Photographic Macro Close-Ups (3 cols ~ 25%) */}
        <div className="col-span-3 h-full flex flex-col justify-between gap-3">
          {/* Top Macro: Fabric Texture */}
          <div className="flex-1 relative rounded-lg overflow-hidden bg-slate-50 border border-slate-200/80 shadow-xs flex flex-col">
            <img
              src={slide.detailFabricPhotoUrl}
              alt={`${slide.productName} Fabric Macro`}
              className="w-full h-full object-cover"
              loading="eager"
              crossOrigin="anonymous"
              onError={(e) => {
                (e.currentTarget as HTMLImageElement).src =
                  'https://images.unsplash.com/photo-1528459801416-a9e53bbf4e17?auto=format&fit=crop&w=600&q=80';
              }}
            />
            <div className="absolute bottom-1 right-1.5 bg-black/55 backdrop-blur-xs text-white text-[8px] sm:text-[9px] px-1.5 py-0.5 rounded font-mono">
              Fabric Detail
            </div>
          </div>

          {/* Bottom Macro: Stitching / Hem / Trim */}
          <div className="flex-1 relative rounded-lg overflow-hidden bg-slate-50 border border-slate-200/80 shadow-xs flex flex-col">
            <img
              src={slide.detailHemPhotoUrl}
              alt={`${slide.productName} Hem Trim Macro`}
              className="w-full h-full object-cover"
              loading="eager"
              crossOrigin="anonymous"
              onError={(e) => {
                (e.currentTarget as HTMLImageElement).src =
                  'https://images.unsplash.com/photo-1607344645866-009c320c5ab8?auto=format&fit=crop&w=600&q=80';
              }}
            />
            <div className="absolute bottom-1 right-1.5 bg-black/55 backdrop-blur-xs text-white text-[8px] sm:text-[9px] px-1.5 py-0.5 rounded font-mono">
              Trim & Stitching
            </div>
          </div>
        </div>
      </div>

      {/* 3. BOTTOM FOOTER (Exact Picture 2 layout with factory units accreditation) */}
      <div className="flex items-center justify-between pt-2 border-t border-slate-100 shrink-0 text-slate-400 text-[10px] sm:text-xs">
        <div className="flex items-center gap-2">
          <img
            src="/assets/aistudio/Arina_Global_Sourcing_Emblem_8679e497.png"
            alt="Arina Global Sourcing Co."
            className="h-5 w-5 object-contain rounded-sm shadow-2xs"
          />
          <span className="font-sans">
            Arina Global Sourcing Co. • Ashulia & Gazipur Units • DEPZ Dhaka
          </span>
        </div>
        <span className="font-mono font-semibold text-slate-500">
          {slideNumber} / {totalSlides}
        </span>
      </div>
    </div>
  );
};
