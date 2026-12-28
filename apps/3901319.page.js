  // First steps: what a new member can do first, each ticked once it is done, read from the ledger First steps: the
  // words of each step, and its ticks redrawn in place after a press so the lists under them never jump
  function firstSay(d) {
    const done = { people: d.people >= 3, tags: d.tags >= 1, ai: d.ai >= 1, photo: !!d.photo, intents: d.intents >= 1 }, list = menuChoices('FirstStepsList').filter(e => e.key in done);
    const all = list.map(e => done[e.key]), left = all.filter(x => !x).length;      // the steps are the ledger's (@FirstStepsList, menus.js), in the order of its followers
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
  views.firststeps = async () => {
    document.title = W('FirstSteps') + ' | ' + SITE.name;
    if (!ME) return signInFirst();
    const r = await get('/api/firststeps'), s = firstSay(r.done);
    const step = (i, body) => '<section class="fstep' + (s.all[i] ? ' ok' : '') + '" data-fstep="' + i + '"><h2>' + checkMark(s.all[i]) + '<span>' + esc(s.steps[i][0]) + '</span></h2><p class="dim fline">' + esc(s.steps[i][1]) + '</p>' + body + '</section>';
    const person = u => '<div class="frow"><a href="/@' + esc(u.handle) + '" data-glance="@' + esc(u.handle) + '">' + avatar(u) + '<span><b>' + esc(u.name || u.handle) + '</b><small>@' + esc(u.handle) + '</small></span></a>'
      + '<button type="button" class="btn small" data-act="follow" data-entity="' + esc(u.handle) + '" aria-pressed="false">' + esc(W('Follow')) + '</button></div>';
    const app = a => '<div class="frow"><a href="/@' + esc(a.handle) + '">' + avatar(a) + '<span><b>' + esc(a.name) + '</b><small>@' + esc(a.handle) + '</small></span></a>'
      + (a.following ? '<button type="button" class="btn small" data-aiopen="' + esc(a.handle) + '">' + Hx('SayConnect', "Connect") + '</button>' : '<button type="button" class="btn small" data-act="follow" data-ai data-entity="' + esc(a.handle) + '" aria-pressed="false">' + esc(W('Follow')) + '</button>') + '</div>';
    return appHead('FirstSteps') + '<div class="fsteps cards"><p class="fsay across">' + esc(s.say) + '</p>'
      + (body => s.keys.map((k, i) => step(i, body[k])).join(''))({ people: '<div class="fgrid">' + r.people.map(person).join('') + '</div><p><a class="at" href="' + urlOf('suggest') + '">' + esc(W('WhoToFollow')) + '</a></p>',
        tags: r.tags.length ? '<div class="ftags">' + r.tags.map(t => '<span class="ftag"><a class="tag" href="/' + esc(t.hashtag) + '">#' + esc(t.hashtag) + '</a>' + tagFollowBtn(t.hashtag, t.on, 0) + '</span>').join('') + '</div>' : '<p class="dim">' + Hx('SayOpenAnyIntentAndPressFollowAtItsTop8b5u', "Open any {intent} and press {Follow} at its top.") + '</p>',
        ai: '<div class="fgrid">' + r.apps.map(app).join('') + '</div>',
        photo: '<p><button type="button" class="btn small line" data-editme="' + esc(ME.handle) + '">' + pic('EditProfile', 'feather') + '<span>' + esc(W('EditProfile')) + '</span></button></p>',
        intents: '<p><button type="button" class="btn small" data-compose>' + pic('NewIdea', 'feather') + '<span>' + esc(W('NewIdea')) + '</span></button></p>' })
      + '<p class="fend across"><a class="btn' + (s.left ? ' line' : '') + '" href="' + urlOf('feed') + '">' + (s.left ? Hx('SaySkipToTheFeed', "Skip to the {feed}") : Hx('SayOpenTheFeed', "Open the {feed}")) + '</a></p></div>';
  };
