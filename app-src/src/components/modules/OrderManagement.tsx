import React, { useState } from 'react';
import { useFormDraft } from '../../hooks/useKeptWork';
import {
  Plus,
  Search,
  Calendar,
  DollarSign,
  X,
  CheckCircle2,
  AlertTriangle,
  Edit,
  Trash2,
  Eye,
  Shirt,
  Users,
  Building2,
  Sparkles,
  Calculator,
  Layers,
  ArrowRight,
  Factory,
} from 'lucide-react';
import { PurchaseOrder, OrderStatus, Buyer, GarmentStyle, ColourBreakdown, NavigationModule } from '../../types';
import { storageService } from '../../services/storageService';
import { DemoBadge } from '../common/DemoBadge';

interface OrderManagementProps {
  onNavigate?: (module: NavigationModule) => void;
}

export const OrderManagement: React.FC<OrderManagementProps> = ({ onNavigate }) => {
  const [orders, setOrders] = useState<PurchaseOrder[]>(() => storageService.getOrders());
  const buyers: Buyer[] = storageService.getBuyers();
  const styles: GarmentStyle[] = storageService.getStyles();

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('All');
  const [buyerFilter, setBuyerFilter] = useState<string>('All');
  const [dataFilter, setDataFilter] = useState<'All' | 'Real' | 'Demo'>('All');

  const [selectedOrder, setSelectedOrder] = useState<PurchaseOrder | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<'create' | 'edit'>('create');

  const orderStatuses: OrderStatus[] = [
    'Inquiry',
    'Quotation',
    'Confirmed',
    'Fabric Sourcing',
    'Production',
    'Quality Inspection',
    'Shipment',
    'Completed',
  ];

  // Default Standard Size Range
  const defaultSizeRange = ['XS', 'S', 'M', 'L', 'XL', 'XXL'];

  // Form State
  const [formData, setFormData] = useState<{
    id?: string;
    buyerId: string;
    buyerName: string;
    styleId: string;
    styleNumber: string;
    orderNumber: string;
    orderDate: string;
    deliveryDate: string;
    shipmentDate: string;
    totalOrderQuantity: number;
    unitFOBPrice: number;
    currency: 'USD' | 'EUR' | 'GBP' | 'BDT';
    status: OrderStatus;
    sizeRange: string[];
    colours: ColourBreakdown[];
    remarks: string;
    isDemo: boolean;
  }>({
    buyerId: buyers[0]?.id || '',
    buyerName: buyers[0]?.name || '',
    styleId: styles[0]?.id || '',
    styleNumber: styles[0]?.styleNumber || '',
    orderNumber: '',
    orderDate: new Date().toISOString().split('T')[0],
    deliveryDate: new Date(Date.now() + 60 * 86400000).toISOString().split('T')[0],
    shipmentDate: new Date(Date.now() + 70 * 86400000).toISOString().split('T')[0],
    totalOrderQuantity: 10000,
    unitFOBPrice: 5.5,
    currency: 'USD',
    status: 'Inquiry',
    sizeRange: defaultSizeRange,
    colours: [
      {
        colourName: 'Jet Black',
        hexCode: '#111827',
        colourQuantity: 5000,
        sizeBreakdown: { XS: 500, S: 1000, M: 1500, L: 1000, XL: 500, XXL: 500 },
      },
      {
        colourName: 'Optic White',
        hexCode: '#ffffff',
        colourQuantity: 5000,
        sizeBreakdown: { XS: 500, S: 1000, M: 1500, L: 1000, XL: 500, XXL: 500 },
      },
    ],
    remarks: '',
    isDemo: false,
  });

  useFormDraft('order-form', isModalOpen, { modalMode, formData },
    (d) => { setModalMode(d.modalMode); setFormData(d.formData); setIsModalOpen(true); },
    (d) => storageService.getOrders().find((o) => o.id === d.formData.id));

  const [newColourInput, setNewColourInput] = useState('');

  // -------------------------------------------------------------
  // VALIDATION LOGIC
  // -------------------------------------------------------------
  // 1. Sum of all size-wise quantities for each colour must equal colourQuantity.
  // 2. Sum of all colour-wise quantities must equal totalOrderQuantity.
  const colourValidationResults = formData.colours.map((col) => {
    const sumOfSizes = Object.values(col.sizeBreakdown || {}).reduce((acc, val) => acc + (Number(val) || 0), 0);
    const statedQty = Number(col.colourQuantity) || 0;
    const diff = statedQty - sumOfSizes;
    const isValid = diff === 0;
    return {
      colourName: col.colourName,
      sumOfSizes,
      statedQty,
      diff,
      isValid,
    };
  });

  const sumOfAllColourQuantities = formData.colours.reduce((acc, col) => acc + (Number(col.colourQuantity) || 0), 0);
  const totalOrderDiff = (Number(formData.totalOrderQuantity) || 0) - sumOfAllColourQuantities;
  const isTotalQuantityValid = totalOrderDiff === 0;
  const areAllColoursValid = colourValidationResults.every((res) => res.isValid);
  const isFormReconciled = isTotalQuantityValid && areAllColoursValid;

  // Auto-reconciliation helper: Sums up sizes into colour totals and colour totals into totalOrderQuantity
  const handleAutoReconcile = () => {
    let grandTotal = 0;
    const reconciledColours = formData.colours.map((col) => {
      const sum = Object.values(col.sizeBreakdown || {}).reduce((acc, v) => acc + (Number(v) || 0), 0);
      grandTotal += sum;
      return {
        ...col,
        colourQuantity: sum,
      };
    });

    setFormData({
      ...formData,
      colours: reconciledColours,
      totalOrderQuantity: grandTotal,
    });
  };

  const filteredOrders = orders.filter((o) => {
    const matchesStatus = statusFilter === 'All' || o.status === statusFilter;
    const matchesBuyer = buyerFilter === 'All' || o.buyerId === buyerFilter || o.buyerName === buyerFilter;
    const matchesData =
      dataFilter === 'All' ||
      (dataFilter === 'Demo' ? o.isDemo === true : o.isDemo !== true);

    const ordNum = o.orderNumber || o.poNumber || '';
    const matchesSearch =
      ordNum.toLowerCase().includes(searchQuery.toLowerCase()) ||
      o.styleNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
      o.buyerName.toLowerCase().includes(searchQuery.toLowerCase());

    return matchesStatus && matchesBuyer && matchesData && matchesSearch;
  });

  /** FOB from the saved cost sheet of a style, when there is one. */
  const costedFob = (styleNumber?: string) => {
    const sheet = storageService.getCostings().find((c) => c.styleNumber.trim().toUpperCase() === (styleNumber ?? '').trim().toUpperCase());
    // Costings are saved while still being typed; a price without making cost is not ready to use.
    const ready = sheet && (!sheet.updatedAt || sheet.costOfMakingCMPerPc > 0 || sheet.inputs?.manualTotal != null);
    return ready && sheet.calculatedFOBPerPc > 0 ? Number(sheet.calculatedFOBPerPc.toFixed(2)) : undefined;
  };

  const handleOpenCreate = () => {
    setModalMode('create');
    const b = buyers[0];
    const s = styles[0];
    setFormData({
      id: `po-${Date.now()}`,
      buyerId: b?.id || '',
      buyerName: b?.name || '',
      styleId: s?.id || '',
      styleNumber: s?.styleNumber || '',
      orderNumber: '',
      orderDate: new Date().toISOString().split('T')[0],
      deliveryDate: new Date(Date.now() + 60 * 86400000).toISOString().split('T')[0],
      shipmentDate: new Date(Date.now() + 70 * 86400000).toISOString().split('T')[0],
      totalOrderQuantity: 0,
      unitFOBPrice: costedFob(s?.styleNumber) ?? s?.targetFOBPrice ?? 0,
      currency: b?.currency || 'USD',
      status: 'Confirmed',
      sizeRange: defaultSizeRange,
      colours: [{ colourName: 'Colour 1', colourQuantity: 0, sizeBreakdown: Object.fromEntries(defaultSizeRange.map((z) => [z, 0])) }],
      remarks: '',
      isDemo: false,
    });
    setIsModalOpen(true);
  };

  const handleOpenEdit = (order: PurchaseOrder, e?: React.MouseEvent) => {
    e?.stopPropagation();
    setModalMode('edit');
    setFormData({
      id: order.id,
      buyerId: order.buyerId,
      buyerName: order.buyerName,
      styleId: order.styleId,
      styleNumber: order.styleNumber,
      orderNumber: order.orderNumber || order.poNumber || '',
      orderDate: order.orderDate,
      deliveryDate: order.deliveryDate || order.shipmentDate,
      shipmentDate: order.shipmentDate,
      totalOrderQuantity: order.totalOrderQuantity ?? order.orderQty ?? 0,
      unitFOBPrice: order.unitFOBPrice ?? order.fobPriceUSD ?? 0,
      currency: order.currency || 'USD',
      status: order.status,
      sizeRange: order.sizeRange && order.sizeRange.length > 0 ? order.sizeRange : defaultSizeRange,
      colours:
        order.colours && order.colours.length > 0
          ? order.colours
          : [
              {
                colourName: 'Solid Black',
                hexCode: '#111827',
                colourQuantity: order.totalOrderQuantity || order.orderQty || 0,
                sizeBreakdown: { M: order.totalOrderQuantity || order.orderQty || 0 },
              },
            ],
      remarks: order.remarks || '',
      isDemo: order.isDemo ?? false,
    });
    setIsModalOpen(true);
  };

  const handleDelete = (orderId: string, orderNum: string, e?: React.MouseEvent) => {
    e?.stopPropagation();
    if (window.confirm(`Are you sure you want to delete order "${orderNum}"?`)) {
      storageService.deleteOrder(orderId);
      const updated = storageService.getOrders();
      setOrders(updated);
      if (selectedOrder?.id === orderId) setSelectedOrder(null);
    }
  };

  // Colour Management inside Form
  const handleAddColour = () => {
    if (!newColourInput.trim()) return;
    const initialSizeBreakdown: Record<string, number> = {};
    formData.sizeRange.forEach((sz) => {
      initialSizeBreakdown[sz] = 0;
    });

    const newCol: ColourBreakdown = {
      colourName: newColourInput.trim(),
      colourQuantity: 0,
      sizeBreakdown: initialSizeBreakdown,
    };

    setFormData({
      ...formData,
      colours: [...formData.colours, newCol],
    });
    setNewColourInput('');
  };

  const handleRemoveColour = (index: number) => {
    const updated = formData.colours.filter((_, i) => i !== index);
    setFormData({ ...formData, colours: updated });
  };

  const handleSizeQuantityChange = (colIndex: number, size: string, val: number) => {
    const updatedColours = [...formData.colours];
    const targetCol = { ...updatedColours[colIndex] };
    targetCol.sizeBreakdown = { ...targetCol.sizeBreakdown, [size]: val };
    updatedColours[colIndex] = targetCol;
    setFormData({ ...formData, colours: updatedColours });
  };

  const handleColourQuantityChange = (colIndex: number, val: number) => {
    const updatedColours = [...formData.colours];
    updatedColours[colIndex] = { ...updatedColours[colIndex], colourQuantity: val };
    setFormData({ ...formData, colours: updatedColours });
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();

    if (!isFormReconciled) {
      alert(
        'Quantity validation failed: Total order quantity must equal the sum of colour quantities, and each colour quantity must equal the sum of its sizes. Click "Auto-Reconcile Quantities" or adjust values.'
      );
      return;
    }

    if (!(formData.totalOrderQuantity > 0)) {
      alert('Enter the order quantity by colour and size.');
      return;
    }

    if (!formData.orderNumber?.trim()) {
      alert('Order Number (PO #) is required.');
      return;
    }

    const calculatedTotalValue = formData.totalOrderQuantity * formData.unitFOBPrice;

    const orderToSave: PurchaseOrder = {
      id: formData.id || `po-${Date.now()}`,
      buyerId: formData.buyerId,
      buyerName: formData.buyerName,
      orderNumber: formData.orderNumber.trim(),
      poNumber: formData.orderNumber.trim(),
      styleId: formData.styleId,
      styleNumber: formData.styleNumber,
      orderDate: formData.orderDate,
      deliveryDate: formData.deliveryDate,
      shipmentDate: formData.shipmentDate,
      totalOrderQuantity: formData.totalOrderQuantity,
      orderQty: formData.totalOrderQuantity,
      sizeRange: formData.sizeRange,
      colours: formData.colours,
      unitFOBPrice: formData.unitFOBPrice,
      fobPriceUSD: formData.unitFOBPrice,
      currency: formData.currency,
      totalOrderValue: calculatedTotalValue,
      totalAmountUSD: calculatedTotalValue,
      status: formData.status,
      remarks: formData.remarks,
      isDemo: formData.isDemo ?? false,
      deliveryPort: 'Chittagong Port, Bangladesh',
    };

    storageService.saveOrder(orderToSave);
    const updated = storageService.getOrders();
    setOrders(updated);
    setIsModalOpen(false);

    if (selectedOrder?.id === orderToSave.id) {
      setSelectedOrder(orderToSave);
    }
  };

  const totalFilteredQuantity = filteredOrders.reduce((sum, o) => sum + (o.totalOrderQuantity ?? o.orderQty ?? 0), 0);
  const totalFilteredValue = filteredOrders.reduce((sum, o) => sum + (o.totalOrderValue ?? o.totalAmountUSD ?? 0), 0);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-lg font-bold text-slate-900 tracking-tight">Order Management Workspace</h2>
            <DemoBadge label="PRODUCTION ORDERS" />
          </div>
          <p className="text-xs text-slate-500">
            Purchase Orders linked to Buyers and Styles with multi-colour, size-wise matrix grids and automated reconciliation validation.
          </p>
        </div>

        <button
          onClick={handleOpenCreate}
          className="inline-flex items-center gap-1.5 rounded-lg bg-teal-600 px-3.5 py-2 text-xs font-semibold text-white shadow-xs hover:bg-teal-700 transition-colors"
        >
          <Plus className="h-4 w-4" />
          <span>Create New Order</span>
        </button>
      </div>

      {/* Aggregate Metrics Bar */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
          <span className="text-[11px] font-medium text-slate-500 uppercase">Filtered Orders</span>
          <p className="text-xl font-bold font-mono text-slate-900 mt-1">{filteredOrders.length}</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
          <span className="text-[11px] font-medium text-slate-500 uppercase">Total Pieces</span>
          <p className="text-xl font-bold font-mono text-slate-900 mt-1">{totalFilteredQuantity.toLocaleString()} pcs</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
          <span className="text-[11px] font-medium text-slate-500 uppercase">Order Value</span>
          <p className="text-xl font-bold font-mono text-teal-700 mt-1">${(totalFilteredValue / 1000).toFixed(1)}k USD</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
          <span className="text-[11px] font-medium text-slate-500 uppercase">Active In Production</span>
          <p className="text-xl font-bold font-mono text-emerald-700 mt-1">
            {orders.filter((o) => o.status === 'Production' || o.status === 'Confirmed').length} Active
          </p>
        </div>
      </div>

      {/* Filters Bar */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-12 gap-3 bg-white p-3.5 rounded-xl border border-slate-200 shadow-xs text-xs">
        {/* Search */}
        <div className="md:col-span-4 relative">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search PO #, style #, buyer..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="h-9 w-full rounded-lg border border-slate-300 pl-9 pr-3 text-xs focus:border-teal-600 focus:outline-none"
          />
        </div>

        {/* Status Filter */}
        <div className="md:col-span-3">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="h-9 w-full rounded-lg border border-slate-300 px-3 text-xs text-slate-800 focus:border-teal-600 focus:outline-none"
          >
            <option value="All">All Order Statuses</option>
            {orderStatuses.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>
        </div>

        {/* Buyer Filter */}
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

        {/* Demo vs Real */}
        <div className="md:col-span-2">
          <select
            value={dataFilter}
            onChange={(e) => setDataFilter(e.target.value as any)}
            className="h-9 w-full rounded-lg border border-slate-300 px-3 text-xs text-slate-800 focus:border-teal-600 focus:outline-none"
          >
            <option value="All">All ({orders.length})</option>
            <option value="Real">Real ({orders.filter((o) => !o.isDemo).length})</option>
            <option value="Demo">Demo ({orders.filter((o) => o.isDemo).length})</option>
          </select>
        </div>
      </div>

      {/* Orders Table */}
      <div className="rounded-xl border border-slate-200 bg-white shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-700 border-b border-slate-200">
              <tr>
                <th className="px-5 py-3.5 font-semibold">Order / PO #</th>
                <th className="px-4 py-3.5 font-semibold">Buyer Organization</th>
                <th className="px-4 py-3.5 font-semibold">Garment Style</th>
                <th className="px-4 py-3.5 font-semibold text-right">Order Qty</th>
                <th className="px-4 py-3.5 font-semibold text-right">Unit FOB</th>
                <th className="px-4 py-3.5 font-semibold text-right">Total Order Value</th>
                <th className="px-4 py-3.5 font-semibold">Delivery Date</th>
                <th className="px-4 py-3.5 font-semibold">Shipment Date</th>
                <th className="px-4 py-3.5 font-semibold">Status</th>
                <th className="px-5 py-3.5 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredOrders.length === 0 ? (
                <tr>
                  <td colSpan={10} className="px-5 py-12 text-center text-slate-500">
                    No purchase orders match your criteria. Click Create New Order to add one.
                  </td>
                </tr>
              ) : (
                filteredOrders.map((ord) => {
                  const qty = ord.totalOrderQuantity ?? ord.orderQty ?? 0;
                  const price = ord.unitFOBPrice ?? ord.fobPriceUSD ?? 0;
                  const val = ord.totalOrderValue ?? ord.totalAmountUSD ?? qty * price;

                  return (
                    <tr
                      key={ord.id}
                      onClick={() => setSelectedOrder(ord)}
                      className="hover:bg-slate-50/80 cursor-pointer transition-colors"
                    >
                      <td className="px-5 py-3.5 font-mono font-bold text-slate-900">
                        <div className="flex items-center gap-1.5">
                          <span>{ord.orderNumber || ord.poNumber}</span>
                          {ord.isDemo && (
                            <span className="text-[9px] font-semibold text-amber-700 bg-amber-50 px-1 rounded border border-amber-200">
                              DEMO
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-slate-800 font-medium">{ord.buyerName}</td>
                      <td className="px-4 py-3.5">
                        <span className="font-mono font-bold text-slate-900 block">{ord.styleNumber}</span>
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono font-bold text-slate-900">
                        {qty.toLocaleString()} pcs
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono text-slate-700">
                        ${price.toFixed(2)}
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono font-bold text-teal-700">
                        ${val.toLocaleString()} {ord.currency || 'USD'}
                      </td>
                      <td className="px-4 py-3.5 font-mono text-slate-600">
                        {ord.deliveryDate || '—'}
                      </td>
                      <td className="px-4 py-3.5 font-mono text-slate-600">
                        {ord.shipmentDate || '—'}
                      </td>
                      <td className="px-4 py-3.5">
                        <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-semibold bg-teal-50 text-teal-800 border border-teal-200/60">
                          {ord.status}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <div className="flex items-center justify-end gap-1">
                          {onNavigate && (
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                onNavigate('production-plan');
                              }}
                              className="rounded p-1 text-teal-600 hover:bg-teal-50 hover:text-teal-800"
                              title="Open Production Plan & T&A Critical Path"
                            >
                              <Factory className="h-3.5 w-3.5" />
                            </button>
                          )}
                          <button
                            onClick={(e) => handleOpenEdit(ord, e)}
                            className="rounded p-1 text-slate-400 hover:bg-slate-200 hover:text-slate-700"
                            title="Edit Order"
                          >
                            <Edit className="h-3.5 w-3.5" />
                          </button>
                          <button
                            onClick={(e) => handleDelete(ord.id, ord.orderNumber || ord.poNumber || '', e)}
                            className="rounded p-1 text-slate-400 hover:bg-red-50 hover:text-red-600"
                            title="Delete Order"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Order Details Drawer / Modal with Matrix Grid */}
      {selectedOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
          <div className="w-full max-w-3xl rounded-xl bg-white shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[90vh]">
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4 bg-slate-50 shrink-0">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-teal-600 text-white font-mono font-bold text-sm">
                  PO
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-base font-bold text-slate-900">
                      {selectedOrder.orderNumber || selectedOrder.poNumber}
                    </h3>
                    <span className="text-xs font-semibold text-slate-600">· {selectedOrder.styleNumber}</span>
                    {selectedOrder.isDemo && <DemoBadge label="DEMO ORDER" />}
                  </div>
                  <p className="text-xs text-slate-500">
                    Buyer: {selectedOrder.buyerName} · Status: <span className="font-semibold text-teal-700">{selectedOrder.status}</span>
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                {onNavigate && (
                  <button
                    onClick={() => {
                      setSelectedOrder(null);
                      onNavigate('production-plan');
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-teal-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-teal-700 transition-colors shadow-2xs"
                  >
                    <Factory className="h-3.5 w-3.5" />
                    <span>Open Production Plan (T&A)</span>
                  </button>
                )}
                <button
                  onClick={() => setSelectedOrder(null)}
                  className="rounded-lg p-1 text-slate-400 hover:bg-slate-200 hover:text-slate-700"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            <div className="p-6 overflow-y-auto flex-1 space-y-6 text-xs">
              {/* Commercial Summary Cards */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="rounded-lg bg-slate-50 p-3 border border-slate-200">
                  <span className="text-[10px] text-slate-400 block uppercase">Total Quantity</span>
                  <span className="text-base font-bold font-mono text-slate-900">
                    {(selectedOrder.totalOrderQuantity ?? selectedOrder.orderQty ?? 0).toLocaleString()} pcs
                  </span>
                </div>
                <div className="rounded-lg bg-slate-50 p-3 border border-slate-200">
                  <span className="text-[10px] text-slate-400 block uppercase">Unit FOB Price</span>
                  <span className="text-base font-bold font-mono text-slate-900">
                    ${(selectedOrder.unitFOBPrice ?? selectedOrder.fobPriceUSD ?? 0).toFixed(2)}
                  </span>
                </div>
                <div className="rounded-lg bg-slate-50 p-3 border border-slate-200">
                  <span className="text-[10px] text-slate-400 block uppercase">Total Order Value</span>
                  <span className="text-base font-bold font-mono text-teal-700">
                    ${(selectedOrder.totalOrderValue ?? selectedOrder.totalAmountUSD ?? 0).toLocaleString()}
                  </span>
                </div>
                <div className="rounded-lg bg-slate-50 p-3 border border-slate-200">
                  <span className="text-[10px] text-slate-400 block uppercase">Shipment Date</span>
                  <span className="text-sm font-semibold font-mono text-slate-800">
                    {selectedOrder.shipmentDate || '—'}
                  </span>
                </div>
              </div>

              {/* Colour-Wise and Size-Wise Breakdown Matrix Table */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="font-bold text-slate-900 uppercase tracking-wider text-[11px] block">
                    Colour-Wise & Size-Wise Quantity Matrix
                  </span>
                  <span className="text-[11px] font-mono text-slate-500">
                    Sizes: {(selectedOrder.sizeRange || defaultSizeRange).join(' · ')}
                  </span>
                </div>

                <div className="border border-slate-200 rounded-lg overflow-hidden">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 text-slate-700 border-b border-slate-200">
                      <tr>
                        <th className="px-4 py-2.5 font-semibold">Colour</th>
                        {(selectedOrder.sizeRange || defaultSizeRange).map((sz) => (
                          <th key={sz} className="px-3 py-2.5 text-center font-semibold font-mono">
                            {sz}
                          </th>
                        ))}
                        <th className="px-4 py-2.5 text-right font-semibold">Colour Total</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {(selectedOrder.colours || []).map((col, idx) => (
                        <tr key={idx} className="hover:bg-slate-50">
                          <td className="px-4 py-2.5 font-semibold text-slate-900">
                            <div className="flex items-center gap-2">
                              {col.hexCode && (
                                <span
                                  className="h-3 w-3 rounded-full border border-black/20 shrink-0"
                                  style={{ backgroundColor: col.hexCode }}
                                />
                              )}
                              <span>{col.colourName}</span>
                            </div>
                          </td>
                          {(selectedOrder.sizeRange || defaultSizeRange).map((sz) => (
                            <td key={sz} className="px-3 py-2.5 text-center font-mono text-slate-700">
                              {(col.sizeBreakdown?.[sz] || 0).toLocaleString()}
                            </td>
                          ))}
                          <td className="px-4 py-2.5 text-right font-mono font-bold text-slate-900">
                            {col.colourQuantity.toLocaleString()} pcs
                          </td>
                        </tr>
                      ))}
                    </tbody>
                    <tfoot className="bg-slate-50 font-bold border-t border-slate-200">
                      <tr>
                        <td className="px-4 py-2.5 text-slate-900">Reconciled Total</td>
                        {(selectedOrder.sizeRange || defaultSizeRange).map((sz) => {
                          const sizeTotal = (selectedOrder.colours || []).reduce(
                            (sum, c) => sum + (c.sizeBreakdown?.[sz] || 0),
                            0
                          );
                          return (
                            <td key={sz} className="px-3 py-2.5 text-center font-mono text-teal-800">
                              {sizeTotal.toLocaleString()}
                            </td>
                          );
                        })}
                        <td className="px-4 py-2.5 text-right font-mono text-teal-700">
                          {(selectedOrder.totalOrderQuantity ?? selectedOrder.orderQty ?? 0).toLocaleString()} pcs
                        </td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
              </div>

              {selectedOrder.remarks && (
                <div className="rounded-lg border border-slate-200 p-3 bg-slate-50 text-slate-700">
                  <span className="font-bold text-slate-800 block text-[11px] mb-1">Remarks:</span>
                  <p>{selectedOrder.remarks}</p>
                </div>
              )}
            </div>

            <div className="flex items-center justify-between border-t border-slate-200 bg-slate-50 px-6 py-3 shrink-0">
              <button
                onClick={() => handleOpenEdit(selectedOrder)}
                className="rounded-lg border border-slate-300 bg-white px-3.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
              >
                Edit Order
              </button>
              <button
                onClick={() => setSelectedOrder(null)}
                className="rounded-lg bg-slate-900 px-4 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Create / Edit Order Modal with Real-time Validation */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
          <div className="w-full max-w-3xl rounded-xl bg-white shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[92vh]">
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4 bg-slate-50 shrink-0">
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  {modalMode === 'create' ? 'Create Purchase Order' : 'Edit Purchase Order'}
                </h3>
                <p className="text-[11px] text-slate-500">
                  Connect buyer and style, specify colour/size matrix with automated quantity validation.
                </p>
              </div>
              <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-slate-700">
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSave} className="p-6 space-y-5 overflow-y-auto flex-1 text-xs">
              {/* Buyer & Style Connection */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Buyer Organization *</label>
                  <select
                    value={formData.buyerName}
                    onChange={(e) => {
                      const selB = buyers.find((b) => b.name === e.target.value);
                      setFormData({
                        ...formData,
                        buyerName: e.target.value,
                        buyerId: selB?.id || formData.buyerId,
                        currency: selB?.currency || formData.currency,
                      });
                    }}
                    className="w-full rounded-md border border-slate-300 px-3 py-1.5 text-slate-900 focus:border-teal-600 focus:outline-none"
                  >
                    {buyers.map((b) => (
                      <option key={b.id} value={b.name}>
                        {b.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Garment Style Reference *</label>
                  <select
                    value={formData.styleNumber}
                    onChange={(e) => {
                      const selS = styles.find((s) => s.styleNumber === e.target.value);
                      setFormData({
                        ...formData,
                        styleNumber: e.target.value,
                        styleId: selS?.id || formData.styleId,
                        unitFOBPrice: costedFob(selS?.styleNumber) ?? (selS?.targetFOBPrice || formData.unitFOBPrice),
                      });
                    }}
                    className="w-full rounded-md border border-slate-300 px-3 py-1.5 text-slate-900 font-mono focus:border-teal-600 focus:outline-none"
                  >
                    {styles.map((s) => (
                      <option key={s.id} value={s.styleNumber}>
                        {s.styleNumber} — {s.styleName} (${s.targetFOBPrice})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Order / PO Number *</label>
                  <input
                    type="text"
                    required
                    value={formData.orderNumber}
                    onChange={(e) => setFormData({ ...formData, orderNumber: e.target.value })}
                    placeholder="e.g. PO-HM-884102"
                    className="w-full rounded-md border border-slate-300 px-3 py-1.5 text-slate-900 font-mono uppercase focus:border-teal-600 focus:outline-none"
                  />
                </div>
              </div>

              {/* Dates and Commercials */}
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Order Date</label>
                  <input
                    type="date"
                    value={formData.orderDate}
                    onChange={(e) => setFormData({ ...formData, orderDate: e.target.value })}
                    className="w-full rounded-md border border-slate-300 px-3 py-1.5 font-mono text-slate-900 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Delivery Date</label>
                  <input
                    type="date"
                    value={formData.deliveryDate}
                    onChange={(e) => setFormData({ ...formData, deliveryDate: e.target.value })}
                    className="w-full rounded-md border border-slate-300 px-3 py-1.5 font-mono text-slate-900 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Shipment Ex-Factory</label>
                  <input
                    type="date"
                    value={formData.shipmentDate}
                    onChange={(e) => setFormData({ ...formData, shipmentDate: e.target.value })}
                    className="w-full rounded-md border border-slate-300 px-3 py-1.5 font-mono text-slate-900 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Order Status</label>
                  <select
                    value={formData.status}
                    onChange={(e) => setFormData({ ...formData, status: e.target.value as OrderStatus })}
                    className="w-full rounded-md border border-slate-300 px-3 py-1.5 text-slate-900 focus:border-teal-600 focus:outline-none"
                  >
                    {orderStatuses.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Stated Totals and Live FOB Calculation */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-3.5 rounded-lg bg-slate-50 border border-slate-200">
                <div>
                  <label className="font-semibold text-slate-800 block mb-1">Total Stated Order Qty (pcs) *</label>
                  <input
                    type="number"
                    min="1"
                    value={formData.totalOrderQuantity}
                    onChange={(e) => setFormData({ ...formData, totalOrderQuantity: parseInt(e.target.value) || 0 })}
                    className="w-full rounded-md border border-slate-300 bg-white px-3 py-1.5 font-mono font-bold text-slate-900 text-sm focus:border-teal-600 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="font-semibold text-slate-800 block mb-1">Unit FOB Price ($) *</label>
                  <div className="flex items-center gap-1.5">
                    <input
                      type="number"
                      step="0.05"
                      min="0.1"
                      value={formData.unitFOBPrice}
                      onChange={(e) => setFormData({ ...formData, unitFOBPrice: parseFloat(e.target.value) || 0 })}
                      className="w-full rounded-md border border-slate-300 bg-white px-3 py-1.5 font-mono font-bold text-slate-900 text-sm focus:border-teal-600 focus:outline-none"
                    />
                    <span className="font-mono text-slate-500 font-semibold">{formData.currency}</span>
                  </div>
                </div>

                <div>
                  <span className="font-semibold text-slate-800 block mb-1">Total Calculated Order Value</span>
                  <div className="h-8 flex items-center font-mono font-bold text-base text-teal-700">
                    ${(formData.totalOrderQuantity * formData.unitFOBPrice).toLocaleString()} {formData.currency}
                  </div>
                </div>
              </div>

              {/* ----------------------------------------------------------------- */}
              {/* REAL-TIME QUANTITY VALIDATION BANNER */}
              {/* ----------------------------------------------------------------- */}
              <div
                className={`rounded-lg p-3.5 border transition-all ${
                  isFormReconciled
                    ? 'bg-emerald-50/80 border-emerald-200 text-emerald-900'
                    : 'bg-amber-50/90 border-amber-300 text-amber-950'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-2">
                    {isFormReconciled ? (
                      <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0 mt-0.5" />
                    ) : (
                      <AlertTriangle className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
                    )}
                    <div>
                      <span className="font-bold block text-xs">
                        {isFormReconciled
                          ? 'Quantity Reconciliation: All Quantities Balanced'
                          : 'Quantity Reconciliation Alert (Rule 4)'}
                      </span>
                      <p className="text-[11px] mt-0.5 leading-relaxed">
                        {isFormReconciled ? (
                          `The sum of all colour-wise quantities (${sumOfAllColourQuantities.toLocaleString()} pcs) matches stated total (${formData.totalOrderQuantity.toLocaleString()} pcs), and all size breakdowns match their colour totals.`
                        ) : (
                          <>
                            {!isTotalQuantityValid && (
                              <span className="block font-semibold">
                                • Stated Order Total ({formData.totalOrderQuantity.toLocaleString()} pcs) ≠ Sum of Colours ({sumOfAllColourQuantities.toLocaleString()} pcs). Difference: {totalOrderDiff > 0 ? `+${totalOrderDiff}` : totalOrderDiff} pcs.
                              </span>
                            )}
                            {colourValidationResults
                              .filter((r) => !r.isValid)
                              .map((r) => (
                                <span key={r.colourName} className="block">
                                  • Colour "{r.colourName}": Stated {r.statedQty.toLocaleString()} pcs ≠ Sum of sizes ({r.sumOfSizes.toLocaleString()} pcs). Diff: {r.diff > 0 ? `+${r.diff}` : r.diff} pcs.
                                </span>
                              ))}
                          </>
                        )}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={handleAutoReconcile}
                    className="inline-flex items-center gap-1 rounded bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 border border-slate-300 shadow-xs hover:bg-slate-50 shrink-0"
                  >
                    <Calculator className="h-3 w-3 text-teal-600" />
                    <span>Auto-Reconcile Quantities</span>
                  </button>
                </div>
              </div>

              {/* Colour-Wise & Size-Wise Breakdown Matrix Editor */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-900 uppercase tracking-wider text-[11px]">
                    Colour & Size Matrix Breakdown
                  </span>
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      placeholder="Add colour (e.g. Olive Drab)"
                      value={newColourInput}
                      onChange={(e) => setNewColourInput(e.target.value)}
                      className="rounded border border-slate-300 px-2.5 py-1 text-slate-900 text-xs w-44"
                    />
                    <button
                      type="button"
                      onClick={handleAddColour}
                      className="rounded bg-slate-900 px-2.5 py-1 text-white hover:bg-slate-800 text-xs font-medium"
                    >
                      Add Colour
                    </button>
                  </div>
                </div>

                <div className="border border-slate-200 rounded-lg overflow-x-auto">
                  <table className="w-full text-left text-xs min-w-[600px]">
                    <thead className="bg-slate-100/70 text-slate-700 border-b border-slate-200">
                      <tr>
                        <th className="px-3 py-2 font-semibold min-w-[130px]">Colour Name</th>
                        <th className="px-3 py-2 font-semibold text-center w-28 bg-slate-200/50">Stated Colour Qty</th>
                        {formData.sizeRange.map((sz) => (
                          <th key={sz} className="px-2 py-2 text-center font-mono font-semibold">
                            {sz}
                          </th>
                        ))}
                        <th className="px-2 py-2 text-center font-semibold w-24">Size Sum</th>
                        <th className="px-2 py-2 text-center w-10"></th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {formData.colours.map((col, colIdx) => {
                        const sizeSum = Object.values(col.sizeBreakdown || {}).reduce(
                          (sum, v) => sum + (Number(v) || 0),
                          0
                        );
                        const isColBalanced = sizeSum === (Number(col.colourQuantity) || 0);

                        return (
                          <tr key={colIdx} className="hover:bg-slate-50">
                            <td className="px-3 py-2">
                              <input
                                type="text"
                                value={col.colourName}
                                onChange={(e) => {
                                  const updated = [...formData.colours];
                                  updated[colIdx].colourName = e.target.value;
                                  setFormData({ ...formData, colours: updated });
                                }}
                                className="w-full rounded border border-transparent hover:border-slate-300 focus:border-teal-600 px-1.5 py-0.5 font-semibold text-slate-900 focus:outline-none"
                              />
                            </td>

                            <td className="px-3 py-2 text-center bg-slate-50">
                              <input
                                type="number"
                                min="0"
                                value={col.colourQuantity}
                                onChange={(e) => handleColourQuantityChange(colIdx, parseInt(e.target.value) || 0)}
                                className={`w-20 rounded border px-1.5 py-0.5 text-center font-mono font-bold focus:outline-none ${
                                  isColBalanced
                                    ? 'border-slate-300 text-slate-900'
                                    : 'border-amber-400 bg-amber-50 text-amber-900'
                                }`}
                              />
                            </td>

                            {formData.sizeRange.map((sz) => (
                              <td key={sz} className="px-2 py-2 text-center">
                                <input
                                  type="number"
                                  min="0"
                                  value={col.sizeBreakdown?.[sz] || 0}
                                  onChange={(e) =>
                                    handleSizeQuantityChange(colIdx, sz, parseInt(e.target.value) || 0)
                                  }
                                  className="w-14 rounded border border-slate-200 hover:border-slate-300 focus:border-teal-600 px-1 py-0.5 text-center font-mono text-slate-800 focus:outline-none"
                                />
                              </td>
                            ))}

                            <td className="px-2 py-2 text-center font-mono font-bold">
                              <span
                                className={`inline-block px-1.5 py-0.5 rounded text-[11px] ${
                                  isColBalanced ? 'text-emerald-700 bg-emerald-50' : 'text-amber-800 bg-amber-100'
                                }`}
                              >
                                {sizeSum.toLocaleString()}
                              </span>
                            </td>

                            <td className="px-2 py-2 text-center">
                              {formData.colours.length > 1 && (
                                <button
                                  type="button"
                                  onClick={() => handleRemoveColour(colIdx)}
                                  className="text-slate-400 hover:text-red-600 p-0.5"
                                  title="Remove colour"
                                >
                                  <X className="h-3.5 w-3.5" />
                                </button>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">Production & Inspection Remarks</label>
                <textarea
                  rows={2}
                  value={formData.remarks || ''}
                  onChange={(e) => setFormData({ ...formData, remarks: e.target.value })}
                  placeholder="Factory line instructions, fabric in-house status, or packaging specs..."
                  className="w-full rounded-md border border-slate-300 px-3 py-1.5 text-slate-900 focus:border-teal-600 focus:outline-none"
                />
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-slate-200">
                <span className="text-[11px] font-mono text-slate-500">
                  Status: {isFormReconciled ? '✓ Validated' : '⚠ Discrepancy present'}
                </span>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setIsModalOpen(false)}
                    className="rounded-md px-3.5 py-1.5 font-medium text-slate-600 hover:bg-slate-100"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="rounded-md bg-teal-600 px-4 py-1.5 font-semibold text-white hover:bg-teal-700 transition-colors shadow-xs"
                  >
                    {modalMode === 'create' ? 'Create Order' : 'Update Order'}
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
