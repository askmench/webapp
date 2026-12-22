  views.tasks = tasksView;
  /* ---------- Notifications (@Notifications) ----------
     What others did that concerns the member, as the ledger holds it: tasks that name them, messages, mentions, replies to
     their posts, new followers. Opening the page marks them seen (a View User of @Notifications); the bell counts the rest. */
  /* ---------- the number beside each entry of the left menu (menucount.js; Shervin, 9 December) ----------
     The server says what each entry counts, by the handle its app was born with; the page asks for the entries it drew, at
     most every twenty seconds, and draws each number at the entry's right edge (on the icon's corner when the menu is
     folded; in a phone's bar only what is new). Every number is the same gray, and zero shows as 0 (Shervin, 10 December,
     12:25 pm), except on an icon's corner (the folded menu, a phone's bar), where a 0 would only crowd the icon. A number
     that could not be read shows nothing. A large number is shortened, whole where the pointer rests.
     Messages: every guest who waits for a reply (the last word of the last 7 days is theirs, and nobody closed it), and each chat where others wrote since the member last wrote there or looked at it in this browser. */
  let menuNumsGot = { counts: {}, kinds: {}, means: {}, chats: null }, menuNumsAt = 0, menuNumsWho = 0;
  const chatSeen = () => { try { return JSON.parse(localStorage.getItem('mench.chatseen') || '{}') || {}; } catch (e) { return {}; } };
  function chatLooked(key, msgs) {                           // a chat opened: what it showed is looked at, in this browser
    const top = Math.max(0, ...(msgs || []).map(m => Number(m.id) || 0)); if (!key || !top) return;
    const s = chatSeen(); if ((Number(s[key]) || 0) >= top) return; s[key] = top;
    try { const keys = Object.keys(s); if (keys.length > 400) delete s[keys[0]]; localStorage.setItem('mench.chatseen', JSON.stringify(s)); } catch (e) { /* kept for this page alone */ }
    menuPaint();
  }
  const shortNum = v => v >= 1e6 ? (Math.round(v / 1e5) / 10 + 'M').replace('.0M', 'M') : v >= 1e4 ? Math.round(v / 1e3) + 'K' : v >= 1e3 ? (Math.round(v / 100) / 10 + 'K').replace('.0K', 'K') : String(v);
  function menuPaint() {
    const g = menuNumsGot, seen = chatSeen();
    // Messages: every guest who waits for a reply (Shervin, 22 December 2026, 1:18 pm; every pending conversation until then), and each chat with something unread
    const unread = () => g.chats ? g.chats.filter(ch => ch.ids.some(id => Number(id) > (Number(seen[ch.key]) || 0))).length : null;
    const val = k => k === 'messages' ? (Number.isFinite(g.counts.messages) || g.chats ? (Number(g.counts.messages) || 0) + (unread() || 0) : null) : g.counts[k];
    document.querySelectorAll('[data-mkey]').forEach(a => {
      const k = a.dataset.mkey, b = a.querySelector('[data-mnum]'); if (!b) return;
      const v = ME ? val(k) : null, isNew = g.kinds[k] === 'new', inBar = !!a.closest('#tabbar');
      b.hidden = !Number.isFinite(v) || (inBar && (!isNew || !v)) || (k === 'notifications' && inBar);      // the bar keeps the bell's own badge
      if (b.hidden) return;
      b.textContent = isNew && v > 99 && (inBar || k !== 'messages') ? '99+' : k === 'channels' ? Math.round(Number(v) * 10) + '%' : k === 'listingchannels' || k === 'licenses' || k === 'pricing' ? Math.round(Number(v)) + '%' : k === 'hostreports' ? (v > 0 ? '+' : '') + Math.round(Number(v)) + '%' : shortNum(v); b.classList.toggle('new', isNew); b.classList.toggle('zero', !v);      // Ratings: the average out of 10 as a share of a perfect 10, 8.1 as 81% (Shervin, 13 December, 4:24 pm)
      // where the pointer rests: what the number is, in words (Shervin, 10 December, 4:21 pm), and the whole number
      const said = g.means[k] ? g.means[k] + ': ' + Number(v).toLocaleString() : Number(v).toLocaleString();
      b.title = said; b.setAttribute('aria-label', said);
    });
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
  setInterval(() => { if (document.visibilityState === 'visible') menuNums(); }, 60000);
  let bellAt = 0;
  async function bell(force) {
    if (!ME) return;
    if (!force && Date.now() - bellAt < 4000) return;
    bellAt = Date.now();
    const r = await ask('/api/notifications/count').catch(() => null), n = r && r.unread ? r.unread : 0;
    document.querySelectorAll('[data-nbadge]').forEach(b => { b.hidden = !n; b.textContent = n > 9 ? '9+' : String(n); });
    if (r) menuNumsGot.counts.notifications = n; menuNumsGot.kinds.notifications = 'new'; menuPaint();      // none unread: 0
    document.querySelectorAll('a[href="' + urlOf('notifications') + '"]').forEach(a => a.setAttribute('aria-label', W('Notifications') + (n ? ', ' + n + ' new' : '')));
  }
