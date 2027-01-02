// Tests for apps/3904759.js: what a left menu holds, whose somebody has, who may change it, and what is written when one does. Run: node apps/3904759.test.js
// A small stand-in for Mench answers what the module asks and takes what it appends. (What an app opens on is apps/3904759.pins.test.js; the window that changes a menu, in a browser against a Mench, is checked apart.)
'use strict';
const assert = require('assert');
const menu = require('./3904759'), opens = require('./3904759.pins'), spaces = require('../spaces'), order = require('../listorder'), { fits, writes } = require('../tools/standin');

let passed = 0;
const test = async (name, fn) => { try { await fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n  ' + e.message); process.exitCode = 1; } };
class Say extends Error {} class Refuse extends Say {}
const { INCLUDE, FOLLOW, BLOCK, PIN, PIN_ENTITY, LISTED_INTENT: LISTED, ENTITY, REMOVAL } = require('../ids'), N = Number, HOLDS = require('../numbers')({ pins: 'PinsOfAMember' }), OUT = 'blocked', SORTED = '@111', WIDGET = '@101';

/* ---------- the stand-in ---------- */
const GENIE = { id: 50, handle: 'TalkToGenieAI', name: 'Talk To Genie', host: 'talktogenie.ai' }, CIRCLE = { id: 51, handle: 'Circle', name: 'Circle', host: 'circle.ca' };
const HIM = { id: 7, handle: 'Shervin', name: 'Shervin', admin: true }, OMAR = { id: 8, handle: 'Omar', name: 'Omar' }, MAYA = { id: 9, handle: 'Maya', name: 'Maya' }, PRIYA = { id: 10, handle: 'Priya', name: 'Priya' }, TOMAS = { id: 11, handle: 'Tomas', name: 'Tomas' }, LENA = { id: 12, handle: 'Lena', name: 'Lena' };
const APPS = [[1, 'Search', 1], [2, 'Tasks', 2], [3, 'Messages', 3], [4, 'Saved', 4, { members: true }], [5, 'Apps', 5], [6, 'Listings', 0], [16, 'Calendar', 0], [17, 'Credentials', 0, { gated: 'credentials' }], [18, 'Loops', 0, { hidden: true, offered: false }]]
  .map(([id, h, everyone, o]) => ({ id, born: h.toLowerCase(), handle: h, name: h, cover: '', about: 'What ' + h + ' does', href: '/' + h.toLowerCase(), members: false, gated: '', hidden: false, offered: true, everyone, ...o }));
const LISTS = { leftmenu: 100, leftmenuwidgets: 101, siteleftmenus: 102, spaceleftmenus: 103, personalleftmenus: 104, requirememberapps: 105, appkinds: 106, leftmenusorted: 111, leftmenuframeprofile: 121, leftmenuframebutton: 122, leftmenuframevisitorsbutton: 123, leftmenuframesecondbutton: 124, leftmenuframefold: 125 };
const SPACES = [{ id: 60, handle: 'Crew', people: { 8: 'admin', 9: 'member', 10: 'member', 12: 'member' } }, { id: 61, handle: 'Cleaners', up: 60, people: { 8: 'admin', 9: 'member', 11: 'member' } }, { id: 62, handle: 'Night', up: 61, people: { 8: 'admin', 10: 'member' } }, { id: 63, handle: 'Desk', up: 60, people: { 12: 'admin', 11: 'member' } }];
const FRAME = [[80, 'MyProfile', 121], [81, 'New', 122], [82, 'Login', 123], [83, 'NewEntity', 124], [84, 'MinimizeMenu', 125]], WIDGETS = [[70, 'AIChats', [2, '@101']], [71, 'RecentlyCreated', [1071, '@101']], [72, 'WhoToFollow'], [73, 'TrendingPosts']];      // (which everyone's menu has on, wherever each stands: its link says that it is a widget)

function world() {
  const S = { entities: new Map(), links: [], interactions: [], next: 9000 }, add = (id, handle, more = {}) => S.entities.set(id, { id, born: handle.toLowerCase(), handle, name: handle, cover: '', bio: '', creator: 2, ...more }), link = (id, type, a, b, num, value = null) => S.links.push({ id, type, entity_in: a, entity_out: b, num, value });
  for (const [h, id] of Object.entries(LISTS)) add(id, h); for (const a of APPS) add(a.id, a.handle); for (const u of [HIM, OMAR, MAYA, PRIYA, TOMAS, LENA, GENIE, CIRCLE, ...SPACES]) add(u.id, u.handle, { name: u.name || u.handle });
  for (const [id, h, on] of WIDGETS) { add(id, h); link(id + 200, INCLUDE, 101, id, id); if (on) link(id + 300, INCLUDE, 100, id, ...on); } for (const [id, h, at] of FRAME) { add(id, h); link(id + 200, INCLUDE, at, id, 1); }
  for (const a of APPS.filter(x => x.everyone)) link(a.id + 400, INCLUDE, 100, a.id, a.everyone); link(490, INCLUDE, 105, 4, 1); add(130, 'SuperpowerOfIdeation'); link(491, INCLUDE, 130, 17, 1);
  const U = id => S.entities.get(N(id)), has = (a, b, type = INCLUDE) => S.links.some(l => l.entity_in === N(a) && l.entity_out === N(b) && l.type === type), last = id => Math.max(0, ...S.links.filter(l => l.entity_in === N(id)).map(l => l.id)), byLast = (a, b) => last(b) - last(a) || a - b;
  const append = c => { const id = ++S.next, by = c.by, interaction = { id, ...c, domain: c.site }; S.interactions.push(interaction); if (c.replaces) S.links = S.links.filter(l => l.id !== N(c.replaces));
    if (c.type === ENTITY) { const [h, cover, name, bio] = c.value.split('\n'); add(id, h.slice(1), { name, cover, bio, creator: by }); } else if (c.type !== REMOVAL) S.links.push({ num: null, value: null, ...c, id }); return id; };
  // the columns a question asks for, of a link and of the entity read beside it
  const row = (l, u) => ({ ...(l || {}), ...(u ? { id: u.id, born: u.born, handle: u.handle, name: u.name || u.handle, cover: u.cover, about: u.bio } : {}), ...(l && u ? { at: l.entity_in, value: l.value, entity_in: l.entity_in, entity_out: l.entity_out } : {}) });
  const q = async (sql, p = []) => {
    if (/^(BEGIN|COMMIT|ROLLBACK)|pg_advisory/.test(sql)) return [];
    const made = writes(sql, p, append); if (made) return made.map(r => ({ ...r, id: String(r.id) }));
    if (/AS born, c\.id, u\.id IS NOT NULL AS live/.test(sql)) return [...S.entities.values()].filter(u => p[0].includes('@' + u.born)).map(u => ({ id: String(u.id), born: u.born, live: true })); if (/^SELECT min\(u\.id\)/.test(sql)) return [];
    if (/l\.entity_in AS kind, ARRAY/.test(sql)) return [...S.entities.values()].filter(u => p[1].some(k => has(k, u.id)) && has(p[0], u.id)).sort((a, b) => byLast(a.id, b.id)).map(u => ({ id: String(u.id), handle: u.handle, name: u.name, kind: p[1].find(k => has(k, u.id)), spaces: S.links.filter(l => l.entity_in === u.id && l.type === FOLLOW).map(l => String(l.entity_out)) }));
    if (/\) AS apps FROM/.test(sql)) return S.links.filter(l => l.entity_in === 106).map(l => ({ handle: U(l.entity_out).handle, name: U(l.entity_out).name, apps: S.links.filter(x => x.entity_in === l.entity_out).map(x => String(x.entity_out)) }));      // the kinds of apps, with those of each
    const t = sql.replace(/\s+/g, ' '), of = /^SELECT (DISTINCT )?.*? FROM mench\.active_(links|entities) (\w)(?: JOIN mench\.active_entities (\w) ON \4\.id = \3\.(\w+))? WHERE /.exec(t); if (!of) throw new Error('a question this test does not expect: ' + t.slice(0, 120));
    if (of[2] === 'entities') return [...S.entities.values()].filter(fits(sql, p, of[3])).filter(u => !/lower\(u\.handle\) = /.test(t) || p.map(String).some(x => x === u.handle.toLowerCase())).map(u => row(null, u));
    const rule = /LIKE 'superpowerof%'/.test(t) ? l => l.entity_in === 105 || U(l.entity_in).born.startsWith('superpowerof') : () => true, found = order.under(S.links.filter(l => fits(sql, p, of[3])(l) && !(/intent_in IS NULL AND l\.intent_out IS NULL/.test(t) && l.intent_out) && rule(l) && (!of[5] || fits(sql, p, 'u')(U(l[of[5]])))));
    if (/ORDER BY \(SELECT max/.test(t)) found.sort((a, b) => byLast(a.entity_out, b.entity_out)); const n = (/ LIMIT (\d+)$/.exec(t) || [])[1];
    return found.slice(0, n ? N(n) : undefined).map(l => (/l\.entity_out AS id/.test(t) ? { id: String(l.entity_out) } : of[5] === 'entity_out' ? row(l, U(l.entity_out)) : { ...l, id: String(l.id) }));
  };
  return { S, q, append, pool: { connect: async () => ({ query: async (sql, args) => ({ rows: await q(sql, args) }), release() {} }) } };
}
const freeHandle = async (run, name) => name.replace(/[^A-Za-z0-9]/g, '');
// the apps that open on an intent or an entity: Documents on any intent, Tasks on a space
const OPENERS = new Map([{ id: 44, handle: 'Documents', name: 'Documents', cover: 'far fa-file', asks: true, on: { intent: '/documents/{intent}' } }, { id: 2, handle: 'Tasks', name: 'Tasks', cover: 'far fa-check', members: true, on: { entity: '/tasks/@{entity}' } }].map(a => [a.id, a]));
const INTENTS = { 500: { hashtag: 'HouseRules', open: true }, 501: { hashtag: 'PayNote', open: false, readers: [7, 11] }, 502: { hashtag: 'about', open: true }, 503: { hashtag: 'AnswerAGuest', open: true }, 504: { hashtag: 'S0123456789abcd', title: 'What I earn', open: false, readers: [9] } };      // (504: one with a limit, which has no hashtag of its own)
// the module on a stand-in. `open`: which steps were given to whom ({ space: [ids] }), and `own`, their own menu, to everybody where a test does not say to whom; `runs`: who runs which site; `tabs`: the apps that are tabs of another
function make(L, { open = {}, runs = {}, apps = APPS, intents = INTENTS, tabs = [], bare = [17, 503], keptTo = [], placed = [], nothing = [], views = [] } = {}) {
  spaces.stub(SPACES, { admins: [HIM.id] }); const may = (x, me) => x.open || (!!me && x.readers.includes(me.id)), none = async (what, ids) => new Set(ids.filter(id => bare.includes(id)));
  return menu({ q: L.q, pool: L.pool, pub: { Say, Refuse }, freeHandle, views: async me => views.filter(v => v.of === me.id), offer: async () => apps, openTo: async (a, me) => keptTo.includes(me.id), stands: async () => new Map(tabs), boss: async me => me.id === HIM.id, may: (step, me) => (step === 'own' && !open.own) || (open[step] || []).includes(me.id), runs: async (me, site) => (runs[me.id] || []).includes(site.id), as: async id => [HIM, OMAR, MAYA, PRIYA, TOMAS].find(x => x.id === id) || { id }, bare: none,
    intents: async (ids, me, eyes) => L.S.links.filter(l => ids.includes(l.entity_in) && (l.type === PIN ? !l.entity_out : l.type === LISTED && l.entity_out === BLOCK) && l.intent_out && may(intents[l.intent_out], me)).map(l => ({ ...l, menu: l.entity_in, hashtag: intents[l.intent_out].hashtag, title: may(intents[l.intent_out], eyes) ? intents[l.intent_out].title : null, cover: '' })),
    placed: async (me, eyes) => placed.map(id => ({ id, value: null, cover: '', title: '', ...intents[id] })).filter(x => may(x, me) && may(x, eyes)), able: async w => !nothing.includes(w.handle),
    intentOf: async (tag, me) => { const [id, x] = Object.entries(intents).find(([, x]) => x.hashtag.toLowerCase() === tag) || []; return x && may(x, me) ? { id: N(id), hashtag: x.hashtag, open: x.open } : null; },
    pins: opens({ opensOn: async () => OPENERS, entities: async ids => new Map(ids.map(id => L.S.entities.get(id)).filter(Boolean).map(u => [u.id, u])), fit: async (a, what, id) => what === 'intent' || SPACES.some(x => x.id === id), bare: none }) });
}
const names = l => l.map(x => x.name), put = async (m, me, site, of, items, more = {}) => m.save(site, me, { of, items, widgets: undefined, ...more });
const mine = async (m, site, me) => { const r = await m.ofMine(site, me); return r.list ? names(r.list) : r.from; };
const says = async f => { try { await f(); return ''; } catch (e) { return e instanceof Say ? e.message : 'broke: ' + e.message; } };
const wrote = async (L, f) => { const n = L.S.interactions.length; await f(); return L.S.interactions.slice(n); }, said = c => [c.intent_out || c.entity_out, c.num ?? null, c.type === BLOCK || c.type === LISTED ? [c.value, OUT].filter(Boolean).join(' ') : c.value ?? null];      // (what is out is blocked, and says so by its type: an intent, by the list it stands on)
const SITE_MENU = ['@Search', '@Tasks', '@Messages', '@Listings'], EVERYONE = ['Search', 'Tasks', 'Messages', 'Saved', 'Apps'];

(async () => {
  await test('everyone\'s menu as Mench holds it: its entries in order, the parts that stand around it, then the widgets', async () => {
    const L = world(), l = await menu.list(L.q); L.S.links.push({ id: 8000, type: INCLUDE, entity_in: 100, entity_out: 1, num: 60, value: null });
    assert.deepStrictEqual(l.map(e => [e.name, e.says]), [...EVERYONE.map(n => [n, {}]), ['MyProfile', { profile: true }], ['New', { button: true }], ['Login', { button: true, visitor: true }], ['NewEntity', { button: true, admin: true }], ['MinimizeMenu', { fold: true }], ...WIDGETS.map(([, h]) => [h, { foot: true }])]);
    assert.strictEqual((await menu.list(L.q)).filter(e => e.name === 'Search').length, 1, 'each entry once'); assert.deepStrictEqual([l[3].members, l[0].members, l[0].gated], [true, false, '']);
    L.append({ type: INCLUDE, entity_in: 100, entity_out: 17, num: 6 }); assert.strictEqual((await menu.list(L.q)).find(e => e.name === 'Credentials').gated, 'credentials', 'by the handle it was born with');
    const asked = []; await menu.list(async (sql, p) => { asked.push(sql); return L.q(sql, p); }); assert.ok(asked.some(s => s.includes('ORDER BY ' + order.UNDER('l'))), 'in the order of its followers on Mench (listorder.js)');
    assert.deepStrictEqual(await menu.list(async () => []), [], 'a Mench without the list has no menu of its own');
  });

  await test('one place holds a menu: what stands under it, in order, and nothing else; the closest one counts, whole', async () => {
    const L = world(), m = make(L);
    assert.deepStrictEqual([await mine(m, GENIE, MAYA), (await m.ofSite(GENIE)).list], ['everyone', undefined], 'with nothing said it is everyone\'s');
    await put(m, HIM, GENIE, 'site', ['@Messages', '@Listings', '@Search']); assert.deepStrictEqual(names((await m.ofSite(GENIE)).list), ['Messages', 'Listings', 'Search']); assert.strictEqual((await m.ofSite(CIRCLE)).list, undefined, 'another site has it too');
    // what a site or a member follows or blocks has no say in it
    L.S.links.push({ id: 8001, type: FOLLOW, entity_in: 16, entity_out: GENIE.id }, { id: 8002, type: BLOCK, entity_in: 1, entity_out: GENIE.id }, { id: 8003, type: FOLLOW, entity_in: 16, entity_out: MAYA.id }); assert.deepStrictEqual(names((await m.ofSite(GENIE)).list), ['Messages', 'Listings', 'Search']); assert.strictEqual(await mine(m, GENIE, MAYA), 'site');
    await put(m, HIM, GENIE, 'space', ['@Tasks', '@Calendar'], { space: 'Cleaners' }); assert.deepStrictEqual(await mine(m, GENIE, MAYA), ['Tasks', 'Calendar']);
    // Reset goes back one step at a time
    await m.save(GENIE, HIM, { of: 'space', space: 'Cleaners', reset: true }); assert.strictEqual(await mine(m, GENIE, MAYA), 'site'); await m.save(GENIE, HIM, { of: 'site', reset: true }); assert.strictEqual(await mine(m, GENIE, MAYA), 'everyone');
    assert.strictEqual([...L.S.entities.values()].filter(u => /^Left Menu of /.test(u.name)).length, 2, 'an emptied menu keeps its entity for the next time');
  });

  /* ---------- what a member changes over it ---------- */
  await test('whoever may change their own menu pins an app, an intent and an entity: they come after the menu they have, on that site alone, and it goes on as the site has it', async () => {
    const L = world(), m = make(L); await put(m, HIM, GENIE, 'site', SITE_MENU);
    const w = await wrote(L, () => m.pin(GENIE, MAYA, { add: '#houserules' })), id = w[0].id;
    assert.deepStrictEqual([w[0].type, w[0].by, w[0].domain, w[0].value.split('\n')[2]], [ENTITY, MAYA.id, GENIE.id, 'Left Menu of Maya on talktogenie.ai']); assert.deepStrictEqual(w.slice(1).map(c => [c.type, c.entity_in, ...said(c)]), [[INCLUDE, 104, id, null, '@50'], [PIN, id, 500, null, null]], 'her own menu, made the first time, then the one pin: a copy of the site\'s was written, or the site has it among its own');
    const r = await m.pin(GENIE, MAYA, { add: '@Omar' }); assert.deepStrictEqual([r.ok, r.interactions, r.name, names(r.menu.list)], [true, 1, 'Omar', ['Search', 'Tasks', 'Messages', 'Listings', '#HouseRules', 'Omar']], 'what comes back is the menu as the page draws it');
    await m.pin(GENIE, MAYA, { add: '@calendar' }); assert.ok(L.S.links.filter(l => l.entity_in === id).every(l => l.type === (l.intent_out ? PIN : PIN_ENTITY)), 'what a member pins is pinned, and placed nowhere'); const list = (await m.ofMine(GENIE, MAYA)).list;
    assert.deepStrictEqual(list.slice(3).map(x => [x.name, x.pin, x.href, !!x.own]), [['Listings', undefined, '/listings', false], ['#HouseRules', 'intent', '/HouseRules', true], ['Omar', 'entity', '/@Omar', true], ['Calendar', undefined, '/calendar', true]], 'an entity that is an app leads to the app');
    assert.deepStrictEqual([await mine(m, CIRCLE, MAYA), await mine(m, GENIE, PRIYA)], ['everyone', 'site'], 'on that site alone, and nobody else\'s');
    // the site changes its menu: hers has it too
    await put(m, HIM, GENIE, 'site', ['@Apps', '@Search', '@Messages']); assert.deepStrictEqual(await mine(m, GENIE, MAYA), ['Apps', 'Search', 'Messages', '#HouseRules', 'Omar', 'Calendar']);
  });

  await test('a pinned intent that is a view of its reader is that view: its name, the picture of its app, and what its page is narrowed to; for anybody else it is the intent', async () => {
    const view = { of: MAYA.id, id: 500, name: 'Late soap', app: 'tasks', cover: 'far fa-square-check', on: [], more: { show: 'late' }, typed: { q: 'soap' } }, L = world(), m = make(L, { views: [view] }); await put(m, HIM, GENIE, 'site', SITE_MENU);
    const of = async who => (await m.pin(GENIE, who, { add: '#houserules' })).menu.list.find(x => x.pin === 'intent'), hers = await of(MAYA), his = await of(PRIYA);
    assert.deepStrictEqual([hers.name, hers.cover, hers.view, hers.hashtag], ['Late soap', 'far fa-square-check', { app: 'tasks', on: [], more: { show: 'late' }, typed: { q: 'soap' } }, 'HouseRules']); assert.deepStrictEqual([his.name, his.view, his.href], ['#HouseRules', undefined, '/HouseRules'], 'whose view it is not reads the intent, where they may');
  });
  await test('pinned twice is pinned once; unpinned, it is gone; and what is no intent or entity of theirs to open is refused by name', async () => {
    const L = world(), m = make(L); await put(m, HIM, GENIE, 'site', SITE_MENU); await m.pin(GENIE, MAYA, { add: '#about' });
    assert.strictEqual((await m.pin(GENIE, MAYA, { add: '#About' })).interactions, 0); assert.strictEqual((await m.pin(GENIE, MAYA, { add: '@Tasks' })).interactions, 0, 'the menu has it already'); assert.strictEqual((await m.pin(GENIE, MAYA, { remove: '@Omar' })).interactions, 0, 'what is not in it was taken out');
    assert.strictEqual((await m.pin(GENIE, MAYA, { remove: '#about' })).interactions, 1); assert.strictEqual(await mine(m, GENIE, MAYA), 'site');
    for (const [what, no] of [['#NoSuch', /#NoSuch is not/], ['#PayNote', /#PayNote is not/], ['@Nobody', /@Nobody is not/], ['about', /Name/], ['', /Name/], ['#about @Tasks', /Tasks does not open #about/], ['@Maya @Tasks', /Tasks does not open Maya/]]) assert.match(await says(() => m.pin(GENIE, MAYA, { add: what })), no, what);
    assert.match(await says(() => m.pin(GENIE, null, { add: '#about' })), /Sign in/); assert.match(await says(() => m.pin(GENIE, { ...MAYA, viaKey: 1 }, { add: '#about' })), /Sign in/, 'an API key changes no menu');
    const many = Object.fromEntries(Array.from({ length: HOLDS.pins + 1 }, (_, i) => [600 + i, { hashtag: 'N' + i, open: true }])), m2 = make(L, { intents: { ...INTENTS, ...many } }); for (let i = 0; i < HOLDS.pins; i++) await m2.pin(GENIE, OMAR, { add: '#N' + i });
    assert.match(await says(() => m2.pin(GENIE, OMAR, { add: '#N' + HOLDS.pins })), /24 pins/); assert.strictEqual((await m2.pin(GENIE, OMAR, { add: '@Calendar' })).interactions, 1, 'the apps are counted by themselves');
    // sorted in the window, a full menu is no fuller for what the site pinned in its own
    await put(m2, HIM, GENIE, 'site', [...SITE_MENU, '#about']); const all = ['#about', ...SITE_MENU, ...Object.values(many).slice(0, HOLDS.pins).map(x => '#' + x.hashtag), '@Calendar'], sorted = [...all.slice(1), all[0]];
    assert.strictEqual((await put(m2, OMAR, GENIE, 'own', all)).ok, true); assert.strictEqual((await mine(m2, GENIE, OMAR))[0], '#about'); assert.strictEqual((await put(m2, OMAR, GENIE, 'own', sorted)).ok, true); assert.match(await says(() => put(m2, OMAR, GENIE, 'own', [...all, '#N' + HOLDS.pins])), /24 pins/);
  });

  await test('an app with nothing to open is in no menu: not as an app, not as the entity or the intent it is, and not where a menu held it before', async () => {
    const L = world(), m = make(L); L.S.entities.set(90, { id: 90, born: 'guesty', handle: 'Guesty', name: 'Guesty', creator: 2 }); const none = make(L, { bare: [90, 503] });
    assert.match(await says(() => none.pin(GENIE, MAYA, { add: '@Guesty' })), /@Guesty has no page of its own/); assert.match(await says(() => none.pin(GENIE, MAYA, { add: '#AnswerAGuest' })), /#AnswerAGuest has no page/); assert.match(await says(() => put(none, HIM, GENIE, 'site', ['@Search', '@Guesty'])), /no page/);
    await none.pin(GENIE, MAYA, { add: '#AnswerAGuest @Documents' }); assert.deepStrictEqual((await none.ofMine(GENIE, MAYA)).list.slice(-1)[0].href, '/documents/AnswerAGuest', 'with an app that opens it, it has one');
    // it lost its view: out of every menu that holds it, and where it stood once it has one again
    await m.pin(GENIE, OMAR, { add: '@Guesty' }); assert.deepStrictEqual(await mine(m, GENIE, OMAR), [...EVERYONE, 'Guesty']); assert.deepStrictEqual(await mine(none, GENIE, OMAR), EVERYONE); assert.deepStrictEqual(await mine(m, GENIE, OMAR), [...EVERYONE, 'Guesty']);
    // one that became a tab of another is that other, once
    await put(m, HIM, GENIE, 'site', ['@Search', '@Listings', '@Tasks']); const tabbed = make(L, { tabs: [[6, 16]], apps: APPS.filter(a => a.id !== 6) }); assert.deepStrictEqual(names((await tabbed.ofSite(GENIE)).list), ['Search', 'Calendar', 'Tasks']);
  });

  await test('what a member pins is on no list of what it is on, and nobody is anything by the name they gave themselves', async () => {
    const L = world(), m = make(L), odd = { id: 13, handle: 'Superpower', name: 'Superpower of Cleaning' }; await m.pin(GENIE, odd, { add: '@Listings' }); await m.pin(GENIE, odd, { add: '@Calendar' }); const u = [...L.S.entities.values()].find(x => x.creator === 13);
    assert.strictEqual(u.handle, 'LeftMenuofSuperpowerofCleaningontalktogenieai', 'an entity born "superpowerof…" keeps the apps under it for administrators'); assert.ok(!L.S.links.some(l => l.entity_in === GENIE.id && l.entity_out === u.id), 'a member\'s own menu is among what the site has');
    const no = menu.unlisted(104); assert.match(no.entity('x.id'), /^ AND NOT EXISTS \(SELECT 1 FROM mench\.active_links mk WHERE mk\.entity_in = 104 AND mk\.entity_out = x\.id/); assert.match(no.link('l'), /^ AND NOT \(\(l\.entity_type IN \(\d+, \d+, \d+\) OR \(l\.entity_type = \d+ AND l\.entity_out = \d+\)\) AND EXISTS .*mk\.entity_out = l\.entity_in/); assert.deepStrictEqual([menu.unlisted(0).entity('x.id'), menu.unlisted(0).link('l')], ['', ''], 'a Mench without the list asks nothing');
  });

  await test('sorted: pins go anywhere among the apps, and as long as the menu\'s own entries keep their order only the pins have a place', async () => {
    const L = world(), m = make(L); await put(m, HIM, GENIE, 'site', SITE_MENU); await m.pin(GENIE, MAYA, { add: '#about' }); await m.pin(GENIE, MAYA, { add: '@Omar' });
    let w = await wrote(L, () => put(m, MAYA, GENIE, 'own', ['#about', '@Search', '@Tasks', '@Omar', '@Messages', '@Listings'])); assert.deepStrictEqual(w.map(c => [...said(c), !!c.replaces]), [[502, 1, null, true], [8, 4, null, true]]);
    assert.deepStrictEqual(await mine(m, GENIE, MAYA), ['#about', 'Search', 'Tasks', 'Omar', 'Messages', 'Listings']); assert.strictEqual((await wrote(L, () => put(m, MAYA, GENIE, 'own', ['#about', '@Search', '@Tasks', '@Omar', '@Messages', '@Listings']))).length, 0, 'the same again wrote something');
    // the site puts one in, and takes one out: it is where the site has it, and her pins stand
    await put(m, HIM, GENIE, 'site', ['@Search', '@Calendar', '@Tasks', '@Listings']); assert.deepStrictEqual(await mine(m, GENIE, MAYA), ['#about', 'Search', 'Calendar', 'Omar', 'Tasks', 'Listings']);
    // her own order of the site's entries: each has a place, and names the entity that says this is all it is
    w = await wrote(L, () => put(m, MAYA, GENIE, 'own', ['@Listings', '#about', '@Search', '@Tasks', '@Calendar', '@Omar'])); assert.deepStrictEqual(w.map(said), [[6, 1, SORTED], [502, 2, null], [1, 3, SORTED], [2, 4, SORTED], [16, 5, SORTED], [8, 6, null]]);
    assert.deepStrictEqual(await mine(m, GENIE, MAYA), ['Listings', '#about', 'Search', 'Tasks', 'Calendar', 'Omar']);
    // one the site drops is gone from hers, since she only sorted it; one it adds comes after what she sorted; what she pinned stays
    await put(m, HIM, GENIE, 'site', ['@Apps', '@Search', '@Tasks', '@Listings']); assert.deepStrictEqual(await mine(m, GENIE, MAYA), ['Listings', '#about', 'Search', 'Tasks', 'Apps', 'Omar']);
    // and Reset takes all of it back
    w = await wrote(L, () => m.save(GENIE, MAYA, { of: 'own', reset: true })); assert.deepStrictEqual([w.length, w.every(c => c.type === REMOVAL), await mine(m, GENIE, MAYA)], [6, true, 'site']);
  });

  await test('what a member is not shown moves nothing: places are counted in what they see', async () => {
    const L = world(), m = make(L); await put(m, HIM, GENIE, 'site', ['@Credentials', '@Search', '@Tasks', '@Messages']); await m.pin(GENIE, MAYA, { add: '#about' }); await put(m, MAYA, GENIE, 'own', ['@Search', '#about', '@Tasks', '@Messages']);
    assert.deepStrictEqual(await mine(m, GENIE, MAYA), ['Search', '#about', 'Tasks', 'Messages'], 'an app only administrators open stands first in the site\'s menu');
    // an intent she can no longer open is left out, and is still hers when it opens again
    const shut = { ...INTENTS, 502: { hashtag: 'about', open: false, readers: [] } }, m2 = make(L, { intents: shut }); assert.strictEqual(await mine(m2, GENIE, MAYA), 'site');
    await put(m2, MAYA, GENIE, 'own', ['@Tasks', '@Search', '@Messages']); assert.deepStrictEqual((await mine(make(L), GENIE, MAYA)).sort(), ['#about', 'Messages', 'Search', 'Tasks']);
  });

  await test('what the site put in can be taken out: it is out, whatever the site does, until it is pinned again', async () => {
    const L = world(), m = make(L, { open: { own: [LENA.id] } }); await put(m, HIM, GENIE, 'site', SITE_MENU);
    let w = await wrote(L, () => m.pin(GENIE, LENA, { remove: '@Messages' })); assert.deepStrictEqual(w.slice(2).map(said), [[3, null, OUT]]); assert.deepStrictEqual(await mine(m, GENIE, LENA), ['Search', 'Tasks', 'Listings']);
    w = await wrote(L, () => m.pin(GENIE, LENA, { add: '@Messages' })); assert.deepStrictEqual([w.length, w[0].type, await mine(m, GENIE, LENA)], [1, REMOVAL, 'site'], 'it is back where the site has it');
    // an intent the site pinned is out by standing on the list of what is blocked, since a Block is between two entities
    await put(m, HIM, GENIE, 'site', [...SITE_MENU, '#about']); w = await wrote(L, () => m.pin(GENIE, LENA, { remove: '#about' })); assert.deepStrictEqual(w.map(c => [c.type, c.entity_out, c.intent_out]), [[LISTED, BLOCK, 502]]); assert.deepStrictEqual(await mine(m, GENIE, LENA), ['Search', 'Tasks', 'Messages', 'Listings']);
    w = await wrote(L, () => m.pin(GENIE, LENA, { add: '#about' })); assert.deepStrictEqual([w.length, w[0].type, await mine(m, GENIE, LENA)], [1, REMOVAL, 'site']); await put(m, HIM, GENIE, 'site', SITE_MENU);
    await put(m, LENA, GENIE, 'own', ['@Listings', '@Calendar', '@Search'], { out: ['@Tasks', '@Messages'] }); assert.deepStrictEqual(await mine(m, GENIE, LENA), ['Listings', 'Calendar', 'Search']);
    // an entry that was put in the site's menu while her window was open was never hers to take out
    await put(m, HIM, GENIE, 'site', [...SITE_MENU, '@Apps']); assert.deepStrictEqual(await mine(m, GENIE, LENA), ['Listings', 'Calendar', 'Search', 'Apps']);
    assert.match(await says(() => put(m, LENA, GENIE, 'own', [], { out: [...SITE_MENU, '@Apps'] })), /at least one/);
  });

  await test('a menu of their own is for whoever was given it: anybody else has the one others made, changes nothing of it, and what they once changed is kept and counts again when they may', async () => {
    const L = world(), m = make(L, { open: { own: [LENA.id] } }), no = /Only members who were given that/, on = async (x, me) => (await x.widgetsOf(GENIE, me)).filter(w => w.on).map(w => w.handle); await put(m, HIM, GENIE, 'site', SITE_MENU);
    await m.save(GENIE, LENA, { of: 'own', items: ['@Listings', '#about', '@Search'], out: ['@Tasks', '@Messages'], widgets: [['@TrendingPosts', true], ['@AIChats', false]] }); assert.deepStrictEqual([await mine(m, GENIE, LENA), await on(m, LENA), (await m.ofMine(GENIE, LENA)).may], [['Listings', '#about', 'Search'], ['TrendingPosts', 'RecentlyCreated'], { own: true, any: true }]);
    const n = L.S.interactions.length; for (const f of [() => m.pin(GENIE, MAYA, { add: '#about' }), () => m.pin(GENIE, MAYA, { remove: '@Tasks' }), () => m.open(GENIE, MAYA), () => m.open(GENIE, MAYA, { of: 'own' }), () => put(m, MAYA, GENIE, 'own', ['@Search', '@Tasks']), () => m.save(GENIE, MAYA, { of: 'own', reset: true }), () => m.seen(GENIE, MAYA, { of: 'own', as: '@Maya', items: ['@Search'] })]) assert.match(await says(f), no, String(f));
    assert.deepStrictEqual([L.S.interactions.length, await mine(m, GENIE, MAYA), (await m.ofMine(GENIE, MAYA)).may, (await m.ofMine(GENIE, MAYA)).mine], [n, 'site', { own: undefined, any: undefined }, undefined]);
    // it is taken back from her: she has the site's menu and its widgets, and nothing she did is taken off Mench
    const shut = make(L, { open: { own: [] } }); assert.deepStrictEqual([await mine(shut, GENIE, LENA), await on(shut, LENA), L.S.interactions.length], ['site', ['AIChats', 'RecentlyCreated'], n]); await put(m, HIM, GENIE, 'site', [...SITE_MENU, '@Apps']); assert.deepStrictEqual(await mine(m, GENIE, LENA), ['Listings', '#about', 'Search', 'Apps'], 'and given to her once more, it is as she left it');
    // the cog opens on the first menu that is theirs to change: their own, the site's, a space's
    const opens$ = async (open, runs) => { const w = await make(L, { open, runs }).open(GENIE, OMAR); return [w.of, w.space && w.space.name, w.may.own, w.may.site, w.may.spaces.length]; }, runs = { [OMAR.id]: [GENIE.id] };
    assert.deepStrictEqual([await opens$({ own: [OMAR.id], site: [OMAR.id] }, runs), await opens$({ own: [], site: [OMAR.id], space: [OMAR.id] }, runs), await opens$({ own: [], space: [OMAR.id] })], [['own', undefined, true, true, 0], ['site', undefined, false, true, 4], ['space', 'Crew', false, false, 4]]);
    assert.deepStrictEqual((await make(L, { open: { own: [], space: [OMAR.id] } }).ofMine(GENIE, OMAR)).may, { own: undefined, any: true }, 'so he has the cog, and pins nothing');
  });

  await test('an app that opens an intent or an entity: chosen in the window, and an entity stands by itself and with an app as two', async () => {
    const L = world(), m = make(L); await put(m, HIM, GENIE, 'site', ['@Search', '#about @Documents', '@Tasks']);
    assert.deepStrictEqual((await m.ofSite(GENIE)).list.map(x => [x.name, x.href, x.app, x.by]), [['Search', '/search', undefined, undefined], ['#about', '/documents/about', 'Documents', 'Documents'], ['Tasks', '/tasks', undefined, undefined]]); assert.deepStrictEqual(L.S.links.filter(l => l.type === PIN).map(l => [l.intent_out, l.num, l.value]), [[502, 2, '@44']], 'the app is kept by its number');
    assert.strictEqual((await m.pin(GENIE, MAYA, { add: '#about' })).interactions, 0, 'the menu has that intent, whichever app opens it');
    await m.pin(GENIE, MAYA, { add: '@Crew' }); await m.pin(GENIE, MAYA, { add: '@Crew @Tasks' }); assert.deepStrictEqual((await m.ofMine(GENIE, MAYA)).list.slice(3).map(x => [x.name, x.href, x.by]), [['Crew', '/@Crew', undefined], ['Crew', '/tasks/@Crew', 'Tasks']]);
    // she opens the site's About by itself: that is hers, and stands where the site's stood
    const w = await wrote(L, () => put(m, MAYA, GENIE, 'own', ['@Search', '#about', '@Tasks', '@Crew @Tasks', '@Crew'])); assert.deepStrictEqual(w.map(said), [[502, null, null], [60, 4, '@2'], [60, 5, null]]); assert.deepStrictEqual((await m.ofMine(GENIE, MAYA)).list.map(x => x.href), ['/search', '/about', '/tasks', '/tasks/@Crew', '/@Crew']);
    assert.match(await says(() => put(m, MAYA, GENIE, 'own', ['@Search', '#about @Tasks', '@Tasks'])), /Tasks does not open #about/); assert.match(await says(() => put(m, MAYA, GENIE, 'own', ['#about', '#about @Documents'])), /twice/);
    // and what a link says of the app and of its place, it says together
    const both = make(L, { open: { own: [LENA.id] } }); await put(both, LENA, GENIE, 'own', ['@Tasks', '#about @Documents', '@Search']); assert.deepStrictEqual(L.S.links.filter(l => l.type === PIN && l.intent_out).map(l => l.value).slice(-1), ['@44 ' + SORTED]); assert.deepStrictEqual((await both.ofMine(GENIE, LENA)).list.map(x => x.href), ['/tasks', '/documents/about', '/search']);
  });

  await test('a space\'s menu: whoever is in it has it, those in the spaces under it too, of several all, and who runs one keeps theirs with its entries after', async () => {
    const L = world(), m = make(L); await put(m, HIM, GENIE, 'site', ['@Messages', '@Tasks', '@Listings', '@Search']); await put(m, HIM, GENIE, 'space', ['@Tasks', '@Calendar'], { space: 'Cleaners' });
    assert.deepStrictEqual([await mine(m, GENIE, MAYA), await mine(m, GENIE, PRIYA), await mine(m, GENIE, LENA)], [['Tasks', 'Calendar'], ['Tasks', 'Calendar'], 'site'], 'Maya cleans, Priya is in a space under the cleaners, Lena in neither');
    assert.deepStrictEqual(await mine(m, GENIE, OMAR), ['Messages', 'Tasks', 'Listings', 'Search', 'Calendar'], 'who runs the cleaners keeps the site\'s menu, and what theirs adds comes after');
    await put(m, HIM, GENIE, 'space', ['@Messages', '@Tasks'], { space: 'Desk' }); assert.deepStrictEqual(await mine(m, GENIE, TOMAS), ['Tasks', 'Calendar', 'Messages'], 'in two spaces: both, joined, the first space\'s on top, nothing twice');
    await put(m, HIM, GENIE, 'space', ['@Search'], { space: 'Crew' }); assert.deepStrictEqual([await mine(m, GENIE, MAYA), await mine(m, GENIE, LENA)], [['Tasks', 'Calendar'], ['Search', 'Messages', 'Tasks']], 'of a space and the one above it, the one under counts; and Lena, who runs the desk, has the crew\'s and the desk\'s after it');
    await put(m, HIM, GENIE, 'space', ['@Calendar'], { space: 'Night' }); assert.deepStrictEqual(await mine(m, GENIE, PRIYA), ['Calendar']);
    // the space follows its menu, and does not hold it: a menu is nobody in the space
    const [t] = [...L.S.entities.values()].filter(u => u.name === 'Left Menu of Cleaners on talktogenie.ai'); assert.ok(L.S.links.some(l => l.type === FOLLOW && l.entity_in === t.id && l.entity_out === 61) && !L.S.links.some(l => l.entity_in === 61 && l.entity_out === t.id));
  });

  await test('widgets: each is as the closest menu that names it has it, and one no menu names as everyone has it', async () => {
    const L = world(), m = make(L, { open: { own: [MAYA.id] } }), on = async (me, site = GENIE) => (await m.widgetsOf(site, me)).filter(w => w.on).map(w => w.handle);
    assert.deepStrictEqual(await on(MAYA), ['AIChats', 'RecentlyCreated'], 'Who to Follow is off until a menu has it'); assert.deepStrictEqual((await m.ofMine(GENIE, MAYA)).foot, ['aichats', 'recentlycreated'], 'said with the page, so none flashes up that is off'); assert.strictEqual((await m.ofSite(GENIE)).foot, undefined);
    const all = (...l) => WIDGETS.map(w => w[1]).sort((a, b) => (l.includes(b) ? 1 : 0) - (l.includes(a) ? 1 : 0) || l.indexOf(a) - l.indexOf(b)).map(h => [h, l.includes(h)]), same = EVERYONE.map(h => '@' + h);
    const w = await wrote(L, () => m.save(GENIE, HIM, { of: 'site', items: same, widgets: all('WhoToFollow', 'AIChats') })); assert.deepStrictEqual([await on(MAYA), (await m.ofSite(GENIE)).foot], [['WhoToFollow', 'AIChats'], true]);
    assert.deepStrictEqual([(await m.ofSite(GENIE)).list, w.slice(3).map(said)], [undefined, [[72, 1000, WIDGET], [70, 1001, WIDGET], [71, 1002, WIDGET + ' ' + OUT]]], 'the entries were as everyone\'s, so none is written, and the site goes on having what is added to everyone\'s');
    await m.save(GENIE, MAYA, { of: 'own', items: same, widgets: all('TrendingPosts', 'WhoToFollow') }); assert.deepStrictEqual([await on(MAYA), await on(PRIYA), (await m.ofMine(GENIE, MAYA)).from], [['TrendingPosts', 'WhoToFollow'], ['WhoToFollow', 'AIChats'], 'everyone']);
    assert.deepStrictEqual((await menu.widgets(L.q)).map(x => [x.name, x.one, x.on]).slice(0, 2), [['AIChats', 'AIChat', true], ['RecentlyCreated', 'RecentlyCreated', true]], 'and how its name is said of a single one');
  });

  await test('a widget is known by what its link says: an app can stand in the menu and under it, and what is a widget no more leaves the menu as it was', async () => {
    const L = world(), m = make(L), foot = async me => (await m.widgetsOf(GENIE, me)).filter(w => w.on).map(w => w.key), put$ = (id, num, value = null) => L.append({ type: INCLUDE, entity_in: 101, entity_out: id, num, value });
    // Tasks, an entry of everyone's menu and of the site's, becomes a widget too, and so does a space, with a number of lines of its own
    await put(m, HIM, GENIE, 'site', ['@Tasks', '@Search']); put$(2, 80); const crew = put$(60, 81, '3'); assert.deepStrictEqual([await mine(m, GENIE, MAYA), names((await menu.list(L.q)).filter(e => !Object.keys(e.says).length))], ['site', EVERYONE], 'an entry was taken for a widget'); assert.deepStrictEqual(names((await m.ofSite(GENIE)).list), ['Tasks', 'Search']);
    assert.deepStrictEqual((await menu.widgets(L.q)).slice(-2).map(w => [w.key, w.on, w.lines]), [['@Tasks', false, 0], ['@Crew', false, 3]], 'and neither is on until a menu says so');
    const all = (await m.open(GENIE, HIM, { of: 'site' })).widgets.map(w => [w.key, w.on || ['@Tasks', '@Crew'].includes(w.key)]), w = await wrote(L, () => m.save(GENIE, HIM, { of: 'site', items: ['@Tasks', '@Search'], widgets: all }));
    assert.deepStrictEqual(w.map(said), [[2, 1004, WIDGET], [60, 1005, WIDGET]]); assert.deepStrictEqual([await foot(MAYA), names((await m.ofSite(GENIE)).list)], [['@AIChats', '@RecentlyCreated', '@Tasks', '@Crew'], ['Tasks', 'Search']]);
    // sorted by hand on the page of the menu itself, which numbers all that stands there from one on: each is still what it was
    const own = L.S.links.filter(l => l.entity_in === w[0].entity_in), was = [own.map(l => l.num), own.map((l, i) => { l.num = i + 1; })][0]; assert.deepStrictEqual([await foot(MAYA), names((await m.ofSite(GENIE)).list)], [['@Tasks', '@Crew', '@AIChats', '@RecentlyCreated'], ['Tasks', 'Search']]); own.forEach((l, i) => { l.num = was[i]; });
    L.append({ type: REMOVAL, replaces: crew }); assert.deepStrictEqual([await foot(MAYA), names((await m.ofSite(GENIE)).list)], [['@AIChats', '@RecentlyCreated', '@Tasks'], ['Tasks', 'Search']], 'one that is taken off @LeftMenuWidgets showed up among the entries');
    // placed by a person, on the page of a menu: what they type as the value of the link is kept by its number (apps/31912.js), and a word by itself makes nothing a widget
    const { asked } = require('../named'); assert.deepStrictEqual(['leftmenuwidgets', 'leftmenusorted'].filter(h => !asked.has(h)), [], 'typed by hand it stays a word, and the widget stands among the entries');
  });

  await test('an intent can be a widget: whoever may open it finds it in the window, turns it on and has it; nobody else hears of it', async () => {
    const L = world(), m = make(L, { placed: [500, 501], open: { own: [TOMAS.id], space: [OMAR.id] }, nothing: ['WhoToFollow'] }), keys = async (me, body) => (await m.open(GENIE, me, body)).widgets.map(w => w.key).slice(4), foot = async me => (await m.widgetsOf(GENIE, me)).filter(w => w.on).map(w => w.key);
    assert.deepStrictEqual([await keys(HIM, { of: 'site' }), await keys(TOMAS), await keys(OMAR, { of: 'space', space: 'Cleaners' })], [['#HouseRules', '#PayNote'], ['#HouseRules', '#PayNote'], ['#HouseRules']]); assert.deepStrictEqual((await m.open(GENIE, HIM, { of: 'site' })).widgets.map(w => w.view), [undefined, undefined, false, undefined, undefined, undefined], 'and which of them has nothing to show');
    const site = ['@Search', '@Tasks'], turn = (...on) => [['AIChats', false], ['@RecentlyCreated', false], ...on.map(k => [k, true])], w = await wrote(L, () => m.save(GENIE, HIM, { of: 'site', items: site, widgets: turn('#houserules', '#PayNote') }));
    assert.deepStrictEqual(w.slice(-6).map(c => [c.type === PIN ? 'pin' : c.type === BLOCK ? 'block' : 'include', ...said(c)]).filter(x => x[1] >= 500 || x[1] === 70), [['block', 70, 1000, WIDGET + ' ' + OUT], ['pin', 500, 1002, WIDGET], ['pin', 501, 1003, WIDGET]]);
    assert.deepStrictEqual([await foot(MAYA), await foot(TOMAS), (await m.ofMine(GENIE, MAYA)).foot, names((await m.ofSite(GENIE)).list)], [['#HouseRules'], ['#HouseRules', '#PayNote'], [], ['Search', 'Tasks']], 'it is a widget, and no entry of the menu');
    // whoever does not see one leaves it as it is, and turning one off is a Block of its own
    await m.save(GENIE, OMAR, { of: 'space', space: 'Crew', items: ['@Tasks'], widgets: turn('#HouseRules') }); await m.save(GENIE, TOMAS, { of: 'own', items: ['@Tasks'], widgets: [['#HouseRules', false], ['#PayNote', true]] }); assert.deepStrictEqual([await foot(TOMAS), await foot(MAYA)], [['#PayNote'], ['#HouseRules']]);
    const see = await m.seen(GENIE, HIM, { of: 'site', as: '@Maya', items: site, widgets: turn('#HouseRules', '#PayNote') }); assert.deepStrictEqual(see.widgets, ['#HouseRules'], 'and what somebody else would have names none they could not open');
    // a copy of the site says the same, and Reset takes all of it back
    await menu.copy(L.q, { domain: 1, by: 7, from: GENIE.id, to: CIRCLE, freeHandle }); assert.deepStrictEqual((await m.widgetsOf(CIRCLE, TOMAS)).filter(x => x.on).map(x => x.key), ['#HouseRules', '#PayNote']);
    await m.save(GENIE, HIM, { of: 'site', reset: true }); assert.deepStrictEqual([await foot(PRIYA), await foot(TOMAS)], [['@AIChats', '@RecentlyCreated'], ['#PayNote']], 'what the crew\'s menu said was as the site\'s, so it was never written; and what is his own stands');
  });

  await test('saving writes only what differs: an entity of its own the first time, then what moved, what is new and what is gone', async () => {
    const L = world(), m = make(L); let w = await wrote(L, () => put(m, HIM, GENIE, 'site', ['@Listings', '@Search', '@Tasks'])); const id = w[0].id;
    assert.deepStrictEqual([w[0].type, w[0].by, w[0].domain, w[0].value.split('\n').slice(0, 3)], [ENTITY, HIM.id, GENIE.id, ['@LeftMenuofTalkToGenie', 'far fa-bars', 'Left Menu of Talk To Genie']]);
    assert.deepStrictEqual(w.slice(1).map(c => [c.entity_in, c.entity_out, c.num ?? null]), [[102, id, null], [GENIE.id, id, null], [id, 6, 1], [id, 1, 2], [id, 2, 3]]);
    assert.strictEqual((await wrote(L, () => put(m, HIM, GENIE, 'site', ['@Listings', '@Search', '@Tasks']))).length, 0, 'the same again wrote something');
    w = await wrote(L, () => put(m, HIM, GENIE, 'site', ['@Listings', '@Tasks', '@Calendar'])); assert.deepStrictEqual(w.map(c => [c.type, c.entity_out ?? null, c.num ?? null, !!c.replaces]), [[INCLUDE, 2, 2, true], [INCLUDE, 16, 3, false], [REMOVAL, null, null, true]]);
    // a person, a space or an intent among the apps
    w = await wrote(L, () => put(m, HIM, GENIE, 'site', ['@Listings', '#HouseRules', '@Tasks', '@Maya'])); assert.deepStrictEqual(w.map(c => [c.type, ...said(c)]).slice(0, 3), [[PIN, 500, 2, null], [INCLUDE, 2, 3, null], [PIN_ENTITY, 9, 4, null]]);
    assert.deepStrictEqual((await m.ofSite(GENIE)).list.map(x => [x.name, x.href, x.pin]), [['Listings', '/listings', undefined], ['#HouseRules', '/HouseRules', 'intent'], ['Tasks', '/tasks', undefined], ['Maya', '/@Maya', 'entity']]);
    assert.match(await says(() => put(m, HIM, GENIE, 'site', ['@Listings', '#PayNote'])), /not open to everyone/); await put(m, HIM, GENIE, 'space', ['@Listings', '#PayNote'], { space: 'Desk' }); assert.deepStrictEqual((await m.ofMine(GENIE, TOMAS)).list.map(x => x.name), ['Listings', '#PayNote'], 'a space\'s may hold it: whoever may not open it is not shown it');
  });

  await test('who is shown an entry: a visitor none kept for members, and nobody one under a superpower they were not given', async () => {
    const L = world(), m = make(L); await put(m, HIM, GENIE, 'site', ['@Search', '@Saved', '@Credentials', '@Tasks']);
    const as = async who => names((await m.seen(GENIE, HIM, { of: 'site', as: who, items: ['@Search', '@Saved', '@Credentials', '@Tasks'] })).list);
    assert.deepStrictEqual([await as('visitor'), await as('member'), await as('@Shervin')], [['Search', 'Tasks'], ['Search', 'Saved', 'Tasks'], ['Search', 'Saved', 'Credentials', 'Tasks']]);
    assert.deepStrictEqual((await m.ofSite(GENIE)).list.map(x => [x.name, !!x.members, x.gated]), [['Search', false, undefined], ['Saved', true, undefined], ['Credentials', false, 'credentials'], ['Tasks', false, undefined]], 'the site\'s own list says which, and the page leaves them out');
  });

  await test('an app whose page is kept to some is shown to those alone, whoever\'s menu holds it', async () => {
    const L = world(), apps = APPS.map(a => (a.id === 6 ? { ...a, kept: true } : a)), m = make(L, { apps, keptTo: [HIM.id, MAYA.id] }); await put(m, HIM, GENIE, 'site', SITE_MENU);
    assert.deepStrictEqual([names((await m.ofSite(GENIE)).list), await mine(m, GENIE, MAYA), await mine(m, GENIE, LENA), await mine(m, CIRCLE, MAYA)], [['Search', 'Tasks', 'Messages'], ['Search', 'Tasks', 'Messages', 'Listings'], ['Search', 'Tasks', 'Messages'], 'everyone'], 'what is the same for everybody does not say it is there');
    assert.match(await says(() => m.pin(GENIE, LENA, { add: '@Listings @Tasks' })), /does not open/); assert.ok(!(await m.open(GENIE, LENA)).apps.some(a => a.name === 'Listings') && (await m.open(GENIE, MAYA)).apps.some(a => a.name === 'Listings'));
  });

  await test('"See it as" says the menu before it is saved, and why; and writes nothing', async () => {
    const L = world(), m = make(L, { open: { space: [OMAR.id] } }), n = () => L.S.interactions.length; await put(m, HIM, GENIE, 'space', ['@Tasks'], { space: 'Desk' }); const before = n();
    const see = async (me, as, body = { of: 'space', space: 'Cleaners', items: ['@Calendar', '@Tasks'] }) => { const r = await m.seen(GENIE, me, { ...body, as }); return [r.from, names(r.list), r.given, r.added]; };
    assert.deepStrictEqual(await see(HIM, 'space:Night'), ['space', ['Calendar', 'Tasks'], ['Cleaners'], []]); assert.deepStrictEqual(await see(HIM, '@Tomas'), ['space', ['Calendar', 'Tasks'], ['Cleaners', 'Desk'], []]);
    assert.deepStrictEqual((await see(HIM, '@Omar')).slice(1), [[...EVERYONE, 'Calendar'], [], ['Cleaners']]); assert.strictEqual((await see(HIM, 'visitor'))[0], 'everyone');
    assert.strictEqual((await see(OMAR, '@Maya'))[0], 'space'); assert.match(await says(() => see(OMAR, '@Shervin')), /not yours to look at/); assert.strictEqual(n(), before);
    // what a member pinned that only they may read is said to them by its words, and to who looks at their menu by its hashtag
    await m.pin(GENIE, MAYA, { add: '#S0123456789abcd' }); assert.deepStrictEqual([(await m.ofMine(GENIE, MAYA)).list.pop().name, (await see(OMAR, '@Maya'))[1].pop()], ['What I earn', '#S0123456789abcd']);
  });

  await test('who may change a menu: whoever was given Any Left Menu, any; anyone else by a step they were given, and only what is theirs', async () => {
    const L = world(), shut = make(L), no = /not yours to change/;
    for (const of of ['site', 'space']) assert.match(await says(() => put(shut, OMAR, GENIE, of, ['@Tasks'], { space: 'Cleaners' })), no, of); assert.match(await says(() => shut.open(GENIE, null, {})), /Sign in/); assert.match(await says(() => shut.open(GENIE, { ...HIM, viaKey: 1 }, {})), /Sign in/, 'an API key changes no menu');
    const m = make(L, { open: { space: [OMAR.id], site: [OMAR.id, LENA.id], own: [MAYA.id] }, runs: { [OMAR.id]: [GENIE.id] } });
    await put(m, OMAR, GENIE, 'space', ['@Tasks'], { space: 'Night' }); assert.match(await says(() => put(m, OMAR, GENIE, 'space', ['@Tasks'], { space: 'Desk' })), /^$/, 'he runs the crew, so the desk under it'); assert.match(await says(() => put(m, LENA, GENIE, 'space', ['@Tasks'], { space: 'Desk' })), no, 'she was not given that step');
    await put(m, OMAR, GENIE, 'site', ['@Tasks', '@Search']); assert.match(await says(() => put(m, OMAR, CIRCLE, 'site', ['@Tasks'])), no, 'a site he does not run'); assert.match(await says(() => put(m, LENA, GENIE, 'site', ['@Tasks'])), no, 'she was given the step, and does not run it');
  });

  await test('an app only administrators open: nobody else puts one in, and one that is there stays where it is', async () => {
    const L = world(), m = make(L, { open: { space: [OMAR.id] } }); assert.match(await says(() => put(m, OMAR, GENIE, 'space', ['@Tasks', '@Credentials'], { space: 'Cleaners' })), /not an app you can put/); await put(m, HIM, GENIE, 'space', ['@Tasks', '@Credentials', '@Search'], { space: 'Cleaners' });
    const w = await m.open(GENIE, OMAR, { of: 'space', space: 'Cleaners' }); assert.deepStrictEqual([w.list.map(x => [x.name, !!x.held]), w.apps.filter(a => a.gated).map(a => [a.name, a.held])], [[['Tasks', false], ['Credentials', true], ['Search', false]], [['Credentials', true]]]);
    await put(m, OMAR, GENIE, 'space', ['@Search', '@Calendar'], { space: 'Cleaners' }); assert.deepStrictEqual(names((await m.open(GENIE, HIM, { of: 'space', space: 'Cleaners' })).list), ['Search', 'Credentials', 'Calendar']); assert.deepStrictEqual(await mine(m, GENIE, MAYA), ['Search', 'Calendar']);
  });

  await test('what the window is told: every app once, one hidden from Apps only where a menu has it, and where Reset goes', async () => {
    const L = world(), m = make(L); let w = await m.open(GENIE, HIM, { of: 'site' }); assert.deepStrictEqual([w.back.from, w.saved, names(w.list), names(w.apps).includes('Loops')], ['everyone', undefined, EVERYONE, false]);
    L.append({ type: ENTITY, by: 7, value: '@XDefault\n\nX Default Left Menu\n' }); const id = L.S.next; for (const [a, b, num] of [[102, id], [GENIE.id, id], [id, 18, 1], [id, 1, 2]]) L.append({ type: INCLUDE, entity_in: a, entity_out: b, num }); w = await m.open(GENIE, HIM, { of: 'site' }); assert.deepStrictEqual([names(w.list), w.apps.find(a => a.name === 'Loops').hidden, w.saved], [['Loops', 'Search'], true, true]);
    await put(m, HIM, GENIE, 'space', ['@Tasks'], { space: 'Cleaners' }); assert.deepStrictEqual([(await m.open(GENIE, HIM, { of: 'space', space: 'Night' })).back.space, (await m.open(GENIE, HIM, { of: 'space', space: 'Desk' })).back.from], ['Cleaners', 'site']);
    assert.deepStrictEqual((await m.open(GENIE, HIM, { of: 'site' })).may.spaces.map(t => [t.name, t.deep, !!t.has]), [['Crew', 0, false], ['Cleaners', 1, true], ['Night', 2, false], ['Desk', 1, false]]);
    // a member's own: what they pinned is told from what the site put in, and there are the widgets to choose
    await put(m, HIM, GENIE, 'site', ['@Search', '@Tasks']); await m.pin(GENIE, LENA, { add: '#about' }); await put(m, LENA, GENIE, 'own', ['#about @Documents', '@Search', '@Tasks']); w = await m.open(GENIE, LENA);
    assert.deepStrictEqual([w.of, w.saved, w.list.map(x => [x.key, x.pin, x.app, !!x.own]), w.widgets.length, names(w.back.list), w.may], ['own', true, [['#about @Documents', 'intent', 'Documents', true], ['@Search', undefined, undefined, false], ['@Tasks', undefined, undefined, false]], 4, ['Search', 'Tasks'], { own: true, site: false, spaces: [] }]);
    assert.deepStrictEqual([(await m.open(GENIE, LENA)).apps.some(a => a.gated), w.openers.map(a => [a.name, !!a.intent, !!a.entity, !!a.asks])], [false, [['Documents', true, false, true], ['Tasks', false, true, false]]]); const h = await m.open(GENIE, HIM); assert.deepStrictEqual([h.of, h.widgets.length, h.may.own], ['own', 4, true]);
    assert.match(await says(() => put(m, HIM, GENIE, 'site', [])), /at least one/); assert.match(await says(() => put(m, HIM, GENIE, 'site', ['@Tasks', '@tasks'])), /twice/); assert.match(await says(() => put(m, HIM, GENIE, 'site', ['@Nobody'])), /not an entity/);
  });

  await test('an app stands in the kind Mench puts it in, one that only opens on something too; one this reader is not offered, and one nobody has, are not said', async () => {
    const L = world(), m = make(L); L.S.entities.set(140, { id: 140, born: 'appseveryday', handle: 'AppsEveryDay', name: 'Every day', bio: '', cover: '' }); L.append({ type: INCLUDE, entity_in: 106, entity_out: 140, num: 1 }); for (const [id, num] of [[1, 1], [44, 2], [17, 3], [18, 4], [999, 5], [6, 6]]) L.append({ type: INCLUDE, entity_in: 140, entity_out: id, num });
    const w = await m.open(GENIE, HIM), l = await make(L).open(GENIE, LENA); assert.deepStrictEqual([w.kinds, l.kinds[0].apps], [[{ handle: 'AppsEveryDay', name: 'Every day', apps: ['Search', 'Documents', 'Credentials', 'Listings'] }], ['Search', 'Documents', 'Listings']]); assert.ok(w.openers.every(a => a.id === undefined));
  });

  await test('two entries that became one since, an app and what is a tab of it now, leave nothing behind: neither when the menu is saved nor when it is reset', async () => {
    const begun = async tabs => { const L = world(), m = make(L), id = (await wrote(L, () => m.save(GENIE, HIM, { of: 'own', items: ['@Calendar', '@Tasks', '@Search', '@Listings'] })))[0].id; return { L, m: make(L, { tabs }), left: () => L.S.links.filter(l => l.entity_in === id).map(l => l.entity_out) }; };
    const a = await begun([[16, 2]]); assert.deepStrictEqual([await mine(a.m, GENIE, HIM), a.left()], [['Tasks', 'Messages', 'Search', 'Listings', 'Saved', 'Apps'], [16, 2, 1, 6]], 'Calendar is a tab of Tasks now, and both are kept');
    await a.m.save(GENIE, HIM, { of: 'own', reset: true }); assert.deepStrictEqual([a.left(), await mine(a.m, GENIE, HIM), (await a.m.open(GENIE, HIM)).saved], [[], 'everyone', undefined]);
    const b = await begun([[16, 2]]); await b.m.save(GENIE, HIM, { of: 'own', items: ['@Tasks', '@Listings', '@Search'] }); assert.strictEqual(b.left().filter(x => x === 16 || x === 2).length, 1, 'saved, it stands there once');
  });

  await test('a site\'s first menu is what its preview shows, and a copy of a site has a menu of its own that says the same', async () => {
    const L = world(), m = make(L), first = ['Search', 'Tasks', 'Messages', 'Listings', 'Calendar', 'Apps']; assert.deepStrictEqual(names(await m.first([6, 16], [4])), first, 'what its kind adds stands before Apps, and what it leaves out is not there');
    await m.begin(L.q, { domain: 1, by: 7, site: GENIE, add: [6, 16], out: [4] }); assert.deepStrictEqual(names((await m.ofSite(GENIE)).list), first); assert.strictEqual(await m.begin(L.q, { domain: 1, by: 7, site: CIRCLE, add: [] }), 0, 'with nothing added it has everyone\'s');
    const n = L.S.interactions.length; await menu.copy(L.q, { domain: 1, by: 7, from: GENIE.id, to: CIRCLE, freeHandle }); assert.deepStrictEqual([names((await m.ofSite(CIRCLE)).list), L.S.interactions.length - n], [first, 9]); await put(m, HIM, CIRCLE, 'site', ['@Tasks']); assert.strictEqual((await m.ofSite(GENIE)).list.length, 6, 'changing the copy\'s changed the original\'s');
    assert.strictEqual((await menu.entities(L.q)).size, 2);
  });

  await test('on a Mench that does not hold what a link of a menu says yet, nothing is written', async () => {
    const L = world(), m = make(L), born = require('../born'); L.S.entities.delete(111); born.forget();      // (what was found by its birth is kept)
    assert.strictEqual((await wrote(L, () => m.pin(GENIE, MAYA, { add: '#about' }))).length, 0); born.forget();
  });

  console.log(process.exitCode ? 'leftmenu: some tests FAILED' : 'leftmenu: all ' + passed + ' tests passed');
})();
