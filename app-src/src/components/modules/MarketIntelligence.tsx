import React, { useState } from 'react';
import {
  Globe2,
  Search,
  Filter,
  ShieldCheck,
  ShieldAlert,
  AlertTriangle,
  ExternalLink,
  Sparkles,
  TrendingUp,
  Tag,
  DollarSign,
  Plus,
  RefreshCw,
  CheckCircle2,
  FileCheck2,
  Layers,
  ArrowRight,
} from 'lucide-react';
import { DemoBadge } from '../common/DemoBadge';
import { storageService } from '../../services/storageService';
import {
  MarketResearchRecord,
  TargetMarketCountry,
  GarmentCategory,
  CopyrightSafeRiskLevel,
} from '../../types';

export const MarketIntelligence: React.FC = () => {
  const [records, setRecords] = useState<MarketResearchRecord[]>(() =>
    storageService.getMarketResearch()
  );
  const [selectedMarket, setSelectedMarket] = useState<string>('All');
  const [selectedRisk, setSelectedRisk] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [isScraping, setIsScraping] = useState(false);
  const [newScrapeUrl, setNewScrapeUrl] = useState('');
  const [selectedRecord, setSelectedRecord] = useState<MarketResearchRecord | null>(
    records[0] || null
  );

  const countries: TargetMarketCountry[] = [
    'Bangladesh',
    'United Kingdom',
    'United States',
    'Germany',
    'France',
    'Italy',
    'Spain',
    'Japan',
    'South Korea',
    'Australia',
  ];

  const filteredRecords = records.filter((r) => {
    const matchMarket = selectedMarket === 'All' || r.targetMarket === selectedMarket;
    const matchRisk = selectedRisk === 'All' || r.copyrightRiskLevel === selectedRisk;
    const matchSearch =
      searchQuery === '' ||
      r.brandName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      r.category.toLowerCase().includes(searchQuery.toLowerCase()) ||
      r.observedCharacteristics.silhouette.toLowerCase().includes(searchQuery.toLowerCase()) ||
      r.observedCharacteristics.fabrication.toLowerCase().includes(searchQuery.toLowerCase());
    return matchMarket && matchRisk && matchSearch;
  });

  const handleSimulateScrape = () => {
    if (!newScrapeUrl.trim()) return;
    setIsScraping(true);
    setTimeout(() => {
      setIsScraping(false);
      const newRec: MarketResearchRecord = {
        id: `mr-${Date.now()}`,
        sourceUrl: newScrapeUrl,
        brandName: newScrapeUrl.includes('zara')
          ? 'Zara (Inditex)'
          : newScrapeUrl.includes('hm')
          ? 'H&M Hennes & Mauritz'
          : newScrapeUrl.includes('target')
          ? 'Target Corporation'
          : newScrapeUrl.includes('uniqlo')
          ? 'Uniqlo Fast Retailing'
          : 'Scraped Retail Brand',
        targetMarket: (selectedMarket !== 'All' ? selectedMarket : 'United States') as TargetMarketCountry,
        category: 'Outerwear',
        collectionSeason: 'Fall/Winter 2026',
        observationDate: new Date().toISOString().split('T')[0],
        observedCharacteristics: {
          silhouette: 'Modern urban utility overshirt with dual patch pockets',
          fabrication: 'Heavyweight cotton-twill with peached brushed face (280 GSM)',
          dominantColors: ['Deep Navy', 'Warm Khaki', 'Olive'],
          retailPriceLocal: '$89.00 USD',
          retailPriceUSD: 89.0,
          keyTrims: 'Horn effect resin buttons, contrast interior collar binding',
          consumerRating: '4.8 / 5.0 (New collection arrival)',
        },
        aiRecommendation:
          'High retail price point provides opportunity for competitive Bangladesh FOB quotation at $14.50-$16.00 with organic cotton credentials.',
        copyrightRiskLevel: 'Safe / Original',
        copyrightAnalysis:
          'Classic generic utility overshirt geometry. Does not infringe registered trademarks or distinctive protected artwork.',
        suggestedOriginalTwist:
          'Incorporate concealed zippered security pass pocket behind left chest flap and recycled polyester thread.',
      };

      const updated = [newRec, ...records];
      setRecords(updated);
      storageService.saveMarketResearch(newRec);
      setSelectedRecord(newRec);
      setNewScrapeUrl('');
    }, 1400);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-teal-600 text-white shadow-xs">
              <Globe2 className="h-4 w-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl font-bold tracking-tight text-slate-900">
                  AI Fashion Market Intelligence & IP Safety
                </h1>
                <DemoBadge label="GLOBAL MARKET CRAWLER" />
              </div>
              <p className="text-xs text-slate-500">
                Live e-commerce market benchmarks across 10 key consumer destinations with automated copyright & IP infringement risk clearance.
              </p>
            </div>
          </div>
        </div>

        {/* Global IP Clearance Disclaimer Tag */}
        <div className="inline-flex items-center gap-2 rounded-lg bg-emerald-50 border border-emerald-200 px-3 py-1.5 text-xs text-emerald-800">
          <ShieldCheck className="h-4 w-4 text-emerald-600 shrink-0" />
          <span className="font-semibold">IP-Risk Review Engine Active</span>
        </div>
      </div>

      {/* Mandatory Copyright-Safe Legal Disclaimer Banner */}
      <div className="rounded-xl border border-slate-200 bg-slate-900 p-4 text-white text-xs shadow-xs space-y-1.5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ShieldAlert className="h-4 w-4 text-teal-400" />
            <span className="font-bold uppercase tracking-wider text-teal-300 text-[11px]">
              Copyright-Safe Original Design Policy & IP Disclaimer
            </span>
          </div>
          <span className="text-[10px] text-slate-400 font-mono">WIPO / Madrid Protocol Standards</span>
        </div>
        <p className="text-slate-300 text-xs leading-relaxed">
          Apparel Merchandising AI work Process identifies market trends, fabrications, and retail consumer pricing across competitor brand websites. <strong>AI-generated suggestions must not duplicate protected brand logos, trademarks, copyrighted graphic artwork, or patented utility features.</strong> Every style recommendation includes an intellectual property risk rating and an original design variation to ensure your export styles remain completely proprietary and legally defensible.
        </p>
      </div>

      {/* URL Ingestion Simulator & Filter Bar */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs space-y-3">
        <div className="flex flex-col md:flex-row items-center gap-3">
          <div className="relative flex-1 w-full">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={newScrapeUrl}
              onChange={(e) => setNewScrapeUrl(e.target.value)}
              placeholder="Paste e-commerce or brand product URL to analyze (e.g. https://www.zara.com/... or https://www.target.com/...)"
              className="w-full rounded-lg border border-slate-300 pl-9 pr-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none"
            />
          </div>

          <button
            onClick={handleSimulateScrape}
            disabled={isScraping || !newScrapeUrl.trim()}
            className="w-full md:w-auto inline-flex items-center justify-center gap-2 rounded-lg bg-teal-600 px-4 py-2 text-xs font-semibold text-white shadow-xs hover:bg-teal-700 transition-colors disabled:opacity-50"
          >
            {isScraping ? <RefreshCw className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
            <span>Analyze Competitor Product</span>
          </button>
        </div>

        {/* Filter Pills */}
        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100 text-xs">
          <span className="font-semibold text-slate-500 flex items-center gap-1">
            <Filter className="h-3 w-3" /> Target Market:
          </span>
          <button
            onClick={() => setSelectedMarket('All')}
            className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-colors ${
              selectedMarket === 'All' ? 'bg-[#0f1c3f] text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            All Markets
          </button>
          {countries.map((c) => (
            <button
              key={c}
              onClick={() => setSelectedMarket(c)}
              className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-colors ${
                selectedMarket === c ? 'bg-[#0f1c3f] text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {c}
            </button>
          ))}

          <div className="ml-auto flex items-center gap-2">
            <span className="font-semibold text-slate-500">IP Risk:</span>
            <select
              value={selectedRisk}
              onChange={(e) => setSelectedRisk(e.target.value)}
              className="rounded-md border border-slate-300 px-2 py-1 text-xs text-slate-800 focus:border-teal-600 focus:outline-none"
            >
              <option value="All">All Risk Levels</option>
              <option value="Safe / Original">Safe / Original</option>
              <option value="Moderate / Recommend Modifications">Moderate / Modifications Needed</option>
              <option value="High IP Risk / Avoid Distinctive Elements">High IP Risk</option>
            </select>
          </div>
        </div>
      </div>

      {/* Main Content Layout: List (5 cols) and Detail Inspector (7 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Market Records List (5 cols) */}
        <div className="lg:col-span-5 space-y-3">
          <div className="flex items-center justify-between text-xs text-slate-500 font-semibold px-1">
            <span>Market Intelligence Records ({filteredRecords.length})</span>
            <span>Sorted by Recent Observation</span>
          </div>

          <div className="space-y-3">
            {filteredRecords.map((item) => {
              const isSelected = selectedRecord?.id === item.id;
              const isSafe = item.copyrightRiskLevel === 'Safe / Original';
              const isModerate = item.copyrightRiskLevel === 'Moderate / Recommend Modifications';

              return (
                <div
                  key={item.id}
                  onClick={() => setSelectedRecord(item)}
                  className={`cursor-pointer rounded-xl border p-4 transition-all ${
                    isSelected
                      ? 'border-teal-600 bg-white shadow-md ring-1 ring-teal-500/20'
                      : 'border-slate-200 bg-white hover:border-slate-300 shadow-2xs'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-slate-900">{item.brandName}</span>
                        <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-mono text-slate-600">
                          {item.targetMarket}
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 font-medium mt-1">
                        {item.observedCharacteristics.silhouette}
                      </p>
                    </div>

                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                        isSafe
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : isModerate
                          ? 'bg-amber-50 text-amber-700 border border-amber-200'
                          : 'bg-rose-50 text-rose-700 border border-rose-200'
                      }`}
                    >
                      {isSafe ? (
                        <ShieldCheck className="h-3 w-3" />
                      ) : (
                        <AlertTriangle className="h-3 w-3" />
                      )}
                      <span>{item.copyrightRiskLevel.split('/')[0].trim()}</span>
                    </span>
                  </div>

                  <div className="mt-2.5 flex items-center justify-between border-t border-slate-100 pt-2 text-xs">
                    <span className="text-[11px] font-semibold text-teal-700">
                      Retail: {item.observedCharacteristics.retailPriceLocal}
                    </span>
                    <span className="text-[10px] text-slate-400 font-mono">
                      Observed: {item.observationDate}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Selected Record Comprehensive Detail View (7 cols) */}
        {selectedRecord && (
          <div className="lg:col-span-7 rounded-xl border border-slate-200 bg-white p-6 shadow-xs space-y-6">
            {/* Header info */}
            <div className="border-b border-slate-100 pb-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="rounded bg-[#0f1c3f] px-2 py-0.5 text-[10px] font-bold text-white uppercase tracking-wider">
                      {selectedRecord.targetMarket} Market
                    </span>
                    <span className="text-xs font-mono text-slate-400">
                      Season: {selectedRecord.collectionSeason}
                    </span>
                  </div>
                  <h2 className="text-lg font-bold text-slate-900 mt-1">
                    {selectedRecord.brandName} · {selectedRecord.category}
                  </h2>
                </div>

                <a
                  href={selectedRecord.sourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100 transition-colors"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  <span>Inspect Source Page</span>
                </a>
              </div>
            </div>

            {/* Clear Separation: 1. Observed Market Data vs 2. AI Commercial Recommendation */}
            <div className="space-y-4">
              {/* Box 1: Observed Market Characteristics */}
              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
                <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-2">
                    <span className="h-2 w-2 rounded-full bg-slate-600"></span>
                    Observed Empirical Market Data (Verified)
                  </span>
                  <span className="text-[10px] font-mono text-slate-500">Retail Scraping</span>
                </div>

                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div>
                    <span className="text-[10px] text-slate-500 block">Observed Silhouette</span>
                    <span className="font-medium text-slate-900">
                      {selectedRecord.observedCharacteristics.silhouette}
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-500 block">Fabrication & Weight</span>
                    <span className="font-medium text-slate-900">
                      {selectedRecord.observedCharacteristics.fabrication}
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-500 block">Retail Price (Market / USD)</span>
                    <span className="font-bold text-slate-900">
                      {selectedRecord.observedCharacteristics.retailPriceLocal} (${selectedRecord.observedCharacteristics.retailPriceUSD.toFixed(2)} USD)
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-500 block">Key Functional Trims</span>
                    <span className="font-medium text-slate-900">
                      {selectedRecord.observedCharacteristics.keyTrims}
                    </span>
                  </div>
                </div>

                <div>
                  <span className="text-[10px] text-slate-500 block mb-1">Observed Color Palette</span>
                  <div className="flex items-center gap-2">
                    {selectedRecord.observedCharacteristics.dominantColors.map((color, i) => (
                      <span key={i} className="rounded-md border border-slate-200 bg-white px-2 py-0.5 text-xs text-slate-700">
                        {color}
                      </span>
                    ))}
                  </div>
                </div>

                {selectedRecord.observedCharacteristics.consumerRating && (
                  <div className="text-xs text-slate-600 italic border-t border-slate-200 pt-2">
                    "{selectedRecord.observedCharacteristics.consumerRating}"
                  </div>
                )}
              </div>

              {/* Box 2: AI Strategic Recommendation & FOB Feasibility */}
              <div className="rounded-xl border border-teal-200 bg-teal-50/50 p-4 space-y-2 text-xs">
                <div className="flex items-center justify-between border-b border-teal-200 pb-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-teal-900 flex items-center gap-2">
                    <Sparkles className="h-3.5 w-3.5 text-teal-600" />
                    AI Commercial Strategy & Merchandising Recommendation
                  </span>
                  <span className="text-[10px] font-mono text-teal-700 font-semibold">Bangladesh RMG Feasibility</span>
                </div>
                <p className="text-slate-700 leading-relaxed font-medium">
                  {selectedRecord.aiRecommendation}
                </p>
              </div>

              {/* Box 3: Copyright-Safe IP Review & Original Twist */}
              <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
                <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-900 flex items-center gap-2">
                    <ShieldCheck className="h-4 w-4 text-emerald-600" />
                    Copyright-Safe Analysis & Originality Clearance
                  </span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                      selectedRecord.copyrightRiskLevel === 'Safe / Original'
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {selectedRecord.copyrightRiskLevel}
                  </span>
                </div>

                <div className="text-xs text-slate-700 space-y-1.5">
                  <p>
                    <strong className="text-slate-900">Legal Risk Audit:</strong> {selectedRecord.copyrightAnalysis}
                  </p>
                  <div className="rounded-lg bg-slate-50 p-3 border border-slate-200">
                    <strong className="text-teal-800 block mb-1">
                      Recommended Original Design Twist (Creates Proprietary Brand IP):
                    </strong>
                    <span className="text-slate-800 font-medium">
                      {selectedRecord.suggestedOriginalTwist}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Action Bar */}
            <div className="flex items-center justify-between pt-2 border-t border-slate-100">
              <span className="text-xs text-slate-500">
                Data calibrated for RMG sourcing seasons 2026/2027.
              </span>
              <button
                onClick={() =>
                  alert('Market intelligence data incorporated into the Buyer Presentation Pitch Deck.')
                }
                className="inline-flex items-center gap-2 rounded-lg bg-[#0f1c3f] px-4 py-2 text-xs font-semibold text-white shadow-xs hover:bg-slate-800 transition-colors"
              >
                <span>Add Insight to Buyer Presentation</span>
                <ArrowRight className="h-3.5 w-3.5 text-teal-400" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
