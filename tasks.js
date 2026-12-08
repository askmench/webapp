// The task manager (the app @tasks), asked for by Shervin on 7 December 2026.
//
// A task is a post that references @todo. Nothing else makes it one, and nothing about it is kept off the ledger:
//   its people      the members it references (@Name, or ;@Name when it is private), with its author always among them
//   its workspace   a user it references that is placed under @workspace: a group of tasks
//   when it is due  the value of its link to @DueDate, written in the post as "@DueDate 2026-12-31"
//   its steps       the posts it leads to, and the posts those lead to: a template of steps is a post like any other,
//                   and every task that references it walks the same steps with checks of its own
//   its state       a link of one of the four types under @TaskStatus (Pending, Working, Finished, Cancelled), written by
//                   the member who set it: from them, at the post (the task, or one of its steps), in the task. Setting
//                   another voids the one before, so every change stays on the ledger, with who made it and when.
//                   A task with no state yet is Pending. A step is checked off when it is Finished; checking it off again
//                   writes Pending.
//   its comments    the posts that answer it (Public Reply, Community Notes, Private Reply)
// A task is private when it carries a limit, as every post with a limit is: sealed, and opened only by its author and the
// people its limits name (;@me makes it private to its author alone). Its comments carry the same limits.
'use strict';

module.exports = ({ pool, q, pub, LIMITS, OPEN, GRANTED, CARD, present, tree, openSealed, seal, freeHandle, idsOf, social, wake, ACTIVE }) => {
  const { Say } = pub;
  class Refuse extends Say {}
  const N = Number;
  const INCLUDE = 4230, FOLLOW = 3453406, USER = 12274, VOID = 44395, NEXT = 4228, POST = 12273, REPLY = 31834;
  const NAMED = 27984, ALL_OF = 43513, GRANT = 3453361;
  // the references that put a member on a post: Mention, Includes Any, Includes All, Admin User, User Include, User Notify
  const ASSIGN = [31835, NAMED, ALL_OF, GRANT, 7545, 10573];
  const ANSWERS = [REPLY, 42337, 1734047];                              // Public Reply, Community Notes, Private Reply: a task's comments
  const STATES = ['Pending', 'Working', 'Finished', 'Cancelled'];
  const MOST = 500, STEPS_MOST = 300, DEPTH = 40;
  const oneLine = (text, max) => String(text ?? '').replace(/\s+/g, ' ').trim().slice(0, max);
  const tag = s => String(s || '').trim().replace(/^#/, '');
  const handleOf = s => String(s || '').trim().replace(/^[;:_]?@/, '');
  const may = (r, me) => !!r && (r.open || N(r.creator) === me.id || r.granted);      // open to all, written by them, or naming them
  const isOpen = at => OPEN.replace('$L', at);

  // the users this app reads, found by the handles they were born with (registry.js writes them), so renaming one moves nothing
  async function ids() {
    const want = ['todo', 'workspace', 'DueDate', ...STATES], got = await idsOf(q, want);
    const missing = want.map(h => h.toLowerCase()).filter(h => !got[h]);
    if (missing.length) for (const r of await q(`SELECT lower(handle) AS h, min(id) AS id FROM mench.users WHERE lower(handle) = ANY($1) GROUP BY 1`, [missing])) got[r.h] = Number(r.id);      // a user written by hand (Shervin made @workspace himself) is found by the handle it has today
    const k = { todo: got.todo, workspace: got.workspace, due: got.duedate, state: {} };
    for (const s of STATES) k.state[s] = got[s.toLowerCase()];
    if (!k.todo || !k.workspace || !k.due || STATES.some(s => !k.state[s])) return null;
    k.stateIds = STATES.map(s => k.state[s]);
    k.stateOf = new Map(STATES.map(s => [k.state[s], s]));
    return k;
  }
  const ready = async () => { const k = await ids(); if (!k) throw new Say('Tasks are being prepared. Try again in a minute'); return k; };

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
        EXISTS (SELECT 1 FROM mench.links m WHERE m.type = $4 AND m.user_in = u.id AND m.user_out = $2 AND m.post_in IS NULL AND m.post_out IS NULL) AS member
      FROM mench.links w JOIN mench.users u ON u.id = w.user_out
      WHERE w.type = $4 AND w.user_in = $1 AND w.post_in IS NULL AND w.post_out IS NULL`, [k.workspace, me.id, FOLLOW, INCLUDE]);
    return new Map(rows.map(r => [N(r.id), { id: N(r.id), handle: r.handle, name: r.name || r.handle, cover: r.cover, creator: N(r.creator),
      mine: N(r.creator) === me.id, follows: !!r.follows, member: !!r.member }]));
  }

  // The steps of tasks: every post each leads to, level by level, each taken once, up to STEPS_MOST, and only those this
  // member may open (a post behind a limit is left out with everything only it leads to). root id → [step ids], in order.
  async function stepsOf(run, roots, me) {
    const seen = new Map(roots.map(r => [String(r), [String(r)]])), front = new Map(roots.map(r => [String(r), [String(r)]]));
    const opened = new Set(roots.map(String));
    for (let level = 0; level < DEPTH; level++) {
      const from = [...new Set([...front.values()].flat())];
      if (!from.length) break;
      const kids = new Map(), fresh = new Set();
      for (const e of await run(`SELECT post_in, post_out FROM mench.links WHERE type = $1 AND post_in = ANY($2::bigint[]) AND post_out IS NOT NULL AND user_in IS NULL AND user_out IS NULL ORDER BY num NULLS LAST, id`, [NEXT, from])) {
        const a = String(e.post_in), b = String(e.post_out);
        if (!kids.has(a)) kids.set(a, []);
        kids.get(a).push(b);
        if (!opened.has(b)) fresh.add(b);
      }
      if (fresh.size) for (const r of await run(`SELECT p.id, p.creator, (${isOpen('$2')}) AS open, ${GRANTED('p', '$3')} AS granted FROM mench.posts p WHERE p.id = ANY($1::bigint[])`, [[...fresh], LIMITS, me.id]))
        if (may(r, me)) opened.add(String(r.id));
      for (const [root, nodes] of front) {
        const list = seen.get(root), next = [];
        for (const n of nodes) for (const c of kids.get(n) || []) if (opened.has(c) && !list.includes(c) && list.length <= STEPS_MOST) { list.push(c); next.push(c); }
        front.set(root, next);
      }
    }
    return new Map([...seen].map(([root, list]) => [root, list.slice(1)]));
  }

  // The live state of each post within each task: "task:post" → { state, link, by }
  async function statesOf(run, taskIds, k) {
    const out = new Map();
    if (taskIds.length) for (const r of await run(`SELECT id, post_in, post_out, type, user_in FROM mench.links WHERE post_out = ANY($1::bigint[]) AND type = ANY($2::bigint[]) AND user_out IS NULL ORDER BY id`, [taskIds, k.stateIds]))
      out.set(String(r.post_out) + ':' + String(r.post_in), { state: k.stateOf.get(N(r.type)), link: String(r.id), by: N(r.user_in) });
    return out;
  }

  // What a list of tasks shows: each as a card, with its due date, workspace, people, state and steps done
  async function describe(rows, me, k, spaces) {
    if (!rows.length) return [];
    const ids = rows.map(r => r.id), cards = new Map((await present(rows)).map(c => [String(c.id), c]));
    const refs = await q(`SELECT l.post_in, l.type, l.user_in, l.value FROM mench.links l WHERE l.post_in = ANY($1::bigint[]) AND l.user_in IS NOT NULL AND l.user_out IS NULL AND l.post_out IS NULL ORDER BY l.num NULLS LAST, l.id`, [ids]);
    const userIds = [...new Set([...refs.map(r => N(r.user_in)), ...rows.map(r => N(r.creator))])];
    const users = new Map((await q(`SELECT id, handle, name, coalesce(cover, '') AS cover FROM mench.users WHERE id = ANY($1::bigint[])`, [userIds])).map(u => [N(u.id), { handle: u.handle, name: u.name || u.handle, cover: u.cover }]));
    const people = new Set((await q(`SELECT user_out FROM mench.links WHERE type = $1 AND user_in = $2 AND user_out = ANY($3::bigint[]) AND post_in IS NULL AND post_out IS NULL`, [INCLUDE, ACTIVE, userIds])).map(r => N(r.user_out)));
    const states = await statesOf(q, ids, k), steps = await stepsOf(q, ids, me);
    const out = [];
    for (const r of rows) {
      const c = cards.get(String(r.id)), own = refs.filter(x => String(x.post_in) === String(r.id)), creator = N(r.creator);
      const dueLink = own.find(x => N(x.user_in) === k.due);
      let due = '';
      if (dueLink && dueLink.value) {
        const v = seal.isSealed(dueLink.value) ? await openSealed(creator, 'link', dueLink.value) : dueLink.value;
        const m = /^(\d{4}-\d{2}-\d{2})(?:[ T](\d{1,2}:\d{2}))?/.exec(String(v || '').trim());
        if (m && !isNaN(Date.parse(m[1]))) due = m[1] + (m[2] ? ' ' + m[2].padStart(5, '0') : '');
      }
      const named = own.filter(x => ASSIGN.includes(N(x.type)));
      const wsRef = named.find(x => spaces.has(N(x.user_in))), ws = wsRef ? spaces.get(N(wsRef.user_in)) : null;
      const who = [...new Set([creator, ...named.map(x => N(x.user_in)).filter(id => people.has(id))])];
      const st = states.get(String(r.id) + ':' + String(r.id)), list = steps.get(String(r.id)) || [];
      const done = list.filter(s => (states.get(String(r.id) + ':' + s) || {}).state === 'Finished').length;
      const on = creator === me.id || !!me.admin || named.some(x => N(x.user_in) === me.id) || (!!ws && (ws.mine || ws.member));
      out.push({ hashtag: r.hashtag, title: c ? c.title : '', author: c ? c.author : { handle: '', name: '' }, time: c ? c.time : null,
        due, state: st ? st.state : 'Pending', workspace: ws ? { handle: ws.handle, name: ws.name, cover: ws.cover } : null,
        people: who.map(id => users.get(id)).filter(Boolean), private: own.some(x => LIMITS.includes(N(x.type))) || undefined,
        steps: list.length ? [done, list.length] : undefined, on, mine: creator === me.id });
    }
    return out;
  }

  // The member's tasks: every task that they wrote, that names them, or that is in a workspace of theirs (one they made,
  // follow or are placed under), and that they may open. The newest first; the page sorts them by when they are due.
  async function list(site, me) {
    if (!me) return { signin: true };
    const k = await ids();
    if (!k) return { preparing: true };
    const spaces = await workspaces(q, me, k), theirs = [...spaces.values()].filter(w => w.mine || w.follows || w.member).map(w => w.id);
    const rows = await q(`SELECT ${CARD}, (${isOpen('$5')}) AS open, ${GRANTED('p', '$2')} AS granted FROM mench.posts p
      WHERE p.id IN (SELECT t.post_in FROM mench.links t WHERE t.user_in = $1 AND t.post_in IS NOT NULL AND t.user_out IS NULL AND t.post_out IS NULL)
        AND (p.creator = $2 OR EXISTS (SELECT 1 FROM mench.links r WHERE r.post_in = p.id AND r.type = ANY($3::bigint[]) AND (r.user_in = $2 OR r.user_in = ANY($4::bigint[])) AND r.user_out IS NULL AND r.post_out IS NULL))
      ORDER BY p.id DESC LIMIT ${MOST + 1}`, [k.todo, me.id, ASSIGN, theirs, LIMITS]);
    const tasks = await describe(rows.slice(0, MOST).filter(r => may(r, me)), me, k, spaces);
    // the workspaces to filter by: the member's own, and every other one their tasks are in
    const shown = new Set(theirs), onTasks = new Set(tasks.filter(t => t.workspace).map(t => t.workspace.handle.toLowerCase()));
    const left = [...spaces.values()].filter(w => shown.has(w.id) || onTasks.has(w.handle.toLowerCase()))
      .sort((a, b) => (b.mine - a.mine) || a.name.localeCompare(b.name));
    const members = new Map();
    const made = left.filter(w => w.mine).map(w => w.id);
    if (made.length) for (const r of await q(`SELECT m.user_in, u.handle, u.name, coalesce(u.cover, '') AS cover FROM mench.links m JOIN mench.users u ON u.id = m.user_out
        WHERE m.type = $1 AND m.user_in = ANY($2::bigint[]) AND m.post_in IS NULL AND m.post_out IS NULL ORDER BY m.id`, [INCLUDE, made])) {
      const key = N(r.user_in); if (!members.has(key)) members.set(key, []);
      members.get(key).push({ handle: r.handle, name: r.name || r.handle, cover: r.cover });
    }
    return { tasks, more: rows.length > MOST || undefined,
      workspaces: left.map(w => ({ handle: w.handle, name: w.name, cover: w.cover, mine: w.mine || undefined, follows: w.follows || undefined, member: w.member || undefined,
        members: w.mine ? members.get(w.id) || [] : undefined })) };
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
    // the steps: the tree the task leads to, as the post page walks it, with the state of each in this task
    const walk = await tree(site, row.hashtag, me);
    const live = await q(`SELECT l.post_in, l.type, l.user_in, c.time FROM mench.links l JOIN mench.chains c ON c.id = l.id
      WHERE l.post_out = $1 AND l.type = ANY($2::bigint[]) AND l.user_out IS NULL ORDER BY l.id`, [row.id, k.stateIds]);
    const byPost = new Map(live.map(l => [String(l.post_in), l]));
    const who = new Map((await q(`SELECT id, handle, name, coalesce(cover, '') AS cover FROM mench.users WHERE id = ANY($1::bigint[])`, [[...new Set(live.map(l => N(l.user_in)))]]))
      .map(u => [N(u.id), { handle: u.handle, name: u.name || u.handle, cover: u.cover }]));
    const stepsList = (walk ? walk.posts : []).filter(x => x.depth > 0 && !x.closed).map(x => {
      const l = byPost.get(String(x.id));
      return { hashtag: x.hashtag, title: x.title, text: x.text, known: x.known, files: x.files, depth: x.depth, parent: x.parent,
        state: l ? k.stateOf.get(N(l.type)) : 'Pending', by: l ? who.get(N(l.user_in)) : undefined, at: l ? l.time : undefined };
    });
    const own = byPost.get(String(row.id));
    // the comments: every post that answers it and that this member may open, oldest first
    const ans = await q(`SELECT ${CARD}, (${isOpen('$2')}) AS open, ${GRANTED('p', '$3')} AS granted FROM mench.posts p
      WHERE p.id IN (SELECT l.post_in FROM mench.links l WHERE l.post_out = $1 AND l.type = ANY($4::bigint[]) AND l.user_in IS NULL AND l.user_out IS NULL)
      ORDER BY p.id LIMIT 300`, [row.id, LIMITS, me.id, ANSWERS]);
    const comments = (await present(ans.filter(r => may(r, me)))).map(c => ({ hashtag: c.hashtag, title: c.title, text: c.text, known: c.known, files: c.files, author: c.author, time: c.time }));
    return { ...t, isTask, text: card.text, known: card.known, files: card.files, may: { state: t.on, edit: t.mine || !!me.admin },
      stateBy: own ? who.get(N(own.user_in)) : undefined, stateAt: own ? own.time : undefined,
      steps: stepsList, comments, history: await historyOf(row, me, k, stepsList, comments) };
  }

  // What happened to a task, the newest first: written, changed, each state set on it or on a step, each comment
  async function historyOf(row, me, k, steps, comments) {
    const rows = await q(`(SELECT c.id, c.time, c.creator, c.type, c.post_in, c.post_out FROM mench.chains c WHERE c.post_in = $1 AND c.type = $2 AND c.user_in IS NULL AND c.post_out IS NULL)
      UNION ALL (SELECT c.id, c.time, c.creator, c.type, c.post_in, c.post_out FROM mench.chains c WHERE c.post_out = $1 AND c.type = ANY($3::bigint[]))
      ORDER BY id LIMIT 600`, [row.id, POST, [...k.stateIds, ...ANSWERS]]);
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

  // Whether this member is on the task: its author, a member it names, or the maker or a member of its workspace
  async function onTask(run, me, task, k) {
    if (N(task.creator) === me.id || me.admin) return true;
    const [r] = await run(`SELECT EXISTS (SELECT 1 FROM mench.links r WHERE r.post_in = $1 AND r.user_in = $2 AND r.type = ANY($3::bigint[]) AND r.user_out IS NULL AND r.post_out IS NULL)
      OR EXISTS (SELECT 1 FROM mench.links r JOIN mench.users w ON w.id = r.user_in
        WHERE r.post_in = $1 AND r.type = ANY($3::bigint[]) AND r.user_out IS NULL AND r.post_out IS NULL
          AND EXISTS (SELECT 1 FROM mench.links g WHERE g.type = $4 AND g.user_in = $5 AND g.user_out = w.id AND g.post_in IS NULL AND g.post_out IS NULL)
          AND (w.creator = $2 OR EXISTS (SELECT 1 FROM mench.links m WHERE m.type = $4 AND m.user_in = w.id AND m.user_out = $2 AND m.post_in IS NULL AND m.post_out IS NULL))) AS yes`,
      [task.id, me.id, ASSIGN, INCLUDE, k.workspace]);
    return !!(r && r.yes);
  }

  // Set the state of a task, or of one of its steps (body: task, step?, state). Checking off a step moves the task along
  // by itself: the first step checked off makes a Pending task Working, the last one makes it Finished, and a step checked
  // off again takes a Finished task back to Working. A Cancelled task is left as it is. Each change is written by this member.
  async function setState(site, me, body) {
    if (!me) throw new Refuse('Sign in first');
    if (!allowed('set', me.id, 900)) throw new Say('That is a lot of changes in one hour. Try again a little later');
    const k = await ready();
    const want = STATES.find(s => s.toLowerCase() === String(body.state || '').toLowerCase());
    if (!want) throw new Say('Choose Pending, Working, Finished or Cancelled');
    const client = await pool.connect(), run = async (sql, args) => (await client.query(sql, args)).rows;
    const find = async h => (await run(`SELECT p.id, p.hashtag, p.creator, (${isOpen('$2')}) AS open, ${GRANTED('p', '$3')} AS granted FROM mench.posts p WHERE lower(p.hashtag) = lower($1)`, [tag(h), LIMITS, me.id]))[0];
    try {
      await client.query('BEGIN');
      await client.query('SELECT pg_advisory_xact_lock(64167)');
      const task = await find(body.task);
      if (!task) throw new Say('That task no longer exists');
      if (!may(task, me)) throw new Refuse('That task is not open to you');
      if (!(await run(`SELECT 1 FROM mench.links WHERE post_in = $1 AND user_in = $2 AND user_out IS NULL AND post_out IS NULL LIMIT 1`, [task.id, k.todo])).length) throw new Say('#' + task.hashtag + ' is not a task: it does not reference @todo');
      if (!(await onTask(run, me, task, k))) throw new Refuse('Only the people on this task can change it');
      let node = task, list = null;
      if (body.step && tag(body.step).toLowerCase() !== task.hashtag.toLowerCase()) {
        node = await find(body.step);
        list = (await stepsOf(run, [task.id], me)).get(String(task.id)) || [];
        if (!node || !list.includes(String(node.id))) throw new Say('That is not a step of this task');
      }
      let chains = 0;
      const stateNow = async at => { const s = (await statesOf(run, [task.id], k)).get(String(task.id) + ':' + String(at.id)); return s ? s.state : 'Pending'; };
      const write = async (at, s) => {
        const had = await run(`SELECT id, type FROM mench.links WHERE post_in = $1 AND post_out = $2 AND type = ANY($3::bigint[]) AND user_out IS NULL ORDER BY id`, [at.id, task.id, k.stateIds]);
        const now = had.length ? k.stateOf.get(N(had[had.length - 1].type)) : 'Pending';
        if (now === s && had.length <= 1) return false;            // already so: nothing to write
        for (const h of had) { await run(`SELECT mench.append($1, $2, $3, p_voids => $4)`, [site.id, me.id, VOID, h.id]); chains++; }
        await run(`SELECT mench.append($1, $2, $3, p_user_in => $4, p_post_in => $5, p_post_out => $6)`, [site.id, me.id, k.state[s], me.id, at.id, task.id]); chains++;
        return true;
      };
      const changed = await write(node, want);
      if (changed && node !== task) {
        const was = await stateNow(task);
        if (was !== 'Cancelled') {
          const all = await statesOf(run, [task.id], k), done = list.every(id => (all.get(String(task.id) + ':' + id) || {}).state === 'Finished');
          if (done && was !== 'Finished') await write(task, 'Finished');
          else if (!done && was === 'Finished') await write(task, 'Working');
          else if (!done && was === 'Pending' && want === 'Finished') await write(task, 'Working');
        }
      }
      const task_state = await stateNow(task);
      await client.query('COMMIT');
      return { ok: true, chains, state: task_state, step: node !== task ? want : undefined };
    } catch (e) { await client.query('ROLLBACK').catch(() => {}); throw e; } finally { client.release(); }
  }

  // A new task, from the fields of the quick form: written as a post that reads like any other, and published as one.
  //   title, details, due (YYYY-MM-DD), workspace (a handle), people (handles), steps (a hashtag), private (true: ;@ for all)
  async function create(site, me, body) {
    if (!me) throw new Refuse('Sign in first');
    if (!allowed('made', me.id, 200)) throw new Say('That is a lot of tasks and comments in one hour. Try again a little later');
    const k = await ready();
    const title = oneLine(body.title, 200), details = pub.clean(String(body.details || '')).trim().slice(0, 8000), priv = !!body.private;
    if (!title) throw new Say('Give the task a title');
    const due = String(body.due || '').trim();
    if (due && (!/^\d{4}-\d{2}-\d{2}$/.test(due) || isNaN(Date.parse(due)) || due < '2000-01-01' || due > '2199-12-31')) throw new Say('A due date is a day, as 2026-12-31');
    const named = new Map((await q(`SELECT id, handle FROM mench.users WHERE id = ANY($1::bigint[])`, [[k.todo, k.due]])).map(u => [N(u.id), u.handle]));      // the handles they go by today
    const mark = priv ? ';@' : '@', lines = [title, ...(details ? [details] : []), '', '@' + (named.get(k.todo) || 'todo')];
    if (due) lines.push('@' + (named.get(k.due) || 'DueDate') + ' ' + due);
    if (body.steps) {
      const [s] = await q(`SELECT p.id, p.hashtag, p.creator, (${isOpen('$2')}) AS open, ${GRANTED('p', '$3')} AS granted FROM mench.posts p WHERE lower(p.hashtag) = lower($1)`, [tag(body.steps), LIMITS, me.id]);
      if (!s || !may(s, me)) throw new Say('#' + tag(body.steps) + ' is not a post you can use as steps');
      lines.push('#' + s.hashtag);
    }
    if (body.workspace) {
      const spaces = await workspaces(q, me, k), w = [...spaces.values()].find(x => x.handle.toLowerCase() === handleOf(body.workspace).toLowerCase());
      if (!w || !(w.mine || w.member || w.follows)) throw new Say('@' + handleOf(body.workspace) + ' is not a workspace of yours');
      lines.push(mark + w.handle);
    }
    const asked = [...new Set((Array.isArray(body.people) ? body.people : String(body.people || '').split(/[\s,]+/)).map(handleOf).filter(Boolean).map(h => h.toLowerCase()))].slice(0, 30);
    const found = asked.length ? await q(`SELECT id, handle FROM mench.users WHERE lower(handle) = ANY($1)`, [asked]) : [];
    const missing = asked.filter(h => !found.some(f => f.handle.toLowerCase() === h));
    if (missing.length) throw new Say('@' + missing[0] + ' is not on Mench');
    for (const f of found) if (N(f.id) !== me.id) lines.push(mark + f.handle);
    if (priv) lines.push(';@' + me.handle);
    const text = lines.join('\n');
    await social.guard(me, text);
    const done = await pub.publish(pool, q, { site, me, text });
    try { await wake(site, me, done); } catch (e) { /* an AI that could not answer says so in its own log */ }
    return { ok: true, hashtag: done.hashtag, chains: done.chains };
  }

  // A comment: a reply to the task that carries the task's own limits, so a private task's comments are as private as it is
  async function comment(site, me, body) {
    if (!me) throw new Refuse('Sign in first');
    if (!allowed('made', me.id, 200)) throw new Say('That is a lot of tasks and comments in one hour. Try again a little later');
    const words = pub.clean(String(body.text || '')).replace(/\s+$/, '');
    if (!words.trim()) throw new Say('Write a comment first');
    if (words.length > 8000) throw new Say('That is too long for one comment: 8,000 characters at most');
    const [task] = await q(`SELECT p.id, p.hashtag, p.creator, (${isOpen('$2')}) AS open, ${GRANTED('p', '$3')} AS granted FROM mench.posts p WHERE lower(p.hashtag) = lower($1)`, [tag(body.task), LIMITS, me.id]);
    if (!task) throw new Say('That task no longer exists');
    if (!may(task, me)) throw new Refuse('That task is not open to you');
    const t = await pub.types(q), markOf = id => { const x = t.byId.get(id); return x && x.prefix !== null ? x.prefix + x.sign : null; };
    const limits = await q(`SELECT l.type, u.handle FROM mench.links l JOIN mench.users u ON u.id = l.user_in WHERE l.post_in = $1 AND l.type = ANY($2::bigint[]) AND l.user_out IS NULL AND l.post_out IS NULL ORDER BY l.num NULLS LAST, l.id`, [task.id, [...LIMITS, GRANT]]);
    const kept = [...new Set(limits.map(r => markOf(N(r.type)) ? markOf(N(r.type)) + r.handle : null).filter(Boolean))];
    const text = [words, (markOf(REPLY) || '+#') + task.hashtag, ...kept].join('\n');
    await social.guard(me, text);
    const done = await pub.publish(pool, q, { site, me, text });
    try { await wake(site, me, done); } catch (e) { /* as above */ }
    return { ok: true, hashtag: done.hashtag, chains: done.chains };
  }

  // A new workspace: a user written by this member, placed under @workspace, with its maker placed under it as its first member
  async function newWorkspace(site, me, body) {
    if (!me) throw new Refuse('Sign in first');
    if (!allowed('made', me.id, 200)) throw new Say('That is a lot in one hour. Try again a little later');
    const k = await ready();
    const name = oneLine(body.name, 80);
    if (name.length < 2) throw new Say('Name the workspace');
    const client = await pool.connect(), run = async (sql, args) => (await client.query(sql, args)).rows;
    try {
      await client.query('BEGIN');
      await client.query('SELECT pg_advisory_xact_lock(64167)');
      const handle = await freeHandle(run, name);
      const [{ id }] = await run(`SELECT mench.append($1, $2, $3, p_value => $4) AS id`, [site.id, me.id, USER, '@' + handle + '\nfar fa-folder-open\n' + name]);
      await run(`SELECT mench.append($1, $2, $3, p_user_in => $4, p_user_out => $5)`, [site.id, me.id, INCLUDE, k.workspace, id]);
      await run(`SELECT mench.append($1, $2, $3, p_user_in => $4, p_user_out => $5)`, [site.id, me.id, INCLUDE, id, me.id]);
      await client.query('COMMIT');
      return { ok: true, handle, name, chains: 3 };
    } catch (e) { await client.query('ROLLBACK').catch(() => {}); throw e; } finally { client.release(); }
  }

  // A member placed under a workspace, or taken from it, by the workspace's maker: members open its private tasks
  async function member(site, me, body) {
    if (!me) throw new Refuse('Sign in first');
    if (!allowed('set', me.id, 900)) throw new Say('That is a lot of changes in one hour. Try again a little later');
    const k = await ready();
    const client = await pool.connect(), run = async (sql, args) => (await client.query(sql, args)).rows;
    try {
      await client.query('BEGIN');
      await client.query('SELECT pg_advisory_xact_lock(64167)');
      const [w] = await run(`SELECT u.id, u.handle, u.creator FROM mench.users u JOIN mench.links g ON g.user_out = u.id AND g.type = $2 AND g.user_in = $3 AND g.post_in IS NULL AND g.post_out IS NULL
        WHERE lower(u.handle) = lower($1)`, [handleOf(body.workspace), INCLUDE, k.workspace]);
      if (!w) throw new Say('@' + handleOf(body.workspace) + ' is not a workspace');
      if (N(w.creator) !== me.id && !me.admin) throw new Refuse('Only the maker of @' + w.handle + ' adds and removes its members');
      const [u] = await run(`SELECT u.id, u.handle FROM mench.users u WHERE lower(u.handle) = lower($1)
        AND EXISTS (SELECT 1 FROM mench.links a WHERE a.type = $2 AND a.user_in = $3 AND a.user_out = u.id AND a.post_in IS NULL AND a.post_out IS NULL)`, [handleOf(body.handle), INCLUDE, ACTIVE]);
      if (!u) throw new Say('@' + handleOf(body.handle) + ' is not a member of Mench');
      const had = await run(`SELECT id FROM mench.links WHERE type = $1 AND user_in = $2 AND user_out = $3 AND post_in IS NULL AND post_out IS NULL`, [INCLUDE, w.id, u.id]);
      let chains = 0;
      if (body.remove) {
        if (N(u.id) === N(w.creator)) throw new Say('The maker of a workspace stays in it');
        for (const h of had) { await run(`SELECT mench.append($1, $2, $3, p_voids => $4)`, [site.id, me.id, VOID, h.id]); chains++; }
      } else if (!had.length) { await run(`SELECT mench.append($1, $2, $3, p_user_in => $4, p_user_out => $5)`, [site.id, me.id, INCLUDE, w.id, u.id]); chains++; }
      await client.query('COMMIT');
      return { ok: true, chains, handle: u.handle };
    } catch (e) { await client.query('ROLLBACK').catch(() => {}); throw e; } finally { client.release(); }
  }

  return { Refuse, STATES, list, one, setState, create, comment, newWorkspace, member };
};
