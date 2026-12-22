  /* Several tasks changed at once (Shervin, 20 December 2026, 1:34 pm: "tasks are multi-selectable by having a checkbox,
     perhaps right before the status on the second line. Whenever a checkbox is selected, that entire task line is
     highlighted. At the very bottom, there is this mass editing menu that pops up ... their due date, their assignees,
     their groups ... to a specific due date, or to remove a due date ... or archive them all").

     The check of a row (taskRow) puts the task in tk.sel, and the bar at the foot of the list says how many are chosen and
     what can be done with them: their status set (22 December 2026), a due date set or removed, people put on them or
     taken off, the team they are in set or removed, and all of them archived (in Archived: brought back). Shift with a press chooses every row between two.

     Nothing here is a new way to change a task. Each chosen task is changed by the same request its own row sends
     (/api/tasks/state, /api/tasks/edit, /api/tasks/archive), one after the other, so every rule of who may change what holds for each task
     by itself: a task the member may not change is left as it was and counted, and the others are changed. Taking
     something off many tasks at once is confirmed in a second step. */
  const massTasks = () => (tk.data ? tk.data.tasks : []).filter(t => tk.sel.has(t.hashtag));
  const massRows = () => [...document.querySelectorAll('.tmain .trow[data-task]')].filter(li => !li.hidden && !li.closest('[hidden]'));
  const massMark = (li, on) => { li.classList.toggle('sel', on); const c = li.querySelector('[data-tsel]'); if (c) c.checked = on; if (on) tk.sel.add(li.dataset.task); else tk.sel.delete(li.dataset.task); };
  // the check in a group's heading (Shervin, 20 December 2026, 2:05 pm: "In their grouping, there should be a Select All
  // option ... which allows that when I select that, it selects all"): ticked when every task of the group that the search
  // left in is chosen, a dash when some are, in whatever view the groups are of
  const massGroupRows = g => [...g.querySelectorAll('.tlist > .trow[data-task]')].filter(li => !li.hidden);
  function massGroups() {
    for (const c of document.querySelectorAll('.tmain [data-tgsel]')) { const rows = massGroupRows(c.closest('.tgroup')), k = rows.filter(li => tk.sel.has(li.dataset.task)).length;
      c.checked = !!rows.length && k === rows.length; c.indeterminate = k > 0 && k < rows.length; c.disabled = !!tk.mass.busy; }
  }
  // the bar as the selection now stands: drawn again after every press and every time the list is
  function massSync() {
    const bar = $('tmass'), m = tk.mass;
    if (!bar) { tk.sel.clear(); m.panel = ''; return; }
    // a task that is no longer in the list shown (archived, done, another team's list) is no longer chosen
    const here = new Set([...document.querySelectorAll('.tmain .trow[data-task]')].map(li => li.dataset.task));
    for (const tag of [...tk.sel]) if (!here.has(tag)) tk.sel.delete(tag);
    const list = massTasks(), count = list.length;
    massGroups();
    if (!count) { m.panel = ''; m.found = null; bar.hidden = true; bar.innerHTML = ''; return; }
    const shelf = tk.view === 'archived', off = m.busy ? ' disabled' : '';
    const btn = (key, ic, label) => '<button type="button" class="tmb" data-tmass="' + key + '"' + (['state', 'due', 'people', 'workspace'].includes(key) ? ' aria-haspopup="dialog" aria-expanded="' + (m.panel === key) + '"' : '') + ' aria-label="' + esc(label) + '" title="' + esc(label) + '"' + off + '>' + ic + '<span>' + esc(label) + '</span></button>';
    bar.hidden = false;
    bar.innerHTML = '<div class="tmpanel" data-tmpanel role="dialog"' + (m.panel && !m.busy ? '' : ' hidden') + '></div>'
      + '<div class="tmbar" role="toolbar" aria-label="' + esc(W('TasksSelected')) + '">'
      + '<b class="tmn" aria-live="polite">' + (m.busy ? esc(m.busy) : count === 1 ? Hx('Say1Selected32kp', "1 selected") : Hx('SaySelected4dip', "{} selected", n(count))) + '</b>'
      + menuChoices('TasksSelected').filter(x => x.key === 'unarchive' ? shelf : x.key === 'archive' ? !shelf : true).map(x => btn(x.key, coverIcon(x.cover, 'circle-info'), x.name)).join('')
      + '<button type="button" class="tmb tmall" data-tmassall' + off + '>' + Hx('SaySelectAll', "Select all") + '</button>'
      + '<button type="button" class="tmb tmx" data-tmassclear aria-label="' + Hx('SayClearTheSelection', "Clear the selection") + '" title="' + Hx('SayClearTheSelection', "Clear the selection") + '"' + off + '>' + (icon('times') || '×') + '</button></div>';
    if (m.panel && !m.busy) massPanel();
  }
  // what one of the fields offers, above the bar
  function massPanel() {
    const el = document.querySelector('#tmass [data-tmpanel]'), m = tk.mass, list = massTasks(); if (!el) return;
    const x = icon('times') || '×', plus = icon('plus') || '+', tick = icon('check') || '✓';
    // the four statuses. Working starts its member's clock, and one clock runs at a time: it is set from a task's own line
    if (m.panel === 'state') {
      const now = new Set(list.map(t => t.state)), only = now.size === 1 ? [...now][0] : '';
      el.setAttribute('aria-label', W('TaskStatus'));
      el.innerHTML = '<p class="tpoph">' + esc(W('TaskStatus')) + '</p><div class="tmws ddmenu">' + inOrder('TaskStatus', T_STATES).map(s => '<button type="button" role="menuitemradio" aria-checked="' + (s === only) + '" data-tmstate="' + esc(s) + '"' + (s === 'Working' ? ' disabled' : '') + '>'
        + stateIcon(s) + '<span>' + esc(W(s)) + (s === 'Working' ? '<small>' + Hx('SayOneAtATimeFromItsOwnLine6am3', "one at a time, from its own line") + '</small>' : '') + '</span>' + (s === only ? tick : '') + '</button>').join('') + '</div>';
      return;
    }
    if (m.panel === 'due') {
      const had = list.filter(t => t.due).length;
      el.setAttribute('aria-label', W('DueDate'));
      el.innerHTML = '<p class="tpoph">' + esc(W('DueDate')) + '</p>'
        + '<div class="tmdue"><input class="field" type="date" data-tmdate aria-label="' + esc(W('DueDate')) + '" value="' + esc(m.date || dayOf(new Date())) + '">'
        + '<input class="field" type="time" data-tmtime aria-label="' + Hx('SayTheHourForADateThatHasOne51jj', "The hour, for a date that has one") + '" value="' + esc(m.time || '') + '"></div>'
        + '<div class="tcalb"><button type="button" class="btn line small" data-tmdo="duenone"' + (had ? '' : ' disabled') + '>' + Hx('SayRemoveDueDate', "Remove due date") + '</button>'
        + '<button type="button" class="btn small" data-tmdo="due">' + Hx('SaySet', "Set") + '</button></div>';
      return;
    }
    if (m.panel === 'workspace') {
      const now = new Set(list.map(t => t.workspace ? t.workspace.handle.toLowerCase() : '')), only = now.size === 1 ? [...now][0] : null, mine = wsMine();
      const row = (handle, inner, on, deep = 0) => '<button type="button" role="menuitemradio" style="--d:' + deep + '" aria-checked="' + on + '" data-tmws="' + esc(handle) + '">' + inner + (on ? tick : '') + '</button>';
      el.setAttribute('aria-label', W('workspace'));
      el.innerHTML = '<p class="tpoph">' + esc(W('workspace')) + '</p><div class="tmws ddmenu">' + mine.map(w => row(w.handle, wsIcon(w) + '<span>' + esc(w.name) + '</span>', only === w.handle.toLowerCase(), wsDeep(w, mine))).join('')
        + row('', '<span class="wsi ic">' + x + '</span><span>' + Hx('SayNone', "None") + '</span>', only === '') + '</div>'
        + (mine.length ? '' : '<p class="hint">' + Hx('SayYouHaveNoYetMakeOneWithTheButtonOnTheLeft30bo', "You have no {} yet. Make one with the button on the left.", (esc(W('workspace').toLowerCase()))) + '</p>');
      return;
    }
    if (m.panel === 'people') {
      // who is on any of them, with how many of them; then who can be put on all of them: the reader, the people of the
      // teams the chosen tasks are in, or whoever was searched for
      const on = new Map(), near = new Map(), low = h => String(h).toLowerCase();
      for (const t of list) { for (const u of t.people) { const k = low(u.handle), has = on.get(k) || { u, n: 0 }; has.n++; on.set(k, has); }
        for (const u of t.workspace ? (t.groupPeople || (wsBy(t.workspace.handle) || {}).members || []) : []) if (!near.has(low(u.handle))) near.set(low(u.handle), u); }
      const full = k => on.has(k) && on.get(k).n === list.length;
      const self = ME && !m.found && !full(low(ME.handle)) ? [{ handle: ME.handle, name: ME.name || ME.handle, cover: ME.cover || '' }] : [];
      const offered = [...self, ...(m.found || [...near.values()]).filter(u => !full(low(u.handle)) && !self.some(s => low(s.handle) === low(u.handle)))].slice(0, m.found ? 8 : 200);
      if (!el.querySelector('[data-tmq]')) { el.setAttribute('aria-label', Tx('SayGivenTo', "Given to"));
        el.innerHTML = '<input class="field" type="search" data-tmq placeholder="' + Hx('SaySearchEveryoneOn1urg', "Search everyone on {}", esc(SITE.name)) + '" aria-label="' + Hx('SaySearchForAMemberToPutOnTheSelectedTasks', "Search for a member to put on the selected tasks") + '" autocomplete="off"><div data-tmbody></div>'; }
      const typed = el.querySelector('[data-tmq]').value.trim();
      el.querySelector('[data-tmbody]').innerHTML = (on.size ? '<p class="tpoph">' + Hx('SayGivenTo', "Given to") + '</p><ul class="tpl">' + [...on.values()].sort((a, b) => b.n - a.n).map(({ u, n: k }) => '<li><span class="tpw">' + tpPerson(u) + '</span>'
          + (list.length > 1 ? '<small class="dim">' + Hx('SayOf0d97', "{} of {}", k, list.length) + '</small>' : '')
          + '<button type="button" class="ins" data-tmrm="' + esc(u.handle) + '" aria-label="' + Hx('SayTakeOffTheSelectedTasks32wq', "Take @{} off the selected tasks", esc(u.handle)) + '" title="' + Hx('SayTakeOffTheSelectedTasks', "Take off the selected tasks") + '">' + x + '</button></li>').join('') + '</ul>'
          + '<div class="tcalb"><button type="button" class="btn line small" data-tmdo="nobody">' + Hx('SayTakeEveryoneOff', "Take everyone off") + '</button></div>' : '')
        + (offered.length ? '<p class="tpoph">' + Hx('SayAdd', "Add") + '</p><ul class="tpl">' + offered.map(u => '<li><button type="button" class="tpw" data-tmadd="' + esc(u.handle) + '" aria-label="' + Hx('SayPutOnTheSelectedTasks9tjp', "Put @{} on the selected tasks", esc(u.handle)) + '">' + tpPerson(u) + plus + '</button></li>').join('') + '</ul>'
          : m.found && typed ? '<p class="hint">' + Hx('SayNobodyNewByThatName7zn1', "Nobody new by that name.") + '</p>' : '');
    }
  }
  /* One change, on every chosen task. `plan(t)` says what is asked for that task: null when it already is as wanted, or
     the body of the request. They are sent one after the other (each is a write under the ledger's one lock), the bar says
     how far it is, and at the end how many changed and, for the rest, why not, in the server's own words: it alone knows
     (a task a connection brought in keeps its dates and its team, whoever asks). */
  async function massRun(plan, url) {
    const m = tk.mass, list = massTasks(); if (m.busy || !list.length) return;
    const jobs = [], not = new Map(), no = why => not.set(why, (not.get(why) || 0) + 1);
    for (const t of list) { const body = plan(t); if (body) jobs.push(body); }
    if (!jobs.length) return toast(Tx('SayTheyAreThatWayAlready', "They are that way already"));
    let ok = 0;
    for (const [i, body] of jobs.entries()) {
      m.busy = Tx('SayChangingOf1wih', "Changing {} of {}…", i + 1, jobs.length); massSync();
      const r = await post(url || '/api/tasks/edit', body).catch(() => null);
      if (r && r.ok) ok++; else no((r && (r.error || (r.open && leftSay(r.open)))) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"));
      if (route()[0] !== 'tasks') break;      // they left Tasks: what was changed stays changed, the rest is left
    }
    m.busy = '';
    const bad = [...not.values()].reduce((a, b) => a + b, 0), why = [...not.entries()].sort((a, b) => b[1] - a[1]).map(x => x[0])[0];
    await taskAfter();
    massSync();
    toast(!bad ? (ok === 1 ? Tx('Say1TaskChanged3gyn', "1 task changed") : Tx('SayTasksChanged19k5', "{} tasks changed", n(ok))) : !ok ? (bad === 1 ? Tx('SayNotChanged6wvn', "Not changed: {}", why) : Tx('SayNoneOfTheChanged1wht', "None of the {} changed: {}", n(bad), why)) : Tx('SayChangedNot68cg', "{} changed, {} not: {}", n(ok), n(bad), why));
  }
  const massHas = (t, h) => t.people.some(u => u.handle.toLowerCase() === String(h).toLowerCase());
  async function massDo(what, arg) {
    const list = massTasks(), m = tk.mass, k = list.length;
    if (what === 'state') { const called = arg === 'Cancelled' ? list.filter(t => t.state !== arg).length : 0;      // called off: asked once more, as whatever takes something back is
      if (called > 1 && !(await sure(Tx('SaySetTasksTo1zu4', "Set {} tasks to {}?", n(called), W('Cancelled')), W('Cancelled')))) return;
      m.panel = ''; return massRun(t => t.state === arg ? null : { task: t.hashtag, state: arg }, '/api/tasks/state'); }
    if (what === 'due') { const el = document.querySelector('#tmass [data-tmpanel]'), d = el && el.querySelector('[data-tmdate]').value, h = el && el.querySelector('[data-tmtime]').value;
      if (!/^\d{4}-\d{2}-\d{2}$/.test(d || '')) return toast(Tx('SayChooseADayFirst', "Choose a day first"));
      const value = d + (/^\d{2}:\d{2}/.test(h || '') ? ' ' + h.slice(0, 5) : ''); m.panel = '';
      return massRun(t => t.due === value ? null : { task: t.hashtag, due: value }); }
    if (what === 'duenone') { const had = list.filter(t => t.due).length;
      if (!(await sure(had === 1 ? Tx('SayRemoveTheDueDateOf1Task8500', "Remove the due date of 1 task?") : Tx('SayRemoveTheDueDateOfTasks2296', "Remove the due date of {} tasks?", n(had)), Tx('SayRemove', "Remove")))) return;
      m.panel = ''; return massRun(t => !t.due ? null : { task: t.hashtag, due: '' }); }
    if (what === 'add') { m.found = null; return massRun(t => massHas(t, arg) ? null : { task: t.hashtag, people: [...t.people.map(u => u.handle), arg] }); }
    if (what === 'rm') { const had = list.filter(t => massHas(t, arg)).length;
      if (had > 1 && !(await sure(Tx('SayTakeOffTasks6dll', "Take @{} off {} tasks?", arg, n(had)), Tx('SayTakeOff', "Take off")))) return;
      return massRun(t => !massHas(t, arg) ? null : { task: t.hashtag, people: t.people.map(u => u.handle).filter(x => x.toLowerCase() !== arg.toLowerCase()) }); }
    if (what === 'nobody') { const had = list.filter(t => t.people.length).length;
      if (!(await sure(had === 1 ? Tx('SayTakeEveryoneOff1Task73wc', "Take everyone off 1 task?") : Tx('SayTakeEveryoneOffTasks5urs', "Take everyone off {} tasks?", n(had)), Tx('SayTakeOff', "Take off"), Tx('SayATaskGivenToNobodyWaitsUnderUnassignedForSom93wc', "A task given to nobody waits under Unassigned for someone of its team to take it.")))) return;
      return massRun(t => !t.people.length ? null : { task: t.hashtag, people: [] }); }
    if (what === 'workspace') { const to = String(arg || ''), same = t => (t.workspace ? t.workspace.handle : '').toLowerCase() === to.toLowerCase();
      if (!to) { const had = list.filter(t => t.workspace).length; if (!had) return toast(Tx('SayTheyAreThatWayAlready', "They are that way already"));
        if (!(await sure(had === 1 ? Tx('SayTake1TaskOutOfIts8jbk', "Take 1 task out of its {}?", W('workspace').toLowerCase()) : Tx('SayTakeTasksOutOfTheir02o0', "Take {} tasks out of their {}?", n(had), W('workspace').toLowerCase()), Tx('SayTakeOut', "Take out")))) return; }
      m.panel = ''; return massRun(t => same(t) ? null : { task: t.hashtag, workspace: to }); }
    if (what === 'archive' || what === 'unarchive') { const on = what === 'archive';
      if (on && !(await sure(k === 1 ? Tx('SayArchive1Task4ijs', "Archive 1 task?") : Tx('SayArchiveTasks4dtz', "Archive {} tasks?", n(k)), Tx('SayArchive', "Archive"), Tx('SayTheyLeaveTheseListsForWhereTheyCanBeBroughtB1hwq', "They leave these lists for {}, where they can be brought back.", W('ArchivedTasks') || Tx('SayArchived', "Archived"))))) return;
      m.panel = ''; return massRun(t => !!t.archived === on ? null : { task: t.hashtag, on }, '/api/tasks/archive'); }
  }
  document.addEventListener('click', e => {
    const gc = e.target.closest('[data-tgsel]');
    if (gc) { if (tk.mass.busy) return e.preventDefault(); for (const li of massGroupRows(gc.closest('.tgroup'))) massMark(li, gc.checked); return massSync(); }
    const c = e.target.closest('[data-tsel]');
    if (c) {      // a check: the row is chosen or let go; with Shift, every row from the one pressed before to this one
      const li = c.closest('.trow'), m = tk.mass; if (!li || m.busy) { if (m.busy) e.preventDefault(); return; }
      const rows = massRows(), a = rows.findIndex(x => x.dataset.task === m.last), b = rows.indexOf(li);
      if (e.shiftKey && a >= 0 && b >= 0 && a !== b) for (const x of rows.slice(Math.min(a, b), Math.max(a, b) + 1)) massMark(x, c.checked);
      else massMark(li, c.checked);
      m.last = li.dataset.task; return massSync();
    }
    const bar = e.target.closest('#tmass'), m = tk.mass;
    if (!bar) { if (m.panel && !m.busy && !e.target.closest('dialog')) { m.panel = ''; m.found = null; massSync(); } return; }
    if (m.busy) return;
    const top = e.target.closest('[data-tmass]'), act1 = e.target.closest('[data-tmdo]'), ws = e.target.closest('[data-tmws]'), state = e.target.closest('[data-tmstate]'), add = e.target.closest('[data-tmadd]'), rm = e.target.closest('[data-tmrm]');
    if (e.target.closest('[data-tmassclear]')) { for (const li of document.querySelectorAll('.tmain .trow.sel')) massMark(li, false); tk.sel.clear(); return massSync(); }
    if (e.target.closest('[data-tmassall]')) { for (const li of massRows()) massMark(li, true); return massSync(); }
    if (top) { const key = top.dataset.tmass;
      if (key === 'archive' || key === 'unarchive') { m.panel = ''; massSync(); return massDo(key); }
      m.panel = m.panel === key ? '' : key; m.found = null; m.date = ''; m.time = ''; massSync();
      const f = m.panel && document.querySelector('#tmass [data-tmpanel] input, #tmass [data-tmpanel] button'); if (f) f.focus({ preventScroll: true }); return; }
    if (act1) return massDo(act1.dataset.tmdo);
    if (state) return massDo('state', state.dataset.tmstate);
    if (ws) return massDo('workspace', ws.dataset.tmws);
    if (add) return massDo('add', add.dataset.tmadd);
    if (rm) return massDo('rm', rm.dataset.tmrm);
  });
  // the day and the hour typed are kept while the bar is drawn again; a name typed is searched for among every member
  document.addEventListener('input', e => {
    const m = tk.mass;
    if (e.target.matches('#tmass [data-tmdate]')) { m.date = e.target.value; return; }
    if (e.target.matches('#tmass [data-tmtime]')) { m.time = e.target.value; return; }
    if (!e.target.matches('#tmass [data-tmq]')) return;
    clearTimeout(m.timer);
    const typed = e.target.value.trim().replace(/^@/, '');
    if (!typed) { m.found = null; return massPanel(); }
    m.timer = setTimeout(async () => {
      const got = await ask('/api/suggest?sign=%40&q=' + encodeURIComponent(typed));
      if (m.panel !== 'people' || !e.target.isConnected || e.target.value.trim().replace(/^@/, '') !== typed) return;
      m.found = (got || []).map(u => ({ handle: u.name, name: u.title || u.name, cover: u.cover || '' })); massPanel();
    }, 150);
  });
  document.addEventListener('keydown', e => {
    const m = tk.mass;
    if (e.key !== 'Escape' || !m.panel || m.busy || document.querySelector('dialog[open]')) return;
    e.preventDefault(); const key = m.panel; m.panel = ''; m.found = null; massSync();
    const b = document.querySelector('#tmass [data-tmass="' + key + '"]'); if (b) b.focus();
  });
