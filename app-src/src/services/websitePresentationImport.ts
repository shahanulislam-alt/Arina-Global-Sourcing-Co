// Local conversion: only flattened, approved slide images leave the administrator's browser.
export interface WebsitePresentationSlide { title: string; imageUrl: string }
export const MAX_PRESENTATION_FILE_BYTES = 25 * 1024 * 1024;
export const MAX_WEBSITE_SLIDE_BYTES = 200 * 1024;

function encodeCanvas(canvas: HTMLCanvasElement): string {
  for (let size = 0; size < 5; size++) {
    for (const quality of [0.9, 0.8, 0.68, 0.55]) {
      const url = canvas.toDataURL('image/jpeg', quality);
      if (url.startsWith('data:image/jpeg;base64,') && Math.ceil((url.length - 23) * 3 / 4) <= MAX_WEBSITE_SLIDE_BYTES) return url;
    }
    const next = document.createElement('canvas');
    next.width = Math.max(1, Math.round(canvas.width * 0.8));
    next.height = Math.max(1, Math.round(canvas.height * 0.8));
    const ctx = next.getContext('2d');
    if (!ctx) throw new Error('Canvas not available.');
    ctx.drawImage(canvas, 0, 0, next.width, next.height);
    canvas = next;
  }
  throw new Error('Slide could not be compressed to 200 KB.');
}

function makeCanvas(width: number, height: number): HTMLCanvasElement {
  if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) throw new Error('Invalid slide size.');
  const scale = Math.min(1, 1600 / Math.max(width, height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(width * scale));
  canvas.height = Math.max(1, Math.round(height * scale));
  return canvas;
}

async function renderPdf(file: File, capacity: number): Promise<string[]> {
  const pdfjs: any = await import('pdfjs-dist');
  const workerUrl = await import('pdfjs-dist/build/pdf.worker.min.mjs?url');
  pdfjs.GlobalWorkerOptions.workerSrc = workerUrl.default;
  const task = pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()), isEvalSupported: false });
  try {
    const pdf = await task.promise;
    if (pdf.numPages > capacity) throw new Error('PDF contains ' + pdf.numPages + ' pages but only ' + capacity + ' homepage slots are free.');
    const images: string[] = [];
    for (let pageNo = 1; pageNo <= pdf.numPages; pageNo++) {
      const page = await pdf.getPage(pageNo);
      const original = page.getViewport({ scale: 1 });
      const viewport = page.getViewport({ scale: 1600 / Math.max(original.width, original.height) });
      const canvas = makeCanvas(viewport.width, viewport.height);
      const context = canvas.getContext('2d');
      if (!context) throw new Error('Canvas not available.');
      await page.render({ canvas, canvasContext: context, viewport, background: '#ffffff' }).promise;
      images.push(encodeCanvas(canvas));
      page.cleanup();
      canvas.width = canvas.height = 1;
    }
    return images;
  } finally {
    await task.destroy();
  }
}

const P = 'http://schemas.openxmlformats.org/presentationml/2006/main';
const A = 'http://schemas.openxmlformats.org/drawingml/2006/main';
const R = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';

function parseXml(source: string): Document {
  if (/<!DOCTYPE|<!ENTITY/i.test(source)) throw new Error('Unsupported XML in PowerPoint.');
  const doc = new DOMParser().parseFromString(source, 'application/xml');
  if (doc.getElementsByTagName('parsererror').length) throw new Error('Invalid PowerPoint XML.');
  return doc;
}
function first(parent: Document | Element, ns: string, name: string): Element | undefined {
  return parent.getElementsByTagNameNS(ns, name)[0];
}
function resolvePart(base: string, target: string): string {
  if (!target || /[\\:?#]/.test(target)) throw new Error('External or invalid PowerPoint resource.');
  const parts = target.startsWith('/') ? [] : base.split('/').slice(0, -1);
  for (const part of target.split('/')) {
    if (!part || part === '.') continue;
    if (part === '..') { if (!parts.length) throw new Error('Invalid PowerPoint resource path.'); parts.pop(); }
    else parts.push(part);
  }
  if (parts[0] !== 'ppt') throw new Error('Invalid PowerPoint resource path.');
  return parts.join('/');
}
function relation(doc: Document, id: string): string {
  const rel = Array.from(doc.getElementsByTagNameNS('*', 'Relationship')).find(e => e.getAttribute('Id') === id);
  if (!rel || rel.getAttribute('TargetMode') === 'External') throw new Error('Missing or external PowerPoint resource.');
  return rel.getAttribute('Target') || '';
}
function relPath(part: string): string {
  const i = part.lastIndexOf('/');
  return part.slice(0, i + 1) + '_rels/' + part.slice(i + 1) + '.rels';
}

async function renderImagePptx(file: File, capacity: number): Promise<string[]> {
  const { default: JSZip } = await import('jszip');
  const zip = await JSZip.loadAsync(await file.arrayBuffer());
  async function xml(part: string) {
    const entry = zip.file(part);
    if (!entry) throw new Error('Missing PowerPoint part: ' + part);
    const value = await entry.async('string');
    if (value.length > 2_000_000) throw new Error('PowerPoint XML exceeds the supported size.');
    return parseXml(value);
  }
  const presentation = await xml('ppt/presentation.xml');
  const relationships = await xml('ppt/_rels/presentation.xml.rels');
  const slideList = first(presentation, P, 'sldIdLst');
  const ids = slideList ? Array.from(slideList.getElementsByTagNameNS(P, 'sldId')) : [];
  const size = first(presentation, P, 'sldSz');
  const width = Number(size?.getAttribute('cx')), height = Number(size?.getAttribute('cy'));
  if (!ids.length || !width || !height) throw new Error('PowerPoint has no supported slides.');
  if (ids.length > capacity) throw new Error('PowerPoint contains ' + ids.length + ' slides but only ' + capacity + ' homepage slots are free.');
  const images: string[] = [];
  const unsupported = (i: number) => new Error('PowerPoint slide ' + (i + 1) + ' is not a flattened full-slide picture. Export the complete deck as PDF and upload that PDF for an accurate display.');
  for (let i = 0; i < ids.length; i++) {
    const part = resolvePart('ppt/presentation.xml', relation(relationships, ids[i].getAttributeNS(R, 'id') || ''));
    const slide = await xml(part);
    const tree = first(slide, P, 'spTree');
    const visible = Array.from(tree?.children || []).filter(e => !['nvGrpSpPr', 'grpSpPr'].includes(e.localName));
    if (visible.length !== 1 || visible[0].namespaceURI !== P || visible[0].localName !== 'pic') throw unsupported(i);
    const pic = visible[0];
    const transform = first(pic, A, 'xfrm');
    const off = transform && first(transform, A, 'off'), ext = transform && first(transform, A, 'ext');
    if (!transform || !off || !ext || Number(off.getAttribute('x')) !== 0 || Number(off.getAttribute('y')) !== 0 ||
      Number(ext.getAttribute('cx')) !== width || Number(ext.getAttribute('cy')) !== height ||
      ['rot','flipH','flipV'].some(k => transform.hasAttribute(k) && !['0','false'].includes(transform.getAttribute(k) || ''))) throw unsupported(i);
    const crop = first(pic, A, 'srcRect');
    if (crop && Array.from(crop.attributes).some(attr => Number(attr.value) !== 0)) throw unsupported(i);
    if (first(pic,A,'effectLst')?.children.length || first(pic,A,'effectDag') || first(pic,A,'custGeom')) throw unsupported(i);
    const geometry = first(pic,A,'prstGeom');
    if (geometry && geometry.getAttribute('prst') !== 'rect') throw unsupported(i);
    const blip = first(pic, A, 'blip');
    if (!blip || blip.children.length > 0 || blip.hasAttributeNS(R, 'link')) throw unsupported(i);
    const embed = blip.getAttributeNS(R, 'embed');
    if (!embed) throw unsupported(i);
    const media = resolvePart(part, relation(await xml(relPath(part)), embed));
    const extName = media.split('.').pop()?.toLowerCase();
    if (!['jpg','jpeg','png','webp'].includes(extName || '')) throw unsupported(i);
    const entry = zip.file(media);
    if (!entry) throw unsupported(i);
    const bytes = await entry.async('uint8array');
    if (bytes.length > MAX_PRESENTATION_FILE_BYTES) throw new Error('Embedded slide picture exceeds 25 MB.');
    const mime = extName === 'jpg' || extName === 'jpeg' ? 'image/jpeg' : 'image/' + extName;
    const blob = new Blob([new Uint8Array(bytes)], { type: mime });
    const bitmap = await createImageBitmap(blob);
    try {
      const canvas = makeCanvas(1600 * width / Math.max(width,height), 1600 * height / Math.max(width,height));
      const context = canvas.getContext('2d');
      if (!context) throw new Error('Canvas not available.');
      context.fillStyle = '#ffffff';
      context.fillRect(0, 0, canvas.width, canvas.height);
      context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      images.push(encodeCanvas(canvas));
    } finally { bitmap.close(); }
  }
  return images;
}

export async function importWebsitePresentation(file: File, capacity: number): Promise<WebsitePresentationSlide[]> {
  if (!Number.isInteger(capacity) || capacity < 1 || capacity > 20) throw new Error('No free homepage slots (maximum 20).');
  if (!file.size || file.size > MAX_PRESENTATION_FILE_BYTES) throw new Error('Choose a nonempty presentation of up to 25 MB.');
  const ext = file.name.split('.').pop()?.toLowerCase();
  if (ext !== 'pdf' && ext !== 'pptx') throw new Error('Select a PDF or PPTX file.');
  const images = ext === 'pdf' ? await renderPdf(file, capacity) : await renderImagePptx(file, capacity);
  const title = file.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim().slice(0, 110) || 'Presentation';
  return images.map((imageUrl, i) => ({ title: title + ' — ' + (i + 1) + '/' + images.length, imageUrl }));
}
