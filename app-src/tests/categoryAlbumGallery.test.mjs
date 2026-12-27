import test from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { ProductCategoryModal } from '../src/components/website/ProductCategoryModal.tsx';
import { CategoryAlbumGalleryView } from '../src/components/website/CategoryAlbumGallery.tsx';
import { PRODUCT_CATEGORIES } from '../src/data/websiteCatalogData.ts';
import { ALBUM_SLOT_NUMBERS } from '../src/services/productAlbumService.ts';

const category = PRODUCT_CATEGORIES.find((item) => item.id === 'jersey');
const render = (slots, syncing = false) => renderToStaticMarkup(React.createElement(CategoryAlbumGalleryView, {
  category, slots, syncing, onRequestQuote: () => {},
}));

test('category details can display all twenty saved presentations in order, with image, title and quote action', () => {
  const slots = ALBUM_SLOT_NUMBERS.map((slotNumber) => ({
    slotNumber, title: `Style presentation ${slotNumber}`, imageUrl: `/test/style-${slotNumber}.jpg`,
  }));
  const html = render(slots);
  assert.match(html, /20 presentations/);
  assert.equal((html.match(/Request Sample \/ Price/g) || []).length, 20);
  let previous = -1;
  for (const slot of slots) {
    const titleIndex = html.indexOf(`alt="${slot.title}"`);
    assert.ok(titleIndex > previous, `Expected picture ${slot.slotNumber} in album order`);
    assert.ok(html.includes(`src="${slot.imageUrl}"`));
    previous = titleIndex;
  }
});

test('category details hide empty admin slots and only display available pictures', () => {
  const html = render([
    { slotNumber: '01', title: 'Published design', imageUrl: '/test/01.jpg' },
    { slotNumber: '02', title: 'Unpublished placeholder', imageUrl: null },
    { slotNumber: '03', title: 'Blank upload', imageUrl: ' ' },
  ]);
  assert.match(html, /1 presentation/);
  assert.match(html, /Published design/);
  assert.doesNotMatch(html, /Unpublished placeholder|Blank upload/);
  assert.match(html, /aria-expanded="false"/);
});

test('empty gallery displays an accurate message without blank presentation cards', () => {
  assert.match(render([]), /No product presentations are currently available/);
  assert.match(render([], true), /Loading product presentations/);
  assert.doesNotMatch(render([]), /Request Sample \/ Price/);
});

test('category details retain product album and commercial information without the old curated lookbook', () => {
  for (const category of PRODUCT_CATEGORIES) {
    const html = renderToStaticMarkup(React.createElement(ProductCategoryModal, {
      category, onClose: () => {}, onRequestQuote: () => {},
    }));
    assert.match(html, /View all product presentations/);
    assert.match(html, /Product album/);
    assert.match(html, /Core Fabrications/);
    assert.match(html, /Construction &amp; Finishes/);
    assert.match(html, /Sample Lead Time/);
    assert.doesNotMatch(html, /Curated SS28 Lookbook Reference Styles|Inspect sample silhouettes in this category|AGS-SS28-03/);
  }
});
