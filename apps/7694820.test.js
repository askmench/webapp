// Knowledge (apps/7694820.js, apps/7694820.browser.js): a file's words read by fixed rules, the rules that need no
// database, a web address read through a stand-in for the network, and that it is wired where it must be.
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
  const single = await K.pdfText(pdf(pages(packed('BT /F1 12 Tf 72 720 Td (A host tells each guest of it before they book.) Tj ET'), '<< /Type /Font /Subtype /TrueType /Encoding /WinAnsiEncoding /ToUnicode 6 0 R >>', [packed('begincmap 1 begincodespacerange <0000> <FFFF> endcodespacerange 2 beginbfchar <41> <0041> <20> <0020> endbfchar endcmap')])));
  assert.strictEqual(single.text, 'A host tells each guest of it before they book.', 'a font of single letters is read letter by letter, whatever its table says of the range of its codes');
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
  assert.strictEqual((await K.read(zipped('book.odt', { 'content.xml': '<x/>' }), lib)).why, 'kind');
});
// a file of Office as it is packed: its parts by name
const zipped = (name, parts) => Object.assign(new Blob(lib.zipStore(Object.entries(parts).map(([n, xml]) => ({ name: n, bytes: new TextEncoder().encode(xml), at: 0 })))), { name });
const RATES = zipped('Rates 2027.xlsx', {
  'xl/workbook.xml': '<workbook><workbookPr/><sheets><sheet name="Rates &amp; fees" sheetId="1" r:id="rId1"/><sheet name="Mine" sheetId="2" state="hidden" r:id="rId2"/><sheet name="Codes" sheetId="3" r:id="rId3"/><sheet name="Empty" sheetId="4" r:id="rId4"/></sheets></workbook>',
  'xl/_rels/workbook.xml.rels': '<Relationships><Relationship Id="rId1" Target="worksheets/sheet1.xml"/><Relationship Target="/xl/worksheets/two.xml" Id="rId2"/><Relationship Id="rId3" Target="worksheets/sheet3.xml"/></Relationships>',
  'xl/styles.xml': '<styleSheet><numFmts><numFmt numFmtId="164" formatCode="d\\ mmm&quot; of &quot;yyyy"/><numFmt numFmtId="165" formatCode="[Red]0.00&quot; days&quot;"/></numFmts><cellStyleXfs><xf numFmtId="14"/></cellStyleXfs><cellXfs><xf numFmtId="0"/><xf numFmtId="164"/><xf numFmtId="165"/><xf numFmtId="20"/></cellXfs></styleSheet>',
  'xl/sharedStrings.xml': '<sst><si><t>Home</t></si><si><r><t xml:space="preserve">A </t></r><r><t>night</t></r></si><si><t>From</t></si><si><t>Loft</t><rPh sb="0" eb="1"><t>no</t></rPh></si><si/><si><t>Pets</t></si></sst>',
  'xl/worksheets/sheet1.xml': '<sheetData><row r="1"><c r="A1" t="inlineStr"><is><t>What our homes cost</t></is></c></row><row r="2"/><row r="3"><c r="A3" t="s"><v>0</v></c><c r="B3" t="s"><v>1</v></c><c r="C3" t="s"><v>2</v></c><c r="D3" t="s"><v>5</v></c><c r="E3" t="str"><v>Late out</v></c></row><row r="4"><c r="A4" t="s"><v>3</v></c><c r="B4" s="2"><v>0.30000000000000004</v></c><c r="C4" s="1" t="n"><v>46388</v></c><c r="D4" t="b"><v>1</v></c><c r="E4" s="3"><v>0.5</v></c><c r="G4"><f>1/0</f><v>7</v></c></row><row><c><v>12</v></c><c t="e"><v>#REF!</v></c><c s="1"><v>46388.75</v></c></row></sheetData>',
  'xl/worksheets/two.xml': '<sheetData><row><c><v>13</v></c></row></sheetData>', 'xl/worksheets/sheet3.xml': '<sheetData><row><c r="B1" t="str"><v>Front door 0482</v></c></row><row><c r="B2"><v>4821</v></c></row></sheetData>' });
test('a spreadsheet: each sheet under its name, each row saying what its cells are called, a day as a day, and nothing of a sheet that is hidden', async () => {
  const r = await K.read(RATES, lib); assert.deepStrictEqual([r.kind, r.title, r.why], ['xlsx', 'Rates 2027', '']);
  assert.strictEqual(r.text, '## Rates & fees\n\nWhat our homes cost\nHome: Loft; A night: 0.3; From: 2027-01-01; Pets: TRUE; Late out: 12:00; 7\nHome: 12; From: 2027-01-01 18:00\n\n## Codes\n\nFront door 0482\n4821');
  assert.strictEqual(K.tableText([['1', '2'], ['3', '4']]), '1 | 2\n3 | 4', 'a table that names no columns is said cell by cell'); assert.strictEqual(K.tableText([]), '');
  const had = K.MOST.inflated; K.MOST.inflated = 900; try { assert.deepStrictEqual([(await K.read(RATES, lib)).why, (await K.read(RATES, lib)).text], ['large', ''], 'no more is unpacked than a file may hold'); } finally { K.MOST.inflated = had; }
});
test('a file that holds a table is given as its rows, each with the number it has there: the sheets of an Excel file, or a text whose cells a comma, a semicolon or a tab keeps apart', async () => {
  const t = await K.tables(RATES, lib); assert.deepStrictEqual([t.why, t.sheets.map(s => [s.name, s.at]), t.sheets[0].rows[2]], ['', [['Rates & fees', [1, 3, 4, 5]], ['Codes', [1, 2]]], ['Loft', '0.3', '2027-01-01', 'TRUE', '12:00', '', '7']]); assert.deepStrictEqual(t.sheets[1].rows, [['', 'Front door 0482'], ['', '4821']], 'a cell stands in its column');
  const text = async (words, name = 'list.csv') => { const r = await K.tables(fileOf(name, new TextEncoder().encode(words)), lib); return r.why || [r.sheets[0].rows, r.sheets[0].at]; };
  assert.deepStrictEqual(await text('\uFEFFName,Notes\r\n\r\n"Diaz, Ana","Says ""hello"",\nthen goes"\r\nBen,\r\n'), [[['Name', 'Notes'], ['Diaz, Ana', 'Says "hello",\nthen goes'], ['Ben', '']], [1, 3, 4]]);
  assert.deepStrictEqual([await text('Name;City\nAna, Ben;Oslo'), await text('Name\tCity\nAna\tOslo'), await text('Name\nAna')], [[[['Name', 'City'], ['Ana, Ben', 'Oslo']], [1, 2]], [[['Name', 'City'], ['Ana', 'Oslo']], [1, 2]], [[['Name'], ['Ana']], [1, 2]]]);
  assert.deepStrictEqual([await text(' \n,,\n'), (await K.tables(fileOf('old.xls', Buffer.from([0xD0, 0xCF, 0x11, 0xE0])), lib)).why, (await K.tables(fileOf('photo.jpg', Buffer.from([0xFF, 0xD8, 0, 0, 1])), lib)).why, (await K.tables(zipped('x.docx', { 'word/document.xml': '<w/>' }), lib)).why], ['empty', 'olddoc', 'kind', 'kind']);
});
test('a presentation: what each slide says under its title, in the order it is shown in, and nothing of a slide that is hidden', async () => {
  const box = (type, ...lines) => '<p:sp><p:nvSpPr><p:nvPr>' + (type ? '<p:ph type="' + type + '"/>' : '') + '</p:nvPr></p:nvSpPr><p:txBody>' + lines.map(l => '<a:p><a:r><a:rPr/><a:t>' + l + '</a:t></a:r></a:p>').join('') + '</p:txBody></p:sp>', slide = (more, ...boxes) => '<p:sld' + more + '><p:cSld>' + boxes.join('') + '</p:cSld></p:sld>';
  const r = await K.read(zipped('Rules.pptx', { 'ppt/presentation.xml': '<p:presentation><p:sldIdLst><p:sldId id="1" r:id="rId3"/><p:sldId id="2" r:id="rId1"/><p:sldId id="3" r:id="rId2"/></p:sldIdLst></p:presentation>', 'ppt/_rels/presentation.xml.rels': '<Relationships><Relationship Id="rId1" Target="slides/slide1.xml"/><Relationship Id="rId2" Target="slides/slide2.xml"/><Relationship Id="rId3" Target="slides/slide3.xml"/></Relationships>',
    'ppt/slides/slide1.xml': slide('', box('sldNum', '2'), box('', 'No parties &amp; no events', 'Ask us</a:t></a:r><a:br/><a:r><a:t>first'), box('title', 'Quiet hours')), 'ppt/slides/slide2.xml': slide(' show="0"', box('title', 'Not shown')),
    'ppt/slides/slide3.xml': slide('', box('ctrTitle', 'House rules'), '<p:graphicFrame><a:tbl><a:tr h="1"><a:tc><a:txBody><a:p><a:r><a:t>What</a:t></a:r></a:p></a:txBody></a:tc><a:tc><a:txBody><a:p><a:r><a:t>Fee</a:t></a:r></a:p></a:txBody></a:tc></a:tr><a:tr h="1"><a:tc><a:txBody><a:p><a:r><a:t>Lost key</a:t></a:r></a:p></a:txBody></a:tc><a:tc><a:txBody><a:p><a:r><a:t>$120</a:t></a:r></a:p></a:txBody></a:tc></a:tr></a:tbl></p:graphicFrame>') }), lib);
  assert.deepStrictEqual([r.kind, r.why, r.text], ['pptx', '', '## House rules\n\nWhat: Lost key; Fee: $120\n\n## Quiet hours\n\nNo parties & no events\nAsk us\nfirst']);
});
test('on the server a file is read in a thread of its own, and one that takes longer than it may is given up', async () => {
  const read = require('./7694820.read'), numbers = require('../numbers'), bytes = new Uint8Array(await RATES.arrayBuffer()); const [a, b] = await Promise.all([read('Rates 2027.xlsx', bytes), read('notes.md', Buffer.from('# Hi\n\nWords.'))]); assert.ok(/Home: Loft/.test(a.text) && !a.why); assert.deepStrictEqual(b, { text: '# Hi\n\nWords.', why: '' });
  assert.strictEqual((await read('photo.jpg', Buffer.from([0xFF, 0xD8, 0, 0, 1]))).why, 'kind');
  const was = numbers.use({ now: new Map([['secondsafilemaytaketoread', 0.001], ['largestfileunpackedinmb', 60]]), lost: [], missing: [] }); try { assert.deepStrictEqual(await read('Rates 2027.xlsx', bytes), { text: '', why: 'long' }); } finally { numbers.use(was); }
});
test('a page of HTML: its title, its article, and none of its scripts, menus or footers', () => {
  const d = K.htmlDoc('<!doctype html><html><head><title>Parking &amp; Access &ndash; Guide</title><script>var a = "<p>no</p>";</script></head><body><nav><a href="/">Home</a></nav><article><h1>Parking</h1><p>Stall 12 &mdash; behind the building.</p><h2>Visitors</h2><ul><li>V1 to V4</li><li>Two hours</li></ul>' + '<p>The laneway is narrow, so reverse in and fold the mirrors.</p>'.repeat(8) + '</article><footer>Footer</footer></body></html>', lib.plain);
  assert.strictEqual(d.title, 'Parking & Access – Guide');
  assert.ok(d.text.startsWith('# Parking\n\nStall 12 — behind the building.\n\n## Visitors\n\n- V1 to V4\n- Two hours\n\nThe laneway'), d.text.slice(0, 120));
  assert.ok(!/Home|Footer|var a/.test(d.text));
});
test('a file is known by how it begins: text as written, and what is no kind this reads says so', async () => {
  const t = await K.read(fileOf('intents.md', Buffer.from('﻿# Notes\n\nWater on Mondays.\r\n', 'utf8')), lib);
  assert.deepStrictEqual([t.kind, t.title, t.text, t.why], ['text', 'intents', '# Notes\n\nWater on Mondays.', '']);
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
test('a part and a document as intents: the limit right under the name, and no sign in a file\'s words references anything', () => {
  const p = S.partText(7, 'Guide, part 1', 'Ask @Shervin or see #Rules.\n;@9\n```\ncode\n```').split('\n');
  assert.deepStrictEqual(p.slice(0, 3), ['Guide, part 1', ';@7', '']);
  assert.ok(!/[@#](?=[A-Za-z0-9])/.test(p.slice(3).join('\n')), 'every @ and # of the file is made inert');
  assert.ok(!S.partText(0, 'Guide, part 1', 'words').includes(';@'), 'a document for everyone carries no limit');
  const root = S.rootText({ only: 7, title: 'Guide @x', about: 11, app: 12, value: 'f:0123456789abcdef:guide.pdf', leads: [101, 102], said: 'From the file guide.pdf.' }).split('\n');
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
// The documents of a repository (apps/7694820.step.js)
const R = require('./7694820.step'), D = require('./3303');
test('a document is cut at its headings: a part says one thing, short sections stand together, and a block of code holds no heading', () => {
  const para = 'Words that say something of this section, and go on for a while so that it fills a part. '.repeat(8);
  const d = R.partsOf('# The guide\n\nWhat it is.\n\n## First\n\n' + para + '\n\n## Second\n\n' + para + '\n\n```\n# a remark in code\n```\n\n### Under it\n\nShort.\n\n## Third\n\n' + para.repeat(4));
  assert.strictEqual(d.title, 'The guide'); assert.deepStrictEqual(d.parts.map(p => p.title), ['The guide', 'Second', 'Third', 'Third, 2']);
  assert.ok(/^# The guide/.test(d.parts[0].text) && /## First/.test(d.parts[0].text) && /a remark in code/.test(d.parts[1].text) && /### Under it/.test(d.parts[1].text) && d.parts.every(p => p.text.length <= R.MOST.each + 8));
  assert.deepStrictEqual([R.partsOf('Mench\n=====\n\nA network.').title, R.partsOf('No heading, only words.').title, R.partsOf('Mench\n=====').parts.length, R.partsOf(' \n').parts.length], ['Mench', '', 1, 0]);
  assert.strictEqual(R.partsOf('| a | b |\n|---|---|\n| 1 | 2 |').title, '', 'a line in a table draws no title');
});
test('a path and its mark as the value of a reference, and which documents are meant', () => {
  const mark = '0123456789abcdef'; for (const p of ['docs/ai.md', 'My intents #1 @home 50%.md', 'é/ü.txt', 'a  b.md']) { const v = R.valueOf(mark, p); assert.ok(!/[@#\s]/.test(v.split(' ').slice(2).join(' ')), v); assert.deepStrictEqual(R.valueRead(v), { mark, name: p }); }
  assert.strictEqual(R.valueRead(S.sourceValue('w', mark, 'https://a.example')), null); assert.deepStrictEqual(S.sourceRead(S.sourceValue('f', mark, 'A guide.pdf')), { kind: 'f', mark, name: 'A guide.pdf' });
  const files = [{ path: 'README.md', mark, size: 5 }, { path: 'docs/a.md', mark, size: 7 }, { path: 'docs/b/c.md', mark, size: 9 }, { path: 'x/y.md', mark, size: 1 }];
  assert.strictEqual(R.markOf(files), R.markOf([...files].reverse())); assert.notStrictEqual(R.markOf(files), R.markOf(files.slice(1)));
  assert.deepStrictEqual(R.foldersOf(files).map(f => [f.under, f.n, f.size]), [['', 4, 22], ['docs/', 2, 16], ['./', 1, 5], ['x/', 1, 1]]); assert.strictEqual(R.foldersOf(files.slice(1, 3)).length, 1);
  const many = Array.from({ length: 300 }, (v, i) => ({ path: 'docs/' + (i < 220 ? 'api/v' + i % 2 : 'how') + '/p' + i + '.md', mark, size: 1 })); assert.deepStrictEqual(R.foldersOf(many).map(f => [f.under, f.n]), [['', 300], ['docs/', 300], ['docs/api/', 220], ['docs/api/v0/', 110], ['docs/api/v1/', 110], ['docs/how/', 80]], 'a folder that holds more than is kept is offered by the folders in it');
  assert.deepStrictEqual(['', './', 'docs/', '/docs/', '../x/', 'docs', 'a/../b/'].map(R.underOf), ['', './', 'docs/', 'docs/', null, null, null]);
  assert.deepStrictEqual(['README.md', 'docs/b/c.md'].map(p => [R.inFolder(p, ''), R.inFolder(p, './'), R.inFolder(p, 'docs/')]), [[true, true, false], [true, false, true]]);
  assert.deepStrictEqual(['README.md', 'readme', 'docs/a.rst', 'intents.txt', 'LICENSE.md', 'requirements-dev.txt', 'node_modules/x/README.md', '.github/a.md', 'web/dist/a.md', 'app.js'].map(D.isDocument), [true, true, true, true, false, false, false, false, false, false]);
  const intent = R.intentText({ title: '# Uses @x', only: 7, refs: ['@5'], leads: [9], words: '#Rules @Shervin' }).split('\n'); assert.deepStrictEqual(intent.slice(1, 5), [';@7', '@5', '#9', '']); assert.ok(!/[@#](?=[A-Za-z0-9])/.test(intent[0] + intent[5]));
  assert.strictEqual(R.saying('A title\n;@7\n@5\n\nWords.'), R.saying('A title\n;@7\n\nWords.\n@4321'), 'a reference alone on a line is not what it says');
});
// On a real database, with a repository, a connection and the writing of an intent stood in for
async function whole(url) {
  const { Pool } = require('pg'), born = require('../born'), pool = new Pool({ connectionString: url, max: 1 }), q = async (sql, args) => (await pool.query(sql, args)).rows, N = Number, U = {}; class Say extends Error {}
  try {
    await q('DROP SCHEMA IF EXISTS mench CASCADE'); for (const f of ['schema.sql', 'first.sql']) await q(fs.readFileSync(path.join(__dirname, '..', 'db', f), 'utf8'));
    for (const [id, h, kind] of [[4228, 'NextType', 4486], [31835, 'MentionType', 13550], [27984, 'AnyType', 13550]]) { await q(`SELECT mench.append(12274, 12274, 12274, p_id => $1, p_value => $2)`, [id, '@' + h + '\n\n' + h]); await q(`SELECT mench.append(12274, 12274, 4230, p_entity_in => $1, p_entity_out => $2)`, [kind, id]); }
    for (const h of ['Shervin', 'MENCH', 'KnowledgeSources', 'PMSRepositories', 'PMSTitle', 'PMSBranch', 'PMSVisibility', 'PMSFolders', 'Hub', 'Repo', 'Drive', 'Handbook']) U[h] = N((await q(`SELECT mench.append(12274, 12274, 12274, p_value => $1) AS id`, ['@' + h + '\n\n' + h]))[0].id);
    const link = (by, type, c) => q(`SELECT mench.append($1, $2, $3, p_entity_in => $4, p_entity_out => $5, p_intent_in => $6, p_intent_out => $7, p_num => $8, p_value => $9)`, [U.MENCH, by, type, c.ui || null, c.uo || null, c.pi || null, c.po || null, c.num || null, c.v || null]);
    await link(U.Hub, 4230, { ui: U.PMSRepositories, uo: U.Repo, v: '99\nabc' }); for (const [f, v] of [['PMSTitle', 'ask/web'], ['PMSBranch', 'main'], ['PMSVisibility', 'Private']]) await link(U.Hub, 4230, { ui: U[f], uo: U.Repo, v });
    // an intent written: its lines that reference become links, as publish.js makes them
    let intents = 0; const writeOne = async (run, { me, text, edit, hashtag }) => { const [was] = edit ? await run('SELECT version, hashtag, entity_creator AS creator FROM mench.active_intents WHERE id = $1', [edit]) : []; assert.ok(!was || N(was.creator) === me.id, 'an intent is written again by whoever wrote it'); intents++;
      const add = async (c, p) => N((await run(`SELECT mench.append($1, $2, $3, p_entity_in => $4, p_intent_in => $5, p_intent_out => $6, p_num => $7, p_value => $8, p_replaces => $9) AS id`, [U.MENCH, me.id, c.type, c.ui || null, p || null, c.po || null, c.num || null, c.v || null, c.replaces || null]))[0].id);
      const tag = was ? was.hashtag : hashtag || 'S' + intents, id = await add({ type: 12273, v: '#' + tag + '\n' + text, replaces: was ? was.version : null }, edit), intent = edit || id; let num = 0;
      if (edit) for (const l of await run('SELECT id FROM mench.active_links WHERE intent_in = $1', [intent])) await add({ type: 44395, replaces: l.id });
      for (const l of text.split('\n')) { const m = /^(;?)([@#])(\d+)(?: (.+))?$/.exec(l); if (m) await add({ type: m[2] === '#' ? 4228 : m[1] ? 27984 : 31835, ui: m[2] === '@' ? m[3] : null, po: m[2] === '#' ? m[3] : null, num: ++num, v: m[4] }, intent); }
      return { id: intent, hashtag: tag, limited: /^;@\d+$/m.test(text) || undefined }; };
    let at = 1, asked = [], fails = 0, reach = true; const files = new Map([['README.md', '# Web\n\nWhat it is.'], ['docs/long.md', '# Long\n\n' + ['One', 'Two', 'Three'].map(h => '## ' + h + '\n\n' + (h + ' is said here at some length. ').repeat(40)).join('\n\n')], ['docs/old.md', '# Old\n\nIt goes.'], ['app.js', 'x()']]), sha = t => require('crypto').createHash('sha1').update(t).digest('hex');
    const adapter = { documents: { kind: 'PMSRepositories', at: async () => { asked.push('at'); return 'c' + at; }, list: async () => { asked.push('list'); return { cut: false, files: [...files].filter(([p]) => D.isDocument(p)).map(([p, t]) => ({ path: p, mark: sha(t).slice(0, 16), size: t.length })) }; }, read: async (c, t, f) => { asked.push(f.path); if (fails && --fails === 0) throw Object.assign(new Error('GitHub did not answer'), { kind: 'network' }); return files.get(f.path); } } };
    born.forget(); const known = async () => ({ app: U.KnowledgeSources }), pms = { overview: async me => reach && me.id === U.Shervin ? [{ id: U.Hub, handle: 'Hub', name: 'Hub', own: true, ready: true, service: 'GitHub', adapter, kinds: new Map([['PMSRepositories', 'read']]) }] : [], clientFor: async id => { assert.strictEqual(id, U.Hub); return {}; } };
    let t = 0; const make = () => R({ q, pub: { Say, writeOne, freeTag: async (run, tag) => tag }, write: work => work(q), known, pms: () => pms, LIMITS: [27984], now: () => t }), site = { id: U.MENCH }, me = { id: U.Shervin }; let k = make();
    const settled = async (s = k) => { for (let i = 0; i < 200; i++) { const [r] = await s.roots(await known()); if (r && r.mark !== R.NONE) return r; await new Promise(done => setTimeout(done, 10)); } throw new Error('it was not read'); }, all = async () => (await q(`SELECT p.id, p.version, p.entity_creator AS creator, p.body, (SELECT count(*)::int FROM mench.active_links l WHERE l.intent_in = p.id AND l.entity_type = 27984 AND l.entity_in = $1) AS mine FROM mench.active_intents p WHERE p.body IS NOT NULL ORDER BY p.id`, [U.Shervin])).map(r => ({ ...r, title: r.body.split('\n')[0] }));
    assert.deepStrictEqual((await k.things(me)).map(x => [x.full, x.branch, x.open]), [['ask/web', 'main', false]]); assert.deepStrictEqual(await k.things({ id: U.MENCH }), []);
    // read whole, each intent kept to its member; then one request says that nothing changed
    assert.strictEqual((await k.add(site, me, { repository: 'Repo', under: '' }, me.id)).files, 3); await settled(); let now = await all();
    assert.deepStrictEqual(now.map(n => [n.title, N(n.creator) === me.id, n.mine]), [['ask/web', true, 1], ['Web (README.md)', false, 1], ['Long (docs/long.md)', false, 1], ['Two (docs/long.md)', false, 1], ['Three (docs/long.md)', false, 1], ['Long (docs/long.md)', false, 1], ['Old (docs/old.md)', false, 1]].map(x => x), 'his intent, an intent for each document and its parts');
    await assert.rejects(k.add(site, me, { repository: 'Repo', under: '' }, me.id), Say, 'not twice'); await assert.rejects(k.add(site, { id: U.MENCH }, { repository: 'Repo' }, 0), Say, 'nobody else\'s');
    asked = []; t += 60000; assert.strictEqual(await k.follow(site), ''); assert.deepStrictEqual(asked, ['at']); assert.strictEqual(await k.follow(site), ''); assert.deepStrictEqual(asked, ['at'], 'not before its minute');
    // one section changed, one document new, one gone: those are read, and the parts that say what they said stand
    const was = new Map(now.map(n => [N(n.id), N(n.version)])); files.set('docs/long.md', files.get('docs/long.md').replace('Two is said', 'Two was said')); files.set('docs/new.md', 'A page with no heading.'); files.delete('docs/old.md'); at++; asked = []; t += 60000;
    assert.strictEqual(await k.follow(site), '2 documents read again, 1 taken off'); assert.deepStrictEqual(asked, ['at', 'list', 'docs/long.md', 'docs/new.md']); now = await all();
    assert.deepStrictEqual(now.filter(n => was.get(N(n.id)) !== N(n.version)).map(n => n.title).sort(), ['Long (docs/long.md)', 'Two (docs/long.md)', 'ask/web', 'new (docs/new.md)'], 'written again: what changed, and what leads to it'); assert.ok(!now.some(n => /old\.md/.test(n.title)));
    // cut off half way (it did not answer): said, tried again later, and gone on with by another server from what stands
    for (let i = 0; i < 60; i++) files.set('more/' + String(i).padStart(2, '0') + '.md', '# Page ' + i + '\n\nWords of page ' + i); at++; asked = []; fails = 50; t += 60000; await k.follow(site); let [r] = await k.roots(await known());
    assert.ok(r.mark === R.NONE && /did not answer/.test((await k.said(r)).step.why)); const half = (await k.said(r)).files; assert.ok(half >= 20 && half < 63, String(half)); asked = []; await k.follow(site); assert.deepStrictEqual(asked, [], 'not at once'); k = make(); asked = []; await k.follow(site); [r] = await k.roots(await known());
    assert.strictEqual(asked.filter(x => /\.md$/.test(x)).length, 63 - half); assert.deepStrictEqual([r.mark === R.NONE, (await k.said(r)).files], [false, 63]);
    // another name for it; its connection gone; and its intent removed, with what it led to in the turns after
    await link(U.Hub, 4230, { ui: U.PMSTitle, uo: U.Repo, v: 'ask/site' }); t += 60000; await k.follow(site); [r] = await k.roots(await known()); assert.deepStrictEqual([r.name, r.mark === R.NONE], ['ask/site', false]);
    reach = false; k = make(); await k.follow(site); assert.ok(/connection is gone/.test((await k.said(r)).step.why)); assert.strictEqual((await k.said(r)).files, 63, 'kept as it stands'); reach = true;
    await k.remove(site, await known(), r); assert.strictEqual((await k.roots(await known())).length, 0); for (let i = 0; i < 300 && (await all()).length; i++) await new Promise(done => setTimeout(done, 10)); assert.deepStrictEqual(await all(), [], 'nothing of it is left'); passed++;
    // a folder of a Drive: it has no branch, its name is one word of a path, it is looked at as often as its connector says, and what holds no words is no document of it
    await link(U.Drive, 4230, { ui: U.PMSFolders, uo: U.Handbook, v: 'f1\nabc' }); await link(U.Drive, 4230, { ui: U.PMSTitle, uo: U.Handbook, v: 'Hand book' }); const held = new Map([['Rules/Pets', '# Pets\n\nTwo at the most.'], ['Rules/scan.pdf', null], ['Welcome', 'Come in.']]); let looks = 0; k = make();
    const drive = { documents: { kind: 'PMSFolders', whole: true, every: () => 300000, at: async () => 'd' + ++looks, list: async () => ({ cut: false, files: [...held].map(([p, x]) => ({ path: p, mark: sha(String(x)).slice(0, 16), size: 0 })) }), read: async (c, x, f) => held.get(f.path) } }; pms.clientFor = async () => ({});
    pms.overview = async () => [{ id: U.Drive, handle: 'Drive', name: 'Drive', own: true, ready: true, service: 'Google Drive', adapter: drive, kinds: new Map([['PMSFolders', 'read']]) }]; assert.deepStrictEqual((await k.things(me)).map(x => [x.full, x.branch || '', x.open]), [['Hand book', '', false]]);
    const h = await k.holds(me, 'Handbook'); assert.deepStrictEqual([h.name, h.whole, h.folders.map(f => [f.under, f.n, f.size])], ['Hand book', true, [['', 3, 0], ['Rules/', 2, 0], ['./', 1, 0]]]); await k.add(site, me, { repository: 'Handbook', under: 'Rules/' }, me.id); r = await settled(); assert.strictEqual(r.name, 'Hand book/Rules/');
    assert.deepStrictEqual((await all()).map(n => [n.title, N(n.creator) === me.id, n.mine]), [['Hand book/Rules', true, 1], ['Pets (Rules/Pets)', false, 1]]); held.set('Rules/Pets', '# Pets\n\nThree at the most.'); const n = looks; t += 60000; assert.strictEqual(await k.follow(site), ''); assert.strictEqual(looks, n, 'not before its time'); t += 240000; assert.strictEqual(await k.follow(site), '1 document read again');
    assert.ok((await all()).some(x => /Three at the most/.test(x.body))); await link(U.Drive, 4230, { ui: U.PMSTitle, uo: U.Handbook, v: 'Manual' }); t += 300000; await k.follow(site); [r] = await k.roots(await known()); assert.deepStrictEqual([r.name, r.mark === R.NONE, (await k.said(r)).files], ['Manual/Rules/', false, 1], 'by its new name, in the same folder of it'); passed++;
  } finally { born.forget(); await q('DROP SCHEMA IF EXISTS mench CASCADE').catch(() => {}); await pool.end(); }
}
(async () => { for (const t of tests) await t(); if (process.env.MENCH_TEST_PG) await whole(process.env.MENCH_TEST_PG).catch(e => { console.error('FAILED: a repository on a real database\n', e); process.exitCode = 1; });
  if (!process.exitCode) console.log('knowledge: ' + passed + ' tests passed' + (process.env.MENCH_TEST_PG ? '' : ' (set MENCH_TEST_PG to a scratch database for a repository kept in step)')); })();
