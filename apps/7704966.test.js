// Duplicate Contacts (apps/7704966.js): "it would load 10 duplicate entities that are all grouped together, either duplicated
// by phone number or email ... select the single entity that has the most interactions and activity ... to merge everyone
// else into. I would review this group of 10, and one by one, I would adjust. Then I would click Submit". Which groups a
// page shows and in which order, who is kept, what a press may ask, and (with a scratch PostgreSQL database named in
// MENCH_TEST_PG) a page and a press through the real merge.
'use strict';
const assert = require('assert');
const make = require('./7704966');
const { order, batch, choose, plan, SIZE } = make;
let passed = 0;
const waiting = [];
const t = (name, fn) => waiting.push(Promise.resolve().then(fn).then(() => passed++, e => { console.error('FAILED: ' + name + '\n  ' + (e.stack || e.message)); process.exitCode = 1; }));

class Say extends Error {}
class Refuse extends Say {}
const U = (id, links = 0, intents = 0, more = {}) => ({ id, handle: 'u' + id, name: 'Entity ' + id, cover: '', links, intents, ...more });
const G = (...entities) => ({ entities, share: ['Email Address'] });

t('ten groups a page', () => assert.strictEqual(SIZE, 10));

t('the smallest groups come first; among groups of one size, the busiest; then the one written first', () => {
  const big = G(U(1, 900), U(2), U(3), U(4)), quiet = G(U(10, 1), U(11, 1)), busy = G(U(20, 40, 2), U(21, 3)), same = G(U(5, 1), U(6, 1)), three = G(U(30), U(31), U(32));
  assert.deepStrictEqual(order([big, quiet, three, busy, same]).map(g => g.entities[0].id), [20, 5, 10, 30, 1]);
  assert.deepStrictEqual(order([]), []);
});

t('a page leaves out every group that holds an entity left for later, and stops at ten', () => {
  const groups = Array.from({ length: 14 }, (_, i) => G(U(100 + i * 2, 50 - i), U(101 + i * 2)));
  assert.strictEqual(batch(groups).length, 10);
  assert.deepStrictEqual(batch(groups).map(g => g.entities[0].id).slice(0, 3), [100, 102, 104]);
  const later = new Set([101, 104]);
  const page = batch(groups, later);
  assert.ok(!page.some(g => g.entities.some(u => later.has(u.id))), 'a group with an entity left for later is shown');
  assert.deepStrictEqual(page.map(g => g.entities[0].id).slice(0, 2), [102, 106]);
  assert.strictEqual(batch(groups, new Set(groups.flatMap(g => g.entities.map(u => u.id)))).length, 0);
  assert.strictEqual(batch(groups, new Set(), 3).length, 3);
});

t('the entity kept is the one with the most activity, unless one may not be merged away', () => {
  assert.strictEqual(choose([{ id: 5, activity: 3 }, { id: 6, activity: 40 }, { id: 7, activity: 12 }]), 6, 'the most activity');
  assert.strictEqual(choose([{ id: 9, activity: 4 }, { id: 8, activity: 4 }]), 8, 'equally busy: the one written first');
  assert.strictEqual(choose([{ id: 5, activity: 900 }, { id: 6, activity: 1, away: 'a site' }]), 6, 'an entity never merged away is the one kept');
  assert.strictEqual(choose([{ id: 5, activity: 1, away: 'a site' }, { id: 6, activity: 9, away: 'an app' }]), 6, 'of two such, the busier');
  assert.strictEqual(choose([{ id: 5, activity: 900, away: 'holds Ideation', into: 'nothing is merged into it' }, { id: 6, activity: 1 }]), 6, 'nothing is merged into the first, so it is not chosen');
  assert.strictEqual(choose([{ id: 5, away: 'x', into: 'y' }]), 0, 'nobody to keep');
  assert.strictEqual(choose([]), 0);
});

t('a press is checked against the groups Mench holds now', () => {
  const groups = [G(U(1), U(2), U(3)), G(U(10), U(11)), G(U(20), U(21), U(22))];
  const p = plan(groups, [{ keep: 1, merge: [2, 3] }, { keep: 11, merge: [10] }, { keep: 20, merge: [21], apart: [22] }]);
  assert.strictEqual(p.missing, 0);
  assert.deepStrictEqual(p.groups.map(g => [g.keep.id, g.merge.map(u => u.id), g.apart.map(u => u.id)]), [[1, [2, 3], []], [11, [10], []], [20, [21], [22]]]);
  assert.strictEqual(p.groups[0].merge[0].handle, 'u2', 'the entities are Mench\'s own rows, with their handles');
});

t('an entity that is not in the kept entity\'s group today is left out and counted', () => {
  const groups = [G(U(1), U(2)), G(U(10), U(11))];
  let p = plan(groups, [{ keep: 1, merge: [2, 11, 999] }]);
  assert.deepStrictEqual([p.groups[0].merge.map(u => u.id), p.missing], [[2], 2], 'an entity of another group, and one in no group');
  p = plan(groups, [{ keep: 999, merge: [2] }]);
  assert.deepStrictEqual([p.groups, p.missing], [[], 1], 'kept entity in no group: nothing is merged into it');
  p = plan(groups, [{ keep: 0, merge: [2] }]);
  assert.deepStrictEqual([p.groups, p.missing], [[], 1], 'nobody kept: nothing is merged');
  p = plan(groups, [{ keep: 1, merge: [1, 2, 2, '2'] }]);
  assert.deepStrictEqual(p.groups[0].merge.map(u => u.id), [2], 'the kept entity is never merged, and an entity is named once');
});

t('an entity is named once in a press, whatever the page sent', () => {
  const groups = [G(U(1), U(2), U(3)), G(U(10), U(11))];
  let p = plan(groups, [{ keep: 1, merge: [2] }, { keep: 3, merge: [1, 2] }]);
  assert.deepStrictEqual(p.groups.map(g => [g.keep.id, g.merge.map(u => u.id)]), [[1, [2]]], 'the entity kept first is not merged away after it');
  assert.strictEqual(p.missing, 2);
  p = plan(groups, [{ keep: 1, merge: [2], apart: [2, 3] }]);
  assert.deepStrictEqual([p.groups[0].merge.map(u => u.id), p.groups[0].apart.map(u => u.id)], [[2], [3]], 'merged, so not also set apart');
});

t('entities are set apart with nobody merged: the group is theirs', () => {
  const groups = [G(U(1), U(2), U(3)), G(U(10), U(11))];
  const p = plan(groups, [{ keep: 0, merge: [], apart: [2, 3, 10] }, { apart: [11] }]);
  assert.deepStrictEqual(p.groups.map(g => [g.keep, g.apart.map(u => u.id)]), [[null, [2, 3]], [null, [11]]]);
  assert.strictEqual(p.missing, 1, 'an entity of another group is not set apart with these');
});

t('what is not a list of groups asks for nothing', () => {
  for (const bad of [null, undefined, 'x', 7, {}, [null, 'x', 5, []], [{ keep: 'a', merge: 'b' }], [{ keep: -1, merge: [-2, 1.5, NaN] }]]) assert.deepStrictEqual(plan([G(U(1), U(2))], bad), { groups: [], missing: 0 });
  assert.strictEqual(plan([G(U(1), U(2))], Array.from({ length: 60 }, () => ({ keep: 1, merge: [2] }))).groups.length, 1);
});

// a stand-in for Mench and for apps/7688806.js: three groups, the second with an entity who is never merged away
function app({ groups, values = [], admins = new Set(), refuse = {} } = {}) {
  const did = [], asked = [];
  const now = { groups: groups || [G(U(1, 5, 1), U(2, 30, 0)), G(U(10, 2), U(11, 9)), G(U(20, 1), U(21, 2), U(22, 3))] };
  const q = async (sql, args) => {
    asked.push(sql);
    if (/FROM mench.active_intents p WHERE p.entity_creator = u.id/.test(sql)) return args[0].map(id => ({ id, creator: id === 2 ? 700 : id, since: '2026-01-0' + (id % 9 + 1) + 'T10:00:00.000Z', intents: id === 1 ? 4 : 0 }));
    if (/AS k FROM mench.active_links l/.test(sql)) return values.filter(v => args[1].includes(v.id));
    if (/SELECT id, handle, name FROM mench.active_entities u WHERE u\.id = ANY/.test(sql)) return [{ id: 3288, handle: 'EmailAddress', name: 'Email Address' }, { id: 4783, handle: 'Phone', name: 'Phone' }, { id: 700, handle: 'Guesty', name: 'Guesty' }].filter(r => args[0].includes(r.id));
    throw new Error('a question the stand-in does not know: ' + sql.slice(0, 80));
  };
  const uniq = { overlaps: async () => ({ groups: now.groups }), fields: async () => new Set([3288, 4783]),
    setApart: async (by, ids) => { did.push(['apart', by.domain, by.creator, ids]); now.groups = now.groups.map(g => ({ ...g, entities: g.entities.filter(u => !ids.includes(u.id)) })).filter(g => g.entities.length > 1); return ids.length; } };
  const merging = {
    standing: async (me, entities) => new Map(entities.map(u => [u.id, { links: u.links, away: admins.has(u.id) ? '@' + u.handle + ' holds the superpower of Ideation, so it is not merged away' : u.id === me.id ? 'You are not merged away' : '', into: admins.has(u.id) && u.id !== me.id ? 'Nothing is merged into @' + u.handle : '' }])),
    into: async (site, me, from, to) => {
      if (refuse[from]) throw new Say(refuse[from]);
      did.push(['merge', site.id, me.id, from, to]);
      now.groups = now.groups.map(g => ({ ...g, entities: g.entities.filter(u => u.handle !== from) })).filter(g => g.entities.length > 1);
      return { ok: true };
    } };
  const logged = [];
  return { a: make({ q, pub: { Say }, uniq, merging, Refuse, log: line => logged.push(line) }), did, asked, logged, now };
}
const SITE = { id: 2738 }, ADMIN = { id: 1, admin: true };

t('the page is for whoever may merge entities and read private values, signed in on the site: nobody else is told anything', async () => {
  for (const me of [null, { id: 5 }, { id: 5, admin: false }, { id: 5, powers: ['maymergeentities'] }, { id: 5, powers: ['mayreadprivatevalues'] }, { id: 1, admin: true, viaKey: true }, { id: 1, admin: true, viaLoop: true }]) {
    const x = app();
    assert.deepStrictEqual(await x.a.page(SITE, me), { ok: true, locked: true });
    assert.strictEqual(x.asked.length, 0, 'Mench was read for somebody who may not see it');
    await assert.rejects(x.a.submit(SITE, me, { confirmed: true, groups: [{ keep: 1, merge: [2] }] }), e => e instanceof Refuse);
    assert.strictEqual(x.did.length, 0);
    assert.strictEqual(await x.a.count(me), null);
  }
});

t('a page: each group with what it shares at its top, the busiest entity kept, and each entity\'s own values', async () => {
  const values = [{ id: 1, field: 3288, value: 'Ana@Example.com', k: 'ana@example.com' }, { id: 2, field: 3288, value: ' ana@example.com', k: 'ana@example.com' }, { id: 2, field: 4783, value: '604 555 0101', k: '16045550101' },
    { id: 10, field: 4783, value: '+1 (604) 555-0102', k: '16045550102' }, { id: 11, field: 4783, value: '6045550102', k: '16045550102' },
    { id: 20, field: 4783, value: '604-555-0103', k: '16045550103' }, { id: 21, field: 4783, value: '604 555 0103', k: '16045550103' }, { id: 21, field: 3288, value: 'x@example.com', k: 'x@example.com' }, { id: 22, field: 3288, value: 'X@example.com', k: 'x@example.com' }];
  const r = await app({ values }).a.page(SITE, { id: 99, admin: true });
  assert.deepStrictEqual([r.ok, r.size, r.left], [true, 10, { groups: 3, entities: 7, later: 0 }]);
  assert.deepStrictEqual(r.groups.map(g => g.entities.map(u => u.id)), [[2, 1], [11, 10], [22, 21, 20]], 'the pairs first, the busier pair before the quieter; in each the entity kept comes first');
  const [a, , c] = r.groups;
  assert.deepStrictEqual(a.share, [{ kind: 'email', field: 'Email Address', value: 'Ana@Example.com', entities: 2 }], 'the value as it was first written');
  assert.strictEqual(a.keep, 2, '30 links against 5 links and 4 intents');
  assert.deepStrictEqual([a.entities[1].links, a.entities[1].intents, a.entities[1].activity], [5, 4, 9]);
  assert.deepStrictEqual(a.entities[0].values, [{ kind: 'email', field: 'Email Address', value: ' ana@example.com', shared: true }, { kind: 'phone', field: 'Phone', value: '604 555 0101', shared: undefined }], 'its own phone number is its own');
  assert.deepStrictEqual(a.entities[0].by, { handle: 'Guesty', name: 'Guesty' }, 'who wrote the entity, where it was not itself');
  assert.strictEqual(a.entities[1].by, undefined);
  assert.ok(/^2026-01-0\dT/.test(a.entities[0].since));
  assert.deepStrictEqual(c.share.map(s => [s.kind, s.entities]), [['phone', 2], ['email', 2]], 'a group joined through two values says both, each with how many hold it');
  assert.strictEqual(c.keep, 22);
});

t('an entity never merged away is the one kept; one nothing is merged into is never chosen; the signed-in member is marked', async () => {
  let r = await app({ admins: new Set([10]) }).a.page(SITE, { id: 99, admin: true });
  const g = r.groups.find(x => x.entities.some(u => u.id === 10));
  assert.strictEqual(g.keep, 11, 'another holder of the superpower: nothing is merged into it, so the other entity is kept');
  assert.match(g.entities.find(u => u.id === 10).away, /superpower of Ideation/);
  assert.match(g.entities.find(u => u.id === 10).into, /Nothing is merged into/);
  r = await app().a.page(SITE, ADMIN);
  const mine = r.groups.find(x => x.entities.some(u => u.id === 1));
  assert.deepStrictEqual([mine.keep, mine.entities[0].id, mine.entities[0].me], [1, 1, true], 'the member looking is kept, though the other has more links');
});

t('entities left for later are named by the page: their groups are not shown, and are counted', async () => {
  const r = await app().a.page(SITE, ADMIN, { later: '11, 21,x,-4,11' });
  assert.deepStrictEqual(r.groups.map(g => g.entities.map(u => u.id).sort((a, b) => a - b)), [[1, 2]]);
  assert.deepStrictEqual(r.left, { groups: 3, entities: 7, later: 2 });
  const none = await app().a.page(SITE, ADMIN, { later: '1,10,20' });
  assert.deepStrictEqual([none.groups, none.left.later], [[], 3]);
});

t('with no two entities sharing a value the page is empty, and the menu reads 0', async () => {
  const x = app({ groups: [] });
  assert.deepStrictEqual(await x.a.page(SITE, ADMIN), { ok: true, size: 10, left: { groups: 0, entities: 0, later: 0 }, groups: [] });
  assert.strictEqual(await x.a.count(ADMIN), 0);
});

t('a press must be confirmed, and must ask for something Mench still holds', async () => {
  const x = app();
  for (const body of [null, {}, { groups: [{ keep: 1, merge: [2] }] }, { confirmed: 'true', groups: [{ keep: 1, merge: [2] }] }]) await assert.rejects(x.a.submit(SITE, ADMIN, body), e => e instanceof Say && !(e instanceof Refuse));
  await assert.rejects(x.a.submit(SITE, ADMIN, { confirmed: true, groups: [] }), /Nothing was changed/);
  await assert.rejects(x.a.submit(SITE, ADMIN, { confirmed: true, groups: [{ keep: 1, merge: [999] }] }), /no longer in the groups/);
  assert.strictEqual(x.did.length, 0);
});

t('a press: each entity merged into the one kept, as the member, on the site; the others set apart; what is left counted', async () => {
  const x = app();
  const r = await x.a.submit(SITE, ADMIN, { confirmed: true, groups: [{ keep: 2, merge: [1] }, { keep: 20, merge: [21], apart: [22] }, { keep: 0, apart: [10] }] });
  assert.deepStrictEqual(x.did, [['merge', 2738, 1, 'u1', 'u2'], ['merge', 2738, 1, 'u21', 'u20'], ['apart', 2738, 1, [22]], ['apart', 2738, 1, [10]]]);
  assert.deepStrictEqual([r.ok, r.merged, r.apart, r.groups, r.refused, r.missing, r.left], [true, 2, 2, 3, [], 0, { groups: 0, entities: 0 }]);
  assert.strictEqual(await x.a.count(ADMIN), 0, 'the menu reads what is left at once');
  assert.match(x.logged[0], /^member 1: 2 entities merged and 2 set apart in 3 groups; 0 groups left$/);
  assert.ok(!/@|example|555/.test(x.logged.join(' ')), 'no handle and no value in the log');
});

t('an entity the rules of a merge keep is named with why, and the rest goes on', async () => {
  const x = app({ refuse: { u21: '@u21 is a site, so it is not merged away' } });
  const r = await x.a.submit(SITE, ADMIN, { confirmed: true, groups: [{ keep: 20, merge: [21, 22] }, { keep: 11, merge: [10, 1] }] });
  assert.deepStrictEqual(r.refused, [{ handle: 'u21', into: 'u20', why: '@u21 is a site, so it is not merged away' }]);
  assert.deepStrictEqual([r.merged, r.apart, r.groups, r.missing], [2, 0, 2, 1], 'an entity of another group is not merged with these');
  assert.deepStrictEqual(x.did.map(d => d[3]), ['u22', 'u10']);
  assert.deepStrictEqual(r.left, { groups: 2, entities: 4 });
});

t('an error that is not a refusal stops the press and is not swallowed', async () => {
  const x = app();
  x.a = make({ q: async () => [], pub: { Say }, uniq: { overlaps: async () => ({ groups: x.now.groups }), fields: async () => new Set(), setApart: async () => 0 },
    merging: { standing: async () => new Map(), into: async () => { throw new Error('the database is away'); } }, Refuse });
  await assert.rejects(x.a.submit(SITE, ADMIN, { confirmed: true, groups: [{ keep: 2, merge: [1] }] }), /the database is away/);
});

// A page and a press on a scratch database, through apps/7688806.js as the server runs it
async function whole(url) {
  const { Pool } = require('pg'), fs = require('fs'), path = require('path');
  const pool = new Pool({ connectionString: url }), q = async (sql, args) => (await pool.query(sql, args)).rows, N = Number;
  try {
    await q('DROP SCHEMA IF EXISTS mench CASCADE');
    for (const f of ['schema.sql', 'first.sql']) await q(fs.readFileSync(path.join(__dirname, '..', 'db', f), 'utf8'));
    const ENTITY = 12274, REMOVAL = 44395, INCLUDE = 4230;
    const add = async (creator, type, o = {}) => N((await q(`SELECT mench.append(12274, $1, $2, p_entity_in => $3, p_entity_out => $4, p_intent_in => $5, p_intent_out => $6, p_value => $7, p_replaces => $8, p_num => $9) AS id`,
      [creator, type, o.ui ?? null, o.uo ?? null, o.pi ?? null, o.po ?? null, o.v ?? null, o.replaces ?? null, o.num ?? null]))[0].id);
    const entity = (h, by = ENTITY) => add(by, ENTITY, { v: '@' + h + '\nx\n' + h + '\nabout ' + h });
    const typed = async (h, kind) => { const id = await entity(h); await add(ENTITY, INCLUDE, { ui: kind, uo: id }); return id; };      // a type of link: an entity under one of the four kinds
    const FOLLOW = await typed('Follow', 32292), VIEW = await typed('ViewUser', 31777), FIELD = await entity('EmailAddress');
    const me = await entity('me'), boss = await entity('boss'), dee = await entity('dee'), dee2 = await entity('dee2'), sam = await entity('sam'), sam2 = await entity('sam2'), sam3 = await entity('sam3');
    for (const [u, v] of [[dee, 'Dee@Example.com'], [dee2, ' dee@example.com'], [sam, 'sam@example.com'], [sam2, 'sam@example.com'], [sam3, 'SAM@example.com'], [boss, 'sam@example.com']]) await add(ENTITY, INCLUDE, { ui: FIELD, uo: u, v });
    await add(me, FOLLOW, { ui: dee2, uo: me }); await add(sam, FOLLOW, { ui: dee2, uo: sam }); await add(dee2, 12273, { v: '#DeeNote\nHello' });
    await add(sam2, FOLLOW, { ui: sam, uo: sam2 });
    const pub = { Say, types: async () => ({ kinds: [{ key: 'views', types: [{ id: VIEW }] }] }) };
    const merging = require('./7688806')({ pool, q, pub, Refuse, born: require('../born'), ENTITY, REMOVAL, holdsAll: async id => id === boss || id === me, superAdmin: async who => !!who.admin, uniqueFields: async () => new Set([FIELD]) });
    const apart = new Set();
    const read = async () => {                                 // what apps/7660794.js reads, on a Mench whose fields have other numbers
      const rows = await q(`SELECT lower(btrim(l.value)) AS k, array_agg(DISTINCT l.entity_out) AS ids FROM mench.active_links l WHERE l.entity_in = $1 AND l.entity_out IS NOT NULL AND l.intent_in IS NULL AND l.entity_out <> ALL($2::bigint[]) GROUP BY 1 HAVING count(DISTINCT l.entity_out) > 1`, [FIELD, [...apart]]);
      const groups = [];
      for (const r of rows) groups.push({ share: ['EmailAddress'], entities: (await q(`SELECT id, handle, name, cover, (SELECT count(*) FROM mench.active_links x WHERE x.entity_in = u.id OR x.entity_out = u.id)::int AS links, 0 AS intents FROM mench.active_entities u WHERE id = ANY($1::bigint[]) ORDER BY id`, [r.ids])).map(u => ({ ...u, id: N(u.id) })) });
      return { groups };
    };
    const uniq = { overlaps: read, fields: async () => new Set([FIELD]), setApart: async (by, ids) => { for (const id of ids) apart.add(id); return ids.length; } };
    const a = make({ q, pub, uniq, merging, Refuse });
    const site = { id: ENTITY }, I = { id: me, admin: true };
    const page = await a.page(site, I);
    assert.deepStrictEqual(page.left, { groups: 2, entities: 6, later: 0 });
    const [pair, four] = page.groups;
    assert.deepStrictEqual(pair.entities.map(u => u.handle), ['dee2', 'dee'], 'the pair first; the entity with the most links and intents is kept and comes first');
    assert.deepStrictEqual([pair.keep, pair.entities[0].links, pair.entities[0].intents], [dee2, 3, 1], 'its email, two follows of it, and the intent it wrote');
    assert.deepStrictEqual(pair.share.map(s => [s.value, s.entities]), [['Dee@Example.com', 2]], 'the value as it was first written');
    assert.ok(pair.entities.every(u => u.values.length === 1 && u.values[0].shared === true));
    const bossRow = four.entities.find(u => u.handle === 'boss');
    assert.match(bossRow.away, /superpower of Ideation/); assert.match(bossRow.into, /Nothing is merged into/);
    assert.strictEqual(four.keep, sam, 'a holder of the superpower is not chosen: nothing is merged into it');
    // the press: the pair merged, two of the four merged, the boss asked for and refused, nobody set apart yet
    const done = await a.submit(site, I, { confirmed: true, groups: [{ keep: dee2, merge: [dee] }, { keep: sam, merge: [sam2, sam3, boss] }] });
    assert.deepStrictEqual([done.merged, done.apart, done.groups, done.missing], [3, 0, 2, 0]);
    assert.deepStrictEqual(done.refused.map(r => [r.handle, r.into]), [['boss', 'sam']]); assert.match(done.refused[0].why, /superpower of Ideation/);
    assert.deepStrictEqual((await q(`SELECT handle FROM mench.active_entities WHERE id = ANY($1::bigint[]) ORDER BY id`, [[dee, dee2, sam, sam2, sam3, boss]])).map(r => r.handle), ['boss', 'dee2', 'sam'], 'three entities ended');
    assert.deepStrictEqual((await q(`SELECT value FROM mench.active_links WHERE entity_in = $1 AND entity_out = $2`, [FIELD, dee2])).map(r => r.value), ['Dee@Example.com'], 'the kept entity holds the address once, the first written');
    assert.strictEqual(N((await q(`SELECT entity_creator AS creator FROM mench.interactions WHERE entity_type = 4230 AND value LIKE '% merged into %' ORDER BY id LIMIT 1`))[0].creator), me, 'written as the member who pressed');
    assert.deepStrictEqual(done.left, { groups: 1, entities: 2 }, 'the boss and the entity kept still share the address');
    // set apart: the group is gone, and the app has nothing left
    const again = await a.page(site, I);
    assert.deepStrictEqual(again.groups.map(g => g.entities.map(u => u.handle).sort()), [['boss', 'sam']]);
    const last = await a.submit(site, I, { confirmed: true, groups: [{ keep: 0, apart: [boss] }] });
    assert.deepStrictEqual([last.merged, last.apart, last.left], [0, 1, { groups: 0, entities: 0 }]);
    assert.deepStrictEqual((await a.page(site, I)).groups, []);
    passed++;
  } finally { await pool.end(); }
}
if (process.env.MENCH_TEST_PG) waiting.push(whole(process.env.MENCH_TEST_PG).catch(e => { console.error('FAILED: a page and a press on a scratch database\n  ' + (e.stack || e.message)); process.exitCode = 1; }));

Promise.all(waiting).then(() => console.log('duplicate contacts: ' + passed + ' passed' + (process.env.MENCH_TEST_PG ? '' : ' (set MENCH_TEST_PG to a scratch database for a page and a press through the real merge)')));
