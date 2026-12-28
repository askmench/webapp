// An invoice as a PDF file (apps/5733853.pdf.js): what stands on it is read back with the reader Knowledge has for PDFs, and the file is whole. What Mench is: https://mench.com/about
'use strict';
const assert = require('assert'), test = require('node:test');
const { invoice, wide } = require('./5733853.pdf'), { pdfText } = require('./7694820.browser');
const rows = n => Array.from({ length: n }, (_, i) => ['Listing ' + (i + 1), 'CA$1,000.00', '71%', '2.5%', 'CA$17.75']);
const made = more => invoice({ title: 'Invoice', seller: 'Talk To Genie', facts: [['Invoice number', '7936500'], ['Date of issue', 'January 1, 2027']], from: { head: 'From', name: 'Talk To Genie', lines: ['1 Some Street'] }, to: { head: 'Bill to', name: 'Homes (Sea) \\ Zoë 🏠', lines: ['Łódź, Kőszeg'] },
  headline: 'CA$35.50 due', about: 'For Homes: CA$35.50.', columns: ['Listing', 'Income', 'Genie on', 'Rate', 'Amount'], rows: rows(2), sums: [['Total', 'CA$35.50'], ['Paid', '\u2212CA$35.50'], ['Amount due', 'CA$0.00']], paid: ['Paid with Visa •••• 4242.'], foot: 'mench.com/7936500', page: (i, n) => 'Page ' + i + ' of ' + n, made: '2027-01-01T08:00:00Z', ...more });

test('every word that is handed in stands on the page', async () => {
  const r = await pdfText(new Uint8Array(made())), has = t => assert.ok(r.text.includes(t), t + ' is not in: ' + r.text); assert.deepStrictEqual([r.why, r.pages], ['', 1]);
  for (const t of ['Invoice', 'Talk To Genie', '7936500', 'January 1, 2027', 'Bill to', 'CA$35.50 due', 'Listing 2', 'CA$1,000.00', '71%', 'Amount due', 'Paid with Visa •••• 4242.', 'Page 1 of 1']) has(t);
  has('Homes (Sea) \\ Zoë'); has('Lódz, Koszeg'); has('-CA$35.50');      // a letter these fonts lack is written by the one it is made of, or left out; a minus never is
});
test('a long invoice goes on over the page, under its headings, and each page says which it is', async () => {
  const r = await pdfText(new Uint8Array(made({ rows: rows(70) }))); assert.strictEqual(r.pages, 3); assert.strictEqual(r.text.match(/Genie on/g).length, 3);
  for (const t of ['Page 1 of 3', 'Page 3 of 3', 'Listing 70']) assert.ok(r.text.includes(t), t);
});
test('the file is whole: each object where its table says, and each stream as long as it says', () => {
  const file = made({ rows: rows(40) }).toString('latin1'), at = Number(/startxref\n(\d+)\n%%EOF\n$/.exec(file)[1]); assert.ok(file.startsWith('%PDF-1.4\n') && file.startsWith('xref\n0 ', at));
  const places = [...file.slice(at).matchAll(/^(\d{10}) 00000 n $/gm)].map(m => Number(m[1])); assert.strictEqual(places.length, 5 + 2 * 2); places.forEach((p, i) => assert.ok(file.startsWith(i + 1 + ' 0 obj\n', p), 'object ' + (i + 1)));
  for (const m of file.matchAll(/\/Length (\d+) >>\nstream\n/g)) assert.ok(file.startsWith('\nendstream', m.index + m[0].length + Number(m[1])));
  assert.match(file, /\/Title \(Invoice 7936500\) \/Author \(Talk To Genie\) \/CreationDate \(D:20270101080000Z\)/);
});
test('an amount ends where its column does, and a name too long for its own is cut', () => {
  const file = made({ rows: [['A name so long that it would run into the next column of the table', 'CA$9.00', '100%', '2.5%', 'CA$0.23'], ['B', 'CA$12,345.67', '100%', '2.5%', 'CA$308.64']] }).toString('latin1');
  const ends = t => { const m = new RegExp('/F1 ([\\d.]+) Tf 0 g 1 0 0 1 ([\\d.]+) [\\d.]+ Tm \\(' + t.replace(/[$.]/g, '\\$&') + '\\)').exec(file); return Math.round((Number(m[2]) + wide(t, Number(m[1]))) * 10) / 10; };
  assert.deepStrictEqual(['CA$0.23', 'CA$308.64', 'CA$9.00', 'CA$12,345.67'].map(ends), [558, 558, 330, 330]); assert.match(file, /\(A name so long that it would [^)]*\\205\) Tj/); assert.strictEqual(wide('Wi', 10), 11.66);
});
