import { verifyAdmin, type AccessConfig } from './accessAuth';

interface KVNamespaceBinding {
  get(key: string, type?: 'text'): Promise<string | null>;
  get<T = unknown>(key: string, type: 'json'): Promise<T | null>;
  put(key: string, value: string): Promise<void>;
  delete(key: string): Promise<void>;
}

interface AssetsFetcher {
  fetch(request: Request): Promise<Response>;
}

export interface WorkerEnv extends AccessConfig {
  ASSETS: AssetsFetcher;
  ARINA_KV: KVNamespaceBinding;
  NODE_ENV?: string;
  GEMINI_API_KEY?: string;
  OPENAI_API_KEY?: string;
  CAD_SERVICE_URL?: string;
}

interface ProductAlbumSlotRecord {
  slotNumber: string;
  title: string;
  imageUrl: string | null;
  isCustomUpload?: boolean;
}

interface AlbumMeta {
  updatedAt: string;
  updatedBy?: string;
  categories: string[];
}

interface InquiryRecord {
  id: string;
  createdAt: string;
  contactName: string;
  companyName: string;
  email: string;
  phone: string;
  targetMarket: string;
  productCategory: string;
  requestType: string;
  estimatedQuantity: string;
  targetSeason: string;
  targetFob?: string;
  notes: string;
  source: string;
  status: string;
}

const SAFE_ID_REGEX = /^[a-zA-Z0-9_-]{1,80}$/;
const ALBUM_META_KEY = 'product_albums:meta';
const WORKSPACE_STATE_KEY = 'workspace_state:v1';
const INQUIRIES_KEY = 'inquiries:list:v1';

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });
}

function isMerchandisingSyncKey(key: string): boolean {
  if (!key.startsWith('arina_')) return false;
  if (key.startsWith('arina_vault_')) return false;
  if (key === 'arina_sync_last_at') return false;
  return true;
}

function isValidEmail(val: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val);
}

async function handleApiRequest(request: Request, env: WorkerEnv): Promise<Response> {
  const url = new URL(request.url);
  const path = url.pathname;
  const method = request.method.toUpperCase();

  if (path === '/api/health') {
    return jsonResponse({
      ok: true,
      service: 'arina-global-sourcing-worker',
      runtime: 'cloudflare-workers',
      timestamp: new Date().toISOString(),
    });
  }

  // Only the catalogue, public inquiry submission and health endpoint are public.
  const publicRoute = (path === '/api/product-albums' && method === 'GET') ||
    (path === '/api/inquiries' && method === 'POST');
  let adminEmail: string | null = null;
  if (!publicRoute) {
    adminEmail = await verifyAdmin(request, env);
    if (!adminEmail) return jsonResponse({ error: 'Administrator authentication required.' }, 403);
    if (!['GET', 'HEAD', 'OPTIONS'].includes(method)) {
      const origin = request.headers.get('Origin');
      if (origin && origin !== url.origin) return jsonResponse({ error: 'Cross-origin write denied.' }, 403);
    }
  }
  if (path === '/api/auth/session' && method === 'GET') {
    return jsonResponse({ email: adminEmail, role: 'Administrator' });
  }
  if (path === '/api/auth/login' && method === 'GET') {
    return new Response(null, { status: 302, headers: { Location: '/?portal=1', 'Cache-Control': 'no-store' } });
  }

  // -----------------------------------------------------------
  // Product Albums (Admin-only PUT, Public GET, 20 slots/cat)
  // -----------------------------------------------------------
  if (path === '/api/product-albums' && method === 'GET') {
    const meta = (await env.ARINA_KV.get<AlbumMeta>(ALBUM_META_KEY, 'json')) || {
      updatedAt: '',
      categories: [],
    };
    const albums: Record<string, ProductAlbumSlotRecord[]> = {};
    for (const catId of meta.categories || []) {
      if (!SAFE_ID_REGEX.test(catId)) continue;
      const catSlots = await env.ARINA_KV.get<ProductAlbumSlotRecord[]>(
        `product_albums:cat:${catId}`,
        'json'
      );
      if (Array.isArray(catSlots)) {
        albums[catId] = catSlots;
      }
    }
    return jsonResponse({
      updatedAt: meta.updatedAt || '',
      albums,
    });
  }

  const albumMatch = path.match(/^\/api\/product-albums\/([^/]+)$/);
  if (albumMatch && method === 'PUT') {
    const categoryId = decodeURIComponent(albumMatch[1] || '');
    if (!SAFE_ID_REGEX.test(categoryId)) {
      return jsonResponse({ error: 'Invalid product category id.' }, 400);
    }

    if (!adminEmail) return jsonResponse({ error: 'Administrator authentication required.' }, 403);

    const body = (await request.json().catch(() => null)) as { slots?: unknown } | null;
    const rawSlots = body?.slots;
    if (!Array.isArray(rawSlots)) {
      return jsonResponse({ error: 'Expected slots array in request body.' }, 400);
    }

    const hasSlotNumbers = rawSlots.some(
      (s) => Boolean(s && typeof s === 'object' && (s as ProductAlbumSlotRecord).slotNumber)
    );

    const sanitizedSlots: ProductAlbumSlotRecord[] = Array.from({ length: 20 }, (_, idx) => {
      const slotNumber = String(idx + 1).padStart(2, '0');
      const match = hasSlotNumbers
        ? rawSlots.find(
            (s) =>
              s && typeof s === 'object' && (s as ProductAlbumSlotRecord).slotNumber === slotNumber
          )
        : rawSlots[idx];
      const obj = match && typeof match === 'object' ? (match as Record<string, unknown>) : {};
      const title =
        typeof obj.title === 'string' && obj.title.trim()
          ? obj.title.trim().slice(0, 140)
          : `Picture ${slotNumber}`;
      const imageUrl =
        typeof obj.imageUrl === 'string' && obj.imageUrl.trim() ? obj.imageUrl.trim() : null;

      return {
        slotNumber,
        title,
        imageUrl,
        isCustomUpload: Boolean(obj.isCustomUpload),
      };
    });

    const updatedAt = new Date().toISOString();
    const existingMeta = (await env.ARINA_KV.get<AlbumMeta>(ALBUM_META_KEY, 'json')) || {
      updatedAt: '',
      categories: [],
    };
    const nextCategories = Array.from(new Set([...(existingMeta.categories || []), categoryId]));

    await env.ARINA_KV.put(`product_albums:cat:${categoryId}`, JSON.stringify(sanitizedSlots));
    await env.ARINA_KV.put(
      ALBUM_META_KEY,
      JSON.stringify({
        updatedAt,
        updatedBy: adminEmail,
        categories: nextCategories,
      } satisfies AlbumMeta)
    );

    console.log(
      JSON.stringify({
        event: 'product_album_updated',
        categoryId,
        adminEmail,
        populatedCount: sanitizedSlots.filter((s) => Boolean(s.imageUrl)).length,
      })
    );

    return jsonResponse({
      ok: true,
      categoryId,
      updatedAt,
      updatedBy: adminEmail,
      slots: sanitizedSlots,
    });
  }

  // -----------------------------------------------------------
  // Workspace Sync State
  // -----------------------------------------------------------
  if (path === '/api/workspace-state') {
    if (method === 'GET') {
      const store = (await env.ARINA_KV.get<{
        updatedAt: string;
        records: Record<string, string>;
      }>(WORKSPACE_STATE_KEY, 'json')) || { updatedAt: '', records: {} };
      return jsonResponse(store);
    }

    if (method === 'PUT') {
      const body = (await request.json().catch(() => null)) as { records?: unknown } | null;
      const incoming = body?.records;
      if (!incoming || typeof incoming !== 'object' || Array.isArray(incoming)) {
        return jsonResponse({ error: 'Invalid records payload.' }, 400);
      }

      const existing = (await env.ARINA_KV.get<{
        updatedAt: string;
        records: Record<string, string>;
      }>(WORKSPACE_STATE_KEY, 'json')) || { updatedAt: '', records: {} };
      const merged: Record<string, string> = { ...(existing.records || {}) };

      for (const [key, value] of Object.entries(incoming as Record<string, unknown>)) {
        if (!isMerchandisingSyncKey(key)) continue;
        if (value === null || value === undefined) {
          delete merged[key];
        } else if (typeof value === 'string') {
          merged[key] = value;
        }
      }

      const updatedAt = new Date().toISOString();
      await env.ARINA_KV.put(WORKSPACE_STATE_KEY, JSON.stringify({ updatedAt, records: merged }));

      return jsonResponse({
        ok: true,
        updatedAt,
        keyCount: Object.keys(merged).length,
      });
    }

    if (method === 'DELETE') {
      const updatedAt = new Date().toISOString();
      await env.ARINA_KV.put(WORKSPACE_STATE_KEY, JSON.stringify({ updatedAt, records: {} }));
      return jsonResponse({ ok: true, updatedAt });
    }
  }

  // -----------------------------------------------------------
  // Buyer Sourcing Inquiries
  // -----------------------------------------------------------
  if (path === '/api/inquiries') {
    const existing = (await env.ARINA_KV.get<InquiryRecord[]>(INQUIRIES_KEY, 'json')) || [];
    if (method === 'GET') {
      return jsonResponse({ inquiries: existing });
    }
    if (method === 'POST') {
      const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
      const contactName = String(body.contactName || '').trim();
      const email = String(body.email || '').trim();
      if (!contactName || !isValidEmail(email) || contactName.length > 200 || email.length > 254) {
        return jsonResponse({ error: 'A contact name and valid email are required.' }, 400);
      }

      const record: InquiryRecord = {
        id: `INQ-${crypto.randomUUID().slice(0, 8).toUpperCase()}`,
        createdAt: new Date().toISOString(),
        contactName,
        companyName: String(body.companyName || '').trim() || 'Independent Buyer',
        email,
        phone: String(body.phone || '').trim(),
        targetMarket: String(body.targetMarket || 'UK / EU').trim(),
        productCategory: String(body.productCategory || 'Jersey & Knits').trim(),
        requestType: String(body.requestType || 'FOB Quotation').trim(),
        estimatedQuantity: String(body.estimatedQuantity || 'TBD').trim(),
        targetSeason: String(body.targetSeason || 'SS28').trim(),
        targetFob: String(body.targetFob || '').trim(),
        notes: String(body.notes || '').trim(),
        source: String(body.source || 'Arina Public Website').trim(),
        status: 'New Lead',
      };

      const updated = [record, ...existing].slice(0, 500);
      await env.ARINA_KV.put(INQUIRIES_KEY, JSON.stringify(updated));

      return jsonResponse(
        {
          inquiry: record,
          message: 'Sourcing brief received by Arina Global Sourcing Co. merchandising desk.',
        },
        201
      );
    }
  }

  // -----------------------------------------------------------
  // Presentations Store (Binary/Base64 JSON in KV)
  // -----------------------------------------------------------
  const presMatch = path.match(/^\/api\/presentations\/([^/]+)$/);
  if (presMatch) {
    const id = decodeURIComponent(presMatch[1] || '');
    if (!SAFE_ID_REGEX.test(id)) {
      return jsonResponse({ error: 'Invalid presentation ID.' }, 400);
    }
    const kvKey = `presentation:${id}`;
    if (method === 'GET') {
      const raw = await env.ARINA_KV.get(kvKey, 'text');
      if (!raw) return jsonResponse({ error: 'Presentation file not found.' }, 404);
      const parsed = JSON.parse(raw) as { dataBase64: string; contentType?: string; fileName?: string };
      const bin = Uint8Array.from(atob(parsed.dataBase64), (c) => c.charCodeAt(0));
      return new Response(bin, {
        status: 200,
        headers: {
          'Content-Type': parsed.contentType || 'application/octet-stream',
          'Content-Disposition': `attachment; filename="${parsed.fileName || id}"`,
        },
      });
    }
    if (method === 'PUT') {
      const maxBytes = 15 * 1024 * 1024;
      if (Number(request.headers.get('Content-Length')) > maxBytes) return jsonResponse({ error: 'Presentation exceeds 15 MiB.' }, 413);
      const bytes = new Uint8Array(await request.arrayBuffer());
      if (bytes.length > maxBytes) return jsonResponse({ error: 'Presentation exceeds 15 MiB.' }, 413);
      let binary = '';
      const chunk = 0x8000;
      for (let i = 0; i < bytes.length; i += chunk) {
        binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
      }
      const dataBase64 = btoa(binary);
      const contentType = request.headers.get('content-type') || 'application/octet-stream';
      const fileName = decodeURIComponent(request.headers.get('x-file-name') || `${id}.bin`);
      await env.ARINA_KV.put(kvKey, JSON.stringify({ dataBase64, contentType, fileName }));
      return jsonResponse({ ok: true, id, sizeBytes: bytes.length });
    }
    if (method === 'DELETE') {
      await env.ARINA_KV.delete(kvKey);
      return jsonResponse({ ok: true });
    }
  }

  // -----------------------------------------------------------
  // Providers & CAD Status Endpoints
  // -----------------------------------------------------------
  if (path === '/api/providers/status') {
    const geminiKey = request.headers.get('x-gemini-api-key') || env.GEMINI_API_KEY || '';
    const openaiKey = request.headers.get('x-openai-api-key') || env.OPENAI_API_KEY || '';
    return jsonResponse({
      activeProvider: geminiKey ? 'gemini' : openaiKey ? 'openai' : 'none',
      gemini: { connected: Boolean(geminiKey), model: 'gemini-2.5-flash' },
      openai: { connected: Boolean(openaiKey), model: 'gpt-4.1-mini' },
      runtime: 'cloudflare-workers',
    });
  }

  if (path === '/api/gemini/status') {
    const hasKey = Boolean(request.headers.get('x-gemini-api-key') || env.GEMINI_API_KEY);
    return jsonResponse({
      connected: hasKey,
      model: 'gemini-2.5-flash',
      runtime: 'cloudflare-workers',
    });
  }

  if (path === '/api/cad/status' || path === '/api/cad-universal/status') {
    return jsonResponse({
      connected: true,
      mode: 'browser-deterministic-cad-engine',
      pythonBackendReachable: false,
      engineName: 'Arina Universal AI CAD & Polygon Nesting Engine',
      features: {
        parametricBlocks: true,
        polygonMarkerNesting: true,
        aamaDxfExport: true,
        multiFabricConsumption: true,
      },
    });
  }

  return jsonResponse({ error: `API route not found: ${method} ${path}` }, 404);
}

export default {
  async fetch(request: Request, env: WorkerEnv): Promise<Response> {
    const url = new URL(request.url);
    if (url.pathname.startsWith('/api/')) {
      try {
        return await handleApiRequest(request, env);
      } catch (err) {
        console.error(
          JSON.stringify({
            event: 'worker_api_error',
            path: url.pathname,
            error: err instanceof Error ? err.message : String(err),
          })
        );
        return jsonResponse(
          { error: 'Internal Worker Error' },
          500
        );
      }
    }

    return env.ASSETS.fetch(request);
  },
};
