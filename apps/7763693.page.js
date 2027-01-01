  /* Domains (apps/7763693.js). The domain is the one thing asked: the name is made from it, and the line, the picture, what the
     site is for and its first intent each start as something good enough. The preview beside them is the site as it will open.
     Pressed, the site is made and its domain is on its way: four steps, the records it needs with what each says today in plain
     words, looked at again every fifteen seconds while the page is open. */
  const dm = { on: false, site: '', siteName: '', typed: '', look: null, name: '', line: '', intent: '', kind: 'community', cover: '', pic: '', own: {}, busy: false, seq: 0, sites: null, at: {}, timer: null };
  const dmIntent = (kind, name) => (kind === 'personal' ? Tx('SayHelloThisIs5sfj', "Hello, this is {}", name) : Tx('SayWelcomeTo49ks', "Welcome to {}", name)) + '\n\n'
    + (kind === 'manager' ? Tx('SayStayingWithUsOrThinkingAboutItWriteHereAndWe5di6', "Staying with us, or thinking about it? Write here and we will help.") : kind === 'personal' ? Tx('SayWhatIWriteAndWhatIAmWorkingOnGoesHere1qlk', "What I write and what I am working on goes here.") : Tx('SayThisIsWhereWeWriteAskAndPlanTogetherSayHello9vsq', "This is where we write, ask and plan together. Say hello in {a reply}."));
  const dmName = () => (dm.own.name ? dm.name : (dm.look && dm.look.ok && dm.look.name) || '').trim() || Tx('SayYourSite', "Your {site}");
  const dmLine = () => (dm.own.line ? dm.line : Tx('SayWelcomeTo49ks', "Welcome to {}", dmName()));
  const dmFirst = () => (dm.own.intent ? dm.intent : dmIntent(dm.kind, dmName()));
  views.domains = async () => {
    document.title = W('Domains') + ' | ' + SITE.name;
    if (!ME) return signInFirst();
    const r = await get('/api/domains');
    if (!r || !r.ok) return appHead('Domains') + empty(Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"), esc((r && r.error) || ''));
    if (!r.ready) return appHead('Domains') + empty(Tx('SayDomainsIsBeingPrepared', "{Domains} is being prepared"), Tx('SayItIsWrittenWhenTheServerStartsTryAgainInAMin9yhi', "It is written when the server starts. Try again in a minute."));
    const starts = given('MayStartSpaces'); dm.sites = r; if (!r.sites.length && !dm.on && starts) dm.on = true;      // (a new site is a new space. Another domain for one of theirs is for whoever it is of)
    ready = () => { dmDraw(); dmLoop(); };
    return appHead('Domains') + '<div class="pf ex dm">' + (r.host && r.host.why ? '<p class="exsay bad" role="alert">' + (r.host.why === 'none' ? Hx('SayNoRenderConnectionOfAnAdministratorServesMen0akt', "No {Render} {connection} of {an administrator} serves {Mench}, so a proved {domain} waits. Connect one in {}.", '<a href="' + urlOf('pms') + '">' + esc(W('PMSImporter')) + '</a>') : r.host.why === 'read' ? Hx('SayTheRenderConnectionMayOnlyReadSoAProvedDomai422k', "The {Render} {connection} may only read, so a proved {domain} waits. Set its services to {Read and write} in {}.", '<a href="' + urlOf('pms') + '">' + esc(W('PMSImporter')) + '</a>') : esc(r.host.why)) + '</p>' : '')
      + r.sites.map(dmSite).join('')
      + (!r.sites.length && !starts ? notGiven('MayStartSpaces') : '')
      + (r.sites.length && (starts || !r.may) ? '<p class="dmadd"' + (dm.on && r.may ? ' hidden' : '') + '>' + (r.may ? '<button type="button" class="btn" data-dmnew>' + icon('plus') + ' ' + Hx('SayMakeAnotherSite', "Make another {site}") + '</button>' : '<span class="dim">' + Hx('SayYouHaveAsManyAsOneMemberMayHaveCloseOneFirst1ecm', "You have as many as one {member} may have ({}). Close one first.", String(r.per)) + '</span>') + '</p>' : '')
      + '<div id="dmmake"' + (dm.on && r.may ? '' : ' hidden') + '>' + dmForm(r) + '</div>' + (r.host ? '<p class="dim">' + Hx('SayMembersHaveDomainsHereOfAtMostTheValueOf0epk', "{Members} have {} {domains} here, of {} at most (the value of {}).", String(r.host.used), String(r.host.most), '<a href="/@DomainsAtMost">@DomainsAtMost</a>') + '</p>' : '') + '</div>';
  };
  // One site of theirs: its domains, each with how far it is
  const dmSite = s => '<section class="dmsite"><h2>' + avatar({ cover: s.cover, name: s.name }, 's') + ' <a href="/@' + esc(s.handle) + '">' + esc(s.name) + '</a>' + (s.by ? ' <small class="dim">@' + esc(s.by.handle) + '</small>' : '') + ((dm.sites || {}).may ? '<button type="button" class="btn small line" data-dmadd="' + esc(s.handle) + '" data-dmname="' + esc(s.name) + '">' + icon('plus') + ' ' + (s.hosts.length ? Hx('SayAnotherDomain', "Another {domain}") : Hx('SayConnectADomain', "Connect {a domain}")) + '</button>' : '') + '</h2>'
    + (s.hosts.length ? '' : '<p class="dim">' + Hx('SayItHasNoDomainNowTheSiteItsSpaceAndItsIntents2c9i', "It has no {domain} now. The {site}, its {space} and its {intents} are all there.") + '</p>')
    + s.hosts.map(h => '<div class="dmhost" data-dmhost="' + esc(h.host) + '"><p class="dmline"><b>' + (h.on === 'site' ? '<a href="https://' + esc(h.host) + '" target="_blank" rel="noopener">' + esc(h.host) + '</a>' : esc(h.host)) + '</b> <span class="dmstate" data-dmstate>' + (h.on === 'way' ? Hx('SayOnItsWay', "On its way") : '') + '</span><span class="dmacts">'
      + (h.on === 'site' ? '<button type="button" class="btn small line" data-dmcheck="' + esc(h.host) + '">' + Hx('SayLookNow', "Look now") + '</button> ' : '') + '<button type="button" class="btn small line" data-dmclose="' + esc(h.host) + '">' + Hx('SayClose', "Close") + '</button></span></p><div class="dmway" data-dmway>' + (dm.at[h.host] ? dmWay(dm.at[h.host]) : h.on === 'way' ? '<p class="dim">' + Hx('SayLookingAtItsDNS6ipm', "Looking at its DNS…") + '</p>' : '') + '</div></div>').join('') + '</section>';
  // How far a domain is: the steps, and under the first the records with what each says today
  function dmWay(r) {
    if (r.stage === 'live') return '<p class="dmgood">' + icon('check') + ' ' + Hx('SayItAnswersOpen7y2s', "It answers. Open {}", '<a href="https://' + esc(r.host) + '" target="_blank" rel="noopener">' + esc(r.host) + '</a>') + '</p>';
    const steps = menuChoices('DomainStages'), now = r.stage === 'off' ? 0 : steps.findIndex(e => e.key === r.stage);
    return (r.stage === 'off' ? '<p class="exsay bad">' + Hx('SayItDoesNotAnswerAsThisSiteJustNow7wvj', "It does not answer as this {site} just now.") + '</p>' : '') + '<ol class="dmsteps">' + steps.map((e, i) => '<li class="' + (i < now ? 'dmdone' : i === now ? 'dmon' : '') + '"' + (i === now ? ' aria-current="step"' : '') + '><span class="dmdot">' + (i < now ? icon('check') : i + 1) + '</span><div><b>' + esc(e.name) + '</b>'
      + (i === now ? '<p class="dim">' + esc(e.about || '') + '</p>' + (e.key === 'records' ? dmRecords(r) : r.held ? '<p>' + Hx('SayEverythingIsRightOnYourSideOurHostHasNotTake5ipy', "Everything is right on your side. Our host has not taken it yet, and {an administrator} was told.") + '</p>' : '') : '') + '</div></li>').join('') + '</ol>';
  }
  const dmSays = l => { const at = esc((l.now || []).join(', '));
    return l.state === 'ok' ? icon('check') + ' ' + Hx('SayFound', "Found") : l.key === 'txt' ? Hx('SayNotThereYetItProvesTheDomainIsYoursTheOthers7czh', "Not there yet. It proves the {domain} is yours: the others here do not, since it led to {Mench} before or somebody else typed it too")
      : l.key === 'caa' ? Hx('SayNotThereYetYourDomainNamesWhoMayMakeItsCerti77v9', "Not there yet. Your {domain} names who may make its certificates, and ours is not among them") : l.state === 'wrong' ? Hx('SayItLeadsToNowChangeItToThis435c', "It leads to {} now. Change it to this", '<b>' + at + '</b>')
      : l.state === 'extra' ? Hx('SayRightButThereAreOthersBesideItRemoveThem2pem', "Right, but there are others beside it: {}. Remove them", '<b>' + at + '</b>') : l.state === 'proxy' ? Hx('SayCloudflareStandsInFrontOfItTheOrangeCloudPre11yq', "Cloudflare stands in front of it (the orange cloud). Press the cloud so that it turns grey: DNS only")
      : l.state === 'remove' ? Hx('SayRemoveThisOneItSendsSomeVisitorsElsewhere67r8', "Remove this one: {}. It sends some visitors elsewhere", '<b>' + at + '</b>') : Hx('SayNotThereYet', "Not there yet"); };
  function dmRecords(r) {
    if (r.unknown) return '<p>' + Hx('SayTheNameServersOfDidNotAnswerJustNowWeLookAga16cw', "The name servers of {} did not answer just now. We look again in a moment.", esc(r.host)) + '</p>';
    if (r.gone) return '<p>' + Hx('SayIsNotRegisteredYetOrWasOnlyJustBuyItWhereYou89xb', "{} is not registered yet, or was only just. Buy it where you like: your {site} is made and waits for it.", '<b>' + esc(r.host) + '</b>') + '</p>';
    const who = r.provider ? menuEntry('DomainProviders', r.provider) : null, there = who && /^https:\/\//.test(who.about || '') ? who.about : '', copy = v => v ? '<button type="button" class="dmcopy" data-dmcopy="' + esc(v) + '" title="' + Hx('SayCopy', "Copy") + '" aria-label="' + Hx('SayCopy', "Copy") + '">' + icon('copy') + '</button>' : '';
    return '<p>' + (who ? there ? Hx('SayTheDNSOfThisDomainIsAt5gkv', "The DNS of this {domain} is at {}.", '<a href="' + esc(there) + '" target="_blank" rel="noopener">' + esc(who.name) + '</a>') : Hx('SayTheDNSOfThisDomainIsAt5gkv', "The DNS of this {domain} is at {}.", esc(who.name)) : Hx('SayOpenTheDNSSettingsWhereYouBoughtTheDomain8meg', "Open the DNS settings where you bought the {domain}.")) + ' ' + Hx('SayMakeItSayExactlyThis96go', "Make it say exactly this:") + '</p>'
      + '<div class="dmtw"><table class="dmt"><thead><tr>' + menuHeads('DomainRecordParts') + '</tr></thead><tbody>' + r.lines.map(l => '<tr class="' + (l.state === 'ok' ? 'ok' : 'no') + '">' + menuCells('DomainRecordParts', { type: '<th scope="row">' + esc(l.type) + '</th>', name: '<td class="dmnm" data-l="' + esc(menuSay('DomainRecordParts', 'name')) + '"><code>' + esc(l.name) + '</code>' + (l.value ? copy(l.name) : '') + '</td>', value: '<td' + (l.value ? ' data-l="' + esc(menuSay('DomainRecordParts', 'value')) + '"' : '') + '>' + (l.value ? '<code>' + esc(l.value) + '</code>' + copy(l.value) : '') + '</td>', now: '<td class="dmnow">' + dmSays(l) + '</td>' }) + '</tr>').join('') + '</tbody></table></div>'
      + '<p class="dim">' + Hx('SayARecordCanTakeAFewMinutesToShowYouCanLeaveTh2qe8', "A record can take a few minutes to show. You can leave this page: you are emailed when it is live.") + '</p>';
  }
  /* ---------- the maker ---------- */
  const dmForm = r => '<form class="dmform" id="dmform" novalidate><div class="dmask"><p class="dmfor" id="dmfor" hidden></p>'
    + '<label class="dmf"><span>' + Hx('SayYourDomain', "Your {domain}") + '</span><input class="field dmdom" id="dmdom" type="text" inputmode="url" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="253" placeholder="' + Hx('SayMybrandCom9qwf', "mybrand.com") + '" value="' + esc(dm.typed) + '"><small id="dmlook" role="status"></small></label><p class="dmfor" id="dmown" hidden></p>'
    + '<div id="dmrest"><label class="dmf"><span>' + Hx('SayItsName', "Its name") + '</span><input class="field" id="dmname" type="text" maxlength="' + longest('CharactersInAName') + '" value="' + esc(dm.own.name ? dm.name : '') + '"><small id="dmhandle"></small></label>'
    + '<label class="dmf"><span>' + Hx('SayInOneLine', "In one line") + '</span><input class="field" id="dmtag" type="text" maxlength="' + longest('CharactersInADescription') + '" value="' + esc(dm.own.line ? dm.line : '') + '"></label>'
    + '<fieldset class="dmf dmkinds"><legend>' + esc(W('SiteKinds')) + '</legend>' + ((dm.sites || {}).kinds || []).map(e => '<label class="dmkind' + (dm.kind === e.key ? ' on' : '') + '"><input type="radio" name="dmkind" value="' + esc(e.key) + '"' + (dm.kind === e.key ? ' checked' : '') + '><span>' + coverIcon(e.cover) + '<b>' + esc(e.name) + '</b><small>' + esc(e.about || '') + '</small></span></label>').join('') + '</fieldset>'
    + '<div class="dmf"><span>' + Hx('SayItsPicture', "Its picture") + '</span><p class="dmpic"><button type="button" class="btn small line" data-dmpic>' + icon('image') + ' ' + Hx('SayChooseAPicture', "Choose a picture") + '</button> <small id="dmpicsay" class="dim">' + Hx('SayUntilThenItsFirstLetter09mp', "Until then, its first letter") + '</small><input type="file" id="dmfile" accept="image/jpeg,image/png,image/webp" hidden></p></div>'
    + '<label class="dmf"><span>' + Hx('SayYourFirstIntent', "Your first {intent}") + '</span><textarea class="field" id="dmintent" rows="4" maxlength="' + longest('CharactersInAnIntent') + '"></textarea><small>' + Hx('SayItIsPublishedAsYoursAndStandsAtTheTopOfYourS7net', "It is published as yours and stands at the top of your {site}. Change it, or empty it to start without one.") + '</small></label></div>'
    + '<div class="dmgo"><button type="submit" class="btn" id="dmgo">' + icon('check') + ' ' + Hx('SayMakeMySite', "Make my {site}") + '</button><p class="exsay" id="dmsay" role="alert" hidden></p><small class="dim" id="dmtold">' + Hx('SayEverythingCanBeChangedLaterTheAdministrators31ig', "Everything can be changed later. The {administrators} of {Mench} get {an intent} with these answers.") + '</small></div></div>'
    + '<div class="dmpreview" aria-label="' + Hx('SayYourSiteAsItWillOpen', "Your {site} as it will open") + '"><div class="dmbar">' + icon('lock') + '<span id="dmaddr"></span></div><div class="dmpage"><nav id="dmnav" aria-hidden="true"></nav><div class="dmhome"><div class="dmhero" id="dmhero"></div><div class="dmfirst" id="dmfirst"></div></div></div></div></form>';
  // the preview and the defaults, drawn from what has been typed so far
  function dmDraw() {
    if (!$('dmform')) return; const name = dmName(), k = dm.look, known = k && k.ok, first = dmFirst().split('\n'), there = known && k.taken && k.taken.mine;
    $('dmaddr').textContent = known ? k.host : dm.typed || Tx('SayMybrandCom9qwf', "mybrand.com");
    $('dmname').placeholder = name; $('dmtag').placeholder = dmLine(); if (!dm.own.intent && document.activeElement !== $('dmintent')) $('dmintent').value = dmFirst();
    $('dmhandle').textContent = known && !dm.own.name ? '@' + k.handle : '';
    $('dmown').hidden = !(known && k.own && !dm.site); if (known && k.own && !dm.site) $('dmown').innerHTML = Hx('SayIsYoursAlready5cpj', "{} is yours already.", '<a href="/@' + esc(k.own.handle) + '">@' + esc(k.own.handle) + '</a>') + ' <button type="button" class="btn small line" data-dmadd="' + esc(k.own.handle) + '" data-dmname="' + esc(k.own.name) + '">' + Hx('SayMakeItThisSite', "Make it this {site}") + '</button>';
    const old = !!(dm.site || there); $('dmrest').hidden = old; document.querySelector('.dmpreview').hidden = old; $('dmform').classList.toggle('one', old); $('dmtold').hidden = old;      // a site that is made already: only its domain is asked
    $('dmfor').hidden = !dm.site; if (dm.site) $('dmfor').innerHTML = Hx('SayADomainFor7wg7', "{A domain} for {}", '<b>' + esc(dm.siteName || dm.site) + '</b>') + (given('MayStartSpaces') ? ' <button type="button" class="btn small line" data-dmnew>' + Hx('SayMakeANewSiteInstead', "Make a new {site} instead") + '</button>' : '');
    $('dmgo').lastChild.textContent = ' ' + (old ? Tx('SayConnectIt', "Connect it") : Tx('SayMakeMySite', "Make my {site}"));
    $('dmnav').innerHTML = ((((dm.sites || {}).kinds || []).find(k => k.key === dm.kind) || {}).menu || []).map(a => '<span title="' + esc(a.name) + '">' + coverIcon(a.cover, 'square') + '</span>').join('');
    $('dmhero').innerHTML = (dm.pic ? '<img src="' + esc(dm.pic) + '" alt="">' : '<span class="dmletter">' + esc(name.slice(0, 1).toUpperCase()) + '</span>') + '<h3>' + esc(name) + '</h3><p>' + esc(dmLine()) + '</p>';
    $('dmfirst').innerHTML = dmFirst().trim() ? '<b>' + esc(first[0]) + '</b>' + (first.slice(1).join('\n').trim() ? '<p>' + esc(first.slice(1).join('\n').trim()).replace(/\n/g, '<br>') + '</p>' : '') : '';
    $('dmfirst').hidden = !dmFirst().trim();
    const say = $('dmlook'), who = known && k.provider ? menuEntry('DomainProviders', k.provider) : null;
    say.className = k && (k.bad || (known && k.taken && !k.taken.mine)) ? 'bad' : '';
    say.innerHTML = !dm.typed.trim() ? Hx('SayTheOneThingWeNeedEverythingElseHasAStartAlre5yol', "The one thing we need. Everything else has a start already.") : !k ? Hx('SayLooking64uq', "Looking…") : k.bad ? esc(k.say) : k.waiting ? Hx('SayItIsOnItsWayAlreadyFor900e', "It is on its way already, for {}.", '<a href="/@' + esc(k.waiting) + '">@' + esc(k.waiting) + '</a>')
      : k.taken && !k.taken.mine ? Hx('SayItIsASiteOnMenchAlready0rg3', "It is {a site} on {Mench} already: {}", '<a href="/@' + esc(k.taken.handle) + '">' + esc(k.taken.name) + '</a>') : k.taken ? Hx('SayYourSiteHasThisDomainOnMenchGoOnAndWeBringIt6ivz', "Your {site} {} has this {domain} on {Mench}. Go on, and we bring it live.", '<b>@' + esc(k.taken.handle) + '</b>')
      : k.gone ? Hx('SayNotRegisteredYetOrOnlyJustMakeTheSiteNowAndB81qg', "Not registered yet, or only just. Make the {site} now and buy the {domain} when you like: it waits.") : k.unknown ? Hx('SayItsNameServersDidNotAnswerJustNowYouCanGoOnA833u', "Its name servers did not answer just now. You can go on all the same.")
      : (k.others ? Hx('SaySomebodyElseIsConnectingItTooWhoeverAddsTheL8xr2', "Somebody else is connecting it too. Whoever adds the line we give them has it.") + ' ' : '') + (who ? Hx('SayGoodItsDNSIsAtWhereYouWillAddTwoRecords7y6b', "Good. Its DNS is at {}, where you will add two records.", esc(who.name)) : Hx('SayGoodYouWillAddTwoRecordsWhereYouBoughtIt6z4q', "Good. You will add two records where you bought it."));
    $('dmgo').disabled = dm.busy || !!(k && (k.bad || k.waiting || (k.taken && !k.taken.mine))) || !dm.typed.trim() || !(dm.sites || {}).may;
  }
  let dmWait = null;
  function dmTyped() { dm.look = null; clearTimeout(dmWait); const n = ++dm.seq, t = dm.typed.trim(); dmDraw(); if (!t) return;
    dmWait = setTimeout(async () => { const r = await get('/api/domains?look=' + encodeURIComponent(t)).catch(() => null); if (n !== dm.seq) return; dm.look = r && (r.ok || r.bad) ? r : null; dmDraw(); }, /\.[a-z]{2,}$/i.test(t) ? 350 : 900); }
  document.addEventListener('input', e => { const t = e.target, v = t.value; if (!t.id || !t.closest || !t.closest('#dmform')) return;
    if (t.id === 'dmdom') { dm.typed = v; return dmTyped(); }
    if (t.id === 'dmname') { dm.name = v; dm.own.name = !!v.trim(); } else if (t.id === 'dmtag') { dm.line = v; dm.own.line = !!v.trim(); } else if (t.id === 'dmintent') { dm.intent = v; dm.own.intent = true; } else return; dmDraw(); });
  document.addEventListener('change', async e => { const t = e.target; if (!t.closest || !t.closest('#dmform')) return;
    if (t.name === 'dmkind') { dm.kind = t.value; document.querySelectorAll('.dmkind').forEach(l => l.classList.toggle('on', l.contains(t))); return dmDraw(); }
    if (t.id !== 'dmfile' || !t.files.length) return; const f = t.files[0], say = $('dmpicsay'), lim = SITE.uploads; t.value = '';
    if (!lim || !/^image\//.test(f.type)) { say.textContent = Tx('SayThatIsNotAPhotoOrAVideo', "That is not a photo or a video"); return; }
    const blob = await smaller(f); if (blob.size > lim.photo) { say.textContent = Tx('SayThatFileIsTooLargeUpTo1uv5', "That file is too large: up to {}", sizeOf(lim.photo)); return; }
    const r = await sendFile(blob, part => { say.textContent = Tx('SaySending6948', "Sending: {}%", Math.round(part * 100)); });
    if (!r || !r.ok) { say.textContent = (r && r.error) || Tx('SayThatDidNotWorkTryAgain4st2', "That did not work. Try again"); return; }
    dm.cover = r.handle; dm.pic = URL.createObjectURL(blob); say.textContent = ''; dmDraw(); });
  document.addEventListener('submit', async e => { if (e.target.id !== 'dmform') return; e.preventDefault(); if (dm.busy || $('dmgo').disabled) return;
    const say = $('dmsay'); dm.busy = true; say.hidden = true; dmDraw();
    const d = new Date(), day = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
    const r = await post('/api/domains/make', { domain: dm.typed, site: dm.site || undefined, name: dmName(), line: dmLine(), kind: dm.kind, cover: dm.cover, intent: dmFirst(), day }).catch(() => null);
    dm.busy = false; const old = !!dm.site;
    if (!r || !r.ok) { say.hidden = false; say.className = 'exsay bad'; say.textContent = (r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"); return dmDraw(); }
    Object.assign(dm, { on: false, site: '', siteName: '', typed: '', look: null, name: '', line: '', intent: '', kind: 'community', cover: '', pic: '', own: {} });
    toast(old ? Tx('SayNowPointAtYourSite22h0', "Now point {} at your {site}", r.host) : Tx('SayYourSiteIsMadeNowPointAtIt6kjo', "Your {site} is made. Now point {} at it", r.host)); await render(); const at = document.querySelector('[data-dmhost="' + CSS.escape(r.host) + '"]'); if (at) at.scrollIntoView({ block: 'start', behavior: 'smooth' }); });
  // a site made by going through its form on Mench: what is left to do stands on the page of the app (apps/6016312.trees.js)
  const dmWalked = (body, r) => { toast(Tx('SayYourSiteIsMadeNowPointAtIt6kjo', "Your {site} is made. Now point {} at it", r.host)); go(urlOf('domains')); };
  // each domain on its way, looked at now and again every fifteen seconds while the page is open
  async function dmLook(host) {
    const r = await post('/api/domains/check', { host }).catch(() => null), box = document.querySelector('[data-dmhost="' + CSS.escape(host) + '"]'); if (!r || !r.ok || !box) return r;
    const was = dm.at[host], state = box.querySelector('[data-dmstate]'); dm.at[host] = r;
    const html = dmWay(r), way = box.querySelector('[data-dmway]'); if (way.innerHTML !== html) way.innerHTML = html;
    state.textContent = r.stage === 'live' ? menuSay('DomainStages', 'live') : r.stage === 'off' ? Tx('SayNotAnswering', "Not answering") : Tx('SayOnItsWay', "On its way"); state.className = 'dmstate ' + r.stage;
    if (r.stage === 'live' && was && was.stage !== 'live') toast(Tx('SayIsLive34sk', "{} is live", host));
    return r;
  }
  async function dmLoop() { clearTimeout(dm.timer); if (route()[0] !== 'domains') return; const on = ((dm.sites || {}).sites || []).flatMap(s => s.hosts).filter(h => h.on === 'way' && (dm.at[h.host] || {}).stage !== 'live');
    for (const h of on.slice(0, 6)) { if (route()[0] !== 'domains') return; if (!document.hidden) await dmLook(h.host); }
    if (on.length) dm.timer = setTimeout(dmLoop, 15000); }
  document.addEventListener('click', async e => { const b = e.target.closest && e.target.closest('[data-dmnew], [data-dmadd], [data-dmpic], [data-dmcheck], [data-dmclose], [data-dmcopy]'); if (!b) return;
    if (b.dataset.dmpic !== undefined) return $('dmfile').click();
    if (b.dataset.dmcopy !== undefined) { try { await navigator.clipboard.writeText(b.dataset.dmcopy); toast(Tx('SayCopied', "Copied")); } catch (x) { toast(b.dataset.dmcopy); } return; }
    if (b.dataset.dmnew !== undefined || b.dataset.dmadd !== undefined) { dm.on = true; dm.site = b.dataset.dmadd || ''; dm.siteName = b.dataset.dmname || ''; const add = document.querySelector('.dmadd'); if (add) add.hidden = true; $('dmmake').hidden = false; dmDraw(); $('dmmake').scrollIntoView({ block: 'start', behavior: 'smooth' }); return $('dmdom').focus({ preventScroll: true }); }
    if (b.dataset.dmcheck !== undefined) { b.disabled = true; await dmLook(b.dataset.dmcheck); b.disabled = false; return; }
    const host = b.dataset.dmclose; if (!(await sure(Tx('SayClose2mng', "Close {}?", host), Tx('SayCloseIt', "Close it"), Tx('SayTheSiteNoLongerOpensThereTheSiteItselfItsSpa08il', "The {site} no longer opens there. The {site} itself, its {space} and its {intents} are kept, and you can connect {a domain} to it again.")))) return;
    const r = await post('/api/domains/close', { host, confirm: true }).catch(() => null);
    if (!r || !r.ok) return toast((r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"));
    delete dm.at[host]; toast(r.off ? Tx('SayIsClosed55ve', "{} is closed", host) : Tx('SayIsClosedHereAnAdministratorTakesItOffOurHost5932', "{} is closed here. {An administrator} takes it off our host", host)); render(); });
