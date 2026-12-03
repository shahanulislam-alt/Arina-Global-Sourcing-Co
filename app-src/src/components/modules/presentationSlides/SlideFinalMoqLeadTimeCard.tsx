import React from 'react';
import { Clock, ShieldCheck, Factory, FileText, CheckCircle2, DollarSign, Calendar, Truck } from 'lucide-react';
import { BuyerPresentationDeck } from '../../../services/buyerTrendPresentationService';

interface SlideFinalMoqLeadTimeCardProps {
  deck: BuyerPresentationDeck;
  isPrintView?: boolean;
}

export const SlideFinalMoqLeadTimeCard: React.FC<SlideFinalMoqLeadTimeCardProps> = ({
  deck,
  isPrintView = false,
}) => {
  const { metadata, slideFinalMoqLeadTime } = deck;

  return (
    <div
      id="slide-page-7"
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
            Final Slide · MOQ & Lead Time Summary
          </span>
          <span className="font-bold text-xs sm:text-sm tracking-wider text-[#0f284e] uppercase hidden sm:inline">
            {metadata.buyerName.toUpperCase()}
          </span>
        </div>
      </div>

      {/* 2. MAIN BODY CONTENT */}
      <div className="flex-1 flex flex-col justify-between min-h-0 space-y-3 sm:space-y-4">
        {/* Banner Header */}
        <div className="bg-[#0f284e] text-white p-4 sm:p-5 rounded-xl shadow-sm relative overflow-hidden shrink-0">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 relative z-10">
            <div>
              <div className="flex items-center gap-2 text-teal-300 text-[11px] font-bold uppercase tracking-wider mb-1">
                <Truck className="h-4 w-4" />
                <span>Commercial Execution & Sourcing Framework</span>
              </div>
              <h2 className="text-lg sm:text-xl md:text-2xl font-bold tracking-tight text-white font-serif">
                MOQ, Development Lead Times & Production Allocation
              </h2>
              <p className="text-xs text-slate-300 mt-0.5">
                Prepared exclusively for {metadata.buyerName} • Factory Units: {slideFinalMoqLeadTime.factoryLocation}
              </p>
            </div>
            <div className="shrink-0 bg-emerald-500/20 border border-emerald-400/40 px-3.5 py-2 rounded-lg text-emerald-200 text-xs font-semibold">
              {slideFinalMoqLeadTime.dutyFreeAdvantage}
            </div>
          </div>
        </div>

        {/* 4-Card Structured Grid */}
        <div className="flex-1 grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-4 min-h-0">
          {/* Card 1: Minimum Order Quantities (MOQ) */}
          <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/80 flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-2 text-xs font-bold text-slate-900 mb-2.5">
                <div className="p-1.5 rounded-lg bg-teal-100/70 text-teal-800">
                  <FileText className="h-4 w-4" />
                </div>
                <span>Minimum Order Quantities (MOQ)</span>
              </div>
              <div className="space-y-2 text-xs text-slate-700">
                <div className="flex items-center justify-between p-2 rounded-lg bg-white border border-slate-200/80">
                  <span className="text-slate-500">Order Quantity per Style:</span>
                  <strong className="text-slate-900 font-mono">{slideFinalMoqLeadTime.moqPerStyle}</strong>
                </div>
                <div className="flex items-center justify-between p-2 rounded-lg bg-white border border-slate-200/80">
                  <span className="text-slate-500">Quantity per Colorway:</span>
                  <strong className="text-slate-900 font-mono">{slideFinalMoqLeadTime.moqPerColorway}</strong>
                </div>
                <div className="flex items-center justify-between p-2 rounded-lg bg-white border border-slate-200/80">
                  <span className="text-slate-500">Fabric Dye-Lot Minimum:</span>
                  <strong className="text-slate-900 font-mono">{slideFinalMoqLeadTime.dyeLotMinimum}</strong>
                </div>
              </div>
            </div>
            <p className="text-[10px] text-slate-500 mt-2">
              * Test trial orders can be accommodated upon seasonal commercial agreement.
            </p>
          </div>

          {/* Card 2: Development & Production Lead Times */}
          <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/80 flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-2 text-xs font-bold text-slate-900 mb-2.5">
                <div className="p-1.5 rounded-lg bg-sky-100/70 text-sky-800">
                  <Clock className="h-4 w-4" />
                </div>
                <span>Development & Production Lead Times</span>
              </div>
              <div className="space-y-2 text-xs text-slate-700">
                <div className="flex items-center justify-between p-2 rounded-lg bg-white border border-slate-200/80">
                  <span className="text-slate-500">Proto Sample Development:</span>
                  <strong className="text-slate-900 font-mono">{slideFinalMoqLeadTime.protoSamplingDays}</strong>
                </div>
                <div className="flex items-center justify-between p-2 rounded-lg bg-white border border-slate-200/80">
                  <span className="text-slate-500">Fit & Salesman Samples:</span>
                  <strong className="text-slate-900 font-mono">{slideFinalMoqLeadTime.fitApprovalDays}</strong>
                </div>
                <div className="flex items-center justify-between p-2 rounded-lg bg-white border border-slate-200/80">
                  <span className="text-slate-500">Bulk CMT & Ex-Factory:</span>
                  <strong className="text-slate-900 font-mono text-teal-700">{slideFinalMoqLeadTime.bulkProductionDays}</strong>
                </div>
              </div>
            </div>
            <p className="text-[10px] text-slate-500 mt-2">
              * Rapid yarn pre-booking available for fast-turn commercial programs (45-50 days).
            </p>
          </div>

          {/* Card 3: Commercial Terms & Payment */}
          <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/80 flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-2 text-xs font-bold text-slate-900 mb-2.5">
                <div className="p-1.5 rounded-lg bg-emerald-100/70 text-emerald-800">
                  <DollarSign className="h-4 w-4" />
                </div>
                <span>Commercial Terms & Payment Milestones</span>
              </div>
              <div className="space-y-2 text-xs text-slate-700">
                <div className="flex items-center justify-between p-2 rounded-lg bg-white border border-slate-200/80">
                  <span className="text-slate-500">Delivery Terms:</span>
                  <strong className="text-slate-900">{slideFinalMoqLeadTime.commercialIncoterm}</strong>
                </div>
                <div className="flex items-center justify-between p-2 rounded-lg bg-white border border-slate-200/80">
                  <span className="text-slate-500">Payment Modality:</span>
                  <strong className="text-slate-900">{slideFinalMoqLeadTime.paymentTerms}</strong>
                </div>
              </div>
            </div>
            <div className="mt-2 text-[10px] text-emerald-700 font-medium">
              Confirm customs documents, origin eligibility, and tariff treatment with current official sources.
            </div>
          </div>

          {/* Card 4: Factory Units & Compliance */}
          <div className="p-4 rounded-xl border border-teal-200 bg-teal-50/40 flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-2 text-xs font-bold text-slate-900 mb-2">
                <div className="p-1.5 rounded-lg bg-teal-100/70 text-teal-800">
                  <ShieldCheck className="h-4 w-4" />
                </div>
                <span>Required certifications · verify with supplier</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-[11px] text-slate-700 mt-1">
                {slideFinalMoqLeadTime.complianceCertifications.map((cert, idx) => (
                  <div key={idx} className="flex items-center gap-1.5 p-1 rounded bg-white/80 border border-teal-100">
                    <CheckCircle2 className="h-3.5 w-3.5 text-teal-600 shrink-0" />
                    <span className="truncate font-medium">{cert}</span>
                  </div>
                ))}
              </div>
            </div>
            <div className="mt-2 text-[10px] text-slate-500">
              Allocated Facility: Ashulia & Gazipur Production Lines • Annual Capacity: 18.5M pcs.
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
            Arina Global Sourcing Co. • Ashulia & Gazipur Units • DEPZ Dhaka
          </span>
        </div>
        <span className="font-mono font-semibold text-slate-600 bg-slate-100 px-2 py-0.5 rounded">
          Slide 7 of 7
        </span>
      </div>
    </div>
  );
};
