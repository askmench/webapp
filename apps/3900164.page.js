  /* ---------- PMS Importer: connecting, previewing, importing, reading back, removing ---------- */
  let pmsSeen = null, pmsNext = 0;
  // A connection is one line: its name, which opens its entity; what is under way or what it holds, in a few words; and a button
  // for everything that can be done with it. The rest (the kinds it brought in, its loops, a preview or an import as it goes)
  // stands under the line, closed until it is opened or a preview starts. Drawn in the app and on the page of the app it
  // connects to; `shared` is one another member made, which is read and nothing else.
  const pmsWide = new Set();                                   // the connections whose details stand open, by handle in small letters: kept while the page is open
  const pmsTip = label => ' title="' + label + '" aria-label="' + label + '"';
  /* A connection that is under way (`c.build`). To an app nobody had connected before it takes longer, since how that one is asked is found out first (apps/3900164.builds.js), and it says no more of that than it has to: every app is
     there to be connected. What its line says (`line`), and what its details do (`html`): the steps it goes through with the one it is at, or what stands in its way with what there is to do about it */
  const pmsSetup = c => {
    const b = c.build || {}, s = b.state, name = c.pms ? c.pms.name : c.name, app = '<b>' + esc(name) + '</b>', h = esc(c.handle), at = s !== 'building' || b.stage === 'read' ? 1 : 2, agents = urlOf('pms') + '#aimodels';
    const stuck = (title, why, act) => '<div class="pmswr" role="alert"><b>' + title + '</b>' + (why ? '<p>' + why + '</p>' : '') + '<p class="pmswra">' + act + '</p></div>', press = (what, text) => '<button type="button" class="btn small" data-pms' + what + '="' + h + '">' + text + '</button>';
    if (s === 'failed') return { line: '<span class="bad">' + icon('circle-xmark') + ' ' + Hx('SayCouldNotBeConnected', "Could not be connected") + '</span>', html: stuck(Hx('SayCouldNotBeConnected96r8', "{} could not be connected", esc(name)), esc(b.why || ''), press('again', Hx('SayTryAgain', "Try again"))) };
    if (s === 'key') return { line: '<button type="button" class="u bad" data-pmsfinish="' + h + '">' + Hx('SayFinishConnecting', "Finish connecting") + '</button>', html: stuck(Hx('SayNeedsOneMoreThingFromYou6kdt', "{} needs one more thing from you", esc(name)), esc(b.why || ''), press('finish', Hx('SayFinishConnecting', "Finish connecting"))) };
    if (s === 'ai') return { line: '<a class="u bad" href="' + esc(agents) + '">' + Hx('SayConnectAnAIModel7rcg', "Connect {an AI model}") + '</a>', html: stuck(Hx('SayConnectAnAIModelFirst17mo', "Connect {an AI model} first"), Hx('SayNeedsOneOfYoursToFinishConnectingOnceOnYourO2qin', "{} needs one of yours to finish connecting, once, on your own key. The rest then goes on by itself.", esc(name)), '<a class="btn small" href="' + esc(agents) + '">' + Hx('SayConnectAnAIModel7rcg', "Connect {an AI model}") + '</a>') };
    const steps = [Hx('SayWhatYouEnteredIsKeptLocked', "What you entered is kept locked"), s === 'look' ? Hx('SayAnAdministratorIsAskedWhetherYourKeyMayGoTo6lbo', "{An administrator} is asked whether your key may go to {}", '<b>' + esc(b.why || '') + '</b>') + (b.task ? ' <a class="u" href="/' + esc(b.task) + '">' + Hx('SayOpenTheTask', "Open the {task}") + '</a>' : '') : Hx('SayConnectingTo034s', "Connecting to {}", app),
      Hx('SayTryingItWithYourKey', "Trying it with your key"), Hx('SayBringingInWhatItHolds', "Bringing in what it holds")];
    return { line: s === 'look' ? '<span class="pmsinit">' + icon('eye') + ' ' + Hx('SayAnAdministratorIsAsked', "{An administrator} is asked") + '</span>' : '<span class="pmsdot"></span> ' + Hx('SayConnectingStepOf6220', "Connecting: step {} of {}", n(at + 1), n(steps.length)),
      html: '<ul class="pmsdo pmsup" role="status">' + steps.map((t, i) => '<li' + (i < at ? '' : i === at ? ' class="on" aria-current="step"' : ' class="no"') + '>' + (i < at ? icon('check') : i === at && s !== 'look' ? '<span><span class="pmsdot"></span></span>' : icon(i === at ? 'eye' : 'circle')) + '<span>' + t + '</span></li>').join('') + '</ul>'
        + (s === 'look' ? '' : '<p class="hint">' + (b.full ? Hx('SayItGoesOnTomorrowByItselfYouAreEmailedOnceIsC2isb', "It goes on tomorrow by itself. You are emailed once {} is connected.", esc(name)) : Hx('SayGiveIt10To15MinutesToSyncYouCanLeaveThisPage73qp', "Give it 10 to 15 minutes to sync. You can leave this page: you are emailed once {} is connected.", esc(name))) + '</p>') };
  };
  // While one is set up its steps go on: what is asked for here, a few seconds apart, as long as its page is in front. Once it is connected, or something stands in its way, the page is drawn again
  function pmsFollow(r, of) {
    clearTimeout(pmsNext); const goes = c => c.build && ['building', 'queued'].includes(c.build.state), now = (r.connections || []).filter(goes); if (!now.length) return;
    pmsNext = setTimeout(async () => {
      if (!pmsHere() || !document.querySelector('[data-pmssetup]')) return; if (document.hidden) return pmsFollow(r, of);
      const next = await ask('/api/pms?app=' + of).catch(() => null); if (!next || !next.ready || !document.querySelector('[data-pmssetup]')) return pmsFollow(r, of);
      if (now.some(c => !(next.connections || []).some(x => x.handle === c.handle && goes(x)))) return render(); pmsSeen = next;
      for (const c of next.connections.filter(goes)) { const box = document.querySelector('[data-pmssetup="' + CSS.escape(c.handle) + '"]'), row = box && box.closest('.pmsc'), at = row && row.querySelector('[data-pmsstate]'), s = pmsSetup(c); if (at && at.innerHTML !== s.line) at.innerHTML = s.line; if (box && box.innerHTML !== s.html) box.innerHTML = s.html; }
      pmsFollow(next, of);
    }, 5000);
  }
  // What its line says of a connection: what is under way, what is wrong, or when it last took something in and what it holds.
  const pmsState = (c, run, shared = false) => {
    run = shared ? null : run === undefined ? c.run : run;
    const bad = t => '<span class="bad">' + icon('circle-xmark') + ' ' + t + '</span>', of = run ? [n(run.done), n(run.of)] : [];
    // a run the clock started is not news: the line says so only while something is brought in for the first time
    if (run && run.state === 'running' && run.how !== 'sync') return '<span class="pmsdot"></span> ' + (run.what !== 'import' ? Hx('SayReadingOfKinds9ka4', "Reading: {} of {} kinds", of[0], of[1]) : Hx('SayBringingInOfKinds60cg', "Bringing in: {} of {} kinds", of[0], of[1]));
    if (!shared && c.signin && c.company) return '<button type="button" class="u bad" data-pmssignin="' + esc(c.handle) + '"' + (c.wrong ? ' title="' + esc(c.wrong.says) + '"' : '') + '>' + Hx('SaySignInAtToFinish6jsn', "Sign in at {} to finish", (esc(c.pms ? c.pms.name : ''))) + '</button>';
    if (!shared && !c.reads) return pmsSetup(c).line;
    if (!shared && c.finish && c.company) return '<button type="button" class="u bad" data-pmsfinish="' + esc(c.handle) + '">' + Hx('SayFinishConnecting', "Finish connecting") + '</button>';
    if (!shared && !c.company) return '<button type="button" class="u bad" data-pmscompany="' + esc(c.handle) + '" data-name="' + esc(c.name) + '">' + Hx('SayChooseIts0c5b', "Choose its {}", (esc(W('PMSCompanyOf')).toLowerCase())) + '</button>';
    if (c.wrong) return bad(c.wrong.how === 'wait' ? Hx('SayIsSlowOrAway1lfy', "{} is slow or away", esc(c.pms ? c.pms.name : c.name)) : c.wrong.how === 'signin' ? Hx('SaySignInAgain', "Sign in again") : Hx('SayNeedsANewKey', "Needs a new key"));
    if (c.alone && shared) return bad(Hx('SayKeptByNobody', "Kept by nobody"));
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
  // when a connection of an app Mench reads was last in step with it: the newest of when it was asked what changed, of its last reading and of its last report; else when it was made
  const pmsStep = c => [c.look && c.look.at, c.calls && c.calls.asks && c.calls.last, c.checked, c.last && c.last.at].filter(Boolean).sort().pop();
  const pmsWhen = c => pmsStep(c) ? cnxWhen('synced', pmsStep(c)) : cnxWhen('connected', c.since);
  const pmsAt$ = c => pmsStep(c) || c.since || 0;
  const pmsNum = v => v ? n(v) : '<span class="dim">–</span>';
  // What a connection does with each kind of thing its app holds: none, read, or read and write, a dropdown for each.
  // Read and write is offered only where Mench can change that kind at the app. How often a kind is read is not a
  // choice: the line under its name says what the server does.
  // A new connection starts each kind at the most it allows: read and write where Mench can change that kind at the app,
  // read where it can only read. The window says so, and each can be lowered there before connecting or from the
  // connection afterwards.
  const pmsPermPick = (k, perm, attrs) => '<select class="field pmsps" ' + attrs + ' aria-label="' + esc(k.name) + '">'
    + menuChoices('ConnectorPermissions').filter(e => e.key !== 'write' || k.sends).map(e => '<option value="' + e.key + '"' + (e.key === perm ? ' selected' : '') + '>' + esc(e.name) + '</option>').join('') + '</select>';
  const pmsEveryWords = m => m === 1440 ? Hx('SayEveryDay8rhf', "every day") : m % 60 ? Hx('SayEveryMinutes3667', "every {} minutes", n(m)) : m === 60 ? Hx('SayEveryHour29og', "every hour") : Hx('SayEveryHours5bdh', "every {} hours", n(m / 60));
  const pmsPace = (k, on) => k.looked ? (k.calls && on ? Hx('SayTheMomentItChangesAndProven3mjb', "The moment it changes, and proven {}", pmsEveryWords(k.every)) : Hx('SayWithinAMinuteAndProven0uas', "Within a minute, and proven {}", pmsEveryWords(k.every))) : k.arrives ? Hx('SayWrittenAsItArrivesOnceItsNumberIsAnsweredOnM0rxz', "Written as it arrives, once its number is answered on {Mench}") : k.calls && on ? Hx('SayTheMomentItChangesAndChecked09gq', "The moment it changes, and checked {}", pmsEveryWords(k.every)) : Hx('SayChecked67ue', "Checked {}", pmsEveryWords(k.every));
  const pmsElements = c => !c.elements || !c.elements.length ? '' : '<div class="pmsel" data-pmsperms="' + esc(c.handle) + '"><p class="pmselh"><b>' + Hx('SayWhatItSyncs', "What it syncs") + '</b><span class="dim">' + Hx('SayChooseForEachWhatMenchMayDoItIsKeptInStepByI3fve', "Choose for each what {Mench} may do. It is kept in step by itself: how often is not a setting.") + '</span></p>'
    + c.elements.map(k => '<div class="pmselr' + (k.perm === 'none' ? ' off' : '') + '"><span class="pmseli">' + coverIcon(k.cover, 'cube') + '</span><span class="pmseln"><b>' + esc(k.name) + '</b><small>'
      + (k.perm === 'none' ? Hx('SayNotSynced', "Not synced") : pmsPace(k, c.calls && c.calls.on))
      + (k.n ? ' · ' + (k.opens ? '<button type="button" class="u" data-pmsbrowse="' + esc(c.handle) + '" data-kind="' + esc(k.handle) + '">' + Hx('SayOnMench5bms', "{} on {Mench}", n(k.n)) + '</button>' : Hx('SayOnMench5bms', "{} on {Mench}", n(k.n))) : '')
      + (!k.n || !k.drops || k.perm !== 'none' ? '' : ' · ' + (k.goes ? Hx('SayBeingDeleted', "Being deleted") : '<button type="button" class="u" data-pmsdrop="' + esc(c.handle) + '" data-kind="' + esc(k.handle) + '">' + Hx('SayDeleteThem', "Delete them") + '</button>')) + '</small></span>'
      + pmsPermPick(k, k.perm, 'data-pmsperm="' + esc(k.handle) + '"') + '</div>').join('') + pmsTold(c) + '</div>';
  // An agent is sent the words of an intent that names it. What else it is told, its member says here (apps/5707369.a2aout.js)
  const pmsTold = c => c.told === undefined ? '' : '<div class="pmselr"><span class="pmseli">' + icon('circle-info') + '</span><span class="pmseln"><b>' + Hx('SayWhatItIsTold', "What it is told") + '</b><small>' + Hx('SayWhatGoesWithTheWordsOfAnIntentThatNamesItAnd8a81', "What goes with the words of {an intent} that names it, and only what everybody who reads the answer may read") + '</small></span>'
    + '<select class="field pmsps" data-pmstold aria-label="' + Hx('SayWhatItIsTold', "What it is told") + '">' + [{ key: '0', name: Tx('SayTheWordsAlone', "The words alone") }, ...menuChoices('ContextDepth')].map(e => '<option value="' + e.key + '"' + (Number(e.key) === c.told ? ' selected' : '') + '>' + esc(e.name) + '</option>').join('') + '</select></div>';
  // What a site itself sends goes through a connection it follows (apps/3900164.siteuses.js). Whoever may choose it sees, on a connection of Twilio or Amazon Web Services, whether the site they are
  // on uses it, and says so there: on the home site that is every site, asked in a second step that says what follows. What a site sells is paid into the PayPal of its own space, which is said and not chosen here
  const pmsUseSays = (what, site) => what === 'texts' ? [Hx('SaySendsItsOwnTextsThroughThisConnectionSignInC2hwq', "{} sends its own texts through this {connection}: sign-in codes and notices.", site), Hx('SayCanSendItsOwnTextsThroughThisConnectionSignI1vrt', "{} can send its own texts through this {connection}: sign-in codes and notices.", site)]
    : [Hx('SaySendsItsOwnEmailThroughThisConnectionAndKeep70oz', "{} sends its own email through this {connection} and keeps its photos and videos in its bucket.", site), Hx('SayCanSendItsOwnEmailThroughThisConnectionAndKe1hxw', "{} can send its own email through this {connection} and keep its photos and videos in its bucket.", site)];
  const pmsUses = (c, r) => {
    const u = r && r.uses && r.uses[c.handle]; if (!u || !c.company) return '';
    if (u.what[0] === 'payments') return '<div class="pmsuse' + (u.sites.length ? ' on' : '') + '"><p class="pmsuset">' + icon(u.sites.length ? 'circle-check' : 'circle-info') + '<span>' + (u.sites.length ? Hx('SayWhatIsSoldOnIsPaidIntoIt1xth', "What is sold on {} is paid into it.", whoList(u.sites.map(s => '<b>' + esc(s) + '</b>'))) : Hx('SayNothingIsSoldThroughItPutItInTheSpaceOfADoma0lvc', "Nothing is sold through it. Put it in the {space} of {a domain}, and what is sold there is paid into it.")) + '</span></p></div>';
    const h = esc(c.handle), named = u.home ? Hx('SayEverySite', "Every {site}") : esc((r.site && r.site.name) || Tx('SayThisSite', "This {site}")), site = '<b>' + named + '</b>', [on, off] = pmsUseSays(u.what[0], site), texts = u.what[0] === 'texts';
    return '<div class="pmsuse' + (u.here ? ' on' : '') + '" data-pmsuse="' + h + '">'
      + '<p class="pmsuset">' + icon(u.here ? 'circle-check' : 'circle-info') + '<span>' + (u.here ? on + (!texts ? '' : ' ' + (u.from ? Hx('SayTheyGoOutFrom1u9p', "They go out from {}.", esc(u.from)) : Hx('SayTheyGoOutFromTheAccountsFirstNumberThatCanTe08vl', "They go out from the account's first number that can text."))) : u.inherited ? Hx('SayUsesThisConnectionBecauseEverySiteWithoutOne1cq6', "{} uses this {connection}, because every {site} without one of its own does.", site) : off)
      + (u.others && u.others.length ? ' <span class="dim">' + Hx('SayAlsoUsedBy4rdb', "Also used by {}.", u.others.map(esc).join(', ')) + '</span>' : '') + '</span></p>'
      + '<p class="pmsusea">' + (texts && !u.here ? '<input class="field pmsusen" type="tel" inputmode="tel" autocomplete="off" placeholder="' + Hx('SayNumberToTextFrom177855501235b5o', "Number to text from: +17785550123") + '" aria-label="' + Hx('SayTheNumberTextsGoOutFromLeaveItEmptyForTheFir83k7', "The number texts go out from. Leave it empty for the first number of the account that can text") + '">' : '')
      + (u.here ? '<button type="button" class="btn small line" data-pmsuseoff="' + h + '" data-name="' + esc(c.name) + '" data-what="' + esc(u.what[0]) + '">' + Hx('SayStopUsingIt', "Stop using it") + '</button>' : '<button type="button" class="btn small" data-pmsuseon="' + h + '" data-name="' + esc(c.name) + '" data-what="' + (u.home ? esc(u.what[0]) : '') + '">' + (u.home ? Hx('SayUseItForEverySite', "Use it for every {site}") : Hx('SayUseItFor637i', "Use it for {}", named)) + '</button>') + '</p></div>';
  };
  // Every site uses it from now on: said with what follows, and done once that is confirmed. Asked where it was put in the home site's space too, which alone lets only the people of that space see it
  async function pmsForAll(handle, name, what, from = '') {
    if (!(await sure(Tx('SayUseForEverySite4x1e', "Use {} for every {site}?", name), Tx('SayUseItForEverySite', "Use it for every {site}"), what === 'texts' ? Tx('SayFromNowOnTheSignInCodesAndNoticesOfEverySite5leg', "From now on the sign-in codes and notices of every {site} go out through it.") : Tx('SayFromNowOnTheEmailOfEverySiteGoesOutThroughIt7nl8', "From now on the email of every {site} goes out through it, and photos and videos are kept in its bucket. If that is another bucket than today's, copy what is in the old one first: files are looked for in the new one."), true))) return null;
    const r = await post('/api/pms/serve', { connection: handle, on: true, every: true, from }).catch(() => null); toast(r && r.ok ? Tx('SayEverySiteUsesItNow', "Every {site} uses it now") : (r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again")); return r;
  }
  // Email that comes back, on the line of the connection the site's email goes through: how
  // many addresses take no mail or reported an email, and whether Amazon keeps them, which it is asked to from here
  // What Amazon said is kept while the page is open (pmsMailHad), and stands in the line as the card is drawn: a page that is drawn again shows it at once, and Amazon is asked once
  const pmsMailHad = new Map(), pmsMailSays = (handle, r) => icon('envelope') + '<span>' + (r.unread ? Hx('SayAmazonDoesNotLetThisKeyAskWhichAddressesTake60ke', "Amazon does not let this key ask which addresses take no mail") : r.on ? Hx('SayAddressesThatTakeNoMailPeopleWhoReportedAnEm2gi2', "Addresses that take no mail: {}. People who reported an email as spam: {}. Nothing more is sent to them.", n(r.bounced), n(r.reported)) : Hx('SayAmazonDoesNotKeepTheAddressesThatTakeNoMailO64lk', "Amazon does not keep the addresses that take no mail or report an email as spam, so {Mench} cannot leave them alone")) + '</span>'
      + (r.on ? '' : '<button type="button" class="btn small" data-mailbackon="' + esc(handle) + '">' + Hx('SayHaveAmazonKeepThem49km', "Have Amazon keep them") + '</button>');
  const pmsMail = (c, r) => { const u = r && r.uses && r.uses[c.handle], had = pmsMailHad.get(c.handle.toLowerCase()); return u && u.here && u.what.includes('email') ? '<p class="pmsev" data-mailback="' + esc(c.handle) + '"' + (had ? ' data-asked="1">' + pmsMailSays(c.handle, had) : '>') + '</p>' : ''; };
  async function pmsMailFill(box, how) {
    const r = how || await ask('/api/pms/mailback?connection=' + encodeURIComponent(box.dataset.mailback)); if (!r || !r.ok || r.none) return;
    pmsMailHad.set(box.dataset.mailback.toLowerCase(), r); box.innerHTML = pmsMailSays(box.dataset.mailback, r);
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
    if (on && on.dataset.what) return void (await pmsForAll(on.dataset.pmsuseon, on.dataset.name, on.dataset.what, num ? num.value : '') && render());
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
  /* What stands in the details of a connection, in the order it is asked for: what is wrong and what repairs it; that it works, what it holds and where that is opened; what it may do, as one choice;
     and whom it serves, with who could take it over */
  const pmsWrong = c => { const w = c.wrong; return !w ? '' : '<div class="pmswr" role="alert"><b>' + esc(w.says) + '</b><p>' + (c.signin ? Hx('SayThatIsWhatAnsweredAsYouSignedInNothingIsBrou18ux', "That is what {} answered as you signed in, {}. Nothing is brought in before a sign-in is finished.", esc(c.pms ? c.pms.name : c.name), pmsAgo(w.since)) : w.how === 'wait' ? Hx('SayThatBeganItIsAskedAgainByItselfAndWhatItMiss4y06', "That began {}. It is asked again by itself, and what it missed is read then.", pmsAgo(w.since)) : Hx('SayThatBeganAndNothingNewComesInSinceWhatCameBe9qq6', "That began {}, and nothing new comes in since. What came before is still here, and what it missed is read once it works again.", pmsAgo(w.since))) + '</p><p class="pmswra">'
    + (w.how === 'signin' ? '<button type="button" class="btn small" data-pmssignin="' + esc(c.handle) + '">' + Hx('SaySignInAgain', "Sign in again") + '</button>' : w.how === 'key' ? '<button type="button" class="btn small" data-pmsrenew="' + esc(c.handle) + '">' + Hx('SayTypeTheNewKey', "Type the new key") + '</button>' : '')
    + '<button type="button" class="u" data-pmsupdate="' + esc(c.handle) + '">' + (w.how === 'key' ? Hx('SayTryTheOldOneAgain', "Try the old one again") : Hx('SayTryItAgainNow', "Try it again now")) + '</button></p></div>'; };
  const pmsAlone = c => !c.alone ? '' : '<div class="pmswr" role="alert"><b>' + Hx('SayNobodyKeepsThisConnection', "Nobody keeps this {connection}") + '</b><p>' + (c.alone.left ? Hx('SayWhoeverKeptItIsInNoneOfItsSpacesSinceItGoesO53yh', "Whoever kept it is in none of its {spaces} since {}. It goes on working for {} more days, and then it stops.", pmsAgo(c.alone.since), n(c.alone.left)) : Hx('SayWhoeverKeptItIsInNoneOfItsSpacesSinceAndItSt9635', "Whoever kept it is in none of its {spaces} since {}, and it stopped. What it brought in is still here.", pmsAgo(c.alone.since))) + '</p>'
    + (c.take ? '<p class="pmswra"><button type="button" class="btn small" data-pmstake="' + esc(c.handle) + '">' + Hx('SayTakeItOver', "Take it over") + '</button></p>' : '<p>' + Hx('SayWhoeverRunsOneOfThemCanTakeItOver2jkv', "Whoever runs one of them can take it over.") + '</p>') + '</div>';
  const PMSOPENS = [['Reservations', 'reservations'], ['Listings', 'listings'], ['Conversations', 'messages'], ['PMSEmails', 'messages'], ['PMSTexts', 'messages'], ['PMSWhatsApp', 'messages'], ['PMSEvents', 'calendar'], ['PMSTransactions', 'reconciliation']];
  const pmsLives = (c, shared) => { const t = c.totals, has = t && t.kinds && t.kinds.length ? t.kinds : [], opens = [...new Map(PMSOPENS.filter(([born, view]) => APP_VIEWS[view] && has.some(k => k.handle === H(born))).map(([, view]) => [view, view])).keys()];
    return !has.length || c.wrong ? '' : '<p class="pmslive"><b class="ok">' + Hx('SayWorking', "Working") + '</b>. ' + (c.last && c.last.at ? Hx('SayLastChange723p', "Last change {}.", pmsAgo(c.last.at)) + ' ' : '') + pmsHolds(t) + '.</p>' + (opens.length ? '<p class="pmsgo">' + opens.map((v, i) => '<a class="btn small' + (i ? ' line' : '') + '" href="' + esc(urlOf(v)) + '">' + esc(W(APP_VIEWS[v])) + '</a>').join('') + '</p>' : ''); };
  // What a connection may do at its app: one choice for all that it syncs, in a row like the one that says who sees it, and under it every kind with the same choice of its own, all of them shown (apps/3900164.page.window.js)
  const pmsMay = c => { const kinds = c.elements || []; if (!kinds.length) return ''; const at = pmsAllOf(kinds, k => k.perm);
    return '<div class="pmsmay" data-pmsmay="' + esc(c.handle) + '"><div class="pmssv"><span><b>' + Hx('SayWhatMayMenchDoAt49ox', "What may {Mench} do at {}?", esc(c.pms ? c.pms.name : '')) + '</b><small data-pmsmaysay>' + pmsMaySays(kinds, at, k => k.perm) + '</small></span>' + pmsAllPick(kinds, at, 'data-pmslevel') + '</div>' + pmsElements(c) + '</div>'; };
  const pmsMaySays = (kinds, at, permOf) => (at ? Hx('SayOneChoiceForAllThatItSyncsEachKindBelowCanBe9iqm', "One choice for all that it syncs. Each kind below can be set by itself.") : Hx('SayChosenOneByOneOfAreOn8qd2', "Chosen one by one: {} of {} are on", n(kinds.filter(k => permOf(k) !== 'none').length), n(kinds.length)));
  const pmsServes = c => { const ts = c.spaces || [], who = (c.heir || []).map(u => u.name), more = (c.heirs || 0) - who.length;
    return '<div class="pmssv"><span><b>' + Hx('SayWhoSeesIt', "Who sees it") + '</b><small>' + (ts.length ? esc(ts.map(t => t.name).join(', ')) + ': ' + (c.people === 1 ? Hx('Say1Person17jk', "1 person") : Hx('SayPeople4zq0', "{} people", n(c.people || 0))) : Hx('SayOnlyYou', "Only you")) + '</small></span><button type="button" class="btn small line" data-pmsspaces="' + esc(c.handle) + '" aria-haspopup="dialog">' + Hx('SayChange', "Change") + '</button></div>'
      + '<div class="pmssv"><span><b>' + Hx('SayWhoCouldTakeItOver', "Who could take it over") + '</b><small>' + (!ts.length ? Hx('SayNobodyPutItInASpaceAndWhoeverRunsThatCanShou9jxx', "Nobody. Put it in {a space}, and whoever runs that can, should you leave.") : who.length ? Hx('SayShouldYouLeave20lp', "{}, should you leave.", whoList([...who.map(esc), ...(more > 0 ? [Hx('SayOthers21qn', "{} others", n(more))] : [])])) : Hx('SayNobodyElseRunsItsSpacesYet8drm', "Nobody else runs its {spaces} yet.")) + '</small></span></div>'; };
  /* What the last run of a connection did stands under it for as long as the server holds that run: while it goes, and after it. One rule says so, for the card and for what is asked for once
     the card stands: a card drawn without what was then drawn into it showed and hid it with every reading of the page. What the clock started is no news and has no report.
       pmsShows   a report stands under this connection;   pmsRunOf   which run a report is of;   pmsHas   the page holds the report of the run the connection is at;
       pmsSettled   ...and that run is over and stands as the report says, so nothing is asked for */
  const pmsShows = c => !!c.run && c.run.how !== 'sync', pmsRunOf = r => (r && r.run ? r.run.what + ' ' + r.run.started : '');
  const pmsHas = c => { const had = pmsKept.get(c.handle.toLowerCase()); return !!had && !!c.run && pmsRunOf(had) === pmsRunOf(c); }, pmsSettled = c => pmsHas(c) && c.run.state !== 'running' && JSON.stringify(pmsKept.get(c.handle.toLowerCase()).run) === JSON.stringify(c.run);
  const pmsCard = (c, r, shared = false) => {
    const h = esc(c.handle), key = c.handle.toLowerCase(), open = pmsWide.has(key), loops = shared ? [] : ((r && r.loops) || {})[c.handle] || [];
    // Sync: where its app is read and something is set to sync
    const syncs = !shared && c.reads && c.company && (c.elements || []).some(k => k.perm && k.perm !== 'none');
    const acts = shared ? '' : (syncs ? '<button type="button" class="btn small line pmssync" data-pmsupdate="' + h + '"' + (c.run && c.run.state === 'running' ? ' disabled' : '') + ' title="' + Hx('SayReadEverythingItSyncsNow', "Read everything it syncs now") + '">' + icon('rotate') + '<span>' + Hx('SaySync', "Sync") + '</span></button>' : '')
      + (c.perf ? '<button type="button" class="pmsib" data-pmsocc="' + h + '"' + pmsTip(esc(W('PMSOccupancy'))) + '>' + pic('PMSOccupancy', 'chart-bar') + '</button>' : '') + '<button type="button" class="pmsib danger" data-pmsremove="' + h + '" data-name="' + esc(c.name) + '"' + pmsTip(esc(W('PMSRemove'))) + '>' + coverIcon('far fa-trash', 'times') + '</button>';
    // what is being brought in for the first time is shown as it goes, before anything else there is to say of it; a reading the clock started is not
    // (its report stands in the card as the page holds it, so a page that is drawn again shows it at once and not a moment later)
    const first = !!c.run && c.run.state === 'running' && c.run.what === 'import' && !c.run.how, goes = '<div class="pmsr" id="pmsr-' + esc(key) + '" aria-live="polite"' + (pmsShows(c) && pmsHas(c) ? ' data-of="' + esc(pmsRunOf(pmsKept.get(key))) + '"' : '') + '>' + (pmsShows(c) ? (pmsHas(c) ? pmsHtml(c.handle, pmsKept.get(key)) : pmsRunLine(c.run, c.handle)) : '') + '</div>';
    const meta = '<p class="pmsm"><a href="/@' + h + '" data-glance="@' + h + '">@' + h + '</a>' + (c.pms ? ' · ' + esc(c.pms.name) : '') + (c.account ? ' · ' + esc(c.account) : '') + ' ' + Hx('SayConnected7q58', "· connected {}", pmsAgo(c.since)) + '</p>';
    const details = shared ? pmsAlone(c) + (c.alone ? '' : pmsLives(c, true))
      // what a company this member belongs to brought in through another member's connection: read here, nothing else
      + meta + '<p class="pmsm">' + icon('eye') + ' ' + Hx('SayConnectedByYouReadWhatItBroughtInBecauseItBe76f9', "Connected by {}. You read what it brought in because it belongs to {}.", (c.by ? pmsAt(c.by) : Hx('SayAnotherMember2mdq', "another {member}")) + (c.site ? Hx('SayOn83xo', ", on {}", esc(c.site.name)) : ''), c.spaces && c.spaces.length ? whoList(c.spaces.map(pmsAt)) : Hx('SayASpace2d58', "{a space}")) + '</p>'
        + (pmsBrought(c) || '<p class="hint">' + Hx('SayNothingHasBeenBroughtInThroughItYet8f6f', "Nothing has been brought in through it yet.") + '</p>') + (c.lines ? pmsLines(c) : '')
      : pmsWrong(c) + (c.run && c.run.state === 'running' && c.run.how !== 'sync' ? '' : pmsLives(c)) + (first ? goes : '') + meta
      // made before a company was asked for: it is chosen here, and nothing is previewed or brought in before it is
      + (c.company ? '' : '<p class="pmsrun bad">' + icon('circle-xmark') + ' <span>' + Hx('SayThisConnectionHasNoSpaceYetAConnectionIsPlac9nh8', "This {connection} has no {space} yet. {A connection} is placed under its {site}, its {space} and you before it brings anything in, so the {space} comes first.") + ' <button type="button" class="btn small" data-pmscompany="' + h + '" data-name="' + esc(c.name) + '">' + Hx('SayChooseIts0c5b', "Choose its {}", (esc(W('PMSCompanyOf')).toLowerCase())) + '</button></span></p>')
      // one whose app is set up as it is connected: how far that is
      + (!c.reads ? '<div data-pmssetup="' + h + '">' + pmsSetup(c).html + '</div>'
        : pmsAsksWhich(c) + pmsMay(c) + (c.company ? pmsServes(c) : '') + pmsUses(c, r) + pmsMail(c, r) + pmsCfLine(c) + pmsTells(c) + (first ? '' : pmsStands(c))
        + (c.changes && (c.changes.waiting || c.changes.refused) ? '<p class="pmsev"><span>' + pic('PMSChanges', 'right-left') + ' ' + Hx('SayChangedHereWaitingToBeSentNotTaken0565', "Changed here: {} waiting to be sent, {} not taken.", String(c.changes.waiting), String(c.changes.refused)) + '</span></p>' : '')
        + (c.lines ? pmsLines(c) : '')
        // an app signed in to at its maker: when its maker stops taking the sign-in, it is signed in to again from here
        + (c.signs && !c.signin ? '<p class="pmsev">' + icon('right-to-bracket') + '<span class="dim">' + Hx('SaySignedInAtAs92dr', "Signed in at {} as {}.", esc(c.pms ? c.pms.name : ''), esc(c.account || '')) + ' <button type="button" class="u" data-pmssignin="' + h + '">' + Hx('SaySignInAgain', "Sign in again") + '</button></span></p>' : '')
        + (first ? '' : goes));
    return '<article class="pmsc' + (open ? ' open' : '') + '" ' + (shared ? 'data-pmsshared' : 'data-pmsconn') + '="' + h + '" data-pmskey="' + esc(key) + '"><div class="pmsl pmslt">'
      + '<span class="pmsnm"><a class="pmsln" href="/@' + h + '" data-glance="@' + h + '"><span class="pmsci">' + coverIcon(c.cover, 'link') + '</span><b>' + esc(c.name) + '</b></a><span class="pmsls">' + esc(c.pms ? c.pms.name : '') + '</span></span>'
      + '<span class="pmsst" data-pmsstate>' + pmsMark(c, undefined, shared) + '</span>' + pmsSpaces(c, shared) + '<span class="pmswhen">' + pmsWhen(c) + '</span>'
      + '<span class="pmsb"><button type="button" class="pmsib pmstg" data-pmswide="' + h + '" aria-expanded="' + (open ? 'true' : 'false') + '"' + pmsTip(Hx('SayDetails', "Details")) + '>' + icon('chevron-down') + '</button></span></div>'
      + '<div class="pmsd"' + (open ? '' : ' hidden') + '>' + (acts ? '<p class="pmsacts">' + acts + '</p>' : '') + details + '</div></article>';
  };
  /* A member's connections, where Apps draws them (apps/6287.page.js): those to one app on the page of that app, and every one, whatever its app, on a page of its own (/apps/@Connections).
     Each is a row: { at: when it was last active, html, bad: something is wrong with it, wait: its app has no connector yet, app }. The latest active first */
  const cnRows = (r, ag) => [...((r && r.connections) || []).map(c => ({ at: pmsAt$(c), html: pmsCard(c, r), bad: pmsBad(c), wait: !c.reads, app: c.pms ? c.pms.handle : '' })), ...(ag && ag.agents ? agentRows(ag).map(x => ({ ...x, models: true })) : [])].sort((x, y) => new Date(y.at || 0) - new Date(x.at || 0));
  // what the member's spaces brought in through somebody else's: read here, nothing else
  const cnShared = r => { const of = (r && r.shared) || []; return !of.length ? '' : '<h2 class="sec cnxh"><span>' + pic('PMSCompanyOf', 'user') + Hx('SayFromYourSpaces', "From your {spaces}") + '<b>' + n(of.length) + '</b></span>' + cnxClock() + '</h2><div class="pmscs cnx">' + of.map(c => pmsCard(c, r, true)).join('') + '</div>'; };
  // Read before the rows are drawn: back from signing in at an app's maker, what came of it is said once, and that connection's details stand open. Gives what is done once they stand: an import under way is followed
  function cnLive(r, of) {
    pmsSeen = r; for (const c of r.connections || []) if (!c.run) pmsKept.delete(c.handle.toLowerCase());
    if (new URLSearchParams(location.search).has('signed')) history.replaceState(history.state, '', location.pathname);
    if (r.came && r.came.at !== pmsCame) { pmsCame = r.came.at; if (r.came.connection) pmsWide.add(String(r.came.connection).toLowerCase()); const say = r.came.say; if (say) setTimeout(() => toast(say), 50); }
    return () => { pmsMailOpen(); for (const c of r.connections || []) if (pmsShows(c) && !pmsSettled(c)) pmsReport(c.handle); pmsFollow(r, of); };      // (a report the page holds is asked for again while its run goes on, and not after)
  }
  // The part of an app's page that is about connecting to it: what adds a connection, the ones there are, and, while there is none, what it takes or what would be brought in
  function cnApp(r, go, sec, start) {
    const x = r.app, h = esc(x.handle), title = esc(W('PMSConnections'));
    if (!ME) { go.push('<a class="btn" href="' + esc(loginFor()) + '">' + esc(W('login')) + '</a>'); }
    if (r.model) {                                           // an AI model: connected by a key of the member's own, and by its own app, which brings Mench in
      const d = r.model, a = (d.agents || [])[0]; if (!a) return;
      const keys = a.key.conn || given('MayConnectAIModels'), brings = given('MayUseOutsideAgents');      // (who connects one more, and who has an agent outside Mench read and write for them)
      if (ME && a.key.can && keys) go.push('<button type="button" class="btn" data-aiopen="' + h + '">' + (a.key.conn ? Hx('SayManage', "Manage") : pic('PMSConnect', 'plus') + ' ' + esc(W('PMSConnect'))) + '</button>');
      const rows = ME ? agentRows(d) : [], steps = [!a.key.conn && (!ME || keys) && a.steps.partial, !a.connections.length && (!ME || brings) && a.steps.full].filter(Boolean);
      if (rows.length) sec(title, '<div class="pmscs cnx">' + rows.map(c => c.html).join('') + '</div>', rows.length);
      if (steps.length || (a.steps.full && ME && brings)) sec(Hx('SayHowToConnectIt', "How to connect it"), steps.map(agentSteps).join('') + (a.steps.full && (!ME || brings) ? agentAddress(d) : ''));
      return;
    }
    const c = r.connections; if (!c || !c.ready || !ME) return; start.push(cnLive(c, plainly(x.handle))); if (cnNext()) { sec('', cnNext()); start.push(cnNextSay); }
    const p = (c.pmss || [])[0], rows = cnRows(c), shared = cnShared(c);
    if (c.allowed && p && p.connectable) go.push('<button type="button" class="btn" data-pmsopen="' + h + '">' + pic('PMSConnect', 'plus') + ' ' + esc(W('PMSConnect')) + '</button>');
    if (rows.length) sec(title, '<div class="pmscs cnx">' + [...rows.filter(y => y.bad), ...rows.filter(y => !y.bad)].map(y => y.html).join('') + '</div>', rows.length);
    if (shared) sec(rows.length ? '' : title, shared);
    if (!c.allowed) return sec(rows.length || shared ? '' : title, notGiven('MayConnectApps'));
    if (rows.length || !p) return;
    const kinds = p.kinds || [];
    sec(title, '<p class="hint pad">' + Hx('SayNoneYetAddAConnectionAndItStaysInStepByItsel4sna', "None yet. Add {a connection} and it stays in step by itself from then on. Add as many as you like.") + '</p>'
      + (kinds.length ? '<p class="apxkh">' + Hx('SayWhatItCanBringIn', "What it can bring in") + '</p><ul class="apxk">' + kinds.map(k => '<li>' + coverIcon(k.cover, 'cube') + '<span><b>' + esc(k.name) + '</b><small>' + esc(k.about || '') + '</small></span></li>').join('') + '</ul>' : ''));
  }
  // Every connection, whatever its app. What needs its member comes first (Connection Errors), then what is being set up (Initiating), then the live ones, group by group
  async function cnEvery() {
    document.title = W('PMSConnections') + ' | ' + SITE.name; appPage = 'PMSImporter';
    const [r, ag] = await Promise.all([get('/api/pms?app=*'), get('/api/agents').catch(() => null)]), back = '<p class="stback"><a data-keep href="' + esc(urlOf('pms')) + '">' + icon('arrow-left') + ' ' + esc(W('PMSImporter')) + '</a></p>';
    const live$ = r && r.ready ? cnLive(r, '*') : () => {}; ready = () => { live$(); stBehind(); };
    const groups = (r && r.groups) || [], models = groups.find(g => g.born === 'aimodels'), rows = cnRows(r, ag).map(x => ({ ...x, group: x.models ? (models || {}).handle : (groups.find(g => g.apps.includes(x.app)) || {}).handle })), wrong = rows.filter(x => x.bad), waits = rows.filter(x => !x.bad && x.wait), live = rows.filter(x => !x.bad && !x.wait);
    const part = (g, of) => !of.length ? '' : '<section class="cnxg"><p class="cnxgh">' + (g ? '<a href="' + esc(stUrl('pms', { group: g.handle })) + '">' + esc(g.name) + '</a>' : Hx('SayOtherConnectors582j', "Other {Connectors}")) + '<b>' + n(of.length) + '</b></p><div class="pmscs cnx">' + of.map(x => x.html).join('') + '</div></section>';
    // which site this is: a connection belongs to the site it is made on, and what it imports is placed under that site's entity
    const here = r && r.site ? '<p class="pmssite">' + coverIcon(r.site.cover, 'home') + '<span>' + Hx('SayYouAreOnAConnectionMadeHereBelongsToThisSite6hxv', "You are on {}. {A connection} made here belongs to this {site} for good, and imports for {a space} you choose when you make it. The {connection} is placed under three {entities}: this {site} ({}), that {space}, and you ({}). Everything it brings in is placed under the {connection} alone. The {members} of the {space} read it too. Your {connections} are listed and managed from every {site} you sign in on; each stays with the {site} it was made on.", '<b>' + esc(r.site.name) + '</b>' + (r.site.host ? ' (' + esc(r.site.host) + ')' : ''), pmsAt(r.site), pmsAt(ME)) + '</span></p>' : '';
    return appHead('apps') + '<div class="apx">' + back
      + (wrong.length ? '<h2 class="sec cnxbadh" id="connectionerrors"><span>' + icon('circle-xmark') + esc(menuSay('ConnectionStages', 'errors')) + '</span><b>' + n(wrong.length) + '</b></h2><div class="pmscs cnx cnxbad">' + wrong.map(x => x.html).join('') + '</div>' : '')
      + (waits.length ? '<h2 class="sec cnxh cnxwaith" id="initiating"><span>' + icon('clock') + esc(menuSay('ConnectionStages', 'initiating')) + '<b>' + n(waits.length) + '</b></span></h2><div class="pmscs cnx cnxwait">' + waits.map(x => x.html).join('') + '</div>' : '')
      // the title, its number and the clock over the times are one line: the list has no line of column titles
      + '<h2 class="sec cnxh" id="connections"><span>' + pic('PMSConnections', 'link') + esc(menuSay('ConnectionStages', 'live')) + '<b>' + n(live.length) + '</b></span>' + pmsCfAllBtn((r && r.connections) || []) + (live.length ? cnxClock() : '') + '</h2>'
      + (live.length ? groups.map(g => part(g, live.filter(x => x.group === g.handle))).join('') + part(null, live.filter(x => !groups.some(g => g.handle === x.group))) : rows.length ? '' : empty(Tx('SayNoConnectionsYet', "No {connections} yet"), Tx('SayChooseAConnectorInConnectorsToAddYourFirstCo4jn4', "Choose {a connector} in {Connectors} to add your first {connection}.")))
      + cnShared(r) + '<div class="cnfoot">' + (ag && ag.address && given('MayUseOutsideAgents') ? agentAddress(ag) : '') + here + '</div>'
      + '<p class="hint pad">' + icon('lock') + ' ' + Hx('SayWhatYouEnterIsTriedWithTheAppWhereMenchCanAs180y', "What you enter is tried with the app, where {Mench} can ask it, and kept locked: it is never shown again, here or anywhere. {A connection} reads and changes only what you gave it, and removing it keeps what it brought in, unless you say that this goes too.") + '</p></div>';
  }
  // The connectors, in Marketplace. An agent sends a member here to be let in (?connect=): the page asks that and nothing else
  views.pms = async () => {
    const at = new URLSearchParams(location.search), asking = at.get('connect') || ''; if (!asking || !ME) return stPage('pms');
    document.title = W('PMSImporter') + ' | ' + SITE.name; return appHead('PMSImporter') + agentAsk(asking, await get('/api/connect?r=' + encodeURIComponent(asking)).catch(() => null));
  };
  // what a host does next, on a site whose home page shows what Genie does (apps/3901319.page.js)
  const cnNext = () => (ME && SITE.homeKind === 'genie' ? '<div data-hostnext></div>' : ''), cnNextSay = () => { if (document.querySelector('[data-hostnext]')) late('hostNext'); };
  const cnRefused = at => { const why = agentRefused(at.get('refused') || ''); return why ? '<p class="agno" role="status">' + icon('circle-xmark') + '<span>' + why + '</span></p>' : ''; };
  const cnAllLink = () => { const k = stApps.data ? stApps.data.all.reduce((t, x) => t + (stLinks(x) ? x.n || 0 : 0), 0) : 0; return k ? '<a class="btn small line" href="' + esc(appOn('apps', '@' + H('PMSConnections'))) + '">' + pic('PMSConnections', 'link') + '<span>' + Hx('SayAllConnections', "All {connections}") + '</span><b>' + n(k) + '</b></a>' : ''; };
  // What an address of Connectors may say besides: a sign-in that came back, and how booked the listings are, whose window opens once
  const cnOver = at => ({ extra: cnAllLink(), over: cnRefused(at) + cnNext(), ready: () => { cnCame(at); cnNextSay(); } });      // what Apps shows over the connectors, and over every app (apps/6287.page.js)
  function cnCame(at) {
    if (at.has('signed')) return go(appOn('apps', '@' + H('PMSConnections')) + '?signed=' + plainly(at.get('signed')));
    const d = $('dlg'); if (at.has('occupancy') && !pmsOccAuto && !(d && d.open)) { pmsOccAuto = true; pmsOccOpen({ tag: at.get('occupancy') || '', syncing: at.get('syncing') !== '0' }); }
  }
