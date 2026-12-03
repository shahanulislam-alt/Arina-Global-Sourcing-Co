// Client-side service for calling server-side Gemini API endpoints
import { PomSpec } from '../types';
import { getSessionSecret } from './sessionSecrets';

export interface GeminiStatus {
  configured: boolean;
  model: string;
  tier: string;
  quotaExhausted: boolean;
  quotaRetryAfterSeconds: number;
  capabilities: {
    textAndReasoning: boolean;
    designBriefs: boolean;
    fabricSuggestions: boolean;
    measurementParsing: boolean;
    buyerPresentations: boolean;
    imageGenerationSeparate: boolean;
    cadCalculationsEngineSeparate: boolean;
  };
  setupHelp?: string;
}

export interface GeminiTestResult {
  success: boolean;
  model?: string;
  latencyMs?: number;
  response?: string;
  message: string;
  errorType?: string;
  retryAfterSeconds?: number;
}

export interface DesignBriefResult {
  conceptTitle: string;
  themeDescription: string;
  silhouette: string;
  keyFeatures: string[];
  pantonePalette: Array<{ name: string; hex: string; code: string }>;
  recommendedFabrics: string[];
  targetSmvMinutes: number;
  marketOpportunity: string;
  sustainabilityHighlights: string;
}

export interface FabricRecommendation {
  optionName: string;
  composition: string;
  knitOrWovenStructure: string;
  yarnCount: string;
  recommendedGsm: number;
  estimatedShrinkageLengthPct: number;
  estimatedShrinkageWidthPct: number;
  finishingTreatments: string[];
  costPerKgUSD: number;
  sustainableOption: boolean;
  rationale: string;
}

export interface FabricSuggestionsResult {
  recommendations: FabricRecommendation[];
  stylingTechnicalNotes: string[];
}

export interface ParsedPomItem {
  code: string;
  pom: string;
  tolerance: string;
  xs: number | null;
  s: number | null;
  m: number | null;
  l: number | null;
  xl: number | null;
  xxl: number | null;
  isVerified?: boolean;
  notes?: string;
}

export interface MeasurementParseResult {
  detectedUnit: 'cm' | 'inches';
  detectedGarment: string;
  poms: ParsedPomItem[];
  missingMeasurements: string[];
  reviewNotes: string[];
}

export interface BuyerPresentationResult {
  deckTitle: string;
  executiveSummary: string;
  marketContext: string;
  colorStory: Array<{ shade: string; pantone: string; theme: string }>;
  sustainabilityCredentials: string[];
  factoryCapacity: string;
  costAdvantage: string;
  complianceCertifications: string[];
}

export interface AiPartConsumptionInput {
  productCategory: string;
  styleNumber: string;
  styleName: string;
  buyerName: string;
  fabrication: {
    fabricType: string;
    composition: string;
    cuttableWidthInches: number;
    gsm: number;
    shrinkageLengthPct: number;
    shrinkageWidthPct: number;
  };
  poms: PomSpec[];
  orderQuantity: number;
}

export interface AiPartConsumptionResult {
  detectedSilhouette: string;
  markerEfficiencyRecommendation: string;
  cuttingRoomGuidance: string;
  fabricCostOptimizationTips: string;
  parts: Array<{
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
  }>;
}

class GeminiService {
  private isTesting = false;

  private getHeaders(): Record<string, string> {
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    try {
      const customKey = getSessionSecret('secure_gemini_api_key');
      if (customKey && customKey.trim()) {
        headers['x-gemini-api-key'] = customKey.trim();
      }
    } catch {}
    return headers;
  }

  public async getStatus(): Promise<GeminiStatus> {
    try {
      const res = await fetch('/api/gemini/status', {
        headers: this.getHeaders(),
      });
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      return await res.json();
    } catch (err: any) {
      return {
        configured: false,
        model: 'gemini-flash-latest',
        tier: 'Free Tier',
        quotaExhausted: false,
        quotaRetryAfterSeconds: 0,
        capabilities: {
          textAndReasoning: false,
          designBriefs: false,
          fabricSuggestions: false,
          measurementParsing: false,
          buyerPresentations: false,
          imageGenerationSeparate: true,
          cadCalculationsEngineSeparate: true,
        },
        setupHelp: 'Could not connect to local server proxy.',
      };
    }
  }

  public async testConnection(): Promise<GeminiTestResult> {
    if (this.isTesting) {
      return {
        success: false,
        message: 'A connection test is already in progress.',
      };
    }

    this.isTesting = true;
    try {
      const res = await fetch('/api/gemini/test', {
        method: 'POST',
        headers: this.getHeaders(),
      });
      const data = await res.json();
      return data;
    } catch (err: any) {
      return {
        success: false,
        errorType: 'NETWORK_ERROR',
        message: `Network error connecting to Gemini proxy: ${err.message}`,
      };
    } finally {
      this.isTesting = false;
    }
  }

  public async generateDesignBrief(params: {
    category?: string;
    season?: string;
    buyer?: string;
    notes?: string;
  }): Promise<{ success: boolean; data?: DesignBriefResult; error?: string; retryAfterSeconds?: number }> {
    try {
      const res = await fetch('/api/gemini/design-brief', {
        method: 'POST',
        headers: this.getHeaders(),
        body: JSON.stringify(params),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        return {
          success: false,
          error: data.message || `Failed to generate brief (HTTP ${res.status})`,
          retryAfterSeconds: data.retryAfterSeconds,
        };
      }
      return { success: true, data: data.data };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  }

  public async getFabricSuggestions(params: {
    garmentType?: string;
    targetHandfeel?: string;
    pricePoint?: string;
  }): Promise<{ success: boolean; data?: FabricSuggestionsResult; error?: string; retryAfterSeconds?: number }> {
    try {
      const res = await fetch('/api/gemini/fabric-suggestions', {
        method: 'POST',
        headers: this.getHeaders(),
        body: JSON.stringify(params),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        return {
          success: false,
          error: data.message || `Failed to get suggestions (HTTP ${res.status})`,
          retryAfterSeconds: data.retryAfterSeconds,
        };
      }
      return { success: true, data: data.data };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  }

  public async parseMeasurements(params: {
    rawText: string;
    fileType?: string;
    garmentType?: string;
  }): Promise<{ success: boolean; data?: MeasurementParseResult; error?: string; retryAfterSeconds?: number }> {
    try {
      const res = await fetch('/api/gemini/parse-measurements', {
        method: 'POST',
        headers: this.getHeaders(),
        body: JSON.stringify(params),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        return {
          success: false,
          error: data.message || `Failed to parse measurements (HTTP ${res.status})`,
          retryAfterSeconds: data.retryAfterSeconds,
        };
      }
      return { success: true, data: data.data };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  }

  public async calculateAiPartConsumption(
    params: AiPartConsumptionInput
  ): Promise<{ success: boolean; data?: AiPartConsumptionResult; error?: string; retryAfterSeconds?: number }> {
    try {
      const res = await fetch('/api/gemini/ai-part-consumption', {
        method: 'POST',
        headers: this.getHeaders(),
        body: JSON.stringify(params),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        return {
          success: false,
          error: data.message || `AI part consumption failed (HTTP ${res.status})`,
          retryAfterSeconds: data.retryAfterSeconds,
        };
      }
      return { success: true, data: data.data };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  }

  public async generateBuyerPresentation(params: {
    buyerName?: string;
    collectionSeason?: string;
    focusArea?: string;
  }): Promise<{ success: boolean; data?: BuyerPresentationResult; error?: string; retryAfterSeconds?: number }> {
    try {
      const res = await fetch('/api/gemini/buyer-presentation', {
        method: 'POST',
        headers: this.getHeaders(),
        body: JSON.stringify(params),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        return {
          success: false,
          error: data.message || `Failed to generate presentation (HTTP ${res.status})`,
          retryAfterSeconds: data.retryAfterSeconds,
        };
      }
      return { success: true, data: data.data };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  }

  public async generateTrendPresentation(params: {
    prompt?: string;
    targetMarket?: string;
    season: string;
    division: string;
    productCategory: string;
    styleQuality?: string;
    imageQuality?: string;
  }): Promise<{ success: boolean; data?: any; error?: string; retryAfterSeconds?: number }> {
    try {
      const res = await fetch('/api/gemini/trend-presentation', {
        method: 'POST',
        headers: this.getHeaders(),
        body: JSON.stringify(params),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        return {
          success: false,
          error: data.message || `Failed to generate 6-page presentation (HTTP ${res.status})`,
          retryAfterSeconds: data.retryAfterSeconds,
        };
      }
      return { success: true, data: data.data };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  }

  public async generatePresentationImage(params: {
    prompt: string;
    mode: 'product' | 'model' | 'detail' | 'mood';
    aspectRatio?: '1:1' | '3:4' | '4:3' | '16:9';
    referenceProductDataUrl?: string;
    imageQuality?: string;
  }): Promise<{ success: boolean; imageUrl?: string; modelUsed?: string; error?: string }> {
    try {
      const res = await fetch('/api/gemini/generate-image', {
        method: 'POST',
        headers: this.getHeaders(),
        body: JSON.stringify(params),
      });
      const data = await res.json();
      if (!res.ok || !data.success || !data.imageUrl) {
        return {
          success: false,
          error: data.message || data.error || `Image generation failed (HTTP ${res.status})`,
        };
      }
      return { success: true, imageUrl: data.imageUrl, modelUsed: data.modelUsed };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  }
}

export const geminiService = new GeminiService();
