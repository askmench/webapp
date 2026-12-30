  /* ---------- Mench in numbers ----------
     Every interaction there ever was, in one number, and under it what they are: a line for each part of them, and set in under it one for each thing it is made of.
     Which parts there are, their order, and every name, icon and description are the ledger's (@stats lists them). A line says how large a share of all of them it is,
     as a bar and in percent, and leads to the page of what it counts. The bars all begin on one line, so that those of a part make up its own. */
  const shareOf = (a, of) => !of ? '' : a && a / of < 0.0005 ? '<0.1%' : (100 * (a || 0) / of).toFixed(1) + '%', barOf = (a, of) => (of ? (100 * (a || 0) / of).toFixed(2) : 0) + '%';
  const statLines = s => s.parts.flatMap(p => [p, ...p.rows]);
  function statsHtml(s) {
    const all = s.total.count, of = Hx('SayOfAllInteractions6yc8', "Of all {} {interactions}", n(all)), about = x => x.about ? ' title="' + esc(x.about) + '"' : '';
    const line = (x, cls = '') => '<a class="strow' + cls + '" href="/@' + esc(x.handle) + '"' + about(x) + '><span class="ico">' + coverIcon(x.cover) + '</span><span class="nm">' + esc(x.name) + '</span>'
      + '<span class="stbar" aria-hidden="true"><i class="' + (/\bappender_\d+|$/.exec(x.cover || '')[0]) + '" data-bar="' + x.id + '" style="width:' + barOf(x.count, all) + '"></i></span>'
      + '<i class="pc" data-pc="' + x.id + '" title="' + of + '">' + shareOf(x.count, all) + '</i><b data-n="' + x.id + '">' + n(x.count) + '</b></a>';
    return '<div class="stats"><div class="stall"><b data-n="' + s.total.id + '">' + n(all) + '</b><span><span class="pulse"></span><a href="/@' + esc(s.total.handle) + '"' + about(s.total) + '>' + esc(s.total.name) + '</a></span></div>'
      + s.parts.map(p => '<section class="stpart st-' + p.is + '"><h2>' + line(p) + '</h2>' + (p.about ? '<p class="hint">' + esc(p.about) + '</p>' : '') + p.rows.map(r => line(r, ' two')).join('') + '</section>').join('') + '</div>';
  }
  const statShape = s => JSON.stringify([s.app, s.total, s.every, s.parts], (k, v) => k === 'count' ? undefined : v);
  let statsDrawn = '';
  const statsPage = s => { statsDrawn = statShape(s); document.title = (s.app ? s.app.name : W('stats')) + ' | ' + SITE.name;
    return '<div class="head"><h1><span class="apn">' + (s.app ? coverIcon(s.app.cover) + esc(s.app.name) : esc(W('stats'))) + '</span><a class="btn line small" href="' + urlOf('ledger') + '">' + esc(W('history')) + '</a></h1></div>' + statsHtml(s); };
  async function tick() {
    if (document.hidden || route()[0] !== 'stats') return;
    let s; try { s = await get('/api/stats'); } catch (e) { return; }
    if (route()[0] !== 'stats') return;
    if (statShape(s) !== statsDrawn) $('main').innerHTML = statsPage(s); else paint(s);      // (something was added, renamed or removed on the ledger: the page is drawn again)
  }
  function paint(s) {                                       // write the numbers that changed, each with a short flash
    const all = s.total.count, at = (what, x) => document.querySelector('.stats [data-' + what + '="' + x.id + '"]');
    for (const x of [s.total, ...statLines(s)]) {
      const el = at('n', x), pc = at('pc', x), bar = at('bar', x), text = n(x.count);
      if (el && el.textContent !== text) { el.textContent = text; el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump'); }
      if (pc) pc.textContent = shareOf(x.count, all); if (bar) bar.style.width = barOf(x.count, all);
    }
  }
  views.stats = async () => {
    const s = await get('/api/stats');
    ready = () => { live = setInterval(tick, s.every || 8000); };      // how often is the ledger's to say (@PlatformDefault lists it for @stats)
    return statsPage(s);
  };
  beats.set('stats', tick);      // (read again at once when the page is looked at again: page/start.js)
