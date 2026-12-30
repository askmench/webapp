  // https://mench.com/@31777 Views
  /* ---------- in view: an intent counts as seen, and its videos play ----------
     An intent is seen when at least half of it (or half the screen, for a tall one) is on screen. At that moment, together,
     its videos start, muted, and a member's View Intent is written to Mench (the server keeps it to one per half hour
     per intent). Leaving the screen pauses them; a video the reader paused stays paused. Asked for less motion, the videos
     wait for a press, and the view is still written. A message from someone else counts the same way, while the page is in
     front: that view is the read receipt its sender sees. The reader's own messages write none. */
  const inView = (() => {
    const calm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches, told = new Map();
    const keyOf = el => el.dataset.view || (el.matches('article.intent[data-go]') ? el.dataset.go.slice(1) : el.matches('li.msg:not(.own)') && !document.hidden ? el.dataset.mid : '');
    const vids = el => [...el.querySelectorAll('video')].filter(v => !v.closest('article.intent') || v.closest('article.intent') === el || !el.matches('article.intent'))
      .filter(v => !v.closest('.glance, .peek, dialog'));
    const io = new IntersectionObserver(es => es.forEach(e => {
      const el = e.target, seen = e.isIntersecting && (e.intersectionRatio >= 0.5 || e.intersectionRect.height >= window.innerHeight * 0.5);
      if (!seen) { vids(el).forEach(v => { if (!v.paused) { v.dataset.auto = '1'; v.pause(); } }); return; }
      const key = keyOf(el);
      if (ME && key && /^[A-Za-z0-9]{1,55}$/.test(key)) {
        const k = key.toLowerCase(), t = told.get(k) || 0;
        if (Date.now() - t > 1800000) { told.set(k, Date.now()); post('/api/seen', { intent: key }).catch(() => told.delete(k)); }
      }
      if (calm()) return;
      vids(el).forEach(v => { if (v.dataset.held) return; v.muted = true; const go = v.play(); if (go && go.catch) go.catch(() => {}); });
    }), { threshold: [0, 0.5, 0.75, 1] });
    // a pause the reader makes is theirs: the video waits for them after that
    document.addEventListener('pause', e => { const v = e.target; if (v.tagName === 'VIDEO') { if (v.dataset.auto) delete v.dataset.auto; else if (!v.ended && document.contains(v)) v.dataset.held = '1'; } }, true);
    document.addEventListener('play', e => { const v = e.target; if (v.tagName === 'VIDEO') delete v.dataset.held; }, true);
    const SEL = 'article.intent[data-go], .now[data-view], li.msg[data-mid]';
    const watch = root => { if (root.matches && root.matches(SEL)) io.observe(root); if (root.querySelectorAll) root.querySelectorAll(SEL).forEach(x => io.observe(x)); };
    new MutationObserver(ms => ms.forEach(m => m.addedNodes.forEach(n => { if (n.nodeType === 1) watch(n); }))).observe(document.body, { childList: true, subtree: true });
    watch(document.body);
    return { watch };
  })();
  // drawnPage: the page on screen, by its app and what it opens on (its tab or filters aside). Opening another one empties the
  // page at once, with a mark that it is coming, so a press is answered before the server is
  let drawnPage = '';                                       // empty until the first drawing, which leaves what the server sent with the page in place
  let turn = 0, read = '', grown = false;                   // read: what the server answered for the page on screen; grown: its list was lengthened with "Show more"
  /* The loops that work on the app in front: a loop works on an app when its intent references the app's entity, or an entity that
     does the app's work in a loop (@NewModels, for All Models). A bar under the app's head names each, how often it runs
     and when next, and leads to it. Asked again once a minute at the most. */
  const loopsOn = new Map();                                // app → { at, loops }
  async function loopBar(app, mine) {
    if (!ME || !app || PAGE_APPS.home === app || document.querySelector('#stbody, #main .apx')) return;      // (Apps lists the loops itself, and the page of an app the ones it works with)
    let got = loopsOn.get(app);
    if (!got || Date.now() - got.at > 60000) { const r = await ask('/api/loops/of?app=' + encodeURIComponent(app)); got = { at: Date.now(), loops: (r && r.loops) || [] }; loopsOn.set(app, got); }
    const main = $('main'); if (mine !== turn || !got.loops.length || !main || main.querySelector('.loopbar')) return;
    const bar = document.createElement('div'); bar.className = 'loopbar'; bar.setAttribute('role', 'note');
    bar.innerHTML = pic('Loops', 'clock-rotate-left') + '<span>' + (got.loops.length === 1 ? Hx('SayALoopWorksOnThisApp8o57', "{A loop} works on this {app}:") : Hx('SayLoopsWorkOnThisApp3mz4', "{} {loops} work on this {app}:", n(got.loops.length))) + ' '
      + got.loops.map(l => '<a href="/' + esc(l.hashtag) + '">' + esc(l.title || '#' + l.hashtag) + '</a> <small>' + esc([l.says, l.paused ? Tx('SayPaused', "Paused") : l.next ? Tx('SayIn2tg4', "in {}", loopUntil(l.next)) : ''].filter(Boolean).join(' · ')) + '</small>').join(', ') + '</span>';
    const head = main.querySelector('.head + .apptabs') || main.querySelector('.head'); if (head) head.after(bar); else main.prepend(bar);
  }
  // The bar at the very top while a page is read: when the reader goes somewhere, a page or a tab of one. It shows after a
  // tenth of a second, so a page that comes at once shows none, and fills and fades when the page is drawn. A page drawn
  // again as Mench moves shows none.
  let barAt = 0;
  function pageBar(on) {
    let b = document.getElementById('pagebar');
    if (!b) { b = document.createElement('div'); b.id = 'pagebar'; b.className = 'pagebar'; b.setAttribute('aria-hidden', 'true'); b.innerHTML = '<i></i>'; document.body.appendChild(b); }
    const i = b.firstChild;
    if (on) { barAt = Date.now(); b.classList.remove('done', 'on'); i.style.width = ''; void b.offsetWidth; b.classList.add('on'); return; }
    if (!b.classList.contains('on')) return;
    const seen = Date.now() - barAt > 120;
    if (seen) i.style.width = getComputedStyle(i).width;      // it fills from where it stood
    b.classList.remove('on');
    if (!seen) return;
    void i.offsetWidth; b.classList.add('done'); i.style.width = '100%';
    setTimeout(() => { if (!b.classList.contains('on')) { b.classList.remove('done'); i.style.width = ''; } }, 500);
  }
  async function render() {
    const [name, arg] = route(), mine = ++turn, said = heard = [];
    closeDd();
    if ((ME && ME.loginAs) || $('asbar')) late('asBar').catch(() => {});      // signed in as someone else through Login As: the bar that says so (apps/27238.page.js)
    // Every page is an app, and arriving at one is a view of it: written to Mench once per arrival, with the entity
    // or the intent the page opened on. Drawing the same page again (Mench moved, a tab of it was chosen) is not
    // another arrival. The app is set before anything is asked, so every answer below is asked as it.
    appPage = appOf(name);
    const on = STAYS.has(name) && /\D/.test(arg || '') ? '' : String(arg || '').split(/[?#]/)[0];
    { const at = name + ':' + on.toLowerCase();
      if (at !== render.at) { render.at = at; appLoaded(appPage, name === 'entity' && on ? { entity: on } : (name === 'intent' || ON_AN_INTENT.has(name)) && /^[A-Za-z0-9]{1,55}$/.test(on) ? { intent: on } : null); } }
    if (mine > 1 || !pulseSeen) ask('/api/pulse').then(p => { if (p && mine === turn) pulseSeen = p.v; });       // read as the page starts to load, so a change made meanwhile is not missed (the first page came with it)
    clearInterval(live); live = 0; ready = null;
    leaving.forEach(f => f());                                // (a tree stops listening when its page is left or drawn again)
    menuDraw(name); backdrop(onPicture(name));
    document.title = SITE.name;
    const page = name + '/' + on.toLowerCase();
    // Messages draws a conversation beside its list by itself, and the list stays as it is (apps/3541686.page.js). It says false where the page has to be drawn whole
    if (views[name] && views[name].beside && drawnPage.startsWith(name + '/')) { heard = null; const own = views[name].beside(arg, mine, page); if (own) return own; heard = said; }
    if (drawnPage && page !== drawnPage && $('main')) { $('main').innerHTML = (ME && tabRow(name) ? appHead(APP_VIEWS[name]) : '') + '<div class="pageload" role="status"><span class="pagespin" aria-hidden="true"></span><span class="vh">' + Hx('SayLoading', "Loading") + '</span></div>'; tabsDrawn(); }      // (a tab that is pressed is the open one at once, and its page follows)
    const where = location.pathname + location.search, going = where !== render.where;      // the reader went somewhere: a page, or a tab of it
    if (going) pageBar(true);
    try {
      const view = await viewAt(name); if (mine !== turn) { if (heard === said) heard = null; return; }      // (its app comes first, where it has not: page/bring.js)
      const html = await view(arg);
      if (heard === said) heard = null;
      if (mine !== turn) return;
      $('main').innerHTML = html; read = said.join('\n'); grown = false; drawnPage = page;
      loopBar(appPage, mine); tabsDrawn();
      if (ready) ready();
      watchMore();
      if (location.hash.length > 1) { const part = document.getElementById(location.hash.slice(1)); if (part) part.scrollIntoView({ block: 'start' }); }   // an address that names a part of the page goes to that part
    } catch (e) { if (heard === said) heard = null; if (mine === turn) { drawnPage = page; $('main').innerHTML = head(SITE.name) + empty(Tx('SayThatDidNotLoad', "That did not load"), Tx('SayTryAgainInAMoment60t2', "{}. Try again in a moment.", e.message)); read = ''; } }
    finally { if (mine === turn) { render.where = location.pathname + location.search; if (going) pageBar(false); } }      // (a page may have put its own address right)
  }

