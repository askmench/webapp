  /* Genie Tests: what has to hold for the homes Genie looks after, for whoever cleans them, owns them, stays in them and runs them. Below it stands everything Mench Tests checks, so that whoever opens this sees on one page
     whether all of it works. It is drawn as Mench Tests is (apps/3904955.page.js) */
  views.genietests = () => tcPage('GenieTests', 'genietests', r => {
    tcKept = { of: 'GenieTests', at: r.at || r.mench.at, runs: [r.genie, r.mench].filter(x => x && x.groups) }; const part = (x, who) => (x && x.groups ? tcSum(x, who) : '<p class="hint">' + Hx('SayNotLookedAtSinceTheServerStarted4uuc', "Not looked at since the server started.") + '</p>');
    return part(r.genie, Tx('SayGenie', "{Genie}")) + (r.locked ? '' : tcButtons((r.genie.failed || 0) + (r.mench.failed || 0), 'genietests')) + (r.genie.groups ? r.locked ? '<div class="tcgs">' + tcGroups(r.genie.groups) + '</div>' : tcGroups(r.genie.groups) : '')
      + '<h2 class="tch">' + pic('TestCases', 'vial') + '<a href="' + esc(appPath('testcases')) + '">' + esc(W('TestCases')) + '</a></h2>' + part(r.mench, SITE.name) + (r.mench.groups ? r.locked ? '<div class="tcgs">' + tcGroups(r.mench.groups) + '</div>' + notGiven() : tcGroups(r.mench.groups) : '');
  });
