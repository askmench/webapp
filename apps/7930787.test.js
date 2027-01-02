// Pace Report (apps/7930787.js): how a window stood on a day, what a goal needs by now, what is measured of a home, what the rules make of it, and what is written. On a stand-in Mench.
// Run: node apps/7930787.test.js. What Mench is: https://mench.com/about
'use strict';
const assert = require('assert'), { writes } = require('../tools/standin'), app = require('./7930787'), P = require('./7930787.pace'), rules = require('./7949897.rules'), MENU = require('./7930787.menus');
let passed = 0; const test = async (name, fn) => { try { await fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n', e); process.exitCode = 1; } };
const T = P.dayNo('2026-12-28'), stay = (a, nights, booked, more = {}) => ({ a: T + a, z: T + a + nights, b: T + booked, c: 0, night: 100, own: undefined, ch: '', h: 'R', ...more }), unit = (stays, more = {}) => ({ id: 1, since: T - 800, shut: [], stays, ...more });
const all = x => [P.sum(x.open), P.sum(x.sold), P.sum(x.paid)];
const measure = (units, more = {}) => P.measured({ units, goal: 75, curve: null, gap: 3, ...more }, T);
(async () => {
  await test('a stay counts from the day it was booked until the day it was cancelled, and a night is sold once', () => {
    const u = unit([stay(2, 3, -5), stay(10, 2, -9, { c: T - 1 }), stay(3, 2, -1)]);
    assert.deepStrictEqual(all(P.nightsOf([u], T, T + 30, T)), [30, 3, 300]); assert.deepStrictEqual(all(P.nightsOf([u], T, T + 30, T - 2)), [30, 5, 500], 'as it stood two days ago: the third not booked yet, the second still there'); assert.deepStrictEqual(all(P.nightsOf([u], T, T + 30, T - 20)), [30, 0, 0]);
  });
  await test("an owner's stay and a closed night are not for sale, and a night nobody says the price of is sold and not paid", () => {
    const x = P.nightsOf([unit([stay(0, 4, -5, { own: true }), stay(5, 2, -5, { night: null })], { shut: [[T + 6, T + 9], [0, T - 3]] })], T, T + 10, T), w = P.windowOf(x);
    assert.deepStrictEqual([w.nights, w.sold, w.booked, w.rate], [4, 2, 50, null], 'four of ten nights: the owner has four, two are closed besides');
  });
  await test('how early nights sell is read from the ones that were sold, and a goal then says what is needed by now', () => {
    const past = Array.from({ length: 40 }, (_, i) => stay(-7 * (i + 1), 3, -7 * (i + 1) - (i % 2 ? 40 : 5))), c = P.curveOf([unit(past)], T, 100);
    assert.deepStrictEqual([c[0], c[5], c[20], c[42], c[43]], [1, 1, 0.5, 1 / 6, 0], 'half of them were booked 40 days ahead, and a stay is three nights'); assert.strictEqual(P.curveOf([unit(past)], T, 1000), null, 'too few to say');
    assert.strictEqual(P.needOf(75, c, 1), 75); assert.strictEqual(P.needOf(80, c, 1, 20), 40); assert.strictEqual(P.needOf(75, null, 30), null);
  });
  await test('what is measured of a home: its windows, its gaps, its open weekends, how long nobody booked it, and the same nights a year ago', () => {
    const y = -P.YEAR, x = measure([unit([stay(0, 4, -10), stay(6, 4, -3), stay(12, 18, -30), stay(y, 9, y - 20), stay(y + 12, 3, y + 2)])], { price: { base: 220, recommended: 200, min: 110, sync: true, sent: T - 4 }, market: { next30: 90, atMinimum: 12 } }).is;
    assert.deepStrictEqual([x.next30, x.next7, x.open7, x.gaps, x.quiet, x.picked, x.lost], [86.7, 71.4, 2, 4, 3, 4, 0]); assert.deepStrictEqual([x.behindYear, x.behindMarket, x.behind30, x.overRecommended, x.room, x.unsent, x.atMinimum], [-56.7, 3.3, null, 10, 100, 4, 12], 'the second stay of last year was booked after that day');
    assert.deepStrictEqual([measure([unit([])]).is.quiet, measure([unit([])]).is.rate, measure([unit([])], { price: { sync: false } }).is.unsent], [null, null, null], 'a home whose prices were never sent is not one whose prices stopped');
  });
  await test('a stay on another listing of the same home takes the night, and is booked, cancelled and paid there', () => {
    const x = measure([unit([stay(0, 2, -3)], { via: [stay(1, 5, -1), stay(20, 3, -40)] })]); assert.deepStrictEqual([x.now.next30.sold, x.now.next30.earned, x.is.picked, x.is.quiet, x.is.gaps], [9, 200, 2, 1, 0]);
    assert.strictEqual(P.curveOf([unit([], { via: Array.from({ length: 200 }, (_, i) => stay(-i - 1, 1, -i - 9)) })], T, 10), null);
  });
  const RULE = (id, when, ...does) => ({ id, h: 'R' + id, when: when.map(([key, op, n]) => ({ key, op, n })), does, odd: [] }), LINE = (is, price) => ({ is, price, units: [] });
  await test('a price is moved by the rule that moves it furthest, and stays between the lowest and the highest one', () => {
    const list = [RULE(1, [['behind30', '>=', 10]], { key: 'base', by: -5 }), RULE(2, [['behind30', '>=', 15]], { key: 'base', by: -10 }), RULE(3, [['open7', '>=', 3]], { key: 'soon', by: -15 }), RULE(4, [['behind30', '>=', 15]], { key: 'min', by: -10 })], says = (is, price) => P.suggested(list, rules.holds, LINE(is, price)).map(s => [s.rule.id, ...s.does.map(d => [d.key, d.from, d.to, d.pct])]);
    assert.deepStrictEqual(says({ behind30: 20, open7: 3 }, { base: 200, min: 100, max: 400 }), [[2, ['base', 200, 180, -10]], [3, ['soon', null, null, -15]], [4, ['min', 100, 90, -10]]]); assert.deepStrictEqual(says({ behind30: 12 }, { base: 200, min: 195 }), [[1, ['base', 200, 195, -2.5]]]);
    assert.deepStrictEqual(says({ behind30: 12 }, { base: 200, min: 200 }), [], 'one that would move nothing is left out'); assert.deepStrictEqual(says({ behind30: 20, open7: 1 }, null), [], 'a home nobody prices has no price to move');
  });
  await test('where every night costs the lowest price there is, only the minimum is lowered', () => {
    const list = [RULE(1, [['behind30', '>=', 10]], { key: 'base', by: -5 }), RULE(2, [['behind30', '>=', 10]], { key: 'soon', by: -15 }), RULE(3, [['atMinimum', '>=', 50]], { key: 'min', by: -10 }), RULE(4, [['behind30', '>=', 10]], { key: 'gapNights', by: -10 })], keys = atMinimum => P.suggested(list, rules.holds, LINE({ behind30: 30, atMinimum }, { base: 200, min: 150 })).map(s => s.does[0].key);
    assert.deepStrictEqual([keys(100), keys(80)], [['min', 'gapNights'], ['base', 'soon', 'min', 'gapNights']], 'a gap is opened for a shorter stay all the same');
  });
  await test('where the tool sends no prices, sending them comes first', () => {
    const list = [RULE(1, [['behind30', '>=', 10]], { key: 'base', by: -5 }), RULE(2, [['unsent', '>', 2]], { key: 'sync', to: 1 }), RULE(3, [['quiet', '>=', 21]], { key: 'look' })];
    assert.deepStrictEqual(P.suggested(list, rules.holds, LINE({ behind30: 30, unsent: 999, quiet: 40 }, { base: 200, sync: false })).map(s => s.does[0]), [{ key: 'sync', from: false, to: true, pct: 0 }, { key: 'look', from: null, to: null, pct: 0 }]);
  });
  await test('the nights a proposal is about: the open ones of this week, the weekends, and a gap with a shortest stay as long as it is', () => {
    const units = [unit([stay(0, 2, -10), stay(4, 10, -3), stay(20, 9, -3)])], line = { units, ahead: P.nightsOf(units, T, T + 90, T) }, days = key => P.nightsFor(key, line, T, 3).map(x => [x.day - T, x.stay]);
    assert.deepStrictEqual(days('soon'), [[2, 0], [3, 0]]); assert.deepStrictEqual(days('gapNights'), [[2, 2], [3, 2]]); assert.deepStrictEqual(days('weekendNights').map(([d]) => new Date((T + d) * 864e5).getUTCDay()), [5, 6], 'the one weekend that is open'); assert.deepStrictEqual(days('nothing'), []);
  });

  /* ---------- on a Mench ---------- */
  class Say extends Error {} class Refuse extends Error {}
  const SITE = { id: 9 }, ME = { id: 7 }, ID = {}; let next = 100; const idOf = h => ID[h.toLowerCase()] || (ID[h.toLowerCase()] = ++next);
  // a house with two rooms that are priced together, a loft with a price of its own, one that gets the loft's prices, and one that is off
  const LISTINGS = [{ id: 10, h: 'House', t: 'House', up: 0, multi: true, where: 'Vancouver', cur: 'CAD' }, { id: 11, h: 'RoomA', t: 'Room A', up: 10, where: 'Vancouver', cur: 'CAD' }, { id: 12, h: 'RoomB', t: 'Room B', up: 10, where: 'Vancouver', cur: 'CAD' }, { id: 20, h: 'Loft', t: 'Loft', up: 0, where: 'Vancouver', cur: 'CAD' }, { id: 21, h: 'LoftB', t: 'Loft B', up: 0, where: 'Vancouver', cur: 'CAD' }, { id: 30, h: 'Shed', t: 'Shed', up: 0, where: 'Vancouver', cur: 'CAD', off: true }];
  const booked = (listing, a, nights, b, more = {}) => ({ listing, h: 'S', a: P.dayOf(T + a), z: P.dayOf(T + a + nights), b: P.dayOf(T + b), c: '', fare: nights * 100, cur: 'CAD', ch: 'Airbnb', ...more }), PAST = [11, 12, 20, 21, 30].flatMap(l => Array.from({ length: 50 }, (_, i) => booked(l, -7 * (i + 1), 4, -7 * (i + 1) - 10)));
  function world({ intents = [], mine = true } = {}) {
    const links = [], changed = new Map(), sent = []; let id = 1000, market = new Map([[10, { next30: 90, rate: 210 }]]);
    const live = () => links.filter(l => !l.gone), run = async (sql, a) => ({ rows: writes(sql, a, c => { if (c.replaces) links.find(l => l.id === c.replaces).gone = true; if (c.entity_out) links.push({ id: ++id, by: c.by, of: c.entity_in, listing: c.entity_out, num: c.num, value: c.value }); return id; }) || [] });
    const lines = intents.flatMap(p => p.lines.map(([h, value]) => ({ intent_in: p.id, entity_in: idOf(h), value })));
    const q = async (sql, a = []) => /FROM mench\.active_links l JOIN/.test(sql) ? intents.filter(p => a[1].includes(p.by)).map(p => ({ id: p.id, hashtag: 'R' + p.id, body: p.body })) : /intent_in = ANY/.test(sql) ? lines.filter(l => a[0].includes(l.intent_in)) : live().filter(l => [].concat(a[0]).includes(l.of) && a[1].includes(l.listing)).map(l => ({ id: l.id, entity_in: l.of, entity_out: l.listing, value: l.value }));
    const prices = new Map([[10, { conn: 'PL', app: 'PriceLabs', mine, base: 200, min: 100, max: 400, recommended: 200, sync: true, sent: P.dayOf(T), cur: 'CAD' }], [20, { conn: 'PL', app: 'PriceLabs', mine, base: 300, min: 100, max: 600, sync: true, sent: P.dayOf(T), cur: 'CAD' }], [21, { conn: 'PL', app: 'PriceLabs', mine, base: 300, sync: true, cur: 'CAD' }]]);
    const at = app({ q, pool: { connect: async () => ({ query: run, release() {} }) }, pub: { Say, Refuse }, byWhom: async () => [9], born: { idsOf: async (_, hs) => Object.fromEntries(hs.map(h => [h.toLowerCase(), idOf(h)])) },
      pms: { pricesOf: async () => prices, pricesChanged: async (me, ids) => new Map([...changed].filter(([k]) => ids.includes(k))), marketOf: async (me, want) => ({ said: new Map([...market].filter(([k]) => want.has(k))), trouble: [] }), nights: async (site, me, b) => { sent.push(b); return { ok: true, sent: b.confirmed ? b.nights.length : undefined }; }, nightly: async (...a) => ({ nights: a.slice(1) }) },
      portfolio: { look() {}, mayChange: async () => {}, paces: async (me, entities) => me.id === 7 ? { any: true, listings: LISTINGS, links: live().filter(l => entities.includes(l.of)), stays: [...PAST, booked(10, 3, 5, -4), booked(11, 1, 6, -20), booked(20, 2, 3, -2, { c: P.dayOf(T - 1) }), booked(20, 8, 2, -40, { none: true, fare: null })], shut: new Map(), closes: [{ a: 20, b: 21 }, { a: 30, b: 10 }], day: new Map(LISTINGS.map(l => [l.id, '2026-12-28'])), tags: new Map(), keepers: new Map(LISTINGS.map(l => [l.id, [500]])), priced: [{ a: 20, b: 21 }] } : { any: false } } });
    return { at, live, sent, changed, setMarket: m => { market = m; } };
  }
  const BEHIND = { id: 901, by: 9, body: 'Lower the price\n\nIt is behind.', lines: [['PaceBehindGoal30', '>= 5'], ['PMSBasePrice', '-10%']] };
  await test('rooms priced together are one line, and what stands on their house is a stay in the one that is free', async () => {
    const r = await world().at.page(ME); assert.deepStrictEqual(r.lines.map(l => [l.t, l.n, l.up, l.follows]), [['House', 2, ['Room A', 'Room B'], undefined], ['Loft', 1, undefined, undefined], ['Loft B', 1, undefined, 'Loft'], ['Shed', 1, undefined, undefined]]);
    const [house, loft] = r.lines; assert.deepStrictEqual([house.now.next30.n, house.now.next30.s], [60, 11]); assert.deepStrictEqual([loft.now.next30.n, loft.now.next30.s, loft.is.lost, loft.picks.length], [28, 0, 3, 3], "its owner is there two nights, and what was booked and cancelled in the last 30 days is told: two stays that are over, and the one that is off");
    assert.ok(!JSON.stringify(r).includes('guest'), 'nothing of a guest is sent');
  });
  await test('a listing where bookings wait for a home is none: nothing is said of it, and its nights say nothing of how early others sell', async () => {
    LISTINGS.push({ id: 40, h: 'Wait', t: 'Wait 1', up: 0, where: 'Vancouver', cur: 'CAD', waits: true }); try { PAST.push(booked(40, 3, 2, -1)); const r = await world().at.page(ME); assert.deepStrictEqual(r.lines.map(l => l.t), ['House', 'Loft', 'Loft B', 'Shed']); } finally { LISTINGS.pop(); PAST.pop(); }
  });
  await test('a goal is of one listing or of all of them, is written over the last one, and is taken back when it is left empty', async () => {
    const w = world(), goals = async () => { const r = await w.at.page(ME); return [r.goal, ...r.lines.map(l => l.goal)]; }; assert.deepStrictEqual(await goals(), [75, 75, 75, 75, 75]);
    await w.at.act(SITE, ME, { do: 'goal', value: '80' }); await w.at.act(SITE, ME, { do: 'goal', listing: 'House', value: '60%' }); assert.deepStrictEqual(await goals(), [80, 60, 80, 80, 80]); assert.strictEqual((await w.at.act(SITE, ME, { do: 'goal', listing: 'House', value: '60' })).interactions, 0, 'the same again writes nothing');
    await w.at.act(SITE, ME, { do: 'goal', listing: 'House', value: '65' }); assert.deepStrictEqual(w.live().map(l => [l.listing, l.value, l.by]), [[500, '80', 7], [10, '65', 7]]); await w.at.act(SITE, ME, { do: 'goal', listing: 'House', value: '' }); assert.deepStrictEqual(await goals(), [80, 80, 80, 80, 80]);
    for (const v of ['0', '101', 'a lot', '-5']) await assert.rejects(w.at.act(SITE, ME, { do: 'goal', value: v }), Say, v); await assert.rejects(w.at.act(SITE, ME, { do: 'goal', listing: 'Other', value: '50' }), Refuse); await assert.rejects(w.at.act(SITE, { id: 7, viaKey: true }, { do: 'goal', value: '50' }), Refuse);
  });
  await test('what is suggested comes from the rules of the site and of administrators, and one set aside comes back by itself', async () => {
    const w = world({ intents: [BEHIND, { ...BEHIND, id: 902, by: 7, lines: [['PaceBehindGoal30', '>= 1'], ['PMSBasePrice', '-50%']] }] }), does = async () => (await w.at.page(ME)).lines.map(l => l.does.map(d => [d.rule, ...d.does.map(x => x.to)])); assert.deepStrictEqual(await does(), [[['R901', 180]], [['R901', 270]], [], []], 'none of a member, none for the one that gets its prices from another, and no price for the one nobody prices');
    assert.strictEqual(await w.at.count(ME), 2); assert.strictEqual((await w.at.act(SITE, ME, { do: 'aside', listing: 'Loft', rule: 'R901' })).until, '2027-01-27'); assert.deepStrictEqual((await does())[1], []); assert.strictEqual(await w.at.count(ME), 1); assert.deepStrictEqual((await w.at.page(ME)).lines[1].aside, ['R901']);
    assert.strictEqual((await w.at.page(ME, { day: '2027-01-28' })).lines[1].aside.length, 0); await w.at.act(SITE, ME, { do: 'back', listing: 'Loft', rule: 'R901' }); assert.strictEqual((await does())[1].length, 1); await assert.rejects(w.at.act(SITE, ME, { do: 'aside', listing: 'Loft', rule: 'R902' }), Say);
  });
  await test('after a setting was changed no other is suggested for some days, and a rule that was followed rests as long', async () => {
    const w = world({ intents: [BEHIND, { id: 903, by: 9, body: 'Sell this week', lines: [['PaceOpenNights7', '>= 1'], ['PaceNights7', '-15%']] }] }); await w.at.act(SITE, ME, { do: 'goal', value: '75' });
    const loft = async day => (await w.at.page(ME, { day })).lines[1], keys = l => l.does.map(d => d.does[0].key); assert.deepStrictEqual(keys(await loft()), ['base', 'soon']); const was = { id: 5, at: '2026-12-26T20:00:00Z', lines: ['Base Price: 330 → 300'] }; w.changed.set(20, [was]);
    const now = await loft(); assert.deepStrictEqual([keys(now), now.waits, now.changed.day, now.changed.says], [['soon'], true, '2026-12-26', ['Base Price: 330 → 300']], 'the nights of this week are another matter'); assert.strictEqual((await loft('2026-12-31')).waits, undefined);
    was.nights = true; assert.deepStrictEqual(keys(await loft()), ['base', 'soon'], 'a change of some nights holds back no setting'); await w.at.act(SITE, ME, { do: 'nights', listing: 'Loft', what: 'soon', pct: -15, rule: 'R903', confirmed: true });
    assert.deepStrictEqual([keys(await loft()), (await loft()).aside, keys(await loft('2027-01-02'))], [['base'], ['R903'], ['base', 'soon']], 'the rule that was followed rests for five days');
  });
  await test('the market is read once a day, for the homes Genie is on for, and written where it changed', async () => {
    const w = world(); assert.strictEqual((await w.at.page(ME)).stale, true); assert.deepStrictEqual(await w.at.readMarket(SITE, ME), { homes: 1, changed: 2, trouble: [] });
    const r = await w.at.page(ME); assert.deepStrictEqual([r.stale, r.lines[0].market, r.lines[0].readOn, r.lines[0].is.behindMarket], [undefined, { next30: 90, rate: 210 }, 20261228, 71.7]); assert.strictEqual((await w.at.readMarket(SITE, ME)).changed, 0);
    w.setMarket(new Map([[10, { next30: 80, rate: 210 }]])); const said = await w.at.loopRun(SITE, ME); assert.strictEqual(said.found.length, 1); assert.deepStrictEqual(w.live().map(l => [l.value, l.num]), [['210', 20261228], ['80', 20261228]]); assert.strictEqual((await world({ mine: false }).at.page(ME)).stale, undefined, 'whoever did not connect the tool cannot ask it');
  });
  await test('nights are changed through the connection of whoever made it, the ones that are open and no other', async () => {
    const w = world(); await w.at.act(SITE, ME, { do: 'nights', listing: 'Loft', what: 'soon', pct: -15, confirmed: true }); assert.deepStrictEqual([w.sent[0].connection, w.sent[0].listing, w.sent[0].confirmed, w.sent[0].nights.length, w.sent[0].nights[0]], ['PL', 'Loft', true, 7, { day: '2026-12-28', pct: -15, stay: 0 }]);
    await assert.rejects(w.at.act(SITE, ME, { do: 'nights', listing: 'LoftB', what: 'soon', pct: -15 }), Say, 'its prices are those of another'); await assert.rejects(world({ mine: false }).at.act(SITE, ME, { do: 'nights', listing: 'Loft', what: 'soon', pct: -15 }), Say); assert.deepStrictEqual(await world({ mine: false }).at.nights(ME, { listing: 'Loft' }), { ok: true, nights: [], currency: '', why: '' });
  });
  await test('whoever looks after no listing is shown nothing, and nobody is asked for through a key', async () => {
    assert.deepStrictEqual((await world().at.page({ id: 8 })).lines, []); assert.strictEqual(await world().at.count({ id: 8 }), 0); await assert.rejects(world().at.page(null), Refuse); await assert.rejects(world().at.page({ id: 7, viaKey: true }), Refuse);
  });
  await test('every measure a rule may ask about is worked out, and every change it may propose is known where it is made', () => {
    const is = measure([unit([])]).is, page = require('fs').readFileSync(__dirname + '/7930787.page.js', 'utf8'); for (const k of Object.keys(MENU.PaceMeasures)) if (k !== '_') assert.ok(k in is, k);
    for (const k of Object.keys(MENU.PaceChanges)) if (k !== '_') assert.ok(['recommended', 'look'].includes(k) || new RegExp('PCSETS = \\{[^}]*\\b' + k + ':').test(page) || P.nightsFor(k, { units: [unit([stay(0, 2, -9), stay(3, 9, -9)])], ahead: P.nightsOf([unit([stay(0, 2, -9), stay(3, 9, -9)])], T, T + 90, T) }, T, 3).length > 0, k);
  });
  if (!process.exitCode) console.log('pace report: ' + passed + ' tests passed');
})();
