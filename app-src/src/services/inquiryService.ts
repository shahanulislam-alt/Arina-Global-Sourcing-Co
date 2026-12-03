export interface SourcingBriefSubmission {
  id: string;
  referenceCode: string;
  contactName: string;
  companyName: string;
  email: string;
  phone?: string;
  targetMarket: string;
  productCategory: string;
  requestType: string;
  estimatedQuantity: string;
  targetSeason: string;
  targetFob?: string;
  notes: string;
  status: 'Received' | 'Under Review';
  createdAt: string;
}

export interface SourcingBriefPayload {
  contactName: string;
  companyName: string;
  email: string;
  phone?: string;
  targetMarket: string;
  productCategory: string;
  requestType: string;
  estimatedQuantity: string;
  targetSeason: string;
  targetFob?: string;
  notes: string;
}

const LOCAL_INQUIRIES_KEY = 'arina_public_sourcing_briefs_v1';

function readLocalBriefs(): SourcingBriefSubmission[] {
  try {
    const raw = localStorage.getItem(LOCAL_INQUIRIES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeLocalBriefs(items: SourcingBriefSubmission[]): void {
  try {
    localStorage.setItem(LOCAL_INQUIRIES_KEY, JSON.stringify(items.slice(0, 30)));
  } catch {
    // ignore storage quota errors
  }
}

export const inquiryService = {
  async listBriefs(): Promise<SourcingBriefSubmission[]> {
    const local = readLocalBriefs();
    try {
      const res = await fetch('/api/inquiries');
      if (!res.ok) return local;
      const data = await res.json();
      if (Array.isArray(data?.inquiries)) {
        const mergedMap = new Map<string, SourcingBriefSubmission>();
        for (const item of [...data.inquiries, ...local]) {
          if (item?.id) mergedMap.set(item.id, item);
        }
        const merged = Array.from(mergedMap.values()).sort(
          (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        );
        writeLocalBriefs(merged);
        return merged;
      }
      return local;
    } catch {
      return local;
    }
  },

  async submitBrief(payload: SourcingBriefPayload): Promise<{
    brief: SourcingBriefSubmission;
    persistedToServer: boolean;
  }> {
    try {
      const res = await fetch('/api/inquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || 'Could not submit your sourcing brief.');
      }
      const brief: SourcingBriefSubmission = data.inquiry;
      const current = readLocalBriefs();
      writeLocalBriefs([brief, ...current.filter((item) => item.id !== brief.id)]);
      return { brief, persistedToServer: true };
    } catch (err: any) {
      // Only fall back to local storage if the network/server itself is unreachable
      if (err instanceof TypeError || /fetch|network/i.test(String(err?.message || ''))) {
        const now = new Date();
        const suffix = Math.random().toString(36).slice(2, 6).toUpperCase();
        const fallbackBrief: SourcingBriefSubmission = {
          id: `inq-local-${Date.now()}`,
          referenceCode: `AGS-BRF-${now.getFullYear()}-${suffix}`,
          ...payload,
          status: 'Received',
          createdAt: now.toISOString(),
        };
        const current = readLocalBriefs();
        writeLocalBriefs([fallbackBrief, ...current]);
        return { brief: fallbackBrief, persistedToServer: false };
      }
      throw err;
    }
  },
};
