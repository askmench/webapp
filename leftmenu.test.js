// Tests for leftmenu.js: what the ledger is asked to hold for the left menu, what a link's value says, and how the list is read. Run: node leftmenu.test.js
// (The menu itself, in a browser against a ledger, is checked apart.)
'use strict';
const assert = require('assert');
const menu = require('./leftmenu');

let passed = 0;
const test = async (name, fn) => { try { await fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n  ' + e.message); process.exitCode = 1; } };
const NONE = { site: false, follow: false, nobar: false, profile: false, button: false, visitor: false, admin: false, fold: false, foot: false };

(async () => {
  await test('what a link says: whose menu an entry is in, and which part of the menu it is', async () => {
    assert.deepStrictEqual(menu.says(''), NONE);
    assert.deepStrictEqual(menu.says(null), NONE);
    assert.deepStrictEqual(menu.says('follow'), { ...NONE, follow: true });
    assert.deepStrictEqual(menu.says('No Bar'), { ...NONE, nobar: true });
    assert.deepStrictEqual(menu.says(' button ,  visitor '), { ...NONE, button: true, visitor: true });
    assert.deepStrictEqual(menu.says('button, admin'), { ...NONE, button: true, admin: true });
    assert.deepStrictEqual(menu.says('profile'), { ...NONE, profile: true });
    assert.deepStrictEqual(menu.says('fold'), { ...NONE, fold: true });
    assert.deepStrictEqual(menu.says('foot\nfollow'), { ...NONE, foot: true, follow: true });
  });

  await test('a word that is none of these is not read, and nothing a value holds is run', async () => {
    for (const v of ['everyone', 'hidden', 'follow me', 'buttons', '__proto__', 'constructor', 'toString', '<b>', 'enc:1:abcdef']) assert.deepStrictEqual(menu.says(v), NONE, v);
  });

  // a ledger that holds every entity the menu names by id, and the list of the interface
  const q = have => async (sql, params) => /FROM mench\.entities WHERE id = ANY/.test(sql) ? params[0].filter(id => have.includes(id)).map(id => ({ id })) : /min\(u\.id\)/.test(sql) ? params[0].filter(h => have.includes(h)).map(h => ({ id: 900, born: h })) : [];

  await test('the list as the ledger holds it: in its order, each entry once, with what its link says and who can open it', async () => {
    const rows = [{ id: 5, handle: 'Search', name: 'Search', cover: 'far fa-search', about: 'Find', value: null, born: 'search', members: false, gated: false, app: true },
      { id: 6, handle: 'Keepsakes', name: '', cover: '', about: '', value: 'No bar', born: 'saved', members: true, gated: false, app: true },
      { id: 5, handle: 'Search', name: 'Search', cover: '', about: '', value: 'follow', born: 'search', members: false, gated: false, app: true },
      { id: 7, handle: 'Connectors', name: 'Connectors', cover: '🔌', about: '', value: 'follow', born: 'pmsimporter', members: true, gated: true, app: true }];
    const asked = [];
    const list = await menu.list(async (sql, params) => { asked.push(sql); return /min\(u\.id\)/.test(sql) ? params[0].map(h => ({ id: h === 'leftmenu' ? 77 : 78, born: h })) : rows; });
    assert.deepStrictEqual(list.map(e => [e.id, e.born, e.handle, e.name, e.members, e.gated]), [[5, 'search', 'Search', 'Search', false, ''], [6, 'saved', 'Keepsakes', 'Keepsakes', true, ''], [7, 'pmsimporter', 'Connectors', 'Connectors', true, 'pmsimporter']]);
    assert.deepStrictEqual([list[0].says, list[1].says.nobar, list[2].says.follow], [NONE, true, true]);
    assert.ok(asked.some(s => s.includes('ORDER BY ' + require('./ledgerorder').UNDER('l'))), 'in the order of its followers on the ledger (ledgerorder.js)');
    assert.deepStrictEqual(await menu.list(async () => []), [], 'a ledger without the list has no menu of its own');
    // the menu a new site begins with: everyone's entries and those it follows, as the list has them, then what it follows beyond the list, without what it leaves out
    const E = (id, value) => ({ id, name: 'e' + id, says: menu.says(value) }), entries = [E(1, ''), E(2, 'follow'), E(3, ''), E(4, 'site'), E(5, 'profile'), E(6, 'foot, site')];
    assert.deepStrictEqual(menu.madeOf(entries, []).map(e => e.id), [1, 3]); assert.deepStrictEqual(menu.madeOf(entries, [{ id: 9 }, { id: 4 }, { id: 2 }], [{ id: 3 }]).map(e => e.id), [1, 2, 4, 9]);
  });

  // A site's Default Left Menu, checked in its profile: read from the site's follows and blocks, and saved as follows and
  // blocks. A fake ledger: the list under @LeftMenu, the site's links, and what is written.
  const FOLLOW = 30, BLOCK = 31, VOID = 44395, SITE = 500;
  // `own`: the site's own order and widgets (siteDefault), { id, rows: [{ id, entity_out, num, value, born }] }, or none
  const ledger = (siteLinks, own = null) => {
    const wrote = [];
    const entries = [{ id: 5, handle: 'Search', name: 'Search', cover: '', about: '', value: null, born: 'search', members: false, gated: false, app: true },
      { id: 6, handle: 'saved', name: 'Saved', cover: '', about: '', value: 'no bar', born: 'saved', members: true, gated: false, app: true },
      { id: 8, handle: 'Loops', name: 'Loops', cover: '', about: '', value: 'follow', born: 'loops', members: true, gated: false, app: true },
      { id: 90, handle: 'MyProfile', name: 'My Profile', cover: '', about: '', value: 'profile', born: 'myprofile', members: false, gated: false, app: true }];
    const run = async (sql, params) => {
      if (/AS born, c\.id, u\.id IS NOT NULL AS live/.test(sql)) return params[0].map(h => ({ id: h === '@leftmenu' ? 77 : 78, born: h.slice(1), live: true }));
      if (/FROM mench\.links l JOIN mench\.entities u ON u\.id = l\.entity_out WHERE l\.entity_in = \$1/.test(sql)) return entries;
      if (/SELECT l\.id, l\.type, l\.entity_in FROM mench\.links l WHERE l\.entity_out = \$1/.test(sql)) { assert.strictEqual(params[0], SITE); return siteLinks.filter(l => params[1].includes(l.type) && params[2].includes(l.entity_in)); }
      if (/coalesce\(max\(num\), 0\) AS n/.test(sql)) return [{ n: 4 }];
      if (/JOIN mench\.links k ON k\.entity_in = \$1/.test(sql)) { assert.deepStrictEqual(params.slice(1), [SITE, 4230]); return own ? [{ id: own.id, handle: 'TalkToGenieDefaultLeftMenu', name: 'Talk To Genie Default Left Menu' }] : []; }
      if (/AS born FROM mench\.links l JOIN mench\.entities u ON u\.id = l\.entity_out\s+WHERE l\.entity_in = \$1/.test(sql)) { assert.strictEqual(params[0], own.id); return own.rows; }
      if (/p_num => \$6, p_value => \$7, p_voids => \$8\) AS id/.test(sql)) { wrote.push({ type: params[2], under: params[3], what: params[4], num: params[5], value: params[6], voids: params[7] }); return [{ id: 9000 + wrote.length }]; }
      if (/p_voids => x\.id/.test(sql)) { wrote.push({ voids: params[3].slice(), type: params[2], by: params[1] }); return [{ count: params[3].length }]; }
      if (/mench\.append/.test(sql)) { wrote.push({ type: params[2], app: params[3], site: params[4], num: params[5], by: params[1], domain: params[0] }); return [{}]; }
      throw new Error('a question this test does not expect: ' + sql.slice(0, 80));
    };
    return { run, wrote };
  };
  const offered = [5, 6, 8, 9, 10, 11].map(id => ({ id, born: 'a' + id, handle: { 5: 'Search', 6: 'saved', 8: 'Loops', 9: 'Listings', 10: 'Payroll', 11: 'Credentials' }[id], name: { 5: 'Search', 6: 'Saved', 8: 'Loops', 9: 'Listings', 10: 'Payroll', 11: 'Credentials' }[id], cover: '', about: '' }));
  // the site blocks Saved, follows Payroll then Listings
  const links = [{ id: 100, type: BLOCK, entity_in: 6 }, { id: 101, type: FOLLOW, entity_in: 10 }, { id: 102, type: FOLLOW, entity_in: 9 }];

  const VIEWS = new Set(['search', 'loops', 'history', 'tasks', 'payroll', 'home']), view = b => VIEWS.has(b);
  await test('what can be put in a menu is an app with a view: a connector, a skill or a loop alone is offered to nobody, wherever the ledger or the App Store lists it', () => {
    const entry = (id, born, value = '', gated = '') => ({ id, born, handle: born.toUpperCase(), name: born, cover: '', about: '', says: menu.says(value), gated }), app = (id, born, more) => ({ id, born, handle: born, name: born, cover: '', href: '/apps/@' + born, status: 'live', ...more });
    const of = (entries, apps, may = () => false) => menu.offered(entries, apps, { view, may }).map(a => a.born + ' ' + a.href);
    assert.deepStrictEqual(of([entry(1, 'search'), entry(2, 'guesty'), entry(3, 'loops', 'follow'), entry(4, 'myprofile', 'profile'), entry(5, 'newidea', 'button')], []), ['search /search', 'loops /loops'], 'placed under @LeftMenu, a connector is no entry of it');
    assert.deepStrictEqual(of([entry(1, 'search')], [app(1, 'search'), app(6, 'tasks', { featured: 2 }), app(7, 'guesty'), app(130000, ''), app(9, 'payroll', { hidden: true }), app(10, 'home')]), ['search /search', 'tasks /tasks', 'home /'], 'an app of the App Store with an address is not yet one with a view, and an entry leads to the view itself');
    assert.deepStrictEqual([of([entry(3, 'history', 'follow', 'history')], []), of([entry(3, 'history', 'follow', 'history')], [], b => b === 'history'), of([entry(3, 'history', '', 'history')], [])], [[], ['history /history'], ['history /history']], 'one had by following, under a superpower, is for whoever may open it');
  });
  await test('an app with no view cannot be pinned as the entity or the intent it is: a connector, a skill, a loop; whatever is no app can', async () => {
    const BORNS = { connectorgroups: 40, skill: 60, skills: 61, loops: 62 }, UNDER = { 6287: [[21, 'payroll'], [24, 'licenses']], 40: [[41, 'pmsconnectors']], 41: [[31, 'guesty'], [21, 'payroll']] }, REFS = [[901, 60, null], [902, 61, null], [903, 62, '0 9 * * *'], [904, 62, null], [905, 70, null]];
    const q = async (sql, args) => /min\(u\.id\)|split_part/.test(sql) && typeof args[0][0] === 'string' ? args[0].map(h => h.replace('@', '').toLowerCase()).filter(h => BORNS[h]).map(h => ({ id: BORNS[h], born: h, live: true }))
      : /l\.entity_out FROM mench\.links l WHERE l\.entity_in = ANY/.test(sql) ? args[0].flatMap(id => UNDER[id] || []).map(([id, born]) => ({ id: String(id), born }))
        : /DISTINCT l\.intent_in AS id/.test(sql) ? REFS.filter(([p, u, v]) => args[0].includes(p) && (args[2].includes(u) || (u === args[3] && v))).map(([p]) => ({ id: String(p) })) : [];
    assert.deepStrictEqual([...await menu.viewless(q, 'entity', ['21', 24, 31, 5, 41], view)], [24, 31], 'an app that is a connector and has a view can; a person and a list are no apps');
    assert.deepStrictEqual([...await menu.viewless(q, 'intent', ['901', 902, 903, 904, 905], view)], [901, 902, 903], 'an intent that only speaks of @Loops is no loop'); assert.deepStrictEqual([...await menu.viewless(q, 'intent', [], view)], []);
  });
  await test('a site\'s Default Left Menu: what its menu shows is checked, in the order the menu draws it, the rest after it A to Z', async () => {
    const { run } = ledger(links);
    const got = await menu.checklist(run, SITE, offered, { follow: FOLLOW, block: BLOCK });
    assert.deepStrictEqual(got.map(o => [o.name, o.on]), [['Search', true], ['Payroll', true], ['Listings', true], ['Credentials', false], ['Loops', false], ['Saved', false]]);
    assert.deepStrictEqual(got.find(o => o.name === 'Saved'), { ...got.find(o => o.name === 'Saved'), everyone: true, blocks: ['100'], follows: [] }, 'an entry of everyone\'s menu, left out by a block');
    assert.strictEqual(got.find(o => o.name === 'Loops').everyone, false, 'an entry had by following is not everyone\'s');
    assert.ok(!got.some(o => o.name === 'My Profile'), 'only the apps offered are listed');
  });

  await test('saving it writes only what changed: a follow, a block, or one voided, from the site\'s entity, by whoever saved', async () => {
    const { run, wrote } = ledger(links), opts = await menu.checklist(run, SITE, offered, { follow: FOLLOW, block: BLOCK });
    // checked now: Search, Saved, Loops, Listings. So Saved comes back (its block voided), Loops is followed, Payroll is followed no more
    const n = await menu.setChecklist(run, { domain: 1, by: 7, siteId: SITE, options: opts, want: new Set([5, 6, 8, 9]), follow: FOLLOW, block: BLOCK, voids: VOID });
    assert.deepStrictEqual(wrote.map(w => w.voids ? { ...w, voids: w.voids.slice().sort() } : w), [{ type: FOLLOW, app: 8, site: SITE, num: 5, by: 7, domain: 1 }, { voids: ['100', '101'], type: VOID, by: 7 }]);      // voided in the order of their ids, as the SQL writes them
    assert.strictEqual(n, 3);
    // Search taken out of the site's menu: it is everyone's, so the site blocks it; Credentials checked: followed
    const two = ledger(links), opts2 = await menu.checklist(two.run, SITE, offered, { follow: FOLLOW, block: BLOCK });
    await menu.setChecklist(two.run, { domain: 1, by: 7, siteId: SITE, options: opts2, want: new Set([9, 10, 11]), follow: FOLLOW, block: BLOCK, voids: VOID });
    assert.deepStrictEqual(two.wrote.map(w => w.voids ? 'void ' + w.voids : (w.type === BLOCK ? 'block ' : 'follow ') + w.app), ['block 5', 'follow 11']);
    // nothing changed, nothing written
    const three = ledger(links), opts3 = await menu.checklist(three.run, SITE, offered, { follow: FOLLOW, block: BLOCK });
    assert.strictEqual(await menu.setChecklist(three.run, { domain: 1, by: 7, siteId: SITE, options: opts3, want: new Set(opts3.filter(o => o.on).map(o => o.id)), follow: FOLLOW, block: BLOCK, voids: VOID }), 0);
    assert.deepStrictEqual(three.wrote, []);
  });

  // The site's own order and widgets
  const W = [{ id: 70, handle: 'AIChats', name: 'AI Chats', on: true }, { id: 71, handle: 'RecentlyCreated', name: 'Recently Created', on: true }, { id: 72, handle: 'TrendingPosts', name: 'Trending Intents', on: false }];
  await test('a site that put its menu in order: what it checked comes in that order, what it did not name after, as the menu draws it', async () => {
    const own = { id: 600, rows: [{ id: 201, entity_out: 9, num: 1, value: null, born: 'listings' }, { id: 202, entity_out: 5, num: 2, value: null, born: 'search' }, { id: 203, entity_out: 71, num: 1000, value: 'on', born: 'recentlycreated' }] };
    const { run } = ledger(links, own);
    const got = await menu.checklist(run, SITE, offered, { follow: FOLLOW, block: BLOCK });
    assert.deepStrictEqual(got.filter(o => o.on).map(o => o.name), ['Listings', 'Search', 'Payroll']);
    const d = await menu.siteDefault(run, SITE);
    assert.deepStrictEqual([d.entity.id, d.apps.map(a => [a.id, a.born, a.num]), [...d.widgets]], [600, [[9, 'listings', 1], [5, 'search', 2]], [[71, { on: true, num: 1000, link: '203' }]]]);
  });

  await test('an entity that an app opens stands under the site\'s menu as well, and is no app of it (pins.js)', async () => {
    const { run } = ledger(links, { id: 600, rows: [{ id: 201, entity_out: 9, num: 1, value: null, born: 'listings' }, { id: 202, entity_out: 40, num: 2, value: 'pin @45', born: 'crew' }] }), d = await menu.siteDefault(run, SITE);
    assert.deepStrictEqual([d.apps.map(x => x.id), d.widgets.size], [[9], 0]);
  });

  await test('the widgets as a site has them: its choice of on or off and its order, the rest as everyone has them', async () => {
    assert.deepStrictEqual(menu.siteWidgets(W, new Map()).map(w => [w.name, w.on, w.by]), [['AI Chats', true, 'default'], ['Recently Created', true, 'default'], ['Trending Intents', false, 'default']]);
    const kept = new Map([[72, { on: true, num: 1000 }], [70, { on: false, num: 1002 }]]);
    assert.deepStrictEqual(menu.siteWidgets(W, kept).map(w => [w.name, w.on, w.by]), [['Trending Intents', true, 'site'], ['Recently Created', true, 'default'], ['AI Chats', false, 'site']]);      // one it never placed keeps its place in everyone's list
  });

  await test('the first save of a site\'s order makes its own menu entity, as whoever saved, and places the apps and every widget under it', async () => {
    const { run, wrote } = ledger(links), opts = await menu.checklist(run, SITE, offered, { follow: FOLLOW, block: BLOCK });
    const named = [];
    const n = await menu.setChecklist(run, { domain: 1, by: 7, siteId: SITE, siteName: 'TalkToGenie.ai', options: opts, want: new Set([10, 5, 9]), order: [10, 5, 9], widgets: W, widgetsOn: [72, 70],
      follow: FOLLOW, block: BLOCK, voids: VOID, freeHandle: async (r, name) => { named.push(name); return 'TalkToGenieAIDefaultLeftMenu'; } });
    assert.deepStrictEqual(named, ['TalkToGenie.ai Default Left Menu']);
    const made = wrote.filter(w => 'what' in w);
    assert.strictEqual(made[0].type, 12274); assert.ok(/^@TalkToGenieAIDefaultLeftMenu\nfar fa-bars\nTalkToGenie\.ai Default Left Menu\n/.test(made[0].value));
    const id = 9000 + wrote.indexOf(made[0]) + 1;
    assert.deepStrictEqual(made.slice(1).map(w => [w.under, w.what, w.num, w.value]), [[78, id, null, null], [SITE, id, null, null],
      [id, 10, 1, null], [id, 5, 2, null], [id, 9, 3, null], [id, 72, 1000, 'on'], [id, 70, 1001, 'on'], [id, 71, 1002, 'off']]);
    assert.ok(!wrote.some(w => Array.isArray(w.voids)), 'the same apps as before: no follow or block changes, Saved stays left out');
    assert.ok(n >= made.length);
  });

  await test('saving it again writes only what moved: an app in a new place over its old link, one taken out voided, a widget turned', async () => {
    const own = { id: 600, rows: [{ id: 201, entity_out: 9, num: 1, value: null, born: 'listings' }, { id: 202, entity_out: 5, num: 2, value: null, born: 'search' }, { id: 203, entity_out: 10, num: 3, value: null, born: 'payroll' },
      { id: 301, entity_out: 70, num: 1000, value: 'on', born: 'aichats' }, { id: 302, entity_out: 71, num: 1001, value: 'on', born: 'recentlycreated' }, { id: 303, entity_out: 72, num: 1002, value: 'off', born: 'trendingposts' }] };
    const { run, wrote } = ledger(links, own), opts = await menu.checklist(run, SITE, offered, { follow: FOLLOW, block: BLOCK });
    // Search first, then Listings; Payroll out; Recently Created off
    await menu.setChecklist(run, { domain: 1, by: 7, siteId: SITE, siteName: 'x', options: opts, want: new Set([5, 9]), order: [5, 9], widgets: W, widgetsOn: [70], follow: FOLLOW, block: BLOCK, voids: VOID, freeHandle: async () => { throw new Error('made again'); } });
    assert.deepStrictEqual(wrote.filter(w => 'what' in w).map(w => [w.what, w.num, w.value, w.voids]), [[5, 1, null, 202], [9, 2, null, 201], [71, 1001, 'off', 302]]);      // Trending Intents stays off where it was
    assert.deepStrictEqual(wrote.filter(w => w.voids && Array.isArray(w.voids)).map(w => w.voids.map(String).sort()), [['101'], ['203']], 'Payroll: no longer followed, and out of the order');
    // nothing moved: nothing written
    const same = ledger(links, own), o2 = await menu.checklist(same.run, SITE, offered, { follow: FOLLOW, block: BLOCK });
    assert.strictEqual(await menu.setChecklist(same.run, { domain: 1, by: 7, siteId: SITE, options: o2, want: new Set([9, 5, 10]), order: [9, 5, 10], widgets: W, widgetsOn: [70, 71], follow: FOLLOW, block: BLOCK, voids: VOID }), 0);
  });

  console.log(process.exitCode ? 'leftmenu: some tests FAILED' : 'leftmenu: all ' + passed + ' tests passed');
})();
