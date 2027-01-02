  /* ---------- a new task, in a window of its own ----------
     One press on New (taskNew, page/alike.js) opens it: beside the name of Tasks, and on a day of the calendar for one that is due that day. The list itself holds tasks and nothing to write one in.

     What is to be done is written in the way an intent is: the title on the first line, more lines as they come (the box
     grows with them), @ for the people on it and # for its steps. Under it stands what can be chosen instead of written:
     the space it goes in, the people it is given to, when it is due and who reads it.

     Who reads it is the lock's to say: a task of a space is kept to that space until the lock is opened, and one in no space to its writer and whoever it
     names, unless the rules of Tasks have it open there (goesBy). priv: null until it was pressed.

     What is chosen stands beside the words and not in them (tk.add), so it is as it was once the task is added, and the next one
     needs its title and nothing else. It belongs to the list it was chosen in: another list has choices of its own. Closed with no task
     added, the window leaves them as they were. What the words say themselves (@DueDate 2026-12-31, +@Ana) counts first. */
  const addNone = () => ({ who: [], due: '', space: null, priv: null, me: null, repeats: null });      // (space: null until one was chosen, and '' for none)
  const addChose = () => !!(tk.add.who.length || tk.add.due || tk.add.space !== null || tk.add.priv !== null || tk.add.me !== null || tk.add.repeats);
  const addNow = () => { const { who, due, space, priv, me, repeats } = tk.add; return { who, due, space, priv, me, repeats }; };
  function addHere() {
    const at = tk.ws.toLowerCase(), a = tk.add; if (a.at === at) return;
    tk.adds.set(a.at, addNow()); Object.assign(a, tk.adds.get(at) || addNone(), { at });
  }
  const saysHandle = (text, h) => new RegExp('(^|[^A-Za-z0-9_.])[;:_|+]?@' + rxSafe(h) + '(?![A-Za-z0-9_])', 'i').test(text);
  const addField = (text, handle) => { const m = new RegExp('^[ \\t]*@' + rxSafe(handle) + '[ \\t]+(\\d{4}-\\d{2}-\\d{2}(?:[ T]\\d{1,2}:\\d{2})?)[ \\t]*$', 'im').exec(text); return m ? m[1].replace('T', ' ') : ''; };
  const addWs = text => wsMine().find(w => saysHandle(text, w.handle)) || null;
  // the space its list is of, and in the member's own list the one they are in, where they are in one alone
  const wsHere = () => { const w = tk.ws ? wsBy(tk.ws) : null, all = w ? [w] : tk.ws ? [] : wsMine(); return all.length === 1 && (all[0].member || all[0].follows) ? all[0] : null; };
  const addIn = text => addWs(text) || (tk.add.space === null ? wsHere() : wsBy(tk.add.space));           // the space the task being written will be in
  const taskAddPriv = ws => (tk.add.priv === null ? goesBy({ space: ws }, 'kept') : tk.add.priv);
  // the shortest name of somebody that nobody beside them goes by too: the first, all of it, or their handle
  const shortName = (u, all) => [x => (x.name || x.handle).split(' ')[0], x => x.name || x.handle].map(f => [f(u), all.filter(x => f(x) === f(u)).length]).filter(([, k]) => k < 2).map(([s]) => s)[0] || '@' + u.handle;
  const taskNewBody = () => '<div class="ta"><textarea class="field tin" id="tadd" name="text" rows="2" maxlength="' + longest('CharactersInAMessage') + '" placeholder="' + Hx('SayWhatIsToBeDone', "What is to be done") + '" aria-label="' + Hx('SayANewTaskItsTitleOnTheFirstLineThenAnythingEl0lgn', "A new {task}: its title on the first line, then anything else about it. +@ gives it to someone, _@ makes them {an administrator} of it, # names {a step}") + '" aria-autocomplete="list" aria-controls="tsug" autocomplete="off"></textarea>'
    + '<ul class="sug" id="tsug" role="listbox" aria-label="' + Hx('SaySuggestions', "Suggestions") + '" hidden></ul></div><div class="meant" data-meant data-own hidden></div><dl class="tmeta taddrow" data-taddrow></dl>' + dlgEnd(Tx('SayAddTask', "Add {task}"));
  // `day`: the one it is due, where it was asked for on a day of the calendar: that task's, and not kept for the next. Over another page than Tasks it is a task of the member's own, and the spaces and the people it offers are asked for first
  const taskNewOpen = windowOnce(async (day = '') => {
    if (!ME) return go(loginFor());
    if (route()[0] !== 'tasks') Object.assign(tk, { ws: '', view: '' });
    if (!tk.data) { const at = Date.now(), r = await get('/api/tasks').catch(() => null); if (r && r.spaces && !tk.data) tasksTake(r, at); }
    addHere(); const was = addNow(), back = tk.back; tk.back = null; if (day) tk.add.due = day; Object.assign(tk.add, { text: '', row: '', done: false }, back && back.chose);
    const d = dialog(Tx('SayNewTask', "New {task}"), pic('tasks', 'square-check'), taskNewBody(), { save: 'newtask', tadd: '' }); dlgApp('tasks');
    d.addEventListener('close', () => { taskSugClose(); taskPopClose(); if (!tk.add.done) Object.assign(tk.add, was); else if (day && tk.add.due === day) tk.add.due = was.due; }, { once: true });
    if (back) { $('tadd').value = back.text; d.dataset.dirty = '1'; sayIn(d.querySelector('form'), back.why); taskMeant($('tadd')); } taskAddSync(true);
  });
  // One that was refused: its window is open again with all that was written and chosen for it. Where another window is open by then, or something is being written, its words wait for the next press on New task
  function taskNewBack(was) { tk.back = was; if (document.querySelector('dialog[open]') || writing()) toast(was.why); else taskNewOpen(); }
  function taskAddSync(force) {
    const ta = $('tadd'), row = ta && ta.form.querySelector('[data-taddrow]');
    if (!row) return;
    tk.add.text = ta.value;
    ta.style.height = 'auto'; ta.style.height = Math.min(320, ta.scrollHeight + 2) + 'px';
    const text = ta.value, named = addWs(text), ws = addIn(text), priv = taskAddPriv(ws), list = wsMine(), due = addField(text, H('DueDate')) || tk.add.due;
    // the people of its space, twelve of them, after whoever was chosen and is not among those; and the agents of its writer, who do what they are given (apps/3897375.agents.js)
    const same = u => x => x.handle.toLowerCase() === u.handle.toLowerCase(), near = [...(ws ? ws.members || [] : []).filter(u => u.handle !== ME.handle && !saysHandle(text, u.handle)).slice(0, 12), ...((tk.data && tk.data.agents) || []).filter(u => !saysHandle(text, u.handle))];
    const folk = [...tk.add.who.filter(u => !near.some(same(u)) && !saysHandle(text, u.handle)), ...near];
    // given to its writer or not: said by a chip, pressed already in their own list and not in a space's, where a task waits for whoever takes it
    const meOn = taskAddMine(text), lock = !ws ? '' : priv ? Tx('SayKeptToItsPeopleThoseOfTheSpacesAboveItWhoeve5p4g', "Kept to {}: its people, those of the {spaces} above it, whoever it names and {administrators} can read it. Press to let everyone read it.", ws.name) : Tx('SayEveryoneCanReadItPressToKeepItTo8jrr', "Everyone can read it. Press to keep it to {}.", ws.name);
    const rows = [
      // the space is asked for unless the words name one
      ...(named ? [[W('workspace'), '<span class="taddin">' + wsIcon(named) + '<span>' + esc(named.name) + '</span></span>']] : list.length ? [[W('workspace'), '<select class="field taddws" data-taddws aria-label="' + esc(W('workspace')) + '"><option value="">' + Hx('SayNone', "None") + '</option>' + list.map(w => '<option value="' + esc(w.handle) + '"' + (w === ws ? ' selected' : '') + '>' + '\u00a0\u00a0'.repeat(wsDeep(w, list)) + esc(w.name) + '</option>').join('') + '</select>']] : []),
      [Tx('SayGivenTo', "Given to"), '<span class="taddppl" role="group" aria-label="' + Hx('SayWhoTheTaskIsGivenTo', "Who the {task} is given to") + '">'
        + '<button type="button" class="tchip tme" data-taddme aria-pressed="' + meOn + '" title="' + (meOn ? Hx('SayGivenToYouPressToLeaveItForWhoeverTakesIt8j3b', "Given to you. Press to leave it for whoever takes it") : Hx('SayGivenToNobodyYetPressToGiveItToYourself26ps', "Given to nobody yet. Press to give it to yourself")) + '">' + avatar(ME, 'xs') + '<span>' + Hx('SayMe', "Me") + '</span></button>'
        + folk.map(u => { const on = tk.add.who.some(same(u)); return '<button type="button" class="tchip" data-taddwho="' + esc(u.handle) + '" aria-pressed="' + on + '" title="' + (on ? Hx('SayGivenToPressToTakeThemOff9vmz', "Given to @{}. Press to take them off", esc(u.handle)) : Hx('SayGiveTheTaskTo9jby', "Give the {task} to @{}", esc(u.handle))) + '">' + avatar(u, 'xs') + '<span>' + esc(u.agent ? u.name : shortName(u, folk)) + '</span></button>'; }).join('') + '</span>'],
      [W('DueDate'), '<button type="button" class="tcell f-due tadddue' + (due ? '' : ' none') + '" data-tfield="due" data-task="" aria-haspopup="dialog" aria-label="' + esc(W('DueDate')) + '">' + pic('DueDate', 'calendar') + '<span>' + (due ? esc(dueLabel(due)) : Hx('SaySetADate', "Set a date")) + '</span>' + repIcon(tk.add) + '</button>'],
      [Tx('SayWhoReadsIt', "Who reads it"), '<button type="button" class="tcell taddread" data-tpriv aria-pressed="' + priv + '" title="' + esc(lock || lockSay(priv)) + '">' + icon(priv ? 'lock' : 'unlock') + '<span>' + (!priv ? Hx('SayEveryone', "Everyone") : ws ? Hx('SayOnlyThePeopleOf8aqy', "Only the people of {}", esc(ws.name)) : Hx('SayOnlyYouAndWhoeverItNames', "Only you and whoever it names")) + '</span></button>']];
    const html = rows.map(([k, v]) => '<div><dt>' + esc(k) + '</dt><dd>' + v + '</dd></div>').join('') + (addChose() ? '<button type="button" class="linkish taddnone" data-taddnone title="' + Hx('SayStartWithNothingChosen', "Start with nothing chosen") + '">' + Hx('SayClear', "Clear") + '</button>' : '');
    if (force || html !== tk.add.row) {
      row.innerHTML = html; tk.add.row = html;
      if (tk.pop && !tk.pop.tag) { const b = row.querySelector('[data-tfield]'); if (b) { tk.pop.btn = b; b.setAttribute('aria-expanded', 'true'); } }
    }
  }
  // whether the task being written is given to its writer: when its words say so (+@ or _@ and their handle, given.js), or by the chip
  const givesMe = text => !!ME && new RegExp('(^|[^A-Za-z0-9_.])[_|+]@' + rxSafe(ME.handle) + '(?![A-Za-z0-9_])', 'i').test(text);
  const taskAddMine = text => givesMe(text) || (tk.add.me === null ? !tk.ws && tk.view !== 'free' : tk.add.me);
  // something chosen under the box: drawn, and what was pressed keeps the focus
  function taskAddSet(change, at = '') { Object.assign(tk.add, change); taskAddSync(true); if ('space' in change || 'priv' in change) taskMeant($('tadd')); const el = at && document.querySelector('[data-taddrow] ' + at); if (el) el.focus({ preventScroll: true }); }
  const addPerson = h => { const low = String(h).toLowerCase(), all = tk.data ? [...tk.add.who, ...tk.data.spaces.flatMap(w => w.members || []), ...tk.data.tasks.flatMap(t => t.people), ...(tk.data.agents || [])] : tk.add.who; return all.find(u => u.handle.toLowerCase() === low) || null; };
  // what the words of a task that was added said, chosen for the next one as if it had been pressed: who has it, when it is due, its space
  function addKeep(text) {
    const who = [...tk.add.who], ws = addWs(text);
    for (const m of text.matchAll(/(?:^|[^A-Za-z0-9_.])[+|]@([A-Za-z0-9_]+)/g)) { const u = addPerson(m[1]); if (u && u.handle !== ME.handle && !who.some(x => x.handle === u.handle)) who.push(u); }
    Object.assign(tk.add, { who, due: addField(text, H('DueDate')) || tk.add.due, space: ws && ws !== wsHere() ? ws.handle : tk.add.space, me: givesMe(text) || tk.add.me });
  }
  // the day chosen in the calendar, in the place of one the words say ("@DueDate 2026-12-31" on a line of its own)
  function taskAddDue(value) {
    const ta = $('tadd'); if (!ta) return;
    const at = ta.selectionStart, text = ta.value.replace(new RegExp('^[ \\t]*@' + rxSafe(H('DueDate')) + '(?:[ \\t].*)?$\\n?', 'im'), '');
    if (text !== ta.value) { ta.value = text; ta.setSelectionRange(Math.min(at, text.length), Math.min(at, text.length)); }
    tk.add.due = value; taskAddSync();
  }
  // names offered while @ or # is typed: first who and what is close by (the people of the task's space, the member's
  // own open tasks), then everyone and everything else on Mench
  const tsg = { open: false, items: [], at: 0, from: 0, seq: 0, timer: 0 };
  function taskSugClose() { tsg.open = false; tsg.items = []; tsg.seq++; clearTimeout(tsg.timer); const box = $('tsug'); if (box) { box.hidden = true; box.innerHTML = ''; } }
  function taskSugShow(items, note) {
    const box = $('tsug'); if (!box) return;
    tsg.items = items; tsg.at = 0; tsg.open = true;
    box.innerHTML = items.map((i, k) => '<li role="option" id="tsug' + k + '" data-k="' + k + '"' + (k === 0 ? ' aria-selected="true"' : '') + '>'
      + (i.sign === '@' ? avatar({ cover: i.cover, name: i.title || i.name }, 's') : '<span class="av s sq">' + (i.task ? icon('list-check') || '#' : '#') + '</span>')
      + '<div><b>' + esc(i.sign === '@' ? i.title || i.name : i.title || '#' + i.name) + '</b><span>' + esc(i.sign + i.name + (i.note ? ' · ' + i.note : '')) + '</span></div></li>').join('') + (note ? tip(note) : '');
    box.hidden = false;
  }
  async function taskSug(ta) {
    if (!$('tsug')) return;
    const t = trigger(ta);
    if (!t) return taskSugClose();
    tsg.from = t.from;
    const q = t.q.toLowerCase(), ws = addWs(ta.value) || wsHere(), mine = ++tsg.seq, hit = (name, title) => !q || name.toLowerCase().startsWith(q) || String(title || '').toLowerCase().includes(q);
    const near = t.sign === '@'
      ? (ws ? ws.members || [] : []).filter(u => u.handle !== ME.handle && hit(u.handle, u.name)).map(u => ({ sign: '@', name: u.handle, title: u.name, cover: u.cover, note: ws.name }))
      : (tk.data ? tk.data.tasks : []).filter(x => !taskClosed(x) && hit(x.hashtag, x.title)).slice(0, nameMany()).map(x => ({ sign: '#', name: x.hashtag, title: x.title, task: true, note: Tx('SayATaskOfYours4bbj', "{a task} of yours") }));
    if (!t.q) return taskSugShow(near.slice(0, nameMany()), near.length ? '' : t.sign === '@' ? Tx('SayTypeANameToFindAnyoneOn0m8i', "Type a name to find anyone on {}.", esc(SITE.name)) : Tx('SayTypeToFindAnIntentOrATaskItBecomesAStepOfThi7k3q', "Type to find {an intent} or {a task}: it becomes {a step} of this one. {A hashtag} nobody has yet starts a new {task}."));
    let items = []; try { items = await get('/api/suggest?sign=' + encodeURIComponent(t.sign) + '&q=' + encodeURIComponent(t.q)) || []; } catch (e) { /* what is close by, this time */ }
    const now = $('tadd') && trigger($('tadd'));
    if (mine !== tsg.seq || !now || now.q !== t.q || now.sign !== t.sign) return;      // a newer keystroke has taken over
    const seen = new Set(near.map(i => i.name.toLowerCase())), all = [...near, ...items.filter(i => !seen.has(i.name.toLowerCase()))].slice(0, nameMany());
    const free = t.sign === '#' && /^[A-Za-z0-9]+$/.test(t.q) && /[A-Za-z]/.test(t.q) && !all.some(i => i.name.toLowerCase() === q);
    taskSugShow(all, free ? Hx('SayIsFreeAddingTheTaskStartsItAsAStepATaskOfIts2b41', "{} is free. Adding the {task} starts it as {a step}: {a task} of its own.", '<b>#' + esc(t.q) + '</b>') : all.length ? '' : t.sign === '@' ? Tx('SayNobodyByThatNameItWillStayAsPlainText2z89', "Nobody by that name. It will stay as plain text.") : Tx('SayNoIntentByThatName192g', "No {intent} by that name."));
  }
  const taskSugSoon = ta => { clearTimeout(tsg.timer); tsg.timer = setTimeout(() => taskSug(ta), 110); };
  function taskSugPick(k) {
    const ta = $('tadd'), i = tsg.items[k];
    if (!ta || !i) return;
    ta.setRangeText(i.name + ' ', tsg.from, ta.selectionStart, 'end');
    taskSugClose(); ta.focus(); taskAddSync();
  }
  // (and the names in its words that have no @, page/meant.js: a home too, where the task is kept to a space that has it)
  const taskMeant = ta => meantSoon(ta, () => { const w = addIn(ta.value); return { space: w && taskAddPriv(w) ? w.handle : '' }; });
  document.addEventListener('input', e => { if (e.target.id === 'tadd') { taskAddSync(); taskSugSoon(e.target); taskMeant(e.target); } });
  document.addEventListener('keyup', e => { if (e.target.id === 'tadd' && /^(Arrow(Left|Right)|Home|End)$/.test(e.key)) taskSugSoon(e.target); });
  document.addEventListener('mousedown', e => { const li = e.target.closest('#tsug [role=option]'); if (li) { e.preventDefault(); taskSugPick(Number(li.dataset.k)); } });
  document.addEventListener('keydown', e => {
    if (e.target.id !== 'tadd') return;
    if (tsg.open && tsg.items.length && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
      e.preventDefault();
      tsg.at = (tsg.at + (e.key === 'ArrowDown' ? 1 : tsg.items.length - 1)) % tsg.items.length;
      document.querySelectorAll('#tsug [role=option]').forEach((li, k) => { if (k === tsg.at) { li.setAttribute('aria-selected', 'true'); li.scrollIntoView({ block: 'nearest' }); } else li.removeAttribute('aria-selected'); });
      e.target.setAttribute('aria-activedescendant', 'tsug' + tsg.at);
    } else if (tsg.open && tsg.items.length && (e.key === 'Enter' || e.key === 'Tab') && !e.metaKey && !e.ctrlKey) { e.preventDefault(); taskSugPick(tsg.at); }
    else if (tsg.open && e.key === 'Escape') { e.preventDefault(); taskSugClose(); }
    else if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) { e.preventDefault(); e.target.form.requestSubmit(); }
  });
  document.addEventListener('change', e => { if (e.target.matches('[data-taddws]')) taskAddSet({ space: e.target.value }, '[data-taddws]'); });

  document.addEventListener('keydown', e => {
    if (tk.pop && e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); return taskPopClose(true); }
    if (!tk.menu) return;
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); return taskMenuClose(true); }
    if (e.key === 'Tab') return taskMenuClose();
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    e.preventDefault();
    const all = [...tk.menu.menu.querySelectorAll('button')], at = all.indexOf(document.activeElement);
    all[(at + (e.key === 'ArrowDown' ? 1 : all.length - 1)) % all.length].focus();
  }, true);
  window.addEventListener('resize', () => { taskMenuClose(); taskPopPlace(); });
  document.addEventListener('click', async e => {
    if (tk.pop && !e.target.closest('.tpop') && !e.target.closest('[data-tfield]')) taskPopClose();
    if (tsg.open && e.target.id !== 'tadd' && !e.target.closest('#tsug')) taskSugClose();
    if (e.target.id === 'tadd') return taskSugSoon(e.target);
    const fld = e.target.closest('[data-tfield]');
    if (fld) { e.preventDefault(); return taskPop(fld); }
    // a choice picked in a task that is a form: written as a pick in a poll is, and what it decided is said
    const pickB = e.target.closest('[data-tpick]');
    if (pickB) {
      const box = pickB.closest('[data-tform]'), tag = box.dataset.tform, one = pickB.dataset.tpick, had = ((tk.cur || {}).form || { options: [] }).options.filter(o => o.picked).map(o => o.hashtag), picks = box.dataset.multi !== '1' ? [one] : had.includes(one) ? had.filter(x => x !== one) : [...had, one];
      return void taskDo(tag, 'form', {}, { to: '/api/step', body: { root: tag, intent: tag, picks }, lay(r, kind) { if (kind === 'task' && r.form && isTask(tag)(r)) for (const o of r.form.options) o.picked = picks.includes(o.hashtag); },
        no: r => { toast((r && r.error) || Tx('SayThatChoiceWasNotKeptTryAgain4vza', "That choice was not kept. Try again")); return true; }, yes: r => {
          // (about the address the keys to an app go to: apps/3900164.builds.js)
          toast(r.decided ? (r.decided.decision === 'used' ? Tx('SayTheKeysToGoThereAndItIsBeingConnected56ik', "The keys to {} go there, and it is being connected", r.decided.app) : Tx('SayIsNotConnected9ghs', "{} is not connected", r.decided.app)) : r.stands ? (r.stands.mine ? Tx('SayYoursStandsItIsSentTo0rqb', "Yours stands: it is sent to {}", r.stands.pms) : Tx('SayWhatHoldsStands2g4j', "What {} holds stands", r.stands.pms)) : Tx('SayYourChoiceIsKept', "Your choice is kept"));
          taskAfter(); } });
    }
    const st = e.target.closest('[data-tstate]'), item = e.target.closest('.tsmenu [data-tset]');
    if (item && tk.menu) {
      e.preventDefault();
      const tag = tk.menu.tag, s = item.dataset.tset, was = tk.menu.btn.dataset.now, mine = tk.menu.btn.dataset.mine === '1';
      taskMenuClose(true);
      if (s !== was || (s === 'Working' && !mine)) taskSet({ task: tag, state: s });      // Working again, on a task someone else set to it, starts this member's own clock
      return;
    }
    if (st) { e.preventDefault(); return tk.menu && tk.menu.btn === st ? taskMenuClose() : taskMenu(st); }
    if (tk.menu && !e.target.closest('.tsmenu')) taskMenuClose();
    const op = e.target.closest('[data-topen]'), row = !op && e.target.closest('.tmain .trow[data-task]'), opens = op ? op.dataset.topen : row && !e.target.closest('a, button, input, label') && !String(window.getSelection()) ? row.dataset.task : '';
    // a task opens in its window, over the list: by its title, and by a press on its row that is on nothing else. The press ends here: the page's own handling of links would otherwise follow it as well, and add a second step to the way back.
    if (opens && !e.metaKey && !e.ctrlKey && !e.shiftKey) { e.preventDefault(); e.stopImmediatePropagation(); const tag = tagNow(opens); if (low(tk.open) !== low(tag)) history.pushState(null, '', taskHref(tag)); return taskOpen(tag); }
    const ms = e.target.closest('[data-tmsg]');      // a message becomes a task, or the task it became opens (3897375.said.js), over the conversation
    if (ms) {
      e.preventDefault(); if (ms.dataset.busy) return; ms.dataset.busy = '1'; const had = ms.classList.contains('on'); ms.classList.add('on');
      const r = await post('/api/tasks/message', { message: ms.dataset.tmsg, thread: ms.dataset.of, fix: !!ms.dataset.fix, before: new URLSearchParams(location.search).get('before') || '' }).catch(() => null); delete ms.dataset.busy;
      if (!r || !r.ok) { ms.classList.toggle('on', had); return toast((r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again")); }
      ms.title = Tx('SayOpenItsTask', "Open its {task}"); ms.setAttribute('aria-label', ms.title); return taskOver(r.hashtag);
    }
    const add = e.target.closest('[data-tnew]');
    if (add) { e.preventDefault(); return taskNewOpen(add.dataset.tnew); }
    const who = e.target.closest('[data-taddwho]');
    if (who) { e.preventDefault(); const u = addPerson(who.dataset.taddwho), on = tk.add.who.filter(x => !u || x.handle !== u.handle); return taskAddSet({ who: u && on.length === tk.add.who.length ? [...on, u] : on }, '[data-taddwho="' + CSS.escape(who.dataset.taddwho) + '"]'); }
    if (e.target.closest('[data-taddnone]')) { e.preventDefault(); return taskAddSet(addNone()); }
    const am = e.target.closest('[data-taddme]');
    if (am) { e.preventDefault(); const ta = $('tadd'), on = taskAddMine(ta ? ta.value : '');
      if (ta && givesMe(ta.value)) { ta.value = ta.value.replace(new RegExp('^[ \\t]*[_|+]@' + rxSafe(ME.handle) + '[ \\t]*$\\n?', 'im'), ''); tk.add.text = ta.value; }
      return taskAddSet({ me: !on }, '[data-taddme]'); }
    const tkb = e.target.closest('[data-ttake]'), lvb = e.target.closest('[data-tleave]'), say = e.target.closest('[data-tyes], [data-tno]');
    if (say) { e.preventDefault(); return taskSay(say.dataset.tyes || say.dataset.tno, !!say.dataset.tyes); }
    if (tkb) { e.preventDefault(); return taskGive(tkb.dataset.ttake, 'take'); }
    if (lvb) { e.preventDefault(); return taskLeave(lvb.dataset.tleave); }
    const pv = e.target.closest('[data-tpriv]');
    if (pv) { e.preventDefault(); return taskAddSet({ priv: !taskAddPriv(addIn($('tadd').value)) }, '[data-tpriv]'); }
    const nw = e.target.closest('[data-twsnew]');
    if (nw) return newSpace();
    const ed = e.target.closest('[data-tedit]');
    if (ed) { e.preventDefault(); return composer({ edit: ed.dataset.tedit }); }
    const we = e.target.closest('[data-twsedit]');      // a space is an entity: its name and its picture are changed where any entity's are
    if (we) { e.preventDefault(); return act('editEntity', { k: 'entity', entity: we.dataset.twsedit, own: true }); }
    const ted = e.target.closest('[data-ttimeed], [data-ttimeno]');      // one stretch of time, opened to be put right, or left as it is
    if (ted) { e.preventDefault(); tk.span = ted.dataset.ttimeed || ''; taskTurn(); const f = document.querySelector('#tdlg [data-ttimefix] input'); if (f) f.focus(); return; }
    const trm = e.target.closest('[data-ttimerm]');
    if (trm) {
      e.preventDefault();
      if (!(await sure(Tx('SayRemoveThisEntry4ggw', "Remove this entry?"), Tx('SayRemove', "Remove"), Tx('SayItsTimeIsTakenOffTheTaskMenchKeepsAHistoryOf4e14', "Its time is taken off the {task}. {Mench} keeps a history of it.")))) return;
      const entry = trm.dataset.ttimerm, was = tk.cur && (tk.cur.entries || []).find(x => x.entry === entry); if (was) taskTimed(tk.open, { entry, remove: true }, was); return;
    }
  });
  // The window's Add: the task stands in its list and the window is gone, both at once. What was chosen is written under its words (whom it is given to with +@: given.js). Refused, the window is open again as it was left, and says why
  saves.newtask = async form => {
    const text = form.elements.text.value.replace(/\s+$/, ''), chose = addNow(), at = (chose.space === null ? wsHere() : wsMine().find(w => w.handle === chose.space)) || null;
    if (!text.trim()) { form.elements.text.focus(); return Tx('SayWriteWhatIsToBeDone', "Write what is to be done"); }
    taskSugClose(); taskPopClose();
    const mine = taskAddMine(text), ws = addIn(text), title = (text.split('\n').find(l => l.trim()) || '').trim(), body = { text: [text, ...meantLines(form.elements.text), ...chose.who.filter(u => !saysHandle(text, u.handle)).map(u => '+@' + u.handle)].join('\n'), mine: (mine && !givesMe(text)) || undefined,
      due: chose.due || undefined, repeats: chose.repeats || undefined, space: at ? at.handle : '', private: taskAddPriv(ws) };
    const said = [...text.matchAll(/(?:^|[^A-Za-z0-9_.])[+|_]@([A-Za-z0-9_]+)/g)].map(m => addPerson(m[1])).filter(Boolean), folk = [...new Map([...(mine ? [meNow()] : []), ...said, ...chose.who].map(u => [low(u.handle), u])).values()], none = !folk.length || undefined, leads = (ws && ws.runs) || undefined;
    addKeep(text); Object.assign(tk.add, { repeats: null, done: true }); $('dlg').close();
    taskWrite({ title, due: addField(text, H('DueDate')) || chose.due, start: addField(text, H('StartAfter')), repeats: body.repeats, space: ws ? { handle: ws.handle, name: ws.name, cover: ws.cover } : null, private: body.private || undefined, people: folk, forMe: mine || undefined, leads, on: mine || !!leads, unassigned: none, pick: none }, { to: '/api/tasks', body,
      yes: r => toast(Tx('SayAdded', "Added"), taskHref(r.hashtag), title.length > 40 ? title.slice(0, 40) + '…' : title), back: why => taskNewBack({ text, why, chose: { ...chose, space: body.space, me: mine } }) });
  };
  document.addEventListener('submit', e => {
    const f = e.target;
    // time by hand: a day, and when it began and ended (data-ttimeadd); or both moments of a stretch there is, put right (data-ttimefix), where one that was not touched keeps its seconds
    if (f.matches('[data-ttimeadd], [data-ttimefix]')) {
      e.preventDefault();
      const fix = f.dataset.ttimefix, was = (f.dataset.was || '').split(' '), msg = f.querySelector('[data-msg]'), day = fix ? '' : f.elements.day.value + 'T', [a, b] = ['from', 'to'].map((k, i) => { const v = f.elements[k]; return !v.value ? null : fix && v.value === v.defaultValue ? new Date(was[i]) : new Date(day + v.value); });
      if (!a || !b || isNaN(a) || isNaN(b)) { msg.textContent = Tx('SayGiveTheDayAndWhenItBeganAndEnded77ew', "Give the day, and when it began and ended"); return; }
      if (!(b > a)) { msg.textContent = Tx('SayItHasToEndAfterItBegan', "It has to end after it began"); return; }
      const old = fix && tk.cur && (tk.cur.entries || []).find(x => x.entry === fix); tk.span = ''; for (const k of fix ? [] : ['from', 'to']) f.elements[k].value = '';
      return void taskTimed(fix ? tk.open : f.dataset.ttimeadd, { entry: fix, start: a.toISOString(), end: b.toISOString() }, old, toast);
    }
    if (f.matches('[data-tcomment]')) {
      e.preventDefault();
      const msg = f.querySelector('[data-msg]'), text = f.text.value.trim(), names = meantLines(f.text), tag = f.dataset.tcomment;
      if (!text) { msg.textContent = Tx('SayWriteAnUpdateFirst', "Write an update first"); return; }
      msg.textContent = ''; tk.draft.delete(low(tag)); f.text.value = ''; meantSoon(f.text);
      return void taskWrote(tag, [text, ...names].join('\n'), why => { if (!tk.draft.get(low(tag))) tk.draft.set(low(tag), text); const now = document.querySelector('#tdlg [data-tcomment]'); if (!now || low(now.dataset.tcomment) !== low(tag)) return toast(why); if (!now.text.value.trim()) now.text.value = text; now.querySelector('[data-msg]').textContent = why; });
    }
  });
  document.addEventListener('keydown', e => { if (e.target.matches('[data-tcomment] textarea') && e.key === 'Enter' && (e.metaKey || e.ctrlKey)) { e.preventDefault(); e.target.form.requestSubmit(); } });
  document.addEventListener('input', e => { if (!e.target.matches('[data-tcomment] textarea')) return; const t = tk.cur; tk.draft.set(e.target.form.dataset.tcomment.toLowerCase(), e.target.value); meantSoon(e.target, () => ({ space: t && t.private && t.space ? t.space.handle : '' })); });

