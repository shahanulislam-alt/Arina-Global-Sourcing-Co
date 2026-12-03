import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ALBUM_SLOT_NUMBERS,
  buildDefaultAlbumSlots,
  normalizeAlbumSlots,
  productAlbumService,
} from '../src/services/productAlbumService.ts';
import { PRODUCT_CATEGORIES } from '../src/data/websiteCatalogData.ts';

test('every product category defaults to 20 album slots (01-20)', () => {
  assert.equal(ALBUM_SLOT_NUMBERS.length, 20);
  assert.equal(ALBUM_SLOT_NUMBERS[0], '01');
  assert.equal(ALBUM_SLOT_NUMBERS[19], '20');

  for (const cat of PRODUCT_CATEGORIES) {
    const slots = buildDefaultAlbumSlots(cat);
    assert.equal(slots.length, 20, `${cat.id} must have 20 slots`);
    assert.equal(slots[0].slotNumber, '01');
    assert.equal(slots[19].slotNumber, '20');
    assert.ok(slots[0].imageUrl, `${cat.id} slot 01 must have default cover image`);
  }

  const jersey = PRODUCT_CATEGORIES.find((c) => c.id === 'jersey');
  assert.ok(jersey);
  assert.equal(
    buildDefaultAlbumSlots(jersey)[0].imageUrl,
    '/assets/website/jersey-album-01.jpg'
  );
});

test('normalizeAlbumSlots always pads or trims to exact 20 slots', () => {
  const woven = PRODUCT_CATEGORIES.find((c) => c.id === 'woven');
  assert.ok(woven);

  const partial = [
    { slotNumber: '01', title: 'Custom 01', imageUrl: 'data:image/png;base64,AAA', isCustomUpload: true },
    { slotNumber: '20', title: 'Custom 20', imageUrl: 'data:image/png;base64,ZZZ', isCustomUpload: true },
  ];
  const normalized = normalizeAlbumSlots(woven, partial);
  assert.equal(normalized.length, 20);
  assert.equal(normalized[0].imageUrl, 'data:image/png;base64,AAA');
  assert.equal(normalized[19].imageUrl, 'data:image/png;base64,ZZZ');
  assert.equal(normalized[1].imageUrl, null);
});

test('saveCategoryAlbumAsAdmin rejects non-admin / empty adminEmail', async () => {
  const woven = PRODUCT_CATEGORIES.find((c) => c.id === 'woven');
  assert.ok(woven);
  const slots = buildDefaultAlbumSlots(woven);
  const res = await productAlbumService.saveCategoryAlbumAsAdmin(woven, slots, '');
  assert.equal(res.ok, false);
  assert.match(res.message, /Admin/i);
});
