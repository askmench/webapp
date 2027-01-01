// The menu under an entity and under an intent (apps/31916.js): what it holds by default, what somebody chose for one page, and who may say either. On a scratch PostgreSQL
// database named in MENCH_TEST_PG. Run: node pagemenu.test.js
// What Mench is, in full: https://mench.com/about
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path');
const ID = require('../ids'), born = require('../born'), mench = require('../interactions'), listOrder = require('../listorder'), tray = require('../tray');
const N = Number, { ENTITY, INTENT, INCLUDE, LISTED_INTENT, GRANT } = ID;
let passed = 0; const test = async (name, f) => { try { await f(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n ', e); process.exitCode = 1; } };

(async () => {
  await test('what is laid for it: every list a page knows can be put in its menu, and the entry stands in both dropdowns', () => {
    const laid = h => tray.links.filter(l => l[0] === h).map(l => l[1]), entity = h => tray.entities.find(e => e.handle === h);
    if (!entity('EntityMenuChoices')) return;                 // mench.com holds them: they are changed there
    const page = f => fs.readFileSync(path.join(__dirname, '..', 'apps', f), 'utf8'), known = (s, names) => names.filter(k => s.includes('[' + k + ']: {'));
    assert.strictEqual(laid('EntityMenuChoices').length, known(page('5736774.js'), ['LEGEND.intents', 'K.ideas', 'K.mentions', 'K.views', 'LEGEND.entities', 'LEGEND.followings', 'LEGEND.followers', 'K.follows']).length);
    assert.strictEqual(laid('IntentMenuChoices').length, known(page('5736771.js'), ['at.nextintents', 'at.previousintents', 'K.mentions', 'K.views', 'K.follows']).length + 1);
    assert.deepStrictEqual(entity('CustomizeMenu').under.map(u => u[0]), [ID.ENTITY_DROPDOWN, ID.INTENT_DROPDOWN]);
  });
  if (process.env.MENCH_TEST_PG) await whole(process.env.MENCH_TEST_PG);
  if (!process.exitCode) console.log('the menu of a page: ' + passed + ' tests passed' + (process.env.MENCH_TEST_PG ? '' : ' (set MENCH_TEST_PG to a scratch database to ask a real database)'));
})();

async function whole(url) {
  const { Pool } = require('pg'), pool = new Pool({ connectionString: url }), q = async (sql, args) => (await pool.query(sql, args)).rows;
  class Say extends Error {} class Refuse extends Error {}
  try {
    await q('DROP SCHEMA IF EXISTS mench CASCADE'); for (const f of ['schema.sql', 'first.sql']) await q(fs.readFileSync(path.join(__dirname, '..', 'db', f), 'utf8')); born.forget();
    const add = async (by, type, o = {}) => N((await q('SELECT mench.append($1, $2, $3, p_entity_in => $4, p_entity_out => $5, p_intent_in => $6, p_num => $7, p_value => $8, p_id => $9) AS id', [ENTITY, by, type, o.ui ?? null, o.uo ?? null, o.pi ?? null, o.num ?? null, o.v ?? null, o.id ?? null]))[0].id);
    const E = {}, entity = async (h, by = ENTITY) => (E[h] = await add(by, ENTITY, { v: '@' + h + '\n\n' + h })), under$ = (list, id, num, v) => add(ENTITY, INCLUDE, { ui: list, uo: id, num, v });
    for (const id of [LISTED_INTENT, GRANT, ID.FOLLOWINGS, ID.FOLLOWERS, ID.ENTITY_MENU, ID.INTENT_MENU, ID.ENTITY_ORDER, ID.INTENT_ORDER]) if (!(await mench.entities(q, { id }, '1')).length) await add(ENTITY, ENTITY, { v: '@T' + id + '\n\nT', id });
    await under$(ID.VIEWS, LISTED_INTENT); await under$(ID.MENTIONS, GRANT);
    await q(`SELECT setval(pg_get_serial_sequence('mench.interactions', 'id'), (SELECT greatest(max(id), 9000000) FROM mench.interactions))`);
    for (const h of ['Ann', 'Bo', 'Cy', 'Di', 'EntityMenuChoices', 'IntentMenuChoices', 'PageMenu', 'PreviousIntents', 'NextIntents', 'Elsewhere']) await entity(h);
    if (!(await born.idsOf(q, ['Profile'])).profile) await entity('Profile'); if (!(await born.idsOf(q, ['Post'])).post) await entity('Post'); born.forget();
    const can = { entity: [ID.FOLLOWINGS, ID.FOLLOWERS, ID.VIEWS, ID.MENTIONS], intent: [E.PreviousIntents, E.NextIntents, ID.VIEWS, ID.MENTIONS] };
    for (const [i, id] of can.entity.entries()) await under$(E.EntityMenuChoices, id, i + 1); for (const [i, id] of can.intent.entries()) await under$(E.IntentMenuChoices, id, i + 1);
    for (const l of await mench.links(q, { entity_in: [ID.ENTITY_MENU, ID.INTENT_MENU, ID.ENTITY_ORDER, ID.INTENT_ORDER], entity_type: INCLUDE, alone: true }, 'id')) await mench.takeBack(q, ENTITY, ENTITY, l.id);
    await under$(ID.ENTITY_MENU, ID.MENTIONS, 1, 'kept'); await under$(ID.ENTITY_MENU, ID.FOLLOWERS, 2); await under$(ID.ENTITY_MENU, E.Elsewhere, 3); await under$(ID.ENTITY_ORDER, ID.FOLLOWERS, 1);
    await under$(ID.INTENT_MENU, E.NextIntents, 1); await under$(ID.INTENT_MENU, E.PreviousIntents, 2);
    const inn = await entity('Inn', E.Ann), idea = await add(E.Bo, INTENT, { v: '#Idea\nAn idea' }); await add(E.Bo, GRANT, { ui: E.Cy, pi: idea });

    // what the server hands it. The pages hold three of the four lists of an entity
    const under = async id => (await mench.links(q, { with: { u: 'entity_out' }, entity_in: N(id), entity_type: INCLUDE, alone: true }, 'u.id, u.handle, u.name', listOrder.UNDER('l'))).map(r => ({ id: N(r.id), handle: r.handle, name: r.name, cover: '', about: '' }));
    // a site, and what its phone app can hold: three apps
    const shop = await entity('Shop'), apps = []; for (const h of ['PhoneApps', 'AppMenu', 'Tasks', 'Talks', 'Works']) apps.push(await entity(h)); for (const [i, id] of apps.slice(2).entries()) await under$(E.PhoneApps, id, i + 1);
    let pulses = 0, web = []; const menus = require('./31916')({ q, pool, under, types: async () => ({ byId: new Map() }), website: async id => (id === shop ? web : []), Say, Refuse, owns: async (me, u) => N(u.id) === inn && me.id === E.Ann, moved: () => { pulses++; }, pages: {
      entity: async (site, me, name) => (name === 'OldInn' ? { moved: 'Inn' } : name !== 'Inn' ? null : { id: inn, name: '@Inn', tabs: can.entity.slice(0, 3).concat(ID.MENTIONS).map((id, i) => ({ id, count: i })), customizes: await menus.mayOf('entity', me, { id: inn, creator: E.Ann }) }),
      phone: async (site, me, name) => (name !== 'Shop' ? null : { id: shop, name: 'The Shop', customizes: !!me && me.id === E.Ann }),
      intent: async (site, me, name) => (name !== 'Idea' ? null : { id: idea, name: '#Idea', tabs: can.intent.map(id => ({ id, count: 1 })), customizes: await menus.mayOf('intent', me, { id: idea, creator: E.Bo }) }) } });
    await test('a list can be said on Mench alone: by what stands under it, a list of what belongs together among them', async () => {
      for (const h of ['WhatBelongsTogether', 'IsAbout', 'WhatIsAboutIt', 'Homes', 'HomesHere']) await entity(h); await under$(E.WhatBelongsTogether, E.IsAbout, 1); born.forget();
      const made = [[E.EntityMenuChoices, E.WhatIsAboutIt], [E.WhatIsAboutIt, E.IsAbout], [E.EntityMenuChoices, E.HomesHere], [E.HomesHere, E.Homes]], links = []; for (const [i, [a, b]] of made.entries()) links.push(await under$(a, b, 20 + i));
      assert.deepStrictEqual(await menus.parts('entity'), [{ id: E.WhatIsAboutIt, of: ID.MENTIONS, types: [], says: [], open: [], lists: [E.IsAbout], among: [] }, { id: E.HomesHere, of: ID.FOLLOWERS, types: [], says: [], open: [], lists: [], among: [E.Homes] }]);
      const parts = await menus.parts('entity'), known = { [ID.MENTIONS]: { shape: 'mentions', types: async () => [1], from: 'all' } }, { narrowed } = require('./31916'); assert.deepStrictEqual(Object.keys(narrowed({ ...known }, parts)), [String(ID.MENTIONS)], 'where a page lists no such thing, it is passed over');
      const got = narrowed({ ...known }, parts, { stands: lists => ({ from: 'on ' + lists }) })[E.WhatIsAboutIt]; assert.deepStrictEqual([got.shape, got.types, got.from, got.of], ['mentions', undefined, 'on ' + E.IsAbout, ID.MENTIONS]);
      for (const id of links) await mench.takeBack(q, ENTITY, ENTITY, id);
    });
    const site = { id: ENTITY }, me = (h, ...powers) => ({ id: E[h], handle: h, powers }), ids = async (kind, id) => { const m = await menus.of(kind, id); return [m.own, m.entries.map(e => e.id)]; }, live = async where => (await mench.links(q, where, 'num, value, entity_in, entity_out', listOrder.UNDER('l'))).map(r => [N(r.num), r.value || N(r.entity_in)]);
    const interactions = async () => N((await q('SELECT count(*) AS n FROM mench.interactions'))[0].n), wrote = async work => { const was = await interactions(); await work(); return await interactions() - was; };

    await test('a page has the default until somebody chose for it', async () => {
      assert.deepStrictEqual(await ids('entity', inn), [false, [ID.MENTIONS, ID.FOLLOWERS, E.Elsewhere]]); const s = await menus.state(site, me('Ann'), 'entity', 'OldInn');
      assert.deepStrictEqual([s.name, s.own, s.entries.map(e => [e.id, e.on, e.count])], ['@Inn', false, [[ID.MENTIONS, true, 3], [ID.FOLLOWERS, true, 1], [ID.FOLLOWINGS, false, 0], [ID.VIEWS, false, 2]]], 'by its old name too, what is in the menu first, and then what it could hold: nothing the page does not know');
    });
    await test('whoever runs an entity chooses, and it is written as links from one field', async () => {
      assert.deepStrictEqual(await menus.save(site, me('Ann'), 'entity', 'Inn', { entries: [ID.FOLLOWERS, String(ID.VIEWS), ID.FOLLOWERS] }), { ok: true, own: true }); assert.deepStrictEqual(await ids('entity', inn), [true, [ID.FOLLOWERS, ID.VIEWS]]); assert.ok(pulses);
      assert.deepStrictEqual(await live({ entity_in: E.PageMenu, entity_out: inn, entity_type: INCLUDE, alone: true }), [[1, '@' + ID.FOLLOWERS], [2, '@' + ID.VIEWS]]); assert.deepStrictEqual((await menus.state(site, me('Ann'), 'entity', 'Inn')).entries.map(e => [e.id, e.on]).slice(0, 2), [[ID.FOLLOWERS, true], [ID.VIEWS, true]]);
      assert.strictEqual(await wrote(() => menus.save(site, me('Ann'), 'entity', 'Inn', { entries: [ID.FOLLOWERS, ID.VIEWS, ID.MENTIONS] })), 1, 'what says so already is left as it is'); assert.strictEqual(await wrote(() => menus.save(site, me('Ann'), 'entity', 'Inn', { entries: [ID.VIEWS] })), 3, 'one moved up, two taken back');
      assert.deepStrictEqual(await ids('entity', inn), [true, [ID.VIEWS]]); const [last] = await mench.links(q, { entity_in: E.PageMenu, entity_out: inn }, 'entity_creator AS creator'); assert.strictEqual(N(last.creator), E.Ann, 'as whoever chose it');
    });
    await test('taken back, or chosen just as the default is, it is the default again', async () => {
      assert.deepStrictEqual(await menus.save(site, me('Ann'), 'entity', 'Inn', { entries: [ID.MENTIONS, ID.FOLLOWERS] }), { ok: true, own: false }); assert.deepStrictEqual(await live({ entity_in: E.PageMenu, entity_out: inn }), []);
      await menus.save(site, me('Ann'), 'entity', 'Inn', { entries: [ID.VIEWS] }); assert.deepStrictEqual(await menus.save(site, me('Ann'), 'entity', 'Inn', { reset: true }), { ok: true, own: false }); assert.strictEqual((await ids('entity', inn))[0], false);
    });
    await test('nobody else says it, and no program does', async () => {
      for (const who of [me('Bo'), { ...me('Ann'), viaKey: 1 }, { ...me('Ann'), viaLoop: true }, null]) { await assert.rejects(menus.state(site, who, 'entity', 'Inn'), Refuse); await assert.rejects(menus.save(site, who, 'entity', 'Inn', { entries: [ID.VIEWS] }), Refuse); }
      assert.ok((await menus.state(site, me('Di', 'maychangeentities'), 'entity', 'Inn')).ok); assert.strictEqual(await menus.mayOf('entity', me('Cy'), { id: E.Cy, creator: ENTITY }), true, 'their own page is theirs');
      await assert.rejects(menus.save(site, me('Ann'), 'entity', 'Inn', { entries: [] }), Say); await assert.rejects(menus.save(site, me('Ann'), 'entity', 'Inn', { entries: [E.Elsewhere] }), Say); assert.strictEqual(await menus.save(site, me('Ann'), 'entity', 'Nobody', { entries: [ID.VIEWS] }), null); assert.strictEqual(await menus.save(site, me('Ann'), 'link', '5', {}), undefined); assert.strictEqual(await menus.state(site, me('Ann'), 'constructor', 'x'), undefined);
    });
    await test('an intent stands on that field once for each list, and its writer and whom it names as administrator choose', async () => {
      await menus.save(site, me('Bo'), 'intent', 'Idea', { entries: [ID.MENTIONS, E.NextIntents] }); assert.deepStrictEqual(await ids('intent', idea), [true, [ID.MENTIONS, E.NextIntents]]);
      assert.deepStrictEqual(await live({ intent_in: idea, entity_out: E.PageMenu, entity_type: LISTED_INTENT }), [[1, ID.MENTIONS], [2, E.NextIntents]]); await menus.save(site, me('Cy'), 'intent', 'Idea', { entries: [E.PreviousIntents] }); assert.deepStrictEqual(await ids('intent', idea), [true, [E.PreviousIntents]]);
      await assert.rejects(menus.save(site, me('Di'), 'intent', 'Idea', { reset: true }), Refuse); await menus.save(site, me('Di', 'maychangeintents'), 'intent', 'Idea', { reset: true }); assert.deepStrictEqual(await ids('intent', idea), [false, [E.NextIntents, E.PreviousIntents]]);
    });
    await test('the default is for whoever may change menus: it says which opens first from then on, and leaves what it does not know', async () => {
      await assert.rejects(menus.state(site, me('Di', 'maychangeentities'), 'entity', ''), e => /given that/.test(e.message)); await assert.rejects(menus.save(site, me('Ann'), 'entity', '', { entries: [ID.VIEWS] }), e => /given that/.test(e.message));
      const di = me('Di', 'maychangemenus'), s = await menus.state(site, di, 'entity', ''); assert.deepStrictEqual([s.name, s.entries.map(e => [e.id, e.on, e.count])], ['', [[ID.MENTIONS, true, undefined], [ID.FOLLOWERS, true, undefined], [ID.FOLLOWINGS, false, undefined], [ID.VIEWS, false, undefined]]]);
      await assert.rejects(menus.save(site, di, 'entity', '', { reset: true }), Say, 'there is nothing under the default'); await menus.save(site, di, 'entity', '', { entries: [ID.FOLLOWERS, ID.MENTIONS, ID.VIEWS] });
      assert.deepStrictEqual((await mench.links(q, { entity_in: ID.ENTITY_MENU, entity_type: INCLUDE, alone: true }, 'entity_out, num, value', listOrder.UNDER('l'))).map(r => [N(r.entity_out), N(r.num), r.value]), [[ID.VIEWS, 3, null], [E.Elsewhere, 3, null], [ID.FOLLOWERS, 1, null], [ID.MENTIONS, 2, 'kept']].sort((a, b) => a[1] - b[1]));
      assert.deepStrictEqual(await live({ entity_in: ID.ENTITY_ORDER, entity_type: INCLUDE, alone: true }), [], 'the older list that said which opens first says no more'); assert.deepStrictEqual((await ids('entity', inn))[0], false);
    });
    await test('the Entity Editor says it of the entities that stand for all of them, and of no other', async () => {
      const at = await born.idsOf(q, ['Profile', 'Post']), of = async id => { const x = await menus.said(me('Di', 'maychangemenus'), { id }); return x && [x.page, x.may, x.names.length]; };
      assert.deepStrictEqual([await of(ID.ENTITY), await of(at.profile), await of(ID.INTENT), await of(at.post), await of(inn)], [['entity', true, 3], ['entity', true, 3], ['intent', true, 2], ['intent', true, 2], null]); assert.strictEqual((await menus.said(me('Ann'), { id: ID.ENTITY })).may, false);
    });
    await test('what the phone app of a site holds is said of the site: whoever runs it chooses, and until then it has none', async () => {
      assert.deepStrictEqual(await ids('phone', shop), [false, []]); assert.deepStrictEqual(await menus.saidOfPhone(me('Ann'), { handle: 'Shop' }), { may: true, on: false, page: 'phone', of: 'Shop', names: [] }); assert.strictEqual(await menus.saidOfPhone(me('Ann'), { handle: 'Inn' }), null, 'what is no site has none');
      assert.deepStrictEqual((await menus.state(site, me('Ann'), 'phone', 'Shop')).entries.map(e => [e.name, e.on]), [['Tasks', false], ['Talks', false], ['Works', false]]);
      assert.deepStrictEqual(await menus.save(site, me('Ann'), 'phone', 'Shop', { entries: [E.Works, E.Tasks] }), { ok: true, own: true }); assert.deepStrictEqual(await ids('phone', shop), [true, [E.Works, E.Tasks]]);
      assert.deepStrictEqual(await live({ entity_in: E.AppMenu, entity_out: shop, entity_type: INCLUDE, alone: true }), [[1, '@' + E.Works], [2, '@' + E.Tasks]]); assert.deepStrictEqual((await menus.saidOfPhone(me('Bo'), { handle: 'Shop' })), { may: false, on: true, page: 'phone', of: 'Shop', names: ['Works', 'Tasks'] });
      await assert.rejects(menus.save(site, me('Bo'), 'phone', 'Shop', { entries: [E.Tasks] }), Refuse); await assert.rejects(menus.save(site, me('Ann'), 'phone', 'Shop', { entries: [] }), /at least one app/); await assert.rejects(menus.save(site, me('Ann'), 'phone', 'Shop', { entries: [E.Inn] }), Say);
      assert.strictEqual(await menus.state(site, me('Di', 'maychangemenus'), 'phone', ''), null, 'and there is no default of all sites'); assert.strictEqual(await menus.save(site, me('Di', 'maychangemenus'), 'phone', '', { entries: [E.Tasks] }), null);
    });
    await test('it can be the left menu of its website: one link says so, and it follows that one, without what a phone cannot show', async () => {
      const ann = me('Ann'), links = () => live({ entity_in: E.AppMenu, entity_out: shop, entity_type: INCLUDE, alone: true }), same = { same: true }; await entity('LeftMenu'); born.forget();
      await assert.rejects(menus.save(site, ann, 'phone', 'Shop', same), /holds no app/); assert.deepStrictEqual(await ids('phone', shop), [true, [E.Works, E.Tasks]], 'a website with nothing for a phone gives it nothing, so what it had stays');
      web = [{ id: E.Talks, name: 'Talks' }, { id: E.Elsewhere, name: 'Elsewhere' }, { id: E.Tasks, name: 'Tasks' }]; const at = await menus.state(site, ann, 'phone', 'Shop');
      assert.deepStrictEqual([at.same, at.website, at.lacks, at.entries.map(e => [e.name, e.on])], [false, [E.Talks, E.Tasks], ['Elsewhere'], [['Works', true], ['Tasks', true], ['Talks', false]]]);
      assert.deepStrictEqual(await menus.save(site, ann, 'phone', 'Shop', same), { ok: true, own: true }); assert.deepStrictEqual(await links(), [[1, '@' + E.LeftMenu]]); assert.deepStrictEqual(await ids('phone', shop), [true, [E.Talks, E.Tasks]]); assert.strictEqual(await wrote(() => menus.save(site, ann, 'phone', 'Shop', same)), 0);
      web = [web[2], web[0], { id: E.Works, name: 'Works' }]; assert.deepStrictEqual(await ids('phone', shop), [true, [E.Tasks, E.Talks, E.Works]], 'whoever changes that menu has changed this one'); assert.deepStrictEqual((await menus.saidOfPhone(ann, { handle: 'Shop' })).names, ['Tasks', 'Talks', 'Works']); assert.strictEqual((await menus.state(site, ann, 'phone', 'Shop')).same, true);
      await menus.save(site, ann, 'phone', 'Shop', { entries: [E.Works] }); web = []; assert.deepStrictEqual([await ids('phone', shop), (await menus.state(site, ann, 'phone', 'Shop')).same], [[true, [E.Works]], false], 'and it can have one of its own again'); assert.strictEqual('same' in await menus.state(site, ann, 'entity', 'Inn'), false);
      await assert.rejects(menus.save(site, ann, 'entity', 'Inn', { same: true }), /at least one list/, 'only a phone app has a website');
    });
  } finally { await pool.end(); }
}
