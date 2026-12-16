  /* The Left Menu Editor (Shervin, 13 December 2026, 1:44 to 3:50 pm), from the cog at the foot of the open menu. Its name
     is the ledger's (@LeftMenuEditor). Three columns on a wide screen, one under the other on a phone (3:50 pm: "three
     columns in the expanded view, but in mobile, it's one column"):
       1. In your menu: everything in the menu in one list, apps, pinned users and pinned posts, each taken out with its x.
       2. Apps available to add (Shervin, 14 December 2026, 1:41 am): its title, how many apps the member can add, one
          search (plain words find apps, @ finds users, # finds posts) and under it the apps that are not in the menu,
          the App Store's featured ones first, then the site's own menu, then A to Z. The first 55 are drawn; scrolled
          to the end, 55 more come, and so on up to 250 ("they can fully browse everything"); past 250 the search finds
          the rest. A plus puts one into the first column, where it blinks.
       3. The widgets (@LeftMenuWidgets), each on or off for this member on this site.
     Every row of the three is one line of the same height: its picture, its name, an "i" that says what it is (the
     description the ledger keeps for it, on the pointer over the "i" or on a press) and, last, what its column does
     with it: an x, a plus, a switch. There are no arrows ("the overall sorting could happen on them. Maybe you just want
     to show some indicator upon hover that's sortable"): a row of the menu or of the widgets is put in order by dragging
     it, and a grip at its left edge shows that when the pointer is on the row. Nothing is written until Save menu, which
     saves all of it; Restore Default Menu gives back the site's apps and widgets. */
  async function menuEdit() {
    if (!ME) return go(loginFor());
    const [r, pn] = await Promise.all([ask('/api/mymenu').catch(() => null), get('/api/pins').catch(() => null)]);
    if (!r || r.error) return toast((r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"));
    const can = new Map(r.apps.map(a => [a.handle.toLowerCase(), a])), pinsMost = (pn && pn.most) || 24;
    const keyOf = x => x.kind === 'post' ? '#' + x.hashtag : '@' + x.handle, same = (a, b) => keyOf(a).toLowerCase() === keyOf(b).toLowerCase();
    const apps0 = (r.own || chromeMenu.now || []).map((x, i) => { const a = can.get(String(x.handle).toLowerCase()); return a ? { kind: 'app', handle: a.handle, name: a.name, cover: a.cover, at: (r.own && x.num) || i + 1 } : null; }).filter(Boolean);
    const pins0 = ((pn && pn.pins) || []).map((p, i) => p.kind === 'user' ? { kind: 'user', handle: p.handle, name: p.name, cover: p.cover, count: p.count, at: p.num ?? 1e9 + i } : { kind: 'post', hashtag: p.hashtag, name: p.hashtag, cover: p.cover || '', count: p.count, at: p.num ?? 1e9 + i });
    let list = [...apps0, ...pins0].sort((a, b) => a.at - b.at), find = '', turn = 0, hits = [], fresh = '';
    // the apps to add are drawn a batch at a time, as far as the reader scrolls, and never more than 250 at once
    const BROWSE_STEP = 55, BROWSE_MOST = 250; let browse = BROWSE_STEP, more = null;
    const wid = Object.fromEntries((r.widgets || []).map(w => [w.handle, !!w.on])), widWas = { ...wid };
    let wlist = (r.widgets || []).slice();                    // the widgets in this member's order
    const title = W('LeftMenuEditor') === 'LeftMenuEditor' ? Tx('SayLeftMenuEditor0bms', "Left Menu Editor") : W('LeftMenuEditor');
    const widgetsName = W('LeftMenuWidgets') === 'LeftMenuWidgets' ? Tx('SayLeftMenuWidgets8n01', "Left Menu Widgets") : W('LeftMenuWidgets');
    const d = document.createElement('dialog'); d.className = 'dlg wr sortdlg lme'; d.setAttribute('aria-label', title);
    const pic = x => '<span class="mmic">' + (x.kind === 'user' ? avatar(x) : x.kind === 'post' ? (x.cover ? coverIcon(x.cover, 'hashtag') : icon('hashtag')) : coverIcon(x.cover, 'grid')) + '</span>';
    const say = w => { d.querySelector('[data-msg]').textContent = w; };
    // What every row is made of, whichever column it stands in. The "i": what the row is, as the ledger describes it
    // (its user's description; a post's own words), shown as the writing window's menus show theirs.
    const about = x => '<button type="button" class="winfo" data-winfo="' + esc(x.kind === 'post' ? '#' + x.hashtag : x.handle) + '" aria-label="' + (x.kind === 'post' ? Hx('SayWhatIs7if7', "What is #{}?", esc(x.hashtag)) : Hx('SayWhatIs6kxw', "What is @{}?", esc(x.handle))) + '" aria-expanded="false">' + icon('circle-info') + '</button>';
    // the grip: the dots at a row's left edge that say it can be moved, and where a finger or the arrow keys move it from
    const grip = x => '<button type="button" class="lmegrip" data-lmegrip aria-label="' + Hx('SayMoveDragItOrPressTheUpOrDownArrowKey6fj1', "Move {}: drag it, or press the up or down arrow key", esc(x.name)) + '"></button>';
    const help = label => '<button type="button" class="winfo" data-lmeinfo aria-expanded="false" aria-label="' + label + '">' + icon('circle-info') + '</button>';
    const drawList = () => {
      d.querySelector('.lmelist').innerHTML = list.map(x => '<li class="lmer' + (fresh && fresh === keyOf(x) ? ' lmenew' : '') + '" data-k="' + esc(keyOf(x)) + '">' + grip(x) + pic(x)
        + '<span class="sname"><b>' + esc(x.name) + '</b>' + (x.kind === 'user' ? ' <span class="dim">@' + esc(x.handle) + '</span>' : '') + '</span>' + about(x)
        + '<button type="button" class="tdots mmx" data-mmdrop aria-label="' + Hx('SayTakeOutOfTheMenu780e', "Take {} out of the menu", esc(x.name)) + '" title="' + Hx('SayTakeOutOfTheMenu780e', "Take {} out of the menu", esc(x.name)) + '">' + icon('times') + '</button></li>').join('')
        || '<li class="mmnone">' + Hx('SayNothingInYourMenuYetPressThePlusOfAnAppYouCa2qq4', "Nothing in your menu yet. Press the plus of an app you can add, or search for a user or a post.") + '</li>';
      counted();
    };
    const counted = () => { const apps = list.filter(x => x.kind === 'app').length;
      d.querySelector('[data-mmcount]').textContent = Tx('SayAppsOfAtTheMostPinsOf2dhz', "{} apps of {} at the most, {} pins of {}", apps, r.most, list.length - apps, pinsMost); };
    // what can be added: apps by plain words (every app not in the menu when nothing is typed), users after @, posts after #
    const drawFound = () => {
      const q = find.trim(), have = new Set(list.map(x => keyOf(x).toLowerCase())), out = d.querySelector('.mmfound');
      const row = (x, label) => '<li class="lmer" data-add="' + esc(keyOf(x)) + '">' + pic(x) + '<span class="sname">' + label + '</span>' + about(x)
        + '<button type="button" class="tdots lmeplus" data-mmadd="' + esc(keyOf(x)) + '" aria-label="' + Hx('SayAddToYourMenu9nwz', "Add {} to your menu", esc(x.name)) + '" title="' + Hx('SayAddToYourMenu9nwz', "Add {} to your menu", esc(x.name)) + '">' + icon('plus') + '</button></li>';
      if (q[0] === '@' || q[0] === '#') { const left = hits.filter(x => !have.has(keyOf(x).toLowerCase()));
        out.innerHTML = left.map(x => row(x, x.kind === 'user' ? '<b>' + esc(x.name) + '</b> <span class="dim">@' + esc(x.handle) + '</span>' : '<b>#' + esc(x.hashtag) + '</b>')).join('')
          || '<li class="mmnone">' + (q.length < 3 ? (q[0] === '@' ? Hx('SayTypeANameOrAHandleAfter1n2f', "Type a name or a handle after @") : Hx('SayTypeATitleOrAHashtagAfter385x', "Type a title or a hashtag after #")) : Hx('SayNoUserOrPostByThatName', "No user or post by that name")) + '</li>'; return; }
      const words = q.toLowerCase().split(/\s+/).filter(Boolean), first = new Set((chromeMenu.now || []).map(x => String(x.handle).toLowerCase()));
      // the top: the App Store's featured apps in the order @FeaturedApps holds them, then the site's own menu, then A to Z
      const rank = a => a.featured || (first.has(a.handle.toLowerCase()) ? 1e6 : 2e6);
      const left = r.apps.filter(a => !have.has('@' + a.handle.toLowerCase()) && words.every(w => (a.name + ' ' + a.handle).toLowerCase().includes(w)))
        .sort((a, b) => rank(a) - rank(b) || a.name.localeCompare(b.name));
      if (!words.length) d.querySelector('[data-lmeavail]').textContent = left.length ? String(left.length) : '';
      const upTo = Math.min(browse, BROWSE_MOST, left.length), at = out.scrollTop;
      out.innerHTML = left.slice(0, upTo).map(a => row({ kind: 'app', handle: a.handle, name: a.name, cover: a.cover }, '<b>' + esc(a.name) + '</b>')).join('')
        // more to come: the row at the foot loads the next batch when it is scrolled into view, or when pressed
        + (upTo < Math.min(left.length, BROWSE_MOST) ? '<li class="lmemore"><button type="button" class="linkish" data-lmemore>' + Hx('SayShowMoreMore7e95', "Show more ({} more)", Math.min(BROWSE_STEP, Math.min(left.length, BROWSE_MOST) - upTo)) + '</button></li>'
          : left.length > BROWSE_MOST ? '<li class="mmnone lmeend">' + Hx('SayTheFirstOfAreShownSearchToFindTheRest32vi', "The first {} of {} are shown. Search to find the rest.", BROWSE_MOST, left.length) + '</li>' : '')
        || '<li class="mmnone">' + (words.length ? Hx('SayNoAppByThatNameIsLeftToAdd', "No app by that name is left to add") : Hx('SayEveryAppYouCanOpenIsInYourMenu', "Every app you can open is in your menu")) + '</li>';
      out.scrollTop = at;
      if (more) more.disconnect();
      const foot = out.querySelector('[data-lmemore]');
      if (foot && 'IntersectionObserver' in window) { more = new IntersectionObserver(seen => { if (seen.some(x => x.isIntersecting)) { more.disconnect(); more = null; browse += BROWSE_STEP; drawFound(); } }, { root: out, rootMargin: '0px 0px 160px 0px' }); more.observe(foot); }
    };
    // a widget's row ends in its switch alone: its description is behind its "i", and its place is where it is dragged to
    const drawWidgets = () => { d.querySelector('.lmewl').innerHTML = wlist.map(w => '<li class="lmer" data-w="' + esc(w.handle) + '">' + grip(w) + '<span class="mmic">' + coverIcon(w.cover, 'grid') + '</span><span class="sname"><b>' + esc(w.name) + '</b></span>' + about({ kind: 'app', handle: w.handle })
      + '<button type="button" class="lmesw" role="switch" aria-checked="' + !!wid[w.handle] + '" data-lmew="' + esc(w.handle) + '" aria-label="' + esc(w.name) + '"><i></i></button></li>').join(''); };
    d.innerHTML = '<form method="dialog" class="sortform"><div class="dhead"><b>' + esc(title) + ' <span class="dim lmesite">' + esc(r.site) + '</span></b><button type="button" class="tdots" data-sclose aria-label="' + Hx('SayClose', "Close") + '">' + icon('times') + '</button></div>'
      + '<div class="lmebody"><div class="lmecols">'
        + '<section class="lmecol lmemenu" aria-label="' + Hx('SayInYourMenu', "In your menu") + '"><div class="lmecolh"><b>' + Hx('SayInYourMenu', "In your menu") + '</b>' + help(Hx('SayHowYourMenuIsPutInOrder', "How your menu is put in order")) + '</div>'
          + '<p class="hint lmehelp" hidden>' + Hx('SayDragARowToWhereYouWantItTheDotsAtItsLeftEdge58mh', "Drag a row to where you want it. The dots at its left edge show when the pointer is on the row, and the up and down arrow keys move it from there. Press the x of a row to take it out. Nothing is saved until you press Save menu.") + '</p>'
          + '<ol class="lmerows lmelist"></ol>'
          // under the menu's own list: how much it holds of what it may, and the user on the ledger that keeps it
          + '<p class="dim mmsay"><span data-mmcount></span>' + (r.user ? ' · <a class="at" href="/@' + esc(r.user.handle) + '">@' + esc(r.user.handle) + '</a>' : ' · ' + Hx('SaySavedAs6a5d', "Saved as {}", '<b>' + esc(r.title) + '</b>')) + '</p></section>'
        + '<section class="lmecol lmeadd" aria-label="' + Hx('SayAppsAvailableToAdd', "Apps available to add") + '"><div class="lmecolh"><b>' + Hx('SayAppsAvailableToAdd', "Apps available to add") + ' <span class="dim lmeavail" data-lmeavail></span></b>' + help(Hx('SayHowToFindAnAppToAdd', "How to find an app to add")) + '</div>'
          + '<p class="hint lmehelp" hidden>' + Hx('SayEveryAppYouCanOpenThatIsNotInYourMenuYetTheA6ykp', "Every app you can open that is not in your menu yet, the App Store's featured apps first. Scroll down to see more, up to 250 of them, or type a name to search them all. Start with @ to search users, or with # to search posts. Press the plus of one to add it to your menu, where you can drag it into place or take it out. Nothing is saved until you press Save menu.") + '</p>'
          + '<div class="tfind mmfind lmefind">' + icon('search') + '<input type="search" class="field" data-mmfind placeholder="' + Hx('SaySearchAppsForUsersForPosts5hx7', "Search apps, @ for users, # for posts") + '" aria-label="' + Hx('SaySearchAppsForUsersForPosts5hx7', "Search apps, @ for users, # for posts") + '" autocomplete="off"></div>'
          + '<ul class="lmerows mmfound" aria-live="polite"></ul></section>'
        + '<section class="lmecol lmew" aria-label="' + esc(widgetsName) + '"><div class="lmecolh"><b>' + esc(widgetsName) + '</b>' + help(Hx('SayHowTheWidgetsWork', "How the widgets work")) + '</div>'
          + '<p class="hint lmehelp" hidden>' + Hx('SayShownUnderYourMenuForYouOnTurnEachOnOrOffAnd50wn', "Shown under your menu, for you, on {}. Turn each on or off, and drag them into the order you want.", esc(r.site)) + '</p>'
          + '<ol class="lmerows lmewl"></ol></section></div>'
      + '<span class="vh" role="status" aria-live="polite" data-lmelive></span></div>'
      + '<p class="err" data-msg role="status"></p>'
      + '<div class="dfoot">' + (r.own || r.sorted ? '<button type="button" class="btn line" data-mmreset>' + Hx('SayRestoreDefaultMenu3a5k', "Restore Default Menu") + '</button>' : '<span></span>') + '<span><button type="button" class="btn line" data-sclose>' + Hx('SayCancel', "Cancel") + '</button> <button type="button" class="btn" data-ssave>' + Hx('SaySaveMenu', "Save menu") + '</button></span></div></form>';
    document.body.appendChild(d); drawList(); drawFound(); drawWidgets(); d.showModal();
    const done = async body => { const b = d.querySelector('[data-ssave]'); b.disabled = true;
      const res = await post('/api/mymenu', body).catch(() => null);
      if (!res || !res.ok) { b.disabled = false; return say((res && res.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again")); }
      d.close(); const me = await get('/api/me').catch(() => null); if (me && me.user) ME = me.user;
      wdg.at = ''; chrome(chromeAt); menuNums(true); toast(body.reset ? Tx('SayTheDefaultMenuIsRestored', "The default menu is restored") : Tx('SayYourMenuIsSaved', "Your menu is saved")); };
    d.addEventListener('input', async e => { if (!e.target.matches('[data-mmfind]')) return; find = e.target.value; const q = find.trim(), mine = ++turn;
      browse = BROWSE_STEP; d.querySelector('.mmfound').scrollTop = 0;
      if (q[0] === '@' || q[0] === '#') { hits = []; drawFound(); if (q.length < 3) return;
        const f = await get('/api/search?q=' + encodeURIComponent(q.slice(1))).catch(() => null); if (mine !== turn || !f) return;
        hits = q[0] === '@' ? (f.users || []).slice(0, 12).map(u => ({ kind: 'user', handle: u.handle, name: u.name || u.handle, cover: u.cover || '' })) : (f.posts || []).slice(0, 12).map(p => ({ kind: 'post', hashtag: p.hashtag, name: p.hashtag, cover: '' })); }
      drawFound(); });
    /* Putting rows in order. A row of the menu or of the widgets is moved among the rows of its own list: with a mouse
       from anywhere on the row, with a finger by its grip (so the list still scrolls under a finger anywhere else), and
       from the keyboard with the up and down arrows on the grip. The row that is held is never taken out of the page:
       the rows it passes are put on its other side, so the pointer and the keyboard keep hold of it. What the lists
       hold is read back from the page when the row is let go. */
    const sortable = el => el && el.closest ? el.closest('.lmelist > li[data-k], .lmewl > li[data-w]') : null;
    const rowsOf = ol => [...ol.children].filter(x => x.dataset.k || x.dataset.w);
    const moveTo = (li, to) => { const ol = li.parentNode, rows = rowsOf(ol), cur = rows.indexOf(li); if (to === cur || to < 0 || to >= rows.length) return false;
      if (to > cur) for (let i = cur + 1; i <= to; i++) ol.insertBefore(rows[i], li); else for (let i = cur - 1; i >= to; i--) ol.insertBefore(rows[i], li.nextSibling);
      return true; };
    const keep = ol => { if (ol.classList.contains('lmewl')) { const by = new Map(wlist.map(w => [w.handle, w])); wlist = rowsOf(ol).map(li => by.get(li.dataset.w)).filter(Boolean); }
      else { const by = new Map(list.map(x => [keyOf(x), x])); list = rowsOf(ol).map(li => by.get(li.dataset.k)).filter(Boolean); } };
    let drag = null;
    // where the held row belongs: after every other row whose middle the pointer has passed
    const dragAt = y => { let to = 0; for (const s of rowsOf(drag.ol)) { if (s === drag.li) continue; const b = s.getBoundingClientRect(); if (y > b.top + b.height / 2) to++; } if (moveTo(drag.li, to)) drag.moved = true; };
    // held near the top or the foot of a list longer than its box, the list moves under the row
    const dragRun = () => { if (!drag || !drag.on) return; const b = drag.box.getBoundingClientRect(), step = drag.y < b.top + 24 ? -6 : drag.y > b.bottom - 24 ? 6 : 0;
      if (step) { const was = drag.box.scrollTop; drag.box.scrollTop = was + step; if (drag.box.scrollTop !== was) dragAt(drag.y); }
      drag.raf = requestAnimationFrame(dragRun); };
    const dragEnd = () => { if (!drag) return; const g = drag; drag = null; cancelAnimationFrame(g.raf); g.li.classList.remove('dragging'); d.classList.remove('lmedrag');
      try { g.ol.releasePointerCapture(g.id); } catch (err) { /* it was not held, or is gone */ }
      if (g.moved) { keep(g.ol); say(''); } };
    d.addEventListener('pointerdown', e => { if (drag || (e.pointerType === 'mouse' && e.button !== 0)) return;
      const li = sortable(e.target); if (!li) return; const g = e.target.closest('[data-lmegrip]');
      if (!g && (e.pointerType !== 'mouse' || e.target.closest('button, a, input'))) return;
      const ol = li.parentNode;
      drag = { li, ol, id: e.pointerId, y0: e.clientY, y: e.clientY, on: false, moved: false, raf: 0, box: ol.scrollHeight > ol.clientHeight + 1 ? ol : d.querySelector('.lmebody') };
      if (e.pointerType !== 'mouse') { try { ol.setPointerCapture(e.pointerId); } catch (err) { /* the finger is gone already */ } } });
    d.addEventListener('pointermove', e => { if (!drag || e.pointerId !== drag.id) return;
      if (e.pointerType === 'mouse' && !(e.buttons & 1)) return dragEnd();      // the button was let go outside the window
      drag.y = e.clientY;
      if (!drag.on) { if (Math.abs(e.clientY - drag.y0) < 4) return; drag.on = true; drag.li.classList.add('dragging'); d.classList.add('lmedrag'); wiClose();
        try { drag.ol.setPointerCapture(e.pointerId); } catch (err) { /* the pointer is gone already */ } drag.raf = requestAnimationFrame(dragRun); }
      dragAt(e.clientY); });
    for (const k of ['pointerup', 'pointercancel', 'lostpointercapture']) d.addEventListener(k, e => { if (drag && e.pointerId === drag.id) dragEnd(); });
    d.addEventListener('dragstart', e => { if (e.target.closest && e.target.closest('.lmer')) e.preventDefault(); });      // a picture in a row is not carried off by itself
    d.addEventListener('keydown', e => {
      if (e.key === 'Enter' && e.target.matches('[data-mmfind]')) { e.preventDefault(); const first = d.querySelector('[data-mmadd]'); if (first) first.click(); return; }
      const g = (e.key === 'ArrowUp' || e.key === 'ArrowDown') && e.target.closest ? e.target.closest('[data-lmegrip]') : null; if (!g) return;
      e.preventDefault(); const li = g.closest('li'), rows = rowsOf(li.parentNode), j = rows.indexOf(li) + (e.key === 'ArrowUp' ? -1 : 1);
      if (!moveTo(li, j)) return; keep(li.parentNode); say(''); li.scrollIntoView({ block: 'nearest' });
      d.querySelector('[data-lmelive]').textContent = Tx('SayIsNowOf26j8', "{} is now {} of {}", li.querySelector('.sname b').textContent, j + 1, rows.length); });
    d.addEventListener('click', async e => {
      if (e.target.closest('[data-sclose]')) return d.close();
      if (e.target.closest('[data-lmemore]')) { browse += BROWSE_STEP; return drawFound(); }
      const info = e.target.closest('[data-lmeinfo]'); if (info) { const h = info.closest('.lmecol').querySelector('.lmehelp'); h.hidden = !h.hidden; info.setAttribute('aria-expanded', String(!h.hidden)); return; }
      const sw = e.target.closest('[data-lmew]'); if (sw) { wid[sw.dataset.lmew] = !wid[sw.dataset.lmew]; sw.setAttribute('aria-checked', String(wid[sw.dataset.lmew])); return; }
      const addIt = e.target.closest('[data-mmadd], li[data-add]'), drop = e.target.closest('[data-mmdrop]');
      if (addIt) { const k = addIt.dataset.mmadd || addIt.dataset.add, app = k[0] === '@' ? can.get(k.slice(1).toLowerCase()) : null;
        const x = app ? { kind: 'app', handle: app.handle, name: app.name, cover: app.cover } : hits.find(h => keyOf(h) === k); if (!x || list.some(y => same(x, y))) return;
        if (x.kind === 'app' && list.filter(y => y.kind === 'app').length >= r.most) return say(Tx('SayAMenuHoldsAppsAtTheMost4lkq', "A menu holds {} apps at the most", r.most));
        if (x.kind !== 'app' && list.filter(y => y.kind !== 'app').length >= pinsMost) return say(Tx('SayAMenuHoldsPinsAtTheMost4v9u', "A menu holds {} pins at the most", pinsMost));
        list.push(x); fresh = keyOf(x); say(''); find = ''; hits = []; turn++; d.querySelector('[data-mmfind]').value = ''; drawList(); drawFound();
        // what was added is brought into view in the first column and blinks a few times
        const li = d.querySelector('li.lmenew'); if (li) li.scrollIntoView({ block: 'nearest' }); setTimeout(() => { if (fresh === keyOf(x)) fresh = ''; }, 2600); return; }
      if (drop) { const k = drop.closest('li').dataset.k; list = list.filter(x => keyOf(x) !== k); say(''); drawList(); return drawFound(); }
      // Save menu saves all of it (2:49 pm): what is in the menu and its order, which widgets are on, and the widgets' order
      if (e.target.closest('[data-ssave]')) { const turned = Object.fromEntries(Object.keys(wid).filter(h => wid[h] !== widWas[h]).map(h => [h, wid[h]]));
        return done({ items: list.map(keyOf), widgets: turned, widgetOrder: wlist.map(w => w.handle) }); }
      if (e.target.closest('[data-mmreset]')) { if (await sure(Tx('SayRestoreTheDefaultMenu5hkd', "Restore the default menu?"), Tx('SayRestoreDefaultMenu3a5k', "Restore Default Menu"), Tx('SayTheAppsAndWidgetsYouChoseForThisSiteGoBackTo3i2t', "The apps and widgets you chose for this site go back to the site's own, in its order. Your pinned users and posts stay. You can make a new menu at any time."))) done({ reset: true }); }
    });
    d.addEventListener('close', () => { dragEnd(); if (more) more.disconnect(); d.remove(); });
  }
  document.addEventListener('click', e => { if (e.target.closest('[data-mymenu]')) { e.preventDefault(); if (ME && ME.ideation) menuEdit(); } });      // the cog is drawn for holders of Ideation alone (16 December 2026)
  // A new workspace: a user like any other, in the same window as a new user, written by the member who makes it and
  // placed under @workspace with its maker as its first member.
  function newWorkspace() {
    if (!ME) return go(loginFor());
    const ws = W('workspace');
    dialog(Tx('SayNew7rbo', "New {}", ws.toLowerCase()), pic('workspace', 'folder-open'),
      fl('nu_name', W('username'), '<input class="field" id="nu_name" name="name" maxlength="80" autocomplete="off" required>')
      + fl('nu_handle', W('userhandle'), '<div class="tagin"><span>@</span><input id="nu_handle" name="handle" data-handle data-was="" maxlength="55" autocomplete="off" autocapitalize="off" spellcheck="false"></div><span class="hsay" role="status" aria-live="polite"></span>', Tx('SayLettersAndDigitsMadeFromTheNameWhenYouMoveOn3j0l', "Letters and digits. Made from the name when you move on from it; change it if you like."))
      + coverField('nu_cover', { cover: 'far fa-folder-open', name: '' }, true)
      + fl('nu_bio', W('UserBio'), '<textarea class="field" id="nu_bio" name="bio" rows="3" maxlength="2000"></textarea>')
      + dlgEnd(Tx('SayMakeThe4tsq', "Make the {}", ws.toLowerCase())), { save: 'newworkspace' });
  }
  // A new user, written by an administrator, in a window of its own. Opened from a list of users it is placed there too.
  function newUser(under, from) {
    if (!ME || !(ME.admin || ME.ideation)) return;
    dialog(W('NewSource'), pic('NewSource', 'user'),
      fl('nu_name', W('username'), '<input class="field" id="nu_name" name="name" value="' + esc(from ? (from.name + ' copy').slice(0, 233) : '') + '" maxlength="233" autocomplete="off" required>')
      + fl('nu_handle', W('userhandle'), '<div class="tagin"><span>@</span><input id="nu_handle" name="handle" data-handle data-was="" maxlength="55" autocomplete="off" autocapitalize="off" spellcheck="false"></div><span class="hsay" role="status" aria-live="polite"></span>', Tx('SayLettersAndDigitsMadeFromTheNameWhenYouMoveOn3j0l', "Letters and digits. Made from the name when you move on from it; change it if you like."))
      + coverField('nu_cover', from ? { cover: from.cover, coverRef: from.coverRef, name: from.name } : { cover: '', name: '' }, true)
      + fl('nu_bio', W('UserBio'), '<textarea class="field" id="nu_bio" name="bio" rows="3" maxlength="5000">' + esc(from ? from.bio || '' : '') + '</textarea>')
      + dlgEnd(W('NewSource')), { save: 'newuser', of: under ? under.of : '', side: under ? under.side : '' });
  }

