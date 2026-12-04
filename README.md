# Arina Global Sourcing Co. — Apparel Merchandising AI & Universal CAD Platform

An enterprise apparel sourcing, merchandising, universal CAD pattern making, polygon marker nesting, and FOB costing platform built with React, TypeScript, Vite, Express, and optional Python FastAPI CAD services.

## Project Structure

- `app-src/` — Main web application (React + TypeScript frontend + Express API server `server.ts`)
- `app-src/cad-backend/` — Optional Python FastAPI CAD geometry microservice (`main.py`)
- `app-src/tests/` — Automated Node test suites for CAD, marker consumption, Knit/Woven/Sweater formulas, product albums, and measurement parsing
- `Arina_Global_Sourcing_Website.html` — Standalone company website snapshot

## Core Modules

- **Public Buying House Website & Read-Only Product Albums (01–20):** Category showcase for buyers with strictly read-only 20-slot style presentation galleries synced via `/api/product-albums`.
- **Admin Product Album Manager:** Authenticated Admin-only dashboard to upload, bulk-upload, caption, replace, or delete up to 20 pictures per product category.
- **Universal AI Apparel CAD Studio:** Garment construction analysis, measurement extraction, parametric `mm` pattern blocks, multi-size grading, irregular polygon marker nesting, net vs. gross fabric consumption, and AAMA DXF / SVG / 1:1 PDF / Marker PDF / Excel / JSON exports.
- **Inquiry Consumption & Style-No. FOB Costing Automation:** Knit and Woven consumption follow the Universal AI Apparel CAD engine, Sweater uses gauge and panel yarn weights (`Lbs/Doz` & `KG/Doz`), and saved consumption reports automatically populate FOB Costing by **Style No.**
- **Merchandising Workflow:** Buyer Management, Style Library, Fabric & Yarn Libraries, Presentation Studio, Order Management, Bulk Fabric Requirement, Production Plan & T&A, Documents Repository, Inspection Reports, and Shipping Documents.

## Running Locally

### Prerequisites
- **Node.js 20+** and **npm**
- *(Optional)* Python 3.10+ for `app-src/cad-backend`

### Setup & Commands
```bash
cd app-src
npm install
```

Copy `app-src/.env.example` to `app-src/.env` if configuring server-side AI/provider keys (never commit `.env`).

```bash
# Start full-stack dev server (Express + Vite)
npm run dev

# TypeScript check
npm run lint

# Run automated tests
npm test

# Production frontend build
npm run build
```

### Optional Python CAD Backend
```bash
cd app-src
npm run cad:backend
npm run test:cad-python
```
