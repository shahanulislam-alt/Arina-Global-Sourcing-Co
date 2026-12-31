import React, { useState } from 'react';
import { useFormDraft } from '../../hooks/useKeptWork';
import {
  Layers,
  Search,
  Plus,
  Filter,
  DollarSign,
  Building2,
  Ruler,
  ShieldCheck,
  Download,
  Edit,
  CheckCircle2,
  Sparkles,
  ExternalLink,
  ChevronDown,
  X,
  FileSpreadsheet,
  Archive,
  RotateCcw,
} from 'lucide-react';
import { FabricLibraryItem } from '../../types';
import { DemoBadge } from '../common/DemoBadge';

const INITIAL_FABRICS: FabricLibraryItem[] = [
  {
    id: 'fab-01',
    fabricCode: 'FAB-SJ-180',
    fabricName: '100% Combed BCI Cotton Single Jersey',
    composition: '100% BCI Combed Cotton',
    fabricType: 'Knit',
    weightGsm: 180,
    cuttableWidthInch: 60,
    totalWidthInch: 62,
    finishType: 'Bio-Polished & Peach Soft Finish',
    pricePerKgOrMtrUSD: 5.20,
    unit: 'KG',
    leadTimeDays: 15,
    supplierName: 'Square Textiles & Fabrics Ltd.',
    supplierOrigin: 'Gazipur, Bangladesh',
    certifications: ['OEKO-TEX Standard 100', 'BCI Cotton', 'GOTS'],
    inStockQty: 3200,
    notes: 'Premium high-density ring-spun cotton. Low spirality (< 3.0%), wash shrinkage < 4.0%. Ideal for European fashion retail t-shirts.',
  },
  {
    id: 'fab-02',
    fabricCode: 'FAB-PQ-220',
    fabricName: '60/40 CVC Honeycomb Pique Polo Fabric',
    composition: '60% Cotton, 40% Polyester',
    fabricType: 'Knit',
    weightGsm: 220,
    cuttableWidthInch: 62,
    totalWidthInch: 64,
    finishType: 'Silicone Softener & Anti-Pilling Finish',
    pricePerKgOrMtrUSD: 4.85,
    unit: 'KG',
    leadTimeDays: 14,
    supplierName: 'Beximco Industrial Park',
    supplierOrigin: 'Kashimpur, Gazipur',
    certifications: ['OEKO-TEX Standard 100', 'ISO 9001', 'Sedex SMETA'],
    inStockQty: 4800,
    notes: 'Dimensionally stable honeycomb structure for classic polo shirts. Colorfastness to washing Grade 4-5.',
  },
  {
    id: 'fab-03',
    fabricCode: 'FAB-FT-280',
    fabricName: '95/5 Cotton Spandex French Terry Loopback',
    composition: '95% Combed Cotton, 5% Elastane',
    fabricType: 'Knit',
    weightGsm: 280,
    cuttableWidthInch: 58,
    totalWidthInch: 60,
    finishType: 'Enzyme Washed & Carbonized Looped Back',
    pricePerKgOrMtrUSD: 6.40,
    unit: 'KG',
    leadTimeDays: 18,
    supplierName: 'Envoy Textiles & Knitting Mills',
    supplierOrigin: 'Mymensingh, Bangladesh',
    certifications: ['GOTS', 'OEKO-TEX Step', 'ZDHC Level 3'],
    inStockQty: 2500,
    notes: 'Heavyweight cozy unbrushed loops for mid-layer crewneck sweatshirts and casual joggers.',
  },
  {
    id: 'fab-04',
    fabricCode: 'FAB-TW-260',
    fabricName: '3/1 Right-Hand Heavy Twill Chino',
    composition: '100% Cotton Combed',
    fabricType: 'Woven',
    weightGsm: 260,
    cuttableWidthInch: 58,
    totalWidthInch: 60,
    finishType: 'Mercerized & Reactive Dyed Continuous Finish',
    pricePerKgOrMtrUSD: 3.40,
    unit: 'MTR',
    leadTimeDays: 22,
    supplierName: 'Ha-Meem Woven Mills Ltd.',
    supplierOrigin: 'Tongi, Gazipur',
    certifications: ['OEKO-TEX Standard 100', 'WRAP Gold', 'HIGG Index'],
    inStockQty: 6500,
    notes: 'Crisp durable handfeel for workwear cargo trousers and casual overshirts. Tensile strength > 750 N.',
  },
  {
    id: 'fab-05',
    fabricCode: 'FAB-POP-115',
    fabricName: '100% Lenzing Ecovero Viscose Poplin',
    composition: '100% Lenzing EcoVero Viscose',
    fabricType: 'Woven',
    weightGsm: 115,
    cuttableWidthInch: 56,
    totalWidthInch: 58,
    finishType: 'Silk Finish & Soft Drape Wash',
    pricePerKgOrMtrUSD: 2.95,
    unit: 'MTR',
    leadTimeDays: 20,
    supplierName: 'Shasha Denims & Woven Mills',
    supplierOrigin: 'DEPZ, Dhaka',
    certifications: ['FSC Certified', 'EU Ecolabel', 'OEKO-TEX 100'],
    inStockQty: 4100,
    notes: 'Ultra-fluid drape for ladies resort shirts and summer dresses. Breathable cooling handfeel.',
  },
  {
    id: 'fab-06',
    fabricCode: 'FAB-RIB-240',
    fabricName: '2x2 Rib Collar & Hem Fabric with Lycra',
    composition: '95% Cotton, 5% Lycra',
    fabricType: 'Knit',
    weightGsm: 240,
    cuttableWidthInch: 42,
    totalWidthInch: 44,
    finishType: 'Compacted Tubular Tubular Cut',
    pricePerKgOrMtrUSD: 6.80,
    unit: 'KG',
    leadTimeDays: 10,
    supplierName: 'DBL Group (Matin Spinning & Dyeing)',
    supplierOrigin: 'Kashimpur, Gazipur',
    certifications: ['OEKO-TEX Standard 100', 'GOTS'],
    inStockQty: 1800,
    notes: 'High recovery modulus (elastic recovery > 96%). Used for collar trims, bottom hems, and sleeve cuffs.',
  },
];

export const FabricLibrary: React.FC = () => {
  const [fabrics, setFabrics] = useState<FabricLibraryItem[]>(() => {
    try {
      const saved = localStorage.getItem('arina_fabric_library_v1');
      return saved ? JSON.parse(saved) : INITIAL_FABRICS;
    } catch {
      return INITIAL_FABRICS;
    }
  });

  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<string>('All');
  const [archiveFilter, setArchiveFilter] = useState<'Active' | 'Archived' | 'All'>('Active');
  const [selectedFabric, setSelectedFabric] = useState<FabricLibraryItem | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<'create' | 'edit'>('create');

  // Form State
  const [formData, setFormData] = useState<Partial<FabricLibraryItem>>({
    fabricCode: '',
    fabricName: '',
    composition: '',
    fabricType: 'Knit',
    weightGsm: 180,
    cuttableWidthInch: 60,
    totalWidthInch: 62,
    finishType: 'Bio-Polish Soft Finish',
    pricePerKgOrMtrUSD: 5.00,
    unit: 'KG',
    leadTimeDays: 15,
    supplierName: '',
    supplierOrigin: 'Gazipur, Bangladesh',
    certifications: ['OEKO-TEX Standard 100'],
    inStockQty: 1000,
    notes: '',
    priceCurrency: 'USD',
    minimumOrderQuantity: 0,
    shrinkageLengthPct: 0,
    shrinkageWidthPct: 0,
    swatchImageDataUrl: '',
  });

  const saveToStorage = (updated: FabricLibraryItem[]) => {
    setFabrics(updated);
    try {
      localStorage.setItem('arina_fabric_library_v1', JSON.stringify(updated));
    } catch (e) {
      console.warn('Failed to save fabric library to localStorage', e);
    }
  };

  const filteredFabrics = fabrics.filter((f) => {
    if (archiveFilter === 'Active' && f.isArchived) return false;
    if (archiveFilter === 'Archived' && !f.isArchived) return false;
    if (typeFilter !== 'All' && f.fabricType !== typeFilter) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchName = f.fabricName.toLowerCase().includes(q);
      const matchComp = f.composition.toLowerCase().includes(q);
      const matchCode = f.fabricCode.toLowerCase().includes(q);
      const matchSupp = f.supplierName.toLowerCase().includes(q);
      if (!matchName && !matchComp && !matchCode && !matchSupp) return false;
    }
    return true;
  });

  useFormDraft('fabric-form', isModalOpen, { modalMode, formData },
    (d) => { setModalMode(d.modalMode); setFormData(d.formData); setIsModalOpen(true); },
    (d) => fabrics.find((f) => f.id === d.formData.id));

  const handleOpenCreate = () => {
    setFormData({
      fabricCode: `FAB-NEW-${Math.floor(100 + Math.random() * 900)}`,
      fabricName: '',
      composition: '100% Cotton',
      fabricType: 'Knit',
      weightGsm: 180,
      cuttableWidthInch: 60,
      totalWidthInch: 62,
      finishType: 'Bio-Polished Finish',
      pricePerKgOrMtrUSD: 5.25,
      unit: 'KG',
      leadTimeDays: 14,
      supplierName: 'Square Textiles Ltd.',
      supplierOrigin: 'Gazipur, Bangladesh',
      certifications: ['OEKO-TEX Standard 100', 'BCI Cotton'],
      inStockQty: 1500,
      notes: '',
      priceCurrency: 'USD',
      minimumOrderQuantity: 0,
      shrinkageLengthPct: 0,
      shrinkageWidthPct: 0,
      swatchImageDataUrl: '',
    });
    setModalMode('create');
    setIsModalOpen(true);
  };

  const handleOpenEdit = (item: FabricLibraryItem, e: React.MouseEvent) => {
    e.stopPropagation();
    setFormData({ ...item });
    setModalMode('edit');
    setIsModalOpen(true);
  };

  const handleDelete = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const item = fabrics.find((f) => f.id === id);
    if (item && window.confirm(`Archive "${item.fabricName}"? The fabric record will be kept.`)) {
      const updated = fabrics.map((f) => f.id === id ? { ...f, isArchived: true, updatedAt: new Date().toISOString() } : f);
      saveToStorage(updated);
      if (selectedFabric?.id === id) setSelectedFabric(null);
    }
  };

  const handleRestore = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    saveToStorage(fabrics.map((f) => f.id === id ? { ...f, isArchived: false, updatedAt: new Date().toISOString() } : f));
  };

  const handleSwatchUpload = (file?: File) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) { alert('Choose an image file for the fabric swatch.'); return; }
    if (file.size > 600 * 1024) { alert('Keep swatch images under 600 KB to fit browser storage.'); return; }
    const reader = new FileReader();
    reader.onload = () => setFormData((current) => ({ ...current, swatchImageDataUrl: String(reader.result || '') }));
    reader.onerror = () => alert('Could not read this swatch image.');
    reader.readAsDataURL(file);
  };

  const handleSaveForm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.fabricCode?.trim() || !formData.fabricName?.trim() || !formData.composition?.trim()) {
      alert('Please fill in Fabric Code, Name, and Composition.');
      return;
    }
    if (!Number.isFinite(Number(formData.pricePerKgOrMtrUSD)) || Number(formData.pricePerKgOrMtrUSD) < 0) { alert('Enter a valid price and selected price unit.'); return; }

    if (modalMode === 'create') {
      const newItem: FabricLibraryItem = {
        id: `fab-${Date.now()}`,
        fabricCode: formData.fabricCode || `FAB-${Math.floor(100 + Math.random() * 900)}`,
        fabricName: formData.fabricName || '',
        composition: formData.composition || '',
        fabricType: formData.fabricType || 'Knit',
        weightGsm: Number(formData.weightGsm) || 180,
        cuttableWidthInch: Number(formData.cuttableWidthInch) || 60,
        totalWidthInch: Number(formData.totalWidthInch) || 62,
        finishType: formData.finishType || 'Standard Wash',
        pricePerKgOrMtrUSD: Number(formData.pricePerKgOrMtrUSD ?? 0),
        unit: formData.unit || 'KG',
        leadTimeDays: Number(formData.leadTimeDays) || 14,
        supplierName: formData.supplierName || 'Nominated Mill',
        supplierOrigin: formData.supplierOrigin || 'Dhaka, Bangladesh',
        certifications: formData.certifications || ['OEKO-TEX Standard 100'],
        inStockQty: Number(formData.inStockQty) || 0,
        notes: formData.notes || '',
        priceCurrency: formData.priceCurrency || 'USD',
        minimumOrderQuantity: Number(formData.minimumOrderQuantity || 0),
        shrinkageLengthPct: Number(formData.shrinkageLengthPct || 0),
        shrinkageWidthPct: Number(formData.shrinkageWidthPct || 0),
        swatchImageDataUrl: formData.swatchImageDataUrl || '',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        isArchived: false,
      };
      saveToStorage([newItem, ...fabrics]);
    } else {
      const updated = fabrics.map((f) =>
        f.id === formData.id ? ({ ...f, ...formData, updatedAt: new Date().toISOString() } as FabricLibraryItem) : f
      );
      saveToStorage(updated);
      if (selectedFabric?.id === formData.id) {
        setSelectedFabric({ ...selectedFabric, ...formData } as FabricLibraryItem);
      }
    }
    setIsModalOpen(false);
  };

  const exportCSV = () => {
    const headers = ['Fabric Code', 'Fabric Name', 'Composition', 'Type', 'GSM', 'Cuttable Width', 'Price', 'Currency', 'Price Unit', 'Supplier', 'Origin'];
    const rows = filteredFabrics.map(f => [
      f.fabricCode,
      `"${f.fabricName}"`,
      `"${f.composition}"`,
      f.fabricType,
      f.weightGsm,
      `${f.cuttableWidthInch}"`,
      f.pricePerKgOrMtrUSD.toFixed(2),
      f.priceCurrency || 'USD',
      f.unit,
      `"${f.supplierName}"`,
      `"${f.supplierOrigin}"`
    ]);
    const csvContent = "data:text/csv;charset=utf-8," + [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
    const link = document.createElement('a');
    link.setAttribute('href', encodeURI(csvContent));
    link.setAttribute('download', 'Arina_Global_Fabrics_Library.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-teal-600 text-white shadow-xs">
              <Layers className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl font-bold tracking-tight text-slate-900">
                  Fabrics Library
                </h1>
                <DemoBadge label="MILL CERTIFIED · CUTTABLE WIDTH SPECS" />
              </div>
              <p className="text-xs text-slate-500">
                Fabric specifications, swatches, supplier details, and explicit price units for export sourcing.
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={exportCSV}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors shadow-2xs"
          >
            <Download className="h-3.5 w-3.5 text-slate-500" />
            <span>Export CSV</span>
          </button>
          <button
            onClick={handleOpenCreate}
            className="inline-flex items-center gap-1.5 rounded-lg bg-teal-600 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-teal-700 transition-colors shadow-xs"
          >
            <Plus className="h-4 w-4" />
            <span>Add Fabric Spec</span>
          </button>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-white p-3 rounded-xl border border-slate-200 shadow-2xs">
        <div className="relative w-full sm:w-80">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search fabric name, composition, supplier..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full rounded-lg border border-slate-200 pl-9 pr-3 py-1.5 text-xs text-slate-800 placeholder-slate-400 focus:border-teal-500 focus:outline-none focus:ring-1 focus:ring-teal-500"
          />
        </div>

        <div className="flex items-center gap-1.5 self-start sm:self-auto overflow-x-auto w-full sm:w-auto">
          {['All', 'Knit', 'Woven', 'Sweater Knit', 'Denim'].map((cat) => (
            <button
              key={cat}
              onClick={() => setTypeFilter(cat)}
              className={`rounded-lg px-3 py-1 text-xs font-semibold transition-colors shrink-0 ${
                typeFilter === cat
                  ? 'bg-teal-600 text-white shadow-2xs'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {cat}
            </button>
          ))}
          <select value={archiveFilter} onChange={(e) => setArchiveFilter(e.target.value as typeof archiveFilter)} className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs text-slate-700">
            <option value="Active">Active</option><option value="Archived">Archived</option><option value="All">All records</option>
          </select>
        </div>
      </div>

      {/* Fabric Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredFabrics.map((fabric) => (
          <div
            key={fabric.id}
            onClick={() => setSelectedFabric(fabric)}
            className={`rounded-xl border bg-white p-4 shadow-2xs hover:shadow-md transition-all cursor-pointer flex flex-col justify-between ${
              selectedFabric?.id === fabric.id
                ? 'border-teal-600 ring-2 ring-teal-500/20'
                : 'border-slate-200 hover:border-slate-300'
            }`}
          >
            <div>
              {/* Header Badges */}
              <div className="flex items-center justify-between border-b border-slate-100 pb-2 mb-3">
                <div className="flex items-center gap-1.5">
                  <span className="font-mono text-xs font-bold text-teal-700 bg-teal-50 border border-teal-200/60 px-2 py-0.5 rounded">
                    {fabric.fabricCode}
                  </span>
                  <span className="rounded bg-slate-100 text-slate-700 px-2 py-0.5 text-[10px] font-bold">
                    {fabric.fabricType}
                  </span>
                  {fabric.isArchived && <span className="rounded bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800">Archived</span>}
                </div>
                <div className="flex items-center gap-1">
                  <button
                    onClick={(e) => handleOpenEdit(fabric, e)}
                    className="p-1 rounded text-slate-400 hover:text-slate-700 hover:bg-slate-100"
                    title="Edit Fabric"
                  >
                    <Edit className="h-3.5 w-3.5" />
                  </button>
                  {fabric.isArchived ? <button onClick={(e) => handleRestore(fabric.id, e)} className="p-1 rounded text-slate-400 hover:text-emerald-700 hover:bg-emerald-50" title="Restore fabric"><RotateCcw className="h-3.5 w-3.5" /></button> : <button onClick={(e) => handleDelete(fabric.id, e)} className="p-1 rounded text-slate-400 hover:text-amber-700 hover:bg-amber-50" title="Archive fabric"><Archive className="h-3.5 w-3.5" /></button>}
                </div>
              </div>

              {fabric.swatchImageDataUrl && <img src={fabric.swatchImageDataUrl} alt={`${fabric.fabricName} swatch`} className="mb-3 h-28 w-full rounded-lg border border-slate-200 object-cover" />}

              {/* Title & Composition */}
              <h3 className="font-bold text-sm text-slate-900 tracking-tight leading-snug">
                {fabric.fabricName}
              </h3>
              <p className="text-xs text-slate-600 mt-1 font-medium">
                {fabric.composition}
              </p>

              {/* Key Technical Grid */}
              <div className="grid grid-cols-2 gap-2 mt-3 p-2.5 bg-slate-50/80 rounded-lg text-xs">
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">Cuttable Width</span>
                  <span className="font-mono font-bold text-slate-900 flex items-center gap-1">
                    <Ruler className="h-3 w-3 text-teal-600" />
                    {fabric.cuttableWidthInch}" ({fabric.totalWidthInch}" total)
                  </span>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">Weight / GSM</span>
                  <span className="font-mono font-bold text-slate-900">
                    {fabric.weightGsm} GSM
                  </span>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">Unit FOB Price</span>
                  <span className="font-mono font-bold text-emerald-700 flex items-center gap-0.5">
                    <DollarSign className="h-3 w-3 text-emerald-600" />
                    {fabric.priceCurrency || 'USD'} {fabric.pricePerKgOrMtrUSD.toFixed(2)} / {fabric.unit}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">Lead Time</span>
                  <span className="font-mono text-slate-800">
                    {fabric.leadTimeDays} days
                  </span>
                </div>
              </div>

              {/* Mill Supplier */}
              <div className="mt-3 flex items-start gap-1.5 text-xs text-slate-700">
                <Building2 className="h-3.5 w-3.5 text-slate-400 shrink-0 mt-0.5" />
                <div className="truncate">
                  <span className="font-bold text-slate-900">{fabric.supplierName}</span>
                  <span className="text-[11px] text-slate-500 block truncate">{fabric.supplierOrigin}</span>
                </div>
              </div>
            </div>

            {/* Certifications badges */}
            <div className="pt-3 border-t border-slate-100 mt-3 flex flex-wrap gap-1">
              {fabric.certifications.map((cert) => (
                <span
                  key={cert}
                  className="rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200/60 px-2 py-0.2 text-[9px] font-bold flex items-center gap-1"
                >
                  <ShieldCheck className="h-2.5 w-2.5 text-emerald-600" />
                  {cert}
                </span>
              ))}
            </div>
          </div>
        ))}
      </div>

      {/* Selected Fabric Detail Modal */}
      {selectedFabric && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
          <div className="w-full max-w-2xl rounded-2xl bg-white shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[90vh]">
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4 bg-slate-50 shrink-0">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-teal-600 text-white font-mono font-bold">
                  {selectedFabric.fabricType.slice(0, 2).toUpperCase()}
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">{selectedFabric.fabricName}</h3>
                  <p className="text-xs font-mono text-slate-500">
                    Code: {selectedFabric.fabricCode} · {selectedFabric.composition}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setSelectedFabric(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-200 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-4 text-xs">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="rounded-lg bg-slate-50 p-3 border border-slate-200">
                  <span className="text-[10px] text-slate-400 uppercase block font-bold">Weight</span>
                  <span className="text-sm font-bold font-mono text-slate-900">{selectedFabric.weightGsm} GSM</span>
                </div>
                <div className="rounded-lg bg-slate-50 p-3 border border-slate-200">
                  <span className="text-[10px] text-slate-400 uppercase block font-bold">Cuttable Width</span>
                  <span className="text-sm font-bold font-mono text-slate-900">{selectedFabric.cuttableWidthInch} Inches</span>
                </div>
                <div className="rounded-lg bg-slate-50 p-3 border border-slate-200">
                  <span className="text-[10px] text-slate-400 uppercase block font-bold">Unit Price</span>
                  <span className="text-sm font-bold font-mono text-emerald-700">{selectedFabric.priceCurrency || 'USD'} {selectedFabric.pricePerKgOrMtrUSD.toFixed(2)} / {selectedFabric.unit}</span>
                </div>
                <div className="rounded-lg bg-slate-50 p-3 border border-slate-200">
                  <span className="text-[10px] text-slate-400 uppercase block font-bold">Mill Lead Time</span>
                  <span className="text-sm font-bold font-mono text-slate-900">{selectedFabric.leadTimeDays} Days</span>
                </div>
              </div>

              <div className="rounded-lg border border-slate-200 p-3.5 space-y-2">
                <h4 className="font-bold text-slate-900 uppercase text-[11px] tracking-wider">Mill Supplier Details</h4>
                <div className="flex items-center justify-between">
                  <span className="text-slate-600">Company:</span>
                  <span className="font-bold text-slate-900">{selectedFabric.supplierName}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-600">Facility Location:</span>
                  <span className="font-medium text-slate-800">{selectedFabric.supplierOrigin}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-600">Available Floor Stock:</span>
                  <span className="font-mono font-bold text-teal-700">{selectedFabric.inStockQty.toLocaleString()} {selectedFabric.unit}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-600">Finishing Specification:</span>
                  <span className="font-medium text-slate-800">{selectedFabric.finishType}</span>
                </div>
              </div>

              <div className="space-y-1.5">
                <h4 className="font-bold text-slate-900 uppercase text-[11px] tracking-wider">Technical Merchandising Notes</h4>
                <p className="text-slate-700 bg-slate-50 p-3 rounded-lg border border-slate-200 leading-relaxed font-sans">
                  {selectedFabric.notes}
                </p>
              </div>

              <div>
                <h4 className="font-bold text-slate-900 uppercase text-[11px] tracking-wider mb-2">Compliance & Sustainability Certifications</h4>
                <div className="flex flex-wrap gap-2">
                  {selectedFabric.certifications.map((c) => (
                    <span key={c} className="rounded-md bg-emerald-50 border border-emerald-200 px-3 py-1 font-bold text-emerald-800 text-xs flex items-center gap-1.5">
                      <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
                      {c}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 border-t border-slate-200 px-6 py-3 bg-slate-50 shrink-0">
              <button
                onClick={() => setSelectedFabric(null)}
                className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add / Edit Fabric Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
          <div className="w-full max-w-xl rounded-2xl bg-white shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[90vh]">
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4 bg-slate-50 shrink-0">
              <h3 className="text-base font-bold text-slate-900">
                {modalMode === 'create' ? 'Add New Fabric Specification' : 'Edit Fabric Specification'}
              </h3>
              <button onClick={() => setIsModalOpen(false)} className="rounded-lg p-1 text-slate-400 hover:bg-slate-200">
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveForm} className="p-6 overflow-y-auto space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">Fabric Code *</label>
                  <input
                    type="text"
                    value={formData.fabricCode}
                    onChange={(e) => setFormData({ ...formData, fabricCode: e.target.value })}
                    className="w-full rounded border border-slate-300 p-2 font-mono font-bold"
                    required
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">Fabric Type</label>
                  <select
                    value={formData.fabricType}
                    onChange={(e) => setFormData({ ...formData, fabricType: e.target.value as any })}
                    className="w-full rounded border border-slate-300 p-2 font-medium"
                  >
                    <option value="Knit">Knit</option>
                    <option value="Woven">Woven</option>
                    <option value="Sweater Knit">Sweater Knit</option>
                    <option value="Denim">Denim</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">Fabric Commercial Name *</label>
                <input
                  type="text"
                  value={formData.fabricName}
                  onChange={(e) => setFormData({ ...formData, fabricName: e.target.value })}
                  placeholder="e.g. 100% Combed BCI Cotton Single Jersey"
                  className="w-full rounded border border-slate-300 p-2"
                  required
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">Fiber Composition *</label>
                <input
                  type="text"
                  value={formData.composition}
                  onChange={(e) => setFormData({ ...formData, composition: e.target.value })}
                  placeholder="e.g. 95% Cotton, 5% Elastane"
                  className="w-full rounded border border-slate-300 p-2"
                  required
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">Weight (GSM)</label>
                  <input
                    type="number"
                    value={formData.weightGsm}
                    onChange={(e) => setFormData({ ...formData, weightGsm: Number(e.target.value) })}
                    className="w-full rounded border border-slate-300 p-2 font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">Cuttable Width (Inch)</label>
                  <input
                    type="number"
                    value={formData.cuttableWidthInch}
                    onChange={(e) => setFormData({ ...formData, cuttableWidthInch: Number(e.target.value) })}
                    className="w-full rounded border border-slate-300 p-2 font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">Unit Price</label>
                  <input
                    type="number"
                    step="0.05"
                    value={formData.pricePerKgOrMtrUSD}
                    onChange={(e) => setFormData({ ...formData, pricePerKgOrMtrUSD: Number(e.target.value) })}
                    className="w-full rounded border border-slate-300 p-2 font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-4 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">Currency</label>
                  <select value={formData.priceCurrency || 'USD'} onChange={(e) => setFormData({ ...formData, priceCurrency: e.target.value })} className="w-full rounded border border-slate-300 p-2">
                    {['USD', 'EUR', 'GBP', 'BDT', 'CNY', 'Other'].map((currency) => <option key={currency}>{currency}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">Price Unit</label>
                  <select value={formData.unit || 'KG'} onChange={(e) => setFormData({ ...formData, unit: e.target.value as FabricLibraryItem['unit'] })} className="w-full rounded border border-slate-300 p-2">
                    <option value="KG">Per KG</option><option value="MTR">Per metre</option><option value="YDS">Per yard</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">MOQ</label>
                  <input type="number" min="0" value={formData.minimumOrderQuantity ?? 0} onChange={(e) => setFormData({ ...formData, minimumOrderQuantity: Number(e.target.value) })} className="w-full rounded border border-slate-300 p-2" />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">Lead Time (days)</label>
                  <input type="number" min="0" value={formData.leadTimeDays ?? 0} onChange={(e) => setFormData({ ...formData, leadTimeDays: Number(e.target.value) })} className="w-full rounded border border-slate-300 p-2" />
                </div>
              </div>
              <p className="text-[10px] text-amber-700">Prices stay in the selected currency and unit. No KG, metre, or yard conversion is applied automatically.</p>

              <div className="grid grid-cols-2 gap-3">
                <div><label className="block text-[11px] font-bold text-slate-700 mb-1">Length Shrinkage (%)</label><input type="number" min="0" step="0.1" value={formData.shrinkageLengthPct ?? 0} onChange={(e) => setFormData({ ...formData, shrinkageLengthPct: Number(e.target.value) })} className="w-full rounded border border-slate-300 p-2" /></div>
                <div><label className="block text-[11px] font-bold text-slate-700 mb-1">Width Shrinkage (%)</label><input type="number" min="0" step="0.1" value={formData.shrinkageWidthPct ?? 0} onChange={(e) => setFormData({ ...formData, shrinkageWidthPct: Number(e.target.value) })} className="w-full rounded border border-slate-300 p-2" /></div>
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">Fabric Swatch Image (max 600 KB)</label>
                <input type="file" accept="image/*" onChange={(e) => handleSwatchUpload(e.target.files?.[0])} className="w-full rounded border border-slate-300 p-2" />
                {formData.swatchImageDataUrl && <div className="mt-2 flex items-center gap-3"><img src={formData.swatchImageDataUrl} alt="Fabric swatch preview" className="h-16 w-20 rounded border object-cover" /><button type="button" onClick={() => setFormData({ ...formData, swatchImageDataUrl: '' })} className="text-xs text-rose-700 underline">Remove swatch</button></div>}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">Nominated Mill Supplier</label>
                  <input
                    type="text"
                    value={formData.supplierName}
                    onChange={(e) => setFormData({ ...formData, supplierName: e.target.value })}
                    placeholder="e.g. Square Textiles Ltd."
                    className="w-full rounded border border-slate-300 p-2"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">Mill Location</label>
                  <input
                    type="text"
                    value={formData.supplierOrigin}
                    onChange={(e) => setFormData({ ...formData, supplierOrigin: e.target.value })}
                    placeholder="e.g. Gazipur, Bangladesh"
                    className="w-full rounded border border-slate-300 p-2"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">Technical Notes</label>
                <textarea
                  rows={3}
                  value={formData.notes}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  placeholder="Spirality, shrinkage, handfeel, suitable silhouettes..."
                  className="w-full rounded border border-slate-300 p-2"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-4 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="rounded-lg border border-slate-300 px-4 py-2 font-semibold text-slate-700 hover:bg-slate-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-teal-600 px-5 py-2 font-bold text-white hover:bg-teal-700"
                >
                  Save Fabric
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
