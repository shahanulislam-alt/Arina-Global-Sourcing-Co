import { cargoParts, cargoPreset } from './cargoCG01';
import { PomSpec } from '../types';

export interface GarmentPart {
  id: string;
  name: string;
  category: 'Body Shell' | 'Sleeves' | 'Rib & Collar' | 'Cuffs & Hem' | 'Pockets' | 'Hood & Facing';
  fabricComponent: string;
  fabricGsm: number;
  patternLengthCm: number;
  patternWidthCm: number;
  seamAllowanceCm: number;
  hemAllowanceCm: number;
  quantity: number;
  cuttingWastagePct: number;
  notes?: string;
}

export interface PartConsumptionCalculated {
  part: GarmentPart;
  grossLengthCm: number;
  grossWidthCm: number;
  netWeightGrams: number;
  grossWeightGrams: number;
  consumptionKgPerDoz: number;
  consumptionKgPerPc: number;
  wovenYardsPerDoz: number;
  wovenYardsPerPc: number;
  sharePct: number;
}

export interface GarmentConsumptionSummary {
  styleNumber: string;
  garmentName: string;
  totalNetWeightGrams: number;
  totalGrossWeightGrams: number;
  effectiveWastagePct: number;
  consumptionKgPerDoz: number;
  consumptionKgPerPc: number;
  wovenYardsPerDoz: number;
  wovenYardsPerPc: number;
  orderQuantity: number;
  bulkKnitBookingKg: number;
  bulkWovenBookingYards: number;
  componentBreakdown: {
    componentName: string;
    totalGrossGrams: number;
    consumptionKgPerDoz: number;
    bulkBookingKg: number;
    sharePct: number;
  }[];
  itemizedParts: PartConsumptionCalculated[];
}

export interface StylePresetDefinition {
  id: string;
  styleNumber: string;
  styleName: string;
  buyerName: string;
  category: 'Knit' | 'Woven' | 'Sweater' | string;
  productCategory: string;
  fabricType: string;
  composition: string;
  cuttableWidthInches: number;
  gsm: number;
  shrinkageLengthPct: number;
  shrinkageWidthPct: number;
  layDirection: 'One-Way (Nap / Print Directional)' | 'Two-Way (Symmetrical / Interlocking)';
  bundleRatio: Record<string, number>;
  orderQuantity: number;
  specs: PomSpec[];
  parts: GarmentPart[];
  sampleFileName: string;
}

export const ALL_PRODUCT_CATEGORIES = [
  'T-Shirts & Tops (Knit)',
  'Polo Shirts & Rugby (Knit)',
  'Hoodies & Sweatshirts (Knit)',
  'Woven Casual & Formal Shirts (Woven)',
  'Sweaters, Cardigans & Pullovers (Sweater)',
  'Pants, Chinos & Trousers (Woven)',
  'Denim Jeans & 5-Pocket Pants (Denim)',
  'Shorts & Bermuda Bottoms (Knit/Woven)',
  'Jackets, Parkas & Outerwear (Outerwear)',
  'Dresses, Kaftans & Skirts (Woven/Knit)',
  'Activewear, Leggings & Sports Bras (Active)',
  'Kidswear & Baby Rompers (Baby/Kids)',
  'Underwear, Boxers & Sleepwear (Intimates)',
] as const;

export const STYLE_PRESETS: StylePresetDefinition[] = [
  // 1. Crew Neck T-Shirt (Knit)
  {
    id: 'crew_tee',
    styleNumber: 'GF-2026-TS08',
    styleName: 'Premium Heavyweight Crew Neck T-Shirt',
    buyerName: 'H&M Hennes & Mauritz GBC',
    category: 'Knit',
    productCategory: 'T-Shirts & Tops (Knit)',
    fabricType: 'Single Jersey (100% Combed Compact)',
    composition: '100% GOTS Certified Organic Cotton',
    cuttableWidthInches: 68,
    gsm: 240,
    shrinkageLengthPct: -3.0,
    shrinkageWidthPct: -2.0,
    layDirection: 'Two-Way (Symmetrical / Interlocking)',
    bundleRatio: { XS: 1, S: 2, M: 3, L: 3, XL: 2, XXL: 1 },
    orderQuantity: 24000,
    sampleFileName: 'HM_TechPack_CrewTee_GradedSpec.xlsx',
    specs: [
      { code: 'POM-01', description: '1/2 Chest (2.5cm below armhole)', tol: 1.0, xs: 50.0, s: 52.5, m: 55.0, l: 57.5, xl: 60.5, xxl: 64.0 },
      { code: 'POM-02', description: 'Body Length (HPS to bottom edge)', tol: 1.5, xs: 68.0, s: 70.0, m: 72.0, l: 74.0, xl: 76.5, xxl: 79.0 },
      { code: 'POM-03', description: 'Across Shoulder (Seam to seam)', tol: 0.8, xs: 44.0, s: 46.0, m: 48.0, l: 50.0, xl: 52.5, xxl: 55.0 },
      { code: 'POM-04', description: 'Sleeve Length (From shoulder seam)', tol: 0.5, xs: 22.0, s: 23.0, m: 24.0, l: 25.0, xl: 26.0, xxl: 27.0 },
      { code: 'POM-05', description: 'Armhole Straight (Point to point)', tol: 0.5, xs: 24.0, s: 25.0, m: 26.0, l: 27.2, xl: 28.5, xxl: 30.0 },
      { code: 'POM-06', description: 'Bottom Hem Sweep (Relaxed)', tol: 1.0, xs: 48.0, s: 50.5, m: 53.0, l: 55.5, xl: 58.5, xxl: 62.0 },
      { code: 'POM-07', description: 'Neck Opening Width (Seam to seam)', tol: 0.5, xs: 18.5, s: 19.0, m: 19.5, l: 20.0, xl: 20.8, xxl: 21.5 },
      { code: 'POM-08', description: 'Neck Rib Height (Finished)', tol: 0.2, xs: 2.5, s: 2.5, m: 2.5, l: 2.5, xl: 2.5, xxl: 2.5 },
      { code: 'POM-09', description: 'Sleeve Opening Width (Half)', tol: 0.5, xs: 17.0, s: 17.5, m: 18.5, l: 19.5, xl: 20.5, xxl: 21.5 },
    ],
    parts: [
      { id: 'p-ts-01', name: 'Front Body Panel', category: 'Body Shell', fabricComponent: 'Single Jersey 240 GSM', fabricGsm: 240, patternLengthCm: 72, patternWidthCm: 55, seamAllowanceCm: 1.0, hemAllowanceCm: 2.5, quantity: 1, cuttingWastagePct: 4.5, notes: 'Front chest panel with neck drop cutout' },
      { id: 'p-ts-02', name: 'Back Body Panel', category: 'Body Shell', fabricComponent: 'Single Jersey 240 GSM', fabricGsm: 240, patternLengthCm: 72, patternWidthCm: 55, seamAllowanceCm: 1.0, hemAllowanceCm: 2.5, quantity: 1, cuttingWastagePct: 4.5, notes: 'Back panel with shallow neck drop' },
      { id: 'p-ts-03', name: 'Set-in Sleeves (Pair)', category: 'Sleeves', fabricComponent: 'Single Jersey 240 GSM', fabricGsm: 240, patternLengthCm: 24, patternWidthCm: 23, seamAllowanceCm: 1.0, hemAllowanceCm: 2.0, quantity: 2, cuttingWastagePct: 5.5, notes: 'Left & Right sleeves cut mirror-image' },
      { id: 'p-ts-04', name: '1x1 Spandex Neck Rib', category: 'Rib & Collar', fabricComponent: '1x1 Cotton/Spandex Rib 260 GSM', fabricGsm: 260, patternLengthCm: 44, patternWidthCm: 4.0, seamAllowanceCm: 0.8, hemAllowanceCm: 0.0, quantity: 1, cuttingWastagePct: 6.0, notes: 'Tubular cut 1x1 rib with 5% elastane' },
      { id: 'p-ts-05', name: 'Inner Neck Tape & Moon Patch', category: 'Hood & Facing', fabricComponent: 'Single Jersey 240 GSM', fabricGsm: 240, patternLengthCm: 14, patternWidthCm: 6.5, seamAllowanceCm: 0.5, hemAllowanceCm: 0.0, quantity: 1, cuttingWastagePct: 5.0, notes: 'Reinforced herringbone back neck tape' },
    ],
  },

  // 2. Polo Shirt (Knit)
  {
    id: 'polo',
    styleNumber: 'GF-2026-PL03',
    styleName: 'Pique Cotton Resort Camp-Collar Polo',
    buyerName: 'Massimo Dutti / Mango Man',
    category: 'Knit',
    productCategory: 'Polo Shirts & Rugby (Knit)',
    fabricType: 'Honeycomb Cotton Pique Knit',
    composition: '100% Combed Compact Cotton',
    cuttableWidthInches: 62,
    gsm: 220,
    shrinkageLengthPct: -3.5,
    shrinkageWidthPct: -2.0,
    layDirection: 'Two-Way (Symmetrical / Interlocking)',
    bundleRatio: { XS: 1, S: 2, M: 3, L: 3, XL: 2, XXL: 1 },
    orderQuantity: 20000,
    sampleFileName: 'Mango_Resort_Polo_Spec_Chart.xlsx',
    specs: [
      { code: 'POM-01', description: '1/2 Chest Width at Armhole', tol: 1.0, xs: 50.0, s: 52.0, m: 54.0, l: 56.5, xl: 59.5, xxl: 62.5 },
      { code: 'POM-02', description: 'Front Body Length from HPS', tol: 1.0, xs: 69.0, s: 71.0, m: 73.0, l: 75.0, xl: 77.0, xxl: 79.5 },
      { code: 'POM-03', description: 'Back Body Length (Dropped tail)', tol: 1.0, xs: 72.0, s: 74.0, m: 76.0, l: 78.0, xl: 80.0, xxl: 82.5 },
      { code: 'POM-04', description: 'Across Shoulder Seam to Seam', tol: 0.8, xs: 43.0, s: 45.0, m: 47.0, l: 49.0, xl: 51.5, xxl: 54.0 },
      { code: 'POM-05', description: 'Short Sleeve Length', tol: 0.5, xs: 23.0, s: 24.0, m: 25.0, l: 26.0, xl: 27.0, xxl: 28.0 },
      { code: 'POM-06', description: 'Collar Length along neck seam', tol: 0.5, xs: 40.0, s: 42.0, m: 44.0, l: 46.0, xl: 48.0, xxl: 50.0 },
      { code: 'POM-07', description: 'Placket Length (3 Buttons)', tol: 0.5, xs: 17.0, s: 17.0, m: 18.0, l: 18.0, xl: 19.0, xxl: 19.0 },
    ],
    parts: [
      { id: 'p-pl-01', name: 'Front Bodice Panel', category: 'Body Shell', fabricComponent: 'Honeycomb Pique 220 GSM', fabricGsm: 220, patternLengthCm: 73, patternWidthCm: 54, seamAllowanceCm: 1.0, hemAllowanceCm: 2.5, quantity: 1, cuttingWastagePct: 4.5, notes: 'Front panel with reinforced button placket slit' },
      { id: 'p-pl-02', name: 'Back Bodice with Dropped Tail', category: 'Body Shell', fabricComponent: 'Honeycomb Pique 220 GSM', fabricGsm: 220, patternLengthCm: 76, patternWidthCm: 54, seamAllowanceCm: 1.0, hemAllowanceCm: 2.5, quantity: 1, cuttingWastagePct: 4.5, notes: 'Back panel with +3cm tennis drop tail' },
      { id: 'p-pl-03', name: 'Short Sleeves (Pair)', category: 'Sleeves', fabricComponent: 'Honeycomb Pique 220 GSM', fabricGsm: 220, patternLengthCm: 25, patternWidthCm: 22, seamAllowanceCm: 1.0, hemAllowanceCm: 1.0, quantity: 2, cuttingWastagePct: 5.0, notes: 'Prepared for flat-knit rib cuff attachment' },
      { id: 'p-pl-04', name: 'Flat-Knit Jacquard Collar', category: 'Rib & Collar', fabricComponent: 'Flat-Knit Cotton Collar 380 GSM', fabricGsm: 380, patternLengthCm: 44, patternWidthCm: 8.5, seamAllowanceCm: 1.0, hemAllowanceCm: 0.0, quantity: 1, cuttingWastagePct: 4.0, notes: '14GG pre-shaped flat-knit jacquard collar' },
      { id: 'p-pl-05', name: 'Flat-Knit Sleeve Rib Cuffs (Pair)', category: 'Cuffs & Hem', fabricComponent: 'Flat-Knit Cotton Cuffs 380 GSM', fabricGsm: 380, patternLengthCm: 32, patternWidthCm: 3.5, seamAllowanceCm: 1.0, hemAllowanceCm: 0.0, quantity: 2, cuttingWastagePct: 4.0, notes: 'Tubular flat-knit arm cuffs with tipping' },
      { id: 'p-pl-06', name: 'Placket Strips & Interlining', category: 'Hood & Facing', fabricComponent: 'Honeycomb Pique 220 GSM + Interlining', fabricGsm: 220, patternLengthCm: 20, patternWidthCm: 4.5, seamAllowanceCm: 1.0, hemAllowanceCm: 0.0, quantity: 2, cuttingWastagePct: 6.0, notes: 'Fused with woven fusible interlining' },
      { id: 'p-pl-07', name: 'Chest Patch Pocket', category: 'Pockets', fabricComponent: 'Honeycomb Pique 220 GSM', fabricGsm: 220, patternLengthCm: 13, patternWidthCm: 11, seamAllowanceCm: 1.0, hemAllowanceCm: 2.0, quantity: 1, cuttingWastagePct: 6.0, notes: 'V-bottom commercial chest patch pocket' },
    ],
  },

  // 3. Heavy Fleece Hoodie (Knit)
  {
    id: 'hoodie',
    styleNumber: 'GF-2026-HD07',
    styleName: 'Diagonal Loopback Heavyweight Fleece Hoodie',
    buyerName: 'Inditex Zara / Pull&Bear',
    category: 'Knit',
    productCategory: 'Hoodies & Sweatshirts (Knit)',
    fabricType: '3-Thread Diagonal French Terry',
    composition: '80% Cotton / 20% Recycled Polyester',
    cuttableWidthInches: 60,
    gsm: 380,
    shrinkageLengthPct: -4.0,
    shrinkageWidthPct: -2.5,
    layDirection: 'One-Way (Nap / Print Directional)',
    bundleRatio: { XS: 1, S: 2, M: 3, L: 3, XL: 2, XXL: 1 },
    orderQuantity: 15000,
    sampleFileName: 'Inditex_Zara_FrenchTerry_Hoodie_Spec.pdf',
    specs: [
      { code: 'POM-01', description: '1/2 Chest Width (2.5cm below armhole)', tol: 1.0, xs: 56.0, s: 58.5, m: 61.0, l: 63.5, xl: 66.5, xxl: 69.5 },
      { code: 'POM-02', description: 'Body Length HPS to bottom of rib', tol: 1.5, xs: 70.0, s: 72.0, m: 74.0, l: 76.0, xl: 78.5, xxl: 81.0 },
      { code: 'POM-03', description: 'Across Shoulder (Dropped shoulder)', tol: 1.0, xs: 54.0, s: 56.0, m: 58.0, l: 60.0, xl: 62.5, xxl: 65.0 },
      { code: 'POM-04', description: 'Sleeve Length from drop shoulder', tol: 1.0, xs: 62.0, s: 63.5, m: 65.0, l: 66.5, xl: 68.0, xxl: 69.5 },
      { code: 'POM-05', description: 'Armhole Depth Straight', tol: 0.8, xs: 26.0, s: 27.0, m: 28.0, l: 29.2, xl: 30.5, xxl: 32.0 },
      { code: 'POM-06', description: 'Bottom Rib Hem (Relaxed)', tol: 1.0, xs: 46.0, s: 48.0, m: 50.0, l: 52.5, xl: 55.0, xxl: 58.0 },
      { code: 'POM-07', description: 'Hood Height along front edge', tol: 0.5, xs: 36.0, s: 37.0, m: 38.0, l: 39.0, xl: 40.0, xxl: 41.0 },
      { code: 'POM-08', description: 'Kangaroo Pocket Width (Bottom)', tol: 1.0, xs: 34.0, s: 36.0, m: 38.0, l: 40.0, xl: 42.0, xxl: 44.0 },
    ],
    parts: [
      { id: 'p-hd-01', name: 'Front Body Panel', category: 'Body Shell', fabricComponent: 'French Terry 380 GSM', fabricGsm: 380, patternLengthCm: 74, patternWidthCm: 61, seamAllowanceCm: 1.0, hemAllowanceCm: 1.5, quantity: 1, cuttingWastagePct: 5.0, notes: 'Main front bodice with raglan/drop armscye' },
      { id: 'p-hd-02', name: 'Back Body Panel', category: 'Body Shell', fabricComponent: 'French Terry 380 GSM', fabricGsm: 380, patternLengthCm: 75, patternWidthCm: 61, seamAllowanceCm: 1.0, hemAllowanceCm: 1.5, quantity: 1, cuttingWastagePct: 5.0, notes: 'Full back bodice panel' },
      { id: 'p-hd-03', name: 'Long Sleeves (Pair)', category: 'Sleeves', fabricComponent: 'French Terry 380 GSM', fabricGsm: 380, patternLengthCm: 65, patternWidthCm: 26, seamAllowanceCm: 1.0, hemAllowanceCm: 1.5, quantity: 2, cuttingWastagePct: 5.5, notes: 'Two tapered sleeve panels with cuff allowance' },
      { id: 'p-hd-04', name: 'Outer Hood Shell (2-Piece)', category: 'Hood & Facing', fabricComponent: 'French Terry 380 GSM', fabricGsm: 380, patternLengthCm: 40, patternWidthCm: 32, seamAllowanceCm: 1.2, hemAllowanceCm: 2.0, quantity: 2, cuttingWastagePct: 6.0, notes: 'Dual outer hood pieces with drawstring channel' },
      { id: 'p-hd-05', name: 'Inner Hood Jersey Lining', category: 'Hood & Facing', fabricComponent: 'Single Jersey 180 GSM', fabricGsm: 180, patternLengthCm: 40, patternWidthCm: 32, seamAllowanceCm: 1.2, hemAllowanceCm: 2.0, quantity: 2, cuttingWastagePct: 5.0, notes: 'Clean inner tonal jersey hood lining' },
      { id: 'p-hd-06', name: 'Kangaroo Front Pouch Pocket', category: 'Pockets', fabricComponent: 'French Terry 380 GSM', fabricGsm: 380, patternLengthCm: 28, patternWidthCm: 38, seamAllowanceCm: 1.5, hemAllowanceCm: 2.0, quantity: 1, cuttingWastagePct: 6.5, notes: 'Center kangaroo pocket with double-needle entry' },
      { id: 'p-hd-07', name: '2x2 Heavy Spandex Bottom Hem Rib', category: 'Cuffs & Hem', fabricComponent: '2x2 Cotton/Spandex Rib 420 GSM', fabricGsm: 420, patternLengthCm: 96, patternWidthCm: 8.0, seamAllowanceCm: 1.0, hemAllowanceCm: 0.0, quantity: 1, cuttingWastagePct: 5.0, notes: 'Heavyweight waist rib band with high recovery' },
      { id: 'p-hd-08', name: '2x2 Heavy Spandex Sleeve Cuffs (Pair)', category: 'Cuffs & Hem', fabricComponent: '2x2 Cotton/Spandex Rib 420 GSM', fabricGsm: 420, patternLengthCm: 22, patternWidthCm: 8.0, seamAllowanceCm: 1.0, hemAllowanceCm: 0.0, quantity: 2, cuttingWastagePct: 5.0, notes: 'Ribbed wrist cuffs with thumb-notch seam' },
    ],
  },

  // 4. Woven Shirt (Woven)
  {
    id: 'woven_shirt',
    styleNumber: 'GF-2026-WS02',
    styleName: 'Classic Oxford Button-Down Long-Sleeve Shirt',
    buyerName: 'Ralph Lauren / Tommy Hilfiger',
    category: 'Woven',
    productCategory: 'Woven Casual & Formal Shirts (Woven)',
    fabricType: 'Combed Yarn-Dyed Oxford Weave',
    composition: '100% Long-Staple Cotton',
    cuttableWidthInches: 58,
    gsm: 145,
    shrinkageLengthPct: -2.0,
    shrinkageWidthPct: -1.5,
    layDirection: 'One-Way (Nap / Print Directional)',
    bundleRatio: { XS: 1, S: 2, M: 3, L: 3, XL: 2, XXL: 1 },
    orderQuantity: 16000,
    sampleFileName: 'RL_Oxford_Woven_Shirt_TechPack.xlsx',
    specs: [
      { code: 'POM-01', description: '1/2 Chest Width at Armhole', tol: 0.8, xs: 52.0, s: 54.5, m: 57.0, l: 60.0, xl: 63.5, xxl: 67.0 },
      { code: 'POM-02', description: 'Center Back Length from collar seam', tol: 1.0, xs: 75.0, s: 77.0, m: 79.0, l: 81.0, xl: 83.0, xxl: 85.0 },
      { code: 'POM-03', description: 'Across Shoulder (Yoke seam)', tol: 0.5, xs: 45.0, s: 46.5, m: 48.0, l: 50.0, xl: 52.0, xxl: 54.0 },
      { code: 'POM-04', description: 'Sleeve Length including cuff', tol: 0.8, xs: 63.0, s: 64.5, m: 66.0, l: 67.5, xl: 69.0, xxl: 70.0 },
      { code: 'POM-05', description: 'Neck Band Circumference', tol: 0.4, xs: 38.0, s: 39.5, m: 41.0, l: 42.5, xl: 44.5, xxl: 46.5 },
      { code: 'POM-06', description: 'Cuff Opening Width (Finished)', tol: 0.4, xs: 22.0, s: 22.5, m: 23.0, l: 24.0, xl: 25.0, xxl: 26.0 },
    ],
    parts: [
      { id: 'p-ws-01', name: 'Front Left Bodice with Placket', category: 'Body Shell', fabricComponent: 'Oxford Weave 145 GSM', fabricGsm: 145, patternLengthCm: 78, patternWidthCm: 32, seamAllowanceCm: 1.0, hemAllowanceCm: 1.5, quantity: 1, cuttingWastagePct: 4.5, notes: 'Front left with buttonhole fold' },
      { id: 'p-ws-02', name: 'Front Right Bodice with Center Placket', category: 'Body Shell', fabricComponent: 'Oxford Weave 145 GSM', fabricGsm: 145, patternLengthCm: 78, patternWidthCm: 32, seamAllowanceCm: 1.0, hemAllowanceCm: 1.5, quantity: 1, cuttingWastagePct: 4.5, notes: 'Front right with applied box placket' },
      { id: 'p-ws-03', name: 'Back Bodice Panel with Box Pleat', category: 'Body Shell', fabricComponent: 'Oxford Weave 145 GSM', fabricGsm: 145, patternLengthCm: 79, patternWidthCm: 58, seamAllowanceCm: 1.0, hemAllowanceCm: 1.5, quantity: 1, cuttingWastagePct: 4.5, notes: 'Full back with center box pleat' },
      { id: 'p-ws-04', name: 'Double Back Yoke (Inner & Outer)', category: 'Hood & Facing', fabricComponent: 'Oxford Weave 145 GSM', fabricGsm: 145, patternLengthCm: 18, patternWidthCm: 49, seamAllowanceCm: 1.0, hemAllowanceCm: 0.0, quantity: 2, cuttingWastagePct: 5.0, notes: 'Two-ply split shoulder yoke' },
      { id: 'p-ws-05', name: 'Long Sleeves (Pair)', category: 'Sleeves', fabricComponent: 'Oxford Weave 145 GSM', fabricGsm: 145, patternLengthCm: 64, patternWidthCm: 24, seamAllowanceCm: 1.0, hemAllowanceCm: 1.0, quantity: 2, cuttingWastagePct: 5.0, notes: 'Two-piece sleeve placket cutout' },
      { id: 'p-ws-06', name: 'Button-Down Collar Leaf & Stand', category: 'Rib & Collar', fabricComponent: 'Oxford Weave 145 GSM + Interlining', fabricGsm: 145, patternLengthCm: 44, patternWidthCm: 9.0, seamAllowanceCm: 1.0, hemAllowanceCm: 0.0, quantity: 2, cuttingWastagePct: 5.5, notes: 'Fused collar stand and leaf pairs' },
      { id: 'p-ws-07', name: 'Barrel Sleeve Cuffs (Pair)', category: 'Cuffs & Hem', fabricComponent: 'Oxford Weave 145 GSM + Interlining', fabricGsm: 145, patternLengthCm: 25, patternWidthCm: 7.0, seamAllowanceCm: 1.0, hemAllowanceCm: 0.0, quantity: 2, cuttingWastagePct: 5.0, notes: '2-button adjustable rounded cuffs' },
      { id: 'p-ws-08', name: 'Spade Chest Pocket', category: 'Pockets', fabricComponent: 'Oxford Weave 145 GSM', fabricGsm: 145, patternLengthCm: 14, patternWidthCm: 12, seamAllowanceCm: 1.0, hemAllowanceCm: 2.5, quantity: 1, cuttingWastagePct: 5.0, notes: 'Classic pointed spade chest pocket' },
    ],
  },

  // 5. Sweater & Cardigan (Sweater / Knitwear)
  {
    id: 'sweater',
    styleNumber: 'GF-2026-SW09',
    styleName: '7GG Fisherman Tuck Rib Lambswool Pullover',
    buyerName: 'COS / Arket (H&M Group)',
    category: 'Sweater',
    productCategory: 'Sweaters, Cardigans & Pullovers (Sweater)',
    fabricType: '7GG Fully-Fashioned Shaker Tuck Knit',
    composition: '80% RWS Certified Lambswool / 20% Recycled Nylon',
    cuttableWidthInches: 54,
    gsm: 420,
    shrinkageLengthPct: -4.5,
    shrinkageWidthPct: -3.0,
    layDirection: 'One-Way (Nap / Print Directional)',
    bundleRatio: { XS: 1, S: 2, M: 3, L: 3, XL: 2, XXL: 1 },
    orderQuantity: 12000,
    sampleFileName: 'COS_Fisherman_Sweater_Knitwear_Spec.pdf',
    specs: [
      { code: 'POM-01', description: '1/2 Chest Width at Armpit', tol: 1.2, xs: 52.0, s: 55.0, m: 58.0, l: 61.0, xl: 64.5, xxl: 68.0 },
      { code: 'POM-02', description: 'Total Body Length from HPS', tol: 1.5, xs: 67.0, s: 69.0, m: 71.0, l: 73.0, xl: 75.0, xxl: 77.0 },
      { code: 'POM-03', description: 'Across Shoulder Width', tol: 1.0, xs: 46.0, s: 48.0, m: 50.0, l: 52.0, xl: 54.5, xxl: 57.0 },
      { code: 'POM-04', description: 'Sleeve Length including ribbed cuff', tol: 1.0, xs: 62.0, s: 63.5, m: 65.0, l: 66.5, xl: 68.0, xxl: 69.0 },
      { code: 'POM-05', description: 'Bottom Rib Sweep (Relaxed)', tol: 1.2, xs: 44.0, s: 46.5, m: 49.0, l: 52.0, xl: 55.0, xxl: 58.0 },
      { code: 'POM-06', description: 'Neck Mock-Rib Height', tol: 0.3, xs: 5.0, s: 5.0, m: 5.0, l: 5.0, xl: 5.0, xxl: 5.0 },
    ],
    parts: [
      { id: 'p-sw-01', name: 'Front Knitted Panel with Armhole Narrowing', category: 'Body Shell', fabricComponent: '7GG Lambswool/Nylon 420 GSM', fabricGsm: 420, patternLengthCm: 71, patternWidthCm: 58, seamAllowanceCm: 1.2, hemAllowanceCm: 0.0, quantity: 1, cuttingWastagePct: 3.5, notes: 'Fully-fashioned panel with 2x2 linked hem' },
      { id: 'p-sw-02', name: 'Back Knitted Panel', category: 'Body Shell', fabricComponent: '7GG Lambswool/Nylon 420 GSM', fabricGsm: 420, patternLengthCm: 71, patternWidthCm: 58, seamAllowanceCm: 1.2, hemAllowanceCm: 0.0, quantity: 1, cuttingWastagePct: 3.5, notes: 'Linked back panel with shoulder slope' },
      { id: 'p-sw-03', name: 'Shaped Sleeves (Pair)', category: 'Sleeves', fabricComponent: '7GG Lambswool/Nylon 420 GSM', fabricGsm: 420, patternLengthCm: 65, patternWidthCm: 24, seamAllowanceCm: 1.2, hemAllowanceCm: 0.0, quantity: 2, cuttingWastagePct: 4.0, notes: 'Graded fashioning marks on sleeve cap' },
      { id: 'p-sw-04', name: '1x1 Heavy Mock Neck Collar Trim', category: 'Rib & Collar', fabricComponent: '1x1 Lambswool Neck Rib 440 GSM', fabricGsm: 440, patternLengthCm: 46, patternWidthCm: 7.0, seamAllowanceCm: 1.0, hemAllowanceCm: 0.0, quantity: 1, cuttingWastagePct: 4.5, notes: 'Circular linked collar with spandex yarn' },
      { id: 'p-sw-05', name: 'Linking Yarn & Selvedge Waste Allowance', category: 'Hood & Facing', fabricComponent: 'Lambswool Linking Yarn 2/16 Nm', fabricGsm: 420, patternLengthCm: 20, patternWidthCm: 10, seamAllowanceCm: 0.5, hemAllowanceCm: 0.0, quantity: 1, cuttingWastagePct: 5.0, notes: 'Linking thread yarn consumption allowance' },
    ],
  },

  // 6. Chinos & Trousers (Woven)
  {
    id: 'chino',
    styleNumber: 'GF-2026-CH05',
    styleName: 'Stretch Cotton Twill Slim Chino Trouser',
    buyerName: 'Next / Marks & Spencer',
    category: 'Woven',
    productCategory: 'Pants, Chinos & Trousers (Woven)',
    fabricType: '98% Cotton / 2% Elastane Compact Twill',
    composition: '98% BCI Cotton / 2% Spandex',
    cuttableWidthInches: 58,
    gsm: 260,
    shrinkageLengthPct: -2.5,
    shrinkageWidthPct: -1.5,
    layDirection: 'One-Way (Nap / Print Directional)',
    bundleRatio: { XS: 1, S: 2, M: 3, L: 3, XL: 2, XXL: 1 },
    orderQuantity: 18000,
    sampleFileName: 'Next_Menswear_Chino_Spec_Chart.xlsx',
    specs: [
      { code: 'POM-01', description: '1/2 Waistband Width (Relaxed)', tol: 0.8, xs: 38.0, s: 40.5, m: 43.0, l: 45.5, xl: 48.0, xxl: 51.0 },
      { code: 'POM-02', description: 'Inseam Length (Crotch to hem)', tol: 1.0, xs: 78.0, s: 80.0, m: 82.0, l: 82.0, xl: 84.0, xxl: 84.0 },
      { code: 'POM-03', description: 'Outseam Length including waistband', tol: 1.0, xs: 102.0, s: 104.0, m: 106.0, l: 107.0, xl: 109.0, xxl: 110.0 },
      { code: 'POM-04', description: '1/2 Thigh Width (2.5cm below crotch)', tol: 0.5, xs: 29.0, s: 30.5, m: 32.0, l: 33.5, xl: 35.0, xxl: 37.0 },
      { code: 'POM-05', description: 'Leg Opening Width (Half)', tol: 0.5, xs: 16.5, s: 17.0, m: 17.5, l: 18.0, xl: 18.5, xxl: 19.5 },
    ],
    parts: [
      { id: 'p-ch-01', name: 'Front Leg Panels (Pair)', category: 'Body Shell', fabricComponent: 'Cotton Twill 260 GSM', fabricGsm: 260, patternLengthCm: 104, patternWidthCm: 32, seamAllowanceCm: 1.5, hemAllowanceCm: 4.0, quantity: 2, cuttingWastagePct: 5.0, notes: 'Left & Right front legs with slant pocket cutouts' },
      { id: 'p-ch-02', name: 'Back Leg Panels (Pair)', category: 'Body Shell', fabricComponent: 'Cotton Twill 260 GSM', fabricGsm: 260, patternLengthCm: 106, patternWidthCm: 38, seamAllowanceCm: 1.5, hemAllowanceCm: 4.0, quantity: 2, cuttingWastagePct: 5.0, notes: 'Left & Right back legs with seat curve & dart allowances' },
      { id: 'p-ch-03', name: 'Split Curved Waistband (2-Piece)', category: 'Cuffs & Hem', fabricComponent: 'Cotton Twill 260 GSM + Interlining', fabricGsm: 260, patternLengthCm: 94, patternWidthCm: 6.0, seamAllowanceCm: 1.0, hemAllowanceCm: 0.0, quantity: 2, cuttingWastagePct: 5.5, notes: 'Two-piece contoured waistband with stretch interlining' },
      { id: 'p-ch-04', name: 'Slanted Front Pocket Bags (Pair)', category: 'Pockets', fabricComponent: 'TC Poplin Pocketing 115 GSM (65/35 TC)', fabricGsm: 115, patternLengthCm: 32, patternWidthCm: 18, seamAllowanceCm: 1.0, hemAllowanceCm: 0.0, quantity: 2, cuttingWastagePct: 5.0, notes: 'Heavy duty combed TC poplin pocket bags' },
      { id: 'p-ch-05', name: 'Rear Double-Welt Pockets (Pair)', category: 'Pockets', fabricComponent: 'Cotton Twill 260 GSM', fabricGsm: 260, patternLengthCm: 20, patternWidthCm: 18, seamAllowanceCm: 1.0, hemAllowanceCm: 0.0, quantity: 2, cuttingWastagePct: 6.0, notes: 'Back jet welts, pocket bearer & pocket facings' },
      { id: 'p-ch-06', name: 'Fly Shield & Zipper Facing', category: 'Hood & Facing', fabricComponent: 'Cotton Twill 260 GSM', fabricGsm: 260, patternLengthCm: 22, patternWidthCm: 6.0, seamAllowanceCm: 1.0, hemAllowanceCm: 0.0, quantity: 2, cuttingWastagePct: 5.0, notes: 'Internal zipper protective fly shield' },
      { id: 'p-ch-07', name: 'Belt Loops Continuous Strip (6 Loops)', category: 'Cuffs & Hem', fabricComponent: 'Cotton Twill 260 GSM', fabricGsm: 260, patternLengthCm: 60, patternWidthCm: 3.5, seamAllowanceCm: 0.5, hemAllowanceCm: 0.0, quantity: 1, cuttingWastagePct: 5.0, notes: 'Folder-folded strip cut into 6 bar-tacked loops' },
    ],
  },
  cargoPreset,

  // 7. Denim Jeans (Denim / Woven)
  {
    id: 'denim_jeans',
    styleNumber: 'GF-2026-JN12',
    styleName: '13.5 oz Ring-Spun Selvedge 5-Pocket Denim Jeans',
    buyerName: "Levi Strauss & Co. / Wrangler",
    category: 'Woven',
    productCategory: 'Denim Jeans & 5-Pocket Pants (Denim)',
    fabricType: '3/1 Right-Hand Ring-Spun Indigo Denim',
    composition: '99% BCI Cotton / 1% Roica Elastane (13.5 oz)',
    cuttableWidthInches: 58,
    gsm: 458,
    shrinkageLengthPct: -3.5,
    shrinkageWidthPct: -2.0,
    layDirection: 'One-Way (Nap / Print Directional)',
    bundleRatio: { XS: 1, S: 2, M: 3, L: 3, XL: 2, XXL: 1 },
    orderQuantity: 25000,
    sampleFileName: 'Levis_5Pocket_Denim_Jeans_Spec.xlsx',
    specs: [
      { code: 'POM-01', description: '1/2 Waistband Width Across Top Edge', tol: 0.8, xs: 39.0, s: 41.5, m: 44.0, l: 46.5, xl: 49.0, xxl: 52.0 },
      { code: 'POM-02', description: 'Inseam Length (Crotch point to leg hem)', tol: 1.0, xs: 78.0, s: 80.0, m: 82.0, l: 82.0, xl: 84.0, xxl: 84.0 },
      { code: 'POM-03', description: '1/2 Hip Width (18cm below waistband)', tol: 0.8, xs: 49.0, s: 51.5, m: 54.0, l: 56.5, xl: 59.0, xxl: 62.0 },
      { code: 'POM-04', description: 'Front Rise including waistband', tol: 0.5, xs: 26.0, s: 27.0, m: 28.0, l: 29.0, xl: 30.5, xxl: 32.0 },
      { code: 'POM-05', description: 'Back Rise including waistband', tol: 0.8, xs: 37.0, s: 38.0, m: 39.0, l: 40.5, xl: 42.0, xxl: 43.5 },
      { code: 'POM-06', description: 'Leg Opening Width (Half)', tol: 0.5, xs: 18.0, s: 18.5, m: 19.0, l: 19.5, xl: 20.0, xxl: 21.0 },
    ],
    parts: [
      { id: 'p-dn-01', name: 'Front Leg Panels (Pair)', category: 'Body Shell', fabricComponent: '13.5 oz Indigo Denim 458 GSM', fabricGsm: 458, patternLengthCm: 104, patternWidthCm: 32, seamAllowanceCm: 1.5, hemAllowanceCm: 2.5, quantity: 2, cuttingWastagePct: 5.5, notes: 'Scoop pocket curve with coin pocket notch' },
      { id: 'p-dn-02', name: 'Back Leg Panels (Pair)', category: 'Body Shell', fabricComponent: '13.5 oz Indigo Denim 458 GSM', fabricGsm: 458, patternLengthCm: 106, patternWidthCm: 38, seamAllowanceCm: 1.5, hemAllowanceCm: 2.5, quantity: 2, cuttingWastagePct: 5.5, notes: 'Back panels with curved yoke attachment' },
      { id: 'p-dn-03', name: 'Back Yoke Panels (Pair)', category: 'Body Shell', fabricComponent: '13.5 oz Indigo Denim 458 GSM', fabricGsm: 458, patternLengthCm: 14, patternWidthCm: 36, seamAllowanceCm: 1.5, hemAllowanceCm: 0.0, quantity: 2, cuttingWastagePct: 6.0, notes: 'Double-needle felled back yoke pieces' },
      { id: 'p-dn-04', name: 'One-Piece Continuous Curved Waistband', category: 'Cuffs & Hem', fabricComponent: '13.5 oz Indigo Denim 458 GSM', fabricGsm: 458, patternLengthCm: 96, patternWidthCm: 9.0, seamAllowanceCm: 1.0, hemAllowanceCm: 0.0, quantity: 1, cuttingWastagePct: 5.0, notes: 'Chain-stitched waistband with interlining' },
      { id: 'p-dn-05', name: 'Back Spade Pockets (Pair)', category: 'Pockets', fabricComponent: '13.5 oz Indigo Denim 458 GSM', fabricGsm: 458, patternLengthCm: 18, patternWidthCm: 16, seamAllowanceCm: 1.2, hemAllowanceCm: 2.5, quantity: 2, cuttingWastagePct: 6.5, notes: 'Arcuate embroidered back spade pockets' },
      { id: 'p-dn-06', name: 'Heavy Twill Front Pocket Bags (Pair)', category: 'Pockets', fabricComponent: '100% Cotton Herringbone Twill 145 GSM', fabricGsm: 145, patternLengthCm: 32, patternWidthCm: 22, seamAllowanceCm: 1.0, hemAllowanceCm: 0.0, quantity: 2, cuttingWastagePct: 5.0, notes: 'Heavy duty pocketing with buyer stamp' },
      { id: 'p-dn-07', name: 'Coin Pocket & Pocket Bearer Facings', category: 'Pockets', fabricComponent: '13.5 oz Indigo Denim 458 GSM', fabricGsm: 458, patternLengthCm: 12, patternWidthCm: 9.0, seamAllowanceCm: 1.0, hemAllowanceCm: 1.5, quantity: 1, cuttingWastagePct: 6.0, notes: 'Watch/coin pocket placed on right scoop' },
      { id: 'p-dn-08', name: 'Fly Shield, Button Fly Facings & Belt Loops', category: 'Hood & Facing', fabricComponent: '13.5 oz Indigo Denim 458 GSM', fabricGsm: 458, patternLengthCm: 70, patternWidthCm: 6.0, seamAllowanceCm: 1.0, hemAllowanceCm: 0.0, quantity: 2, cuttingWastagePct: 6.0, notes: 'Fly parts and 5 bar-tacked belt loops' },
    ],
  },

  // 8. Shorts & Bermuda (Knit/Woven)
  {
    id: 'shorts',
    styleNumber: 'GF-2026-SH04',
    styleName: 'French Terry Active Resort Drawstring Shorts',
    buyerName: 'Gymshark / Lululemon',
    category: 'Knit',
    productCategory: 'Shorts & Bermuda Bottoms (Knit/Woven)',
    fabricType: 'Diagonal Cotton French Terry',
    composition: '100% Ring-Spun Combed Cotton',
    cuttableWidthInches: 62,
    gsm: 320,
    shrinkageLengthPct: -3.0,
    shrinkageWidthPct: -2.0,
    layDirection: 'Two-Way (Symmetrical / Interlocking)',
    bundleRatio: { XS: 1, S: 2, M: 3, L: 3, XL: 2, XXL: 1 },
    orderQuantity: 14000,
    sampleFileName: 'Gymshark_Active_Shorts_Spec.xlsx',
    specs: [
      { code: 'POM-01', description: '1/2 Waistband Width (Relaxed)', tol: 0.8, xs: 36.0, s: 38.5, m: 41.0, l: 43.5, xl: 46.5, xxl: 49.5 },
      { code: 'POM-02', description: 'Inseam Length (Crotch to hem)', tol: 0.5, xs: 17.0, s: 18.0, m: 19.0, l: 20.0, xl: 21.0, xxl: 22.0 },
      { code: 'POM-03', description: 'Outseam Length including waistband', tol: 1.0, xs: 44.0, s: 46.0, m: 48.0, l: 50.0, xl: 52.0, xxl: 54.0 },
      { code: 'POM-04', description: '1/2 Leg Opening Width', tol: 0.5, xs: 28.0, s: 29.5, m: 31.0, l: 32.5, xl: 34.0, xxl: 36.0 },
    ],
    parts: [
      { id: 'p-sh-01', name: 'Front Leg Panels (Pair)', category: 'Body Shell', fabricComponent: 'French Terry 320 GSM', fabricGsm: 320, patternLengthCm: 48, patternWidthCm: 34, seamAllowanceCm: 1.0, hemAllowanceCm: 2.5, quantity: 2, cuttingWastagePct: 5.0, notes: 'Front panels with slash pocket opening' },
      { id: 'p-sh-02', name: 'Back Leg Panels (Pair)', category: 'Body Shell', fabricComponent: 'French Terry 320 GSM', fabricGsm: 320, patternLengthCm: 50, patternWidthCm: 38, seamAllowanceCm: 1.0, hemAllowanceCm: 2.5, quantity: 2, cuttingWastagePct: 5.0, notes: 'Back seat curves with yoke seam' },
      { id: 'p-sh-03', name: 'Ribbed Elastic Waistband with Eyelets', category: 'Cuffs & Hem', fabricComponent: '2x2 Cotton Rib 380 GSM', fabricGsm: 380, patternLengthCm: 90, patternWidthCm: 10.0, seamAllowanceCm: 1.0, hemAllowanceCm: 0.0, quantity: 1, cuttingWastagePct: 5.0, notes: 'Folded rib waistband containing 4cm elastic' },
      { id: 'p-sh-04', name: 'Side Slash Pocket Bags (Pair)', category: 'Pockets', fabricComponent: 'Single Jersey 160 GSM', fabricGsm: 160, patternLengthCm: 28, patternWidthCm: 18, seamAllowanceCm: 1.0, hemAllowanceCm: 0.0, quantity: 2, cuttingWastagePct: 5.0, notes: 'Lightweight jersey pocketing' },
      { id: 'p-sh-05', name: 'Rear Patch Pocket', category: 'Pockets', fabricComponent: 'French Terry 320 GSM', fabricGsm: 320, patternLengthCm: 15, patternWidthCm: 13, seamAllowanceCm: 1.0, hemAllowanceCm: 2.0, quantity: 1, cuttingWastagePct: 6.0, notes: 'Single back right pocket with bar-tack' },
    ],
  },

  // 9. Technical Utility Parka (Outerwear)
  {
    id: 'parka',
    styleNumber: 'GF-2026-JK01',
    styleName: 'Technical 3-Layer Bonded Utility Parka',
    buyerName: 'Target Outerwear / Jack & Jones',
    category: 'Woven',
    productCategory: 'Jackets, Parkas & Outerwear (Outerwear)',
    fabricType: '3-Layer Bonded Softshell with TPU Membrane',
    composition: '100% Recycled Polyester Outer / TPU / Microfleece',
    cuttableWidthInches: 58,
    gsm: 290,
    shrinkageLengthPct: -1.5,
    shrinkageWidthPct: -1.0,
    layDirection: 'One-Way (Nap / Print Directional)',
    bundleRatio: { XS: 1, S: 2, M: 3, L: 3, XL: 2, XXL: 1 },
    orderQuantity: 8000,
    sampleFileName: 'Target_Outerwear_Parka_POM_Chart.xlsx',
    specs: [
      { code: 'POM-01', description: '1/2 Chest Width over jacket', tol: 1.5, xs: 58.0, s: 61.0, m: 64.0, l: 67.0, xl: 70.0, xxl: 74.0 },
      { code: 'POM-02', description: 'Center Back Length from collar', tol: 1.5, xs: 82.0, s: 84.0, m: 86.0, l: 88.0, xl: 90.0, xxl: 92.0 },
      { code: 'POM-03', description: 'Sleeve Length from neck to cuff', tol: 1.0, xs: 80.0, s: 82.0, m: 84.0, l: 86.0, xl: 88.0, xxl: 90.0 },
      { code: 'POM-04', description: 'Bottom Sweep Width Straight', tol: 1.5, xs: 57.0, s: 60.0, m: 63.0, l: 66.0, xl: 69.0, xxl: 73.0 },
    ],
    parts: [
      { id: 'p-pk-01', name: 'Front Left Bodice (with zip facing)', category: 'Body Shell', fabricComponent: '3-Layer Bonded Softshell 290 GSM', fabricGsm: 290, patternLengthCm: 82, patternWidthCm: 32, seamAllowanceCm: 1.5, hemAllowanceCm: 3.0, quantity: 1, cuttingWastagePct: 5.0, notes: 'Front left panel with internal waterproof seam tape' },
      { id: 'p-pk-02', name: 'Front Right Bodice', category: 'Body Shell', fabricComponent: '3-Layer Bonded Softshell 290 GSM', fabricGsm: 290, patternLengthCm: 82, patternWidthCm: 32, seamAllowanceCm: 1.5, hemAllowanceCm: 3.0, quantity: 1, cuttingWastagePct: 5.0, notes: 'Front right panel with storm flap overlap' },
      { id: 'p-pk-03', name: 'Back Bodice Panel', category: 'Body Shell', fabricComponent: '3-Layer Bonded Softshell 290 GSM', fabricGsm: 290, patternLengthCm: 86, patternWidthCm: 64, seamAllowanceCm: 1.5, hemAllowanceCm: 3.0, quantity: 1, cuttingWastagePct: 5.0, notes: 'Full back panel with fishtail bottom hem' },
      { id: 'p-pk-04', name: 'Articulated Sleeves (Pair)', category: 'Sleeves', fabricComponent: '3-Layer Bonded Softshell 290 GSM', fabricGsm: 290, patternLengthCm: 68, patternWidthCm: 26, seamAllowanceCm: 1.5, hemAllowanceCm: 2.5, quantity: 2, cuttingWastagePct: 5.5, notes: 'Ergonomic elbow darted articulated sleeves' },
      { id: 'p-pk-05', name: '3-Piece Storm Hood Panels', category: 'Hood & Facing', fabricComponent: '3-Layer Bonded Softshell 290 GSM', fabricGsm: 290, patternLengthCm: 38, patternWidthCm: 32, seamAllowanceCm: 1.5, hemAllowanceCm: 2.5, quantity: 3, cuttingWastagePct: 6.5, notes: 'Two sides and one center hood gusset strip' },
      { id: 'p-pk-06', name: 'Bellows Cargo Pockets (Pair)', category: 'Pockets', fabricComponent: '3-Layer Bonded Softshell 290 GSM', fabricGsm: 290, patternLengthCm: 22, patternWidthCm: 18, seamAllowanceCm: 1.5, hemAllowanceCm: 2.0, quantity: 2, cuttingWastagePct: 6.0, notes: '3D expandable cargo pockets with drainage eyelets' },
      { id: 'p-pk-07', name: 'Double Storm Flap Shield', category: 'Hood & Facing', fabricComponent: '3-Layer Bonded Softshell 290 GSM', fabricGsm: 290, patternLengthCm: 78, patternWidthCm: 6.0, seamAllowanceCm: 1.0, hemAllowanceCm: 0.0, quantity: 2, cuttingWastagePct: 5.0, notes: 'Front closure windbreaker storm flap with snaps' },
    ],
  },

  // 10. Dresses & Skirts (Woven/Knit)
  {
    id: 'dress',
    styleNumber: 'GF-2026-DR06',
    styleName: 'Tiered Midi Flounce Dress with Pockets',
    buyerName: 'Anthropologie / ASOS',
    category: 'Woven',
    productCategory: 'Dresses, Kaftans & Skirts (Woven/Knit)',
    fabricType: 'Lenzing Ecovero Viscose Modal Crepe',
    composition: '100% EcoVero Viscose (120 GSM)',
    cuttableWidthInches: 56,
    gsm: 120,
    shrinkageLengthPct: -3.0,
    shrinkageWidthPct: -2.0,
    layDirection: 'One-Way (Nap / Print Directional)',
    bundleRatio: { XS: 1, S: 2, M: 3, L: 3, XL: 2, XXL: 1 },
    orderQuantity: 10000,
    sampleFileName: 'Anthropologie_Midi_Dress_Spec.xlsx',
    specs: [
      { code: 'POM-01', description: '1/2 Bust Width (Across gathered apex)', tol: 1.0, xs: 44.0, s: 46.5, m: 49.0, l: 52.0, xl: 55.5, xxl: 59.0 },
      { code: 'POM-02', description: 'Total Garment Length from HPS', tol: 1.5, xs: 114.0, s: 116.0, m: 118.0, l: 120.0, xl: 122.0, xxl: 124.0 },
      { code: 'POM-03', description: 'Empire Waist Seam Circumference', tol: 0.8, xs: 38.0, s: 40.5, m: 43.0, l: 46.0, xl: 49.5, xxl: 53.0 },
      { code: 'POM-04', description: 'Tier 1 Gathered Skirt Length', tol: 1.0, xs: 36.0, s: 36.0, m: 37.0, l: 37.0, xl: 38.0, xxl: 38.0 },
      { code: 'POM-05', description: 'Tier 2 Bottom Flounce Sweep (Full)', tol: 2.0, xs: 210.0, s: 220.0, m: 230.0, l: 240.0, xl: 250.0, xxl: 260.0 },
    ],
    parts: [
      { id: 'p-dr-01', name: 'Front Bodice with V-Neck Dart', category: 'Body Shell', fabricComponent: 'Viscose Modal Crepe 120 GSM', fabricGsm: 120, patternLengthCm: 38, patternWidthCm: 49, seamAllowanceCm: 1.2, hemAllowanceCm: 0.0, quantity: 1, cuttingWastagePct: 5.0, notes: 'Fitted empire front bodice' },
      { id: 'p-dr-02', name: 'Back Bodice with Smocking Panel', category: 'Body Shell', fabricComponent: 'Viscose Modal Crepe 120 GSM', fabricGsm: 120, patternLengthCm: 38, patternWidthCm: 49, seamAllowanceCm: 1.2, hemAllowanceCm: 0.0, quantity: 1, cuttingWastagePct: 5.0, notes: 'Elastic shirred stretch back panel' },
      { id: 'p-dr-03', name: 'Tier 1 Upper Skirt Gathered Panels', category: 'Body Shell', fabricComponent: 'Viscose Modal Crepe 120 GSM', fabricGsm: 120, patternLengthCm: 37, patternWidthCm: 75, seamAllowanceCm: 1.2, hemAllowanceCm: 0.0, quantity: 2, cuttingWastagePct: 5.5, notes: 'Front and back 1.6x gather ratio' },
      { id: 'p-dr-04', name: 'Tier 2 Bottom Flounce Panels', category: 'Body Shell', fabricComponent: 'Viscose Modal Crepe 120 GSM', fabricGsm: 120, patternLengthCm: 43, patternWidthCm: 115, seamAllowanceCm: 1.2, hemAllowanceCm: 2.0, quantity: 2, cuttingWastagePct: 6.0, notes: 'Voluminous gathered tier 2 flounce' },
      { id: 'p-dr-05', name: 'Puff Short Sleeves with Elastic Cuff (Pair)', category: 'Sleeves', fabricComponent: 'Viscose Modal Crepe 120 GSM', fabricGsm: 120, patternLengthCm: 28, patternWidthCm: 26, seamAllowanceCm: 1.0, hemAllowanceCm: 1.5, quantity: 2, cuttingWastagePct: 5.5, notes: 'Gathered sleeve head and elastic hem' },
      { id: 'p-dr-06', name: 'In-Seam Hidden Side Pockets (Pair)', category: 'Pockets', fabricComponent: 'Viscose Modal Crepe 120 GSM', fabricGsm: 120, patternLengthCm: 24, patternWidthCm: 16, seamAllowanceCm: 1.0, hemAllowanceCm: 0.0, quantity: 2, cuttingWastagePct: 5.0, notes: 'Discreet side seam functional pockets' },
    ],
  },

  // 11. Activewear & Compression Leggings (Active Performance)
  {
    id: 'activewear',
    styleNumber: 'GF-2026-AC11',
    styleName: 'High-Waist 4-Way Stretch Compression Leggings',
    buyerName: 'Sweaty Betty / Alo Yoga',
    category: 'Knit',
    productCategory: 'Activewear, Leggings & Sports Bras (Active)',
    fabricType: 'Interlock 4-Way Stretch Peached Knit',
    composition: '75% Recycled Polyamide (Nylon 6.6) / 25% Spandex',
    cuttableWidthInches: 58,
    gsm: 250,
    shrinkageLengthPct: -2.0,
    shrinkageWidthPct: -1.0,
    layDirection: 'Two-Way (Symmetrical / Interlocking)',
    bundleRatio: { XS: 1, S: 2, M: 3, L: 3, XL: 2, XXL: 1 },
    orderQuantity: 20000,
    sampleFileName: 'AloYoga_Compression_Leggings_Spec.xlsx',
    specs: [
      { code: 'POM-01', description: '1/2 High-Waistband Width (Flat Relaxed)', tol: 0.6, xs: 28.0, s: 30.5, m: 33.0, l: 35.5, xl: 38.0, xxl: 41.0 },
      { code: 'POM-02', description: 'Total Outseam Length from waistband top', tol: 1.0, xs: 88.0, s: 90.0, m: 92.0, l: 94.0, xl: 96.0, xxl: 98.0 },
      { code: 'POM-03', description: 'Inseam Length (Gusset tip to hem)', tol: 0.8, xs: 68.0, s: 69.0, m: 70.0, l: 71.0, xl: 72.0, xxl: 73.0 },
      { code: 'POM-04', description: '1/2 Thigh Width (At crotch level)', tol: 0.5, xs: 23.0, s: 24.5, m: 26.0, l: 27.5, xl: 29.0, xxl: 31.0 },
      { code: 'POM-05', description: 'Ankle Leg Opening Width (Half)', tol: 0.4, xs: 9.5, s: 10.0, m: 10.5, l: 11.0, xl: 11.5, xxl: 12.0 },
    ],
    parts: [
      { id: 'p-ac-01', name: 'Front Leg Panels (Pair)', category: 'Body Shell', fabricComponent: 'Polyamide/Spandex 250 GSM', fabricGsm: 250, patternLengthCm: 80, patternWidthCm: 26, seamAllowanceCm: 0.8, hemAllowanceCm: 1.5, quantity: 2, cuttingWastagePct: 4.5, notes: 'Flatlock stitched front compression panels' },
      { id: 'p-ac-02', name: 'Back Leg Panels (Pair)', category: 'Body Shell', fabricComponent: 'Polyamide/Spandex 250 GSM', fabricGsm: 250, patternLengthCm: 82, patternWidthCm: 28, seamAllowanceCm: 0.8, hemAllowanceCm: 1.5, quantity: 2, cuttingWastagePct: 4.5, notes: 'Curved glute contour seam panels' },
      { id: 'p-ac-03', name: 'Double-Layer Bonded High Waistband', category: 'Cuffs & Hem', fabricComponent: 'Polyamide/Spandex 250 GSM', fabricGsm: 250, patternLengthCm: 70, patternWidthCm: 24.0, seamAllowanceCm: 0.8, hemAllowanceCm: 0.0, quantity: 2, cuttingWastagePct: 5.0, notes: 'Folded no-dig compressive waistband' },
      { id: 'p-ac-04', name: 'Ergonomic Diamond Crotch Gusset', category: 'Hood & Facing', fabricComponent: 'Polyamide/Spandex 250 GSM + CoolMax', fabricGsm: 250, patternLengthCm: 15, patternWidthCm: 8.0, seamAllowanceCm: 0.8, hemAllowanceCm: 0.0, quantity: 1, cuttingWastagePct: 5.5, notes: 'Chafe-free diamond gusset' },
      { id: 'p-ac-05', name: 'Side Drop-in Phone Pocket Panels (Pair)', category: 'Pockets', fabricComponent: 'Polyamide/Spandex 250 GSM', fabricGsm: 250, patternLengthCm: 24, patternWidthCm: 12, seamAllowanceCm: 0.8, hemAllowanceCm: 1.0, quantity: 2, cuttingWastagePct: 5.0, notes: 'External bounce-free thigh phone pockets' },
    ],
  },

  // 12. Kidswear & Babywear (Baby/Kids Knit)
  {
    id: 'kidswear',
    styleNumber: 'GF-2026-KD14',
    styleName: 'GOTS Organic Cotton Baby Long-Sleeve Romper',
    buyerName: 'Carter’s / Mothercare',
    category: 'Knit',
    productCategory: 'Kidswear & Baby Rompers (Baby/Kids)',
    fabricType: 'Ultra-Soft Organic Cotton Interlock',
    composition: '100% GOTS Certified Combed Organic Cotton',
    cuttableWidthInches: 60,
    gsm: 200,
    shrinkageLengthPct: -3.0,
    shrinkageWidthPct: -2.0,
    layDirection: 'Two-Way (Symmetrical / Interlocking)',
    bundleRatio: { '0-3M': 1, '3-6M': 2, '6-9M': 3, '9-12M': 3, '12-18M': 2, '18-24M': 1 },
    orderQuantity: 30000,
    sampleFileName: 'Carters_Baby_Romper_Spec_Chart.xlsx',
    specs: [
      { code: 'POM-01', description: '1/2 Chest Width at Armhole', tol: 0.6, xs: 23.0, s: 24.5, m: 26.0, l: 27.5, xl: 29.0, xxl: 30.5 },
      { code: 'POM-02', description: 'Total Body Length HPS to Crotch Snap', tol: 0.8, xs: 36.0, s: 38.5, m: 41.0, l: 43.5, xl: 46.0, xxl: 48.5 },
      { code: 'POM-03', description: 'Long Sleeve Length from shoulder', tol: 0.5, xs: 20.0, s: 21.5, m: 23.0, l: 24.5, xl: 26.0, xxl: 27.5 },
      { code: 'POM-04', description: 'Neck Opening Envelope Width', tol: 0.4, xs: 13.0, s: 13.5, m: 14.0, l: 14.5, xl: 15.0, xxl: 15.5 },
    ],
    parts: [
      { id: 'p-kd-01', name: 'Front Body with Extended Inseam', category: 'Body Shell', fabricComponent: 'Organic Interlock 200 GSM', fabricGsm: 200, patternLengthCm: 41, patternWidthCm: 26, seamAllowanceCm: 0.8, hemAllowanceCm: 1.0, quantity: 1, cuttingWastagePct: 4.5, notes: 'Front body with envelope neck overlap' },
      { id: 'p-kd-02', name: 'Back Body Panel with Crotch Flap', category: 'Body Shell', fabricComponent: 'Organic Interlock 200 GSM', fabricGsm: 200, patternLengthCm: 43, patternWidthCm: 26, seamAllowanceCm: 0.8, hemAllowanceCm: 1.0, quantity: 1, cuttingWastagePct: 4.5, notes: 'Back body with diaper fullness curve' },
      { id: 'p-kd-03', name: 'Long Sleeves with Foldover Mittens (Pair)', category: 'Sleeves', fabricComponent: 'Organic Interlock 200 GSM', fabricGsm: 200, patternLengthCm: 23, patternWidthCm: 14, seamAllowanceCm: 0.8, hemAllowanceCm: 1.5, quantity: 2, cuttingWastagePct: 5.0, notes: 'Scratch-proof foldover hand mitts' },
      { id: 'p-kd-04', name: '1x1 Organic Cotton Neck & Leg Rib Binding', category: 'Rib & Collar', fabricComponent: '1x1 Organic Cotton Rib 220 GSM', fabricGsm: 220, patternLengthCm: 65, patternWidthCm: 3.5, seamAllowanceCm: 0.6, hemAllowanceCm: 0.0, quantity: 1, cuttingWastagePct: 5.0, notes: 'Nickel-free snap reinforced binding strip' },
    ],
  },

  // 13. Underwear & Boxers (Intimates)
  {
    id: 'underwear',
    styleNumber: 'GF-2026-UW15',
    styleName: 'Micro-Modal Fitted Boxer Brief with Elastic Waist',
    buyerName: 'Calvin Klein / Uniqlo Airism',
    category: 'Knit',
    productCategory: 'Underwear, Boxers & Sleepwear (Intimates)',
    fabricType: 'Featherweight Micro-Modal Spandex Jersey',
    composition: '93% Lenzing Modal / 7% Elastane',
    cuttableWidthInches: 64,
    gsm: 175,
    shrinkageLengthPct: -3.0,
    shrinkageWidthPct: -2.0,
    layDirection: 'Two-Way (Symmetrical / Interlocking)',
    bundleRatio: { XS: 1, S: 2, M: 3, L: 3, XL: 2, XXL: 1 },
    orderQuantity: 40000,
    sampleFileName: 'CK_MicroModal_BoxerBrief_Spec.xlsx',
    specs: [
      { code: 'POM-01', description: '1/2 Waistband Width Across Top', tol: 0.6, xs: 32.0, s: 34.5, m: 37.0, l: 39.5, xl: 42.5, xxl: 45.5 },
      { code: 'POM-02', description: 'Side Seam Length including waistband', tol: 0.8, xs: 28.0, s: 29.0, m: 30.0, l: 31.0, xl: 32.5, xxl: 34.0 },
      { code: 'POM-03', description: 'Inseam Leg Length', tol: 0.5, xs: 9.0, s: 9.5, m: 10.0, l: 10.5, xl: 11.0, xxl: 11.5 },
      { code: 'POM-04', description: '1/2 Leg Opening Width', tol: 0.4, xs: 19.5, s: 20.5, m: 21.5, l: 22.5, xl: 23.5, xxl: 24.5 },
    ],
    parts: [
      { id: 'p-uw-01', name: 'Front Contour Pouch (2-Ply)', category: 'Body Shell', fabricComponent: 'Micro-Modal 175 GSM', fabricGsm: 175, patternLengthCm: 22, patternWidthCm: 16, seamAllowanceCm: 0.8, hemAllowanceCm: 0.0, quantity: 2, cuttingWastagePct: 5.5, notes: 'Dual ergonomic support pouch panels' },
      { id: 'p-uw-02', name: 'Back & Side Seamless Body Shell', category: 'Body Shell', fabricComponent: 'Micro-Modal 175 GSM', fabricGsm: 175, patternLengthCm: 30, patternWidthCm: 56, seamAllowanceCm: 0.8, hemAllowanceCm: 1.5, quantity: 1, cuttingWastagePct: 4.5, notes: 'Continuous one-piece back and side panel' },
      { id: 'p-uw-03', name: 'Breathable Crotch Inseam Gusset', category: 'Hood & Facing', fabricComponent: 'Micro-Modal 175 GSM', fabricGsm: 175, patternLengthCm: 18, patternWidthCm: 9.0, seamAllowanceCm: 0.8, hemAllowanceCm: 0.0, quantity: 1, cuttingWastagePct: 5.0, notes: 'Anti-ride-up double layer inseam gusset' },
      { id: 'p-uw-04', name: 'Jacquard Logo Plush Elastic Waistband', category: 'Cuffs & Hem', fabricComponent: 'Brushed Microfiber Jacquard Elastic', fabricGsm: 280, patternLengthCm: 76, patternWidthCm: 3.8, seamAllowanceCm: 0.8, hemAllowanceCm: 0.0, quantity: 1, cuttingWastagePct: 3.5, notes: 'Non-roll custom woven logo elastic band' },
    ],
  },
];

export class PartConsumptionEngine {
  /**
   * Calculates precise fabric consumption for a single garment part
   */
  calculatePartConsumption(
    part: GarmentPart,
    shrinkageLengthPct: number,
    shrinkageWidthPct: number,
    cuttableWidthInches: number
  ): PartConsumptionCalculated {
    const lengthShrinkFactor = 1 + Math.abs(shrinkageLengthPct) / 100;
    const widthShrinkFactor = 1 + Math.abs(shrinkageWidthPct) / 100;

    const grossLengthCm =
      (part.patternLengthCm + part.seamAllowanceCm * 2 + part.hemAllowanceCm) * lengthShrinkFactor;
    const grossWidthCm =
      (part.patternWidthCm + part.seamAllowanceCm * 2) * widthShrinkFactor;

    // Formula: (GrossLength_cm * GrossWidth_cm * Quantity * GSM) / 10,000
    const areaSqMPerGarment = ((grossLengthCm * grossWidthCm) / 10000) * part.quantity;
    const netWeightGrams = areaSqMPerGarment * part.fabricGsm;

    // Gross Weight with Cutting Wastage & Selvedge Allowance
    const grossWeightGrams = netWeightGrams * (1 + part.cuttingWastagePct / 100);

    const consumptionKgPerPc = grossWeightGrams / 1000;
    const consumptionKgPerDoz = consumptionKgPerPc * 12;

    const cuttableWidthMeters = Math.max(1.0, cuttableWidthInches * 0.0254);
    const yardsFactor = cuttableWidthMeters * part.fabricGsm * 0.9144;
    const wovenYardsPerDoz = yardsFactor > 0 ? (consumptionKgPerDoz * 1000) / yardsFactor : 0;
    const wovenYardsPerPc = wovenYardsPerDoz / 12;

    return {
      part,
      grossLengthCm: Math.round(grossLengthCm * 10) / 10,
      grossWidthCm: Math.round(grossWidthCm * 10) / 10,
      netWeightGrams: Math.round(netWeightGrams * 100) / 100,
      grossWeightGrams: Math.round(grossWeightGrams * 100) / 100,
      consumptionKgPerDoz: Math.round(consumptionKgPerDoz * 1000) / 1000,
      consumptionKgPerPc: Math.round(consumptionKgPerPc * 10000) / 10000,
      wovenYardsPerDoz: Math.round(wovenYardsPerDoz * 100) / 100,
      wovenYardsPerPc: Math.round(wovenYardsPerPc * 1000) / 1000,
      sharePct: 0,
    };
  }

  /**
   * Calculates complete style-wise all-part fabric consumption summary
   */
  calculateGarmentConsumption(
    styleNumber: string,
    garmentName: string,
    parts: GarmentPart[],
    shrinkageLengthPct: number,
    shrinkageWidthPct: number,
    cuttableWidthInches: number,
    orderQuantity: number = 24000
  ): GarmentConsumptionSummary {
    const itemized = parts.map((p) =>
      this.calculatePartConsumption(p, shrinkageLengthPct, shrinkageWidthPct, cuttableWidthInches)
    );

    const totalNetWeightGrams = itemized.reduce((sum, item) => sum + item.netWeightGrams, 0);
    const totalGrossWeightGrams = itemized.reduce((sum, item) => sum + item.grossWeightGrams, 0);

    const effectiveWastagePct =
      totalNetWeightGrams > 0
        ? ((totalGrossWeightGrams - totalNetWeightGrams) / totalNetWeightGrams) * 100
        : 5.0;

    const consumptionKgPerPc = totalGrossWeightGrams / 1000;
    const consumptionKgPerDoz = consumptionKgPerPc * 12;

    const wovenYardsPerDoz = itemized.reduce((sum, item) => sum + item.wovenYardsPerDoz, 0);
    const wovenYardsPerPc = wovenYardsPerDoz / 12;

    const itemizedWithShare = itemized.map((item) => ({
      ...item,
      sharePct:
        totalGrossWeightGrams > 0
          ? Math.round((item.grossWeightGrams / totalGrossWeightGrams) * 1000) / 10
          : 0,
    }));

    const componentMap: Record<string, { totalGrossGrams: number; componentName: string }> = {};
    itemizedWithShare.forEach((item) => {
      const comp = item.part.fabricComponent || 'Self Fabric';
      if (!componentMap[comp]) {
        componentMap[comp] = { componentName: comp, totalGrossGrams: 0 };
      }
      componentMap[comp].totalGrossGrams += item.grossWeightGrams;
    });

    const componentBreakdown = Object.values(componentMap).map((c) => {
      const compKgPerPc = c.totalGrossGrams / 1000;
      const compKgPerDoz = compKgPerPc * 12;
      return {
        componentName: c.componentName,
        totalGrossGrams: Math.round(c.totalGrossGrams * 10) / 10,
        consumptionKgPerDoz: Math.round(compKgPerDoz * 1000) / 1000,
        bulkBookingKg: Math.round(compKgPerPc * orderQuantity),
        sharePct:
          totalGrossWeightGrams > 0
            ? Math.round((c.totalGrossGrams / totalGrossWeightGrams) * 1000) / 10
            : 0,
      };
    });

    const bulkKnitBookingKg = Math.round(consumptionKgPerPc * orderQuantity);
    const bulkWovenBookingYards = Math.round(wovenYardsPerPc * orderQuantity);

    return {
      styleNumber,
      garmentName,
      totalNetWeightGrams: Math.round(totalNetWeightGrams * 10) / 10,
      totalGrossWeightGrams: Math.round(totalGrossWeightGrams * 10) / 10,
      effectiveWastagePct: Math.round(effectiveWastagePct * 10) / 10,
      consumptionKgPerDoz: Math.round(consumptionKgPerDoz * 1000) / 1000,
      consumptionKgPerPc: Math.round(consumptionKgPerPc * 10000) / 10000,
      wovenYardsPerDoz: Math.round(wovenYardsPerDoz * 100) / 100,
      wovenYardsPerPc: Math.round(wovenYardsPerPc * 1000) / 1000,
      orderQuantity,
      bulkKnitBookingKg,
      bulkWovenBookingYards,
      componentBreakdown,
      itemizedParts: itemizedWithShare,
    };
  }

  /**
   * Updates part dimensions dynamically based on parsed POM measurements
   */
  syncPartsWithPoms(parts: GarmentPart[], poms: PomSpec[]): GarmentPart[] {
    if (parts.length && parts.every(part => part.id.startsWith('cg01-'))) {
      const dimensions = cargoParts(poms);
      return parts.map(part => {
        const match = dimensions.find(item => item.id === part.id);
        return match ? { ...part, patternLengthCm: match.patternLengthCm, patternWidthCm: match.patternWidthCm,
          ...(part.category === 'Body Shell' ? { hemAllowanceCm: match.hemAllowanceCm } : {}) } : part;
      });
    }
    const bodyLenPom = poms.find((p) => p.code === 'POM-02' || p.description.toLowerCase().includes('length') || p.description.toLowerCase().includes('inseam'));
    const chestPom = poms.find((p) => p.code === 'POM-01' || p.description.toLowerCase().includes('chest') || p.description.toLowerCase().includes('waist') || p.description.toLowerCase().includes('bust'));
    const sleevePom = poms.find((p) => p.code === 'POM-04' || p.code === 'POM-05' || p.description.toLowerCase().includes('sleeve'));
    const neckPom = poms.find((p) => p.code === 'POM-07' || p.description.toLowerCase().includes('neck') || p.description.toLowerCase().includes('collar'));

    return parts.map((part) => {
      const lower = part.name.toLowerCase();
      let updatedLength = part.patternLengthCm;
      let updatedWidth = part.patternWidthCm;

      if (lower.includes('body') || lower.includes('bodice') || lower.includes('front') || lower.includes('back') || lower.includes('leg')) {
        if (bodyLenPom && bodyLenPom.m > 0) {
          updatedLength = bodyLenPom.m;
        }
        if (chestPom && chestPom.m > 0) {
          updatedWidth = Math.round(chestPom.m * (lower.includes('leg') ? 0.6 : 1.0));
        }
      } else if (lower.includes('sleeve')) {
        if (sleevePom && sleevePom.m > 0) {
          updatedLength = sleevePom.m;
        }
      } else if (lower.includes('neck') || lower.includes('collar')) {
        if (neckPom && neckPom.m > 0) {
          updatedLength = neckPom.m * 2 + 2;
        }
      }

      return {
        ...part,
        patternLengthCm: updatedLength,
        patternWidthCm: updatedWidth,
      };
    });
  }

  /**
   * Algorithmic AI-based Part Deduction for all product types when running local or offline fallback
   */
  generateAiGarmentParts(
    productCategory: string,
    styleName: string,
    poms: PomSpec[],
    fabrication: { gsm: number; fabricType: string }
  ): { parts: GarmentPart[]; detectedSilhouette: string; markerEfficiencyRecommendation: string; cuttingRoomGuidance: string; fabricCostOptimizationTips: string } {
    const preset = STYLE_PRESETS.find(
      (p) =>
        p.productCategory.toLowerCase() === productCategory.toLowerCase() ||
        productCategory.toLowerCase().includes(p.category.toLowerCase())
    ) || STYLE_PRESETS[0];

    // Clone parts, calibrate fabric GSM/type from entered fabrication, and sync with actual uploaded POMs
    const clonedParts: GarmentPart[] = JSON.parse(JSON.stringify(preset.parts)).map((part: GarmentPart) => {
      const isRibOrTrim = part.fabricComponent.toLowerCase().includes('rib') || part.category === 'Rib & Collar';
      return {
        ...part,
        fabricGsm: isRibOrTrim
          ? Math.max(fabrication.gsm || part.fabricGsm, part.fabricGsm)
          : fabrication.gsm || part.fabricGsm,
        fabricComponent: isRibOrTrim
          ? part.fabricComponent
          : fabrication.fabricType
            ? `${fabrication.fabricType} (${fabrication.gsm || part.fabricGsm} GSM)`
            : part.fabricComponent,
      };
    });

    const generatedParts = this.syncPartsWithPoms(
      clonedParts,
      poms.length > 0 ? poms : preset.specs
    );

    // Dynamic AI Guidance notes
    const advice = this.getCategoryAiAdvice(productCategory);

    return {
      parts: generatedParts,
      detectedSilhouette: `${productCategory} · ${styleName || preset.styleName}`,
      markerEfficiencyRecommendation: advice.markerEfficiency,
      cuttingRoomGuidance: advice.cuttingGuidance,
      fabricCostOptimizationTips: advice.fabricOptimization,
    };
  }

  getCategoryAiAdvice(productCategory: string): { markerEfficiency: string; cuttingGuidance: string; fabricOptimization: string } {
    const cat = productCategory.toLowerCase();

    if (cat.includes('denim') || cat.includes('jeans')) {
      return {
        markerEfficiency: 'Use 2-way interlocking marker with tilt angle max ±1.5° on back yoke and pocket facings to hit 89.8% marker efficiency on 58" roll.',
        cuttingGuidance: 'Pre-relax 13.5 oz denim rolls on spreading table for 18 hours. Layer max 60 plies with vacuum suction to avoid pattern skew.',
        fabricOptimization: 'Interlock coin pockets and fly facing into waistband drop gaps to save ~0.12 yds/garment.',
      };
    }

    if (cat.includes('sweater') || cat.includes('cardigan')) {
      return {
        markerEfficiency: 'Fully-fashioned automated knitting layout on 7GG/12GG flat knitting beds. Zero cutting scrap on body panels.',
        cuttingGuidance: 'Condition yarn cones at 65% RH. Pre-steam linked neck rib trim before assembly to lock recovery.',
        fabricOptimization: 'Optimize needle bed loop transfer narrowing ratio on raglan armholes to eliminate 4.2% linking waste.',
      };
    }

    if (cat.includes('outerwear') || cat.includes('parka') || cat.includes('jacket')) {
      return {
        markerEfficiency: 'One-way lay required due to TPU membrane grain direction. Nest small bellows pocket components between front body pieces.',
        cuttingGuidance: 'Use tungsten carbide rotary blade cutter with anti-friction silicone spray. Allow 1.5cm seam margins for waterproof taping.',
        fabricOptimization: 'Switch hood lining to 180 GSM tonal micro-mesh to reduce overall jacket shell consumption by 0.35m/pc.',
      };
    }

    if (cat.includes('shirt') || cat.includes('woven')) {
      return {
        markerEfficiency: 'Strict stripe/plaid matching lay if patterned. For solid Oxford/Poplin, two-way nesting achieves 88.5% efficiency.',
        cuttingGuidance: 'Block fuse collar leaves and cuffs prior to die cutting for razor-sharp symmetrical points and zero bubbled seams.',
        fabricOptimization: 'Utilize split 2-piece back yoke to pack in narrow selvedge channels, saving 0.08 yds/doz.',
      };
    }

    if (cat.includes('activewear') || cat.includes('legging')) {
      return {
        markerEfficiency: 'Orient high-power compression stretch axis across the body (warp direction vertical). Target 89.2% marker utilization.',
        cuttingGuidance: 'Tensionless automatic cradle spreading machine mandatory. Rest 24h to avoid post-cut panel retraction.',
        fabricOptimization: 'Nest phone drop-in pockets and diamond crotch gussets inside upper waistband cutaways.',
      };
    }

    // Default Knit / T-Shirt / Polo / Hoodie
    return {
      markerEfficiency: 'Two-way symmetrical nesting on circular cuttable width delivers optimal 90.5%+ efficiency. Interlock sleeves cap-to-cap.',
      cuttingGuidance: 'Allow 24-hour tensionless tubular/open-width relaxation on cutting room tables to eliminate length shrinkage during wash.',
      fabricOptimization: 'Group 1x1 or 2x2 rib components into a dedicated separate rib marker to avoid mixed fabric roll remnants.',
    };
  }

  /**
   * Generates a detailed CSV ledger of the all-part consumption breakdown
   */
  generateConsumptionCsv(
    summary: GarmentConsumptionSummary,
    fabricSpec: { fabricType: string; cuttableWidthInches: number; composition: string }
  ): string {
    const rows: string[] = [
      'ARINA GLOBAL SOURCING CO. · STYLE-WISE ALL-PART FABRIC CONSUMPTION LEDGER',
      `Generated On: ${new Date().toISOString()}`,
      `Style Reference: ${summary.styleNumber} · ${summary.garmentName}`,
      `Fabric Type: ${fabricSpec.fabricType}`,
      `Composition: ${fabricSpec.composition}`,
      `Finished Cuttable Width: ${fabricSpec.cuttableWidthInches} Inches`,
      `Order Quantity: ${summary.orderQuantity.toLocaleString()} Pcs`,
      '',
      '--- OVERALL SUMMARY TOTALS ---',
      `Net Garment Weight: ${summary.totalNetWeightGrams} grams / pc`,
      `Effective Cutting Loss & Wastage: ${summary.effectiveWastagePct}%`,
      `Total Gross Consumption: ${summary.totalGrossWeightGrams} grams / pc`,
      `Knit Consumption (Kg / Dozen): ${summary.consumptionKgPerDoz} kg`,
      `Knit Consumption (Kg / Pc): ${summary.consumptionKgPerPc} kg`,
      `Woven Consumption (Yards / Dozen): ${summary.wovenYardsPerDoz} yds`,
      `Woven Consumption (Yards / Pc): ${summary.wovenYardsPerPc} yds`,
      `Bulk Knit Fabric Booking: ${summary.bulkKnitBookingKg.toLocaleString()} kg`,
      `Bulk Woven Fabric Booking: ${summary.bulkWovenBookingYards.toLocaleString()} yds`,
      '',
      '--- COMPONENT-WISE BREAKDOWN ---',
      'Component,Gross Weight (g/pc),Consumption (Kg/Doz),Order Booking (Kg),Share (%)',
      ...summary.componentBreakdown.map(
        (c) => `"${c.componentName}",${c.totalGrossGrams},${c.consumptionKgPerDoz},${c.bulkBookingKg},${c.sharePct}%`
      ),
      '',
      '--- ITEMIZED ALL-PART CONSUMPTION BREAKDOWN ---',
      'Part Name,Category,Component Fabric,Pattern L(cm),Pattern W(cm),Seam(cm),Hem(cm),Cut L(cm),Cut W(cm),Qty,GSM,Net Wt(g),Wastage(%),Gross Wt(g),Kg/Doz,Yds/Doz,Share(%)',
      ...summary.itemizedParts.map((item) => {
        const p = item.part;
        return `"${p.name}","${p.category}","${p.fabricComponent}",${p.patternLengthCm},${p.patternWidthCm},${p.seamAllowanceCm},${p.hemAllowanceCm},${item.grossLengthCm},${item.grossWidthCm},${p.quantity},${p.fabricGsm},${item.netWeightGrams},${p.cuttingWastagePct}%,${item.grossWeightGrams},${item.consumptionKgPerDoz},${item.wovenYardsPerDoz},${item.sharePct}%`;
      }),
    ];

    return rows.join('\n');
  }
}

export const partConsumptionEngine = new PartConsumptionEngine();
