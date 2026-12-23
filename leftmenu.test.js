// Tests for leftmenu.js: what a left menu holds, whose somebody has, who may change it, and what is written when one does. Run: node leftmenu.test.js
// A small stand-in for the ledger answers what the module asks and takes what it appends. (The window that changes a menu, in a browser against a ledger, is checked apart.)
'use strict';
const assert = require('assert');
const menu = require('./leftmenu'), teams = require('./teams'), order = require('./ledgerorder');

let passed = 0;
const test = async (name, fn) => { try { await fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n  ' + e.message); process.exitCode = 1; } };
const NONE = { site: false, follow: false, nobar: false, profile: false, button: false, visitor: false, admin: false, fold: false, foot: false };
class Say extends Error {}
const INCLUDE = 4230, FOLLOW = 3453406, PIN = 34513, USER = 12274, VOID = 44395, N = Number;

/* ---------- the stand-in ---------- */
const GENIE = { id: 50, handle: 'TalkToGenieAI', name: 'Talk To Genie', host: 'talktogenie.ai' }, CIRCLE = { id: 51, handle: 'Circle', name: 'Circle', host: 'circle.ca' };
const HIM = { id: 7, handle: 'Shervin', name: 'Shervin', admin: true }, OMAR = { id: 8, handle: 'Omar', name: 'Omar' }, MAYA = { id: 9, handle: 'Maya', name: 'Maya' }, PRIYA = { id: 10, handle: 'Priya', name: 'Priya' }, TOMAS = { id: 11, handle: 'Tomas', name: 'Tomas' }, LENA = { id: 12, handle: 'Lena', name: 'Lena' };
const APPS = [[1, 'Search', 1], [2, 'Tasks', 2], [3, 'Messages', 3], [4, 'Saved', 4, { members: true }], [5, 'Apps', 5], [6, 'Listings', 0], [16, 'Calendar', 0], [17, 'Credentials', 0, { gated: true }], [18, 'Loops', 0, { hidden: true, offered: false }]]
  .map(([id, h, everyone, o]) => ({ id, born: h.toLowerCase(), handle: h, name: h, cover: '', about: 'What ' + h + ' does', href: '/' + h.toLowerCase(), members: false, gated: false, hidden: false, offered: true, everyone, ...o }));
const LISTS = { leftmenu: 100, leftmenuwidgets: 101, siteleftmenus: 102, teamleftmenus: 103, personalleftmenus: 104, requirememberapps: 105, appkinds: 106 };
const TEAMS = [{ id: 60, handle: 'Crew', people: { 8: 'admin', 9: 'member', 10: 'member', 12: 'member' } }, { id: 61, handle: 'Cleaners', up: 60, people: { 8: 'admin', 9: 'member', 11: 'member' } }, { id: 62, handle: 'Night', up: 61, people: { 8: 'admin', 10: 'member' } }, { id: 63, handle: 'Desk', up: 60, people: { 12: 'admin', 11: 'member' } }];

function ledger() {
  const S = { users: new Map(), links: [], chains: [], notes: [], next: 9000 }, add = (id, handle, more = {}) => S.users.set(id, { id, born: handle.toLowerCase(), handle, name: handle, cover: '', bio: '', creator: 2, ...more });
  for (const [h, id] of Object.entries(LISTS)) add(id, h); for (const a of APPS) add(a.id, a.handle); for (const u of [HIM, OMAR, MAYA, PRIYA, TOMAS, LENA, GENIE, CIRCLE, ...TEAMS]) add(u.id, u.handle, { name: u.name || u.handle });
  for (const [id, h, on, v] of [[70, 'AIChats', 'on'], [71, 'RecentlyCreated', 'on'], [72, 'WhoToFollow', 'on', 'foot, site'], [73, 'TrendingPosts', '']]) { add(id, h); S.links.push({ id: id + 200, type: INCLUDE, user_in: 101, user_out: id, num: id, value: on }); if (v) S.links.push({ id: id + 300, type: INCLUDE, user_in: 100, user_out: id, num: 95, value: v }); }
  for (const a of APPS) S.links.push({ id: a.id + 400, type: INCLUDE, user_in: 100, user_out: a.id, num: a.everyone || 50 + a.id, value: a.everyone ? null : 'follow' });
  const of = f => order.under(S.links.filter(f)), U = id => S.users.get(N(id)), plain = l => l.type === INCLUDE && l.user_out && !l.post_out, kept = id => of(l => l.user_in === id && plain(l));
  const last = id => Math.max(0, ...S.links.filter(l => l.user_in === id && l.type === INCLUDE).map(l => l.id)), byLast = (a, b) => last(b.id) - last(a.id) || a.id - b.id;
  const has = (a, b, type = INCLUDE) => S.links.some(l => l.user_in === N(a) && l.user_out === N(b) && l.type === type);
  const append = c => { const id = ++S.next; S.chains.push({ id, ...c }); if (c.voids) S.links = S.links.filter(l => l.id !== N(c.voids));
    if (c.type === USER) { const [h, cover, name, bio] = c.value.split('\n'); add(id, h.slice(1), { name, cover, bio, creator: c.by }); } else if (c.type !== VOID) S.links.push({ id, type: c.type, user_in: c.user_in, user_out: c.user_out, post_out: c.post_out, num: c.num, value: c.value }); return id; };
  const q = async (sql, p = []) => {
    if (/^(BEGIN|COMMIT|ROLLBACK)|pg_advisory/.test(sql)) return [];
    if (/AS born, c\.id, u\.id IS NOT NULL AS live/.test(sql)) return [...S.users.values()].filter(u => p[0].includes('@' + u.born)).map(u => ({ id: String(u.id), born: u.born, live: true }));
    if (/^SELECT min\(u\.id\)/.test(sql)) return [];
    if (/AS members,/.test(sql)) return of(l => l.user_in === p[0] && plain(l)).map(l => { const u = U(l.user_out), a = APPS.find(x => x.id === u.id) || {}; return { id: String(u.id), handle: u.handle, name: u.name, cover: '', about: '', value: l.value, born: u.born, members: !!a.members, gated: !!a.gated, app: true }; });
    if (/AS about, l\.value\s+FROM mench\.links l JOIN mench\.users u/.test(sql)) return kept(p[0]).map(l => ({ id: String(l.user_out), born: U(l.user_out).born, handle: U(l.user_out).handle, name: U(l.user_out).name, cover: '', about: '', value: l.value }));
    if (/SELECT l\.id, l\.user_in, l\.user_out, l\.num, l\.value FROM mench\.links l WHERE l\.user_in = ANY/.test(sql)) return of(l => p[0].includes(l.user_in) && plain(l)).map(l => ({ ...l, id: String(l.id) }));
    if (/SELECT l\.id, l\.post_out, l\.num FROM mench\.links l/.test(sql)) return of(l => l.user_in === p[0] && l.type === PIN && l.post_out);
    if (/k\.user_in AS kind, ARRAY/.test(sql)) return [...S.users.values()].filter(u => p[1].some(k => has(k, u.id)) && has(p[0], u.id)).sort(byLast).map(u => ({ id: String(u.id), handle: u.handle, name: u.name, kind: p[1].find(k => has(k, u.id)), teams: S.links.filter(l => l.user_in === u.id && l.type === FOLLOW).map(l => String(l.user_out)) }));
    if (/WHERE u\.creator = \$3/.test(sql)) return [...S.users.values()].filter(u => u.creator === p[2] && has(p[0], u.id) && has(p[1], u.id)).sort(byLast).slice(0, 1);
    if (/SELECT l\.user_out AS id FROM mench\.links l WHERE l\.user_in = ANY/.test(sql)) return S.links.filter(l => p[0].includes(l.user_in) && plain(l)).map(l => ({ id: String(l.user_out) }));
    if (/count\(mench\.append/.test(sql)) { for (const id of p[3]) append({ domain: p[0], by: p[1], type: p[2], voids: id }); return []; }
    if (/SELECT mench\.append/.test(sql)) { const [domain, by, type, user_in, user_out, post_out, num, value, voids] = p; return [{ id: String(append({ domain, by, type, user_in, user_out, post_out, num, value, voids })) }]; }
    if (/AS cover FROM mench\.users u WHERE u\.id = ANY/.test(sql)) return p[0].map(U).filter(Boolean);
    if (/FROM mench\.users u WHERE lower\(u\.handle\) = \$1/.test(sql)) return [...S.users.values()].filter(u => u.handle.toLowerCase() === p[0]);
    if (/SELECT k\.handle/.test(sql)) return [];
    throw new Error('a question this test does not expect: ' + sql.replace(/\s+/g, ' ').slice(0, 120));
  };
  return { S, q, append, pool: { connect: async () => ({ query: async (sql, args) => ({ rows: await q(sql, args) }), release() {} }) } };
}
const freeHandle = async (run, name) => name.replace(/[^A-Za-z0-9]/g, '');
// the module on a stand-in. `open`: which steps are open to whom ({ team: [ids] }); `runs`: who runs which site
function make(L, { open = {}, runs = {}, notes = {} } = {}) {
  teams.stub(TEAMS, { admins: [HIM.id] }); const pinned = new Map();
  return Object.assign(menu({ q: L.q, pool: L.pool, pub: { Say }, freeHandle, offer: async () => APPS, boss: async me => me.id === HIM.id, may: async (step, site, me) => (open[step] || []).includes(me.id), runs: async (me, site) => (runs[me.id] || []).includes(site.id), admin: id => id === HIM.id,
    notes: async (ids, me) => L.S.links.filter(l => ids.includes(l.user_in) && l.type === PIN).map(l => ({ menu: l.user_in, link: l.id, of: l.post_out, num: l.num, hashtag: notes[l.post_out].tag, open: notes[l.post_out].open })).filter(x => x.open || me), noteOf: async tag => { const [id, x] = Object.entries(notes).find(([, x]) => x.tag.toLowerCase() === tag) || []; return x ? { id: N(id), hashtag: x.tag, open: x.open } : null; },
    pins: { of: async me => pinned.get(me.id) || [], place: async (run, site, me, want) => { pinned.set(me.id, want.map(w => ({ kind: w.kind, handle: w.kind === 'user' ? w.name : undefined, hashtag: w.kind === 'post' ? w.name : undefined, name: w.name, num: w.num }))); return want.length; } } }), { pinned });
}
const names = l => l.map(x => x.name), put = async (m, me, site, of, items, more = {}) => m.save(site, me, { of, items, widgets: undefined, ...more });
const mine = async (m, site, me) => { const r = await m.ofMine(site, me); return r.list ? names(r.list) : r.from; };
const says = async f => { try { await f(); return ''; } catch (e) { return e instanceof Say ? e.message : 'broke: ' + e.message; } };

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
    const L = ledger(), l = await menu.list(L.q); L.S.links.push({ id: 8000, type: INCLUDE, user_in: 100, user_out: 1, num: 60, value: 'follow' });
    assert.deepStrictEqual(names(l), ['Search', 'Tasks', 'Messages', 'Saved', 'Apps', 'Listings', 'Calendar', 'Credentials', 'Loops', 'WhoToFollow']); assert.strictEqual((await menu.list(L.q)).filter(e => e.name === 'Search').length, 1);
    assert.deepStrictEqual([l[3].members, l[7].gated, l[0].says, l[5].says.follow], [true, true, NONE, true]);
    const asked = []; await menu.list(async (sql, p) => { asked.push(sql); return L.q(sql, p); }); assert.ok(asked.some(s => s.includes('ORDER BY ' + order.UNDER('l'))), 'in the order of its followers on the ledger (ledgerorder.js)');
  });

  await test('an entry that is no app and has no part of the menu leads to the note born with its name, whatever both are called now', async () => {
    const row = (id, handle, born, app, value = null) => ({ id, handle, name: handle, cover: '', about: '', value, born, members: false, gated: false, app });
    const rows = [row(5, 'tasks', 'tasks', true), row(6, 'Info', 'about', false), row(7, 'MyProfile', 'myprofile', false, 'profile'), row(8, 'Nothing', 'nothing', false)], looked = [];
    const list = await menu.list(async (sql, params) => /min\(u\.id\)/.test(sql) || /AS live/.test(sql) ? params[0].map(h => ({ id: h.replace('@', '') === 'leftmenu' ? 77 : 78, born: h.replace('@', ''), live: true }))
      : /min\(bc\.post_in\)/.test(sql) ? (looked.push(...params[0]), [{ line: '#about', id: 900 }, { line: '#tasks', id: 901 }]) : /SELECT id, hashtag FROM mench\.posts/.test(sql) ? [{ id: 900, hashtag: 'AboutMench' }] : rows);
    assert.deepStrictEqual(list.map(e => [e.handle, e.note]), [['tasks', ''], ['Info', 'AboutMench'], ['MyProfile', ''], ['Nothing', '']]);
    assert.deepStrictEqual(looked, ['#about', '#nothing'], 'a note that has the name of an app, or of the part that stands for the profile, changes nothing');
  });

  await test('one place holds a menu: what stands under it, in order, and nothing else; the closest one counts, whole', async () => {
    const L = ledger(), m = make(L, { open: { own: [MAYA.id] } });
    assert.deepStrictEqual([await mine(m, GENIE, MAYA), (await m.ofSite(GENIE)).list], ['everyone', undefined], 'with nothing said it is everyone\'s');
    await put(m, HIM, GENIE, 'site', ['@Messages', '@Listings', '@Search']); assert.deepStrictEqual(names((await m.ofSite(GENIE)).list), ['Messages', 'Listings', 'Search']); assert.strictEqual((await m.ofSite(CIRCLE)).list, undefined, 'another site has it too');
    // what a site or a member follows or blocks no longer has a say in it (12 of his was on every site that way)
    L.S.links.push({ id: 8001, type: FOLLOW, user_in: 16, user_out: GENIE.id }, { id: 8002, type: 3484679, user_in: 1, user_out: GENIE.id }, { id: 8003, type: FOLLOW, user_in: 16, user_out: MAYA.id }); assert.deepStrictEqual(names((await m.ofSite(GENIE)).list), ['Messages', 'Listings', 'Search']); assert.strictEqual(await mine(m, GENIE, MAYA), 'site');
    await put(m, HIM, GENIE, 'team', ['@Tasks', '@Calendar'], { team: 'Cleaners' }); assert.deepStrictEqual(await mine(m, GENIE, MAYA), ['Tasks', 'Calendar']); await put(m, MAYA, GENIE, 'own', ['@Calendar']); assert.deepStrictEqual([await mine(m, GENIE, MAYA), await mine(m, CIRCLE, MAYA)], [['Calendar'], 'everyone'], 'her own, on that site alone');
    // Reset goes back one step at a time
    await m.save(GENIE, MAYA, { of: 'own', reset: true }); assert.deepStrictEqual(await mine(m, GENIE, MAYA), ['Tasks', 'Calendar']); await m.save(GENIE, HIM, { of: 'team', team: 'Cleaners', reset: true }); assert.strictEqual(await mine(m, GENIE, MAYA), 'site'); await m.save(GENIE, HIM, { of: 'site', reset: true }); assert.strictEqual(await mine(m, GENIE, MAYA), 'everyone');
    assert.strictEqual([...L.S.users.values()].filter(u => / Left Menu$/.test(u.name)).length, 3, 'an emptied menu keeps its source for the next time'); assert.strictEqual((await make(L).ofMine(GENIE, MAYA)).from, 'everyone');
  });

  await test('a team\'s menu: whoever is in it has it, those in the teams under it too, of several all, and who runs one keeps theirs with its entries after', async () => {
    const L = ledger(), m = make(L); await put(m, HIM, GENIE, 'site', ['@Messages', '@Tasks', '@Listings', '@Search']); await put(m, HIM, GENIE, 'team', ['@Tasks', '@Calendar'], { team: 'Cleaners' });
    assert.deepStrictEqual([await mine(m, GENIE, MAYA), await mine(m, GENIE, PRIYA), await mine(m, GENIE, LENA)], [['Tasks', 'Calendar'], ['Tasks', 'Calendar'], 'site'], 'Maya cleans, Priya is in a team under the cleaners, Lena in neither');
    assert.deepStrictEqual(await mine(m, GENIE, OMAR), ['Messages', 'Tasks', 'Listings', 'Search', 'Calendar'], 'who runs the cleaners keeps the site\'s menu, and what theirs adds comes after');
    await put(m, HIM, GENIE, 'team', ['@Messages', '@Tasks'], { team: 'Desk' }); assert.deepStrictEqual(await mine(m, GENIE, TOMAS), ['Tasks', 'Calendar', 'Messages'], 'in two teams: both, joined, the first team\'s on top, nothing twice');
    await put(m, HIM, GENIE, 'team', ['@Search'], { team: 'Crew' }); assert.deepStrictEqual([await mine(m, GENIE, MAYA), await mine(m, GENIE, LENA)], [['Tasks', 'Calendar'], ['Search', 'Messages', 'Tasks']], 'of a team and the one above it, the one under counts; and Lena, who runs the desk, has the crew\'s and the desk\'s after it');
    await put(m, HIM, GENIE, 'team', ['@Calendar'], { team: 'Night' }); assert.deepStrictEqual(await mine(m, GENIE, PRIYA), ['Calendar']);
    // the team follows its menu, and does not hold it: a menu is nobody in the team
    const [t] = [...L.S.users.values()].filter(u => u.name === 'Cleaners talktogenie.ai Left Menu'); assert.ok(L.S.links.some(l => l.type === FOLLOW && l.user_in === t.id && l.user_out === 61) && !L.S.links.some(l => l.user_in === 61 && l.user_out === t.id));
  });

  await test('widgets: each is as the closest menu that names it has it, and one no menu names as everyone has it', async () => {
    const L = ledger(), m = make(L, { open: { own: [MAYA.id] } }), on = async (me, site = GENIE) => (await m.widgetsOf(site, me)).filter(w => w.on).map(w => w.handle);
    assert.deepStrictEqual(await on(MAYA), ['AIChats', 'RecentlyCreated'], 'Who to Follow is off until a site turns it on'); assert.strictEqual((await m.ofSite(GENIE)).foot, undefined);
    const all = (...l) => ['AIChats', 'RecentlyCreated', 'WhoToFollow', 'TrendingPosts'].sort((a, b) => (l.includes(b) ? 1 : 0) - (l.includes(a) ? 1 : 0) || l.indexOf(a) - l.indexOf(b)).map(h => [h, l.includes(h)]);
    await m.save(GENIE, HIM, { of: 'site', items: ['@Search', '@Tasks', '@Messages', '@Saved', '@Apps'], widgets: all('WhoToFollow', 'AIChats') }); assert.deepStrictEqual([await on(MAYA), (await m.ofSite(GENIE)).foot], [['WhoToFollow', 'AIChats'], true]);
    assert.deepStrictEqual([(await m.ofSite(GENIE)).list, L.S.chains.filter(c => c.type === INCLUDE && c.num && c.num < 1000).length], [undefined, 0], 'the entries were as everyone\'s, so none is written, and the site goes on having what is added to everyone\'s');
    await m.save(GENIE, MAYA, { of: 'own', items: ['@Search', '@Tasks', '@Messages', '@Saved', '@Apps'], widgets: all('TrendingPosts', 'WhoToFollow') }); assert.deepStrictEqual([await on(MAYA), await on(PRIYA), (await m.ofMine(GENIE, MAYA)).from], [['TrendingPosts', 'WhoToFollow'], ['WhoToFollow', 'AIChats'], 'everyone']);
  });

  await test('saving writes only what differs: a source of its own the first time, then what moved, what is new and what is gone', async () => {
    const L = ledger(), m = make(L), C = L.S.chains, wrote = async f => { const n = C.length; await f(); return C.slice(n); };
    let w = await wrote(() => put(m, HIM, GENIE, 'site', ['@Listings', '@Search', '@Tasks'])); const id = w[0].id;
    assert.deepStrictEqual([w[0].type, w[0].by, w[0].domain, w[0].value.split('\n').slice(0, 3)], [USER, HIM.id, GENIE.id, ['@TalkToGenieDefaultLeftMenu', 'far fa-bars', 'Talk To Genie Default Left Menu']]);
    assert.deepStrictEqual(w.slice(1).map(c => [c.user_in, c.user_out, c.num]), [[102, id, null], [GENIE.id, id, null], [id, 6, 1], [id, 1, 2], [id, 2, 3]]);
    assert.strictEqual((await wrote(() => put(m, HIM, GENIE, 'site', ['@Listings', '@Search', '@Tasks']))).length, 0, 'the same again wrote something');
    w = await wrote(() => put(m, HIM, GENIE, 'site', ['@Listings', '@Tasks', '@Calendar'])); assert.deepStrictEqual(w.map(c => [c.type, c.user_out, c.num, !!c.voids]), [[INCLUDE, 2, 2, true], [INCLUDE, 16, 3, false], [VOID, null, null, true]]);
    // a person, a team or a note among the apps
    const m2 = make(L, { notes: { 500: { tag: 'HouseRules', open: true }, 501: { tag: 'PayNote', open: false } } }); w = await wrote(() => put(m2, HIM, GENIE, 'site', ['@Listings', '#HouseRules', '@Tasks', '@Maya'])); assert.deepStrictEqual(w.map(c => [c.type, c.user_out || c.post_out, c.num, c.value]).slice(0, 3), [[PIN, 500, 2, null], [INCLUDE, 2, 3, null], [INCLUDE, 9, 4, 'pin']]);
    assert.deepStrictEqual((await m2.ofSite(GENIE)).list.map(x => [x.name, x.href, x.pin]), [['Listings', '/listings', undefined], ['#HouseRules', '/HouseRules', 'post'], ['Tasks', '/tasks', undefined], ['Maya', '/@Maya', 'user']]);
    assert.match(await says(() => put(m2, HIM, GENIE, 'site', ['@Listings', '#PayNote'])), /not open to everyone/); await put(m2, HIM, GENIE, 'team', ['@Listings', '#PayNote'], { team: 'Desk' }); assert.deepStrictEqual((await m2.ofMine(GENIE, TOMAS)).list.map(x => x.name), ['Listings', '#PayNote'], 'a team\'s may hold it: whoever may not open it is not shown it');
  });

  await test('who is shown an entry: a visitor none kept for members, and only an administrator one that sits under a superpower', async () => {
    const L = ledger(), m = make(L); await put(m, HIM, GENIE, 'site', ['@Search', '@Saved', '@Credentials', '@Tasks']);
    const as = async who => names((await m.seen(GENIE, HIM, { of: 'site', as: who, items: ['@Search', '@Saved', '@Credentials', '@Tasks'] })).list);
    assert.deepStrictEqual([await as('visitor'), await as('member'), await as('@Shervin')], [['Search', 'Tasks'], ['Search', 'Saved', 'Tasks'], ['Search', 'Saved', 'Credentials', 'Tasks']]);
    assert.deepStrictEqual((await m.ofSite(GENIE)).list.map(x => [x.name, !!x.members, !!x.gated]), [['Search', false, false], ['Saved', true, false], ['Credentials', false, true], ['Tasks', false, false]], 'the site\'s own list says which, and the page leaves them out');
  });

  await test('"See it as" says the menu before it is saved, and why; and writes nothing', async () => {
    const L = ledger(), m = make(L, { open: { team: [OMAR.id] } }), n = () => L.S.chains.length; await put(m, HIM, GENIE, 'team', ['@Tasks'], { team: 'Desk' }); const before = n();
    const see = async (me, as, body = { of: 'team', team: 'Cleaners', items: ['@Calendar', '@Tasks'] }) => { const r = await m.seen(GENIE, me, { ...body, as }); return [r.from, names(r.list), r.given, r.added]; };
    assert.deepStrictEqual(await see(HIM, 'team:Night'), ['team', ['Calendar', 'Tasks'], ['Cleaners'], []]); assert.deepStrictEqual(await see(HIM, '@Tomas'), ['team', ['Calendar', 'Tasks'], ['Cleaners', 'Desk'], []]);
    assert.deepStrictEqual((await see(HIM, '@Omar')).slice(1), [['Search', 'Tasks', 'Messages', 'Saved', 'Apps', 'Calendar'], [], ['Cleaners']]); assert.strictEqual((await see(HIM, 'visitor'))[0], 'everyone');
    assert.strictEqual((await see(OMAR, '@Maya'))[0], 'team'); assert.match(await says(() => see(OMAR, '@Shervin')), /not yours to look at/); assert.strictEqual(n(), before);
  });

  await test('who may change a menu: Ideation any; anyone else by an open step, and only what is theirs', async () => {
    const L = ledger(), shut = make(L), no = /not yours to change/;
    for (const of of ['own', 'site', 'team']) assert.match(await says(() => put(shut, OMAR, GENIE, of, ['@Tasks'], { team: 'Cleaners' })), no, of); assert.deepStrictEqual((await shut.ofMine(GENIE, OMAR)).may, { own: undefined, pins: undefined, any: undefined }); assert.match(await says(() => shut.open(GENIE, null, {})), /Sign in/); assert.match(await says(() => shut.open(GENIE, { ...HIM, viaKey: 1 }, {})), /Sign in/, 'an API key changes no menu');
    const m = make(L, { open: { team: [OMAR.id], site: [OMAR.id, LENA.id], own: [MAYA.id] }, runs: { [OMAR.id]: [GENIE.id] } });
    await put(m, OMAR, GENIE, 'team', ['@Tasks'], { team: 'Night' }); assert.match(await says(() => put(m, OMAR, GENIE, 'team', ['@Tasks'], { team: 'Desk' })), /^$/, 'he runs the crew, so the desk under it'); assert.match(await says(() => put(m, LENA, GENIE, 'team', ['@Tasks'], { team: 'Desk' })), no, 'the team step is not open to her');
    await put(m, OMAR, GENIE, 'site', ['@Tasks', '@Search']); assert.match(await says(() => put(m, OMAR, CIRCLE, 'site', ['@Tasks'])), no, 'a site he does not run'); assert.match(await says(() => put(m, LENA, GENIE, 'site', ['@Tasks'])), no, 'the step is open to her, and she does not run it');
    assert.match(await says(() => put(m, MAYA, GENIE, 'own', ['@Tasks', '@Omar'])), /not open to you/, 'pins are a step of their own');
  });

  await test('an app only administrators open: nobody else puts one in, and one that is there stays where it is', async () => {
    const L = ledger(), m = make(L, { open: { team: [OMAR.id] } }); assert.match(await says(() => put(m, OMAR, GENIE, 'team', ['@Tasks', '@Credentials'], { team: 'Cleaners' })), /not an app you can put/); await put(m, HIM, GENIE, 'team', ['@Tasks', '@Credentials', '@Search'], { team: 'Cleaners' });
    const w = await m.open(GENIE, OMAR, { of: 'team', team: 'Cleaners' }); assert.deepStrictEqual([w.list.map(x => [x.name, !!x.held]), w.apps.filter(a => a.gated).map(a => [a.name, a.held])], [[['Tasks', false], ['Credentials', true], ['Search', false]], [['Credentials', true]]]);
    await put(m, OMAR, GENIE, 'team', ['@Search', '@Calendar'], { team: 'Cleaners' }); assert.deepStrictEqual(names((await m.open(GENIE, HIM, { of: 'team', team: 'Cleaners' })).list), ['Search', 'Credentials', 'Calendar']); assert.deepStrictEqual(await mine(m, GENIE, MAYA), ['Search', 'Calendar']);
  });

  await test('what the window is told: every app once, one hidden from Apps only where a menu has it, and where Reset goes', async () => {
    const L = ledger(), m = make(L); let w = await m.open(GENIE, HIM, { of: 'site' }); assert.deepStrictEqual([w.back.from, w.saved, names(w.list), names(w.apps).includes('Loops')], ['everyone', undefined, ['Search', 'Tasks', 'Messages', 'Saved', 'Apps'], false]);
    L.append({ type: USER, by: 7, value: '@XDefault\n\nX Default Left Menu\n' }); const id = L.S.next; for (const [a, b, num] of [[102, id], [GENIE.id, id], [id, 18, 1], [id, 1, 2]]) L.append({ type: INCLUDE, user_in: a, user_out: b, num }); w = await m.open(GENIE, HIM, { of: 'site' }); assert.deepStrictEqual([names(w.list), w.apps.find(a => a.name === 'Loops').hidden, w.saved], [['Loops', 'Search'], true, true]);
    await put(m, HIM, GENIE, 'team', ['@Tasks'], { team: 'Cleaners' }); assert.deepStrictEqual([(await m.open(GENIE, HIM, { of: 'team', team: 'Night' })).back.team, (await m.open(GENIE, HIM, { of: 'team', team: 'Desk' })).back.from], ['Cleaners', 'site']);
    assert.deepStrictEqual((await m.open(GENIE, HIM, { of: 'site' })).may.teams.map(t => [t.name, t.deep, !!t.has]), [['Crew', 0, false], ['Cleaners', 1, true], ['Night', 2, false], ['Desk', 1, false]]);
    assert.match(await says(() => put(m, HIM, GENIE, 'site', [])), /at least one/); assert.match(await says(() => put(m, HIM, GENIE, 'site', ['@Tasks', '@tasks'])), /twice/); assert.match(await says(() => put(m, HIM, GENIE, 'site', ['@Nobody'])), /not a source/);
  });

  await test('what a member pinned stands among the entries of a menu of their own, and after any other', async () => {
    const L = ledger(), m = make(L); await put(m, HIM, GENIE, 'own', ['@Tasks', '@Maya', '@Search']); assert.deepStrictEqual((await m.ofMine(GENIE, HIM)).list.map(x => x.name), ['Tasks', 'Maya', 'Search']);
    await m.save(GENIE, HIM, { of: 'own', reset: true }); const r = await m.ofMine(GENIE, HIM); assert.deepStrictEqual([r.from, r.list, names(r.pins)], ['everyone', undefined, ['Maya']], 'Reset keeps the pins');
  });

  await test('a site\'s first menu is what its preview shows, and a copy of a site has a menu of its own that says the same', async () => {
    const L = ledger(), m = make(L); assert.deepStrictEqual(names(await m.first([6, 16])), ['Search', 'Tasks', 'Messages', 'Saved', 'Listings', 'Calendar', 'Apps'], 'what its kind adds stands before Apps');
    await m.begin(L.q, { domain: 1, by: 7, site: GENIE, add: [6, 16] }); assert.deepStrictEqual(names((await m.ofSite(GENIE)).list), ['Search', 'Tasks', 'Messages', 'Saved', 'Listings', 'Calendar', 'Apps']); assert.strictEqual(await m.begin(L.q, { domain: 1, by: 7, site: CIRCLE, add: [] }), 0, 'with nothing added it has everyone\'s');
    const n = L.S.chains.length; await menu.copy(L.q, { domain: 1, by: 7, from: GENIE.id, to: CIRCLE, freeHandle }); assert.deepStrictEqual([names((await m.ofSite(CIRCLE)).list), L.S.chains.length - n], [['Search', 'Tasks', 'Messages', 'Saved', 'Listings', 'Calendar', 'Apps'], 10]); await put(m, HIM, CIRCLE, 'site', ['@Tasks']); assert.strictEqual((await m.ofSite(GENIE)).list.length, 7, 'changing the copy\'s changed the original\'s');
    assert.strictEqual((await menu.sources(L.q)).size, 2);
  });

  await test('the steps: each is closed until someone is placed under it, and a block under it leaves out', async () => {
    const ID = { sitemenuaccess: 800, ownmenuaccess: 801, pinmenuaccess: 802, teammenuaccess: 803 }, SITE = 500, OFF = 31, HUMANS = 900, OM = 7, MA = 8, TEAM = 60, stand = { [OM]: [TEAM, SITE], [MA]: [SITE] }; let rows = [], asked = 0;
    const q = async (sql, p) => { asked++; if (/AS born, c\.id/.test(sql)) return p[0].map(h => h.slice(1)).filter(h => ID[h]).map(h => ({ id: ID[h], born: h, live: true })); if (/l\.user_in = ANY/.test(sql)) return rows; throw new Error('a question this test does not expect: ' + sql.slice(0, 80)); };
    const at = list => { rows = list.map(([step, who, off]) => ({ user_in: ID[step], user_out: who, type: off ? OFF : INCLUDE })); return menu.access({ q, block: OFF, everyone: HUMANS, stands: async id => stand[id] || [], human: async id => id === MA }); };
    const every = async a => Promise.all(['site', 'own', 'pins', 'team'].map(s => a.open(s, SITE, { id: OM })));
    assert.deepStrictEqual(await every(at([])), [false, false, false, false], 'a step with nobody under it is open'); assert.deepStrictEqual(await every(at([['ownmenuaccess', OM]])), [false, true, false, false], 'one step opened another, or did not open'); assert.deepStrictEqual(await every(at([['teammenuaccess', TEAM]])), [false, false, false, true]);
    assert.strictEqual(await at([['ownmenuaccess', TEAM]]).open('own', SITE, { id: MA }), false, 'a team under a step opened it to somebody who is not in it');
    assert.deepStrictEqual([await at([['sitemenuaccess', SITE]]).open('site', SITE, { id: OM }), await at([['sitemenuaccess', SITE]]).open('site', 999, { id: 4 })], [true, false], 'a site under a step opens it there, and nowhere else');
    assert.deepStrictEqual([await at([['ownmenuaccess', HUMANS]]).open('own', SITE, { id: MA }), await at([['ownmenuaccess', HUMANS]]).open('own', SITE, { id: OM })], [true, false], 'Active Humans is every active human, and nobody else');
    assert.strictEqual(await at([['ownmenuaccess', TEAM], ['ownmenuaccess', OM, true]]).open('own', SITE, { id: OM }), false, 'somebody blocked under a step still has it'); assert.strictEqual(await at([['ownmenuaccess', OM]]).open('own', SITE, { id: OM, viaKey: 1 }), false, 'an API key changed a menu');
    // read once and kept, whoever asks: while every step is closed, a member costs no question
    const memory = require('./memory'), tray = require('./tray'); memory.use(memory({ q })); asked = 0; rows = [];
    try { const one = menu.access({ q, block: OFF, everyone: HUMANS, stands: async () => { throw new Error('asked of a member while the step is closed'); } }); for (let i = 0; i < 9; i++) await one.open('own', SITE, { id: i + 1 }); assert.ok(asked <= 2, asked + ' questions for nine members of a closed step'); } finally { memory.use(null); }
    // and the code opens none by itself
    for (const h of Object.values(menu.ACCESS)) assert.ok(!tray.links.some(l => l[0] === h) && !tray.sources.some(u => (u.under || []).some(x => x[0] === h)), 'the tray places somebody under ' + h);
  });

  console.log(process.exitCode ? 'leftmenu: some tests FAILED' : 'leftmenu: all ' + passed + ' tests passed');
})();
