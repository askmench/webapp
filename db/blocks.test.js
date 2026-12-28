'use strict';
// db/blocks.js: a ledger that said by a word what its lists leave out says it by a Block from then on, once. Needs a scratch database in MENCH_TEST_PG
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const ID = require('../ids'), born = require('../born'), { blocks } = require('./blocks');
if (process.env.MENCH_TEST_PG) test('what a list leaves out is blocked from it, each by whoever said so, and what said it before is gone', () => whole(process.env.MENCH_TEST_PG));
else test('tested without a database', () => {});

async function whole(url) {
  const { Pool } = require('pg'), pool = new Pool({ connectionString: url, max: 2 }), q = async (sql, args) => (await pool.query(sql, args)).rows, N = Number, U = {};
  try {
    await q('DROP SCHEMA IF EXISTS mench CASCADE'); for (const f of ['schema.sql', 'first.sql']) await q(fs.readFileSync(path.join(__dirname, f), 'utf8')); born.forget();
    await q(`SELECT setval('mench.chains_id_seq', 5000000)`);
    const add = async (by, type, c) => N((await q('SELECT mench.append($1, $2, $3, p_id => $4, p_entity_in => $5, p_entity_out => $6, p_intent_in => $7, p_intent_out => $8, p_num => $9, p_value => $10) AS id', [c.at || 12274, by, type, c.id || null, c.a || null, c.b || null, c.pi || null, c.po || null, c.num ?? null, c.v ?? null]))[0].id);
    const entity = async (h, id) => { U[h] = await add(12274, ID.ENTITY, { id, v: '@' + h + '\n\n' + h }); return U[h]; };
    for (const [h, id] of [['Pin', ID.PIN], ['Follow', ID.FOLLOW]]) { await entity(h, id); await add(12274, ID.INCLUDE, { a: ID.FOLLOWS, b: id }); } await entity('Mention', ID.MENTION); await add(12274, ID.INCLUDE, { a: ID.MENTIONS, b: ID.MENTION }); await entity('Domains', ID.CHAIN_DOMAIN);
    for (const h of ['Him', 'Ann', 'Genie', 'apps', 'feed', 'AIFeatures', 'Replies', 'Auto', 'MenuOfGenie', 'MenuOfAnn', 'Trending', 'Chats', 'Search', 'Saved', 'Documents', 'Skills', 'ToDo', 'Editor', 'Lists', 'LeftMenuLeftOut', 'AIFeatureOff', 'NotInTheFeed', 'HiddenApp', 'HiddenApps']) await entity(h);
    const put = (by, a, b, v, num) => add(U[by], ID.INCLUDE, { a: U[a], b: U[b], v, num }), out = '@' + U.LeftMenuLeftOut, about = await add(U.Him, ID.INTENT, { v: '#About\nAbout' });
    await add(U.Him, ID.INCLUDE, { a: ID.CHAIN_DOMAIN, b: U.Genie, v: 'talktogenie.ai' }); for (const h of ['LeftMenuLeftOut', 'AIFeatureOff', 'NotInTheFeed', 'HiddenApp', 'HiddenApps']) await put('Him', 'Lists', h);
    await put('Him', 'MenuOfGenie', 'Trending', null, 1000); await put('Him', 'MenuOfGenie', 'Chats', out, 1001); await add(U.Ann, ID.PIN, { at: U.Genie, a: U.MenuOfAnn, b: U.Search, v: out }); await add(U.Ann, ID.PIN, { a: U.MenuOfAnn, po: about, v: '@' + U.Documents + ' ' + out });
    await put('Him', 'AIFeatures', 'Replies'); await add(U.Ann, ID.INCLUDE, { a: U.Replies, b: U.Ann, num: U.AIFeatureOff }); await add(U.Him, ID.INCLUDE, { a: U.Replies, b: U.Him, num: U.Auto });
    for (const h of ['Skills', 'ToDo']) await put('Him', 'NotInTheFeed', h, null, 1); for (const h of ['Search', 'Saved', 'Editor']) await put('Him', 'apps', h); await put('Him', 'HiddenApp', 'Editor', null, 3); await put('Him', 'HiddenApp', 'Saved'); await put('Him', 'HiddenApps', 'Saved');
    await add(U.Him, ID.BLOCK, { a: U.feed, b: U.Genie }); await add(U.Him, ID.BLOCK, { a: U.apps, b: U.Genie, num: 1 }); await add(U.Ann, ID.BLOCK, { a: U.Him, b: U.Ann });      // his Blocks of the older left menu, and one that Ann pressed
    await add(U.Ann, ID.SEEN_ENTITY, { a: U.HiddenApp, b: U.Ann }); await add(U.Him, ID.FOLLOW, { a: U.apps, b: U.HiddenApp, v: '@' + U.Lists });      // she looked at one of the five, and that one is named after @apps
    const says = await add(U.Him, ID.INTENT, { v: '#WhatIsLeftOut\nWhat is left out' }); await add(U.Him, ID.MENTION, { a: U.NotInTheFeed, pi: says });

    const name = new Map(Object.entries(U).map(([h, id]) => [id, h])), stands = async type => (await q('SELECT l.*, c.domain FROM mench.links l JOIN mench.chains c ON c.id = l.id WHERE l.type = $1 ORDER BY l.id', [type])).map(l => [name.get(N(l.creator)), name.get(N(l.entity_in)), l.intent_out ? 'about' : name.get(N(l.entity_out)), l.num === null ? null : N(l.num), l.value, ...(N(l.domain) === 12274 ? [] : [name.get(N(l.domain))])]);
    const lines = [], done = await blocks(pool, { log: l => lines.push(l) });
    assert.deepStrictEqual(done, { blocks: 8, back: 3, gone: 4 }); assert.ok(lines.some(l => /@NotInTheFeed stays/.test(l)), lines.join('\n'));
    assert.deepStrictEqual(await stands(ID.BLOCK), [['Ann', 'Him', 'Ann', null, null], ['Him', 'MenuOfGenie', 'Chats', 1001, null], ['Ann', 'MenuOfAnn', 'Search', null, null, 'Genie'], ['Ann', 'MenuOfAnn', 'about', null, '@' + U.Documents],
      ['Ann', 'Replies', 'Ann', null, null], ['Him', 'feed', 'Skills', 1, null], ['Him', 'feed', 'ToDo', 1, null], ['Him', 'apps', 'Editor', 3, null], ['Him', 'apps', 'Saved', null, null]], 'each says it of what it said it of, in its place, by whoever said it, on the same site');
    assert.deepStrictEqual((await stands(ID.INCLUDE)).filter(l => ['MenuOfGenie', 'Replies', 'NotInTheFeed', 'HiddenApp', 'HiddenApps'].includes(l[1])), [['Him', 'MenuOfGenie', 'Trending', 1000, null], ['Him', 'Replies', 'Him', U.Auto, null]], 'what is in stays as it was');
    assert.deepStrictEqual((await q(`SELECT handle FROM mench.entities WHERE id = ANY($1::bigint[]) ORDER BY id`, [['LeftMenuLeftOut', 'AIFeatureOff', 'NotInTheFeed', 'HiddenApp', 'HiddenApps'].map(h => U[h])])).map(r => r.handle), ['NotInTheFeed'], 'the one an intent still names stays');
    assert.deepStrictEqual(await blocks(pool), { blocks: 0, back: 0, gone: 0 }, 'nothing is written twice');
    const [m] = await q('SELECT id FROM mench.links WHERE intent_in = $1', [says]); await q('SELECT mench.append($1, $2, $3, p_voids => $4)', [12274, U.Him, ID.VOID, m.id]);
    assert.deepStrictEqual([await blocks(pool), await blocks(pool)], [{ blocks: 0, back: 0, gone: 1 }, { blocks: 0, back: 0, gone: 0 }], 'and leaves once nothing names it');
  } finally { await q('DROP SCHEMA IF EXISTS mench CASCADE').catch(() => {}); await pool.end(); }
}
