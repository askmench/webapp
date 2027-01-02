  /* Skills and Loops, two tabs of Marketplace (apps/7704290.js, apps/3904406.run.js; the page around them: apps/6287.page.js), and the lines of a third, Goals (apps/9884069.page.js). A skill is something that can be done, when it is asked for: with a connector, in a space, or by Mench. A
     loop is one that repeats by itself. Each is an intent, and is shown as intents are: by its title and what it says, under the one that leads to it, with no picture; it opens on its own page, where it is read, followed and changed.

     Each tab is one list of them. What this reader has besides the skills of the apps is read whole (skKnown): the skills of their spaces, those Mench works by, what their connections brought in, their loops, and what waits for a yes. The
     skills of the apps are too many for that, so some of them are asked for at a time (skAsk), and the list goes on with more as it is scrolled (skFlow). The reader's own stand first, then those of the apps they use, then all the others,
     each with whose it is. A few words narrow the same list. Of the loops those that ask for their writer stand first.

     A skill is in place from the moment it is written by whoever may. One an AI model suggests, or somebody writes for a space or an app they do not run, waits for a yes: it is read whole here, and approved or declined. So is a loop
     an AI model suggests, which is its reader's own once they approve it. */
  const skKnown = { data: null, at: 0, who: 0, by: new Map() }, skGot = new Map();      // by: how many of them reference each app, and how many of those are loops; skGot: some of the skills of the apps, by what was asked for
  const skIsLoop = x => x.does.includes('loop'), skNo = x => !!x.waits && x.waits.every(w => w.no), skAsks = x => !!x.waits && x.waits.some(w => w.yours && !w.no);      // whoever runs the space said no; and it waits for this reader
  const skWrong = x => ((x.state === 'trouble' || x.state === 'part') && !x.fine) || x.ok === false;      // a loop that asks for its writer: a run that was not done, or in part alone, where they have not said that this is fine, and times that are none
  const skRuns = x => !skIsLoop(x) || (!!x.ok && !x.paused);         // a skill is in use as long as it is in place, and a loop while it runs at its times
  async function skRead() {
    const r = await get('/api/skills'), named = new Map((r.tags || []).map(t => [t.key, t.name])), spaces = new Map((r.spaces || []).map(s => [s.handle, s.name])); r.all = r.intents || []; r.spaces = r.spaces || []; r.listings = r.listings || []; r.homes = [...new Map(r.all.filter(x => x.home && !spaces.has(x.home.handle)).map(x => [x.home.handle, x.home])).values()];      // (homes: the spaces that have a goal and no skill)
    const homes = new Map(r.listings.map(l => [l.h, l.t])), by = new Map();
    for (const x of r.all) {
      x.find = low([x.name, x.tag, x.about, x.from, ...(x.in || []).map(h => spaces.get(h) || h), ...(x.tags || []).map(k => named.get(k) || k), ...(x.listings || []).map(h => homes.get(h)), ...x.does.map(stOne)].filter(Boolean).join(' '));
      if (!x.waits) for (const k of x.tags || []) if (k[0] === '@') { const at = low(k.slice(1)), had = by.get(at) || { n: 0, loops: 0 }; by.set(at, { n: had.n + 1, loops: had.loops + (skIsLoop(x) ? 1 : 0) }); }
    }
    Object.assign(skKnown, { data: r, at: Date.now(), who: ME ? ME.id : 0, by }); return r;
  }
  const skOf = h => (skKnown.by.get(low(h)) || {}).n || 0, skLoopsOf = x => (skKnown.by.get(low(x.handle)) || {}).loops || 0, skAll = () => (stFresh(skKnown) ? skKnown.data.all : []);
  const skFor = x => (x.tags || []).filter(k => k[0] === '@').map(k => appShelf.get(low(k.slice(1)))).filter(Boolean), skSpacesOf = () => (stFresh(skKnown) ? [...skKnown.data.spaces, ...skKnown.data.homes] : []);      // the apps one is about; the spaces of the reader that have skills, or a goal
  const skIsGoal = x => x.does.includes('goal'), skIsRule = x => x.does.includes('rule'), skOne = (x, part) => part === (skIsGoal(x) ? 'goals' : skIsLoop(x) ? 'loops' : skIsRule(x) && !x.does.includes('skill') ? 'rules' : 'skills') || (part === 'rules' && skIsRule(x));      // whether one is listed in a tab: the goals, the loops, the rules, or the skills that are none of these
  const skBack = x => ['behind', 'late'].includes(x.pace);           // a goal that asks for somebody: further back than its time, or past its day
  // whether one is of a category: of one of the reader's spaces, or for an app of that category or industry. And how it stands: in place, or running; asking for somebody: a loop itself, or the app a skill is for
  const skIn = (x, group) => !group || (x.in || []).includes(group) || skFor(x).some(a => stAt(a, group)), skIs = (x, status) => !status || (status === 'active' ? (skIsGoal(x) ? !x.pattern && !x.done : skRuns(x)) : status === 'attention' ? (skIsGoal(x) ? skBack(x) : skIsLoop(x) ? skWrong(x) : skFor(x).some(a => a.bad)) : false);
  const skList = (part, { status = '', group = '', words = [] }) => skAll().filter(x => !x.waits && skOne(x, part) && skIs(x, status) && skIn(x, group) && stFits(x, words));
  // what waits for a yes, in a tab: among the skills, the loops, or those for its apps. What was declined is no part of the number
  const skWaits = (part, { group = '', words = [] }, no = false) => skAll().filter(x => x.waits && skNo(x) === no && skIn(x, group) && stFits(x, words) && (stIntents(part) ? skOne(x, part) : x.waits.some(w => { const a = appShelf.get(low(w.space)); return !!a && stIn(a, part); })));
  // The skills of the apps are among them, all of them or those of one category of apps, unless one of the reader's spaces is looked at; and the apps whose skills stand in the list
  const skOfApps = ({ group }) => !group || stApps.data.groups.some(g => g.handle === group), skApps = by => (skOfApps(by) ? stSort(stList('', { ...by, words: [] }).filter(x => stSkills(x) > skLoopsOf(x))) : []);
  // What is asked of them where something is typed: what is typed, and in which category or which apps. Nothing where they are not among them
  function skAskFor(by) {
    const typed = (by.words || []).filter(w => w.length > 1); if (!typed.length || !skOfApps(by)) return null;
    return { q: typed.join(' '), ...(by.status ? { app: skApps(by).slice(0, 60).map(x => x.handle).join(',') || '-' } : by.group ? { category: by.group } : {}) };
  }
  const skKey = what => JSON.stringify(what);
  // how many fit: the reader's own and those of the apps, which are asked for where something is typed (not known yet: undefined)
  function skCount(part, by) {
    const own = skList(part, by).length; if (part !== 'skills') return own; const what = skAskFor(by), got = what && skGot.get(skKey(what)); if (what) return got && !got.busy ? own + got.n : undefined;
    return own + ((by.words || []).length || !skOfApps(by) ? 0 : !by.group && !by.status ? stApps.data.skills || 0 : stList('', by).reduce((t, x) => t + (x.skills || 0), 0));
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
  // What is typed is looked for among all of them, for the number of the tab and for what stands in the list; and where nothing is, the first of them are asked for, so that they are there as the list is scrolled to them
  let skTurn = 0;
  async function skLook() {
    const mine = ++skTurn, words = stWords(); if (!ME || !stApps.data) return; const wants = [skAskFor(stEach()), ...(st.part === 'skills' ? [words.length ? skAskFor(stBy()) : st.status === 'suggested' ? null : skFlow(stBy())[0]] : [])].filter(Boolean); if (!wants.length) return;
    if (skGot.size > 60) skGot.clear(); await Promise.all(wants.map(x => skAsk(x))); if (mine === skTurn && $('stbody')) stDraw();
  }
  const skWait = () => '<p class="stmore dim" role="status">' + icon('spinner') + ' ' + Hx('SayLooking64uq', "Looking…") + '</p>';
  const skMore = (what, got) => (got.more ? '<p class="stmore"><button type="button" class="btn line small" data-skmore="' + esc(skKey(what)) + '" data-at="' + got.rows.length + '">' + esc(W('SeeMore')) + '</button></p>' : '');
  async function skGoOn(btn) {
    const what = JSON.parse(btn.dataset.skmore), was = Number(btn.dataset.at) || 0; if (btn.disabled) return; btn.disabled = true; const got = await skAsk(what, true), list = btn.closest('.stmore').previousElementSibling; if (!btn.isConnected || !list) return;
    list.insertAdjacentHTML('beforeend', got.rows.slice(was).map(x => skLine(x, { mixed: !$('skmine') })).join('')); btn.disabled = false; if (got.more) { btn.dataset.at = got.rows.length; return; }
    const flow = $('skmine') || what.q || got.failed ? [] : skFlow(stBy()), next = flow[flow.findIndex(x => skKey(x) === skKey(what)) + 1]; if (next) Object.assign(btn.dataset, { skmore: skKey(next), at: 0 }); else { btn.closest('.stmore').remove(); if (got.failed) stDraw(); }      // (the next apps, where these have no more)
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
  function skStand(x, { mixed, loops }) {                   // what is to be said of how it stands: whose it is where they stand mixed, what using it comes to where it says so, that it is a loop where not all of them are, what is wrong, then, of a loop, its times in the reader's own clock
    const at = (kind, text, tip) => '<span' + (kind ? ' class="' + kind + '"' : '') + (tip ? ' title="' + tip + '"' : '') + '>' + text + '</span>', loop = skIsLoop(x), homes = x.listings || [], home = h => { const l = (skKnown.data ? skKnown.data.listings : []).find(y => y.h === h); return l ? l.t : ''; };
    // whose it is: of the space, the connection or the reader themselves; and which app, connector or agent it is for
    const names = list => list.filter(Boolean).map(a => a.name).join(', '), whose = x.set ? Tx('SayComesWithGenie2g6o', "Comes with {Genie}") : (x.shared || x.took) && x.by ? Tx('SayBy6wjh', "By {}", x.by.name || x.by.handle) : !mixed ? '' : x.from || names((x.in || []).map(h => (ME && h === ME.handle ? { name: Tx('SayYours', "Yours") } : x.home || (skKnown.data ? skKnown.data.spaces : []).find(s => s.handle === h)))), of = !mixed ? '' : names(x.of || (x.apps ? x.apps.map(h => appShelf.get(low(h))) : skFor(x)));      // (of a rule, whatever it is for)
    const comes = x.effect ? menuEntry('SkillEffects', x.effect) : null; if (skIsGoal(x)) return [whose ? at('stdo', esc(whose)) : '', ...(x.pattern ? [at('', esc((x.results || []).map(r => r.title).join(', '))), x.joined ? at('', x.joined === 1 ? Hx('Say1Joined9wk6', "1 joined") : Hx('SayJoined6eks', "{} joined", n(x.joined))) : '', x.reached ? at('', Hx('SayReachedIt0ggk', "{} reached it", n(x.reached))) : '', x.joined ? at('', Hx('SayOfTheWayOnAverage9tb0', "{}% of the way on average", n(Math.round((x.far || 0) * 100)))) : ''] : [at('', plainly(Math.round((x.far || 0) * 100)) + '%'), at(skBack(x) ? 'bad' : '', esc(menuSay('GoalPaces', x.pace))), x.due ? at('', Hx('SayDue7pum', "due {}", esc(pfDay(x.due.slice(0, 10))))) : ''])].join('');
    return [whose ? at('stdo', esc(whose)) : '', of ? at('stdo', esc(of)) : '', comes ? at(x.effect === 'deletes' ? 'bad' : '', coverIcon(comes.cover, 'bolt') + ' ' + esc(comes.name), esc(comes.about)) : '', loop && !loops ? at('stdo', esc(stOne('loop')), Hx('SayALoopRunsOnAScheduleGenieDoesNotAnswerGuests29lh', "{A loop} runs on a schedule: {Genie} does not answer {guests} by it")) : '',
      loop && !x.ok ? at('bad', Hx('SayNotSet', "Not set"), Hx('SayTheseAreNotFiveCronFieldsSoItDoesNotRun4z52', "These are not five cron fields, so it does not run")) : '', x.fine ? at('', Hx('SayItDoesAPartOfItsWorkWhichYouSaidIsFine2elv', "It does a part of its work, which you said is fine")) : x.state === 'trouble' ? at('bad', x.stands ? esc(bgState(x.stands)) : Hx('SayItsLastRunWasNotDone', "Its last run was not done")) : x.state === 'part' ? at('bad', Hx('SayItsLastRunDidAPartOfItsWork', "Its last run did a part of its work")) : '',
      loop && x.ok ? at('', esc(loopOften(x)), esc(x.says)) : '', x.paused ? at('', icon('pause') + ' ' + Hx('SayPaused', "Paused")) : loop && x.next ? at('', Hx('SayNextIn1iyq', "next in {}", esc(loopUntil(x.next)))) : '', loop && x.last ? at('', Hx('SayLastRan61ub', "last ran {}", esc(agoWords(x.last)))) : '', loop && x.lately ? at('', loopLately(x.lately), Hx('SayInTheLastDays8kc2', "In the last {} days", n(x.lately.days))) : '',
      homes.length ? at('', homes.length === 1 && home(homes[0]) ? esc(home(homes[0])) : Hx('SayListings8f6b', "{} {listings}", n(homes.length)), esc(homes.map(home).filter(Boolean).join(', '))) : '', x.yes ? at('', icon('check') + ' ' + Hx('SayWaitsForYourYes0ugd', "waits for your yes")) : '', x.took ? at('', icon('check') + ' ' + esc(x.took.map(h => (ME && h === ME.handle ? Tx('SayYou', "You") : (skSpacesOf().find(s => s.handle === h) || (x.home && x.home.handle === h ? x.home : { name: '@' + h })).name)).join(', '))) : '', x.again ? at('bad', Hx('SayItChangedSinceYouReadIt', "It changed since you read it")) : ''].filter(Boolean).join('');
  }
  // the skills that moved a goal for everyone most, each to be adopted where it stands (apps/9884069.joined.js); where nobody can say yet, those its writer names
  const skMoved = x => '<p class="skn">' + '<span class="dim">' + (x.skills.some(s => s.n) ? Hx('SayWhatMovedItMost', "What moved it most") : Hx('SayWhatHelps', "What helps")) + '</span>' + x.skills.map(s => '<span class="skmv"><a class="u" href="/' + esc(s.tag) + '"' + (s.n ? ' title="' + Hx('SayGoByItOfTheWayOnAverage3amw', "{} go by it, {}% of the way on average", n(s.n), n(Math.round(s.far * 100))) + '"' : '') + '>' + esc(s.title) + '</a>' + (s.mine ? '' : s.took ? ' ' + icon('check') : ' <button type="button" class="btn small line" data-sktake="' + esc(s.tag) + '" aria-label="' + Hx('SayAdopt', "Adopt") + ': ' + esc(s.title) + '">' + Hx('SayAdopt', "Adopt") + '</button>') + '</span>').join('') + '</p>';
  function skLine(x, how = {}) {                             // how: { kids: what each leads to, mixed: they are of several, loops: they are all loops }
    const { kids } = how, key = stKey(x), under = kids && kids.get(x.tag), open = !!under && st.open.has(x.tag), count = y => (kids.get(y.tag) || []).reduce((t, k) => t + 1 + count(k), 0), stand = skStand(x, how), name = esc(stName(x));
    return '<li><div class="stl">' + (under ? '<button type="button" class="stlo" data-skopen="' + esc(x.tag) + '" aria-expanded="' + open + '" aria-label="' + Hx('SayWhatLeadsTo13qr', "What {} leads to", name) + '">' + icon('chevron-right') + '</button>' : '')
      + '<a class="stla" href="/' + esc(x.tag) + '" data-glance="' + esc(key) + '"><b>' + (x.limited ? icon('lock') + ' ' : '') + name + '</b>' + (x.about ? '<span>' + esc(x.about) + '</span>' : '') + (stand ? '<small>' + stand + '</small>' : '') + '</a>'
      + (under ? '<button type="button" class="stln" data-skopen="' + esc(x.tag) + '" tabindex="-1" aria-hidden="true">' + n(count(x)) + '</button>' : '')
      + (!x.pattern && (x.shared || x.took) ? '<button type="button" class="btn small line" data-sktake="' + esc(x.tag) + '" aria-label="' + (x.took ? Hx('SayAdopted', "Adopted") : Hx('SayUseIt', "Use it")) + ': ' + name + '">' + (x.took ? Hx('SayAdopted', "Adopted") : Hx('SayUseIt', "Use it")) + '</button>' : '')
      + (x.pattern ? '<button type="button" class="btn small line" data-gljoin="' + esc(x.tag) + '" aria-label="' + Hx('SayJoin', "Join") + ': ' + name + '">' + Hx('SayJoin', "Join") + '</button>' : '')
      + (x.edits ? '<button type="button" class="stle" data-skedit="' + esc(x.tag) + '" title="' + Hx('SayEdit', "Edit") + '" aria-label="' + Hx('SayEdit', "Edit") + ': ' + name + '">' + pic('IdeaEditor', 'feather') + '</button>' : '')
      + (x.ends ? '<button type="button" class="stle" data-skend="' + esc(x.tag) + '" title="' + Hx('SayTakeOutOfUse', "Take out of use") + '" aria-label="' + Hx('SayTakeOutOfUse', "Take out of use") + ': ' + name + '">' + icon('ban') + '</button>' : '') + '</div>' + (how.names ? skNames(x, how.names) : '') + (x.pattern && x.skills ? skMoved(x) : '')
      + (open ? '<ul>' + under.map(k => skLine(k, how)).join('') + '</ul>' : '') + '</li>';
  }
  // What one names that stands in Marketplace, each a way to its page there: a few, then how many more its intent names. `names`: each by its handle (GET /api/skills/of)
  const skChip = (a, tip = '') => '<a href="' + esc(stOn(a)) + '"' + (tip ? ' title="' + esc(tip) + '"' : '') + '>' + coverIcon(a.cover, 'circle') + ' ' + esc(a.name) + '</a>';
  const skNames = (x, names) => { const all = (x.tags || []).map(t => names[low(t)]).filter(Boolean); return all.length ? '<p class="skn">' + all.slice(0, 6).map(a => skChip(a)).join('') + (all.length > 6 ? '<a href="/' + esc(x.tag) + '">+' + n(all.length - 6) + '</a>' : '') + '</p>' : ''; };
  const skLines = (list, mixed = false, names = null) => { const t = mixed ? { tops: list, kids: null } : skUnder(list), how = { kids: t.kids, mixed, loops: list.every(skIsLoop), names }; return skList$(t.tops.map(x => skLine(x, how))); }, skList$ = lines => '<ul class="stls">' + lines.join('') + '</ul>';
  // Loops in the order they are looked at: what is wrong, by when they run next, the paused, then what Mench does by itself, in its own order
  const skSortLoops = list => [...list].sort((a, b) => !!a.ours - !!b.ours || skWrong(b) - skWrong(a) || (a.ours ? 0 : !!a.paused - !!b.paused || (a.next || Infinity) - (b.next || Infinity) || stName(a).localeCompare(stName(b), undefined, { sensitivity: 'base' })));

  /* ---------- the one list of the skills ---------- */
  // The order the reader's own stand in: those of no space, then by the space they are of, in the order of their spaces, then what their connections brought in, what other members share, and what Mench itself works by
  const skRank = x => (x.core ? 2000 : x.shared ? 1500 : x.from ? 1000 : skKnown.data.spaces.findIndex(s => (x.in || []).includes(s.handle))), skSort = list => list.map((x, i) => [skRank(x), i, x]).sort((a, b) => a[0] - b[0] || a[1] - b[1]).map(x => x[2]);
  // The apps whose skills come after them, some apps at a time, as they are asked for: first those in use, then the others, in the order the tabs of the apps have them. The skills of the apps that are asked for together stand by their names
  const skTogether = 40, skFlow = by => { if (!skOfApps(by)) return []; const all = skApps(by).filter(x => x.skills), out = []; for (const of of [all.filter(stInUse), all.filter(x => !stInUse(x))]) for (let i = 0; i < of.length; i += skTogether) out.push({ app: of.slice(i, i + skTogether).map(x => x.handle).join(',') }); return out; };
  // How the reader's own loops do, over the list of them: how many did something in the last days, found nothing to do, need a look or are paused, and what all of them cost
  function skLoopsSum(list) {
    const own = list.filter(x => x.lately); if (own.length < 2) return ''; const look = own.filter(skWrong), off = own.filter(x => x.paused && !skWrong(x)), rest = own.filter(x => !x.paused && !skWrong(x)), did = rest.filter(x => x.lately.did + x.lately.part), cost = own.reduce((t, x) => t + x.lately.cost, 0), b = list => '<b>' + n(list.length) + '</b>';
    return '<p class="sklate"><span>' + Hx('SayLoopsInTheLastDays7sfv', "{} {loops} in the last {} days:", n(own.length), n(own[0].lately.days)) + '</span>' + [did.length && '<span>' + Hx('SayDidSomething8lo0', "{} did something", b(did)) + '</span>', rest.length > did.length && '<span>' + Hx('SayFoundNothingToDo8kd1', "{} found nothing to do", b(rest.filter(x => !did.includes(x)))) + '</span>',
      look.length && '<a class="bad" data-sttab href="' + esc(stUrl('loops', { status: 'attention' })) + '">' + (look.length === 1 ? Hx('SayNeedsALook6u1y', "{} needs a look", b(look)) : Hx('SayNeedALook32j0', "{} need a look", b(look))) + '</a>', off.length && '<span>' + (off.length === 1 ? Hx('SayIsPaused3ije', "{} is paused", b(off)) : Hx('SayArePaused7vzu', "{} are paused", b(off))) + '</span>', cost && '<span>' + esc(cxCost(cost)) + '</span>'].filter(Boolean).join('') + '</p>';
  }
  function skBody(part) {
    if (!stFresh(skKnown)) return skWait(); const by = stBy(), own = skList(part, by);
    if (part === 'goals') return own.length ? (own.some(x => !x.pattern) && !by.words.length ? skGoalsAt() : '') + skLines([...own].sort((a, b) => !!a.pattern - !!b.pattern || !!a.done - !!b.done || skBack(b) - skBack(a) || String(a.due || '9').localeCompare(String(b.due || '9'))), true) : by.status || by.group || by.words.length ? stNone(part) : skNoGoal();
    if (part === 'rules') return own.length ? skLines(own.map((x, i) => [skRank(x), i, x]).sort((a, b) => a[0] - b[0] || a[1] - b[1]).map(x => x[2]), true) : by.status || by.group || by.words.length ? stNone(part) : skNoRule();
    if (part === 'loops') return own.length ? (by.status || by.group || by.words.length ? '' : skLoopsSum(own)) + skLines(skSortLoops(own)) : by.status || by.group || by.words.length ? stNone(part) : skNoLoop();
    if (by.words.length) {                                   // those that hold the words: the reader's own, and those of the apps
      const what = skAskFor(by), got = what && skGot.get(skKey(what)), rows = got ? got.rows : [], soon = !!what && (!got || got.busy);
      return own.length || rows.length ? skLines([...own, ...rows], true) + (got && got.more ? skMore(what, got) : soon ? skWait() : '') : soon ? skWait() : stNone(part);
    }
    const t = skUnder(skSort(own)), to = Math.max(stBatch, st.shown), lines = t.tops.slice(0, to).map(x => skLine(x, { kids: t.kids, mixed: true })); if (t.tops.length > to) return skList$(lines) + stMoreBtn(to);
    let end = ''; for (const what of skFlow(by)) { const got = skGot.get(skKey(what)); if (got) lines.push(...got.rows.map(x => skLine(x, { mixed: true }))); end = !got ? skMore(what, { more: true, rows: [] }) : got.busy ? skWait() : got.more ? skMore(what, got) : ''; if (end || got.failed) break; }
    return lines.length || end ? skList$(lines) + end : by.status || by.group ? stNone(part) : skNone(skKnown.data);
  }
  /* The skills of one app, on its page: what the reader has of them besides, then its own, by name, as far as they are scrolled. A box looks among them where there are many. (The loops that work on it stand above, each with its times) */
  const skMine = { app: '', q: '', own: [], wait: 0 };
  function skOfApp(r, start) {
    const skills = r.with.filter(x => !skIsLoop(x) && !skIsGoal(x)), many = (r.app.skills || 0) + skills.length; if (!many) return ''; const acts = new Map((r.acts || []).filter(a => a.tag).map(a => [a.tag, a])); Object.assign(skMine, { app: r.app.handle, q: many > 12 ? typedAt() : '', own: skills.map(x => ({ ...x, yes: (acts.get(x.tag) || {}).changes })) });
    for (const x of skMine.own) x.find = low([x.name, x.tag, x.about].join(' ')); if (r.app.skills && ME) start.push(() => { skMineAsk(); if (location.hash === '#skills') { const at = $('skills'); if (at) at.scrollIntoView(); } });
    return '<div id="skills">' + (many > 12 ? '<div class="cnbar"><label class="appqin">' + pic('Search', 'search') + '<input id="skmq" type="search" value="' + esc(skMine.q) + '" placeholder="' + Hx('SaySearchTheSkillsOf5q59', "Search the {skills} of {}", esc(stName(r.app))) + '" aria-label="' + Hx('SaySearchTheSkillsOf5q59', "Search the {skills} of {}", esc(stName(r.app))) + '" autocomplete="off" autocapitalize="off" spellcheck="false"></label></div>' : '') + '<div id="skmine">' + skMineBody() + '</div></div>';
  }
  function skMineBody() {
    const words = low(skMine.q).trim().split(/\s+/).filter(Boolean), typed = words.filter(w => w.length > 1), what = { app: skMine.app, ...(typed.length ? { q: typed.join(' ') } : {}) }, got = skGot.get(skKey(what)), own = skMine.own.filter(x => stFits(x, words)), app = appShelf.get(low(skMine.app));
    if (!ME) return '<p class="hint pad"><a class="u" href="' + esc(loginFor()) + '">' + esc(W('login')) + '</a></p>';
    return (own.length || (got && got.rows.length) ? skLines([...own, ...(got ? got.rows : [])]) : '') + (!got ? (app && !app.skills ? '' : skWait()) : got.busy && !got.rows.length ? skWait() : got.more ? skMore(what, got) : !own.length && !got.rows.length ? nothingFits() : '');
  }
  function skMineDraw() { const at = $('skmine'); if (at) stPut(at, skMineBody()); }
  async function skMineAsk() { const q = low(skMine.q).trim().split(/\s+/).filter(w => w.length > 1).join(' '); await skAsk({ app: skMine.app, ...(q ? { q } : {}) }); skMineDraw(); }
  document.addEventListener('input', e => { if (e.target.id !== 'skmq') return; skMine.q = e.target.value; skMineDraw(); clearTimeout(skMine.wait); skMine.wait = setTimeout(skMineAsk, 220); });

  /* ---------- what waits for a yes ---------- */
  /* Whole, since it is read to be approved: its name, when it applies, what is said or done, of a loop when it runs and as whom, who wrote it, and for which space or app. Whoever runs that says yes or no to it here, to the words that stand here */
  function skCard(x) {
    const homes = x.listings || [], home = h => { const l = skKnown.data.listings.find(y => y.h === h); return l ? l.t : ''; }, by = x.by && x.by.handle ? '<a href="/@' + esc(x.by.handle) + '" data-glance="@' + esc(x.by.handle) + '">' + esc(x.by.name || x.by.handle) + '</a>' : '';
    return '<article class="card skcard"><h3><a href="/' + esc(x.tag) + '" data-glance="#' + esc(x.tag) + '">' + esc(stName(x)) + '</a>' + (x.edits ? '<button type="button" class="stle" data-skedit="' + esc(x.tag) + '" title="' + Hx('SayEdit', "Edit") + '" aria-label="' + Hx('SayEdit', "Edit") + ': ' + esc(stName(x)) + '">' + pic('IdeaEditor', 'feather') + '</button>' : '') + '</h3>'
      + (x.when ? '<p><b>' + Hx('SayWhenItApplies', "When it applies") + '</b><br>' + esc(x.when) + '</p>' : '') + (x.how ? '<p class="skhow"><b>' + Hx('SayWhatIsSaidOrDone', "What is said or done") + '</b><br>' + esc(x.how) + '</p>' : '')
      + (skIsLoop(x) ? '<p><b>' + Hx('SayWhenItRuns', "When it runs") + '</b><br>' + esc(loopOften(x)) + (x.says ? ' <span class="dim">(' + esc(x.says) + ')</span>' : '') + '<br><span class="dim">' + Hx('SayWithYourYesItIsALoopOfYoursAndRunsAsYouOnYou2pgw', "With your yes it is {a loop} of yours, and runs as you, on your own keys.") + '</span></p>' : '')
      + '<p class="dim">' + (!by ? esc(agoWords(x.time)) : x.bot ? Hx('SaySuggestedBy755c', "Suggested by {}, {}", by, esc(agoWords(x.time))) : Hx('SayWrittenBy9o75', "Written by {}, {}", by, esc(agoWords(x.time)))) + (homes.length ? ' · ' + Hx('SayFor6xk3', "for {}", homes.length < 4 ? esc(homes.map(home).filter(Boolean).join(', ')) : Hx('SayListings8f6b', "{} {listings}", n(homes.length))) : '') + (x.shut ? ' · ' + icon('lock') + ' ' + Hx('SayNoGuestIsToldIt0t0m', "no {guest} is told it") : '') + '</p>'
      + x.waits.map(w => '<div class="skgo"><span class="dim">' + (w.self ? '' : w.yours ? Hx('SayFor6fw3', "For {}", '<b>' + esc(w.name) + '</b>') : w.no ? Hx('SayWhoeverRunsDeclinedItChangeItAndTheyAreAsked8xzs', "Whoever runs {} declined it. Change it, and they are asked again.", '<b>' + esc(w.name) + '</b>') : Hx('SayWaitsForWhoeverRuns469o', "Waits for whoever runs {}", '<b>' + esc(w.name) + '</b>')) + '</span>'
        + (w.yours ? (w.no ? '' : '<button type="button" class="btn small line" data-skno="' + esc(w.space) + '" data-skof="' + esc(x.tag) + '">' + Hx('SayDecline', "Decline") + '</button>') + '<button type="button" class="btn small" data-skyes="' + esc(w.space) + '" data-skof="' + esc(x.tag) + '">' + icon('check') + ' ' + Hx('SayApprove', "Approve") + '</button>' : '') + '</div>').join('') + '</article>';
  }
  function skSuggested(part) {
    const by = stBy(), all = skWaits(part, by), no = skWaits(part, by, true), asks = all.filter(skAsks), rest = all.filter(x => !skAsks(x)), offers = part === 'skills' ? slOffers(by) : [], cards = of => '<div class="skcards">' + of.map(skCard).join('') + '</div>'; if (!stFresh(skKnown)) return skWait();
    return (asks.length ? stSec(Hx('SayWaitForYourYes', "Wait for your yes"), n(asks.length), cards(asks)) : '') + (rest.length ? stSec(Hx('SayWaitForSomebodyElse', "Wait for somebody else"), n(rest.length), cards(rest)) : '')
      + slOffered(offers) + (all.length || offers.length ? '' : empty(Tx('SayNothingWaits', "Nothing waits"), Tx('SayWhatAnAIModelSuggestsOrSomebodyWritesForASpa7cph', "What {an AI model} suggests, or somebody writes for {a space} they do not run, stands here until it is approved.")))
      + (no.length ? '<details class="skoff"><summary>' + Hx('SayDeclined3vi3', "{} declined", n(no.length)) + '</summary>' + cards(no) + '</details>' : '');
  }
  async function skDecide(btn, yes) {
    const x = skAll().find(y => y.tag === btn.dataset.skof), space = yes ? btn.dataset.skyes : btn.dataset.skno, w = x && x.waits && x.waits.find(y => y.space === space), loop = !!x && skIsLoop(x); if (!w) return;
    if (!yes && !(await sure(loop ? Tx('SayDeclineThisLoop89cw', "Decline this {loop}?") : Tx('SayDeclineThisSkill1dmn', "Decline this {skill}?"), Tx('SayDecline', "Decline"), loop ? Tx('SayItDoesNotRunYouFindItHereAmongWhatWasDecline7ey0', "It does not run. You find it here, among what was declined.") : Tx('SayItIsNotUsedWhoeverWroteItSeesThatAndCanChang50jg', "It is not used. Whoever wrote it sees that, and can change it to ask again.")))) return;
    const were = x.waits, now = yes ? were.filter(y => y !== w) : were.map(y => (y === w ? { ...w, no: true } : y));
    atOnce({ on: 'skill/' + x.tag, show: is => { (skAll().find(y => y.tag === x.tag) || x).waits = is ? now : were; if ($('stbody')) stDraw(); }, to: '/api/skills/decide', body: { skill: x.tag, space, version: x.version, yes }, yes: stAnew, no: () => { stAnew(); return false; } });
    return toast(!yes ? Tx('SayDeclined', "Declined") : loop ? Tx('SayApprovedItRunsFromNowOn06ga', "Approved. It runs from now on") : Tx('SayApprovedItIsInPlaceFromNowOn8j3q', "Approved. It is in place from now on"));
  }
  // one in place, taken out of use by whoever runs its space: it stands among the declined until it is changed, or given a yes again
  async function skEnd(btn) {
    const x = skAll().find(y => y.tag === btn.dataset.skend); if (!x || !(await sure(Tx('SayTakeThisSkillOutOfUse4u4k', "Take this {skill} out of use?"), Tx('SayTakeOutOfUse', "Take out of use"), Tx('SayNobodyAnswersByItAnyMoreYouFindItUnderThoseT0gsf', "Nobody answers by it any more. You find it under those that wait, among what was declined, and can approve it again there.")))) return;
    goneTell(btn.closest('li'), { stays: true, to: '/api/skills/decide', body: { skill: x.tag, space: x.ends, version: x.version, yes: false }, says: Tx('SayOutOfUse', "Out of use"), yes: stAnew });
  }
  // what is said where there is none
  const skNone = r => empty(Tx('SayNoSkillYet', "No {skill} yet"), r.kind ? Tx('SayASkillIsAnIntentThatReferencesItsFirstLineTh8ejg', "{A skill} is {an intent} that references @{}: its first line the name, then when it applies, an empty line, and what {Genie} says or does.", r.kind.handle) : Tx('SayASkillBelongsToASpaceWhoseConnectionsBringIt8f0p', "{A skill} belongs to {a space} whose {connections} bring its {listings} in, and applies to the ones {Genie} is on for. Ask whoever runs this {space} to add you to it in {Spaces}."));
  const skNoLoop = () => '<div class="empty"><b>' + Hx('SayNoLoopsYet', "No {loops} yet") + '</b>' + (!given('MayStartLoops') ? '' : Hx('SayStartOneAnIntentWithALineSuchAsAndTheAIModel0gvl', "Start one: {an intent} with a line such as {} and the {AI models} to ask.", '<code>@' + esc(H('Loops') || 'Loops') + ' 0 9 * * *</code>')) + '</div>';
  // over the goals: where all of them stand with their numbers
  const skGoalsAt = () => '<p class="hint pad stuse">' + icon('circle-info') + ' ' + Hx('SaySeeHowFarEachOneIsIn5huc', "See how far each one is in {}.", '<a class="u" href="' + esc(appPath('goals')) + '">' + esc(W('Goals')) + '</a>') + '</p>';
  const skNoGoal = () => empty(Tx('SayNoGoalsYet', "No {goals} yet"), Tx('SayAddOneWhatYouWantToReachByWhenAndTheNumbersT83rd', "Add one: what you want to reach, by when, and the numbers that show how far it is."));
  // Under the line of the skills: where the form opens that writes one guests are answered by, begun from Genie AI (skBegin)
  const skOver = () => ({ under: (!given('MayWriteSkills') ? '' : '<p class="hint pad stuse">' + icon('file-import') + ' <button type="button" class="u" data-skin>' + Hx('SayBringInASkillFromElsewhere', "Bring in {a skill} from elsewhere") + '</button></p>') + '<div class="pf ex sk" id="skformat"></div>', ready: () => { if (sk.form) skFormOpen(); } });
  // A new skill is an intent: the window that writes one opens with what makes it a skill in place, its first line left to its writer. Where the skills of one of their spaces are looked at, it is that one's
  const skWrite = (space, app) => composer({ fresh: true, atStart: true, called: Tx('SayNewSkill', "New {skill}"), help: adHelp('skill'), text: '\n@' + H('Skill') + (app ? '\n@' + app : '') + (space ? '\n;@' + space : '') }), skAdd = () => skWrite((skSpaces().find(s => s.handle === st.group) || {}).handle);
  // A rule is written as a skill is: of the space that is looked at, or for its writer alone, who names what it is for
  const skRule = () => { const s = skSpaces().find(x => x.handle === st.group); return composer({ fresh: true, atStart: true, called: Tx('SayNewRule', "New {rule}"), text: '\n@' + H('RulesThatAreSkills') + '\n;@' + (s ? s.handle : ME.handle) }); };
  const skNoRule = () => empty(Tx('SayNoRulesYet', "No {rules} yet"), !given('MayWriteSkills') ? '' : Tx('SayAddOneWhatMustAlwaysOrNeverHappenItBeatsEver04oj', "Add one: what must always or never happen. It beats every {skill}, and holds for whatever it names: {an agent}, {a space}, a home or a city."));
  /* What is in play in the app in front, as the line over what it shows opens on it (skillBar, page/inview.js): the skills, the loops and the goals, a line for each, with whose it is and what it names; the agents that work with the
     app; then the way to write one more skill, begun for this app and, where the reader runs one, kept to a space of theirs: the one the first of these is of, or the only one; and the way to what Marketplace says of the app.
     `r`: { rows, names, crew, runs } (GET /api/skills/of), `app`: the handle it was born with */
  const skPlay = (r, app) => { const of = r.rows.find(x => x.home && r.runs.some(s => s.handle === x.home.handle)), space = of ? of.home.handle : (r.runs[0] || {}).handle || '', here = esc(appOn('apps', '@' + H(app))), crew = r.crew || [];
    const head = (title, count) => '<h3 class="skh">' + title + ' <b>' + n(count) + '</b></h3>', part = (key, its) => (its.length ? head(esc(menuSay('AppsTabs', key)), its.length) + skLines(its, true, r.names || {}) : '');
    // the numbers the app goes by: each with what it decides and how much it is. Whoever may change one does so from its menu, in the window that changes the link it stands by
    const nums = r.numbers || [], numbers = nums.length ? head(esc(W('NumbersThatDecide')), nums.length) + '<ul class="sknums">' + nums.map(x => '<li class="row"><a class="rel" href="/@' + esc(x.handle) + '"><div><div class="who"><b>' + esc(x.name) + '</b><span class="sknum">' + esc(x.value) + '</span></div>' + (x.about ? '<div class="ctx">' + esc(x.about) + '</div>' : '') + '</div></a>' + dd('entityLink', { entity: x.handle, link: x.link, between: true, ours: true }) + '</li>').join('') + '</ul>' : '';
    return part('skills', r.rows.filter(x => !skIsLoop(x) && !skIsGoal(x))) + part('loops', r.rows.filter(skIsLoop)) + part('goals', r.rows.filter(skIsGoal)) + numbers
      + (crew.length ? head(Hx('SayAgentsThatWorkWithIt', "{Agents} that work with it"), crew.length) + '<p class="skn">' + crew.slice(0, 12).map(a => skChip(a, a.says)).join('') + (crew.length > 12 ? '<a href="' + here + '">' + Hx('SayShowAll3ddl', "Show all {}", n(crew.length)) + '</a>' : '') + '</p>' : '') + '<p class="skplayf">' + (space || given('MayWriteSkills') ? '<button type="button" class="btn small line" data-sknew="' + esc(H(app)) + '" data-space="' + esc(space) + '">' + icon('plus') + ' ' + Hx('SayNewSkill', "New {skill}") + '</button>' : '') + '<a class="u" href="' + here + '">' + Hx('SayIn8hig', "{} in {}", esc(W(app)), esc(W('apps'))) + '</a></p>'; };
  /* A skill or a rule somebody shares, taken on with a press, for its reader or for a project they run: a switch for each. Nothing is copied. A loop runs as whoever begins it: it becomes one of theirs, which goes by the one that is shared. Where there is one
     switch alone, the press is enough. It shows at once, and the server is told behind it; only a loop is waited for, since the press leads to the one it becomes */
  const skUsed = (tag, on) => { for (const b of document.querySelectorAll('[data-sktake="' + CSS.escape(tag) + '"]')) { const says = on ? Tx('SayAdopted', "Adopted") : Tx('SayUseIt', "Use it"), name = (b.getAttribute('aria-label') || '').split(': ').slice(1).join(': '); b.textContent = says; if (name) b.setAttribute('aria-label', says + ': ' + name); } };      // the button it is adopted by, wherever the page has one
  const skTells = (tag, whose, on, version) => ({ to: '/api/skills/take', body: { part: tag, for: whose, on, version: Number(version) }, says: on ? Tx('SayAdopted', "Adopted") : Tx('SayLetGoOf', "Let go of"), stays: !!$('stbody'), yes: () => { skKnown.at = 0; if ($('stbody')) stAnew(); } });
  async function skTake(tag, again = false) {
    const r = await get('/api/skills/take?part=' + plainly(tag)).catch(() => null); if (!r || !r.ok) return toast((r && r.error) || Tx('SayThatDidNotWorkTryAgain4st2', "That did not work. Try again")); const w = $('sktakes') || document.createElement('dialog');
    if (!again && !r.whom[0].on && (r.loop || r.whom.length < 2)) return r.loop ? skTook(tag, '', true, r) : void tellAt({ ...skTells(tag, '', true, r.version), on: 'adopt/' + tag, part: 'is', show: is => skUsed(tag, is) });
    if (!w.id) { w.id = 'sktakes'; w.className = 'dlg wr cxtdlg'; document.body.appendChild(w); w.addEventListener('click', e => { if (e.target.closest('[data-close]')) w.close(); }); } w.setAttribute('aria-label', r.name);
    w.innerHTML = '<div class="sortform"><div class="dhead"><b>' + esc(r.name) + '</b><button type="button" class="tdots" data-close aria-label="' + Hx('SayClose', "Close") + '">' + icon('times') + '</button></div><p class="hint">' + Hx('SayNothingIsCopiedWhatWhoeverWroteItChangesLate6yz2', "Nothing is copied. What whoever wrote it changes later waits for your yes, unless they run {Mench} or the {space} themselves.") + '</p>'
      + r.whom.map(x => '<div class="skt"><span><b>' + esc(x.you ? Tx('SayYou', "You") : x.name) + '</b>' + (x.again ? '<small class="bad">' + Hx('SayItChangedSinceYouReadIt', "It changed since you read it") + '</small>' : '') + '</span>' + (x.again ? '<a class="btn small line" href="/' + esc(tag) + '">' + Hx('SayRead', "Read") + '</a><button type="button" class="btn small" data-sktook="' + esc(tag) + '" data-for="' + esc(x.handle) + '" data-version="' + r.version + '" data-on="1">' + Hx('SayApprove', "Approve") + '</button>' : '')
        + '<button type="button" class="lmesw" role="switch" aria-checked="' + !!x.on + '" data-sktook="' + esc(tag) + '" data-for="' + esc(x.handle) + '" data-version="' + r.version + '" aria-label="' + esc(x.you ? Tx('SayYou', "You") : x.name) + '"><i></i></button></div>').join('') + '</div>'; if (!w.open) w.showModal();
  }
  async function skTook(tag, whose, on, { version, loop }) {
    const r = await post('/api/skills/take', { part: tag, for: whose, on, version: Number(version) }).catch(() => null); if (!r || !r.ok) return toast((r && r.error) || Tx('SayThatDidNotWorkTryAgain4st2', "That did not work. Try again")); skKnown.at = 0;
    if (r.loop) { toast(Tx('SayItIsALoopOfYoursNow5stp', "It is {a loop} of yours now: #{}", r.loop)); return go('/' + r.loop); } toast(on ? Tx('SayAdopted', "Adopted") : Tx('SayLetGoOf', "Let go of")); if ($('sktakes') && $('sktakes').open) skTake(tag, true); return $('stbody') ? stAnew() : undefined;
  }
  views.skills = () => stPage('skills'); views.loops = () => stPage('loops');
  document.addEventListener('click', e => {
    const open = e.target.closest('[data-skopen]'), more = e.target.closest('[data-skmore]'), edit = e.target.closest('[data-skedit]'), fresh = e.target.closest('[data-sknew]'), yes = e.target.closest('[data-skyes]'), no = e.target.closest('[data-skno]'), end = e.target.closest('[data-skend]'), take = e.target.closest('[data-sktake]'), took = e.target.closest('[data-sktook]');
    if (open) { const t = open.dataset.skopen; if (st.open.has(t)) st.open.delete(t); else st.open.add(t); if ($('skmine')) skMineDraw(); else stDraw(); }
    else if (more) skGoOn(more);
    else if (edit) { e.preventDefault(); composer({ edit: edit.dataset.skedit }); }
    else if (fresh) skWrite(fresh.dataset.space, fresh.dataset.sknew);
    else if (take) skTake(take.dataset.sktake);
    else if (took && took.dataset.on) skTook(took.dataset.sktook, took.dataset.for, true, { version: took.dataset.version });      // (it was changed since they read it: the yes to what it says now)
    else if (took) { const { sktook: tag, for: whose, version } = took.dataset; flipTell(took, { ...skTells(tag, whose, !standsAs(took), version), beside: () => skUsed(tag, [...$('sktakes').querySelectorAll('[role="switch"]')].some(standsAs)) }); }
    else if (yes || no) skDecide(yes || no, !!yes);
    else if (end) { e.preventDefault(); skEnd(end); }
  });
  /* ---------- the form that adds a skill ---------- */
  const sk = { form: false, busy: false, only: [], scope: 'every', space: '', hot: -1, want: '', wants: null, draft: { name: '', when: '', how: '' } };
  const skSpaces = () => (skKnown.data ? skKnown.data.spaces : []).filter(s => !s.core), skListings = () => (skKnown.data ? skKnown.data.listings : []).filter(l => l.in.includes(sk.space));      // the spaces a skill can be added for, and the listings of the one chosen
  const skTitle = h => { const l = skKnown.data && skKnown.data.listings.find(x => x.h === h); return l ? l.t : ''; };
  function skForm() {
    const all = skSpaces(), d = sk.draft; if (!all.some(s => s.handle === sk.space)) sk.space = (all.find(s => s.handle === st.group) || all[0] || {}).handle || '';
    const p = all.find(s => s.handle === sk.space) || {}, homes = skListings(); sk.only = sk.only.filter(h => homes.some(l => l.h === h));
    return '<form class="skform" id="skform" novalidate>'
      + (all.length > 1 ? '<label class="skf"><span>' + Hx('SaySpace', "{Space}") + '</span><select class="field" data-skspace>' + all.map(s => '<option value="' + esc(s.handle) + '"' + (s.handle === sk.space ? ' selected' : '') + '>' + esc(s.name) + '</option>').join('') + '</select></label>' : '')
      + '<label class="skf"><span>' + Hx('SayWhatTheGuestWants', "What the {guest} wants") + '</span><select class="field" id="skwant">' + skWants() + '</select><small id="skthere">' + skThere() + '</small></label>'
      + '<label class="skf"><span>' + Hx('SayName', "Name") + '</span><input class="field" id="skname" type="text" maxlength="' + longest('CharactersInTheNameOfASkill') + '" autocomplete="off" value="' + esc(d.name) + '" placeholder="' + Hx('SayLateCheckout', "Late checkout") + '"></label>'
      + '<label class="skf"><span>' + Hx('SayWhenItApplies', "When it applies") + '</span><small>' + Hx('SayTheSituationOrTheQuestionItAnswersInASentenc99k7', "The situation or the question it answers, in a sentence or two. {Genie} matches {a guest}'s {message} to it.") + '</small>'
      + '<textarea class="field" id="skwhen" rows="2" maxlength="' + longest('CharactersInWhenASkillApplies') + '" placeholder="' + Hx('SayAGuestAsksToLeaveLaterThanTheCheckoutTime', "{A guest} asks to leave later than the checkout time") + '">' + esc(d.when) + '</textarea></label>'
      + '<label class="skf"><span>' + Hx('SayWhatGenieSaysOrDoes5ey1', "What {Genie} says or does") + '</span><small>' + Hx('SayWhatHoldsTrueAndHowToAnswerGenieAnswersFromT3v7e', "What holds true, and how to answer. {Genie} answers from this and never beyond it.") + '</small>'
      + '<textarea class="field" id="skhow" rows="7" maxlength="' + longest('CharactersInHowASkillAnswers') + '" placeholder="' + Hx('SayCheckoutIsAt11AmALaterCheckoutIsFreeUntil1Pm3ddn', "Checkout is at 11 am. A later checkout is free until 1 pm when nobody arrives that day…") + '">' + esc(d.how) + '</textarea></label>'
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
  function skFormOpen() { const at = $('skformat'); if (!at || !skSpaces().length) return; sk.form = true; at.innerHTML = skForm(); skAsWants(); }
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
