  // https://mench.com/@14980 Dropdowns
  async function websiteAsk() {
    const d = dialog(W('VerifyWebsite') || Tx('SayVerifyMyWebsite', "Verify my website"), pic('VerifyWebsite', 'check'), '<div id="wsbody"><p class="dim">' + esc((word('VerifyWebsite') || {}).about || '') + '</p>'
      + fl('wsdomain', Tx('SayYourDomain', "Your {domain}"), '<input class="field" id="wsdomain" name="domain" placeholder="' + Hx('SayExampleCom8car', "example.com") + '" autocomplete="off" autocapitalize="off" spellcheck="false" inputmode="url">')
      + '<div id="wshow"></div></div>' + dlgEnd(Tx('SayNext', "Next")), { website: '1' });
    return d;
  }
  document.addEventListener('submit', async e => {
    const f = e.target; if (!f.dataset || f.dataset.website !== '1') return;
    e.preventDefault();
    const btn = f.querySelector('button[type=submit]'), how = $('wshow'), check = f.dataset.step === 'check';
    btn.disabled = true; sayIn(f, '');
    const r = await post('/api/website', { domain: f.domain.value, check }).catch(() => null);
    btn.disabled = false;
    if (!r || (!r.ok && !r.token)) return sayIn(f, (r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"));
    if (r.website && r.website === r.domain && r.by) { $('dlg').close(); toast(Tx('SayIsVerified5qmm', "{} is verified", r.domain)); return render(); }
    f.dataset.step = 'check'; btn.textContent = Tx('SayCheckNow', "Check now"); f.domain.readOnly = true;
    how.innerHTML = '<p>' + Hx('SayDoOneOfTheseTwoOnThenPressCheckNow38dg', "Do one of these two on {}, then press {[Check now]}.", '<b>' + esc(r.domain) + '</b>') + '</p>'
      + '<p class="wsopt"><b>' + Hx('SayADNSRecord4lzq', "A DNS record") + '</b><span class="dim">' + Hx('SayAddATXTRecordToTheDomainWithThisValue3t9w', "Add a TXT record to the {domain} with this value:") + '</span><code class="wscode" data-copy="' + esc(r.token) + '">' + esc(r.token) + '</code></p>'
      + '<p class="wsopt"><b>' + Hx('SayOrAFile', "Or a file") + '</b><span class="dim">' + Hx('SayPutATextFileWithThatSameLineAt2lbk', "Put a text file with that same line at:") + '</span><code class="wscode" data-copy="' + esc(r.file) + '">' + esc(r.file) + '</code></p>';
    if (check) sayIn(f, r.error || Tx('SayNotFoundYet', "Not found yet"));
  });
  document.addEventListener('click', e => { const c = e.target.closest('.wscode[data-copy]'); if (c) copyText(c.dataset.copy); });
  // Copy a handle with its @, or a hashtag with its #, to the clipboard
  async function copyText(text) {
    try { await navigator.clipboard.writeText(text); }
    catch (e) {                                              // an older browser, or a page without clipboard access: the old way
      const t = document.createElement('textarea'); t.value = text; t.setAttribute('readonly', ''); t.style.position = 'fixed'; t.style.opacity = '0'; document.body.appendChild(t); t.select();
      let ok = false; try { ok = document.execCommand('copy'); } catch (err) { ok = false; } t.remove();
      if (!ok) return toast(Tx('SayCopyingIsBlockedHereSelectItInstead5bxm', "Copying is blocked here. Select it instead: {}", text));
    }
    toast(Tx('SayCopied9txl', "Copied {}", text.length > 90 ? text.slice(0, 80).replace(/\s+\S*$/, '').replace(/\s+/g, ' ') + ' …' : text));
  }
  act = windowOnce(act, does => does === 'editEntity' || does === 'removeEntity' || does === 'removeIntent');      // these read before their window opens (page/onewindow.js)
  async function act(does, c) {
    if (does === 'copyHandle') return copyText('@' + String(c.entity).replace(/^@/, ''));
    if (does === 'copyHashtag') return copyText('#' + String(c.intent).replace(/^#/, ''));
    if (does === 'pin' || does === 'unpin') return pinDo(does, c);
    if (does === 'verifyWebsite') return websiteAsk();
    if (does === 'loginAs') return late('loginAsAsk', String(c.entity).replace(/^@/, ''));
    if (does === 'leaveEverywhere') return late('leaveEverywhere');
    if (does === 'erase') return late('eraseOpen', String(c.entity).replace(/^@/, ''), entryOf(c.k, does));
    if (does === 'linkValues') return linkValuesOpen(String(c.entity).replace(/^@/, ''), entryOf(c.k, does));
    if (does === 'toList') return toListOpen(String(c.intent).replace(/^#/, ''), entryOf(c.k, does));
    if (does === 'aiEdit') return aiEditOpen(String(c.intent).replace(/^#/, ''), entryOf(c.k, does));
    if (does === 'checkAnswer') return checkAsk(String(c.intent).replace(/^#/, ''));
    if (does.startsWith('walk:')) return late('focusOpen', String(c.intent).replace(/^#/, ''), '', does.slice(5));
    if (does === 'versions') return versionsOpen(String(c.intent).replace(/^#/, ''), entryOf(c.k, does));
    if (does === 'aiSources') return late('aiEntitiesOpen', String(c.intent).replace(/^#/, ''), entryOf(c.k, does));
    if (does === 'addContext') return late('addContextOpen', String(c.intent).replace(/^#/, ''), entryOf(c.k, does));
    if (does === 'mergeEntities') return mergeOpen(String(c.entity).replace(/^@/, ''), entryOf(c.k, does));
    if (does === 'inviteLink') return copyText(location.origin + urlOf('login') + '?invite=' + encodeURIComponent(ME.handle));
    if (does === 'downloadData') {
      const d = dialog(W('DownloadMyData') || Tx('SayDownloadMyData', "Download my data"), pic('DownloadMyData', 'chevron-down'), '<p class="dim">' + esc((word('DownloadMyData') || {}).about || '') + '</p>'
        + '<div class="dlrow"><a class="btn" href="/api/export.json" download>' + Hx('SayEverythingAsJSON8pl7', "Everything, as JSON") + '</a><a class="btn line" href="/api/export.md" download>' + Hx('SayMyIntentsAsMarkdown1i7s', "My {intents}, as Markdown") + '</a></div>'
        + '<p class="dim small">' + Hx('SayPrivateIntentsAreOpenedForYouInTheFileSoKeep4x7b', "Private {intents} are opened for you in the file, so keep it somewhere safe.") + '</p>' + dlgEnd(''));
      return d;
    }
    if (does === 'editIntent') return composer({ edit: c.intent });
    if (does === 'duplicate' && c.intent) {                    // the intent as it was written, in the window a new intent is written in: nothing is saved until it is published
      const s = await get('/api/source/' + encodeURIComponent(c.intent)).catch(() => null);
      if (!s) return toast(Tx('SayCannotBeReadHereOnlyItsAuthorCanCopyAnIntent527b', "#{} cannot be read here: only its author can copy {an intent}", c.intent));
      draft = BLANK();
      return composer({ text: s.text });
    }
    if (does === 'duplicate' && c.entity) {                    // the entity's name with "copy" after it, its picture and its description, in the window a new entity is made in
      const ed = await get('/api/manage/entity/' + encodeURIComponent(c.entity)).catch(() => null);
      if (!ed) return toast(Tx('SayNoLongerExists75oh', "@{} no longer exists", c.entity));
      return late('newEntity', null, ed.entity);
    }
    if (does === 'massEditor') { sel.on = true; sel.kind = ''; sel.items.clear(); selBar(); return toast(Tx('SayPickRowsThenChooseWhatToDoWithThem3xz4', "Pick rows, then choose what to do with them")); }
    if (does === 'sortFollowers') return sortFollowers(c.entity);
    if (does === 'history') return go(appOn('history', c.link || c.intent || '@' + c.entity));
    const entry = entryOf(c.k, does);
    try {
      if (does === 'subscribe' || does === 'mute' || does === 'block') {
        if (does === 'subscribe' && c.rel && c.rel.subscribe && !(await sure(Tx('SayUnsubscribeFrom9boh', "Unsubscribe from @{}?", c.entity), Tx('SayUnsubscribe', "Unsubscribe")))) return;
        const r = await post('/api/act', { verb: does, entity: c.entity, on: !(c.rel && c.rel[does]) });
        if (!r.ok) return toast(r.error || Tx('SayThatDidNotWorkTryAgain4st2', "That did not work. Try again"));
        toast(doName(does) + (r.on ? Tx('SayOn2fag', ": on") : Tx('SayOff27kt', ": off")));
        return render();
      }
      if (does === 'reportIntent' || does === 'reportEntity') return dialog(doName(does), coverIcon(doEntry(does).cover, 'circle'),
        '<p class="say">' + Hx('SayThisGoesToTheModeratorsOfAsAnIntentOfYoursTh7mxo', "This goes to the moderators of {}, as {an intent} of yours that only they and you can open.", esc(SITE.name)) + '</p>'
        + fl('rr', Tx('SayWhatIsWrongWith0umy', "What is wrong with {}", (c.intent ? '#' + c.intent : '@' + c.entity)), '<textarea class="field" id="rr" name="reason" rows="3" maxlength="500" autofocus></textarea>')
        + dlgEnd(doName(does), true), { save: 'report', intent: c.intent && does === 'reportIntent' ? c.intent : '', entity: does === 'reportEntity' ? c.entity : '' });
      if (does === 'treeMap') return late('treeMap', entry, c.intent);
      if (does === 'editEntity') {
        const ed = await get('/api/manage/entity/' + encodeURIComponent(c.entity) + (c.link && (c.between || c.on) ? '?link=' + encodeURIComponent(c.link) : ''));
        if (!ed) return toast(Tx('SayNoLongerExists75oh', "@{} no longer exists", c.entity));
        const u = ed.entity, l = ed.link, types = l && l.types ? (l.types.some(t => t.id === l.type) ? l.types : [{ id: l.type, name: Tx('SayType3jks', "Type {}", l.type), mark: '' }, ...l.types]) : [];
        const win = dialog(entry.name, coverIcon(entry.cover, 'circle'),
          fl('eh', W('entityhandle'), '<input class="field" id="eh" name="handle" data-handle data-was="' + esc(u.handle) + '" value="' + esc(u.handle) + '" maxlength="55" autocomplete="off" autocapitalize="off" spellcheck="false"><span class="hsay" role="status" aria-live="polite"></span>',
            Hx('SayLettersAndDigitsIntentsKeepPointingHereWhenI9sq8', "Letters and digits. {Intents} keep pointing here when it changes."))
          + fl('en', W('username'), '<input class="field" id="en" name="name" value="' + esc(u.name) + '" maxlength="' + (LEGEND.nameMax || 233) + '" autocomplete="off">')
          + (ed.related ? relBox(ed.related) : '')
          + coverField('ec', u, u.pictures)
          + fl('eb', W('EntityBio'), '<textarea class="field" id="eb" name="bio" rows="4" maxlength="' + longest('about') + '">' + esc(u.bio) + '</textarea>')
          + (l && l.intent ? '<fieldset class="lk"><div class="lkhead"><span>' + esc(W('interactiontype')) + '</span><b>' + esc(l.typeName || String(l.type)) + '</b><span>#' + esc(l.intent) + '</span><b>@' + esc(u.handle) + '</b></div>'
            + fl('lv', W('interactionvalue'), l.kept ? '<input class="field" id="lv" value="' + esc(Tx('SayPrivate', "Private")) + '" disabled>' : '<input class="field" id="lv" name="lvalue" maxlength="4000" autocomplete="off" value="' + esc(l.value) + '">',
              l.kept ? Hx('SayTheWordsOfALimitedIntentAndSoTheValuesOfItsL50hi', "The words of a limited {intent}, and so the values of its {links}, are read by its own readers alone.") : Hx('SayWhatSaysAfterOnTheLineThatReferencesItSaving2zcf', "What #{} says after @{} on the line that references it. Saving writes it into that {intent}.", esc(l.intent), esc(u.handle))) + '</fieldset>'
          : !l ? '' : '<fieldset class="lk"><div class="lkhead"><span>' + esc(W('interactionup')) + '</span><b>@' + esc(l.above.handle) + '</b><span>' + esc(W('interactiondown')) + '</span><b>@' + esc(l.below.handle) + '</b></div>'
            + fl('lt', W('interactiontype'), '<select class="field" id="lt" name="ltype"' + (l.fixed ? ' disabled' : '') + '>' + types.map(t => '<option value="' + t.id + '"' + (t.id === l.type ? ' selected' : '') + '>' + esc((t.mark ? t.mark + '  ' : '') + t.name) + '</option>').join('') + '</select>')
            + fl('lv', W('interactionvalue'), l.kept ? '<input class="field" id="lv" value="' + (l.hidden ? esc(Tx('SayPrivate', "Private")) : '') + '" disabled>' : '<textarea class="field" id="lv" name="lvalue" rows="2" maxlength="4000">' + esc(l.value) + '</textarea>',
              l.hidden ? Hx('SayAPrivateValueItIsNotShownOrChangedHere0adi', "{A private value}: it is not shown or changed here.") : l.kept ? Hx('SayKeptInTheServersSettingsNotOnMench8y3n', "Kept in the server's settings, not on {Mench}.") : '')
            + fl('ln', W('interactionnumber'), '<input class="field" id="ln" name="lnum" inputmode="numeric" value="' + esc(l.num) + '"' + (l.fixed ? ' disabled' : '') + '>', l.fixed ? '' : Hx('SayAWholeNumberAListIsKeptInItsOrder4wyd', "A whole number. A list is kept in its order.")) + '</fieldset>')
          + dpHtml(ed.profile, c.open)
          + dlgEnd(W('ApplyChanges'), false, pic('ApplyChanges', 'check')),
          { save: 'entity', id: u.id, link: l ? l.id : '', was: u.handle });
        relStart(win, u, ed.related || null);
        { const at = c.open ? win.querySelector('[data-dpwant]') : null; if (at) setTimeout(() => at.scrollIntoView({ block: 'start' }), 60); }      // opened for one profile (AI Usage opens the AI Harness): it is brought into view
        win.querySelectorAll('.dp[open] .dpta, .dps > .dpf .dpta').forEach(dpGrow);      // the boxes of words already open take the height of what they hold
        return win;
      }
      if (does === 'unlink') return dialog(entry.name, coverIcon(entry.cover, 'circle'),
        '<p class="say">' + Hx('SayThisTakesBackTheLinkWhatItJoinedStaysAndMenc0egm', "This takes back the {link}{}. What it joined stays, and {Mench} keeps a history of it.", (c.entity ? ' ' + Hx('SayWith1333', "with {}", '<b>@' + esc(c.entity) + '</b>') : c.intent ? ' ' + Hx('SayWith1333', "with {}", '<b>#' + esc(c.intent) + '</b>') : '')) + '</p>' + dlgEnd(entry.name, true),
        { save: 'unlink', id: c.link });
      const entity = does === 'removeEntity', r = await get('/api/manage/removal?' + (entity ? 'entity=' + encodeURIComponent(c.entity) : 'intent=' + encodeURIComponent(c.intent)));
      if (!r) return toast(Tx('SayIsAlreadyGone81f1', "{} is already gone", (entity ? '@' + c.entity : '#' + c.intent)));
      if (!r.may) return dialog(entry.name, coverIcon(entry.cover, 'circle'), '<p class="say">' + esc(r.why) + '.</p>' + dlgEnd(''), {});
      return dialog(entry.name, coverIcon(entry.cover, 'circle'),
        '<p class="say">' + Hx('SayThisRemovesTheSiteStopsShowingItAndNoPressBr5cw0', "This removes {}. The {site} stops showing it, and no press brings it back. {Mench} keeps a history of it.", '<b>' + esc(r.name) + '</b>' + (r.links ? ' ' + Hx('SayWithTheItHas7f44', "with the {} it has", '' + n(r.links) + (r.links === 1 ? ' ' + Hx('SayLink38k7', "{link}") : ' ' + Hx('SayLinks2zy6', "{links}"))) + (r.ofType ? Hx('SayItsPlaceAboveAndUnderOtherEntitiesWhatTiesIt6v26', ": its place above and under other {entities}, what ties it to {intents}, and every {link} of its type") : entity ? Hx('SayItsPlaceAboveAndUnderOtherEntitiesAndWhatTie4nw4', ": its place above and under other {entities}, and what ties it to {intents}") : Hx('SayWhatLeadsToItWhatItLeadsToAndItsViews8v4n', ": what leads to it, what it leads to, and its views")) : '')) + '</p>'
        + (r.closed ? '<p class="say">' + (r.closed === 1 ? Hx('Say1IntentIsLimitedToItItStaysClosedFromThenOnO7eai', "1 {intent} is limited to it. It stays closed: from then on only whoever wrote it and {administrators} can read it.") : Hx('SayIntentsAreLimitedToItTheyStayClosedFromThenO5lc7', "{} {intents} are limited to it. They stay closed: from then on only whoever wrote them and {administrators} can read them.", n(r.closed))) + '</p>' : '')
        + (r.typed ? fl('rc', Tx('SayTypeToGoOn7ja6', "Type {} to go on", r.name), '<input class="field" id="rc" name="confirm" autocomplete="off" autocapitalize="off" spellcheck="false">') : '')
        + dlgEnd(entry.name, true), { save: entity ? 'removeEntity' : 'removeIntent', id: r.id, name: r.name });
    } catch (e) { toast(e.message); }
  }
