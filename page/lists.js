  // https://mench.com/@3898679 Interface
  /* ---------- lists that go on ----------
     The next batch of a list loads by itself when the reader comes within a window's height of its end, on every list
     that has more: a profile's intents and links, an intent's links, the home feed. Nothing is pressed. */
  async function loadMore(b) {
    if (!b || b.disabled || !b.isConnected) return;
    b.disabled = true; b.textContent = Tx('SayLoadingMore4lxg', "Loading more…");
    const mine = turn;
    try {
      const u = await ask(b.dataset.more);
      if (mine !== turn || !b.isConnected) return;           // the reader has moved on
      if (!u) throw new Error('no answer');
      if (u.locked) return render();                        // the reader was signed out meanwhile: the page is drawn again as it now is for them
      const more = u.list ? u.list.more : u.more;           // an intent's list of links, or a profile's, the home feed's or Mench's
      const interactions = Array.isArray(u.rows) && u.tip !== undefined;      // a batch of interactions, on History
      const html = interactions ? await late('interactionRows', u) : u.list ? linkRows(u.list) : b.hasAttribute('data-bare') ? u.intents.map(homeCard).join('') : listOf(u);
      const into = b.dataset.into && $(b.dataset.into);
      if (into) into.insertAdjacentHTML('beforeend', html); else b.parentElement.insertAdjacentHTML('beforebegin', html);
      grown = true;
      if (more) { b.dataset.more = b.dataset.more.replace(/before=[^&]*/, 'before=' + encodeURIComponent(more)); b.disabled = false; b.textContent = Tx('SayLoadingMore4lxg', "Loading more…"); watchMore(); }
      else b.parentElement.remove();
    } catch (err) { b.disabled = false; b.classList.remove('automore'); b.textContent = W('SeeMore'); }      // left as a button to press; the next scroll does not hammer a server that is not answering
  }
  let moreEye = null;
  function watchMore() {
    decorate();                                              // every time a page or a batch is drawn: mark what this member has liked and saved
    selBar();                                                // and, for an administrator, offer to pick many of what is listed
    if (!('IntersectionObserver' in window)) return;
    if (moreEye) moreEye.disconnect();
    moreEye = new IntersectionObserver(seen => { for (const s of seen) if (s.isIntersecting) loadMore(s.target.querySelector('[data-more]')); }, { rootMargin: '0px 0px ' + Math.max(600, window.innerHeight) + 'px 0px' });
    document.querySelectorAll('#main .more').forEach(el => moreEye.observe(el));
  }
  document.addEventListener('click', e => { const b = e.target.closest('[data-more]'); if (b) loadMore(b); });
  /* No Show more button anywhere. The lists drawn with [data-more] loaded themselves already (watchMore), as Channels and
     Messages do; every other list's button is pressed by itself when the end of its list comes near the screen, and again
     while it stays near, and it reads "Loading more…" in place of a button. Pressed by hand it still works, should the browser
     not say what is in view. */
  const AUTO_MORE = '[data-drvmore],[data-agrmore],[data-invmore],[data-aimore],[data-recentmore],[data-lvmore],[data-pfpmore],[data-pfrmore],[data-pmsmore],[data-lmemore],[data-xmore],[data-rnmore],[data-upmore],[data-sapmore],[data-stmore],[data-skmore]';
  const autoNear = b => { const r = b.getBoundingClientRect(); return r.width + r.height > 0 && r.top < window.innerHeight + Math.max(600, window.innerHeight); };
  async function autoPump(b) {
    if (b.dataset.pumping) return; b.dataset.pumping = '1';
    try {
      for (let i = 0; i < 25 && b.isConnected && autoNear(b); i++) {
        if (b.disabled) { await new Promise(r => setTimeout(r, 250)); continue; }
        const before = b.outerHTML; b.click();
        // until it has loaded: the button gone, replaced, enabled again or changed
        for (let t = 0; t < 80 && b.isConnected && (b.disabled || b.outerHTML === before); t++) await new Promise(r => setTimeout(r, 200));
        if (b.isConnected && b.outerHTML === before && !b.disabled) break;      // nothing came: left for a scroll or a press
        grown = true;                                         // the list has grown: Mench moving does not draw it back to its first part under the reader
      }
    } finally { delete b.dataset.pumping; }
  }
  const autoEye = 'IntersectionObserver' in window ? new IntersectionObserver(seen => { for (const x of seen) if (x.isIntersecting) autoPump(x.target); }, { rootMargin: '0px 0px ' + Math.max(600, window.innerHeight) + 'px 0px' }) : null;
  function autoWatch(root) {
    if (!autoEye || !root.querySelectorAll) return;
    const found = root.matches && root.matches(AUTO_MORE) ? [root] : [...root.querySelectorAll(AUTO_MORE)];
    for (const b of found) { if (b.dataset.auto) continue; b.dataset.auto = '1'; b.classList.add('automore'); if (b.tagName === 'BUTTON') b.textContent = Tx('SayLoadingMore4lxg', "Loading more…"); autoEye.observe(b); }
  }
  if (autoEye) new MutationObserver(ms => { for (const m of ms) for (const n of m.addedNodes) if (n.nodeType === 1) autoWatch(n); }).observe(document.documentElement, { childList: true, subtree: true });
  document.addEventListener('click', e => { const nu = e.target.closest('[data-newentity]'); if (nu) { e.preventDefault(); e.stopPropagation(); late('newEntity', nu.dataset.of ? { of: nu.dataset.of, side: nu.dataset.side } : null); } }, true);
  document.addEventListener('keydown', e => {
    const typing = /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName) || document.activeElement.isContentEditable;
    if (busy()) return;
    const bare = !typing && !e.metaKey && !e.ctrlKey && !e.altKey;
    // Cmd-K: search (S is below); "/": the apps
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      const box = $('xq');
      if (box) { box.focus(); box.select(); } else go(urlOf('explore'));
    } else if (bare && e.key === '/') { e.preventDefault(); const box = $('appq'); if (box) box.focus(); else go(urlOf('apps')); }
    // N: a new intent, for anyone signed in. U: a new entity, where the New Entity button is shown. Each does what its button in the
    // menu does
    else if (bare && !e.repeat && ME && e.key.toLowerCase() === 'n') { e.preventDefault(); composer(); }
    else if (bare && !e.repeat && ME && $('memberbtn') && !$('memberbtn').hidden && e.key.toLowerCase() === 'u') { e.preventDefault(); late('newEntity', null); }
  });
