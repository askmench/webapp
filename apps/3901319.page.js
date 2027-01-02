  // First steps: what a new member can do first, each ticked once it is done, read from Mench First steps: the
  // words of each step, and its ticks redrawn in place after a press so the lists under them never jump
  function firstSay(d) {
    const done = { people: d.people >= 3, tags: d.tags >= 1, ai: d.ai >= 1, photo: !!d.photo, intents: d.intents >= 1 }, list = menuChoices('FirstStepsList').filter(e => e.key in done && (e.key !== 'ai' || d.ai || given('MayConnectAIModels')));      // (an AI model is connected by whoever was given that)
    const all = list.map(e => done[e.key]), left = all.filter(x => !x).length;      // the steps are Mench's (@FirstStepsList, apps/7748583.js), in the order of its followers
    return { all, left, keys: list.map(e => e.key), say: left ? (left === 1 ? Tx('SayWelcome1StepToGo3tzm', "Welcome, {}. 1 {step} to go.", ME.name || ME.handle) : Tx('SayWelcomeStepsToGoInAnyOrder8nt4', "Welcome, {}. {} {steps} to go, in any order.", ME.name || ME.handle, left)) : Tx('SayAllDoneYourFeedIsReady88la', "All done. Your {feed} is ready."),
      steps: list.map(e => [e.name, e.key === 'ai' && d.ai ? Tx('SayConnectedItAnswersTheIntentsWhereYouReferenc37ob', "Connected. It answers the {intents} where you reference it, in public, on your key.") : menuFill(e.about || '', [d.people])]) };
  }
  async function firstTick() {
    if (route()[0] !== 'firststeps' || !document.querySelector('.fsteps')) return;
    const r = await get('/api/firststeps').catch(() => null); if (!r || !document.querySelector('.fsteps')) return;
    const s = firstSay(r.done);
    document.querySelectorAll('.fstep[data-fstep]').forEach(sec => { const i = +sec.dataset.fstep; sec.classList.toggle('ok', s.all[i]); const m = sec.querySelector('h2 > :first-child'); if (m) m.outerHTML = checkMark(s.all[i]); const l = sec.querySelector('.fline'); if (l) l.textContent = s.steps[i][1]; });
    const say = document.querySelector('.fsay'); if (say) say.textContent = s.say;
    const end = document.querySelector('.fend a'); if (end) { end.classList.toggle('line', !!s.left); end.textContent = s.left ? Tx('SaySkipToTheFeed', "Skip to the {feed}") : Tx('SayOpenTheFeed', "Open the {feed}"); }
  }
  /* A host's steps, where the home page shows what Genie does (@FirstStepsOfAHost): each leads to the page where it is done, and the last is done here. Which one is next stands on those pages too (hostNext), until none is left.
     Where the AI that is in what Genie costs answers them (`hostIncluded`), no AI model is to be connected first */
  let hostIncluded = false;
  const hostKeys = r => { hostIncluded = !!r.included; return menuChoices('FirstStepsOfAHost').filter(e => e.key in r.done && (e.key !== 'ai' || !r.included)); }, hostTo = (key, r) => ({ company: '/', connect: r.systems ? urlOf('pms') + (urlOf('pms').includes('?') ? '&' : '?') + 'group=' + plainly(r.systems) : urlOf('pms'), genie: urlOf('listings'), ai: urlOf('pms') + '#aimodels' })[key];
  // a booking system is connected by whoever was given that, and no home is here before. Whoever was not is told whom to ask, and goes on with what they can do
  const hostMay = (e, r) => (e.key === 'ai' ? given('MayConnectAIModels') : e.key === 'answers' ? !r.included || r.done.genie : given('MayConnectApps') || !(e.key === 'connect' || (e.key === 'genie' && !r.done.connect)));
  const hostDo = (e, r) => (!hostMay(e, r) ? (e.key === 'genie' || e.key === 'answers' ? '' : '<span class="dim">' + Hx('SayOnlyMembersWhoWereGivenThatMayDoItSuperpower59rw', "Only {members} who were given that may do it. {Superpowers} says who they are") + '</span>' + ' <button type="button" class="btn small line" data-supask="' + (e.key === 'ai' ? 'MayConnectAIModels' : 'MayConnectApps') + '">' + Hx('SayAskForIt', "Ask for it") + '</button>')
    : e.key === 'answers' ? '<button type="button" class="btn small" data-hostanswers>' + Hx('SayTurnItOn', "Turn it on") + '</button>' : '<a class="btn small" href="' + esc(hostTo(e.key, r)) + '">' + (e.key === 'genie' ? esc(W('Listings')) : e.key === 'company' ? Hx('SayStart', "Start") : Hx('SayConnect', "Connect")) + '</a>');
  let hostAll = false;                                       // nothing is left: not asked again while this page is open
  async function hostNext() {
    const at = document.querySelector('[data-hostnext]'); if (!at || !ME || hostAll) return;
    const r = await get('/api/firststeps').catch(() => null); if (!r || !r.host || !document.body.contains(at)) return;
    const all = hostKeys(r), left = all.filter(e => !r.done[e.key]), next = left.find(e => hostMay(e, r)) || left[0]; hostAll = !left.length;
    at.innerHTML = hostAll ? '' : '<p class="hostnext"><a class="at" href="' + esc(urlOf('firststeps')) + '">' + Hx('SayOfStepsDone5au1', "{} of {} {steps} done", all.length - left.length, all.length) + '</a><b>' + esc(next.name) + '</b>' + hostDo(next, r) + '</p>';
  }
  function hostPage(r) {
    const all = hostKeys(r), left = all.filter(e => !r.done[e.key]);
    return appHead('FirstSteps') + '<div class="fsteps"><p class="fsay">' + (left.length ? Hx('SayWelcomeOfStepsAreDone59cm', "Welcome, {}. {} of {} {steps} are done.", esc(ME.name || ME.handle), all.length - left.length, all.length) : Hx('SayAllDoneGenieIsAtWork0ozf', "All done. {Genie} is at work.")) + '</p>'
      + all.map(e => '<section class="fstep' + (r.done[e.key] ? ' ok' : '') + '"><h2>' + checkMark(r.done[e.key]) + '<span>' + esc(e.name) + '</span></h2><p class="dim fline">' + esc(e.about || '') + '</p>' + (r.done[e.key] || !hostDo(e, r) ? '' : '<p>' + hostDo(e, r) + '</p>') + '</section>').join('') + '</div>';
  }
  document.addEventListener('click', async e => {
    const b = e.target.closest && e.target.closest('[data-hostanswers]'); if (!b || b.disabled) return;
    if (!(await sure(Tx('SayLetGenieWriteAnAnswerToEachGuest3619', "Let {Genie} write an answer to each {guest}?"), Tx('SayTurnItOn', "Turn it on"), (hostIncluded ? Tx('SayTheAIThatDoesItIsInWhatGenieCostsTheAnswerWa2pir', "The AI that does it is in what {Genie} costs. The answer waits for you, and nothing is sent by itself. {AI Settings} turns it off again.") : Tx('SayEachMessageOfAGuestIsThenOneQuestionToYourAI28n3', "Each {message} of {a guest} is then one question to your {AI model}, paid on your own key. The answer waits for you, and nothing is sent by itself. {AI Settings} turns it off again.")), true))) return;
    b.disabled = true; const r = await post('/api/ai/feature', { feature: 'GenieGuestReplies', to: '' }).catch(() => null); b.disabled = false; if (!r || !r.ok) return toast((r && r.error) || Tx('SayThatDidNotWorkTryAgain4st2', "That did not work. Try again")); toast(Tx('SayGenieAnswersFromNowOn', "{Genie} answers from now on")); render();
  });
  views.firststeps = async () => {
    document.title = W('FirstSteps') + ' | ' + SITE.name;
    if (!ME) return signInFirst();
    const r = await get('/api/firststeps'); if (r.host) return hostPage(r); const s = firstSay(r.done);
    const step = (i, body) => '<section class="fstep' + (s.all[i] ? ' ok' : '') + '" data-fstep="' + i + '"><h2>' + checkMark(s.all[i]) + '<span>' + esc(s.steps[i][0]) + '</span></h2><p class="dim fline">' + esc(s.steps[i][1]) + '</p>' + body + '</section>';
    const person = u => '<div class="frow"><a href="/@' + esc(u.handle) + '" data-glance="@' + esc(u.handle) + '">' + avatar(u) + '<span><b>' + esc(u.name || u.handle) + '</b><small>@' + esc(u.handle) + '</small></span></a>'
      + '<button type="button" class="btn small" data-act="follow" data-entity="' + esc(u.handle) + '" aria-pressed="false">' + esc(W('Follow')) + '</button></div>';
    const app = a => '<div class="frow"><a href="/@' + esc(a.handle) + '">' + avatar(a) + '<span><b>' + esc(a.name) + '</b><small>@' + esc(a.handle) + '</small></span></a>'
      + (a.following ? '<button type="button" class="btn small" data-aiopen="' + esc(a.handle) + '">' + Hx('SayConnect', "Connect") + '</button>' : '<button type="button" class="btn small" data-act="follow" data-ai data-entity="' + esc(a.handle) + '" aria-pressed="false">' + esc(W('Follow')) + '</button>') + '</div>';
    return appHead('FirstSteps') + '<div class="fsteps"><p class="fsay">' + esc(s.say) + '</p>'
      + (body => s.keys.map((k, i) => step(i, body[k])).join(''))({ people: '<div class="fgrid">' + r.people.map(person).join('') + '</div><p><a class="at" href="' + urlOf('suggest') + '">' + esc(W('WhoToFollow')) + '</a></p>',
        tags: r.tags.length ? '<div class="ftags">' + r.tags.map(t => '<span class="ftag"><a class="tag" href="/' + esc(t.hashtag) + '">#' + esc(t.hashtag) + '</a>' + tagFollowBtn(t.hashtag, t.on, 0) + '</span>').join('') + '</div>' : '<p class="dim">' + Hx('SayOpenAnyIntentAndPressFollowAtItsTop8b5u', "Open any {intent} and press {Follow} at its top.") + '</p>',
        ai: '<div class="fgrid">' + r.apps.map(app).join('') + '</div>',
        photo: '<p><button type="button" class="btn small line" data-editme="' + esc(ME.handle) + '">' + pic('EditProfile', 'feather') + '<span>' + esc(W('EditProfile')) + '</span></button></p>',
        intents: '<p><button type="button" class="btn small" data-compose>' + pic('NewIdea', 'feather') + '<span>' + esc(W('NewIdea')) + '</span></button></p>' })
      + '<p class="fend"><a class="btn' + (s.left ? ' line' : '') + '" href="' + urlOf('feed') + '">' + (s.left ? Hx('SaySkipToTheFeed', "Skip to the {feed}") : Hx('SayOpenTheFeed', "Open the {feed}")) + '</a></p></div>';
  };
