// src/services/pdfExportService.ts
// Bulletproof A4 Landscape PDF export fixing Tailwind v4 oklch() errors in html2pdf/html2canvas

declare global {
  interface Window {
    html2pdf: any;
    jspdf?: any;
    jsPDF?: any;
    exportPresentationToPDF?: (options?: ExportPdfOptions) => Promise<void>;
  }
}

export interface ExportPdfOptions {
  filename?: string;
  elementId?: string;
  marginMm?: number;
}

let colorCanvasCtx: CanvasRenderingContext2D | null = null;

function getColorCtx(): CanvasRenderingContext2D | null {
  if (typeof document === 'undefined') return null;
  if (!colorCanvasCtx) {
    const canvas = document.createElement('canvas');
    canvas.width = 1;
    canvas.height = 1;
    colorCanvasCtx = canvas.getContext('2d', { willReadFrequently: true });
  }
  return colorCanvasCtx;
}

export function sanitizeColor(colorStr: string): string {
  if (!colorStr) return '#000000';
  if (!colorStr.includes('oklch') && !colorStr.includes('oklab') && !colorStr.includes('color-mix')) {
    return colorStr;
  }
  const ctx = getColorCtx();
  if (!ctx) return '#111827';
  try {
    ctx.fillStyle = '#000000';
    ctx.fillStyle = colorStr;
    const computed = ctx.fillStyle;
    if (computed && !computed.includes('oklch')) {
      return computed;
    }
  } catch (e) {
    // Canvas failed to parse
  }
  return '#111827';
}

export function prepareClonedDocumentForCanvas(clonedDoc: Document): void {
  try {
    // Remove style and link tags that may contain Tailwind v4 oklch rules
    const styleTags = Array.from(clonedDoc.querySelectorAll('style, link[rel="stylesheet"]'));
    styleTags.forEach((el) => el.remove());

    // Inject a clean, self-contained stylesheet with zero oklch
    const cleanStyle = clonedDoc.createElement('style');
    cleanStyle.id = 'pdf-clean-print-styles';
    cleanStyle.textContent = `
      *, *::before, *::after { box-sizing: border-box; }
      body, html { margin: 0; padding: 0; background: #ffffff !important; color: #111827 !important; font-family: system-ui, -apple-system, sans-serif; }
      [id^="slide-page-"], .presentation-slide { width: 1122px !important; min-height: 793px !important; background: #ffffff !important; color: #111827 !important; page-break-after: always; position: relative; margin-bottom: 20px; }
      img { max-width: 100%; height: auto; }
    `;
    clonedDoc.head.appendChild(cleanStyle);

    // Recursively sanitize inline styles on all cloned nodes
    const allNodes = clonedDoc.querySelectorAll('*');
    allNodes.forEach((node: any) => {
      if (node.style) {
        for (let i = 0; i < node.style.length; i++) {
          const prop = node.style[i];
          const val = node.style.getPropertyValue(prop);
          if (val && (val.includes('oklch') || val.includes('oklab') || val.includes('color-mix'))) {
            node.style.setProperty(prop, sanitizeColor(val), 'important');
          }
        }
      }
    });
  } catch (err) {
    console.warn('[pdfExportService] Cloned document preparation warning:', err);
  }
}

export async function exportPresentationToPDF(options: ExportPdfOptions = {}): Promise<void> {
  const {
    filename = 'Arina_Global_Buyer_Proposal.pdf',
    elementId = 'presentation-deck-container',
  } = options;

  const targetElement = document.getElementById(elementId) || document.querySelector('[data-presentation-deck]');
  if (!targetElement) {
    const errorMsg = `Export target #${elementId} not found in DOM.`;
    console.error('[pdfExportService]', errorMsg);
    throw new Error(errorMsg);
  }

  // Ensure html2pdf is available
  if (typeof window === 'undefined' || !window.html2pdf) {
    const errorMsg = 'html2pdf library is not loaded. Please verify index.html script tag.';
    console.error('[pdfExportService]', errorMsg);
    throw new Error(errorMsg);
  }

  const exportOpts = {
    margin: [0, 0, 0, 0],
    filename,
    image: { type: 'jpeg', quality: 0.98 },
    html2canvas: {
      scale: 2,
      useCORS: true,
      allowTaint: true,
      logging: false,
      onclone: (clonedDoc: Document) => {
        prepareClonedDocumentForCanvas(clonedDoc);
      },
    },
    jsPDF: {
      unit: 'mm',
      format: 'a4',
      orientation: 'landscape',
      compress: true,
    },
    pagebreak: {
      mode: ['avoid-all', 'css', 'legacy'],
      before: '[id^="slide-page-"], .presentation-slide',
    },
  };

  try {
    await window.html2pdf().set(exportOpts).from(targetElement).save();
    console.log('[pdfExportService] Successfully exported presentation PDF:', filename);
  } catch (err: any) {
    console.error('[pdfExportService] Export failed:', err);
    throw err;
  }
}