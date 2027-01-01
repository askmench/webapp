  /* ---------- a home page that is a tree to walk (a site Mench lists under @HomeTree) ----------
     The site stands at the root as the entity it is, a circle. The intents it pins are its first branches, squares, and each
     intent branches into the intents it leads to. One node is "here": the intents it leads to are named beside it, and a press on
     one steps there. The way walked is drawn in yellow and listed beside the tree, where a step back is a press too.
     Everything named is an intent on Mench; nothing is drawn that is not there. */
  // What a site's home states under its name (@HomeFacts): each with its name and value as Mench gives them, leading
  // to the intent that explains it, or to the entity itself
  const heroFacts = () => (SITE.facts || []).length ? '<p class="hfacts">' + SITE.facts.map(f => '<a class="hfact" href="' + esc(f.intent ? '/' + f.intent : '/@' + f.handle) + '"><span>' + esc(f.name) + '</span><b>' + esc(f.value) + '</b></a>').join('') + '</p>' : '';
  // The privacy policy and the terms stand under the left menu (.law, sent with the page: apps/14565.js). A phone shows no left menu, so there they stand under the title
  const heroLaw = () => { const two = document.querySelector('.railkeep .law'); return two ? two.outerHTML : ''; };
  const grove = { path: null, grown: false, stop: null };      // where the reader is in the tree of the home page
  const heroGo = (more$ = '') => { const more = word('LearnMore'); return '<div class="go">' + (more && LEGEND.about ? '<a class="btn" href="' + appOn('slide', LEGEND.about) + '">' + esc(more.name) + icon('arrow-right') + '</a>' : '') + (ME ? '' : '<a class="btn line" href="' + urlOf('login') + '">' + esc(W('login')) + '</a>') + more$ + '</div>'; };
  const heroSays = (go = '') => siteLogo('l') + '<h2>' + esc(SITE.name) + '</h2><p>' + esc(SITE.tagline || '') + '</p>' + heroFacts() + go + heroLaw();
  // `under`: the covers stand over it, with the words of the site, and it is the same trees to look into
  function groveHtml(forest, under = false) {
    const hint = ofItself('HomeTree');
    return '<section class="grove' + (ME || under ? ' brief' : '') + (under ? ' under' : '') + '" id="grove">' + (under ? '' : '<div class="hero"><div>' + heroSays(heroGo()) + '</div></div>')
      + '<div class="trail" id="trail" aria-live="polite"></div>'
      + '<div class="canopy" id="canopy" role="group" aria-label="' + esc(hint || SITE.name) + '" tabindex="-1"><svg class="edges" aria-hidden="true"></svg></div>'
      + (under ? '' : '<a class="down" href="#feed" data-down aria-label="' + esc(W('intents')) + '">' + icon('chevron-down') + '</a>') + '</section>';
  }
  function groveStart(forest, sec, grove) {
    const box = sec && sec.querySelector('.canopy'), trail = sec && sec.querySelector('.trail'), svg = box && box.querySelector('svg');
    if (!box || !svg) return;
    if (grove.stop) grove.stop();
    const P = forest.intents, hint = ofItself('HomeTree'), calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches, NS = 'http://www.w3.org/2000/svg';
    const kids = path => path.length ? ((P[path[path.length - 1]] || { next: [] }).next.filter(t => P[t] && !path.includes(t))) : forest.roots.filter(t => P[t]);
    const ok = path => Array.isArray(path) && path.every((t, i) => kids(path.slice(0, i)).includes(t));
    let path = ok(grove.path) ? grove.path : forest.roots.length === 1 ? [forest.roots[0]] : [];      // a site with one pinned intent opens on it
    const idOf = p => p.join('/'), nodes = new Map(), edges = new Map(), at = new Map();               // what is drawn, by the path that leads to it
    let frame = 0, want = new Map(), lines = [];
    // where everything stands for the node that is "here": the step before it to the left, what it leads to on the right
    function layout() {
      const Wd = box.clientWidth, Hd = box.clientHeight, small = Wd < 560, out = new Map(), ln = [];
      const first = kids(path), few = first.length <= 4, pad = parseFloat(getComputedStyle(box).paddingBottom) || 0;      // a few choices are drawn large
      const xNow = small ? 42 : 96, x1 = xNow + (small ? 66 : Math.round(Math.min(280, Math.max(150, Wd * .16)))), lw = Math.max(110, Math.min(few ? 300 : 340, Wd - x1 - 40 - (small ? 44 : few ? 64 : 110)));
      // the steps after those share the room there is, up to five of them where it is wide
      const xs = [xNow, x1, x1 + 40 + lw + (small ? 4 : 26)], most = Wd > 1100 ? 6 : 5, on = Math.round(Math.min(330, Math.max(56, (Wd - xs[2] - 60) / (most - 3)))); while (xs.length < most && xs[xs.length - 1] + on < Wd - 14) xs.push(xs[xs.length - 1] + on);
      const SLOT = few ? (small ? 74 : 104) : small ? 50 : 54, FAR = few ? 22 : 15, cy = (Hd - pad) / 2;
      box.style.setProperty('--lw', lw + 'px'); box.classList.toggle('few', few);
      if (path.length) { const pp = path.slice(0, -1); out.set(idOf(pp), { path: pp, x: small ? -24 : xNow - 120, y: cy, role: 'past', r: 7 }); ln.push([idOf(pp), idOf(path), 'walked']); }
      out.set(idOf(path), { path, x: xNow, y: cy, role: 'here', r: path.length ? 20 : 26 });
      const size = (p, level) => { const k = level < xs.length - 1 ? kids(p) : []; return Math.max(level === 1 ? SLOT : FAR, k.reduce((sum, t) => sum + size([...p, t], level + 1), 0)); };
      const total = first.reduce((sum, t) => sum + size([...path, t], 1), 0), fit = Math.min(1, (Hd - pad - 12) / Math.max(1, total));
      const place = (p, level, top) => {
        const h = size(p, level) * fit, k = level < xs.length - 1 ? kids(p) : [];
        out.set(idOf(p), { path: p, x: xs[level], y: top + h / 2, role: level === 1 ? 'next' : 'far', r: level === 1 ? (few ? 12 : 9) : 4, leaf: !kids(p).length, i: out.size });
        ln.push([idOf(p.slice(0, -1)), idOf(p), level === 1 ? 'choice' : 'far']);
        let y = top + (h - k.reduce((sum, t) => sum + size([...p, t], level + 1), 0) * fit) / 2;
        for (const t of k) { place([...p, t], level + 1, y); y += size([...p, t], level + 1) * fit; }
      };
      let y = cy - total * fit / 2;
      for (const t of first) { place([...path, t], 1, y); y += size([...path, t], 1) * fit; }
      box.classList.toggle('tight', SLOT * fit < 40);
      return [out, ln];
    }
    const curve = (a, b) => { const x0 = a.x + a.r + 3, x1 = b.x - b.r - 3, mx = (x0 + x1) / 2; return 'M' + x0.toFixed(1) + ' ' + a.y.toFixed(1) + 'C' + mx.toFixed(1) + ' ' + a.y.toFixed(1) + ' ' + mx.toFixed(1) + ' ' + b.y.toFixed(1) + ' ' + x1.toFixed(1) + ' ' + b.y.toFixed(1); };
    function paint() {
      for (const [id, el] of nodes) { const p = at.get(id); if (p) { el.style.transform = 'translate(' + (p.x - p.r).toFixed(1) + 'px,' + p.y.toFixed(1) + 'px) translateY(-50%)'; el.style.opacity = p.o.toFixed(3); } }
      for (const [key, el] of edges) { const [a, b] = key.split('>'), pa = at.get(a), pb = at.get(b); if (pa && pb) { el.setAttribute('d', curve(pa, pb)); el.style.opacity = Math.min(pa.o, pb.o).toFixed(3); } }
    }
    function signals() {                                     // a point of light runs along each way that can be taken from here
      svg.querySelectorAll('.sig').forEach(x => x.remove());
      if (calm) return;
      let i = 0;
      for (const [a, b, kind] of lines) if (kind === 'choice' && edges.has(a + '>' + b)) {
        const dot = document.createElementNS(NS, 'circle'), move = document.createElementNS(NS, 'animateMotion');
        dot.setAttribute('r', '2.4'); dot.setAttribute('class', 'sig');
        move.setAttribute('dur', '2.8s'); move.setAttribute('begin', (-0.45 * i++).toFixed(2) + 's'); move.setAttribute('repeatCount', 'indefinite'); move.setAttribute('path', edges.get(a + '>' + b).getAttribute('d'));
        dot.appendChild(move); svg.appendChild(dot);
      }
    }
    function draw(grow) {
      const [next, ln] = layout(), here = at.get(idOf(path)) || { x: next.get(idOf(path)).x, y: next.get(idOf(path)).y };
      want = next; lines = ln;
      // nodes: one button for each, made once and moved
      for (const [id, w] of next) {
        let el = nodes.get(id);
        const intent = w.path.length ? P[w.path[w.path.length - 1]] : null, title = intent ? intent.title : SITE.name;
        if (!el) {
          el = document.createElement('button'); el.type = 'button'; el.dataset.node = id;
          el.innerHTML = '<span class="g">' + (intent ? '' : siteLogo()) + '</span><span class="lb"></span>';
          el.querySelector('.lb').textContent = title;
          box.appendChild(el); nodes.set(id, el);
          const from = at.get(idOf(w.path.slice(0, -1))) || here;                       // a new node grows out of the one it follows
          at.set(id, { x: from.x, y: from.y, r: w.r, o: 0 });
        }
        el.className = 'nd ' + (intent ? 'nintent ' : 'nsite ') + w.role + (w.leaf ? ' leaf' : ''); el.removeAttribute('aria-hidden');
        el.style.setProperty('--i', w.i || 0);
        el.tabIndex = w.role === 'far' ? -1 : 0;
        el.setAttribute('aria-label', w.role === 'here' ? (intent ? Tx('SayOpenThis1wto', "{}. Open this", title) : title) : w.role === 'past' ? Tx('SayBackTo1isk', "Back to {}", title) : title);
        if (w.role === 'here') el.setAttribute('aria-current', 'step'); else el.removeAttribute('aria-current');
      }
      // the order in the page is the order on the screen, so the Tab key walks it as the eye does: back, here, the choices from the top
      const rank = { past: 0, here: 1, next: 2, far: 3 }, order = [...next].sort((a, b) => rank[a[1].role] - rank[b[1].role] || a[1].y - b[1].y).map(x => nodes.get(x[0])), held = document.activeElement;
      order.forEach((el, i) => { const before = box.children[i + 1] || null; if (before !== el) box.insertBefore(el, before); });      // children[0] is the drawing of the links
      if (held && held !== document.activeElement && box.contains(held)) held.focus({ preventScroll: true });
      for (const [a, b, kind] of ln) { const key = a + '>' + b; let el = edges.get(key); if (!el) { el = document.createElementNS(NS, 'path'); svg.insertBefore(el, svg.firstChild); edges.set(key, el); } el.setAttribute('class', kind); }
      const keep = new Set(ln.map(l => l[0] + '>' + l[1]));
      for (const [id, el] of nodes) if (!next.has(id)) { el.className = 'nd gone'; el.tabIndex = -1; el.setAttribute('aria-hidden', 'true'); }      // on its way out: not a choice any more
      svg.querySelectorAll('.sig').forEach(x => x.remove());
      // then everything moves to where it now stands; what is no longer in sight fades where it is
      const from = new Map([...at].map(([id, p]) => [id, { ...p }])), t0 = performance.now(), DUR = calm ? 0 : 620;
      const delay = id => grow && !calm ? Math.max(0, (id ? id.split('/').length : 0) - path.length) * 150 : 0;
      cancelAnimationFrame(frame);
      const tick = now => {
        let busy = false;
        for (const [id, p] of from) {
          const w = next.get(id), t = DUR ? Math.min(1, Math.max(0, (now - t0 - delay(id)) / DUR)) : 1, e = 1 - Math.pow(1 - t, 3);
          if (t < 1) busy = true;
          at.set(id, w ? { x: p.x + (w.x - p.x) * e, y: p.y + (w.y - p.y) * e, r: p.r + (w.r - p.r) * e, o: p.o + (1 - p.o) * e } : { ...p, o: p.o * (1 - e) });
        }
        paint();
        if (busy) return void (frame = requestAnimationFrame(tick));
        for (const [id, el] of nodes) if (!next.has(id)) { el.remove(); nodes.delete(id); at.delete(id); }
        for (const [key, el] of edges) if (!keep.has(key)) { el.remove(); edges.delete(key); }
        signals();
      };
      frame = requestAnimationFrame(tick);
      // beside the tree: the way walked, and what the intent that is "here" says
      const intent = path.length ? P[path[path.length - 1]] : null, steps = [[], ...path.map((t, i) => path.slice(0, i + 1))], shown = steps.length > 5 ? [steps[0], null, ...steps.slice(-3)] : steps;
      trail.innerHTML = '<ol class="crumbs">' + shown.map(s => s === null ? '<li class="gap" aria-hidden="true">…</li>'
        : '<li class="' + (s.length ? 'nintent' : 'nsite') + (s.length === path.length ? ' here' : '') + '"><button type="button" data-step="' + esc(idOf(s)) + '"' + (s.length === path.length ? ' aria-current="step"' : '') + '>' + esc(s.length ? P[s[s.length - 1]].title : SITE.name) + '</button></li>').join('') + '</ol>'
        + '<p class="said">' + esc(intent ? intent.text : hint) + '</p>'
        + (intent ? '<a class="open" href="/' + esc(path[path.length - 1]) + '">' + icon('arrow-right') + '<span>#' + esc(path[path.length - 1]) + '</span></a>' : '');
      const row = trail.querySelector('.crumbs'); row.scrollLeft = row.scrollWidth;
    }
    const step = to => { if (!ok(to)) return; path = to; grove.path = to; draw(false); };
    const onClick = e => {
      if (e.target.closest('[data-down]')) { e.preventDefault(); const feed = $('feed'); if (feed) feed.scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'start' }); return; }
      const b = e.target.closest('[data-node], [data-step]');
      if (!b || !sec.contains(b)) return;
      const id = b.dataset.node !== undefined ? b.dataset.node : b.dataset.step, to = id ? id.split('/') : [];
      if (idOf(to) === idOf(path)) { if (path.length && b.dataset.node !== undefined) go('/' + path[path.length - 1]); return; }      // the node that is "here" opens its intent
      step(to);
      if (b.dataset.node !== undefined) { const first = box.querySelector('.nd.next') || box.querySelector('.nd.here'); if (first && e.detail === 0) first.focus(); }   // by keyboard, the reader goes on from the first choice
    };
    const onKey = e => {
      const on = document.activeElement && document.activeElement.closest ? document.activeElement.closest('.nd') : null, list = [...box.querySelectorAll('.nd.next')].sort((a, b) => at.get(a.dataset.node).y - at.get(b.dataset.node).y);
      if (e.key === 'ArrowLeft' && path.length) { e.preventDefault(); step(path.slice(0, -1)); requestAnimationFrame(() => { const el = box.querySelector('.nd.here'); if (el) el.focus(); }); }
      else if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && list.length) { e.preventDefault(); const i = list.indexOf(on), el = list[i < 0 ? 0 : (i + (e.key === 'ArrowDown' ? 1 : list.length - 1)) % list.length]; el.focus(); }
      else if (e.key === 'ArrowRight' && on && on.classList.contains('next')) { e.preventDefault(); on.click(); }
    };
    // the tree reaches from the column to the edge of the window, and stands beside the words when there is room
    const fit = () => {
      const main = sec.parentElement.getBoundingClientRect(), lit = document.body.classList.contains('lit'), bleed = lit ? Math.max(0, document.documentElement.clientWidth - main.right - 20) : 0;
      sec.style.setProperty('--bleed', bleed + 'px'); sec.classList.toggle('beside', main.width + bleed >= 880);
      if (box.clientWidth && nodes.size) { const [next, ln] = layout(); want = next; lines = ln; for (const [id, w] of next) if (at.has(id)) at.set(id, { x: w.x, y: w.y, r: w.r, o: 1 }); paint(); signals(); }
    };
    sec.addEventListener('click', onClick); box.addEventListener('keydown', onKey);
    const seen = 'ResizeObserver' in window ? new ResizeObserver(fit) : null; if (seen) seen.observe(sec);      // the window changed, or the menu beside it was folded or opened
    window.addEventListener('resize', fit);
    grove.stop = () => { cancelAnimationFrame(frame); window.removeEventListener('resize', fit); if (seen) seen.disconnect(); grove.stop = null; };
    fit(); draw(!grove.grown); grove.grown = true;
  }
  views.home = async () => {
    if (SITE.homeKind === 'genie') return late('genieHome');      // a site Mench lists under @GenieHome opens on what Genie does (apps/7970506.page.js)
    const bg = SITE.background || '', lit = bg ? ' lit' : '';
    // a site Mench lists under @HomeTree opens on its own intents as a tree; with nothing to walk it opens as any other
    const [feed, forest, chosen] = await Promise.all([SITE.covers ? null : get('/api/feed'), SITE.homeKind === 'tree' ? get('/api/forest').catch(() => null) : null, SITE.covers ? earlyTake('/api/covers').then(r => r || get('/api/covers')) : null]);
    const walk = !!forest && !!forest.roots && forest.roots.length > 0;
    if (walk) ready = () => groveStart(forest, $('grove'), grove);
    // one it lists under @HomeCovers opens on the trees it chose, as covers, and on nothing else
    if (chosen) return '<div class="hero cvhero' + lit + '"><div>' + heroSays(heroGo(given('MayPlaceEntities') ? '<button type="button" class="btn line" data-cvpick>' + icon('pen') + Hx('SayChooseWhatStandsHere', "Choose what stands here") + '</button>' : '')) + '</div></div><section class="cvhome" id="covers">'
      + (chosen.covers.length ? coverList(chosen.covers) : empty(Tx('SayNothingHereYet', "Nothing here yet"), Tx('SayTheTreesThatAreChosenForThisPageStandHere249s', "The trees that are chosen for this page stand here."))) + '</section>' + (walk ? groveHtml(forest, true) : '');
    const hero = '<div class="hero' + lit + '"><div>' + heroSays() + '</div></div>';
    return (walk ? groveHtml(forest) : hero) + '<div class="sheet" id="feed">' + (feed.intents.length ? feed.intents.map(homeCard).join('') : empty(Tx('SayNothingHereYet', "Nothing here yet"), Tx('SayIntentsThatStartASequenceOnWillAppearHere700z', "{Intents} that start a sequence on {} will appear here.", SITE.name))) + '</div>'
      + (feed.more ? moreAt('/api/feed?before=' + feed.more, 'feed', true) : '');
  };
  leaving.push(() => { if (grove.stop) grove.stop(); });

  /* The window over the covers: which trees the home page of this site opens on, and in which order. It is there for whoever may place any entity. A row is carried by its grip, or moved with the arrow keys; what is typed over them
     is looked for among the intents everybody can read, and a press puts one on the page, last. Nothing changes before Save. */
  coversOpen = windowOnce(coversOpen);                      // it reads the covers before it opens (page/onewindow.js)
  async function coversOpen() {
    const lost = () => Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"), r = await ask('/api/covers').catch(() => null); if (!r || !r.ok) return toast((r && r.error) || lost());
    let list = r.covers.map(c => ({ hashtag: c.hashtag, title: c.title, pic: c.pic })), turn$ = 0; const was = list.map(c => c.hashtag).join(), dirty = () => list.map(c => c.hashtag).join() !== was, d = document.createElement('dialog'); d.className = 'dlg cvw'; d.setAttribute('aria-label', Tx('SayChooseWhatStandsHere', "Choose what stands here"));
    const face = c => '<span class="cvwp">' + (c.pic && c.pic.kind === 'photo' ? '<img src="' + esc(c.pic.url) + '" alt="" loading="lazy">' : icon(c.pic ? 'play' : 'hashtag')) + '</span><span class="cvwt"><b>' + esc(c.title) + '</b><small>#' + esc(c.hashtag) + '</small></span>';
    const row = c => '<li data-cvof="' + esc(c.hashtag) + '"><button type="button" class="cvgrip" data-cvgrip aria-label="' + Hx('SayMoveDragItOrPressTheUpOrDownArrowKey6fj1', "Move {}: drag it, or press the up or down arrow key", esc(c.title)) + '"></button>' + face(c) + '<button type="button" class="tdots" data-cvoff aria-label="' + Hx('SayTakeOffThePage74rq', "Take {} off the page", esc(c.title)) + '">' + icon('times') + '</button></li>';
    const draw = () => { d.querySelector('.cvl').innerHTML = list.map(row).join(''); d.querySelector('[type=submit]').disabled = !dirty() || !list.length; };
    d.innerHTML = '<form novalidate><h2>' + Hx('SayChooseWhatStandsHere', "Choose what stands here") + '</h2><p class="say">' + Hx('SayTheHomePageOfOpensOnTheseTreesInThisOrderAnd8grg', "The home page of {} opens on these trees, in this order, and so does {Feed} for whoever is not signed in. Each shows its own picture, or the shape of its tree.", '<b>' + esc(SITE.name) + '</b>') + '</p>'
      + fl('cvfind', Tx('SayAddOne', "Add one"), '<input class="field" id="cvfind" type="search" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="' + Hx('SayItsTitleOrItsHashtag5qig', "Its title or its #{hashtag}") + '">') + '<ul class="cvf" hidden></ul><ol class="cvl" tabindex="-1" autofocus></ol>' + dlgEnd(Tx('SaySave', "Save")) + '</form>';
    document.body.appendChild(d); draw(); const f = d.querySelector('form'), found = d.querySelector('.cvf'), box = d.querySelector('#cvfind'), hits = new Map();
    const leave = async () => { if (dirty() && !(await sure(Tx('SayCloseWithoutSaving2yf9', "Close without saving?"), Tx('SayClose', "Close"), Tx('SayWhatYouChangedHereIsNotSaved0t2n', "What you changed here is not saved.")))) return; d.close(); };
    const look = async () => { const typed = box.value.trim(), mine = ++turn$, r = typed.length < 2 ? null : await ask('/api/covers/find?q=' + plainly(typed)).catch(() => null); if (mine !== turn$ || !d.isConnected) return;
      hits.clear(); for (const c of (r && r.found) || []) if (!list.some(x => x.hashtag === c.hashtag)) hits.set(c.hashtag, c); found.hidden = typed.length < 2;
      found.innerHTML = hits.size ? [...hits.values()].map(c => '<li><button type="button" data-cvon="' + esc(c.hashtag) + '">' + face(c) + icon('plus') + '</button></li>').join('') : found.hidden ? '' : '<li class="hint">' + Hx('SayNoIntentEverybodyCanReadHasThat', "No {intent} everybody can read has that") + '</li>'; };
    rowSorter(d, { rows: '.cvl > li', grip: '[data-cvgrip]', held: 'cvdrag', box: () => d, moved: () => { list = [...d.querySelectorAll('.cvl > li')].map(li => list.find(c => c.hashtag === li.dataset.cvof)); d.querySelector('[type=submit]').disabled = !dirty(); } });
    let wait = 0; box.addEventListener('input', () => { clearTimeout(wait); wait = setTimeout(look, 220); });
    d.addEventListener('click', e => { if (e.target.closest('[data-close]')) return leave(); sayIn(f, '');
      const off = e.target.closest('[data-cvoff]'), on = e.target.closest('[data-cvon]'); if (off) { list = list.filter(c => c.hashtag !== off.closest('li').dataset.cvof); draw(); } else if (on) { list.push(hits.get(on.dataset.cvon)); box.value = ''; look(); draw(); const last = d.querySelector('.cvl').lastElementChild; last.classList.add('cvnew'); last.scrollIntoView({ block: 'nearest' }); box.focus({ preventScroll: true }); } });
    f.addEventListener('submit', async e => { e.preventDefault(); if (!dirty() || !list.length) return; const go = d.querySelector('[type=submit]'); go.disabled = true;
      const done = await post('/api/covers', { order: list.map(c => c.hashtag), off: r.covers.map(c => c.hashtag).filter(h => !list.some(c => c.hashtag === h)) }).catch(() => null); if (!done || !done.ok) { go.disabled = false; return sayIn(f, (done && done.error) || lost()); } d.close(); toast(Tx('SaySaved', "Saved")); render(); });
    d.addEventListener('cancel', e => { if (e.target === d) { e.preventDefault(); leave(); } }); d.addEventListener('close', () => d.remove()); d.showModal();
  }
  document.addEventListener('click', e => { if (e.target.closest && e.target.closest('[data-cvpick]')) { e.preventDefault(); coversOpen(); } });
