// Mappings, a tab of Listings (apps/3900242.js): what ties listings and where it comes from, which are one rental unit or look like one, who may say so, and what is written. On a stand-in Mench. Run: node apps/3900242.test.js
// What Mench is: https://mench.com/about
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path'), app = require('./3900242'), { writes } = require('../tools/standin');
class Say extends Error {} class Refuse extends Error {}
const SITE = { id: 9 }, ME = { id: 7 }, size = (beds, baths) => ({ up: 0, beds, baths, guests: 2, where: 'Vancouver', pic: '' });
// a flat listed three times, a house with two rooms that are let by themselves too, and a building of units
const LISTINGS = [{ id: 40, h: 'Building', t: 'Building', multi: true, ...size(0, 0) }, { id: 41, h: 'Unit1', t: 'Unit 1', ...size(1, 1), up: 40 }, { id: 42, h: 'Unit2', t: 'Unit 2', ...size(1, 1), up: 40 }, { id: 11, h: 'FlatB', t: 'Flat B', ...size(2, 1) }, { id: 10, h: 'Flat', t: 'Flat', ...size(2, 1) }, { id: 12, h: 'FlatC', t: 'Flat C', ...size(3, 1), inactive: true },
  { id: 20, h: 'House', t: 'House', ...size(4, 2) }, { id: 21, h: 'Room1', t: 'Room 1', ...size(1, 1) }, { id: 22, h: 'Room2', t: 'Room 2', ...size(1, 1) }];
const names = homes => homes.map(home => home.map(l => l.t));
const tie = (kind, a, b, by = 80) => ({ kind, a, b, by }), price = (a, b) => tie('MirrorPricing', a, b, 81), closes = (a, b) => tie('CalendarSync', a, b), ID = { SameRentalUnit: 5 }, kindOf = v => Object.keys(ID).find(k => '@' + ID[k] === v);
function world({ any = true, read = [], ends = [], priced = [] } = {}) {
  const links = []; let id = 100;
  const run = async (sql, args) => ({ rows: writes(sql, args, c => { if (c.replaces) links.find(l => l.id === c.replaces).gone = true; else links.push({ id: ++id, by: c.by, type: c.type, a: c.entity_in, b: c.entity_out, value: c.value }); return id; }) || [] });
  const live = () => links.filter(l => !l.gone), ties = () => live().map(l => ({ id: l.id, ...tie(kindOf(l.value), l.a, l.b, l.by) })), got = async () => ({ any, listings: LISTINGS.map(l => ({ ...l })), ties: ties() });
  const by = new Map([[80, { handle: 'GuestyHere', name: 'Guesty Here', cover: '', app: 'Guesty' }], [81, { handle: 'PricesHere', name: 'Prices Here', cover: '', app: 'PriceLabs' }], [7, { handle: 'Ana', name: 'Ana', cover: '', app: '' }]]);
  const at = app({ q: async () => [], pool: { connect: async () => ({ query: run, release() {} }) }, pub: { Say, Refuse }, born: { idOf: async (q, h) => ID[h] || 0 }, portfolio: { mayChange: async () => {}, payouts: got, linked: async () => ({ ...(await got()), ends, by, priced: [...read, ...priced].filter(l => l.kind === 'MirrorPricing'), over: new Map(LISTINGS.filter(l => l.up).map(l => [l.id, l.up])), called: id => ({ 40: 'Building', 50: 'Annex' }[id] || LISTINGS.find(l => l.id === id).t), links: [...read, ...ties()] }) } });
  const called = async () => { const r = await at.page(ME), t = new Map(r.listings.map(l => [l.h, l.t])); return { ...r, t, homes: k => r.groups[k].map(g => g.of.map(h => t.get(h))) }; };
  return { at, live, links, called, homes: async (k = 'unit') => (await called()).homes(k), map: (homes, kind = 'unit') => at.act(SITE, ME, { do: 'map', kind, homes }), take: (out, homes = [], kind = 'unit') => at.act(SITE, ME, { do: 'map', kind, homes, out, confirmed: true }) };
}
let passed = 0;
const test = async (name, fn) => { try { await fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n', e); process.exitCode = 1; } };
(async () => {
  await test('what links join, one to the next, is one home, by name; a multi-unit that is tied to nothing is none', () => {
    assert.deepStrictEqual(names(app.homesOf(LISTINGS, [])), [['Unit 1'], ['Unit 2'], ['Flat B'], ['Flat'], ['Flat C'], ['House'], ['Room 1'], ['Room 2']]);
    assert.deepStrictEqual(names(app.homesOf(LISTINGS, [{ a: 12, b: 10 }, { a: 10, b: 11 }])).slice(2), [['Flat', 'Flat B', 'Flat C'], ['House'], ['Room 1'], ['Room 2']]);
    assert.deepStrictEqual(names(app.homesOf(LISTINGS, [{ a: 10, b: 99 }, { a: 99, b: 11 }])).slice(2, 3), [['Flat', 'Flat B']], 'joined through a listing that is not shown');
  });
  await test('a multi-unit brings its units into a home, which is known by the multi-unit', () => {
    const homes = links => { const home = app.homesOf(LISTINGS, links).find(x => x.length > 1); return names([home, app.headsOf(home)]); };
    assert.deepStrictEqual(homes([{ a: 40, b: 20 }]), [['Building', 'House', 'Unit 1', 'Unit 2'], ['Building', 'House']]); assert.deepStrictEqual(homes([{ a: 40, b: 41 }]), [['Building', 'Unit 1', 'Unit 2'], ['Building']], 'by itself, tied to the first of them');
    assert.deepStrictEqual(homes([{ a: 41, b: 20 }]), [['House', 'Unit 1'], ['House', 'Unit 1']], 'a unit alone brings neither it nor the others');
  });
  await test('what looks like one rental unit: closed while the other is booked and of one size or one price, or closed with all the same others; never a house and its rooms', () => {
    const homes = app.homesOf(LISTINGS, []), like = (links, of = homes) => app.alike(of, links).map(x => [names(x.homes).flat(), x.sure]);
    assert.deepStrictEqual(like([closes(10, 11), closes(11, 10), closes(20, 21), closes(22, 20)]), [[['Flat B', 'Flat'], true]], 'the rooms close with the house, and not with one another');
    assert.deepStrictEqual(like([closes(10, 12)]), [[['Flat', 'Flat C'], false]], 'of another size, so it is asked with a question'); assert.deepStrictEqual(like([closes(10, 12), price(12, 10)]), [[['Flat', 'Flat C'], true]], 'and with one price it is not');
    assert.deepStrictEqual(like([closes(10, 12), closes(12, 20)]), [], 'one that closes with another besides is not'); assert.deepStrictEqual(like([price(10, 11)]), [], 'nor two that have one price and are booked apart');
    assert.deepStrictEqual(like([closes(10, 11), closes(10, 12), closes(11, 12)]), [[['Flat B', 'Flat', 'Flat C'], false]]); assert.deepStrictEqual(like([closes(21, 22), closes(40, 41)]), [[['Room 1', 'Room 2'], true]]); assert.deepStrictEqual(like([closes(40, 20), price(20, 40)], app.homesOf(LISTINGS, [{ a: 40, b: 41 }])), [[['Building', 'Unit 1', 'Unit 2', 'House'], true]], 'a multi-unit that is mapped is asked for as one');
    const mapped = app.homesOf(LISTINGS, [{ a: 10, b: 11 }]); assert.deepStrictEqual(like([closes(10, 11)], mapped), [], 'what is mapped already is not offered'); assert.deepStrictEqual(like([closes(10, 11), closes(11, 12), closes(10, 12)], mapped), [[['Flat', 'Flat B', 'Flat C'], false]], 'one more of a unit that is mapped is');
  });
  await test('two listings one of which follows the other are one line, the one that leads first, each kind with its way and who wrote it', () => {
    const is = id => LISTINGS.find(l => l.id === id), lines = links => app.pairsOf(links, is);
    assert.deepStrictEqual(lines([closes(10, 11), price(11, 10), closes(11, 10)]), [{ a: 11, b: 10, price: { way: '>', by: [81] }, calendar: { way: '=', by: [80] } }], 'the price leads, and each closes the other');
    assert.deepStrictEqual(lines([closes(11, 10), closes(20, 21), tie('SameRentalUnit', 10, 12, 7)]).map(l => [l.a, l.b, l.calendar.way]), [[11, 10, '>'], [20, 21, '>']], 'what a member says is no line of two');
    assert.deepStrictEqual(lines([price(10, 12), closes(12, 10)]).map(l => [l.a, l.price.way, l.calendar.way]), [[10, '>', '<']], 'a calendar that goes the other way'); assert.deepStrictEqual(lines([closes(12, 10), closes(10, 12)]).map(l => [l.a, l.b]), [[10, 12]], 'by name where neither leads');
  });
  await test('two with no link of a price between them have one price where their multi-units do, or where both follow a third', () => {
    // 1 and 2 are units of 100 and 200, 3 of 300 which nothing is said of; 200 gets the prices of 100, and so do 5 and 6
    const price$ = app.pricesOf([price(100, 200), price(100, 5), price(100, 6), price(7, 8)], new Map([[1, 100], [2, 200], [3, 300], [4, 100]])), say = (a, b) => { const r = price$(a, b); return r && [r.way, r.of, r.through, r.by]; };
    assert.deepStrictEqual(say(1, 2), ['>', [100, 200], 100, [81]]); assert.deepStrictEqual(say(2, 1), ['<', [200, 100], 100, [81]]); assert.deepStrictEqual(say(5, 6), ['=', [5, 6], 100, [81]]); assert.deepStrictEqual(say(2, 5), ['=', [200, 5], 100, [81]]);
    assert.deepStrictEqual([say(1, 3), say(1, 8), say(3, 3), say(1, 4)], [null, null, null, null], 'one with no price linked, another group, and two units of one multi-unit');
    const is = id => ({ id, t: 'L' + id }), [line] = app.pairsOf([closes(1, 2)], is, price$); assert.deepStrictEqual([line.price.way, line.price.through], ['>', 100]); assert.strictEqual(app.pairsOf([closes(100, 200), price(100, 200)], is, price$)[0].price.through, undefined, 'a link of their own is said as it is');
  });
  await test('two that close one another and have one price through their multi-units look like one, whatever their size', () => {
    const homes = [[{ id: 1, t: 'A', ...size(3, 2) }], [{ id: 2, t: 'B', ...size(2, 2) }], [{ id: 3, t: 'C', ...size(9, 9) }]], calendar = [closes(1, 2), closes(3, 1)], over = new Map([[1, 100], [2, 200]]), sure = priced => app.alike(homes, calendar, app.pricesOf(priced, over)).map(x => [names(x.homes).flat(), x.sure]);
    assert.deepStrictEqual(sure([price(100, 200)]), [[['A', 'B'], true]]); assert.deepStrictEqual(sure([]), []);
  });
  await test('mapping writes an Include link whose value names what it says, what no link joins yet, as the member, and never twice', async () => {
    const w = world(); await w.map([['FlatB', 'Flat'], ['Room1', 'Room2']]); assert.deepStrictEqual(w.live().map(l => [l.a, l.b, l.by, l.type, l.value]), [[10, 11, 7, 4230, '@5'], [21, 22, 7, 4230, '@5']]);
    assert.strictEqual((await w.map([['flat', '@FlatB']])).interactions, 0); await w.map([['FlatC', 'FlatB']]); assert.deepStrictEqual(await w.homes(), [['Flat', 'Flat B', 'Flat C'], ['Room 1', 'Room 2']]); assert.strictEqual(await w.at.count(ME), 2);
    await w.map([['Flat', 'Room2']]); assert.deepStrictEqual(await w.homes(), [['Flat', 'Flat B', 'Flat C', 'Room 1', 'Room 2']], 'two units become one'); assert.strictEqual(w.live().length, 4);
  });
  await test('a multi-unit is mapped with all its units: to others, or by itself, and is taken out with them', async () => {
    const w = world(); await w.map([['Building']]); assert.deepStrictEqual(w.live().map(l => [l.a, l.b]), [[40, 41]]); assert.deepStrictEqual(await w.homes(), [['Building']]); assert.strictEqual((await w.map([['Building']])).interactions, 0);
    await w.map([['House', 'Building', 'Unit2']]); assert.deepStrictEqual(w.live().map(l => [l.a, l.b]), [[40, 41], [40, 20]], 'a unit chosen beside its multi-unit is in it already'); assert.deepStrictEqual(await w.homes(), [['Building', 'House']]);
    await w.map([['House', 'Flat']]); await w.take(['Building']); assert.deepStrictEqual(await w.homes(), [['Flat', 'House']], 'and none of its units stays behind');
    const v = world(); await v.map([['Unit1', 'Flat']]); await v.map([['Building', 'House']]); assert.deepStrictEqual(await v.homes(), [['Building', 'Flat', 'House']]); await v.take(['House']); assert.deepStrictEqual(await v.homes(), [['Building', 'Flat']], 'what one of its units was mapped to stays with all of them');
  });
  await test('taking a listing out is confirmed, and the others stay one home whichever of them held it together', async () => {
    const w = world(); await w.map([['Flat', 'FlatB', 'FlatC', 'House'], ['Room1', 'Room2']]); assert.ok(w.live().slice(0, 3).every(l => l.a === 10));
    await assert.rejects(w.at.act(SITE, ME, { do: 'map', kind: 'unit', homes: [], out: ['Flat'] }), Say); await w.take(['Flat']); assert.deepStrictEqual(await w.homes(), [['Flat B', 'Flat C', 'House'], ['Room 1', 'Room 2']]);
    await w.take(['House'], [['FlatB', 'FlatC', 'Flat']]); assert.deepStrictEqual(await w.homes(), [['Flat', 'Flat B', 'Flat C'], ['Room 1', 'Room 2']], 'one out and one in, at once'); await w.take(['Room1', 'Room2']);
    await w.take(['Flat', 'FlatB']); assert.deepStrictEqual([await w.homes(), w.live().length], [[], 0]); assert.strictEqual((await w.take(['House'])).interactions, 0);
  });
  await test('two at the least, or one multi-unit, and nothing the member may not change', async () => {
    const w = world(); await assert.rejects(w.map([['Flat', 'Flat']]), Say); await assert.rejects(w.map([]), Say); await assert.rejects(w.map([['Unit1', 'Unit1']]), Say); await assert.rejects(w.map([['Flat', 'FlatB']], 'price'), Say, 'what a connection says is not theirs to say'); await assert.rejects(w.map([['Flat', 'FlatB']], ''), Say);
    await assert.rejects(w.map([['Flat', 'Nowhere']]), Refuse); await assert.rejects(w.at.act(SITE, ME, { do: 'erase', kind: 'unit' }), Say); assert.strictEqual(w.links.length, 0);
    await assert.rejects(w.at.page(null), Refuse); await assert.rejects(w.at.page({ id: 7, viaKey: true }), Refuse); await assert.rejects(w.at.act(SITE, { id: 7, viaKey: true }, { do: 'map', kind: 'unit', homes: [['Flat', 'FlatB']] }), Refuse);
    const none = await world({ any: false }).at.page(ME); assert.deepStrictEqual([none.may, none.pairs, none.groups, none.alike], [false, [], { unit: [] }, []]);
  });
  await test('the tab: every line of two with who wrote each link, every listing, the ones at the other end too, what the member said, and what looks like one rental unit', async () => {
    const far = { id: 60, h: 'Far', t: 'Far away', ...size(2, 1), off: true }, w = world({ read: [price(10, 11), closes(10, 11), closes(20, 21), closes(20, 22), closes(60, 12), closes(40, 41)], ends: [far] }), r = await w.called();
    assert.deepStrictEqual(r.pairs.map(x => [r.t.get(x.a), r.t.get(x.b), ...['price', 'calendar'].map(k => x[k] ? x[k].way + x[k].by.map(i => r.by[i].app).join() : '')]), [['Building', 'Unit 1', '', '>Guesty'], ['Far away', 'Flat C', '', '>Guesty'], ['Flat', 'Flat B', '>PriceLabs', '>Guesty'], ['House', 'Room 1', '', '>Guesty'], ['House', 'Room 2', '', '>Guesty']]);
    assert.deepStrictEqual(r.listings.map(l => [l.t, !!l.can]), [['Building', true], ['Far away', false], ['Flat', true], ['Flat B', true], ['Flat C', true], ['House', true], ['Room 1', true], ['Room 2', true], ['Unit 1', true], ['Unit 2', true]]);
    const l = h => r.listings.find(x => x.h === h); assert.deepStrictEqual([l('Unit1').up, l('Unit1').of, l('FlatC').inactive, l('Far').off, l('Building').units, l('Flat').id], ['Building', 'Building', true, true, 2, undefined]); assert.deepStrictEqual(r.alike, [{ of: ['FlatB', 'Flat'], sure: true }]);
    await w.map([['Flat', 'FlatB'], ['Room1', 'Room2', 'House']]); const now = await w.called(); assert.deepStrictEqual([now.alike, now.pairs.length, await w.at.count(ME)], [[], 5, 6], 'the two are a line already, the three are not');
    assert.deepStrictEqual(now.groups.unit.map(g => [g.of, g.by.map(i => now.by[i].name), g.seen]), [[['Flat', 'FlatB'], ['Ana'], true], [['House', 'Room1', 'Room2'], ['Ana'], undefined]]);
  });
  await test('and the tab says through which listing', async () => {
    const w = world({ read: [closes(41, 10)], priced: [price(10, 40)] }), r = await w.called(); assert.deepStrictEqual(r.pairs.map(x => [r.t.get(x.a), r.t.get(x.b), x.price]), [['Unit 1', 'Flat', { way: '<', by: [1], of: ['Building', 'Flat'], through: 'Flat' }]]);
  });
  // the page's side: its lines, and what its window is about to do (apps/3900242.page.mapping.js)
  const src = fs.readFileSync(path.join(__dirname, '3900242.page.mapping.js'), 'utf8'), cut = (a, b) => { const i = src.indexOf(a), j = src.indexOf(b, i); assert.ok(i >= 0 && j > i, a); return src.slice(i, j); };
  const page = data => new Function('menuChoices', 'mp', 'mw', 'urlOf', 'location', cut('  const mpKinds = ', '  views.mapping = ') + cut('  function mpLines() {', '  /* One line:') + cut('  function mwTake(', '  function mwDraw()') + ' return { mpLines, mpShown, mpAt, mpUrl, mwTake, mwAdd, mwDoes, mw, mp };')(
    () => [['', 'EveryListingLink'], ['price', 'MirrorPricing'], ['unit', 'SameRentalUnit'], ['calendar', 'CalendarSync']].map(([key, handle]) => ({ key, handle })), { data }, { kind: 'unit', on: [], had: [], q: '' }, () => '/listings?tab=mappings', { search: '?tab=mappings&type=sameRentalUnit' });
  await test('the page: all of it is every line of two with what a member said of both, and every group no such line shows; and each kind is its own', async () => {
    const w = world({ read: [price(10, 11), closes(10, 11), closes(20, 21)] }); await w.map([['Flat', 'FlatB'], ['Building', 'FlatC']]); await w.map([['House', 'Room1', 'Room2']]);
    const p = page(await w.at.page(ME)), all = p.mpLines(), says = lines => lines.map(x => [x.of.join(' '), ...['price', 'unit', 'calendar'].filter(k => x[k])]);
    assert.deepStrictEqual(says(all), [['Building FlatC', 'unit'], ['Flat FlatB', 'price', 'unit', 'calendar'], ['House Room1', 'unit', 'calendar'], ['House Room1 Room2', 'unit']]); assert.strictEqual(all.length, await w.at.count(ME), 'the number beside the tab');
    assert.deepStrictEqual(['price', 'unit', 'calendar'].map(k => says(p.mpShown(k, all)).map(x => x[0])), [['Flat FlatB'], ['Building FlatC', 'Flat FlatB', 'House Room1 Room2'], ['Flat FlatB', 'House Room1']]);
    assert.deepStrictEqual([p.mpAt().key, p.mpUrl({ key: 'unit', handle: 'SameRentalUnit' }), p.mpUrl({ key: '', handle: 'EveryListingLink' })], ['unit', '/listings?tab=mappings&type=samerentalunit', '/listings?tab=mappings']);
  });
  await test('its window: one chosen brings what it is mapped to, a multi-unit its units, and saving ties what is chosen and takes out what no longer is', async () => {
    const w = world(); await w.map([['Flat', 'FlatB'], ['Unit1', 'House']]); const p = page(await w.at.page(ME)), does = () => { const { homes, out, does } = p.mwDoes(); return [homes, out, does]; };
    p.mwTake([]); assert.deepStrictEqual(does(), [[], [], false]); p.mwAdd('FlatC'); assert.deepStrictEqual(does(), [[], [], false], 'one by itself is no mapping'); p.mwAdd('FlatB'); assert.deepStrictEqual([p.mw.on, does()], [['FlatC', 'Flat', 'FlatB'], [[['FlatC', 'Flat', 'FlatB']], [], true]]);
    p.mwTake(['Flat']); assert.deepStrictEqual(does(), [[], [], false].map((x, i) => i ? x : [['Flat', 'FlatB']]), 'nothing is changed yet'); p.mw.on = ['Flat']; assert.deepStrictEqual(does(), [[], ['FlatB'], true], 'one left is no mapping any more'); p.mwAdd('FlatB'); assert.strictEqual(does()[2], false);
    p.mwTake(['Building']); assert.deepStrictEqual(does(), [[['Building']], [], true], 'all its units'); p.mwAdd('Unit2'); assert.deepStrictEqual(p.mw.on, ['Building']);
    p.mwTake(['Unit1']); p.mwAdd('Building'); assert.deepStrictEqual([p.mw.on, does()], [['House', 'Building'], [[['House', 'Building']], [], true]], 'its unit is not taken out, it is in it'); await w.map(does()[0]); assert.deepStrictEqual(await w.homes(), [['Building', 'House'], ['Flat', 'Flat B']]);
  });
  // a line as it is drawn, and what a press on one of its icons does: on a page that is stood in for, with the listings of the world
  const KINDS = [['', 'EveryListingLink', 'All', 'far fa-link'], ['calendar', 'CalendarSync', 'Mirror Calendar', 'far fa-calendar-check'], ['price', 'MirrorPricing', 'Mirror Pricing', 'far fa-tags'], ['unit', 'SameRentalUnit', 'Mirror Arbitrage', 'far fa-door-open']].map(([key, handle, name, cover]) => ({ key, handle, name, cover, about: 'What ' + name + ' is.' }));
  const drawn = got => {
    const told = { toasts: [], asked: [], yes: true, sent: [], opened: [], windows: [], drawn: 0 }, undone = [], mp = { data: null, got: null, at: 0 }, words = (h, text, ...v) => { let i = 0; return text.replace(/\{\}/g, () => v[i++]); };
    const has = { menuChoices: () => KINDS, mp, mw: {}, urlOf: () => '/listings?tab=mappings', location: { search: '' }, Tx: words, Hx: words, esc: x => String(x).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;'), icon: name => '<svg class="ic" data-fa="far fa-' + name + '"></svg>', coverIcon: c => '<i class="' + c + '"></i>', n: String,
      pfSize: l => l.beds + ' bedrooms', menuSay: () => 'Inactive', pfPic: () => '', ME: { handle: 'Ana' }, low: v => String(v || '').toLowerCase(), untold: () => undone.some(c => !c.told), ask: async () => null, sure: async (...a) => { told.asked.push(a); return told.yes; }, toast: t => told.toasts.push(t),
      atOnce: c => { undone.push(c); told.sent.push(c); c.show(true); }, laid: (kind, reading) => { for (const c of undone) if (!c.told && !c.gone) c.lay(reading, kind); return reading; }, dialog: (...a) => told.windows.push(a), dlgEnd: () => '', dlgApp: () => {}, mapOpen: (...a) => told.opened.push(a), mpDraw: () => { told.drawn++; }, $: () => ({}) };
    const p = new Function(...Object.keys(has), cut('  const mpKinds = ', '  views.mapping = ') + cut('  // what is said of a listing under its name', '  // The lines there are') + cut('  function mpLines() {', '  /* One line:') + cut('  /* One line:', '  function mpDraw() {') + cut('  /* What a member says of two listings is switched', '  // The ones that look like one rental unit')
      + ' return { mpLines, mpShown, mpTies, mpRow, mpPlain, mpPress, mpTake, mpShow };')(...Object.values(has));
    p.mpTake(got, 1); const row = of => p.mpRow({ of }), icons = of => [...row(of).matchAll(/<button type="button" class="mpk( on)?" data-mpk="(\w+)"( aria-pressed="(true|false)")? title="([^"]*)"[^>]*><i class="([^"]*)"><\/i>(?:<b data-way="(\w+)")?/g)].map(m => [m[2], m[1] ? 'on' : 'off', m[4] || '', m[7] || '', m[5], m[6]]);
    return { ...p, mp, told, undone, row, icons, refuse: () => { const c = undone.pop(); c.gone = true; c.show(false); }, wrote: () => { for (const c of undone) c.told = 2; } };
  };
  await test('a line: the names of its listings and nothing more, and an icon for each kind in the order of Mench, lit where it ties them, with which way it goes', async () => {
    const w = world({ read: [price(10, 11), closes(10, 11), closes(11, 10), closes(20, 21)] }); await w.map([['Flat', 'FlatB'], ['House', 'Room1', 'Room2']]); const p = drawn(await w.at.page(ME)), html = p.row(['Flat', 'FlatB']);
    assert.deepStrictEqual([...html.matchAll(/data-pfone="(\w+)" title="([^"]*)">([^<]*)</g)].map(m => [m[1], m[3], m[2]]), [['Flat', 'Flat', '2 bedrooms · Vancouver'], ['FlatB', 'Flat B', '2 bedrooms · Vancouver']], 'what else there is to say of a listing is said to whoever rests on its name');
    assert.ok(!/<small|<h3|Vancouver<|bedrooms</.test(html), 'no second line and no address'); assert.strictEqual((html.match(/data-fa="far fa-link"/g) || []).length, 1, 'the two are joined');
    assert.deepStrictEqual(p.icons(['Flat', 'FlatB']).map(x => x.slice(0, 4)), [['calendar', 'on', '', 'both'], ['price', 'on', '', 'on'], ['unit', 'on', 'true', '']], 'in the order of Mench; what the member said of these two is a switch');
    assert.deepStrictEqual(p.icons(['Flat', 'FlatB']).map(x => x[4]), ['Mirror Calendar · {A reservation} of Flat closes Flat B, and the other way round', 'Mirror Pricing · Flat B gets the prices of Flat', 'Mirror Arbitrage · Mapped by Ana']);
    assert.deepStrictEqual(p.icons(['Flat', 'FlatB']).map(x => x[5]), ['fas fa-calendar-check', 'fas fa-tags', 'fas fa-door-open'], 'lit, an icon is drawn full'); assert.deepStrictEqual(p.icons(['FlatB', 'Flat']).map(x => x[3]), ['both', 'back', ''], 'named the other way round, the price goes back');
    assert.deepStrictEqual(p.icons(['House', 'Room1']).map(x => x.slice(0, 4)), [['calendar', 'on', '', 'on'], ['price', 'off', '', ''], ['unit', 'on', '', '']], 'the two are mapped with a third: no switch of these two alone'); assert.deepStrictEqual(p.icons(['House', 'Room1'])[1].slice(4), ['Mirror Pricing: off', 'far fa-tags']);
    assert.deepStrictEqual(p.icons(['House', 'Room1', 'Room2']).map(x => x.slice(0, 4)), [['calendar', 'on', '', ''], ['price', 'off', '', ''], ['unit', 'on', '', '']], 'of three, a calendar that ties two of them is lit, and says no way'); assert.strictEqual((p.row(['House', 'Room1', 'Room2']).match(/data-fa="far fa-link"/g) || []).length, 2);
    assert.deepStrictEqual(p.mpShown('unit', p.mpLines()).map(x => p.icons(x.of).map(i => i[1]).join(' ')), ['on on on', 'on off on'], 'among those of one kind a line says the others too');
    const whole = world(); await whole.map([['Building']]); const b = drawn(await whole.at.page(ME)); assert.match(b.row(['Building']), /Building<\/button><\/span><small>2 units together<\/small>/); assert.deepStrictEqual(b.icons(['Building']).map(x => x.slice(0, 3)), [['calendar', 'off', ''], ['price', 'off', ''], ['unit', 'on', '']]);
    const off = drawn(await world({ read: [closes(12, 10)] }).at.page(ME)); assert.match(off.row(['Flat', 'FlatC']), /class="mpl"><button[^>]*>Flat<.*class="mpl dim">.*title="3 bedrooms · Vancouver · Inactive">Flat C</, 'one that is inactive is dimmed, and says why to whoever rests on it');
  });
  await test('Mirror Arbitrage of two listings is switched with one press: on at once, off once it was said a second time, and as it was where the server says no', async () => {
    const w = world({ read: [closes(10, 11)] }), p = drawn(await w.at.page(ME)), unit = of => p.icons(of)[2].slice(1, 3);
    assert.deepStrictEqual(unit(['Flat', 'FlatB']), ['off', 'false']); await p.mpPress('unit', ['Flat', 'FlatB']);
    assert.deepStrictEqual([p.told.asked.length, p.told.toasts, p.told.sent.map(c => [c.on, c.part, c.to, c.body]), p.told.drawn], [0, ['Mirror Arbitrage: on'], [['mapping/Flat FlatB', 'unit', '/api/listings/mapping', { do: 'map', kind: 'unit', homes: [['Flat', 'FlatB']] }]], 1], 'nothing is asked before it is turned on');
    assert.deepStrictEqual([unit(['Flat', 'FlatB']), p.mp.data.groups.unit, p.mpShown('unit', p.mpLines()).length, p.mp.got.groups.unit], [['on', 'true'], [{ of: ['Flat', 'FlatB'], by: [2], seen: true }], 1, []], 'it stands on the line and in the number of its kind before the server has answered; what was read is as it was read');
    p.refuse(); assert.deepStrictEqual([unit(['Flat', 'FlatB']), p.mp.data.groups.unit, p.told.drawn], [['off', 'false'], [], 2], 'refused, it is off again');
    await p.mpPress('unit', ['Flat', 'FlatB']); await w.map(p.told.sent[1].body.homes); p.wrote(); p.mpTake(await w.at.page(ME), 3); assert.deepStrictEqual([unit(['Flat', 'FlatB']), p.mp.data.groups.unit.map(g => g.of), await w.homes()], [['on', 'true'], [['Flat', 'FlatB']], [['Flat', 'Flat B']]], 'and what the server wrote is what the page showed');
    p.told.yes = false; await p.mpPress('unit', ['Flat', 'FlatB']); assert.deepStrictEqual([p.told.asked[0].slice(0, 2), p.told.sent.length, unit(['Flat', 'FlatB'])], [['Turn Mirror Arbitrage off for Flat and Flat B?', 'Turn off'], 2, ['on', 'true']], 'turning it off is asked a second time, and left where the answer is no');
    p.told.yes = true; await p.mpPress('unit', ['Flat', 'FlatB']); const off = p.told.sent[2].body; assert.deepStrictEqual([off, p.told.toasts.pop(), unit(['Flat', 'FlatB']), p.mp.data.groups.unit], [{ do: 'map', kind: 'unit', homes: [], out: ['FlatB'], confirmed: true }, 'Mirror Arbitrage: off', ['off', 'false'], []]);
    await w.take(off.out, off.homes); assert.deepStrictEqual(await w.homes(), [], 'and the server takes the two apart with what the page sent');
  });
  await test('a press on anything else opens: the window that maps where more than those two are tied, and what a kind says where it is kept somewhere else or is not this member\'s to say', async () => {
    const w = world({ read: [closes(10, 12), closes(20, 21), closes(40, 20), price(10, 11)] }); await w.map([['Flat', 'FlatB'], ['House', 'Room1', 'Room2']]); const got = await w.at.page(ME), p = drawn(got);
    assert.deepStrictEqual([p.icons(['Flat', 'FlatC'])[2].slice(1, 3), p.icons(['Building', 'House'])[2].slice(1, 3)], [['off', ''], ['off', '']]);
    await p.mpPress('unit', ['Flat', 'FlatC']); await p.mpPress('unit', ['House', 'Room1']); await p.mpPress('unit', ['Building', 'House']); await p.mpPress('unit', ['House', 'Room1', 'Room2']);
    assert.deepStrictEqual([p.told.opened, p.told.sent.length, p.told.asked.length], [[['unit', ['Flat', 'FlatC']], ['unit', ['House', 'Room1']], ['unit', ['Building', 'House']], ['unit', ['House', 'Room1', 'Room2']]], 0, 0], 'one of them is mapped already, the two are mapped with a third, one is a multi-unit, they are three: the window shows what the mapping will be');
    await p.mpPress('price', ['Flat', 'FlatB']); await p.mpPress('calendar', ['Flat', 'FlatB']); await p.mpPress('calendar', ['House', 'Room1', 'Room2']);
    assert.deepStrictEqual(p.told.windows.map(([title, cover, body]) => [title, cover, [...body.matchAll(/<p[^>]*>(.*?)<\/p>/g)].map(m => m[1].replace(/<\/?b>/g, '').replace(/<small>(.*?)<\/small>/, ' | $1'))]), [
      ['Mirror Pricing', '<i class="far fa-tags"></i>', ['Flat B gets the prices of Flat | Prices Here', 'What Mirror Pricing is.']], ['Mirror Calendar', '<i class="far fa-calendar-check"></i>', ['Mirror Calendar: off', 'What Mirror Calendar is.']],
      ['Mirror Calendar', '<i class="far fa-calendar-check"></i>', ['{A reservation} of House closes Room 1. The other way shows once {a reservation} of Room 1 has closed House | Guesty Here', 'What Mirror Calendar is.']]], 'what ties them and who it comes from, and in the words of Mench what the kind is');
    assert.strictEqual((p.told.windows[2][2].match(/class="mpl"/g) || []).length, 3, 'with each listing of the line');
    const others = drawn({ ...got, listings: got.listings.map(l => (l.h === 'FlatB' ? { ...l, can: undefined } : l)) }); assert.deepStrictEqual(others.icons(['Flat', 'FlatB'])[2].slice(1, 3), ['on', '']); await others.mpPress('unit', ['Flat', 'FlatB']);
    assert.deepStrictEqual([others.told.opened, others.told.sent.length, others.told.windows.map(x => [x[0], /Mirror Arbitrage: on<\/b><small>Mapped by Ana</.test(x[2])])], [[], 0, [['Mirror Arbitrage', true]]], 'whoever may not map one of the two is told what stands, and changes nothing');
    await p.mpPress('nothing', ['Flat', 'FlatB']); await p.mpPress('unit', ['Flat', 'Gone']); assert.strictEqual(p.told.sent.length + p.told.opened.length, 4, 'a kind or a listing that is no more is left alone');
  });
  console.log('Mappings: ' + passed + ' tests passed');
})();
