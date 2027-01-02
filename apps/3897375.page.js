  /* ---------- tasks: the app @tasks ----------
     A task is an intent that references @todo. This page lists the member's tasks (the ones they wrote, the ones that name
     them, and the ones in their spaces) by when they are due, with the spaces to filter by on the left. A task
     opens in a window: its words, its steps (the intents it leads to) to check off, its comments and its history. Its state
     and every check are links on Mench, written by whoever set them (apps/3897375.js). */
  // The groups of My Tasks: what is overdue, today, tomorrow, the rest of this week to Sunday, next week (Monday to Sunday), anything later, and what has no due
  // date: the entities under @TaskDueGroups (apps/7748583.js). One taken out of that list comes last, so that no task is lost from sight
  const tGroups = () => [...menuChoices('TaskDueGroups'), ...((menuNode('TaskDueGroups') || {}).off || [])].map(e => [e.key, e.name]);
  // first: whether each task was closed when the page first read it. A task closed since then stays in the list of what
  // is to do, checked and struck through, so a press takes the check back; one taken back stays among the done ones the
  // same way. Loading the page again is what lets them go.
  // base, own: the list and the task in the window as the server gave them, of which data and cur are made (3897375.page.atonce.js)
  const tk = { sel: new Set(), mass: { panel: '', found: null, last: '' }, view: '', ws: '', base: null, data: null, own: null, cur: null, soon: 0, open: '', tab: '', past: null, span: '', moved: false, draft: new Map(), menu: null, pop: null, first: new Map(), add: { text: '', row: '', at: '', who: [], due: '', space: null, priv: null, me: null }, adds: new Map(), back: null, side: { open: false, at: '', top: 0, sum: new Map() } };      // open: the task its window is on, tab, past, span: which of its tabs, what happened to it, and which stretch of its time is being changed (3897375.page.task.js); add: the task being written, its words and what is chosen for it (3897375.page.add.js), and in which list. me: whether it is given to its writer, and priv: whether it is kept from everyone else (null: as the list has it). adds: what was chosen in the lists before, back: one that was refused, for its window to open on. side: the menu beside the tasks, which is folded into one button on a phone (open: until something in it is pressed)
  // A task is done when its status is one of the statuses placed under @CompletedTasks (DONE) on Mench: Finished and
  // Cancelled, in the order they stand in there. Until Mench lists them, those two.
  const doneStates = () => { const s = menuChoices('CompletedTasks').map(e => e.key); return s.length ? s : ['Finished', 'Cancelled']; };
  const isDone = state => doneStates().includes(state);
  const taskClosed = t => isDone(t.state);
  // one about a home, such as its cleaning, has a button for each report that can be made of it, which opens that report's window over this one, with the home already chosen (apps/7938657.page.reports.js)
  const reportsIn = t => { const can = t.reports ? menuChoices('TaskReports').filter(e => t.reports.may.includes(e.key)) : []; return can.length ? '<p class="ttells" role="group" aria-label="' + esc(W('TaskReports')) + '">' + can.map(e => '<a class="btn line small" data-report="' + esc(e.key) + '" data-home="' + esc(JSON.stringify({ ...t.reports.home, from: t.hashtag })) + '" href="' + esc(appOn(e.key, '', { p: t.reports.home.h })) + '">' + coverIcon(e.cover, 'plus') + ' ' + esc(e.name) + '</a>').join('') + '</p>' : ''; };
  // one that asks for a check of Inventory has the button that opens its form (apps/7929284.page.js)
  const ivInTask = t => ivIsReport(t) && t.on && !taskClosed(t) ? '<p class="ivtask"><button type="button" class="btn" data-ivcount="' + esc(t.hashtag) + '">' + pic('InventoryReport', 'list-check') + ' ' + Hx('SayCheckInventory', "Check {inventory}") + '</button></p>' : '';
  // an order of supplies has the button that fills the cart of a shop with it (apps/7703601.page.js)
  const buysIn = t => t.buys && !taskClosed(t) ? '<p class="ivtask"><button type="button" class="btn" data-suopen="' + esc(t.hashtag) + '">' + pic('SupplyOrders', 'grid') + ' ' + Hx('SayOrderItAtAShop', "Order it at a shop") + '</button></p>' : '';
  // which group a task is in, by the reader's own calendar: a week runs Monday to Sunday; tomorrow is its own group even
  // when it is the Monday of next week
  function taskGroup(t) {
    if (!t.due) return 'none';
    const d = t.due.slice(0, 10), now = new Date(), today = dayOf(now);
    if (d < today) return LEGEND.late !== null && Math.round((Date.parse(today) - Date.parse(d)) / 86400000) >= LEGEND.late ? 'past' : 'today';      // from which day past its own a task is late is a rule on Mench (apps/7949897.js)
    if (d === today) return 'today';
    if (d === dayOf(new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1))) return 'tomorrow';
    const sunday = new Date(now.getFullYear(), now.getMonth(), now.getDate() + (7 - (now.getDay() || 7))), nextSunday = new Date(sunday.getFullYear(), sunday.getMonth(), sunday.getDate() + 7);
    return d <= dayOf(sunday) ? 'week' : d <= dayOf(nextSunday) ? 'next' : 'later';
  }
  // a date in a row of the list, one shape for every row: the month in three letters and the day, and the year in two
  // digits only when it is not this one ("Dec 8", "Jan 12 '27"). No Today or Tomorrow
  const month3 = m => menuSay('Months', m);      // the months are Mench's (@Months, apps/7748583.js)
  const rowDate = v => { const [y, m, d] = String(v).slice(0, 10).split('-').map(Number); return !m ? '' : month3(m) + ' ' + d + (y !== new Date().getFullYear() ? " '" + String(y).slice(-2) : ''); };
  // and its hour, where one was set: "Dec 15, 11a", "Dec 15, 4:30p"; a day alone stays "Dec 15"
  const rowTime = v => { const m = /[ T](\d{1,2}):(\d{2})/.exec(String(v || '')); if (!m) return ''; const h = Number(m[1]); return (h % 12 || 12) + (m[2] !== '00' ? ':' + m[2] : '') + (h < 12 ? 'a' : 'p'); };
  const rowWhen = v => { const d = rowDate(v), t = rowTime(v); return d && t ? d + ', ' + t : d; };
  // one that may begin and is due on the same day says that day once, with the hours from the one to the other: "Dec 15, 11a–4p"
  const oneDay = t => !!t.start && !!t.due && t.start.slice(0, 10) === t.due.slice(0, 10) && (t.start.length < 11 || t.due.length < 11 || t.start < t.due);
  const rowSpan = t => { const from = rowTime(t.start), to = rowTime(t.due); return !from ? rowWhen(t.due) : to ? rowDate(t.due) + ', ' + from + '–' + to : Tx('SayFrom7kl4', "{}, from {}", rowDate(t.due), from); };
  const byDue = (a, b) => (a.due || '9999').localeCompare(b.due || '9999') || String(b.time || '').localeCompare(String(a.time || ''));
  const stateIcon = s => pic(s, { Pending: 'circle', Working: 'circle-half-stroke', Finished: 'circle-check', Cancelled: 'circle-xmark' }[s] || 'circle');
  // time: a span as "1h 05m", a running clock as "1:05:09"
  const spanOf = sec => { sec = Math.max(0, Math.round(sec)); const h = Math.floor(sec / 3600), m = Math.floor(sec % 3600 / 60); return h ? Tx('SayHM2bvb', "{}h {}m", h, String(m).padStart(2, '0')) : m ? Tx('SayM26r3', "{}m", m) : Tx('SayS8mq1', "{}s", sec); };
  const clockOf = sec => { sec = Math.max(0, Math.floor(sec)); return Math.floor(sec / 3600) + ':' + String(Math.floor(sec % 3600 / 60)).padStart(2, '0') + ':' + String(sec % 60).padStart(2, '0'); };
  const spentNow = (base, since) => base + since.reduce((sum, s) => sum + Math.max(0, (Date.now() - Date.parse(s)) / 1000), 0);
  // the time on a task: what is closed, plus every clock running on it, counted on as the page stays open
  const timeChip = (t, cls = '') => { const k = t.tracked; if (!k) return ''; const since = k.live.map(x => x.since);
    return '<span class="ttime' + (since.length ? ' live' : '') + (k.mine ? ' tmine' : '') + (cls ? ' ' + cls : '') + '" data-tclock data-base="' + k.spent + '" data-since="' + esc(since.join(',')) + '" title="' + esc(W('TimeTracking') + (since.length ? Tx('SayOnTheClock5q44', ": {} on the clock", (k.live.map(x => '@' + x.handle).join(', '))) : '')) + '">'
      + (since.length ? '<i class="tdot"></i>' : '') + '<b>' + (since.length ? clockOf(spentNow(k.spent, since)) : spanOf(k.spent)) + '</b></span>'; };
  setInterval(() => { if (document.hidden) return; for (const el of document.querySelectorAll('[data-tclock][data-since]:not([data-since=""])')) { const b = el.querySelector('b'); if (b) b.textContent = clockOf(spentNow(Number(el.dataset.base) || 0, el.dataset.since.split(','))); } }, 1000);
  // A task is given to the members it names with +@. Nobody, and it is unassigned: it shows the user-plus where its people would
  // be, and whoever has it in front of them gives it to themselves or to someone else from there (no "Unassigned", no "Assign to
  // me"). Only the people it is given to change its status.
  const nobody = () => '<span class="tfree" title="' + Hx('SayNobodyYet', "Nobody yet") + '">' + (icon('user-plus') || icon('user')) + '</span>';
  // the status of a task, which is the only way a task is done
  const stateBtn = t => '<button type="button" class="tstate s-' + t.state.toLowerCase() + (t.tracked && t.tracked.mine ? ' on' : '') + '" data-tstate="' + esc(t.hashtag) + '" data-now="' + esc(t.state) + '"' + (t.tracked && t.tracked.mine ? ' data-mine="1"' : '') + ' aria-haspopup="menu" aria-expanded="false"'
    + ' aria-label="' + esc(W('TaskStatus') + ': ' + W(t.state)) + '"' + (t.on ? '' : ' disabled title="' + (t.unassigned ? Hx('SayNobodyHasTakenThisTaskYet', "Nobody has taken this {task} yet") : (t.space ? Hx('SayOnlyThePeopleThisTaskIsGivenToAndWhoeverRuns7et4', "Only the people this {task} is given to, and whoever runs its {space}, change its status") : Hx('SayOnlyThePeopleThisTaskIsGivenToChangeItsStatu2pu3', "Only the people this {task} is given to change its status"))) + '"') + '>' + (t.tracked && t.tracked.mine ? '<i class="tdot"></i>' : stateIcon(t.state)) + '<span>' + esc(W(t.state)) + '</span></button>';
  // One that nobody has, for whoever may take it and not give it to somebody else: taken with a press, where its status stands once somebody has it
  const canTake = t => !!t.unassigned && !!t.pick && !t.give && !taskClosed(t);
  // one a stranger gives the reader: it is theirs once they accept whoever wrote it, or they are taken off it
  const askBtns = t => '<button type="button" class="btn small" data-tyes="' + esc(t.hashtag) + '">' + Hx('SayAccept', "Accept") + '</button> <button type="button" class="btn line small" data-tno="' + esc(t.hashtag) + '">' + Hx('SayDecline', "Decline") + '</button>';
  const takeBtn = t => '<button type="button" class="tstate ttake" data-ttake="' + esc(t.hashtag) + '">' + pic('UnassignedTasks', 'hand') + '<span>' + Hx('SayTakeIt', "Take it") + '</span></button>';
  // To whoever wrote it and runs its project an eye on their faces says that everybody a task is given to has opened it, and when they last did; '' where somebody did not (3897375.opened.js)
  const taskSeenBy = t => { const of = t.seen ? t.people.filter(u => u.handle !== (ME || {}).handle) : [], at = u => t.seen.find(x => x.handle === u.handle); return of.length && of.every(at) ? Tx('SayOpenedBy79qq', "Opened by {}", of.map(u => (u.name || u.handle) + ', ' + stepAt(at(u).at)).join('; ')) : ''; };
  // who a task is given to, side by side (with more than three, a + and how many more). Resting on them names everyone.
  const peopleOf = (list, seen = '') => '<span class="tppl" title="' + esc(list.map(u => (u.name || u.handle) + ' @' + u.handle).join(', ')) + '">' + list.slice(0, list.length > 3 ? 2 : 3).map(u => avatar(u, 's')).join('') + (list.length > 3 ? '<span class="av s">+</span>' : '') + (seen && '<span class="teye" role="img" title="' + esc(seen) + '" aria-label="' + esc(seen) + '">' + icon('eye') + '</span>') + '</span>';
  // a space under its own picture: an emoji or a photo once its maker gave it one, the folder until then
  const wsIcon = w => { const c = String((w && w.cover) || '').trim();
    return /^(https:\/\/|\/)\S+$/.test(c) ? '<img class="wsi" src="' + esc(c) + '" alt="" loading="lazy">'
      : c && !ICON_CLASS.test(c) && c.length <= 16 && !/[\w<>&\s]/.test(c) ? '<span class="wsi wse" aria-hidden="true">' + esc(c) + '</span>'
      : '<span class="wsi ic">' + (coverIcon(c, 'folder-open') || icon('folder-open')) + '</span>'; };
  const taskHref = tag => appOn('tasks', [tk.ws && '@' + tk.ws, tag], { view: tk.view }), listHref = (ws, view) => appOn('tasks', ws && '@' + ws, { view });      // a task over the list it is opened from: /tasks/@Space/Hashtag
  // The lock: shut, a task is read by its writer, by whoever it names with ;@ and by administrators. It is shut from the start for a
  // task of a space, which is kept to that space, and open for one in none (3897375.page.add.js). It says on hover who can read it.
  const lockSay = on => on ? Tx('SayLockedOnlyYouAdministratorsAndWhoeverItNames1oc1', "Locked: only you, {administrators} and whoever it names with ;@ can read it. Press to unlock it.") : Tx('SayUnlockedAnyoneCanReadItPressToLockItToYou9lta', "Unlocked: anyone can read it. Press to lock it to you{}.", (ME ? ' (;@' + ME.handle + ')' : ''));
  const privBtn = (attr, on, why) => '<button type="button" class="ins priv" ' + attr + ' aria-pressed="' + (on ? 'true' : 'false') + '" aria-label="' + esc(why || lockSay(on)) + '" title="' + esc(why || lockSay(on)) + '">' + icon(on ? 'lock' : 'unlock') + '</button>';
  // One field of a task, in the list and in its window alike: a press on it opens what changes it (a list of
  // spaces, the people on it, a calendar). Whoever may not change the task sees the same thing, without the press.
  // When it may start is changed in the window alone. The day it is due is changed with a press in the list by whoever was given that: to everybody else the list is there to open a task, and they change the day in it, or from its ⋯.
  const T_FIELD = { space: () => W('workspace'), people: () => Tx('SayPeople', "People"), start: () => W('StartAfter'), due: () => W('DueDate') };
  function fieldCell(t, what, late, wide) {
    const inner = what === 'space' ? (t.space ? wsIcon(t.space) + '<span>' + esc(t.space.name) + '</span>' : '')
      : what === 'people' ? (!t.people.length ? nobody() : wide ? '<span class="tfolk">' + t.people.map(u => '<span>' + avatar(u, 's') + '<span>' + esc(u.name || u.handle) + '</span></span>').join('') + '</span>' : peopleOf(t.people, taskSeenBy(t)))
      : !t[what] ? '' : wide ? whenBoth(t[what]) : what === 'due' && oneDay(t) ? '<time datetime="' + esc(t.due) + '" title="' + esc(whenSays(whenOf(t.start)) + ' – ' + whenSays(whenOf(t.due))) + '">' + esc(rowSpan(t)) + '</time>' : '<time datetime="' + esc(t[what]) + '" title="' + esc(whenSays(whenOf(t[what]))) + '">' + esc(rowWhen(t[what])) + '</time>';
    const cls = 'tcell f-' + what + (late ? ' late' : '') + (inner ? '' : ' none') + (wide ? ' wide' : '');
    // a task with no due date shows a calendar with a star in its place, in the list and in its window: a press opens the
    // calendar that sets one
    const blank = what === 'due' ? (icon('calendar-star') || icon('calendar') || '+') + (wide ? '<span>' + Hx('SaySetADate', "Set a date") + '</span>' : '')
      : (icon('plus') || '+') + (wide ? '<span>' + (what === 'space' ? Hx('SayChooseOne', "Choose one") : what === 'people' ? Hx('SayAddPeople', "Add people") : Hx('SaySetADate', "Set a date")) + '</span>' : '<span class="tlab">' + esc(T_FIELD[what]()) + '</span>');
    // when it is due is said by whoever has it too; the rest by its writer and whoever runs its space (rightsOf, apps/3897375.js). One that nobody has is taken with a press
    if (what === 'people' && !t.give && t.pick && !wide) return '<button type="button" class="' + cls + '" data-ttake="' + esc(t.hashtag) + '" title="' + Hx('SayTakeIt', "Take it") + '" aria-label="' + Hx('SayTakeIt', "Take it") + '">' + inner + '</button>';
    return (what === 'people' ? t.give : what === 'due' ? t.dates && (wide || given('MayChangeDatesInTheList')) : t.set && (what !== 'start' || wide)) ? '<button type="button" class="' + cls + '" data-tfield="' + what + '" data-task="' + esc(t.hashtag) + '" aria-haspopup="dialog" aria-expanded="false" aria-label="' + esc(Tx('SayChange1r2d', "{}: change", (T_FIELD[what]()))) + '" title="' + esc(T_FIELD[what]()) + '">' + (inner || blank) + '</button>'
      : '<span class="' + cls + '">' + inner + '</span>';
  }
  // The box at the top keeps the tasks whose row holds every word typed. Every task of the list is on the page, and what does not hold them is only out of sight: so whatever was drawn meanwhile, all of
  // them are back the moment the box is cleared
  let taskFind = ''; const taskShut = new Set();
  function taskSift() {
    const words = taskFind.trim().toLowerCase().split(/\s+/).filter(Boolean), no = document.querySelector('.tmain [data-tnone]'); let all = 0, of = 0;
    for (const g of document.querySelectorAll('.tmain .tgroup')) {
      let k = 0;
      for (const li of g.querySelectorAll('.tlist > li')) { const says = words.length ? li.textContent.toLowerCase() : '', on = words.every(w => says.includes(w)); if (li.hidden === on) li.hidden = !on; if (on) k++; of++; }
      g.hidden = !k; g.querySelector('h2 button span').textContent = k; all += k;
    }
    if (no) { no.hidden = !!all; no.innerHTML = all ? '' : nothingFits('tasks', of === 1 ? Hx('Say1TaskHereIsHiddenByIt5qal', "1 {task} here is hidden by it.") : Hx('SayTasksHereAreHiddenByIt1ijk', "{} {tasks} here are hidden by it.", n(of))); }
    massGroups();
  }
  // (sifts: from the first word on, only the rows in sight are laid out as they come and go, so the box answers at once over hundreds of them. A list that is drawn again is laid out whole, and stays where it was scrolled to)
  narrows('tasks', { redraw: taskSift, keys: { q: { get: () => taskFind, set: v => { taskFind = v; } } } });
  document.addEventListener('input', e => { if (e.target.id !== 'tfind') return; taskFind = e.target.value; e.target.closest('.tmain').classList.add('sifts'); taskSift(); });
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-tgroup]'); if (!b) return;
    const key = b.dataset.tgroup, shut = !taskShut.has(key); if (shut) taskShut.add(key); else taskShut.delete(key);
    const g = b.closest('.tgroup'); g.classList.toggle('shut', shut); g.querySelector('.tlist').hidden = shut; b.setAttribute('aria-expanded', String(!shut));
  });
  /* A row is made once for what it says, and has a mark by which the page knows that it still says that (data-v; drawIn, page/atonce.js): with every press the list is drawn again, and all but one of its rows read as
     they did (tasksTake). `rowsFor`: what they all depend on, beside what each says; `brief`: the tasks by their keys, while a row is said by its key and its mark alone, since most are on the page already */
  const rowsMade = new WeakMap(), rows$ = { for: '', brief: null, n: 0 };
  function taskRow(t) {
    const by = rows$.for + tk.sel.has(t.hashtag); let had = rowsMade.get(t); if (!had || had.by !== by) rowsMade.set(t, had = { by, v: ++rows$.n, html: '' });
    if (rows$.brief) { const key = 't/' + t.hashtag; rows$.brief.set(key, () => had.html = (!(t.tracked && t.tracked.live.length) && had.html) || rowMade(t, had.v)); return '<li data-key="' + esc(key) + '" data-v="' + had.v + '"></li>'; }      // (a clock that runs says another time each second)
    return had.html = had.html || rowMade(t, had.v);
  }
  // Several tasks at once (apps/3897375.page.mass.js) are for whoever was given that: everybody else goes through their tasks one by one, in a list with no checks
  const massMay = () => given('MayMassEditTasks');
  function rowMade(t, v) {
    const done = taskClosed(t), late = !done && taskGroup(t) === 'past';      // done: its status is one DONE lists
    // two lines: its check, the title, a pen for whoever may change it, how far its checklist is at the far right, and its ⋯ on the first; who it is given to, the status (a task is done by its status
    // alone), then the dates, the time and the space on the second, under the title, in one line and all but the faces gray. At the left stands its check alone: a press beside the title chooses it, and the whole
    // line is marked (apps/3897375.page.mass.js). A press anywhere else on it opens it
    const sel = tk.sel.has(t.hashtag);      // (chosen by whoever may change several at once, MayMassEditTasks: nobody else has the checks, and their list begins with the titles)
    return '<li class="trow' + (t.state === 'Finished' ? ' fin' : t.state === 'Cancelled' ? ' off' : '') + (sel ? ' sel' : '') + '" data-key="t/' + esc(t.hashtag) + '" data-v="' + v + '" data-task="' + esc(t.hashtag) + '">'
      + (massMay() ? '<label class="tselw"><input type="checkbox" data-tsel="' + esc(t.hashtag) + '"' + (sel ? ' checked' : '') + ' aria-label="' + Hx('SaySelect5hj3', "Select {}", esc(t.title || '#' + t.hashtag)) + '"></label>' : '')
      + '<span class="tt"><span class="tline"><a class="tname" href="' + esc(taskHref(t.hashtag)) + '" data-topen="' + esc(t.hashtag) + '">' + esc(t.title || '#' + t.hashtag) + '</a>' + taskPen(t) + '</span>'
        + (t.steps ? '<small class="tprog' + (t.steps[0] === t.steps[1] ? ' all' : '') + '" title="' + Hx('SayStepsDone', "{Steps} done") + '">' + icon('list-check') + t.steps[0] + '/' + t.steps[1] + '</small>' : '')
        + (t.lead ? '<small class="tpar">' + Hx('SayNextStepWithALead', "Next {step} with {a lead}") + '</small>' : '')      // (somebody to be won: apps/5699101.leads.js)
        + (t.under ? '<small class="tpar" title="' + Hx('SayAStepOfThisTask', "A step of this {task}") + '">↳ <a href="' + esc(taskHref(t.under.hashtag)) + '" data-topen="' + esc(t.under.hashtag) + '">' + esc(t.under.title || '#' + t.under.hashtag) + '</a></small>' : '')
        + '</span>'
      + '<button type="button" class="tdots trdots" data-trowmenu="' + esc(t.hashtag) + '" aria-haspopup="menu" aria-expanded="false" aria-label="' + Hx('SayMoreFor5o70', "More for {}", (esc(t.title || '#' + t.hashtag))) + '">' + icon('ellipsis-h') + '</button>'
      + '<span class="tp">' + fieldCell(t, 'people') + '</span>'
      // the second line in columns of one width on every row: the status, the due date, then the time where there is any,
      // and last the space. A task that is not to be started before a day says that day first, before when it is due:
      // the two dates read in the order they come, and only the day it is due is changed here
      + '<div class="tinfo">'
      + '<span class="ts">' + (t.asks ? askBtns(t) : canTake(t) ? takeBtn(t) : stateBtn(t)) + '</span>'
      + (t.start && !oneDay(t) ? '<span class="tsa" title="' + esc(T_FIELD.start()) + '"><span class="tkey">' + pic('StartAfter', 'clock') + '</span>' + fieldCell(t, 'start') + '</span>' : '')
      + '<span class="td' + (oneDay(t) ? ' tspan' : '') + '" title="' + esc(T_FIELD.due()) + '">' + (t.due || t.dates ? (t.due ? '<span class="tkey">' + pic('DueDate', 'calendar') + '</span>' : '') + fieldCell(t, 'due', late) + repIcon(t) : '') + '</span>'
      + (t.tracked ? '<span class="tti">' + timeChip(t) + '</span>' : '')
      + (t.space || t.set ? '<span class="tw">' + fieldCell(t, 'space') + '</span>' : '')
      + '</div></li>';
  }
  /* The spaces beside the tasks are the tree of Spaces (apps/5734145.page.js): one reading of Mench, one list, one way to
     carry, sort and fold it, so the two cannot differ. What is this app's own is what a line says: it leads to the tasks of its
     space and of every space under it, and its number counts them all */
  const tasksGo = w => { const goes = !w.shut && !w.saving, tag = goes ? 'a' : 'span', name = esc(w.name);      // (shut: a space closed to the ones above it, of which its name is all they see)
    return '<' + tag + ' class="tsgo" title="' + name + '"' + (goes ? ' href="' + esc(listHref(w.handle, tk.view === 'archived' ? 'archived' : '')) + '"' + (tk.ws.toLowerCase() === w.handle.toLowerCase() ? ' aria-current="page"' : '') : '') + '>' + wsIcon(w) + '<span>' + name + '</span>' + (w.shut ? icon('lock') : '<b>' + (tk.side.sum.get(w.id) || 0) + '</b>') + '</' + tag + '>'; };
  const tasksSpace = w => '<div class="wsl1 tsrow">' + spacesGrip(w) + spacesTwist(w) + tasksGo(w)
    + (w.saving ? '' : '<button type="button" class="tdots" data-wsmenu aria-haspopup="menu" aria-expanded="false" aria-label="' + Hx('SayMoreFor5o70', "More for {}", esc(w.name)) + '">' + icon('ellipsis-h') + '</button>') + '</div>';
  // on the way to the space that is open: it, and each space above it. These show wherever they are folded away
  const tasksWay = w => { const cur = tk.ws ? wsBy(tk.ws) : null; return !!cur && [cur, ...wsAbove(cur)].some(x => x.id === w.id); };
  // The spaces of the tasks put where the tree has them, so that every list to choose a space from follows it too, and the tasks of each counted
  function tasksTree() {
    const r = tk.data, at = new Map(spacesList().map((w, i) => [w.id, i])), sum = tk.side.sum = new Map(); if (!r) return;
    for (const w of r.spaces) { const x = spacesBy(w.id), up = x && spacesBy(x.under); if (x) { w.under = up ? up.handle : ''; w.archived = !!x.archived; } }
    r.spaces.sort((a, b) => (at.has(a.id) ? at.get(a.id) : 1e9) - (at.has(b.id) ? at.get(b.id) : 1e9));
    for (const t of r.tasks) { const w = t.space && wsBy(t.space.handle), shelf = tk.view === 'archived'; if (!w || (!!t.archived || !!w.archived) !== shelf || (!shelf && taskClosed(t))) continue;
      for (const x of [w, ...wsAbove(w)]) sum.set(x.id, (sum.get(x.id) || 0) + 1); }
  }
  // The page is drawn again whenever Mench moves. The tree on it stays, and only its lines that say something else are drawn,
  // so nothing is lost of what the member is doing in it; the side keeps its place, and what was just opened is brought into sight
  function sideKeep() {
    const nav = document.querySelector('.tside'), s = tk.side, at = tk.ws + ' ' + tk.view, had = nav && nav.querySelector('.tstree');
    if (nav) s.top = nav.scrollTop; if (s.at !== at) s.open = false;
    return () => {
      const now = document.querySelector('.tside'), ul = now && now.querySelector('.tstree'); if (!ul) return; if (had && had !== ul) ul.replaceWith(had);
      spacesDraw(); now.scrollTop = s.top;
      const on = s.at !== at && now.querySelector('[aria-current]'); s.at = at; if (on) on.scrollIntoView({ block: 'nearest', inline: 'nearest' }); };
  }
  // Where there is no room beside the tasks, as on a phone, the lists and the spaces are behind one button on the line of the search. It says which of them is open, and a press anywhere else closes them again
  function sideOpen(on) { tk.side.open = on; const nav = document.querySelector('.tside'), b = document.querySelector('[data-tstog]'); if (nav) nav.classList.toggle('open', on); if (b) b.setAttribute('aria-expanded', String(on)); }
  document.addEventListener('click', e => { const in$ = e.target.closest('.tside'); if (e.target.closest('[data-tstog]')) sideOpen(!tk.side.open); else if (tk.side.open && (!in$ || e.target.closest('a'))) sideOpen(false); });
  document.addEventListener('keydown', e => { if (e.key !== 'Escape' || !tk.side.open || document.querySelector('dialog[open]')) return; sideOpen(false); const b = document.querySelector('[data-tstog]'); if (b) b.focus(); });
  function tasksHtml(r) {
    rows$.for = [tk.ws, tk.view, dayOf(new Date()), kit, LEGEND.mark, LEGEND.late, given('MayChangeDatesInTheList'), massMay(), ''].join('|');
    const ws = tk.ws.toLowerCase(), inside = ws ? wsWithin(ws) : null, inWs = t => !ws || (!!t.space && inside.has(t.space.handle.toLowerCase())), closed = tk.view === 'done', shelf = tk.view === 'archived', free = tk.view === 'free';
    // Archived: tasks put away, and every task of a space put away. They leave My Tasks and DONE for a list of their own,
    // which, like DONE, is offered only once it holds something.
    const wsAway = new Set(r.spaces.filter(w => w.archived).map(w => w.handle.toLowerCase())), away = t => !!t.archived || (!!t.space && wsAway.has(t.space.handle.toLowerCase()));
    // My Tasks, which the app opens on, DONE and Archived hold the tasks given to the reader; a space holds all of its own. Archived also holds what
    // the reader archived, whoever it is given to, so that it can be brought back from there
    const mineOnly = t => ws ? true : !!(t.forMe || t.aided), putAway = t => ws ? true : !!(t.forMe || t.aided || t.archivedMine);      // (aided: one an agent does for the reader)
    const live = r.tasks.filter(t => !away(t) && mineOnly(t)), stored = r.tasks.filter(t => away(t) && putAway(t));
    const liveAll = r.tasks.filter(t => !away(t)), storedAll = r.tasks.filter(away), myLive = liveAll.filter(t => t.forMe || t.aided), myStored = storedAll.filter(t => t.forMe || t.aided || t.archivedMine);
    // Unassigned: the open tasks nobody has taken, that the reader could take or give to someone
    const waiting = liveAll.filter(t => t.unassigned && (t.pick || t.give) && !taskClosed(t)), freeName = W('UnassignedTasks') || Tx('SayUnassigned', "Unassigned");
    // and under what the reader has to do stands what they could take. Whoever may give it to anybody has the list Unassigned for that
    const pool = ws || closed || shelf || free ? [] : waiting.filter(canTake).sort(byDue);
    // over it all, what strangers ask of them: none of it is theirs until they say yes
    const asked = ws || closed || shelf || free ? [] : liveAll.filter(t => t.asks && !taskClosed(t)).sort(byDue);
    const all = (free ? waiting : shelf ? stored : live).filter(inWs), cur = r.spaces.find(w => w.handle.toLowerCase() === ws), name = W('workspace');
    // to do: what is Pending or Working, and what was closed since the page was loaded. Done: what is Finished or
    // Cancelled, the latest first, and what was taken back since the page was loaded.
    const shown = shelf || free ? all : all.filter(t => closed ? taskClosed(t) || tk.first.get(t.hashtag) === true : !taskClosed(t) || tk.first.get(t.hashtag) === false);
    const openIn = list => list.filter(t => !taskClosed(t)).length, doneIn = list => list.filter(taskClosed).length;
    // the spaces stand beside the tasks as the tree of Spaces (tasksSpace, drawn by spacesDraw); under it the ones that are not in it: a
    // space they only follow, or one a task of theirs is in
    const others = r.spaces.filter(w => (shelf ? w.archived : !w.archived) && !spacesBy(w.id));
    const side = '<nav class="tside' + (tk.side.open ? ' open' : '') + '" aria-label="' + esc(W('tasks')) + '">' + fold2Btn('tasks') + '<div class="tslists">'
      // the lists that stand under @tasks on Mench, each where it has anything
      + (lists => menuChoices('tasks').map(e => lists[e.key] || '').join(''))({
        open: '<a href="' + urlOf('tasks') + '"' + (!ws && !closed && !shelf && !free ? ' aria-current="page"' : '') + ' title="' + esc(W('MyTasks')) + '">' + pic('MyTasks', 'list-check') + '<span>' + esc(W('MyTasks')) + '</span><b>' + openIn(myLive) + '</b></a>',
        free: waiting.length || free ? '<a href="' + esc(listHref('', 'free')) + '"' + (!ws && free ? ' aria-current="page"' : '') + ' title="' + Hx('SayTasksNobodyHasTakenYet', "{Tasks} nobody has taken yet") + '">' + pic('UnassignedTasks', 'hand') + '<span>' + esc(freeName) + '</span><b>' + waiting.length + '</b></a>' : '',
        done: doneIn(myLive) || closed ? '<a href="' + esc(listHref('', 'done')) + '"' + (!ws && closed ? ' aria-current="page"' : '') + ' title="' + esc(W('CompletedTasks')) + '">' + pic('CompletedTasks', 'circle-check') + '<span>' + esc(W('CompletedTasks')) + '</span><b>' + doneIn(myLive) + '</b></a>' : '',
        archived: myStored.length || wsAway.size || shelf ? '<a href="' + esc(listHref('', 'archived')) + '"' + (!ws && shelf ? ' aria-current="page"' : '') + ' title="' + esc(W('ArchivedTasks')) + '">' + pic('ArchivedTasks', 'box-archive') + '<span>' + esc(W('ArchivedTasks') || Tx('SayArchived', "Archived")) + '</span><b>' + myStored.length + '</b></a>' : ''
      }) + '</div>'
      + '<div class="twshd"><h2><a href="' + esc(urlOf('spaces')) + '">' + esc(W('Workspaces')) + '</a></h2>'
      + (given('MayStartSpaces') ? '<button type="button" class="twsplus" data-twsnew title="' + Hx('SayNewSpace', "New {space}") + '" aria-label="' + Hx('SayNewSpace', "New {space}") + '">' + icon('plus') + Hx('SayNew', "New") + '</button>' : '') + '</div>'
      + '<ul class="wstree tstree" data-own aria-label="' + esc(W('Workspaces')) + '"></ul>'
      + others.map(w => '<div class="tsrow">' + tasksGo(w) + '</div>').join('')
      + '</nav>';
    // a space is an entity: its name and its picture (an emoji or a photo) are changed where any entity's are
    const wsHead = cur ? '<div class="twshead">' + wsAbove(cur).reverse().map(x => '<a class="twsup" data-keep href="' + esc(listHref(x.handle, tk.view)) + '" title="' + Hx('SayTheTasksOfAndOfEverySpaceUnderIt3aci', "The {tasks} of {} and of every {space} under it", esc(x.name)) + '">' + esc(x.name) + '</a><i class="twsin" aria-hidden="true">/</i>').join('')
      + wsIcon(cur) + '<a href="/@' + esc(cur.handle) + '" data-glance="@' + esc(cur.handle) + '">' + esc(cur.name) + '</a>'
      + '<span class="twstabs">' + (tabs => menuChoices('tasks').map(e => tabs[e.key] || '').join(''))({      // as the menu beside it
        open: '<a data-keep href="' + esc(listHref(cur.handle, '')) + '"' + (closed || free ? '' : ' aria-current="page"') + '>' + esc(W('PendingTasks')) + '</a>',
        free: waiting.some(inWs) || free ? '<a data-keep href="' + esc(listHref(cur.handle, 'free')) + '"' + (free ? ' aria-current="page"' : '') + '>' + esc(freeName) + ' <i>' + waiting.filter(inWs).length + '</i></a>' : '',
        done: '<a data-keep href="' + esc(listHref(cur.handle, 'done')) + '"' + (closed ? ' aria-current="page"' : '') + '>' + esc(W('CompletedTasks')) + '</a>'
      }) + '</span>'
      + (cur.runs ? '<button type="button" class="btn line small" data-twsedit="' + esc(cur.handle) + '" title="' + Hx('SayItsNameAndItsPictureAnEmojiOrAPhoto4qvy', "Its name and its picture: an emoji or a photo") + '">' + pic('EntityEditor', 'feather') + ' ' + Hx('SayEdit', "Edit") + '</button>' : '')
      // its people are seen and changed where every space's are, in Spaces
      + (cur.member || cur.runs ? '<a class="btn line small" href="' + esc(appOn('spaces', '@' + cur.handle)) + '">' + icon('user') + ' ' + Hx('SayMembers60oj', "{Members} {}", '<i>' + cur.members.length + '</i>') + '</a>' : '') + '</div>' : '';
    const mine = r.tasks.find(t => t.tracked && t.tracked.mine);
    const now = mine ? '<div class="tnow" role="status"><i class="tdot"></i><span>' + Hx('SayYourClockIsRunningOn', "Your clock is running on") + ' <a href="' + esc(taskHref(mine.hashtag)) + '" data-topen="' + esc(mine.hashtag) + '">' + esc(mine.title || '#' + mine.hashtag) + '</a></span>'
      + '<span class="ttime live tmine" data-tclock data-base="0" data-since="' + esc(mine.tracked.mine) + '"><b>' + clockOf(spentNow(0, [mine.tracked.mine])) + '</b></span>' + stateBtn(mine, mine.hashtag) + '</div>' : '';
    // Each group opens and closes at its heading, and stays as it was left while the page is open; what the box at the top keeps is seen to once they are on the page (taskSift)
    const section = (key, label, list) => {
      const rows = list.map(taskRow); if (!rows.length) return '';
      const shut = taskShut.has(key);
      return '<section class="tgroup g-' + key + (shut ? ' shut' : '') + '" data-key="g/' + key + '" aria-labelledby="tg-' + key + '"><h2 id="tg-' + key + '">'
        + '<button type="button" data-tgroup="' + key + '" aria-expanded="' + !shut + '"><b>' + esc(label) + '</b> <span>' + rows.length + '</span>' + icon('chevron-down') + '</button>'
        // the check of a group chooses every task in it, in every view (apps/3897375.page.mass.js). It stands behind the name of the group, and not over the checks of its tasks
        + (massMay() ? '<label class="tselw tgsel"><input type="checkbox" data-tgsel="' + key + '" aria-label="' + Hx('SaySelectAllIn9doj', "Select all in {}", esc(label)) + '" title="' + Hx('SaySelectAllIn9doj', "Select all in {}", esc(label)) + '"></label>' : '') + '</h2><ul class="tlist"' + (shut ? ' hidden' : '') + '>' + rows.join('') + '</ul></section>';
    };
    const at$ = free ? 'UnassignedTasks' : closed ? 'CompletedTasks' : shelf ? 'ArchivedTasks' : 'MyTasks', finder = '<div class="tfind">' + icon('search') + '<input type="search" id="tfind" class="field" placeholder="' + Hx('SaySearchTheseTasks', "Search these {tasks}") + '" aria-label="' + Hx('SaySearchTheseTasks', "Search these {tasks}") + '" value="' + esc(taskFind) + '" autocomplete="off"></div>';
    // over the list stands its search and nothing else; on a phone, before it, the button that opens the lists and the spaces (sideOpen)
    const bar = '<div class="tfindrow"><button type="button" class="tstog" data-tstog aria-expanded="' + !!tk.side.open + '">' + (cur ? wsIcon(cur) : pic(at$, 'list-check')) + '<span>' + esc(cur ? cur.name : W(at$)) + '</span>' + icon('chevron-down') + '</button>' + (shown.length || pool.length || asked.length || taskFind ? finder : '') + '</div>';
    const latest = (a, b) => String(b.stateAt || '').localeCompare(String(a.stateAt || ''));
    const groups = shelf ? section('arc', W('ArchivedTasks') || Tx('SayArchived', "Archived"), shown.slice().sort(latest)) : closed ? section('back', Tx('SayTakenBack', "Taken back"), shown.filter(t => !taskClosed(t)).sort(latest)) + doneStates().map(st => section(st === 'Finished' ? 'fin' : st === 'Cancelled' ? 'can' : st.toLowerCase(), W(st), shown.filter(t => t.state === st).sort(latest))).join('')
      : section('asks', Tx('SayFromPeopleYouHaveNotAccepted', "From people you have not accepted"), asked) + tGroups().map(([key, label]) => section(key, label, shown.filter(t => taskGroup(t) === key).sort(byDue))).join('') + section('free', freeName, pool);
    const columns = '', columnsWere = '<div class="thead" aria-hidden="true"><span></span><span>' + Hx('SayTask', "{Task}") + '</span><span class="tw">' + esc(name) + '</span><span class="tp">' + Hx('SayPeople', "People") + '</span><span class="tsa">' + esc(W('StartAfter')) + '</span><span class="td">' + esc(W('DueDate')) + '</span><span class="tti">' + esc(W('TimeTracking')) + '</span><span class="ts">' + esc(W('TaskStatus')) + '</span></div>';
    const none = free ? empty(Tx('SayNothingIsWaiting', "Nothing is waiting"), Tx('SayATaskNobodyHasTakenShowsHereForThePeopleOfIt3ide', "{A task} nobody has taken shows here for the people of its {space}. Whoever assigns it to themselves works on it."))
      : shelf ? empty(Tx('SayNothingArchived', "Nothing archived"), Tx('SayATaskOrASpacePutAwayShowsHereAndCanBeBrought6n48', "{A task} or {a space} put away shows here, and can be brought back.")) : closed ? empty(Tx('SayNothingHereYet', "Nothing here yet"), Tx('SayATaskShowsHereOnceItIsSetToFinishedOrCancell45sr', "{A task} shows here once it is set to {Finished} or {Cancelled}, the latest first."))
      : all.length ? empty(Tx('SayNothingLeftToDo', "Nothing left to do"), Tx('SayEveryTaskHereIsDoneTheyAreUnder1y8u', "Every {task} here is done: {}. They are under {}.", doneStates().map(W).join(', '), W('CompletedTasks')))
      : cur ? empty(Tx('SayNoTasksInYet9ood', "No {tasks} in {} yet", cur.name), Tx('SayPressNewTaskToWriteTheFirst6au7', "Press New {task} to write the first.")) : empty(Tx('SayNoTasksYet', "No {tasks} yet"), Tx('SayWhatYouHaveToDoShowsHereAsSoonAsATaskIsGiven8gyi', "What you have to do shows here, as soon as {a task} is given to you."));
    return '<div class="tasks' + (fold2('tasks') ? ' f2' : '') + '"' + sideStyle('tasks') + '>' + side + sideGrip('tasks') + '<div class="tmain' + (massMay() ? '' : ' plain') + '">' + bar + wsHead + now + (shown.length || pool.length || asked.length ? columns + groups + '<div data-tnone data-own hidden></div>' : none) + (r.more ? '<p class="hint pad">' + Hx('SayYour500NewestTasksAreShown45n1', "Your 500 newest {tasks} are shown.") + '</p>' : '') + '<div class="tmass" id="tmass" data-own hidden></div></div></div>';
  }
  // the list the address names, and the task that is open over it
  function tasksAt(arg) { const { entity, intent } = onOf(arg), view = new URLSearchParams(location.search).get('view'); document.title = W('tasks') + ' | ' + SITE.name; tk.ws = entity; tk.view = ['done', 'archived', 'free'].includes(view) ? view : ''; return intent; }      // free: the tasks nobody has taken
  // and its window with it: opened over the list, or shut where the address names none
  function tasksWin(open) { const d = $('tdlg'), up = !!d && d.open; if (open) { if (!up || low(tk.open) !== low(open)) taskOpen(open); } else if (up) d.close(); }
  async function tasksView(arg) {
    if (!ME) return signInFirst();
    taskMenuClose(); taskSugClose(); taskPopClose();
    const open = tasksAt(arg), n0 = ws.n, [{ r, at }, t] = await Promise.all([readBehind('tasks', '/api/tasks'), readBehind('tasks', '/api/spaces').catch(() => ({}))]);
    if (!r || r.preparing) return appHead('tasks') + empty(Tx('SayTasksAreBeingPrepared', "{Tasks} are being prepared"), Tx('SayTryAgainInAMinute2ogv', "Try again in a minute."));
    for (const t of r.tasks) if (!tk.first.has(t.hashtag)) tk.first.set(t.hashtag, taskClosed(t));
    // a space that was renamed, or is no longer one of theirs: the whole list in its place
    if (tk.ws && !r.spaces.some(w => w.handle.toLowerCase() === tk.ws.toLowerCase())) { tk.ws = ''; history.replaceState(null, '', open ? taskHref(open) : listHref('', tk.view)); }
    ws.sel.clear(); if (!wsSeen || !ws.busy) spacesTake(t.r, wsSeen ? n0 : ws.n); tasksTake(r, at);
    const side = sideKeep();
    ready = () => { side(); tasksDrawn(); tasksWin(open); };
    return appHead('tasks', '', taskNew() + makersCog()) + tasksHtml(tk.data);
  }
  // Another list of the same tasks, or one of them opened or shut, is drawn at once from what is here: every list is one part of the same reading, which goes on being read again as Mench moves
  function tasksBeside(arg, mine, page) {
    if (!ME || !tk.base || !document.querySelector('#main > .tasks')) return false; taskMenuClose(); taskSugClose(); taskPopClose();
    const open = tasksAt(arg); if (tk.ws && !wsBy(tk.ws)) return false; const side = sideKeep(); drawnPage = page; tasksShow(); side(); tasksWin(open); return true;
  }

  // (read again, it draws what changed in place, with what was changed here since the reading began laid over it: page/current.js. With a menu of a task open, or the window of a new one, it is not drawn again under that)
  views.tasks = tasksView; Object.assign(tasksView, { beside: tasksBeside, patch: () => { if (!document.querySelector('#main > .tasks')) return false; tasksShow(); return true; }, lays: true, shows: () => ['/api/tasks', '/api/spaces'] }); holds.push(() => !!(tk.menu || tk.pop || $('tadd')));
