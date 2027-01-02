// Connectors: who keeps a connection and who takes it over (3900164.keeps.js), and one that stopped working (3900164.trouble.js). Mench and the clock are stood in for.
// Run: node apps/3900164.keeps.test.js. What Mench is, in full: https://mench.com/about
'use strict';
const assert = require('assert');
const { fits, writes } = require('../tools/standin');
const { PmsError } = require('./43017'), keepsOf = require('./3900164.keeps'), troubleOf = require('./3900164.trouble'), spaces = require('../spaces');
const { INCLUDE, REMOVAL } = require('../ids');
let passed = 0; const test = async (name, fn) => { try { await fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n' + (e && e.stack)); process.exitCode = 1; } };
const MINUTE = 60000, DAY = 86400000, T0 = Date.parse('2026-12-28T09:00:00Z'), HOME = 2738, P = { fay: 51, cal: 55, uma: 54, boss: 99 };

// what Mench holds here: links, and nothing else
function stand() {
  const w = { t: T0, links: [], n: 1000, asked: [], ended: [], said: [], may: new Set(Object.values(P)) };
  w.q = async (sql, args) => {
    const made = writes(sql, args, c => { const id = ++w.n; if (c.replaces) w.links = w.links.filter(l => l.id !== c.replaces); if (c.type !== REMOVAL) w.links.push({ ...c, id, creator: c.by, time: new Date(w.t) }); return id; }); if (made) return made;
    return w.links.filter(fits(sql, args)).map(l => ({ ...l }));
  };
  return Object.assign(w, { more: { q: w.q, write: f => f(w.q), home: () => HOME, now: () => w.t, log: l => w.said.push(l) } });
}
// fay runs Ops and cal is in it; uma runs USA; boss runs every space
const people = (inOps = { 51: 'admin', 55: 'member' }) => spaces.stub([{ id: 1, handle: 'Ops', people: inOps }, { id: 5, handle: 'USA', people: { 54: 'admin' } }, { id: 6, handle: 'Bare', people: { 55: 'admin' } }], { admins: [99] });

(async () => {
  await test('a connection is kept while whoever keeps it is in one of its spaces; once they are in none, whoever runs one is asked, and it goes on for so many days', async () => {
    const w = stand(), at = { keptbynobody: 70 }, conn = { id: 7, creator: P.cal, spaces: [1], name: 'Guesty North' };
    const k = keepsOf({ ...w.more, may: async me => w.may.has(me.id), task: async (c, to, days) => w.asked.push([c.id, to, days]), settle: async c => w.ended.push(c.id) });
    people(); assert.strictEqual(await k.look(at, [conn]), 0); assert.strictEqual(k.says(conn), undefined);
    people({ 51: 'admin' }); assert.strictEqual(await k.look(at, [conn]), 1); assert.deepStrictEqual(w.asked, [[7, [P.fay], 14]]); assert.deepStrictEqual([w.links.length, w.links[0].entity_in, w.links[0].entity_out, w.links[0].creator], [1, 70, 7, HOME]);
    assert.strictEqual(k.says(conn).left, 14); assert.strictEqual(await k.look(at, [conn]), 0, 'and asked once'); assert.strictEqual(w.asked.length, 1);
    w.t += 13.5 * DAY; w.may.delete(P.cal); assert.strictEqual(k.says(conn).left, 1); assert.strictEqual(await k.goes(conn), true, 'though they may connect nothing any more'); w.t += DAY; assert.strictEqual(await k.goes(conn), false, 'and then it stops'); assert.strictEqual(k.says(conn).left, 0);
    w.may.add(P.cal); people(); assert.strictEqual(await k.look(at, [conn]), 1, 'they are back'); assert.deepStrictEqual([w.links, w.ended, k.says(conn)], [[], [7], undefined]);
  });
  await test('somebody who took it over keeps it at once; one of a member\'s own alone has nobody beside them, and is never without a keeper', async () => {
    const w = stand(), at = { keptbynobody: 70 }, conn = { id: 7, creator: P.cal, spaces: [1] }, own = { id: 8, creator: P.cal, spaces: [P.cal] };
    const k = keepsOf({ ...w.more, may: async me => w.may.has(me.id), settle: async c => w.ended.push(c.id) }); w.may.delete(P.cal); people();
    assert.strictEqual(await k.look(at, [conn, own]), 1, 'whoever may connect nothing any more keeps nothing in a space'); assert.strictEqual(k.says(own), undefined);
    await k.taken({ id: 7 }); assert.deepStrictEqual([k.says(conn), w.ended], [undefined, [7]]);
  });
  await test('who could take it over: those made to run one of its spaces, else whoever runs every space, and never who keeps it', async () => {
    const k = keepsOf({ ...stand().more, may: async () => true }); people();
    assert.deepStrictEqual(await k.runners({ creator: P.cal, spaces: [1, 5] }), [P.fay, P.uma]); assert.deepStrictEqual(await k.runners({ creator: P.cal, spaces: [6] }), [P.boss]); assert.deepStrictEqual(await k.runners({ creator: P.cal, spaces: [6] }, true), []);
    assert.deepStrictEqual(await k.runners({ creator: P.fay, spaces: [P.fay] }), [], 'one that is theirs alone is nobody else\'s');
  });
  await test('who keeps one is read from what the site itself wrote, and from nothing else', () => {
    assert.strictEqual(keepsOf.KEEPER('c', 0, HOME), 'c.entity_creator'); assert.match(keepsOf.KEEPER('c', 60, HOME), /kp\.entity_in = 60 .* kp\.entity_creator = 2738 .* c\.entity_creator\)$/);
  });
  const app = { signin: null }, conn = (id, adapter = app) => ({ id, creator: P.cal, name: 'Guesty North', pms: { name: 'Guesty', adapter } }), no = (kind, say, more = {}) => new PmsError(say, { kind, ...more });
  const watch = w => troubleOf({ ...w.more, ask: async (c, b) => w.asked.push([c.id, b.how]), settle: async c => w.ended.push(c.id) }), at = { pmstrouble: 80 };
  await test('what is wrong is said at once; somebody is asked after the minutes, once, and told once it works', async () => {
    const w = stand(), t = watch(w), c = conn(7);
    t.wrong(c, no('pair', 'Guesty did not accept this client ID and secret')); assert.deepStrictEqual(t.says(c), { since: '2026-12-28T09:00:00.000Z', how: 'key', says: 'Guesty did not accept this client ID and secret' });
    w.t += 9 * MINUTE; assert.strictEqual(await t.look(at, [c]), 0, 'what is over by then is asked of nobody'); w.t += 2 * MINUTE; t.wrong(c, no('network', 'Guesty did not answer')); assert.strictEqual(t.says(c).how, 'key', 'a key that was refused stays the reason');
    assert.strictEqual(await t.look(at, [c]), 1); assert.strictEqual(await t.look(at, [c]), 0); assert.deepStrictEqual(w.asked, [[7, 'key']]); assert.match(w.links[0].value, /^@\d+ Guesty did not accept/); assert.strictEqual(w.links[0].num * 1000, Date.parse('2026-12-28T09:00:00Z'), 'its number is since when');
    const after = watch(w); assert.strictEqual(await after.look(at, [c]), 0, 'a server that starts knows of it'); assert.deepStrictEqual([after.says(c).how, after.says(c).since], ['key', '2026-12-28T09:00:00.000Z']);
    after.right(c); assert.strictEqual(after.says(c), undefined); assert.strictEqual(await after.look(at, [c]), 1); assert.deepStrictEqual([w.links, w.ended], [[], [7]]);
  });
  await test('an app signed in to is signed in to again; one that is away repairs itself, and nobody is asked before a day', async () => {
    const w = stand(), t = watch(w), a = conn(7, { signin: { some: false } }), b = conn(8), both = conn(9, { signin: { some: true } });
    t.wrong(a, no('pair', 'x')); t.wrong(both, no('pair', 'x')); assert.deepStrictEqual([t.says(a).how, t.says(both).how], ['signin', 'key']); t.wrong(both, no('pair', 'x', { signed: true })); assert.strictEqual(t.says(both).how, 'signin', 'where a key serves too, by what was refused');
    t.wrong(b, no('busy', 'Guesty is slow')); assert.strictEqual(t.says(b).how, 'wait'); w.t += 23 * 60 * MINUTE; assert.strictEqual(await t.look(at, [b]), 0); w.t += 2 * 60 * MINUTE; assert.strictEqual(await t.look(at, [b]), 1); assert.deepStrictEqual(w.asked, [[8, 'wait']]);
    // what its app answers as its member comes back from signing in is repaired by a sign-in, whatever kind of answer it was; an app that did not answer then repairs itself
    const c1 = conn(11), c2 = conn(12); t.wrong(c1, no('refused', 'The Gmail API has to be switched on'), true); t.wrong(c2, no('network', 'Google did not answer'), true);
    assert.deepStrictEqual([t.says(c1).how, t.says(c1).says, t.says(c2).how], ['signin', 'The Gmail API has to be switched on', 'wait']); t.right(c1); assert.strictEqual(t.says(c1), undefined);
    // and it is said on Mench at once, so that a server that starts a minute later says it too. Nobody is asked before the minutes, and then once; a finished sign-in takes it back
    const k = stand(), t1 = watch(k), c3 = conn(13); t1.wrong(c3, no('refused', 'The Gmail API has to be switched on'), true); assert.strictEqual(await t1.keep(at, c3), true); assert.strictEqual(await t1.keep(at, c3), false, 'once');
    assert.match(k.links[0].value, /^@\d+ The Gmail API has to be switched on$/); assert.deepStrictEqual(k.asked, []); const t2 = watch(k); assert.strictEqual(await t2.look(at, [c3]), 0); assert.deepStrictEqual([t2.says(c3).how, t2.says(c3).says], ['signin', 'The Gmail API has to be switched on']);
    k.t += 11 * MINUTE; assert.strictEqual(await t1.look(at, [c3]), 1); assert.strictEqual(await t1.look(at, [c3]), 0); assert.deepStrictEqual([k.asked, k.links.length], [[[13, 'signin']], 1], 'asked once, and said once');
    assert.strictEqual(await t2.mended(at, c3), true); assert.deepStrictEqual([k.links, k.ended, t2.says(c3)], [[], [13], undefined]); assert.strictEqual(await t2.mended(at, c3), false);
    t.wrong(conn(10), new Error('of our own')); assert.strictEqual(t.says(conn(10)), undefined, 'what went wrong here is no word of the app\'s');
  });
  await test('what asks is a task of the site\'s own, read by those it is given to, in which nothing an app answered is a reference; one at a time, and it is finished', async () => {
    let open = []; const made = [], done = [], q = async sql => (/FROM mench\.active_entities/.test(sql) ? [{ handle: 'PMSTrouble' }] : /FROM mench\.active_links/.test(sql) ? open : []);
    const e = troubleOf.tasks({ q, home: () => HOME, as: work => work({ id: HOME }, { id: HOME }), create: async (site, me, b) => { made.push(b); open = [{ id: 501, hashtag: 'GiveANewKey' }]; return { hashtag: 'GiveANewKey' }; }, finish: async (site, me, tag, text) => done.push([tag, text]), whom: async ids => ids.map(id => Object.keys(P).find(k => P[k] === id)).filter(Boolean), stand: async () => 'Pending' });
    const c = { id: 7, handle: 'GuestyNorth' }; assert.strictEqual(await e.ask(80, c, { title: 'Give a new key', says: ['It says: ask @admin or #help.'], to: [55, 51, 55] }), 'GiveANewKey');
    assert.ok(made[0].private); assert.match(made[0].text, /@GuestyNorth\n@PMSTrouble GuestyNorth\n\+@cal\n;@cal\n\+@fay\n;@fay$/); assert.ok(!/@admin|#help/.test(made[0].text)); assert.strictEqual(await e.ask(80, c, { title: 'Again', says: [], to: [55] }), '', 'one at a time');
    assert.strictEqual(await e.end(80, c, 'It works again.'), 'GiveANewKey'); assert.deepStrictEqual(done, [['GiveANewKey', 'It works again.']]); assert.strictEqual(await e.ask(80, c, { title: 'x', says: [], to: [77] }), '', 'nobody to ask');
  });
  if (!process.exitCode) console.log('who keeps a connection, and one that stopped: ' + passed + ' tests passed');
})();
