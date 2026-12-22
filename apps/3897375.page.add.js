  /* The box that adds a task is written in the way a post is: the title on the first line, more lines as they come (the
     box grows with them), @ for the people on it and # for its steps. Under it stands what is still to be said: which
     workspace it goes in, until one is named; the people of that workspace, each added with a press; when it is due. */
  const rxSafe = h => String(h).replace(/[^A-Za-z0-9_]/g, '\\$&');      // handles are letters and digits; a name used in a pattern is made safe all the same
  const saysHandle = (text, h) => new RegExp('(^|[^A-Za-z0-9_.])[;:_|=]?@' + rxSafe(h) + '(?![A-Za-z0-9_])', 'i').test(text);
  const addField = (text, handle) => { const m = new RegExp('^[ \\t]*@' + rxSafe(handle) + '[ \\t]+(\\d{4}-\\d{2}-\\d{2}(?:[ T]\\d{1,2}:\\d{2})?)[ \\t]*$', 'im').exec(text); return m ? m[1].replace('T', ' ') : ''; };
  const addWs = text => wsMine().find(w => saysHandle(text, w.handle)) || null;
  const wsHere = () => { const w = tk.ws ? wsBy(tk.ws) : null; return w && (w.mine || w.member || w.follows) ? w : null; };
  function taskAddSync(force) {
    const f = document.querySelector('[data-tadd]'), ta = f && f.elements.text, row = f && f.querySelector('[data-taddrow]');
    if (!row) return;
    tk.add.text = ta.value;
    ta.style.height = 'auto'; ta.style.height = Math.min(420, ta.scrollHeight + 2) + 'px';
    const text = ta.value, named = addWs(text), here = wsHere(), ws = named || here, list = wsMine(), due = addField(text, H('DueDate'));
    const folk = ws ? (ws.members || []).filter(u => u.handle !== ME.handle && !saysHandle(text, u.handle)).slice(0, 6) : [];
    // given to its writer or not: said by a chip, pressed already in their own list and not in a workspace's, where a task waits for whoever takes it
    const meOn = taskAddMine(text);
    // the workspace is asked for until the task names one: then the question has been answered, and it goes
    const html = (named ? '' : here ? '<span class="taddin" title="' + esc(W('workspace')) + '">' + wsIcon(here) + '<span>' + esc(here.name) + '</span></span>'
        : list.length ? '<select class="field taddws" data-taddws aria-label="' + esc(W('workspace')) + '"><option value="">' + esc(W('workspace')) + '</option>' + list.map(w => '<option value="' + esc(w.handle) + '">' + esc(w.name) + '</option>').join('') + '</select>' : '')
      + (text.trim() || tk.add.priv || folk.length ? '<span class="taddppl" role="group" aria-label="' + Hx('SayWhoTheTaskIsGivenTo', "Who the task is given to") + '">'
        + '<button type="button" class="tchip tme" data-taddme aria-pressed="' + meOn + '" title="' + (meOn ? Hx('SayGivenToYouPressToLeaveItForWhoeverTakesIt8j3b', "Given to you. Press to leave it for whoever takes it") : Hx('SayGivenToNobodyYetPressToGiveItToYourself26ps', "Given to nobody yet. Press to give it to yourself")) + '">' + avatar(ME, 'xs') + '<span>' + Hx('SayMe', "Me") + '</span></button>'
        + folk.map(u => '<button type="button" class="tchip" data-taddwho="' + esc(u.handle) + '" title="' + Hx('SayGiveTheTaskTo9jby', "Give the task to @{}", esc(u.handle)) + '">' + avatar(u, 'xs') + '<span>' + esc((u.name || u.handle).split(' ')[0]) + '</span></button>').join('') + '</span>' : '')
      // when it is due, whether it is private, and the button that adds it come with the first words: an empty box asks for nothing
      + (text.trim() || tk.add.priv ? '<span class="taddend"><button type="button" class="tcell f-due tadddue' + (due ? '' : ' none') + '" data-tfield="due" data-task="" aria-haspopup="dialog" aria-label="' + esc(W('DueDate')) + '" title="' + esc(W('DueDate')) + '">' + pic('DueDate', 'calendar') + '<span>' + esc(due ? dueLabel(due) : W('DueDate')) + '</span></button>'
        + privBtn('data-tpriv', tk.add.priv) + '<button class="btn small" title="' + Hx('SayAddTheTaskCtrlOrAndEnter8dpb', "Add the task (Ctrl or ⌘ and Enter)") + '">' + Hx('SayAdd', "Add") + '</button></span>' : '');
    if (force || html !== tk.add.row) {
      row.innerHTML = html; tk.add.row = html;
      if (tk.pop && !tk.pop.tag) { const b = row.querySelector('[data-tfield]'); if (b) { tk.pop.btn = b; b.setAttribute('aria-expanded', 'true'); } }
    }
    const say = f.querySelector('[data-tprivsay]'); if (say) say.hidden = !tk.add.priv;
  }
  // whether the task being written is given to its writer: when its words say so (=@ or _@ and their handle, given.js), or by the chip
  const givesMe = text => !!ME && new RegExp('(^|[^A-Za-z0-9_.])[_|=]@' + rxSafe(ME.handle) + '(?![A-Za-z0-9_])', 'i').test(text);
  const taskAddMine = text => givesMe(text) || (tk.add.me === null ? !tk.ws && tk.view === '' : tk.add.me);
  // a line of its own added under what is typed: a reference, as the writing page writes one
  function taskAddLine(line) {
    const ta = $('tadd'); if (!ta) return;
    const at = ta.selectionStart, had = ta.value.replace(/\s+$/, ''), caret = had ? Math.min(at, had.length) : 0;
    ta.value = had + '\n' + line;
    ta.focus(); ta.setSelectionRange(caret, caret);
    ta.dispatchEvent(new Event('input', { bubbles: true }));
  }
  // a field that is a line of its own ("@DueDate 2026-12-31"): taken out, and written again when it has a value
  function taskAddField(handle, value) {
    const ta = $('tadd'); if (!ta) return;
    const at = ta.selectionStart;
    let text = ta.value.replace(new RegExp('^[ \\t]*@' + rxSafe(handle) + '(?:[ \\t].*)?$\\n?', 'im'), '');
    if (value) text = text.replace(/\s+$/, '') + '\n@' + handle + ' ' + value;
    ta.value = text; ta.setSelectionRange(Math.min(at, text.length), Math.min(at, text.length));
    ta.dispatchEvent(new Event('input', { bubbles: true }));
  }
  // names offered while @ or # is typed: first who and what is close by (the people of the task's workspace, the member's
  // own open tasks), then everyone and everything else on the ledger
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
      : (tk.data ? tk.data.tasks : []).filter(x => !taskClosed(x) && hit(x.hashtag, x.title)).slice(0, 6).map(x => ({ sign: '#', name: x.hashtag, title: x.title, task: true, note: Tx('SayATaskOfYours4bbj', "a task of yours") }));
    if (!t.q) return taskSugShow(near.slice(0, 8), near.length ? '' : t.sign === '@' ? Tx('SayTypeANameToFindAnyoneOn0m8i', "Type a name to find anyone on {}.", esc(SITE.name)) : Tx('SayTypeToFindAPostOrATaskItBecomesAStepOfThisOn1a6m', "Type to find a post or a task: it becomes a step of this one. A hashtag nobody has yet starts a new task."));
    let items = []; try { items = await get('/api/suggest?sign=' + encodeURIComponent(t.sign) + '&q=' + encodeURIComponent(t.q)) || []; } catch (e) { /* what is close by, this time */ }
    const now = $('tadd') && trigger($('tadd'));
    if (mine !== tsg.seq || !now || now.q !== t.q || now.sign !== t.sign) return;      // a newer keystroke has taken over
    const seen = new Set(near.map(i => i.name.toLowerCase())), all = [...near, ...items.filter(i => !seen.has(i.name.toLowerCase()))].slice(0, 8);
    const free = t.sign === '#' && /^[A-Za-z0-9]+$/.test(t.q) && /[A-Za-z]/.test(t.q) && !all.some(i => i.name.toLowerCase() === q);
    taskSugShow(all, free ? Hx('SayIsFreeAddingTheTaskStartsItAsAStepATaskOfIts2b41', "{} is free. Adding the task starts it as a step: a task of its own.", '<b>#' + esc(t.q) + '</b>') : all.length ? '' : t.sign === '@' ? Tx('SayNobodyByThatNameItWillStayAsPlainText2z89', "Nobody by that name. It will stay as plain text.") : Tx('SayNoPostByThatName3kjx', "No post by that name."));
  }
  const taskSugSoon = ta => { clearTimeout(tsg.timer); tsg.timer = setTimeout(() => taskSug(ta), 110); };
  function taskSugPick(k) {
    const ta = $('tadd'), i = tsg.items[k];
    if (!ta || !i) return;
    ta.setRangeText(i.name + ' ', tsg.from, ta.selectionStart, 'end');
    taskSugClose(); ta.focus(); taskAddSync();
  }
  document.addEventListener('input', e => { if (e.target.id === 'tadd') { taskAddSync(); taskSugSoon(e.target); } });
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
  document.addEventListener('change', e => { if (e.target.matches('[data-taddws]') && e.target.value) taskAddLine('@' + e.target.value); });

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
      const box = pickB.closest('[data-tform]'), tag = box.dataset.tform, multi = box.dataset.multi === '1';
      const now = [...box.querySelectorAll('[data-tpick][aria-pressed="true"]')].map(b => b.dataset.tpick), one = pickB.dataset.tpick;
      const picks = multi ? (now.includes(one) ? now.filter(x => x !== one) : [...now, one]) : [one];
      box.querySelectorAll('button').forEach(b => { b.disabled = true; });
      const r = await post('/api/step', { root: tag, post: tag, picks }).catch(() => null);
      if (!r || !r.ok) { toast((r && r.error) || Tx('SayThatChoiceWasNotKeptTryAgain4vza', "That choice was not kept. Try again")); box.querySelectorAll('button').forEach(b => { b.disabled = false; }); return; }
      toast(r.decided ? (r.decided.decision === 'approved' ? Tx('SayApprovedTheConnectorForIsToBeBuilt9voq', "Approved: the connector for {} is to be built", r.decided.app) : Tx('SayDeclinedTheRequestForIsClosed8lvn', "Declined: the request for {} is closed", r.decided.app)) : Tx('SayYourChoiceIsKept', "Your choice is kept"));
      return taskOpen(tag);
    }
    const st = e.target.closest('[data-tstate]'), item = e.target.closest('.tsmenu [data-tset]');
    if (item && tk.menu) {
      e.preventDefault();
      const tag = tk.menu.tag, s = item.dataset.tset, was = tk.menu.btn.dataset.now, mine = tk.menu.btn.dataset.mine === '1', inTask = tk.menu.btn.dataset.tin;
      taskMenuClose(true);
      if (inTask) { if (s !== was) await taskSet({ task: inTask, step: tag, state: s }); return; }      // a step's status, in the task it is in
      if (s !== was || (s === 'Working' && !mine)) await taskSet({ task: tag, state: s });      // Working again, on a task someone else set to it, starts this member's own clock
      return;
    }
    if (st) { e.preventDefault(); return tk.menu && tk.menu.btn === st ? taskMenuClose() : taskMenu(st); }
    if (tk.menu && !e.target.closest('.tsmenu')) taskMenuClose();
    const op = e.target.closest('[data-topen]');
    // a task opens in its window, over the list. The press ends here: the page's own handling of links would otherwise follow it as well, and add a second step to the way back.
    if (op && !e.metaKey && !e.ctrlKey && !e.shiftKey) { e.preventDefault(); e.stopImmediatePropagation(); if (tk.open.toLowerCase() !== op.dataset.topen.toLowerCase()) history.pushState(null, '', taskHref(op.dataset.topen)); return taskOpen(op.dataset.topen); }
    if (e.target.closest('[data-tnew]')) { const f = document.querySelector('[data-tadd]'); if (f) { f.scrollIntoView({ block: 'nearest' }); $('tadd').focus(); } else { tk.focusAdd = true; go(listHref(tk.ws, '')); } return; }
    const who = e.target.closest('[data-taddwho]');
    if (who) { e.preventDefault(); return taskAddLine('_@' + who.dataset.taddwho); }      // given to them: named with _@
    const am = e.target.closest('[data-taddme]');
    if (am) { e.preventDefault(); const ta = $('tadd'), on = taskAddMine(ta ? ta.value : '');
      if (ta && givesMe(ta.value)) { ta.value = ta.value.replace(new RegExp('^[ \\t]*[_|=]@' + rxSafe(ME.handle) + '[ \\t]*$\\n?', 'im'), ''); tk.add.text = ta.value; }
      tk.add.me = !on; return taskAddSync(true); }
    const tkb = e.target.closest('[data-ttake]'), lvb = e.target.closest('[data-tleave]');
    if (tkb) { e.preventDefault(); if (tkb.dataset.busy) return; tkb.dataset.busy = '1'; return taskGive(tkb.dataset.ttake, 'take'); }
    if (lvb) { e.preventDefault(); return taskGive(lvb.dataset.tleave, 'leave'); }
    const pv = e.target.closest('[data-tpriv]');
    if (pv) { e.preventDefault(); tk.add.priv = !tk.add.priv; return taskAddSync(true); }
    const nw = e.target.closest('[data-twsnew]');
    if (nw) return newWorkspace();
    const ed = e.target.closest('[data-tedit]');
    if (ed) { e.preventDefault(); return composer({ edit: ed.dataset.tedit }); }
    const we = e.target.closest('[data-twsedit]');      // a workspace is a user: its name and its picture are changed where any user's are
    if (we) { e.preventDefault(); return act('editUser', { k: 'user', user: we.dataset.twsedit, own: true }); }
    const mb = e.target.closest('[data-tmembers]');
    if (mb) { e.preventDefault(); return taskMembers(mb.dataset.tmembers); }
    const trm = e.target.closest('[data-ttimerm]');
    if (trm) {
      e.preventDefault();
      if (!(await sure(Tx('SayRemoveThisEntry4ggw', "Remove this entry?"), Tx('SayRemove', "Remove"), Tx('SayItsTimeIsTakenOffTheTaskTheLedgerKeepsTheRec9m0o', "Its time is taken off the task. The ledger keeps the record that it was there.")))) return;
      const r = await post('/api/tasks/time', { remove: trm.dataset.ttimerm, confirm: true }).catch(() => null);
      if (!r || !r.ok) return toast((r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"));
      return taskAfter();
    }
  });
  // people are suggested while they are typed in the box that adds a member to a workspace
  let tkSug = 0;
  document.addEventListener('input', e => {
    const f = e.target.closest('[data-tsug]'); if (!f) return;
    clearTimeout(tkSug);
    const sign = f.dataset.tsug, last = f.value.split(/[\s,]+/).pop().replace(/^[;:_]?[@#]/, '');
    if (!last) return;
    tkSug = setTimeout(async () => { const got = await ask('/api/suggest?sign=' + encodeURIComponent(sign) + '&q=' + encodeURIComponent(last)), list = $(f.getAttribute('list')), before = f.value.replace(/[^\s,]*$/, '');
      if (got && list) list.innerHTML = got.map(x => '<option value="' + esc(before + sign + x.name) + '">' + esc(x.title || '') + '</option>').join(''); }, 150);
  });
  document.addEventListener('submit', async e => {
    const f = e.target;
    if (f.matches('[data-tadd]')) {
      e.preventDefault();
      const msg = f.querySelector('[data-msg]'), text = f.elements.text.value.replace(/\s+$/, ''), here = wsHere();
      if (!text.trim()) { msg.textContent = Tx('SayWriteWhatIsToBeDone', "Write what is to be done"); f.elements.text.focus(); return; }
      if (f.dataset.busy) return;
      f.dataset.busy = '1'; msg.textContent = ''; taskSugClose(); taskPopClose();
      // given to its writer: the server writes it under its words (=@, never as the admin of their own note)
      const r = await post('/api/tasks', { text, mine: taskAddMine(text) && !givesMe(text) || undefined, workspace: here ? here.handle : '', private: tk.add.priv }).catch(() => null);
      delete f.dataset.busy;
      if (!r || !r.ok) { msg.textContent = (r && r.error) || Tx('SayThatDidNotReachTheServerYourTaskIsStillHereT2646', "That did not reach the server. Your task is still here: try again"); return; }
      const title = (text.split('\n').find(l => l.trim()) || '').trim();
      tk.add = { text: '', priv: false, row: '', me: null }; tk.focusAdd = true; await render();
      toast(Tx('SayAdded', "Added"), taskHref(r.hashtag), title.length > 40 ? title.slice(0, 40) + '…' : title);
      return;
    }
    if (f.matches('[data-tstepadd]')) {                        // a step: a new task under this one, or (#hashtag) a post or a task there already is
      e.preventDefault();
      const msg = f.querySelector('[data-msg]'), btn = f.querySelector('.btn'), v = f.elements.title.value.trim(), tag = f.dataset.tstepadd, link = /^#([A-Za-z0-9]+)$/.exec(v);
      if (!v) { msg.textContent = Tx('SaySayWhatTheStepIs', "Say what the step is"); return; }
      btn.disabled = true; msg.textContent = '';
      const r = await post(link ? '/api/tasks/edit' : '/api/tasks', link ? { task: tag, addStep: link[1] } : { text: v, under: tag }).catch(() => null);
      btn.disabled = false;
      if (!r || !r.ok) { msg.textContent = (r && r.error) || Tx('SayThatDidNotReachTheServerYourStepIsStillHereT9w6z', "That did not reach the server. Your step is still here: try again"); return; }
      await taskAfter();
      const again = $('tdlg') && $('tdlg').querySelector('[data-tstepadd] input'); if (again) again.focus();
      return;
    }
    if (f.matches('[data-ttimeadd]')) {                        // time written by hand: a day, and when it began and ended
      e.preventDefault();
      const msg = f.querySelector('[data-msg]'), btn = f.querySelector('.btn'), day = f.elements.day.value, from = f.elements.from.value, to = f.elements.to.value;
      if (!day || !from || !to) { msg.textContent = Tx('SayGiveTheDayAndWhenItBeganAndEnded77ew', "Give the day, and when it began and ended"); return; }
      const at = v => { const [y, m, d] = day.split('-').map(Number), [h, mi] = v.split(':').map(Number); return new Date(y, m - 1, d, h, mi); }, a = at(from), b = at(to);
      if (!(b > a)) { msg.textContent = Tx('SayItHasToEndAfterItBegan', "It has to end after it began"); return; }
      btn.disabled = true; msg.textContent = '';
      const r = await post('/api/tasks/time', { task: f.dataset.ttimeadd, start: a.toISOString(), end: b.toISOString() }).catch(() => null);
      btn.disabled = false;
      if (!r || !r.ok) { msg.textContent = (r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"); return; }
      return taskAfter();
    }
    if (f.matches('[data-twsform]')) {
      e.preventDefault();
      const msg = f.querySelector('[data-msg]'), name = f.name.value.trim();
      if (name.length < 2) { msg.textContent = Tx('SayGiveItAName', "Give it a name"); return; }
      const r = await post('/api/tasks/workspace', { name }).catch(() => null);
      if (!r || !r.ok) { msg.textContent = (r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"); return; }
      return go(urlOf('tasks') + '?ws=' + encodeURIComponent(r.handle));
    }
    if (f.matches('[data-tcomment]')) {
      e.preventDefault();
      const msg = f.querySelector('[data-msg]'), btn = f.querySelector('.btn'), text = f.text.value.trim(), tag = f.dataset.tcomment;
      if (!text) { msg.textContent = Tx('SayWriteACommentFirst', "Write a comment first"); return; }
      btn.disabled = true; msg.textContent = '';
      const r = await post('/api/tasks/comment', { task: tag, text }).catch(() => null);
      btn.disabled = false;
      if (!r || !r.ok) { msg.textContent = (r && r.error) || Tx('SayThatDidNotReachTheServerYourCommentIsStillHe2x5q', "That did not reach the server. Your comment is still here: try again"); return; }
      tk.draft.delete(tag.toLowerCase()); f.text.value = '';
      return taskOpen(tag);
    }
    if (f.matches('[data-tmemberform]')) {
      e.preventDefault();
      const msg = f.querySelector('[data-msg]'), who = f.who.value.trim();
      if (!who) { msg.textContent = Tx('SayTypeHandle3e0g', "Type @handle"); return; }
      const r = await post('/api/tasks/member', { workspace: f.dataset.tmemberform, handle: who }).catch(() => null);
      if (!r || !r.ok) { msg.textContent = (r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"); return; }
      await render(); return taskMembers(f.dataset.tmemberform);
    }
  });
  document.addEventListener('keydown', e => { if (e.target.matches('[data-tcomment] textarea') && e.key === 'Enter' && (e.metaKey || e.ctrlKey)) { e.preventDefault(); e.target.form.requestSubmit(); } });
  document.addEventListener('input', e => { if (e.target.matches('[data-tcomment] textarea')) tk.draft.set(e.target.form.dataset.tcomment.toLowerCase(), e.target.value); });
  // the members of a workspace its maker made: they open its private tasks. Added and taken away by the maker alone.
  function taskMembers(handle) {
    const w = tk.data && tk.data.workspaces.find(x => x.handle === handle);
    if (!w || !w.members) return;
    let d = $('tmdlg');
    if (!d) { d = document.createElement('dialog'); d.id = 'tmdlg'; d.className = 'dlg wr tmdlg'; document.body.appendChild(d);
      d.addEventListener('click', async e => {
        if (e.target === d || e.target.closest('[data-close]')) return d.close();
        const rm = e.target.closest('[data-tmemberrm]');
        if (rm) { const r = await post('/api/tasks/member', { workspace: d.dataset.ws, handle: rm.dataset.tmemberrm, remove: true }).catch(() => null);
          if (!r || !r.ok) return toast((r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"));
          await render(); taskMembers(d.dataset.ws); }
      }); }
    d.dataset.ws = handle;
    d.innerHTML = '<div class="wrhead"><h2>' + coverIcon(w.cover, 'folder-open') + '<span>' + Hx('SayMembersOf5vcx', "Members of {}", esc(w.name)) + '</span></h2><button type="button" class="wrx" data-close aria-label="' + Hx('SayClose', "Close") + '">' + icon('times') + '</button></div>'
      + '<div class="tbody"><p class="hint">' + Hx('SayItsMembersReadTheTasksThatArePrivateToWritte3xa0', "Its members read the tasks that are private to @{} (written with ;@{}), and can change any task in it.", esc(w.handle), esc(w.handle)) + '</p>'
      + '<ul class="tmembers">' + w.members.map(u => '<li>' + avatar(u, 's') + '<span>' + esc(u.name) + ' <small class="dim">@' + esc(u.handle) + '</small></span>' + (u.handle === ME.handle ? '<small class="dim">' + Hx('SayYouMadeIt', "You made it") + '</small>' : '<button type="button" class="btn line small" data-tmemberrm="' + esc(u.handle) + '">' + Hx('SayRemove', "Remove") + '</button>') + '</li>').join('') + '</ul>'
      + '<form class="tmemberform" data-tmemberform="' + esc(w.handle) + '"><input class="field" name="who" list="tmbl" placeholder="' + Hx('SayHandle1gjc', "@handle") + '" aria-label="' + Hx('SayAMemberToAdd', "A member to add") + '" autocomplete="off" data-tsug="@"><datalist id="tmbl"></datalist><button class="btn small">' + Hx('SayAdd', "Add") + '</button><p class="err" data-msg role="alert"></p></form></div>';
    if (!d.open) d.showModal();
  }

  const dueLine = () => new RegExp('^@(' + H('DueDate') + '|' + H('StartAfter') + ')(\\s|$)', 'i');      // the two dates of a task: its window shows them as fields
