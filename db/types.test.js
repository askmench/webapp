// The links of the older types, moved to the few of today (db/types.js): what each says before and after, what the server before this one
// writes meanwhile, and the types gone. Run: node db/types.test.js      What Mench is, in full: https://mench.com/about
// On a real ledger, in the scratch PostgreSQL database named in MENCH_TEST_PG (it is emptied); without one, only the rules are read.
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path');
const { turn, RULE, PRIVATE, TWO, GONE } = require('./types'), ID = require('../ids'), L = { ...require('../listed'), INCLUDE: ID.INCLUDE, LISTED: ID.LISTED_INTENT, FOLLOW: ID.FOLLOW, SEEN: ID.SEEN_ENTITY, VOID: ID.VOID };
const N = Number, S = 3112531, IN = 4230, FOLLOW = 3453406, SEEN = 44176, VOID = 44395, PIN = 34513, LIKE = 42292, FEWER = 31840, GIVEN = 7545, INTENT = 12273, ENTITY = 12274, KIND = 31777;

/* Each older type with a link of it, and what says it now. The slots: from an entity, to an entity, left an intent, right an intent; `me` wrote it.
   F is the entity the older type is. `also` is another shape the same type had */
const SAID = {
  Finished: [{ from: 'me', left: 'step', right: 'task' }, [S, { from: 'me', to: 'F', left: 'step', right: 'task' }]],
  RatingReason: [{ from: 'a', left: 'one', num: -1, value: 'cold' }, [S, { from: 'a', to: 'F', left: 'one', num: -1, value: 'cold' }]],
  RatingTaskDismissed: [{ from: 'me', right: 'one' }, [S, { from: 'me', to: 'F', right: 'one' }]],
  ConversationAside: [{ left: 'one', right: 'two', value: 'genie:read:5' }, [S, { to: 'F', left: 'one', right: 'two', value: 'genie:read:5' }]],
  LoopRun: [{ from: 'a', right: 'one', num: 29956875 }, [S, { from: 'a', to: 'F', right: 'one', num: 29956875 }], { also: [{ from: 'a', to: 'b', right: 'one', num: 29956876, value: '3 written' }, [S, { from: 'a', to: 'b', right: 'one', num: 29956876, value: '3 written' }]] }],
  WorkflowRun: [{ from: 'me', to: 'a', left: 'one', right: 'two' }, [S, { from: 'me', to: 'a', left: 'one', right: 'two', num: '{id}' }], { also: [{ from: 'me', to: 'a', left: 'one', right: 'task', num: 77, value: 'why' }, [S, { from: 'me', to: 'a', left: 'one', right: 'task', num: 77, value: 'why' }]],
    more: [[{ from: 'me', to: 'b', right: 'two', num: 29956870, value: '5' }, [S, { from: 'me', to: 'b', right: 'two', num: 29956870, value: '5' }]], [{ from: 'me', left: 'step', right: 'task', num: 77 }, [S, { from: 'me', to: 'F', left: 'step', right: 'task', num: 77 }]],
      [{ from: 'me', left: 'step', num: 77 }, [S, { from: 'me', to: 'F', left: 'step', num: 77 }]], [{ from: 'me', to: 'c', left: 'step', num: 77 }, [S, { from: 'me', to: 'F', left: 'step', num: 77, value: '@{c}' }]]] }],
  AITold: [{ from: 'me', to: 'a', num: 'two', value: '900 0.001' }, [S, { from: 'a', to: 'F', left: 'two', value: '900 0.001' }], { also: [{ from: 'me', right: 'one', num: 'two', value: '80 0' }, [S, { from: 'me', to: 'F', left: 'two', right: 'one', value: '80 0' }]] }],
  SentToList: [{ to: 'a', left: 'one', num: 3, value: 'email' }, [S, { from: 'a', to: 'F', left: 'one', num: 3, value: 'email\n\n{id}' }], { also: [{ to: 'b', left: 'one', num: 3, value: 'text\ndone\n77\n3\n0' }, [S, { from: 'b', to: 'F', left: 'one', num: 3, value: 'text\ndone\n77\n3\n0' }]] }],
  SentToMember: [{ to: 'b', left: 'one', num: 77, value: 'text' }, [S, { from: 'b', to: 'F', left: 'one', num: 77, value: 'text' }]],
  TimeTracked: [{ from: 'a', left: 'task' }, [S, { from: 'a', to: 'F', left: 'task' }], { also: [{ from: 'me', to: 'a' }, null] }],
  ArchivedTasks: [{ from: 'me', left: 'task', right: 'task' }, [S, { from: 'me', to: 'F', left: 'task', right: 'task' }], { also: [{ from: 'me', to: 'a' }, [IN, { from: 'F', to: 'a' }]] }],
  AgentNotebooks: [{ from: 'a', to: 'me', num: 'one' }, [IN, { from: 'F', to: 'a', num: 'one' }], { also: [{ from: 'me', right: 'two', num: 'one', value: '55' }, [S, { from: 'me', to: 'F', right: 'two', num: 'one', value: '55' }]] }],
  FailedAnswer: [{ from: 'me', right: 'one', num: 'a', value: 'gpt key' }, [S, { from: 'me', to: 'F', right: 'one', num: 'a', value: 'gpt key' }], { also: [{ from: 'me', to: 'a', num: 'a', value: 'gpt busy' }, [IN, { from: 'F', to: 'me', num: 'a', value: 'gpt busy' }]] }],
  EmailStopped: [{ from: 'a', to: 'me' }, [IN, { from: 'F', to: 'me', num: 'a' }], { also: [{ to: 'me', left: 'one' }, [S, { from: 'me', to: 'F', left: 'one' }]] }],
  EmailBounced: [{ from: 'F', to: 'a', num: '9007199254740993', value: 'x@y.test' }, [IN, { from: 'F', to: 'a', num: '9007199254740993', value: 'x@y.test' }]],
  VaultEntry: [{ from: 'me', to: 'me', value: 'v1:locked' }, [IN, { from: 'F', to: 'me', value: 'v1:locked' }]],
  AIAgentBudget: [{ from: 'me', to: 'a', value: '25' }, [IN, { from: 'F', to: 'a', value: '25' }]],
  PayrollPayDays: [{ from: 'a', to: 'b', value: '22,7' }, [IN, { from: 'F', to: 'a', value: '22,7' }]],
  JobPaused: [{ from: 'a', to: 'me' }, null],
  ChannelNotApplicable: [{ from: 'a', to: 'b' }, [IN, { from: 'F', to: 'a', num: 'b' }]],
  AIModelBudget: [{ from: 'me', to: 'a', value: '12.5' }, [IN, { from: 'F', to: 'me', num: 'a', value: '12.5' }]],
  LicenseLocalNumber: [{ from: 'a', to: 'b', value: '26-1' }, [IN, { from: 'F', to: 'a', num: 'b', value: '26-1' }]],
  ChannelLiveRating: [{ from: 'a', to: 'b', num: 213, value: '4.87/5' }, [IN, { from: 'F', to: 'a', num: 'b', value: '4.87/5 213' }]],
  LicenseSeen: [{ from: 'a', to: 'b', num: 3, value: '26-1 H9' }, [IN, { from: 'F', to: 'a', num: 'b', value: '3 26-1 H9' }]],
  ContextServed: [{ from: 'me', to: 'a', num: 88 }, [IN, { from: 'F', to: 'me', num: 'a', value: '88' }]],
  TeamOrder: [{ from: 'me', to: 'a', num: 1500 }, [IN, { from: 'F', to: 'me', num: 'a', value: '1500' }]],
  MessageAccepted: [{ from: 'a', to: 'me', value: '\u2063' + '0'.repeat(32) }, [IN, { from: 'F', to: 'me', num: 'a' }]],
  PayrollRent: [{ from: 'a', to: 'b', value: '600' }, [IN, { from: 'F', to: 'b', num: 'a', value: '600' }]],
  PayrollFrequency: [{ from: 'a', to: 'b' }, [IN, { from: 'b', to: 'a' }]],
  SubTeam: [{ from: 'a', to: 'b', num: 1000 }, [IN, { from: 'a', to: 'b', num: 1000, value: '@{F}' }]],
  NamedAfter: [{ from: 'a', to: 'b' }, [FOLLOW, { from: 'a', to: 'b', value: '@{F}' }]],
  AppReads: [{ from: 'a', to: 'b' }, [FOLLOW, { from: 'b', to: 'a', value: '@{F}' }]],
  JobRun: [{ from: 'a', to: 'me', num: 29956880, value: 'well' }, [S, { from: 12274, to: 'looprun', right: 'works', num: 29956880, value: 'well' }], { also: [{ from: 'b', to: 'me', num: 29956881, value: 'of a work that no loop is for' }, null] }],
  LoginAsTakeover: [{ from: 'me', to: 'a', value: 'in' }, [SEEN, { from: 'a', to: 'me', value: '@{F} in' }]],
  Reposted: [{ from: 'me', right: 'one' }, [PIN, { from: 'me', right: 'one' }]],
  ShowFewer: [{ from: 'me', right: 'one' }, [FEWER, { from: 'me', right: 'one' }]],
  MessageReaction: [{ from: 'me', right: 'one', value: '👍\u2063' + 'a'.repeat(32) }, [LIKE, { from: 'me', right: 'one', value: '👍' }]],
  NewNoteWho: [{ from: 'me', to: 'a' }, [IN, { from: 'NextIntentReaders', to: 'me', value: '@{a}' }]],
  WorkspaceNow: [{ from: 'F', to: 'me', num: 'a' }, null] };

let n = 0; const list = [], test = (name, fn) => list.push([name, fn]);
test('every rule has a link that shows it, and no type is ruled twice', () => {
  const shown = new Set(Object.keys(SAID).map(h => RULE.get(h.toLowerCase()))), bare = [...RULE].filter(([, r]) => !shown.has(r)).map(([h]) => h);
  assert.deepStrictEqual(bare.filter(h => h !== 'givento'), [], 'a rule no link here shows'); assert.ok(Object.keys(SAID).every(h => RULE.has(h.toLowerCase())));
  const src = fs.readFileSync(path.join(__dirname, 'types.js'), 'utf8'), said = [...src.slice(src.indexOf('const RULES'), src.indexOf('const RULE =')).matchAll(/'([A-Z][A-Za-z0-9 ]+)'/g)].flatMap(m => m[1].split(' ')); assert.strictEqual(new Set(said).size, said.length, 'a type stands in two rules'); assert.strictEqual(RULE.size, said.length);
  assert.ok(TWO.every(h => RULE.has(h.toLowerCase())) && GONE.every(h => RULE.has(h.toLowerCase())) && PRIVATE.length > 50);
  assert.deepStrictEqual([L.INCLUDE, L.FOLLOW, L.LISTED, L.SEEN, L.VOID], [IN, FOLLOW, S, SEEN, VOID]);
});

async function whole(url) {
  const { Pool } = require('pg'), pool = new Pool({ connectionString: url }), q = async (sql, args) => (await pool.query(sql, args)).rows;
  const is = (x, y, why) => { assert.deepStrictEqual(x, y, why); n++; };
  try {
    await q('DROP SCHEMA IF EXISTS mench CASCADE'); for (const f of ['schema.sql', 'first.sql']) await q(fs.readFileSync(path.join(__dirname, f), 'utf8'));
    const add = async (type, c = {}, by = 12274, more = {}) => N((await q(`SELECT mench.append_via($1, 12274, $2, $3, p_entity_in => $4, p_entity_out => $5, p_intent_in => $6, p_intent_out => $7, p_num => $8, p_value => $9, p_voids => $10, p_id => $11, p_time => $12) AS id`,
      [more.app || 0, by, type, c.from ?? null, c.to ?? null, c.left ?? null, c.right ?? null, c.num ?? null, c.value ?? null, c.voids ?? null, more.id ?? null, more.time ?? null]))[0].id);
    const U = {}, entity = async (h, id) => (U[h] = await add(ENTITY, { value: '@' + h + '\n\n' + h }, U.me || 12274, id ? { id } : {})), place = async (kind, id, num = null) => add(IN, { from: kind, to: id, num });
    for (const [h, id, kind] of [['Follow', FOLLOW, 32292], ['Pin', PIN, KIND], ['VoteUp', LIKE, KIND], ['VoteDown', FEWER, KIND], ['EntityInclude', GIVEN, 13550], ['Mention', 31835, 13550]]) { await entity(h, id); await place(kind, id); }
    await q(`SELECT setval('mench.chains_id_seq', 5000000)`);
    for (const h of ['me', 'Shervin', 'a', 'b', 'c', 'App', 'HiddenTransaction', 'ContextLinks', 'PrivateValues', 'SaysOfTwo', 'NextIntentReaders', 'Loops']) await entity(h);
    const P = {}; for (const h of ['one', 'two', 'task', 'step', 'last']) P[h] = await add(INTENT, { value: '#' + h + '\nAn intent ' + h }, U.me);
    P.works = await add(INTENT, { value: '#works\nDo the work' }); await add(31835, { from: U.Loops, left: P.works, value: '20' }); await add(31835, { from: U.a, left: P.works });      // a loop the site keeps for itself, of the work @a
    for (const h of RULE.keys()) { const id = await entity(h); await place(KIND, id); await place(U.HiddenTransaction, id); } await place(U.ContextLinks, U.givento, 3);
    const F = h => U[h.toLowerCase()];
    // a link as it is written here, with its names as numbers: `f` the older type, `id` the older link
    const slots = (c, f, id) => { const at = (v, k) => (v === undefined || v === null ? null : v === 'F' ? f : typeof v === 'number' || /^\d+$/.test(v) ? v : k === 'left' || k === 'right' ? P[v] : (U[v] ?? P[v]));
      return { from: at(c.from), to: at(c.to), left: at(c.left, 'left'), right: at(c.right, 'right'), num: c.num === undefined ? null : c.num === '{id}' ? id : at(c.num), value: c.value === undefined ? null : c.value.replace('{F}', f).replace('{a}', U.a).replace('{c}', U.c).replace('{id}', id) }; };
    const wrote = []; let t = Date.parse('2026-12-01T10:00:00.123Z');
    for (const [h, [old, said, more]] of Object.entries(SAID)) for (const [was, is$] of [[old, said], ...(more ? [more.also, ...(more.more || [])] : [])]) { const time = new Date(t += 61000).toISOString().replace('Z', '456Z'), id = await add(F(h), slots(was, F(h)), U.me, { app: U.App, time }); wrote.push({ h, id, now: is$ && [is$[0], slots(is$[1], F(h), id)], time }); }
    // several projects chosen for the next intent, a choice of an intent's worker with its words, one entity merged into another, and a link taken back long ago
    await add(F('NewNoteWho'), { from: U.me, to: U.b }, U.me);
    const gives = await add(INTENT, { value: '#gives\nPaint the door\n=@' + U.b + ' today\nnot =@' + U.a }, U.me), giving = await add(F('GivenTo'), { from: U.b, left: gives, num: 1, value: 'today' }, U.me);
    const lost = await entity('Lost'), taken = await add(F('Finished'), { from: U.me, left: P.two, right: P.two }, U.me); await add(F('NamedAfter'), { from: lost, to: U.c }, U.me); await add(VOID, { voids: taken }, U.me);
    const [{ version }] = await q(`SELECT version FROM mench.entities WHERE id = $1`, [lost]), merge = await add(F('MergedInto'), { from: lost, to: U.c, voids: N(version), value: '@Lost' }, U.Shervin);
    const joined = await entity('joined'); await add(FOLLOW, { from: U.me, to: joined, num: 7 }, joined); await add(F('Invited'), { from: U.me, to: joined }, joined);      // whoever joined through an invite link followed its member by a link of its own
    const right = async () => (await q(`SELECT cache FROM mench.compare() WHERE held <> same OR lacks + extra + differ > 0`)).map(r => r.cache); is(await right(), [], 'the ledger this begins with is whole');

    // the first turn: every link is said anew, and the older one stays for the server before this one
    const lines = [], go = last => turn(pool, { domain: 12274, creator: 12274, by: 'Shervin', last, log: x => lines.push(x) });
    const first = await go(false), live = async id => (await q(`SELECT l.type, l.creator, l.entity_in, l.entity_out, l.intent_in, l.intent_out, l.num, l.value, c.app, c.time::text AS time, c.voids FROM mench.chains c JOIN mench.links l ON l.id = c.id WHERE c.voids = $1`, [id]))[0];
    is(first.moved, wrote.length + 4, 'and nothing that was taken back');
    is((await q(`SELECT l.type, l.num, l.value, l.creator FROM mench.links l WHERE l.entity_in = $1 AND l.entity_out = $2 AND l.type = ${FOLLOW}`, [U.me, joined])).map(r => [N(r.num), r.value, N(r.creator)]), [[7, '@' + F('Invited'), joined]], 'one Follow, in the place of the plain one');
    for (const w of wrote) { const r = await live(w.id); if (!w.now) { is(r, undefined, w.h + ' says it by another link already'); continue; }
      const [type, c] = w.now, value = w.h === 'NewNoteWho' ? '@' + U.a + ' @' + U.b : c.value;
      is(r && [N(r.type), r.entity_in, r.entity_out, r.intent_in, r.intent_out, r.num, r.value].map(v => (v === null ? null : String(v))), [type, c.from, c.to, c.left, c.right, c.num, value].map(v => (v === null || v === undefined ? null : String(v))), w.h);
      is([N(r.creator), N(r.app), new Date(r.time).toISOString(), /\.123456/.test(r.time)], [U.me, U.App, new Date(w.time).toISOString(), true], w.h + ': by who wrote it, through what, and when'); }
    is(N((await q(`SELECT count(*) AS n FROM mench.links WHERE id = ANY($1::bigint[])`, [wrote.map(w => w.id)]))[0].n), wrote.length, 'the server before this one still reads what it read');
    const [door] = await q(`SELECT body FROM mench.intents WHERE id = $1`, [gives]); is(door.body, 'Paint the door\n+@' + U.b + ' today\nnot =@' + U.a, 'the mark of whom the work is given to, and no other word'); is(N((await live(giving)).type), GIVEN);
    is(N((await q(`SELECT count(*) AS n FROM mench.links WHERE entity_in = $1 AND entity_out = ANY($2::bigint[])`, [U.PrivateValues, PRIVATE.map(h => U[h.toLowerCase()]).filter(Boolean)]))[0].n), PRIVATE.filter(h => U[h.toLowerCase()]).length, 'a field is private before a link says it');

    // meanwhile the server before this one takes one back, writes one anew and writes a new one
    const by = h => wrote.find(w => w.h === h).id; await add(VOID, { voids: by('ChannelNotApplicable') }, U.me); await add(F('TeamOrder'), { from: U.me, to: U.a, num: 500, voids: by('TeamOrder') }, U.me); await add(F('ConversationRead'), { from: U.me, left: P.last, value: '9' }, U.me);
    const second = await go(false); is([second.moved, second.taken], [2, 2]);
    const says = async (what, whom) => (await q(`SELECT l.num, l.value FROM mench.links l WHERE ${L.saysOf('l', '$1')} AND l.entity_out = $2 ORDER BY l.id`, [what, whom])).map(r => [N(r.num), r.value]);
    is([await says(F('ChannelNotApplicable'), U.a), await says(F('TeamOrder'), U.me)], [[], [[U.a, '500']]], 'taken back, and in its newest place alone');
    is((await q(`SELECT l.value FROM mench.links l WHERE ${L.onList('l', '$1')} AND l.intent_in = $2`, [F('ConversationRead'), P.last])).map(r => r.value), ['9']); is(await go(false).then(r => [r.moved, r.taken]), [0, 0], 'and a turn with nothing to do does nothing');

    // the last turn: the types leave, and what nothing needs with them
    await add(31835, { from: F('ThreadMemory'), left: P.one }, U.me);
    for (const [h, id, kind] of [['Admin', 3459337, 32292], ['IntentAdmin', 3484792, 4486]]) { await entity(h, id); await place(kind, id); } await add(3484792, { left: P.one, right: P.two }, U.me);      // two types from the platform before: one no link is of, and one that holds a link here
    const end = await go(true); is([end.moved, end.taken, end.types], [0, 0, RULE.size + 1]); is(end.gone, GONE.length - 1, 'one an intent names stays');
    is(await right(), [], 'and the caches hold what the ledger alone says'); is((await q(`SELECT * FROM mench.types_carried() WHERE NOT ok`)).length, 0);
    is((await q(`SELECT u.handle FROM mench.entities u WHERE u.id = ANY($1::bigint[])`, [GONE.map(F)])).map(r => r.handle), ['threadmemory']);
    is((await q(`SELECT entity_out, num FROM mench.links WHERE entity_in = $1`, [U.ContextLinks])).map(r => [N(r.entity_out), N(r.num)]), [[GIVEN, 3]]); is(N((await q(`SELECT count(*) AS n FROM mench.links WHERE entity_in = $1`, [U.HiddenTransaction]))[0].n), 0);
    await assert.rejects(add(F('Finished'), { from: U.me, left: P.one, right: P.one }, U.me), e => e.code === 'MT001', 'the database refuses a link of a type that left'); n++;
    is((await q(`SELECT l.creator, u.handle FROM mench.chains l JOIN mench.entities u ON u.id = l.creator WHERE l.voids = (SELECT c.id FROM mench.chains c WHERE c.entity_in = $1 AND c.entity_out = $2 AND c.type = ${IN} ORDER BY c.id LIMIT 1)`, [KIND, F('Finished')])).map(r => r.handle), ['Shervin'], 'what the ledger itself is changed by is written in the name of who asked for it');
    is((await q(`SELECT entity_out FROM mench.links WHERE entity_out = ANY($1::bigint[]) AND type = ${IN}`, [[3459337, 3484792]])).map(r => N(r.entity_out)), [3484792], 'a type that holds a link stays');
    // who was merged stays merged, by a chain of the type Include
    const m = (await q(`SELECT type, entity_out, value, creator FROM mench.chains WHERE entity_in = $1 AND entity_out = $2 AND voids = $3 ORDER BY id`, [lost, U.c, version])).map(r => [N(r.type), r.value, N(r.creator)]); is(m, [[F('MergedInto'), '@Lost', U.Shervin], [IN, '@Lost', U.Shervin]]); is((await q(`SELECT 1 FROM mench.chains WHERE voids = $1`, [merge])).length, 1);
    is(N((await q(`SELECT count(*) AS n FROM mench.links WHERE type = ${FOLLOW} AND entity_in = $1 AND entity_out = $1`, [U.c]))[0].n), 1, 'a link of who was merged is of who took them in');
    await q('SELECT mench.rebuild()'); is(await right(), []); is(await go(false), null, 'a ledger with none of these types is left alone'); is(lines.length, 4);
  } finally { await pool.end(); }
}
(async () => {
  for (const [name, fn] of list) { try { await fn(); n++; } catch (e) { console.error('FAILED: ' + name); throw e; } }
  if (process.env.MENCH_TEST_PG) await whole(process.env.MENCH_TEST_PG);
  console.log('types: ' + n + ' tests passed' + (process.env.MENCH_TEST_PG ? '' : ' (set MENCH_TEST_PG to a scratch database to write on a ledger)'));
})().catch(e => { console.error('FAILED: ' + (e && e.stack || e)); process.exit(1); });
