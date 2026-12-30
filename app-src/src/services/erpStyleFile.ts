import type { BulkFabricBookingItem, BuyerQuotation, FobCostingSheet, GarmentStyle, NavigationModule, ProductionPlan, PurchaseOrder, QualityInspectionItem, ShippingDocumentItem } from '../types';
import type { StyleConsumptionRecord } from './styleConsumptionRegistry';
import type { CadStyleEntry } from './cadStyleIndex';

export interface ErpData {
  styles: GarmentStyle[];
  cad: Record<string, CadStyleEntry>;
  consumption: StyleConsumptionRecord[];
  costings: FobCostingSheet[];
  quotations: BuyerQuotation[];
  orders: PurchaseOrder[];
  bookings: BulkFabricBookingItem[];
  plans: ProductionPlan[];
  inspections: QualityInspectionItem[];
  shipments: ShippingDocumentItem[];
  currentRevision: number;
}

export type StageStatus = 'done' | 'attention' | 'todo';
export interface ErpStage { key: string; label: string; status: StageStatus; detail: string; action: string; module: NavigationModule; quoteId?: string }
export interface StyleFile {
  styleNumber: string;
  description: string;
  buyerName: string;
  imageUrl?: string;
  orderQty: number;
  orderValueUSD: number;
  shipmentDate?: string;
  daysToShipment?: number;
  shipped: boolean;
  stages: ErpStage[];
  next: ErpStage | null;
  alerts: string[];
  orders: PurchaseOrder[];
}

export const styleKey = (value: string) => String(value || '').trim().toUpperCase();
const daysBetween = (from: string, to: string) => Math.round((Date.parse(to + 'T00:00:00Z') - Date.parse(from + 'T00:00:00Z')) / 86_400_000);

export function listStyleNumbers(d: ErpData): string[] {
  const seen = new Map<string, string>();
  const add = (n: string) => { const k = styleKey(n); if (k && !seen.has(k)) seen.set(k, n.trim()); };
  d.styles.filter((s) => !s.isDemo).forEach((s) => add(s.styleNumber));
  d.orders.filter((o) => !o.isDemo).forEach((o) => add(o.styleNumber));
  Object.values(d.cad).filter((c) => c.savedAt).forEach((c) => add(c.styleNumber));
  d.consumption.forEach((c) => add(c.styleNumber));
  d.costings.forEach((c) => add(c.styleNumber));
  return [...seen.values()];
}

/** Follows one style through every module and works out what is missing or late. `today` is YYYY-MM-DD. */
export function buildStyleFile(styleNumber: string, d: ErpData, today: string): StyleFile {
  const key = styleKey(styleNumber);
  const same = (n: string) => styleKey(n) === key;
  const style = d.styles.find((s) => same(s.styleNumber));
  const cad = d.cad[key]?.savedAt ? d.cad[key] : undefined;
  const usage = d.consumption.find((c) => same(c.styleNumber));
  const costing = d.costings.find((c) => same(c.styleNumber) && c.calculatedFOBPerPc > 0);
  const quote = d.quotations.find((q) => q.styles.some((s) => same(s.styleNumber)));
  const orders = d.orders.filter((o) => same(o.styleNumber) && !o.isDemo);
  const pos = new Set(orders.map((o) => o.orderNumber));
  const forOrders = <T extends { poNumber: string }>(rows: T[]) => rows.filter((r) => pos.has(r.poNumber));
  const bookings = forOrders(d.bookings), plans = forOrders(d.plans), inspections = forOrders(d.inspections), shipments = forOrders(d.shipments);
  const missing = (rows: Array<{ poNumber: string }>) => orders.filter((o) => !rows.some((r) => r.poNumber === o.orderNumber)).map((o) => o.orderNumber);
  const imageUrl = style?.referenceImages?.find((i) => i.isPrimary)?.url ?? style?.imageUrl ?? style?.referenceImages?.[0]?.url;
  const alerts: string[] = [];
  const stage = (keyName: string, label: string, module: NavigationModule, status: StageStatus, detail: string, action: string, quoteId?: string): ErpStage => ({ key: keyName, label, module, status, detail, action, quoteId });

  const cadOld = cad ? (cad.revision ?? 1) < d.currentRevision : usage ? usage.department !== 'sweater' && (usage.engineRevision ?? 1) < d.currentRevision : false;
  const noOrder = (label: string, k: string, module: NavigationModule, action: string) => stage(k, label, module, 'todo', 'Waiting for a purchase order', action);
  const milestones = plans.flatMap((p) => p.milestones);
  const late = milestones.filter((m) => m.status !== 'Completed' && m.plannedDate < today);
  const failed = inspections.filter((i) => i.result !== 'PASSED');
  const sent = ['On Board', 'Documents Released', 'Dispatched'];
  const shipped = orders.length > 0 && orders.every((o) => o.status === 'Shipped' || shipments.some((s) => s.poNumber === o.orderNumber && sent.includes(s.status)));

  const stages: ErpStage[] = [
    stage('library', 'Style Library', 'styles', style ? imageUrl ? 'done' : 'attention' : 'todo', style ? imageUrl ? 'Style and picture saved' : 'No product picture' : 'Style not in the library', !style ? 'Add style' : imageUrl ? 'Open style' : 'Add picture'),
    stage('cad', 'CAD and consumption', 'universal-cad', !cad && !usage ? 'todo' : cadOld ? 'attention' : 'done',
      !cad && !usage ? 'Not calculated' : cadOld ? 'Old calculation' : cad?.isEstimate ? 'Estimated marker' : 'Calculated', cadOld ? 'Recalculate' : 'Open CAD'),
    stage('costing', 'FOB costing', 'fob-costing', !costing ? 'todo' : (costing.totalMakingCostPerPc ?? 0) > 0 && (costing.costOfMakingCMPerPc > 0) ? 'done' : 'attention',
      !costing ? 'No saved cost sheet' : costing.costOfMakingCMPerPc > 0 ? `FOB $${costing.calculatedFOBPerPc.toFixed(2)}` : 'CM cost is zero', 'Open costing'),
    stage('quotation', 'Customer quotation', quote ? 'quotation-generator' : 'fob-costing', !quote ? 'todo' : quote.status === 'Declined' ? 'attention' : 'done', quote ? `${quote.quotationNumber}: ${quote.status}` : 'Not prepared', quote ? 'Open quotation' : 'Prepare quotation', quote?.id),
    stage('order', 'Purchase order', 'orders', orders.length ? 'done' : 'todo', orders.length ? orders.map((o) => o.orderNumber).join(', ') : 'No order entered', orders.length ? 'Open orders' : 'Enter order'),
    !orders.length ? noOrder('Fabric booking', 'fabric', 'bulk-fabric-requirement', 'Book fabric')
      : missing(bookings).length ? stage('fabric', 'Fabric booking', 'bulk-fabric-requirement', 'todo', `Not booked: ${missing(bookings).join(', ')}`, 'Book fabric')
        : stage('fabric', 'Fabric booking', 'bulk-fabric-requirement', bookings.some((b) => b.bookingStatus === 'Draft') ? 'attention' : 'done', [...new Set(bookings.map((b) => b.bookingStatus))].join(', '), 'Open bookings'),
    !orders.length ? noOrder('Production plan (T&A)', 'plan', 'production-plan', 'Create plan')
      : missing(plans).length ? stage('plan', 'Production plan (T&A)', 'production-plan', 'todo', `No plan: ${missing(plans).join(', ')}`, 'Create plan')
        : stage('plan', 'Production plan (T&A)', 'production-plan', late.length ? 'attention' : milestones.every((m) => m.status === 'Completed') ? 'done' : 'attention',
          late.length ? `${late.length} late task${late.length > 1 ? 's' : ''}` : `${milestones.filter((m) => m.status === 'Completed').length} of ${milestones.length} tasks done`, 'Update plan'),
    !orders.length ? noOrder('Quality inspection', 'inspection', 'inspection-report', 'Add inspection')
      : missing(inspections).length ? stage('inspection', 'Quality inspection', 'inspection-report', 'todo', 'No inspection recorded', 'Add inspection')
        : stage('inspection', 'Quality inspection', 'inspection-report', failed.length ? 'attention' : 'done', failed.length ? failed.map((i) => i.result).join(', ') : 'Passed', 'Open inspections'),
    !orders.length ? noOrder('Shipping documents', 'shipping', 'shipping-documents', 'Prepare documents')
      : missing(shipments).length ? stage('shipping', 'Shipping documents', 'shipping-documents', 'todo', 'Not prepared', 'Prepare documents')
        : stage('shipping', 'Shipping documents', 'shipping-documents', shipped ? 'done' : 'attention', [...new Set(shipments.map((s) => s.status))].join(', '), 'Open documents'),
  ];

  const open = orders.filter((o) => o.status !== 'Shipped');
  const shipmentDate = (open.length ? open : orders).map((o) => o.shipmentDate).filter(Boolean).sort()[0];
  const daysToShipment = shipmentDate ? daysBetween(today, shipmentDate) : undefined;
  if (daysToShipment !== undefined && !shipped) {
    if (daysToShipment < 0) alerts.push(`Shipment is ${-daysToShipment} day${daysToShipment === -1 ? '' : 's'} late.`);
    else if (daysToShipment <= 14) alerts.push(`Shipment is due in ${daysToShipment} day${daysToShipment === 1 ? '' : 's'}.`);
  }
  if (late.length) alerts.push(`Late: ${late.slice(0, 2).map((m) => m.name).join('; ')}${late.length > 2 ? ` and ${late.length - 2} more` : ''}.`);
  if (costing) {
    const cost = costing.fabricCostPerPc + (costing.totalMakingCostPerPc ?? 0);
    for (const o of orders.filter((x) => x.currency === 'USD' && x.unitFOBPrice > 0 && x.unitFOBPrice < cost)) alerts.push(`${o.orderNumber}: order price $${o.unitFOBPrice.toFixed(2)} is below our cost $${cost.toFixed(2)}.`);
  }
  for (const o of orders) {
    const short = bookings.filter((b) => b.poNumber === o.orderNumber && b.orderQuantityPcs < o.totalOrderQuantity);
    if (short.length) alerts.push(`${o.orderNumber}: fabric was booked for ${short[0].orderQuantityPcs.toLocaleString('en-US')} pcs, but the order is ${o.totalOrderQuantity.toLocaleString('en-US')} pcs.`);
  }
  return {
    styleNumber,
    description: style?.styleName || style?.styleDescription || usage?.styleName || quote?.styles.find((s) => same(s.styleNumber))?.description || '',
    buyerName: orders[0]?.buyerName || style?.buyerName || costing?.buyerName || usage?.buyerName || '',
    imageUrl,
    orderQty: orders.reduce((s, o) => s + o.totalOrderQuantity, 0),
    orderValueUSD: orders.filter((o) => o.currency === 'USD').reduce((s, o) => s + o.totalOrderValue, 0),
    shipmentDate, daysToShipment, shipped, stages, alerts, orders,
    next: stages.find((s) => s.status !== 'done') ?? null,
  };
}
