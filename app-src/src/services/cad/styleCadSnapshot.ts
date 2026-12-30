import type { RunUniversalPipelineInput } from './universalPipelineService';
import type { UniversalCadPipelineResult } from './universalCadTypes';
import { listCadStyles, rememberCadStyle } from '../cadStyleIndex';

export const MAX_CAD_SNAPSHOT_BYTES = 22_000_000;
/**
 * Increase whenever a pattern, marker or consumption correction changes calculated results.
 * Saved reports from an earlier revision are then flagged for recalculation.
 * 2: marker pieces aligned to the lengthwise grain (PR #47). Earlier reports carry no revision.
 * 3: contour interlock nesting.
 * 4: company standard wastage by product category.
 */
export const CAD_ENGINE_REVISION = 4;
export interface StyleCadSnapshot {
  schemaVersion: 1;
  engineRevision?: number;
  savedAt: string;
  inputs: RunUniversalPipelineInput;
  report: UniversalCadPipelineResult;
}
export function cadStyleKey(value: string): string {
  return String(value || '').trim().toUpperCase();
}
export function validCadStyleKey(value: string): boolean {
  try { return value.length > 0 && value.length <= 100 && !/[\u0000-\u001f\u007f]/.test(value) && encodeURIComponent(value).length <= 220; } catch { return false; }
}
export function cadSnapshotStorageKey(owner: string, style: string): string {
  return 'cad_style_project:v1:' + owner + ':' + encodeURIComponent(cadStyleKey(style));
}
export function completeCadReport(report: UniversalCadPipelineResult): boolean {
  return !!report && !report.blockedReason &&
    Array.isArray(report.markersByFabric) && (report.markersByFabric.length > 0 || !!report.sweaterYarnSummary) &&
    report.markersByFabric.every(m => m.quantityVerifiedExact && m.overlapVerifiedZero && Array.isArray(m.unplacedPieces) && m.unplacedPieces.length === 0) &&
    Array.isArray(report.pipelineSteps) &&
    [11, 12].every(step => report.pipelineSteps.some(s => s.step === step && s.status === 'completed')) &&
    (!report.developmentEstimate || report.maturityStatus === 'Estimated') &&
    !!report.totals && Object.values(report.totals).every(v => typeof v === 'number' && Number.isFinite(v) && v >= 0) &&
    !!report.gradedPatternsBySize && Object.values(report.gradedPatternsBySize).some(pieces => Array.isArray(pieces) && pieces.length > 0);
}
export function isStyleCadSnapshot(value: unknown, style: string): value is StyleCadSnapshot {
  try {
    const snapshot = value as StyleCadSnapshot;
    const { inputs, report } = snapshot;
    return snapshot.schemaVersion === 1 && typeof snapshot.savedAt === 'string' && Number.isFinite(Date.parse(snapshot.savedAt)) &&
      validCadStyleKey(cadStyleKey(style)) && cadStyleKey(inputs.styleNumber) === cadStyleKey(style) &&
      cadStyleKey(report.styleMeta.styleNumber) === cadStyleKey(style) &&
      inputs.templateId === report.styleMeta.templateId &&
      inputs.orderQuantity === report.styleMeta.orderQuantity &&
      Array.isArray(inputs.images) && Array.isArray(inputs.fabrics) && inputs.fabrics.length > 0 &&
      Array.isArray(inputs.measurementExtraction?.rows) && Array.isArray(inputs.measurementExtraction?.sizeColumns) &&
      !!inputs.sizeRatios && typeof inputs.sizeRatios === 'object' &&
      Array.isArray(report.fabrics) && Array.isArray(report.consumptionByFabric) && Array.isArray(report.widthComparisonForShell) &&
      !!report.validationReport && Array.isArray(report.measurementExtraction?.rows) &&
      (!report.developmentEstimate || inputs.developmentMode === true) && completeCadReport(report);
  } catch { return false; }
}
export function makeCadSnapshot(inputs: RunUniversalPipelineInput, report: UniversalCadPipelineResult): StyleCadSnapshot {
  const snapshot: StyleCadSnapshot = {schemaVersion: 1, engineRevision: CAD_ENGINE_REVISION, savedAt: new Date().toISOString(), inputs, report};
  if (!isStyleCadSnapshot(snapshot, inputs.styleNumber)) throw new Error('Only a complete consumption report can be saved.');
  return snapshot;
}
export function isOutdatedCadSnapshot(snapshot: StyleCadSnapshot): boolean {
  return (snapshot.engineRevision ?? 1) < CAD_ENGINE_REVISION;
}
/** Reports saved before revision 4 carry the old generic allowance, not a wastage the user selected. */
export function predatesWastageStandard(snapshot: StyleCadSnapshot): boolean {
  return (snapshot.engineRevision ?? 1) < 4;
}
export function matchingCadRevision(existing: StyleCadSnapshot | null, expected: string | null): boolean {
  return (existing?.savedAt ?? null) === expected;
}
const localKey = (style: string) => 'ags-local-' + cadSnapshotStorageKey('demo', style);
const endpoint = (style: string) => '/api/cad-style-project?style=' + encodeURIComponent(cadStyleKey(style));

const index = (s: StyleCadSnapshot) => rememberCadStyle(s.inputs.styleNumber, {
  savedAt: s.savedAt, revision: s.engineRevision ?? 1, isEstimate: !!s.report.developmentEstimate, sizeRatio: s.inputs.sizeRatios,
});

export async function loadCadSnapshot(style: string, cloudBacked: boolean): Promise<StyleCadSnapshot | null> {
  if (!validCadStyleKey(cadStyleKey(style))) throw new Error('Enter a valid style number (up to 100 characters).');
  let snapshot: unknown;
  if (cloudBacked) {
    const response = await fetch(endpoint(style), {cache:'no-store', signal:AbortSignal.timeout(20000)});
    if (!response.ok) throw new Error('Could not load the saved consumption report. Retry when connected.');
    snapshot = (await response.json()).snapshot;
  } else {
    const raw = localStorage.getItem(localKey(style));
    snapshot = raw ? JSON.parse(raw) : null;
  }
  if (snapshot === null) return null;
  if (!isStyleCadSnapshot(snapshot, style)) throw new Error('Saved report could not be validated. Keep your original inputs and contact support.');
  // Reading a project already known here must not undo a size ratio typed since it was saved.
  if (listCadStyles()[cadStyleKey(style)]?.savedAt !== snapshot.savedAt) index(snapshot);
  return snapshot;
}
export async function saveCadSnapshot(snapshot: StyleCadSnapshot, expectedSavedAt: string | null, cloudBacked: boolean): Promise<StyleCadSnapshot> {
  const style = snapshot.inputs.styleNumber;
  if (!isStyleCadSnapshot(snapshot, style)) throw new Error('Incomplete or mismatched consumption report cannot be saved.');
  const text = JSON.stringify({snapshot, expectedSavedAt});
  if (new TextEncoder().encode(text).length > MAX_CAD_SNAPSHOT_BYTES) throw new Error('Project is too large to save. Reduce reference image file sizes and regenerate, or download a JSON backup.');
  if (cloudBacked) {
    const response = await fetch(endpoint(style), {method:'PUT', headers:{'Content-Type':'application/json'}, body:text, signal:AbortSignal.timeout(30000)});
    const data = await response.json().catch(() => ({}));
    if (response.status === 409) throw new Error('A newer report is already saved for this style. Reload the saved report before replacing it.');
    if (!response.ok || typeof data.savedAt !== 'string') throw new Error(data.error || 'Cloud save failed. Retry saving or download a JSON backup.');
    const saved = {...snapshot, savedAt:data.savedAt as string};
    index(saved);
    return saved;
  }
  const existing = await loadCadSnapshot(style, false);
  if (!matchingCadRevision(existing, expectedSavedAt)) throw new Error('Another report already exists. Load the saved report before replacing it.');
  const saved = {...snapshot, savedAt:new Date().toISOString()};
  localStorage.setItem(localKey(style), JSON.stringify(saved));
  index(saved);
  return saved;
}
