  /* ---------- a change of a task shows as it is made ----------
     What somebody changes shows at once, in the list, in the window of the task and in the numbers beside them, and is written behind it. Until Mench has it, it lies over whatever the server answers (soonOver), so that
     nothing that was read meanwhile puts it back. The changes of one task are written one after the other, in the order they were made; those of several at the same time. Where the server says no, that one change goes
     again and the others stay. */
  const soon = { of: [], next: new Map(), timer: 0 };      // of: the changes, each { tag, set: what of the task is another, done: when it was written }; next: of each task what its next change waits for
  const KEEP = { keepalive: true };                         // (what was sent is written, though the page is closed in the same moment)
  const soonMe = () => ({ handle: ME.handle, name: ME.name || ME.handle, cover: ME.cover || '' });
  // a task as it is to be shown: what the server said of it, with what was changed here since that was read
  function soonOver(t) {
    if (!t) return t;
    Object.assign(t, t.had); t.had = {};
    for (const x of soon.of) if (x.tag === low(t.hashtag) && !(x.done && x.done <= t.read)) { x.on = true; for (const [k, v] of Object.entries(x.set)) { if (!(k in t.had)) t.had[k] = t[k]; t[k] = v; } }
    return t;
  }
  // The list and the window drawn from what the page holds. Nothing is asked for it. What is being chosen over them stays, on the field it belongs to
  function soonDraw() {
    for (const x of soon.of) x.on = false;
    if (tk.data) tk.data.tasks.forEach(soonOver); soonOver(tk.cur); soon.of = soon.of.filter(x => x.on || !x.done);
    const d = $('tdlg'); if (route()[0] === 'tasks') { tasksTree(); const side = sideKeep(); if (tasksLay()) { side(); taskSift(); massSync(); } }
    if (tk.cur && d && d.open) taskDraw(tk.cur, tk.open, true);
    taskPopTie();
  }
  /* The list drawn over itself: what says the same stays as it is, with its pictures, the focus on it and what is typed in it, and only what differs is changed. So it takes an instant, with hundreds of tasks and on a phone.
     Where there is no list to lay it over, or its head has another name, the whole page is drawn (false) */
  function tasksLay() {
    const had = $('main').querySelector('.tasks'), box = document.createElement('template'), head = appHead('tasks', '', taskNew()); if (!had || !tk.data || !tk.drawn || tk.drawn.head !== head) return false;
    box.innerHTML = tasksHtml(tk.data, true); soonLay(had, box.content.firstElementChild); tk.drawn = { head, rows: tk.rows }; return true;
  }
  // `b` laid over `a`. A task is found by its hashtag and a group by its name, whatever place they have now. The tree of the projects and the bar of the chosen tasks are drawn by themselves (spacesDraw, massSync)
  const soonKey = x => x.nodeType !== 1 ? x.nodeName : x.dataset.task && x.matches('li') ? 'task ' + x.dataset.task : x.id || x.getAttribute('aria-labelledby') || x.nodeName + ' ' + (x.classList[0] || '');
  function soonLay(a, b) {
    if (b.dataset.same !== undefined || a.matches('.tstree, #tmass')) return;
    for (const { name } of [...a.attributes]) if (!b.hasAttribute(name)) a.removeAttribute(name);
    for (const { name, value } of b.attributes) if (a.getAttribute(name) !== value) a.setAttribute(name, value);
    const were = new Map(), pairs = []; for (const x of a.childNodes) { const k = soonKey(x); if (were.has(k)) were.get(k).push(x); else were.set(k, [x]); }
    for (const y of [...b.childNodes]) pairs.push([(were.get(soonKey(y)) || []).shift(), y]);
    for (const x of [...were.values()].flat()) x.remove();
    let at = a.firstChild;
    for (const [x, y] of pairs) {
      if (!x) { a.insertBefore(y, at); continue; }
      if (at !== x && at && at.nextSibling === x) { const off = at; at = x; a.appendChild(off); }      // (one that left its place, and not all the others)
      if (at === x) at = x.nextSibling; else a.insertBefore(x, at);
      if (x.nodeType === 1) soonLay(x, y); else if (x.data !== y.data) x.data = y.data;
    }
  }
  // Read again once all of it is written and nothing is being chosen: what came with the change shows then, such as what opened again above it
  function soonRead() {
    clearTimeout(soon.timer);
    if (tk.menu || tk.pop || soon.of.some(x => !x.done)) { soon.timer = setTimeout(soonRead, 500); return; }
    if (route()[0] !== 'tasks') { taskAfter(); return; }
    stale = true; sync(); if (tk.cur && $('tdlg').open) taskOpen(tk.open);
  }
  // `changes`: [the hashtag of a task, what of it is another]. Shown, then written by `write`, whose answer is given back
  const soonShow = changes => { const of = changes.map(([tag, set]) => ({ tag: low(tag), set, done: 0 })); soon.of.push(...of); soonDraw(); return of; };
  const soonSaid = (of, ok) => { if (ok) for (const x of of) x.done = Date.now(); else { soon.of = soon.of.filter(x => !of.includes(x)); soonDraw(); } };
  async function soonDo(changes, write) {
    const of = soonShow(changes), before = of.map(x => soon.next.get(x.tag)), mine = Promise.all(before).then(write).catch(() => null);
    for (const x of of) soon.next.set(x.tag, mine);
    const r = await mine; for (const x of of) if (soon.next.get(x.tag) === mine) soon.next.delete(x.tag);
    soonSaid(of, !!r && r.ok); soonRead(); return r;
  }
  // What a request to change a task comes to, for whoever makes it: its status with the clocks that start and stop by it, its dates, its space, its place in the archive, and whom it is given to
  function soonSet(t, b) {
    const set = {}, now = new Date().toISOString(), k = t.tracked || { spent: 0, live: [] }, own = x => low(x.handle) === low(ME.handle);
    if (b.state) {
      Object.assign(set, { state: b.state, done: isDone(b.state) || undefined, stateAt: now, stateBy: soonMe() });
      if (b.state !== 'Working') { if (k.live.length) set.tracked = { spent: spentNow(k.spent, k.live.map(x => x.since)), live: [] }; }
      else if (t.forMe && !k.mine) set.tracked = { spent: k.spent, live: [...k.live, { handle: ME.handle, since: now }], mine: now };
    }
    for (const f of ['due', 'start']) if (f in b) set[f] = b[f];
    if ('repeats' in b) set.repeats = b.repeats || undefined;
    if ('space' in b) { const w = wsBy(b.space); set.space = w ? { handle: w.handle, name: w.name, cover: w.cover } : null; }
    if ('on' in b) set.archived = set.archivedMine = b.on || undefined;
    if (b.people) {
      const folk = new Map([...(tk.data ? tk.data.spaces : []).flatMap(w => w.members || []), ...(t.groupPeople || []), ...((tk.pop || {}).found || []), ...(tk.mass.found || []), ...t.people, soonMe()].map(u => [low(u.handle), u]));
      const people = b.people.map(h => folk.get(low(h)) || { handle: h, name: h, cover: '' }), me = people.some(own);
      Object.assign(set, { people, forMe: me || undefined, unassigned: !people.length || undefined, pick: !people.length || undefined, on: me || !!t.leads, dates: me || !!t.set });
    }
    return set;
  }
  // the one of theirs whose clock runs, where it is another than this: one runs at a time, so it is asked which before anything is shown
  const soonBusy = t => (tk.data && t.forMe && !(t.tracked && t.tracked.mine) && tk.data.tasks.find(x => x.tracked && x.tracked.mine && low(x.hashtag) !== low(t.hashtag))) || null;
  // and what it is set back to as they move over: Pending, but where somebody else is on the clock of it too
  const soonStops = t => { const others = t.tracked.live.filter(x => low(x.handle) !== low(ME.handle)); return others.length ? { tracked: { spent: t.tracked.spent + spentNow(0, [t.tracked.mine]), live: others } } : soonSet(t, { state: 'Pending' }); };
  // how many steps of a task are still open, as the page knows it: the server sets no task to Finished over them, but for whoever may
  const soonLeft = t => { const p = t.progress || (t.steps && typeof t.steps[0] === 'number' ? t.steps : null); return p && !given('MayFinishTasksEarly') ? p[1] - p[0] : 0; };
