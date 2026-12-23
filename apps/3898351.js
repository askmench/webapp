// @ts-check
// App 3898351 on mench.com: Notifications (@Notifications). Notifications: what others did that concerns a member, read from the
// ledger as it stands. Nothing is written to make a notification. The ledger already holds each of them as a link:
//   a task given to the member           a post that references @todo and gives them its work (_@ or =@, given.js), by someone else: whoever
//                                        wrote that line gave it to them (a task written before _@ was how a task
//                                        is given names them in any way)
//   a task nobody has taken              a post that references @todo, names no member with _@, is in a team the member is
//                                        placed in (teams.js) or follows, was written by someone else, and is neither done
//                                        nor put away: one line a team, with how many wait there.
//                                        Taken, it is gone. Whoever is in a team above opens those tasks, and is not told
//                                        of each: a company's owner would hear of every one of them
//   a message                            a post limited with ;@ to a chat they are in, by someone else (the newest per chat)
//   a task of theirs closed              Finished or Cancelled (or whatever @CompletedTasks lists) set by someone else on a task they wrote
//   a task of theirs handed on           somebody else gave the work of a task they wrote to another, or took it themselves
//   a date moved                         somebody else put another due date on a task they wrote, or whose work is given to them
//   a team                               whoever runs a team placed them in it, or made them its administrator
//   a mention                            any other post that references them, by someone else (not a message of a
//                                        conversation a connection carries: that is read in Messages, and an AI assistant's
//                                        answer there names the member whose key it was asked with, every time; and not
//                                        the note their own AI kept of an AI feature it did for them: aiNotes)
//   a reply                              a public reply, community note or private reply to one of their posts, or a comment on
//                                        a task whose work is given to them. One that also names them is told once, as a reply
//   a follow                             a Follow link to them
//   a model offered no more              an AI they connected could not answer because its maker withdrew the model it answers with (@FailedAnswer)
// Each is told by the first chain that made it (`firsts`): a name that only moved in its note, and one a merge carried over, are
// written again under a new number, and nobody is told of them twice.
// When the member opens @Notifications, a View User link to it is written (hidden, from them): what came after the newest
// of those is new. Only posts the member may open are listed, and nobody they muted or blocked, or who blocked them.
const given = require('../given'), { made } = require('../memory');
const teams = require('../teams');      // which teams a member is placed in
const { CHOICE } = /** @type {any} */ (require('../readers'));      // a choice of a question is a part of it, and nobody is told of it
module.exports = ({ q, pool, LIMITS, OPEN, GRANTED, CARD, present, social, born, messageSql, messageUsers, noise, members = async () => [], ruleFrom = 0 }) => {
  const MARKS = () => [31835, 27984, 43513, ...given.TYPES()];          // Mention, ;@ Includes Any, :@ Includes All, and the two that give a task: _@ Admin User and =@ Given To (given.js)
  const ASSIGN = () => [...MARKS(), 7545, 10573], GIVES = at => `${at}.type IN (${given.TYPES().join(', ')})`, INCLUDE = 4230;      // the references that put a user on a post, and the ones among them that give a task
  const EVER = '9223372036854775807';                    // until @UnassignedTasks is on the ledger, every task is one written before it
  const ANSWERS = [31834, 42337, 1734047];               // Public Reply, Community Notes, Private Reply
  const FOLLOW = 3453406, MOST = 60, NEAR = [30000, 300000], NEXT = 4228;      // NEXT: a post leads on to another (an answer to its ideas)
  const isOpen = at => OPEN.replace('$L', at);
  const N = Number;

  async function app() { return born.idOf(q, 'Notifications'); }
  async function lastOpen(me, id) {                      // the chain of the member's newest visit to @Notifications
    if (!id) return 0;
    const [r] = await q(`SELECT max(id) AS id FROM mench.links WHERE type = $1 AND user_in = $2 AND user_out = $3 AND post_in IS NULL AND post_out IS NULL`, [social.TYPE.seenUser, id, me.id]);
    return r && r.id ? N(r.id) : 0;
  }

  // The users under @AIFeatures (apps/3895805.js). A post that references one is the note a member's own AI kept of
  // something it did for them by itself (a hashtag it suggested, a draft it read): it names them as who asked, as every
  // answer does, and is no mention to be told of.
  const aiNotes = () => made('the notes of the AI features', async () => {
    const list = await born.idOf(q, 'AIFeatures').catch(() => 0);
    return list ? (await q(`SELECT user_out FROM mench.links WHERE user_in = $1 AND type = $2 AND user_out IS NOT NULL AND post_in IS NULL AND post_out IS NULL`, [list, INCLUDE])).map(r => N(r.user_out)) : [];
  });
  // @PMSRecordPrint: a post that references it was brought in by a connection (an import keeps its print on it)
  const printId = async () => await born.idOf(q, 'PMSRecordPrint').catch(() => 0) || 0;
  // every notification as a row: the chain that made it, its kind, who, and the post it is about
  async function rows(me, since = 0, most = MOST, spaces = since) {      // spaces: from which chain the tasks nobody has taken are counted
    const todo = await born.idOf(q, 'todo'), said = await born.idOf(q, 'PMSMessageAt'), m = await messageSql(me, 'SELECT post FROM named UNION ALL SELECT post FROM answered');
    const fresh = Number(ruleFrom) || await born.idOf(q, 'UnassignedTasks'), shelf = await born.idOf(q, 'ArchivedTasks'), fin = await born.idOf(q, 'Finished'), can = await born.idOf(q, 'Cancelled'), states = [await born.idOf(q, 'Pending'), await born.idOf(q, 'Working'), fin, can].filter(Boolean);
    // done: the statuses @CompletedTasks (DONE) lists on the ledger; until it lists any, Finished and Cancelled
    const doneList = await born.idOf(q, 'CompletedTasks'), listed = doneList && states.length ? (await q(`SELECT user_out FROM mench.links WHERE user_in = $1 AND type = 4230 AND user_out = ANY($2::bigint[]) AND post_in IS NULL AND post_out IS NULL`, [doneList, states])).map(r => Number(r.user_out)) : [];
    const done = listed.length ? listed : [fin, can].filter(Boolean);
    // the teams whose untaken tasks they are told of: the ones they are in, and the ones under those they run
    const shape = await teams.now(), every = shape.byId, placed = [...new Set([...teams.stand(shape, me.id).in].flatMap(([id, role]) => [id, ...(role === 'admin' ? teams.under(shape, id) : [])]))];
    const due = await born.idOf(q, 'DueDate');
    const base = m.args.length;                            // messageSql takes $1..$3; what follows here is numbered after them
    const P = i => '$' + (base + i);
    const isTask = at => `(${P(6)}::bigint IS NOT NULL AND EXISTS (SELECT 1 FROM mench.links t WHERE t.post_in = ${at} AND t.user_in = ${P(6)} AND t.user_out IS NULL AND t.post_out IS NULL))`;
    const sql = `WITH named AS (SELECT l.id, l.post_in AS post, CASE WHEN ${isTask('l.post_in')} THEN l.creator ELSE p.creator END AS by, (${GIVES('l')} OR l.post_in < ${P(11)}::bigint) AS given
        FROM mench.links l JOIN mench.posts p ON p.id = l.post_in
        WHERE l.user_in = $1 AND l.type = ANY(${P(1)}::bigint[]) AND l.user_out IS NULL AND l.post_out IS NULL AND l.creator <> $1 AND (p.creator <> $1 OR ${isTask('l.post_in')}) AND l.id > ${P(5)}
          AND ((${isOpen(P(2))}) OR ${GRANTED('p', '$1')}) AND NOT ${CHOICE('p')}      -- (a choice names who reads the question it is of: they are told of the question)
          AND (${P(8)}::bigint IS NULL OR NOT EXISTS (SELECT 1 FROM mench.links cm WHERE cm.post_in = l.post_in AND cm.user_in = ${P(8)} AND cm.user_out IS NULL AND cm.post_out IS NULL))
          AND NOT EXISTS (SELECT 1 FROM mench.links af WHERE af.post_in = l.post_in AND af.user_in = ANY(${P(17)}::bigint[]) AND af.user_out IS NULL AND af.post_out IS NULL)
          -- a post names them once: by the first of its references, so one written since is not told again for a second one
          AND NOT EXISTS (SELECT 1 FROM mench.links o WHERE o.post_in = l.post_in AND o.user_in = $1 AND o.type = ANY(${P(1)}::bigint[]) AND o.user_out IS NULL AND o.post_out IS NULL AND o.creator <> $1 AND o.id < l.id)),
      answered AS (SELECT l.id, l.post_in AS post, r.creator AS by, l.post_out AS mine FROM mench.links l JOIN mench.posts o ON o.id = l.post_out AND o.creator = $1 JOIN mench.posts r ON r.id = l.post_in
        WHERE l.type = ANY(${P(3)}::bigint[]) AND l.user_in IS NULL AND l.user_out IS NULL AND r.creator <> $1 AND l.id > ${P(5)}
          AND ((${isOpen(P(2)).replace(/\bp\./g, 'r.')}) OR ${GRANTED('r', '$1')})
          -- a post a connection brought in during a loop's run answers that loop (16 December 2026), so it is traced to it; the
          -- loop's own view says what came in, so it is not told one by one as a reply
          AND NOT (${P(18)}::bigint > 0 AND EXISTS (SELECT 1 FROM mench.links pf WHERE pf.post_in = r.id AND pf.user_in = ${P(18)}::bigint AND pf.user_out IS NULL AND pf.post_out IS NULL))
          -- one idea of an answer that also answers the post (a loop's, 14 December 2026) is told once, as that answer
          AND NOT EXISTS (SELECT 1 FROM mench.links nx JOIN mench.posts lp ON lp.id = nx.post_in WHERE nx.post_out = l.post_in AND nx.type = ${P(16)} AND nx.user_in IS NULL AND nx.user_out IS NULL AND lp.creator = r.creator
            AND EXISTS (SELECT 1 FROM mench.links lr WHERE lr.post_in = nx.post_in AND lr.post_out = l.post_out AND lr.type = ANY(${P(3)}::bigint[]) AND lr.user_in IS NULL AND lr.user_out IS NULL))
        -- and a comment on a task whose work is given to them: its writer was told of theirs, and they were not told of its writer's (22 December 2026)
        UNION SELECT l.id, l.post_in, r.creator, l.post_out FROM mench.links g JOIN mench.links l ON l.post_out = g.post_in JOIN mench.posts o ON o.id = g.post_in AND o.creator <> $1 JOIN mench.posts r ON r.id = l.post_in
        WHERE g.user_in = $1 AND ${GIVES('g')} AND g.user_out IS NULL AND g.post_out IS NULL AND ${isTask('g.post_in')} AND l.type = ANY(${P(3)}::bigint[]) AND l.user_in IS NULL AND l.user_out IS NULL AND r.creator <> $1 AND l.id > ${P(5)}
          AND ((${isOpen(P(2)).replace(/\bp\./g, 'r.')}) OR ${GRANTED('r', '$1')})
          AND NOT (${P(18)}::bigint > 0 AND EXISTS (SELECT 1 FROM mench.links pf WHERE pf.post_in = r.id AND pf.user_in = ${P(18)}::bigint AND pf.user_out IS NULL AND pf.post_out IS NULL))),
      -- a task of theirs that somebody else finished or called off
      closed AS (SELECT st.id, st.post_in AS post, st.creator AS by, st.type AS state FROM mench.links st JOIN mench.posts p ON p.id = st.post_in AND p.creator = $1
        WHERE st.type = ANY(${P(14)}::bigint[]) AND st.post_out = st.post_in AND st.user_out IS NULL AND st.creator <> $1 AND st.id > ${P(5)}),
      -- the tasks they wrote or do, for what others change of one: who has it (a name that only moved in its note is not a change), and when it is due
      tasks AS (SELECT t.post_in AS id, p.creator = $1 AS mine FROM mench.links t JOIN mench.posts p ON p.id = t.post_in WHERE t.user_in = ${P(6)}::bigint AND t.post_in IS NOT NULL AND t.user_out IS NULL AND t.post_out IS NULL
        AND (p.creator = $1 OR (EXISTS (SELECT 1 FROM mench.links w WHERE w.post_in = t.post_in AND w.user_in = $1 AND ${GIVES('w')} AND w.user_out IS NULL AND w.post_out IS NULL) AND ((${isOpen(P(2))}) OR ${GRANTED('p', '$1')})))),
      handed AS (SELECT g.id, g.post_in AS post, g.creator AS by, g.user_in AS whom FROM tasks k JOIN mench.links g ON g.post_in = k.id
        WHERE k.mine AND ${GIVES('g')} AND g.user_in IS NOT NULL AND g.user_in <> $1 AND g.creator <> $1 AND g.user_out IS NULL AND g.post_out IS NULL AND g.id > ${P(5)}
          AND NOT EXISTS (SELECT 1 FROM mench.chains c JOIN mench.chains o ON o.id = c.voids WHERE c.id = g.id AND o.user_in = g.user_in)),
      moved AS (SELECT d.id, d.post_in AS post, d.creator AS by, d.value AS day FROM tasks k JOIN mench.links d ON d.post_in = k.id
        JOIN LATERAL (SELECT o.value FROM mench.chains o WHERE o.post_in = d.post_in AND o.user_in = d.user_in AND o.user_out IS NULL AND o.post_out IS NULL AND o.id < d.id ORDER BY o.id DESC LIMIT 1) was ON was.value IS DISTINCT FROM d.value
        WHERE d.user_in = ${P(21)}::bigint AND d.creator <> $1 AND d.user_out IS NULL AND d.post_out IS NULL AND d.value ~ '^\\d{4}-\\d\\d-\\d\\d' AND d.id > ${P(5)}),
      -- a model of theirs that its maker offers no more: told once, by the first note it could not answer for that reason (ai.js, failedAt)
      gone AS (SELECT min(l.id) AS id, l.num AS by, split_part(l.value, ' ', 1) AS model FROM mench.links l WHERE l.user_in = $1 AND l.type = ${P(22)}::bigint AND l.post_in IS NULL AND split_part(l.value, ' ', 2) = 'gone' GROUP BY 2, 3 HAVING min(l.id) > ${P(5)}),
      placed AS (SELECT pl.id, pl.creator AS by, pl.user_in AS ws, pl.value AS role FROM mench.links pl WHERE pl.type = ${INCLUDE} AND pl.user_out = $1 AND pl.user_in = ANY(${P(20)}::bigint[]) AND pl.value IN ('member', 'admin')
        AND pl.creator <> $1 AND pl.post_in IS NULL AND pl.post_out IS NULL AND pl.id > ${P(5)}),
      ${m.sql.replace(/^WITH /, '')},      -- which of those are a message of a chat
      followed AS (SELECT l.id, l.user_out AS by FROM mench.links l WHERE l.type = ${P(4)} AND l.user_in = $1 AND l.user_out IS NOT NULL AND l.user_out <> $1 AND l.post_in IS NULL AND l.post_out IS NULL AND l.id > ${P(5)}),
      -- the teams this member is in, runs or follows, and in each the newest three hundred tasks: those nobody has taken
      spaces AS (SELECT unnest(${P(9)}::bigint[]) AS id UNION SELECT wm.user_in FROM mench.links wm WHERE wm.type = ${FOLLOW} AND wm.user_out = $1 AND wm.user_in = ANY(${P(20)}::bigint[]) AND wm.post_in IS NULL AND wm.post_out IS NULL),
      avail AS (SELECT c.id, c.post, p.creator AS by, c.ws FROM spaces s CROSS JOIN LATERAL (
          SELECT l.id, l.post_in AS post, l.user_in AS ws FROM mench.links l WHERE l.user_in = s.id AND l.post_in IS NOT NULL AND l.user_out IS NULL AND l.post_out IS NULL AND l.type = ANY(${P(10)}::bigint[]) ORDER BY l.post_in DESC LIMIT 300) c
        JOIN mench.posts p ON p.id = c.post
        WHERE c.id > ${P(19)} AND p.creator <> $1 AND ${isTask('c.post')} AND ((${isOpen(P(2))}) OR ${GRANTED('p', '$1')})
          AND NOT EXISTS (SELECT 1 FROM mench.links a WHERE a.post_in = c.post AND a.user_in IS NOT NULL AND a.user_out IS NULL AND a.post_out IS NULL AND (${GIVES('a')} OR (c.post < ${P(11)}::bigint AND a.type = ANY(${P(10)}::bigint[])))
            AND EXISTS (SELECT 1 FROM mench.links g WHERE g.type = ${INCLUDE} AND g.user_in = ANY(${P(12)}::bigint[]) AND g.user_out = a.user_in AND g.post_in IS NULL AND g.post_out IS NULL))
          AND coalesce((SELECT st.type FROM mench.links st WHERE st.post_in = c.post AND st.post_out = c.post AND st.type = ANY(${P(13)}::bigint[]) AND st.user_out IS NULL ORDER BY st.id DESC LIMIT 1), 0) <> ALL(${P(14)}::bigint[])
          AND NOT EXISTS (SELECT 1 FROM mench.links sh WHERE sh.type = ${P(15)}::bigint AND sh.post_in = c.post AND sh.post_out = c.post AND sh.user_out IS NULL))
      SELECT * FROM (
        SELECT n.id, CASE WHEN EXISTS (SELECT 1 FROM msgs WHERE msgs.id = n.post) THEN 'message'
          WHEN n.given AND ${isTask('n.post')} THEN 'task' ELSE 'mention' END AS kind,
          n.by, n.post, NULL::bigint AS mine, (SELECT who FROM msgs WHERE msgs.id = n.post) AS who, NULL::bigint AS ws, NULL::bigint AS n, NULL::text AS said FROM named n
          -- a reply that also names them (every answer of an AI names who asked it) is told once, as the reply it is; and so are the
          -- ideas such an answer leads on to, each a note of its own that names them too
          WHERE NOT (EXISTS (SELECT 1 FROM answered an WHERE an.post = n.post) OR EXISTS (SELECT 1 FROM mench.links nx JOIN answered an ON an.post = nx.post_in AND an.by = n.by
            WHERE nx.post_out = n.post AND nx.type = ${P(16)} AND nx.user_in IS NULL AND nx.user_out IS NULL)) OR EXISTS (SELECT 1 FROM msgs WHERE msgs.id = n.post) OR (n.given AND ${isTask('n.post')})
        UNION ALL SELECT a.id, 'reply', a.by, a.post, a.mine, NULL, NULL, NULL, NULL FROM answered a WHERE NOT EXISTS (SELECT 1 FROM msgs WHERE msgs.id = a.post)      -- an answer inside a chat is told as the message it is, once
        UNION ALL SELECT f.id, 'follow', f.by, NULL, NULL, NULL, NULL, NULL, NULL FROM followed f
        UNION ALL SELECT cl.id, 'closed', cl.by, cl.post, NULL, NULL, cl.state, NULL, NULL FROM closed cl
        UNION ALL SELECT hd.id, 'handed', hd.by, hd.post, NULL, NULL, hd.whom, NULL, NULL FROM handed hd
        UNION ALL SELECT mv.id, 'moved', mv.by, mv.post, NULL, NULL, NULL, NULL, mv.day FROM moved mv
        UNION ALL SELECT pd.id, 'placed', pd.by, NULL, NULL, NULL, pd.ws, NULL, pd.role FROM placed pd
        UNION ALL SELECT gn.id, 'gone', gn.by, NULL, NULL, NULL, NULL, NULL, gn.model FROM gone gn
        UNION ALL SELECT max(v.id), 'available', (array_agg(v.by ORDER BY v.id DESC))[1], (array_agg(v.post ORDER BY v.id DESC))[1], NULL, NULL, v.ws, count(*), NULL FROM avail v GROUP BY v.ws      -- one line a team: its newest, and how many wait there
      ) x ORDER BY x.id DESC LIMIT ${P(7)}`;
    return firsts(await q(sql, [...m.args, MARKS(), LIMITS, ANSWERS, FOLLOW, since, todo || null, most * 3, said || null, todo ? placed : [], ASSIGN(), fresh || EVER, await members(), states, done, shelf || null, NEXT, await aiNotes(), await printId(), spaces, [...every.keys()], due || null, await born.idOf(q, 'FailedAnswer') || null]), since);
  }
  // Each line by the first chain that made it. An edit that puts a line above a name writes that name's link again, under a new
  // number (publish.js keeps the order of a note's references), and a merge writes every link of the one it takes in: both told
  // whoever was named a second time, as if it were new.
  async function firsts(list, since) {
    // (a date that moved and a place in a team are told by the chain that says them now: each says something the one before it did not)
    const as = r => !['available', 'moved', 'placed'].includes(r.kind), own = list.filter(as).map(r => N(r.id)); if (!own.length) return list;
    const at = new Map((await q(`WITH RECURSIVE back AS (SELECT c.id AS last, c.id, c.voids, c.post_in FROM mench.chains c WHERE c.id = ANY($1::bigint[]) AND c.voids IS NOT NULL
        UNION ALL SELECT b.last, c.id, c.voids, c.post_in FROM back b JOIN mench.chains c ON c.id = b.voids WHERE c.post_in IS NOT DISTINCT FROM b.post_in AND num_nonnulls(c.user_in, c.user_out, c.post_in, c.post_out) > 1)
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
      const near = (await rows(me, from, MOST, 0)).filter(r => r.kind !== 'available' || N(r.id) > from);
      // full: as many rows as the whole ledger would be asked for, or as many lines as are shown (a chat is one line, and how
      // many of its messages are new is only known from what came since the last visit)
      if (near.length < MOST * 3 && !(lines(near).length >= MOST && (from < seen || !near.some(r => r.kind === 'message')))) continue;
      fits(i); return near;
    }
    fits(NEAR.length); return rows(me);
  }

  async function list(site, me) {
    if (!me) return null;
    const id = await app(), seen = await lastOpen(me, id), away = await social.hidden(me);
    // a chat that is talking gives one line: its newest message, with how many came since the last visit
    const lines = list => { const chats = new Map(); return list.filter(r => !away.has(N(r.by))).filter(r => { if (r.kind !== 'message') return true; const k = (r.who || []).join('+'); const c = chats.get(k); if (c) { if (N(r.id) > seen) c.more++; return false; } chats.set(k, r); r.more = 0; return true; }); };
    const all = lines(await newest(me, seen, lines)).slice(0, MOST);
    const posts = new Map((await present(await q(`SELECT ${CARD} FROM mench.posts p WHERE p.id = ANY($1::bigint[])`, [[...new Set(all.flatMap(r => [r.post, r.mine]).filter(Boolean).map(N))]]))).map(c => [N(c.id), c]));
    const people = await messageUsers([...new Set(all.flatMap(r => [N(r.by), ...(r.who || []).map(N), ...(r.ws ? [N(r.ws)] : [])]))]);
    const card = id => { const c = posts.get(N(id)); return c ? { hashtag: c.hashtag, title: c.title || '', closed: !!c.closed } : null; };
    const time = new Map((all.length ? await q(`SELECT id, time FROM mench.chains WHERE id = ANY($1::bigint[])`, [all.map(r => r.id)]) : []).map(r => [String(r.id), r.time]));
    return {
      app: id ? (await q(`SELECT handle, name, cover FROM mench.users WHERE id = $1`, [id]))[0] : null,
      items: all.map(r => ({ id: String(r.id), kind: r.kind, at: time.get(String(r.id)) || null, by: people.get(N(r.by)) || null, post: r.post ? card(r.post) : null, yours: r.mine ? card(r.mine) : null,
        chat: r.kind === 'message' ? (r.who || []).map(N).filter(x => x !== me.id).map(x => (people.get(x) || {}).handle).filter(Boolean).sort((a, b) => a.localeCompare(b)).join('+') : undefined,
        state: r.kind === 'closed' ? (s => (s ? s.name || s.handle : ''))(people.get(N(r.ws))) : undefined,      // what their task was set to, by the name the state has today
        to: r.kind === 'handed' ? people.get(N(r.ws)) || null : undefined, day: r.kind === 'moved' ? String(r.said || '').slice(0, 16) : undefined, model: r.kind === 'gone' ? String(r.said || '') : undefined, role: r.kind === 'placed' ? String(r.said || '') : undefined,      // whom their task is with now, the date it was moved to, what they are in the team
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

  // opened: a View User of @Notifications, from the member, so what is listed now is no longer new (only when something was)
  async function opened(site, me) {
    if (!me) return { ok: false };
    const id = await app(); if (!id) return { ok: true };
    if (!(await count(me)).unread) return { ok: true, chains: 0 };          // nothing new since the last visit: nothing to write
    const client = await pool.connect();
    try {
      await client.query('BEGIN'); await client.query('SELECT pg_advisory_xact_lock(64167)');
      // asked again once the ledger is held: the page open in two windows says "opened" twice in one moment, and the second must
      // find nothing new
      if (!(await count(me)).unread) { await client.query('ROLLBACK'); return { ok: true, chains: 0 }; }
      await client.query(`SELECT mench.append($1, $2, $3, p_user_in => $4, p_user_out => $2, p_value => $5)`, [site.id, me.id, social.TYPE.seenUser, id, await noise(social.TYPE.seenUser)]);
      await client.query('COMMIT');
    } catch (e) { await client.query('ROLLBACK').catch(() => {}); throw e; } finally { client.release(); }
    return { ok: true, chains: 1 };
  }
  return { list, count, opened };
};
