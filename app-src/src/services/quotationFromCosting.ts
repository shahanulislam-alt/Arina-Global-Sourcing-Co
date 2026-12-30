import type { Buyer, BuyerQuotation } from '../types';
import type { CostSheetInput } from './fobCostSheet';

/** Older quotations printed the fabric consumption, which reveals our fabric cost to the customer. */
export const customerFabricText = (fabric: string) => fabric.replace(/(?:\s*·\s*)?[\d.]+ (?:kg|yards)\/pc gross$/i, '').trim();

export function buyerAmounts(fob: number, quantity: number) {
  // Use the same two decimals as the displayed USD per piece, then extend in cents.
  const fobUnitPrice = Number(fob.toFixed(2));
  const cents = Math.round(fobUnitPrice * 100);
  return { fobUnitPrice, totalUSD: cents * quantity / 100 };
}

const nameKey = (name: string) => name.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '');
const NO_TERMS = 'To be confirmed';

/** Buyer Management record for a buyer name. Two records with one name are ambiguous, so neither is used. */
export function findBuyer(buyers: Buyer[], name: string): { buyer?: Buyer; count: number } {
  const key = nameKey(name);
  const matches = key ? buyers.filter(b => !b.isDemo && !b.isArchived && nameKey(b.name) === key) : [];
  return { buyer: matches.length === 1 ? matches[0] : undefined, count: matches.length };
}

/**
 * Terms, contact and address belong to Buyer Management. A quotation not yet sent follows them;
 * one already sent keeps what the customer received, and `changed` says the record has moved on.
 */
export function withBuyerTerms(quote: BuyerQuotation, buyers: Buyer[]) {
  const { buyer, count } = findBuyer(buyers, quote.buyerName);
  if (!buyer) return { quote, current: quote, changed: false, count };
  const current: BuyerQuotation = { ...quote,
    paymentTerms: buyer.paymentTerms?.trim() || NO_TERMS,
    buyerContact: buyer.contactPerson?.trim() || quote.buyerContact,
    buyerAddress: buyer.officeAddress?.trim() || buyer.headquarters?.trim() || quote.buyerAddress };
  const changed = current.paymentTerms !== quote.paymentTerms || current.buyerContact !== quote.buyerContact || current.buyerAddress !== quote.buyerAddress;
  return { quote: quote.status === 'Pending' ? current : quote, current, changed, count };
}

export function quotationFromCosting(input: {
  styleNumber: string; buyerName: string; description: string; fabric: string;
  quantity: number; fob: number; consumption: number; unit: 'kg' | 'yards';
  buyers: Buyer[]; companyName: string; companyAddress: string; isEstimate?: boolean;
  costSheet?: CostSheetInput;
}, now = new Date()): BuyerQuotation {
  const { quantity, consumption } = input;
  const styleNumber = input.styleNumber.trim(), buyerName = input.buyerName.trim();
  const { fobUnitPrice, totalUSD } = buyerAmounts(input.fob, quantity);
  if (!styleNumber || !buyerName) throw new Error('Enter the buyer and style number before generating a quotation.');
  if (!Number.isSafeInteger(quantity) || quantity <= 0 || !Number.isFinite(totalUSD) ||
      fobUnitPrice <= 0 || !Number.isFinite(consumption) || consumption <= 0)
    throw new Error('Check the quantity, fabric consumption and FOB price. Each must be positive.');
  const { buyer } = findBuyer(input.buyers, buyerName);
  const ref = crypto.randomUUID();
  const date = new Intl.DateTimeFormat('sv-SE', { timeZone:'Asia/Dhaka' }).format(now);
  const expiry = new Date(date + 'T00:00:00Z');
  expiry.setUTCDate(expiry.getUTCDate() + 30);
  return {
    id: 'quote-' + ref, quotationNumber: 'QT-' + date.replace(/-/g,'') + '-' + ref.slice(0,8).toUpperCase(),
    date, validUntil: expiry.toISOString().slice(0,10),
    buyerName, buyerContact: buyer?.contactPerson || '', buyerAddress: buyer?.officeAddress || buyer?.headquarters || '',
    companyName: input.companyName, companyAddress: input.companyAddress,
    paymentTerms: buyer?.paymentTerms?.trim() || NO_TERMS, incoTerms: 'FOB Chittagong',
    shipmentPort: 'Chittagong, Bangladesh', moq: quantity,
    styles: [{styleNumber, description: input.description.trim() || styleNumber,
      fabric: input.fabric.trim(),
      quantity, fobUnitPrice, totalUSD}],
    totalAmountUSD: totalUSD, status:'Pending',
    ...(input.costSheet ? { costSheet: input.costSheet } : {}),
    ...(input.isEstimate ? { isEstimate: true } : {}),
    specialNotes:(input.isEstimate ? 'INDICATIVE PRICE. Fabric consumption is estimated and will be confirmed after sample approval and final CAD marker; the price may be revised. ' : '')+'Order value is based on the quoted USD price per piece. Minimum quantity and delivery schedule subject to confirmation.'
  };
}
