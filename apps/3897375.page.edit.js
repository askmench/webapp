  /* The ⋯ at the end of a task: Edit (the intent itself), Duplicate, Space (set or change), Archive or bring back,
     Delete. A space's ⋯, here and in Spaces, is the one of apps/5734145.page.js. */
  function dotsMenu(btn, items) {
    taskMenuClose(); taskPopClose();
    const menu = document.createElement('div');
    menu.className = 'ddmenu tsmenu'; menu.dataset.float = ''; menu.setAttribute('role', 'menu');
    menu.innerHTML = items.filter(Boolean).map(([key, ic, label, bad]) => '<button type="button" role="menuitem" data-tdo="' + key + '"' + (bad ? ' class="bad"' : '') + '>' + ic + '<span>' + esc(label) + '</span></button>').join('');
    document.body.appendChild(menu);
    const r = btn.getBoundingClientRect(), w = menu.offsetWidth, h = menu.offsetHeight;
    menu.style.left = Math.max(8, Math.min(r.right - w, innerWidth - w - 8)) + 'px';
    menu.style.top = (r.bottom + h + 8 > innerHeight && r.top - h - 6 > 0 ? r.top - h - 6 : r.bottom + 6) + 'px';
    btn.setAttribute('aria-expanded', 'true');
    tk.menu = { btn, menu, tag: btn.dataset.trowmenu || '' };
    menu.querySelector('button').focus({ preventScroll: true });
  }
  async function dotsDo(what, m) {
    if (m.tag) {
      const t = taskOf(m.tag); let tag = m.tag;
      if (what === 'leave') return taskLeave(tag);
      if (['space', 'people', 'due'].includes(what)) {            // a field with nothing in it is not shown on the row: it shows while it is being set
        const cell = taskCell(what, tag); if (cell.matches('[data-tfield]')) cell.parentElement.classList.add('show');
        return taskPop(cell, what, tag);
      }
      if (what === 'duplicate') { if (t) taskWrite({ title: t.title, due: t.due, start: t.start, repeats: t.repeats, space: t.space, people: t.people, private: t.private, forMe: t.forMe, on: t.on, unassigned: t.unassigned, steps: t.steps && [0, t.steps[1]] }, { to: '/api/tasks/duplicate', body: () => ({ task: tagNow(tag) }), yes: r => toast(Tx('SayDuplicated', "Duplicated"), taskHref(r.hashtag), '#' + r.hashtag) }); return; }
      if (what === 'archive' || what === 'unarchive') { toast(what === 'archive' ? Tx('SayArchived', "Archived") : Tx('SayBackInItsList', "Back in its list")); return taskShelve(tag, what === 'archive'); }
      tag = await tagSoon(tag); if (!tag) return;      // (the rest asks for its hashtag, which one that is being written does not have yet)
      if (what === 'edit') return composer({ edit: tag });
      if (what === 'until' && t) return late('loopFor', { tag, title: t.title, who: (t.people || []).filter(u => !ME || u.handle !== ME.handle).map(u => u.handle), space: t.space ? (t.space.handle || t.space) : '' });
      if (what === 'copyHashtag') return copyText('#' + tag);
      if (what === 'pin' || what === 'unpin') return pinDo(what, { intent: tag });
      if (what === 'delete') return act('removeIntent', { k: 'intent', intent: tag, mine: !!(t && t.mine) });
    }
    if (m.space) return spacesDo(what, m.space);
  }
  document.addEventListener('click', e => {
    const rb = e.target.closest('[data-trowmenu]'), item = e.target.closest('.tsmenu [data-tdo]');
    if (item && tk.menu) { e.preventDefault(); e.stopPropagation(); const m = tk.menu; taskMenuClose(); return dotsDo(item.dataset.tdo, m); }
    if (rb) { e.preventDefault(); e.stopPropagation(); if (tk.menu && tk.menu.btn === rb) return taskMenuClose();
      const t = taskOf(rb.dataset.trowmenu); if (!t) return;
      // the entries are Mench's (@TaskMenu, apps/7748583.js), in the order of its followers; which of them this task offers is said here
      const more = given('MayPinTasks'), pin = more && pinCan({ intent: t.hashtag }), can = { edit: t.edit, duplicate: true, pin: pin === 'pin', unpin: pin === 'unpin', copyHashtag: more, leave: t.forMe, space: t.set, people: t.give, due: t.dates, until: !t.done && given('MayStartLoops'), unarchive: t.shelve && t.archived, archive: t.shelve && !t.archived, delete: t.mine || given('MayRemoveIntents') }, had = { space: t.space, due: t.due };
      return dotsMenu(rb, menuChoices('TaskMenu').filter(x => can[x.key]).map(x => [x.key, coverIcon(x.cover, 'circle-info'), x.key in had ? (had[x.key] ? Tx('SayChange963h', "Change {}", x.name.toLowerCase()) : Tx('SaySet3cs3', "Set {}", x.name.toLowerCase())) : x.name, x.key === 'delete'])); }
  }, true);
  function taskMenuClose(back) { if (!tk.menu) return; tk.menu.menu.remove(); tk.menu.btn.setAttribute('aria-expanded', 'false'); if (back && tk.menu.btn.isConnected) tk.menu.btn.focus(); tk.menu = null; }
  function taskMenu(btn) {
    taskMenuClose(); taskPopClose();
    const menu = document.createElement('div'), now = btn.dataset.now, mine = btn.dataset.mine === '1';
    menu.className = 'ddmenu tsmenu'; menu.dataset.float = ''; menu.setAttribute('role', 'menu'); menu.setAttribute('aria-label', W('TaskStatus'));
    // Working starts their clock and every other state stops it: the menu says which it would do
    const t = taskOf(btn.dataset.tstate), early = t && t.start && Date.parse(t.start.replace(' ', 'T')) > Date.now() ? dueLabel(t.start).toLowerCase() : '';
    const note = s => s === 'Working' ? (mine ? Tx('SayYourClockIsRunning5711', "your clock is running") : early ? Tx('SayStartsYourClockThoughItIsToStartAfter8dwi', "starts your clock, though it is to start after {}", early) : Tx('SayStartsYourClock1ug6', "starts your clock")) : mine || now === 'Working' ? Tx('SayStopsTheClock7ui6', "stops the clock") : '';
    menu.innerHTML = menuPairs('TaskStatus').map(([s, name]) => '<button type="button" class="s-' + s.toLowerCase() + '" role="menuitemradio" aria-checked="' + (s === now) + '" data-tset="' + s + '">' + stateIcon(s) + '<span>' + name + (note(s) && (s !== now || s === 'Working') ? '<small>' + esc(note(s)) + '</small>' : '') + '</span>' + (s === now ? icon('check') : '') + '</button>').join('');
    (btn.closest('dialog') || document.body).appendChild(menu);
    const r = btn.getBoundingClientRect(), w = menu.offsetWidth, h = menu.offsetHeight;
    menu.style.left = Math.max(8, Math.min(r.left, innerWidth - w - 8)) + 'px';
    menu.style.top = (r.bottom + h + 8 > innerHeight && r.top - h - 6 > 0 ? r.top - h - 6 : r.bottom + 6) + 'px';
    btn.setAttribute('aria-expanded', 'true');
    tk.menu = { btn, menu, tag: btn.dataset.tstate };
    (menu.querySelector('[aria-checked="true"]') || menu.querySelector('button')).focus({ preventScroll: true });
  }

  /* One press on a field of a task opens what changes it, beside the field: the spaces to choose from, the people on
     it with a search of every member, or a calendar. A choice is written at once (the task is an intent, and the change is
     an edit of its lines), and the people and the calendar stay open for the next one. On the box that adds a task the
     calendar chooses the day of the task being written. */
  const taskOf = tag => { const it = isTask(tagNow(tag)); return !tag ? null : tk.cur && it(tk.cur) ? tk.cur : (tk.data ? tk.data.tasks : []).find(it) || null; };
  const wsMine = () => (tk.data ? tk.data.spaces : []).filter(w => w.member || w.follows);
  // what is said where a list of theirs would stand, to whoever is in none
  const wsNone = () => (given('MayStartSpaces') ? Hx('SayYouHaveNoSpaceYetMakeOneWithTheButtonOnTheLe58uj', "You have no {space} yet. Make one with the button on the left.") : Hx('SayYouAreInNoSpaceYet2n56', "You are in no {space} yet."));
  const wsBy = handle => (tk.data ? tk.data.spaces : []).find(w => w.handle.toLowerCase() === String(handle || '').toLowerCase()) || null;
  /* The spaces stand under each other here as they do in Spaces, and come in that order. wsAbove: the ones above one, nearest
     first; wsWithin: one and every space under it, since its list and its number hold their tasks too; wsDeep: how far in one is
     drawn in a list */
  const wsAbove = w => { const out = []; for (let x = w && w.under ? wsBy(w.under) : null; x && !out.includes(x); x = x.under ? wsBy(x.under) : null) out.push(x); return out; };
  const wsWithin = handle => { const low = String(handle).toLowerCase(); return new Set([low, ...(tk.data ? tk.data.spaces : []).filter(w => wsAbove(w).some(x => x.handle.toLowerCase() === low)).map(w => w.handle.toLowerCase())]); };
  const wsDeep = (w, list) => wsAbove(w).filter(x => list.includes(x)).length;
  /* ---------- a task that repeats (3897375.repeats.js) ----------
     It is chosen under the calendar of its due date: never, on that day of every week, on that day of every month, or so many days after it was done. The days of a week can be several, each a press */
  const repSays = r => r.way === 'after' ? (r.of[0] === 1 ? Tx('SayTheDayAfterItIsDone', "The day after it is done") : Tx('SayDaysAfterItIsDone7jtw', "{} days after it is done", r.of[0])) : r.way === 'month' ? Tx('SayEveryMonthOnDay5dgr', "Every month on day {}", listed(r.of.map(String))) : r.of.length > 6 ? Tx('SayEveryDay', "Every day") : Tx('SayOn4p7k', "On {}", listed([1, 2, 3, 4, 5, 6, 0].filter(d => r.of.includes(d)).map(d => menuSay('DaysOfTheWeek', d))));
  const repOffers = p => { const d = p.sel || dayOf(new Date()), all = [{ way: 'week', of: [new Date(d + 'T12:00:00').getDay()] }, { way: 'month', of: [Number(d.slice(8))] }, { way: 'after', of: [30] }], at = p.rep ? all.findIndex(r => r.way === p.rep.way && (r.way === 'after' || String(r.of) === String(p.rep.of))) : -1; if (p.rep) { if (at < 0) all.unshift(p.rep); else all[at] = p.rep; } return all; };
  const repField = p => '<label class="tcalt"><span>' + esc(W('TaskRepeats')) + '</span><select class="field" data-trep></select></label><div class="tcal trepw" role="group" data-trepw hidden></div><label class="tcalt" data-trepn hidden><span>' + Hx('SayDays', "Days") + '</span><input class="field" type="number" inputmode="numeric" min="1" max="3650" data-trepdays></label>';
  function repDraw(p) {
    const s = p.el.querySelector('[data-trep]'); if (!s) return; const all = p.offers = repOffers(p), days = p.el.querySelector('[data-trepdays]'), on = !!p.rep && p.rep.way === 'after';
    s.innerHTML = '<option value="">' + Hx('SayNever', "Never") + '</option>' + all.map((r, i) => '<option value="' + i + '"' + (r === p.rep ? ' selected' : '') + '>' + esc(repSays(r)) + '</option>').join('');
    p.el.querySelector('[data-trepn]').hidden = !on; if (on && days !== document.activeElement) days.value = p.rep.of[0];
    const week = p.el.querySelector('[data-trepw]'), wide = !!p.rep && p.rep.way === 'week', had = week.contains(document.activeElement) ? document.activeElement.dataset.trepday : ''; week.hidden = !wide;
    week.innerHTML = wide ? [1, 2, 3, 4, 5, 6, 0].map(d => '<button type="button" data-trepday="' + d + '" aria-pressed="' + p.rep.of.includes(d) + '" aria-label="' + esc(menuSay('DaysOfTheWeek', d)) + '">' + esc(menuSay('DaysInShort', d).slice(0, 2)) + '</button>').join('') : '';
    if (had && wide) week.querySelector('[data-trepday="' + had + '"]').focus();
  }
  // what was chosen, written: on the task, with the day the calendar proposes where it had none, or beside the words of the task being typed
  function repSet(p, r) {
    const due = !p.saved && p.sel ? taskPopValue(p) : ''; p.rep = r; if (due) p.saved = due;
    if (p.tag) return void taskEdit({ task: p.tag, repeats: r || '', ...(due ? { due } : {}) });
    tk.add.repeats = r; if (due) taskAddDue(due); else taskAddSync(true); taskPopDraw(); taskPopPlace();
  }
  const repNext = r => whenSays(whenOf(r.next.due || r.next.start));      // when the next one is due, after one was done
  const repIcon = t => t.repeats ? '<i class="trep" title="' + esc(repSays(t.repeats)) + '">' + pic('TaskRepeats', 'arrows-rotate') + '</i>' : '';
  const taskPopValue = p => p.sel ? p.sel + (p.time ? ' ' + p.time : '') : '';
  function taskPopClose(back) {
    const p = tk.pop; if (!p) return;
    tk.pop = null; clearTimeout(p.timer); p.el.remove();
    if (p.btn && p.btn.isConnected) { p.btn.setAttribute('aria-expanded', 'false'); if (back) p.btn.focus(); }
    // an hour typed and not yet written is written as the calendar closes
    if (p.dirty && p.sel && taskPopValue(p) !== p.saved) { if (p.tag) taskEdit({ task: p.tag, [p.what]: taskPopValue(p) }); else taskAddDue(taskPopValue(p)); }
  }
  function taskPopPlace() {
    const p = tk.pop; if (!p || !p.btn || !p.btn.isConnected) return;
    const r = p.btn.getBoundingClientRect(), w = p.el.offsetWidth, h = p.el.offsetHeight; if (!r.width) return;      // (a field that was just emptied is out of sight: the calendar stays where it stood)
    p.el.style.left = Math.max(8, Math.min(r.left, innerWidth - w - 8)) + 'px';
    p.el.style.top = Math.max(8, r.bottom + h + 8 > innerHeight && r.top - h - 6 > 0 ? r.top - h - 6 : Math.min(r.bottom + 6, innerHeight - h - 8)) + 'px';
  }
  // where a field of a task stands in the list: the field, or the ⋯ of the task where no press on its row changes it
  const taskCell = (what, tag) => { const row = document.querySelector('.tmain .trow[data-task="' + CSS.escape(tag) + '"]'); return row && (row.querySelector('[data-tfield="' + what + '"]') || row.querySelector('[data-trowmenu]')); };
  function taskPop(btn, what = btn.dataset.tfield, tag = btn.dataset.task || '') {
    const host = btn.closest('dialog') || document.body;
    const same = tk.pop && tk.pop.what === what && tk.pop.tag === tag && tk.pop.host === host;
    taskMenuClose(); taskPopClose(); taskSugClose();
    if (same) return;                                         // a second press on the field closes it
    const t = tag ? taskOf(tag) : null;
    if (tag && !t) return;
    const el = document.createElement('div');
    el.className = (what === 'space' ? 'ddmenu ' : '') + 'tpop p-' + what; el.dataset.float = ''; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', T_FIELD[what]());
    host.appendChild(el);
    const p = tk.pop = { el, btn, host, what, tag, timer: 0, drawn: false };
    btn.setAttribute('aria-expanded', 'true');
    if (what === 'people') p.found = null;
    if (what === 'due' || what === 'start') {
      p.reps = what === 'due' && (!tag || t.set); popDay(p, t);
    }
    el.addEventListener('click', taskPopClick);
    el.addEventListener('input', taskPopInput);
    el.addEventListener('change', taskPopChange);
    taskPopDraw(); taskPopPlace();
    const first = el.querySelector('[data-tfocus]') || el.querySelector('button:not([disabled]), input');
    if (first) first.focus({ preventScroll: true });
  }
  // the day the calendar stands on: of the task, or of the one being written. The month it opens on is the one that day is in, or this one, with today chosen for a due date not set yet
  function popDay(p, t) {
    const value = t ? t[p.what] || '' : addField(($('tadd') || {}).value || '', H('DueDate')) || tk.add.due, today = dayOf(new Date()), at = value ? value.slice(0, 10) : today;
    Object.assign(p, { rep: p.what !== 'due' ? null : (t || tk.add).repeats || null, saved: value, sel: value ? value.slice(0, 10) : p.what === 'due' ? today : '', time: value.length > 10 ? value.slice(11) : '', y: Number(at.slice(0, 4)), m: Number(at.slice(5, 7)) - 1 });
  }
  const tpPerson = u => avatar(u, 's') + '<span><b>' + esc(u.name || u.handle) + '</b><small>@' + esc(u.handle) + '</small></span>';
  function taskPopDraw() {
    const p = tk.pop; if (!p) return;
    const t = p.tag ? taskOf(p.tag) : null, x = icon('times') || '×', plus = icon('plus') || '+', tick = icon('check') || '✓';
    if (p.tag && !t) return taskPopClose();
    if (p.what === 'space') {
      const cur = t.space ? t.space.handle.toLowerCase() : '', list = wsMine(), row = (w, on, off) => '<button type="button" role="menuitemradio" style="--d:' + wsDeep(w, list) + '" aria-checked="' + on + '"' + (off ? ' disabled' : ' data-tpws="' + esc(w.handle) + '"') + (on ? ' data-tfocus' : '') + '>' + wsIcon(w) + '<span>' + esc(w.name) + '</span>' + (on ? tick : '') + '</button>';
      p.el.innerHTML = '<p class="tpoph">' + esc(W('workspace')) + '</p>' + list.map(w => row(w, w.handle.toLowerCase() === cur)).join('')
        + (cur && !list.some(w => w.handle.toLowerCase() === cur) ? row(t.space, true, true) : '')
        + '<button type="button" role="menuitemradio" aria-checked="' + !cur + '" data-tpws=""' + (cur ? '' : ' data-tfocus') + '><span class="wsi ic">' + x + '</span><span>' + Hx('SayNone', "None") + '</span>' + (cur ? '' : tick) + '</button>'
        + (list.length ? '' : '<p class="hint">' + wsNone() + '</p>');
      return;
    }
    if (p.what === 'people') {
      // whoever runs its space, and a super admin, who may change it only as that, choose among the people of its space: they are
      // offered, and no search for anyone else
      const inGroup = !!(t.giveGroup && t.space);
      if (!p.drawn) { p.drawn = true; p.el.innerHTML = (inGroup ? '<p class="hint">' + Hx('SayYouChooseAmongThePeopleOf8ujc', "You choose among the people of {}.", esc(t.space.name)) + '</p>'
        : '<input class="field" type="search" data-tpq data-tfocus placeholder="' + Hx('SaySearchEveryoneOn1urg', "Search everyone on {}", esc(SITE.name)) + '" aria-label="' + Hx('SaySearchForAMemberToPutOnThisTask', "Search for {a member} to put on this {task}") + '" autocomplete="off">') + '<div data-tpbody></div>'; }
      const q1 = p.el.querySelector('[data-tpq]'), has = new Set(t.people.map(u => u.handle.toLowerCase())), typed = q1 ? q1.value.trim() : '';
      const near = t.space ? (t.groupPeople || (wsBy(t.space.handle) || {}).members || []) : [];
      // offered: the reader first, when it is not theirs yet, then the people of its space, or whoever was searched for
      const self = ME && !has.has(ME.handle.toLowerCase()) && !p.found && (!inGroup || near.some(u => u.handle.toLowerCase() === ME.handle.toLowerCase())) ? [{ handle: ME.handle, name: ME.name || ME.handle, cover: ME.cover || '' }] : [];
      const offered = [...self, ...(p.found || near).filter(u => !has.has(u.handle.toLowerCase()) && !self.some(s => s.handle.toLowerCase() === u.handle.toLowerCase()))].slice(0, p.found ? 8 : 200);
      const aids = t.edit && !p.found ? ((tk.data && tk.data.agents) || []).filter(u => !has.has(u.handle.toLowerCase())) : [];      // the agents of theirs: one that is given a task does it
      p.el.querySelector('[data-tpbody]').innerHTML = (t.people.length ? '<p class="tpoph">' + Hx('SayGivenTo', "Given to") + '</p><ul class="tpl">' + t.people.map(u => '<li><span class="tpw">' + tpPerson(u) + tpOff(t, u) + '</span>'
          + '<button type="button" class="ins" data-tprm="' + esc(u.handle) + '" aria-label="' + Hx('SayTakeOffThisTask4lzv', "Take @{} off this {task}", esc(u.handle)) + '" title="' + Hx('SayTakeOffThisTask', "Take off this {task}") + '">' + x + '</button></li>').join('') + '</ul>'
          : '')
        + (offered.length ? '<p class="tpoph">' + (p.found || !t.space ? Hx('SayAdd', "Add") : Hx('SayIn6ubu', "In {}", esc(t.space.name))) + '</p><ul class="tpl">' + offered.map(u => '<li><button type="button" class="tpw" data-tpadd="' + esc(u.handle) + '" aria-label="' + Hx('SayPutOnThisTask6r9k', "Put @{} on this {task}", esc(u.handle)) + '">' + tpPerson(u) + tpOff(t, u) + plus + '</button></li>').join('') + '</ul>'
          : p.found && typed ? '<p class="hint">' + Hx('SayNobodyNewByThatName7zn1', "Nobody new by that name.") + '</p>' : '')
        + (aids.length ? '<p class="tpoph">' + esc(W('CustomAgents')) + '</p><ul class="tpl">' + aids.map(u => '<li><button type="button" class="tpw" data-tpadd="' + esc(u.handle) + '" aria-label="' + Hx('SayPutOnThisTask6r9k', "Put @{} on this {task}", esc(u.handle)) + '">' + tpPerson(u) + plus + '</button></li>').join('') + '</ul>' : '');
      return;
    }
    // a calendar: the month (calMonth), and an hour for whoever wants one
    if (!p.drawn) { p.drawn = true; p.el.innerHTML = '<div data-tcalgrid></div><label class="tcalt"><span>' + Hx('SayTime', "Time") + '</span><input class="field" type="time" data-ttimeof aria-label="' + Hx('SayTheHourForADateThatHasOne51jj', "The hour, for a date that has one") + '" value="' + esc(p.time) + '"></label>' + (p.reps ? repField(p) : p.rep ? '<p class="hint">' + esc(repSays(p.rep)) + '</p>' : '') + '<div class="tcalb" data-tcalbtns></div>'; }
    repDraw(p);
    const value = taskPopValue(p); p.el.querySelector('[data-tcalgrid]').innerHTML = calMonth(p);
    p.el.querySelector('[data-tcalbtns]').innerHTML = '<button type="button" class="btn line small" data-tcalclear' + (p.saved ? '' : ' disabled') + '>' + Hx('SayClear', "Clear") + '</button><button type="button" class="btn line small" data-tcaltoday>' + Hx('SayToday', "Today") + '</button>'
      + '<button type="button" class="btn small" data-tcaldone>' + (value && value !== p.saved ? Hx('SaySet', "Set") : Hx('SayDone', "Done")) + '</button>';
  }
  // the date as the calendar now has it, written: on the task, or into the words of the task being typed
  function taskPopDate(close) {
    const p = tk.pop; if (!p) return;
    const value = taskPopValue(p), was = p.saved;
    p.dirty = false; clearTimeout(p.timer); p.saved = value; if (!p.tag) taskAddDue(value);
    if (close) taskPopClose(true); else taskPopDraw(); if (p.tag && value !== was) taskEdit({ task: p.tag, [p.what]: value });
  }
  const tpOff = (t, u) => ((t.away || []).some(h => low(h) === low(u.handle)) ? '<small class="toff">' + Hx('SayOffThatDay7s93', "off that day") + '</small>' : '');      // (apps/11662710.js)
  // somebody who is offered, as they are drawn: whoever was found by name, the people of the space, whoever is on a task here, the reader
  const popWho = (h, found) => [...(found || []), ...(tk.cur && tk.cur.groupPeople || []), meNow()].find(isWho(h)) || addPerson(h) || { handle: h, name: h, cover: '' };
  function taskPopClick(e) {
    const p = tk.pop; if (!p) return;
    e.stopPropagation();
    const t = p.tag ? taskOf(p.tag) : null, ws = e.target.closest('[data-tpws]');
    if (ws) { const tag = p.tag, to = ws.dataset.tpws; taskPopClose(true); if (low(t.space && t.space.handle) !== low(to)) taskEdit({ task: tag, space: to }); return; }
    const rm = e.target.closest('[data-tprm]'), add = e.target.closest('[data-tpadd]');
    if (rm && t) return void taskEdit({ task: p.tag, off: rm.dataset.tprm });
    if (add && t) { const q = p.el.querySelector('[data-tpq]'), on = popWho(add.dataset.tpadd, p.found); if (q) q.value = ''; p.found = null; taskEdit({ task: p.tag, on }); if (q) q.focus(); return; }
    const wd = e.target.closest('[data-trepday]'); if (wd) { const d = Number(wd.dataset.trepday), of = p.rep.of.includes(d) ? p.rep.of.filter(x => x !== d) : [...p.rep.of, d].sort((a, b) => a - b); if (of.length) repSet(p, { way: 'week', of }); return; }      // (one day of the week always stays)
    const day = calPress(e, p);
    if (day === 'month') { taskPopDraw(); taskPopPlace(); return; }
    if (day) { p.sel = day; return taskPopDate(); }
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
      const got = await ask('/api/suggest?sign=@&q=' + encodeURIComponent(typed));
      if (tk.pop !== p || e.target.value.trim().replace(/^@/, '') !== typed) return;
      p.found = (got || []).map(u => ({ handle: u.name, name: u.title || u.name, cover: u.cover || '' })); taskPopDraw(); taskPopPlace();
    }, 150);
  }
  function taskPopChange(e) {
    const p = tk.pop; if (!p) return;
    if (e.target.matches('[data-trep]')) return void repSet(p, e.target.value === '' ? null : p.offers[Number(e.target.value)]);
    if (e.target.matches('[data-trepdays]')) { const n0 = Math.round(Number(e.target.value)); return void (n0 >= 1 && n0 <= 3650 ? repSet(p, { way: 'after', of: [n0] }) : (e.target.value = p.rep.of[0])); }
    if (!e.target.matches('[data-ttimeof]')) return;
    p.time = /^\d{2}:\d{2}/.test(e.target.value) ? e.target.value.slice(0, 5) : ''; p.dirty = true;
    clearTimeout(p.timer);
    if (p.sel) p.timer = setTimeout(() => { if (tk.pop === p) taskPopDate(); }, 900);      // an hour is written once it has stopped changing; on its own it waits for its day
    taskPopDraw();
  }
  document.addEventListener('scroll', () => { if (tk.pop) taskPopPlace(); }, { capture: true, passive: true });

