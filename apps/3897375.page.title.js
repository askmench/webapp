  /* A task's title, changed where it stands: in the list, and at the head of its window.

     With the mouse on it, the title of a task its reader may change is a field: a press puts the caret there, and what is typed is
     saved by itself as soon as the typing pauses, on Enter, and when the field is left. Escape brings back what it said before. It is
     the first line of the intent, and a save is an edit of that line alone (POST /api/tasks/edit, `title`), so whatever else was
     changed in the intent meanwhile stands.

     The mouse opens the task with Open, beside the title. A finger and the keyboard find the title a link, as every title is; at the
     head of the window, where it leads nowhere, a press of any kind makes it the field. */
  const TITLE_PAUSE = 800;
  // what was typed here, by the task: it stands in whatever is drawn until the server has answered with it. kept: what the server had
  // before; done: when it was saved; bad: it was not
  const TITLES = new Map(), titled = { el: null, tag: '', was: '', timer: 0, line: Promise.resolve() };
  const titleAt = e => e.target && e.target.closest ? e.target.closest('[data-tname]') : null, titleLine = s => String(s || '').replace(/\s+/g, ' ').trim(), titleSaid = el => titleLine(el.textContent);
  const titleAgain = tag => '<button type="button" class="tsaid bad" data-tagain="' + esc(tag) + '">' + Hx('SayNotSavedTryAgain6r0l', "Not saved. Try again") + '</button>';
  // the title in a row of the list, with the way to open its task beside it (its word is drawn by the style sheet, so the search of the list does not find it in every row)
  function titleCell(t) {
    const href = esc(taskHref(t.hashtag)), tag = esc(t.hashtag), typed = TITLES.get(t.hashtag.toLowerCase());
    return '<span class="tline"><a class="tname" href="' + href + '" data-topen="' + tag + '"' + (t.edit ? ' data-tname="' + tag + '"' : '') + '>' + esc(t.title || '#' + t.hashtag) + '</a>'
      + (t.edit ? (typed && typed.bad ? titleAgain(t.hashtag) : '') + '<a class="topenb" href="' + href + '" data-topen="' + tag + '" data-say="' + Hx('SayOpen', "Open") + '" tabindex="-1" aria-hidden="true"></a>' : '') + '</span>';
  }
  // a task as it was read, with the title typed here since: `read` is when it was asked for
  function titleNow(t, read) { const key = t && t.hashtag ? t.hashtag.toLowerCase() : '', typed = TITLES.get(key); if (typed && typed.done && read > typed.done) TITLES.delete(key); else if (typed) t.title = typed.title; return t; }
  function titleField(el) {
    if (el.isContentEditable) return;
    el.removeAttribute('href');      // a link is dragged and followed; a field is neither
    try { el.contentEditable = 'plaintext-only'; } catch (e) { el.contentEditable = 'true'; }
    el.setAttribute('role', 'textbox'); el.setAttribute('aria-label', Tx('SayTheTitleOfThisTask', "The title of this {task}")); el.setAttribute('enterkeyhint', 'done');
  }
  function titleRest(el) {
    el.removeAttribute('contenteditable'); if (el.tagName !== 'A') return;
    for (const a of ['role', 'aria-label', 'enterkeyhint']) el.removeAttribute(a);
    el.setAttribute('href', taskHref(el.dataset.tname));
  }
  // a name being typed (@An…) is not saved half written, where it may be somebody else's: it waits for the next word, or for the field to be left
  function titleMidName(el) {
    const s = window.getSelection(); if (!s.rangeCount || !el.contains(s.anchorNode)) return false;
    const r = document.createRange(); r.setStart(el, 0); r.setEnd(s.anchorNode, s.anchorOffset);
    return /(^|[^A-Za-z0-9_.])[-+!?:;.,|=_~^*]?[@#][A-Za-z0-9_]*$/.test(r.toString());
  }
  // what became of it, beside the title wherever it stands
  function titleSign(tag, words, bad) {
    for (const el of document.querySelectorAll('[data-tname="' + CSS.escape(tag) + '"]')) {
      const had = el.parentNode.querySelector('.tsaid'); if (had) had.remove();
      if (bad) el.insertAdjacentHTML('afterend', titleAgain(tag)); else if (words) el.insertAdjacentHTML('afterend', '<small class="tsaid" role="status">' + esc(words) + '</small>');
    }
  }
  function titleShow(tag, title) {      // everywhere else the task is named on the page
    const key = tag.toLowerCase();
    for (const t of [...(tk.data ? tk.data.tasks : []), tk.cur]) if (t && t.hashtag.toLowerCase() === key) t.title = title;
    for (const el of document.querySelectorAll('.tname[data-topen="' + CSS.escape(tag) + '"], .tname[data-tname="' + CSS.escape(tag) + '"], .tpar [data-topen="' + CSS.escape(tag) + '"]')) if (el !== titled.el) el.textContent = title;
  }
  function titleSave() {
    clearTimeout(titled.timer); const el = titled.el; if (!el) return;
    const title = titleSaid(el), had = TITLES.get(titled.tag.toLowerCase());
    if (title && title !== titleLine(had ? (had.bad ? had.kept : had.title) : titled.was)) titleSend(titled.tag, title);      // (a title only looked at is not written again)
  }
  // one after the other, and of several that wait only the last: what is typed next is never overtaken by what was typed before
  function titleSend(tag, title) {
    const key = tag.toLowerCase(), had = TITLES.get(key), mine = { title, kept: had ? (had.done ? had.title : had.kept) : titled.was, done: 0, bad: false };
    TITLES.set(key, mine); titleSign(tag, Tx('SaySaving9f5e', "Saving…"));
    titled.line = titled.line.then(async () => {
      if (TITLES.get(key) !== mine) return;
      const r = await post('/api/tasks/edit', { task: tag, title }).catch(() => null), last = TITLES.get(key) === mine;
      if (r && r.ok) {
        mine.done = Date.now(); if (!last) { const next = TITLES.get(key); if (next && !next.done) next.kept = title; return; }
        titleShow(tag, title); titleSign(tag, Tx('SaySaved', "Saved")); setTimeout(() => { if (TITLES.get(key) === mine || !TITLES.has(key)) titleSign(tag, ''); }, 1800); return;
      }
      if (!last) return;
      if (r) { TITLES.delete(key); titleSign(tag, ''); titleShow(tag, mine.kept); return toast(r.error || Tx('SayThatDidNotWorkTryAgain4st2', "That did not work. Try again")); }      // refused, and said why: it is what it was
      mine.bad = true; titleSign(tag, '', true);              // it did not arrive: the words stay, and are sent again with a press
    });
  }
  document.addEventListener('pointerover', e => { const el = titleAt(e); if (el && e.pointerType === 'mouse') titleField(el); });
  document.addEventListener('pointerout', e => { const el = titleAt(e); if (el && e.pointerType === 'mouse' && el !== titled.el && !el.contains(e.relatedTarget)) titleRest(el); });
  document.addEventListener('pointercancel', e => { const el = titleAt(e); if (el && el !== titled.el) titleRest(el); });      // a finger that scrolls
  // a field by the time the press is taken, so that the caret stands where it was pressed. Another button, or a key held with it: the
  // title does what a link does (a new tab)
  document.addEventListener('pointerdown', e => { const el = titleAt(e); if (!el || el === titled.el) return;
    if (el.tagName !== 'A') titleField(el); else if (e.pointerType === 'mouse') { if (e.button || e.metaKey || e.ctrlKey || e.shiftKey) titleRest(el); else titleField(el); } }, true);
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-tagain]'), el = titleAt(e);
    if (b) { const typed = TITLES.get(b.dataset.tagain.toLowerCase()); if (typed) titleSend(b.dataset.tagain, typed.title); return; }
    if (el && el !== titled.el && el.tagName !== 'A') { titleField(el); el.focus(); }
  });
  document.addEventListener('focusin', e => {
    const el = titleAt(e); if (!el || el === titled.el) return;
    if (el.tagName !== 'A') titleField(el); if (!el.isContentEditable) return;
    const t = taskOf(el.dataset.tname); titled.el = el; titled.tag = el.dataset.tname; titled.was = t ? t.title || '' : titleSaid(el);
    if (!titled.was) el.textContent = '';                      // an intent with no title shows its hashtag there, which is not one
  });
  document.addEventListener('focusout', e => {
    const el = titled.el; if (!el || e.target !== el) return;
    const typed = TITLES.get(titled.tag.toLowerCase()); titleSave();
    if (!titleSaid(el)) el.textContent = (typed && !typed.bad ? typed.title : titled.was) || '#' + titled.tag;      // emptied: a task keeps a title
    titled.el = null; if (!el.matches(':hover') || !window.matchMedia('(hover: hover)').matches) titleRest(el);
  });
  document.addEventListener('input', e => { const el = titled.el; if (!el || e.target !== el) return; clearTimeout(titled.timer); if (!e.isComposing) titled.timer = setTimeout(() => { if (titled.el === el && !titleMidName(el)) titleSave(); }, TITLE_PAUSE); });
  document.addEventListener('beforeinput', e => { if (titled.el && e.target === titled.el && (e.inputType === 'insertParagraph' || e.inputType === 'insertLineBreak')) { e.preventDefault(); titled.el.blur(); } });
  document.addEventListener('paste', e => { if (!titled.el || !titled.el.contains(e.target)) return; e.preventDefault(); e.stopPropagation(); document.execCommand('insertText', false, String(e.clipboardData.getData('text/plain')).replace(/\s+/g, ' ')); }, true);
  document.addEventListener('keydown', e => {
    const el = titled.el; if (!el || e.target !== el || e.isComposing) return;
    if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); el.blur(); }
    else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); el.textContent = titled.was; titleSave(); el.blur(); }
  }, true);
