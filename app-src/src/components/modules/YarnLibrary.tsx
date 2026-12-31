import React, { useState } from 'react';
import { useFormDraft } from '../../hooks/useKeptWork';
import {
  Layers,
  Search,
  Plus,
  Filter,
  DollarSign,
  Building2,
  ShieldCheck,
  Download,
  Edit,
  CheckCircle2,
  Sparkles,
  ExternalLink,
  ChevronDown,
  X,
  FileSpreadsheet,
  PackageCheck,
  Tag,
  Archive,
  RotateCcw,
} from 'lucide-react';
import { YarnLibraryItem } from '../../types';
import { DemoBadge } from '../common/DemoBadge';

const INITIAL_YARNS: YarnLibraryItem[] = [
  {
    id: 'yarn-01',
    yarnCode: 'YRN-30-CC',
    yarnName: '30/1 Combed Compact 100% BCI Cotton',
    composition: '100% BCI Cotton',
    yarnCount: '30/1 Ne',
    spinningSystem: 'Combed Compact',
    colorType: 'Raw White',
    pricePerKgUSD: 3.85,
    moqKg: 1000,
    leadTimeDays: 12,
    supplierName: 'Square Spinning Mills Ltd.',
    supplierOrigin: 'Gazipur, Bangladesh',
    certifications: ['OEKO-TEX Standard 100', 'BCI Cotton', 'GOTS'],
    inStockKg: 8500,
    notes: 'Premium low-hairiness compact yarn. CSP > 3100, IPI < 40. Benchmark standard for 160-180 GSM single jersey tees.',
  },
  {
    id: 'yarn-02',
    yarnCode: 'YRN-26-CVC',
    yarnName: '26/1 CVC 60/40 Ring Spun Melange Yarn',
    composition: '60% Cotton, 40% Polyester',
    yarnCount: '26/1 Ne',
    spinningSystem: 'Ring Spun',
    colorType: 'Melange',
    pricePerKgUSD: 3.55,
    moqKg: 1500,
    leadTimeDays: 14,
    supplierName: 'Badsha Textiles Ltd.',
    supplierOrigin: 'Habiganj, Sylhet, Bangladesh',
    certifications: ['OEKO-TEX Standard 100', 'GRS Recycled Poly', 'Sedex'],
    inStockKg: 12000,
    notes: 'Classic heather grey melange shade (Grey Melange 10%). Excellent shade consistency across cone dye lots for polo piquè.',
  },
  {
    id: 'yarn-03',
    yarnCode: 'YRN-20-CD',
    yarnName: '20/1 Carded Cotton Heavy Knit Yarn',
    composition: '100% Cotton Carded',
    yarnCount: '20/1 Ne',
    spinningSystem: 'Ring Spun',
    colorType: 'Raw White',
    pricePerKgUSD: 3.25,
    moqKg: 2000,
    leadTimeDays: 10,
    supplierName: 'Matin Spinning Mills Ltd. (DBL Group)',
    supplierOrigin: 'Kashimpur, Gazipur',
    certifications: ['OEKO-TEX Standard 100', 'Cotton USA', 'ISO 14001'],
    inStockKg: 15400,
    notes: 'Robust open-structure carded yarn designed for 240+ GSM heavyweight loopback fleece and French Terry knitting.',
  },
  {
    id: 'yarn-04',
    yarnCode: 'YRN-40-COMP',
    yarnName: '40/1 Ultra-Fine Combed Compact Cotton',
    composition: '100% Supima / Giza Cotton',
    yarnCount: '40/1 Ne',
    spinningSystem: 'Combed Compact',
    colorType: 'Raw White',
    pricePerKgUSD: 4.60,
    moqKg: 800,
    leadTimeDays: 16,
    supplierName: 'Square Spinning Mills Ltd.',
    supplierOrigin: 'Habiganj, Sylhet',
    certifications: ['Supima License', 'GOTS Organic', 'OEKO-TEX 100'],
    inStockKg: 4200,
    notes: 'Ultra-luxurious handfeel for high-gauge interlock, fine underwear, and ladies drapey tops. Low pilling grade 4.5.',
  },
  {
    id: 'yarn-05',
    yarnCode: 'YRN-2-28-ACR',
    yarnName: '2/28 Nm Acrylic Cashmilon Soft Sweater Yarn',
    composition: '100% High-Bulk Acrylic (Cashmilon)',
    yarnCount: '2/28 Nm',
    spinningSystem: 'Worsted',
    colorType: 'Solid Dyed',
    pricePerKgUSD: 4.20,
    moqKg: 1200,
    leadTimeDays: 18,
    supplierName: 'Kamal Yarn & Sweater Spinning Ltd.',
    supplierOrigin: 'DEPZ, Savar, Dhaka',
    certifications: ['OEKO-TEX Standard 100', 'ISO 9001'],
    inStockKg: 9400,
    notes: 'Voluminous bulking handle for 7GG & 12GG fully-fashioned flat knit pullovers. Cashmere-like softness, pill-resistant.',
  },
  {
    id: 'yarn-06',
    yarnCode: 'YRN-2-28-COTACR',
    yarnName: '2/28 Nm 50/50 Cotton/Acrylic Blended Sweater Yarn',
    composition: '50% Combed Cotton, 50% Acrylic',
    yarnCount: '2/28 Nm',
    spinningSystem: 'Worsted',
    colorType: 'Solid Dyed',
    pricePerKgUSD: 4.75,
    moqKg: 1000,
    leadTimeDays: 20,
    supplierName: 'Envoy Spinning Mills Ltd.',
    supplierOrigin: 'Jamalpur, Bangladesh',
    certifications: ['OEKO-TEX Standard 100', 'BCI Cotton'],
    inStockKg: 6100,
    notes: 'Trans-seasonal sweater favorite for UK & European brands (M&S, Zara). Washable, breathable, excellent stitch definition.',
  },
  {
    id: 'yarn-07',
    yarnCode: 'YRN-2-32-MERINO',
    yarnName: '2/32 Nm 100% Extra-Fine Australian Merino Wool',
    composition: '100% Merino Wool (19.5 Micron)',
    yarnCount: '2/32 Nm',
    spinningSystem: 'Worsted',
    colorType: 'Solid Dyed',
    pricePerKgUSD: 14.80,
    moqKg: 500,
    leadTimeDays: 28,
    supplierName: 'Badsha Worsted Division',
    supplierOrigin: 'Dhaka Special Economic Zone',
    certifications: ['Woolmark Blend', 'RWS (Responsible Wool)', 'OEKO-TEX 100'],
    inStockKg: 1800,
    notes: 'Ultra-fine 19.5 micron merino wool for 14GG luxury knitwear and fine cardigans. Machine-washable Total Easy Care finish.',
  },
  {
    id: 'yarn-08',
    yarnCode: 'YRN-60-2-GASSED',
    yarnName: '60/2 Gassed Mercerized Egyptian Cotton',
    composition: '100% Egyptian Giza Long-Staple Cotton',
    yarnCount: '60/2 Ne',
    spinningSystem: 'Combed Compact',
    colorType: 'Raw White',
    pricePerKgUSD: 7.90,
    moqKg: 500,
    leadTimeDays: 22,
    supplierName: 'Square Spinning Mills Ltd.',
    supplierOrigin: 'Gazipur, Bangladesh',
    certifications: ['OEKO-TEX Standard 100', 'Egyptian Cotton Gold Seal'],
    inStockKg: 3100,
    notes: 'Singed & mercerized double yarn for premium collar/cuff tipping and high-end formal polo shirts with subtle silk sheen.',
  },
];

export const YarnLibrary: React.FC = () => {
  const [yarns, setYarns] = useState<YarnLibraryItem[]>(() => {
    const saved = localStorage.getItem('arina_yarn_library');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        console.error(e);
      }
    }
    return INITIAL_YARNS;
  });

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSystem, setSelectedSystem] = useState<string>('All');
  const [selectedSupplier, setSelectedSupplier] = useState<string>('All');
  const [archiveFilter, setArchiveFilter] = useState<'Active' | 'Archived' | 'All'>('Active');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingYarn, setEditingYarn] = useState<YarnLibraryItem | null>(null);
  const [notification, setNotification] = useState<string | null>(null);

  // Form states
  const [formData, setFormData] = useState<Partial<YarnLibraryItem>>({
    yarnCode: '',
    yarnName: '',
    composition: '',
    yarnCount: '30/1 Ne',
    spinningSystem: 'Combed Compact',
    colorType: 'Raw White',
    pricePerKgUSD: 4.0,
    moqKg: 1000,
    leadTimeDays: 14,
    supplierName: '',
    supplierOrigin: 'Gazipur, Bangladesh',
    certifications: ['OEKO-TEX Standard 100'],
    inStockKg: 5000,
    notes: '',
    priceCurrency: 'USD', priceUnit: 'KG', swatchImageDataUrl: '', linkedStyleIds: [],
  });

  const saveToStorage = (updated: YarnLibraryItem[]) => {
    setYarns(updated);
    localStorage.setItem('arina_yarn_library', JSON.stringify(updated));
  };

  const showNotification = (msg: string) => {
    setNotification(msg);
    setTimeout(() => setNotification(null), 3500);
  };

  useFormDraft('yarn-form', isModalOpen, { editingYarn, formData },
    (d) => { setEditingYarn(d.editingYarn); setFormData(d.formData); setIsModalOpen(true); },
    (d) => yarns.find((y) => y.id === d.editingYarn?.id));

  const handleOpenNewModal = () => {
    setEditingYarn(null);
    setFormData({
      yarnCode: `YRN-${Math.floor(100 + Math.random() * 900)}`,
      yarnName: '',
      composition: '100% Combed Cotton',
      yarnCount: '30/1 Ne',
      spinningSystem: 'Combed Compact',
      colorType: 'Raw White',
      pricePerKgUSD: 4.0,
      moqKg: 1000,
      leadTimeDays: 14,
      supplierName: 'Square Spinning Mills Ltd.',
      supplierOrigin: 'Gazipur, Bangladesh',
      certifications: ['OEKO-TEX Standard 100', 'BCI Cotton'],
      inStockKg: 5000,
      notes: '',
      priceCurrency: 'USD', priceUnit: 'KG', swatchImageDataUrl: '', linkedStyleIds: [],
    });
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (item: YarnLibraryItem) => {
    setEditingYarn(item);
    setFormData(item);
    setIsModalOpen(true);
  };

  const handleDeleteYarn = (id: string, name: string) => {
    if (confirm(`Archive "${name}"? The yarn record will be kept.`)) {
      const updated = yarns.map((y) => y.id === id ? { ...y, isArchived: true, updatedAt: new Date().toISOString() } : y);
      saveToStorage(updated);
      showNotification(`Yarn "${name}" archived.`);
    }
  };

  const handleRestoreYarn = (id: string) => saveToStorage(yarns.map((y) => y.id === id ? { ...y, isArchived: false, updatedAt: new Date().toISOString() } : y));

  const handleSwatchUpload = (file?: File) => {
    if (!file) return;
    if (!file.type.startsWith('image/') || file.size > 600 * 1024) { alert('Choose an image under 600 KB.'); return; }
    const reader = new FileReader();
    reader.onload = () => setFormData((current) => ({ ...current, swatchImageDataUrl: String(reader.result || '') }));
    reader.onerror = () => alert('Could not read this yarn swatch.');
    reader.readAsDataURL(file);
  };

  const handleSaveForm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.yarnCode?.trim() || !formData.yarnName?.trim() || !formData.composition?.trim() || !formData.yarnCount?.trim() || !formData.supplierName?.trim()) {
      alert('Please fill in Yarn Code, Name, Composition, Yarn Count, and Supplier.');
      return;
    }
    if (!Number.isFinite(Number(formData.pricePerKgUSD)) || Number(formData.pricePerKgUSD) < 0) { alert('Enter a valid yarn price.'); return; }

    if (editingYarn) {
      const updated = yarns.map((item) =>
        item.id === editingYarn.id ? ({ ...item, ...formData, updatedAt: new Date().toISOString() } as YarnLibraryItem) : item
      );
      saveToStorage(updated);
      showNotification(`Yarn "${formData.yarnName}" updated successfully.`);
    } else {
      const newItem: YarnLibraryItem = {
        id: `yarn-${Date.now()}`,
        yarnCode: formData.yarnCode || `YRN-${Date.now().toString().slice(-4)}`,
        yarnName: formData.yarnName!,
        composition: formData.composition!,
        yarnCount: formData.yarnCount!,
        spinningSystem: (formData.spinningSystem as any) || 'Combed Compact',
        colorType: (formData.colorType as any) || 'Raw White',
        pricePerKgUSD: Number(formData.pricePerKgUSD ?? 0),
        moqKg: Number(formData.moqKg) || 1000,
        leadTimeDays: Number(formData.leadTimeDays) || 14,
        supplierName: formData.supplierName || 'Nominated Mill',
        supplierOrigin: formData.supplierOrigin || 'Bangladesh',
        certifications: formData.certifications || ['OEKO-TEX Standard 100'],
        inStockKg: Number(formData.inStockKg) || 0,
        notes: formData.notes || '',
        priceCurrency: formData.priceCurrency || 'USD', priceUnit: formData.priceUnit || 'KG', swatchImageDataUrl: formData.swatchImageDataUrl || '', linkedStyleIds: formData.linkedStyleIds || [], createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(), isArchived: false,
      };
      saveToStorage([newItem, ...yarns]);
      showNotification(`New yarn "${newItem.yarnName}" registered successfully.`);
    }
    setIsModalOpen(false);
  };

  const handleExportCsv = () => {
    const headers = [
      'Yarn Code',
      'Yarn Name',
      'Composition',
      'Yarn Count',
      'Spinning System',
      'Color Type',
      'Price USD/KG',
      'Currency', 'Price Unit',
      'MOQ (KG)',
      'Lead Time (Days)',
      'Supplier',
      'Origin',
      'In-Stock (KG)',
      'Certifications',
      'Technical Notes',
    ];
    const rows = filteredYarns.map((y) => [
      `"${y.yarnCode}"`,
      `"${y.yarnName}"`,
      `"${y.composition}"`,
      `"${y.yarnCount}"`,
      `"${y.spinningSystem}"`,
      `"${y.colorType}"`,
      y.pricePerKgUSD,
      y.priceCurrency || 'USD', y.priceUnit || 'KG',
      y.moqKg,
      y.leadTimeDays,
      `"${y.supplierName}"`,
      `"${y.supplierOrigin}"`,
      y.inStockKg,
      `"${y.certifications.join('; ')}"`,
      `"${y.notes.replace(/"/g, '""')}"`,
    ]);

    const csvContent =
      'data:text/csv;charset=utf-8,' +
      [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `Arina_Global_Yarn_Library_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    link.remove();
    showNotification('Yarn Library specifications exported as CSV.');
  };

  const filteredYarns = yarns.filter((y) => {
    if (archiveFilter === 'Active' && y.isArchived) return false;
    if (archiveFilter === 'Archived' && !y.isArchived) return false;
    if (selectedSystem !== 'All' && y.spinningSystem !== selectedSystem) return false;
    if (selectedSupplier !== 'All' && y.supplierName !== selectedSupplier) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchName = y.yarnName.toLowerCase().includes(q);
      const matchCode = y.yarnCode.toLowerCase().includes(q);
      const matchComp = y.composition.toLowerCase().includes(q);
      const matchCount = y.yarnCount.toLowerCase().includes(q);
      const matchSupp = y.supplierName.toLowerCase().includes(q);
      if (!matchName && !matchCode && !matchComp && !matchCount && !matchSupp) return false;
    }
    return true;
  });

  const uniqueSuppliers = Array.from(new Set(yarns.map((y) => y.supplierName)));

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2.5">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-600 text-white shadow-xs">
                <Layers className="h-5 w-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h1 className="text-xl font-bold tracking-tight text-slate-900">
                    Yarn Library (Composition, Yarn Count, Price & Supplier)
                  </h1>
                  <DemoBadge label="MILL-DIRECT BENCHMARK" />
                </div>
                <p className="text-xs text-slate-500">
                  Technical yarn specifications, counts (Ne/Nm), spinning systems, live FOB USD/KG rates, and approved spinning mill directory.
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
              <span>Export CSV Specs</span>
            </button>

            <button
              onClick={handleOpenNewModal}
              className="inline-flex items-center gap-1.5 rounded-lg bg-teal-600 px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-teal-500 transition-colors"
            >
              <Plus className="h-4 w-4" />
              <span>Register New Yarn</span>
            </button>
          </div>
        </div>

        {/* Live Notification */}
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
        <div className="flex flex-wrap items-center gap-2">
          {/* Spinning System Filter */}
          <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-lg">
            <span className="px-2 text-[10px] font-bold text-slate-500 uppercase tracking-wider">
              System:
            </span>
            {['All', 'Combed Compact', 'Ring Spun', 'Worsted', 'Open End'].map((sys) => (
              <button
                key={sys}
                onClick={() => setSelectedSystem(sys)}
                className={`px-3 py-1 rounded text-xs font-semibold transition-all ${
                  selectedSystem === sys
                    ? 'bg-teal-600 text-white shadow-2xs'
                    : 'text-slate-700 hover:bg-slate-200'
                }`}
              >
                {sys}
              </button>
            ))}
          </div>

          {/* Supplier Dropdown */}
          <select
            value={selectedSupplier}
            onChange={(e) => setSelectedSupplier(e.target.value)}
            className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs text-slate-800 font-medium focus:border-teal-500 focus:outline-none"
          >
            <option value="All">All Spinning Mills ({uniqueSuppliers.length})</option>
            {uniqueSuppliers.map((supp) => (
              <option key={supp} value={supp}>
                {supp}
              </option>
            ))}
          </select>
          <select value={archiveFilter} onChange={(e) => setArchiveFilter(e.target.value as typeof archiveFilter)} className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs"><option>Active</option><option>Archived</option><option>All</option></select>
        </div>

        {/* Search */}
        <div className="relative min-w-[240px]">
          <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search code, count, composition, mill..."
            className="w-full rounded-lg border border-slate-200 pl-8 pr-3 py-1.5 text-xs text-slate-800 placeholder-slate-400 focus:border-teal-500 focus:outline-none"
          />
        </div>
      </div>

      {/* Grid of Yarns */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
        {filteredYarns.map((yarn) => (
          <div
            key={yarn.id}
            className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs hover:shadow-md transition-shadow flex flex-col justify-between"
          >
            <div className="space-y-2.5">
              {/* Header Badge */}
              <div className="flex items-center justify-between">
                <span className="font-mono text-[11px] font-bold text-teal-700 bg-teal-50 px-2 py-0.5 rounded border border-teal-200">
                  {yarn.yarnCode}
                </span>
                <span className="text-[10px] font-semibold text-slate-500 bg-slate-100 px-2 py-0.5 rounded">
                  {yarn.spinningSystem}
                </span>
              </div>
              {yarn.isArchived && <span className="inline-block rounded bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800">Archived</span>}
              {yarn.swatchImageDataUrl && <img src={yarn.swatchImageDataUrl} alt={`${yarn.yarnName} swatch`} className="h-28 w-full rounded-lg border object-cover" />}

              {/* Title & Composition */}
              <div>
                <h3 className="text-sm font-bold text-slate-900 leading-snug line-clamp-2">
                  {yarn.yarnName}
                </h3>
                <p className="text-xs text-slate-600 font-medium mt-0.5 flex items-center gap-1.5">
                  <span className="text-teal-600 font-bold">{yarn.yarnCount}</span>
                  <span>•</span>
                  <span>{yarn.composition}</span>
                </p>
              </div>

              {/* Specs Pill Matrix */}
              <div className="grid grid-cols-2 gap-2 bg-slate-50 p-2.5 rounded-lg border border-slate-100 text-xs">
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">
                    FOB Price
                  </span>
                  <span className="text-sm font-extrabold text-slate-900">
                    {yarn.priceCurrency || 'USD'} {yarn.pricePerKgUSD.toFixed(2)}
                  </span>
                  <span className="text-[10px] text-slate-500 font-medium"> / {yarn.priceUnit || 'KG'}</span>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">
                    Color Type
                  </span>
                  <span className="text-xs font-semibold text-slate-800">{yarn.colorType}</span>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">
                    MOQ / Lead Time
                  </span>
                  <span className="text-xs font-medium text-slate-700">
                    {yarn.moqKg.toLocaleString()} kg · {yarn.leadTimeDays}d
                  </span>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">
                    In Stock
                  </span>
                  <span className="text-xs font-bold text-emerald-700">
                    {yarn.inStockKg.toLocaleString()} KG
                  </span>
                </div>
              </div>

              {/* Supplier Info */}
              <div className="pt-1">
                <div className="flex items-center gap-1.5 text-xs text-slate-700 font-medium">
                  <Building2 className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                  <span className="truncate">{yarn.supplierName}</span>
                </div>
                <p className="text-[10px] text-slate-400 pl-5">{yarn.supplierOrigin}</p>
              </div>

              {/* Certifications */}
              <div className="flex flex-wrap gap-1 pt-1">
                {yarn.certifications.map((cert) => (
                  <span
                    key={cert}
                    className="rounded bg-slate-100 px-1.5 py-0.5 text-[9px] font-medium text-slate-600"
                  >
                    {cert}
                  </span>
                ))}
              </div>

              {/* Technical Notes */}
              {yarn.notes && (
                <p className="text-[11px] text-slate-500 line-clamp-2 italic pt-1 border-t border-slate-100">
                  "{yarn.notes}"
                </p>
              )}
            </div>

            {/* Actions */}
            <div className="flex items-center justify-between border-t border-slate-100 pt-3 mt-3">
              <span className="text-[10px] font-mono text-slate-400">
                Ready for Knitting/Linking
              </span>
              <div className="flex items-center gap-1">
                <button
                  onClick={() => handleOpenEditModal(yarn)}
                  className="rounded p-1.5 text-slate-400 hover:text-teal-600 hover:bg-slate-100 transition-colors"
                  title="Edit yarn specifications"
                >
                  <Edit className="h-3.5 w-3.5" />
                </button>
                {yarn.isArchived ? <button onClick={() => handleRestoreYarn(yarn.id)} className="rounded p-1.5 text-emerald-700 hover:bg-emerald-50" title="Restore yarn"><RotateCcw className="h-3.5 w-3.5" /></button> : <button
                  onClick={() => handleDeleteYarn(yarn.id, yarn.yarnName)}
                  className="rounded p-1.5 text-slate-400 hover:text-amber-700 hover:bg-slate-100 transition-colors"
                  title="Archive yarn"
                >
                  <Archive className="h-3.5 w-3.5" />
                </button>}
              </div>
            </div>
          </div>
        ))}
      </div>

      {filteredYarns.length === 0 && (
        <div className="rounded-xl border border-dashed border-slate-300 p-12 text-center bg-white space-y-2">
          <Layers className="h-10 w-10 text-slate-300 mx-auto" />
          <h3 className="text-sm font-bold text-slate-700">No matching yarn specifications found</h3>
          <p className="text-xs text-slate-400">Try adjusting your search criteria or register a new yarn.</p>
        </div>
      )}

      {/* Add / Edit Yarn Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto p-6 space-y-5 animate-in zoom-in-95">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <Layers className="h-5 w-5 text-teal-600" />
                <h2 className="text-base font-bold text-slate-900">
                  {editingYarn ? 'Edit Yarn Specifications' : 'Register New Spinning Yarn'}
                </h2>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                className="text-slate-400 hover:text-slate-700 p-1 rounded-md"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveForm} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Yarn Code</label>
                  <input
                    type="text"
                    value={formData.yarnCode || ''}
                    onChange={(e) => setFormData({ ...formData, yarnCode: e.target.value })}
                    required
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-slate-900 font-mono focus:border-teal-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Yarn Count (e.g. 30/1 Ne, 2/28 Nm)
                  </label>
                  <input
                    type="text"
                    value={formData.yarnCount || ''}
                    onChange={(e) => setFormData({ ...formData, yarnCount: e.target.value })}
                    placeholder="e.g. 30/1 Ne or 2/28 Nm"
                    required
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-slate-900 font-semibold focus:border-teal-500 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Commercial Yarn Name</label>
                <input
                  type="text"
                  value={formData.yarnName || ''}
                  onChange={(e) => setFormData({ ...formData, yarnName: e.target.value })}
                  placeholder="e.g. 30/1 Combed Compact 100% BCI Cotton"
                  required
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-slate-900 font-medium focus:border-teal-500 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Fiber Composition</label>
                  <input
                    type="text"
                    value={formData.composition || ''}
                    onChange={(e) => setFormData({ ...formData, composition: e.target.value })}
                    placeholder="e.g. 100% BCI Cotton / 60% Cotton 40% Poly"
                    required
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-slate-900 focus:border-teal-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Spinning System</label>
                  <select
                    value={formData.spinningSystem || 'Combed Compact'}
                    onChange={(e) =>
                      setFormData({ ...formData, spinningSystem: e.target.value as any })
                    }
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-slate-900 focus:border-teal-500 focus:outline-none font-medium"
                  >
                    <option value="Combed Compact">Combed Compact</option>
                    <option value="Ring Spun">Ring Spun</option>
                    <option value="Worsted">Worsted (Sweater)</option>
                    <option value="Open End">Open End</option>
                    <option value="Vortex">Vortex / Air Jet</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Yarn Unit Price</label>
                  <input
                    type="number"
                    step="0.01"
                    value={formData.pricePerKgUSD || 0}
                    onChange={(e) =>
                      setFormData({ ...formData, pricePerKgUSD: parseFloat(e.target.value) })
                    }
                    required
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-slate-900 font-bold focus:border-teal-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Color / Dye Type</label>
                  <select
                    value={formData.colorType || 'Raw White'}
                    onChange={(e) =>
                      setFormData({ ...formData, colorType: e.target.value as any })
                    }
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-slate-900 focus:border-teal-500 focus:outline-none"
                  >
                    <option value="Raw White">Raw White (Ecru)</option>
                    <option value="Solid Dyed">Solid Dyed (Cone)</option>
                    <option value="Melange">Melange / Heather</option>
                    <option value="Slub">Slub Structure</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">In-Stock KG</label>
                  <input
                    type="number"
                    value={formData.inStockKg || 0}
                    onChange={(e) =>
                      setFormData({ ...formData, inStockKg: parseInt(e.target.value) })
                    }
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-slate-900 focus:border-teal-500 focus:outline-none font-medium"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div><label className="block font-semibold text-slate-700 mb-1">Currency</label><select value={formData.priceCurrency || 'USD'} onChange={(e) => setFormData({ ...formData, priceCurrency: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2"><option>USD</option><option>EUR</option><option>GBP</option><option>BDT</option><option>CNY</option><option>Other</option></select></div>
                <div><label className="block font-semibold text-slate-700 mb-1">Price Unit</label><select value={formData.priceUnit || 'KG'} onChange={(e) => setFormData({ ...formData, priceUnit: e.target.value as YarnLibraryItem['priceUnit'] })} className="w-full rounded-lg border border-slate-200 px-3 py-2"><option value="KG">Per KG</option><option value="LB">Per LB</option><option value="OTHER">Other</option></select></div>
                <div><label className="block font-semibold text-slate-700 mb-1">MOQ (KG)</label><input type="number" min="0" value={formData.moqKg ?? 0} onChange={(e) => setFormData({ ...formData, moqKg: Number(e.target.value) })} className="w-full rounded-lg border border-slate-200 px-3 py-2" /></div>
                <div><label className="block font-semibold text-slate-700 mb-1">Lead Time (days)</label><input type="number" min="0" value={formData.leadTimeDays ?? 0} onChange={(e) => setFormData({ ...formData, leadTimeDays: Number(e.target.value) })} className="w-full rounded-lg border border-slate-200 px-3 py-2" /></div>
              </div>
              <p className="text-[10px] text-amber-700">Price currency and unit are stored as entered; no currency or unit conversion is applied.</p>
              <div><label className="block font-semibold text-slate-700 mb-1">Linked Style IDs (comma separated)</label><input type="text" value={(formData.linkedStyleIds || []).join(', ')} onChange={(e) => setFormData({ ...formData, linkedStyleIds: e.target.value.split(',').map((v) => v.trim()).filter(Boolean) })} placeholder="e.g. ST-1001, ST-1002" className="w-full rounded-lg border border-slate-200 px-3 py-2" /></div>
              <div><label className="block font-semibold text-slate-700 mb-1">Yarn Swatch Image (max 600 KB)</label><input type="file" accept="image/*" onChange={(e) => handleSwatchUpload(e.target.files?.[0])} className="w-full rounded-lg border border-slate-200 px-3 py-2" />{formData.swatchImageDataUrl && <div className="mt-2 flex items-center gap-3"><img src={formData.swatchImageDataUrl} alt="Yarn swatch preview" className="h-16 w-20 rounded border object-cover" /><button type="button" onClick={() => setFormData({ ...formData, swatchImageDataUrl: '' })} className="text-xs text-rose-700 underline">Remove swatch</button></div>}</div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Spinning Mill / Supplier</label>
                  <input
                    type="text"
                    value={formData.supplierName || ''}
                    onChange={(e) => setFormData({ ...formData, supplierName: e.target.value })}
                    placeholder="e.g. Square Spinning Mills Ltd."
                    required
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-slate-900 focus:border-teal-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Mill Origin</label>
                  <input
                    type="text"
                    value={formData.supplierOrigin || ''}
                    onChange={(e) => setFormData({ ...formData, supplierOrigin: e.target.value })}
                    placeholder="e.g. Gazipur, Bangladesh"
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-slate-900 focus:border-teal-500 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Technical Notes & End-Use</label>
                <textarea
                  rows={2}
                  value={formData.notes || ''}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  placeholder="CSP values, IPI defects, hairiness index, recommended knitting gauge..."
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-slate-900 focus:border-teal-500 focus:outline-none"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-teal-600 px-5 py-2 text-xs font-bold text-white hover:bg-teal-500 transition-colors shadow-xs"
                >
                  {editingYarn ? 'Update Yarn Specs' : 'Save New Yarn'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
