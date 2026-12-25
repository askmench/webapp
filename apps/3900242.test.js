// Mapping, a tab of Listings (apps/3900242.js): what ties two listings and where it comes from, which are one rental unit or look like one, who may say so, and what is written. On a stand-in ledger. Run: node apps/3900242.test.js
// What Mench is: https://mench.com/about
'use strict';
const assert = require('assert'), app = require('./3900242');
class Say extends Error {} class Refuse extends Error {}
const SITE = { id: 9 }, ME = { id: 7 }, size = (beds, baths) => ({ up: 0, beds, baths, guests: 2, where: 'Vancouver', pic: '' });
// a flat listed three times, a house with two rooms that are let by themselves too, and a building of units
const LISTINGS = [{ id: 40, h: 'Building', t: 'Building', multi: true, ...size(0, 0) }, { id: 41, h: 'Unit1', t: 'Unit 1', ...size(1, 1), up: 40 }, { id: 11, h: 'FlatB', t: 'Flat B', ...size(2, 1) }, { id: 10, h: 'Flat', t: 'Flat', ...size(2, 1) }, { id: 12, h: 'FlatC', t: 'Flat C', ...size(3, 1), inactive: true },
  { id: 20, h: 'House', t: 'House', ...size(4, 2) }, { id: 21, h: 'Room1', t: 'Room 1', ...size(1, 1) }, { id: 22, h: 'Room2', t: 'Room 2', ...size(1, 1) }];
const names = homes => homes.map(home => home.map(l => l.t));
const tie = (kind, a, b, by = 80) => ({ kind, a, b, by }), price = (a, b) => tie('MirrorPricing', a, b, 81), closes = (a, b) => tie('CalendarSync', a, b), UNIT = '@5';
function world({ any = true, read = [], ends = [] } = {}) {
  const links = []; let id = 100;
  const run = async (sql, args) => { if (!/mench\.append/.test(sql)) return { rows: [] };
    if (args[6]) links.find(l => l.id === args[6]).gone = true; else links.push({ id: ++id, by: args[1], type: args[2], a: args[3], b: args[4], value: args[5] }); return { rows: [] }; };
  const live = () => links.filter(l => !l.gone), same = () => live().map(({ id, a, b }) => ({ id, a, b })), got = async () => ({ any, listings: LISTINGS.map(l => ({ ...l })), same: same() });
  const by = new Map([[80, { handle: 'GuestyHere', name: 'Guesty Here', cover: '', app: 'Guesty' }], [81, { handle: 'PricesHere', name: 'Prices Here', cover: '', app: 'PriceLabs' }], [7, { handle: 'Ana', name: 'Ana', cover: '', app: '' }]]);
  const at = app({ q: async () => [], pool: { connect: async () => ({ query: run, release() {} }) }, pub: { Say, Refuse }, born: { idOf: async (q, h) => h === 'SameRentalUnit' ? 5 : 0 }, portfolio: { payouts: got, linked: async () => ({ ...(await got()), ends, by, links: [...read, ...live().map(l => tie('SameRentalUnit', l.a, l.b, l.by))] }) } });
  const called = async () => { const r = await at.page(ME), t = new Map(r.listings.map(l => [l.h, l.t])); return { ...r, homes: r.homes.map(home => home.map(h => t.get(h))), t }; };
  return { at, live, links, called, homes: async () => (await called()).homes };
}
let passed = 0;
const test = async (name, fn) => { try { await fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n', e); process.exitCode = 1; } };
(async () => {
  await test('what links join, one to the next, is one home, by name; a multi-unit is none', () => {
    assert.deepStrictEqual(names(app.homesOf(LISTINGS, [])), [['Unit 1'], ['Flat B'], ['Flat'], ['Flat C'], ['House'], ['Room 1'], ['Room 2']]);
    assert.deepStrictEqual(names(app.homesOf(LISTINGS, [{ a: 12, b: 10 }, { a: 10, b: 11 }])), [['Unit 1'], ['Flat', 'Flat B', 'Flat C'], ['House'], ['Room 1'], ['Room 2']]);
    assert.deepStrictEqual(names(app.homesOf(LISTINGS, [{ a: 10, b: 99 }, { a: 99, b: 11 }])).slice(1, 2), [['Flat', 'Flat B']], 'joined through a listing that is not shown');
  });
  await test('what looks like one rental unit: closed while the other is booked and of one size or one price, or closed with all the same others; never a house and its rooms', () => {
    const homes = app.homesOf(LISTINGS, []), like = (links, of = homes) => app.alike(of, links).map(x => [names(x.homes).flat(), x.sure]);
    assert.deepStrictEqual(like([closes(10, 11), closes(11, 10), closes(20, 21), closes(22, 20)]), [[['Flat B', 'Flat'], true]], 'the rooms close with the house, and not with one another');
    assert.deepStrictEqual(like([closes(10, 12)]), [[['Flat', 'Flat C'], false]], 'of another size, so it is asked with a question'); assert.deepStrictEqual(like([closes(10, 12), price(12, 10)]), [[['Flat', 'Flat C'], true]], 'and with one price it is not');
    assert.deepStrictEqual(like([closes(10, 12), closes(12, 20)]), [], 'one that closes with another besides is not'); assert.deepStrictEqual(like([price(10, 11)]), [], 'nor two that have one price and are booked apart');
    assert.deepStrictEqual(like([closes(10, 11), closes(10, 12), closes(11, 12)]), [[['Flat B', 'Flat', 'Flat C'], false]]); assert.deepStrictEqual(like([closes(21, 22), closes(40, 41)]), [[['Room 1', 'Room 2'], true]]);
    const mapped = app.homesOf(LISTINGS, [{ a: 10, b: 11 }]); assert.deepStrictEqual(like([closes(10, 11)], mapped), [], 'what is mapped already is not offered'); assert.deepStrictEqual(like([closes(10, 11), closes(11, 12), closes(10, 12)], mapped), [[['Flat', 'Flat B', 'Flat C'], false]], 'one more of a unit that is mapped is');
  });
  await test('two linked listings are one line whatever ties them, the one that leads first, each kind with its way and who wrote it', () => {
    const is = id => LISTINGS.find(l => l.id === id), lines = (links, joins = []) => app.pairsOf(links, is, id => (joins.find(j => j.includes(id)) || [id])[0]);
    assert.deepStrictEqual(lines([closes(10, 11), price(11, 10), closes(11, 10)]), [{ a: 11, b: 10, price: { way: '>', by: [81] }, calendar: { way: '=', by: [80] } }], 'the price leads, and each closes the other');
    assert.deepStrictEqual(lines([closes(11, 10), closes(20, 21), tie('SameRentalUnit', 10, 11, 7)]).map(l => [l.a, l.b, l.calendar.way, l.unit && l.unit.by]), [[11, 10, '>', [7]], [20, 21, '>', undefined]]);
    assert.deepStrictEqual(lines([price(10, 12), closes(12, 10)]).map(l => [l.a, l.price.way, l.calendar.way]), [[10, '>', '<']], 'a calendar that goes the other way'); assert.deepStrictEqual(lines([closes(10, 12)], [[10, 11, 12]])[0].unit, { by: [] }, 'one rental unit through a listing that joins the two');
    assert.deepStrictEqual(lines([tie('SameRentalUnit', 12, 10, 7)]).map(l => [l.a, l.b]), [[10, 12]], 'by name where neither leads');
  });
  await test('mapping writes an Include link whose value names what it says, what no link joins yet, as the member, and never twice', async () => {
    const w = world(); await w.at.act(SITE, ME, { do: 'map', homes: [['FlatB', 'Flat'], ['Room1', 'Room2']] }); assert.deepStrictEqual(w.live().map(l => [l.a, l.b, l.by, l.type, l.value]), [[10, 11, 7, 4230, UNIT], [21, 22, 7, 4230, UNIT]]);
    assert.strictEqual((await w.at.act(SITE, ME, { do: 'map', homes: [['flat', '@FlatB']] })).chains, 0); await w.at.act(SITE, ME, { do: 'map', homes: [['FlatC', 'FlatB']] });
    assert.deepStrictEqual(await w.homes(), [['Flat', 'Flat B', 'Flat C'], ['Room 1', 'Room 2']]); assert.strictEqual(await w.at.count(ME), 3, 'the pairs that are linked');
    await w.at.act(SITE, ME, { do: 'map', homes: [['Flat', 'Room2']] }); assert.deepStrictEqual(await w.homes(), [['Flat', 'Flat B', 'Flat C', 'Room 1', 'Room 2']], 'two units become one'); assert.strictEqual(w.live().length, 4);
  });
  await test('taking a listing out is confirmed, and the others stay one home whichever of them held it together', async () => {
    const w = world(); await w.at.act(SITE, ME, { do: 'map', homes: [['Flat', 'FlatB', 'FlatC', 'House']] }); assert.ok(w.live().every(l => l.a === 10));
    await assert.rejects(w.at.act(SITE, ME, { do: 'part', listings: ['Flat'] }), Say); await w.at.act(SITE, ME, { do: 'part', listings: ['Flat'], confirmed: true }); assert.deepStrictEqual(await w.homes(), [['Flat B', 'Flat C', 'House']]);
    await w.at.act(SITE, ME, { do: 'part', listings: ['House', 'FlatB'], confirmed: true }); assert.deepStrictEqual([await w.homes(), w.live().length], [[], 0]); assert.strictEqual((await w.at.act(SITE, ME, { do: 'part', listings: ['House'], confirmed: true })).chains, 0);
  });
  await test('two at the least, no multi-unit, nothing the member may not change', async () => {
    const w = world(); await assert.rejects(w.at.act(SITE, ME, { do: 'map', homes: [['Flat', 'Flat']] }), Say); await assert.rejects(w.at.act(SITE, ME, { do: 'map', homes: [] }), Say); await assert.rejects(w.at.act(SITE, ME, { do: 'map', homes: [['Flat', 'Building']] }), e => e instanceof Say && /Building is a multi-unit/i.test(e.message));
    await assert.rejects(w.at.act(SITE, ME, { do: 'map', homes: [['Flat', 'Nowhere']] }), Refuse); await assert.rejects(w.at.act(SITE, ME, { do: 'erase' }), Say); assert.strictEqual(w.links.length, 0);
    await assert.rejects(w.at.page(null), Refuse); await assert.rejects(w.at.page({ id: 7, viaKey: true }), Refuse); await assert.rejects(w.at.act(SITE, { id: 7, viaKey: true }, { do: 'map', homes: [['Flat', 'FlatB']] }), Refuse);
    const none = await world({ any: false }).at.page(ME); assert.deepStrictEqual([none.may, none.pairs, none.alike], [false, [], []]);
  });
  await test('the tab: every pair with who wrote each link, every listing that may be mapped and the ones at the other end, and what looks like one rental unit', async () => {
    const far = { id: 60, h: 'Far', t: 'Far away', ...size(2, 1), off: true }, w = world({ read: [price(10, 11), closes(10, 11), closes(20, 21), closes(20, 22), closes(60, 12), closes(40, 41)], ends: [far] }), r = await w.called();
    assert.deepStrictEqual(r.pairs.map(x => [r.t.get(x.a), r.t.get(x.b), ...['price', 'unit', 'calendar'].map(k => x[k] ? x[k].way + x[k].by.map(i => r.by[i].app).join() : '')]), [['Building', 'Unit 1', '', '', '>Guesty'], ['Far away', 'Flat C', '', '', '>Guesty'], ['Flat', 'Flat B', '>PriceLabs', '', '>Guesty'], ['House', 'Room 1', '', '', '>Guesty'], ['House', 'Room 2', '', '', '>Guesty']]);
    assert.deepStrictEqual(r.listings.map(l => [l.t, !!l.can]), [['Building', false], ['Far away', false], ['Flat', true], ['Flat B', true], ['Flat C', true], ['House', true], ['Room 1', true], ['Room 2', true], ['Unit 1', true]]);
    const l = h => r.listings.find(x => x.h === h); assert.deepStrictEqual([l('Unit1').up, l('FlatC').inactive, l('Far').off, l('Building').multi, l('Flat').id], ['Building', true, true, true, undefined]); assert.deepStrictEqual(r.alike, [{ of: ['FlatB', 'Flat'], sure: true }]);
    await w.at.act(SITE, ME, { do: 'map', homes: [['Flat', 'FlatB']] }); const now = await w.called(), x = now.pairs.find(y => y.a === 'Flat'); assert.deepStrictEqual([now.alike, x.unit.by.map(i => now.by[i].name), now.pairs.length], [[], ['Ana'], 5]);
  });
  console.log('Mapping: ' + passed + ' tests passed');
})();
