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
  marketingConsent?: boolean;
  source?: string;
  status: 'Received' | 'Under Review' | 'Contacted' | 'Quoted' | 'Order Confirmed' | 'Closed';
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
  marketingConsent?: boolean;
  websiteTrap?: string;
  source?: string;
}

export const inquiryService = {
  async listBriefs(): Promise<SourcingBriefSubmission[]> {
    const res = await fetch('/api/inquiries', {cache:'no-store'});
    if (!res.ok) throw new Error('Unable to load private enquiries.');
    const data = await res.json();
    return Array.isArray(data.inquiries) ? data.inquiries : [];
  },
  async submitBrief(payload: SourcingBriefPayload): Promise<{brief:SourcingBriefSubmission;persistedToServer:boolean}> {
    const res = await fetch('/api/inquiries', {method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)});
    const data = await res.json().catch(()=>null);
    if (!res.ok || !data?.inquiry?.id) throw new Error(data?.error || 'Your enquiry was not received. Please retry or contact our office by email.');
    return {brief:data.inquiry,persistedToServer:true};
  },
};
