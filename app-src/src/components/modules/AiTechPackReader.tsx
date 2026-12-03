import React, { useState } from 'react';
import { FileCode2, Sparkles, Upload, CheckCircle2, FileText, ArrowRight, RefreshCw, Scissors, Database } from 'lucide-react';
import { DemoBadge } from '../common/DemoBadge';

export const AiTechPackReader: React.FC = () => {
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [selectedPreset, setSelectedPreset] = useState('TechPack_GF-2026-JK01_Target.pdf');
  const [activeTab, setActiveTab] = useState<'summary' | 'bom' | 'seams' | 'raw'>('summary');

  // Simulated extracted state
  const [parsedData, setParsedData] = useState({
    styleNumber: 'GF-2026-JK01',
    buyer: 'Target Sourcing Services',
    season: 'Autumn/Winter 2026',
    garmentType: 'All-Weather Technical Hooded Parka',
    fabric: {
      name: '3-Layer Bonded Softshell w/ TPU Membrane',
      gsm: 290,
      composition: '92% Recycled Polyester, 8% Elastane',
      yarnCount: '50D/72F DTY Face + 20D TPU Film + 30D Microfleece Back',
      finish: 'C0 PFC-Free DWR Water Repellent (Spray Rating 90/100)',
    },
    bom: [
      { item: 'Main Shell Fabric', placement: 'Body, Hood, Sleeves', spec: '290 GSM 3-Layer Softshell', consumption: '1.45 m', costUSD: 11.2 },
      { item: 'Waterproof Zipper', placement: 'Center Front (CF)', spec: 'YKK #5 Aquaguard Matte Black 75cm', consumption: '1 pc', costUSD: 1.85 },
      { item: 'Chest Pocket Zips', placement: 'Twin Chest Pockets', spec: 'YKK #3 Reversed Concealed 18cm', consumption: '2 pcs', costUSD: 1.2 },
      { item: 'Main Brand Woven Label', placement: 'Inner Back Neck', spec: 'Damask High-Density 50D Damask', consumption: '1 pc', costUSD: 0.12 },
      { item: 'Care / Content Label', placement: 'Inner Left Seam 10cm from hem', spec: 'Satin Printed QR code + wash symbols', consumption: '1 pc', costUSD: 0.08 },
      { item: 'Bungee Cord & Lock', placement: 'Hood & Bottom Hem', spec: '3mm Elastic Cord + Duraflex Cohaesive Lock', consumption: '2 sets', costUSD: 0.6 },
    ],
    seams: [
      { operation: 'Side Seam & Sleeves', seamClass: 'ISO 4915 #504', stitchType: '3-Thread Overlock + Safety Stitch', spi: 12 },
      { operation: 'Center Front Zipper Attachment', seamClass: 'ISO 4915 #301', stitchType: 'Single Needle Lockstitch w/ Teflon Foot', spi: 11 },
      { operation: 'Seam Sealing Waterproof Tape', seamClass: 'Bemis 3-Layer', stitchType: 'Hot Air Seam Sealing (temp 420°C, speed 3.2m/min)', spi: 0 },
      { operation: 'Pocket Flap Topstitch', seamClass: 'ISO 4915 #301', stitchType: 'Single Needle 1/4" Edge Gauge', spi: 10 },
    ],
  });

  const handleRunAiAnalysis = () => {
    setIsAnalyzing(true);
    setTimeout(() => {
      setIsAnalyzing(false);
      if (selectedPreset.includes('HM')) {
        setParsedData({
          styleNumber: 'GF-2026-TS08',
          buyer: 'H&M Hennes & Mauritz GBC',
          season: 'Spring/Summer 2026',
          garmentType: 'Heavyweight Drop-Shoulder Boxy Tee',
          fabric: {
            name: '100% Combed Compact Ring-Spun Single Jersey',
            gsm: 240,
            composition: '100% GOTS Certified Organic Cotton',
            yarnCount: '20s/1 Combed Ring Spun',
            finish: 'Silicon Peach Soft Handfeel Wash',
          },
          bom: [
            { item: 'Single Jersey Shell', placement: 'Front, Back, Sleeves', spec: '240 GSM Combed Organic Cotton', consumption: '0.28 kg', costUSD: 2.15 },
            { item: '1x1 Rib Collar', placement: 'Neck Band 2.5cm width', spec: '240 GSM 95% Cotton 5% Spandex Rib', consumption: '0.04 kg', costUSD: 0.32 },
            { item: 'Main Heat Transfer Label', placement: 'Inner Center Back Neck', spec: 'Eco-Silicone Tagless Heat Transfer', consumption: '1 pc', costUSD: 0.06 },
            { item: 'Organic GOTS Hangtag', placement: 'Left Sleeve Loop', spec: 'FSC Recycled Kraft Paper 350 GSM', consumption: '1 pc', costUSD: 0.09 },
          ],
          seams: [
            { operation: 'Shoulder Seam with Clear Tape', seamClass: 'ISO 4915 #514', stitchType: '4-Thread Overlock w/ Mobilon Tape', spi: 12 },
            { operation: 'Neckband Binding', seamClass: 'ISO 4915 #602', stitchType: '2-Needle Coverstitch 1/8" Gauge', spi: 12 },
            { operation: 'Sleeve & Bottom Hem', seamClass: 'ISO 4915 #605', stitchType: '3-Needle Bottom Coverstitch 2.5cm Blind', spi: 12 },
          ],
        });
      }
    }, 1100);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-lg font-bold text-slate-900 tracking-tight">AI Tech Pack Reader & BOM Parser</h2>
            <DemoBadge label="OCR & NLP ENGINE" />
          </div>
          <p className="text-xs text-slate-500">
            Ingest buyer technical dossiers, PDF packets, and spec sheets with automated Bill of Materials (BOM) extraction.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <select
            value={selectedPreset}
            onChange={(e) => setSelectedPreset(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900 focus:border-teal-600 focus:outline-none"
          >
            <option value="TechPack_GF-2026-JK01_Target.pdf">Sample 1: Target Outdoor Parka (PDF)</option>
            <option value="TechPack_HM-TS08_Final.pdf">Sample 2: H&M Organic Cotton Tee (PDF)</option>
          </select>

          <button
            onClick={handleRunAiAnalysis}
            disabled={isAnalyzing}
            className="inline-flex items-center gap-1.5 rounded-lg bg-teal-600 px-4 py-1.5 text-xs font-semibold text-white shadow-xs hover:bg-teal-700 transition-colors disabled:opacity-50"
          >
            {isAnalyzing ? <RefreshCw className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
            <span>Parse Tech Pack</span>
          </button>
        </div>
      </div>

      {/* Main Extracted View */}
      <div className="rounded-xl border border-slate-200 bg-white shadow-xs overflow-hidden">
        {/* Navigation Tabs */}
        <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-5 py-2.5">
          <div className="flex items-center gap-2">
            <button
              onClick={() => setActiveTab('summary')}
              className={`rounded-md px-3 py-1 text-xs font-medium transition-colors ${
                activeTab === 'summary' ? 'bg-white text-slate-900 shadow-xs font-semibold' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Style Overview
            </button>
            <button
              onClick={() => setActiveTab('bom')}
              className={`rounded-md px-3 py-1 text-xs font-medium transition-colors ${
                activeTab === 'bom' ? 'bg-white text-slate-900 shadow-xs font-semibold' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Bill of Materials (BOM)
            </button>
            <button
              onClick={() => setActiveTab('seams')}
              className={`rounded-md px-3 py-1 text-xs font-medium transition-colors ${
                activeTab === 'seams' ? 'bg-white text-slate-900 shadow-xs font-semibold' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Stitch & Seam Specs (SPI)
            </button>
          </div>

          <span className="text-[11px] font-mono text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
            AI Confidence: 99.4%
          </span>
        </div>

        {/* Tab 1: Overview */}
        {activeTab === 'summary' && (
          <div className="p-6 space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="rounded-lg bg-slate-50 p-3.5 border border-slate-100">
                <span className="text-[11px] text-slate-500 uppercase block">Style Number</span>
                <span className="text-base font-bold font-mono text-slate-900">{parsedData.styleNumber}</span>
              </div>
              <div className="rounded-lg bg-slate-50 p-3.5 border border-slate-100">
                <span className="text-[11px] text-slate-500 uppercase block">Buyer Account</span>
                <span className="text-sm font-semibold text-slate-900">{parsedData.buyer}</span>
              </div>
              <div className="rounded-lg bg-slate-50 p-3.5 border border-slate-100">
                <span className="text-[11px] text-slate-500 uppercase block">Target Season</span>
                <span className="text-sm font-semibold text-slate-900">{parsedData.season}</span>
              </div>
              <div className="rounded-lg bg-slate-50 p-3.5 border border-slate-100">
                <span className="text-[11px] text-slate-500 uppercase block">Fabric Weight</span>
                <span className="text-base font-bold font-mono text-teal-700">{parsedData.fabric.gsm} GSM</span>
              </div>
            </div>

            {/* Fabric Specifications Section */}
            <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-3">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                Extracted Fabric & Yarn Construction
              </h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                <div className="space-y-1">
                  <span className="text-slate-400 block text-[11px]">Commercial Fabric Name</span>
                  <p className="font-semibold text-slate-800">{parsedData.fabric.name}</p>
                </div>
                <div className="space-y-1">
                  <span className="text-slate-400 block text-[11px]">Yarn Count & Construction</span>
                  <p className="font-mono text-slate-800">{parsedData.fabric.yarnCount}</p>
                </div>
                <div className="space-y-1">
                  <span className="text-slate-400 block text-[11px]">Fiber Composition</span>
                  <p className="font-semibold text-slate-800">{parsedData.fabric.composition}</p>
                </div>
                <div className="space-y-1">
                  <span className="text-slate-400 block text-[11px]">Special Wash & Chemical Finish</span>
                  <p className="font-medium text-slate-800">{parsedData.fabric.finish}</p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Tab 2: BOM */}
        {activeTab === 'bom' && (
          <div className="p-6">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3 font-semibold">Trim / Material Item</th>
                  <th className="px-4 py-3 font-semibold">Garment Placement</th>
                  <th className="px-4 py-3 font-semibold">Technical Specification</th>
                  <th className="px-4 py-3 font-semibold text-right">Consumption</th>
                  <th className="px-4 py-3 font-semibold text-right">Cost (USD)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {parsedData.bom.map((item, idx) => (
                  <tr key={idx} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 font-semibold text-slate-900">{item.item}</td>
                    <td className="px-4 py-3 text-slate-600">{item.placement}</td>
                    <td className="px-4 py-3 font-mono text-slate-700">{item.spec}</td>
                    <td className="px-4 py-3 text-right font-mono text-slate-800">{item.consumption}</td>
                    <td className="px-4 py-3 text-right font-mono font-semibold text-teal-700">
                      ${item.costUSD.toFixed(2)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Tab 3: Seams */}
        {activeTab === 'seams' && (
          <div className="p-6">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3 font-semibold">Garment Assembly Operation</th>
                  <th className="px-4 py-3 font-semibold">ISO 4915 Seam Class</th>
                  <th className="px-4 py-3 font-semibold">Machine & Stitch Type</th>
                  <th className="px-4 py-3 font-semibold text-right">Stitches Per Inch (SPI)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {parsedData.seams.map((seam, idx) => (
                  <tr key={idx} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 font-semibold text-slate-900">{seam.operation}</td>
                    <td className="px-4 py-3 font-mono text-teal-700 font-bold">{seam.seamClass}</td>
                    <td className="px-4 py-3 text-slate-700">{seam.stitchType}</td>
                    <td className="px-4 py-3 text-right font-mono font-bold text-slate-800">
                      {seam.spi > 0 ? `${seam.spi} SPI` : 'N/A (Bonded)'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
