// Default deny. Ordinary approved users can work with their own server workspace,
// never the existing administrators' shared records or website publication controls.
export const MEMBERS_KEY = 'access:members:v1';
export type Member = { email: string; approvedAt: string; approvedBy: string; active: boolean };
export const normalizeEmail = (v: unknown) => typeof v === 'string' ? v.trim().toLowerCase() : '';
export const validEmail = (v: string) => v.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
export const adminEmails = (v?: string) => (v || '').split(',').map(normalizeEmail).filter(validEmail);
const memberRoutes = new Set([
  'GET /api/auth/session', 'GET /api/auth/login',
  'GET /api/workspace-state', 'PUT /api/workspace-state',
  'GET /api/cad-style-project', 'PUT /api/cad-style-project',
  'GET /api/providers/status', 'GET /api/gemini/status',
  'POST /api/gemini/design-brief', 'POST /api/gemini/fabric-suggestions',
  'POST /api/gemini/parse-measurements', 'POST /api/gemini/ai-part-consumption',
  'POST /api/gemini/buyer-presentation', 'POST /api/gemini/trend-presentation',
  'POST /api/ai/editorial-buyer-deck', 'POST /api/ai/trend-research',
  'POST /api/ai/website-research', 'POST /api/ai/proposal-concepts',
  'GET /api/cad/status','GET /api/cad-universal/status',
  'POST /api/cad-universal/analyze-image','POST /api/cad-universal/validate-dxf',
  'POST /api/cad-universal/nest-polygons','POST /api/cad-universal/vision-spec',
]);
export function memberCanUse(method: string, path: string): boolean {
  return memberRoutes.has(method + ' ' + path) || (['GET','PUT'].includes(method) && /^\/api\/style-assets\/[a-f0-9-]{36}$/i.test(path)) || (['GET','PUT','DELETE'].includes(method) && /^\/api\/presentations\/[a-zA-Z0-9_-]{1,80}$/.test(path));
}
const permittedDataKeys = new Set(['arina_buyers_v2','arina_styles_v2','arina_orders_v2','arina_costings_v2','arina_quotations_v2','arina_documents_v2','arina_uploads_v2','arina_analysis_v2','arina_concepts_v2','arina_virtual_models_v2','arina_market_research_v2','arina_presentation_v2','arina_sweaters_v2','arina_ss28_products_v2','arina_accessories_v2','arina_presentation_library_meta_v1','arina_active_cad_style','arina_cad_customer_charts_v1','arina_style_consumption_reports_v1','arina_active_cad_consumption']);
export function memberDataKey(key: string) { return permittedDataKeys.has(key); }
