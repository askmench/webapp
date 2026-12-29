  /* ---------- Mench in numbers ----------
     Laid out as the ledger lays it out. @stats lists its parts, each part lists what it holds, and every name, icon and
     description on the page is that entity's own on the ledger. Nothing here is named by this code. */
  function statValues(s) {
    const v = { active: s.active };
    for (const sec of s.sections || []) { v['s_' + sec.id] = sec.count; for (const r of sec.rows || []) v['o_' + r.id] = r.count; for (const it of sec.items || []) { v['i_' + it.id] = it.count; for (const r of it.rows || []) v['r_' + it.id + '_' + r.id] = r.count; } }
    for (const k of s.kinds) { v['k_' + k.key] = k.count; for (const t of k.types) v['t_' + t.id] = t.count; }
    return v;
  }
  // The page is a tree, as the ledger is: the active records, what they are, and under each of the four kinds of link its
  // types, in one list. Every level opens and closes, and stands further in than the one above it, with a line down its side to
  // show what it belongs to. For an administrator each type also leads to its chains themselves, on the ledger page. What is not
  // active is in none of these: it has a part of its own at the end, by what it was.
  // a share, to one decimal, of every active record; under the inactive, of those. So the parts of each add up to 100%
  const shareOf = (a, of) => !of ? '' : a && a / of < 0.0005 ? '<0.1%' : (100 * (a || 0) / of).toFixed(1) + '%';
  function statsHtml(s) {
    const v = statValues(s), b = key => v[key] === undefined ? '' : '<b data-n="' + key + '">' + n(v[key]) + '</b>';
    const pc = (key, of = 'active', named = s.total) => v[key] === undefined || !v[of] ? '' : '<i class="pc" data-pc="' + key + '|' + of + '" title="' + Hx('SayOfAll9va3', "Of all {} {}", n(v[of]), esc((named || {}).name || W('ideachains'))) + '">' + shareOf(v[key], v[of]) + '</i>';
    // a name in the tree opens and closes what it holds (its own page is a press on the number's row below, or in search)
    const named = u => '<span class="nmn"' + (u.about ? ' title="' + esc(u.about) + '"' : '') + '>' + esc(u.name) + '</span>';
    const row = (ic, u, key, type, ...of) => '<div class="leaf"><a class="st' + (v[key] ? '' : ' zero') + '" href="/@' + esc(u.handle) + '"' + (u.about ? ' title="' + esc(u.about) + '"' : '') + '><span class="ico">' + ic + '</span><span class="nm">' + esc(u.name) + '</span>' + pc(key, ...of) + b(key) + '</a>'
      + (type && given('MayReadHistory') ? '<a class="stgo" href="' + urlOf('ledger') + '?type=' + type + '" title="' + Hx('SayItsRecordsOn4kad', "Its {records}, on {}", (esc(W('history')))) + '" aria-label="' + Hx('SayTheRecordsOf52uu', "The {records} of {}", esc(u.name)) + '">' + icon('chevron-right') + '</a>' : '') + '</div>';
    const group = (title, rows) => '<details class="grp"><summary><h3><span>' + title + '</span></h3></summary><div class="kids">' + rows + '</div></details>';
    const kindOf = id => s.kinds.find(k => k.id === id);
    const part = sec => {
      const top = '<h2 class="sec"><span><span class="ico">' + coverIcon(sec.cover) + '</span>' + named(sec) + '</span>' + (sec.is === 'inactive' ? '' : pc('s_' + sec.id)) + b('s_' + sec.id) + '</h2>', hint = sec.about ? '<p class="hint pad">' + esc(sec.about) + '</p>' : '';
      const kids = sec.is === 'nodes' ? sec.items.map(it => '<details class="kind" data-h="' + esc(it.handle) + '" id="st-i' + it.id + '"><summary><span class="ico">' + coverIcon(it.cover) + '</span><span class="nm">' + named(it) + '</span>' + pc('i_' + it.id) + b('i_' + it.id) + '</summary>'
          + (it.about ? '<p class="hint pad">' + esc(it.about) + '</p>' : '')
          + '<div class="kids">' + (it.list ? group(named(it.list), it.rows.map(r => row(coverIcon(r.cover), r, 'r_' + it.id + '_' + r.id)).join('')) : it.rows.map(r => row(coverIcon(r.cover), r, 'r_' + it.id + '_' + r.id)).join('')) + '</div></details>').join('')
        : sec.is === 'links' ? sec.kinds.map(kindOf).map(k => '<details class="kind" data-h="' + esc(k.handle) + '" id="st-k' + k.id + '"><summary><span class="ico">' + coverIcon(k.cover) + '</span><span class="nm">' + named(k) + '</span>' + pc('k_' + k.key) + b('k_' + k.key) + '</summary>'
          + (k.about ? '<p class="hint pad">' + esc(k.about) + '</p>' : '')
          + '<div class="kids">' + k.types.map(t => row(typeIcon(t), t, 't_' + t.id, t.id)).join('') + '</div></details>').join('')
        : sec.is === 'inactive' ? sec.rows.map(r => row(coverIcon(r.cover), r, 'o_' + r.id, 0, 's_' + sec.id, sec)).join('') : '';
      return kids ? '<details class="part" data-h="' + esc(sec.handle) + '"' + (sec.is === 'nodes' || sec.is === 'links' ? ' open' : '') + ' id="st-s' + sec.id + '"><summary>' + top + '</summary>' + hint + '<div class="kids">' + kids + '</div></details>' : '<div class="part" id="st-s' + sec.id + '">' + top + hint + '</div>';
    };
    return '<div class="stats' + (given('MayReadHistory') ? ' stadm' : '') + '"><div class="total">' + b('active') + (s.total ? '<span><span class="pulse"></span><a href="/@' + esc(s.total.handle) + '"' + (s.total.about ? ' title="' + esc(s.total.about) + '"' : '') + '>' + esc(s.total.name) + '</a></span>' : '') + '</div>'
      + '<nav class="stmap" aria-label="' + Hx('SayOpenOrCloseTheTree', "Open or close the tree") + '"><span class="stall"><button type="button" class="btn line small" data-stall="1">' + Hx('SayOpenAll', "Open all") + '</button><button type="button" class="btn line small" data-stall="0">' + Hx('SayCloseAll', "Close all") + '</button></span></nav>'
      + cards(s.sections.map(part).join('')) + '</div>';
  }
  document.addEventListener('click', e => {
    const all = e.target.closest('[data-stall]'), to = e.target.closest('[data-stjump]');
    if (all) { e.preventDefault(); document.querySelectorAll('.stats details').forEach(d => { d.open = all.dataset.stall === '1' || d.matches('.part'); }); }
    if (to) { e.preventDefault(); const el = $(to.dataset.stjump); if (!el) return; for (let d = el; d; d = d.parentElement && d.parentElement.closest('details')) d.open = true;
      el.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' }); el.classList.remove('lit'); void el.offsetWidth; el.classList.add('lit'); }
  });
  // Opening one of the kinds (entities, intents, follows, views, mentions, ideas) opens everything under it, down to the last
  // type, each level set in from the one above with its own count and share. Closing it closes only that one.
  document.addEventListener('toggle', e => { const d = e.target; if (d.matches && d.matches('.stats details.kind') && d.open) d.querySelectorAll('details').forEach(x => { x.open = true; }); }, true);
  const statShape = s => JSON.stringify([s.app, s.total, s.every, (s.sections || []).map(x => [x.id, x.name, x.cover, x.about, x.is, x.kinds, (x.rows || []).map(r => [r.id, r.name, r.cover, r.about]), (x.items || []).map(i => [i.id, i.name, i.cover, i.about, i.list, i.rows.map(r => [r.id, r.name, r.cover, r.about])])]),
    s.kinds.map(k => [k.name, k.cover, k.about, k.types.map(x => [x.id, x.name, x.mark, x.icon, x.about])])]);
  let statsDrawn = '';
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
  views.stats = async () => {
    const s = await get('/api/stats');
    ready = () => { live = setInterval(tick, s.every || 8000); };      // how often is the ledger's to say (@PlatformDefault lists it for @stats)
    return statsPage(s);
  };
  beats.set('stats', tick);      // (read again at once when the page is looked at again: page/start.js)
