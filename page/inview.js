  // https://mench.com/@31777 Views
  /* ---------- in view: an intent counts as seen, and its videos play ----------
     An intent is seen when at least half of it (or half the screen, for a tall one) is on screen. At that moment, together,
     its videos start, muted, and a member's View Intent is written to Mench (the server keeps it to one per half hour
     per intent). Leaving the screen pauses them; a video the reader paused stays paused. Asked for less motion, the videos
     wait for a press, and the view is still written. A message from someone else counts the same way, while the page is in
     front: that view is the read receipt its sender sees. The reader's own messages write none. The videos of a document play
     as its part is read, and no view is written for it, nor for a cover (page/covers.js). No video asks for anything of its file before it is nearly on screen:
     a document can hold fifty. */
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
    const near = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { near.unobserve(e.target); e.target.preload = 'metadata'; } }), { rootMargin: '1200px 0px' });
    const SEL = 'article.intent[data-go], .now[data-view], li.msg[data-mid], section[data-dintentof], a.cover', each = (root, sel, act) => { if (root.matches && root.matches(sel)) act(root); if (root.querySelectorAll) root.querySelectorAll(sel).forEach(act); };
    const watch = root => { each(root, SEL, x => io.observe(x)); each(root, 'video[preload=none]', v => near.observe(v)); };
    new MutationObserver(ms => ms.forEach(m => m.addedNodes.forEach(n => { if (n.nodeType === 1) watch(n); }))).observe(document.body, { childList: true, subtree: true });
    watch(document.body);
    return { watch };
  })();
  // drawnPage: the page on screen, by its app and what it opens on (its tab or filters aside). Opening another one empties the
  // page at once, with a mark that it is coming, so a press is answered before the server is
  let drawnPage = '';                                       // empty until the first drawing, which leaves what the server sent with the page in place
  let turn = 0, read = '', grown = false;                   // read: what the server answered for the page on screen; grown: its list was lengthened with "Show more"
  /* What is in play in what is open: in the app in front, in the one it is a tab of, and in the part of it that is open. A skill is in play in every app it references, a loop in what it works on, and a goal in what it names
     (GET /api/skills/of, apps/6287.js). The first line under the head and the tabs says how many there are of each, how many numbers the app goes by (apps/7885069.apps.js), and how many agents work with it. A press opens it on all of them, each as Marketplace shows one, with whose
     it is, what it names and a way to change it (skPlay, apps/7704290.page.js). How many is asked as the page begins to load, so that the line is there with it, and again once a minute at the most. A page that lists skills by
     itself has no such line, nor has one of an entity or of an intent, which shows what references it, and what is shown with nothing around it. Nor is it there for whoever was not given the key action that shows it: to them an app is what they do in it.
     It is one line at every width, and ends in dots where there is no room for more. What an app has to say itself of a skill, a loop or a goal it says in the same way, with linkedLine, and nowhere else (#SayWhatIsLinkedInOneLine) */
  const plays = new Map(), NO_PLAYS = new Set(['home', 'entity', 'intent', 'apps', 'skills', 'loops', 'login', 'logout', 'join']);      // plays: what is open → { of, app, at: when it was asked, got: the answer on its way, its numbers (PLAYED), open: the reader opened the line, rows: what it opened on }
  const PLAYED = r => ({ n: r.n, loops: r.loops, goals: r.goals, agents: r.agents, waits: r.waits, nums: r.nums });
  function playsIn(name) {
    if (!given('MayReadSkillsInPlay') || NO_PLAYS.has(name) || !appOf(name)) return null;
    const app = appOf(name), over = overOf(name), tab = over ? tabsOf(over).find(e => e.key === name) : partsOf(name).find(e => e.key === partAt(name)), of = [...new Set([app, over && appOf(over), tab && '@' + tab.handle])].filter(Boolean).join(','), had = plays.get(of), wrote = nums.mark !== nums.first && (!had || had.mark !== nums.mark);
    if (had && !wrote && Date.now() - had.at < 60000) return had; const it = { n: 0, ...had, of, app, at: Date.now(), mark: nums.mark }; plays.set(of, it);      // (whoever has just done something themselves sees what it came to: a skill they wrote is counted)
    it.got = ask('/api/skills/of?at=' + plainly(of) + (wrote ? '&now=1' : '')).then(r => { if (r && r.ok) Object.assign(it, PLAYED(r)); }); return it;
  }
  async function skillBar(name, mine, it = playsIn(name)) {
    if (!it) return;
    const draw = () => {
      const main = $('main'), head = main && (main.querySelector('.head + .apptabs') || main.querySelector('.head')), had = main && main.querySelector('.skbar'); if (mine !== turn || !head || main.querySelector('#stbody, .apx')) return; if (!it.n && !it.nums) { if (had) had.remove(); return; }
      const loops = it.loops || 0, goals = it.goals || 0, skills = it.n - loops - goals, its = (k, one, many, of, or) => (k ? '<b>' + pic(of, or) + ' ' + (k === 1 ? one : many) + '</b>' : '');      // (each by its own picture, as Mench gives it)
      const says = its(skills, Hx('Say1Skill5q76', "1 {skill}"), Hx('SaySkills1hvu', "{} {skills}", n(skills)), 'Skill', 'bolt') + its(loops, Hx('Say1Loop61ru', "1 {loop}"), Hx('SayLoops0o5x', "{} {loops}", n(loops)), 'Loops', 'redo') + its(goals, Hx('Say1Goal7hh8', "1 {goal}"), Hx('SayGoals31fr', "{} {goals}", n(goals)), 'Goals', 'flag') + its(it.nums || 0, Hx('Say1Number5b74', "1 number"), Hx('SayNumbers3wde', "{} numbers", n(it.nums || 0)), 'NumbersThatDecide', 'hashtag') + '<i>' + Hx('SayInPlay8zti', "in play") + '</i>'
        + (it.waits ? '<span class="wait">' + (it.waits === 1 ? Hx('SayOneMoreWaitsForYourYes1ln1', "one more waits for your yes") : Hx('SayMoreWaitForYourYes2mxb', "{} more wait for your yes", n(it.waits))) + '</span>' : '') + (it.agents ? '<span>' + (it.agents === 1 ? Hx('Say1AgentWorksWithIt6kfe', "1 {agent} works with it") : Hx('SayAgentsWorkWithIt1q7p', "{} {agents} work with it", n(it.agents))) + '</span>' : '');      // (what is cut first where there is no room stands last)
      if (had) had.querySelector('.skbars').innerHTML = says; else { head.insertAdjacentHTML('afterend', '<section class="skbar"><button type="button" data-skplay aria-expanded="false" aria-controls="skplay"><span class="skbars">' + says + '</span>' + icon('chevron-down') + '</button><div id="skplay" hidden></div></section>'); if (it.open) playOpen(it); }
    };
    draw(); await it.got; draw();
  }
  async function playOpen(it) {
    const bar = document.querySelector('.skbar'), box = $('skplay'); if (!bar || !box) return; bar.querySelector('[data-skplay]').setAttribute('aria-expanded', !!it.open); box.hidden = !it.open; if (!it.open) return;
    if (!it.rows) box.innerHTML = '<p class="hint pad" role="status">' + icon('spinner') + ' ' + Hx('SayLoading', "Loading") + '</p>'; else box.innerHTML = await late('skPlay', it.rows, it.app);
    const r = await ask('/api/skills/of?list=1&at=' + plainly(it.of)); if (r && r.ok) { it.rows = r; const now = PLAYED(r); if (Object.keys(now).some(k => now[k] !== it[k])) { Object.assign(it, now); skillBar(route()[0], turn, it); } } const html = r && r.ok ? await late('skPlay', r, it.app) : it.rows ? '' : '<p class="hint pad">' + Hx('SayThatDidNotLoad', "That did not load") + '</p>'; if (html && box.isConnected) box.innerHTML = html;
  }
  document.addEventListener('click', e => { if (!e.target.closest('[data-skplay]')) return; const it = playsIn(route()[0]); if (it) { it.open = !it.open; playOpen(it); } });
  // what an app says itself of a skill, a loop or a goal: one line (`says`) that a press opens on the rest, for whoever sees the line over an app, and nothing for anybody else
  const linkedLine = (says, rest) => (given('MayReadSkillsInPlay') ? '<details class="skbar"><summary><span class="skbars"><span>' + says + '</span></span>' + icon('chevron-down') + '</summary>' + rest + '</details>' : '');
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
  // what stands on a page until what it shows is there: the row of its tabs, where it has one, and a circle that turns
  const waitFor = name => (ME && tabRow(name) ? appHead(APP_VIEWS[name]) : '') + '<div class="pageload" role="status"><span class="pagespin" aria-hidden="true"></span><span class="vh">' + Hx('SayLoading', "Loading") + '</span></div>';
  async function render() {
    const [name, arg] = route(), mine = ++turn, said = heard = [];
    closeDd(); waitNoMore();
    // Every page is an app, and arriving at one is a view of it: written to Mench once per arrival, with the entity
    // or the intent the page opened on. Drawing the same page again (Mench moved, a tab of it was chosen) is not
    // another arrival. The app is set before anything is asked, so every answer below is asked as it.
    appPage = appOf(name);
    const on = STAYS.has(name) && /\D/.test(arg || '') ? '' : String(arg || '').split(/[?#]/)[0];
    let stands = () => {};
    { const at = name + ':' + on.toLowerCase();
      if (at !== render.at) { render.at = at; stands = watchOpening(appPage, mine); appLoaded(appPage, name === 'entity' && on ? { entity: on } : (name === 'intent' || onAnIntent(name)) && /^[A-Za-z0-9]{1,55}$/.test(on) ? { intent: on } : null); } }
    playsIn(name);                                            // how many skills are in play in it: asked beside what the page shows
    if (mine > 1 || !pulseSeen) ask('/api/pulse').then(p => { if (p && mine === turn) pulseSeen = p.v; });       // read as the page starts to load, so a change made meanwhile is not missed (the first page came with it)
    clearInterval(live); live = 0; ready = null;
    leaving.forEach(f => f());                                // (a tree stops listening when its page is left or drawn again)
    menuDraw(name); backdrop(onPicture(name));
    document.title = SITE.name;
    const page = name + '/' + on.toLowerCase();
    // Messages draws a conversation beside its list by itself, and the list stays as it is (apps/3541686.page.js). It says false where the page has to be drawn whole
    if (views[name] && views[name].beside && drawnPage.startsWith(name + '/')) { heard = null; narrowTake(name); const own = views[name].beside(arg, mine, page); if (own) { stands(); waits.read = Date.now(); waitAnew(); return own; } heard = said; }
    if (drawnPage && page !== drawnPage && $('main')) { $('main').innerHTML = waitFor(name); tabsDrawn(); }      // (a tab that is pressed is the open one at once, and its page follows)
    else if (!drawnPage) setTimeout(() => { if (mine === turn && !drawnPage && !$('main').firstChild) { $('main').innerHTML = waitFor(name); tabsDrawn(); } }, 250);      // (the first page of a visit, where what it shows is a while on its way)
    const where = location.pathname + location.search, going = where !== render.where;      // the reader went somewhere: a page, or a tab of it
    if (going) pageBar(true);
    try {
      const view = await viewAt(name); if (mine !== turn) { if (heard === said) heard = null; return; }      // (its app comes first, where it has not: page/bring.js)
      narrowTake(name); const began = Date.now(), html = await view(arg);      // (what it is narrowed to, as its address says: page/narrow.js)
      if (heard === said) heard = null;
      if (mine !== turn) return;
      drawPage(html); read = said.join('\n'); grown = false; drawnPage = page;
      skillBar(name, mine); tabsDrawn();
      if (ready) ready(); narrowSay(); narrowed.told();
      watchMore(); shownOver(began); stands();
      if (location.hash.length > 1) { const part = document.getElementById(location.hash.slice(1)); if (part) part.scrollIntoView({ block: 'start' }); }   // an address that names a part of the page goes to that part
    } catch (e) { if (heard === said) heard = null; const ours = broke(e); if (mine === turn) { drawnPage = page; $('main').innerHTML = e.lacks ? (APP_VIEWS[name] ? appHead(APP_VIEWS[name]) : head(SITE.name)) + notGiven(e.lacks.power) : head(SITE.name) + empty(Tx('SayThatDidNotLoad', "That did not load"), ours ? Tx('SaySomethingInThisPageBrokeItWasReportedWithout4nb5', "Something in this page broke. It was reported, without your name. Try again in a moment.") : Tx('SayTryAgainInAMoment60t2', "{}. Try again in a moment.", e.message)); read = ''; } }
    finally { if (mine === turn) { render.where = location.pathname + location.search; if (going) pageBar(false); waits.read = Date.now(); waitAnew(); } }      // (a page may have put its own address right)
  }

