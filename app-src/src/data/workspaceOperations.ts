import type { NavigationModule } from '../types';
export const WORKSPACE_OPERATIONS = [
  {
    "id": "overview",
    "title": "Overview dashboard",
    "description": "Merchandising overview and workflow navigation."
  },
  {
    "id": "erp",
    "title": "ERP control center",
    "description": "Follow every style from library to shipment, with missing steps and late alerts."
  },
  {
    "id": "buyers",
    "title": "Buyer management",
    "description": "Organize buyer accounts and sourcing requirements."
  },
  {
    "id": "styles",
    "title": "Style library",
    "description": "Manage garment specifications, style images and measurements."
  },
  {
    "id": "fabrics-library",
    "title": "Fabric library",
    "description": "Organize fabric specifications and supplier references."
  },
  {
    "id": "yarn-library",
    "title": "Yarn library",
    "description": "Record yarn counts, composition and sourcing details."
  },
  {
    "id": "buyer-presentation",
    "title": "Buyer proposals",
    "description": "Prepare seasonal presentations and commercial proposals."
  },
  {
    "id": "presentation-library",
    "title": "Presentation library",
    "description": "Manage PDF and PowerPoint presentations."
  },
  {
    "id": "universal-cad",
    "title": "Universal apparel CAD",
    "description": "Support measurement review, pattern development and marker planning."
  },
  {
    "id": "measurements",
    "title": "Measurement charts",
    "description": "Upload and review garment points of measurement."
  },
  {
    "id": "tech-pack-reader",
    "title": "Tech pack reader",
    "description": "Support extraction and review of product specifications."
  },
  {
    "id": "cad-pattern",
    "title": "CAD pattern development",
    "description": "Develop patterns for review and approval."
  },
  {
    "id": "pattern-grading",
    "title": "Pattern grading",
    "description": "Plan size grading and review measurements."
  },
  {
    "id": "cad-marker",
    "title": "CAD marker planning",
    "description": "Review marker layout and material efficiency."
  },
  {
    "id": "ai-fabric-width",
    "title": "Fabric width recommendation",
    "description": "Assess suitable fabric widths."
  },
  {
    "id": "inquiry-consumption",
    "title": "Inquiry consumption",
    "description": "Estimate knit, woven and sweater material usage."
  },
  {
    "id": "fob-costing",
    "title": "FOB costing",
    "description": "Prepare costing estimates for buyer discussions."
  },
  {
    "id": "quotation-generator",
    "title": "FOB quotation",
    "description": "Prepare price offers from reviewed costing inputs."
  },
  {
    "id": "orders",
    "title": "Order entry",
    "description": "Track sizes, colours and quantities."
  },
  {
    "id": "fabric-consumption",
    "title": "Production consumption",
    "description": "Review production material usage."
  },
  {
    "id": "bulk-fabric-requirement",
    "title": "Bulk fabric requirements",
    "description": "Plan fabric quantities for orders."
  },
  {
    "id": "production-plan",
    "title": "Production plan & T&A",
    "description": "Coordinate samples, approvals and production milestones."
  },
  {
    "id": "documents",
    "title": "Documents repository",
    "description": "Organize order-related files."
  },
  {
    "id": "inspection-report",
    "title": "Inspection reports",
    "description": "Record and review quality follow-up."
  },
  {
    "id": "shipping-documents",
    "title": "Shipping documents",
    "description": "Prepare shipment records."
  },
  {
    "id": "ai-studio",
    "title": "AI fashion design studio",
    "description": "Develop apparel concepts and creative briefs."
  },
  {
    "id": "market-intelligence",
    "title": "Fashion market intelligence",
    "description": "Research market directions for collection development."
  },
  {
    "id": "image-upload",
    "title": "Garment image upload",
    "description": "Organize garment reference images."
  },
  {
    "id": "sweater-engine",
    "title": "Sweater consumption engine",
    "description": "Estimate yarn consumption."
  },
  {
    "id": "quantity-calculator",
    "title": "Size and colour quantities",
    "description": "Plan size and colour ratios."
  },
  {
    "id": "consumption-report",
    "title": "Consumption reports",
    "description": "Review material calculations."
  },
  {
    "id": "reports",
    "title": "Reports and analytics",
    "description": "Review merchandising performance."
  },
  {
    "id": "marketing-studio",
    "title": "AI marketing studio",
    "description": "Prepare marketing drafts and review buyer enquiries."
  },
  {
    "id": "website-presentations",
    "title": "Website presentations",
    "description": "Publish approved collection slides."
  },
  {
    "id": "product-albums",
    "title": "Product albums",
    "description": "Manage approved product imagery."
  },
  {
    "id": "user-access",
    "title": "User access management",
    "description": "Restrict workspace access to approved users."
  },
  {
    "id": "settings",
    "title": "Company settings",
    "description": "Maintain company configuration."
  },
  {
    "id": "key-input",
    "title": "Provider settings",
    "description": "Manage authorized provider configuration."
  }
] as const;
export function readWorkspaceModule(value:string|null): NavigationModule { return WORKSPACE_OPERATIONS.some(o=>o.id===value) ? value as NavigationModule : 'overview'; }
export function workspaceTitle(value:NavigationModule){return WORKSPACE_OPERATIONS.find(o=>o.id===value)?.title || 'Workspace';}
