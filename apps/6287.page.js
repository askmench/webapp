  /* Apps, the App Store (apps/6287.js): everything Mench can do. What connects a service and what shows a view is an entity, and stands here as a square, with its own picture and name. What
     Mench knows how to do and what runs by itself is an intent, and is shown as intents are: by its title and what it says, under the one that leads to it, with no picture.

     The page opens on every app, with one search over them all. Its tabs (@AppsTabs) are that, and then each function by itself, each with how many apps have it, or, while something is
     typed, how many of those fit. What is typed holds from tab to tab, and back from what was opened. A square opens the view it is, or the page of its connector here (/apps/@Handle), which the
     small i of any square leads to: the same facts of each (@AppFacts), and what there is to do with it. An intent opens on its own page, where it is read, followed and changed. */
  const ST = { connector: 'pms', view: 'views', skill: 'skills', loop: 'loops' };      // each function an app can have, by the tab of those that have it
  const st = { who: 0, data: null, at: 0, part: '', q: '', group: '', space: '', listing: '', tag: '', open: new Set(), again: 0 };      // what the store holds, when it was read, and what the reader chose in it; open: the intents that stand open on those under them
  const ST_FEW = 6;                                         // how many intents of a longer list stand among all apps: its tab has the rest
  const stKey = x => x.tag ? '#' + x.tag : '@' + x.handle, stOn = x => appOn('apps', '@' + x.handle), stName = x => x.name || stKey(x);
  const stOne = d => (d === 'connector' ? Tx('SayConnector', "{Connector}") : d === 'view' ? Tx('SayView', "{View}") : d === 'skill' ? Tx('SaySkill', "{Skill}") : Tx('SayLoop', "{Loop}"));      // what an app with a function is called: what its tab is, said of one
  // The ones everybody is shown: not a hidden one, nor one that is not live yet, which an administrator finds among the views; and leaving is an app for a member only
  const stOpen = x => !x.hidden && (x.status === undefined || x.status === 'live') && (!!ME || low(x.handle) !== low(H('logout')));
  async function stRead() {
    const r = await get('/api/apps'), group = new Map((r.groups || []).map(g => [g.handle, g.name]));
    for (const x of r.apps) x.find = low([x.name, x.handle, x.tag, x.about, x.from, group.get(x.group), ...x.does.map(stOne)].filter(Boolean).join(' '));
    Object.assign(st, { data: r, at: Date.now(), who: ME ? ME.id : 0 }); appShelf = new Map(r.apps.filter(x => x.handle).map(x => [low(x.handle), x])); return r;
  }
  // The apps of a tab that fit what is typed, and, `narrowed`, what the tab is narrowed to: a group of connectors; a space, a listing or a tag of the skills
  const stWords = () => low(st.q).trim().split(/\s+/).filter(Boolean);
  function stOf(part, narrowed = true) {
    // (a connector nobody built yet is off the shelf: it is found by its name, or shown by a press)
    const words = stWords(), all = st.data.apps.filter(x => (words.length || st.more || !x.does.includes('connector') || x.does.length > 1 || stStands(x) !== 'request') && (part === 'apps' || x.does.some(d => ST[d] === part)) && (stOpen(x) || (part === 'views' && st.data.admin && !x.hidden)) && words.every(w => x.find.includes(w)));
    return !narrowed ? all : part === 'pms' ? all.filter(x => !st.group || x.group === st.group)
      : part === 'skills' ? all.filter(x => (!st.space || (x.in || []).includes(st.space)) && (!st.listing || x.every || (x.listings || []).includes(st.listing)) && (!st.tag || (x.tags || []).includes(st.tag))) : all;
  }
  const stAll = part => st.data.apps.filter(x => stOpen(x) && x.does.some(d => ST[d] === part));      // every app with a function, whatever is typed or chosen
  const stStands = x => x.n || x.bad ? 'connected' : !x.works ? 'request' : x.own ? 'signin' : 'ready';      // where a connector stands (@ConnectorStands): connected, spoken to by a connector of its own, signed in to at the app itself, or not here yet
  const stNotYet = x => x.does.includes('connector') && x.does.length === 1 && stStands(x) === 'request';      // nobody has built it yet
  const stWrong = x => x.bad || x.state === 'trouble' || x.ok === false;      // something asks for its member: a connection to finish, a run that was not done, times that are none
  // In the order they are looked for: what is typed first in the name first; else what asks for its member, then the connected, the ready and the rest, and a loop by when it runs next
  function stSort(list, part) {
    const words = stWords(), says = x => low(stName(x)), rank = x => says(x).startsWith(words[0]) ? 0 : says(x).split(/[^\p{L}\p{N}]+/u).some(w => w.startsWith(words[0])) ? 1 : words.every(w => says(x).includes(w)) ? 2 : 3, byName = (a, b) => stName(a).localeCompare(stName(b), undefined, { sensitivity: 'base' });
    if (words.length) return list.map((x, i) => [rank(x) * 2 + (stNotYet(x) ? 1 : 0), i, x]).sort((a, b) => a[0] - b[0] || a[1] - b[1])      // (what is not here yet comes after what is found as well and works)
     .map(([,, x]) => x);
    if (part === 'pms') { const at = x => ['connected', 'ready', 'signin', 'request'].indexOf(stStands(x)); return [...list].sort((a, b) => stWrong(b) - stWrong(a) || at(a) - at(b) || byName(a, b)); }
    if (part === 'loops') return [...list].sort((a, b) => !!a.ours - !!b.ours || stWrong(b) - stWrong(a) || (a.ours ? 0 : !!a.paused - !!b.paused || (a.next || Infinity) - (b.next || Infinity) || byName(a, b)));      // (what Mench does by itself last, in its own order)
    if (part === 'skills') return [...list].sort((a, b) => !!a.core - !!b.core);
    return list;
  }
  /* A square, of an entity: its picture, with how it stands in the corner, its name, and what it does where that is not said already by what it stands under */
  const stPic = x => coverIcon(x.cover, '') || avatar({ cover: x.cover, name: x.name });
  const stMark = x => { const at = (kind, inner, say) => '<span class="appbd ' + kind + '" title="' + say + '" aria-label="' + say + '">' + inner + '</span>';
    return x.bad ? at('no', '!', Hx('SayAConnectionToItNeedsYou', "{A connection} to it needs you")) : x.n ? at('yes', x.n > 1 ? n(x.n) : icon('check'), x.n > 1 ? Hx('SayConnections8lre', "{} {connections}", n(x.n)) : Hx('SayConnected', "Connected")) : x.stand === 'approved' ? at('', icon('clock'), Hx('SayApprovedBeingBuilt1iry', "Approved, being built")) : ''; };
  function stTile(x, part = 'apps') {
    const view = x.does.includes('view') && part !== 'pms', to = !view ? stOn(x) : x.href || (x.open ? '/@' + x.handle : ''), asks = view && x.open && (x.inputs || !x.href), say = part === 'apps' || x.does.length > 1 ? x.does.map(stOne).join(' · ') : '';
    const later = stNotYet(x) ? (x.stand === 'approved' ? Tx('SayApprovedBeingBuilt1iry', "Approved, being built") : Tx('SayNotHereYet', "Not here yet")) : '', flags = st.data && st.data.admin && view ? [x.power ? Tx('SayNeeds6mqw', "Needs {}", x.power) : '', x.scheduled ? Tx('SayRunsOnASchedule', "Runs on a schedule") : ''].filter(Boolean).join(' · ') : '';
    const inside = '<span class="appic">' + stPic(x) + '</span>' + stMark(x) + '<b>' + esc(stName(x)) + '</b>' + (later || say ? '<small>' + esc(later || say) + '</small>' : ''), more = (asks ? ' data-appgo="' + esc(x.handle) + '"' : '') + (flags ? ' title="' + esc(flags) + '"' : '');
    return '<div class="appx' + (later ? ' notyet' : '') + '">' + (to ? '<a class="app" href="' + esc(to) + '" data-glance="' + esc(stKey(x)) + '"' + more + '>' + inside + '</a>' : '<div class="app off" tabindex="0" data-glance="' + esc(stKey(x)) + '"' + more + '>' + inside + '</div>')
      + '<a class="appi' + (view ? ' on' : '') + '" href="' + esc(stOn(x)) + '" title="' + Hx('SayAbout6ryy', "About {}", esc(stName(x))) + '" aria-label="' + Hx('SayAbout6ryy', "About {}", esc(stName(x))) + '">' + icon('circle-info') + '</a></div>';
  }
  const stShelf = (list, part) => '<div class="shelf">' + list.map(x => stTile(x, part)).join('') + '</div>';
  /* A line, of an intent: its title, which leads to it, the first of what it says, and how it stands. One that leads to others listed here opens on them in place, so that a skill is found by going
     down from what it is for. `kids`: those under each, or none where the lines were found by typing */
  const stTree = list => { const tags = new Set(list.map(x => x.tag)), kids = new Map(), tops = [], seen = new Set();
    for (const x of list) { if (x.under && x.under !== x.tag && tags.has(x.under)) kids.set(x.under, [...(kids.get(x.under) || []), x]); else tops.push(x); }
    for (const [k, of] of kids) kids.set(k, of.sort((a, b) => a.place - b.place));      // (in the order it leads to them)
    const walk = x => { if (seen.has(x.tag)) return; seen.add(x.tag); (kids.get(x.tag) || []).forEach(walk); }; tops.forEach(walk);
    for (const x of list) if (!seen.has(x.tag)) { tops.push(x); walk(x); }      // (a ring of intents leading to each other has no top: the first stands for it)
    return { tops, kids }; };
  function stStand(x, mixed) {                              // what is to be said of how it stands: what is wrong first, then, of a loop, its times in the reader's own clock
    const at = (kind, text, tip) => '<span' + (kind ? ' class="' + kind + '"' : '') + (tip ? ' title="' + tip + '"' : '') + '>' + text + '</span>', loop = x.does.includes('loop'), homes = x.listings || [], home = h => { const l = st.data.listings.find(y => y.h === h); return l ? l.t : ''; };
    return [mixed ? at('stdo', esc(x.does.map(stOne).join(' · '))) : loop && st.part === 'skills' ? at('stdo', esc(stOne('loop')), Hx('SayALoopRunsOnAScheduleGenieDoesNotAnswerGuests29lh', "{A loop} runs on a schedule: {Genie} does not answer {guests} by it")) : '',
      loop && !x.ok ? at('bad', Hx('SayNotSet', "Not set"), Hx('SayTheseAreNotFiveCronFieldsSoItDoesNotRun4z52', "These are not five cron fields, so it does not run")) : '', x.state === 'trouble' ? at('bad', x.stands ? esc(bgState(x.stands)) : Hx('SayItsLastRunWasNotDone', "Its last run was not done")) : '', x.waits ? at('stw', Hx('SayNotInForce', "Not in force"), Hx('SayGenieAnswersByTheSkillsOfWhoeverRunsTheSpace', "{Genie} answers by the {skills} of whoever runs the {space}")) : '',
      loop && x.ok ? at('', esc(loopOften(x)), esc(x.says)) : '', x.paused ? at('', icon('pause') + ' ' + Hx('SayPaused', "Paused")) : loop && x.next ? at('', Hx('SayNextIn1iyq', "next in {}", esc(loopUntil(x.next)))) : '', loop && x.last ? at('', Hx('SayLastRan61ub', "last ran {}", esc(agoWords(x.last)))) : '',
      homes.length ? at('', homes.length === 1 && home(homes[0]) ? esc(home(homes[0])) : Hx('SayListings8f6b', "{} {listings}", n(homes.length)), esc(homes.map(home).filter(Boolean).join(', '))) : '', mixed && x.from ? at('', esc(x.from)) : ''].filter(Boolean).join('');
  }
  function stLine(x, kids = null, mixed = false) {
    const key = stKey(x), under = kids && kids.get(x.tag), open = !!under && st.open.has(x.tag), count = y => (kids.get(y.tag) || []).reduce((t, k) => t + 1 + count(k), 0), stand = stStand(x, mixed), name = esc(stName(x));
    return '<li><div class="stl">' + (under ? '<button type="button" class="stlo" data-stopen="' + esc(x.tag) + '" aria-expanded="' + open + '" aria-label="' + Hx('SayWhatLeadsTo13qr', "What {} leads to", name) + '">' + icon('chevron-right') + '</button>' : '')
      + '<a class="stla" href="/' + esc(x.tag) + '" data-glance="' + esc(key) + '"><b>' + (x.limited ? icon('lock') + ' ' : '') + name + '</b>' + (x.about ? '<span>' + esc(x.about) + '</span>' : '') + (stand ? '<small>' + stand + '</small>' : '') + '</a>'
      + (under ? '<button type="button" class="stln" data-stopen="' + esc(x.tag) + '" tabindex="-1" aria-hidden="true">' + n(count(x)) + '</button>' : '')
      + (x.edits ? '<button type="button" class="stle" data-stedit="' + esc(x.tag) + '" title="' + Hx('SayEdit', "Edit") + '" aria-label="' + Hx('SayEdit', "Edit") + ': ' + name + '">' + pic('IdeaEditor', 'feather') + '</button>' : '') + '</div>'
      + (open ? '<ul>' + under.map(k => stLine(k, kids)).join('') + '</ul>' : '') + '</li>';
  }
  const stLines = (list, mixed = false) => { const t = mixed ? { tops: list, kids: null } : stTree(list); return '<ul class="stls cards">' + t.tops.map(x => stLine(x, t.kids, mixed)).join('') + '</ul>'; };
  /* What is said of each function where its apps are listed: of what connects or shows something, the first line of its description on the ledger. A skill and a loop are not opened to have their
     effect: each is in place from the moment it is written, so it is said how many are, and how many are not */
  function stSays(e) {
    const of = stAll(e.key), few = (list, say) => (list.length ? ' <span class="stfew">' + say(n(list.length)) + '</span>' : '');
    return e.key === 'skills' ? Hx('SayInPlaceEachAppliesByItselfEditOneToChangeWha5cqo', "{} in place. Each applies by itself: edit one to change what is done.", '<b>' + n(of.filter(x => !x.waits).length) + '</b>') + few(of.filter(x => x.waits), k => Hx('SayNotInForce0i0v', "{} not in force.", k))
      : e.key === 'loops' ? Hx('SayInPlaceEachRunsByItselfAtItsTimesEditOneToCh50cc', "{} in place. Each runs by itself at its times: edit one to change what it does, or when.", '<b>' + n(of.filter(x => x.ok && !x.paused).length) + '</b>') + few(of.filter(x => x.ok && x.paused), k => Hx('SayPaused3tvd', "{} paused.", k)) + few(of.filter(x => !x.ok), k => Hx('SayWithNoTimesItCanRunAt9ymj', "{} with no times it can run at.", k))
      : esc(String(e.about || '').split('\n')[0]);
  }
  const stSec = (title, count, body, { to = '', line = '' } = {}) => '<section class="stsec"><h2 class="sec"><span>' + (to ? '<a href="' + esc(to) + '">' + title + '</a>' : title) + '</span><b>' + n(count) + '</b></h2>' + (line ? '<p class="hint pad">' + line + '</p>' : '') + body + '</section>';
  // What stands under the search: what fits, best first, or each part of the tab under its own title
  const stSkillNone = r => '<div class="empty"><b>' + Hx('SayNoSkillYet', "No {skill} yet") + '</b><span>' + (r.kind ? Hx('SayASkillIsAnIntentThatReferencesItsFirstLineTh8ejg', "{A skill} is {an intent} that references @{}: its first line the name, then when it applies, an empty line, and what {Genie} says or does.", esc(r.kind.handle)) : Hx('SayASkillBelongsToASpaceWhoseConnectionsBringIt8f0p', "{A skill} belongs to {a space} whose {connections} bring its {listings} in, and applies to the ones {Genie} is on for. Ask whoever runs this {space} to add you to it in {Spaces}.")) + '</span></div>';
  const stLoopNone = () => '<div class="empty"><b>' + Hx('SayNoLoopsYet', "No {loops} yet") + '</b>' + Hx('SayStartOneAnIntentWithALineSuchAsAndTheAIModel0gvl', "Start one: {an intent} with a line such as {} and the {AI models} to ask.", '<code>@' + esc(H('Loops') || 'Loops') + ' 0 9 * * *</code>') + '</div>';
  function stBody(part) {
    const r = st.data, list = stSort(stOf(part), part), tabs = menuChoices('AppsTabs'), whole = (title, of, more) => !of.length ? '' : stSec(title, of.length, of[0].tag ? stLines(of) : stShelf(of, part), more);
    if (stWords().length) {                                  // found: the squares that fit, then the intents; where nothing does, the tabs in which something would
      const squares = list.filter(x => !x.tag), lines = list.filter(x => x.tag), else$ = tabs.filter(e => e.key !== part && e.key !== 'apps' && partNums[e.key]);
      return list.length ? (squares.length ? stShelf(squares, part) : '') + (lines.length ? stLines(lines, true) : '') : '<div class="appnone dim"><p>' + Hx('SayNoAppIsCalledThat381n', "No {app} is called that.") + '</p>' + (part === 'apps' ? '' : '<p class="stelse">' + else$.map(e => '<a class="btn small line" data-keep href="' + esc(partUrl('apps', e)) + '">' + esc(e.name) + ' <i>' + n(partNums[e.key]) + '</i></a>').join('') + '</p>') + '</div>';
    }
    if (part === 'pms') { const off = st.data.apps.filter(x => stNotYet(x) && (!st.group || x.group === st.group)).length; return menuChoices('ConnectorStands').map(e => whole(esc(e.name), list.filter(x => stStands(x) === e.key), { line: esc(e.about) })).join('') + (!off || st.more ? '' : '<p class="stlater"><span>' + (st.group ? Hx('SayMoreOfTheseAreNotHereYetSearchForOneAndOnePr6xv0', "{} more of these are not here yet. Search for one, and one press asks for it.", n(off)) : Hx('SayNotHereSearchForItByItsNameWhatNobodyHasBuil441e', "Not here? Search for it by its name. What nobody has built yet is one press to ask for.")) + '</span> <button type="button" class="btn small line" data-stmore>' + Hx('SayShowAll3ddl', "Show all {}", n(off)) + '</button></p>') || empty(Tx('SayNotReadyYet', "Not ready yet"), Tx('SayMenchDoesNotHoldThisAppsListsYetTheyAreWritt8lhv', "{Mench} does not hold this app's lists yet. They are written when the server next starts.")); }
    if (part === 'loops') {
      const own = list.filter(x => x.ours), theirs = list.filter(x => !x.ours); if (!own.length) return list.length ? stLines(list) : stLoopNone();
      return (whole(Hx('SayWrittenByMembers', "Written by {members}"), theirs) || stLoopNone()) + whole(Hx('SayWhatMenchDoesByItself35p9', "What {Mench} does by itself"), own, { line: Hx('SayOpenOneToSeeHowItStandsRunItNowOrPauseItHowO4xhh', "Open one to see how it stands, run it now or pause it. How often it runs is the number on its {@Loops} line.") });
    }
    if (part === 'skills') {                                 // written in the reader's spaces, what Mench itself works by, and then what each connection brought in, which is long
      const from = [...new Set(list.map(x => x.from).filter(Boolean))];
      return whole(Hx('SayInYourSpaces', "In your {spaces}"), list.filter(x => !x.core && !x.from)) + whole(Hx('SayWhatMenchItselfWorksBy22fm', "What {Mench} itself works by"), list.filter(x => x.core), { line: Hx('SayOpenOneToSeeThoseUnderItWhateverIsChangedInO8atf', "Open one to see those under it. Whatever is changed in one, {Mench} does from then on.") })
        + from.map(name => whole(Hx('SayBroughtInBy6df4', "Brought in by {}", esc(name)), list.filter(x => x.from === name))).join('') || stSkillNone(r);
    }
    const top = list.filter(x => x.featured && stOpen(x)).sort((a, b) => a.featured - b.featured), first = !top.length ? '' : stSec(esc(W('FeaturedApps')), top.length, stShelf(top, 'views'));
    if (part === 'views') {                                  // an administrator sees where each stands: the groups are the ledger's (@AppStoreGroups), each with the first line of its description
      const rest = list.filter(x => !top.includes(x)), hidden = r.apps.filter(x => x.hidden).length;
      return (r.admin ? '<p class="hint pad">' + icon('lock') + ' ' + Hx('SayMembersSeeTheLiveViewsOnlyAreHiddenBlockedFr8hgs', "{Members} see the live {views} only. {} are hidden, blocked from {}.", n(hidden), '<a class="u" href="/@' + esc(H('apps')) + '?tab=' + esc(H('Followers')) + '&type=' + r.blocks + '">@' + esc(H('apps')) + '</a>') + '</p>' : '') + first
        + (r.admin ? menuChoices('AppStoreGroups').map(e => whole(esc(e.name), rest.filter(x => x.status === e.key), { line: esc(e.about) })).join('') : whole(Hx('SayMoreViews', "More {views}"), rest));
    }
    // every app: the featured ones, then each function in turn. What does several things stands under the first of them, and a skill that is a loop under the loops; the apps signed in to at the app itself, those not here yet, and the rest of a long list, are in their tab
    const seen = new Set(top);
    return (first + tabs.filter(e => e.key !== 'apps').map(e => { const all = stOf(e.key).filter(stOpen), mine = stSort(all.filter(x => !seen.has(x) && (e.key !== 'pms' || !['request', 'signin'].includes(stStands(x))) && !(e.key === 'skills' && x.does.includes('loop'))), e.key), lines = !!mine[0] && !!mine[0].tag, few = lines ? stTree(mine).tops.slice(0, ST_FEW) : mine; for (const x of mine) seen.add(x);
      return !all.length ? '' : stSec(esc(e.name), all.length, (!few.length ? '' : lines ? stLines(few) : stShelf(few, e.key)) + (few.length < all.length && ME ? '<p class="stmore"><a class="btn small line" href="' + esc(partUrl('apps', e)) + '">' + Hx('SaySeeAll1hy0', "See all {}", n(all.length)) + '</a></p>' : ''), { to: ME ? partUrl('apps', e) : '', line: stSays(e) }); }).join(''))
      || empty(Tx('SayNoAppsYet', "No {apps} yet"), Tx('SayAppsWillBeListedHereAsTheyOpen1pvy', "{Apps} will be listed here as they open."));
  }
  const stCount = () => { for (const e of menuChoices('AppsTabs')) partNums[e.key] = stOf(e.key, false).filter(stOpen).length; };
  // What narrows a tab, beside its search: a choice of each list, with how many of its apps each holds
  const stPick = (what, label, every, opts) => opts.length < 1 ? '' : '<label class="cnpick"><select data-stpick="' + what + '" aria-label="' + label + '"><option value="">' + every + '</option>' + opts.map(([v, name, k]) => '<option value="' + esc(v) + '"' + (v === st[what] ? ' selected' : '') + '>' + esc(name) + (k === undefined ? '' : ' (' + n(k) + ')') + '</option>').join('') + '</select>' + icon('chevron-down') + '</label>';
  function stBar(part) {
    const r = st.data, all = r.apps.filter(stOpen), held = of => all.filter(x => of(x) && (st.more || !stNotYet(x))).length;
    const picks = part === 'pms' ? stPick('group', Hx('SayShowWhichConnectors', "Show which {connectors}"), Hx('SayAllConnectors44cw', "All {Connectors}"), r.groups.map(g => [g.handle, g.name, held(x => x.group === g.handle)]).filter(o => o[2]))
      : part === 'skills' ? stPick('space', Hx('SaySpace', "{Space}"), Hx('SayEverySpace', "Every {space}"), r.spaces.length > 1 ? r.spaces.map(s => [s.handle, s.name, held(x => (x.in || []).includes(s.handle))]) : [])
          + stPick('listing', Hx('SayListing', "{Listing}"), Hx('SayEveryListing', "Every {listing}"), r.listings.filter(l => !st.space || l.in.includes(st.space)).map(l => [l.h, (l.parent && !l.multi ? l.parent + ' · ' : '') + l.t]))
          + stPick('tag', Hx('SayTag', "Tag"), Hx('SayEveryTag', "Every tag"), r.tags.filter((t, i) => i < 40 || t.key === st.tag).map(t => [t.key, t.name, t.count])) : '';
    const say = part === 'pms' ? Hx('SaySearchConnectors', "Search {connectors}") : part === 'views' ? Hx('SaySearchViews', "Search {views}") : part === 'skills' ? Hx('SaySearchTheSkills', "Search the {skills}") : part === 'loops' ? Hx('SaySearchLoops', "Search {loops}") : Hx('SaySearchAllApps', "Search all {apps}");
    return '<div class="cnbar' + (picks.split('<select').length > 2 ? ' many' : '') + '"><label class="appqin">' + pic('Search', 'search') + '<input id="appq" type="search" placeholder="' + say + '" aria-label="' + say + '" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="go"></label>' + picks + '</div>';
  }
  // The page as it stands, drawn again under its search: what is typed or chosen, or what the store holds, changed
  function stDraw() { const at = $('stbody'); if (!at || !st.data) return; stCount(); at.innerHTML = stBody(st.part) + stShort(); menuPaint(); }
  const stShort = () => (st.data.short ? '<p class="hint pad">' + icon('circle-info') + ' ' + Hx('SaySomeAppsCouldNotBeReadJustNow0kgw', "Some {apps} could not be read just now.") + ' <button type="button" class="u" data-stagain>' + Hx('SayReadAgain', "Read again") + '</button></p>' : '');
  const stBehind = () => { if (!st.data || st.who !== (ME ? ME.id : 0)) stRead().then(() => { stCount(); menuPaint(); }, () => {}); };      // read behind another page of Apps: what its tabs count, and whoever goes on to them finds it here
  const stAnew = async () => { const who = st.who; await stRead().catch(() => null); if (st.who === who && $('stbody')) stDraw(); };
  // What the reader had typed, chosen and opened, and how far down they were, goes with the entry of the tab's history they leave: coming back they find it, and arriving anew they do not
  const ST_KEPT = ['q', 'group', 'space', 'listing', 'tag', 'more'], stKeep = () => history.replaceState({ ...history.state, st: { ...Object.fromEntries(ST_KEPT.map(k => [k, st[k]])), open: [...st.open], y: window.scrollY } }, '');
  async function stPage(view) {
    const part = view === 'apps' ? partAt('apps') : view, tab = menuEntry('AppsTabs', part) || { name: W('apps'), about: '' }, asks = new URLSearchParams(location.search), kept = (history.state || {}).st, within = ['apps', ...Object.values(ST)].includes(drawnPage.split('/')[0]);
    document.title = (part === 'apps' ? W('apps') : tab.name) + ' | ' + SITE.name;
    if (!ME && part !== 'apps' && part !== 'views') return signInFirst();
    if (kept) Object.assign(st, kept, { open: new Set(kept.open) }); else if (!within) Object.assign(st, Object.fromEntries(ST_KEPT.map(k => [k, ''])), { open: new Set() });      // from tab to tab what was typed holds
    const held = !!st.data && st.who === (ME ? ME.id : 0), old = Date.now() - st.at; st.part = part;
    if (!held) await stRead();
    if (part === 'pms') { const g = st.data.groups.find(x => low(x.handle) === low(asks.get('group')) || (x.models && location.hash === '#aimodels')); if (g) { st.group = g.handle; history.replaceState(history.state, '', urlOf('pms')); } }
    stCount();
    const its = part === 'pms' ? await late('cnOver', asks) : part === 'skills' ? await late('skOver') : { extra: '', over: '', under: '', ready: () => {} };      // what stands over the list of a tab whose app has more to say there: Connectors, Skills
    ready = () => {
      const b = $('appq'), d = $('dlg'); if (b) { b.value = st.q; if (!(d && d.open) && document.activeElement === document.body && matchMedia('(hover: hover)').matches) b.focus({ preventScroll: true }); }      // (not on a phone, where its keyboard would cover the page)
      if (kept) window.scrollTo(0, kept.y);
      if (held && old > 5000) stAnew();                      // what was read before is shown at once, and read again behind it
      clearTimeout(st.again); if (st.data.loading) st.again = setTimeout(() => { if ($('stbody') && !st.q) stAnew(); }, 5000);      // the listings the skills are for are still being read
      its.ready();
      if (appsOpen) { const want = appShelf.get(low(H(appsOpen))); appsOpen = ''; if (want && want.open) { history.replaceState(null, '', urlOf('apps')); if (want.inputs) appAsk(want); else appEnter(want); } }      // its address had nothing to open on: the page is this one, asking for it
    };
    const extra = part === 'apps' ? '' : '<p class="stsay">' + stSays({ ...tab, key: part }) + '</p>' + its.extra + (part === 'loops' ? '<button type="button" class="btn small" data-loopnew>' + pic('NewLoop', 'plus') + '<span>' + esc(W('NewLoop')) + '</span></button>' : '');
    return appHead(part === 'apps' || part === 'views' ? 'apps' : APP_VIEWS[part], extra) + (part === 'apps' ? installBox() : '') + its.over + stBar(part) + its.under + '<div id="stbody">' + stBody(part) + stShort() + '</div>';
  }
  views.apps = arg => (arg ? stApp(arg) : stPage('apps')); views.skills = () => stPage('skills'); views.loops = () => stPage('loops');
  /* ---------- the page of a connector or a view ---------- */
  const onApp = () => route()[0] === 'apps' && !!route()[1];      // whether the page in front is one: what changes it draws it again
  const stTo = x => x.href || (x.tab ? '/' + low(x.handle) : '');      // where a view opens by itself; one that is a tab of another app has an address too, which leads to its tab
  // Its facts, one after another as the ledger lists them (@AppFacts), each where there is something to say
  function stFacts(r) {
    const x = r.app, ref = (h, name) => '<a href="/@' + esc(h) + '" data-glance="@' + esc(h) + '">' + esc(name) + '</a>', view = x.does.includes('view'), to = view ? stTo(x) || (/^\//.test(x.open || '') ? x.open.replace(/\{\w+\}/g, '…') : '') : stOn(x);
    const said = { does: x.does.map(d => esc(stOne(d))).join(', '), group: r.group ? '<a href="' + esc(urlOf('pms') + '&group=' + plainly(r.group.handle)) + '">' + esc(r.group.name) + '</a>' : '', address: to ? (view && !stTo(x) ? '<span>' + esc(location.host + to) + '</span>' : '<a href="' + esc(to) + '">' + esc(location.host + to) + '</a>') : '',
      takes: !x.inputs ? '' : x.inputs === 'intent|entity' ? Hx('SayAnIntentOrAnEntity', "{An intent} or {an entity}") : x.inputs === 'intent' ? Hx('SayAnIntent', "{An intent}") : x.inputs === 'entity' ? Hx('SayAnEntity', "{An entity}") : Hx('SayAnIntentAndAnEntity', "{An intent} and {an entity}"),
      who: r.open.kind === 'power' ? Hx('SayWhoeverWasGiven7ay9', "Whoever was given {}", esc(r.open.name)) : r.open.kind === 'members' ? Hx('SayMembers', "{Members}") : Hx('SayEveryone', "Everyone"),
      by: r.by ? ref(r.by.handle, r.by.name) : '', since: r.since ? esc(new Date(r.since).toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' })) : '', ledger: ref(x.handle, '@' + x.handle) };
    return '<dl class="apxl">' + menuChoices('AppFacts').filter(e => said[e.key]).map(e => '<div><dt>' + esc(e.name) + '</dt><dd>' + said[e.key] + '</dd></div>').join('') + '</dl>';
  }
  async function stApp(arg) {
    const asked = onOf(arg).entity; if (ME && low(asked) === low(H('PMSConnections'))) return late('cnEvery');
    const r = await get('/api/apps/' + plainly('@' + asked)); if (r && r.signin) return signInFirst();
    document.title = W('apps') + ' | ' + SITE.name;
    if (!r || !r.ok) return appHead('apps') + '<div class="empty">' + icon('grid') + '<b>' + Hx('SayThatIsNoAppYouCanOpenHere', "That is no {app} you can open here") + '</b><a class="btn line small" href="/@' + esc(asked) + '">' + Hx('SayOpen3uj6', "Open {}", esc('@' + asked)) + '</a></div>';
    const x = r.app, does = k => x.does.includes(k), go = [], parts = [], start = [], sec = (title, body, count) => body && parts.push('<section class="apxs">' + (title ? '<h2 class="sec"><span>' + title + '</span>' + (count ? '<b>' + n(count) + '</b>' : '') + '</h2>' : '') + body + '</section>');
    if (does('connector')) appPage = 'PMSImporter'; document.title = stName(x) + ' | ' + SITE.name;      // (what is done with a connection is written as done in Connectors)
    if (does('view') && (x.href || x.open || x.tab)) { appShelf.set(low(x.handle), x); go.push('<a class="btn" href="' + esc(stTo(x) || '/@' + x.handle) + '"' + (x.open && (x.inputs || !x.href) ? ' data-appgo="' + esc(x.handle) + '"' : '') + '>' + Hx('SayOpen', "Open") + '</a>'); }
    if (does('connector')) await late('cnApp', r, go, sec, start);
    if (r.says) sec(Hx('SayWhatItDoes', "What it does"), '<div class="text apxt">' + rich(r.says.text, r.says.known, r.says.files, 'home').html + '</div>');
    if (r.with && r.with.length) sec(Hx('SaySkillsAndLoopsThatUseIt', "{Skills} and {loops} that use it"), stLines(r.with, true), r.with.length);
    sec(Hx('SayDetails', "Details"), stFacts(r));
    ready = () => { for (const f of start) f(); stBehind(); };
    return appHead('apps') + '<article class="apx"><header class="apxh"><span class="appic">' + stPic(x) + '</span><div><h1>' + esc(stName(x)) + '</h1><p class="apxc">' + x.does.map(d => { const e = menuEntry('AppsTabs', ST[d]); return '<a href="' + esc(partUrl('apps', e)) + '">' + coverIcon(e.cover, 'grid') + '<span>' + esc(stOne(d)) + '</span></a>'; }).join('') + '</p></div>'
      + (go.length ? '<p class="apxgo">' + go.join('') + '</p>' : '') + '</header>' + (x.about ? '<div class="apxa">' + rich(x.about, []).html + '</div>' : '') + parts.join('') + '</article>';
  }
  document.addEventListener('input', e => { if (e.target.id === 'appq') { st.q = e.target.value; stDraw(); } });
  document.addEventListener('change', e => { const pick = e.target.closest && e.target.closest('[data-stpick]'); if (!pick) return; st[pick.dataset.stpick] = pick.value; if (pick.dataset.stpick === 'space') { st.listing = ''; const bar = document.querySelector('#main .cnbar'); if (bar) { bar.outerHTML = stBar(st.part); $('appq').value = st.q; } } stDraw(); });
  document.addEventListener('keydown', e => {                // Enter opens the first that fits, Escape empties the box
    if (e.target.id !== 'appq') return;
    if (e.key === 'Enter') { const first = st.q.trim() && document.querySelector('#stbody a.app, #stbody a.stla'); if (first) { e.preventDefault(); first.click(); } }
    else if (e.key === 'Escape' && e.target.value) { e.preventDefault(); e.target.value = st.q = ''; stDraw(); }
  });
  document.addEventListener('click', e => {
    const open = e.target.closest('[data-stopen]'), edit = e.target.closest('[data-stedit]');
    if (open) { const t = open.dataset.stopen; if (st.open.has(t)) st.open.delete(t); else st.open.add(t); stDraw(); const b = document.querySelector('.stlo[data-stopen="' + t + '"]'); if (b) b.focus({ preventScroll: true }); }
    else if (edit) { e.preventDefault(); composer({ edit: edit.dataset.stedit }); }
    else if (e.target.closest('[data-stagain]')) stAnew();
    else if (e.target.closest('[data-stmore]')) { st.more = true; stDraw(); }
  });
  document.addEventListener('click', e => { if (e.target.closest('#stbody a')) stKeep(); }, true);
  // a picture that does not load (a maker's icon is fetched from the maker's own address): its first letter stands in, as for an app with no picture
  document.addEventListener('error', e => { const t = e.target, at = t && t.tagName === 'IMG' && t.classList.contains('cvi') ? t.closest('.app, .apxh') : null; if (!at) return; const b = at.querySelector('b, h1'); t.outerHTML = avatar({ cover: '', name: b ? b.textContent : '' }); }, true);
  /* ---------- an app that works on an intent or an entity asks for it first ----------
     The ledger says what each app takes (@AppInputs): an entity, an intent, both, or either. Opening such an app from its square
     opens this window: one search box for each thing it takes, and the app opens once each has been chosen. */
  let appShelf = new Map(), ain = { turn: 0, got: {} };
  function appEnter(x) {
    const p = ain.got.intent ? ain.got.intent.hashtag : '', u = ain.got.entity ? ain.got.entity.handle : '';
    const to = String(x.open).replace('{intent}', plainly(p)).replace('{entity}', plainly(u)).replace(/\{(Followers|Followings)\}/, (m, k) => encodeURIComponent(H(k)));
    const d = $('dlg'); if (d && d.open) d.close();
    if (to.startsWith('map:')) return treeMap({ name: x.name, cover: x.cover }, p);
    if (to.startsWith('ask:')) return composer({ reply: p, text: '@' + x.handle + ' ' });
    // the windows that write an intent or an entity are apps: each opens as its window, over the page
    if (to === 'new:intent') return composer();
    if (to === 'new:entity') return newEntity(null);
    if (to.startsWith('edit:@')) return act('editEntity', { k: 'entity', entity: u, own: !!ME && ME.handle.toLowerCase() === u.toLowerCase() });
    if (to.startsWith('edit:')) return composer({ edit: p });
    go(to);
  }
  function appAsk(x) {
    ain = { turn: 0, got: {} };
    const either = x.inputs === 'intent|entity', kinds = either ? ['any'] : [...new Set(x.inputs.split(' '))];
    const label = k => k === 'any' ? Tx('SayAnIntentOrAnEntity', "{An intent} or {an entity}") : k === 'intent' ? Tx('SayAnIntent', "{An intent}") : Tx('SayAnEntity', "{An entity}"), hint = k => k === 'any' ? Tx('SayTypeATitleAHashtagANameOrAnHandle87j5', "Type a title, a #{hashtag}, a name or an @{handle}") : k === 'intent' ? Tx('SayTypeItsTitleOrItsHashtag7pxs', "Type its title or its #{hashtag}") : Tx('SayTypeANameOrAnHandle5p3b', "Type a name or an @{handle}");
    const d = dialog(x.name, coverIcon(x.cover, 'cube'), '<p class="say">' + esc(x.about || '') + '</p>'
      + kinds.map(k => '<div class="ainf" data-aink="' + k + '">' + fl('ain_' + k, label(k), '<input class="field" id="ain_' + k + '" type="search" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="' + esc(hint(k)) + '" data-ainq="' + k + '">')
        + '<div class="ainres" role="listbox" aria-label="' + esc(label(k)) + '"></div></div>').join('')
      + (x.ai ? '<p class="hint">' + Hx('SayYourQuestionOpensAsAReplyToThatIntentWithRef1uso', "Your question opens as {a reply} to that {intent}, with @{} referenced.", esc(x.handle)) + ' <a class="u" href="/@' + esc(x.handle) + '" data-ainprofile>' + Hx('SayConnectOrManage17gi', "Connect or manage @{}", esc(x.handle)) + '</a></p>' : '')
      + dlgEnd(Tx('SayOpen3uj6', "Open {}", x.name)), { appin: x.handle });
    d.querySelector('button[type=submit]').disabled = true;
  }
  const ainRow = (kind, x) => kind === 'entity' ? '<button type="button" role="option" data-ainpick="entity" data-v="' + esc(x.handle) + '" data-n="' + esc(x.name || x.handle) + '">' + avatar(x) + '<span><b>' + esc(x.name || x.handle) + '</b><small>@' + esc(x.handle) + '</small></span></button>'
    : '<button type="button" role="option" data-ainpick="intent" data-v="' + esc(x.hashtag) + '" data-n="' + esc(x.title || '#' + x.hashtag) + '"><span class="av sq">#</span><span><b>' + esc(x.title || '#' + x.hashtag) + '</b><small>#' + esc(x.hashtag) + '</small></span></button>';
  document.addEventListener('input', async e => {
    const box = e.target.closest('[data-ainq]'); if (!box) return;
    const wrap = box.closest('.ainf'), res = wrap.querySelector('.ainres'), k = box.dataset.ainq, text = box.value.trim(), mine = ++ain.turn;
    delete ain.got[k === 'any' ? (ain.got.intent ? 'intent' : 'entity') : k]; wrap.classList.remove('has'); ainReady();
    if (text.replace(/^[@#]/, '').length < 2) { res.innerHTML = ''; return; }
    let r = null; try { r = await get('/api/search?q=' + encodeURIComponent(text)); } catch (err) { /* nothing found */ }
    if (mine !== ain.turn || !res.isConnected) return;
    const entities = k === 'intent' ? [] : ((r && r.entities) || []).slice(0, 5), intents = k === 'entity' ? [] : ((r && r.intents) || []).slice(0, 5);
    res.innerHTML = entities.map(u => ainRow('entity', u)).join('') + intents.map(p => ainRow('intent', p)).join('') || '<p class="dim">' + Hx('SayNothingByThatName5h6z', "Nothing by that name.") + '</p>';
  });
  function ainReady() {
    const f = document.querySelector('#dlg form[data-appin]'); if (!f) return;
    const x = appShelf.get(f.dataset.appin.toLowerCase()), need = x.inputs === 'intent|entity' ? [] : [...new Set(x.inputs.split(' '))];
    f.querySelector('button[type=submit]').disabled = x.inputs === 'intent|entity' ? !(ain.got.intent || ain.got.entity) : !need.every(k => ain.got[k]);
  }
  document.addEventListener('click', e => {
    const t = e.target.closest('[data-appgo]'), pick = e.target.closest('[data-ainpick]');
    if (t) { const x = appShelf.get(t.dataset.appgo.toLowerCase()); if (x) { e.preventDefault(); e.stopPropagation(); if (x.inputs) appAsk(x); else if (!ME) go(loginFor()); else appEnter(x); } return; }      // (an app that asks for nothing opens at once: a window that writes)
    if (e.target.closest('[data-ainprofile]')) { const d = $('dlg'); if (d) d.close(); return; }
    if (!pick) return;
    e.preventDefault();
    const wrap = pick.closest('.ainf'), box = wrap.querySelector('[data-ainq]'), kind = pick.dataset.ainpick;
    if (wrap.dataset.aink === 'any') { delete ain.got.intent; delete ain.got.entity; }
    ain.got[kind] = kind === 'intent' ? { hashtag: pick.dataset.v } : { handle: pick.dataset.v };
    box.value = (kind === 'intent' ? '#' : '@') + pick.dataset.v; wrap.classList.add('has');
    wrap.querySelector('.ainres').innerHTML = '<p class="ainok">' + icon('check') + ' ' + esc(pick.dataset.n) + '</p>';
    ainReady();
    const next = [...document.querySelectorAll('#dlg .ainf:not(.has) [data-ainq]')][0]; (next || document.querySelector('#dlg button[type=submit]')).focus();
  }, true);
  document.addEventListener('submit', e => {
    const f = e.target; if (!f.matches('#dlg form[data-appin]')) return;
    e.preventDefault();
    const x = appShelf.get(f.dataset.appin.toLowerCase()); if (x && !f.querySelector('button[type=submit]').disabled) appEnter(x);
  });
  /* ---------- The site kept as an app ----------
     The server says what the app is called and shows (sharecard.js, /manifest.webmanifest). A browser that can install it
     says so by an event, kept here until somebody presses Install. An iPhone and an iPad say nothing and do it from their
     Share menu, so there the line says how. It is one line at the top of the Apps page, and there is none where the site
     is open as an app already. */
  let installAsk = null;
  const installLine = () => asAnApp() ? '' : installAsk ? icon('mobile-screen') + '<span>' + Hx('SayKeepOnThisDeviceAsAnApp1wiv', "Keep {} on this device as an app.", esc(SITE.name)) + '</span><button type="button" class="btn" data-install>' + Hx('SayInstall', "Install") + '</button>'
    : onApple() ? icon('mobile-screen') + '<span>' + Mx('SayKeepOnThisDeviceAsAnAppPressShareThenAddToHo5pos', "Keep {} on this device as an app: press <b>Share</b>, then <b>Add to Home Screen</b>.", esc(SITE.name)) + '</span>' : '';
  const installBox = () => '<div class="instl" id="instl"' + (installLine() ? '' : ' hidden') + '>' + installLine() + '</div>';
  const installDraw = () => { const b = $('instl'); if (b) { b.innerHTML = installLine(); b.hidden = !b.innerHTML; } };
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); installAsk = e; installDraw(); });
  addEventListener('appinstalled', () => { installAsk = null; installDraw(); });
  document.addEventListener('click', async e => { if (!installAsk || !e.target.closest('[data-install]')) return; const ask = installAsk; installAsk = null; try { await ask.prompt(); await ask.userChoice; } catch (x) { /* the browser no longer offers it */ } installDraw(); });
