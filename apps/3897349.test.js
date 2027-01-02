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
    const make = (more = {}) => require('./3897349')({ ...more, CARD: 'p.id, p.hashtag, p.body, p.entity_creator AS creator', HOME: { id: 1 }, LIMITS: [ID.INCLUDES_ANY, ID.VIEWED_ANY], OPEN, T, TITLE: c => c, legend: async () => ({ words, perPage: 50 }), present: async rows => rows.map(r => ({ id: N(r.id), hashtag: r.hashtag, title: '', author: { id: N(r.creator), handle: '' } })), q,
      social: { TYPE: { follow: ID.FOLLOW, repost: ID.PIN, fewer: 0 }, hidden: async () => new Set(), FOLLOWS_IT: require('./3453406').FOLLOWS_IT, REPOSTED: l => `${l}.entity_type = ${ID.PIN}` }, under: async () => [] });
    const read = async (app, tab) => app.timeline({ id: 1, name: 'Mench' }, null, k => ({ tab, seed: '7' })[k]), tags = r => r.intents.map(x => x.hashtag).sort();
    const app = make(), trend = await read(app, 'Trending');
    assert.deepStrictEqual(tags(await read(app, 'ForYou')), ['OfTheCrew', 'Said', 'SaidToo'], 'nor what its own writer leads to');
    assert.deepStrictEqual(tags(trend), ['OfTheCrew', 'Quiet', 'Said', 'SaidToo', 'Steps', 'Topic']);
    assert.deepStrictEqual(trend.tags.map(t => [t.hashtag, t.count]), [['Topic', 2]], 'steps of tasks, and what a skill, a loop or a limited intent leads to, are counted by nobody');
    // a site that opens on trees it chose: whoever is not signed in begins with these, and reads on under them once enough people wrote lately
    const numbers = require('../numbers'), held = numbers.use({ now: new Map(), lost: [], missing: [] }).now, until = n => numbers.use({ now: new Map([...held, ['hoursthatmakeatrend', 24], ['worthofanintentonthemove', 12], ['writersuntilastrangerreadson', n], ['daysastrangerreadsback', 30]]), lost: [], missing: [] }), was = until(2), chosen = [{ hashtag: 'Said', title: 'Said' }], site = { id: 1, name: 'Mench', covers: true };
    try {
      const as = (people, seed = '8') => make({ covers: { of: async () => chosen }, people: async ids => new Set(ids.filter(id => people.includes(id))) }).timeline(site, null, k => ({ tab: 'ForYou', seed })[k]), all = await as([U.Ann, U.Bob, U.Crew]);
      assert.deepStrictEqual([all.covers, tags(all), all.tabs.map(t => t.key)], [chosen, ['OfTheCrew', 'SaidToo'], ['foryou', 'following', 'trending']], 'a tree that stands over the list is not in it as well');
      const few = await as([U.Bob], '10'); assert.deepStrictEqual([few.covers, few.intents, few.more, few.tabs.map(t => t.key)], [chosen, [], null, ['foryou']], 'one writer is not enough, and there is nothing to choose from'); until(1); assert.deepStrictEqual(tags(await as([U.Bob], '9')), ['SaidToo'], 'and nothing of whoever is no member');
      const old = make({ covers: { of: async () => chosen }, people: async ids => new Set(ids) }), now = Date.now; Date.now = () => now() + 31 * 86400000; try { assert.deepStrictEqual((await old.timeline(site, null, k => ({ tab: 'ForYou', seed: '11' })[k])).intents, [], 'nor is what is a month old'); } finally { Date.now = now; }
      assert.strictEqual((await make({ covers: { of: async () => chosen } }).timeline({ ...site, covers: false }, null, k => ({ tab: 'ForYou', seed: '12' })[k])).covers, undefined, 'any other site has none');
      // what For You goes by is on Mench: whom the reader follows comes first for as long as that counts for more there
      await add(U.Reader, ID.FOLLOW, { ui: U.Bob, uo: U.Reader }); const reads = async (percent, seed) => { numbers.use({ now: new Map([...held, ['percentofchance', 0], ['percentfromsomebodyyoufollow', percent]]), lost: [], missing: [] }); return (await make().timeline({ id: 1, name: 'Mench' }, { id: U.Reader }, k => ({ tab: 'ForYou', seed })[k])).intents.map(x => x.hashtag); };
      const first = await reads(220, '21'), last = await reads(1, '22'); assert.deepStrictEqual([first[0], last[last.length - 1], first.length, last.length], ['SaidToo', 'SaidToo', 3, 3]);
      for (const [t, num] of [['Said', 2], ['Quiet', 1], ['Kept', 3]]) await q('SELECT mench.append(1, 1, $1, p_entity_in => $2, p_intent_out => $3, p_num => $4)', [ID.PIN, U.Ann, P[t], num]);
      const home = await make().feed({ id: U.Ann, covers: true }); assert.deepStrictEqual([home.intents.map(x => x.hashtag), home.more], [['Quiet', 'Said'], null], 'its home page opens on what it pins, in the order it was given, and on nothing else');
    } finally { numbers.use(was); }
  } finally { await pool.end(); }
}
