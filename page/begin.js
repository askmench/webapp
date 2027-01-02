  // https://mench.com/@3898679 Interface
  /* The keys and the presses every page hears, and how a page begins: it is the last of the shared parts. */
  const busy = () => !!document.querySelector('dialog[open]');      // an editor or a question is on screen: the page under it stays where it is
  /* The keys that open something: which opens what is said on Mench (LEGEND.keys, apps/3898679.keys.js). One by itself is heard where nothing is being typed, one with Cmd or Ctrl everywhere. New opens its
     window for every member, whether or not its button is in their menu, and New Entity for whoever has its button there; a page that is open already gives the pointer to its line of search, where it has one; and anything else is gone to. */
  document.addEventListener('keydown', e => {
    if (busy() || e.altKey || !e.key) return;
    const key = (e.metaKey || e.ctrlKey ? 'cmd+' : '') + e.key.toLowerCase(), x = (LEGEND.keys || []).find(k => k.keys.includes(key)), t = document.activeElement; if (!x || (key.length === 1 && t && (/INPUT|TEXTAREA|SELECT/.test(t.tagName) || t.isContentEditable))) return;
    const opens = x.to === 'new:intent' ? ME && (() => composer()) : x.to === 'new:entity' ? ME && $('memberbtn') && !$('memberbtn').hidden && (() => late('newEntity', null)) : () => {
      const [view] = route(), at = String(APP_VIEWS[overOf(view) || view] || view).toLowerCase(), line = at === x.born && $('main').querySelector('input[type="search"]'); if (line) { line.focus(); line.select(); } else go(x.to); };
    if (!opens) return; e.preventDefault(); if (!e.repeat) opens();
  });
  document.addEventListener('keydown', e => { if (e.key === 'ArrowDown' && views.focusTag && route()[0] === 'intent' && !busy() && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) { e.preventDefault(); late('focusOpen', views.focusTag); } });
  let y0 = null;
  document.addEventListener('touchstart', e => { y0 = e.touches[0].clientY; }, { passive: true });
  document.addEventListener('touchend', e => {
    if (y0 === null || route()[0] !== 'intent' || !views.focusTag || busy()) return;
    const atEnd = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4;
    if (atEnd && y0 - e.changedTouches[0].clientY > 80) late('focusOpen', views.focusTag);
    y0 = null;
  }, { passive: true });
  document.addEventListener('error', e => { const img = e.target; if (img.tagName === 'IMG' && img.dataset.letter) img.replaceWith(img.dataset.letter); }, true);   // a picture that is gone
  document.addEventListener('visibilitychange', () => { if (document.hidden) { waitNoMore(); return meKeep(); } if (live) beat(); sync(); });
  window.addEventListener('popstate', () => { const d = $('dlg'); if (d && d.open) d.close(); backs.forEach(f => f()); render(); });

  const fromSnap = () => { if (/^#(compose|keep|lead)=/.test(location.hash)) late('snapFromHash'); };      // an intent started by Mench for Chrome (apps/7722704.page.snap.js)
  window.addEventListener('hashchange', fromSnap);
  /* The page is drawn once it knows who is reading: drawn before, a member-only page showed the sign-in screen for a moment to someone who was signed in. Whether anybody is signed in, the page is told as it is sent
     (MENCH_FOR), and of a member the browser keeps what the server last said of this very sign-in. So the page and the menu stand at once, also in the minute after an update of the site, when who is reading was said
     twenty seconds later. What the server says then takes its place: all of it is drawn again where nobody or somebody else is signed in, and else the menu, and the next beat (sync, page/current.js) reads what the page shows once
     more. Where no answer came, or they changed something themselves while it was on its way, the next beat asks. If no answer comes and nothing was kept, the page is drawn for a visitor. */
  { const was = meKept(), begin = () => { render(); fromSnap(); }, said = () => JSON.stringify(ME), sure = !!was || window.MENCH_FOR === 'nobody'; if (sure) { ME = was; begin(); } const had = said();
    (window.MENCH_ME || get('/api/me')).catch(() => null).then(r => { const now = (r && r.entity) || null;
      if (!sure) { ME = now; if (r) meKeep(); return begin(); }
      if (r && JSON.stringify(now) === said()) return; stale = true; if (!r || said() !== had) return;
      const other = !now || !ME || now.id !== ME.id; ME = now; meKeep(); if (other) render(); else menuDraw(route()[0]); }); }
