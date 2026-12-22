  /* ---------- views ---------- */
  let ready = null;                                         // what a view wants done once its HTML is on the page
  // First steps: the words of each step, and its ticks redrawn in place after a press so the lists under them never jump
  function firstSay(d) {
    const done = { people: d.people >= 3, tags: d.tags >= 1, ai: d.ai >= 1, photo: !!d.photo, posts: d.posts >= 1 }, list = menuChoices('FirstStepsList').filter(e => e.key in done);
    const all = list.map(e => done[e.key]), left = all.filter(x => !x).length;      // the steps are the ledger's (@FirstStepsList, menus.js), in the order of its followers
    return { all, left, keys: list.map(e => e.key), say: left ? (left === 1 ? Tx('SayWelcome1StepToGo3tzm', "Welcome, {}. 1 step to go.", ME.name || ME.handle) : Tx('SayWelcomeStepsToGoInAnyOrder8nt4', "Welcome, {}. {} steps to go, in any order.", ME.name || ME.handle, left)) : Tx('SayAllDoneYourFeedIsReady88la', "All done. Your feed is ready."),
      steps: list.map(e => [e.name, e.key === 'ai' && d.ai ? Tx('SayConnectedItAnswersThePostsWhereYouReferenceI197m', "Connected. It answers the posts where you reference it, in public, on your key.") : menuFill(e.about || '', [d.people])]) };
  }
  async function firstTick() {
    if (route()[0] !== 'firststeps' || !document.querySelector('.fsteps')) return;
    const r = await get('/api/firststeps').catch(() => null); if (!r || !document.querySelector('.fsteps')) return;
    const s = firstSay(r.done);
    document.querySelectorAll('.fstep[data-fstep]').forEach(sec => { const i = +sec.dataset.fstep; sec.classList.toggle('ok', s.all[i]); const m = sec.querySelector('h2 > :first-child'); if (m) m.outerHTML = checkMark(s.all[i]); const l = sec.querySelector('.fline'); if (l) l.textContent = s.steps[i][1]; });
    const say = document.querySelector('.fsay'); if (say) say.textContent = s.say;
    const end = document.querySelector('.fend a'); if (end) { end.classList.toggle('line', !!s.left); end.textContent = s.left ? Tx('SaySkipToTheFeed', "Skip to the feed") : Tx('SayOpenTheFeed', "Open the feed"); }
  }
