  // https://mench.com/@4341 Interactions
  /* ---------- staying current ----------
     Every five seconds an open page asks the server for Mench's pulse. When the pulse has moved, the page reads its
     content again, and if the server now answers differently it shows the new reading in place. The reader keeps their
     place. Nothing is touched while someone is typing, pressing or selecting, and a list the reader lengthened with
     "Show more" is not pulled from under them: they are offered the latest instead. The site's own name and pictures and
     the signed-in member's name are read again the same way. Which apps are left as they stand is Mench's to say (CURRENT, page/start.js): a page somebody types on, and a list its own filters and switches read again, since
     a sync writes often, and a whole list should not be read again each time.

     The page of a member asks once, and the question waits at the server until there is something new (apps/4341.live.js). What others do stands so within a second on a page that says what it shows: views[name].shows gives the addresses
     it is made of, and a window over it says its own (overs, page/start.js). It is asked with the mark of each answer the page has, and answered once one of them is another; only that is read again then, and the whole page once a
     minute, for what the server cannot tell. A page that does not say what it is made of is answered once anything was written, after five seconds at the soonest. The numbers of the left menu that say what its member has to do are
     waited for on every page. It asks again as soon as what is new was read, and rests twice as long as that reading took. Whoever is not signed in asks every five seconds, and so does a page where something could not be read again
     yet since somebody is busy on it, or whose answer has no mark (typed words: question, page/start.js). */
  let pulseSeen = window.MENCH_PULSE || '', stale = false, syncing = false, pressed = false, siteSeen = JSON.stringify(window.MENCH_SITE || null);
  document.addEventListener('pointerdown', () => { pressed = true; }, true);
  for (const ev of ['pointerup', 'pointercancel']) document.addEventListener(ev, () => { pressed = false; }, true);
  function swap(html) {
    const main = $('main'), y = window.scrollY, on = document.activeElement, keyOf = x => x.getAttribute('data-fv') || x.getAttribute('href'), focus = on && main.contains(on) ? keyOf(on) : null;      // a link, or the value of a field
    const like = () => focus ? [...main.querySelectorAll('a, button')].filter(x => keyOf(x) === focus) : [], nth = like().indexOf(on);
    let key = '', top = 0;
    if (y > 0) for (const el of main.querySelectorAll('[data-go]')) { const r = el.getBoundingClientRect(); if (r.bottom > 60) { key = el.dataset.go; top = r.top; break; } }
    drawPage(html); skillBar(route()[0], turn); tabsDrawn();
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
  const WAITS = 20, AGAIN = 60000, waits = { ctl: null, run: null, soon: 0, read: 0, nums: '' };      // how many seconds a question waits, and after how many milliseconds a page that waits is read again all the same; the question that waits now, and the whole of it with what follows; when the page was read last; and the numbers of the left menu it was asked about
  const showsOf = () => { const v = ME && views[route()[0]]; return (v && v.shows && v.shows()) || []; }, overShows = f => (f.shows && f.shows()) || [], showsNow = () => { const own = showsOf(); return own.length ? [...new Set([...own, ...overs.flatMap(overShows)])] : []; };
  // Nobody waits for it any more: the page is another, or is to be read again now
  const waitNoMore = () => { if (waits.ctl) waits.ctl.abort(); }, waitSoon = ms => { clearTimeout(waits.soon); waits.soon = setTimeout(sync, ms); };
  // ...and it is asked anew, about what stands on the page by now. `path`: an address that answered otherwise, where it is one of these
  function waitAnew(path) { if (!ME || (path && !showsNow().includes(path))) return; waitNoMore(); waitSoon(200); }
  const waitNums = () => { if (waits.ctl && waits.nums !== JSON.stringify(numsWaiting())) waitAnew(); };      // (they were counted anew while it waits)
  async function pulseWaits(shows) {
    const ctl = waits.ctl = new AbortController(), says = { v: pulseSeen, n: nums.mark, l: LEGEND.mark, day: pfToday(), shows, nums: numsWaiting() }; waits.nums = JSON.stringify(says.nums);
    try { const r = await fetch('/api/pulse?wait=' + WAITS, { headers: asked({ accept: 'application/json', 'x-mench-shows': plainly(JSON.stringify(says)) }), signal: ctl.signal }); return r.ok ? await r.json() : null; } catch (e) { return null; } finally { if (waits.ctl === ctl) waits.ctl = null; }
  }
  async function sync() {
    if (document.hidden) return;
    if (waits.ctl) { if (!stale) return; waitNoMore(); await waits.run; }      // it waits for what is new: what is to be read now is not waited for
    if (!syncing) return waits.run = synced();
  }
  async function synced() {
    syncing = true; const from = Date.now(), had = new Map(showsNow().map(path => [path, marks.get(path)])), w = { waited: !!ME && !!pulseSeen && !stale && [...had.values()].every(Boolean), shows: [...had], anew: [], news: false, over: [], took: 0 };
    try { await syncOnce(w); } catch (e) { /* the next beat tries again */ }
    await Promise.all(w.over).catch(() => {}); syncing = false; if (!w.p || !w.waited || stale || w.anew.some(path => marks.get(path) === had.get(path) && showsNow().includes(path))) return;      // (somebody is busy on the page or in the window over it: with the next beat)
    const took = Date.now() - from; if (w.news || took > 1000) waitSoon(w.news ? Math.min(4000, Math.max(300, w.took * 2)) : 0);      // (an answer that came at once and says nothing new, as from a server that is about to go, is not asked for again at once)
  }
  async function syncOnce(w) {
      const { waited } = w, says = w.shows.length > 0, p = w.p = await (waited ? pulseWaits(w.shows) : ask('/api/pulse'));      // says: what it shows, so that the server tells it what of that is another
      if (!p) return;
      const did = (p.n || 0) !== nums.mark, moved = !!pulseSeen && p.v !== pulseSeen; if (waited) w.anew = p.anew || []; w.news = did || !!p.nums || w.anew.length > 0 || (moved && !says);
      if (did || (waited ? p.nums : moved)) menuNums();        // Mench moved, or its member did something on another device (page/menucount.js)
      // What things are called and the menus and lists made of them (LEGEND) carry a mark; the pulse repeats the mark of the
      // server's reading. They are read again only when the two differ: an intent, a reply or a view moves the pulse and leaves
      // the mark as it is, so a page asks for its menus again when one of them changed and at no other time.
      const named = !!p.l && p.l !== LEGEND.mark;
      if (!pulseSeen) { pulseSeen = p.v; if (!named) return; stale = true; }
      else if (waited && says ? w.anew.length || (moved && Date.now() - waits.read > AGAIN) : moved) {
        pulseSeen = p.v; const own = showsOf(); if (!w.anew.length || w.anew.some(path => own.includes(path))) stale = true;      // (what only a window over the page shows is read for that window alone)
        if (!pressed) for (const f of overs) if (!w.anew.length || !f.shows || overShows(f).some(path => w.anew.includes(path))) w.over.push(f());
      } else if (named || (did && !(waited && says) && route()[0] === 'messages')) stale = true;      // (what they read or marked as done on another device, the list of Messages says here too)
      pulseSeen = p.v;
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
      if (CURRENT.has(name) || (name === 'apps' && !arg)) { stale = false; if (renamed && name !== 'explore') render(); else if (frame) document.title = SITE.name; return; }      // (the page of one app is drawn again, the whole store is not)
      // a box someone is typing in (the one that adds to a list) and an open dropdown are not pulled from under them: the next beat tries again
      // (Spaces and Messages draw only what changed, and keep what is typed and where the caret is, so nothing there has to wait: an answer shows while the next message is being written. apps/5734145.page.js, apps/3541686.page.atonce.js)
      if (shown || holds.some(f => f()) || (!['spaces', 'messages'].includes(name) && document.activeElement && (/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName) || document.activeElement.isContentEditable) && ($('main').contains(document.activeElement) || ($('tdlg') && $('tdlg').contains(document.activeElement))))) return;
      const kept = ready, said = heard = [], began = Date.now();
      ready = null;
      let html, after;
      try { html = await (await viewAt(name))(arg); } finally { after = ready; ready = kept; if (heard === said) heard = null; }
      if (mine !== turn) return;                               // the reader moved on meanwhile, and that page was read fresh
      stale = false; waits.read = Date.now(); w.took = waits.read - began;
      if (!(views[name] && views[name].lays) && changedSince(began)) { stale = true; return; }      // (something was changed here that this reading may not know of: a page that does not lay it over what it reads, page/atonce.js, waits for the next one)
      if (said.join('\n') === read && !frame) return;          // the server answers as before: leave the page alone
      if (pressed || holds.some(f => f()) || window.getSelection().toString()) { stale = true; return; }      // (something was taken in hand while the page was read)
      if (grown && window.scrollY > 400) return offer();        // deep in a list that has grown: offer the latest; at its top, simply show it
      if (!(views[name] && views[name].patch && views[name].patch())) swap(html);      // (Messages and Spaces draw what changed in place)
      read = said.join('\n'); grown = false;
      if (after) after();
      watchMore();
  }
  function syncNow() { stale = true; if (syncing && !waits.ctl) setTimeout(syncNow, 200); else sync(); }      // now, and not with the next beat
  setInterval(sync, 5000);
  window.addEventListener('pageshow', async e => {
    if (!e.persisted) return;
    const me = await ask('/api/me');
    if (me && JSON.stringify(me.entity || null) !== JSON.stringify(ME)) { ME = me.entity || null; render(); }
  });
  function go(href, keep) { if (!keep && updateWaits()) return location.assign(href);      /* (the site was updated since this page was loaded: the next page is loaded whole, and is the new one; page/start.js) */
    if (sel.on && !keep) selStop(); history.pushState(null, '', href); if (!keep) window.scrollTo(0, 0); render(); }   // keep: stay where you are, for tabs lower on a page
  // Last of all, on the window: what an app answers itself, on the document, comes first, whenever its code came
  window.addEventListener('click', e => {
    if (!e.target.closest || e.target.closest('.dd, .ddmenu, dialog, [data-lbar], [data-act], [data-zoom], [data-left], .reply')) return;      // a dropdown, a dialog, a button, a box to type in: not a press on what lies under them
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
