  /* ---------- who to follow: five at the foot of the menu ----------
     The app @WhoToFollow. The AI apps come first, since following one is how it is connected; then the members most
     followed. Five are shown. Each follow keeps its row (now followed) and brings one more in under the list, up to ten. */
  const sug = { all: null, shown: 5, done: new Set(), busy: false, told: new Set() };
  // each entity listed to a signed-in member is told to the server once a page: shown twice without a follow, they give way to others
  function sugTell() {
    if (!ME || !sug.all) return;
    const fresh = sug.all.slice(0, sug.shown).map(x => x.handle).filter(h => !sug.told.has(h) && !sug.done.has(h));
    if (!fresh.length) return;
    fresh.forEach(h => sug.told.add(h));
    post('/api/shown', { entities: fresh }).catch(() => {});
  }
  const sugRow = x => { const on = sug.done.has(x.handle); return '<li><a href="/@' + esc(x.handle) + '" data-glance="@' + esc(x.handle) + '">' + avatar(x) + '<span><b>' + esc(x.name) + '</b><small>@' + esc(x.handle) + '</small></span></a>'
    + '<button type="button" class="btn small' + (on ? ' line' : '') + '" data-sfollow="' + esc(x.handle) + '"' + (x.ai ? ' data-ai' : '') + (on ? ' disabled' : '') + ' aria-label="' + esc(W('Follow')) + ' @' + esc(x.handle) + '">' + (on ? icon('check') : esc(W('Follow'))) + '</button></li>'; };
  // the list at the foot of the menu is an entry of the ledger's list of the menu too (marked foot): named and pictured by that entity, and gone where the list has no such entry
  const sugHtml = () => { const foot = chromeMenu.foot; if (!sug.all || !sug.all.length || (chromeMenu.ledgers && !foot)) return '';
    return '<h2><a href="' + (foot ? esc(foot.href) : urlOf('suggest')) + '">' + (foot ? coverIcon(foot.cover, 'user') : pic('WhoToFollow', 'user')) + '<span>' + esc(foot ? foot.name : W('WhoToFollow')) + '</span></a></h2><ul>' + sug.all.slice(0, sug.shown).map(sugRow).join('') + '</ul>'; };
  function sugDraw() {
    let box = $('sugg'); if (!box) { const rail = document.querySelector('.rail'); if (!rail) return; box = document.createElement('section'); box.id = 'sugg'; box.className = 'sugg'; rail.appendChild(box); }
    box.setAttribute('aria-label', chromeMenu.foot ? chromeMenu.foot.name : W('WhoToFollow')); box.innerHTML = wdgOn('whotofollow') ? sugHtml() : ''; box.hidden = !box.innerHTML; wdgOrder(box, 'whotofollow');
    if (!box.hidden && box.offsetParent !== null) sugTell();      // only what is on screen: on a narrow screen the menu, and the list in it, are hidden
  }
  /* The widgets under the menu: the ones the ledger lists under @LeftMenuWidgets, each on or off for this member on this
     site. AI Chats, Recently Created and Who to Follow are drawn as they were, when they are on; the others are read
     here, a few lines each, after everything else in the menu. */
  const wdg = { at: '', list: null, read: null };      // `read`: the widgets on their way, for a page that says which are on
  // (until the list has come, and for a visitor, who has none, Who to Follow is as the site has it: SITE.menu.foot)
  const wdgOn = key => { const w = wdg.list && wdg.list.find(x => x.key === key); return w ? !!w.on : key !== 'whotofollow' || !SITE.menu || !!SITE.menu.foot; };
  // Each widget stands where this member put it in the Left Menu Editor: the three drawn by their own code and the
  // ones drawn here are all boxes of the menu's one column, so each is given its place there, after everything
  // else in the menu.
  const wdgOrder = (el, key) => { const i = wdg.list ? wdg.list.findIndex(x => x.key === key) : -1; if (el) el.style.order = i < 0 ? '' : String(1000 + i); };
  function widgetsDraw() {
    let box = $('wdg'); const rail = document.querySelector('.rail');
    if (!ME || !rail) { if (box) box.hidden = true; return; }
    if (!box) { box = document.createElement('div'); box.id = 'wdg'; box.className = 'wdg'; }
    if (rail.lastElementChild !== box) rail.appendChild(box);      // after everything else in the menu
    const key = pulseSeen + ':' + ME.handle + ':' + location.host;
    if (wdg.at !== key) { wdg.at = key; wdg.read = get('/api/widgets').then(r => { if (r && r.widgets) { wdg.list = r.widgets; recentDraw(); aiChatsDraw(); if (!sug.all && wdgOn('whotofollow')) sugLoad(); else sugDraw(); widgetsDraw(); } }).catch(() => {}); }
    const row = x => '<li><a href="' + esc(x.href) + '" title="' + esc(x.title) + '"><span>' + (x.done ? icon('check') + ' ' : '') + esc(x.title) + (x.sub ? ' <small class="dim">' + esc(x.sub) + '</small>' : '') + '</span>' + (x.count !== undefined && x.count !== null ? '<b>' + esc(typeof x.count === 'number' ? n(x.count) : x.count) + '</b>' : '') + '</a></li>';
    box.innerHTML = (wdg.list || []).filter(w => w.on && Array.isArray(w.rows) && w.rows.length).map(w => '<section class="sugg recent" style="order:' + (1000 + wdg.list.indexOf(w)) + '" aria-label="' + esc(w.name) + '"><h2>' + (w.href ? '<a href="' + esc(w.href) + '">' : '<a>') + coverIcon(w.cover, 'grid') + '<span>' + esc(w.name) + '</span></a></h2><ul>' + w.rows.map(row).join('') + '</ul></section>').join('');
    box.hidden = !box.innerHTML;
  }
  /* Recently Created at the foot of the menu: the ten latest entities and intents the member made, one line each. An entity is its
     picture and its name; an intent is the first line of its words, with no hashtag. Its title leads to the app, which has
     all of them. A widget carries no x: it is turned on or off in the Left Menu Editor alone. Its number ends the line, at
     the far right; a plus, where a widget has one, stands just before the number. */
  const rc = { rows: null, total: 0, at: '' };
  const rcRow = x => x.kind === 'entity' ? '<li><a href="/@' + esc(x.handle) + '" data-glance="@' + esc(x.handle) + '" title="' + esc(x.name) + '">' + avatar(x) + '<span>' + esc(x.name) + '</span></a></li>'
    : '<li><a href="/' + esc(x.hashtag) + '" title="' + esc(x.line) + '"><span>' + esc(x.line) + '</span></a></li>';
  function recentDraw() {
    let box = $('recent'); const on = wdgOn('recentlycreated') ? chromeMenu.recent : null;
    if (!on) { if (box) box.hidden = true; return; }
    if (!box) { const rail = document.querySelector('.rail'); if (!rail) return; box = document.createElement('section'); box.id = 'recent'; box.className = 'sugg recent'; const s = $('sugg'); if (s) rail.insertBefore(box, s); else rail.appendChild(box); }
    wdgOrder(box, 'recentlycreated');
    const key = pulseSeen + ':' + (ME ? ME.handle : '');
    if (rc.at !== key) { rc.at = key; get('/api/created?n=10').then(r => { if (r && r.rows) { rc.rows = r.rows; rc.total = r.total; recentDraw(); } }).catch(() => {}); }
    box.setAttribute('aria-label', on.name);
    box.innerHTML = rc.rows && rc.rows.length ? '<h2><a href="' + esc(on.href) + '">' + coverIcon(on.cover, 'clock') + '<span>' + esc(on.name) + '</span></a><b>' + n(rc.total) + '</b></h2><ul>' + rc.rows.map(rcRow).join('') + '</ul>' : '';
    box.hidden = !box.innerHTML;
  }
  document.addEventListener('click', async e => {
    const more = e.target.closest('[data-recentmore]');
    if (more) { e.preventDefault(); more.disabled = true; const r = await get('/api/created?n=50&before=' + encodeURIComponent(more.dataset.recentmore)).catch(() => null);
      if (!r || !r.rows) { more.disabled = false; return; }
      $('rclist').insertAdjacentHTML('beforeend', r.rows.map(rcLine).join('')); if (r.more) { more.dataset.recentmore = r.more; more.disabled = false; } else more.parentNode.remove(); }
  });
  const rcLine = x => '<li class="' + x.kind + '"><a href="' + (x.kind === 'entity' ? '/@' + esc(x.handle) : '/' + esc(x.hashtag)) + '">' + (x.kind === 'entity' ? avatar(x) + '<span>' + esc(x.name) + '</span>' : '<span>' + esc(x.line) + '</span>') + '<time class="dim">' + (x.at ? ago(x.at) : '') + '</time></a></li>';
