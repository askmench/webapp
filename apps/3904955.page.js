  /* Mench Tests, born @TestCases: everything that has to hold for the site and Mench to work, as the last run found it. The groups and
     the cases are entities on Mench, each shown under its own name and picture: the cases of Pages, The API and Sites
     are Mench's own apps, endpoints and sites. Who reads the cases is Mench's to say (the app sits under a
     superpower); everyone else is told how many pass. */
  // The last fourteen days, each a square: green where nothing failed, amber where something did, red where ten cases or more did. turns: [[when, how
  // many failed]], one for each time that changed. What stood is taken to have stood until the next; a few minutes are a deploy, and count for nothing
  function tcDays(turns) {
    if (!turns || !turns.length) return '';
    const now = Date.now(), out = [], day = new Date(); day.setHours(0, 0, 0, 0);
    for (let k = 13; k >= 0; k--) {
      const from = new Date(day); from.setDate(from.getDate() - k); const to = new Date(from); to.setDate(to.getDate() + 1); let some = 0, many = 0;
      turns.forEach(([at, bad], i) => { const a = Math.max(at, +from), b = Math.min(i + 1 < turns.length ? turns[i + 1][0] : now, +to, now); if (bad && b > a) { some += b - a; if (bad >= decides('ChecksThatAreMany')) many += b - a; } });
      const known = turns[0][0] < +to, name = from.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' }), h = ms => ms < 5400000 ? Tx('SayMinutes2lp1', "{} minutes", Math.round(ms / 60000)) : Tx('SayHours4y4x', "{} hours", (ms / 3600000).toFixed(1));
      const kind = !known ? 'none' : many >= 600000 ? 'many' : some >= 600000 ? 'some' : 'fine';
      out.push('<li class="' + kind + '" title="' + esc(name + ': ' + (kind === 'none' ? Tx('SayNotLookedAtYet787o', "not looked at yet") : kind === 'fine' ? Tx('SayNothingFailed1slv', "nothing failed") : Tx('SaySomethingFailedFor3fap', "something failed for {}", h(some)) + (many >= 60000 ? ', ' + Tx('SayTenCasesOrMoreFor85f6', "ten cases or more for {}", h(many)) : ''))) + '"><i></i><small>' + from.getDate() + '</small></li>');
    }
    return '<div class="tcd"><small>' + Hx('SayTheLast14Days8wz6', "The last 14 days") + '</small><ol>' + out.join('') + '</ol></div>';
  }
  /* A page of tests, of Mench (@TestCases) or of the homes Genie looks after (apps/11550558.page.js): one line that says how all stands, what is asked the most with one figure each, the last two weeks, and below it every part, folded
     where all of it passes. `of`: the app the page is of, by the handle it was born with; `who`: what is well or not, in a few words */
  // one line that says it. r: a run as apps/3904955.js gives it, or only its numbers
  function tcSum(r, who) {
    const whole = !r.failed, folk = (r.groups.find(g => (g.cases || []).some(c => c.figure)) || {}).cases || [];
    return '<section class="tcsum' + (whole ? r.waits ? ' waits' : '' : ' fails') + '"><div class="tcs1"><span class="tcs0">' + icon(whole ? 'circle-check' : 'circle-xmark') + '</span><div><b>' + (whole ? Hx('SayIsHealthy0b7b', "{} is healthy", esc(who)) : Hx('SayIsNotWell2n82', "{} is not well", esc(who))) + '</b>'
      + '<span>' + (whole ? Hx('SayEveryOneOfTheTestsPasses8qmz', "Every one of the {} tests passes.", n(r.total)) : r.failed === 1 ? Hx('Say1OfTestsDoesNotPass14t5', "1 of {} tests does not pass.", n(r.total)) : Hx('SayOfTestsDoNotPass4ci2', "{} of {} tests do not pass.", n(r.failed), n(r.total)))
      + (r.waits ? ' ' + (r.waits === 1 ? Hx('Say1WaitsForSomebody9m5f', "1 waits for somebody.") : Hx('SayWaitForSomebody5gk7', "{} wait for somebody.", n(r.waits))) : '')
      + (r.told ? ' ' + Hx('SayAdministratorsWereToldByEmailItBegan6zf4', "{Administrators} were told by email. It began {}.", '' + pmsAgo(r.told.since)) : '') + '</span>'
      + '<small>' + Hx('SayChecked2tod', "Checked {}.", '' + pmsAgo(r.at) + (r.took ? ' ' + Hx('SayInSeconds1vc9', "in {} seconds", (esc((r.took / 1000).toFixed(1)))) : ''))
      + (r.twice ? ' ' + (r.twice === 1 ? Hx('Say1PassedWhenItWasAskedASecondTimeByItselfItSa2gkh', "1 passed when it was asked a second time, by itself: it says what it found the first time.") : Hx('SayPassedWhenTheyWereAskedASecondTimeByThemselv1r4n', "{} passed when they were asked a second time, by themselves: each says what it found the first time.", n(r.twice))) : '') + '</small></div></div>'
      + (folk.length ? '<ul class="tcf">' + folk.map(c => '<li class="' + (c.ok ? c.waits ? 'waits' : 'fine' : 'fails') + '" title="' + esc(c.says) + '">' + coverIcon(c.cover, '') + '<b>' + (esc(c.figure || '') || icon(c.ok ? 'check' : 'circle-xmark')) + '</b><small>' + esc(c.name) + '</small></li>').join('') + '</ul>' : '')
      + tcDays(r.turns) + '</section>';
  }
  const tcRow = c => '<li class="tcc' + (c.ok ? c.waits ? ' waits' : c.unseen ? ' unseen' : '' : ' bad') + '"><span class="tck">' + icon(c.ok ? c.waits || c.unseen ? 'hourglass-half' : 'circle-check' : 'circle-xmark') + '</span><span class="tcn">' + coverIcon(c.cover, '') + '<a href="/@' + esc(c.handle) + '" data-glance="@' + esc(c.handle) + '" title="' + esc(c.about || '') + '">' + esc(c.name) + '</a></span><span class="tcw">' + tcSays(c.says) + '</span></li>';
  // what a case found, with each @Handle and #Hashtag it names a link to it
  const tcSays = says => esc(says).replace(/(^|[\s(])([@#])([A-Za-z0-9]{2,55})(?![A-Za-z0-9_])/g, (all, before, sign, name) => before + '<a href="/' + (sign === '@' ? '@' : '') + name + '" data-glance="' + sign + name + '">' + sign + name + '</a>');
  // a part that passes is one line, and opens on a press; one where something fails is open, with what fails first and what waits for somebody after it
  function tcGroup(g) {
    const head = '<span>' + coverIcon(g.cover, 'list-check') + '<a href="/@' + esc(g.handle) + '" data-glance="@' + esc(g.handle) + '">' + esc(g.name) + '</a></span><b class="' + (g.failed ? 'bad' : g.waits ? 'waits' : 'ok') + '">' + n(g.passed) + ' / ' + n(g.passed + g.failed) + '</b>'; if (!g.cases) return '<div class="tcg"><h2>' + head + '</h2></div>';
    const order = c => (c.ok ? c.waits ? 1 : 2 : 0);
    return '<details class="tcg"' + (g.failed || g.waits ? ' open' : '') + '><summary>' + head + '</summary>' + (g.about ? '<p class="dim tca">' + esc(g.about) + '</p>' : '') + '<ul>' + [...g.cases].sort((a, b) => order(a) - order(b)).map(tcRow).join('') + '</ul></details>';
  }
  const tcGroups = list => [...list].sort((a, b) => (a.failed ? 0 : a.waits ? 1 : 2) - (b.failed ? 0 : b.waits ? 1 : 2)).map(tcGroup).join('');
  const tcButtons = (failed, at) => '<p class="tcb"><button type="button" class="btn small" data-tcagain="' + esc(at) + '">' + pic('TestRunAgain', 'redo') + '<span>' + esc(W('TestRunAgain')) + '</span></button>' + (failed ? '<button type="button" class="btn small line" data-tccopy>' + pic('TestCopyFailures', 'copy') + '<span>' + esc(W('TestCopyFailures')) + '</span></button>' : '') + '</p>';
  async function tcPage(of, at, draw) {
    document.title = W(of) + ' | ' + SITE.name; const r = await get('/api/' + at).catch(() => null);
    if (!r || !r.ok) return appHead(of) + empty(Tx('SayTheTestsCouldNotBeRun', "The tests could not be run"), Tx('SayTryAgainInAMoment4vj6', "Try again in a moment."));
    if (r.running) { tcWait(at); return appHead(of) + '<div class="tcs"><p class="hint">' + pic('TestRunAgain', 'redo') + ' ' + Hx('SayTheTestsAreRunningWhatTheyFoundStandsHereInA3xfj', "The tests are running. What they found stands here in about half a minute.") + '</p></div>'; }
    if (r.never) return appHead(of) + '<div class="tcs"><p class="hint">' + icon('lock') + ' ' + Hx('SayNotLookedAtSinceTheServerStartedTheTestsAreR1n4j', "Not looked at since the server started. The tests are run when somebody who may run them opens this page.") + '</p></div>';
    return appHead(of) + '<div class="tcs">' + draw(r) + '</div>';
  }
  views.testcases = () => tcPage('TestCases', 'testcases', r => { tcKept = { of: 'TestCases', at: r.at, runs: [r] };
    return tcSum(r, SITE.name) + (r.locked ? '<div class="tcgs">' + tcGroups(r.groups) + '</div>' + notGiven('MayRunTestCases') : tcButtons(r.failed, 'testcases') + tcGroups(r.groups)); });
  // Run Again checks every case afresh; Copy What Failed puts the cases that did not pass, each with what it
  // found, on the clipboard as plain text, for whoever will put them right. tcKept: { of: the app, at: when, runs: the runs on the page }
  let tcKept = null, tcTurn = 0;
  // Asks every two seconds until the run that goes on is done (`how`: '?fresh=1' begins one), and draws the page then. Somebody who went to another page meanwhile, or pressed again, is left alone
  async function tcWait(at, how = '?going=1') {
    const mine = ++tcTurn; let r = { running: true };
    for (let first = true; r && r.running; first = false) { if (!first || how === '?going=1') await new Promise(done => { setTimeout(done, 2000); }); if (mine !== tcTurn || route()[0] !== at) return; r = await get('/api/' + at + (first ? how : '?going=1')).catch(() => null); }
    if (mine === tcTurn && route()[0] === at) render();
  }
  document.addEventListener('click', async e => {
    const again = e.target.closest('[data-tcagain]'), copy = e.target.closest('[data-tccopy]');
    if (again) { if (again.disabled) return; again.disabled = true; again.querySelector('span').textContent = Tx('SayRunning2gjr', "Running…"); return tcWait(again.dataset.tcagain, '?fresh=1'); }
    if (copy && tcKept) {
      const runs = tcKept.runs.filter(r => r.groups.some(g => g.cases)), lines = runs.flatMap(r => r.groups.flatMap(g => (g.cases || []).filter(c => !c.ok).map(c => '- ' + g.name + ' › ' + c.name + ' (@' + c.handle + '): ' + c.says)));
      const text = SITE.name + ', ' + W(tcKept.of) + ', ' + new Date(tcKept.at).toISOString() + ': ' + Tx('SayOfDoNotPass5ool', "{} of {} do not pass", runs.reduce((k, r) => k + r.failed, 0), runs.reduce((k, r) => k + r.total, 0)) + '\n' + lines.join('\n');
      try { await navigator.clipboard.writeText(text); toast(Tx('SayCopied', "Copied")); } catch (err) { toast(Tx('SayCopyingIsNotAllowedHere', "Copying is not allowed here")); }
    }
  });
