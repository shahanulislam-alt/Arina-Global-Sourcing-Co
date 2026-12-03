# Apparel Merchandising AI App

A React, TypeScript, Vite, and Express workspace for apparel buying-house merchandising. The app includes buyer management, fabric and yarn libraries, AI proposal tools, presentation storage, measurement import, consumption, FOB costing, and production planning.

## Requirements

- Node.js 20 or later
- npm

## Run locally

1. Install dependencies: `npm install`
2. Copy `.env.example` to `.env` and add provider credentials only when you intend to use server-side AI features.
3. Start the development server: `npm run dev`
4. Open the local URL printed by Vite (normally `http://localhost:3000`).

Useful commands:

- `npm run lint` — TypeScript check
- `npm run build` — production client build
- `npm test` — automated regression checks for fabric consumption calculations
- `npm run preview` — preview the client build

## Main workflows

- **Buyer Management:** create, search, filter, edit, and archive buyers; keep company/contact details, market, departments, target prices, compliance notes, and buyer-linked styles, orders, costings, and presentations. Cancelling edited forms prompts before discarding changes.
- **Fabric Library:** maintain fabric specs, currency and explicit price unit (KG, MTR, or YDS), MOQ, shrinkage, supplier, certifications, notes, and an uploaded swatch. Swatches are limited to 600 KB each. No unit or currency conversion is inferred.
- **Yarn Library:** maintain yarn count, composition, spinning system, color type, currency/unit, supplier, MOQ, stock, certifications, notes, and swatch. Archived records can be restored.
- **AI proposal and presentations:** compose buyer-facing product proposals and manage saved presentation assets. AI generation requires a configured provider; generated trend claims and outputs still require merchandiser review.
- **Measurement and CAD:** import a chart and review parsed POM data. Unrecognized files do not get silently replaced with benchmark measurements. Validate extracted values against the buyer's source chart. CAD integrations depend on separately configured vendor access.
- **Consumption and costing:** calculate using the inputs and units entered. FOB quotation uses the requested 5% uplift over base costs (`base cost × 1.05`); this is a quoting assumption, not a guaranteed profit margin. Confirm that cost components are complete and not duplicated.
- **Production planning:** create a plan from an order with a template lead time (local fabric 70 days, import fabric 90 days, knitwear 90 days, woven outerwear 120 days, repeat 60 days, sweater 105 days). New milestones begin pending. An ex-factory target earlier than the selected template is flagged At Risk for review.

## Storage, access, and credentials

This project is a local/demo app, not a deployed multi-user service. Merchandising records are stored in the browser's local storage; presentations may use IndexedDB. Data does not sync to a cloud database and can be lost if browser storage is cleared. Export backups before switching devices or clearing site data.

API keys entered in the UI stay in page memory and are cleared when the tab is refreshed or closed. For a persistent local server setup, configure provider secrets in the server environment (`.env`) and never commit `.env`. Client-side account/password screens are demo-only and are not production authentication. Use a real server-side identity provider and database before exposing the app publicly.

AI, image generation, and CAD functions may require an external provider, usage billing, API access, or vendor license. Empty credentials keep those integrations unavailable. No API credentials are included in this source package.

## Source package contents

The ZIP contains the app source, public app assets, dependency manifest and lockfile, `.env.example`, and this README. It omits `.env`, credentials, `node_modules`, build output, caches, and AI Studio temporary artifacts.
