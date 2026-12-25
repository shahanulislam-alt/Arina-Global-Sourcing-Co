import { SmvCmCosting } from './SmvCmCosting';
import { buyerAmounts, quotationFromCosting } from '../../services/quotationFromCosting';
import React, { useState, useEffect } from 'react';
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
import { DemoBadge } from '../common/DemoBadge';
import {
  getLatestStyleConsumption,
  getStyleConsumptionByStyleNo,
  listStyleConsumptionRecords,
  StyleConsumptionRecord,
} from '../../services/styleConsumptionRegistry';

interface FobCostingCalculatorProps {
  onNavigate?: (module: NavigationModule, quoteId: string) => void;
}

export const FobCostingCalculator: React.FC<FobCostingCalculatorProps> = ({ onNavigate }) => {
  const existingCostings = storageService.getCostings();
  const [selectedSheetId, setSelectedSheetId] = useState<string>(existingCostings[0]?.id || 'cost-01');

  // General Order Context
  const [styleNumber, setStyleNumber] = useState('GF-2026-TS08');
  const [buyerName, setBuyerName] = useState('H&M Hennes & Mauritz GBC');
  const [orderQty, setOrderQty] = useState<number>(30000);
  const [currency, setCurrency] = useState<'USD' | 'EUR' | 'GBP'>('USD');
  const [displayUnit, setDisplayUnit] = useState<'perPc' | 'perDoz'>('perPc');

  // CAD Consumption Source
  const [cadUnit, setCadUnit] = useState<'kg' | 'yards'>('kg');
  const [cadConsumptionPerPc, setCadConsumptionPerPc] = useState<number>(0.245); // e.g. 0.245 kg/pc for knit tee
  const [fabricUnitPrice, setFabricUnitPrice] = useState<number>(8.5); // e.g. $8.50 / kg

  // Itemized Making Cost Elements (in USD per piece)
  const [sewingCost, setSewingCost] = useState<number>(1.25); // Sewing cost (CM labor, SMV, line allocation)
  const [accessoriesCost, setAccessoriesCost] = useState<number>(0.65); // Accessories cost (labels, buttons, thread, polybag, carton)
  const [otherCost, setOtherCost] = useState<number>(0.25); // Other cost (overhead, rejection/defect allowance, inspection)
  const [printEmbroideryCost, setPrintEmbroideryCost] = useState<number>(0.45); // Print/Embroidery cost (screen print / embroidery)
  const [washingCost, setWashingCost] = useState<number>(0.2); // Washing cost (enzyme/silicone softener wash)
  const [commercialCost, setCommercialCost] = useState<number>(0.25); // Commercial cost (bank L/C, insurance, inland transport to Chittagong)

  // Direct Total Making Cost Adjustment Override
  const sumOfMakingLineItems =
    sewingCost + accessoriesCost + otherCost + printEmbroideryCost + washingCost + commercialCost;
  const [customTotalMakingCost, setCustomTotalMakingCost] = useState<number>(sumOfMakingLineItems);
  const [isManualMakingOverride, setIsManualMakingOverride] = useState<boolean>(false);
  const [savedConsumptionList, setSavedConsumptionList] = useState<StyleConsumptionRecord[]>(() =>
    listStyleConsumptionRecords()
  );
  const [description,setDescription] = useState('Basic Crew-Neck T-Shirt');
  const [fabric,setFabric] = useState('');
  const [quoteError,setQuoteError] = useState('');
  const [matchedConsumption, setMatchedConsumption] = useState<StyleConsumptionRecord | null>(null);

  const applyConsumptionRecord = (rec: StyleConsumptionRecord) => {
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
  };

  // When individual line items change and not in manual override mode, keep customTotalMakingCost in sync
  useEffect(() => {
    if (!isManualMakingOverride) {
      setCustomTotalMakingCost(Math.round(sumOfMakingLineItems * 1000) / 1000);
    }
  }, [sumOfMakingLineItems, isManualMakingOverride]);

  // Load latest consumption calculated from Universal AI CAD / Inquiry Consumption by Style No.
  useEffect(() => {
    setSavedConsumptionList(listStyleConsumptionRecords());
    try {
      const stored =
        typeof window !== 'undefined' ? localStorage.getItem('arina_active_cad_consumption') : null;
      if (stored) {
        const parsed = JSON.parse(stored);
        const byStyle = parsed.styleNumber
          ? getStyleConsumptionByStyleNo(parsed.styleNumber)
          : null;
        if (byStyle) {
          applyConsumptionRecord(byStyle);
          return;
        }
        if (parsed.styleNumber) setStyleNumber(parsed.styleNumber);
        setBuyerName(parsed.buyerName || '');
        setDescription(parsed.styleName || parsed.productCategory || '');
        setFabric(parsed.fabricType || '');
        if (parsed.cadUnit === 'kg' || parsed.cadUnit === 'yards') setCadUnit(parsed.cadUnit);
        if (parsed.cadConsumptionPerPc && parsed.cadConsumptionPerPc > 0) {
          setCadConsumptionPerPc(parsed.cadConsumptionPerPc);
        }
        if (parsed.fabricUnitPriceUSD && parsed.fabricUnitPriceUSD > 0) {
          setFabricUnitPrice(parsed.fabricUnitPriceUSD);
        }
        if (parsed.orderQty && parsed.orderQty > 0) {
          setOrderQty(parsed.orderQty);
        }
      } else {
        const latest = getLatestStyleConsumption();
        if (latest) applyConsumptionRecord(latest);
      }
    } catch {
      // silent fallback
    }
  }, []);

  const handleStyleNumberChange = (nextStyleNo: string) => {
    setStyleNumber(nextStyleNo);
    const match = getStyleConsumptionByStyleNo(nextStyleNo);
    if (match) {
      applyConsumptionRecord(match);
    } else {
      setMatchedConsumption(null);
      setDescription(''); setFabric(''); setBuyerName('');
    }
  };

  // Active Total Making Cost to use in calculations
  const effectiveMakingCost = isManualMakingOverride ? customTotalMakingCost : sumOfMakingLineItems;

  // Factory Margin & Calculation
  const [upliftPct] = useState<number>(5.0); // User-requested quotation uplift; not a profit margin.
  const [hasSaved, setHasSaved] = useState(false);

  // Fabric Cost Calculation based on CAD Consumption
  const calculatedFabricCostPerPc = cadConsumptionPerPc * fabricUnitPrice;
  const calculatedFabricCostPerDoz = calculatedFabricCostPerPc * 12;

  // Total Manufacturing Cost before margin
  const totalCostPerPc = calculatedFabricCostPerPc + effectiveMakingCost;
  const totalCostPerDoz = totalCostPerPc * 12;

  // FOB quote estimate: base cost plus the requested 5% uplift. This is not a profit guarantee.
  const calculatedFOBPerPc = totalCostPerPc * (1 + upliftPct / 100);
  const calculatedFOBPerDoz = calculatedFOBPerPc * 12;

  // Order Totals
  const {totalUSD: totalOrderValueUSD} = buyerAmounts(calculatedFOBPerPc,orderQty);
  const generateQuotation = () => {
    setQuoteError('');
    try {
      const company = storageService.getCompanyProfile();
      const quote = quotationFromCosting({
        styleNumber, buyerName, description, fabric, quantity:orderQty, fob:calculatedFOBPerPc,
        consumption:cadConsumptionPerPc, unit:cadUnit, buyers:storageService.getBuyers(),
        companyName:company.companyName, companyAddress:company.officeAddress || company.factoryAddress,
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
  const totalFabricRequired = cadConsumptionPerPc * orderQty;

  // Percentage Distribution
  const fabricSharePct = (calculatedFabricCostPerPc / calculatedFOBPerPc) * 100;
  const makingSharePct = (effectiveMakingCost / calculatedFOBPerPc) * 100;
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
    setIsManualMakingOverride(false);
    setMatchedConsumption(null);
    setDescription(''); setFabric('');
    if (presetKey === 'knit_tee') {
      setStyleNumber('GF-2026-TS08');
      setBuyerName('H&M Hennes & Mauritz GBC');
      setCadUnit('kg');
      setCadConsumptionPerPc(0.245);
      setFabricUnitPrice(8.5);
      setSewingCost(1.25);
      setAccessoriesCost(0.65);
      setOtherCost(0.2);
      setPrintEmbroideryCost(0.45);
      setWashingCost(0.2);
      setCommercialCost(0.25);
    } else if (presetKey === 'woven_parka') {
      setStyleNumber('GF-2026-JK01');
      setBuyerName('Target Sourcing Services');
      setCadUnit('yards');
      setCadConsumptionPerPc(1.42);
      setFabricUnitPrice(8.75);
      setSewingCost(4.8);
      setAccessoriesCost(3.85);
      setOtherCost(0.65);
      setPrintEmbroideryCost(0.5);
      setWashingCost(1.2);
      setCommercialCost(0.6);
    } else if (presetKey === 'french_terry_hoodie') {
      setStyleNumber('GF-2026-HD07');
      setBuyerName('Inditex (Zara / Pull&Bear)');
      setCadUnit('kg');
      setCadConsumptionPerPc(0.485);
      setFabricUnitPrice(7.8);
      setSewingCost(2.4);
      setAccessoriesCost(1.35);
      setOtherCost(0.35);
      setPrintEmbroideryCost(0.85);
      setWashingCost(0.45);
      setCommercialCost(0.35);
    } else if (presetKey === 'denim_jeans') {
      setStyleNumber('GF-2026-DN04');
      setBuyerName('Next Sourcing Limited');
      setCadUnit('yards');
      setCadConsumptionPerPc(1.38);
      setFabricUnitPrice(4.65);
      setSewingCost(2.85);
      setAccessoriesCost(1.45);
      setOtherCost(0.4);
      setPrintEmbroideryCost(0.25);
      setWashingCost(1.85);
      setCommercialCost(0.45);
    }
    setHasSaved(false);
  };

  const handleSaveCostSheet = () => {
    const newSheet: FobCostingSheet = {
      id: selectedSheetId || `cost-${Date.now()}`,
      quoteRef: `QT-${Date.now().toString().slice(-4)}`,
      styleNumber,
      buyerName,
      orderQty,
      currency,
      fabricCostPerPc: calculatedFabricCostPerPc,
      trimsCostPerPc: accessoriesCost,
      costOfMakingCMPerPc: sewingCost,
      washAndPrintCostPerPc: printEmbroideryCost + washingCost,
      commercialAndTestingPerPc: commercialCost + otherCost,
      freightCostPerPc: 0.35,
      factoryMarginPct: 0,
      fobUpliftPct: upliftPct,
      calculatedFOBPerPc: calculatedFOBPerPc,
      calculatedFOBPerDoz: calculatedFOBPerDoz,
      status: 'Approved',
      // Enhanced fields
      cadConsumptionPerPc,
      cadConsumptionUnit: cadUnit,
      fabricUnitPrice,
      sewingCostPerPc: sewingCost,
      accessoriesCostPerPc: accessoriesCost,
      otherCostPerPc: otherCost,
      printEmbroideryCostPerPc: printEmbroideryCost,
      washingCostPerPc: washingCost,
      commercialCostPerPc: commercialCost,
      totalMakingCostPerPc: effectiveMakingCost,
    };

    storageService.saveCosting(newSheet);
    setHasSaved(true);
    setTimeout(() => setHasSaved(false), 3000);
  };

  const handleExportCSV = () => {
    const csvContent =
      'data:text/csv;charset=utf-8,' +
      [
        'GARMENTFLOW AI - FOB COSTING BREAKDOWN SHEET',
        `Generated Date: ${new Date().toISOString()}`,
        `Style Number: ${styleNumber}`,
        `Buyer Name: ${buyerName}`,
        `Order Quantity: ${orderQty} pcs`,
        `Currency: ${currency}`,
        '',
        '--- CAD FABRIC CONSUMPTION ---',
        `CAD Consumption Per Pc: ${cadConsumptionPerPc} ${cadUnit}/pc`,
        `CAD Consumption Per Dozen: ${(cadConsumptionPerPc * 12).toFixed(3)} ${cadUnit}/doz`,
        `Fabric Unit Price: $${fabricUnitPrice.toFixed(2)} / ${cadUnit}`,
        `Calculated Fabric Cost Per Pc: $${calculatedFabricCostPerPc.toFixed(3)}`,
        `Calculated Fabric Cost Per Dozen: $${calculatedFabricCostPerDoz.toFixed(2)}`,
        '',
        '--- ITEMIZED MAKING COST ELEMENTS (USD) ---',
        `Sewing Cost (CM Labor): $${sewingCost.toFixed(3)} / pc | $${(sewingCost * 12).toFixed(2)} / doz`,
        `Accessories Cost (Trims & Pkg): $${accessoriesCost.toFixed(3)} / pc | $${(accessoriesCost * 12).toFixed(2)} / doz`,
        `Print / Embroidery Cost: $${printEmbroideryCost.toFixed(3)} / pc | $${(printEmbroideryCost * 12).toFixed(2)} / doz`,
        `Washing Cost: $${washingCost.toFixed(3)} / pc | $${(washingCost * 12).toFixed(2)} / doz`,
        `Other Cost (Overhead & Defect Allow.): $${otherCost.toFixed(3)} / pc | $${(otherCost * 12).toFixed(2)} / doz`,
        `Commercial Cost (L/C, Port & Transport): $${commercialCost.toFixed(3)} / pc | $${(commercialCost * 12).toFixed(2)} / doz`,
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
        `TOTAL BULK FABRIC BOOKING REQUIRED: ${totalFabricRequired.toLocaleString()} ${cadUnit}`,
      ].join('\n');

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `${styleNumber}_FOB_Costing_Sheet_${currency}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const mult = displayUnit === 'perDoz' ? 12 : 1;
  const unitLabel = displayUnit === 'perDoz' ? '/ doz' : '/ pc';

  return (
    <div className="space-y-6">
      <SmvCmCosting key={styleNumber} orderQty={orderQty} onApply={cost => { setSewingCost(cost); setIsManualMakingOverride(false); }} />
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
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 shadow-2xs transition-colors"
          >
            <Download className="h-3.5 w-3.5 text-teal-600" />
            <span>Export CSV</span>
          </button>

          <button
            onClick={handleSaveCostSheet}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#0f1c3f] px-3.5 py-1.5 text-xs font-semibold text-white shadow-xs hover:bg-slate-800 transition-colors"
          >
            {hasSaved ? <Check className="h-3.5 w-3.5 text-teal-400" /> : <Save className="h-3.5 w-3.5" />}
            <span>{hasSaved ? 'Saved to System' : 'Save Cost Sheet'}</span>
          </button>
        </div>
      </div>

      {/* Preset CAD Marker Ingestion Shortcuts */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3.5 shadow-xs">
        <div className="flex items-center gap-2 overflow-x-auto text-xs">
          <span className="text-slate-500 font-semibold flex items-center gap-1">
            <Scissors className="h-3.5 w-3.5 text-teal-600" />
            Import CAD Marker Spec:
          </span>
          <button
            onClick={() => handleSelectCadPreset('knit_tee')}
            className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-colors ${
              styleNumber === 'GF-2026-TS08'
                ? 'bg-[#0f1c3f] text-white'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            T-Shirt (0.245 kg/pc)
          </button>
          <button
            onClick={() => handleSelectCadPreset('french_terry_hoodie')}
            className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-colors ${
              styleNumber === 'GF-2026-HD07'
                ? 'bg-[#0f1c3f] text-white'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            Hoodie (0.485 kg/pc)
          </button>
          <button
            onClick={() => handleSelectCadPreset('woven_parka')}
            className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-colors ${
              styleNumber === 'GF-2026-JK01'
                ? 'bg-[#0f1c3f] text-white'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            Woven Parka (1.42 yds/pc)
          </button>
          <button
            onClick={() => handleSelectCadPreset('denim_jeans')}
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
                    placeholder="Type or select Style No."
                    className="w-full rounded-md border border-emerald-300 bg-white px-3 py-1.5 font-mono font-bold text-slate-900 focus:border-teal-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-800 mb-1">
                    Select Saved Consumption by Style No.
                  </label>
                  <select
                    value={matchedConsumption?.styleNumber || ''}
                    onChange={(e) => {
                      if (e.target.value) handleStyleNumberChange(e.target.value);
                    }}
                    className="w-full rounded-md border border-emerald-300 bg-white px-3 py-1.5 font-bold text-slate-900 focus:border-teal-600 focus:outline-none"
                  >
                    <option value="">-- Load from CAD / Consumption ({savedConsumptionList.length}) --</option>
                    {savedConsumptionList.map((rec) => (
                      <option key={rec.styleNumber} value={rec.styleNumber}>
                        {rec.styleNumber} ({rec.department.toUpperCase()}) — {rec.grossConsumptionPerPc}{' '}
                        {rec.cadUnit}/pc
                      </option>
                    ))}
                  </select>
                </div>
              </div>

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

            {/* Fabric Unit Selection: Per Kg vs Per Yard */}
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Fabric Consumption Unit
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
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
                    onChange={(e) => setCadConsumptionPerPc(parseFloat(e.target.value) || 0)}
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
                    {cadConsumptionPerPc} {cadUnit} × ${fabricUnitPrice.toFixed(2)}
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
              <StyleMinutes key={styleNumber} qty={orderQty} current={isManualMakingOverride ? null : sewingCost}
                apply={cost=>{setIsManualMakingOverride(false);setSewingCost(cost)}} />
              {/* Sewing Cost */}
              <div className="flex items-center justify-between p-2.5 rounded-lg border border-slate-200 hover:border-slate-300 bg-slate-50/50 transition-colors">
                <div>
                  <span className="font-bold text-slate-900 block">Sewing Cost (CM / Cut & Make)</span>
                  <span className="text-[11px] text-slate-500">
                    Sewing labor, operator line allocation, SMV minutes & direct cutting
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="text-slate-400 font-mono">$</span>
                  <input
                    type="number"
                    step="any"
                    value={sewingCost}
                    onChange={(e) => {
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

              {/* Commercial Cost */}
              <div className="flex items-center justify-between p-2.5 rounded-lg border border-slate-200 hover:border-slate-300 bg-slate-50/50 transition-colors">
                <div>
                  <span className="font-bold text-slate-900 block">Commercial Cost</span>
                  <span className="text-[11px] text-slate-500">
                    Bank L/C charges, insurance, port handling & inland transport to Chittagong
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="text-slate-400 font-mono">$</span>
                  <input
                    type="number"
                    step="0.05"
                    value={commercialCost}
                    onChange={(e) => {
                      setIsManualMakingOverride(false);
                      setCommercialCost(parseFloat(e.target.value) || 0);
                    }}
                    className="w-20 rounded border border-slate-300 bg-white px-2 py-1 text-right font-mono font-bold text-slate-900 focus:border-teal-600 focus:outline-none"
                  />
                  <span className="text-[10px] text-slate-400 font-mono w-10">/pc</span>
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
                  You can directly change the Total Making Cost below; the FOB cost will automatically recalculate.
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
                    value={displayUnit === 'perDoz' ? customTotalMakingCost * 12 : customTotalMakingCost}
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
                  FINAL FOB QUOTATION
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
                <span className="font-mono font-bold text-sm text-teal-300 bg-white/15 px-2 py-0.5 rounded">
                  {upliftPct.toFixed(1)}%
                </span>
              </div>
              <p className="text-[10px] leading-relaxed text-slate-300">Calculated as total fabric and making cost × 1.05. This commercial uplift is not a verified factory profit margin.</p>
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
                <span className="font-bold text-white">Total Purchase Order Value:</span>
                <span className="font-mono font-bold text-teal-300">
                  ${totalOrderValueUSD.toLocaleString("en-US", { maximumFractionDigits: 2 })} USD
                </span>
              </div>
              <div className="text-slate-300">Buyer total uses the rounded unit price. Before rounding: ${(calculatedFOBPerPc * orderQty).toLocaleString('en-US',{maximumFractionDigits:2})}</div>
              <div className="flex justify-between text-slate-300"><span>Requested quote uplift (5%):</span><span className="font-mono font-bold text-teal-300">{currency} {(totalCostPerPc * upliftPct / 100 * orderQty).toLocaleString(undefined, { maximumFractionDigits: 0 })}</span></div>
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
                style={{ width: `${(sewingCost / calculatedFOBPerPc) * 100}%` }}
                className="bg-indigo-600 transition-all"
                title="Sewing (CM)"
              />
              <div
                style={{ width: `${(accessoriesCost / calculatedFOBPerPc) * 100}%` }}
                className="bg-amber-500 transition-all"
                title="Accessories"
              />
              <div
                style={{ width: `${((printEmbroideryCost + washingCost) / calculatedFOBPerPc) * 100}%` }}
                className="bg-purple-500 transition-all"
                title="Wash & Print"
              />
              <div
                style={{ width: `${((otherCost + commercialCost) / calculatedFOBPerPc) * 100}%` }}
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
                <span className="text-slate-600 truncate">Sewing:</span>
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
              {quoteError && <p role="alert" className="text-red-700">{quoteError}</p>}
            </div>
            <button
              onClick={generateQuotation}
              className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-teal-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-teal-700 shadow-xs transition-colors"
            >
              <FileSpreadsheet className="h-4 w-4" />
              <span>Generate Official Buyer Quotation</span>
              <ArrowRight className="h-4 w-4 ml-1" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};


const minuteRanges: Record<string,[number,number]> = {
  'Basic T-shirt':[5,8], 'Polo shirt':[9,14], Sweatshirt:[10,16], Hoodie:[15,25],
  'Woven shirt':[18,28], Jeans:[18,30], 'Cargo pants':[25,40], Blouse:[15,30],
  Dress:[20,45], Blazer:[45,80], 'Puffer jacket':[35,65], 'Winter jacket':[40,90],
  Boxers:[5,10], Leggings:[6,12]
};

function sewingRate(minutes:number, rate:number, efficiency:number, adjusted:boolean, cutting:number) {
  if (!(minutes>0 && rate>0 && cutting>=0 && (adjusted || efficiency>0 && efficiency<=100))) return null;
  const sewing=minutes*rate/(adjusted ? 1 : efficiency/100);
  return Number.isFinite(sewing+cutting) && sewing>0 ? {sewing, unit:sewing+cutting} : null;
}

function StyleMinutes({qty,current,apply}:{qty:number,current:number|null,apply:(value:number)=>void}) {
  const [product,select]=useState('');
  const [minutes,setMinutes]=useState('');
  const [rate,setRate]=useState('');
  const [eff,setEff]=useState('');
  const [cut,setCut]=useState('0');
  const [adjusted,setAdjusted]=useState(false);
  const [operations,edit]=useState<{name:string,time:string}[]>([]);
  const total=operations.length ? operations.reduce((sum,row)=>row.name.trim() && +row.time>0 ? sum+Number(row.time) : NaN,0) : Number(minutes);
  const result=product && cut.trim() ? sewingRate(total,+rate,+eff,adjusted,+cut) : null;
  const field='block mt-1 w-full min-w-0 rounded border border-slate-300 bg-white p-2 text-slate-900';
  const btn='rounded border border-teal-700 px-2 py-1 text-teal-800 font-semibold';
  return <details className="rounded-lg border border-teal-200 bg-teal-50 p-3 text-slate-800">
    <summary className="cursor-pointer font-bold text-teal-900">Product SMV &amp; sewing cost · USD</summary>
    <div className="mt-3 space-y-3">
      <label className="block">Product
        <select className={field} value={product} onChange={e=>{
          const name=e.target.value, range=minuteRanges[name];
          select(name);edit([]);setMinutes(range ? String((range[0]+range[1])/2) : '');
        }}>
          <option value="">Choose a product</option>
          {Object.entries(minuteRanges).map(([name,r])=><option key={name} value={name}>{name} · {r.join('–')} min</option>)}
          <option value="Custom">Custom style</option>
        </select>
      </label>
      <p>Ranges and midpoints are illustrative. Confirm minutes with factory IE before quoting. Changing product resets operations.</p>
      {!operations.length && <label className="block">Sewing SMV per piece
        <input className={field} type="number" min="0" step="any" value={minutes} onChange={e=>setMinutes(e.target.value)}/>
      </label>}
      {operations.map((row,i)=><div key={i} className="flex items-end gap-2">
        <label className="min-w-0 flex-1">Operation<input className={field} value={row.name} onChange={e=>edit(operations.map((r,j)=>i===j?{...r,name:e.target.value}:r))}/></label>
        <label className="w-24">Min / piece<input className={field} type="number" min="0" step="any" value={row.time} onChange={e=>edit(operations.map((r,j)=>i===j?{...r,time:e.target.value}:r))}/></label>
        <button type="button" className={btn} onClick={()=>edit(operations.filter((_,j)=>i!==j))}>Remove</button>
      </div>)}
      <button type="button" disabled={!product} className={btn} onClick={()=>edit([...operations,{name:'',time:''}])}>+ Add operation</button>
      <p>Operation rows replace the single SMV. Include all repeats per piece. Total SMV: <b>{total>0?total.toFixed(3):'—'}</b></p>
      <label className="block"><input type="checkbox" checked={adjusted} onChange={e=>setAdjusted(e.target.checked)}/> Factory rate already includes efficiency</label>
      <div className="grid grid-cols-2 gap-2">
        <label>USD / {adjusted?'standard':'available'} minute<input className={field} type="number" step="any" min="0" value={rate} onChange={e=>setRate(e.target.value)}/></label>
        {!adjusted && <label>Efficiency (%)<input className={field} type="number" min="0" max="100" step="any" value={eff} onChange={e=>setEff(e.target.value)}/></label>}
        <label>Direct cutting USD / pc<input className={field} type="number" min="0" step="any" value={cut} onChange={e=>setCut(e.target.value)}/></label>
      </div>
      <p>Enter zero for cutting if already included. Apply replaces the sewing line and clears any manual making total. Only the applied amount transfers to the costing sheet.</p>
      {result ? <div className="rounded bg-white p-3 space-y-2">
        <p>Sewing ${result.sewing.toFixed(4)} + cutting ${Number(cut).toFixed(4)} per piece</p>
        <strong>Cut &amp; make ${result.unit.toFixed(4)} / pc {qty>0 && <> · ${(result.unit*qty).toFixed(2)} for {qty} pcs</>}</strong>
        <button type="button" className="block rounded bg-teal-800 text-white px-3 py-2" onClick={()=>apply(result.unit)}>{current===result.unit?'Matches current sewing cost':'Apply to FOB costing'}</button>
      </div> : <p>Choose a product, complete the SMV and enter a positive rate and, where applicable, efficiency above 0% and up to 100%.</p>}
    </div>
  </details>
}
