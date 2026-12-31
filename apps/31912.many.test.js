// Many entities at once (31912.many.js). With MENCH_TEST_PG, the name of a scratch database, a list is brought onto a Mench. Run: node --test apps/31912.many.test.js
// What Mench is, in full: https://mench.com/about
'use strict';
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const Many = require('./31912.many'), pub = require('../publish'), born = require('../born');

test('a name becomes a handle: letters and numbers alone, each word with a capital, and as it writes itself', () => {
  assert.deepStrictEqual(['São Paulo', 'the Hague', "Côte d'Ivoire", 'eBay', 'Łódź', 'Iğdır', 'Dvůr Králové nad Labem', '東京', '8 1/2'].map(Many.handleOf), ['SaoPaulo', 'TheHague', 'CotedIvoire', 'eBay', 'Lodz', 'Igdir', 'DvurKraloveNadLabem', '', '']);
  const taken = new Set(['paris', 'paristx']); assert.deepStrictEqual([Many.free(['Paris', 'ParisTX', 'ParisUSA'], taken), Many.free(['Paris', 'ParisTX', 'ParisUSA'], taken), Many.free(['Paris'], taken)], ['ParisUSA', 'Paris2', 'Paris3']);
});
test('only an administrator brings a list, signed in on the site', async () => {
  const m = Many({ q: async () => { throw new Error('nothing is asked'); }, pool: null }); for (const me of [null, { id: 5 }, { id: 5, admin: true, viaKey: true }, { id: 5, admin: true, viaLoop: true }]) await assert.rejects(m.many({ id: 1 }, me, { entities: [] }), pub.Refuse);
});

if (process.env.MENCH_TEST_PG) test('on a Mench: each once, under what it belongs to, with what is said of it, and a list that is sent again changes nothing', async () => {
  const { Pool } = require('pg'), pool = new Pool({ connectionString: process.env.MENCH_TEST_PG }), q = async (sql, args) => (await pool.query(sql, args)).rows, mench = require('../interactions'), ID = require('../ids'), N = Number;
  try {
    await q('DROP SCHEMA IF EXISTS mench CASCADE'); for (const f of ['schema.sql', 'first.sql']) await q(fs.readFileSync(path.join(__dirname, '..', 'db', f), 'utf8')); born.forget();
    const site = ID.ENTITY, me = { id: ID.INTENT, admin: true }, entity = (handle, more = {}) => mench.write(q, site, me.id, ID.ENTITY, { value: mench.entityOf({ handle, name: more.name || handle, cover: more.cover, bio: more.bio }) });
    const locate = await entity('LocateEntity'); await mench.write(q, site, site, ID.INCLUDE, { entity_in: ID.FOLLOWS, entity_out: locate }); const [wiki, people, cities] = [await entity('Wikidata'), await entity('Population'), await entity('Cities')], earth = await entity('Earth'), canada = await entity('Canada', { cover: 'flag' }), vancouver = await entity('Vancouver', { cover: 'its photo' }); await mench.write(q, site, me.id, locate, { entity_in: canada, entity_out: vancouver }); born.forget();
    const m = Many({ q, pool }), links = async id => (await mench.links(q, { with: { u: 'entity_in' }, entity_out: id, alone: true }, 'u.handle, l.entity_type AS type, l.value, l.num', 'l.id')).map(l => [l.handle, N(l.type) === locate ? 'in' : 'under', l.value, l.num === null ? null : N(l.num)]);
    const list = [{ key: 'ca', id: canada, name: 'Another name', about: 'A country', same: [['@Wikidata', 16, 'Q16']], links: [['@Earth', '@LocateEntity', 'ca', 1]] },
      { key: 'bc', handles: ['British Columbia'], name: 'British Columbia', cover: 'flag', about: 'Province of @Canada', same: [['@Wikidata', 1974, 'Q1974']], links: [['=ca', '@LocateEntity', 'BC', 1], ['@Population', '', '5000879']] },
      { key: 'van', id: vancouver, name: 'Vancouver', cover: 'a flag', links: [['=bc', '@LocateEntity', '', 1, canada], ['@Cities', '', '', 7], ['@Population', '', '662248'], ['@Nothing', '', 'x']] },
      { key: 'van2', handles: ['Vancouver', 'VancouverWA'], name: 'Vancouver', same: [['@Wikidata', 234053, 'Q234053']], links: [['@Cities', '', '', 9]] }, { key: 'none' }];
    const seen = await m.many({ id: site }, me, { entities: list, look: true }); assert.deepStrictEqual(seen.entities, [['ca', canada, 'Canada', 'Canada'], ['bc', 0, 'BritishColumbia', null], ['van', vancouver, 'Vancouver', 'Vancouver'], ['van2', 0, 'VancouverWA', [vancouver, 'Vancouver', 'Vancouver']]].map(x => x.map(v => (v === null ? undefined : v)))); assert.deepStrictEqual(seen.left, [['none', 'name']]);
    const r = await m.many({ id: site }, me, { entities: list }); assert.deepStrictEqual([r.made, r.changed, r.links, r.left], [2, 1, 10, [['none', 'name'], ['van', 'link @Nothing']]]); const id = Object.fromEntries(r.entities.map(e => [e[0], e[1]]));
    const as = async i => { const [u] = await mench.entities(q, { id: i }, 'handle, name, cover, bio, entity_creator AS creator'); return [u.handle, u.name, u.cover, u.bio]; };
    assert.deepStrictEqual(await as(canada), ['Canada', 'Canada', 'flag', 'A country'], 'one that is there is given what it lacks, and nothing else'); assert.deepStrictEqual(await as(id.bc), ['BritishColumbia', 'British Columbia', 'flag', 'Province of @\u200bCanada'], 'no word of a list is a reference'); assert.deepStrictEqual((await as(vancouver))[2], 'its photo');
    assert.deepStrictEqual(await links(vancouver), [['BritishColumbia', 'in', null, 1], ['Cities', 'under', null, 7], ['Population', 'under', '662248', null]], 'it stands under its province now, and under its country no more'); assert.deepStrictEqual(await links(id.bc), [['Wikidata', 'under', 'Q1974', 1974], ['Canada', 'in', 'BC', 1], ['Population', 'under', '5000879', null]]);
    const again = await m.many({ id: site }, me, { entities: list.map(x => ({ ...x, id: undefined, handles: x.handles || (x.key === 'van' ? ['Vancouver'] : ['Canada']), own: x.key === 'van' })) }); assert.deepStrictEqual([again.made, again.changed, again.links], [0, 0, 0], 'found by its number elsewhere, or by its handle, nothing is written a second time');
    const more = await m.many({ id: site }, me, { entities: [{ key: 'ca', id: canada, name: 'Canada!', handles: ['TheCanada'], cover: 'new', anew: true, links: [['@Earth', '@LocateEntity', 'ca', 2], ['@Population', '', '41651653']] }] }); assert.deepStrictEqual([more.made, more.changed, more.links, more.entities], [0, 1, 2, [['ca', canada, 'TheCanada']]]);
    assert.deepStrictEqual(await as(canada), ['TheCanada', 'Canada!', 'new', 'A country']); assert.deepStrictEqual((await links(canada)).filter(l => l[0] === 'Earth'), [['Earth', 'in', 'ca', 2]], 'a link that says something else takes the place of the one before'); assert.ok(earth && wiki && people && cities);
    await assert.rejects(m.many({ id: site }, me, { entities: Array(Many.AT_ONCE + 1).fill({}) }), pub.Say);
  } finally { await pool.end(); }
});
