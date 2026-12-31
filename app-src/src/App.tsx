import { readWorkspaceModule, workspaceTitle } from './data/workspaceOperations';
import React, { useEffect, useState } from 'react';
import { NavigationModule } from './types';
import { Sidebar } from './components/layout/Sidebar';
import { Header } from './components/layout/Header';
import { CadEngineModal } from './components/common/CadEngineModal';
import { GeminiConnectionModal } from './components/common/GeminiConnectionModal';
import ApiKeyVaultModal from './components/common/ApiKeyVaultModal';

// Module Components
import { OverviewDashboard } from './components/modules/OverviewDashboard';
import { BuyerManagement } from './components/modules/BuyerManagement';
import { GarmentStyleManagement } from './components/modules/GarmentStyleManagement';
import { FabricLibrary } from './components/modules/FabricLibrary';
import { YarnLibrary } from './components/modules/YarnLibrary';
import { BuyerPresentationGenerator } from './components/modules/BuyerPresentationGenerator';
import { PresentationLibrary } from './components/modules/PresentationLibrary';
import { MeasurementChartUpload } from './components/modules/MeasurementChartUpload';
import { ErpControlCenter } from './components/modules/ErpControlCenter';
import { UniversalCadStudio } from './components/modules/UniversalCadStudio';
import { InquiryConsumptionManager } from './components/modules/InquiryConsumptionManager';
import { FobCostingCalculator } from './components/modules/FobCostingCalculator';
import { BuyerQuotationGenerator } from './components/modules/BuyerQuotationGenerator';
import { OrderManagement } from './components/modules/OrderManagement';
import { PatternGrading } from './components/modules/PatternGrading';
import { FabricConsumptionCalculator } from './components/modules/FabricConsumptionCalculator';
import { BulkFabricRequirement } from './components/modules/BulkFabricRequirement';
import { ProductionPlanManager } from './components/modules/ProductionPlanManager';
import { DocumentManagement } from './components/modules/DocumentManagement';
import { InspectionReportManager } from './components/modules/InspectionReportManager';
import { ShippingDocumentsManager } from './components/modules/ShippingDocumentsManager';

// Extended CAD & AI Studio Modules
import { AiFashionStudio } from './components/modules/AiFashionStudio';
import { MarketIntelligence } from './components/modules/MarketIntelligence';
import { GarmentImageUpload } from './components/modules/GarmentImageUpload';
import { AiTechPackReader } from './components/modules/AiTechPackReader';
import { CadPatternDevelopment } from './components/modules/CadPatternDevelopment';
import { CadMarkerIntegration } from './components/modules/CadMarkerIntegration';
import { AiFabricWidthRecommendation } from './components/modules/AiFabricWidthRecommendation';
import { SweaterConsumptionEngine } from './components/modules/SweaterConsumptionEngine';
import { SizeColourQuantityCalculator } from './components/modules/SizeColourQuantityCalculator';
import { ConsumptionReportView } from './components/modules/ConsumptionReportView';
import { ReportsAnalytics } from './components/modules/ReportsAnalytics';
import { CompanySettings } from './components/modules/CompanySettings';
import { KeyInputManager } from './components/modules/KeyInputManager';
import { MarketingStudio } from './components/modules/MarketingStudio';
import { UserAccessManager } from './components/modules/UserAccessManager';
import { AdminProductAlbumManager } from './components/modules/AdminProductAlbumManager';

import { setDraftOwner } from './services/workDrafts';
import { storageService } from './services/storageService';
import { vaultAuthService } from './services/vaultAuthService';
import { workspaceSyncService, WorkspaceSyncStatus } from './services/workspaceSyncService';
import { CompanyProfile, VaultUserAccount, GarmentStyle } from './types';
import { EmailAuthPortal } from './components/auth/EmailAuthPortal';
import { ArinaPublicWebsite } from './components/website/ArinaPublicWebsite';

export default function App() {
  const [currentUser, setCurrentUser] = useState<VaultUserAccount | null>(null);
  const [profileConflict, setProfileConflict] = useState(false);
  const [runtime, setRuntime] = useState<'checking' | 'worker' | 'local' | 'unavailable'>('checking');
  useEffect(() => {
    let active = true;
    async function checkSession() {
      try {
        const health = await fetch('/api/health', { cache: 'no-store' });
        const info = await health.json().catch(() => null);
        if (!active) return;
        if (health.ok && info?.runtime === 'cloudflare-workers') {
          setRuntime('worker');
          const session = await fetch('/api/auth/session', { cache: 'no-store', redirect: 'manual' });
          const data = await session.json().catch(() => null);
          if (active && session.ok && typeof data?.email === 'string' && ['Administrator','Merchandiser'].includes(data.role)) {
            const owner = localStorage.getItem('ags-workspace-owner');
            const nextOwner = data.role === 'Administrator' ? 'admin' : 'member:' + data.email.toLowerCase();
            const hasOldData = Object.keys(localStorage).some(k => k.startsWith('arina_'));
            if ((owner && owner !== nextOwner) || (!owner && data.role !== 'Administrator' && hasOldData)) { setProfileConflict(true); return; }
            localStorage.setItem('ags-workspace-owner', nextOwner);
            setCurrentUser({ id: 'access-' + data.email, email: data.email, fullName: data.email, role: data.role,
              passwordHash: '', createdAt: '', lastLoginAt: new Date().toISOString() });
          }
          return;
        }
      } catch { /* fail closed outside explicit local development */ }
      if (!active) return;
      if (['localhost', '127.0.0.1', '[::1]'].includes(window.location.hostname)) {
        setRuntime('local');
        setCurrentUser(vaultAuthService.getCurrentUser());
      } else setRuntime('unavailable');
    }
    void checkSession();
    return () => { active = false; };
  }, []);
  const readViewMode = (): 'website' | 'portal' => {
    if (typeof window === 'undefined') return 'website';
    const params = new URLSearchParams(window.location.search);
    return params.get('portal') === '1' || window.location.hash === '#portal' ? 'portal' : 'website';
  };
  const [viewMode, setViewMode] = useState<'website' | 'portal'>(readViewMode);
  const [activeModule, setActiveModuleState] = useState<NavigationModule>(() => readWorkspaceModule(new URLSearchParams(window.location.search).get('module')));
  const [quoteId,setQuoteId] = useState<string>();
  const [cadCatalogStyle,setCadCatalogStyle] = useState<GarmentStyle>();
  const portalUrl = (mod: NavigationModule) => '/?portal=1&module=' + encodeURIComponent(mod);
  const setActiveModule = (mod: NavigationModule) => {
    if (mod !== 'universal-cad') setCadCatalogStyle(undefined);
    setActiveModuleState(mod);
    if (readViewMode() === 'portal' && window.location.search !== '?portal=1&module=' + encodeURIComponent(mod)) window.history.pushState(null, '', portalUrl(mod));
  };
  useEffect(() => {
    let meta = document.querySelector<HTMLMetaElement>('meta[name="robots"]');
    if (viewMode === 'portal') {
      if (!meta) { meta = document.createElement('meta'); meta.name = 'robots'; document.head.appendChild(meta); }
      meta.content = 'noindex, nofollow';
    } else if (meta) meta.remove();
  }, [viewMode]);
  useEffect(() => {
    const onPopState = () => { setViewMode(readViewMode()); setActiveModuleState(readWorkspaceModule(new URLSearchParams(window.location.search).get('module'))); };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);
  const navigateView = (mode: 'website' | 'portal', module: NavigationModule = activeModule) => {
    const target = mode === 'portal' ? portalUrl(module) : '/';
    if (window.location.pathname + window.location.search + window.location.hash !== target) {
      window.history.pushState(null, '', target);
    }
    setViewMode(mode);
  };
  const [companyProfile, setCompanyProfile] = useState<CompanyProfile>(() =>
    storageService.getCompanyProfile()
  );
  useEffect(() => {
    if(viewMode==='portal') {
      document.title = workspaceTitle(activeModule) + ' | GarmentFlow AI';
      if(!new URLSearchParams(window.location.search).has('module')) window.history.replaceState(null,'',portalUrl(activeModule));
    } else document.title = 'Apparel Buying House Bangladesh & Ireland | Arina Global Sourcing';
  }, [viewMode, activeModule]);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState<boolean>(false);
  const [isCadModalOpen, setIsCadModalOpen] = useState<boolean>(false);
  const [isGeminiModalOpen, setIsGeminiModalOpen] = useState<boolean>(false);
  const [isApiVaultOpen, setIsApiVaultOpen] = useState<boolean>(false);
  const [keyReset, setKeyReset] = useState<number>(0);
  const [workspaceReady, setWorkspaceReady] = useState(false);
  const [syncStatus, setSyncStatus] = useState<WorkspaceSyncStatus>({
    state: 'synced',
    lastSyncedAt: null,
    recordCount: 0,
  });

  useEffect(() => {
    if (!currentUser || viewMode !== 'portal' || (runtime !== 'worker' && runtime !== 'local')) return;
    let active = true;
    setWorkspaceReady(false);
    const stopSync = workspaceSyncService.installAutoSync();
    const unsubscribe = workspaceSyncService.subscribe(setSyncStatus);
    void workspaceSyncService.hydrateFromServer().then(({ hydrated }) => {
      if (!active) return;
      if (hydrated) {
        setCompanyProfile(storageService.getCompanyProfile());
        setKeyReset((prev) => prev + 1);
      }
      setWorkspaceReady(true);
    });
    return () => { active = false; unsubscribe(); stopSync(); };
  }, [currentUser, runtime, viewMode]);

  const handleResetDemo = () => {
    if (runtime !== 'local') {
      window.alert('Demo reset is disabled in production to protect company records.');
      return;
    }
    if (window.confirm('Reset all demo data back to factory defaults for Bangladesh RMG platform?')) {
      setQuoteId(undefined);
    storageService.resetToDemo();
      void workspaceSyncService.resetServerStore();
      setCompanyProfile(storageService.getCompanyProfile());
      setKeyReset((prev) => prev + 1);
    }
  };

  setDraftOwner(currentUser?.email);
  const isAdmin = runtime === 'local' || currentUser?.role === 'Administrator';
  const adminModules = ['marketing-studio','user-access','website-presentations','product-albums','settings','key-input'];
  const renderModuleContent = () => {
    if (!isAdmin && adminModules.includes(activeModule)) return <p>Administrator permission required.</p>;
    switch (activeModule) {
      case 'erp':
        return <ErpControlCenter cloudBacked={runtime === 'worker'} onOpen={(mod, style, id) => {
          if (style) storageService.setActiveCadStyle(style);
          if (mod === 'quotation-generator') setQuoteId(id);
          setActiveModule(mod);
        }} />;

      // 1. Buyer management
      case 'buyers':
        return <BuyerManagement />;

      // 2. Style Library (Style Picture, Style detail, Measurement & FOB Price)
      case 'styles':
        return <GarmentStyleManagement cloudBacked={runtime === 'worker'} onNavigate={(mod,style) => { if (mod==='universal-cad' && style) setCadCatalogStyle(style); setActiveModule(mod); }} />;

      // 3. Fabrics Library (Composition, Fabrics width, Price & Supplier)
      case 'fabrics-library':
        return <FabricLibrary />;

      // 4. Yarn Library (Composition, Yarn Count, Price & Supplier)
      case 'yarn-library':
        return <YarnLibrary />;

      // 5. Buyer Proposal & Presentation Generator
      case 'buyer-presentation':
        return (
          <BuyerPresentationGenerator
            key={currentUser?.email || 'no-user'}
            draftOwner={currentUser?.email}
            onNavigateToCosting={() => setActiveModule('fob-costing')}
            onNavigateToLibrary={() => setActiveModule('presentation-library')}
            onOpenApiVault={isAdmin ? () => setIsApiVaultOpen(true) : undefined}
          />
        );

      // Presentation Library (Upload & Download PDF / PPT)
      case 'presentation-library':
        return (
          <PresentationLibrary
            onNavigateToGenerator={() => setActiveModule('buyer-presentation')}
          />
        );

      // 6. Inquiry Section:
      // • Measurement & CAD Marker
      case 'measurements':
        return <MeasurementChartUpload onNavigate={(mod) => setActiveModule(mod)} />;

      // • Universal AI CAD, Pattern, Grading & Marker Studio
      case 'universal-cad': {
        const savedNumber = storageService.getActiveCadStyle()?.trim().toUpperCase();
        const style = cadCatalogStyle || storageService.getStyles().find(s => savedNumber && s.styleNumber.trim().toUpperCase() === savedNumber);
        return <UniversalCadStudio key={style?.id || 'standalone'} catalogStyle={style} cloudBacked={runtime === 'worker'} onNavigate={(mod) => setActiveModule(mod)} />;
      }

      // • Consumption (Knit/Woven/Sweater dept)
      case 'inquiry-consumption':
        return (
          <InquiryConsumptionManager
            cloudBacked={runtime === 'worker'}
            onNavigateToCosting={() => setActiveModule('fob-costing')}
            onNavigateToCad={() => setActiveModule('universal-cad')}
          />
        );

      // • Costing (Knit/Woven/Sweater)
      case 'fob-costing':
        return <FobCostingCalculator cloudBacked={runtime === 'worker'} onNavigate={(mod,id) => {setQuoteId(id); setActiveModule(mod);}} />;

      // • FOB Price offering
      case 'quotation-generator':
        return <BuyerQuotationGenerator key={quoteId} quoteId={quoteId} cloudBacked={runtime === 'worker'} onEditCosting={(style) => { storageService.setActiveCadStyle(style); setActiveModule('fob-costing'); }} />;

      // 7. Order Detail Section:
      // • Order entry (Size wise & Color qty)
      case 'orders':
        return <OrderManagement onNavigate={(mod) => setActiveModule(mod)} />;

      // • Pattern Grading
      case 'pattern-grading':
        return <PatternGrading />;

      // • Production Consumption
      case 'fabric-consumption':
        return <FabricConsumptionCalculator onNavigate={(mod) => setActiveModule(mod)} />;

      // • Bulk fabric requirement
      case 'bulk-fabric-requirement':
        return <BulkFabricRequirement cloudBacked={runtime === 'worker'} />;

      // • Production Plan & T&A
      case 'production-plan':
        return <ProductionPlanManager onNavigateToOrder={() => setActiveModule('orders')} />;

      // • Documents Repository
      case 'documents':
        return <DocumentManagement />;

      // • Inspection Report
      case 'inspection-report':
        return <InspectionReportManager />;

      // 8. Shipping Documents
      case 'shipping-documents':
        return <ShippingDocumentsManager />;

      // Auxiliary Modules
      case 'overview':
        return <OverviewDashboard onNavigate={(mod) => setActiveModule(mod)} />;
      case 'ai-studio':
        return <AiFashionStudio />;
      case 'market-intelligence':
        return <MarketIntelligence />;
      case 'image-upload':
        return <GarmentImageUpload />;
      case 'tech-pack-reader':
        return <AiTechPackReader />;
      case 'cad-pattern':
        return <CadPatternDevelopment />;
      case 'cad-marker':
        return <CadMarkerIntegration onOpenCadModal={() => setIsCadModalOpen(true)} />;
      case 'ai-fabric-width':
        return <AiFabricWidthRecommendation />;
      case 'sweater-engine':
        return <SweaterConsumptionEngine />;
      case 'quantity-calculator':
        return <SizeColourQuantityCalculator />;
      case 'consumption-report':
        return <ConsumptionReportView />;
      case 'reports':
        return <ReportsAnalytics />;
      case 'marketing-studio': return <MarketingStudio />;
      case 'user-access': return <UserAccessManager />;
      case 'website-presentations':
        return <AdminProductAlbumManager key="website-presentations" homepageOnly adminEmail={currentUser?.email || ''} />;
      case 'product-albums':
        return <AdminProductAlbumManager key="product-albums" adminEmail={currentUser?.email || ''} />;
      case 'settings':
        return <CompanySettings />;
      case 'key-input':
        return <KeyInputManager />;
      default:
        return <BuyerManagement />;
    }
  };

  const handleQuickDemoPortal = () => {
    if (runtime !== 'local') {
      navigateView('portal');
      return;
    }
    if (!currentUser) {
      const demoUser: VaultUserAccount = {
        id: 'usr-demo-lead',
        email: 'shahanul.islam@gmail.com',
        fullName: 'Md. Shahanul Islam',
        role: 'Lead Apparel Merchandiser',
        passwordHash: '',
        createdAt: new Date().toISOString().split('T')[0],
        lastLoginAt: new Date().toISOString(),
      };
      vaultAuthService.setCurrentUser(demoUser, true);
      setCurrentUser(demoUser);
    }
    setActiveModule('overview');
    navigateView('portal','overview');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleBackToWebsite = () => {
    setCompanyProfile(storageService.getCompanyProfile());
    setIsMobileMenuOpen(false);
    navigateView('website');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  if (viewMode === 'website') {
    return (
      <ArinaPublicWebsite
        company={companyProfile}
        currentUser={currentUser}
        onEnterPortal={() => {
          navigateView('portal');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onManageWebsitePresentations={() => {
          setActiveModule('website-presentations');
          navigateView('portal','website-presentations');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onEnterAdminAlbums={isAdmin ? () => {
          setActiveModule('product-albums');
          navigateView('portal','product-albums');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        } : undefined}
        onQuickDemoPortal={handleQuickDemoPortal}
      />
    );
  }

  // Production identity comes from Cloudflare Access, never from the browser vault.
  if (runtime === 'checking' || runtime === 'unavailable' || (runtime === 'worker' && !currentUser)) {
    return (
      <div className="min-h-screen bg-slate-900 text-white flex items-center justify-center p-6">
        <div className="max-w-md space-y-4 text-center">
          <h1 className="text-2xl font-bold">Arina Global Sourcing Co.</h1>
          <p>{profileConflict ? 'This browser profile contains another account’s workspace. Open a separate browser profile before signing in.' : runtime === 'checking' ? 'Checking secure session…' : runtime === 'unavailable' ? 'Secure portal is unavailable. Contact your administrator.' : 'Approved user sign-in is required.'}</p>
          {runtime === 'worker' && !profileConflict && <a className="block rounded-lg bg-teal-600 p-3 font-semibold" href="/api/auth/login">Sign in securely</a>}
          <button className="underline" onClick={handleBackToWebsite}>Back to website</button>
        </div>
      </div>
    );
  }
  if (!currentUser) {
    return (
      <EmailAuthPortal
        onAuthenticated={(user) => {
          setCurrentUser(user);
          setActiveModule('overview');
        }}
        onBackToWebsite={handleBackToWebsite}
      />
    );
  }

  return (
    <div key={keyReset} className="flex min-h-screen w-full max-w-full overflow-x-hidden bg-slate-50 text-slate-900 font-sans antialiased">
      {/* Collapsible Sidebar */}
      <Sidebar
        isAdmin={isAdmin}
        activeModule={activeModule}
        onSelectModule={setActiveModule}
        isOpenMobile={isMobileMenuOpen}
        onCloseMobile={() => setIsMobileMenuOpen(false)}
        onBackToWebsite={handleBackToWebsite}
        onOpenApiVault={isAdmin ? () => setIsApiVaultOpen(true) : undefined}
      />

      {/* Main View Area */}
      <div className="flex flex-1 flex-col min-w-0 max-w-full overflow-x-hidden">
        <Header
          activeModule={activeModule}
          onSelectModule={setActiveModule}
          onOpenMobileMenu={() => setIsMobileMenuOpen(true)}
          onOpenCadModal={() => setIsCadModalOpen(true)}
          onOpenGeminiModal={() => setIsGeminiModalOpen(true)}
          onOpenApiVault={isAdmin ? () => setIsApiVaultOpen(true) : undefined}
          onResetDemo={handleResetDemo}
          currentUser={currentUser}
          syncStatus={syncStatus}
          onWorkspaceRestored={() => {
            setCompanyProfile(storageService.getCompanyProfile());
            setKeyReset((prev) => prev + 1);
          }}
          onBackToWebsite={handleBackToWebsite}
          onSignOut={() => {
            vaultAuthService.signOut();
            setCurrentUser(null);
            if (runtime === 'worker') window.location.assign('/cdn-cgi/access/logout');
          }}
        />

        <main className="flex-1 p-3 sm:p-5 lg:p-6 max-w-[1600px] w-full mx-auto min-w-0">
          {workspaceReady ? renderModuleContent() : <p role="status" className="p-6 text-sm text-slate-600">Loading saved workspace records…</p>}
        </main>
      </div>

      {/* CAD Gateway Engine Settings Modal */}
      <CadEngineModal
        isOpen={isAdmin && isCadModalOpen}
        onClose={() => setIsCadModalOpen(false)}
      />

      {/* Gemini AI Connection & Quota Management Modal */}
      <GeminiConnectionModal
        isOpen={isAdmin && isGeminiModalOpen}
        onClose={() => setIsGeminiModalOpen(false)}
      />

      {/* API key configuration modal */}
      <ApiKeyVaultModal
        isOpen={isAdmin && isApiVaultOpen}
        onClose={() => setIsApiVaultOpen(false)}
      />
    </div>
  );
}
