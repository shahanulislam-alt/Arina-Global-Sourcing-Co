import type { BulkFabricBookingItem, ProductionPlan, PurchaseOrder, QualityInspectionItem, ShippingDocumentItem } from '../types';
import { storageService } from './storageService';
import { listCadStyles } from './cadStyleIndex';
import { CAD_ENGINE_REVISION } from './cad/styleCadSnapshot';
import { listStyleConsumptionRecords } from './styleConsumptionRegistry';
import { productionPlanService } from './productionPlanService';
import { loadRows } from './sampleRecords';
import { SAMPLE_BOOKINGS, SAMPLE_INSPECTIONS, SAMPLE_SHIPMENTS } from '../data/sampleOperations';
import { bookingsFromOrder } from './fabricBooking';
import { findStyleConsumption } from './costSheetDetails';
import type { ErpData } from './erpStyleFile';

const BOOKINGS_KEY = 'arina_bulk_fabric_bookings';

export function readErpData(): ErpData {
  return {
    styles: storageService.getStyles(),
    cad: listCadStyles(),
    consumption: listStyleConsumptionRecords(),
    costings: storageService.getCostings(),
    quotations: storageService.getQuotations(),
    orders: storageService.getOrders(),
    bookings: loadRows<BulkFabricBookingItem>(BOOKINGS_KEY, SAMPLE_BOOKINGS),
    plans: productionPlanService.getPlans(),
    inspections: loadRows<QualityInspectionItem>('arina_quality_inspections', SAMPLE_INSPECTIONS),
    shipments: loadRows<ShippingDocumentItem>('arina_shipping_documents', SAMPLE_SHIPMENTS),
    currentRevision: CAD_ENGINE_REVISION,
  };
}

/** Creates the missing draft fabric bookings and T&A plans for confirmed orders. Never overwrites existing ones. */
export async function startOrderFollowUp(orders: PurchaseOrder[], cloudBacked: boolean): Promise<{ bookings: number; plans: number; problems: string[] }> {
  const out = { bookings: 0, plans: 0, problems: [] as string[] };
  for (const order of orders.filter((o) => o.status !== 'Shipped')) {
    const found = await findStyleConsumption(order.styleNumber, cloudBacked);
    if (!found) out.problems.push(`${order.orderNumber}: calculate the fabric consumption first.`);
    else if (found.outdated) out.problems.push(`${order.orderNumber}: recalculate the old fabric consumption first.`);
    else {
      const rows = loadRows<BulkFabricBookingItem>(BOOKINGS_KEY, SAMPLE_BOOKINGS);
      const created = rows.some((b) => b.poNumber === order.orderNumber) ? [] : bookingsFromOrder(order, found.record, rows);
      if (created.length) localStorage.setItem(BOOKINGS_KEY, JSON.stringify([...created, ...rows]));
      out.bookings += created.length;
    }
    if (!productionPlanService.getPlans().some((p) => p.poNumber === order.orderNumber)) {
      const category = found?.record.productCategory ?? '';
      const type: ProductionPlan['templateType'] = found?.record.department === 'sweater' ? 'Fully Fashioned Sweater (105 Days)'
        : /outerwear|tailoring/i.test(category) ? 'Woven Outerwear (120 Days)'
          : found?.record.department === 'woven' ? 'Import Fabric (90 Days)' : 'Standard Knitwear (90 Days)';
      productionPlanService.createPlanFromOrder(order, type);
      out.plans += 1;
    }
  }
  return out;
}
