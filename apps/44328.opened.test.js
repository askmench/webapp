// How often each page of a tree was opened by people who are not signed in (44328.opened.js). Mench, two servers and the clock are stood in for. Run: node apps/44328.opened.test.js
// What Mench is, in full: https://mench.com/about
'use strict';
const { test } = require('node:test'), assert = require('assert'), { fits, writes } = require('../tools/standin'), openedOf = require('./44328.opened'), zones = require('../zones');
const { LISTED_INTENT, REMOVAL } = require('../ids'), HOUR = 3600000, T0 = Date.parse('2027-01-02T20:00:00Z'), LIST = 70, SITE = { id: 2738 }, CAMP = { id: 32425 };
// the tree as a stranger walks it: #Camp leads to two pages, and a third is kept to some, so it is not in it
const TREE = { root: 'Camp', intents: { Camp: { id: '500' }, Look: { id: '501' }, Apply: { id: '502' } } };

/** a Mench of links, and servers on it, each with a memory of its own */
function mench() {
  const w = { t: T0, links: /** @type {any[]} */ ([]), ids: 100, wrote: 0, down: false, list: LIST };
  w.q = async (/** @type {string} */ sql, /** @type {any[]} */ args) => { if (w.down) throw new Error('no answer');
    const made = writes(sql, args, c => { w.wrote++; const id = ++w.ids; if (c.replaces) w.links = w.links.filter(l => l.id !== Number(c.replaces)); if (c.type !== REMOVAL) w.links.push({ ...c, id }); return id; }); if (made) return made;
    const rows = w.links.filter(fits(sql, args)).sort((a, b) => a.id - b.id); if (!/ GROUP BY l\.intent_in/.test(sql)) return rows;
    const sums = new Map(); for (const l of rows) sums.set(l.intent_in, (sums.get(l.intent_in) || 0) + Number(l.num)); return [...sums].map(([id, n]) => ({ id, n: String(n) })); };
  w.server = () => openedOf({ q: w.q, write: f => f(w.q), walk: async (site, tag) => (tag === 'Camp' ? TREE : null), list: async () => w.list, now: () => w.t, log: () => {} });
  w.said = () => w.links.map(l => [l.site, l.by, l.type, l.entity_out, l.entity_in, l.intent_in, l.intent_out, l.num, l.value].join(' ')).sort(); return w;
}
const days = { site: 'UTC', own: { 32425: 'America/Los_Angeles' } };

test('a page is counted where the tree leads to it as a stranger reads it, and of nobody who is signed in', async () => {
  zones.stub(days); try {
    const w = mench(), a = w.server();
    assert.deepStrictEqual(await a.opened(SITE, null, { tree: 'Camp', pages: ['Camp', 'Look', 'Look', '#Apply', 'Kept', 'constructor', '__proto__', 'not a name', 7] }, 'x'), { ok: true });
    assert.deepStrictEqual([...await a.of(500, [500, 501, 502, 503])], [['500', 1], ['501', 1], ['502', 1]], 'each once, and what the tree does not lead to not at all');
    for (const body of [{ tree: 'Nothing', pages: ['Camp'] }, { tree: 'constructor', pages: ['Camp'] }, { tree: 'Camp' }, { tree: 'Camp', pages: 'Look' }, { pages: ['Look'] }, {}]) assert.deepStrictEqual(await a.opened(SITE, null, body, 'x'), { ok: true }, 'the same answer whatever was counted');
    await a.opened(SITE, { id: 5 }, { tree: 'Camp', pages: ['Look'] }, 'x'); assert.deepStrictEqual([...await a.of(500, [501])], [['501', 1]], 'a member\'s walk is written as theirs, and counted by that');
    assert.strictEqual(w.wrote, 0, 'nothing is written as it is told');
  } finally { zones.stub(null); }
});
test('no more than so many in an hour from one address, and the hour after counts again', async () => {
  zones.stub(days); try {
    const w = mench(), a = w.server(), told = async (/** @type {string} */ from, /** @type {number} */ n) => { for (let i = 0; i < n; i++) await a.opened(SITE, null, { tree: 'Camp', pages: ['Camp', 'Look', 'Apply'] }, from); };
    await told('one', 250); assert.deepStrictEqual([...await a.of(500, [500, 501, 502])].map(x => x[1]), [200, 200, 200], '600 of them (numbers.test.json)');
    await told('another', 1); assert.deepStrictEqual([...await a.of(500, [500])], [['500', 201]], 'another address is another count');
    w.t += HOUR + 1; await told('one', 1); assert.deepStrictEqual([...await a.of(500, [500])], [['500', 202]]);
  } finally { zones.stub(null); }
});
test('what came is added to what Mench holds: a link for each page, tree, site and day, written by the site, and two servers add up', async () => {
  zones.stub(days); try {
    const w = mench(), a = w.server(), b = w.server(), at = (/** @type {any} */ s, /** @type {any} */ site, /** @type {string[]} */ pages) => s.opened(site, null, { tree: 'Camp', pages }, 'x');
    assert.strictEqual(await a.keep(), 0, 'nothing came'); await at(a, SITE, ['Camp', 'Look']); await at(a, SITE, ['Look']); await at(b, SITE, ['Look']); await at(b, CAMP, ['Look']);
    assert.strictEqual(await a.keep(), 2); assert.strictEqual(await a.keep(), 0, 'once'); const kind = LISTED_INTENT + ' ' + LIST;
    assert.deepStrictEqual(w.said(), [`2738 2738 ${kind} 2738 500 500 1 2027-01-02`, `2738 2738 ${kind} 2738 501 500 2 2027-01-02`]);
    assert.strictEqual(await b.keep(), 2); assert.deepStrictEqual(w.said(), [`2738 2738 ${kind} 2738 500 500 1 2027-01-02`, `2738 2738 ${kind} 2738 501 500 3 2027-01-02`, `32425 32425 ${kind} 32425 501 500 1 2027-01-02`], 'the second adds its own to the link of that day, and another site has its own');
    assert.deepStrictEqual([...await b.of(500, [500, 501])].sort(), [['500', 1], ['501', 4]], 'on every site together');
    w.t = Date.parse('2027-01-03T07:30:00Z'); await at(a, SITE, ['Look']); await at(a, CAMP, ['Look']); await a.keep();
    assert.deepStrictEqual(w.said().filter(l => / 501 /.test(l)).map(l => l.split(' ').slice(-2).join(' on ')), ['1 on 2027-01-03', '3 on 2027-01-02', '2 on 2027-01-02'], 'a new day is a new link, and the day ends at midnight where the site is');
    assert.deepStrictEqual([...await a.of(500, [501])], [['501', 6]]);
  } finally { zones.stub(null); }
});
test('what could not be written is not lost, and with no list on Mench nothing is written', async () => {
  zones.stub(days); try {
    const w = mench(), a = w.server(); await a.opened(SITE, null, { tree: 'Camp', pages: ['Look'] }, 'x');
    w.down = true; assert.strictEqual(await a.keep().catch(() => -1), 0); w.down = false; assert.deepStrictEqual([...await a.of(500, [501])], [['501', 1]]); assert.strictEqual(await a.keep(), 1); assert.strictEqual(w.links.length, 1);
    w.list = 0; await a.opened(SITE, null, { tree: 'Camp', pages: ['Look'] }, 'x'); assert.strictEqual(await a.keep(), 0); assert.strictEqual(w.links.length, 1); w.list = LIST; assert.strictEqual(await a.keep(), 1, 'it waits until there is one'); assert.deepStrictEqual(w.links.map(l => l.num), [2]);
  } finally { zones.stub(null); }
});
