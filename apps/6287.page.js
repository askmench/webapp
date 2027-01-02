  /* Marketplace (apps/6287.js), which was called Apps: everything Mench can do, in one place, to use and to add to. An app shows something of Mench, a connector ties a service outside it, and an agent does a kind of work with them for
     whoever asks: each is an entity, and stands here as a square, with its own picture and name and how many skills it has. Resting on one, or holding it, says what it is (page/glance.js). What can be done with them is a skill, and a
     loop is a skill that Mench does again and again by itself: each is an intent, shown as intents are, by its title and what it says (apps/7704290.page.js). So is a goal, which says what is to be reached.

     The tabs are what there is (@AppsTabs): the apps, the connectors, the agents, the skills, the loops, the goals (apps/9884069.page.js) and the rules (apps/10430366.js). It opens on the first. Under them stands one line: what narrows any of them, the search, and the button that adds one more of
     what the tab holds. What narrows it holds from tab to tab, as long as it means something there:
       how it stands    every one; those in use; those that ask for their member; and, while there are any, those somebody or an AI model suggests, which wait for a yes (@AppStatuses)
       its category     of a connector or an agent the group it is in, of an app its kind; of a skill or a loop that of the connector or the app it is for, or the space it belongs to. First stand the industries (@AppIndustries), such as
                        hospitality: each holds categories and single ones of any kind, so it goes from tab to tab with its reader. Of the connectors, one is also whatever works with a system, as its maker says (`fits`: apps/12761238.js)
       what is typed    in the names and the descriptions
     All three stand in the address: ?status= and ?category=, which this page says itself, and what is typed after the # (page/narrow.js).

     A list begins with what its reader uses, and goes on by itself as it is scrolled. There are thousands of connectors: they are read at once, in few words, and drawn some at a time. Of the skills there may be a hundred thousand: of
     those of the connectors only what is looked at is asked for. A square opens the app it is, or the page of its connector or its agent here (/marketplace/@Handle), which the small i of an app leads to: the same facts of each
     (@AppFacts), what there is to do with it, its loops and its skills. In this code an app is a `view`, and all three of them are the apps of `stApps`. */
  const ST = { connector: 'pms', view: 'views', agent: 'customagents', skill: 'skills', loop: 'loops', goal: 'goals', rule: 'rules' }, stIntents = part => ['skills', 'loops', 'goals', 'rules'].includes(part);      // each thing something can do, by the tab of those that do it; and the tabs that list intents
  const stLinks = x => x.does.includes('connector'), stKey = x => x.tag ? '#' + x.tag : '@' + x.handle, stOn = x => appOn('apps', '@' + x.handle), stName = x => x.name || stKey(x);
  const stOne = d => (d === 'connector' ? Tx('SayConnector', "{Connector}") : d === 'view' ? Tx('SayApp', "{App}") : d === 'agent' ? Tx('SayAgent', "{Agent}") : d === 'skill' ? Tx('SaySkill', "{Skill}") : d === 'goal' ? Tx('SayGoal', "{Goal}") : Tx('SayLoop', "{Loop}"));      // what something that does this is called: what its tab is, said of one
  const stApps = { data: null, at: 0, who: 0 };              // the apps, as they were read last, when, and for whom
  const st = { part: '', status: '', group: '', order: '', q: '', open: new Set(), shown: 0, holds: false, wait: 0 };      // the tab, what narrows it, what stands open in it, and how many are drawn; holds: the page is opened from a tab of its own, so what narrows it stays
  const stFresh = s => !!s.data && s.who === (ME ? ME.id : 0), stBatch = 60;
  async function stRead() {
    const r = await get('/api/apps'), group = new Map((r.groups || []).map(g => [g.handle, g.name])), trades = (r.groups || []).filter(g => g.holds).map(g => [g.handle, new Set(g.holds)]); r.all = r.apps || [];
    const fit = new Set((r.groups || []).filter(g => g.fits).map(g => g.handle));
    for (const x of r.all) { x.at = [x.group, ...trades.filter(([, of]) => of.has(x.group) || of.has(x.handle)).map(([h]) => h)]; x.find = low([x.name, x.handle, x.about, ...x.at.filter(h => !fit.has(h)).map(h => group.get(h)), ...x.does.map(stOne)].filter(Boolean).join(' ')); }      // (what works with Guesty is not found by that name)
    Object.assign(stApps, { data: r, at: Date.now(), who: ME ? ME.id : 0 }); appShelf = new Map(r.all.map(x => [low(x.handle), x])); return r;
  }
  /* ---------- what stands in a tab ---------- */
  // The ones everybody is shown: not a hidden one, nor one that is not live yet, which an administrator finds among the views; and leaving is an app for a member only
  const stOpen = x => !x.hidden && (x.status === undefined || x.status === 'live') && (!!ME || low(x.handle) !== low(H('logout')));
  const stInUse = x => !!x.n || !!x.used;      // a connector the reader is connected to, whether it works or asks for them (`bad`: how many do: a sign-in to finish, a key refused, a reading that failed); a view they opened lately, which the server knows by the app each interaction says; and an agent they asked lately. The left menu says how many there are beside Apps
  const stWords = () => low(st.q).trim().split(/\s+/).filter(Boolean), stFits = (x, words) => words.every(w => x.find.includes(w));
  const stIn = (x, part) => !part || x.does.some(d => ST[d] === part), stIs = (x, status) => (x.waits && !x.waits.mine ? false : !status || (status === 'active' ? stInUse(x) : status === 'attention' ? !!x.bad : false));      // (what somebody else added stands among the others once it has its yes: apps/6287.page.adds.js)
  const stAt = (x, group) => (x.at || [x.group]).includes(group);      // whether it stands in a category: its own, or an industry that holds it or its category
  const stList = (part, { status = '', group = '', words = [] } = {}) => stApps.data.all.filter(x => stOpen(x) && stIn(x, part) && stIs(x, status) && (!group || stAt(x, group)) && stFits(x, words));
  const stBy = () => ({ status: st.status, group: st.group, words: stWords() });      // what narrows the tab in front
  const stEach = () => ({ ...stBy(), group: stApps.data.groups.some(g => g.holds && !g.fits && g.handle === st.group) ? st.group : '' }), stHub = () => stApps.data.groups.find(g => g.fits && g.handle === st.group);      // and what narrows every tab: how something stands, what is typed, and an industry. A category is of one kind of them, and narrows none but the tab in front
  const stSkills = x => (x.skills || 0) + skOf(x.handle);      // how many skills an app has: its own, and those of the reader's spaces, of Mench and among the loops that work on it
  // In the order they are looked for: where something is typed, what is typed first in the name first. Then what asks for its member, what is in use, the views, the AI agents, which do the most, and every other connector by how much can be done with it. Those of an industry stand by category, in its order, and so do the apps for whoever is not signed in, who uses none yet and asks what there is
  function stSort(list) {
    const words = stWords(), says = x => low(stName(x)), rank = x => !words.length ? 0 : says(x).startsWith(words[0]) ? 0 : says(x).split(/[^\p{L}\p{N}]+/u).some(w => w.startsWith(words[0])) ? 1 : words.every(w => says(x).includes(w)) ? 2 : 3;
    const ai = (stApps.data.groups.find(g => g.models) || {}).handle, use = x => (x.bad ? 0 : stInUse(x) ? 1 : x.does.includes('view') ? 2 : ai && x.group === ai ? 3 : 4), much = x => (x.does.includes('view') ? 0 : -stSkills(x));
    if (st.order && st.part === 'customagents') return list.map((x, i) => [rank(x), -(x[st.order] || 0), i, x]).sort((a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2]).map(a => a[3]);      // (the agents by what came of them: @AgentsOrder)
    const trade = stApps.data.groups.find(g => g.holds && g.handle === st.group), kinds = stApps.data.groups.filter(g => g.views).map(g => g.handle), place = x => (trade ? trade.holds.findIndex(h => h === x.group || h === x.handle) : ME || !x.does.includes('view') ? 0 : kinds.includes(x.group) ? kinds.indexOf(x.group) : kinds.length);
    return list.map((x, i) => [rank(x), use(x), place(x), much(x), i, x]).sort((a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2] || a[3] - b[3] || a[4] - b[4]).map(a => a[5]);
  }
  // how many a tab holds, with these things narrowing it
  const stCount = (part, by) => (by.status === 'suggested' ? skWaits(part, by).length + adWaiting(part, by).length + (part === 'skills' ? slOffers(by).length : 0) : stIntents(part) ? skCount(part, by) : stList(part, by).length);
  const stNums = (by = stEach()) => { for (const e of partsOf('apps')) partNums[e.key] = stIntents(e.key) && !stFresh(skKnown) && (ME || e.key === 'loops') ? undefined : stCount(e.key, by); };      // (a tab says how many of its own fit what narrows every tab. Whoever is not signed in is told how many skills the apps have)

  /* ---------- the line that narrows a tab ---------- */
  // A dropdown: `every` for all of it, then its choices, [value, name, how many fit what narrows the list besides], under a title for each kind of them where there are several
  function stPick(what, label, every, kinds) {
    const some = kinds.filter(k => k.of.length), one = ([v, name, k]) => '<option value="' + esc(v) + '"' + (v === st[what] ? ' selected' : '') + '>' + esc(name) + (k ? ' (' + n(k) + ')' : '') + '</option>';
    return '<label class="cnpick"><select data-stpick="' + what + '" aria-label="' + label + '"><option value="">' + every + '</option>' + some.map(k => (some.length > 1 && k.name ? '<optgroup label="' + esc(k.name) + '">' + k.of.map(one).join('') + '</optgroup>' : k.of.map(one).join(''))).join('') + '</select>' + icon('chevron-down') + '</label>';
  }
  // The connectors whose maker says what works with them, the reader's own first
  const stHubs = () => { const all = stApps.data.groups.filter(g => g.fits), uses = new Set(stApps.data.all.filter(stInUse).map(x => x.handle)); return [...all.filter(g => uses.has(g.handle)), ...all.filter(g => !uses.has(g.handle))]; };
  // The categories a tab has anything of, each with how many of it fit: [{ name, of: [[handle, name, how many]] }]. An industry comes first, the whole of it and then each category it holds, which is not said again among the others. After them stand those of the connectors that hold what works with one
  function stGroups(part) {
    const all = stApps.data.groups, trades = all.filter(g => g.holds && !g.fits), held = new Set(trades.flatMap(g => g.holds)), by = { status: st.status, words: stWords() };
    const of = list => list.filter(g => stCount(part, { group: g.handle })).map(g => [g.handle, g.holds && !g.fits ? Tx('SayAllOf7qea', "All of {}", g.name) : g.name, stCount(part, { ...by, group: g.handle })]), its = kind => of(all.filter(g => !g.holds && (g.views ? 'views' : g.agents ? 'customagents' : 'pms') === kind && !held.has(g.handle)));
    return [...trades.map(t => ({ name: t.name, of: of([t, ...t.holds.map(h => all.find(g => g.handle === h)).filter(Boolean)]) })), ...(part === 'pms' ? [{ name: Tx('SayWorksTogether', "Works together"), of: of(stHubs()) }] : []), ...(stIntents(part) ? [{ name: Tx('SayYourSpaces', "Your {spaces}"), of: of(skSpacesOf()) }] : []),
      ...['views', 'pms', 'customagents'].filter(k => stIntents(part) || k === part).map(k => ({ name: menuSay('AppsTabs', k), of: its(k) }))];
  }
  // How something may stand, beside every one, each with how many do. What is suggested is there while there is any, or while it is what is looked at
  function stPicks(part) {
    const stands = menuChoices('AppStatuses').filter(e => e.key !== 'all').map(e => [e.key, e.name, stCount(part, { ...stBy(), status: e.key })]).filter(([key, , k]) => key !== 'suggested' || k || st.status === key);
    return (!ME ? '' : stPick('status', Hx('SayHowItStands', "How it stands"), esc(menuSay('AppStatuses', 'all')), [{ of: stands }])) + stPick('group', Hx('SayCategory', "Category"), Hx('SayAllCategories', "All categories"), stGroups(part))
      + (part === 'customagents' ? stPick('order', Hx('SayInWhichOrder', "In which order"), esc(menuSay('AgentsOrder', '')), [{ of: menuChoices('AgentsOrder').filter(e => e.key).map(e => [e.key, e.name]) }]) : '');
  }
  const stSay = part => (part === 'views' ? Hx('SaySearchApps', "Search {apps}") : part === 'customagents' ? Hx('SaySearchAgents', "Search {agents}") : part === 'skills' ? Hx('SaySearchSkills', "Search {skills}") : part === 'loops' ? Hx('SaySearchLoops', "Search {loops}") : part === 'goals' ? Hx('SaySearchGoals', "Search {goals}") : part === 'rules' ? Hx('SaySearchRules', "Search {rules}") : Hx('SaySearchConnectors', "Search {connectors}"));
  const stBar = part => '<div class="cnbar"><div class="cnpicks" id="stpicks">' + stPicks(part) + '</div><label class="appqin">' + pic('Search', 'search') + '<input id="appq" type="search" placeholder="' + stSay(part) + '" aria-label="' + stSay(part) + '" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="go"></label>' + stAdd(part) + '</div>';
  // The button that adds one more of what the tab holds: a window for each kind of it
  const stAdds = { views: () => given('MayMakeApps') && [Hx('SayAddAnApp', "Add {an app}"), () => late('naOpen')], pms: () => given('MayConnectApps') && [Hx('SayAddAConnector', "Add {a connector}"), () => adConnector()], customagents: () => given('MayMakeAgents') && [Hx('SayAddAnAgent', "Add {an agent}"), () => late('agMake')], skills: () => given('MayWriteSkills') && [Hx('SayAddASkill', "Add {a skill}"), () => skAdd()], loops: () => given('MayStartLoops') && [Hx('SayAddALoop', "Add {a loop}"), () => late('loopAdd')], goals: () => [Hx('SayAddAGoal', "Add {a goal}"), () => late('goalAdd')], rules: () => given('MayWriteSkills') && [Hx('SayAddARule', "Add {a rule}"), () => skRule()] };
  const stAdd = part => { const its = ME && stAdds[part] && stAdds[part](); return !its ? '' : '<button type="button" class="btn stadd" data-stadd="' + part + '" title="' + its[0] + '" aria-label="' + its[0] + '">' + icon('plus') + '<span>' + Hx('SayAdd', "Add") + '</span></button>'; };

  // How many of them the reader uses, under the line while nothing narrows it: the number leads to those it counts. Whoever is not signed in is told how many more apps open once they are
  function stUse(part) {
    const more = !ME && part === 'views' && !st.group && !stWords().length && stApps.data.behind; if (more) return '<p class="hint pad stuse">' + Hx('SayTheseOpenToEveryoneMoreOpenOnceYouSignIn5r5r', "These open to everyone. {} more open once you sign in.", n(more)) + ' <a class="btn small line" href="' + esc(loginFor()) + '">' + esc(W('login')) + '</a></p>';
    const fit = stHub(); if (fit && part === 'pms') return '<p class="hint pad stuse">' + Hx('SayAsItsMakerSaysAndOthersSayOfIt4mqz', "As its maker says, and others say of it: {}", stPageOf(fit.fits)) + '</p>';
    if (!ME || st.status || st.group || stWords().length || stIntents(part)) return ''; const k = stCount(part, { status: 'active' }), views = part === 'views', agents = part === 'customagents', asks = adAsk(part); if (!k) return asks;
    return asks + '<p class="hint pad stuse">' + Hx('SayYouUse1y4s', "You use {}.", '<a class="u" data-sttab href="' + esc(stUrl(part, { status: 'active' })) + '">' + (views ? (k === 1 ? Hx('Say1App9n5v', "1 {app}") : Hx('SayApps14g9', "{} {apps}", n(k))) : agents ? (k === 1 ? Hx('Say1Agent1dfy', "1 {agent}") : Hx('SayAgents5t7c', "{} {agents}", n(k))) : k === 1 ? Hx('Say1Connector11f3', "1 {connector}") : Hx('SayConnectors1ral', "{} {connectors}", n(k))) + '</a>')
      + (part !== 'pms' ? '' : stHubs().filter(g => stApps.data.all.some(x => x.handle === g.handle && stInUse(x))).slice(0, 2).map(g => ' <a class="u" data-sttab href="' + esc(stUrl('pms', { group: g.handle })) + '">' + Hx('SayWorkWith0w6n', "{} work with {}", n(stCount('pms', { group: g.handle })), esc(g.app)) + '</a>.').join('')) + '</p>';
  }
  const stPageOf = at => '<a class="u" href="' + esc(at) + '" target="_blank" rel="noopener">' + esc(at.replace(/^https:\/\/(www\.)?/, '').split(/[?#]/)[0].replace(/\/$/, '')) + '</a>';      // a page somewhere else, by its address

  /* ---------- a list ---------- */
  // A square: its picture, with how it stands in the corner, its name, and under it how many skills it has. At its other corner a small sign leads to its page, or, of an agent, whose page the square opens, to a conversation with it
  const stPic = x => coverIcon(x.cover, '') || avatar({ cover: x.cover, name: x.name });
  const stMark = x => { const at = (kind, inner, say) => '<span class="appbd ' + kind + '" title="' + say + '" aria-label="' + say + '">' + inner + '</span>';
    return x.bad ? at('no', '!', Hx('SayAConnectionToItNeedsYou', "{A connection} to it needs you")) : x.building ? at('', icon('clock'), Hx('SayBeingConnected', "Being connected")) : x.waits ? at('', icon('clock'), Hx('SayWaitsForAYes', "Waits for a yes")) : x.n ? at('yes', x.n > 1 ? n(x.n) : icon('check'), x.n > 1 ? Hx('SayConnections8lre', "{} {connections}", n(x.n)) : Hx('SayConnected', "Connected")) : ''; };
  const stMany = k => (k === 1 ? Hx('Say1Skill5q76', "1 {skill}") : Hx('SaySkills1hvu', "{} {skills}", n(k)));
  // what came of an agent, of one kind, as its square says it (apps/7694826.results.js)
  const stCame = (x, what) => (x[what] === undefined ? '' : what === 'taken' ? Hx('SayAdoptedBy5fjv', "adopted by {}", n(x.taken)) : what === 'right' ? Hx('SayTakenAsWritten2hyw', "{}% taken as written", n(x.right)) : what === 'reached' ? (x.reached === 1 ? Hx('Say1GoalReached5s1y', "1 {goal} reached") : Hx('SayGoalsReached9bfp', "{} {goals} reached", n(x.reached))) : x.answers === 1 ? Hx('Say1Answer4hl9', "1 answer") : Hx('SayAnswers0bff', "{} answers", n(x.answers)));
  function stTile(x) {
    const agent = !!ME && x.does.includes('agent'), side = agent ? [appOn('messages', '@' + x.handle), 'comment', Hx('SayMessage662d', "Message {}", esc(stName(x)))] : [stOn(x), 'circle-info', Hx('SayAbout6ryy', "About {}", esc(stName(x)))];
    const view = x.does.includes('view') && !(stLinks(x) && st.part === 'pms'), to = !view ? stOn(x) : x.href || (x.open ? '/@' + x.handle : ''), asks = view && x.open && (x.inputs || !x.href), k = stSkills(x);
    const flags = stApps.data && stApps.data.admin && view ? [x.power ? Tx('SayNeeds6mqw', "Needs {}", x.power) : '', x.scheduled ? Tx('SayRunsOnASchedule', "Runs on a schedule") : ''].filter(Boolean).join(' · ') : '';
    const says = [x.price ? Hx('SayAMonth48i2', "{} a month", esc(gbMoney(x.price.cents / 100, x.price.cur))) : '', ...(st.part === 'customagents' && st.order ? [stCame(x, st.order)] : [k ? stMany(k) : '', stCame(x, 'taken')])].filter(Boolean).join(' · ');      // (in an order of their own, what puts each where it stands)
    const inside = '<span class="appic">' + stPic(x) + '</span>' + stMark(x) + '<b>' + esc(stName(x)) + '</b>' + (says ? '<small>' + says + '</small>' : ''), more = (asks ? ' data-appgo="' + esc(x.handle) + '"' : '') + (flags ? ' title="' + esc(flags) + '"' : '');
    return '<div class="appx">' + (to ? '<a class="app" href="' + esc(to) + '" data-glance="' + esc(stKey(x)) + '"' + more + '>' + inside + '</a>' : '<div class="app off" tabindex="0" data-glance="' + esc(stKey(x)) + '"' + more + '>' + inside + '</div>')
      + '<a class="appi' + (view || agent ? ' on' : '') + '" href="' + esc(side[0]) + '" title="' + side[2] + '" aria-label="' + side[2] + '">' + icon(side[1]) + '</a></div>';
  }
  // A line, for what is said of something beside its name: on the page of an app, the agents that work with it. `x` with its picture, or none where `pic` is false; `says` what stands under its name, as HTML; `side` what stands beside it
  const stTalk = x => (ME ? '<a class="tdots" href="' + esc(appOn('messages', '@' + x.handle)) + '" aria-label="' + Hx('SayMessage662d', "Message {}", esc(stName(x))) + '" title="' + Hx('SayMessage662d', "Message {}", esc(stName(x))) + '">' + icon('comment') + '</a>' : '');
  const stLine = (x, { to = stOn(x), says = '', side = '', pic = true } = {}) => '<li class="agx"' + (x.more ? ' hidden' : '') + '><a class="agxa" href="' + esc(to) + '" data-glance="' + esc(stKey(x)) + '">' + (pic ? '<span class="appic">' + stPic(x) + '</span>' : '') + '<span class="agxt"><b>' + esc(stName(x)) + '</b>' + (says ? '<small>' + says + '</small>' : '') + '</span></a>' + side + '</li>';
  const stLines = lines => '<ul class="agxs">' + lines.join('') + '</ul>', stAgents = list => stLines(list.map(x => stLine(x, { says: esc(x.about || ''), side: stTalk(x) })));
  // The agents stand in their groups, the reader's own first, as Mench lists them; where something is typed, or one group is chosen, in one list
  function stCrews() {
    const all = stList('customagents'), sec = (g, title, line) => { const of = all.filter(x => (g ? x.group === g : !x.group)); return of.length ? stSec(title, n(of.length), '<div class="shelf">' + of.map(stTile).join('') + '</div>', { line }) : ''; };
    const took = all.filter(x => x.adopted && x.group); return sec('', Hx('SayYourOwn', "Your own"), '') + (took.length ? stSec(Hx('SayAdopted', "Adopted"), n(took.length), '<div class="shelf">' + took.map(stTile).join('') + '</div>', { line: Hx('SayYouTookTheseOnOrASpaceOfYoursDid12ot', "You took these on, or {a space} of yours did.") }) : '') + stApps.data.groups.filter(g => g.agents).map(g => sec(g.handle, esc(g.name), esc(g.about || ''))).join('');
  }
  const stSec = (title, count, body, { line = '' } = {}) => '<section class="stsec"><h2 class="sec"><span>' + title + '</span><b>' + count + '</b></h2>' + (line ? '<p class="hint pad">' + line + '</p>' : '') + body + '</section>';
  // More of a list is drawn as its end comes near (AUTO_MORE, page/lists.js): `at` says how far it is drawn, so that each press is seen to have done something
  const stMoreBtn = at => '<p class="stmore"><button type="button" class="btn line small" data-stmore="' + at + '">' + esc(W('SeeMore')) + '</button></p>';
  const stSquares = list => { const to = Math.max(stBatch, st.shown); return '<div class="shelf">' + list.slice(0, to).map(stTile).join('') + '</div>' + (list.length > to ? stMoreBtn(to) : ''); };
  // What stands under the line: what is suggested, the skills or the loops, or the apps
  function stBody() {
    const { part, status } = st; if (status === 'suggested') { const added = adSuggested(part), others = skWaits(part, stBy()).length + skWaits(part, stBy(), true).length; return added + (added && !others ? '' : skSuggested(part)); } if (stIntents(part)) return skBody(part);
    const list = stSort(stList(part, stBy())); if (part === 'customagents' && list.length && !st.group && !st.status && !st.order && !stWords().length) return stUse(part) + stCrews(); return stUse(part) + (list.length ? stSquares(list) : stNone(part)) + (list.length > Math.max(stBatch, st.shown) ? '' : stKeptBack(part));
  }
  // Nothing of it: what would be there, and where else what is typed is found
  function stNone(part) {
    const words = stWords(), others = partsOf('apps').filter(e => e.key !== part && partNums[e.key]), all = '<p><button type="button" class="btn small line" data-narrowoff="*">' + Hx('SayShowAllOfThem', "Show all of them") + '</button></p>';
    // (what is good news is said as that, with the way back to all of them)
    if (st.status === 'attention' && !st.group && !words.length) return '<div class="empty"><b>' + Hx('SayNothingNeedsYou', "Nothing needs you") + '</b>' + (part === 'loops' ? Hx('SayEachLoopOfYoursDidItsWork9vbm', "Each {loop} of yours did its work.") : part === 'goals' ? Hx('SayEachGoalOfYoursKeepsUpWithItsTime024x', "Each {goal} of yours keeps up with its time.") : Hx('SayEachConnectionYouMadeWorks2lcf', "Each {connection} you made works.")) + all + '</div>';
    const hint = words.length ? (others.length ? '<span class="stelse">' + Hx('SayFoundInAnotherTab0seq', "Found in another tab:") + others.map(e => '<a class="btn small line" data-keep data-sttab href="' + esc(stUrl(e.key, stEach())) + '">' + esc(e.name) + ' <i>' + n(partNums[e.key]) + '</i></a>').join('') + '</span>' : '')
      : st.status !== 'active' || stIntents(part) ? '' : part === 'customagents' ? Hx('SayWriteToAnAgentAndItIsHere9p8c', "Write to {an agent}, and it is here.") : part === 'pms' ? (given('MayConnectApps') ? Hx('SayConnectOneAndItIsHere5s88', "Connect one, and it is here.") : '') : Hx('SayOpenAnAppAndItIsHere91fd', "Open {an app}, and it is here.");
    const none = nothingFits(undefined, hint); if (none) return none;
    return empty(part === 'pms' ? Tx('SayNoConnectorsYet', "No {connectors} yet") : part === 'customagents' ? Tx('SayNoAgentsYet', "No {agents} yet") : Tx('SayNoAppsYet', "No {apps} yet"), Tx('SayTheyStandHereAsTheyAreAdded155u', "They stand here as they are added."));
  }
  // For an administrator, after every view: those members are not shown, by where each stands (@AppStoreGroups), and how many are hidden
  function stKeptBack(part) {
    const r = stApps.data; if (!r.admin || part !== 'views' || st.status || st.group || stWords().length) return '';
    const hidden = r.all.filter(x => x.hidden).length, rest = r.all.filter(x => !x.hidden && x.does.includes('view') && x.status !== 'live');
    return menuChoices('AppStoreGroups').map(e => { const of = rest.filter(x => x.status === e.key); return !of.length ? '' : stSec(esc(e.name), n(of.length), '<div class="shelf">' + of.map(stTile).join('') + '</div>', { line: esc(e.about) }); }).join('')
      + (hidden ? '<p class="hint pad">' + icon('lock') + ' ' + Hx('SayAppsAreHiddenFromEverybodyBlockedFrom0u1w', "{} {apps} are hidden from everybody, blocked from {}.", n(hidden), '<a class="u" href="/@' + esc(H('apps')) + '?tab=' + esc(H('Followers')) + '&type=' + r.blocks + '">@' + esc(H('apps')) + '</a>') + '</p>' : '');
  }
  const stShort = () => (stApps.data.short || (skKnown.data && skKnown.data.short) || [...skGot.values()].some(g => g.failed) ? '<p class="hint pad">' + icon('circle-info') + ' ' + Hx('SaySomeOfThisCouldNotBeReadJustNow5rsg', "Some of this could not be read just now.") + ' <button type="button" class="u" data-stagain>' + Hx('SayReadAgain', "Read again") + '</button></p>' : '');
  // Something drawn anew where it stands: whoever is at what opens a part of it stays there
  function stPut(at, html) {
    const on = at.contains(document.activeElement) ? document.activeElement.dataset : {}, key = on.skopen; at.innerHTML = html;
    const b = key && [...at.querySelectorAll('[data-skopen]')].find(x => x.dataset.skopen === key); if (b) b.focus({ preventScroll: true });
  }
  // The page as it stands, drawn again under its search: what is typed or chosen, or what there is, changed
  function stDraw() {
    const at = $('stbody'), picks = $('stpicks'); if (!at || !stApps.data) return; stNums(); stPut(at, stBody() + stShort());
    if (picks && !picks.contains(document.activeElement)) picks.innerHTML = stPicks(st.part); menuPaint();
  }
  // More of the squares, after those that stand
  function stGoOn(btn) {
    const at = Number(btn.dataset.stmore) || stBatch, list = stSort(stList(st.part, stBy())), box = document.querySelector('#stbody > .shelf'); st.shown = at + stBatch; if (!box) return stDraw();
    box.insertAdjacentHTML('beforeend', list.slice(at, st.shown).map(stTile).join('')); if (list.length > st.shown) btn.dataset.stmore = st.shown; else btn.closest('.stmore').remove();
  }
  // Behind another page of Marketplace: what its tabs count, all there is of each, read where it is not here yet. Whoever goes on to them finds it here
  const stBehind = () => { const say = () => { if (stFresh(stApps)) { stNums({}); menuPaint(); } }; say(); if (!stFresh(stApps)) stRead().then(say, () => {}); if (ME && !stFresh(skKnown)) skRead().then(say, () => {}); };
  const stAnew = async () => { const who = ME ? ME.id : 0, began = Date.now(); await Promise.all([stRead().catch(() => null), ME ? skRead().catch(() => null) : null]); if ((ME ? ME.id : 0) !== who || !$('stbody')) return; skGot.clear(); await skLook(); stDraw(); shownOver(began); };      // read again, and drawn once all of it is here

  /* ---------- its address, and what is kept ---------- */
  const stHandle = (what, v) => (!v ? '' : what === 'group' ? v : (menuEntry(what === 'status' ? 'AppStatuses' : 'AgentsOrder', v) || {}).handle || v);
  function stUrl(part, { status = '', group = '', order = '' }) {
    const e = partsOf('apps').find(x => x.key === part) || {}, more = [['status', stHandle('status', status)], ['category', group], ['order', part === 'customagents' ? stHandle('order', order) : '']].filter(x => x[1]).map(([k, v]) => k + '=' + plainly(low(v))).join('&'), to = partUrl('apps', e); return to + (more ? (to.includes('?') ? '&' : '?') + more : '');
  }
  // What narrows it, as an address says it, or as one did before: how something stands was a tab of its own, so were the agents, which are a category of the connectors, and the loops were one of Skills
  function stAsked(asks) {
    const tab = low(asks.get('view') || asks.get('tab') || ''), at = h => menuChoices('AppStatuses').find(e => e.key !== 'all' && [e.handle, e.key].some(v => low(v) === low(h))), said = asks.get('status'), of = low(asks.get('category') || asks.get('group') || ''), ai = (stApps.data.groups.find(g => g.models) || {}).handle, known = [...skSpacesOf(), ...stApps.data.groups].map(g => g.handle);
    const old = tab === 'agentapps' || (location.hash === '#aimodels' && ai);
    return { order: (menuChoices('AgentsOrder').find(e => e.key && [e.handle, e.key].some(v => low(v) === low(asks.get('order')))) || {}).key || '', status: (at(said || tab) || {}).key || '', group: known.find(h => low(h) === (of || (old ? low(ai) : ''))) || '', part: old ? 'pms' : asks.get('view') && tab === low(H('Loops')) ? 'loops' : '' };
  }
  const ST_KEPT = ['q', 'status', 'group', 'order', 'shown'], stKeep = () => history.replaceState({ ...history.state, st: { ...Object.fromEntries(ST_KEPT.map(k => [k, st[k]])), open: [...st.open], y: window.scrollY } }, '');      // what the reader typed, chose and opened, and how far down they were, goes with the entry of the tab's history they leave: coming back they find it, and arriving anew they do not
  // (on the page of one app, what is typed is looked for among its skills: skMine, apps/7704290.page.js)
  narrows(['apps', 'pms', 'customagents', 'skills', 'loops', 'goals'], { in: st, redraw: () => { if (onApp()) return skMineAsk(); st.shown = 0; history.replaceState(history.state, '', stUrl(st.part, st)); stDraw(); skLook(); }, keys: { q: { when: () => !!($('stbody') || $('skmine')), get: () => (onApp() ? skMine.q : st.q), set: v => { if (onApp()) skMine.q = v; else st.q = v; } },
    status: { own: true, when: () => !onApp(), says: v => Tx('SayHowItStands', "How it stands") + ': ' + menuSay('AppStatuses', v) }, category: { own: true, as: 'group', when: () => !onApp(), says: v => Tx('SayCategory', "Category") + ': ' + ([...stApps.data.groups, ...skSpacesOf()].find(g => g.handle === v) || { name: v }).name } } });
  async function stPage(part) {
    if (!ME && stIntents(part)) return signInFirst();
    const asks = new URLSearchParams(location.search), kept = (history.state || {}).st, holds = st.holds; st.holds = false; if (!kept && !holds) Object.assign(st, { q: typedAt(), status: '', group: '', order: '', open: new Set() }); if (!kept) st.shown = 0;
    const had = stFresh(stApps), old = Date.now() - stApps.at, soon = ME && !stFresh(skKnown) ? skRead().catch(() => null) : null; if (!had) await stRead(); if (soon && (stIntents(part) || ['view', 'tab', 'status', 'category'].some(k => asks.get(k)))) await soon;
    if (kept) Object.assign(st, kept, { open: new Set(kept.open) }); else { const said = stAsked(asks); Object.assign(st, { status: said.status || st.status, group: said.group || st.group, order: said.order || st.order }); if (said.part) part = said.part; }
    st.part = part; if (st.group && !stCount(part, { group: st.group })) st.group = ''; if (!ME) st.status = '';
    const to = stUrl(part, st); if (['tab', 'status', 'category', 'group', 'order', 'view'].some(k => asks.get(k)) || st.status || st.group || st.order) { for (const k of ['tab', 'status', 'category', 'group', 'order', 'view']) asks.delete(k); history.replaceState(history.state, '', to + (String(asks) ? (to.includes('?') ? '&' : '?') + asks : '')); }
    const its = { extra: '', over: '', ready: () => {}, ...(part === 'skills' ? skOver() : part === 'pms' && ME ? await late('cnOver', asks) : {}) }; stNums(); const tab = partsOf('apps').find(e => e.key === part);
    document.title = (tab ? tab.name : W('apps')) + ' | ' + SITE.name;
    ready = () => {
      const b = $('appq'), d = $('dlg'); if (b) { b.value = st.q; if (!(d && d.open) && document.activeElement === document.body && matchMedia('(hover: hover)').matches) b.focus({ preventScroll: true }); }      // (not on a phone, where its keyboard would cover the page)
      if (kept) window.scrollTo(0, kept.y); if (soon) soon.then(() => { if ($('stbody')) { stDraw(); skLook(); } }); if (had && old > 5000) stAnew(); else skLook();      // what was read before is shown at once, and read again behind it
      its.ready();
      if (appsOpen) { const want = appShelf.get(low(H(appsOpen))); appsOpen = ''; if (want && want.open) { history.replaceState(null, '', urlOf('apps')); if (want.inputs) appAsk(want); else appEnter(want); } }      // its address had nothing to open on: the page is this one, asking for it
    };
    return appHead('apps', '', its.extra) + (part === partsOf('apps')[0].key && !st.status && !st.group ? installBox() : '') + its.over + stBar(part) + (its.under || '') + '<div id="stbody">' + stBody() + stShort() + '</div>';
  }
  views.apps = arg => (arg ? stApp(arg) : stPage(partAt('apps')));      // the tab its address says, or the first

  /* ---------- the page of a connector or a view ---------- */
  const onApp = () => route()[0] === 'apps' && !!route()[1];      // whether the page in front is one: what changes it draws it again
  const stTo = x => x.href || (x.tab ? '/' + low(x.handle) : '');      // where a view opens by itself; one that is a tab of another app has an address too, which leads to its tab
  // Its facts, one after another as Mench lists them (@AppFacts), each where there is something to say
  function stFacts(r) {
    const x = r.app, does = k => x.does.includes(k), ref = (h, name) => '<a href="/@' + esc(h) + '" data-glance="@' + esc(h) + '">' + esc(name) + '</a>', view = x.does.includes('view'), to = view ? stTo(x) || (/^\//.test(x.open || '') ? x.open.replace(/\{\w+\}/g, '…') : '') : stOn(x);
    const said = { does: x.does.map(d => esc(stOne(d))).join(', '), group: r.group ? '<a href="' + esc(stUrl(stLinks(x) ? 'pms' : does('agent') ? 'customagents' : 'views', { group: r.group.handle })) + '">' + esc(r.group.name) + '</a>' : '', address: to ? (view && !stTo(x) ? '<span>' + esc(location.host + to) + '</span>' : '<a href="' + esc(to) + '">' + esc(location.host + to) + '</a>') : '',
      takes: !x.inputs ? '' : x.inputs === 'intent|entity' ? Hx('SayAnIntentOrAnEntity', "{An intent} or {an entity}") : x.inputs === 'intent' ? Hx('SayAnIntent', "{An intent}") : x.inputs === 'entity' ? Hx('SayAnEntity', "{An entity}") : Hx('SayAnIntentAndAnEntity', "{An intent} and {an entity}"),
      who: r.open.kind === 'power' ? Hx('SayWhoeverWasGiven7ay9', "Whoever was given {}", esc(r.open.name)) : r.open.kind === 'members' ? Hx('SayMembers', "{Members}") : Hx('SayEveryone', "Everyone"),
      by: r.by ? ref(r.by.handle, r.by.name) : '', since: r.since ? esc(new Date(r.since).toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' })) : '', mench: ref(x.handle, '@' + x.handle),
      code: (r.code || []).map(f => '<a href="' + esc(f.to) + '" target="_blank" rel="noopener">' + esc(f.file.replace('apps/', '')) + '</a>').join(', ') };
    return '<dl class="apxl">' + menuChoices('AppFacts').filter(e => said[e.key]).map(e => '<div><dt>' + esc(e.name) + '</dt><dd>' + said[e.key] + '</dd></div>').join('') + '</dl>';
  }
  const showAll = (count, few) => (count > few ? '<p class="apxm"><button type="button" class="u" data-apxu>' + Hx('SayShowAll3ddl', "Show all {}", n(count)) + '</button></p>' : '');      // (the lines after the first few of a section are hidden)
  async function stApp(arg) {
    const asked = onOf(arg).entity; if (ME && low(asked) === low(H('PMSConnections'))) return late('cnEvery');
    const r = await get('/api/apps/' + plainly('@' + asked) + '?clock=' + new Date().getTimezoneOffset()); if (r && r.signin) return signInFirst();
    document.title = W('apps') + ' | ' + SITE.name;
    if (!r || !r.ok) return appHead('apps') + '<div class="empty">' + icon('grid') + '<b>' + Hx('SayThatIsNoAppYouCanOpenHere', "That is no {app} you can open here") + '</b><a class="btn line small" href="/@' + esc(asked) + '">' + Hx('SayOpen3uj6', "Open {}", esc('@' + asked)) + '</a></div>';
    const x = r.app, does = k => x.does.includes(k), go = [], parts = [], start = [], loops = r.with.filter(skIsLoop), goals = r.with.filter(skIsGoal), many = (x.skills || 0) + r.with.length - goals.length, sec = (title, body, count) => body && parts.push('<section class="apxs">' + (title ? '<h2 class="sec"><span>' + title + '</span>' + (count ? '<b>' + n(count) + '</b>' : '') + '</h2>' : '') + body + '</section>');
    if (stLinks(x)) appPage = 'PMSImporter'; document.title = stName(x) + ' | ' + SITE.name;      // (what is done with a connection is written as done in Connectors)
    if (does('view') && (x.href || x.open || x.tab)) { appShelf.set(low(x.handle), x); go.push('<a class="btn" href="' + esc(stTo(x) || '/@' + x.handle) + '"' + (x.open && (x.inputs || !x.href) ? ' data-appgo="' + esc(x.handle) + '"' : '') + '>' + Hx('SayOpen', "Open") + '</a>'); }
    if (stLinks(x)) await late('cnApp', r, go, sec, start); const after = does('agent') ? await late('agApp', r, go, sec) : null;      // (of an agent, how it answers its reader stands under its skills)
    const named = new Set((r.works || []).map(w => low(w.handle)));      // (what it works with stands by itself below)
    if (r.says) sec(Hx('SayWhatItDoes', "What it does"), '<div class="text apxt">' + rich(r.says.text.split('\n').filter(l => !named.has(low((/^@(\w+) ./.exec(l) || [])[1] || ''))).join('\n'), r.says.known, r.says.files, 'home').html + '</div>');
    if (r.works) sec(Hx('SayWhatItWorksWith', "What it works with"), await late('agWith', r.works), r.works.length);
    if (r.serves) sec(Hx('SayAppsThatWorkWithIt', "{Apps} that work with it"), await late('agWith', r.serves), r.serves.length);
    if (r.fits) sec(esc(r.fits.name), '<div class="shelf">' + r.fits.list.map(stTile).join('') + '</div>' + (!r.fits.page ? '' : '<p class="hint pad stuse">' + (r.fits.n > r.fits.list.length ? '<a class="u" href="' + esc(stUrl('pms', { group: x.handle })) + '">' + Hx('SaySeeAll1hy0', "See all {}", n(r.fits.n)) + '</a>. ' : '') + Hx('SayAsItsMakerSaysAndOthersSayOfIt4mqz', "As its maker says, and others say of it: {}", stPageOf(r.fits.page)) + '</p>'), r.fits.n);      // (the connectors it works together with, as their makers say)
    const whole = !!(r.agent && r.agent.guides);      // (of an agent, its goals, its rules, its skills and its loops stand in one tree: agApp)
    if (loops.length && !whole) sec(esc(menuSay('AppsTabs', 'loops')), skLines(skSortLoops(loops)), loops.length);
    if (goals.length && !whole) sec(esc(menuSay('AppsTabs', 'goals')), skLines(goals, true), goals.length);
    if (!whole) sec(esc(menuSay('AppsTabs', 'skills')), skOfApp(r, start), many - loops.length); if (after) after();
    if (r.agents && r.agents.length && !does('agent')) sec(Hx('SayAgentsThatWorkWithIt', "{Agents} that work with it"), stAgents(r.agents.map((a, i) => ({ ...a, about: a.says, does: ['agent'], more: i >= 8 }))) + showAll(r.agents.length, 8), r.agents.length);
    if (r.updates) sec(Hx('SayWhatChangedInIt', "What changed in it"), '<ul class="apxu">' + r.updates.map((u, i) => '<li' + (i < 5 ? '' : ' hidden') + '><a href="/' + esc(u.hashtag) + '">' + esc(u.title) + '</a><time class="dim" datetime="' + esc(u.at) + '" title="' + esc(new Date(u.at).toLocaleString()) + '">' + esc(new Date(u.at).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })) + '</time></li>').join('') + '</ul>'
      + showAll(r.updates.length, 5));
    sec(Hx('SayDetails', "Details"), stFacts(r));
    ready = () => { for (const f of start) f(); stBehind(); };
    const at = r.group ? '<a href="' + esc(stUrl(stLinks(x) ? 'pms' : does('agent') ? 'customagents' : 'views', { group: r.group.handle })) + '">' + esc(r.group.name) + '</a>' : x.does.map(d => '<a href="' + esc(stUrl(ST[d], {})) + '">' + esc(stOne(d)) + '</a>').join('');
    return appHead('apps') + '<article class="apx"><header class="apxh"><span class="appic">' + stPic(x) + '</span><div><h1>' + esc(stName(x)) + '</h1><p class="apxc">' + at + (many ? '<span>' + stMany(many) + (!loops.length ? '' : ', ' + (loops.length < many ? (loops.length === 1 ? Hx('SayOneOfThemALoop7637', "one of them {a loop}") : Hx('SayOfThemLoops3guq', "{} of them {loops}", n(loops.length))) : many === 1 ? Hx('SayALoop81it', "{a loop}") : Hx('SayAllOfThemLoops643u', "all of them {loops}"))) + '</span>' : '') + '</p></div>'
      + (go.length ? '<p class="apxgo">' + go.join('') + '</p>' : '') + '</header>' + (x.about ? '<div class="apxa">' + rich(x.about, []).html + '</div>' : '') + parts.join('') + '</article>';
  }
  // What is typed is looked for at once among what is here, and a moment later among all the skills there are
  document.addEventListener('input', e => { if (e.target.id !== 'appq') return; st.q = e.target.value; st.shown = 0; stDraw(); clearTimeout(st.wait); st.wait = setTimeout(() => { if ($('stbody')) skLook(); }, 220); });
  document.addEventListener('change', e => { const pick = e.target.closest && e.target.closest('[data-stpick]'); if (!pick) return; st[pick.dataset.stpick] = pick.value; st.shown = 0; pick.blur(); history.replaceState(history.state, '', stUrl(st.part, st)); stDraw(); skLook(); });
  document.addEventListener('keydown', e => {                // Enter opens the first that fits, Escape empties the box
    if (e.target.id !== 'appq') return;
    if (e.key === 'Enter') { const first = st.q.trim() && document.querySelector('#stbody a.app, #stbody a.stla'); if (first) { e.preventDefault(); first.click(); } }
    else if (e.key === 'Escape' && e.target.value) { e.preventDefault(); e.target.value = st.q = ''; st.shown = 0; stDraw(); }
  });
  // what is known here of an app, a connector or an agent stands in the card that opens over it before Mench is asked for the rest (page/glance.js)
  glKnow.push(key => { const x = key[0] === '@' && appShelf.get(key.slice(1)); return x ? { entity: x.handle, name: stName(x), cover: x.cover, bio: x.about, groups: [] } : null; });
  document.addEventListener('click', e => {
    const all = e.target.closest('[data-apxu]'); if (all) { const box = all.closest('.apxs'); all.closest('p').remove(); box.querySelectorAll('li[hidden]').forEach((li, i) => { li.hidden = false; if (!i) li.querySelector('a').focus({ preventScroll: true }); }); return; }      // (every update of an app, and every agent that works with it)
    const add = e.target.closest('[data-stadd]'); if (add) { e.preventDefault(); return stAdds[add.dataset.stadd]()[1](); }
    const more = e.target.closest('[data-stmore]'), tab = e.target.closest('#main .apptabs a[data-keep], #stbody a[data-sttab]');
    if (more) { stGoOn(more); return; }
    if (e.target.closest('[data-stagain]')) { stAnew(); return; }
    if (tab && $('stbody')) st.holds = !tab.hasAttribute('aria-current');      // (the tab that is open, pressed again, begins anew)
  }, true);
  document.addEventListener('click', e => { if (e.target.closest('#stbody a')) stKeep(); }, true);
  // a picture that does not load (a maker's icon is fetched from the maker's own address): its first letter stands in, as for an app with no picture; and in the head of a window, a sign
  document.addEventListener('error', e => { const t = e.target, at = t && t.tagName === 'IMG' && t.classList.contains('cvi') ? t.closest('.app, .apxh, .dlg h2') : null; if (!at) return; const b = at.querySelector('b, h1'); t.outerHTML = at.matches('h2') ? icon('link') : avatar({ cover: '', name: b ? b.textContent : '' }); }, true);
  /* ---------- an app that works on an intent or an entity asks for it first ----------
     Mench says what each app takes (@AppInputs): an entity, an intent, both, or either. Opening such an app from its square
     opens this window: one search box for each thing it takes, and the app opens once each has been chosen. */
  let appShelf = new Map(), ain = { turn: 0, got: {} };
  function appEnter(x) {
    const p = ain.got.intent ? ain.got.intent.hashtag : '', u = ain.got.entity ? ain.got.entity.handle : '';
    const to = String(x.open).replace('{intent}', plainly(p)).replace('{entity}', plainly(u)).replace(/\{(Followers|Followings)\}/, (m, k) => encodeURIComponent(H(k)));
    const d = $('dlg'); if (d && d.open) d.close();
    if (to.startsWith('map:')) return late('treeMap', p, { name: x.name, cover: x.cover });
    if (to.startsWith('ask:')) return composer({ reply: p, text: '@' + x.handle + ' ' });
    // the windows that write an intent or an entity are apps: each opens as its window, over the page
    if (to === 'new:intent') return composer();
    if (to === 'new:entity') return late('newEntity', null);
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
    const entities = k === 'intent' ? [] : ((r && r.entities) || []).slice(0, nameMany()), intents = k === 'entity' ? [] : ((r && r.intents) || []).slice(0, nameMany());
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
     The server says what the app is called and shows (apps/7763693.sharecard.js, /manifest.webmanifest). A browser that can install it
     says so by an event, kept here until somebody presses Install. An iPhone and an iPad say nothing and do it from their
     Share menu, so there the line says how. It is one line at the top of Marketplace, and there is none where the site
     is open as an app already. */
  let installAsk = null;
  const installLine = () => asAnApp() ? '' : installAsk ? icon('mobile-screen') + '<span>' + Hx('SayKeepOnThisDeviceAsAnApp1wiv', "Keep {} on this device as an app.", esc(SITE.name)) + '</span><button type="button" class="btn" data-install>' + Hx('SayInstall', "Install") + '</button>'
    : onApple() ? icon('mobile-screen') + '<span>' + Mx('SayKeepOnThisDeviceAsAnAppPressShareThenAddToHo5pos', "Keep {} on this device as an app: press <b>Share</b>, then <b>Add to Home Screen</b>.", esc(SITE.name)) + '</span>' : '';
  const installBox = () => '<div class="instl" id="instl"' + (installLine() ? '' : ' hidden') + '>' + installLine() + '</div>';
  const installDraw = () => { const b = $('instl'); if (b) { b.innerHTML = installLine(); b.hidden = !b.innerHTML; } };
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); installAsk = e; installDraw(); });
  addEventListener('appinstalled', () => { installAsk = null; installDraw(); });
  document.addEventListener('click', async e => { if (!installAsk || !e.target.closest('[data-install]')) return; const ask = installAsk; installAsk = null; try { await ask.prompt(); await ask.userChoice; } catch (x) { /* the browser no longer offers it */ } installDraw(); });
