import React from 'react';
import { Palette, Sparkles, Check, Layers } from 'lucide-react';
import { BuyerPresentationDeck } from '../../../services/buyerTrendPresentationService';

interface Slide2ColorPaletteCardProps {
  deck: BuyerPresentationDeck;
  isPrintView?: boolean;
}

export const Slide2ColorPaletteCard: React.FC<Slide2ColorPaletteCardProps> = ({
  deck,
  isPrintView = false,
}) => {
  const { metadata, slide2ColorPalette } = deck;
  const { palette, storyTitle, storyDescription } = slide2ColorPalette;

  return (
    <div
      id="slide-page-2"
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
      {/* 1. TOP HEADER */}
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
            • {metadata.season} {metadata.targetMarket.toUpperCase()}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <span className="px-2.5 py-0.5 rounded-full bg-teal-50 border border-teal-200 text-teal-800 text-[10px] font-bold uppercase tracking-wider">
            Slide 02 · Pantone TCX Palette
          </span>
          <span className="font-bold text-xs sm:text-sm tracking-wider text-[#0f284e] uppercase hidden sm:inline">
            {metadata.buyerName.toUpperCase()}
          </span>
        </div>
      </div>

      {/* 2. MAIN BODY CONTENT */}
      <div className="flex-1 flex flex-col justify-between min-h-0 space-y-3 sm:space-y-4">
        {/* Color Story Narrative Header */}
        <div className="p-4 sm:p-5 rounded-xl border border-slate-200 bg-slate-50/80 shrink-0">
          <div className="flex items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 text-teal-700 text-[11px] font-bold uppercase tracking-wider mb-1">
                <Palette className="h-4 w-4" />
                <span>Illustrative seasonal color concepts</span>
              </div>
              <h2 className="text-lg sm:text-xl font-bold text-slate-900 tracking-tight font-serif">
                {storyTitle}
              </h2>
              <p className="text-xs text-slate-600 mt-0.5 max-w-3xl leading-relaxed">
                {storyDescription}
              </p>
            </div>
            <div className="hidden md:flex flex-col items-end gap-1 shrink-0 text-right">
              <span className="text-[10px] text-slate-500 font-mono">
                Confirm Pantone references with buyer and mill
              </span>
              <span className="text-[10px] text-teal-700 font-semibold bg-teal-50 px-2 py-0.5 rounded border border-teal-200">
                Lab dips and color approval required
              </span>
            </div>
          </div>
        </div>

        {/* 5-Color Swatch Columns */}
        <div className="flex-1 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2.5 sm:gap-3.5 min-h-0">
          {palette.map((item, idx) => (
            <div
              key={idx}
              className="rounded-xl border border-slate-200/90 bg-white p-3 shadow-2xs flex flex-col justify-between transition-all hover:shadow-sm"
            >
              {/* Color Block */}
              <div>
                <div
                  className="w-full h-20 sm:h-24 md:h-28 rounded-lg shadow-inner border border-black/10 relative overflow-hidden mb-2.5"
                  style={{ backgroundColor: item.hexCode }}
                >
                  <div className="absolute top-1.5 left-1.5 bg-black/60 backdrop-blur-xs text-white text-[9px] font-mono px-1.5 py-0.5 rounded">
                    {item.hexCode.toUpperCase()}
                  </div>
                  <div className="absolute bottom-1.5 right-1.5 bg-white/90 backdrop-blur-xs text-slate-900 text-[9px] font-bold px-1.5 py-0.5 rounded shadow-2xs">
                    {item.role}
                  </div>
                </div>

                <h3 className="font-bold text-xs sm:text-sm text-slate-900 leading-snug">
                  {item.name}
                </h3>
                <div className="text-[10px] sm:text-[11px] font-mono text-teal-700 font-semibold mt-0.5">
                  {item.pantoneCode}
                </div>
              </div>

              {/* Rationale / Appeal */}
              <div className="mt-2 pt-2 border-t border-slate-100 text-[10px] text-slate-600 leading-snug">
                {item.appealRationale}
              </div>
            </div>
          ))}
        </div>

        {/* Visual Merchandising Advice Bar */}
        <div className="p-3 rounded-xl bg-slate-900 text-slate-200 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2 text-[11px]">
            <Sparkles className="h-3.5 w-3.5 text-teal-400 shrink-0" />
              <span><strong>Review before adoption:</strong> Confirm color names, codes, lab dips, and assortment mix with the buyer and mill.</span>
          </div>
          <div className="text-[10px] font-mono text-slate-400 shrink-0">
            Dye Recipe: Low-impact Azo-free reactive dyes (Delta E &lt; 0.5)
          </div>
        </div>
      </div>

      {/* 3. BOTTOM FOOTER */}
      <div className="flex items-center justify-between pt-3 border-t border-slate-100 shrink-0 text-slate-400 text-[10px] sm:text-xs mt-3">
        <div className="flex items-center gap-2">
          <img
            src="/assets/aistudio/Arina_Global_Sourcing_Emblem_8679e497.png"
            alt="Arina Global Sourcing Co."
            className="h-5 w-5 object-contain rounded-sm shadow-2xs"
          />
          <span className="font-sans text-slate-500">
            Arina Global Sourcing Co. • Ashulia & Gazipur Units • DEPZ Dhaka
          </span>
        </div>
        <span className="font-mono font-semibold text-slate-600 bg-slate-100 px-2 py-0.5 rounded">
          Slide 2 of 7
        </span>
      </div>
    </div>
  );
};
