import React, { useState } from 'react';
import { Printer, Download, Mail, Send, CheckCircle2, ShieldCheck, Building2 } from 'lucide-react';
import { BuyerQuotation } from '../../types';
import { DEMO_QUOTATIONS, DEMO_COMPANY } from '../../data/mockData';
import { storageService } from '../../services/storageService';
import { DemoBadge } from '../common/DemoBadge';

export const BuyerQuotationGenerator: React.FC = () => {
  const [quotation, setQuotation] = useState<BuyerQuotation>(() => {
    const list = storageService.getQuotations();
    return list[0] || DEMO_QUOTATIONS[0];
  });

  const [company] = useState(DEMO_COMPANY);
  const [isPrinting, setIsPrinting] = useState(false);
  const [isSent, setIsSent] = useState(false);

  if (!quotation) return (
    <section className="rounded-xl border bg-white p-6">
      <h2 className="text-lg font-bold text-slate-900">FOB Price offering</h2>
      <p className="mt-2 text-sm text-slate-600">No quotation saved yet. Review the style’s fabric consumption and FOB costing before preparing a buyer quotation.</p>
    </section>
  );

  const handlePrint = () => {
    window.print();
  };

  const handleSendToBuyer = () => {
    setIsSent(true);
    const updated = { ...quotation, status: 'Sent' as const };
    storageService.saveQuotation(updated);
    setQuotation(updated);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 print:hidden">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-lg font-bold text-slate-900 tracking-tight">Formal Buyer Price Quotation Sheet</h2>
            <DemoBadge label="COMMERCIAL PROPOSAL" />
          </div>
          <p className="text-xs text-slate-500">
            Exportable pro-forma quotation with Incoterms 2020 FOB terms, BGMEA registration, and authorized sign-off.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={handlePrint}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors shadow-xs"
          >
            <Printer className="h-3.5 w-3.5 text-teal-600" />
            <span>Print / PDF Export</span>
          </button>

          <button
            onClick={handleSendToBuyer}
            disabled={isSent}
            className="inline-flex items-center gap-1.5 rounded-lg bg-teal-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-teal-700 transition-colors shadow-xs disabled:opacity-50"
          >
            {isSent ? <CheckCircle2 className="h-3.5 w-3.5" /> : <Send className="h-3.5 w-3.5" />}
            <span>{isSent ? 'Dispatched to Buyer' : 'Send to Buyer'}</span>
          </button>
        </div>
      </div>

      {/* Formal Paper Quotation Document Preview */}
      <div className="max-w-4xl mx-auto rounded-xl border border-slate-200 bg-white p-8 sm:p-10 shadow-sm print:shadow-none print:border-none print:p-0">
        {/* Document Header Lockup */}
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-6 border-b-2 border-slate-900 pb-6">
          <div>
            <div className="flex items-center gap-2 text-teal-700 mb-1">
              <Building2 className="h-5 w-5" />
              <span className="text-xs font-bold uppercase tracking-wider">Arina Global Sourcing Co.</span>
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">{company.companyName}</h1>
            <p className="text-xs text-slate-500 max-w-md mt-1">{company.factoryAddress}</p>
            <p className="text-xs text-slate-400 font-mono mt-0.5">
              BGMEA #{company.bgmeaMemberId} · BKMEA #{company.bkmeaMemberId} · Dhaka, Bangladesh
            </p>
          </div>

          <div className="text-right space-y-1">
            <span className="rounded bg-teal-50 px-2 py-0.5 text-xs font-bold text-teal-800 uppercase border border-teal-200 font-mono">
              PRO-FORMA QUOTATION
            </span>
            <div className="font-mono text-xs text-slate-800 font-bold mt-2">
              Ref: {quotation.quotationNumber}
            </div>
            <div className="text-xs text-slate-500 font-mono">Date: {quotation.date}</div>
            <div className="text-xs text-amber-700 font-mono font-medium">Valid Until: {quotation.validUntil}</div>
          </div>
        </div>

        {/* Buyer & Consignee Meta */}
        <div className="grid grid-cols-2 gap-6 py-6 border-b border-slate-200 text-xs">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1">
              Quotation Prepared For:
            </span>
            <h3 className="font-bold text-slate-900 text-sm">{quotation.buyerName}</h3>
            <p className="text-slate-600 font-medium">{quotation.buyerContact}</p>
            <p className="text-slate-500 mt-0.5">{quotation.buyerAddress}</p>
          </div>

          <div className="space-y-1 text-slate-700">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1">
              Commercial Terms:
            </span>
            <div className="flex justify-between">
              <span className="text-slate-400">Delivery Incoterms:</span>
              <span className="font-semibold text-slate-900 font-mono">{quotation.incoTerms}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Export Sea Port:</span>
              <span className="font-semibold text-slate-900 font-mono">{quotation.shipmentPort}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Payment Terms:</span>
              <span className="font-semibold text-slate-900">{quotation.paymentTerms}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Order MOQ:</span>
              <span className="font-semibold text-slate-900 font-mono">{quotation.moq.toLocaleString()} pcs / style</span>
            </div>
          </div>
        </div>

        {/* Styles Pricing Table */}
        <div className="py-6">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-700 border-y border-slate-200">
              <tr>
                <th className="py-3 px-3 font-semibold">Style Reference</th>
                <th className="py-3 px-3 font-semibold">Description & Fabric Spec</th>
                <th className="py-3 px-3 font-semibold text-right">Order Qty</th>
                <th className="py-3 px-3 font-semibold text-right">FOB Price (USD)</th>
                <th className="py-3 px-3 font-semibold text-right">Amount (USD)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {quotation.styles.map((st, i) => (
                <tr key={i}>
                  <td className="py-4 px-3 font-mono font-bold text-slate-900 align-top">
                    {st.styleNumber}
                  </td>
                  <td className="py-4 px-3 align-top">
                    <p className="font-bold text-slate-900">{st.description}</p>
                    <p className="text-[11px] text-slate-500 mt-0.5">{st.fabric}</p>
                  </td>
                  <td className="py-4 px-3 text-right font-mono font-medium text-slate-800 align-top">
                    {st.quantity.toLocaleString()} pcs
                  </td>
                  <td className="py-4 px-3 text-right font-mono font-bold text-teal-700 align-top">
                    ${st.fobUnitPrice.toFixed(2)}
                  </td>
                  <td className="py-4 px-3 text-right font-mono font-bold text-slate-900 align-top">
                    ${st.totalUSD.toLocaleString()}
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot className="border-t-2 border-slate-900">
              <tr>
                <td colSpan={3} className="py-4 px-3 font-bold text-slate-900 text-sm">
                  Total Commercial Proposal Value (FOB Chittagong)
                </td>
                <td colSpan={2} className="py-4 px-3 text-right font-mono font-bold text-slate-900 text-base">
                  ${quotation.totalAmountUSD.toLocaleString()} USD
                </td>
              </tr>
            </tfoot>
          </table>
        </div>

        {/* Special Notes & Conditions */}
        <div className="rounded-lg bg-slate-50 p-4 border border-slate-200 text-xs text-slate-600 space-y-1.5 mb-8">
          <span className="font-bold text-slate-800 block text-[11px] uppercase tracking-wide">
            Commercial & Quality Conditions:
          </span>
          <p>{quotation.specialNotes}</p>
          <p className="text-[11px] text-slate-500">
            • Yarn & fabric booking initiated immediately upon receipt of confirmed L/C copy or 30% advance T/T.
          </p>
          <p className="text-[11px] text-slate-500">
            • Factory holds Oeko-Tex Standard 100 Class 1, GOTS Organic, and WRAP Gold social compliance certificates.
          </p>
        </div>

        {/* Signatures Lockup */}
        <div className="grid grid-cols-2 gap-12 pt-6 border-t border-slate-200 text-xs">
          <div className="space-y-12">
            <div className="space-y-1">
              <div className="h-10 border-b border-slate-300 w-48 font-serif italic text-slate-600 text-sm pt-4">
                Nusrat Jahan
              </div>
              <span className="font-bold text-slate-900 block">Nusrat Jahan</span>
              <span className="text-slate-500 block">Head of Merchandising & Costing</span>
              <span className="text-[10px] text-slate-400 font-mono">Arina Global Sourcing Co.</span>
            </div>
          </div>

          <div className="space-y-12 text-right">
            <div className="space-y-1">
              <div className="h-10 border-b border-slate-300 w-48 ml-auto font-serif italic text-slate-400 text-sm pt-4">
                [ Buyer Signature & Seal ]
              </div>
              <span className="font-bold text-slate-900 block">{quotation.buyerContact}</span>
              <span className="text-slate-500 block">Authorized Sourcing Director</span>
              <span className="text-[10px] text-slate-400 font-mono">{quotation.buyerName}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
