  /* ---------- Notifications (@Notifications) ----------
     What others did that concerns the member, as the ledger holds it: tasks that name them, messages, mentions, replies to
     their intents, new followers. Opening the page marks them seen (a View Entity of @Notifications); the bell counts the rest. */
  /* ---------- the number beside each entry of the left menu (menucount.js) ----------
     The server says what each entry counts, by the handle its app was born with; the page asks for the entries it drew, at most
     every twenty seconds, and draws each number at the entry's right edge (on the icon's corner when the menu is folded; in a
     phone's bar only what is new). Every number is the same gray, and zero shows as 0, except on an icon's corner (the folded
     menu, a phone's bar), where a 0 would only crowd the icon. A number that could not be read shows nothing. A large number is
     shortened, whole where the pointer rests.
     Messages: every pending conversation a connection brought in, and each chat where others wrote since the member last wrote there or saw it, on any device (server.js, messages). */
  let menuNumsGot = { counts: {}, kinds: {}, means: {}, chats: null }, menuNumsAt = 0, menuNumsWho = 0;
  const chatSeen = {};                                       // the chats opened on this page: their number goes at once, before the server has counted the views of their messages
  function chatLooked(key, msgs) {
    const top = Math.max(0, ...(msgs || []).map(m => Number(m.id) || 0)); if (!key || !top || (chatSeen[key] || 0) >= top) return;
    chatSeen[key] = top; menuPaint();
  }
  const partNums = {};                                       // the numbers of the tabs that are parts of the app in front (page/start.js), as its page read them last: { a tab's key: its number }
  function menuPaint() {
    const g = menuNumsGot;
    // Messages: every pending conversation a connection brought in, and each chat with something unread
    const unread = () => g.chats ? g.chats.filter(ch => ch.ids.some(id => Number(id) > (chatSeen[ch.key] || 0))).length : null;
    const val = k => k === 'messages' ? (Number.isFinite(g.counts.messages) || g.chats ? (Number(g.counts.messages) || 0) + (unread() || 0) : null) : g.counts[k];
    document.querySelectorAll('[data-mkey]').forEach(a => {
      const k = a.dataset.mkey, b = a.querySelector('[data-mnum]'); if (!b) return;
      const v = ME ? val(k) : null, isNew = g.kinds[k] === 'new', inBar = !!a.closest('#tabbar');
      b.hidden = !Number.isFinite(v) || (inBar && (!isNew || !v)) || (k === 'notifications' && inBar);      // the bar keeps the bell's own badge
      if (b.hidden) return;
      b.textContent = isNew && v > 99 && (inBar || k !== 'messages') ? '99+' : k === 'channels' ? Math.round(Number(v) * 10) + '%' : k === 'listingchannels' || k === 'licenses' ? Math.round(Number(v)) + '%' : shortNum(v); b.classList.toggle('new', isNew); b.classList.toggle('zero', !v);      // Ratings: the average out of 10 as a share of a perfect 10, 8.1 as 81%
      // where the pointer rests: what the number is, in words, and the whole number
      const said = g.means[k] ? g.means[k] + ': ' + Number(v).toLocaleString() : Number(v).toLocaleString();
      b.title = said; b.setAttribute('aria-label', said);
    });
    document.querySelectorAll('#main .apptabs [data-part]').forEach(b => { const v = partNums[b.dataset.part]; b.hidden = !Number.isFinite(v); if (!b.hidden) { b.textContent = shortNum(v); b.title = v.toLocaleString(); } });
    tabInSight();
  }
  async function menuNums(force) {
    if (!ME) return;
    if (menuNumsWho !== ME.id) { menuNumsGot = { counts: {}, kinds: {}, means: {}, chats: null }; menuNumsWho = ME.id; }
    if (!force && Date.now() - menuNumsAt < 20000) return;
    menuNumsAt = Date.now();
    const keys = [...new Set([...document.querySelectorAll('[data-mkey]')].map(a => a.dataset.mkey).filter(k => k && k !== 'notifications'))];
    if (!keys.length) return;
    const who = ME.id, r = await ask('/api/menucounts?for=' + keys.map(encodeURIComponent).join(',') + '&day=' + pfToday()).catch(() => null);
    if (!r || !r.counts || !ME || ME.id !== who) return;
    Object.assign(menuNumsGot.counts, r.counts); Object.assign(menuNumsGot.kinds, r.kinds || {}); Object.assign(menuNumsGot.means, r.means || {}); if (r.chats) menuNumsGot.chats = r.chats;
    menuPaint();
  }
  // the row of an app's tabs was just drawn: each says its number, the ones known at once and the rest once they are asked for
  function tabsDrawn() {
    const row = document.querySelector('#main .apptabs'); if (!row) return;
    menuPaint(); if ([...row.querySelectorAll('[data-mkey]')].some(a => !(a.dataset.mkey in menuNumsGot.counts))) menuNums(true);
  }
  // Where that row is wider than the page the open tab stands in its middle, and again as the numbers widen it, until the reader moves the row
  function tabInSight() {
    const row = document.querySelector('#main .apptabs'), on = row && row.querySelector('[aria-current]'); if (!on || (row.dataset.at && Math.abs(row.scrollLeft - row.dataset.at) > 1)) return;
    row.scrollLeft = on.offsetLeft - row.offsetLeft + (on.offsetWidth - row.clientWidth) / 2; row.dataset.at = row.scrollLeft;
  }
  setInterval(() => { if (document.visibilityState === 'visible') menuNums(); }, 60000);
  let bellAt = 0;
  async function bell(force) {
    if (!ME) return;
    if (!force && Date.now() - bellAt < 4000) return;
    bellAt = Date.now();
    const r = await ask('/api/notifications/count').catch(() => null), n = r && r.unread ? r.unread : 0;
    document.querySelectorAll('[data-nbadge]').forEach(b => { b.hidden = !n; b.textContent = n > 9 ? '9+' : String(n); });
    if (r) menuNumsGot.counts.notifications = n; menuNumsGot.kinds.notifications = 'new'; menuPaint();      // none unread: 0
    document.querySelectorAll('a[href="' + urlOf('notifications') + '"]').forEach(a => a.setAttribute('aria-label', n ? Tx('SayNew5p47', "{}, {} new", W('Notifications'), n) : W('Notifications')));
  }
