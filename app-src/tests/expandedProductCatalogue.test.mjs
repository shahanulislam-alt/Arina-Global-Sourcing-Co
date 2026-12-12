import test from 'node:test';
import assert from 'node:assert/strict';
import { PRODUCT_CATEGORIES } from '../src/data/websiteCatalogData.ts';
import { buildDefaultAlbumSlots, normalizeAlbumSlots } from '../src/services/productAlbumService.ts';

test('eight unique public categories preserve all original album identifiers', () => {
  assert.deepEqual(PRODUCT_CATEGORIES.map(c=>c.id), ['jersey','woven','outerwear','tailoring','knitwear','gymwear','denim','lifestyle-essentials']);
});
test('new product cards provide image previews, specifications and separate twenty-slot albums', () => {
  for (const id of ['denim','lifestyle-essentials']) {
    const category = PRODUCT_CATEGORIES.find(c=>c.id===id);
    assert.ok(category.typicalFabrications.length);
    assert.ok(category.keyConstructions.length);
    assert.ok(category.photoSrc.startsWith('data:image/webp;base64,'));
    const image=Buffer.from(category.photoSrc.split(',')[1],'base64');
    assert.equal(image.toString('ascii',0,4),'RIFF');
    assert.equal(image.toString('ascii',8,12),'WEBP');
    assert.equal(image.readUInt32LE(4)+8,image.length);
    const slots=buildDefaultAlbumSlots(category);
    assert.equal(slots.length,20);
    assert.equal(slots[0].imageUrl,category.photoSrc);
    assert.equal(normalizeAlbumSlots(category,[{slotNumber:'01',title:'Approved cover',imageUrl:'data:image/jpeg;base64,YQ=='}])[0].title,'Approved cover');
  }
});
