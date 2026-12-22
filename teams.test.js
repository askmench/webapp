// teams.js: whom a member stands with, and who a note kept to a team opens to. Run: node teams.test.js
// With a scratch PostgreSQL database named in MENCH_TEST_PG (e.g. "postgres:///mench_teams") the rule is asked of a real ledger too.
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path');
const teams = require('./teams');
let n = 0; const test = (name, fn) => { try { fn(); n++; } catch (e) { console.error('FAILED: ' + name); throw e; } };
// the reading rule as server.js has it
const src = fs.readFileSync(path.join(__dirname, 'server.js'), 'utf8'), cut = src.slice(src.indexOf('const LIMITS = ['), src.indexOf('/* ---------- the pulse: how the server'));
const { GRANTED } = new Function('require', cut + '\nreturn { GRANTED };')(name => name.endsWith('/teams') ? teams : require(name));

test('whom a reader stands with is worked out once for a question, not once for a note', () => {
  // from 18 to 22 December 2026 it was walked for every note: a count ran for up to an hour, and the site stopped answering
  for (const sub of [0, 77]) { teams.tree.sub = sub;
    const sql = teams.STANDS_WITH('$2'), names = new Set([...sql.matchAll(/\b([a-z]+)\.(?:id|user_in|user_out|post_in|post_out|type|above|below|n)\b/g)].map(m => m[1]));
    for (const a of names) assert.ok(new RegExp('\\b(AS|FROM|JOIN|links|chains) ' + a + '\\b').test(sql) || ['up', 'down', 'tree'].includes(a), 'it names ' + a + ', which it does not read itself: the database would ask it again for every note');
    assert.ok(GRANTED('p', '$2').split(sql).length === 3, 'the reading rule does not go by it'); }
});
test('no note names a visitor, so nothing is asked for one', () => { for (const who of [0, null, undefined, '']) assert.strictEqual(GRANTED('p', who), 'false'); });
test('the tree is read by its type, five levels at the most', () => { teams.tree.sub = 77; const sql = teams.STANDS_WITH(5); assert.ok(/c\.type = 77/.test(sql) && (sql.match(/\.n < 5/g) || []).length === 2); });

(async () => {
  if (process.env.MENCH_TEST_PG) await whole(process.env.MENCH_TEST_PG);
  console.log('who a member stands with: ' + n + ' tests passed' + (process.env.MENCH_TEST_PG ? '' : ' (set MENCH_TEST_PG to a scratch database to ask a ledger)'));
})().catch(e => { console.error(e); process.exit(1); });

// A company of five levels, and a team beside it. Each note is kept to one team (;@), to two teams at once (:@ and :@) or to one member
async function whole(url) {
  const { Pool } = require('pg'), pool = new Pool({ connectionString: url }), q = async (sql, args) => (await pool.query(sql, args)).rows, N = Number;
  try {
    await q('DROP SCHEMA IF EXISTS mench CASCADE'); await q(fs.readFileSync(path.join(__dirname, 'db', 'schema.sql'), 'utf8'));
    const SUB = 900, id = { ops: 1, canada: 2, cleaning: 3, vancouver: 4, night: 5, usa: 6, other: 7, ana: 11, bo: 12, cy: 13, di: 14, eve: 15, fay: 16, gil: 17 }; let link = 1000, post = 100;
    for (const [h, i] of Object.entries(id)) await q(`INSERT INTO mench.users(id, version, creator, handle, name) VALUES ($1, $1, 1, $2::text, $2::text)`, [i, h]);
    const put = async (type, a, b) => { const l = ++link; await q(`INSERT INTO mench.chains(id, time, domain, creator, type, user_in, user_out) VALUES ($1, now(), 1, 1, $2, $3, $4)`, [l, type, a, b]); await q(`INSERT INTO mench.links(id, type, creator, user_in, user_out) VALUES ($1, $2, 1, $3, $4) ON CONFLICT DO NOTHING`, [l, type, a, b]); };
    const kept = async (mark, ...to) => { const p = ++post; await q(`INSERT INTO mench.posts(id, version, creator, hashtag, body) VALUES ($1::bigint, $1::bigint, 1, 'P' || $1::text, 'x')`, [p]); for (const u of to) await q(`INSERT INTO mench.links(id, type, creator, user_in, post_in) VALUES ($1, $2, 1, $3, $4)`, [++link, mark, u, p]); return p; };
    for (const [a, b] of [['ops', 'canada'], ['canada', 'cleaning'], ['cleaning', 'vancouver'], ['vancouver', 'night'], ['ops', 'usa']]) await put(SUB, id[a], id[b]);
    for (const [t, m] of [['ops', 'ana'], ['canada', 'bo'], ['night', 'cy'], ['usa', 'di'], ['other', 'eve'], ['cleaning', 'fay'], ['usa', 'fay']]) await put(teams.UNDER, id[t], id[m]);
    const ANY = 27984, ALL = 43513, notes = { ops: await kept(ANY, id.ops), canada: await kept(ANY, id.canada), night: await kept(ANY, id.night), usa: await kept(ANY, id.usa), two: await kept(ANY, id.night, id.other), both: await kept(ALL, id.canada, id.usa), gil: await kept(ANY, id.gil) };
    teams.tree.sub = SUB;
    const opens = async note => (await Promise.all(['ana', 'bo', 'cy', 'di', 'eve', 'fay', 'gil'].map(async m => { const a = (await q(`SELECT ${GRANTED('p', id[m])} AS ok FROM mench.posts p WHERE p.id = $1`, [notes[note]]))[0].ok, b = (await q(`SELECT ${GRANTED('p', '$2')} AS ok FROM mench.posts p WHERE p.id = $1`, [notes[note], id[m]]))[0].ok; assert.strictEqual(a, b); return a ? m : ''; }))).filter(Boolean).join(' ');
    const is = async (note, who, why) => { assert.strictEqual(await opens(note), who, why); n++; };
    await is('ops', 'ana bo cy di fay', 'everyone in the company, and nobody of the team beside it');
    await is('canada', 'ana bo cy fay', 'Canada, what is under it, and who is in the team above');
    await is('night', 'ana bo cy fay', 'the deepest team, and who is in each team above it');
    await is('usa', 'ana di fay', 'not Canada');
    await is('two', 'ana bo cy eve fay', 'either of two teams');
    await is('both', 'ana fay', 'both of two teams');
    await is('gil', 'gil', 'one member');
    // asking to join opens nothing, whoever the asking is written by; being let in does
    await q(`INSERT INTO mench.links(id, type, creator, user_in, user_out, value) VALUES ($1, $2, $3, $4, $3, 'join')`, [++link, teams.UNDER, id.gil, id.usa]);
    await is('usa', 'ana di fay', 'who only asked to join reads nothing');
    await q(`INSERT INTO mench.links(id, type, creator, user_in, user_out, value) VALUES ($1, $2, 1, $4, $3, 'member')`, [++link, teams.UNDER, id.gil, id.usa]);
    await is('usa', 'ana di fay gil', 'and reads it once let in');
    teams.tree.sub = 0; await is('ops', 'ana', 'with no tree, only who is placed in the team itself');
  } finally { await q('DROP SCHEMA IF EXISTS mench CASCADE').catch(() => {}); await pool.end(); }
}
