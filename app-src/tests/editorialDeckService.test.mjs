import test from 'node:test';
import assert from 'node:assert/strict';
import {
  editorialDeckService,
  buildEditorialSlideList,
  deleteEditorialSlide,
  createEmptyPresentation,
} from '../src/services/editorialDeckService.ts';

test('editorialDeckService generates 20-slide dual-division UK/EU deck matching sample structure', () => {
  const deck = editorialDeckService.synthesizeEditorialDeck({
    buyerName: 'Marks & Spencer / COS Benchmark',
    season: 'SS28',
    targetMarket: 'UK & EU',
    productCategory: 'Full Collection (Menswear + Ladieswear)',
    department: 'Menswear + Ladieswear',
    priceTier: 'Mid-Market / Elevated',
    targetSlideCount: 20,
    prompt: 'SS28 breathable linen-cotton knitwear and resort outerwear for UK and EU buyers',
  });

  const slides = buildEditorialSlideList(deck);
  assert.equal(slides.length, 20);
  assert.equal(deck.styles.length, 12);
  assert.equal(slides[0].kind, 'cover');
  assert.equal(slides[1].kind, 'intent');
  assert.equal(slides[2].kind, 'colour-materials');
  assert.equal(slides[slides.length - 3].kind, 'range-overview');
  assert.equal(slides[slides.length - 2].kind, 'development-plan');
  assert.equal(slides[slides.length - 1].kind, 'research-sources');
  assert.ok(deck.editorial?.collectionIntent.pillars.length === 4);
  assert.ok(deck.editorial?.materialPlatforms.length >= 4);
  assert.ok(deck.editorial?.divisionIntros.length === 2);
});

test('editorialDeckService respects exact slide counts between 15 and 20', () => {
  for (const count of [15, 16, 18, 20]) {
    const deck = editorialDeckService.synthesizeEditorialDeck({
      buyerName: 'Next UK',
      season: 'AW28',
      targetMarket: 'UK',
      productCategory: 'Gymwear & Activewear',
      department: 'Menswear + Ladieswear',
      priceTier: 'Mid-Market / Elevated',
      targetSlideCount: count,
      prompt: 'Seamless performance gymwear and brushed fleece warm-up capsules',
    });

    const slides = buildEditorialSlideList(deck);
    assert.equal(slides.length, count, `Expected exact ${count} slides for dual division`);
  }
});

test('editorialDeckService supports single-division deck at 15 slides', () => {
  const deck = editorialDeckService.synthesizeEditorialDeck({
    buyerName: 'Zara Woman',
    season: 'SS28',
    targetMarket: 'EU',
    productCategory: 'Knitwear & Sweaters',
    department: 'Ladieswear',
    priceTier: 'Mid-Market / Elevated',
    targetSlideCount: 15,
    prompt: 'Fine-gauge mercerized cotton cardigans and pointelle polo knitwear',
  });

  const slides = buildEditorialSlideList(deck);
  assert.equal(slides.length, 15);
  assert.equal(deck.editorial?.divisionIntros.length, 1);
  assert.equal(deck.styles.length, 8);
});

test('buildWebLlmEditorialPrompt and parseWebLlmEditorialResponse build and import 20-slide JSON', () => {
  const params = {
    buyerName: 'River Island',
    season: 'SS28',
    targetMarket: 'UK & EU',
    productCategory: 'Full Collection (Menswear + Ladieswear)',
    department: 'Menswear + Ladieswear',
    priceTier: 'Mid-Market / Elevated',
    targetSlideCount: 20,
    prompt: 'Mediterranean linen polos and structured coastal tailoring',
  };

  const promptText = editorialDeckService.buildWebLlmEditorialPrompt(params);
  assert.ok(promptText.includes('River Island'));
  assert.ok(promptText.includes('20-slide'));
  assert.ok(promptText.includes('EXACTLY 12 styles'));

  const mockResponseJson = JSON.stringify({
    cover: {
      seasonBadge: 'SS28 / RIVER ISLAND',
      title: 'Coastal Ease Edit',
      subtitle: 'MENSWEAR + LADIESWEAR • UK & EU HIGH-STREET',
    },
    collectionIntent: {
      headline: 'Light tailoring with warm-weather drape.',
      summary: 'Benchmarked against Zara, Mango and COS summer capsules.',
      pillars: [
        { num: '01', title: 'SLUB TEXTURE', detail: 'High breathability blends.' },
        { num: '02', title: 'RELAXED DRAPE', detail: 'Comfortable easy fit blocks.' },
        { num: '03', title: 'VERSATILE SETS', detail: 'Day-to-dinner co-ords.' },
        { num: '04', title: 'EARTH TONES', detail: 'Sun-washed stone & sage.' },
      ],
    },
    commercialStyles: Array.from({ length: 12 }, (_, idx) => ({
      styleNumber: `AGS-SS28-C${idx + 1}`,
      styleCode: idx < 6 ? `M0${idx + 1}` : `W0${idx - 5}`,
      division: idx < 6 ? 'Menswear' : 'Ladieswear',
      commercialName: `River Island Concept ${idx + 1}`,
      category: idx < 6 ? 'MEN / TOPS' : 'WOMEN / RESORT',
      uspTagline: 'Imported web LLM style',
      fabricationTarget: '55% Linen / 45% Organic Cotton · 165 GSM',
      fabricGsmOrGauge: '165 GSM',
      fitBlock: 'Modern relaxed block',
      keyConstruction: 'Clean felled seams, corozo buttons',
      proposedColorways: [{ name: 'Stone', pantoneCode: '13-1012 TCX', hex: '#D8CFC2' }],
      stylingNote: 'Layer over crisp white tee',
      allocationTier: 'Core Volume',
      estimatedFobPriceUSD: '$6.20 - $7.00',
      targetRetailBenchmark: '£38 - £45',
    })),
  });

  const importedDeck = editorialDeckService.parseWebLlmEditorialResponse(
    `Here is your deck:\n\`\`\`json\n${mockResponseJson}\n\`\`\``,
    params
  );
  const slides = buildEditorialSlideList(importedDeck);
  assert.equal(slides.length, 20);
  assert.equal(importedDeck.editorial?.cover.title, 'Coastal Ease Edit');
  assert.equal(importedDeck.styles[0].commercialName, 'River Island Concept 1');
});

test('parseWebLlmEditorialResponse handles free-form text pasted from ChatGPT/Gemini', () => {
  const params = {
    buyerName: 'Private Label Buyer',
    season: 'SS28',
    targetMarket: 'UK',
    productCategory: 'Gymwear & Activewear',
    department: 'Ladieswear',
    priceTier: 'Mid-Market / Elevated',
    targetSlideCount: 15,
  };

  const imported = editorialDeckService.parseWebLlmEditorialResponse(
    '1. Sculpting seamless tank\n2. Brushed studio hoodie\n3. Ribbed cropped shrug',
    params
  );
  assert.equal(buildEditorialSlideList(imported).length, 15);
});

test('parseWebLlmEditorialResponse preserves 20-slide deck even when pasted JSON has partial styles', () => {
  const params = {
    buyerName: 'Nordstrom',
    season: 'SS28',
    targetMarket: 'USA',
    productCategory: 'Full Collection (Menswear + Ladieswear)',
    department: 'Menswear + Ladieswear',
    priceTier: 'Mid-Market / Elevated',
    targetSlideCount: 20,
  };

  const imported = editorialDeckService.parseWebLlmEditorialResponse(
    JSON.stringify({
      cover: { title: 'Sunlit Coastal Essentials' },
      commercialStyles: [{ commercialName: 'Nordstrom Web-Sync Linen Camp Shirt' }],
    }),
    params
  );

  assert.equal(buildEditorialSlideList(imported).length, 20);
  assert.equal(imported.styles[0].commercialName, 'Nordstrom Web-Sync Linen Camp Shirt');
});

test('delete exactly the selected editorial slide, renumber and retain remaining styles', () => {
  const original = editorialDeckService.synthesizeEditorialDeck({
    buyerName:'Zara',season:'SS28',targetMarket:'UK & EU',productCategory:'Full Collection',
    department:'Menswear + Ladieswear',priceTier:'Mid-Market / Elevated',targetSlideCount:20
  });
  const initial = buildEditorialSlideList(original);
  const withoutResearch = deleteEditorialSlide(original, 19);
  assert.equal(buildEditorialSlideList(withoutResearch).length,19);
  assert.ok(!buildEditorialSlideList(withoutResearch).some(s=>s.kind==='research-sources'));
  const stylePosition = buildEditorialSlideList(withoutResearch).findIndex(s=>s.kind==='style');
  const styleIndex = buildEditorialSlideList(withoutResearch)[stylePosition].styleIndex;
  const revised = deleteEditorialSlide(withoutResearch,stylePosition);
  const slides = buildEditorialSlideList(revised);
  assert.equal(slides.length,18);
  assert.deepEqual(revised.styles,original.styles.filter((_,i)=>i!==styleIndex));
  assert.deepEqual(slides.map(s=>s.slideNumber),Array.from({length:18},(_,i)=>i+1));
  assert.equal(initial.length,20);
  let remaining = revised;
  while(buildEditorialSlideList(remaining).length>1) remaining=deleteEditorialSlide(remaining,0);
  assert.equal(deleteEditorialSlide(remaining,0),remaining);
});

test('new presentation opens empty with no sample styles, images or framing slides', () => {
  const deck = createEmptyPresentation();
  assert.equal(buildEditorialSlideList(deck).length, 0);
  assert.deepEqual(deck.styles, []);
  assert.deepEqual(deck.slide2ColorPalette.palette, []);
  assert.equal(deck.editorial.cover.heroImageUrl, '');
  assert.deepEqual(deck.editorial.researchSources.sources, []);
  assert.equal(deck.metadata.buyerName, '');
  assert.equal(createEmptyPresentation().styles.length, 0);
});
