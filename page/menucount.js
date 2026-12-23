  /* ---------- Notifications (@Notifications) ----------
     What others did that concerns the member, as the ledger holds it: tasks that name them, messages, mentions, replies to
     their posts, new followers. Opening the page marks them seen (a View User of @Notifications); the bell counts the rest. */
  /* ---------- the number beside an entry of the left menu (menucount.js) ----------
     Only where something waits for the member: nothing waiting, no number. The server says what waits in which app, by the
     handle it was born with; the page asks for the entries it drew, at most every twenty seconds, and draws each number at
     the entry's right edge (right of the icon when the menu is folded; on the icon in a phone's bar). A large number is
     shortened, whole where the pointer rests.
     Messages: every guest who waits for a reply (the last word of the last 7 days is theirs, and nobody closed it), and each chat where others wrote since the member last wrote there or saw it, on any device (server.js, messages).
     How many an app holds in all is on its page, and said where the pointer rests on its entry (menuTip, below). */
  let menuNumsGot = { counts: {}, means: {}, chats: null }, menuNumsAt = 0, menuNumsWho = 0;
  const chatSeen = {};                                       // the chats opened on this page: their number goes at once, before the server has counted the views of their messages
  function chatLooked(key, msgs) {
    const top = Math.max(0, ...(msgs || []).map(m => Number(m.id) || 0)); if (!key || !top || (chatSeen[key] || 0) >= top) return;
    chatSeen[key] = top; menuPaint();
  }
  const shortNum = v => v >= 1e6 ? (Math.round(v / 1e5) / 10 + 'M').replace('.0M', 'M') : v >= 1e4 ? Math.round(v / 1e3) + 'K' : v >= 1e3 ? (Math.round(v / 100) / 10 + 'K').replace('.0K', 'K') : String(v);
  // Messages: every guest who waits for a reply, and each chat with something unread
  const menuWaits = k => { const g = menuNumsGot, unread = k === 'messages' && g.chats ? g.chats.filter(ch => ch.ids.some(id => Number(id) > (chatSeen[ch.key] || 0))).length : 0; return ME ? (Number(g.counts[k]) || 0) + unread : 0; };
  function menuPaint() {
    document.querySelectorAll('[data-mkey]').forEach(a => {
      const k = a.dataset.mkey, b = a.querySelector('[data-mnum]'); if (!b) return;
      const v = menuWaits(k), inBar = !!a.closest('#tabbar'), means = menuNumsGot.means[k];
      b.hidden = !v || (k === 'notifications' && inBar);      // the bar keeps the bell's own badge
      b.textContent = b.hidden ? '' : inBar && v > 99 ? '99+' : shortNum(v);
      b.setAttribute('aria-label', (means ? means + ': ' : '') + Number(v).toLocaleString());      // what the number is, in words
    });
  }
  /* Resting on an entry: what waits there, in words, and how many the app holds in all, which its page says too.
     Minimized, the entry's name comes first: a column of icons says nothing of itself. For a pointer that can rest; the total
     is asked for then, and kept a minute. */
  let tipOf = null, tipTimer = 0; const tipKept = new Map();
  const tipGone = () => { clearTimeout(tipTimer); tipOf = null; const t = document.querySelector('.railtip'); if (t) t.remove(); };
  const tipSaid = (k, v) => k === 'channels' ? Math.round(Number(v) * 10) + '%' : k === 'listingchannels' || k === 'licenses' ? v + '%' : Number(v).toLocaleString();      // Reviews: the average out of 10, as a share of a perfect 10
  async function tipTotal(k) {
    const had = tipKept.get(k); if (had && Date.now() - had.at < 60000) return had.r;
    const r = await ask('/api/menucounts?total=' + encodeURIComponent(k) + '&day=' + pfToday()).catch(() => null); if (r) tipKept.set(k, { at: Date.now(), r }); return r;
  }
  function tipDraw(a, total) {
    const k = a.dataset.mkey, v = menuWaits(k), means = menuNumsGot.means[k], name = railOpen() ? '' : a.lastElementChild.textContent;
    const lines = [name ? '<b>' + esc(name) + '</b>' : '', v && means ? '<span>' + esc(means) + ': <b>' + n(v) + '</b></span>' : '', total && Number.isFinite(total.total) && total.means ? '<span class="dim">' + esc(total.means) + ': ' + esc(tipSaid(k, total.total)) + '</span>' : ''].filter(Boolean);
    let t = document.querySelector('.railtip'); if (!lines.length) { if (t) t.remove(); return; }
    if (!t) { t = document.createElement('div'); t.className = 'railtip'; t.setAttribute('role', 'tooltip'); document.body.appendChild(t); }
    t.innerHTML = lines.join(''); const r = a.getBoundingClientRect(), rail = document.querySelector('.rail').getBoundingClientRect(), h = t.offsetHeight;
    t.style.left = Math.round(Math.min(r.right, rail.right) + 8) + 'px'; t.style.top = Math.round(Math.max(8, Math.min(innerHeight - h - 8, r.top + r.height / 2 - h / 2))) + 'px';
  }
  document.addEventListener('pointerover', e => {
    const a = e.pointerType === 'touch' || !ME && railOpen() ? null : e.target.closest && e.target.closest('#nav a[data-mkey]'); if (a === tipOf) return;
    tipGone(); if (!a) return; tipOf = a;
    tipTimer = setTimeout(async () => { if (tipOf !== a) return; tipDraw(a, null); const total = ME ? await tipTotal(a.dataset.mkey) : null; if (tipOf === a && a.isConnected) tipDraw(a, total); }, railOpen() ? 500 : 250);
  });
  for (const gone of ['pointerdown', 'wheel', 'keydown']) document.addEventListener(gone, tipGone, { passive: true, capture: true }); document.addEventListener('pointerleave', tipGone);
  async function menuNums(force) {
    if (!ME) return;
    if (menuNumsWho !== ME.id) { menuNumsGot = { counts: {}, means: {}, chats: null }; menuNumsWho = ME.id; tipKept.clear(); }
    if (!force && Date.now() - menuNumsAt < 20000) return;
    menuNumsAt = Date.now();
    const keys = [...new Set([...document.querySelectorAll('[data-mkey]')].map(a => a.dataset.mkey).filter(k => k && k !== 'notifications'))];
    if (!keys.length) return;
    const who = ME.id, r = await ask('/api/menucounts?for=' + keys.map(encodeURIComponent).join(',') + '&day=' + pfToday()).catch(() => null);
    if (!r || !r.counts || !ME || ME.id !== who) return;
    Object.assign(menuNumsGot.counts, r.counts); Object.assign(menuNumsGot.means, r.means || {}); if (r.chats) menuNumsGot.chats = r.chats;
    menuPaint();
  }
  setInterval(() => { if (document.visibilityState === 'visible') menuNums(); }, 60000);
  let bellAt = 0;
  async function bell(force) {
    if (!ME) return;
    if (!force && Date.now() - bellAt < 4000) return;
    bellAt = Date.now();
    const r = await ask('/api/notifications/count').catch(() => null), n = r && r.unread ? r.unread : 0;
    document.querySelectorAll('[data-nbadge]').forEach(b => { b.hidden = !n; b.textContent = n > 9 ? '9+' : String(n); });
    if (r) menuNumsGot.counts.notifications = n; menuPaint();
    document.querySelectorAll('a[href="' + urlOf('notifications') + '"]').forEach(a => a.setAttribute('aria-label', W('Notifications') + (n ? ', ' + n + ' new' : '')));
  }
