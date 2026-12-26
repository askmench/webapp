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
  /* Pins: the entities and intents a member pinned in their own left menu, under its apps. An entity is its picture, its name and
     the number of intents it wrote; an intent is its hashtag alone and the number of intents in the tree it leads to. A press
     opens it. They are added and taken out in the menu's own window (the cog). */
  const pins = { rows: null, at: '' };
  const pinRow = x => x.kind === 'entity' ? '<li><a href="/@' + esc(x.handle) + '" title="' + esc(x.name) + '">' + avatar(x) + '<span>' + esc(x.name) + '</span><b>' + n(x.count) + '</b></a></li>'
    : '<li><a href="/' + esc(x.hashtag) + '" title="#' + esc(x.hashtag) + '">' + icon('hashtag') + '<span>' + esc(x.hashtag) + '</span><b>' + n(x.count) + '</b></a></li>';
  function pinsDraw() {
    let box = $('pins');
    if (box) box.hidden = true;
    return;                                                   // (pins stand among the menu's entries, in the one order)
    if (!ME) { if (box) box.hidden = true; return; }
    if (!box) { const rail = document.querySelector('.rail'); if (!rail) return; box = document.createElement('section'); box.id = 'pins'; box.className = 'sugg recent pins'; const s = $('recent') || $('sugg'); if (s) rail.insertBefore(box, s); else rail.appendChild(box); }
    const key = pulseSeen + ':' + ME.handle;
    if (pins.at !== key) { pins.at = key; get('/api/pins').then(r => { if (r && r.pins) { pins.rows = r.pins; pinsDraw(); } }).catch(() => {}); }
    box.setAttribute('aria-label', Tx('SayPinned', "Pinned"));
    box.innerHTML = pins.rows && pins.rows.length ? '<h2><a href="#" data-menuedit>' + icon('thumbtack') + '<span>' + Hx('SayPinned', "Pinned") + '</span></a></h2><ul>' + pins.rows.map(pinRow).join('') + '</ul>' : '';
    box.hidden = !box.innerHTML;
  }
  /* The widgets under the menu: the ones the ledger lists under @LeftMenuWidgets, each on or off for this member on this
     site. AI Chats, Recently Created and Who to Follow are drawn as they were, when they are on; the others are read
     here, a few lines each, after everything else in the menu. */
  const wdg = { at: '', list: null };
  const wdgOn = key => { const w = wdg.list && wdg.list.find(x => x.key === key); return w ? !!w.on : true; };
  // A widget's title begins with how many it counts, all in one: "78 AI Chats", "1 AI Chat". One that counts nothing, and one that has none yet, is its name alone
  const wdgTitle = (key, name, count) => { const w = count === 1 && wdg.list && wdg.list.find(x => x.key === key); return (count ? n(count) + ' ' : '') + esc((w && w.one) || name); };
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
    if (wdg.at !== key) { wdg.at = key; get('/api/widgets').then(r => { if (r && r.widgets) { wdg.list = r.widgets; recentDraw(); aiChatsDraw(); sugDraw(); widgetsDraw(); } }).catch(() => {}); }
    const row = x => '<li><a href="' + esc(x.href) + '" title="' + esc(x.title) + '"><span>' + (x.done ? icon('check') + ' ' : '') + esc(x.title) + (x.sub ? ' <small class="dim">' + esc(x.sub) + '</small>' : '') + '</span>' + (x.count !== undefined && x.count !== null ? '<b>' + esc(typeof x.count === 'number' ? n(x.count) : x.count) + '</b>' : '') + '</a></li>';
    box.innerHTML = (wdg.list || []).filter(w => w.on && Array.isArray(w.rows) && w.rows.length).map(w => '<section class="sugg recent" style="order:' + (1000 + wdg.list.indexOf(w)) + '" aria-label="' + esc(w.name) + '"><h2>' + (w.href ? '<a href="' + esc(w.href) + '">' : '<a>') + coverIcon(w.cover, 'grid') + '<span>' + wdgTitle(w.key, w.name, w.total) + '</span></a></h2><ul>' + w.rows.map(row).join('') + '</ul></section>').join('');
    box.hidden = !box.innerHTML;
  }
  document.addEventListener('click', e => { if (e.target.closest('[data-menuedit]')) { e.preventDefault(); menuEdit(); } });
  /* Recently Created at the foot of the menu: the ten latest entities and intents the member made, one line each. An entity is its
     picture and its name; an intent is the first line of its words, with no hashtag. Its title leads to the app, which has
     all of them. A widget carries no x: it is turned on or off in the Left Menu Editor alone. Its number begins its title; a
     plus, where a widget has one, stands at the far right, in line with the numbers of the menu above. */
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
    box.innerHTML = rc.rows && rc.rows.length ? '<h2><a href="' + esc(on.href) + '">' + coverIcon(on.cover, 'clock') + '<span>' + wdgTitle('recentlycreated', on.name, rc.total) + '</span></a></h2><ul>' + rc.rows.map(rcRow).join('') + '</ul>' : '';
    box.hidden = !box.innerHTML;
  }
  const recentSet = async show => { const r = await post('/api/act', { verb: 'block', entity: H('RecentlyCreated'), on: !show }).catch(() => null);
    if (!r || r.ok === false) return toast((r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"));
    const me = await ask('/api/me'); if (me && me.entity) ME = me.entity; render(); };
  document.addEventListener('click', async e => {
    if (e.target.closest('[data-recenton]')) { e.preventDefault(); return recentSet(true); }
    const more = e.target.closest('[data-recentmore]');
    if (more) { e.preventDefault(); more.disabled = true; const r = await get('/api/created?n=50&before=' + encodeURIComponent(more.dataset.recentmore)).catch(() => null);
      if (!r || !r.rows) { more.disabled = false; return; }
      $('rclist').insertAdjacentHTML('beforeend', r.rows.map(rcLine).join('')); if (r.more) { more.dataset.recentmore = r.more; more.disabled = false; } else more.parentNode.remove(); }
  });
  const rcLine = x => '<li class="' + x.kind + '"><a href="' + (x.kind === 'entity' ? '/@' + esc(x.handle) : '/' + esc(x.hashtag)) + '">' + (x.kind === 'entity' ? avatar(x) + '<span>' + esc(x.name) + '</span>' : '<span>' + esc(x.line) + '</span>') + '<time class="dim">' + (x.at ? ago(x.at) : '') + '</time></a></li>';
