// Which city a home lies in (3900164.places.js). With MENCH_TEST_PG, the name of a scratch database, homes are laid in the places of a Mench. Run: node --test apps/3900164.places.test.js
// What Mench is, in full: https://mench.com/about
'use strict';
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const { called, due, finder, lay } = require('./3900164.places'), born = require('../born'), ID = require('../ids'), mench = require('../interactions'), N = Number;

test('a place goes by its name, however it is spelled, or by its letters', () => {
  const all = [{ id: 1, name: 'British Columbia', codes: ['BC'] }, { id: 2, name: 'Québec', codes: ['QC'] }, { id: 3, name: 'United States', codes: ['US', 'USA'], was: ['The States'] }], of = v => (called(all, v) || { id: 0 }).id;
  assert.deepStrictEqual(['BC', 'bc ', 'british columbia', 'Quebec', 'QUÉBEC', 'USA', 'us', 'The States', 'Alberta', '', null].map(of), [1, 1, 1, 2, 2, 3, 3, 3, 0, 0, 0]);
});
test('a link is written once, a new address takes the place of the old one, and what somebody said by hand stands', () => {
  const link = (id, home, at, by = 7) => ({ id, home, at, by }), of = (at, ...links) => due([{ id: 1, at }], links, [7, 6]).map(x => [x.at, x.old]);
  assert.deepStrictEqual([of(50), of(50, link(9, 1, 50)), of(51, link(9, 1, 50)), of(51, link(9, 1, 50, 6)), of(0, link(9, 1, 50)), of(0)], [[[50, 0]], [], [[51, 9]], [[51, 9]], [[0, 9]], []]);
  assert.deepStrictEqual([of(50, link(8, 1, 51, 2)), of(50, link(8, 1, 51, 2), link(9, 1, 50)), of(50, link(9, 1, 50), link(10, 1, 50)), of(50, link(9, 1, 51), link(10, 1, 52))], [[], [[0, 9]], [[0, 10]], [[50, 9], [0, 10]]], 'of two of its own one is left');
});
test('homes are laid at the end of a whole reading, and at the first look after a start, which makes up for a reading that was cut short', () => {
  const read = f => fs.readFileSync(path.join(__dirname, f), 'utf8'); assert.match(read('3900164.pmsimport.js'), /if \(\(whole \|\| spec\.people\) && !theirs\) \{ const n = await places\.lay\(q, \{ site: c\.site, by: c\.by,/);
  const look = read('3900164.js').split('async function glance(')[1].split('lookSaid.add(')[0]; assert.match(look, /if \(!lookSaid\.has\(conn\.id\)\) \{ const n = await places\.lay\(q, \{ site: conn\.site, by: N\(conn\.id\),[^\n]*\}, homes\);/); assert.match(look, /if \(h\) homes\.push\(N\(h\.obj\)\)/);
});
if (process.env.MENCH_TEST_PG) test('on a Mench: each home lies in its city, or in its province where the city is not there yet, and a second time nothing is written', async () => {
  const { Pool } = require('pg'), { addMany } = require('./3900164.pmsimport'), pool = new Pool({ connectionString: process.env.MENCH_TEST_PG }), q = async (sql, args) => (await pool.query(sql, args)).rows;
  try {
    await q('DROP SCHEMA IF EXISTS mench CASCADE'); for (const f of ['schema.sql', 'first.sql']) await q(fs.readFileSync(path.join(__dirname, '..', 'db', f), 'utf8')); born.forget();
    await q(`SELECT mench.append(12274, 12274, 12274, p_id => $1, p_value => $2)`, [ID.LOCATE_ENTITY, mench.entityOf({ handle: 'LocateEntity', name: 'Locate Entity' })]); const site = ID.ENTITY, put = (up, down, type = ID.INCLUDE, value) => mench.write(q, site, site, type, { entity_in: up, entity_out: down, value }); await put(ID.FOLLOWS, ID.LOCATE_ENTITY);
    const at = {}, E = async (handle, name = handle) => (at[handle] = N(await born.idOf(q, handle)) || N(await mench.write(q, site, site, ID.ENTITY, { value: mench.entityOf({ handle, name }) }))), lies = (up, down) => put(at[up], at[down], ID.LOCATE_ENTITY);
    for (const [h, name] of [['Countries'], ['ISOCode'], ['Canada'], ['USA', 'United States'], ['BritishColumbia', 'British Columbia'], ['WashingtonState', 'Washington'], ['Vancouver'], ['VancouverWA', 'Vancouver'], ['City'], ['State'], ['Country'], ['Conn'], ['Ann'], ['One', 'Listing'], ['Two', 'Listing'], ['Three', 'Listing'], ['Four', 'Listing'], ['Five', 'Listing']]) await E(h, name); born.forget();
    for (const [h, code] of [['Canada', 'CA'], ['Canada', 'CAN'], ['USA', 'US'], ['USA', 'USA'], ['BritishColumbia', 'CA-BC'], ['WashingtonState', 'US-WA']]) await put(at.ISOCode, at[h], ID.INCLUDE, code); await put(at.Countries, at.Canada); await put(at.Countries, at.USA); for (const [up, down] of [['Canada', 'BritishColumbia'], ['USA', 'WashingtonState'], ['BritishColumbia', 'Vancouver'], ['WashingtonState', 'VancouverWA']]) await lies(up, down);
    const of = finder(q); assert.deepStrictEqual([await of('Vancouver', 'BC', 'Canada'), await of('Vancouver', 'WA', 'US'), await of('Whistler', 'British Columbia', 'CA'), await of('', '', 'Canada'), await of('Vancouver', 'BC', 'Mexico')], [at.Vancouver, at.VancouverWA, at.BritishColumbia, at.Canada, 0]);
    assert.deepStrictEqual([await of('vancouver', '', 'Canada'), await of('Vancouver', 'Somewhere', 'USA'), await of('.', '', 'Canada'), await of('Bangkok', '', 'Canada')], [at.Vancouver, at.VancouverWA, at.Canada, at.Canada], 'with no state a city is looked for in the whole country'); await E('VancouverON', 'Vancouver'); await E('Ontario'); await lies('Canada', 'Ontario'); await lies('Ontario', 'VancouverON'); assert.strictEqual(await finder(q)('Vancouver', '', 'Canada'), at.Canada, 'two of that name: neither is guessed');
    const say = (home, ...words) => Promise.all(['City', 'State', 'Country'].map((f, i) => (words[i] ? mench.write(q, site, at.Conn, ID.INCLUDE, { entity_in: at[f], entity_out: at[home], value: words[i] }) : null))); await say('One', 'Vancouver', 'BC', 'Canada'); await say('Two', 'Whistler', 'BC', 'Canada'); await say('Three', 'Tulum', 'Quintana Roo', 'Mexico'); await say('Four', 'Vancouver', 'BC', 'Canada');
    await mench.write(q, site, at.Ann, ID.LOCATE_ENTITY, { entity_in: at.VancouverWA, entity_out: at.Four });      // somebody said by hand where it is
    const homes = ['One', 'Two', 'Three', 'Four', 'Five'], c = { site, by: at.Conn, kin: [], field: k => at[k] || 0, write: work => work(q), add: addMany }, go = () => lay(q, c, homes.map(h => at[h])), stands = async () => (await mench.links(q, { entity_type: ID.LOCATE_ENTITY, entity_out: homes.map(h => at[h]), alone: true }, 'l.entity_in, l.entity_out, l.entity_creator AS creator', 'l.entity_out')).map(l => [homes.find(h => at[h] === N(l.entity_out)), Object.keys(at).find(h => at[h] === N(l.entity_in)), N(l.creator) === at.Conn]);
    assert.strictEqual(await go(), 2); assert.deepStrictEqual(await stands(), [['One', 'Vancouver', true], ['Two', 'BritishColumbia', true], ['Four', 'VancouverWA', false]]); assert.strictEqual(await go(), 0, 'nothing is written twice');
    await E('WhistlerBC', 'Whistler'); await lies('BritishColumbia', 'WhistlerBC'); assert.strictEqual(await go(), 1, 'a city somebody adds is found, and one interaction says so'); assert.deepStrictEqual((await stands())[1], ['Two', 'WhistlerBC', true]);
  } finally { await pool.end(); }
});
