/** Small shared record of what CAD Studio holds for each style, so other modules need not open the full project. */
export interface CadStyleEntry {
  styleNumber: string;
  savedAt?: string;
  revision?: number;
  isEstimate?: boolean;
  /** Latest size ratio from CAD Studio, Fabrics & Ratio tab. */
  sizeRatio?: Record<string, number>;
}
const KEY = 'arina_cad_style_index_v1';
const keyOf = (style: string) => String(style || '').trim().toUpperCase();

export function listCadStyles(): Record<string, CadStyleEntry> {
  try {
    const value = JSON.parse(localStorage.getItem(KEY) || '{}');
    return value && typeof value === 'object' ? value : {};
  } catch {
    return {};
  }
}

export function rememberCadStyle(styleNumber: string, entry: Omit<CadStyleEntry, 'styleNumber'>): void {
  const key = keyOf(styleNumber);
  if (!key) return;
  try {
    const all = listCadStyles();
    const next = JSON.stringify({ ...all, [key]: { ...all[key], ...entry, styleNumber: styleNumber.trim() } });
    if (next !== localStorage.getItem(KEY)) localStorage.setItem(KEY, next);
  } catch {
    // The index is a convenience; the CAD project itself is unaffected.
  }
}
