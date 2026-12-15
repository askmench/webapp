  /* ---------- the ledger in numbers ----------
     Laid out as the ledger lays it out. @stats lists its parts, each part lists what it holds, and every name, icon and
     description on the page is that user's own on the ledger. Nothing here is named by this code. */
  const typeIcon = t => t.mark ? '<code>' + esc(t.mark) + '</code>' : coverIcon(t.icon);
  const groupsOf = k => { const g = new Map(); for (const t of k.types) { const key = t.group || ''; if (!g.has(key)) g.set(key, []); g.get(key).push(t); } return [...g]; };
  function statValues(s) {
    const v = { chains: s.chains };
    for (const sec of s.sections || []) { v['s_' + sec.id] = sec.count; if (sec.other) v['o_' + sec.id] = sec.other; for (const t of sec.unlisted || []) v['u_' + t.id] = t.count; for (const it of sec.items || []) { v['i_' + it.id] = it.count; for (const r of it.rows || []) v['r_' + it.id + '_' + r.id] = r.count; } }
    for (const k of s.kinds) { v['k_' + k.key] = k.count; groupsOf(k).forEach(([, list], i) => { v['g_' + k.key + '_' + i] = list.reduce((sum, t) => sum + t.count, 0); }); for (const t of k.types) v['t_' + t.id] = t.count; }
    return v;
  }
  // The page is a tree, as the ledger is: the chains, their three parts, what each part holds, the groups inside those,
  // and under each group its types. Every level opens and closes, and stands further in than the one above it, with a
  // line down its side to show what it belongs to. A share is how much of the level above a row makes up. For an
  // administrator each type also leads to its chains themselves, on the ledger page.
  // a share of every chain on the ledger, voids included, to one decimal: the parts of the page add up to 100%
  const shareOf = (a, of) => !of ? '' : a && a / of < 0.0005 ? '<0.1%' : (100 * (a || 0) / of).toFixed(1) + '%';
  function statsHtml(s) {
    const v = statValues(s), b = key => v[key] === undefined ? '' : '<b data-n="' + key + '">' + n(v[key]) + '</b>';
    const pc = key => v[key] === undefined || !v.chains ? '' : '<i class="pc" data-pc="' + key + '|chains" title="' + Hx('SayOfAllVoidsIncluded6f98', "Of all {} {}, voids included", n(v.chains), (esc(W('ideachains')))) + '">' + shareOf(v[key], v.chains) + '</i>';
    // a name in the tree opens and closes what it holds (its own page is a press on the number's row below, or in search)
    const named = u => '<span class="nmn"' + (u.about ? ' title="' + esc(u.about) + '"' : '') + '>' + esc(u.name) + '</span>';
    const row = (ic, u, key, type) => '<div class="leaf"><a class="st' + (v[key] ? '' : ' zero') + '" href="/@' + esc(u.handle) + '"' + (u.about ? ' title="' + esc(u.about) + '"' : '') + '><span class="ico">' + ic + '</span><span class="nm">' + esc(u.name) + '</span>' + pc(key) + b(key) + '</a>'
      + (type && ME && ME.admin ? '<a class="stgo" href="' + urlOf('ledger') + '?type=' + type + '" title="' + Hx('SayItsChainsOn0mpi', "Its chains, on {}", (esc(W('history')))) + '" aria-label="' + Hx('SayTheChainsOf9rey', "The chains of {}", esc(u.name)) + '">' + icon('chevron-right') + '</a>' : '') + '</div>';
    const group = (title, key, of, rows) => '<details class="grp"><summary><h3><span>' + title + '</span>' + (key ? pc(key, of) + b(key) : '') + '</h3></summary><div class="kids">' + rows + '</div></details>';
    const kindOf = id => s.kinds.find(k => k.id === id);
    const part = sec => {
      const top = '<h2 class="sec"><span><span class="ico">' + coverIcon(sec.cover) + '</span>' + named(sec) + '</span>' + pc('s_' + sec.id, 'chains') + b('s_' + sec.id) + '</h2>', hint = sec.about ? '<p class="hint pad">' + esc(sec.about) + '</p>' : '';
      const kids = sec.is === 'nodes' ? sec.items.map(it => '<details class="kind" data-h="' + esc(it.handle) + '" id="st-i' + it.id + '"><summary><span class="ico">' + coverIcon(it.cover) + '</span><span class="nm">' + named(it) + '</span>' + pc('i_' + it.id, 's_' + sec.id) + b('i_' + it.id) + '</summary>'
          + (it.about ? '<p class="hint pad">' + esc(it.about) + '</p>' : '')
          + '<div class="kids">' + (it.list ? group(named(it.list), '', '', it.rows.map(r => row(coverIcon(r.cover), r, 'r_' + it.id + '_' + r.id)).join('')) : it.rows.map(r => row(coverIcon(r.cover), r, 'r_' + it.id + '_' + r.id)).join('')) + '</div></details>').join('')
        : sec.is === 'links' ? sec.kinds.map(kindOf).map(k => '<details class="kind" data-h="' + esc(k.handle) + '" id="st-k' + k.id + '"><summary><span class="ico">' + coverIcon(k.cover) + '</span><span class="nm">' + named(k) + '</span>' + pc('k_' + k.key, 's_' + sec.id) + b('k_' + k.key) + '</summary>'
          + (k.about ? '<p class="hint pad">' + esc(k.about) + '</p>' : '')
          + '<div class="kids">' + groupsOf(k).map(([g, list], i) => { const rows = list.map(t => row(typeIcon(t), t, 't_' + t.id, t.id)).join(''); return g ? group(esc(g), 'g_' + k.key + '_' + i, 'k_' + k.key, rows) : rows; }).join('') + '</div></details>').join('') : '';
      // a link type no kind lists, which should not be (every link type sits under one of the four kinds): named, type by
      // type, so it is plain which one to place. A type whose user is gone since is named by its number.
      const unkind = Tx('SayNotUnderAnyOfTheFourKindsOfLinkYet', "Not under any of the four kinds of link yet");
      const other = !sec.other ? '' : sec.unlisted && sec.unlisted.length ? '<details class="kind" data-h="nokind" id="st-nokind' + sec.id + '"><summary><span class="ico">' + icon('triangle-exclamation') + '</span><span class="nm">'
          + named({ name: Tx('SayLinkTypesWithNoKind', "Link types with no kind"), about: unkind }) + '</span>' + pc('o_' + sec.id, 's_' + sec.id) + b('o_' + sec.id) + '</summary><div class="kids">'
          + sec.unlisted.map(t => t.handle ? row(coverIcon(t.cover), { handle: t.handle, name: t.name, about: unkind }, 'u_' + t.id, t.id)
            : '<div class="leaf"><span class="st" title="' + esc(unkind) + '"><span class="ico">' + icon('ellipsis') + '</span><span class="nm">' + Hx('SayTypeGoneSince0e3z', "Type {}, gone since", esc(t.id)) + '</span>' + b('u_' + t.id) + '</span></div>').join('') + '</div></details>'
        : '<div class="leaf"><span class="st"><span class="ico">' + icon('ellipsis') + '</span><span class="nm">' + Hx('SayOtherLinkTypes', "Other link types") + '</span>' + b('o_' + sec.id) + '</span></div>';
      return kids ? '<details class="part" data-h="' + esc(sec.handle) + '"' + (sec.is === 'nodes' || sec.is === 'links' ? ' open' : '') + ' id="st-s' + sec.id + '"><summary>' + top + '</summary>' + hint + '<div class="kids">' + kids + other + '</div></details>' : '<div class="part" id="st-s' + sec.id + '">' + top + hint + '</div>';
    };
    return '<div class="stats' + (ME && ME.admin ? ' stadm' : '') + '"><div class="total">' + b('chains') + (s.total ? '<span><span class="pulse"></span><a href="/@' + esc(s.total.handle) + '"' + (s.total.about ? ' title="' + esc(s.total.about) + '"' : '') + '>' + esc(s.total.name) + '</a></span>' : '') + '</div>'
      + '<nav class="stmap" aria-label="' + Hx('SayOpenOrCloseTheTree', "Open or close the tree") + '"><span class="stall"><button type="button" class="btn line small" data-stall="1">' + Hx('SayOpenAll', "Open all") + '</button><button type="button" class="btn line small" data-stall="0">' + Hx('SayCloseAll', "Close all") + '</button></span></nav>'
      + s.sections.map(part).join('') + '</div>';
  }
  document.addEventListener('click', e => {
    const all = e.target.closest('[data-stall]'), to = e.target.closest('[data-stjump]');
    if (all) { e.preventDefault(); document.querySelectorAll('.stats details').forEach(d => { d.open = all.dataset.stall === '1' || d.matches('.part'); }); }
    if (to) { e.preventDefault(); const el = $(to.dataset.stjump); if (!el) return; for (let d = el; d; d = d.parentElement && d.parentElement.closest('details')) d.open = true;
      el.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' }); el.classList.remove('lit'); void el.offsetWidth; el.classList.add('lit'); }
  });
  // Opening one of the kinds (users, posts, follows, views, mentions, ideas) opens everything under it, down to the last
  // type, each level set in from the one above with its own count and share. Closing it closes only that one.
  document.addEventListener('toggle', e => { const d = e.target; if (d.matches && d.matches('.stats details.kind') && d.open) d.querySelectorAll('details').forEach(x => { x.open = true; }); }, true);
  let live = 0;                                             // the timer that keeps /stats current; stopped on every navigation
  const statShape = s => JSON.stringify([s.app, s.total, s.every, (s.sections || []).map(x => [x.id, x.name, x.cover, x.about, x.is, x.kinds, (x.items || []).map(i => [i.id, i.name, i.cover, i.about, i.list, i.rows.map(r => [r.id, r.name, r.cover, r.about])])]),
    s.kinds.map(k => [k.name, k.cover, k.about, k.types.map(x => [x.id, x.name, x.mark, x.group, x.icon, x.about])])]);
  let statsDrawn = '';
  // The Apps page's search: every word typed must be in an app's name, handle or description. A heading whose apps are
  // all hidden goes with them; Enter opens the first app left, Escape empties the box.
  let appsQuery = '';
  function appsFilter() {
    const box = $('appq'); if (!box) return;
    appsQuery = box.value; const words = appsQuery.toLowerCase().trim().split(/\s+/).filter(Boolean);
    let any = 0;
    for (const a of document.querySelectorAll('#main .shelf [data-appq]')) { const hit = words.every(w => a.dataset.appq.includes(w)); a.hidden = !hit; if (hit) any++; }
    for (const sh of document.querySelectorAll('#main .shelf')) { const vis = !!sh.querySelector('[data-appq]:not([hidden])'); sh.hidden = !vis;
      let h = sh.previousElementSibling; while (h && (h.matches('.sec') || h.matches('.hint'))) { h.hidden = !vis; h = h.previousElementSibling; } }
    const none = $('appnone'); if (none) none.hidden = any > 0;
  }
  document.addEventListener('input', e => { if (e.target.id === 'appq') appsFilter(); });
  document.addEventListener('keydown', e => {
    if (e.target.id !== 'appq') return;
    if (e.key === 'Enter') { const first = document.querySelector('#main .shelf a[data-appq]:not([hidden])'); if (first) { e.preventDefault(); first.click(); } }
    else if (e.key === 'Escape' && e.target.value) { e.preventDefault(); e.target.value = ''; appsFilter(); }
  });
  /* (A chip beside Listings, Reservations, Channels, Genie Billing and People switched the project a member was in. There is
     none any more: Shervin, 14 December 2026, 1:37 am, "we set a default project, which is not really needed. Remove that
     functionality entirely". Apps read every connection the member reads; a connection belongs to its projects.) */
  let wsSeen = null;
  const appHead = (handle, extra = '') => '<div class="head"><h1><span class="apn">' + pic(handle) + esc(W(handle)) + '</span>' + extra + '</h1></div>';     // an app's own name and icon over its page
  const statsPage = s => { statsDrawn = statShape(s); document.title = (s.app ? s.app.name : W('stats')) + ' | ' + SITE.name;
    return '<div class="head"><h1><span class="apn">' + (s.app ? coverIcon(s.app.cover) + esc(s.app.name) : esc(W('stats'))) + '</span><a class="btn line small" href="' + urlOf('ledger') + '">' + esc(W('history')) + '</a></h1></div>' + statsHtml(s); };
  async function tick() {
    if (document.hidden || route()[0] !== 'stats') return;
    let s; try { s = await get('/api/stats'); } catch (e) { return; }
    if (route()[0] !== 'stats') return;
    if (statShape(s) !== statsDrawn) { const open = [...document.querySelectorAll('#main details')].map(d => d.open); $('main').innerHTML = statsPage(s);
      document.querySelectorAll('#main details').forEach((d, i) => { if (open[i] !== undefined) d.open = open[i]; }); return; }      // something was added, renamed or removed on the ledger: draw the page again, as it was open
    paint(statValues(s));
  }
  function paint(v) {                                       // write the numbers that changed, each with a short flash
    for (const el of document.querySelectorAll('[data-n]')) {
      const text = n(v[el.dataset.n]);
      if (v[el.dataset.n] === undefined || v[el.dataset.n] === null || el.textContent === text) continue;
      el.textContent = text; el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump');
      const r = el.closest('.st'); if (r) r.classList.toggle('zero', !v[el.dataset.n]);
    }
    for (const el of document.querySelectorAll('.stats [data-pc]')) { const [k, of] = el.dataset.pc.split('|'), text = shareOf(v[k], v[of]); if (text && el.textContent !== text) el.textContent = text; }
  }

