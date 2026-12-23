  /* Background View (Shervin, 12 December 2026): everything the server does by itself, in one place. Each background job
     is a user on the ledger, listed as @BackgroundJobs orders them, one line a job as a loop has one: how it stands, how
     often it runs, when next and when last. Its line opens on what it is, what its last turns came to since this server
     started, and the turns kept on the ledger (a failure, the turn that works again, a run by hand). Above the jobs, how
     the server itself stands. The page reads again every fifteen seconds, and keeps open what was opened. */
  const bgWide = new Set();                                    // the jobs whose line stands open, by key, while the page is open
  const BG_BAD = new Set(['late', 'stuck', 'failing']);
  const BG_DOT = { ok: 'found', running: 'open', late: 'trouble', stuck: 'trouble', failing: 'trouble', waiting: 'never', paused: '' };
  const bgState = st => st === 'ok' ? Tx('SayOnTime', "On time") : st === 'running' ? Tx('SayRunningNow', "Running now") : st === 'late' ? Tx('SayLate', "Late") : st === 'stuck' ? Tx('SayStuck', "Stuck") : st === 'failing' ? Tx('SayFailing', "Failing") : st === 'waiting' ? Tx('SayWaitingForTheServerToStart', "Waiting for the server to start") : st === 'paused' ? Tx('SayPaused', "Paused") : st;
  // how long something took, and how long ago something began, said shortly: "340 ms", "1.2 s", "4 min", "3 h"
  const bgSpan = ms => { ms = Math.max(0, Number(ms) || 0); return ms < 1000 ? Tx('SayMs502x', "{} ms", Math.round(ms)) : ms < 90000 ? Tx('SayS4n1c', "{} s", (ms / 1000).toFixed(ms < 10000 ? 1 : 0)) : ms < 5400000 ? Tx('SayMin1ukc', "{} min", Math.round(ms / 60000)) : ms < 172800000 ? Tx('SayH37at', "{} h", Math.round(ms / 3600000)) : Tx('SayD91ks', "{} d", Math.round(ms / 86400000)); };
  const bgOften = ms => ms < 60000 ? Tx('SayEveryS9np8', "Every {} s", Math.round(ms / 1000)) : ms < 3600000 ? Tx('SayEveryMin6vab', "Every {} min", Math.round(ms / 60000)) : Tx('SayEveryH6qbt', "Every {} h", Math.round(ms / 360000) / 10);
  // a moment of today with its seconds; an earlier day with its date
  const bgClock = t => { const d = new Date(t); return Math.abs(Date.now() - d.getTime()) < 72000000 ? d.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit', second: '2-digit' }) : loopWhen(t); };
  // what a turn came to, as words
  const bgSaid = e => e.state === 'failed' ? Tx('SayNotDone8zc0', "not done: {}", e.said) : e.state === 'did' ? e.said : e.state === 'paused' ? Tx('SayPassedOverItIsPaused4wge', "passed over: it is paused") : Tx('SayNothingToDo07oc', "nothing to do");
  // one turn since this server started: when, how long it took (or how many turns in a row had nothing to do), what it came to
  const bgTurn = e => {
    const st = e.state === 'did' ? 'found' : e.state === 'failed' ? 'trouble' : 'none', many = e.n > 1;
    const said = e.state === 'failed' ? '<b class="lvlab">' + Hx('SayNotDone', "Not done") + '</b> ' + esc(e.said) : e.state === 'did' ? esc(e.said) : e.state === 'paused' ? Hx('SayPassedOverItIsPaused6v2p', "Passed over: it is paused") : Hx('SayNothingToDo', "Nothing to do");
    return '<li class="lv ' + st + '"><span class="lvdot"></span><time datetime="' + esc(e.at) + '">' + esc(bgClock(e.at)) + '</time>'
      + '<span class="lvby">' + (many ? Hx('SayTurns9ycy', "{} turns", n(e.n)) : esc(bgSpan(e.ms))) + '</span>'
      + '<span class="lvsaid">' + said + (e.by ? ' <a class="dim" href="/@' + esc(e.by) + '">' + Hx('SayRunByHandBy7m6i', "run by hand by {}", '@' + esc(e.by)) + '</a>' : '') + '</span></li>';
  };
  // one turn kept on the ledger: a view of the job, written by who started it
  const bgView = v => '<li class="lv ' + esc(v.state) + '"><span class="lvdot"></span><time datetime="' + esc(v.at) + '">' + esc(loopWhen(v.at)) + '</time>'
    + (v.hand ? '<a class="lvby" href="/@' + esc(v.by.handle) + '" data-glance="@' + esc(v.by.handle) + '" title="' + esc(Tx('SayRunByHandBy7fx6', "Run by hand by {}", v.by.name)) + '">' + avatar(v.by, 's') + '<span>' + esc(v.by.name) + '</span></a>'
      : '<span class="lvby" title="' + esc(Tx('SayRunWhenItsTimeCame', "Run when its time came")) + '">' + pic('BackgroundView', 'gear') + '<span>' + esc(W('BackgroundView')) + '</span></span>')
    + '<span class="lvsaid">' + (v.state === 'trouble' ? '<b class="lvlab">' + Hx('SayNotDone', "Not done") + '</b> ' + esc(v.said) : v.said ? esc(v.said) : Hx('SayNothingToDo', "Nothing to do")) + '</span></li>';
  const bgTile = (label, value, sub, bad, href) => '<div class="bgt' + (bad ? ' bad' : '') + '"><small>' + label + '</small><b>' + (href ? '<a href="' + esc(href) + '">' + value + '</a>' : value) + '</b><span>' + sub + '</span></div>';
  function bgHTML(r) {
    const s = r.server || {}, L = r.loops, mb = v => n(Math.round((Number(v) || 0) / 1048576));
    const mem = s.memory || { used: 0, heap: 0, most: 0 }, part = mem.most ? Math.round(mem.used * 100 / mem.most) : 0, lag = s.lag || { max: 0, mean: 0, samples: 0 }, a = s.answers || { total: 0, bad: 0, minutes: 15, last: [] }, t = s.tests;
    const up = Date.now() - new Date(s.started).getTime(), need = r.jobs.filter(j => BG_BAD.has(j.state)).length, paused = r.jobs.filter(j => j.state === 'paused').length;
    // how the server itself stands: what Test Cases checks of it, said here as it is now
    const tile = { server: bgTile(esc(menuSay('ServerFacts', 'server')), s.whole ? Hx('SayUp09te', "Up {}", esc(bgSpan(up))) : Hx('SayStarting', "Starting"), Hx('SayCodeServer2rv4', "code {} · server {}", esc(s.code || '–'), esc(s.instance || '–')) + (s.whole ? ' · ' + Hx('SayItsStartTook4i1s', "its start took {}", esc(bgSpan(new Date(s.whole).getTime() - new Date(s.started).getTime()))) : ' · ' + Hx('SayItBegan539b', "it began {}", esc(agoWords(s.started)))), !s.whole && up > 600000),
      memory: bgTile(esc(menuSay('ServerFacts', 'memory')), Hx('SayOfMB3qkd', "{} of {} MB", mb(mem.used), mb(mem.most)), Hx('SayInUseMBHeldByTheCode6iz5', "{}% in use · {} MB held by the code", part, mb(mem.heap)), part > 90),
      held: bgTile(esc(menuSay('ServerFacts', 'held')), lag.samples ? Hx('SayMsAtMost9mfj', "{} ms at most", n(lag.max)) : '–', lag.samples ? Hx('SayMsOnAverageInTheLastMinute94wj', "{} ms on average, in the last minute", n(lag.mean)) : Hx('SayNotMeasuredYet', "Not measured yet"), lag.max > 5000 || lag.mean > 250),
      answers: bgTile(esc(menuSay('ServerFacts', 'answers')), n(a.total), (a.bad ? (a.bad === 1 ? Hx('Say1Error4vir', "1 error") : Hx('SayErrors4xug', "{} errors", n(a.bad))) + (a.last.length ? ': ' + esc(a.last.map(e => e.status + ' ' + e.path).join(', ')) : '') : Hx('SayNoErrors', "No errors")) + ' · ' + Hx('SayInTheLastMin3s9d', "in the last {} min", n(a.minutes)), a.bad >= 5 && a.bad > a.total * 0.02),
      tests: bgTile(esc(menuSay('ServerFacts', 'tests')), t ? Hx('SayOfPass55n3', "{} of {} pass", n(t.passed), n(t.total)) : '–', t ? Hx('SayChecked67ue', "Checked {}", esc(agoWords(t.at))) : Hx('SayNotCheckedSinceThisServerStarted', "Not checked since this server started"), !!(t && t.failed), urlOf('testcases')),
      loops: L ? bgTile(esc(menuSay('ServerFacts', 'loops')), L.loops === 1 ? Hx('Say1Loop61ru', "1 loop") : Hx('SayLoops0o5x', "{} loops", n(L.loops)), [L.paused ? Hx('SayPaused3i1f', "{} paused", n(L.paused)) : '', Hx('SayRunningNow299o', "{} running now", n(L.open)), L.cut ? Hx('SayRunAgainAfterBeingCutOff6i39', "{} run again after being cut off", n(L.cut)) : '', L.madeUp ? Hx('SayMadeUpAfterARestart1yy8', "{} made up after a restart", n(L.madeUp)) : '',
        L.waiting.length ? Hx('SayCutOffAndNotRunAgain7ept', "cut off and not run again: {}", esc(L.waiting.map(h => '#' + h).join(', '))) : ''].filter(Boolean).join(' · '), L.waiting.length > 0, urlOf('loops')) : '' };
    const tiles = menuChoices('ServerFacts').map(e => tile[e.key] || '');
    const one = j => {
      const key = j.key.toLowerCase(), open = bgWide.has(key) || bgWide.has(String(j.handle).toLowerCase()), st = j.state, h = esc(j.handle), last = j.last, stSaid = bgState(st), c = j.counts, timed = j.every > 0;
      const lastSaid = !last ? Tx('SayItHasNotHadATurnSinceThisServerStarted', "It has not had a turn since this server started") : Tx('SayLastTurn0qtm', "Last turn {}", agoWords(last.at)) + ' · ' + new Date(last.at).toLocaleString() + ': ' + bgSaid(last);
      const next = st === 'paused' ? '<span class="lpnext paused"' + (j.paused ? ' title="' + esc(Tx('SayPausedBy6sxo', "Paused {} by @{}", loopWhen(j.paused.at), j.paused.by)) + '"' : '') + '>' + icon('pause') + '<span>' + Hx('SayPaused', "Paused") + '</span></span>'
        : j.next ? '<span class="lpnext" tabindex="0" title="' + esc(Tx('SayNextTurn1t8i', "Next turn {}", bgClock(j.next))) + '">' + Hx('SayIn2tg4', "in {}", esc(loopUntil(j.next))) + '</span>' : '<span class="lpnext dim">–</span>';
      const often = j.every > 0 ? '<span class="lpof">' + esc(bgOften(j.every)) + '</span>' : '<span class="lpof dim">' + Hx('SayAtAStart', "At a start") + '</span>';
      const line = '<div class="lpl"><span class="lpn"><span class="lpdot ' + (BG_DOT[st] || '') + '" role="img" title="' + esc(stSaid) + '" aria-label="' + esc(stSaid) + '"></span>'
          + '<a class="lpt" href="/@' + h + '" data-glance="@' + h + '">' + coverIcon(j.cover, 'gear') + '<span>' + esc(j.name) + '</span></a>'
          + '<span class="lps' + (BG_BAD.has(st) ? ' bad' : '') + '">' + (st === 'ok' ? '' : st === 'waiting' ? Hx('SayWaiting', "Waiting") : esc(stSaid)) + '</span></span>'
        + often + next + '<span class="lpwhen" tabindex="0" title="' + esc(lastSaid) + '" aria-label="' + esc(lastSaid) + '">' + esc(last ? ago(last.at) || Tx('SayNow3bn6', "now") : '–') + '</span>'
        + '<span class="pmsb"><button type="button" class="pmsib pmstg" data-jobwide="' + h + '" aria-expanded="' + open + '" title="' + esc(Tx('SayDetails', "Details")) + '" aria-label="' + esc(Tx('SayDetails', "Details")) + '">' + icon('chevron-down') + '</button></span></div>';
      // what stands in its way, said before anything else
      const why = st === 'late' ? Hx('SayItsTimeCameAndItHasNotHadItsTurnItsLastWas43wg', "Its time came and it has not had its turn. Its last was {}.", esc(last ? agoWords(last.at) : Tx('SayNever3vdz', "never")))
        : st === 'stuck' ? Hx('SayOneTurnHasBeenGoingSinceFarLongerThanATurnOf5vp2', "One turn has been going since {}, far longer than a turn of it should take.", esc(j.since ? bgClock(j.since) : '–'))
        : st === 'failing' ? (c ? Hx('SayItsLastTurnsFailed6g9x', "Its last {} turns failed: {}", n(c.row), esc((j.lastFail && j.lastFail.said) || '')) : esc((last && last.said) || ''))
        : '';
      const wait = st === 'waiting' ? Hx('SayItIsSetGoingOnceTheServerHasFinishedStarting73i5', "It is set going once the server has finished starting.") : '';
      const where = j.kept ? Hx('SayManagedIn1efd', "Managed in {}", '<a class="u" href="' + esc(urlOf('pms')) + '">' + esc(W('PMSImporter')) + '</a>') : j.single ? Hx('SayOneServerAtATime', "One server at a time") : j.every > 0 ? Hx('SayOnEveryServer', "On every server") : '';
      const details = '<div class="lpd"' + (open ? '' : ' hidden') + '>'
        + (j.about ? '<p class="bgabout">' + esc(j.about) + '</p>' : '')
        + '<p class="lwhen">' + (j.every > 0 ? '<code>' + esc(bgOften(j.every)) + '</code>' : '') + (where ? '<span>' + where + '</span>' : '')
          + (j.paused ? '<span class="lpaused">' + icon('pause') + '<span>' + Hx('SayPausedByItIsPassedOverUntilItIsResumed1jbx', "Paused {} by {}: it is passed over until it is resumed", esc(loopWhen(j.paused.at)), '<a href="/@' + esc(j.paused.by) + '">@' + esc(j.paused.by) + '</a>') + '</span></span>'
            : j.next ? '<span class="dim">' + Hx('SayNext6klq', "Next: {}", esc(bgClock(j.next))) + '</span>' : '') + '</p>'
        + (why ? '<p class="bgbad">' + icon('circle-xmark') + '<span>' + why + '</span></p>' : wait ? '<p class="bgcounts dim">' + wait + '</p>' : '')
        + (c && timed ? '<p class="bgcounts dim">' + (c.turns === 1 ? Hx('SaySinceThisServerStarted1Turn5bjj', "Since this server started: 1 turn") : Hx('SaySinceThisServerStartedTurns74tz', "Since this server started: {} turns", n(c.turns))) + ' · ' + Hx('SayDidSomethingHadNothingToDoFailed3r5e', "{} did something, {} had nothing to do, {} failed", n(c.did), n(c.none), n(c.failed))
            + (c.passed ? ' · ' + Hx('SayPassedOverBecauseTheTurnBeforeWasStillGoing7vg8', "{} passed over because the turn before was still going", n(c.passed)) : '') + (c.elsewhere ? ' · ' + Hx('SayLeftToAnotherServer3ejy', "{} left to another server", n(c.elsewhere)) : '') + '</p>'
          : j.kept && last && last.said ? '<p class="bgcounts dim">' + esc(last.said) + '</p>' : '')
        + (j.kept ? '' : (timed ? '<section class="lviews"><h3 class="lvh">' + icon('clock') + '<span>' + Hx('SayTurnsSinceThisServerStarted', "Turns since this server started") + '</span></h3>'
            + (j.log.length ? '<ul class="lvl">' + j.log.slice(0, 12).map(bgTurn).join('') + '</ul>' : '<p class="dim lnone">' + Hx('SayNoneYet39id', "None yet.") + '</p>') + '</section>' : '')
          + '<section class="lviews"><h3 class="lvh">' + pic('BackgroundView', 'gear') + '<span>' + Hx('SayKeptOnTheLedger', "Kept on the ledger") + '</span><b>' + n(j.views.length) + '</b><small class="dim">' + (j.every > 0 ? Hx('SayAFailureTheTurnThatWorksAgainARunByHand7xwx', "A failure, the turn that works again, a run by hand") : Hx('SayEachStartOfAServer', "Each start of a server")) + '</small></h3>'
            + (j.views.length ? '<ul class="lvl kept">' + j.views.map(bgView).join('') + '</ul>' : '<p class="dim lnone">' + Hx('SayNothingKeptYet8zlf', "Nothing kept yet.") + '</p>') + '</section>')
        + '<div class="lbtns">' + (j.can.run ? '<button type="button" class="btn small line" data-jobrun="' + h + '">' + pic('RunJobNow', 'play') + '<span>' + esc(W('RunJobNow')) + '</span></button>' : '')
          + (j.can.pause ? st === 'paused' ? '<button type="button" class="btn small line" data-jobgo="' + h + '">' + pic('ResumeJob', 'play') + '<span>' + esc(W('ResumeJob')) + '</span></button>'
              : '<button type="button" class="btn small line" data-jobpause="' + h + '">' + pic('PauseJob', 'pause') + '<span>' + esc(W('PauseJob')) + '</span></button>' : '')
          + '<a class="btn small line" href="/@' + h + '">' + Hx('SayOpenItOnTheLedger', "Open it on the ledger") + '</a></div></div>';
      return '<article class="loop' + (open ? ' open' : '') + (st === 'paused' ? ' paused' : '') + '" data-job="' + esc(key) + '">' + line + details + '</article>';
    };
    const lastName = Tx('SayLastTurn', "Last turn");
    return '<p class="say">' + esc((r.app && r.app.about) || (word('BackgroundView') || {}).about || '') + '</p>'
      + '<div class="bgsum">' + tiles.join('') + '</div>'
      + '<div class="lph"><span class="lphn">' + pic('BackgroundJobs', 'list-check') + '<span>' + (r.jobs.length === 1 ? Hx('Say1Job3142', "1 job") : Hx('SayJobs5qgh', "{} jobs", n(r.jobs.length))) + '</span>'
        + (need ? '<small class="bad">' + (need === 1 ? Hx('Say1NeedsALook1s1c', "1 needs a look") : Hx('SayNeedALook32j0', "{} need a look", n(need))) + '</small>' : '') + (paused ? '<small class="dim">' + Hx('SayPaused3i1f', "{} paused", n(paused)) + '</small>' : '') + '</span>'
        + '<span class="lphl">' + Hx('SayRuns', "Runs") + '</span><span class="lphc">' + Hx('SayNext', "Next") + '</span><span class="lphc cnxclock" tabindex="0" title="' + esc(lastName) + '" aria-label="' + esc(lastName) + '">' + icon('clock') + '</span><span></span></div>'
      + '<div class="lps0">' + r.jobs.map(one).join('') + '</div>'
      + '<p class="hint bghow">' + Hx('SayEveryTurnThatDidSomethingOrFailedIsALineOfTh9x53', "Every turn that did something or failed is a line of the server's log, marked [jobs], with how long it took. Once in ten minutes the log says how every job stands, and how the server does.") + '</p>';
  }
  // read again while the page is open, unless someone is in the middle of something on it
  async function bgTick() {
    if (document.hidden || route()[0] !== 'backgroundview' || !$('bgv') || $('bgv').querySelector('button:disabled') || document.querySelector('dialog[open]') || window.getSelection().toString()) return;
    const r = await get('/api/background').catch(() => null);
    if (!r || !r.ok || r.locked || route()[0] !== 'backgroundview' || !$('bgv') || window.getSelection().toString()) return;
    const at = document.activeElement && document.activeElement.closest ? document.activeElement.closest('#bgv [data-jobwide]') : null;
    $('bgv').innerHTML = bgHTML(r);
    if (at) { const again = $('bgv').querySelector('[data-jobwide="' + at.dataset.jobwide + '"]'); if (again) again.focus({ preventScroll: true }); }
  }
  document.addEventListener('click', async e => {
    const card = e.target.closest('[data-job]'); if (!card) return;
    const run = e.target.closest('[data-jobrun]'), stop = e.target.closest('[data-jobpause]'), go = e.target.closest('[data-jobgo]');
    if (!run && !stop && !go) {                              // its line opens on what stands under it, or closes; the page is not drawn again
      const t = e.target.closest('[data-jobwide]'), row = !t && !e.target.closest('a, button') && e.target.closest('.lpl'); if (!t && !row) return;
      e.preventDefault();
      const open = !card.classList.contains('open'); if (open) bgWide.add(card.dataset.job); else bgWide.delete(card.dataset.job);
      card.classList.toggle('open', open);
      const d = card.querySelector('.lpd'), b = card.querySelector('[data-jobwide]'); if (d) d.hidden = !open; if (b) b.setAttribute('aria-expanded', String(open));
      return;
    }
    e.preventDefault();
    const btn = run || stop || go, job = btn.dataset.jobrun || btn.dataset.jobpause || btn.dataset.jobgo, name = (card.querySelector('.lpt span') || {}).textContent || job;
    // pausing stops something the site does by itself, so it is asked once more; running it and setting it going again are not
    if (stop && !(await sure(Tx('SayPause6x07', "Pause {}?", name), Tx('SayPauseIt', "Pause it"), Tx('SayEveryServerPassesItOverWhenItsTimeComesUntil5xo9', "Every server passes it over when its time comes, until it is resumed. Running it by hand still works.")))) return;
    btn.disabled = true;
    const r = await post(run ? '/api/background/run' : '/api/background/pause', run ? { job } : { job, pause: !!stop }).catch(() => null);
    btn.disabled = false;
    if (!r || !r.ok) return toast((r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"));
    const e2 = r.run;
    toast(stop ? Tx('SayPaused', "Paused") : go ? Tx('SayItRunsOnItsTimesAgain', "It runs on its times again") : !e2 ? Tx('SayItRan', "It ran") : e2.state === 'failed' ? Tx('SayNotDone8sxc', "Not done: {}", e2.said) : e2.state === 'busy' ? Tx('SayItIsRunningNowTryAgainOnceThatTurnHasEnded5ifb', "It is running now. Try again once that turn has ended") : e2.state === 'elsewhere' ? Tx('SayAnotherServerIsAtItNow', "Another server is at it now")
      : e2.state === 'did' ? e2.said : Tx('SayItRanAndHadNothingToDo', "It ran and had nothing to do"));
    if (route()[0] === 'backgroundview') bgTick();
  });
  /* Background View (Shervin, 12 December 2026): what the server does by itself, for administrators: every background
     job with how it stands, and the server's own state above them. See bgHTML. */
  views.backgroundview = async () => {
    document.title = W('BackgroundView') + ' | ' + SITE.name;
    if (!ME) return signInFirst();
    const r = await get('/api/background').catch(() => null);
    if (!r || !r.ok) return appHead('BackgroundView') + empty(Tx('SayTheBackgroundJobsCouldNotBeRead', "The background jobs could not be read"), Tx('SayTryAgainInAMoment4vj6', "Try again in a moment."));
    if (r.locked) return appHead('BackgroundView') + '<div class="loops bgv"><p class="say">' + esc((r.app && r.app.about) || (word('BackgroundView') || {}).about || '') + '</p><p class="hint">' + icon('lock') + ' ' + Hx('SayBackgroundJobsAreReadAndManagedByAdministrat4ll0', "Background jobs are read and managed by administrators.") + '</p></div>';
    const asked = new URLSearchParams(location.search).get('job'); if (asked) bgWide.add(asked.replace(/^@/, '').toLowerCase());      // /backgroundview?job=… opens that one
    ready = () => { live = setInterval(bgTick, 15000); };
    return appHead('BackgroundView') + '<div class="loops bgv" id="bgv">' + bgHTML(r) + '</div>';
  };
