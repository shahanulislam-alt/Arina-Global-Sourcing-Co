import React, { useState } from 'react';
import {
  FileText,
  Search,
  Plus,
  Filter,
  Download,
  Building2,
  DollarSign,
  Ship,
  Plane,
  Truck,
  CheckCircle2,
  ExternalLink,
  ChevronDown,
  X,
  Printer,
  FileSpreadsheet,
  Globe2,
} from 'lucide-react';
import { ShippingDocumentItem } from '../../types';
import { DemoBadge } from '../common/DemoBadge';

const INITIAL_SHIPPING_DOCS: ShippingDocumentItem[] = [
  {
    id: 'shp-01',
    invoiceNumber: 'EXP/AGS/2026/0441',
    poNumber: 'PO-89201',
    buyerName: 'Next Sourcing UK',
    buyerCountry: 'United Kingdom',
    destinationPort: 'Port of Felixstowe, UK',
    exportStyleNumber: 'NX-9921 (Men Crew Tee)',
    shipmentQuantityPcs: 12000,
    cartonCount: 250,
    grossWeightKg: 2850,
    netWeightKg: 2640,
    cbmTotal: 22.5,
    fobTotalAmountUSD: 42000,
    forwarderName: 'Kuehne + Nagel Bangladesh',
    blNumber: 'MAEU982103810',
    fcrNumber: 'FCR-KN-DAC-89201',
    shippingBillNumber: 'SB-CTG-2026-99120',
    expNumber: 'EXP-BD-2026-08129',
    countryOfOriginFormA: 'CO-EPB-2026-55410',
    vesselFlightName: 'MSC ANNA V.024W (Chittagong Feeder to Singapore Hub)',
    etdDhaka: '2026-11-14',
    etaDestination: '2026-12-18',
    status: 'Documents Released',
  },
  {
    id: 'shp-02',
    invoiceNumber: 'EXP/AGS/2026/0442',
    poNumber: 'PO-74120',
    buyerName: 'H&M Hennes & Mauritz',
    buyerCountry: 'Sweden / EU',
    destinationPort: 'Port of Hamburg, Germany',
    exportStyleNumber: 'HM-5542 (Pique Polo)',
    shipmentQuantityPcs: 25000,
    cartonCount: 520,
    grossWeightKg: 6400,
    netWeightKg: 5980,
    cbmTotal: 48.0,
    fobTotalAmountUSD: 112500,
    forwarderName: 'DSV Air & Sea Ltd.',
    blNumber: 'HLCU901238419',
    fcrNumber: 'FCR-DSV-74120',
    shippingBillNumber: 'SB-CTG-2026-10492',
    expNumber: 'EXP-BD-2026-09043',
    countryOfOriginFormA: 'CO-EPB-2026-55411',
    vesselFlightName: 'CMA CGM TITAN V.11E (Direct EU Express)',
    etdDhaka: '2026-11-18',
    etaDestination: '2026-12-24',
    status: 'Customs Passed',
  },
  {
    id: 'shp-03',
    invoiceNumber: 'EXP/AGS/2026/0443',
    poNumber: 'PO-65489',
    buyerName: 'Zara / Inditex',
    buyerCountry: 'Spain',
    destinationPort: 'Port of Valencia, Spain',
    exportStyleNumber: 'ZR-3310 (Chino Trousers)',
    shipmentQuantityPcs: 8500,
    cartonCount: 215,
    grossWeightKg: 4200,
    netWeightKg: 3950,
    cbmTotal: 26.2,
    fobTotalAmountUSD: 72250,
    forwarderName: 'DHL Global Forwarding',
    blNumber: 'COSCO98124910',
    fcrNumber: 'FCR-DHL-65489',
    shippingBillNumber: 'SB-CTG-2026-11880',
    expNumber: 'EXP-BD-2026-09881',
    countryOfOriginFormA: 'CO-EPB-2026-55412',
    vesselFlightName: 'COSCO SHIPPING SCORPIO V.045',
    etdDhaka: '2026-11-22',
    etaDestination: '2026-12-28',
    status: 'Drafting',
  },
];

export const ShippingDocumentsManager: React.FC = () => {
  const [docs, setDocs] = useState<ShippingDocumentItem[]>(() => {
    const saved = localStorage.getItem('arina_shipping_documents');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        console.error(e);
      }
    }
    return INITIAL_SHIPPING_DOCS;
  });

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [selectedInvoice, setSelectedInvoice] = useState<ShippingDocumentItem | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [notification, setNotification] = useState<string | null>(null);

  const [formData, setFormData] = useState<Partial<ShippingDocumentItem>>({
    invoiceNumber: '',
    poNumber: 'PO-89201',
    buyerName: 'Next Sourcing UK',
    buyerCountry: 'United Kingdom',
    destinationPort: 'Port of Felixstowe, UK',
    exportStyleNumber: 'NX-9921',
    shipmentQuantityPcs: 10000,
    cartonCount: 200,
    grossWeightKg: 2400,
    netWeightKg: 2200,
    cbmTotal: 18.5,
    fobTotalAmountUSD: 35000,
    forwarderName: 'Kuehne + Nagel',
    blNumber: '',
    fcrNumber: '',
    shippingBillNumber: '',
    expNumber: '',
    countryOfOriginFormA: '',
    vesselFlightName: 'Feeder Vessel to Singapore',
    etdDhaka: new Date().toISOString().split('T')[0],
    etaDestination: '',
    status: 'Drafting',
  });

  const saveToStorage = (items: ShippingDocumentItem[]) => {
    setDocs(items);
    localStorage.setItem('arina_shipping_documents', JSON.stringify(items));
  };

  const showNotification = (msg: string) => {
    setNotification(msg);
    setTimeout(() => setNotification(null), 3500);
  };

  const handleOpenNewModal = () => {
    const rand = Math.floor(1000 + Math.random() * 9000);
    setFormData({
      invoiceNumber: `EXP/AGS/2026/${rand}`,
      poNumber: 'PO-89201',
      buyerName: 'Next Sourcing UK',
      buyerCountry: 'United Kingdom',
      destinationPort: 'Port of Felixstowe, UK',
      exportStyleNumber: 'NX-9921',
      shipmentQuantityPcs: 12000,
      cartonCount: 250,
      grossWeightKg: 2850,
      netWeightKg: 2640,
      cbmTotal: 22.5,
      fobTotalAmountUSD: 42000,
      forwarderName: 'Kuehne + Nagel Bangladesh',
      blNumber: `MAEU${rand}992`,
      fcrNumber: `FCR-KN-${rand}`,
      shippingBillNumber: `SB-CTG-2026-${rand}`,
      expNumber: `EXP-BD-2026-${rand}`,
      countryOfOriginFormA: `CO-EPB-2026-${rand}`,
      vesselFlightName: 'MSC ANNA V.024W',
      etdDhaka: new Date().toISOString().split('T')[0],
      etaDestination: '2026-12-25',
      status: 'Drafting',
    });
    setIsModalOpen(true);
  };

  const handleSaveForm = (e: React.FormEvent) => {
    e.preventDefault();
    const newItem: ShippingDocumentItem = {
      id: `shp-${Date.now()}`,
      invoiceNumber: formData.invoiceNumber || `EXP/AGS/2026/${Date.now().toString().slice(-4)}`,
      poNumber: formData.poNumber || 'PO-00000',
      buyerName: formData.buyerName || 'Buyer',
      buyerCountry: formData.buyerCountry || 'Country',
      destinationPort: formData.destinationPort || 'Port',
      exportStyleNumber: formData.exportStyleNumber || 'Style',
      shipmentQuantityPcs: Number(formData.shipmentQuantityPcs) || 1000,
      cartonCount: Number(formData.cartonCount) || 50,
      grossWeightKg: Number(formData.grossWeightKg) || 1000,
      netWeightKg: Number(formData.netWeightKg) || 900,
      cbmTotal: Number(formData.cbmTotal) || 10,
      fobTotalAmountUSD: Number(formData.fobTotalAmountUSD) || 10000,
      forwarderName: formData.forwarderName || 'Forwarder',
      blNumber: formData.blNumber || 'BL-PENDING',
      fcrNumber: formData.fcrNumber || 'FCR-PENDING',
      shippingBillNumber: formData.shippingBillNumber || 'SB-PENDING',
      expNumber: formData.expNumber || 'EXP-PENDING',
      countryOfOriginFormA: formData.countryOfOriginFormA || 'CO-PENDING',
      vesselFlightName: formData.vesselFlightName || 'Vessel',
      etdDhaka: formData.etdDhaka || new Date().toISOString().split('T')[0],
      etaDestination: formData.etaDestination || '',
      status: (formData.status as any) || 'Drafting',
    };

    saveToStorage([newItem, ...docs]);
    showNotification(`Commercial shipping dossier ${newItem.invoiceNumber} created.`);
    setIsModalOpen(false);
  };

  const handleExportCsv = () => {
    const headers = [
      'Invoice No',
      'PO No',
      'Buyer',
      'Country',
      'Destination Port',
      'Style',
      'Pcs',
      'Cartons',
      'Gross Wt (KG)',
      'Net Wt (KG)',
      'CBM',
      'FOB Value USD',
      'Forwarder',
      'B/L Number',
      'FCR Number',
      'Shipping Bill No',
      'EXP Number',
      'Form A Certificate',
      'Vessel/Flight',
      'ETD Dhaka',
      'ETA Dest',
      'Status',
    ];

    const rows = filteredDocs.map((d) => [
      `"${d.invoiceNumber}"`,
      `"${d.poNumber}"`,
      `"${d.buyerName}"`,
      `"${d.buyerCountry}"`,
      `"${d.destinationPort}"`,
      `"${d.exportStyleNumber}"`,
      d.shipmentQuantityPcs,
      d.cartonCount,
      d.grossWeightKg,
      d.netWeightKg,
      d.cbmTotal,
      d.fobTotalAmountUSD,
      `"${d.forwarderName}"`,
      `"${d.blNumber}"`,
      `"${d.fcrNumber}"`,
      `"${d.shippingBillNumber}"`,
      `"${d.expNumber}"`,
      `"${d.countryOfOriginFormA}"`,
      `"${d.vesselFlightName}"`,
      d.etdDhaka,
      d.etaDestination,
      d.status,
    ]);

    const csvContent =
      'data:text/csv;charset=utf-8,' +
      [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `Arina_Shipping_Documents_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    link.remove();
    showNotification('Commercial invoice and shipping schedule exported as CSV.');
  };

  const filteredDocs = docs.filter((d) => {
    if (statusFilter !== 'All' && d.status !== statusFilter) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchInv = d.invoiceNumber.toLowerCase().includes(q);
      const matchPO = d.poNumber.toLowerCase().includes(q);
      const matchBuyer = d.buyerName.toLowerCase().includes(q);
      const matchPort = d.destinationPort.toLowerCase().includes(q);
      const matchBL = d.blNumber.toLowerCase().includes(q);
      if (!matchInv && !matchPO && !matchBuyer && !matchPort && !matchBL) return false;
    }
    return true;
  });

  const totalExportValue = filteredDocs.reduce((acc, d) => acc + d.fobTotalAmountUSD, 0);
  const totalPcs = filteredDocs.reduce((acc, d) => acc + d.shipmentQuantityPcs, 0);

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2.5">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-600 text-white shadow-xs">
                <FileText className="h-5 w-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h1 className="text-xl font-bold tracking-tight text-slate-900">
                    Shipping Documents Repository
                  </h1>
                  <DemoBadge label="EXPORT CUSTOMS CLEARANCE" />
                </div>
                <p className="text-xs text-slate-500">
                  Commercial Invoice, Packing List, Forwarder Cargo Receipt (FCR), Form A (Country of Origin), Export B/L, and Customs Shipping Bill.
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
              <span>Export Shipping Schedule</span>
            </button>

            <button
              onClick={handleOpenNewModal}
              className="inline-flex items-center gap-1.5 rounded-lg bg-teal-600 px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-teal-500 transition-colors"
            >
              <Plus className="h-4 w-4" />
              <span>Generate Commercial Invoice</span>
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

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
            Total FOB Export Value
          </span>
          <div className="flex items-baseline gap-1 mt-1">
            <span className="text-2xl font-black text-slate-900">
              ${totalExportValue.toLocaleString()}
            </span>
            <span className="text-xs font-bold text-teal-600">USD</span>
          </div>
          <p className="text-[10px] text-slate-400 mt-0.5">Across active shipping dossiers</p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
            Total Garment Pieces
          </span>
          <div className="flex items-baseline gap-1 mt-1">
            <span className="text-2xl font-black text-slate-900">{totalPcs.toLocaleString()}</span>
            <span className="text-xs font-semibold text-slate-500">Pcs</span>
          </div>
          <p className="text-[10px] text-slate-400 mt-0.5">Dispatched / in customs buffer</p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
            Chittagong Port Feeder
          </span>
          <div className="flex items-baseline gap-1 mt-1">
            <span className="text-2xl font-black text-slate-900">100%</span>
            <span className="text-xs font-semibold text-emerald-600">On-Time</span>
          </div>
          <p className="text-[10px] text-emerald-600 mt-0.5 font-medium">All vessels verified</p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
            Documents Released
          </span>
          <div className="flex items-baseline gap-1 mt-1">
            <span className="text-2xl font-black text-teal-700">
              {docs.filter((d) => d.status === 'Documents Released').length}
            </span>
            <span className="text-xs font-semibold text-slate-500">
              / {docs.length} Dossiers
            </span>
          </div>
          <p className="text-[10px] text-teal-700 mt-0.5 font-medium">Bank negotiations cleared</p>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-lg">
          <span className="px-2 text-[10px] font-bold text-slate-500 uppercase tracking-wider">
            Status:
          </span>
          {['All', 'Drafting', 'Customs Passed', 'Documents Released', 'Dispatched'].map((st) => (
            <button
              key={st}
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1 rounded text-xs font-semibold transition-all ${
                statusFilter === st
                  ? 'bg-teal-600 text-white shadow-2xs'
                  : 'text-slate-700 hover:bg-slate-200'
              }`}
            >
              {st}
            </button>
          ))}
        </div>

        <div className="relative min-w-[240px]">
          <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search invoice, PO, buyer, B/L..."
            className="w-full rounded-lg border border-slate-200 pl-8 pr-3 py-1.5 text-xs text-slate-800 placeholder-slate-400 focus:border-teal-500 focus:outline-none"
          />
        </div>
      </div>

      {/* Shipping Records Table */}
      <div className="rounded-xl border border-slate-200 bg-white overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-600 uppercase tracking-wider">
              <tr>
                <th className="py-3 px-4">Invoice No & Date</th>
                <th className="py-3 px-4">PO & Buyer</th>
                <th className="py-3 px-4">Destination</th>
                <th className="py-3 px-4">Quantity & CBM</th>
                <th className="py-3 px-4">Gross / Net Wt</th>
                <th className="py-3 px-4 text-teal-800 font-extrabold">FOB Value (USD)</th>
                <th className="py-3 px-4">B/L & FCR Number</th>
                <th className="py-3 px-4">Vessel / ETD</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredDocs.map((doc) => (
                <tr key={doc.id} className="hover:bg-slate-50/80 transition-colors">
                  <td className="py-3 px-4">
                    <span className="font-mono font-bold text-slate-900 block">{doc.invoiceNumber}</span>
                    <span className="text-[11px] text-slate-500">{doc.exportStyleNumber}</span>
                  </td>
                  <td className="py-3 px-4">
                    <span className="font-semibold text-slate-800 block">{doc.buyerName}</span>
                    <span className="font-mono text-[11px] text-slate-500">{doc.poNumber}</span>
                  </td>
                  <td className="py-3 px-4">
                    <span className="font-medium text-slate-800 block">{doc.destinationPort}</span>
                    <span className="text-[10px] text-slate-500">{doc.buyerCountry}</span>
                  </td>
                  <td className="py-3 px-4 font-medium text-slate-700">
                    <div>{doc.shipmentQuantityPcs.toLocaleString()} pcs</div>
                    <div className="text-[11px] text-slate-500 font-mono">{doc.cartonCount} ctns · {doc.cbmTotal} CBM</div>
                  </td>
                  <td className="py-3 px-4 font-mono text-[11px] text-slate-600">
                    <div>{doc.grossWeightKg.toLocaleString()} kg (G)</div>
                    <div className="text-slate-400">{doc.netWeightKg.toLocaleString()} kg (N)</div>
                  </td>
                  <td className="py-3 px-4">
                    <span className="font-extrabold text-teal-700 font-mono text-sm">
                      ${doc.fobTotalAmountUSD.toLocaleString()}
                    </span>
                  </td>
                  <td className="py-3 px-4 font-mono text-[11px] text-slate-600">
                    <div className="text-slate-900 font-bold">{doc.blNumber}</div>
                    <div className="text-slate-400">{doc.forwarderName}</div>
                  </td>
                  <td className="py-3 px-4 text-[11px] text-slate-600">
                    <div className="truncate max-w-[130px] font-medium text-slate-800">{doc.vesselFlightName}</div>
                    <div className="text-teal-700 font-mono">ETD: {doc.etdDhaka}</div>
                  </td>
                  <td className="py-3 px-4">
                    <span
                      className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        doc.status === 'Documents Released'
                          ? 'bg-emerald-100 text-emerald-800'
                          : doc.status === 'Customs Passed'
                          ? 'bg-teal-100 text-teal-800'
                          : 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      {doc.status}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-right">
                    <button
                      onClick={() => setSelectedInvoice(doc)}
                      className="inline-flex items-center gap-1 rounded bg-teal-50 px-2.5 py-1 text-xs font-bold text-teal-800 hover:bg-teal-100 transition-colors border border-teal-200"
                    >
                      <Printer className="h-3.5 w-3.5 text-teal-600" />
                      <span>Invoice / Pack</span>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Commercial Invoice & Packing List Printable Modal */}
      {selectedInvoice && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto p-6 space-y-5 animate-in zoom-in-95">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <FileText className="h-5 w-5 text-teal-600" />
                <h2 className="text-base font-bold text-slate-900">
                  Export Commercial Invoice & Packing Summary
                </h2>
              </div>
              <button
                onClick={() => setSelectedInvoice(null)}
                className="text-slate-400 hover:text-slate-700 p-1 rounded-md"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="border border-slate-300 rounded-xl p-5 bg-white space-y-4 text-xs font-sans">
              {/* Invoice Letterhead */}
              <div className="flex justify-between items-start border-b-2 border-slate-800 pb-4">
                <div>
                  <h3 className="font-extrabold text-slate-900 text-base">ARINA GLOBAL SOURCING CO.</h3>
                  <p className="text-[11px] text-slate-600">Ashulia & Gazipur Units • DEPZ Savar, Dhaka, Bangladesh</p>
                  <p className="text-[10px] text-slate-500 font-mono">BGMEA Member #4821 • Trade License #TR-88219</p>
                </div>
                <div className="text-right">
                  <span className="font-bold text-xs uppercase text-teal-800 tracking-wider block">COMMERCIAL INVOICE</span>
                  <span className="font-mono font-bold text-slate-900 text-sm">{selectedInvoice.invoiceNumber}</span>
                  <p className="text-[10px] text-slate-500">Date: {selectedInvoice.etdDhaka}</p>
                </div>
              </div>

              {/* Parties */}
              <div className="grid grid-cols-2 gap-4 border-b border-slate-200 pb-3">
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase block">Consignee / Buyer:</span>
                  <p className="font-bold text-slate-900">{selectedInvoice.buyerName}</p>
                  <p className="text-slate-600">{selectedInvoice.destinationPort}, {selectedInvoice.buyerCountry}</p>
                  <p className="font-mono text-[11px] text-slate-500">PO Ref: {selectedInvoice.poNumber}</p>
                </div>
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase block">Shipping & Customs:</span>
                  <p><span className="text-slate-500">B/L Number:</span> <span className="font-mono font-bold">{selectedInvoice.blNumber}</span></p>
                  <p><span className="text-slate-500">Shipping Bill:</span> <span className="font-mono">{selectedInvoice.shippingBillNumber}</span></p>
                  <p><span className="text-slate-500">EXP Number:</span> <span className="font-mono">{selectedInvoice.expNumber}</span></p>
                  <p><span className="text-slate-500">Form A (GSP):</span> <span className="font-mono font-bold text-teal-700">{selectedInvoice.countryOfOriginFormA}</span></p>
                </div>
              </div>

              {/* Table of Goods */}
              <div className="border border-slate-200 rounded-lg overflow-hidden">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-100 border-b border-slate-200 font-bold text-slate-700">
                    <tr>
                      <th className="p-2">Item Description</th>
                      <th className="p-2 text-center">Cartons</th>
                      <th className="p-2 text-right">Quantity</th>
                      <th className="p-2 text-right">Unit Price</th>
                      <th className="p-2 text-right">Total USD</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td className="p-2">
                        <div className="font-bold text-slate-900">{selectedInvoice.exportStyleNumber}</div>
                        <div className="text-[10px] text-slate-500">100% Cotton Apparels · Made in Bangladesh</div>
                      </td>
                      <td className="p-2 text-center font-mono">{selectedInvoice.cartonCount}</td>
                      <td className="p-2 text-right font-mono font-bold">{selectedInvoice.shipmentQuantityPcs.toLocaleString()} Pcs</td>
                      <td className="p-2 text-right font-mono">${(selectedInvoice.fobTotalAmountUSD / selectedInvoice.shipmentQuantityPcs).toFixed(2)}</td>
                      <td className="p-2 text-right font-mono font-black text-slate-900">${selectedInvoice.fobTotalAmountUSD.toLocaleString()}</td>
                    </tr>
                  </tbody>
                  <tfoot className="bg-slate-50 font-bold border-t border-slate-200">
                    <tr>
                      <td className="p-2">TOTAL FOB (CHITTAGONG)</td>
                      <td className="p-2 text-center font-mono">{selectedInvoice.cartonCount} CTNS</td>
                      <td className="p-2 text-right font-mono">{selectedInvoice.shipmentQuantityPcs.toLocaleString()} PCS</td>
                      <td></td>
                      <td className="p-2 text-right font-mono font-black text-teal-800 text-sm">
                        ${selectedInvoice.fobTotalAmountUSD.toLocaleString()} USD
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>

              {/* Weights and CBM */}
              <div className="grid grid-cols-3 gap-2 bg-slate-50 p-3 rounded-lg border border-slate-200 text-center">
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">Gross Weight</span>
                  <span className="font-mono font-bold text-slate-900">{selectedInvoice.grossWeightKg.toLocaleString()} KG</span>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">Net Weight</span>
                  <span className="font-mono font-bold text-slate-900">{selectedInvoice.netWeightKg.toLocaleString()} KG</span>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">Total Volume</span>
                  <span className="font-mono font-bold text-slate-900">{selectedInvoice.cbmTotal} CBM</span>
                </div>
              </div>

              {/* Declaration */}
              <div className="pt-2 text-[10px] text-slate-500 leading-relaxed border-t border-slate-200">
                We hereby certify that this invoice shows the actual price of the goods described, that no other invoice has been or will be issued, and that all particulars are true and correct. Country of Origin: Bangladesh.
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                <Printer className="h-4 w-4" />
                <span>Print Invoice</span>
              </button>
              <button
                onClick={() => setSelectedInvoice(null)}
                className="rounded-lg bg-teal-600 px-5 py-2 text-xs font-bold text-white hover:bg-teal-500"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}

      {/* New Invoice Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-xl max-h-[90vh] overflow-y-auto p-6 space-y-4 animate-in zoom-in-95">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="text-base font-bold text-slate-900">Create Export Shipping Invoice</h2>
              <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-slate-700">
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveForm} className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Invoice Number</label>
                  <input
                    type="text"
                    value={formData.invoiceNumber}
                    onChange={(e) => setFormData({ ...formData, invoiceNumber: e.target.value })}
                    required
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-slate-900 font-mono focus:border-teal-500 focus:outline-none"
                  />
                </div>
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
              </div>

              <div className="grid grid-cols-2 gap-3">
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
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Destination Port & Country</label>
                  <input
                    type="text"
                    value={formData.destinationPort}
                    onChange={(e) => setFormData({ ...formData, destinationPort: e.target.value })}
                    required
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-slate-900 focus:border-teal-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Shipment Pcs</label>
                  <input
                    type="number"
                    value={formData.shipmentQuantityPcs}
                    onChange={(e) => setFormData({ ...formData, shipmentQuantityPcs: parseInt(e.target.value) || 0 })}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-slate-900 focus:border-teal-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Carton Count</label>
                  <input
                    type="number"
                    value={formData.cartonCount}
                    onChange={(e) => setFormData({ ...formData, cartonCount: parseInt(e.target.value) || 0 })}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-slate-900 focus:border-teal-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">FOB Total USD</label>
                  <input
                    type="number"
                    value={formData.fobTotalAmountUSD}
                    onChange={(e) => setFormData({ ...formData, fobTotalAmountUSD: parseFloat(e.target.value) || 0 })}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-slate-900 font-bold focus:border-teal-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Gross Wt (KG)</label>
                  <input
                    type="number"
                    value={formData.grossWeightKg}
                    onChange={(e) => setFormData({ ...formData, grossWeightKg: parseFloat(e.target.value) || 0 })}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-slate-900 focus:border-teal-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Net Wt (KG)</label>
                  <input
                    type="number"
                    value={formData.netWeightKg}
                    onChange={(e) => setFormData({ ...formData, netWeightKg: parseFloat(e.target.value) || 0 })}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-slate-900 focus:border-teal-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">CBM</label>
                  <input
                    type="number"
                    step="0.1"
                    value={formData.cbmTotal}
                    onChange={(e) => setFormData({ ...formData, cbmTotal: parseFloat(e.target.value) || 0 })}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-slate-900 focus:border-teal-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">B/L Number</label>
                  <input
                    type="text"
                    value={formData.blNumber}
                    onChange={(e) => setFormData({ ...formData, blNumber: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-slate-900 font-mono focus:border-teal-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Vessel / Carrier</label>
                  <input
                    type="text"
                    value={formData.vesselFlightName}
                    onChange={(e) => setFormData({ ...formData, vesselFlightName: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-slate-900 focus:border-teal-500 focus:outline-none"
                  />
                </div>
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
                  Save Invoice
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
