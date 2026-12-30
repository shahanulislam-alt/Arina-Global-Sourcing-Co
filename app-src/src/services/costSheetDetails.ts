import { storageService } from './storageService';
import { loadCadSnapshot, CAD_ENGINE_REVISION } from './cad/styleCadSnapshot';
import { resolveCatalogImageDataUrl } from './cad/garmentVisionAnalyzer';
import { cadResultToRecord, getStyleConsumptionByStyleNo, normalizeStyleKey, type StyleConsumptionRecord } from './styleConsumptionRegistry';
import type { SizeRatio } from './sizeRatio';

export async function findStyleConsumption(styleNumber: string, cloudBacked: boolean): Promise<{ record: StyleConsumptionRecord; outdated: boolean } | null> {
  const snapshot = await loadCadSnapshot(styleNumber, cloudBacked);
  const record = snapshot ? cadResultToRecord(snapshot.report, undefined, snapshot.engineRevision ?? 1) : getStyleConsumptionByStyleNo(styleNumber);
  if (!record) return null;
  return { record, outdated: record.department !== 'sweater' && (record.engineRevision ?? 1) < CAD_ENGINE_REVISION };
}

export interface CostSheetDetails {
  imageUrl?: string;
  season: string;
  garmentType: string;
  composition: string;
  gsm: number;
  usableWidthInches: number;
  markerEfficiencyPct?: number;
  otherFabricNames: string[];
  sizeRatio: SizeRatio;
  /** Size totals from the latest purchase order for the style. */
  orderSizes: { orderNumber: string; quantity: number; sizes: SizeRatio } | null;
}

/** Collects what CAD Studio, the Style Library and Order Entry already hold for a style. */
export async function loadCostSheetDetails(styleNumber: string, cloudBacked: boolean): Promise<CostSheetDetails> {
  const key = normalizeStyleKey(styleNumber);
  const style = storageService.getStyles().find((s) => normalizeStyleKey(s.styleNumber) === key);
  const order = storageService.getOrders().filter((o) => normalizeStyleKey(o.styleNumber) === key).sort((a, b) => b.orderDate.localeCompare(a.orderDate))[0];
  const snapshot = await loadCadSnapshot(styleNumber, cloudBacked);
  const record = snapshot ? cadResultToRecord(snapshot.report) : getStyleConsumptionByStyleNo(styleNumber);
  const main = snapshot ? snapshot.report.fabrics.find((f) => f.role === 'Shell') ?? snapshot.report.fabrics[0] : undefined;
  const libraryImage = style?.referenceImages?.find((i) => i.isPrimary)?.url ?? style?.imageUrl ?? style?.referenceImages?.[0]?.url;
  const cadImage = snapshot?.inputs.images.find((i) => i.angle === 'Front')?.dataUrl ?? snapshot?.inputs.images[0]?.dataUrl;
  const sizes: SizeRatio = {};
  for (const c of order?.colours ?? []) for (const [size, qty] of Object.entries(c.sizeBreakdown)) if (qty > 0) sizes[size] = (sizes[size] ?? 0) + qty;
  return {
    imageUrl: libraryImage ?? cadImage,
    season: style?.season || snapshot?.report.styleMeta.season || '',
    garmentType: record?.productCategory || style?.category || '',
    composition: main?.composition || style?.fabricComposition || '',
    gsm: main?.gsm || record?.gsm || 0,
    usableWidthInches: main?.usableWidthInches || record?.usableWidthInches || 0,
    markerEfficiencyPct: record?.department === 'sweater' ? undefined : record?.markerEfficiencyPct,
    otherFabricNames: (record?.fabricGroups ?? []).filter((g) => g.role !== 'Shell' && g.fabricCostPerPcUSD > 0).map((g) => g.role),
    sizeRatio: snapshot?.report.sizeRatios ?? record?.sizeRatios ?? {},
    orderSizes: order && Object.keys(sizes).length ? { orderNumber: order.orderNumber, quantity: Object.values(sizes).reduce((a, b) => a + b, 0), sizes } : null,
  };
}

/** PDF needs a JPEG or PNG of a sensible size; WebP, SVG and large photos are converted. */
export async function pictureForPdf(url?: string, maxPx = 1100): Promise<string | undefined> {
  const source = await resolveCatalogImageDataUrl(url);
  if (!source) return undefined;
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onerror = () => resolve(undefined);
    img.onload = () => {
      try {
        const w = img.naturalWidth || 600, h = img.naturalHeight || 700, k = Math.min(1, maxPx / Math.max(w, h));
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(w * k);
        canvas.height = Math.round(h * k);
        const ctx = canvas.getContext('2d')!;
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.88));
      } catch {
        resolve(undefined);
      }
    };
    img.src = source;
  });
}
