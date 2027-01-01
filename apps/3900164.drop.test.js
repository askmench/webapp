// Connectors: what a connection brought in of one kind is deleted once whoever made it asks, and nothing else is (3900164.drop.js). On a scratch PostgreSQL database named in MENCH_TEST_PG (it is emptied).
// Run: node apps/3900164.drop.test.js      What Mench is, in full: https://mench.com/about
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path'), ID = require('../ids'), mench = require('../interactions'), spaces = require('../spaces'), Drop = require('./3900164.drop'), N = Number;

assert.deepStrictEqual(['PMSTasks', 'SavedReplies', 'Conversations', 'GuestReviews', 'Listings', 'Nothing'].filter(Drop.drops), ['PMSTasks', 'SavedReplies'], 'a kind of intents that are no conversation can go by itself, and no other');

async function whole(url) {
  const { Pool } = require('pg'), pool = new Pool({ connectionString: url }), q = async (text, args) => (await pool.query(text, args)).rows, sql = f => fs.readFileSync(path.join(__dirname, '..', 'db', f), 'utf8'), write = work => require('../together')(pool, work), SITE = 12274;
  try {
    await q('DROP SCHEMA IF EXISTS mench CASCADE'); for (const f of ['schema.sql', 'first.sql']) await q(sql(f)); await q(`SELECT setval('mench.interactions_id_seq', 9000000)`); require('../born').told(null);
    const add = async (by, type, o = {}) => N((await q('SELECT mench.append($1, $2, $3, p_entity_in => $4, p_entity_out => $5, p_intent_in => $6, p_intent_out => $7, p_num => $8, p_value => $9, p_id => $10) AS id', [SITE, by, type, o.ui ?? null, o.uo ?? null, o.pi ?? null, o.po ?? null, o.num ?? null, o.v ?? null, o.id ?? null]))[0].id);
    const typed = async (h, kind, id) => { if (!(await q('SELECT 1 FROM mench.active_entities WHERE id = $1', [id])).length) await add(SITE, ID.ENTITY, { v: '@' + h + '\n\n' + h, id }); if (!(await q('SELECT 1 FROM mench.active_links WHERE entity_in = $1 AND entity_out = $2', [kind, id])).length) await add(SITE, ID.INCLUDE, { ui: kind, uo: id }); };
    await typed('MentionT', ID.MENTIONS, ID.MENTION); await typed('ReplyT', ID.IDEAS, ID.REPLY); await typed('AnyT', ID.MENTIONS, ID.INCLUDES_ANY); await typed('ViewedAnyT', ID.IDEAS, ID.VIEWED_ANY);
    const $ = {}; for (const h of ['Ann', 'Ben', 'LeftToDelete', 'PMSTasks', 'SavedReplies', 'PMSTaskTitle']) $[h] = await add(SITE, ID.ENTITY, { v: '@' + h + '\n\n' + h });
    const conn = await add($.Ann, ID.ENTITY, { v: '@Guesty\n\nGuesty' }), old = await add($.Ann, ID.ENTITY, { v: '@GuestyBefore\n\nGuesty' }), other = await add($.Ben, ID.ENTITY, { v: '@Hostaway\n\nHostaway' }), project = await add(conn, ID.ENTITY, { v: '@GuestyTasks\n\nGuesty Tasks' });
    await add(conn, ID.INCLUDE, { ui: conn, uo: project });
    // a record as an import writes it: its words, its kind with its key, its project, who reads it, and its title in words
    const bring = async (by, kind, k, words = 'CLEAN the loft for Ada Lovelace') => { const p = await add(by, ID.INTENT, { v: '#S' + String(k).padStart(14, '0') + '\n' + words }); await add(by, ID.MENTION, { pi: p, ui: $[kind], v: '88' + k }); await add(by, ID.INCLUDES_ANY, { pi: p, ui: by }); if (by === conn && kind === 'PMSTasks') await add(by, ID.MENTION, { pi: p, ui: project }); await add(by, ID.MENTION, { pi: p, ui: $.PMSTaskTitle, v: words }); return p; };
    const mine = []; for (let i = 0; i < 90; i++) mine.push(await bring(i % 9 ? conn : old, 'PMSTasks', i)); const kept = [await bring(conn, 'SavedReplies', 500), await bring(other, 'PMSTasks', 501)];
    const comment = await add($.Ben, ID.INTENT, { v: '#BensWord\nBen says the loft is done' }); await add($.Ben, ID.REPLY, { pi: comment, po: mine[1] });
    const shut = await add($.Ben, ID.INTENT, { v: '#BensSecret\nFor whoever saw that task' }); await add($.Ben, ID.VIEWED_ANY, { pi: shut, po: mine[2] });

    const lines = [], waits = [], x = { q, write, at: async () => ({ lefttodelete: $.LeftToDelete }), kinds: async () => new Map([['PMSTasks', $.PMSTasks], ['SavedReplies', $.SavedReplies]]), rest: async ms => { waits.push(ms); }, log: l => lines.push(l),
      makers: async id => (id === conn ? { site: SITE, all: [conn, old] } : null) }, drop = Drop(x), was = spaces.now; spaces.now = async () => ({ byId: new Map([[project, { id: project, creator: conn }]]) });
    const stand = async () => N((await mench.intents(q, { id: mine }, 'count(*) AS n'))[0].n);
    assert.strictEqual(await drop.count(conn, 'PMSTasks'), 90, 'its own and those of the connection before it'); assert.strictEqual(await drop.go(), 0, 'nothing goes that nobody asked for'); assert.strictEqual(await stand(), 90);
    // called off on the way, the rest of them stays
    const late = Drop({ ...x, rest: async ms => { slept.push(ms); clock += ms; if (slept.length === 3) await write(async run => mench.takeBack(run, SITE, $.Ann, (await mench.links(run, { entity_in: $.LeftToDelete, alone: true }, 'id')).map(l => N(l.id)))); }, now: () => (clock += 60) }), slept = []; let clock = 0;
    await late.ask(SITE, $.Ann, conn, 'PMSTasks'); assert.strictEqual(await late.go(), 7, 'one, then two, then four, since each change took but 60 thousandths of a second'); assert.strictEqual(await stand(), 83); assert.deepStrictEqual([...new Set(slept)], [240], 'and a rest four times as long after each'); assert.match(lines.pop(), /called off/);
    await drop.ask(SITE, $.Ann, conn, 'PMSTasks'); const n = await drop.go(); spaces.now = was;
    assert.strictEqual(n, 83); assert.strictEqual(await stand(), 0); assert.ok(waits.length >= 3 && waits.every(ms => ms >= 20), 'a rest after each few');
    assert.deepStrictEqual((await mench.links(q, { if: '(l.intent_in = ANY(:p::bigint[]) OR l.intent_out = ANY(:p::bigint[]))', given: { p: mine } }, 'l.intent_in')).map(r => N(r.intent_in)), [shut], 'nothing hangs on them any more but what keeps an intent of somebody else closed');
    assert.strictEqual(N((await q(`SELECT count(*) AS n FROM mench.interactions WHERE value LIKE '%Ada Lovelace%' AND entity_creator = ANY($1::bigint[]) AND intent_in = ANY($2::bigint[])`, [[conn, old], mine]))[0].n), 0, 'their words are in no version of them');
    assert.strictEqual((await mench.intents(q, { id: [...kept, comment, shut] }, 'id')).length, 4, 'what is of another kind, of another connection or of somebody else stays'); assert.strictEqual((await mench.entities(q, { id: project }, 'id')).length, 0, 'and the project made for them is gone');
    assert.strictEqual((await mench.links(q, { entity_in: $.LeftToDelete, alone: true }, 'id')).length, 0, 'it is said no more'); assert.strictEqual(lines.length, 1); assert.ok(!/Lovelace/.test(lines.join()));
    assert.strictEqual((await q('SELECT count(*) AS n FROM mench.interactions WHERE entity_creator = $1 AND entity_type = $2', [$.Ann, ID.REMOVAL]))[0].n > 90, true, 'whoever asked is the one who took them away'); assert.deepStrictEqual([...await drop.under()], []);
  } finally { await pool.end(); }
}
const url = process.env.MENCH_TEST_PG; if (url) whole(url).then(() => console.log('ok: what a connection brought in of one kind is deleted'), e => { console.error(e); process.exit(1); }); else console.log('ok (without a database)');
