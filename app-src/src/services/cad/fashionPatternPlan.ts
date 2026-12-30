import type { MeasurementExtractionResult, ExtractedPomRow } from './universalCadTypes';

// Recognise a shaped trouser side-panel from the actual customer POMs, not a filename.
export function getPanelledTrouserPlan(chart: MeasurementExtractionResult) {
  const find = (pattern: RegExp) => chart.rows.find(row => pattern.test(row.description));
  const top = find(/\b(?:leg|side)[ -]panel\b.*\btop\b/i);
  const mid = find(/\b(?:leg|side)[ -]panel\b.*\bmid(?:dle)?\b/i);
  const bottom = find(/\b(?:leg|side)[ -]panel\b.*\bbottom\b/i);
  const frontRise = find(/\bfront[ -]rise\b/i);
  const backRise = find(/\bback[ -]rise\b/i);
  const inseam = find(/\binseam\b|\binside leg\b/i);
  if (!top || !mid || !bottom || !frontRise || !backRise || !inseam) return null;

  const ref = (label:string,row?:ExtractedPomRow) => {
    const base = row?.valuesBySize[chart.baseSize];
    return {
      label, code: row?.code ?? '—',
      display: base != null && Number.isFinite(base) && base > 0 ? `${base} ${row!.unit}` : 'TBC',
      pendingSizes: chart.sizeColumns.filter(size => {
        const v = row?.valuesBySize[size];
        return v == null || !Number.isFinite(v) || v <= 0;
      }),
    };
  };
  return {
    baseSize: chart.baseSize,
    controls: [
      ref('Front rise',frontRise), ref('Back rise',backRise),
      ref('Side panel — top width',top), ref('Side panel — mid width',mid), ref('Side panel — bottom width',bottom),
      ref('Inseam',inseam), ref('Relaxed waist',find(/\bwaist\b.*\brelaxed\b/i)),
      ref('Extended waist',find(/\bwaist\b.*\bextended\b/i)),
      ref('Waistband height',find(/\bwaistband height\b/i)),
      ref('Front pocket length',find(/\bfront pocket length\b/i)),
      ref('Front pocket top width',find(/\bfront pocket width\b/i)),
      ref('Front pocket opening',find(/\bfront pocket opening\b/i)),
      ref('Pocket placement from waistband',find(/\bpocket placement from waistband\b/i)),
      ref('Pocket placement from side seam',find(/\bpocket placement from side seam\b/i)),
      ref('Panel length / outseam (verify reference)',find(/\b(?:leg|side)[ -]panel\b.*\blength\b|\boutseam\b/i)),
    ],
    components: [
      {name:'Front leg main panels',qty:'2 mirrored',note:'Front rise, thigh, knee and hem; subtract the panel share, not a rectangular add-on.'},
      {name:'Back leg main panels',qty:'2 mirrored',note:'Back rise and seat shaping; match inseam and curved side-panel joins.'},
      {name:'Shaped outer leg panels',qty:'2 mirrored (confirm split)',note:'Top, mid and bottom widths; confirm length, curve and matching notches against sample.'},
      {name:'Waistband (front and back sections)',qty:'1 set',note:'Match relaxed/extended waist; confirm front construction and rear elastic casing on sample.'},
      {name:'Front pockets',qty:'2 if sample confirms',note:'Confirm pocket type, opening, position, shape, and whether self-fabric or pocketing is required.'},
      {name:'Elastic / loops / closure / facings',qty:'TBC',note:'Confirm actual construction; do not assume fly, rear pockets or elastic cut length.'},
    ],
  };
}
