// Fabric Consumption Formulas & Audit Breakdown Engine
// Implements standard RMG manufacturing calculations without duplication

export interface ConsumptionInput {
  markerLengthMeters: number;
  garmentsPerMarker: number;
  usableWidthMeters: number;
  gsm: number;
  orderQuantity: number;
  // Process wastage breakdown (non-duplicated)
  knittingWastagePct?: number; // e.g. 2.5%
  dyeingFinishingWastagePct?: number; // e.g. 3.0%
  cuttingRoomWastePct?: number; // e.g. 2.0% (end loss, remnant ends)
}

export interface ConsumptionResult {
  markerMetresPerGarment: number;
  fabricAreaPerGarmentSqM: number;
  netFabricKgPerGarment: number;
  grossFabricKgPerGarment: number;
  yardsPerGarment: number;
  netKgPerDozen: number;
  grossKgPerDozen: number;
  yardsPerDozen: number;
  totalNetOrderKg: number;
  totalGrossOrderKg: number;
  totalOrderYards: number;
  totalProcessWastagePct: number;
  wastageBreakdown: {
    knittingPct: number;
    dyeingFinishingPct: number;
    cuttingRoomPct: number;
  };
}

export class ConsumptionCalculator {
  public static calculate(input: ConsumptionInput): ConsumptionResult {
    const {
      markerLengthMeters,
      garmentsPerMarker,
      usableWidthMeters,
      gsm,
      orderQuantity,
      knittingWastagePct = 2.5,
      dyeingFinishingWastagePct = 3.0,
      cuttingRoomWastePct = 2.0,
    } = input;

    const safeGarments = Math.max(1, garmentsPerMarker);

    // 1. Marker metres per garment
    const markerMetresPerGarment = Math.round((markerLengthMeters / safeGarments) * 10000) / 10000;

    // 2. Fabric area per garment = Marker metres per garment × Usable fabric width in metres
    const fabricAreaPerGarmentSqM = Math.round(markerMetresPerGarment * usableWidthMeters * 10000) / 10000;

    // 3. Fabric net kg per garment = Fabric area per garment × GSM / 1000
    const netFabricKgPerGarment = Math.round(((fabricAreaPerGarmentSqM * gsm) / 1000) * 10000) / 10000;

    // 4. Documented Non-duplicated Wastage Calculation
    const totalProcessWastagePct =
      Math.round((knittingWastagePct + dyeingFinishingWastagePct + cuttingRoomWastePct) * 10) / 10;
    const grossMultiplier = 1 + totalProcessWastagePct / 100;

    const grossFabricKgPerGarment = Math.round(netFabricKgPerGarment * grossMultiplier * 10000) / 10000;

    // Units conversion
    const yardsPerGarment = Math.round(markerMetresPerGarment * 1.09361 * 10000) / 10000;
    const netKgPerDozen = Math.round(netFabricKgPerGarment * 12 * 1000) / 1000;
    const grossKgPerDozen = Math.round(grossFabricKgPerGarment * 12 * 1000) / 1000;
    const yardsPerDozen = Math.round(yardsPerGarment * 12 * 100) / 100;

    // Order Totals
    const totalNetOrderKg = Math.round(netFabricKgPerGarment * orderQuantity);
    const totalGrossOrderKg = Math.round(grossFabricKgPerGarment * orderQuantity);
    const totalOrderYards = Math.round(yardsPerGarment * orderQuantity);

    return {
      markerMetresPerGarment,
      fabricAreaPerGarmentSqM,
      netFabricKgPerGarment,
      grossFabricKgPerGarment,
      yardsPerGarment,
      netKgPerDozen,
      grossKgPerDozen,
      yardsPerDozen,
      totalNetOrderKg,
      totalGrossOrderKg,
      totalOrderYards,
      totalProcessWastagePct,
      wastageBreakdown: {
        knittingPct: knittingWastagePct,
        dyeingFinishingPct: dyeingFinishingWastagePct,
        cuttingRoomPct: cuttingRoomWastePct,
      },
    };
  }
}
