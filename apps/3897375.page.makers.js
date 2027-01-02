  // https://mench.com/@3897375 Tasks
  /* ---------- what makes tasks by itself, and where its tasks go (apps/3897375.makers.js) ----------
     A window that whoever runs a space opens from the gear beside New task. It is read for one of their spaces: the one Tasks is narrowed to, else that of the site, else the first they run;
     another is chosen at its top. It has a line for each thing that makes tasks nobody typed, with what Mench says of it. One that asks where its tasks go has a choice of that space and
     those under it: what is chosen stands at once, holds in that space and in every space under it from then on, and a press on it takes it back. Where it says nothing, a line says what a space above it says.
     The others say it themselves, and lead to their page. One that a loop does and that nobody turned on yet opens a new loop with its words in place, once an hour */
  const makersSpaces = (list, at) => list.map(w => '<option value="' + esc(w.h) + '"' + (w.h === at ? ' selected' : '') + '>' + '\u00a0\u00a0'.repeat(w.level) + esc(w.t) + '</option>').join('');
  const makersDrawn = r => (r.spaces.length > 1 ? '<label class="tmin"><span>' + Hx('SayTheTasksMadeIn', "The {tasks} made in") + '</span><select class="field" data-tmakerin aria-label="' + Hx('SayTheTasksMadeIn', "The {tasks} made in") + '">' + makersSpaces(r.spaces, r.in.h) + '</select></label>' : '')
    + '<p class="dim">' + Hx('SayWhatIsChosenHereHoldsInAndInEverySpaceUnderI5cb4', "What is chosen here holds in {} and in every {space} under it. Where nothing is chosen, {a task} goes where what made it says.", esc(r.in.t)) + '</p>'
    + '<ul data-tmakersin="' + esc(r.in.h) + '">' + r.makers.map(m => '<li data-tmaker="' + esc(m.h) + '"><div class="tmwho">' + avatar({ cover: m.cover, name: m.t }, 's') + '<span><a href="/@' + esc(m.h) + '"><b>' + esc(m.t) + '</b></a>' + (m.says ? '<small>' + esc(m.says) + '</small>' : '') + '</span></div>'
    + (m.asks ? '<div class="tmto">' + (m.to ? '<button type="button" class="btn line small" data-tmakerback title="' + Hx('SayTakeItBack', "Take it back") + '">' + esc(m.to.t) + ' ' + icon('xmark') + '</button>' : '')
      + '<select class="field" data-tmakerto aria-label="' + Hx('SaySendItsTasksTo', "Send its {tasks} to") + '"><option value="">' + Hx('SaySendItsTasksTo2u6d', "Send its {tasks} to…") + '</option>' + makersSpaces(r.under, '') + '</select>'
      + (m.above ? '<small class="dim">' + Hx('SayAsSays17kx', "As {} says: {}", esc(m.above.by), esc(m.above.t)) + '</small>' : '') + '</div>'
      : '<small class="dim">' + Hx('SayItSaysItselfWhereItsTasksGo', "It says itself where its {tasks} go") + '</small>' + (!m.loop ? '' : m.loop.h ? '<small>' + Hx('SayTurnedOn6z1o', "Turned on: {}", '<a class="u" href="/' + esc(m.loop.h) + '">#' + esc(m.loop.h) + '</a>') + '</small>' : '<div class="tmto"><button type="button" class="btn line small" data-tmakerloop="' + esc(m.loop.space) + '">' + icon('play') + ' ' + Hx('SayTurnItOn', "Turn it on") + '</button></div>')) + '</li>').join('') + '</ul>';
  const makersNot = r => toast((r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"));
  let makersHad = null;      // the window as it stands: what the server last gave, with what was chosen in it since
  const makersPut = r => { const box = document.querySelector('#dlg .tmakers'); makersHad = r; if (box) box.innerHTML = makersDrawn(r); };
  const makersShown = r => (r && r.ok ? makersPut(r) : makersNot(r));
  const taskMakers = windowOnce(async () => {
    const r = await ask('/api/tasks?makers=' + (tk.ws ? plainly(tk.ws) : 1)); if (!r || !r.ok) return makersNot(r);
    dialog(Tx('SayWhereTasksGoThatNobodyTyped', "Where {tasks} go that nobody typed"), icon('gear'), '<div class="tmakers"></div>' + dlgEnd()); dlgApp('tasks'); makersPut(r);
  });
  // What is chosen or taken back stands in the window at once, and the server is told behind it (atOnce, page/atonce.js). What it answers is the window from then on: what a space above says shows
  // with that. What it refuses is put back, where the window still stands as it was left. `to`: { h, t } of the space chosen, or nothing for what is taken back
  const makersSay = (maker, to) => { const was = makersHad; if (!was) return; const now = { ...was, makers: was.makers.map(m => (m.h === maker ? { ...m, to: to || undefined, above: undefined } : m)) };
    atOnce({ on: 'tasks/makers/' + was.in.h + '/' + maker, part: 'to', show: is => { if (is) makersPut(now); else if (makersHad === now) makersPut(was); }, to: '/api/tasks/makers', body: { in: was.in.h, maker, space: to ? to.h : undefined }, yes: r => { if (makersHad === now) makersPut(r); } }); };
  // the gear, for whoever runs a space
  const makersCog = () => (((tk.data && tk.data.spaces) || []).some(w => w.runs) ? '<button type="button" class="btn line small tcog" data-tmakers title="' + Hx('SayWhereTasksGoThatNobodyTyped', "Where {tasks} go that nobody typed") + '" aria-label="' + Hx('SayWhereTasksGoThatNobodyTyped', "Where {tasks} go that nobody typed") + '">' + icon('gear') + '</button>' : '');
  document.addEventListener('change', async e => {
    const s = e.target.matches && e.target.matches('#dlg .tmakers select') ? e.target : null; if (!s || !s.value) return;
    if (s.matches('[data-tmakerin]')) return makersShown(await ask('/api/tasks?makers=' + plainly(s.value)));
    if (s.matches('[data-tmakerto]')) makersSay(s.closest('[data-tmaker]').dataset.tmaker, { h: s.value, t: s.options[s.selectedIndex].textContent.trim() });
  });
  document.addEventListener('click', async e => {
    if (e.target.closest && e.target.closest('[data-tmakers]')) { e.preventDefault(); return void taskMakers(); }
    const on = e.target.closest && e.target.closest('#dlg [data-tmakerloop]'); if (on) { e.preventDefault(); const to = on.dataset.tmakerloop; return void late('loopAdd', { says: Tx('SayMakeATaskOfEachEmailThatWantsSomethingDone', "Make {a task} of each email that wants something done"), how: 'hourly', at: '00:07', lines: ['@' + on.closest('[data-tmaker]').dataset.tmaker, '+@' + ME.handle, ';@' + (to || ME.handle)] }); }
    const b = e.target.closest && e.target.closest('#dlg [data-tmakerback]'); if (!b) return; e.preventDefault();
    if (await sure(Tx('SayTakeThisBack2bxq', "Take this back?"), Tx('SayTakeItBack', "Take it back"), Tx('SayItsTasksThenGoWhereTheSpaceAboveSaysOrWhereI5cmn', "Its {tasks} then go where the {space} above says, or where it says itself."))) makersSay(b.closest('[data-tmaker]').dataset.tmaker, null);
  });
