import React, { useState } from 'react';
import {
  ShieldCheck,
  Search,
  Plus,
  Filter,
  Download,
  Edit,
  Trash2,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  FileSpreadsheet,
  Building2,
  X,
  FileText,
  Printer,
  Award,
} from 'lucide-react';
import { QualityInspectionItem } from '../../types';
import { DemoBadge } from '../common/DemoBadge';
import { aqlPlan, inspectionResult } from '../../services/aqlSampling';
import { loadRows } from '../../services/sampleRecords';
import { OrderPicker } from '../common/OrderPicker';

const INITIAL_INSPECTIONS: QualityInspectionItem[] = [
  {
    id: 'insp-01',
    poNumber: 'PO-89201',
    styleNumber: 'NX-9921',
    buyerName: 'Next Sourcing UK',
    inspectionType: 'Final Buyer Audit',
    standard: 'AQL 1.5',
    lotSizePcs: 12000,
    sampleSizePcs: 315,
    criticalDefects: 0,
    majorDefects: 7,
    minorDefects: 12,
    maxAllowedMajor: 10,
    result: 'PASSED',
    inspectorName: 'Engr. M. Rahman (Senior Buyer QA)',
    inspectionAgency: 'Intertek Bangladesh / Next QA Division',
    date: '2026-11-08',
    certificateNumber: 'AR-QA-2026-89201-F',
    remarks: 'Measurements within 0.5cm tolerance. Shading and handfeel approved against signed swatch. Clean needle detector pass.',
  },
  {
    id: 'insp-02',
    poNumber: 'PO-74120',
    styleNumber: 'HM-5542',
    buyerName: 'H&M Hennes & Mauritz',
    inspectionType: 'In-Line Sewing DHU',
    standard: 'AQL 2.5',
    lotSizePcs: 25000,
    sampleSizePcs: 500,
    criticalDefects: 0,
    majorDefects: 14,
    minorDefects: 28,
    maxAllowedMajor: 21,
    result: 'PASSED',
    inspectorName: 'Sultana Parveen (Factory QA Head)',
    inspectionAgency: 'Arina Internal Quality Audit',
    date: '2026-11-05',
    certificateNumber: 'AR-INLINE-HM-74120',
    remarks: 'DHU standing at 2.8% on Line 04. Minor puckering at placket fixed after iron pressure adjustment.',
  },
  {
    id: 'insp-03',
    poNumber: 'PO-65489',
    styleNumber: 'ZR-3310',
    buyerName: 'Zara / Inditex',
    inspectionType: 'Fabric 4-Point System',
    standard: 'ASTM D5430',
    lotSizePcs: 13600,
    sampleSizePcs: 1360,
    criticalDefects: 0,
    majorDefects: 18,
    minorDefects: 25,
    maxAllowedMajor: 28,
    result: 'PASSED',
    inspectorName: 'Anisur Zaman (Textile Technologist)',
    inspectionAgency: 'Bureau Veritas (BV) Dhaka',
    date: '2026-11-02',
    certificateNumber: 'BV-FAB-2026-65489',
    remarks: 'Points per 100 sq yds = 18.2 points (Benchmark limit 28 pts). Color rub test wet 4-5 dry 5. Zero bow and skew.',
  },
  {
    id: 'insp-04',
    poNumber: 'PO-55102',
    styleNumber: 'TG-1044',
    buyerName: 'Target Corporation USA',
    inspectionType: 'Pre-Final AQL',
    standard: 'AQL 2.5',
    lotSizePcs: 18000,
    sampleSizePcs: 315,
    criticalDefects: 0,
    majorDefects: 16,
    minorDefects: 22,
    maxAllowedMajor: 14,
    result: 'RE-INSPECTION',
    inspectorName: 'Tariqul Islam (Lead Auditor)',
    inspectionAgency: 'Target Certified Merchandising Team',
    date: '2026-10-28',
    certificateNumber: 'TG-PRE-2026-55102',
    remarks: 'Thread tails exceeding 0.5cm found on pocket hem bar-tack. 100% repacking and re-trimming ordered for carton audit.',
  },
];

export const InspectionReportManager: React.FC = () => {
  const [inspections, setInspections] = useState<QualityInspectionItem[]>(() => loadRows('arina_quality_inspections', INITIAL_INSPECTIONS));

  const [searchQuery, setSearchQuery] = useState('');
  const [resultFilter, setResultFilter] = useState('All');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedCertificate, setSelectedCertificate] = useState<QualityInspectionItem | null>(null);
  const [notification, setNotification] = useState<string | null>(null);

  const [formData, setFormData] = useState<Partial<QualityInspectionItem>>({
    poNumber: '',
    styleNumber: '',
    buyerName: '',
    inspectionType: 'Final Buyer Audit',
    standard: 'AQL 1.5',
    lotSizePcs: 10000,
    sampleSizePcs: 315,
    criticalDefects: 0,
    majorDefects: 4,
    minorDefects: 8,
    maxAllowedMajor: 10,
    result: 'PASSED',
    inspectorName: 'Senior QA Inspector',
    inspectionAgency: 'Third-Party Accredited Agency',
    date: new Date().toISOString().split('T')[0],
    certificateNumber: '',
    remarks: '',
  });

  const saveToStorage = (items: QualityInspectionItem[]) => {
    setInspections(items);
    localStorage.setItem('arina_quality_inspections', JSON.stringify(items));
  };

  const showNotification = (msg: string) => {
    setNotification(msg);
    setTimeout(() => setNotification(null), 3500);
  };

  const handleOpenNewModal = () => {
    setFormData({
      poNumber: '',
      styleNumber: '',
      buyerName: '',
      inspectionType: 'Final Buyer Audit',
      standard: 'AQL 2.5',
      lotSizePcs: 0,
      sampleSizePcs: 0,
      criticalDefects: 0,
      majorDefects: 0,
      minorDefects: 0,
      maxAllowedMajor: 0,
      result: 'PENDING',
      inspectorName: '',
      inspectionAgency: '',
      date: new Date().toISOString().split('T')[0],
      certificateNumber: `AR-QA-${Date.now().toString().slice(-6)}`,
      remarks: '',
    });
    setIsModalOpen(true);
  };

  /** Sample size and acceptance number follow ISO 2859-1 whenever the lot or AQL changes. */
  const withPlan = (next: Partial<QualityInspectionItem>): Partial<QualityInspectionItem> => {
    const plan = aqlPlan(Number(next.lotSizePcs), Number(next.standard?.replace('AQL ', '')));
    return plan ? { ...next, sampleSizePcs: plan.sampleSize, maxAllowedMajor: plan.accept } : next;
  };

  const handleSaveForm = (e: React.FormEvent) => {
    e.preventDefault();
    const critical = Number(formData.criticalDefects) || 0;
    const major = Number(formData.majorDefects) || 0;
    const maxMajor = Number(formData.maxAllowedMajor) || 0;
    const res = inspectionResult({ critical, major, accept: maxMajor });

    const newItem: QualityInspectionItem = {
      id: `insp-${Date.now()}`,
      poNumber: formData.poNumber || '',
      styleNumber: formData.styleNumber || '',
      buyerName: formData.buyerName || '',
      inspectionType: (formData.inspectionType as any) || 'Final Buyer Audit',
      standard: (formData.standard as any) || 'AQL 1.5',
      lotSizePcs: Number(formData.lotSizePcs) || 0,
      sampleSizePcs: Number(formData.sampleSizePcs) || 0,
      criticalDefects: critical,
      majorDefects: major,
      minorDefects: Number(formData.minorDefects) || 0,
      maxAllowedMajor: maxMajor,
      result: res,
      inspectorName: formData.inspectorName || '',
      inspectionAgency: formData.inspectionAgency || '',
      date: formData.date || new Date().toISOString().split('T')[0],
      certificateNumber: formData.certificateNumber || `AR-QA-${Date.now().toString().slice(-6)}`,
      remarks: formData.remarks || '',
    };

    saveToStorage([newItem, ...inspections]);
    showNotification(`Inspection certificate ${newItem.certificateNumber} generated.`);
    setIsModalOpen(false);
  };

  const handleExportCsv = () => {
    const headers = [
      'Certificate No',
      'PO Number',
      'Style Number',
      'Buyer Name',
      'Inspection Type',
      'AQL Standard',
      'Lot Size',
      'Sample Size',
      'Critical Defects',
      'Major Defects',
      'Max Allowed Major',
      'Result',
      'Inspector',
      'Agency',
      'Date',
      'Remarks',
    ];

    const rows = filteredInspections.map((i) => [
      `"${i.certificateNumber}"`,
      `"${i.poNumber}"`,
      `"${i.styleNumber}"`,
      `"${i.buyerName}"`,
      `"${i.inspectionType}"`,
      `"${i.standard}"`,
      i.lotSizePcs,
      i.sampleSizePcs,
      i.criticalDefects,
      i.majorDefects,
      i.maxAllowedMajor,
      i.result,
      `"${i.inspectorName}"`,
      `"${i.inspectionAgency}"`,
      i.date,
      `"${i.remarks.replace(/"/g, '""')}"`,
    ]);

    const csvContent =
      'data:text/csv;charset=utf-8,' +
      [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `Arina_Quality_Inspection_Log_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    link.remove();
    showNotification('Inspection report log exported as CSV.');
  };

  const filteredInspections = inspections.filter((i) => {
    if (resultFilter !== 'All' && i.result !== resultFilter) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchPO = i.poNumber.toLowerCase().includes(q);
      const matchStyle = i.styleNumber.toLowerCase().includes(q);
      const matchBuyer = i.buyerName.toLowerCase().includes(q);
      const matchCert = i.certificateNumber.toLowerCase().includes(q);
      if (!matchPO && !matchStyle && !matchBuyer && !matchCert) return false;
    }
    return true;
  });

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2.5">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-600 text-white shadow-xs">
                <ShieldCheck className="h-5 w-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h1 className="text-xl font-bold tracking-tight text-slate-900">
                    Quality Inspection Report (AQL 1.5 / 2.5 Audit)
                  </h1>
                  <DemoBadge label="GLOBAL APPAREL QA STANDARD" />
                </div>
                <p className="text-xs text-slate-500">
                  Fabric 4-point ASTM D5430 inspection, sewing in-line DHU logs, pre-final checks, and final buyer export audit certificates.
                </p>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-2xs hover:bg-slate-50 transition-colors"
            >
              <Download className="h-4 w-4 text-slate-500" />
              <span>Export Inspection Log</span>
            </button>

            <button
              onClick={handleOpenNewModal}
              className="inline-flex items-center gap-1.5 rounded-lg bg-teal-600 px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-teal-500 transition-colors"
            >
              <Plus className="h-4 w-4" />
              <span>Issue Inspection Certificate</span>
            </button>
          </div>
        </div>

        {notification && (
          <div className="mt-4 rounded-lg bg-teal-50 border border-teal-200 p-3 text-xs text-teal-800 flex items-center justify-between animate-in fade-in">
            <div className="flex items-center gap-2 font-medium">
              <CheckCircle2 className="h-4 w-4 text-teal-600" />
              <span>{notification}</span>
            </div>
            <button onClick={() => setNotification(null)} className="text-teal-600 hover:text-teal-900 font-bold">
              ✕
            </button>
          </div>
        )}
      </div>

      {/* Filter and Search Bar */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-lg">
          <span className="px-2 text-[10px] font-bold text-slate-500 uppercase tracking-wider">
            Result:
          </span>
          {['All', 'PASSED', 'RE-INSPECTION', 'REJECTED'].map((res) => (
            <button
              key={res}
              onClick={() => setResultFilter(res)}
              className={`px-3 py-1 rounded text-xs font-semibold transition-all ${
                resultFilter === res
                  ? 'bg-teal-600 text-white shadow-2xs'
                  : 'text-slate-700 hover:bg-slate-200'
              }`}
            >
              {res}
            </button>
          ))}
        </div>

        <div className="relative min-w-[240px]">
          <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search PO, style, certificate, buyer..."
            className="w-full rounded-lg border border-slate-200 pl-8 pr-3 py-1.5 text-xs text-slate-800 placeholder-slate-400 focus:border-teal-500 focus:outline-none"
          />
        </div>
      </div>

      {/* Inspection Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filteredInspections.length === 0 && <p className="rounded-xl border border-slate-200 bg-white p-8 text-center text-xs text-slate-500">No inspection reports to show.</p>}
        {filteredInspections.map((insp) => (
          <div
            key={insp.id}
            className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs hover:shadow-md transition-shadow flex flex-col justify-between space-y-4"
          >
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs font-bold text-teal-700 bg-teal-50 border border-teal-200 px-2.5 py-0.5 rounded">
                  {insp.certificateNumber}
                </span>
                <span
                  className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-black tracking-wide ${
                    insp.result === 'PASSED'
                      ? 'bg-emerald-100 text-emerald-800'
                      : insp.result === 'RE-INSPECTION'
                      ? 'bg-amber-100 text-amber-800'
                      : 'bg-rose-100 text-rose-800'
                  }`}
                >
                  {insp.result === 'PASSED' ? (
                    <CheckCircle2 className="h-3.5 w-3.5" />
                  ) : (
                    <AlertTriangle className="h-3.5 w-3.5" />
                  )}
                  <span>{insp.result}</span>
                </span>
              </div>

              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  {insp.inspectionType} · {insp.standard}
                </h3>
                <p className="text-xs text-slate-600 font-medium mt-0.5">
                  PO: <span className="font-mono font-bold text-slate-800">{insp.poNumber}</span> · Style: {insp.styleNumber} ({insp.buyerName})
                </p>
              </div>

              {/* Defect Tally Matrix */}
              <div className="grid grid-cols-4 gap-2 bg-slate-50 p-3 rounded-lg border border-slate-100 text-center text-xs">
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">Lot Size</span>
                  <span className="font-bold text-slate-800">{insp.lotSizePcs.toLocaleString()}</span>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">Sampled</span>
                  <span className="font-bold text-slate-800">{insp.sampleSizePcs} pcs</span>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">Critical</span>
                  <span className={`font-bold ${insp.criticalDefects > 0 ? 'text-rose-600' : 'text-emerald-600'}`}>
                    {insp.criticalDefects}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">
                    Major / Allowed
                  </span>
                  <span
                    className={`font-black ${
                      insp.majorDefects > insp.maxAllowedMajor ? 'text-rose-600' : 'text-slate-900'
                    }`}
                  >
                    {insp.majorDefects} / {insp.maxAllowedMajor}
                  </span>
                </div>
              </div>

              <div className="text-xs text-slate-600 space-y-1">
                <p>
                  <span className="font-semibold text-slate-700">Auditor:</span> {insp.inspectorName} ({insp.inspectionAgency})
                </p>
                <p className="text-[11px] text-slate-500 italic bg-slate-50/60 p-2 rounded border border-slate-100">
                  "{insp.remarks}"
                </p>
              </div>
            </div>

            <div className="flex items-center justify-between border-t border-slate-100 pt-3 text-[11px] text-slate-400">
              <span>Date: {insp.date}</span>
              <button
                onClick={() => setSelectedCertificate(insp)}
                className="inline-flex items-center gap-1 font-bold text-teal-600 hover:text-teal-800 transition-colors"
              >
                <FileText className="h-3.5 w-3.5" />
                <span>View Full Certificate</span>
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Certificate Viewer Modal */}
      {selectedCertificate && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-xl p-6 space-y-5 animate-in zoom-in-95">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <Award className="h-5 w-5 text-teal-600" />
                <h2 className="text-base font-bold text-slate-900">Official Quality Audit Certificate</h2>
              </div>
              <button
                onClick={() => setSelectedCertificate(null)}
                className="text-slate-400 hover:text-slate-700 p-1 rounded-md"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="border border-slate-200 rounded-xl p-5 bg-slate-50/50 space-y-4 text-xs">
              <div className="flex justify-between items-start border-b border-slate-200 pb-3">
                <div>
                  <h3 className="font-bold text-slate-900 text-sm">ARINA GLOBAL SOURCING CO.</h3>
                  <p className="text-[10px] text-slate-500">Ashulia & Gazipur Units • BGMEA #4821 • DEPZ Dhaka</p>
                </div>
                <div className="text-right">
                  <span className="font-mono font-bold text-teal-800">{selectedCertificate.certificateNumber}</span>
                  <p className="text-[10px] text-slate-500">Date: {selectedCertificate.date}</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase">PO Number</span>
                  <p className="font-mono font-bold text-slate-900">{selectedCertificate.poNumber}</p>
                </div>
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase">Buyer</span>
                  <p className="font-semibold text-slate-900">{selectedCertificate.buyerName}</p>
                </div>
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase">Style Number</span>
                  <p className="font-semibold text-slate-900">{selectedCertificate.styleNumber}</p>
                </div>
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase">Audit Standard</span>
                  <p className="font-semibold text-slate-900">{selectedCertificate.standard} ({selectedCertificate.inspectionType})</p>
                </div>
              </div>

              <div className="bg-white p-3 rounded-lg border border-slate-200 space-y-1">
                <div className="flex justify-between">
                  <span className="text-slate-600">Total Lot Size:</span>
                  <span className="font-bold text-slate-900">{selectedCertificate.lotSizePcs.toLocaleString()} Pcs</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-600">Sample Inspected:</span>
                  <span className="font-bold text-slate-900">{selectedCertificate.sampleSizePcs} Pcs</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-600">Critical / Major / Minor:</span>
                  <span className="font-bold text-slate-900">
                    {selectedCertificate.criticalDefects} / {selectedCertificate.majorDefects} / {selectedCertificate.minorDefects}
                  </span>
                </div>
                <div className="flex justify-between border-t border-slate-100 pt-1 mt-1">
                  <span className="font-bold text-slate-800">Final Verdict:</span>
                  <span className="font-black text-emerald-700">{selectedCertificate.result}</span>
                </div>
              </div>

              <div>
                <span className="text-[10px] font-bold text-slate-400 uppercase">Inspector Sign-off</span>
                <p className="text-xs font-semibold text-slate-800">
                  {selectedCertificate.inspectorName} · {selectedCertificate.inspectionAgency}
                </p>
                <p className="text-[11px] text-slate-500 italic mt-1">"{selectedCertificate.remarks}"</p>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                <Printer className="h-4 w-4" />
                <span>Print Certificate</span>
              </button>
              <button
                onClick={() => setSelectedCertificate(null)}
                className="rounded-lg bg-teal-600 px-5 py-2 text-xs font-bold text-white hover:bg-teal-500"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}

      {/* New Certificate Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-lg p-6 space-y-4 animate-in zoom-in-95">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="text-base font-bold text-slate-900">Issue Quality Audit Certificate</h2>
              <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-slate-700">
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveForm} className="space-y-3 text-xs">
              <OrderPicker label="Fill from an order" onPick={(o) => setFormData((prev) => withPlan({ ...prev, poNumber: o.orderNumber, styleNumber: o.styleNumber, buyerName: o.buyerName, lotSizePcs: o.totalOrderQuantity }))} />
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">PO Number</label>
                  <input
                    type="text"
                    value={formData.poNumber}
                    onChange={(e) => setFormData({ ...formData, poNumber: e.target.value })}
                    required
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-slate-900 font-mono focus:border-teal-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Buyer Name</label>
                  <input
                    type="text"
                    value={formData.buyerName}
                    onChange={(e) => setFormData({ ...formData, buyerName: e.target.value })}
                    required
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-slate-900 focus:border-teal-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Inspection Type</label>
                  <select
                    value={formData.inspectionType}
                    onChange={(e) => setFormData({ ...formData, inspectionType: e.target.value as any })}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-slate-900 focus:border-teal-500 focus:outline-none"
                  >
                    <option value="Final Buyer Audit">Final Buyer Audit</option>
                    <option value="Pre-Final AQL">Pre-Final AQL</option>
                    <option value="In-Line Sewing DHU">In-Line Sewing DHU</option>
                    <option value="Fabric 4-Point System">Fabric 4-Point System</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">AQL Standard</label>
                  <select
                    value={formData.standard}
                    onChange={(e) => setFormData(withPlan({ ...formData, standard: e.target.value as any }))}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-slate-900 focus:border-teal-500 focus:outline-none"
                  >
                    <option value="AQL 1.0">AQL 1.0 (Strict)</option>
                    <option value="AQL 1.5">AQL 1.5 (Standard Major)</option>
                    <option value="AQL 2.5">AQL 2.5 (Commercial Minor)</option>
                    <option value="ASTM D5430">ASTM D5430 (Fabric 4-Pt)</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Lot Size</label>
                  <input
                    type="number"
                    value={formData.lotSizePcs}
                    min={1} required
                    onChange={(e) => setFormData(withPlan({ ...formData, lotSizePcs: parseInt(e.target.value) || 0 }))}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-slate-900 focus:border-teal-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Sample Size</label>
                  <input
                    type="number"
                    value={formData.sampleSizePcs}
                    min={1} required
                    onChange={(e) => setFormData({ ...formData, sampleSizePcs: parseInt(e.target.value) || 0 })}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-slate-900 focus:border-teal-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Max Major Allowed</label>
                  <input
                    type="number"
                    value={formData.maxAllowedMajor}
                    onChange={(e) => setFormData({ ...formData, maxAllowedMajor: parseInt(e.target.value) || 0 })}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-slate-900 focus:border-teal-500 focus:outline-none"
                  />
                </div>
              </div>

              <p className="text-slate-600">Sample size and the major limit follow ISO 2859-1, level II, for lots of 281 pcs or more. Check the buyer&apos;s own AQL manual.</p>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Critical Found</label>
                  <input
                    type="number"
                    value={formData.criticalDefects}
                    onChange={(e) => setFormData({ ...formData, criticalDefects: parseInt(e.target.value) || 0 })}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-slate-900 focus:border-teal-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Major Found</label>
                  <input
                    type="number"
                    value={formData.majorDefects}
                    onChange={(e) => setFormData({ ...formData, majorDefects: parseInt(e.target.value) || 0 })}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-slate-900 focus:border-teal-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Minor Found</label>
                  <input
                    type="number"
                    value={formData.minorDefects}
                    onChange={(e) => setFormData({ ...formData, minorDefects: parseInt(e.target.value) || 0 })}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-slate-900 focus:border-teal-500 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Auditor & Agency</label>
                <input
                  type="text"
                  value={formData.inspectorName}
                  onChange={(e) => setFormData({ ...formData, inspectorName: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-slate-900 focus:border-teal-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Inspection Remarks</label>
                <textarea
                  rows={2}
                  value={formData.remarks}
                  onChange={(e) => setFormData({ ...formData, remarks: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-slate-900 focus:border-teal-500 focus:outline-none"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="rounded-lg border border-slate-300 px-4 py-2 font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-teal-600 px-5 py-2 font-bold text-white hover:bg-teal-500"
                >
                  Save Certificate
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
