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
  function groveHtml(forest) {
    const hint = ofItself('HomeTree'), more = word('LearnMore');
    return '<section class="grove' + (ME ? ' brief' : '') + '" id="grove">'
      + '<div class="hero"><div>' + siteLogo('l') + '<h2>' + esc(SITE.name) + '</h2><p>' + esc(SITE.tagline || '') + '</p>' + heroFacts()
      + '<div class="go">' + (more && LEGEND.about ? '<a class="btn" href="' + appOn('slide', LEGEND.about) + '">' + esc(more.name) + icon('arrow-right') + '</a>' : '') + (ME ? '' : '<a class="btn line" href="' + urlOf('login') + '">' + esc(W('login')) + '</a>') + '</div>' + heroLaw() + '</div></div>'
      + '<div class="trail" id="trail" aria-live="polite"></div>'
      + '<div class="canopy" id="canopy" role="group" aria-label="' + esc(hint || SITE.name) + '" tabindex="-1"><svg class="edges" aria-hidden="true"></svg></div>'
      + '<a class="down" href="#feed" data-down aria-label="' + esc(W('intents')) + '">' + icon('chevron-down') + '</a></section>';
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
    const bg = SITE.background || '';
    const hero = '<div class="hero' + (bg ? ' lit' : '') + '"><div>' + siteLogo('l') + '<h2>' + esc(SITE.name) + '</h2><p>' + esc(SITE.tagline || '') + '</p>' + heroFacts() + heroLaw() + '</div></div>';
    // a site Mench lists under @HomeTree opens on its own intents as a tree; with nothing to walk it opens as any other
    const [feed, forest] = await Promise.all([get('/api/feed'), SITE.homeKind === 'tree' ? get('/api/forest').catch(() => null) : null]);
    const walk = !!forest && !!forest.roots && forest.roots.length > 0;
    if (walk) ready = () => groveStart(forest, $('grove'), grove);
    return (walk ? groveHtml(forest) : hero) + '<div class="sheet" id="feed">' + (feed.intents.length ? feed.intents.map(homeCard).join('') : empty(Tx('SayNothingHereYet', "Nothing here yet"), Tx('SayIntentsThatStartASequenceOnWillAppearHere700z', "{Intents} that start a sequence on {} will appear here.", SITE.name))) + '</div>'
      + (feed.more ? moreAt('/api/feed?before=' + feed.more, 'feed', true) : '');
  };
  leaving.push(() => { if (grove.stop) grove.stop(); });
