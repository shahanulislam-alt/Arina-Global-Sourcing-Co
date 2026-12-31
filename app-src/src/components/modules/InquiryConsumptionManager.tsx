import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Calculator,
  Layers,
  Shirt,
  ArrowRight,
  Download,
  CheckCircle2,
  Cpu,
  Scale,
  Scissors,
  Sparkles,
  RefreshCw,
} from 'lucide-react';
import { DemoBadge } from '../common/DemoBadge';
import { UNIVERSAL_GARMENT_TEMPLATES, findTemplateById } from '../../services/cad/productTaxonomy';
import type { UniversalCadPipelineResult } from '../../services/cad/universalCadTypes';
import { CAD_ENGINE_REVISION, loadCadSnapshot, makeCadSnapshot, predatesWastageStandard, saveCadSnapshot } from '../../services/cad/styleCadSnapshot';
import { DEVELOPMENT_FOB_KEY, developmentFobHandoff } from '../../services/cad/developmentFobBridge';
import { runDepartmentConsumption, sweaterPanelsFromReport, type DepartmentForm, type SweaterPanels } from '../../services/departmentConsumption';
import { splitMainFabric } from '../../services/mainFabric';
import {
  cadResultToRecord,
  type ConsumptionDepartment,
  getLatestStyleConsumption,
  getStyleConsumptionByStyleNo,
  listStyleConsumptionRecords,
  normalizeStyleKey,
  saveStyleConsumptionRecord,
  StyleConsumptionRecord,
} from '../../services/styleConsumptionRegistry';
import { clearDraft, readDraft, writeDraft } from '../../services/workDrafts';
import { storageService } from '../../services/storageService';
import { STANDARD_WASTAGE_PCT } from '../../services/wastagePolicy';

const KNIT_TEMPLATE_OPTIONS = UNIVERSAL_GARMENT_TEMPLATES.filter((t) =>
  ['Circular Knit', 'Activewear', 'Sportswear', 'Swimwear', 'Underwear', 'Lingerie', 'Sleepwear', 'Kidswear', 'Babywear'].includes(
    t.productFamily
  )
);

const WOVEN_TEMPLATE_OPTIONS = UNIVERSAL_GARMENT_TEMPLATES.filter((t) =>
  ['Light Woven', 'Heavy Woven', 'Denim', 'Outerwear', 'Tailoring'].includes(t.productFamily)
);

type CadDeptFormState = DepartmentForm;

const FORM_FIELDS: (keyof CadDeptFormState)[] = ['styleNumber', 'buyerName', 'templateId', 'orderQuantity', 'fabricName', 'gsm', 'usableWidthInches', 'constructionType', 'wastagePct', 'priceUSD'];

function recordToFormState(rec: StyleConsumptionRecord, fallbackTemplateId: string): CadDeptFormState {
  return {
    styleNumber: rec.styleNumber,
    buyerName: rec.buyerName || '',
    templateId: rec.templateId || fallbackTemplateId,
    orderQuantity: rec.orderQuantity || 1,
    fabricName: rec.fabricName,
    gsm: rec.gsm,
    usableWidthInches: rec.usableWidthInches,
    constructionType: rec.constructionType === 'Tubular' ? 'Tubular' : 'Open-Width',
    wastagePct: rec.wastagePct,
    priceUSD: rec.mainFabricPriceUSD ?? rec.impliedFabricUnitPriceUSD,
  };
}

function emptyFormState(templateId: string, dept: 'knit' | 'woven'): CadDeptFormState {
  const fabric = findTemplateById(templateId).defaultFabrics[0];
  return {
    styleNumber: '',
    buyerName: '',
    templateId,
    orderQuantity: 1000,
    fabricName: fabric.fabrication,
    gsm: fabric.gsm,
    usableWidthInches: fabric.usableWidthInches,
    constructionType: fabric.constructionType,
    wastagePct: standardWastage(dept),
    priceUSD: fabric.priceUSD,
  };
}

const standardWastage = (dept: 'knit' | 'woven') => STANDARD_WASTAGE_PCT[dept === 'knit' ? 'Circular Knit' : 'Woven'];
const isOldRecord = (rec: StyleConsumptionRecord) => rec.department !== 'sweater' && (rec.engineRevision ?? 1) < CAD_ENGINE_REVISION;

interface DeptState {
  form: CadDeptFormState;
  report: StyleConsumptionRecord | null;
  /** Full CAD report when the style comes from CAD Studio or was just calculated. */
  result: UniversalCadPipelineResult | null;
  /** True when CAD Studio has a saved project for this style. */
  fromCad: boolean;
  /** The form as it was loaded. Anything different was typed by the user. */
  loaded?: CadDeptFormState;
}

// Typed but not yet calculated entries, kept per department and style.
const draftKey = (dept: string, style: string) => `consumption:${dept}:${normalizeStyleKey(style)}`;
const LAST_TAB = 'consumption:last-tab';
/** Marks a form as freshly loaded and puts back what was typed on it, unless its saved figures have changed. */
function withTypedEntries(dept: 'knit' | 'woven', state: DeptState): DeptState {
  const draft = readDraft<CadDeptFormState>(draftKey(dept, state.form.styleNumber));
  const usable = draft && (!state.report || draft.base === JSON.stringify(state.form));
  return { ...state, loaded: state.form, form: usable ? draft.value : state.form };
}

function initialDeptState(dept: 'knit' | 'woven'): DeptState {
  const templateId = dept === 'knit' ? 'tshirt_basic' : 'woven_shirt';
  const report = getLatestStyleConsumption(dept);
  if (!report) return { form: emptyFormState(templateId, dept), report: null, result: null, fromCad: false };
  const form = recordToFormState(report, templateId);
  return { form: isOldRecord(report) ? { ...form, wastagePct: standardWastage(dept) } : form, report, result: null, fromCad: false };
}

const EMPTY_SWEATER = {
  styleRef: '',
  buyerName: '',
  gauge: '12GG',
  yarnCount: '',
  orderQuantityPcs: 1000,
  yarnPricePerKgUSD: 0,
  frontBodyGrams: 0,
  backBodyGrams: 0,
  sleevesPairGrams: 0,
  neckRibGrams: 0,
  cuffAndBottomRibGrams: 0,
  wastagePct: STANDARD_WASTAGE_PCT.Knitwear as number,
};

export const InquiryConsumptionManager: React.FC<{
  onNavigateToCosting?: () => void;
  onNavigateToCad?: () => void;
  cloudBacked?: boolean;
}> = ({ onNavigateToCosting, onNavigateToCad, cloudBacked = true }) => {
  const [activeDept, setActiveDept] = useState<'knit' | 'woven' | 'sweater'>('knit');
  const [notification, setNotification] = useState<string | null>(null);
  const [registryRefreshTick, setRegistryRefreshTick] = useState(0);

  const [knit, setKnit] = useState<DeptState>(() => withTypedEntries('knit', initialDeptState('knit')));
  const [woven, setWoven] = useState<DeptState>(() => withTypedEntries('woven', initialDeptState('woven')));
  const setDept = (dept: 'knit' | 'woven', next: DeptState) => (dept === 'knit' ? setKnit : setWoven)(next);

  const [isCalculatingCad, setIsCalculatingCad] = useState<'knit' | 'woven' | null>(null);
  const [isLoadingStyle, setIsLoadingStyle] = useState(false);
  const [error, setError] = useState('');

  // Never calculate or save sample figures on navigation.
  const [sweaterLoaded, setSweaterLoaded] = useState(EMPTY_SWEATER);
  const [sweaterData, setSweaterData] = useState(() => readDraft<typeof EMPTY_SWEATER>(draftKey('sweater', ''))?.value ?? EMPTY_SWEATER);
  const loadSweater = (next: typeof EMPTY_SWEATER) => {
    const draft = readDraft<typeof EMPTY_SWEATER>(draftKey('sweater', next.styleRef));
    setSweaterLoaded(next);
    setSweaterData(draft && draft.base === JSON.stringify(next) ? draft.value : next);
  };
  const loadDept = (dept: 'knit' | 'woven', next: DeptState) => setDept(dept, withTypedEntries(dept, next));

  // Keep typed entries when the user leaves before calculating or saving.
  const keepTyped = (dept: 'knit' | 'woven' | 'sweater', style: string, form: object, loaded: object | undefined) => {
    if (!loaded) return;
    const base = JSON.stringify(loaded);
    if (JSON.stringify(form) === base) { clearDraft(draftKey(dept, style)); return; }
    writeDraft(draftKey(dept, style), form, base);
    if (dept === activeDept) writeDraft(LAST_TAB, dept);
  };
  useEffect(() => keepTyped('knit', knit.loaded?.styleNumber ?? '', knit.form, knit.loaded), [knit]);
  useEffect(() => keepTyped('woven', woven.loaded?.styleNumber ?? '', woven.form, woven.loaded), [woven]);
  useEffect(() => keepTyped('sweater', sweaterLoaded.styleRef, sweaterData, sweaterLoaded), [sweaterData, sweaterLoaded]);

  const sweaterNetGramsPc =
    sweaterData.frontBodyGrams +
    sweaterData.backBodyGrams +
    sweaterData.sleevesPairGrams +
    sweaterData.neckRibGrams +
    sweaterData.cuffAndBottomRibGrams;
  const sweaterTotalWastagePct = sweaterData.wastagePct;
  const sweaterGrossGramsPc = sweaterNetGramsPc * (1 + sweaterTotalWastagePct / 100);
  const sweaterNetKgPc = Number((sweaterNetGramsPc / 1000).toFixed(4));
  const sweaterKgPerPc = Number((sweaterGrossGramsPc / 1000).toFixed(4));
  const sweaterKgPerDoz = Number((sweaterGrossGramsPc * 12 / 1000).toFixed(3));
  const sweaterLbsPerDoz = Number((sweaterGrossGramsPc * 12 / 1000 * 2.20462).toFixed(2));

  const buildSweaterRecord = (): StyleConsumptionRecord => ({
    styleNumber: sweaterData.styleRef.trim(),
    styleName: `Sweater (${sweaterData.gauge} · ${sweaterData.yarnCount})`,
    buyerName: sweaterData.buyerName,
    department: 'sweater',
    productCategory: 'Flat Knit & Sweater',
    cadUnit: 'kg',
    netConsumptionPerPc: sweaterNetKgPc,
    grossConsumptionPerPc: sweaterKgPerPc,
    netKgPerPc: sweaterNetKgPc,
    netKgPerDzn: Number((sweaterNetKgPc * 12).toFixed(3)),
    grossKgPerPc: sweaterKgPerPc,
    grossKgPerDzn: sweaterKgPerDoz,
    grossYardsPerPc: 0,
    grossYardsPerDzn: 0,
    grossMetresPerPc: 0,
    grossMetresPerDzn: 0,
    fabricCostPerPcUSD: Number((sweaterKgPerPc * sweaterData.yarnPricePerKgUSD).toFixed(3)),
    fabricCostPerDznUSD: Number((sweaterKgPerDoz * sweaterData.yarnPricePerKgUSD).toFixed(2)),
    impliedFabricUnitPriceUSD: sweaterData.yarnPricePerKgUSD,
    fabricName: `${sweaterData.gauge} · ${sweaterData.yarnCount}`,
    gsm: 0,
    usableWidthInches: 0,
    constructionType: 'Flat Knit',
    wastagePct: Number(sweaterTotalWastagePct.toFixed(2)),
    orderQuantity: sweaterData.orderQuantityPcs,
    totalOrderGrossKg: Number((sweaterKgPerPc * sweaterData.orderQuantityPcs).toFixed(1)),
    totalOrderGrossYards: 0,
    fabricGroups: [
      {
        role: 'Main Yarn',
        fabrication: `${sweaterData.gauge} ${sweaterData.yarnCount}`,
        gsm: 0,
        constructionType: 'Flat Knit',
        usableWidthMeters: 0,
        markerLengthMeters: 0,
        markerEfficiencyPct: 100,
        netKgPerPc: sweaterNetKgPc,
        grossKgPerPc: sweaterKgPerPc,
        grossKgPerDzn: sweaterKgPerDoz,
        netYardsPerPc: 0,
        grossYardsPerPc: 0,
        grossYardsPerDzn: 0,
        fabricCostPerPcUSD: Number((sweaterKgPerPc * sweaterData.yarnPricePerKgUSD).toFixed(3)),
      },
    ],
    sourceEngine: 'Sweater Panel Yarn Engine',
    sweaterPanels: {
      frontBodyGrams: sweaterData.frontBodyGrams,
      backBodyGrams: sweaterData.backBodyGrams,
      sleevesPairGrams: sweaterData.sleevesPairGrams,
      neckRibGrams: sweaterData.neckRibGrams,
      cuffAndBottomRibGrams: sweaterData.cuffAndBottomRibGrams,
    },
    updatedAt: new Date().toISOString(),
  });

  const savedReportsForDept = useMemo(() => {
    void registryRefreshTick;
    return listStyleConsumptionRecords(activeDept);
  }, [activeDept, registryRefreshTick]);

  const styleLibraryOptions = useMemo(() => storageService.getStyles(), []);

  const libraryStyles = useMemo(() => {
    const saved = new Set(savedReportsForDept.map((r) => normalizeStyleKey(r.styleNumber)));
    return styleLibraryOptions.filter((st) => st.styleNumber?.trim() && !saved.has(normalizeStyleKey(st.styleNumber)));
  }, [savedReportsForDept, styleLibraryOptions]);

  const showNotification = (msg: string) => {
    setNotification(msg);
    setTimeout(() => setNotification(null), 6000);
  };

  const sweaterFromRecord = (rec: StyleConsumptionRecord, panels: SweaterPanels, gauge: string, yarnCount: string) =>
    loadSweater({
      styleRef: rec.styleNumber,
      buyerName: rec.buyerName,
      gauge,
      yarnCount,
      orderQuantityPcs: rec.orderQuantity || 1,
      yarnPricePerKgUSD: rec.mainFabricPriceUSD ?? rec.impliedFabricUnitPriceUSD,
      ...panels,
      wastagePct: rec.wastagePct,
    });

  /** Shows a style's actual figures: its CAD Studio project first, otherwise its saved consumption. */
  const openStyle = async (dept: ConsumptionDepartment, styleNo: string, userAction = true) => {
    const style = styleNo.trim();
    if (!style) return;
    setIsLoadingStyle(true);
    setError('');
    try {
      const snapshot = await loadCadSnapshot(style, cloudBacked);
      if (snapshot) {
        const report = snapshot.report;
        const rec = cadResultToRecord(report, undefined, snapshot.engineRevision ?? 1);
        if (rec.department === 'sweater') {
          const panels = sweaterPanelsFromReport(report);
          if (panels && report.sweaterYarnSummary) {
            sweaterFromRecord({ ...rec, wastagePct: predatesWastageStandard(snapshot) ? STANDARD_WASTAGE_PCT.Knitwear : rec.wastagePct }, panels, report.sweaterYarnSummary.gauge, report.sweaterYarnSummary.yarnCount);
          }
        } else {
          const form = recordToFormState(rec, report.styleMeta.templateId);
          loadDept(rec.department, {
            form: predatesWastageStandard(snapshot) ? { ...form, wastagePct: standardWastage(rec.department) } : form,
            report: rec, result: report, fromCad: true,
          });
        }
        setActiveDept(rec.department);
        if (userAction) showNotification(`Loaded ${rec.styleNumber} from CAD Studio${rec.department === dept ? '' : ` in the ${rec.department} department`}.`);
        return;
      }
      const rec = getStyleConsumptionByStyleNo(style);
      if (dept === 'sweater') {
        if (rec?.department === 'sweater' && rec.sweaterPanels) {
          const [gauge, ...yarn] = rec.fabricName.split(' · ');
          sweaterFromRecord(rec, rec.sweaterPanels, gauge, yarn.join(' · '));
        } else if (userAction) {
          loadSweater({ ...EMPTY_SWEATER, styleRef: style, buyerName: rec?.buyerName ?? sweaterData.buyerName });
          showNotification(`No panel weights are saved for ${style}. Enter the actual weights.`);
        }
        return;
      }
      const current = dept === 'knit' ? knit : woven;
      if (rec && rec.department === dept) {
        const form = recordToFormState(rec, current.form.templateId);
        loadDept(dept, { form: isOldRecord(rec) ? { ...form, wastagePct: standardWastage(dept) } : form, report: rec, result: null, fromCad: false });
      } else if (userAction) {
        const library = styleLibraryOptions.find((st) => normalizeStyleKey(st.styleNumber) === normalizeStyleKey(style));
        loadDept(dept, { form: { ...current.form, styleNumber: style, buyerName: library?.buyerName || current.form.buyerName }, report: null, result: null, fromCad: false });
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not load this style.');
    } finally {
      setIsLoadingStyle(false);
    }
  };

  // Start with the style last used in CAD Studio, so its actual consumption is what appears here.
  const openedRef = useRef(false);
  useEffect(() => {
    if (openedRef.current) return;
    openedRef.current = true;
    const lastTab = readDraft<'knit' | 'woven' | 'sweater'>(LAST_TAB)?.value;
    const unfinished = lastTab && (lastTab === 'sweater' ? sweaterData !== EMPTY_SWEATER : (lastTab === 'knit' ? knit : woven).form !== (lastTab === 'knit' ? knit : woven).loaded);
    const active = storageService.getActiveCadStyle() || knit.report?.styleNumber || woven.report?.styleNumber;
    if (active) void openStyle(knit.report?.styleNumber === active || !woven.report ? 'knit' : 'woven', active, false).then(() => { if (unfinished && lastTab) setActiveDept(lastTab); });
    else if (unfinished && lastTab) setActiveDept(lastTab);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleRunUniversalCadDept = async (dept: 'knit' | 'woven') => {
    const { form } = dept === 'knit' ? knit : woven;
    setIsCalculatingCad(dept);
    setError('');
    try {
      const snapshot = form.styleNumber.trim() ? await loadCadSnapshot(form.styleNumber, cloudBacked) : null;
      if (snapshot && cadResultToRecord(snapshot.report).department !== dept) {
        throw new Error(`${form.styleNumber} is saved in CAD Studio under another department. Select it from the list to open it there.`);
      }
      const { inputs, result, record } = await runDepartmentConsumption(form, dept, snapshot);
      // CAD Studio and this screen must hold the same figures for a style.
      if (snapshot) await saveCadSnapshot(makeCadSnapshot(inputs, result), snapshot.savedAt, cloudBacked);
      if (!record.isEstimate) saveStyleConsumptionRecord(record);
      // Calculated: the typed entries are now the saved figures.
      const calculated = recordToFormState(record, form.templateId);
      clearDraft(draftKey(dept, form.styleNumber));
      clearDraft(draftKey(dept, (dept === 'knit' ? knit : woven).loaded?.styleNumber ?? ''));
      setDept(dept, { form: calculated, loaded: calculated, report: record, result, fromCad: !!snapshot });
      setRegistryRefreshTick((t) => t + 1);
      showNotification(`Calculated ${record.styleNumber}: ${record.grossConsumptionPerPc} ${record.cadUnit}/pc including ${record.wastagePct}% wastage.`);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'The consumption could not be calculated.');
    } finally {
      setIsCalculatingCad(null);
    }
  };

  const reportMatchesForm = ({ form, report }: DeptState) => {
    if (!report || isOldRecord(report)) return false;
    const saved = recordToFormState(report, form.templateId);
    return FORM_FIELDS.every((k) => saved[k] === form[k]);
  };

  const sweaterProblem = !sweaterData.styleRef.trim() ? 'Enter the style number.'
    : sweaterNetGramsPc <= 0 ? 'Enter the actual panel weights.'
    : sweaterData.yarnPricePerKgUSD <= 0 ? 'Enter the yarn price.' : '';

  const handleSaveSweater = () => {
    if (sweaterProblem) { setError(sweaterProblem); return false; }
    setError('');
    const record = saveStyleConsumptionRecord(buildSweaterRecord());
    clearDraft(draftKey('sweater', sweaterLoaded.styleRef));
    setSweaterLoaded(sweaterData);
    setRegistryRefreshTick((t) => t + 1);
    showNotification(`Saved ${record.styleNumber}: ${sweaterLbsPerDoz} Lbs/Doz (${sweaterKgPerPc} kg/pc).`);
    return true;
  };

  const canPush = (dept: ConsumptionDepartment) => dept === 'sweater' ? !sweaterProblem : reportMatchesForm(dept === 'knit' ? knit : woven);

  const handlePushActiveToCosting = (dept: ConsumptionDepartment) => {
    const pushed = dept === 'sweater' ? sweaterData.styleRef : (dept === 'knit' ? knit : woven).report?.styleNumber;
    if (dept === 'sweater') {
      if (!handleSaveSweater()) return;
    } else {
      const { report, result } = dept === 'knit' ? knit : woven;
      if (!report || !canPush(dept)) return;
      if (report.isEstimate) {
        if (!result) return;
        try { sessionStorage.setItem(DEVELOPMENT_FOB_KEY, JSON.stringify(developmentFobHandoff(result))); }
        catch (e) { setError(e instanceof Error ? e.message : 'Could not open costing.'); return; }
      } else saveStyleConsumptionRecord(report);
    }
    if (pushed) storageService.setActiveCadStyle(pushed);
    onNavigateToCosting?.();
  };

  const handleExportCsv = () => {
    const rows = ['Department,Style No.,Buyer,Engine,Fabric / Yarn,Net/Pc,Gross/Pc,Gross/Doz,Efficiency %,Wastage %'];
    const knitReport = knit.report, wovenReport = woven.report;
    if (knitReport) {
      rows.push(
        `Knit,"${knitReport.styleNumber}","${knitReport.buyerName}","${knitReport.sourceEngine}","${knitReport.fabricName}",${knitReport.netKgPerPc} KG,${knitReport.grossKgPerPc} KG,${knitReport.grossKgPerDzn} KG,${knitReport.markerEfficiencyPct || 0}%,${knitReport.wastagePct}%`
      );
    }
    if (wovenReport) {
      rows.push(
        `Woven,"${wovenReport.styleNumber}","${wovenReport.buyerName}","${wovenReport.sourceEngine}","${wovenReport.fabricName}",${wovenReport.netConsumptionPerPc} YDS,${wovenReport.grossYardsPerPc} YDS,${wovenReport.grossYardsPerDzn} YDS,${wovenReport.markerEfficiencyPct || 0}%,${wovenReport.wastagePct}%`
      );
    }
    if (!sweaterProblem) rows.push(
      `Sweater,"${sweaterData.styleRef}","${sweaterData.buyerName}","Sweater Panel Yarn Engine","${sweaterData.gauge} ${sweaterData.yarnCount}",${sweaterNetGramsPc} g,${sweaterKgPerPc} KG,${sweaterKgPerDoz} KG (${sweaterLbsPerDoz} LBS),100%,${sweaterTotalWastagePct}%`
    );

    const encodedUri = encodeURI('data:text/csv;charset=utf-8,' + rows.join('\n'));
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `Arina_Global_Inquiry_Consumption_${activeDept.toUpperCase()}.csv`);
    document.body.appendChild(link);
    link.click();
    link.remove();
    showNotification(`Inquiry Consumption audit exported for ${activeDept.toUpperCase()} Department.`);
  };

  const renderStylePicker = (dept: ConsumptionDepartment, current: string) => {
    const listed = [...savedReportsForDept, ...libraryStyles].find((r) => normalizeStyleKey(r.styleNumber) === normalizeStyleKey(current));
    if (!savedReportsForDept.length && !libraryStyles.length) return null;
    return (
    <label className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs font-semibold text-slate-700">
      Open a style
      <select
        value={listed?.styleNumber ?? current.trim()}
        disabled={isLoadingStyle || isCalculatingCad !== null}
        onChange={(e) => void openStyle(dept, e.target.value)}
        className="max-w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-bold text-slate-900 focus:border-teal-500 focus:outline-none"
      >
        <option value="">-- Select a style --</option>
        {!listed && current.trim() && <option value={current.trim()}>{current.trim()}</option>}
        {savedReportsForDept.length > 0 && <optgroup label="Saved consumption">
          {savedReportsForDept.map((rec) => (
            <option key={rec.styleNumber} value={rec.styleNumber}>
              {rec.styleNumber} ({rec.grossConsumptionPerPc} {rec.cadUnit}/pc{isOldRecord(rec) ? ', old' : ''})
            </option>
          ))}
        </optgroup>}
        {libraryStyles.length > 0 && <optgroup label="Style Library">
          {libraryStyles.map((st) => <option key={st.id} value={st.styleNumber}>{st.styleNumber} — {st.styleName}</option>)}
        </optgroup>}
      </select>
    </label>
    );
  };

  const renderCadDepartment = (dept: 'knit' | 'woven') => {
    const isKnit = dept === 'knit';
    const state = isKnit ? knit : woven;
    const { form, report, fromCad } = state;
    const setForm = (next: CadDeptFormState) => setDept(dept, { ...state, form: next });
    const old = !!report && isOldRecord(report);
    const upToDate = reportMatchesForm(state);
    const mainLine = report ? splitMainFabric(report.fabricGroups).main : null;
    const badge = !report ? '' : old ? 'OLD CALCULATION' : !upToDate ? 'INPUTS CHANGED' : report.isEstimate ? 'ESTIMATED MARKER'
      : report.measurementSource === 'buyer' ? 'BUYER MEASUREMENTS' : 'STANDARD SIZES';
    const busy = isLoadingStyle || isCalculatingCad !== null;
    const templates = isKnit ? KNIT_TEMPLATE_OPTIONS : WOVEN_TEMPLATE_OPTIONS;
    const accentBorder = isKnit ? 'border-teal-200' : 'border-sky-200';
    const accentBg = isKnit ? 'bg-teal-600 hover:bg-teal-500' : 'bg-sky-600 hover:bg-sky-500';
    const accentText = isKnit ? 'text-teal-700' : 'text-sky-700';

    return (
      <div className="space-y-6 animate-in fade-in">
        {/* Universal CAD Integration Banner */}
        <div className="rounded-xl border border-emerald-200 bg-gradient-to-r from-emerald-50/80 via-white to-teal-50/70 p-4 shadow-2xs flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#13291F] text-[#c7ed45]">
              <Scissors className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-xs sm:text-sm font-bold text-slate-900">
                {isKnit ? 'Knit' : 'Woven'} Consumption Follows Universal AI Apparel CAD Process
              </h2>
              <p className="text-[11px] text-slate-600">
                Uses the buyer measurements, size ratio and fabrics saved for the style in <strong>CAD Studio</strong>. Without a saved CAD project, the template&apos;s standard sizes are used.
              </p>
            </div>
          </div>

          {onNavigateToCad && (
            <button
              type="button"
              onClick={onNavigateToCad}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-bold text-slate-800 hover:bg-slate-50 shadow-2xs"
            >
              <Sparkles className="h-3.5 w-3.5 text-teal-600" />
              <span>Open Full Universal AI CAD Studio</span>
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* CAD Style & Fabric Controls */}
          <div className="lg:col-span-2 rounded-xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                {isKnit ? (
                  <Shirt className="h-4 w-4 text-teal-600" />
                ) : (
                  <Layers className="h-4 w-4 text-sky-600" />
                )}
                <span>
                  {isKnit ? 'Knit CAD Parameters & Style Sync' : 'Woven CAD Parameters & Style Sync'}
                </span>
              </h3>
              <span className="text-[11px] font-mono text-teal-800 font-bold bg-teal-50 px-2.5 py-0.5 rounded">
                Engine: executeUniversalCadPipeline (Polygon Nesting + Shrinkage)
              </span>
            </div>

            {/* Load Saved CAD Consumption Report by Style No. */}
            {renderStylePicker(dept, form.styleNumber)}

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Style No. (Auto-Links Costing)
                </label>
                <input
                  type="text"
                  list={`style-list-${dept}`}
                  value={form.styleNumber}
                  onChange={(e) => setDept(dept, { ...state, form: { ...form, styleNumber: e.target.value }, fromCad: false })}
                  onBlur={(e) => {
                    if (normalizeStyleKey(e.target.value) !== normalizeStyleKey(report?.styleNumber ?? '')) void openStyle(dept, e.target.value);
                  }}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-slate-900 font-bold focus:border-teal-500 focus:outline-none"
                  placeholder="Enter the style number"
                />
                <datalist id={`style-list-${dept}`}>
                  {styleLibraryOptions.map((st) => (
                    <option key={st.id} value={st.styleNumber}>
                      {st.styleName}
                    </option>
                  ))}
                </datalist>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Buyer Name</label>
                <input
                  type="text"
                  value={form.buyerName}
                  onChange={(e) => setForm({ ...form, buyerName: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-slate-900 font-medium focus:border-teal-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Universal CAD Product Template
                </label>
                <select
                  value={form.templateId}
                  disabled={fromCad}
                  title={fromCad ? 'Set in CAD Studio for this style' : undefined}
                  onChange={(e) => {
                    const tpl = templates.find((t) => t.id === e.target.value);
                    const p = tpl?.defaultFabrics[0];
                    setForm({
                      ...form,
                      templateId: e.target.value,
                      fabricName: p?.fabrication || form.fabricName,
                      gsm: p?.gsm || form.gsm,
                      usableWidthInches: p?.usableWidthInches || form.usableWidthInches,
                      constructionType: p?.constructionType || form.constructionType,
                      priceUSD: p?.priceUSD || form.priceUSD,
                    });
                  }}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-slate-900 font-bold focus:border-teal-500 focus:outline-none"
                >
                  {templates.map((tpl) => (
                    <option key={tpl.id} value={tpl.id}>
                      {tpl.name} ({tpl.productFamily})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <div className="sm:col-span-2">
                <label className="block font-semibold text-slate-700 mb-1">
                  Primary Shell Fabrication
                </label>
                <input
                  type="text"
                  value={form.fabricName}
                  onChange={(e) => setForm({ ...form, fabricName: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-slate-900 focus:border-teal-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Construction Mode</label>
                <select
                  value={form.constructionType}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      constructionType: e.target.value as 'Open-Width' | 'Tubular',
                    })
                  }
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-slate-900 font-semibold focus:border-teal-500 focus:outline-none"
                >
                  <option value="Open-Width">Open-Width</option>
                  {isKnit && <option value="Tubular">Tubular</option>}
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Order Qty (Pcs)</label>
                <input
                  type="number"
                  min={1}
                  value={form.orderQuantity}
                  onChange={(e) =>
                    setForm({ ...form, orderQuantity: Math.max(1, parseInt(e.target.value, 10) || 1) })
                  }
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-slate-900 font-bold focus:border-teal-500 focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Shell Fabric GSM</label>
                <input
                  type="number"
                  value={form.gsm}
                  onChange={(e) => setForm({ ...form, gsm: parseFloat(e.target.value) || 0 })}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-slate-900 font-bold focus:border-teal-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Usable Width (Inch)
                </label>
                <input
                  type="number"
                  value={form.usableWidthInches}
                  onChange={(e) =>
                    setForm({ ...form, usableWidthInches: parseFloat(e.target.value) || 0 })
                  }
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-slate-900 font-bold focus:border-teal-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Fabric Wastage % <span className="font-normal text-slate-500">(standard {STANDARD_WASTAGE_PCT[isKnit ? 'Circular Knit' : 'Woven']}%)</span>
                </label>
                <input
                  type="number"
                  step="0.5"
                  value={form.wastagePct}
                  onChange={(e) => setForm({ ...form, wastagePct: parseFloat(e.target.value) || 0 })}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 font-bold text-amber-600 focus:border-teal-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Shell Fabric Price ($/{isKnit ? 'Kg' : 'Yd'})
                </label>
                <input
                  type="number"
                  step="0.1"
                  value={form.priceUSD}
                  onChange={(e) => setForm({ ...form, priceUSD: parseFloat(e.target.value) || 0 })}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 font-bold text-slate-900 focus:border-teal-500 focus:outline-none"
                />
              </div>
            </div>

            <div className="pt-1 flex flex-wrap items-center justify-between gap-3">
              <span className="text-[11px] text-slate-500">
                {fromCad ? 'Measurements and size ratio come from this style in CAD Studio. Saving here updates CAD Studio too.' : 'No CAD project found for this style: standard template sizes will be used.'}
              </span>
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleRunUniversalCadDept(dept)}
                className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-bold text-white shadow-xs transition-colors ${accentBg} disabled:opacity-60`}
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${isCalculatingCad === dept ? 'animate-spin' : ''}`}
                />
                <span>
                  {isCalculatingCad === dept
                    ? 'Running Universal CAD Marker...'
                    : 'Calculate & Save by Style No.'}
                </span>
              </button>
            </div>
          </div>

          {/* Results Summary Card */}
          <div
            className={`rounded-xl border ${accentBorder} bg-gradient-to-br from-slate-50 via-white to-teal-50/40 p-5 shadow-xs flex flex-col justify-between space-y-4`}
          >
            <div>
              <div className="flex items-center justify-between pb-3 border-b border-slate-200">
                <span className={`text-xs font-bold uppercase tracking-wider ${accentText}`}>
                  {isKnit ? 'Knit' : 'Woven'} CAD Consumption
                </span>
                {badge && <span className={`rounded px-2 py-0.5 text-[10px] font-bold ${upToDate && report?.measurementSource === 'buyer' && !report.isEstimate ? 'bg-emerald-800 text-white' : 'bg-amber-100 text-amber-900'}`}>
                  {badge}
                </span>}
              </div>

              {report ? (
                <div className="space-y-2.5 pt-3">
                  {(old || !upToDate) && <p role="alert" className="rounded-lg border border-amber-300 bg-amber-50 p-2 text-xs font-semibold text-amber-900">
                    {old ? 'These figures are from an old calculation.' : 'Inputs changed since this result.'} Select Calculate &amp; Save to update them.
                  </p>}
                  {upToDate && report.measurementSource === 'standard' && <p className="rounded-lg border border-amber-300 bg-amber-50 p-2 text-xs text-amber-900">
                    Based on the template&apos;s standard sizes, not your buyer&apos;s measurement chart. For the actual consumption, add the chart to this style in CAD Studio.
                  </p>}
                  <div className="bg-white p-3 rounded-lg border border-slate-200">
                    <span className="text-[10px] font-bold text-slate-400 uppercase block">
                      {isKnit ? 'Total KG per Dozen (all fabrics)' : `${mainLine?.role ?? 'Shell'} Yards per Dozen`}
                    </span>
                    <div className="flex items-baseline gap-1.5 mt-0.5">
                      <span className="text-2xl font-black text-slate-900">
                        {isKnit ? report.grossKgPerDzn : report.grossYardsPerDzn}
                      </span>
                      <span className={`text-xs font-bold ${accentText}`}>
                        {isKnit ? 'KG / DOZEN' : 'YDS / DOZEN'}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      {isKnit
                        ? `Net: ${report.netKgPerDzn} kg/dzn (${report.netKgPerPc} kg/pc)`
                        : `Also: ${report.grossMetresPerDzn} m/dzn · ${mainLine?.grossKgPerDzn ?? report.grossKgPerDzn} kg/dzn`}
                    </p>
                  </div>

                  <div className="bg-white p-3 rounded-lg border border-slate-200">
                    <span className="text-[10px] font-bold text-slate-400 uppercase block">
                      Per Piece Consumption (Auto-Fed to Costing)
                    </span>
                    <div className="flex items-baseline gap-1.5 mt-0.5">
                      <span className="text-lg font-extrabold text-slate-800">
                        {report.grossConsumptionPerPc}
                      </span>
                      <span className="text-xs font-semibold text-slate-600">
                        {report.cadUnit.toUpperCase()} / PC · without wastage {report.netConsumptionPerPc}
                      </span>
                    </div>
                  </div>

                  <div className="bg-white p-3 rounded-lg border border-slate-200 text-xs space-y-1">
                    <div className="flex justify-between text-slate-600">
                      <span>Style No. Saved:</span>
                      <span className="font-bold text-slate-900">{report.styleNumber}</span>
                    </div>
                    <div className="flex justify-between text-slate-600">
                      <span>CAD Marker Efficiency:</span>
                      <span className="font-semibold text-slate-800">
                        {report.markerEfficiencyPct ?? 0}%
                      </span>
                    </div>
                    <div className="flex justify-between text-slate-600">
                      <span>Fabric Cost / Pc:</span>
                      <span className="font-bold text-emerald-700">
                        ${report.fabricCostPerPcUSD.toFixed(3)} (${report.fabricCostPerDznUSD.toFixed(2)}/dzn)
                      </span>
                    </div>
                    {(report.otherFabricsCostPerPcUSD ?? 0) > 0 && <div className="flex justify-between text-slate-600">
                      <span>Other fabrics, included in cost:</span>
                      <span className="font-semibold text-slate-800">${report.otherFabricsCostPerPcUSD!.toFixed(3)}</span>
                    </div>}
                    <div className="flex justify-between text-slate-600 border-t border-slate-100 pt-1">
                      <span>Order Total ({report.orderQuantity.toLocaleString()} pcs):</span>
                      <span className="font-black text-slate-900">
                        {isKnit
                          ? `${report.totalOrderGrossKg.toLocaleString()} KG`
                          : `${report.totalOrderGrossYards.toLocaleString()} YDS`}
                      </span>
                    </div>
                  </div>
                </div>
              ) : (
                <p className="py-8 text-xs text-slate-500 text-center">
                  {isCalculatingCad === dept ? 'Computing marker consumption…' : 'Choose a style and run Universal CAD Consumption, or load a saved report.'}
                </p>
              )}
            </div>

            <button
              type="button"
              disabled={!upToDate || busy}
              onClick={() => handlePushActiveToCosting(dept)}
              className={`w-full rounded-lg py-2.5 text-xs font-bold text-white shadow-xs transition-colors text-center ${accentBg} disabled:opacity-50`}
            >
              Send to FOB Costing{report ? ` (${report.styleNumber})` : ''}
            </button>
          </div>
        </div>

        {/* Universal CAD Multi-Fabric Group Breakdown Table */}
        {report && report.fabricGroups.length > 0 && (
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  Universal CAD Multi-Fabric Marker Breakdown — {report.styleNumber}
                </h3>
                <p className="text-xs text-slate-500">
                  Separate CAD polygon markers & consumption per fabric role ({report.productCategory})
                </p>
              </div>
              <span className="rounded-full bg-emerald-50 border border-emerald-200 px-3 py-1 text-[11px] font-bold text-emerald-800">
                Each fabric is bought separately
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-[11px] uppercase tracking-wider text-slate-500">
                    <th className="py-2.5 px-3 font-bold">Fabric Role</th>
                    <th className="py-2.5 px-3 font-bold">Fabrication</th>
                    <th className="py-2.5 px-3 font-bold text-right">GSM</th>
                    <th className="py-2.5 px-3 font-bold text-right">Marker (m)</th>
                    <th className="py-2.5 px-3 font-bold text-right">Eff. %</th>
                    <th className="py-2.5 px-3 font-bold text-right">Net Kg/Pc</th>
                    <th className="py-2.5 px-3 font-bold text-right">Gross Kg/Dzn</th>
                    <th className="py-2.5 px-3 font-bold text-right">Gross Yds/Dzn</th>
                    <th className="py-2.5 px-3 font-bold text-right">Cost/Pc</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {report.fabricGroups.map((g, i) => (
                    <tr key={`${g.role}-${i}`} className="hover:bg-slate-50/70">
                      <td className="py-2.5 px-3 font-bold text-slate-900">{g.role}</td>
                      <td className="py-2.5 px-3 text-slate-700">{g.fabrication}</td>
                      <td className="py-2.5 px-3 text-right font-semibold">{g.gsm}</td>
                      <td className="py-2.5 px-3 text-right font-mono">{g.markerLengthMeters} m</td>
                      <td className="py-2.5 px-3 text-right font-semibold text-teal-700">
                        {g.markerEfficiencyPct}%
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono">{g.netKgPerPc}</td>
                      <td className="py-2.5 px-3 text-right font-bold text-slate-900">
                        {g.grossKgPerDzn}
                      </td>
                      <td className="py-2.5 px-3 text-right font-bold text-sky-700">
                        {g.grossYardsPerDzn}
                      </td>
                      <td className="py-2.5 px-3 text-right font-bold text-emerald-700">
                        ${g.fabricCostPerPcUSD.toFixed(3)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2.5">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-600 text-white shadow-xs">
                <Calculator className="h-5 w-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h1 className="text-xl font-bold tracking-tight text-slate-900">
                    Inquiry Consumption (Knit / Woven / Sweater Dept)
                  </h1>
                  <DemoBadge label="CAD & COSTING AUTO-SYNC" />
                </div>
                <p className="text-xs text-slate-500">
                  Knit and Woven use each style&apos;s CAD Studio measurements; Sweater uses actual panel weights.
                </p>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-2xs hover:bg-slate-50 transition-colors"
            >
              <Download className="h-4 w-4 text-slate-500" />
              <span>Export Audit Sheet</span>
            </button>

            {onNavigateToCosting && (
              <button
                onClick={() => handlePushActiveToCosting(activeDept)}
                disabled={!canPush(activeDept) || isLoadingStyle || isCalculatingCad !== null}
                className="disabled:cursor-not-allowed disabled:opacity-50 inline-flex items-center gap-1.5 rounded-lg bg-[#0f1c3f] px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-slate-800 transition-colors"
              >
                <span>Push to FOB Costing</span>
                <ArrowRight className="h-4 w-4 text-teal-400" />
              </button>
            )}
          </div>
        </div>

        {notification && (
          <div className="mt-4 rounded-lg bg-teal-50 border border-teal-200 p-3 text-xs text-teal-800 flex items-center justify-between animate-in fade-in">
            <div className="flex items-center gap-2 font-medium">
              <CheckCircle2 className="h-4 w-4 text-teal-600" />
              <span>{notification}</span>
            </div>
            <button onClick={() => setNotification(null)} className="text-teal-600 hover:text-teal-900 font-bold">
              ✕
            </button>
          </div>
        )}
      </div>

      {error && <p role="alert" className="rounded-lg border border-rose-300 bg-rose-50 p-3 text-xs font-semibold text-rose-800">{error}</p>}
      {isLoadingStyle && <p role="status" className="text-xs text-slate-600">Loading the style&apos;s CAD report…</p>}

      {/* Department Selector Tabs */}
      <div className="flex items-center border-b border-slate-200 bg-white px-4 rounded-t-xl gap-2 overflow-x-auto">
        <button
          onClick={() => setActiveDept('knit')}
          className={`flex items-center gap-2 py-3 px-4 text-xs font-bold border-b-2 transition-all whitespace-nowrap ${
            activeDept === 'knit'
              ? 'border-teal-600 text-teal-700 bg-teal-50/30'
              : 'border-transparent text-slate-600 hover:text-slate-900'
          }`}
        >
          <Cpu className="h-4 w-4 text-teal-600" />
          <span>Knit Department (Universal CAD)</span>
        </button>

        <button
          onClick={() => setActiveDept('woven')}
          className={`flex items-center gap-2 py-3 px-4 text-xs font-bold border-b-2 transition-all whitespace-nowrap ${
            activeDept === 'woven'
              ? 'border-sky-600 text-sky-700 bg-sky-50/30'
              : 'border-transparent text-slate-600 hover:text-slate-900'
          }`}
        >
          <Layers className="h-4 w-4 text-sky-600" />
          <span>Woven Department (Universal CAD)</span>
        </button>

        <button
          onClick={() => setActiveDept('sweater')}
          className={`flex items-center gap-2 py-3 px-4 text-xs font-bold border-b-2 transition-all whitespace-nowrap ${
            activeDept === 'sweater'
              ? 'border-amber-600 text-amber-800 bg-amber-50/30'
              : 'border-transparent text-slate-600 hover:text-slate-900'
          }`}
        >
          <Scale className="h-4 w-4 text-amber-600" />
          <span>Sweater Department (Gauge & Lbs/Doz)</span>
        </button>
      </div>

      {/* DEPARTMENT 1: KNIT (UNIVERSAL AI CAD) */}
      {activeDept === 'knit' && renderCadDepartment('knit')}

      {/* DEPARTMENT 2: WOVEN (UNIVERSAL AI CAD) */}
      {activeDept === 'woven' && renderCadDepartment('woven')}

      {/* DEPARTMENT 3: SWEATER (STANDALONE YARN / PANEL PROCESS + AUTO STYLE SYNC) */}
      {activeDept === 'sweater' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 animate-in fade-in">
          <div className="lg:col-span-2 rounded-xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
              <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <Scale className="h-4 w-4 text-amber-600" />
                <span>Fully-Fashioned Sweater Panel Weight Breakdown</span>
              </h2>
              <span className="text-[11px] font-mono text-amber-700 font-bold bg-amber-50 px-2.5 py-0.5 rounded">
                Actual panel grams + wastage % = Lbs/Dozen
              </span>
            </div>

            {renderStylePicker('sweater', sweaterData.styleRef)}

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Style No. (Auto-Links Costing)
                </label>
                <input
                  type="text"
                  value={sweaterData.styleRef}
                  onChange={(e) => setSweaterData({ ...sweaterData, styleRef: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-slate-900 font-bold focus:border-amber-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Knitting Gauge</label>
                <select
                  value={sweaterData.gauge}
                  onChange={(e) => setSweaterData({ ...sweaterData, gauge: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-slate-900 font-bold focus:border-amber-500 focus:outline-none"
                >
                  <option value="3GG">3GG (Heavy Chunky)</option>
                  <option value="5GG">5GG (Mid Chunky)</option>
                  <option value="7GG">7GG (Standard Classic)</option>
                  <option value="12GG">12GG (Fine Knit)</option>
                  <option value="14GG">14GG (Extra Fine Merino)</option>
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Yarn Count</label>
                <input
                  type="text"
                  value={sweaterData.yarnCount}
                  onChange={(e) => setSweaterData({ ...sweaterData, yarnCount: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-slate-900 font-semibold focus:border-amber-500 focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Buyer Name</label>
                <input
                  type="text"
                  value={sweaterData.buyerName}
                  onChange={(e) => setSweaterData({ ...sweaterData, buyerName: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-slate-900 font-medium focus:border-amber-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Order Quantity (Pcs)</label>
                <input
                  type="number"
                  min={1}
                  value={sweaterData.orderQuantityPcs}
                  onChange={(e) =>
                    setSweaterData({
                      ...sweaterData,
                      orderQuantityPcs: Math.max(1, parseInt(e.target.value, 10) || 1),
                    })
                  }
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-slate-900 font-bold focus:border-amber-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Yarn Price ($/Kg)</label>
                <input
                  type="number"
                  step="0.1"
                  value={sweaterData.yarnPricePerKgUSD}
                  onChange={(e) =>
                    setSweaterData({
                      ...sweaterData,
                      yarnPricePerKgUSD: parseFloat(e.target.value) || 0,
                    })
                  }
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-slate-900 font-bold focus:border-amber-500 focus:outline-none"
                />
              </div>
            </div>

            {/* Individual Panel Weights */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Front Body (Grams)</label>
                <input
                  type="number"
                  value={sweaterData.frontBodyGrams}
                  onChange={(e) =>
                    setSweaterData({ ...sweaterData, frontBodyGrams: parseFloat(e.target.value) || 0 })
                  }
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-slate-900 font-bold focus:border-amber-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Back Body (Grams)</label>
                <input
                  type="number"
                  value={sweaterData.backBodyGrams}
                  onChange={(e) =>
                    setSweaterData({ ...sweaterData, backBodyGrams: parseFloat(e.target.value) || 0 })
                  }
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-slate-900 font-bold focus:border-amber-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Sleeves Pair (Grams)</label>
                <input
                  type="number"
                  value={sweaterData.sleevesPairGrams}
                  onChange={(e) =>
                    setSweaterData({ ...sweaterData, sleevesPairGrams: parseFloat(e.target.value) || 0 })
                  }
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-slate-900 font-bold focus:border-amber-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Neck / Collar Rib (Grams)</label>
                <input
                  type="number"
                  value={sweaterData.neckRibGrams}
                  onChange={(e) =>
                    setSweaterData({ ...sweaterData, neckRibGrams: parseFloat(e.target.value) || 0 })
                  }
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-slate-900 focus:border-amber-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Cuff & Bottom Ribs (Grams)</label>
                <input
                  type="number"
                  value={sweaterData.cuffAndBottomRibGrams}
                  onChange={(e) =>
                    setSweaterData({
                      ...sweaterData,
                      cuffAndBottomRibGrams: parseFloat(e.target.value) || 0,
                    })
                  }
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-slate-900 font-bold focus:border-amber-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Knitwear Wastage % <span className="font-normal text-slate-500">(standard {STANDARD_WASTAGE_PCT.Knitwear}%)</span></label>
                <input
                  type="number"
                  value={sweaterData.wastagePct}
                  onChange={(e) => setSweaterData({ ...sweaterData, wastagePct: Math.min(50, Math.max(0, parseFloat(e.target.value) || 0)) })}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-slate-900 font-bold text-amber-700 focus:border-amber-500 focus:outline-none"
                />
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-amber-200 bg-gradient-to-br from-amber-50/50 via-white to-slate-50 p-5 shadow-xs flex flex-col justify-between space-y-4">
            <div>
              <div className="flex items-center justify-between pb-3 border-b border-amber-100">
                <span className="text-xs font-bold uppercase tracking-wider text-amber-800">
                  Sweater Inquiry Result
                </span>
                <span className="rounded bg-amber-600 text-white font-mono text-[10px] px-2 py-0.5 font-bold">
                  {sweaterData.gauge} GAUGE
                </span>
              </div>

              <div className="space-y-3 pt-3">
                <div className="bg-white p-3 rounded-lg border border-amber-100">
                  <span className="text-[10px] font-bold text-slate-400 uppercase block">
                    Gross Weight per Dozen
                  </span>
                  <div className="flex items-baseline gap-1 mt-0.5">
                    <span className="text-2xl font-black text-slate-900">{sweaterLbsPerDoz}</span>
                    <span className="text-xs font-bold text-amber-700">LBS / DOZ ({sweaterKgPerDoz} KG)</span>
                  </div>
                </div>

                <div className="bg-white p-3 rounded-lg border border-amber-100">
                  <span className="text-[10px] font-bold text-slate-400 uppercase block">
                    Gross Weight per Piece
                  </span>
                  <div className="flex items-baseline gap-1 mt-0.5">
                    <span className="text-lg font-extrabold text-slate-800">{sweaterGrossGramsPc.toFixed(0)}</span>
                    <span className="text-xs font-semibold text-slate-600">Grams ({sweaterKgPerPc} KG)</span>
                  </div>
                </div>

                <div className="bg-white p-3 rounded-lg border border-amber-100 text-xs space-y-1">
                  <div className="flex justify-between text-slate-600">
                    <span>Net Garment Panels:</span>
                    <span className="font-semibold text-slate-800">{sweaterNetGramsPc} g</span>
                  </div>
                  <div className="flex justify-between text-slate-600">
                    <span>Total Waste ({sweaterTotalWastagePct.toFixed(1)}%):</span>
                    <span className="font-semibold text-amber-700">
                      +{(sweaterGrossGramsPc - sweaterNetGramsPc).toFixed(1)} g
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <button
              onClick={() => handlePushActiveToCosting('sweater')}
              disabled={!!sweaterProblem}
              className="disabled:cursor-not-allowed disabled:opacity-50 w-full rounded-lg bg-amber-600 py-2.5 text-xs font-bold text-white shadow-xs hover:bg-amber-500 transition-colors text-center"
            >
              Save &amp; Send to FOB Costing
            </button>
            <button type="button" onClick={handleSaveSweater} disabled={!!sweaterProblem} className="w-full rounded-lg border border-amber-600 bg-white py-2 text-xs font-bold text-amber-800 hover:bg-amber-50 disabled:cursor-not-allowed disabled:opacity-50">Save by Style No.</button>
            {sweaterProblem && <p className="text-xs text-amber-900">{sweaterProblem}</p>}
          </div>
        </div>
      )}
    </div>
  );
};
