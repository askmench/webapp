// App 3897375 on mench.com: Tasks (@tasks), as it was named on 15 December 2026. Until then this file was tasks.js.
// The task manager (the app @tasks), asked for by Shervin on 7 December 2026.
//
// A task is a post that references @todo. Nothing else makes it one, and nothing about it is kept off the ledger:
//   its people      the members it names with _@ (Admin User): who it is given to, and nobody else. Whoever wrote it is
//                   not on it unless it says so. A task that names none is unassigned (Shervin, 9 December):
//                     unassigned   anyone who has it in front of them (the people of its workspace, a member it names,
//                                  its creator) assigns it to themselves, which adds their _@ line to the post and
//                                  nothing else; its creator may give it to someone
//                     assigned     only the people it is given to change who it is given to: hand it on, or step off,
//                                  after which anyone can pick it up again
//                   The people it is given to set its state, check off its steps and track time on it, and nobody
//                   else does. They change when it is due, when it starts and its workspace, as its creator does.
//                   The post itself (its words) is changed by its creator and by the members it names with _@, who
//                   are its admins: so being given a task is being made an admin of it.
//                   A task written before this rule keeps the people it named in any way, until one of them changes it.
//   its workspace   a user it references that is placed under @workspace: a group of tasks
//   when it is due  the value of its link to @DueDate, written in the post as "@DueDate 2026-12-31" or, with an hour,
//                   "@DueDate 2026-12-31 17:00". @StartAfter is written the same way: the task is not to be started before it
//   its time        every stretch of time a member spent on it is a user of its own, placed under @TimeTracking: see
//                   "time tracked" below
//   its steps       the posts it leads to (every #hashtag it references), and the posts those lead to. A step that is a
//                   plain post is checked off in the task, so a template of steps is a post like any other and every
//                   task that references it walks the same steps with checks of its own. A step that is itself a task
//                   is one step of the task above it, with the one state it has as a task: so tasks that reference
//                   tasks are a tree, and what such a step leads to are its own steps. A task is Finished after its
//                   steps: while one of them is still Pending or Working, it cannot be.
//                   A step that is a task and also references @ViewPerStart (Shervin, 10 December) is done again from
//                   every start: it is a to-do, but its state is the one it has in the task it is met from (the start),
//                   as a plain step's is, and the walk goes on into its own steps within that start. So the 9 areas and
//                   54 items of a cleaning are to-dos, and every new cleaning, a new task that leads to them, does
//                   them all again. A @ViewPerStart to-do that a post leads to is listed within its starts, not alone.
//   its state       a link of one of the four types under @TaskStatus (Pending, Working, Finished, Cancelled), written by
//                   the member who set it: from them, at the post (the task, or one of its steps), in the task. Setting
//                   another voids the one before, so every change stays on the ledger, with who made it and when.
//                   A task with no state yet is Pending. A member moves the steps that have nothing under them, and
//                   the rest follow (Shervin, 10 December): once everything under a step is Finished or Cancelled, the
//                   step is Finished, then the step above it, up to the task itself and on to the tasks it is a step of.
//                   Taking a check back reopens every Finished step and task above it. Each of these is written by the
//                   member whose check moved it. A step or task with something open under it is not Finished by hand.
//                   A step is checked off when it is Finished; checking it off again writes Pending.
//   its comments    the posts that answer it (Public Reply, Community Notes, Private Reply)
// A task is private when it carries a limit, as every post with a limit is: read only by its author and the
// people its limits name (;@me makes it private to its author alone). Its comments carry the same limits, and the people
// it is given to read them (named ;@ there, since _@ on a comment would make them its admins).
'use strict';
const Sx = require('../say');                                  // what the server says in its own words: each text a user on the ledger
const ledgerOrder = require('../ledgerorder');      // the one order of a list on the ledger, as its followers are shown

const given = require('../given');      // who the work of a note is given to: =@, and _@ as until 22 December 2026
// The files the ledger holds, in the order they were sent: a walk through a home is read in the order it was photographed,
// and the ledger answers in an order of its own (a photo's handle is made of its hash)
const asSent = (sent, rows) => { const there = new Map(rows.map(r => [r.handle.toLowerCase(), r.handle])); return sent.map(h => there.get(h.toLowerCase())).filter(Boolean); };

module.exports = ({ pool, q, pub, LIMITS, OPEN, GRANTED, CARD, present, tree, freeHandle, idsOf, social, wake, ACTIVE, NOTIFY = 0, members = async () => [ACTIVE], superOf = async () => false, source, read, ruleFrom = 0, IS_FILE = null, readers = null }) => {
  const { Say } = pub;
  class Refuse extends Say {}
  const N = Number;
  const INCLUDE = 4230, FOLLOW = 3453406, USER = 12274, VOID = 44395, NEXT = 4228, POST = 12273, REPLY = 31834;
  const CHOICE_MARKS = [6684, 7231], CHOOSE = 7712;         // @SingleChoice and @MultipleChoice: a post that asks to pick; and the link that says what a member picked
  // What a step asks, answered in the task itself (Shervin, 14 December 2026, 3:15 pm: the guest review a cleaner writes first,
  // with photos that are a must): the forms a post references, as apps/44328.js reads them, and @Required. A step that asks
  // for files may say how many at least, with @MinFileCount and a number on its line.
  const ASK = { 6684: 'single', 7231: 'multi', 6683: 'text', 31794: 'number', 30350: 'date', 42915: 'url', 7637: 'file' }, REQUIRED = 28239, MENTION = 31835;
  const NAMED = 27984, ALL_OF = 43513, GRANT = 3453361;
  // the references that put a member on a post: Mention, Includes Any, Includes All, Admin User, User Include, User Notify
  const ASSIGN = () => [31835, NAMED, ALL_OF, ...given.TYPES(), 7545, 10573];
  const ANSWERS = [REPLY, 42337, 1734047];                              // Public Reply, Community Notes, Private Reply: a task's comments
  const STATES = ['Pending', 'Working', 'Finished', 'Cancelled'];
  const MOST = 500, STEPS_MOST = 300, DEPTH = 40;
  const oneLine = (text, max) => String(text ?? '').replace(/\s+/g, ' ').trim().slice(0, max);
  const tag = s => String(s || '').trim().replace(/^#/, '');
  const handleOf = s => String(s || '').trim().replace(/^[;:_]?@/, '');
  const may = (r, me) => !!r && (r.open || N(r.creator) === me.id || r.granted);      // open to all, written by them, or naming them
  const isOpen = at => OPEN.replace('$L', at);
  const GIVE = () => given.type.mark || given.MARK;                   // =@ (Given To), as the ledger writes it today
  const MARKS = () => ['', ';', ':', '_', GIVE()[0]];                 // the marks that put a member or a workspace on a post: @ ;@ :@ _@ =@
  const LIMIT_MARKS = () => [';', ':', '_', GIVE()[0]];               // the ones that open a closed post to whoever they name
  const SEAL_MARKS = [';', ':'];                                    // and the two of them that close it to everyone else
  // a line that is one reference to a user, with whatever follows it: "@DueDate 2026-12-31", ";@Name"
  const refOf = line => { const m = /^\s*([;:_.,!+|=?~^*-]?)@([A-Za-z0-9_.]+)(?:[ \t]+(.*))?\s*$/.exec(line); return m ? { mark: m[1], handle: m[2].toLowerCase(), rest: (m[3] || '').trim() } : null; };
  const bareRef = line => /^\s*[+\-!?:;.,|=_~^*]?[@#][A-Za-z0-9_.]+\s*$/.test(line);      // a line that is a reference and nothing else
  // whether a text names a user anywhere, on a line of its own or among its words
  const namedIn = (text, h) => new RegExp('(^|[^A-Za-z0-9_.])[;:_|=]?@' + h.replace(/[.]/g, '[.]') + '(?![A-Za-z0-9_])', 'im').test(text);
  const handlesIn = text => new Set([...String(text).matchAll(/(?:^|[^A-Za-z0-9_.])[;:_|=]?@([A-Za-z0-9_.]+)/gm)].map(m => m[1].replace(/[._]+$/, '').toLowerCase()));
  // a member: a user placed under @ActiveUsers or under another of the states of @NotificationLevel (a member who snoozed their notifications is still one)
  const MEMBER = `EXISTS (SELECT 1 FROM mench.links a WHERE a.type = ${INCLUDE} AND a.user_out = u.id AND a.post_in IS NULL AND a.post_out IS NULL
    AND (a.user_in = ${N(ACTIVE)} OR a.user_in IN (SELECT n.user_out FROM mench.links n WHERE n.user_in = ${N(NOTIFY)} AND n.type = ${INCLUDE} AND n.post_in IS NULL AND n.post_out IS NULL)))`;
  const wordsOf = h => String(h).replace(/([a-z0-9])([A-Z])/g, '$1 $2');      // a hashtag read as words: DesignHomepage → Design Homepage

  // the users this app reads, found by the handles they were born with (registry.js writes them), so renaming one moves nothing
  const k0 = { looked: false };
  async function ids() {
    const want = ['todo', 'workspace', 'DueDate', ...STATES, 'StartAfter', 'TimeTracking', 'TimeTracked', 'TimeStarted', 'TimeEnded', 'ArchivedTasks', 'UnassignedTasks', 'ViewPerStart', 'CompletedTasks', 'MinFileCount', given.BORN], got = await idsOf(q, want);
    const missing = want.map(h => h.toLowerCase()).filter(h => !got[h]);
    if (missing.length) for (const r of await q(`SELECT lower(handle) AS h, min(id) AS id FROM mench.users WHERE lower(handle) = ANY($1) GROUP BY 1`, [missing])) got[r.h] = Number(r.id);      // a user written by hand (Shervin made @workspace himself) is found by the handle it has today
    const k = { todo: got.todo, workspace: got.workspace, due: got.duedate, state: {} };
    for (const s of STATES) k.state[s] = got[s.toLowerCase()];
    if (!k.todo || !k.workspace || !k.due || STATES.some(s => !k.state[s])) return null;
    // the newer ones: a ledger that does not hold them yet (the registry writes them at the next start) simply goes without
    k.start = got.startafter || 0;
    k.archive = got.archivedtasks || 0;
    // =@, who a task is given to without being made its admin (given.js), with the mark the ledger has for it today. It counts from
    // the moment a note can write it: right after the registry made it, the kinds of link read before that are read again once.
    const giveId = got[given.BORN.toLowerCase()] || 0; let ty = giveId ? (await pub.types(q)).byId.get(giveId) : null;
    if (giveId && !ty && !k0.looked) { k0.looked = true; pub.forget(); ty = (await pub.types(q)).byId.get(giveId); }
    given.type.id = ty && ty.prefix && ty.sign === '@' ? giveId : 0; given.type.mark = given.type.id ? ty.prefix + '@' : given.MARK;
    k.perStart = got.viewperstart || 0;                             // a to-do that is done again from every start (see "its steps")
    k.minFiles = got.minfilecount || 0;                             // how many files a step that asks for them needs at least (asksOf)
    k.fresh = N(ruleFrom) || got.unassignedtasks || 0;              // a task written after this user was is given only to the members it names with _@ (ruleFrom: a local check says from which post instead)
    k.time = got.timetracking && got.timetracked && got.timestarted && got.timeended ? { list: got.timetracking, link: got.timetracked, from: got.timestarted, to: got.timeended } : null;
    k.stateIds = STATES.map(s => k.state[s]);
    k.stateOf = new Map(STATES.map(s => [k.state[s], s]));
    // done: the statuses placed under @CompletedTasks (DONE) on the ledger, Finished and Cancelled (Shervin, 13 December 2026,
    // 7:00 pm: "map the done to those two statuses and use that user as your logical user to track status, progress, and
    // completion"). Until the ledger lists them, those two.
    const listed = got.completedtasks ? (await q(`SELECT user_out FROM mench.links WHERE user_in = $1 AND type = $2 AND user_out = ANY($3::bigint[]) AND post_in IS NULL AND post_out IS NULL`, [got.completedtasks, INCLUDE, k.stateIds])).map(r => k.stateOf.get(N(r.user_out))) : [];
    DONE = new Set(listed.length ? listed : DONE_FIRST);
    k.done = DONE;
    return k;
  }
  const ready = async () => { const k = await ids(); if (!k) throw new Say(Sx('SayTasksAreBeingPreparedTryAgainInAMinute8rmy', "Tasks are being prepared. Try again in a minute")); return k; };

  // The terms of a task (Shervin, 10 December: what it pays, how long it should take): the users placed under @TaskTerms,
  // in its order, read again at most once a minute. A task or a step names one on a line of its own, with its value after
  // it ("@EstimatedMinutes 30"); the value is read from the words as the reader is shown them, so a private task reads too.
  let termsMemo = { at: 0, list: [] };
  async function termsList() {
    if (Date.now() - termsMemo.at < 60000) return termsMemo.list;
    const got = await idsOf(q, ['TaskTerms']).catch(() => ({})), list = got.taskterms ? await q(`SELECT u.handle, u.name, coalesce(u.cover, '') AS cover FROM mench.links l JOIN mench.users u ON u.id = l.user_out
      WHERE l.type = ${INCLUDE} AND l.user_in = $1 AND l.post_in IS NULL AND l.post_out IS NULL ORDER BY ${ledgerOrder.UNDER('l')}`, [got.taskterms]) : [];
    termsMemo = { at: Date.now(), list: list.map(u => ({ handle: u.handle, name: u.name || u.handle, cover: u.cover })) };
    return termsMemo.list;
  }
  const termsIn = (list, text) => {
    if (!list.length || !text) return undefined;
    const said = new Map();
    for (const l of String(text).split('\n')) { const r = refOf(l); if (r && !r.mark && r.rest && !said.has(r.handle)) said.set(r.handle, r.rest.slice(0, 60)); }
    const out = list.filter(t => said.has(t.handle.toLowerCase())).map(t => ({ ...t, value: said.get(t.handle.toLowerCase()) }));
    return out.length ? out : undefined;
  };

  // Limits on how fast one member writes: comments and new tasks, and states set
  const logs = { made: new Map(), set: new Map() };
  function allowed(kind, id, most, now = Date.now()) {
    const m = logs[kind], log = (m.get(id) || []).filter(t => now - t < 3600000);
    if (log.length >= most) return false;
    if (m.size > 5000) m.clear();
    m.set(id, [...log, now]);
    return true;
  }

  // Every workspace on the ledger (the users under @workspace), and how this member stands with each
  async function workspaces(run, me, k) {
    const rows = await run(`SELECT u.id, u.handle, u.name, coalesce(u.cover, '') AS cover, u.creator,
        EXISTS (SELECT 1 FROM mench.links f WHERE f.type = $3 AND f.user_in = u.id AND f.user_out = $2 AND f.post_in IS NULL AND f.post_out IS NULL) AS follows,
        EXISTS (SELECT 1 FROM mench.links m WHERE m.type = $4 AND m.user_in = u.id AND m.user_out = $2 AND m.post_in IS NULL AND m.post_out IS NULL) AS member, w.num, w.id AS link
      FROM mench.links w JOIN mench.users u ON u.id = w.user_out
      WHERE w.type = $4 AND w.user_in = $1 AND w.post_in IS NULL AND w.post_out IS NULL`, [k.workspace, me.id, FOLLOW, INCLUDE]);
    return new Map(rows.map(r => [N(r.id), { id: N(r.id), handle: r.handle, name: r.name || r.handle, cover: r.cover, creator: N(r.creator),
      mine: N(r.creator) === me.id, follows: !!r.follows, member: !!r.member, num: N(r.num) || 0, link: N(r.link) }]));
  }

  // The steps of tasks. A task's steps are the posts it leads to and the posts those lead to, level by level, each taken
  // once, up to STEPS_MOST, and only those this member may open (a post behind a limit is left out with everything only
  // it leads to). A step that is itself a task is one step of the task above it and the walk ends there: what it leads to
  // are its own steps, checked off in it. A to-do that references @ViewPerStart is not such a step: it is checked off in
  // the task it is met from, and the walk goes on into what it leads to.
  //   root id → { list: [step ids, level by level], tasks: the steps that are tasks, kids: post → the steps under it }
  // `all`: a step that is a task counts even when this member may not open it (Shervin, 9 December: every task on a
  // task's checklist is finished before the task is). Such a step is in `shut`, and nothing of it but its state is read.
  async function stepsOf(run, roots, me, k, all = false) {
    const own = new Map(roots.map(r => [String(r), { list: [], tasks: new Set(), kids: new Map(), shut: new Set() }]));
    let front = new Map(roots.map(r => [String(r), [String(r)]]));
    // A task that is also a form (it references @SingleChoice or @MultipleChoice, as a poll does) leads to its choices:
    // they are what is picked in it, not steps to check off (Shervin, 12 December: "a task that's also a form that has
    // two choices"). What a choice leads to is not walked either.
    const forms = new Set((await run(`SELECT DISTINCT post_in FROM mench.links WHERE user_in = ANY($1::bigint[]) AND post_in = ANY($2::bigint[]) AND user_out IS NULL AND post_out IS NULL`, [CHOICE_MARKS, roots.map(r => String(r))])).map(r => String(r.post_in)));
    const opened = new Set(), isTask = new Map();
    for (let level = 0; level < DEPTH && front.size; level++) {
      const from = [...new Set([...front.values()].flat())], kids = new Map(), fresh = new Set();
      for (const e of await run(`SELECT post_in, post_out FROM mench.links WHERE type = $1 AND post_in = ANY($2::bigint[]) AND post_out IS NOT NULL AND user_in IS NULL AND user_out IS NULL ORDER BY ${ledgerOrder.LEADS('')}`, [NEXT, from])) {
        const a = String(e.post_in), b = String(e.post_out);
        if (!kids.has(a)) kids.set(a, []);
        if (!kids.get(a).includes(b)) kids.get(a).push(b);
        if (!isTask.has(b)) fresh.add(b);
      }
      if (fresh.size) {
        for (const r of await run(`SELECT p.id, p.creator, (${isOpen('$2')}) AS open, ${GRANTED('p', '$3')} AS granted FROM mench.posts p WHERE p.id = ANY($1::bigint[])`, [[...fresh], LIMITS, me.id]))
          if (may(r, me)) opened.add(String(r.id));
        // a task: it references @todo, and not @ViewPerStart (a to-do done again from every start is walked as a step of it)
        const todo = new Set(), per = new Set();
        for (const r of await run(`SELECT DISTINCT post_in, user_in FROM mench.links WHERE user_in = ANY($1::bigint[]) AND post_in = ANY($2::bigint[]) AND user_out IS NULL AND post_out IS NULL`, [[k.todo, k.perStart || k.todo], [...fresh]]))
          (N(r.user_in) === k.todo ? todo : per).add(String(r.post_in));
        for (const f of fresh) isTask.set(f, todo.has(f) && !(k.perStart && per.has(f)));
        // a step that asks to pick, at any level, leads to its choices: they are picked when it is answered, not checked off
        for (const r of await run(`SELECT DISTINCT post_in FROM mench.links WHERE user_in = ANY($1::bigint[]) AND post_in = ANY($2::bigint[]) AND user_out IS NULL AND post_out IS NULL`, [CHOICE_MARKS, [...fresh]])) forms.add(String(r.post_in));
      }
      const next = new Map();
      for (const [root, nodes] of front) {
        const o = own.get(root), on = [];
        for (const n of nodes) for (const c of kids.get(n) || []) {
          if (forms.has(n)) continue;      // a form's choices: the task's own, or those of a step that asks to pick
          const closed = !opened.has(c);
          if (c === root || (closed && !(all && isTask.get(c))) || o.list.includes(c) || o.list.length >= STEPS_MOST) continue;
          o.list.push(c); if (closed) o.shut.add(c);
          if (!o.kids.has(n)) o.kids.set(n, []);
          o.kids.get(n).push(c);
          if (isTask.get(c)) o.tasks.add(c); else on.push(c);
        }
        if (on.length) next.set(root, on);
      }
      front = next;
    }
    return own;
  }
  // The steps of one task as its window lists them: in the author's order, depth first, each with the task it is checked
  // off in (`in`: the nearest task above it). A step that is a task is followed into its own steps, which are checked off
  // in it; a task met again on the way down from itself is listed and not followed again.
  async function walkSteps(run, rootId, me, k) {
    const trees = new Map();
    for (let level = [String(rootId)], depth = 0; level.length && depth < 12 && trees.size < 200; depth++) {
      const next = [];
      for (const [root, own] of await stepsOf(run, level, me, k)) { trees.set(root, own); for (const s of own.tasks) if (!trees.has(s) && !next.includes(s)) next.push(s); }
      level = next.filter(s => !trees.has(s));
    }
    const out = [], onPath = new Set([String(rootId)]);
    const walk = (ctx, node, depth) => {
      const own = trees.get(ctx);
      for (const c of (own && own.kids.get(node)) || []) {
        if (out.length >= STEPS_MOST) return;
        const sub = own.tasks.has(c);
        out.push({ id: c, depth, in: ctx, task: sub });
        if (!sub) walk(ctx, c, depth + 1);
        else if (!onPath.has(c) && trees.has(c)) { onPath.add(c); walk(c, c, depth + 1); onPath.delete(c); }
      }
    };
    walk(String(rootId), String(rootId), 1);
    return out;
  }
  // the state of a step as a task counts it: its own when it is a task, the one it has in this task otherwise
  const stepState = (states, taskId, stepId, sub) => (states.get(sub ? stepId + ':' + stepId : String(taskId) + ':' + stepId) || {}).state || 'Pending';
  // What each of these posts asks when it is a step: id → { inputs: ['file', 'single', ...], required, min }. Only the posts
  // that ask something are in it. A post picks one or several, never both (the first it names), as apps/44328.js reads it.
  async function asksOf(run, postIds, k) {
    const out = new Map();
    if (!postIds.length) return out;
    const marks = [...Object.keys(ASK).map(N), REQUIRED, ...(k.minFiles ? [k.minFiles] : [])];
    for (const r of await run(`SELECT post_in, user_in, value FROM mench.links WHERE post_in = ANY($1::bigint[]) AND user_in = ANY($2::bigint[]) AND type = $3 AND user_out IS NULL AND post_out IS NULL ORDER BY id`, [postIds.map(String), marks, MENTION])) {
      const id = String(r.post_in), u = N(r.user_in), a = out.get(id) || { inputs: [], required: false, min: 0 };
      const kind = ASK[u];
      if (kind && !a.inputs.includes(kind) && !((kind === 'single' || kind === 'multi') && a.inputs.some(x => x === 'single' || x === 'multi'))) a.inputs.push(kind);
      if (u === REQUIRED) a.required = true;
      if (k.minFiles && u === k.minFiles) a.min = Math.max(0, Math.min(50, parseInt(String(r.value || '').trim(), 10) || 0));
      out.set(id, a);
    }
    for (const [id, a] of out) if (!a.inputs.length) out.delete(id);
    return out;
  }
  // The choices of the steps that ask to pick: step id → [{ id, hashtag, title, details, required }], in the author's order.
  // A choice that asks for words (@LongText) wants them written when it is picked, and must have them when it is @Required.
  async function choicesOf(run, stepIds, k) {
    const out = new Map();
    if (!stepIds.length) return out;
    const rows = await run(`SELECT n.post_in, o.id, o.hashtag, o.body FROM mench.links n JOIN mench.posts o ON o.id = n.post_out WHERE n.post_in = ANY($1::bigint[]) AND n.type = $2 AND n.user_in IS NULL AND n.user_out IS NULL AND o.body IS NOT NULL ORDER BY ${ledgerOrder.LEADS('n')}`, [stepIds.map(String), NEXT]);
    const theirs = await asksOf(run, [...new Set(rows.map(r => String(r.id)))], k);
    for (const r of rows) {
      const list = out.get(String(r.post_in)) || [], a = theirs.get(String(r.id));
      if (list.some(o => o.id === String(r.id)) || list.length >= 30) continue;
      list.push({ id: String(r.id), hashtag: r.hashtag, title: String(r.body).split('\n')[0].trim() || r.hashtag, details: !!(a && a.inputs.includes('text')) || undefined, required: !!(a && a.inputs.includes('text') && a.required) || undefined });
      out.set(String(r.post_in), list);
    }
    return out;
  }
  // The answers already given in these tasks: "task:step" → { comment, by, at }, the latest comment on the task that
  // references the step (answer, below, writes it so).
  async function answersOf(run, taskIds, stepIds) {
    const out = new Map();
    if (!taskIds.length || !stepIds.length) return out;
    for (const r of await run(`SELECT c.post_out AS task, s.post_out AS step, p.hashtag, p.creator, p.id FROM mench.links c
        JOIN mench.links s ON s.post_in = c.post_in AND s.type = $4 AND s.user_in IS NULL AND s.user_out IS NULL
        JOIN mench.posts p ON p.id = c.post_in
      WHERE c.post_out = ANY($1::bigint[]) AND c.type = ANY($3::bigint[]) AND c.user_in IS NULL AND c.user_out IS NULL AND s.post_out = ANY($2::bigint[]) ORDER BY p.id`, [taskIds.map(String), stepIds.map(String), ANSWERS, NEXT]))
      out.set(String(r.task) + ':' + String(r.step), { comment: r.hashtag, by: N(r.creator), id: String(r.id) });
    return out;
  }

  // a status that is done: one @CompletedTasks lists (read again with the other users of this app, in ids)
  const DONE_FIRST = ['Finished', 'Cancelled'];
  let DONE = new Set(DONE_FIRST);
  const isClosed = s => DONE.has(s);

  // The live state of each post within each task: "task:post" → { state, link, by }
  async function statesOf(run, taskIds, k) {
    const out = new Map();
    if (taskIds.length) for (const r of await run(`SELECT l.id, l.post_in, l.post_out, l.type, l.user_in, (SELECT c.time FROM mench.chains c WHERE c.id = l.id) AS at FROM mench.links l WHERE l.post_out = ANY($1::bigint[]) AND l.type = ANY($2::bigint[]) AND l.user_out IS NULL ORDER BY l.id`, [taskIds, k.stateIds]))
      out.set(String(r.post_out) + ':' + String(r.post_in), { state: k.stateOf.get(N(r.type)), link: String(r.id), by: N(r.user_in), at: r.at });
    return out;
  }

  /* ---------- time tracked ----------
     Every stretch of time a member spent on a task is a user of its own, written by that member and placed under
     @TimeTracking. What it belongs to is said by links of one type, @TimeTracked: from the stretch at the task, from the
     member to the stretch, and from the task's workspace to the stretch. When it began and when it ended are the values
     of its links under @TimeStarted and @TimeEnded. A stretch with no end yet is running.
     Setting a task to Working is what starts one, for the member who set it; the task leaving Working, whoever moves it,
     ends every stretch running on it. A member has one stretch running at most. A stretch can also be written whole, by
     hand, and taken away again by whoever wrote it (or an administrator): its links are voided, then the user itself. */
  const STRETCH = k => `p.id, p.handle, p.version, p.creator, t.post_in AS task, s.value AS start, e.value AS "end"
      FROM mench.links t JOIN mench.users p ON p.id = t.user_in
      JOIN mench.links s ON s.type = ${INCLUDE} AND s.user_in = ${N(k.time.from)} AND s.user_out = p.id AND s.post_in IS NULL AND s.post_out IS NULL
      LEFT JOIN mench.links e ON e.type = ${INCLUDE} AND e.user_in = ${N(k.time.to)} AND e.user_out = p.id AND e.post_in IS NULL AND e.post_out IS NULL
      WHERE t.type = ${N(k.time.link)} AND t.post_in IS NOT NULL AND t.user_out IS NULL AND t.post_out IS NULL`;
  const secondsOf = (start, end) => { const a = Date.parse(start), b = end ? Date.parse(end) : NaN; return isNaN(a) || isNaN(b) || b < a ? 0 : Math.round((b - a) / 1000); };
  // every stretch on these tasks, oldest first
  const stretchesOf = async (run, k, taskIds) => !k.time || !taskIds.length ? [] : run(`SELECT ${STRETCH(k)} AND t.post_in = ANY($1::bigint[]) ORDER BY p.id`, [taskIds]);
  // the stretches of one member that are still running (one at most, unless something went wrong: all are returned)
  const runningOf = async (run, k, memberId) => !k.time ? [] : run(`SELECT ${STRETCH(k)} AND e.id IS NULL
      AND EXISTS (SELECT 1 FROM mench.links m WHERE m.type = ${N(k.time.link)} AND m.user_in = $1 AND m.user_out = p.id AND m.post_in IS NULL AND m.post_out IS NULL) ORDER BY p.id`, [memberId]);
  // write one: the user, its place under @TimeTracking, whose it is, which workspace, when it began (and ended), and the task
  async function writeStretch(run, site, me, k, task, start, end) {
    const add = async (type, c) => N((await run(`SELECT mench.append($1, $2, $3, p_user_in => $4, p_user_out => $5, p_post_in => $6, p_value => $7) AS id`, [site.id, me.id, type, c.user_in ?? null, c.user_out ?? null, c.post_in ?? null, c.value ?? null]))[0].id);
    const handle = await freeHandle(run, 'Time ' + task.hashtag);
    const id = await add(USER, { value: '@' + handle + '\nfar fa-stopwatch\nTime on #' + task.hashtag });
    let chains = 5;
    await add(INCLUDE, { user_in: k.time.list, user_out: id });
    await add(k.time.link, { user_in: me.id, user_out: id });
    const [ws] = await run(`SELECT r.user_in FROM mench.links r WHERE r.post_in = $1 AND r.type = ANY($2::bigint[]) AND r.user_out IS NULL AND r.post_out IS NULL
        AND EXISTS (SELECT 1 FROM mench.links g WHERE g.type = $3 AND g.user_in = $4 AND g.user_out = r.user_in AND g.post_in IS NULL AND g.post_out IS NULL) ORDER BY ${ledgerOrder.LEADS('r')} LIMIT 1`, [task.id, ASSIGN(), INCLUDE, k.workspace]);
    if (ws) { await add(k.time.link, { user_in: N(ws.user_in), user_out: id }); chains++; }
    await add(INCLUDE, { user_in: k.time.from, user_out: id, value: start });
    if (end) { await add(INCLUDE, { user_in: k.time.to, user_out: id, value: end }); chains++; }
    await add(k.time.link, { user_in: id, post_in: task.id });
    return { handle, chains };
  }
  const endStretch = async (run, site, me, k, stretch, at) => { await run(`SELECT mench.append($1, $2, $3, p_user_in => $4, p_user_out => $5, p_value => $6)`, [site.id, me.id, INCLUDE, k.time.to, stretch.id, at]); return 1; };

  // Who a task is given to: the members it names with =@ or _@ (given.js), and nobody else. A task written before that rule (before
  // @UnassignedTasks was on the ledger) that names nobody with _@ keeps the people it named in any way, as it did.
  //   named: its references that put a user on it; folk: which of those users are members
  const givenTo = (named, postId, folk, k) => {
    const by = types => [...new Set(named.filter(x => types.includes(N(x.type))).map(x => N(x.user_in)).filter(id => folk.has(id)))];
    const admins = by([GRANT]), has = by(given.TYPES()), old = !k.fresh || N(postId) < k.fresh;      // admins: those named _@, who may also change its words
    return { admins, who: has.length || !old ? has : [...new Set(named.map(x => N(x.user_in)).filter(id => folk.has(id)))] };
  };
  // A member's own open tasks, in SQL: `col` is a task's id, `who` the member (Shervin, 22 December 2026, 1:22 pm: "Count only
  // a member's own open tasks in the Calendar link"). The same rules as the list's: given to them (givenTo), its latest state
  // not one of those that are done, and not put away. What asks this is the calendar, for its number and for what it shows.
  // '' until the ledger holds what the app needs.
  async function mineOpen(col, who) {
    const k = await ids(); if (!k) return '';
    const named = (a, types, w) => `EXISTS (SELECT 1 FROM mench.links ${a} WHERE ${a}.post_in = ${col} AND ${a}.type = ANY('{${types.map(N).join(',')}}'::bigint[]) AND ${a}.user_in ${w} AND ${a}.user_out IS NULL AND ${a}.post_out IS NULL)`;
    const folk = `IN (SELECT mb.user_out FROM mench.links mb WHERE mb.type = ${INCLUDE} AND mb.user_in = ANY('{${(await members()).map(N).join(',')}}'::bigint[]) AND mb.user_out IS NOT NULL AND mb.post_in IS NULL AND mb.post_out IS NULL)`;
    const closed = STATES.filter(isClosed).map(s => N(k.state[s]));
    return `(${named('ga', given.TYPES(), '= ' + who)} OR (${col} < ${k.fresh ? N(k.fresh) : 'NULL'} AND ${named('gb', ASSIGN(), '= ' + who)} AND NOT ${named('gc', given.TYPES(), folk)}))
      AND coalesce((SELECT ts.type FROM mench.links ts WHERE ts.post_out = ${col} AND ts.post_in = ${col} AND ts.type = ANY('{${k.stateIds.map(N).join(',')}}'::bigint[]) AND ts.user_out IS NULL ORDER BY ts.id DESC LIMIT 1) <> ALL('{${closed.join(',')}}'::bigint[]), true)
      ${k.archive ? `AND NOT EXISTS (SELECT 1 FROM mench.links tr WHERE tr.type = ${N(k.archive)} AND tr.post_out = ${col} AND tr.post_in = ${col} AND tr.user_out IS NULL)` : ''}`;
  }
  // What each of these may do with a task, from how they stand with it:
  //   state   set its state, check off its steps, track time on it: the people it is given to, and nobody else
  //   set     change when it is due, when it starts, its workspace and its steps: the people it is given to, and its creator
  //   edit    change the post itself: its creator, and the members it names with _@ (its admins)
  //   give    change who it is given to: the people it is given to; while it is given to nobody, its creator and anyone
  //           who has it in front of them (Shervin, 9 December, 10:39 pm: from the user-plus, to themselves or to someone else)
  //   pick    assign it to themselves: anyone who has it in front of them, while it is given to nobody
  // An administrator of the site changes a task that is not private as they change any post, and can give a task away
  // when the people it was given to cannot: that is the one way out of a task nobody can move.
  // A task a connection brought in (its creator is not a member) is kept where it came from: its words, its dates and its
  // workspace are not changed here, since the next import would write them again. It is taken, handed on and moved.
  // A super admin (a holder of the superpower of Ideation) changes who any task they read is given to, a private one included,
  // choosing among the people of its task group (Shervin, 15 December 2026, 9:54 am: "As a super admin in the Tasks app, I
  // @Shervin should be able to edit any and all users assigned to any tasks within the users that are within that task
  // group"). Where that is the only reason they may (group), whoever they add must be one of the group's people.
  const rightsOf = (s, me, sup = false) => { const boss = !!me.admin && !s.priv, own = s.forMe || boss || (!s.who.length && (s.mine || s.circle));
    return { state: s.forMe, set: !s.kept && (s.forMe || s.mine || boss), edit: !s.kept && (s.mine || s.admin || boss), give: own || !!sup, group: !own && !!sup, pick: !s.who.length && (s.circle || boss), shelve: s.forMe || s.mine || boss }; };
  // How one member stands with one task, read inside whatever is being written
  async function standing(run, me, post, k) {
    const refs = await run(`SELECT l.type, l.user_in FROM mench.links l WHERE l.post_in = $1 AND l.user_in IS NOT NULL AND l.user_out IS NULL AND l.post_out IS NULL AND l.type = ANY($2::bigint[])`, [post.id, [...new Set([...ASSIGN(), ...LIMITS])]]);
    const named = refs.filter(r => ASSIGN().includes(N(r.type))), ids = [...new Set(named.map(r => N(r.user_in)))];
    const folk = new Set((await run(`SELECT user_out FROM mench.links WHERE type = $1 AND user_in = ANY($2::bigint[]) AND user_out = ANY($3::bigint[]) AND post_in IS NULL AND post_out IS NULL`, [INCLUDE, await members(), [...ids, N(post.creator)]])).map(r => N(r.user_out)));
    // a workspace it is in, of which this member is one of the people: its maker, a member placed under it, or a follower
    const [near] = ids.length ? await run(`SELECT 1 FROM mench.users w WHERE w.id = ANY($1::bigint[])
        AND EXISTS (SELECT 1 FROM mench.links g WHERE g.type = $2 AND g.user_in = $3 AND g.user_out = w.id AND g.post_in IS NULL AND g.post_out IS NULL)
        AND (w.creator = $4 OR EXISTS (SELECT 1 FROM mench.links m WHERE m.type = ANY($5::bigint[]) AND m.user_in = w.id AND m.user_out = $4 AND m.post_in IS NULL AND m.post_out IS NULL)) LIMIT 1`, [ids, INCLUDE, k.workspace, me.id, [INCLUDE, FOLLOW]]) : [];
    const { who, admins } = givenTo(named, post.id, folk, k), mine = N(post.creator) === me.id;
    const s = { who, forMe: who.includes(me.id), admin: admins.includes(me.id), mine, circle: mine || ids.includes(me.id) || !!near, priv: refs.some(r => LIMITS.includes(N(r.type))), kept: !folk.has(N(post.creator)) };
    return { ...s, may: rightsOf(s, me, await superOf(me)) };
  }

  // What a list of tasks shows: each as a card, with its due date, workspace, people, state and steps done
  async function describe(rows, me, k, spaces) {
    if (!rows.length) return [];
    const sup = await superOf(me);
    const ids = rows.map(r => r.id), cards = new Map((await present(rows)).map(c => [String(c.id), c]));
    const refs = await q(`SELECT l.post_in, l.type, l.user_in, l.value FROM mench.links l WHERE l.post_in = ANY($1::bigint[]) AND l.user_in IS NOT NULL AND l.user_out IS NULL AND l.post_out IS NULL ORDER BY ${ledgerOrder.LEADS('l')}`, [ids]);
    const spent = await stretchesOf(q, k, ids);
    const userIds = [...new Set([...refs.map(r => N(r.user_in)), ...rows.map(r => N(r.creator)), ...spent.map(x => N(x.creator))])];
    const users = new Map((await q(`SELECT id, handle, name, coalesce(cover, '') AS cover FROM mench.users WHERE id = ANY($1::bigint[])`, [userIds])).map(u => [N(u.id), { handle: u.handle, name: u.name || u.handle, cover: u.cover }]));
    const people = new Set((await q(`SELECT user_out FROM mench.links WHERE type = $1 AND user_in = ANY($2::bigint[]) AND user_out = ANY($3::bigint[]) AND post_in IS NULL AND post_out IS NULL`, [INCLUDE, await members(), userIds])).map(r => N(r.user_out)));
    const steps = await stepsOf(q, ids, me, k, true);
    const states = await statesOf(q, [...new Set([...ids.map(String), ...[...steps.values()].flatMap(o => [...o.tasks])])], k);
    // archived: a live @ArchivedTasks link on the task, from whoever put it away (see archive below)
    // (and whether the reader is who put it away: Archived lists those too, whoever they are given to, so that what they
    // archived can be brought back; Shervin, 20 December 2026, 2:16 pm)
    const shelf = k.archive ? await q(`SELECT post_out, bool_or(user_in = $3) AS mine FROM mench.links WHERE type = $1 AND post_out = ANY($2::bigint[]) AND post_in = post_out AND user_out IS NULL GROUP BY post_out`, [k.archive, ids, me ? me.id : 0]) : [];
    const shelved = new Set(shelf.map(r => String(r.post_out))), shelvedMine = new Set(shelf.filter(r => r.mine).map(r => String(r.post_out)));
    const out = [];
    for (const r of rows) {
      const c = cards.get(String(r.id)), own = refs.filter(x => String(x.post_in) === String(r.id)), creator = N(r.creator);
      // a day, with an hour when one was written: the value of the task's link to @DueDate, and to @StartAfter
      const whenOf = async field => {
        const l = field ? own.find(x => N(x.user_in) === field) : null;
        if (!l || !l.value) return '';
        const m = /^(\d{4}-\d{2}-\d{2})(?:[ T](\d{1,2}:\d{2}))?/.exec(String(l.value).trim());
        return m && !isNaN(Date.parse(m[1])) ? m[1] + (m[2] ? ' ' + m[2].padStart(5, '0') : '') : '';
      };
      const due = await whenOf(k.due), start = await whenOf(k.start);
      const named = own.filter(x => ASSIGN().includes(N(x.type)));
      const wsRef = named.find(x => spaces.has(N(x.user_in))), ws = wsRef ? spaces.get(N(wsRef.user_in)) : null;
      // who it is given to: the members it names with _@. Nobody, and it is unassigned
      const { who, admins } = givenTo(named, r.id, people, k);
      const st = states.get(String(r.id) + ':' + String(r.id)), stp = steps.get(String(r.id)) || { list: [], tasks: new Set(), shut: new Set() };
      // its steps: how many are done (a status DONE lists), of all of them
      const stepStates = stp.list.map(s => stepState(states, r.id, s, stp.tasks.has(s))), counted = stepStates.length, done = stepStates.filter(isClosed).length;
      const priv = own.some(x => LIMITS.includes(N(x.type))), near = named.some(x => { const w = spaces.get(N(x.user_in)); return !!w && (w.mine || w.member || w.follows); });
      const stand = { who, forMe: who.includes(me.id), admin: admins.includes(me.id), mine: creator === me.id, circle: creator === me.id || named.some(x => N(x.user_in) === me.id) || near, priv, kept: !people.has(creator) }, can = rightsOf(stand, me, sup);
      // the time spent on it: what is closed, in seconds, and who is on the clock now, since when
      const mineHere = spent.filter(x => String(x.task) === String(r.id)), live = mineHere.filter(x => !x.end);
      const tracked = mineHere.length ? { spent: mineHere.reduce((sum, x) => sum + secondsOf(x.start, x.end), 0),
        live: live.map(x => ({ handle: (users.get(N(x.creator)) || {}).handle || '', since: x.start })), mine: (live.find(x => N(x.creator) === me.id) || {}).start } : undefined;
      out.push({ id: N(r.id), archived: shelved.has(String(r.id)) || undefined, archivedMine: shelvedMine.has(String(r.id)) || undefined, hashtag: r.hashtag, title: c ? c.title : '', author: c ? c.author : { handle: '', name: '' }, time: c ? c.time : null,
        due, start, state: st ? st.state : 'Pending', done: isClosed(st ? st.state : 'Pending') || undefined, stateAt: st ? st.at : undefined, workspace: ws ? { handle: ws.handle, name: ws.name, cover: ws.cover } : null,
        people: who.map(id => users.get(id)).filter(Boolean), private: priv || undefined, tracked,
        steps: counted ? [done, counted] : undefined, hidden: stp.shut.size || undefined, mine: creator === me.id, forMe: stand.forMe || undefined, unassigned: !who.length || undefined,
        // on: sets its state (given to the reader); set: changes its dates, workspace and steps; edit: changes the post; give: changes who it is given to; pick: may assign it to themselves; shelve: puts it away
        on: can.state, set: can.set, edit: can.edit, give: can.give || undefined, giveGroup: can.group || undefined, pick: can.pick || undefined, shelve: can.shelve || undefined });
    }
    return out;
  }

  // The member's tasks: every task that they wrote, that names them, or that is in a workspace of theirs (one they made,
  // follow or are placed under), and that they may open. The newest first; the page sorts them by when they are due.
  // A to-do that references @ViewPerStart and that a post leads to is done within the tasks it is met from, so it is
  // not listed alone: the 63 to-dos of the cleaning template are seen in each cleaning, not 63 times in the list.
  async function list(site, me) {
    if (!me) return { signin: true };
    const k = await ids();
    if (!k) return { preparing: true };
    const spaces = await workspaces(q, me, k), theirs = [...spaces.values()].filter(w => w.mine || w.follows || w.member).map(w => w.id);
    const rows = await q(`SELECT ${CARD}, (${isOpen('$5')}) AS open, ${GRANTED('p', '$2')} AS granted FROM mench.posts p
      WHERE p.id IN (SELECT t.post_in FROM mench.links t WHERE t.user_in = $1 AND t.post_in IS NOT NULL AND t.user_out IS NULL AND t.post_out IS NULL)
        AND (p.creator = $2 OR EXISTS (SELECT 1 FROM mench.links r WHERE r.post_in = p.id AND r.type = ANY($3::bigint[]) AND (r.user_in = $2 OR r.user_in = ANY($4::bigint[])) AND r.user_out IS NULL AND r.post_out IS NULL)
          ${k.archive ? `OR EXISTS (SELECT 1 FROM mench.links a WHERE a.type = ${N(k.archive)} AND a.post_out = p.id AND a.post_in = p.id AND a.user_in = $2 AND a.user_out IS NULL)` : ''})      -- or a task they archived themselves
        ${k.perStart ? `AND NOT (EXISTS (SELECT 1 FROM mench.links v WHERE v.post_in = p.id AND v.user_in = ${N(k.perStart)} AND v.user_out IS NULL AND v.post_out IS NULL)
          AND EXISTS (SELECT 1 FROM mench.links n WHERE n.type = ${NEXT} AND n.post_out = p.id AND n.post_in IS NOT NULL AND n.user_in IS NULL AND n.user_out IS NULL))` : ''}
      ORDER BY p.id DESC LIMIT ${MOST + 1}`, [k.todo, me.id, ASSIGN(), theirs, LIMITS]);
    const kept = rows.slice(0, MOST).filter(r => may(r, me)), tasks = await describe(kept, me, k, spaces);
    // a task that another of these tasks leads to is a step of it: it says which, so the list can show where it belongs
    const at = new Map(kept.map((r, i) => [String(r.id), i]));
    if (kept.length) for (const e of await q(`SELECT post_in, post_out FROM mench.links WHERE type = $1 AND post_in = ANY($2::bigint[]) AND post_out = ANY($2::bigint[]) AND user_in IS NULL AND user_out IS NULL ORDER BY id`, [NEXT, kept.map(r => r.id)])) {
      const child = tasks[at.get(String(e.post_out))], parent = tasks[at.get(String(e.post_in))];
      if (child && parent && child !== parent && !child.under) child.under = { hashtag: parent.hashtag, title: parent.title };
    }
    // the workspaces to filter by: the member's own, and every other one their tasks are in
    const shown = new Set(theirs), onTasks = new Set(tasks.filter(t => t.workspace).map(t => t.workspace.handle.toLowerCase()));
    // in the order of @workspace's followers on the ledger (Shervin, 13 December 2026: a menu is in the order of the followers
    // of its user, and re-sorting them re-sorts it): numbered by hand first, then the newest first
    const left = ledgerOrder.under([...spaces.values()].filter(w => shown.has(w.id) || onTasks.has(w.handle.toLowerCase())).map(w => ({ ...w, id: w.link, project: w.id })))
      .map(w => ({ ...w, id: w.project }));
    // who is in each: the members placed under it. They are offered when a task of it is given to someone.
    const members = new Map();
    const made = left.map(w => w.id);
    if (made.length) for (const r of await q(`SELECT m.user_in, u.handle, u.name, coalesce(u.cover, '') AS cover FROM mench.links m JOIN mench.users u ON u.id = m.user_out
        WHERE m.type = $1 AND m.user_in = ANY($2::bigint[]) AND m.post_in IS NULL AND m.post_out IS NULL ORDER BY m.id`, [INCLUDE, made])) {
      const key = N(r.user_in); if (!members.has(key)) members.set(key, []);
      members.get(key).push({ handle: r.handle, name: r.name || r.handle, cover: r.cover });
    }
    // a workspace put away: an @ArchivedTasks link to it from its maker (or an administrator)
    const shelvedWs = new Set(k.archive && made.length ? (await q(`SELECT DISTINCT user_out FROM mench.links WHERE type = $1 AND user_out = ANY($2::bigint[]) AND user_in IS NOT NULL AND post_in IS NULL AND post_out IS NULL`, [k.archive, made])).map(r => N(r.user_out)) : []);
    return { tasks, more: rows.length > MOST || undefined,
      workspaces: left.map(w => ({ handle: w.handle, name: w.name, cover: w.cover, mine: w.mine || undefined, follows: w.follows || undefined, member: w.member || undefined, archived: shelvedWs.has(w.id) || undefined,
        members: members.get(w.id) || [] })) };
  }

  // The tasks that name any of these users, newest first, as the list describes them, and only those the reader may read:
  // the People app shows a person a PMS brought in with the tasks its own connection gave them (Shervin, 9 December, 9:35 pm)
  async function naming(me, users, most = 60) {
    const k = await ids();
    if (!k || !me || !users.length) return [];
    const spaces = await workspaces(q, me, k);
    const rows = await q(`SELECT ${CARD}, (${isOpen('$3')}) AS open, ${GRANTED('p', '$4')} AS granted FROM mench.posts p
      WHERE p.id IN (SELECT r.post_in FROM mench.links r WHERE r.user_in = ANY($1::bigint[]) AND r.post_in IS NOT NULL AND r.user_out IS NULL AND r.post_out IS NULL)
        AND EXISTS (SELECT 1 FROM mench.links t WHERE t.post_in = p.id AND t.user_in = $2 AND t.user_out IS NULL AND t.post_out IS NULL)
      ORDER BY p.id DESC LIMIT ${Math.max(1, Math.min(200, N(most) || 60))}`, [users.map(N), k.todo, LIMITS, me.id]);
    return describe(rows.filter(r => may(r, me)), me, k, spaces);
  }

  /* Task Mapper (Shervin, 15 December 2026, 7:39 am; apps/7691979.js): the tasks that reference any of these users (the
     reservations a checkout cleaning references), and the tasks due from `from` to `to` that reference any of `near` (the
     task groups and listings a cleaning made by hand or imported names), read lightly: no steps, no time tracked. Each with
     when it was written, its state with who set it and when, when it starts and is due, the day it was first due (a task
     the checkout sync moved was due another day before), the members it is given to, and the users it references. Only
     those the reader may read are described; the others are given as the users they reference alone, with no hashtag. */
  async function mapped(me, { refs = [], near = [], from = '', to = '' } = {}) {
    const k = await ids();
    if (!k || !me) return { tasks: [], hidden: [] };
    const R = [...new Set(refs.map(N).filter(Boolean))], G = [...new Set(near.map(N).filter(Boolean))], dayRe = /^\d{4}-\d{2}-\d{2}$/;
    const pick = `SELECT ${CARD}, (${isOpen('$3')}) AS open, ${GRANTED('p', '$4')} AS granted FROM mench.posts p
      WHERE p.body IS NOT NULL AND p.id IN (SELECT r.post_in FROM mench.links r WHERE r.user_in = ANY($1::bigint[]) AND r.post_in IS NOT NULL AND r.user_out IS NULL AND r.post_out IS NULL)
        AND EXISTS (SELECT 1 FROM mench.links t WHERE t.post_in = p.id AND t.user_in = $2 AND t.user_out IS NULL AND t.post_out IS NULL)`;
    const byRef = R.length ? await q(pick + ` ORDER BY p.id DESC LIMIT 3000`, [R, k.todo, LIMITS, me.id]) : [];
    const byDay = G.length && dayRe.test(from) && dayRe.test(to) ? await q(pick + ` AND EXISTS (SELECT 1 FROM mench.links d WHERE d.post_in = p.id AND d.user_in = $5 AND d.user_out IS NULL AND d.post_out IS NULL AND left(trim(d.value), 10) BETWEEN $6 AND $7)
      ORDER BY p.id DESC LIMIT 2000`, [G, k.todo, LIMITS, me.id, k.due, from, to]) : [];
    const rows = [...new Map([...byRef, ...byDay].map(r => [String(r.id), r])).values()];
    if (!rows.length) return { tasks: [], hidden: [] };
    const ids$ = rows.map(r => r.id);
    const refsAll = await q(`SELECT l.post_in, l.type, l.user_in, l.value FROM mench.links l WHERE l.post_in = ANY($1::bigint[]) AND l.user_in IS NOT NULL AND l.user_out IS NULL AND l.post_out IS NULL ORDER BY l.id`, [ids$]);
    const refsOf = new Map(); for (const l of refsAll) { const key = String(l.post_in); if (!refsOf.has(key)) refsOf.set(key, []); refsOf.get(key).push(l); }
    const shown = rows.filter(r => may(r, me)), hidden = rows.filter(r => !may(r, me)).map(r => ({ refs: [...new Set((refsOf.get(String(r.id)) || []).map(l => N(l.user_in)))] }));
    if (!shown.length) return { tasks: [], hidden };
    const sIds = shown.map(r => r.id), cards = new Map((await present(shown)).map(c => [String(c.id), c]));
    const states = await statesOf(q, sIds.map(String), k);
    // the day each was first due: the oldest link to @DueDate the ledger holds for it, a voided one included
    const firstDue = new Map();
    for (const c of await q(`SELECT c.post_in, c.value FROM mench.chains c WHERE c.post_in = ANY($1::bigint[]) AND c.user_in = $2 AND c.user_out IS NULL AND c.post_out IS NULL AND c.value IS NOT NULL ORDER BY c.id`, [sIds, k.due]))
      if (!firstDue.has(String(c.post_in))) firstDue.set(String(c.post_in), String(c.value).trim());
    const userIds = [...new Set([...refsAll.map(l => N(l.user_in)), ...shown.map(r => N(r.creator)), ...[...states.values()].map(s => N(s.by))])].filter(Boolean);
    const users = new Map((await q(`SELECT id, handle, coalesce(nullif(name, ''), handle) AS name FROM mench.users WHERE id = ANY($1::bigint[])`, [userIds])).map(u => [N(u.id), { handle: u.handle, name: u.name }]));
    const folk = new Set((await q(`SELECT user_out FROM mench.links WHERE type = $1 AND user_in = ANY($2::bigint[]) AND user_out = ANY($3::bigint[]) AND post_in IS NULL AND post_out IS NULL`, [INCLUDE, await members(), userIds])).map(r => N(r.user_out)));
    const when = v => { const m = /^(\d{4}-\d{2}-\d{2})(?:[ T](\d{1,2}:\d{2}))?/.exec(String(v || '').trim()); return m ? m[1] + (m[2] ? ' ' + m[2].padStart(5, '0') : '') : ''; };
    const tasks = shown.map(r => {
      const c = cards.get(String(r.id)) || {}, own = refsOf.get(String(r.id)) || [], st = states.get(String(r.id) + ':' + String(r.id));
      const valueOf = field => { const l = field ? own.find(x => N(x.user_in) === N(field)) : null; return l ? when(l.value) : ''; };
      const { who } = givenTo(own.filter(x => ASSIGN().includes(N(x.type))), r.id, folk, k);
      return { id: N(r.id), hashtag: r.hashtag, title: c.title || '', text: String(c.text || ''), time: c.time || null, author: users.get(N(r.creator)) || null,
        due: valueOf(k.due), start: valueOf(k.start), firstDue: when(firstDue.get(String(r.id))), state: st ? st.state : 'Pending', closed: isClosed(st ? st.state : 'Pending'),
        stateAt: st ? st.at : null, stateBy: st ? users.get(N(st.by)) || null : null, people: who.map(id => users.get(id)).filter(Boolean), refs: [...new Set(own.map(x => N(x.user_in)))] };
    });
    return { tasks, hidden };
  }

  // One task, whole: its words, its steps with who checked each off and when, its comments, and its history
  async function one(site, me, wanted) {
    if (!me) return { signin: true };
    const k = await ids();
    if (!k) return { preparing: true };
    const [row] = await q(`SELECT ${CARD}, (${isOpen('$2')}) AS open, ${GRANTED('p', '$3')} AS granted FROM mench.posts p WHERE lower(p.hashtag) = lower($1)`, [tag(wanted), LIMITS, me.id]);
    if (!row) return null;
    if (!may(row, me)) return { hashtag: row.hashtag, locked: true };
    const isTask = (await q(`SELECT 1 FROM mench.links WHERE post_in = $1 AND user_in = $2 AND user_out IS NULL AND post_out IS NULL LIMIT 1`, [row.id, k.todo])).length > 0;
    const spaces = await workspaces(q, me, k);
    const [t] = await describe([row], me, k, spaces);
    const [card] = await present([row]);
    // the steps: the tree the task leads to, in its author's order. A step that is a task carries what a task carries
    // (its own state, when it is due, how far its own steps are), and its steps follow under it.
    const nest = await walkSteps(q, row.id, me, k), stepIds = [...new Set(nest.map(x => x.id))];
    const stepRows = stepIds.length ? await q(`SELECT ${CARD}, (${isOpen('$2')}) AS open, ${GRANTED('p', '$3')} AS granted FROM mench.posts p WHERE p.id = ANY($1::bigint[])`, [stepIds, LIMITS, me.id]) : [];
    const stepCards = new Map((await present(stepRows)).map(c => [String(c.id), c]));
    const subIds = new Set(nest.filter(x => x.task).map(x => x.id)), subRows = stepRows.filter(r => subIds.has(String(r.id)));
    const subs = new Map((await describe(subRows, me, k, spaces)).map((d, i) => [String(subRows[i].id), d]));
    const states = await statesOf(q, [...new Set([String(row.id), ...nest.map(x => x.in), ...subIds])], k);
    const who = new Map((await q(`SELECT id, handle, name, coalesce(cover, '') AS cover FROM mench.users WHERE id = ANY($1::bigint[])`, [[...new Set([...states.values()].map(x => x.by))]]))
      .map(u => [N(u.id), { handle: u.handle, name: u.name || u.handle, cover: u.cover }]));
    const tagOf = id => id === String(row.id) ? row.hashtag : (stepCards.get(id) || {}).hashtag || '', onOf = id => id === String(row.id) ? t.on : !!(subs.get(id) || {}).on;
    const terms = await termsList().catch(() => []);
    const stepsList = nest.map(x => {
      const c = stepCards.get(x.id), d = x.task ? subs.get(x.id) : null, l = states.get(x.task ? x.id + ':' + x.id : x.in + ':' + x.id);
      return !c ? null : { hashtag: c.hashtag, title: c.title, depth: x.depth, in: tagOf(x.in), task: x.task || undefined, may: (x.task ? !!(d && d.on) : onOf(x.in)) || undefined,
        state: l ? l.state : 'Pending', by: l ? who.get(l.by) : undefined, at: l ? l.at : undefined,
        due: d && d.due ? d.due : undefined, steps: d ? d.steps : undefined, clock: d && d.tracked && d.tracked.live.length ? { mine: !!d.tracked.mine } : undefined,
        terms: termsIn(terms, c.text),
        // its own words, photos and videos, shown in the checklist itself (Shervin, 14 December 2026, 3:05 pm: "show the entire
        // step right there without them having to go further down")
        text: c.text || '', known: c.known, files: c.files && c.files.length ? c.files : undefined };
    }).filter(Boolean);
    // what a step asks, answered right here in the task (answer, below): its forms, its choices, and the answer given in
    // the task it is in, if one was
    const plainIds = nest.filter(x => !x.task).map(x => x.id), asks = await asksOf(q, plainIds, k);
    if (asks.size) {
      const choices = await choicesOf(q, [...asks].filter(([, a]) => a.inputs.includes('single') || a.inputs.includes('multi')).map(([id]) => id), k);
      const given = await answersOf(q, [...new Set(nest.filter(x => asks.has(x.id)).map(x => x.in))], [...asks.keys()]);
      const authors = new Map((await q(`SELECT id, handle, name, coalesce(cover, '') AS cover FROM mench.users WHERE id = ANY($1::bigint[])`, [[...new Set([...given.values()].map(g => g.by))]]))
        .map(u => [N(u.id), { handle: u.handle, name: u.name || u.handle, cover: u.cover }]));
      const byTag = new Map(stepRows.map(r => [String(r.hashtag).toLowerCase(), String(r.id)]));
      const minH = k.minFiles && [...asks.values()].some(a => a.min) ? ((await q(`SELECT handle FROM mench.users WHERE id = $1`, [k.minFiles]))[0] || {}).handle : '';
      for (const e of stepsList) {
        const id = byTag.get(String(e.hashtag).toLowerCase()), a = id && asks.get(id), x = a && nest.find(n => n.id === id && tagOf(n.in) === e.in);
        if (!a || !x) continue;
        const g = given.get(String(x.in) + ':' + id);
        if (a.min && minH) e.text = e.text.split('\n').filter(l => !new RegExp('^\\s*@' + minH + '(\\s+\\d+)?\\s*$', 'i').test(l)).join('\n');      // how many photos: the form under it says so
        e.ask = { inputs: a.inputs, required: a.required || undefined, min: a.min || undefined,
          options: (choices.get(id) || []).map(o => ({ hashtag: o.hashtag, title: o.title, details: o.details, required: o.required })),
          answer: g ? { comment: g.comment, by: authors.get(g.by) } : undefined };
      }
    }
    const own = states.get(String(row.id) + ':' + String(row.id));
    // the tasks it is a step of: every task that leads straight to it and that this member may open
    const ups = await q(`SELECT ${CARD}, (${isOpen('$2')}) AS open, ${GRANTED('p', '$3')} AS granted FROM mench.posts p
      WHERE p.id IN (SELECT l.post_in FROM mench.links l WHERE l.type = $4 AND l.post_out = $1 AND l.post_in IS NOT NULL AND l.user_in IS NULL AND l.user_out IS NULL)
        AND EXISTS (SELECT 1 FROM mench.links d WHERE d.post_in = p.id AND d.user_in = $5 AND d.user_out IS NULL AND d.post_out IS NULL) ORDER BY p.id LIMIT 20`, [row.id, LIMITS, me.id, NEXT, k.todo]);
    const parents = (await present(ups.filter(r => may(r, me)))).map(c => ({ hashtag: c.hashtag, title: c.title }));
    // the comments: every post that answers it and that this member may open, oldest first
    const ans = await q(`SELECT ${CARD}, (${isOpen('$2')}) AS open, ${GRANTED('p', '$3')} AS granted FROM mench.posts p
      WHERE p.id IN (SELECT l.post_in FROM mench.links l WHERE l.post_out = $1 AND l.type = ANY($4::bigint[]) AND l.user_in IS NULL AND l.user_out IS NULL)
      ORDER BY p.id LIMIT 300`, [row.id, LIMITS, me.id, ANSWERS]);
    const comments = (await present(ans.filter(r => may(r, me)))).map(c => ({ hashtag: c.hashtag, title: c.title, text: c.text, known: c.known, files: c.files, author: c.author, time: c.time }));
    // the time spent on it, stretch by stretch, the newest first
    const stretches = await stretchesOf(q, k, [row.id]);
    const trackers = new Map((await q(`SELECT id, handle, name, coalesce(cover, '') AS cover FROM mench.users WHERE id = ANY($1::bigint[])`, [[...new Set(stretches.map(x => N(x.creator)))]]))
      .map(u => [N(u.id), { handle: u.handle, name: u.name || u.handle, cover: u.cover }]));
    const entries = stretches.map(x => ({ entry: x.handle, by: trackers.get(N(x.creator)) || { handle: '', name: '' }, start: x.start, end: x.end || undefined, seconds: secondsOf(x.start, x.end),
      mine: N(x.creator) === me.id || undefined, may: N(x.creator) === me.id || !!me.admin || undefined })).reverse();
    // and the time on the tasks among its steps, all the way down: what a task took with everything under it
    const below = await stretchesOf(q, k, [...subIds]);
    const stepsTime = below.length ? { spent: below.reduce((sum, x) => sum + secondsOf(x.start, x.end), 0), since: below.filter(x => !x.end).map(x => x.start) } : undefined;
    // a task that is a form: its choices in their order, and the one(s) this member picked
    let form;
    const marks = (await q(`SELECT user_in FROM mench.links WHERE user_in = ANY($1::bigint[]) AND post_in = $2 AND user_out IS NULL AND post_out IS NULL`, [CHOICE_MARKS, row.id])).map(r => N(r.user_in));
    if (marks.length) {
      const opts = await q(`SELECT o.id, o.hashtag, o.body FROM mench.links n JOIN mench.posts o ON o.id = n.post_out WHERE n.post_in = $1 AND n.type = $2 AND n.user_in IS NULL AND n.user_out IS NULL ORDER BY ${ledgerOrder.LEADS('n')} LIMIT 20`, [row.id, NEXT]);
      const picked = new Set(opts.length ? (await q(`SELECT post_out FROM mench.links WHERE type = $1 AND user_in = $2 AND post_in = $3 AND post_out = ANY($4::bigint[])`, [CHOOSE, me.id, row.id, opts.map(o => o.id)])).map(r => String(r.post_out)) : []);
      const byAll = opts.length ? await q(`SELECT l.post_out, u.handle FROM mench.links l JOIN mench.users u ON u.id = l.user_in WHERE l.type = $1 AND l.post_in = $2 AND l.post_out = ANY($3::bigint[]) ORDER BY l.id`, [CHOOSE, row.id, opts.map(o => o.id)]) : [];
      if (opts.length) form = { multi: marks.includes(7231) && !marks.includes(6684), options: opts.map(o => ({ hashtag: o.hashtag, title: String(o.body || '').split('\n')[0].trim() || o.hashtag, picked: picked.has(String(o.id)) || undefined,
        by: byAll.filter(b => String(b.post_out) === String(o.id)).map(b => b.handle) })) };
    }
    // a super admin who changes who it is given to as one: the people of its task group, to choose among
    const groupPeople = t.giveGroup && t.workspace ? await q(`SELECT u.handle, coalesce(u.name, u.handle) AS name, coalesce(u.cover, '') AS cover FROM mench.users w JOIN mench.users u
        ON u.id = w.creator OR u.id IN (SELECT m.user_out FROM mench.links m WHERE m.type = $2 AND m.user_in = w.id AND m.post_in IS NULL AND m.post_out IS NULL)
      WHERE lower(w.handle) = lower($1) ORDER BY u.id`, [t.workspace.handle, INCLUDE]).catch(() => []) : undefined;
    return { ...t, groupPeople, isTask, form, text: card.text, known: card.known, files: card.files, may: { state: t.on, set: t.set, edit: t.edit, give: !!t.give, giveGroup: !!t.giveGroup, pick: !!t.pick, time: t.on && !!k.time }, entries, stepsTime,
      stateBy: own ? who.get(own.by) : undefined, stateAt: own ? own.at : undefined, parents: parents.length ? parents : undefined,
      progress: t.steps, steps: stepsList, terms: termsIn(terms, card.text), comments, history: await historyOf(row, me, k, stepsList, comments, [...subIds]) };
  }

  // What happened to a task, the newest first: written, changed, each state set on it or on a step, each comment
  async function historyOf(row, me, k, steps, comments, subIds = []) {
    const rows = await q(`(SELECT c.id, c.time, c.creator, c.type, c.post_in, c.post_out FROM mench.chains c WHERE c.post_in = $1 AND c.type = $2 AND c.user_in IS NULL AND c.post_out IS NULL)
      UNION ALL (SELECT c.id, c.time, c.creator, c.type, c.post_in, c.post_out FROM mench.chains c WHERE c.post_out = $1 AND c.type = ANY($3::bigint[]))
      UNION ALL (SELECT c.id, c.time, c.creator, c.type, c.post_in, c.post_out FROM mench.chains c WHERE c.post_out = ANY($4::bigint[]) AND c.post_in = c.post_out AND c.type = ANY($5::bigint[]))
      ORDER BY id LIMIT 600`, [row.id, POST, [...k.stateIds, ...ANSWERS], subIds, k.stateIds]);
    const people = new Map((await q(`SELECT id, handle, name, coalesce(cover, '') AS cover FROM mench.users WHERE id = ANY($1::bigint[])`, [[...new Set(rows.map(r => N(r.creator)))]]))
      .map(u => [N(u.id), { handle: u.handle, name: u.name || u.handle, cover: u.cover }]));
    const stepOf = new Map(steps.map(s => [s.hashtag.toLowerCase(), s])), said = new Set(comments.map(c => c.hashtag.toLowerCase()));
    const tags = new Map((await q(`SELECT id, hashtag FROM mench.posts WHERE id = ANY($1::bigint[])`, [[...new Set(rows.map(r => String(r.post_in)))]])).map(p => [String(p.id), p.hashtag]));
    let versions = 0;
    const out = [];
    for (const r of rows) {
      const by = people.get(N(r.creator)) || { handle: '', name: '' }, type = N(r.type), at = String(r.post_in), h = tags.get(at) || '';
      if (type === POST) { out.push({ what: versions++ ? 'edited' : 'created', by, time: r.time }); continue; }
      if (k.stateOf.has(type)) {
        if (at === String(row.id)) { out.push({ what: 'state', state: k.stateOf.get(type), by, time: r.time }); continue; }
        const s = stepOf.get(h.toLowerCase());
        if (s) out.push({ what: 'step', state: k.stateOf.get(type), step: { hashtag: s.hashtag, title: s.title }, by, time: r.time });
        continue;                                                   // a step this member may not open, or no longer a step: left out
      }
      if (said.has(h.toLowerCase())) out.push({ what: 'comment', comment: h, by, time: r.time });
    }
    return out.reverse().slice(0, 300);
  }

  // What is said to someone who may not do what only the people a task is given to do: who has it, or that nobody does
  async function notYours(run, s, what) {
    if (!s.who.length) return new Refuse(s.may.pick ? Sx('SayNobodyHasTakenThisTaskYetAssignItToYourselfF7k2m', "Nobody has taken this task yet. Assign it to yourself first, then {}", what) : Sx('SayNobodyHasTakenThisTaskYetAndOnlyThePeopleItI45cx', "Nobody has taken this task yet, and only the people it is given to {}", what));
    const names = (await run(`SELECT handle FROM mench.users WHERE id = ANY($1::bigint[]) ORDER BY id`, [s.who.slice(0, 3)])).map(u => '@' + u.handle).join(', ');
    return new Refuse(Sx('SayThisTaskIsGivenToOnlyThePeopleItIsGivenTo9ip3', "This task is given to {}. Only the people it is given to {}", names + (s.who.length > 3 ? ', …' : ''), what));
  }

  // What is above a step follows it: see setState. `start` is the task the step was checked in (the step itself when it is
  // a task), `node` the post that moved, `closing` whether it was closed (Finished or Cancelled) or opened again.
  //   ctx.write(at, state, inTask)  writes a state as this member and says whether anything was written
  //   ctx.standing(post)            how this member stands with a task: whether they may set its state
  //   ctx.moved                     filled with what moved by itself: closed, opened (post ids) and tasks (task ids)
  async function follow(ctx, start, node, closing) {
    const { run, k } = ctx, trees = new Map(), seen = new Set();
    let writes = 0;
    // a task's tree, read once: its steps as stepsOf reads them (every step that is a task counts), and each step's parent
    const treeOf = async id => {
      if (!trees.has(id)) {
        const own = (await stepsOf(run, [id], ctx.me, k, true)).get(id), up = new Map();
        for (const [p, cs] of own.kids) for (const c of cs) if (!up.has(c)) up.set(c, p);
        trees.set(id, { own, up });
      }
      return trees.get(id);
    };
    const statesIn = (S, tree, ids) => statesOf(run, [S, ...ids.filter(c => tree.own.tasks.has(c))], k);
    const set = async (at, state, inTask) => {
      if (writes >= 400) return false;                               // a tree this deep is left as far as it got
      const done = await ctx.write({ id: at }, state, { id: inTask });
      if (done) { writes++; (state === 'Pending' ? ctx.moved.opened : ctx.moved.closed).push(at); if (at === inTask) ctx.moved.tasks.add(at); }
      return done;
    };
    // the tasks this task is a step of: a task that leads to it, straight or through steps that are not tasks themselves,
    // and that this member may set the state of. Read upward level by level; the walk stops at a task, since what is
    // above that task sees it as the step, not this one.
    const above = async T => {
      const out = [], met = new Set([T]);
      for (let front = [T], d = 0; front.length && d < 12 && met.size < 300; d++) {
        const ups = await run(`SELECT DISTINCT p.id, p.creator,
            EXISTS (SELECT 1 FROM mench.links t WHERE t.post_in = p.id AND t.user_in = $3 AND t.user_out IS NULL AND t.post_out IS NULL) AS todo,
            EXISTS (SELECT 1 FROM mench.links v WHERE v.post_in = p.id AND v.user_in = $4 AND v.user_out IS NULL AND v.post_out IS NULL) AS per
          FROM mench.links l JOIN mench.posts p ON p.id = l.post_in WHERE l.type = $2 AND l.post_out = ANY($1::bigint[]) AND l.user_in IS NULL AND l.user_out IS NULL LIMIT 300`, [front, NEXT, k.todo, k.perStart || 0]);
        front = [];
        for (const p of ups) {
          const id = String(p.id); if (met.has(id)) continue; met.add(id);
          if (!p.todo || p.per) { front.push(id); continue; }          // a plain step, or a to-do done per start: what leads to it is looked at
          const tree = await treeOf(id);
          if (tree.own.tasks.has(T) && (await ctx.standing(p)).may.state) out.push(id);
        }
      }
      return out;
    };
    const perStart = async id => !!k.perStart && (await run(`SELECT 1 FROM mench.links WHERE post_in = $1 AND user_in = $2 AND user_out IS NULL AND post_out IS NULL LIMIT 1`, [id, k.perStart])).length > 0;
    // closing: from `n` up to the start S, each step whose steps are all closed is Finished; then S once all of its are
    async function close(S, n) {
      const tree = await treeOf(S);
      for (let at = n; at !== S;) {
        const p = tree.up.get(at); if (!p) return;
        if (p === S) break;
        const kids = tree.own.kids.get(p) || [], all = await statesIn(S, tree, kids);
        if (kids.some(c => !isClosed(stepState(all, S, c, tree.own.tasks.has(c))))) return;
        if (!isClosed(stepState(all, S, p, false))) await set(p, 'Finished', S);      // one closed already stays as it is
        at = p;
      }
      const all = await statesIn(S, tree, tree.own.list), own = stepState(all, S, S, true);
      if (!tree.own.list.length || isClosed(own) || tree.own.list.some(c => !isClosed(stepState(all, S, c, tree.own.tasks.has(c))))) return;
      if (await set(S, 'Finished', S)) await upward(S, true);
    }
    // opening: every Finished step above `n` in S goes back to Pending, then S, and the tasks above it
    async function open(S, n) {
      const tree = await treeOf(S);
      for (let p = tree.up.get(n); p && p !== S; p = tree.up.get(p)) {
        const all = await statesIn(S, tree, [p]);
        if (stepState(all, S, p, false) === 'Finished') await set(p, 'Pending', S);
      }
      const all = await statesIn(S, tree, []);
      if (stepState(all, S, S, true) === 'Finished' && await set(S, 'Pending', S)) await upward(S, false);
    }
    // from a task to the tasks it is a step of. A to-do done again from every start has no tasks above it: in each start it
    // is a step, checked there
    async function upward(T, closing) {
      if (seen.has(T + ':' + closing) || seen.size > 60 || await perStart(T)) return;
      seen.add(T + ':' + closing);
      for (const P of await above(T)) await (closing ? close(P, T) : open(P, T));
    }
    const S = String(start.id), n = String(node.id);
    if (n === S) await upward(S, closing);
    else await (closing ? close(S, n) : open(S, n));
  }

  // Set the state of a task, or of one of its steps (body: task, step?, state). Each change is written by this member.
  // Only the people a task is given to set its state and check off its steps: not its creator, not the rest of its
  // workspace. A task nobody has taken is taken first.
  //
  // A task is finished after its steps. Setting it to Finished while one of its steps is still Pending or Working is
  // answered with `open` (how many) and nothing is written. A step that is a task counts whether or not this member may
  // open it: every task on the checklist is done before the task is. A step that is itself a task has the one state it has as a
  // task: setting it as a step sets the task it is, for whoever is on that task.
  //
  // What is above a step follows it (Shervin, 10 December: the member works on the last level of the tree, and the rest
  // completes by itself). Once everything under a step is Finished or Cancelled, the step is Finished in the same task,
  // then the step above it, and once every step of the task is closed the task itself is Finished, and so on up through
  // the tasks it is a step of. A check taken back takes every Finished step and task above it back to Pending. A task
  // above is moved only for a member who may set its state; each move is a chain of its own, written by this member.
  // The answer lists what moved by itself: `closed` and `opened`, by hashtag.
  //
  // The clock follows the task's own state. A member who sets a task to Working starts a stretch of their time on it,
  // and nothing else starts one. A task that leaves Working, whoever moved it, ends every stretch running on it. A member
  // is on one clock at a time: setting a second task to Working is answered with `busy` and the task they are on, and
  // nothing is written, until they say `switch`: then that stretch ends, its task goes back to Pending (unless someone
  // else is still on its clock), and this one starts.
  async function setState(site, me, body) {
    if (!me) throw new Refuse(Sx('SaySignInFirst', "Sign in first"));
    if (!allowed('set', me.id, 900)) throw new Say(Sx('SayThatIsALotOfChangesInOneHourTryAgainALittleL74kj', "That is a lot of changes in one hour. Try again a little later"));
    const k = await ready();
    const want = STATES.find(s => s.toLowerCase() === String(body.state || '').toLowerCase());
    if (!want) throw new Say(Sx('SayChoosePendingWorkingFinishedOrCancelled2lfc', "Choose Pending, Working, Finished or Cancelled"));
    const client = await pool.connect(), run = async (sql, args) => (await client.query(sql, args)).rows;
    const find = async h => (await run(`SELECT p.id, p.hashtag, p.creator, (${isOpen('$2')}) AS open, ${GRANTED('p', '$3')} AS granted FROM mench.posts p WHERE lower(p.hashtag) = lower($1)`, [tag(h), LIMITS, me.id]))[0];
    try {
      await client.query('BEGIN');
      await client.query('SELECT pg_advisory_xact_lock(64167)');
      let task = await find(body.task);
      if (!task) throw new Say(Sx('SayThatTaskNoLongerExists', "That task no longer exists"));
      if (!may(task, me)) throw new Refuse(Sx('SayThatTaskIsNotOpenToYou', "That task is not open to you"));
      if (!(await run(`SELECT 1 FROM mench.links WHERE post_in = $1 AND user_in = $2 AND user_out IS NULL AND post_out IS NULL LIMIT 1`, [task.id, k.todo])).length) throw new Say(Sx('SayIsNotATaskItDoesNotReferenceTodo55wl', "#{} is not a task: it does not reference @todo", task.hashtag));
      let node = task;
      if (body.step && tag(body.step).toLowerCase() !== task.hashtag.toLowerCase()) {
        node = await find(body.step);
        const own = (await stepsOf(run, [task.id], me, k)).get(String(task.id));
        if (!node || !own.list.includes(String(node.id))) throw new Say(Sx('SayThatIsNotAStepOfThisTask', "That is not a step of this task"));
        if (own.tasks.has(String(node.id))) task = node;            // a step that is a task: its state is its own, wherever it is a step
        // a step that leads to steps of its own (an area of a cleaning and its items) is checked off after them, as a task is
        // after its steps (Shervin, 10 December): its items first, then the area, then the task
        else if (want === 'Finished') {
          const under = own.kids.get(String(node.id)) || [];
          const all = under.length ? await statesOf(run, [String(task.id), ...under.filter(c => own.tasks.has(c))], k) : null;
          const left = under.filter(c => !isClosed(stepState(all, task.id, c, own.tasks.has(c)))).length;
          if (left) {
            await client.query('ROLLBACK');
            return { ok: false, open: left, step: node.hashtag, error: left === 1 ? Sx('SayOneItemUnderItIsNotDoneYetSetItToFinishedFir4sxc', "One item under it is not done yet. Set it to Finished first") : Sx('SayItemsUnderItAreNotDoneYetSetThemToFinishedFi4fi8', "{} items under it are not done yet. Set them to Finished first", left) };
          }
        }
      }
      // a step that asks something (photos, a choice, words) is checked off by answering it, in this task (answer, below)
      if (node !== task && want === 'Finished' && (await asksOf(run, [String(node.id)], k)).size && !(await answersOf(run, [String(task.id)], [String(node.id)])).size) {
        await client.query('ROLLBACK');
        return { ok: false, ask: node.hashtag, error: Sx('SayThisStepAsksForAnAnswerAnswerItHereAndItIsCh7o3q', "This step asks for an answer: answer it here, and it is checked once it is sent") };
      }
      const stand = await standing(run, me, task, k);
      if (!stand.may.state) throw await notYours(run, stand, Sx('SayChangeItsStatus7oi6', "change its status"));
      // finished after its steps: each of them Finished, or Cancelled and so out of the way
      if (node === task && want === 'Finished') {
        const own = (await stepsOf(run, [task.id], me, k, true)).get(String(task.id));
        const all = own.list.length ? await statesOf(run, [String(task.id), ...own.tasks], k) : null;
        const open = own.list.filter(id => !isClosed(stepState(all, task.id, id, own.tasks.has(id)))), left = open.length, unseen = open.filter(id => own.shut.has(id)).length;
        if (left) {
          await client.query('ROLLBACK');
          return { ok: false, open: left, hidden: unseen || undefined, hashtag: task.hashtag, error: (left === 1 ? Sx('SayOneOfItsStepsIsStillOpenATaskIsFinishedAfter6fup', "One of its steps is still open. A task is finished after its steps") : Sx('SayOfItsStepsAreStillOpenATaskIsFinishedAfterIt4wih', "{} of its steps are still open. A task is finished after its steps", left))
            + (unseen ? '. ' + (unseen === 1 ? Sx('SayOneOfThemIsATaskYouCannotOpen', "One of them is a task you cannot open") : Sx('SayOfThemAreTasksYouCannotOpen6tue', "{} of them are tasks you cannot open", unseen)) : '') };
        }
      }
      let chains = 0;
      const stateNow = async at => { const s = (await statesOf(run, [task.id], k)).get(String(task.id) + ':' + String(at.id)); return s ? s.state : 'Pending'; };
      const write = async (at, s, inTask = task) => {
        const had = await run(`SELECT id, type FROM mench.links WHERE post_in = $1 AND post_out = $2 AND type = ANY($3::bigint[]) AND user_out IS NULL ORDER BY id`, [at.id, inTask.id, k.stateIds]);
        const now = had.length ? k.stateOf.get(N(had[had.length - 1].type)) : 'Pending';
        if (now === s && had.length <= 1) return false;            // already so: nothing to write
        for (const h of had) { await run(`SELECT mench.append($1, $2, $3, p_voids => $4)`, [site.id, me.id, VOID, h.id]); chains++; }
        await run(`SELECT mench.append($1, $2, $3, p_user_in => $4, p_post_in => $5, p_post_out => $6)`, [site.id, me.id, k.state[s], me.id, at.id, inTask.id]); chains++;
        return true;
      };
      const clocked = !!k.time && node === task && want === 'Working', nowIso = new Date().toISOString();
      const runningOn = async id => run(`SELECT ${STRETCH(k)} AND e.id IS NULL AND t.post_in = $1 ORDER BY p.id`, [id]);
      const mineRunning = clocked ? await runningOf(run, k, me.id) : [], elsewhere = mineRunning.filter(x => String(x.task) !== String(task.id));
      if (elsewhere.length && !body.switch) {
        const [o] = await run(`SELECT hashtag FROM mench.posts WHERE id = $1`, [elsewhere[0].task]);
        await client.query('ROLLBACK');
        return { ok: false, busy: { hashtag: o ? o.hashtag : '', since: elsewhere[0].start } };
      }
      for (const x of elsewhere) {
        chains += await endStretch(run, site, me, k, x, nowIso);
        const [o] = await run(`SELECT id, hashtag FROM mench.posts WHERE id = $1`, [x.task]);
        if (o && !(await runningOn(o.id)).length && ((await statesOf(run, [o.id], k)).get(String(o.id) + ':' + String(o.id)) || {}).state === 'Working') await write(o, 'Pending', o);
      }
      const changed = await write(node, want);
      const moved = { closed: [], opened: [], tasks: new Set() };
      if (changed) await follow({ run, me, k, write, standing: p => standing(run, me, p, k), moved }, task, node, isClosed(want));
      const task_state = await stateNow(task);
      let since;
      if (k.time) {
        for (const id of moved.tasks) if (id !== String(task.id) && moved.closed.includes(id)) for (const x of await runningOn(id)) chains += await endStretch(run, site, me, k, x, nowIso);      // a task above that finished by itself stops its clock too
        if (task_state !== 'Working') for (const x of await runningOn(task.id)) chains += await endStretch(run, site, me, k, x, nowIso);
        else if (clocked) {
          const here = mineRunning.find(x => String(x.task) === String(task.id));
          if (here) since = here.start; else { chains += (await writeStretch(run, site, me, k, task, nowIso)).chains; since = nowIso; }
        }
      }
      await client.query('COMMIT');
      const named = async ids => ids.length ? (await run(`SELECT id, hashtag FROM mench.posts WHERE id = ANY($1::bigint[])`, [ids])).sort((a, b) => ids.indexOf(String(a.id)) - ids.indexOf(String(b.id))).map(r => r.hashtag) : [];
      const closed = await named(moved.closed), opened = await named(moved.opened);
      return { ok: true, hashtag: task.hashtag, chains, state: task_state, step: node !== task ? want : undefined, tracking: since,
        closed: closed.length ? closed : undefined, opened: opened.length ? opened : undefined };
    } catch (e) { await client.query('ROLLBACK').catch(() => {}); throw e; } finally { client.release(); }
  }

  // A day as the ledger keeps it on a task: "2026-12-31", or with an hour "2026-12-31 17:00". Empty stays empty.
  function dayOf(value, what) {
    const v = String(value ?? '').trim().replace('T', ' ');
    if (!v) return '';
    const m = /^(\d{4}-\d{2}-\d{2})(?: (\d{2}:\d{2}))?$/.exec(v);
    if (!m || isNaN(Date.parse(m[1])) || m[1] < '2000-01-01' || m[1] > '2199-12-31' || (m[2] && !/^([01]\d|2[0-3]):[0-5]\d$/.test(m[2]))) throw new Say(what === 'start' ? Sx('SayStartAfterIsADayWithAnHourIfYouLikeAs20261239ubd', "Start After is a day, with an hour if you like, as 2026-12-31 or 2026-12-31 17:00") : Sx('SayADueDateIsADayWithAnHourIfYouLikeAs20261231O6mfn', "A due date is a day, with an hour if you like, as 2026-12-31 or 2026-12-31 17:00"));
    return m[1] + (m[2] ? ' ' + m[2] : '');
  }

  // A new task. It is written the way a post is: `text` is its words as its author typed them, its title on the first
  // line, and every @name and #hashtag in it a reference like any other. What makes it a task is added when it is not
  // there already: the reference to @todo, and (given beside the text) `workspace`, the one the list was opened in.
  //   _@Name          a member the task is given to (they are made an admin of the post). @Name is a mention, and
  //                   ;@Name opens a private task to them: neither gives it to anyone
  //   @Name           the workspace it is in (one of the author's own: made, joined or followed), or a mention
  //   @DueDate …      when it is due, and @StartAfter … when it may be started: a day, with an hour if you like
  //   #hashtag        a step. One that nobody has yet is started here, as a task of its own in the same workspace and
  //                   open to the same people, so a task written with its steps is a tree of tasks from the start
  //   private         true: every member and workspace on a line of its own is written ;@, which limits the task to them. One
  //                   that names nobody that way is limited to its author alone (;@ and their own handle)
  //   mine            true: given to its writer (the Me chip of the page), as a =@ line of its own
  //   under           the hashtag of a task this one is a step of: this task takes its workspace, its limits and the
  //                   people it is given to, and is added to it as a step. The people that task is given to, and its
  //                   creator, add a step to it.
  // The older form is still read: title, details, due, people (handles: who it is given to), steps (a hashtag).
  async function create(site, me, body, form = null) {      // `form`: choices the server itself gives the task (apps/3900164.js: approve or decline), never read from a page's request
    if (!me) throw new Refuse(Sx('SaySignInFirst', "Sign in first"));
    if (!(body.importing && me.admin) && !allowed('made', me.id, 200)) throw new Say(Sx('SayThatIsALotOfTasksAndCommentsInOneHourTryAgai588u', "That is a lot of tasks and comments in one hour. Try again a little later"));
    const k = await ready();
    const priv = !!body.private, mark = priv ? ';@' : '@';
    const fields = new Map((await q(`SELECT id, handle FROM mench.users WHERE id = ANY($1::bigint[])`, [[k.todo, k.due, k.start].filter(Boolean)])).map(u => [N(u.id), u.handle]));      // the handles they go by today
    const todoH = fields.get(k.todo) || 'todo', dueH = fields.get(k.due) || 'DueDate', startH = (k.start && fields.get(k.start)) || '';
    const lineFor = h => l => { const r = refOf(l); return !!r && !!h && r.handle === h.toLowerCase(); };
    let lines;
    // a reference added under the words: after an empty line when the words come right before it
    const add = line => { const last = lines.length ? lines[lines.length - 1] : ''; if (last.trim() && !bareRef(last) && !refOf(last)) lines.push(''); lines.push(line); };
    if (body.text !== undefined && body.text !== null) lines = pub.clean(String(body.text)).slice(0, 12000).split('\n');
    else {
      const title = oneLine(body.title, 200), details = pub.clean(String(body.details || '')).trim().slice(0, 8000);
      lines = [title, ...(details ? details.split('\n') : [])];
      if (body.steps) {
        const [st] = await q(`SELECT p.id, p.hashtag, p.creator, (${isOpen('$2')}) AS open, ${GRANTED('p', '$3')} AS granted FROM mench.posts p WHERE lower(p.hashtag) = lower($1)`, [tag(body.steps), LIMITS, me.id]);
        if (!st || !may(st, me)) throw new Say(Sx('SayIsNotAPostYouCanUseAsSteps9j5z', "#{} is not a post you can use as steps", tag(body.steps)));
        add('#' + st.hashtag);
      }
      const asked = [...new Set((Array.isArray(body.people) ? body.people : String(body.people || '').split(/[\s,]+/)).map(handleOf).filter(Boolean).map(h => h.toLowerCase()))].slice(0, 30);
      const found = asked.length ? await q(`SELECT id, handle FROM mench.users WHERE lower(handle) = ANY($1)`, [asked]) : [];
      const missing = asked.filter(h => !found.some(f => f.handle.toLowerCase() === h));
      if (missing.length) throw new Say(Sx('SayIsNotOnMench6z7s', "@{} is not on Mench", (missing[0])));
      for (const f of found) add((N(f.id) === me.id ? GIVE() : '_@') + f.handle);            // who it is given to: its writer with =@, anyone else with _@ (given.js)
    }
    // its title: a line that says something, and is not only a reference or one of its dates
    if (!lines.some(l => l.trim() && !bareRef(l) && !lineFor(dueH)(l) && !lineFor(startH)(l))) throw new Say(Sx('SayGiveTheTaskATitle', "Give the task a title"));
    // under another task: only whoever may change that task adds a step to it, so this is settled before anything is written.
    // The step starts where the task is: in its workspace, and open to the same people.
    let parent = null;
    const spaces = await workspaces(q, me, k), byHandle = new Map([...spaces.values()].map(w => [w.handle.toLowerCase(), w])), usable = w => !!w && (w.mine || w.member || w.follows);
    if (body.under) {
      const [up] = await q(`SELECT p.id, p.hashtag, p.creator, (${isOpen('$2')}) AS open, ${GRANTED('p', '$3')} AS granted FROM mench.posts p WHERE lower(p.hashtag) = lower($1)`, [tag(body.under), LIMITS, me.id]);
      parent = up && may(up, me) && (await standing(q, me, up, k)).may.set ? await read(site, up.hashtag, me) : null;
      if (!parent) throw new Refuse(Sx('SayOnlyThePeopleATaskIsGivenToAndItsCreatorAddS0gys', "Only the people a task is given to, and its creator, add steps to it"));
      if (!(await q(`SELECT 1 FROM mench.links WHERE post_in = $1 AND user_in = $2 AND user_out IS NULL AND post_out IS NULL LIMIT 1`, [parent.id, k.todo])).length) throw new Say(Sx('SayIsNotATaskItDoesNotReferenceTodo55wl', "#{} is not a task: it does not reference @todo", parent.hashtag));
      // what it takes from the task above it: its limits, the people it is given to (both lines of their own), and its workspace
      const theirs = String(parent.text).split('\n'), limits = theirs.filter(l => { const r = refOf(l); return !!r && LIMIT_MARKS().includes(r.mark) && !r.rest; });
      const said = handlesIn(lines.join('\n'));
      for (const l of [...limits, ...theirs.filter(l => { const r = refOf(l); return !!r && r.mark === '' && !r.rest && byHandle.has(r.handle); })]) if (!said.has(refOf(l).handle)) { add(l.trim()); said.add(refOf(l).handle); }
    }
    // the dates, as the ledger keeps them
    lines = lines.map(l => { const r = refOf(l); if (!r || r.mark || !r.rest) return l;
      return r.handle === dueH.toLowerCase() ? '@' + dueH + ' ' + dayOf(r.rest, 'due') : startH && r.handle === startH.toLowerCase() ? '@' + startH + ' ' + dayOf(r.rest, 'start') : l; });
    if (!handlesIn(lines.join('\n')).has(todoH.toLowerCase())) add('@' + todoH);
    if (body.mine && !lines.some(l => { const r = refOf(l); return !!r && !r.rest && ['_', GIVE()[0]].includes(r.mark) && r.handle === me.handle.toLowerCase(); })) add(GIVE() + me.handle);
    if (body.due && !lines.some(lineFor(dueH))) add('@' + dueH + ' ' + dayOf(body.due, 'due'));
    // its workspace: any it names is one of the author's own, and when it names none it is in the one it was written in
    const said = handlesIn(lines.join('\n')), inText = [...said].filter(h => byHandle.has(h));
    if (!parent) for (const h of inText) if (!usable(byHandle.get(h))) throw new Say(Sx('SayIsNotATeamOfYours7fgj', "@{} is not a team of yours", (byHandle.get(h).handle)));
    if (!inText.length && body.workspace) {
      const w = byHandle.get(handleOf(body.workspace).toLowerCase());
      if (!usable(w)) throw new Say(Sx('SayIsNotATeamOfYours7fgj', "@{} is not a team of yours", handleOf(body.workspace)));
      add(mark + w.handle);
    }
    if (priv) {
      const refs = lines.map(refOf), plain = r => !!r && r.mark === '' && !r.rest, asked = [...new Set(refs.filter(plain).map(r => r.handle))];
      const members = new Set(asked.length ? (await q(`SELECT lower(u.handle) AS h FROM mench.users u WHERE lower(u.handle) = ANY($1) AND ${MEMBER}`, [asked])).map(r => r.h) : []);
      lines = lines.map((l, i) => plain(refs[i]) && (members.has(refs[i].handle) || byHandle.has(refs[i].handle)) ? ';' + l.trim() : l);
      // limited by whatever it names with a limit. One that names nothing that way is its author's alone. (Their own ;@
      // line gives the task to nobody: it is given to the members it names with _@.)
      if (!lines.some(l => { const r = refOf(l); return !!r && SEAL_MARKS.includes(r.mark) && !r.rest; })) add(';@' + me.handle);
    }
    const text = lines.join('\n').replace(/\n{3,}/g, '\n\n').replace(/\s+$/, '');
    await social.guard(me, text);
    // a hashtag of its own is chosen only by the server, for a task it writes as an administrator (cleaning.js); everyone else's is made
    // (a task that is also a form: its choices are written with it, as a poll's are, and whoever it is given to picks one)
    const done = await pub.publish(pool, q, { site, me, text, hashtag: body.importing && me.admin && body.hashtag ? String(body.hashtag) : undefined, ...(form && Array.isArray(form.options) && form.options.length ? { options: form.options, form: true } : {}) });
    let chains = done.chains;
    // A hashtag nobody had yet was started as a post of its own. Here it starts as a task of its own: in the workspace of
    // the task that names it, behind the same limits when that task is private, and given to the same people.
    const final = text.split('\n'), limits = final.filter(l => { const r = refOf(l); return !!r && LIMIT_MARKS().includes(r.mark) && !r.rest; });
    const inWs = [...handlesIn(text)].find(h => byHandle.has(h)), carried = [...limits.map(l => l.trim()), ...(inWs && !limits.some(l => refOf(l).handle === inWs) ? ['@' + byHandle.get(inWs).handle] : [])];
    for (const h of done.created || []) {
      const [made] = await q(`SELECT id, hashtag FROM mench.posts WHERE lower(hashtag) = lower($1) AND creator = $2`, [h, me.id]);
      if (!made) continue;
      try { chains += (await pub.publish(pool, q, { site, me, text: [wordsOf(made.hashtag), '', '@' + todoH, ...carried].join('\n'), edit: N(made.id) })).chains; }
      catch (e) { if (!(e instanceof Say)) throw e; }               // it stays the plain post it was started as: a step all the same
    }
    // and the task it is a step of now leads to it
    if (parent && !new RegExp('(^|[^A-Za-z0-9])#' + done.hashtag + '(?![A-Za-z0-9])', 'i').test(parent.text))
      chains += (await pub.publish(pool, q, { site, me, text: String(parent.text).replace(/\s+$/, '') + '\n#' + done.hashtag, edit: N(parent.id), trusted: true })).chains;      // (who adds a step to it was settled above)
    if (!body.importing) try { await wake(site, me, done); } catch (e) { /* an AI that could not answer says so in its own log */ }
    return { ok: true, hashtag: done.hashtag, chains, created: done.created && done.created.length ? done.created : undefined, under: parent ? parent.hashtag : undefined };
  }

  // A step that asks something, answered in the task (Shervin, 14 December 2026, 3:15 pm: the cleaner's guest review,
  // "photos are a must"): what the step's post asks is checked here against what is sent (at least as many photos as it
  // says, one choice or several, the words each picked choice asks for, words or a number of its own), then the answer is
  // one comment on the task: the step's title, what was picked with what was written for it, the photos and videos, and a
  // reference to the step and to each choice, so the ledger keeps which answer is which. The step is then checked
  // (Finished) as whoever answered, and what is above it follows as it always does.
  async function answer(site, me, body) {
    if (!me) throw new Refuse(Sx('SaySignInFirst', "Sign in first"));
    const k = await ready();
    const find = async h => (await q(`SELECT p.id, p.hashtag, p.creator, p.body, (${isOpen('$2')}) AS open, ${GRANTED('p', '$3')} AS granted FROM mench.posts p WHERE lower(p.hashtag) = lower($1)`, [tag(h), LIMITS, me.id]))[0];
    const task = await find(body.task);
    if (!task) throw new Say(Sx('SayThatTaskNoLongerExists', "That task no longer exists"));
    if (!may(task, me)) throw new Refuse(Sx('SayThatTaskIsNotOpenToYou', "That task is not open to you"));
    const stand = await standing(q, me, task, k);
    if (!stand.may.state) throw await notYours(q, stand, Sx('SayAnswerItsSteps6so0', "answer its steps"));
    const node = await find(body.step), own = (await stepsOf(q, [task.id], me, k)).get(String(task.id));
    if (!node || !own.list.includes(String(node.id)) || own.tasks.has(String(node.id))) throw new Say(Sx('SayThatIsNotAStepOfThisTask', "That is not a step of this task"));
    const a = (await asksOf(q, [String(node.id)], k)).get(String(node.id));
    if (!a) throw new Say(Sx('SayThisStepAsksForNothingCheckItOffInstead14v7', "This step asks for nothing: check it off instead"));
    const lines = [String(node.body || '').split('\n')[0].trim() || '#' + node.hashtag], refs = ['#' + node.hashtag];
    // what a person wrote stays words: an @ or a # in it does not reference anything (as an AI's answer is kept, ai.js)
    const words = v => pub.clean(String(v ?? '')).trim().replace(/(^|[^A-Za-z0-9_])([-+!?:;.,|=_~^*]?[@#])(?=[A-Za-z0-9])/gm, '$1$2\u200b');
    // the photos and videos: users that stand for files, at least as many as the step says
    const files = [...new Set((Array.isArray(body.files) ? body.files : []).slice(0, 40).map(h => String(h || '').replace(/^@/, '').trim()).filter(h => /^[A-Za-z0-9_.]{1,80}$/.test(h)))];
    if (a.inputs.includes('file')) {
      const need = Math.max(a.required ? 1 : 0, a.min || 0);
      const real = asSent(files, files.length ? await q(`SELECT u.handle FROM mench.users u WHERE lower(u.handle) = ANY($1)` + (IS_FILE ? ` AND ${IS_FILE}` : ''), [files.map(h => h.toLowerCase())]) : []);
      if (real.length < files.length) throw new Say(Sx('SayOneOfThosePhotosIsNotOnMenchAnyMoreAddItAgai4oac', "One of those photos is not on Mench any more. Add it again"));
      if (real.length < need) throw new Say(need === 1 ? Sx('SayThisStepAsksForAPhotoOrAVideo', "This step asks for a photo or a video") : Sx('SayThisStepAsksForAtLeastPhotosOrVideosSoFar3vs3', "This step asks for at least {} photos or videos: {} so far", need, real.length));
      files.length = 0; files.push(...real);
    } else if (files.length) throw new Say(Sx('SayThisStepDoesNotAskForPhotos', "This step does not ask for photos"));
    // what was picked: one, or several; the words a picked choice asks for
    const pick = a.inputs.find(x => x === 'single' || x === 'multi');
    if (pick) {
      const options = (await choicesOf(q, [String(node.id)], k)).get(String(node.id)) || [];
      const want = [...new Set((Array.isArray(body.picks) ? body.picks : []).map(h => tag(h).toLowerCase()))], picked = options.filter(o => want.includes(o.hashtag.toLowerCase()));
      if (picked.length !== want.length) throw new Say(Sx('SayOneOfThoseAnswersIsNoLongerThereOpenTheTreeA7t3w', "One of those answers is no longer there. Open the tree again"));
      if (pick === 'single' && options.length && (picked.length > 1 || (a.required && !picked.length))) throw new Say(Sx('SayPickOneToGoOn', "Pick one to go on"));
      if (pick === 'multi' && a.required && !picked.length) throw new Say(Sx('SayPickAtLeastOneToGoOn', "Pick at least one to go on"));
      const said = body.details && typeof body.details === 'object' ? body.details : {};
      for (const o of picked) {
        const w = words(said[o.hashtag] || said[o.hashtag.toLowerCase()]).replace(/\s+/g, ' ').slice(0, 1000);
        if (o.required && !w) throw new Say(Sx('SayWriteWhatHappenedFor4usa', "Write what happened for {}", o.title));
        lines.push((pick === 'multi' ? '- ' : '') + o.title + (w ? ': ' + w : ''));
        refs.push('#' + o.hashtag);
      }
      if (!picked.length) lines.push(pick === 'multi' ? Sx('SayNoneOfThese', "None of these") : Sx('SayNothingPicked', "Nothing picked"));
    }
    // words, or a number, of the step's own
    const written = a.inputs.find(x => x === 'text' || x === 'number' || x === 'date' || x === 'url');
    if (written) {
      const v = words(body.value).slice(0, 4000);
      if (!v && a.required) throw new Say(Sx('SayThisStepAsksForAnAnswer', "This step asks for an answer"));
      if (v && written === 'number' && !/^-?\d{1,15}([.,]\d{1,6})?$/.test(v)) throw new Say(Sx('SayThisStepAsksForANumber', "This step asks for a number"));
      if (v && written === 'url' && !/^https?:\/\/[^\s/]+\.[^\s]+$/i.test(v)) throw new Say(Sx('SayThisStepAsksForAWebAddressThatStartsWithHttp2lye', "This step asks for a web address that starts with https://"));
      if (v) lines.push(v);
    }
    const text = [...lines, ...(files.length ? ['', ...files.map(h => '@' + h)] : []), '', ...refs].join('\n');
    const c = await comment(site, me, { task: task.hashtag, text });
    const set = await setState(site, me, { task: task.hashtag, step: node.hashtag, state: 'Finished' });
    return { ok: true, hashtag: c.hashtag, comment: c.hashtag, state: set, chains: (c.chains || 0) + ((set && set.chains) || 0) };
  }

  // A comment: a reply to the task that carries the task's own limits, so a private task's comments are as private as it is
  async function comment(site, me, body, ours = false) {      // `ours`: the server's own code says it (settle): whom the task is open to is not asked of it
    if (!me) throw new Refuse(Sx('SaySignInFirst', "Sign in first"));
    if (!allowed('made', me.id, 200)) throw new Say(Sx('SayThatIsALotOfTasksAndCommentsInOneHourTryAgai588u', "That is a lot of tasks and comments in one hour. Try again a little later"));
    const words = pub.clean(String(body.text || '')).replace(/\s+$/, '');
    if (!words.trim()) throw new Say(Sx('SayWriteACommentFirst', "Write a comment first"));
    if (words.length > 8000) throw new Say(Sx('SayThatIsTooLongForOneComment8000CharactersAtMo8pki', "That is too long for one comment: 8,000 characters at most"));
    const [task] = await q(`SELECT p.id, p.hashtag, p.creator, (${isOpen('$2')}) AS open, ${GRANTED('p', '$3')} AS granted FROM mench.posts p WHERE lower(p.hashtag) = lower($1)`, [tag(body.task), LIMITS, me.id]);
    if (!task) throw new Say(Sx('SayThatTaskNoLongerExists', "That task no longer exists"));
    if (!ours && !may(task, me)) throw new Refuse(Sx('SayThatTaskIsNotOpenToYou', "That task is not open to you"));
    const t = await pub.types(q), answer = t.byId.get(REPLY);
    // a task that is not private has nothing to carry; on one that is, whoever reads the task reads its comments (readers.js)
    const text = [words, (answer && answer.prefix !== null ? answer.prefix + answer.sign : '+#') + task.hashtag, ...(await readers.of(task, me)).map(x => x.line)].join('\n');
    await social.guard(me, text);
    const done = await pub.publish(pool, q, { site, me, text });
    try { await wake(site, me, done); } catch (e) { /* as above */ }
    return { ok: true, hashtag: done.hashtag, chains: done.chains };
  }

  // A new workspace: a user written by this member, placed under @workspace, with its maker placed under it as its first member
  async function newWorkspace(site, me, body) {
    if (!me) throw new Refuse(Sx('SaySignInFirst', "Sign in first"));
    if (!(me.admin && body.bio && /^Monday board \d+$/.test(body.bio)) && !allowed('made', me.id, 200)) throw new Say(Sx('SayThatIsALotInOneHourTryAgainALittleLater3xb3', "That is a lot in one hour. Try again a little later"));
    const k = await ready();
    const name = oneLine(body.name, 80);
    if (name.length < 2) throw new Say(Sx('SayNameTheTeam', "Name the team"));
    const client = await pool.connect(), run = async (sql, args) => (await client.query(sql, args)).rows;
    try {
      await client.query('BEGIN');
      await client.query('SELECT pg_advisory_xact_lock(64167)');
      // its handle and its picture, as on any new user: the handle as typed if it is free (made from the name if left
      // empty), the picture an emoji, icon classes, the https address of an image, or @ and the handle of a photo on Mench
      const want = String(body.handle || '').replace(/^@/, '').trim();
      if (want && (!/^[A-Za-z0-9]{1,55}$/.test(want) || !/[A-Za-z]/.test(want))) throw new Say(Sx('SayAHandleIsLettersAndDigitsWithAtLeastOneLette2u8b', "A handle is letters and digits, with at least one letter"));
      if (want && (await run(`SELECT 1 FROM mench.users WHERE lower(handle) = lower($1) LIMIT 1`, [want])).length) throw new Say(Sx('SayIsTaken0p99', "@{} is taken", want));
      const handle = want || await freeHandle(run, name);
      let cover = oneLine(body.cover, 400) || 'far fa-folder-open';
      if (/^@[A-Za-z0-9]{1,60}$/.test(cover)) { const [f] = await run(`SELECT cover FROM mench.users WHERE lower(handle) = lower($1)`, [cover.slice(1)]); cover = f && /^https:\/\//.test(f.cover || '') ? f.cover : 'far fa-folder-open'; }
      if (!/^(https:\/\/\S+|(fa[a-z-]* )?fa-[a-z0-9-]+( fa-[a-z0-9-]+)*|\S{1,16})$/u.test(cover)) cover = 'far fa-folder-open';
      const bio = String(body.bio || '').replace(/\r/g, '').trim().slice(0, 2000);
      const [{ id }] = await run(`SELECT mench.append($1, $2, $3, p_value => $4) AS id`, [site.id, me.id, USER, '@' + handle + '\n' + cover + '\n' + name + (bio ? '\n' + bio : '')]);
      await run(`SELECT mench.append($1, $2, $3, p_user_in => $4, p_user_out => $5, p_num => $6)`, [site.id, me.id, INCLUDE, k.workspace, id, await social.nextNum(run, k.workspace)]);      // at the end of @workspace's list, if it has been sorted
      await run(`SELECT mench.append($1, $2, $3, p_user_in => $4, p_user_out => $5, p_num => $6)`, [site.id, me.id, INCLUDE, id, me.id, 0]);
      await client.query('COMMIT');
      return { ok: true, handle, name, chains: 3 };
    } catch (e) { await client.query('ROLLBACK').catch(() => {}); throw e; } finally { client.release(); }
  }

  // Whether this member made this workspace. A workspace is a user, and its maker changes its name and its picture (an
  // emoji or a photo) where any user's are changed: the user editor asks here whether it is theirs to change.
  async function ownsWorkspace(me, u) {
    if (!me || !u || N(u.creator) !== me.id) return false;
    const k = await ids();
    return !!k && (await q(`SELECT 1 FROM mench.links WHERE type = $1 AND user_in = $2 AND user_out = $3 AND post_in IS NULL AND post_out IS NULL LIMIT 1`, [INCLUDE, k.workspace, u.id])).length > 0;
  }

  // A member placed under a workspace, or taken from it, by the workspace's maker: members open its private tasks
  async function member(site, me, body) {
    if (!me) throw new Refuse(Sx('SaySignInFirst', "Sign in first"));
    if (!allowed('set', me.id, 900)) throw new Say(Sx('SayThatIsALotOfChangesInOneHourTryAgainALittleL74kj', "That is a lot of changes in one hour. Try again a little later"));
    const k = await ready();
    const client = await pool.connect(), run = async (sql, args) => (await client.query(sql, args)).rows;
    try {
      await client.query('BEGIN');
      await client.query('SELECT pg_advisory_xact_lock(64167)');
      const [w] = await run(`SELECT u.id, u.handle, u.creator FROM mench.users u JOIN mench.links g ON g.user_out = u.id AND g.type = $2 AND g.user_in = $3 AND g.post_in IS NULL AND g.post_out IS NULL
        WHERE lower(u.handle) = lower($1)`, [handleOf(body.workspace), INCLUDE, k.workspace]);
      if (!w) throw new Say(Sx('SayIsNotATeam2zk5', "@{} is not a team", handleOf(body.workspace)));
      if (N(w.creator) !== me.id && !me.admin) throw new Refuse(Sx('SayOnlyTheMakerOfAddsAndRemovesItsMembers2ixw', "Only the maker of @{} adds and removes its members", w.handle));
      const [u] = await run(`SELECT u.id, u.handle FROM mench.users u WHERE lower(u.handle) = lower($1)
        AND EXISTS (SELECT 1 FROM mench.links a WHERE a.type = $2 AND a.user_in = ANY($3::bigint[]) AND a.user_out = u.id AND a.post_in IS NULL AND a.post_out IS NULL)`, [handleOf(body.handle), INCLUDE, await members()]);
      if (!u) throw new Say(Sx('SayIsNotAMemberOfMench7ho8', "@{} is not a member of Mench", handleOf(body.handle)));
      const had = await run(`SELECT id FROM mench.links WHERE type = $1 AND user_in = $2 AND user_out = $3 AND post_in IS NULL AND post_out IS NULL`, [INCLUDE, w.id, u.id]);
      let chains = 0;
      if (body.remove) {
        if (N(u.id) === N(w.creator)) throw new Say(Sx('SayTheMakerOfATeamStaysInIt', "The maker of a team stays in it"));
        for (const h of had) { await run(`SELECT mench.append($1, $2, $3, p_voids => $4)`, [site.id, me.id, VOID, h.id]); chains++; }
      } else if (!had.length) { await run(`SELECT mench.append($1, $2, $3, p_user_in => $4, p_user_out => $5, p_num => $6)`, [site.id, me.id, INCLUDE, w.id, u.id, await social.nextNum(run, w.id)]); chains++; }
      await client.query('COMMIT');
      return { ok: true, chains, handle: u.handle };
    } catch (e) { await client.query('ROLLBACK').catch(() => {}); throw e; } finally { client.release(); }
  }

  // One task, as whatever changes it starts from: there, open to this member, and a task
  async function taskFor(me, k, wanted) {
    const [post] = await q(`SELECT p.id, p.hashtag, p.creator, (${isOpen('$2')}) AS open, ${GRANTED('p', '$3')} AS granted FROM mench.posts p WHERE lower(p.hashtag) = lower($1)`, [tag(wanted), LIMITS, me.id]);
    if (!post) throw new Say(Sx('SayThatTaskNoLongerExists', "That task no longer exists"));
    if (!may(post, me)) throw new Refuse(Sx('SayThatTaskIsNotOpenToYou', "That task is not open to you"));
    if (!(await q(`SELECT 1 FROM mench.links WHERE post_in = $1 AND user_in = $2 AND user_out IS NULL AND post_out IS NULL LIMIT 1`, [post.id, k.todo])).length) throw new Say(Sx('SayIsNotATaskItDoesNotReferenceTodo55wl', "#{} is not a task: it does not reference @todo", post.hashtag));
    return post;
  }
  const asHandles = list => [...new Set((Array.isArray(list) ? list : String(list || '').split(/[\s,]+/)).map(handleOf).filter(Boolean).map(h => h.toLowerCase()))].slice(0, 30);

  // One or more fields of a task changed with a press, from the list or from its window (body: task, and any of
  // workspace, due, start, addStep; people is who it is given to: see assign). A task is a post and its fields are
  // lines of it, so the change is a change of those lines, exactly as if they had been retyped: `workspace` a handle or
  // '', `due` and `start` a day or '', and `addStep` the hashtag of a post (or a task) that becomes one of its steps.
  // The people a task is given to change them, and its creator: nobody else, and nothing else of the post is touched.
  async function edit(site, me, body) {
    if (!me) throw new Refuse(Sx('SaySignInFirst', "Sign in first"));
    if (!allowed('set', me.id, 900)) throw new Say(Sx('SayThatIsALotOfChangesInOneHourTryAgainALittleL74kj', "That is a lot of changes in one hour. Try again a little later"));
    const k = await ready(), post = await taskFor(me, k, body.task);
    let chains = 0;
    if (['start', 'due', 'workspace', 'addStep', 'title'].some(f => body[f] !== undefined)) {
      const stand = await standing(q, me, post, k);
      if (body.title !== undefined && !stand.may.edit) throw new Refuse(Sx('SayOnlyItsCreatorAndItsAdminsChangeItsTitle', "Only its creator and its admins change its title"));
      if (stand.kept) throw new Say(Sx('SayThisTaskIsKeptByTheConnectionThatBroughtItIn4nm7', "This task is kept by the connection that brought it in: its dates, its team and its steps are changed where it came from"));
      if (!stand.may.set) throw stand.who.length ? new Refuse(Sx('SayOnlyThePeopleThisTaskIsGivenToAndItsCreatorC2c6t', "Only the people this task is given to, and its creator, change it")) : await notYours(q, stand, Sx('SayChangeIt63cy', "change it"));
      const src = await read(site, post.hashtag, me);
      if (!src) throw new Refuse(Sx('SayThatTaskIsNotOpenToYou', "That task is not open to you"));
      const mark = stand.priv ? ';@' : '@';
      const handles = new Map((await q(`SELECT id, handle FROM mench.users WHERE id = ANY($1::bigint[])`, [[k.todo, k.due, k.start].filter(Boolean)])).map(u => [N(u.id), u.handle]));
      const named = namedIn;
      let lines = String(src.text).split('\n');
      const lineOf = id => { const h = (handles.get(id) || '').toLowerCase(); return h ? lines.findIndex(l => { const r = refOf(l); return !!r && r.handle === h; }) : -1; };
      // a field that is a line of its own: "@DueDate 2026-12-31". Taken out, then written again where it belongs.
      const setField = (id, value, afterId, beforeId) => {
        const h = handles.get(id);
        if (!h) throw new Say(Sx('SayThatFieldIsNotOnThisLedgerYetTryAgainInAMinu0k12', "That field is not on this ledger yet. Try again in a minute"));
        lines = lines.filter(l => { const r = refOf(l); return !(r && r.handle === h.toLowerCase()); });
        if (!value) return;
        const before = beforeId ? lineOf(beforeId) : -1, after = lineOf(afterId) >= 0 ? lineOf(afterId) : lineOf(k.todo);
        lines.splice(before >= 0 ? before : after >= 0 ? after + 1 : lines.length, 0, '@' + h + ' ' + value);
      };
      if (body.start !== undefined) setField(k.start, dayOf(body.start, 'start'), k.todo, k.due);
      if (body.due !== undefined) setField(k.due, dayOf(body.due, 'due'), k.start && lineOf(k.start) >= 0 ? k.start : k.todo);
      if (body.workspace !== undefined) {
        const spaces = await workspaces(q, me, k), byHandle = new Map([...spaces.values()].map(w => [w.handle.toLowerCase(), w])), want = handleOf(body.workspace).toLowerCase(), w = byHandle.get(want);
        if (want && (!w || !(w.mine || w.member || w.follows))) throw new Say(Sx('SayIsNotATeamOfYours7fgj', "@{} is not a team of yours", handleOf(body.workspace)));
        lines = lines.filter(l => { const r = refOf(l); return !(r && byHandle.has(r.handle) && MARKS().includes(r.mark)); });
        const still = [...byHandle.keys()].find(h => named(lines.join('\n'), h));
        if (still && still !== want) throw new Say(Sx('SayIsNamedInTheWordsOfTheTaskItselfOpenEditToTa8x7j', "@{} is named in the words of the task itself. Open Edit to take it out", (byHandle.get(still).handle)));
        if (w && !named(lines.join('\n'), want)) lines.push(mark + w.handle);
        // a private task stays private when the workspace that limited it goes: to its author, until it is opened to others again
        if (stand.priv && !lines.some(l => { const r = refOf(l); return !!r && SEAL_MARKS.includes(r.mark) && !r.rest; })) { const [au] = await q(`SELECT handle FROM mench.users WHERE id = $1`, [post.creator]); if (au) lines.push(';@' + au.handle); }
      }
      // its title: the first line of its words (the checkout cleaning sync writes them as the loop that runs it says)
      if (body.title !== undefined) {
        const title = String(body.title || '').replace(/\s+/g, ' ').trim().slice(0, 200);
        if (!title) throw new Say(Sx('SayATaskNeedsATitle', "A task needs a title"));
        if (lines.length && lines[0].trim() && !refOf(lines[0])) lines[0] = title; else lines.unshift(title);
      }
      if (body.addStep !== undefined) {
        const [st] = await q(`SELECT p.id, p.hashtag, p.creator, (${isOpen('$2')}) AS open, ${GRANTED('p', '$3')} AS granted FROM mench.posts p WHERE lower(p.hashtag) = lower($1)`, [tag(body.addStep), LIMITS, me.id]);
        if (!st || !may(st, me)) throw new Say(Sx('SayIsNotAPostYouCanOpenToStartANewStepTypeWhatI2czz', "#{} is not a post you can open. To start a new step, type what it is", tag(body.addStep)));
        if (N(st.id) === N(post.id)) throw new Say(Sx('SayATaskIsNotAStepOfItself', "A task is not a step of itself"));
        if (!new RegExp('(^|[^A-Za-z0-9])#' + st.hashtag + '(?![A-Za-z0-9])', 'i').test(lines.join('\n'))) lines.push('#' + st.hashtag);
      }
      const text = lines.join('\n').replace(/\n{3,}/g, '\n\n').replace(/\s+$/, '');
      if (text !== String(src.text).replace(/\s+$/, '')) {
        await social.guard(me, text);
        const done = await pub.publish(pool, q, { site, me, text, edit: N(post.id), trusted: true }); chains += done.chains;      // who may change these lines was settled above
        if (done.added && done.added.users.length) try { await wake(site, me, done); } catch (e) { /* an AI model its new title names answers it, as one named by editing the note does */ }
      }
    }
    if (body.people !== undefined) chains += (await assign(site, me, { task: post.hashtag, people: body.people })).chains;
    return { ok: true, hashtag: post.hashtag, chains };
  }

  // Who a task is given to, changed (Shervin, 9 December). body: task, and one of
  //   take: true     assign it to me: for a task given to nobody, by anyone who has it in front of them
  //   leave: true    step off it: by someone it is given to. Given to nobody again, anyone can pick it up
  //   people: […]    every member it is to be given to, by handle: by the people it is given to, or, while it is given
  //                  to nobody, by its creator
  // Being given a task is being named in it with _@, which makes that member an admin of the post. So this is a change of
  // the post, the one a member who is not on a task may make: their own _@ line is added, and nothing else is touched.
  // A line of its own that named someone who is on it no longer, in whatever way, goes with them.
  async function assign(site, me, body) {
    if (!me) throw new Refuse(Sx('SaySignInFirst', "Sign in first"));
    if (!allowed('set', me.id, 900)) throw new Say(Sx('SayThatIsALotOfChangesInOneHourTryAgainALittleL74kj', "That is a lot of changes in one hour. Try again a little later"));
    const k = await ready(), post = await taskFor(me, k, body.task);
    // Read and written under the ledger's writer lock, so two members who reach for one task at the same moment are
    // answered one after the other: the second is told who has it.
    const client = await pool.connect(), run = async (sql, args) => (await client.query(sql, args)).rows;
    try {
      await client.query('BEGIN');
      await client.query('SELECT pg_advisory_xact_lock(64167)');
      const stand = await standing(run, me, post, k);
      const now = stand.who.length ? await run(`SELECT id, handle FROM mench.users WHERE id = ANY($1::bigint[])`, [stand.who]) : [], nowH = now.map(u => u.handle.toLowerCase()), mine = me.handle.toLowerCase();
      // an assigned task is taken by nobody else: whoever has it hands it on, or steps off, first
      if (body.take && stand.who.length && !stand.forMe) throw await notYours(run, stand, Sx('SayHandItOnOrStepOffIt5b1t', "hand it on or step off it"));
      if (body.leave && !stand.forMe) throw new Say(Sx('SayThisTaskIsNotGivenToYou', "This task is not given to you"));
      const asked = body.take ? [...new Set([...nowH, mine])] : body.leave ? nowH.filter(h => h !== mine) : asHandles(body.people);
      if (asked.length === nowH.length && asked.every(h => nowH.includes(h))) { await client.query('ROLLBACK'); return { ok: true, hashtag: post.hashtag, chains: 0, people: now.map(u => u.handle) }; }
      const self = !stand.who.length && asked.length === 1 && asked[0] === mine && stand.may.pick;
      if (!stand.may.give && !self) throw stand.who.length ? await notYours(run, stand, Sx('SayChangeWhoItIsGivenTo0f2s', "change who it is given to"))
        : new Refuse(Sx('SayOnlyTheMembersOfItsTeamTakeThisTask', "Only the members of its team take this task"));
      // a super admin who may only as one: whoever they add is one of the people of its task group (placed under it, or its maker)
      const added = asked.filter(h => !nowH.includes(h));
      if (stand.may.group && added.length) {
        const groups = await run(`SELECT DISTINCT w.id, w.handle, w.creator FROM mench.links l JOIN mench.users w ON w.id = l.user_in
          WHERE l.post_in = $1 AND l.user_out IS NULL AND l.post_out IS NULL
            AND EXISTS (SELECT 1 FROM mench.links g WHERE g.type = $2 AND g.user_in = $3 AND g.user_out = w.id AND g.post_in IS NULL AND g.post_out IS NULL)`, [post.id, INCLUDE, k.workspace]);
        if (groups.length) {
          const inIt = new Set((await run(`SELECT lower(u.handle) AS h FROM mench.users u WHERE u.id = ANY($3::bigint[])
            OR u.id IN (SELECT m.user_out FROM mench.links m WHERE m.type = $1 AND m.user_in = ANY($2::bigint[]) AND m.post_in IS NULL AND m.post_out IS NULL)`, [INCLUDE, groups.map(g => g.id), groups.map(g => g.creator)])).map(r => r.h));
          const out = added.find(h => !inIt.has(h));
          if (out) { const [u] = await run(`SELECT handle FROM mench.users WHERE lower(handle) = $1`, [out]); throw new Say(Sx('SayIsNotOneOfThePeopleOfItsTeam5oah', "@{} is not one of the people of its team, @{}", u ? u.handle : out, groups[0].handle)); }
        }
      }
      const found = asked.length ? await run(`SELECT u.id, u.handle FROM mench.users u WHERE lower(u.handle) = ANY($1) AND ${MEMBER}`, [asked]) : [];
      const missing = asked.filter(h => !found.some(f => f.handle.toLowerCase() === h));
      if (missing.length) throw new Say(Sx('SayIsNotAMemberOfMench7ho8', "@{} is not a member of Mench", (missing[0])));
      const src = await read(site, post.hashtag, me);         // the post as it stands: nothing else is written while the lock is held
      if (!src) throw new Refuse(Sx('SayThatTaskIsNotOpenToYou', "That task is not open to you"));
      let lines = String(src.text).split('\n');
      // every line of its own that names someone it was given to, or is given to now, goes: who it is given to is written again below
      const touched = new Set([...nowH, ...asked]), gone = nowH.filter(h => !asked.includes(h));
      const plainly = new Set(lines.map(refOf).filter(r => r && !r.rest && r.mark === GIVE()[0]).map(r => r.handle));      // whoever had it without being its admin keeps it so
      lines = lines.filter(l => { const r = refOf(l); return !(r && !r.rest && MARKS().includes(r.mark) && touched.has(r.handle)); });
      // someone it is no longer given to, still named in its words in a way that would keep them on it: that is for whoever edits the post
      const words = lines.join('\n'), old = !k.fresh || N(post.id) < k.fresh, givenIn = (text, h) => new RegExp('(^|[^A-Za-z0-9_.])[_|=]@' + h.replace(/[.]/g, '[.]') + '(?![A-Za-z0-9_])', 'i').test(text);
      const still = gone.find(h => givenIn(words, h) || (old && !asked.length && namedIn(words, h)));
      if (still) throw new Say(Sx('SayIsNamedInTheWordsOfTheTaskItselfOpenEditToTa1pa2', "@{} is named in the words of the task itself. Open Edit to take them out", still));
      for (const f of found) if (!givenIn(lines.join('\n'), f.handle.toLowerCase())) lines.push((N(f.id) === N(post.creator) || plainly.has(f.handle.toLowerCase()) ? GIVE() : '_@') + f.handle);
      // a private task stays private when a line that limited it goes: to its author, who reads it anyway
      if (stand.priv && !lines.some(l => { const r = refOf(l); return !!r && SEAL_MARKS.includes(r.mark) && !r.rest; })) { const [au] = await run(`SELECT handle FROM mench.users WHERE id = $1`, [post.creator]); if (au) lines.push(';@' + au.handle); }
      const text = pub.clean(lines.join('\n').replace(/\n{3,}/g, '\n\n').replace(/\s+$/, ''));
      await social.guard(me, text);
      const done = await pub.writeOne(run, { site, me, text, edit: N(post.id), trusted: true });      // who may make this change was settled above
      await client.query('COMMIT');
      return { ok: true, hashtag: post.hashtag, chains: done.chains, people: found.map(f => f.handle) };
    } catch (e) { await client.query('ROLLBACK').catch(() => {}); throw e; } finally { client.release(); }
  }

  // The two things publishing asks of a task whenever a post is changed by anyone, from anywhere (pub.editWith):
  // who else may change the post, and what a change of it may not do.
  //   A task's post is changed by its creator and by the members it names with _@, its admins (Shervin, 9 December).
  async function adminOf(run, me, post) {
    if (!me || !post) return false;
    const k = await ids();
    if (!k) return false;
    // (a task a person wrote: one a connection brought in is kept where it came from, and its post is not changed here)
    return (await run(`SELECT 1 FROM mench.links a WHERE a.post_in = $1 AND a.type = $2 AND a.user_in = $3 AND a.user_out IS NULL AND a.post_out IS NULL
      AND EXISTS (SELECT 1 FROM mench.links t WHERE t.post_in = $1 AND t.user_in = $4 AND t.user_out IS NULL AND t.post_out IS NULL)
      AND EXISTS (SELECT 1 FROM mench.links g WHERE g.type = $5 AND g.user_in = ANY($6::bigint[]) AND g.user_out = $7 AND g.post_in IS NULL AND g.post_out IS NULL) LIMIT 1`, [post.id, GRANT, me.id, k.todo, INCLUDE, await members(), post.creator])).length > 0;
  }
  //   And whoever changes it, who the task is given to stays as it is unless one of the people it is given to makes
  //   the change (or it was given to nobody). Its creator rewrites its words and its dates, not who has it.
  async function guardEdit(run, { me, post, before, want }) {
    if (me.admin) return;                                     // an administrator of the site (and an import, which writes as one) changes a task as any post
    const todo = (await idsOf(q, ['todo'])).todo;
    if (!todo || !before.some(l => N(l.user_in) === todo)) return;      // not a task before this change: nothing more is read for it
    const k = await ids();
    if (!k) return;
    const named = list => list.filter(l => l.user_in && ASSIGN().includes(N(l.type))), b = named(before), w = named(want), all = [...new Set([...b, ...w].map(l => N(l.user_in)))];
    if (!all.length) return;
    const folk = new Set((await run(`SELECT user_out FROM mench.links WHERE type = $1 AND user_in = ANY($2::bigint[]) AND user_out = ANY($3::bigint[]) AND post_in IS NULL AND post_out IS NULL`, [INCLUDE, await members(), all])).map(r => N(r.user_out)));
    const was = givenTo(b, post.id, folk, k).who, now = givenTo(w, post.id, folk, k).who;
    if ((was.length === now.length && was.every(id => now.includes(id))) || !was.length || was.includes(me.id)) return;
    throw new Say(Sx('SayOnlyThePeopleThisTaskIsGivenToChangeWhoItIsG1vtb', "Only the people this task is given to change who it is given to. Leave their lines as they are, and the rest of your change can be saved"));
  }
  //   And no note names its own writer as its admin (given.js): on a task that line says the work is theirs, which is what it meant.
  async function ownWords(run, { text, author }) {
    const k = await ids(), [u] = await run(`SELECT id, handle FROM mench.users WHERE id = $1`, [author]);
    if (!k || !u) return text;
    const [todo] = await run(`SELECT handle FROM mench.users WHERE id = $1`, [k.todo]), said = handlesIn(text), task = (!!todo && said.has(todo.handle.toLowerCase())) || said.has(String(k.todo));
    return task && !given.type.id ? text : given.own(text, { handle: u.handle, id: N(u.id), task, mark: GIVE() });
  }
  if (pub.editWith) pub.editWith({ editors: adminOf, guard: guardEdit, own: ownWords });

  // What a task waited for has happened (apps/7763693.js: a domain went live; checkout.js: a cleaning nobody needs any more): said in a
  // comment, and its state set, by whoever saw it happen. For the server's own code alone: no request reaches it, so who may
  // set a state is not asked here. Its steps are left as they stand.
  async function settle(by, { task, state = '', text = '' }) {
    const k = await ready(), [post] = await q(`SELECT p.id, p.hashtag FROM mench.posts p WHERE lower(p.hashtag) = lower($1)`, [tag(task)]);
    if (!post) return false;
    const site = { id: N(by.site) || by.id }, me = { ...by, admin: true };
    if (text) await comment(site, me, { task: post.hashtag, text }, true);
    if (!state || !k.state[state]) return true;
    const client = await pool.connect(), run = async (sql, args) => (await client.query(sql, args)).rows;
    try {
      await client.query('BEGIN'); await client.query('SELECT pg_advisory_xact_lock(64167)');
      for (const l of await run(`SELECT id FROM mench.links WHERE post_in = $1 AND post_out = $1 AND type = ANY($2::bigint[]) AND user_out IS NULL ORDER BY id`, [post.id, k.stateIds])) await run(`SELECT mench.append($1, $2, $3, p_voids => $4)`, [site.id, me.id, VOID, l.id]);
      await run(`SELECT mench.append($1, $2, $3, p_user_in => $2, p_post_in => $4, p_post_out => $4)`, [site.id, me.id, k.state[state], post.id]);
      await client.query('COMMIT'); return true;
    } catch (e) { await client.query('ROLLBACK').catch(() => {}); throw e; } finally { client.release(); }
  }

  // Put away, and back (Shervin, 8 December): a task archived leaves TODO and DONE for a list of its own, Archived. It is
  // a link of the type @ArchivedTasks, written as a state is (from the member, at the task, in the task); taken back, voided.
  // The people it is given to archive it, and its creator.
  async function archive(site, me, body) {
    if (!me) throw new Refuse(Sx('SaySignInFirst', "Sign in first"));
    if (!allowed('set', me.id, 900)) throw new Say(Sx('SayThatIsALotOfChangesInOneHourTryAgainALittleL74kj', "That is a lot of changes in one hour. Try again a little later"));
    const k = await ready();
    if (!k.archive) throw new Say(Sx('SayArchivingIsBeingPreparedTryAgainInAMinute117y', "Archiving is being prepared. Try again in a minute"));
    const [post] = await q(`SELECT p.id, p.hashtag, p.creator, (${isOpen('$2')}) AS open, ${GRANTED('p', '$3')} AS granted FROM mench.posts p WHERE lower(p.hashtag) = lower($1)`, [tag(body.task), LIMITS, me.id]);
    if (!post || !may(post, me)) throw new Say(Sx('SayThatTaskNoLongerExists', "That task no longer exists"));
    if (!(await standing(q, me, post, k)).may.shelve) throw new Refuse(Sx('SayOnlyThePeopleThisTaskIsGivenToAndItsCreatorP5ou4', "Only the people this task is given to, and its creator, put it away"));
    const on = body.on !== false, client = await pool.connect(), run = async (sql, args) => (await client.query(sql, args)).rows;
    try {
      await client.query('BEGIN'); await client.query('SELECT pg_advisory_xact_lock(64167)');
      const live = await run(`SELECT id FROM mench.links WHERE type = $1 AND post_in = $2 AND post_out = $2 AND user_out IS NULL`, [k.archive, post.id]);
      let chains = 0;
      if (on && !live.length) { await run(`SELECT mench.append($1, $2, $3, p_user_in => $2, p_post_in => $4, p_post_out => $4)`, [site.id, me.id, k.archive, post.id]); chains++; }
      if (!on) for (const l of live) { await run(`SELECT mench.append($1, $2, $3, p_voids => $4)`, [site.id, me.id, VOID, l.id]); chains++; }
      await client.query('COMMIT');
      return { ok: true, hashtag: post.hashtag, archived: on, chains };
    } catch (e) { await client.query('ROLLBACK').catch(() => {}); throw e; } finally { client.release(); }
  }
  // A workspace's ⋯ (Shervin, 8 December), for its maker or an administrator:
  //   archive / unarchive   an @ArchivedTasks link to the workspace from the member, voided to bring it back; its tasks go
  //                         to Archived with it
  //   duplicate             a new workspace with its name (and "copy"), picture and description, and the same members
  //   delete                every link to and from it voided (its place under @workspace, its members), then the user
  //                         itself; its tasks stay, without it
  async function workspaceDo(site, me, verb, body) {
    if (!me) throw new Refuse(Sx('SaySignInFirst', "Sign in first"));
    if (!allowed('set', me.id, 900)) throw new Say(Sx('SayThatIsALotOfChangesInOneHourTryAgainALittleL74kj', "That is a lot of changes in one hour. Try again a little later"));
    const k = await ready();
    const [w] = await q(`SELECT u.id, u.handle, u.name, u.cover, u.bio, u.creator, u.version FROM mench.users u JOIN mench.links l ON l.user_out = u.id AND l.user_in = $2 AND l.type = $3 AND l.post_in IS NULL AND l.post_out IS NULL WHERE lower(u.handle) = lower($1) LIMIT 1`, [handleOf(body.workspace), k.workspace, INCLUDE]);
    if (!w) throw new Say(Sx('SayThatIsNotATeam', "That is not a team"));
    if (N(w.creator) !== me.id && !me.admin) throw new Refuse(Sx('SayOnlyTheMemberWhoMadeChangesIt9h26', "Only the member who made {} changes it", w.name));
    if (verb === 'duplicate') {
      const made = await newWorkspace(site, me, { name: String(w.name).slice(0, 74) + ' copy', cover: w.cover || '', bio: String(w.bio || '').split('\n').slice(0, 20).join('\n') });
      const [nw] = await q(`SELECT id FROM mench.users WHERE lower(handle) = lower($1)`, [made.handle]);
      const folk = await q(`SELECT DISTINCT user_out FROM mench.links WHERE type = $1 AND user_in = $2 AND user_out <> $3 AND post_in IS NULL AND post_out IS NULL`, [INCLUDE, w.id, me.id]);
      let chains = made.chains;
      if (nw && folk.length) { const client = await pool.connect();
        try { await client.query('BEGIN'); await client.query('SELECT pg_advisory_xact_lock(64167)');
          for (const f of folk) { await client.query(`SELECT mench.append($1, $2, $3, p_user_in => $4, p_user_out => $5, p_num => 0)`, [site.id, me.id, INCLUDE, nw.id, f.user_out]); chains++; }
          await client.query('COMMIT'); } catch (e) { await client.query('ROLLBACK').catch(() => {}); throw e; } finally { client.release(); } }
      return { ok: true, handle: made.handle, chains };
    }
    if (!['archive', 'unarchive', 'delete'].includes(verb)) throw new Say(Sx('SayThatIsNotSomethingATeamDoes', "That is not something a team does"));
    if (verb !== 'delete' && !k.archive) throw new Say(Sx('SayArchivingIsBeingPreparedTryAgainInAMinute117y', "Archiving is being prepared. Try again in a minute"));
    const client = await pool.connect(), run = async (sql, args) => (await client.query(sql, args)).rows;
    try {
      await client.query('BEGIN'); await client.query('SELECT pg_advisory_xact_lock(64167)');
      let chains = 0;
      const live = k.archive ? await run(`SELECT id FROM mench.links WHERE type = $1 AND user_out = $2 AND user_in IS NOT NULL AND post_in IS NULL AND post_out IS NULL`, [k.archive, w.id]) : [];
      if (verb === 'archive' && !live.length) { await run(`SELECT mench.append($1, $2, $3, p_user_in => $2, p_user_out => $4)`, [site.id, me.id, k.archive, w.id]); chains++; }
      if (verb === 'unarchive') for (const l of live) { await run(`SELECT mench.append($1, $2, $3, p_voids => $4)`, [site.id, me.id, VOID, l.id]); chains++; }
      if (verb === 'delete') {
        for (const l of await run(`SELECT id FROM mench.links WHERE (user_in = $1 OR user_out = $1) AND post_in IS NULL AND post_out IS NULL ORDER BY id`, [w.id])) { await run(`SELECT mench.append($1, $2, $3, p_voids => $4)`, [site.id, me.id, VOID, l.id]); chains++; }
        if (w.version) { await run(`SELECT mench.append($1, $2, $3, p_voids => $4)`, [site.id, me.id, VOID, w.version]); chains++; }
      }
      await client.query('COMMIT');
      return { ok: true, handle: w.handle, chains };
    } catch (e) { await client.query('ROLLBACK').catch(() => {}); throw e; } finally { client.release(); }
  }
  // A copy: a new post with the same words, title first, limits and all, as the member who asks reads them. It starts
  // Pending, with none of the old one's checks, time or comments.
  async function duplicate(site, me, body) {
    if (!me) throw new Refuse(Sx('SaySignInFirst', "Sign in first"));
    if (!allowed('made', me.id, 200)) throw new Say(Sx('SayThatIsALotOfTasksAndCommentsInOneHourTryAgai588u', "That is a lot of tasks and comments in one hour. Try again a little later"));
    await ready();
    const [row] = await q(`SELECT ${CARD}, (${isOpen('$2')}) AS open, ${GRANTED('p', '$3')} AS granted FROM mench.posts p WHERE lower(p.hashtag) = lower($1)`, [tag(body.task), LIMITS, me.id]);
    if (!row || !may(row, me)) throw new Say(Sx('SayThatTaskNoLongerExists', "That task no longer exists"));
    const [c] = await present([row]);
    if (!c || c.closed) throw new Say(Sx('SayThatTaskCannotBeReadHere', "That task cannot be read here"));
    const text = ((c.title || '') + '\n' + String(c.text || '')).replace(/\s+$/, '');
    await social.guard(me, text);
    const done = await pub.publish(pool, q, { site, me, text });
    try { await wake(site, me, done); } catch (e) { /* as above */ }
    return { ok: true, hashtag: done.hashtag, chains: done.chains };
  }

  // A stretch of time written by hand (body: task, start, end: two moments), by a member who is on the task
  async function addTime(site, me, body) {
    if (!me) throw new Refuse(Sx('SaySignInFirst', "Sign in first"));
    if (!allowed('set', me.id, 900)) throw new Say(Sx('SayThatIsALotOfChangesInOneHourTryAgainALittleL74kj', "That is a lot of changes in one hour. Try again a little later"));
    const k = await ready();
    if (!k.time) throw new Say(Sx('SayTimeTrackingIsBeingPreparedTryAgainInAMinute2env', "Time tracking is being prepared. Try again in a minute"));
    const a = Date.parse(String(body.start || '')), b = Date.parse(String(body.end || ''));
    if (isNaN(a) || isNaN(b)) throw new Say(Sx('SaySayWhenItBeganAndWhenItEnded', "Say when it began and when it ended"));
    if (b <= a) throw new Say(Sx('SayItHasToEndAfterItBegan', "It has to end after it began"));
    if (b - a > 86400000) throw new Say(Sx('SayOneEntryHoldsADayAtMostAddOneForEachDay5ega', "One entry holds a day at most. Add one for each day"));
    if (a < Date.parse('2000-01-01') || b > Date.now() + 300000) throw new Say(Sx('SayTimeCanBeAddedForThePastNotForWhatHasNotHapp1am4', "Time can be added for the past, not for what has not happened yet"));
    const client = await pool.connect(), run = async (sql, args) => (await client.query(sql, args)).rows;
    try {
      await client.query('BEGIN');
      await client.query('SELECT pg_advisory_xact_lock(64167)');
      const [task] = await run(`SELECT p.id, p.hashtag, p.creator, (${isOpen('$2')}) AS open, ${GRANTED('p', '$3')} AS granted FROM mench.posts p WHERE lower(p.hashtag) = lower($1)`, [tag(body.task), LIMITS, me.id]);
      if (!task) throw new Say(Sx('SayThatTaskNoLongerExists', "That task no longer exists"));
      if (!may(task, me)) throw new Refuse(Sx('SayThatTaskIsNotOpenToYou', "That task is not open to you"));
      if (!(await run(`SELECT 1 FROM mench.links WHERE post_in = $1 AND user_in = $2 AND user_out IS NULL AND post_out IS NULL LIMIT 1`, [task.id, k.todo])).length) throw new Say(Sx('SayIsNotATaskItDoesNotReferenceTodo55wl', "#{} is not a task: it does not reference @todo", task.hashtag));
      const stand = await standing(run, me, task, k);
      if (!stand.may.state) throw await notYours(run, stand, Sx('SayAddTimeToIt9zrp', "add time to it"));
      const done = await writeStretch(run, site, me, k, task, new Date(a).toISOString(), new Date(b).toISOString());
      await client.query('COMMIT');
      return { ok: true, entry: done.handle, hashtag: task.hashtag, chains: done.chains };
    } catch (e) { await client.query('ROLLBACK').catch(() => {}); throw e; } finally { client.release(); }
  }

  // A stretch taken away, by whoever wrote it or an administrator (body: entry, its handle; confirm). Nothing is taken
  // away on a bare request: the page asks first and says that it did. Its links are voided, then the user itself.
  async function removeTime(site, me, body) {
    if (!me) throw new Refuse(Sx('SaySignInFirst', "Sign in first"));
    if (!allowed('set', me.id, 900)) throw new Say(Sx('SayThatIsALotOfChangesInOneHourTryAgainALittleL74kj', "That is a lot of changes in one hour. Try again a little later"));
    const k = await ready();
    if (!k.time) throw new Say(Sx('SayTimeTrackingIsBeingPreparedTryAgainInAMinute2env', "Time tracking is being prepared. Try again in a minute"));
    if (!body.confirm) throw new Say(Sx('SayConfirmThatThisEntryIsToBeRemoved', "Confirm that this entry is to be removed"));
    const client = await pool.connect(), run = async (sql, args) => (await client.query(sql, args)).rows;
    try {
      await client.query('BEGIN');
      await client.query('SELECT pg_advisory_xact_lock(64167)');
      const [u] = await run(`SELECT u.id, u.handle, u.version, u.creator FROM mench.users u WHERE lower(u.handle) = lower($1)
        AND EXISTS (SELECT 1 FROM mench.links g WHERE g.type = $2 AND g.user_in = $3 AND g.user_out = u.id AND g.post_in IS NULL AND g.post_out IS NULL)`, [handleOf(body.entry), INCLUDE, k.time.list]);
      if (!u) throw new Say(Sx('SayThatEntryIsAlreadyGone', "That entry is already gone"));
      if (N(u.creator) !== me.id && !me.admin) throw new Refuse(Sx('SayOnlyWhoeverTrackedThisTimeOrAnAdministratorR55rf', "Only whoever tracked this time, or an administrator, removes it"));
      let chains = 0;
      for (const l of await run(`SELECT id FROM mench.links WHERE user_in = $1 OR user_out = $1 ORDER BY id`, [u.id])) { await run(`SELECT mench.append($1, $2, $3, p_voids => $4)`, [site.id, me.id, VOID, l.id]); chains++; }
      await run(`SELECT mench.append($1, $2, $3, p_voids => $4)`, [site.id, me.id, VOID, u.version]); chains++;
      await client.query('COMMIT');
      return { ok: true, entry: u.handle, chains };
    } catch (e) { await client.query('ROLLBACK').catch(() => {}); throw e; } finally { client.release(); }
  }

  return { Refuse, STATES, list, mineOpen, naming, mapped, one, setState, answer, create, comment, newWorkspace, member, ownsWorkspace, edit, assign, settle, adminOf: (me, post) => adminOf(q, me, post), addTime, removeTime, archive, duplicate, workspaceDo };
};
module.exports.asSent = asSent;
