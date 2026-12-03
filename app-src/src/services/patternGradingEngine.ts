// Real Pattern Grading Engine
// Applies differential coordinate grading rules across sizes XS to XXL (not uniform scaling)

import {
  VectorPatternPiece,
  MeasurementInputs,
  draftTShirtPattern,
  DEFAULT_TSHIRT_MEASUREMENTS_M,
} from './patternDraftingEngine';

export type GarmentSize = 'XS' | 'S' | 'M' | 'L' | 'XL' | 'XXL';

export interface GradingRule {
  pomCode: string;
  name: string;
  baseValueM: number;
  gradePerSizeCm: number; // Increment per size up/down from M
  description: string;
}

export const DEFAULT_GRADING_RULES: GradingRule[] = [
  {
    pomCode: 'POM-01',
    name: 'Body Length (HPS)',
    baseValueM: 72,
    gradePerSizeCm: 2.0,
    description: '+2.0 cm per size step (XS=68, S=70, M=72, L=74, XL=76, XXL=78)',
  },
  {
    pomCode: 'POM-02',
    name: '1/2 Chest Width',
    baseValueM: 55,
    gradePerSizeCm: 2.5,
    description: '+2.5 cm per size step (XS=50, S=52.5, M=55, L=57.5, XL=60, XXL=62.5)',
  },
  {
    pomCode: 'POM-03',
    name: 'Across Shoulder',
    baseValueM: 46,
    gradePerSizeCm: 1.5,
    description: '+1.5 cm across shoulder per size step',
  },
  {
    pomCode: 'POM-04',
    name: 'Armhole Straight',
    baseValueM: 25,
    gradePerSizeCm: 1.0,
    description: '+1.0 cm per size step',
  },
  {
    pomCode: 'POM-05',
    name: 'Sleeve Length',
    baseValueM: 24,
    gradePerSizeCm: 1.0,
    description: '+1.0 cm per size step',
  },
  {
    pomCode: 'POM-06',
    name: 'Neck Width',
    baseValueM: 19.5,
    gradePerSizeCm: 0.5,
    description: '+0.5 cm per size step',
  },
  {
    pomCode: 'POM-07',
    name: 'Bottom Hem Width',
    baseValueM: 54,
    gradePerSizeCm: 2.5,
    description: '+2.5 cm per size step',
  },
  {
    pomCode: 'POM-08',
    name: 'Sleeve Opening Width',
    baseValueM: 18.5,
    gradePerSizeCm: 0.8,
    description: '+0.8 cm per size step',
  },
];

const SIZE_STEPS_FROM_M: Record<GarmentSize, number> = {
  XS: -2,
  S: -1,
  M: 0,
  L: 1,
  XL: 2,
  XXL: 3,
};

export interface GradedSetResult {
  size: GarmentSize;
  measurements: MeasurementInputs;
  pieces: VectorPatternPiece[];
  totalGarmentAreaSqMeters: number;
}

export class PatternGradingEngine {
  /**
   * Generates graded measurement inputs for a specific size
   */
  public static getMeasurementsForSize(
    base: MeasurementInputs = DEFAULT_TSHIRT_MEASUREMENTS_M,
    size: GarmentSize,
    customRules: GradingRule[] = DEFAULT_GRADING_RULES
  ): MeasurementInputs {
    const step = SIZE_STEPS_FROM_M[size];

    const getGrade = (code: string) => {
      const rule = customRules.find((r) => r.pomCode === code);
      return rule ? rule.gradePerSizeCm * step : 0;
    };

    return {
      ...base,
      bodyLengthHps: Math.round((base.bodyLengthHps + getGrade('POM-01')) * 10) / 10,
      halfChestWidth: Math.round((base.halfChestWidth + getGrade('POM-02')) * 10) / 10,
      acrossShoulder: Math.round((base.acrossShoulder + getGrade('POM-03')) * 10) / 10,
      armholeStraight: Math.round((base.armholeStraight + getGrade('POM-04')) * 10) / 10,
      sleeveLength: Math.round((base.sleeveLength + getGrade('POM-05')) * 10) / 10,
      neckWidth: Math.round((base.neckWidth + getGrade('POM-06')) * 10) / 10,
      bottomHemWidth: Math.round((base.bottomHemWidth + getGrade('POM-07')) * 10) / 10,
      sleeveOpeningWidth: Math.round((base.sleeveOpeningWidth + getGrade('POM-08')) * 10) / 10,
    };
  }

  /**
   * Generates complete graded pattern pieces for all 6 standard sizes
   */
  public static generateAllGradedSizes(
    base: MeasurementInputs = DEFAULT_TSHIRT_MEASUREMENTS_M,
    revision: string = 'Rev 1.0',
    isApproved: boolean = false,
    rules: GradingRule[] = DEFAULT_GRADING_RULES
  ): Record<GarmentSize, GradedSetResult> {
    const sizes: GarmentSize[] = ['XS', 'S', 'M', 'L', 'XL', 'XXL'];
    const result = {} as Record<GarmentSize, GradedSetResult>;

    sizes.forEach((sz) => {
      const m = this.getMeasurementsForSize(base, sz, rules);
      const pieces = draftTShirtPattern(m, sz, revision, isApproved);
      const totalArea = pieces.reduce((sum, p) => sum + p.areaSqMeters * p.cutQuantity, 0);

      result[sz] = {
        size: sz,
        measurements: m,
        pieces,
        totalGarmentAreaSqMeters: Math.round(totalArea * 10000) / 10000,
      };
    });

    return result;
  }
}
