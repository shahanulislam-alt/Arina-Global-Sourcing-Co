import { PomSpec } from '../types';
import {
  GarmentConsumptionSummary,
  GarmentPart,
} from './partConsumptionEngine';

export interface CadStyleProfile {
  styleNumber: string;
  styleName: string;
  buyerName: string;
  productCategory: string;
  unit: 'cm' | 'inches';
  fabricType: string;
  composition: string;
  gsm: number;
  cuttableWidthInches: number;
  shrinkageLengthPct: number;
  shrinkageWidthPct: number;
  layDirection: 'One-Way (Nap / Print Directional)' | 'Two-Way (Symmetrical / Interlocking)';
  orderQuantity: number;
  specs: PomSpec[];
  parts: GarmentPart[];
  updatedAt: string;
}

export interface BodyPartConsumptionAdvisory {
  partId: string;
  partName: string;
  bodyZone: string;
  fabricQuality: string;
  fabricGsm: number;
  cutDimensions: string;
  netGramsPerPc: number;
  grossGramsPerPc: number;
  kgPerDozen: number;
  yardsPerDozen: number;
  bulkBookingKg: number;
  sharePct: number;
  advisory: string;
}

const CAD_PROFILES_KEY = 'arina_cad_style_profiles_v1';
const HIDDEN_PRESETS_KEY = 'arina_hidden_cad_presets_v1';

function readProfilesMap(): Record<string, CadStyleProfile> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = localStorage.getItem(CAD_PROFILES_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function writeProfilesMap(map: Record<string, CadStyleProfile>): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(CAD_PROFILES_KEY, JSON.stringify(map));
  } catch {
    // ignore storage errors
  }
}

export const cadStyleProfileService = {
  getProfile(styleNumber: string): CadStyleProfile | null {
    const key = styleNumber.trim().toUpperCase();
    if (!key) return null;
    const map = readProfilesMap();
    return map[key] || null;
  },

  saveProfile(profile: CadStyleProfile): void {
    const key = profile.styleNumber.trim().toUpperCase();
    if (!key) return;
    const map = readProfilesMap();
    map[key] = {
      ...profile,
      updatedAt: new Date().toISOString(),
    };
    writeProfilesMap(map);
  },

  deleteProfile(styleNumber: string): void {
    const key = styleNumber.trim().toUpperCase();
    if (!key) return;
    const map = readProfilesMap();
    if (key in map) {
      delete map[key];
      writeProfilesMap(map);
    }
  },

  getHiddenPresetIds(): string[] {
    if (typeof window === 'undefined') return [];
    try {
      const raw = localStorage.getItem(HIDDEN_PRESETS_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  },

  hidePresetId(presetId: string): string[] {
    const current = this.getHiddenPresetIds();
    const next = current.includes(presetId) ? current : [...current, presetId];
    if (typeof window !== 'undefined') {
      localStorage.setItem(HIDDEN_PRESETS_KEY, JSON.stringify(next));
    }
    return next;
  },

  restoreAllPresets(): string[] {
    if (typeof window !== 'undefined') {
      localStorage.removeItem(HIDDEN_PRESETS_KEY);
    }
    return [];
  },

  /**
   * Builds per-body-part CAD consumption breakdown & engineering advisory
   * calibrated by fabric quality, GSM, shrinkage, and cuttable fabric width.
   */
  buildBodyPartConsumptionAdvice(
    summary: GarmentConsumptionSummary,
    params: {
      fabricType: string;
      gsm: number;
      cuttableWidthInches: number;
      shrinkageLengthPct: number;
      shrinkageWidthPct: number;
      productCategory: string;
    }
  ): BodyPartConsumptionAdvisory[] {
    const {
      fabricType,
      gsm,
      cuttableWidthInches,
      shrinkageLengthPct,
      shrinkageWidthPct,
      productCategory,
    } = params;

    return summary.itemizedParts.map((item) => {
      const p = item.part;
      const lowerName = p.name.toLowerCase();
      const lowerCat = p.category.toLowerCase();
      const bulkBookingKg = Number(
        ((item.consumptionKgPerPc * summary.orderQuantity)).toFixed(1)
      );

      let advisory = '';
      if (lowerCat.includes('body') || lowerName.includes('front') || lowerName.includes('back')) {
        const widthHint =
          cuttableWidthInches >= 64
            ? `Wide ${cuttableWidthInches}" lay allows side-by-side Front/Back interlocking (~2.5% less edge drop).`
            : `On ${cuttableWidthInches}" width, alternate Front & Back body tops/hems to minimize end-waste.`;
        advisory = `Primary shell consumption (${item.sharePct}% of garment). ${widthHint} Pre-relax ${p.fabricGsm} GSM ${fabricType} to protect ${shrinkageLengthPct}% L / ${shrinkageWidthPct}% W shrinkage.`;
      } else if (lowerCat.includes('sleeve') || lowerName.includes('sleeve')) {
        advisory = `Cut ${p.quantity} mirror-paired sleeve panels on straight grainline. Nest sleeve caps into body armhole curves to hold cutting loss near ${p.cuttingWastagePct}%.`;
      } else if (lowerCat.includes('rib') || lowerName.includes('collar') || lowerName.includes('neck')) {
        advisory = `Trim/rib component (${p.fabricGsm} GSM) — account for stretch recovery & tubular width yield; keep cutting allowance at ${p.cuttingWastagePct}% to avoid neck rippling.`;
      } else if (lowerCat.includes('cuff') || lowerName.includes('waist') || lowerName.includes('hem')) {
        advisory = `Band/cuff cut across stable recovery direction (${item.grossLengthCm} × ${item.grossWidthCm} cm cut). Batch-pair with same dye-lot roll as body shell.`;
      } else if (lowerCat.includes('pocket') || lowerName.includes('pocket')) {
        advisory = `Small component (${item.sharePct}% share) — nest inside major panel drop-gaps between body/leg silhouettes to recover near-zero extra yardage in ${productCategory}.`;
      } else {
        advisory = `Auxiliary panel/facing (${p.fabricGsm} GSM, ${item.sharePct}% share). Interlock into shoulder/side-seam marker voids; verify fusing/lining shrinkage compatibility.`;
      }

      return {
        partId: p.id,
        partName: p.name,
        bodyZone: p.category,
        fabricQuality: p.fabricComponent || `${fabricType} (${gsm} GSM)`,
        fabricGsm: p.fabricGsm,
        cutDimensions: `${item.grossLengthCm} × ${item.grossWidthCm} cm (×${p.quantity})`,
        netGramsPerPc: item.netWeightGrams,
        grossGramsPerPc: item.grossWeightGrams,
        kgPerDozen: item.consumptionKgPerDoz,
        yardsPerDozen: item.wovenYardsPerDoz,
        bulkBookingKg,
        sharePct: item.sharePct,
        advisory,
      };
    });
  },
};
