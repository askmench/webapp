  /* ---------- a task in its window ----------
     Over the list, whose address it takes with its hashtag behind it, over a day of the Calendar, or over a list of Operations.

     At its top stands what is said of it: its status, its space, whom it is given to, its dates, what it pays, the minutes it should take, who reads it. Under that its words, without the lines that say one of
     these again. Then four tabs (@TaskWindowTabs): its checklist, where it has one; what was written about it since; the time on it; and everything that happened to it.

     Whoever has the task goes through its checklist, sets its status, which starts and stops their clock, says when it is due and leaves it. What the task is is changed by its writer and by whoever runs its
     space (rightsOf, apps/3897375.js): to everybody else it is said, and not offered. */
  function taskWin() {
    let d = $('tdlg');
    if (d) return d;
    d = document.createElement('dialog'); d.id = 'tdlg'; d.className = 'dlg wr tdlg'; d.dataset.app = 'tasks'; document.body.appendChild(d);      // (what is written in it is written in Tasks, whatever page it was opened over)
    d.addEventListener('close', () => {
      const moved = tk.moved; Object.assign(tk, { open: '', own: null, cur: null, moved: false }); taskMenuClose(); taskPopClose(); d.innerHTML = '';
      const [app, on] = route(); if (app === 'tasks' && onOf(on).intent) history.replaceState(null, '', listHref(onOf(on).entity, tk.view));
      if (moved) tasksTold();                                  // what was checked in it shows in what stands behind it
    });
    d.addEventListener('mousedown', e => { d.dataset.down = e.target === d ? '1' : ''; });
    d.addEventListener('click', e => {
      if ((e.target === d && d.dataset.down === '1') || e.target.closest('[data-close]')) return d.close();
      const a = e.target.closest('a[href^="/"]:not([data-topen])');      // a link inside the window leaves it for that page; a link to another task opens that task in it
      if (a && !a.target && !e.metaKey && !e.ctrlKey && !e.shiftKey) { e.preventDefault(); const href = a.getAttribute('href'); d.close(); go(href); }
    });
    return d;
  }
  // It opens at once, on what the list says of the task, and the rest of it comes as it is read
  const taskFrom = tag => '/api/tasks/' + encodeURIComponent(tag);
  async function taskOpen(tag) {
    const d = taskWin(), again = d.open && low(tk.open) === low(tag);
    tk.open = tag;
    if (!again) {
      taskMenuClose(); taskPopClose(); Object.assign(tk, { own: null, cur: null, tab: '', past: null, span: '', only: null, at: null, now: new Set() }); const soon = taskNow();
      d.innerHTML = soon ? taskPanel(soon, tag) : taskHead(icon('list-check'), '#' + tag) + '<p class="dim tload">' + Hx('SayOpeningTheTask9v8z', "Opening the {task}…") + '</p>';
      if (!d.open) d.showModal(); d.style.removeProperty('--hold'); d.scrollTop = 0;
    }
    const named = await tagSoon(tag); if (tk.open !== tag) return; if (named !== tag) { if (!named) return d.close(); tk.open = tag = named; if (route()[0] === 'tasks') history.replaceState(null, '', taskHref(tag)); }
    if (!again && !ME.loginAs) post('/api/seen', { intent: tag }).catch(() => {});      // (who opened it is told to whoever runs its project, 3897375.opened.js: not where an administrator is signed in as them)
    const at = Date.now(), t = await ask(taskFrom(tag));
    if (tk.open !== tag || !d.open || (again && (!t || (tk.own && tk.own.at > at)))) return;      // (one that did not come, or comes after a later one, changes nothing)
    tk.own = t && t.hashtag && !t.locked && !t.preparing ? { r: t, at } : null; tk.cur = null; tasksMake();
    taskDraw(tk.cur || t, tag, again); if (tk.tab === 'history') taskPast();
  }
  // The window as the task now stands. What is typed in it, where it was scrolled to and a field being changed over it stay (drawIn, page/atonce.js)
  // Drawn anew, the window keeps the focus on what it was on, which is found again by what that element is for (its data, or its step's)
  function heldIn(d, draw) {
    const el = document.activeElement, on = el && d.contains(el) && [el, el.closest('[data-tck]')].find(x => x && Object.keys(x.dataset).length);
    const at = on && [...on.attributes].filter(a => a.name.startsWith('data-')).map(a => '[' + CSS.escape(a.name) + '="' + CSS.escape(a.value) + '"]').join('') + (on === el ? '' : ' .tckbox'); draw();
    const now = at && document.activeElement !== el && d.querySelector(at); if (now) now.focus({ preventScroll: true });
  }
  // The line of the checklist that was pressed last stays where it is on the screen, whatever the window says anew above it: nothing moves under a finger that goes through a checklist
  function taskDraw(t, tag, again) {
    const lineAt = d => tk.at && [...d.querySelectorAll('li.tck[data-tck]')].find(x => x.dataset.tck === tk.at.tck && (x.dataset.tin || '') === tk.at.tin);
    const d = $('tdlg'), was = again && lineAt(d), top = was && was.getBoundingClientRect().top; heldIn(d, () => drawIn(d, taskPanel(t, tag)));
    const now = was && lineAt(d), by = now ? now.getBoundingClientRect().top - top : 0; if (by) d.scrollTop += by;
    const short = by ? now.getBoundingClientRect().top - top : 0; if (short > .5) { d.style.setProperty('--hold', (parseFloat(d.style.getPropertyValue('--hold')) || 0) + short + 'px'); d.scrollTop += short; }      // (at its end the window cannot go further down: it is given that much room under its last line) d.style.setProperty('--headh', d.querySelector('.wrhead').offsetHeight + 'px');      // (the tabs stay in sight right under the title, however many lines that takes)
    if (!again && t && t.forMe && t.state === 'Working') toNext(d);
  }
  // Whoever works on a task is led to what is next on its checklist. Its words stand above that, and its title and its tabs stay in sight
  const toNext = (d, behavior = 'auto') => { const nx = d.querySelector('[data-tnext]'); if (nx) nx.scrollIntoView({ block: 'center', behavior }); };
  // A task opened over a page that is no list of tasks (a day of the Calendar, a report of Inventory): in its window, and the page behind it stays, at its address
  function taskOver(tag) {
    if (!tk.base) { const at = Date.now(); ask('/api/tasks').then(r => { if (r && r.spaces && !tk.base) tasksTake(r, at); }); }      // the spaces and the people its fields offer
    return taskOpen(tag);
  }
  // what others do shows in an open window as it happens, but not under somebody who presses, writes or selects there
  overs.push(Object.assign(() => { const d = $('tdlg'), on = document.activeElement; if (!d || !d.open || !tk.cur || tk.menu || tk.pop || String(window.getSelection()) || (d.contains(on) && /^(INPUT|SELECT|TEXTAREA)$/.test(on.tagName) && !on.matches('.tckbox, [data-tcomment] textarea'))) return; return taskOpen(tk.open); }, { shows: () => { const d = $('tdlg'); return d && d.open && tk.open ? [taskFrom(tk.open)] : []; } }));

  const taskHead = (ic, title, more = '') => '<div class="wrhead"><h2>' + ic + '<span>' + esc(title) + '</span></h2><span class="tends">' + more + '<button type="button" class="wrx" data-close aria-label="' + Hx('SayClose', "Close") + '">' + icon('times') + '</button></span></div>';
  const closeOnly = (title, line) => taskHead(icon('list-check'), title) + '<div class="tbody">' + empty(title, line) + '</div>';
  const taskPen = t => t.edit ? '<button type="button" class="tpen" data-tedit="' + esc(t.hashtag) + '" title="' + Hx('SayEdit', "Edit") + '" aria-label="' + Hx('SayEdit9u9z', "Edit {}", esc(t.title || '#' + t.hashtag)) + '">' + icon('pen') + '</button>' : '';
  function taskPanel(t, tag) {
    if (!t) return closeOnly(Tx('SayDoesNotExist966y', "#{} does not exist", tag), Tx('SayTheHashtagMayHaveBeenRenamedOrRemoved8rf5', "The {hashtag} may have been renamed or removed."));
    if (t.locked) return closeOnly(Tx('SayIsPrivate75nz', "#{} is private", t.hashtag), Tx('SayItsAuthorOpenedItOnlyToCertainPeople8ojo', "Its author opened it only to certain people."));
    if (t.preparing) return closeOnly(Tx('SayTasksAreBeingPrepared', "{Tasks} are being prepared"), Tx('SayTryAgainInAMinute2ogv', "Try again in a minute."));
    return taskHead(stateIcon(t.state), t.title || '#' + t.hashtag, taskPen(t)) + '<div class="tbody fvin" data-fvin="' + esc(t.hashtag) + '">'
      + (t.isTask ? '' : '<p class="sample">' + icon('lock') + ' ' + Hx('SayDoesNotReferenceSoItIsNotATask5prk', "#{} does not reference @{}, so it is not {a task}.", esc(t.hashtag), (esc(H('todo')))) + '</p>')
      + taskTop(t) + ivInTask(t) + buysIn(t) + taskChoices(t) + taskWords(t) + taskKnows(t) + reportsIn(t) + '<div data-ttabbed>' + (t.coming ? '<p class="dim tload' + (t.progress ? ' long' : '') + '" role="status">' + Hx('SayOpeningTheTask9v8z', "Opening the {task}…") + '</p>' : taskTabbed(t)) + '</div></div>';
  }
  // What is said of it, each a field that is changed with a press by whoever may change it
  // what it names, by its name and its picture: the listing it is for at its top, with what that one belongs to where its reader may ask something for it (apps/3900242.homes.js), and the rest under its words
  const taskNames = u => '<a href="/@' + esc(u.handle) + '" data-glance="@' + esc(u.handle) + '">' + coverIcon(u.cover, 'tag') + '<span>' + esc(u.name) + '</span></a>', taskHomes = t => (t.about || []).filter(u => u.listing);
  function taskHome(t) {
    const of = taskHomes(t), home = t.reports && t.reports.home, also = home ? [home.t, ...(home.also || [])].filter(name => !of.some(u => u.name === name)) : [], where = home ? hpWhere({ ...home, also: also.length ? also : undefined }) : '';
    return of.map(taskNames).join('') + (where ? '<small class="dim">' + esc(where) + '</small>' : '');
  }
  // Who comes next to the home a task is for, so that whoever gets it ready sets beds, towels and the rest for as many: how many guests and from when to when, and nothing of who they are (apps/3900242.homes.js, comes)
  function taskAhead(x) {
    const day = d => esc(whenSays(whenOf(d)));
    return x.in ? '<span><b>' + (x.guests === 1 ? Hx('Say1Guest8u8q', "1 {guest}") : x.guests ? Hx('SayGuests4wwl', "{} {guests}", n(x.guests)) : Hx('SayGuests', "{Guests}")) + '</b>, ' + Hx('SayFromTo4q98', "from {} to {}", day(x.in), day(x.out)) + '</span>'
      : '<span class="dim">' + Hx('SayNobodyIsBookedAfterThisYet2i83', "Nobody is booked after this yet.") + (x.sleeps ? ' ' + Hx('SayItSleeps8xvj', "It sleeps {}.", n(x.sleeps)) : '') + '</span>';
  }
  // which of these people are off on the day it is due (apps/11662710.js)
  const tAway = (t, people) => { const off = people.filter(u => (t.away || []).some(h => low(h) === low(u.handle))); return off.length ? '<small class="toff">' + Hx('SayOffThatDay5okf', "{}: off that day", esc(off.map(u => u.name || u.handle).join(', '))) + '</small>' : ''; };
  // Who opened it, and when they last did; and whoever has it and did not yet
  const taskSeen = t => (t.seen ? '<span class="tfolk">' + t.seen.map(u => '<a href="/@' + esc(u.handle) + '" data-glance="@' + esc(u.handle) + '">' + avatar(u, 's') + '<span>' + esc(u.name) + ' <small class="dim">' + esc(stepAt(u.at)) + '</small></span></a>').join('') + '</span>' : '')
    + (t.unseen ? '<small class="tnot">' + Hx('SayNotOpenedYet1s4d', "Not opened yet: {}", esc(t.people.filter(u => t.unseen.includes(u.handle)).map(u => u.name || u.handle).join(', '))) + '</small>' : '');
  function taskTop(t) {
    const none = '<span class="dim">' + Hx('SayNone', "None") + '</span>', late = !taskClosed(t) && taskGroup(t) === 'past', when = v => whenBoth(v) || none, real = refsOf(t.known);
    // what it pays and how long it should take: changed by whoever may edit the task, as in the words of any intent (page/fieldvalues.js)
    const term = x => { const face = '<a class="tterm" href="/@' + esc(x.handle) + '" title="@' + esc(x.handle) + '">' + coverIcon(x.cover, 'tag') + '</a>', F = fieldOf(real, x.handle); return (t.edits && F && fieldLine(face, F, x.handle, x.value, 0, true)) || face + '<b>' + esc(termSays(x)) + '</b>'; };
    const faces = list => '<span class="tfolk">' + list.map(u => '<a href="/@' + esc(u.handle) + '" data-glance="@' + esc(u.handle) + '">' + avatar(u, 's') + '<span>' + esc(u.name || u.handle) + '</span></a>').join('') + '</span>', folk = t.people.length ? faces(t.people) : nobody() + '<span class="dim">' + Hx('SayNobodyYet', "Nobody yet") + '</span>';
    const rows = [
      ...(t.asks ? [[Tx('SayWaitsForYourYes', "Waits for your yes"), '<span>' + Hx('SayGivesYouThisAndYouAreInNoSpaceTogetherAccept0rak', "@{} gives you this, and you are in no {space} together. Accept, and it is one of your {tasks}. Their {messages} reach you too.", esc(t.author.handle)) + '</span> ' + askBtns(t)]] : []),
      [W('TaskStatus'), stateBtn(t) + (t.stateBy ? '<small class="dim">' + Hx('SayBy9p9o', "by @{} · {}", esc(t.stateBy.handle), ago(t.stateAt)) + '</small>' : '')
        + (t.on || t.unassigned ? '' : '<small class="dim tlock">' + icon('lock') + ' ' + (t.space ? Hx('SayOnlyThePeopleItIsGivenToAndWhoeverRunsItsSpa1nti', "Only the people it is given to, and whoever runs its {space}, change its status.") : Hx('SayOnlyThePeopleItIsGivenToChangeItsStatus4hr0', "Only the people it is given to change its status.")) + '</small>')],
      ...(taskHomes(t).length ? [[Tx('SayListing', "{Listing}"), '<span class="thome">' + taskHome(t) + '</span>']] : []),
      ...(t.ahead ? [[Tx('SayNextGuests', "Next {guests}"), taskAhead(t.ahead)]] : []),
      ...(t.lead ? [[Tx('SayLead', "{Lead}"), '<a class="u" href="' + esc(appOn('people', '', { tab: low(H('Leads')), lead: t.hashtag })) + '">' + Hx('SayHowToReachThemAndHowTheyStand6dus', "How to reach them, and how they stand") + '</a>']] : []),
      [W('workspace'), t.set ? fieldCell(t, 'space', false, true) : t.space ? '<a href="' + esc(listHref(t.space.handle, '')) + '">' + wsIcon(t.space) + esc(t.space.name) + '</a>' : none],
      [Tx('SayGivenTo', "Given to"), (t.give ? fieldCell(t, 'people', false, true) : folk) + (t.pick ? '<button type="button" class="btn small" data-ttake="' + esc(t.hashtag) + '">' + Hx('SayTakeIt', "Take it") + '</button>' : t.forMe ? '<button type="button" class="u tleave" data-tleave="' + esc(t.hashtag) + '">' + Hx('SayLeave', "Leave") + '</button>' : '') + tAway(t, t.people)],
      ...(t.seen || t.unseen ? [[Tx('SayOpenedBy', "Opened by"), taskSeen(t)]] : []),      // (said to whoever runs its project: 3897375.opened.js)
      ...((t.instead || []).length ? [[W('InPlaceOf'), faces(t.instead)]] : []),      // (somebody is off that day, and whoever has it does it for them: apps/11662710.js)
      ...(t.admins ? [[Tx('SayAdministrators', "{Administrators}"), faces(t.admins)]] : []),      // whom it names with _@, who may change it and say who has it as its writer may
      ...(t.set || t.start ? [[W('StartAfter'), t.set ? fieldCell(t, 'start', false, true) : when(t.start)]] : []),
      [W('DueDate'), t.dates ? fieldCell(t, 'due', late, true) : t.due ? '<span class="twhen' + (late ? ' late' : '') + '">' + when(t.due) + '</span>' : none],
      ...(t.repeats || t.set ? [[W('TaskRepeats'), (t.set ? '<button type="button" class="tcell trepb wide' + (t.repeats ? '' : ' none') + '" data-tfield="due" data-task="' + esc(t.hashtag) + '">' + (t.repeats ? esc(repSays(t.repeats)) : Hx('SayNever', "Never")) + '</button>' : '<span>' + esc(repSays(t.repeats)) + '</span>')
        + [[t.before, Hx('SayTheOneBefore', "The one before")], [t.next, Hx('SayTheNextOne', "The next one")]].filter(([h]) => h).map(([h, says]) => '<a class="u" href="' + esc(taskHref(h)) + '" data-topen="' + esc(h) + '">' + says + '</a>').join(' ')]] : []),
      ...(t.terms || []).map(x => [x.name, term(x)]),
      ...(t.parents ? [[Tx('SayAStepOf', "{A step} of"), t.parents.map(p => '<a href="' + esc(taskHref(p.hashtag)) + '" data-topen="' + esc(p.hashtag) + '">' + icon('list-check') + esc(p.title || '#' + p.hashtag) + '</a>').join('')]] : []),
      [Tx('SayWhoReadsIt', "Who reads it"), '<span class="treads">' + (t.private && t.coming ? icon('lock') + ' …' : t.private ? icon('lock') + ' ' + (t.space && new RegExp(';@' + rxSafe(t.space.handle) + '(?![A-Za-z0-9_])', 'i').test(t.text || '') ? Hx('SayKeptToItsPeopleThoseOfTheSpacesAboveItWhoeve9gbd', "Kept to {}: its people, those of the {spaces} above it, whoever it names and {administrators}", esc(t.space.name)) : Hx('SayPrivateOnlyItsAuthorThePeopleItNamesAndAdmin1dhw', "Private: only its author, the people it names and {administrators}")) : Hx('SayEveryone', "Everyone")) + '</span>']];
    return '<dl class="tmeta">' + rows.map(([k, v]) => '<div><dt>' + esc(k) + '</dt><dd>' + v + '</dd></div>').join('') + '</dl>';
  }
  // a task that is also a form: its choices, picked here; what was picked, and by whom, shows on each
  const taskChoices = t => t.form && t.form.options.length ? '<section class="tsec tformsec"><h3>' + (t.form.multi ? Hx('SayYourChoices', "Your choices") : Hx('SayYourDecision', "Your decision")) + '</h3><div class="tform" data-tform="' + esc(t.hashtag) + '"' + (t.form.multi ? ' data-multi="1"' : '') + '>'
    + t.form.options.map(o => '<button type="button" class="btn' + (o.picked ? '' : ' line') + '" data-tpick="' + esc(o.hashtag) + '" aria-pressed="' + (o.picked ? 'true' : 'false') + '">' + (o.picked ? icon('check') + ' ' : '') + esc(o.title) + '</button>').join('') + '</div>'
    + (t.form.options.some(o => (o.by || []).length) ? '<p class="hint">' + t.form.options.filter(o => (o.by || []).length).map(o => Hx('SayChosenBy8hrr', "{}: chosen by {}", esc(o.title), o.by.map(h => '@' + esc(h)).join(', '))).join(' · ') + '</p>' : '<p class="hint">' + Hx('SayNobodyHasChosenYet48r4', "Nobody has chosen yet.") + '</p>') + '</section>' : '';
  /* Its words, as they are to be read: a line that says a field, whom it is given to or who reads it is at the top already, and one that names steps is the checklist. A home, a booking or whatever else stands
     on a line of its own is said by its name, under the words. The whole of them, every line, is the intent itself, in the Editor. */
  const REFS_ALONE = /^([-+!?:;.,|=_~^*]{0,2})([@#])([A-Za-z0-9_.]+)$/;
  function plainWords(text, { said, steps }) {
    const alone = new Set(), kept = String(text || '').split('\n').filter(line => {
      const w = line.trim().split(/\s+/).filter(Boolean), refs = w.map(x => REFS_ALONE.exec(x)), [first] = refs;
      if (!w.length || !first) return true;
      if (first[2] === '@' && said.has(low(first[3])) && !(refs.length > 1 && refs.every(Boolean))) return false;
      if (!refs.every(Boolean)) return true;
      for (const [, mark, sign, name] of refs) if (sign === '@' && !mark && !said.has(low(name))) alone.add(low(name));
      return refs.some(([, mark, sign, name]) => sign === '#' && !mark && !steps.has(low(name)));      // (another intent it leads on to, which is no step of it)
    });
    // for which words an entity stands (page/meant.js): with them, where they are among these; alone, where only its title has them
    const body = kept.filter(l => !MEANT.test(l.trim())), out = kept.filter(l => { const m = MEANT.exec(l.trim()); if (!m || body.some(x => meantAt(x, m[2]) >= 0)) return true; alone.add(low(m[1])); return false; });
    return { text: out.join('\n').replace(/\n{3,}/g, '\n\n').trim(), alone };
  }
  function taskWords(t) {
    const said = new Set([H('todo'), H('DueDate'), H('StartAfter'), ...menuChoices('TaskRepeats').map(e => e.handle), H('YesOrNo'), ...((t.instead || []).length ? [H('InPlaceOf'), ...t.instead.map(u => u.handle)] : []), t.space ? t.space.handle : '', ...(t.terms || []).map(x => x.handle), ...t.people.map(u => u.handle)].map(low)), w = plainWords(t.text, { said, steps: new Set((t.steps || []).map(s => low(s.hashtag))) });
    const body = rich(w.text, t.known, t.files, undefined, undefined, undefined, '', undefined, editsOf(t)), about = (t.about || []).filter(u => !u.listing && w.alone.has(low(u.handle))), html = w.text || body.media.length ? '<div class="text tdesc">' + body.html + mediaOf({ files: body.media }, body.media) + '</div>' : '';
    const from = t.from ? '<a class="pmschip" href="' + esc(t.from.chat ? chatHref(t.from.chat) : '/' + t.from.at) + '">' + pic('Messages', 'comment') + Hx('SayOpenTheMessage', "Open the {message}") + '</a>' : '', kin = (t.kin || []).map(x => '<a class="pmschip" href="' + esc(taskHref(x.h)) + '" data-topen="' + esc(x.h) + '">' + icon('list-check') + '<span>' + esc(x.title) + '</span></a>').join('');      // (the message it was made of, and the tasks it was made of or that were made of it, as a claim of a report: 3897375.said.js)
    return !html && !about.length && !from && !kin ? '' : '<section class="tsec tdescsec"><h3>' + Hx('SayDescription', "Description") + '</h3>' + html
      + (about.length || from || kin ? '<p class="tabout">' + from + kin + about.map(taskNames).join('') + '</p>' : '') + '</section>';
  }

  // What is good to know at its home: the skills that hold there (apps/7704290.keep.js), each with all it says, the newest first. Past a few the rest open at a press
  function taskKnows(t) {
    const k = t.knows, line = s => '<li><a href="/' + esc(s.tag) + '">' + esc(s.name) + '</a>' + (s.says ? '<p>' + esc(s.says) + '</p>' : '') + '</li>', few = 4; if (!k || !k.its.length) return '';
    return '<section class="tsec tknows"><h3>' + (k.home ? Hx('SayGoodToKnowAbout9ent', "Good to know about {}", esc(k.home)) : Hx('SayGoodToKnow', "Good to know")) + '</h3><ul>' + k.its.slice(0, few).map(line).join('') + '</ul>' + (k.its.length > few ? '<details><summary>' + Hx('SayMore4ihj', "{} more", n(k.its.length - few)) + '</summary><ul>' + k.its.slice(few).map(line).join('') + '</ul></details>' : '') + '</section>';
  }

  /* ---------- the tabs of a task ---------- */
  const taskTabs = t => menuChoices('TaskWindowTabs').filter(e => e.key !== 'steps' || (t.steps || []).length || t.hidden);
  const stepAt = iso => { const d = new Date(iso), h = d.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' }); return dayOf(d) === dayOf(new Date()) ? h : d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', ...(d.getFullYear() !== new Date().getFullYear() ? { year: 'numeric' } : {}) }) + ', ' + h; };
  const taskClock = (base, since, mine) => since.length ? '<span class="ttime live' + (mine ? ' tmine' : '') + '" data-tclock data-base="' + base + '" data-since="' + esc(since.join(',')) + '"><i class="tdot"></i><b>' + clockOf(spentNow(base, since)) + '</b></span>' : '<span class="ttime"><b>' + spanOf(base) + '</b></span>';
  const taskSpent = t => t.tracked ? [t.tracked.spent, t.tracked.live.map(x => x.since), !!t.tracked.mine] : [0, [], false];
  function taskTabbed(t) {
    const tabs = taskTabs(t), on = (tabs.find(e => e.key === tk.tab) || tabs[0] || {}).key, n$ = { steps: t.progress ? Hx('SayOf0d97', "{} of {}", t.progress[0], t.progress[1]) : '', updates: t.comments.length || '', time: t.tracked ? taskClock(...taskSpent(t)) : '' };
    return '<div class="ttabs" role="tablist">' + tabs.map(e => '<button type="button" role="tab" data-ttab="' + esc(e.key) + '" aria-selected="' + (e.key === on) + '">' + coverIcon(e.cover, 'circle-info') + '<span>' + esc(e.name) + '</span>' + (n$[e.key] ? '<small>' + n$[e.key] + '</small>' : '') + '</button>').join('') + '</div>'
      + '<div class="ttabp" role="tabpanel">' + (on === 'steps' ? taskSteps(t) : on === 'updates' ? taskSays(t) : on === 'time' ? taskTime(t) : on === 'history' ? taskLog() : '') + '</div>' + taskNext(t);
  }
  // the tabs alone, drawn again: as one is chosen, and as a line of the checklist is checked. The window does not shrink under it, so its tabs stay where they were pressed
  function taskTurn() {
    const box = document.querySelector('#tdlg [data-ttabbed]'); if (!box || !tk.cur) return; const tall = box.querySelector('.ttabp').offsetHeight;
    drawIn(box, taskTabbed(tk.cur)); box.querySelector('.ttabp').style.minHeight = Math.min(tall, innerHeight * 0.6) + 'px';
  }
  document.addEventListener('click', e => { const b = e.target.closest('#tdlg [data-ttab]'); if (!b) return; tk.tab = b.dataset.ttab; tk.span = ''; taskTurn(); const on = document.querySelector('#tdlg [data-ttab="' + CSS.escape(tk.tab) + '"]'); if (on) on.focus({ preventScroll: true }); if (tk.tab === 'history') taskPast(); });
  document.addEventListener('skillkept', () => { const d = $('tdlg'); if (d && d.open) taskOpen(tk.open); });      // (what was kept as a skill, or taken away again, shows in the window it was pressed in: apps/7704290.page.keep.js)
  document.addEventListener('keydown', e => { const b = e.target.closest && e.target.closest('#tdlg [data-ttab]'), to = b && (e.key === 'ArrowRight' ? b.nextElementSibling : e.key === 'ArrowLeft' ? b.previousElementSibling : null); if (to) { e.preventDefault(); to.click(); } });
  /* What comes next, at the foot of the window, for whoever has the task: to begin, which starts their clock; and once nothing on the checklist is open, to finish. The last check does not finish it by itself. Once a task about a home is finished, what they
     learned there is kept for whoever comes next */
  function taskNext(t) {
    const done = !!t.progress && t.progress[0] === t.progress[1], go = (state, says) => '<div class="tfoot"><p>' + says + '</p><button type="button" class="btn s-' + state.toLowerCase() + '" data-tgo="' + state + '">' + stateIcon(state) + ' ' + esc(W(state)) + '</button></div>';
    if (t.isTask && t.forMe && t.state === 'Finished' && t.knows && t.knows.home) { const e = doEntry('keepSkill'); return !e.name ? '' : '<div class="tfoot tlearnt"><p>' + Hx('SayDidYouLearnSomethingAboutWhoeverComesNextRea5evz', "Did you learn something about {}? Whoever comes next reads it here.", '<b>' + esc(t.knows.home) + '</b>') + '</p><button type="button" class="btn small line" data-skkeep="' + esc(t.hashtag) + '" data-blank>' + coverIcon(e.cover, 'bolt') + ' ' + esc(e.name) + '</button></div>'; }
    return !t.on || taskClosed(t) || !t.isTask ? '' : done ? go('Finished', '<b>' + Hx('SayEverythingOnTheChecklistIsDone88wy', "Everything on the checklist is done.") + '</b> ' + Hx('SaySetTheTaskToToCompleteIt1u1z', "Set the {task} to {} to complete it.", esc(W('Finished')))) : t.forMe && t.state === 'Pending' && t.may.time ? go('Working', Hx('SayYourClockStartsAsYouSetItTo84l4', "Your clock starts as you set it to {}.", esc(W('Working')))) : '';
  }
  document.addEventListener('click', async e => { const b = e.target.closest('#tdlg [data-tgo]'); if (!b || !tk.cur) return; const state = b.dataset.tgo; if (await taskSet({ task: tk.cur.hashtag, state }) && state === 'Working') toNext($('tdlg'), 'smooth'); });

  /* The checklist: the tree the task leads to, every level of it, each under the one it belongs to. A line is a box that is checked (Finished) or not (Pending), its title, then everything it says, its photos and its
     videos, right there. A press anywhere on it checks it or takes the check off: nothing on it leads away, but a web address written in it, which opens in a new tab. When it was checked stands behind it, as Mench
     has recorded it, with whoever checked it. A line with others under it (an area, or a task of its own) is checked by itself once all of them are, and taken off once one of them is again.

     A task that asks a yes or a no of each step (it names @YesOrNo) has both beside every line with nothing under it, for whoever may check it. It opens on the ones that wait for an answer, under what they belong to
     (tk.only); one that was just answered (tk.now) stays in sight, so that a press on the other takes its place. */
  function taskSteps(t) {
    const steps = t.steps || [], prog = t.progress, tags = new Set(steps.map(s => low(s.hashtag))), isOn = s => isDone(s.state), inert = html => html.replace(/<a\b(?![^>]*target="_blank")[^>]*>([\s\S]*?)<\/a>/g, '<span class="tref">$1</span>');
    // The next one to do is the first that is not done with nothing open under it, so the way through reads from the top: an area's items, the area, the next area
    const openUnder = i => { let k = 0; for (let j = i + 1; j < steps.length && steps[j].depth > steps[i].depth; j++) if (!steps[i].task && steps[j].in === steps[i].in && !isOn(steps[j])) k++; return k; };
    const nextAt = taskClosed(t) ? -1 : steps.findIndex((s, i) => !isOn(s) && s.may && !(s.task && s.steps && s.steps[0] < s.steps[1]) && !openUnder(i));
    const words = s => { const w = plainWords(s.text, { said: new Set((s.terms || []).map(x => low(x.handle))), steps: tags }), b = rich(w.text, s.known, s.files, 'task'), html = inert(b.html).replace(/<p>\s*<\/p>/g, '').trim(), media = b.media && b.media.length ? mediaOf({ files: b.media }, b.media) : '';
      return html || media ? '<div class="tckbody text">' + html + media + '</div>' : ''; };
    const leaf = i => !(i + 1 < steps.length && steps[i + 1].depth > steps[i].depth), waits = i => !!t.yn && !!steps[i].may && leaf(i) && !steps[i].said && steps[i].state === 'Pending', left = steps.filter((s, i) => waits(i)).length, only = !!t.yn && (tk.only === null ? tk.only = left > 0 : tk.only), seen = new Set();
    if (only) steps.forEach((s, i) => { if (waits(i) || tk.now.has(tansKey(s))) for (let j = i, d = s.depth + 1; j >= 0; j--) if (steps[j].depth < d) { seen.add(j); d = steps[j].depth; } });      // with every line it stands under
    const sayOf = (s, i) => { if (!t.yn || !leaf(i)) return ''; const open = !!s.may && (s.state === 'Pending' || s.said === 'no'), way = s.task ? '' : s.in;
      return open ? '<span class="tyn">' + menuChoices('YesOrNo').map(e => '<button type="button" class="btn small line" data-tsay="' + esc(e.key) + '" data-tof="' + esc(s.hashtag) + '" data-tin="' + esc(way) + '" aria-pressed="' + (s.said === e.key) + '">' + esc(e.name) + '</button>').join('') + '</span>'
        : s.said ? '<small class="tyn dim" title="' + esc((s.saidBy ? '@' + s.saidBy.handle + ' · ' : '') + new Date(s.saidAt).toLocaleString()) + '">' + esc(menuSay('YesOrNo', s.said)) + '</small>' : ''; };
    const step = (s, i) => { const on = isOn(s), kids = !leaf(i), name = s.title || '#' + s.hashtag, next = i === nextAt, can = !!s.may && !kids && (!s.ask || !!s.ask.answer || on);
      const why = kids ? Tx('SayCheckedByItselfOnceEverythingUnderItIsChecke2yoj', "Checked by itself once everything under it is checked") : !s.may ? (t.space ? Tx('SayOnlyThePeopleThisTaskIsGivenToAndWhoeverRuns7et4', "Only the people this {task} is given to, and whoever runs its {space}, change its status") : Tx('SayOnlyThePeopleThisTaskIsGivenToChangeItsStatu2pu3', "Only the people this {task} is given to change its status")) : s.ask && !s.ask.answer && !on ? Tx('SayAnswerItHereItIsCheckedOnceTheAnswerIsSent0sn4', "Answer it here: it is checked once the answer is sent") : on ? Tx('SayPressToTakeTheCheckOff', "Press to take the check off") : Tx('SayPressToCheckIt', "Press to check it");
      return '<li class="tstep tck' + (on ? ' on' : '') + (s.state === 'Cancelled' ? ' off' : '') + (kids ? ' area' : '') + (can ? ' can' : '') + (next ? ' next' : '') + '" style="--d:' + Math.min(6, s.depth - 1) + '"' + (next ? ' data-tnext' : '')
        + (can ? ' data-tck="' + esc(s.hashtag) + '"' + (s.task ? ' data-tsub="1"' : ' data-tin="' + esc(s.in) + '"') : '') + ' title="' + esc(why) + '">'
        + '<input type="checkbox" class="tckbox"' + (on ? ' checked' : '') + (can ? '' : ' disabled') + ' aria-label="' + esc(name) + '">'
        + '<div class="tckmain"><b class="tcktitle">' + esc(name) + '</b>' + (next ? '<small class="tnext">' + Hx('SayNext', "Next") + '</small>' : '')
        + (s.state === 'Cancelled' ? '<small class="dim">' + esc(W('Cancelled')) + '</small>' : '')
        + (s.terms || []).map(x => '<small class="dim tterm" title="' + esc(x.name) + '">' + coverIcon(x.cover, 'tag') + esc(termSays(x)) + '</small>').join('')
        + (s.task && s.due ? '<small class="' + (!on && s.state !== 'Cancelled' && taskGroup(s) === 'past' ? 'late' : 'dim') + '">' + esc(dueLabel(s.due)) + '</small>' : '')
        + words(s) + (s.live || []).map(u => '<small class="dim tterm tlive">' + pic('WentLiveWith', 'rocket') + '<a href="/' + esc(u.hashtag) + '" target="_blank" rel="noopener" title="' + esc(new Date(u.at).toLocaleString()) + '">' + Hx('SayLiveSince9ibk', "Live since {}: {}", esc(stepAt(u.at)), esc(u.title)) + '</a></small>').join('')
        + (s.ask ? askForm(s, on) : '') + sayOf(s, i) + '</div><span class="tckat">' + (on && s.at ? stepTime(s) : '') + '</span></li>'; };
    return (prog ? '<div class="tbar" role="progressbar" aria-valuemin="0" aria-valuemax="' + prog[1] + '" aria-valuenow="' + prog[0] + '" aria-label="' + Hx('SayStepsDone', "{Steps} done") + '"><i style="width:' + Math.round(100 * prog[0] / prog[1]) + '%"></i></div>' : '')
      + (t.yn ? '<p class="tynbar"><span>' + (left === 1 ? Hx('Say1StepWaitsForYourYesOrNo1nl8', "1 {step} waits for your yes or no") : left ? Hx('SayStepsWaitForYourYesOrNo8yva', "{} {steps} wait for your yes or no", left) : Hx('SayNothingWaitsForYourYesOrNo', "Nothing waits for your yes or no")) + '</span>'
        + (left || only ? '<button type="button" class="u" data-tonly="' + (only ? '' : '1') + '">' + (only ? Hx('SayShowAllSteps', "Show all {steps}") : Hx('SayShowOnlyThese', "Show only these")) + '</button>' : '') + '</p>' : '')
      + (steps.length ? '<ul class="tsteps">' + steps.map((s, i) => (only && !seen.has(i) ? '' : step(s, i))).join('') + '</ul>' : '')
      + (t.hidden ? '<p class="hint">' + icon('lock') + ' ' + (t.hidden === 1 ? Hx('SayOneMoreStepIsATaskYouCannotOpenItIsFinishedB8vt3', "One more {step} is {a task} you cannot open. It is finished before this {task} can be.") : Hx('SayMoreStepsAreTasksYouCannotOpenTheyAreFinishe400f', "{} more {steps} are {tasks} you cannot open. They are finished before this {task} can be.", t.hidden)) + '</p>' : '');
  }
  const stepTime = s => (s.by && s.by.handle !== ME.handle ? avatar(s.by, 'xs') : '') + '<time datetime="' + esc(s.at) + '" title="' + esc(new Date(s.at).toLocaleString() + (s.by ? ' · @' + s.by.handle : '')) + '">' + esc(stepAt(s.at)) + '</time>';

  // What was written about it since it was given: whoever reads the task reads these, and writes one
  function taskSays(t) {
    const one = c => '<li class="tcom"><a href="/@' + esc(c.author.handle) + '" aria-label="' + esc(c.author.name) + '">' + avatar(c.author, 's') + '</a><div><div class="who"><b>' + esc(c.author.name || c.author.handle) + '</b><span>' + (c.hashtag ? '<a href="/' + esc(c.hashtag) + '" title="' + esc(new Date(c.time).toLocaleString()) + '">' : '<a>') + esc(stepAt(c.time)) + '</a></span>' + (c.hashtag ? skillBtn(c.hashtag, c.skill) : '') + '</div>'
      + '<div class="text">' + (() => { const b = rich((c.title ? (c.head || c.title) + '\n' : '') + (c.text || ''), c.known, c.files, 'task'); return b.html + mediaOf({ files: b.media }, b.media); })() + '</div></div></li>';
    return (t.comments.length ? '<ul class="tcoms">' + t.comments.map(one).join('') + '</ul>' : '<p class="dim">' + Hx('SayNoUpdatesYet0ifo', "No updates yet.") + '</p>')
      + '<form class="tcomform" data-tcomment="' + esc(t.hashtag) + '"><textarea class="field" name="text" rows="2" maxlength="' + longest('CharactersInAMessage') + '" placeholder="' + Hx('SayWriteAnUpdate', "Write an update") + '" aria-label="' + Hx('SayAnUpdateOnThisTask', "An update on this {task}") + '">' + esc(tk.draft.get(low(t.hashtag)) || '') + '</textarea><button class="btn small">' + Hx('SaySend', "Send") + '</button><div class="meant" data-meant data-own hidden></div>'
      + (t.private ? '<p class="hint">' + icon('lock') + ' ' + Hx('SayOnlyThePeopleWhoReadThisTaskReadItsUpdates641w', "Only the people who read this {task} read its updates.") + '</p>' : '') + '<p class="err" data-msg role="alert"></p></form>';
  }

  // The time on it: who spent how much, and every stretch, the newest first. One is put right or taken away by whoever tracked it and by whoever runs the space; one can be written by hand by whoever has the task
  function taskTime(t) {
    const entries = t.entries || [], people = new Map(), today = dayOf(new Date()), [spent, since] = taskSpent(t), hour = iso => new Date(iso).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
    for (const e of entries) { const p = people.get(e.by.handle) || { by: e.by, spent: 0, since: [] }; if (e.end) p.spent += e.seconds; else p.since.push(e.start); people.set(e.by.handle, p); }
    const local = iso => { const d = new Date(iso), p = v => String(v).padStart(2, '0'); return dayOf(d) + 'T' + p(d.getHours()) + ':' + p(d.getMinutes()); }, input = (name, says, iso) => '<label><span>' + says + '</span><input class="field" type="datetime-local" name="' + name + '" value="' + esc(local(iso)) + '" max="' + esc(local(new Date())) + '"></label>';
    const row = e => e.entry === tk.span ? '<li class="tentry"><form class="ttimeform" data-ttimefix="' + esc(e.entry) + '" data-was="' + esc(e.start + ' ' + e.end) + '">' + input('from', Hx('SayFrom', "From"), e.start) + input('to', Hx('SayTo', "To"), e.end) + '<span class="tends"><button type="button" class="btn line small" data-ttimeno>' + Hx('SayCancel', "Cancel") + '</button><button class="btn small">' + Hx('SaySave', "Save") + '</button></span><p class="err" data-msg role="alert"></p></form></li>'
      : '<li class="tentry' + (e.end ? '' : ' live') + '">' + avatar(e.by, 's') + '<span class="who"><b>' + esc(e.by.name || e.by.handle) + '</b><small class="dim">' + Hx('SayTo22du', "{} to {}", esc(stepAt(e.start)), e.end ? esc(dayOf(new Date(e.end)) === dayOf(new Date(e.start)) ? hour(e.end) : stepAt(e.end)) : Hx('SayNow3bn6', "now")) + '</small></span>' + taskClock(e.end ? e.seconds : 0, e.end ? [] : [e.start], e.mine)
        + (e.may ? '<span class="tends"><button type="button" class="ins" data-ttimeed="' + esc(e.entry) + '" aria-label="' + Hx('SayChangeThisEntry', "Change this entry") + '" title="' + Hx('SayChangeThisEntry', "Change this entry") + '">' + icon('pen') + '</button><button type="button" class="ins" data-ttimerm="' + esc(e.entry) + '" aria-label="' + Hx('SayRemoveThisEntry', "Remove this entry") + '" title="' + Hx('SayRemoveThisEntry', "Remove this entry") + '">' + icon('times') + '</button></span>' : '') + '</li>';
    return (t.stepsTime ? '<p class="hint">' + Hx('SayWithTheTasksAmongItsSteps32j8', "With the {tasks} among its {steps}: {}", (taskClock(spent + t.stepsTime.spent, [...since, ...t.stepsTime.since], false))) + '</p>' : '')
      + (people.size > 1 ? '<ul class="twho">' + [...people.values()].map(p => '<li>' + avatar(p.by, 's') + '<span>' + esc(p.by.name || p.by.handle) + '</span>' + taskClock(p.spent, p.since, false) + '</li>').join('') + '</ul>' : '')
      + (entries.length ? '<ul class="tentries">' + entries.map(row).join('') + '</ul>' : '<p class="dim">' + Hx('SayNoTimeOnThisTaskYet9gf9', "No time on this {task} yet.") + (t.may.time ? ' ' + Hx('SaySettingItToStartsYourClockAndAnyOtherStateSt7vpo', "Setting it to {} starts your clock, and any other state stops it. Or add the time by hand.", (esc(W('Working')))) : '') + '</p>')
      + (t.may.time ? '<form class="ttimeform" data-ttimeadd="' + esc(t.hashtag) + '"><label><span>' + Hx('SayDay', "Day") + '</span><input class="field" type="date" name="day" value="' + today + '" max="' + today + '"></label><label><span>' + Hx('SayFrom', "From") + '</span><input class="field" type="time" name="from"></label>'
        + '<label><span>' + Hx('SayTo', "To") + '</span><input class="field" type="time" name="to"></label><button class="btn line small">' + Hx('SayAddTime', "Add time") + '</button><p class="err" data-msg role="alert"></p></form>' : '');
  }

  // Everything that happened to it, the newest first, read as its tab is opened (apps/3897375.log.js)
  async function taskPast() {
    const tag = tk.open, r = await ask('/api/tasks/' + encodeURIComponent(tag) + '/history'); if (tk.open !== tag || !tk.cur) return;
    tk.past = (r && r.history) || []; if (tk.tab === 'history') taskTurn();
  }
  const taskLog = () => !tk.past ? '<p class="dim">' + Hx('SayReadingWhatHappened2ncz', "Reading what happened…") + '</p>' : '<ol class="thist">' + tk.past.map(h => '<li>' + avatar(h.by, 's') + '<span><b>' + esc(h.by.name || h.by.handle || Tx('SaySomeone', "Someone")) + '</b> ' + pastSays(h) + '</span><time class="dim" datetime="' + esc(h.time) + '" title="' + esc(new Date(h.time).toLocaleString()) + '">' + esc(stepAt(h.time)) + '</time></li>').join('') + '</ol>';
  // what somebody did, after their name
  function pastSays(h) {
    const b = x => '<b>' + esc(x) + '</b>', u = x => b(x.name || x.handle), step = x => '<a href="/' + esc(x.hashtag) + '">' + esc(x.title || '#' + x.hashtag) + '</a>', self = x => x.handle === h.by.handle, did = h.did || {}, all = list => list.join(', ');
    const pick = (kind, way) => (did[kind] || []).filter(x => x[way] && !x[way === 'on' ? 'off' : 'on']), given = pick('given', 'on'), off = pick('given', 'off'), value = (x, v) => b(x.unit === 'date' ? (w => w ? whenSays(w) : v)(whenOf(v)) : termSays({ value: v, unit: x.unit })), span = (a, z) => Hx('SayTo22du', "{} to {}", b(stepAt(a)), b(stepAt(z)));
    if (h.what === 'made') return given.length ? Hx('SayWroteTheTaskAndGaveItTo0ohx', "wrote the {task} and gave it to {}", all(given.map(u))) : Hx('SayWroteTheTask86o1', "wrote the {task}");
    if (h.what === 'state') return Hx('SaySetItTo31po', "set it to {}", b(W(h.state))) + (h.spent ? ' <small class="dim">' + Hx('SayOnTheClock9cct', "{} on the clock", esc(spanOf(h.spent))) + '</small>' : '');
    if (h.what === 'step') return h.state === 'Finished' ? Hx('SayChecked4pkj', "checked {}", step(h.step)) : h.state === 'Pending' && !h.was ? Hx('SayTookTheCheckOff8x68', "took the check off {}", step(h.step)) : Hx('SaySetTo0a41', "set {} to {}", step(h.step), b(W(h.state)));
    if (h.what === 'say') return Hx('SaySaidTo17qn', "said {} to {}", b(menuSay('YesOrNo', h.say)), step(h.step));
    if (h.what === 'update') return Hx('SayWrote2ijs', "wrote {}", '<a href="/' + esc(h.tag) + '">' + Hx('SayAnUpdate72i2', "an update") + '</a>');
    if (h.what === 'shelf') return h.on ? Hx('SayPutItInTheArchive57uz', "put it in the archive") : Hx('SayBroughtItBackFromTheArchive36ru', "brought it back from the archive");
    if (h.what === 'time') { const of = h.whose ? ' ' + Hx('SayOf8utm', "of {}", u(h.whose)) : '', long = b(spanOf((Date.parse(h.end) - Date.parse(h.start)) / 1000));
      return h.how === 'added' ? Hx('SayAddedByHand78a5', "added {} by hand", long) + ': ' + span(h.start, h.end) : h.how === 'stopped' ? Hx('SayStoppedTheClockAfter9vlj', "stopped the clock after {}", b(spanOf(h.spent))) : h.how === 'removed' ? Hx('SayRemoved5u96', "removed {}", long) + of + ': ' + span(h.start, h.end) : Hx('SayChangedTheTime9s20', "changed the time") + of + ': ' + Hx('SayIsNow9bao', "{} is now {}", span(h.was.start, h.was.end), span(h.start, h.end)); }
    const says = [...(given.length ? [given.every(self) ? Hx('SayTookIt9ajv', "took it") : Hx('SayGaveItTo080p', "gave it to {}", all(given.map(u)))] : []), ...(off.length ? [off.every(self) ? Hx('SayLeftIt9702', "left it") : Hx('SayTookOffIt45aw', "took {} off it", all(off.map(u)))] : []),
      ...(did.field || []).map(x => x.now && x.was ? Hx('SayChangedFromTo4kmt', "changed {} from {} to {}", u(x), value(x, x.was), value(x, x.now)) : x.now ? Hx('SaySetTo0a41', "set {} to {}", u(x), value(x, x.now)) : x.was ? Hx('SayTookAwayWhichWas4wm6', "took away {}, which was {}", u(x), value(x, x.was)) : Hx('SayChanged558q', "changed {}", u(x))),
      ...pick('space', 'on').map(x => Hx('SayPutItIn27sc', "put it in {}", u(x))), ...(pick('space', 'on').length ? [] : pick('space', 'off').map(x => Hx('SayTookItOutOf21m5', "took it out of {}", u(x)))),
      ...pick('runs', 'on').map(x => Hx('SayMadeAnAdministratorOfIt22bt', "made {} {an administrator} of it", u(x))), ...pick('runs', 'off').map(x => Hx('SayTookOffItsAdministrators7cur', "took {} off its {administrators}", u(x))),
      ...pick('reads', 'on').map(x => Hx('SayLetReadIt5ezv', "let {} read it", u(x))), ...pick('reads', 'off').map(x => Hx('SayTookOffItsReaders97q8', "took {} off its readers", u(x))),
      ...pick('step', 'on').map(x => Hx('SayAddedToTheChecklist9ji1', "added {} to the checklist", step(x))), ...pick('step', 'off').map(x => Hx('SayTookOffTheChecklist8mis', "took {} off the checklist", step(x))),
      ...pick('names', 'on').map(x => Hx('SayNamedInIt63nc', "named {} in it", u(x))), ...pick('names', 'off').map(x => Hx('SayTookOutOfItsWords8936', "took {} out of its words", u(x))),
      ...(h.title ? [Hx('SayChangedItsTitle9f2r', "changed its title")] : []), ...(h.words ? [Hx('SayChangedItsDescription3n7k', "changed its description")] : [])];
    return says.length ? all(says) : Hx('SayChangedTheTask50xk', "changed the {task}");
  }

  /* ---------- a task, changed in its window ---------- */
  // Something was changed that these pages did not change themselves: the list is read again, or the page a window stands over, and the window with it
  async function taskAfter() {
    const on = route()[0], d = $('tdlg'), at = Date.now(), r = on === 'tasks' && tk.base ? await ask('/api/tasks') : null; if (r && r.tasks) { if (tk.base.at < at) tasksTake(r, at); tasksShow(); }
    else if (['tasks', 'calendar', 'messages', 'goals'].includes(on) || document.querySelector('#main [data-rep]')) await render();      // (messages: a task taken from a conversation; the lists of Operations, over which one is opened: taskOver)
    if (tk.open && d && d.open) await taskOpen(tk.open);
  }
  const leftSay = n => (n === 1 ? Tx('SayOneOfItsStepsIsStillOpenATaskIsFinishedAfter6fup', "One of its {steps} is still open. {A task} is finished after its {steps}") : Tx('SayOfItsStepsAreStillOpenATaskIsFinishedAfterIt4wih', "{} of its {steps} are still open. {A task} is finished after its {steps}", n));
  // A step that asks something (photos, a choice, words), answered right in the checklist (the cleaner's guest review first).
  // What the step asks comes with it from the server (s.ask); what is chosen, written and sent waits here, by task and step,
  // until it is sent, so the window can be drawn again meanwhile. Sent, it is one comment on the task, and the step is checked
  // (apps/3897375.js, answer).
  const TANS = new Map();
  const tansKey = s => String(s.in || '') + ':' + String(s.hashtag).toLowerCase();
  const tansOf = key => { if (!TANS.has(key)) TANS.set(key, { files: [], picks: [], details: {}, value: '', busy: 0 }); return TANS.get(key); };
  const tansNeed = a => a.inputs.includes('file') ? Math.max(a.required ? 1 : 0, a.min || 0) : 0;
  // whether something it asks for is still missing: the server says what, and until then nothing is taken for answered
  const tansLacks = (a, st) => st.files.length < tansNeed(a) || (!!a.required && a.inputs.some(x => (x === 'single' || x === 'multi' ? !st.picks.length : x !== 'file' && !st.value.trim()))) || (a.options || []).some(o => o.required && st.picks.includes(o.hashtag) && !(st.details[o.hashtag] || '').trim());
  const tansCount = (n, need) => need > 1 ? Tx('SayOfAtLeastPhotos1xkh', "{} of at least {} photos", n, need) : need === 1 ? (n ? Tx('SaySent7mhp', "{} sent", n) : Tx('SayAPhotoOrAVideoIsNeeded', "A photo or a video is needed")) : n ? Tx('SaySent7mhp', "{} sent", n) : '';
  function askForm(s, on) {
    const a = s.ask;
    if (a.answer) return '<p class="tansd">' + icon('check') + ' ' + Hx('SayAnsweredBy372r', "Answered by {}", '<b>' + esc((a.answer.by && (a.answer.by.name || a.answer.by.handle)) || '') + '</b>') + (a.answer.comment ? ' · <a href="/' + esc(a.answer.comment) + '" target="_blank" rel="noopener">' + Hx('SaySeeTheAnswer', "See the answer") + '</a>' : '') + '</p>';
    if (on || !s.may) return '';
    const st = tansOf(tansKey(s)), need = tansNeed(a), pick = a.inputs.includes('multi') ? 'multi' : a.inputs.includes('single') ? 'single' : '', written = a.inputs.find(x => x === 'text' || x === 'number' || x === 'date' || x === 'url');
    let h = '<form class="tans" data-tans="' + esc(s.hashtag) + '" data-tanin="' + esc(s.in) + '" data-need="' + need + '" novalidate>';
    if (a.inputs.includes('file')) h += '<div class="tansfiles"><label class="btn ghost small">' + icon('image') + ' ' + Hx('SayAddPhotos', "Add photos") + '<input type="file" accept="image/*,video/*" multiple hidden data-tansfile></label>'
      + ' <span class="dim" data-tanscount>' + esc(tansCount(st.files.length, need)) + '</span><div class="tansthumbs">' + st.files.map(f => f.url ? '<img src="' + esc(f.url) + '" alt="">' : '<span class="tansfile">' + icon('image') + '</span>').join('') + '</div></div>';
    if (pick && a.options && a.options.length) h += '<div class="tansopts" role="' + (pick === 'multi' ? 'group' : 'radiogroup') + '">' + a.options.map(o => { const p = st.picks.includes(o.hashtag);
      return '<label class="tansopt"><input type="' + (pick === 'multi' ? 'checkbox' : 'radio') + '" name="tans_' + esc(s.hashtag) + '" value="' + esc(o.hashtag) + '" data-tanspick' + (p ? ' checked' : '') + '><span>' + esc(o.title) + '</span></label>'
        + (o.details ? '<textarea class="tansdet" rows="2" data-tansdet="' + esc(o.hashtag) + '" placeholder="' + esc(o.required ? Tx('SayWhatHappenedWriteItHereNeeded1i0w', "What happened? Write it here (needed)") : Tx('SayWhatHappened7tcf', "What happened?")) + '"' + (p ? '' : ' hidden') + '>' + esc(st.details[o.hashtag] || '') + '</textarea>' : ''); }).join('') + '</div>'
      + (pick === 'multi' && !a.required ? '<p class="hint">' + Hx('SayNothingToReportSendItWithNoneChecked6vym', "Nothing to report? Send it with none checked.") + '</p>' : '');
    if (written) h += written === 'text' ? '<textarea class="tansval" rows="3" data-tansval>' + esc(st.value) + '</textarea>' : '<input class="tansval"' + (written === 'url' ? webBox() : ' type="' + (written === 'number' ? 'number' : 'date') + '"') + ' data-tansval value="' + esc(st.value) + '">';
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
    const most = Number(decides('PhotosAtAStepOfATask')), all = [...e.target.files], list = all.slice(0, Math.max(0, most - st.files.length)); e.target.value = '';
    st.busy++;
    try {
    for (let i = 0; i < list.length; i++) {
      const file = list[i], video = /^video\//.test(file.type);
      if (!lim || !/^(image|video)\//.test(file.type)) { err.textContent = Tx('SayThatIsNotAPhotoOrAVideo', "That is not a photo or a video"); continue; }
      count.textContent = Tx('SaySendingOf4q4y', "Sending {} of {}…", i + 1, list.length);
      const blob = video ? file : await smaller(file);
      if (blob.size > (video ? lim.video : lim.photo)) { err.textContent = Tx('SayThatFileIsTooLargeUpTo1uv5', "That file is too large: up to {}", sizeOf(video ? lim.video : lim.photo)); continue; }
      const r = await sendFile(blob, part => { count.textContent = Tx('SaySendingOf772h', "Sending {} of {}: {}%", i + 1, list.length, Math.round(part * 100)); }, !!(tk.cur && tk.cur.private));      // (a photo of a task a few read is kept for them alone: page/media.js)
      if (!r || !r.ok) { err.textContent = (r && r.error) || Tx('SayThatDidNotWorkTryAgain4st2', "That did not work. Try again"); continue; }
      const url = video ? '' : URL.createObjectURL(blob);
      st.files.push({ handle: r.handle, url });
      if (thumbs && thumbs.isConnected) thumbs.insertAdjacentHTML('beforeend', url ? '<img src="' + esc(url) + '" alt="">' : '<span class="tansfile">' + icon('image') + '</span>');
    }
    if (all.length > list.length) { err.classList.remove('soon'); err.textContent = Tx('SayNotTakenAnAnswerHoldsPhotosAndVideosAtTheMos74au', "{} not taken: an answer holds {} photos and videos at the most", n(all.length - list.length), n(most)); }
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
    const details = {}; for (const h of st.picks) if (st.details[h]) details[h] = st.details[h]; err.textContent = ''; err.classList.remove('soon');
    const say = why => { const at = document.querySelector('#tdlg form.tans[data-tans="' + CSS.escape(f.dataset.tans) + '"] [data-tanserr]'); if (at) at.textContent = why; else toast(why); }, s = tk.cur && (tk.cur.steps || []).find(x => tansKey(x) === key), whole = !!s && !tansLacks(s.ask, st); if (whole) toast(Tx('SaySentAndTheStepIsChecked2rn7', "Sent, and the {step} is checked")); else btn.disabled = true;
    if (await taskAnswer(f.dataset.tanin, f.dataset.tans, { files: st.files.map(x => x.handle), picks: st.picks, details, value: st.value }, say, whole)) { for (const x of st.files) if (x.url) URL.revokeObjectURL(x.url); TANS.delete(key); } btn.disabled = false;
  });
  const stepCalled = h => { const c = tk.cur, s = c && (low(c.hashtag) === low(h) ? c : (c.steps || []).find(x => low(x.hashtag) === low(h))); return s && s.title ? s.title : '#' + h; };
  /* A line of the checklist checked, or its check taken off: Finished or Pending, nothing between. A press anywhere on the line does it, but on a web address, a photo or a video, which do what they do. What is above the
     line follows it, and the time beside it is that of the press until the next reading says the one Mench recorded (stepDo, 3897375.page.atonce.js). The window does not move by it: the line stays under the finger */
  document.addEventListener('click', e => {
    const li = e.target.closest && e.target.closest('#tdlg li.tck[data-tck]'); if (!li) return;
    const box = li.querySelector('.tckbox'), t = tk.cur; if (!box || box.disabled || !t) return;
    if (e.target !== box) {
      if (e.target.closest('a, button, video, audio, input, select, textarea, figure')) return;
      if (window.getSelection && String(window.getSelection()).length) return;      // words being selected, to copy
    }
    const state = li.classList.contains('on') ? 'Pending' : 'Finished', { tck, tin = '', tsub } = li.dataset; tk.at = { tck, tin }; stepDo({ tag: tck, tin, sub: !!tsub, state });      // (the window stays where it is: taskDraw)
  });
  // A yes or a no, or what was said taken back with a press on it again
  document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('#tdlg [data-tsay], #tdlg [data-tonly]'), t = tk.cur; if (!b || !t) return; const { tsay, tof, tin } = b.dataset;
    if (!tof) { tk.only = !!b.dataset.tonly; tk.now.clear(); return heldIn($('tdlg'), taskTurn); }
    const s = t.steps.find(x => low(x.hashtag) === low(tof) && (!tin || low(x.in) === low(tin))); if (!s) return; tk.now.add(tansKey(s)); stepDo({ tag: tof, tin, sub: !!s.task, say: (s.said || '') === tsay ? '' : tsay });
  });
  /* A task is finished: ribbons, shot up from both lower corners, turn as they fall for three seconds. None for whoever asks for less motion. In the top layer, so that they fly over an open window too */
  function ribbons() {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const c = document.createElement('canvas'), x = c.getContext('2d'), w = innerWidth, h = innerHeight, dpr = Math.min(2, window.devicePixelRatio || 1), css = getComputedStyle(document.documentElement), colors = ['--yellow', '--green', '--sky', '--orange', '--red', '--blue'].map(v => css.getPropertyValue(v).trim()).filter(Boolean), any = (a, b) => a + Math.random() * (b - a);
    c.className = 'ribbons'; c.width = w * dpr; c.height = h * dpr; c.setAttribute('aria-hidden', 'true'); document.body.appendChild(c); if (c.showPopover) { c.popover = 'manual'; c.showPopover(); } x.scale(dpr, dpr); x.lineCap = 'round';
    const up = Math.sqrt(h) * 0.95, all = Array.from({ length: Math.round(Math.min(150, 60 + w / 14)) }, (_, i) => { const left = i % 2, turn = any(0.18, 1.15); return { x: left ? -8 : w + 8, y: h + 6, vx: (left ? 1 : -1) * Math.cos(turn) * up * any(0.35, 0.95) * Math.min(1, w / 900 + 0.35), vy: -Math.sin(turn + 0.35) * up * any(0.6, 1.05), long: any(16, 44), wide: any(4, 8), roll: any(0, 6), spin: any(0.12, 0.3), sway: any(0.6, 1.8), color: colors[i % colors.length] }; });
    let from = 0, was = 0; const draw = now => {
      from = from || now; const age = now - from, k = Math.min(3, (now - (was || now)) / 16.7); was = now; x.clearRect(0, 0, w, h); x.globalAlpha = Math.max(0, Math.min(1, (3200 - age) / 700));
      for (const p of all) { p.vx *= Math.pow(0.975, k); p.vy = p.vy * Math.pow(0.98, k) + 0.42 * k; p.x += (p.vx + Math.sin(p.roll) * p.sway) * k; p.y += p.vy * k; p.roll += p.spin * k;
        x.strokeStyle = p.color; x.lineWidth = Math.max(1, Math.abs(Math.cos(p.roll)) * p.wide); x.beginPath(); for (let s = 0; s <= 6; s++) { const px = p.x + Math.sin(p.roll + s * 0.9) * p.wide * 0.9, py = p.y + (s / 6 - 0.5) * p.long; if (s) x.lineTo(px, py); else x.moveTo(px, py); } x.stroke(); }
      if (age < 3200) requestAnimationFrame(draw); else c.remove();
    }; requestAnimationFrame(draw);
  }
  // Leaving a task is asked once more: where nobody else has it, its space is told that it waits for somebody (apps/3541686.actions.js)
  async function taskLeave(tag) {
    const t = taskOf(tag), last = !!t && t.people.length === 1;
    if (!(await sure(Tx('SayLeaveThisTask8s3t', "Leave this {task}?"), Tx('SayLeave', "Leave"), !last ? '' : t.space ? Tx('SayNobodyElseHasItEveryoneInIsToldInMessagesSoT35iv', "Nobody else has it. Everyone in {} is told in {Messages}, so that somebody can take it.", t.space.name) : Tx('SayNobodyElseHasItWhoeverWroteItIsToldInMessage4q9j', "Nobody else has it. Whoever wrote it is told in {Messages}.")))) return false;
    return taskGive(tag, 'leave');
  }
  // One a stranger gave the reader: with a yes whoever wrote it is let in, as with a message of theirs (apps/3541686.own.js), and with a no the reader is taken off it
  async function taskSay(tag, yes) {
    const t = taskOf(tag); if (!t) return; if (yes) return taskLetIn(tag, t.author.handle);
    if (await sure(Tx('SayDeclineThisTask9sm6', "Decline this {task}?"), Tx('SayDecline', "Decline"), Tx('SayYouAreTakenOffItWhoeverWroteItIsToldInMessag5wza', "You are taken off it. Whoever wrote it is told in {Messages}."))) return taskGive(tag, 'leave');
  }
  // One clock at a time. A member whose clock runs on another task chooses: move over to this one (the other goes back
  // to Pending), or stay on the other and leave this one as it was.
  function taskBusy(busy) {
    return new Promise(done => {
      const other = taskOf(busy.hashtag), name = other && other.title ? other.title : '#' + busy.hashtag, d = document.createElement('dialog');
      d.className = 'sheet tbusy'; d.setAttribute('aria-label', Tx('SayYourClockIsAlreadyRunning', "Your clock is already running"));
      d.innerHTML = '<p class="q">' + Hx('SayYourClockIsAlreadyRunning', "Your clock is already running") + '</p><p class="dim">' + Hx('SayYouAreOnForNowTimeIsTrackedOnOneTaskAtATime8wuc', "You are on {}, for {} now. Time is tracked on one {task} at a time.", '<b>' + esc(name) + '</b>', (esc(spanOf((Date.now() - Date.parse(busy.since)) / 1000)))) + '</p>'
        + '<div class="col"><button type="button" class="btn" data-tyes>' + Hx('SaySwitchToThisOneAndSetThatOneBackTo4cdo', "Switch to this one, and set that one back to {}", (esc(W('Pending')))) + '</button><button type="button" class="btn line" data-tno>' + Hx('SayStayOnThatOneAndDoNotStartThisOne5jav', "Stay on that one, and do not start this one") + '</button></div>';
      let said = false; const end = yes => { if (said) return; said = true; d.close(); d.remove(); done(yes); };
      d.addEventListener('click', e => { if (e.target === d || e.target.closest('[data-tno]')) end(false); else if (e.target.closest('[data-tyes]')) end(true); });
      d.addEventListener('cancel', e => { e.preventDefault(); end(false); });
      document.body.appendChild(d); d.showModal(); d.querySelector('[data-tno]').focus();
    });
  }
