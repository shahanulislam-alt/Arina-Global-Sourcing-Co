import type { BulkFabricBookingItem, PurchaseOrder } from '../types';
import type { StyleConsumptionRecord } from './styleConsumptionRegistry';

export function bookingTotal(qty: number, net: number, wastePct: number, shrinkPct: number, endBitsPct: number): number {
  return Math.ceil(Number((qty * net * (1 + (wastePct + shrinkPct + endBitsPct) / 100)).toFixed(4)));
}

/** One draft booking per fabric, from the confirmed order quantity and the style's calculated consumption. */
export function bookingsFromOrder(
  order: Pick<PurchaseOrder, 'orderNumber' | 'styleNumber' | 'buyerName' | 'totalOrderQuantity'>,
  record: StyleConsumptionRecord,
  existing: BulkFabricBookingItem[]
): BulkFabricBookingItem[] {
  const byLength = record.cadUnit === 'yards';
  return record.fabricGroups.flatMap((g, i) => {
    const net = byLength ? g.netYardsPerPc : g.netKgPerPc;
    const gross = byLength ? g.grossYardsPerPc : g.grossKgPerPc;
    if (!(net > 0)) return [];
    const fabricDescription = `${g.role}: ${g.fabrication}${g.gsm ? ` · ${g.gsm} GSM` : ''}${record.isEstimate ? ' (estimated marker: confirm before booking)' : ''}`;
    if (existing.some((b) => b.poNumber === order.orderNumber && b.styleNumber === order.styleNumber && b.fabricDescription === fabricDescription)) return [];
    const wastage = Number(((gross / net - 1) * 100).toFixed(2));
    const total = bookingTotal(order.totalOrderQuantity, net, wastage, 0, 0);
    return [{
      id: `bk-${Date.now()}-${i}`,
      poNumber: order.orderNumber,
      buyerName: order.buyerName,
      styleNumber: order.styleNumber,
      orderQuantityPcs: order.totalOrderQuantity,
      netConsumptionKgOrMtr: net,
      unit: byLength ? 'YDS' as const : 'KG' as const,
      cuttingWastagePct: wastage,
      dyeingShrinkagePct: 0,
      endBitAllowancePct: 0,
      totalFabricRequired: total,
      allocatedInventory: 0,
      netBookingRequired: total,
      fabricDescription,
      nominatedMill: '',
      bookingStatus: 'Draft' as const,
    }];
  });
}
