import {
  Buyer,
  GarmentStyle,
  PurchaseOrder,
  FobCostingSheet,
  BuyerQuotation,
  DocumentItem,
  CompanyProfile,
  GarmentUploadFile,
  GarmentDesignAnalysis,
  OriginalDesignConcept,
  VirtualModelRenderSet,
  MarketResearchRecord,
  BuyerPresentationProject,
  SweaterCalculationResult,
  Ss28ProposalProduct,
  AccessoryStatusItem,
} from '../types';
import {
  DEMO_BUYERS,
  DEMO_STYLES,
  DEMO_ORDERS,
  DEMO_COSTING_SHEETS,
  DEMO_QUOTATIONS,
  DEMO_DOCUMENTS,
  DEMO_COMPANY,
  DEMO_UPLOADS,
  DEMO_DESIGN_ANALYSIS,
  DEMO_ORIGINAL_CONCEPTS,
  DEMO_VIRTUAL_MODEL_SETS,
  DEMO_MARKET_RESEARCH,
  DEMO_BUYER_PRESENTATION,
  DEMO_SWEATER_CALCULATIONS,
  DEMO_SS28_PROPOSAL_PRODUCTS,
  DEMO_ACCESSORIES_STATUS,
} from '../data/mockData';


const STORAGE_KEYS = {
  BUYERS: 'arina_buyers_v2',
  STYLES: 'arina_styles_v2',
  ORDERS: 'arina_orders_v2',
  COSTINGS: 'arina_costings_v2',
  QUOTATIONS: 'arina_quotations_v2',
  DOCUMENTS: 'arina_documents_v2',
  COMPANY: 'arina_company_v2',
  UPLOADS: 'arina_uploads_v2',
  ANALYSIS: 'arina_analysis_v2',
  CONCEPTS: 'arina_concepts_v2',
  VIRTUAL_MODELS: 'arina_virtual_models_v2',
  MARKET_RESEARCH: 'arina_market_research_v2',
  PRESENTATION: 'arina_presentation_v2',
  SWEATERS: 'arina_sweaters_v2',
  SS28_PRODUCTS: 'arina_ss28_products_v2',
  ACCESSORIES: 'arina_accessories_v2',
};

class StorageService {
  constructor() {
    this.cleanLegacyData();
  }

  private cleanLegacyData(): void {
    try {
      const legacyKeys = [
        'garmentflow_styles_v1',
        'garmentflow_orders_v1',
        'garmentflow_costings_v1',
        'garmentflow_quotations_v1',
        'garmentflow_documents_v1',
        'garmentflow_company_v1',
        'garmentflow_uploads_v1',
        'garmentflow_concepts_v1',
        'garmentflow_virtual_models_v1',
        'garmentflow_ss28_products_v1',
      ];
      legacyKeys.forEach((k) => localStorage.removeItem(k));
    } catch {
      // ignore
    }
  }

  private get<T>(key: string, defaultValue: T): T {
    try {
      const data = localStorage.getItem(key);
      if (!data) return defaultValue;
      return JSON.parse(data) as T;
    } catch {
      return defaultValue;
    }
  }

  private set<T>(key: string, value: T): void {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (err) {
      console.warn('Storage save failed:', err);
    }
  }

  // Buyers
  public getBuyers(): Buyer[] {
    return this.get<Buyer[]>(STORAGE_KEYS.BUYERS, DEMO_BUYERS);
  }

  public saveBuyer(buyer: Buyer): void {
    const list = this.getBuyers();
    const index = list.findIndex((b) => b.id === buyer.id);
    if (index >= 0) {
      list[index] = buyer;
    } else {
      list.unshift(buyer);
    }
    this.set(STORAGE_KEYS.BUYERS, list);
  }

  public deleteBuyer(buyerId: string): void {
    const list = this.getBuyers().filter((b) => b.id !== buyerId);
    this.set(STORAGE_KEYS.BUYERS, list);
  }

  // Styles
  public getStyles(): GarmentStyle[] {
    return this.get<GarmentStyle[]>(STORAGE_KEYS.STYLES, DEMO_STYLES);
  }

  public saveStyle(style: GarmentStyle): boolean {
    const list = this.getStyles();
    const index = list.findIndex((s) => s.id === style.id);
    if (index >= 0) {
      list[index] = style;
    } else {
      list.unshift(style);
    }
    // Do not swallow quota/write failures or report a successful save.
    try {
      localStorage.setItem(STORAGE_KEYS.STYLES, JSON.stringify(list));
      return true;
    } catch (err) {
      console.warn('Style save failed:', err);
      return false;
    }
  }

  public deleteStyle(styleId: string): void {
    const list = this.getStyles().filter((s) => s.id !== styleId);
    this.set(STORAGE_KEYS.STYLES, list);
  }

  // Active CAD Style for Measurement & CAD Marker automatic synchronization
  public getActiveCadStyle(): string | null {
    try {
      return localStorage.getItem('arina_active_cad_style') || null;
    } catch {
      return null;
    }
  }

  public setActiveCadStyle(styleNumber: string): void {
    try {
      localStorage.setItem('arina_active_cad_style', styleNumber);
    } catch {
      // ignore
    }
  }

  public clearActiveCadStyle(): void {
    try {
      localStorage.removeItem('arina_active_cad_style');
    } catch {
      // ignore
    }
  }

  // Orders
  public getOrders(): PurchaseOrder[] {
    const orders = this.get<PurchaseOrder[]>(STORAGE_KEYS.ORDERS, DEMO_ORDERS);
    // Ensure backwards compatibility with aliased fields
    return orders.map((o) => ({
      ...o,
      orderNumber: o.orderNumber || o.poNumber || `PO-${o.id}`,
      totalOrderQuantity: o.totalOrderQuantity ?? o.orderQty ?? 0,
      unitFOBPrice: o.unitFOBPrice ?? o.fobPriceUSD ?? 0,
      totalOrderValue: o.totalOrderValue ?? o.totalAmountUSD ?? (o.totalOrderQuantity ?? o.orderQty ?? 0) * (o.unitFOBPrice ?? o.fobPriceUSD ?? 0),
    }));
  }

  public saveOrder(order: PurchaseOrder): void {
    const list = this.getOrders();
    const index = list.findIndex((o) => o.id === order.id);
    if (index >= 0) {
      list[index] = order;
    } else {
      list.unshift(order);
    }
    this.set(STORAGE_KEYS.ORDERS, list);
  }

  public deleteOrder(orderId: string): void {
    const list = this.getOrders().filter((o) => o.id !== orderId);
    this.set(STORAGE_KEYS.ORDERS, list);
  }

  // Relational Queries (Integration-ready for Supabase PostgreSQL)
  public getStylesByBuyer(buyerId: string): GarmentStyle[] {
    return this.getStyles().filter((s) => s.buyerId === buyerId);
  }

  public getOrdersByBuyer(buyerId: string): PurchaseOrder[] {
    return this.getOrders().filter((o) => o.buyerId === buyerId);
  }

  public getOrdersByStyle(styleId: string): PurchaseOrder[] {
    return this.getOrders().filter((o) => o.styleId === styleId);
  }

  // Costing Sheets
  public getCostings(): FobCostingSheet[] {
    return this.get<FobCostingSheet[]>(STORAGE_KEYS.COSTINGS, DEMO_COSTING_SHEETS);
  }

  public saveCosting(sheet: FobCostingSheet): void {
    const list = this.getCostings();
    const index = list.findIndex((c) => c.id === sheet.id);
    if (index >= 0) {
      list[index] = sheet;
    } else {
      list.unshift(sheet);
    }
    this.set(STORAGE_KEYS.COSTINGS, list);
  }

  // Quotations
  public getQuotations(): BuyerQuotation[] {
    return this.get<BuyerQuotation[]>(STORAGE_KEYS.QUOTATIONS, DEMO_QUOTATIONS);
  }

  public saveQuotation(quote: BuyerQuotation): void {
    const list = this.getQuotations();
    const index = list.findIndex((q) => q.id === quote.id);
    if (index >= 0) {
      list[index] = quote;
    } else {
      list.unshift(quote);
    }
    this.set(STORAGE_KEYS.QUOTATIONS, list);
  }

  // Documents
  public getDocuments(): DocumentItem[] {
    return this.get<DocumentItem[]>(STORAGE_KEYS.DOCUMENTS, DEMO_DOCUMENTS);
  }

  public saveDocument(doc: DocumentItem): void {
    const list = this.getDocuments();
    list.unshift(doc);
    this.set(STORAGE_KEYS.DOCUMENTS, list);
  }

  // Company Profile
  public getCompanyProfile(): CompanyProfile {
    return this.get<CompanyProfile>(STORAGE_KEYS.COMPANY, DEMO_COMPANY);
  }

  /** False while the built-in example address and registration numbers are still in use. */
  public hasOwnCompanyProfile(): boolean {
    return !!localStorage.getItem(STORAGE_KEYS.COMPANY);
  }

  public saveCompanyProfile(profile: CompanyProfile): void {
    this.set(STORAGE_KEYS.COMPANY, profile);
  }

  // Uploads
  public getUploads(): GarmentUploadFile[] {
    return this.get<GarmentUploadFile[]>(STORAGE_KEYS.UPLOADS, DEMO_UPLOADS);
  }

  public saveUpload(item: GarmentUploadFile): void {
    const list = this.getUploads();
    list.unshift(item);
    this.set(STORAGE_KEYS.UPLOADS, list);
  }

  // Design Analysis
  public getDesignAnalysis(): GarmentDesignAnalysis {
    return this.get<GarmentDesignAnalysis>(STORAGE_KEYS.ANALYSIS, DEMO_DESIGN_ANALYSIS);
  }

  public saveDesignAnalysis(analysis: GarmentDesignAnalysis): void {
    this.set(STORAGE_KEYS.ANALYSIS, analysis);
  }

  // Original Concepts
  public getOriginalConcepts(): OriginalDesignConcept[] {
    return this.get<OriginalDesignConcept[]>(STORAGE_KEYS.CONCEPTS, DEMO_ORIGINAL_CONCEPTS);
  }

  public saveOriginalConcept(concept: OriginalDesignConcept): void {
    const list = this.getOriginalConcepts();
    const idx = list.findIndex((c) => c.id === concept.id);
    if (idx >= 0) {
      list[idx] = concept;
    } else {
      list.unshift(concept);
    }
    this.set(STORAGE_KEYS.CONCEPTS, list);
  }

  public toggleApproveConcept(id: string): void {
    const list = this.getOriginalConcepts();
    const idx = list.findIndex((c) => c.id === id);
    if (idx >= 0) {
      list[idx].approved = !list[idx].approved;
      this.set(STORAGE_KEYS.CONCEPTS, list);
    }
  }

  // Virtual Model Sets
  public getVirtualModels(): VirtualModelRenderSet[] {
    return this.get<VirtualModelRenderSet[]>(STORAGE_KEYS.VIRTUAL_MODELS, DEMO_VIRTUAL_MODEL_SETS);
  }

  public saveVirtualModel(model: VirtualModelRenderSet): void {
    const list = this.getVirtualModels();
    const idx = list.findIndex((m) => m.id === model.id);
    if (idx >= 0) {
      list[idx] = model;
    } else {
      list.unshift(model);
    }
    this.set(STORAGE_KEYS.VIRTUAL_MODELS, list);
  }

  // Market Research
  public getMarketResearch(): MarketResearchRecord[] {
    return this.get<MarketResearchRecord[]>(STORAGE_KEYS.MARKET_RESEARCH, DEMO_MARKET_RESEARCH);
  }

  public saveMarketResearch(rec: MarketResearchRecord): void {
    const list = this.getMarketResearch();
    const idx = list.findIndex((m) => m.id === rec.id);
    if (idx >= 0) {
      list[idx] = rec;
    } else {
      list.unshift(rec);
    }
    this.set(STORAGE_KEYS.MARKET_RESEARCH, list);
  }

  // 20-Section Buyer Presentation
  public getBuyerPresentation(): BuyerPresentationProject {
    return this.get<BuyerPresentationProject>(STORAGE_KEYS.PRESENTATION, DEMO_BUYER_PRESENTATION);
  }

  public saveBuyerPresentation(pres: BuyerPresentationProject): void {
    this.set(STORAGE_KEYS.PRESENTATION, pres);
  }

  // Sweater Calculations
  public getSweaterCalculations(): SweaterCalculationResult[] {
    return this.get<SweaterCalculationResult[]>(STORAGE_KEYS.SWEATERS, DEMO_SWEATER_CALCULATIONS);
  }

  public saveSweaterCalculation(calc: SweaterCalculationResult): void {
    const list = this.getSweaterCalculations();
    const idx = list.findIndex((s) => s.id === calc.id);
    if (idx >= 0) {
      list[idx] = calc;
    } else {
      list.unshift(calc);
    }
    this.set(STORAGE_KEYS.SWEATERS, list);
  }

  // SS28 Buyer Proposal Collection Matrix
  public getSs28ProposalProducts(): Ss28ProposalProduct[] {
    return this.get<Ss28ProposalProduct[]>(STORAGE_KEYS.SS28_PRODUCTS, DEMO_SS28_PROPOSAL_PRODUCTS);
  }

  public saveSs28ProposalProducts(products: Ss28ProposalProduct[]): void {
    this.set(STORAGE_KEYS.SS28_PRODUCTS, products);
  }

  // Accessories In-House Status (Step 13)
  public getAccessoriesStatus(): AccessoryStatusItem[] {
    return this.get<AccessoryStatusItem[]>(STORAGE_KEYS.ACCESSORIES, DEMO_ACCESSORIES_STATUS);
  }

  public saveAccessoryStatus(item: AccessoryStatusItem): void {
    const list = this.getAccessoriesStatus();
    const idx = list.findIndex((a) => a.id === item.id);
    if (idx >= 0) {
      list[idx] = item;
    } else {
      list.unshift(item);
    }
    this.set(STORAGE_KEYS.ACCESSORIES, list);
  }

  // Reset to Demo Data
  public resetToDemo(): void {
    Object.values(STORAGE_KEYS).forEach((k) => localStorage.removeItem(k));
    this.clearActiveCadStyle();
  }
}

export const storageService = new StorageService();


