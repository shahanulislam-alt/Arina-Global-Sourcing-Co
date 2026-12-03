import React from 'react';
import {
  Users,
  Shirt,
  ShoppingBag,
  Grid,
  Calculator,
  DollarSign,
  TrendingUp,
  ArrowUpRight,
  Factory,
  CheckCircle2,
  Clock,
  Sparkles,
  FileSpreadsheet,
  ChevronRight,
  CheckCheck,
  AlertCircle,
  Package,
  Globe2,
  Presentation,
  Scissors,
} from 'lucide-react';


import { DemoBadge } from '../common/DemoBadge';
import { NavigationModule } from '../../types';
import { storageService } from '../../services/storageService';

interface OverviewDashboardProps {
  onNavigate: (module: NavigationModule) => void;
}

export const OverviewDashboard: React.FC<OverviewDashboardProps> = ({ onNavigate }) => {
  const buyers = storageService.getBuyers();
  const styles = storageService.getStyles();
  const orders = storageService.getOrders();
  const costings = storageService.getCostings();

  // Dynamic calculations from actual records
  const totalBuyers = buyers.length;
  const activeStyles = styles.length;
  const totalOrders = orders.length;

  const totalOrderQuantity = orders.reduce(
    (acc, curr) => acc + (curr.totalOrderQuantity ?? curr.orderQty ?? 0),
    0
  );

  const confirmedOrdersCount = orders.filter((o) =>
    ['Confirmed', 'Fabric Sourcing', 'Production', 'Quality Inspection', 'Shipment', 'Completed', 'PP Approved', 'Cutting', 'Sewing'].includes(
      o.status
    )
  ).length;

  const pendingOrdersCount = orders.filter((o) =>
    ['Inquiry', 'Quotation', 'Proto Sample', 'Costing Pending'].includes(o.status)
  ).length;

  const totalPipelineUSD = orders.reduce(
    (acc, curr) => acc + (curr.totalOrderValue ?? curr.totalAmountUSD ?? 0),
    0
  );

  // Required Dynamic Summary Cards (Dashboard Integration)
  const primaryKpis = [
    {
      title: 'Total Buyers',
      value: totalBuyers.toString(),
      subtext: `${buyers.filter((b) => b.status === 'Active').length} Active Accounts`,
      icon: Users,
      badge: 'Directory',
      color: 'text-blue-700 bg-blue-50',
      action: () => onNavigate('buyers'),
    },
    {
      title: 'Active Styles',
      value: activeStyles.toString(),
      subtext: `${styles.filter((s) => s.sampleStatus === 'Production').length} in Production Stage`,
      icon: Shirt,
      badge: 'Catalog',
      color: 'text-teal-700 bg-teal-50',
      action: () => onNavigate('styles'),
    },
    {
      title: 'Total Orders',
      value: totalOrders.toString(),
      subtext: `$${(totalPipelineUSD / 1000).toLocaleString(undefined, { maximumFractionDigits: 0 })}k Pipeline Value`,
      icon: ShoppingBag,
      badge: 'Orders',
      color: 'text-indigo-700 bg-indigo-50',
      action: () => onNavigate('orders'),
    },
    {
      title: 'Total Order Quantity',
      value: `${(totalOrderQuantity / 1000).toFixed(0)}k pcs`,
      subtext: `${totalOrderQuantity.toLocaleString()} Total Units`,
      icon: Package,
      badge: 'Volume',
      color: 'text-emerald-700 bg-emerald-50',
      action: () => onNavigate('orders'),
    },
    {
      title: 'Confirmed Orders',
      value: confirmedOrdersCount.toString(),
      subtext: 'In production / sourcing',
      icon: CheckCheck,
      badge: 'Active POs',
      color: 'text-emerald-700 bg-emerald-50',
      action: () => onNavigate('orders'),
    },
    {
      title: 'Pending Orders',
      value: pendingOrdersCount.toString(),
      subtext: 'Inquiries & Quotations',
      icon: Clock,
      badge: 'Pipeline',
      color: 'text-amber-700 bg-amber-50',
      action: () => onNavigate('orders'),
    },
  ];

  return (
    <div className="space-y-6">
      {/* Platform Welcome Banner */}
      <div className="relative overflow-hidden rounded-xl border border-slate-200 bg-gradient-to-r from-[#0f1c3f] via-[#1b2a4a] to-[#0a1128] text-white shadow-sm">
        {/* Subtle geometric CAD watermark grid */}
        <div className="absolute right-0 top-0 bottom-0 w-1/3 opacity-15 pointer-events-none hidden md:flex items-center justify-center p-6">
          <svg className="w-full h-full text-teal-400" viewBox="0 0 200 120" fill="none" stroke="currentColor" strokeWidth="1">
            <path d="M 20,20 L 180,20 L 180,100 L 20,100 Z" strokeDasharray="3,3" />
            <path d="M 40,20 C 40,50 60,60 100,60 C 140,60 160,50 160,20" />
            <path d="M 20,20 L 60,100 M 180,20 L 140,100" />
            <circle cx="100" cy="60" r="4" fill="currentColor" />
            <text x="100" y="85" textAnchor="middle" fill="currentColor" fontSize="8" fontFamily="monospace">ARINA CAD CORE</text>
          </svg>
        </div>
        <div className="relative z-10 p-6 sm:p-7">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="max-w-xl space-y-1.5">
              <div className="flex items-center gap-2">
                <DemoBadge label="ENTERPRISE WORKSPACE" className="bg-white/10 text-teal-300 border-teal-400/30" />
                <span className="text-xs text-slate-300 font-medium">Arina Global Sourcing Co. · Merchandising Hub</span>
              </div>
              <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-white">
                Apparel Merchandising AI Work Process Hub
              </h2>
              <p className="text-xs sm:text-sm text-slate-300">
                End-to-end management of fashion buyers, tech pack style libraries, size/colour matrix orders, and automated quantity validation.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                onClick={() => onNavigate('ai-studio')}
                className="inline-flex items-center gap-1.5 rounded-lg bg-teal-500 px-3.5 py-2 text-xs font-semibold text-white hover:bg-teal-600 transition-colors shadow-sm"
              >
                <Sparkles className="h-4 w-4" />
                <span>AI Fashion Studio</span>
              </button>
              <button
                onClick={() => onNavigate('market-intelligence')}
                className="inline-flex items-center gap-1.5 rounded-lg bg-white/10 border border-white/20 px-3.5 py-2 text-xs font-semibold text-white hover:bg-white/20 transition-colors"
              >
                <Globe2 className="h-4 w-4 text-teal-400" />
                <span>Market Intelligence</span>
              </button>
              <button
                onClick={() => onNavigate('buyer-presentation')}
                className="inline-flex items-center gap-1.5 rounded-lg bg-white/10 border border-white/20 px-3.5 py-2 text-xs font-semibold text-white hover:bg-white/20 transition-colors"
              >
                <Presentation className="h-4 w-4 text-teal-400" />
                <span>Buyer Pitch Deck</span>
              </button>
              <button
                onClick={() => onNavigate('orders')}
                className="inline-flex items-center gap-1.5 rounded-lg bg-white/10 border border-white/20 px-3.5 py-2 text-xs font-semibold text-white hover:bg-white/20 transition-colors"
              >
                <ShoppingBag className="h-4 w-4" />
                <span>Orders</span>
              </button>
            </div>
          </div>


          {/* Demonstration Notice */}
          <div className="mt-5 border-t border-white/10 pt-3 text-[11px] text-slate-300 flex items-center gap-2">
            <span className="font-semibold text-teal-300">Data Environment Note:</span>
            <span>
              Sample demo records are clearly separated from user-created entries. Real customer data is preserved in browser storage.
            </span>
          </div>
        </div>
      </div>

      {/* 6 Required Dynamic KPI Summary Cards */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-sm font-semibold text-slate-900">Merchandising Operations Summary</h3>
          <span className="text-xs text-slate-500">Live records dynamically loaded from storage</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {primaryKpis.map((kpi) => {
            const Icon = kpi.icon;
            return (
              <div
                key={kpi.title}
                onClick={kpi.action}
                className="group relative cursor-pointer rounded-xl border border-slate-200 bg-white p-5 shadow-xs transition-all hover:border-teal-500/50 hover:shadow-md"
              >
                <div className="flex items-start justify-between">
                  <div className="space-y-1">
                    <span className="text-xs font-medium text-slate-500 uppercase tracking-wider">
                      {kpi.title}
                    </span>
                    <div className="text-2xl font-bold font-mono text-slate-900">
                      {kpi.value}
                    </div>
                  </div>
                  <div className={`flex h-10 w-10 items-center justify-center rounded-lg ${kpi.color}`}>
                    <Icon className="h-5 w-5" />
                  </div>
                </div>

                <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-3 text-xs">
                  <span className="text-slate-600 truncate">{kpi.subtext}</span>
                  <span className="inline-flex items-center text-teal-700 font-semibold font-mono text-[11px] shrink-0">
                    {kpi.badge}
                    <ArrowUpRight className="h-3 w-3 ml-0.5" />
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>



      {/* Merchandising Workspaces - Horizontal Grid (As requested in user markup: HORIZONTAL WAY) */}
      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-base font-bold text-slate-900">Merchandising Workspaces & Production Modules</h3>
              <span className="rounded-full bg-teal-50 px-2.5 py-0.5 text-[10px] font-bold text-teal-800 border border-teal-200">
                8 Integrated Workspaces
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Direct access to all apparel merchandising, CAD marker consumption, buyer proposals, and factory critical paths
            </p>
          </div>
          <span className="text-xs font-mono text-slate-400 hidden sm:inline">HORIZONTAL LAYOUT · ENTERPRISE SUITE</span>
        </div>

        {/* 8 Horizontal Cards in Responsive Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {/* Card 1: Buyer Management */}
          <button
            onClick={() => onNavigate('buyers')}
            className="group flex flex-col justify-between p-4 rounded-xl border border-slate-200 bg-slate-50/40 hover:border-teal-500 hover:bg-white hover:shadow-md transition-all text-left"
          >
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-100 text-blue-800 group-hover:scale-105 transition-transform">
                  <Users className="h-4 w-4" />
                </div>
                <span className="text-[10px] font-bold font-mono px-2 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200">
                  Accounts
                </span>
              </div>
              <div>
                <div className="text-xs font-bold text-slate-900 group-hover:text-teal-700 transition-colors">
                  Buyer Management
                </div>
                <div className="text-[11px] text-slate-500 mt-0.5 line-clamp-2">
                  Manage buyer profiles, contacts & payment terms
                </div>
              </div>
            </div>
            <div className="pt-3 mt-3 border-t border-slate-100 flex items-center justify-between text-[11px] font-semibold text-slate-600 group-hover:text-teal-700">
              <span>Open Accounts</span>
              <ChevronRight className="h-3.5 w-3.5 group-hover:translate-x-0.5 transition-transform" />
            </div>
          </button>

          {/* Card 2: Style Catalog & Specs */}
          <button
            onClick={() => onNavigate('styles')}
            className="group flex flex-col justify-between p-4 rounded-xl border border-slate-200 bg-slate-50/40 hover:border-teal-500 hover:bg-white hover:shadow-md transition-all text-left"
          >
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-teal-100 text-teal-800 group-hover:scale-105 transition-transform">
                  <Shirt className="h-4 w-4" />
                </div>
                <span className="text-[10px] font-bold font-mono px-2 py-0.5 rounded bg-teal-50 text-teal-700 border border-teal-200">
                  Tech Packs
                </span>
              </div>
              <div>
                <div className="text-xs font-bold text-slate-900 group-hover:text-teal-700 transition-colors">
                  Style Catalog & Specs
                </div>
                <div className="text-[11px] text-slate-500 mt-0.5 line-clamp-2">
                  Fabric GSM, tech descriptions & attachments
                </div>
              </div>
            </div>
            <div className="pt-3 mt-3 border-t border-slate-100 flex items-center justify-between text-[11px] font-semibold text-slate-600 group-hover:text-teal-700">
              <span>View Styles</span>
              <ChevronRight className="h-3.5 w-3.5 group-hover:translate-x-0.5 transition-transform" />
            </div>
          </button>

          {/* Card 3: Order Management & Validation */}
          <button
            onClick={() => onNavigate('orders')}
            className="group flex flex-col justify-between p-4 rounded-xl border border-slate-200 bg-slate-50/40 hover:border-indigo-500 hover:bg-white hover:shadow-md transition-all text-left"
          >
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-100 text-indigo-800 group-hover:scale-105 transition-transform">
                  <ShoppingBag className="h-4 w-4" />
                </div>
                <span className="text-[10px] font-bold font-mono px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 border border-indigo-200">
                  Size Matrix
                </span>
              </div>
              <div>
                <div className="text-xs font-bold text-slate-900 group-hover:text-indigo-700 transition-colors">
                  Order Management & Validation
                </div>
                <div className="text-[11px] text-slate-500 mt-0.5 line-clamp-2">
                  Colour x size matrix with reconciliation checks
                </div>
              </div>
            </div>
            <div className="pt-3 mt-3 border-t border-slate-100 flex items-center justify-between text-[11px] font-semibold text-slate-600 group-hover:text-indigo-700">
              <span>Manage POs</span>
              <ChevronRight className="h-3.5 w-3.5 group-hover:translate-x-0.5 transition-transform" />
            </div>
          </button>

          {/* Card 4: Production Plan & T&A Critical Path */}
          <button
            onClick={() => onNavigate('production-plan')}
            className="group flex flex-col justify-between p-4 rounded-xl border border-teal-200 bg-teal-50/30 hover:border-teal-600 hover:bg-white hover:shadow-md transition-all text-left"
          >
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-teal-100 text-teal-800 group-hover:scale-105 transition-transform">
                  <Factory className="h-4 w-4" />
                </div>
                <span className="rounded bg-teal-600 text-white px-2 py-0.5 text-[10px] font-bold">
                  Live Floor
                </span>
              </div>
              <div>
                <div className="text-xs font-bold text-slate-900 group-hover:text-teal-700 transition-colors">
                  Production Plan & T&A Critical Path
                </div>
                <div className="text-[11px] text-slate-500 mt-0.5 line-clamp-2">
                  PO placement to ex-factory shipment milestones & daily logs
                </div>
              </div>
            </div>
            <div className="pt-3 mt-3 border-t border-teal-100 flex items-center justify-between text-[11px] font-semibold text-teal-800 group-hover:text-teal-900">
              <span>Floor T&A Tracking</span>
              <ChevronRight className="h-3.5 w-3.5 group-hover:translate-x-0.5 transition-transform" />
            </div>
          </button>

          {/* Card 5: Measurement & Internal CAD Marker */}
          <button
            onClick={() => onNavigate('measurements')}
            className="group flex flex-col justify-between p-4 rounded-xl border border-purple-200 bg-purple-50/20 hover:border-purple-500 hover:bg-white hover:shadow-md transition-all text-left"
          >
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-purple-100 text-purple-800 group-hover:scale-105 transition-transform">
                  <Scissors className="h-4 w-4" />
                </div>
                <span className="text-[10px] font-bold font-mono px-2 py-0.5 rounded bg-purple-50 text-purple-700 border border-purple-200">
                  All-Part Spec
                </span>
              </div>
              <div>
                <div className="text-xs font-bold text-slate-900 group-hover:text-purple-700 transition-colors">
                  Measurement & Internal CAD Marker
                </div>
                <div className="text-[11px] text-slate-500 mt-0.5 line-clamp-2">
                  Excel/PDF/Image chart to all-part consumption & CAD marker
                </div>
              </div>
            </div>
            <div className="pt-3 mt-3 border-t border-purple-100 flex items-center justify-between text-[11px] font-semibold text-purple-800 group-hover:text-purple-900">
              <span>Calculate Part Consumption</span>
              <ChevronRight className="h-3.5 w-3.5 group-hover:translate-x-0.5 transition-transform" />
            </div>
          </button>

          {/* Card 6: Buyer Proposal & Presentation Generator */}
          <button
            onClick={() => onNavigate('buyer-presentation')}
            className="group flex flex-col justify-between p-4 rounded-xl border border-teal-200 bg-teal-50/30 hover:border-teal-600 hover:bg-white hover:shadow-md transition-all text-left"
          >
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-teal-100 text-teal-800 group-hover:scale-105 transition-transform">
                  <Presentation className="h-4 w-4" />
                </div>
                <span className="rounded bg-teal-600 text-white px-2 py-0.5 text-[10px] font-bold">
                  IP-Safe AI
                </span>
              </div>
              <div>
                <div className="text-xs font-bold text-slate-900 group-hover:text-teal-700 transition-colors">
                  Buyer Proposal Generator
                </div>
                <div className="text-[11px] text-slate-500 mt-0.5 line-clamp-2">
                  Configurable slide decks, Pantone TCX palettes & commercial styles
                </div>
              </div>
            </div>
            <div className="pt-3 mt-3 border-t border-teal-100 flex items-center justify-between text-[11px] font-semibold text-teal-800 group-hover:text-teal-900">
              <span>Open Presentation Tool</span>
              <ChevronRight className="h-3.5 w-3.5 group-hover:translate-x-0.5 transition-transform" />
            </div>
          </button>

          {/* Card 7: Presentation Library (PDF & PPT) */}
          <button
            onClick={() => onNavigate('presentation-library')}
            className="group flex flex-col justify-between p-4 rounded-xl border border-slate-200 bg-slate-50/40 hover:border-teal-500 hover:bg-white hover:shadow-md transition-all text-left"
          >
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-amber-100 text-amber-800 group-hover:scale-105 transition-transform">
                  <Package className="h-4 w-4" />
                </div>
                <span className="text-[10px] font-bold font-mono px-2 py-0.5 rounded bg-amber-50 text-amber-700 border border-amber-200">
                  PDF & PPT
                </span>
              </div>
              <div>
                <div className="text-xs font-bold text-slate-900 group-hover:text-teal-700 transition-colors">
                  Presentation Library
                </div>
                <div className="text-[11px] text-slate-500 mt-0.5 line-clamp-2">
                  Upload, archive & 1-click download PDF & PPT presentation decks
                </div>
              </div>
            </div>
            <div className="pt-3 mt-3 border-t border-slate-100 flex items-center justify-between text-[11px] font-semibold text-slate-600 group-hover:text-teal-700">
              <span>Browse Library</span>
              <ChevronRight className="h-3.5 w-3.5 group-hover:translate-x-0.5 transition-transform" />
            </div>
          </button>

          {/* Card 8: Quotation Generator & Costing */}
          <button
            onClick={() => onNavigate('quotation-generator')}
            className="group flex flex-col justify-between p-4 rounded-xl border border-slate-200 bg-slate-50/40 hover:border-emerald-500 hover:bg-white hover:shadow-md transition-all text-left"
          >
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-100 text-emerald-800 group-hover:scale-105 transition-transform">
                  <FileSpreadsheet className="h-4 w-4" />
                </div>
                <span className="text-[10px] font-bold font-mono px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200">
                  FOB Quotation
                </span>
              </div>
              <div>
                <div className="text-xs font-bold text-slate-900 group-hover:text-emerald-700 transition-colors">
                  Quotation Generator
                </div>
                <div className="text-[11px] text-slate-500 mt-0.5 line-clamp-2">
                  Printable buyer quotation sheets & fabric cost breakdown
                </div>
              </div>
            </div>
            <div className="pt-3 mt-3 border-t border-slate-100 flex items-center justify-between text-[11px] font-semibold text-slate-600 group-hover:text-emerald-700">
              <span>Generate Quotations</span>
              <ChevronRight className="h-3.5 w-3.5 group-hover:translate-x-0.5 transition-transform" />
            </div>
          </button>
        </div>
      </div>

      {/* 2-Column Section: Active Orders Table (2/3 width) & Platform Status (1/3 width) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Active Production Orders (2 Columns) */}
        <div className="lg:col-span-2 rounded-xl border border-slate-200 bg-white shadow-xs overflow-hidden">
          <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">Active Purchase Orders</h3>
              <p className="text-xs text-slate-500">Recent customer purchase orders from actual records</p>
            </div>
            <button
              onClick={() => onNavigate('orders')}
              className="text-xs font-semibold text-teal-700 hover:text-teal-800 flex items-center gap-1"
            >
              <span>View All Orders</span>
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50/80 text-slate-600 border-b border-slate-200">
                <tr>
                  <th className="px-5 py-3 font-semibold">PO # & Buyer</th>
                  <th className="px-4 py-3 font-semibold">Style Reference</th>
                  <th className="px-4 py-3 font-semibold text-right">Order Qty</th>
                  <th className="px-4 py-3 font-semibold text-right">Unit FOB</th>
                  <th className="px-4 py-3 font-semibold">Shipment Date</th>
                  <th className="px-5 py-3 font-semibold">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {orders.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-5 py-8 text-center text-slate-500">
                      No active purchase orders recorded yet. Navigate to Orders to create your first order.
                    </td>
                  </tr>
                ) : (
                  orders.slice(0, 5).map((po) => {
                    const qty = po.totalOrderQuantity ?? po.orderQty ?? 0;
                    const price = po.unitFOBPrice ?? po.fobPriceUSD ?? 0;

                    return (
                      <tr
                        key={po.id}
                        onClick={() => onNavigate('orders')}
                        className="hover:bg-slate-50/70 transition-colors cursor-pointer"
                      >
                        <td className="px-5 py-3.5">
                          <div className="font-mono font-medium text-slate-900">
                            {po.orderNumber || po.poNumber}
                          </div>
                          <div className="text-[11px] text-slate-500">{po.buyerName}</div>
                        </td>
                        <td className="px-4 py-3.5">
                          <div className="font-semibold text-slate-800">{po.styleNumber}</div>
                          <div className="text-[11px] text-slate-500">
                            {po.currency || 'USD'}
                          </div>
                        </td>
                        <td className="px-4 py-3.5 text-right font-mono font-medium text-slate-800">
                          {qty.toLocaleString()} pcs
                        </td>
                        <td className="px-4 py-3.5 text-right font-mono font-semibold text-teal-700">
                          ${price.toFixed(2)}
                        </td>
                        <td className="px-4 py-3.5 font-mono text-slate-600">
                          {po.shipmentDate || '—'}
                        </td>
                        <td className="px-5 py-3.5">
                          <span className="inline-flex items-center rounded-md bg-teal-50 px-2 py-0.5 text-[11px] font-medium text-teal-800 border border-teal-200/60">
                            {po.status}
                          </span>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Platform Status & Factory Details (1 Column) */}
        <div className="space-y-4">
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs space-y-3">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
              <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500">Platform Status</h4>
              <span className="text-[11px] font-mono text-emerald-700 font-semibold bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                STORAGE READY
              </span>
            </div>
            <div className="space-y-2 text-xs">
              <div className="flex justify-between items-center py-1 border-b border-slate-100">
                <span className="text-slate-600">Storage Backend</span>
                <span className="font-mono font-medium text-slate-800">Persistent IndexedDB / Local</span>
              </div>
              <div className="flex justify-between items-center py-1 border-b border-slate-100">
                <span className="text-slate-600">Presentation Library</span>
                <span className="font-mono font-medium text-teal-700">PDF & PPT Enabled</span>
              </div>
              <div className="flex justify-between items-center py-1 border-b border-slate-100">
                <span className="text-slate-600">Internal CAD Engine</span>
                <span className="font-mono font-medium text-purple-700">All-Part Nesting v4.8</span>
              </div>
              <div className="flex justify-between items-center py-1">
                <span className="text-slate-600">Data Model Validation</span>
                <span className="font-mono text-emerald-700 font-semibold">Strict Matrix Reconciliation</span>
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs space-y-3">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
              <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500">Sourcing Compliance</h4>
              <span className="text-[10px] font-bold text-blue-700 bg-blue-50 px-2 py-0.5 rounded border border-blue-200">
                BGMEA #4821
              </span>
            </div>
            <p className="text-xs text-slate-500">
              Arina Global Sourcing Co. manufacturing units in Ashulia & Gazipur operate under OEKO-TEX Standard 100, GOTS Organic, and WRAP Platinum certifications.
            </p>
            <div className="flex items-center gap-1.5 pt-1 text-[11px] text-teal-700 font-semibold">
              <CheckCircle2 className="h-3.5 w-3.5 text-teal-600" />
              <span>EU GSP+ / UK DCTS 0% Duty Tariff Ready</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
