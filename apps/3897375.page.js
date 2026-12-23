  /* ---------- tasks: the app @tasks ----------
     A task is a post that references @todo. This page lists the member's tasks (the ones they wrote, the ones that name
     them, and the ones in their workspaces) by when they are due, with the workspaces to filter by on the left. A task
     opens in a window: its words, its steps (the posts it leads to) to check off, its comments and its history. Its state
     and every check are links on the ledger, written by whoever set them (apps/3897375.js). */
  const T_STATES = ['Pending', 'Working', 'Finished', 'Cancelled'];
  // TODO's groups, in this order (Shervin, 8 December): what is overdue, today, tomorrow, the rest of this week to Sunday,
  // next week (Monday to Sunday), anything later, and what has no due date
  // the groups by due day: the users under @TaskDueGroups, in their followers' order, by their own names (16 December 2026). Read
  // when a list is drawn, so a rename or a new order on the ledger shows at once
  const tGroups = () => inOrder('TaskDueGroups', [['past', 'TasksOverdue', () => Tx('SayOverdue', "Overdue")], ['today', 'TasksDueToday', () => Tx('SayToday', "Today")], ['tomorrow', 'TasksDueTomorrow', () => Tx('SayTomorrow', "Tomorrow")], ['week', 'TasksDueThisWeek', () => Tx('SayThisWeek', "This week")], ['next', 'TasksDueNextWeek', () => Tx('SayNextWeek', "Next week")], ['later', 'TasksDueLater', () => Tx('SayLaterOn', "Later on")], ['none', 'TasksNoDueDate', () => Tx('SayNoDueDate', "No due date")]], x => x[1]).map(([k, h, said]) => [k, W(h) || said()]);      // (the last read "Not assigned" until a task could be unassigned: Shervin, 9 December)
  // first: whether each task was closed when the page first read it. A task closed since then stays in the list of what
  // is to do, checked and struck through, so a press takes the check back; one taken back stays among the done ones the
  // same way. Loading the page again is what lets them go.
  const tk = { sel: new Set(), mass: { panel: '', busy: '', found: null, last: '' }, cal: { n: NaN, at: 0, busy: false }, view: '', ws: '', data: null, cur: null, open: '', draft: new Map(), menu: null, pop: null, focusAdd: false, noOpen: false, first: new Map(), add: { text: '', priv: false, row: '', me: null }, side: { open: false, at: '', top: 0, left: 0, sum: new Map() } };      // add.me: whether a task being written is given to its writer (null: as the list it is written in has it)
  const dayOf = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  // A task is done when its status is one of the statuses placed under @CompletedTasks (DONE) on the ledger: Finished and
  // Cancelled (Shervin, 13 December 2026, 7:00 pm: "map the done to those two statuses and use that user as your logical
  // user to track status, progress, and completion"). Until the ledger lists them, those two.
  const doneStates = () => { const l = (LEDGER.under || {}).completedtasks || [], s = T_STATES.filter(x => l.includes(x.toLowerCase())); return s.length ? s : ['Finished', 'Cancelled']; };
  const isDone = state => doneStates().includes(state);
  const taskClosed = t => isDone(t.state);
  // which group a task is in, by the reader's own calendar: a week runs Monday to Sunday; tomorrow is its own group even
  // when it is the Monday of next week
  function taskGroup(t) {
    if (!t.due) return 'none';
    const d = t.due.slice(0, 10), now = new Date(), today = dayOf(now);
    if (d < today) return 'past';
    if (d === today) return 'today';
    if (d === dayOf(new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1))) return 'tomorrow';
    const sunday = new Date(now.getFullYear(), now.getMonth(), now.getDate() + (7 - (now.getDay() || 7))), nextSunday = new Date(sunday.getFullYear(), sunday.getMonth(), sunday.getDate() + 7);
    return d <= dayOf(sunday) ? 'week' : d <= dayOf(nextSunday) ? 'next' : 'later';
  }
  function dueLabel(due) {
    if (!due) return '';
    const [y, m, d] = due.slice(0, 10).split('-').map(Number), at = new Date(y, m - 1, d), now = new Date();
    const diff = Math.round((at - new Date(now.getFullYear(), now.getMonth(), now.getDate())) / 86400000), time = due.length > 10 ? ' ' + due.slice(11) : '';
    return (diff === 0 ? Tx('SayToday', "Today") : diff === 1 ? Tx('SayTomorrow', "Tomorrow") : diff === -1 ? Tx('SayYesterday', "Yesterday") : diff > 1 && diff < 7 ? at.toLocaleDateString(undefined, { weekday: 'long' })
      : at.toLocaleDateString(undefined, { month: 'short', day: 'numeric', ...(y !== now.getFullYear() ? { year: 'numeric' } : {}) })) + time;
  }
  // a date in a row of the list, one shape for every row: the month in three letters and the day, and the year in two
  // digits only when it is not this one ("Dec 8", "Jan 12 '27"). No Today or Tomorrow (Shervin, 8 December)
  const month3 = m => menuSay('Months', m);      // the months are the ledger's (@Months, menus.js)
  const rowDate = v => { const [y, m, d] = String(v).slice(0, 10).split('-').map(Number); return !m ? '' : month3(m) + ' ' + d + (y !== new Date().getFullYear() ? " '" + String(y).slice(-2) : ''); };
  // and its hour, where one was set (Shervin, 15 December 2026, 9:58 am: "they're also not just date selectors but time
  // selectors ... December 15, 11 a, and then December 15, 4 p"): "Dec 15, 11a", "Dec 15, 4:30p"; a day alone stays "Dec 15"
  const rowTime = v => { const m = /[ T](\d{1,2}):(\d{2})/.exec(String(v || '')); if (!m) return ''; const h = Number(m[1]); return (h % 12 || 12) + (m[2] !== '00' ? ':' + m[2] : '') + (h < 12 ? 'a' : 'p'); };
  const rowWhen = v => { const d = rowDate(v), t = rowTime(v); return d && t ? d + ', ' + t : d; };
  const byDue = (a, b) => (a.due || '9999').localeCompare(b.due || '9999') || String(b.time || '').localeCompare(String(a.time || ''));
  const stateIcon = s => pic(s, { Pending: 'circle', Working: 'circle-half-stroke', Finished: 'circle-check', Cancelled: 'circle-xmark' }[s] || 'circle');
  // time: a span as "1h 05m", a running clock as "1:05:09"
  const spanOf = sec => { sec = Math.max(0, Math.round(sec)); const h = Math.floor(sec / 3600), m = Math.floor(sec % 3600 / 60); return h ? h + 'h ' + String(m).padStart(2, '0') + 'm' : m ? m + 'm' : sec + 's'; };
  const clockOf = sec => { sec = Math.max(0, Math.floor(sec)); return Math.floor(sec / 3600) + ':' + String(Math.floor(sec % 3600 / 60)).padStart(2, '0') + ':' + String(sec % 60).padStart(2, '0'); };
  const spentNow = (base, since) => base + since.reduce((sum, s) => sum + Math.max(0, (Date.now() - Date.parse(s)) / 1000), 0);
  // the time on a task: what is closed, plus every clock running on it, counted on as the page stays open
  const timeChip = (t, cls = '') => { const k = t.tracked; if (!k) return ''; const since = k.live.map(x => x.since);
    return '<span class="ttime' + (since.length ? ' live' : '') + (k.mine ? ' mine' : '') + (cls ? ' ' + cls : '') + '" data-tclock data-base="' + k.spent + '" data-since="' + esc(since.join(',')) + '" title="' + esc(W('TimeTracking') + (since.length ? Tx('SayOnTheClock5q44', ": {} on the clock", (k.live.map(x => '@' + x.handle).join(', '))) : '')) + '">'
      + (since.length ? '<i class="tdot"></i>' : '') + '<b>' + (since.length ? clockOf(spentNow(k.spent, since)) : spanOf(k.spent)) + '</b></span>'; };
  setInterval(() => { if (document.hidden) return; for (const el of document.querySelectorAll('[data-tclock][data-since]:not([data-since=""])')) { const b = el.querySelector('b'); if (b) b.textContent = clockOf(spentNow(Number(el.dataset.base) || 0, el.dataset.since.split(','))); } }, 1000);
  // A task is given to the members it names with _@ (Shervin, 9 December). Nobody, and it is unassigned: it shows the
  // user-plus where its people would be, and whoever has it in front of them gives it to themselves or to someone else
  // from there (Shervin, 9 December, 10:39 pm: no "Unassigned", no "Assign to me"). Only the people it is given to change its status.
  const nobody = () => '<span class="tfree" title="' + Hx('SayNobodyYet', "Nobody yet") + '">' + (icon('user-plus') || icon('user')) + '</span>';
  // the status of a task, or of a step in the task `inTask` (Shervin, 13 December 2026: the status stands where the check
  // stood, and is the only way a task is done). `small`: its picture alone, with its name to read on hover
  const stateBtn = (t, tag, both, inTask, small) => ('<button type="button" class="tstate s-' + t.state.toLowerCase() + (small ? ' tsmall' : '') + (t.tracked && t.tracked.mine ? ' on' : '') + '" data-tstate="' + esc(tag) + '"' + (inTask ? ' data-tin="' + esc(inTask) + '"' : '') + (small && t.on ? ' title="' + esc(W(t.state)) + '"' : '') + ' data-now="' + esc(t.state) + '"' + (t.tracked && t.tracked.mine ? ' data-mine="1"' : '') + ' aria-haspopup="menu" aria-expanded="false"'
    + ' aria-label="' + esc(W('TaskStatus') + ': ' + W(t.state)) + '"' + (t.on ? '' : ' disabled title="' + (t.unassigned ? Hx('SayNobodyHasTakenThisTaskYet', "Nobody has taken this task yet") : Hx('SayOnlyThePeopleThisTaskIsGivenToChangeItsStatu2pu3', "Only the people this task is given to change its status")) + '"') + '>' + (t.tracked && t.tracked.mine ? '<i class="tdot"></i>' : stateIcon(t.state)) + '<span>' + esc(W(t.state)) + '</span></button>');
  // who a task is given to, side by side (Shervin, 22 December 2026, 2:13 pm: "a maximum of three users: the first user's icon
  // is shown in full, and the second and third are half icons"; with more than three "instead of the third user, you just
  // say +"). Resting on them names everyone.
  const peopleOf = list => '<span class="tppl" title="' + esc(list.map(u => (u.name || u.handle) + ' @' + u.handle).join(', ')) + '">' + list.slice(0, list.length > 3 ? 2 : 3).map(u => avatar(u, 's')).join('') + (list.length > 3 ? '<span class="av s">+</span>' : '') + '</span>';
  // a workspace under its own picture: an emoji or a photo once its maker gave it one, the folder until then
  const wsIcon = w => { const c = String((w && w.cover) || '').trim();
    return /^(https:\/\/|\/)\S+$/.test(c) ? '<img class="wsi" src="' + esc(c) + '" alt="" loading="lazy">'
      : c && !ICON_CLASS.test(c) && c.length <= 16 && !/[\w<>&\s]/.test(c) ? '<span class="wsi wse" aria-hidden="true">' + esc(c) + '</span>'
      : '<span class="wsi ic">' + (coverIcon(c, 'folder-open') || icon('folder-open')) + '</span>'; };
  const taskHref = tag => urlOf('tasks') + '?' + (tk.ws ? 'ws=' + encodeURIComponent(tk.ws) + '&' : '') + (tk.view ? 'view=' + tk.view + '&' : '') + 'task=' + encodeURIComponent(tag);
  const listHref = (ws, view) => { const q = [ws ? 'ws=' + encodeURIComponent(ws) : '', view ? 'view=' + view : ''].filter(Boolean).join('&'); return urlOf('tasks') + (q ? '?' + q : ''); };
  // the eye with a slash: a post or a task kept to its author, and to whoever else it names with ;@
  // The lock (Shervin, 8 December): open by default; shut, it limits what is written to its writer with ;@ and their
  // handle, so only they read it. It shuts by itself when what is written already carries a limit, and says on hover why and to whom.
  const lockSay = on => on ? Tx('SayLockedOnlyYouAndWhoeverItNamesWithCanReadItP1qnq', "Locked: only you and whoever it names with ;@ can read it. Press to unlock it.") : Tx('SayUnlockedAnyoneCanReadItPressToLockItToYou9lta', "Unlocked: anyone can read it. Press to lock it to you{}.", (ME ? ' (;@' + ME.handle + ')' : ''));
  const privBtn = (attr, on, why) => '<button type="button" class="ins priv" ' + attr + ' aria-pressed="' + (on ? 'true' : 'false') + '" aria-label="' + esc(why || lockSay(on)) + '" title="' + esc(why || lockSay(on)) + '">' + icon(on ? 'lock' : 'unlock') + '</button>';
  // One field of a task, in the list and in its window alike: a press on it opens what changes it (a list of
  // workspaces, the people on it, a calendar). Whoever may not change the task sees the same thing, without the press.
  const T_FIELD = { workspace: () => W('workspace'), people: () => Tx('SayPeople', "People"), start: () => W('StartAfter'), due: () => W('DueDate') };
  function fieldCell(t, what, late, wide) {
    const inner = what === 'workspace' ? (t.workspace ? wsIcon(t.workspace) + '<span>' + esc(t.workspace.name) + '</span>' : '')
      : what === 'people' ? (!t.people.length ? nobody() : wide ? '<span class="tfolk">' + t.people.map(u => '<span>' + avatar(u, 's') + '<span>' + esc(u.name || u.handle) + '</span></span>').join('') + '</span>' : peopleOf(t.people))
      : t[what] ? '<time datetime="' + esc(t[what]) + '" title="' + esc(dueLabel(t[what]) + ' · ' + t[what]) + '">' + esc(wide ? dueLabel(t[what]) : rowWhen(t[what])) + '</time>' + (wide ? '<small class="dim">' + esc(t[what]) + '</small>' : '') : '';
    const cls = 'tcell f-' + what + (late ? ' late' : '') + (inner ? '' : ' none') + (wide ? ' wide' : '');
    // a task with no due date shows a calendar with a star in its place, in the list and in its window: a press opens the calendar that sets one (Shervin, 9 December)
    const blank = what === 'due' ? (icon('calendar-star') || icon('calendar') || '+') + (wide ? '<span>' + Hx('SaySetADate', "Set a date") + '</span>' : '')
      : (icon('plus') || '+') + (wide ? '<span>' + (what === 'workspace' ? Hx('SayChooseOne', "Choose one") : what === 'people' ? Hx('SayAddPeople', "Add people") : Hx('SaySetADate', "Set a date")) + '</span>' : '<span class="tlab">' + esc(T_FIELD[what]()) + '</span>');
    // who it is given to is changed by the people it is given to (its creator, while that is nobody); its dates and workspace by them and its creator
    return (what === 'people' ? t.give : t.set) ? '<button type="button" class="' + cls + '" data-tfield="' + what + '" data-task="' + esc(t.hashtag) + '" aria-haspopup="dialog" aria-expanded="false" aria-label="' + esc(Tx('SayChange1r2d', "{}: change", (T_FIELD[what]()))) + '" title="' + esc(T_FIELD[what]()) + '">' + (inner || blank) + '</button>'
      : '<span class="' + cls + '">' + inner + '</span>';
  }
  let taskFind = ''; const taskShut = new Set();
  const taskFits = html => { const q = taskFind.trim().toLowerCase(); return !q || q.split(/\s+/).every(w => html.replace(/<[^>]*>/g, ' ').toLowerCase().includes(w)); };
  document.addEventListener('input', e => {
    if (e.target.id !== 'tfind') return;
    taskFind = e.target.value; const q = taskFind.trim().toLowerCase().split(/\s+/).filter(Boolean);
    document.querySelectorAll('.tgroup').forEach(g => { let n = 0; g.querySelectorAll('.tlist > li').forEach(li => { const ok = q.every(w => li.textContent.toLowerCase().includes(w)); li.hidden = !ok; if (ok) n++; }); g.hidden = !n; const c = g.querySelector('h2 span'); if (c) c.textContent = n; });
  });
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-tgroup]'); if (!b) return;
    const key = b.dataset.tgroup, shut = !taskShut.has(key); if (shut) taskShut.add(key); else taskShut.delete(key);
    const g = b.closest('.tgroup'); g.classList.toggle('shut', shut); g.querySelector('.tlist').hidden = shut; b.setAttribute('aria-expanded', String(!shut));
  });
  function taskRow(t) {
    const done = taskClosed(t), late = !done && taskGroup(t) === 'past';      // done: its status is one DONE lists
    // two lines (Shervin, 13 December): its check, the title and its ⋯ on the first; who it is given to, the status (a task is
    // done by its status alone), then the dates, the time and the team on the second, in one line and all but the faces gray.
    // The check stands beside the title and the people under it since 22 December 2026, 2:13 pm: until then the other way round
    // chosen with its check, the whole line is marked (Shervin, 20 December 2026, 1:34 pm; apps/3897375.page.mass.js)
    const sel = tk.sel.has(t.hashtag);
    return '<li class="trow' + (t.state === 'Finished' ? ' fin' : t.state === 'Cancelled' ? ' off' : '') + (sel ? ' sel' : '') + '" data-task="' + esc(t.hashtag) + '">'
      + '<label class="tselw"><input type="checkbox" data-tsel="' + esc(t.hashtag) + '"' + (sel ? ' checked' : '') + ' aria-label="' + Hx('SaySelect5hj3', "Select {}", esc(t.title || '#' + t.hashtag)) + '"></label>'
      + '<span class="tt"><a href="' + esc(taskHref(t.hashtag)) + '" data-topen="' + esc(t.hashtag) + '">' + esc(t.title || '#' + t.hashtag) + '</a>'
        + (t.steps ? '<small class="tprog' + (t.steps[0] === t.steps[1] ? ' all' : '') + '" title="' + Hx('SayStepsDone', "Steps done") + '">' + icon('list-check') + t.steps[0] + '/' + t.steps[1] + '</small>' : '')
        + (t.under ? '<small class="tpar" title="' + Hx('SayAStepOfThisTask', "A step of this task") + '">↳ <a href="' + esc(taskHref(t.under.hashtag)) + '" data-topen="' + esc(t.under.hashtag) + '">' + esc(t.under.title || '#' + t.under.hashtag) + '</a></small>' : '')
        + '</span>'
      + '<button type="button" class="tdots trdots" data-trowmenu="' + esc(t.hashtag) + '" aria-haspopup="menu" aria-expanded="false" aria-label="' + Hx('SayMoreFor5o70', "More for {}", (esc(t.title || '#' + t.hashtag))) + '">' + icon('ellipsis-h') + '</button>'
      + '<span class="tp">' + fieldCell(t, 'people') + '</span>'
      // the second line in columns of one width on every row (Shervin, 8 December): the status, the due date, then the time
      // where there is any, and last the workspace. A task that is not to be started before a day says that day first,
      // before when it is due (Shervin, 9 December): the two dates read in the order they come
      + '<div class="tinfo">'
      + '<span class="ts">' + stateBtn(t, t.hashtag) + '</span>'
      + (t.start ? '<span class="tsa" title="' + esc(T_FIELD.start()) + '"><span class="tkey">' + pic('StartAfter', 'clock') + '</span>' + fieldCell(t, 'start') + '</span>' : t.set ? '<span class="tsa">' + fieldCell(t, 'start') + '</span>' : '')
      + '<span class="td" title="' + esc(T_FIELD.due()) + '">' + (t.due || t.set ? (t.due ? '<span class="tkey">' + pic('DueDate', 'calendar') + '</span>' : '') + fieldCell(t, 'due', late) : '') + '</span>'
      + (t.tracked ? '<span class="tti">' + timeChip(t) + '</span>' : '')
      + (t.workspace || t.set ? '<span class="tw">' + fieldCell(t, 'workspace') + '</span>' : '')
      + '</div></li>';
  }
  // the way in: a box written like a post, that grows with its lines. What stands under it is drawn by taskAddSync.
  function taskAdd() {
    const ws = W('workspace');
    return '<form class="tadd" data-tadd novalidate><div class="taddbox"><span class="tnewst" aria-hidden="true">' + stateIcon('Pending') + '</span>'
      + '<div class="ta"><textarea class="tin" id="tadd" name="text" rows="1" maxlength="8000" placeholder="' + Hx('SayAddATask', "Add a task") + '" aria-label="' + Hx('SayANewTaskItsTitleOnTheFirstLineThenAnythingEl0wea', "A new task: its title on the first line, then anything else about it. _@ gives it to someone, # names a step") + '" aria-autocomplete="list" aria-controls="tsug" autocomplete="off"></textarea>'
      + '<ul class="sug" id="tsug" role="listbox" aria-label="' + Hx('SaySuggestions', "Suggestions") + '" hidden></ul></div></div>'
      + '<div class="taddrow" data-taddrow></div>'
      + '<p class="hint tprivsay" data-tprivsay hidden>' + icon('lock') + ' ' + Hx('SayPrivateReadOnlyByYouThePeopleYouPutOnItAndTh2o18', "Private: read only by you, the people you put on it and the members of its {}.", (esc(ws.toLowerCase()))) + '</p>'
      + '<p class="err" data-msg role="alert"></p></form>';
  }
  /* The teams beside the tasks are the tree of Teams (apps/5734145.page.js): one reading of the ledger, one list, one way to carry,
     sort and fold it, so the two cannot differ (Shervin, 22 December 2026, 5:57 pm: "My same exact hierarchical order in the Teams
     app must be replicated in the Teams section of the Tasks app"). What is this app's own is what a line says: it leads to the
     tasks of its team and of every team under it, and its number counts them all (5:50 pm: "click on every level of the
     hierarchy to open up the aggregate tasks for that entire tree") */
  const tasksGo = w => { const goes = !w.shut && !w.saving, tag = goes ? 'a' : 'span', name = esc(w.name);      // (shut: a team closed to the ones above it, of which its name is all they see)
    return '<' + tag + ' class="tsgo" title="' + name + '"' + (goes ? ' href="' + esc(listHref(w.handle, tk.view === 'archived' ? 'archived' : '')) + '"' + (tk.ws.toLowerCase() === w.handle.toLowerCase() ? ' aria-current="page"' : '') : '') + '>' + wsIcon(w) + '<span>' + name + '</span>' + (w.shut ? icon('lock') : '<b>' + (tk.side.sum.get(w.id) || 0) + '</b>') + '</' + tag + '>'; };
  const tasksTeam = w => '<div class="wsl1 tsrow">' + teamsGrip(w) + teamsTwist(w) + tasksGo(w)
    + (w.saving ? '' : '<button type="button" class="tdots" data-wsmenu aria-haspopup="menu" aria-expanded="false" aria-label="' + Hx('SayMoreFor5o70', "More for {}", esc(w.name)) + '">' + icon('ellipsis-h') + '</button>') + '</div>';
  // on the way to the team that is open: it, and each team above it. These show wherever they are folded away
  const tasksWay = w => { const cur = tk.ws ? wsBy(tk.ws) : null; return !!cur && [cur, ...wsAbove(cur)].some(x => x.id === w.id); };
  // The teams of the tasks put where the tree has them, so that every list to choose a team from follows it too, and the tasks of each counted
  function tasksTree() {
    const r = tk.data, at = new Map(teamsList().map((w, i) => [w.id, i])), sum = tk.side.sum = new Map(); if (!r) return;
    for (const w of r.workspaces) { const x = teamsBy(w.id), up = x && teamsBy(x.under); if (x) { w.under = up ? up.handle : ''; w.archived = !!x.archived; } }
    r.workspaces.sort((a, b) => (at.has(a.id) ? at.get(a.id) : 1e9) - (at.has(b.id) ? at.get(b.id) : 1e9));
    for (const t of r.tasks) { const w = t.workspace && wsBy(t.workspace.handle), shelf = tk.view === 'archived'; if (!w || (!!t.archived || !!w.archived) !== shelf || (!shelf && taskClosed(t))) continue;
      for (const x of [w, ...wsAbove(w)]) sum.set(x.id, (sum.get(x.id) || 0) + 1); }
  }
  // The page is drawn again whenever the ledger moves. The tree on it stays, and only its lines that say something else are drawn,
  // so nothing is lost of what the member is doing in it; the side keeps its place, and what was just opened is brought into sight
  function sideKeep() {
    const nav = document.querySelector('.tside'), s = tk.side, at = tk.ws + ' ' + tk.view, had = nav && nav.querySelector('.tstree'), row = nav && nav.querySelector('.tslists');
    if (nav) { s.top = nav.scrollTop; s.left = row.scrollLeft; } if (s.at !== at) s.open = false;
    return () => {
      const now = document.querySelector('.tside'), ul = now && now.querySelector('.tstree'); if (!ul) return; if (had && had !== ul) ul.replaceWith(had);
      teamsDraw(); now.scrollTop = s.top; now.querySelector('.tslists').scrollLeft = s.left;
      const on = s.at !== at && now.querySelector('[aria-current]'); s.at = at; if (on) on.scrollIntoView({ block: 'nearest', inline: 'nearest' }); };
  }
  document.addEventListener('click', e => { const b = e.target.closest('[data-tstog]'); if (!b) return; tk.side.open = !tk.side.open; b.setAttribute('aria-expanded', String(tk.side.open)); b.closest('.tside').classList.toggle('open', tk.side.open); });
  function tasksHtml(r) {
    const ws = tk.ws.toLowerCase(), inside = ws ? wsWithin(ws) : null, inWs = t => !ws || (!!t.workspace && inside.has(t.workspace.handle.toLowerCase())), closed = tk.view === 'done', shelf = tk.view === 'archived', free = tk.view === 'free';
    // Archived: tasks put away, and every task of a workspace put away. They leave TODO and DONE for a list of their own,
    // which, like DONE, is offered only once it holds something (Shervin, 8 December).
    const wsAway = new Set(r.workspaces.filter(w => w.archived).map(w => w.handle.toLowerCase())), away = t => !!t.archived || (!!t.workspace && wsAway.has(t.workspace.handle.toLowerCase()));
    // TODO, DONE and Archived hold the tasks given to the reader (Shervin, 8 December); a workspace holds all of its own
    // Archived also holds what the reader archived, whoever it is given to (Shervin, 20 December 2026, 2:16 pm: "include all
    // tasks that either were assigned to me or were archived by me"), so that it can be brought back from there
    const mineOnly = t => ws ? true : !!t.forMe, putAway = t => ws ? true : !!(t.forMe || t.archivedMine);
    const live = r.tasks.filter(t => !away(t) && mineOnly(t)), stored = r.tasks.filter(t => away(t) && putAway(t));
    const liveAll = r.tasks.filter(t => !away(t)), storedAll = r.tasks.filter(away), myLive = liveAll.filter(t => t.forMe), myStored = storedAll.filter(t => t.forMe || t.archivedMine);
    // Unassigned (Shervin, 9 December): the open tasks nobody has taken, that the reader could take or give to someone
    const waiting = liveAll.filter(t => t.unassigned && (t.pick || t.give) && !taskClosed(t)), freeName = W('UnassignedTasks') || Tx('SayUnassigned', "Unassigned");
    const all = (free ? waiting : shelf ? stored : live).filter(inWs), cur = r.workspaces.find(w => w.handle.toLowerCase() === ws), name = W('workspace');
    // to do: what is Pending or Working, and what was closed since the page was loaded. Done: what is Finished or
    // Cancelled, the latest first, and what was taken back since the page was loaded.
    const shown = shelf || free ? all : all.filter(t => closed ? taskClosed(t) || tk.first.get(t.hashtag) === true : !taskClosed(t) || tk.first.get(t.hashtag) === false);
    const openIn = list => list.filter(t => !taskClosed(t)).length, doneIn = list => list.filter(taskClosed).length;
    // the teams stand beside the tasks as the tree of Teams (tasksTeam, drawn by teamsDraw); under it the ones that are not in it: a
    // team they only follow, or one a task of theirs is in
    const others = r.workspaces.filter(w => (shelf ? w.archived : !w.archived) && !teamsBy(w.id));
    const side = '<nav class="tside' + (tk.side.open ? ' open' : '') + '" aria-label="' + esc(W('tasks')) + '">' + fold2Btn('tasks') + '<div class="tslists">'
      // the four lists in the order of @tasks' followers on the ledger (Shervin, 13 December 2026, 6:30 pm), each where it has anything
      + inOrder('tasks', [
        ['PendingTasks', '<a href="' + urlOf('tasks') + '"' + (!ws && !closed && !shelf && !free ? ' aria-current="page"' : '') + '>' + pic('PendingTasks', 'list-check') + '<span>' + esc(W('PendingTasks')) + '</span><b>' + openIn(myLive) + '</b></a>'],
        ['UnassignedTasks', waiting.length || free ? '<a href="' + esc(listHref('', 'free')) + '"' + (!ws && free ? ' aria-current="page"' : '') + ' title="' + Hx('SayTasksNobodyHasTakenYet', "Tasks nobody has taken yet") + '">' + pic('UnassignedTasks', 'hand') + '<span>' + esc(freeName) + '</span><b>' + waiting.length + '</b></a>' : ''],
        ['CompletedTasks', doneIn(myLive) || closed ? '<a href="' + esc(listHref('', 'done')) + '"' + (!ws && closed ? ' aria-current="page"' : '') + '>' + pic('CompletedTasks', 'circle-check') + '<span>' + esc(W('CompletedTasks')) + '</span><b>' + doneIn(myLive) + '</b></a>' : ''],
        ['ArchivedTasks', myStored.length || wsAway.size || shelf ? '<a href="' + esc(listHref('', 'archived')) + '"' + (!ws && shelf ? ' aria-current="page"' : '') + '>' + pic('ArchivedTasks', 'box-archive') + '<span>' + esc(W('ArchivedTasks') || Tx('SayArchived', "Archived")) + '</span><b>' + myStored.length + '</b></a>' : ''],
        // Calendar (Shervin, 18 December 2026, 11:11 am): the member's Calendar with only their tasks, those still to come, and
        // how many they are. It leads to another app, so it is never the list shown here, and it is always offered.
        ['TaskCalendar', '<a class="tcal" href="' + esc(urlOf('calendar') + '?only=tasks') + '" title="' + esc((word('TaskCalendar') || {}).about || W('TaskCalendar')) + '">' + pic('TaskCalendar', 'calendar') + '<span>' + esc(W('TaskCalendar')) + '</span><b data-tcaln>' + (Number.isFinite(tk.cal.n) ? n(tk.cal.n) : '') + '</b></a>']
      ], x => x[0]).map(x => x[1]).join('') + '</div>'
      + '<div class="twshd"><h2><a href="' + esc(urlOf('workspaces')) + '">' + esc(W('Workspaces')) + '</a></h2>'
      // where the lists are a row (a phone), one press opens the tree under them
      + '<button type="button" class="tstog" data-tstog aria-expanded="' + !!tk.side.open + '"' + (cur ? ' data-on' : '') + '>' + pic('Workspaces', 'building') + '<span>' + esc(W('Workspaces')) + '</span>' + icon('chevron-down') + '</button>'
      + '<button type="button" class="twsplus" data-twsnew title="' + Hx('SayNew7rbo', "New {}", (esc(name.toLowerCase()))) + '" aria-label="' + Hx('SayNew7rbo', "New {}", (esc(name.toLowerCase()))) + '">' + icon('plus') + Hx('SayNew', "New") + '</button></div>'
      + '<ul class="wstree tstree" aria-label="' + esc(W('Workspaces')) + '"></ul>'
      + others.map(w => '<div class="tsrow">' + tasksGo(w) + '</div>').join('')
      + '</nav>';
    // a workspace is a user: its name and its picture (an emoji or a photo) are changed where any user's are
    const wsHead = cur ? '<div class="twshead">' + wsAbove(cur).reverse().map(x => '<a class="twsup" data-keep href="' + esc(listHref(x.handle, tk.view)) + '" title="' + Hx('SayTheTasksOfAndOfEveryTeamUnderIt4w2f', "The tasks of {} and of every team under it", esc(x.name)) + '">' + esc(x.name) + '</a><i class="twsin" aria-hidden="true">/</i>').join('')
      + wsIcon(cur) + '<a href="/@' + esc(cur.handle) + '" data-glance="@' + esc(cur.handle) + '">' + esc(cur.name) + '</a>'
      + '<span class="twstabs">' + inOrder('tasks', [      // in the order of @tasks' followers, as the menu beside it
        ['PendingTasks', '<a data-keep href="' + esc(listHref(cur.handle, '')) + '"' + (closed || free ? '' : ' aria-current="page"') + '>' + esc(W('PendingTasks')) + '</a>'],
        ['UnassignedTasks', waiting.some(inWs) || free ? '<a data-keep href="' + esc(listHref(cur.handle, 'free')) + '"' + (free ? ' aria-current="page"' : '') + '>' + esc(freeName) + ' <i>' + waiting.filter(inWs).length + '</i></a>' : ''],
        ['CompletedTasks', '<a data-keep href="' + esc(listHref(cur.handle, 'done')) + '"' + (closed ? ' aria-current="page"' : '') + '>' + esc(W('CompletedTasks')) + '</a>']
      ], x => x[0]).map(x => x[1]).join('') + '</span>'
      + (cur.runs ? '<button type="button" class="btn line small" data-twsedit="' + esc(cur.handle) + '" title="' + Hx('SayItsNameAndItsPictureAnEmojiOrAPhoto4qvy', "Its name and its picture: an emoji or a photo") + '">' + pic('SourceEditor', 'feather') + ' ' + Hx('SayEdit', "Edit") + '</button>' : '')
      // its people are seen and changed where every team's are, in Teams
      + (cur.member || cur.runs ? '<a class="btn line small" href="' + esc(urlOf('workspaces') + '?team=' + encodeURIComponent(cur.handle)) + '">' + icon('user') + ' ' + Hx('SayMembers60oj', "Members {}", '<i>' + cur.members.length + '</i>') + '</a>' : '') + '</div>' : '';
    const mine = r.tasks.find(t => t.tracked && t.tracked.mine);
    const now = mine ? '<div class="tnow" role="status"><i class="tdot"></i><span>' + Hx('SayYourClockIsRunningOn', "Your clock is running on") + ' <a href="' + esc(taskHref(mine.hashtag)) + '" data-topen="' + esc(mine.hashtag) + '">' + esc(mine.title || '#' + mine.hashtag) + '</a></span>'
      + '<span class="ttime live mine" data-tclock data-base="0" data-since="' + esc(mine.tracked.mine) + '"><b>' + clockOf(spentNow(0, [mine.tracked.mine])) + '</b></span>' + stateBtn(mine, mine.hashtag) + '</div>' : '';
    // Each group opens and closes at its heading, and stays as it was left while the page is open; the box at the top
    // keeps only the tasks whose row holds what is typed (Shervin, 9 December).
    const section = (key, label, list) => {
      const rows = list.map(taskRow).filter(taskFits); if (!rows.length) return '';
      const shut = taskShut.has(key);
      return '<section class="tgroup g-' + key + (shut ? ' shut' : '') + '" aria-labelledby="tg-' + key + '"><h2 id="tg-' + key + '">'
        // the check of a group chooses every task in it, in every view (Shervin, 20 December 2026, 2:05 pm; apps/3897375.page.mass.js)
        + '<label class="tselw tgsel"><input type="checkbox" data-tgsel="' + key + '" aria-label="' + Hx('SaySelectAllIn9doj', "Select all in {}", esc(label)) + '" title="' + Hx('SaySelectAllIn9doj', "Select all in {}", esc(label)) + '"></label>'
        + '<button type="button" data-tgroup="' + key + '" aria-expanded="' + !shut + '">' + icon('chevron-down') + '<b>' + esc(label) + '</b> <span>' + rows.length + '</span></button></h2><ul class="tlist"' + (shut ? ' hidden' : '') + '>' + rows.join('') + '</ul></section>';
    };
    const finder = '<div class="tfind">' + icon('search') + '<input type="search" id="tfind" class="field" placeholder="' + Hx('SaySearchTheseTasks', "Search these tasks") + '" aria-label="' + Hx('SaySearchTheseTasks', "Search these tasks") + '" value="' + esc(taskFind) + '" autocomplete="off"></div>';
    const latest = (a, b) => String(b.stateAt || '').localeCompare(String(a.stateAt || ''));
    const groups = shelf ? section('arc', W('ArchivedTasks') || Tx('SayArchived', "Archived"), shown.slice().sort(latest)) : closed ? section('back', Tx('SayTakenBack', "Taken back"), shown.filter(t => !taskClosed(t)).sort(latest)) + doneStates().map(st => section(st === 'Finished' ? 'fin' : st === 'Cancelled' ? 'can' : st.toLowerCase(), W(st), shown.filter(t => t.state === st).sort(latest))).join('')
      : tGroups().map(([key, label]) => section(key, label, shown.filter(t => taskGroup(t) === key).sort(byDue))).join('');
    const columns = '', columnsWere = '<div class="thead" aria-hidden="true"><span></span><span>' + Hx('SayTask', "Task") + '</span><span class="tw">' + esc(name) + '</span><span class="tp">' + Hx('SayPeople', "People") + '</span><span class="tsa">' + esc(W('StartAfter')) + '</span><span class="td">' + esc(W('DueDate')) + '</span><span class="tti">' + esc(W('TimeTracking')) + '</span><span class="ts">' + esc(W('TaskStatus')) + '</span></div>';
    const none = free ? empty(Tx('SayNothingIsWaiting', "Nothing is waiting"), Tx('SayATaskNobodyHasTakenShowsHereForThePeopleOfIt0w1m', "A task nobody has taken shows here for the people of its team. Whoever assigns it to themselves works on it."))
      : shelf ? empty(Tx('SayNothingArchived', "Nothing archived"), Tx('SayATaskOrATeamPutAwayShowsHereAndCanBeBroughtB3p4s', "A task or a team put away shows here, and can be brought back.")) : closed ? empty(Tx('SayNothingHereYet', "Nothing here yet"), Tx('SayATaskShowsHereOnceItIsOrTheLatestFirst8ggo', "A task shows here once it is {} or {}, the latest first.", (W('Finished').toLowerCase()), (W('Cancelled').toLowerCase())))
      : all.length ? empty(Tx('SayNothingLeftToDo', "Nothing left to do"), Tx('SayEveryTaskHereIsDoneTheyAreUnder1y8u', "Every task here is done: {}. They are under {}.", doneStates().map(x => W(x).toLowerCase()).join(', '), W('CompletedTasks')))
      : empty(cur ? Tx('SayNoTasksInYet9ood', "No tasks in {} yet", cur.name) : Tx('SayNoTasksYet', "No tasks yet"), Tx('SayWriteOneAboveATaskIsANoteThatReferencesItIsL8nvy', "Write one above. A task is a note that references @{}: it is listed here when you wrote it, when it names you, or when it is in one of your {}s.", H('todo'), name.toLowerCase()));
    return '<div class="tasks' + (fold2('tasks') ? ' f2' : '') + '"' + sideStyle('tasks') + '>' + side + sideGrip('tasks') + '<div class="tmain">' + (shown.length ? finder : '') + wsHead + now + (closed || shelf ? '' : taskAdd()) + (shown.length ? columns + (groups || '<p class="hint pad">' + Hx('SayNoTaskHereHoldsThat2vip', "No task here holds that.") + '</p>') : none) + (r.more ? '<p class="hint pad">' + Hx('SayYour500NewestTasksAreShown45n1', "Your 500 newest tasks are shown.") + '</p>' : '') + '<div class="tmass" id="tmass" hidden></div></div></div>';
  }
  // The number beside Calendar: the member's tasks still to come on their own day, read after the list is drawn so the list
  // never waits for it, at most every 20 seconds, and the last one known shown meanwhile
  async function taskCalCount() {
    if (tk.cal.busy || Date.now() - tk.cal.at < 20000) return;
    const now = new Date(), day = now.getFullYear() + '-' + String(now.getMonth() + 1).padStart(2, '0') + '-' + String(now.getDate()).padStart(2, '0');
    tk.cal.busy = true;
    const r = await get('/api/calendar/count?only=tasks&today=' + day).catch(() => null);
    tk.cal.busy = false; tk.cal.at = Date.now();
    if (!r || !Number.isFinite(r.upcoming)) return;
    tk.cal.n = r.upcoming;
    for (const b of document.querySelectorAll('[data-tcaln]')) b.textContent = n(r.upcoming);
  }
  async function tasksView() {
    if (!ME) return signInFirst();
    document.title = W('tasks') + ' | ' + SITE.name;
    taskMenuClose(); taskSugClose();
    if (!(tk.pop && tk.pop.busy)) taskPopClose();
    const sp = new URLSearchParams(location.search), open = sp.get('task');
    tk.ws = sp.get('ws') || ''; tk.view = sp.get('view') === 'done' ? 'done' : sp.get('view') === 'archived' ? 'archived' : sp.get('view') === 'free' ? 'free' : '';      // free: the tasks nobody has taken
    const n0 = ws.n, [r, t] = await Promise.all([get('/api/tasks'), get('/api/teams').catch(() => null)]);
    if (!r || r.preparing) return appHead('tasks') + empty(Tx('SayTasksAreBeingPrepared', "Tasks are being prepared"), Tx('SayTryAgainInAMinute2ogv', "Try again in a minute."));
    for (const t of r.tasks) if (!tk.first.has(t.hashtag)) tk.first.set(t.hashtag, taskClosed(t));
    // a workspace that was renamed, or is no longer one of theirs: the whole list in its place
    if (tk.ws && !r.workspaces.some(w => w.handle.toLowerCase() === tk.ws.toLowerCase())) { tk.ws = ''; sp.delete('ws'); history.replaceState(null, '', urlOf('tasks') + (sp.toString() ? '?' + sp : '')); }
    tk.data = r; ws.sel.clear(); if (!wsSeen || !ws.busy) teamsTake(t, wsSeen ? n0 : ws.n); tasksTree();
    const side = sideKeep();
    ready = () => {
      side(); taskCalCount(); massSync();
      if (open) { if (!tk.noOpen) taskOpen(open); } else if ($('tdlg') && $('tdlg').open) $('tdlg').close();
      const ta = $('tadd');
      if (ta) { ta.value = tk.add.text; taskAddSync(true); if (tk.focusAdd) { ta.focus(); tk.focusAdd = false; } }
    };
    return appHead('tasks', '<button type="button" class="btn small" data-tnew>' + icon('plus') + ' ' + Hx('SayNewTask', "New task") + '</button>') + tasksHtml(r);
  }

  // A task, opened in a window over the list: its address is the list's, with ?task= and its hashtag
  function taskWin() {
    let d = $('tdlg');
    if (d) return d;
    d = document.createElement('dialog'); d.id = 'tdlg'; d.className = 'dlg wr tdlg'; document.body.appendChild(d);
    d.addEventListener('close', () => {
      tk.open = ''; tk.cur = null; taskMenuClose(); taskPopClose(); d.innerHTML = '';
      const sp = new URLSearchParams(location.search);
      if (route()[0] === 'tasks' && sp.has('task')) { sp.delete('task'); history.replaceState(null, '', urlOf('tasks') + (sp.toString() ? '?' + sp : '')); }
    });
    d.addEventListener('mousedown', e => { d.dataset.down = e.target === d ? '1' : ''; });
    d.addEventListener('click', e => {
      if ((e.target === d && d.dataset.down === '1') || e.target.closest('[data-close]')) return d.close();
      const a = e.target.closest('a[href^="/"]:not([data-topen])');      // a link inside the window leaves it for that page; a link to another task opens that task in it
      if (a && !a.target && !e.metaKey && !e.ctrlKey && !e.shiftKey) { e.preventDefault(); const href = a.getAttribute('href'); d.close(); go(href); }
    });
    return d;
  }
  async function taskOpen(tag) {
    const d = taskWin(), again = d.open && tk.open.toLowerCase() === String(tag).toLowerCase();
    tk.open = tag;
    if (!again) {
      taskMenuClose(); taskPopClose();
      d.innerHTML = '<div class="wrhead"><h2>' + icon('list-check') + '<span>#' + esc(tag) + '</span></h2><button type="button" class="wrx" data-close aria-label="' + Hx('SayClose', "Close") + '">' + icon('times') + '</button></div><p class="dim tload">' + Hx('SayOpeningTheTask9v8z', "Opening the task…") + '</p>';
      if (!d.open) d.showModal();
    }
    const t = await ask('/api/tasks/' + encodeURIComponent(tag));
    if (tk.open !== tag || !d.open) return;
    // a line checked while this was being read: the check stands, though the answer was made before it (two lines pressed one
    // after the other lost the second check for a moment, and a press to put it back took it off)
    for (const s of (t && t.steps) || []) { const p = TICKS.get(tansKey(s)); if (p) { s.state = p.on ? 'Finished' : 'Pending'; s.at = p.on ? s.at || p.at : undefined; } }
    tk.cur = t && t.hashtag && !t.locked ? t : null;
    const box = d.querySelector('[data-tcomment] textarea'), typing = box && document.activeElement === box, at = d.scrollTop;
    if (box) tk.draft.set(tag.toLowerCase(), box.value);
    const pop = tk.pop && tk.pop.host === d ? tk.pop.el : null;      // a field being changed in the window stays open over what is drawn again
    d.innerHTML = taskPanel(t, tag);
    if (pop) d.appendChild(pop);
    const nb = d.querySelector('[data-tcomment] textarea');
    if (nb) { nb.value = tk.draft.get(tag.toLowerCase()) || ''; if (typing) { nb.focus(); nb.setSelectionRange(nb.value.length, nb.value.length); } }
    d.scrollTop = again ? at : 0;
  }
  const closeOnly = (tag, title, line) => '<div class="wrhead"><h2>' + icon('list-check') + '<span>' + esc(title) + '</span></h2><button type="button" class="wrx" data-close aria-label="' + Hx('SayClose', "Close") + '">' + icon('times') + '</button></div><div class="tbody">' + empty(title, line) + '</div>';
  function taskPanel(t, tag) {
    if (!t) return closeOnly(tag, Tx('SayDoesNotExist966y', "#{} does not exist", tag), Tx('SayTheHashtagMayHaveBeenRenamedOrRemoved8rf5', "The hashtag may have been renamed or removed."));
    if (t.locked) return closeOnly(tag, Tx('SayIsPrivate75nz', "#{} is private", t.hashtag), Tx('SayItsAuthorOpenedItOnlyToCertainPeople8ojo', "Its author opened it only to certain people."));
    if (t.preparing) return closeOnly(tag, Tx('SayTasksAreBeingPrepared', "Tasks are being prepared"), Tx('SayTryAgainInAMinute2ogv', "Try again in a minute."));
    // the description leaves out a line that only names steps: the checklist below shows each of them (Shervin, 14 December 2026, 3:05 pm)
    const stepTags = new Set((t.steps || []).map(s => s.hashtag.toLowerCase())), onlySteps = line => { const w = String(line).trim().split(/\s+/).filter(Boolean); return w.length > 0 && w.every(x => stepTags.has(x.replace(/^[+\-!?:;.,|=_~^*]?#/, '').toLowerCase()) && /#/.test(x)); };
    const steps = t.steps || [], prog = t.progress, body = rich((t.title ? t.title + '\n' : '') + String(t.text || '').split('\n').filter(l => !onlySteps(l)).join('\n').replace(/\n{3,}/g, '\n\n'), t.known, t.files), none = '<span class="dim">' + Hx('SayNone', "None") + '</span>', late = !taskClosed(t) && taskGroup(t) === 'past';
    const when = v => v ? '<time datetime="' + esc(v) + '">' + esc(dueLabel(v)) + '</time><small class="dim">' + esc(v) + '</small>' : none;
    // the same fields as its row in the list, each changed with a press, for whoever may change the task
    const meta = [
      [W('TaskStatus'), stateBtn(t, t.hashtag, true) + (t.stateBy ? '<small class="dim">' + Hx('SayBy9p9o', "by @{} · {}", esc(t.stateBy.handle), ago(t.stateAt)) + '</small>' : '')
        + (t.on ? '' : '<small class="dim tlock">' + icon('lock') + ' ' + (t.unassigned ? Hx('SayNobodyHasTakenItYet6p3i', "Nobody has taken it yet.") : Hx('SayOnlyThePeopleItIsGivenToChangeItsStatus4hr0', "Only the people it is given to change its status.")) + '</small>')],
      [W('workspace'), t.set ? fieldCell(t, 'workspace', false, true) : t.workspace ? '<a href="' + esc(listHref(t.workspace.handle, '')) + '">' + wsIcon(t.workspace) + esc(t.workspace.name) + '</a>' : none],
      [Tx('SayGivenTo', "Given to"), t.give ? fieldCell(t, 'people', false, true) + (t.forMe ? '<button type="button" class="u tleave" data-tleave="' + esc(t.hashtag) + '">' + Hx('SayStepOff', "Step off") + '</button>' : '')
        : t.people.length ? '<span class="tfolk">' + t.people.map(u => '<a href="/@' + esc(u.handle) + '" data-glance="@' + esc(u.handle) + '">' + avatar(u, 's') + '<span>' + esc(u.name || u.handle) + '</span></a>').join('') + '</span>' : nobody()],
      [W('StartAfter'), t.set ? fieldCell(t, 'start', false, true) : when(t.start)],
      [W('DueDate'), t.set ? fieldCell(t, 'due', late, true) : t.due ? '<span class="' + (late ? 'late' : '') + '">' + when(t.due) + '</span>' : none],
      ...(t.terms || []).map(x => [x.name, '<a class="tterm" href="/@' + esc(x.handle) + '">' + coverIcon(x.cover, 'tag') + '<b>' + esc(termSays(x)) + '</b></a>']),
      ...(t.parents ? [[Tx('SayAStepOf', "A step of"), t.parents.map(p => '<a href="' + esc(taskHref(p.hashtag)) + '" data-topen="' + esc(p.hashtag) + '">' + icon('list-check') + esc(p.title || '#' + p.hashtag) + '</a>').join('')]] : []),
      [Tx('SayWhoReadsIt', "Who reads it"), t.private ? icon('lock') + ' ' + (t.workspace && new RegExp(';@' + rxSafe(t.workspace.handle) + '(?![A-Za-z0-9_])', 'i').test(t.text || '') ? Hx('SayKeptToReadByItsPeopleAndThoseOfTheTeamsAbove506k', "Kept to {}: read by its people and those of the teams above it, and by the people it names", esc(t.workspace.name)) : Hx('SayPrivateOnlyItsAuthorAndThePeopleItNames7su4', "Private: only its author and the people it names")) : Tx('SayEveryone', "Everyone")]];
    const comment = c => '<li class="tcom"><a href="/@' + esc(c.author.handle) + '" aria-label="' + esc(c.author.name) + '">' + avatar(c.author, 's') + '</a><div><div class="who"><b>' + esc(c.author.name || c.author.handle) + '</b><span>@' + esc(c.author.handle) + ' · <a href="/' + esc(c.hashtag) + '">' + ago(c.time) + '</a></span></div>'
      + '<div class="text">' + (() => { const b = rich((c.title ? c.title + '\n' : '') + (c.text || ''), c.known, c.files, 'task'); return b.html + mediaOf({ files: b.media }, b.media); })() + '</div></div></li>';
    // A step. A plain post has a status here, in this task, set from its own status button as a task's is (there is no
    // check: Shervin, 13 December 2026, 7:00 pm). A step that is a task is the task it is: it opens in this window, shows
    // how far its own steps are, and is finished only after them.
    // A step that leads to steps of its own (an area and its items) is finished after them. The next one to do is the
    // first step not done with nothing open under it, so the way through reads from the top: an area's items, the area, the next area.
    const isOn = s => isDone(s.state);
    const openUnder = i => { let n = 0; for (let j = i + 1; j < steps.length && steps[j].depth > steps[i].depth; j++) if (!steps[i].task && steps[j].in === steps[i].in && !isOn(steps[j])) n++; return n; };
    const nextAt = taskClosed(t) ? -1 : steps.findIndex((s, i) => !isOn(s) && s.may && !(s.task && s.steps && s.steps[0] < s.steps[1]) && !openUnder(i));
    // A step, as a line of a checklist (Shervin, 14 December 2026, 3:05 and 3:07 pm): a box that is checked (Finished) or not
    // (Pending), its title, then everything it says, its photos and its videos, right there. A press anywhere on it checks it
    // or takes the check off: nothing on it leads away, but a web address written in it, which opens in a new window. When it
    // was checked shows beside the box. A step with steps under it (an area, or a task of its own) is checked by itself once
    // everything under it is, and taken off once something under it is again; every level of a template shows, each under
    // the one it belongs to.
    const stepAt = iso => { const d = new Date(iso), h = d.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' }); return dayOf(d) === dayOf(new Date()) ? h : d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' }) + ', ' + h; };
    const inert = html => html.replace(/<a\b(?![^>]*target="_blank")[^>]*>([\s\S]*?)<\/a>/g, '<span class="tref">$1</span>');
    const stepBody = s => {
      const terms = new Set((s.terms || []).map(x => String(x.handle || '').toLowerCase()));
      const said = String(s.text || '').split('\n').filter(l => { const w = l.trim(), m = /^@([A-Za-z0-9_.]+)(?:\s|$)/.exec(w); return !onlySteps(w) && !(m && terms.has(m[1].toLowerCase())); }).join('\n').replace(/\n{3,}/g, '\n\n').trim();
      const b = rich(said, s.known, s.files, 'task'), html = inert(b.html).replace(/<p>\s*<\/p>/g, '').trim(), media = b.media && b.media.length ? mediaOf({ files: b.media }, b.media) : '';
      return html || media ? '<div class="tckbody text">' + html + media + '</div>' : '';
    };
    const step = (s, i) => { const on = isOn(s), kids = i + 1 < steps.length && steps[i + 1].depth > s.depth, name = s.title || '#' + s.hashtag, next = i === nextAt, can = !!s.may && !kids && (!s.ask || !!s.ask.answer || on);
      const why = kids ? Tx('SayCheckedByItselfOnceEverythingUnderItIsChecke2yoj', "Checked by itself once everything under it is checked") : !s.may ? Tx('SayOnlyThePeopleThisTaskIsGivenToChangeItsStatu2pu3', "Only the people this task is given to change its status") : s.ask && !s.ask.answer && !on ? Tx('SayAnswerItHereItIsCheckedOnceTheAnswerIsSent0sn4', "Answer it here: it is checked once the answer is sent") : on ? Tx('SayPressToTakeTheCheckOff', "Press to take the check off") : Tx('SayPressToCheckIt', "Press to check it");
      return '<li class="tstep tck' + (on ? ' on' : '') + (s.state === 'Cancelled' ? ' off' : '') + (kids ? ' area' : '') + (can ? ' can' : '') + (next ? ' next' : '') + '" style="--d:' + Math.min(6, s.depth - 1) + '"' + (next ? ' data-tnext' : '')
        + (can ? ' data-tck="' + esc(s.hashtag) + '"' + (s.task ? ' data-tsub="1"' : ' data-tin="' + esc(s.in) + '"') : '') + ' title="' + esc(why) + '">'
        + '<span class="tckside"><input type="checkbox" class="tckbox"' + (on ? ' checked' : '') + (can ? '' : ' disabled') + ' aria-label="' + esc(name) + '">'
        + (on && s.at ? '<time class="tckat" datetime="' + esc(s.at) + '" title="' + esc(new Date(s.at).toLocaleString() + (s.by ? ' · @' + s.by.handle : '')) + '">' + esc(stepAt(s.at)) + '</time>' : '') + '</span>'
        + '<div class="tckmain"><b class="tcktitle">' + esc(name) + '</b>' + (next ? '<small class="tnext">' + Hx('SayNext', "Next") + '</small>' : '')
        + (s.state === 'Cancelled' ? '<small class="dim">' + esc(W('Cancelled')) + '</small>' : '')
        + (s.terms || []).map(x => '<small class="dim tterm" title="' + esc(x.name) + '">' + coverIcon(x.cover, 'tag') + esc(termSays(x)) + '</small>').join('')
        + (s.task && s.due ? '<small class="' + (!on && s.state !== 'Cancelled' && taskGroup(s) === 'past' ? 'late' : 'dim') + '">' + esc(dueLabel(s.due)) + '</small>' : '')
        + stepBody(s) + (s.ask ? askForm(s, on) : '') + '</div></li>'; };
    const whenAgo = h => '<time class="dim" datetime="' + esc(h.time) + '" title="' + esc(new Date(h.time).toLocaleString()) + '">' + ago(h.time) + '</time>';
    const did = h => h.what === 'created' ? Hx('SayWroteTheTask86o1', "wrote the task") : h.what === 'edited' ? Hx('SayChangedTheTask50xk', "changed the task") : h.what === 'comment' ? Hx('SayCommented5y4p', "commented")
      : h.what === 'state' ? Hx('SaySetItTo31po', "set it to {}", '<b>' + (esc(W(h.state))) + '</b>')
      : Hx('SaySet7fxi', "set") + ' <a href="/' + esc(h.step.hashtag) + '">' + esc(h.step.title || '#' + h.step.hashtag) + '</a> ' + Hx('SayTo8yns', "to {}", '<b>' + (esc(W(h.state))) + '</b>');
    // its steps: how far they are, each one, and a line that adds another
    // (a step is added by a line in the post itself, through Edit, as the description says: so no box adds one here)
    const stepsSec = steps.length || t.hidden ? '<section class="tsec tstepsec"><h3>' + Hx('SaySteps', "Steps") + (prog ? ' <span>' + Hx('SayOf0d97', "{} of {}", (prog[0]), (prog[1])) + '</span>' : '') + '</h3>'
      + (prog ? '<div class="tbar" role="progressbar" aria-valuemin="0" aria-valuemax="' + prog[1] + '" aria-valuenow="' + prog[0] + '" aria-label="' + Hx('SayStepsDone', "Steps done") + '"><i style="width:' + Math.round(100 * prog[0] / prog[1]) + '%"></i></div>' : '')
      + (prog && !taskClosed(t) ? '<p class="hint">' + (prog[0] < prog[1] ? Hx('SayCheckWhatHasNothingUnderItWhatIsAboveItIsChe9kee', "Check what has nothing under it: what is above it is checked by itself once everything under it is, and so is this task. {} still to do.", (prog[1] - prog[0])) : Hx('SayEveryStepIsDoneTheTaskCanBeFinishedNow9ch9', "Every step is done: the task can be finished now.")) + '</p>' : '')
      + (steps.length ? '<ul class="tsteps">' + steps.map(step).join('') + '</ul>' : '')
      + (t.hidden ? '<p class="hint">' + icon('lock') + ' ' + (t.hidden === 1 ? Hx('SayOneMoreStepIsATaskYouCannotOpenItIsFinishedB8vt3', "One more step is a task you cannot open. It is finished before this task can be.") : Hx('SayMoreStepsAreTasksYouCannotOpenTheyAreFinishe400f', "{} more steps are tasks you cannot open. They are finished before this task can be.", t.hidden)) + '</p>' : '')
      + '</section>' : '';
    // its time: the total, who spent it, every stretch (taken away by whoever wrote it or an administrator), and one written by hand
    const entries = t.entries || [], people = new Map(), today = dayOf(new Date());
    for (const e of entries) { const p = people.get(e.by.handle) || { by: e.by, spent: 0, since: [] }; if (e.end) p.spent += e.seconds; else p.since.push(e.start); people.set(e.by.handle, p); }
    const stamp = iso => { const d = new Date(iso), y = d.getFullYear() !== new Date().getFullYear(); return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', ...(y ? { year: 'numeric' } : {}) }) + ', ' + d.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' }); };
    const hour = iso => new Date(iso).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
    const clock = (base, since, mine) => since.length ? '<span class="ttime live' + (mine ? ' mine' : '') + '" data-tclock data-base="' + base + '" data-since="' + esc(since.join(',')) + '"><i class="tdot"></i><b>' + clockOf(spentNow(base, since)) + '</b></span>' : '<span class="ttime"><b>' + spanOf(base) + '</b></span>';
    const entry = e => '<li class="tentry' + (e.end ? '' : ' live') + '">' + avatar(e.by, 's') + '<span class="who"><b>' + esc(e.by.name || e.by.handle) + '</b><small class="dim">' + Hx('SayTo22du', "{} to {}", (esc(stamp(e.start))), (e.end ? esc(dayOf(new Date(e.end)) === dayOf(new Date(e.start)) ? hour(e.end) : stamp(e.end)) : Hx('SayNow3bn6', "now"))) + '</small></span>'
      + clock(e.end ? e.seconds : 0, e.end ? [] : [e.start], e.mine)
      + (e.may && e.end ? '<button type="button" class="ins" data-ttimerm="' + esc(e.entry) + '" aria-label="' + Hx('SayRemoveThisEntry', "Remove this entry") + '" title="' + Hx('SayRemoveThisEntry', "Remove this entry") + '">' + icon('times') + '</button>' : '<span></span>') + '</li>';
    const total = t.tracked ? { spent: t.tracked.spent, since: t.tracked.live.map(x => x.since) } : { spent: 0, since: [] };
    const timeSec = entries.length || (t.may && t.may.time) || t.stepsTime ? '<section class="tsec ttrack"><h3>' + esc(W('TimeTracking')) + ' ' + clock(total.spent, total.since, !!(t.tracked && t.tracked.mine)) + '</h3>'
      + (t.stepsTime ? '<p class="hint">' + Hx('SayWithTheTasksAmongItsSteps32j8', "With the tasks among its steps: {}", (clock(total.spent + t.stepsTime.spent, [...total.since, ...t.stepsTime.since], false))) + '</p>' : '')
      + (people.size > 1 ? '<ul class="twho">' + [...people.values()].map(p => '<li>' + avatar(p.by, 's') + '<span>' + esc(p.by.name || p.by.handle) + '</span>' + clock(p.spent, p.since, false) + '</li>').join('') + '</ul>' : '')
      + (entries.length ? '<ul class="tentries">' + entries.map(entry).join('') + '</ul>' : '<p class="dim">' + Hx('SayNoTimeOnThisTaskYet9gf9', "No time on this task yet.") + (t.may && t.may.time ? ' ' + Hx('SaySettingItToStartsYourClockAndAnyOtherStateSt7vpo', "Setting it to {} starts your clock, and any other state stops it. Or add the time by hand.", (esc(W('Working')))) : '') + '</p>')
      + (t.may && t.may.time ? '<form class="ttimeform" data-ttimeadd="' + esc(t.hashtag) + '"><label><span>' + Hx('SayDay', "Day") + '</span><input class="field" type="date" name="day" value="' + today + '" max="' + today + '"></label><label><span>' + Hx('SayFrom', "From") + '</span><input class="field" type="time" name="from"></label>'
        + '<label><span>' + Hx('SayTo', "To") + '</span><input class="field" type="time" name="to"></label><button class="btn line small">' + Hx('SayAddTime', "Add time") + '</button><p class="err" data-msg role="alert"></p></form>' : '')
      + '</section>' : '';
    return '<div class="wrhead"><h2>' + stateIcon(t.state) + '<span>' + esc(t.title || '#' + t.hashtag) + '</span></h2><button type="button" class="wrx" data-close aria-label="' + Hx('SayClose', "Close") + '">' + icon('times') + '</button></div>'
      + '<div class="tbody">'
      + (t.isTask ? '' : '<p class="sample">' + icon('lock') + ' ' + Hx('SayDoesNotReferenceSoItIsNotATask5prk', "#{} does not reference @{}, so it is not a task.", esc(t.hashtag), (esc(H('todo')))) + '</p>')
      + '<dl class="tmeta">' + meta.map(([k, v]) => '<dt>' + esc(k) + '</dt><dd>' + v + '</dd>').join('') + '</dl>'
      // The task description is the post itself, title and all, read as written: every reference, limit and step is a line
      // of it, and it is changed in the same box as any post, where a new line adds whatever it names (Shervin, 7 December).
      // a task that is also a form (Shervin, 12 December: "a task that's also a form that has two choices"): its choices,
      // picked here; what was picked, and by whom, shows on each
      + (t.form && t.form.options.length ? '<section class="tsec tformsec"><h3>' + (t.form.multi ? Hx('SayYourChoices', "Your choices") : Hx('SayYourDecision', "Your decision")) + '</h3><div class="tform" data-tform="' + esc(t.hashtag) + '"' + (t.form.multi ? ' data-multi="1"' : '') + '>'
          + t.form.options.map(o => '<button type="button" class="btn' + (o.picked ? '' : ' line') + '" data-tpick="' + esc(o.hashtag) + '" aria-pressed="' + (o.picked ? 'true' : 'false') + '">' + (o.picked ? icon('check') + ' ' : '') + esc(o.title) + '</button>').join('') + '</div>'
          + (t.form.options.some(o => (o.by || []).length) ? '<p class="hint">' + t.form.options.filter(o => (o.by || []).length).map(o => Hx('SayChosenBy8hrr', "{}: chosen by {}", esc(o.title), o.by.map(h => '@' + esc(h)).join(', '))).join(' · ') + '</p>' : '<p class="hint">' + Hx('SayNobodyHasChosenYet48r4', "Nobody has chosen yet.") + '</p>')
          + '</section>' : '')
      + '<section class="tsec tdescsec"><h3>' + Hx('SayTaskDescription', "Task description") + (t.may && t.may.edit ? '<button type="button" class="btn line small" data-tedit="' + esc(t.hashtag) + '">' + pic('IdeaEditor', 'feather') + ' ' + Hx('SayEdit', "Edit") + '</button>' : '') + '</h3>'
      + '<div class="text tdesc">' + body.html + mediaOf({ files: body.media }, body.media) + '</div>'
      + '<p class="tlinks"><a class="btn line small" href="/' + esc(t.hashtag) + '">' + icon('hashtag') + ' ' + Hx('SayTheNote', "The note") + '</a></p></section>'
      // its steps as a checklist (Shervin, 10 December): the tree it leads to, each step checked off here; what has nothing
      // under it is checked by hand, and what is above it follows
      + stepsSec
      + timeSec
      + '<section class="tsec"><h3>' + Hx('SayComments', "Comments") + ' <span>' + t.comments.length + '</span></h3>' + (t.comments.length ? '<ul class="tcoms">' + t.comments.map(comment).join('') + '</ul>' : '')
        + '<form class="tcomform" data-tcomment="' + esc(t.hashtag) + '"><textarea class="field" name="text" rows="2" maxlength="8000" placeholder="' + Hx('SayWriteAComment', "Write a comment") + '" aria-label="' + Hx('SayACommentOnThisTask', "A comment on this task") + '"></textarea><button class="btn small">' + Hx('SayComment', "Comment") + '</button>'
        + (t.private ? '<p class="hint">' + icon('lock') + ' ' + Hx('SayCommentsKeepThisTasksLimitsOnlyThePeopleWhoR18hp', "Comments keep this task's limits: only the people who read the task read them.") + '</p>' : '') + '<p class="err" data-msg role="alert"></p></form></section>'
      + '<section class="tsec"><h3>' + Hx('SayHistory', "History") + '</h3><ol class="thist">' + t.history.map(h => '<li>' + avatar(h.by, 's') + '<span><b>' + esc(h.by.name || h.by.handle) + '</b> ' + did(h) + ' ' + whenAgo(h) + '</span></li>').join('') + '</ol></section>'
      + '</div>';
  }

  // The state of a task or of one of its steps, set from the list or the window: written, then read back
  async function taskAfter() {
    if (route()[0] !== 'tasks') return;
    tk.noOpen = true;
    try { await render(); } finally { tk.noOpen = false; }
    if (tk.open && $('tdlg') && $('tdlg').open) { await taskOpen(tk.open); const nx = document.querySelector('#tdlg [data-tnext]'); if (nx) nx.scrollIntoView({ block: 'nearest' }); }      // the next thing to do stays in sight
  }
  // what a term of a task says: its value, and for minutes the hours they make
  const termSays = x => { const v = String(x.value || '').trim(), n = Number(v);
    if (x.unit === 'min' && n > 0) return n >= 60 ? Tx('SayMinHMin46q3', "{} min ({} h {} min)", n, Math.floor(n / 60), n % 60) : Tx('SayMin1ukc', "{} min", n);
    return x.unit && x.unit !== 'min' && n >= 0 && v !== '' ? n.toLocaleString(undefined, { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 }) + ' ' + x.unit : v; };
  const leftSay = n => (n === 1 ? Tx('SayOneOfItsStepsIsStillOpenATaskIsFinishedAfter6fup', "One of its steps is still open. A task is finished after its steps") : Tx('SayOfItsStepsAreStillOpenATaskIsFinishedAfterIt4wih', "{} of its steps are still open. A task is finished after its steps", n));
  // A step that asks something (photos, a choice, words), answered right in the checklist (Shervin, 14 December 2026, 3:15 pm:
  // the cleaner's guest review first, "photos are a must"). What the step asks comes with it from the server (s.ask); what
  // is chosen, written and sent waits here, by task and step, until it is sent, so the window can be drawn again meanwhile.
  // Sent, it is one comment on the task, and the step is checked (apps/3897375.js, answer).
  const TANS = new Map(), TICKS = new Map();      // TICKS: the lines checked or unchecked here whose answer is not back yet
  const tansKey = s => String(s.in || '') + ':' + String(s.hashtag).toLowerCase();
  const tansOf = key => { if (!TANS.has(key)) TANS.set(key, { files: [], picks: [], details: {}, value: '', busy: 0 }); return TANS.get(key); };
  const tansNeed = a => a.inputs.includes('file') ? Math.max(a.required ? 1 : 0, a.min || 0) : 0;
  const tansCount = (n, need) => need > 1 ? Tx('SayOfAtLeastPhotos1xkh', "{} of at least {} photos", n, need) : need === 1 ? (n ? Tx('SaySent7mhp', "{} sent", n) : Tx('SayAPhotoOrAVideoIsNeeded', "A photo or a video is needed")) : n ? Tx('SaySent7mhp', "{} sent", n) : '';
  function askForm(s, on) {
    const a = s.ask;
    if (a.answer) return '<p class="tansd">' + icon('check') + ' ' + Hx('SayAnsweredBy372r', "Answered by {}", '<b>' + esc((a.answer.by && (a.answer.by.name || a.answer.by.handle)) || '') + '</b>') + ' · <a href="/' + esc(a.answer.comment) + '" target="_blank" rel="noopener">' + Hx('SaySeeTheAnswer', "See the answer") + '</a></p>';
    if (on || !s.may) return '';
    const st = tansOf(tansKey(s)), need = tansNeed(a), pick = a.inputs.includes('multi') ? 'multi' : a.inputs.includes('single') ? 'single' : '', written = a.inputs.find(x => x === 'text' || x === 'number' || x === 'date' || x === 'url');
    let h = '<form class="tans" data-tans="' + esc(s.hashtag) + '" data-tanin="' + esc(s.in) + '" data-need="' + need + '" novalidate>';
    if (a.inputs.includes('file')) h += '<div class="tansfiles"><label class="btn ghost small">' + icon('image') + ' ' + Hx('SayAddPhotos', "Add photos") + '<input type="file" accept="image/*,video/*" multiple hidden data-tansfile></label>'
      + ' <span class="dim" data-tanscount>' + esc(tansCount(st.files.length, need)) + '</span><div class="tansthumbs">' + st.files.map(f => f.url ? '<img src="' + esc(f.url) + '" alt="">' : '<span class="tansfile">' + icon('image') + '</span>').join('') + '</div></div>';
    if (pick && a.options && a.options.length) h += '<div class="tansopts" role="' + (pick === 'multi' ? 'group' : 'radiogroup') + '">' + a.options.map(o => { const p = st.picks.includes(o.hashtag);
      return '<label class="tansopt"><input type="' + (pick === 'multi' ? 'checkbox' : 'radio') + '" name="tans_' + esc(s.hashtag) + '" value="' + esc(o.hashtag) + '" data-tanspick' + (p ? ' checked' : '') + '><span>' + esc(o.title) + '</span></label>'
        + (o.details ? '<textarea class="tansdet" rows="2" data-tansdet="' + esc(o.hashtag) + '" placeholder="' + esc(o.required ? Tx('SayWhatHappenedWriteItHereNeeded1i0w', "What happened? Write it here (needed)") : Tx('SayWhatHappened7tcf', "What happened?")) + '"' + (p ? '' : ' hidden') + '>' + esc(st.details[o.hashtag] || '') + '</textarea>' : ''); }).join('') + '</div>'
      + (pick === 'multi' && !a.required ? '<p class="hint">' + Hx('SayNothingToReportSendItWithNoneChecked6vym', "Nothing to report? Send it with none checked.") + '</p>' : '');
    if (written) h += written === 'text' ? '<textarea class="tansval" rows="3" data-tansval>' + esc(st.value) + '</textarea>' : '<input class="tansval" type="' + (written === 'number' ? 'number' : written === 'date' ? 'date' : 'url') + '" data-tansval value="' + esc(st.value) + '">';
    return h + '<div class="tansfoot"><button type="submit" class="btn small">' + Hx('SaySend', "Send") + '</button><span class="err" data-tanserr role="alert"></span></div></form>';
  }
  // a step's answer, as it is made: photos sent one by one as they are chosen, choices and words kept as they change
  document.addEventListener('change', async e => {
    const f = e.target.closest && e.target.closest('#tdlg form.tans'); if (!f) return;
    const key = String(f.dataset.tanin) + ':' + String(f.dataset.tans).toLowerCase(), st = tansOf(key);
    if (e.target.matches('[data-tanspick]')) {
      const multi = e.target.type === 'checkbox', h = e.target.value;
      st.picks = multi ? (e.target.checked ? [...new Set([...st.picks, h])] : st.picks.filter(x => x !== h)) : [h];
      f.querySelectorAll('[data-tansdet]').forEach(t => { t.hidden = !st.picks.includes(t.dataset.tansdet); });
      const d = f.querySelector('[data-tansdet="' + CSS.escape(h) + '"]'); if (d && !d.hidden && e.target.checked) d.focus();
      return;
    }
    if (!e.target.matches('[data-tansfile]') || !e.target.files.length) return;
    const lim = SITE.uploads, count = f.querySelector('[data-tanscount]'), err = f.querySelector('[data-tanserr]'), thumbs = f.querySelector('.tansthumbs');
    const list = [...e.target.files].slice(0, 20); e.target.value = '';
    st.busy++;
    try {
    for (let i = 0; i < list.length; i++) {
      const file = list[i], video = /^video\//.test(file.type);
      if (!lim || !/^(image|video)\//.test(file.type)) { err.textContent = Tx('SayThatIsNotAPhotoOrAVideo', "That is not a photo or a video"); continue; }
      count.textContent = Tx('SaySendingOf4q4y', "Sending {} of {}…", i + 1, list.length);
      const blob = video ? file : await smaller(file);
      if (blob.size > (video ? lim.video : lim.photo)) { err.textContent = Tx('SayThatFileIsTooLargeUpTo1uv5', "That file is too large: up to {}", sizeOf(video ? lim.video : lim.photo)); continue; }
      const r = await sendFile(blob, part => { count.textContent = Tx('SaySendingOf772h', "Sending {} of {}: {}%", i + 1, list.length, Math.round(part * 100)); });
      if (!r || !r.ok) { err.textContent = (r && r.error) || Tx('SayThatDidNotWorkTryAgain4st2', "That did not work. Try again"); continue; }
      const url = video ? '' : URL.createObjectURL(blob);
      st.files.push({ handle: r.handle, url });
      if (thumbs && thumbs.isConnected) thumbs.insertAdjacentHTML('beforeend', url ? '<img src="' + esc(url) + '" alt="">' : '<span class="tansfile">' + icon('image') + '</span>');
    }
    } catch (e) { err.classList.remove('soon'); err.textContent = Tx('SayThatDidNotWorkTryAgain4st2', "That did not work. Try again"); }
    finally { st.busy--; }
    const now = $('tdlg') && $('tdlg').querySelector('form.tans[data-tans="' + CSS.escape(f.dataset.tans) + '"] [data-tanscount]');
    if (now) now.textContent = tansCount(st.files.length, Number(f.dataset.need || 0) || 0) || Tx('SaySent7mhp', "{} sent", st.files.length);
    if (st.want && !st.busy) { st.want = false; const form = now && now.closest('form.tans'); if (form) form.requestSubmit(); }      // Send was pressed while they were on their way
  });
  document.addEventListener('input', e => {
    const f = e.target.closest && e.target.closest('#tdlg form.tans'); if (!f) return;
    const st = tansOf(String(f.dataset.tanin) + ':' + String(f.dataset.tans).toLowerCase());
    if (e.target.matches('[data-tansdet]')) st.details[e.target.dataset.tansdet] = e.target.value;
    else if (e.target.matches('[data-tansval]')) st.value = e.target.value;
  });
  document.addEventListener('submit', async e => {
    const f = e.target.closest && e.target.closest('#tdlg form.tans'); if (!f) return;
    e.preventDefault();
    const key = String(f.dataset.tanin) + ':' + String(f.dataset.tans).toLowerCase(), st = tansOf(key), err = f.querySelector('[data-tanserr]'), btn = f.querySelector('button[type="submit"]');
    if (st.busy) { st.want = true; err.classList.add('soon'); err.textContent = Tx('SayItGoesAsSoonAsThePhotosAreThere', "It goes as soon as the photos are there"); return; }
    btn.disabled = true; err.textContent = ''; err.classList.remove('soon');
    const details = {}; for (const h of st.picks) if (st.details[h]) details[h] = st.details[h];
    const r = await post('/api/tasks/answer', { task: f.dataset.tanin, step: f.dataset.tans, files: st.files.map(x => x.handle), picks: st.picks, details, value: st.value }).catch(() => null);
    if (!r || !r.ok) { err.textContent = (r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"); btn.disabled = false; return; }
    for (const x of st.files) if (x.url) URL.revokeObjectURL(x.url);
    TANS.delete(key);
    toast(Tx('SaySentAndTheStepIsChecked2rn7', "Sent, and the step is checked"));
    await taskAfter();
  });
  async function taskSet(body) {
    let r = await post('/api/tasks/state', body).catch(() => null);
    if (r && r.busy) {                                        // their clock runs on another task: one at a time, so they choose
      if (!(await taskBusy(r.busy))) { await taskAfter(); return false; }
      r = await post('/api/tasks/state', { ...body, switch: true }).catch(() => null);
    }
    if (r && r.open) {                                        // its steps come first: say so, and show them
      toast(r.error || leftSay(r.open)); await taskAfter();
      if (r.hashtag && !tk.open && route()[0] === 'tasks') { history.pushState(null, '', taskHref(r.hashtag)); taskOpen(r.hashtag); }
      return false;
    }
    if (!r || !r.ok) { toast((r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again")); await taskAfter(); return false; }
    // what is above a step follows it (apps/3897375.js): an area once its items are done, the task once its areas are
    const named = h => { const c = tk.cur, s = c && (c.hashtag.toLowerCase() === h.toLowerCase() ? c : (c.steps || []).find(x => x.hashtag.toLowerCase() === h.toLowerCase())); return s && s.title ? s.title : '#' + h; };
    if (r.closed) toast(r.closed.length === 1 ? Tx('SayIsFinishedAsWellEverythingUnderItIsDone1a09', "{} is finished as well: everything under it is done", named(r.closed[0])) : Tx('SayFinishedAsWellSinceEverythingUnderThemIsDone8arr', "Finished as well, since everything under them is done: {}", r.closed.map(named).join(', ')));
    else if (r.opened) toast(r.opened.length === 1 ? Tx('SayIsOpenAgain78cv', "{} is open again", named(r.opened[0])) : Tx('SayOpenAgain92x3', "Open again: {}", r.opened.map(named).join(', ')));
    await taskAfter();
    return true;
  }
  // A line of a task's checklist checked, or its check taken off: Finished or Pending, nothing between (Shervin, 14 December
  // 2026, 3:05 pm: "They would either be checked or unchecked"). A press anywhere on the line does it, but on a web address,
  // a photo or a video, which do what they do; the time shows beside the box at once, then the task is read back.
  document.addEventListener('click', async e => {
    const li = e.target.closest && e.target.closest('#tdlg li.tck[data-tck]'); if (!li) return;
    const box = li.querySelector('.tckbox'); if (!box || box.disabled) return;
    if (e.target !== box) {
      if (e.target.closest('a, button, video, audio, input, select, textarea, figure')) return;
      if (window.getSelection && String(window.getSelection()).length) return;      // words being selected, to copy
      if (li.dataset.busy) return;
      box.checked = !box.checked;
    } else if (li.dataset.busy) { e.preventDefault(); return; }
    const on = box.checked, side = li.querySelector('.tckside'), was = side.querySelector('.tckat');
    li.dataset.busy = '1'; li.classList.toggle('on', on); if (was) was.remove();
    if (on) side.insertAdjacentHTML('beforeend', '<time class="tckat">' + esc(new Date().toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })) + '</time>');
    const state = on ? 'Finished' : 'Pending', key = String(li.dataset.tin || '') + ':' + li.dataset.tck.toLowerCase(), mark = { on, at: new Date().toISOString() };
    TICKS.set(key, mark);
    try { await taskSet(li.dataset.tsub ? { task: li.dataset.tck, state } : { task: li.dataset.tin, step: li.dataset.tck, state }); }
    finally { delete li.dataset.busy; if (TICKS.get(key) === mark) TICKS.delete(key); }
  });
  // A task nobody has taken, taken by the reader; or one given to them, stepped off: written, then read back
  async function taskGive(tag, what) {
    const r = await post('/api/tasks/assign', { task: tag, [what]: true }).catch(() => null);
    if (!r || !r.ok) { toast((r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again")); await taskAfter(); return false; }
    toast(what === 'take' ? Tx('SayItIsYoursNow', "It is yours now") : Tx('SayYouAreOffThisTaskWhoeverHasItInFrontOfThemCa2vob', "You are off this task. Whoever has it in front of them can take it"));
    await taskAfter();
    return true;
  }
  // One clock at a time. A member whose clock runs on another task chooses: move over to this one (the other goes back
  // to Pending), or stay on the other and leave this one as it was.
  function taskBusy(busy) {
    return new Promise(done => {
      const other = taskOf(busy.hashtag), name = other && other.title ? other.title : '#' + busy.hashtag, d = document.createElement('dialog');
      d.className = 'sheet tbusy'; d.setAttribute('aria-label', 'Your clock is already running');
      d.innerHTML = '<p class="q">' + Hx('SayYourClockIsAlreadyRunning', "Your clock is already running") + '</p><p class="dim">' + Hx('SayYouAreOnForNowTimeIsTrackedOnOneTaskAtATime8wuc', "You are on {}, for {} now. Time is tracked on one task at a time.", '<b>' + esc(name) + '</b>', (esc(spanOf((Date.now() - Date.parse(busy.since)) / 1000)))) + '</p>'
        + '<div class="col"><button type="button" class="btn" data-tyes>' + Hx('SaySwitchToThisOneAndSetThatOneBackTo4cdo', "Switch to this one, and set that one back to {}", (esc(W('Pending')))) + '</button><button type="button" class="btn line" data-tno>' + Hx('SayStayOnThatOneAndDoNotStartThisOne5jav', "Stay on that one, and do not start this one") + '</button></div>';
      let said = false; const end = yes => { if (said) return; said = true; d.close(); d.remove(); done(yes); };
      d.addEventListener('click', e => { if (e.target === d || e.target.closest('[data-tno]')) end(false); else if (e.target.closest('[data-tyes]')) end(true); });
      d.addEventListener('cancel', e => { e.preventDefault(); end(false); });
      document.body.appendChild(d); d.showModal(); d.querySelector('[data-tno]').focus();
    });
  }
  views.tasks = tasksView;
