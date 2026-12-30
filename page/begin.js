  // https://mench.com/@3898679 Interface
  /* The keys and the presses every page hears, and how a page begins: it is the last of the shared parts. */
  const busy = () => !!document.querySelector('dialog[open]');      // an editor or a question is on screen: the page under it stays where it is
  // S goes to the search box, from anywhere a letter is not being typed
  document.addEventListener('keydown', e => {
    if ((e.key !== 's' && e.key !== 'S') || e.metaKey || e.ctrlKey || e.altKey || busy()) return;
    const t = document.activeElement; if (t && (/INPUT|TEXTAREA|SELECT/.test(t.tagName) || t.isContentEditable)) return;
    e.preventDefault();
    const box = $('xq'); if (box) { box.focus(); box.select(); return; }
    go(urlOf('explore')); const wait = setInterval(() => { const b = $('xq'); if (b) { clearInterval(wait); b.focus(); } }, 40); setTimeout(() => clearInterval(wait), 3000);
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
  document.addEventListener('visibilitychange', () => { if (document.hidden) return; if (live) beat(); sync(); });
  window.addEventListener('popstate', () => { const d = $('dlg'); if (d && d.open) d.close(); backs.forEach(f => f()); render(); });

  const fromSnap = () => { if (/^#(compose|keep)=/.test(location.hash)) late('snapFromHash'); };      // an intent started by Mench for Chrome (apps/7722704.page.snap.js)
  window.addEventListener('hashchange', fromSnap);
  // The page is drawn once it knows who is reading. Drawn before, a member-only page showed the sign-in screen for a
  // moment to someone who was signed in. If the answer does not come, it is drawn for a visitor.
  (window.MENCH_ME || get('/api/me')).then(r => { ME = (r && r.entity) || null; }, () => {}).then(() => { started = true; render(); fromSnap(); });
