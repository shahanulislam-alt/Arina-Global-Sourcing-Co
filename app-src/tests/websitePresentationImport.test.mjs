import test from 'node:test';
import assert from 'node:assert/strict';
import { importWebsitePresentation, MAX_PRESENTATION_FILE_BYTES } from '../src/services/websitePresentationImport.ts';

test('rejects unsupported files before conversion', async () => {
  await assert.rejects(importWebsitePresentation(new File(['data'], 'private.txt'), 20), /PDF or PPTX/);
});
test('requires available homepage slots and a nonempty document', async () => {
  const file = new File(['data'], 'collection.pdf');
  await assert.rejects(importWebsitePresentation(file, 0), /No free homepage slots/);
  await assert.rejects(importWebsitePresentation(file, 21), /No free homepage slots/);
  await assert.rejects(importWebsitePresentation(new File([], 'empty.pdf'), 20), /nonempty/);
});
test('rejects oversize source before reading it', async () => {
  const source = { name: 'large.pdf', size: MAX_PRESENTATION_FILE_BYTES + 1, arrayBuffer() { throw new Error('must not read'); } };
  await assert.rejects(importWebsitePresentation(source, 20), /25 MB/);
});
test('rejects malformed PowerPoint without producing slide images', async () => {
  await assert.rejects(importWebsitePresentation(new File(['not a zip'], 'invalid.pptx'), 20));
});
