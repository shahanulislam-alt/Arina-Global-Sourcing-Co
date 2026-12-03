import React from 'react';
import { Sparkles, TrendingUp, Compass, Globe2, ShieldCheck, CheckCircle2, Award } from 'lucide-react';
import { BuyerPresentationDeck } from '../../../services/buyerTrendPresentationService';

interface Slide1TrendConceptCardProps {
  deck: BuyerPresentationDeck;
  isPrintView?: boolean;
}

export const Slide1TrendConceptCard: React.FC<Slide1TrendConceptCardProps> = ({
  deck,
  isPrintView = false,
}) => {
  const { metadata, slide1TrendConcept } = deck;

  return (
    <div
      id="slide-page-1"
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
            Slide 01 · Trend Concept & Insight
          </span>
          <span className="font-bold text-xs sm:text-sm tracking-wider text-[#0f284e] uppercase hidden sm:inline">
            {metadata.buyerName.toUpperCase()}
          </span>
        </div>
      </div>

      {/* 2. MAIN BODY CONTENT */}
      <div className="flex-1 flex flex-col justify-between min-h-0 space-y-3 sm:space-y-4">
        {/* Banner / Title Row */}
        <div className="bg-gradient-to-r from-[#0f284e] to-[#143d75] text-white p-4 sm:p-5 rounded-xl shadow-sm relative overflow-hidden shrink-0">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 relative z-10">
            <div>
              <div className="flex items-center gap-2 text-teal-300 text-[11px] font-bold uppercase tracking-widest mb-1">
                <Compass className="h-3.5 w-3.5" />
                <span>Senior Designer Fashion Trend Forecast • {metadata.season}</span>
              </div>
              <h2 className="text-lg sm:text-xl md:text-2xl font-bold tracking-tight text-white font-serif">
                {slide1TrendConcept.conceptTitle}
              </h2>
              <p className="text-xs text-slate-200 mt-1 max-w-2xl leading-relaxed">
                {slide1TrendConcept.targetBuyerContext}
              </p>
            </div>
            <div className="flex flex-wrap sm:flex-col items-start sm:items-end gap-1.5 shrink-0 text-right">
              <span className="px-2.5 py-1 rounded-md bg-white/10 text-white text-[10px] font-mono border border-white/20">
                Buyer: {metadata.buyerName}
              </span>
              <span className="px-2.5 py-1 rounded-md bg-teal-500/20 text-teal-200 text-[10px] font-semibold border border-teal-400/30">
                Category: {metadata.productCategory}
              </span>
              <span className="px-2.5 py-1 rounded-md bg-amber-500/20 text-amber-200 text-[10px] font-semibold border border-amber-400/30">
                Tier: {metadata.priceTier}
              </span>
            </div>
          </div>
        </div>

        {/* 4-Box Insight Grid */}
        <div className="flex-1 grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-4 min-h-0">
          {/* Card A: Consumer Insight & Aesthetic Drivers */}
          <div className="p-3.5 sm:p-4 rounded-xl border border-slate-200 bg-slate-50/70 flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-2 text-xs font-bold text-slate-900 mb-1.5">
                <TrendingUp className="h-4 w-4 text-teal-600 shrink-0" />
                <span>Consumer Aesthetic & Purchase Triggers</span>
              </div>
              <p className="text-[11px] sm:text-xs text-slate-600 leading-relaxed">
                {slide1TrendConcept.consumerInsight}
              </p>
            </div>
            <div className="mt-2.5 pt-2 border-t border-slate-200/70 text-[10px] sm:text-[11px] text-slate-500">
              <strong className="text-slate-800">Lifestyle Shift:</strong> {slide1TrendConcept.lifestyleShifts}
            </div>
          </div>

          {/* Card B: Macroeconomic, Regulatory & Duty Advantage */}
          <div className="p-3.5 sm:p-4 rounded-xl border border-slate-200 bg-slate-50/70 flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-2 text-xs font-bold text-slate-900 mb-1.5">
                <Globe2 className="h-4 w-4 text-sky-600 shrink-0" />
                <span>Macro Sourcing & Regulatory Environment</span>
              </div>
              <p className="text-[11px] sm:text-xs text-slate-600 leading-relaxed">
                {slide1TrendConcept.macroDrivers}
              </p>
            </div>
            <div className="mt-2.5 pt-2 border-t border-slate-200/70 flex items-center gap-2 text-[10px] sm:text-[11px] text-emerald-800 font-semibold">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                <span>Verify any tariff, duty, and rules-of-origin requirements against current official sources.</span>
            </div>
          </div>

          {/* Card C: Fabric & Textile Architecture */}
          <div className="p-3.5 sm:p-4 rounded-xl border border-slate-200 bg-slate-50/70 flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-2 text-xs font-bold text-slate-900 mb-1.5">
                <Sparkles className="h-4 w-4 text-amber-600 shrink-0" />
                <span>Recommended Textile & Yarn Direction</span>
              </div>
              <p className="text-[11px] sm:text-xs text-slate-600 leading-relaxed">
                {slide1TrendConcept.textileDirection}
              </p>
            </div>
            <div className="mt-2 pt-2 border-t border-slate-200/70 flex items-center gap-2 text-[10px] font-mono text-slate-500">
              <Award className="h-3 w-3 text-amber-500 shrink-0" />
              <span>Confirm required certifications with the buyer and supplier</span>
            </div>
          </div>

          {/* Card D: Core Sell-Through Highlights */}
          <div className="p-3.5 sm:p-4 rounded-xl border border-teal-200 bg-teal-50/40 flex flex-col justify-between">
            <div>
              <div className="text-xs font-bold text-teal-950 mb-1.5 flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-teal-600 shrink-0" />
                <span>Key Commercial Sell-Through Themes</span>
              </div>
              <ul className="space-y-1 sm:space-y-1.5 text-[11px] sm:text-xs text-slate-700">
                {slide1TrendConcept.keyThemes.map((theme, i) => (
                  <li key={i} className="flex items-start gap-1.5">
                    <span className="text-teal-600 font-bold">•</span>
                    <span>{theme}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="mt-2 pt-2 border-t border-teal-200/60 text-[10px] text-teal-800 font-medium">
              Commercial and sell-through assumptions require buyer and market validation.
            </div>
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
            Arina Global Sourcing Co. • Ashulia & Gazipur Units • BGMEA #4821 • DEPZ Dhaka
          </span>
        </div>
        <div className="text-right"><span className="block max-w-[440px] text-[9px] font-semibold text-amber-800">{slide1TrendConcept.provenanceNote || metadata.trendResearchNote || 'Trend guidance unverified; check sources before use.'}</span><span className="font-mono font-semibold text-slate-600">{metadata.dateGenerated} · Slide 1</span></div>
      </div>
    </div>
  );
};
