import React, { useState, useMemo } from 'react';
import { useFormDraft } from '../../hooks/useKeptWork';
import {
  PackageCheck,
  Search,
  Filter,
  Plus,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Building2,
  FileSpreadsheet,
  Download,
  Calendar,
  Layers,
  ArrowRight,
  ArrowLeft,
  X,
  ShieldCheck,
  Check,
  Tag,
  RefreshCw,
} from 'lucide-react';
import { AccessoryStatusItem, NavigationModule } from '../../types';
import { storageService } from '../../services/storageService';

interface AccessoriesInHouseStatusProps {
  onNavigate?: (module: NavigationModule) => void;
}

export const AccessoriesInHouseStatus: React.FC<AccessoriesInHouseStatusProps> = ({
  onNavigate,
}) => {
  const [items, setItems] = useState<AccessoryStatusItem[]>(() =>
    storageService.getAccessoriesStatus()
  );
  const [selectedOrder, setSelectedOrder] = useState<string>('All');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [selectedStatus, setSelectedStatus] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<AccessoryStatusItem | null>(null);

  // New accessory form state
  const [newItem, setNewItem] = useState<Partial<AccessoryStatusItem>>({
    orderNumber: 'PO-HNM-89201',
    styleNumber: 'GF-2026-TS08',
    buyerName: 'H&M Hennes & Mauritz GBC',
    accessoryName: '',
    category: 'Labels',
    itemSpecification: '',
    supplier: '',
    sourceType: 'Local',
    unit: 'Pcs',
    requiredQuantity: 10000,
    bookedQuantity: 10500,
    receivedQuantity: 0,
    balanceQuantity: 10000,
    targetInHouseDate: new Date(Date.now() + 14 * 86400000).toISOString().split('T')[0],
    qualityApprovalStatus: 'Approved',
    inHouseStatus: 'Pending In-House',
    remarks: '',
  });

  useFormDraft('accessory-form', isAddModalOpen, newItem, (d) => { setNewItem(d); setIsAddModalOpen(true); });

  // Filtered orders list
  const uniqueOrders = useMemo(() => {
    const set = new Set<string>();
    items.forEach((i) => {
      if (i.orderNumber) set.add(i.orderNumber);
    });
    return Array.from(set);
  }, [items]);

  // Categories list
  const categories = [
    'All',
    'Labels',
    'Thread',
    'Buttons & Rivets',
    'Zippers',
    'Elastic & Tape',
    'Interlining',
    'Packaging & Polybag',
    'Cartons',
  ];

  // Filtered items
  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      if (selectedOrder !== 'All' && item.orderNumber !== selectedOrder) return false;
      if (selectedCategory !== 'All' && item.category !== selectedCategory) return false;
      if (selectedStatus !== 'All' && item.inHouseStatus !== selectedStatus) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchName = item.accessoryName.toLowerCase().includes(q);
        const matchSupplier = item.supplier.toLowerCase().includes(q);
        const matchStyle = item.styleNumber.toLowerCase().includes(q);
        const matchPo = item.orderNumber.toLowerCase().includes(q);
        const matchChalan = item.chalanNumber?.toLowerCase().includes(q);
        if (!matchName && !matchSupplier && !matchStyle && !matchPo && !matchChalan) return false;
      }
      return true;
    });
  }, [items, selectedOrder, selectedCategory, selectedStatus, searchQuery]);

  // Summary Metrics
  const totalRequired = filteredItems.reduce((acc, i) => acc + (i.requiredQuantity || 0), 0);
  const totalReceived = filteredItems.reduce((acc, i) => acc + (i.receivedQuantity || 0), 0);
  const totalBalance = filteredItems.reduce((acc, i) => acc + (i.balanceQuantity || 0), 0);
  const fullyInHouseCount = filteredItems.filter((i) => i.inHouseStatus === 'Fully In-House').length;
  const delayedCount = filteredItems.filter((i) => i.inHouseStatus === 'Delayed Shortfall').length;
  const inHouseRate = totalRequired > 0 ? Math.min(100, Math.round((totalReceived / totalRequired) * 100)) : 100;

  // Handle Mark Received
  const handleUpdateReceived = (item: AccessoryStatusItem, addQty: number, chalan?: string) => {
    const newReceived = Math.min(item.bookedQuantity, item.receivedQuantity + addQty);
    const newBalance = Math.max(0, item.requiredQuantity - newReceived);
    const newStatus: AccessoryStatusItem['inHouseStatus'] =
      newReceived >= item.requiredQuantity
        ? 'Fully In-House'
        : newReceived > 0
        ? 'Partial In-House'
        : item.inHouseStatus;

    const updated: AccessoryStatusItem = {
      ...item,
      receivedQuantity: newReceived,
      balanceQuantity: newBalance,
      inHouseStatus: newStatus,
      actualInHouseDate: newReceived >= item.requiredQuantity ? new Date().toISOString().split('T')[0] : item.actualInHouseDate,
      chalanNumber: chalan || item.chalanNumber,
    };

    storageService.saveAccessoryStatus(updated);
    setItems(storageService.getAccessoriesStatus());
  };

  const handleSaveNewItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newItem.accessoryName?.trim() || !newItem.supplier?.trim()) {
      alert('Please fill in Accessory Name and Supplier.');
      return;
    }

    const reqQty = Number(newItem.requiredQuantity) || 1000;
    const recQty = Number(newItem.receivedQuantity) || 0;
    const balQty = Math.max(0, reqQty - recQty);
    const status: AccessoryStatusItem['inHouseStatus'] =
      recQty >= reqQty ? 'Fully In-House' : recQty > 0 ? 'Partial In-House' : 'Pending In-House';

    const itemToSave: AccessoryStatusItem = {
      id: `acc-${Date.now()}`,
      orderId: `po-${Date.now()}`,
      orderNumber: newItem.orderNumber || 'PO-HNM-89201',
      styleNumber: newItem.styleNumber || 'GF-2026-TS08',
      buyerName: newItem.buyerName || 'H&M Hennes & Mauritz GBC',
      accessoryName: newItem.accessoryName.trim(),
      category: (newItem.category as any) || 'Labels',
      itemSpecification: newItem.itemSpecification || '',
      supplier: newItem.supplier.trim(),
      sourceType: (newItem.sourceType as any) || 'Local',
      unit: newItem.unit || 'Pcs',
      requiredQuantity: reqQty,
      bookedQuantity: Number(newItem.bookedQuantity) || reqQty,
      receivedQuantity: recQty,
      balanceQuantity: balQty,
      targetInHouseDate: newItem.targetInHouseDate || new Date().toISOString().split('T')[0],
      actualInHouseDate: recQty >= reqQty ? new Date().toISOString().split('T')[0] : undefined,
      qualityApprovalStatus: (newItem.qualityApprovalStatus as any) || 'Approved',
      inHouseStatus: status,
      chalanNumber: newItem.chalanNumber || '',
      remarks: newItem.remarks || '',
    };

    storageService.saveAccessoryStatus(itemToSave);
    setItems(storageService.getAccessoriesStatus());
    setIsAddModalOpen(false);
  };

  // Export CSV
  const handleExportCsv = () => {
    const headers = [
      'PO Number',
      'Style Number',
      'Buyer',
      'Accessory Name',
      'Category',
      'Specification',
      'Supplier',
      'Source Type',
      'Unit',
      'Required Qty',
      'Booked Qty',
      'Received In-House Qty',
      'Balance Shortfall',
      'Target Date',
      'Actual Date',
      'Quality Approval',
      'In-House Status',
      'Chalan No',
      'Remarks',
    ];

    const rows = filteredItems.map((i) => [
      `"${i.orderNumber}"`,
      `"${i.styleNumber}"`,
      `"${i.buyerName}"`,
      `"${i.accessoryName}"`,
      `"${i.category}"`,
      `"${i.itemSpecification}"`,
      `"${i.supplier}"`,
      i.sourceType,
      i.unit,
      i.requiredQuantity,
      i.bookedQuantity,
      i.receivedQuantity,
      i.balanceQuantity,
      i.targetInHouseDate,
      i.actualInHouseDate || 'N/A',
      i.qualityApprovalStatus,
      i.inHouseStatus,
      `"${i.chalanNumber || ''}"`,
      `"${i.remarks || ''}"`,
    ]);

    const csvContent =
      'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `Arina_Accessories_InHouse_Status_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-5">
      {/* Step Header Banner */}
      <div className="bg-gradient-to-r from-[#0b1329] to-[#0f284e] text-white p-5 rounded-2xl shadow-md border border-white/10 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="bg-teal-500/25 text-teal-300 text-[10px] font-mono font-bold px-2 py-0.5 rounded-full border border-teal-500/30 uppercase tracking-wider">
              Step 13 of 16 • Production Execution
            </span>
          </div>
          <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-white flex items-center gap-2.5">
            <PackageCheck className="h-6 w-6 text-teal-400" />
            <span>Accessories In-House Status</span>
          </h2>
          <p className="text-xs text-slate-300 mt-1 max-w-2xl">
            Live tracker for all trims, sewing threads, zippers, elastic, buttons, and export packaging materials with booked quantities, received delivery chalans, and factory warehouse shortfall alerts.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={() => setIsAddModalOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-teal-600 px-3.5 py-2 text-xs font-bold text-white shadow-xs hover:bg-teal-700 transition-colors"
          >
            <Plus className="h-4 w-4" />
            <span>Add Trim Booking</span>
          </button>
          <button
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/20 bg-white/10 px-3 py-2 text-xs font-semibold text-white hover:bg-white/20 transition-colors"
          >
            <Download className="h-4 w-4" />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {/* KPI Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Total Items Tracked</span>
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-teal-50 text-teal-700">
              <Tag className="h-4 w-4" />
            </span>
          </div>
          <p className="text-2xl font-bold text-slate-900 mt-2">{filteredItems.length}</p>
          <p className="text-[11px] text-slate-500 mt-0.5">Across {uniqueOrders.length} active purchase orders</p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">In-House Fulfillment</span>
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700">
              <CheckCircle2 className="h-4 w-4" />
            </span>
          </div>
          <p className="text-2xl font-bold text-emerald-700 mt-2">{inHouseRate}%</p>
          <div className="w-full bg-slate-100 h-1.5 rounded-full mt-2 overflow-hidden">
            <div className="bg-emerald-600 h-full rounded-full transition-all" style={{ width: `${inHouseRate}%` }} />
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Fully Received Trims</span>
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-blue-50 text-blue-700">
              <PackageCheck className="h-4 w-4" />
            </span>
          </div>
          <p className="text-2xl font-bold text-slate-900 mt-2">
            {fullyInHouseCount} <span className="text-xs font-normal text-slate-400">/ {filteredItems.length}</span>
          </p>
          <p className="text-[11px] text-teal-700 font-medium mt-0.5">Ready for line feeding</p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Shortfall / Delay Alerts</span>
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-amber-50 text-amber-700">
              <AlertTriangle className="h-4 w-4" />
            </span>
          </div>
          <p className="text-2xl font-bold text-amber-700 mt-2">{delayedCount}</p>
          <p className="text-[11px] text-amber-800 font-medium mt-0.5">Requires supplier follow-up</p>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-2xs space-y-3">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          {/* Search Box */}
          <div className="relative flex-1">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              placeholder="Search by trim name, supplier, style number, PO, or chalan..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full rounded-lg border border-slate-300 pl-9 pr-3 py-1.5 text-xs text-slate-800 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none"
            />
          </div>

          {/* PO & Status Filters */}
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={selectedOrder}
              onChange={(e) => setSelectedOrder(e.target.value)}
              className="rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-700 focus:border-teal-600 focus:outline-none"
            >
              <option value="All">All Purchase Orders</option>
              {uniqueOrders.map((po) => (
                <option key={po} value={po}>
                  {po}
                </option>
              ))}
            </select>

            <select
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
              className="rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-700 focus:border-teal-600 focus:outline-none"
            >
              <option value="All">All Statuses</option>
              <option value="Fully In-House">Fully In-House (100%)</option>
              <option value="Partial In-House">Partial In-House</option>
              <option value="Pending In-House">Pending In-House</option>
              <option value="Delayed Shortfall">Delayed Shortfall</option>
            </select>
          </div>
        </div>

        {/* Category Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs scrollbar-thin">
          <span className="text-[11px] font-bold text-slate-500 whitespace-nowrap mr-1">Category:</span>
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold whitespace-nowrap transition-colors ${
                selectedCategory === cat
                  ? 'bg-[#0f284e] text-white shadow-2xs'
                  : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Main Ledger Table */}
      <div className="rounded-xl border border-slate-200 bg-white shadow-2xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50/80 font-bold text-slate-700 uppercase tracking-wider text-[11px]">
              <tr>
                <th className="px-3.5 py-3">Accessory & Specification</th>
                <th className="px-3 py-3">PO & Style</th>
                <th className="px-3 py-3">Supplier & Source</th>
                <th className="px-3 py-3 text-right">Required</th>
                <th className="px-3 py-3 text-right">In-House</th>
                <th className="px-3 py-3 text-right">Balance</th>
                <th className="px-3 py-3">In-House Dates</th>
                <th className="px-3 py-3">Testing</th>
                <th className="px-3 py-3">Status</th>
                <th className="px-3 py-3 text-right">Quick Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredItems.length === 0 ? (
                <tr>
                  <td colSpan={10} className="px-4 py-8 text-center text-slate-500 text-xs">
                    No accessories matching current filter criteria.
                  </td>
                </tr>
              ) : (
                filteredItems.map((item) => {
                  const percent =
                    item.requiredQuantity > 0
                      ? Math.min(100, Math.round((item.receivedQuantity / item.requiredQuantity) * 100))
                      : 100;

                  return (
                    <tr key={item.id} className="hover:bg-slate-50/60 transition-colors">
                      {/* Name & Specification */}
                      <td className="px-3.5 py-3 min-w-[200px]">
                        <div className="font-bold text-slate-900">{item.accessoryName}</div>
                        <div className="text-[11px] text-slate-500 mt-0.5 line-clamp-1">{item.itemSpecification}</div>
                        <span className="inline-block mt-1 rounded bg-slate-100 px-1.5 py-0.2 text-[10px] font-medium text-slate-600">
                          {item.category}
                        </span>
                      </td>

                      {/* PO & Style */}
                      <td className="px-3 py-3 whitespace-nowrap">
                        <div className="font-mono font-semibold text-slate-900">{item.orderNumber}</div>
                        <div className="font-mono text-[11px] text-teal-700">{item.styleNumber}</div>
                        <div className="text-[10px] text-slate-400">{item.buyerName}</div>
                      </td>

                      {/* Supplier & Source */}
                      <td className="px-3 py-3 min-w-[150px]">
                        <div className="font-medium text-slate-800">{item.supplier}</div>
                        <span
                          className={`inline-block mt-0.5 rounded px-1.5 py-0.2 text-[10px] font-semibold ${
                            item.sourceType === 'Import'
                              ? 'bg-purple-50 text-purple-700 border border-purple-200'
                              : 'bg-teal-50 text-teal-700 border border-teal-200'
                          }`}
                        >
                          {item.sourceType} Sourcing
                        </span>
                      </td>

                      {/* Quantities */}
                      <td className="px-3 py-3 text-right font-mono font-semibold text-slate-800 whitespace-nowrap">
                        {item.requiredQuantity.toLocaleString()} {item.unit}
                      </td>

                      <td className="px-3 py-3 text-right font-mono font-bold text-emerald-700 whitespace-nowrap">
                        {item.receivedQuantity.toLocaleString()} {item.unit}
                        <div className="text-[10px] text-slate-400 font-normal">({percent}%)</div>
                      </td>

                      <td className="px-3 py-3 text-right font-mono font-bold whitespace-nowrap">
                        {item.balanceQuantity > 0 ? (
                          <span className="text-amber-700">
                            {item.balanceQuantity.toLocaleString()} {item.unit}
                          </span>
                        ) : (
                          <span className="text-slate-400 font-normal">0 (Fulfilled)</span>
                        )}
                      </td>

                      {/* Dates */}
                      <td className="px-3 py-3 whitespace-nowrap">
                        <div className="text-slate-700 font-medium">Target: {item.targetInHouseDate}</div>
                        {item.actualInHouseDate ? (
                          <div className="text-[10px] text-emerald-700 font-semibold">Actual: {item.actualInHouseDate}</div>
                        ) : (
                          <div className="text-[10px] text-slate-400">Actual: Pending</div>
                        )}
                      </td>

                      {/* Quality */}
                      <td className="px-3 py-3 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                            item.qualityApprovalStatus === 'Approved'
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              : item.qualityApprovalStatus === 'Pending Testing'
                              ? 'bg-amber-50 text-amber-700 border border-amber-200'
                              : 'bg-rose-50 text-rose-700 border border-rose-200'
                          }`}
                        >
                          {item.qualityApprovalStatus === 'Approved' ? (
                            <Check className="h-3 w-3" />
                          ) : (
                            <Clock className="h-3 w-3" />
                          )}
                          <span>{item.qualityApprovalStatus}</span>
                        </span>
                      </td>

                      {/* Status Badge */}
                      <td className="px-3 py-3 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                            item.inHouseStatus === 'Fully In-House'
                              ? 'bg-emerald-100 text-emerald-800'
                              : item.inHouseStatus === 'Partial In-House'
                              ? 'bg-sky-100 text-sky-800'
                              : item.inHouseStatus === 'Delayed Shortfall'
                              ? 'bg-rose-100 text-rose-800'
                              : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {item.inHouseStatus}
                        </span>
                      </td>

                      {/* Quick Action Button */}
                      <td className="px-3 py-3 text-right whitespace-nowrap">
                        {item.balanceQuantity > 0 ? (
                          <button
                            onClick={() => handleUpdateReceived(item, item.balanceQuantity, `CH-DEPZ-${Date.now().toString().slice(-4)}`)}
                            className="inline-flex items-center gap-1 rounded bg-teal-600 hover:bg-teal-700 text-white px-2.5 py-1 text-[11px] font-bold shadow-2xs transition-colors"
                            title="Receive remaining balance into factory warehouse"
                          >
                            <Check className="h-3 w-3" />
                            <span>Receive Full</span>
                          </button>
                        ) : (
                          <span className="text-[11px] text-emerald-700 font-semibold flex items-center justify-end gap-1">
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            <span>Closed</span>
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add New Trim Booking Modal */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl border border-slate-200 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3 mb-4">
              <h3 className="font-bold text-slate-900 text-base flex items-center gap-2">
                <Plus className="h-5 w-5 text-teal-600" />
                <span>Add Trim / Accessory Booking</span>
              </h3>
              <button onClick={() => setIsAddModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveNewItem} className="space-y-3.5 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">PO Number *</label>
                  <input
                    type="text"
                    required
                    value={newItem.orderNumber}
                    onChange={(e) => setNewItem({ ...newItem, orderNumber: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 p-2 text-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Style Number *</label>
                  <input
                    type="text"
                    required
                    value={newItem.styleNumber}
                    onChange={(e) => setNewItem({ ...newItem, styleNumber: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 p-2 text-slate-900"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-700 font-semibold mb-1">Accessory / Trim Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. YKK #5 Antique Brass Zipper, Damask Main Label..."
                  value={newItem.accessoryName}
                  onChange={(e) => setNewItem({ ...newItem, accessoryName: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 p-2 text-slate-900"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Category</label>
                  <select
                    value={newItem.category}
                    onChange={(e) => setNewItem({ ...newItem, category: e.target.value as any })}
                    className="w-full rounded-lg border border-slate-300 p-2 text-slate-900"
                  >
                    <option value="Labels">Labels</option>
                    <option value="Thread">Thread</option>
                    <option value="Buttons & Rivets">Buttons & Rivets</option>
                    <option value="Zippers">Zippers</option>
                    <option value="Elastic & Tape">Elastic & Tape</option>
                    <option value="Interlining">Interlining</option>
                    <option value="Packaging & Polybag">Packaging & Polybag</option>
                    <option value="Cartons">Cartons</option>
                  </select>
                </div>
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Source Type</label>
                  <select
                    value={newItem.sourceType}
                    onChange={(e) => setNewItem({ ...newItem, sourceType: e.target.value as any })}
                    className="w-full rounded-lg border border-slate-300 p-2 text-slate-900"
                  >
                    <option value="Local">Local Sourcing</option>
                    <option value="Import">Imported Sourcing</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-slate-700 font-semibold mb-1">Supplier Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Dekko Accessories Ltd., Avery Dennison, Coats BD..."
                  value={newItem.supplier}
                  onChange={(e) => setNewItem({ ...newItem, supplier: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 p-2 text-slate-900"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Required Qty *</label>
                  <input
                    type="number"
                    required
                    value={newItem.requiredQuantity}
                    onChange={(e) => setNewItem({ ...newItem, requiredQuantity: Number(e.target.value) })}
                    className="w-full rounded-lg border border-slate-300 p-2 text-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Booked Qty</label>
                  <input
                    type="number"
                    value={newItem.bookedQuantity}
                    onChange={(e) => setNewItem({ ...newItem, bookedQuantity: Number(e.target.value) })}
                    className="w-full rounded-lg border border-slate-300 p-2 text-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Unit</label>
                  <input
                    type="text"
                    value={newItem.unit}
                    onChange={(e) => setNewItem({ ...newItem, unit: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 p-2 text-slate-900"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Target In-House Date</label>
                  <input
                    type="date"
                    value={newItem.targetInHouseDate}
                    onChange={(e) => setNewItem({ ...newItem, targetInHouseDate: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 p-2 text-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Quality Status</label>
                  <select
                    value={newItem.qualityApprovalStatus}
                    onChange={(e) => setNewItem({ ...newItem, qualityApprovalStatus: e.target.value as any })}
                    className="w-full rounded-lg border border-slate-300 p-2 text-slate-900"
                  >
                    <option value="Approved">Approved</option>
                    <option value="Pending Testing">Pending Testing</option>
                    <option value="Rejected">Rejected</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-slate-700 font-semibold mb-1">Specification / Remarks</label>
                <textarea
                  rows={2}
                  value={newItem.itemSpecification}
                  onChange={(e) => setNewItem({ ...newItem, itemSpecification: e.target.value })}
                  placeholder="Material specs, color code, dimensions, certification..."
                  className="w-full rounded-lg border border-slate-300 p-2 text-slate-900"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="rounded-lg px-3.5 py-1.5 font-medium text-slate-600 hover:bg-slate-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-teal-600 hover:bg-teal-700 text-white font-bold px-4 py-1.5 shadow-sm"
                >
                  Save Trim Booking
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Process Navigation Footer */}
      {onNavigate && (
        <div className="flex items-center justify-between border-t border-slate-200 pt-4 bg-slate-50/80 p-3 rounded-xl border">
          <button
            onClick={() => onNavigate('bulk-fabric-requirement')}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 hover:text-slate-900 bg-white px-3 py-1.5 rounded-lg border border-slate-200 shadow-2xs hover:bg-slate-50 transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Previous: Step 12. Bulk Fabric Booking</span>
          </button>

          <button
            onClick={() => onNavigate('documents')}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-white bg-[#0f284e] hover:bg-slate-800 px-4 py-1.5 rounded-lg shadow-sm transition-colors"
          >
            <span>Next: Step 14. Documents Repository</span>
            <ArrowRight className="h-3.5 w-3.5 text-teal-400" />
          </button>
        </div>
      )}
    </div>
  );
};
