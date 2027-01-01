'use strict';
// The Feed on a real database: what For You and Trending leave out, and which hashtags are said to be referenced most
const test = require('node:test'), assert = require('node:assert'), ID = require('../ids');
if (process.env.MENCH_TEST_PG) test('an intent the site works by, a task, and what is kept to a few show in neither list, nor in a number', () => whole(process.env.MENCH_TEST_PG));
else test('tested without a database', () => {});

async function whole(url) {
  const { Pool } = require('pg'), fs = require('fs'), path = require('path'), pool = new Pool({ connectionString: url, max: 2, options: '-c mench.bulk=on' }), q = async (sql, args) => (await pool.query(sql, args)).rows, N = Number, U = {}, P = {}, born = require('../born');
  const add = async (by, type, c) => N((await q('SELECT mench.append(1, $1, $2, p_entity_in => $3, p_entity_out => $4, p_intent_in => $5, p_intent_out => $6, p_value => $7) AS id', [by, type, c.ui || null, c.uo || null, c.pi || null, c.po || null, c.v || null]))[0].id);
  const entity = async h => { U[h] = await add(1, ID.ENTITY, { v: '@' + h + '\n\n' + h }); };
  // an intent with a link for each line that references something: ;@ limits it, ;# waits until another was viewed, @ names an entity, # leads to an intent, ^ makes it an answer to one
  const intent = async (tag, refs = [], by = U.Ann) => { P[tag] = await add(by, ID.INTENT, { v: '#' + tag + '\nWords of ' + tag });
    for (const r of refs) { const n = r.replace(/^[;^]?[@#]?/, ''); await add(by, ...(r.startsWith(';#') ? [ID.VIEWED_ANY, { pi: P[tag], po: P[n] }] : r[0] === ';' ? [ID.INCLUDES_ANY, { ui: U[n], pi: P[tag] }] : r[0] === '^' ? [ID.REPLY, { pi: P[tag], po: P[n] }] : r[0] === '@' ? [ID.MENTION, { ui: U[n], pi: P[tag] }] : [ID.NEXT, { pi: P[tag], po: P[n] }])); } };
  try {
    await q('DROP SCHEMA IF EXISTS mench CASCADE'); await q(fs.readFileSync(path.join(__dirname, '../db/schema.sql'), 'utf8')); born.forget();
    for (const h of ['Ann', 'Bob', 'Reader', 'Skill', 'Loops', 'ToDo', 'Crew', 'WhatMakesAnIntentTrend', 'Feed', 'ForYou', 'Trending', 'Following']) await entity(h);
    await q('SELECT mench.append(1, 1, $1, p_id => $2, p_value => $3)', [ID.ENTITY, ID.LIKE, '@VoteUp\n\nLike']);
    for (const h of ['Skill', 'Loops', 'ToDo']) await add(1, ID.BLOCK, { ui: U.Feed, uo: U[h] });
    await add(U.Crew, ID.BLOCK, { ui: U.Feed, uo: U.Crew }); await intent('OfTheCrew', ['@Crew']);      // somebody who blocked the feed leaves nothing out of anybody else's
    await add(1, ID.INCLUDE, { ui: U.WhatMakesAnIntentTrend, uo: ID.LIKE, v: '3' });
    await intent('Steps'); await intent('Topic'); await intent('Quiet');
    await intent('Said', ['#Topic']); await intent('SaidToo', ['#Topic'], U.Bob); await intent('Answer', ['^Said'], U.Bob);
    await intent('ASkill', ['@Skill', '#Quiet']); await intent('ALoop', ['@Loops', '#Quiet']); await intent('Kept', [';@Crew', '#Quiet']); await intent('Later', [';#Topic']); for (const t of ['Task1', 'Task2']) await intent(t, ['@ToDo', '#Steps']);
    for (const t of Object.keys(P)) await add(U.Reader, ID.LIKE, { ui: U.Reader, po: P[t] });
    await q('SELECT mench.recount()');      // (how often each is liked and limited is counted with it, which writing many at once leaves for the end)
    const OPEN = 'NOT EXISTS (SELECT 1 FROM mench.active_links x WHERE x.intent_in = p.id AND x.entity_type = ANY($L))', T = { mention: ID.MENTION, next: ID.NEXT, start: ID.START, startEntity: ID.START, cont: ID.WENT, seen: ID.SEEN_INTENT, agree: ID.LIKE, save: ID.SAVE, reply: ID.REPLY, pin: ID.PIN };
    const words = Object.fromEntries(['Feed', 'ForYou', 'Trending', 'Following'].map(h => [h.toLowerCase(), { id: U[h], handle: h, name: h, cover: '', about: '' }]));
    const make = () => require('./3897349')({ CARD: 'p.id, p.hashtag, p.body, p.entity_creator AS creator', HOME: { id: 1 }, LIMITS: [ID.INCLUDES_ANY, ID.VIEWED_ANY], OPEN, T, TITLE: c => c, legend: async () => ({ words, perPage: 50 }), present: async rows => rows.map(r => ({ id: N(r.id), hashtag: r.hashtag, title: '', author: { id: N(r.creator), handle: '' } })), q,
      social: { TYPE: { follow: ID.FOLLOW, repost: ID.PIN, fewer: 0 }, hidden: async () => new Set(), FOLLOWS_IT: require('./3453406').FOLLOWS_IT, REPOSTED: l => `${l}.entity_type = ${ID.PIN}` }, under: async () => [] });
    const read = async (app, tab) => app.timeline({ id: 1, name: 'Mench' }, null, k => ({ tab, seed: '7' })[k]), tags = r => r.intents.map(x => x.hashtag).sort();
    const app = make(), trend = await read(app, 'Trending');
    assert.deepStrictEqual(tags(await read(app, 'ForYou')), ['OfTheCrew', 'Said', 'SaidToo'], 'nor what its own writer leads to');
    assert.deepStrictEqual(tags(trend), ['OfTheCrew', 'Quiet', 'Said', 'SaidToo', 'Steps', 'Topic']);
    assert.deepStrictEqual(trend.tags.map(t => [t.hashtag, t.count]), [['Topic', 2]], 'steps of tasks, and what a skill, a loop or a limited intent leads to, are counted by nobody');
  } finally { await pool.end(); }
}
