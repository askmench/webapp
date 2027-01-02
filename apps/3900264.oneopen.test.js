// Tests for apps/3900264.oneopen.js. Run: node apps/3900264.oneopen.test.js
// Mench (apps/3900176.js) and the connection (apps/3900164.js) are stood in for, and so is Guesty's calendar; how that calendar is read and told is Guesty's own (apps/43017.change.js), and who may
// close nights the real thing (apps/3900264.change.js). What is tested: that of a multi-unit's free units so many are on sale for a night and no more, that a night somebody stays or a person closed
// is never touched, that the check knows its own nights again and opens no other, and that a multi-unit which is kept no more has them all opened. What Mench is, in full: https://mench.com/about
'use strict';
const assert = require('assert'), { writes } = require('../tools/standin');
const One = require('./3900264.oneopen'), Change = require('./3900264.change'), Guesty = require('./43017.change'), { PmsError } = require('./43017'), numbers = require('../numbers'), { INCLUDE, REMOVAL } = require('../ids');

let passed = 0;
const test = async (name, fn) => { try { await fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n  ' + (e.stack || e.message)); process.exitCode = 1; } };
class Say extends Error {}
class Refuse extends Error {}
const next = day => new Date(Date.parse(day + 'T00:00:00Z') + 864e5).toISOString().slice(0, 10), days = (a, z) => { const out = []; for (let d = a; d < z; d = next(d)) out.push(d); return out; };
const LIST = 900, ME = { id: 1 }, SITE = { id: 7, host: 'mench.com' }, TODAY = '2027-01-02', END = '2028-08-01', NIGHTS = days(TODAY, END).length, NOTE = 'One unit on sale at a time: Mench closed this night, and opens it by itself mench.com/@900';

/* A calendar as Guesty keeps one: for each listing and day the blocks on it, a booking (b), an owner's stay (o) or a night closed by hand (m). What is sent changes it as it would there: a night closed by hand is opened
   by "available", and a booking is not. `keeps`: whether it keeps the note of a night closed by hand. `gives`: how many nights of a calendar it gives at the most */
function guesty({ keeps = true, gives = 0, hole = '', fails = {}, rules = [] } = {}) {
  const cal = new Map(), said = [], of = l => cal.get(l) || cal.set(l, new Map()).get(l), id = path => decodeURIComponent(path.split('/').pop());
  const put = (l, day, b) => of(l).set(day, [...(of(l).get(day) || []).filter(x => x.type !== b.type), b]);
  // what closes a listing on a day: its own blocks, and what a rule carries over from another listing, a booking there (with the booking) or a night closed by hand there (with nothing but where it is from)
  const at = (l, day) => [...(of(l).get(day) || []), ...rules.filter(([, to]) => to === l).flatMap(([from]) => (of(from).get(day) || []).filter(b => b.type === 'b' || b.type === 'm').map(b => (b.type === 'b' ? { type: 'sr', reservationId: b.reservationId, reservation: { listingId: from } } : { type: 'sr', scr: { sourceListingId: from } })))];
  const c = {
    get: async (path, p) => { said.push(['GET', id(path)]); const calendar = [], blocks = {}; let n = 0;
      for (const d of days(p.startDate, next(p.endDate)).slice(0, gives || undefined).filter(x => x !== hole)) { const ids = at(id(path), d).map(b => { blocks['k' + ++n] = b; return 'k' + n; }); calendar.push({ date: d, blockIds: ids, blocks: Object.fromEntries(at(id(path), d).map(b => [b.type, true])) }); }
      return { data: { days: { calendar, blocks } } }; },
    send: async (how, path, body) => { said.push([how, id(path), body]); if (fails[id(path)]) throw fails[id(path)];
      for (const d of days(body.startDate, next(body.endDate))) { if (body.status === 'available') of(id(path)).set(d, (of(id(path)).get(d) || []).filter(b => b.type !== 'm')); else put(id(path), d, { type: 'm', note: keeps ? body.note : '' }); }
      return {}; } };
  const by = (l, day, type) => (of(l).get(day) || []).find(b => b.type === type);
  return { c, said, sent: () => said.filter(x => x[0] === 'PUT').map(x => [x[1], x[2].startDate, next(x[2].endDate), x[2].status === 'available' ? 'open' : 'close']), book: (l, a, z, r = 'r1') => days(a, z).forEach(d => put(l, d, { type: 'b', reservationId: r })), free: (l, a, z) => days(a, z).forEach(d => of(l).set(d, (of(l).get(d) || []).filter(b => b.type !== 'b'))),
    hand: (l, a, z, note = 'Painter') => days(a, z).forEach(d => put(l, d, { type: 'm', note })), owner: (l, a, z) => days(a, z).forEach(d => put(l, d, { type: 'o' })), by,
    onSale: (units, day) => units.filter(u => !at('g' + u, day).length) };
}
/* A member's homes: one multi-unit of four units, 51 to 54, and whatever a test lays beside it. `kept`: the units that stand under @OneUnitOnSale already */
function world({ rows = null, perm = 'write', creator = 1, keeps = true, gives = 0, hole = '', fails = {}, rules = [], kept = [], also = new Map(), loading = false } = {}) {
  const g = guesty({ keeps, gives, hole, fails, rules }), appended = [], changed = [], read = [], logs = [], listed = new Map(kept.map((u, i) => [u, 5000 + i])); let made = 6000;
  const units = (from, n, more = {}) => Array.from({ length: n }, (x, i) => ({ id: from + i, h: 'U' + (from + i), t: 'VAROOM 12EX-R' + (i + 1), active: true, keepers: [10], ...more }));
  const multis = rows || [{ id: 50, h: 'M50', t: 'VAROOM @ 12EX', keepers: [10], day: TODAY, exempt: true, units: units(51, 4), parked: [] }];
  const q = async sql => (/FROM mench\.active_links l WHERE l\.entity_in = \$1/.test(sql) ? [...listed].map(([unit, link]) => ({ id: link, entity_out: unit })) : []);
  const client = { query: async (sql, args) => ({ rows: writes(sql, args, c => { appended.push({ type: c.type, a: c.replaces || c.entity_in, b: c.entity_out }); if (c.replaces) { for (const [u, l] of listed) if (l === c.replaces) listed.delete(u); } else if (c.entity_in === LIST) listed.set(c.entity_out, ++made); return made; }) || [] }), release: () => {} };
  const G = Guesty({ one: async () => null, status: s => s, closed: k => ({ m: 'hand', o: 'owner', sr: 'linked' }[k]), booked: k => k === 'b', itself: k => ['an', 'bw', 'a'].includes(k) });
  const pms = { reach: async id => ({ conn: { id, site: 7, handle: 'Conn' + id, name: 'Guesty Canada', creator, pms: { name: 'Guesty' } } }), adapterOf: () => ({ books: { changes: G, reasons: { hold: 'Do not sell' } } }), permOf: async () => perm, clientFor: async () => g.c,
    readSoon: (...a) => read.push(a), changedTo: async (way, m, id, { words = [], why }) => { changed.push({ by: m.id, unit: id, why, words }); } };
  const rebook = Change({ q: async () => [], pms, engine: { pmsIdOf: async (conn, born, id) => 'g' + id, objOf: async () => 0 }, portfolio: { forBooking: async () => ({ manages: () => creator === 1 }) }, Say, Refuse });
  const all = () => new Map([...multis.flatMap(m => m.units.map(u => [u.id, { ...u, day: m.day, multi: m.id }])), ...also]);
  const portfolio = { multis: async (me, o) => (loading ? null : { rows: multis, units: new Map((o.also || []).filter(id => all().has(id)).map(id => [id, all().get(id)])), of: ids => [...new Set(ids.flatMap(id => multis.filter(m => (m.bookings || []).includes(id)).map(m => m.id)))] }) };
  const one = One({ q, pool: { connect: async () => client }, pms, rebook, portfolio, born: { idsOf: async () => ({ oneunitonsale: LIST }) }, Say, host: s => s.host, log: m => logs.push(m), pause: async () => {} });
  return { one, g, multis, appended, changed, read, logs, listed };
}
const sets = u => ({ id: u.id, home: u.home || u.id, fixed: !!u.fixed, taken: new Set(u.taken || []), mine: new Set(u.mine || []), echo: new Set(u.echo || []) }), four = (over = {}) => [1, 2, 3, 4].map(id => sets({ id, ...(over[id] || {}) }));
/** what has to change for one multi-unit by itself */
const solo = ({ units, parked = [], ...rest }) => One.plan({ multis: [{ id: 1, units, parked }], ...rest });
/** the numbers a check goes by, said otherwise for one piece of work */
const withNumbers = async (says, work) => { const was = numbers.use({ now: new Map(Object.entries({ unitsonsaleofamultiunit: 1, monthsoneunitiskeptonsale: 18, nightrangeschangedinarun: 400, nightsblockedatonce: 730, ...says })), lost: [], missing: [] }); try { return await work(); } finally { numbers.use(was); } };

(async () => {
  await test('of four units with no reservation three are closed and one is on sale; with one reservation, two are closed and one more is on sale', () => {
    const D = ['2027-03-01', '2027-03-02'];
    assert.deepStrictEqual(solo({ units: four(), days: D }), [2, 3, 4].map(unit => ({ unit, open: false, from: '2027-03-01', to: '2027-03-03' })));
    assert.deepStrictEqual(solo({ units: four({ 1: { taken: ['2027-03-02'] } }), days: D }), [{ unit: 2, open: false, from: '2027-03-01', to: '2027-03-02' }, { unit: 3, open: false, from: '2027-03-01', to: '2027-03-03' }, { unit: 4, open: false, from: '2027-03-01', to: '2027-03-03' }]);
  });
  await test('the units are sold one by one: the next is opened where the one before is taken, and where all are taken nothing is', () => {
    const D = ['2027-03-01'], mine = { mine: D }, taken = { taken: D };
    assert.deepStrictEqual(solo({ units: four({ 1: taken, 2: mine, 3: mine, 4: mine }), days: D }), [{ unit: 2, open: true, from: '2027-03-01', to: '2027-03-02' }]);
    assert.deepStrictEqual(solo({ units: four({ 1: taken, 2: taken, 3: taken, 4: mine }), days: D }), [{ unit: 4, open: true, from: '2027-03-01', to: '2027-03-02' }]);
    assert.deepStrictEqual(solo({ units: four({ 1: taken, 2: taken, 3: taken, 4: taken }), days: D }), []);
    assert.deepStrictEqual(solo({ units: four({ 2: mine, 3: mine, 4: mine }), days: D }), [], 'as it is meant to be: nothing to do');
    assert.deepStrictEqual(solo({ units: four({ 1: taken, 2: { mine: D, taken: D }, 3: mine, 4: mine }), days: D }), [{ unit: 3, open: true, from: '2027-03-01', to: '2027-03-02' }], 'a night of its own that somebody stays on since is taken, and left alone');
  });
  await test('more units on sale at a time, and with as many as there are, everything is opened again', () => {
    const D = ['2027-03-01'], mine = { mine: D };
    assert.deepStrictEqual(solo({ units: four({ 2: mine, 3: mine, 4: mine }), days: D, keep: 2 }), [{ unit: 2, open: true, from: '2027-03-01', to: '2027-03-02' }]);
    assert.deepStrictEqual(solo({ units: four({ 2: mine, 3: mine, 4: mine }), days: D, keep: 4 }).map(s => [s.unit, s.open]), [[2, true], [3, true], [4, true]]);
    assert.deepStrictEqual(solo({ units: four(), days: D, keep: 0 }).length, 3, 'never fewer than one');
  });
  await test('a reservation that waits for a unit has one kept open on all its nights, beside the one on sale; where no unit is free on all of them, one more is open each night', () => {
    const D = days('2027-03-01', '2027-03-05'), mine = { mine: D }, b = { in: '2027-03-02', out: '2027-03-04' };
    assert.deepStrictEqual(solo({ units: four({ 2: mine, 3: mine, 4: mine }), days: D, parked: [b] }), [{ unit: 2, open: true, from: '2027-03-02', to: '2027-03-04' }], 'it waits for the one that is open, and the next is on sale meanwhile');
    assert.deepStrictEqual(solo({ units: four({ 1: { taken: ['2027-03-03'] }, 2: { mine: D.filter(d => d !== '2027-03-03') }, 3: mine, 4: mine }), days: D, parked: [b] }), [{ unit: 2, open: true, from: '2027-03-02', to: '2027-03-03' }, { unit: 3, open: true, from: '2027-03-03', to: '2027-03-04' }], 'a unit that is free on both its nights is opened for it, and one is on sale on each');
    const split = solo({ units: [sets({ id: 1, taken: ['2027-03-03'] }), sets({ id: 2, taken: ['2027-03-02'], mine: ['2027-03-03'] })], days: D, parked: [b] });
    assert.deepStrictEqual(split, [{ unit: 2, open: true, from: '2027-03-03', to: '2027-03-04' }, { unit: 2, open: false, from: '2027-03-01', to: '2027-03-02' }, { unit: 2, open: false, from: '2027-03-04', to: '2027-03-05' }], 'no unit is free on both: what is free on each night stays open');
  });
  await test('further ahead than the months kept nothing is closed, and what is its own there is opened; the months end with a month', () => {
    assert.deepStrictEqual(solo({ units: four({ 2: { mine: ['2027-03-01', '2027-03-02'] } }), days: ['2027-03-01'], beyond: ['2027-03-02'] }), [{ unit: 2, open: true, from: '2027-03-02', to: '2027-03-03' }, { unit: 3, open: false, from: '2027-03-01', to: '2027-03-02' }, { unit: 4, open: false, from: '2027-03-01', to: '2027-03-02' }]);
    assert.deepStrictEqual([One.until('2027-01-02', 18), One.until('2027-01-31', 18), One.until('2027-08-15', 6), One.until('2027-12-31', 0)], ['2028-08-01', '2028-08-01', '2028-03-01', '2028-01-01']);
  });

  await test('the first run closes every free unit but the first for the months kept, says so on Mench, and places each under @OneUnitOnSale; the next run finds nothing to do', async () => {
    const w = world(), r = await w.one.check(SITE, ME);
    assert.deepStrictEqual(w.g.sent(), [52, 53, 54].map(u => ['g' + u, TODAY, END, 'close']));
    assert.deepStrictEqual(w.g.said.find(x => x[0] === 'PUT')[2], { startDate: TODAY, endDate: '2028-07-31', status: 'unavailable', blockReason: 'Do not sell', note: NOTE });
    assert.deepStrictEqual([r.multis, r.units, r.closed, r.opened, r.ranges, r.closedOn, r.held, r.left, r.notes], [1, 4, 3 * NIGHTS, 0, 3, 3, 3 * NIGHTS, 0, []]);
    assert.deepStrictEqual(w.appended, [52, 53, 54].map(b => ({ type: INCLUDE, a: LIST, b })));
    assert.deepStrictEqual(w.changed, [52, 53, 54].map(unit => ({ by: 1, unit, why: 'Only so many units of VAROOM @ 12EX are on sale at a time', words: ['Nights blocked: ' + TODAY + ' to ' + END] }))); assert.deepStrictEqual(w.read, [52, 53, 54].map(u => [10, 'PMSBlocks', 'g' + u]));
    assert.match(w.one.did(r), /^1731 nights closed on 3 units, so that one unit of each multi-unit is on sale at a time$/);
    assert.deepStrictEqual(w.g.onSale([51, 52, 53, 54], '2027-06-01'), [51]); assert.deepStrictEqual(w.g.onSale([51, 52, 53, 54], '2028-08-01').length, 4, 'the day after the months kept');
    const again = await w.one.check(SITE, ME); assert.deepStrictEqual([again.ranges, again.closed, again.held, w.g.sent().length, w.appended.length, w.one.did(again)], [0, 0, 3 * NIGHTS, 3, 3, '']);
    assert.deepStrictEqual(await w.one.loopRun(SITE, ME, { hashtag: 'L' }), { found: [], trouble: [] });
  });
  await test('as the one on sale is booked, the next is opened for those nights, and closed again once the booking is gone', async () => {
    const w = world(); await w.one.check(SITE, ME); const before = w.g.sent().length;
    w.g.book('g51', '2027-03-10', '2027-03-13'); const r = await w.one.check(SITE, ME);
    assert.deepStrictEqual(w.g.sent().slice(before), [['g52', '2027-03-10', '2027-03-13', 'open']]); assert.deepStrictEqual([r.opened, r.openedOn, r.closed, r.held], [3, 1, 0, 3 * NIGHTS - 3]); assert.strictEqual(w.one.did(r), '3 nights opened again on 1 units');
    assert.deepStrictEqual(['2027-03-09', '2027-03-10', '2027-03-12', '2027-03-13'].map(d => w.g.onSale([51, 52, 53, 54], d)), [[51], [52], [52], [51]]);
    w.g.book('g52', '2027-03-11', '2027-03-12', 'r2'); await w.one.check(SITE, ME); assert.deepStrictEqual(['2027-03-10', '2027-03-11', '2027-03-12'].map(d => w.g.onSale([51, 52, 53, 54], d)), [[52], [53], [52]], 'and the third, where the second is taken as well');
    w.g.free('g51', '2027-03-10', '2027-03-13'); w.g.free('g52', '2027-03-11', '2027-03-12'); await w.one.check(SITE, ME);
    for (const d of ['2027-03-10', '2027-03-11', '2027-03-12']) assert.deepStrictEqual(w.g.onSale([51, 52, 53, 54], d), [51], d);
    assert.strictEqual(w.appended.length, 3, 'a unit is placed under it once');
  });
  await test('a night somebody stays, a night of its owner and a night a person closed are never touched, and count as taken', async () => {
    const w = world(); w.g.hand('g51', '2027-05-01', '2027-05-04'); w.g.owner('g52', '2027-05-02', '2027-05-03'); w.g.book('g53', '2027-05-01', '2027-05-02');
    await w.one.check(SITE, ME);
    assert.deepStrictEqual(['2027-05-01', '2027-05-02', '2027-05-03', '2027-05-04'].map(d => w.g.onSale([51, 52, 53, 54], d)), [[52], [53], [52], [51]]);
    for (const d of ['2027-05-01', '2027-05-02', '2027-05-03']) assert.strictEqual(w.g.by('g51', d, 'm').note, 'Painter'); assert.ok(w.g.by('g52', '2027-05-02', 'o') && !w.g.by('g52', '2027-05-02', 'm')); assert.ok(w.g.by('g53', '2027-05-01', 'b') && !w.g.by('g53', '2027-05-01', 'm'));
    w.multis[0].exempt = false; await w.one.check(SITE, ME);
    for (const d of ['2027-05-01', '2027-05-02', '2027-05-03']) assert.strictEqual(w.g.by('g51', d, 'm').note, 'Painter', 'what a person closed stays closed when the rest is opened');
  });
  await test('a reservation that waits on the multi-unit has a unit opened for it, and a reservation that changed starts the check only where it is of a multi-unit that is kept', async () => {
    const rows = [{ id: 50, h: 'M50', t: 'VAROOM @ 12EX', keepers: [10], day: TODAY, exempt: true, parked: [], bookings: [700], units: [51, 52, 53].map(id => ({ id, h: 'U' + id, t: 'R' + id, active: true, keepers: [10] })) },
      { id: 60, h: 'M60', t: 'DTROOM @ 9BAR', keepers: [10], day: TODAY, exempt: true, parked: [], bookings: [800], units: [61, 62].map(id => ({ id, h: 'U' + id, t: 'R' + id, active: true, keepers: [10] })) }];
    const w = world({ rows }); await w.one.check(SITE, ME); const before = w.g.said.length;
    rows[0].parked = [{ id: 700, in: '2027-04-01', out: '2027-04-04' }]; const r = await w.one.check(SITE, ME, { bookings: [700] });
    assert.deepStrictEqual(w.g.said.slice(before).filter(x => x[0] === 'GET').map(x => x[1]), ['g51', 'g52', 'g53', 'g61', 'g62'], 'all that are kept are gone through: which of them share a home is only sure once their calendars are read');
    assert.deepStrictEqual(w.g.sent().slice(-1), [['g52', '2027-04-01', '2027-04-04', 'open']]); assert.deepStrictEqual([r.multis, r.opened, r.ranges], [2, 3, 1]);
    assert.deepStrictEqual(w.g.onSale([51, 52, 53], '2027-04-02'), [51, 52], 'one for whoever waits, and one on sale');
    const quiet = w.g.said.length, none = await w.one.check(SITE, ME, { bookings: [999] }); assert.deepStrictEqual([none.multis, none.ranges, w.g.said.length], [0, 0, quiet], 'a reservation of another home asks the PMS nothing');
    assert.deepStrictEqual(await w.one.loopRun(SITE, ME, { hashtag: 'L' }, [999]), { found: [], trouble: [] });
  });
  await test('a multi-unit that is exempt no more has every night of the check opened again, and its units are taken from under @OneUnitOnSale', async () => {
    const w = world(); await w.one.check(SITE, ME); const links = [...w.listed.values()]; w.g.book('g53', '2027-02-01', '2027-02-03');
    w.multis[0].exempt = false; const r = await w.one.check(SITE, ME);
    assert.deepStrictEqual(w.g.sent().slice(3), [['g52', TODAY, END, 'open'], ['g53', TODAY, END, 'open'], ['g54', TODAY, END, 'open']]);
    assert.deepStrictEqual(r.freed, ['VAROOM 12EX-R2', 'VAROOM 12EX-R3', 'VAROOM 12EX-R4']); assert.deepStrictEqual(w.appended.slice(3), links.map(a => ({ type: REMOVAL, a, b: undefined }))); assert.strictEqual(w.listed.size, 0);
    assert.deepStrictEqual(w.changed.slice(3).map(c => [c.unit, c.why, c.words]), [52, 53, 54].map(u => [u, 'Its multi-unit is not kept to few units on sale any more', ['Nights opened: ' + TODAY + ' to ' + END]]));
    assert.match(w.one.did(r), /kept to one unit on sale no more: VAROOM 12EX-R2, VAROOM 12EX-R3, VAROOM 12EX-R4$/); assert.ok(w.g.by('g53', '2027-02-01', 'b'), 'a booking stays');
    assert.deepStrictEqual(w.g.onSale([51, 52, 54], '2027-06-01'), [51, 52, 54]);
    const after = w.g.sent().length; await w.one.check(SITE, ME); assert.strictEqual(w.g.sent().length, after, 'and it is not looked at again');
  });
  await test('so has one that Genie is not on for any more, or that is no multi-unit\'s unit; where its licenses are not read, nothing is known and nothing is changed', async () => {
    const unit = (id, multi) => [id, { id, h: 'U' + id, t: 'R' + id, active: true, keepers: [10], day: TODAY, multi }], marked = w => { for (const u of [71, 72]) w.g.hand('g' + u, '2027-02-01', '2027-02-04', NOTE); return w; };
    const off = marked(world({ rows: [], kept: [71, 72], also: new Map([unit(71, 70), unit(72, 0)]) })), r = await off.one.check(SITE, ME);
    assert.deepStrictEqual(off.g.sent(), [['g71', '2027-02-01', '2027-02-04', 'open'], ['g72', '2027-02-01', '2027-02-04', 'open']]); assert.deepStrictEqual(r.freed, ['R71', 'R72']); assert.strictEqual(off.listed.size, 0);
    const unread = marked(world({ rows: [{ id: 70, h: 'M70', t: 'SQROOM @ 3CHE', keepers: [10], day: TODAY, exempt: null, parked: [], units: [71, 72].map(id => ({ id, h: 'U' + id, t: 'R' + id, active: true, keepers: [10] })) }], kept: [71, 72] })), u = await unread.one.check(SITE, ME);
    assert.deepStrictEqual([unread.g.sent(), u.freed, unread.listed.size], [[], [], 2]); assert.match(u.notes[0], /^SQROOM @ 3CHE: its licenses are not read, so nothing was changed there$/);
    const gone = world({ rows: [], kept: [99] }); assert.deepStrictEqual([(await gone.one.check(SITE, ME)).freed, gone.g.said, gone.listed.size], [[], [], 1], 'a unit this member does not read is somebody else\'s');
  });
  await test('where the PMS does not keep the note of the first nights closed, they are opened again and nothing more is closed: the check could not tell them from a person\'s', async () => {
    const w = world({ keeps: false }), r = await w.one.check(SITE, ME);
    assert.deepStrictEqual(w.g.sent(), [['g52', TODAY, END, 'close'], ['g52', TODAY, END, 'open']]); assert.deepStrictEqual([r.closed, r.closedOn, r.held], [0, 0, 0]);
    assert.match(r.notes[0], /^Guesty did not keep the line that says who closed these nights, so they were opened again and nothing more is closed$/);
    assert.deepStrictEqual(w.g.onSale([51, 52, 53, 54], '2027-06-01'), [51, 52, 53, 54]); assert.deepStrictEqual((await w.one.loopRun(SITE, ME, { hashtag: 'L' })).found, []);
  });
  await test('a unit the PMS takes no change for is left for this run and said, and the others go on; where the PMS does not answer, the run ends there', async () => {
    const w = world({ fails: { g53: new PmsError('no', { kind: 'error', status: 422 }) } }), r = await w.one.check(SITE, ME);
    assert.deepStrictEqual(w.g.sent(), [52, 53, 54].map(u => ['g' + u, TODAY, END, 'close'])); assert.deepStrictEqual([r.closed, r.closedOn, r.ranges], [2 * NIGHTS, 2, 2]); assert.match(r.notes[0], /^VAROOM 12EX-R3: Guesty did not take it \(it answered 422\)$/);
    assert.deepStrictEqual(w.changed.map(c => c.unit), [52, 54]); assert.deepStrictEqual(w.g.onSale([51, 52, 53, 54], '2027-06-01'), [51, 53], 'what was not closed is closed at the next run');
    const first = world({ fails: { g52: new PmsError('no', { kind: 'error', status: 422 }) } }), f = await first.one.check(SITE, ME); assert.deepStrictEqual([first.g.sent().length, f.closedOn], [3, 2], 'the first of a run too: the next one closed is the one read again');
    const silent = world({ fails: { g53: new PmsError('Guesty did not answer', { kind: 'network' }) } }), s = await silent.one.check(SITE, ME);
    assert.deepStrictEqual(silent.g.sent().map(x => x[0]), ['g52', 'g53']); assert.deepStrictEqual(s.notes, ['Guesty did not answer']); assert.deepStrictEqual(silent.changed.map(c => c.unit), [52], 'what was closed before it is written on Mench all the same');
  });
  const twins = (more = {}) => { const unit = (id, tied) => ({ id, h: 'U' + id, t: 'R' + id, active: true, keepers: [10], tied });
    return [{ id: 50, h: 'M50', t: 'DTROOM @ 9BAR', keepers: [10], day: TODAY, exempt: true, parked: [], bookings: [700], units: [51, 52, 53].map(id => unit(id, more.untied ? [] : [id + 10])) }, { id: 60, h: 'M60', t: 'DTROOM @ 9BAR-B', keepers: [10], day: TODAY, exempt: true, parked: [], bookings: [800], units: [61, 62, 63].map(id => unit(id, more.untied ? [] : [id - 10])) }]; };
  const BOTH = [51, 52, 53].flatMap(u => [['g' + u, 'g' + (u + 10)], ['g' + (u + 10), 'g' + u]]), FROM_A = [51, 52, 53].map(u => ['g' + u, 'g' + (u + 10)]), ALL6 = [51, 52, 53, 61, 62, 63];
  await test('a home that is listed under two multi-units is open on both or closed on both: as the one on sale is booked, the next opens on both sides, though a rule carries each block over to the other', async () => {
    const w = world({ rows: twins(), rules: BOTH }), r = await w.one.check(SITE, ME);
    assert.deepStrictEqual(w.g.sent(), [52, 53, 62, 63].map(u => ['g' + u, TODAY, END, 'close'])); assert.deepStrictEqual([r.multis, r.units, r.closedOn], [2, 6, 4]); assert.deepStrictEqual(w.g.onSale(ALL6, '2027-06-01'), [51, 61]);
    const again = await w.one.check(SITE, ME); assert.deepStrictEqual([again.ranges, again.notes, w.g.sent().length], [0, [], 4], 'a block that was carried over from its twin is no reason of its own, so nothing is done twice');
    w.g.book('g51', '2027-03-10', '2027-03-12'); const booked = await w.one.check(SITE, ME, { bookings: [700] });
    assert.deepStrictEqual(w.g.sent().slice(4), [['g52', '2027-03-10', '2027-03-12', 'open'], ['g62', '2027-03-10', '2027-03-12', 'open']], 'both listings of the next home, or each would stay closed by the other'); assert.deepStrictEqual([booked.multis, booked.opened], [2, 4]);
    assert.deepStrictEqual(['2027-03-09', '2027-03-10', '2027-03-11', '2027-03-12'].map(d => w.g.onSale(ALL6, d)), [[51, 61], [52, 62], [52, 62], [51, 61]]);
    w.g.free('g51', '2027-03-10', '2027-03-12'); await w.one.check(SITE, ME); assert.deepStrictEqual(w.g.onSale(ALL6, '2027-03-10'), [51, 61]); assert.deepStrictEqual(w.g.sent().slice(6), [['g52', '2027-03-10', '2027-03-12', 'close'], ['g62', '2027-03-10', '2027-03-12', 'close']]);
    w.g.hand('g53', '2027-04-01', '2027-04-02', 'Inspection'); w.g.book('g51', '2027-04-01', '2027-04-02', 'r8'); w.g.book('g62', '2027-04-01', '2027-04-02', 'r9'); await w.one.check(SITE, ME);
    assert.deepStrictEqual(w.g.onSale(ALL6, '2027-04-01'), [], 'the first is booked, the second is booked as its twin, and the third somebody closed: none is opened'); assert.strictEqual(w.g.by('g53', '2027-04-01', 'm').note, 'Inspection');
  });
  await test('where Mench does not know yet that two units are one home, the block that is carried over says so, and a rule that carries one way only is enough', async () => {
    const w = world({ rows: twins({ untied: true }), rules: FROM_A }); await w.one.check(SITE, ME); assert.deepStrictEqual(w.g.sent().map(x => x[0]), ['g52', 'g53', 'g62', 'g63']);
    assert.deepStrictEqual((await w.one.check(SITE, ME)).ranges, 0); w.g.book('g51', '2027-03-10', '2027-03-12'); const before = w.g.said.length, r = await w.one.check(SITE, ME, { bookings: [700] });
    assert.deepStrictEqual(w.g.said.slice(before).filter(x => x[0] === 'GET').map(x => x[1]), ['g51', 'g52', 'g53', 'g61', 'g62', 'g63'], 'the multi-unit its units are carried over to is read with it, though nothing said they belong together'); assert.deepStrictEqual(w.g.sent().slice(4), [['g52', '2027-03-10', '2027-03-12', 'open'], ['g62', '2027-03-10', '2027-03-12', 'open']]); assert.strictEqual(r.multis, 2);
    assert.deepStrictEqual(w.g.onSale(ALL6, '2027-03-10'), [52, 62]);
  });
  await test('a unit that shares its nights with a listing the check does not keep is never closed, and is the first on sale: the others are closed while it is free', async () => {
    const unit = (id, tied = []) => ({ id, h: 'U' + id, t: 'R' + id, active: true, keepers: [10], tied }), rows = [{ id: 50, h: 'M50', t: 'DT2B @ 9BAR', keepers: [10], day: TODAY, exempt: true, parked: [], units: [unit(51), unit(52, [99]), unit(53)] }];
    const w = world({ rows, rules: [['g99', 'g52'], ['g52', 'g99']] }); await w.one.check(SITE, ME);
    assert.deepStrictEqual(w.g.sent(), [['g51', TODAY, END, 'close'], ['g53', TODAY, END, 'close']]); assert.deepStrictEqual(w.g.onSale([51, 52, 53, 99], '2027-06-01'), [52, 99], 'the listing it is sold as by itself stays on sale');
    w.g.book('g99', '2027-03-10', '2027-03-12'); await w.one.check(SITE, ME); assert.deepStrictEqual(w.g.sent().slice(2), [['g51', '2027-03-10', '2027-03-12', 'open']]); assert.deepStrictEqual(w.g.onSale([51, 52, 53], '2027-03-10'), [51]);
    const unknown = world({ rows: [{ ...rows[0], units: [unit(51), unit(52), unit(53)] }], rules: [['g99', 'g52']] }); unknown.g.hand('g99', '2027-05-01', '2027-05-03', 'Painter'); await unknown.one.check(SITE, ME);
    assert.deepStrictEqual(unknown.g.sent(), [['g51', TODAY, '2027-05-01', 'close'], ['g51', '2027-05-03', END, 'close'], ['g53', TODAY, END, 'close']], 'a block that is carried over from a listing which is none of these units says the same, and its nights are taken: the next home is on sale then');
    const had = world({ rows, rules: [] }); had.g.hand('g52', '2027-02-01', '2027-02-03', NOTE); await had.one.check(SITE, ME); assert.deepStrictEqual(had.g.sent()[0], ['g52', '2027-02-01', '2027-02-03', 'open'], 'and what the check closed there before it knew is opened');
  });
  await test('a multi-unit that shares a home with one whose calendar is not given is left as it is too, and the others go on', async () => {
    const lone = { id: 70, h: 'M70', t: 'VAROOM @ 12EX', keepers: [10], day: TODAY, exempt: true, parked: [], units: [71, 72].map(id => ({ id, h: 'U' + id, t: 'R' + id, active: true, keepers: [10], tied: [] })) };
    const w = world({ rows: [...twins(), lone], rules: BOTH, fails: {} }), real = w.g.c.get; w.g.c.get = async (path, p) => (/g62$/.test(path) ? { status: 200 } : real(path, p)); const r = await w.one.check(SITE, ME);
    assert.deepStrictEqual(w.g.sent(), [['g72', TODAY, END, 'close']]); assert.deepStrictEqual([r.multis, r.notes.length], [1, 1]); assert.match(r.notes[0], /^DTROOM @ 9BAR-B: Guesty does not give the calendar of this home just now\. Nothing was changed$/);
  });
  await test('a run changes so many ranges at the most and leaves the rest to the next; only so many units stay on sale as Mench says; and the months are Mench\'s too', async () => {
    const few = world(), r = await withNumbers({ nightrangeschangedinarun: 2 }, () => few.one.check(SITE, ME));
    assert.deepStrictEqual([few.g.sent().length, r.ranges, r.left], [2, 2, 1]); assert.match(await withNumbers({ nightrangeschangedinarun: 2 }, async () => few.one.did(r)), /; 1 changes left for the next run$/);
    const rest = await few.one.check(SITE, ME); assert.deepStrictEqual([rest.ranges, rest.left, few.g.sent().length], [1, 0, 3]);
    const two = world(); await withNumbers({ unitsonsaleofamultiunit: 2 }, () => two.one.check(SITE, ME)); assert.deepStrictEqual(two.g.onSale([51, 52, 53, 54], '2027-06-01'), [51, 52]);
    const back = await withNumbers({ unitsonsaleofamultiunit: 9 }, () => two.one.check(SITE, ME)); assert.deepStrictEqual([two.g.onSale([51, 52, 53, 54], '2027-06-01'), back.opened], [[51, 52, 53, 54], 2 * NIGHTS], 'as many as it has units: all of them are open again');
    const year = world(); await withNumbers({ monthsoneunitiskeptonsale: 12 }, () => year.one.check(SITE, ME)); assert.deepStrictEqual(year.g.sent()[0], ['g52', TODAY, '2028-02-01', 'close']);
    await year.one.check(SITE, ME); assert.deepStrictEqual(year.g.sent().slice(3), [52, 53, 54].map(u => ['g' + u, '2028-02-01', END, 'close']), 'and further once it says more');
    await withNumbers({ monthsoneunitiskeptonsale: 12 }, () => year.one.check(SITE, ME)); assert.deepStrictEqual(year.g.sent().slice(6), [52, 53, 54].map(u => ['g' + u, '2028-02-01', END, 'open']), 'what it closed beyond the months kept is opened');
  });
  await test('nothing is closed further than the calendar was given, a unit that is not active is left out, and one that asks first is told what would be done while nothing is sent', async () => {
    const short = world({ gives: 100 }); await short.one.check(SITE, ME); assert.deepStrictEqual(short.g.sent()[0], ['g52', TODAY, '2027-04-12', 'close']);
    const holed = world({ hole: '2027-03-05' }), h = await holed.one.check(SITE, ME); assert.deepStrictEqual(holed.g.sent(), []); assert.match(h.notes[0], /^VAROOM @ 12EX: Guesty does not give the calendar of this home just now\. Nothing was changed$/, 'a calendar with a night missing is not taken for a free one');
    const rows = [{ id: 50, h: 'M50', t: 'VAROOM @ 12EX', keepers: [10], day: TODAY, exempt: true, parked: [], units: [51, 52, 53].map(id => ({ id, h: 'U' + id, t: 'R' + id, active: id !== 51, keepers: [10] })) }];
    const off = world({ rows }); await off.one.check(SITE, ME); assert.deepStrictEqual(off.g.sent(), [['g53', TODAY, END, 'close']]); assert.ok(!off.g.said.some(x => x[1] === 'g51'));
    const dry = world(), r = await dry.one.check(SITE, ME, { dry: true });
    assert.deepStrictEqual([dry.g.sent(), dry.appended, dry.changed, r.closed, r.closedOn, r.ranges], [[], [], [], 3 * NIGHTS, 3, 3]); assert.match(dry.one.did(r), /^1731 nights closed on 3 units/);
  });
  await test('it is for whoever may close nights by hand, through a connection given Read and write; and it waits while the listings are still being read', async () => {
    for (const c of [{ perm: 'read' }, { creator: 2 }]) { const w = world(c), r = await w.one.check(SITE, ME); assert.deepStrictEqual([w.g.said, w.appended, r.closed], [[], [], 0]); assert.match(r.notes[0], c.perm ? /^VAROOM @ 12EX: Guesty Canada reads reservations and does not change them/ : /^VAROOM @ 12EX: .*members who were given it/); }
    const w = world({ loading: true }); assert.match((await w.one.check(SITE, ME)).trouble[0], /still being read/); await assert.rejects(w.one.check(SITE, ME, { bookings: [700] }), e => e instanceof Say && e.again === true); await assert.rejects(w.one.loopRun(SITE, ME, { hashtag: 'L' }, [700]), e => e.again === true);
    assert.deepStrictEqual(await w.one.loopRun(SITE, ME, { hashtag: 'L' }), { found: [], trouble: ['the listings were still being read: the next run looks again'] });
  });
  await test('Guesty: everything that holds a night is said, a line for each, with how many nights its calendar gave', async () => {
    const g = guesty(), G = Guesty({ one: async () => null, status: s => s, closed: k => ({ m: 'hand', o: 'owner' }[k]), booked: k => k === 'b', itself: k => ['an', 'bw', 'a'].includes(k) });
    g.book('L1', '2027-02-13', '2027-02-15'); g.hand('L1', '2027-02-14', '2027-02-16', ' Painter  comes ');
    assert.deepStrictEqual(await G.holds(g.c, 'L1', '2027-02-13', '2027-02-18'), { nights: 5, from: '2027-02-13', to: '2027-02-18', list: [{ day: '2027-02-13', why: 'booked', booking: 'r1', note: '', of: '' }, { day: '2027-02-14', why: 'booked', booking: 'r1', note: '', of: '' }, { day: '2027-02-14', why: 'hand', booking: '', note: 'Painter comes', of: '' }, { day: '2027-02-15', why: 'hand', booking: '', note: 'Painter comes', of: '' }] });
    const twin = guesty({ rules: [['L1', 'L2']] }), T = Guesty({ one: async () => null, status: x => x, closed: k => ({ m: 'hand', sr: 'linked' }[k]), booked: k => k === 'b', itself: () => false }); twin.book('L1', '2027-02-13', '2027-02-14', 'r7'); twin.hand('L1', '2027-02-14', '2027-02-15');
    assert.deepStrictEqual((await T.holds(twin.c, 'L2', '2027-02-13', '2027-02-16')).list, [{ day: '2027-02-13', why: 'linked', booking: 'r7', note: '', of: 'L1' }, { day: '2027-02-14', why: 'linked', booking: '', note: '', of: 'L1' }], 'what a rule carried over says which listing it is from, with the booking where it is one');
    assert.deepStrictEqual((await G.taken(g.c, 'L1', '2027-02-13', '2027-02-18')).map(x => x.day + ' ' + x.why), ['2027-02-13 booked', '2027-02-14 booked', '2027-02-15 hand'], 'one thing of a night, as before');
    assert.strictEqual(await G.holds({ get: async () => ({ status: 200 }) }, 'L1', '2027-02-13', '2027-02-18'), null);
  });
  console.log(passed + ' tests passed');
})();
