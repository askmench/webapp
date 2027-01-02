// Tests for the page of an entity: what the server lists on it (apps/5736774.js) and how it shows (apps/5736774.page.js, page/profilelists.js).
// Run: node apps/5736774.test.js
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path');
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8'), server = read('server.js'), own = read('apps/5736774.js'), lists = read('page/profilelists.js');
let n = 0; const all = [], test = (name, fn) => all.push([name, fn]);

/* They were on it, as links of a kind (@SubSpace) that stood in neither of Mench's two lists of what an entity's page
   shows, and nothing said that a kind was left out */
const cut = (from, to) => { const a = server.indexOf(from), b = server.indexOf(to, a); assert.ok(a > 0 && b > a, from + ' is not in server.js'); return server.slice(a, b); };
const sides = ({ listed, follows, hidden }) => new Function('under', 'pub', 'q', 'hiddenTypes', 'social', 'LEGEND',
  cut('const sideTypes = async', 'async function countsOf(') + 'return { sideTypes, followTypes };')(
  async id => (listed[id] || []).map(x => ({ id: x })), { types: async () => ({ kinds: [{ key: 'views', types: [{ id: 90 }] }, { key: 'follows', types: follows.map(id => ({ id })) }] }) }, null, async () => new Set(hidden),
  { TYPE: { follow: 2, mute: 3, block: 4, seenEntity: 5, listedEntity: 6 } }, { followers: 'down', followings: 'up' });
test('every kind of link between two entities is on the page of both, whether Mench lists it there or not, but the ones it hides', async () => {
  const { sideTypes, followTypes } = sides({ listed: { up: [1, 2, 8], down: [1, 2, 3, 4, 5, 6, 8] }, follows: [1, 2, 3, 4, 5, 6, 7, 8, 9], hidden: [3, 4, 5, 6, 8, 9] });
  assert.deepStrictEqual(await sideTypes('up'), [1, 2, 8, 7], 'the ones listed, then 7, which nobody listed; 8 is hidden and listed, so its member sees it; 9 is hidden and not listed');
  assert.deepStrictEqual(await sideTypes('down'), [1, 2, 3, 4, 8, 7], 'and no impression, listed or not');
  assert.deepStrictEqual([await followTypes(false), await followTypes(true)], [[2], [1, 2, 8, 7]], 'the counts, the search and the order by hand go by the same kinds');
});
test('both lists of the page are made of it, and nothing else reads what Mench lists there', () => {
  for (const [side, shape] of [['followings', 'up'], ['followers', 'down']])
  assert.strictEqual((server + own).split('under(LEGEND.follow').length - 1, 0, 'a list of kinds is read past sideTypes');
});
test('a line says the place its link holds, and administrators are led to the kinds of link the page leaves out', () => {
  const page = new Function('W', 'n', 'esc', 'pic', 'Hx', 'urlOf', lists.slice(lists.indexOf('  const placeOf = '), lists.indexOf('\n  const relRow = ')) + '\n' + lists.slice(lists.indexOf('  const restOf = '), lists.indexOf('  // A list is drawn by what it is made of:')) + '\nreturn { placeOf, restOf };')(
    k => ({ interactionnumber: 'Interaction Number' })[k], String, String, () => '', (h, t, ...v) => t.replace(/\{\}/g, () => v.shift()), p => '/' + p);
  assert.strictEqual(page.placeOf({ num: 3000 }), '<span class="dim">Interaction Number 3000</span>'); assert.strictEqual(page.placeOf({ num: -1 }).includes('Interaction Number -1'), true, 'one put before the first stands below zero'); assert.strictEqual(page.placeOf({}), '');
  const rest = page.restOf({ handle: 'Ops', shape: 'down', rest: [{ id: 7, name: 'Invited', count: 2 }] }); assert.ok(rest.includes('/history?up=Ops&type=7&state=live') && rest.includes('>Invited</a> 2'), rest);
  assert.ok(page.restOf({ handle: 'Ops', shape: 'up', rest: [{ id: 7, name: 'Invited', count: 2 }] }).includes('/history?down=Ops&')); assert.strictEqual(page.restOf({ handle: 'Ops', shape: 'down' }) + page.restOf({ handle: 'Ops', shape: 'down', rest: [] }), '');
});
test('a value that is one entity, by its number, is said by the handle it has today, and every other value as it was typed', async () => {
  const a = own.indexOf('    const tied = '), b = own.indexOf("\n    if (['entities', 'up'", a); assert.ok(a > 0 && b > a);
  const say = async (shape, values) => { const out = { rows: values.map(value => ({ value })) }; await new Function('k', 'out', 'lookup', 'named', 'return (async () => {' + own.slice(a, b) + '})()')({ shape }, out, async texts => texts.map(t => t.slice(1)), (t, names) => names.includes(t.slice(1)) ? '@MirrorPricing' : t); return out.rows.map(r => r.value); };
  assert.deepStrictEqual(await say('up', ['@123', 'Flat @5450', '', undefined, '@Ana', '12']), ['@MirrorPricing', 'Flat @5450', '', undefined, '@Ana', '12']); assert.deepStrictEqual(await say('views', ['@123']), ['@123']);
});
test('a page that opened without its slow numbers is given them once they are counted, in its row of lists and over its list, and only while it is on screen', async () => {
  const src = read('apps/5736774.page.js'), i = src.indexOf('  async function numbersFill('), j = src.indexOf('  views.entity = async', i), bar = read('apps/3898679.page.js'), k = bar.indexOf('  function lbNumbers('), l = bar.indexOf('\n  }\n', k) + 5, chips = lists.slice(lists.indexOf('  const chipsOf = '), lists.indexOf('\n  // Who is above and under an entity')); assert.ok(i > 0 && j > i && k > 0 && l > k);
  const world = ({ gone = false, find = '', answer, had = null }) => { const did = { asked: [] }, strip = { isConnected: true, set outerHTML(v) { did.strip = v; } }, form = { dataset: { find, x: JSON.stringify({ kind: 'entity', name: 'Big', tab: 'Follows', count: null, views: false }) } };
    const box = { querySelector: () => had, insertAdjacentHTML: (at, h) => { (did[at] = did[at] || []).push(h); } }, of = { links: strip, lblist: box };
    did.form = form; did.fill = new Function('$', 'ask', 'stripHold', 'lbForm', 'lbOf', 'lbAt', 'restOf', 'document', 'Hx', 'n', 'esc', chips + '\n' + bar.slice(k, l) + src.slice(i, j) + '\nreturn numbersFill;')(id => of[id], async p => { did.asked.push(p); if (gone) strip.isConnected = false; return answer; }, () => { did.held = true; }, () => form, f => JSON.parse(f.dataset.x), x => '/@' + x.name + '?tab=' + x.tab, u => (u.rest || []).map(r => '<p>' + r.name + '</p>').join(''), { querySelector: () => null }, (h, t, ...v) => t.replace(/\{\}/g, () => v.shift()), String, String); return did; };
  const answer = { first: 'Entities', tabs: [{ key: 'Entities', count: 3 }, { key: 'Follows', count: 927764 }], types: [{ id: 1, name: 'Include', count: 927000 }, { id: 2, name: 'Follow', count: 764 }], rest: [{ name: 'Muted' }] }, u = { tab: 'Follows', only: null, handle: 'Big' }, row = v => v.tabs.map(t => t.key + ' ' + t.count).join(', ');
  let w = world({ answer }); await w.fill('/api/entity/Big?tab=Follows&soon=1', u, row); assert.deepStrictEqual([w.asked, w.strip, w.held, JSON.parse(w.form.dataset.x).count, w.afterend], [['/api/entity/Big?tab=Follows&numbers=1'], 'Entities 3, Follows 927764', true, 927764, ['<p>Muted</p>']]); assert.ok(/All <i>927764<\/i>.*type=1">Include <i>927000<\/i>.*type=2">Follow <i>764/.test(w.afterbegin[0]), w.afterbegin[0]);
  const old = {}; w = world({ answer, had: old }); await w.fill('/x&soon=1', u, row); assert.ok(old.outerHTML.includes('927000') && !w.afterbegin, 'chips that are there already are written again, not twice');
  for (const x of [{ answer, gone: true }, { answer: null }]) { w = world(x); await w.fill('/x&soon=1', u, row); assert.deepStrictEqual([w.strip, w.afterbegin], [undefined, undefined], 'nothing is written on a page that is no longer there'); }
  w = world({ answer, find: 'crew' }); await w.fill('/x&soon=1', u, row); assert.deepStrictEqual([!!w.strip, w.afterbegin], [true, undefined], 'what is looked for in a list goes by numbers of its own');
});
test('the line that says what a link is stands in a row on every page: no app names a box of its own the same', () => {
  // the box of Context must not wear that line's class: it once stood the line in a column on every page of an entity
  const css = require('../pageparts').styles(); assert.strictEqual((css.match(/^\.ctx \{/gm) || []).length, 1); assert.ok(!/class="ctx"/.test(read('apps/7723776.page.js')));
});
/* A booking's page named its guest and its home to anybody: a visitor read which guest stayed where. What a connection brought in is listed for
   who reads that connection, on the page of the record and wherever else it would stand. Asked of a real database (MENCH_TEST_PG), which is emptied. */
test('what a connection brought in is listed for who reads it, on its page and off it, and to nobody else', async () => {
  if (!process.env.MENCH_TEST_PG) return;
  const { Pool } = require('pg'), pool = new Pool({ connectionString: process.env.MENCH_TEST_PG, max: 2, options: '-c mench.bulk=on' }), q = async (sql, args) => (await pool.query(sql, args)).rows, N = Number;
  try {
    await q('DROP SCHEMA IF EXISTS mench CASCADE'); await q(read('db/schema.sql'));
    const U = {}, INCLUDE = 4230, { LOCATE_ENTITY } = require('../ids'); let last = 5000;
    const entity = async (handle, by = 1) => (U[handle] = N((await q(`SELECT mench.append(1, $1, 12274, p_value => $2) AS id`, [by, '@' + handle + '\n\n' + handle]))[0].id));
    const link = async (above, below, by, type = INCLUDE) => q(`INSERT INTO mench.active_links(id, entity_type, entity_creator, entity_in, entity_out) VALUES ($1, $2, $3, $4, $5)`, [++last, type, U[by], U[above], U[below]]);
    for (const h of ['Owner', 'Stranger', 'Reader', 'Guesty', 'Reservations', 'Confirmed']) await entity(h);
    const GUEST = 'S0000000000000a', HOME = 'S0000000000000b', STAY = 'S0000000000000c';
    for (const h of [GUEST, HOME, STAY]) await entity(h, U.Guesty);
    // what the import writes: the booking under its kind, its home, its guest and its status, each by the connection itself
    for (const [above, below] of [['Reservations', STAY], [HOME, STAY], [GUEST, STAY], ['Confirmed', STAY], ['Guesty', HOME]]) await link(above, below, 'Guesty');
    // one of its people was given a name and a handle since: what the connection says of her is as private as it was. A tag of the same connection is a word, and stands for everybody
    await entity('Rosa', U.Guesty); await entity('Owners'); await entity('English'); await entity('Tags'); await entity('Seaside', U.Guesty); for (const [above, below] of [['Owners', 'Rosa'], ['English', 'Rosa'], ['Tags', 'Seaside']]) await link(above, below, 'Guesty'); await link('Owner', 'Rosa', 'Owner');
    // and the home lies in its city, which lies in its province
    await entity('Town'); await entity('Province'); await link('Town', HOME, 'Guesty', LOCATE_ENTITY); await link('Province', 'Town', 'Owner', LOCATE_ENTITY);

    const pub = require('../publish'), LEGEND = { entityMenu: 1, intents: 2, entities: 3, followings: 4, followers: 5, entityOrder: 6, evenEmpty: 7 };
    const entry = (id, handle) => ({ id, handle, name: handle }), menu = [entry(LEGEND.entities, 'Entities'), entry(LEGEND.followings, 'Followings'), entry(LEGEND.followers, 'Followers'), entry(pub.KIND.follows, 'Follows')];
    const { IMPORTED, BROUGHT_IN } = require('./7256')({ q, privateValues: { connections: new Set([U.Guesty]), things: new Set([U.Reservations, U.Owners]) } });
    const imported = new Set(), none = async () => null, empty = async () => new Set(), deps = {
      CARD: 'p.id', COUNTS_ONLY: {}, EMAIL: 0, PHONE: 0, FILE_SEEN: () => 'TRUE', GRANTED: () => 'FALSE', IMPORTED, BROUGHT_IN, LEGEND, LIMITS: [1], NOISE: /(?!)/, OPEN: '$L::bigint[] IS NOT NULL',
      T: { start: 999 }, TITLE: () => "''", ai: { stateOf: none, retired: { said: none } }, countOf: async (sql, args) => N((await q(sql, args))[0].n), counted: q, countsOf: async () => new Map(), fileShut: async () => false, mayBeShut: () => false,
      filesAmong: async () => new Map(), formerly: none, hiddenTypes: empty, hiddenValue: r => imported.has(N(r.entity_in)), importedNames: async () => {}, legend: async () => ({ perPage: 30 }), linkValues: { any: async () => false }, listedPrivate: empty,
      lookup: async () => new Map(), merging: { mergedInto: async () => new Map() }, named: x => x, ownContact: none, pms: { isPms: async () => false }, portfolio: { keepersOf: async me => me.reads || [], valuesOf: async me => ({ keepers: me.reads || [], told: f => !(me.shut || []).includes(N(f)), sql: () => (me.shut ? ` AND l.entity_in <> ALL('{${me.shut}}'::bigint[])` : '') }) }, present: async x => x,
      privateFields: async () => {}, privateValues: { imported, kinds: new Map() }, q, realPeople: async () => ({ human: new Set(), followed: new Set() }), sideTypes: async () => [INCLUDE, LOCATE_ENTITY],
      social: { unheard: async () => '', around: none, TYPE: { follow: 2 }, SELF: [2] }, spacesApp: { runsSpace: async () => false }, typesNow: async () => ({ kinds: ['views', 'ideas', 'mentions', 'follows'].map(key => ({ key, types: key === 'follows' ? [{ id: INCLUDE }] : [] })) }),
      under: async () => [], viaOf: () => ({ name: 'Include' }), viewless: empty, websiteOf: async () => '', pageMenu: { parts: async () => [], of: async () => ({ entries: menu }), offers: async () => menu, mayOf: async () => false },
      listBar: { empties: async () => [], takes: none, finds: none }, opensAll: () => false, HIDDEN_VALUE: () => 'FALSE', READABLE: () => 'TRUE', EVERY_LIST: {} };
    require('../spaces').stub(); const api = require('./5736774')(deps);
    const visitor = null, stranger = { id: U.Stranger }, reader = { id: U.Reader, reads: [U.Guesty] }, owner = { id: U.Owner, powers: ['mayreadprivatevalues'] };
    const rows = async (of, tab, me) => { const page = await api.entity({ id: 1 }, of, me, tab), t = page.tabs.find(x => x.key === tab); return { n: t ? t.count : 0, list: page.tab === tab ? page.rows.map(r => r.handle) : [] }; };
    for (const me of [visitor, stranger]) {
      for (const [of, tab] of [[STAY, 'Followings'], [HOME, 'Followers'], [GUEST, 'Followers'], ['Reservations', 'Followers'], ['Guesty', 'Followers'], ['Guesty', 'Entities'], ['Guesty', 'Follows']])
        assert.deepStrictEqual(await rows(of, tab, me), of === 'Guesty' && tab !== 'Followers' ? { n: 1, list: ['Seaside'] } : { n: 0, list: [] }, (me ? 'a stranger' : 'a visitor') + ' is told nothing on ' + of + ' ' + tab);
      assert.deepStrictEqual([await rows('Rosa', 'Followings', me), await rows('Owners', 'Followers', me), await rows('English', 'Followers', me), await rows('Owner', 'Followers', me)], Array(4).fill({ n: 0, list: [] }), 'nor what it says of somebody who has a name of her own since'); assert.deepStrictEqual(await rows('Tags', 'Followers', me), { n: 1, list: ['Seaside'] });
      assert.deepStrictEqual([await rows('Town', 'Followers', me), (await api.entity({ id: 1 }, HOME, me)).where, (await api.entity({ id: 1 }, 'Town', me)).where.map(w => w.handle)], [{ n: 0, list: [] }, undefined, ['Province']], 'nor which homes lie in a city, nor where a home is');
    }
    for (const me of [reader, owner]) {
      assert.deepStrictEqual((await rows(STAY, 'Followings', me)).list.sort(), ['Confirmed', GUEST, HOME, 'Reservations'].sort());
      assert.deepStrictEqual(await rows(HOME, 'Followers', me), { n: 1, list: [STAY] });
      assert.deepStrictEqual([await rows('Town', 'Followers', me), (await api.entity({ id: 1 }, HOME, me)).where.map(w => w.handle)], [{ n: 1, list: [HOME] }, ['Province', 'Town']]);
      assert.deepStrictEqual(await rows('Reservations', 'Followers', me), { n: 1, list: [STAY] });
      assert.deepStrictEqual([(await rows('Rosa', 'Followings', me)).list.sort(), (await rows('English', 'Followers', me)).list], [['English', 'Owner', 'Owners'], ['Rosa']]);
      assert.strictEqual((await rows('Guesty', 'Follows', me)).n, 7, 'the links the connection wrote between others');
    }
    // a value of it is for whoever reads the connection, but for what they are not told of it, such as how a guest is reached (apps/3900176.js, valuesOf): that it is there they see, and not what it says
    await entity('Phone'); await q(`INSERT INTO mench.active_links(id, entity_type, entity_creator, entity_in, entity_out, value) VALUES ($1, $2, $3, $4, $5, '+16045550123')`, [++last, INCLUDE, U.Guesty, U.Phone, U.Rosa]); imported.add(U.Phone);
    const says = async me => { const r = (await api.entity({ id: 1 }, 'Rosa', me, 'Followings')).rows.find(x => x.handle === 'Phone'); return r && [r.value, !!r.private]; }; assert.deepStrictEqual([await says(stranger), await says(reader), await says({ ...reader, shut: [U.Phone] }), await says({ ...reader, viaLoop: true }), await says(owner)], [undefined, ['+16045550123', true], ['', false], ['', false], ['+16045550123', true]]);
    await q(`DELETE FROM mench.active_links WHERE entity_in = $1`, [U.Phone]); imported.clear();
    // which of several are tied, as Link Map asks it (apps/11716750.js): the links those pages list to the same reader, and no other
    const pairs = async (me, ...of) => (await api.tied(of.map(h => U[h]), me)).map(p => p.map(id => Object.keys(U).find(h => U[h] === id)).join('>')).sort(), among = ['Reservations', HOME, STAY, 'Confirmed', 'Town', 'Province', 'Tags', 'Seaside', 'English', 'Rosa'];
    for (const me of [visitor, stranger]) assert.deepStrictEqual(await pairs(me, ...among), ['Province>Town', 'Tags>Seaside']); for (const me of [reader, owner]) assert.deepStrictEqual(await pairs(me, ...among), ['Confirmed>' + STAY, 'English>Rosa', 'Province>Town', 'Reservations>' + STAY, HOME + '>' + STAY, 'Tags>Seaside', 'Town>' + HOME].sort()); assert.deepStrictEqual(await pairs(owner, 'Town'), []);
    // where somebody is placed is told to few, on the page of what they stand in, on theirs and on that of whoever placed them there: who is in a space to whoever opens it, and who has an account to nobody but whoever runs that list
    for (const h of ['Members', 'Crew', 'Ana', 'Boss']) await entity(h); for (const h of ['Stranger', 'Reader', 'Ana', 'Boss']) await link('Members', h, h); await link('Crew', 'Ana', 'Boss'); await link('Crew', 'Reader', 'Boss');
    const stand = shows => require('../spaces').stub([{ id: U.Crew, handle: 'Crew', shows, people: { [U.Ana]: 'member', [U.Reader]: 'member' } }], { folks: [U.Members] }), ana = { id: U.Ana }; stand(false);
    const seen = async me => [await rows('Crew', 'Followers', me), (await rows('Reader', 'Followings', me)).list, (await rows('Boss', 'Follows', me)).n];
    for (const me of [visitor, stranger]) assert.deepStrictEqual(await seen(me), [{ n: 0, list: [] }, [], 0]);
    assert.deepStrictEqual([await pairs(visitor, 'Crew', 'Ana', 'Reader'), await pairs(ana, 'Crew', 'Ana', 'Reader')], [[], ['Crew>Ana', 'Crew>Reader']]);
    for (const me of [ana, owner]) { const [crew, his, made] = await seen(me); assert.deepStrictEqual([crew.n, crew.list.sort(), his.sort(), made], [2, ['Ana', 'Reader'], me === owner ? ['Crew', 'Members'] : ['Crew'], 2]); }
    const listed = me => rows('Members', 'Followers', me); assert.deepStrictEqual([await listed(visitor), await listed(ana), (await listed(owner)).n], [{ n: 0, list: [] }, { n: 1, list: ['Ana'] }, 4], 'the list of everybody with an account says of them what it says to them alone');
    assert.deepStrictEqual((await rows('Ana', 'Followings', ana)).list.sort(), ['Crew', 'Members'], 'where somebody stands is no secret to them'); stand(true); assert.strictEqual((await rows('Crew', 'Followers', visitor)).n, 2, 'and to everybody, where whoever runs it says so'); require('../spaces').stub();
    // the homes of a town: a list that is said on Mench alone (apps/31916.js), a part of Followers. It shows nobody more than Followers does
    await entity('Homes'); await entity('School'); await link('Homes', HOME, 'Owner'); await link('Town', 'School', 'Owner', LOCATE_ENTITY); await link('Homes', 'Owner', 'Owner'); await link('Town', 'Owner', 'Owner'); menu.push(entry(99, 'HomesHere')); deps.pageMenu.parts = async () => [{ id: 99, of: LEGEND.followers, types: [LOCATE_ENTITY], says: [], open: [], among: [U.Homes] }];
    const here = async (me, tab = 'HomesHere') => (await rows('Town', tab, me)); for (const me of [reader, owner]) assert.deepStrictEqual([await here(me), (await here(me, 'Followers')).n], [{ n: 1, list: [HOME] }, 3], 'what lies in the town and is a home: no school, and nobody who is one of its homes in another way'); for (const me of [visitor, stranger]) assert.deepStrictEqual(await here(me), { n: 0, list: [] });
    assert.strictEqual((await api.entity({ id: 1 }, 'Town', { ...owner, powers: [...owner.powers, 'mayreadhistory'] }, 'HomesHere')).rest, undefined, 'what it leaves out stands in the list it is a part of, and not in History alone'); menu.pop(); deps.pageMenu.parts = async () => [];
    // what is tied to it, by the lists its intents stand on for it: each once, and only what the reader may read
    await entity('IsAbout'); await entity('WorksOn'); const mention = pub.KIND.mentions; menu.push(entry(mention, 'Mentions'), entry(98, 'WhatIsAboutIt')); deps.pageMenu.parts = async () => [{ id: 98, of: mention, types: [], says: [], open: [], lists: [U.IsAbout], among: [] }];
    const idea = async (tag, list) => { const id = N((await q(`SELECT mench.append(1, 1, 12273, p_value => $1) AS id`, ['#' + tag + '\n' + tag]))[0].id); await q(`INSERT INTO mench.active_links(id, entity_type, entity_creator, entity_in, entity_out, intent_in) VALUES ($1, 3112531, 1, $2, $3, $4)`, [++last, U.Town, U[list], id]); return id; }, tied = await idea('Said', 'IsAbout'); await idea('Done', 'WorksOn');
    const about = async me => { const page = await api.entity({ id: 1 }, 'Town', me, 'WhatIsAboutIt'), tab = page.tabs.find(x => x.key === 'WhatIsAboutIt'); return [tab ? tab.count : 0, page.intents.map(p => N(p.id))]; };
    for (const me of [visitor, reader]) assert.deepStrictEqual(await about(me), [1, [tied]], 'what stands on that list for it, and not what stands on another'); menu.splice(-2); deps.pageMenu.parts = async () => [];

    /* An entity with a great deal under it: one of its lists takes long to count. A page of the site opens without that number and says so (`late`), opens on a list that holds something, and is told
       the numbers by themselves; whoever else asks waits for all of them */
    const many = [], ofFollows = sql => /^SELECT l\.entity_type AS type, count[^]*JOIN mench\.active_entities i ON/.test(sql); let done = () => {}, counting = null; const slow = () => { counting = new Promise(r => { done = r; }); };      // (that count is there when the test says so, and not after some time)
    const large = require('./5736774')({ ...deps, under: async id => (id === LEGEND.entityOrder ? [{ id: pub.KIND.follows }] : []), counted: async (sql, args) => { many.push(sql); if (ofFollows(sql)) await counting; return q(sql, args); } });
    const ask = async (of, tab, more) => { const p = await large.entity({ id: 1 }, of, owner, tab, undefined, undefined, more); return { ...p, says: p.tabs.map(t => [t.key, t.count]) }; };
    const real = await ask('Guesty', ''), all = real.says.find(x => x[0] === 'Follows')[1], home = await ask(HOME, ''); assert.deepStrictEqual([real.tab, real.rows.length, real.late, home.tab], ['Follows', all, undefined, 'Followers']); assert.ok(all > 3 && !home.says.some(x => x[0] === 'Follows'));
    slow(); let p = await ask('Guesty', '', { soon: true }); assert.deepStrictEqual([p.late, p.tab, p.rows, p.types, p.says], [true, 'Follows', real.rows, undefined, real.says.map(([k, n]) => [k, k === 'Follows' ? null : n])]);
    done(); p = await ask('Guesty', 'Follows', { numbers: true }); assert.deepStrictEqual([p.late, p.says, p.types.map(t => [t.name, t.count]), p.rows, p.takes, p.where], [undefined, real.says, [['Include', all]], [], undefined, undefined], 'the numbers, and nothing beside them');
    slow(); p = await ask(HOME, '', { soon: true }); assert.deepStrictEqual([p.late, p.tab, p.rows, p.says], [undefined, 'Followers', home.rows, home.says], 'a list that holds nothing is not the one its page opens on, however long it takes to count');
    p = await ask(HOME, 'Followers', { soon: true }); assert.deepStrictEqual([p.late, p.tab, p.says], [true, 'Followers', [...home.says, ['Follows', null]]], 'where another list was asked for, it is offered until its number is there'); done(); p = await ask(HOME, 'Followers', { numbers: true }); assert.deepStrictEqual(p.says, home.says, 'and is taken out then');
    slow(); let there = false; const whole = ask('Guesty', '').then(x => { there = true; return x; }); await new Promise(r => setTimeout(r, 400)); assert.strictEqual(there, false, 'an app that asks the API waits'); done(); p = await whole; assert.deepStrictEqual([p.late, p.says], [undefined, real.says], 'and is told every number at once');
    many.length = 0; p = await ask('Guesty', 'Follows', { alone: true }); assert.deepStrictEqual([p.types[0].count, many.length], [all, 1], 'a list by itself is counted alone');

    /* A fact that names an entity is a link between the two (apps/5736774.facts.js): it stands on the page of both, as a kind of its own in their lists, and on that of its field, which says whom it is said of and whom it names */
    for (const h of ['Facts', 'FromTheOtherEnd', 'Capital', 'CapitalOf', 'Ottawa', 'Canada', 'Nepean']) await entity(h); require('../born').forget(); for (const [a, b] of [['Facts', 'Capital'], ['FromTheOtherEnd', 'CapitalOf'], ['Capital', 'CapitalOf'], ['Ottawa', 'Nepean'], ['Ottawa', 'Canada']]) await link(a, b, 'Owner');
    await q(`UPDATE mench.active_links SET value = '@' || $1::text WHERE id = $2`, [U.Capital, last]);
    const face = async (of, tab, only) => { const f = await api.entity({ id: 1 }, of, stranger, tab, undefined, only); return { ...f, kinds: (f.types || []).map(t => [t.id, t.name, t.count]), says: f.rows.map(r => [r.handle, r.value]) }; }, fact = '@' + U.Capital;
    let f = await face('Ottawa', 'Followers'); assert.deepStrictEqual([f.kinds.sort((a, b) => a[0] - b[0]), f.says.sort()], [[[U.Capital, 'CapitalOf', 1], [INCLUDE, 'Include', 1]], [['Canada', fact], ['Nepean', '']]]); assert.deepStrictEqual(f.others, { list: [{ id: U.Capital, name: 'CapitalOf', n: 1, to: [{ handle: 'Canada', name: 'Canada', cover: '' }] }], tab: 'Followers' });
    assert.deepStrictEqual([(await face('Ottawa', 'Followers', String(U.Capital))).says, (await face('Ottawa', 'Followers', String(INCLUDE))).says], [[['Canada', fact]], [['Nepean', '']]], 'each kind by itself');
    f = await face('Canada', 'Followings'); assert.deepStrictEqual([f.kinds, f.says, f.facts, f.others], [[[U.Capital, 'Capital', 1]], [['Ottawa', fact]], [{ handle: 'Capital', name: 'Capital', holds: 'text', value: '', to: [{ handle: 'Ottawa', name: 'Ottawa', cover: '' }] }], undefined]);
    f = await face('Capital', 'Followers'); assert.deepStrictEqual([f.kinds.sort((a, b) => a[0] - b[0]), f.says.sort()], [[[U.Capital, 'Capital', 1], [INCLUDE, 'Include', 1]], [['Canada', '@' + U.Ottawa], ['CapitalOf', '']]]);

    /* Which list the page opens on, in Mench's order: what somebody stands under, then the intents that name them. A list, a place or a project opens on what it holds and not on what it stands under itself; who
       only follows it is nothing it holds. A page with a menu of its own is opened as that menu stands */
    const NAMED = 777, { KIND } = pub, its = [entry(LEGEND.followings, 'Followings'), entry(LEGEND.followers, 'Followers'), entry(KIND.mentions, 'Mentions')]; let mine = false, asks = [];
    const page = require('./5736774')({ ...deps, OPEN: '$L::bigint[] IS NOT NULL', q: async (sql, args) => { asks.push(sql); return q(sql, args); }, under: async id => (id === LEGEND.entityOrder ? [LEGEND.followings, KIND.mentions, LEGEND.followers].map(id => ({ id })) : []), sideTypes: async () => [INCLUDE, 2], pageMenu: { ...deps.pageMenu, of: async () => ({ own: mine, entries: its }) },
      typesNow: async () => ({ kinds: ['views', 'ideas', 'mentions', 'follows'].map(key => ({ key, types: key === 'mentions' ? [{ id: NAMED }] : key === 'follows' ? [{ id: INCLUDE }] : [] })) }) });
    const first = async of => { const at = []; for (const more of [{}, { soon: true }]) { const p = await page.entity({ id: 1 }, of, owner, '', undefined, undefined, more); at.push(p.tab); assert.strictEqual(p.first, p.tab); } assert.strictEqual(at[0], at[1], 'the same before its numbers are there'); return at[0]; };
    for (const h of ['ToolShed', 'Gardener', 'Ladder']) await entity(h); await link('ToolShed', 'Gardener', 'Owner'); await link('ToolShed', 'Ladder', 'Owner');
    const said = N((await q(`SELECT mench.append(1, 1, 12273, p_value => '#Cleanit' || chr(10) || 'Clean it') AS id`))[0].id), names = h => q(`INSERT INTO mench.active_links(id, entity_type, entity_creator, entity_in, intent_in) VALUES ($1, $2, 1, $3, $4)`, [++last, NAMED, U[h], said]); await names('Gardener');
    assert.strictEqual(await first('Gardener'), 'Followings', 'not on the intents that name them'); await link('Gardener', 'Stranger', 'Stranger', 2); assert.strictEqual(await first('Gardener'), 'Followings', 'nor where somebody follows them');
    assert.strictEqual(await first('ToolShed'), 'Followers', 'what it holds, where nothing names it'); await link('Owner', 'ToolShed', 'Owner'); assert.strictEqual(await first('ToolShed'), 'Followers', 'and not what it stands under'); await names('ToolShed'); assert.strictEqual(await first('ToolShed'), 'Mentions');
    mine = true; assert.strictEqual(await first('ToolShed'), 'Followings', 'its own menu says so'); mine = false; asks = []; await page.entity({ id: 1 }, 'Gardener', owner, 'Mentions', undefined, undefined, { alone: true }); assert.ok(!asks.some(x => /^SELECT 1 FROM mench\.active_links/.test(x)), 'a list by itself asks nothing of it');
  } finally { await pool.end(); }
});
(async () => { for (const [name, fn] of all) { try { await fn(); n++; } catch (e) { console.error('FAILED: ' + name + '\n  ' + e.message); process.exitCode = 1; } }
  console.log(process.exitCode ? 'the page of an entity: some tests failed' : 'the page of an entity: ' + n + ' tests passed'); })();
