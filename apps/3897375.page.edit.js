  /* The ⋯ at the end of a task: Edit (the post itself), Duplicate, Workspace (set or change), Archive or bring back,
     Delete. And at a workspace: Edit (its name, handle, picture), Duplicate, Archive or bring back, Delete. */
  function dotsMenu(btn, items) {
    taskMenuClose(); taskPopClose();
    const menu = document.createElement('div');
    menu.className = 'ddmenu tsmenu'; menu.setAttribute('role', 'menu');
    menu.innerHTML = items.filter(Boolean).map(([key, ic, label, bad]) => '<button type="button" role="menuitem" data-tdo="' + key + '"' + (bad ? ' class="bad"' : '') + '>' + ic + '<span>' + esc(label) + '</span></button>').join('');
    document.body.appendChild(menu);
    const r = btn.getBoundingClientRect(), w = menu.offsetWidth, h = menu.offsetHeight;
    menu.style.left = Math.max(8, Math.min(r.right - w, innerWidth - w - 8)) + 'px';
    menu.style.top = (r.bottom + h + 8 > innerHeight && r.top - h - 6 > 0 ? r.top - h - 6 : r.bottom + 6) + 'px';
    btn.setAttribute('aria-expanded', 'true');
    tk.menu = { btn, menu, tag: btn.dataset.trowmenu || '', ws: btn.dataset.twsmenu || '' };
    menu.querySelector('button').focus({ preventScroll: true });
  }
  async function dotsDo(what, m) {
    if (m.tag) {
      const t = taskOf(m.tag), tag = m.tag;
      if (what === 'edit') return composer({ edit: tag });
      if (what === 'copyHashtag') return copyText('#' + tag);
      if (what === 'take' || what === 'leave') return taskGive(tag, what);
      if (['workspace', 'people', 'due', 'start'].includes(what)) {            // a field with nothing in it is not shown on the row: it shows while it is being set
        const cell = document.querySelector('.trow[data-task="' + CSS.escape(tag) + '"] [data-tfield="' + what + '"]');
        if (!cell) return toast(Tx('SayOnlyThePeopleThisTaskIsGivenToAndItsCreatorC2c6t', "Only the people this task is given to, and its creator, change it"));
        cell.parentElement.classList.add('show'); return taskPop(cell);
      }
      if (what === 'duplicate') { const r = await post('/api/tasks/duplicate', { task: tag }).catch(() => null); if (!r || !r.ok) return toast((r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again")); toast(Tx('SayDuplicated', "Duplicated"), taskHref(r.hashtag), '#' + r.hashtag); return taskAfter(); }
      if (what === 'archive' || what === 'unarchive') { const r = await post('/api/tasks/archive', { task: tag, on: what === 'archive' }).catch(() => null); if (!r || !r.ok) return toast((r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again")); toast(what === 'archive' ? Tx('SayArchived', "Archived") : Tx('SayBackInItsList', "Back in its list")); return taskAfter(); }
      if (what === 'delete') return act('removePost', { k: 'post', post: tag, mine: !!(t && t.mine) });
    }
    if (m.team) return teamsDo(what, m.team);                  // the same menu, in Teams (apps/5734145.page.js)
    if (m.ws) {
      const w = wsBy(m.ws); if (!w) return;
      if (what === 'edit') return act('editUser', { k: 'user', user: w.handle });
      if (what === 'copyHandle') return copyText('@' + w.handle);
      if (what === 'duplicate' || what === 'archive' || what === 'unarchive' || what === 'delete') {
        if (what === 'delete' && !(await sure(Tx('SayDelete9whx', "Delete {}?", w.name), Tx('SayDelete', "Delete"), Tx('SayTheTeamIsTakenOffTheLedgersListsItsMembersAr6d5j', "The team is taken off the ledger's lists, its members are let go, and the teams under it go up to where it stood. Its tasks stay, without it. The ledger keeps the record.")))) return;
        const r = await post('/api/teams', { do: what, workspace: w.handle, confirmed: what === 'delete' || undefined }).catch(() => null);
        if (!r || !r.ok) return toast((r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"));
        toast(what === 'duplicate' ? Tx('SayDuplicatedAs6t14', "Duplicated as @{}", r.handle) : what === 'archive' ? Tx('SayArchived', "Archived") : what === 'unarchive' ? Tx('SayBackInYourTeams', "Back in your teams") : Tx('SayDeleted', "Deleted"));
        return go(what === 'duplicate' ? listHref(r.handle, '') : listHref('', what === 'unarchive' ? '' : tk.view));
      }
    }
  }
  document.addEventListener('click', e => {
    const rb = e.target.closest('[data-trowmenu]'), wb = e.target.closest('[data-twsmenu]'), item = e.target.closest('.tsmenu [data-tdo]');
    if (item && tk.menu) { e.preventDefault(); e.stopPropagation(); const m = tk.menu; taskMenuClose(); return dotsDo(item.dataset.tdo, m); }
    if (rb) { e.preventDefault(); e.stopPropagation(); if (tk.menu && tk.menu.btn === rb) return taskMenuClose();
      const t = taskOf(rb.dataset.trowmenu); if (!t) return;
      // the entries are the ledger's (@TaskMenu, menus.js), in the order of its followers; which of them this task offers is said here
      const can = { edit: t.edit, duplicate: true, copyHashtag: true, leave: t.forMe, workspace: t.set, people: t.give, start: t.set, due: t.set, unarchive: t.shelve && t.archived, archive: t.shelve && !t.archived, delete: t.mine || (ME && ME.admin) }, had = { workspace: t.workspace, start: t.start, due: t.due };
      return dotsMenu(rb, menuChoices('TaskMenu').filter(x => can[x.key]).map(x => [x.key, coverIcon(x.cover, 'circle-info'), x.key in had ? (had[x.key] ? Tx('SayChange963h', "Change {}", x.name.toLowerCase()) : Tx('SaySet3cs3', "Set {}", x.name.toLowerCase())) : x.name, x.key === 'delete'])); }
    if (wb) { e.preventDefault(); e.stopPropagation(); if (tk.menu && tk.menu.btn === wb) return taskMenuClose();
      const w = wsBy(wb.dataset.twsmenu); if (!w) return;
      return dotsMenu(wb, menuChoices('TaskTeamMenu').filter(x => x.key === 'unarchive' ? w.archived : x.key === 'archive' ? !w.archived : x.key !== 'add' && x.key !== 'move').map(x => [x.key, coverIcon(x.cover, 'circle-info'), x.key === 'edit' ? menuFill(x.name, [W('workspace').toLowerCase()]) : x.name, x.key === 'delete'])); }
  }, true);
  function taskMenuClose(back) { if (!tk.menu) return; tk.menu.menu.remove(); tk.menu.btn.setAttribute('aria-expanded', 'false'); if (back && tk.menu.btn.isConnected) tk.menu.btn.focus(); tk.menu = null; }
  function taskMenu(btn) {
    taskMenuClose(); taskPopClose();
    const menu = document.createElement('div'), now = btn.dataset.now, mine = btn.dataset.mine === '1';
    menu.className = 'ddmenu tsmenu'; menu.setAttribute('role', 'menu'); menu.setAttribute('aria-label', W('TaskStatus'));
    // Working starts their clock and every other state stops it: the menu says which it would do
    const t = taskOf(btn.dataset.tstate), early = t && t.start && Date.parse(t.start.replace(' ', 'T')) > Date.now() ? ', though it is to start after ' + dueLabel(t.start).toLowerCase() : '';
    const note = s => btn.dataset.tin ? '' : s === 'Working' ? (mine ? Tx('SayYourClockIsRunning5711', "your clock is running") : Tx('SayStartsYourClock1ug6', "starts your clock") + early) : mine || now === 'Working' ? Tx('SayStopsTheClock7ui6', "stops the clock") : '';      // a step's status keeps no clock
    menu.innerHTML = inOrder('TaskStatus', T_STATES).map(s => '<button type="button" role="menuitemradio" aria-checked="' + (s === now) + '" data-tset="' + s + '">' + stateIcon(s) + '<span>' + esc(W(s)) + (note(s) && (s !== now || s === 'Working') ? '<small>' + note(s) + '</small>' : '') + '</span>' + (s === now ? icon('check') : '') + '</button>').join('');
    (btn.closest('dialog') || document.body).appendChild(menu);
    const r = btn.getBoundingClientRect(), w = menu.offsetWidth, h = menu.offsetHeight;
    menu.style.left = Math.max(8, Math.min(r.left, innerWidth - w - 8)) + 'px';
    menu.style.top = (r.bottom + h + 8 > innerHeight && r.top - h - 6 > 0 ? r.top - h - 6 : r.bottom + 6) + 'px';
    btn.setAttribute('aria-expanded', 'true');
    tk.menu = { btn, menu, tag: btn.dataset.tstate };
    (menu.querySelector('[aria-checked="true"]') || menu.querySelector('button')).focus({ preventScroll: true });
  }

  /* One press on a field of a task opens what changes it, beside the field: the workspaces to choose from, the people on
     it with a search of every member, or a calendar. A choice is written at once (the task is a post, and the change is
     an edit of its lines), and the people and the calendar stay open for the next one. On the box that adds a task the
     calendar writes the date into the words being typed instead. */
  const taskOf = tag => { const low = String(tag || '').toLowerCase(); return !low ? null : (tk.cur && tk.cur.hashtag.toLowerCase() === low ? tk.cur : (tk.data ? tk.data.tasks : []).find(x => x.hashtag.toLowerCase() === low)) || null; };
  const wsMine = () => (tk.data ? tk.data.workspaces : []).filter(w => w.member || w.follows);
  const wsBy = handle => (tk.data ? tk.data.workspaces : []).find(w => w.handle.toLowerCase() === String(handle || '').toLowerCase()) || null;
  /* The teams stand under each other here as they do in Teams (Shervin, 22 December 2026, 1:28 pm: "Tasks has its own list of 27
     teams, and the tree doesn't reach them"), and come in that order. wsAbove: the ones above one, nearest first; wsWithin:
     one and every team under it, since its list and its number hold their tasks too; wsDeep: how far in one is drawn in a list */
  const wsAbove = w => { const out = []; for (let x = w && w.under ? wsBy(w.under) : null; x && !out.includes(x); x = x.under ? wsBy(x.under) : null) out.push(x); return out; };
  const wsWithin = handle => { const low = String(handle).toLowerCase(); return new Set([low, ...(tk.data ? tk.data.workspaces : []).filter(w => wsAbove(w).some(x => x.handle.toLowerCase() === low)).map(w => w.handle.toLowerCase())]); };
  const wsDeep = (w, list) => wsAbove(w).filter(x => list.includes(x)).length;
  const taskPopValue = p => p.sel ? p.sel + (p.time ? ' ' + p.time : '') : '';
  function taskPopClose(back) {
    const p = tk.pop; if (!p) return;
    tk.pop = null; clearTimeout(p.timer); p.el.remove();
    if (p.btn && p.btn.isConnected) { p.btn.setAttribute('aria-expanded', 'false'); if (back) p.btn.focus(); }
    // an hour typed and not yet written is written as the calendar closes
    if (p.dirty && p.sel && taskPopValue(p) !== p.saved) { if (p.tag) taskEdit({ task: p.tag, [p.what]: taskPopValue(p) }); else taskAddField(H('DueDate'), taskPopValue(p)); }
  }
  function taskPopPlace() {
    const p = tk.pop; if (!p || !p.btn || !p.btn.isConnected) return;
    const r = p.btn.getBoundingClientRect(), w = p.el.offsetWidth, h = p.el.offsetHeight;
    p.el.style.left = Math.max(8, Math.min(r.left, innerWidth - w - 8)) + 'px';
    p.el.style.top = Math.max(8, r.bottom + h + 8 > innerHeight && r.top - h - 6 > 0 ? r.top - h - 6 : Math.min(r.bottom + 6, innerHeight - h - 8)) + 'px';
  }
  function taskPop(btn) {
    const what = btn.dataset.tfield, tag = btn.dataset.task || '', host = btn.closest('dialog') || document.body;
    const same = tk.pop && tk.pop.what === what && tk.pop.tag === tag && tk.pop.host === host;
    taskMenuClose(); taskPopClose(); taskSugClose();
    if (same) return;                                         // a second press on the field closes it
    const t = tag ? taskOf(tag) : null;
    if (tag && !t) return;
    const el = document.createElement('div');
    el.className = (what === 'workspace' ? 'ddmenu ' : '') + 'tpop p-' + what; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', T_FIELD[what]());
    host.appendChild(el);
    const p = tk.pop = { el, btn, host, what, tag, busy: false, timer: 0, drawn: false };
    btn.setAttribute('aria-expanded', 'true');
    if (what === 'people') p.found = null;
    if (what === 'due' || what === 'start') {
      // the month it opens on is the one its date is in, or this one, with today chosen for a due date not set yet
      const value = tag ? t[what] || '' : addField(($('tadd') || {}).value || '', H('DueDate')), today = dayOf(new Date()), at = value ? value.slice(0, 10) : today;
      p.saved = value; p.sel = value ? value.slice(0, 10) : what === 'due' ? today : ''; p.time = value.length > 10 ? value.slice(11) : '';
      p.y = Number(at.slice(0, 4)); p.m = Number(at.slice(5, 7)) - 1;
    }
    el.addEventListener('click', taskPopClick);
    el.addEventListener('input', taskPopInput);
    el.addEventListener('change', taskPopChange);
    taskPopDraw(); taskPopPlace();
    const first = el.querySelector('[data-tfocus]') || el.querySelector('button:not([disabled]), input');
    if (first) first.focus({ preventScroll: true });
  }
  const tpPerson = u => avatar(u, 's') + '<span><b>' + esc(u.name || u.handle) + '</b><small>@' + esc(u.handle) + '</small></span>';
  function taskPopDraw() {
    const p = tk.pop; if (!p) return;
    const t = p.tag ? taskOf(p.tag) : null, x = icon('times') || '×', plus = icon('plus') || '+', tick = icon('check') || '✓';
    if (p.tag && !t) return taskPopClose();
    if (p.what === 'workspace') {
      const cur = t.workspace ? t.workspace.handle.toLowerCase() : '', list = wsMine(), row = (w, on, off) => '<button type="button" role="menuitemradio" style="--d:' + wsDeep(w, list) + '" aria-checked="' + on + '"' + (off ? ' disabled' : ' data-tpws="' + esc(w.handle) + '"') + (on ? ' data-tfocus' : '') + '>' + wsIcon(w) + '<span>' + esc(w.name) + '</span>' + (on ? tick : '') + '</button>';
      p.el.innerHTML = '<p class="tpoph">' + esc(W('workspace')) + '</p>' + list.map(w => row(w, w.handle.toLowerCase() === cur)).join('')
        + (cur && !list.some(w => w.handle.toLowerCase() === cur) ? row(t.workspace, true, true) : '')
        + '<button type="button" role="menuitemradio" aria-checked="' + !cur + '" data-tpws=""' + (cur ? '' : ' data-tfocus') + '><span class="wsi ic">' + x + '</span><span>' + Hx('SayNone', "None") + '</span>' + (cur ? '' : tick) + '</button>'
        + (list.length ? '' : '<p class="hint">' + Hx('SayYouHaveNoYetMakeOneWithTheButtonOnTheLeft30bo', "You have no {} yet. Make one with the button on the left.", (esc(W('workspace').toLowerCase()))) + '</p>');
      return;
    }
    if (p.what === 'people') {
      // a super admin who may change it only as one (Shervin, 15 December 2026, 9:54 am) chooses among the people of its task
      // group: they are offered, and no search for anyone else
      const inGroup = !!(t.giveGroup && t.workspace);
      if (!p.drawn) { p.drawn = true; p.el.innerHTML = (inGroup ? '<p class="hint">' + Hx('SayAsASuperAdminYouChooseAmongThePeopleOf39uu', "As a super admin, you choose among the people of {}.", esc(t.workspace.name)) + '</p>'
        : '<input class="field" type="search" data-tpq data-tfocus placeholder="' + Hx('SaySearchEveryoneOn1urg', "Search everyone on {}", esc(SITE.name)) + '" aria-label="' + Hx('SaySearchForAMemberToPutOnThisTask', "Search for a member to put on this task") + '" autocomplete="off">') + '<div data-tpbody></div>'; }
      const q1 = p.el.querySelector('[data-tpq]'), has = new Set(t.people.map(u => u.handle.toLowerCase())), typed = q1 ? q1.value.trim() : '';
      const near = t.workspace ? (t.groupPeople || (wsBy(t.workspace.handle) || {}).members || []) : [];
      // offered: the reader first, when it is not theirs yet, then the people of its workspace, or whoever was searched for
      const self = ME && !has.has(ME.handle.toLowerCase()) && !p.found && (!inGroup || near.some(u => u.handle.toLowerCase() === ME.handle.toLowerCase())) ? [{ handle: ME.handle, name: ME.name || ME.handle, cover: ME.cover || '' }] : [];
      const offered = [...self, ...(p.found || near).filter(u => !has.has(u.handle.toLowerCase()) && !self.some(s => s.handle.toLowerCase() === u.handle.toLowerCase()))].slice(0, p.found ? 8 : 200);
      p.el.querySelector('[data-tpbody]').innerHTML = (t.people.length ? '<p class="tpoph">' + Hx('SayGivenTo', "Given to") + '</p><ul class="tpl">' + t.people.map(u => '<li><span class="tpw">' + tpPerson(u) + '</span>'
          + '<button type="button" class="ins" data-tprm="' + esc(u.handle) + '" aria-label="' + Hx('SayTakeOffThisTask4lzv', "Take @{} off this task", esc(u.handle)) + '" title="' + Hx('SayTakeOffThisTask', "Take off this task") + '">' + x + '</button></li>').join('') + '</ul>'
          : '')
        + (offered.length ? '<p class="tpoph">' + (p.found || !t.workspace ? Hx('SayAdd', "Add") : Hx('SayIn6ubu', "In {}", esc(t.workspace.name))) + '</p><ul class="tpl">' + offered.map(u => '<li><button type="button" class="tpw" data-tpadd="' + esc(u.handle) + '" aria-label="' + Hx('SayPutOnThisTask6r9k', "Put @{} on this task", esc(u.handle)) + '">' + tpPerson(u) + plus + '</button></li>').join('') + '</ul>'
          : p.found && typed ? '<p class="hint">' + Hx('SayNobodyNewByThatName7zn1', "Nobody new by that name.") + '</p>' : '');
      return;
    }
    // a calendar: the month, a week from Monday to Sunday, and an hour for whoever wants one
    if (!p.drawn) { p.drawn = true; p.el.innerHTML = '<div data-tcalgrid></div><label class="tcalt"><span>' + Hx('SayTime', "Time") + '</span><input class="field" type="time" data-ttimeof aria-label="' + Hx('SayTheHourForADateThatHasOne51jj', "The hour, for a date that has one") + '" value="' + esc(p.time) + '"></label><div class="tcalb" data-tcalbtns></div>'; }
    const today = dayOf(new Date()), first = new Date(p.y, p.m, 1), lead = (first.getDay() + 6) % 7, days = new Date(p.y, p.m + 1, 0).getDate(), value = taskPopValue(p);
    let cells = '';
    for (let i = 0; i < lead; i++) cells += '<span></span>';
    for (let d = 1; d <= days; d++) { const v = p.y + '-' + String(p.m + 1).padStart(2, '0') + '-' + String(d).padStart(2, '0');
      cells += '<button type="button" data-tday="' + v + '"' + (v === p.sel ? ' aria-pressed="true" data-tfocus' : '') + (v === today ? ' aria-current="date"' : '') + '>' + d + '</button>'; }
    p.el.querySelector('[data-tcalgrid]').innerHTML = '<div class="tcalh"><button type="button" class="ins" data-tcal="-1" aria-label="' + Hx('SayTheMonthBefore', "The month before") + '">' + (icon('chevron-left') || '‹') + '</button><b aria-live="polite">' + esc(first.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })) + '</b>'
      + '<button type="button" class="ins" data-tcal="1" aria-label="' + Hx('SayTheMonthAfter', "The month after") + '">' + (icon('chevron-right') || '›') + '</button></div>'
      + '<div class="tcal">' + [...Array(7)].map((_, i) => '<i>' + esc(new Date(2024, 0, 1 + i).toLocaleDateString(undefined, { weekday: 'short' }).slice(0, 2)) + '</i>').join('') + cells + '</div>';
    p.el.querySelector('[data-tcalbtns]').innerHTML = '<button type="button" class="btn line small" data-tcalclear' + (p.saved ? '' : ' disabled') + '>' + Hx('SayClear', "Clear") + '</button><button type="button" class="btn line small" data-tcaltoday>' + Hx('SayToday', "Today") + '</button>'
      + '<button type="button" class="btn small" data-tcaldone>' + (value && value !== p.saved ? Hx('SaySet', "Set") : Hx('SayDone', "Done")) + '</button>';
  }
  // the date as the calendar now has it, written: on the task, or into the words of the task being typed
  async function taskPopDate(close) {
    const p = tk.pop; if (!p) return;
    const value = taskPopValue(p), was = p.saved;
    p.dirty = false; clearTimeout(p.timer);
    if (!p.tag) { taskAddField(H('DueDate'), value); p.saved = value; return close ? taskPopClose(true) : taskPopDraw(); }
    if (value === was) return close ? taskPopClose(true) : taskPopDraw();
    p.saved = value; taskPopDraw();
    if (close) taskPopClose(true);
    const ok = await taskEdit({ task: p.tag, [p.what]: value }, !close);
    if (!ok && tk.pop === p) { p.saved = was; taskPopDraw(); }
  }
  async function taskPopClick(e) {
    const p = tk.pop; if (!p) return;
    e.stopPropagation();
    const t = p.tag ? taskOf(p.tag) : null, ws = e.target.closest('[data-tpws]');
    if (ws) { const tag = p.tag, to = ws.dataset.tpws; taskPopClose(true); if ((t.workspace ? t.workspace.handle : '').toLowerCase() !== to.toLowerCase()) await taskEdit({ task: tag, workspace: to }); return; }
    const rm = e.target.closest('[data-tprm]'), add = e.target.closest('[data-tpadd]');
    if ((rm || add) && t && !p.busy) {
      const now = t.people.map(u => u.handle), q = p.el.querySelector('[data-tpq]');
      const ok = await taskEdit({ task: p.tag, people: rm ? now.filter(h => h.toLowerCase() !== rm.dataset.tprm.toLowerCase()) : [...now, add.dataset.tpadd] }, true);
      if (ok && add && tk.pop === p) { if (q) q.value = ''; p.found = null; taskPopDraw(); if (q) q.focus(); }
      return;
    }
    const nav = e.target.closest('[data-tcal]');
    if (nav) { const d = new Date(p.y, p.m + Number(nav.dataset.tcal), 1); p.y = d.getFullYear(); p.m = d.getMonth(); taskPopDraw(); taskPopPlace(); return; }
    const day = e.target.closest('[data-tday]');
    if (day) { p.sel = day.dataset.tday; return taskPopDate(); }
    if (e.target.closest('[data-tcaltoday]')) { const now = new Date(); p.sel = dayOf(now); p.y = now.getFullYear(); p.m = now.getMonth(); return taskPopDate(); }
    if (e.target.closest('[data-tcalclear]')) { p.sel = ''; p.time = ''; const f = p.el.querySelector('[data-ttimeof]'); if (f) f.value = ''; return taskPopDate(true); }
    if (e.target.closest('[data-tcaldone]')) return taskPopDate(true);
  }
  function taskPopInput(e) {
    const p = tk.pop; if (!p || !e.target.matches('[data-tpq]')) return;
    clearTimeout(p.timer);
    const typed = e.target.value.trim().replace(/^@/, '');
    if (!typed) { p.found = null; taskPopDraw(); return; }
    p.timer = setTimeout(async () => {
      const got = await ask('/api/suggest?sign=%40&q=' + encodeURIComponent(typed));
      if (tk.pop !== p || e.target.value.trim().replace(/^@/, '') !== typed) return;
      p.found = (got || []).map(u => ({ handle: u.name, name: u.title || u.name, cover: u.cover || '' })); taskPopDraw(); taskPopPlace();
    }, 150);
  }
  function taskPopChange(e) {
    const p = tk.pop; if (!p || !e.target.matches('[data-ttimeof]')) return;
    p.time = /^\d{2}:\d{2}/.test(e.target.value) ? e.target.value.slice(0, 5) : ''; p.dirty = true;
    clearTimeout(p.timer);
    if (p.sel) p.timer = setTimeout(() => { if (tk.pop === p) taskPopDate(); }, 900);      // an hour is written once it has stopped changing; on its own it waits for its day
    taskPopDraw();
  }
  // a field written from its popover (keep: the popover stays, and is tied again to the field as it is now drawn)
  async function taskEdit(body, keep) {
    const p = keep ? tk.pop : null;
    if (p) p.busy = true;
    const r = await post('/api/tasks/edit', body).catch(() => null);
    if (!r || !r.ok) { if (p) p.busy = false; toast((r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again")); return false; }
    await taskAfter();
    if (p) {
      p.busy = false;
      if (tk.pop === p) { const b = [...p.host.querySelectorAll('[data-tfield="' + p.what + '"]')].find(x => (x.dataset.task || '') === p.tag); if (b) { p.btn = b; b.setAttribute('aria-expanded', 'true'); } taskPopDraw(); taskPopPlace(); }
    }
    return true;
  }
  document.addEventListener('scroll', () => { if (tk.pop) taskPopPlace(); }, { capture: true, passive: true });

