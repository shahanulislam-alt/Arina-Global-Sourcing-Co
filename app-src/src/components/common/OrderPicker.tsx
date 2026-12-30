import React from 'react';
import type { PurchaseOrder } from '../../types';
import { storageService } from '../../services/storageService';

/** Lets a document start from a real purchase order in Order Entry. */
export const OrderPicker: React.FC<{ label: string; disabled?: boolean; onPick: (order: PurchaseOrder) => void }> = ({ label, disabled, onPick }) => {
  const orders = storageService.getOrders().filter((o) => !o.isDemo);
  return (
    <label className="block rounded-lg border border-teal-200 bg-teal-50/60 p-3 text-xs font-semibold text-slate-800">
      {label}
      <select
        value=""
        disabled={disabled || !orders.length}
        onChange={(e) => {
          const order = orders.find((o) => o.id === e.target.value);
          if (order) onPick(order);
        }}
        className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-bold text-slate-900 disabled:bg-slate-100"
      >
        <option value="">{orders.length ? 'Select a purchase order' : 'No orders yet. Add one in Order entry.'}</option>
        {orders.map((o) => (
          <option key={o.id} value={o.id}>{o.orderNumber || o.poNumber} · {o.styleNumber} · {o.buyerName} · {o.totalOrderQuantity.toLocaleString()} pcs</option>
        ))}
      </select>
    </label>
  );
};
