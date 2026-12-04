import React, { useEffect, useMemo, useState } from 'react';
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
import { UNIVERSAL_GARMENT_TEMPLATES } from '../../services/cad/productTaxonomy';
import {
  getLatestStyleConsumption,
  getStyleConsumptionByStyleNo,
  listStyleConsumptionRecords,
  runUniversalCadConsumptionByStyle,
  saveStyleConsumptionRecord,
  StyleConsumptionRecord,
} from '../../services/styleConsumptionRegistry';
import { storageService } from '../../services/storageService';

const KNIT_TEMPLATE_OPTIONS = UNIVERSAL_GARMENT_TEMPLATES.filter((t) =>
  ['Circular Knit', 'Activewear', 'Sportswear', 'Swimwear', 'Underwear', 'Lingerie', 'Sleepwear', 'Kidswear', 'Babywear'].includes(
    t.productFamily
  )
);

const WOVEN_TEMPLATE_OPTIONS = UNIVERSAL_GARMENT_TEMPLATES.filter((t) =>
  ['Light Woven', 'Heavy Woven', 'Denim', 'Outerwear', 'Tailoring'].includes(t.productFamily)
);

interface CadDeptFormState {
  styleNumber: string;
  buyerName: string;
  templateId: string;
  orderQuantity: number;
  fabricName: string;
  gsm: number;
  usableWidthInches: number;
  constructionType: 'Open-Width' | 'Tubular';
  wastagePct: number;
  priceUSD: number;
}

function recordToFormState(
  rec: StyleConsumptionRecord,
  fallbackTemplateId: string
): CadDeptFormState {
  return {
    styleNumber: rec.styleNumber,
    buyerName: rec.buyerName || 'Arina Sourcing Buyer',
    templateId: rec.templateId || fallbackTemplateId,
    orderQuantity: rec.orderQuantity || 5000,
    fabricName: rec.fabricName,
    gsm: rec.gsm,
    usableWidthInches: rec.usableWidthInches,
    constructionType: rec.constructionType === 'Tubular' ? 'Tubular' : 'Open-Width',
    wastagePct: rec.wastagePct,
    priceUSD: rec.impliedFabricUnitPriceUSD || 6.5,
  };
}

function templateToDefaultFormState(
  templateId: string,
  dept: 'knit' | 'woven'
): CadDeptFormState {
  const tpl =
    UNIVERSAL_GARMENT_TEMPLATES.find((t) => t.id === templateId) ||
    UNIVERSAL_GARMENT_TEMPLATES[0];
  const primary = tpl.defaultFabrics[0];
  const waste = primary
    ? Number(
        (
          (primary.processWastagePct.knittingOrWeavingPct || 0) +
          (primary.processWastagePct.dyeingFinishingPct || 0) +
          (primary.processWastagePct.cuttingRoomEndRemnantPct || 0)
        ).toFixed(2)
      )
    : 5.5;

  return {
    styleNumber: dept === 'knit' ? 'AGS-CAD-2026-TS01' : 'AR-WV-5011',
    buyerName: dept === 'knit' ? 'H&M Hennes & Mauritz GBC' : 'Next Sourcing Limited',
    templateId: tpl.id,
    orderQuantity: 5000,
    fabricName: primary?.fabrication || tpl.name,
    gsm: primary?.gsm || (dept === 'knit' ? 180 : 140),
    usableWidthInches: primary?.usableWidthInches || 58,
    constructionType: primary?.constructionType || 'Open-Width',
    wastagePct: waste,
    priceUSD: primary?.priceUSD || (dept === 'knit' ? 6.8 : 3.9),
  };
}

export const InquiryConsumptionManager: React.FC<{
  onNavigateToCosting?: () => void;
  onNavigateToCad?: () => void;
}> = ({ onNavigateToCosting, onNavigateToCad }) => {
  const [activeDept, setActiveDept] = useState<'knit' | 'woven' | 'sweater'>('knit');
  const [notification, setNotification] = useState<string | null>(null);
  const [registryRefreshTick, setRegistryRefreshTick] = useState(0);

  // Saved CAD Reports per department
  const [knitReport, setKnitReport] = useState<StyleConsumptionRecord | null>(() =>
    getLatestStyleConsumption('knit')
  );
  const [wovenReport, setWovenReport] = useState<StyleConsumptionRecord | null>(() =>
    getLatestStyleConsumption('woven')
  );

  const [knitForm, setKnitForm] = useState<CadDeptFormState>(() =>
    knitReport
      ? recordToFormState(knitReport, 'tshirt_basic')
      : templateToDefaultFormState('tshirt_basic', 'knit')
  );
  const [wovenForm, setWovenForm] = useState<CadDeptFormState>(() =>
    wovenReport
      ? recordToFormState(wovenReport, 'woven_shirt')
      : templateToDefaultFormState('woven_shirt', 'woven')
  );

  const [isCalculatingCad, setIsCalculatingCad] = useState<'knit' | 'woven' | null>(null);

  // Ensure Knit & Woven tabs immediately display live Universal AI CAD consumption on first visit
  useEffect(() => {
    let active = true;
    const ensureDefaults = async () => {
      if (!getLatestStyleConsumption('knit')) {
        setIsCalculatingCad('knit');
        try {
          const { record } = await runUniversalCadConsumptionByStyle({
            ...templateToDefaultFormState('tshirt_basic', 'knit'),
            department: 'knit',
          });
          if (active) {
            setKnitReport(record);
            setKnitForm(recordToFormState(record, 'tshirt_basic'));
            setRegistryRefreshTick((t) => t + 1);
          }
        } finally {
          if (active) setIsCalculatingCad(null);
        }
      }
      if (!getLatestStyleConsumption('woven')) {
        try {
          const { record } = await runUniversalCadConsumptionByStyle({
            ...templateToDefaultFormState('woven_shirt', 'woven'),
            department: 'woven',
          });
          if (active) {
            setWovenReport(record);
            setWovenForm(recordToFormState(record, 'woven_shirt'));
            setRegistryRefreshTick((t) => t + 1);
          }
        } catch {
          // fallback handled by manual run button
        }
      }
    };
    void ensureDefaults();
    return () => {
      active = false;
    };
  }, []);

  // 3. SWEATER DEPT STATE (Only standalone panel/yarn weight calculator per spec)
  const [sweaterData, setSweaterData] = useState({
    styleRef: 'AR-SW-3022',
    buyerName: 'Marks & Spencer PLC',
    gauge: '12GG',
    yarnCount: '2/28 Nm 50/50 Cotton/Acrylic',
    orderQuantityPcs: 4000,
    yarnPricePerKgUSD: 9.2,
    frontBodyGrams: 165,
    backBodyGrams: 155,
    sleevesPairGrams: 170,
    neckRibGrams: 28,
    cuffAndBottomRibGrams: 42,
    knittingWastagePct: 4.5,
    linkingAndWindingLossPct: 3.5,
  });

  const sweaterNetGramsPc =
    sweaterData.frontBodyGrams +
    sweaterData.backBodyGrams +
    sweaterData.sleevesPairGrams +
    sweaterData.neckRibGrams +
    sweaterData.cuffAndBottomRibGrams;
  const sweaterTotalWastagePct =
    sweaterData.knittingWastagePct + sweaterData.linkingAndWindingLossPct;
  const sweaterGrossGramsPc = sweaterNetGramsPc * (1 + sweaterTotalWastagePct / 100);
  const sweaterNetKgPc = Number((sweaterNetGramsPc / 1000).toFixed(4));
  const sweaterKgPerPc = Number((sweaterGrossGramsPc / 1000).toFixed(4));
  const sweaterKgPerDoz = Number((sweaterKgPerPc * 12).toFixed(3));
  const sweaterLbsPerDoz = Number((sweaterKgPerDoz * 2.20462).toFixed(2));

  const buildSweaterRecord = (): StyleConsumptionRecord => ({
    styleNumber: sweaterData.styleRef.trim() || 'AR-SW-3022',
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
    updatedAt: new Date().toISOString(),
  });

  // Auto-save Sweater consumption by Style No. whenever inputs change on Sweater tab
  useEffect(() => {
    if (activeDept === 'sweater' && sweaterData.styleRef.trim()) {
      saveStyleConsumptionRecord(buildSweaterRecord());
      setRegistryRefreshTick((t) => t + 1);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeDept, sweaterData]);

  const savedReportsForDept = useMemo(() => {
    void registryRefreshTick;
    return listStyleConsumptionRecords(activeDept);
  }, [activeDept, registryRefreshTick]);

  const styleLibraryOptions = useMemo(() => storageService.getStyles(), []);

  const showNotification = (msg: string) => {
    setNotification(msg);
    setTimeout(() => setNotification(null), 4000);
  };

  const handleRunUniversalCadDept = async (dept: 'knit' | 'woven') => {
    const form = dept === 'knit' ? knitForm : wovenForm;
    setIsCalculatingCad(dept);
    try {
      const { record } = await runUniversalCadConsumptionByStyle({
        ...form,
        department: dept,
      });
      if (dept === 'knit') {
        setKnitReport(record);
      } else {
        setWovenReport(record);
      }
      setRegistryRefreshTick((t) => t + 1);
      showNotification(
        `Universal AI CAD calculated ${record.styleNumber}: Gross ${
          dept === 'knit'
            ? `${record.grossKgPerDzn} KG/Doz`
            : `${record.grossYardsPerDzn} YDS/Doz (${record.grossKgPerDzn} KG/Doz)`
        } — automatically linked for FOB Costing.`
      );
    } finally {
      setIsCalculatingCad(null);
    }
  };

  const handleSelectSavedStyle = (dept: 'knit' | 'woven', styleNo: string) => {
    const rec = getStyleConsumptionByStyleNo(styleNo);
    if (!rec) return;
    if (dept === 'knit') {
      setKnitReport(rec);
      setKnitForm(recordToFormState(rec, 'tshirt_basic'));
    } else {
      setWovenReport(rec);
      setWovenForm(recordToFormState(rec, 'woven_shirt'));
    }
    saveStyleConsumptionRecord(rec);
    showNotification(`Loaded Universal CAD consumption for Style No. ${rec.styleNumber}.`);
  };

  const handlePushActiveToCosting = (dept: 'knit' | 'woven' | 'sweater') => {
    if (dept === 'knit') {
      if (knitReport) {
        saveStyleConsumptionRecord(knitReport);
        showNotification(
          `Style ${knitReport.styleNumber} (${knitReport.grossKgPerPc} kg/pc · ${knitReport.grossKgPerDzn} kg/doz) auto-applied to FOB Costing.`
        );
      }
    } else if (dept === 'woven') {
      if (wovenReport) {
        saveStyleConsumptionRecord(wovenReport);
        showNotification(
          `Style ${wovenReport.styleNumber} (${wovenReport.grossYardsPerPc} yds/pc · ${wovenReport.grossYardsPerDzn} yds/doz) auto-applied to FOB Costing.`
        );
      }
    } else {
      const sw = buildSweaterRecord();
      saveStyleConsumptionRecord(sw);
      showNotification(
        `Style ${sw.styleNumber} (${sweaterLbsPerDoz} Lbs/Doz · ${sweaterKgPerPc} kg/pc) auto-applied to FOB Costing.`
      );
    }
    if (onNavigateToCosting) onNavigateToCosting();
  };

  const handleExportCsv = () => {
    const rows = ['Department,Style No.,Buyer,Engine,Fabric / Yarn,Net/Pc,Gross/Pc,Gross/Doz,Efficiency %,Wastage %'];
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
    rows.push(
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

  const renderCadDepartment = (dept: 'knit' | 'woven') => {
    const isKnit = dept === 'knit';
    const form = isKnit ? knitForm : wovenForm;
    const setForm = isKnit ? setKnitForm : setWovenForm;
    const report = isKnit ? knitReport : wovenReport;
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
                Calculations run directly on true mm pattern blocks, graded size ratios, and polygon marker nesting—then auto-feed into{' '}
                <strong>Costing</strong> whenever matching <strong>Style No.</strong> is selected.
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
            {savedReportsForDept.length > 0 && (
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-slate-700">
                  Saved CAD Consumption Reports ({savedReportsForDept.length}):
                </span>
                <select
                  value={
                    savedReportsForDept.some((r) => r.styleNumber === form.styleNumber)
                      ? form.styleNumber
                      : ''
                  }
                  onChange={(e) => {
                    if (e.target.value) handleSelectSavedStyle(dept, e.target.value);
                  }}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-bold text-slate-900 focus:border-teal-500 focus:outline-none"
                >
                  <option value="">-- Select Saved CAD Style No. --</option>
                  {savedReportsForDept.map((rec) => (
                    <option key={rec.styleNumber} value={rec.styleNumber}>
                      {rec.styleNumber} — {rec.productCategory} (
                      {isKnit
                        ? `${rec.grossKgPerDzn} KG/Doz`
                        : `${rec.grossYardsPerDzn} YDS/Doz`}
                      )
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Style No. (Auto-Links Costing)
                </label>
                <input
                  type="text"
                  list={`style-list-${dept}`}
                  value={form.styleNumber}
                  onChange={(e) => setForm({ ...form, styleNumber: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-slate-900 font-bold focus:border-teal-500 focus:outline-none"
                  placeholder="e.g. AGS-CAD-2026-TS01"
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
                  Process Wastage %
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
                  Fabric Price ($/{isKnit ? 'Kg' : 'Yd'})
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
                Uses actual pattern drafting + polygon marker optimization from Universal AI CAD.
              </span>
              <button
                type="button"
                disabled={isCalculatingCad === dept}
                onClick={() => void handleRunUniversalCadDept(dept)}
                className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-bold text-white shadow-xs transition-colors ${accentBg} disabled:opacity-60`}
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${isCalculatingCad === dept ? 'animate-spin' : ''}`}
                />
                <span>
                  {isCalculatingCad === dept
                    ? 'Running Universal CAD Marker...'
                    : 'Run Universal CAD Consumption & Save by Style No.'}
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
                <span className="rounded bg-[#13291F] text-[#c7ed45] font-mono text-[10px] px-2 py-0.5 font-bold">
                  CAD VALIDATED
                </span>
              </div>

              {report ? (
                <div className="space-y-2.5 pt-3">
                  <div className="bg-white p-3 rounded-lg border border-slate-200">
                    <span className="text-[10px] font-bold text-slate-400 uppercase block">
                      {isKnit ? 'Gross KG per Dozen' : 'Gross Yards per Dozen'}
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
                        : `Also: ${report.grossMetresPerDzn} m/dzn · ${report.grossKgPerDzn} kg/dzn`}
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
                        {report.cadUnit.toUpperCase()} / PC (Net: {report.netConsumptionPerPc})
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
                  Computing Universal AI CAD marker consumption...
                </p>
              )}
            </div>

            <button
              type="button"
              disabled={!report}
              onClick={() => handlePushActiveToCosting(dept)}
              className={`w-full rounded-lg py-2.5 text-xs font-bold text-white shadow-xs transition-colors text-center ${accentBg} disabled:opacity-50`}
            >
              Auto-Input into FOB Costing ({report?.styleNumber || form.styleNumber})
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
                Auto-Linked to FOB Costing by Style No.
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
                  Knit & Woven consumption follow the Universal AI Apparel CAD engine; Sweater uses panel gauge yarn weights—all auto-sync to Costing by Style No.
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
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#0f1c3f] px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-slate-800 transition-colors"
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
                Panels Grams + Knitting & Linking Waste % = Lbs/Dozen (Auto-Syncs by Style No.)
              </span>
            </div>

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
                <label className="block font-semibold text-slate-700 mb-1">Knitting & Linking Waste %</label>
                <input
                  type="number"
                  value={sweaterData.knittingWastagePct + sweaterData.linkingAndWindingLossPct}
                  onChange={(e) => {
                    const total = parseFloat(e.target.value) || 0;
                    setSweaterData({
                      ...sweaterData,
                      knittingWastagePct: total * 0.6,
                      linkingAndWindingLossPct: total * 0.4,
                    });
                  }}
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
              className="w-full rounded-lg bg-amber-600 py-2.5 text-xs font-bold text-white shadow-xs hover:bg-amber-500 transition-colors text-center"
            >
              Auto-Input into FOB Costing ({sweaterData.styleRef})
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
