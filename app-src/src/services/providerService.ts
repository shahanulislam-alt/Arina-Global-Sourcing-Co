import {
  ProviderStatusReport,
  TrendResearchReport,
  SixPageTrendPresentation,
  CommercialStyleSpec,
} from '../types';
import { getSessionSecret } from './sessionSecrets';

export class ProviderService {
  private getHeaders(): HeadersInit {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };
    {
      const geminiKey = getSessionSecret('secure_gemini_api_key');
      if (geminiKey && geminiKey.trim()) {
        headers['x-gemini-api-key'] = geminiKey.trim();
      }
      const openAiKey = getSessionSecret('secure_openai_api_key');
      if (openAiKey && openAiKey.trim()) {
        headers['x-openai-api-key'] = openAiKey.trim();
      }
      const cfAccount = getSessionSecret('secure_cloudflare_account_id');
      if (cfAccount && cfAccount.trim()) {
        headers['x-cloudflare-account-id'] = cfAccount.trim();
      }
      const cfToken = getSessionSecret('secure_cloudflare_api_token');
      if (cfToken && cfToken.trim()) {
        headers['x-cloudflare-api-token'] = cfToken.trim();
      }
    }
    return headers;
  }

  async getProviderStatus(): Promise<ProviderStatusReport> {
    try {
      const res = await fetch('/api/providers/status', {
        headers: this.getHeaders(),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return await res.json();
    } catch (err) {
      console.warn('Failed to fetch provider status, using default fallback:', err);
      return {
        gemini: {
          configured: false,
          keySource: 'Not Configured',
          model: 'gemini-flash-latest',
          imageModel: 'gemini-3.1-flash-lite-image',
          estimatedTextCostPerCall: 0,
          estimatedImageCostPerCall: 0,
        },
        openai: {
          configured: false,
          keySource: 'Not Configured',
          model: 'gpt-4o-mini',
          estimatedTextCostPerCall: 0.002,
        },
        cloudflare: {
          configured: false,
          model: '@cf/bytedance/stable-diffusion-xl-lightning',
        },
        pollinations: {
          available: true,
          freeZeroConfig: true,
          model: 'flux-pollinations-free',
        },
        gamma: {
          configured: false,
          supportsDirectApi: false,
          exportHandoffAvailable: true,
        },
        budget: {
          monthlyBudgetUsd: 5.0,
          monthlySpentUsd: 0.0,
          imagesGeneratedThisMonth: 0,
          textCallsThisMonth: 0,
        },
      };
    }
  }

  async updateBudget(monthlyBudgetUsd?: number): Promise<{ success: boolean; budget?: any }> {
    try {
      const res = await fetch('/api/providers/budget', {
        method: 'POST',
        headers: this.getHeaders(),
        body: JSON.stringify({ monthlyBudgetUsd }),
      });
      return await res.json();
    } catch (err: any) {
      console.error('Failed to update budget:', err);
      return { success: false };
    }
  }

  async testOpenAiConnection(customApiKey?: string): Promise<{ success: boolean; message: string; latencyMs?: number }> {
    try {
      const headers = this.getHeaders();
      if (customApiKey && customApiKey.trim()) {
        (headers as Record<string, string>)['x-openai-api-key'] = customApiKey.trim();
      }
      const res = await fetch('/api/openai/test', {
        method: 'POST',
        headers,
        body: JSON.stringify({ customApiKey }),
      });
      return await res.json();
    } catch (err: any) {
      return {
        success: false,
        message: err?.message || 'Network error testing OpenAI API connection',
      };
    }
  }

  async fetchTrendResearch(params: {
    targetMarket: string;
    season: string;
    department: string;
    category: string;
    buyerType?: string;
    forceRefresh?: boolean;
  }): Promise<{ success: boolean; cached?: boolean; data: TrendResearchReport }> {
    const res = await fetch('/api/ai/trend-research', {
      method: 'POST',
      headers: this.getHeaders(),
      body: JSON.stringify(params),
    });
    if (!res.ok) {
      throw new Error(`Trend research request failed with status ${res.status}`);
    }
    return await res.json();
  }

  async generateProposalConcepts(params: {
    prompt: string;
    targetMarket: string;
    season: string;
    division: string;
    productCategory: string;
    buyerType?: string;
    numberOfStyles?: string;
    styleQuality?: string;
    imageQuality?: string;
    provider?: 'gemini' | 'openai';
  }): Promise<{ success: boolean; data?: SixPageTrendPresentation; error?: string }> {
    const res = await fetch('/api/ai/proposal-concepts', {
      method: 'POST',
      headers: this.getHeaders(),
      body: JSON.stringify(params),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || `Failed to generate proposal concepts (${res.status})`);
    }
    return await res.json();
  }

  async generateSingleStyleImage(params: {
    prompt: string;
    negativePrompt?: string;
    styleNumber?: string;
    aspectRatio?: '1:1' | '3:4' | '16:9';
    imageQuality?: string;
    provider?: 'pollinations' | 'cloudflare' | 'gemini';
    mode?: 'model' | 'product' | 'fabric' | 'hem';
    referenceProductDataUrl?: string;
    referenceImageBase64?: string;
    isFlatCad?: boolean;
    estimatedCostUsd?: number;
    currentProposalSpentUsd?: number;
  }): Promise<{ success: boolean; imageUrl?: string; message?: string; providerUsed?: string }> {
    const res = await fetch('/api/ai/generate-image', {
      method: 'POST',
      headers: this.getHeaders(),
      body: JSON.stringify(params),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || `Image generation failed (${res.status})`);
    }
    return await res.json();
  }

  async getGammaHandoff(presentation: SixPageTrendPresentation): Promise<any> {
    const res = await fetch('/api/handoff/gamma', {
      method: 'POST',
      headers: this.getHeaders(),
      body: JSON.stringify({ presentation }),
    });
    return await res.json();
  }
}

export const providerService = new ProviderService();
