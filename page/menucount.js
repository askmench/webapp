  /* ---------- Notifications (@Notifications) ----------
     What others did that concerns the member, as the ledger holds it: tasks that name them, messages, mentions, replies to
     their intents, new followers. Opening the page marks them seen (a View Entity of @Notifications); the bell counts the rest. */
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
  let tipOf = null, tipTimer = 0; const totalsKept = new Map();      // what an app holds in all, kept a minute: { at, n, means }
  const tipGone = () => { clearTimeout(tipTimer); tipOf = null; const t = document.querySelector('.railtip'); if (t) t.remove(); };
  const tipSaid = (k, v) => k === 'channels' ? Math.round(Number(v) * 10) + '%' : k === 'listingchannels' || k === 'licenses' ? v + '%' : Number(v).toLocaleString();      // Reviews: the average out of 10, as a share of a perfect 10
  async function totalsOf(keys) {
    const want = keys.filter(k => !(totalsKept.has(k) && Date.now() - totalsKept.get(k).at < 60000)); if (!want.length || !ME) return;
    const r = await ask('/api/menucounts?total=' + want.map(encodeURIComponent).join(',') + '&day=' + pfToday()).catch(() => null); if (!r || !r.totals) return;
    for (const k of want) totalsKept.set(k, { at: Date.now(), n: r.totals[k], means: (r.means || {})[k] || '' });
  }
  function tipDraw(a) {
    const k = a.dataset.mkey, total = totalsKept.get(k), v = menuWaits(k), means = menuNumsGot.means[k], name = railOpen() ? '' : a.lastElementChild.textContent;
    const lines = [name ? '<b>' + esc(name) + '</b>' : '', v && means ? '<span>' + esc(means) + ': <b>' + n(v) + '</b></span>' : '', total && Number.isFinite(total.n) && total.means && total.means !== means ? '<span class="dim">' + esc(total.means) + ': ' + esc(tipSaid(k, total.n)) + '</span>' : ''].filter(Boolean);
    let t = document.querySelector('.railtip'); if (!lines.length) { if (t) t.remove(); return; }
    if (!t) { t = document.createElement('div'); t.className = 'railtip'; t.setAttribute('role', 'tooltip'); document.body.appendChild(t); }
    t.innerHTML = lines.join(''); const r = a.getBoundingClientRect(), rail = document.querySelector('.rail').getBoundingClientRect(), h = t.offsetHeight;
    t.style.left = Math.round(Math.min(r.right, rail.right) + 8) + 'px'; t.style.top = Math.round(Math.max(8, Math.min(innerHeight - h - 8, r.top + r.height / 2 - h / 2))) + 'px';
  }
  document.addEventListener('pointerover', e => {
    const a = e.pointerType === 'touch' || !ME && railOpen() ? null : e.target.closest && e.target.closest('#nav a[data-mkey]'); if (a === tipOf) return;
    tipGone(); if (!a) return; tipOf = a;
    tipTimer = setTimeout(async () => { if (tipOf !== a) return; tipDraw(a); await totalsOf([a.dataset.mkey]); if (tipOf === a && a.isConnected) tipDraw(a); }, railOpen() ? 500 : 250);
  });
  for (const gone of ['pointerdown', 'wheel', 'keydown']) document.addEventListener(gone, tipGone, { passive: true, capture: true }); document.addEventListener('pointerleave', tipGone);
  async function menuNums(force) {
    if (!ME) return;
    if (menuNumsWho !== ME.id) { menuNumsGot = { counts: {}, means: {}, chats: null }; menuNumsWho = ME.id; totalsKept.clear(); }
    if (!force && Date.now() - menuNumsAt < 20000) return;
    menuNumsAt = Date.now(); if (force) totalsKept.clear(); tabsDrawn();
    const keys = [...new Set([...document.querySelectorAll('[data-mkey]')].map(a => a.dataset.mkey).filter(k => k && k !== 'notifications'))];
    if (!keys.length) return;
    const who = ME.id, r = await ask('/api/menucounts?for=' + keys.map(encodeURIComponent).join(',') + '&day=' + pfToday()).catch(() => null);
    if (!r || !r.counts || !ME || ME.id !== who) return;
    Object.assign(menuNumsGot.counts, r.counts); Object.assign(menuNumsGot.means, r.means || {}); if (r.chats) menuNumsGot.chats = r.chats;
    menuPaint();
  }
  // the row of an app's tabs was just drawn: each says how many it holds, the ones known at once and the rest once they are asked for
  async function tabsDrawn() {
    const row = document.querySelector('#main .apptabs'), all = row ? [...row.querySelectorAll('[data-tkey]')] : []; if (!all.length || !ME) return;
    const paint = () => { for (const a of all) { const k = a.dataset.tkey, b = a.querySelector('[data-tnum]'), t = totalsKept.get(k); b.hidden = !t || !Number.isFinite(t.n); if (b.hidden) continue;
      b.textContent = Number(t.n) < 1000 ? tipSaid(k, t.n) : shortNum(t.n); b.title = t.means + ': ' + tipSaid(k, t.n); b.setAttribute('aria-label', b.title); } tabInSight(); };
    paint(); await totalsOf(all.map(a => a.dataset.tkey)); if (row.isConnected) paint();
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
    if (r) menuNumsGot.counts.notifications = n; menuPaint();
    document.querySelectorAll('a[href="' + urlOf('notifications') + '"]').forEach(a => a.setAttribute('aria-label', n ? Tx('SayNew5p47', "{}, {} new", W('Notifications'), n) : W('Notifications')));
  }
