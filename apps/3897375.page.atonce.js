  /* ---------- what is changed of a task shows at once ----------
     In the list, in its window and in the number beside Tasks, as somebody presses. The server is told behind that (atOnce, page/atonce.js).

     Two readings are kept as the server gave them, each with when it was asked for: the list (tk.base) and the task in the window (tk.own). What the page shows, tk.data and tk.cur, is made of the two with what was
     changed here since laid over them. So nothing has to be remembered of how a task was: what the server refuses is taken back by making both again without it.

     What follows from a change on the server follows from it here by the same rules (setState, follow and assign in apps/3897375.js): a clock stops as another starts, and starts with the first line somebody checks, an area is checked once everything under it is,
     a finished task opens again with one of its steps. Where the two differ after all, the next reading says what is so. */
  const meNow = () => ({ handle: ME.handle, name: ME.name || ME.handle, cover: ME.cover || '' }), isWho = h => u => low(u.handle) === low(h), isTask = tag => t => low(t.hashtag) === low(tag);
  /* What the rules of Tasks say of a task, where these are the measures (3897375.rules.js): as the server read them for the space it is in, or for a task in none. Until they were read everything holds: a task is kept to its
     people, and what may not be is shown only once the server said that it is */
  const IS_SO = { '<': (a, b) => a < b, '>': (a, b) => a > b, '<=': (a, b) => a <= b, '>=': (a, b) => a >= b, '=': (a, b) => a === b };
  const goesBy = (t, what, is = {}) => { const g = t.goes || (tk.data && tk.data.goes && (tk.data.goes[low(t.space && t.space.handle)] || tk.data.goes[''])); return !g || (g[what] || []).some(r => r.every(([k, op, n]) => is[k] !== undefined && IS_SO[op](is[k], n))); };
  // A task that is being written has no hashtag until the server gave it one: it goes by ~ and a number, and what is changed of it meanwhile is told once it has its own
  const tkNew = new Map(), tagNow = tag => { const c = tkNew.get(low(tag)); return c && c.got ? c.got.hashtag : tag; }, tagSoon = async tag => { const c = tkNew.get(low(tag)); return !c ? tag : await c.done ? c.got.hashtag : ''; };
  // The list, taken as the server gave it. A task of which it says what it said before stays the one it was: its row is made once (taskRow), however often a list of hundreds is read and drawn again
  function tasksTake(r, at) {
    const had = new Map((tk.base ? tk.base.r.tasks : []).map(t => [t.hashtag, t])), said = t => t.said || (Object.defineProperty(t, 'said', { value: JSON.stringify(t) }), t.said);
    tk.base = { r: { ...r, tasks: r.tasks.map(t => { const was = had.get(t.hashtag); return was && said(was) === said(t) ? was : t; }) }, at }; tasksMake();
  }
  // What is changed of either is changed of a copy (rowOf): what the server gave stays as it was
  function tasksMake() {
    if (tk.own) tk.cur = laid('task', structuredClone(tk.own.r), tk.own.at);
    if (tk.base) { tk.data = laid('tasks', { ...tk.base.r, tasks: [...tk.base.r.tasks], spaces: tk.base.r.spaces.map(w => ({ ...w })) }, tk.base.at); tasksTree(); }
  }
  const rowOf = (r, tag) => { const i = r.tasks.findIndex(isTask(tag)); return i < 0 ? null : r.tasks[i] = structuredClone(r.tasks[i]); };
  // The task in the window; and until that was read, what its row in the list says of it, so that its window opens with a press too
  const taskNow = () => { const t = tk.cur || (tk.data ? tk.data.tasks : []).find(isTask(tagNow(tk.open))); return !t || t === tk.cur ? t || null : { ...t, coming: true, isTask: true, progress: t.steps, steps: [], comments: [], entries: [], text: '', may: { state: t.on, dates: t.dates, pick: !!t.pick, time: !!t.forMe } }; };
  // Both drawn as they now stand, where they stand. Whatever reads as before stays the element it is (drawIn), and a menu or a calendar that is open goes on hanging from its button
  function tasksShow() {
    tasksMake(); const box = document.querySelector('#main > .tasks'), d = $('tdlg');
    if (box && tk.base && route()[0] === 'tasks') { const rows = rows$.brief = new Map(), html = tasksHtml(tk.data); rows$.brief = null; drawIn(box, html, true, key => rows.get(key)()); tasksDrawn(); }
    const t = d && d.open && taskNow(); if (t) taskDraw(t, tk.open, true);
    popHold(); menuPaint();
  }
  const tasksSoon = () => { if (!tk.soon) tk.soon = requestAnimationFrame(() => { tk.soon = 0; tasksShow(); }); };      // (many at once: drawn once for all of them)
  // what is drawn by its own code around the rows: the tree beside them, what the box at the top finds, and the bar of the ones that are chosen
  function tasksDrawn() { spacesDraw(); if (taskFind.trim()) taskSift(); massSync(); }
  function popHold() {
    const p = tk.pop, m = tk.menu; if (m && m.btn.isConnected) m.btn.setAttribute('aria-expanded', 'true'); if (!p || !p.tag) return; const t = taskOf(p.tag); if (!t) return taskPopClose();
    if (!p.btn.isConnected) p.btn = (p.host === document.body && taskCell(p.what, t.hashtag)) || [...p.host.querySelectorAll('[data-tfield="' + p.what + '"]')].find(b => low(b.dataset.task) === low(t.hashtag)) || p.btn;
    if (p.btn.isConnected) p.btn.setAttribute('aria-expanded', 'true'); if (!p.dirty && p.saved !== undefined && p.saved !== (t[p.what] || '')) popDay(p, t);      // (a day that was refused, or another one meanwhile)
    taskPopDraw(); taskPopPlace();
  }

  /* What one change makes of one task, of a row of the list or of the one in the window (whole): { state, due, start, repeats, space, on, off, folk, away, yes }. on: who it is given to now, off: whom no longer, by
     handle, folk: everybody it is given to; away: put away, or brought back; yes: one a stranger gives the reader (asks) is theirs, as it is once they say where it stands */
  function clockOff(t, at, who) {
    const k = t.tracked, his = e => !who || low((e.by || e).handle) === low(who), since = iso => Math.max(0, (Date.parse(at) - Date.parse(iso)) / 1000); if (!k) return;
    k.spent += k.live.filter(his).reduce((sum, x) => sum + since(x.since), 0); k.live = k.live.filter(x => !his(x)); if (!k.live.some(isWho(ME.handle))) delete k.mine;
    for (const e of t.entries || []) if (!e.end && his(e)) Object.assign(e, { end: at, seconds: since(e.start) });
  }
  function clockOn(t, at) { const k = t.tracked = t.tracked || { spent: 0, live: [] }; k.live.push({ handle: ME.handle, since: at }); k.mine = at; if (t.entries) t.entries.unshift({ by: meNow(), start: at, mine: true }); }
  function taskAs(t, s, at, whole) {
    if (t.asks && (s.state || s.yes)) Object.assign(t, { asks: undefined, forMe: true });
    if (s.state) {
      if (s.state !== 'Working') clockOff(t, at); else if (t.forMe && !(t.tracked && t.tracked.mine) && (!whole || t.may.time)) clockOn(t, at);
      if (s.state !== t.state) { Object.assign(t, { state: s.state, done: isDone(s.state) || undefined, stateAt: at }); if (whole) t.stateBy = meNow(); }
    }
    for (const k of ['due', 'start', 'repeats']) if (s[k] !== undefined) t[k] = s[k];
    if (s.space !== undefined) { const w = wsBy(s.space); t.space = w ? { handle: w.handle, name: w.name, cover: w.cover } : null; delete t.groupPeople; }
    if (s.away !== undefined) t.archived = t.archivedMine = s.away || undefined;
    if (s.on || s.off || s.folk) {
      t.people = s.folk ? s.folk : s.off ? t.people.filter(u => !isWho(s.off)(u)) : t.people.some(isWho(s.on.handle)) ? t.people : [...t.people, s.on];
      const mine = t.people.some(isWho(ME.handle)), none = !t.people.length, w = t.space && wsBy(t.space.handle); if (!mine) t.asks = undefined;
      Object.assign(t, { forMe: (mine && !t.asks) || undefined, on: mine || !!t.leads, dates: t.edit || (mine && t.dates), unassigned: none || undefined, pick: (none && (t.mine || !!(w && w.member))) || undefined });
      if (whole) Object.assign(t.may, { state: t.on, dates: t.dates, pick: !!t.pick, time: mine });
    }
  }
  /* A line of the checklist of `t`, checked or opened again, and what stands above it: an area is checked once everything under it is, and opens with the first line under it that does, and so does the task. Once the
     server has answered, what it says it closed and opened counts (got). Gives by how much the lines that are done grew, of each task they are in */
  function stepAs(t, { tag, tin, state }, at, got) {
    const steps = t.steps || [], by = new Map(), here = s => low(s.hashtag) === low(tag) && (s.task || !tin || low(s.in) === low(tin)), open = () => { if (t.state === 'Finished') taskAs(t, { state: 'Pending' }, at, true); };
    const set = (s, now) => { const d = Number(isDone(now)) - Number(isDone(s.state)); if (now === s.state) return; by.set(low(s.in), (by.get(low(s.in)) || 0) + d); if (t.progress && isTask(s.in)(t)) t.progress[0] += d;
      for (const x of steps) if (x.task && x.steps && isTask(s.in)(x)) x.steps[0] += d; Object.assign(s, { state: now, at, by: meNow() }); };
    if (got) {
      const to = new Map([...(got.closed || []).map(h => [low(h), 'Finished']), ...(got.opened || []).map(h => [low(h), 'Pending'])]); for (const s of steps) if (here(s)) set(s, state); else if (to.has(low(s.hashtag)) && (s.task || !tin || low(s.in) === low(tin))) set(s, to.get(low(s.hashtag)));
      if (to.get(low(t.hashtag)) === 'Pending') open(); return by;
    }
    steps.forEach((s, i) => { if (!here(s)) return; set(s, state); const closing = isDone(state);
      for (let j = i - 1, d = s.depth; j >= 0 && d > 1; j--) { const up = steps[j]; if (up.depth >= d) continue; d = up.depth;
        if (up.task) { if (closing || up.state !== 'Finished') return; set(up, 'Pending'); } else if (!closing) { if (up.state === 'Finished') set(up, 'Pending'); }
        else { for (let k = j + 1; k < steps.length && steps[k].depth > d; k++) if (steps[k].depth === d + 1 && !isDone(steps[k].state)) return; if (!isDone(up.state)) set(up, 'Finished'); } }
      if (!closing) open(); });
    return by;
  }

  /* One change of a task: shown, and told behind that. `part`: which part of it, `s`: what it makes of it (taskAs). A status is one of a step too where the task is a step of another: on its line in the window, and in
     how far that one is in the list. more: how it is told (atOnce), and lay: what else it does to the two readings */
  function taskDo(tag, part, s, { on = [], lay, ...more } = {}) {
    const at = new Date().toISOString(), c = { on: ['task/' + low(tag), ...on], part, show: tasksShow, ...more };
    c.lay = (r, kind) => {
      if (kind !== 'tasks' && kind !== 'task') return; const now = tagNow(tag), it = isTask(now), list = kind === 'tasks', its = s.yes ? x => x.asks && isWho(s.yes)(x.author) : it, all = (list ? r.tasks : [r]).filter(its).map(x => (list ? rowOf(r, x.hashtag) : x)), counts = t => Number(!!t.forMe && !t.archived && !taskClosed(t) && !(t.space && r.spaces.some(w => w.archived && isWho(t.space.handle)(w))));
      if (list && all.length) c.counts = { tasks: 0 };
      for (const t of all) {
        const was = list && counts(t), shut = taskClosed(t); taskAs(t, s, at, !list); if (list) c.counts.tasks += counts(t) - was;
        if (list && !c.by && t.under && shut !== taskClosed(t)) c.by = new Map([[low(t.under.hashtag), shut ? -1 : 1]]);
      }
      const ran = s.over && (list ? r.tasks : [r]).find(x => x.tracked && x.tracked.mine && !it(x)); if (ran) { const x = list ? rowOf(r, ran.hashtag) : ran; clockOff(x, at, ME.handle); if (!x.tracked.live.length && x.state === 'Working') taskAs(x, { state: 'Pending' }, at, !list); }      // (one clock at a time: the one they were on goes back)
      if (!list && s.state && (r.steps || []).some(it)) c.by = stepAs(r, { tag: now, state: s.state }, at, c.got);
      if (lay) lay(r, kind, at, c); if (list && c.by) for (const [h, d] of c.by) { const p = d && rowOf(r, h); if (p && p.steps) { p.steps[0] = Math.max(0, Math.min(p.steps[1], p.steps[0] + d)); if (d < 0 && p.state === 'Finished' && p.on) taskAs(p, { state: 'Pending' }, at); } }
    };
    return c.done = atOnce(c), c;
  }
  // A page that is no list of tasks and shows some, such as a day of the Calendar, a goal or a list of Operations, is read again behind the window once all of it is told
  const tasksTold = () => { if (route()[0] !== 'tasks' && !untold()) taskAfter(); };

  /* A field of a task: { due }, { start }, { space }, { repeats, due }, one person put on it (on) or taken off (off), or everybody it is given to (folk). Who it is given to is told as the whole of it, so it is made as it leaves: as the server has it by
     then, with this one. And with all that waits, where the page is left */
  function peopleThen(tag, c, whole) {
    const it = isTask(tagNow(tag)), only = whole ? undefined : c, t = tk.own && it(tk.own.r) ? laid('task', structuredClone(tk.own.r), tk.own.at, only) : tk.base && laid('tasks', { tasks: tk.base.r.tasks.filter(it), spaces: [] }, tk.base.at, only).tasks.find(it);
    return (t || taskOf(tag)).people.map(u => u.handle);
  }
  function taskEdit({ task: tag, ...s }, { was, ...more } = {}) {
    const who = s.on ? s.on.handle : s.off, part = who ? 'people/' + low(who) : Object.keys(s)[0], had = more.quiet ? undefined : was || tkWas(tag, part, () => Object.fromEntries(['due', 'start'].filter(f => s[f] !== undefined).map(f => [f, (taskOf(tag) || {})[f] || ''])));
    return taskDo(tag, part, s, { to: '/api/tasks/edit', joins: true, was: had, body: (c, whole) => { const people = who || s.folk ? peopleThen(tag, c, whole) : null;
      return { task: tagNow(tag), ...(people ? { people, was: { people: s.folk ? (taskOf(tag).people || []).map(u => u.handle) : people.filter(h => low(h) !== low(who)).concat(s.off ? [who] : []) } } : { ...s, was: had }) }; }, yes: tasksTold, no: taskNewer((says, theirs) => taskEdit({ task: tag, ...s }, { ...more, was: theirs })), ...more }).done;
  }
  /* What the page showed of a field before it was changed here goes with the change (`was`): what somebody else set meanwhile, in that very second or while this device was asleep, is not written over without a word. They are shown the two, and theirs
     stands unless they want it as they said. Of many that are changed at once nobody is asked. Of a change that takes the place of one the server was not told yet it is what stood before that one */
  const tkWas = (tag, part, now) => { const c = undone.find(x => x.part === part && !x.left && x.on[0] === 'task/' + low(tag)); return c && c.was ? c.was : now(); };
  const taskNewer = again => r => {
    if (!r || !r.newer) return false; const day = d => (d ? dueLabel(d) : Tx('SayNoDay6dnz', "no day")), says = (x, side) => (x.field === 'state' ? (menuPairs('TaskStatus').find(([k]) => k === x[side]) || ['', x[side]])[1] : day(x[side]));
    newerAsk(r.newer, { says, set: true }).then(w => { if (w && w.stands === 'mine') again(w, { [r.newer.apart[0].field]: r.newer.apart[0].theirs }); }); taskAfter(); return true;
  };
  // One that nobody has taken by its reader; or one given to them, left
  function taskGive(tag, what) {
    toast(what === 'take' ? Tx('SayItIsYoursNow', "It is yours now") : Tx('SayYouLeftThisTask', "You left this {task}"));
    return taskDo(tag, 'people/' + low(ME.handle), what === 'take' ? { on: meNow() } : { off: ME.handle }, { to: '/api/tasks/assign', body: () => ({ task: tagNow(tag), [what]: true }), yes: tasksTold }).done;
  }
  // Whoever wrote one that waits for the reader's yes is let in: all that they ask of the reader is the reader's from then on
  function taskLetIn(tag, who) {
    toast(Tx('SayAcceptedItIsOneOfYourTasksNow17o5', "Accepted: it is one of your {tasks} now")); return taskDo(tag, 'yes', { yes: who }, { to: '/api/act', body: { verb: 'acceptMessages', entity: who, on: true }, yes: tasksTold }).done;
  }
  const taskShelve = (tag, away, more) => taskDo(tag, 'shelf', { away }, { to: '/api/tasks/archive', body: () => ({ task: tagNow(tag), on: away }), yes: tasksTold, ...more }).done;

  /* Its status, from the list, its window or a page that shows it. Two answers of the server are known before it gives them, and asked or waited for first: a member is on one clock at a time, so they choose; and a task is
     finished after its steps, so one with steps that are still open changes on the page only once the server has said that it may */
  const stepsIs = t => { const p = t.progress || t.steps || [0, 0]; return { open: p[1] - p[0] || 0, done: p[0] || 0 }; }, stepsLeft = t => stepsIs(t).open;
  async function taskSet({ task: tag, state, over = false }, more = {}) {
    const t = taskOf(tag), done = state === 'Finished', left = t && done ? stepsLeft(t) : 0, waits = left > 0 && !given('MayFinishTasksEarly') && goesBy(t, 'sealed', stepsIs(t)), ran = state === 'Working' && !over && t && t.forMe && route()[0] === 'tasks' && tk.data.tasks.find(x => x.tracked && x.tracked.mine && !isTask(t.hashtag)(x));
    if (ran) { if (!(await taskBusy({ hashtag: ran.hashtag, since: ran.tracked.mine }))) return false; over = true; }
    const well = k => { if (more.quiet) return; if (!k) ribbons(); toast(!k ? Tx('SayWellDoneItIs9i1b', "Well done! It is {}", W('Finished')) : k === 1 ? Tx('SayItIsOneOfItsStepsIsStillOpen89zi', "It is {}. One of its {steps} is still open", W('Finished')) : Tx('SayItIsOfItsStepsAreStillOpen6cpe', "It is {}. {} of its {steps} are still open", W('Finished'), k)); };
    if (done && !waits) well(left); else if (waits && !more.quiet) stateNot({}, { open: left, hashtag: t.hashtag });
    const { was: had = more.quiet ? undefined : tkWas(tag, 'state', () => (t ? { state: t.state } : undefined)), ...how } = more, asks = taskNewer((says, theirs) => taskSet({ task: tag, state, over }, { ...more, was: theirs }));
    const c = taskDo(tag, 'state', waits ? {} : { state, over }, { to: '/api/tasks/state', was: had, on: ran ? ['task/' + low(ran.hashtag)] : [], body: () => ({ task: tagNow(tag), state, was: had, ...(over ? { switch: true } : {}) }), no: r => asks(r) || (waits && !!r) || stateNot({ task: tag, state }, r), yes: r => {
      if (r.next) toast(done ? Tx('SayWellDoneItComesAgain6ktd', "Well done! It comes again: {}", repNext(r)) : Tx('SayItComesAgain5c7h', "It comes again: {}", repNext(r)), taskHref(r.next.hashtag), Tx('SayOpenTheNextOne', "Open the next one")); else if (r.opened && !more.quiet) openedSays(r.opened);
      if (waits) { well(r.left); taskAfter(); } else tasksTold(); }, ...how });
    return more.quiet ? c.done : true;
  }
  // the server knew more than the page: a clock on another task, or steps that are still open, which are shown
  function stateNot(body, r) {
    if (r && r.busy) { taskBusy(r.busy).then(yes => { if (yes) taskSet({ ...body, over: true }); }); return true; }
    if (!r || !r.open) return false; toast(r.error || leftSay(r.open)); if (r.hashtag && !tk.open && route()[0] === 'tasks') { history.pushState(null, '', taskHref(r.hashtag)); taskOpen(r.hashtag); } return true;
  }
  const openedSays = list => toast(list.length === 1 ? Tx('SayIsOpenAgain78cv', "{} is open again", stepCalled(list[0])) : Tx('SayOpenAgain92x3', "Open again: {}", list.map(stepCalled).join(', ')));

  /* The first line that whoever has a task checks starts their clock, as if they had set it to Working, where the rules say so and their clock runs on no other task (setState, apps/3897375.js). In the window, which knows how
     far the checklist is, and then in the list */
  function clockWith(r, kind, at, c, of) {
    if (kind === 'tasks') { const t = c.began && rowOf(r, of); if (t) taskAs(t, { state: 'Working' }, at); return; }
    if (!isTask(of)(r)) return; const got = c.got && typeof c.got.state === 'object' ? c.got.state : c.got; c.began = got ? !!got.tracking : !isDone(r.state) && !!r.forMe && !!r.may.time && !(r.tracked && r.tracked.mine) && !(tk.data ? tk.data.tasks : []).some(x => x.tracked && x.tracked.mine && !isTask(of)(x)) && goesBy(r, 'starts', stepsIs(r));
    if (c.began) taskAs(r, { state: 'Working' }, at, true);
  }
  const clockSays = c => { if (c.began) toast(Tx('SayYourClockRunsNowItStopsOnceYouSetThisTo1ivm', "Your clock runs now. It stops once you set this to {}", W('Finished'))); return c.done; };
  /* A line of the checklist: checked or opened again (state), or said yes or no to (say, where it asks: a no takes it out of the way, and a yes to one that is out of the way opens it again). A line that is a task has the one
     status it has as a task; any other is told of the task it is in (tin) */
  function stepDo({ tag, tin, sub, state, say }) {
    const root = tk.open, of = tin && !sub ? tin : tag, body = { task: of, ...(of === tag ? {} : { step: tag }), ...(say === undefined ? { state } : { say }) };
    const begins = state === 'Finished' && !sub && say === undefined;
    return clockSays(taskDo(root, 'step/' + low(tin) + '/' + low(tag), {}, { to: '/api/tasks/state', on: ['task/' + low(of)], body, no: r => { if (!r || !r.open) return false; toast(r.error || leftSay(r.open)); return true; }, yes: r => { tk.moved = true; if (r.opened) openedSays(r.opened); if (r.tracking && low(of) !== low(root)) taskAfter(); }, lay(r, kind, at, c) {
      if (kind === 'tasks') { const t = sub && state && rowOf(r, tag); if (t) taskAs(t, { state }, at); if (begins) clockWith(r, kind, at, c, of); return; }
      const all = (r.steps || []).filter(s => isTask(tag)(s) && (s.task || !tin || low(s.in) === low(tin))); let to = state; if (!all.length) return;
      if (say !== undefined) { to = say === 'no' ? 'Cancelled' : all[0].state === 'Cancelled' ? 'Pending' : all[0].state; for (const s of all) Object.assign(s, { said: say || undefined, saidBy: meNow(), saidAt: at }); }
      c.by = stepAs(r, { tag, tin: sub ? '' : tin, state: to }, at, c.got); if (begins) clockWith(r, kind, at, c, of);
    } }));
  }

  // What is written on a task: an update, the answer of a step, time by hand. Refused, it goes back into the box it was written in (back)
  const tellBack = (back, lost) => r => { back((r && r.error) || lost || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again")); return true; };
  function taskWrote(tag, text, back) {
    return taskDo(tag, '', {}, { to: '/api/tasks/comment', body: () => ({ task: tagNow(tag), text }), no: tellBack(back, Tx('SayThatDidNotReachTheServerYourUpdateIsStillHer6uwy', "That did not reach the server. Your update is still here: try again")), lay(r, kind, at, c) {
      if (kind === 'task' && isTask(tagNow(tag))(r) && !(c.got && r.comments.some(isTask(c.got.hashtag)))) r.comments.push({ hashtag: c.got ? c.got.hashtag : '', text, author: meNow(), time: at }); } }).done;
  }
  function taskAnswer(tag, step, body, back, whole) {      // whole: with all it asks for, so it counts as answered at once
    return clockSays(taskDo(tag, 'step/' + low(tag) + '/' + low(step), {}, { to: '/api/tasks/answer', body: { task: tag, step, ...body }, no: tellBack(back), yes: () => { tk.moved = true; if (!whole) taskAfter(); }, on: ['task/' + low(tk.open)], lay(r, kind, at, c) {
      if (kind !== 'task' || !whole) { if (kind === 'tasks') clockWith(r, kind, at, c, tag); return; } for (const s of (r.steps || []).filter(s => isTask(step)(s) && low(s.in) === low(tag))) if (s.ask && !s.ask.answer) s.ask.answer = { by: meNow(), comment: c.got ? c.got.comment : '' };
      c.by = stepAs(r, { tag: step, tin: tag, state: 'Finished' }, at, c.got && c.got.state); clockWith(r, kind, at, c, tag); } }));
  }
  // A stretch of time: written by hand (start, end), put right (entry, start, end) or taken away (entry, remove), with what it was before (was)
  function taskTimed(tag, { entry, start, end, remove }, was, back) {
    const long = (a, b) => (Date.parse(b) - Date.parse(a)) / 1000, by = (remove ? 0 : long(start, end)) - (was ? long(was.start, was.end) : 0);
    return taskDo(tag, entry ? 'time/' + entry : '', {}, { to: '/api/tasks/time', body: () => (remove ? { remove: entry, confirm: true } : { ...(entry ? { entry } : { task: tagNow(tag) }), start, end }), yes: tasksTold, ...(back ? { no: tellBack(back) } : {}), lay(r, kind, at, c) {
      const t = kind === 'tasks' ? rowOf(r, tagNow(tag)) : isTask(tagNow(tag))(r) && r; if (!t) return; const k = t.tracked = t.tracked || { spent: 0, live: [] }; k.spent = Math.max(0, k.spent + by); if (kind === 'tasks') return;
      const e = entry && t.entries.find(x => x.entry === entry); if (e && !remove) Object.assign(e, { start, end, seconds: long(start, end) }); else if (e) t.entries = t.entries.filter(x => x !== e); else if (!entry) t.entries.unshift({ by: meNow(), start, end, seconds: long(start, end), mine: true }); } }).done;
  }

  /* A task written: its row stands in the list at once, with what was said and chosen for it. `row`: what it holds; back: what becomes of the words where it is refused. Whatever needs its hashtag, its window too, waits
     for that (tagSoon) */
  function taskWrite(row, { to, body, yes, back }) {
    const tag = '~' + (tkNew.size + 1), c = taskDo(tag, '', {}, { to, body, no: back && tellBack(back, Tx('SayThatDidNotReachTheServerYourTaskIsStillHereT2646', "That did not reach the server. Your {task} is still here: try again")), yes: r => { tk.first.set(r.hashtag, false); tasksShow(); yes(r); tasksTold(); }, lay(r, kind, at, c) {
      if (kind !== 'tasks' || r.tasks.some(isTask(tagNow(tag)))) return; c.counts = { tasks: row.forMe ? 1 : 0 };
      r.tasks.unshift({ people: [], due: '', start: '', state: 'Pending', space: null, time: at, author: meNow(), mine: true, dates: true, set: true, edit: true, give: true, shelve: true, ...row, hashtag: tagNow(tag) }); } });
    tkNew.set(tag, c); tk.first.set(tag, false); return c;
  }
