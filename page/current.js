  // https://mench.com/@4341 Interactions
  /* ---------- staying current ----------
     Every five seconds an open page asks the server for Mench's pulse. When the pulse has moved, the page reads its
     content again, and if the server now answers differently it shows the new reading in place. The reader keeps their
     place. Nothing is touched while someone is typing, pressing or selecting, and a list the reader lengthened with
     "Show more" is not pulled from under them: they are offered the latest instead. The site's own name and pictures and
     the signed-in member's name are read again the same way. */
  const QUIET = new Set(['login', 'join', 'earn', 'guestlist', 'explore', 'stats', 'backgroundview', 'history', 'feed', 'api', 'agents', 'listings', 'people', 'reservations', 'channels', 'listingchannels', 'multicalendar', 'licenses', 'homefile', 'listingstudio', 'geniescorecard', 'gueststay', 'upsells', 'directrentals', 'mapping', 'listingeditor', 'listingtags', 'inventory', 'expenses', 'upcoming', 'reconciliation', 'hostreports', 'today', 'taskmapper', 'customfields', 'duplicatecontacts', 'pms', 'skills', 'loops']);      // the lists before the last are read again by their own filters and switches: a sync writes often, and a whole list should not be read again each time; Duplicate Contacts is being looked over, and reads the next groups when its button is pressed    // pages someone types on, and the three that already keep themselves current
  let pulseSeen = window.MENCH_PULSE || '', stale = false, syncing = false, pressed = false, siteSeen = JSON.stringify(window.MENCH_SITE || null);
  document.addEventListener('pointerdown', () => { pressed = true; }, true);
  for (const ev of ['pointerup', 'pointercancel']) document.addEventListener(ev, () => { pressed = false; }, true);
  function swap(html) {
    const main = $('main'), y = window.scrollY, on = document.activeElement, keyOf = x => x.getAttribute('data-fv') || x.getAttribute('href'), focus = on && main.contains(on) ? keyOf(on) : null;      // a link, or the value of a field
    const like = () => focus ? [...main.querySelectorAll('a, button')].filter(x => keyOf(x) === focus) : [], nth = like().indexOf(on);
    let key = '', top = 0;
    if (y > 0) for (const el of main.querySelectorAll('[data-go]')) { const r = el.getBoundingClientRect(); if (r.bottom > 60) { key = el.dataset.go; top = r.top; break; } }
    main.innerHTML = html; loopBar(appPage, turn); tabsDrawn();
    if (key) { const now = [...main.querySelectorAll('[data-go]')].find(el => el.dataset.go === key); if (now) window.scrollBy(0, now.getBoundingClientRect().top - top); }   // the row being read stays where it was
    if (nth >= 0) { const now = like(), a = now[nth] || now[0]; if (a) a.focus({ preventScroll: true }); }
  }
  function offer() {
    if (document.querySelector('[data-fresh]')) return;
    const b = document.createElement('button');
    b.className = 'fresh'; b.type = 'button'; b.setAttribute('data-fresh', ''); b.textContent = Tx('SayThisPageHasChangedShowTheLatest9j2j', "This page has changed. Show the latest");
    $('main').prepend(b);
  }
  document.addEventListener('click', e => { if (e.target.closest('[data-fresh]')) { window.scrollTo(0, 0); render(); } });
  async function sync() {
    if (document.hidden || syncing) return;
    syncing = true;
    try {
      const p = await ask('/api/pulse');
      if (!p) return;
      const did = (p.n || 0) !== nums.mark; if ((pulseSeen && p.v !== pulseSeen) || did) menuNums();      // Mench moved, or its member did something on another device (page/menucount.js)
      // What things are called and the menus and lists made of them (LEGEND) carry a mark; the pulse repeats the mark of the
      // server's reading. They are read again only when the two differ: an intent, a reply or a view moves the pulse and leaves
      // the mark as it is, so a page asks for its menus again when one of them changed and at no other time.
      const named = !!p.l && p.l !== LEGEND.mark;
      if (!pulseSeen) { pulseSeen = p.v; if (!named) return; stale = true; }
      else if (p.v !== pulseSeen) { pulseSeen = p.v; stale = true; if (!pressed) for (const f of overs) f(); }
      else if (named || (did && route()[0] === 'messages')) stale = true;      // (what they read or marked as done on another device, the list of Messages says here too)
      if (!stale || pressed || window.getSelection().toString() || holds.some(f => f() === 'over')) return;     // nothing new, or someone is busy, or the page is out of sight under a walk: the next beat tries again
      const [name, arg] = route(), mine = turn;
      const [site, me, legend] = await Promise.all([ask('/site.json'), ask('/api/me'), named || p.l === undefined ? ask('/api/legend?menus=1') : null]);      // (a server that says no mark is asked as before)
      if (mine !== turn) return;
      let frame = false, renamed = false;
      if (legend && JSON.stringify(legend) !== JSON.stringify(LEGEND)) { LEGEND = legend; saidIn(); frame = renamed = true; }      // something the page names was renamed on Mench
      if (site && JSON.stringify(site) !== siteSeen) {         // the site was renamed, or its logo or background changed
        siteSeen = JSON.stringify(site);
        const was = SITE.background;
        Object.assign(SITE, site);
        if (SITE.background !== was) $('backdrop').innerHTML = '';
        frame = true;
      }
      if (me && JSON.stringify(me.entity || null) !== JSON.stringify(ME)) { ME = me.entity || null; frame = true; }      // signed out elsewhere, or renamed
      if (frame) { menuDraw(name); backdrop(onPicture(name)); }
      if (QUIET.has(name) || (name === 'apps' && !arg)) { stale = false; if (renamed && name !== 'explore') render(); else if (frame) document.title = SITE.name; return; }      // (the page of one app is drawn again, the whole store is not)
      // a box someone is typing in (the one that adds to a list) and an open dropdown are not pulled from under them: the next beat tries again
      // (Spaces draws only what changed, and keeps what is typed and where the caret is, so nothing there has to wait: apps/5734145.page.js)
      if (shown || holds.some(f => f()) || (name !== 'spaces' && document.activeElement && (/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName) || document.activeElement.isContentEditable) && ($('main').contains(document.activeElement) || ($('tdlg') && $('tdlg').contains(document.activeElement))))) return;
      const kept = ready, said = heard = [];
      ready = null;
      let html, after;
      try { html = await (await viewAt(name))(arg); } finally { after = ready; ready = kept; if (heard === said) heard = null; }
      if (mine !== turn) return;                               // the reader moved on meanwhile, and that page was read fresh
      stale = false;
      if (said.join('\n') === read && !frame) return;          // the server answers as before: leave the page alone
      if (pressed || holds.some(f => f()) || window.getSelection().toString()) { stale = true; return; }      // (something was taken in hand while the page was read)
      if (grown && window.scrollY > 400) return offer();        // deep in a list that has grown: offer the latest; at its top, simply show it
      if (!(views[name] && views[name].patch && views[name].patch())) swap(html);      // (Messages and Spaces draw what changed in place)
      read = said.join('\n'); grown = false;
      if (after) after();
      watchMore();
    } catch (e) { /* the next beat tries again */ } finally { syncing = false; }
  }
  setInterval(sync, 5000);
  window.addEventListener('pageshow', async e => {
    if (!e.persisted) return;
    const me = await ask('/api/me');
    if (me && JSON.stringify(me.entity || null) !== JSON.stringify(ME)) { ME = me.entity || null; render(); }
  });
  function go(href, keep) { if (sel.on && !keep) selStop(); history.pushState(null, '', href); if (!keep) window.scrollTo(0, 0); render(); }   // keep: stay where you are, for tabs lower on a page
  // Last of all, on the window: what an app answers itself, on the document, comes first, whenever its code came
  window.addEventListener('click', e => {
    if (!e.target.closest || e.target.closest('.dd, .ddmenu, dialog, [data-adder], [data-lbar], [data-act], [data-zoom], .reply')) return;      // a dropdown, a dialog, a button, a box to type in: not a press on what lies under them
    const a = e.target.closest('a');
    if (a) {
      const href = a.getAttribute('href') || '';
      // the back arrow: one page back while the page before is the site's own (gone to inside the site, or loaded from one of
      // its pages); on the first page of a visit, where its address says (home, or the app it belongs to)
      if (a.hasAttribute('data-back') && !e.metaKey && !e.ctrlKey && !e.shiftKey) { e.preventDefault();
        if (depthNow() > 0 || (history.length > 1 && document.referrer.startsWith(location.origin + '/'))) return history.back();
        return go(href.startsWith('/') ? href : '/'); }
      if (href === urlOf('logout')) return;                         // the server answers this one itself: it removes the session and sends the reader home
      if (href.startsWith('/') && !a.target && !a.hasAttribute('download') && !e.metaKey && !e.ctrlKey) { e.preventDefault(); go(href, a.hasAttribute('data-keep')); }
      return;
    }
    const intent = e.target.closest('[data-go]');
    if (intent && !window.getSelection().toString()) { if (intent.dataset.start && !e.target.closest('video, button')) return late('focusOpen', intent.dataset.start); go(intent.dataset.go); }      // a home page's intent that starts a walk opens the walk
  });
