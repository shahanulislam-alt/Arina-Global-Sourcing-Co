import {
  ProductionPlan,
  ProductionMilestone,
  ProductionMilestoneCategory,
  DailyProductionLog,
  PurchaseOrder,
} from '../types';

const STORAGE_KEY = 'arina_production_plans_v1';

// Standard 90-Day Knitwear Critical Path Milestones
export function createKnitwearMilestones(startDateStr: string, leadTimeDays: number = 90): ProductionMilestone[] {
  const start = new Date(startDateStr);
  const addDays = (d: Date, days: number): string => {
    const result = new Date(d);
    result.setDate(result.getDate() + days);
    return result.toISOString().split('T')[0];
  };

  const scale = leadTimeDays / 90;

  return [
    // Phase 1: Order & Technical Clearances
    {
      id: 'm-01',
      category: 'Order & Technical Clearances',
      name: 'PO Confirmation & Master LC Opening',
      description: 'Official purchase order acceptance, price agreement & sales contract endorsement',
      plannedDate: addDays(start, Math.round(3 * scale)),
      actualDate: addDays(start, Math.round(2 * scale)),
      status: 'Completed',
      varianceDays: -1,
      responsibleParty: 'Lead Merchandiser (Tanjilur Rahman)',
      remarks: 'Master LC opened via Standard Chartered Bank Dhaka',
      isCriticalPath: true,
      completionPercentage: 100,
    },
    {
      id: 'm-02',
      category: 'Order & Technical Clearances',
      name: 'Approved Tech Pack & POM Measurement Freeze',
      description: 'Buyer approved tech pack, construction details, and grading rules verified',
      plannedDate: addDays(start, Math.round(7 * scale)),
      actualDate: addDays(start, Math.round(6 * scale)),
      status: 'Completed',
      varianceDays: -1,
      responsibleParty: 'Pattern & Tech Pack Technologist',
      remarks: 'CAD POM table checked and cleared in Gerber AccuMark',
      isCriticalPath: true,
      completionPercentage: 100,
    },

    // Phase 2: Sample Approvals
    {
      id: 'm-03',
      category: 'Sample Approvals',
      name: 'Proto & Fit Sample Submission & Approval',
      description: 'First fit sample sewn with available fabric for silhouette and balance check',
      plannedDate: addDays(start, Math.round(18 * scale)),
      actualDate: addDays(start, Math.round(17 * scale)),
      status: 'Completed',
      varianceDays: -1,
      responsibleParty: 'Sample Room In-Charge',
      remarks: 'Fit approved by buyer technical team with minor neck drop tweak',
      isCriticalPath: true,
      completionPercentage: 100,
    },
    {
      id: 'm-04',
      category: 'Sample Approvals',
      name: 'Size Set Sample Approval (XS to XXL)',
      description: 'Full size range sample run to verify grading accuracy and comfort',
      plannedDate: addDays(start, Math.round(32 * scale)),
      actualDate: addDays(start, Math.round(32 * scale)),
      status: 'Completed',
      varianceDays: 0,
      responsibleParty: 'Sample Room / Senior QA',
      remarks: 'All 6 sizes cleared dimensional tolerance tests',
      isCriticalPath: false,
      completionPercentage: 100,
    },
    {
      id: 'm-05',
      category: 'Sample Approvals',
      name: 'Pre-Production (PP) Sample Approval',
      description: 'Sample produced with 100% actual bulk fabric, trims, wash, and labels',
      plannedDate: addDays(start, Math.round(52 * scale)),
      actualDate: addDays(start, Math.round(53 * scale)),
      status: 'Completed',
      varianceDays: 1,
      responsibleParty: 'Lead Merchandiser / Factory QA Head',
      remarks: 'Final green seal received from European Buyer liaison office',
      isCriticalPath: true,
      completionPercentage: 100,
    },

    // Phase 3: Raw Materials & Lab Testing
    {
      id: 'm-06',
      category: 'Raw Materials & Lab Testing',
      name: 'Yarn Sourcing & Knitting Booking',
      description: 'Order spinning yarn count and book circular Shima/Mayer & Cie machines',
      plannedDate: addDays(start, Math.round(14 * scale)),
      actualDate: addDays(start, Math.round(13 * scale)),
      status: 'Completed',
      varianceDays: -1,
      responsibleParty: 'Fabric Sourcing Dept',
      remarks: '60/2 BCI cotton yarn delivered from Gazipur spinning mill',
      isCriticalPath: true,
      completionPercentage: 100,
    },
    {
      id: 'm-07',
      category: 'Raw Materials & Lab Testing',
      name: 'Lab Dip Shade Approval (A/B/C/D Swatches)',
      description: 'Spectrophotometer color matching under D65 & TL84 primary store lighting',
      plannedDate: addDays(start, Math.round(24 * scale)),
      actualDate: addDays(start, Math.round(24 * scale)),
      status: 'Completed',
      varianceDays: 0,
      responsibleParty: 'Dyeing & Textile Chemist',
      remarks: 'Option B approved with Delta E < 0.6',
      isCriticalPath: true,
      completionPercentage: 100,
    },
    {
      id: 'm-08',
      category: 'Raw Materials & Lab Testing',
      name: 'Sewing Trims, Labels & Polybags In-House',
      description: 'Main woven labels, care labels, nickel-free snaps, drawcords, polybags & cartons',
      plannedDate: addDays(start, Math.round(42 * scale)),
      actualDate: addDays(start, Math.round(40 * scale)),
      status: 'Completed',
      varianceDays: -2,
      responsibleParty: 'Trims Inventory Controller',
      remarks: '100% accessories received and verified against trim card',
      isCriticalPath: false,
      completionPercentage: 100,
    },
    {
      id: 'm-09',
      category: 'Raw Materials & Lab Testing',
      name: 'Bulk Fabric Delivery & 4-Point System Inspection',
      description: 'Full bulk roll delivery with 10% inspection under ASTM D5430 standards',
      plannedDate: addDays(start, Math.round(48 * scale)),
      actualDate: addDays(start, Math.round(48 * scale)),
      status: 'Completed',
      varianceDays: 0,
      responsibleParty: 'Fabric Inspection & Warehouse Head',
      remarks: 'Pass rate 96.8% - defect penalty score < 18 points per 100 sq yards',
      isCriticalPath: true,
      completionPercentage: 100,
    },
    {
      id: 'm-10',
      category: 'Raw Materials & Lab Testing',
      name: 'Physical & Chemical Lab Testing Clearance',
      description: 'Martindale pilling Grade 4, wash shrinkage < 3%, colorfastness Grade 4-5',
      plannedDate: addDays(start, Math.round(52 * scale)),
      actualDate: addDays(start, Math.round(52 * scale)),
      status: 'Completed',
      varianceDays: 0,
      responsibleParty: 'Intertek / In-House Lab Chemist',
      remarks: 'Test report #BD-2026-9042 passed all criteria',
      isCriticalPath: true,
      completionPercentage: 100,
    },

    // Phase 4: PPM & Cutting
    {
      id: 'm-11',
      category: 'PPM & Cutting',
      name: 'Pre-Production Meeting (PPM) Clearance',
      description: 'Joint clearance by Merchandising, Cutting Master, Sewing Chief, & Buyer QA',
      plannedDate: addDays(start, Math.round(58 * scale)),
      actualDate: addDays(start, Math.round(58 * scale)),
      status: 'Completed',
      varianceDays: 0,
      responsibleParty: 'Factory Operations Director & QA Manager',
      remarks: 'PPM sign-off document logged with critical operation breakdown',
      isCriticalPath: true,
      completionPercentage: 100,
    },
    {
      id: 'm-12',
      category: 'PPM & Cutting',
      name: 'Fabric Relaxation (24 Hrs) & CAD Marker Nesting',
      description: 'Knitted rolls unrolled to eliminate torque; Optitex automated nesting generated',
      plannedDate: addDays(start, Math.round(60 * scale)),
      actualDate: addDays(start, Math.round(60 * scale)),
      status: 'Completed',
      varianceDays: 0,
      responsibleParty: 'CAD Room Manager',
      remarks: 'Marker efficiency 87.4% achieved on 60" cuttable width',
      isCriticalPath: true,
      completionPercentage: 100,
    },
    {
      id: 'm-13',
      category: 'PPM & Cutting',
      name: 'Bulk Cutting, Numbering & Bundling',
      description: 'Precision automated CNC knife cutting; 100% ply numbering to avoid shade mix',
      plannedDate: addDays(start, Math.round(64 * scale)),
      actualDate: addDays(start, Math.round(64 * scale)),
      status: 'Completed',
      varianceDays: 0,
      responsibleParty: 'Cutting Master',
      remarks: '24,000 pcs cutting completed with 2.5% cut allowance',
      isCriticalPath: true,
      completionPercentage: 100,
    },

    // Phase 5: Sewing & In-Line QA
    {
      id: 'm-14',
      category: 'Sewing & In-Line QA',
      name: 'Sewing Pilot Run & First 100 Pcs Clearance',
      description: 'Line balancing, SPI checks, and construction approval before full feed',
      plannedDate: addDays(start, Math.round(66 * scale)),
      actualDate: addDays(start, Math.round(66 * scale)),
      status: 'Completed',
      varianceDays: 0,
      responsibleParty: 'Sewing Line Chief / IE Dept',
      remarks: 'Target SMV 12.4 minutes verified on Line 14',
      isCriticalPath: true,
      completionPercentage: 100,
    },
    {
      id: 'm-15',
      category: 'Sewing & In-Line QA',
      name: 'Bulk Sewing Assembly Lines Active',
      description: 'Lines 14 & 15 operating at target 1,400 pcs/day output with in-line inspection',
      plannedDate: addDays(start, Math.round(76 * scale)),
      actualDate: undefined,
      status: 'In Progress',
      varianceDays: 0,
      responsibleParty: 'Floor Production Manager',
      remarks: 'Currently at 68% cumulative sewing output; DHU 2.1% (within threshold)',
      isCriticalPath: true,
      completionPercentage: 72,
    },

    // Phase 6: Washing, Finishing & Packing
    {
      id: 'm-16',
      category: 'Washing, Finishing & Packing',
      name: 'Garment Bio-Wash & Softening Finishing',
      description: 'Enzyme silicone bath for luxurious handfeel and residual shrinkage elimination',
      plannedDate: addDays(start, Math.round(80 * scale)),
      actualDate: undefined,
      status: 'In Progress',
      varianceDays: 0,
      responsibleParty: 'Washing Plant In-Charge',
      remarks: 'First 12,000 pcs batch processed and dried cleanly',
      isCriticalPath: true,
      completionPercentage: 50,
    },
    {
      id: 'm-17',
      category: 'Washing, Finishing & Packing',
      name: 'Thread Trimming, Steam Pressing & Metal Detection',
      description: '100% 1.0mm ferrous 9-point metal detector pass with calibration log',
      plannedDate: addDays(start, Math.round(84 * scale)),
      actualDate: undefined,
      status: 'Pending',
      varianceDays: 0,
      responsibleParty: 'Finishing Manager',
      remarks: 'Tunnel finisher and vacuum iron tables scheduled',
      isCriticalPath: true,
      completionPercentage: 0,
    },
    {
      id: 'm-18',
      category: 'Washing, Finishing & Packing',
      name: 'Hangtagging, Polybagging & Master Carton Packing',
      description: 'Barcode scanning, silica gel placement, export carton strapping & palletizing',
      plannedDate: addDays(start, Math.round(86 * scale)),
      actualDate: undefined,
      status: 'Pending',
      varianceDays: 0,
      responsibleParty: 'Packing In-Charge',
      remarks: 'Buyer specific carton assortment ratio verified',
      isCriticalPath: false,
      completionPercentage: 0,
    },

    // Phase 7: Final Audit & Inspection
    {
      id: 'm-19',
      category: 'Final Audit & Inspection',
      name: 'Internal Factory QA Final Pre-Audit (10% Cartons)',
      description: 'Pre-inspection by Arina Global compliance audit team to ensure zero failure',
      plannedDate: addDays(start, Math.round(87 * scale)),
      actualDate: undefined,
      status: 'Pending',
      varianceDays: 0,
      responsibleParty: 'Head of Quality Assurance',
      remarks: 'AQL 1.0 internal strict standard before buyer inspection',
      isCriticalPath: true,
      completionPercentage: 0,
    },
    {
      id: 'm-20',
      category: 'Final Audit & Inspection',
      name: 'Buyer Official Final Inspection (AQL 1.5 / 2.5)',
      description: 'Random sampling audit and Inspection Certificate (IC) issuance',
      plannedDate: addDays(start, Math.round(88 * scale)),
      actualDate: undefined,
      status: 'Pending',
      varianceDays: 0,
      responsibleParty: 'Buyer Nominated QA / SGS Inspector',
      remarks: 'Booking confirmed with inspection agency',
      isCriticalPath: true,
      completionPercentage: 0,
    },

    // Phase 8: Logistics & Ex-Factory
    {
      id: 'm-21',
      category: 'Logistics & Ex-Factory',
      name: 'Forwarder Booking & Container Drayage to Chittagong',
      description: 'Forwarder Cargo Receipt (FCR) issuance, customs clearance & vessel loading',
      plannedDate: addDays(start, leadTimeDays),
      actualDate: undefined,
      status: 'Pending',
      varianceDays: 0,
      responsibleParty: 'Commercial & Export Shipping Manager',
      remarks: 'Direct vessel booking to Southampton / Rotterdam port',
      isCriticalPath: true,
      completionPercentage: 0,
    },
  ];
}

// Initial Mock Production Plan for PO-89201
export const DEMO_PRODUCTION_PLAN: ProductionPlan = {
  id: 'pp-po-89201',
  orderId: 'po-01',
  poNumber: 'PO-89201',
  buyerName: 'H&M Hennes & Mauritz GBC',
  styleNumber: 'GF-2026-JK01',
  styleDescription: 'Heavyweight Shaker Rib Pullover & Knit Tops',
  orderQuantity: 24000,
  unitPriceUSD: 5.40,
  totalOrderValueUSD: 129600,
  factoryUnit: 'Unit 1 (Ashulia, DEPZ)',
  lineAllocation: 'Sewing Lines 14 & 15',
  orderPlacementDate: '2026-09-01',
  exFactoryDate: '2026-11-30',
  totalLeadTimeDays: 90,
  templateType: 'Standard Knitwear (90 Days)',
  overallStatus: 'On Schedule',
  currentStage: 'Sewing & In-Line QA',
  progressPercentage: 74,
  milestones: createKnitwearMilestones('2026-09-01', 90),
  dailyLogs: [
    {
      date: '2026-11-06',
      cuttingTarget: 1800,
      cuttingActual: 1850,
      sewingTarget: 1400,
      sewingActual: 1420,
      finishingTarget: 1300,
      finishingActual: 1310,
      packingTarget: 1200,
      packingActual: 1250,
      lineEfficiencyPct: 82.5,
      notes: 'Line 14 running smoothly; zero thread breakage issues',
    },
    {
      date: '2026-11-07',
      cuttingTarget: 1800,
      cuttingActual: 1820,
      sewingTarget: 1400,
      sewingActual: 1380,
      finishingTarget: 1350,
      finishingActual: 1340,
      packingTarget: 1300,
      packingActual: 1300,
      lineEfficiencyPct: 81.0,
      notes: 'Power backup switchover took 10 mins during morning maintenance',
    },
    {
      date: '2026-11-08',
      cuttingTarget: 1800,
      cuttingActual: 1900,
      sewingTarget: 1450,
      sewingActual: 1475,
      finishingTarget: 1400,
      finishingActual: 1420,
      packingTarget: 1350,
      packingActual: 1380,
      lineEfficiencyPct: 84.0,
      notes: 'Peak daily productivity achieved; overtime 1 hour for packaging',
    },
    {
      date: '2026-11-09',
      cuttingTarget: 1500,
      cuttingActual: 1540,
      sewingTarget: 1450,
      sewingActual: 1460,
      finishingTarget: 1400,
      finishingActual: 1410,
      packingTarget: 1400,
      packingActual: 1420,
      lineEfficiencyPct: 83.2,
      notes: 'Mid-production in-line inspection passed with 1.8% defect rate',
    },
    {
      date: '2026-11-10',
      cuttingTarget: 1200,
      cuttingActual: 1250,
      sewingTarget: 1450,
      sewingActual: 1480,
      finishingTarget: 1450,
      finishingActual: 1460,
      packingTarget: 1400,
      packingActual: 1440,
      lineEfficiencyPct: 85.1,
      notes: 'Cutting completed 100%; sewing output continuing to packing room',
    },
  ],
  lastUpdated: '2026-11-11T09:30:00Z',
};

class ProductionPlanService {
  public getPlans(): ProductionPlan[] {
    try {
      const data = localStorage.getItem(STORAGE_KEY);
      if (data) {
        const strip = ({ lastUpdated: _at, ...rest }: ProductionPlan) => rest;
        const sample = JSON.stringify(strip(DEMO_PRODUCTION_PLAN));
        return (JSON.parse(data) as ProductionPlan[]).filter((p) => JSON.stringify(strip(p)) !== sample);
      }
    } catch {
      // fallback
    }
    return [];
  }

  public savePlan(plan: ProductionPlan): void {
    const plans = this.getPlans();
    const index = plans.findIndex((p) => p.id === plan.id);
    if (index >= 0) {
      plans[index] = { ...plan, lastUpdated: new Date().toISOString() };
    } else {
      plans.push({ ...plan, lastUpdated: new Date().toISOString() });
    }
    localStorage.setItem(STORAGE_KEY, JSON.stringify(plans));
  }

  public getPlanById(id: string): ProductionPlan | undefined {
    return this.getPlans().find((p) => p.id === id);
  }

  public getPlanByOrderId(orderId: string): ProductionPlan | undefined {
    return this.getPlans().find((p) => p.orderId === orderId);
  }

  public createPlanFromOrder(
    order: PurchaseOrder,
    templateType: ProductionPlan['templateType'] = 'Standard Knitwear (90 Days)'
  ): ProductionPlan {
    const orderDate = order.orderDate || new Date().toISOString().split('T')[0];
    const shipmentDate = order.shipmentDate || order.deliveryDate || new Date(Date.now() + 90 * 86400000).toISOString().split('T')[0];

    const templateLeadDays: Record<ProductionPlan['templateType'], number> = {
      'Local Fabric (70 Days)': 70,
      'Import Fabric (90 Days)': 90,
      'Standard Knitwear (90 Days)': 90,
      'Woven Outerwear (120 Days)': 120,
      'Fast-Track Repeat (60 Days)': 60,
      'Fully Fashioned Sweater (105 Days)': 105,
    };
    const computedLeadDays = templateLeadDays[templateType] || 90;
    const calculatedDate = new Date(new Date(orderDate).getTime() + computedLeadDays * 86400000).toISOString().split('T')[0];
    const targetExFactory = order.shipmentDate || order.deliveryDate || '';
    const calculatedExFactory = targetExFactory || calculatedDate;
    const hasScheduleConflict = Boolean(targetExFactory && targetExFactory < calculatedDate);
    const milestones = createKnitwearMilestones(orderDate, computedLeadDays).map((milestone) => {
      const { actualDate: _actualDate, varianceDays: _varianceDays, ...pendingMilestone } = milestone;
      return { ...pendingMilestone, status: 'Pending' as const, varianceDays: 0, completionPercentage: 0, remarks: '' };
    });

    const newPlan: ProductionPlan = {
      id: `pp-${order.orderNumber || order.id}`,
      orderId: order.id,
      poNumber: order.orderNumber,
      buyerName: order.buyerName,
      styleNumber: order.styleNumber,
      styleDescription: `${order.styleNumber} Export Production Order`,
      orderQuantity: order.totalOrderQuantity,
      unitPriceUSD: order.unitFOBPrice,
      totalOrderValueUSD: order.totalOrderValue,
      factoryUnit: order.factoryUnit || 'Not assigned',
      lineAllocation: order.lineAllocation || 'Not assigned',
      orderPlacementDate: orderDate,
      exFactoryDate: calculatedExFactory,
      totalLeadTimeDays: computedLeadDays,
      templateType,
      overallStatus: hasScheduleConflict ? 'At Risk' : 'On Schedule',
      currentStage: 'Order & Technical Clearances',
      progressPercentage: 15,
      milestones,
      dailyLogs: [],
      lastUpdated: new Date().toISOString(),
    };

    this.savePlan(newPlan);
    return newPlan;
  }

  public updateMilestone(
    planId: string,
    milestoneId: string,
    updates: Partial<ProductionMilestone>
  ): ProductionPlan | undefined {
    const plan = this.getPlanById(planId);
    if (!plan) return undefined;

    const mIndex = plan.milestones.findIndex((m) => m.id === milestoneId);
    if (mIndex >= 0) {
      plan.milestones[mIndex] = { ...plan.milestones[mIndex], ...updates };

      // Recalculate progress percentage
      const completedCount = plan.milestones.filter((m) => m.status === 'Completed').length;
      plan.progressPercentage = Math.round((completedCount / plan.milestones.length) * 100);

      // Check overall status
      const hasCriticalDelayed = plan.milestones.some(
        (m) => m.isCriticalPath && (m.status === 'Delayed' || m.status === 'Critical')
      );
      if (hasCriticalDelayed) {
        plan.overallStatus = 'Delayed';
      } else if (plan.progressPercentage === 100) {
        plan.overallStatus = 'Completed';
      } else {
        plan.overallStatus = 'On Schedule';
      }

      this.savePlan(plan);
    }
    return plan;
  }
}

export const productionPlanService = new ProductionPlanService();
