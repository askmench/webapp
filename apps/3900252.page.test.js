// Reviews, its part of the page (apps/3900252.page*.js): its addresses, the chart of the tab Sentiment and the headings of the table. Run: node apps/3900252.page.test.js
// What Mench is, in full: https://mench.com/about
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path');
let passed = 0; const test = (name, fn) => { try { fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n', e); process.exitCode = 1; } };
const read = f => fs.readFileSync(path.join(__dirname, f), 'utf8'), say = (h, t, ...v) => t.replace(/\{\}/g, () => v.shift());
const lists = { ReviewCategories: ['Cleanliness', 'Accuracy', 'CheckIn', 'Communication', 'Location', 'Value', 'Comfort', 'Facilities', 'Staff'], ReviewColumns: ['came', 'wrote', 'listing', 'rating', 'words', 'Cleanliness'], ReviewTrendBy: ['week', 'month', 'quarter'], RatingsCleanerColumns: ['cleaner', 'average', 'ratings', 'found', 'cleanings'] };
// what the page shares, stood in for: whatever these parts call and no test here is about does nothing
const has = { say, decides: require('../numbers').of, esc: x => String(x ?? '').replace(/&/g, '&amp;').replace(/"/g, '&quot;'), n: String, low: x => String(x).toLowerCase(), W: x => x, Tx: say, Hx: say, urlOf: v => '/' + v, icon: x => '<' + x + '>', pfPill: () => '', ME: { kept: {} }, views: {}, saves: {}, windowOnce: f => f, dayOf: d => d.toISOString().slice(0, 10),
  menuChoices: l => (lists[l] || []).map(key => ({ key, name: key, about: '', cover: '' })), menuPairs: l => (lists[l] || []).map(k => [k, k]), menuSay: (l, k) => k, menuHeads: l => (lists[l] || []).map(k => '<th>' + k + '</th>').join(''), menuCells: (l, cells) => (lists[l] || []).map(k => cells[k] || '').join(''), document: { addEventListener() {} } };
const env = new Proxy(has, { has: (t, k) => typeof k === 'string' && (k in t || !(k in globalThis)), get: (t, k) => (k === Symbol.unscopables ? undefined : k in t ? t[k] : () => '') });
const page = new Function('env', 'with (env) {' + ['3900252.page.js', '3900252.page.cleaned.js', '3900252.page.sentiment.js', '3900252.page.table.js'].map(read).join('\n') + '\nreturn { rt, rtTo, rtShow, rtHigh, rvTrend, rvHead, rvCols, rvClose, rvGap, rvRated, rvTicks, rtTicks, rvSay, rtCleaners, rtOpen: tag => rtOpen(tag) }; }')(env);
const at = o => { page.rt.q = { tab: 'sentiment', ...o }; }, asked = href => Object.fromEntries(new URL(href.replace(/&amp;/g, '&'), 'https://mench.com').searchParams);

test('what narrows every tab goes along from one to the next, and what narrows the table alone does not', () => {
  at({ tab: 'ratings', channel: 'airbnb', by: 'written', from: '2026-10-01', to: '2026-11-30', min: '9', sort: 'rating' });
  assert.deepStrictEqual(asked(page.rtTo({ tab: 'patterns' })), { tab: 'patterns', channel: 'airbnb', by: 'written', from: '2026-10-01', to: '2026-11-30' });
  assert.deepStrictEqual(asked(page.rtTo({ tab: 'sentiment' })), { channel: 'airbnb', by: 'written', from: '2026-10-01', to: '2026-11-30' }, 'the tab the app opens on is not said');
  at({}); assert.strictEqual(page.rtTo({ tab: 'sentiment' }), '/channels'); assert.deepStrictEqual(asked(page.rtShow({ sort: 'Staff' })), { tab: 'ratings', inwindow: '1', sort: 'Staff' }, 'a number leads to the reviews behind it, and to no others');
});
test('a rating is high, middling or low by the number as it is written', () => { assert.deepStrictEqual([10, 8.96, 8.94, 7.96, 7.94, 1].map(page.rtHigh), ['hi', 'hi', 'mid', 'mid', 'lo', 'lo']); });
test('the chart: from the lowest to a perfect 10, a stretch nobody rated passed over, a point by itself a dot, and one line alone where its name is pressed', () => {
  const t = { unit: 'week', starts: ['2026-12-07', '2026-12-14', '2026-12-21'], whole: [[8, 4], [null, 0], [10, 1]], of: { Cleanliness: [[6.4, 2], [null, 0], [9, 1]], Staff: [[null, 0], [7, 1], [null, 0]] } }, line = (html, cls) => (new RegExp('<path class="' + cls + '" d="([^"]*)"').exec(html) || [])[1];
  page.rt.only.clear(); const html = page.rvTrend(t); assert.match(html, /data-rvplot="6"/); assert.deepStrictEqual([...html.matchAll(/<span style="top:([\d.]+)%">(\d+)<\/span>/g)].map(m => m[1] + ' ' + m[2]), ['100.00 6', '75.00 7', '50.00 8', '25.00 9', '0.00 10']);
  assert.strictEqual(line(html, 'all'), 'M0.00 50.00L100.00 0.00'); assert.strictEqual(line(html, 'c1'), 'M0.00 90.00L100.00 25.00'); assert.match(html, /<i class="rvdot c9" style="left:50\.00%;top:75\.00%">/); assert.strictEqual((html.match(/rvdot/g) || []).length, 1);
  assert.strictEqual((html.match(/<tr>/g) || []).length, 4, 'and all of it in a table'); assert.ok(!/ off"/.test(html));
  page.rt.only.add('Cleanliness'); const one = page.rvTrend(t); page.rt.only.clear(); assert.ok(line(one, 'all off') && line(one, 'c1') && !/<i class="rvdot/.test(one)); assert.match(one, /data-rvline="Cleanliness" aria-pressed="true"/);
});
test('a site that alone asks for something is named, unless its reviews are the only ones', () => {
  at({}); const of = (key, sites) => ({ key, n: 3, rating: 8, was: null, sites }); assert.deepStrictEqual([...page.rvRated({ categories: [of('Location', ['Airbnb', 'Booking.com']), of('Staff', ['Booking.com'])] }).matchAll(/<small>([^<]*) alone asks/g)].map(m => m[1]), ['Booking.com']);
  assert.ok(!/alone asks/.test(page.rvRated({ categories: [of('Location', ['Booking.com']), of('Staff', ['Booking.com'])] })));
});
test('what guests ticked: what did not please them before what did, each leading to its reviews; and on a review, what its guest ticked', () => {
  at({ channel: 'airbnb' }); const html = page.rvTicks({ ticked: { of: 3, list: [{ h: '441', name: 'Quiet', feel: 1, n: 3 }, { h: '451', name: 'Dust & hair', feel: -1, n: 1, toward: ['Cleanliness'] }] } });
  assert.deepStrictEqual([...html.matchAll(/<a class="rtchip (\w+)" href="([^"]*)" title="([^"]*)">([^<]*) <b>(\d+)<\/b>/g)].map(m => [m[1], asked(m[2]), m[4], m[5], m[3]]), [['lack', { tab: 'ratings', channel: 'airbnb', inwindow: '1', ticked: '451' }, 'Dust &amp; hair', '1', 'Counts toward Cleanliness'], ['praise', { tab: 'ratings', channel: 'airbnb', inwindow: '1', ticked: '441' }, 'Quiet', '3', 'Counts toward no pattern yet']]);
  assert.deepStrictEqual([page.rvTicks({ ticked: { of: 0, list: [] } }), page.rvTicks({})], ['', ''], 'and nothing where nobody ticked anything'); assert.match(page.rtTicks({ ticked: [{ h: '441', name: 'Quiet', feel: 1 }] }), /class="rtchip praise"/); assert.strictEqual(page.rtTicks({}), '');
});
test('how far a number moved, in one decimal as both are written, and nothing where there is nothing to compare with', () => {
  assert.match(page.rvGap(8.26, 8.04), /rvgap up".*↑ 0\.3</); assert.match(page.rvGap(7, 8.1), /rvgap down".*↓ 1\.1</); assert.match(page.rvGap(8.01, 8.04), />=</); assert.strictEqual(page.rvGap(8, null), '');
});
test('a heading puts the table in its order, and the one it is in turns it round', () => {
  const heads = () => Object.fromEntries([...page.rvHead(page.rvCols()).matchAll(/<th scope="col"([^>]*)>(?:<a data-keep href="([^"]*)">)?(\w+)/g)].map(m => [m[3], [m[2] ? asked(m[2]) : null, (/aria-sort="(\w+)"/.exec(m[1]) || [])[1]]]));
  at({ tab: 'ratings' }); let h = heads(); assert.deepStrictEqual(Object.keys(h), ['came', 'wrote', 'listing', 'rating', 'words'], 'the columns there are at first'); assert.deepStrictEqual(h.came, [{ tab: 'ratings', sort: 'came', turn: '1' }, 'descending']); assert.deepStrictEqual(h.rating, [{ tab: 'ratings', sort: 'rating' }, undefined]); assert.strictEqual(h.listing[0], null);
  at({ tab: 'ratings', sort: 'Cleanliness' }); h = heads(); assert.deepStrictEqual(h.Cleanliness, [{ tab: 'ratings', sort: 'Cleanliness', turn: '1' }, 'ascending'], 'what it is in the order of is a column of it, chosen or not'); assert.deepStrictEqual(h.came[0], { tab: 'ratings' });
  at({ tab: 'ratings', by: 'written' }); assert.strictEqual(heads().wrote[1], 'descending', 'by the day they were written, that is its order');
});
test('the tab Cleaners: beside what the guests said, how the cleanings were found by whoever inspected one, as the share of a perfect 5 and of how many cleanings', () => {
  at({ tab: 'cleaners' }); const row = { cover: '', ratings: 2, rating: 7.5, of: 2, spread: [0, 0, 0, 0, 0, 1, 0, 0, 1, 0], last: '2026-12-30T10:00:00.000Z' }, html = page.rtCleaners({ last: 10, rows: [{ ...row, h: 'Bo', name: 'Bo', done: 4, found: { rating: 4, of: 3, total: 3, cleanings: 2 } }, { ...row, h: 'Cy', name: 'Cy', done: 1 }] });
  const cells = [...html.matchAll(/<tr>(.*?)<\/tr>/g)].slice(1).map(m => [...m[1].matchAll(/<td class="num">(.*?)<\/td>/g)].map(c => c[1].replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()));
  assert.deepStrictEqual(cells.map(c => [c[2], c[3]]), [['80% 2 of 4', '4'], ['–', '1']], 'four stars of five are 80%, and nobody looked at the other one yet');
});
test('a review is said without the empty lines in it', () => assert.strictEqual(page.rvClose('A\n\nB\n \nC\nD'), 'A\nB\nC\nD'));
// the window of a rating: what is to be learned of it is kept as a skill from there, by whoever is in a project and where the site has the press. The window closes as it is pressed, since the other opens in its place
const pressed = async places => { let body = ''; Object.assign(has, { ME: { kept: {}, places }, doEntry: () => ({ name: 'Keep as a Skill' }), menuPairs: () => [], ask: async () => ({ window: 100, rating: { tag: 'Stay1Review', rating: 7, words: 'The shower was cold', reasons: [], tasks: [], read: true } }), dialog: (title, pic, html) => { body = html; return { classList: { add() {}, remove() {} }, addEventListener() {} }; } }); await page.rtOpen('Stay1Review'); return (/<button[^>]*data-skkeep[^>]*>[^<]*/.exec(body) || [])[0]; };
(async () => { const [yes, no] = [await pressed(2), await pressed(0)]; test('a rating is kept as a skill from its window, by whoever is in a project', () => assert.deepStrictEqual([yes, no], ['<button type="button" class="btn line" data-close data-skkeep="Stay1Review">Keep as a Skill', undefined])); console.log(process.exitCode ? 'the page of Reviews: some tests failed' : 'the page of Reviews: ' + passed + ' tests passed'); })();
