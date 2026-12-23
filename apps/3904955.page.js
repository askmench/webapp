  /* Test Cases (Shervin, 9 December): everything that has to hold for the site and its chain to work, checked as the page
     opens. The groups and the cases are users on the ledger, each shown under its own name and picture: the cases of
     Pages, The API and Sites are the ledger's own apps, endpoints and sites. Who reads the cases is the ledger's to say
     (the app sits under a superpower); everyone else is told how many pass. */
  views.testcases = async () => {
    document.title = W('TestCases') + ' | ' + SITE.name;
    const fresh = tcFresh; tcFresh = false;
    const r = await get('/api/testcases' + (fresh ? '?fresh=1' : '')).catch(() => null);
    if (!r || !r.ok) return appHead('TestCases') + empty(Tx('SayTheTestCasesCouldNotBeRun', "The test cases could not be run"), Tx('SayTryAgainInAMoment4vj6', "Try again in a moment."));
    if (r.never) return appHead('TestCases') + '<div class="tcs"><p class="hint">' + icon('lock') + ' ' + Hx('SayNotCheckedSinceTheServerStartedTheCasesAreCh9fe9', "Not checked since the server started. The cases are checked when an administrator opens this page.") + '</p></div>';
    tcKept = r;
    const whole = !r.failed, sum = '<div class="tcsum' + (whole ? ' ok' : ' bad') + '"><b>' + (whole ? '100' : esc(String(r.healthy))) + '%</b><div><span>' + (whole ? Hx('SayEveryOneOfTheTestCasesPasses8hbz', "Every one of the {} test cases passes.", n(r.total)) : r.failed === 1 ? Hx('Say1OfTestCasesDoesNotPass9tp4', "1 of {} test cases does not pass.", n(r.total)) : Hx('SayOfTestCasesDoNotPass03mo', "{} of {} test cases do not pass.", n(r.failed), n(r.total)))
      + '</span><small>' + Hx('SayCheckedNothingWasWrittenAndNothingWasSent2ucf', "Checked {}. Nothing was written, and nothing was sent.", '' + pmsAgo(r.at) + (r.took ? ' ' + Hx('SayInSeconds1vc9', "in {} seconds", (esc((r.took / 1000).toFixed(1)))) : ''))
      + (r.twice ? ' ' + (r.twice === 1 ? Hx('Say1CasePassedWhenItWasAskedASecondTimeByItself0n8w', "1 case passed when it was asked a second time, by itself: it says what it found the first time.") : Hx('SayCasesPassedWhenTheyWereAskedASecondTimeByThe2c38', "{} cases passed when they were asked a second time, by themselves: each says what it found the first time.", n(r.twice))) : '') + '</small></div></div>';
    if (r.locked) return appHead('TestCases') + '<div class="tcs">' + sum + '<div class="tcgs">' + r.groups.map(g => '<div class="tcg"><h2><span>' + coverIcon(g.cover, 'list-check') + '<a href="/@' + esc(g.handle) + '" data-glance="@' + esc(g.handle) + '">' + esc(g.name) + '</a></span><b class="' + (g.failed ? 'bad' : 'ok') + '">' + n(g.passed) + ' / ' + n(g.passed + g.failed) + '</b></h2></div>').join('') + '</div>'
      + '<p class="hint">' + icon('lock') + ' ' + Hx('SayTheCasesAndWhatEachOneFoundAreReadByAdminist8xuk', "The cases, and what each one found, are read by administrators.") + '</p></div>';
    const row = c => '<li class="tcc' + (c.ok ? '' : ' bad') + '"><span class="tck">' + icon(c.ok ? 'circle-check' : 'circle-xmark') + '</span><span class="tcn">' + coverIcon(c.cover, '') + '<a href="/@' + esc(c.handle) + '" data-glance="@' + esc(c.handle) + '" title="' + esc(c.about || '') + '">' + esc(c.name) + '</a></span>'
      + '<span class="tcw">' + esc(c.says) + '</span></li>';
    const group = g => '<section class="tcg"><h2><span>' + coverIcon(g.cover, 'list-check') + '<a href="/@' + esc(g.handle) + '" data-glance="@' + esc(g.handle) + '">' + esc(g.name) + '</a></span><b class="' + (g.failed ? 'bad' : 'ok') + '">' + n(g.passed) + ' / ' + n(g.cases.length) + '</b></h2>'
      + (g.about ? '<p class="dim tca">' + esc(g.about) + '</p>' : '') + '<ul>' + [...g.cases.filter(c => !c.ok), ...g.cases.filter(c => c.ok)].map(row).join('') + '</ul></section>';
    return appHead('TestCases') + '<div class="tcs">' + sum
      + '<p class="tcb"><button type="button" class="btn small" data-tcagain>' + pic('TestRunAgain', 'redo') + '<span>' + esc(W('TestRunAgain')) + '</span></button>'
      + (r.failed ? '<button type="button" class="btn small line" data-tccopy>' + pic('TestCopyFailures', 'copy') + '<span>' + esc(W('TestCopyFailures')) + '</span></button>' : '') + '</p>'
      + r.groups.map(group).join('') + '</div>';
  };
