// How each connection is doing, as Mench holds it (3900164.doing.js). Mench, two servers and the clock are stood in for. Run: node apps/3900164.doing.test.js
// What Mench is, in full: https://mench.com/about
'use strict';
const { test } = require('node:test'), assert = require('assert'), { fits, writes } = require('../tools/standin'), doingOf = require('./3900164.doing'), named = require('../named'), zones = require('../zones');
const { INCLUDE, REMOVAL } = require('../ids'), MINUTE = 60000, T0 = Date.parse('2026-12-31T20:00:00Z'), KIND = { Listings: 301, Guests: 302, Reservations: 303 }, at = Object.fromEntries(doingOf.LISTS.map((h, i) => [h.toLowerCase(), 70 + i])), conn = { id: 7, site: 2738, company: 5 };
const HOW = named({ update: 'PMSUpdate' }), row = (born, read, more = {}) => ({ born, read, made: 0, changed: 0, matched: 0, failed: 0, gone: 0, left: 0, ...more });

/** a Mench of links, and servers on it, each with a memory of its own */
function mench() {
  const w = { t: T0, links: [], ids: 100, wrote: 0, down: false };
  w.q = async (sql, args) => { if (w.down) throw new Error('no answer');
    const made = writes(sql, args, c => { w.wrote++; const id = ++w.ids; if (c.replaces) w.links = w.links.filter(l => l.id !== Number(c.replaces)); if (c.type !== REMOVAL) w.links.push({ ...c, id, creator: c.by, at: new Date(w.t) }); return id; }); if (made) return made;
    const order = / ORDER BY l\.id (?:\+ 0 )?DESC/.test(sql) ? -1 : 1, most = Number((/ LIMIT (\d+)$/.exec(sql) || [])[1]) || 1e9; return w.links.filter(fits(sql, args)).sort((a, b) => order * (a.id - b.id)).slice(0, most).map(l => ({ ...l, ...(/DISTINCT l\.entity_out AS id/.test(sql) ? { id: l.entity_out } : {}) })); };
  w.server = () => doingOf({ q: w.q, write: f => f(w.q), kinds: async () => new Map(Object.entries(KIND)), now: () => w.t, log: () => {} });
  w.of = h => w.links.filter(l => l.entity_in === at[h.toLowerCase()]); return w;
}

test('an import a restart cut short is taken up with the kinds it has still to read, and nothing of it is left once it is over', async () => {
  const w = mench(), a = w.server(); await a.begins(at, conn, 51, { how: 'update', began: T0, tries: 0, births: Object.keys(KIND) }); assert.deepStrictEqual(await a.under(at), [7]);
  w.t += MINUTE; await a.read(at, conn, row('Listings', 40, { made: 2, matched: 3, left: 1 }), T0 + 1000);
  const b = w.server(), had = await b.underWay(at, 7); assert.deepStrictEqual({ ...had, link: 0 }, { link: 0, by: 51, how: 'update', began: T0, tries: 0, births: ['Guests', 'Reservations'] });
  assert.deepStrictEqual((await b.readOf(at, 7)).get('Listings'), { at: T0 + MINUTE, from: T0 + 1000, read: 40, new: 2, put: 3, failed: 0, gone: 0, left: 1 }); assert.strictEqual(await b.lastRead(at, 7), T0 + MINUTE); assert.strictEqual(await b.lastRead(at, 8), 0);
  await b.begins(at, conn, 51, { how: 'update', began: T0, tries: 1, births: had.births }); const again = await b.underWay(at, 7); assert.ok(again.link > had.link, 'it is said anew each time it is taken up'); assert.deepStrictEqual([again.tries, again.births], [1, ['Guests', 'Reservations']]);
  await b.over(at, conn, 51); assert.deepStrictEqual([await b.under(at), await b.underWay(at, 7), w.of('LeftToRead')], [[], null, []]); assert.strictEqual(w.of('PMSProofs').length, 1, 'what it read stays');
});
test('how the last reading ended stands in the place of the one before it, however it was said then', async () => {
  const w = mench(), a = w.server(), old = (h, value, more = {}) => w.links.push({ id: ++w.ids, type: INCLUDE, entity_in: at[h.toLowerCase()], entity_out: 7, creator: 7, value, at: new Date(T0 - 864e5), ...more }); assert.strictEqual(await a.last(at, 7), null);
  old('PMSImportReports', '{"state":"done","kinds":[]}'); old('PMSImportReports', '{"state":"failed","kinds":[{"born":"Listings"}]}'); assert.deepStrictEqual(await a.last(at, 7), { at: new Date(T0 - 864e5), state: 'failed', births: ['Listings'] });
  await a.ended(at, conn, { state: 'done', interactions: 12 }); await a.ended(at, conn, { state: 'done', interactions: 12 }); assert.deepStrictEqual([await a.last(at, 7), w.of('PMSImportReports').map(l => l.num)], [{ at: new Date(T0), state: 'done', births: [] }, [12]], 'and so do those before it');
  old('PMSProofs', '1204 read, 3 put right, 2026-12-30T19:00:00.000Z', { num: 301 }); old('PMSProofs', '160 read, 0 put right', { num: 302 }); const of = await a.readOf(at, 7); assert.deepStrictEqual([of.get('Listings').read, of.get('Listings').put, of.get('Listings').from, of.get('Guests').from], [1204, 3, Date.parse('2026-12-30T19:00:00.000Z'), 0]);
  old('PMSRunning', JSON.stringify({ how: '', started: '2026-12-31T19:00:00.000Z', tries: 2, kinds: [{ born: 'Listings' }, { born: 'Guests' }], done: { Listings: { read: 3 } } }), { creator: 51 }); const { link, ...x } = await a.underWay(at, 7); assert.ok(link); assert.deepStrictEqual(x, { by: 51, how: '', began: Date.parse('2026-12-31T19:00:00.000Z'), tries: 2, births: ['Guests'] });
  assert.strictEqual(HOW.of(HOW.say('update', 'x')), 'update');
});
test('of all connections at once: how the last reading of each ended, whether one is under way, and when one was read whole', async () => {
  const w = mench(), a = w.server(), other = { ...conn, id: 8 }; let asked = 0; const q = w.q; w.q = (sql, args) => { if (/^\s*SELECT/i.test(sql)) asked++; return q(sql, args); }; const b = w.server();
  await a.begins(at, conn, 51, { how: 'update', began: T0, tries: 0, births: ['Listings'] }); await a.ended(at, other, { state: 'failed', interactions: 3 }); w.t += MINUTE; await a.read(at, other, row('Guests', 4), T0);
  asked = 0; const all = await b.all(at); assert.deepStrictEqual([...all].sort((x, y) => x[0] - y[0]), [[7, { last: null, under: true, whole: 0 }], [8, { last: { at: new Date(T0), state: 'failed', births: [] }, under: false, whole: T0 + MINUTE }]]); assert.ok(asked <= 2, 'however many there are');
  await a.over(at, conn, 51); assert.strictEqual(((await b.all(at)).get(7) || {}).under, undefined);
});
test('calls are counted by the day of the project, once in so many minutes and as a server stops, and two servers add up', async () => {
  zones.stub({ site: 'UTC', own: { 5: 'America/Vancouver' } }); try {
    const w = mench(), a = w.server(), b = w.server(); await a.called(conn); await a.called(conn); assert.strictEqual(await a.count(at), 0, 'not at once'); assert.deepStrictEqual(await a.calls(at, conn), { today: 2, before: 0, last: T0 }); assert.strictEqual(w.wrote, 0);
    w.t += 61 * MINUTE; await b.called(conn); assert.strictEqual(await a.count(at), 1); assert.strictEqual(await b.count(at, true), 1); assert.strictEqual(await b.count(at, true), 0, 'nothing came since'); assert.deepStrictEqual(w.of('CallsOfConnections').map(l => [l.num, l.value, l.creator]), [[3, new Date(w.t).toISOString(), 7]]);
    w.t = Date.parse('2027-01-01T06:59:00Z'); await a.called(conn); w.t += 2 * MINUTE; await a.called(conn); await b.called(conn); assert.deepStrictEqual(await a.calls(at, conn), { today: 1, before: 4, last: w.t }, 'the day ends at midnight there'); await b.count(at, true); await a.count(at, true);
    assert.deepStrictEqual(w.of('CallsOfConnections').map(l => [l.num, l.value.slice(0, 13)]), [[4, '2027-01-01T06'], [2, '2027-01-01T07']]); assert.deepStrictEqual(await w.server().calls(at, conn), { today: 2, before: 4, last: w.t });
    await a.called(conn); w.down = true; await a.count(at, true); w.down = false; assert.strictEqual((await a.calls(at, conn)).today, 3, 'what could not be written is not lost'); await a.count(at, true); assert.strictEqual((await b.calls(at, conn)).today, 3);
  } finally { zones.stub(); }
});
