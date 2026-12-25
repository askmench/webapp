  /* ---------- PMS Importer: connecting, previewing, importing, reading back, removing ---------- */
  let pmsSeen = null, pmsTimer = 0, agSeen = null;      // agSeen: the AI models of Connectors' first group, as /api/agents last said
  // A connection is one line: its name, which opens its entity; what is under way or what it holds, in a few words; and a button
  // for everything that can be done with it. The rest (the kinds it brought in, its loops, a preview or an import as it goes)
  // stands under the line, closed until it is opened or a preview starts. Drawn in the app and on the page of the app it
  // connects to; `shared` is one another member made, which is read and nothing else.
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
    if (!shared && !c.reads) return c.decided === 'approved' ? '<span class="pmsinit pmsyes" title="' + Hx('SayAnAdministratorApprovedThisRequestItsConnect8qgp', "{An administrator} approved this request. Its {connector} is being built, and this {connection} starts working once it is") + '">' + icon('circle-check') + ' ' + Hx('SayApprovedBeingBuilt1iry', "Approved, being built") + '</span>'
      : c.decided === 'declined' ? '<span class="pmsinit pmsno" title="' + Hx('SayAnAdministratorDeclinedThisRequestTheConnect5tww', "{An administrator} declined this request. The {connection} reads nothing. Asking for the app again starts a new review") + '">' + icon('circle-xmark') + ' ' + Hx('SayDeclined', "Declined") + '</span>'
      : '<span class="pmsinit" title="' + Hx('SayItsConnectorIsNotBuiltYetAnAdministratorWasE46vu', "Its {connector} is not built yet. {An administrator} was emailed and given {a task} to approve or decline it, and it starts working once the {connector} is built") + '">' + pic('ConnectorRequests', 'clock') + ' ' + Hx('SayInitiating', "Initiating") + '</span>';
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
  // What one holds (its properties, its people) is said under it: not every connection holds such things
  // whether something is wrong with a connection: what its line says is said as an error
  const pmsBad = (c, run) => /class="(?:u )?bad"/.test(pmsState(c, run));
  // when a connection of an app Mench reads was last in step with it: its last look, or its last report; else when it was made
  const pmsWhen = c => c.checked ? cnxWhen('synced', c.checked) : c.last && c.last.at ? cnxWhen('synced', c.last.at) : cnxWhen('connected', c.since);
  const pmsAt$ = c => c.checked || (c.last && c.last.at) || c.since || 0;
  const pmsNum = v => v ? n(v) : '<span class="dim">–</span>';
  // What a connection does with each kind of thing its app holds: none, read, or read and write, a dropdown for each.
  // Read and write is offered only where Mench can change that kind at the app. How often a kind is read is not a
  // choice: the line under its name says what the server does.
  // A new connection starts each kind at the most it allows: read and write where Mench can change that kind at the app,
  // read where it can only read. The window says so, and each can be lowered there before connecting or from the
  // connection afterwards.
  const pmsPermPick = (k, perm, attrs) => '<select class="field pmsps" ' + attrs + ' aria-label="' + esc(k.name) + '">'
    + inOrder('ConnectorPermissions', [['none', 'ConnectorNone'], ['read', 'ConnectorRead'], ...(k.sends ? [['write', 'ConnectorReadWrite']] : [])], x => x[1]).map(([v, h]) => '<option value="' + v + '"' + (v === perm ? ' selected' : '') + '>' + esc(W(h)) + '</option>').join('') + '</select>';
  const pmsEveryWords = m => m % 60 ? Hx('SayEveryMinutes3667', "every {} minutes", n(m)) : m === 60 ? Hx('SayEveryHour29og', "every hour") : Hx('SayEveryHours5bdh', "every {} hours", n(m / 60));
  const pmsPace = (k, on) => k.arrives ? Hx('SayWrittenAsItArrivesOnceItsNumberIsAnsweredOnM0rxz', "Written as it arrives, once its number is answered on {Mench}") : k.calls && on ? Hx('SayTheMomentItChangesAndChecked09gq', "The moment it changes, and checked {}", pmsEveryWords(k.every)) : Hx('SayChecked67ue', "Checked {}", pmsEveryWords(k.every));
  const pmsElements = c => !c.elements || !c.elements.length ? '' : '<div class="pmsel" data-pmsperms="' + esc(c.handle) + '"><p class="pmselh"><b>' + Hx('SayWhatItSyncs', "What it syncs") + '</b><span class="dim">' + Hx('SayChooseForEachWhatMenchMayDoItIsKeptInStepByI3fve', "Choose for each what {Mench} may do. It is kept in step by itself: how often is not a setting.") + '</span></p>'
    + c.elements.map(k => '<div class="pmselr' + (k.perm === 'none' ? ' off' : '') + '"><span class="pmseli">' + coverIcon(k.cover, 'cube') + '</span><span class="pmseln"><b>' + esc(k.name) + '</b><small>'
      + (k.perm === 'none' ? Hx('SayNotSynced', "Not synced") : pmsPace(k, c.calls && c.calls.on))
      + (k.n ? ' · ' + (k.opens ? '<button type="button" class="u" data-pmsbrowse="' + esc(c.handle) + '" data-kind="' + esc(k.handle) + '">' + Hx('SayOnTheLedger88kz', "{} on the {ledger}", n(k.n)) + '</button>' : Hx('SayOnTheLedger88kz', "{} on the {ledger}", n(k.n))) : '') + '</small></span>'
      + pmsPermPick(k, k.perm, 'data-pmsperm="' + esc(k.handle) + '"') + '</div>').join('') + '</div>';
  // What a site itself sends goes through a connection it follows (apps/3900164.siteuses.js). An administrator sees, on a
  // connection of Twilio, Amazon Web Services, PayPal or GIPHY that an administrator made, whether the site they are on uses it,
  // and says so there. Taking it back is asked once more.
  const pmsUseSays = (what, site) => what === 'texts' ? [Hx('SaySendsItsOwnTextsThroughThisConnectionSignInC2hwq', "{} sends its own texts through this {connection}: sign-in codes and notices.", site), Hx('SayCanSendItsOwnTextsThroughThisConnectionSignI1vrt', "{} can send its own texts through this {connection}: sign-in codes and notices.", site)]
    : what === 'email' ? [Hx('SaySendsItsOwnEmailThroughThisConnectionAndKeep70oz', "{} sends its own email through this {connection} and keeps its photos and videos in its bucket.", site), Hx('SayCanSendItsOwnEmailThroughThisConnectionAndKe1hxw', "{} can send its own email through this {connection} and keep its photos and videos in its bucket.", site)]
    : what === 'gifs' ? [Hx('SayGIFsFromThisConnectionAreOfferedToTheMembers51cs', "GIFs from this {connection} are offered to the {members} of {} in the {New} window.", site), Hx('SayGIFsFromThisConnectionCanBeOfferedToTheMembe26xt', "GIFs from this {connection} can be offered to the {members} of {} in the {New} window.", site)]
    : [Hx('SayIsSetToTakePaymentsThroughThisConnectionNoth5hk5', "{} is set to take payments through this {connection}. Nothing takes payments through it yet.", site), Hx('SayCanBeSetToTakePaymentsThroughThisConnectionN6jtg', "{} can be set to take payments through this {connection}. Nothing takes payments through it yet.", site)];
  const pmsUses = (c, r) => {
    const u = r && r.uses && r.uses[c.handle]; if (!u || !c.company) return '';
    const h = esc(c.handle), named = esc((r.site && r.site.name) || Tx('SayThisSite', "This {site}")), site = '<b>' + named + '</b>', [on, off] = pmsUseSays(u.what[0], site), texts = u.what[0] === 'texts';
    return '<div class="pmsuse' + (u.here ? ' on' : '') + '" data-pmsuse="' + h + '">'
      + '<p class="pmsuset">' + icon(u.here ? 'circle-check' : 'circle-info') + '<span>' + (u.here ? on + (!texts ? '' : ' ' + (u.from ? Hx('SayTheyGoOutFrom1u9p', "They go out from {}.", esc(u.from)) : Hx('SayTheyGoOutFromTheAccountsFirstNumberThatCanTe08vl', "They go out from the account's first number that can text."))) : u.inherited ? Hx('SayUsesThisConnectionBecauseTheHomeSiteDoes9s5z', "{} uses this {connection} because the home {site} does.", site) : off)
      + (u.others && u.others.length ? ' <span class="dim">' + Hx('SayAlsoUsedBy4rdb', "Also used by {}.", u.others.map(esc).join(', ')) + '</span>' : '') + '</span></p>'
      + '<p class="pmsusea">' + (texts && !u.here ? '<input class="field pmsusen" type="tel" inputmode="tel" autocomplete="off" placeholder="' + Hx('SayNumberToTextFrom177855501235b5o', "Number to text from: +17785550123") + '" aria-label="' + Hx('SayTheNumberTextsGoOutFromLeaveItEmptyForTheFir83k7', "The number texts go out from. Leave it empty for the first number of the account that can text") + '">' : '')
      + (u.here ? '<button type="button" class="btn small line" data-pmsuseoff="' + h + '" data-name="' + esc(c.name) + '">' + Hx('SayStopUsingIt', "Stop using it") + '</button>' : '<button type="button" class="btn small" data-pmsuseon="' + h + '">' + Hx('SayUseItFor637i', "Use it for {}", named) + '</button>') + '</p></div>';
  };
  // Email that comes back, on the line of the connection the site's email goes through: how
  // many addresses take no mail or reported an email, and whether Amazon keeps them, which it is asked to from here
  const pmsMail = (c, r) => { const u = r && r.uses && r.uses[c.handle]; return u && u.here && u.what.includes('email') ? '<p class="pmsev" data-mailback="' + esc(c.handle) + '"></p>' : ''; };
  async function pmsMailFill(box, how) {
    const r = how || await get('/api/pms/mailback?connection=' + encodeURIComponent(box.dataset.mailback)).catch(() => null); if (!r || !r.ok || r.none) return;
    box.innerHTML = icon('envelope') + '<span>' + (r.unread ? Hx('SayAmazonDoesNotLetThisKeyAskWhichAddressesTake60ke', "Amazon does not let this key ask which addresses take no mail") : r.on ? Hx('SayAddressesThatTakeNoMailPeopleWhoReportedAnEm2gi2', "Addresses that take no mail: {}. People who reported an email as spam: {}. Nothing more is sent to them.", n(r.bounced), n(r.reported)) : Hx('SayAmazonDoesNotKeepTheAddressesThatTakeNoMailO64lk', "Amazon does not keep the addresses that take no mail or report an email as spam, so {Mench} cannot leave them alone")) + '</span>'
      + (r.on ? '' : '<button type="button" class="btn small" data-mailbackon="' + esc(box.dataset.mailback) + '">' + Hx('SayHaveAmazonKeepThem49km', "Have Amazon keep them") + '</button>');
  }
  const pmsMailOpen = () => { for (const box of document.querySelectorAll('.pmsc.open [data-mailback]:not([data-asked])')) { box.dataset.asked = '1'; pmsMailFill(box); } };      // Amazon is asked once the line is open
  document.addEventListener('click', async e => {
    const b = e.target.closest && e.target.closest('[data-mailbackon]'); if (!b || b.disabled) return;
    b.disabled = true; const r = await post('/api/pms/mailback', { connection: b.dataset.mailbackon }).catch(() => null);
    if (!r || !r.ok) { b.disabled = false; return toast((r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again")); }
    const box = b.closest('[data-mailback]'); if (box) pmsMailFill(box, r);
  });
  document.addEventListener('click', async e => {
    const on = e.target.closest && e.target.closest('[data-pmsuseon]'), off = e.target.closest && e.target.closest('[data-pmsuseoff]');
    if (!on && !off) return;
    const b = on || off, box = b.closest('[data-pmsuse]'), num = box && box.querySelector('.pmsusen');
    if (off && !(await sure(Tx('SayStopUsing09vk', "Stop using {}?", off.dataset.name), Tx('SayStopUsingIt', "Stop using it"), Tx('SayThisSiteThenSendsThroughTheConnectionTheHome3ya9', "This {site} then sends through the {connection} the home {site} uses, or with what the server was set up with. The {connection} itself stays as it is.")))) return;
    b.disabled = true;
    const r = await post('/api/pms/serve', { connection: on ? on.dataset.pmsuseon : off.dataset.pmsuseoff, on: !!on, from: num ? num.value : '' }).catch(() => null);
    b.disabled = false;
    if (!r || !r.ok) return toast((r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"));
    toast(on ? Tx('SayThisSiteUsesItNow', "This {site} uses it now") : Tx('SayThisSiteNoLongerUsesIt', "This {site} no longer uses it")); render();
  });
  // The spaces a connection belongs to, on its row: a press chooses them again. The first by its name and how many more; on a
  // phone, how many. One somebody else made says the spaces its reader opens it through, and is not theirs to change
  const pmsSpaces = (c, shared) => {
    const ts = c.spaces || [], say = ts.length ? ts.map(t => t.name).join(', ') : W('NewNoteJustMe'), tip = ' title="' + esc(W('Workspaces') + ': ' + say) + '" aria-label="' + esc(W('Workspaces') + ': ' + say) + '"';
    const in$ = (ts.length ? pic('Workspaces', 'user-group') : icon('user')) + '<b>' + esc(ts.length ? ts[0].name : say) + '</b>' + (ts.length > 1 ? '<small>+' + n(ts.length - 1) + '</small>' : '') + (ts.length ? '<small class="pmstn">' + n(ts.length) + '</small>' : '');
    return !shared && !c.company ? '<span></span>' : shared ? '<span class="pmstm"' + tip + '>' + in$ + '</span>' : '<button type="button" class="pmstm" data-pmsspaces="' + esc(c.handle) + '" aria-haspopup="dialog"' + tip + '>' + in$ + '</button>'; };
  const pmsCard = (c, r, shared = false) => {
    const h = esc(c.handle), key = c.handle.toLowerCase(), open = pmsWide.has(key), loops = shared ? [] : ((r && r.loops) || {})[c.handle] || [];
    // Sync: where its app is read and something is set to sync
    const syncs = !shared && c.reads && c.company && (c.elements || []).some(k => k.perm && k.perm !== 'none');
    const acts = shared ? '' : (syncs ? '<button type="button" class="btn small line pmssync" data-pmsupdate="' + h + '"' + (c.run && c.run.state === 'running' ? ' disabled' : '') + ' title="' + Hx('SayReadEverythingItSyncsNow', "Read everything it syncs now") + '">' + icon('rotate') + '<span>' + Hx('SaySync', "Sync") + '</span></button>' : '')
      + (c.perf ? '<button type="button" class="pmsib" data-pmsocc="' + h + '"' + pmsTip(esc(W('PMSOccupancy'))) + '>' + pic('PMSOccupancy', 'chart-bar') + '</button>' : '') + '<button type="button" class="pmsib danger" data-pmsremove="' + h + '" data-name="' + esc(c.name) + '"' + pmsTip(esc(W('PMSRemove'))) + '>' + coverIcon('far fa-trash', 'times') + '</button>';
    const holds = c.totals && (c.totals.properties || c.totals.people) ? '<p class="pmsm pmsholds">' + (c.totals.properties ? pic('Listings', 'house') + ' ' + n(c.totals.properties) + ' ' + esc(W('Listings')) : '') + (c.totals.properties && c.totals.people ? ' · ' : '') + (c.totals.people ? pic('People', 'user') + ' ' + n(c.totals.people) + ' ' + esc(W('People')) : '') + '</p>' : '';
    const meta = '<p class="pmsm"><a href="/@' + h + '" data-glance="@' + h + '">@' + h + '</a>' + (c.pms ? ' · ' + esc(c.pms.name) : '') + (c.account ? ' · ' + esc(c.account) : '') + ' ' + Hx('SayConnected7q58', "· connected {}", pmsAgo(c.since)) + '</p>' + holds;
    const details = shared
      // what a company this member belongs to brought in through another member's connection: read here, nothing else
      ? meta + '<p class="pmsm">' + icon('eye') + ' ' + Hx('SayConnectedByYouReadWhatItBroughtInBecauseItBe76f9', "Connected by {}. You read what it brought in because it belongs to {}.", (c.by ? pmsAt(c.by) : Hx('SayAnotherMember2mdq', "another {member}")) + (c.site ? Hx('SayOn83xo', ", on {}", esc(c.site.name)) : ''), c.spaces && c.spaces.length ? whoList(c.spaces.map(pmsAt)) : Hx('SayASpace2d58', "{a space}")) + '</p>'
        + (pmsBrought(c) || '<p class="hint">' + Hx('SayNothingHasBeenBroughtInThroughItYet8f6f', "Nothing has been brought in through it yet.") + '</p>')
      : meta
      // made before a company was asked for: it is chosen here, and nothing is previewed or brought in before it is
      + (c.company ? '' : '<p class="pmsrun bad">' + icon('circle-xmark') + ' <span>' + Hx('SayThisConnectionHasNoSpaceYetAConnectionIsPlac9nh8', "This {connection} has no {space} yet. {A connection} is placed under its {site}, its {space} and you before it brings anything in, so the {space} comes first.") + ' <button type="button" class="btn small" data-pmscompany="' + h + '" data-name="' + esc(c.name) + '">' + Hx('SayChooseIts0c5b', "Choose its {}", (esc(W('PMSCompanyOf')).toLowerCase())) + '</button></span></p>')
      // a PMS Mench cannot read from yet: its credentials are kept, and that is all there is to show
      + (!c.reads ? '<p class="pmsrun">' + icon(c.decided === 'approved' ? 'circle-check' : c.decided === 'declined' ? 'circle-xmark' : 'lock') + ' <span>' + (c.decided === 'approved'
          ? Hx('SayApprovedAnAdministratorApprovedTheConnectorF5g85', "Approved: {an administrator} approved the {connector} for {}, and it is being built. This {connection} starts working by itself once it is. What you entered is kept on the {ledger} as {private values}.", (esc(c.pms ? c.pms.name : Tx('SayItsPMS1vmy', "its {PMS}"))))
          : c.decided === 'declined' ? Hx('SayDeclinedAnAdministratorDeclinedTheConnectorF8r5d', "Declined: {an administrator} declined the {connector} for {}. This {connection} reads nothing. Asking for {} again starts a new review.", (esc(c.pms ? c.pms.name : Tx('SayItsPMS1vmy', "its {PMS}"))), (esc(c.pms ? c.pms.name : Tx('SayItsPMS1vmy', "its {PMS}"))))
          : Hx('SayInitiatingTheConnectorForIsNotBuiltYetAnAdmi4b8d', "Initiating: the {connector} for {} is not built yet. {An administrator} was emailed and given {a task} to approve or decline it; once approved it is built, and this {connection} then starts working by itself. What you entered is kept on the {ledger} as {private values} and was not tried with {}.", (esc(c.pms ? c.pms.name : Tx('SayItsPMS1vmy', "its {PMS}"))), (esc(c.pms ? c.pms.name : Tx('SayItsPMS1vmy', "its {PMS}"))))) + '</span></p>'
        : pmsCfLine(c) + pmsElements(c) + pmsUses(c, r) + pmsMail(c, r)
        + (c.changes && (c.changes.waiting || c.changes.refused) ? '<p class="pmsev"><span>' + pic('PMSChanges', 'right-left') + ' ' + Hx('SayChangedHereWaitingToBeSentNotTaken0565', "Changed here: {} waiting to be sent, {} not taken.", String(c.changes.waiting), String(c.changes.refused)) + '</span></p>' : '')
        + (c.lines ? pmsLines(c) : '')
        // an app signed in to at its maker: when its maker stops taking the sign-in, it is signed in to again from here
        + (c.signs && !c.signin ? '<p class="pmsev">' + icon('right-to-bracket') + '<span class="dim">' + Hx('SaySignedInAtAs92dr', "Signed in at {} as {}.", esc(c.pms ? c.pms.name : ''), esc(c.account || '')) + ' <button type="button" class="u" data-pmssignin="' + h + '">' + Hx('SaySignInAgain', "Sign in again") + '</button></span></p>' : '')
        // what is being brought in for the first time is shown as it goes; a reading the clock started is not
        + '<div class="pmsr" id="pmsr-' + esc(key) + '" aria-live="polite">' + (c.run && c.run.how !== 'sync' && (c.run.state === 'running' || Date.now() - new Date(c.run.finished || 0).getTime() < 9e5) ? (pmsKept.has(key) ? pmsHtml(c.handle, pmsKept.get(key)) : pmsRunLine(c.run, c.handle)) : '') + '</div>');
    return '<article class="pmsc' + (open ? ' open' : '') + '" ' + (shared ? 'data-pmsshared' : 'data-pmsconn') + '="' + h + '" data-pmskey="' + esc(key) + '"><div class="pmsl pmslt">'
      + '<span class="pmsnm"><a class="pmsln" href="/@' + h + '" data-glance="@' + h + '"><span class="pmsci">' + coverIcon(c.cover, 'link') + '</span><b>' + esc(c.name) + '</b></a><span class="pmsls">' + esc(c.pms ? c.pms.name : '') + '</span></span>'
      + '<span class="pmsst" data-pmsstate>' + pmsMark(c, undefined, shared) + '</span>' + pmsSpaces(c, shared) + '<span class="pmswhen">' + pmsWhen(c) + '</span>'
      + '<span class="pmsb"><button type="button" class="pmsib pmstg" data-pmswide="' + h + '" aria-expanded="' + (open ? 'true' : 'false') + '"' + pmsTip(Hx('SayDetails', "Details")) + '>' + icon('chevron-down') + '</button></span></div>'
      + '<div class="pmsd"' + (open ? '' : ' hidden') + '>' + (acts ? '<p class="pmsacts">' + acts + '</p>' : '') + details + '</div></article>';
  };
  views.pms = async () => {
    document.title = W('PMSImporter') + ' | ' + SITE.name;
    if (!ME) return signInFirst();
    // an agent sends a member here to be let in (?connect=): the page asks that and nothing else (agents are connected
    // in Connectors, under AI Models)
    const at = new URLSearchParams(location.search), asking = at.get('connect') || '';      // (not `word`: that reads the ledger's words here)
    const fresh = !$('cnq'), typing = !fresh && document.activeElement === $('cnq'); if (fresh) { cnQ = ''; cnG = ''; cnP = 0; }      // arriving starts on every connector; a page drawn again keeps what was chosen
    if (asking) return appHead('PMSImporter') + agentAsk(asking, await get('/api/connect?r=' + encodeURIComponent(asking)).catch(() => null));
    const [r, ag] = await Promise.all([get('/api/pms'), get('/api/agents').catch(() => null)]);
    // AI Models, the first group, for every member: what the ledger names it, and every AI app as its models
    const aiG = ((r && r.groups) || []).find(g => g.born === 'aimodels') || { handle: 'AIModels', name: Tx('SayAIModels9f7d', "{AI Models}"), cover: '', about: '', apps: [] };
    agSeen = ag && ag.agents ? ag : null;
    // Live Connections: one list of every connection, whatever its app, the latest active first. Each is live, so no
    // column says so. One with something wrong (a sign-in to finish, a key refused, a reading that failed) stands in a
    // list of its own above, Connection Errors, which is not there when nothing is wrong.
    const why = agentRefused(at.get('refused') || ''), refused = why ? '<p class="agno" role="status">' + icon('circle-xmark') + '<span>' + why + '</span></p>' : '';
    // One whose app has no connector yet is not live: it is Initiating, in a list of its own between the two, there only
    // while something waits.
    // Live Connections stand group by group: each group of connectors that has a connection, in the order of the filter
    // above, under its name in grey. The name is not a control of the list; pressing it sets the filter above to that
    // group, so its connectors can be browsed. Within a group, the latest active first.
    const list = (mine = []) => { const rows = [...mine.map(c => ({ at: pmsAt$(c), html: pmsCard(c, r), bad: pmsBad(c), wait: !c.reads, group: cnGroupOf('p:' + (c.pms ? c.pms.handle : '')) })), ...(agSeen ? agentRows(agSeen).map(x => ({ ...x, group: aiG.handle })) : [])].sort((x, y) => (new Date(y.at || 0) - new Date(x.at || 0)));
      const wrong = rows.filter(x => x.bad), waits = rows.filter(x => !x.bad && x.wait), live = rows.filter(x => !x.bad && !x.wait);
      return (wrong.length ? '<h2 class="sec cnxbadh" id="connectionerrors"><span>' + icon('circle-xmark') + esc(menuSay('ConnectionStages', 'errors')) + '</span><b>' + n(wrong.length) + '</b></h2><div class="pmscs cnx cnxbad">' + wrong.map(x => x.html).join('') + '</div>' : '')
        // the title, its number and the clock over the times are one line: the list has no line of column titles
        + (waits.length ? '<h2 class="sec cnxh cnxwaith" id="initiating"><span>' + pic('ConnectorRequests', 'clock') + esc(menuSay('ConnectionStages', 'initiating')) + '<b>' + n(waits.length) + '</b></span></h2><div class="pmscs cnx cnxwait">' + waits.map(x => x.html).join('') + '</div>' : '')
        + '<h2 class="sec cnxh" id="connections"><span>' + pic('PMSConnections', 'link') + esc(menuSay('ConnectionStages', 'live')) + '<b>' + n(live.length) + '</b></span>' + pmsCfAllBtn(mine) + (live.length ? cnxClock() : '') + '</h2>'
        + (live.length ? cnByGroup(live) : rows.length ? '' : empty(Tx('SayNoConnectionsYet', "No {connections} yet"), Tx('SayChooseAConnectorAboveToAddYourFirstConnectio29sx', "Choose {a connector} above to add your first {connection}.")))
        + (agSeen ? agentAddress(agSeen) : ''); };
    // a member who may not connect the other apps yet: AI Models, which every member connects, and their connections
    const aiOnly = () => { cnSet(null, agSeen, aiG); ready = cnReady(fresh); return (agSeen ? cnBar() + '<div id="cnshelf">' + cnShelf() + '</div>' : '') + refused + list(); };
    const about = '<p class="note dim">' + esc((word('PMSImporter') || {}).about || '') + '</p>';
    // which site this is: a connection belongs to the site it is made on, and what it imports is placed under that site's entity
    const here = r && r.site ? '<p class="pmssite">' + coverIcon(r.site.cover, 'home') + '<span>' + Hx('SayYouAreOnAConnectionMadeHereBelongsToThisSite6hxv', "You are on {}. {A connection} made here belongs to this {site} for good, and imports for {a space} you choose when you make it. The {connection} is placed under three {entities}: this {site} ({}), that {space}, and you ({}). Everything it brings in is placed under the {connection} alone. The {members} of the {space} read it too. Your {connections} are listed and managed from every {site} you sign in on; each stays with the {site} it was made on.", '<b>' + esc(r.site.name) + '</b>' + (r.site.host ? ' (' + esc(r.site.host) + ')' : ''), pmsAt(r.site), pmsAt(ME)) + '</span></p>' : '';
    // what the companies this member belongs to brought in through other members' connections: read here, nothing else
    const sharedCard = c => pmsCard(c, r, true);
    const shared = r && r.shared && r.shared.length ? '<h2 class="sec cnxh"><span>' + pic('PMSCompanyOf', 'user') + Hx('SayFromYourSpaces', "From your {spaces}") + '<b>' + n(r.shared.length) + '</b></span>' + cnxClock() + '</h2><div class="pmscs cnx">' + r.shared.map(sharedCard).join('') + '</div>' : '';
    if (r && r.ready) pmsSeen = r;
    if (!r || !r.ready) return appHead('PMSImporter') + about + aiOnly() + empty(Tx('SayNotReadyYet', "Not ready yet"), Tx('SayTheLedgerDoesNotHoldThisAppsListsYetTheyAreW34zs', "The {ledger} does not hold this app's lists yet. They are written when the server next starts."));
    if (!r.allowed) return appHead('PMSImporter') + about + aiOnly() + (shared || empty(Tx('SayBookingSystemsAreConnectedByAdministratorsFo5mk6', "Booking systems are connected by {administrators}, for now"), Tx('SayYourAIModelsAreYoursToConnectAboveTheOtherCo3yb0', "Your {AI models} are yours to connect, above. The other {connectors} open to every {member} once their first imports are checked.")))
      + (shared ? '<p class="hint pad">' + Hx('SayConnectingAndImportingAreForAdministratorsFo2gp0', "Connecting and importing are for {administrators} for now. What your {spaces} brought in is yours to read.") + '</p>' : '');
    pmsSeen = r;
    for (const c of r.connections) if (!c.run) pmsKept.delete(c.handle.toLowerCase());
    // back from signing in at an app's maker: what came of it is said once, and that connection's details stand open
    if (new URLSearchParams(location.search).has('signed')) history.replaceState(null, '', location.pathname);
    if (r.came && r.came.at !== pmsCame) { pmsCame = r.came.at; if (r.came.connection) pmsWide.add(String(r.came.connection).toLowerCase()); const say = r.came.say; if (say) setTimeout(() => toast(say), 50); }
    cnSet(r, agSeen, aiG);
    const shelfReady = cnReady(fresh || typing);
    ready = () => { shelfReady(); for (const c of r.connections) if (c.run && c.run.how !== 'sync') pmsReport(c.handle); const oq = new URLSearchParams(location.search), d = $('dlg'); if (oq.has('occupancy') && !pmsOccAuto && r.connections.some(c => c.perf) && !(d && d.open)) { pmsOccAuto = true; pmsOccOpen({ tag: oq.get('occupancy') || '', syncing: oq.get('syncing') !== '0' }); }
      if (oq.get('add') && pmsAdded !== oq.get('add') && !(d && d.open)) { pmsAdded = oq.get('add'); const b = document.createElement('button'); b.dataset.pmsopen = pmsAdded; b.hidden = true; document.body.appendChild(b); b.click(); b.remove(); } };      // ?add=Stripe opens that app's window once (Genie Billing sends an administrator here)
    // Every connector on one shelf, as the apps are: mixed together whatever their group, a filter that opens on All
    // Connectors, a box to find one by its name, and a page at a time. Pressing one opens its window.
    const reads = r.pmss.filter(p => p.reads).map(p => p.name), waits = r.pmss.filter(p => p.connectable && !p.reads).length, later = r.pmss.filter(p => !p.connectable).length;
    return appHead('PMSImporter') + about
      + cnBar() + '<div id="cnshelf">' + cnShelf() + '</div>'
      + '<p class="hint pad">' + Hx('SayChooseAConnectorToAddAConnectionFromThenOnIt78sq', "Choose {a connector} to add {a connection}: from then on it stays in sync by itself. Add as many {connections} as you like, of the same {connector} or of another.")
        + (reads.length ? ' ' + Hx('SayReadFromToday8ndv', "Read from today: {}.", esc(reads.join(', '))) : '') + (waits ? ' ' + Hx('SayMoreCanBeRequestedTheFirstRequestForOneSends9zdn', "{} more can be requested: the first request for one sends it to {an administrator} to have its {connector} built.", n(waits)) : '')
        + (later === 1 ? ' ' + Hx('SayOneIsListedAndCannotBeConnectedYet0qui', "One is listed and cannot be connected yet.") : later ? ' ' + Hx('SayAreListedAndCannotBeConnectedYet6dfa', "{} are listed and cannot be connected yet.", n(later)) : '') + '</p>'
      + refused + list(r.connections)
      + shared
      + here
      + '<p class="hint pad">' + icon('lock') + ' ' + Hx('SayWhatYouEnterIsKeptOnTheLedgerAsPrivateValues9mry', "What you enter is kept on the {ledger} as {private values}, after it is tried with the app where {Mench} can ask it. A key, a secret, a token or a password is never shown again, here or anywhere. {A connection} reads and changes only what you gave it, and removing it keeps what it brought in.") + '</p>';
  };
