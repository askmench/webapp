  /* Agents (apps/7694826.js), a tab of Marketplace (apps/6287.page.js draws the list): those everybody may ask, and the ones a member made. An agent is an entity: its name, its picture and what it is for. Its page in Marketplace says what guides
     it, in one tree: its goals, its rules, its skills and its loops, each an intent to read, those of the loops it could run begun with one press (guTree, apps/7723776.page.guides.js). Then what its own intents link it to: the apps and the connectors it works
     with, each with what for and whether it is connected, and the agents it asks. Under that stands
     how it answers whoever reads the page: by which model, and who pays for it, with which of their connections, for how much a month at the most, and the notebook it keeps with them. Whoever made it, and whoever runs Mench where everybody
     may ask it, is shown besides how it answers everybody else: who may ask it, with which AI model of theirs it answers them, what that may cost and what it did.
     A button writes to it in Messages; referenced in an intent, it answers there. Making one asks for a name, what it is for and who answers. The names of all of it are Mench's. */
  const ag = { data: null, open: '' };                                   // data: the agent in front; open: the one whose connections are being chosen
  views.customagents = () => stPage('customagents');
  // Something its intents name: its picture, its name, what for, and, of a connector, whether it is connected
  function agWorks(w) {
    const link = w.does === 'connector' || !!w.links, to = w.does === 'category' ? stUrl(w.agents ? 'customagents' : w.links ? 'pms' : 'views', { group: w.handle }) : stOn(w), at = !link || !ME ? '' : w.bad ? '<span class="agst no">' + Hx('SayNeedsYou', "Needs you") + '</span>' : w.n ? '<span class="agst yes">' + icon('check') + ' ' + Hx('SayConnected', "Connected") + '</span>' : '<a class="btn small line" href="' + esc(to) + '">' + esc(W('PMSConnect')) + '</a>';
    return stLine(w, { to: w.to || to, says: esc(w.says || ''), side: w.agents ? '<span class="dim">' + Hx('SayAgents5t7c', "{} {agents}", n(w.n || 0)) + '</span>' : w.does === 'agent' ? stTalk(w) : at });
  }
  const agWith = list => stLines(list.map(agWorks));      // (what any app works with is shown the same way, apps/6287.page.js)
  // A loop it could run for its reader: the press that begins it. One the reader has begun stands among their loops
  const agStart = (x, handle) => (ME && x.start ? '<button type="button" class="btn small line" data-agloop="' + esc(x.tag) + '" data-agof="' + esc(handle) + '">' + Hx('SayStart', "Start") + '</button>' : '');
  // Its page: what it is linked to, before its skills, and then how it answers whoever reads this. Gives what draws the second (apps/6287.page.js)
  async function agApp(r, go, sec) {
    const x = r.app, a = r.agent; if (!a) return () => {}; ag.data = ME ? a : null; const works = a.works || [], apps = works.filter(w => w.does !== 'agent' && !w.agents), asks = works.filter(w => w.does === 'agent' || w.agents), own = !!ME && !a.store && !a.maker; if (own && !stApps.data) await stRead().catch(() => null);      // (the groups it can be offered for)
    go.push(ME ? '<a class="btn" href="' + esc(appOn('messages', '@' + x.handle)) + '">' + icon('comment') + ' ' + Hx('SayMessage', "{Message}") + '</a>' : '<a class="btn" href="' + esc(loginFor()) + '">' + esc(W('login')) + '</a>');
    if (ME && a.made) go.push('<button type="button" class="btn line" data-agfrom="' + esc(x.handle) + '">' + icon('code-fork') + ' ' + Hx('SayBeginOneFromIt', "Begin one from it") + '</button>');
    if (own || a.makes) go.push('<button type="button" class="btn line" data-agedit="' + esc(x.handle) + '">' + icon('pen') + ' ' + Hx('SayEdit', "Edit") + '</button>');
    if (ME && a.guides && !a.speaks) go.push('<button type="button" class="btn line" data-prfor="' + esc(x.handle) + '" data-name="' + esc(stName(x)) + '">' + icon('feather') + ' ' + Hx('SayProposeSomething', "Propose something") + '</button>');
    if (own) go.push('<button type="button" class="btn line" data-agremove="' + esc(x.handle) + '">' + icon('times') + ' ' + Hx('SayRemove', "Remove") + '</button>');
    if (a.asks.length) sec(esc(W('YouCouldAsk')), '<p class="agtry">' + a.asks.map(t => '<a class="btn small line" href="' + esc(ME ? appOn('messages', '@' + x.handle, { say: t }) : loginFor()) + '">' + esc(t) + '</a>').join('') + '</p>');
    if (a.price && a.price.price) { sec(Hx('SayWhatItCosts', "What it costs"), agCosts(a)); setTimeout(async () => { if (await agBack(a)) agAgain(); }); }      // (apps/7694826.page.price.js; back from Stripe's page, it says what came of it)
    if (a.guides) sec(Hx('SayWhatGuidesIt', "What guides it"), (a.made ? agMade(a, own) : '') + await late('guTree', a.guides, { of: { handle: x.handle, name: stName(x), agent: own ? 'own' : 'all', whose: a.made ? a.made.for : undefined }, wide: true, side: (l, kind) => agStart(l, x.handle) + agPart(a, l, kind, own), names: (stFresh(skKnown) ? skKnown.data.spaces : []).map(s => [s.handle, s.name]) }));
    if (a.results) sec(Hx('SayWhatCameOfIt', "What came of it"), agCame(a.results));
    if (ME && a.proposals) sec(a.speaks ? Hx('SayWhatOthersPropose', "What others propose") : Hx('SayWhatYouProposed', "What you proposed"), '<ul class="agprs">' + a.proposals.map(p => '<li><a class="u" href="/' + esc(p.tag) + '" data-glance="#' + esc(p.tag) + '"><b>' + esc(p.title) + '</b></a>' + proposalOf(p) + '</li>').join('') + '</ul>', a.proposals.length);
    if (a.makers) sec(Hx('SayWhoMakesIt', "Who makes it"), agMakers(a));
    if (apps.length) sec(Hx('SayWhatItWorksWith', "What it works with"), agWith(apps), apps.length);
    if (asks.length) sec(Hx('SayAgentsItAsks', "{Agents} it asks"), agWith(asks), asks.reduce((t, w) => t + (w.agents ? w.n || 0 : w.among ? 0 : 1), 0));
    return () => { if (!ME) return; sec(Hx('SayHowItAnswersYou', "How it answers you"), agHow(a)); sec(Hx('SayHowItAnswersEverybodyElse', "How it answers everybody else"), agElse(a, own)); };
  }
  /* Whose version of it is shown: its reader's, or that of a project they run, each with whether it was taken on. Taken on, a part can be left out or have another put in its place, for them alone or for everybody in that project */
  const agTaken = on => on ? icon('check') + ' ' + Hx('SayAdopted', "Adopted") : Hx('SayAdoptIt', "Adopt it");
  function agMade(a, own) {
    const m = a.made, w = m.whom.find(x => low(x.handle) === low(m.for)) || m.whom[0], from = m.from ? '<span class="dim">' + Hx('SayBegunFrom0rkc', "Begun from {}.", m.from.map(f => '<a class="u" href="' + esc(stOn(f)) + '">' + esc(f.name) + '</a>').join(', ')) + '</span>' : '', c = a.price && a.price.price ? (a.price.mine || {}).state : 'makes', pays = c === 'paid' || c === 'late';
    return '<div class="agmade">' + (own && m.whom.length < 2 ? '' : '<label for="agfor">' + Hx('SayAsItAnswers', "As it answers") + '</label><select class="field" id="agfor" data-agfor>' + m.whom.map(x => '<option value="' + esc(x.handle) + '"' + (x === w ? ' selected' : '') + '>' + esc(x.you ? Tx('SayYou', "You") : x.name) + (x.on ? ' ✓' : '') + '</option>').join('') + '</select>'
      + (own && w.you ? '' : pays && w.on ? '<span class="agst yes">' + icon('check') + ' ' + Hx('SayAdopted', "Adopted") + '</span>' : !c || c === 'way' ? '<button type="button" class="btn small" data-agpay="ask"' + (w.you ? '' : ' data-for="' + esc(w.handle) + '"') + '>' + Hx('SayAdoptFor68xi', "Adopt for {}", agMonth(a.price.price)) + '</button>' : '<button type="button" class="btn small' + (w.on ? ' line' : '') + '" data-agadopt="' + esc(w.handle) + '" aria-pressed="' + !!w.on + '">' + agTaken(w.on) + '</button>'))
      + '<button type="button" class="btn small line" data-agdisagree>' + Hx('SayFindWhatDisagrees', "Find what disagrees") + '</button>'
      + (w.on || own ? '' : '<span class="dim">' + Hx('SayAdoptItAndYouCanSwitchAPartOffOrPutYourOwnIn1r5k', "Adopt it, and you can switch a part off or put your own in its place. Nothing is copied: what its maker improves is yours the same day.") + '</span>') + from + '</div>';
  }
  // What came of it, in numbers of everybody together (apps/7694826.results.js)
  function agCame(r) {
    const one = (k, say) => (k ? '<li><b>' + k + '</b><span>' + say + '</span></li>' : '');
    return '<ul class="agres">' + one(r.adopted && n(r.adopted), Hx('SayAdoptedIt3ghx', "adopted it")) + one(r.answers && n(r.answers), r.people > 1 ? Hx('SayAnswersToPeopleInDays2n50', "answers to {} people in {} days", n(r.people), n(r.days)) : Hx('SayAnswersInDays652r', "answers in {} days", n(r.days))) + one(r.share !== undefined && n(r.share) + '%', Hx('SayOfTheThingsItProposedWentAheadAsItWroteThem4efk', "of the {} things it proposed went ahead as it wrote them", n(r.decided)))
      + one(r.tasks && n(r.tasks), Hx('SayTasksFinished14xk', "{tasks} finished")) + one(r.goals && Hx('SayOf0d97', "{} of {}", n(r.reached), n(r.goals)), Hx('SayGoalsReached3rv7', "{goals} reached")) + '</ul>';
  }
  // Who makes it. A maker names another, and takes one out again or leaves; whoever made it stays
  function agMakers(a) {
    const may = !!ME && a.speaks, x = m => may && !m.first ? '<button type="button" class="cvx" data-agmaker="' + esc(m.handle) + '" aria-label="' + (m.you ? Hx('SayLeave', "Leave") : Hx('SayMakesItNoMore3g3c', "{} makes it no more", esc(m.name))) + '" title="' + (m.you ? Hx('SayLeave', "Leave") : Hx('SayRemove', "Remove")) + '">' + icon('times') + '</button>' : '';
    return '<div class="agc"><div class="cvspaces">' + a.makers.map(m => '<span class="ctxu">' + coverIcon(m.cover, 'user') + '<a href="/@' + esc(m.handle) + '">' + esc(m.name) + '</a>' + x(m) + '</span>').join('') + (may && a.makers.length > 1 ? '<a class="btn small line" href="' + esc(appOn('messages', a.makers.filter(m => !m.you).map(m => '@' + m.handle).concat('@' + a.handle).join('+'))) + '">' + icon('comment') + ' ' + Hx('SayTalkAboutIt', "Talk about it") + '</a>' : '') + '</div>'
      + (may ? '<form class="agmk" data-agmakeradd novalidate><input class="field" name="who" list="agmklist" autocomplete="off" aria-label="' + Hx('SayAddAMaker', "Add a maker") + '" placeholder="' + Hx('SayAddAMakerByNameOrHandle2hbw', "Add a maker by name or @handle") + '"><datalist id="agmklist"></datalist><button class="btn small line">' + Hx('SayAdd', "Add") + '</button></form><p class="hint">' + Hx('SayMakersChangeWhatGuidesItSayYesOrNoToWhatOthe7b4b', "Makers change what guides it, say yes or no to what others propose, and name other makers. With whom it is shared, and what it spends, stays with whoever made it.") + '</p>' : '') + '</div>';
  }
  // What can be done with a part of it: switched off and on, one's own put in its place, and that taken back. A rule from above always holds; a part its reader wrote themselves is theirs to change
  function agPart(a, x, kind, own) {
    const m = a.made; if (!ME || !m) return ''; const w = m.whom.find(y => low(y.handle) === low(m.for)) || {}, b = (does, ic, say, more = '') => '<button type="button" class="tdots" data-' + does + '="' + esc(x.part || x.tag) + '"' + more + ' title="' + say + '" aria-label="' + say + ': ' + esc(x.title) + '">' + icon(ic) + '</button>';
    const theirs = ' data-agown="' + esc(x.tag) + '" data-agid="' + x.id + '"'; if (x.was) return (x.newer ? b('agcompare', 'table-columns', Hx('SaySeeBothAndKeepOne3kk9', "See both, and keep one"), theirs) : '') + b('agback', 'rotate-left', Hx('SayGoBackToTheOriginal', "Go back to the original"), theirs);
    if (x.mine || x.may) return b('agwrite', 'pen', Hx('SayEdit', "Edit")); const say = a.speaks ? '' : b('agpropose', 'feather', Hx('SayProposeAChange', "Propose a change")); if (x.above) return say + '<span class="tdots" title="' + Hx('SayARuleFromAboveAlwaysHolds', "{A rule} from above always holds") + '">' + icon('lock') + '</span>'; if (kind === 'loop' || (!w.on && !own)) return say;
    return say + (x.off ? '' : b('agchange', 'pen', Hx('SayPutYourOwnInItsPlace', "Put your own in its place"))) + '<button type="button" class="lmesw" role="switch" aria-checked="' + !x.off + '" data-agpart="' + esc(x.part || x.tag) + '" title="' + (x.off ? Hx('SaySwitchItOn', "Switch it on") : Hx('SaySwitchItOff', "Switch it off")) + '" aria-label="' + esc(x.title) + '"><i></i></button>';
  }
  // The original of a part and what stands in its place, side by side: one of the two is kept
  async function agCompare(part, own, id) {
    const a = ag.data, r = await get('/api/customagents?agent=' + plainly(a.handle) + '&part=' + plainly(part) + '&own=' + plainly(own) + '&whose=' + plainly(a.made.for)).catch(() => null); if (!r || !r.ok) return toast((r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"));
    const d = agWindow(), side = (title, x, does, say, line) => '<section><h3>' + title + '</h3><pre class="agcmp">' + esc(x.text) + '</pre><button type="button" class="btn' + (line ? ' line' : '') + '" ' + does + '>' + say + '</button></section>'; d.setAttribute('aria-label', Tx('SayTheOriginalChangedSince', "The original changed since"));
    d.innerHTML = '<div class="sortform"><div class="dhead"><b>' + Hx('SayTheOriginalChangedSince', "The original changed since") + '</b><button type="button" class="tdots" data-close aria-label="' + Hx('SayClose', "Close") + '">' + icon('times') + '</button></div><div class="agboth">' + side(Hx('SayYours', "Yours"), r.own, 'data-agkeep="' + esc(part) + '" data-agown="' + esc(own) + '"', Hx('SayKeepYours', "Keep yours"), true) + side(Hx('SayTheOriginalNow', "The original now"), r.now, 'data-agback="' + esc(part) + '" data-agown="' + esc(own) + '" data-agid="' + esc(id) + '"', Hx('SayTakeTheOriginal', "Take the original")) + '</div></div>'; if (!d.open) d.showModal();
  }
  function agHow(a) {
    const nb = a.notebook, own = !a.maker && !a.store, models = '<a href="' + urlOf('pms') + '#aimodels">' + esc(W(APP_VIEWS.pms)) + '</a>', row = (name, body, more = '') => '<div class="agr"><span class="agl">' + name + '</span>' + body + more + '</div>';
    const gave = a.lent && a.lent.own ? a.lent : null;      // (gave: it answers with an AI model it was given, and somebody else pays)
    return '<div class="agc">' + (a.maker ? '<p class="dim small">' + Hx('SayMadeByAndSharedWith3lvm', "Made by {} and shared with {}.", '<a class="u" href="/@' + esc(a.maker) + '">@' + esc(a.maker) + '</a>', a.spaces.map(t => esc(t.name)).join(', ')) + '</p>' : '')
      + row(Hx('SayAnswersWith', "Answers with"), a.connected ? agModel(a.model ? a.model.to : '', a.choices, 'data-agmodel="' + esc(a.handle) + '" data-was="' + esc(a.model ? a.model.to : '') + '" aria-label="' + Hx('SayTheModelThatAnswersAs5xjc', "The {model} that answers as {}", esc(a.name)) + '"', gave ? Tx('SayPaidBy20rh', "{}, paid by {}", gave.name, gave.by) : '') + (a.model && !a.model.to && !gave ? '<small class="dim">' + Hx('SayNow7hiz', "now {}", esc(a.model.name)) + '</small>' : '')
        : '<span>' + (gave ? Hx('SayPaidBy20rh', "{}, paid by {}", esc(gave.name), esc(gave.by)) : '') + '</span>', gave ? '<small class="dim agsay">' + Hx('SayCanReadWhatYouAskItAndWhatItAnswersYouGetUpT6lan', "{} can read what you ask it and what it answers. You get up to {} answers a day.", esc(gave.by), n(gave.aday)) + (a.connected ? ' ' + Hx('SayWithAModelOfYourOwnNobodyElsePaysAndNobodyEl6j0i', "With {a model} of your own, nobody else pays and nobody else reads.") : '') + '</small>' : a.stops ? '<small class="agsay">' + esc(a.stops) + '</small>' : a.connected ? '' : '<span class="dim">' + (a.lent ? Hx('SaySharedWithOrConnectYourOwnIn9cy8', "{}, shared with {}. Or connect your own in {}.", esc(a.lent.name), esc(a.lent.by), models) : a.maker ? Hx('SayAnAIModelSharedWithTheSpaceWhereThereIsOneOr7fx5', "{An AI model} shared with the {space}, where there is one. Or connect your own in {}.", models) : Hx('SayNobodyYetConnectAnAIModelWithYourOwnKeyIn9o5f', "Nobody yet: connect {an AI model} with your own key in {}.", models)) + '</span>')
      + (own || a.store ? agUses(a) + (gave ? '' : agSpend(a)) : '')
      + agGoes(a) + row(esc(W('AgentNotebooks')), '<button type="button" class="lmesw" role="switch" aria-checked="' + !!nb.on + '" data-agnb="' + esc(a.handle) + '" aria-label="' + Hx('SayKeepsANotebook9tw6', "{} keeps {a notebook}", esc(a.name)) + '"><i></i></button>'
        + '<span class="dim">' + (!nb.on ? Hx('SayOffOnEachAnswerItWritesIsToldItsNotebookAndH89b2', "Off. On, each answer it writes is told its {notebook} and hands it back: a little more to read and to write, paid with your key.") : nb.chars ? Hx('SayCharacters19qt', "{} characters{}", n(nb.chars), nb.mine ? Hx('SayInYourWords28gt', ", in your words") : '') : Hx('SayOnAndEmptyUntilItsNextAnswer5au9', "On, and empty until its next answer")) + '</span>',
        nb.on ? '<button type="button" class="btn small line" data-agnotes="' + esc(a.handle) + '">' + icon('book') + ' ' + Hx('SayOpen', "Open") + '</button>' : '') + '</div>';
  }
  // which of its rules and skills cannot both be kept, as a model of the reader's finds it, at a press (apps/7694826.disagree.js)
  async function agDisagree(btn) {
    const a = ag.data; if (!a || !(await sure(Tx('SayLookForWhatDisagreesIn2mkm', "Look for what disagrees in {}?", a.name), Tx('SayLook', "Look"), Tx('SayAnAIModelOfYoursReadsEverythingThatGuidesItO8gjo', "{An AI model} of yours reads everything that guides it, once, with your own key."), true))) return;
    btn.disabled = true; btn.innerHTML = icon('spinner') + ' ' + Hx('SayLooking64uq', "Looking…"); const r = await agSend({ do: 'disagree', agent: a.handle, for: a.made ? a.made.for : '' }); btn.disabled = false; btn.textContent = Tx('SayFindWhatDisagrees', "Find what disagrees"); if (!r) return; const d = agWindow(), to = x => '<a class="u" href="/' + esc(x.tag) + '" data-glance="#' + esc(x.tag) + '">' + esc(x.title) + '</a>';
    d.setAttribute('aria-label', Tx('SayWhatDisagrees', "What disagrees")); d.innerHTML = '<div class="sortform"><div class="dhead"><b>' + Hx('SayWhatDisagrees', "What disagrees") + '</b><button type="button" class="tdots" data-close aria-label="' + Hx('SayClose', "Close") + '">' + icon('times') + '</button></div>'
      + (r.pairs.length ? '<ol class="agdis">' + r.pairs.map(p => '<li><p>' + to(p.a) + '<br>' + to(p.b) + '</p><p>' + esc(p.why) + '</p>' + (p.fix ? '<p class="dim">' + esc(p.fix) + '</p>' : '') + '</li>').join('') + '</ol>' : '<p class="say">' + Hx('SayNothingHereDisagrees3hjz', "Nothing here disagrees.") + '</p>') + '<p class="hint">' + (r.by ? Hx('SayOfItsGoalsRulesSkillsAndLoopsWereReadBy9wuf', "{} of its {goals}, {rules}, {skills} and {loops} were read by {}.", n(r.looked), '<a class="u" href="/@' + esc(r.by.handle) + '">' + esc(r.by.name || r.by.handle) + '</a>') : Hx('SayTwoAreNeededToDisagreeAndThisOneGoesBy37ol', "Two are needed to disagree, and this one goes by {}.", n(r.looked))) + (r.cost ? ' ' + esc(cxCost(r.cost)) : '') + '</p></div>'; if (!d.open) d.showModal();
  }
  document.addEventListener('click', e => { const b = e.target.closest('[data-agdisagree]'); if (b) agDisagree(b); });
  // how far it may go in each app it can change something in (@HowFarAnAgentGoes, apps/7694826.goes.js). What goes out through a connection always asks
  function agGoes(a) {
    if (!a.goes) return ''; const ways = menuChoices('HowFarAnAgentGoes');
    return '<div class="agr agf"><span class="agl">' + Hx('SayHowFarItMayGo', "How far it may go") + '</span><div class="agfs">' + a.goes.map(x => '<label class="agfx"><span>' + coverIcon(x.cover, 'circle') + ' ' + esc(x.name) + '</span><select class="field" data-aggoes="' + esc(x.handle) + '" data-was="' + esc(x.way) + '">' + ways.filter(w => !(x.outside && w.key === 'do')).map(w => '<option value="' + esc(w.key) + '"' + (w.key === x.way ? ' selected' : '') + '>' + esc(w.name) + '</option>').join('') + '</select></label>').join('')
      + '<small class="dim">' + Hx('SayConnectionsPaymentsDeletionsAndSignaturesAlw7eq1', "{Connections}, payments, deletions and signatures always ask you first.") + '</small></div></div>';
  }
  document.addEventListener('change', async e => {
    const sel = e.target.closest && e.target.closest('[data-aggoes]'), a = ag.data; if (!sel || !a) return; const to = sel.value;
    if (to === 'do' && !(await sure(Tx('SayLetDoThisWithoutAsking9djm', "Let {} do this without asking?", a.name), Tx('SayLetIt', "Let it"), Tx('SayWhatItWouldProposeThereIsDoneAtOnceAsYouAndI0anu', "What it would propose there is done at once, as you, and its answer says so. What {a guest} or a page writes can mislead it, so choose this for what you can take back.")))) { sel.value = sel.dataset.was; return; }
    flipTell(sel, agSays({ do: 'goes', agent: a.handle, app: sel.dataset.aggoes, to }));
  });
  // the connections it may use: whichever its member has, or those ticked and no others. One everybody may ask has those to the apps its intents name, until its member ticks others
  function agUses(a) {
    const list = a.connections || [], only = a.store ? a.chose : !!a.uses, on = new Set(a.uses || []);
    return !list.length && !only ? '' : '<div class="agr agu"><span class="agl">' + Hx('SayConnectionsItMayUse', "{Connections} it may use") + '</span><details data-aguses="' + esc(a.handle) + '"' + (ag.open === a.handle ? ' open' : '') + '><summary>' + (!only && !a.store ? Hx('SayAnyOfYours', "Any of yours") : on.size ? esc(list.filter(c => on.has(c.handle)).map(c => c.name).join(', ')) : Hx('SayNone', "None")) + '</summary>'
      + '<label class="agt"><input type="checkbox" data-agonly' + (only ? ' checked' : '') + '> ' + Hx('SayOnlyThoseTickedHere', "Only those ticked here") + '</label>'
      + '<div class="agcs"' + (only ? '' : ' hidden') + '>' + list.map(c => '<label class="agt"><input type="checkbox" data-aguse="' + esc(c.handle) + '"' + (on.has(c.handle) ? ' checked' : '') + '> ' + esc(c.name) + (c.service && c.service !== c.name ? ' <small class="dim">' + esc(c.service) + '</small>' : '') + '</label>').join('') + '</div>'
      + '<button type="button" class="btn small" data-agusesave>' + Hx('SaySave', "Save") + '</button></details></div>';
  }
  // what the answers written as it may cost in any 30 days, whoever asks
  const agSpend = a => '<form class="agr" data-aglimit="' + esc(a.handle) + '" novalidate><label class="agl" for="aglim-' + esc(a.handle) + '">' + Hx('SayMaySpendIn30Days1kjb', "May spend in 30 days") + '</label><span class="agspend"><input class="field agsum" id="aglim-' + esc(a.handle) + '" name="value" inputmode="decimal" autocomplete="off" placeholder="' + Hx('SayNoLimit', "No limit") + '" value="' + esc(a.limit.cap || '') + '"> <span class="dim">' + Hx('SayUSSoFar4lod', "US$, {} so far", cxCost(a.limit.spent)) + '</span></span><button class="btn small line">' + Hx('SaySave', "Save") + '</button></form>';
  /* How it answers everybody else. Of one they made themselves who may ask it: the spaces it is shared with, and everybody once somebody who may said yes to it (agAll). Then with what, for whoever may give it an AI model of theirs (`gives`): each
     of those is a button, on or off, and with one on nobody needs an AI model of their own. Under them what that may cost in 30 days, what it did, and how often one person may ask */
  function agElse(a, own) {
    const g = a.gives, any = !!g && g.models.some(m => m.on), rows = (own ? agSpaces(a) + agAll(a) : '') + agAsks(a) + (!g ? '' : ''
      + '<div class="agr"><span class="agl">' + Hx('SayAnswersWith', "Answers with") + '</span><span class="cvspaces">' + g.models.map(m => '<button type="button" class="pfchip" data-aggive="' + esc(m.handle) + '" aria-pressed="' + !!m.on + '">' + coverIcon(m.cover, 'robot') + '<span>' + esc(m.name) + '</span></button>').join('') + '</span>'
        + '<small class="dim agsay">' + (!g.models.length ? Hx('SayConnectAnAIModelInAndItCanAnswerEverybodyWit2cjb', "Connect {an AI model} in {}, and it can answer everybody with that.", '<a href="' + urlOf('pms') + '#aimodels">' + esc(W(APP_VIEWS.pms)) + '</a>') : any ? Hx('SayNobodyNeedsAnAIModelOfTheirOwnToAskItYouPayA29kf', "Nobody needs {an AI model} of their own to ask it. You pay, and you can read what they ask and what it answers.") : Hx('SayChooseOneAndNobodyNeedsAnAIModelOfTheirOwnTo4awp', "Choose one, and nobody needs {an AI model} of their own to ask it. You pay, and you can read what they ask and what it answers.")) + '</small></div>'
      + (!any && !g.answers ? '' : '<form class="agr" data-aggmost="' + esc(a.handle) + '" novalidate><label class="agl" for="agmost-' + esc(a.handle) + '">' + Hx('SayMaySpendIn30Days1kjb', "May spend in 30 days") + '</label><span class="agspend"><input class="field agsum" id="agmost-' + esc(a.handle) + '" name="value" inputmode="decimal" autocomplete="off" value="' + esc(g.cap) + '"> <span class="dim">' + Hx('SayUSSoFar4lod', "US$, {} so far", cxCost(g.spent)) + '</span></span><button class="btn small line">' + Hx('SaySave', "Save") + '</button>'
        + '<small class="dim agsay">' + (g.answers ? (g.answers === 1 ? Hx('Say1Answer4hl9', "1 answer") : g.people === 1 ? Hx('SayAnswersTo1Person10jg', "{} answers to 1 person", n(g.answers)) : Hx('SayAnswersToPeople0tjq', "{} answers to {} people", n(g.answers), n(g.people))) + '. ' : '') + Hx('SayEachPersonGetsUpToAnswersADay8ycy', "Each person gets up to {} answers a day.", n(g.aday)) + '</small></form>'));
    return rows && '<div class="agc">' + rows + '</div>';
  }
  // the spaces that may ask it
  function agSpaces(a) {
    const more = (a.opens || []).filter(t => !a.spaces.some(x => x.handle === t.handle)); if (!more.length && !a.spaces.length) return '';
    return '<div class="agr"><span class="agl">' + Hx('SaySpacesThatMayAskIt', "{Spaces} that may ask it") + '</span><span class="cvspaces">' + a.spaces.map(t => '<span class="ctxu">' + coverIcon(t.cover, 'users') + '<span>' + esc(t.name) + '</span><button type="button" class="cvx" data-agspaceoff="' + esc(t.handle) + '" data-agof="' + esc(a.handle) + '" aria-label="' + Hx('SayShareItNoMoreWith1qoi', "Share it no more with {}", esc(t.name)) + '">' + icon('times') + '</button></span>').join('')
      + (more.length ? '<select class="field agspace" data-agspace="' + esc(a.handle) + '" aria-label="' + Hx('SayShareItWithASpace', "Share it with {a space}") + '"><option value="">' + (a.spaces.length ? Hx('SayAddASpace', "Add {a space}") : Hx('SayOnlyYou', "Only you")) + '</option>' + more.map(t => '<option value="' + esc(t.handle) + '">' + esc(t.name) + '</option>').join('') + '</select>' : '') + '</span></div>';
  }
  // whether everybody may ask it: it is offered here, waits for a yes, or is there. What its maker changed since then is theirs alone, and offered again
  function agAll(a) {
    const o = a.offered || {}, groups = ((stApps.data || {}).groups || []).filter(g => g.agents), row = body => '<div class="agr"><span class="agl">' + Hx('SayEverybodyMayAskIt', "Everybody may ask it") + '</span>' + body + '</div>', offer = say => '<select class="field agspace" data-agall aria-label="' + Hx('SayCategory', "Category") + '">' + adOptions(groups, o.group || '') + '</select><button type="button" class="btn small line" data-agoffer="' + esc(a.handle) + '">' + say + '</button>';
    return o.state === 'waits' ? row('<span class="dim">' + adWaitsFor() + '</span>') : o.state === 'there' ? row('<span>' + Hx('SayYes', "Yes") + '</span>') : o.state === 'changed' ? row('<span class="dim">' + Hx('SayYesAsItStoodWhenItWasApprovedWhatYouChangedS18cb', "Yes, as it stood when it was approved. What you changed since is yours alone.") + '</span>' + offer(Hx('SayOfferWhatYouChanged', "Offer what you changed"))) : groups.length ? row(offer(Hx('SayOfferIt', "Offer it"))) : '';
  }
  // the window that makes one: a name, what it is for, and who answers as it
  async function agMake(from = null) {      // from: the agent it is begun from: { handle, name, about, cover }
    const r = await get('/api/customagents').catch(e => ({ ok: false, error: e.message })); if (!r || !r.ok) return toast((r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"));
    if (!stApps.data) await stRead(); const say = from ? '<p class="hint">' + Hx('SayItGoesByWhateverGoesByAndByWhatYouChangeOrAd2fhh', "It goes by whatever {} goes by, and by what you change or add. {} stays as it is.", '<b>' + esc(from.name) + '</b>', esc(from.name)) + '</p>' : adSay('agent', x => { for (const [k, v] of [['agname', x.name], ['agabout', x.about], ['ag_group', x.group]]) if (v && $(k)) $(k).value = v; });
    const d = agWindow(); d.setAttribute('aria-label', Tx('SayANewAgent', "A new {agent}"));
    d.innerHTML = '<form class="sortform" data-agnew' + (from ? ' data-agorigin="' + esc(from.handle) + '"' : '') + ' novalidate><div class="dhead"><b>' + Hx('SayANewAgent', "A new {agent}") + '</b><button type="button" class="tdots" data-close aria-label="' + Hx('SayClose', "Close") + '">' + icon('times') + '</button></div>' + say
      + fl('agname', Tx('SayName', "Name"), '<input class="field" id="agname" name="name" maxlength="' + r.most.name + '" autocomplete="off" placeholder="' + Hx('SaySuchAsContractReviewer9ppt', "Such as Contract Reviewer") + '">')
      + fl('agabout', Tx('SayWhatItIsFor', "What it is for"), '<textarea class="field" id="agabout" name="about" rows="4" maxlength="' + r.most.about + '" placeholder="' + Hx('SayWhoItIsWhatItDoesHowItAnswers000s', "Who it is, what it does, how it answers") + '"></textarea>', Hx('SayToldToTheModelAsItsRoleEachTimeItAnswersAsTh2vd6', "Told to the {model} as its role, each time it answers as this {agent}."))
      + (r.connected ? fl('agto', Tx('SayAnswersWith', "Answers with"), agModel('', r.choices, 'id="agto" name="to"')) : '<p class="hint">' + Hx('SayItAnswersOnceYouHaveConnectedAnAIModelWithYo77a8', "It answers once you have connected {an AI model} with your own key in {}.", '<a href="' + urlOf('pms') + '#aimodels">' + esc(W(APP_VIEWS.pms)) + '</a>') + '</p>')
      + adFor('ag', stApps.data.groups.filter(g => g.agents), adYes('agent')) + '<p class="err" data-msg role="alert"></p><div class="dlgbtns"><button type="button" class="btn line" data-close>' + Hx('SayCancel', "Cancel") + '</button><button class="btn">' + Hx('SayMakeTheAgent', "Make the {agent}") + '</button></div></form>';
    if (from) { $('agname').value = Tx('SayOf0d97', "{} of {}", from.name, ME.name || ME.handle).slice(0, r.most.name); $('agabout').value = from.about || ''; }
    if (!d.open) d.showModal();
  }
  // ...and what shows at once as it is pressed or chosen, with the page read again behind it
  const agSays = (body, says = W('Updated')) => ({ stays: true, to: '/api/customagents', body, says, yes: () => agAgain() });
  const agSend = async body => { const r = await post('/api/customagents', body).catch(() => null); if (!r || (!r.ok && !r.ask)) { toast((r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again")); return null; } return r; };
  const agAgain = async () => { const y = window.scrollY; await render(); window.scrollTo(0, y); };
  function agWindow() { let d = $('agndlg'); if (d) return d; d = document.createElement('dialog'); d.id = 'agndlg'; d.className = 'dlg wr cxtdlg'; document.body.appendChild(d); d.addEventListener('close', () => { d.innerHTML = ''; }); d.addEventListener('click', e => { if (e.target.closest('[data-close]')) d.close(); }); return d; }
  // a notebook, in a window: what it holds, theirs to rewrite. Their words stand until the next answer rewrites it. `book`: { name, text, about, form (what its form
  // says of whose it is) }: an agent's, or what an AI app wrote down on the last run of a loop (apps/3904406.page.js)
  const agNotes = a => agBook({ name: a.name, text: a.notebook.text, form: 'data-agnsave="' + esc(a.handle) + '"', hint: Hx('SayWhatItDidWhatItLearnedWhatIsPendingYourWords2qku', "What it did, what it learned, what is pending. Your words stand until its next answer, which starts from them and hands the {notebook} back. Emptied, it starts again from nothing.") });
  function agBook(a) {
    const d = agWindow(), name = Tx('SayNotebookOf9fu7', "{Notebook} of {}", a.name); d.setAttribute('aria-label', name);
    d.innerHTML = '<form class="sortform" ' + a.form + ' novalidate><div class="dhead"><b>' + esc(name) + '</b><button type="button" class="tdots" data-close aria-label="' + Hx('SayClose', "Close") + '">' + icon('times') + '</button></div>'
      + fl('agntext', Tx('SayWhatItKeepsBetweenItsAnswers', "What it keeps between its answers"), '<textarea class="field" id="agntext" name="text" rows="11" maxlength="' + longest('CharactersToldOfANotebook') + '">' + esc(a.text || '') + '</textarea>', a.hint)
      + '<p class="err" data-msg role="alert"></p><div class="dlgbtns"><button type="button" class="btn line" data-close>' + Hx('SayCancel', "Cancel") + '</button><button class="btn">' + Hx('SaySave', "Save") + '</button></div></form>';
    if (!d.open) d.showModal();
  }
  // the version of it somebody decides for stands in the address, so that it opens on the same again
  const agFor = h => { const u = new URL(location.href); h && low(h) !== low(ME.handle) ? u.searchParams.set('for', h) : u.searchParams.delete('for'); history.replaceState(history.state, '', u.pathname + u.search + u.hash); return agAgain(); };
  document.addEventListener('change', e => { const sel = e.target.closest && e.target.closest('[data-agfor]'); if (sel) agFor(sel.value); });
  document.addEventListener('click', async e => {
    const b = e.target.closest('[data-agadopt], [data-agpropose], [data-agmaker], [data-agpart], [data-agchange], [data-agwrite], [data-agback], [data-agkeep], [data-agcompare], [data-agfrom]'), a = ag.data; if (!b || !a || !a.made) return; const d = b.dataset, whose = a.made.for, go$ = async body => { b.disabled = true; const r = await agSend({ agent: a.handle, for: whose, ...body }); return agAgain().then(() => r); };
    if (d.agfrom !== undefined) { const x = appShelf.get(low(a.handle)) || {}; return agMake({ handle: a.handle, name: a.name, about: x.about || a.about || '' }); }
    if (d.agadopt !== undefined) { const on = b.getAttribute('aria-pressed') !== 'true', w = a.made.whom.find(x => low(x.handle) === low(whose)) || {}; if (!on && !(await sure(Tx('SayAdoptNoMore8k14', "Adopt {} no more?", a.name), Tx('SayRemove', "Remove"), Tx('SayWhatYouSwitchedOffOrPutInThePlaceOfAPartStay25fa', "What you switched off or put in the place of a part stays on {Mench}, and counts again once it is adopted again.")))) return;
      return void flipTell(b, { ...agSays({ do: 'adopt', agent: a.handle, for: whose, on }, !on ? W('Updated') : w.you ? Tx('SayAdoptedForYou40ym', "Adopted, for you") : Tx('SayAdoptedForEverybodyIn9w5c', "Adopted, for everybody in {}", w.name)), beside: () => { const is = standsAs(b); b.classList.toggle('line', is); b.innerHTML = agTaken(is); } }); }
    if (d.agpart !== undefined) return void flipTell(b, agSays({ do: 'part', agent: a.handle, for: whose, part: d.agpart, out: standsAs(b) }));
    if (d.agwrite !== undefined) return composer({ edit: d.agwrite });
    if (d.agpropose !== undefined) return late('proposeOpen', d.agpropose);
    if (d.agmaker !== undefined) { const m = a.makers.find(x => x.handle === d.agmaker) || {}; if (!(await sure(m.you ? Tx('SayLeaveTheMakersOf8bqw', "Leave the makers of {}?", a.name) : Tx('SayDoesMakeNoMore73a4', "Does {} make {} no more?", m.name, a.name), m.you ? Tx('SayLeave', "Leave") : Tx('SayRemove', "Remove"), Tx('SayWhatWasWrittenForItSoFarStaysPartOfIt1pvz', "What was written for it so far stays part of it.")))) return; const r = await go$({ do: 'maker', who: d.agmaker, on: false }); if (r) toast(W('Updated')); return; }
    if (d.agcompare !== undefined) return agCompare(d.agcompare, d.agown, d.agid);
    if (d.agchange !== undefined) { const r = await get('/api/customagents?agent=' + plainly(a.handle) + '&part=' + plainly(d.agchange) + '&whose=' + plainly(whose)).catch(() => null); if (!r || !r.ok) return toast((r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again")); return composer({ fresh: true, called: Tx('SayYourOwnInItsPlace', "Your own in its place"), text: r.text }); }
    if (d.agkeep !== undefined) { const r = await go$({ do: 'keep', part: d.agkeep, own: d.agown }); agWindow().close(); if (r) toast(Tx('SayYoursStays', "Yours stays")); return; }
    if (d.agback !== undefined) { if (!(await sure(Tx('SayGoBackToTheOriginal6sd3', "Go back to the original?"), Tx('SayRemove', "Remove"), Tx('SayYoursIsRemovedAndTheOriginalCountsAgain4ce3', "Yours is removed, and the original counts again.")))) return; b.disabled = true; const r = await post('/api/manage/intent/' + d.agid + '/remove', { confirm: '#' + d.agown }).catch(() => null); if (!r || !r.ok) toast((r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again")); agWindow().close(); return agAgain(); }
  });
  document.addEventListener('click', async e => {
    { const st = e.target.closest('[data-agloop]'); if (st) { if (st.disabled) return; st.disabled = true; const r = await agSend({ do: 'loop', agent: st.dataset.agof, loop: st.dataset.agloop, clock: new Date().getTimezoneOffset() }); if (r) toast(Tx('SayItRunsFromNowOnAndWhatItFindsComesInMessages3hwy', "It runs from now on, and what it finds comes in {Messages}")); return agAgain(); } }
    { const ed = e.target.closest('[data-agedit]'); if (ed) { e.preventDefault(); return act('editEntity', { k: 'entity', entity: ed.dataset.agedit }); } }      // its name, its picture and what it is for: the entity editor, as for any entity
    // an AI model of theirs for whoever asks it, or no longer
    { const b = e.target.closest('[data-aggive]'), a = ag.data; if (a && b) { const on = b.getAttribute('aria-pressed') !== 'true', m = a.gives.models.find(x => x.handle === b.dataset.aggive);
      if (!(await (on ? sure(Tx('SayAnswerWhoeverAsksWithYour5ax1', "Answer whoever asks {} with your {}?", a.name, m.name), Tx('SayYesIPay7nax', "Yes, I pay"), Tx('SayItCostsYouUpToUSInAny30DaysAndYouCanReadWhat8uzw', "It costs you up to US${} in any 30 days, and you can read what they ask and what it answers.", n(a.gives.cap)), true)
        : sure(a.gives.models.filter(x => x.on).length > 1 ? Tx('SayAnswerOthersWithYourNoMore4u9q', "Answer others with your {} no more?", m.name) : Tx('SayAnswerOthersWithYourNoMoreWhoeverHasNoAIMode1iv3', "Answer others with your {} no more? Whoever has no {AI model} of their own is then not answered by {}.", m.name, a.name), Tx('SayRemove', "Remove"))))) return;
      return void flipTell(b, agSays({ do: 'gives', agent: a.handle, model: m.handle, on })); } }
    const save = e.target.closest('[data-agusesave]'), off = e.target.closest('[data-agspaceoff]');
    if (ag.data && save) { const box = save.closest('[data-aguses]'); save.disabled = true;
      const r = await agSend({ do: 'uses', agent: box.dataset.aguses, only: box.querySelector('[data-agonly]').checked, connections: [...box.querySelectorAll('[data-aguse]:checked')].map(x => x.dataset.aguse) }); if (r) { ag.open = ''; toast(r.interactions ? W('Updated') : Tx('SayNothingWasChanged', "Nothing was changed")); } return agAgain(); }
    if (ag.data && off) { if (!(await sure(Tx('SayShareItNoMoreWithThatSpaceItsMembersCanThenN9x6j', "Share it no more with that {space}? Its {members} can then no longer ask it."), Tx('SayRemove', "Remove")))) return;
      return void goneTell(off.parentElement, agSays({ do: 'space', agent: off.dataset.agof, space: off.dataset.agspaceoff, on: false })); }
    const all = e.target.closest('[data-agoffer]'); if (ag.data && all) { const group = all.closest('.agr').querySelector('[data-agall]').value; if (!group) return toast(Tx('SayChooseACategory', "Choose a category")); all.disabled = true; await adOffer(all.dataset.agoffer, group); return agAgain(); }
    const nb = e.target.closest('[data-agnb]'), notes = e.target.closest('[data-agnotes]'), rm = e.target.closest('[data-agremove]');
    if (!ag.data || !(nb || notes || rm)) return;
    e.preventDefault();
    const a = ag.data;
    if (notes) return agNotes(a);
    if (nb) { const on = !standsAs(nb); return void flipTell(nb, agSays({ do: 'notebook', agent: a.handle, on }, on ? Tx('SayItKeepsANotebookFromItsNextAnswer', "It keeps {a notebook} from its next answer") : Tx('SayItKeepsNoNotebookNow', "It keeps no {notebook} now"))); }
    if (rm) { const first = await agSend({ do: 'remove', agent: a.handle }); if (!first) return;
      if (first.ask && !(await sure(first.ask, Tx('SayRemove', "Remove")))) return;
      const r = first.ask ? await agSend({ do: 'remove', agent: a.handle, confirmed: true }) : first; if (r && r.ok) { toast(Tx('SayIsRemoved588l', "{} is removed", a.name)); return go(urlOf('customagents')); } }
  });
  document.addEventListener('change', async e => {
    const only = e.target.closest && e.target.closest('[data-agonly]'), space = e.target.closest && e.target.closest('[data-agspace]');
    if (only) { const box = only.closest('[data-aguses]'); ag.open = box.dataset.aguses; box.querySelector('.agcs').hidden = !only.checked; return; }
    if (space && space.value) { const t = ag.data && ag.data.opens.find(x => x.handle === space.value);
      if (!t || !(await sure(Tx('SayLetTheMembersOfAskThisAgent44sd', "Let the {members} of {} ask this {agent}?", t.name), Tx('SayShareIt', "Share it"), Tx('SayEachOfThemIsAnsweredWithAnAIModelOfTheirOwnO52tq', "Each of them is answered with {an AI model} of their own, or with one shared with the {space}. Of its {context} they are told only what the readers of the answer may read.")))) { space.value = ''; return; }
      return void flipTell(space, agSays({ do: 'space', agent: space.dataset.agspace, space: t.handle, on: true })); }
    const sel = e.target.closest && e.target.closest('[data-agmodel]'); if (!sel) return;
    flipTell(sel, agSays({ do: 'model', agent: sel.dataset.agmodel, to: sel.value }));
  });
  // whoever is named a maker, found as their name is typed
  let agMkTimer = 0;
  document.addEventListener('input', e => { const f = e.target.form, i = f && f.matches('[data-agmakeradd]') ? e.target : null; if (!i) return; clearTimeout(agMkTimer); const typed = i.value.replace(/^@/, '').trim(); if (typed.length < 2) return;
    agMkTimer = setTimeout(async () => { const got = await ask('/api/suggest?sign=@&of=members&q=' + encodeURIComponent(typed)).catch(() => null), list = $('agmklist'); if (list) list.innerHTML = (got || []).map(u => '<option value="@' + esc(u.handle) + '">' + esc(u.name || u.handle) + '</option>').join(''); }, 250); });
  document.addEventListener('submit', async e => {
    const mk = e.target.matches && e.target.matches('form[data-agmakeradd]') ? e.target : null; if (mk) { e.preventDefault(); const who = mk.elements.who.value.trim(), b = mk.querySelector('button'); if (!who || b.disabled) return; b.disabled = true; const r = await agSend({ do: 'maker', agent: ag.data.handle, who, on: true }); b.disabled = false; if (!r) return; toast(r.interactions ? Tx('SayMakesItTooFromNowOn4iho', "{} makes it too from now on", who) : Tx('SayNothingWasChanged', "Nothing was changed")); return agAgain(); }
    const lim = e.target.matches && e.target.matches('form[data-aglimit], form[data-aggmost]') ? e.target : null;
    if (lim) { e.preventDefault(); const r = await agSend(lim.dataset.aggmost ? { do: 'givesmost', agent: lim.dataset.aggmost, value: lim.elements.value.value } : { do: 'limit', agent: lim.dataset.aglimit, value: lim.elements.value.value }); if (r) toast(r.interactions ? W('Updated') : Tx('SayNothingWasChanged', "Nothing was changed")); return agAgain(); }
    const make = e.target.matches && e.target.matches('form[data-agnew]') ? e.target : null, save = e.target.matches && e.target.matches('form[data-agnsave]') ? e.target : null;
    if (!make && !save) return;
    e.preventDefault();
    const f = make || save, msg = f.querySelector('[data-msg]'), btn = f.querySelector('button.btn:not(.line)'); if (btn.disabled) return;
    btn.disabled = true; msg.textContent = '';
    const shares = !!make && !!$('ag_for') && $('ag_for').checked, all = shares ? $('ag_group').value : ''; if (shares && !all) { btn.disabled = false; msg.textContent = Tx('SayChooseACategory', "Choose a category"); return; }
    const r = await post('/api/customagents', make ? { do: 'new', name: f.elements.name.value, about: f.elements.about.value, to: f.elements.to ? f.elements.to.value : '', from: f.dataset.agorigin || undefined } : { do: 'intents', agent: f.dataset.agnsave, text: f.elements.text.value }).catch(() => null);
    if (!r || !r.ok) { btn.disabled = false; msg.textContent = (r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"); return; }
    { const d = $('agndlg'); if (d && d.open) d.close(); }
    stApps.at = 0; stApps.data = null; if (all) { await adOffer(r.agent, all); return go(appOn('apps', '@' + r.agent)); }
    if (make) go(appOn('apps', '@' + r.agent));
    toast(make ? Tx('SayIsMadeReferenceItInAnIntentAndItAnswers9yux', "@{} is made: reference it in {an intent} and it answers", r.agent) : r.interactions ? W('Updated') : Tx('SayNothingWasChanged', "Nothing was changed"));
    return make ? undefined : agAgain();
  });
