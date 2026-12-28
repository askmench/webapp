// Tests for leftmenu.carry.js, which goes with it once mench.com is carried: on a scratch PostgreSQL database named in MENCH_TEST_PG. Run: node leftmenu.carry.test.js
// What Mench is: https://mench.com/about
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path'), leftmenu = require('./leftmenu'), born = require('./born'), { carry } = require('./leftmenu.carry');
const { INCLUDE, FOLLOW, BLOCK, PIN, ENTITY, INTENT } = require('./ids'), N = Number, url = process.env.MENCH_TEST_PG;
if (!url) console.log('leftmenu.carry: set MENCH_TEST_PG to a scratch database to try it'); else (async () => {
  const { Pool } = require('pg'), pool = new Pool({ connectionString: url }), q = async (sql, args) => (await pool.query(sql, args)).rows, id = {};
  try {
    await q('DROP SCHEMA IF EXISTS mench CASCADE'); for (const f of ['schema.sql', 'first.sql']) await q(fs.readFileSync(path.join(__dirname, 'db', f), 'utf8'));
    const add = async (type, o = {}, by = ENTITY, site = ENTITY) => N((await q('SELECT mench.append($1, $2, $3, p_id => $4, p_entity_in => $5, p_entity_out => $6, p_intent_in => $7, p_num => $8, p_value => $9) AS id', [site, by, type, o.id ?? null, o.up ?? null, o.down ?? null, o.intent ?? null, o.num ?? null, o.says ?? null]))[0].id);
    const entity = async (h, o = {}, by) => (id[h] = await add(ENTITY, { says: '@' + h + '\n\n' + (o.name || h), id: o.id }, by)), under = (a, b, num = null, says = null, by = undefined) => add(INCLUDE, { up: id[a], down: id[b], num, says }, by);
    for (const [h, n] of [['Pin', PIN], ['Follow', FOLLOW], ['Block', BLOCK], ['MenuPin', 5771649]]) { await entity(h, { id: n }); await add(INCLUDE, { up: 32292, down: n }); }
    // as it was: words on the links of @LeftMenu, and a widget that is an app as well
    for (const h of ['LeftMenu', 'LeftMenuWidgets', 'SiteLeftMenus', 'PersonalLeftMenus', 'SiteKinds', 'AShop', 'Search', 'Tasks', 'Listings', 'saved', 'Notifications', 'MyProfile', 'NewIdea', 'login', 'NewSource', 'FoldMenu', 'WhoToFollow', 'AIChats', 'Crew', 'Documents', 'Financials', 'ann', 'bob']) await entity(h);
    let n = 0; for (const [h, says] of [['Search', null], ['Notifications', null], ['Tasks', 'no bar'], ['Listings', 'follow'], ['saved', 'follow'], ['MyProfile', 'profile'], ['NewIdea', 'button'], ['login', 'button, visitor'], ['NewSource', 'button, admin'], ['FoldMenu', 'fold'], ['WhoToFollow', 'foot, site'], ['AIChats', 'foot']]) await under('LeftMenu', h, ++n, says);
    await under('LeftMenuWidgets', 'AIChats', 1, 'on'); await under('LeftMenuWidgets', 'WhoToFollow', 2, 'on'); await under('LeftMenuWidgets', 'saved', 3); await under('SiteKinds', 'AShop', 1); await under('AShop', 'saved', 1, 'off');
    // Genie follows Listings, blocks Tasks, has an order of its own with About opened by Documents in it and Financials, which it does not follow, its Saved widget on; Plain has nothing of its own
    const about = await add(INTENT, { says: '#about\nAbout' }); for (const h of ['Genie', 'Plain']) await entity(h); await add(FOLLOW, { up: id.Listings, down: id.Genie }); await add(BLOCK, { up: id.Tasks, down: id.Genie });
    await entity('GenieMenu', { name: 'Genie Default Left Menu' }); await under('SiteLeftMenus', 'GenieMenu'); await under('Genie', 'GenieMenu'); await under('GenieMenu', 'Listings', 1); await under('GenieMenu', 'Search', 3); await under('GenieMenu', 'saved', 1000, 'on'); await under('GenieMenu', 'AIChats', 1001, 'off'); await under('GenieMenu', 'Crew', 4, 'pin @' + id.Documents); await under('GenieMenu', 'Financials', 5);
    await q(`SELECT mench.append($1, $1, ${PIN}, p_entity_in => $2, p_intent_out => $3, p_num => 2, p_value => $4)`, [ENTITY, id.GenieMenu, about, '@' + id.Documents]);
    // Ann may change menus: her own there has Tasks, Search, and one that is no app any more. Bob may not: his, with Search and Tasks, was not shown to him. Bob pinned the crew on Plain, where he has no menu yet
    for (const [h, by, apps] of [['AnnMenu', id.ann, ['Tasks', 'Notifications', 'Search']], ['BobMenu', id.bob, ['Search', 'Tasks']]]) { await entity(h, {}, by); await under('PersonalLeftMenus', h, null, null, by); await under('Genie', h, null, null, by); let i = 0; for (const a of apps) await under(h, a, ++i, null, by); }
    await add(5771649, { up: id.Crew, down: id.bob }, id.bob, id.Plain);

    const NEW = [...Object.values(leftmenu.FRAME), ...Object.values(leftmenu.MARKS), 'RecentlySaved', 'AISpend'], lay = async () => { for (const h of NEW) if (!id[h]) await entity(h); await under('LeftMenuWidgets', 'RecentlySaved', 3); await under('LeftMenuWidgets', 'AISpend', 4); };
    const apps = ['Search', 'Tasks', 'Listings', 'saved', 'Financials'], offer = async () => { const [all] = [new Set((await q(`SELECT entity_out FROM mench.links WHERE entity_in = $1 AND type = ${INCLUDE}`, [id.LeftMenu])).map(r => N(r.entity_out)))]; return apps.map(h => ({ id: id[h], everyone: all.has(id[h]) ? 1 : 0 })); };
    const sites = async () => ['Genie', 'Plain'].map(h => ({ id: id[h], name: h, handle: h, host: h.toLowerCase() + '.ai' })), log = [];
    const go = () => { born.forget(); return carry({ q, pool, by: ENTITY, lay, sites, offer, freeHandle: async (r, name) => name.replace(/\W/g, ''), boss: async who => who === id.ann, log: l => log.push(l) }); };
    // what stands under one, in its order, each with what its link says: names in place of numbers
    const names = () => Object.fromEntries(Object.entries(id).map(([h, i]) => [i, h])), of = async h => { const N$ = names(); return (await q(`SELECT coalesce(l.entity_out, l.intent_out) AS x, l.entity_out IS NULL AS intent, l.type, l.num, l.value FROM mench.links l WHERE l.entity_in = $1 AND l.type IN (${INCLUDE}, ${PIN}) ORDER BY l.num NULLS LAST, l.id`, [typeof h === 'number' ? h : id[h]])).map(r => (N(r.type) === PIN ? 'pin ' : '') + (r.intent ? '#about' : N$[r.x]) + (r.value ? ' ' + r.value.replace(/@(\d+)/g, (m, x) => N$[x]) : '')); };

    assert.strictEqual(await go(), true); await entity('SpaceLeftMenus');      // (the server lays that one after it)
    assert.deepStrictEqual((await of('LeftMenu')).filter(x => !/^(MyProfile|NewIdea|login|NewSource|FoldMenu)/.test(x)), ['Search', 'Notifications', 'Tasks', 'AIChats'], 'the words are gone, and with them what was only there to be followed'); assert.deepStrictEqual(await Promise.all(Object.values(leftmenu.FRAME).map(of)), [['MyProfile'], ['NewIdea'], ['login'], ['NewSource'], ['FoldMenu']]);
    assert.deepStrictEqual((await of('LeftMenuWidgets')).sort(), ['AIChats', 'AISpend', 'RecentlySaved', 'WhoToFollow']); assert.deepStrictEqual(await of('AShop'), ['saved LeftMenuLeftOut'], 'and what a new site leaves out');
    // the menu Genie had, in one place: its order, what its two pins opened on, and its widgets, Who to Follow off since it did not follow it
    assert.deepStrictEqual(await of('GenieMenu'), ['Listings', 'pin #about Documents', 'Search', 'pin Crew Documents', 'Financials', 'RecentlySaved', 'AIChats LeftMenuLeftOut', 'WhoToFollow LeftMenuLeftOut'], 'what it blocked is not there');
    assert.deepStrictEqual((await of('SiteLeftMenus')).length, 1, 'a site with nothing of its own goes on with everyone\'s');
    // Ann's says what it changes of that; Bob goes on with the menu he had, and what he had added comes after it; and his pin stands under every menu of his, on Plain in one made for it
    assert.deepStrictEqual((await of('AnnMenu')).sort(), ['pin #about Documents LeftMenuLeftOut', 'pin Crew Documents LeftMenuLeftOut', 'pin Financials LeftMenuLeftOut', 'pin Listings LeftMenuLeftOut', 'pin Search', 'pin Tasks']); assert.deepStrictEqual(await of('BobMenu'), ['pin Tasks', 'pin Crew']);
    const own = await q(`SELECT u.id, u.creator, l.value FROM mench.links l JOIN mench.entities u ON u.id = l.entity_out WHERE l.entity_in = $1 AND l.type = ${INCLUDE} ORDER BY u.id`, [id.PersonalLeftMenus]);
    assert.deepStrictEqual(own.map(r => [N(r.creator), r.value]), [[id.ann, '@' + id.Genie], [id.bob, '@' + id.Genie], [id.bob, '@' + id.Plain]]); assert.deepStrictEqual(await of(N(own[2].id)), ['pin Crew']); assert.ok(!(await of('Genie')).some(x => /AnnMenu|BobMenu/.test(x)), 'a member\'s own is not among what the site has');
    assert.strictEqual((await q('SELECT 1 FROM mench.links WHERE type = 5771649')).length, 0);
    assert.deepStrictEqual((await q('SELECT DISTINCT l.creator, u.creator AS whose FROM mench.links l JOIN mench.entities u ON u.id IN (l.entity_in, l.entity_out) JOIN mench.links k ON k.entity_out = u.id AND k.entity_in = $1', [id.PersonalLeftMenus])).filter(r => r.creator !== r.whose), [], 'what is a member\'s own is written as theirs, and goes with them');
    // the next start takes the parts of the frame out of the list, and what is part of Messages; and after that there is nothing to do
    const chains = async () => N((await q('SELECT max(id) AS n FROM mench.chains'))[0].n); await go(); assert.deepStrictEqual(await of('LeftMenu'), ['Search', 'Tasks', 'AIChats']); const at = await chains(); await go(); assert.strictEqual(await chains(), at);
    console.log('leftmenu.carry: what is carried once is written right');
  } finally { await pool.end(); }
})().catch(e => { console.error('FAILED: ' + (e.stack || e.message)); process.exitCode = 1; });
