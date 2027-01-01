// Which apps work together (12761238.js). With MENCH_TEST_PG, the name of a scratch database, asked of a Mench. Run: node --test apps/12761238.test.js
// What Mench is, in full: https://mench.com/about
'use strict';
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const fits = require('./12761238'), born = require('../born'), ID = require('../ids'), mench = require('../interactions'), N = Number;

test('only one whose maker says what works with it is a category, and it holds what is there, in order', () => {
  const fit = new Map([[1, { with: [2, 9, 3], page: 'https://guesty.example/partners' }], [2, { with: [1], page: '' }], [3, { with: [9], page: 'https://x.example' }], [8, { with: [1], page: 'https://gone.example' }], [4, { with: [1, 2, 3], page: 'https://hostaway.example' }]]);
  const apps = [{ id: '1', handle: 'Guesty', name: 'Guesty' }, { id: 2, handle: 'PriceLabs', name: 'PriceLabs' }, { id: 3, handle: 'Nuki' }, { id: 4, handle: 'HostawayPMS', name: 'Hostaway' }];
  assert.deepStrictEqual(fits.hubs(fit, apps).map(({ name, ...g }) => [name.replace(/^.*\{\}|\{\}.*$/g, ''), g]), [['Works with Hostaway', { handle: 'HostawayPMS', app: 'Hostaway', holds: ['Guesty', 'PriceLabs', 'Nuki'], fits: 'https://hostaway.example' }], ['Works with Guesty', { handle: 'Guesty', app: 'Guesty', holds: ['PriceLabs', 'Nuki'], fits: 'https://guesty.example/partners' }]]);
  assert.deepStrictEqual(fits.hubs(new Map(), apps), []);
});

if (process.env.MENCH_TEST_PG) test('on a Mench: two apps that work together are read from either end, the best known first, and where that is said', async () => {
  const { Pool } = require('pg'), pool = new Pool({ connectionString: process.env.MENCH_TEST_PG }), q = async (sql, args) => (await pool.query(sql, args)).rows;
  try {
    await q('DROP SCHEMA IF EXISTS mench CASCADE'); for (const f of ['schema.sql', 'first.sql']) await q(fs.readFileSync(path.join(__dirname, '..', 'db', f), 'utf8')); const again = () => { born.forget(); require('../memory').forget(); }; again();
    const site = ID.ENTITY, U = {}, entity = async h => (U[h] = await mench.write(q, site, site, ID.ENTITY, { value: mench.entityOf({ handle: h, name: h }) })), put = (up, down, more = {}) => mench.write(q, site, site, ID.INCLUDE, { entity_in: U[up], entity_out: U[down], ...more });
    for (const h of ['Guesty', 'PriceLabs', 'Nuki', 'Turno', 'Alone']) await entity(h); assert.strictEqual((await fits.all(q)).size, 0, 'nothing where Mench has no such field');
    for (const h of ['Integrations', 'IntegrationsPage']) await entity(h); again(); const says = { value: '@' + U.Integrations }, pair = async (a, b, [x, y]) => { await put(b, a, { ...says, num: x }); await put(a, b, { ...says, num: y }); };      // (how well known each is)
    await pair('Guesty', 'Nuki', [1, 9]); await pair('Guesty', 'PriceLabs', [1, 2]); await put('Turno', 'PriceLabs', { ...says, num: 2 }); await put('IntegrationsPage', 'Guesty', { value: 'https://guesty.example/partners' }); await put('IntegrationsPage', 'Alone', { value: 'https://alone.example' }); await put('IntegrationsPage', 'Nuki', { value: 'javascript:alert(1)' }); again();
    const names = new Map(Object.entries(U).map(([h, id]) => [N(id), h])), all = async () => Object.fromEntries([...await fits.all(q)].map(([id, x]) => [names.get(id), [x.with.map(i => names.get(i)).join(' '), x.page]])), was = await all();
    assert.deepStrictEqual(was, { Guesty: ['PriceLabs Nuki', 'https://guesty.example/partners'], Nuki: ['Guesty', ''], PriceLabs: ['Guesty Turno', ''], Turno: ['PriceLabs', ''] }, 'one that only one of the two says is read from both, and nothing but an address on the web is where it is said');
    const [tie] = await mench.links(q, { entity_in: U.Guesty, entity_out: U.Nuki, entity_type: ID.INCLUDE }, 'l.id'), [back] = await mench.links(q, { entity_in: U.Nuki, entity_out: U.Guesty, entity_type: ID.INCLUDE }, 'l.id'); await mench.takeBack(q, site, site, [N(tie.id), N(back.id)]); again(); assert.strictEqual((await all()).Guesty[0], 'PriceLabs', 'and one that is taken back is gone');
  } finally { await pool.end(); }
});
