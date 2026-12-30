import React, { useState } from 'react';
import { Menu, Server, Sparkles, RefreshCcw, Bell, LogOut, User, ChevronDown, Globe, Cloud, Download, Upload, Images } from 'lucide-react';
import { NavigationModule, VaultUserAccount } from '../../types';
import { cadEngineService } from '../../services/cadEngineService';
import { workspaceSyncService, WorkspaceSyncStatus } from '../../services/workspaceSyncService';

interface HeaderProps {
  activeModule: NavigationModule;
  onSelectModule: (module: NavigationModule) => void;
  onOpenMobileMenu: () => void;
  onOpenCadModal: () => void;
  onOpenGeminiModal: () => void;
  onOpenApiVault?: () => void;
  onResetDemo: () => void;
  currentUser?: VaultUserAccount | null;
  syncStatus?: WorkspaceSyncStatus;
  onWorkspaceRestored?: () => void;
  onSignOut?: () => void;
  onBackToWebsite?: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  activeModule,
  onSelectModule,
  onOpenMobileMenu,
  onOpenCadModal,
  onOpenGeminiModal,
  onOpenApiVault,
  onResetDemo,
  currentUser,
  syncStatus,
  onWorkspaceRestored,
  onSignOut,
  onBackToWebsite,
}) => {
  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);
  const [backupNotice, setBackupNotice] = useState<string | null>(null);
  const cadConfig = cadEngineService.getConfig();

  const getModuleTitle = () => {
    switch (activeModule) {
      case 'overview': return 'Executive RMG Overview';
      case 'buyers': return 'Buyer management';
      case 'styles': return 'Style Library (Style Picture, Style detail, Measurement & FOB Price)';
      case 'fabrics-library': return 'Fabrics Library (Composition, Fabrics width, Price & Supplier)';
      case 'yarn-library': return 'Yarn Library (Composition, Yarn Count, Price & Supplier)';
      case 'buyer-presentation': return 'Buyer Proposal & Presentation Generator';
      case 'presentation-library': return 'Presentation & Deck Library (PDF & PPT)';
      case 'inquiry-consumption': return 'Consumption (Knit/Woven/Sweater dept)';
      case 'orders': return 'Order entry (Size wise & Color qty)';
      case 'production-plan': return 'Production Plan & T&A';
      case 'bulk-fabric-requirement': return 'Bulk fabric requirement';
      case 'inspection-report': return 'Inspection Report';
      case 'erp': return 'ERP Control Center';
      case 'shipping-documents': return 'Shipping Documents';
      case 'ai-studio': return 'AI Fashion Design Studio';
      case 'market-intelligence': return 'AI Fashion Market Intelligence & IP';
      case 'image-upload': return 'Multi-Angle Garment Photos';
      case 'measurements': return 'Measurement & CAD Marker';
      case 'universal-cad': return 'Universal AI Apparel CAD, Grading & Marker Studio';
      case 'tech-pack-reader': return 'AI Tech Pack Parser';
      case 'cad-pattern': return 'CAD Pattern Development';
      case 'pattern-grading': return 'Pattern Grading';
      case 'cad-marker': return 'CAD Marker Integration & Nesting';
      case 'ai-fabric-width': return 'AI Fabric Width Recommendation';
      case 'fabric-consumption': return 'Production Consumption';
      case 'sweater-engine': return 'Sweater & Yarn Weight Engine';
      case 'quantity-calculator': return 'Size-wise & Colour-wise Matrix';
      case 'consumption-report': return 'Fabric Consumption Audit Report';
      case 'fob-costing': return 'Costing (Knit/Woven/Sweater)';
      case 'quotation-generator': return 'FOB Price offering';
      case 'documents': return 'Documents Repository';
      case 'reports': return 'Merchandising Analytics & KPIs';
      case 'marketing-studio': return 'AI Marketing Studio';
      case 'user-access': return 'User Access Manager';
      case 'website-presentations': return 'Website Presentation Manager';
      case 'product-albums': return 'Admin Product Album Manager (01–20)';
      case 'settings': return 'Company & Factory Settings';
      case 'key-input': return 'Key Input & API Credentials Vault';
      default: return 'Apparel Merchandising AI work Process';
    }
  };


  return (
    <header className="sticky top-0 z-30 flex h-16 w-full max-w-full items-center justify-between gap-2 sm:gap-3 border-b border-slate-200 bg-white/95 px-3 sm:px-5 backdrop-blur-md">
      {/* Zone 1: Mobile toggle & Breadcrumb */}
      <div className="flex items-center gap-2 sm:gap-3 min-w-0 flex-1">
        <button
          onClick={onOpenMobileMenu}
          className="rounded-lg p-1.5 text-slate-600 hover:bg-slate-100 lg:hidden shrink-0"
          aria-label="Open Navigation Menu"
        >
          <Menu className="h-5 w-5" />
        </button>

        <div className="flex items-center gap-2 min-w-0">
          <img
            src="/assets/aistudio/Arina_Global_Sourcing_Emblem_8679e497.png"
            alt="Arina Global Sourcing Co. Logo"
            className="h-9 w-auto max-w-[64px] object-contain rounded-lg border border-slate-200/80 bg-white px-1 py-0.5 shadow-2xs shrink-0"
          />
          <span className="hidden sm:inline font-bold text-slate-900 text-xs sm:text-sm shrink-0">
            Arina Global
          </span>
          <span className="hidden sm:inline text-slate-300 shrink-0">/</span>
          <h1
            className="text-xs sm:text-sm font-semibold text-slate-800 tracking-tight truncate max-w-[130px] sm:max-w-[180px] md:max-w-[220px] xl:max-w-[260px]"
            title={getModuleTitle()}
          >
            {getModuleTitle()}
          </h1>
        </div>
      </div>

      {/* Public-facing top-level navigation: Home and the single AI app. */}
      <nav className="hidden 2xl:flex items-center gap-2 text-xs font-semibold shrink-0">
        <button
          onClick={() => onSelectModule('overview')}
          className={`whitespace-nowrap px-3 py-2 rounded-lg transition-colors ${activeModule === 'overview' ? 'bg-slate-100 text-[#0f284e] font-bold' : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'}`}
        >
          Home
        </button>
        <button
          onClick={() => onSelectModule('buyers')}
          className={`whitespace-nowrap px-3 py-2 rounded-lg flex items-center gap-2 transition-colors ${activeModule !== 'overview' ? 'bg-[#0f284e] text-white font-bold shadow-xs' : 'bg-teal-50 text-[#0f284e] hover:bg-teal-100'}`}
          title="Open the Merchandising AI App workspace"
        >
          <Sparkles className="h-3.5 w-3.5 text-teal-400" />
          <span>Merchandising AI App</span>
        </button>
      </nav>

      {/* Zone 3: Compact Status, Controls & Merchandiser Profile */}
      <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
        {currentUser?.role !== 'Merchandiser' && <>
        {/* Admin Product Album Shortcut Button */}
        <button
          type="button"
          onClick={() => onSelectModule('product-albums')}
          className={`flex items-center gap-1.5 text-xs px-2 sm:px-2.5 py-1.5 rounded-lg border transition-colors shadow-2xs ${
            activeModule === 'product-albums'
              ? 'bg-emerald-700 text-white font-bold border-emerald-600'
              : 'bg-emerald-50 hover:bg-emerald-100 border-emerald-300 text-emerald-900'
          }`}
          title="Open Admin Product Album Manager (Upload / Delete 01-20 Pictures)"
        >
          <Images className="h-3.5 w-3.5 shrink-0" />
          <span className="hidden sm:inline font-semibold text-[11px]">Product Albums</span>
        </button>

        {/* Key Input & API Keys Tab Shortcut Button */}
        <button
          type="button"
          onClick={() => onSelectModule('key-input')}
          className={`flex items-center gap-1 text-xs px-2 sm:px-2.5 py-1.5 rounded-lg border transition-colors shadow-2xs ${
            activeModule === 'key-input'
              ? 'bg-amber-500 text-slate-950 font-bold border-amber-400'
              : 'bg-slate-900 hover:bg-slate-800 border-slate-700 text-slate-200'
          }`}
          title="Open Key Input & Credentials Vault Tab"
        >
          <span>🔑</span>
          <span className="hidden md:inline font-semibold text-[11px]">Key Input</span>
        </button>

        {/* Gemini Engine Indicator Button */}
        <button
          type="button"
          onClick={onOpenGeminiModal}
          className="inline-flex items-center gap-1.5 rounded-lg border border-purple-200 bg-purple-50/80 px-2 sm:px-2.5 py-1 text-xs font-medium text-purple-900 hover:bg-purple-100 transition-colors"
          title="Gemini AI connection, quota status & test"
        >
          <Sparkles className="h-3.5 w-3.5 text-purple-600 shrink-0" />
          <span className="hidden xl:inline font-mono text-[11px] font-medium">Gemini</span>
          <span className="h-2 w-2 rounded-full bg-emerald-500 shrink-0" title="Connected"></span>
        </button>

        {/* CAD Engine Indicator Button */}
        <button
          type="button"
          onClick={onOpenCadModal}
          className={`inline-flex items-center gap-1.5 rounded-lg border px-2 sm:px-2.5 py-1 text-xs font-medium transition-colors ${
            cadConfig.connected
              ? 'border-teal-200 bg-teal-50/80 text-teal-800 hover:bg-teal-100/80'
              : 'border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100'
          }`}
          title="Configure Gerber / Lectra CAD Engine connection"
        >
          <Server className="h-3.5 w-3.5 text-teal-700 shrink-0" />
          <span className="hidden xl:inline font-mono text-[11px] font-medium">CAD</span>
          <span
            className={`h-2 w-2 rounded-full shrink-0 ${
              cadConfig.connected ? 'bg-emerald-500' : 'bg-amber-400'
            }`}
          ></span>
        </button>

        {/* Reset Demo Data button */}
        <button
          type="button"
          onClick={onResetDemo}
          className="hidden 2xl:inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs text-slate-600 hover:bg-slate-50 hover:text-slate-900 transition-colors"
          title="Reset modified data back to initial Bangladesh RMG demo dataset"
        >
          <RefreshCcw className="h-3 w-3 text-slate-500" />
          <span className="text-[11px]">Reset</span>
        </button>

        </>}
        {/* Public Website Switch Button */}
        {onBackToWebsite && (
          <button
            type="button"
            onClick={onBackToWebsite}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-teal-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-teal-800 hover:bg-teal-50 transition-colors whitespace-nowrap"
            aria-label="Company Website"
            title="Return to Arina Global Sourcing Co. public website"
          >
            <Globe className="h-3.5 w-3.5 text-teal-700" />
            <span className="hidden md:inline">Company Website</span>
          </button>
        )}

        {/* Primary Action Button */}
        <button
          type="button"
          onClick={() => onSelectModule('ai-studio')}
          className="hidden sm:inline-flex items-center gap-1.5 rounded-lg bg-teal-600 px-2.5 py-1.5 text-xs font-semibold text-white shadow-xs hover:bg-teal-700 transition-colors whitespace-nowrap"
        >
          <Sparkles className="h-3.5 w-3.5" />
          <span className="hidden md:inline">AI Studio</span>
        </button>

        {/* Merchandiser User Profile & Sign Out Dropdown */}
        <div className="relative pl-1 border-l border-slate-200">
          <button
            type="button"
            onClick={() => setIsProfileMenuOpen(!isProfileMenuOpen)}
            className="flex items-center gap-1.5 p-1 rounded-xl hover:bg-slate-100 transition-colors"
            title={currentUser ? `${currentUser.fullName} (${currentUser.email})` : 'Arina Global Merchandiser'}
          >
            <div className="h-7 w-7 sm:h-8 sm:w-8 rounded-full bg-[#0f1c3f] text-teal-300 flex items-center justify-center text-xs font-bold font-mono tracking-wider ring-1 ring-teal-500/30 shadow-xs shrink-0">
              {currentUser?.fullName
                ? currentUser.fullName
                    .split(' ')
                    .map((n) => n[0])
                    .join('')
                    .substring(0, 2)
                    .toUpperCase()
                : 'AG'}
            </div>
            {currentUser && (
              <div className="hidden 2xl:flex flex-col text-left leading-tight">
                <span className="text-xs font-bold text-slate-800 truncate max-w-[100px]">
                  {currentUser.fullName}
                </span>
                <span className="text-[10px] text-teal-700 font-medium truncate max-w-[100px]">
                  {currentUser.role}
                </span>
              </div>
            )}
            <ChevronDown className="h-3.5 w-3.5 text-slate-400 shrink-0" />
          </button>

          {/* Profile Dropdown Menu */}
          {isProfileMenuOpen && (
            <div className="absolute right-0 mt-2 w-64 rounded-2xl bg-white shadow-xl border border-slate-200 p-3 z-50 animate-in fade-in slide-in-from-top-1 text-slate-900">
              <div className="px-2 py-1.5 border-b border-slate-100 mb-2">
                <p className="text-xs font-bold text-slate-900">
                  {currentUser?.fullName || 'Arina Merchandiser'}
                </p>
                <p className="text-[11px] text-slate-500 font-mono truncate">
                  {currentUser?.email || 'shahanul.islam@gmail.com'}
                </p>
                <span className="inline-block mt-1 px-2 py-0.5 rounded bg-teal-50 text-teal-800 text-[10px] font-semibold">
                  {currentUser?.role || 'Lead Apparel Merchandiser'}
                </span>
              </div>

              <div className="text-[10px] text-slate-400 px-2 py-1 mb-1 font-mono">
                Ashulia &amp; Gazipur Units • DEPZ Dhaka
              </div>

              {/* Server Sync & Backup Controls */}
              <div className="mb-2 rounded-xl border border-slate-200 bg-slate-50 p-2.5 space-y-2">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="flex items-center gap-1.5 font-semibold text-slate-700">
                    <Cloud className="h-3.5 w-3.5 text-teal-600" />
                    <span>Workspace Sync</span>
                  </span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                      syncStatus?.state === 'offline'
                        ? 'bg-amber-100 text-amber-800'
                        : syncStatus?.state === 'syncing'
                          ? 'bg-sky-100 text-sky-800'
                          : 'bg-emerald-100 text-emerald-800'
                    }`}
                  >
                    {syncStatus?.state === 'offline'
                      ? 'Local Cache'
                      : syncStatus?.state === 'syncing'
                        ? 'Syncing...'
                        : 'Server Synced'}
                  </span>
                </div>

                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      workspaceSyncService.exportBackupJson();
                      setBackupNotice('Workspace JSON backup exported.');
                      setTimeout(() => setBackupNotice(null), 2500);
                    }}
                    className="flex-1 inline-flex items-center justify-center gap-1 rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-100"
                  >
                    <Download className="h-3 w-3 text-teal-700" />
                    <span>Export</span>
                  </button>
                  <label className="flex-1 cursor-pointer inline-flex items-center justify-center gap-1 rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-100">
                    <Upload className="h-3 w-3 text-indigo-700" />
                    <span>Restore</span>
                    <input
                      type="file"
                      accept=".json,application/json"
                      className="hidden"
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        e.target.value = '';
                        if (!file) return;
                        try {
                          const count = await workspaceSyncService.importBackupJson(file);
                          setBackupNotice(`Restored ${count} workspace datasets.`);
                          onWorkspaceRestored?.();
                          setTimeout(() => setBackupNotice(null), 3000);
                        } catch (err: any) {
                          setBackupNotice(err?.message || 'Backup import failed.');
                        }
                      }}
                    />
                  </label>
                </div>

                {backupNotice && (
                  <p className="text-[10px] font-semibold text-teal-800">{backupNotice}</p>
                )}
              </div>

              {onSignOut && (
                <button
                  type="button"
                  onClick={() => {
                    setIsProfileMenuOpen(false);
                    onSignOut();
                  }}
                  className="w-full flex items-center gap-2 px-3 py-2 text-xs font-bold text-rose-600 hover:bg-rose-50 rounded-xl transition-colors text-left"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  <span>Sign Out / Switch Account</span>
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
