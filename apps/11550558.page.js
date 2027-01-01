  /* Genie Tests: what has to hold for the homes Genie looks after, for whoever cleans them, owns them, stays in them and runs them. Below it stands everything Mench Tests checks, so that whoever opens this sees on one page
     whether all of it works. It is drawn as Mench Tests is (apps/3904955.page.js) */
  views.genietests = () => tcPage('GenieTests', 'genietests', r => {
    const genie = r.genie || {}, mench = r.mench || {};
    tcKept = { of: 'GenieTests', at: r.at || mench.at, runs: [genie, mench].filter(x => x.groups) };
    const part = (x, who) => x.groups ? tcSum(x, who) : '<p class="hint">' + Hx('SayNotLookedAtSinceTheServerStarted4uuc', "Not looked at since the server started.") + '</p>';
    const groups = x => !x.groups ? '' : r.locked ? '<div class="tcgs">' + tcGroups(x.groups) + '</div>' : tcGroups(x.groups);
    return part(genie, Tx('SayGenie', "{Genie}")) + (r.locked ? '' : tcButtons((genie.failed || 0) + (mench.failed || 0), 'genietests')) + groups(genie)
      + '<h2 class="tch">' + pic('TestCases', 'vial') + '<a href="' + esc(appPath('testcases')) + '">' + esc(W('TestCases')) + '</a></h2>' + part(mench, SITE.name) + groups(mench) + (mench.groups && r.locked ? notGiven('MayRunTestCases') : '');
  });
