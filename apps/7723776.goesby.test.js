'use strict';
// App 7723776 on mench.com: Context. What somebody presses away and adds in a conversation with an AI model, on a Mench of its own (MENCH_TEST_PG). What Mench is, in full: https://mench.com/about
const assert = require('assert'), fs = require('fs'), path = require('path'), { ENTITY, INTENT, MENTION, REPLY } = require('../ids'), goes = require('./7723776.goesby');
let n = 0; const is = (a, b, why) => { assert.deepStrictEqual(a, b, why); n++; };

(async () => {
  if (process.env.MENCH_TEST_PG) await whole(process.env.MENCH_TEST_PG);
  console.log('what a conversation goes by: ' + n + ' tests passed' + (process.env.MENCH_TEST_PG ? '' : ' (set MENCH_TEST_PG to a scratch database to write on a Mench)'));
})().catch(e => { console.error(e); process.exit(1); });

async function whole(url) {
  const { Pool } = require('pg'), pool = new Pool({ connectionString: url, max: 4, options: '-c mench.bulk=on' }), q = async (sql, args) => (await pool.query(sql, args)).rows, N = Number, born = require('../born');
  try {
    await q('DROP SCHEMA IF EXISTS mench CASCADE'); for (const f of ['schema.sql', 'first.sql']) await q(fs.readFileSync(path.join(__dirname, '..', 'db', f), 'utf8')); born.forget(); require('../memory').forget();
    await q(`SELECT mench.append(12274, 12274, 12274, p_id => 1, p_value => E'@Site\\n\\nSite')`); await q(`SELECT setval('mench.interactions_id_seq', 50000)`); const U = {}, P = {}, add = async (by, type, c) => N((await q('SELECT mench.append(1, $1, $2, p_entity_in => $3, p_intent_in => $4, p_intent_out => $5, p_value => $6) AS id', [by, type, c.e || null, c.i || null, c.p || null, c.v || null]))[0].id);
    const E = async h => (U[h] = await add(1, ENTITY, { v: '@' + h + '\n\n' + h })), intent = async (by, tag, { at = [], re = '' } = {}) => { const id = P[tag] = await add(U[by], INTENT, { v: '#' + tag + '\n' + tag }); for (const h of at) await add(U[by], MENTION, { e: U[h], i: id }); if (re) await add(U[by], REPLY, { i: id, p: P[re] }); return id; };
    for (const h of ['Ann', 'Bo', 'GPT', 'Heron', 'Mill']) await E(h); for (const h of ['OffTheRecord', 'IsAbout']) if (!(await born.idOf(q, h))) await E(h); born.forget();
    const up = id => require('./7723776.conversation').up(q, id), namedBy = async ids => (await q(`SELECT DISTINCT l.entity_in AS id FROM mench.active_links l WHERE l.intent_in = ANY($1::bigint[]) AND l.entity_in IS NOT NULL AND (l.entity_type = ${MENTION} OR l.entity_out = $2)`, [ids, await born.idOf(q, 'IsAbout')])).map(r => N(r.id));
    const G = goes({ q, born, up, about: async () => [MENTION], namedBy }), ann = { id: U.Ann, handle: 'Ann' }, bo = { id: U.Bo, handle: 'Bo' }, site = { id: 1 }, name = id => Object.keys(U).find(h => U[h] === id), off = async (me, ...tags) => [...(await G.away(me, tags.map(t => P[t]))).keys()].map(name).sort(), links = async () => N((await q('SELECT count(*) AS n FROM mench.active_links'))[0].n);

    await intent('Ann', 'One', { at: ['Heron'] }); await intent('GPT', 'Two', { re: 'One' }); await intent('Ann', 'Three', { re: 'Two' });
    is(await G.keep(site, ann, P.Three, { off: ['@heron', 'Ann', 'NoSuch'], adds: ['Mill', 'Heron'] }), 3, 'two pressed away and one added. What is both is pressed away, and what nobody is called is nothing'); is([await off(ann, 'Three', 'Two', 'One'), await off(bo, 'Three', 'Two', 'One'), await off(ann, 'Two', 'One')], [['Ann', 'Heron'], [], []], 'for her, and from there on'); is((await G.added(ann, [P.Three])).map(name), ['Mill']);

    // the next one she asks says all of it again as it is to stand: what stands already is written once, and what she puts back is taken back
    await intent('GPT', 'Four', { re: 'Three' }); await intent('Ann', 'Five', { re: 'Four' }); const before = await links(); is(await G.keep(site, ann, P.Five, { off: ['Heron', 'Ann'], adds: ['Mill'] }), 0); is(await links(), before);
    is(await G.keep(site, ann, P.Five, { off: ['Ann'], adds: [] }), 1); is(await off(ann, 'Five', 'Four', 'Three', 'Two', 'One'), ['Ann']);

    // said in words, and where nothing is said of it
    await intent('Bo', 'Alone', { at: ['OffTheRecord'] }); is(await off(bo, 'Alone'), ['Bo', 'OffTheRecord']); is([await G.keep(site, ann, P.Five, null), await G.keep(site, { ...ann, viaKey: 1 }, P.Five, { off: ['Mill'] }), await G.keep(site, null, P.Five, { off: ['Mill'] })], [0, 0, 0]); is([...(await G.read({ off: ['Mill', 5, null], adds: 'x' })).off].map(name), ['Mill']);
  } finally { await q('DROP SCHEMA IF EXISTS mench CASCADE').catch(() => {}); await pool.end(); }
}
