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
import { AdminProductAlbumManager } from './components/modules/AdminProductAlbumManager';

import { storageService } from './services/storageService';
import { vaultAuthService } from './services/vaultAuthService';
import { workspaceSyncService, WorkspaceSyncStatus } from './services/workspaceSyncService';
import { CompanyProfile, VaultUserAccount } from './types';
import { EmailAuthPortal } from './components/auth/EmailAuthPortal';
import { ArinaPublicWebsite } from './components/website/ArinaPublicWebsite';

export default function App() {
  const [currentUser, setCurrentUser] = useState<VaultUserAccount | null>(() => {
    return vaultAuthService.getCurrentUser();
  });
  const [viewMode, setViewMode] = useState<'website' | 'portal'>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('portal') === '1' || window.location.hash === '#portal') {
        return 'portal';
      }
    }
    return 'website';
  });
  const [companyProfile, setCompanyProfile] = useState<CompanyProfile>(() =>
    storageService.getCompanyProfile()
  );
  const [activeModule, setActiveModule] = useState<NavigationModule>('overview');
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState<boolean>(false);
  const [isCadModalOpen, setIsCadModalOpen] = useState<boolean>(false);
  const [isGeminiModalOpen, setIsGeminiModalOpen] = useState<boolean>(false);
  const [isApiVaultOpen, setIsApiVaultOpen] = useState<boolean>(false);
  const [keyReset, setKeyReset] = useState<number>(0);
  const [syncStatus, setSyncStatus] = useState<WorkspaceSyncStatus>({
    state: 'synced',
    lastSyncedAt: null,
    recordCount: 0,
  });

  useEffect(() => {
    workspaceSyncService.installAutoSync();
    const unsubscribe = workspaceSyncService.subscribe(setSyncStatus);
    void workspaceSyncService.hydrateFromServer().then(({ hydrated }) => {
      if (hydrated) {
        setCompanyProfile(storageService.getCompanyProfile());
        setKeyReset((prev) => prev + 1);
      }
    });
    return unsubscribe;
  }, []);

  const handleResetDemo = () => {
    if (window.confirm('Reset all demo data back to factory defaults for Bangladesh RMG platform?')) {
      storageService.resetToDemo();
      void workspaceSyncService.resetServerStore();
      setCompanyProfile(storageService.getCompanyProfile());
      setKeyReset((prev) => prev + 1);
    }
  };

  const renderModuleContent = () => {
    switch (activeModule) {
      // 1. Buyer management
      case 'buyers':
        return <BuyerManagement />;

      // 2. Style Library (Style Picture, Style detail, Measurement & FOB Price)
      case 'styles':
        return <GarmentStyleManagement onNavigate={(mod) => setActiveModule(mod)} />;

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
            onNavigateToCosting={() => setActiveModule('fob-costing')}
            onNavigateToLibrary={() => setActiveModule('presentation-library')}
            onOpenApiVault={() => setIsApiVaultOpen(true)}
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
      case 'universal-cad':
        return <UniversalCadStudio onNavigate={(mod) => setActiveModule(mod)} />;

      // • Consumption (Knit/Woven/Sweater dept)
      case 'inquiry-consumption':
        return (
          <InquiryConsumptionManager
            onNavigateToCosting={() => setActiveModule('fob-costing')}
            onNavigateToCad={() => setActiveModule('universal-cad')}
          />
        );

      // • Costing (Knit/Woven/Sweater)
      case 'fob-costing':
        return <FobCostingCalculator onNavigate={(mod) => setActiveModule(mod)} />;

      // • FOB Price offering
      case 'quotation-generator':
        return <BuyerQuotationGenerator />;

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
        return <BulkFabricRequirement />;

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
      case 'product-albums':
        return <AdminProductAlbumManager adminEmail={currentUser?.email || ''} />;
      case 'settings':
        return <CompanySettings />;
      case 'key-input':
        return <KeyInputManager />;
      default:
        return <BuyerManagement />;
    }
  };

  const handleQuickDemoPortal = () => {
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
    setViewMode('portal');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleBackToWebsite = () => {
    setCompanyProfile(storageService.getCompanyProfile());
    setViewMode('website');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  if (viewMode === 'website') {
    return (
      <ArinaPublicWebsite
        company={companyProfile}
        currentUser={currentUser}
        onEnterPortal={() => {
          setViewMode('portal');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onEnterAdminAlbums={() => {
          setActiveModule('product-albums');
          setViewMode('portal');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onQuickDemoPortal={handleQuickDemoPortal}
      />
    );
  }

  // If not authenticated in portal mode, require email signup / login to enter the dashboard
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
        activeModule={activeModule}
        onSelectModule={setActiveModule}
        isOpenMobile={isMobileMenuOpen}
        onCloseMobile={() => setIsMobileMenuOpen(false)}
        onOpenApiVault={() => setIsApiVaultOpen(true)}
      />

      {/* Main View Area */}
      <div className="flex flex-1 flex-col min-w-0 max-w-full overflow-x-hidden">
        <Header
          activeModule={activeModule}
          onSelectModule={setActiveModule}
          onOpenMobileMenu={() => setIsMobileMenuOpen(true)}
          onOpenCadModal={() => setIsCadModalOpen(true)}
          onOpenGeminiModal={() => setIsGeminiModalOpen(true)}
          onOpenApiVault={() => setIsApiVaultOpen(true)}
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
          }}
        />

        <main className="flex-1 p-3 sm:p-5 lg:p-6 max-w-[1600px] w-full mx-auto min-w-0">
          {renderModuleContent()}
        </main>
      </div>

      {/* CAD Gateway Engine Settings Modal */}
      <CadEngineModal
        isOpen={isCadModalOpen}
        onClose={() => setIsCadModalOpen(false)}
      />

      {/* Gemini AI Connection & Quota Management Modal */}
      <GeminiConnectionModal
        isOpen={isGeminiModalOpen}
        onClose={() => setIsGeminiModalOpen(false)}
      />

      {/* API key configuration modal */}
      <ApiKeyVaultModal
        isOpen={isApiVaultOpen}
        onClose={() => setIsApiVaultOpen(false)}
      />
    </div>
  );
}
