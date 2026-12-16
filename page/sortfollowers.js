  /* Sort followers (Shervin, 8 December; 10 December: 55 at most, one thin line each, in a window as tall as the screen): who
     follows a user, put in order by hand. The newest first, by
     name or by handle with one press, or row by row (drag, or the arrows); Save numbers them 1, 2, 3 ... on the ledger,
     and every list of them reads that order. Reset order makes them unsorted again: the newest first. */
  sortFollowers = windowOnce(sortFollowers);                // it reads who follows before it opens (page/onewindow.js)
  async function sortFollowers(handle) {
    const r = await ask('/api/order/' + encodeURIComponent(handle)).catch(() => null);
    if (!r || r.error) return toast((r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"));
    if (r.too) return toast(Tx('SayMoreThanFollowTooManyToSortByHand4jqc', "More than {} follow @{}: too many to sort by hand", r.most || 55, r.user.handle));
    if (r.hidden) return toast(Tx('SaySomeOfTheseFollowsHoldPrivateValuesSoThisLis9i1m', "Some of these follows hold private values, so this list is not sorted by hand"));
    let list = r.rows.slice();
    const d = document.createElement('dialog'); d.className = 'dlg wr sortdlg'; d.setAttribute('aria-label', 'Sort the followers of @' + r.user.handle);
    const draw = () => {
      // one thin line a follower: their picture, @handle, then their name; the arrows move it with the keyboard
      d.querySelector('ol').innerHTML = list.map((x, i) => '<li draggable="true" data-link="' + esc(x.link) + '" title="' + esc((i + 1) + '. @' + x.handle + (x.kind ? ' · ' + x.kind : '')) + '">' + avatar(x)
        + '<span class="sname"><b>@' + esc(x.handle) + '</b> ' + esc(x.name) + '</span>'
        + '<button type="button" class="tdots" data-smove="-1" aria-label="' + Hx('SayMoveUp9hqu', "Move {} up", esc(x.name)) + '"' + (i ? '' : ' disabled') + '>' + icon('chevron-up') + '</button><button type="button" class="tdots" data-smove="1" aria-label="' + Hx('SayMoveDown4jvk', "Move {} down", esc(x.name)) + '"' + (i < list.length - 1 ? '' : ' disabled') + '>' + icon('chevron-down') + '</button></li>').join('');
    };
    d.innerHTML = '<form method="dialog" class="sortform"><div class="dhead"><b>' + Hx('SaySortTheFollowersOf8ec7', "Sort the followers of {}", esc(r.user.name)) + '</b><button type="button" class="tdots" data-sclose aria-label="' + Hx('SayClose', "Close") + '">' + icon('times') + '</button></div>'
      + '<p class="dim">' + (r.sorted ? Hx('SayInTheOrderYouSet2fi9', "In the order you set.") + ' ' : Hx('SayNewestFirstAsTheyHaveAlwaysBeen4s91', "Newest first, as they have always been.") + ' ') + Hx('SayDragARowOrUseItsArrowsOrPutThemAllInOneOrder9pcg', "Drag a row, or use its arrows; or put them all in one order:") + '</p>'
      + '<div class="sby" role="group" aria-label="' + Hx('SayPutThemAllInOneOrder', "Put them all in one order") + '"><button type="button" class="btn line small" data-sby="recent">' + Hx('SayMostRecent', "Most recent") + '</button><button type="button" class="btn line small" data-sby="name">' + Hx('SayName', "Name") + '</button><button type="button" class="btn line small" data-sby="handle">' + Hx('SayHandle', "Handle") + '</button></div>'
      + '<ol class="slist"></ol><p class="err" data-msg role="status"></p>'
      + '<div class="dfoot">' + (r.sorted ? '<button type="button" class="btn line" data-sreset>' + Hx('SayResetOrder', "Reset order") + '</button>' : '<span></span>') + '<span><button type="button" class="btn line" data-sclose>' + Hx('SayCancel', "Cancel") + '</button> <button type="button" class="btn" data-ssave>' + Hx('SaySaveOrder', "Save order") + '</button></span></div></form>';
    document.body.appendChild(d); draw(); d.showModal();
    let dragged = null;
    const done = async (body) => { const b = d.querySelector('[data-ssave]'); b.disabled = true;
      const res = await post('/api/order', { user: r.user.handle, ...body }).catch(() => null);
      if (!res || !res.ok) { b.disabled = false; d.querySelector('[data-msg]').textContent = (res && res.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"); return; }
      d.close(); d.remove(); toast(body.reset ? Tx('SayOrderResetTheNewestFirst95op', "Order reset: the newest first") : Tx('SaySavedInThisOrder', "Saved in this order")); render(); };
    d.addEventListener('click', e => {
      if (e.target.closest('[data-sclose]')) { d.close(); d.remove(); return; }
      const by = e.target.closest('[data-sby]');
      if (by) { const k = by.dataset.sby; list.sort(k === 'recent' ? (a, b) => new Date(b.since) - new Date(a.since) : k === 'name' ? (a, b) => a.name.localeCompare(b.name) : (a, b) => a.handle.localeCompare(b.handle)); return draw(); }
      const mv = e.target.closest('[data-smove]');
      if (mv) { const li = mv.closest('li'), i = list.findIndex(x => x.link === li.dataset.link), j = i + Number(mv.dataset.smove); if (j < 0 || j >= list.length) return; [list[i], list[j]] = [list[j], list[i]]; draw();
        const again = d.querySelector('li[data-link="' + CSS.escape(list[j].link) + '"] [data-smove="' + mv.dataset.smove + '"]'); if (again && !again.disabled) again.focus(); return; }
      if (e.target.closest('[data-ssave]')) return done({ links: list.map(x => x.link) });
      if (e.target.closest('[data-sreset]')) return done({ reset: true });
    });
    d.addEventListener('dragstart', e => { const li = e.target.closest('li'); if (!li) return; dragged = li.dataset.link; li.classList.add('dragging'); e.dataTransfer.effectAllowed = 'move'; });
    d.addEventListener('dragend', () => { dragged = null; d.querySelectorAll('.dragging').forEach(x => x.classList.remove('dragging')); });
    d.addEventListener('dragover', e => { const li = e.target.closest('li'); if (!li || !dragged) return; e.preventDefault();
      const to = li.dataset.link; if (to === dragged) return; const i = list.findIndex(x => x.link === dragged), j = list.findIndex(x => x.link === to); const [m] = list.splice(i, 1); list.splice(j, 0, m); draw();
      const now = d.querySelector('li[data-link="' + CSS.escape(dragged) + '"]'); if (now) now.classList.add('dragging'); });
    d.addEventListener('drop', e => e.preventDefault());
    d.addEventListener('close', () => d.remove());
  }
