// @ts-check
// The links of a ledger that gave a type of its own to each thing a link can be about, written again with the few types of today, once.
// What Mench is, in full: https://mench.com/about
//
// listed.js says how it is said now: a type says how two things are connected, and what the link is about is said by an entity it
// names. So each of the types below is an entity like any other, and every link of it that stands is written again as that entity
// says it: by who wrote it, on the site and through the app it was written on, at the time it was written, and voiding the older one.
// Nothing it says is lost, and the older chains stay as they are.
//
// It goes in turns. The first comes at a start, before anything reads what is moved. The server before this one still answers then
// and reads the older links, so they stay in the cache (mench.links) until the last turn, some minutes later, when that server is
// gone: what it wrote meanwhile is moved too, what it took back is taken back here, and the types leave the four kinds, so that the
// database refuses a link of any of them. A ledger that has none of these types is left alone.
'use strict';
const together = require('../together'), born = require('../born');
const { INCLUDE, FOLLOW, LISTED_INTENT: LISTED, SEEN_ENTITY: SEEN, VOID, LIKE, DISLIKE: FEWER, PIN, ENTITY_INCLUDE: GIVEN, MENTION, INTENT, FOLLOWS, VIEWS, MENTIONS, IDEAS, FOLLOWINGS, FOLLOWERS, CHAIN_TYPE } = require('../ids');

const N = Number, KINDS = [FOLLOWS, VIEWS, MENTIONS, IDEAS];
const NOISE = /^\u2063[0-9a-f]{32}$/;                          // the random value a hidden link once carried: it says nothing

/* A link as it was, `f` its type: from (entity_in), to (entity_out), left (intent_in), right (intent_out), num (as text: a fingerprint is longer than a
   number of JavaScript holds) and value, by its writer. A rule gives it as it is said now, `t` its type; or null, where what it said is said by
   another link already */
/** @typedef {{ t: number, from?: number | null, to?: number | null, left?: number | null, right?: number | null, num?: number | string | null, value?: string | null }} Link */
/** @typedef {(l: any) => Link | null} Rule */
/** @type {Rule} an intent on a list: the older type is the list, in the place that was free */
const mark = l => ({ t: LISTED, from: l.from, to: l.f, left: l.left, right: l.right, num: l.num, value: l.value });
/** said of an entity by the older type, a field now: of which end of the link, what its number is, and its value
    @param {'from' | 'to'} whom @param {(l: any) => number | string | null} [num] @param {(l: any) => string | null} [value] @returns {Rule} */
const says = (whom, num = () => null, value = l => l.value) => l => ({ t: INCLUDE, from: l.f, to: l[whom], num: num(l), value: value(l) });
const from = (/** @type {any} */ l) => l.from, to = (/** @type {any} */ l) => l.to, num = (/** @type {any} */ l) => l.num, ref = (/** @type {any} */ l) => '@' + l.f;

/* Each rule, the types it is for by the handles they were born with, and what they are from now on: `private`, a field no list shows
   (@PrivateValues); `two`, one whose number is a second entity, which follows a merge (@SaysOfTwo) */
const RULES = /** @type {[Rule, string, string?][]} */ ([
  // an intent on a list
  [mark, 'Pending Working Finished Cancelled RatingReason RatingTaskDismissed ConversationRead ConversationPriority ConversationStarred ConversationSnoozed ConversationAssigned ConversationAside BestAnswer A2AAsked A2ATask LoopPaused SharedLink SharedCopy BillingPayment'],
  [mark, 'BatchRun DriveShortcut Distilled', 'two'],
  [l => (l.left ? mark(l) : null), 'TimeTracked'],            // (whose a stretch of time is, its writer says; and which project, its task)
  [l => ({ ...mark(l), to: l.to || l.f }), 'LoopRun'],         // (on the list of how it ended, where it says that)
  // how a run of a workflow or an AI job stands, on the list of that state, a run by the number its steps go by; a step that is done on @WorkflowRun, and the entity it changed as its value
  [l => (l.right ? { ...mark(l), to: l.to || l.f, num: l.num ?? (l.left && l.to ? l.id : null) } : { ...mark(l), value: l.to ? '@' + l.to : l.value }), 'WorkflowRun'],
  [l => ({ ...mark(l), from: l.to || l.from, left: N(l.num) || null, num: null }), 'AITold'],
  [l => ({ ...mark(l), from: l.to }), 'SentToMember'],
  [l => { const [way = '', state = '', first = '', ...more] = String(l.value || '').split('\n'); return { ...mark(l), from: l.to, value: [way, state, first || l.id, ...more].join('\n') }; }, 'SentToList'],      // (its first link is what those of the people name)
  // of one entity, some at an intent too
  [l => (l.left ? mark(l) : says('to')(l)), 'ArchivedTasks'],
  [l => (l.right ? mark(l) : says('from', num)(l)), 'AgentNotebooks', 'private'],
  [l => (l.right ? mark(l) : says('from', num)(l)), 'FailedAnswer', 'private two'],
  [l => (l.left ? { ...mark(l), from: l.to } : says('to', from)(l)), 'EmailStopped', 'private two'],
  [says('to', num), 'Draft EmailBounced EmailReported TextStopped SignInText', 'private'],
  [says('to'), 'AIAgentBudget GenieAutoReply TestCasesTold', 'private'],
  [l => ({ t: INCLUDE, from: l.f, to: l.to, num: l.from === l.to ? null : l.from, value: l.value }), 'VaultEntry', 'private two'],      // (one a space shares names the space)
  [says('from'), 'PayrollPayDays PayrollStartsOn PayrollNotes', 'private'],
  // of one entity, with a second one as its number
  [says('from', to), 'ChannelDeactivated ChannelNotApplicable ChannelApplicable ChannelAccepts ChannelPage ChannelPageGone ProjectCurrency ProjectLanguage StripeCustomer BillingCards DefaultAI GenieGuestReplies PostReferenceSuggestion PostHashtagSuggestion AIAppBudget AIModelBudget AgentModel AgentConnections LicenseHolder LicenseLocalNumber LicenseLocalExpires LicenseFederalNumber LicenseFederalExpires LicenseEmail LicensePhone', 'private two'],
  [says('from', to, l => l.value + ' ' + (l.num || 0)), 'ChannelLiveRating', 'private two'],
  [says('from', to, l => (l.num || 0) + ' ' + l.value), 'LicenseSeen', 'private two'],
  [says('from', to, num), 'ContextServed TeamOrder', 'private two'],
  [says('to', from), 'MessageAccepted GenieTells ProjectTeamUser PayrollHourlyRate PayrollRent', 'private two'],
  // what is chosen from a list stands under what was chosen
  [l => ({ t: INCLUDE, from: l.to, to: l.from }), 'PayrollFrequency'],
  // two entities, joined by a type that was there, whose value says what for
  [l => ({ t: INCLUDE, from: l.from, to: l.to, num: l.num, value: ref(l) }), 'SubTeam'],
  [l => ({ t: FOLLOW, from: l.from, to: l.to, num: l.num, value: ref(l) }), 'NamedAfter Invited'],
  [l => ({ t: FOLLOW, from: l.to, to: l.from, num: l.num, value: ref(l) }), 'AppReads'],
  // a turn of a work of the server's is a run of the loop that says of it how often (apps/6172865.kept.js; `loop`, `runs`, `home`: below)
  [l => (l.loop ? { t: LISTED, from: l.home, to: l.runs, right: l.loop, num: l.num, value: l.value } : null), 'JobRun'],
  // something looked at
  [l => ({ t: SEEN, from: l.to, to: l.from, value: ref(l) + ' ' + l.value }), 'LoginAsTakeover'],
  // what a member presses
  [l => ({ t: PIN, from: l.from, right: l.right }), 'Reposted'],
  [l => ({ t: FEWER, from: l.from, right: l.right }), 'ShowFewer'],
  [l => ({ t: LIKE, from: l.from, right: l.right, value: String(l.value || '').split('\u2063')[0] || null }), 'MessageReaction'],
  [l => ({ t: GIVEN, from: l.from, left: l.left, num: l.num, value: l.value }), 'GivenTo'],      // (and the words of the intent say so: given, below)
  // whom a member's next intent starts with is one value: the first of their links says what all of them did (chosen, below)
  [l => l.chosen || null, 'NewNoteWho NewNoteForTeam'],
  // what no code reads or writes any more
  [() => null, 'JobPaused MenuPin ContextUntold ThreadMemory ThreadMemoryOf ThreadPin AIContextOff AIContextUntil AIContextLeftOut WorkspaceNow MergedInto']]);
const RULE = new Map(RULES.flatMap(([rule, handles]) => handles.split(' ').map(h => /** @type {[string, Rule]} */ ([h.toLowerCase(), rule]))));
const those = (/** @type {string} */ what) => RULES.flatMap(([, handles, is = '']) => (is.split(' ').includes(what) ? handles.split(' ') : []));
const PRIVATE = [...those('private'), 'PayrollWeekly', 'PayrollBiweekly', 'PayrollSemimonthly', 'PayrollMonthly', 'NextIntentReaders'], TWO = those('two');
// The lists the ledger sorts the types of link into beside the four kinds (Followings, Followers, Legend and Type by their numbers), the
// entities nothing needs once no link is of their type, and the groups the kinds were cut into (@LinkTypeGroups and those under it)
const LISTS = ['HiddenTransaction', 'ContextLinks', 'WhatMakesAnIntentTrend'], LIST_IDS = [FOLLOWINGS, FOLLOWERS, 11035, CHAIN_TYPE];
const GONE = ['JobRun', 'JobPaused', 'MenuPin', 'ContextUntold', 'ThreadMemory', 'ThreadMemoryOf', 'ThreadPin', 'AIContextOff', 'AIContextUntil', 'AIContextLeftOut', 'WorkspaceNow', 'MergedInto', 'GivenTo'];
// and the types that came from the platform before this one, that no link of this ledger is of and no code asks for: they leave their kind too
const UNUSED = [3459337, 1645146, 1645176, 1645161, 3479601, 3484792];
const GROUPS = [3470452, 3471251, 3470475, 3470803, 3471239, 3470490, 40946, 3471153, 1645191, 3470531, 3471323, 3470629];

/** @typedef {{ domain: number, creator: number, by?: string, last?: boolean, log?: (line: string) => void }} Turn */
/**
 * @param {any} pool
 * @param {Turn} o domain: the site the ledger's own changes are written on; creator: in whose name, where nobody was born as `by`; last: the types leave too
 * @returns {Promise<{ moved: number, taken: number, types: number, gone: number } | null>} what was moved, or null where there is nothing to move
 */
async function turn(pool, { domain, creator, by = '', last = false, log = () => {} }) {
  const q = async (/** @type {string} */ sql, /** @type {any[]} */ args) => (await pool.query(sql, args)).rows;
  // (asked by itself, and not through born.idsOf, which would take each of them for an entity this server misses once they are gone)
  const at = new Map((await q(born.BIRTH, [[...RULE.keys(), ...PRIVATE, ...LISTS, ...GONE, 'PrivateValues', 'SaysOfTwo', 'Loops', by || '-'].map(h => '@' + h.toLowerCase())])).filter(r => r.live).map(r => [r.born, N(r.id)])), idOf = (/** @type {string} */ h) => at.get(h.toLowerCase()) || 0;
  const all = [...RULE.keys()].map(idOf).filter(Boolean), rule = new Map([...RULE].map(([h, r]) => [idOf(h), r])), who = (by && idOf(by)) || creator;
  if (!all.length || !(await q(`SELECT 1 FROM mench.links WHERE entity_in = ANY($1::bigint[]) AND entity_out = ANY($2::bigint[]) AND type = ${INCLUDE} AND intent_in IS NULL AND intent_out IS NULL LIMIT 1`, [KINDS, all])).length) return null;      // the usual start
  const done = await together(pool, async run => {
    await run(`SET LOCAL statement_timeout = 120000`);                // (two minutes for one question: each takes a second or two)
    const out = { moved: 0, taken: 0, types: 0, gone: 0 };
    /** writes these chains, in order @param {any[]} rows */
    const write = async rows => { for (let i = 0; i < rows.length; i += 1000) await run(`SELECT count(mench.append_via(x.app, x.site, x.by, x.t, p_entity_in => x.a, p_entity_out => x.b, p_intent_in => x.c, p_intent_out => x.d, p_num => x.num, p_value => x.value, p_voids => x.voids, p_time => x.at))
      FROM (SELECT * FROM jsonb_to_recordset($1::jsonb) AS r(i int, app bigint, site bigint, by bigint, t bigint, a bigint, b bigint, c bigint, d bigint, num bigint, value text, voids bigint, at timestamptz) ORDER BY i) x`,
      [JSON.stringify(rows.slice(i, i + 1000).map((r, k) => ({ i: k, app: r.app || 0, site: r.site || domain, by: r.by || who, t: r.t, a: r.from ?? null, b: r.to ?? null, c: r.left ?? null, d: r.right ?? null, num: r.num ?? null, value: r.value ?? null, voids: r.voids ?? null, at: r.at ?? null })))]); };
    const take = (/** @type {any[]} */ ids) => write(ids.map(id => ({ t: VOID, voids: N(id) })));
    const place = async (/** @type {number} */ list, /** @type {number[]} */ ids, /** @type {number | null} */ n = null, /** @type {string | null} */ value = null) => { if (!list) return;
      const had = new Set((await run(`SELECT entity_out FROM mench.links WHERE entity_in = $1 AND entity_out = ANY($2::bigint[]) AND type = ${INCLUDE} AND intent_in IS NULL AND intent_out IS NULL`, [list, ids])).map(r => N(r.entity_out)));
      await write([...new Set(ids)].filter(id => id && !had.has(id)).map(id => ({ t: INCLUDE, from: list, to: id, num: n, value }))); };

    // 1. what is private is so before a link says it, and what names a second entity is known to
    await place(idOf('PrivateValues'), PRIVATE.map(idOf)); await place(idOf('SaysOfTwo'), TWO.map(idOf));

    // 2. what the server before this one took back, or wrote anew, after it was moved: the link that stands for it here goes
    const back = await run(`SELECT n.id, v.creator, v.domain, v.app, v.time::text AS time FROM mench.chains x JOIN mench.chains n ON n.voids = x.id AND n.type = ANY($2::bigint[]) JOIN mench.chains v ON v.voids = x.id AND v.id > n.id
      WHERE x.type = ANY($1::bigint[]) AND NOT EXISTS (SELECT 1 FROM mench.chains w WHERE w.voids = n.id) ORDER BY v.id`, [all, [LISTED, INCLUDE, FOLLOW, SEEN, PIN, FEWER, LIKE, GIVEN]]);
    await write([...new Map(back.map(r => [N(r.id), { t: VOID, voids: N(r.id), by: N(r.creator), site: N(r.domain), app: N(r.app), at: r.time }])).values()]); out.taken = back.length;

    // 3. every link of these types that stands, as the caches have it (who was merged into another is that other one), said as it is said now
    const rows = (await run(`SELECT c.id, c.type, c.domain, c.app, c.time::text AS time, l.id AS link, coalesce(l.creator, c.creator) AS creator, l.entity_in, l.entity_out, l.intent_in, l.intent_out, l.num, l.value FROM mench.chains c LEFT JOIN mench.links l ON l.id = c.id
      WHERE c.type = ANY($1::bigint[]) AND c.type <> $2 AND NOT EXISTS (SELECT 1 FROM mench.chains v WHERE v.voids = c.id) ORDER BY c.id`, [all, idOf('MergedInto')])).map(r => { const n = (/** @type {any} */ v) => (v === null ? null : N(v));
      return { id: N(r.id), f: N(r.type), site: N(r.domain), app: N(r.app), at: r.time, there: r.link !== null, chosen: /** @type {any} */ (null), by: N(r.creator), from: n(r.entity_in), to: n(r.entity_out), left: n(r.intent_in), right: n(r.intent_out), num: r.num, value: NOISE.test(r.value || '') ? null : r.value }; });
    const next = idOf('NextIntentReaders'), chosen = new Map(); for (const l of rows) if (next && l.there && [idOf('NewNoteWho'), idOf('NewNoteForTeam')].includes(l.f)) { const had = chosen.get(l.from), says = (l.f === idOf('NewNoteForTeam') ? '+@' : '@') + l.to;
      if (had) had.value += ' ' + says; else chosen.set(l.from, l.chosen = { t: INCLUDE, from: next, to: l.from, value: says }); }
    const works = rows.filter(l => l.f === idOf('JobRun')), loop = new Map((works.length ? await run(`SELECT w.entity_in AS work, min(w.intent_in) AS intent FROM mench.links w JOIN mench.links o ON o.intent_in = w.intent_in AND o.entity_in = $1 AND o.type = ${MENTION} AND o.entity_out IS NULL AND o.intent_out IS NULL
      JOIN mench.intents p ON p.id = w.intent_in AND p.creator = $3 WHERE w.entity_in = ANY($2::bigint[]) AND w.type = ${MENTION} AND w.entity_out IS NULL AND w.intent_out IS NULL GROUP BY 1`, [idOf('Loops'), [...new Set(works.map(l => l.from))], domain]) : []).map(r => [N(r.work), N(r.intent)]));
    for (const l of works) Object.assign(l, { loop: loop.get(/** @type {number} */ (l.from)) || 0, runs: idOf('LoopRun'), home: domain });
    const now = rows.map(l => ({ l, x: l.there ? (/** @type {Rule} */ (rule.get(l.f)))(l) : null }));
    // whom it names has to be there: a link to what has left the ledger since is only taken back
    const some = async (/** @type {string} */ table, /** @type {any[]} */ ids) => new Set((await run(`SELECT id FROM mench.${table} WHERE id = ANY($1::bigint[])`, [[...new Set(ids.filter(Boolean))]])).map(r => N(r.id)));
    const entities = await some('entities', now.flatMap(({ l, x }) => [l.by, ...(x ? [x.from, x.to] : [])])), intents = await some('intents', now.flatMap(({ x }) => (x ? [x.left, x.right] : [])));
    const whole = (/** @type {any} */ x) => !!x && [x.from, x.to].every(id => !id || entities.has(id)) && [x.left, x.right].every(id => !id || intents.has(id)) && [x.from, x.to, x.left, x.right].filter(Boolean).length > 1;
    await run(`CREATE TEMP TABLE IF NOT EXISTS older_links ON COMMIT DROP AS SELECT * FROM mench.links WHERE false`); if (!last && rows.length) await run(`INSERT INTO older_links SELECT * FROM mench.links WHERE id = ANY($1::bigint[])`, [rows.map(l => l.id)]);
    await given(run, write, rows.filter(l => l.f === idOf('GivenTo') && l.left && l.from));
    // one Follow between two is enough: a plain one gives its place to the one that says what it is for
    const follows = now.flatMap(({ x }) => (x && x.t === FOLLOW && whole(x) ? [x] : [])), plain = follows.length ? await run(`SELECT l.id, l.creator, l.num, l.entity_in, l.entity_out FROM mench.links l JOIN jsonb_to_recordset($1::jsonb) AS x(a bigint, b bigint) ON l.entity_in = x.a AND l.entity_out = x.b
      WHERE l.type = ${FOLLOW} AND l.value IS NULL AND l.intent_in IS NULL AND l.intent_out IS NULL ORDER BY l.id`, [JSON.stringify(follows.map(x => ({ a: x.from, b: x.to })))]) : [];
    for (const l of plain) { const x = follows.find(y => y.from === N(l.entity_in) && y.to === N(l.entity_out)); if (x && l.num !== null) x.num = l.num; } await write(plain.map(l => ({ t: VOID, voids: N(l.id), by: N(l.creator) })));
    // (written without counting at each: what stands at an entity and at an intent is counted once, when all of them are written)
    await run(`SET LOCAL mench.bulk = 'on'`); await write(now.map(({ l, x }) => (whole(x) ? { ...x, app: l.app, site: l.site, by: entities.has(l.by) ? l.by : creator, at: l.at, voids: l.id } : { t: VOID, voids: l.id }))); await run(`SET LOCAL mench.bulk = 'off'`);
    await count(run, now.flatMap(({ l, x }) => [l, ...(whole(x) ? [x] : [])]), all); out.moved = rows.length;

    if (!last) { if (rows.length) await run(`INSERT INTO mench.links SELECT * FROM older_links`); return out; }      // (read by the server before this one alone: no list here is made of them)
    await run(`DELETE FROM mench.links l WHERE l.type = ANY($1::bigint[]) AND EXISTS (SELECT 1 FROM mench.chains v WHERE v.voids = l.id)`, [all]);

    // 4. a merge is a chain of the type Include, as its shape says (born.js). One written under a type of its own is written again and taken back; who was merged stays merged
    const merges = idOf('MergedInto') ? await run(`SELECT c.*, c.time::text AS at FROM mench.chains c WHERE c.type = $1 AND NOT EXISTS (SELECT 1 FROM mench.chains v WHERE v.voids = c.id) ORDER BY c.id`, [idOf('MergedInto')]) : [];
    if (merges.length) { await run(`SET LOCAL mench.bulk = 'on'`); await write(merges.map(m => ({ t: INCLUDE, from: N(m.entity_in), to: N(m.entity_out), value: m.value, voids: N(m.voids), by: N(m.creator), site: N(m.domain), app: N(m.app), at: m.at }))); await run(`SET LOCAL mench.bulk = 'off'`); await take(merges.map(m => m.id)); }

    // 5. the types leave the four kinds, and every list the ledger sorts types into. What stood for the work of an intent in one is Entity Include now
    const unused = (await run(`SELECT u.id FROM unnest($1::bigint[]) AS u(id) WHERE NOT EXISTS (SELECT 1 FROM mench.links l WHERE l.type = u.id)`, [UNUSED])).map(r => N(r.id));
    const stood = await run(`SELECT l.id, l.entity_in, l.entity_out, l.num, l.value FROM mench.links l WHERE l.entity_in = ANY($1::bigint[]) AND l.entity_out = ANY($2::bigint[]) AND l.type = ${INCLUDE} AND l.intent_in IS NULL AND l.intent_out IS NULL ORDER BY l.id`, [[...KINDS, ...LIST_IDS, ...LISTS.map(idOf)].filter(Boolean), [...all, ...unused]]);
    // (and a repost, in the list of what makes an intent trend, is a Pin)
    for (const [list, was, is] of /** @type {[string, string, number][]} */ ([['ContextLinks', 'GivenTo', GIVEN], ['WhatMakesAnIntentTrend', 'Reposted', PIN]])) for (const l of stood) if (N(l.entity_out) === idOf(was) && N(l.entity_in) === idOf(list)) await place(N(l.entity_in), [is], l.num === null ? null : N(l.num), l.value);
    await take(stood.map(l => l.id)); out.types = new Set(stood.filter(l => KINDS.includes(N(l.entity_in))).map(l => N(l.entity_out))).size;

    // 6. and the entities nothing needs any more, unless an intent names one
    const spent = await run(`SELECT u.id, u.version FROM mench.entities u WHERE u.id = ANY($1::bigint[]) AND NOT EXISTS (SELECT 1 FROM mench.links l WHERE l.entity_in = u.id AND l.intent_in IS NOT NULL AND l.entity_out IS NULL) AND NOT EXISTS (SELECT 1 FROM mench.entities x WHERE x.creator = u.id) AND NOT EXISTS (SELECT 1 FROM mench.intents p WHERE p.creator = u.id) ORDER BY u.id`, [[...GONE.map(idOf), ...GROUPS].filter(Boolean)]);
    for (const u of spent) { await take((await run(`SELECT id FROM mench.links WHERE entity_in = $1 OR entity_out = $1 ORDER BY id`, [u.id])).map(l => l.id)); await take([u.version]); } out.gone = spent.length;
    return out;
  });
  log((last ? 'the types of link are the few of today: ' : '') + done.moved + ' links are said by the entities they name and by no type of their own' + (done.taken ? ', ' + done.taken + ' taken back meanwhile' : '') + (last ? ', ' + done.types + ' types left the four kinds and ' + done.gone + ' entities the ledger' : ''));
  return done;
}
/* How many links of each type stand at whatever these links, older and new, are counted at (mench.count_link, db/schema.sql), counted afresh. A link of
   an older type is counted nowhere any more: one that is still in the cache is there for the server before this one */
async function count(/** @type {Mench.Query} */ run, /** @type {any[]} */ links, /** @type {number[]} */ older) {
  const only = (/** @type {any[]} */ ids) => [...new Set(ids.filter(Boolean))];
  const again = (/** @type {string} */ table, /** @type {any[]} */ ids, /** @type {string[]} */ its) => run(`UPDATE mench.${table} o SET stats = coalesce((SELECT jsonb_object_agg(x.type::text, x.n) FROM (SELECT l.type, count(*) AS n
    FROM (${its.map(where => `SELECT type FROM mench.links WHERE ${where} AND type <> ALL($2::bigint[])`).join(' UNION ALL ')}) l GROUP BY 1) x), '{}') WHERE o.id = ANY($1::bigint[])`, [only(ids), older]);
  await again('entities', links.map(l => (l.left || l.right ? 0 : l.from)), ['entity_in = o.id AND intent_in IS NULL AND intent_out IS NULL']);
  await again('intents', links.map(l => (l.from || l.to ? l.left || l.right : l.right)), ['intent_in = o.id AND num_nonnulls(entity_in, entity_out) > 0', 'intent_out = o.id AND (intent_in IS NULL OR num_nonnulls(entity_in, entity_out) = 0)']);
}
/* An intent that gave its work with =@ (Given To) gives it with +@ (Entity Include): its words say so, in a new version, as its link does */
async function given(/** @type {Mench.Query} */ run, /** @type {(rows: any[]) => Promise<void>} */ write, /** @type {any[]} */ links) {
  const of = new Map(); for (const l of links) of.set(l.left, [...(of.get(l.left) || []), l.from]);
  for (const p of of.size ? await run(`SELECT p.id, p.version, c.value, c.domain FROM mench.intents p JOIN mench.chains c ON c.id = p.version WHERE p.id = ANY($1::bigint[]) ORDER BY p.id`, [[...of.keys()]]) : []) {
    const value = String(p.value).replace(/(^|[^A-Za-z0-9_.])=@(\d+)(?!\d)/g, (all, before, id) => (of.get(N(p.id)).includes(N(id)) ? before + '+@' + id : all));
    if (value !== p.value) await write([{ t: INTENT, left: N(p.id), voids: N(p.version), value, site: N(p.domain) }]); }
}
module.exports = { turn, RULE, PRIVATE, TWO, GONE };
