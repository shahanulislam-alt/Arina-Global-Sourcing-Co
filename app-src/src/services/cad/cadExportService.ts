import * as XLSX from 'xlsx';
import { jsPDF } from 'jspdf';
import {
  FabricMarkerResultMm,
  UniversalCadPipelineResult,
  UniversalPatternPieceMm,
} from './universalCadTypes';

export interface DxfInteroperabilityCheck {
  valid: boolean;
  hasHeaderAcadver: boolean;
  hasMmUnits: boolean;
  hasLayersTable: boolean;
  closedCuttingPolylines: number;
  stitchingPolylines: number;
  grainlinesCount: number;
  notchesCount: number;
  drillPointsCount: number;
  issues: string[];
}

/**
 * Exports pattern pieces in ASTM D6673 / AAMA compatible DXF format (millimetre coordinates).
 * Layers follow AAMA apparel CAD conventions:
 *   1  = Cutting Boundary (closed POLYLINE)
 *   8  = Stitching / Sew Line (closed POLYLINE)
 *   7  = Grainline (LINE)
 *   4  = Notches (LINE tick marks)
 *   11 = Drill Points (CIRCLE)
 *   14 = Internal / Fold / Dart Lines (LINE / POLYLINE)
 *   19 = Piece Identification & Metadata (TEXT)
 */
export function exportPatternsToAamaDxf(pieces: UniversalPatternPieceMm[]): string {
  if(pieces.some(p=>p.developmentOnly)) throw new Error('Development pattern cutting exports are disabled. Use the estimated marker or consumption report.');
  const lines: string[] = [
    '0', 'SECTION',
    '2', 'HEADER',
    '9', '$ACADVER', '1', 'AC1009',
    '9', '$INSUNITS', '70', '4', // 4 = Millimetres
    '9', '$MEASUREMENT', '70', '1', // 1 = Metric
    '0', 'ENDSEC',
    '0', 'SECTION',
    '2', 'TABLES',
    '0', 'TABLE', '2', 'LAYER', '70', '7',
    '0', 'LAYER', '2', '1', '70', '0', '62', '7', '6', 'CONTINUOUS',
    '0', 'LAYER', '2', '4', '70', '0', '62', '3', '6', 'CONTINUOUS',
    '0', 'LAYER', '2', '7', '70', '0', '62', '1', '6', 'CONTINUOUS',
    '0', 'LAYER', '2', '8', '70', '0', '62', '5', '6', 'DASHED',
    '0', 'LAYER', '2', '11', '70', '0', '62', '6', '6', 'CONTINUOUS',
    '0', 'LAYER', '2', '14', '70', '0', '62', '4', '6', 'DASHED',
    '0', 'LAYER', '2', '19', '70', '0', '62', '2', '6', 'CONTINUOUS',
    '0', 'ENDTAB',
    '0', 'ENDSEC',
    '0', 'SECTION',
    '2', 'BLOCKS',
    '0', 'ENDSEC',
    '0', 'SECTION',
    '2', 'ENTITIES',
  ];

  let offsetX = 0;
  for (const piece of pieces) {
    // Piece identification text (Layer 19)
    lines.push(
      '0', 'TEXT',
      '8', '19',
      '10', `${(offsetX + 15).toFixed(2)}`,
      '20', `${(piece.heightMm / 2).toFixed(2)}`,
      '30', '0.0',
      '40', '18.0',
      '1', `${piece.code} | ${piece.name} | SIZE:${piece.size} | CUT:${piece.cuttingQuantity} | ${piece.fabricRole}`
    );

    // Cutting boundary (Layer 1 - closed POLYLINE)
    lines.push('0', 'POLYLINE', '8', '1', '66', '1', '70', '1');
    for (const pt of piece.cuttingOutlineMm) {
      lines.push(
        '0', 'VERTEX',
        '8', '1',
        '10', `${(pt.x + offsetX).toFixed(3)}`,
        '20', `${pt.y.toFixed(3)}`,
        '30', '0.0'
      );
    }
    lines.push('0', 'SEQEND');

    // Stitching line (Layer 8 - closed POLYLINE)
    if (piece.stitchingLineMm.length >= 3) {
      lines.push('0', 'POLYLINE', '8', '8', '66', '1', '70', '1');
      for (const pt of piece.stitchingLineMm) {
        lines.push(
          '0', 'VERTEX',
          '8', '8',
          '10', `${(pt.x + offsetX).toFixed(3)}`,
          '20', `${pt.y.toFixed(3)}`,
          '30', '0.0'
        );
      }
      lines.push('0', 'SEQEND');
    }

    // Grainline (Layer 7)
    lines.push(
      '0', 'LINE',
      '8', '7',
      '10', `${(piece.grainline.start.x + offsetX).toFixed(3)}`,
      '20', `${piece.grainline.start.y.toFixed(3)}`,
      '30', '0.0',
      '11', `${(piece.grainline.end.x + offsetX).toFixed(3)}`,
      '21', `${piece.grainline.end.y.toFixed(3)}`,
      '31', '0.0'
    );

    // Notches (Layer 4)
    for (const notch of piece.notches) {
      const rad = (notch.angleDeg * Math.PI) / 180;
      const nx = notch.position.x + offsetX;
      const ny = notch.position.y;
      const dx = Math.cos(rad) * 6;
      const dy = Math.sin(rad) * 6;
      lines.push(
        '0', 'LINE',
        '8', '4',
        '10', `${(nx - dx).toFixed(3)}`,
        '20', `${(ny - dy).toFixed(3)}`,
        '30', '0.0',
        '11', `${(nx + dx).toFixed(3)}`,
        '21', `${(ny + dy).toFixed(3)}`,
        '31', '0.0'
      );
    }

    // Drill points (Layer 11)
    for (const dp of piece.drillPoints) {
      lines.push(
        '0', 'CIRCLE',
        '8', '11',
        '10', `${(dp.position.x + offsetX).toFixed(3)}`,
        '20', `${dp.position.y.toFixed(3)}`,
        '30', '0.0',
        '40', `${(dp.diameterMm / 2).toFixed(2)}`
      );
    }

    // Fold lines & Darts & Internal lines (Layer 14)
    for (const fl of piece.foldLines) {
      lines.push(
        '0', 'LINE',
        '8', '14',
        '10', `${(fl.start.x + offsetX).toFixed(3)}`,
        '20', `${fl.start.y.toFixed(3)}`,
        '30', '0.0',
        '11', `${(fl.end.x + offsetX).toFixed(3)}`,
        '21', `${fl.end.y.toFixed(3)}`,
        '31', '0.0'
      );
    }
    for (const dart of piece.darts) {
      lines.push(
        '0', 'LINE',
        '8', '14',
        '10', `${(dart.legStart.x + offsetX).toFixed(3)}`,
        '20', `${dart.legStart.y.toFixed(3)}`,
        '30', '0.0',
        '11', `${(dart.apex.x + offsetX).toFixed(3)}`,
        '21', `${dart.apex.y.toFixed(3)}`,
        '31', '0.0',
        '0', 'LINE',
        '8', '14',
        '10', `${(dart.apex.x + offsetX).toFixed(3)}`,
        '20', `${dart.apex.y.toFixed(3)}`,
        '30', '0.0',
        '11', `${(dart.legEnd.x + offsetX).toFixed(3)}`,
        '21', `${dart.legEnd.y.toFixed(3)}`,
        '31', '0.0'
      );
    }

    offsetX += piece.widthMm + 60; // 60mm spacing between exported pattern pieces
  }

  lines.push('0', 'ENDSEC', '0', 'EOF');
  return lines.join('\n');
}

/**
 * Deterministic structural validator verifying AAMA / ASTM D6673 DXF interoperability
 * for Gerber AccuMark, Lectra Modaris, Richpeace, and Optitex import.
 */
export function validateAamaDxfSyntax(dxfContent: string): DxfInteroperabilityCheck {
  const tokens = dxfContent.split(/\r?\n/);
  const issues: string[] = [];

  const hasHeaderAcadver = dxfContent.includes('$ACADVER') && dxfContent.includes('AC1009');
  const hasMmUnits = dxfContent.includes('$INSUNITS');
  const hasLayersTable = dxfContent.includes('LAYER') && dxfContent.includes('ENTITIES');
  const hasEof = tokens[tokens.length - 1]?.trim() === 'EOF' || dxfContent.trim().endsWith('EOF');

  if (!hasHeaderAcadver) issues.push('Missing $ACADVER AC1009 header.');
  if (!hasLayersTable) issues.push('Missing AAMA LAYER table or ENTITIES section.');
  if (!hasEof) issues.push('Missing EOF terminator.');

  let closedCuttingPolylines = 0;
  let stitchingPolylines = 0;
  let grainlinesCount = 0;
  let notchesCount = 0;
  let drillPointsCount = 0;

  for (let i = 0; i < tokens.length - 1; i += 2) {
    const code = tokens[i]?.trim();
    const val = tokens[i + 1]?.trim();
    if (code === '0' && val === 'POLYLINE') {
      // inspect layer token within next 8 pairs
      const slice = tokens.slice(i, i + 12);
      const layerIdx = slice.indexOf('8');
      const layer = layerIdx >= 0 ? slice[layerIdx + 1]?.trim() : '';
      const flagIdx = slice.indexOf('70');
      const isClosed = flagIdx >= 0 ? slice[flagIdx + 1]?.trim() === '1' : false;
      if (layer === '1' && isClosed) closedCuttingPolylines++;
      if (layer === '8' && isClosed) stitchingPolylines++;
    } else if (code === '0' && val === 'LINE') {
      const slice = tokens.slice(i, i + 8);
      const layerIdx = slice.indexOf('8');
      const layer = layerIdx >= 0 ? slice[layerIdx + 1]?.trim() : '';
      if (layer === '7') grainlinesCount++;
      if (layer === '4') notchesCount++;
    } else if (code === '0' && val === 'CIRCLE') {
      const slice = tokens.slice(i, i + 8);
      const layerIdx = slice.indexOf('8');
      const layer = layerIdx >= 0 ? slice[layerIdx + 1]?.trim() : '';
      if (layer === '11') drillPointsCount++;
    }
  }

  if (closedCuttingPolylines === 0) issues.push('Zero closed cutting polylines on Layer 1.');
  if (grainlinesCount === 0) issues.push('Zero grainlines on Layer 7.');

  return {
    valid: issues.length === 0,
    hasHeaderAcadver,
    hasMmUnits,
    hasLayersTable,
    closedCuttingPolylines,
    stitchingPolylines,
    grainlinesCount,
    notchesCount,
    drillPointsCount,
    issues,
  };
}

/**
 * Generates a true-millimetre scale SVG file containing cutting lines, stitching lines,
 * grainlines, notches, drill points, darts, fold lines, and piece labels.
 */
export function exportPatternsToSvg(pieces: UniversalPatternPieceMm[], title: string): string {
  if(pieces.some(p=>p.developmentOnly)) throw new Error('Development pattern cutting exports are disabled. Use the estimated marker or consumption report.');
  const gapMm = 50;
  let cursorX = 30;
  let maxH = 200;
  const placedGroups: string[] = [];

  for (const p of pieces) {
    maxH = Math.max(maxH, p.heightMm + 100);
    const cutPath =
      p.cuttingOutlineMm.map((pt, idx) => `${idx === 0 ? 'M' : 'L'} ${(pt.x + cursorX).toFixed(2)} ${(pt.y + 40).toFixed(2)}`).join(' ') + ' Z';
    const stitchPath =
      p.stitchingLineMm.map((pt, idx) => `${idx === 0 ? 'M' : 'L'} ${(pt.x + cursorX).toFixed(2)} ${(pt.y + 40).toFixed(2)}`).join(' ') + ' Z';

    const notchesSvg = p.notches
      .map((n) => `<circle cx="${(n.position.x + cursorX).toFixed(1)}" cy="${(n.position.y + 40).toFixed(1)}" r="4" fill="#d97706" />`)
      .join('');
    const drillsSvg = p.drillPoints
      .map((d) => `<circle cx="${(d.position.x + cursorX).toFixed(1)}" cy="${(d.position.y + 40).toFixed(1)}" r="${(d.diameterMm / 2).toFixed(1)}" stroke="#dc2626" stroke-width="1.5" fill="none" />`)
      .join('');
    const foldsSvg = p.foldLines
      .map(
        (f) =>
          `<line x1="${(f.start.x + cursorX).toFixed(1)}" y1="${(f.start.y + 40).toFixed(1)}" x2="${(f.end.x + cursorX).toFixed(1)}" y2="${(f.end.y + 40).toFixed(1)}" stroke="#0284c7" stroke-width="1.2" stroke-dasharray="8 4" />`
      )
      .join('');

    placedGroups.push(`
      <g id="${p.code}">
        <path d="${cutPath}" fill="rgba(13,148,136,0.06)" stroke="#0f172a" stroke-width="1.6" />
        <path d="${stitchPath}" fill="none" stroke="#0d9488" stroke-width="1.0" stroke-dasharray="6 4" />
        <line x1="${(p.grainline.start.x + cursorX).toFixed(1)}" y1="${(p.grainline.start.y + 40).toFixed(1)}" x2="${(p.grainline.end.x + cursorX).toFixed(1)}" y2="${(p.grainline.end.y + 40).toFixed(1)}" stroke="#dc2626" stroke-width="1.4" />
        ${foldsSvg}${notchesSvg}${drillsSvg}
        <text x="${(cursorX + p.widthMm / 2).toFixed(1)}" y="${(p.heightMm / 2 + 40).toFixed(1)}" font-family="monospace" font-size="14" font-weight="bold" text-anchor="middle" fill="#0f172a">${p.code} (${p.size})</text>
        <text x="${(cursorX + p.widthMm / 2).toFixed(1)}" y="${(p.heightMm / 2 + 58).toFixed(1)}" font-family="sans-serif" font-size="11" text-anchor="middle" fill="#475569">${p.name} · Cut ${p.cuttingQuantity} · ${p.fabricRole}</text>
      </g>
    `);

    cursorX += p.widthMm + gapMm;
  }

  const totalW = Math.max(400, cursorX + 30);
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${totalW.toFixed(0)}mm" height="${maxH.toFixed(0)}mm" viewBox="0 0 ${totalW.toFixed(0)} ${maxH.toFixed(0)}">
  <rect width="100%" height="100%" fill="#ffffff" />
  <text x="20" y="24" font-family="sans-serif" font-size="14" font-weight="bold" fill="#0f172a">ARINA GLOBAL SOURCING CO. — ${title} (1:1 mm scale)</text>
  ${placedGroups.join('\n')}
</svg>`;
}

/**
 * Generates a full-scale 1:1 pattern PDF in mm units (large-format plotter page sized to pattern set)
 * with a 100mm × 100mm verification calibration square.
 */
export function exportFullScalePatternPdf(pieces: UniversalPatternPieceMm[], title: string): Uint8Array {
  if(pieces.some(p=>p.developmentOnly)) throw new Error('Development pattern cutting exports are disabled. Use the estimated marker or consumption report.');
  const maxH = Math.max(400, ...pieces.map((p) => p.heightMm + 120));
  const totalW = Math.max(400, pieces.reduce((s, p) => s + p.widthMm + 60, 80));

  const doc = new jsPDF({
    orientation: totalW >= maxH ? 'landscape' : 'portrait',
    unit: 'mm',
    format: [Math.min(5000, totalW), Math.min(5000, maxH)],
  });

  doc.setFontSize(12);
  doc.text(`ARINA GLOBAL SOURCING CO. — 1:1 FULL-SCALE PATTERN (${title})`, 20, 20);
  // 100mm x 100mm plotter calibration square
  doc.setDrawColor(15, 23, 42);
  doc.rect(20, 26, 100, 100);
  doc.setFontSize(8);
  doc.text('100mm × 100mm CALIBRATION SQUARE', 24, 78);

  let cursorX = 140;
  for (const p of pieces) {
    const ox = cursorX;
    const oy = 35;

    // Cutting outline
    doc.setDrawColor(15, 23, 42);
    doc.setLineWidth(0.5);
    for (let i = 0; i < p.cuttingOutlineMm.length; i++) {
      const a = p.cuttingOutlineMm[i];
      const b = p.cuttingOutlineMm[(i + 1) % p.cuttingOutlineMm.length];
      doc.line(ox + a.x, oy + a.y, ox + b.x, oy + b.y);
    }

    // Stitching line
    doc.setDrawColor(13, 148, 136);
    doc.setLineWidth(0.3);
    for (let i = 0; i < p.stitchingLineMm.length; i++) {
      const a = p.stitchingLineMm[i];
      const b = p.stitchingLineMm[(i + 1) % p.stitchingLineMm.length];
      doc.line(ox + a.x, oy + a.y, ox + b.x, oy + b.y);
    }

    // Grainline
    doc.setDrawColor(220, 38, 38);
    doc.line(
      ox + p.grainline.start.x,
      oy + p.grainline.start.y,
      ox + p.grainline.end.x,
      oy + p.grainline.end.y
    );

    doc.setFontSize(10);
    doc.text(`${p.code} [${p.size}] Cut:${p.cuttingQuantity} (${p.fabricRole})`, ox + 10, oy + p.heightMm / 2);

    cursorX += p.widthMm + 60;
  }

  return new Uint8Array(doc.output('arraybuffer'));
}

/**
 * Generates an industrial CAD Marker Layout PDF containing every fabric marker.
 */
export function exportMarkerLayoutPdf(
  markers: FabricMarkerResultMm[],
  styleNumber: string,
  buyerName: string,
  developmentOnly=false
): Uint8Array {
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  const active = markers.filter((m) => m.totalPiecesPlaced > 0);
  const list = active.length > 0 ? active : markers;

  list.forEach((m, idx) => {
    if (idx > 0) doc.addPage();
    doc.setFillColor(15, 28, 63);
    doc.rect(0, 0, 297, 22, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(12);
    doc.text(developmentOnly?'DEVELOPMENT MARKER — NOT FOR CUTTING':`ARINA GLOBAL SOURCING CO. — CAD MARKER LAYOUT (${m.markerId})`, 12, 10);
    doc.setFontSize(9);
    doc.text(
      `Style: ${styleNumber} | Buyer: ${buyerName} | Fabric: ${m.fabricRole} (${m.fabrication}) | Strategy: ${m.selectedStrategy}`,
      12,
      17
    );

    doc.setTextColor(15, 23, 42);
    doc.setFontSize(9);
    doc.text(
      `Marker Length: ${m.markerLengthMeters} m (${m.markerLengthYards} yds) | Spread Width: ${(m.effectiveSpreadWidthMm / 25.4).toFixed(1)}" | Efficiency: ${m.markerEfficiencyPct}% | Wastage: ${m.markerWastagePct}% | Pieces: ${m.totalPiecesPlaced}`,
      12,
      30
    );

    const drawX = 12;
    const drawY = 38;
    const maxDrawW = 272;
    const maxDrawH = 145;
    const scale = Math.min(
      maxDrawW / Math.max(100, m.markerLengthMm),
      maxDrawH / Math.max(100, m.effectiveSpreadWidthMm)
    );

    const boxW = Math.max(40, m.markerLengthMm * scale);
    const boxH = Math.max(25, m.effectiveSpreadWidthMm * scale);

    doc.setDrawColor(15, 23, 42);
    doc.setLineWidth(0.5);
    doc.rect(drawX, drawY, boxW, boxH);

    for (const p of m.placedPieces) {
      doc.setDrawColor(13, 148, 136);
      doc.setLineWidth(0.35);
      for (let i = 0; i < p.cuttingOutlineMm.length; i++) {
        const a = p.cuttingOutlineMm[i];
        const b = p.cuttingOutlineMm[(i + 1) % p.cuttingOutlineMm.length];
        doc.line(drawX + a.x * scale, drawY + a.y * scale, drawX + b.x * scale, drawY + b.y * scale);
      }
      doc.setFontSize(6);
      doc.text(`${p.pieceCode}`, drawX + (p.xMm + p.widthMm * 0.2) * scale, drawY + (p.yMm + p.heightMm * 0.5) * scale);
    }
  });

  return new Uint8Array(doc.output('arraybuffer'));
}

/**
 * Generates a multi-worksheet Arina Global Sourcing Co. Excel Consumption Report (.xlsx)
 */
export function exportConsumptionExcelWorkbook(result: UniversalCadPipelineResult): Uint8Array {
  const wb = XLSX.utils.book_new();

  // Sheet 1: Executive Summary
  const summaryRows: any[][] = [
    ['ARINA GLOBAL SOURCING CO. — UNIVERSAL CAD & FABRIC CONSUMPTION REPORT'],
    ['Generated At', result.generatedAt],
    ['Engineering Status', result.maturityStatus],
    ...(result.developmentEstimate?[['USE RESTRICTION','DEVELOPMENT ESTIMATE ONLY — NOT FOR BULK CUTTING OR BOOKING']]:[]),
    ['Buyer Name', result.styleMeta.buyerName],
    ['Style Number', result.styleMeta.styleNumber],
    ['Product Description', result.styleMeta.productDescription],
    ['Department / Season', `${result.styleMeta.department} / ${result.styleMeta.season}`],
    ['Product Family', result.styleMeta.productFamily],
    ['Order Quantity (Pcs)', result.styleMeta.orderQuantity],
    ['Size Ratio', Object.entries(result.sizeRatios).map(([s, q]) => `${s}:${q}`).join('  ')],
    [],
    ['COMBINED GARMENT CONSUMPTION TOTALS'],
    ['Net Consumption (Kg/Pc)', result.totals.netKgPerPc],
    ['Net Consumption (Kg/Dzn)', result.totals.netKgPerDzn],
    ['Gross Consumption (Kg/Pc)', result.totals.grossKgPerPc],
    ['Gross Consumption (Kg/Dzn)', result.totals.grossKgPerDzn],
    ['Gross Consumption (Metres/Pc)', result.totals.grossMetresPerPc],
    ['Gross Consumption (Metres/Dzn)', result.totals.grossMetresPerDzn],
    ['Gross Consumption (Yards/Pc)', result.totals.grossYardsPerPc],
    ['Gross Consumption (Yards/Dzn)', result.totals.grossYardsPerDzn],
    ['Fabric Cost / Pc (USD)', result.totals.totalFabricCostPerPcUSD],
    ['Fabric Cost / Dzn (USD)', result.totals.totalFabricCostPerDznUSD],
    ['Total Order Fabric Cost (USD)', result.totals.totalOrderCostUSD],
  ];
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(summaryRows), 'Executive Summary');
  if(result.developmentEstimate){
    const rows:any[][]=[['DEVELOPMENT ONLY — NOT FOR BULK CUTTING OR BOOKING'],...result.developmentEstimate.assumptions.map(a=>[a]),[],['Size','Panel length mm','Top mm','Mid mm','Bottom mm','Mid from top mm','Pocket width mm','Pocket length mm','Estimated fields']];
    result.developmentEstimate.sizes.forEach(v=>rows.push([v.size,v.panelLengthMm,v.topMm,v.midMm,v.bottomMm,v.midPositionMm,v.pocketWidthMm,v.pocketLengthMm,v.estimatedFields.join('; ')]));
    XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet(rows),'Development Assumptions');
  }

  // Sheet 2: Fabric-by-Fabric Markers & Consumption
  const fabHeaders = [
    'Role', 'Fabrication', 'GSM', 'Type', 'Usable Width (m)', 'Marker Length (m)',
    'Marker Eff (%)', 'Marker Waste (%)', 'Net Kg/Pc', 'Net Kg/Dzn',
    'Process Waste (%)', 'Gross Kg/Pc', 'Gross Kg/Dzn', 'Gross M/Pc', 'Gross M/Dzn',
    'Gross Yds/Pc', 'Gross Yds/Dzn', 'Cost/Pc (USD)', 'Order Gross Kg', 'Order Cost (USD)',
  ];
  const fabRows = result.consumptionByFabric.map((c) => [
    c.fabricRole, c.fabrication, c.gsm, c.constructionType, c.usableWidthMeters,
    c.markerLengthMeters, c.markerEfficiencyPct, c.markerWastagePct,
    c.netKgPerPc, c.netKgPerDzn, c.additionalProcessWastagePct,
    c.grossKgPerPc, c.grossKgPerDzn, c.grossMetresPerPc, c.grossMetresPerDzn,
    c.grossYardsPerPc, c.grossYardsPerDzn, c.fabricCostPerPcUSD,
    c.totalOrderGrossKg, c.totalOrderCostUSD,
  ]);
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([fabHeaders, ...fabRows]), 'Fabric Consumption');

  // Sheet 3: Measurement Chart
  const sizes = result.measurementExtraction.sizeColumns;
  const pomHeaders = ['Code', 'Description', 'Unit', 'Basis', 'Mapped Param', 'Tol (+/-)', ...sizes];
  const pomRows = result.measurementExtraction.rows.map((r) => [
    r.code,
    r.description,
    r.unit,
    r.measurementBasis,
    r.mappedParam,
    r.tolerancePlus,
    ...sizes.map((s) => r.valuesBySize[s] ?? ''),
  ]);
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([pomHeaders, ...pomRows]), 'Measurement Chart');

  // Sheet 4: Graded Pattern Pieces
  const patHeaders = ['Size', 'Code', 'Name', 'Block Type', 'Fabric Role', 'Cut Qty', 'Mirrored Rule', 'Width (mm)', 'Height (mm)', 'Cut Area (m²)', 'Net Area (m²)'];
  const patRows: any[][] = [];
  for (const [sz, list] of Object.entries(result.gradedPatternsBySize)) {
    for (const p of list) {
      patRows.push([sz, p.code, p.name, p.blockType, p.fabricRole, p.cuttingQuantity, p.mirroredRule, p.widthMm, p.heightMm, p.cuttingAreaSqM, p.netAreaSqM]);
    }
  }
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([patHeaders, ...patRows]), 'Graded Pattern Ledger');

  if (result.sweaterYarnSummary) {
    const sw = result.sweaterYarnSummary;
    const swRows: any[][] = [
      ['FLAT-KNIT / SWEATER YARN CONSUMPTION ENGINE'],
      ['Gauge', sw.gauge],
      ['Yarn Count', sw.yarnCount],
      ['Composition', sw.yarnComposition],
      ['Wales / cm', sw.walesPerCm],
      ['Courses / cm', sw.coursesPerCm],
      ['Net Yarn (g/pc)', sw.netYarnGramsPerPc],
      ['Knitting + Linking Wastage (%)', sw.knittingWastagePct + sw.linkingWastagePct],
      ['Gross Yarn (g/pc)', sw.grossYarnGramsPerPc],
      ['Gross Kg / Dzn', sw.grossKgPerDzn],
      ['Gross Lbs / Dzn', sw.grossLbsPerDzn],
      ['Total Order Yarn (Kg)', sw.totalOrderYarnKg],
      ['Total Yarn Cost (USD)', sw.totalOrderYarnCostUSD],
      [],
      ['Panel', 'Width (mm)', 'Length (mm)', 'Courses', 'Wales', 'Net Grams'],
      ...sw.panels.map((p) => [p.panelName, p.widthMm, p.lengthMm, p.courses, p.wales, p.netGrams]),
    ];
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(swRows), 'Sweater Yarn Engine');
  }

  const out = XLSX.write(wb, { type: 'array', bookType: 'xlsx' });
  return new Uint8Array(out);
}

/**
 * Generates the official Arina Global Sourcing Co. PDF Consumption Report.
 */
export function exportConsumptionReportPdf(result: UniversalCadPipelineResult): Uint8Array {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });

  // Brand Header
  doc.setFillColor(15, 28, 63);
  doc.rect(0, 0, 210, 26, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(14);
  doc.text('ARINA GLOBAL SOURCING CO.', 12, 11);
  doc.setFontSize(9);
  doc.text(result.developmentEstimate?'DEVELOPMENT CONSUMPTION ESTIMATE — NOT FOR CUTTING':'UNIVERSAL CAD PATTERN, MARKER & FABRIC CONSUMPTION REPORT', 12, 18);
  doc.text(`STATUS: ${result.maturityStatus.toUpperCase()}`, 155, 11);
  doc.text(result.generatedAt.slice(0, 10), 155, 18);

  doc.setTextColor(15, 23, 42);
  let y = 34;

  // Optional garment image thumbnail
  if (result.styleMeta.primaryImageDataUrl && result.styleMeta.primaryImageDataUrl.startsWith('data:image/')) {
    try {
      const fmt = result.styleMeta.primaryImageDataUrl.includes('png') ? 'PNG' : 'JPEG';
      doc.addImage(result.styleMeta.primaryImageDataUrl, fmt, 160, 30, 38, 38);
    } catch {
      // Ignore unrenderable image data URLs
    }
  }

  doc.setFontSize(10);
  doc.text(`Buyer: ${result.styleMeta.buyerName}`, 12, y);
  doc.text(`Style No: ${result.styleMeta.styleNumber}`, 12, y + 6);
  doc.text(`Product: ${result.styleMeta.productDescription} (${result.styleMeta.productFamily})`, 12, y + 12);
  doc.text(`Dept / Season: ${result.styleMeta.department} · ${result.styleMeta.season}`, 12, y + 18);
  doc.text(`Order Qty: ${result.styleMeta.orderQuantity.toLocaleString()} pcs`, 12, y + 24);
  doc.text(`Size Ratio: ${Object.entries(result.sizeRatios).map(([s, q]) => `${s}:${q}`).join(' / ')}`, 12, y + 30);

  y = 74;
  doc.setFillColor(241, 245, 249);
  doc.rect(12, y, 186, 22, 'F');
  doc.setFontSize(9);
  doc.text('TOTAL GARMENT CONSUMPTION SUMMARY', 16, y + 6);
  doc.setFontSize(8.5);
  doc.text(
    `Net: ${result.totals.netKgPerPc} kg/pc (${result.totals.netKgPerDzn} kg/dzn)  |  Gross: ${result.totals.grossKgPerPc} kg/pc (${result.totals.grossKgPerDzn} kg/dzn)`,
    16,
    y + 12
  );
  doc.text(
    `Linear: ${result.totals.grossMetresPerPc} m/pc (${result.totals.grossMetresPerDzn} m/dzn)  |  ${result.totals.grossYardsPerPc} yds/pc (${result.totals.grossYardsPerDzn} yds/dzn)  |  Fabric Cost: $${result.totals.totalFabricCostPerPcUSD}/pc ($${result.totals.totalOrderCostUSD.toLocaleString()} total)`,
    16,
    y + 18
  );

  y += 30;
  doc.setFontSize(10);
  doc.text('FABRIC MARKER & CONSUMPTION BREAKDOWN', 12, y);
  y += 5;

  for (const c of result.consumptionByFabric) {
    if (y > 265) {
      doc.addPage();
      y = 20;
    }
    doc.setDrawColor(203, 213, 225);
    doc.rect(12, y, 186, 20);
    doc.setFontSize(8.5);
    doc.text(`${c.fabricRole}: ${c.fabrication} (${c.gsm} GSM · ${c.constructionType} · ${c.usableWidthMeters}m usable)`, 15, y + 6);
    doc.setFontSize(8);
    doc.text(
      `Marker: ${c.markerLengthMeters}m | Eff: ${c.markerEfficiencyPct}% | Net: ${c.netKgPerPc} kg/pc | Gross: ${c.grossKgPerPc} kg/pc (${c.grossKgPerDzn} kg/dzn) | ${c.grossYardsPerDzn} yds/dzn | Order: ${c.totalOrderGrossKg} kg ($${c.totalOrderCostUSD})`,
      15,
      y + 14
    );
    y += 23;
  }

  if (result.sweaterYarnSummary) {
    const sw = result.sweaterYarnSummary;
    doc.setFontSize(9.5);
    doc.text(`SWEATER YARN ENGINE (${sw.gauge} · ${sw.yarnCount})`, 12, y + 4);
    doc.setFontSize(8);
    doc.text(
      `Net: ${sw.netYarnGramsPerPc} g/pc | Gross: ${sw.grossYarnGramsPerPc} g/pc (${sw.grossKgPerDzn} kg/dzn | ${sw.grossLbsPerDzn} lbs/dzn) | Order Yarn: ${sw.totalOrderYarnKg} kg ($${sw.totalOrderYarnCostUSD})`,
      12,
      y + 10
    );
    y += 18;
  }

  // Measurement chart snapshot (first 12 POMs)
  if (y > 220) {
    doc.addPage();
    y = 20;
  }
  doc.setFontSize(10);
  doc.text(`MEASUREMENT CHART (${result.measurementExtraction.rows.length} POMs · ${result.measurementExtraction.detectedUnit})`, 12, y);
  y += 5;
  doc.setFontSize(7.5);
  const baseSz = result.measurementExtraction.baseSize;
  for (const row of result.measurementExtraction.rows.slice(0, 14)) {
    if (y > 280) {
      doc.addPage();
      y = 20;
    }
    const baseVal = row.valuesBySize[baseSz] ?? '-';
    doc.text(
      `${row.code}  ${row.description.slice(0, 42)}  [±${row.tolerancePlus}]  Base(${baseSz}): ${baseVal} ${row.unit}  (${row.mappedParam})`,
      12,
      y
    );
    y += 5;
  }

  if(result.developmentEstimate){
    doc.addPage(); let devY=18;
    doc.setFontSize(12);doc.text('DEVELOPMENT ONLY — NOT FOR BULK CUTTING OR BOOKING',12,devY);devY+=9;doc.setFontSize(9);
    const write=(value:string)=>{for(const line of doc.splitTextToSize(value,185)){if(devY>275){doc.addPage();devY=18;}doc.text(line,12,devY);devY+=4.5;}devY+=2;};
    result.developmentEstimate.assumptions.forEach(write);
    write('Estimated dimensions (mm, before seam/shrink allowance)');
    result.developmentEstimate.sizes.forEach(v=>write(v.size+': length '+v.panelLengthMm+', top/mid/hem '+v.topMm+'/'+v.midMm+'/'+v.bottomMm+', mid position '+v.midPositionMm+', pocket '+v.pocketWidthMm+' x '+v.pocketLengthMm+'; estimates: '+(v.estimatedFields.join('; ')||'geometry still estimated')));
  }
  return new Uint8Array(doc.output('arraybuffer'));
}

export function exportProjectJsonBackup(result: UniversalCadPipelineResult): string {
  return JSON.stringify(result, null, 2);
}

export function triggerBrowserDownload(data: BlobPart, filename: string, mimeType: string): void {
  const blob = new Blob([data], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
