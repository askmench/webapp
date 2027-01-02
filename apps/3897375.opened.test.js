// Who opened a task, and when they last did (apps/3897375.opened.js), and what the page says of it. Run: node apps/3897375.opened.test.js
// With a scratch PostgreSQL database named in MENCH_TEST_PG it is asked of a real Mench. What Mench is, in full: https://mench.com/about
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path'), Openings = require('./3897375.opened'), ID = require('../ids'), mench = require('../interactions'), N = Number;
let n = 0; const is = (a, b, why) => { assert.deepStrictEqual(a, b, why); n++; };

// nobody is said not to have opened a task that was theirs before every opening was kept
is(Openings.waits([{ handle: 'Bo', link: 12 }, { handle: 'Cy', link: 12 }, { handle: 'Di', link: 7 }, { handle: 'Cy', link: 14 }], [{ handle: 'Bo' }], 9), ['Cy']); is(Openings.waits([{ handle: 'Cy', link: 12 }], [], 0), [], 'nor where Mench does not say since when');

// on the page: an eye on the faces once all of them opened it, without whoever looks; and in its window everybody, and who did not yet
const read = f => fs.readFileSync(path.join(__dirname, f), 'utf8'), cut = (s, a, b) => { const i = s.indexOf(a), j = s.indexOf(b, i); assert.ok(i >= 0 && j > i, a); return s.slice(i, j); }, say = (h, t, ...v) => t.replace(/\{\}/g, () => v.shift());
const has = { Tx: say, Hx: say, esc: String, icon: x => '<' + x + '>', avatar: u => '(' + u.handle + ')', ME: { handle: 'Ann' }, stepAt: t => t, n: String };
const page = new Function(...Object.keys(has), cut(read('3897375.page.js'), '  const taskSeenBy = ', '  // a space under its own picture') + cut(read('3897375.page.task.js'), '  const taskSeen = ', '  function taskTop(') + 'return { taskSeenBy, peopleOf, taskSeen };')(...Object.values(has));
const ann = { handle: 'Ann', name: 'Ann' }, bo = { handle: 'Bo', name: 'Bo' }, cy = { handle: 'Cy', name: 'Cy' }, did = (u, at) => ({ ...u, cover: '', at });
is([{ people: [ann, bo], seen: [did(bo, '2 pm')] }, { people: [bo, cy], seen: [did(bo, '2 pm'), did(cy, '3 pm')] }, { people: [bo, cy], seen: [did(bo, '2 pm')] }, { people: [ann], seen: [did(bo, '2 pm')] }, { people: [bo] }].map(page.taskSeenBy), ['Opened by Bo, 2 pm', 'Opened by Bo, 2 pm; Cy, 3 pm', '', '', '']);
is([/teye/.test(page.peopleOf([bo], 'Opened by Bo, 2 pm')), /teye/.test(page.peopleOf([bo]))], [true, false]);
is(page.taskSeen({ people: [bo, cy], seen: [did(bo, '2 pm')], unseen: ['Cy'] }).replace(/<[^>]*>/g, '|').replace(/\|+/g, '|'), '|(Bo)|Bo |2 pm|Not opened yet: Cy|');

(async () => {
  if (process.env.MENCH_TEST_PG) await whole(process.env.MENCH_TEST_PG);
  console.log('who opened a task: ' + n + ' tests passed' + (process.env.MENCH_TEST_PG ? '' : ' (set MENCH_TEST_PG to a scratch database to ask a Mench)'));
})().catch(e => { console.error(e); process.exit(1); });

// Ann runs the project of two tasks. Loft was given to Bo and Cy, Old to Cy before every opening was kept
async function whole(url) {
  const { Pool } = require('pg'), born = require('../born'), memory = require('../memory'), pool = new Pool({ connectionString: url, max: 2 }), q = async (sql, args) => (await pool.query(sql, args)).rows;
  try {
    await q('DROP SCHEMA IF EXISTS mench CASCADE'); for (const f of ['schema.sql', 'first.sql']) await q(fs.readFileSync(path.join(__dirname, '..', 'db', f), 'utf8')); born.forget(); memory.forget();
    const H = {}, E = async (h, id = null, mark = '') => (H[h] = N((await q('SELECT mench.append(12274, 12274, 12274, p_id => $2, p_value => $1) AS id', ['@' + h + '\n' + mark + '\n' + h, id]))[0].id)), under = (up, id) => q('SELECT mench.append(12274, 12274, 4230, p_entity_in => $1, p_entity_out => $2)', [up, id]);
    for (const [h, id, kind, mark] of [['GivenTo', ID.ENTITY_INCLUDE, ID.MENTIONS, '+@'], ['ViewIntent', ID.SEEN_INTENT, ID.VIEWS, '']]) { await E(h, id, mark).catch(() => 0); await under(kind, id).catch(() => 0); }
    await q(`SELECT setval(pg_get_serial_sequence('mench.interactions', 'id'), (SELECT max(id) FROM mench.interactions))`);
    for (const h of ['tasks', 'Post', 'Profile', 'Ann', 'Bo', 'Cy', 'Di']) await E(h);
    const task = async h => (H[h] = N((await q('SELECT mench.append(12274, $2, $3, p_value => $1) AS id', ['#' + h + '\n' + h, H.Ann, ID.INTENT]))[0].id)), give = (t, who) => q('SELECT mench.append(12274, $3, $4, p_entity_in => $1, p_intent_in => $2)', [H[who], H[t], H.Ann, ID.ENTITY_INCLUDE]);
    const opens = (minutes, who, t, app = 'tasks', value = null) => q(`SELECT mench.append_via($5, 12274, $1, $3, p_entity_in => $1, p_intent_in => $2, p_value => $4, p_time => '2027-01-01T12:00:00Z'::timestamptz + interval '1 minute' * $6)`, [H[who], H[t], ID.SEEN_INTENT, value, H[app], minutes]);
    await E('WhereATaskIsOpened'); for (const h of ['tasks', 'Post']) await under(H.WhereATaskIsOpened, H[h]); await task('Old'); await give('Old', 'Cy'); await E('OpenedBy'); await task('Loft'); await give('Loft', 'Bo'); await give('Loft', 'Cy'); await give('Loft', 'Di'); born.forget();
    await opens(0, 'Bo', 'Loft'); await opens(90, 'Bo', 'Loft', 'Post'); await opens(95, 'Bo', 'Loft', 'Profile'); await opens(100, 'Ann', 'Loft'); await opens(110, 'Di', 'Loft', 'Profile'); await opens(120, 'Cy', 'Loft', 'tasks', 'in messages: read 5');      // (on the page of a home somebody only passes it, and the last says how far Cy read it as a conversation)
    const openings = Openings({ q, idsOf: born.idsOf }), ann = { id: H.Ann }, when = x => ({ ...x, seen: x.seen && x.seen.map(s => [s.handle, new Date(s.at).toISOString().slice(11, 16)]) });
    is(when(await openings.one(ann, H.Loft, ['Bo', 'Cy', 'Di'])), { seen: [['Bo', '13:30']], unseen: ['Cy'] }, 'when they last did, and nothing of whoever asks. Who only passed it did not open it, and is not said to have missed it');
    is(when(await openings.one(ann, H.Old, ['Cy'])), { seen: undefined, unseen: undefined }, 'nothing is said of one that was given before');
    is([...await openings.unseen(ann, [H.Loft, H.Old])], [[H.Loft, ['Cy']]], 'of several at once, as Workload counts them: the same as in the window of each');
    const row = (h, more) => ({ id: H[h], leads: true, mine: true, people: [{ handle: 'Bo' }, { handle: 'Cy' }], ...more }), list = async rows => (await openings.told(ann, rows)).map(t => when(t).seen);
    is(await list([row('Loft'), row('Loft', { leads: undefined }), row('Loft', { mine: undefined }), row('Loft', { done: true }), row('Loft', { people: [{ handle: 'Cy' }, { handle: 'Di' }] }), row('Old')]), [[['Bo', '13:30']], undefined, [['Bo', '13:30']], undefined, undefined, undefined], 'in a list to whoever runs its project, whoever wrote it, of what is still to be done and whom it is given to');
  } finally { await q('DROP SCHEMA IF EXISTS mench CASCADE').catch(() => {}); await pool.end(); }
}
