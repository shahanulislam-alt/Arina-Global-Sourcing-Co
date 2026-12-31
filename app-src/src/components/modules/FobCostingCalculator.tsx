import { SmvCmCosting } from './SmvCmCosting';
import type { ProductCmResult } from '../../services/productSmvCatalogue';
import { buyerAmounts, quotationFromCosting } from '../../services/quotationFromCosting';
import { calculateCommercialCosting, DEFAULT_COMMERCIAL_COST_PCT, normalizeCommercialCostPct } from '../../services/commercialCosting';
import React, { useState, useEffect, useRef } from 'react';
import { EMPTY_SMV, keptFields, savedMakingCosts, type CostingFields, type CostingInputs, type SmvInputs } from '../../services/costingInputs';
import {developmentFobHandoff,readDevelopmentFobHandoff,type DevelopmentFobHandoff} from '../../services/cad/developmentFobBridge';
import {
  DollarSign,
  Save,
  FileSpreadsheet,
  ArrowRight,
  CheckCircle2,
  Sliders,
  RefreshCw,
  Calculator,
  Download,
  Scissors,
  Check,
  Percent,
  Layers,
  Sparkles,
  Info,
  ChevronDown,
  Building2,
  ShieldCheck,
} from 'lucide-react';
import { FobCostingSheet, NavigationModule } from '../../types';
import { storageService } from '../../services/storageService';
import { CostSheetPanel, ratioOrEmpty, type CostSheetFields } from './CostSheetPanel';
import { buildCostSheet, costSheetPdf, costSheetWarnings, type CostSheetInput } from '../../services/fobCostSheet';
import { findLibraryStyle, loadCostSheetDetails, pictureForPdf, type CostSheetDetails } from '../../services/costSheetDetails';
import { formatSizeRatio } from '../../services/sizeRatio';
import { CAD_ENGINE_REVISION, isOutdatedCadSnapshot, loadCadSnapshot } from '../../services/cad/styleCadSnapshot';
import { listCadStyles } from '../../services/cadStyleIndex';
import { DemoBadge } from '../common/DemoBadge';
import { WastageInput } from '../common/WastageInput';
import { adjustForWastage } from '../../services/wastagePolicy';
import {
  cadResultToRecord,
  getLatestStyleConsumption,
  getStyleConsumptionByStyleNo,
  listStyleConsumptionRecords,
  normalizeStyleKey,
  StyleConsumptionRecord,
} from '../../services/styleConsumptionRegistry';

interface FobCostingCalculatorProps {
  onNavigate?: (module: NavigationModule, quoteId: string) => void;
  cloudBacked?: boolean;
}

export const FobCostingCalculator: React.FC<FobCostingCalculatorProps> = ({ onNavigate, cloudBacked = true }) => {

  // General Order Context
  const [styleNumber, setStyleNumber] = useState('');
  const [buyerName, setBuyerName] = useState('');
  const [orderQty, setOrderQty] = useState<number>(0);
  const [currency, setCurrency] = useState<'USD' | 'EUR' | 'GBP'>('USD');
  const [displayUnit, setDisplayUnit] = useState<'perPc' | 'perDoz'>('perPc');

  // CAD Consumption Source
  const [cadUnit, setCadUnit] = useState<'kg' | 'yards'>('kg');
  const [cadConsumptionPerPc, setCadConsumptionPerPc] = useState<number>(0);
  const [fabricUnitPrice, setFabricUnitPrice] = useState<number>(0);

  // Itemized Making Cost Elements (in USD per piece)
  const [sewingCost, setSewingCost] = useState<number>(0); // Legacy variable name: complete cutting, sewing and finishing CM per piece
  const [appliedSmv, setAppliedSmv] = useState<{ styleNumber: string; result: ProductCmResult } | null>(null);
  const staleSmv = appliedSmv !== null && appliedSmv.styleNumber !== styleNumber;
  const [accessoriesCost, setAccessoriesCost] = useState<number>(0); // Accessories cost (labels, buttons, thread, polybag, carton)
  const [otherCost, setOtherCost] = useState<number>(0); // Other cost (overhead, rejection/defect allowance, inspection)
  const [printEmbroideryCost, setPrintEmbroideryCost] = useState<number>(0); // Print/Embroidery cost (screen print / embroidery)
  const [washingCost, setWashingCost] = useState<number>(0); // Washing cost (enzyme/silicone softener wash)
  const [commercialCostPct, setCommercialCostPct] = useState<number>(DEFAULT_COMMERCIAL_COST_PCT);

  // Direct Total Making Cost Adjustment Override (inclusive of commercial cost)
  const [customTotalMakingCost, setCustomTotalMakingCost] = useState<number>(0);
  const [isManualMakingOverride, setIsManualMakingOverride] = useState<boolean>(false);
  const [savedConsumptionList] = useState<StyleConsumptionRecord[]>(() =>
    listStyleConsumptionRecords()
  );
  const [description,setDescription] = useState('');
  const [fabric,setFabric] = useState('');
  const [quoteError,setQuoteError] = useState('');
  const [matchedConsumption, setMatchedConsumption] = useState<StyleConsumptionRecord | null>(null);
  const [developmentDraft,setDevelopmentDraft]=useState<DevelopmentFobHandoff|null>(null);
  const [developmentCostsConfirmed,setDevelopmentCostsConfirmed]=useState(false);
  const hydratedRef=useRef(false);
  const costsForStyle=useRef('');
  // Loaded gross consumption and the wastage already inside it. null = manual entry with unknown wastage.
  const [wastageBase,setWastageBase]=useState<{gross:number;pct:number;fabricCost:number;otherCost:number}|null>(null);
  const [otherFabricsCost,setOtherFabricsCost]=useState(0); // Pocketing, lining and other fabrics, USD/pc
  const [wastagePct,setWastagePct]=useState<number|null>(null);
  const loadWastage=(base:{gross:number;pct:number;fabricCost:number;otherCost:number}|null)=>{setWastageBase(base);setWastagePct(base?Number(base.pct.toFixed(2)):null);};
  const handleWastageChange=(pct:number)=>{
    if(!wastageBase)return;
    const gross=adjustForWastage(wastageBase.gross,wastageBase.pct,pct);
    setWastagePct(pct);
    setCadConsumptionPerPc(gross);
    setOtherFabricsCost(adjustForWastage(wastageBase.otherCost,wastageBase.pct,pct));
    if(developmentDraft)setDevelopmentDraft({...developmentDraft,grossYardsPerPc:gross,wastagePct:pct,fabricCostPerPcUSD:adjustForWastage(wastageBase.fabricCost,wastageBase.pct,pct)});
  };

  // Commercial cost is derived from USD/pc values, never from the rounded FOB
  // or from a total that already contains commercial cost.
  const calculatedFabricCostPerPc = developmentDraft ? developmentDraft.fabricCostPerPcUSD : cadConsumptionPerPc * fabricUnitPrice + otherFabricsCost;
  const nonCommercialMakingCost = sewingCost + accessoriesCost + otherCost + printEmbroideryCost + washingCost;
  const { commercialCost, commercialCostBase, sumOfMakingLineItems, effectiveMakingCost } =
    calculateCommercialCosting(calculatedFabricCostPerPc, nonCommercialMakingCost, commercialCostPct,
      isManualMakingOverride ? customTotalMakingCost : undefined);

  const findSaved = (style: string) => storageService.getCostings().find((c) => normalizeStyleKey(c.styleNumber) === normalizeStyleKey(style));
  const [smvInputs, setSmvInputs] = useState<SmvInputs>(EMPTY_SMV);

  /** Brings back the costs entered for this style, so they are not typed again. */
  const restoreSavedCosts = (style: string) => {
    const sheet = findSaved(style);
    const saved = savedMakingCosts(sheet, storageService.getQuotations(), (n) => normalizeStyleKey(n) === normalizeStyleKey(style));
    // Costs entered before any style number belong to the style now being named.
    if (!saved && !costsForStyle.current) return;
    setSewingCost(saved?.cm ?? 0);
    setAccessoriesCost(saved?.accessories ?? 0);
    setOtherCost(saved?.other ?? 0);
    setPrintEmbroideryCost(saved?.print ?? 0);
    setWashingCost(saved?.washing ?? 0);
    setCommercialCostPct(saved?.commercialPct ?? DEFAULT_COMMERCIAL_COST_PCT);
    setUpliftPct(saved?.upliftPct ?? 5);
    setIsManualMakingOverride(saved?.manualTotal != null);
    setCustomTotalMakingCost(saved?.manualTotal ?? 0);
    setSmvInputs(sheet?.inputs?.smv ?? EMPTY_SMV);
    setAppliedSmv(sheet?.inputs?.smvApplied ? { styleNumber: style, result: sheet.inputs.smvApplied } : null);
  };

  const applyConsumptionRecord = (rec: StyleConsumptionRecord) => {
    if (normalizeStyleKey(rec.styleNumber) !== normalizeStyleKey(costsForStyle.current)) restoreSavedCosts(rec.styleNumber);
    costsForStyle.current = rec.styleNumber;
    setStyleNumber(rec.styleNumber);
    setBuyerName(rec.buyerName || '');
    setDescription(rec.styleName || rec.productCategory || '');
    setFabric(rec.fabricName || '');
    setCadUnit(rec.cadUnit);
    if (rec.grossConsumptionPerPc > 0) {
      setCadConsumptionPerPc(rec.grossConsumptionPerPc);
    }
    if (rec.impliedFabricUnitPriceUSD > 0) {
      setFabricUnitPrice(rec.impliedFabricUnitPriceUSD);
    }
    if (rec.orderQuantity > 0) {
      setOrderQty(rec.orderQuantity);
    }
    setMatchedConsumption(rec);
    setOtherFabricsCost(rec.otherFabricsCostPerPcUSD ?? 0);
    // Net and gross give the allowance actually applied, including multi-fabric styles.
    loadWastage(rec.grossConsumptionPerPc > 0 && rec.netConsumptionPerPc > 0
      ? { gross: rec.grossConsumptionPerPc, pct: (rec.grossConsumptionPerPc / rec.netConsumptionPerPc - 1) * 100, fabricCost: 0, otherCost: rec.otherFabricsCostPerPcUSD ?? 0 } : null);
  };

  const applyDraft = (draft: DevelopmentFobHandoff) => {
    setMatchedConsumption(null);
    setDevelopmentDraft(draft);setStyleNumber(draft.styleNumber);setBuyerName(draft.buyerName);setDescription(draft.description);setFabric(draft.fabric);
    setCadUnit('yards');setCadConsumptionPerPc(draft.grossYardsPerPc);setOtherFabricsCost(draft.otherFabricsCostPerPcUSD??0);setFabricUnitPrice(Number(((draft.fabricCostPerPcUSD-(draft.otherFabricsCostPerPcUSD??0))/draft.grossYardsPerPc).toFixed(3)));
    loadWastage(typeof draft.wastagePct==='number'?{gross:draft.grossYardsPerPc,pct:draft.wastagePct,fabricCost:draft.fabricCostPerPcUSD,otherCost:draft.otherFabricsCostPerPcUSD??0}:null);setOrderQty(draft.orderQuantity||0);
    if (normalizeStyleKey(draft.styleNumber) !== normalizeStyleKey(costsForStyle.current)) restoreSavedCosts(draft.styleNumber);
    costsForStyle.current=draft.styleNumber;
  };

  const [styleNotice, setStyleNotice] = useState('');
  const [openingStyle, setOpeningStyle] = useState(false);
  const openRequest = useRef(0);
  // Costs are saved as they are typed. `restored` turns true once a style's own figures are on screen.
  const [restored, setRestored] = useState(false);
  const [openedCount, setOpenedCount] = useState(0);
  const typed = useRef(false);
  const autoFields = useRef<CostingFields | null>(null);
  const filledByModules = useRef(true);
  const autoSheet = useRef<{ season: string; ratioText: string }>({ season: '', ratioText: '' });

  /** The buyer's order and the Style Library are the master for quantity, buyer and description. */
  const applyMasterData = (style: string) => {
    const library = findLibraryStyle(style);
    const order = storageService.getOrders().filter((o) => normalizeStyleKey(o.styleNumber) === normalizeStyleKey(style) && !o.isDemo).sort((x, y) => y.orderDate.localeCompare(x.orderDate))[0];
    if (order && order.totalOrderQuantity > 0) setOrderQty(order.totalOrderQuantity);
    const buyer = order?.buyerName || library?.buyerName;
    if (buyer) setBuyerName(buyer);
    if (library?.styleName) setDescription(library.styleName);
    return library;
  };

  /** Opens a style from CAD Studio, saved consumption or the Style Library, whichever holds it. */
  const openStyle = async (style: string) => {
    if (!style.trim()) return;
    const request = ++openRequest.current;
    typed.current = false;
    setRestored(false);
    setOpeningStyle(true);
    setStyleNotice('');
    // Clear the previous style now, not after loading, so nothing typed meanwhile is lost.
    if (normalizeStyleKey(style) !== normalizeStyleKey(costsForStyle.current)) {
      const library = findLibraryStyle(style);
      setDevelopmentDraft(null);setMatchedConsumption(null);loadWastage(null);setOtherFabricsCost(0);
      setStyleNumber(style.trim());setCadConsumptionPerPc(0);setFabricUnitPrice(0);setOrderQty(0);
      setFabric(library?.fabricType || '');setBuyerName(library?.buyerName || '');setDescription(library?.styleName || '');
      restoreSavedCosts(style);costsForStyle.current = style;
      applyMasterData(style);
    }
    try {
      let problem = '';
      const snapshot = await loadCadSnapshot(style, cloudBacked).catch((e) => { problem = e instanceof Error ? e.message : 'The CAD report could not be read.'; return null; });
      if (request !== openRequest.current) return;
      const record = snapshot ? null : getStyleConsumptionByStyleNo(style);
      if (snapshot?.report.developmentEstimate) applyDraft(developmentFobHandoff(snapshot.report));
      else if (snapshot || record) {
        setDevelopmentDraft(null);
        applyConsumptionRecord(snapshot ? cadResultToRecord(snapshot.report, undefined, snapshot.engineRevision ?? 1) : record!);
      }
      if (snapshot || record) applyMasterData(style);
      filledByModules.current = !!(snapshot || record);
      const old = snapshot ? isOutdatedCadSnapshot(snapshot) : !!record && record.department !== 'sweater' && (record.engineRevision ?? 1) < CAD_ENGINE_REVISION;
      setStyleNotice(old ? 'This fabric consumption is from an old calculation. Recalculate it in CAD Studio before quoting.'
        : problem ? problem : !snapshot && !record ? 'No fabric consumption is saved for this style. Calculate it in CAD Studio, or enter it here.' : '');
    } catch (e) {
      if (request === openRequest.current) setStyleNotice(e instanceof Error ? e.message : 'This style could not be opened.');
    } finally {
      if (request === openRequest.current) { setOpeningStyle(false); setOpenedCount((n) => n + 1); }
    }
  };

  // Start with the style handed over by CAD Studio, otherwise the style last worked on in any module.
  useEffect(() => {
    if(hydratedRef.current)return;
    hydratedRef.current=true;
    const draft=readDevelopmentFobHandoff();
    if(draft){ applyDraft(draft); applyMasterData(draft.styleNumber); setOpenedCount((n) => n + 1); return; }
    const active = storageService.getActiveCadStyle() || getLatestStyleConsumption()?.styleNumber;
    if (active) void openStyle(active);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // The other modules have filled the style in; now put back what was typed here before.
  const currentFields: CostingFields = { orderQty, buyerName, description, fabric, unit: cadUnit, consumption: cadConsumptionPerPc, wastagePct, fabricPrice: fabricUnitPrice };
  // Figures as they stand when a style starts opening. Without this, a value typed while it loads would count as automatic.
  useEffect(() => { if (openingStyle) autoFields.current = currentFields; }, [openingStyle, styleNumber]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!openedCount) return;
    if (filledByModules.current || !autoFields.current) autoFields.current = currentFields;
    const saved = findSaved(styleNumber)?.inputs;
    if (saved) {
      const { keep, superseded } = keptFields(saved, currentFields);
      if (keep.orderQty !== undefined) setOrderQty(keep.orderQty);
      if (keep.buyerName !== undefined) setBuyerName(keep.buyerName);
      if (keep.description !== undefined) setDescription(keep.description);
      if (keep.fabric !== undefined) setFabric(keep.fabric);
      if (keep.fabricPrice !== undefined && !developmentDraft) setFabricUnitPrice(keep.fabricPrice);
      if (keep.consumption !== undefined) {
        if (keep.wastagePct != null && wastageBase) handleWastageChange(keep.wastagePct);
        else if (!developmentDraft) { setCadUnit(keep.unit ?? cadUnit); setCadConsumptionPerPc(keep.consumption); loadWastage(null); }
      }
      if (superseded) setStyleNotice((n) => n || 'CAD Studio, the Style Library or the order changed after this costing. The new figures are shown; your making costs are kept.');
    }
    setRestored(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [openedCount]);

  const styleOptions = [...new Map([
    ...savedConsumptionList.map((r) => r.styleNumber),
    ...Object.values(listCadStyles()).filter((c) => c.savedAt).map((c) => c.styleNumber),
    ...storageService.getStyles().filter((x) => !x.isDemo).map((x) => x.styleNumber),
    ...(styleNumber.trim() ? [styleNumber.trim()] : []),
  ].map((n) => [normalizeStyleKey(n), n] as const)).values()].sort();

  const [sheetFields, setSheetFields] = useState<CostSheetFields>({ season: '', ratioText: '' });
  const [sheetDetails, setSheetDetails] = useState<CostSheetDetails | null>(null);
  const [sheetBusy, setSheetBusy] = useState(false);
  const [sheetError, setSheetError] = useState('');
  useEffect(() => {
    let active = true;
    setSheetDetails(null);
    setSheetError('');
    setSheetFields({ season: '', ratioText: '' });
    if (!styleNumber.trim()) { setSheetBusy(false); return; }
    setSheetBusy(true);
    // Wait until typing stops before looking the style up.
    const timer = setTimeout(async () => {
      try {
        const details = await loadCostSheetDetails(styleNumber, cloudBacked);
        let imageDataUrl = await pictureForPdf(details.imageUrl).catch(() => undefined);
        // A slow connection can drop one image request; try once more before giving up.
        if (!imageDataUrl && details.imageUrl) imageDataUrl = await pictureForPdf(details.imageUrl).catch(() => undefined);
        if (!active) return;
        if (details.imageUrl && !imageDataUrl) setSheetError('The Style Library picture could not be loaded. Reload the page, or add it here.');
        const saved = findSaved(styleNumber);
        const auto = { season: details.season, ratioText: formatSizeRatio(Object.keys(details.sizeRatio).length ? details.sizeRatio : saved?.sizeRatio ?? {}) };
        autoSheet.current = auto;
        const kept = saved?.inputs?.sheet;
        const keepRatio = kept?.ratioText !== undefined && kept.ratioAuto === auto.ratioText;
        setSheetDetails(details);
        setSheetFields({
          imageDataUrl: kept?.picture ?? imageDataUrl, pictureChanged: !!kept?.picture,
          season: kept?.season !== undefined && kept.seasonAuto === auto.season ? kept.season : auto.season,
          ratioText: keepRatio ? kept.ratioText! : auto.ratioText, ratioChanged: keepRatio,
        });
      } catch {
        if (active) setSheetError('Picture and size details could not be loaded. You can enter them here.');
      } finally {
        if (active) setSheetBusy(false);
      }
    }, 400);
    return () => { active = false; clearTimeout(timer); };
  }, [styleNumber, cloudBacked]);

  const handleStyleNumberChange = (nextStyleNo: string) => {
    openRequest.current++;
    setOpeningStyle(false);
    setStyleNumber(nextStyleNo);
  };

  // Factory Margin & Calculation
  const [upliftPct, setUpliftPct] = useState<number>(5.0); // User-requested quotation uplift; not a profit margin.
  const [hasSaved, setHasSaved] = useState(false);

  // Invalidate development confirmation if any costing input changes.
  useEffect(()=>{setDevelopmentCostsConfirmed(false);},[calculatedFabricCostPerPc,effectiveMakingCost,orderQty,sewingCost,accessoriesCost,otherCost,printEmbroideryCost,washingCost,commercialCost,commercialCostPct]);
  const calculatedFabricCostPerDoz = calculatedFabricCostPerPc * 12;

  // Total Manufacturing Cost before margin
  const totalCostPerPc = calculatedFabricCostPerPc + effectiveMakingCost;
  const totalCostPerDoz = totalCostPerPc * 12;

  // FOB quote estimate: base cost plus the requested 5% uplift. This is not a profit guarantee.
  const calculatedFOBPerPc = totalCostPerPc * (1 + upliftPct / 100);
  const calculatedFOBPerDoz = Number(calculatedFOBPerPc.toFixed(2)) * 12;

  // Order Totals
  const {totalUSD: totalOrderValueUSD} = buyerAmounts(calculatedFOBPerPc,orderQty);
  const totalFabricRequired = cadConsumptionPerPc * orderQty;

  // Percentage Distribution
  const shareBase = calculatedFOBPerPc || 1;
  const fabricSharePct = (calculatedFabricCostPerPc / shareBase) * 100;
  const makingSharePct = (effectiveMakingCost / shareBase) * 100;
  const profitSharePct = 0;

  // Handler: When user explicitly edits the Total Making Cost box
  const handleTotalMakingCostChange = (val: number) => {
    setCustomTotalMakingCost(val);
    setIsManualMakingOverride(true);
  };

  const handleResetToSumOfLineItems = () => {
    setIsManualMakingOverride(false);
    setCustomTotalMakingCost(sumOfMakingLineItems);
  };

  // Quick CAD Preset Ingestion
  const handleSelectCadPreset = (presetKey: string) => {
    if(developmentDraft)return;
    setAppliedSmv(null);setSmvInputs(EMPTY_SMV);
    setIsManualMakingOverride(false);
    setCommercialCostPct(DEFAULT_COMMERCIAL_COST_PCT);
    setMatchedConsumption(null);loadWastage(null);setOtherFabricsCost(0);
    setDescription(''); setFabric('');
    if (presetKey === 'knit_tee') {
      setStyleNumber('GF-2026-TS08');
      setBuyerName('');
      setCadUnit('kg');
      setCadConsumptionPerPc(0.245);
      setFabricUnitPrice(8.5);
      setSewingCost(1.25);
      setAccessoriesCost(0.65);
      setOtherCost(0.2);
      setPrintEmbroideryCost(0.45);
      setWashingCost(0.2);
    } else if (presetKey === 'woven_parka') {
      setStyleNumber('GF-2026-JK01');
      setBuyerName('');
      setCadUnit('yards');
      setCadConsumptionPerPc(1.42);
      setFabricUnitPrice(8.75);
      setSewingCost(4.8);
      setAccessoriesCost(3.85);
      setOtherCost(0.65);
      setPrintEmbroideryCost(0.5);
      setWashingCost(1.2);
    } else if (presetKey === 'french_terry_hoodie') {
      setStyleNumber('GF-2026-HD07');
      setBuyerName('');
      setCadUnit('kg');
      setCadConsumptionPerPc(0.485);
      setFabricUnitPrice(7.8);
      setSewingCost(2.4);
      setAccessoriesCost(1.35);
      setOtherCost(0.35);
      setPrintEmbroideryCost(0.85);
      setWashingCost(0.45);
    } else if (presetKey === 'denim_jeans') {
      setStyleNumber('GF-2026-DN04');
      setBuyerName('');
      setCadUnit('yards');
      setCadConsumptionPerPc(1.38);
      setFabricUnitPrice(4.65);
      setSewingCost(2.85);
      setAccessoriesCost(1.45);
      setOtherCost(0.4);
      setPrintEmbroideryCost(0.25);
      setWashingCost(1.85);
    }
    setHasSaved(false);
  };

  const saveCostSheet = (): boolean => {
    if (staleSmv || !styleNumber.trim()) return false;
    const previous = findSaved(styleNumber);
    const sheetReady = !sheetBusy && !!sheetDetails;
    const inputs: CostingInputs = {
      auto: autoFields.current ?? currentFields, values: currentFields,
      smv: smvInputs, smvApplied: appliedSmv?.result ?? null,
      manualTotal: isManualMakingOverride ? customTotalMakingCost : null,
      // While the picture and ratio are still loading, keep the ones saved before.
      sheet: !sheetReady ? previous?.inputs?.sheet ?? {} : {
        ...(sheetFields.season !== autoSheet.current.season ? { season: sheetFields.season, seasonAuto: autoSheet.current.season } : {}),
        ...(sheetFields.ratioText !== autoSheet.current.ratioText ? { ratioText: sheetFields.ratioText, ratioAuto: autoSheet.current.ratioText } : {}),
        ...(sheetFields.pictureChanged ? { picture: sheetFields.imageDataUrl } : {}),
      },
    };
    const updatedAt = new Date().toISOString();
    const newSheet: FobCostingSheet = {
      id: previous?.id ?? `cost-${Date.now()}`,
      updatedAt, inputs,
      quoteRef: previous?.quoteRef ?? `CS-${Date.now().toString().slice(-6)}`,
      styleNumber,
      buyerName,
      orderQty,
      currency,
      fabricCostPerPc: calculatedFabricCostPerPc,
      trimsCostPerPc: accessoriesCost,
      costOfMakingCMPerPc: sewingCost,
      washAndPrintCostPerPc: printEmbroideryCost + washingCost,
      commercialAndTestingPerPc: commercialCost + otherCost,
      freightCostPerPc: 0,
      factoryMarginPct: 0,
      fobUpliftPct: upliftPct,
      ...(wastagePct !== null ? { fabricWastagePct: wastagePct } : {}),
      calculatedFOBPerPc: calculatedFOBPerPc,
      calculatedFOBPerDoz: calculatedFOBPerDoz,
      status: 'Draft',
      ...(developmentDraft ? { isEstimate: true } : {}),
      sizeRatio: sheetReady ? ratioOrEmpty(sheetFields.ratioText) : previous?.sizeRatio,
      // Enhanced fields
      cadConsumptionPerPc,
      cadConsumptionUnit: cadUnit,
      fabricUnitPrice,
      sewingCostPerPc: sewingCost, // Legacy compatibility: this field has always represented the combined CM line.
      ...(!isManualMakingOverride && appliedSmv ? { smvCm: {
        smv: appliedSmv.result.smv,
        basis: appliedSmv.result.basis,
        effectiveCpm: appliedSmv.result.effectiveCpm,
        availableCpm: appliedSmv.result.availableCpm,
        efficiencyPct: appliedSmv.result.efficiencyPct,
        additionalCmPerPiece: appliedSmv.result.additionalCmPerPiece,
        cmPerPiece: appliedSmv.result.cmPerPiece,
        productId: appliedSmv.result.productId,
        productName: appliedSmv.result.productName,
      }} : {}),
      accessoriesCostPerPc: accessoriesCost,
      otherCostPerPc: otherCost,
      printEmbroideryCostPerPc: printEmbroideryCost,
      washingCostPerPc: washingCost,
      commercialCostPerPc: commercialCost,
      commercialCostPct,
      commercialCostBasePerPc: commercialCostBase,
      totalMakingCostPerPc: effectiveMakingCost,
    };

    storageService.saveCosting(newSheet);
    const ok = findSaved(styleNumber)?.updatedAt === updatedAt;
    setSaveState(ok ? 'saved' : 'failed');
    return ok;
  };
  const handleSaveCostSheet = () => {
    if (!saveCostSheet()) return;
    setHasSaved(true);
    setTimeout(() => setHasSaved(false), 3000);
  };

  // Save every change to this style, so going to the quotation or any other page loses nothing.
  const [saveState, setSaveState] = useState<'' | 'saved' | 'failed'>('');
  useEffect(() => { setSaveState(''); }, [styleNumber]);
  const workKey = JSON.stringify([currentFields, sewingCost, accessoriesCost, otherCost, printEmbroideryCost, washingCost, commercialCostPct, upliftPct,
    isManualMakingOverride ? customTotalMakingCost : null, smvInputs, appliedSmv?.result.cmPerPiece, sheetFields.season, sheetFields.ratioText, sheetFields.pictureChanged && sheetFields.imageDataUrl?.length, sheetBusy]);
  useEffect(() => {
    if (!typed.current || !restored || openingStyle || normalizeStyleKey(styleNumber) !== normalizeStyleKey(costsForStyle.current)) return;
    // Clicking around an untouched style must not create a cost sheet for it.
    const untouched = !findSaved(styleNumber) && JSON.stringify(currentFields) === JSON.stringify(autoFields.current) && nonCommercialMakingCost === 0 && !isManualMakingOverride
      && commercialCostPct === DEFAULT_COMMERCIAL_COST_PCT && upliftPct === 5 && !smvInputs.product && !smvInputs.cpm && !smvInputs.eff
      && (sheetBusy || (!sheetFields.pictureChanged && sheetFields.season === autoSheet.current.season && sheetFields.ratioText === autoSheet.current.ratioText));
    if (untouched) return;
    saveCostSheet();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [workKey, restored, openingStyle]);

  const handleExportCSV = () => {
    if (staleSmv || (developmentDraft && !developmentCostsConfirmed)) return;
    const csvContent =
      'data:text/csv;charset=utf-8,' +
      [
        developmentDraft ? 'GARMENTFLOW AI - DEVELOPMENT FOB ESTIMATE - NOT AN OFFICIAL QUOTE' : 'GARMENTFLOW AI - FOB COSTING BREAKDOWN SHEET',
        ...(developmentDraft?['Estimated barrel-panel geometry; not for bulk cutting or booking.',...developmentDraft.assumptions.map(a=>a.replace(/,/g,';'))]:[]),
        `Generated Date: ${new Date().toISOString()}`,
        `Style Number: ${styleNumber}`,
        `Buyer Name: ${buyerName}`,
        `Order Quantity: ${orderQty} pcs`,
        `Currency: ${currency}`,
        '',
        '--- CAD FABRIC CONSUMPTION ---',
        `CAD Consumption Per Pc: ${cadConsumptionPerPc} ${cadUnit}/pc`,
        ...(wastagePct !== null ? [`Fabric Wastage Included: ${wastagePct}%`] : []),
        `CAD Consumption Per Dozen: ${(cadConsumptionPerPc * 12).toFixed(3)} ${cadUnit}/doz`,
        `Fabric Unit Price: $${fabricUnitPrice.toFixed(2)} / ${cadUnit}`,
        ...(otherFabricsCost > 0 ? [`Other Fabrics (pocketing; lining; trims) Per Pc: $${otherFabricsCost.toFixed(3)}`] : []),
        `Calculated Fabric Cost Per Pc: $${calculatedFabricCostPerPc.toFixed(3)}`,
        `Calculated Fabric Cost Per Dozen: $${calculatedFabricCostPerDoz.toFixed(2)}`,
        '',
        '--- ITEMIZED MAKING COST ELEMENTS (USD) ---',
        `Total CM (Cutting + Sewing + Finishing): $${sewingCost.toFixed(4)} / pc | $${(sewingCost * 12).toFixed(3)} / doz`,
        ...(!isManualMakingOverride && appliedSmv ? [
          `SMV per piece: ${appliedSmv.result.smv.toFixed(3)} min`,
          `Product profile: ${appliedSmv.result.productName.replace(/[\r\n,]/g,' ')}`,
          `Factory available-minute CPM: ${appliedSmv.result.availableCpm?.toFixed(6)} USD/min`,
          `Factory efficiency: ${appliedSmv.result.efficiencyPct}%`,
          `Effective CPM USD per standard minute: ${appliedSmv.result.effectiveCpm.toFixed(6)}`,
        ] : []),
        `Accessories Cost (Trims & Pkg): $${accessoriesCost.toFixed(3)} / pc | $${(accessoriesCost * 12).toFixed(2)} / doz`,
        `Print / Embroidery Cost: $${printEmbroideryCost.toFixed(3)} / pc | $${(printEmbroideryCost * 12).toFixed(2)} / doz`,
        `Washing Cost: $${washingCost.toFixed(3)} / pc | $${(washingCost * 12).toFixed(2)} / doz`,
        `Other Cost (Overhead & Defect Allow.): $${otherCost.toFixed(3)} / pc | $${(otherCost * 12).toFixed(2)} / doz`,
        `Commercial Cost (${commercialCostPct}% of $${commercialCostBase.toFixed(4)} pre-commercial cost): $${commercialCost.toFixed(4)} / pc | $${(commercialCost * 12).toFixed(2)} / doz`,
        '',
        `TOTAL MAKING COST (PER PC): $${effectiveMakingCost.toFixed(3)}`,
        `TOTAL MAKING COST (PER DOZ): $${(effectiveMakingCost * 12).toFixed(2)}`,
        '',
        '--- FINAL FOB COST & PROFIT SUMMARY ---',
        `Total Manufacturing Cost (Fabric + Making): $${totalCostPerPc.toFixed(3)} / pc | $${totalCostPerDoz.toFixed(2)} / doz`,
        `User-requested FOB quote uplift: ${upliftPct}% (not a guaranteed profit margin)`,
        `CALCULATED FOB COST PER PIECE: $${calculatedFOBPerPc.toFixed(2)} ${currency}`,
        `CALCULATED FOB COST PER DOZEN: $${calculatedFOBPerDoz.toFixed(2)} ${currency}`,
        `TOTAL PURCHASE ORDER VALUE: $${totalOrderValueUSD.toLocaleString()} ${currency}`,
        `${developmentDraft?'INDICATIVE FABRIC REQUIREMENT (NOT A BOOKING)':'TOTAL BULK FABRIC BOOKING REQUIRED'}: ${totalFabricRequired.toLocaleString()} ${cadUnit}`,
      ].join('\n');

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `${styleNumber}_${developmentDraft?'DEVELOPMENT_ESTIMATE':'FOB_Costing_Sheet'}_${currency}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Cost sheet PDF: details come from CAD Studio, the Style Library and Order Entry.
  const orderSizes = sheetDetails?.orderSizes?.quantity === orderQty ? sheetDetails.orderSizes.sizes : null;
  const profile = storageService.getCompanyProfile();
  const ownProfile = storageService.hasOwnCompanyProfile();
  const costSheetInput: CostSheetInput = {
    styleNumber, description, buyerName, orderQty,
    season: sheetFields.season,
    garmentType: sheetDetails?.garmentType || matchedConsumption?.productCategory || '',
    sizeRatio: ratioOrEmpty(sheetFields.ratioText),
    sizeQuantities: orderSizes,
    imageDataUrl: sheetFields.imageDataUrl,
    isEstimate: !!developmentDraft,
    markerEfficiencyPct: sheetDetails?.markerEfficiencyPct ?? matchedConsumption?.markerEfficiencyPct,
    fabric: {
      name: fabric, composition: sheetDetails?.composition ?? '', gsm: sheetDetails?.gsm ?? matchedConsumption?.gsm ?? 0,
      usableWidthInches: sheetDetails?.usableWidthInches ?? matchedConsumption?.usableWidthInches ?? 0,
      unit: cadUnit, grossPerPc: cadConsumptionPerPc, wastagePct, unitPrice: fabricUnitPrice, costPerPc: calculatedFabricCostPerPc - otherFabricsCost,
    },
    otherFabrics: { names: sheetDetails?.otherFabricNames ?? [], costPerPc: otherFabricsCost },
    cm: sewingCost,
    cmNote: appliedSmv && !staleSmv ? `${appliedSmv.result.smv} SMV, ${appliedSmv.result.efficiencyPct ?? '-'}% efficiency` : '',
    accessories: accessoriesCost, printEmbroidery: printEmbroideryCost, washing: washingCost, other: otherCost,
    commercialPct: commercialCostPct, commercialCost, manualMakingCost: isManualMakingOverride ? effectiveMakingCost : null,
    upliftPct, fobPerPc: calculatedFOBPerPc,
    company: ownProfile ? { name: profile.companyName, address: profile.officeAddress || profile.factoryAddress, email: profile.contactEmail, phone: profile.phone } : { name: profile.companyName },
    date: new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Dhaka' }).format(new Date()),
  };
  const costSheet = buildCostSheet(costSheetInput);
  const generateQuotation = async () => {
    setQuoteError('');
    if(developmentDraft&&!isManualMakingOverride&&sewingCost<=0){setQuoteError('Enter or apply the CM cost before preparing a quotation.');return;}
    if(developmentDraft&&!developmentCostsConfirmed){setQuoteError('Tick the box above the button to confirm you reviewed the costs and fabric assumptions.');return;}
    if (staleSmv) { setQuoteError('Recalculate or enter CM for this style before generating a quotation.'); return; }
    saveCostSheet();
    try {
      const company = storageService.getCompanyProfile();
      const quote = quotationFromCosting({
        styleNumber, buyerName, description, fabric, quantity:orderQty, fob:calculatedFOBPerPc,
        consumption:cadConsumptionPerPc, unit:cadUnit, buyers:storageService.getBuyers(),
        // The built-in example address must never reach a customer.
        companyName:company.companyName, companyAddress:storageService.hasOwnCompanyProfile() ? company.officeAddress || company.factoryAddress : '',
        costSheet:{...costSheetInput,imageDataUrl:await pictureForPdf(sheetFields.imageDataUrl, 600)},
        isEstimate:!!developmentDraft,
      });
      storageService.saveQuotation(quote);
      if (!storageService.getQuotations().some(q => q.id === quote.id)) {
        throw new Error('Could not save this draft. Check browser storage and try again.');
      }
      onNavigate?.('quotation-generator', quote.id);
    } catch (err) {
      setQuoteError(err instanceof Error ? err.message : 'Could not prepare the quotation.');
    }
  };
  const handlePicture = async (file: File) => {
    setSheetError('');
    const url = URL.createObjectURL(file);
    const picture = await pictureForPdf(url);
    URL.revokeObjectURL(url);
    if (picture) setSheetFields((prev) => ({ ...prev, imageDataUrl: picture, pictureChanged: true }));
    else setSheetError('This picture could not be read. Use a JPG or PNG file.');
  };
  const handleDownloadCostSheet = (audience: 'internal' | 'buyer') => {
    setSheetError('');
    if (audience === 'buyer' && developmentDraft && !developmentCostsConfirmed) { setSheetError('Tick the review box in the yellow estimate notice before creating the customer sheet.'); return; }
    try {
      const name = styleNumber.trim().replace(/[^\w.-]+/g, '_');
      costSheetPdf(costSheet, audience).save(`${name}_${audience === 'internal' ? 'INTERNAL_Costing_Sheet' : 'Customer_Costing_Sheet'}.pdf`);
    } catch {
      setSheetError('The PDF could not be created. Remove the picture and try again.');
    }
  };

  const mult = displayUnit === 'perDoz' ? 12 : 1;
  const unitLabel = displayUnit === 'perDoz' ? '/ doz' : '/ pc';

  return (
    <div className="space-y-6" onChangeCapture={() => { typed.current = true; }} onClickCapture={() => { typed.current = true; }}>
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-teal-600 text-white shadow-xs">
              <Calculator className="h-4 w-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl font-bold tracking-tight text-slate-900">
                  CAD-Based FOB Costing Calculator
                </h1>
                <DemoBadge label="CAD CONSUMPTION DRIVEN" />
              </div>
              <p className="text-xs text-slate-500">
                Directly computes FOB cost from CAD marker consumption, fabric pricing, and editable making cost elements.
              </p>
            </div>
          </div>
        </div>

        {/* Global Action Controls */}
        <div className="flex items-center gap-2">
          {/* Per Piece vs Per Dozen Switch */}
          <div className="inline-flex rounded-lg border border-slate-300 bg-white p-0.5 text-xs font-semibold">
            <button
              onClick={() => setDisplayUnit('perPc')}
              className={`px-3 py-1 rounded transition-colors ${
                displayUnit === 'perPc'
                  ? 'bg-[#0f1c3f] text-white shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Per Piece ($/pc)
            </button>
            <button
              onClick={() => setDisplayUnit('perDoz')}
              className={`px-3 py-1 rounded transition-colors ${
                displayUnit === 'perDoz'
                  ? 'bg-[#0f1c3f] text-white shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Per Dozen ($/doz)
            </button>
          </div>

          <button
            onClick={handleExportCSV}
              disabled={staleSmv || (!!developmentDraft && !developmentCostsConfirmed)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 shadow-2xs transition-colors"
          >
            <Download className="h-3.5 w-3.5 text-teal-600" />
            <span>Export CSV</span>
          </button>

          {saveState && <span role="status" className={`text-xs font-semibold ${saveState === 'saved' ? 'text-teal-800' : 'text-rose-700'}`}>{saveState === 'saved' ? 'Saved automatically' : 'Not saved: browser storage is full'}</span>}
          <button
            onClick={handleSaveCostSheet}
              disabled={staleSmv || !styleNumber.trim()}
            className="disabled:cursor-not-allowed disabled:opacity-50 inline-flex items-center gap-1.5 rounded-lg bg-[#0f1c3f] px-3.5 py-1.5 text-xs font-semibold text-white shadow-xs hover:bg-slate-800 transition-colors"
          >
            {hasSaved ? <Check className="h-3.5 w-3.5 text-teal-400" /> : <Save className="h-3.5 w-3.5" />}
            <span>{hasSaved ? 'Saved to System' : 'Save Cost Sheet'}</span>
          </button>
        </div>
      </div>

      {developmentDraft && <section className="rounded-lg bg-amber-50 border border-amber-300 p-4 text-sm text-amber-900 space-y-2" role="region" aria-label="Development FOB estimate">
        <h2 className="font-bold">DEVELOPMENT FOB ESTIMATE — NOT AN OFFICIAL QUOTE</h2>
        <p>Estimated barrel-pant marker: {developmentDraft.grossYardsPerPc} yd/pc, fabric cost USD {developmentDraft.fabricCostPerPcUSD.toFixed(3)}/pc. Fabric price is a blended rate across allocated qualities. Change fabric settings in CAD Tab 3 and regenerate if needed.</p>
        <p>Enter actual CM, accessories (including elastic), washing, print and other costs. Commercial cost is calculated automatically at the displayed percentage; confirm this estimate before export. A quotation from this estimate is marked Indicative; a saved cost sheet stays a draft estimate.</p>
        <details><summary className="font-semibold cursor-pointer">Review pattern assumptions</summary><ul className="list-disc pl-5">{developmentDraft.assumptions.map(a=><li key={a}>{a}</li>)}</ul></details>
        <label className="flex items-center gap-2 font-semibold"><input type="checkbox" checked={developmentCostsConfirmed} onChange={e=>setDevelopmentCostsConfirmed(e.target.checked)} /> I reviewed all making costs and fabric assumptions for this indicative FOB estimate.</label>
      </section>}
      {staleSmv && <p role="alert" className="rounded-lg bg-amber-50 border border-amber-300 p-3 text-sm text-amber-900">The applied department CM belongs to another style. Recalculate CM for {styleNumber || 'the new style'} or manually enter its CM before saving, exporting or quoting.</p>}
      {/* Preset CAD Marker Ingestion Shortcuts */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3.5 shadow-xs">
        <div className="flex items-center gap-2 overflow-x-auto text-xs">
          <span className="text-slate-500 font-semibold flex items-center gap-1">
            <Scissors className="h-3.5 w-3.5 text-teal-600" />
            Example costings:
          </span>
          <button
            disabled={!!developmentDraft} onClick={() => handleSelectCadPreset('knit_tee')}
            className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-colors ${
              styleNumber === 'GF-2026-TS08'
                ? 'bg-[#0f1c3f] text-white'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            T-Shirt (0.245 kg/pc)
          </button>
          <button
            disabled={!!developmentDraft} onClick={() => handleSelectCadPreset('french_terry_hoodie')}
            className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-colors ${
              styleNumber === 'GF-2026-HD07'
                ? 'bg-[#0f1c3f] text-white'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            Hoodie (0.485 kg/pc)
          </button>
          <button
            disabled={!!developmentDraft} onClick={() => handleSelectCadPreset('woven_parka')}
            className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-colors ${
              styleNumber === 'GF-2026-JK01'
                ? 'bg-[#0f1c3f] text-white'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            Woven Parka (1.42 yds/pc)
          </button>
          <button
            disabled={!!developmentDraft} onClick={() => handleSelectCadPreset('denim_jeans')}
            className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-colors ${
              styleNumber === 'GF-2026-DN04'
                ? 'bg-[#0f1c3f] text-white'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            Denim Jeans (1.38 yds/pc)
          </button>
        </div>

        <div className="flex items-center gap-3 text-xs">
          <span className="text-slate-500">Order Qty:</span>
          <input
            type="number"
            value={orderQty}
            onChange={(e) => setOrderQty(parseInt(e.target.value) || 0)}
            className="w-24 rounded border border-slate-300 px-2 py-1 text-xs font-mono font-bold text-slate-900 text-right"
          />
          <span className="text-slate-400">pcs</span>
        </div>
      </div>

      <CostSheetPanel
        fields={sheetFields}
        onChange={(next) => setSheetFields((prev) => ({ ...prev, ...next }))}
        onPicture={(file) => void handlePicture(file)}
        sheet={costSheet}
        warnings={costSheetWarnings(costSheet)}
        orderNumber={sheetDetails?.orderSizes?.orderNumber}
        imageSource={sheetFields.pictureChanged ? 'added here' : sheetFields.imageDataUrl ? sheetDetails?.imageSource : ''}
        ratioSource={sheetFields.ratioChanged ? 'typed here' : sheetFields.ratioText ? sheetDetails?.ratioSource || 'saved cost sheet' : ''}
        busy={sheetBusy}
        blocked={!styleNumber.trim() ? 'Open or enter a style first.' : calculatedFabricCostPerPc <= 0 ? 'Enter the fabric consumption and price first.' : staleSmv ? 'Recalculate CM for this style first.' : ''}
        error={sheetError}
        onDownload={handleDownloadCostSheet}
      />

      {/* Main 2-Column Working Area */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Input Form (7 cols) */}
        <div className="lg:col-span-7 space-y-5">
          {/* Section 1: CAD Consumption & Fabric Price */}
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
            <div className="border-b border-slate-100 pb-2.5 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="flex h-6 w-6 items-center justify-center rounded-md bg-teal-600 text-white font-bold text-xs">
                  1
                </span>
                <h2 className="text-sm font-bold text-slate-900">
                  CAD Consumption & Fabric Price
                </h2>
              </div>
              <span className="text-[11px] font-mono text-teal-700 font-semibold">
                Fabric Cost: ${(calculatedFabricCostPerPc * mult).toFixed(2)} {unitLabel}
              </span>
            </div>

            {/* Style No. Consumption Auto-Sync Lookup */}
            <div className="rounded-lg border border-emerald-200 bg-emerald-50/50 p-3 space-y-2.5 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-800 mb-1">
                    Style No. (Auto-Inputs Consumption Report)
                  </label>
                  <input
                    type="text"
                    value={styleNumber}
                    onChange={(e) => handleStyleNumberChange(e.target.value)}
                    onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur(); }}
                    onBlur={(e) => { if (e.target.value.trim() && normalizeStyleKey(e.target.value) !== normalizeStyleKey(costsForStyle.current)) void openStyle(e.target.value); }}
                    placeholder="Type or select Style No."
                    className="w-full rounded-md border border-emerald-300 bg-white px-3 py-1.5 font-mono font-bold text-slate-900 focus:border-teal-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-800 mb-1">
                    Open a style
                  </label>
                  <select
                    value={styleOptions.find((n) => normalizeStyleKey(n) === normalizeStyleKey(styleNumber)) ?? ''}
                    disabled={openingStyle}
                    onChange={(e) => void openStyle(e.target.value)}
                    className="w-full rounded-md border border-emerald-300 bg-white px-3 py-1.5 font-bold text-slate-900 focus:border-teal-600 focus:outline-none"
                  >
                    <option value="">{openingStyle ? 'Opening…' : 'Select a style'}</option>
                    {styleOptions.map((n) => <option key={n} value={n}>{n}</option>)}
                  </select>
                </div>
              </div>

              {styleNotice && <p role="alert" className="rounded-md border border-amber-300 bg-amber-50 p-2 font-semibold text-amber-900">{styleNotice}</p>}
              {matchedConsumption && (
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-emerald-900 pt-0.5">
                  <span className="inline-flex items-center gap-1.5 font-semibold">
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                    Auto-Synced from <strong>{matchedConsumption.sourceEngine}</strong> ({matchedConsumption.department.toUpperCase()}):
                    Net {matchedConsumption.netConsumptionPerPc} → Gross{' '}
                    <strong>
                      {matchedConsumption.grossConsumptionPerPc} {matchedConsumption.cadUnit}/pc
                    </strong>
                    {matchedConsumption.fabricName ? ` · ${matchedConsumption.fabricName}` : ''}
                  </span>
                  {matchedConsumption.markerEfficiencyPct ? (
                    <span className="rounded bg-white border border-emerald-200 px-2 py-0.5 font-mono font-bold text-emerald-800">
                      Marker Eff: {matchedConsumption.markerEfficiencyPct}%
                    </span>
                  ) : null}
                </div>
              )}
            </div>

            <WastageInput pct={wastagePct} disabled={!wastageBase} onChange={handleWastageChange}
              note={wastageBase
                ? `Marker consumption without wastage: ${adjustForWastage(wastageBase.gross,wastageBase.pct,0)} ${cadUnit}/pc. The percentage replaces the previous allowance; it is not added twice.`
                : 'Load a saved CAD consumption to adjust its wastage. A consumption typed by hand is used exactly as entered.'} />

            {/* Fabric Unit Selection: Per Kg vs Per Yard */}
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Fabric Consumption Unit
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    disabled={!!developmentDraft}
                    onClick={() => {
                      setCadUnit('kg');
                      if (fabricUnitPrice < 5) setFabricUnitPrice(8.5);
                    }}
                    className={`py-1.5 px-3 rounded-lg border text-xs font-semibold transition-colors ${
                      cadUnit === 'kg'
                        ? 'border-teal-600 bg-teal-50 text-teal-900'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    Per Kg (Knit / Fleece)
                  </button>
                  <button
                    type="button"
                    disabled={!!developmentDraft}
                    onClick={() => {
                      setCadUnit('yards');
                      if (fabricUnitPrice > 7) setFabricUnitPrice(4.25);
                    }}
                    className={`py-1.5 px-3 rounded-lg border text-xs font-semibold transition-colors ${
                      cadUnit === 'yards'
                        ? 'border-teal-600 bg-teal-50 text-teal-900'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    Per Yard (Woven / Denim)
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  CAD Marker Consumption ({cadUnit === 'kg' ? 'Kg' : 'Yards'} / piece)
                </label>
                <div className="relative">
                  <input
                    type="number"
                    step="0.001"
                    value={cadConsumptionPerPc}
                    readOnly={!!developmentDraft}
                    onChange={(e) => {setCadConsumptionPerPc(parseFloat(e.target.value) || 0);loadWastage(null);}}
                    className="w-full rounded-md border border-slate-300 px-3 py-1.5 font-mono font-bold text-slate-900 focus:border-teal-600 focus:outline-none"
                  />
                  <span className="absolute right-3 top-2 text-[10px] font-mono text-slate-400">
                    {cadUnit}/pc ({(cadConsumptionPerPc * 12).toFixed(3)} {cadUnit}/doz)
                  </span>
                </div>
              </div>
            </div>

            {/* Fabric Price Input */}
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Fabric Price (USD per {cadUnit === 'kg' ? 'Kg' : 'Yard'})
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-2 text-slate-400 font-mono text-xs">$</span>
                  <input
                    type="number"
                    step="0.05"
                    value={fabricUnitPrice}
                    readOnly={!!developmentDraft}
                    onChange={(e) => setFabricUnitPrice(parseFloat(e.target.value) || 0)}
                    className="w-full rounded-md border border-slate-300 pl-7 pr-3 py-1.5 font-mono font-bold text-slate-900 focus:border-teal-600 focus:outline-none"
                  />
                  <span className="absolute right-3 top-2 text-[10px] font-mono text-slate-400">
                    /{cadUnit}
                  </span>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Total Fabric Cost ({unitLabel})
                </label>
                <div className="rounded-md border border-slate-200 bg-slate-50 px-3 py-1.5 font-mono font-bold text-teal-800 text-sm flex items-center justify-between">
                  <span>${(calculatedFabricCostPerPc * mult).toFixed(3)}</span>
                  <span className="text-[10px] text-slate-400 font-normal">
                    {cadConsumptionPerPc} {cadUnit} × ${fabricUnitPrice.toFixed(2)}{otherFabricsCost > 0 ? ` + $${otherFabricsCost.toFixed(3)} other fabrics` : ''}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Section 2: Itemized Making Cost Elements */}
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
            <div className="border-b border-slate-100 pb-2.5 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="flex h-6 w-6 items-center justify-center rounded-md bg-[#0f1c3f] text-white font-bold text-xs">
                  2
                </span>
                <h2 className="text-sm font-bold text-slate-900">
                  Itemized Making Cost Elements
                </h2>
              </div>
              <span className="text-xs text-slate-500">Input values in USD / piece</span>
            </div>

            <div className="space-y-2.5 text-xs">
              <SmvCmCosting inputs={smvInputs} onInputs={setSmvInputs} styleNumber={styleNumber} orderQty={orderQty} onQuantityChange={setOrderQty}
                current={staleSmv || isManualMakingOverride ? null : sewingCost}
                onApply={result => {
                  setSewingCost(result.cmPerPiece);
                  setAppliedSmv({styleNumber, result});
                  setIsManualMakingOverride(false);
                  setHasSaved(false);
                  setQuoteError('');
                }} />
              {appliedSmv && !staleSmv && !isManualMakingOverride && <p className="text-xs text-teal-800 bg-teal-50 rounded p-2">Applied: {appliedSmv.result.productName} — Total CM ${appliedSmv.result.cmPerPiece.toFixed(4)}/pc.</p>}
              {/* Sewing Cost */}
              <div className="flex items-center justify-between p-2.5 rounded-lg border border-slate-200 hover:border-slate-300 bg-slate-50/50 transition-colors">
                <div>
                  <span className="font-bold text-slate-900 block">Total CM (Cutting + Sewing + Finishing)</span>
                  <span className="text-[11px] text-slate-500">
                    Sum of department SMV × effective factory CPM; charged once
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="text-slate-400 font-mono">$</span>
                  <input
                    type="number"
                    aria-label="CM cost USD per piece"
                    step="any"
                    value={sewingCost}
                    onChange={(e) => {
                      setAppliedSmv(null);
                      setIsManualMakingOverride(false);
                      setSewingCost(parseFloat(e.target.value) || 0);
                    }}
                    className="w-20 rounded border border-slate-300 bg-white px-2 py-1 text-right font-mono font-bold text-slate-900 focus:border-teal-600 focus:outline-none"
                  />
                  <span className="text-[10px] text-slate-400 font-mono w-10">/pc</span>
                </div>
              </div>

              {/* Accessories Cost */}
              <div className="flex items-center justify-between p-2.5 rounded-lg border border-slate-200 hover:border-slate-300 bg-slate-50/50 transition-colors">
                <div>
                  <span className="font-bold text-slate-900 block">Accessories & Trims Cost</span>
                  <span className="text-[11px] text-slate-500">
                    Zippers, buttons, thread, main/care labels, hangtags, polybags, cartons
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="text-slate-400 font-mono">$</span>
                  <input
                    type="number"
                    step="0.05"
                    value={accessoriesCost}
                    onChange={(e) => {
                      setIsManualMakingOverride(false);
                      setAccessoriesCost(parseFloat(e.target.value) || 0);
                    }}
                    className="w-20 rounded border border-slate-300 bg-white px-2 py-1 text-right font-mono font-bold text-slate-900 focus:border-teal-600 focus:outline-none"
                  />
                  <span className="text-[10px] text-slate-400 font-mono w-10">/pc</span>
                </div>
              </div>

              {/* Print / Embroidery Cost */}
              <div className="flex items-center justify-between p-2.5 rounded-lg border border-slate-200 hover:border-slate-300 bg-slate-50/50 transition-colors">
                <div>
                  <span className="font-bold text-slate-900 block">Print / Embroidery Cost</span>
                  <span className="text-[11px] text-slate-500">
                    Screen print, heat seal transfer, chest embroidery, graphic embellishments
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="text-slate-400 font-mono">$</span>
                  <input
                    type="number"
                    step="0.05"
                    value={printEmbroideryCost}
                    onChange={(e) => {
                      setIsManualMakingOverride(false);
                      setPrintEmbroideryCost(parseFloat(e.target.value) || 0);
                    }}
                    className="w-20 rounded border border-slate-300 bg-white px-2 py-1 text-right font-mono font-bold text-slate-900 focus:border-teal-600 focus:outline-none"
                  />
                  <span className="text-[10px] text-slate-400 font-mono w-10">/pc</span>
                </div>
              </div>

              {/* Washing Cost */}
              <div className="flex items-center justify-between p-2.5 rounded-lg border border-slate-200 hover:border-slate-300 bg-slate-50/50 transition-colors">
                <div>
                  <span className="font-bold text-slate-900 block">Washing Cost</span>
                  <span className="text-[11px] text-slate-500">
                    Enzyme wash, silicon peach bath, ozone/vintage wash, softener treatment
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="text-slate-400 font-mono">$</span>
                  <input
                    type="number"
                    step="0.05"
                    value={washingCost}
                    onChange={(e) => {
                      setIsManualMakingOverride(false);
                      setWashingCost(parseFloat(e.target.value) || 0);
                    }}
                    className="w-20 rounded border border-slate-300 bg-white px-2 py-1 text-right font-mono font-bold text-slate-900 focus:border-teal-600 focus:outline-none"
                  />
                  <span className="text-[10px] text-slate-400 font-mono w-10">/pc</span>
                </div>
              </div>

              {/* Other Cost */}
              <div className="flex items-center justify-between p-2.5 rounded-lg border border-slate-200 hover:border-slate-300 bg-slate-50/50 transition-colors">
                <div>
                  <span className="font-bold text-slate-900 block">Other Cost</span>
                  <span className="text-[11px] text-slate-500">
                    Factory direct overhead, defect/rejection allowance (2%), testing & QC
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="text-slate-400 font-mono">$</span>
                  <input
                    type="number"
                    step="0.05"
                    value={otherCost}
                    onChange={(e) => {
                      setIsManualMakingOverride(false);
                      setOtherCost(parseFloat(e.target.value) || 0);
                    }}
                    className="w-20 rounded border border-slate-300 bg-white px-2 py-1 text-right font-mono font-bold text-slate-900 focus:border-teal-600 focus:outline-none"
                  />
                  <span className="text-[10px] text-slate-400 font-mono w-10">/pc</span>
                </div>
              </div>

              {/* Commercial Cost — rate entered as a percentage; USD amount derived automatically */}
              <div className="flex flex-wrap items-center justify-between gap-3 p-2.5 rounded-lg border border-teal-200 bg-teal-50/40">
                <div className="min-w-0 flex-1">
                  <span className="font-bold text-slate-900 block">Commercial Cost ({commercialCostPct}% Auto)</span>
                  <span className="text-[11px] text-slate-500 block">
                    Bank L/C, insurance, port handling & inland transport to Chittagong
                  </span>
                  <span className="text-[11px] text-teal-700 block">
                    {commercialCostPct}% × ${commercialCostBase.toFixed(4)} (fabric + making before commercial and quote uplift)
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <label className="flex items-center gap-1 text-xs font-semibold text-slate-700">
                    <input
                      aria-label="Commercial cost percentage"
                      type="number"
                      min="0"
                      max="100"
                      step="0.1"
                      value={commercialCostPct}
                      onChange={(e) => {
                        setIsManualMakingOverride(false);
                        setCommercialCostPct(normalizeCommercialCostPct(Number(e.target.value)));
                      }}
                      className="w-16 rounded border border-teal-300 bg-white px-2 py-1 text-right font-mono font-bold text-teal-800 focus:border-teal-600 focus:outline-none"
                    />
                    %
                  </label>
                  <output aria-label="Calculated commercial cost per piece" className="font-mono font-bold text-teal-800 bg-white border border-teal-200 rounded px-2 py-1">
                    ${commercialCost.toFixed(4)}
                  </output>
                  <span className="text-[10px] text-slate-500 font-mono">/pc</span>
                </div>
              </div>
            </div>
          </div>

          {/* Section 3: Editable "Total Making Cost" Facility */}
          <div className="rounded-xl border-2 border-teal-500/40 bg-teal-50/40 p-5 shadow-xs space-y-3">
            <div className="flex items-center justify-between border-b border-teal-200 pb-2.5">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-teal-950 flex items-center gap-1.5">
                  <Sparkles className="h-4 w-4 text-teal-700" />
                  3. Total Making Cost (Editable & Changeable)
                </span>
                <p className="text-[11px] text-slate-600 mt-0.5">
                  Total making includes commercial cost. Editing this total sets a negotiated override; reset to return to the itemized calculation. The total cannot be below the commercial charge on fabric alone.
                </p>
              </div>

              {isManualMakingOverride && (
                <button
                  type="button"
                  onClick={handleResetToSumOfLineItems}
                  className="text-[11px] text-teal-700 font-semibold hover:underline flex items-center gap-1"
                >
                  <RefreshCw className="h-3 w-3" />
                  Reset to sum of line items (${sumOfMakingLineItems.toFixed(3)})
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
              <div>
                <label className="block text-xs font-semibold text-slate-800 mb-1">
                  Adjust Total Making Cost (USD {unitLabel})
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-2.5 text-slate-500 font-mono text-sm font-bold">$</span>
                  <input
                    type="number"
                    step="0.05"
                    value={Number((effectiveMakingCost * mult).toFixed(4))}
                    onChange={(e) => {
                      const val = parseFloat(e.target.value) || 0;
                      handleTotalMakingCostChange(displayUnit === 'perDoz' ? val / 12 : val);
                    }}
                    className="w-full rounded-lg border-2 border-teal-600 bg-white pl-8 pr-3 py-2 font-mono text-lg font-bold text-slate-900 focus:outline-none shadow-xs"
                  />
                  <span className="absolute right-3 top-3 text-xs font-mono text-slate-400">
                    USD {unitLabel}
                  </span>
                </div>
              </div>

              <div className="rounded-lg bg-white border border-teal-200 p-3 space-y-1 text-xs">
                <div className="flex justify-between text-slate-600">
                  <span>Sum of Line Items:</span>
                  <span className="font-mono font-semibold">${(sumOfMakingLineItems * mult).toFixed(3)}</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Making Cost Status:</span>
                  <span
                    className={`font-semibold font-mono text-[11px] ${
                      isManualMakingOverride ? 'text-amber-700' : 'text-emerald-700'
                    }`}
                  >
                    {isManualMakingOverride ? 'Custom Negotiated Override' : 'Calculated from Line Items'}
                  </span>
                </div>
                <div className="flex justify-between text-slate-600 border-t border-slate-100 pt-1">
                  <span>Total Making / Doz:</span>
                  <span className="font-mono font-bold text-teal-800">
                    ${(effectiveMakingCost * 12).toFixed(2)} / doz
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: FOB Calculation, Profit Margin & Financials (5 cols) */}
        <div className="lg:col-span-5 space-y-5">
          {/* Main FOB Output Card */}
          <div className="rounded-2xl border-2 border-[#0f1c3f] bg-gradient-to-br from-[#0f1c3f] to-[#162752] text-white p-6 shadow-md space-y-5">
            <div>
              <div className="flex items-center justify-between">
                <span className="text-[11px] uppercase font-mono tracking-wider text-teal-300">
                  {developmentDraft ? (developmentCostsConfirmed?'INDICATIVE FOB ESTIMATE':'PRELIMINARY FOB — COSTS NOT CONFIRMED') : 'FINAL FOB QUOTATION'}
                </span>
                <span className="rounded bg-teal-500/20 text-teal-300 border border-teal-400/30 px-2 py-0.5 text-[10px] font-mono">
                  Incoterms FOB Chittagong
                </span>
              </div>

              <div className="mt-2 flex items-baseline gap-2">
                <span className="text-4xl font-extrabold font-mono text-white tracking-tight">
                  ${calculatedFOBPerPc.toFixed(2)}
                </span>
                <span className="text-sm text-slate-300 font-medium">USD / piece</span>
              </div>
              <div className="text-base font-mono font-bold text-teal-400 mt-0.5">
                ${calculatedFOBPerDoz.toFixed(2)} USD / Dozen
              </div>
            </div>

            {/* Requested quote uplift, explicitly distinguished from profit */}
            <div className="rounded-xl bg-white/10 p-3.5 border border-white/10 space-y-2.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-slate-200 flex items-center gap-1.5">
                  <Percent className="h-3.5 w-3.5 text-teal-300" />
                  FOB quote uplift:
                </span>
                <label className="inline-flex items-center gap-1 font-mono font-bold text-sm text-teal-200">
                  <input type="number" min="0" max="100" step="0.5" aria-label="FOB quote uplift percent" value={upliftPct}
                    onChange={(e) => setUpliftPct(Math.min(100, Math.max(0, parseFloat(e.target.value) || 0)))}
                    className="w-16 rounded border border-white/30 bg-white/15 px-2 py-0.5 text-right text-white focus:outline-none focus:ring-2 focus:ring-teal-300" />%
                </label>
              </div>
              <p className="text-[10px] leading-relaxed text-slate-300">Calculated as total fabric and making cost × {(1 + upliftPct / 100).toFixed(3)}. This commercial uplift is not a verified factory profit margin.</p>
            </div>

            {/* Fast Order Financial Summary */}
            <div className="space-y-2 text-xs border-t border-white/10 pt-3">
              <div className="flex justify-between text-slate-300">
                <span>Target Order Quantity:</span>
                <span className="font-mono font-semibold text-white">
                  {orderQty.toLocaleString()} pcs ({(orderQty / 12).toLocaleString()} doz)
                </span>
              </div>
              <div className="flex justify-between text-slate-300">
                <span>Fabric Cost / Piece:</span>
                <span className="font-mono font-semibold text-teal-300">
                  ${calculatedFabricCostPerPc.toFixed(2)} ({fabricSharePct.toFixed(1)}%)
                </span>
              </div>
              <div className="flex justify-between text-slate-300">
                <span>Making Cost / Piece:</span>
                <span className="font-mono font-semibold text-teal-300">
                  ${effectiveMakingCost.toFixed(2)} ({makingSharePct.toFixed(1)}%)
                </span>
              </div>
              <div className="flex justify-between text-slate-300">
                <span>Base Manufacturing Subtotal:</span>
                <span className="font-mono font-semibold text-white">
                  ${totalCostPerPc.toFixed(2)} / pc (${totalCostPerDoz.toFixed(2)} / doz)
                </span>
              </div>
              <div className="flex justify-between text-slate-300 border-t border-white/10 pt-2 text-sm">
                <span className="font-bold text-white">{developmentDraft?'Indicative order value:':'Total Purchase Order Value:'}</span>
                <span className="font-mono font-bold text-teal-300">
                  ${totalOrderValueUSD.toLocaleString("en-US", { maximumFractionDigits: 2 })} USD
                </span>
              </div>
              <div className="text-slate-300">Buyer total uses the rounded unit price. Before rounding: ${(calculatedFOBPerPc * orderQty).toLocaleString('en-US',{maximumFractionDigits:2})}</div>
              <div className="flex justify-between text-slate-300"><span>Requested quote uplift ({upliftPct}%):</span><span className="font-mono font-bold text-teal-300">{currency} {(totalCostPerPc * upliftPct / 100 * orderQty).toLocaleString(undefined, { maximumFractionDigits: 0 })}</span></div>
            </div>
          </div>

          {/* Visual Cost Structure Pie / Distribution Bar */}
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900 flex items-center gap-1.5">
              <Layers className="h-4 w-4 text-teal-600" />
              FOB Cost Driver Distribution
            </h3>

            {/* Progress Segment Bar */}
            <div className="h-4 w-full rounded-full overflow-hidden flex bg-slate-100 border border-slate-200">
              <div
                style={{ width: `${fabricSharePct}%` }}
                className="bg-teal-600 transition-all"
                title={`Fabric: ${fabricSharePct.toFixed(1)}%`}
              />
              <div
                style={{ width: `${(sewingCost / shareBase) * 100}%` }}
                className="bg-indigo-600 transition-all"
                title="Total CM (cutting, sewing, finishing)"
              />
              <div
                style={{ width: `${(accessoriesCost / shareBase) * 100}%` }}
                className="bg-amber-500 transition-all"
                title="Accessories"
              />
              <div
                style={{ width: `${((printEmbroideryCost + washingCost) / shareBase) * 100}%` }}
                className="bg-purple-500 transition-all"
                title="Wash & Print"
              />
              <div
                style={{ width: `${((otherCost + commercialCost) / shareBase) * 100}%` }}
                className="bg-slate-500 transition-all"
                title="Other & Commercial"
              />
              <div
                style={{ width: `${upliftPct}%` }}
                className="bg-emerald-500 transition-all"
                title={`Requested quote uplift: ${upliftPct}%`}
              />
            </div>

            {/* Legend */}
            <div className="grid grid-cols-2 gap-2 text-[11px] pt-1">
              <div className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-teal-600 shrink-0" />
                <span className="text-slate-600 truncate">Fabric:</span>
                <span className="font-mono font-bold text-slate-900 ml-auto">
                  ${(calculatedFabricCostPerPc * mult).toFixed(2)} ({fabricSharePct.toFixed(0)}%)
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-indigo-600 shrink-0" />
                <span className="text-slate-600 truncate">Total CM:</span>
                <span className="font-mono font-bold text-slate-900 ml-auto">
                  ${(sewingCost * mult).toFixed(2)}
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-amber-500 shrink-0" />
                <span className="text-slate-600 truncate">Accessories:</span>
                <span className="font-mono font-bold text-slate-900 ml-auto">
                  ${(accessoriesCost * mult).toFixed(2)}
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-purple-500 shrink-0" />
                <span className="text-slate-600 truncate">Wash & Print:</span>
                <span className="font-mono font-bold text-slate-900 ml-auto">
                  ${((printEmbroideryCost + washingCost) * mult).toFixed(2)}
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-slate-500 shrink-0" />
                <span className="text-slate-600 truncate">Other/Comm:</span>
                <span className="font-mono font-bold text-slate-900 ml-auto">
                  ${((otherCost + commercialCost) * mult).toFixed(2)}
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-emerald-500 shrink-0" />
                <span className="text-slate-600 truncate">Quote uplift:</span>
                <span className="font-mono font-bold text-emerald-700 ml-auto">
                  {upliftPct.toFixed(1)}%
                </span>
              </div>
            </div>
          </div>

          {/* Action to create Buyer Quotation */}
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs space-y-3">
            <span className="text-xs font-bold text-slate-900 block">
              Commercial Next Step:
            </span>
            <p className="text-xs text-slate-500 leading-relaxed">
              Review these details before creating a draft at the current FOB price per piece.
            </p>
            <div className="grid gap-2 text-xs text-slate-700">
              <label>Buyer name<input className="block w-full border rounded p-2" value={buyerName} onChange={e=>setBuyerName(e.target.value)} /></label>
              <label>Style description<input className="block w-full border rounded p-2" value={description} onChange={e=>setDescription(e.target.value)} /></label>
              <label>Fabric specification<input className="block w-full border rounded p-2" value={fabric} onChange={e=>setFabric(e.target.value)} /></label>
              {developmentDraft && <label className="flex items-start gap-2 rounded border border-amber-300 bg-amber-50 p-2 text-amber-900"><input type="checkbox" className="mt-0.5" checked={developmentCostsConfirmed} onChange={e=>{setDevelopmentCostsConfirmed(e.target.checked);setQuoteError('');}} /><span>I reviewed all costs and fabric assumptions. This style uses an estimated marker, so the quotation will be marked <strong>Indicative</strong> until the sample and final CAD are approved.</span></label>}
              {staleSmv && <p className="text-amber-800">Recalculate or enter CM for this style to enable the quotation.</p>}
              {quoteError && <p role="alert" className="text-red-700">{quoteError}</p>}
            </div>
            <button
              onClick={() => void generateQuotation()}
              disabled={staleSmv}
              className="w-full disabled:cursor-not-allowed disabled:opacity-50 inline-flex items-center justify-center gap-2 rounded-lg bg-teal-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-teal-700 shadow-xs transition-colors"
            >
              <FileSpreadsheet className="h-4 w-4" />
              <span>{developmentDraft ? 'Generate Indicative Buyer Quotation' : 'Generate Official Buyer Quotation'}</span>
              <ArrowRight className="h-4 w-4 ml-1" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

