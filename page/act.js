  // https://mench.com/@14980 Dropdowns
  async function websiteAsk() {
    const d = dialog(W('VerifyWebsite') || Tx('SayVerifyMyWebsite', "Verify my website"), pic('VerifyWebsite', 'check'), '<div id="wsbody"><p class="dim">' + esc(ofItself('VerifyWebsite')) + '</p>'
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
  // The entries that open a window of an app's own, each with the function that opens it: it is handed the handle or the hashtag the window is about, the entry, and what the dropdown stands on. Its code comes
  // as the dropdown opens (openDd, page/managing.js), so that a press finds it there
  const OPENS = { articleBegin: 'articleBegin', loginAs: 'loginAsAsk', erase: 'eraseOpen', editEntity: 'entityEdit', linkValues: 'linkValuesOpen', mergeEntities: 'mergeOpen', sortFollowers: 'sortFollowers', treeMap: 'treeMap', toList: 'toListOpen', keepDecided: 'keepDecided', keepOpen: 'keepOpen', keepSkill: 'keepSkill', aiEdit: 'aiEditOpen', versions: 'versionsOpen', propose: 'proposeOpen', skillFile: 'skOut', askPage: 'askPageOpen', aiSources: 'aiEntitiesOpen', addContext: 'addContextOpen', pageMenu: 'pageMenuOpen' };
  act = windowOnce(act, does => does === 'editEntity' || does === 'removeEntity' || does === 'removeIntent');      // these read before their window opens (page/onewindow.js)
  async function act(does, c) {
    if (does === 'copyHandle') return copyText('@' + String(c.entity).replace(/^@/, ''));
    if (does === 'copyHashtag') return copyText('#' + String(c.intent).replace(/^#/, ''));
    if (does === 'pin' || does === 'unpin') return pinDo(does, c);
    if (does === 'verifyWebsite') return websiteAsk();
    if (does === 'leaveEverywhere') return late('leaveEverywhere');
    if (does === 'checkAnswer') return checkAsk(String(c.intent).replace(/^#/, ''));
    if (does.startsWith('walk:')) return late('focusOpen', String(c.intent).replace(/^#/, ''), '', does.slice(5));
    if (does === 'inviteLink') return copyText(location.origin + urlOf('login') + '?invite=' + encodeURIComponent(ME.handle));
    if (does === 'downloadData') {
      const d = dialog(W('DownloadMyData') || Tx('SayDownloadMyData', "Download my data"), pic('DownloadMyData', 'chevron-down'), '<p class="dim">' + esc(ofItself('DownloadMyData')) + '</p>'
        + '<div class="dlrow"><a class="btn" href="/api/export.json" download>' + Hx('SayEverythingAsJSON8pl7', "Everything, as JSON") + '</a><a class="btn line" href="/api/export.md" download>' + Hx('SayMyIntentsAsMarkdown1i7s', "My {intents}, as Markdown") + '</a></div>'
        + '<p class="dim small">' + Hx('SayPrivateIntentsAreOpenedForYouInTheFileSoKeep4x7b', "Private {intents} are opened for you in the file, so keep it somewhere safe.") + '</p>' + dlgEnd(''));
      return d;
    }
    if (does === 'editIntent') return composer({ edit: c.intent });
    if (does === 'duplicate' && c.intent) {                    // the intent as it was written, in the window a new intent is written in: nothing is saved until it is published
      const s = await get('/api/source/' + encodeURIComponent(c.intent)).catch(() => null);
      if (!s) return toast(Tx('SayCannotBeReadHereOnlyItsAuthorCanCopyAnIntent527b', "#{} cannot be read here: only its author can copy {an intent}", c.intent));
      return composer({ text: s.text, fresh: true });
    }
    if (does === 'duplicate' && c.entity) {                    // the entity's name with "copy" after it, its picture and its description, in the window a new entity is made in
      const ed = await get('/api/manage/entity/' + encodeURIComponent(c.entity)).catch(() => null);
      if (!ed) return toast(Tx('SayNoLongerExists75oh', "@{} no longer exists", c.entity));
      return late('newEntity', null, ed.entity);
    }
    if (does === 'massEditor') { sel.on = true; sel.kind = ''; sel.items.clear(); selBar(); return toast(Tx('SaySelectRowsThenChooseWhatToDoWithThem0x96', "Select rows, then choose what to do with them")); }
    if (does === 'history') return go(appOn('history', c.link || c.intent || '@' + c.entity));
    if (does === 'linkMap' || does === 'asItWas') return go(appOn(does.toLowerCase(), c.intent || '@' + c.entity));
    const entry = entryOf(c.k, does);
    try {
      if (does === 'propose' && c.entity) return await late('factProposeOpen', String(c.entity).replace(/^@/, ''), entry);      // (of an entity: its name, its description, its picture, a fact or a list it should have; apps/12518957.page.js)
      if (OPENS[does]) return await late(OPENS[does], String(c.entity || c.intent).replace(/^[@#]/, ''), entry, c);
      if (does === 'subscribe' || does === 'mute' || does === 'block') {
        if (does === 'subscribe' && c.rel && c.rel.subscribe && !(await sure(Tx('SayUnsubscribeFrom9boh', "Unsubscribe from @{}?", c.entity), Tx('SayUnsubscribe', "Unsubscribe")))) return;
        const on = !(c.rel && c.rel[does]), here = location.pathname; toast(doName(does) + (on ? Tx('SayOn2fag', ": on") : Tx('SayOff27kt', ": off")));
        return actTell(does, { entity: c.entity }, on, () => { if (location.pathname === here) render(); });      // (what follows from it, such as who is hidden, is read again once it is so)
      }
      if (does === 'reportIntent' || does === 'reportEntity') return dialog(doName(does), coverIcon(doEntry(does).cover, 'circle'),
        '<p class="say">' + Hx('SayThisGoesToTheModeratorsOfAsAnIntentOfYoursTh7mxo', "This goes to the moderators of {}, as {an intent} of yours that only they and you can open.", esc(SITE.name)) + '</p>'
        + fl('rr', Tx('SayWhatIsWrongWith0umy', "What is wrong with {}", (c.intent ? '#' + c.intent : '@' + c.entity)), '<textarea class="field" id="rr" name="reason" rows="3" maxlength="' + longest('CharactersInADescription') + '" autofocus></textarea>')
        + dlgEnd(doName(does), true), { save: 'report', intent: c.intent && does === 'reportIntent' ? c.intent : '', entity: does === 'reportEntity' ? c.entity : '' });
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
    } catch (e) { toast(broke(e) ? Tx('SayThatDidNotWorkTryAgain4st2', "That did not work. Try again") : e.message); }
  }
  // The name at the top of an app leads to what the app does: the intent that says so (#SeeWhatEachAppDoes), and the page of its entity where none does
  document.addEventListener('click', async e => { const a = e.target.closest && e.target.closest('a[data-appdoes]'); if (!a || e.metaKey || e.ctrlKey || e.shiftKey || e.button) return; e.preventDefault();
    const r = await get('/api/apps/@' + encodeURIComponent(a.dataset.appdoes)).catch(() => null), tag = r && r.says && r.says.hashtag; go(tag ? '/' + tag : a.getAttribute('href')); });
  document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-editme]'); if (b) { e.preventDefault(); act('editEntity', { k: 'entity', entity: b.dataset.editme, own: true }); } });      // a member's own profile: one press opens its editor
  /* What a window does as its form is saved, by the data-save of the form. What every page can open is said here; what is an app's own is said by the app, as its code comes: saves.merge = … (apps/7688806.page.js).
     Each closes its window and says what was done, or gives back in words what went wrong ('' for the usual ones), which is said under the form, and it can be sent again. */
  const saves = {
    bulk: async (form, d) => { const r = await bulkSend(form, d); return r.ok ? undefined : r.error || ''; },
    report: async (form, d) => {
      const r = await post('/api/report', { intent: form.dataset.intent, entity: form.dataset.entity, reason: d.get('reason') }); if (!r.ok) return r.error || '';
      $('dlg').close(); toast(Tx('SayReportedToTheModerators23f5', "Reported {} to the moderators", r.reported));
    },
    unlink: form => takeAway('link', form), removeEntity: (form, d) => takeAway('entity', form, d.get('confirm') || 'asked'), removeIntent: (form, d) => takeAway('intent', form, d.get('confirm') || 'asked')      // the window that asked is the confirmation; a large removal also has the name typed
  };
  async function takeAway(kind, form, confirm = '') {
    const r = await post('/api/manage/' + kind + '/' + form.dataset.id + '/remove', { confirm }); if (!r.ok) return r.error || '';
    $('dlg').close(); toast(kind === 'link' ? W('Updated') : Tx('SayWasRemoved6f33', "{} was removed", r.name));
    // the page of what was just removed has nothing left to show: go back to where the reader came from, or home
    const [name, arg] = route(), here = name === kind && ((kind === 'entity' ? '@' : '#') + arg).toLowerCase() === String(r.name).toLowerCase();
    if (here) go(views.backHref || '/'); else render();
  }
  document.addEventListener('submit', async e => {
    const form = e.target.closest('#dlg form'); if (!form) return;
    e.preventDefault();
    const save = saves[form.dataset.save], btn = form.querySelector('[type=submit]'); if (!save || !btn || btn.disabled) return;
    btn.disabled = true; sayIn(form, '');
    const wrong = await save(form, new FormData(form), btn).catch(e => (broke(e) ? '' : Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again")));
    if (typeof wrong === 'string') { btn.disabled = false; sayIn(form, wrong || Tx('SayThatDidNotWorkTryAgain4st2', "That did not work. Try again")); }
  });
