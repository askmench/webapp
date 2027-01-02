// How fast guests are answered, home by home (apps/11211337.answers.js); what is read of the conversations on a scratch PostgreSQL database named in MENCH_TEST_PG.
// What Mench is, in full: https://mench.com/about
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path'), ID = require('../ids'), make = require('./11211337.answers'), { saidBy, turnsOf, summed } = make, N = Number;
let passed = 0; const test = async (name, run) => { try { await run(); passed++; } catch (e) { process.exitCode = 1; console.error('FAILED: ' + name + '\n', e); } };

async function rules() {
  await test('who wrote a message stands in its first line: a guest, a person of the team, or a program, which answers nobody', () => {
    assert.deepStrictEqual(['[← 2026-12-31 10:05 · Lia · Airbnb]', '[→ 2026-12-31 10:09 · Host, Ana Lopez · Airbnb]', '[→ 2026-12-31 10:09 · Host, hook · Email]', '[→ 2026-12-31 10:09 · Channel · Airbnb]', '[→ 2026-12-31 10:09 · Host · Booking.com]', '[→ Ana]', '[• 2026-12-31 10:09 · System]', null].map(l => Object.values(saidBy(l))),
      [['in', false], ['out', false], ['out', true], ['out', true], ['out', false], ['out', false], ['note', false], ['out', false]]);
  });
  await test('a turn goes from the first message nobody had answered to the first answer of a person', () => {
    const m = (sec, way, program) => ({ sec, way, program }), of = list => turnsOf(list).map(t => [t.at, t.took]);
    assert.deepStrictEqual(of([m(5, 'out'), m(10, 'in'), m(20, 'in'), m(25, 'out', true), m(26, 'note'), m(70, 'out'), m(90, 'out'), m(100, 'in')]), [[10, 60], [100, null]]); assert.deepStrictEqual([of([]), of([m(1, 'out'), m(2, 'out', true)])], [[], []]);
  });
  await test('half of them within so long, how many of a hundred in time, and the one that waited longest', () => {
    const t = (took, waits) => ({ at: 0, took, waits }), s = summed([t(600), t(1200), t(7200), t(null, 300), t(null, 9000)], 3600);
    assert.deepStrictEqual([s.asked, s.half, s.soon, s.longest.waits], [5, 20, 50, 9000], 'one that waits less than that is not known to be in time or not'); assert.deepStrictEqual([summed([t(60), t(180)], 3600).half, summed([t(null, 60)], 3600), summed([], 3600)], [2, { asked: 1, half: null, soon: null, longest: t(null, 60) }, { asked: 0, half: null, soon: null, longest: null }]);
  });
}

async function whole(url) {
  const { Pool } = require('pg'), pool = new Pool({ connectionString: url, max: 2 }), q = async (sql, args) => (await pool.query(sql, args)).rows, mench = require('../interactions'), SITE = 12274, NOW = Date.UTC(2027, 0, 1, 20), sec = (d, h, m = 0) => Date.UTC(2026, 11, d, h, m) / 1000;
  try {
    await q('DROP SCHEMA IF EXISTS mench CASCADE'); for (const f of ['schema.sql', 'first.sql']) await q(fs.readFileSync(path.join(__dirname, '..', 'db', f), 'utf8')); await q(`SELECT setval('mench.interactions_id_seq', (SELECT max(id) FROM mench.interactions))`);
    if (!(await q('SELECT 1 FROM mench.active_entities WHERE id = $1', [ID.REPLY])).length) { await q(`SELECT mench.append(12274, 12274, 12274, p_id => $1, p_value => E'@Reply\\n\\nReply')`, [ID.REPLY]); await mench.write(q, SITE, SITE, ID.INCLUDE, { entity_in: ID.IDEAS, entity_out: ID.REPLY }); }
    let n = 0; const intent = async (line, words = 'Hello') => N(await mench.write(q, SITE, SITE, ID.INTENT, { value: '#T' + (++n) + '\nWith a guest\n\n' + line + '\n' + words })), rows = [];
    const talk = async (listing, waits, [first, ...rest]) => { const head = await intent(first[1]); let last = first[0]; for (const [at, line] of rest) { const id = await intent(line); await mench.write(q, SITE, SITE, ID.REPLY, { intent_in: id, intent_out: head, num: at }); last = at; } rows.push({ intent: head, kind: 'Conversations', listing, began: first[0], last, waits }); return head; };
    const G = '[← 2026-12-30 09:00 · Lia · Airbnb]', P = '[→ 2026-12-30 09:00 · Host, Ana · Airbnb]', H = '[→ 2026-12-30 09:00 · Host, hook · Airbnb]';
    await talk(71, false, [[sec(30, 9), G], [sec(30, 9, 1), H], [sec(30, 9, 30), P], [sec(30, 12), G], [sec(30, 12, 10), P]]); await talk(71, false, [[sec(29, 8), G], [sec(29, 12), P], [sec(29, 13), G]]); const waiting = await talk(72, true, [[sec(31, 8), P], [sec(31, 20), G]]); await talk(72, false, [[sec(1, 8), G], [sec(1, 9), P]]);
    const inbox = { index: async () => ({ rows: [...rows, { intent: 1, kind: 'GuestReviews', listing: 71, began: 0, last: sec(31, 1) }], listings: new Map([[71, { handle: 'Loft', name: 'Loft' }], [72, { handle: 'Suite', name: 'Suite' }]]) }) }, genie = { lookBack: async () => [{ head: rows[0].intent, want: { tag: 'GetOnline', name: 'Get online' } }, { head: rows[1].intent, want: { tag: 'GetOnline', name: 'Get online' } }, { head: waiting, want: null }] }, it = make({ q, inbox, genie, now: () => NOW });
    await test('each home with its turns of these days: one whose guest waits stands first, a program answers nobody, and thanks that nobody answered are not counted', async () => {
      const r = await it.page({ id: 1 }, { days: 14 }); assert.deepStrictEqual(r.all, { asked: 4, half: 30, soon: 50, waiting: 1, since: 24 * 60 });
      assert.deepStrictEqual(r.rows.map(x => [x.listing.t, x.asked, x.half, x.soon, x.longest.minutes, x.longest.waits, x.longest.thread, x.wants]), [['Suite', 1, null, 0, 24 * 60, true, 'T' + (waiting - rows[0].intent ? (await q('SELECT hashtag FROM mench.active_intents WHERE id = $1', [waiting]))[0].hashtag.slice(1) : ''), []], ['Loft', 3, 30, 67, 240, undefined, (await q('SELECT hashtag FROM mench.active_intents WHERE id = $1', [rows[1].intent]))[0].hashtag, [{ name: 'Get online', n: 2 }]]]);
    });
    await test('of some homes alone, and as a key result takes it', async () => {
      assert.deepStrictEqual([(await it.page({ id: 1 }, { days: 14, of: new Set([71]) })).rows.map(x => x.listing.t), await it.numbers({ id: 1 }, { days: 14, of: new Set([71]) }), await it.numbers({ id: 1 }, { days: 60 })], [['Loft'], { soon: [67, 3], half: [30, 3] }, { soon: [60, 5], half: [45, 4] }]);
      assert.strictEqual(await make({ q, inbox: { index: async () => ({ waiting: true }) }, genie }).page({ id: 1 }, { days: 7 }), null, 'while it is still being read nothing is said');
    });
  } finally { await pool.end(); }
}
(async () => { await rules(); if (process.env.MENCH_TEST_PG) await whole(process.env.MENCH_TEST_PG.split(' ')[0]); console.log(process.exitCode ? 'how fast guests are answered: some tests failed' : 'how fast guests are answered: ' + passed + ' tests passed'); })();
