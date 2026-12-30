// What anybody may read of an entity (5736774.facts.js): where it is, and its facts. With MENCH_TEST_PG, the name of a scratch database, asked of a Mench. Run: node --test apps/5736774.facts.test.js
// What Mench is, in full: https://mench.com/about
'use strict';
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const facts = require('./5736774.facts'), born = require('../born'), pub = require('../publish'), ID = require('../ids'), mench = require('../interactions'), N = Number;

if (process.env.MENCH_TEST_PG) test('on a Mench: a place says where it is and what is said of it for everybody, and nothing else', async () => {
  const { Pool } = require('pg'), pool = new Pool({ connectionString: process.env.MENCH_TEST_PG }), q = async (sql, args) => (await pool.query(sql, args)).rows;
  try {
    await q('DROP SCHEMA IF EXISTS mench CASCADE'); for (const f of ['schema.sql', 'first.sql']) await q(fs.readFileSync(path.join(__dirname, '..', 'db', f), 'utf8')); born.forget();
    const site = ID.ENTITY, entity = (handle, name = handle, cover = '') => mench.write(q, site, site, ID.ENTITY, { value: mench.entityOf({ handle, name, cover }) }), put = (up, down, type = ID.INCLUDE, more = {}) => mench.write(q, site, site, type, { entity_in: up, entity_out: down, ...more });
    assert.deepStrictEqual(await facts.of(q, site), { where: [], facts: [] }, 'on a Mench with no list of facts nothing is said'); assert.strictEqual(await facts.rank(q, 'u'), 'NULL::bigint');
    const have = async (h, n) => N(await born.idOf(q, h)) || entity(h, n), locate = ID.LOCATE_ENTITY; await q(`SELECT mench.append(12274, 12274, 12274, p_id => $1, p_value => $2)`, [locate, mench.entityOf({ handle: 'LocateEntity', name: 'Locate Entity' })]); await put(ID.FOLLOWS, locate);
    const all = await have('Encyclopedia'), list = await have('Facts'), [people, size, capital, phone] = [await entity('Population'), await entity('Area'), await entity('Capital'), await entity('TheirPhone')], cities = await entity('Cities'); for (const [i, f] of [people, size, capital].entries()) await put(list, f, ID.INCLUDE, { num: i + 1, value: f === size ? 'km²' : undefined }); if (!(await mench.entities(q, { id: ID.DATA_DECIMAL }, 'id')).length) await q(`SELECT mench.append(12274, 12274, 12274, p_id => $1, p_value => '@DataDecimal')`, [ID.DATA_DECIMAL]); await put(ID.DATA_DECIMAL, people); await put(ID.DATA_DECIMAL, size); await put(all, cities);
    const [sun, earth, canada, bc, van, vancouver2] = [await entity('Sun'), await entity('Earth', 'Planet Earth', '🌍'), await entity('Canada'), await entity('BritishColumbia', 'British Columbia'), await entity('Vancouver'), await entity('VancouverWA', 'Vancouver')]; for (const [up, down] of [[sun, earth], [earth, canada], [canada, bc], [bc, van]]) await put(up, down, locate);
    await put(people, van, ID.INCLUDE, { value: '662248' }); await put(size, van, ID.INCLUDE, { value: '115.18' }); await put(phone, van, ID.INCLUDE, { value: '+1 604 555 0123' }); await put(capital, canada, ID.INCLUDE, { value: '@' + van + ' @' + bc }); await put(cities, van, ID.INCLUDE, { num: 7 }); await put(cities, vancouver2, ID.INCLUDE, { num: 9000 }); born.forget();
    const v = await facts.of(q, van); assert.deepStrictEqual(v.where.map(x => x.handle), ['Earth', 'Canada', 'BritishColumbia'], 'the last three, the widest first'); assert.deepStrictEqual(v.where[0], { handle: 'Earth', name: 'Planet Earth', cover: '🌍' });
    assert.deepStrictEqual(v.facts, [{ handle: 'Population', name: 'Population', holds: 'decimal', value: '662248' }, { handle: 'Area', name: 'Area', holds: 'decimal km²', value: '115.18' }], 'in the order of the list, with what a number counts, and no phone number');
    assert.deepStrictEqual((await facts.of(q, canada)).facts, [{ handle: 'Capital', name: 'Capital', holds: 'text', value: '', to: [{ handle: 'Vancouver', name: 'Vancouver', cover: '' }, { handle: 'BritishColumbia', name: 'British Columbia', cover: '' }] }]);
    assert.deepStrictEqual(await facts.told(q, van), [{ field: 'Locate Entity', value: '@Earth, @Canada, @BritishColumbia' }, { field: 'Population', value: '662248' }, { field: 'Area', value: '115.18 km²' }]);
    // what is suggested after an @: what everybody knows first, then whoever is there, then what fewer know
    await entity('Vanessa'); const known = await entity('Vantaa'); await put(cities, known, ID.INCLUDE, { num: 50000 }); const rank = await facts.rank(q, 'u'), names = async typed => (await pub.suggest(q, '@', typed, null, 'true', [], { rank })).map(x => x.name); assert.deepStrictEqual(await names('van'), ['Vancouver', 'VancouverWA', 'Vanessa', 'Vantaa']);
  } finally { await pool.end(); }
});
