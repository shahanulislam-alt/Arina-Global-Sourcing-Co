import React, { useState } from 'react';
import { Layers, Database, ArrowRight, ArrowLeft } from 'lucide-react';
import { FabricLibrary } from './FabricLibrary';
import { YarnLibrary } from './YarnLibrary';
import { NavigationModule } from '../../types';

interface YarnFabricLibraryProps {
  initialSubTab?: 'fabrics' | 'yarns';
  onNavigate?: (module: NavigationModule) => void;
}

export const YarnFabricLibrary: React.FC<YarnFabricLibraryProps> = ({
  initialSubTab = 'fabrics',
  onNavigate,
}) => {
  const [activeSubTab, setActiveSubTab] = useState<'fabrics' | 'yarns'>(initialSubTab);

  return (
    <div className="space-y-4">
      {/* Top Workflow Process Header */}
      <div className="bg-gradient-to-r from-[#0b1329] to-[#0f284e] text-white p-4 sm:p-5 rounded-2xl shadow-md border border-white/10 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="bg-teal-500/25 text-teal-300 text-[10px] font-mono font-bold px-2 py-0.5 rounded-full border border-teal-500/30 uppercase tracking-wider">
              Step 05 of 16 • Materials Sourcing
            </span>
          </div>
          <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-white flex items-center gap-2.5">
            <Layers className="h-6 w-6 text-teal-400" />
            <span>Yarn & Fabric Library</span>
          </h2>
          <p className="text-xs text-slate-300 mt-1 max-w-2xl">
            Central repository of raw materials, mill price points, cuttable widths, yarn counts, and audited textile suppliers across Bangladesh and international supply chains.
          </p>
        </div>

        {/* Sub-tab Switcher Pills */}
        <div className="flex items-center bg-white/10 p-1 rounded-xl border border-white/15 shrink-0 self-start md:self-auto">
          <button
            type="button"
            onClick={() => setActiveSubTab('fabrics')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
              activeSubTab === 'fabrics'
                ? 'bg-white text-[#0b1329] shadow-sm'
                : 'text-slate-200 hover:text-white hover:bg-white/5'
            }`}
          >
            <Layers className="h-3.5 w-3.5 text-teal-600" />
            <span>Fabrics Library</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveSubTab('yarns')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
              activeSubTab === 'yarns'
                ? 'bg-white text-[#0b1329] shadow-sm'
                : 'text-slate-200 hover:text-white hover:bg-white/5'
            }`}
          >
            <Database className="h-3.5 w-3.5 text-teal-600" />
            <span>Yarn Library</span>
          </button>
        </div>
      </div>

      {/* Render Active Library Component */}
      {activeSubTab === 'fabrics' ? <FabricLibrary /> : <YarnLibrary />}

      {/* Process Navigation Footer */}
      {onNavigate && (
        <div className="flex items-center justify-between border-t border-slate-200 pt-4 bg-slate-50/80 p-3 rounded-xl border">
          <button
            onClick={() => onNavigate('presentation-library')}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 hover:text-slate-900 bg-white px-3 py-1.5 rounded-lg border border-slate-200 shadow-2xs hover:bg-slate-50 transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Previous: Step 4. Presentation Library</span>
          </button>

          <button
            onClick={() => onNavigate('measurements')}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-white bg-[#0f284e] hover:bg-slate-800 px-4 py-1.5 rounded-lg shadow-sm transition-colors"
          >
            <span>Next: Step 6. Measurement & CAD Maker</span>
            <ArrowRight className="h-3.5 w-3.5 text-teal-400" />
          </button>
        </div>
      )}
    </div>
  );
};
