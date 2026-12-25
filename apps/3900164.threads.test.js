// The conversations recorded one message after the other, recorded as new ones are (apps/3900164.threads.js). Run: node apps/3900164.threads.test.js
// What Mench is: https://mench.com/about. MENCH_TEST_PG names a scratch database: conversations are written there as they were, and rewritten.
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path'), threads = require('./3900164.threads'), { anew } = threads, { NEWEST } = require('../ledgerorder');
let passed = 0; const test = async (name, fn) => { try { await fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n  ' + (e.stack || e.message)); process.exitCode = 1; } };
const SAID = 50, CONN = 7, L = (id, type, node, num, value = null, more = {}) => ({ id, type, creator: CONN, entity_in: type === 31834 ? null : node, entity_out: null, intent_out: type === 31834 ? node : null, num, value, ...more });
const message = (over = {}) => { const m = { hashtag: 'S1', body: 'Host · Airbnb\n;@7\n@50 1700000060.99\n@8\n@9\n+#101\n\n[→ now]\nHi @there,\n\n@8 is a word here\n+#101', parent: 101,
  links: [L(1, 27984, 7, 1), L(2, 31835, 50, 2, '1700000060.99'), L(3, 31835, 8, 3), L(4, 31835, 9, 4), L(5, 31834, 101, 5), L(6, 31835, 77, 6), L(9, 31777, 3, null, null, { creator: 3 })], ...over }; return { value: '#' + m.hashtag + '\n' + m.body, ...m }; };
const of = m => anew({ said: SAID, head: 100, m, by: CONN, known: new Set([8, 7]) });
(async () => {
  await test('a message answers the first one, with its moment; whom the first names already and its line of time go; what it says stays', () => {
    assert.deepStrictEqual(of(message()), { body: 'Host · Airbnb\n;@7\n@9\n+#100 1700000060.99\n\n[→ now]\nHi @there,\n\n@8 is a word here\n+#101', reply: 5, sent: 1700000060, value: '1700000060.99', gone: [2, 3], kept: [[4, 2], [6, 4]] });
  });
  await test('where anything is not as expected, it is left and says why', () => {
    const links = message().links;
    assert.strictEqual(of(message({ value: '#S1\nsomething else' })), 'another text'); assert.strictEqual(of(message({ parent: 5 })), 'another reply');
    assert.strictEqual(of(message({ links: links.filter(l => l.id !== 3) })), 'a line and its link differ'); assert.strictEqual(of(message({ links: links.slice(0, 3) })), 'fewer links than lines');
    assert.strictEqual(of(message({ links: links.map(l => (l.id === 4 ? { ...l, entity_in: 10 } : l)) })), 'a line and its link differ');
    assert.strictEqual(of(message({ body: 'Host\n;@7\nhello\n\nx', links: links.slice(0, 2) })), 'a line that names nothing'); assert.strictEqual(of(message({ body: 'Host\n;@7\n\nx', links: links.slice(0, 1) })), 'no reply or no moment');
  });
  if (process.env.MENCH_TEST_PG) await test('on a ledger: the newest and the order stay, the caches say what the chains say, and a second turn finds nothing', async () => {
    const { Pool } = require('pg'), pool = new Pool({ connectionString: process.env.MENCH_TEST_PG, max: 3 }), q = async (sql, args) => (await pool.query(sql, args)).rows, one = async (sql, args) => Number(Object.values((await q(sql, args))[0])[0]);
    try {
      await q('DROP SCHEMA IF EXISTS mench CASCADE'); for (const f of ['schema.sql', 'first.sql']) await q(fs.readFileSync(path.join(__dirname, '..', 'db', f), 'utf8'));
      const E = (h, id = null) => one(`SELECT mench.append(12274, 12274, 12274, p_id => $2, p_value => $1)`, ['@' + h + '\n\n' + h, id]), type = async (h, kind, id) => { const e = await E(h, id); await q(`SELECT mench.append(12274, 12274, 4230, p_entity_in => $1, p_entity_out => $2)`, [kind, e]); return e; };
      await type('Mention', 13550, 31835); await type('Reply', 4486, 31834); await type('IncludesAny', 13550, 27984); const last = await type('PMSLastMessageAt', 4486), said = await E('PMSMessageAt'), conn = await E('Conn'), ann = await E('Ann'), bob = await E('Bob');
      const link = (t, i, x) => one(`SELECT mench.append($1, $1, $2, p_entity_in => $3, p_intent_in => $4, p_intent_out => $5, p_num => $6, p_value => $7, p_voids => $8)`, [conn, t, x.e || null, i, x.i || null, x.n === undefined ? null : x.n, x.v || null, x.z || null]);
      const write = async (by, lines, text) => { const i = await one(`SELECT mench.append($1, $2, 12273, p_value => $3)`, [conn, by, '#M' + Math.random().toString(36).slice(2) + '\nGuest\n' + lines.map(([s, id, v]) => s + id + (v ? ' ' + v : '')).join('\n') + '\n\n' + text]); let n = 0; for (const [s, id, v] of lines) await link(s === '+#' ? 31834 : s === ';@' ? 27984 : 31835, i, { [s === '+#' ? 'i' : 'e']: id, n: ++n, v }); return i; };
      const thread = async k => { const T = 1700000000 + k * 1000, a = await write(ann, [[';@', conn], ['@', said, T + '.11'], ['@', bob]], 'one ' + k); let p = await link(last, a, { e: conn, i: a, n: T });
        const b = await write(conn, [[';@', conn], ['@', said, (T + 60) + '.22'], ['@', ann], ['+#', a]], 'two'); p = await link(last, b, { e: conn, i: a, n: T + 60, z: p }); const c = await write(ann, [[';@', conn], ['@', said, (T + 120) + '.33'], ['@', conn], ['+#', b]], 'three'); await link(last, c, { e: conn, i: a, n: T + 120, z: p }); return [a, b, c]; };
      const made = []; for (let k = 0; k < 5; k++) made.push(await thread(k)); const alone = await write(ann, [[';@', conn], ['@', said, '1700009000.44']], 'alone'); await link(last, alone, { e: conn, i: alone, n: 1700009000 });
      const odd = await thread(9); await q(`SELECT mench.append($1, $1, 44395, p_voids => (SELECT id FROM mench.links WHERE intent_in = $2 AND entity_in = $3))`, [conn, odd[1], ann]);      // a link of the second message is gone, and its line still there
      const same = async () => { const r = await q('SELECT * FROM mench.compare()'); assert.deepStrictEqual(r.filter(x => Number(x.held) !== Number(x.same)), []); }; await same();
      const newest = h => one(`SELECT ${NEWEST('$1', '$2')}`, [h, [conn]]), older = require('../ledgerorder').older; older.id = last; for (const [a, , c] of made) assert.strictEqual(await newest(a), c);
      const said$ = [], r = await threads(pool, { last, said, most: 4, rest: 0, log: l => said$.push(l) }); assert.deepStrictEqual({ ...r }, { done: 6, left: 1, messages: 10, chains: 10 + 10 + 15 + 1 }); assert.match(said$.join('\n'), /1 were left \(1 a line and its link differ\)|1 were left/);
      older.id = 0; for (const [a, b, c] of made) { assert.strictEqual(await newest(a), c); assert.deepStrictEqual((await q(`SELECT intent_in::int AS m, num::int AS n, value AS v FROM mench.links WHERE intent_out = $1 AND type = 31834 ORDER BY num`, [a])).map(x => [x.m, x.v]), [[b, x(b)], [c, x(c)]].map(([m, v]) => [m, v])); }
      function x(i) { const k = made.findIndex(t => t.includes(i)), j = made[k].indexOf(i); return (1700000000 + k * 1000 + j * 60) + ['.11', '.22', '.33'][j]; }
      await same(); assert.match((await q(`SELECT body FROM mench.intents WHERE id = $1`, [made[0][2]]))[0].body, new RegExp('^Guest\\n;@' + conn + '\\n\\+#' + made[0][0] + ' 1700000120\\.33\\n\\nthree$'));
      assert.strictEqual(await one(`SELECT count(*) FROM mench.chains WHERE type = $1`, [last]), 3); assert.strictEqual((await q(`SELECT tgenabled AS on FROM pg_trigger WHERE tgname = 'chains_guard'`))[0].on, 'O');      // (the odd one keeps its own)
      const again = await threads(pool, { last, said, rest: 0 }); assert.deepStrictEqual({ ...again }, { done: 0, left: 1, messages: 0, chains: 0 });
    } finally { await q('DROP SCHEMA IF EXISTS mench CASCADE').catch(() => {}); await pool.end(); }
  });
  console.log('threads: ' + passed + ' tests passed');
})();
