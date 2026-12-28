  /* ---------- Notifications (@Notifications) ----------
     What others did that concerns the member, as the ledger holds it: tasks that name them, messages, mentions, replies to
     their intents, new followers. Opening the page marks them seen (a View Entity of @Notifications); the bell counts the rest. */
  /* ---------- the number beside each entry of the left menu (menucount.js) ----------
     The server says what each entry counts, by the handle its app was born with; the page asks for the entries it drew and draws each number at
     the entry's right edge (on the icon's corner when the menu is folded; in a phone's bar only what is new). It asks as a page is drawn, at once
     after whatever it writes (post, page/start.js), and as soon as the ledger moved, which it hears within five seconds (sync, page/current.js): the
     server counts again only what may have changed, and says when to ask once more. So no number waits for the page to be loaded again. Every number is the same gray, and zero shows as 0, except on an icon's corner (the folded
     menu, a phone's bar), where a 0 would only crowd the icon. A number that could not be read shows nothing. A large number is
     shortened, whole where the pointer rests.
     Messages: every pending conversation a connection brought in, and each chat where others wrote since the member last wrote there or saw it, on any device (server.js, messages).
     Notifications: what is new, on the bell itself too where the menu is folded and in a phone's bar. */
  let menuNumsGot = { counts: {}, kinds: {}, means: {}, chats: null }, menuNumsWho = 0;
  const nums = { busy: false, more: false, next: 0, mark: 0 };      // asked for just now; asked for again meanwhile; the clock for the next time; when the member last did something, as the server knew it when it last answered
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
      const v = ME ? val(k) : null; if ('whileany' in a.dataset) a.hidden = !(v > 0);      // (a tab that is there only while it has something: WHILE_ANY, page/start.js)
      const isNew = g.kinds[k] === 'new', inBar = !!a.closest('#tabbar');
      b.hidden = !Number.isFinite(v) || (inBar && (!isNew || !v)) || (k === 'notifications' && inBar);      // the bar keeps the bell's own badge
      if (b.hidden) return;
      b.textContent = isNew && v > 99 && (inBar || k !== 'messages') ? '99+' : k[0] === '/' ? n(v) : k === 'channels' ? Math.round(Number(v) * 10) + '%' : k === 'listingchannels' || k === 'licenses' ? Math.round(Number(v)) + '%' : shortNum(v); b.classList.toggle('new', isNew); b.classList.toggle('zero', !v);      // Ratings: the average out of 10 as a share of a perfect 10, 8.1 as 81%
      // where the pointer rests: what the number is, in words, and the whole number
      const said = g.means[k] ? g.means[k] + ': ' + Number(v).toLocaleString() : Number(v).toLocaleString();
      b.title = said; b.setAttribute('aria-label', said);
    });
    document.querySelectorAll('#main .apptabs [data-part]').forEach(b => { const v = partNums[b.dataset.part]; b.hidden = !Number.isFinite(v); if (!b.hidden) { b.textContent = shortNum(v); b.title = v.toLocaleString(); } });
    const news = Number(ME && g.counts.notifications) || 0;
    document.querySelectorAll('[data-nbadge]').forEach(b => { b.hidden = !news; b.textContent = news > 9 ? '9+' : String(news); });
    document.querySelectorAll('a[href="' + urlOf('notifications') + '"]').forEach(a => a.setAttribute('aria-label', news ? Tx('SayNew5p47', "{}, {} new", W('Notifications'), news) : W('Notifications')));
    tabInSight();
  }
  async function menuNums() {
    if (!ME) return;
    if (menuNumsWho !== ME.id) { menuNumsGot = { counts: {}, kinds: {}, means: {}, chats: null }; menuNumsWho = ME.id; }
    if (nums.busy) { nums.more = true; return; }              // one question at a time: what changed meanwhile is asked about as soon as this one is answered
    const keys = [...new Set([...document.querySelectorAll('[data-mkey]')].map(a => a.dataset.mkey).filter(Boolean))];
    if (!keys.length) return;
    clearTimeout(nums.next); nums.busy = true; nums.more = false;
    const who = ME.id, at = Date.now(), r = await ask('/api/menucounts?for=' + keys.map(encodeURIComponent).join(',') + '&day=' + pfToday() + (menuNumsGot.means.search ? '&said=1' : ''));
    nums.busy = false;
    // (what is written one thing after another is counted after each, with as long a rest as the counting took)
    nums.next = setTimeout(() => { if (!document.hidden) menuNums(); }, nums.more ? Math.min(1000, Date.now() - at) : (r && r.again) || 60000);
    if (!r || !r.counts || !ME || ME.id !== who) return;
    Object.assign(menuNumsGot.counts, r.counts); Object.assign(menuNumsGot.kinds, r.kinds || {}); Object.assign(menuNumsGot.means, r.means || {}); if (r.chats) menuNumsGot.chats = r.chats;
    menuPaint(); nums.mark = r.mark || 0; footAgain();
  }
  document.addEventListener('visibilitychange', () => { if (!document.hidden) menuNums(); });      // back at a page that was out of sight
  // the page was just drawn: each tab of its app, and whatever else on it says one of these numbers, says it, the ones known at once and the rest once they are asked for
  function tabsDrawn() {
    const said = [...document.querySelectorAll('#main [data-mkey]')]; if (!said.length && !document.querySelector('#main .apptabs')) return;
    menuPaint(); if (said.some(a => !(a.dataset.mkey in menuNumsGot.counts))) menuNums();
  }
  // Where that row is wider than the page the open tab stands in its middle, and again as the numbers widen it, until the reader moves the row
  function tabInSight() {
    const row = document.querySelector('#main .apptabs'), on = row && row.querySelector('[aria-current]'); if (!on || (row.dataset.at && Math.abs(row.scrollLeft - row.dataset.at) > 1)) return;
    row.scrollLeft = on.offsetLeft - row.offsetLeft + (on.offsetWidth - row.clientWidth) / 2; row.dataset.at = row.scrollLeft;
  }
