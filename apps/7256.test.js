// Search (7256.js): what the site itself brought in comes after what people wrote. With MENCH_TEST_PG, the name of a scratch database, asked of a Mench too. Run: node --test apps/7256.test.js
// What Mench is, in full: https://mench.com/about
'use strict';
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const { BROUGHT, after } = require('./7256'), pub = require('../publish'), ID = require('../ids');

test('a skill of an app is ranked under all the rest, but for one whose hashtag or number was typed', () => {
  const rows = [{ id: 1, tier: 95, brought: true }, { id: 2, tier: 30, brought: false }, { id: 3, tier: 100, brought: true }, { id: 4, tier: 60, brought: true }];
  assert.deepStrictEqual([...after(rows)].sort((a, b) => b.tier - a.tier).map(r => r.id), [3, 2, 1, 4]); assert.strictEqual(BROUGHT(null), 'false', 'on a Mench with no skills nothing is asked');
});

if (process.env.MENCH_TEST_PG) test('on a Mench: which intent is a skill of an app, and what is suggested first', async () => {
  const { Pool } = require('pg'), pool = new Pool({ connectionString: process.env.MENCH_TEST_PG }), q = async (sql, args) => (await pool.query(sql, args)).rows, mench = require('../interactions');
  try {
    await q('DROP SCHEMA IF EXISTS mench CASCADE'); for (const f of ['schema.sql', 'first.sql']) await q(fs.readFileSync(path.join(__dirname, '..', 'db', f), 'utf8'));
    if (!(await mench.entities(q, { id: ID.MENCH }, 'id')).length) await q(`SELECT mench.append(12274, 12274, 12274, p_id => $1, p_value => E'@MENCH\\n\\nMENCH')`, [ID.MENCH]);
    const site = ID.ENTITY, write = (by, value) => mench.write(q, site, by, ID.INTENT, { value }), skill = 7704290;
    await write(ID.MENCH, '#GmailSend\nSend\n\nSends it.\n\n@' + skill + '\n@77'); await write(ID.MENCH, '#GmailRule\nA rule of Mench itself\n\n@' + skill); await write(ID.ENTITY, '#GmailOfMyOwnHouse\nMine\n\n@' + skill + '\n@77');
    await write(ID.MENCH, '#HowTheEngineAnswers\nOne of the engine\n\nSays how.\n\n@' + skill + '\n@' + ID.MENCH);
    const said = await mench.intents(q, { if: BROUGHT(skill) }, 'p.hashtag'); assert.deepStrictEqual(said.map(p => p.hashtag), ['GmailSend'], 'and one of the engine is none of an app');
    const names = async (typed, more) => (await pub.suggest(q, '#', typed, null, 'true OR p.id = ANY($L::bigint[])', [], more)).map(x => x.name);
    assert.deepStrictEqual(await names('gmail', { after: BROUGHT(skill) }), ['GmailRule', 'GmailOfMyOwnHouse', 'GmailSend']); assert.deepStrictEqual(await names('gmail'), ['GmailRule', 'GmailSend', 'GmailOfMyOwnHouse'], 'the shortest first where nothing is said of it'); assert.deepStrictEqual((await names('gmailsend', { after: BROUGHT(skill) }))[0], 'GmailSend');
  } finally { await pool.end(); }
});
