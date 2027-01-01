// What was done about a payout, written right on it (apps/7930782.notes.js). Run: node apps/7930782.notes.test.js
// With a scratch PostgreSQL database named in MENCH_TEST_PG it is written on a real Mench, and read by whoever may. What Mench is, in full: https://mench.com/about
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path'), NOTES = require('./7930782.notes'), ID = require('../ids'), { dayNo } = require('./7930787.pace');
let n = 0; const is = (a, b, why) => { assert.deepStrictEqual(a, b, why); n++; };

is(NOTES.written({ words: ' Asked them, they pay this week\n', stays: ['S1', 'S2'], until: '2027-01-09', kind: 'DoneAboutAPayout', holds: 'HoldsUntil', to: 'Homes' }), 'Asked them, they pay this week\n\n@DoneAboutAPayout\n@S1\n@S2\n@HoldsUntil 2027-01-09\n;@Homes');
is(NOTES.written({ words: 'Charged the card again', stays: ['S1'], kind: 'DoneAboutAPayout', holds: 'HoldsUntil', to: 'Ann' }), 'Charged the card again\n\n@DoneAboutAPayout\n@S1\n;@Ann', 'with no day there is no line of one');
is([NOTES.waits([{ at: 30 }, { at: 20, until: 9 }, { at: 10, until: 12 }]), NOTES.waits([{ at: 20, until: 9 }, { at: 10, until: 12 }], 15), NOTES.waits([{ at: 20, until: 9 }], 20), NOTES.waits([])], [9, 12, undefined, undefined], 'the newest that names a day, of those that were written by then');

(async () => {
  if (process.env.MENCH_TEST_PG) await whole(process.env.MENCH_TEST_PG);
  console.log('what was done about a payout: ' + n + ' tests passed' + (process.env.MENCH_TEST_PG ? '' : ' (set MENCH_TEST_PG to a scratch database to write it on a Mench)'));
})().catch(e => { console.error(e); process.exit(1); });

// Ann and Dee run the project Homes, and Bo is in it. Ann runs Boats as well. The home of S1 and S2 is of Homes, that of S3 of Boats, and that of S4 of no project
async function whole(url) {
  const { Pool } = require('pg'), app = require('./6287.layer'), pool = app.track(new Pool({ connectionString: url, max: 4 })), q = async (sql, args) => (await pool.query(sql, args)).rows, N = Number, spaces = require('../spaces'), born = require('../born'), named = require('../named'), pub = require('../publish'), mench = require('../interactions');
  const src = fs.readFileSync(path.join(__dirname, '..', 'server.js'), 'utf8'), cut = src.slice(src.indexOf('const limits = require('), src.indexOf('// Who may see a file.'));      // the reading rule as server.js has it
  const { READABLE, LIMITS } = new Function('require', 'ID', 'NAMED', 'ALL_OF', cut + '\nreturn { READABLE, LIMITS };')(name => name.endsWith('/spaces') ? spaces : require('.' + name), ID, ID.INCLUDES_ANY, ID.INCLUDES_ALL);
  try {
    await q('DROP SCHEMA IF EXISTS mench CASCADE'); for (const f of ['schema.sql', 'first.sql']) await q(fs.readFileSync(path.join(__dirname, '..', 'db', f), 'utf8')); born.forget();
    const H = {}, E = async (h, id = null, mark = '', by = 12274) => (H[h] = N((await q('SELECT mench.append(12274, $3, 12274, p_id => $2, p_value => $1) AS id', ['@' + h + '\n' + mark + '\n' + h, id, by]))[0].id)), under = (up, one, value = null, by = 12274) => q('SELECT mench.append(12274, $4, 4230, p_entity_in => $1, p_entity_out => $2, p_value => $3)', [H[up] || up, H[one] || one, value, by]);
    for (const [h, id, kind, mark] of [['Mention', ID.MENTION, ID.MENTIONS, '@'], ['IncludesAny', ID.INCLUDES_ANY, ID.MENTIONS, ';@'], ['IncludesAll', ID.INCLUDES_ALL, ID.MENTIONS, ':@']]) { await E(h, id, mark); await under(kind, id); }
    await q(`SELECT setval(pg_get_serial_sequence('mench.interactions', 'id'), (SELECT max(id) FROM mench.interactions))`); const S = ['Workspaces', 'Workspace', 'PMSCompanyOf', 'PMSConnections', 'SubTeam', 'ClosedTeams', 'OnlyThisTeam', 'OnlyWhoRunsTheTeam', 'OnlyItsPeople', 'WhoRunsReadsMessages'];
    for (const h of [...S, 'Domains', 'ActiveUsers', 'DoneAboutAPayout', 'HoldsUntil', 'Ann', 'Bo', 'Dee', 'S1', 'S2', 'S3', 'S4']) await E(h);
    for (const p of ['Homes', 'Boats']) { await E(p, null, '', H.Ann); await under('Workspaces', p); await under(p, 'Ann', 'admin', H.Ann); } await under('Homes', 'Dee', 'admin', H.Ann); await under('Homes', 'Bo', 'member', H.Ann); for (const h of ['Ann', 'Bo', 'Dee']) await under('ActiveUsers', h); await under('OnlyWhoRunsTheTeam', 'DoneAboutAPayout'); born.forget(); await named.look(q);
    pub.limitWith({ limits: LIMITS, reads: READABLE }); let beat = 0; spaces.use({ q, idsOf: async () => Object.fromEntries(S.map(h => [h.toLowerCase(), H[h]])), admins: new Set(), members: async () => [H.ActiveUsers], domains: H.Domains, pulse: async () => String(++beat) });
    const site = { id: 12274 }, me = h => ({ id: H[h], handle: h, name: h }), ids = new Map(['S1', 'S2', 'S3', 'S4'].map(h => [H[h], h])), home = (h, ...of) => ({ id: H[h], h, l: { spaces: of.map(x => H[x]) } }), no = p => p.then(() => 'done', e => (e instanceof pub.Say ? 'refused' : e.message));
    const notes = NOTES({ q, pub, born, spaces, readable: id => READABLE({ id }), write: (s, who, text) => pub.publish(pool, q, { site: s, me: who, text, language: 'en' }), says: async rows => new Map(rows.map(r => [String(r.id), r.body])) }), today = '2027-01-01';
    const read = async who => { const its = await notes.of(me(who), ids); return Object.fromEntries([...its].map(([id, list]) => [ids.get(id), list.map(x => [x.says, x.by.h, x.until])])); };

    // nothing is written with no words, no reservation, or a day that is past
    is(await Promise.all([notes.put(site, me('Ann'), [home('S1', 'Homes')], { words: '  ', today }), notes.put(site, me('Ann'), [], { words: 'Asked them', today }), notes.put(site, me('Ann'), [home('S1', 'Homes')], { words: 'Asked them', until: '2026-12-31', today }), notes.put(site, me('Ann'), [home('S1', 'Homes')], { words: 'Asked them', until: 'Friday', today })].map(no)), Array(4).fill('refused')); is(await read('Ann'), {});
    // one intent for the payouts of one project, and one more for each other: whoever runs the project reads it, and nobody else there
    is(await notes.put(site, me('Ann'), [home('S1', 'Homes'), home('S2', 'Homes'), home('S3', 'Boats'), home('S4')], { words: 'Asked them, they pay this week', until: '2027-01-09', today }), { ok: true, notes: 3 }); const day = dayNo('2027-01-09'), first = ['Asked them, they pay this week', 'Ann', day];
    is([await read('Ann'), await read('Dee'), await read('Bo')], [{ S1: [first], S2: [first], S3: [first], S4: [first] }, { S1: [first], S2: [first] }, {}]); const [p] = await mench.intents(q, { entity_creator: H.Ann }, 'p.body', 'p.id', 1); is(p.body, ['Asked them, they pay this week', '', '@' + H.DoneAboutAPayout, '@' + H.S1, '@' + H.S2, '@' + H.HoldsUntil + ' 2027-01-09', ';@' + H.Homes].join('\n'));
    // the newest stands first. One that names no day takes nothing from the day another did, and one that is archived says nothing any more
    await notes.put(site, me('Dee'), [home('S1', 'Homes')], { words: 'Called them once more', today }); is((await read('Ann')).S1, [['Called them once more', 'Dee', undefined], first]); is(NOTES.waits((await notes.of(me('Ann'), ids)).get(H.S1)), day);
    const [last] = await mench.intents(q, { entity_creator: H.Dee }, 'p.id', 'p.id DESC', 1); await mench.takeBack(q, 12274, H.Dee, N(last.id)); is((await read('Ann')).S1, [first]);
  } finally { pub.limitWith(null); await q('DROP SCHEMA IF EXISTS mench CASCADE').catch(() => {}); await pool.end(); }
}
