// @ts-check
// App 3898351 on mench.com: Notifications (@Notifications). Notifications: what others did that concerns a member, read from the
// ledger as it stands. Nothing is written to make a notification. The ledger already holds each of them as a link:
//   a task given to the member           an intent that references @todo and gives them its work (_@ or =@, given.js), by someone else: whoever
//                                        wrote that line gave it to them (a task written before _@ was how a task
//                                        is given names them in any way)
//   a task nobody has taken              an intent that references @todo, names no member with _@, is in a space the member is
//                                        placed in (spaces.js) or follows, was written by someone else, and is neither done
//                                        nor put away: one line a space, with how many wait there.
//                                        Taken, it is gone. Whoever is in a space above opens those tasks, and is not told
//                                        of each: a company's owner would hear of every one of them
//   a message                            an intent limited with ;@ to a chat they are in, by someone else (the newest per chat)
//   a task of theirs closed              Finished or Cancelled (or whatever @CompletedTasks lists) set by someone else on a task they wrote
//   a task of theirs handed on           somebody else gave the work of a task they wrote to another, or took it themselves
//   a date moved                         somebody else put another due date on a task they wrote, or whose work is given to them
//   a space                               whoever runs a space placed them in it, or made them its administrator
//   a mention                            any other intent that references them, by someone else (not a message of a
//                                        conversation a connection carries: that is read in Messages, and an AI assistant's
//                                        answer there names the member whose key it was asked with, every time; and not
//                                        the intent their own AI kept of an AI feature it did for them: aiIntents)
//   a reply                              a reply or a community note to one of their intents, or a comment on
//                                        a task whose work is given to them. One that also names them is told once, as a reply
//   a payment                            a Pay link from somebody else at an intent they wrote: an invoice it made is paid (apps/43758.js). The earlier
//                                        platform's payments name no invoice of PayPal's, and are not told
//   a follow                             a Follow link to them
//   a model offered no more              an AI they connected could not answer because its maker withdrew the model it answers with (@FailedAnswer)
//   a model that has stopped answering   the last two answers they asked of it did not come (misses.js): told by the one that made it two, for as long as it lasts
// Each is told by the first chain that made it (`firsts`): a name that only moved in its intent, and one a merge carried over, are
// written again under a new number, and nobody is told of them twice.
// When the member opens @Notifications, a View Entity link to it is written (hidden, from them): what came after the newest
// of those is new. Only intents the member may open are listed, and nobody they muted or blocked, or who blocked them.
const together = require('../together');
const { INCLUDE, FOLLOW, PAID, NEXT, MENTION, INCLUDES_ANY, INCLUDES_ALL, ENTITY_INCLUDE, ENTITY_NOTIFY, REPLY } = require('../ids');
const given = require('../given'), { made } = require('../memory');
const spaces = require('../spaces');      // which spaces a member is placed in
const ledgerOrder = require('../ledgerorder');
const { CHOICE, ANSWERS } = /** @type {any} */ (require('../readers'));      // a choice of a question is a part of it, and nobody is told of it
const SHOWS = require('../numbers')({ most: 'NotificationsAtOnce' });
module.exports = ({ q, pool, LIMITS, OPEN, GRANTED, CARD, present, social, born, messageSql, messageEntities, noise, members = async () => [], stops = async (/** @type {any} */ _me) => /** @type {any[]} */ ([]), ruleFrom = 0 }) => {
  const MARKS = () => [MENTION, INCLUDES_ANY, INCLUDES_ALL, ...given.TYPES()];          // Mention, ;@ Includes Any, :@ Includes All, and the two that give a task: _@ Admin Entity and =@ Given To (given.js)
  const ASSIGN = () => [...MARKS(), ENTITY_INCLUDE, ENTITY_NOTIFY], GIVES = at => `${at}.type IN (${given.TYPES().join(', ')})`;      // the references that put an entity on an intent, and the ones among them that give a task
  const EVER = '9223372036854775807';                    // until @UnassignedTasks is on the ledger, every task is one written before it
  const NEAR = [30000, 300000];
  const isOpen = at => OPEN.replace('$L', at);
  const N = Number;

  async function app() { return born.idOf(q, 'Notifications'); }
  async function lastOpen(me, id) {                      // the chain of the member's newest visit to @Notifications
    if (!id) return 0;
    const [r] = await q(`SELECT max(id) AS id FROM mench.links WHERE type = $1 AND entity_in = $2 AND entity_out = $3 AND intent_in IS NULL AND intent_out IS NULL`, [social.TYPE.seenEntity, id, me.id]);
    return r && r.id ? N(r.id) : 0;
  }

  // The entities under @AIFeatures (apps/3895805.js). An intent that references one is the intent a member's own AI kept of
  // something it did for them by itself (a hashtag it suggested, a draft it read): it names them as who asked, as every
  // answer does, and is no mention to be told of.
  const aiIntents = () => made('the intents of the AI features', async () => {
    const list = await born.idOf(q, 'AIFeatures').catch(() => 0);
    return list ? (await q(`SELECT entity_out FROM mench.links WHERE entity_in = $1 AND type = $2 AND entity_out IS NOT NULL AND intent_in IS NULL AND intent_out IS NULL`, [list, INCLUDE])).map(r => N(r.entity_out)) : [];
  });
  // @PMSRecordPrint: an intent that references it was brought in by a connection (an import keeps its print on it)
  const printId = async () => await born.idOf(q, 'PMSRecordPrint').catch(() => 0) || 0;
  // every notification as a row: the chain that made it, its kind, who, and the intent it is about
  async function rows(me, since = 0, most = SHOWS.most, untaken = since) {      // untaken: from which chain the tasks nobody has taken are counted
    const todo = await born.idOf(q, 'todo'), said = await born.idOf(q, 'PMSMessageAt'), m = await messageSql(me, 'SELECT intent FROM named UNION ALL SELECT intent FROM answered');
    const fresh = Number(ruleFrom) || await born.idOf(q, 'UnassignedTasks'), shelf = await born.idOf(q, 'ArchivedTasks'), fin = await born.idOf(q, 'Finished'), can = await born.idOf(q, 'Cancelled'), states = [await born.idOf(q, 'Pending'), await born.idOf(q, 'Working'), fin, can].filter(Boolean);
    // done: the statuses @CompletedTasks (DONE) lists on the ledger; until it lists any, Finished and Cancelled
    const doneList = await born.idOf(q, 'CompletedTasks'), listed = doneList && states.length ? (await q(`SELECT entity_out FROM mench.links WHERE entity_in = $1 AND type = ${INCLUDE} AND entity_out = ANY($2::bigint[]) AND intent_in IS NULL AND intent_out IS NULL`, [doneList, states])).map(r => Number(r.entity_out)) : [];
    const done = listed.length ? listed : [fin, can].filter(Boolean);
    // the spaces whose untaken tasks they are told of: the ones they are in, and the ones under those they run
    const shape = await spaces.now(), every = shape.byId, placed = [...new Set([...spaces.stand(shape, me.id).in].flatMap(([id, role]) => [id, ...(role === 'admin' ? spaces.under(shape, id) : [])]))];
    const due = await born.idOf(q, 'DueDate');
    const base = m.args.length;                            // messageSql takes $1..$3; what follows here is numbered after them
    const P = i => '$' + (base + i);
    const isTask = at => `(${P(6)}::bigint IS NOT NULL AND EXISTS (SELECT 1 FROM mench.links t WHERE t.intent_in = ${at} AND t.entity_in = ${P(6)} AND t.entity_out IS NULL AND t.intent_out IS NULL))`;
    const sql = `WITH named AS (SELECT l.id, l.intent_in AS intent, CASE WHEN ${isTask('l.intent_in')} THEN l.creator ELSE p.creator END AS by, (${GIVES('l')} OR l.intent_in < ${P(11)}::bigint) AS given
        FROM mench.links l JOIN mench.intents p ON p.id = l.intent_in
        WHERE l.entity_in = $1 AND l.type = ANY(${P(1)}::bigint[]) AND l.entity_out IS NULL AND l.intent_out IS NULL AND l.creator <> $1 AND (p.creator <> $1 OR ${isTask('l.intent_in')}) AND l.id > ${P(5)}
          AND ((${isOpen(P(2))}) OR ${GRANTED('p', '$1')}) AND NOT ${CHOICE('p')}      -- (a choice names who reads the question it is of: they are told of the question)
          AND (${P(8)}::bigint IS NULL OR NOT EXISTS (SELECT 1 FROM mench.links cm WHERE cm.intent_in = l.intent_in AND cm.entity_out IS NULL AND ((cm.entity_in = ${P(8)} AND cm.intent_out IS NULL) OR (cm.type = ${REPLY} AND ${ledgerOrder.WHEN('cm')}))))      -- (a message a connection brought in: the first of its thread, or one that answers it)
          AND NOT EXISTS (SELECT 1 FROM mench.links af WHERE af.intent_in = l.intent_in AND af.entity_in = ANY(${P(17)}::bigint[]) AND af.entity_out IS NULL AND af.intent_out IS NULL)
          -- an intent names them once: by the first of its references, so one written since is not told again for a second one
          AND NOT EXISTS (SELECT 1 FROM mench.links o WHERE o.intent_in = l.intent_in AND o.entity_in = $1 AND o.type = ANY(${P(1)}::bigint[]) AND o.entity_out IS NULL AND o.intent_out IS NULL AND o.creator <> $1 AND o.id < l.id)),
      answered AS (SELECT l.id, l.intent_in AS intent, r.creator AS by, l.intent_out AS mine FROM mench.links l JOIN mench.intents o ON o.id = l.intent_out AND o.creator = $1 JOIN mench.intents r ON r.id = l.intent_in
        WHERE l.type = ANY(${P(3)}::bigint[]) AND l.entity_in IS NULL AND l.entity_out IS NULL AND r.creator <> $1 AND l.id > ${P(5)}
          AND ((${isOpen(P(2)).replace(/\bp\./g, 'r.')}) OR ${GRANTED('r', '$1')})
          -- an intent a connection brought in during a loop's run answers that loop (16 December 2026), so it is traced to it; the
          -- loop's own view says what came in, so it is not told one by one as a reply
          AND NOT (${P(18)}::bigint > 0 AND EXISTS (SELECT 1 FROM mench.links pf WHERE pf.intent_in = r.id AND pf.entity_in = ${P(18)}::bigint AND pf.entity_out IS NULL AND pf.intent_out IS NULL))
          -- one idea of an answer that also answers the intent (a loop's, 14 December 2026) is told once, as that answer
          AND NOT EXISTS (SELECT 1 FROM mench.links nx JOIN mench.intents lp ON lp.id = nx.intent_in WHERE nx.intent_out = l.intent_in AND nx.type = ${P(16)} AND nx.entity_in IS NULL AND nx.entity_out IS NULL AND lp.creator = r.creator
            AND EXISTS (SELECT 1 FROM mench.links lr WHERE lr.intent_in = nx.intent_in AND lr.intent_out = l.intent_out AND lr.type = ANY(${P(3)}::bigint[]) AND lr.entity_in IS NULL AND lr.entity_out IS NULL))
        -- and a comment on a task whose work is given to them: its writer was told of theirs, and they were not told of its writer's (22 December 2026)
        UNION SELECT l.id, l.intent_in, r.creator, l.intent_out FROM mench.links g JOIN mench.links l ON l.intent_out = g.intent_in JOIN mench.intents o ON o.id = g.intent_in AND o.creator <> $1 JOIN mench.intents r ON r.id = l.intent_in
        WHERE g.entity_in = $1 AND ${GIVES('g')} AND g.entity_out IS NULL AND g.intent_out IS NULL AND ${isTask('g.intent_in')} AND l.type = ANY(${P(3)}::bigint[]) AND l.entity_in IS NULL AND l.entity_out IS NULL AND r.creator <> $1 AND l.id > ${P(5)}
          AND ((${isOpen(P(2)).replace(/\bp\./g, 'r.')}) OR ${GRANTED('r', '$1')})
          AND NOT (${P(18)}::bigint > 0 AND EXISTS (SELECT 1 FROM mench.links pf WHERE pf.intent_in = r.id AND pf.entity_in = ${P(18)}::bigint AND pf.entity_out IS NULL AND pf.intent_out IS NULL))),
      -- a task of theirs that somebody else finished or called off
      closed AS (SELECT st.id, st.intent_in AS intent, st.creator AS by, st.type AS state FROM mench.links st JOIN mench.intents p ON p.id = st.intent_in AND p.creator = $1
        WHERE st.type = ANY(${P(14)}::bigint[]) AND st.intent_out = st.intent_in AND st.entity_out IS NULL AND st.creator <> $1 AND st.id > ${P(5)}),
      -- the tasks they wrote or do, for what others change of one: who has it (a name that only moved in its intent is not a change), and when it is due
      tasks AS (SELECT t.intent_in AS id, p.creator = $1 AS mine FROM mench.links t JOIN mench.intents p ON p.id = t.intent_in WHERE t.entity_in = ${P(6)}::bigint AND t.intent_in IS NOT NULL AND t.entity_out IS NULL AND t.intent_out IS NULL
        AND (p.creator = $1 OR (EXISTS (SELECT 1 FROM mench.links w WHERE w.intent_in = t.intent_in AND w.entity_in = $1 AND ${GIVES('w')} AND w.entity_out IS NULL AND w.intent_out IS NULL) AND ((${isOpen(P(2))}) OR ${GRANTED('p', '$1')})))),
      handed AS (SELECT g.id, g.intent_in AS intent, g.creator AS by, g.entity_in AS whom FROM tasks k JOIN mench.links g ON g.intent_in = k.id
        WHERE k.mine AND ${GIVES('g')} AND g.entity_in IS NOT NULL AND g.entity_in <> $1 AND g.creator <> $1 AND g.entity_out IS NULL AND g.intent_out IS NULL AND g.id > ${P(5)}
          AND NOT EXISTS (SELECT 1 FROM mench.chains c JOIN mench.chains o ON o.id = c.voids WHERE c.id = g.id AND o.entity_in = g.entity_in)),
      moved AS (SELECT d.id, d.intent_in AS intent, d.creator AS by, d.value AS day FROM tasks k JOIN mench.links d ON d.intent_in = k.id
        JOIN LATERAL (SELECT o.value FROM mench.chains o WHERE o.intent_in = d.intent_in AND o.entity_in = d.entity_in AND o.entity_out IS NULL AND o.intent_out IS NULL AND o.id < d.id ORDER BY o.id DESC LIMIT 1) was ON was.value IS DISTINCT FROM d.value
        WHERE d.entity_in = ${P(21)}::bigint AND d.creator <> $1 AND d.entity_out IS NULL AND d.intent_out IS NULL AND d.value ~ '^\\d{4}-\\d\\d-\\d\\d' AND d.id > ${P(5)}),
      -- a model of theirs that its maker offers no more: told once, by the first intent it could not answer for that reason (ai.js, failedAt)
      gone AS (SELECT min(l.id) AS id, l.num AS by, split_part(l.value, ' ', 1) AS model FROM mench.links l WHERE l.entity_in = $1 AND l.type = ${P(22)}::bigint AND l.intent_in IS NULL AND split_part(l.value, ' ', 2) = 'gone' GROUP BY 2, 3 HAVING min(l.id) > ${P(5)}),
      placed AS (SELECT pl.id, pl.creator AS by, pl.entity_in AS ws, pl.value AS role FROM mench.links pl WHERE pl.type = ${INCLUDE} AND pl.entity_out = $1 AND pl.entity_in = ANY(${P(20)}::bigint[]) AND pl.value IN ('member', 'admin')
        AND pl.creator <> $1 AND pl.intent_in IS NULL AND pl.intent_out IS NULL AND pl.id > ${P(5)}),
      ${m.sql.replace(/^WITH /, '')},      -- which of those are a message of a chat
      followed AS (SELECT l.id, l.entity_out AS by FROM mench.links l WHERE l.type = ${P(4)} AND l.entity_in = $1 AND l.entity_out IS NOT NULL AND l.entity_out <> $1 AND l.intent_in IS NULL AND l.intent_out IS NULL AND l.id > ${P(5)}),
      paid AS (SELECT py.id, py.entity_in AS by, py.intent_in AS intent, split_part(py.value, E'\n', 1) AS said FROM mench.intents p JOIN mench.links py ON py.intent_in = p.id WHERE p.creator = $1 AND py.type = ${PAID} AND py.entity_in <> $1 AND py.id > ${P(5)} AND py.value ~ E'^[A-Z]{3} [0-9.]+\nINV'),
      -- the spaces this member is in, runs or follows, and in each the newest three hundred tasks: those nobody has taken
      spaces AS (SELECT unnest(${P(9)}::bigint[]) AS id UNION SELECT wm.entity_in FROM mench.links wm WHERE wm.type = ${FOLLOW} AND wm.entity_out = $1 AND wm.entity_in = ANY(${P(20)}::bigint[]) AND wm.intent_in IS NULL AND wm.intent_out IS NULL),
      avail AS (SELECT c.id, c.intent, p.creator AS by, c.ws FROM spaces s CROSS JOIN LATERAL (
          SELECT l.id, l.intent_in AS intent, l.entity_in AS ws FROM mench.links l WHERE l.entity_in = s.id AND l.intent_in IS NOT NULL AND l.entity_out IS NULL AND l.intent_out IS NULL AND l.type = ANY(${P(10)}::bigint[]) ORDER BY l.intent_in DESC LIMIT 300) c
        JOIN mench.intents p ON p.id = c.intent
        WHERE c.id > ${P(19)} AND p.creator <> $1 AND ${isTask('c.intent')} AND ((${isOpen(P(2))}) OR ${GRANTED('p', '$1')})
          AND NOT EXISTS (SELECT 1 FROM mench.links a WHERE a.intent_in = c.intent AND a.entity_in IS NOT NULL AND a.entity_out IS NULL AND a.intent_out IS NULL AND (${GIVES('a')} OR (c.intent < ${P(11)}::bigint AND a.type = ANY(${P(10)}::bigint[])))
            AND EXISTS (SELECT 1 FROM mench.links g WHERE g.type = ${INCLUDE} AND g.entity_in = ANY(${P(12)}::bigint[]) AND g.entity_out = a.entity_in AND g.intent_in IS NULL AND g.intent_out IS NULL))
          AND coalesce((SELECT st.type FROM mench.links st WHERE st.intent_in = c.intent AND st.intent_out = c.intent AND st.type = ANY(${P(13)}::bigint[]) AND st.entity_out IS NULL ORDER BY st.id DESC LIMIT 1), 0) <> ALL(${P(14)}::bigint[])
          AND NOT EXISTS (SELECT 1 FROM mench.links sh WHERE sh.type = ${P(15)}::bigint AND sh.intent_in = c.intent AND sh.intent_out = c.intent AND sh.entity_out IS NULL))
      SELECT * FROM (
        SELECT n.id, CASE WHEN EXISTS (SELECT 1 FROM msgs WHERE msgs.id = n.intent) THEN 'message'
          WHEN n.given AND ${isTask('n.intent')} THEN 'task' ELSE 'mention' END AS kind,
          n.by, n.intent, NULL::bigint AS mine, (SELECT who FROM msgs WHERE msgs.id = n.intent) AS who, NULL::bigint AS ws, NULL::bigint AS n, NULL::text AS said FROM named n
          -- a reply that also names them (every answer of an AI names who asked it) is told once, as the reply it is; and so are the
          -- ideas such an answer leads on to, each an intent of its own that names them too
          WHERE NOT (EXISTS (SELECT 1 FROM answered an WHERE an.intent = n.intent) OR EXISTS (SELECT 1 FROM mench.links nx JOIN answered an ON an.intent = nx.intent_in AND an.by = n.by
            WHERE nx.intent_out = n.intent AND nx.type = ${P(16)} AND nx.entity_in IS NULL AND nx.entity_out IS NULL)) OR EXISTS (SELECT 1 FROM msgs WHERE msgs.id = n.intent) OR (n.given AND ${isTask('n.intent')})
        UNION ALL SELECT a.id, 'reply', a.by, a.intent, a.mine, NULL, NULL, NULL, NULL FROM answered a WHERE NOT EXISTS (SELECT 1 FROM msgs WHERE msgs.id = a.intent)      -- an answer inside a chat is told as the message it is, once
        UNION ALL SELECT f.id, 'follow', f.by, NULL, NULL, NULL, NULL, NULL, NULL FROM followed f
        UNION ALL SELECT cl.id, 'closed', cl.by, cl.intent, NULL, NULL, cl.state, NULL, NULL FROM closed cl
        UNION ALL SELECT hd.id, 'handed', hd.by, hd.intent, NULL, NULL, hd.whom, NULL, NULL FROM handed hd
        UNION ALL SELECT mv.id, 'moved', mv.by, mv.intent, NULL, NULL, NULL, NULL, mv.day FROM moved mv
        UNION ALL SELECT pa.id, 'paid', pa.by, pa.intent, NULL, NULL, NULL, NULL, pa.said FROM paid pa
        UNION ALL SELECT pd.id, 'placed', pd.by, NULL, NULL, NULL, pd.ws, NULL, pd.role FROM placed pd
        UNION ALL SELECT gn.id, 'gone', gn.by, NULL, NULL, NULL, NULL, NULL, gn.model FROM gone gn
        UNION ALL SELECT max(v.id), 'available', (array_agg(v.by ORDER BY v.id DESC))[1], (array_agg(v.intent ORDER BY v.id DESC))[1], NULL, NULL, v.ws, count(*), NULL FROM avail v GROUP BY v.ws      -- one line a space: its newest, and how many wait there
      ) x ORDER BY x.id DESC LIMIT ${P(7)}`;
    const halted = (await stops(me)).filter(x => x.why !== 'gone' && x.first > since).map(x => ({ id: x.first, kind: 'stopped', by: x.app, n: x.times, said: x.why, name: x.name }));
    return [...halted, ...await firsts(await q(sql, [...m.args, MARKS(), LIMITS, ANSWERS, FOLLOW, since, todo || null, most * 3, said || null, todo ? placed : [], ASSIGN(), fresh || EVER, await members(), states, done, shelf || null, NEXT, await aiIntents(), await printId(), untaken, [...every.keys()], due || null, await born.idOf(q, 'FailedAnswer') || null]), since)].sort((a, b) => N(b.id) - N(a.id));
  }
  // Each line by the first chain that made it. An edit that puts a line above a name writes that name's link again, under a new
  // number (publish.js keeps the order of an intent's references), and a merge writes every link of the one it takes in: both told
  // whoever was named a second time, as if it were new.
  async function firsts(list, since) {
    // (a date that moved and a place in a space are told by the chain that says them now: each says something the one before it did not)
    const as = r => !['available', 'moved', 'placed'].includes(r.kind), own = list.filter(as).map(r => N(r.id)); if (!own.length) return list;
    const at = new Map((await q(`WITH RECURSIVE back AS (SELECT c.id AS last, c.id, c.voids, c.intent_in FROM mench.chains c WHERE c.id = ANY($1::bigint[]) AND c.voids IS NOT NULL
        UNION ALL SELECT b.last, c.id, c.voids, c.intent_in FROM back b JOIN mench.chains c ON c.id = b.voids WHERE c.intent_in IS NOT DISTINCT FROM b.intent_in AND num_nonnulls(c.entity_in, c.entity_out, c.intent_in, c.intent_out) > 1)
      SELECT last, min(id) AS first FROM back GROUP BY last`, [own])).map(r => [N(r.last), N(r.first)]));
    return list.map(r => (as(r) && at.has(N(r.id)) ? { ...r, id: at.get(N(r.id)) } : r)).filter(r => r.kind === 'available' || N(r.id) > since).sort((a, b) => N(b.id) - N(a.id));
  }
  // The newest of them. Everything that ever concerned a member who is often named takes most of a second to gather and put in
  // order, to show sixty: the newest chains are asked first, and the whole ledger only where they do not fill the list. What
  // is read is the same either way: what is older than a full list is not on it.
  const filled = new Map();                                  // which stretch filled a member's list last: the next reading begins there, and every ten minutes with the shortest again
  async function newest(me, seen, lines) {
    const [tip] = await q(`SELECT max(id) AS id FROM mench.links`), had = filled.get(me.id), first = had && Date.now() - had.at < 600000 ? had.i : 0;
    const fits = i => { if (filled.size > 5000) filled.clear(); filled.set(me.id, { i, at: first && first === i ? had.at : Date.now() }); };
    for (let i = first; i < NEAR.length; i++) {
      const from = N(tip && tip.id) - NEAR[i]; if (from <= 0) break;
      // a line of tasks nobody has taken says how many wait in all, so they are counted in full; it is listed where its newest is within the stretch
      const near = (await rows(me, from, SHOWS.most, 0)).filter(r => r.kind !== 'available' || N(r.id) > from);
      // full: as many rows as the whole ledger would be asked for, or as many lines as are shown (a chat is one line, and how
      // many of its messages are new is only known from what came since the last visit)
      if (near.length < SHOWS.most * 3 && !(lines(near).length >= SHOWS.most && (from < seen || !near.some(r => r.kind === 'message')))) continue;
      fits(i); return near;
    }
    fits(NEAR.length); return rows(me);
  }

  async function list(site, me) {
    if (!me) return null;
    const id = await app(), seen = await lastOpen(me, id), away = await social.hidden(me);
    // a chat that is talking gives one line: its newest message, with how many came since the last visit
    const lines = list => { const chats = new Map(); return list.filter(r => !away.has(N(r.by))).filter(r => { if (r.kind !== 'message') return true; const k = (r.who || []).join('+'); const c = chats.get(k); if (c) { if (N(r.id) > seen) c.more++; return false; } chats.set(k, r); r.more = 0; return true; }); };
    const all = lines(await newest(me, seen, lines)).slice(0, SHOWS.most);
    const intents = new Map((await present(await q(`SELECT ${CARD} FROM mench.intents p WHERE p.id = ANY($1::bigint[])`, [[...new Set(all.flatMap(r => [r.intent, r.mine]).filter(Boolean).map(N))]]))).map(c => [N(c.id), c]));
    const people = await messageEntities([...new Set(all.flatMap(r => [N(r.by), ...(r.who || []).map(N), ...(r.ws ? [N(r.ws)] : [])]))]);
    const card = id => { const c = intents.get(N(id)); return c ? { hashtag: c.hashtag, title: c.title || '', closed: !!c.closed } : null; };
    const time = new Map((all.length ? await q(`SELECT id, time FROM mench.chains WHERE id = ANY($1::bigint[])`, [all.map(r => r.id)]) : []).map(r => [String(r.id), r.time]));
    return {
      app: id ? (await q(`SELECT handle, name, cover FROM mench.entities WHERE id = $1`, [id]))[0] : null,
      items: all.map(r => ({ id: String(r.id), kind: r.kind, at: time.get(String(r.id)) || null, by: people.get(N(r.by)) || null, intent: r.intent ? card(r.intent) : null, yours: r.mine ? card(r.mine) : null,
        chat: r.kind === 'message' ? (r.who || []).map(N).filter(x => x !== me.id).map(x => (people.get(x) || {}).handle).filter(Boolean).sort((a, b) => a.localeCompare(b)).join('+') : undefined,
        state: r.kind === 'closed' ? (s => (s ? s.name || s.handle : ''))(people.get(N(r.ws))) : undefined,      // what their task was set to, by the name the state has today
        to: r.kind === 'handed' ? people.get(N(r.ws)) || null : undefined, day: r.kind === 'moved' ? String(r.said || '').slice(0, 16) : undefined, model: r.kind === 'gone' ? String(r.said || '') : r.kind === 'stopped' ? r.name : undefined, why: r.kind === 'stopped' ? r.said : undefined, times: r.kind === 'stopped' ? r.n : undefined, role: r.kind === 'placed' ? String(r.said || '') : undefined, sum: r.kind === 'paid' ? String(r.said || '') : undefined,      // whom their task is with now, the date it was moved to, what they are in the space
        ws: r.kind === 'available' || r.kind === 'placed' ? (w => (w ? { handle: w.handle, name: w.name || w.handle } : null))(people.get(N(r.ws))) : undefined,
        more: (r.kind === 'available' ? N(r.n) - 1 : r.more) || undefined, fresh: N(r.id) > seen })),
      unread: all.filter(r => N(r.id) > seen).length };
  }

  // how many are new, for the bell: the same reading, counted
  async function count(me) {
    if (!me) return { unread: 0 };
    const id = await app(), seen = await lastOpen(me, id), away = await social.hidden(me);
    if (!seen && !id) return { unread: 0 };
    const chats = new Set();
    const n = (await rows(me, seen, 40)).filter(r => !away.has(N(r.by))).filter(r => { if (r.kind !== 'message') return true; const k = (r.who || []).join('+'); if (chats.has(k)) return false; chats.add(k); return true; }).length;
    return { unread: Math.min(n, 99) };
  }

  // opened: a View Entity of @Notifications, from the member, so what is listed now is no longer new (only when something was)
  async function opened(site, me) {
    if (!me) return { ok: false };
    const id = await app(); if (!id) return { ok: true };
    if (!(await count(me)).unread) return { ok: true, chains: 0 };          // nothing new since the last visit: nothing to write
    return together(pool, async run => {
      // asked again once the ledger is held: the page open in two windows says "opened" twice in one moment, and the second must
      // find nothing new
      if (!(await count(me)).unread) return { ok: true, chains: 0 };
      await run(`SELECT mench.append($1, $2, $3, p_entity_in => $4, p_entity_out => $2, p_value => $5)`, [site.id, me.id, social.TYPE.seenEntity, id, await noise(social.TYPE.seenEntity)]);
      return { ok: true, chains: 1 };
    });
  }
  return { list, count, opened };
};
