import React, { useState } from 'react';
import {
  PackageCheck,
  Search,
  Plus,
  Filter,
  DollarSign,
  Building2,
  Layers,
  Download,
  Edit,
  Trash2,
  CheckCircle2,
  AlertTriangle,
  FileSpreadsheet,
  ChevronDown,
  X,
  FileText,
  Clock,
} from 'lucide-react';
import { BulkFabricBookingItem, PurchaseOrder } from '../../types';
import { DemoBadge } from '../common/DemoBadge';
import { bookingsFromOrder, bookingTotal } from '../../services/fabricBooking';
import { findStyleConsumption } from '../../services/costSheetDetails';
import { loadRows } from '../../services/sampleRecords';
import { OrderPicker } from '../common/OrderPicker';

const INITIAL_BOOKINGS: BulkFabricBookingItem[] = [
  {
    id: 'bk-01',
    poNumber: 'PO-89201',
    buyerName: 'Next Sourcing UK',
    styleNumber: 'NX-9921',
    orderQuantityPcs: 12000,
    netConsumptionKgOrMtr: 0.195,
    unit: 'KG',
    cuttingWastagePct: 4.5,
    dyeingShrinkagePct: 3.5,
    endBitAllowancePct: 2.0,
    totalFabricRequired: 2574,
    allocatedInventory: 400,
    netBookingRequired: 2174,
    fabricDescription: '100% Combed BCI Cotton Single Jersey 180 GSM (60" Cuttable)',
    nominatedMill: 'Square Textiles & Fabrics Ltd.',
    bookingStatus: 'LC Opened',
  },
  {
    id: 'bk-02',
    poNumber: 'PO-74120',
    buyerName: 'H&M Hennes & Mauritz',
    styleNumber: 'HM-5542',
    orderQuantityPcs: 25000,
    netConsumptionKgOrMtr: 0.23,
    unit: 'KG',
    cuttingWastagePct: 5.0,
    dyeingShrinkagePct: 4.0,
    endBitAllowancePct: 2.5,
    totalFabricRequired: 6411,
    allocatedInventory: 1000,
    netBookingRequired: 5411,
    fabricDescription: '60/40 CVC Honeycomb Pique Polo Fabric 220 GSM (62" Cuttable)',
    nominatedMill: 'Beximco Industrial Park',
    bookingStatus: 'PI Received',
  },
  {
    id: 'bk-03',
    poNumber: 'PO-65489',
    buyerName: 'Zara / Inditex',
    styleNumber: 'ZR-3310',
    orderQuantityPcs: 8500,
    netConsumptionKgOrMtr: 1.45,
    unit: 'MTR',
    cuttingWastagePct: 6.0,
    dyeingShrinkagePct: 2.5,
    endBitAllowancePct: 2.0,
    totalFabricRequired: 13619,
    allocatedInventory: 1200,
    netBookingRequired: 12419,
    fabricDescription: '3/1 Right-Hand Heavy Twill Chino 260 GSM (58" Cuttable)',
    nominatedMill: 'Ha-Meem Woven Mills Ltd.',
    bookingStatus: 'In-House',
  },
  {
    id: 'bk-04',
    poNumber: 'PO-55102',
    buyerName: 'Target Corporation USA',
    styleNumber: 'TG-1044',
    orderQuantityPcs: 18000,
    netConsumptionKgOrMtr: 0.31,
    unit: 'KG',
    cuttingWastagePct: 5.0,
    dyeingShrinkagePct: 4.0,
    endBitAllowancePct: 2.0,
    totalFabricRequired: 6194,
    allocatedInventory: 500,
    netBookingRequired: 5694,
    fabricDescription: '95/5 Cotton Spandex French Terry Loopback 280 GSM',
    nominatedMill: 'Envoy Textiles & Knitting Mills',
    bookingStatus: 'Submitted',
  },
];

export const BulkFabricRequirement: React.FC<{ cloudBacked?: boolean }> = ({ cloudBacked = true }) => {
  const [bookings, setBookings] = useState<BulkFabricBookingItem[]>(() => loadRows('arina_bulk_fabric_bookings', INITIAL_BOOKINGS));

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingBooking, setEditingBooking] = useState<BulkFabricBookingItem | null>(null);
  const [notification, setNotification] = useState<string | null>(null);

  // Form states
  const [formData, setFormData] = useState<Partial<BulkFabricBookingItem>>({
    poNumber: '',
    buyerName: '',
    styleNumber: '',
    orderQuantityPcs: 5000,
    netConsumptionKgOrMtr: 0.2,
    unit: 'KG',
    cuttingWastagePct: 4.5,
    dyeingShrinkagePct: 3.5,
    endBitAllowancePct: 2.0,
    allocatedInventory: 0,
    fabricDescription: '',
    nominatedMill: 'Square Textiles & Fabrics Ltd.',
    bookingStatus: 'Draft',
  });

  const saveToStorage = (items: BulkFabricBookingItem[]) => {
    setBookings(items);
    localStorage.setItem('arina_bulk_fabric_bookings', JSON.stringify(items));
  };

  const showNotification = (msg: string) => {
    setNotification(msg);
    setTimeout(() => setNotification(null), 3500);
  };

  const calculateTotal = bookingTotal;

  const handleOpenNewModal = () => {
    setEditingBooking(null);
    setFormData({
      poNumber: '',
      buyerName: '',
      styleNumber: '',
      orderQuantityPcs: 0,
      netConsumptionKgOrMtr: 0,
      unit: 'KG',
      cuttingWastagePct: 0,
      dyeingShrinkagePct: 0,
      endBitAllowancePct: 0,
      allocatedInventory: 0,
      fabricDescription: '',
      nominatedMill: '',
      bookingStatus: 'Draft',
    });
    setIsModalOpen(true);
  };

  const [isBooking, setIsBooking] = useState(false);
  const handleBookFromOrder = async (order: PurchaseOrder) => {
    setIsBooking(true);
    try {
      const found = await findStyleConsumption(order.styleNumber, cloudBacked);
      if (!found) { showNotification(`No consumption is saved for ${order.styleNumber}. Calculate it in CAD Studio or the Consumption page first.`); return; }
      if (found.outdated) { showNotification(`The consumption for ${order.styleNumber} is from an old calculation. Recalculate it first.`); return; }
      const created = bookingsFromOrder(order, found.record, bookings);
      if (!created.length) { showNotification(`Fabric for ${order.orderNumber} is already booked.`); return; }
      saveToStorage([...created, ...bookings]);
      showNotification(`Created ${created.length} draft booking${created.length > 1 ? 's' : ''} for ${order.orderNumber}. Check the mill and stock, then submit.`);
    } catch (e) {
      showNotification(e instanceof Error ? e.message : 'Could not create the booking.');
    } finally {
      setIsBooking(false);
    }
  };

  const handleOpenEditModal = (item: BulkFabricBookingItem) => {
    setEditingBooking(item);
    setFormData(item);
    setIsModalOpen(true);
  };

  const handleDelete = (id: string, po: string) => {
    if (confirm(`Remove fabric booking for ${po}?`)) {
      const updated = bookings.filter((b) => b.id !== id);
      saveToStorage(updated);
      showNotification(`Fabric booking for ${po} removed.`);
    }
  };

  const handleSaveForm = (e: React.FormEvent) => {
    e.preventDefault();
    const qty = Number(formData.orderQuantityPcs) || 0;
    const netCons = Number(formData.netConsumptionKgOrMtr) || 0;
    const waste = Number(formData.cuttingWastagePct) || 0;
    const shrink = Number(formData.dyeingShrinkagePct) || 0;
    const endBits = Number(formData.endBitAllowancePct) || 0;
    const alloc = Number(formData.allocatedInventory) || 0;

    const totalReq = calculateTotal(qty, netCons, waste, shrink, endBits);
    const netBooking = Math.max(0, totalReq - alloc);

    if (editingBooking) {
      const updated = bookings.map((item) =>
        item.id === editingBooking.id
          ? ({
              ...item,
              ...formData,
              totalFabricRequired: totalReq,
              netBookingRequired: netBooking,
            } as BulkFabricBookingItem)
          : item
      );
      saveToStorage(updated);
      showNotification(`Fabric booking for ${formData.poNumber} updated.`);
    } else {
      const newItem: BulkFabricBookingItem = {
        id: `bk-${Date.now()}`,
        poNumber: formData.poNumber || `PO-${Date.now().toString().slice(-5)}`,
        buyerName: formData.buyerName || 'Buyer',
        styleNumber: formData.styleNumber || 'Style',
        orderQuantityPcs: qty,
        netConsumptionKgOrMtr: netCons,
        unit: (formData.unit as any) || 'KG',
        cuttingWastagePct: waste,
        dyeingShrinkagePct: shrink,
        endBitAllowancePct: endBits,
        totalFabricRequired: totalReq,
        allocatedInventory: alloc,
        netBookingRequired: netBooking,
        fabricDescription: formData.fabricDescription || 'Fabric description',
        nominatedMill: formData.nominatedMill || '',
        bookingStatus: (formData.bookingStatus as any) || 'Draft',
      };
      saveToStorage([newItem, ...bookings]);
      showNotification(`New fabric booking created for ${newItem.poNumber}.`);
    }
    setIsModalOpen(false);
  };

  const handleExportCsv = () => {
    const headers = [
      'PO Number',
      'Buyer Name',
      'Style Number',
      'Order Qty (Pcs)',
      'Net Cons / Pc',
      'Unit',
      'Cut Waste %',
      'Dye Shrink %',
      'End Bits %',
      'Total Required',
      'Stock Allocated',
      'Net Mill Booking',
      'Fabric Description',
      'Nominated Mill',
      'Status',
    ];

    const rows = filteredBookings.map((b) => [
      `"${b.poNumber}"`,
      `"${b.buyerName}"`,
      `"${b.styleNumber}"`,
      b.orderQuantityPcs,
      b.netConsumptionKgOrMtr,
      b.unit,
      b.cuttingWastagePct,
      b.dyeingShrinkagePct,
      b.endBitAllowancePct,
      b.totalFabricRequired,
      b.allocatedInventory,
      b.netBookingRequired,
      `"${b.fabricDescription}"`,
      `"${b.nominatedMill}"`,
      b.bookingStatus,
    ]);

    const csvContent =
      'data:text/csv;charset=utf-8,' +
      [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `Arina_Bulk_Fabric_Requirement_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    link.remove();
    showNotification('Bulk fabric requirement sheet exported as CSV.');
  };

  const filteredBookings = bookings.filter((b) => {
    if (statusFilter !== 'All' && b.bookingStatus !== statusFilter) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchPO = b.poNumber.toLowerCase().includes(q);
      const matchBuyer = b.buyerName.toLowerCase().includes(q);
      const matchStyle = b.styleNumber.toLowerCase().includes(q);
      const matchMill = b.nominatedMill.toLowerCase().includes(q);
      if (!matchPO && !matchBuyer && !matchStyle && !matchMill) return false;
    }
    return true;
  });

  const totalBookingKg = filteredBookings
    .filter((b) => b.unit === 'KG')
    .reduce((sum, b) => sum + b.netBookingRequired, 0);

  const totalBookingYds = Math.round(filteredBookings
    .filter((b) => b.unit !== 'KG')
    .reduce((sum, b) => sum + (b.unit === 'MTR' ? b.netBookingRequired / 0.9144 : b.netBookingRequired), 0));

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2.5">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-600 text-white shadow-xs">
                <PackageCheck className="h-5 w-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h1 className="text-xl font-bold tracking-tight text-slate-900">
                    Bulk Fabric Requirement & Mill Booking
                  </h1>
                  <DemoBadge label="PRODUCTION SOURCING" />
                </div>
                <p className="text-xs text-slate-500">
                  Bulk order fabric requirement calculation including cutting wastage, shrinkage, end-bits, inventory allocation, and mill PI follow-up.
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
              <span>Export Mill Booking Sheet</span>
            </button>

            <button
              onClick={handleOpenNewModal}
              className="inline-flex items-center gap-1.5 rounded-lg bg-teal-600 px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-teal-500 transition-colors"
            >
              <Plus className="h-4 w-4" />
              <span>New Fabric Booking</span>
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

      <OrderPicker label={isBooking ? 'Creating fabric bookings…' : 'Book fabric from an order (uses the saved consumption, one booking per fabric)'} disabled={isBooking} onPick={(order) => void handleBookFromOrder(order)} />

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
            Total Net Booking (Knit)
          </span>
          <div className="flex items-baseline gap-1 mt-1">
            <span className="text-2xl font-black text-slate-900">
              {totalBookingKg.toLocaleString()}
            </span>
            <span className="text-xs font-bold text-teal-600">KG</span>
          </div>
          <p className="text-[10px] text-slate-400 mt-0.5">Across active knitwear production orders</p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
            Total Net Booking (Woven)
          </span>
          <div className="flex items-baseline gap-1 mt-1">
            <span className="text-2xl font-black text-slate-900">
              {totalBookingYds.toLocaleString()}
            </span>
            <span className="text-xs font-bold text-sky-600">YARDS</span>
          </div>
          <p className="text-[10px] text-slate-400 mt-0.5">Across active woven orders</p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
            Active Purchase Orders
          </span>
          <div className="flex items-baseline gap-1 mt-1">
            <span className="text-2xl font-black text-slate-900">{bookings.length}</span>
            <span className="text-xs font-semibold text-slate-500">POs</span>
          </div>
          <p className="text-[10px] text-slate-400 mt-0.5">Under raw materials procurement</p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
            In-House Status
          </span>
          <div className="flex items-baseline gap-1 mt-1">
            <span className="text-2xl font-black text-emerald-600">
              {bookings.filter((b) => b.bookingStatus === 'In-House').length}
            </span>
            <span className="text-xs font-semibold text-slate-500">
              / {bookings.length} Lots Complete
            </span>
          </div>
          <p className="text-[10px] text-emerald-600 mt-0.5 font-medium">Ready for cutting room</p>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-lg">
          <span className="px-2 text-[10px] font-bold text-slate-500 uppercase tracking-wider">
            Status:
          </span>
          {['All', 'Draft', 'Submitted', 'PI Received', 'LC Opened', 'In-House'].map((st) => (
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
            placeholder="Search PO, style, buyer, mill..."
            className="w-full rounded-lg border border-slate-200 pl-8 pr-3 py-1.5 text-xs text-slate-800 placeholder-slate-400 focus:border-teal-500 focus:outline-none"
          />
        </div>
      </div>

      {/* Booking Table */}
      <div className="rounded-xl border border-slate-200 bg-white overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-600 uppercase tracking-wider">
              <tr>
                <th className="py-3 px-4">PO & Style Ref</th>
                <th className="py-3 px-4">Buyer</th>
                <th className="py-3 px-4">Order Qty</th>
                <th className="py-3 px-4">Net Cons / Pc</th>
                <th className="py-3 px-4">Allowances</th>
                <th className="py-3 px-4">Total Req.</th>
                <th className="py-3 px-4">Stock Alloc.</th>
                <th className="py-3 px-4 text-teal-800 font-extrabold">Net Booking</th>
                <th className="py-3 px-4">Nominated Mill</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredBookings.length === 0 && <tr><td colSpan={12} className="p-8 text-center text-slate-500">No fabric bookings yet. Choose an order above, or add one with New Fabric Booking.</td></tr>}
              {filteredBookings.map((b) => (
                <tr key={b.id} className="hover:bg-slate-50/80 transition-colors">
                  <td className="py-3 px-4">
                    <span className="font-mono font-bold text-slate-900 block">{b.poNumber}</span>
                    <span className="text-[11px] text-slate-500">{b.styleNumber}</span>
                  </td>
                  <td className="py-3 px-4 font-semibold text-slate-800">{b.buyerName}</td>
                  <td className="py-3 px-4 font-medium text-slate-700">
                    {b.orderQuantityPcs.toLocaleString()} pcs
                  </td>
                  <td className="py-3 px-4 font-mono">
                    {b.netConsumptionKgOrMtr} {b.unit}
                  </td>
                  <td className="py-3 px-4 text-[11px] text-slate-600">
                    <span title="Cutting Wastage">{b.cuttingWastagePct}% cut</span> ·{' '}
                    <span title="Dyeing Shrinkage">{b.dyeingShrinkagePct}% shrink</span>
                  </td>
                  <td className="py-3 px-4 font-bold text-slate-800">
                    {b.totalFabricRequired.toLocaleString()} {b.unit}
                  </td>
                  <td className="py-3 px-4 text-slate-600">
                    {b.allocatedInventory > 0 ? `${b.allocatedInventory.toLocaleString()} ${b.unit}` : '—'}
                  </td>
                  <td className="py-3 px-4">
                    <span className="font-extrabold text-teal-700 font-mono text-sm">
                      {b.netBookingRequired.toLocaleString()} {b.unit}
                    </span>
                  </td>
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-1.5 text-slate-700 font-medium">
                      <Building2 className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                      <span className="truncate max-w-[140px]">{b.nominatedMill}</span>
                    </div>
                  </td>
                  <td className="py-3 px-4">
                    <span
                      className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        b.bookingStatus === 'In-House'
                          ? 'bg-emerald-100 text-emerald-800'
                          : b.bookingStatus === 'LC Opened'
                          ? 'bg-teal-100 text-teal-800'
                          : b.bookingStatus === 'PI Received'
                          ? 'bg-sky-100 text-sky-800'
                          : b.bookingStatus === 'Submitted'
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      {b.bookingStatus}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-right">
                    <div className="flex items-center justify-end gap-1">
                      <button
                        onClick={() => handleOpenEditModal(b)}
                        className="p-1 rounded text-slate-400 hover:text-teal-600 hover:bg-slate-100"
                        title="Edit booking"
                      >
                        <Edit className="h-3.5 w-3.5" />
                      </button>
                      <button
                        onClick={() => handleDelete(b.id, b.poNumber)}
                        className="p-1 rounded text-slate-400 hover:text-rose-600 hover:bg-slate-100"
                        title="Delete booking"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal for New/Edit Booking */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-xl max-h-[90vh] overflow-y-auto p-6 space-y-4 animate-in zoom-in-95">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <PackageCheck className="h-5 w-5 text-teal-600" />
                <h2 className="text-base font-bold text-slate-900">
                  {editingBooking ? 'Edit Fabric Requirement' : 'Create Bulk Fabric Booking'}
                </h2>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                className="text-slate-400 hover:text-slate-700 p-1 rounded-md"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveForm} className="space-y-3.5 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">PO Number</label>
                  <input
                    type="text"
                    value={formData.poNumber || ''}
                    onChange={(e) => setFormData({ ...formData, poNumber: e.target.value })}
                    required
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-slate-900 font-mono focus:border-teal-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Buyer Name</label>
                  <input
                    type="text"
                    value={formData.buyerName || ''}
                    onChange={(e) => setFormData({ ...formData, buyerName: e.target.value })}
                    required
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-slate-900 focus:border-teal-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Style Number</label>
                  <input
                    type="text"
                    value={formData.styleNumber || ''}
                    onChange={(e) => setFormData({ ...formData, styleNumber: e.target.value })}
                    required
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-slate-900 focus:border-teal-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Order Quantity (Pcs)</label>
                  <input
                    type="number"
                    value={formData.orderQuantityPcs || 0}
                    onChange={(e) =>
                      setFormData({ ...formData, orderQuantityPcs: parseInt(e.target.value) || 0 })
                    }
                    required
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-slate-900 font-bold focus:border-teal-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Unit</label>
                  <select
                    value={formData.unit || 'KG'}
                    onChange={(e) => setFormData({ ...formData, unit: e.target.value as any })}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-slate-900 font-bold focus:border-teal-500 focus:outline-none"
                  >
                    <option value="KG">KG (Knitwear)</option>
                    <option value="YDS">YDS (Woven)</option>
                    <option value="MTR">MTR (Woven)</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Net Cons / Pc</label>
                  <input
                    type="number"
                    step="0.001"
                    value={formData.netConsumptionKgOrMtr || 0}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        netConsumptionKgOrMtr: parseFloat(e.target.value) || 0,
                      })
                    }
                    required
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-slate-900 font-bold focus:border-teal-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Cut Waste %</label>
                  <input
                    type="number"
                    step="0.1"
                    value={formData.cuttingWastagePct || 0}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        cuttingWastagePct: parseFloat(e.target.value) || 0,
                      })
                    }
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-slate-900 focus:border-teal-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Dye Shrink %</label>
                  <input
                    type="number"
                    step="0.1"
                    value={formData.dyeingShrinkagePct || 0}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        dyeingShrinkagePct: parseFloat(e.target.value) || 0,
                      })
                    }
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-slate-900 focus:border-teal-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Alloc. Stock</label>
                  <input
                    type="number"
                    value={formData.allocatedInventory || 0}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        allocatedInventory: parseInt(e.target.value) || 0,
                      })
                    }
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-slate-900 focus:border-teal-500 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Fabric Description</label>
                <input
                  type="text"
                  value={formData.fabricDescription || ''}
                  onChange={(e) => setFormData({ ...formData, fabricDescription: e.target.value })}
                  placeholder="e.g. 100% Combed BCI Cotton Single Jersey 180 GSM"
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-slate-900 focus:border-teal-500 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Nominated Mill</label>
                  <input
                    type="text"
                    value={formData.nominatedMill || ''}
                    onChange={(e) => setFormData({ ...formData, nominatedMill: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-slate-900 focus:border-teal-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Booking Status</label>
                  <select
                    value={formData.bookingStatus || 'Draft'}
                    onChange={(e) => setFormData({ ...formData, bookingStatus: e.target.value as any })}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-slate-900 font-semibold focus:border-teal-500 focus:outline-none"
                  >
                    <option value="Draft">Draft</option>
                    <option value="Submitted">Submitted to Mill</option>
                    <option value="PI Received">PI Received</option>
                    <option value="LC Opened">LC Opened</option>
                    <option value="In-House">In-House (Arrived at Factory)</option>
                  </select>
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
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
                  {editingBooking ? 'Update Booking' : 'Save Booking'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
