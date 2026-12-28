// Tests for mymenu.js: a member's own left menu on a site. Run: node mymenu.test.js
// A stand-in for the ledger answers the questions the module asks, and keeps what it is told to append.
'use strict';
const assert = require('assert');
const mymenu = require('./mymenu');

let passed = 0;
const test = async (name, fn) => { try { await fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n  ' + e.message); process.exitCode = 1; } };
class Say extends Error {}
const KIND = 900, SITE = { id: 50, host: 'talktogenie.ai', name: 'Talk To Genie' }, ME = { id: 7, handle: 'Shervin', name: 'Shervin Enayati' };
const APPS = [{ id: 1, born: 'search', handle: 'Search', name: 'Search', cover: 'far fa-search', href: '/search' }, { id: 2, born: 'tasks', handle: 'tasks', name: 'Tasks', cover: '', href: '/tasks' },
  { id: 3, born: 'listings', handle: 'Listings', name: 'Listings', cover: '🏠', href: '/listings' }];

// the stand-in: entities and links as the module reads them, and every chain it appends
function ledger() {
  const state = { entities: [], links: [], chains: [], next: 1000 };
  const run = async (sql, args) => {
    if (/born|lower\(handle\) = ANY|handle = ANY/i.test(sql) && !/mench\.append/.test(sql) && !/JOIN mench\.links k/.test(sql) && !/FROM mench\.links l/.test(sql)) return [{ id: KIND, handle: mymenu.KIND, born: mymenu.KIND.toLowerCase(), h: mymenu.KIND.toLowerCase() }];
    if (/JOIN mench\.links k/.test(sql)) { const [kind, site, me] = args; return state.entities.filter(u => u.creator === me && state.links.some(l => l.entity_in === kind && l.entity_out === u.id) && state.links.some(l => l.entity_in === site && l.entity_out === u.id)); }
    if (/FROM mench\.links l/.test(sql)) return state.links.filter(l => l.entity_in === args[0]).sort((a, b) => (a.num ?? 1e9) - (b.num ?? 1e9) || a.id - b.id);
    if (/mench\.append/.test(sql)) { const [domain, creator, type, entity_in, entity_out, num, value, voids] = args, id = state.next++;
      state.chains.push({ id, domain, creator, type, entity_in, entity_out, num, value, voids });
      if (voids) state.links = state.links.filter(l => l.id !== voids);
      if (type === 12274) state.entities.push({ id, creator, handle: /^@(\S+)/.exec(value)[1], name: value.split('\n')[2] });
      else if (type === 4230) state.links.push({ id, entity_in, entity_out, num, value });
      return [{ id }]; }
    return [];
  };
  const pool = { connect: async () => ({ query: async (sql, args) => ({ rows: /^(BEGIN|COMMIT|ROLLBACK|SELECT pg_advisory)/.test(sql) ? [] : await run(sql, args) }), release() {} }) };
  return { state, run, pool };
}
const WIDGETS = [{ id: 71, handle: 'AIChats', name: 'AI Chats', cover: '', about: '', on: true }, { id: 72, handle: 'WhoToFollow', name: 'Who to Follow', cover: '', about: '', on: true },
  { id: 73, handle: 'TrendingPosts', name: 'Trending Intents', cover: '', about: '', on: false }, { id: 74, handle: 'saved', name: 'Saved', cover: '', about: '', on: false }];
const make = L => mymenu({ pool: L.pool, q: L.run, pub: { Say }, freeHandle: async (run, name) => name.replace(/[^A-Za-z0-9]/g, ''), offer: async () => APPS, pulse: async () => String(L.state.chains.length), widgets: async () => WIDGETS });

(async () => {
  await test('a menu is named after its member and its site', () => {
    assert.strictEqual(mymenu.titleOf(SITE, ME), 'Shervin Enayati talktogenie.ai Left Menu');
    assert.strictEqual(mymenu.titleOf({ name: 'Mench' }, { handle: 'ada' }), 'ada Mench Left Menu');
  });
  await test('until one is saved a member has the site\'s menu, and the window says what theirs would be named', async () => {
    const L = ledger(), m = make(L);
    assert.strictEqual(await m.own(SITE, ME), null);
    const r = await m.read(SITE, ME);
    assert.strictEqual(r.own, null); assert.strictEqual(r.entity, null); assert.strictEqual(r.title, 'Shervin Enayati talktogenie.ai Left Menu'); assert.strictEqual(r.apps.length, 3);
  });
  await test('the first save writes the menu\'s entity as the member, under the kind and the site, and its apps in order', async () => {
    const L = ledger(), m = make(L), r = await m.save(SITE, ME, { apps: ['Listings', '@search'] });
    assert.strictEqual(r.made, true); assert.strictEqual(r.chains, 5);
    const [u, k, s, a, b] = L.state.chains;
    assert.deepStrictEqual([u.type, u.creator, u.domain], [12274, 7, 50]); assert(u.value.startsWith('@ShervinEnayatitalktogenieaiLeftMenu\nfar fa-bars\nShervin Enayati talktogenie.ai Left Menu\n'));
    assert.deepStrictEqual([k.entity_in, k.entity_out, s.entity_in, s.entity_out], [KIND, u.id, 50, u.id]);
    assert.deepStrictEqual([[a.entity_in, a.entity_out, a.num], [b.entity_in, b.entity_out, b.num]], [[u.id, 3, 1], [u.id, 1, 2]]);
    assert.deepStrictEqual((await m.own(SITE, ME)).map(x => x.handle), ['Listings', 'Search']);
  });
  await test('saving the same menu writes nothing; a move is written over the old link, and what is gone is voided', async () => {
    const L = ledger(), m = make(L); await m.save(SITE, ME, { apps: ['Listings', 'Search', 'tasks'] });
    assert.strictEqual((await m.save(SITE, ME, { apps: ['Listings', 'Search', 'tasks'] })).chains, 0);
    const before = L.state.chains.length, r = await m.save(SITE, ME, { apps: ['Search', 'Listings'] }), wrote = L.state.chains.slice(before);
    assert.strictEqual(r.chains, 3); assert.strictEqual(r.made, undefined);
    assert.deepStrictEqual(wrote.map(c => [c.type, c.entity_out, c.num, !!c.voids]), [[4230, 1, 1, true], [4230, 3, 2, true], [44395, null, null, true]]);
    assert.deepStrictEqual((await m.own(SITE, ME)).map(x => x.handle), ['Search', 'Listings']);
    assert.strictEqual(L.state.entities.length, 1, 'the same entity holds the menu');
  });
  await test('using the site\'s menu again empties it and keeps its entity for the next one', async () => {
    const L = ledger(), m = make(L); await m.save(SITE, ME, { apps: ['Search', 'tasks'] });
    const r = await m.save(SITE, ME, { reset: true });
    assert.strictEqual(r.chains, 2); assert.strictEqual(r.own, null); assert.strictEqual(await m.own(SITE, ME), null);
    const again = await m.save(SITE, ME, { apps: ['tasks'] });
    assert.strictEqual(again.made, undefined); assert.strictEqual(L.state.entities.length, 1);
  });
  await test('widgets stand as the ledger lists them until a member sorts them; a saved order and what is on are read back', async () => {
    const L = ledger(), m = make(L); await m.save(SITE, ME, { apps: ['Search'] });
    assert.deepStrictEqual((await m.read(SITE, ME)).widgets.map(w => w.handle + (w.on ? '+' : '-')), ['AIChats+', 'WhoToFollow+', 'TrendingPosts-', 'saved-']);
    const before = L.state.chains.length, r = await m.save(SITE, ME, { items: ['@Search'], widgets: { TrendingPosts: true }, widgetOrder: ['TrendingPosts', 'AIChats', 'WhoToFollow', 'saved'] }), wrote = L.state.chains.slice(before);
    // Trending Intents is first and on; AI Chats and Who to Follow each moved one place down; Saved stands where it stood and is not written
    assert.deepStrictEqual(wrote.map(c => [c.entity_out, c.num, c.value]), [[73, 1000, 'on'], [71, 1001, 'on'], [72, 1002, 'on']]); assert.strictEqual(r.chains, 3);
    assert.deepStrictEqual((await m.read(SITE, ME)).widgets.map(w => w.handle + (w.on ? '+' : '-')), ['TrendingPosts+', 'AIChats+', 'WhoToFollow+', 'saved-']);
    assert.deepStrictEqual(m.inOrder(WIDGETS, await m.placed(SITE, ME)).map(w => w.handle), ['TrendingPosts', 'AIChats', 'WhoToFollow', 'saved']);
    assert.strictEqual((await m.save(SITE, ME, { items: ['@Search'], widgets: {}, widgetOrder: ['TrendingPosts', 'AIChats', 'WhoToFollow', 'saved'] })).chains, 0, 'the same again writes nothing');
    // turned off without a new order: it keeps its place
    const mid = L.state.chains.length; await m.save(SITE, ME, { items: ['@Search'], widgets: { AIChats: false } });
    assert.deepStrictEqual(L.state.chains.slice(mid).map(c => [c.entity_out, c.num, c.value, !!c.voids]), [[71, 1001, 'off', true]]);
    assert.deepStrictEqual((await m.own(SITE, ME)).map(x => x.handle), ['Search'], 'a widget is never an entry of the menu');
  });
  await test('an app stands among the others with what it opens on (pins.js): read by its two names, written under the member\'s menu, and drawn from there', async () => {
    const L = ledger(), said = [], opened = { read: async (text, me) => { said.push([text, me.id]); return { kind: 'intent', of: 900, app: 44 }; }, place: async (run, o) => { said.push(o); return o.wanted.length; }, under: async (run, menu) => [menu], drawn: async (rows, me) => [{ pin: 'intent', app: 'Documents', num: 2, menu: rows[0], for: me.id }] };
    const m = mymenu({ pool: L.pool, q: L.run, pub: { Say }, freeHandle: async (run, name) => name.replace(/[^A-Za-z0-9]/g, ''), offer: async () => APPS, widgets: async () => WIDGETS, pins: async (run, site, me, wanted) => { said.push(wanted.map(w => w.name)); return 0; }, opened });
    assert.deepStrictEqual(await m.apart(SITE, ME), [], 'none until they have a menu here');
    const r = await m.save(SITE, ME, { items: ['@Search', '#about @Documents', '@tasks', '#other'] }), id = L.state.entities[0].id;
    assert.deepStrictEqual(said, [['#about @Documents', 7], { domain: 50, by: 7, menu: id, wanted: [{ kind: 'intent', of: 900, app: 44, num: 2 }], me: ME }, ['other']]);
    assert.deepStrictEqual((await m.own(SITE, ME)).map(x => [x.handle, x.num]), [['Search', 1], ['tasks', 3]]); assert.strictEqual(r.chains, 6);
    assert.deepStrictEqual(await m.apart(SITE, ME), [{ pin: 'intent', app: 'Documents', num: 2, menu: id, for: 7 }]); assert.deepStrictEqual(await m.apart(SITE, { ...ME, viaKey: true }), []);
  });
  await test('an app that has no view any more is out of the menu that holds it, and in it again where it stood once it has one', async () => {
    let offer = APPS; const L = ledger(), said = [], m = mymenu({ pool: L.pool, q: L.run, pub: { Say }, freeHandle: async (run, name) => name.replace(/[^A-Za-z0-9]/g, ''), offer: async () => offer, widgets: async () => WIDGETS, pins: async (run, site, me, wanted) => { said.push(...wanted.map(w => w.kind + ' ' + w.name)); return 0; } });
    await m.save(SITE, ME, { items: ['@Listings', '@tasks', '@Search'] }); const has = async () => (await m.own(SITE, ME)).map(x => x.handle);
    offer = APPS.filter(a => a.born !== 'tasks'); assert.deepStrictEqual(await has(), ['Listings', 'Search']); assert.ok(!(await m.read(SITE, ME)).apps.some(a => a.handle === 'tasks'), 'and it is not among the apps to add');
    offer = APPS; assert.deepStrictEqual(await has(), ['Listings', 'tasks', 'Search']);
    offer = APPS.filter(a => a.born !== 'tasks'); await m.save(SITE, ME, { items: ['@Listings', '@tasks'] }); assert.deepStrictEqual(said, ['entity tasks'], 'asked for all the same, it is asked for as an entity, which an app with no view is refused as (server.js pinNamed)');
  });
  await test('the default menu restored takes back the member\'s apps and their widgets', async () => {
    const L = ledger(), m = make(L); await m.save(SITE, ME, { items: ['@Search', '@tasks'], widgets: { saved: true }, widgetOrder: ['saved', 'AIChats', 'WhoToFollow', 'TrendingPosts'] });
    assert.deepStrictEqual((await m.read(SITE, ME)).widgets.map(w => w.handle + (w.on ? '+' : '-'))[0], 'saved+');
    await m.save(SITE, ME, { reset: true });
    const r = await m.read(SITE, ME);
    assert.strictEqual(r.own, null); assert.deepStrictEqual(r.widgets.map(w => w.handle + (w.on ? '+' : '-')), ['AIChats+', 'WhoToFollow+', 'TrendingPosts-', 'saved-']);
    assert.deepStrictEqual(r.std, [{ handle: 'AIChats', on: true }, { handle: 'WhoToFollow', on: true }, { handle: 'TrendingPosts', on: false }, { handle: 'saved', on: false }], 'the site\'s own widgets, whatever the member has');
    assert.ok(r.entity, 'its entity stays for the next one'); assert.strictEqual(L.state.links.filter(l => l.value === 'on' || l.value === 'off').length, 0, 'no widget of theirs is left under it');
  });
  await test('whoever resets a menu they never made keeps that they chose the default', async () => {
    const L = ledger(), m = make(L); assert.strictEqual(await m.chose(SITE, ME), false, 'nothing of theirs here: what they follow counts');
    const r = await m.save(SITE, ME, { reset: true }); assert.strictEqual(r.chains, 3); assert.strictEqual(r.own, null); assert.strictEqual(L.state.entities.length, 1);
    assert.strictEqual(await m.chose(SITE, ME), true); assert.strictEqual(await m.chose({ id: 51, host: 'mench.com' }, ME), false, 'on this site alone'); assert.strictEqual(await m.chose(SITE, { ...ME, viaKey: true }), false);
    assert.strictEqual((await m.save(SITE, ME, { reset: true })).chains, 0, 'the same again writes nothing');
    await m.save(SITE, ME, { apps: ['tasks'] }); assert.strictEqual(await m.chose(SITE, ME), false, 'a menu of their own is no default');
  });
  await test('a reset takes back what they pinned and what their apps open as well', async () => {
    const L = ledger(), said = [], opened = { read: async () => ({ kind: 'intent', of: 900, app: 44 }), place: async (run, o) => { said.push(['opened', o.wanted.length]); return 1; }, under: async (run, menu) => [menu], drawn: async rows => rows };
    const m = mymenu({ pool: L.pool, q: L.run, pub: { Say }, freeHandle: async (run, name) => name.replace(/[^A-Za-z0-9]/g, ''), offer: async () => APPS, widgets: async () => WIDGETS, pins: async (run, site, me, wanted) => { said.push(['pinned', wanted.length]); return 1; }, opened });
    await m.save(SITE, ME, { items: ['@Search', '#about @Documents', '#other'] }); said.length = 0;
    const r = await m.save(SITE, ME, { reset: true }); assert.deepStrictEqual(said, [['opened', 0], ['pinned', 0]]); assert.strictEqual(r.chains, 3); assert.strictEqual(r.own, null);
    said.length = 0; await m.save(SITE, ME, { apps: ['tasks'] }); assert.deepStrictEqual(said, [], 'a list of apps alone leaves both as they are');
  });
  await test('each site and each member has their own', async () => {
    const L = ledger(), m = make(L); await m.save(SITE, ME, { apps: ['Search'] });
    assert.strictEqual(await m.own({ id: 51, host: 'mench.com' }, ME), null);
    assert.strictEqual(await m.own(SITE, { id: 8, handle: 'ada' }), null);
    assert.strictEqual(await m.own(SITE, { ...ME, viaKey: true }), null, 'a key is not shown a menu');
  });
  await test('what is refused: nothing, an app twice, an app that cannot be opened, too many', async () => {
    const L = ledger(), m = make(L);
    for (const apps of [[], ['Search', 'search'], ['Nope'], Array.from({ length: mymenu.MOST + 1 }, (_, i) => 'a' + i)]) await assert.rejects(() => m.save(SITE, ME, { apps }), Say);
    assert.strictEqual(L.state.chains.length, 0);
  });
  console.log('mymenu: ' + passed + ' tests passed');
})();
