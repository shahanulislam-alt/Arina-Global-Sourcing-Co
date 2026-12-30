import test from 'node:test';
import assert from 'node:assert/strict';
import { quotationFromCosting, withBuyerTerms } from '../src/services/quotationFromCosting.ts';

const buyer = (o = {}) => ({ id: 'b1', name: 'North Star', contactPerson: 'Ann', officeAddress: 'Oslo', paymentTerms: 'L/C at 90 days from B/L date', ...o });
const quote = (buyers, buyerName = 'North Star') => quotationFromCosting({ styleNumber: 'S1', buyerName, description: 'Pant', fabric: 'Twill',
  quantity: 3000, fob: 6, consumption: 1.6, unit: 'yards', buyers, companyName: 'Arina', companyAddress: 'Dhaka' });

test('a quotation not yet sent follows the terms in Buyer Management', () => {
  const q = quote([buyer()]);
  assert.equal(q.paymentTerms, 'L/C at 90 days from B/L date');
  const r = withBuyerTerms(q, [buyer({ paymentTerms: 'TT 30 days', contactPerson: 'Bob' })]);
  assert.equal(r.quote.paymentTerms, 'TT 30 days');
  assert.equal(r.quote.buyerContact, 'Bob');
  assert.equal(r.quote.totalAmountUSD, q.totalAmountUSD);
});

test('a sent quotation keeps its terms and reports the change', () => {
  const r = withBuyerTerms({ ...quote([buyer()]), status: 'Sent' }, [buyer({ paymentTerms: 'TT 30 days' })]);
  assert.equal(r.quote.paymentTerms, 'L/C at 90 days from B/L date');
  assert.equal(r.changed, true);
  assert.equal(r.current.paymentTerms, 'TT 30 days');
});

test('name spacing and punctuation do not break the link; blank, duplicate and missing buyers invent nothing', () => {
  assert.equal(quote([buyer({ paymentTerms: 'TT 30 days' })], 'north-star ').paymentTerms, 'TT 30 days');
  assert.equal(withBuyerTerms(quote([buyer()]), [buyer({ paymentTerms: '' })]).quote.paymentTerms, 'To be confirmed');
  const two = withBuyerTerms(quote([]), [buyer(), buyer({ id: 'b2' })]);
  assert.equal(two.count, 2); assert.equal(two.quote.paymentTerms, 'To be confirmed');
  assert.equal(withBuyerTerms(quote([]), []).count, 0);
  assert.equal(withBuyerTerms(quote([]), [buyer({ isDemo: true })]).count, 0);
});
