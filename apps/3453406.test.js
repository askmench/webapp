// apps/3453406.js: what a member presses on an entity. Here: Follow on a superpower, which gives nothing and says which one to ask for. What Mench is, in full: https://mench.com/about
// With a scratch PostgreSQL database named in MENCH_TEST_PG, it is pressed on a real one.
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path'), N = Number;
const make = require('./3453406'), rightsOf = require('../rights');
let n = 0;

// the refusal of a Follow names the superpower, for whoever is signed in themselves: never for a key, an agent or a loop
{
  const me = { id: 5 }, key = { id: 6, viaKey: true }, loop = { id: 7, viaLoop: true }, says = rightsOf.shutPower(me, '77', 'It cannot be followed'); rightsOf.shutPower(key, 77, 'no'); rightsOf.shutPower(loop, 77, 'no');
  assert.deepStrictEqual([says, me.lacks, rightsOf.isNo(says), key.lacks, loop.lacks], ['It cannot be followed', { action: '', space: 0, waits: false, power: 77 }, true, undefined, undefined]); n++;
}

(async () => {
  if (process.env.MENCH_TEST_PG) await onADatabase(process.env.MENCH_TEST_PG.split(' ')[0]);
  console.log('Follow on a superpower: ' + n + ' tests passed' + (process.env.MENCH_TEST_PG ? '' : ' (set MENCH_TEST_PG to a scratch database to try all of it)'));
})().catch(e => { console.error(e); process.exitCode = 1; });

// Boss administers the site, and Ana is a member. Painting is a superpower that gives the key action of painting walls
async function onADatabase(url) {
  const { Pool } = require('pg'), pool = new Pool({ connectionString: url, max: 4 }), q = async (sql, args) => (await pool.query(sql, args)).rows, ID = require('../ids'), mench = require('../interactions'), born = require('../born'), pub = require('../publish');
  try {
    await q('DROP SCHEMA IF EXISTS mench CASCADE'); for (const f of ['schema.sql', 'first.sql']) await q(fs.readFileSync(path.join(__dirname, '..', 'db', f), 'utf8')); born.forget(); await q(`SELECT setval('mench.interactions_id_seq', (SELECT max(id) FROM mench.interactions))`);
    const site = { id: ID.ENTITY, handle: 'Site', name: 'Site' }, E = {}, entity = async h => (E[h] = N(await mench.write(q, site.id, site.id, ID.ENTITY, { value: mench.entityOf({ handle: h, name: h }) }))), under = (by, up, one) => mench.write(q, site.id, by, ID.INCLUDE, { entity_in: up, entity_out: one });
    if (!(await mench.entities(q, { id: ID.FOLLOW }, 'id')).length) { await q('SELECT mench.append(12274, 12274, 12274, p_id => $1, p_value => $2)', [ID.FOLLOW, '@Follow\n+@\nFollow']); await under(site.id, ID.FOLLOWS, ID.FOLLOW); }      // (the type of a Follow, where a new Mench does not begin with it)
    const PAINT = 'MayPaint' + 'Walls';
    for (const h of ['Superpowers', 'KeyActions', 'SuperpowerOfIdeation', 'SuperpowerOfPainting', PAINT, 'Boss', 'Ana', 'Shed']) await entity(h);
    for (const [up, one] of [['Superpowers', 'SuperpowerOfIdeation'], ['Superpowers', 'SuperpowerOfPainting'], ['KeyActions', PAINT], [PAINT, 'SuperpowerOfPainting'], ['SuperpowerOfIdeation', 'Boss']]) await under(site.id, E[up], E[one]);
    require('../memory').forget(); const rights = rightsOf({ q, admins: new Set([E.Boss]) });
    const social = make({ powered: rights.held, asks: async id => ((await rights.powers()).some(p => p.id === N(id) && p.born !== rightsOf.IDEATION) ? N(id) : 0), pool, q, pub, LIMITS: [], OPEN: 'true' });
    const follows = async (who, of) => (await mench.links(q, { entity_type: [ID.FOLLOW, ID.SUBSCRIBE], entity_in: E[of], entity_out: E[who], alone: true }, 'l.id')).length;
    const press = async (me, verb, of) => { try { return await social.act(site, me, { verb, entity: of, on: true }); } catch (e) { return { no: e instanceof pub.Refuse, says: e.message, asks: rightsOf.isNo(e.message) ? (me.lacks || {}).power : undefined }; } };
    // a member's Follow of a superpower is refused and gives nothing: what the refusal is told to lack is that superpower, which can then be asked for
    const ana = () => ({ id: E.Ana, handle: 'Ana' }), said = /is given by .*, so it cannot be followed$/;
    let me = ana(), r = await press(me, 'follow', 'SuperpowerOfPainting'); assert.ok(r.no && said.test(r.says), r.says); assert.deepStrictEqual([r.asks, me.lacks, await follows('Ana', 'SuperpowerOfPainting'), ((await rights.of(E.Ana)).powers || []).length], [E.SuperpowerOfPainting, { action: '', space: 0, waits: false, power: E.SuperpowerOfPainting }, 0, 0]); n++;
    // ...not of the one that is all of them, nor of a key action, nor by Subscribe, nor through a key: those are refused as ever, and nothing is offered
    for (const [who, verb, of] of [[ana(), 'follow', 'SuperpowerOfIdeation'], [ana(), 'follow', PAINT], [ana(), 'subscribe', 'SuperpowerOfPainting'], [{ ...ana(), viaKey: true }, 'follow', 'SuperpowerOfPainting']]) { r = await press(who, verb, of); assert.ok(r.no && said.test(r.says), verb + ' ' + of + ': ' + r.says); assert.deepStrictEqual([r.asks, who.lacks, await follows('Ana', of)], [undefined, undefined, 0], verb + ' ' + of); } n++;
    // the page of a superpower is told that its Follow asks, for a member; not for an administrator, and not of anything else
    assert.deepStrictEqual([(await social.around(ana(), E.SuperpowerOfPainting)).asks, (await social.around({ id: E.Boss, admin: true }, E.SuperpowerOfPainting)).asks, (await social.around(ana(), E.SuperpowerOfIdeation)).asks, (await social.around(ana(), E.Shed)).asks, (await social.around({ ...ana(), viaKey: true }, E.SuperpowerOfPainting)).asks], [E.SuperpowerOfPainting, undefined, undefined, undefined, undefined]); n++;
    // anything else is followed as ever, and an administrator's own Follow of a superpower is written
    r = await press(ana(), 'follow', 'Shed'); assert.deepStrictEqual([r.ok, r.on, await follows('Ana', 'Shed')], [true, true, 1]);
    r = await press({ id: E.Boss, handle: 'Boss', admin: true }, 'follow', 'SuperpowerOfPainting'); assert.deepStrictEqual([r.ok, r.on, await follows('Boss', 'SuperpowerOfPainting')], [true, true, 1]); n++;
  } finally { await pool.end(); }
}
