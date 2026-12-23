  /* Teams: put where they go by hand (Shervin, 22 December 2026, 1:28 pm: "Drop a team onto another to put it under it, up to five
     levels deep ... Sorting teams among themselves, not only nesting them ... Moving several teams at once, and undoing a move").

     Carried with a mouse from anywhere on its line, with a finger by its grip, so the list still scrolls under a finger anywhere else.
     Let go on a team, it goes under it; between two, it stands there; on the strip at the foot, at the top. A folded team opens
     while something is held over it. Where it may not go, nothing is marked and nothing happens. A line that is chosen takes the
     other chosen ones with it. Without carrying: "Move under", from its menu, from its grip or from the bar of the chosen ones;
     and the arrow keys on its grip: up and down among the teams it stands with, right under the one before it, left out again. */
  let teamsHeld = null, teamsQuiet = 0;
  // the chosen teams this member may move, in the order of the list; one under another chosen one goes along with it
  const teamsPicked = () => teamsList().filter(w => ws.sel.has(w.id) && teamsMoves(w) && !teamsAway(w) && !teamsAbove(w).some(x => ws.sel.has(x.id)));
  const teamsCarried = li => { const w = li && teamsBy(li.dataset.wsid); return !w ? [] : ws.sel.has(w.id) ? teamsPicked() : [w]; };

  /* What is under the pointer takes them where: { to, before, li, how: 'on' (under that team), 'before' or 'after' (beside it), 'top' }.
     The upper and the lower quarter of a line stand for the place beside it, the middle for the team itself; where one of the
     two is not allowed, the other has the whole line. Under an unfolded team, "after" is the first place under it; below the
     whole list, the last place at the top */
  function teamsSpot(x, y) {
    const el = document.elementFromPoint(x, y), all = teamsHeld.list, li = el && el.closest && el.closest('.wstree > [data-wsid]'), w = li && teamsBy(li.dataset.wsid);
    const spot = (to, before, how, deep) => { while (before && all.includes(before)) before = teamsNext(before); return all.every(h => teamsSits(h, to)) ? { to, before, how, li, deep } : null; };
    if (el && el.closest && el.closest('[data-wstop]')) return spot(null, null, 'top', 0);
    if (!w) { const end = [...document.querySelectorAll('.wstree > [data-wsid]')].filter(k => !k.hidden).pop(), b = end && end.getBoundingClientRect(), s = b && y >= b.bottom && y < b.bottom + 150 && x > b.left && x < b.right && spot(null, null, 'after', 0); return s ? { ...s, li: end } : null; }
    if (all.some(h => h === w || teamsAbove(w).includes(h))) return null;
    const r = li.firstElementChild.getBoundingClientRect(), f = (y - r.top) / r.height, up = teamsBy(w.under), first = teamsShut().has(w.id) ? null : teamsList().find(k => k.under === w.id && !k.archived);
    const on = spot(w, null, 'on', 0), near = spot(up, w, 'before', w.depth), next = first ? spot(w, first, 'after', w.depth + 1) : spot(up, teamsNext(w), 'after', w.depth), cut = on ? .27 : .5;
    return (f < cut && near) || (f > 1 - cut && next) || on || (f < .5 ? near || next : next || near) || { li, how: 'no' };
  }
  function teamsMark(s) {                                    // where they would go, shown
    const g = teamsHeld; document.querySelectorAll('.wstree .wsdrop, .wstree .wsno').forEach(k => k.classList.remove('wsdrop', 'wsno'));
    g.spot = s && s.how !== 'no' ? s : null; const top = document.querySelector('[data-wstop]'); if (top) top.classList.toggle('wsdrop', !!s && s.how === 'top');
    if (s && s.li && (s.how === 'on' || s.how === 'no')) s.li.classList.add(s.how === 'on' ? 'wsdrop' : 'wsno');
    const beside = g.spot && (s.how === 'before' || s.how === 'after'); g.mark.hidden = !beside; if (!beside) return;
    const r = s.li.firstElementChild.getBoundingClientRect(), step = parseFloat(getComputedStyle(s.li).getPropertyValue('--step')) || 22, left = r.left + 14 + s.deep * step;
    Object.assign(g.mark.style, { top: (s.how === 'before' ? r.top : r.bottom) - 1.5 + 'px', left: left + 'px', width: Math.max(40, r.right - left) + 'px' });
  }
  // while something is carried: the page moves under it near the edges of the window, and a folded team it rests on opens
  function teamsRun() {
    const g = teamsHeld; if (!g || !g.on) return; const step = g.y < 70 ? -9 : g.y > innerHeight - 60 ? 9 : 0, over = g.spot && g.spot.how === 'on' ? Number(g.spot.li.dataset.wsid) : 0;
    if (step) { let box = document.querySelector('.wstree'); while (box && box !== document.body && !(box.scrollHeight > box.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(box).overflowY))) box = box.parentNode; (box && box !== document.body ? box : document.scrollingElement).scrollTop += step; }
    if (over !== g.over) { g.over = over; g.since = Date.now(); } else if (over && teamsShut().has(over) && Date.now() - g.since > 650) { teamsFold(over, false); teamsDraw(); }
    teamsMark(teamsSpot(g.x, g.y)); g.raf = requestAnimationFrame(teamsRun); }
  function teamsEnd() {
    const g = teamsHeld; teamsHeld = null; if (!g) return null; cancelAnimationFrame(g.raf); if (!g.on) return g;
    teamsQuiet = Date.now(); g.tag.remove(); g.mark.remove(); g.strip.remove(); document.body.classList.remove('wscarry');
    document.querySelectorAll('.wsheld, .wstree .wsdrop, .wstree .wsno').forEach(x => x.classList.remove('wsheld', 'wsdrop', 'wsno')); teamsDraw(); return g; }
  document.addEventListener('pointerdown', e => {
    if (teamsHeld || !e.target.closest || (e.pointerType === 'mouse' && e.button !== 0)) return;
    const line = e.target.closest('.wstree > .wsmine > .wsl1'), grip = e.target.closest('[data-wsgrip]'); if (!line) return;
    if (!grip && (e.pointerType !== 'mouse' || e.target.closest('input, a:not(.tsgo), .wsdos, .wstw, .tdots'))) return;      // (.tsgo: the line itself, beside the tasks)
    const li = line.parentNode, list = teamsCarried(li); if (!list.length) return;
    if (grip && grip.hasPointerCapture && grip.hasPointerCapture(e.pointerId)) grip.releasePointerCapture(e.pointerId);
    teamsHeld = { li, list, id: e.pointerId, x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, on: false, spot: null, over: 0, since: 0, raf: 0 };
  });
  document.addEventListener('pointermove', e => {
    const g = teamsHeld; if (!g || e.pointerId !== g.id) return;
    if (e.pointerType === 'mouse' && !(e.buttons & 1)) return void teamsEnd();      // let go outside the window
    g.x = e.clientX; g.y = e.clientY;
    if (!g.on) {
      if (Math.hypot(g.x - g.x0, g.y - g.y0) < 5) return; if (!g.li.isConnected) return void teamsEnd();
      const made = (cls, text = '') => { const x = document.createElement('div'); x.className = cls; x.textContent = text; document.body.appendChild(x); return x; };
      g.on = true; g.tag = made('wstag', g.list.length === 1 ? g.list[0].name : Tx('SayTeams5qh1', "{} teams", n(g.list.length))); g.mark = made('wsmark'); g.mark.hidden = true;
      g.strip = made('wstop', Tx('SayDropHereToPutItAtTheTop', "Drop here to put it at the top")); g.strip.dataset.wstop = ''; g.strip.hidden = !g.list.some(w => w.under) || !g.list.every(w => teamsSits(w, null));
      for (const w of g.list) { const li = document.querySelector('.wstree > [data-wsid="' + w.id + '"]'); if (li) li.classList.add('wsheld'); }
      document.body.classList.add('wscarry'); const sel = getSelection(); if (sel) sel.removeAllRanges(); taskMenuClose(); teamsRun(); }
    e.preventDefault(); g.tag.style.transform = 'translate(' + (g.x + 12) + 'px,' + (g.y + 10) + 'px)';
  }, { passive: false });
  document.addEventListener('pointerup', e => { const g = teamsHeld; if (!g || e.pointerId !== g.id) return; if (g.on) { g.x = e.clientX; g.y = e.clientY; teamsMark(teamsSpot(g.x, g.y)); } teamsEnd(); if (g.on && g.spot) { const s = g.spot; teamsGo(g.list.map(w => ({ w, to: s.to, before: s.before }))); } });
  document.addEventListener('pointercancel', e => { if (teamsHeld && e.pointerId === teamsHeld.id) teamsEnd(); });
  document.addEventListener('click', e => { if (teamsQuiet && Date.now() - teamsQuiet < 400 && e.target.closest && e.target.closest('.wstree')) { e.preventDefault(); e.stopPropagation(); } teamsQuiet = 0; }, true);      // a press that carried a line is not also a click
  document.addEventListener('dragstart', e => { if (e.target.closest && e.target.closest('.wstree .wsmine > .wsl1')) e.preventDefault(); });      // nor is its picture carried off by itself

  document.addEventListener('keydown', e => {
    if (teamsHeld && e.key === 'Escape') return void teamsEnd();
    const grip = e.target.closest && e.target.closest('.wstree [data-wsgrip]'), w = grip && /^Arrow/.test(e.key) && teamsBy(grip.closest('[data-wsid]').dataset.wsid); if (!w) return;
    e.preventDefault(); const up = teamsBy(w.under), row = teamsList().filter(x => x.under === w.under && !x.archived), i = row.indexOf(w), last = row[i - 1], go = (to, before) => teamsGo([{ w, to, before }]);
    if (e.key === 'ArrowUp' && last && teamsSits(w, up)) go(up, last); else if (e.key === 'ArrowDown' && row[i + 1] && teamsSits(w, up)) go(up, row[i + 2] || null);
    else if (e.key === 'ArrowRight' && last && teamsFits(w, last)) { teamsFold(last.id, false); go(last, null); } else if (e.key === 'ArrowLeft' && up && teamsSits(w, teamsBy(up.under))) go(teamsBy(up.under), teamsNext(up));
  });

  /* ---------- several at once ---------- */
  document.addEventListener('click', e => {
    const c = e.target.closest && e.target.closest('.wstree [data-wstick]'); if (!c) return;
    // Shift with a press chooses every line between the two, as in Tasks
    const seen = [...document.querySelectorAll('.wstree > [data-wsid]')].filter(li => !li.hidden && li.querySelector('[data-wstick]')), at = id => seen.findIndex(li => Number(li.dataset.wsid) === id), id = Number(c.closest('[data-wsid]').dataset.wsid), a = at(ws.last), b = at(id);
    for (const li of e.shiftKey && a >= 0 ? seen.slice(Math.min(a, b), Math.max(a, b) + 1) : [seen[b]]) if (c.checked) ws.sel.add(Number(li.dataset.wsid)); else ws.sel.delete(Number(li.dataset.wsid));
    ws.last = id; teamsDraw();
  });
  function teamsBar() {
    const bar = document.querySelector('[data-wsmass]'), k = ws.sel.size; if (!bar) return; bar.hidden = !k; const html = !k ? '' : '<div class="tmbar" role="toolbar"><b class="tmn" aria-live="polite">' + (k === 1 ? Hx('Say1Selected32kp', "1 selected") : Hx('SaySelected4dip', "{} selected", n(k))) + '</b>'
      + '<button type="button" class="tmb" data-wsmove>' + icon('arrow-right') + '<span>' + Hx('SayMoveUnder8c9x', "Move under…") + '</span></button><button type="button" class="tmb tmx" data-wsnone aria-label="' + Hx('SayClearTheSelection', "Clear the selection") + '" title="' + Hx('SayClearTheSelection', "Clear the selection") + '">' + (icon('times') || '×') + '</button></div>';
    if (bar.wsHtml !== html) { bar.wsHtml = html; bar.innerHTML = html; } }

  /* ---------- "Move under": the teams they may go under, in a sheet; the way with a finger, and without a mouse ---------- */
  function teamsWhere(list) {
    list = list.map(w => teamsBy(w.id)).filter(Boolean); if (!list.length) return;
    const d = document.createElement('dialog'), title = list.length === 1 ? Tx('SayMoveUnder6hl8', "Move {} under", list[0].name) : Tx('SayMoveTeamsUnder2c91', "Move {} teams under", n(list.length)); d.className = 'sheet wswhere'; d.setAttribute('aria-label', title);
    const goes = to => list.every(w => teamsSits(w, to)) && list.some(w => w.under !== (to ? to.id : 0)), here = to => list.every(w => w.under === (to ? to.id : 0)), all = teamsList().filter(w => !teamsAway(w) && !w.shut && !w.saving && (goes(w) || here(w)));
    const row = (to, how) => '<button type="button" data-wsto="' + (to ? to.id : 0) + '" style="--d:' + (how === 'tree' && to ? to.depth : 0) + '"' + (here(to) ? ' disabled' : '') + '><span class="wsic">' + (to ? coverIcon(to.cover, 'building') : icon('list-ul')) + '</span><span><b>' + (to ? esc(to.name) : Hx('SayAtTheTop', "At the top")) + '</b>' + (how === 'found' && to && to.under ? '<small>' + esc(teamsAbove(to).reverse().map(x => x.name).join(' › ')) + '</small>' : '') + '</span>' + (here(to) ? icon('check') : '') + '</button>';
    const lines = typed => { const low = projWords(typed.trim()), hit = low ? all.filter(w => projWords(w.name).includes(low) || w.handle.toLowerCase().includes(low)) : all; return (!low && (goes(null) || here(null)) ? row(null) : '') + hit.map(w => row(w, low ? 'found' : 'tree')).join('') || '<p class="dim">' + Hx('SayNoTeamByThatNameCanTakeIt82o8', "No team by that name can take it.") + '</p>'; };
    d.innerHTML = '<p class="q">' + esc(title) + '</p>' + (all.length > 8 ? '<input class="field" type="search" autocomplete="off" placeholder="' + Hx('SayFindATeam', "Find a team") + '" aria-label="' + Hx('SayFindATeam', "Find a team") + '">' : '') + '<div class="wstos">' + lines('') + '</div><div class="row one"><button type="button" class="btn line" data-no>' + Hx('SayCancel', "Cancel") + '</button></div>';
    d.addEventListener('input', e => { d.querySelector('.wstos').innerHTML = lines(e.target.value); });
    d.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.matches('input')) { e.preventDefault(); const b = d.querySelector('[data-wsto]:not([disabled])'); if (b && e.target.value.trim()) b.click(); } });
    d.addEventListener('close', () => d.remove());
    d.addEventListener('click', e => { if (e.target === d || e.target.closest('[data-no]')) return d.close(); const b = e.target.closest('[data-wsto]'); if (!b) return; const to = teamsBy(b.dataset.wsto); d.close(); ws.sel.clear(); teamsGo(list.map(w => ({ w, to, before: null }))); });
    // a window that opens puts the caret in its first box, and on a phone that is the keyboard over the list: there it is passed over
    const box = d.querySelector('input'), finger = matchMedia('(pointer: coarse)').matches; document.body.appendChild(d); if (box && finger) box.disabled = true; d.showModal(); if (box) box.disabled = false;
  }
  document.addEventListener('click', e => {
    if (!e.target.closest) return; if (e.target.closest('[data-wsnone]')) { ws.sel.clear(); return teamsDraw(); }
    if (e.target.closest('[data-wsmove]')) return teamsWhere(teamsPicked());
    const grip = e.target.closest('.wstree [data-wsgrip]'); if (grip) { const list = teamsCarried(grip.closest('[data-wsid]')); if (list.length && list.every(teamsMoves)) teamsWhere(list); }      // pressed and not carried
  });
