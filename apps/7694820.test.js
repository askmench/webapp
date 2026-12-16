// Knowledge Sources (apps/7694820.js, apps/7694820.browser.js): a file's words read by fixed rules, the rules that need no
// ledger, a web address read through a stand-in for the network, and that it is wired where it must be.
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path'), zlib = require('zlib');
const K = require('./7694820.browser.js'), lib = require('./7663199.browser.js'), S = require('./7694820'), outbound = require('../outbound');
let passed = 0; const tests = [];
const test = (name, fn) => tests.push(async () => { try { await fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n', e); process.exitCode = 1; } });
const fileOf = (name, bytes) => Object.assign(new Blob([bytes]), { name });

// A small PDF, written by hand: `objects` are the bodies of objects 1, 2, 3, ...; a stream is { dict, data }
function pdf(objects, { trailer = '' } = {}) {
  let out = '%PDF-1.4\n';
  objects.forEach((o, i) => { out += (i + 1) + ' 0 obj\n' + (typeof o === 'string' ? o : '<< ' + o.dict + ' /Length ' + o.data.length + ' >>\nstream\n' + o.data + '\nendstream') + '\nendobj\n'; });
  return Buffer.from(out + 'trailer\n<< /Root 1 0 R ' + trailer + '>>\n%%EOF\n', 'latin1');
}
const packed = text => ({ dict: '/Filter /FlateDecode', data: zlib.deflateSync(Buffer.from(text, 'latin1')).toString('latin1') });
const pages = (content, font, more = []) => ['<< /Type /Catalog /Pages 2 0 R >>', '<< /Type /Pages /Kids [3 0 R] /Count 1 >>', '<< /Type /Page /Parent 2 0 R /Resources << /Font << /F1 5 0 R >> >> /Contents 4 0 R >>', content, font, ...more];

test('a PDF whose font is a standard one: lines, paragraphs, a word split at a line\'s end, brackets and marks', async () => {
  const content = { dict: '', data: 'BT /F1 12 Tf 72 720 Td (Cancellation Policy) Tj ET\nBT /F1 10 Tf 72 690 Td (Guests may cancel up to five days before arri-) Tj 0 -12 Td (val for a full refund \\(less fees\\).) Tj 0 -24 Td (It\\222s \\223final\\224 after that.) Tj ET' };
  const r = await K.pdfText(pdf(pages(content, '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>')));
  assert.strictEqual(r.why, ''); assert.strictEqual(r.pages, 1);
  assert.strictEqual(r.text, 'Cancellation Policy\n\nGuests may cancel up to five days before arrival for a full refund (less fees).\n\nIt’s “final” after that.');
});
test('a PDF packed and with a font of its own: letters by the font\'s table, spaces by how far the page moves', async () => {
  // codes 1..5 are H, e, l, o, W; no code is a space: words are apart because the page moves on between them
  const cmap = '/CIDInit /ProcSet findresource begin begincmap 1 begincodespacerange <0000> <FFFF> endcodespacerange 2 beginbfchar <0001> <0048> <0005> <0057> endbfchar 1 beginbfrange <0002> <0004> [<0065> <006C> <006F>] endbfrange endcmap';
  const content = packed('BT /F1 10 Tf ' + [700, 688, 676, 664].map(y => '1 0 0 1 72 ' + y + ' Tm [<00010002> 20 <00030003> -10 <0004>] TJ 1 0 0 1 104 ' + y + ' Tm <00050004> Tj').join(' ') + ' ET');
  const font = '<< /Type /Font /Subtype /Type0 /Encoding /Identity-H /DescendantFonts [6 0 R] /ToUnicode 7 0 R >>';
  const r = await K.pdfText(pdf(pages(content, font, ['<< /Type /Font /Subtype /CIDFontType2 /DW 1000 /W [1 [500 500] 3 4 500 5 [500]] >>', packed(cmap)])));
  assert.strictEqual(r.text, 'Hello Wo Hello Wo Hello Wo Hello Wo', JSON.stringify(r));
  const near = await K.pdfText(pdf(pages(packed('BT /F1 10 Tf ' + [700, 688, 676, 664, 652].map(y => '1 0 0 1 72 ' + y + ' Tm <00010002> Tj 1 0 0 1 82 ' + y + ' Tm <00030003> Tj 1 0 0 1 92.4 ' + y + ' Tm <0004> Tj').join(' ') + ' ET'), font, ['<< /Type /Font /Subtype /CIDFontType2 /DW 500 >>', packed(cmap)])));
  assert.strictEqual(near.text, 'Hello Hello Hello Hello Hello', 'letters set one beside the other are one word');
});
test('a PDF that is locked, one that is a scan, and one with its pages in an object stream', async () => {
  assert.strictEqual((await K.pdfText(pdf(pages({ dict: '', data: 'BT ET' }, '<< /Type /Font >>'), { trailer: '/Encrypt 9 0 R ' }))).why, 'locked');
  const scan = await K.pdfText(pdf(pages({ dict: '', data: 'q 612 0 0 792 0 0 cm /Im1 Do Q' }, '<< /Type /Font >>')));
  assert.strictEqual(scan.why, 'scan'); assert.strictEqual(scan.pages, 1); assert.strictEqual(scan.text, '');
  const inner = ['<< /Type /Catalog /Pages 2 0 R >>', '<< /Type /Pages /Kids [3 0 R] /Count 1 >>', '<< /Type /Page /Parent 2 0 R /Resources << /Font << /F1 5 0 R >> >> /Contents 4 0 R >>'];
  let head = '', body = ''; inner.forEach((o, i) => { head += (i + 1) + ' ' + body.length + ' '; body += o + ' '; });
  const stm = zlib.deflateSync(Buffer.from(head + body, 'latin1')).toString('latin1');
  let out = '%PDF-1.5\n4 0 obj\n<< /Length 60 >>\nstream\nBT /F1 12 Tf 72 720 Td (Read from inside an object stream.) Tj ET\nendstream\nendobj\n5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Times-Roman >>\nendobj\n'
    + '6 0 obj\n<< /Type /ObjStm /N 3 /First ' + head.length + ' /Filter /FlateDecode /Length ' + stm.length + ' >>\nstream\n' + stm + '\nendstream\nendobj\n%%EOF';
  out = out.replace('/Length 60', '/Length ' + 'BT /F1 12 Tf 72 720 Td (Read from inside an object stream.) Tj ET'.length);
  const r = await K.pdfText(Buffer.from(out, 'latin1'));
  assert.strictEqual(r.text, 'Read from inside an object stream.', JSON.stringify(r));
});
test('a Word file: a heading stays a heading, a list a list, and what was struck out is left out', async () => {
  const xml = '<?xml version="1.0"?><w:document><w:body><w:p><w:pPr><w:pStyle w:val="Title"/></w:pPr><w:r><w:t>House Manual</w:t></w:r></w:p>'
    + '<w:p w:rsidR="1"><w:pPr><w:pStyle w:val="Heading2"/></w:pPr><w:r><w:t>Wi-Fi &amp; TV</w:t></w:r></w:p><w:p><w:r><w:t xml:space="preserve">The password is </w:t></w:r><w:r><w:rPr><w:b/></w:rPr><w:t>on the fridge</w:t></w:r><w:r><w:delText>gone</w:delText></w:r><w:r><w:tab/><w:t>today</w:t><w:br/><w:t>and tomorrow</w:t></w:r></w:p>'
    + '<w:p><w:pPr><w:numPr><w:ilvl w:val="0"/></w:numPr></w:pPr><w:r><w:t>No smoking</w:t></w:r></w:p><w:p><w:pPr><w:pStyle w:val="ListBullet"/></w:pPr><w:r><w:t>Quiet after 10 pm</w:t></w:r></w:p><w:p></w:p></w:body></w:document>';
  assert.strictEqual(K.docxText(xml), '# House Manual\n\n## Wi-Fi & TV\n\nThe password is on the fridge\ttoday\nand tomorrow\n\n- No smoking\n- Quiet after 10 pm');
  const zip = new Blob(lib.zipStore([{ name: '[Content_Types].xml', bytes: new TextEncoder().encode('<Types/>'), at: 0 }, { name: 'word/document.xml', bytes: new TextEncoder().encode(xml), at: 0 }]));
  const r = await K.read(Object.assign(zip, { name: 'House_manual v2.docx' }), lib);
  assert.strictEqual(r.kind, 'docx'); assert.strictEqual(r.title, 'House manual v2'); assert.ok(r.text.startsWith('# House Manual') && !r.why);
  const sheet = new Blob(lib.zipStore([{ name: 'xl/workbook.xml', bytes: new TextEncoder().encode('<x/>'), at: 0 }]));
  assert.strictEqual((await K.read(Object.assign(sheet, { name: 'budget.xlsx' }), lib)).why, 'office');
});
test('a page of HTML: its title, its article, and none of its scripts, menus or footers', () => {
  const d = K.htmlDoc('<!doctype html><html><head><title>Parking &amp; Access &ndash; Guide</title><script>var a = "<p>no</p>";</script></head><body><nav><a href="/">Home</a></nav><article><h1>Parking</h1><p>Stall 12 &mdash; behind the building.</p><h2>Visitors</h2><ul><li>V1 to V4</li><li>Two hours</li></ul>' + '<p>The laneway is narrow, so reverse in and fold the mirrors.</p>'.repeat(8) + '</article><footer>Footer</footer></body></html>', lib.plain);
  assert.strictEqual(d.title, 'Parking & Access – Guide');
  assert.ok(d.text.startsWith('# Parking\n\nStall 12 — behind the building.\n\n## Visitors\n\n- V1 to V4\n- Two hours\n\nThe laneway'), d.text.slice(0, 120));
  assert.ok(!/Home|Footer|var a/.test(d.text));
});
test('a file is known by how it begins: text as written, and what is no kind this reads says so', async () => {
  const t = await K.read(fileOf('notes.md', Buffer.from('﻿# Notes\n\nWater on Mondays.\r\n', 'utf8')), lib);
  assert.deepStrictEqual([t.kind, t.title, t.text, t.why], ['text', 'notes', '# Notes\n\nWater on Mondays.', '']);
  assert.strictEqual((await K.read(fileOf('utf16.txt', Buffer.concat([Buffer.from([0xFF, 0xFE]), Buffer.from('Olá', 'utf16le')])), lib)).text, 'Olá');
  assert.strictEqual((await K.read(fileOf('photo.txt', Buffer.from([0x89, 0x50, 0x4E, 0x47, 0, 0, 0, 13, 1, 2, 3])), lib)).why, 'kind', 'a picture named .txt is still a picture');
  assert.strictEqual((await K.read(fileOf('old.doc', Buffer.from([0xD0, 0xCF, 0x11, 0xE0, 1, 2])), lib)).why, 'olddoc');
  assert.strictEqual((await K.read(fileOf('empty.txt', Buffer.from('  \n ')), lib)).why, 'empty');
  assert.strictEqual((await K.read({ name: 'big.txt', size: K.MOST.file + 1 }, lib)).why, 'large');
  const html = await K.read(fileOf('page.html', Buffer.from('<html><head><title>T</title></head><body><p>Words here.</p></body></html>')), lib);
  assert.deepStrictEqual([html.kind, html.title, html.text], ['html', 'T', 'Words here.']);
});
test('parts: none longer than a part holds, cut where a paragraph ends, and no more than a document holds', () => {
  const para = 'The cleaner comes on checkout days and follows the checklist in the hallway cupboard. '.repeat(6).trim();
  const cut = K.partsOf(Array.from({ length: 40 }, (v, i) => 'P' + i + ' ' + para).join('\n\n'), lib);
  assert.ok(cut.parts.length > 5 && cut.parts.every(p => p.length <= K.MOST.each) && cut.over === 0);
  assert.ok(cut.parts.every(p => /^P\d+ /.test(p)), 'each part begins where a paragraph begins');
  const long = K.partsOf(Array.from({ length: 900 }, (v, i) => 'P' + i + ' ' + para).join('\n\n'), lib);
  assert.strictEqual(long.parts.length, K.MOST.parts); assert.ok(long.over > 0);
  assert.ok(K.wordy('Check-in is after 4 pm.') > 0.95 && K.wordy('\u0001\u0002\u0003\u0004ab') < 0.5);
});
test('on the ledger: the app among the apps, its description as built, and a source read back as it was written', () => {
  assert.deepStrictEqual(S.SPEC.users, []); assert.ok(S.SPEC.place.some(([l, u]) => l === 'apps' && u === 'KnowledgeSources'));
  for (const [handle, was, now] of S.REWORD) { assert.strictEqual(handle, 'KnowledgeSources'); assert.ok(was !== now && !/Google Drive|GitHub/.test(now), 'what is not built is not promised'); }
  const mark = S.markOf(['a', 'b']); assert.ok(/^[0-9a-f]{16}$/.test(mark) && mark === S.markOf(['a', 'b']) && mark !== S.markOf(['a', 'c']));
  const v = S.sourceValue('f', mark, 'manual @home\n#1.docx'); assert.ok(!/[@#\n]/.test(v), v);
  assert.deepStrictEqual(S.sourceRead(v), { kind: 'f', mark, name: 'manual %40home 1.docx' });
  assert.deepStrictEqual(S.sourceRead(S.sourceValue('w', mark, 'https://medium.com/@someone/a-post')), { kind: 'w', mark, name: 'https://medium.com/%40someone/a-post' });
  assert.strictEqual(S.sourceRead('c:123:456'), null, 'a mark of My Data\'s is not a source of this app');
});
test('a part and a document as posts: the limit right under the name, and no sign in a file\'s words references anything', () => {
  const p = S.partText(7, 'Guide, part 1', 'Ask @Shervin or see #Rules.\n;@9\n```\ncode\n```', true).split('\n');
  assert.deepStrictEqual(p.slice(0, 3), ['Guide, part 1', ';@7', '']);
  assert.ok(!/[@#](?=[A-Za-z0-9])/.test(p.slice(3).join('\n')), 'every @ and # of the file is made inert');
  assert.ok(!S.partText(7, 'Guide, part 1', 'words', false).includes(';@'), 'a document for everyone carries no limit');
  const root = S.rootText({ me: 7, title: 'Guide @x', alone: true, knowledge: 11, app: 12, value: 'f:0123456789abcdef:guide.pdf', leads: [101, 102], said: 'From the file guide.pdf.' }).split('\n');
  assert.deepStrictEqual(root.slice(1), [';@7', '@11', '@12 f:0123456789abcdef:guide.pdf', '#101', '#102', '', 'From the file guide.pdf.']);
  assert.throws(() => S.partsFrom([]), e => e.why === 'none'); assert.throws(() => S.partsFrom(['', '  ']), e => e.why === 'none');
  assert.throws(() => S.partsFrom(Array.from({ length: S.MOST.parts + 1 }, () => 'x')), e => e.why === 'many');
  assert.throws(() => S.partsFrom(['x'.repeat(S.MOST.each + 100)]), e => e.why === 'long');
  assert.deepStrictEqual(S.partsFrom([' a\r\n', 7, 'b']), ['a', 'b']);
});
test('an address as it is asked: https only, nothing to sign in with, nothing after a #', () => {
  assert.strictEqual(S.addressOf('example.com/guide#top'), 'https://example.com/guide');
  assert.strictEqual(S.addressOf('https://example.com/a?b=1'), 'https://example.com/a?b=1');
  for (const bad of ['http://example.com', 'ftp://example.com/x', 'https://user:pw@example.com/', 'not an address', '', 'https://' + 'a'.repeat(400) + '.com']) assert.strictEqual(S.addressOf(bad), null, bad);
});
test('a web address is read through outbound.js alone: each step it is sent on to is asked the same way, and a file is not read as a page', async () => {
  class Say extends Error {}
  const asked = [], pagesAt = {
    'https://a.example/start': { status: 301, headers: { location: 'https://b.example/guide' } },
    'https://b.example/guide': { status: 200, headers: { 'content-type': 'text/html; charset=utf-8' }, text: '<html><head><title>Hot Tub Guide</title></head><body><article><h1>Hot Tub</h1>' + '<p>The cover goes back on after each use, and the tub is drained every third Monday.</p>'.repeat(30) + '</article></body></html>' },
    'https://a.example/inside': { status: 302, headers: { location: 'http://10.0.0.8/admin' } },
    'https://a.example/file': { status: 200, headers: { 'content-type': 'application/pdf' }, text: '%PDF-1.7' },
    'https://a.example/private': { status: 0, refused: 'private' } };
  const fake = { call: async (url, o) => { asked.push([url, o.raw, o.whole]); return pagesAt[url] || { status: 0 }; } };
  const k = S({ pool: null, q: null, pub: { Say }, manage: null, outbound: fake }), me = { id: 5 };
  const got = await k.fetched(me, 'a.example/start');
  assert.deepStrictEqual(asked, [['https://a.example/start', true, true], ['https://b.example/guide', true, true]]);
  assert.strictEqual(got.url, 'https://b.example/guide'); assert.strictEqual(got.title, 'Hot Tub Guide');
  assert.ok(got.parts.length >= 2 && got.parts[0].startsWith('# Hot Tub') && got.parts.every(p => p.length <= S.MOST.each) && got.over === 0);
  asked.length = 0; await assert.rejects(k.fetched(me, 'https://a.example/inside'), Say);
  assert.deepStrictEqual(asked.map(a => a[0]), ['https://a.example/inside'], 'an address that is not https is never asked, wherever it was named');
  await assert.rejects(k.fetched(me, 'https://a.example/file'), Say); await assert.rejects(k.fetched(me, 'https://a.example/private'), Say); await assert.rejects(k.fetched(me, 'http://a.example/'), Say);
  let n = 0; for (let i = 0; i < S.MOST.hour + 5; i++) await k.fetched({ id: 6 }, 'https://b.example/guide').then(() => n++, () => {});
  assert.strictEqual(n, S.MOST.hour, 'so many addresses an hour for one member, and no more');
  await assert.rejects(k.act(null, { id: 5, viaKey: true }, { do: 'read', url: 'https://b.example/guide' }), Say, 'never through a key');
  await assert.rejects(k.act(null, { id: 5, viaLoop: true }, { do: 'read', url: 'https://b.example/guide' }), Say, 'never by a loop');
});
test('outbound.js hands back a whole page only when asked for it', () => {
  const page = 'x'.repeat(5000), part = outbound.reader({ status: 200, headers: { 'content-type': 'text/html' }, raw: true }), all = outbound.reader({ status: 200, headers: { 'content-type': 'text/html' }, raw: true, whole: true });
  part.take(Buffer.from(page)); all.take(Buffer.from(page));
  assert.strictEqual(part.end().text.length, 2000); assert.strictEqual(all.end().text.length, 5000);
});
test('it is wired where it must be', () => {
  const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8'), server = read('server.js');
  assert.ok(/'\/knowledge\.js': path\.join\(__dirname, 'apps', '7694820\.browser\.js'\)/.test(server), 'the reader is sent to the browser by itself');
  assert.ok(/req\.method === 'POST' && url === '\/api\/knowledgesources'/.test(server) && /readJson\(req, knowledge\.MOST\.body\)/.test(server));
  assert.ok(/if \(!me \|\| me\.viaKey \|\| me\.viaLoop\) \{ req\.resume\(\); return json\(res, 401[^\n]*\n[^\n]*\n\s*const body = await readJson\(req, knowledge\.MOST\.body\)/.test(server), 'only a member signed in on the site');
  assert.ok(/name === 'knowledgesources' \? \(!me \|\| me\.viaKey \? \{ signin: true \}/.test(server));
  assert.ok(/\['ContextBeingBuilt', \[[^\]]*'KnowledgeSources'[^\]]*\], 'Shervin'\]/.test(server), 'taken off the list of what is being built');
  assert.ok(JSON.parse(read('page/order.json')).includes('apps/7694820.page.js') && /knowledgesources: 'KnowledgeSources'/.test(read('page/start.js')));
  assert.ok(!/require\('https?'\)\.(get|request)\(/.test(read('apps/7694820.js').replace(/const ask = [\s\S]*?\n\s*const asked/, '')), 'no request leaves this file but through outbound.js (and the stand-in of a test)');
  assert.ok(/process\.env\.MENCH_DEV === '1' && !process\.env\.RENDER \? String\(process\.env\.KNOWLEDGE_STAND_IN/.test(read('apps/7694820.js')), 'the stand-in is for a developer\'s own machine only');
});
(async () => { for (const t of tests) await t(); if (!process.exitCode) console.log('knowledge: ' + passed + ' tests passed'); })();
