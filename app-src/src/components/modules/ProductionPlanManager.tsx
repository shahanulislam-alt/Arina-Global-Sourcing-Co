import React, { useState } from 'react';
import { useFormDraft } from '../../hooks/useKeptWork';
import {
  Calendar,
  CheckCircle2,
  Clock,
  AlertTriangle,
  FileSpreadsheet,
  Download,
  Plus,
  Edit3,
  Building2,
  TrendingUp,
  Layers,
  ArrowRight,
  ShieldCheck,
  Check,
  ChevronDown,
  Filter,
  Search,
  Sparkles,
  Printer,
  RefreshCw,
} from 'lucide-react';
import { OrderPicker } from '../common/OrderPicker';
import { DemoBadge } from '../common/DemoBadge';
import {
  ProductionPlan,
  ProductionMilestone,
  ProductionMilestoneCategory,
  DailyProductionLog,
  PurchaseOrder,
  NavigationModule,
} from '../../types';
import { productionPlanService } from '../../services/productionPlanService';
import { storageService } from '../../services/storageService';

interface ProductionPlanManagerProps {
  onNavigateToOrder?: (orderId: string) => void;
  onNavigate?: (module: NavigationModule) => void;
}

export const ProductionPlanManager: React.FC<ProductionPlanManagerProps> = ({
  onNavigateToOrder,
  onNavigate,
}) => {
  const [plans, setPlans] = useState<ProductionPlan[]>(() => productionPlanService.getPlans());
  const [selectedPlanId, setSelectedPlanId] = useState<string>(plans[0]?.id || '');
  const [activeTab, setActiveTab] = useState<'milestones' | 'daily-logs' | 'gantt'>('milestones');
  const [categoryFilter, setCategoryFilter] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedMilestone, setSelectedMilestone] = useState<ProductionMilestone | null>(null);
  const [isEditModalOpen, setIsEditModalOpen] = useState<boolean>(false);
  const [notification, setNotification] = useState<string | null>(null);

  // New plan modal
  const [isNewPlanModalOpen, setIsNewPlanModalOpen] = useState<boolean>(false);
  const [availableOrders] = useState<PurchaseOrder[]>(() => storageService.getOrders());
  const [selectedOrderIdForNewPlan, setSelectedOrderIdForNewPlan] = useState<string>(
    availableOrders[0]?.id || ''
  );
  const [selectedTemplateForNewPlan, setSelectedTemplateForNewPlan] = useState<
    ProductionPlan['templateType']
  >('Local Fabric (70 Days)');

  const activePlan: ProductionPlan =
    plans.find((p) => p.id === selectedPlanId) || plans[0];

  // Milestone edit form state
  const [editStatus, setEditStatus] = useState<ProductionMilestone['status']>('In Progress');
  const [editActualDate, setEditActualDate] = useState<string>('');
  const [editRemarks, setEditRemarks] = useState<string>('');

  useFormDraft('milestone-form', isEditModalOpen, { selectedPlanId, selectedMilestone, editStatus, editActualDate, editRemarks },
    (d) => { setSelectedPlanId(d.selectedPlanId); setSelectedMilestone(d.selectedMilestone); setEditStatus(d.editStatus); setEditActualDate(d.editActualDate); setEditRemarks(d.editRemarks); setIsEditModalOpen(true); },
    (d) => plans.find((p) => p.id === d.selectedPlanId)?.milestones.find((m) => m.id === d.selectedMilestone?.id));

  const handleOpenMilestoneEdit = (m: ProductionMilestone) => {
    setSelectedMilestone(m);
    setEditStatus(m.status);
    setEditActualDate(m.actualDate || new Date().toISOString().split('T')[0]);
    setEditRemarks(m.remarks || '');
    setIsEditModalOpen(true);
  };

  const handleSaveMilestoneEdit = () => {
    if (!selectedMilestone) return;

    const updatedPlan = productionPlanService.updateMilestone(activePlan.id, selectedMilestone.id, {
      status: editStatus,
      actualDate: editStatus === 'Completed' ? editActualDate : undefined,
      remarks: editRemarks,
    });

    if (updatedPlan) {
      setPlans(productionPlanService.getPlans());
      setNotification(`Milestone "${selectedMilestone.name}" updated successfully.`);
      setTimeout(() => setNotification(null), 3500);
    }
    setIsEditModalOpen(false);
  };

  const handleCreateNewPlan = () => {
    const order = availableOrders.find((o) => o.id === selectedOrderIdForNewPlan);
    if (!order) return;

    const created = productionPlanService.createPlanFromOrder(order, selectedTemplateForNewPlan);
    const freshPlans = productionPlanService.getPlans();
    setPlans(freshPlans);
    setSelectedPlanId(created.id);
    setIsNewPlanModalOpen(false);
    setNotification(`Production plan generated for PO ${order.orderNumber} (${selectedTemplateForNewPlan})`);
    setTimeout(() => setNotification(null), 4000);
  };

  // Export CSV
  const handleExportCsv = () => {
    const headers = ['Category', 'Milestone Name', 'Planned Date', 'Actual Date', 'Status', 'Variance (Days)', 'Responsible Party', 'Critical Path', 'Remarks'];
    const rows = activePlan.milestones.map((m) => [
      `"${m.category}"`,
      `"${m.name}"`,
      m.plannedDate,
      m.actualDate || 'N/A',
      m.status,
      m.varianceDays,
      `"${m.responsibleParty}"`,
      m.isCriticalPath ? 'YES' : 'NO',
      `"${m.remarks || ''}"`,
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `ProductionPlan_${activePlan.poNumber}_${activePlan.styleNumber}.csv`);
    document.body.appendChild(link);
    link.click();
    link.remove();

    setNotification('Production Plan CSV exported successfully.');
    setTimeout(() => setNotification(null), 3000);
  };

  if (!activePlan) return (
    <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-6">
      <h1 className="text-xl font-bold text-slate-900">Production Plan &amp; T&amp;A</h1>
      <p className="text-sm text-slate-600">No production plan yet. Choose a purchase order to create its time and action plan.</p>
      <OrderPicker label="Create a plan from an order" onPick={(order) => {
        const created = productionPlanService.createPlanFromOrder(order, selectedTemplateForNewPlan);
        setPlans(productionPlanService.getPlans());
        setSelectedPlanId(created.id);
      }} />
    </div>
  );

  // Filtered milestones
  const filteredMilestones = activePlan.milestones.filter((m) => {
    if (categoryFilter !== 'All' && m.category !== categoryFilter) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchName = m.name.toLowerCase().includes(q);
      const matchCat = m.category.toLowerCase().includes(q);
      const matchResp = m.responsibleParty.toLowerCase().includes(q);
      if (!matchName && !matchCat && !matchResp) return false;
    }
    return true;
  });

  // Unique categories
  const categories: string[] = [
    'All',
    'Order & Technical Clearances',
    'Sample Approvals',
    'Raw Materials & Lab Testing',
    'PPM & Cutting',
    'Sewing & In-Line QA',
    'Washing, Finishing & Packing',
    'Final Audit & Inspection',
    'Logistics & Ex-Factory',
  ];

  // Calculate days remaining to ex-factory
  const today = new Date();
  const exDate = new Date(activePlan.exFactoryDate);
  const diffTime = exDate.getTime() - today.getTime();
  const daysRemaining = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

  // Count milestone statuses
  const completedCount = activePlan.milestones.filter((m) => m.status === 'Completed').length;
  const inProgressCount = activePlan.milestones.filter((m) => m.status === 'In Progress').length;
  const delayedCount = activePlan.milestones.filter((m) => m.status === 'Delayed' || m.status === 'Critical').length;
  const pendingCount = activePlan.milestones.filter((m) => m.status === 'Pending').length;

  return (
    <div className="space-y-6">
      {activePlan.overallStatus === 'At Risk' && <div role="alert" className="rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-xs text-amber-900"><strong>Schedule warning:</strong> The requested ex-factory date is earlier than the selected template lead time. Review milestones and revise dates before confirming the plan.</div>}

      {/* Top Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-teal-600 text-white shadow-xs">
              <Calendar className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl font-bold tracking-tight text-slate-900">
                  Production Plan & Critical Path Tracking
                </h1>
                <DemoBadge label="ORDER TO SHIPMENT T&A" />
              </div>
              <p className="text-xs text-slate-500">
                End-to-end milestone critical path follow-up from order placement, raw material in-house, cutting, sewing to ex-factory shipment.
              </p>
            </div>
          </div>
        </div>

        {/* Global Controls */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setIsNewPlanModalOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-teal-600 px-3.5 py-1.5 text-xs font-semibold text-white shadow-xs hover:bg-teal-700 transition-colors"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>New Plan from PO</span>
          </button>

          <button
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-2xs hover:bg-slate-50 transition-colors"
          >
            <Download className="h-3.5 w-3.5 text-slate-500" />
            <span>Export T&A (CSV)</span>
          </button>

          <button
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-2xs hover:bg-slate-50 transition-colors"
          >
            <Printer className="h-3.5 w-3.5 text-slate-500" />
            <span>Print Report</span>
          </button>
        </div>
      </div>

      {/* Notification Banner */}
      {notification && (
        <div className="rounded-lg bg-teal-50 border border-teal-200 p-3 text-xs text-teal-900 flex items-center justify-between gap-2 animate-in fade-in">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-teal-600 shrink-0" />
            <span>{notification}</span>
          </div>
          <button onClick={() => setNotification(null)} className="font-bold text-teal-700 hover:text-teal-900">
            ✕
          </button>
        </div>
      )}

      {/* Order Selector & Master Information Card */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-100 pb-4">
          {/* Active Plan Selector */}
          <div className="flex items-center gap-3">
            <span className="text-xs font-bold text-slate-600 uppercase tracking-wider">
              Select Active Production Plan:
            </span>
            <select
              value={selectedPlanId}
              onChange={(e) => setSelectedPlanId(e.target.value)}
              className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-bold text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-1 focus:ring-teal-600 shadow-2xs min-w-[260px]"
            >
              {plans.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.poNumber} · {p.buyerName} ({p.styleNumber})
                </option>
              ))}
            </select>
          </div>

          {/* Overall Health Status Badge */}
          <div className="flex items-center gap-2">
            <span className="text-xs font-medium text-slate-500">Plan Health:</span>
            <span
              className={`rounded-full px-3 py-1 text-xs font-bold uppercase tracking-wider ${
                activePlan.overallStatus === 'On Schedule'
                  ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                  : activePlan.overallStatus === 'Delayed'
                  ? 'bg-rose-100 text-rose-800 border border-rose-300'
                  : 'bg-amber-100 text-amber-800 border border-amber-300'
              }`}
            >
              ● {activePlan.overallStatus}
            </span>
            <span className="rounded-md bg-slate-100 text-slate-700 font-mono text-xs px-2.5 py-1 font-semibold">
              {activePlan.templateType}
            </span>
          </div>
        </div>

        {/* Order KPI Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 pt-1">
          <div className="rounded-xl bg-slate-50 p-3 space-y-1">
            <span className="text-[10px] uppercase font-bold text-slate-400 block font-mono">Buyer & Brand</span>
            <p className="text-xs font-bold text-slate-900 truncate" title={activePlan.buyerName}>
              {activePlan.buyerName}
            </p>
            <span className="text-[10px] text-teal-700 font-mono font-medium block">
              PO #{activePlan.poNumber}
            </span>
          </div>

          <div className="rounded-xl bg-slate-50 p-3 space-y-1">
            <span className="text-[10px] uppercase font-bold text-slate-400 block font-mono">Style & Allocated Units</span>
            <p className="text-xs font-bold text-slate-900">{activePlan.styleNumber}</p>
            <span className="text-[10px] text-slate-600 font-medium block">
              {activePlan.factoryUnit}
            </span>
          </div>

          <div className="rounded-xl bg-slate-50 p-3 space-y-1">
            <span className="text-[10px] uppercase font-bold text-slate-400 block font-mono">Order Quantity & Value</span>
            <p className="text-xs font-black text-slate-900 font-mono">
              {activePlan.orderQuantity.toLocaleString()} pcs
            </p>
            <span className="text-[10px] text-emerald-700 font-mono font-bold block">
              ${activePlan.totalOrderValueUSD.toLocaleString()} USD
            </span>
          </div>

          <div className="rounded-xl bg-slate-50 p-3 space-y-1">
            <span className="text-[10px] uppercase font-bold text-slate-400 block font-mono">Order Date & Lead Time</span>
            <p className="text-xs font-bold text-slate-900 font-mono">{activePlan.orderPlacementDate}</p>
            <span className="text-[10px] text-slate-600 font-mono block">
              {activePlan.totalLeadTimeDays} Days Lead Time
            </span>
          </div>

          <div className="rounded-xl bg-slate-50 p-3 space-y-1">
            <span className="text-[10px] uppercase font-bold text-slate-400 block font-mono">Ex-Factory Date</span>
            <p className="text-xs font-black text-teal-800 font-mono">{activePlan.exFactoryDate}</p>
            <span
              className={`text-[10px] font-bold font-mono block ${
                daysRemaining <= 15 ? 'text-rose-600' : 'text-slate-600'
              }`}
            >
              {daysRemaining > 0 ? `${daysRemaining} Days to Shipment` : 'Shipped'}
            </span>
          </div>

          <div className="rounded-xl bg-slate-50 p-3 space-y-1">
            <div className="flex items-center justify-between">
              <span className="text-[10px] uppercase font-bold text-slate-400 font-mono">Progress</span>
              <span className="text-xs font-bold font-mono text-teal-700">
                {activePlan.progressPercentage}%
              </span>
            </div>
            <div className="h-2 w-full bg-slate-200 rounded-full overflow-hidden mt-1">
              <div
                className="h-full bg-teal-600 rounded-full transition-all"
                style={{ width: `${activePlan.progressPercentage}%` }}
              />
            </div>
            <span className="text-[10px] text-slate-500 font-medium block truncate">
              Stage: {activePlan.currentStage}
            </span>
          </div>
        </div>

        {/* Milestone Status Summary Counters */}
        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100 text-xs">
          <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
            Milestones Breakdown:
          </span>
          <span className="rounded-md bg-emerald-50 text-emerald-800 px-2 py-0.5 font-bold border border-emerald-200 flex items-center gap-1">
            <CheckCircle2 className="h-3 w-3 text-emerald-600" />
            {completedCount} Completed
          </span>
          <span className="rounded-md bg-sky-50 text-sky-800 px-2 py-0.5 font-bold border border-sky-200 flex items-center gap-1">
            <Clock className="h-3 w-3 text-sky-600" />
            {inProgressCount} In Progress
          </span>
          {delayedCount > 0 && (
            <span className="rounded-md bg-rose-50 text-rose-800 px-2 py-0.5 font-bold border border-rose-200 flex items-center gap-1">
              <AlertTriangle className="h-3 w-3 text-rose-600" />
              {delayedCount} Delayed / Critical
            </span>
          )}
          <span className="rounded-md bg-slate-100 text-slate-700 px-2 py-0.5 font-semibold">
            {pendingCount} Pending
          </span>
          <span className="text-[11px] text-slate-400 font-mono ml-auto">
            Total Milestones: {activePlan.milestones.length}
          </span>
        </div>
      </div>

      {/* Main Tabs */}
      <div className="flex border-b border-slate-200">
        <button
          onClick={() => setActiveTab('milestones')}
          className={`flex items-center gap-2 px-5 py-3 text-xs font-bold border-b-2 transition-colors ${
            activeTab === 'milestones'
              ? 'border-teal-600 text-teal-700 bg-teal-50/30'
              : 'border-transparent text-slate-600 hover:text-slate-900 hover:border-slate-300'
          }`}
        >
          <Calendar className="h-4 w-4" />
          <span>Critical Path Milestone Matrix</span>
          <span className="ml-1 rounded-full bg-teal-100 px-2 py-0.5 text-[10px] text-teal-800 font-mono">
            {activePlan.milestones.length}
          </span>
        </button>

        <button
          onClick={() => setActiveTab('daily-logs')}
          className={`flex items-center gap-2 px-5 py-3 text-xs font-bold border-b-2 transition-colors ${
            activeTab === 'daily-logs'
              ? 'border-teal-600 text-teal-700 bg-teal-50/30'
              : 'border-transparent text-slate-600 hover:text-slate-900 hover:border-slate-300'
          }`}
        >
          <TrendingUp className="h-4 w-4" />
          <span>Daily Floor Production Tracking (Cutting, Sewing, Packing)</span>
          <span className="ml-1 rounded-full bg-slate-100 px-2 py-0.5 text-[10px] text-slate-700 font-mono">
            {activePlan.dailyLogs.length} Days
          </span>
        </button>

        <button
          onClick={() => setActiveTab('gantt')}
          className={`flex items-center gap-2 px-5 py-3 text-xs font-bold border-b-2 transition-colors ${
            activeTab === 'gantt'
              ? 'border-teal-600 text-teal-700 bg-teal-50/30'
              : 'border-transparent text-slate-600 hover:text-slate-900 hover:border-slate-300'
          }`}
        >
          <Layers className="h-4 w-4" />
          <span>Visual Critical Path Timeline</span>
        </button>
      </div>

      {/* TAB 1: MILESTONE CRITICAL PATH MATRIX */}
      {activeTab === 'milestones' && (
        <div className="space-y-4">
          {/* Filter Bar */}
          <div className="rounded-xl border border-slate-200 bg-white p-3 shadow-xs flex flex-wrap items-center justify-between gap-3 text-xs">
            {/* Category Filter */}
            <div className="flex items-center gap-2">
              <Filter className="h-3.5 w-3.5 text-slate-400" />
              <span className="font-bold text-slate-600 uppercase text-[10px]">Filter Stage:</span>
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-800 focus:outline-none focus:border-teal-600"
              >
                {categories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            {/* Search Input */}
            <div className="relative min-w-[220px]">
              <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-2" />
              <input
                type="text"
                placeholder="Search milestone or party..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white pl-8 pr-3 py-1 text-xs text-slate-800 focus:border-teal-600 focus:outline-none"
              />
            </div>
          </div>

          {/* Milestones Table */}
          <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-xs">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#0f1c3f] text-white">
                <tr>
                  <th className="px-4 py-3 font-semibold">Phase & Milestone</th>
                  <th className="px-3 py-3 font-semibold">Planned Date</th>
                  <th className="px-3 py-3 font-semibold">Actual Date</th>
                  <th className="px-3 py-3 font-semibold">Variance</th>
                  <th className="px-3 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 font-semibold">Responsible Party</th>
                  <th className="px-4 py-3 font-semibold">Remarks & Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {filteredMilestones.map((m) => (
                  <tr key={m.id} className="hover:bg-slate-50 transition-colors">
                    {/* Milestone Details */}
                    <td className="px-4 py-3.5 space-y-0.5">
                      <div className="flex items-center gap-1.5">
                        {m.isCriticalPath && (
                          <span className="rounded bg-rose-100 text-rose-800 text-[9px] font-black uppercase px-1.5 py-0.2 font-mono">
                            Critical Path
                          </span>
                        )}
                        <span className="font-bold text-slate-900">{m.name}</span>
                      </div>
                      <p className="text-[11px] text-slate-500 line-clamp-1">{m.description}</p>
                      <span className="text-[10px] text-teal-700 font-mono font-medium block">
                        {m.category}
                      </span>
                    </td>

                    {/* Planned Date */}
                    <td className="px-3 py-3.5 font-mono text-slate-700 font-medium">
                      {m.plannedDate}
                    </td>

                    {/* Actual Date */}
                    <td className="px-3 py-3.5 font-mono text-slate-900 font-bold">
                      {m.actualDate || (
                        <span className="text-slate-400 font-normal italic">Pending</span>
                      )}
                    </td>

                    {/* Variance */}
                    <td className="px-3 py-3.5 font-mono">
                      {m.varianceDays === 0 ? (
                        <span className="text-slate-600 font-medium">0d (On Time)</span>
                      ) : m.varianceDays < 0 ? (
                        <span className="text-emerald-700 font-bold font-mono">
                          {m.varianceDays}d (Ahead)
                        </span>
                      ) : (
                        <span className="text-rose-700 font-bold font-mono">
                          +{m.varianceDays}d (Delay)
                        </span>
                      )}
                    </td>

                    {/* Status Pill */}
                    <td className="px-3 py-3.5">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                          m.status === 'Completed'
                            ? 'bg-emerald-100 text-emerald-800'
                            : m.status === 'In Progress'
                            ? 'bg-sky-100 text-sky-800'
                            : m.status === 'Delayed' || m.status === 'Critical'
                            ? 'bg-rose-100 text-rose-800'
                            : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {m.status === 'Completed' && <Check className="h-3 w-3" />}
                        {m.status === 'In Progress' && <Clock className="h-3 w-3" />}
                        {m.status}
                      </span>
                    </td>

                    {/* Responsible Party */}
                    <td className="px-4 py-3.5 font-medium text-slate-700 text-[11px]">
                      {m.responsibleParty}
                    </td>

                    {/* Remarks & Edit Button */}
                    <td className="px-4 py-3.5 space-y-1">
                      <p className="text-[11px] text-slate-600 italic line-clamp-1">
                        {m.remarks || 'No remarks recorded'}
                      </p>
                      <button
                        onClick={() => handleOpenMilestoneEdit(m)}
                        className="inline-flex items-center gap-1 rounded border border-slate-300 bg-white px-2 py-0.5 text-[10px] font-bold text-slate-700 hover:bg-slate-100 transition-colors shadow-2xs"
                      >
                        <Edit3 className="h-3 w-3 text-slate-500" />
                        <span>Update Status</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 2: DAILY FLOOR PRODUCTION LOG */}
      {activeTab === 'daily-logs' && (
        <div className="space-y-4">
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                Daily RMG Assembly & Finishing Output Log (Unit 1 Ashulia)
              </h3>
              <p className="text-xs text-slate-500">
                Daily floor metrics comparing planned target pieces against actual factory output for PO #{activePlan.poNumber}.
              </p>
            </div>
            <span className="rounded-full bg-teal-100 text-teal-800 px-3 py-1 text-xs font-bold font-mono">
              Average Line Efficiency: 83.2%
            </span>
          </div>

          <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-xs">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#0f1c3f] text-white">
                <tr>
                  <th className="px-4 py-3 font-semibold">Date</th>
                  <th className="px-3 py-3 font-semibold">Cutting (Target / Actual)</th>
                  <th className="px-3 py-3 font-semibold">Sewing (Target / Actual)</th>
                  <th className="px-3 py-3 font-semibold">Finishing (Target / Actual)</th>
                  <th className="px-3 py-3 font-semibold">Packing (Target / Actual)</th>
                  <th className="px-3 py-3 font-semibold">Line Efficiency</th>
                  <th className="px-4 py-3 font-semibold">Floor Notes</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 font-mono">
                {activePlan.dailyLogs.map((log, idx) => (
                  <tr key={idx} className="hover:bg-slate-50 transition-colors">
                    <td className="px-4 py-3 font-bold text-slate-900">{log.date}</td>
                    <td className="px-3 py-3 text-slate-700">
                      {log.cuttingTarget} /{' '}
                      <strong className="text-teal-700">{log.cuttingActual}</strong>
                    </td>
                    <td className="px-3 py-3 text-slate-700">
                      {log.sewingTarget} /{' '}
                      <strong className="text-teal-700">{log.sewingActual}</strong>
                    </td>
                    <td className="px-3 py-3 text-slate-700">
                      {log.finishingTarget} /{' '}
                      <strong className="text-teal-700">{log.finishingActual}</strong>
                    </td>
                    <td className="px-3 py-3 text-slate-700">
                      {log.packingTarget} /{' '}
                      <strong className="text-teal-700">{log.packingActual}</strong>
                    </td>
                    <td className="px-3 py-3 font-bold text-emerald-700">
                      {log.lineEfficiencyPct}%
                    </td>
                    <td className="px-4 py-3 font-sans text-xs text-slate-600">
                      {log.notes}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: GANTT & TIMELINE OVERVIEW */}
      {activeTab === 'gantt' && (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-6">
          <div>
            <h3 className="text-sm font-bold text-slate-900">
              Visual Critical Path Progression (Order Placement to Ex-Factory)
            </h3>
            <p className="text-xs text-slate-500">
              Chronological milestone map spanning the {activePlan.totalLeadTimeDays}-day lead time.
            </p>
          </div>

          <div className="space-y-4">
            {activePlan.milestones.map((m, idx) => (
              <div key={m.id} className="relative flex items-start gap-4">
                <div className="flex flex-col items-center">
                  <div
                    className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold text-white ${
                      m.status === 'Completed'
                        ? 'bg-emerald-600'
                        : m.status === 'In Progress'
                        ? 'bg-sky-600'
                        : m.status === 'Delayed'
                        ? 'bg-rose-600'
                        : 'bg-slate-300'
                    }`}
                  >
                    {idx + 1}
                  </div>
                  {idx < activePlan.milestones.length - 1 && (
                    <div className="h-10 w-0.5 bg-slate-200" />
                  )}
                </div>

                <div className="flex-1 rounded-xl bg-slate-50 border border-slate-200 p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-xs text-slate-900">{m.name}</span>
                      {m.isCriticalPath && (
                        <span className="rounded bg-rose-100 text-rose-800 text-[9px] font-bold px-1.5 py-0.2 font-mono">
                          Critical
                        </span>
                      )}
                    </div>
                    <span className="text-[11px] text-slate-500">{m.description}</span>
                  </div>

                  <div className="flex items-center gap-3 shrink-0 text-xs font-mono">
                    <span className="text-slate-600">Planned: {m.plannedDate}</span>
                    <span
                      className={`rounded px-2 py-0.5 font-bold ${
                        m.status === 'Completed'
                          ? 'bg-emerald-100 text-emerald-800'
                          : m.status === 'In Progress'
                          ? 'bg-sky-100 text-sky-800'
                          : 'bg-slate-200 text-slate-700'
                      }`}
                    >
                      {m.status}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* MILESTONE STATUS UPDATE MODAL */}
      {isEditModalOpen && selectedMilestone && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h3 className="text-sm font-bold text-slate-900">
                Update Milestone Status
              </h3>
              <button
                onClick={() => setIsEditModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 font-bold"
              >
                ✕
              </button>
            </div>

            <div className="space-y-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-teal-700 block font-mono">
                {selectedMilestone.category}
              </span>
              <h4 className="font-bold text-slate-900 text-sm">{selectedMilestone.name}</h4>
              <p className="text-xs text-slate-500">{selectedMilestone.description}</p>
            </div>

            <div className="space-y-3 pt-2 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Status</label>
                <select
                  value={editStatus}
                  onChange={(e) => setEditStatus(e.target.value as ProductionMilestone['status'])}
                  className="w-full rounded-lg border border-slate-300 p-2 font-medium focus:border-teal-600 focus:outline-none"
                >
                  <option value="Completed">Completed</option>
                  <option value="In Progress">In Progress</option>
                  <option value="Delayed">Delayed</option>
                  <option value="Critical">Critical Issue</option>
                  <option value="Pending">Pending</option>
                </select>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Actual Completion Date</label>
                <input
                  type="date"
                  value={editActualDate}
                  onChange={(e) => setEditActualDate(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 p-2 font-mono focus:border-teal-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Merchandiser Floor Remarks</label>
                <textarea
                  rows={3}
                  value={editRemarks}
                  onChange={(e) => setEditRemarks(e.target.value)}
                  placeholder="e.g. Green seal sample approved by buyer technical team with zero defect."
                  className="w-full rounded-lg border border-slate-300 p-2 focus:border-teal-600 focus:outline-none"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
              <button
                onClick={() => setIsEditModalOpen(false)}
                className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                onClick={handleSaveMilestoneEdit}
                className="rounded-lg bg-teal-600 px-4 py-2 text-xs font-bold text-white hover:bg-teal-700 transition-colors shadow-xs"
              >
                Save Milestone Update
              </button>
            </div>
          </div>
        </div>
      )}

      {/* NEW PLAN MODAL */}
      {isNewPlanModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h3 className="text-sm font-bold text-slate-900">
                Generate Production Plan from Purchase Order
              </h3>
              <button
                onClick={() => setIsNewPlanModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 font-bold"
              >
                ✕
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Select Purchase Order</label>
                <select
                  value={selectedOrderIdForNewPlan}
                  onChange={(e) => setSelectedOrderIdForNewPlan(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 p-2 font-medium focus:border-teal-600 focus:outline-none"
                >
                  {availableOrders.map((o) => (
                    <option key={o.id} value={o.id}>
                      {o.orderNumber} · {o.buyerName} · {o.styleNumber} ({o.totalOrderQuantity} pcs)
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Production Lead Time Template</label>
                <select
                  value={selectedTemplateForNewPlan}
                  onChange={(e) =>
                    setSelectedTemplateForNewPlan(
                      e.target.value as ProductionPlan['templateType']
                    )
                  }
                  className="w-full rounded-lg border border-slate-300 p-2 font-medium focus:border-teal-600 focus:outline-none"
                >
                  <option value="Local Fabric (70 Days)">Local Fabric (70 Days from Order Receiving)</option>
                  <option value="Import Fabric (90 Days)">Import Fabric (90 Days from Order Receiving)</option>
                  <option value="Standard Knitwear (90 Days)">Standard Knitwear (90 Days)</option>
                  <option value="Woven Outerwear (120 Days)">Woven Outerwear / Jackets (120 Days)</option>
                  <option value="Fully Fashioned Sweater (105 Days)">Fully Fashioned Sweater (105 Days)</option>
                  <option value="Fast-Track Repeat (60 Days)">Fast-Track Repeat Order (60 Days)</option>
                </select>
              </div>

              <div className="rounded-lg bg-teal-50 border border-teal-200 p-3 text-teal-900 text-[11px] leading-relaxed">
                Generates all 21 critical milestones from order placement, sample seal, yarn spinning, 4-point fabric inspection, cutting, pilot run, bulk assembly, to buyer AQL inspection and ex-factory drayage.
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
              <button
                onClick={() => setIsNewPlanModalOpen(false)}
                className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                onClick={handleCreateNewPlan}
                className="rounded-lg bg-teal-600 px-4 py-2 text-xs font-bold text-white hover:bg-teal-700 transition-colors shadow-xs"
              >
                Create Production Plan
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Process Navigation Footer */}
      {onNavigate && (
        <div className="flex items-center justify-between border-t border-slate-200 pt-4 bg-slate-50/80 p-3 rounded-xl border">
          <button
            onClick={() => onNavigate('orders')}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 hover:text-slate-900 bg-white px-3 py-1.5 rounded-lg border border-slate-200 shadow-2xs hover:bg-slate-50 transition-colors"
          >
            <ArrowRight className="h-3.5 w-3.5 rotate-180" />
            <span>Previous: Step 9. Order Entry</span>
          </button>

          <button
            onClick={() => onNavigate('fabric-consumption')}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-white bg-[#0f284e] hover:bg-slate-800 px-4 py-1.5 rounded-lg shadow-sm transition-colors"
          >
            <span>Next: Step 11. Production Consumption</span>
            <ArrowRight className="h-3.5 w-3.5 text-teal-400" />
          </button>
        </div>
      )}
    </div>
  );
};
