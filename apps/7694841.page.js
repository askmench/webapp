  /* Context Server (apps/7694841.js): the AI apps a member connected from outside Mench (through /mcp or the API) are
     given the context Mench would tell, of the kinds and the spaces the member turns on here, and can send back a memory. It
     is off until they turn it on, kind by kind and space by space, for every app or for one of them. "Try it" shows what such
     an app would be given for some words, and a file of their own instructions and skills can be taken away. */
  const cv = { data: null, tried: null, ask: '', key: '' };                 // key: the app whose setting is shown, '' for every app
  const cvLineOn = () => Tx('SayGivenWhatYouConnectedAndWhatAnAIOnMenchMayDo8de5', "Given: what you connected, and what an AI on Mench may do there");
  const cvLevel = l => l === 'all' ? Tx('SayEverythingOfYours', "Everything of yours") : l === 'open' ? Tx('SayOpenNotesOnly', "Open {notes} only") : Tx('SayOff', "Off");
  function cvHtml(d) {
    const mcp = location.origin + '/mcp', t = cv.tried, one = d.apps.find(x => x.id === d.at), theirs = !!one && !d.own;      // theirs: one app, given what every app is
    // which app: every one of them, or one
    const who = d.apps.length ? '<div class="ctxwho" role="group" aria-label="' + Hx('SayWhichAppThisIsFor', "Which app this is for") + '"><button type="button" class="pfchip" data-cvapp="" aria-pressed="' + !d.at + '">' + Hx('SayEveryApp', "Every app") + '</button>'
      + d.apps.map(x => '<button type="button" class="pfchip" data-cvapp="' + esc(x.id) + '" aria-pressed="' + (d.at === x.id) + '">' + (x.agent ? icon('robot') : icon('key')) + ' ' + esc(x.name) + (x.own ? ' <small class="dim">' + Hx('SayItsOwn5eo4', "its own") + '</small>' : '') + '</button>').join('') + '</div>' : '';
    const off = theirs ? ' disabled' : '', on = d.spaces.filter(x => x.on), more = d.spaces.filter(x => !x.on);
    const spaces = d.spaces.length ? '<div class="agr cvk"><label for="cv-space"><b>' + esc(W('Workspaces')) + '</b></label><span class="cvspaces">' + on.map(x => '<span class="ctxu">' + coverIcon(x.cover, 'users') + '<span>' + esc(x.name) + (x.under ? ' <small class="dim">' + Hx('SayAndUnderIt7nvj', "and {} under it", n(x.under)) + '</small>' : '') + '</span>'
          + (theirs ? '' : '<button type="button" class="cvx" data-cvspaceoff="' + esc(x.handle) + '" aria-label="' + Hx('SayGiveNoMore8e0w', "Give {} no more", esc(x.name)) + '">' + icon('times') + '</button>') + '</span>').join('')
        + (more.length ? '<select class="field" id="cv-space" data-cvspace' + off + '><option value="">' + (on.length ? Hx('SayAddASpace', "Add {a space}") : Hx('SayNoSpace', "No {space}")) + '</option>' + more.map(x => '<option value="' + esc(x.handle) + '">' + esc(x.name) + '</option>').join('') + '</select>' : '') + '</span></div>' : '';    return appHead('ContextServer') + '<div class="ags">' + (d.app.about ? '<p class="note dim">' + esc(d.app.about) + '</p>' : '')
      + '<div class="agnew"><h2 class="sec"><span>' + Hx('SayWhatYourConnectedAppsAreGiven', "What your connected apps are given") + '</span></h2>'
        + who + (!one ? '' : '<p class="cvown">' + (d.own ? Hx('SayHasASettingOfItsOwn70a5', "{} has a setting of its own.", '<b>' + esc(one.name) + '</b>') + ' <button type="button" class="btn small line" data-cvown="off">' + Hx('SayGiveItWhatEveryAppIsGiven', "Give it what every app is given") + '</button>'
            : Hx('SayIsGivenWhatEveryAppIsGiven5jlw', "{} is given what every app is given.", '<b>' + esc(one.name) + '</b>') + ' <button type="button" class="btn small" data-cvown="on">' + Hx('SaySetItApart', "Set it apart") + '</button>') + '</p>')
        + '<p class="hint">' + (d.on ? Hx('SayOnForTheKindsBelowAnAppYouConnectedCanAskFor8lgo', "On for the kinds below. An app you connected can ask for the {context} that bears on what you ask it.") : Hx('SayOffNoAppYouConnectedIsGivenAnyOfYourContextT6x5l', "Off: no app you connected is given any of your {context}. Turn a kind on to share it.")) + '</p>'
        + d.kinds.map(k => '<div class="agr cvk"><label for="cv-' + k.kind + '"><b>' + esc(k.name) + '</b></label><select class="field" id="cv-' + k.kind + '" data-cvkind="' + k.kind + '"' + off + '>' + (k.levels || ['off', 'open', 'all']).map(l => '<option value="' + l + '"' + (k.level === l ? ' selected' : '') + '>' + esc(k.levels && l === 'open' ? cvLineOn() : cvLevel(l)) + '</option>').join('') + '</select></div>').join('') + spaces
        + '<p class="hint">' + Hx('SayASpaceWhatItSetsForItsMembersAndWhatBearsOnT0fqd', "{A space}: what it sets for its {members}, and what bears on the words among the {notes} about it, those kept to it and to the {spaces} under it too. Never what only those who run it read.") + '</p>'
        + '<p class="hint">' + Hx('SayOpenNotesOnlyWhatEveryoneCanReadAlreadyEvery8b5i', "Open {notes} only: what everyone can read already. Everything of yours: also what only you can read. What your guardrails mask is masked here too, and what you switched off in {} is not given.", '<a class="u" href="' + urlOf('contexthub') + '">' + esc(W('ContextHub')) + '</a>') + '</p>'
        + '<p class="hint">' + icon('triangle-exclamation') + ' ' + Hx('SayAnAppOutsideMenchIsNotRunByMenchWhatItDoesWi63it', "An app outside Mench is not run by Mench: what it does with what it is given is its own. With memory on, an app whose key may write can also send back memories, each kept as {a note} only you read.") + '</p></div>'
      + '<div class="agnew"><h2 class="sec"><span>' + Hx('SayConnectAnApp', "Connect an app") + '</span></h2>'
        + '<p class="ksn">' + Hx('SayAddThisAddressToClaudeChatGPTOrAnotherAIAgen5pow', "Add this address to Claude, ChatGPT or another {AI agent} as {a connector}, and sign in once:") + '</p><p class="cvaddr"><code>' + esc(mcp) + '</code> <button type="button" class="btn small line" data-cvcopy="' + esc(mcp) + '">' + icon('copy') + ' ' + Hx('SayCopy', "Copy") + '</button></p>'
        + '<p class="hint">' + Hx('SayTheAppThenHasTwoMoreToolsOneThatAsksForYourC5lo1', "The app then has two more tools: one that asks for your {context}, and for that of any {source} or {note} by its name, and one that sends back a memory. Keys, and what each may do, are in {}.", '<a class="u" href="' + urlOf('api') + '">' + esc(W('API')) + '</a>') + '</p></div>'
      + '<form class="agnew" data-cvtry novalidate><h2 class="sec"><span>' + Hx('SayTryIt', "Try it") + '</span></h2>'
        + fl('cvask', Tx('SayWhatYouWouldAskTheApp', "What you would ask the app"), '<input class="field" id="cvask" name="ask" maxlength="2000" autocomplete="off" value="' + esc(cv.ask) + '">', Hx('SayShowsWhatAConnectedAppWouldBeGivenForTheseWo0d0d', "Shows what a connected app would be given for these words. Name a @{source} or a #{note} in them to see its {context} too. Nothing is sent anywhere."))
        + '<div class="dlgbtns"><button type="button" class="btn line" data-cvfile>' + icon('file-arrow-down') + ' ' + Hx('SayDownloadMyInstructionsAndSkillsAsAFile', "Download my instructions and {skills} as a file") + '</button><button class="btn line">' + Hx('SaySeeWhatItWouldBeGiven', "See what it would be given") + '</button></div>'
        + (t && t.on && (t.about || []).length ? t.about.map(x => '<h3 class="cvh">' + esc(x.of) + '</h3>' + (x.text ? '<pre class="ctxcard" tabindex="0">' + esc(x.text) + '</pre>' : '<p class="dim">' + Hx('SayThereIsNoneOrItIsNotOpenToThisApp26qi', "There is none, or it is not open to this app.") + '</p>')).join('') : '')
        + (t ? (t.on ? (Object.keys(t.context).some(k => t.context[k].length) ? Object.entries(t.context).filter(([, list]) => list.length).map(([kind, list]) => '<h3 class="cvh">' + esc((d.kinds.find(k => k.kind === kind) || { name: kind }).name) + ' <span class="dim">' + n(list.length) + '</span></h3>'
              + list.map(x => '<div class="cvit"><a class="u" href="/' + esc(x.post) + '"><b>' + esc(x.title || '#' + x.post) + '</b></a>' + (x.space ? ' <span class="dim">@' + esc(x.space) + '</span>' : '') + '<p>' + esc(x.text.slice(0, 400)) + (x.text.length > 400 ? ' …' : '') + '</p></div>').join('')).join('') : (t.about || []).length ? '' : '<p class="dim">' + Hx('SayNothingOfTheKindsYouTurnedOnBearsOnThoseWord16bk', "Nothing of the kinds you turned on bears on those words.") + '</p>')
            + '<p class="hint">' + esc(t.note || '') + '</p>' : '<p class="dim">' + esc(t.note || '') + '</p>') : '') + '</form></div>';
  }
  views.contextserver = async () => {
    if (!ME) return signInFirst();
    document.title = W('ContextServer') + ' | ' + SITE.name;
    const r = await get('/api/contextserver' + (cv.key ? '?key=' + encodeURIComponent(cv.key) : '')).catch(e => ({ ok: false, error: e.message }));
    if (!r || !r.ok) return appHead('ContextServer') + empty(Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"), (r && r.error) || '');
    cv.data = r; cv.key = r.at || '';                                        // (an app that is no longer connected: every app again)
    return cvHtml(r);
  };
  const cvAgain = async () => { const y = window.scrollY; await render(); window.scrollTo(0, y); };
  const cvSend = async body => { const r = await post('/api/contextserver', { ...body, key: cv.key }).catch(() => null); return r && r.ok ? r : { ok: false, error: (r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again") }; };
  document.addEventListener('change', async e => {
    const space = e.target.closest && e.target.closest('[data-cvspace]');
    if (space && cv.data && space.value) {                                    // a space's closed notes for an app outside Mench: asked once more, as everything of one's own is
      const t = cv.data.spaces.find(x => x.handle === space.value);
      if (!t || !(await sure(Tx('SayGiveConnectedAppsTheContextOf1akl', "Give connected apps the {context} of {}?", t.name), Tx('SayGiveIt', "Give it"), Tx('SayThatIncludesNotesOnlyItsMembersReadAnAppOuts55vo', "That includes {notes} only its {members} read. An app outside Mench is not run by Mench: what it does with them is its own.")))) { space.value = ''; return; }
      space.disabled = true; const r = await cvSend({ do: 'space', space: t.handle, on: true }); if (!r.ok) { space.disabled = false; space.value = ''; return toast(r.error); }
      cv.tried = null; return cvAgain();
    }
    const sel = e.target.closest && e.target.closest('[data-cvkind]'); if (!sel || !cv.data) return;
    const kind = sel.dataset.cvkind, was = (cv.data.kinds.find(k => k.kind === kind) || {}).level || 'off', to = sel.value;
    // giving an app outside Mench what only the member can read is asked once more; turning something off, or down, is not
    if (to === 'all' && !(await sure(Tx('SayGiveConnectedAppsEverythingOfYoursOfThisKind18ul', "Give connected apps everything of yours of this kind?"), Tx('SayGiveIt', "Give it"), Tx('SayThatIncludesWhatOnlyYouCanReadAnAppOutsideMe3kpe', "That includes what only you can read. An app outside Mench is not run by Mench: what it does with it is its own.")))) { sel.value = was; return; }
    sel.disabled = true; const r = await cvSend({ do: 'set', kind, to });
    if (!r.ok) { sel.disabled = false; sel.value = was; return toast(r.error); }
    cv.tried = null; toast(to === 'off' ? Tx('SayOffConnectedAppsAreGivenNoneOfIt6m8k', "Off: connected apps are given none of it") : Tx('SayOn4jnb', "On: {}", cvLevel(to))); return cvAgain();
  });
  document.addEventListener('click', async e => {
    const app = e.target.closest('[data-cvapp]'), own = e.target.closest('[data-cvown]'), less = e.target.closest('[data-cvspaceoff]');
    if (cv.data && app) { cv.key = app.dataset.cvapp; cv.tried = null; return cvAgain(); }
    if (cv.data && (own || less)) {
      if (own && own.dataset.cvown === 'off' && !(await sure(Tx('SayEndTheSettingOfItsOwnItIsThenGivenWhatEveryA79ny', "End the setting of its own? It is then given what every app is given."), Tx('SayEndIt', "End it")))) return;
      const b = own || less; b.disabled = true; const r = await cvSend(own ? { do: 'own', on: own.dataset.cvown === 'on' } : { do: 'space', space: less.dataset.cvspaceoff, on: false });
      if (!r.ok) { b.disabled = false; return toast(r.error); } cv.tried = null; return cvAgain();
    }
    const copy = e.target.closest('[data-cvcopy]'), file = e.target.closest('[data-cvfile]'); if (!cv.data || !(copy || file)) return;
    e.preventDefault();
    if (copy) { try { await navigator.clipboard.writeText(copy.dataset.cvcopy); toast(Tx('SayCopied', "Copied")); } catch (err) { toast(copy.dataset.cvcopy); } return; }
    if (file.disabled) return; file.disabled = true; const r = await cvSend({ do: 'file' }); file.disabled = false;
    if (!r.ok) return toast(r.error);
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([r.text], { type: 'text/markdown' })); a.download = r.name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  });
  document.addEventListener('submit', async e => {
    const f = e.target.matches && e.target.matches('form[data-cvtry]') ? e.target : null; if (!f) return;
    e.preventDefault(); if (!cv.data) return;
    cv.ask = f.elements.ask.value.trim(); const r = await cvSend({ do: 'give', for: cv.ask, about: (cv.ask.match(/(?<![A-Za-z0-9_@#])[@#][A-Za-z0-9_]+/g) || []).slice(0, 6).join(' ') });
    if (!r.ok) return toast(r.error);
    cv.tried = r; return cvAgain();
  });
