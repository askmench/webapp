  /* Operations: what its tabs have in common, whatever is reported in them (apps/7938657.page.js, and the apps with code of their own: Log Expense, Inventory, Payroll).
       the window of a new report     reportOpen(key, home), or any button with data-report="<key>" and, where the home is known, data-home='{"h": …, "t": …}': on the tab itself, and in a task about a home, such as its
                                      cleaning, which stays open behind it. A link to a tab with ?p=<the nickname of a home> opens it with that home picked. It closes once the report is sent
       the list of a tab              how many are pending and how many are done, side by side (repBar), and those that are pending; the ones that are done where that is pressed (?done=1). A line opens the task it is, over
                                      the list, where whoever wrote it sees who has it and what was done (repList, sapList) */
  const repDone = () => new URLSearchParams(location.search).get('done') === '1';
  const repNew = (key, label) => '<button type="button" class="btn small" data-report="' + esc(key) + '">' + icon('plus') + ' ' + esc(label) + '</button>';
  function repBar(key, { pending, settled }, add, where = appOn(key)) {      // (`where`: its address, where that is not the app's own)
    const done = repDone(), way = (on, to, html) => '<a data-keep' + (on ? ' aria-current="page"' : '') + ' href="' + esc(where + (to ? (where.includes('?') ? '&' : '?') + 'done=1' : '')) + '">' + html + '</a>';
    return (pending || settled || done ? '<span class="repsum" role="group" aria-label="' + esc(W('Operations')) + '">' + way(!done, '', Hx('SayPending8rwv', "{} pending", '<b>' + n(pending || 0) + '</b>')) + (settled || done ? way(done, 1, Hx('SayDone5do7', "{} done", '<b>' + n(settled || 0) + '</b>')) : '') + '</span>' : '') + add;
  }
  // `none`: what is said where nothing is pending, its title and a line under it
  const repList = (s, none = [Tx('SayNoneIsPending', "None is pending"), Tx('SayWhatIsReportedHereStandsInThisListUntilSomeb9pfv', "What is reported here stands in this list until somebody has seen to it.")]) => '<div id="saplist" data-rep>' + (s.rows.length ? sapList(s) : repDone() ? empty(Tx('SayNoneIsDoneYet', "None is done yet"), '') : empty(...none)) + '</div>';
  // a list whose lines a page makes itself: `menu`: the menu its columns are, `how`: how each is read, by its key, `cells`: what a line says at each. What can be done about a line (`does`) has a column only where there is something to do
  function repRows(key, menu, how, rows, cells) {
    const s = sapOf(key), lines = rows.map(r => ({ r, c: cells(r) })), columns = menuChoices(menu).map(e => ({ key: e.key, name: e.name, how: how[e.key] || 'said' })).filter(x => x.how !== 'does' || lines.some(({ c }) => c[x.key]));
    return Object.assign(s, { data: { ...(s.data || {}), columns }, more: 0, rows: lines.map(({ r, c }) => ({ hashtag: r.hashtag || r.task, task: !c.href, href: c.href, title: c.title || '', cells: columns.map(x => c[x.key] || null) })) });
  }
  const repState = key => ({ t: W(key), s: key }), repChip = c => '<span class="repst s-' + esc(low(c.s)) + '">' + esc(c.t) + '</span>';      // how one stands, by the handle its state was born with

  /* ---------- the windows ---------- */
  const reportOpen = windowOnce(async (key, home = null, many = null) => key === 'expenses' ? late('exOpen', home) : key === 'inventory' ? late('ckOpen', home) : key === 'payroll' ? late('pyOpen') : sapOpen(key, home, many));
  let repWas = '';
  const repNamed = (key, can) => { const p = new URLSearchParams(location.search).get('p') || ''; if (!p || !can || repWas === key + p) return; repWas = key + p; ready = () => reportOpen(key, { h: p }); };      // (once: not again as the page is drawn again)
  // the foot of a window, which stays in sight however long its form is: what is missing, what was filled in, and its two buttons
  const repEnd = (label, said = '') => '<div class="repend"><p class="err" role="alert" hidden></p><div class="dlgbtns"><span class="repsaid" role="status">' + said + '</span><button type="button" class="btn line" data-close>' + Hx('SayCancel', "Cancel") + '</button><button type="submit" class="btn">' + icon('check') + ' ' + label + '</button></div></div>';
  // while one is on its way its button rests; `waits`: it goes as soon as the photos are there
  function repBusy(form) {
    const b = form.querySelector('button[type=submit]'), at = form.querySelector('.repsaid'), was = at ? at.innerHTML : ''; b.disabled = true; sayIn(form, '');
    return Object.assign(() => { b.disabled = false; if (at) at.innerHTML = was; form.closest('dialog').dataset.dirty = '1'; }, { waits: () => { if (at) at.innerHTML = Hx('SayItGoesAsSoonAsThePhotosAreThere', "It goes as soon as the photos are there"); } });
  }
  // one was sent: its window closes, what it was opened over stays, and the list behind it is read again
  function repSent(form, says, tag) {
    const d = form.closest('dialog'), u = new URLSearchParams(location.search); d.dataset.dirty = ''; d.close(); toast(says, '/' + tag, Tx('SayOpenIt', "Open it"));
    if (u.has('p')) { u.delete('p'); history.replaceState(null, '', location.pathname + (u.toString() ? '?' + u : '')); } if (document.querySelector('#main [data-rep]')) render();
  }
  document.addEventListener('click', e => {
    if (!e.target.closest || e.metaKey || e.ctrlKey || e.shiftKey) return; const b = e.target.closest('[data-report]'), t = e.target.closest('[data-reptask]'); if (!b && !t) return; e.preventDefault(); e.stopPropagation();
    if (t) late('taskOver', t.dataset.reptask); else reportOpen(b.dataset.report, b.dataset.home ? JSON.parse(b.dataset.home) : null, b.dataset.many ? JSON.parse(b.dataset.many) : null);
  }, true);
