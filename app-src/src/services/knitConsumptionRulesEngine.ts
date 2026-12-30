import { STANDARD_WASTAGE_PCT } from './wastagePolicy';
export type KnitProductType =
  | 'tshirt'
  | 'polo'
  | 'hoodie'
  | 'sweatshirt'
  | 'joggers'
  | 'shorts'
  | 'dress'
  | 'baby-romper';

export type KnitFabricMode = 'open-width' | 'tubular';

export type KnitFabricGroup =
  | 'Main Body Shell'
  | 'Rib Fabric (1x1 / 2x2)'
  | 'Lining / Pocket Jersey'
  | 'Flat-Knit Collar & Cuff';

export interface KnitConsumptionInputs {
  productType: KnitProductType;
  styleRef: string;
  fabricName: string;
  fabricMode: KnitFabricMode;
  orderQuantityPcs: number;
  // Tops / Dresses / Rompers dimensions (cm)
  bodyLengthCm: number;
  halfChestCm: number;
  halfBottomSweepCm: number;
  sleeveLengthCm: number;
  halfBicepCm: number;
  // Bottoms dimensions (cm)
  outseamCm: number;
  halfHipCm: number;
  halfThighCm: number;
  halfLegOpeningCm: number;
  waistbandHeightCm: number;
  // Hoodie / Polo / Trim geometry (cm)
  hoodHeightCm: number;
  hoodWidthCm: number;
  pocketHeightCm: number;
  pocketWidthCm: number;
  placketLengthCm: number;
  placketWidthCm: number;
  ribTrimHeightCm: number;
  flatKnitTrimGramsPc: number;
  // Fabric & Process allowances
  allowanceCm: number;
  gsm: number;
  ribGsm: number;
  secondaryGsm: number; // Hood lining or Pocket bag jersey GSM
  cuttableWidthInch: number;
  markerEfficiencyPct: number;
  wastagePct: number;
}

export interface KnitPartRow {
  id: string;
  partName: string;
  fabricGroup: KnitFabricGroup;
  formulaNote: string;
  gsm: number;
  netGramsPc: number;
  grossGramsPc: number;
  sharePct: number;
}

export interface KnitGroupSummary {
  fabricGroup: KnitFabricGroup;
  netGramsPc: number;
  grossKgPerPc: number;
  grossKgPerDoz: number;
  bulkBookingKg: number;
  sharePct: number;
}

export interface KnitConsumptionCalculation {
  productType: KnitProductType;
  productLabel: string;
  formulaDisplay: string;
  totalNetGramsPc: number;
  totalGrossGramsPc: number;
  totalKgPerPc: number;
  totalKgPerDoz: number;
  bulkTotalOrderKg: number;
  wastageGramsPc: number;
  effectiveMarkerEfficiencyPct: number;
  parts: KnitPartRow[];
  fabricGroups: KnitGroupSummary[];
}

export interface KnitProductPresetMeta {
  id: KnitProductType;
  label: string;
  shortDesc: string;
  formulaDisplay: string;
  defaults: Partial<KnitConsumptionInputs>;
}

export const KNIT_PRODUCT_PRESETS: KnitProductPresetMeta[] = [
  {
    id: 'tshirt',
    label: 'T-Shirt / Crew & V-Neck Tee',
    shortDesc: 'Single Jersey / Interlock Tee with Sleeves & 1×1 Neck Rib',
    formulaDisplay:
      'Shell: [Body (BL + Allow) × (1/2 Chest + Allow) × 2 + Sleeves] ÷ Marker Eff. × GSM + 1×1 Neck Rib',
    defaults: {
      styleRef: 'AR-KT-7029 (Crew Tee)',
      fabricName: '100% Combed BCI Cotton Single Jersey',
      bodyLengthCm: 72,
      halfChestCm: 54,
      sleeveLengthCm: 22,
      halfBicepCm: 20,
      ribTrimHeightCm: 2.2,
      allowanceCm: 6,
      gsm: 180,
      ribGsm: 220,
      cuttableWidthInch: 60,
      markerEfficiencyPct: 86,
      wastagePct: STANDARD_WASTAGE_PCT['Circular Knit'],
    },
  },
  {
    id: 'polo',
    label: 'Polo Shirt (Pique / Flat-Knit Collar)',
    shortDesc: 'Pique Body & Sleeves + Placket Stay + Flat-Knit Collar & Cuffs',
    formulaDisplay:
      'Shell: [Body + Sleeves + Front Placket] ÷ Marker Eff. × GSM + Flat-Knit Collar & Cuff Grams/Pc',
    defaults: {
      styleRef: 'AR-PL-4102 (Pique Polo)',
      fabricName: '100% Cotton Lacoste / Honeycomb Pique',
      bodyLengthCm: 74,
      halfChestCm: 55,
      sleeveLengthCm: 24,
      halfBicepCm: 21,
      placketLengthCm: 16,
      placketWidthCm: 4,
      flatKnitTrimGramsPc: 42,
      allowanceCm: 6,
      gsm: 220,
      ribGsm: 240,
      cuttableWidthInch: 62,
      markerEfficiencyPct: 85,
      wastagePct: STANDARD_WASTAGE_PCT['Circular Knit'],
    },
  },
  {
    id: 'hoodie',
    label: 'Hoodie / Zip Sweatshirt (Fleece)',
    shortDesc: 'Fleece Body & Sleeves + 2-Ply Hood + Kangaroo Pocket + 2×2 Rib Cuffs/Waistband',
    formulaDisplay:
      'Shell: [Body + Long Sleeves + Pocket] × Fleece GSM + 2-Ply Hood × Hood GSM + 2×2 Rib Waist & Cuffs × Rib GSM',
    defaults: {
      styleRef: 'AR-HD-8810 (Pullover Fleece Hoodie)',
      fabricName: '80/20 Cotton-Poly 3-End Brushed Fleece',
      bodyLengthCm: 73,
      halfChestCm: 59,
      sleeveLengthCm: 64,
      halfBicepCm: 24,
      hoodHeightCm: 36,
      hoodWidthCm: 27,
      pocketHeightCm: 22,
      pocketWidthCm: 36,
      ribTrimHeightCm: 7,
      allowanceCm: 6,
      gsm: 320,
      secondaryGsm: 180, // Single Jersey or Fleece Hood Lining
      ribGsm: 400, // 2x2 Rib
      cuttableWidthInch: 66,
      markerEfficiencyPct: 84,
      wastagePct: STANDARD_WASTAGE_PCT['Circular Knit'],
    },
  },
  {
    id: 'sweatshirt',
    label: 'Crewneck Sweatshirt',
    shortDesc: 'French Terry / Fleece Body & Long Sleeves + 2×2 Rib Collar, Cuffs & Bottom Band',
    formulaDisplay:
      'Shell: [Body + Long Sleeves] ÷ Marker Eff. × Terry GSM + 2×2 Rib (Neck, Cuffs & Hem) × Rib GSM',
    defaults: {
      styleRef: 'AR-SW-6305 (French Terry Crew)',
      fabricName: '100% Organic Cotton Unbrushed French Terry',
      bodyLengthCm: 71,
      halfChestCm: 58,
      sleeveLengthCm: 63,
      halfBicepCm: 23,
      ribTrimHeightCm: 6.5,
      allowanceCm: 6,
      gsm: 300,
      ribGsm: 380,
      cuttableWidthInch: 64,
      markerEfficiencyPct: 85,
      wastagePct: STANDARD_WASTAGE_PCT['Circular Knit'],
    },
  },
  {
    id: 'joggers',
    label: 'Joggers / Sweatpants / Trackpants',
    shortDesc: 'Tapered Front & Back Legs + Waistband Casing + 2×2 Rib Cuffs + Jersey Pocket Bags',
    formulaDisplay:
      'Shell: (Outseam + Allow) × (1/2 Thigh + 1/2 Opening + Allow) × 2 + Waistband + 2×2 Rib Cuffs + 2× Jersey Pocket Bags',
    defaults: {
      styleRef: 'AR-JG-5204 (Tapered Fleece Jogger)',
      fabricName: '80/20 Cotton-Poly Loopback French Terry',
      outseamCm: 102,
      halfHipCm: 54,
      halfThighCm: 32,
      halfLegOpeningCm: 15,
      waistbandHeightCm: 5,
      ribTrimHeightCm: 7,
      pocketHeightCm: 28,
      pocketWidthCm: 18,
      allowanceCm: 6,
      gsm: 300,
      secondaryGsm: 160, // Pocket Bag Single Jersey
      ribGsm: 390,
      cuttableWidthInch: 64,
      markerEfficiencyPct: 84,
      wastagePct: STANDARD_WASTAGE_PCT['Circular Knit'],
    },
  },
  {
    id: 'shorts',
    label: 'Knit Shorts / Bermuda',
    shortDesc: 'Front & Back Short Panels + Elastic Waistband + Lightweight Jersey Pocket Bags',
    formulaDisplay:
      'Shell: (Outseam + Allow) × (1/2 Hip + 1/2 Thigh Avg + Allow) × 2 + Waistband + 2× Jersey Pocket Bags',
    defaults: {
      styleRef: 'AR-SH-3401 (Fleece Walk Shorts)',
      fabricName: '100% Cotton Slub French Terry',
      outseamCm: 48,
      halfHipCm: 54,
      halfThighCm: 33,
      halfLegOpeningCm: 29,
      waistbandHeightCm: 5,
      pocketHeightCm: 26,
      pocketWidthCm: 17,
      allowanceCm: 5,
      gsm: 260,
      secondaryGsm: 155,
      ribGsm: 320,
      cuttableWidthInch: 62,
      markerEfficiencyPct: 87,
      wastagePct: STANDARD_WASTAGE_PCT['Circular Knit'],
    },
  },
  {
    id: 'dress',
    label: 'Knit Dress / Tunic / A-Line',
    shortDesc: 'Flared A-Line Body (Chest-to-Sweep Trapezoid) + Optional Sleeves + Neck/Armhole Binding',
    formulaDisplay:
      'Shell: (HPS Length + Allow) × ((1/2 Chest + 1/2 Bottom Sweep)/2 + Allow) × 2 + Sleeves + Rib Binding',
    defaults: {
      styleRef: 'AR-DR-9108 (Jersey Midi Dress)',
      fabricName: '95/5 Cotton Elastane Single Jersey',
      bodyLengthCm: 108,
      halfChestCm: 47,
      halfBottomSweepCm: 68,
      sleeveLengthCm: 18,
      halfBicepCm: 17,
      ribTrimHeightCm: 2,
      allowanceCm: 5,
      gsm: 200,
      ribGsm: 220,
      cuttableWidthInch: 60,
      markerEfficiencyPct: 82,
      wastagePct: STANDARD_WASTAGE_PCT['Circular Knit'],
    },
  },
  {
    id: 'baby-romper',
    label: 'Baby Romper / Bodysuit',
    shortDesc: 'Torso + Snap Crotch Gusset + Lap Shoulder Overlap + Neck & Leg Rib Binding',
    formulaDisplay:
      'Shell: (Torso + Gusset Allow) × (1/2 Chest + Allow) × 2 + Sleeves + Continuous Neck/Leg Binding × Rib GSM',
    defaults: {
      styleRef: 'AR-BR-1104 (Organic Baby Bodysuit)',
      fabricName: '100% Organic Cotton Interlock',
      bodyLengthCm: 44,
      halfChestCm: 24,
      sleeveLengthCm: 11,
      halfBicepCm: 11,
      ribTrimHeightCm: 2.5,
      allowanceCm: 4,
      gsm: 210,
      ribGsm: 225,
      cuttableWidthInch: 58,
      markerEfficiencyPct: 85,
      wastagePct: STANDARD_WASTAGE_PCT['Circular Knit'],
    },
  },
];

export const DEFAULT_KNIT_INPUTS: KnitConsumptionInputs = {
  productType: 'tshirt',
  styleRef: 'AR-KT-7029 (Crew Tee)',
  fabricName: '100% Combed BCI Cotton Single Jersey',
  fabricMode: 'open-width',
  orderQuantityPcs: 5000,
  bodyLengthCm: 72,
  halfChestCm: 54,
  halfBottomSweepCm: 54,
  sleeveLengthCm: 22,
  halfBicepCm: 20,
  outseamCm: 102,
  halfHipCm: 54,
  halfThighCm: 32,
  halfLegOpeningCm: 15,
  waistbandHeightCm: 5,
  hoodHeightCm: 36,
  hoodWidthCm: 27,
  pocketHeightCm: 22,
  pocketWidthCm: 36,
  placketLengthCm: 16,
  placketWidthCm: 4,
  ribTrimHeightCm: 2.2,
  flatKnitTrimGramsPc: 42,
  allowanceCm: 6,
  gsm: 180,
  ribGsm: 220,
  secondaryGsm: 160,
  cuttableWidthInch: 60,
  markerEfficiencyPct: 86,
  wastagePct: STANDARD_WASTAGE_PCT['Circular Knit'],
};

export function createInputsForKnitProduct(
  productType: KnitProductType,
  prev?: Partial<KnitConsumptionInputs>
): KnitConsumptionInputs {
  const preset =
    KNIT_PRODUCT_PRESETS.find((p) => p.id === productType) || KNIT_PRODUCT_PRESETS[0];
  return {
    ...DEFAULT_KNIT_INPUTS,
    ...(prev
      ? {
          fabricMode: prev.fabricMode ?? DEFAULT_KNIT_INPUTS.fabricMode,
          orderQuantityPcs: prev.orderQuantityPcs ?? DEFAULT_KNIT_INPUTS.orderQuantityPcs,
        }
      : {}),
    ...preset.defaults,
    productType,
  };
}

function areaGrams(areaCm2: number, gsm: number, nestingEfficiencyRatio: number): number {
  const safeEff = Math.max(0.55, Math.min(1, nestingEfficiencyRatio));
  return (areaCm2 / 10000 / safeEff) * gsm;
}

export function calculateKnitProductConsumption(
  inputs: KnitConsumptionInputs
): KnitConsumptionCalculation {
  const preset =
    KNIT_PRODUCT_PRESETS.find((p) => p.id === inputs.productType) || KNIT_PRODUCT_PRESETS[0];

  // Tubular body fabric eliminates open-width side-seam waste on main body width
  const openEff = Math.max(60, Math.min(98, inputs.markerEfficiencyPct)) / 100;
  const bodyEff = inputs.fabricMode === 'tubular' ? Math.min(0.95, openEff + 0.07) : openEff;

  interface RawPart {
    id: string;
    partName: string;
    fabricGroup: KnitFabricGroup;
    formulaNote: string;
    gsm: number;
    netGramsPc: number;
  }

  const rawParts: RawPart[] = [];
  const halfAllow = inputs.allowanceCm * 0.65;

  if (inputs.productType === 'tshirt') {
    const bodyArea =
      (inputs.bodyLengthCm + inputs.allowanceCm) * (inputs.halfChestCm + halfAllow) * 2;
    const sleeveArea =
      inputs.sleeveLengthCm > 0
        ? (inputs.sleeveLengthCm + inputs.allowanceCm) * (inputs.halfBicepCm + 3) * 2 * 2
        : 0;
    const neckCircumferenceCm = Math.max(42, inputs.halfChestCm * 1.12);
    const ribArea = neckCircumferenceCm * (inputs.ribTrimHeightCm * 2 + 2);

    rawParts.push({
      id: 'body',
      partName: 'Front & Back Body (2 Panels)',
      fabricGroup: 'Main Body Shell',
      formulaNote: `(${inputs.bodyLengthCm}+${inputs.allowanceCm}) × (${inputs.halfChestCm}+${halfAllow.toFixed(1)}) × 2 cm`,
      gsm: inputs.gsm,
      netGramsPc: areaGrams(bodyArea, inputs.gsm, bodyEff),
    });
    if (sleeveArea > 0) {
      rawParts.push({
        id: 'sleeves',
        partName: 'Sleeves (1 Pair)',
        fabricGroup: 'Main Body Shell',
        formulaNote: `(${inputs.sleeveLengthCm}+${inputs.allowanceCm}) × (${inputs.halfBicepCm}+3)×2 × 2 cm`,
        gsm: inputs.gsm,
        netGramsPc: areaGrams(sleeveArea, inputs.gsm, openEff),
      });
    }
    rawParts.push({
      id: 'neck-rib',
      partName: '1×1 Neck Rib Binding',
      fabricGroup: 'Rib Fabric (1x1 / 2x2)',
      formulaNote: `${neckCircumferenceCm.toFixed(0)} × ${(inputs.ribTrimHeightCm * 2 + 2).toFixed(1)} cm @ ${inputs.ribGsm} GSM`,
      gsm: inputs.ribGsm,
      netGramsPc: areaGrams(ribArea, inputs.ribGsm, 0.92),
    });
  } else if (inputs.productType === 'polo') {
    const bodyArea =
      (inputs.bodyLengthCm + inputs.allowanceCm) * (inputs.halfChestCm + halfAllow) * 2;
    const sleeveArea =
      (inputs.sleeveLengthCm + inputs.allowanceCm) * (inputs.halfBicepCm + 3) * 2 * 2;
    const placketArea =
      (inputs.placketLengthCm + 3) * (inputs.placketWidthCm * 2 + 3) * 2;

    rawParts.push({
      id: 'body',
      partName: 'Pique Front & Back Body',
      fabricGroup: 'Main Body Shell',
      formulaNote: `(${inputs.bodyLengthCm}+${inputs.allowanceCm}) × (${inputs.halfChestCm}+${halfAllow.toFixed(1)}) × 2 cm`,
      gsm: inputs.gsm,
      netGramsPc: areaGrams(bodyArea, inputs.gsm, bodyEff),
    });
    rawParts.push({
      id: 'sleeves',
      partName: 'Short Sleeves (Pair)',
      fabricGroup: 'Main Body Shell',
      formulaNote: `(${inputs.sleeveLengthCm}+${inputs.allowanceCm}) × (${inputs.halfBicepCm}+3)×2 × 2 cm`,
      gsm: inputs.gsm,
      netGramsPc: areaGrams(sleeveArea, inputs.gsm, openEff),
    });
    rawParts.push({
      id: 'placket',
      partName: 'Front Placket & Box Stay (2 Ply)',
      fabricGroup: 'Main Body Shell',
      formulaNote: `(${inputs.placketLengthCm}+3) × (${inputs.placketWidthCm}×2+3) × 2 cm`,
      gsm: inputs.gsm,
      netGramsPc: areaGrams(placketArea, inputs.gsm, 0.9),
    });
    rawParts.push({
      id: 'flat-knit-trim',
      partName: 'Flat-Knit Collar + Sleeve Cuffs (1 Set/Pc)',
      fabricGroup: 'Flat-Knit Collar & Cuff',
      formulaNote: `Direct knitted trim weight: ${inputs.flatKnitTrimGramsPc} g/pc (booked in Pcs/Kg)`,
      gsm: inputs.ribGsm,
      netGramsPc: inputs.flatKnitTrimGramsPc,
    });
  } else if (inputs.productType === 'hoodie') {
    const bodyArea =
      (inputs.bodyLengthCm + inputs.allowanceCm) * (inputs.halfChestCm + halfAllow) * 2;
    const sleeveArea =
      (inputs.sleeveLengthCm + inputs.allowanceCm) * (inputs.halfBicepCm + 3) * 2 * 2;
    const hoodArea = (inputs.hoodHeightCm + 4) * (inputs.hoodWidthCm + 3) * 4; // 2 halves × 2 ply
    const pocketArea = (inputs.pocketHeightCm + 3) * (inputs.pocketWidthCm + 3);
    const waistRibArea = (inputs.halfChestCm * 2 + 4) * (inputs.ribTrimHeightCm * 2 + 2);
    const cuffRibArea = 22 * (inputs.ribTrimHeightCm * 2 + 2) * 2;

    rawParts.push({
      id: 'body',
      partName: 'Fleece Body (Front & Back)',
      fabricGroup: 'Main Body Shell',
      formulaNote: `(${inputs.bodyLengthCm}+${inputs.allowanceCm}) × (${inputs.halfChestCm}+${halfAllow.toFixed(1)}) × 2 cm`,
      gsm: inputs.gsm,
      netGramsPc: areaGrams(bodyArea, inputs.gsm, bodyEff),
    });
    rawParts.push({
      id: 'sleeves',
      partName: 'Long Sleeves (Pair)',
      fabricGroup: 'Main Body Shell',
      formulaNote: `(${inputs.sleeveLengthCm}+${inputs.allowanceCm}) × tapered width × 2 cm`,
      gsm: inputs.gsm,
      netGramsPc: areaGrams(sleeveArea * 0.88, inputs.gsm, openEff),
    });
    rawParts.push({
      id: 'hood-outer',
      partName: 'Outer Hood (2 Panels)',
      fabricGroup: 'Main Body Shell',
      formulaNote: `(${inputs.hoodHeightCm}+4) × (${inputs.hoodWidthCm}+3) × 2 panels`,
      gsm: inputs.gsm,
      netGramsPc: areaGrams(hoodArea / 2, inputs.gsm, openEff),
    });
    rawParts.push({
      id: 'hood-lining',
      partName: 'Inner Hood Lining (2 Panels)',
      fabricGroup: 'Lining / Pocket Jersey',
      formulaNote: `2 panels @ ${inputs.secondaryGsm} GSM Jersey/Lining`,
      gsm: inputs.secondaryGsm,
      netGramsPc: areaGrams(hoodArea / 2, inputs.secondaryGsm, openEff),
    });
    rawParts.push({
      id: 'pocket',
      partName: 'Kangaroo Front Pocket',
      fabricGroup: 'Main Body Shell',
      formulaNote: `(${inputs.pocketHeightCm}+3) × (${inputs.pocketWidthCm}+3) cm`,
      gsm: inputs.gsm,
      netGramsPc: areaGrams(pocketArea, inputs.gsm, 0.9),
    });
    rawParts.push({
      id: 'rib-trim',
      partName: '2×2 Rib Waistband + Sleeve Cuffs',
      fabricGroup: 'Rib Fabric (1x1 / 2x2)',
      formulaNote: `Bottom band + 2 cuffs @ ${inputs.ribGsm} GSM Rib`,
      gsm: inputs.ribGsm,
      netGramsPc: areaGrams(waistRibArea + cuffRibArea, inputs.ribGsm, 0.9),
    });
  } else if (inputs.productType === 'sweatshirt') {
    const bodyArea =
      (inputs.bodyLengthCm + inputs.allowanceCm) * (inputs.halfChestCm + halfAllow) * 2;
    const sleeveArea =
      (inputs.sleeveLengthCm + inputs.allowanceCm) * (inputs.halfBicepCm + 3) * 2 * 2 * 0.88;
    const neckRibArea = Math.max(44, inputs.halfChestCm) * 7;
    const waistRibArea = (inputs.halfChestCm * 2 + 4) * (inputs.ribTrimHeightCm * 2 + 2);
    const cuffRibArea = 22 * (inputs.ribTrimHeightCm * 2 + 2) * 2;

    rawParts.push({
      id: 'body',
      partName: 'Sweatshirt Body (Front & Back)',
      fabricGroup: 'Main Body Shell',
      formulaNote: `(${inputs.bodyLengthCm}+${inputs.allowanceCm}) × (${inputs.halfChestCm}+${halfAllow.toFixed(1)}) × 2 cm`,
      gsm: inputs.gsm,
      netGramsPc: areaGrams(bodyArea, inputs.gsm, bodyEff),
    });
    rawParts.push({
      id: 'sleeves',
      partName: 'Long Sleeves (Pair)',
      fabricGroup: 'Main Body Shell',
      formulaNote: `(${inputs.sleeveLengthCm}+${inputs.allowanceCm}) × tapered width × 2 cm`,
      gsm: inputs.gsm,
      netGramsPc: areaGrams(sleeveArea, inputs.gsm, openEff),
    });
    rawParts.push({
      id: 'rib-trim',
      partName: '2×2 Neck Rib, Cuffs & Bottom Waistband',
      fabricGroup: 'Rib Fabric (1x1 / 2x2)',
      formulaNote: `Neck + Cuffs + Waistband @ ${inputs.ribGsm} GSM`,
      gsm: inputs.ribGsm,
      netGramsPc: areaGrams(neckRibArea + waistRibArea + cuffRibArea, inputs.ribGsm, 0.9),
    });
  } else if (inputs.productType === 'joggers') {
    const avgLegPanelWidth = inputs.halfThighCm + inputs.halfLegOpeningCm + halfAllow * 2;
    const legsArea = (inputs.outseamCm + inputs.allowanceCm) * avgLegPanelWidth * 2; // L+R leg pairs
    const waistbandArea = (inputs.halfHipCm * 2 + 4) * (inputs.waistbandHeightCm * 2 + 3);
    const pocketBagArea = (inputs.pocketHeightCm + 2) * (inputs.pocketWidthCm + 2) * 4; // 2 bags × 2 sides
    const legCuffArea = (inputs.halfLegOpeningCm * 2 + 2) * (inputs.ribTrimHeightCm * 2 + 2) * 2;

    rawParts.push({
      id: 'legs',
      partName: 'Tapered Front & Back Legs (2 Pairs)',
      fabricGroup: 'Main Body Shell',
      formulaNote: `(${inputs.outseamCm}+${inputs.allowanceCm}) × (${inputs.halfThighCm}+${inputs.halfLegOpeningCm}+Allow) × 2 cm`,
      gsm: inputs.gsm,
      netGramsPc: areaGrams(legsArea, inputs.gsm, bodyEff),
    });
    rawParts.push({
      id: 'waistband',
      partName: 'Elasticated Waistband Casing',
      fabricGroup: 'Main Body Shell',
      formulaNote: `(${inputs.halfHipCm}×2+4) × (${inputs.waistbandHeightCm}×2+3) cm`,
      gsm: inputs.gsm,
      netGramsPc: areaGrams(waistbandArea, inputs.gsm, openEff),
    });
    rawParts.push({
      id: 'pocket-bags',
      partName: 'Side Pocket Bags (2 Pcs Light Jersey)',
      fabricGroup: 'Lining / Pocket Jersey',
      formulaNote: `4 panels @ ${inputs.secondaryGsm} GSM Single Jersey`,
      gsm: inputs.secondaryGsm,
      netGramsPc: areaGrams(pocketBagArea, inputs.secondaryGsm, 0.9),
    });
    rawParts.push({
      id: 'leg-cuffs',
      partName: '2×2 Rib Ankle Cuffs (Pair)',
      fabricGroup: 'Rib Fabric (1x1 / 2x2)',
      formulaNote: `Ankle circumference × ${(inputs.ribTrimHeightCm * 2 + 2).toFixed(1)} cm × 2 @ ${inputs.ribGsm} GSM`,
      gsm: inputs.ribGsm,
      netGramsPc: areaGrams(legCuffArea, inputs.ribGsm, 0.9),
    });
  } else if (inputs.productType === 'shorts') {
    const avgShortWidth = Math.max(inputs.halfHipCm, inputs.halfThighCm * 2) + halfAllow * 2;
    const shortsBodyArea = (inputs.outseamCm + inputs.allowanceCm) * avgShortWidth * 2;
    const waistbandArea = (inputs.halfHipCm * 2 + 4) * (inputs.waistbandHeightCm * 2 + 3);
    const pocketBagArea = (inputs.pocketHeightCm + 2) * (inputs.pocketWidthCm + 2) * 4;

    rawParts.push({
      id: 'shorts-body',
      partName: 'Front & Back Short Panels',
      fabricGroup: 'Main Body Shell',
      formulaNote: `(${inputs.outseamCm}+${inputs.allowanceCm}) × (${avgShortWidth.toFixed(1)}) × 2 cm`,
      gsm: inputs.gsm,
      netGramsPc: areaGrams(shortsBodyArea, inputs.gsm, bodyEff),
    });
    rawParts.push({
      id: 'waistband',
      partName: 'Elasticated Waistband Casing',
      fabricGroup: 'Main Body Shell',
      formulaNote: `(${inputs.halfHipCm}×2+4) × (${inputs.waistbandHeightCm}×2+3) cm`,
      gsm: inputs.gsm,
      netGramsPc: areaGrams(waistbandArea, inputs.gsm, openEff),
    });
    rawParts.push({
      id: 'pocket-bags',
      partName: 'Side Pocket Bags (2 Pcs Light Jersey)',
      fabricGroup: 'Lining / Pocket Jersey',
      formulaNote: `4 panels @ ${inputs.secondaryGsm} GSM Jersey`,
      gsm: inputs.secondaryGsm,
      netGramsPc: areaGrams(pocketBagArea, inputs.secondaryGsm, 0.9),
    });
  } else if (inputs.productType === 'dress') {
    const trapezoidHalfWidth = (inputs.halfChestCm + inputs.halfBottomSweepCm) / 2;
    const dressBodyArea =
      (inputs.bodyLengthCm + inputs.allowanceCm) * (trapezoidHalfWidth + halfAllow) * 2;
    const sleeveArea =
      inputs.sleeveLengthCm > 0
        ? (inputs.sleeveLengthCm + inputs.allowanceCm) * (inputs.halfBicepCm + 3) * 2 * 2
        : 0;
    const bindingArea = 85 * (inputs.ribTrimHeightCm * 2 + 2);

    rawParts.push({
      id: 'dress-body',
      partName: 'A-Line / Flared Dress Body (Front & Back)',
      fabricGroup: 'Main Body Shell',
      formulaNote: `(${inputs.bodyLengthCm}+${inputs.allowanceCm}) × ((${inputs.halfChestCm}+${inputs.halfBottomSweepCm})/2+Allow) × 2`,
      gsm: inputs.gsm,
      netGramsPc: areaGrams(dressBodyArea, inputs.gsm, bodyEff),
    });
    if (sleeveArea > 0) {
      rawParts.push({
        id: 'sleeves',
        partName: 'Sleeves (Pair)',
        fabricGroup: 'Main Body Shell',
        formulaNote: `(${inputs.sleeveLengthCm}+${inputs.allowanceCm}) × (${inputs.halfBicepCm}+3)×2 × 2 cm`,
        gsm: inputs.gsm,
        netGramsPc: areaGrams(sleeveArea, inputs.gsm, openEff),
      });
    }
    rawParts.push({
      id: 'binding',
      partName: 'Neck / Armhole Rib Binding',
      fabricGroup: 'Rib Fabric (1x1 / 2x2)',
      formulaNote: `85 × ${(inputs.ribTrimHeightCm * 2 + 2).toFixed(1)} cm @ ${inputs.ribGsm} GSM`,
      gsm: inputs.ribGsm,
      netGramsPc: areaGrams(bindingArea, inputs.ribGsm, 0.9),
    });
  } else {
    // baby-romper
    const bodyArea =
      (inputs.bodyLengthCm + inputs.allowanceCm + 6) * (inputs.halfChestCm + halfAllow) * 2;
    const sleeveArea =
      inputs.sleeveLengthCm > 0
        ? (inputs.sleeveLengthCm + inputs.allowanceCm) * (inputs.halfBicepCm + 2.5) * 2 * 2
        : 0;
    const bindingArea = 96 * (inputs.ribTrimHeightCm * 2 + 1.5);

    rawParts.push({
      id: 'romper-body',
      partName: 'Romper Body + Crotch Gusset',
      fabricGroup: 'Main Body Shell',
      formulaNote: `(${inputs.bodyLengthCm}+6+${inputs.allowanceCm}) × (${inputs.halfChestCm}+${halfAllow.toFixed(1)}) × 2 cm`,
      gsm: inputs.gsm,
      netGramsPc: areaGrams(bodyArea, inputs.gsm, bodyEff),
    });
    if (sleeveArea > 0) {
      rawParts.push({
        id: 'sleeves',
        partName: 'Short Sleeves / Lap Shoulders',
        fabricGroup: 'Main Body Shell',
        formulaNote: `(${inputs.sleeveLengthCm}+${inputs.allowanceCm}) × (${inputs.halfBicepCm}+2.5)×2 × 2 cm`,
        gsm: inputs.gsm,
        netGramsPc: areaGrams(sleeveArea, inputs.gsm, openEff),
      });
    }
    rawParts.push({
      id: 'binding',
      partName: 'Neck & Leg Opening Rib Binding',
      fabricGroup: 'Rib Fabric (1x1 / 2x2)',
      formulaNote: `Continuous strip 96 × ${(inputs.ribTrimHeightCm * 2 + 1.5).toFixed(1)} cm @ ${inputs.ribGsm} GSM`,
      gsm: inputs.ribGsm,
      netGramsPc: areaGrams(bindingArea, inputs.ribGsm, 0.92),
    });
  }

  const wastageMultiplier = 1 + Math.max(0, inputs.wastagePct) / 100;
  const totalNetGramsPc = rawParts.reduce((sum, p) => sum + p.netGramsPc, 0);
  const totalGrossGramsPc = totalNetGramsPc * wastageMultiplier;

  const parts: KnitPartRow[] = rawParts.map((p) => ({
    ...p,
    netGramsPc: Number(p.netGramsPc.toFixed(1)),
    grossGramsPc: Number((p.netGramsPc * wastageMultiplier).toFixed(1)),
    sharePct: totalNetGramsPc > 0 ? Number(((p.netGramsPc / totalNetGramsPc) * 100).toFixed(1)) : 0,
  }));

  const groupMap = new Map<KnitFabricGroup, number>();
  for (const p of rawParts) {
    groupMap.set(p.fabricGroup, (groupMap.get(p.fabricGroup) || 0) + p.netGramsPc);
  }

  const fabricGroups: KnitGroupSummary[] = Array.from(groupMap.entries()).map(
    ([fabricGroup, netG]) => {
      const grossG = netG * wastageMultiplier;
      const grossKgPerPc = Number((grossG / 1000).toFixed(4));
      const grossKgPerDoz = Number((grossKgPerPc * 12).toFixed(3));
      const bulkBookingKg = Number((grossKgPerPc * Math.max(1, inputs.orderQuantityPcs)).toFixed(1));
      return {
        fabricGroup,
        netGramsPc: Number(netG.toFixed(1)),
        grossKgPerPc,
        grossKgPerDoz,
        bulkBookingKg,
        sharePct: totalNetGramsPc > 0 ? Number(((netG / totalNetGramsPc) * 100).toFixed(1)) : 0,
      };
    }
  );

  const totalKgPerPc = Number((totalGrossGramsPc / 1000).toFixed(3));
  const totalKgPerDoz = Number((totalKgPerPc * 12).toFixed(3));
  const bulkTotalOrderKg = Number(((totalGrossGramsPc / 1000) * Math.max(1, inputs.orderQuantityPcs)).toFixed(1));

  return {
    productType: inputs.productType,
    productLabel: preset.label,
    formulaDisplay: preset.formulaDisplay,
    totalNetGramsPc: Number(totalNetGramsPc.toFixed(1)),
    totalGrossGramsPc: Number(totalGrossGramsPc.toFixed(1)),
    totalKgPerPc,
    totalKgPerDoz,
    bulkTotalOrderKg,
    wastageGramsPc: Number((totalGrossGramsPc - totalNetGramsPc).toFixed(1)),
    effectiveMarkerEfficiencyPct: Number((bodyEff * 100).toFixed(1)),
    parts,
    fabricGroups,
  };
}
