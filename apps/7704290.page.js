  /* Skills (apps/7704290.js): what Mench knows how to do, what runs by itself, and what waits for somebody's yes. Each is an intent, and is shown as intents are: by its title and what it says, under the one that leads to
     it, with no picture; it opens on its own page, where it is read, followed and changed. A skill and a loop are in place from the moment they are written. A skill somebody writes for a space they do not run is not:
     it is pending, and read whole here by whoever runs that space, who approves or declines it.

     The page is made as that of Apps is (the shelf, apps/6287.page.js), with a tab for each of the three (@SkillsTabs). Over the skills stands the form that adds one: what the guest wants, of what guests want
     (apps/7704294.wants.js), its name, when it applies, what Genie says or does, and the listings it is for. */
  /* A line, of an intent: its title, which leads to it, the first of what it says, and how it stands. One that leads to others listed here opens on them in place, so that a skill is found by going
     down from what it is for. `kids`: those under each, or none where the lines were found by typing */
  const skUnder = list => { const tags = new Set(list.map(x => x.tag)), kids = new Map(), tops = [], seen = new Set();
    for (const x of list) { if (x.under && x.under !== x.tag && tags.has(x.under)) kids.set(x.under, [...(kids.get(x.under) || []), x]); else tops.push(x); }
    for (const [k, of] of kids) kids.set(k, of.sort((a, b) => a.place - b.place));      // (in the order it leads to them)
    const walk = x => { if (seen.has(x.tag)) return; seen.add(x.tag); (kids.get(x.tag) || []).forEach(walk); }; tops.forEach(walk);
    for (const x of list) if (!seen.has(x.tag)) { tops.push(x); walk(x); }      // (a ring of intents leading to each other has no top: the first stands for it)
    return { tops, kids }; };
  const skWrong = x => x.state === 'trouble' || x.ok === false;      // a loop that asks for its writer: a run that was not done, times that are none
  function skStand(x, mixed) {                              // what is to be said of how it stands: what is wrong first, then, of a loop, its times in the reader's own clock
    const at = (kind, text, tip) => '<span' + (kind ? ' class="' + kind + '"' : '') + (tip ? ' title="' + tip + '"' : '') + '>' + text + '</span>', loop = x.does.includes('loop'), homes = x.listings || [], home = h => { const l = ((skShelf.data || {}).listings || []).find(y => y.h === h); return l ? l.t : ''; };
    return [mixed ? at('stdo', esc(x.does.map(stOne).join(' · '))) : loop && st.part === 'skills' ? at('stdo', esc(stOne('loop')), Hx('SayALoopRunsOnAScheduleGenieDoesNotAnswerGuests29lh', "{A loop} runs on a schedule: {Genie} does not answer {guests} by it")) : '',
      loop && !x.ok ? at('bad', Hx('SayNotSet', "Not set"), Hx('SayTheseAreNotFiveCronFieldsSoItDoesNotRun4z52', "These are not five cron fields, so it does not run")) : '', x.state === 'trouble' ? at('bad', x.stands ? esc(bgState(x.stands)) : Hx('SayItsLastRunWasNotDone', "Its last run was not done")) : '', x.waits ? at('stw', esc(menuSay('SkillsTabs', 'pending')), Hx('SayWhoeverRunsHasNotApprovedIt2pnl', "Whoever runs {} has not approved it", esc(anyOf(x.waits.map(w => w.name))))) : '',
      loop && x.ok ? at('', esc(loopOften(x)), esc(x.says)) : '', x.paused ? at('', icon('pause') + ' ' + Hx('SayPaused', "Paused")) : loop && x.next ? at('', Hx('SayNextIn1iyq', "next in {}", esc(loopUntil(x.next)))) : '', loop && x.last ? at('', Hx('SayLastRan61ub', "last ran {}", esc(agoWords(x.last)))) : '',
      homes.length ? at('', homes.length === 1 && home(homes[0]) ? esc(home(homes[0])) : Hx('SayListings8f6b', "{} {listings}", n(homes.length)), esc(homes.map(home).filter(Boolean).join(', '))) : '', mixed && x.from ? at('', esc(x.from)) : ''].filter(Boolean).join('');
  }
  function skLine(x, kids = null, mixed = false) {
    const key = stKey(x), under = kids && kids.get(x.tag), open = !!under && st.open.has(x.tag), count = y => (kids.get(y.tag) || []).reduce((t, k) => t + 1 + count(k), 0), stand = skStand(x, mixed), name = esc(stName(x));
    return '<li><div class="stl">' + (under ? '<button type="button" class="stlo" data-skopen="' + esc(x.tag) + '" aria-expanded="' + open + '" aria-label="' + Hx('SayWhatLeadsTo13qr', "What {} leads to", name) + '">' + icon('chevron-right') + '</button>' : '')
      + '<a class="stla" href="/' + esc(x.tag) + '" data-glance="' + esc(key) + '"><b>' + (x.limited ? icon('lock') + ' ' : '') + name + '</b>' + (x.about ? '<span>' + esc(x.about) + '</span>' : '') + (stand ? '<small>' + stand + '</small>' : '') + '</a>'
      + (under ? '<button type="button" class="stln" data-skopen="' + esc(x.tag) + '" tabindex="-1" aria-hidden="true">' + n(count(x)) + '</button>' : '')
      + (x.edits ? '<button type="button" class="stle" data-skedit="' + esc(x.tag) + '" title="' + Hx('SayEdit', "Edit") + '" aria-label="' + Hx('SayEdit', "Edit") + ': ' + name + '">' + pic('IdeaEditor', 'feather') + '</button>' : '') + '</div>'
      + (open ? '<ul>' + under.map(k => skLine(k, kids)).join('') + '</ul>' : '') + '</li>';
  }
  const skLines = (list, mixed = false) => { const t = mixed ? { tops: list, kids: null } : skUnder(list); return '<ul class="stls cards">' + t.tops.map(x => skLine(x, t.kids, mixed)).join('') + '</ul>'; };
  /* What waits for a yes, whole, since it is read to be approved: its name, when it applies, what is said or done, who wrote it, and for which space. Whoever runs that space says yes or no to it here, to the words that stand here */
  const skAsks = x => !!x.waits && x.waits.some(w => w.yours && !w.no), skNo = x => !!x.waits && x.waits.every(w => w.no);      // it waits for this reader; and whoever runs the space said no
  function skCard(x) {
    const homes = x.listings || [], home = h => { const l = skShelf.data.listings.find(y => y.h === h); return l ? l.t : ''; }, by = x.by && x.by.handle ? '<a href="/@' + esc(x.by.handle) + '" data-glance="@' + esc(x.by.handle) + '">' + esc(x.by.name || x.by.handle) + '</a>' : '';
    return '<article class="card skcard"><h3><a href="/' + esc(x.tag) + '" data-glance="#' + esc(x.tag) + '">' + esc(stName(x)) + '</a>' + (x.edits ? '<button type="button" class="stle" data-skedit="' + esc(x.tag) + '" title="' + Hx('SayEdit', "Edit") + '" aria-label="' + Hx('SayEdit', "Edit") + ': ' + esc(stName(x)) + '">' + pic('IdeaEditor', 'feather') + '</button>' : '') + '</h3>'
      + (x.when ? '<p><b>' + Hx('SayWhenItApplies', "When it applies") + '</b><br>' + esc(x.when) + '</p>' : '') + (x.how ? '<p class="skhow"><b>' + Hx('SayWhatIsSaidOrDone', "What is said or done") + '</b><br>' + esc(x.how) + '</p>' : '')
      + '<p class="dim">' + (by ? Hx('SayWrittenBy9o75', "Written by {}, {}", by, esc(agoWords(x.time))) : esc(agoWords(x.time))) + (homes.length ? ' · ' + Hx('SayFor6xk3', "for {}", homes.length < 4 ? esc(homes.map(home).filter(Boolean).join(', ')) : Hx('SayListings8f6b', "{} {listings}", n(homes.length))) : '') + '</p>'
      + x.waits.map(w => '<div class="skgo"><span class="dim">' + (w.yours ? Hx('SayFor6fw3', "For {}", '<b>' + esc(w.name) + '</b>') : w.no ? Hx('SayWhoeverRunsDeclinedItChangeItAndTheyAreAsked8xzs', "Whoever runs {} declined it. Change it, and they are asked again.", '<b>' + esc(w.name) + '</b>') : Hx('SayWaitsForWhoeverRuns469o', "Waits for whoever runs {}", '<b>' + esc(w.name) + '</b>')) + '</span>'
        + (w.yours ? (w.no ? '' : '<button type="button" class="btn small line" data-skno="' + esc(w.space) + '" data-skof="' + esc(x.tag) + '">' + Hx('SayDecline', "Decline") + '</button>') + '<button type="button" class="btn small" data-skyes="' + esc(w.space) + '" data-skof="' + esc(x.tag) + '">' + icon('check') + ' ' + Hx('SayApprove', "Approve") + '</button>' : '') + '</div>').join('') + '</article>';
  }
  async function skDecide(btn, yes) {
    const x = skShelf.data.all.find(y => y.tag === btn.dataset.skof), space = yes ? btn.dataset.skyes : btn.dataset.skno, w = x && x.waits && x.waits.find(y => y.space === space); if (!w) return;
    if (!yes && !(await sure(Tx('SayDeclineThisSkill1dmn', "Decline this {skill}?"), Tx('SayDecline', "Decline"), Tx('SayItIsNotUsedWhoeverWroteItSeesThatAndCanChang50jg', "It is not used. Whoever wrote it sees that, and can change it to ask again.")))) return;
    btn.disabled = true; const r = await post('/api/skills/decide', { skill: x.tag, space, version: x.version, yes }).catch(() => null); btn.disabled = false;
    if (!r || !r.ok) { toast((r && r.error) || Tx('SayThatDidNotWorkTryAgain4st2', "That did not work. Try again")); return stAnew(); }
    toast(yes ? Tx('SayApprovedItIsInPlaceFromNowOn8j3q', "Approved. It is in place from now on") : Tx('SayDeclined', "Declined")); stAnew();
  }
  // what is said where there is none
  const skNone = r => empty(Tx('SayNoSkillYet', "No {skill} yet"), r.kind ? Tx('SayASkillIsAnIntentThatReferencesItsFirstLineTh8ejg', "{A skill} is {an intent} that references @{}: its first line the name, then when it applies, an empty line, and what {Genie} says or does.", r.kind.handle) : Tx('SayASkillBelongsToASpaceWhoseConnectionsBringIt8f0p', "{A skill} belongs to {a space} whose {connections} bring its {listings} in, and applies to the ones {Genie} is on for. Ask whoever runs this {space} to add you to it in {Spaces}."));
  const skNoLoop = () => '<div class="empty"><b>' + Hx('SayNoLoopsYet', "No {loops} yet") + '</b>' + Hx('SayStartOneAnIntentWithALineSuchAsAndTheAIModel0gvl', "Start one: {an intent} with a line such as {} and the {AI models} to ask.", '<code>@' + esc(H('Loops') || 'Loops') + ' 0 9 * * *</code>') + '</div>';
  function skShown(part, list) {
    const whole = (title, of, more) => !of.length ? '' : stSec(title, of.length, skLines(of), more), cards = of => '<div class="cards skcards">' + of.map(skCard).join('') + '</div>';
    if (part === 'pending') { const no = list.filter(skNo), asks = list.filter(skAsks), rest = list.filter(x => !skNo(x) && !skAsks(x));
      return (asks.length ? stSec(Hx('SayWaitForYourYes', "Wait for your yes"), asks.length, cards(asks)) : '') + (rest.length ? stSec(Hx('SayWaitForSomebodyElse', "Wait for somebody else"), rest.length, cards(rest)) : '')
        + (asks.length || rest.length ? '' : empty(Tx('SayNothingWaits', "Nothing waits"), Tx('SayASkillThatSomebodyWritesForASpaceTheyDoNotRu0hey', "{A skill} that somebody writes for {a space} they do not run stands here until whoever runs it approves it.")))
        + (no.length ? '<details class="skoff"><summary>' + Hx('SayDeclined3vi3', "{} declined", n(no.length)) + '</summary>' + cards(no) + '</details>' : ''); }
    if (stWords().length) return skLines(list, true);
    if (part === 'loops') {
      const own = list.filter(x => x.ours), theirs = list.filter(x => !x.ours); if (!own.length) return list.length ? skLines(list) : skNoLoop();
      return (whole(Hx('SayWrittenByMembers', "Written by {members}"), theirs) || skNoLoop()) + whole(Hx('SayWhatMenchDoesByItself35p9', "What {Mench} does by itself"), own, { line: Hx('SayOpenOneToSeeHowItStandsRunItNowOrPauseItHowO4xhh', "Open one to see how it stands, run it now or pause it. How often it runs is the number on its {@Loops} line.") });
    }
    const from = [...new Set(list.map(x => x.from).filter(Boolean))];      // written in the reader's spaces, what Mench itself works by, and then what each connection brought in, which is long
    return whole(Hx('SayInYourSpaces', "In your {spaces}"), list.filter(x => !x.core && !x.from)) + whole(Hx('SayWhatMenchItselfWorksBy22fm', "What {Mench} itself works by"), list.filter(x => x.core), { line: Hx('SayOpenOneToSeeThoseUnderItWhateverIsChangedInO8atf', "Open one to see those under it. Whatever is changed in one, {Mench} does from then on.") })
      + from.map(name => whole(Hx('SayBroughtInBy6df4', "Brought in by {}", esc(name)), list.filter(x => x.from === name))).join('') || skNone(skShelf.data);
  }
  /* What is said of each tab. A skill and a loop are not opened to have their effect: each is in place from the moment it is written, so it is said how many are, and how many loops are not */
  function skSays(e) {
    const of = skShelf.data.all.filter(x => skShelf.fits(x, e.key)), few = (list, say) => (list.length ? ' <span class="stfew">' + say(n(list.length)) + '</span>' : '');
    return e.key === 'skills' ? Hx('SayInPlaceEachAppliesByItselfEditOneToChangeWha5cqo', "{} in place. Each applies by itself: edit one to change what is done.", '<b>' + n(of.length) + '</b>')
      : e.key === 'loops' ? Hx('SayInPlaceEachRunsByItselfAtItsTimesEditOneToCh50cc', "{} in place. Each runs by itself at its times: edit one to change what it does, or when.", '<b>' + n(of.filter(x => x.ok && !x.paused).length) + '</b>') + few(of.filter(x => x.ok && x.paused), k => Hx('SayPaused3tvd', "{} paused.", k)) + few(of.filter(x => !x.ok), k => Hx('SayWithNoTimesItCanRunAt9ymj', "{} with no times it can run at.", k))
      : esc(String(e.about || '').split('\n')[0]);
  }
  const skShelf = { app: 'skills', menu: 'SkillsTabs', seen: [], quiet: '', data: null, at: 0, who: 0,
    fits: (x, part) => (part === 'pending' ? !!x.waits : !x.waits && x.does.some(d => ST[d] === part)),
    counted: (x, part) => part !== 'pending' || !skNo(x),
    within: (x, part) => part !== 'skills' || ((!st.space || (x.in || []).includes(st.space)) && (!st.listing || x.every || (x.listings || []).includes(st.listing)) && (!st.tag || (x.tags || []).includes(st.tag))),
    sort: (list, part) => (part === 'loops' ? [...list].sort((a, b) => !!a.ours - !!b.ours || skWrong(b) - skWrong(a) || (a.ours ? 0 : !!a.paused - !!b.paused || (a.next || Infinity) - (b.next || Infinity) || stByName(a, b)))      // (what Mench does by itself last, in its own order)
      : part === 'skills' ? [...list].sort((a, b) => !!a.core - !!b.core) : list),
    says: skSays, body: skShown,
    bar: part => { const r = skShelf.data; return { say: part === 'skills' ? Hx('SaySearchTheSkills', "Search the {skills}") : part === 'loops' ? Hx('SaySearchLoops', "Search {loops}") : Hx('SaySearchWhatWaits', "Search what waits"),
      picks: part !== 'skills' ? '' : stPick('space', Hx('SaySpace', "{Space}"), Hx('SayEverySpace', "Every {space}"), r.spaces.length > 1 ? r.spaces.map(s => [s.handle, s.name, r.all.filter(x => skShelf.fits(x, part) && (x.in || []).includes(s.handle)).length]) : [])
        + stPick('listing', Hx('SayListing', "{Listing}"), Hx('SayEveryListing', "Every {listing}"), r.listings.filter(l => !st.space || l.in.includes(st.space)).map(l => [l.h, (l.parent && !l.multi ? l.parent + ' · ' : '') + l.t]))
        + stPick('tag', Hx('SayTag', "Tag"), Hx('SayEveryTag', "Every tag"), r.tags.filter((t, i) => i < 40 || t.key === st.tag).map(t => [t.key, t.name, t.count])) }; },
    over: part => (part === 'loops' ? { extra: '<button type="button" class="btn small" data-loopnew>' + pic('NewLoop', 'plus') + '<span>' + esc(W('NewLoop')) + '</span></button>' } : { extra: skNew(), under: '<div class="pf ex sk" id="skformat"></div>', ready: () => { if (sk.form) skFormOpen(); } }) };
  views.skills = () => stPage(skShelf, partAt('skills')); views.loops = () => stPage(skShelf, 'loops');
  document.addEventListener('click', e => {
    const open = e.target.closest('[data-skopen]'), edit = e.target.closest('[data-skedit]'), yes = e.target.closest('[data-skyes]'), no = e.target.closest('[data-skno]');
    if (open) { const t = open.dataset.skopen; if (st.open.has(t)) st.open.delete(t); else st.open.add(t); stDraw(); const b = document.querySelector('.stlo[data-skopen="' + t + '"]'); if (b) b.focus({ preventScroll: true }); }
    else if (edit) { e.preventDefault(); composer({ edit: edit.dataset.skedit }); }
    else if (yes || no) skDecide(yes || no, !!yes);
  });
  /* ---------- the form that adds a skill ---------- */
  const sk = { form: false, busy: false, only: [], scope: 'every', space: '', hot: -1, want: '', wants: null, draft: { name: '', when: '', how: '' } };
  const skSpaces = () => (skShelf.data ? skShelf.data.spaces : []).filter(s => !s.core), skListings = () => (skShelf.data ? skShelf.data.listings : []).filter(l => l.in.includes(sk.space));      // the spaces a skill can be added for, and the listings of the one chosen
  const skTitle = h => { const l = skShelf.data && skShelf.data.listings.find(x => x.h === h); return l ? l.t : ''; };
  const skNew = () => (skSpaces().length ? '<button class="btn small" type="button" data-sknew>' + icon('plus') + ' ' + Hx('SayNewSkill', "New {skill}") + '</button>' : '');
  function skForm() {
    const all = skSpaces(), d = sk.draft; if (!all.some(s => s.handle === sk.space)) sk.space = (all.find(s => s.handle === st.space) || all[0] || {}).handle || '';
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
  async function skRead() { const space = sk.space, r = await ask('/api/genieai/wants?space=' + encodeURIComponent(space)); if (!r || !r.ok || sk.space !== space) return; sk.wants = r; const at = $('skwant'), t = $('skthere'); if (at) at.innerHTML = skWants(); if (t) t.innerHTML = skThere(); }
  function skOnly() {
    return '<p class="skpicked" id="skpicked">' + sk.only.map(h => '<span class="skchip">' + esc(skTitle(h)) + '<button type="button" data-skdrop="' + esc(h) + '" aria-label="' + Hx('SayTakeOut8d51', "Take {} out", (esc(skTitle(h)))) + '">×</button></span>').join('') + '</p>'
      + '<div class="excombo skcombo">' + icon('search') + '<input class="field" id="skpq" type="search" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="skplist" autocomplete="off" placeholder="' + esc(skShelf.data && skShelf.data.loading ? Tx('SayYourListingsAreBeingRead4hhx', "Your {listings} are being read…") : Tx('SayTypeANicknameOrAnAddress', "Type a nickname or an address")) + '">'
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
  function skFormOpen(focus) { const at = $('skformat'); if (!at || !skSpaces().length) return; sk.form = true; at.innerHTML = skForm(); skRead(); const f = $(sk.want ? 'skname' : 'skwant'); if (f && focus) f.focus(); }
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
    Object.assign(sk, { form: false, only: [], scope: 'every', want: '', wants: null, draft: { name: '', when: '', how: '' } }); skShelf.data = null;      // (read anew, with this one in it)
    if (done.waits) { toast(Tx('SayWhoeverRunsApprovesItFirst46o6', "Whoever runs {} approves it first", done.waits)); return go(partUrl('skills', menuEntry('SkillsTabs', 'pending'))); }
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
