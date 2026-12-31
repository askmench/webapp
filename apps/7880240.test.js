'use strict';
const { SAID } = require('./3895805.tally');      // what stands beside whoever asked
// What several AI models answered to one intent, side by side (apps/7880240.js): the table worked out by arithmetic, and what a model said of the titles
const test = require('node:test'), assert = require('node:assert');
const A = require('./7880240');

if (process.env.MENCH_TEST_PG) test('on a real database: the newest answer of each model, its ideas however deep, and one press that is asked once', () => whole(process.env.MENCH_TEST_PG));
const by = (ranked, ...names) => ({ ranked, named: names.map((n, i) => (typeof n === 'number' ? { id: n, name: '' } : { id: 0, name: n })) });

test('things several answers name stand by how many name them, then by their average place; what one alone names is only counted', () => {
  const t = A.tableOf([by(true, 1, 2, 3, 4), by(true, 2, 1, 3), by(true, 1, 2, 3)]);
  assert.deepStrictEqual(t.things.map(x => [x.id, x.ranks, x.count, Math.round(x.mean * 10) / 10, x.place]), [[1, [1, 2, 1], 3, 1.3, 1], [2, [2, 1, 2], 3, 1.7, 2], [3, [3, 3, 3], 3, 3, 3]]);
  assert.deepStrictEqual([t.ones, t.of, t.first], [1, 3, [{ at: 0, n: 2 }, { at: 1, n: 1 }]]);
});
test('an answer that lists without an order names a thing and gives it no place; a name that is no entity counts by its letters', () => {
  const t = A.tableOf([by(true, 'Blue Quay', 1), by(false, 'blue quay', 'Mill'), by(false)]);
  assert.deepStrictEqual(t.things.map(x => [x.name, x.ranks, x.count, x.mean, x.place]), [['Blue Quay', [1, 0, null], 2, 1, 1]]); assert.deepStrictEqual([t.ones, t.of, t.first], [2, 1, [{ at: 0, n: 1 }]]);
  assert.deepStrictEqual(A.tableOf([by(false, 1), by(false, 1)]).things.map(x => [x.mean, x.place]), [[null, 1]]); assert.deepStrictEqual(A.tableOf([by(true), by(true)]), { things: [], ones: 0, of: 0, first: [] });
  assert.deepStrictEqual(A.tableOf([by(true, 1, 2), by(true, 2, 1)]).things.map(x => x.place), [1, 1], 'two that come out the same share the place');
});
test('who is put first is counted once for each answer that has an order', () => {
  const t = A.tableOf([by(true, 1, 1, 2), by(true, 2, 1), by(true, 1, 2), by(false, 2, 1), by(true)]);
  assert.strictEqual(t.of, 3); assert.deepStrictEqual(t.first.map(x => [t.things[x.at].id, x.n]), [[1, 2], [2, 1]]);
});
test('a name that is no entity is the same as one that says the same words, whatever small ones stand between', () => {
  require('../skills').put(require('./7697939').KEY, 'leave out: a, the, that, for, one');
  const t = A.tableOf([by(true, 'Cleaning schedule that follows the bookings', 'Smart locks', 'One shared inbox'), by(true, 'Smart locks', 'a cleaning schedule that follows bookings', 'The shared inbox'), by(true, 'Smart lock', 'Pixel 9 Pro')]);
  assert.deepStrictEqual(t.things.map(x => [x.name, x.ranks]), [['Cleaning schedule that follows the bookings', [1, 2, null]], ['Smart locks', [2, 1, null]], ['One shared inbox', [3, 3, null]]]); assert.strictEqual(t.ones, 2);
});
test('what the model said is read: each line in one group at the most, and nothing that is no line', () => {
  assert.deepStrictEqual(A.groupsOf('```json\n{"same": [[1, 4, 4], [4, 2], [3], [5, 99], [2, "6"], "no"]}\n```', 6), [[0, 3], [1, 5]]); assert.deepStrictEqual(A.groupsOf('{"same": []}', 6), []);
  assert.strictEqual(A.groupsOf('They all agree.', 6), null); assert.strictEqual(A.groupsOf('{"other": 1}', 6), null);
});

async function whole(url) {
  const { Pool } = require('pg'), fs = require('fs'), path = require('path'), pool = new Pool({ connectionString: url, max: 2, options: '-c mench.bulk=on' }), q = async (sql, args) => (await pool.query(sql, args)).rows, N = Number, U = {}, P = {}; let link = 90000, now = 50000;
  const entity = async (h, name = h) => (U[h] = N((await q(`SELECT mench.append(1, 1, 12274, p_value => $1) AS id`, ['@' + h + '\n\n' + name]))[0].id)), at = async (type, c) => q(`INSERT INTO mench.active_links(id, version, entity_type, entity_creator, entity_in, entity_out, intent_in, intent_out, num, value) VALUES ($1::bigint, $1::bigint, $2, $3, $4, $5, $6, $7, $8, $9)`, [++link, type, c.by || 1, c.ui || null, c.uo || null, c.pi || null, c.po || null, c.num || null, c.v || null]).catch(async e => { if (!/version/.test(e.message)) throw e; return q(`INSERT INTO mench.active_links(id, entity_type, entity_creator, entity_in, entity_out, intent_in, intent_out, num, value) VALUES ($1::bigint, $2, $3, $4, $5, $6, $7, $8, $9)`, [link, type, c.by || 1, c.ui || null, c.uo || null, c.pi || null, c.po || null, c.num || null, c.v || null]); });
  const intent = async (tag, body, by, { to = 0, up = 0 } = {}) => { const id = P[tag] = ++now; await q(`INSERT INTO mench.active_intents(id, version, entity_creator, hashtag, body) VALUES ($1::bigint, $1::bigint, $2, $3, $4)`, [id, by, tag, body]); for (const m of body.matchAll(/^@(\d+)(?: (.*))?$/gm)) await at(31835, { ui: N(m[1]), pi: id, v: m[2], by }); if (to) await at(31834, { pi: id, po: to, by }); if (up) await at(4228, { pi: up, po: id, by }); return id; };
  try {
    await q('DROP SCHEMA IF EXISTS mench CASCADE'); await q(fs.readFileSync(path.join(__dirname, '..', 'db/schema.sql'), 'utf8')); require('../born').forget();
    for (const h of ['Me', 'IntentKinds', 'Decision', 'ReasonFor', 'ReasonAgainst', 'LinedUp', 'Astra', 'Flash', 'Google', 'OpenAI']) await entity(h); for (const [i, h, v] of [[1, 'Decision', require('../named')({ first: 'BestFirst' }).first], [2, 'ReasonFor'], [3, 'ReasonAgainst']]) await at(4230, { ui: U.IntentKinds, uo: U[h], num: i, v });
    const asked = '\n@' + U.Me + ' ' + SAID.asked, me = { id: U.Me }, d = '\n@' + U.Decision; await intent('Ask', 'Which one?', U.Me);
    await intent('Old', 'OpenAI' + d + '\n@' + U.OpenAI + ' old' + asked, U.Astra, { to: P.Ask }); await intent('One', 'Google' + d + '\n@' + U.Google + ' chips\n@' + U.OpenAI + ' fast' + asked, U.Astra, { to: P.Ask }); await intent('Chips', 'Its own chips\n@' + U.ReasonFor + '\n@' + U.Google + asked, U.Astra, { up: P.One }); await intent('Deep', 'They were slow before\n@' + U.ReasonAgainst + '\n@' + U.Google + asked, U.Astra, { up: P.Chips });
    await intent('Two', 'Bet on Google' + d + '\n@' + U.Google + ' cheap\n- Nobody Knows: new' + asked, U.Flash, { to: P.Ask }); await intent('Power', 'It makes its chips\n@' + U.ReasonFor + '\n@' + U.Google + asked, U.Flash, { up: P.Two }); await intent('Person', 'I say OpenAI' + d + '\n@' + U.OpenAI, U.Me, { to: P.Ask });
    let told = 0; const pub = require('../publish'), says = new Set([SAID.asked]), ai = { quiet: async () => new Set(), says, keeps: async () => [], smallest: async () => ({ app: { handle: 'ChatGPT' }, h: { model: 'small' }, name: 'Small', cost: 0.0004 }),
      aside: async (site, who, o) => { told++; assert.match(o.text, /3\. \(1\) ReasonFor, Google: Its own chips\n/); const words = o.reshape('{"same":[[1,2],[3,5]]}'); assert.strictEqual(words, '2 of 2: Google\n2 of 2: Its own chips'); await intent('Lined', o.title + '\n' + words + '\n' + o.more().join('\n').replace(/@LinedUp/g, '@' + U.LinedUp) + asked, U.Flash); return { hashtag: 'Lined' }; } };
    require('../skills').stub(); const agree = A({ q, pool, pub, bodies: async rows => new Map(rows.map(r => [String(r.id), r.id === String(P.Shut) ? null : r.body])), ai }), got = await agree.of(me, P.Ask, { mine: true });
    assert.deepStrictEqual([got.columns.map(c => c.hashtag), got.things.map(t => [t.handle, t.ranks]), got.ones, got.first, got.press], [['One', 'Two'], [['Google', [1, 1]]], 2, [{ at: 0, n: 2 }], { name: 'Small', cost: 0.0004 }]);
    assert.deepStrictEqual(got.ideas.map(x => [x.title, x.by, (x.about || {}).at]), [['Google', 0, undefined], ['Bet on Google', 1, undefined], ['Its own chips', 0, 0], ['They were slow before', 0, 0], ['It makes its chips', 1, 0]].map(x => x), 'every idea, however deep, and whose it is');
    // one press: a small model reads the titles once, and each idea that says the same as another is linked to what lined it up, with the thought they share
    const lined = () => q(`SELECT l.intent_in::int AS idea, l.num::int AS thought, l.entity_creator::int AS by FROM mench.active_links l WHERE l.entity_type = 3112531 AND l.entity_out = $1 AND l.intent_out = $2 ORDER BY l.num NULLS FIRST, l.id`, [U.LinedUp, P.Lined]), of = tag => P[tag], both = [[of('One'), 1], [of('Two'), 1], [of('Chips'), 2], [of('Power'), 2]];
    const done = await agree.lineUp({ id: 1 }, me, 'Ask'); assert.deepStrictEqual([told, done.agree.same.hashtag, done.agree.same.groups, done.agree.same.newer, done.agree.press], [1, 'Lined', [[0, 1], [2, 4]], 0, undefined]);
    assert.deepStrictEqual((await lined()).map(l => [l.idea, l.thought, l.by]), [[of('Ask'), null, U.Flash], ...both.map(x => [...x, U.Flash])], 'in the name of the model that said it'); await agree.lineUp({ id: 1 }, me, 'Ask'); assert.strictEqual(told, 1, 'nothing is asked again while no answer came');
    // one of before said them by their numbers in its words: said by links once, and the same is shown
    await q(`DELETE FROM mench.active_links WHERE entity_type = 3112531`); await q(`UPDATE mench.active_links SET value = $2 WHERE entity_type = 31835 AND entity_in = $1`, [U.LinedUp, String(of('Ask'))]); for (const v of [[of('One'), of('Two')], [of('Chips'), of('Power'), 4999999]]) await at(31835, { ui: U.LinedUp, pi: P.Lined, v: v.join(' '), by: U.Flash });
    assert.strictEqual((await agree.of(me, P.Ask, { mine: true })).same, undefined); assert.strictEqual(await agree.renew({ id: 1 }), 1); assert.deepStrictEqual([(await agree.of(me, P.Ask, { mine: true })).same.groups, (await lined()).length, await agree.renew({ id: 1 })], [[[0, 1], [2, 4]], 5, 0], 'and an idea that is not there any more is left out');
  } finally { await q('DROP SCHEMA IF EXISTS mench CASCADE').catch(() => {}); await pool.end(); }
}
