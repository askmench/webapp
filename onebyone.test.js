// A list that says several things of one entity says each by a link of its own (onebyone.js). With MENCH_TEST_PG, the name of a scratch database, on a Mench. Run: node --test onebyone.test.js
// What Mench is, in full: https://mench.com/about
'use strict';
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const oneByOne = require('./onebyone'), born = require('./born'), pub = require('./publish'), ID = require('./ids'), mench = require('./interactions'), N = Number;

test('what is typed at once is taken one by one, and nothing twice', () => {
  assert.deepStrictEqual(['google.com gstatic.com', ' inbox,msg, phone\nmsg ', '@7 @12', 'one', '', null].map(v => oneByOne.parts(v)), [['google.com', 'gstatic.com'], ['inbox', 'msg', 'phone'], ['@7', '@12'], ['one'], [], []]);
  assert.deepStrictEqual([oneByOne.parts('near the sea, quiet,near the sea', ','), oneByOne.parts('Airbnb: LISTED\n Vrbo: FAILED, STALE \n', '↵'), oneByOne.cut('a, a', ',')], [['near the sea', 'quiet'], ['Airbnb: LISTED', 'Vrbo: FAILED, STALE'], ['a', 'a']], 'where its list says what stands between two of them, by that alone');
});

if (process.env.MENCH_TEST_PG) test('on a Mench: several things stand beside one another in such a list, however they came there, and in no other', async () => {
  const { Pool } = require('pg'), pool = new Pool({ connectionString: process.env.MENCH_TEST_PG }), q = async (sql, args) => (await pool.query(sql, args)).rows;
  try {
    await q('DROP SCHEMA IF EXISTS mench CASCADE'); for (const f of ['schema.sql', 'first.sql']) await q(fs.readFileSync(path.join(__dirname, 'db', f), 'utf8')); born.forget();
    const site = ID.ENTITY, me = { id: ID.INTENT, admin: true }, U = {}, entity = async h => (U[h] = await mench.write(q, site, site, ID.ENTITY, { value: mench.entityOf({ handle: h, name: h }) })), put = (up, down, by, more = {}) => mench.write(q, site, by, ID.INCLUDE, { entity_in: U[up], entity_out: U[down], ...more });
    for (const h of ['SaidOneByOne', 'Addresses', 'Plain', 'Google', 'Messages', 'Kind', 'Tags']) await entity(h); await put('Addresses', 'Google', me.id, { num: 2, value: 'google.com gstatic.com' }); await put('Plain', 'Google', me.id, { num: 1, value: 'two words' });
    assert.strictEqual(await oneByOne.sweep({ q, pool, site }), 0, 'no list is one of them yet'); await put('SaidOneByOne', 'Addresses', site); await put('SaidOneByOne', 'Tags', site, { value: ',' }); await put('Tags', 'Google', me.id, { value: 'by the sea, quiet' }); born.forget(); assert.deepStrictEqual([...await oneByOne.lists(q)], [[U.Addresses, ''], [U.Tags, ',']]);
    const says = async (list, who) => (await mench.links(q, { entity_in: U[list], entity_out: U[who], alone: true }, 'value, num, entity_creator AS by', 'id')).map(l => [l.value, l.num === null ? null : N(l.num), N(l.by)]), by = me.id;
    // what one link said there before
    assert.strictEqual(await oneByOne.sweep({ q, pool, site }), 1); assert.deepStrictEqual([await says('Addresses', 'Google'), await says('Plain', 'Google')], [[['google.com', 2, by], ['gstatic.com', 2, by]], [['two words', 1, by]]], 'each in the name of whoever said them, at the place they had; what stands in any other list stays one thing');
    assert.strictEqual(await oneByOne.sweep({ q, pool, site }), 0); await put('Addresses', 'Google', site, { value: 'gstatic.com, google.com' }); assert.strictEqual(await oneByOne.sweep({ q, pool, site }), 1); assert.strictEqual((await says('Addresses', 'Google')).length, 2, 'what is said already is not said twice');
    // by hand: a second one beside the first, several at once, and one that is changed
    const manage = require('./apps/31912')({ pool, q, pub }), add = (list, who, value) => manage.addLink({ id: site }, me, { of: U[list], side: 'under', who: '@' + who, value, num: '3' });
    await add('Addresses', 'Messages', 'inbox'); assert.strictEqual((await add('Addresses', 'Messages', 'msg, phone inbox')).interactions, 2); assert.deepStrictEqual((await says('Addresses', 'Messages')).map(x => x[0]), ['inbox', 'msg', 'phone']);
    await assert.rejects(add('Addresses', 'Messages', 'phone'), pub.Say, 'the same is not said twice'); await add('Plain', 'Messages', 'a b'); await assert.rejects(add('Plain', 'Messages', 'c'), pub.Say, 'in any other list an entity stands once'); assert.deepStrictEqual((await says('Plain', 'Messages')).map(x => x[0]), ['a b']); await add('Tags', 'Messages', 'by the sea, very quiet'); assert.deepStrictEqual([await says('Tags', 'Messages'), (await says('Tags', 'Google')).length], [[['by the sea', 3, by], ['very quiet', 3, by]], 1], 'by the mark its list says; and what a connected app said there is left to what brings it in');
    const [l] = await mench.links(q, { entity_in: U.Addresses, entity_out: U.Messages, value: 'msg' }, 'id'); assert.strictEqual(await manage.setLink({ id: site }, me, { id: l.id, value: 'msg talk', num: 3 }, U.Addresses), 2); assert.deepStrictEqual((await says('Addresses', 'Messages')).map(x => x[0]).sort(), ['inbox', 'msg', 'phone', 'talk']);
    // in a list that is brought in, and from the tray
    const many = require('./apps/31912.many')({ q, pool }).many, kind = { key: 'k', id: U.Kind, links: [['@Addresses', '', 'a.com b.com', 4], ['@Plain', '', 'x y', 4]] }; assert.strictEqual((await many({ id: site }, me, { entities: [kind] })).links, 3); assert.strictEqual((await many({ id: site }, me, { entities: [kind] })).links, 0, 'and sent again it changes nothing');
    const registry = require('./registry'), tray = [['Addresses', 'Kind', 4, 'b.com'], ['Addresses', 'Kind', 4, 'c.com'], ['Plain', 'Kind', 4, 'z']]; assert.strictEqual((await registry.write(pool, { domain: site, creator: site, by: '', links: tray })).links, 1, 'what is not said there yet, and no entity twice in any other list');
    assert.strictEqual((await registry.write(pool, { domain: site, creator: site, by: '', links: tray })).links, 0); assert.deepStrictEqual([(await says('Addresses', 'Kind')).map(x => x[0]), (await says('Plain', 'Kind')).map(x => x[0])], [['a.com', 'b.com', 'c.com'], ['x y']]);
    // whoever reads the list has each entity once, with all that is said of it
    assert.deepStrictEqual((await require('./entities').under(q, U.Addresses)).map(x => [x.handle, [...x.values].sort(), x.values.includes(x.value)]), [['Google', ['google.com', 'gstatic.com'], true], ['Messages', ['inbox', 'msg', 'phone', 'talk'], true], ['Kind', ['a.com', 'b.com', 'c.com'], true]]); assert.deepStrictEqual((await require('./entities').under(q, U.Plain)).map(x => 'values' in x), [false, false, false]);
  } finally { await pool.end(); }
});
