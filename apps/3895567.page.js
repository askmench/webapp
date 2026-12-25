  // Moderation: the intents that report something, for the moderators.
  views.reports = async () => {
    document.title = W('moderation') + ' | ' + SITE.name;
    if (!ME || !ME.admin) return appHead('moderation') + empty(Tx('SayForAdministrators', "For {administrators}"), Tx('SayReportsGoToTheModeratorsOfTheSite9w9c', "Reports go to the moderators of the {site}."));
    const r = await get('/api/reports');
    return appHead('moderation') + '<div class="sample">' + Hx('SayEachReportIsAnIntentItsReporterWroteLimitedT9n6g', "Each report is {an intent} its reporter wrote, limited to the moderators. Newest first.") + '</div>'
      + (r.reports.length ? r.reports.map(x => '<a class="rel" href="/' + esc(x.hashtag) + '"><span class="av sq">?</span><div><div class="who"><b>' + esc(x.about) + '</b><span>' + ago(x.time) + '</span></div><div class="ctx"><span class="dim">' + Hx('SayBy46km', "by @{}", esc(x.by.handle)) + '</span></div><div class="val">' + esc(x.title) + '</div></div></a>').join('') : empty(Tx('SayNoReports', "No reports"), Tx('SayNothingHasBeenReported9bmr', "Nothing has been reported.")));
  };
