import { ProductCategorySpec } from '../data/websiteCatalogData';

export interface ProductAlbumSlot {
  slotNumber: string; // '01' .. '20'
  title: string;
  imageUrl: string | null;
  isCustomUpload?: boolean;
}

export const HOMEPAGE_PRESENTATION_ID = 'homepage-presentations';
export const HOMEPAGE_PRESENTATION_CATEGORY: ProductCategorySpec = {
  id: HOMEPAGE_PRESENTATION_ID, index: 'Home', eyebrow: 'Website homepage',
  title: 'Homepage presentations', summary: 'Only explicitly published slides appear on the homepage.',
  photoSrc: '', photoAlt: '', photoLabel: '', departmentScope: 'All departments',
  typicalFabrications: [], sampleLeadTime: '', bulkLeadTime: '', keyConstructions: [],
  certifications: [], swatches: [], relatedSlideIds: [],
};

export const ALBUM_SLOT_NUMBERS = Array.from({ length: 20 }, (_, i) =>
  String(i + 1).padStart(2, '0')
);

const ALBUM_STORAGE_KEY = 'arina_website_product_albums_v2';

export function buildDefaultAlbumSlots(category: ProductCategorySpec): ProductAlbumSlot[] {
  return ALBUM_SLOT_NUMBERS.map((num, idx) => {
    if (category.id === HOMEPAGE_PRESENTATION_ID) {
      return { slotNumber: num, title: 'Homepage presentation ' + num, imageUrl: null };
    }
    if (category.id === 'jersey' && num === '01') {
      return {
        slotNumber: num,
        title: 'Jersey & Knits Style Presentation (Botanical Polo)',
        imageUrl: '/assets/website/jersey-album-01.jpg',
      };
    }
    if (idx === 0) {
      return {
        slotNumber: num,
        title: `${category.title} — Presentation 01`,
        imageUrl: category.photoSrc,
      };
    }
    return {
      slotNumber: num,
      title: `${category.title} — Picture ${num}`,
      imageUrl: null,
    };
  });
}

function readLocalMap(): Record<string, ProductAlbumSlot[]> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = localStorage.getItem(ALBUM_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function writeLocalMap(map: Record<string, ProductAlbumSlot[]>): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(ALBUM_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // ignore storage quota limits
  }
}

export function normalizeAlbumSlots(
  category: ProductCategorySpec,
  rawSlots?: ProductAlbumSlot[]
): ProductAlbumSlot[] {
  const defaults = buildDefaultAlbumSlots(category);
  if (!Array.isArray(rawSlots) || rawSlots.length === 0) return defaults;

  const hasSlotNumbers = rawSlots.some((s) => Boolean(s?.slotNumber));

  return ALBUM_SLOT_NUMBERS.map((num, idx) => {
    const found = hasSlotNumbers
      ? rawSlots.find((s) => s.slotNumber === num)
      : rawSlots[idx];
    if (!found) return defaults[idx];
    return {
      slotNumber: num,
      title: found.title || defaults[idx].title,
      imageUrl: found.imageUrl ?? null,
      isCustomUpload: Boolean(found.isCustomUpload),
    };
  });
}

export const productAlbumService = {
  getCachedCategorySlots(category: ProductCategorySpec): ProductAlbumSlot[] {
    const map = readLocalMap();
    return normalizeAlbumSlots(category, map[category.id]);
  },

  async fetchAllAlbumsFromServer(): Promise<Record<string, ProductAlbumSlot[]>> {
    try {
      const res = await fetch('/api/product-albums');
      if (!res.ok) return readLocalMap();
      const data = await res.json();
      const albums = data?.albums && typeof data.albums === 'object' ? data.albums : {};
      const merged = { ...readLocalMap(), ...albums };
      writeLocalMap(merged);
      return merged;
    } catch {
      return readLocalMap();
    }
  },

  async saveCategoryAlbumAsAdmin(
    category: ProductCategorySpec,
    slots: ProductAlbumSlot[],
    adminEmail: string
  ): Promise<{ ok: boolean; slots: ProductAlbumSlot[]; message: string }> {
    if (!adminEmail || !adminEmail.trim()) {
      return {
        ok: false,
        slots,
        message: 'Only authenticated Admin users can modify the product album.',
      };
    }

    const normalized = normalizeAlbumSlots(category, slots);
    try {
      const res = await fetch(`/api/product-albums/${encodeURIComponent(category.id)}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
         },
        body: JSON.stringify({ slots: normalized }),
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        return {
          ok: false,
          slots: normalized,
          message: err.error || `Server rejected album update (HTTP ${res.status}).`,
        };
      }

      const localMap = readLocalMap();
      localMap[category.id] = normalized;
      writeLocalMap(localMap);
      return {
        ok: true,
        slots: normalized,
        message: `Published ${normalized.filter((s) => Boolean(s.imageUrl)).length}/20 pictures for ${category.title}.`,
      };
    } catch {
      return {
        ok: false,
        slots: normalized,
        message: 'Publishing failed. Check your connection and secure administrator session, then retry.',
      };
    }
  },
};
