  /* Skills and Loops, two tabs of Apps (apps/7704290.js, apps/3904406.run.js; the page around them: apps/6287.page.js). A skill is something that can be done, when it is asked for: with an app, in a space, or by Mench. A loop is
     one that repeats by itself. Each is an intent, and is shown as intents are: by its title and what it says, under the one that leads to it, with no picture; it opens on its own page, where it is read, followed and changed.

     What this reader has besides the skills of the apps is read whole (skKnown): the skills of their spaces, those Mench works by, what their connections brought in, their loops, and what waits for a yes. The skills of the apps are too many
     for that, so some of them are asked for at a time (skAsk). Without a word typed the skills stand by whose they are: a line for each space, for each connection, for Mench and for each app, with how many it has, which opens on them
     in place. A few words give the skills themselves, whosever they are. The loops are one list, those that ask for their writer first.

     A skill is in place from the moment it is written by whoever may. One an AI model suggests, or somebody writes for a space or an app they do not run, waits for a yes: it is read whole here, and approved or declined. So is a loop
     an AI model suggests, which is its reader's own once they approve it. */
  const skKnown = { data: null, at: 0, who: 0, by: new Map() }, skGot = new Map();      // by: how many of them reference each app, and how many of those are loops; skGot: some of the skills of the apps, by what was asked for
  const skIsLoop = x => x.does.includes('loop'), skNo = x => !!x.waits && x.waits.every(w => w.no), skAsks = x => !!x.waits && x.waits.some(w => w.yours && !w.no);      // whoever runs the space said no; and it waits for this reader
  const skWrong = x => x.state === 'trouble' || x.ok === false;      // a loop that asks for its writer: a run that was not done, times that are none
  const skRuns = x => !skIsLoop(x) || (!!x.ok && !x.paused);         // a skill is in use as long as it is in place, and a loop while it runs at its times
  async function skRead() {
    const r = await get('/api/skills'), named = new Map((r.tags || []).map(t => [t.key, t.name])), spaces = new Map((r.spaces || []).map(s => [s.handle, s.name])); r.all = r.intents || []; r.spaces = r.spaces || []; r.listings = r.listings || [];
    const homes = new Map(r.listings.map(l => [l.h, l.t])), by = new Map();
    for (const x of r.all) {
      x.find = low([x.name, x.tag, x.about, x.from, ...(x.in || []).map(h => spaces.get(h) || h), ...(x.tags || []).map(k => named.get(k) || k), ...(x.listings || []).map(h => homes.get(h)), ...x.does.map(stOne)].filter(Boolean).join(' '));
      if (!x.waits) for (const k of x.tags || []) if (k[0] === '@') { const at = low(k.slice(1)), had = by.get(at) || { n: 0, loops: 0 }; by.set(at, { n: had.n + 1, loops: had.loops + (skIsLoop(x) ? 1 : 0) }); }
    }
    Object.assign(skKnown, { data: r, at: Date.now(), who: ME ? ME.id : 0, by }); return r;
  }
  const skOf = h => (skKnown.by.get(low(h)) || {}).n || 0, skLoopsOf = x => (skKnown.by.get(low(x.handle)) || {}).loops || 0, skAll = () => (stFresh(skKnown) ? skKnown.data.all : []);
  const skFor = x => (x.tags || []).filter(k => k[0] === '@').map(k => appShelf.get(low(k.slice(1)))).filter(Boolean), skSpacesOf = () => (stFresh(skKnown) ? skKnown.data.spaces : []);      // the apps one is about; the spaces of the reader that have skills
  const skOne = (x, part) => part === 'apps' || (part === 'loops') === skIsLoop(x);      // whether one is listed in a tab: every one, the loops, or the skills that are none
  // whether one is of a category: of one of the reader's spaces, or for an app of that category. And how it stands: in place, or running; asking for somebody: a loop itself, or the app a skill is for
  const skIn = (x, group) => !group || (x.in || []).includes(group) || skFor(x).some(a => a.group === group), skIs = (x, status) => !status || (status === 'active' ? skRuns(x) : status === 'attention' ? (skIsLoop(x) ? skWrong(x) : skFor(x).some(a => a.bad)) : false);
  const skList = (part, { status = '', group = '', words = [] }) => skAll().filter(x => !x.waits && skOne(x, part) && skIs(x, status) && skIn(x, group) && stFits(x, words));
  // what waits for a yes, in a tab: among the skills, the loops, both, or those for its apps. What was declined is no part of the number
  const skWaits = (part, { group = '', words = [] }, no = false) => skAll().filter(x => x.waits && skNo(x) === no && skIn(x, group) && stFits(x, words) && (part === 'apps' || stIntents(part) ? skOne(x, part) : x.waits.some(w => { const a = appShelf.get(low(w.space)); return !!a && stIn(a, part); })));
  // The skills of the apps are among them, all of them or those of one category of apps, unless one of the reader's spaces is looked at; and the apps some of whose skills stand in the list
  const skOfApps = ({ group }) => !group || stApps.data.groups.some(g => g.handle === group), skApps = by => (skOfApps(by) ? stSort(stList('apps', { ...by, words: [] }).filter(x => stSkills(x) > skLoopsOf(x))) : []);
  // What is asked of them where something is typed: what is typed, and in which category or which apps. Nothing where they are not among them
  function skAskFor(by) {
    const typed = (by.words || []).filter(w => w.length > 1); if (!typed.length || !skOfApps(by)) return null;
    return { q: typed.join(' '), ...(by.status ? { app: skApps(by).slice(0, 60).map(x => x.handle).join(',') || '-' } : by.group ? { category: by.group } : {}) };
  }
  const skKey = what => JSON.stringify(what);
  // how many fit: the reader's own and those of the apps, which are asked for where something is typed (not known yet: undefined)
  function skCount(part, by) {
    const own = skList(part, by).length; if (part === 'loops') return own; const what = skAskFor(by), got = what && skGot.get(skKey(what)); if (what) return got && !got.busy ? own + got.n : undefined;
    return own + ((by.words || []).length || !skOfApps(by) ? 0 : !by.group && !by.status ? stApps.data.skills || 0 : stList('apps', by).reduce((t, x) => t + (x.skills || 0), 0));
  }

  /* ---------- some of the skills of the apps ---------- */
  // What was asked of them: { rows, more, n, cut: there are more than the server looked through, busy: the question on its way, failed }. Asked again with `more`, the next of them are put behind
  async function skAsk(what, more = false) {
    const key = skKey(what), had = skGot.get(key); if (had && (had.busy || !more || !had.more)) return had.busy || had;
    const at = had || { rows: [], more: false, n: 0 }; skGot.set(key, at); if (what.app === '-') return at;
    return (at.busy = (async () => {
      const r = await ask('/api/skills?' + Object.entries({ ...what, from: at.rows.length || '' }).filter(([, v]) => v).map(([k, v]) => k + '=' + plainly(v)).join('&')).catch(() => null);
      return Object.assign(at, r && r.ok ? { rows: [...at.rows, ...r.rows], more: !!r.more, n: r.n || at.n, cut: r.cut } : { more: false, failed: true }, { busy: null });
    })());
  }
  // What is typed is looked for among all of them, for the number of the tab and for what stands in the list; and where nothing is, those of each app that stands open
  let skTurn = 0;
  async function skLook() {
    const mine = ++skTurn, words = stWords(), wants = [skAskFor({ status: st.status, words }), ...(st.part === 'skills' || st.part === 'apps' ? [skAskFor(stBy())] : []), ...(st.part !== 'skills' || words.length ? [] : [...st.open].filter(k => k[0] === '@').map(k => ({ app: k.slice(1) })))].filter(Boolean); if (!ME || !stApps.data || !wants.length) return;
    if (skGot.size > 60) skGot.clear(); await Promise.all(wants.map(x => skAsk(x))); if (mine === skTurn && $('stbody')) stDraw();
  }
  const skWait = () => '<p class="stmore dim" role="status">' + icon('spinner') + ' ' + Hx('SayLooking64uq', "Looking…") + '</p>';
  const skMore = (what, got) => (got.more ? '<p class="stmore"><button type="button" class="btn line small" data-skmore="' + esc(skKey(what)) + '" data-at="' + got.rows.length + '">' + esc(W('SeeMore')) + '</button></p>' : '');
  async function skGoOn(btn) {
    const what = JSON.parse(btn.dataset.skmore), was = Number(btn.dataset.at) || 0; if (btn.disabled) return; btn.disabled = true; const got = await skAsk(what, true), list = btn.closest('.stmore').previousElementSibling; if (!btn.isConnected || !list) return;
    list.insertAdjacentHTML('beforeend', got.rows.slice(was).map(x => skLine(x, { mixed: !what.app })).join('')); btn.disabled = false; if (got.more) btn.dataset.at = got.rows.length; else btn.closest('.stmore').remove();
  }

  /* ---------- a line, and a list of them ---------- */
  /* A line, of an intent: its title, which leads to it, the first of what it says, and how it stands. One that leads to others listed here opens on them in place, so that a skill is found by going
     down from what it is for. `kids`: those under each, or none where the lines were found by typing */
  const skUnder = list => { const tags = new Set(list.map(x => x.tag)), kids = new Map(), tops = [], seen = new Set();
    for (const x of list) { if (x.under && x.under !== x.tag && tags.has(x.under)) kids.set(x.under, [...(kids.get(x.under) || []), x]); else tops.push(x); }
    for (const [k, of] of kids) kids.set(k, of.sort((a, b) => a.place - b.place));      // (in the order it leads to them)
    const walk = x => { if (seen.has(x.tag)) return; seen.add(x.tag); (kids.get(x.tag) || []).forEach(walk); }; tops.forEach(walk);
    for (const x of list) if (!seen.has(x.tag)) { tops.push(x); walk(x); }      // (a ring of intents leading to each other has no top: the first stands for it)
    return { tops, kids }; };
  function skStand(x, { mixed, loops }) {                   // what is to be said of how it stands: whose it is where they stand mixed, that it is a loop where not all of them are, what is wrong, then, of a loop, its times in the reader's own clock
    const at = (kind, text, tip) => '<span' + (kind ? ' class="' + kind + '"' : '') + (tip ? ' title="' + tip + '"' : '') + '>' + text + '</span>', loop = skIsLoop(x), homes = x.listings || [], home = h => { const l = (skKnown.data ? skKnown.data.listings : []).find(y => y.h === h); return l ? l.t : ''; };
    const whose = !mixed ? '' : (x.apps || []).map(h => appShelf.get(low(h))).filter(Boolean).map(a => a.name).join(', ') || x.from || (x.in || []).map(h => ((skKnown.data ? skKnown.data.spaces : []).find(s => s.handle === h) || {}).name).filter(Boolean).join(', ');
    return [whose ? at('stdo', esc(whose)) : '', loop && !loops ? at('stdo', esc(stOne('loop')), Hx('SayALoopRunsOnAScheduleGenieDoesNotAnswerGuests29lh', "{A loop} runs on a schedule: {Genie} does not answer {guests} by it")) : '',
      loop && !x.ok ? at('bad', Hx('SayNotSet', "Not set"), Hx('SayTheseAreNotFiveCronFieldsSoItDoesNotRun4z52', "These are not five cron fields, so it does not run")) : '', x.state === 'trouble' ? at('bad', x.stands ? esc(bgState(x.stands)) : Hx('SayItsLastRunWasNotDone', "Its last run was not done")) : '',
      loop && x.ok ? at('', esc(loopOften(x)), esc(x.says)) : '', x.paused ? at('', icon('pause') + ' ' + Hx('SayPaused', "Paused")) : loop && x.next ? at('', Hx('SayNextIn1iyq', "next in {}", esc(loopUntil(x.next)))) : '', loop && x.last ? at('', Hx('SayLastRan61ub', "last ran {}", esc(agoWords(x.last)))) : '',
      homes.length ? at('', homes.length === 1 && home(homes[0]) ? esc(home(homes[0])) : Hx('SayListings8f6b', "{} {listings}", n(homes.length)), esc(homes.map(home).filter(Boolean).join(', '))) : '', x.yes ? at('', icon('check') + ' ' + Hx('SayWaitsForYourYes0ugd', "waits for your yes")) : ''].filter(Boolean).join('');
  }
  function skLine(x, how = {}) {                             // how: { kids: what each leads to, mixed: they are of several, loops: they are all loops }
    const { kids } = how, key = stKey(x), under = kids && kids.get(x.tag), open = !!under && st.open.has(x.tag), count = y => (kids.get(y.tag) || []).reduce((t, k) => t + 1 + count(k), 0), stand = skStand(x, how), name = esc(stName(x));
    return '<li><div class="stl">' + (under ? '<button type="button" class="stlo" data-skopen="' + esc(x.tag) + '" aria-expanded="' + open + '" aria-label="' + Hx('SayWhatLeadsTo13qr', "What {} leads to", name) + '">' + icon('chevron-right') + '</button>' : '')
      + '<a class="stla" href="/' + esc(x.tag) + '" data-glance="' + esc(key) + '"><b>' + (x.limited ? icon('lock') + ' ' : '') + name + '</b>' + (x.about ? '<span>' + esc(x.about) + '</span>' : '') + (stand ? '<small>' + stand + '</small>' : '') + '</a>'
      + (under ? '<button type="button" class="stln" data-skopen="' + esc(x.tag) + '" tabindex="-1" aria-hidden="true">' + n(count(x)) + '</button>' : '')
      + (x.edits ? '<button type="button" class="stle" data-skedit="' + esc(x.tag) + '" title="' + Hx('SayEdit', "Edit") + '" aria-label="' + Hx('SayEdit', "Edit") + ': ' + name + '">' + pic('IdeaEditor', 'feather') + '</button>' : '') + '</div>'
      + (open ? '<ul>' + under.map(k => skLine(k, how)).join('') + '</ul>' : '') + '</li>';
  }
  const skLines = (list, mixed = false) => { const t = mixed ? { tops: list, kids: null } : skUnder(list), how = { kids: t.kids, mixed, loops: list.every(skIsLoop) }; return '<ul class="stls">' + t.tops.map(x => skLine(x, how)).join('') + '</ul>'; };
  // Loops in the order they are looked at: what is wrong, by when they run next, the paused, then what Mench does by itself, in its own order
  const skSortLoops = list => [...list].sort((a, b) => !!a.ours - !!b.ours || skWrong(b) - skWrong(a) || (a.ours ? 0 : !!a.paused - !!b.paused || (a.next || Infinity) - (b.next || Infinity) || stName(a).localeCompare(stName(b), undefined, { sensitivity: 'base' })));

  /* ---------- whose they are ---------- */
  /* Each whose skills these are: { key, name, pic, n: how many, list: its skills, or app: the app whose skills are asked for }. The reader's own spaces, or the reader where they run none, what each connection brought in and Mench, and then the apps; of one category
     of apps, or of those that ask for their member, those apps alone, since what else is about an app is listed with it */
  function skHolders(by) {
    const own = by.group || by.status === 'attention' ? [] : skList('skills', by), { spaces } = skKnown.data, out = [], put = (key, name, cover, list) => { if (list.length) out.push({ key, name, pic: coverIcon(cover, '') || avatar({ cover, name }), n: list.length, list }); };
    for (const s of spaces.filter(s => !s.core)) put('p:' + s.handle, s.name, s.cover, own.filter(x => !x.from && !x.core && (x.in || []).includes(s.handle)));
    if (!spaces.some(s => s.handle === ME.handle)) put('me', Tx('SayYours', "Yours"), ME.cover, own.filter(x => !x.from && (x.in || []).includes(ME.handle)));
    for (const name of new Set(own.map(x => x.from).filter(Boolean))) put('c:' + name, name, '', own.filter(x => x.from === name));
    for (const s of spaces.filter(s => s.core)) put('p:' + s.handle, s.name, s.cover, own.filter(x => x.core));
    return [...out, ...skApps(by).map(x => ({ key: '@' + x.handle, name: stName(x), pic: stPic(x), n: stSkills(x) - skLoopsOf(x), app: x }))];
  }
  const skFirst = 8;                                         // how many of an app's skills stand under its line: all of them are on its page
  function skHolder(h) {
    const open = st.open.has(h.key), what = h.app && { app: h.app.handle }, got = open && what ? skGot.get(skKey(what)) : null, own = open && h.app ? skList('skills', {}).filter(x => (x.tags || []).some(k => low(k) === '@' + low(h.app.handle))) : [], some = got ? [...own, ...got.rows].slice(0, skFirst) : own.slice(0, skFirst);
    return '<li class="skh"><button type="button" class="skhl" data-skhold="' + esc(h.key) + '" aria-expanded="' + open + '"><span class="skhp">' + h.pic + '</span><b>' + esc(h.name) + '</b><small>' + stMany(h.n) + '</small>' + icon('chevron-right') + '</button>'
      + (!open ? '' : !h.app ? skLines(h.list) : (some.length ? skLines(some, false) : '') + (!got || got.busy ? skWait() : h.n > some.length ? '<p class="stmore"><a class="btn small line" href="' + esc(stOn(h.app)) + '#skills">' + Hx('SaySeeAll1hy0', "See all {}", n(h.n)) + '</a></p>' : '')) + '</li>';
  }
  function skHold(key) { if (st.open.has(key)) st.open.delete(key); else st.open.add(key); stDraw(); skLook(); }
  function skBody(part) {
    if (!stFresh(skKnown)) return skWait(); const by = stBy(), own = skList(part, by);
    if (part === 'loops') return own.length ? skLines(skSortLoops(own)) : by.status || by.group || by.words.length ? stNone(part) : skNoLoop();
    if (by.words.length) {                                   // the skills themselves: the reader's own that fit, and those of the apps
      const what = skAskFor(by), got = what && skGot.get(skKey(what)), rows = got ? got.rows : [], soon = !!what && (!got || got.busy);
      return own.length || rows.length ? skLines([...own, ...rows], true) + (got && got.more ? skMore(what, got) : soon ? skWait() : '') : soon ? skWait() : stNone(part);
    }
    if (!skOfApps(by)) return own.length ? skLines(own) : stNone(part);      // those of one space
    const holders = skHolders(by), to = Math.max(stBatch, st.shown); if (!holders.length) return by.status || by.group ? stNone(part) : skNone(skKnown.data);
    return '<ul class="skhs">' + holders.slice(0, to).map(skHolder).join('') + '</ul>' + (holders.length > to ? stMoreBtn(to) : '');
  }
  // Under the apps, where something is typed: the first skills and loops that hold it, and the way to all of them. Where what asks for its member is looked at: the loops that do
  function skBeside() {
    const by = stBy(), what = skAskFor(by), got = what && skGot.get(skKey(what)), sec = (part, rows, k, more = '') => (!rows.length ? '' : stSec(esc(menuSay('AppsTabs', part)), n(k) + more, skLines(rows.slice(0, skFirst), true) + (k > skFirst ? '<p class="stmore"><a class="btn small line" data-keep data-sttab href="' + esc(stUrl(part, st)) + '">' + Hx('SaySeeAll1hy0', "See all {}", n(k) + more) + '</a></p>' : '')));
    const own = by.words.length ? skList('skills', by) : [], loops = skSortLoops(skList('loops', by)); return sec('skills', [...own, ...(got ? got.rows : [])], own.length + (got ? got.n : 0), got && got.cut ? '+' : '') + sec('loops', loops, loops.length);
  }
  /* The skills of one app, on its page: what the reader has of them besides, then its own, by name, as far as they are scrolled. A box looks among them where there are many. (The loops that work on it stand above, each with its times) */
  const skMine = { app: '', q: '', own: [], wait: 0 };
  function skOfApp(r, start) {
    const skills = r.with.filter(x => !skIsLoop(x)), many = (r.app.skills || 0) + skills.length; if (!many) return ''; const acts = new Map((r.acts || []).filter(a => a.tag).map(a => [a.tag, a])); Object.assign(skMine, { app: r.app.handle, q: '', own: skills.map(x => ({ ...x, yes: (acts.get(x.tag) || {}).changes })) });
    for (const x of skMine.own) x.find = low([x.name, x.tag, x.about].join(' ')); if (r.app.skills && ME) start.push(() => { skAsk({ app: skMine.app }).then(skMineDraw); if (location.hash === '#skills') { const at = $('skills'); if (at) at.scrollIntoView(); } });
    return '<div id="skills">' + (many > 12 ? '<div class="cnbar"><label class="appqin">' + pic('Search', 'search') + '<input id="skmq" type="search" placeholder="' + Hx('SaySearchTheSkillsOf5q59', "Search the {skills} of {}", esc(stName(r.app))) + '" aria-label="' + Hx('SaySearchTheSkillsOf5q59', "Search the {skills} of {}", esc(stName(r.app))) + '" autocomplete="off" autocapitalize="off" spellcheck="false"></label></div>' : '') + '<div id="skmine">' + skMineBody() + '</div></div>';
  }
  function skMineBody() {
    const words = low(skMine.q).trim().split(/\s+/).filter(Boolean), typed = words.filter(w => w.length > 1), what = { app: skMine.app, ...(typed.length ? { q: typed.join(' ') } : {}) }, got = skGot.get(skKey(what)), own = skMine.own.filter(x => stFits(x, words)), app = appShelf.get(low(skMine.app));
    if (!ME) return '<p class="hint pad"><a class="u" href="' + esc(loginFor()) + '">' + esc(W('login')) + '</a></p>';
    return (own.length || (got && got.rows.length) ? skLines([...own, ...(got ? got.rows : [])]) : '') + (!got ? (app && !app.skills ? '' : skWait()) : got.busy && !got.rows.length ? skWait() : got.more ? skMore(what, got) : !own.length && !got.rows.length ? '<p class="appnone dim">' + Hx('SayNoSkillHoldsThoseWords121o', "No {skill} holds those words.") + '</p>' : '');
  }
  function skMineDraw() { const at = $('skmine'); if (at) stPut(at, skMineBody()); }
  document.addEventListener('input', e => { if (e.target.id !== 'skmq') return; skMine.q = e.target.value; skMineDraw(); clearTimeout(skMine.wait); skMine.wait = setTimeout(async () => { const q = low(skMine.q).trim().split(/\s+/).filter(w => w.length > 1).join(' '); await skAsk({ app: skMine.app, ...(q ? { q } : {}) }); skMineDraw(); }, 220); });

  /* ---------- what waits for a yes ---------- */
  /* Whole, since it is read to be approved: its name, when it applies, what is said or done, of a loop when it runs and as whom, who wrote it, and for which space or app. Whoever runs that says yes or no to it here, to the words that stand here */
  function skCard(x) {
    const homes = x.listings || [], home = h => { const l = skKnown.data.listings.find(y => y.h === h); return l ? l.t : ''; }, by = x.by && x.by.handle ? '<a href="/@' + esc(x.by.handle) + '" data-glance="@' + esc(x.by.handle) + '">' + esc(x.by.name || x.by.handle) + '</a>' : '';
    return '<article class="card skcard"><h3><a href="/' + esc(x.tag) + '" data-glance="#' + esc(x.tag) + '">' + esc(stName(x)) + '</a>' + (x.edits ? '<button type="button" class="stle" data-skedit="' + esc(x.tag) + '" title="' + Hx('SayEdit', "Edit") + '" aria-label="' + Hx('SayEdit', "Edit") + ': ' + esc(stName(x)) + '">' + pic('IdeaEditor', 'feather') + '</button>' : '') + '</h3>'
      + (x.when ? '<p><b>' + Hx('SayWhenItApplies', "When it applies") + '</b><br>' + esc(x.when) + '</p>' : '') + (x.how ? '<p class="skhow"><b>' + Hx('SayWhatIsSaidOrDone', "What is said or done") + '</b><br>' + esc(x.how) + '</p>' : '')
      + (skIsLoop(x) ? '<p><b>' + Hx('SayWhenItRuns', "When it runs") + '</b><br>' + esc(loopOften(x)) + (x.says ? ' <span class="dim">(' + esc(x.says) + ')</span>' : '') + '<br><span class="dim">' + Hx('SayWithYourYesItIsALoopOfYoursAndRunsAsYouOnYou2pgw', "With your yes it is {a loop} of yours, and runs as you, on your own keys.") + '</span></p>' : '')
      + '<p class="dim">' + (!by ? esc(agoWords(x.time)) : x.bot ? Hx('SaySuggestedBy755c', "Suggested by {}, {}", by, esc(agoWords(x.time))) : Hx('SayWrittenBy9o75', "Written by {}, {}", by, esc(agoWords(x.time)))) + (homes.length ? ' · ' + Hx('SayFor6xk3', "for {}", homes.length < 4 ? esc(homes.map(home).filter(Boolean).join(', ')) : Hx('SayListings8f6b', "{} {listings}", n(homes.length))) : '') + '</p>'
      + x.waits.map(w => '<div class="skgo"><span class="dim">' + (w.self ? '' : w.yours ? Hx('SayFor6fw3', "For {}", '<b>' + esc(w.name) + '</b>') : w.no ? Hx('SayWhoeverRunsDeclinedItChangeItAndTheyAreAsked8xzs', "Whoever runs {} declined it. Change it, and they are asked again.", '<b>' + esc(w.name) + '</b>') : Hx('SayWaitsForWhoeverRuns469o', "Waits for whoever runs {}", '<b>' + esc(w.name) + '</b>')) + '</span>'
        + (w.yours ? (w.no ? '' : '<button type="button" class="btn small line" data-skno="' + esc(w.space) + '" data-skof="' + esc(x.tag) + '">' + Hx('SayDecline', "Decline") + '</button>') + '<button type="button" class="btn small" data-skyes="' + esc(w.space) + '" data-skof="' + esc(x.tag) + '">' + icon('check') + ' ' + Hx('SayApprove', "Approve") + '</button>' : '') + '</div>').join('') + '</article>';
  }
  function skSuggested(part) {
    const by = stBy(), all = skWaits(part, by), no = skWaits(part, by, true), asks = all.filter(skAsks), rest = all.filter(x => !skAsks(x)), cards = of => '<div class="skcards">' + of.map(skCard).join('') + '</div>'; if (!stFresh(skKnown)) return skWait();
    return (asks.length ? stSec(Hx('SayWaitForYourYes', "Wait for your yes"), n(asks.length), cards(asks)) : '') + (rest.length ? stSec(Hx('SayWaitForSomebodyElse', "Wait for somebody else"), n(rest.length), cards(rest)) : '')
      + (all.length ? '' : empty(Tx('SayNothingWaits', "Nothing waits"), Tx('SayWhatAnAIModelSuggestsOrSomebodyWritesForASpa7cph', "What {an AI model} suggests, or somebody writes for {a space} they do not run, stands here until it is approved.")))
      + (no.length ? '<details class="skoff"><summary>' + Hx('SayDeclined3vi3', "{} declined", n(no.length)) + '</summary>' + cards(no) + '</details>' : '');
  }
  async function skDecide(btn, yes) {
    const x = skAll().find(y => y.tag === btn.dataset.skof), space = yes ? btn.dataset.skyes : btn.dataset.skno, w = x && x.waits && x.waits.find(y => y.space === space), loop = !!x && skIsLoop(x); if (!w) return;
    if (!yes && !(await sure(loop ? Tx('SayDeclineThisLoop89cw', "Decline this {loop}?") : Tx('SayDeclineThisSkill1dmn', "Decline this {skill}?"), Tx('SayDecline', "Decline"), loop ? Tx('SayItDoesNotRunYouFindItHereAmongWhatWasDecline7ey0', "It does not run. You find it here, among what was declined.") : Tx('SayItIsNotUsedWhoeverWroteItSeesThatAndCanChang50jg', "It is not used. Whoever wrote it sees that, and can change it to ask again.")))) return;
    btn.disabled = true; const r = await post('/api/skills/decide', { skill: x.tag, space, version: x.version, yes }).catch(() => null); btn.disabled = false;
    if (!r || !r.ok) { toast((r && r.error) || Tx('SayThatDidNotWorkTryAgain4st2', "That did not work. Try again")); return stAnew(); }
    toast(!yes ? Tx('SayDeclined', "Declined") : loop ? Tx('SayApprovedItRunsFromNowOn06ga', "Approved. It runs from now on") : Tx('SayApprovedItIsInPlaceFromNowOn8j3q', "Approved. It is in place from now on")); stAnew();
  }
  // what is said where there is none
  const skNone = r => empty(Tx('SayNoSkillYet', "No {skill} yet"), r.kind ? Tx('SayASkillIsAnIntentThatReferencesItsFirstLineTh8ejg', "{A skill} is {an intent} that references @{}: its first line the name, then when it applies, an empty line, and what {Genie} says or does.", r.kind.handle) : Tx('SayASkillBelongsToASpaceWhoseConnectionsBringIt8f0p', "{A skill} belongs to {a space} whose {connections} bring its {listings} in, and applies to the ones {Genie} is on for. Ask whoever runs this {space} to add you to it in {Spaces}."));
  const skNoLoop = () => '<div class="empty"><b>' + Hx('SayNoLoopsYet', "No {loops} yet") + '</b>' + Hx('SayStartOneAnIntentWithALineSuchAsAndTheAIModel0gvl', "Start one: {an intent} with a line such as {} and the {AI models} to ask.", '<code>@' + esc(H('Loops') || 'Loops') + ' 0 9 * * *</code>') + '</div>';
  // What stands over the skills, and over the loops: what adds one
  const skOver = part => (part === 'loops' ? { extra: '<button type="button" class="btn small" data-loopnew>' + pic('NewLoop', 'plus') + '<span>' + esc(W('NewLoop')) + '</span></button>' } : { extra: skNew(), under: '<div class="pf ex sk" id="skformat"></div>', ready: () => { if (sk.form) skFormOpen(); } });
  views.skills = () => stPage('skills'); views.loops = () => stPage('loops');
  document.addEventListener('click', e => {
    const open = e.target.closest('[data-skopen]'), hold = e.target.closest('[data-skhold]'), more = e.target.closest('[data-skmore]'), edit = e.target.closest('[data-skedit]'), yes = e.target.closest('[data-skyes]'), no = e.target.closest('[data-skno]');
    if (open) { const t = open.dataset.skopen; if (st.open.has(t)) st.open.delete(t); else st.open.add(t); if ($('skmine')) skMineDraw(); else stDraw(); }
    else if (hold) skHold(hold.dataset.skhold);
    else if (more) skGoOn(more);
    else if (edit) { e.preventDefault(); composer({ edit: edit.dataset.skedit }); }
    else if (yes || no) skDecide(yes || no, !!yes);
  });
  /* ---------- the form that adds a skill ---------- */
  const sk = { form: false, busy: false, only: [], scope: 'every', space: '', hot: -1, want: '', wants: null, draft: { name: '', when: '', how: '' } };
  const skSpaces = () => (skKnown.data ? skKnown.data.spaces : []).filter(s => !s.core), skListings = () => (skKnown.data ? skKnown.data.listings : []).filter(l => l.in.includes(sk.space));      // the spaces a skill can be added for, and the listings of the one chosen
  const skTitle = h => { const l = skKnown.data && skKnown.data.listings.find(x => x.h === h); return l ? l.t : ''; };
  const skNew = () => (skSpaces().length ? '<button class="btn small" type="button" data-sknew>' + icon('plus') + ' ' + Hx('SayNewSkill', "New {skill}") + '</button>' : '');
  function skForm() {
    const all = skSpaces(), d = sk.draft; if (!all.some(s => s.handle === sk.space)) sk.space = (all.find(s => s.handle === st.group) || all[0] || {}).handle || '';
    const p = all.find(s => s.handle === sk.space) || {}, homes = skListings(); sk.only = sk.only.filter(h => homes.some(l => l.h === h));
    return '<form class="skform" id="skform" novalidate>'
      + (all.length > 1 ? '<label class="skf"><span>' + Hx('SaySpace', "{Space}") + '</span><select class="field" data-skspace>' + all.map(s => '<option value="' + esc(s.handle) + '"' + (s.handle === sk.space ? ' selected' : '') + '>' + esc(s.name) + '</option>').join('') + '</select></label>' : '')
      + '<label class="skf"><span>' + Hx('SayWhatTheGuestWants', "What the {guest} wants") + '</span><select class="field" id="skwant">' + skWants() + '</select><small id="skthere">' + skThere() + '</small></label>'
      + '<label class="skf"><span>' + Hx('SayName', "Name") + '</span><input class="field" id="skname" type="text" maxlength="120" autocomplete="off" value="' + esc(d.name) + '" placeholder="' + Hx('SayLateCheckout', "Late checkout") + '"></label>'
      + '<label class="skf"><span>' + Hx('SayWhenItApplies', "When it applies") + '</span><small>' + Hx('SayTheSituationOrTheQuestionItAnswersInASentenc99k7', "The situation or the question it answers, in a sentence or two. {Genie} matches {a guest}'s {message} to it.") + '</small>'
      + '<textarea class="field" id="skwhen" rows="2" maxlength="600" placeholder="' + Hx('SayAGuestAsksToLeaveLaterThanTheCheckoutTime', "{A guest} asks to leave later than the checkout time") + '">' + esc(d.when) + '</textarea></label>'
      + '<label class="skf"><span>' + Hx('SayWhatGenieSaysOrDoes5ey1', "What {Genie} says or does") + '</span><small>' + Hx('SayWhatHoldsTrueAndHowToAnswerGenieAnswersFromT3v7e', "What holds true, and how to answer. {Genie} answers from this and never beyond it.") + '</small>'
      + '<textarea class="field" id="skhow" rows="7" maxlength="6000" placeholder="' + Hx('SayCheckoutIsAt11AmALaterCheckoutIsFreeUntil1Pm3ddn', "Checkout is at 11 am. A later checkout is free until 1 pm when nobody arrives that day…") + '">' + esc(d.how) + '</textarea></label>'
      + '<fieldset class="skf skscope"><legend>' + esc(W('SkillAppliesTo')) + '</legend>'
      + menuPairs('SkillAppliesTo', {}, { every: [esc(p.name || '')] }).map(([k, name]) => '<label class="skopt"><input type="radio" name="skscope" value="' + k + '"' + (sk.scope === k ? ' checked' : '') + (k === 'only' && !homes.length ? ' disabled' : '') + '><span>' + name + '</span></label>').join('')
      + '<div id="skonly"' + (sk.scope === 'only' ? '' : ' hidden') + '>' + skOnly() + '</div></fieldset>'
      + (p.runs ? '' : '<p class="hint">' + Hx('SayWhoeverRunsApprovesItBeforeItIsUsed596f', "Whoever runs {} approves it before it is used.", esc(p.name || '')) + '</p>') + '<div class="skgo"><p class="exsay" id="sksay" role="status" hidden></p><button class="btn line" type="button" data-skcancel>' + Hx('SayCancel', "Cancel") + '</button><button class="btn" type="submit" id="skadd">' + icon('check') + ' ' + Hx('SayAddTheSkill', "Add the {skill}") + '</button></div></form>';
  }
  // what guests want, to choose from: the tree of the space, read as the form opens. What is chosen says what is there already
  const skTree = () => (sk.wants && sk.wants.space === sk.space ? sk.wants.wants : []);
  const skWants = () => '<option value="">' + Hx('SaySomethingElseSaidBelow2xjh', "Something else, said below") + '</option>' + skTree().map(w => '<option value="' + esc(w.tag) + '"' + (w.tag === sk.want ? ' selected' : '') + '>' + '\u2003'.repeat(Math.min(w.depth, 4)) + esc(w.name) + '</option>').join('');
  const skThere = () => { const w = skTree().find(x => x.tag === sk.want), s = w && w.by.find(x => !x.homes && !x.old); return !w ? '' : (w.says ? esc(w.says) : '') + (s ? ' ' + Hx('SayAnswersItTodayAndThisOneTakesItsPlace4wjj', "{} answers it today, and this one takes its place.", '<a href="/' + esc(s.tag) + '">' + esc(s.name) + '</a>') : ''); };
  async function skAsWants() { const space = sk.space, r = await ask('/api/genieai/wants?space=' + encodeURIComponent(space)); if (!r || !r.ok || sk.space !== space) return; sk.wants = r; const at = $('skwant'), t = $('skthere'); if (at) at.innerHTML = skWants(); if (t) t.innerHTML = skThere(); }
  function skOnly() {
    return '<p class="skpicked" id="skpicked">' + sk.only.map(h => '<span class="skchip">' + esc(skTitle(h)) + '<button type="button" data-skdrop="' + esc(h) + '" aria-label="' + Hx('SayTakeOut8d51', "Take {} out", (esc(skTitle(h)))) + '">×</button></span>').join('') + '</p>'
      + '<div class="excombo skcombo">' + icon('search') + '<input class="field" id="skpq" type="search" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="skplist" autocomplete="off" placeholder="' + esc(skKnown.data && skKnown.data.loading ? Tx('SayYourListingsAreBeingRead4hhx', "Your {listings} are being read…") : Tx('SayTypeANicknameOrAnAddress', "Type a nickname or an address")) + '">'
      + '<ul id="skplist" class="exlist" role="listbox" hidden></ul></div>';
  }
  function skFind(typed) {
    const words = low(typed).split(/\s+/).filter(Boolean); if (!words.length) return [];
    return skListings().filter(l => !sk.only.includes(l.h) && (hay => words.every(w => hay.includes(w)))(low([l.t, l.address, l.parent].join(' ')))).slice(0, 30);
  }
  function skOffer() {
    const box = $('skplist'), q = $('skpq'); if (!box || !q) return;
    const found = skFind(q.value);
    box.hidden = !q.value.trim(); q.setAttribute('aria-expanded', String(!box.hidden));
    sk.hot = found.length ? Math.min(Math.max(sk.hot, 0), found.length - 1) : -1;
    box.innerHTML = found.length ? found.map((l, i) => '<li role="option" id="skpo' + i + '" data-skpick="' + esc(l.h) + '"' + (i === sk.hot ? ' aria-selected="true" class="hot"' : '') + '><b>' + esc(l.t) + '</b><small>' + esc([l.address, l.multi ? '' : l.parent].filter(Boolean).join(' · ')) + '</small></li>').join('')
      : '<li class="exnone dim">' + Hx('SayNoListingGenieIsOnForFits6347', "No {listing} {Genie} is on for fits") + '</li>';
    if (sk.hot >= 0) q.setAttribute('aria-activedescendant', 'skpo' + sk.hot); else q.removeAttribute('aria-activedescendant');
  }
  const skSay = (text, bad) => { const s = $('sksay'); if (!s) return; s.hidden = !text; s.className = 'exsay' + (bad ? ' bad' : ''); s.innerHTML = text; };
  const skKeep = () => { for (const k of ['name', 'when', 'how']) { const el = $('sk' + k); if (el) sk.draft[k] = el.value; } };
  const skBegin = x => { Object.assign(sk, x, { form: true }); go(urlOf('skills')); };      // a new skill, begun somewhere else with what it is for
  function skFormOpen(focus) { const at = $('skformat'); if (!at || !skSpaces().length) return; sk.form = true; at.innerHTML = skForm(); skAsWants(); const f = $(sk.want ? 'skname' : 'skwant'); if (f && focus) f.focus(); }
  function skPick(h) {
    if (!sk.only.includes(h)) sk.only.push(h);
    const at = $('skonly'); if (at) { at.innerHTML = skOnly(); const q = $('skpq'); if (q) q.focus(); }
    skSay('');
  }
  async function skSubmit() {
    if (sk.busy) return;
    skKeep();
    const d = sk.draft, miss = d.name.trim().length < 3 ? Tx('SayGiveTheSkillAName', "Give the {skill} a name") : d.how.trim().length < 3 ? Tx('SayWriteWhatGenieSaysOrDoes8l6o', "Write what {Genie} says or does") : sk.scope === 'only' && !sk.only.length ? Tx('SayChooseTheListingsItIsForOrHaveItApplyToEvery4ug0', "Choose the {listings} it is for, or have it apply to every one") : '';
    if (miss) return skSay(esc(miss), true);
    sk.busy = true; const btn = $('skadd'); if (btn) btn.disabled = true;
    const done = await post('/api/skills', { space: sk.space, want: sk.want, name: d.name, when: d.when, how: d.how, listings: sk.scope === 'only' ? sk.only : [] }).catch(() => null);
    sk.busy = false; if (btn) btn.disabled = false;
    if (!done || !done.ok) return skSay(esc((done && done.error) || Tx('SayThatDidNotWorkTryAgain4st2', "That did not work. Try again")), true);
    Object.assign(sk, { form: false, only: [], scope: 'every', want: '', wants: null, draft: { name: '', when: '', how: '' } }); skKnown.data = null;      // (read anew, with this one in it)
    if (done.waits) { toast(Tx('SayWhoeverRunsApprovesItFirst46o6', "Whoever runs {} approves it first", done.waits)); return go(stUrl('skills', { status: 'suggested' })); }
    toast(Tx('SayTheSkillWasAdded', "The {skill} was added")); go('/' + done.hashtag);
  }
  document.addEventListener('input', e => {
    if (!e.target.closest || !e.target.closest('#skformat')) return;
    if (e.target.id === 'skpq') { sk.hot = 0; skOffer(); }
    else { if ($('sksay') && !$('sksay').hidden) skSay(''); skKeep(); }
  });
  document.addEventListener('keydown', e => {
    if (e.target.id !== 'skpq') return;
    const found = skFind(e.target.value);
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (!found.length) return; sk.hot = (sk.hot + (e.key === 'ArrowDown' ? 1 : -1) + found.length) % found.length; skOffer(); }
    else if (e.key === 'Enter') { e.preventDefault(); if (found[sk.hot]) skPick(found[sk.hot].h); }
    else if (e.key === 'Escape') { const box = $('skplist'); if (box) box.hidden = true; e.target.setAttribute('aria-expanded', 'false'); }
  });
  document.addEventListener('click', e => {
    if (!e.target.closest) return;
    if (e.target.closest('[data-sknew]')) { skFormOpen(true); return; }
    if (!$('skform')) return;
    if (e.target.closest('[data-skcancel]')) { skKeep(); sk.form = false; const at = $('skformat'); if (at) at.innerHTML = ''; return; }
    const pick = e.target.closest('[data-skpick]');
    if (pick) { e.preventDefault(); return skPick(pick.dataset.skpick); }
    const drop = e.target.closest('[data-skdrop]');
    if (drop) { sk.only = sk.only.filter(h => h !== drop.dataset.skdrop); const at = $('skonly'); if (at) at.innerHTML = skOnly(); return; }
    if (!e.target.closest('.skcombo')) { const box = $('skplist'); if (box) box.hidden = true; }
  });
  document.addEventListener('change', e => {
    if (!e.target.matches) return;
    if (e.target.matches('[data-skspace]')) { skKeep(); Object.assign(sk, { space: e.target.value, only: [] }); skFormOpen(); }
    else if (e.target.id === 'skwant') { sk.want = e.target.value; const t = $('skthere'); if (t) t.innerHTML = skThere(); }
    else if (e.target.matches('input[name="skscope"]')) { sk.scope = e.target.value; const at = $('skonly'); if (at) at.hidden = sk.scope !== 'only'; skSay(''); }
  });
  document.addEventListener('submit', e => { if (e.target.id === 'skform') { e.preventDefault(); skSubmit(); } });
