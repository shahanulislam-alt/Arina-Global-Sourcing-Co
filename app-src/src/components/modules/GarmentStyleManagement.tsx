import React, { useState } from 'react';
import { useFormDraft } from '../../hooks/useKeptWork';
import {
  Plus,
  Search,
  Filter,
  Shirt,
  Scissors,
  DollarSign,
  FileCode2,
  Clock,
  Check,
  X,
  Upload,
  Image as ImageIcon,
  FileText,
  Eye,
  Trash2,
  Edit,
  ShoppingBag,
  Paperclip,
  CheckCircle2,
} from 'lucide-react';
import {
  GarmentStyle,
  GarmentCategory,
  SampleStatus,
  DevelopmentStatus,
  NavigationModule,
  Buyer,
  StyleImage,
  StyleDocument,
  PurchaseOrder,
} from '../../types';
import { storageService } from '../../services/storageService';
import { workspaceSyncService } from '../../services/workspaceSyncService';
import { DemoBadge } from '../common/DemoBadge';

interface GarmentStyleManagementProps {
  onNavigate?: (module: NavigationModule, style?: GarmentStyle) => void;
  cloudBacked?: boolean;
}

export const GarmentStyleManagement: React.FC<GarmentStyleManagementProps> = ({ onNavigate, cloudBacked = false }) => {
  const [styles, setStyles] = useState<GarmentStyle[]>(() => storageService.getStyles());
  const buyers: Buyer[] = storageService.getBuyers();

  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [buyerFilter, setBuyerFilter] = useState<string>('All');
  const [statusFilter, setStatusFilter] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [dataFilter, setDataFilter] = useState<'All' | 'Real' | 'Demo'>('All');

  const [selectedStyle, setSelectedStyle] = useState<GarmentStyle | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<'create' | 'edit'>('create');
  const [saving, setSaving] = useState(false);
  const [imageLoading, setImageLoading] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [saveNotice, setSaveNotice] = useState('');
  const saveLock = React.useRef(false);

  // Categories as specified by the brief
  const categories: GarmentCategory[] = [
    'T-shirt',
    'Polo Shirt',
    'Woven Shirt',
    'Trouser',
    'Jeans',
    'Jacket',
    'Hoodie',
    'Sweatshirt',
    'Dress',
    'Skirt',
    'Blazer',
  ];

  // Form State
  const [formData, setFormData] = useState<Partial<GarmentStyle>>({
    buyerId: buyers[0]?.id || '',
    buyerName: buyers[0]?.name || '',
    styleNumber: '',
    styleName: '',
    styleDescription: '',
    category: 'T-shirt',
    season: 'Autumn/Winter 2026',
    gender: 'Men',
    fabricComposition: '100% Combed Cotton',
    fabricType: 'Single Jersey',
    gsm: 220,
    sampleStatus: 'Proto',
    developmentStatus: 'Concept',
    targetFOBPrice: 5.5,
    referenceImages: [],
    technicalDocuments: [],
  });

  useFormDraft('style-form', isModalOpen, { modalMode, formData },
    (d) => { setModalMode(d.modalMode); setFormData(d.formData); setIsModalOpen(true); },
    (d) => storageService.getStyles().find((x) => x.id === d.formData.id));

  const [imageCaptionInput, setImageCaptionInput] = useState('');
  const [docNameInput, setDocNameInput] = useState('');

  const filteredStyles = styles.filter((s) => {
    const matchesCat = selectedCategory === 'All' || s.category === selectedCategory;
    const matchesBuyer = buyerFilter === 'All' || s.buyerId === buyerFilter || s.buyerName === buyerFilter;
    const matchesStatus = statusFilter === 'All' || s.sampleStatus === statusFilter;
    const matchesData =
      dataFilter === 'All' ||
      (dataFilter === 'Demo' ? s.isDemo === true : s.isDemo !== true);

    const matchesSearch =
      s.styleNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.styleName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (s.styleDescription && s.styleDescription.toLowerCase().includes(searchQuery.toLowerCase())) ||
      s.buyerName.toLowerCase().includes(searchQuery.toLowerCase());

    return matchesCat && matchesBuyer && matchesStatus && matchesData && matchesSearch;
  });

  const handleOpenCreate = () => {
    setSaveError('');
    setSaveNotice('');
    setModalMode('create');
    setFormData({
      id: `sty-${Date.now()}`,
      buyerId: buyers[0]?.id || '',
      buyerName: buyers[0]?.name || '',
      styleNumber: '',
      styleName: '',
      styleDescription: '',
      category: 'T-shirt',
      season: 'Spring/Summer 2026',
      gender: 'Men',
      fabricComposition: '100% Cotton',
      fabricType: 'Single Jersey',
      gsm: 200,
      sampleStatus: 'Proto',
      developmentStatus: 'Concept',
      targetFOBPrice: 5.0,
      referenceImages: [],
      technicalDocuments: [],
      isDemo: false,
    });
    setIsModalOpen(true);
  };

  const handleOpenEdit = (style: GarmentStyle, e?: React.MouseEvent) => {
    e?.stopPropagation();
    setSaveError('');
    setSaveNotice('');
    setModalMode('edit');
    setFormData({
      ...style,
      styleDescription: style.styleDescription || style.styleName || '',
      gsm: style.gsm ?? style.fabricGSM ?? 200,
      referenceImages: style.referenceImages?.length ? style.referenceImages : (style.imageUrl ? [{ id: 'img-main', url: style.imageUrl, caption: 'Main Reference', isPrimary: true }] : []),
      technicalDocuments: style.technicalDocuments || [],
    });
    setIsModalOpen(true);
  };

  const handleDelete = (styleId: string, styleNum: string, e?: React.MouseEvent) => {
    e?.stopPropagation();
    if (window.confirm(`Delete style ${styleNum}? This cannot be undone.`)) {
      storageService.deleteStyle(styleId);
      const updated = storageService.getStyles();
      setStyles(updated);
      if (selectedStyle?.id === styleId) setSelectedStyle(null);
    }
  };

  // Image Upload handler
  const handleImageFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      if (!['image/jpeg','image/png','image/webp'].includes(file.type) || file.size > 10 * 1024 * 1024) {
        setSaveError('Choose a JPG, PNG or WebP image up to 10 MB.');
        e.target.value = '';
        return;
      }
      setSaveError('');
      setImageLoading(true);
      e.target.value = '';
      const reader = new FileReader();
      reader.onerror = () => { setImageLoading(false); setSaveError('Could not read image. Please select it again.'); };
      reader.onload = () => {
        const url = reader.result as string;
        const newImg: StyleImage = {
          id: crypto.randomUUID(),
          url,
          caption: imageCaptionInput.trim() || file.name,
          isPrimary: (formData.referenceImages?.length || 0) === 0,
          uploadedAt: new Date().toISOString().split('T')[0],
        };
        setFormData(previous => ({ ...previous, referenceImages: [...(previous.referenceImages || []), { ...newImg, isPrimary: !(previous.referenceImages?.length) }] }));
        setImageCaptionInput('');
        setImageLoading(false);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleRemoveImage = (imgId: string) => {
    const updated = (formData.referenceImages || []).filter((i) => i.id !== imgId);
    setFormData({ ...formData, referenceImages: updated });
  };

  // Document Attachment handler
  const handleDocFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      const newDoc: StyleDocument = {
        id: `doc-${Date.now()}`,
        name: docNameInput.trim() || file.name,
        fileSize: `${(file.size / 1024 / 1024).toFixed(1)} MB`,
        uploadedAt: new Date().toISOString().split('T')[0],
      };
      const currentDocs = formData.technicalDocuments || [];
      setFormData({ ...formData, technicalDocuments: [...currentDocs, newDoc] });
      setDocNameInput('');
    }
  };

  const handleRemoveDoc = (docId: string) => {
    const updated = (formData.technicalDocuments || []).filter((d) => d.id !== docId);
    setFormData({ ...formData, technicalDocuments: updated });
  };

  const saveStyleInternal = async (shouldOpenInCad: boolean = false) => {
    if (saveLock.current || imageLoading) return;
    setSaveError('');
    if (!formData.styleNumber?.trim() || !formData.buyerName?.trim()) {
      setSaveError('Please fill in Style Number and Buyer Name.');
      return;
    }

    saveLock.current = true;
    setSaving(true);
    try {
    // Keep original image bytes in private cloud storage, not the small browser quota.
    const references = [...(formData.referenceImages || [])];
    if (cloudBacked) {
      for (let i = 0; i < references.length; i++) {
        const ref = references[i];
        if (!ref.url.startsWith('data:')) continue;
        const assetId = crypto.randomUUID();
        const response = await fetch('/api/style-assets/' + assetId, {
          method: 'PUT', headers: {'Content-Type': 'application/json'},
          body: JSON.stringify({ dataUrl: ref.url }), signal: AbortSignal.timeout(30000)
        });
        if (!response.ok) throw new Error('Image upload failed. Your form is still open; retry Save when connected.');
        references[i] = {...ref, url: '/api/style-assets/' + assetId};
        // Keep completed uploads if the next upload or the style save fails.
        setFormData(previous => ({...previous, referenceImages: [...references]}));
      }
    }
    const matchedBuyer = buyers.find((b) => b.name === formData.buyerName || b.id === formData.buyerId);
    const primaryImg = references.find((img) => img.isPrimary)?.url || references[0]?.url;

    const styleToSave: GarmentStyle = {
      id: formData.id || `sty-${Date.now()}`,
      buyerId: matchedBuyer?.id || formData.buyerId || 'b-01',
      buyerName: matchedBuyer?.name || formData.buyerName || 'International Buyer',
      styleNumber: formData.styleNumber.trim().toUpperCase(),
      styleName: formData.styleName?.trim() || formData.styleDescription?.trim() || formData.styleNumber.trim(),
      styleDescription: formData.styleDescription?.trim() || '',
      category: formData.category || 'T-shirt',
      season: formData.season || 'Autumn/Winter 2026',
      gender: formData.gender || 'Men',
      fabricComposition: formData.fabricComposition || '100% Cotton',
      fabricType: formData.fabricType || 'Single Jersey',
      fabricDescription: `${formData.fabricComposition || ''} ${formData.fabricType || ''}`.trim(),
      gsm: Number(formData.gsm) || 200,
      fabricGSM: Number(formData.gsm) || 200,
      sampleStatus: formData.sampleStatus || 'Proto',
      developmentStatus: formData.developmentStatus || 'Concept',
      targetFOBPrice: Number(formData.targetFOBPrice) || 5.0,
      quotedFOBPrice: formData.quotedFOBPrice ?? (Number(formData.targetFOBPrice) || 5.0) * 1.05,
      referenceImages: references,
      imageUrl: primaryImg || (formData.referenceImages === undefined ? formData.imageUrl : undefined),
      technicalDocuments: formData.technicalDocuments || [],
      totalOrderQty: formData.totalOrderQty ?? 0,
      leadTimeDays: formData.leadTimeDays ?? 60,
      createdAt: formData.createdAt || new Date().toISOString().split('T')[0],
      isDemo: formData.isDemo ?? false,
    };

    if (!storageService.saveStyle(styleToSave)) {
      throw new Error('Browser storage is full or unavailable. Your form is still open. Do not clear existing data; contact your administrator or reduce legacy attachments.');
    }
    storageService.setActiveCadStyle(styleToSave.styleNumber);
    setStyles(storageService.getStyles());
    if (cloudBacked && !(await workspaceSyncService.flushPending())) {
      throw new Error('Style saved on this device, but NOT confirmed in the cloud. Your form remains open. Retry Save when connected.');
    }
    setIsModalOpen(false);
    setSaveNotice(cloudBacked ? 'Style saved to the platform: ' + styleToSave.styleNumber : 'Style saved on this device: ' + styleToSave.styleNumber);
    setSearchQuery('');
    setSelectedCategory('All');
    setBuyerFilter('All');
    setStatusFilter('All');
    setDataFilter('All');

    if (selectedStyle?.id === styleToSave.id) {
      setSelectedStyle(styleToSave);
    }

    if (shouldOpenInCad && onNavigate) {
      onNavigate('universal-cad', styleToSave);
    }
    } catch (error) {
      setSaveError(error instanceof Error ? error.message : 'Unable to save style. Please retry.');
    } finally {
      saveLock.current = false;
      setSaving(false);
    }
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    void saveStyleInternal(false);
  };

  // Orders linked to the selected style
  const linkedOrders: PurchaseOrder[] = selectedStyle
    ? storageService.getOrdersByStyle(selectedStyle.id).length > 0
      ? storageService.getOrdersByStyle(selectedStyle.id)
      : storageService.getOrders().filter((o) => o.styleNumber === selectedStyle.styleNumber)
    : [];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-lg font-bold text-slate-900 tracking-tight">Garment Style Management</h2>
            <DemoBadge label="TECH SPECS & DEVELOPMENT" />
          </div>
          <p className="text-xs text-slate-500">
            Catalog of styles, tech descriptions, fabric composition, GSM, sampling statuses, reference sketches, and linked orders.
          </p>
        </div>

        <button
          onClick={handleOpenCreate}
          className="inline-flex items-center gap-1.5 rounded-lg bg-teal-600 px-3.5 py-2 text-xs font-semibold text-white shadow-xs hover:bg-teal-700 transition-colors"
        >
          <Plus className="h-4 w-4" />
          <span>Create New Style</span>
        </button>
      </div>

      {saveNotice && <p role="status" className="rounded border border-teal-200 bg-teal-50 p-3 text-xs font-semibold text-teal-800">{saveNotice}</p>}
      {/* Filter and Search Bar */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-12 gap-3 bg-white p-3.5 rounded-xl border border-slate-200 shadow-xs text-xs">
        {/* Search */}
        <div className="md:col-span-4 relative">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search style #, description, buyer..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="h-9 w-full rounded-lg border border-slate-300 pl-9 pr-3 text-xs focus:border-teal-600 focus:outline-none"
          />
        </div>

        {/* Filter by Category */}
        <div className="md:col-span-3">
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="h-9 w-full rounded-lg border border-slate-300 px-3 text-xs text-slate-800 focus:border-teal-600 focus:outline-none"
          >
            <option value="All">All Garment Categories</option>
            {categories.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>

        {/* Filter by Buyer */}
        <div className="md:col-span-3">
          <select
            value={buyerFilter}
            onChange={(e) => setBuyerFilter(e.target.value)}
            className="h-9 w-full rounded-lg border border-slate-300 px-3 text-xs text-slate-800 focus:border-teal-600 focus:outline-none"
          >
            <option value="All">All Buyers</option>
            {buyers.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>
        </div>

        {/* Filter Demo vs Real */}
        <div className="md:col-span-2">
          <select
            value={dataFilter}
            onChange={(e) => setDataFilter(e.target.value as any)}
            className="h-9 w-full rounded-lg border border-slate-300 px-3 text-xs text-slate-800 focus:border-teal-600 focus:outline-none"
          >
            <option value="All">All ({styles.length})</option>
            <option value="Real">Real ({styles.filter((s) => !s.isDemo).length})</option>
            <option value="Demo">Demo ({styles.filter((s) => s.isDemo).length})</option>
          </select>
        </div>
      </div>

      {/* Styles Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {filteredStyles.length === 0 ? (
          <div className="col-span-full rounded-xl border border-dashed border-slate-300 bg-white p-12 text-center">
            <Shirt className="mx-auto h-10 w-10 text-slate-300 mb-2" />
            <h3 className="text-sm font-semibold text-slate-900">No garment styles found</h3>
            <p className="text-xs text-slate-500 mt-1">Try adjusting the filters or click Create New Style.</p>
            <button
              onClick={handleOpenCreate}
              className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-teal-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-teal-700"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Create Style</span>
            </button>
          </div>
        ) : (
          filteredStyles.map((style) => (
            <div
              key={style.id}
              onClick={() => setSelectedStyle(style)}
              className="group cursor-pointer rounded-xl border border-slate-200 bg-white overflow-hidden shadow-xs hover:shadow-md hover:border-teal-500/50 transition-all flex flex-col justify-between"
            >
              <div>
                {/* Visual Thumbnail */}
                <div className="relative h-44 w-full bg-[#0a1128] overflow-hidden flex items-center justify-center">
                  {style.imageUrl || style.referenceImages?.[0]?.url ? (
                    <img
                      src={style.imageUrl || style.referenceImages?.[0]?.url}
                      alt={style.styleName}
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    <div className="flex flex-col items-center justify-center text-slate-400 p-4">
                      <svg className="w-16 h-16 text-teal-400/80" viewBox="0 0 100 80" fill="none" stroke="currentColor" strokeWidth="1.2">
                        <path d="M 30,15 C 40,25 60,25 70,15 L 85,25 L 75,40 L 68,35 L 68,75 L 32,75 L 32,35 L 25,40 L 15,25 Z" />
                        <line x1="32" y1="35" x2="68" y2="35" strokeDasharray="2,2" strokeWidth="0.8" />
                      </svg>
                      <span className="text-[10px] font-mono text-teal-300 mt-1">Technical CAD Vector</span>
                    </div>
                  )}
                  <div className="absolute top-2.5 left-2.5 bg-slate-900/85 backdrop-blur-xs text-white text-[11px] font-mono px-2 py-0.5 rounded font-bold">
                    {style.styleNumber}
                  </div>
                  <div className="absolute top-2.5 right-2.5 bg-teal-600 text-white text-[10px] font-semibold px-2 py-0.5 rounded shadow-xs">
                    {style.sampleStatus}
                  </div>
                  {style.isDemo && (
                    <div className="absolute bottom-2.5 left-2.5">
                      <DemoBadge label="DEMO" className="bg-white/90 text-amber-800" />
                    </div>
                  )}
                </div>

                {/* Content */}
                <div className="p-4 space-y-2.5">
                  <div>
                    <span className="text-[11px] font-semibold text-teal-700 block truncate">{style.buyerName}</span>
                    <h3 className="text-sm font-bold text-slate-900 line-clamp-1">{style.styleName}</h3>
                    {style.styleDescription && (
                      <p className="text-[11px] text-slate-500 line-clamp-2 mt-0.5 leading-snug">
                        {style.styleDescription}
                      </p>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-xs text-slate-600 bg-slate-50 p-2.5 rounded-lg border border-slate-100">
                    <div>
                      <span className="text-[10px] text-slate-400 block">Category</span>
                      <span className="font-medium text-slate-800">{style.category}</span>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-400 block">Fabric & GSM</span>
                      <span className="font-mono text-slate-800">{style.gsm ?? style.fabricGSM ?? '—'} GSM</span>
                    </div>
                    <div className="col-span-2">
                      <span className="text-[10px] text-slate-400 block">Composition</span>
                      <span className="truncate block font-medium text-slate-800">{style.fabricComposition}</span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between border-t border-slate-100 pt-2.5 text-xs">
                    <div>
                      <span className="text-[10px] text-slate-400 block">Target FOB</span>
                      <span className="font-mono font-bold text-slate-900">${style.targetFOBPrice?.toFixed(2)}</span>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-400 block">Dev Status</span>
                      <span className="font-semibold text-teal-700">{style.developmentStatus || 'In Progress'}</span>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-400 block">Season</span>
                      <span className="font-medium text-slate-700">{style.season}</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Card Footer Actions */}
              <div className="border-t border-slate-100 bg-slate-50/70 p-2.5 flex items-center justify-between gap-1">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    storageService.setActiveCadStyle(style.styleNumber);
                    onNavigate?.('universal-cad', style);
                  }}
                  className="inline-flex items-center gap-1.5 text-xs text-[#0f284e] font-bold hover:text-teal-700 transition-colors bg-teal-50/90 hover:bg-teal-100 px-2.5 py-1 rounded-md border border-teal-200/80 shadow-2xs"
                  title="Open in Universal AI CAD Studio"
                >
                  <Scissors className="h-3.5 w-3.5 text-teal-600" />
                  <span>Measurement & CAD</span>
                </button>

                <div className="flex items-center gap-1">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedStyle(style);
                    }}
                    className="rounded p-1.5 text-slate-500 hover:bg-slate-200 hover:text-slate-800 transition-colors"
                    title="View Full Details"
                  >
                    <Eye className="h-3.5 w-3.5" />
                  </button>
                  <button
                    onClick={(e) => handleOpenEdit(style, e)}
                    className="rounded p-1.5 text-slate-400 hover:bg-slate-200 hover:text-slate-700 transition-colors"
                    title="Edit Style"
                  >
                    <Edit className="h-3.5 w-3.5" />
                  </button>
                  <button
                    onClick={(e) => handleDelete(style.id, style.styleNumber, e)}
                    className="rounded p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600 transition-colors"
                    title="Delete Style"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Style Detail Drawer / Modal */}
      {selectedStyle && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
          <div className="w-full max-w-3xl rounded-xl bg-white shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[90vh]">
            {/* Header */}
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4 bg-slate-50 shrink-0">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-teal-600 text-white font-mono font-bold text-sm">
                  <Shirt className="h-5 w-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-base font-bold text-slate-900">{selectedStyle.styleNumber}</h3>
                    <span className="text-xs font-semibold text-slate-600">· {selectedStyle.styleName}</span>
                    {selectedStyle.isDemo && <DemoBadge label="DEMO RECORD" />}
                  </div>
                  <p className="text-xs text-slate-500">
                    Buyer: {selectedStyle.buyerName} · {selectedStyle.category} · Season: {selectedStyle.season}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setSelectedStyle(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-200 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Body */}
            <div className="p-6 overflow-y-auto flex-1 space-y-6 text-xs">
              {/* Specs Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="rounded-lg border border-slate-200 p-4 bg-slate-50/50 space-y-2">
                  <span className="font-bold text-slate-900 uppercase tracking-wider text-[11px] block">
                    Technical Specifications
                  </span>
                  <div className="space-y-1.5 text-slate-700">
                    <div className="flex justify-between">
                      <span className="text-slate-400">Garment Category:</span>
                      <span className="font-semibold text-slate-900">{selectedStyle.category}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Gender & Fit:</span>
                      <span className="font-medium text-slate-900">{selectedStyle.gender}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Fabric Composition:</span>
                      <span className="font-medium text-slate-900">{selectedStyle.fabricComposition}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Fabric Type / Weave:</span>
                      <span className="font-medium text-slate-900">{selectedStyle.fabricType || 'N/A'}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Fabric Weight:</span>
                      <span className="font-mono font-bold text-teal-700">{selectedStyle.gsm ?? selectedStyle.fabricGSM ?? '—'} GSM</span>
                    </div>
                  </div>
                </div>

                <div className="rounded-lg border border-slate-200 p-4 bg-slate-50/50 space-y-2">
                  <span className="font-bold text-slate-900 uppercase tracking-wider text-[11px] block">
                    Sampling & Commercial Target
                  </span>
                  <div className="space-y-1.5 text-slate-700">
                    <div className="flex justify-between">
                      <span className="text-slate-400">Sampling Stage:</span>
                      <span className="font-semibold text-teal-800 bg-teal-50 px-2 py-0.5 rounded border border-teal-200/60">
                        {selectedStyle.sampleStatus}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Development Status:</span>
                      <span className="font-semibold text-slate-900">{selectedStyle.developmentStatus || 'Concept'}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Target FOB Price:</span>
                      <span className="font-mono font-bold text-slate-900 text-sm">
                        ${selectedStyle.targetFOBPrice?.toFixed(2)} / pc
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Standard Lead Time:</span>
                      <span className="font-medium text-slate-900">{selectedStyle.leadTimeDays || 60} days</span>
                    </div>
                  </div>
                </div>
              </div>

              {selectedStyle.styleDescription && (
                <div className="rounded-lg border border-slate-200 p-4 bg-slate-50 space-y-1">
                  <span className="font-bold text-slate-900 uppercase tracking-wider text-[11px] block">
                    Style Description & Construction Notes
                  </span>
                  <p className="text-slate-700 leading-relaxed">{selectedStyle.styleDescription}</p>
                </div>
              )}

              {/* Reference Images Gallery */}
              <div>
                <span className="font-bold text-slate-900 uppercase tracking-wider text-[11px] block mb-2">
                  Reference Sketches & Garment Images ({selectedStyle.referenceImages?.length || 1})
                </span>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {selectedStyle.referenceImages && selectedStyle.referenceImages.length > 0 ? (
                    selectedStyle.referenceImages.map((img, idx) => (
                    <div key={img.id || idx} className="rounded-lg border border-slate-200 bg-slate-100 overflow-hidden">
                      <img
                        src={img.url}
                        alt={img.caption || 'Reference'}
                        className="h-28 w-full object-cover"
                        referrerPolicy="no-referrer"
                      />
                      <div className="p-1.5 text-[10px] text-slate-600 truncate bg-white font-medium">
                        {img.caption || 'Image'}
                      </div>
                    </div>
                  ))
                  ) : (
                    <div className="col-span-full py-4 text-center text-xs text-slate-400 bg-slate-50 rounded-lg border border-dashed border-slate-200">
                      No reference images attached yet.
                    </div>
                  )}
                </div>
              </div>

              {/* Technical Documents */}
              <div>
                <span className="font-bold text-slate-900 uppercase tracking-wider text-[11px] block mb-2">
                  Attached Technical Documents ({selectedStyle.technicalDocuments?.length || 0})
                </span>
                {(!selectedStyle.technicalDocuments || selectedStyle.technicalDocuments.length === 0) ? (
                  <p className="text-slate-400 text-xs italic">No technical documents attached to this style yet.</p>
                ) : (
                  <div className="space-y-1.5">
                    {selectedStyle.technicalDocuments.map((doc) => (
                      <div
                        key={doc.id}
                        className="flex items-center justify-between p-2 rounded-lg border border-slate-200 bg-slate-50"
                      >
                        <div className="flex items-center gap-2">
                          <FileText className="h-4 w-4 text-teal-600" />
                          <span className="font-semibold text-slate-800">{doc.name}</span>
                          {doc.fileSize && <span className="text-[10px] text-slate-400 font-mono">({doc.fileSize})</span>}
                        </div>
                        <span className="text-[10px] text-slate-400 font-mono">{doc.uploadedAt}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Linked Orders */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="font-bold text-slate-900 uppercase tracking-wider text-[11px] block">
                    Linked Purchase Orders ({linkedOrders.length})
                  </span>
                  {onNavigate && (
                    <button
                      onClick={() => {
                        setSelectedStyle(null);
                        onNavigate('orders');
                      }}
                      className="text-teal-700 font-semibold hover:underline text-[11px]"
                    >
                      Open Order Management
                    </button>
                  )}
                </div>

                {linkedOrders.length === 0 ? (
                  <p className="text-slate-400 text-xs italic">No purchase orders created for this style yet.</p>
                ) : (
                  <div className="border border-slate-200 rounded-lg overflow-hidden">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                        <tr>
                          <th className="px-3 py-2 font-semibold">Order / PO #</th>
                          <th className="px-3 py-2 font-semibold">Buyer</th>
                          <th className="px-3 py-2 font-semibold text-right">Order Qty</th>
                          <th className="px-3 py-2 font-semibold text-right">Total USD</th>
                          <th className="px-3 py-2 font-semibold">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {linkedOrders.map((ord) => (
                          <tr key={ord.id} className="hover:bg-slate-50">
                            <td className="px-3 py-2 font-mono font-bold text-slate-900">
                              {ord.orderNumber || ord.poNumber}
                            </td>
                            <td className="px-3 py-2 text-slate-600">{ord.buyerName}</td>
                            <td className="px-3 py-2 text-right font-mono font-medium">
                              {(ord.totalOrderQuantity || ord.orderQty || 0).toLocaleString()} pcs
                            </td>
                            <td className="px-3 py-2 text-right font-mono font-bold text-teal-700">
                              ${(ord.totalOrderValue || ord.totalAmountUSD || 0).toLocaleString()}
                            </td>
                            <td className="px-3 py-2">
                              <span className="rounded bg-teal-50 px-1.5 py-0.5 text-[10px] font-semibold text-teal-800 border border-teal-200/60">
                                {ord.status}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>

            {/* Footer */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 bg-slate-50 px-6 py-3 shrink-0">
              <div className="flex items-center gap-2">
                <button
                  onClick={() => {
                    if (selectedStyle) {
                      storageService.setActiveCadStyle(selectedStyle.styleNumber);
                      onNavigate?.('universal-cad', selectedStyle);
                    }
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#0f284e] px-3.5 py-1.5 text-xs font-bold text-white hover:bg-slate-800 transition-colors shadow-xs"
                >
                  <Scissors className="h-3.5 w-3.5 text-teal-400" />
                  <span>Open in Universal AI CAD Studio</span>
                </button>
                <button
                  onClick={() => handleOpenEdit(selectedStyle)}
                  className="rounded-lg border border-slate-300 bg-white px-3.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
                >
                  Edit Style Details
                </button>
              </div>
              <button
                onClick={() => setSelectedStyle(null)}
                className="rounded-lg bg-slate-900 px-4 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Create / Edit Style Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
          <div className="w-full max-w-2xl rounded-xl bg-white shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[90vh]">
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4 bg-slate-50 shrink-0">
              <h3 className="text-sm font-bold text-slate-900">
                {modalMode === 'create' ? 'Create New Garment Style' : 'Edit Garment Style'}
              </h3>
              <button disabled={saving || imageLoading} onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-slate-700">
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSave} className="p-6 space-y-4 overflow-y-auto flex-1 text-xs">
              <fieldset disabled={saving || imageLoading} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Buyer Organization *</label>
                  <select
                    value={formData.buyerName}
                    onChange={(e) => {
                      const selectedB = buyers.find((b) => b.name === e.target.value);
                      setFormData({
                        ...formData,
                        buyerName: e.target.value,
                        buyerId: selectedB?.id || formData.buyerId,
                      });
                    }}
                    className="w-full rounded-md border border-slate-300 px-3 py-1.5 text-slate-900 focus:border-teal-600 focus:outline-none"
                  >
                    {buyers.map((b) => (
                      <option key={b.id} value={b.name}>
                        {b.name} ({b.country})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Style Number / Ref *</label>
                  <input
                    type="text"
                    required
                    value={formData.styleNumber || ''}
                    onChange={(e) => setFormData({ ...formData, styleNumber: e.target.value })}
                    placeholder="e.g. GF-2026-TS10"
                    className="w-full rounded-md border border-slate-300 px-3 py-1.5 text-slate-900 font-mono uppercase focus:border-teal-600 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">Style Name / Title</label>
                <input
                  type="text"
                  value={formData.styleName || ''}
                  onChange={(e) => setFormData({ ...formData, styleName: e.target.value })}
                  placeholder="e.g. Heavyweight Relaxed Crewneck T-shirt"
                  className="w-full rounded-md border border-slate-300 px-3 py-1.5 text-slate-900 focus:border-teal-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">Style Description & Tech Notes</label>
                <textarea
                  rows={2}
                  value={formData.styleDescription || ''}
                  onChange={(e) => setFormData({ ...formData, styleDescription: e.target.value })}
                  placeholder="Seam construction, trims, sleeve style, collar ribbed details..."
                  className="w-full rounded-md border border-slate-300 px-3 py-1.5 text-slate-900 focus:border-teal-600 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Garment Category *</label>
                  <select
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value as GarmentCategory })}
                    className="w-full rounded-md border border-slate-300 px-2.5 py-1.5 text-slate-900 focus:border-teal-600 focus:outline-none"
                  >
                    {categories.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Season</label>
                  <input
                    type="text"
                    value={formData.season || 'Autumn/Winter 2026'}
                    onChange={(e) => setFormData({ ...formData, season: e.target.value })}
                    className="w-full rounded-md border border-slate-300 px-2.5 py-1.5 text-slate-900 focus:border-teal-600 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Gender</label>
                  <select
                    value={formData.gender || 'Men'}
                    onChange={(e) => setFormData({ ...formData, gender: e.target.value as any })}
                    className="w-full rounded-md border border-slate-300 px-2.5 py-1.5 text-slate-900 focus:border-teal-600 focus:outline-none"
                  >
                    <option value="Men">Men</option>
                    <option value="Women">Women</option>
                    <option value="Kids">Kids</option>
                    <option value="Unisex">Unisex</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Fabric Composition</label>
                  <input
                    type="text"
                    value={formData.fabricComposition || ''}
                    onChange={(e) => setFormData({ ...formData, fabricComposition: e.target.value })}
                    placeholder="e.g. 100% Organic Cotton"
                    className="w-full rounded-md border border-slate-300 px-2.5 py-1.5 text-slate-900 focus:border-teal-600 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Fabric Type / Weave</label>
                  <input
                    type="text"
                    value={formData.fabricType || ''}
                    onChange={(e) => setFormData({ ...formData, fabricType: e.target.value })}
                    placeholder="e.g. Single Jersey, Twill"
                    className="w-full rounded-md border border-slate-300 px-2.5 py-1.5 text-slate-900 focus:border-teal-600 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Fabric Weight (GSM)</label>
                  <input
                    type="number"
                    value={formData.gsm || 200}
                    onChange={(e) => setFormData({ ...formData, gsm: parseInt(e.target.value) || 0 })}
                    className="w-full rounded-md border border-slate-300 px-2.5 py-1.5 text-slate-900 font-mono focus:border-teal-600 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Sample Status</label>
                  <select
                    value={formData.sampleStatus || 'Proto'}
                    onChange={(e) => setFormData({ ...formData, sampleStatus: e.target.value as SampleStatus })}
                    className="w-full rounded-md border border-slate-300 px-2.5 py-1.5 text-slate-900 focus:border-teal-600 focus:outline-none"
                  >
                    <option value="Proto">Proto</option>
                    <option value="Fit">Fit</option>
                    <option value="SMS">SMS (Salesman)</option>
                    <option value="PP">PP (Pre-Production)</option>
                    <option value="Size Set">Size Set</option>
                    <option value="Production">Production</option>
                    <option value="Approved">Approved</option>
                  </select>
                </div>

                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Development Status</label>
                  <select
                    value={formData.developmentStatus || 'Concept'}
                    onChange={(e) => setFormData({ ...formData, developmentStatus: e.target.value as DevelopmentStatus })}
                    className="w-full rounded-md border border-slate-300 px-2.5 py-1.5 text-slate-900 focus:border-teal-600 focus:outline-none"
                  >
                    <option value="Concept">Concept</option>
                    <option value="Tech Pack In Review">Tech Pack In Review</option>
                    <option value="Pattern Ready">Pattern Ready</option>
                    <option value="Costing Done">Costing Done</option>
                    <option value="Production Ready">Production Ready</option>
                    <option value="Dropped">Dropped</option>
                  </select>
                </div>

                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Target FOB Price ($)</label>
                  <input
                    type="number"
                    step="0.05"
                    value={formData.targetFOBPrice || 5.0}
                    onChange={(e) => setFormData({ ...formData, targetFOBPrice: parseFloat(e.target.value) || 0 })}
                    className="w-full rounded-md border border-slate-300 px-2.5 py-1.5 text-slate-900 font-mono focus:border-teal-600 focus:outline-none"
                  />
                </div>
              </div>

              {/* Image Upload Area */}
              <div className="border border-slate-200 rounded-lg p-3.5 space-y-2 bg-slate-50/50">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-slate-800">Upload Reference Images</span>
                  <span className="text-[10px] text-slate-400">JPG, PNG, WebP</span>
                </div>

                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    placeholder="Image caption (e.g. Front Flat Sketch)"
                    value={imageCaptionInput}
                    onChange={(e) => setImageCaptionInput(e.target.value)}
                    className="flex-1 rounded border border-slate-300 px-2.5 py-1 text-slate-900 text-xs"
                  />
                  <label className="inline-flex items-center gap-1 rounded bg-slate-900 px-3 py-1 text-white cursor-pointer hover:bg-slate-800 transition-colors">
                    <Upload className="h-3.5 w-3.5" />
                    <span>Upload Image</span>
                    <input type="file" accept="image/*" onChange={handleImageFileChange} className="hidden" />
                  </label>
                </div>

                {formData.referenceImages && formData.referenceImages.length > 0 && (
                  <div className="flex flex-wrap gap-2 pt-1">
                    {formData.referenceImages.map((img) => (
                      <div key={img.id} className="relative group border border-slate-200 rounded overflow-hidden">
                        <img src={img.url} alt={img.caption} className="h-16 w-16 object-cover" />
                        <button
                          type="button"
                          onClick={() => handleRemoveImage(img.id)}
                          className="absolute top-0.5 right-0.5 bg-red-600 text-white rounded-full p-0.5 opacity-80 hover:opacity-100"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Document Attachment Area */}
              <div className="border border-slate-200 rounded-lg p-3.5 space-y-2 bg-slate-50/50">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-slate-800">Attach Technical Documents</span>
                  <span className="text-[10px] text-slate-400">PDF, Excel, Tech Pack (file name only)</span>
                </div>

                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    placeholder="Document Title (e.g. TechPack_Final.pdf)"
                    value={docNameInput}
                    onChange={(e) => setDocNameInput(e.target.value)}
                    className="flex-1 rounded border border-slate-300 px-2.5 py-1 text-slate-900 text-xs"
                  />
                  <label className="inline-flex items-center gap-1 rounded bg-slate-900 px-3 py-1 text-white cursor-pointer hover:bg-slate-800 transition-colors">
                    <Paperclip className="h-3.5 w-3.5" />
                    <span>Attach Document</span>
                    <input type="file" onChange={handleDocFileChange} className="hidden" />
                  </label>
                </div>

                {formData.technicalDocuments && formData.technicalDocuments.length > 0 && (
                  <div className="space-y-1 pt-1">
                    {formData.technicalDocuments.map((doc) => (
                      <div key={doc.id} className="flex items-center justify-between p-1.5 rounded bg-white border border-slate-200">
                        <span className="font-mono text-slate-800">{doc.name}</span>
                        <button
                          type="button"
                          onClick={() => handleRemoveDoc(doc.id)}
                          className="text-red-500 hover:text-red-700"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              </fieldset>
              {saveError && <p role="alert" className="rounded border border-rose-200 bg-rose-50 p-3 text-rose-800">{saveError}</p>}
              <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="rounded-md px-3.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100"
                >
                  Cancel
                </button>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={saving || imageLoading} onClick={() => void saveStyleInternal(true)}
                    className="inline-flex items-center gap-1.5 rounded-md bg-[#0f284e] px-4 py-1.5 text-xs font-bold text-white hover:bg-slate-800 transition-colors shadow-xs"
                  >
                    <Scissors className="h-3.5 w-3.5 text-teal-400" />
                    <span>Save & Open in Universal AI CAD Studio</span>
                  </button>
                  <button
                    type="submit"
                    disabled={saving || imageLoading}
                    className="rounded-md bg-teal-600 px-4 py-1.5 text-xs font-semibold text-white hover:bg-teal-700 transition-colors"
                  >
                    {saving ? 'Saving…' : imageLoading ? 'Reading image…' : modalMode === 'create' ? 'Create Style' : 'Update Style'}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
