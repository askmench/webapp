  // https://mench.com/@3897375 Tasks
  /* ---------- what makes tasks by itself, and where its tasks go (apps/3897375.makers.js) ----------
     A window that whoever runs a space opens from the gear beside New task. It has a line for each thing that makes tasks nobody typed, with what Mench says of it. One that asks where its
     tasks go has a choice of the reader's spaces: what is chosen holds for their company from then on, and a press on it takes it back. The others say it themselves, and lead to their page */
  const makersDrawn = r => '<p class="dim">' + Hx('SayWhereNothingIsChosenATaskGoesWhereWhatMadeIt6ifu', "Where nothing is chosen, {a task} goes where what made it says.") + '</p><ul>' + r.makers.map(m => '<li data-tmaker="' + esc(m.h) + '"><div class="tmwho">' + avatar({ cover: m.cover, name: m.t }, 's') + '<span><a href="/@' + esc(m.h) + '"><b>' + esc(m.t) + '</b></a>' + (m.says ? '<small>' + esc(m.says) + '</small>' : '') + '</span></div>'
    + (m.asks ? '<div class="tmto">' + m.to.map(x => '<button type="button" class="btn line small" data-tmakerback="' + esc(x.h) + '" title="' + Hx('SayTakeItBack', "Take it back") + '">' + esc(x.t) + ' ' + icon('xmark') + '</button>').join('')
      + '<select class="field" data-tmakerto aria-label="' + Hx('SaySendItsTasksTo', "Send its {tasks} to") + '"><option value="">' + Hx('SaySendItsTasksTo2u6d', "Send its {tasks} to…") + '</option>' + r.spaces.map(w => '<option value="' + esc(w.h) + '">' + '\u00a0\u00a0'.repeat(w.level) + esc(w.t) + '</option>').join('') + '</select></div>'
      : '<small class="dim">' + Hx('SayItSaysItselfWhereItsTasksGo', "It says itself where its {tasks} go") + '</small>') + '</li>').join('') + '</ul>';
  const taskMakers = windowOnce(async () => {
    const r = await ask('/api/tasks?makers=1'); if (!r || !r.ok) return toast((r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"));
    dialog(Tx('SayWhereTasksGoThatNobodyTyped', "Where {tasks} go that nobody typed"), icon('gear'), '<div class="tmakers">' + makersDrawn(r) + '</div>' + dlgEnd()); dlgApp('tasks');
  });
  // What was chosen or taken back is told, and the window is drawn as the server has it then
  const makersSay = async body => { const r = await post('/api/tasks/makers', body).catch(() => null), box = document.querySelector('#dlg .tmakers'); if (!r || !r.ok) return toast((r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again")); if (box) box.innerHTML = makersDrawn(r); };
  // the gear, for whoever runs a space
  const makersCog = () => (((tk.data && tk.data.spaces) || []).some(w => w.runs) ? '<button type="button" class="btn line small tcog" data-tmakers title="' + Hx('SayWhereTasksGoThatNobodyTyped', "Where {tasks} go that nobody typed") + '" aria-label="' + Hx('SayWhereTasksGoThatNobodyTyped', "Where {tasks} go that nobody typed") + '">' + icon('gear') + '</button>' : '');
  document.addEventListener('change', e => { const s = e.target.matches && e.target.matches('#dlg [data-tmakerto]') ? e.target : null; if (s && s.value) makersSay({ maker: s.closest('[data-tmaker]').dataset.tmaker, space: s.value }); });
  document.addEventListener('click', async e => {
    if (e.target.closest && e.target.closest('[data-tmakers]')) { e.preventDefault(); return void taskMakers(); }
    const b = e.target.closest && e.target.closest('#dlg [data-tmakerback]'); if (!b) return; e.preventDefault();
    if (await sure(Tx('SayTakeThisBack2bxq', "Take this back?"), Tx('SayTakeItBack', "Take it back"), Tx('SayItsTasksThenGoWhereItSaysItselfAgain9nvl', "Its {tasks} then go where it says itself again."))) makersSay({ maker: b.closest('[data-tmaker]').dataset.tmaker, from: b.dataset.tmakerback });
  });
