import { jsPDF } from 'jspdf';
import { splitQuantityByRatio, type SizeRatio } from './sizeRatio';

export interface CostSheetInput {
  styleNumber: string;
  description: string;
  buyerName: string;
  season: string;
  garmentType: string;
  orderQty: number;
  sizeRatio: SizeRatio;
  /** Actual size quantities from a purchase order. When null they are split by ratio. */
  sizeQuantities: SizeRatio | null;
  imageDataUrl?: string;
  isEstimate: boolean;
  markerEfficiencyPct?: number;
  fabric: { name: string; composition: string; gsm: number; usableWidthInches: number; unit: 'kg' | 'yards'; grossPerPc: number; wastagePct: number | null; unitPrice: number; costPerPc: number };
  otherFabrics: { names: string[]; costPerPc: number };
  cm: number;
  cmNote: string;
  accessories: number;
  printEmbroidery: number;
  washing: number;
  other: number;
  commercialPct: number;
  commercialCost: number;
  /** Set when the total making cost was typed in directly. */
  manualMakingCost: number | null;
  upliftPct: number;
  fobPerPc: number;
  company: { name: string; address?: string; email?: string; phone?: string };
  date: string;
  quote?: { ref: string; validUntil: string; paymentTerms: string; contact: string };
}

export interface CostSheet extends CostSheetInput {
  fabric: CostSheetInput['fabric'] & { netPerPc: number | null };
  sizeQuantitiesFromOrder: boolean;
  sizeQuantities: SizeRatio;
  lines: Array<{ label: string; note: string; perPc: number }>;
  /** Fabric plus making cost, before the extra percentage. */
  costPerPc: number;
  fobPerDozen: number;
  orderValue: number;
}

export function buildCostSheet(input: CostSheetInput): CostSheet {
  const making = input.manualMakingCost !== null
    ? [{ label: 'Making cost', note: 'Total entered directly', perPc: input.manualMakingCost }]
    : [
        { label: 'CM (cutting, sewing, finishing)', note: input.cmNote, perPc: input.cm },
        { label: 'Accessories and trims', note: '', perPc: input.accessories },
        { label: 'Print / embroidery', note: '', perPc: input.printEmbroidery },
        { label: 'Washing', note: '', perPc: input.washing },
        { label: 'Other cost', note: '', perPc: input.other },
        { label: 'Commercial cost', note: `${input.commercialPct}%`, perPc: input.commercialCost },
      ];
  const lines = [
    { label: 'Main fabric', note: `${input.fabric.grossPerPc} ${input.fabric.unit} x $${input.fabric.unitPrice.toFixed(2)}`, perPc: input.fabric.costPerPc },
    ...(input.otherFabrics.costPerPc > 0 ? [{ label: 'Other fabrics', note: input.otherFabrics.names.join(', '), perPc: input.otherFabrics.costPerPc }] : []),
    ...making,
  ];
  const subtotal = lines.reduce((s, l) => s + l.perPc, 0);
  const fobPerPc = Number(input.fobPerPc.toFixed(2));
  lines.push({ label: 'Extra added to customer price', note: `${input.upliftPct}% on our cost`, perPc: fobPerPc - subtotal });
  const fromOrder = !!input.sizeQuantities && Object.values(input.sizeQuantities).some((q) => q > 0);
  return {
    ...input,
    fabric: { ...input.fabric, netPerPc: input.fabric.wastagePct === null ? null : Number((input.fabric.grossPerPc / (1 + input.fabric.wastagePct / 100)).toFixed(4)) },
    sizeQuantitiesFromOrder: fromOrder,
    sizeQuantities: fromOrder ? input.sizeQuantities! : splitQuantityByRatio(input.sizeRatio, input.orderQty),
    lines,
    fobPerPc,
    costPerPc: subtotal,
    fobPerDozen: Number((fobPerPc * 12).toFixed(2)),
    orderValue: Number((fobPerPc * input.orderQty).toFixed(2)),
  };
}

export function costSheetWarnings(s: CostSheet): string[] {
  const w: string[] = [];
  if (!s.imageDataUrl) w.push('No product picture. Add one below or in the Style Library.');
  if (!s.buyerName.trim()) w.push('Buyer name is missing.');
  if (!(s.orderQty > 0)) w.push('Order quantity is missing.');
  if (!Object.values(s.sizeQuantities).length) w.push('Size ratio is missing.');
  if (s.manualMakingCost === null && !(s.cm > 0)) w.push('CM cost is zero.');
  if (s.manualMakingCost === null && !(s.accessories > 0)) w.push('Accessories cost is zero.');
  if (s.isEstimate) w.push('Fabric uses an estimated marker. Confirm after sample approval.');
  if (s.fobPerPc > 0 && (s.fabric.costPerPc + s.otherFabrics.costPerPc) / s.fobPerPc > 0.7) w.push('Fabric is over 70% of FOB. Check the fabric price and making costs.');
  return w;
}

const NAVY: [number, number, number] = [15, 28, 63];
const TEAL: [number, number, number] = [15, 118, 110];
const INK: [number, number, number] = [30, 41, 59];
const MUTED: [number, number, number] = [90, 104, 125];

/** The built-in PDF fonts cover Western characters only. */
function pdfText(value: string): string {
  return String(value ?? '')
    .replace(/[\u2018\u2019]/g, "'").replace(/[\u201c\u201d]/g, '"').replace(/[\u2013\u2014]/g, '-').replace(/\u2026/g, '...')
    .replace(/[^\x20-\x7e\xa0-\xff]/g, '').replace(/\s+/g, ' ').trim();
}
const usd = (n: number, d = 2) => '$' + n.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });

/** `buyer` is safe to send outside: it has no consumption, cost lines or margin. */
export function costSheetPdf(s: CostSheet, audience: 'internal' | 'buyer', options: { compress?: boolean } = {}): jsPDF {
  const doc = new jsPDF({ unit: 'mm', format: 'a4', compress: options.compress ?? true });
  const L = 12, R = 198, W = R - L, BOTTOM = 282;
  const internal = audience === 'internal';
  let y = 0;
  const text = (t: string, x: number, yy: number, o: { size?: number; bold?: boolean; color?: [number, number, number]; align?: 'left' | 'right' | 'center'; max?: number; lines?: number } = {}) => {
    doc.setFont('helvetica', o.bold ? 'bold' : 'normal').setFontSize(o.size ?? 9).setTextColor(...(o.color ?? INK));
    let rows: string[] = o.max ? doc.splitTextToSize(pdfText(t), o.max) : [pdfText(t)];
    const cap = o.lines ?? 1;
    if (rows.length > cap) { rows = rows.slice(0, cap); rows[cap - 1] = rows[cap - 1].slice(0, -3) + '...'; }
    doc.text(rows, x, yy, { align: o.align ?? 'left' });
    return rows.length;
  };
  const need = (h: number) => { if (y + h > BOTTOM) { doc.addPage(); y = 16; } };
  const heading = (t: string) => { need(16); text(t, L, y, { size: 11, bold: true, color: NAVY }); y += 2; doc.setDrawColor(...TEAL).setLineWidth(0.5).line(L, y, R, y); y += 5; };

  doc.setFillColor(...NAVY).rect(0, 0, 210, 24, 'F');
  text(s.company.name, L, 10, { size: 14, bold: true, color: [255, 255, 255], max: 105 });
  text([s.company.address, s.company.email, s.company.phone].filter(Boolean).join(' | '), L, 16, { size: 7.5, color: [214, 222, 235], max: 105, lines: 2 });
  text(internal ? 'INTERNAL COSTING SHEET' : 'FOB COSTING SHEET', R, 10, { size: 14, bold: true, color: [255, 255, 255], align: 'right' });
  text(internal ? 'CONFIDENTIAL - DO NOT SEND TO CUSTOMER' : s.quote ? `Ref ${s.quote.ref}` : `Date ${s.date}`, R, 16, { size: 8, color: [214, 222, 235], align: 'right' });
  y = 31;
  if (s.isEstimate) {
    doc.setFillColor(254, 243, 199).rect(L, y - 4.5, W, 7, 'F');
    text(internal ? 'DEVELOPMENT ESTIMATE: fabric uses an estimated marker. Not for bulk booking or cutting.' : 'INDICATIVE PRICE: to be confirmed after sample approval and final marker.', L + 2, y, { size: 8.5, bold: true, color: [120, 53, 15] });
    y += 8;
  }

  const top = y - 3, boxW = 62, boxH = 76;
  doc.setDrawColor(203, 213, 225).setLineWidth(0.3).rect(L, top, boxW, boxH);
  let drawn = false;
  if (s.imageDataUrl) {
    try {
      const p = doc.getImageProperties(s.imageDataUrl), k = Math.min((boxW - 3) / p.width, (boxH - 3) / p.height);
      doc.addImage(s.imageDataUrl, p.fileType, L + (boxW - p.width * k) / 2, top + (boxH - p.height * k) / 2, p.width * k, p.height * k);
      drawn = true;
    } catch { /* unreadable picture: the empty box is labelled below */ }
  }
  if (!drawn) text('No product picture', L + boxW / 2, top + boxH / 2, { color: MUTED, align: 'center' });

  const sizes = Object.entries(s.sizeQuantities).filter(([, q]) => q > 0);
  const details: Array<[string, string]> = [
    ['Style No.', s.styleNumber], ['Description', s.description], ['Buyer', [s.buyerName, s.quote?.contact].filter(Boolean).join(' - ')], ['Season', s.season], ['Garment type', s.garmentType],
    ['Order quantity', `${s.orderQty.toLocaleString('en-US')} pcs`],
    ['Size range', sizes.length ? sizes.length > 1 ? `${sizes[0][0]} to ${sizes[sizes.length - 1][0]} (${sizes.length} sizes)` : sizes[0][0] : ''],
    ['Fabric', s.fabric.name], ['Composition', s.fabric.composition],
    [internal ? 'GSM / usable width' : 'GSM', [s.fabric.gsm ? `${s.fabric.gsm} GSM` : '', internal && s.fabric.usableWidthInches ? `${s.fabric.usableWidthInches} in` : ''].filter(Boolean).join(' / ')],
    ['Terms', ['FOB Chittagong, USD', s.quote?.paymentTerms].filter(Boolean).join(' | ')], ['Date', s.quote ? `${s.date}  (valid until ${s.quote.validUntil})` : s.date],
  ];
  const dx = L + boxW + 5;
  let dy = top + 4;
  for (const [k, v] of details) {
    text(k, dx, dy, { size: 8.5, color: MUTED });
    const n = text(v || '-', dx + 34, dy, { size: 9, bold: k === 'Style No.' || k === 'Order quantity', max: R - dx - 34, lines: k === 'Description' || k === 'Composition' ? 2 : 1 });
    dy += 4 * n + 1.9;
  }
  y = Math.max(top + boxH, dy) + 8;

  heading('Size ratio and quantity');
  if (sizes.length) {
    const ratioSum = Object.values(s.sizeRatio).reduce((a, b) => a + b, 0);
    for (let i = 0; i < sizes.length; i += 9) {
      const part = sizes.slice(i, i + 9), last = i + 9 >= sizes.length, cols = part.length + (last ? 1 : 0), cw = (W - 24) / Math.max(cols, 6);
      need(24);
      const row = (label: string, cells: string[], fill: [number, number, number] | null, bold: boolean) => {
        if (fill) doc.setFillColor(...fill).rect(L, y - 4.3, 24 + cw * cols, 6.4, 'F');
        const color: [number, number, number] = fill ? [255, 255, 255] : INK;
        text(label, L + 2, y, { size: 8.5, bold: true, color });
        cells.forEach((c, j) => text(c, L + 24 + cw * (j + 0.5), y, { size: 9, bold, color, align: 'center', max: cw - 1 }));
        y += 6.4;
      };
      row('Size', [...part.map(([z]) => z), ...(last ? ['Total'] : [])], NAVY, true);
      if (ratioSum > 0) row('Ratio', [...part.map(([z]) => String(s.sizeRatio[z] ?? '-')), ...(last ? [String(ratioSum)] : [])], null, false);
      row('Quantity', [...part.map(([, q]) => q.toLocaleString('en-US')), ...(last ? [sizes.reduce((a, [, q]) => a + q, 0).toLocaleString('en-US')] : [])], null, true);
      y += 1;
    }
    text(s.sizeQuantitiesFromOrder ? 'Quantities from the purchase order.' : 'Quantities calculated from the size ratio.', L, y, { size: 7.5, color: MUTED });
    y += 8;
  } else { text('Size ratio not entered.', L, y, { color: MUTED }); y += 8; }

  if (internal) {
    heading('Fabric consumption');
    const cells: Array<[string, string]> = [
      ['Without wastage', s.fabric.netPerPc === null ? '-' : `${s.fabric.netPerPc} ${s.fabric.unit}/pc`],
      ['Wastage', s.fabric.wastagePct === null ? 'Not stated' : `${s.fabric.wastagePct}%`],
      ['Final consumption', `${s.fabric.grossPerPc} ${s.fabric.unit}/pc`],
      ['Per dozen', `${(s.fabric.grossPerPc * 12).toFixed(3)} ${s.fabric.unit}`],
      ['For this order', `${Math.ceil(s.fabric.grossPerPc * s.orderQty).toLocaleString('en-US')} ${s.fabric.unit}`],
      ['Marker efficiency', s.markerEfficiencyPct ? `${s.markerEfficiencyPct}%` : '-'],
    ];
    const cw = W / 6;
    cells.forEach(([k, v], i) => { text(k, L + cw * i, y, { size: 7.5, color: MUTED }); text(v, L + cw * i, y + 5, { size: 9, bold: true, max: cw - 1 }); });
    y += 13;

    heading('Cost breakdown (USD)');
    const col = [L + 2, L + 66, R - 52, R - 24, R - 2];
    doc.setFillColor(...NAVY).rect(L, y - 4.3, W, 6.4, 'F');
    ['Item', 'Basis', 'Per piece', 'Per dozen', '% of FOB'].forEach((h, i) => text(h, col[i], y, { size: 8.5, bold: true, color: [255, 255, 255], align: i > 1 ? 'right' : 'left' }));
    y += 6.6;
    for (const l of s.lines.filter((x) => Math.abs(x.perPc) > 0.0004)) {
      need(7);
      text(l.label, col[0], y); text(l.note, col[1], y, { size: 8, color: MUTED, max: 66 });
      text(l.perPc.toFixed(3), col[2], y, { align: 'right' }); text((l.perPc * 12).toFixed(2), col[3], y, { align: 'right' });
      text(s.fobPerPc > 0 ? `${((l.perPc / s.fobPerPc) * 100).toFixed(1)}%` : '-', col[4], y, { align: 'right' });
      y += 1.7; doc.setDrawColor(226, 232, 240).setLineWidth(0.2).line(L, y, R, y); y += 4.3;
    }
    y += 3;
  }

  need(22);
  doc.setFillColor(...TEAL).rect(L, y - 3, W, 15, 'F');
  const summary: Array<[string, string]> = internal
    ? [['Our cost per piece', usd(s.costPerPc)], [`Extra ${s.upliftPct}% per piece`, usd(s.fobPerPc - s.costPerPc)], ['Customer FOB per piece', usd(s.fobPerPc)], ['Extra on this order', usd((s.fobPerPc - s.costPerPc) * s.orderQty)]]
    : [['FOB per piece', usd(s.fobPerPc)], ['FOB per dozen', usd(s.fobPerDozen)], ['Order quantity', `${s.orderQty.toLocaleString('en-US')} pcs`], ['Order value', usd(s.orderValue)]];
  summary.forEach(([k, v], i) => {
    text(k, L + 4 + i * (W / 4), y + 2, { size: 8, color: [204, 239, 234] }); text(v, L + 4 + i * (W / 4), y + 8.5, { size: 13, bold: true, color: [255, 255, 255] });
  });
  y += 20;
  if (!internal) {
    heading('Conditions');
    for (const t of ['Price is per piece in US dollars, FOB Chittagong.', 'Subject to confirmation of fabric price, order quantity, delivery date and approved sample.', ...(s.isEstimate ? ['Indicative price. It may be revised after sample approval and the final marker.'] : [])]) { need(6); text('- ' + t, L, y, { max: W }); y += 5.2; }
    y += 4;
  }
  need(18);
  y = Math.max(y + 8, internal ? y + 8 : 250);
  (internal ? ['Prepared by', 'Checked by (Merchandising)', 'Approved by'] : ['For ' + s.company.name, 'Buyer acceptance']).forEach((t, i, a) => {
    const w = W / a.length, x = L + i * w;
    doc.setDrawColor(...MUTED).setLineWidth(0.3).line(x, y, x + w - 10, y); text(t, x, y + 4.5, { size: 8, color: MUTED, max: w - 10 });
  });
  const pages = doc.getNumberOfPages();
  for (let p = 1; p <= pages; p++) { doc.setPage(p); text(`${s.styleNumber} | ${s.date} | Page ${p} of ${pages}`, 105, 292, { size: 7.5, color: MUTED, align: 'center' }); }
  return doc;
}
