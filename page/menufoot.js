  // https://mench.com/@7661211 Left Menu Widgets
  /* ---------- who to follow: a few at the foot of the menu ----------
     The app @WhoToFollow. The AI apps come first, since following one is how it is connected; then the members most
     followed. As many are shown as Mench says (`lines`). Each follow keeps its row (now followed) and brings one more in under the list, up to twice as many. */
  const sug = { all: null, shown: 0, lines: 0, done: new Set(), busy: false, told: new Set() };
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
  // the list at the foot of the menu is an entry of Mench's list of the menu too (marked foot): named and pictured by that entity, and gone where the list has no such entry
  const sugHtml = () => { const foot = chromeMenu.foot; if (!sug.all || !sug.all.length || !foot) return '';
    return '<h2><a href="' + esc(foot.href) + '">' + coverIcon(foot.cover, 'user') + '<span>' + esc(foot.name) + '</span></a></h2><ul>' + sug.all.slice(0, sug.shown).map(sugRow).join('') + '</ul>'; };
  const sugLoaded = () => { late('sugLoad').catch(() => {}); };      // (read by the app itself: apps/3895642.page.js)
  const sugAgain = () => { if (sug.all && !sug.done.size) sugLoaded(); };      // followed or unfollowed elsewhere: the list is read again, unless it is mid-way through growing
  const stepDone = () => { if (route()[0] === 'firststeps') late('firstTick').catch(() => {}); };      // First Steps, where it is on screen, marks what was just done (apps/3901319.page.js)
  function sugDraw() {
    let box = $('sugg'); if (!box) { const rail = document.querySelector('.rail'); if (!rail) return; box = document.createElement('section'); box.id = 'sugg'; box.className = 'sugg'; rail.appendChild(box); }
    box.setAttribute('aria-label', (chromeMenu.foot || {}).name || ''); box.innerHTML = wdgOn('whotofollow') ? sugHtml() : ''; box.hidden = !box.innerHTML; wdgOrder(box, 'whotofollow');
    if (!box.hidden && box.offsetParent !== null) sugTell();      // only what is on screen: on a narrow screen the menu, and the list in it, are hidden
  }
  /* The widgets under the menu: whatever Mench has under @LeftMenuWidgets, each on or off for this member on this
     site, with as many lines as it says there. AI Chats, Recently Created and Who to Follow are drawn by code of their own, when they are on; the others are read
     here in one go, whatever they are of (apps/7661211.js), after everything else in the menu. */
  const wdg = { at: '', list: null, read: null };      // `read`: the widgets on their way, for a page that says which are on
  /* The lists at the foot, and the numbers their titles begin with, follow Mench as the menu's own numbers do (page/menucount.js): they are read
     again as a page is drawn, at once where the member did something (nums.mark: the first one the page hears is of when it opened, and brings nothing new), and else every twenty seconds at the most while Mench moves.
     Only while they are on screen, and only what reads differently is drawn, never under a pointer that is down. */
  const foot = { at: 0, mark: '' }, footKey = () => (ME ? ME.handle : '') + ':' + (nums.mark === nums.first ? '' : nums.mark) + ':' + pulseSeen, footPut = (box, html) => { if (box.said !== html && !pressed) { box.said = html; box.innerHTML = html; } box.hidden = !html; };
  function footAgain() {
    if ((foot.mark === nums.mark && Date.now() - foot.at < 20000) || !['recent', 'aichats', 'wdg'].some(id => $(id) && $(id).getClientRects().length)) return;
    foot.mark = nums.mark; foot.at = Date.now(); recentDraw(); aiChatsShow(); widgetsDraw();
  }
  // (until the list has come it is as the menu said that came with the page: ME.menu.foot, and for a visitor, who has Who to Follow at the most, SITE.menu.foot)
  const wdgOn = key => { const w = wdg.list && wdg.list.find(x => x.key === key); return w ? !!w.on : ME ? ((ME.menu || {}).foot || []).includes(key) : key === 'whotofollow' && !!(SITE.menu || {}).foot; };
  // A widget's title begins with how many it counts, all in one: "78 AI Chats", "1 AI Chat". One that counts nothing, and one that has none yet, is its name alone
  const wdgTitle = (key, name, count) => { const w = count === 1 && wdg.list && wdg.list.find(x => x.key === key); return (count ? n(count) + ' ' : '') + esc((w && w.one) || name); };
  // Each widget stands where this member put it in the Left Menu Editor: the three drawn by their own code and the
  // ones drawn here are all boxes of the menu's one column, so each is given its place there, after everything
  // else in the menu.
  const wdgOrder = (el, key) => { const i = wdg.list ? wdg.list.findIndex(x => x.key === key) : -1; if (el) el.style.order = i < 0 ? '' : String(1000 + i); };
  const aiChatsShow = () => { if (wdgOn('aichats') || $('aichats')) late('aiChatsDraw').catch(() => {}); };      // (drawn by its app: apps/5992479.page.js)
  function widgetsDraw() {
    let box = $('wdg'); const rail = document.querySelector('.rail');
    if (!ME || !rail) { if (box) box.hidden = true; return; }
    if (!box) { box = document.createElement('div'); box.id = 'wdg'; box.className = 'wdg'; }
    if (rail.lastElementChild !== box) rail.appendChild(box);      // after everything else in the menu
    const key = footKey();
    if (wdg.at !== key) { wdg.at = key; wdg.read = ask('/api/widgets').then(r => { if (r && r.widgets) { wdg.list = r.widgets; recentDraw(); aiChatsShow(); if (!sug.all && wdgOn('whotofollow')) sugLoaded(); else sugDraw(); widgetsDraw(); } }); }
    // A line leads to its own page, or to the conversation it is of, and else where the title does (`to`). A stay and a review open in the window their app has for them: it answers the press, and its code comes for it (page/bring.js).
    // At its right stands a number, or when it is: a day to come, or how long ago
    const says = x => (x.day ? esc(dueLabel(x.day)) : typeof x.count === 'number' ? n(x.count) : x.count ? esc(x.count) : x.at ? ago(x.at) : '');
    const row = (x, to) => { const right = says(x), line = '<span>' + (x.done ? icon('check') + ' ' : '') + esc(x.title) + (x.sub ? ' <small class="dim">' + esc(x.sub) + '</small>' : '') + '</span>' + (right ? '<b>' + right + '</b>' : '');
      if (x.opens) return '<li><button type="button" class="mline"' + (x.opens === 'booking' ? ' data-pfbook="' + esc(x.h) + '"' : ' data-rtopen="' + esc(x.h) + '"') + ' title="' + esc(x.title) + '">' + line + '</button></li>';
      return '<li><a href="' + esc(x.chat ? chatHref(x.chat[0] === '@' ? x.chat : 'in:' + x.chat) : x.href || to) + '" title="' + esc(x.title) + '"' + (x.handle ? ' data-glance="@' + esc(x.handle) + '">' + avatar({ cover: x.cover, name: x.title, handle: x.handle }) : '>') + line + '</a></li>'; };
    footPut(box, (wdg.list || []).filter(w => w.on && Array.isArray(w.rows) && w.rows.length).map(w => '<section class="sugg recent" style="order:' + (1000 + wdg.list.indexOf(w)) + '" aria-label="' + esc(w.name) + '"><h2>' + (w.href ? '<a href="' + esc(w.href) + '">' : '<a>') + coverIcon(w.cover, w.key[0] === '#' ? 'hashtag' : 'at') + '<span>' + wdgTitle(w.key, w.name, w.total) + '</span></a></h2><ul>' + w.rows.map(x => row(x, w.href || '')).join('') + '</ul></section>').join(''));
  }
  /* Recently Created at the foot of the menu: the latest entities and intents the member made, one line each. An entity is its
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
    const key = footKey();
    if (rc.at !== key) { rc.at = key; ask('/api/created').then(r => { if (r && r.rows) { rc.rows = r.rows; rc.total = r.total; recentDraw(); } }); }
    box.setAttribute('aria-label', on.name);
    footPut(box, rc.rows && rc.rows.length ? '<h2><a href="' + esc(on.href) + '">' + coverIcon(on.cover, 'clock') + '<span>' + wdgTitle('recentlycreated', on.name, rc.total) + '</span></a></h2><ul>' + rc.rows.map(rcRow).join('') + '</ul>' : '');
  }
