  /* ---------- PMS Importer: connecting, previewing, importing, reading back, removing ---------- */
  let pmsSeen = null, pmsTimer = 0, agSeen = null;      // agSeen: the AI models of Connectors' first group, as /api/agents last said
  // A connection is one line (Shervin, 9 December, 12:45 pm): its name, which opens its user; what is under way or what it
  // holds, in a few words; and a button for everything that can be done with it. The rest (the kinds it brought in, its
  // loops, a preview or an import as it goes) stands under the line, closed until it is opened or a preview starts. Drawn
  // in the app and on the page of the app it connects to; `shared` is one another member made, which is read and nothing else.
  const pmsWide = new Set();                                   // the connections whose details stand open, by handle in small letters: kept while the page is open
  const pmsTip = label => ' title="' + label + '" aria-label="' + label + '"';
  // What its line says of a connection: what is under way, what is wrong, or when it last took something in and what it holds.
  const pmsState = (c, run, shared = false) => {
    run = shared ? null : run === undefined ? c.run : run;
    const bad = t => '<span class="bad">' + icon('circle-xmark') + ' ' + t + '</span>', of = run ? [n(run.done), n(run.of)] : [];
    // a run the clock started is not news: the line says so only while something is brought in for the first time
    if (run && run.state === 'running' && run.how !== 'sync') return '<span class="pmsdot"></span> ' + (run.what !== 'import' ? Hx('SayReadingOfKinds9ka4', "Reading: {} of {} kinds", of[0], of[1]) : Hx('SayBringingInOfKinds60cg', "Bringing in: {} of {} kinds", of[0], of[1]));
    if (!shared && c.signin && c.company) return '<button type="button" class="u bad" data-pmssignin="' + esc(c.handle) + '">' + Hx('SaySignInAtToFinish6jsn', "Sign in at {} to finish", (esc(c.pms ? c.pms.name : ''))) + '</button>';
    // (what an administrator decided of its app's request: approved and being built, or declined; until then it waits)
    if (!shared && !c.reads) return c.decided === 'approved' ? '<span class="pmsinit pmsyes" title="' + Hx('SayAnAdministratorApprovedThisRequestItsConnect8qgp', "An administrator approved this request. Its connector is being built, and this connection starts working once it is") + '">' + icon('circle-check') + ' ' + Hx('SayApprovedBeingBuilt1iry', "Approved, being built") + '</span>'
      : c.decided === 'declined' ? '<span class="pmsinit pmsno" title="' + Hx('SayAnAdministratorDeclinedThisRequestTheConnect5tww', "An administrator declined this request. The connection reads nothing. Asking for the app again starts a new review") + '">' + icon('circle-xmark') + ' ' + Hx('SayDeclined', "Declined") + '</span>'
      : '<span class="pmsinit" title="' + Hx('SayItsConnectorIsNotBuiltYetAnAdministratorWasE46vu', "Its connector is not built yet. An administrator was emailed and given a task to approve or decline it, and it starts working once the connector is built") + '">' + pic('ConnectorRequests', 'clock') + ' ' + Hx('SayInitiating', "Initiating") + '</span>';
    if (!shared && !c.company) return '<button type="button" class="u bad" data-pmscompany="' + esc(c.handle) + '" data-name="' + esc(c.name) + '">' + Hx('SayChooseIts0c5b', "Choose its {}", (esc(W('PMSCompanyOf')).toLowerCase())) + '</button>';
    if (run && run.state === 'failed') return bad(esc(run.error || Tx('SayItCouldNotBeReadJustNowItIsTriedAgainByItsel80he', "It could not be read just now. It is tried again by itself")));
    const t = c.totals, reads = shared ? null : (c.elements || []).filter(e => e.perm !== 'none');
    // an app that holds nothing to choose from (an account that is only used: Amazon Web Services, PayPal, Stripe) is connected, and that is all there is to say
    if (reads && !(c.elements || []).length && c.reads) return '<span class="ok">' + icon('check') + ' ' + Hx('SayConnected', "Connected") + '</span>';
    if (reads && !reads.length) return icon('pause') + ' ' + Hx('SayNothingIsGivenToReadOpenItsDetailsToChoose2gfj', "Nothing is given to read. Open its details to choose");
    if (!t || !t.kinds.length) return reads ? '<span class="pmsdot"></span> ' + Hx('SayConnectedItsFirstReadingIsAboutToStart0u2y', "Connected. Its first reading is about to start") : Hx('SayNothingBroughtInYet', "Nothing brought in yet");
    if (shared) return (c.last ? Hx('SayUpdated27h9', "Updated {}", pmsAgo(c.last.at)) + ' · ' : '') + pmsHolds(t);
    return '<span class="ok">' + icon('check') + ' ' + Hx('SayInSync', "In sync") + '</span>' + (c.checked ? ' · ' + Hx('SayChecked4pkj', "checked {}", pmsAgo(c.checked)) : '') + ' · ' + pmsHolds(t);
  };
  // The row's own word on a connection: the In Sync icon where it is in sync (said in full where the pointer rests), and
  // otherwise what stands in its way, as the line under its name used to say
  const pmsMark = (c, run, shared = false) => {
    const said = pmsState(c, run, shared), t = c.totals;
    const synced = !!t && t.kinds && t.kinds.length && (shared ? !(run && run.state) : /class="ok"/.test(said));
    if (!synced) return said;
    const tip = W('InSync') + (c.checked ? ' · ' + Tx('SayChecked4pkj', "checked {}", ago(c.checked)) : c.last ? ' · ' + Tx('SayUpdated27h9', "Updated {}", ago(c.last.at)) : '');
    return '<span class="pmsok" title="' + esc(tip) + '" aria-label="' + esc(tip) + '">' + pic('InSync', 'circle-check') + '</span>';
  };
  // the head of the list of connections (Shervin, 10 December, 2:40 pm): whether each is live, and when it was last synced
  // or used. What one holds (its properties, its people) is said under it: not every connection holds such things
  // (11 December: in Connectors every connection listed is live, so the column that said so is gone there; a PMS's own page keeps it)
  const pmsHead = (live = false) => '<div class="pmsth" aria-hidden="true"><span></span><span>' + (live ? Hx('SayLive', "Live") : '') + '</span><span>' + Hx('SayLastSyncedOrUsed', "Last synced or used") + '</span><span></span></div>';
  // whether something is wrong with a connection: what its line says is said as an error
  const pmsBad = (c, run) => /class="(?:u )?bad"/.test(pmsState(c, run));
  // when a connection of an app Mench reads was last in step with it: its last look, or its last report; else when it was made
  const pmsWhen = c => c.checked ? cnxWhen('synced', c.checked) : c.last && c.last.at ? cnxWhen('synced', c.last.at) : cnxWhen('connected', c.since);
  const pmsAt$ = c => c.checked || (c.last && c.last.at) || c.since || 0;
  const pmsNum = v => v ? n(v) : '<span class="dim">–</span>';
  // What a connection does with each kind of thing its app holds (Shervin, 9 December, 3:35 pm): none, read, or read and
  // write, a dropdown for each. Read and write is offered only where Mench can change that kind at the app. How often a
  // kind is read is not a choice: the line under its name says what the server does.
  // A new connection starts each kind at the most it allows (Shervin, 11 December, 3:30 pm: "always assume the maximum
  // permission of read and write if available per connector. From there, if the user wants, they can reduce that"): read
  // and write where Mench can change that kind at the app, read where it can only read. The window says so, and each
  // can be lowered there before connecting or from the connection afterwards.
  const pmsPermPick = (k, perm, attrs) => '<select class="field pmsps" ' + attrs + ' aria-label="' + esc(k.name) + '">'
    + inOrder('ConnectorPermissions', [['none', 'ConnectorNone'], ['read', 'ConnectorRead'], ...(k.sends ? [['write', 'ConnectorReadWrite']] : [])], x => x[1]).map(([v, h]) => '<option value="' + v + '"' + (v === perm ? ' selected' : '') + '>' + esc(W(h)) + '</option>').join('') + '</select>';
  const pmsEveryWords = m => m % 60 ? Hx('SayEveryMinutes3667', "every {} minutes", n(m)) : m === 60 ? Hx('SayEveryHour29og', "every hour") : Hx('SayEveryHours5bdh', "every {} hours", n(m / 60));
  const pmsPace = (k, on) => k.arrives ? Hx('SayWrittenAsItArrivesOnceItsNumberIsAnsweredOnM0rxz', "Written as it arrives, once its number is answered on Mench") : k.calls && on ? Hx('SayTheMomentItChangesAndChecked09gq', "The moment it changes, and checked {}", pmsEveryWords(k.every)) : Hx('SayChecked67ue', "Checked {}", pmsEveryWords(k.every));
  const pmsElements = c => !c.elements || !c.elements.length ? '' : '<div class="pmsel" data-pmsperms="' + esc(c.handle) + '"><p class="pmselh"><b>' + Hx('SayWhatItSyncs', "What it syncs") + '</b><span class="dim">' + Hx('SayChooseForEachWhatMenchMayDoItIsKeptInStepByI3fve', "Choose for each what Mench may do. It is kept in step by itself: how often is not a setting.") + '</span></p>'
    + c.elements.map(k => '<div class="pmselr' + (k.perm === 'none' ? ' off' : '') + '"><span class="pmseli">' + coverIcon(k.cover, 'cube') + '</span><span class="pmseln"><b>' + esc(k.name) + '</b><small>'
      + (k.perm === 'none' ? Hx('SayNotSynced', "Not synced") : pmsPace(k, c.calls && c.calls.on))
      + (k.n ? ' · ' + (k.opens ? '<button type="button" class="u" data-pmsbrowse="' + esc(c.handle) + '" data-kind="' + esc(k.handle) + '">' + Hx('SayOnTheLedger88kz', "{} on the ledger", n(k.n)) + '</button>' : Hx('SayOnTheLedger88kz', "{} on the ledger", n(k.n))) : '') + '</small></span>'
      + pmsPermPick(k, k.perm, 'data-pmsperm="' + esc(k.handle) + '"') + '</div>').join('') + '</div>';
  // What a site itself sends goes through a connection it follows (Shervin, 12 December 2026; apps/3900164.siteuses.js). An
  // administrator sees, on a connection of Twilio, Amazon Web Services or PayPal that an administrator made, whether the
  // site they are on uses it, and says so there. Taking it back is asked once more.
  const pmsUseSays = (what, site) => what === 'texts' ? [Hx('SaySendsItsOwnTextsThroughThisConnectionSignInC2hwq', "{} sends its own texts through this connection: sign-in codes and notices.", site), Hx('SayCanSendItsOwnTextsThroughThisConnectionSignI1vrt', "{} can send its own texts through this connection: sign-in codes and notices.", site)]
    : what === 'email' ? [Hx('SaySendsItsOwnEmailThroughThisConnectionAndKeep70oz', "{} sends its own email through this connection and keeps its photos and videos in its bucket.", site), Hx('SayCanSendItsOwnEmailThroughThisConnectionAndKe1hxw', "{} can send its own email through this connection and keep its photos and videos in its bucket.", site)]
    : [Hx('SayIsSetToTakePaymentsThroughThisConnectionNoth5hk5', "{} is set to take payments through this connection. Nothing takes payments through it yet.", site), Hx('SayCanBeSetToTakePaymentsThroughThisConnectionN6jtg', "{} can be set to take payments through this connection. Nothing takes payments through it yet.", site)];
  const pmsUses = (c, r) => {
    const u = r && r.uses && r.uses[c.handle]; if (!u || !c.company) return '';
    const h = esc(c.handle), named = esc((r.site && r.site.name) || Tx('SayThisSite', "This site")), site = '<b>' + named + '</b>', [on, off] = pmsUseSays(u.what[0], site), texts = u.what[0] === 'texts';
    return '<div class="pmsuse' + (u.here ? ' on' : '') + '" data-pmsuse="' + h + '">'
      + '<p class="pmsuset">' + icon(u.here ? 'circle-check' : 'circle-info') + '<span>' + (u.here ? on + (!texts ? '' : ' ' + (u.from ? Hx('SayTheyGoOutFrom1u9p', "They go out from {}.", esc(u.from)) : Hx('SayTheyGoOutFromTheAccountsFirstNumberThatCanTe08vl', "They go out from the account's first number that can text."))) : u.inherited ? Hx('SayUsesThisConnectionBecauseTheHomeSiteDoes9s5z', "{} uses this connection because the home site does.", site) : off)
      + (u.others && u.others.length ? ' <span class="dim">' + Hx('SayAlsoUsedBy4rdb', "Also used by {}.", u.others.map(esc).join(', ')) + '</span>' : '') + '</span></p>'
      + '<p class="pmsusea">' + (texts && !u.here ? '<input class="field pmsusen" type="tel" inputmode="tel" autocomplete="off" placeholder="' + Hx('SayNumberToTextFrom177855501235b5o', "Number to text from: +17785550123") + '" aria-label="' + Hx('SayTheNumberTextsGoOutFromLeaveItEmptyForTheFir83k7', "The number texts go out from. Leave it empty for the first number of the account that can text") + '">' : '')
      + (u.here ? '<button type="button" class="btn small line" data-pmsuseoff="' + h + '" data-name="' + esc(c.name) + '">' + Hx('SayStopUsingIt', "Stop using it") + '</button>' : '<button type="button" class="btn small" data-pmsuseon="' + h + '">' + Hx('SayUseItFor637i', "Use it for {}", named) + '</button>') + '</p></div>';
  };
  document.addEventListener('click', async e => {
    const on = e.target.closest && e.target.closest('[data-pmsuseon]'), off = e.target.closest && e.target.closest('[data-pmsuseoff]');
    if (!on && !off) return;
    const b = on || off, box = b.closest('[data-pmsuse]'), num = box && box.querySelector('.pmsusen');
    if (off && !(await sure(Tx('SayStopUsing09vk', "Stop using {}?", off.dataset.name), Tx('SayStopUsingIt', "Stop using it"), Tx('SayThisSiteThenSendsThroughTheConnectionTheHome3ya9', "This site then sends through the connection the home site uses, or with what the server was set up with. The connection itself stays as it is.")))) return;
    b.disabled = true;
    const r = await post('/api/pms/serve', { connection: on ? on.dataset.pmsuseon : off.dataset.pmsuseoff, on: !!on, from: num ? num.value : '' }).catch(() => null);
    b.disabled = false;
    if (!r || !r.ok) return toast((r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"));
    toast(on ? Tx('SayThisSiteUsesItNow', "This site uses it now") : Tx('SayThisSiteNoLongerUsesIt', "This site no longer uses it")); render();
  });
  // The teams a connection belongs to, on its own line, and the way to choose them (Shervin, 22 December 2026, 2:05 pm: "The
  // choice comes back, on each connection's own line in Connectors")
  const pmsTeams = c => !c.company ? '' : '<p class="pmsev pmsteams">' + pic('Workspaces', 'user-group') + '<b>' + esc(W('Workspaces')) + '</b>'
    + ((c.teams || []).length ? '<span class="pmschips">' + c.teams.map(t => '<a class="pmschip" href="/@' + esc(t.handle) + '" data-glance="@' + esc(t.handle) + '">' + (coverIcon(t.cover, '') || avatar({ cover: t.cover, name: t.name })) + esc(t.name) + '</a>').join('') + '</span>' : '<span class="dim">' + Hx('SayNoneItIsYoursAlone5y4v', "None: it is yours alone") + '</span>')
    + '<button type="button" class="btn line small" data-pmsteams="' + esc(c.handle) + '">' + Hx('SayChange', "Change") + '</button></p>';
  const pmsCard = (c, r, shared = false) => {
    const h = esc(c.handle), key = c.handle.toLowerCase(), open = pmsWide.has(key), loops = shared ? [] : ((r && r.loops) || {})[c.handle] || [];
    // Sync (Shervin, 14 December 2026: "show a Sync button that allows the user to force a sync at any time on any connection"): where its app is read and something is set to sync
    const syncs = !shared && c.reads && c.company && (c.elements || []).some(k => k.perm && k.perm !== 'none');
    const acts = shared ? '' : (syncs ? '<button type="button" class="btn small line pmssync" data-pmsupdate="' + h + '"' + (c.run && c.run.state === 'running' ? ' disabled' : '') + ' title="' + Hx('SayReadEverythingItSyncsNow', "Read everything it syncs now") + '">' + icon('rotate') + '<span>' + Hx('SaySync', "Sync") + '</span></button>' : '')
      + (c.perf ? '<button type="button" class="pmsib" data-pmsocc="' + h + '"' + pmsTip(esc(W('PMSOccupancy'))) + '>' + pic('PMSOccupancy', 'chart-bar') + '</button>' : '') + '<button type="button" class="pmsib danger" data-pmsremove="' + h + '" data-name="' + esc(c.name) + '"' + pmsTip(esc(W('PMSRemove'))) + '>' + coverIcon('far fa-trash', 'times') + '</button>';
    const holds = c.totals && (c.totals.properties || c.totals.people) ? '<p class="pmsm pmsholds">' + (c.totals.properties ? pic('Listings', 'house') + ' ' + n(c.totals.properties) + ' ' + esc(W('Listings')) : '') + (c.totals.properties && c.totals.people ? ' · ' : '') + (c.totals.people ? pic('People', 'user') + ' ' + n(c.totals.people) + ' ' + esc(W('People')) : '') + '</p>' : '';
    const meta = '<p class="pmsm"><a href="/@' + h + '" data-glance="@' + h + '">@' + h + '</a>' + (c.pms ? ' · ' + esc(c.pms.name) : '') + (c.account ? ' · ' + esc(c.account) : '') + ' ' + Hx('SayConnected7q58', "· connected {}", pmsAgo(c.since)) + '</p>' + holds;
    const details = shared
      // what a company this member belongs to brought in through another member's connection: read here, nothing else
      ? meta + '<p class="pmsm">' + icon('eye') + ' ' + Hx('SayConnectedByForYouReadWhatItBroughtInBecauseY3htt', "Connected by {} for {}. You read what it brought in because you belong to {}.", (c.by ? pmsAt(c.by) : Hx('SayAnotherMember2mdq', "another member")), '' + (c.company ? pmsAt(c.company) : Hx('SayATeam1lju', "a team")) + (c.site ? Hx('SayOn83xo', ", on {}", esc(c.site.name)) : ''), (c.company ? pmsAt(c.company) : Hx('SayThatTeam72wj', "that team"))) + '</p>'
        + (pmsBrought(c) || '<p class="hint">' + Hx('SayNothingHasBeenBroughtInThroughItYet8f6f', "Nothing has been brought in through it yet.") + '</p>')
      : meta
      // made before a company was asked for: it is chosen here, and nothing is previewed or brought in before it is
      + (c.company ? '' : '<p class="pmsrun bad">' + icon('circle-xmark') + ' <span>' + Hx('SayThisConnectionHasNoTeamYetAConnectionIsPlace0ib6', "This connection has no team yet. A connection is placed under its site, its team and you before it brings anything in, so the team comes first.") + ' <button type="button" class="btn small" data-pmscompany="' + h + '" data-name="' + esc(c.name) + '">' + Hx('SayChooseIts0c5b', "Choose its {}", (esc(W('PMSCompanyOf')).toLowerCase())) + '</button></span></p>')
      // a PMS Mench cannot read from yet: its credentials are kept, and that is all there is to show
      + (!c.reads ? '<p class="pmsrun">' + icon(c.decided === 'approved' ? 'circle-check' : c.decided === 'declined' ? 'circle-xmark' : 'lock') + ' <span>' + (c.decided === 'approved'
          ? Hx('SayApprovedAnAdministratorApprovedTheConnectorF5g85', "Approved: an administrator approved the connector for {}, and it is being built. This connection starts working by itself once it is. What you entered is kept on the ledger as private values.", (esc(c.pms ? c.pms.name : Tx('SayItsPMS1vmy', "its PMS"))))
          : c.decided === 'declined' ? Hx('SayDeclinedAnAdministratorDeclinedTheConnectorF8r5d', "Declined: an administrator declined the connector for {}. This connection reads nothing. Asking for {} again starts a new review.", (esc(c.pms ? c.pms.name : Tx('SayItsPMS1vmy', "its PMS"))), (esc(c.pms ? c.pms.name : Tx('SayItsPMS1vmy', "its PMS"))))
          : Hx('SayInitiatingTheConnectorForIsNotBuiltYetAnAdmi4b8d', "Initiating: the connector for {} is not built yet. An administrator was emailed and given a task to approve or decline it; once approved it is built, and this connection then starts working by itself. What you entered is kept on the ledger as private values and was not tried with {}.", (esc(c.pms ? c.pms.name : Tx('SayItsPMS1vmy', "its PMS"))), (esc(c.pms ? c.pms.name : Tx('SayItsPMS1vmy', "its PMS"))))) + '</span></p>'
        : pmsTeams(c) + pmsCfLine(c) + pmsElements(c) + pmsUses(c, r)
        + (c.changes && (c.changes.waiting || c.changes.refused) ? '<p class="pmsev"><span>' + pic('PMSChanges', 'right-left') + ' ' + Hx('SayChangedHereWaitingToBeSentNotTaken0565', "Changed here: {} waiting to be sent, {} not taken.", String(c.changes.waiting), String(c.changes.refused)) + '</span></p>' : '')
        + (c.lines ? pmsLines(c) : '')
        // an app signed in to at its maker: when its maker stops taking the sign-in, it is signed in to again from here
        + (c.signs && !c.signin ? '<p class="pmsev">' + icon('right-to-bracket') + '<span class="dim">' + Hx('SaySignedInAtAs92dr', "Signed in at {} as {}.", esc(c.pms ? c.pms.name : ''), esc(c.account || '')) + ' <button type="button" class="u" data-pmssignin="' + h + '">' + Hx('SaySignInAgain', "Sign in again") + '</button></span></p>' : '')
        // what is being brought in for the first time is shown as it goes; a reading the clock started is not
        + '<div class="pmsr" id="pmsr-' + esc(key) + '" aria-live="polite">' + (c.run && c.run.how !== 'sync' && (c.run.state === 'running' || Date.now() - new Date(c.run.finished || 0).getTime() < 9e5) ? (pmsKept.has(key) ? pmsHtml(c.handle, pmsKept.get(key)) : pmsRunLine(c.run, c.handle)) : '') + '</div>');
    return '<article class="pmsc' + (open ? ' open' : '') + '" ' + (shared ? 'data-pmsshared' : 'data-pmsconn') + '="' + h + '" data-pmskey="' + esc(key) + '"><div class="pmsl">'
      + '<span class="pmsnm"><a class="pmsln" href="/@' + h + '" data-glance="@' + h + '"><span class="pmsci">' + coverIcon(c.cover, 'link') + '</span><b>' + esc(c.name) + '</b></a><span class="pmsls">' + esc(c.pms ? c.pms.name : '') + '</span></span>'
      + '<span class="pmsst" data-pmsstate>' + pmsMark(c, undefined, shared) + '</span><span class="pmswhen">' + pmsWhen(c) + '</span>'
      + '<span class="pmsb"><button type="button" class="pmsib pmstg" data-pmswide="' + h + '" aria-expanded="' + (open ? 'true' : 'false') + '"' + pmsTip(Hx('SayDetails', "Details")) + '>' + icon('chevron-down') + '</button></span></div>'
      + '<div class="pmsd"' + (open ? '' : ' hidden') + '>' + (acts ? '<p class="pmsacts">' + acts + '</p>' : '') + details + '</div></article>';
  };
