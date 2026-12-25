// Tests for leftmenu.js: what a left menu holds, whose somebody has, who may change it, and what is written when one does. Run: node leftmenu.test.js
// A small stand-in for the ledger answers what the module asks and takes what it appends. (What an app opens on is pins.test.js; the window that changes a menu, in a browser against a ledger, is checked apart.)
'use strict';
const assert = require('assert');
const menu = require('./leftmenu'), opens = require('./pins'), spaces = require('./spaces'), order = require('./ledgerorder');

let passed = 0;
const test = async (name, fn) => { try { await fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n  ' + e.message); process.exitCode = 1; } };
const NONE = { site: false, follow: false, nobar: false, profile: false, button: false, visitor: false, admin: false, fold: false, foot: false };
class Say extends Error {}
const INCLUDE = 4230, FOLLOW = 3453406, PIN = 34513, ENTITY = 12274, VOID = 44395, N = Number;

/* ---------- the stand-in ---------- */
const GENIE = { id: 50, handle: 'TalkToGenieAI', name: 'Talk To Genie', host: 'talktogenie.ai' }, CIRCLE = { id: 51, handle: 'Circle', name: 'Circle', host: 'circle.ca' };
const HIM = { id: 7, handle: 'Shervin', name: 'Shervin', admin: true }, OMAR = { id: 8, handle: 'Omar', name: 'Omar' }, MAYA = { id: 9, handle: 'Maya', name: 'Maya' }, PRIYA = { id: 10, handle: 'Priya', name: 'Priya' }, TOMAS = { id: 11, handle: 'Tomas', name: 'Tomas' }, LENA = { id: 12, handle: 'Lena', name: 'Lena' };
const APPS = [[1, 'Search', 1], [2, 'Tasks', 2], [3, 'Messages', 3], [4, 'Saved', 4, { members: true }], [5, 'Apps', 5], [6, 'Listings', 0], [16, 'Calendar', 0], [17, 'Credentials', 0, { gated: true }], [18, 'Loops', 0, { hidden: true, offered: false }]]
  .map(([id, h, everyone, o]) => ({ id, born: h.toLowerCase(), handle: h, name: h, cover: '', about: 'What ' + h + ' does', href: '/' + h.toLowerCase(), members: false, gated: false, hidden: false, offered: true, everyone, ...o }));
const LISTS = { leftmenu: 100, leftmenuwidgets: 101, siteleftmenus: 102, spaceleftmenus: 103, personalleftmenus: 104, requirememberapps: 105, appkinds: 106 };
const SPACES = [{ id: 60, handle: 'Crew', people: { 8: 'admin', 9: 'member', 10: 'member', 12: 'member' } }, { id: 61, handle: 'Cleaners', up: 60, people: { 8: 'admin', 9: 'member', 11: 'member' } }, { id: 62, handle: 'Night', up: 61, people: { 8: 'admin', 10: 'member' } }, { id: 63, handle: 'Desk', up: 60, people: { 12: 'admin', 11: 'member' } }];

function ledger() {
  const S = { entities: new Map(), links: [], chains: [], next: 9000 }, add = (id, handle, more = {}) => S.entities.set(id, { id, born: handle.toLowerCase(), handle, name: handle, cover: '', bio: '', creator: 2, ...more });
  for (const [h, id] of Object.entries(LISTS)) add(id, h); for (const a of APPS) add(a.id, a.handle); for (const u of [HIM, OMAR, MAYA, PRIYA, TOMAS, LENA, GENIE, CIRCLE, ...SPACES]) add(u.id, u.handle, { name: u.name || u.handle });
  for (const [id, h, on, v] of [[70, 'AIChats', 'on'], [71, 'RecentlyCreated', 'on'], [72, 'WhoToFollow', 'on', 'foot, site'], [73, 'TrendingPosts', '']]) { add(id, h); S.links.push({ id: id + 200, type: INCLUDE, entity_in: 101, entity_out: id, num: id, value: on }); if (v) S.links.push({ id: id + 300, type: INCLUDE, entity_in: 100, entity_out: id, num: 95, value: v }); }
  for (const a of APPS) S.links.push({ id: a.id + 400, type: INCLUDE, entity_in: 100, entity_out: a.id, num: a.everyone || 50 + a.id, value: a.everyone ? null : 'follow' });
  const of = f => order.under(S.links.filter(f)), U = id => S.entities.get(N(id)), plain = l => l.type === INCLUDE && l.entity_out && !l.intent_out, kept = id => of(l => l.entity_in === id && plain(l));
  const last = id => Math.max(0, ...S.links.filter(l => l.entity_in === id).map(l => l.id)), byLast = (a, b) => last(b.id) - last(a.id) || a.id - b.id;
  const has = (a, b, type = INCLUDE) => S.links.some(l => l.entity_in === N(a) && l.entity_out === N(b) && l.type === type);
  const append = c => { const id = ++S.next; S.chains.push({ id, ...c }); if (c.voids) S.links = S.links.filter(l => l.id !== N(c.voids));
    if (c.type === ENTITY) { const [h, cover, name, bio] = c.value.split('\n'); add(id, h.slice(1), { name, cover, bio, creator: c.by }); } else if (c.type !== VOID) S.links.push({ id, type: c.type, entity_in: c.entity_in, entity_out: c.entity_out, intent_out: c.intent_out, num: c.num, value: c.value }); return id; };
  const q = async (sql, p = []) => {
    if (/^(BEGIN|COMMIT|ROLLBACK)|pg_advisory/.test(sql)) return [];
    if (/AS born, c\.id, u\.id IS NOT NULL AS live/.test(sql)) return [...S.entities.values()].filter(u => p[0].includes('@' + u.born)).map(u => ({ id: String(u.id), born: u.born, live: true }));
    if (/^SELECT min\(u\.id\)/.test(sql)) return [];
    if (/AS members,/.test(sql)) return of(l => l.entity_in === p[0] && plain(l)).map(l => { const u = U(l.entity_out), a = APPS.find(x => x.id === u.id) || {}; return { id: String(u.id), handle: u.handle, name: u.name, cover: '', about: '', value: l.value, born: u.born, members: !!a.members, gated: !!a.gated }; });
    if (/AS about, l\.value\s+FROM mench\.links l JOIN mench\.entities u/.test(sql)) return kept(p[0]).map(l => ({ id: String(l.entity_out), born: U(l.entity_out).born, handle: U(l.entity_out).handle, name: U(l.entity_out).name, cover: '', about: '', value: l.value }));
    if (/SELECT l\.id, l\.type, l\.entity_in, l\.entity_out, l\.num, l\.value FROM mench\.links l WHERE l\.entity_in = ANY/.test(sql)) return of(l => p[0].includes(l.entity_in) && p[1].includes(l.type) && l.entity_out && !l.intent_out).map(l => ({ ...l, id: String(l.id) }));
    if (/SELECT l\.id, l\.type, l\.intent_out, l\.num, l\.value FROM mench\.links l/.test(sql)) return of(l => l.entity_in === p[0] && l.type === PIN && l.intent_out);
    if (/k\.entity_in AS kind, ARRAY/.test(sql)) return [...S.entities.values()].filter(u => p[1].some(k => has(k, u.id)) && has(p[0], u.id)).sort(byLast).map(u => ({ id: String(u.id), handle: u.handle, name: u.name, kind: p[1].find(k => has(k, u.id)), spaces: S.links.filter(l => l.entity_in === u.id && l.type === FOLLOW).map(l => String(l.entity_out)) }));
    if (/WHERE u\.creator = \$3/.test(sql)) return [...S.entities.values()].filter(u => u.creator === p[2] && S.links.some(l => l.entity_in === p[0] && l.entity_out === u.id && l.type === INCLUDE && l.value === p[1])).sort(byLast).slice(0, 1);
    if (/SELECT l\.entity_out AS id FROM mench\.links l WHERE l\.entity_in = ANY/.test(sql)) return S.links.filter(l => p[0].includes(l.entity_in) && plain(l)).map(l => ({ id: String(l.entity_out) }));
    if (/count\(mench\.append/.test(sql)) { for (const id of p[3]) append({ domain: p[0], by: p[1], type: p[2], voids: id }); return []; }
    if (/SELECT mench\.append/.test(sql)) { const [domain, by, type, entity_in, entity_out, intent_out, num, value, voids] = p; return [{ id: String(append({ domain, by, type, entity_in, entity_out, intent_out, num, value, voids })) }]; }
    if (/FROM mench\.entities u WHERE lower\(u\.handle\) = (\$1|lower\(\$1\))/.test(sql)) return [...S.entities.values()].filter(u => u.handle.toLowerCase() === p[0].toLowerCase());
    if (/SELECT k\.handle/.test(sql)) return [];
    throw new Error('a question this test does not expect: ' + sql.replace(/\s+/g, ' ').slice(0, 120));
  };
  return { S, q, append, pool: { connect: async () => ({ query: async (sql, args) => ({ rows: await q(sql, args) }), release() {} }) } };
}
const freeHandle = async (run, name) => name.replace(/[^A-Za-z0-9]/g, '');
// the apps that open on an intent or an entity: Documents on any intent, Tasks on a space
const OPENERS = new Map([{ id: 44, handle: 'Documents', name: 'Documents', cover: 'far fa-file', asks: true, on: { intent: '/documents/{intent}' } }, { id: 2, handle: 'Tasks', name: 'Tasks', cover: 'far fa-check', members: true, on: { entity: '/tasks?ws={entity}' } }].map(a => [a.id, a]));
const INTENTS = { 500: { hashtag: 'HouseRules', open: true }, 501: { hashtag: 'PayNote', open: false, readers: [7, 11] }, 502: { hashtag: 'about', open: true } };
// the module on a stand-in. `open`: which steps are open to whom ({ space: [ids] }); `runs`: who runs which site
function make(L, { open = {}, runs = {}, apps = APPS, intents = INTENTS } = {}) {
  spaces.stub(SPACES, { admins: [HIM.id] }); const may = (x, me) => x.open || (!!me && x.readers.includes(me.id));
  return menu({ q: L.q, pool: L.pool, pub: { Say }, freeHandle, offer: async () => apps, boss: async me => me.id === HIM.id, may: async (step, site, me) => (open[step] || []).includes(me.id), runs: async (me, site) => (runs[me.id] || []).includes(site.id), admin: id => id === HIM.id,
    intents: async (ids, me) => L.S.links.filter(l => ids.includes(l.entity_in) && l.type === PIN && l.intent_out && may(intents[l.intent_out], me)).map(l => ({ ...l, menu: l.entity_in, hashtag: intents[l.intent_out].hashtag, cover: '' })),
    intentOf: async (tag, me) => { const [id, x] = Object.entries(intents).find(([, x]) => x.hashtag.toLowerCase() === tag) || []; return x && may(x, me) ? { id: N(id), hashtag: x.hashtag, open: x.open } : null; },
    pins: opens({ opensOn: async () => OPENERS, entities: async ids => new Map(ids.map(id => L.S.entities.get(id)).filter(Boolean).map(u => [u.id, u])), fit: async (a, what, id) => what === 'intent' || SPACES.some(x => x.id === id) }) });
}
const names = l => l.map(x => x.name), put = async (m, me, site, of, items, more = {}) => m.save(site, me, { of, items, widgets: undefined, ...more });
const mine = async (m, site, me) => { const r = await m.ofMine(site, me); return r.list ? names(r.list) : r.from; };
const says = async f => { try { await f(); return ''; } catch (e) { return e instanceof Say ? e.message : 'broke: ' + e.message; } };
const wrote = async (L, f) => { const n = L.S.chains.length; await f(); return L.S.chains.slice(n); };
const SITE_MENU = ['@Search', '@Tasks', '@Messages', '@Listings'];

(async () => {
  await test('what a link says: whose menu an entry is in, and which part of the menu it is', () => {
    assert.deepStrictEqual(menu.says(''), NONE); assert.deepStrictEqual(menu.says(null), NONE);
    assert.deepStrictEqual(menu.says('follow'), { ...NONE, follow: true }); assert.deepStrictEqual(menu.says('No Bar'), { ...NONE, nobar: true });
    assert.deepStrictEqual(menu.says(' button ,  visitor '), { ...NONE, button: true, visitor: true }); assert.deepStrictEqual(menu.says('button, admin'), { ...NONE, button: true, admin: true });
    assert.deepStrictEqual(menu.says('profile'), { ...NONE, profile: true }); assert.deepStrictEqual(menu.says('fold'), { ...NONE, fold: true }); assert.deepStrictEqual(menu.says('foot\nsite'), { ...NONE, foot: true, site: true });
    // a word that is none of these is not read, and nothing a value holds is run
    for (const v of ['everyone', 'hidden', 'follow me', 'buttons', '__proto__', 'constructor', 'toString', '<b>', 'enc:1:abcdef']) assert.deepStrictEqual(menu.says(v), NONE, v);
  });

  await test('everyone\'s list as the ledger holds it: in its order, each entry once, with what its link says and who can open it', async () => {
    const L = ledger(), l = await menu.list(L.q); L.S.links.push({ id: 8000, type: INCLUDE, entity_in: 100, entity_out: 1, num: 60, value: 'follow' });
    assert.deepStrictEqual(names(l), ['Search', 'Tasks', 'Messages', 'Saved', 'Apps', 'Listings', 'Calendar', 'Credentials', 'Loops', 'WhoToFollow']); assert.strictEqual((await menu.list(L.q)).filter(e => e.name === 'Search').length, 1);
    assert.deepStrictEqual([l[3].members, l[7].gated, l[0].says, l[5].says.follow], [true, true, NONE, true]);
    const asked = []; await menu.list(async (sql, p) => { asked.push(sql); return L.q(sql, p); }); assert.ok(asked.some(s => s.includes('ORDER BY ' + order.UNDER('l'))), 'in the order of its followers on the ledger (ledgerorder.js)');
  });

  await test('one place holds a menu: what stands under it, in order, and nothing else; the closest one counts, whole', async () => {
    const L = ledger(), m = make(L);
    assert.deepStrictEqual([await mine(m, GENIE, MAYA), (await m.ofSite(GENIE)).list], ['everyone', undefined], 'with nothing said it is everyone\'s');
    await put(m, HIM, GENIE, 'site', ['@Messages', '@Listings', '@Search']); assert.deepStrictEqual(names((await m.ofSite(GENIE)).list), ['Messages', 'Listings', 'Search']); assert.strictEqual((await m.ofSite(CIRCLE)).list, undefined, 'another site has it too');
    // what a site or a member follows or blocks has no say in it
    L.S.links.push({ id: 8001, type: FOLLOW, entity_in: 16, entity_out: GENIE.id }, { id: 8002, type: 3484679, entity_in: 1, entity_out: GENIE.id }, { id: 8003, type: FOLLOW, entity_in: 16, entity_out: MAYA.id }); assert.deepStrictEqual(names((await m.ofSite(GENIE)).list), ['Messages', 'Listings', 'Search']); assert.strictEqual(await mine(m, GENIE, MAYA), 'site');
    await put(m, HIM, GENIE, 'space', ['@Tasks', '@Calendar'], { space: 'Cleaners' }); assert.deepStrictEqual(await mine(m, GENIE, MAYA), ['Tasks', 'Calendar']);
    // Reset goes back one step at a time
    await m.save(GENIE, HIM, { of: 'space', space: 'Cleaners', reset: true }); assert.strictEqual(await mine(m, GENIE, MAYA), 'site'); await m.save(GENIE, HIM, { of: 'site', reset: true }); assert.strictEqual(await mine(m, GENIE, MAYA), 'everyone');
    assert.strictEqual([...L.S.entities.values()].filter(u => /^Left Menu of /.test(u.name)).length, 2, 'an emptied menu keeps its entity for the next time');
  });

  /* ---------- what a member changes over it ---------- */
  await test('any member pins an app, an intent and an entity: they come after the menu they have, on that site alone, and it goes on as the site has it', async () => {
    const L = ledger(), m = make(L); await put(m, HIM, GENIE, 'site', SITE_MENU);
    const w = await wrote(L, () => m.pin(GENIE, MAYA, { add: '#houserules' })), id = w[0].id;
    assert.deepStrictEqual([w[0].type, w[0].by, w[0].domain, w[0].value.split('\n')[2]], [ENTITY, MAYA.id, GENIE.id, 'Left Menu of Maya on talktogenie.ai']); assert.deepStrictEqual(w.slice(1).map(c => [c.type, c.entity_in, c.entity_out || c.intent_out, c.num, c.value]), [[INCLUDE, 104, id, null, '@50'], [PIN, id, 500, null, null]], 'her own menu, made the first time, then the one pin: a copy of the site\'s was written, or the site has it among its own');
    const r = await m.pin(GENIE, MAYA, { add: '@Omar' }); assert.deepStrictEqual([r.ok, r.chains, r.name, names(r.menu.list)], [true, 1, 'Omar', ['Search', 'Tasks', 'Messages', 'Listings', '#HouseRules', 'Omar']], 'what comes back is the menu as the page draws it');
    await m.pin(GENIE, MAYA, { add: '@calendar' }); assert.ok(L.S.links.filter(l => l.entity_in === id).every(l => l.type === PIN), 'what a member pins is pinned, and placed nowhere'); const list = (await m.ofMine(GENIE, MAYA)).list;
    assert.deepStrictEqual(list.slice(3).map(x => [x.name, x.pin, x.href, !!x.own]), [['Listings', undefined, '/listings', false], ['#HouseRules', 'intent', '/HouseRules', true], ['Omar', 'entity', '/@Omar', true], ['Calendar', undefined, '/calendar', true]], 'an entity that is an app leads to the app');
    assert.deepStrictEqual([await mine(m, CIRCLE, MAYA), await mine(m, GENIE, PRIYA)], ['everyone', 'site'], 'on that site alone, and nobody else\'s');
    // the site changes its menu: hers has it too
    await put(m, HIM, GENIE, 'site', ['@Apps', '@Search', '@Messages']); assert.deepStrictEqual(await mine(m, GENIE, MAYA), ['Apps', 'Search', 'Messages', '#HouseRules', 'Omar', 'Calendar']);
  });

  await test('pinned twice is pinned once; unpinned, it is gone; and what is no intent or entity of theirs to open is refused by name', async () => {
    const L = ledger(), m = make(L); await put(m, HIM, GENIE, 'site', SITE_MENU); await m.pin(GENIE, MAYA, { add: '#about' });
    assert.strictEqual((await m.pin(GENIE, MAYA, { add: '#About' })).chains, 0); assert.strictEqual((await m.pin(GENIE, MAYA, { add: '@Tasks' })).chains, 0, 'the menu has it already'); assert.strictEqual((await m.pin(GENIE, MAYA, { remove: '@Tasks' })).chains, 0, 'a member took out what the site put in'); assert.strictEqual((await m.pin(GENIE, MAYA, { remove: '@Omar' })).chains, 0);
    assert.strictEqual((await m.pin(GENIE, MAYA, { remove: '#about' })).chains, 1); assert.strictEqual(await mine(m, GENIE, MAYA), 'site');
    for (const [what, no] of [['#NoSuch', /#NoSuch is not/], ['#PayNote', /#PayNote is not/], ['@Nobody', /@Nobody is not/], ['about', /Name/], ['', /Name/], ['#about @Tasks', /Tasks does not open #about/], ['@Maya @Tasks', /Tasks does not open Maya/]]) assert.match(await says(() => m.pin(GENIE, MAYA, { add: what })), no, what);
    assert.match(await says(() => m.pin(GENIE, null, { add: '#about' })), /Sign in/); assert.match(await says(() => m.pin(GENIE, { ...MAYA, viaKey: 1 }, { add: '#about' })), /Sign in/, 'an API key changes no menu');
    const many = Object.fromEntries(Array.from({ length: menu.PINS + 1 }, (_, i) => [600 + i, { hashtag: 'N' + i, open: true }])), m2 = make(L, { intents: { ...INTENTS, ...many } }); for (let i = 0; i < menu.PINS; i++) await m2.pin(GENIE, OMAR, { add: '#N' + i });
    assert.match(await says(() => m2.pin(GENIE, OMAR, { add: '#N' + menu.PINS })), /24 pins/); assert.strictEqual((await m2.pin(GENIE, OMAR, { add: '@Calendar' })).chains, 1, 'the apps are counted by themselves');
  });

  await test('what a member pins is on no list of what it is on, and nobody is anything by the name they gave themselves', async () => {
    const L = ledger(), m = make(L), odd = { id: 13, handle: 'Superpower', name: 'Superpower of Cleaning' }; await m.pin(GENIE, odd, { add: '@Tasks' }); await m.pin(GENIE, odd, { add: '@Calendar' }); const u = [...L.S.entities.values()].find(x => x.creator === 13);
    assert.strictEqual(u.handle, 'LeftMenuofSuperpowerofCleaningontalktogenieai', 'an entity born "superpowerof…" keeps the apps under it for administrators'); assert.ok(!L.S.links.some(l => l.entity_in === GENIE.id && l.entity_out === u.id), 'a member\'s own menu is among what the site has');
    const no = menu.unlisted(104); assert.match(no.entity('x.id'), /^ AND NOT EXISTS \(SELECT 1 FROM mench\.links mk WHERE mk\.entity_in = 104 AND mk\.entity_out = x\.id/); assert.match(no.link('l'), /^ AND NOT \(l\.type = 34513 AND EXISTS .*mk\.entity_out = l\.entity_in/); assert.deepStrictEqual([menu.unlisted(0).entity('x.id'), menu.unlisted(0).link('l')], ['', ''], 'a ledger without the list asks nothing');
    // a menu as it was kept before: its apps placed under it, and an entity with the app that opens it placed with the value `pin @…`
    const id = L.append({ type: ENTITY, by: LENA.id, value: '@LenaOwn\n\nLena Own\n' }); L.append({ type: INCLUDE, entity_in: 104, entity_out: id, value: '@50' }); for (const [of, num, value] of [[16, 1, null], [60, 2, 'pin @2'], [1, 3, null]]) L.append({ type: INCLUDE, entity_in: id, entity_out: of, num, value });
    assert.deepStrictEqual((await m.ofMine(GENIE, LENA)).list.slice(0, 3).map(x => [x.name, x.href]), [['Calendar', '/calendar'], ['Crew', '/tasks?ws=Crew'], ['Search', '/search']]); assert.strictEqual((await wrote(L, () => put(m, LENA, GENIE, 'own', ['@Calendar', '@Crew @Tasks', '@Search', '@Tasks', '@Messages', '@Saved', '@Apps']))).length, 0, 'and it is left as it is while nothing in it changes');
  });

  await test('sorted: pins go anywhere among the apps, and as long as the menu\'s own entries keep their order only the pins have a place', async () => {
    const L = ledger(), m = make(L); await put(m, HIM, GENIE, 'site', SITE_MENU); await m.pin(GENIE, MAYA, { add: '#about' }); await m.pin(GENIE, MAYA, { add: '@Omar' });
    let w = await wrote(L, () => put(m, MAYA, GENIE, 'own', ['#about', '@Search', '@Tasks', '@Omar', '@Messages', '@Listings'])); assert.deepStrictEqual(w.map(c => [c.entity_out || c.intent_out, c.num, c.value, !!c.voids]), [[502, 1, null, true], [8, 4, null, true]]);
    assert.deepStrictEqual(await mine(m, GENIE, MAYA), ['#about', 'Search', 'Tasks', 'Omar', 'Messages', 'Listings']); assert.strictEqual((await wrote(L, () => put(m, MAYA, GENIE, 'own', ['#about', '@Search', '@Tasks', '@Omar', '@Messages', '@Listings']))).length, 0, 'the same again wrote something');
    // the site puts one in, and takes one out: it is where the site has it, and her pins stand
    await put(m, HIM, GENIE, 'site', ['@Search', '@Calendar', '@Tasks', '@Listings']); assert.deepStrictEqual(await mine(m, GENIE, MAYA), ['#about', 'Search', 'Calendar', 'Omar', 'Tasks', 'Listings']);
    // her own order of the site's entries: each has a place, and says that this is all it is
    w = await wrote(L, () => put(m, MAYA, GENIE, 'own', ['@Listings', '#about', '@Search', '@Tasks', '@Calendar', '@Omar'])); assert.deepStrictEqual(w.map(c => [c.entity_out || c.intent_out, c.num, c.value]), [[6, 1, 'place'], [502, 2, null], [1, 3, 'place'], [2, 4, 'place'], [16, 5, 'place'], [8, 6, null]]);
    assert.deepStrictEqual(await mine(m, GENIE, MAYA), ['Listings', '#about', 'Search', 'Tasks', 'Calendar', 'Omar']);
    // one the site drops is gone from hers, since she only sorted it; one it adds comes after what she sorted; what she pinned stays
    await put(m, HIM, GENIE, 'site', ['@Apps', '@Search', '@Tasks', '@Listings']); assert.deepStrictEqual(await mine(m, GENIE, MAYA), ['Listings', '#about', 'Search', 'Tasks', 'Apps', 'Omar']);
    // and Reset takes all of it back
    w = await wrote(L, () => m.save(GENIE, MAYA, { of: 'own', reset: true })); assert.deepStrictEqual([w.length, w.every(c => c.type === VOID), await mine(m, GENIE, MAYA)], [6, true, 'site']);
  });

  await test('what a member is not shown moves nothing: places are counted in what they see', async () => {
    const L = ledger(), m = make(L); await put(m, HIM, GENIE, 'site', ['@Credentials', '@Search', '#PayNote', '@Tasks', '@Messages'].filter(x => x !== '#PayNote')); await m.pin(GENIE, MAYA, { add: '#about' }); await put(m, MAYA, GENIE, 'own', ['@Search', '#about', '@Tasks', '@Messages']);
    assert.deepStrictEqual(await mine(m, GENIE, MAYA), ['Search', '#about', 'Tasks', 'Messages'], 'an app only administrators open stands first in the site\'s menu');
    // an intent she can no longer open is left out, and is still hers when it opens again
    const shut = { ...INTENTS, 502: { hashtag: 'about', open: false, readers: [] } }, m2 = make(L, { intents: shut }); assert.strictEqual(await mine(m2, GENIE, MAYA), 'site');
    await put(m2, MAYA, GENIE, 'own', ['@Tasks', '@Search', '@Messages']); assert.deepStrictEqual((await mine(make(L), GENIE, MAYA)).sort(), ['#about', 'Messages', 'Search', 'Tasks']);
  });

  await test('taking out what the site put in is for who may: it is out, whatever the site does, until it is pinned again', async () => {
    const L = ledger(), m = make(L, { open: { own: [LENA.id] } }); await put(m, HIM, GENIE, 'site', SITE_MENU);
    let w = await wrote(L, () => m.pin(GENIE, LENA, { remove: '@Messages' })); assert.deepStrictEqual(w.slice(2).map(c => [c.entity_out, c.num, c.value]), [[3, null, 'out']]); assert.deepStrictEqual(await mine(m, GENIE, LENA), ['Search', 'Tasks', 'Listings']);
    w = await wrote(L, () => m.pin(GENIE, LENA, { add: '@Messages' })); assert.deepStrictEqual([w.length, w[0].type, await mine(m, GENIE, LENA)], [1, VOID, 'site'], 'it is back where the site has it');
    await put(m, LENA, GENIE, 'own', ['@Listings', '@Calendar', '@Search'], { out: ['@Tasks', '@Messages'] }); assert.deepStrictEqual(await mine(m, GENIE, LENA), ['Listings', 'Calendar', 'Search']);
    // an entry that was put in the site's menu while her window was open was never hers to take out
    await put(m, HIM, GENIE, 'site', [...SITE_MENU, '@Apps']); assert.deepStrictEqual(await mine(m, GENIE, LENA), ['Listings', 'Calendar', 'Search', 'Apps']);
    assert.match(await says(() => put(m, LENA, GENIE, 'own', [], { out: [...SITE_MENU, '@Apps'] })), /at least one/);
    // whoever may not: what they send as taken out is not
    await put(m, MAYA, GENIE, 'own', ['@Search', '@Tasks'], { out: ['@Messages', '@Listings'] }); assert.strictEqual(await mine(m, GENIE, MAYA), 'site'); assert.deepStrictEqual((await m.ofMine(GENIE, MAYA)).may, { out: undefined, any: undefined }); assert.deepStrictEqual((await m.ofMine(GENIE, LENA)).may, { out: true, any: true });
    // and where the step is closed again, what she took out is there, until it is open to her once more; an order she gives it all meanwhile counts
    const shut = make(L); assert.deepStrictEqual(await mine(shut, GENIE, LENA), ['Listings', 'Calendar', 'Search', 'Tasks', 'Messages', 'Apps']); await shut.pin(GENIE, LENA, { add: '#about' }); assert.deepStrictEqual(await mine(m, GENIE, LENA), ['Listings', 'Calendar', 'Search', 'Apps', '#about']); await put(shut, LENA, GENIE, 'own', ['#about', '@Listings', '@Calendar', '@Search', '@Tasks', '@Messages', '@Apps']); assert.deepStrictEqual(await mine(m, GENIE, LENA), ['#about', 'Listings', 'Calendar', 'Search', 'Tasks', 'Messages', 'Apps']);
  });

  await test('an app that opens an intent or an entity: chosen in the window, and an entity stands by itself and with an app as two', async () => {
    const L = ledger(), m = make(L); await put(m, HIM, GENIE, 'site', ['@Search', '#about @Documents', '@Tasks']);
    assert.deepStrictEqual((await m.ofSite(GENIE)).list.map(x => [x.name, x.href, x.app, x.by]), [['Search', '/search', undefined, undefined], ['#about', '/documents/about', 'Documents', 'Documents'], ['Tasks', '/tasks', undefined, undefined]]); assert.deepStrictEqual(L.S.links.filter(l => l.type === PIN).map(l => [l.intent_out, l.num, l.value]), [[502, 2, '@44']], 'the app is kept by its number');
    assert.strictEqual((await m.pin(GENIE, MAYA, { add: '#about' })).chains, 0, 'the menu has that intent, whichever app opens it');
    await m.pin(GENIE, MAYA, { add: '@Crew' }); await m.pin(GENIE, MAYA, { add: '@Crew @Tasks' }); assert.deepStrictEqual((await m.ofMine(GENIE, MAYA)).list.slice(3).map(x => [x.name, x.href, x.by]), [['Crew', '/@Crew', undefined], ['Crew', '/tasks?ws=Crew', 'Tasks']]);
    // she opens the site's About by itself: that is hers, and stands where the site's stood
    const w = await wrote(L, () => put(m, MAYA, GENIE, 'own', ['@Search', '#about', '@Tasks', '@Crew @Tasks', '@Crew'])); assert.deepStrictEqual(w.map(c => [c.entity_out || c.intent_out, c.num, c.value]), [[502, null, null], [60, 4, '@2'], [60, 5, null]]); assert.deepStrictEqual((await m.ofMine(GENIE, MAYA)).list.map(x => x.href), ['/search', '/about', '/tasks', '/tasks?ws=Crew', '/@Crew']);
    assert.match(await says(() => put(m, MAYA, GENIE, 'own', ['@Search', '#about @Tasks', '@Tasks'])), /Tasks does not open #about/); assert.match(await says(() => put(m, MAYA, GENIE, 'own', ['#about', '#about @Documents'])), /twice/);
  });

  await test('a space\'s menu: whoever is in it has it, those in the spaces under it too, of several all, and who runs one keeps theirs with its entries after', async () => {
    const L = ledger(), m = make(L); await put(m, HIM, GENIE, 'site', ['@Messages', '@Tasks', '@Listings', '@Search']); await put(m, HIM, GENIE, 'space', ['@Tasks', '@Calendar'], { space: 'Cleaners' });
    assert.deepStrictEqual([await mine(m, GENIE, MAYA), await mine(m, GENIE, PRIYA), await mine(m, GENIE, LENA)], [['Tasks', 'Calendar'], ['Tasks', 'Calendar'], 'site'], 'Maya cleans, Priya is in a space under the cleaners, Lena in neither');
    assert.deepStrictEqual(await mine(m, GENIE, OMAR), ['Messages', 'Tasks', 'Listings', 'Search', 'Calendar'], 'who runs the cleaners keeps the site\'s menu, and what theirs adds comes after');
    await put(m, HIM, GENIE, 'space', ['@Messages', '@Tasks'], { space: 'Desk' }); assert.deepStrictEqual(await mine(m, GENIE, TOMAS), ['Tasks', 'Calendar', 'Messages'], 'in two spaces: both, joined, the first space\'s on top, nothing twice');
    await put(m, HIM, GENIE, 'space', ['@Search'], { space: 'Crew' }); assert.deepStrictEqual([await mine(m, GENIE, MAYA), await mine(m, GENIE, LENA)], [['Tasks', 'Calendar'], ['Search', 'Messages', 'Tasks']], 'of a space and the one above it, the one under counts; and Lena, who runs the desk, has the crew\'s and the desk\'s after it');
    await put(m, HIM, GENIE, 'space', ['@Calendar'], { space: 'Night' }); assert.deepStrictEqual(await mine(m, GENIE, PRIYA), ['Calendar']);
    // the space follows its menu, and does not hold it: a menu is nobody in the space
    const [t] = [...L.S.entities.values()].filter(u => u.name === 'Left Menu of Cleaners on talktogenie.ai'); assert.ok(L.S.links.some(l => l.type === FOLLOW && l.entity_in === t.id && l.entity_out === 61) && !L.S.links.some(l => l.entity_in === 61 && l.entity_out === t.id));
  });

  await test('widgets: each is as the closest menu that names it has it, and one no menu names as everyone has it', async () => {
    const L = ledger(), m = make(L, { open: { own: [MAYA.id] } }), on = async (me, site = GENIE) => (await m.widgetsOf(site, me)).filter(w => w.on).map(w => w.handle);
    assert.deepStrictEqual(await on(MAYA), ['AIChats', 'RecentlyCreated'], 'Who to Follow is off until a site turns it on'); assert.strictEqual((await m.ofSite(GENIE)).foot, undefined);
    const all = (...l) => ['AIChats', 'RecentlyCreated', 'WhoToFollow', 'TrendingPosts'].sort((a, b) => (l.includes(b) ? 1 : 0) - (l.includes(a) ? 1 : 0) || l.indexOf(a) - l.indexOf(b)).map(h => [h, l.includes(h)]);
    await m.save(GENIE, HIM, { of: 'site', items: ['@Search', '@Tasks', '@Messages', '@Saved', '@Apps'], widgets: all('WhoToFollow', 'AIChats') }); assert.deepStrictEqual([await on(MAYA), (await m.ofSite(GENIE)).foot], [['WhoToFollow', 'AIChats'], true]);
    assert.deepStrictEqual([(await m.ofSite(GENIE)).list, L.S.chains.filter(c => c.type === INCLUDE && c.num && c.num < 1000).length], [undefined, 0], 'the entries were as everyone\'s, so none is written, and the site goes on having what is added to everyone\'s');
    await m.save(GENIE, MAYA, { of: 'own', items: ['@Search', '@Tasks', '@Messages', '@Saved', '@Apps'], widgets: all('TrendingPosts', 'WhoToFollow') }); assert.deepStrictEqual([await on(MAYA), await on(PRIYA), (await m.ofMine(GENIE, MAYA)).from], [['TrendingPosts', 'WhoToFollow'], ['WhoToFollow', 'AIChats'], 'everyone']);
  });

  await test('saving writes only what differs: an entity of its own the first time, then what moved, what is new and what is gone', async () => {
    const L = ledger(), m = make(L), C = L.S.chains, wrote = async f => { const n = C.length; await f(); return C.slice(n); };
    let w = await wrote(() => put(m, HIM, GENIE, 'site', ['@Listings', '@Search', '@Tasks'])); const id = w[0].id;
    assert.deepStrictEqual([w[0].type, w[0].by, w[0].domain, w[0].value.split('\n').slice(0, 3)], [ENTITY, HIM.id, GENIE.id, ['@LeftMenuofTalkToGenie', 'far fa-bars', 'Left Menu of Talk To Genie']]);
    assert.deepStrictEqual(w.slice(1).map(c => [c.entity_in, c.entity_out, c.num]), [[102, id, null], [GENIE.id, id, null], [id, 6, 1], [id, 1, 2], [id, 2, 3]]);
    assert.strictEqual((await wrote(() => put(m, HIM, GENIE, 'site', ['@Listings', '@Search', '@Tasks']))).length, 0, 'the same again wrote something');
    w = await wrote(() => put(m, HIM, GENIE, 'site', ['@Listings', '@Tasks', '@Calendar'])); assert.deepStrictEqual(w.map(c => [c.type, c.entity_out, c.num, !!c.voids]), [[INCLUDE, 2, 2, true], [INCLUDE, 16, 3, false], [VOID, null, null, true]]);
    // a person, a space or an intent among the apps
    const m2 = make(L, { notes: { 500: { tag: 'HouseRules', open: true }, 501: { tag: 'PayNote', open: false } } }); w = await wrote(() => put(m2, HIM, GENIE, 'site', ['@Listings', '#HouseRules', '@Tasks', '@Maya'])); assert.deepStrictEqual(w.map(c => [c.type, c.entity_out || c.intent_out, c.num, c.value]).slice(0, 3), [[PIN, 500, 2, null], [INCLUDE, 2, 3, null], [PIN, 9, 4, null]]);
    assert.deepStrictEqual((await m2.ofSite(GENIE)).list.map(x => [x.name, x.href, x.pin]), [['Listings', '/listings', undefined], ['#HouseRules', '/HouseRules', 'intent'], ['Tasks', '/tasks', undefined], ['Maya', '/@Maya', 'entity']]);
    assert.match(await says(() => put(m2, HIM, GENIE, 'site', ['@Listings', '#PayNote'])), /not open to everyone/); await put(m2, HIM, GENIE, 'space', ['@Listings', '#PayNote'], { space: 'Desk' }); assert.deepStrictEqual((await m2.ofMine(GENIE, TOMAS)).list.map(x => x.name), ['Listings', '#PayNote'], 'a space\'s may hold it: whoever may not open it is not shown it');
  });

  await test('who is shown an entry: a visitor none kept for members, and only an administrator one that sits under a superpower', async () => {
    const L = ledger(), m = make(L); await put(m, HIM, GENIE, 'site', ['@Search', '@Saved', '@Credentials', '@Tasks']);
    const as = async who => names((await m.seen(GENIE, HIM, { of: 'site', as: who, items: ['@Search', '@Saved', '@Credentials', '@Tasks'] })).list);
    assert.deepStrictEqual([await as('visitor'), await as('member'), await as('@Shervin')], [['Search', 'Tasks'], ['Search', 'Saved', 'Tasks'], ['Search', 'Saved', 'Credentials', 'Tasks']]);
    assert.deepStrictEqual((await m.ofSite(GENIE)).list.map(x => [x.name, !!x.members, !!x.gated]), [['Search', false, false], ['Saved', true, false], ['Credentials', false, true], ['Tasks', false, false]], 'the site\'s own list says which, and the page leaves them out');
  });

  await test('"See it as" says the menu before it is saved, and why; and writes nothing', async () => {
    const L = ledger(), m = make(L, { open: { space: [OMAR.id] } }), n = () => L.S.chains.length; await put(m, HIM, GENIE, 'space', ['@Tasks'], { space: 'Desk' }); const before = n();
    const see = async (me, as, body = { of: 'space', space: 'Cleaners', items: ['@Calendar', '@Tasks'] }) => { const r = await m.seen(GENIE, me, { ...body, as }); return [r.from, names(r.list), r.given, r.added]; };
    assert.deepStrictEqual(await see(HIM, 'space:Night'), ['space', ['Calendar', 'Tasks'], ['Cleaners'], []]); assert.deepStrictEqual(await see(HIM, '@Tomas'), ['space', ['Calendar', 'Tasks'], ['Cleaners', 'Desk'], []]);
    assert.deepStrictEqual((await see(HIM, '@Omar')).slice(1), [['Search', 'Tasks', 'Messages', 'Saved', 'Apps', 'Calendar'], [], ['Cleaners']]); assert.strictEqual((await see(HIM, 'visitor'))[0], 'everyone');
    assert.strictEqual((await see(OMAR, '@Maya'))[0], 'space'); assert.match(await says(() => see(OMAR, '@Shervin')), /not yours to look at/); assert.strictEqual(n(), before);
  });

  await test('who may change a menu: a member their own pins and order; Ideation any; anyone else by an open step, and only what is theirs', async () => {
    const L = ledger(), shut = make(L), no = /not yours to change/;
    for (const of of ['site', 'space']) assert.match(await says(() => put(shut, OMAR, GENIE, of, ['@Tasks'], { space: 'Cleaners' })), no, of); assert.match(await says(() => shut.open(GENIE, null, {})), /Sign in/); assert.match(await says(() => shut.open(GENIE, { ...HIM, viaKey: 1 }, {})), /Sign in/, 'an API key changes no menu');
    await shut.save(GENIE, OMAR, { of: 'own', items: ['@Search', '@Messages', '@Tasks', '@Saved', '@Apps'], widgets: [['TrendingPosts', true], ['AIChats', false]] }); assert.deepStrictEqual([await mine(shut, GENIE, OMAR), (await shut.widgetsOf(GENIE, OMAR)).filter(w => w.on).map(w => w.handle)], [['Search', 'Messages', 'Tasks', 'Saved', 'Apps'], ['AIChats', 'RecentlyCreated']], 'he sorts, and chooses no widgets');
    const m = make(L, { open: { space: [OMAR.id], site: [OMAR.id, LENA.id], own: [MAYA.id] }, runs: { [OMAR.id]: [GENIE.id] } });
    await put(m, OMAR, GENIE, 'space', ['@Tasks'], { space: 'Night' }); assert.match(await says(() => put(m, OMAR, GENIE, 'space', ['@Tasks'], { space: 'Desk' })), /^$/, 'he runs the crew, so the desk under it'); assert.match(await says(() => put(m, LENA, GENIE, 'space', ['@Tasks'], { space: 'Desk' })), no, 'the space step is not open to her');
    await put(m, OMAR, GENIE, 'site', ['@Tasks', '@Search']); assert.match(await says(() => put(m, OMAR, CIRCLE, 'site', ['@Tasks'])), no, 'a site he does not run'); assert.match(await says(() => put(m, LENA, GENIE, 'site', ['@Tasks'])), no, 'the step is open to her, and she does not run it');
  });

  await test('an app only administrators open: nobody else puts one in, and one that is there stays where it is', async () => {
    const L = ledger(), m = make(L, { open: { space: [OMAR.id] } }); assert.match(await says(() => put(m, OMAR, GENIE, 'space', ['@Tasks', '@Credentials'], { space: 'Cleaners' })), /not an app you can put/); await put(m, HIM, GENIE, 'space', ['@Tasks', '@Credentials', '@Search'], { space: 'Cleaners' });
    const w = await m.open(GENIE, OMAR, { of: 'space', space: 'Cleaners' }); assert.deepStrictEqual([w.list.map(x => [x.name, !!x.held]), w.apps.filter(a => a.gated).map(a => [a.name, a.held])], [[['Tasks', false], ['Credentials', true], ['Search', false]], [['Credentials', true]]]);
    await put(m, OMAR, GENIE, 'space', ['@Search', '@Calendar'], { space: 'Cleaners' }); assert.deepStrictEqual(names((await m.open(GENIE, HIM, { of: 'space', space: 'Cleaners' })).list), ['Search', 'Credentials', 'Calendar']); assert.deepStrictEqual(await mine(m, GENIE, MAYA), ['Search', 'Calendar']);
  });

  await test('what the window is told: every app once, one hidden from Apps only where a menu has it, and where Reset goes', async () => {
    const L = ledger(), m = make(L); let w = await m.open(GENIE, HIM, { of: 'site' }); assert.deepStrictEqual([w.back.from, w.saved, names(w.list), names(w.apps).includes('Loops')], ['everyone', undefined, ['Search', 'Tasks', 'Messages', 'Saved', 'Apps'], false]);
    L.append({ type: ENTITY, by: 7, value: '@XDefault\n\nX Default Left Menu\n' }); const id = L.S.next; for (const [a, b, num] of [[102, id], [GENIE.id, id], [id, 18, 1], [id, 1, 2]]) L.append({ type: INCLUDE, entity_in: a, entity_out: b, num }); w = await m.open(GENIE, HIM, { of: 'site' }); assert.deepStrictEqual([names(w.list), w.apps.find(a => a.name === 'Loops').hidden, w.saved], [['Loops', 'Search'], true, true]);
    await put(m, HIM, GENIE, 'space', ['@Tasks'], { space: 'Cleaners' }); assert.deepStrictEqual([(await m.open(GENIE, HIM, { of: 'space', space: 'Night' })).back.space, (await m.open(GENIE, HIM, { of: 'space', space: 'Desk' })).back.from], ['Cleaners', 'site']);
    assert.deepStrictEqual((await m.open(GENIE, HIM, { of: 'site' })).may.spaces.map(t => [t.name, t.deep, !!t.has]), [['Crew', 0, false], ['Cleaners', 1, true], ['Night', 2, false], ['Desk', 1, false]]);
    // a member's own: what they pinned can go, what the site put in stays, and there are no widgets to choose; whoever may takes anything out
    await put(m, HIM, GENIE, 'site', ['@Search', '@Tasks']); await m.pin(GENIE, LENA, { add: '#about' }); await put(m, LENA, GENIE, 'own', ['#about @Documents', '@Search', '@Tasks']); w = await m.open(GENIE, LENA);
    assert.deepStrictEqual([w.of, w.saved, w.list.map(x => [x.key, x.pin, x.app, !!x.own, !!x.stays]), w.widgets, names(w.back.list), w.may], ['own', true, [['#about @Documents', 'intent', 'Documents', true, false], ['@Search', undefined, undefined, false, true], ['@Tasks', undefined, undefined, false, true]], [], ['Search', 'Tasks'], { out: false, site: false, spaces: [] }]);
    assert.deepStrictEqual([(await m.open(GENIE, LENA)).apps.some(a => a.gated), w.openers.map(a => [a.name, !!a.intent, !!a.entity, !!a.asks])], [false, [['Documents', true, false, true], ['Tasks', false, true, false]]]); const h = await m.open(GENIE, HIM); assert.deepStrictEqual([h.of, h.list.some(x => x.stays), h.widgets.length, h.may.out], ['own', false, 4, true]);
    assert.match(await says(() => put(m, HIM, GENIE, 'site', [])), /at least one/); assert.match(await says(() => put(m, HIM, GENIE, 'site', ['@Tasks', '@tasks'])), /twice/); assert.match(await says(() => put(m, HIM, GENIE, 'site', ['@Nobody'])), /not an entity/);
  });

  await test('a site\'s first menu is what its preview shows, and a copy of a site has a menu of its own that says the same', async () => {
    const L = ledger(), m = make(L); assert.deepStrictEqual(names(await m.first([6, 16])), ['Search', 'Tasks', 'Messages', 'Saved', 'Listings', 'Calendar', 'Apps'], 'what its kind adds stands before Apps');
    await m.begin(L.q, { domain: 1, by: 7, site: GENIE, add: [6, 16] }); assert.deepStrictEqual(names((await m.ofSite(GENIE)).list), ['Search', 'Tasks', 'Messages', 'Saved', 'Listings', 'Calendar', 'Apps']); assert.strictEqual(await m.begin(L.q, { domain: 1, by: 7, site: CIRCLE, add: [] }), 0, 'with nothing added it has everyone\'s');
    const n = L.S.chains.length; await menu.copy(L.q, { domain: 1, by: 7, from: GENIE.id, to: CIRCLE, freeHandle }); assert.deepStrictEqual([names((await m.ofSite(CIRCLE)).list), L.S.chains.length - n], [['Search', 'Tasks', 'Messages', 'Saved', 'Listings', 'Calendar', 'Apps'], 10]); await put(m, HIM, CIRCLE, 'site', ['@Tasks']); assert.strictEqual((await m.ofSite(GENIE)).list.length, 7, 'changing the copy\'s changed the original\'s');
    assert.strictEqual((await menu.entities(L.q)).size, 2);
  });

  await test('the steps: each is closed until someone is placed under it, and a block under it leaves out', async () => {
    const ID = { sitemenuaccess: 800, ownmenuaccess: 801, spacemenuaccess: 803 }, SITE = 500, OFF = 31, HUMANS = 900, OM = 7, MA = 8, SPACE = 60, stand = { [OM]: [SPACE, SITE], [MA]: [SITE] }; let rows = [], asked = 0;
    const q = async (sql, p) => { asked++; if (/AS born, c\.id/.test(sql)) return p[0].map(h => h.slice(1)).filter(h => ID[h]).map(h => ({ id: ID[h], born: h, live: true })); if (/l\.entity_in = ANY/.test(sql)) return rows; throw new Error('a question this test does not expect: ' + sql.slice(0, 80)); };
    const at = list => { rows = list.map(([step, who, off]) => ({ entity_in: ID[step], entity_out: who, type: off ? OFF : INCLUDE })); return menu.access({ q, block: OFF, everyone: HUMANS, stands: async id => stand[id] || [], human: async id => id === MA }); };
    const every = async a => Promise.all(['site', 'own', 'space'].map(s => a.open(s, SITE, { id: OM })));
    assert.deepStrictEqual(await every(at([])), [false, false, false], 'a step with nobody under it is open'); assert.deepStrictEqual(await every(at([['ownmenuaccess', OM]])), [false, true, false], 'one step opened another, or did not open'); assert.deepStrictEqual(await every(at([['spacemenuaccess', SPACE]])), [false, false, true]);
    assert.strictEqual(await at([['ownmenuaccess', SPACE]]).open('own', SITE, { id: MA }), false, 'a space under a step opened it to somebody who is not in it');
    assert.deepStrictEqual([await at([['sitemenuaccess', SITE]]).open('site', SITE, { id: OM }), await at([['sitemenuaccess', SITE]]).open('site', 999, { id: 4 })], [true, false], 'a site under a step opens it there, and nowhere else');
    assert.deepStrictEqual([await at([['ownmenuaccess', HUMANS]]).open('own', SITE, { id: MA }), await at([['ownmenuaccess', HUMANS]]).open('own', SITE, { id: OM })], [true, false], 'Active Humans is every active human, and nobody else');
    assert.strictEqual(await at([['ownmenuaccess', SPACE], ['ownmenuaccess', OM, true]]).open('own', SITE, { id: OM }), false, 'somebody blocked under a step still has it'); assert.strictEqual(await at([['ownmenuaccess', OM]]).open('own', SITE, { id: OM, viaKey: 1 }), false, 'an API key changed a menu');
    // read once and kept, whoever asks: while every step is closed, a member costs no question
    const memory = require('./memory'), tray = require('./tray'); memory.use(memory({ q })); asked = 0; rows = [];
    try { const one = menu.access({ q, block: OFF, everyone: HUMANS, stands: async () => { throw new Error('asked of a member while the step is closed'); } }); for (let i = 0; i < 9; i++) await one.open('own', SITE, { id: i + 1 }); assert.ok(asked <= 2, asked + ' questions for nine members of a closed step'); } finally { memory.use(null); }
    // and the code opens none by itself
    for (const h of Object.values(menu.ACCESS)) assert.ok(!tray.links.some(l => l[0] === h) && !tray.entities.some(u => (u.under || []).some(x => x[0] === h)), 'the tray places somebody under ' + h);
  });

  console.log(process.exitCode ? 'leftmenu: some tests FAILED' : 'leftmenu: all ' + passed + ' tests passed');
})();
