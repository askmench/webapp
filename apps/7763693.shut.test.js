// An address that is closed, and a robot that is kept out (apps/7763693.shut.js): both as Mench lists them. Run: node apps/7763693.shut.test.js
// What Mench is, in full: https://mench.com/about
'use strict';
const test = require('node:test'), assert = require('node:assert'), ID = require('../ids'), N = Number;
if (process.env.MENCH_TEST_PG) test('who is turned away follows the two lists, and nobody else is', async () => {
  const fs = require('fs'), path = require('path'), { Pool } = require('pg'), born = require('../born'), pool = new Pool({ connectionString: process.env.MENCH_TEST_PG, options: '-c mench.bulk=on' }), q = async (sql, args) => (await pool.query(sql, args)).rows, H = {};
  const add = async (type, c = {}) => N((await q('SELECT mench.append(1, 1, $1, p_entity_in => $2, p_entity_out => $3, p_value => $4) AS id', [type, c.ui || null, c.uo || null, c.v || null]))[0].id), entity = async (h, name = h) => { H[h] = await add(ID.ENTITY, { v: '@' + h + '\n\n' + name }); };
  try {
    await q('DROP SCHEMA IF EXISTS mench CASCADE'); await q(fs.readFileSync(path.join(__dirname, '../db/schema.sql'), 'utf8')); born.forget();
    await entity('Owner'); await entity('ClosedDomains'); await entity('RobotsKeptOut'); await entity('OldAddress', 'App.Example.com'); await entity('BadBot'); await entity('Bo');
    await add(ID.INCLUDE, { ui: H.ClosedDomains, uo: H.OldAddress }); await add(ID.INCLUDE, { ui: H.RobotsKeptOut, uo: H.BadBot }); await add(ID.INCLUDE, { ui: H.RobotsKeptOut, uo: H.Bo });
    const it = require('./7763693.shut')({ q, made: (key, make) => make(), idsOf: born.idsOf }), ask = (host, agent = 'Mozilla/5.0 Chrome/140') => it.turnedAway({ headers: { host, 'user-agent': agent } });
    assert.deepStrictEqual([await ask('app.example.com'), await ask('APP.example.com:443'), await ask('example.com'), await ask('myapp.example.com')], ['closed', 'closed', '', ''], 'the address whole, and no other');
    assert.deepStrictEqual([await ask('example.com', 'Mozilla/5.0 (compatible; BadBot/1.0; +https://bad.example)'), await ask('example.com', 'Mozilla/5.0 (compatible; GoodBot/2.1)'), await ask('example.com', '')], ['robot', '', ''], 'a name of two letters keeps nobody out');
    assert.strictEqual(await it.robotsTxt(), 'User-agent: badbot\nDisallow: /\n');
    const none = require('./7763693.shut')({ q, made: (key, make) => make(), idsOf: async () => ({}) }); assert.deepStrictEqual([await none.turnedAway({ headers: { host: 'app.example.com' } }), await none.robotsTxt()], ['', ''], 'a Mench without the lists turns nobody away');
  } finally { await q('DROP SCHEMA IF EXISTS mench CASCADE'); await pool.end(); }
});
