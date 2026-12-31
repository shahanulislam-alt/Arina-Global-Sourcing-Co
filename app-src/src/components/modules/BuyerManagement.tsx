import React, { useEffect, useState } from 'react';
import { useFormDraft } from '../../hooks/useKeptWork';
import {
  Plus,
  Search,
  Building2,
  Mail,
  Phone,
  Globe,
  DollarSign,
  Edit,
  Trash2,
  X,
  Eye,
  Shirt,
  ShoppingBag,
  ExternalLink,
  MapPin,
  Clock,
  Filter,
  CheckCircle2,
  AlertCircle,
  Archive,
  RotateCcw,
  Globe2,
} from 'lucide-react';
import { Buyer, BuyerCategory, BuyerStatus, NavigationModule, GarmentStyle, PurchaseOrder, StoredPresentationFile } from '../../types';
import { storageService } from '../../services/storageService';
import { presentationLibraryService } from '../../services/presentationLibraryService';
import { DemoBadge } from '../common/DemoBadge';

interface BuyerManagementProps {
  onNavigate?: (module: NavigationModule) => void;
}

export const BuyerManagement: React.FC<BuyerManagementProps> = ({ onNavigate }) => {
  const [buyers, setBuyers] = useState<Buyer[]>(() => storageService.getBuyers());
  const [searchQuery, setSearchQuery] = useState('');
  const [countryFilter, setCountryFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState<string>('All');
  const [dataFilter, setDataFilter] = useState<'All' | 'Real' | 'Demo'>('All');

  const [selectedBuyer, setSelectedBuyer] = useState<Buyer | null>(null);
  const [activeProfileTab, setActiveProfileTab] = useState<'profile' | 'styles' | 'orders' | 'costings' | 'presentations'>('profile');

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<'create' | 'edit'>('create');
  const [initialFormData, setInitialFormData] = useState<Partial<Buyer>>({});
  const [archiveFilter, setArchiveFilter] = useState<'Active' | 'Archived' | 'All'>('Active');
  const [libraryPresentations, setLibraryPresentations] = useState<StoredPresentationFile[]>([]);

  // Form State
  const [formData, setFormData] = useState<Partial<Buyer>>({
    name: '',
    code: '',
    country: '',
    contactPerson: '',
    email: '',
    phone: '',
    officeAddress: '',
    buyerCategory: 'Fashion Brand',
    paymentTerms: 'L/C at 90 days from B/L date',
    currency: 'USD',
    status: 'Active',
    remarks: '',
    market: 'Other',
    productCategories: [],
    preferredDepartments: [],
  });

  useEffect(() => {
    let active = true;
    presentationLibraryService.getAllPresentations().then((items) => {
      if (active) setLibraryPresentations(items);
    }).catch(() => {
      if (active) setLibraryPresentations([]);
    });
    return () => { active = false; };
  }, []);

  useFormDraft('buyer-form', isModalOpen, { modalMode, formData, initialFormData },
    (d) => { setModalMode(d.modalMode); setFormData(d.formData); setInitialFormData(d.initialFormData); setIsModalOpen(true); },
    (d) => storageService.getBuyers().find((b) => b.id === d.formData.id));

  // Country options list
  const uniqueCountries = Array.from(new Set(buyers.map((b) => b.country).filter(Boolean)));

  const filteredBuyers = buyers.filter((b) => {
    if (archiveFilter === 'Active' && b.isArchived) return false;
    if (archiveFilter === 'Archived' && !b.isArchived) return false;
    const matchesSearch =
      b.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      b.country.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (b.code && b.code.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (b.contactPerson && b.contactPerson.toLowerCase().includes(searchQuery.toLowerCase()));

    const matchesCountry = countryFilter === 'All' || b.country === countryFilter;
    const matchesStatus = statusFilter === 'All' || b.status === statusFilter;
    const matchesData =
      dataFilter === 'All' ||
      (dataFilter === 'Demo' ? b.isDemo === true : b.isDemo !== true);

    return matchesSearch && matchesCountry && matchesStatus && matchesData;
  });

  const handleOpenCreate = () => {
    setModalMode('create');
    const freshForm: Partial<Buyer> = {
      id: `b-${Date.now()}`,
      name: '',
      code: '',
      country: '',
      contactPerson: '',
      email: '',
      phone: '',
      officeAddress: '',
      buyerCategory: 'Fashion Brand',
      paymentTerms: 'L/C at 90 days from B/L date',
      currency: 'USD',
      status: 'Active',
      remarks: '',
      market: 'Other',
      productCategories: [],
      preferredDepartments: [],
      isDemo: false,
    };
    setFormData(freshForm);
    setInitialFormData(freshForm);
    setIsModalOpen(true);
  };

  const handleOpenEdit = (buyer: Buyer, e?: React.MouseEvent) => {
    e?.stopPropagation();
    setModalMode('edit');
    setFormData({
      ...buyer,
      officeAddress: buyer.officeAddress || buyer.headquarters || '',
      remarks: buyer.remarks || buyer.notes || '',
    });
    setInitialFormData({
      ...buyer,
      officeAddress: buyer.officeAddress || buyer.headquarters || '',
      remarks: buyer.remarks || buyer.notes || '',
    });
    setIsModalOpen(true);
  };

  const handleArchive = (buyerId: string, buyerName: string, e?: React.MouseEvent) => {
    e?.stopPropagation();
    if (window.confirm(`Archive "${buyerName}"? Its linked styles, orders, presentations, and costing records will be kept.`)) {
      const buyer = buyers.find((item) => item.id === buyerId);
      if (!buyer) return;
      storageService.saveBuyer({ ...buyer, isArchived: true, updatedAt: new Date().toISOString() });
      const updated = storageService.getBuyers();
      setBuyers(updated);
      if (selectedBuyer?.id === buyerId) setSelectedBuyer(null);
    }
  };

  const handleRestore = (buyerId: string, buyerName: string, e?: React.MouseEvent) => {
    e?.stopPropagation();
    if (!window.confirm(`Restore "${buyerName}" to active buyer records?`)) return;
    const buyer = buyers.find((item) => item.id === buyerId);
    if (!buyer) return;
    storageService.saveBuyer({ ...buyer, isArchived: false, updatedAt: new Date().toISOString() });
    setBuyers(storageService.getBuyers());
  };

  const handleCloseForm = () => {
    if (JSON.stringify(formData) !== JSON.stringify(initialFormData) &&
      !window.confirm('Discard the unsaved buyer changes?')) return;
    setIsModalOpen(false);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name?.trim()) {
      alert('Buyer Company Name is required.');
      return;
    }
    if (!formData.country?.trim()) {
      alert('Country is required.');
      return;
    }
    if (formData.email?.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email.trim())) {
      alert('Enter a valid email address.');
      return;
    }
    if (formData.website?.trim() && !/^https?:\/\//i.test(formData.website.trim())) {
      alert('Enter a website address starting with https:// or http://.');
      return;
    }

    const generatedCode =
      formData.code?.trim() ||
      formData.name
        .split(' ')
        .slice(0, 2)
        .map((w) => w[0])
        .join('')
        .toUpperCase() + '-' + (formData.country?.slice(0, 2).toUpperCase() || 'GL');

    const buyerToSave: Buyer = {
      id: formData.id || `b-${Date.now()}`,
      name: formData.name.trim(),
      code: generatedCode,
      country: formData.country?.trim() || 'International',
      contactPerson: formData.contactPerson?.trim() || '',
      email: formData.email?.trim() || '',
      phone: formData.phone?.trim() || '',
      officeAddress: formData.officeAddress?.trim() || '',
      headquarters: formData.officeAddress?.trim() || '',
      buyerCategory: formData.buyerCategory || 'Fashion Brand',
      paymentTerms: formData.paymentTerms?.trim() || '',
      currency: (formData.currency as any) || 'USD',
      status: (formData.status as BuyerStatus) || 'Active',
      market: formData.market || 'Other',
      website: formData.website?.trim() || '',
      productCategories: formData.productCategories || [],
      preferredDepartments: formData.preferredDepartments || [],
      targetRetailPrice: formData.targetRetailPrice === undefined ? undefined : Number(formData.targetRetailPrice),
      targetFOBPrice: formData.targetFOBPrice === undefined ? undefined : Number(formData.targetFOBPrice),
      complianceRequirements: formData.complianceRequirements?.trim() || '',
      qualityRequirements: formData.qualityRequirements?.trim() || '',
      createdAt: formData.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      isArchived: formData.isArchived || false,
      remarks: formData.remarks?.trim() || '',
      notes: formData.remarks?.trim() || '',
      incoTerms: formData.incoTerms || 'FOB Chittagong',
      targetMarginPct: formData.targetMarginPct || 15.0,
      activeStylesCount: formData.activeStylesCount ?? 0,
      totalOrdersCount: formData.totalOrdersCount ?? 0,
      totalOrderValueUSD: formData.totalOrderValueUSD ?? 0,
      isDemo: formData.isDemo ?? false,
    };

    storageService.saveBuyer(buyerToSave);
    const updated = storageService.getBuyers();
    setBuyers(updated);
    setIsModalOpen(false);

    if (selectedBuyer?.id === buyerToSave.id) {
      setSelectedBuyer(buyerToSave);
    }
  };

  // Pull related styles & orders when a buyer profile is viewed
  const buyerStyles: GarmentStyle[] = selectedBuyer ? storageService.getStylesByBuyer(selectedBuyer.id) : [];
  const buyerOrders: PurchaseOrder[] = selectedBuyer ? storageService.getOrdersByBuyer(selectedBuyer.id) : [];
  const buyerCostings = selectedBuyer ? storageService.getCostings().filter((cost) => cost.buyerName?.trim().toLowerCase() === selectedBuyer.name.trim().toLowerCase()) : [];
  const buyerPresentations = selectedBuyer ? libraryPresentations.filter((pres) => pres.buyerName?.trim().toLowerCase() === selectedBuyer.name.trim().toLowerCase()) : [];
  const totalSpend = buyerOrders.reduce((sum, o) => sum + (o.totalOrderValue || o.totalAmountUSD || 0), 0);

  return (
    <div className="space-y-6">
      {/* Module Title & Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-lg font-bold text-slate-900 tracking-tight">Buyer Management</h2>
            <DemoBadge label="MERCHANDISING DIRECTORY" />
          </div>
          <p className="text-xs text-slate-500">
            Maintain international fashion brands, retail buyers, buying houses, commercial payment terms, and related order portfolios.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={handleOpenCreate}
            className="inline-flex items-center gap-1.5 rounded-lg bg-teal-600 px-3.5 py-2 text-xs font-semibold text-white shadow-xs hover:bg-teal-700 transition-colors"
          >
            <Plus className="h-4 w-4" />
            <span>Add New Buyer</span>
          </button>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-3 bg-white p-3.5 rounded-xl border border-slate-200 shadow-xs text-xs">
        {/* Search */}
        <div className="md:col-span-4 relative">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search by company, country, contact person, code..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="h-9 w-full rounded-lg border border-slate-300 pl-9 pr-3 text-xs focus:border-teal-600 focus:outline-none"
          />
        </div>

        {/* Filter by Country */}
        <div className="md:col-span-2">
          <select
            value={countryFilter}
            onChange={(e) => setCountryFilter(e.target.value)}
            className="h-9 w-full rounded-lg border border-slate-300 px-3 text-xs text-slate-800 focus:border-teal-600 focus:outline-none"
          >
            <option value="All">All Countries</option>
            {uniqueCountries.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>

        {/* Filter by Status */}
        <div className="md:col-span-2">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="h-9 w-full rounded-lg border border-slate-300 px-3 text-xs text-slate-800 focus:border-teal-600 focus:outline-none"
          >
            <option value="All">All Statuses</option>
            <option value="Active">Active</option>
            <option value="Inactive">Inactive</option>
            <option value="Lead">Lead</option>
            <option value="Suspended">Suspended</option>
          </select>
        </div>

        <div className="md:col-span-2">
          <select value={archiveFilter} onChange={(e) => setArchiveFilter(e.target.value as typeof archiveFilter)} className="h-9 w-full rounded-lg border border-slate-300 px-3 text-xs text-slate-800">
            <option value="Active">Active buyers</option>
            <option value="Archived">Archived buyers</option>
            <option value="All">All buyers</option>
          </select>
        </div>

        {/* Filter Demo vs Real */}
        <div className="md:col-span-2">
          <select
            value={dataFilter}
            onChange={(e) => setDataFilter(e.target.value as any)}
            className="h-9 w-full rounded-lg border border-slate-300 px-3 text-xs text-slate-800 focus:border-teal-600 focus:outline-none"
          >
            <option value="All">All Records ({buyers.length})</option>
            <option value="Real">Real Records ({buyers.filter((b) => !b.isDemo).length})</option>
            <option value="Demo">Demo Only ({buyers.filter((b) => b.isDemo).length})</option>
          </select>
        </div>
      </div>

      {/* Buyer Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {filteredBuyers.length === 0 ? (
          <div className="col-span-full rounded-xl border border-dashed border-slate-300 bg-white p-12 text-center">
            <Building2 className="mx-auto h-10 w-10 text-slate-300 mb-2" />
            <h3 className="text-sm font-semibold text-slate-900">No buyers found</h3>
            <p className="text-xs text-slate-500 mt-1">Try adjusting your search criteria or add a new buyer.</p>
            <button
              onClick={handleOpenCreate}
              className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-teal-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-teal-700"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add Buyer</span>
            </button>
          </div>
        ) : (
          filteredBuyers.map((buyer) => {
            const stylesCount = storageService.getStylesByBuyer(buyer.id).length || buyer.activeStylesCount || 0;
            const ordersCount = storageService.getOrdersByBuyer(buyer.id).length || buyer.totalOrdersCount || 0;

            return (
              <div
                key={buyer.id}
                onClick={() => setSelectedBuyer(buyer)}
                className={`group relative cursor-pointer rounded-xl border border-slate-200 bg-white p-5 shadow-xs hover:border-teal-500/50 hover:shadow-md transition-all flex flex-col justify-between ${buyer.isArchived ? 'opacity-75' : ''}`}
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-teal-50 text-teal-800 font-bold text-xs font-mono shrink-0 border border-teal-100">
                        {buyer.code?.split('-')[0] || buyer.name.slice(0, 2).toUpperCase()}
                      </div>
                      <div>
                        <div className="flex items-center gap-1.5">
                          <h3 className="text-sm font-bold text-slate-900 leading-tight group-hover:text-teal-700 transition-colors">
                            {buyer.name}
                          </h3>
                          {buyer.isArchived && <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[9px] font-bold uppercase text-amber-800">Archived</span>}
                        </div>
                        <div className="flex items-center gap-2 text-[11px] text-slate-500 mt-0.5">
                          <span>{buyer.country}</span>
                          <span>·</span>
                          <span className="font-mono text-slate-400">{buyer.code}</span>
                          {buyer.isDemo && (
                            <>
                              <span>·</span>
                              <span className="text-[10px] text-amber-700 font-semibold">DEMO</span>
                            </>
                          )}
                        </div>
                      </div>
                    </div>

                    <span
                      className={`inline-flex items-center px-2 py-0.5 text-[10px] font-semibold rounded ${
                        buyer.status === 'Active'
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200/60'
                          : buyer.status === 'Inactive'
                          ? 'bg-slate-100 text-slate-600'
                          : buyer.status === 'Lead'
                          ? 'bg-blue-50 text-blue-700 border border-blue-200/60'
                          : 'bg-red-50 text-red-700'
                      }`}
                    >
                      {buyer.status}
                    </span>
                  </div>

                  {buyer.buyerCategory && (
                    <div className="mt-3">
                      <span className="text-[11px] font-medium text-slate-600 bg-slate-50 border border-slate-200/60 rounded px-2 py-0.5">
                        {buyer.buyerCategory}
                      </span>
                    </div>
                  )}

                  <div className="mt-3 space-y-1.5 border-t border-slate-100 pt-3 text-xs text-slate-600">
                    {buyer.contactPerson && (
                      <div className="flex items-center gap-2 truncate">
                        <span className="text-slate-400 w-16 shrink-0">Contact:</span>
                        <span className="font-medium text-slate-800 truncate">{buyer.contactPerson}</span>
                      </div>
                    )}
                    {buyer.email && (
                      <div className="flex items-center gap-2 truncate">
                        <span className="text-slate-400 w-16 shrink-0">Email:</span>
                        <span className="truncate font-mono text-[11px] text-slate-700">{buyer.email}</span>
                      </div>
                    )}
                    {buyer.paymentTerms && (
                      <div className="flex items-center gap-2 truncate">
                        <span className="text-slate-400 w-16 shrink-0">Payment:</span>
                        <span className="truncate font-medium text-slate-800">{buyer.paymentTerms}</span>
                      </div>
                    )}
                  </div>

                  {/* Quick style and order tally */}
                  <div className="mt-4 grid grid-cols-3 gap-2 rounded-lg bg-slate-50 p-2.5 text-center text-xs">
                    <div>
                      <span className="text-[10px] text-slate-400 block">Styles</span>
                      <span className="font-bold font-mono text-slate-800">{stylesCount}</span>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-400 block">Orders</span>
                      <span className="font-bold font-mono text-slate-800">{ordersCount}</span>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-400 block">Currency</span>
                      <span className="font-bold font-mono text-teal-700">{buyer.currency || 'USD'}</span>
                    </div>
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
                  <span className="text-xs text-teal-700 font-semibold flex items-center gap-1 group-hover:underline">
                    <Eye className="h-3.5 w-3.5" />
                    <span>View Profile & Orders</span>
                  </span>

                  <div className="flex items-center gap-1">
                    <button
                      onClick={(e) => handleOpenEdit(buyer, e)}
                      className="rounded p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition-colors"
                      title="Edit Buyer"
                    >
                      <Edit className="h-3.5 w-3.5" />
                    </button>
                    {buyer.isArchived ? (
                      <button onClick={(e) => handleRestore(buyer.id, buyer.name, e)} className="rounded p-1.5 text-slate-400 hover:bg-emerald-50 hover:text-emerald-700" title="Restore buyer">
                        <RotateCcw className="h-3.5 w-3.5" />
                      </button>
                    ) : (
                      <button onClick={(e) => handleArchive(buyer.id, buyer.name, e)} className="rounded p-1.5 text-slate-400 hover:bg-amber-50 hover:text-amber-700" title="Archive buyer">
                        <Archive className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* View Buyer Profile & Related Styles / Orders Drawer / Modal */}
      {selectedBuyer && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
          <div className="w-full max-w-3xl rounded-xl bg-white shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[90vh]">
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4 bg-slate-50 shrink-0">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-teal-600 text-white font-bold font-mono text-sm">
                  {selectedBuyer.code?.slice(0, 2) || selectedBuyer.name.slice(0, 2).toUpperCase()}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-base font-bold text-slate-900">{selectedBuyer.name}</h3>
                    {selectedBuyer.isDemo && <DemoBadge label="DEMO RECORD" />}
                  </div>
                  <p className="text-xs text-slate-500">
                    {selectedBuyer.country} · {selectedBuyer.buyerCategory || 'Brand'} · Code: {selectedBuyer.code}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setSelectedBuyer(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-200 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Profile Tab Navigation */}
            <div className="flex items-center gap-4 border-b border-slate-200 px-6 bg-white text-xs font-semibold shrink-0">
              <button
                onClick={() => setActiveProfileTab('profile')}
                className={`py-3 border-b-2 transition-colors ${
                  activeProfileTab === 'profile'
                    ? 'border-teal-600 text-teal-700'
                    : 'border-transparent text-slate-600 hover:text-slate-900'
                }`}
              >
                Buyer Profile & Commercial Terms
              </button>
              <button
                onClick={() => setActiveProfileTab('styles')}
                className={`py-3 border-b-2 transition-colors ${
                  activeProfileTab === 'styles'
                    ? 'border-teal-600 text-teal-700'
                    : 'border-transparent text-slate-600 hover:text-slate-900'
                }`}
              >
                Related Styles ({buyerStyles.length})
              </button>
              <button
                onClick={() => setActiveProfileTab('orders')}
                className={`py-3 border-b-2 transition-colors ${
                  activeProfileTab === 'orders'
                    ? 'border-teal-600 text-teal-700'
                    : 'border-transparent text-slate-600 hover:text-slate-900'
                }`}
              >
                Related Orders ({buyerOrders.length})
              </button>
              <button
                onClick={() => setActiveProfileTab('costings')}
                className={`py-3 border-b-2 transition-colors ${activeProfileTab === 'costings' ? 'border-teal-600 text-teal-700' : 'border-transparent text-slate-600 hover:text-slate-900'}`}
              >
                Costings ({buyerCostings.length})
              </button>
              <button
                onClick={() => setActiveProfileTab('presentations')}
                className={`py-3 border-b-2 transition-colors ${activeProfileTab === 'presentations' ? 'border-teal-600 text-teal-700' : 'border-transparent text-slate-600 hover:text-slate-900'}`}
              >
                Presentations ({buyerPresentations.length})
              </button>
            </div>

            {/* Tab Contents (Scrollable) */}
            <div className="p-6 overflow-y-auto flex-1 text-xs space-y-5">
              {activeProfileTab === 'profile' && (
                <div className="space-y-5">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="rounded-lg border border-slate-200 p-4 space-y-2 bg-slate-50/50">
                      <span className="font-bold text-slate-900 uppercase tracking-wider text-[11px] block">
                        Contact Information
                      </span>
                      <div className="space-y-1.5 text-slate-700">
                        <div>
                          <span className="text-slate-400 block text-[10px]">Contact Person:</span>
                          <span className="font-semibold text-slate-900">{selectedBuyer.contactPerson || 'N/A'}</span>
                        </div>
                        <div>
                          <span className="text-slate-400 block text-[10px]">Email Address:</span>
                          <span className="font-mono text-slate-900">{selectedBuyer.email || 'N/A'}</span>
                        </div>
                        <div>
                          <span className="text-slate-400 block text-[10px]">Phone Number:</span>
                          <span className="font-mono text-slate-900">{selectedBuyer.phone || 'N/A'}</span>
                        </div>
                        <div>
                          <span className="text-slate-400 block text-[10px]">Office Address:</span>
                          <span className="text-slate-800">{selectedBuyer.officeAddress || selectedBuyer.headquarters || 'N/A'}</span>
                        </div>
                        <div>
                          <span className="text-slate-400 block text-[10px]">Website:</span>
                          {selectedBuyer.website ? <a href={selectedBuyer.website} target="_blank" rel="noreferrer" className="font-medium text-teal-700 hover:underline">{selectedBuyer.website}</a> : <span>N/A</span>}
                        </div>
                        <div>
                          <span className="text-slate-400 block text-[10px]">Market:</span>
                          <span className="font-semibold text-slate-900">{selectedBuyer.market || 'Other'}</span>
                        </div>
                      </div>
                    </div>

                    <div className="rounded-lg border border-slate-200 p-4 space-y-2 bg-slate-50/50">
                      <span className="font-bold text-slate-900 uppercase tracking-wider text-[11px] block">
                        Commercial Terms
                      </span>
                      <div className="space-y-1.5 text-slate-700">
                        <div>
                          <span className="text-slate-400 block text-[10px]">Payment Terms:</span>
                          <span className="font-semibold text-slate-900">{selectedBuyer.paymentTerms || 'Not set'}</span>
                        </div>
                        <div>
                          <span className="text-slate-400 block text-[10px]">Trading Currency:</span>
                          <span className="font-mono font-bold text-teal-700">{selectedBuyer.currency || 'USD'}</span>
                        </div>
                        <div>
                          <span className="text-slate-400 block text-[10px]">Delivery Incoterms:</span>
                          <span className="font-mono text-slate-900">{selectedBuyer.incoTerms || 'FOB Chittagong'}</span>
                        </div>
                        <div>
                          <span className="text-slate-400 block text-[10px]">Account Status:</span>
                          <span className="font-semibold text-emerald-700">{selectedBuyer.status}</span>
                        </div>
                        <div>
                          <span className="text-slate-400 block text-[10px]">Target Retail / FOB:</span>
                          <span className="font-mono text-slate-900">{selectedBuyer.targetRetailPrice != null ? `${selectedBuyer.currency} ${selectedBuyer.targetRetailPrice.toFixed(2)}` : 'N/A'} / {selectedBuyer.targetFOBPrice != null ? `${selectedBuyer.currency} ${selectedBuyer.targetFOBPrice.toFixed(2)}` : 'N/A'}</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {selectedBuyer.remarks && (
                    <div className="rounded-lg border border-slate-200 p-4 bg-slate-50 space-y-1">
                      <span className="font-bold text-slate-900 uppercase tracking-wider text-[11px] block">
                        Remarks & Compliance Notes
                      </span>
                      <p className="text-slate-700 leading-relaxed">{selectedBuyer.remarks}</p>
                    </div>
                  )}

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div className="rounded-lg border border-slate-200 p-4 bg-white">
                      <span className="font-bold text-slate-900 uppercase tracking-wider text-[11px] block mb-2">Product preferences</span>
                      <p className="text-slate-700 mb-2"><strong>Categories:</strong> {selectedBuyer.productCategories?.join(', ') || 'Not specified'}</p>
                      <p className="text-slate-700"><strong>Departments:</strong> {selectedBuyer.preferredDepartments?.join(', ') || 'Not specified'}</p>
                    </div>
                    <div className="rounded-lg border border-slate-200 p-4 bg-white">
                      <span className="font-bold text-slate-900 uppercase tracking-wider text-[11px] block mb-2">Quality & compliance</span>
                      <p className="text-slate-700"><strong>Quality:</strong> {selectedBuyer.qualityRequirements || 'Not specified'}</p>
                      <p className="text-slate-700 mt-1"><strong>Compliance:</strong> {selectedBuyer.complianceRequirements || 'Not specified'}</p>
                    </div>
                  </div>
                  <div className="text-[10px] text-slate-400">Created: {selectedBuyer.createdAt ? new Date(selectedBuyer.createdAt).toLocaleString() : 'Legacy record'} · Updated: {selectedBuyer.updatedAt ? new Date(selectedBuyer.updatedAt).toLocaleString() : 'Legacy record'}</div>

                  <div className="flex justify-end gap-2 pt-3 border-t border-slate-200">
                    <button
                      onClick={() => handleOpenEdit(selectedBuyer)}
                      className="rounded-lg border border-slate-300 px-3.5 py-1.5 font-medium text-slate-700 hover:bg-slate-50 transition-colors"
                    >
                      Edit Buyer Information
                    </button>
                  </div>
                </div>
              )}

              {activeProfileTab === 'styles' && (
                <div className="space-y-3">
                  {buyerStyles.length === 0 ? (
                    <div className="p-8 text-center text-slate-500">
                      <Shirt className="h-8 w-8 mx-auto text-slate-300 mb-2" />
                      <p>No styles created for this buyer yet.</p>
                      {onNavigate && (
                        <button
                          onClick={() => {
                            setSelectedBuyer(null);
                            onNavigate('styles');
                          }}
                          className="mt-2 text-teal-700 font-semibold hover:underline"
                        >
                          Go to Style Management to add one
                        </button>
                      )}
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {buyerStyles.map((style) => (
                        <div
                          key={style.id}
                          className="flex items-center gap-3 p-3 rounded-lg border border-slate-200 bg-white hover:border-teal-400 transition-colors"
                        >
                          {style.imageUrl || style.referenceImages?.[0]?.url ? (
                            <img
                              src={style.imageUrl || style.referenceImages?.[0]?.url}
                              alt={style.styleName}
                              className="h-12 w-12 rounded object-cover border border-slate-200 shrink-0"
                              referrerPolicy="no-referrer"
                            />
                          ) : (
                            <div className="h-12 w-12 rounded bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-400 shrink-0">
                              <Shirt className="h-6 w-6 text-teal-600/70" />
                            </div>
                          )}
                          <div className="min-w-0 flex-1">
                            <span className="font-mono font-bold text-slate-900 block truncate">{style.styleNumber}</span>
                            <span className="text-[11px] text-slate-600 block truncate">{style.styleName}</span>
                            <div className="flex items-center gap-2 text-[10px] text-slate-400 mt-0.5">
                              <span>{style.category}</span>
                              <span>·</span>
                              <span className="font-mono text-teal-700 font-semibold">${style.targetFOBPrice?.toFixed(2)} FOB</span>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {activeProfileTab === 'orders' && (
                <div className="space-y-3">
                  {buyerOrders.length === 0 ? (
                    <div className="p-8 text-center text-slate-500">
                      <ShoppingBag className="h-8 w-8 mx-auto text-slate-300 mb-2" />
                      <p>No purchase orders registered for this buyer yet.</p>
                      {onNavigate && (
                        <button
                          onClick={() => {
                            setSelectedBuyer(null);
                            onNavigate('orders');
                          }}
                          className="mt-2 text-teal-700 font-semibold hover:underline"
                        >
                          Go to Order Management to create one
                        </button>
                      )}
                    </div>
                  ) : (
                    <div className="border border-slate-200 rounded-lg overflow-hidden">
                      <table className="w-full text-left text-xs">
                        <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                          <tr>
                            <th className="px-4 py-2.5 font-semibold">Order / PO #</th>
                            <th className="px-4 py-2.5 font-semibold">Style Reference</th>
                            <th className="px-4 py-2.5 font-semibold text-right">Order Qty</th>
                            <th className="px-4 py-2.5 font-semibold text-right">Total Value</th>
                            <th className="px-4 py-2.5 font-semibold">Shipment Date</th>
                            <th className="px-4 py-2.5 font-semibold">Status</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {buyerOrders.map((ord) => (
                            <tr key={ord.id} className="hover:bg-slate-50/70">
                              <td className="px-4 py-2.5 font-mono font-bold text-slate-900">
                                {ord.orderNumber || ord.poNumber}
                              </td>
                              <td className="px-4 py-2.5 font-semibold text-slate-800">{ord.styleNumber}</td>
                              <td className="px-4 py-2.5 text-right font-mono">
                                {(ord.totalOrderQuantity || ord.orderQty || 0).toLocaleString()} pcs
                              </td>
                              <td className="px-4 py-2.5 text-right font-mono font-bold text-teal-700">
                                ${(ord.totalOrderValue || ord.totalAmountUSD || 0).toLocaleString()}
                              </td>
                              <td className="px-4 py-2.5 font-mono text-slate-600">{ord.shipmentDate}</td>
                              <td className="px-4 py-2.5">
                                <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-semibold bg-teal-50 text-teal-800 border border-teal-200/60">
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
              )}

              {activeProfileTab === 'costings' && (
                buyerCostings.length ? <div className="space-y-2">{buyerCostings.map((cost) => <div key={cost.id} className="flex items-center justify-between rounded-lg border border-slate-200 bg-white p-3"><div><strong>{cost.styleNumber}</strong><div className="text-[10px] text-slate-500">{cost.quoteRef}</div></div><div className="text-right"><div className="font-mono font-bold text-teal-700">{cost.calculatedFOBPerPc.toFixed(2)} {selectedBuyer.currency}/pc</div><div className="text-[10px] text-slate-500">{cost.orderQty.toLocaleString()} pcs</div></div></div>)}<button onClick={() => { setSelectedBuyer(null); onNavigate?.('fob-costing'); }} className="text-teal-700 font-semibold hover:underline">Open FOB Costing</button></div> : <div className="p-8 text-center text-slate-500">No saved FOB costings for this buyer yet.</div>
              )}

              {activeProfileTab === 'presentations' && (
                buyerPresentations.length ? <div className="space-y-2">{buyerPresentations.map((pres) => <div key={pres.id} className="rounded-lg border border-slate-200 bg-white p-3"><strong>{pres.title}</strong><div className="mt-1 text-[10px] text-slate-500">{pres.season} · {pres.category} · {pres.slideCount} slides</div></div>)}<button onClick={() => { setSelectedBuyer(null); onNavigate?.('presentation-library'); }} className="text-teal-700 font-semibold hover:underline">Open Presentation Library</button></div> : <div className="p-8 text-center text-slate-500">No saved presentation matched this buyer name. Match the buyer name when saving a presentation to link it here.</div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Add / Edit Buyer Modal Form */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
          <div className="w-full max-w-2xl rounded-xl bg-white shadow-2xl border border-slate-200 overflow-hidden">
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4 bg-slate-50">
              <h3 className="text-sm font-bold text-slate-900">
                {modalMode === 'create' ? 'Add New Fashion Buyer' : 'Edit Buyer Profile'}
              </h3>
              <button onClick={handleCloseForm} className="text-slate-400 hover:text-slate-700" aria-label="Close buyer form">
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSave} className="p-6 space-y-4 max-h-[80vh] overflow-y-auto text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Buyer Company Name *</label>
                  <input
                    type="text"
                    required
                    value={formData.name || ''}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="e.g. H&M Hennes & Mauritz GBC"
                    className="w-full rounded-md border border-slate-300 px-3 py-1.5 text-slate-900 focus:border-teal-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Buyer Country *</label>
                  <input
                    type="text"
                    required
                    value={formData.country || ''}
                    onChange={(e) => setFormData({ ...formData, country: e.target.value })}
                    placeholder="e.g. Sweden, Germany, USA"
                    className="w-full rounded-md border border-slate-300 px-3 py-1.5 text-slate-900 focus:border-teal-600 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Country / Market Region *</label>
                  <select value={formData.market || 'Other'} onChange={(e) => setFormData({ ...formData, market: e.target.value as Buyer['market'] })} className="w-full rounded-md border border-slate-300 px-3 py-1.5 text-slate-900">
                    <option value="USA">USA</option><option value="UK">UK</option><option value="EU">EU</option><option value="Other">Other</option>
                  </select>
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Brand Website</label>
                  <input type="url" value={formData.website || ''} onChange={(e) => setFormData({ ...formData, website: e.target.value })} placeholder="https://brand.com" className="w-full rounded-md border border-slate-300 px-3 py-1.5 text-slate-900" />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Contact Person</label>
                  <input
                    type="text"
                    value={formData.contactPerson || ''}
                    onChange={(e) => setFormData({ ...formData, contactPerson: e.target.value })}
                    placeholder="e.g. Karin Lindqvist"
                    className="w-full rounded-md border border-slate-300 px-3 py-1.5 text-slate-900 focus:border-teal-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Email Address</label>
                  <input
                    type="email"
                    value={formData.email || ''}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    placeholder="sourcing@brand.com"
                    className="w-full rounded-md border border-slate-300 px-3 py-1.5 text-slate-900 focus:border-teal-600 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Phone Number</label>
                  <input
                    type="text"
                    value={formData.phone || ''}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    placeholder="e.g. +46 8 796 5500"
                    className="w-full rounded-md border border-slate-300 px-3 py-1.5 text-slate-900 focus:border-teal-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Buyer Category</label>
                  <select
                    value={formData.buyerCategory || 'Fashion Brand'}
                    onChange={(e) => setFormData({ ...formData, buyerCategory: e.target.value as BuyerCategory })}
                    className="w-full rounded-md border border-slate-300 px-3 py-1.5 text-slate-900 focus:border-teal-600 focus:outline-none"
                  >
                    <option value="Fashion Brand">Fashion Brand</option>
                    <option value="Department Store">Department Store</option>
                    <option value="Retailer">Retailer</option>
                    <option value="Buying House">Buying House</option>
                    <option value="Wholesaler">Wholesaler</option>
                    <option value="Private Label">Private Label</option>
                    <option value="E-Commerce">E-Commerce</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">Office Address</label>
                <input
                  type="text"
                  value={formData.officeAddress || ''}
                  onChange={(e) => setFormData({ ...formData, officeAddress: e.target.value })}
                  placeholder="e.g. Mäster Samuelsgatan 46A, 106 38 Stockholm, Sweden"
                  className="w-full rounded-md border border-slate-300 px-3 py-1.5 text-slate-900 focus:border-teal-600 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Product Categories</label>
                  <input type="text" value={(formData.productCategories || []).join(', ')} onChange={(e) => setFormData({ ...formData, productCategories: e.target.value.split(',').map((v) => v.trim()).filter(Boolean) })} placeholder="Jersey, woven, outerwear, knitwear" className="w-full rounded-md border border-slate-300 px-3 py-1.5 text-slate-900" />
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Preferred Departments</label>
                  <input type="text" value={(formData.preferredDepartments || []).join(', ')} onChange={(e) => setFormData({ ...formData, preferredDepartments: e.target.value.split(',').map((v) => v.trim()).filter(Boolean) })} placeholder="Ladies, menswear, kidswear" className="w-full rounded-md border border-slate-300 px-3 py-1.5 text-slate-900" />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Target Retail Price ({formData.currency || 'USD'})</label>
                  <input type="number" min="0" step="0.01" value={formData.targetRetailPrice ?? ''} onChange={(e) => setFormData({ ...formData, targetRetailPrice: e.target.value === '' ? undefined : Number(e.target.value) })} placeholder="Optional" className="w-full rounded-md border border-slate-300 px-3 py-1.5 text-slate-900" />
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Target FOB Price ({formData.currency || 'USD'})</label>
                  <input type="number" min="0" step="0.01" value={formData.targetFOBPrice ?? ''} onChange={(e) => setFormData({ ...formData, targetFOBPrice: e.target.value === '' ? undefined : Number(e.target.value) })} placeholder="Optional" className="w-full rounded-md border border-slate-300 px-3 py-1.5 text-slate-900" />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Payment Terms</label>
                  <input
                    type="text"
                    value={formData.paymentTerms || ''}
                    onChange={(e) => setFormData({ ...formData, paymentTerms: e.target.value })}
                    placeholder="e.g. L/C at 90 days"
                    className="w-full rounded-md border border-slate-300 px-3 py-1.5 text-slate-900 focus:border-teal-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Trading Currency</label>
                  <select
                    value={formData.currency || 'USD'}
                    onChange={(e) => setFormData({ ...formData, currency: e.target.value as any })}
                    className="w-full rounded-md border border-slate-300 px-3 py-1.5 text-slate-900 focus:border-teal-600 focus:outline-none"
                  >
                    <option value="USD">USD ($)</option>
                    <option value="EUR">EUR (€)</option>
                    <option value="GBP">GBP (£)</option>
                    <option value="BDT">BDT (৳)</option>
                  </select>
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Buyer Status</label>
                  <select
                    value={formData.status || 'Active'}
                    onChange={(e) => setFormData({ ...formData, status: e.target.value as BuyerStatus })}
                    className="w-full rounded-md border border-slate-300 px-3 py-1.5 text-slate-900 focus:border-teal-600 focus:outline-none"
                  >
                    <option value="Active">Active</option>
                    <option value="Inactive">Inactive</option>
                    <option value="Lead">Lead</option>
                    <option value="Suspended">Suspended</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">Remarks & Notes</label>
                <textarea
                  rows={2}
                  value={formData.remarks || ''}
                  onChange={(e) => setFormData({ ...formData, remarks: e.target.value })}
                  placeholder="Testing requirements, delivery preferences, or buyer notes..."
                  className="w-full rounded-md border border-slate-300 px-3 py-1.5 text-slate-900 focus:border-teal-600 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Compliance Requirements</label>
                  <textarea rows={2} value={formData.complianceRequirements || ''} onChange={(e) => setFormData({ ...formData, complianceRequirements: e.target.value })} placeholder="Required standards, certifications, audit expectations" className="w-full rounded-md border border-slate-300 px-3 py-1.5 text-slate-900" />
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Quality Requirements</label>
                  <textarea rows={2} value={formData.qualityRequirements || ''} onChange={(e) => setFormData({ ...formData, qualityRequirements: e.target.value })} placeholder="Inspection, testing, workmanship, or tolerance notes" className="w-full rounded-md border border-slate-300 px-3 py-1.5 text-slate-900" />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={handleCloseForm}
                  className="rounded-md px-3.5 py-1.5 font-medium text-slate-600 hover:bg-slate-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-md bg-teal-600 px-4 py-1.5 font-semibold text-white hover:bg-teal-700 transition-colors"
                >
                  {modalMode === 'create' ? 'Save Buyer' : 'Update Buyer'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
