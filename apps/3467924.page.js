  /* ---------- AI apps: connecting one with your own key ----------
     Following an AI app (an entity under @AIApps) opens this window. The member pastes an API key of their own; the server
     tries it with the service and, if it is accepted, keeps it on a connection of the member's, locked. From then on an intent of theirs
     that references the app is answered by it, in public, as a reply written by the exact model. The same window, opened
     from the app's profile, changes the model, replaces the key, or removes the connection (the follow stays). */
  // The window of a member's connection to an AI app: with none, it makes one, an entity they name, with their key; with one,
  // it is that connection's: the versions its key can use, a new key, its removal. Following the app opens it with fresh
  // set, offering a connection and asking for nothing: a follow keeps no key.
  aiOpen = windowOnce(aiOpen);                              // it reads the app before it opens (page/onewindow.js)
  async function aiOpen(handle, fresh) {
    let u = null; try { u = await get('/api/entity/' + encodeURIComponent(handle)); } catch (e) { /* said below */ }
    if (!u || !u.ai) return toast(Tx('SayIsNotAnAIModel42y9', "@{} is not {an AI model}", handle));
    const ai = u.ai, mine = ai.connected ? ai.connection || { handle: '', name: u.name } : null, adding = !mine;
    let d = $('aid'); if (!d) { d = document.createElement('dialog'); d.id = 'aid'; d.className = 'dlg aid'; document.body.appendChild(d); d.addEventListener('close', () => { d.innerHTML = ''; render(); sugAgain(); }); d.addEventListener('click', e => { if (e.target === d || e.target.closest('[data-close]')) d.close(); }); }
    const top = '<h2>' + avatar(u) + '<span>' + (mine ? esc(mine.name) + ' · @' + esc(u.handle) : fresh ? Hx('SayYouNowFollow33up', "You now follow @{}.", esc(u.handle)) : Hx('SayANewConnectionTo3mx2', "A new {connection} to @{}", esc(u.handle))) + '</span></h2>';
    // every key the member has connected, and the agents that bring Mench in, are on the page of their connections, in Marketplace
    const allAgents = '<p class="hint aiall">' + Hx('SayEveryConnectionYouHaveToAIModelsAndToEveryOt7g5f', "Every {connection} you have, to {AI models} and to every other app, and the {agents} that bring {Mench} in: {}", '<a class="u" href="' + esc(appOn('apps', '@' + H('PMSConnections'))) + '" data-close>' + esc(W('PMSConnections')) + '</a>') + '</p>';
    const nameField = () => fl('ainame', Tx('SayNameTheConnection', "Name the {connection}"), '<input class="field" id="ainame" name="label" maxlength="' + longest('CharactersInAName') + '" autocomplete="off" required value="' + esc(u.name) + '" placeholder="' + esc(u.name) + ' ' + Hx('SayWork', "Work") + '">',
      Hx('SayItIsAnEntityOfItsOwnYoursToManageInConnector03po', "It is {an entity} of its own, yours to manage in {Connectors}. Unfollowing @{} leaves it as it is.", esc(u.handle)));
    const keyField = label => fl('aikey', label, '<input class="field" id="aikey" name="key" type="password" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="' + longest('CharactersInAValue') + '" placeholder="' + esc(ai.who) + ' ' + Hx('SayAPIKey67x3', "API key") + '">',
      ai.where ? Hx('SayCreateOneAtItIsTriedWithOnceThenKeptLockedIt1gdu', "Create one at {}. It is tried with {} once, then kept locked: it is never shown again, to you included.", '<a class="u" href="' + esc(ai.where) + '" target="_blank" rel="noopener">' + esc(ai.where.replace(/^https:\/\//, '').replace(/\/$/, '')) + '</a>', esc(ai.who))
        : Hx('SayItIsTriedWithOnceThenKeptLockedItIsNeverShow2wl2', "It is tried with {} once, then kept locked: it is never shown again, to you included.", esc(ai.who)));
    // a service of the member's own (the app is placed under @AIEndpointOwn): where it is, kept with its key
    const addressField = again => !ai.own ? '' : fl('aiaddr', again ? Tx('SayANewAddressIfItMoved14ci', "A new address, if it moved") : Tx('SayTheAddressOfYourService', "The address of your service"), '<input class="field" id="aiaddr" name="address" type="url" inputmode="url" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="' + longest('CharactersInTheAddressOfAWebPage') + '" placeholder="' + Hx('SayHttpsApiExampleComV15d0t', "https://api.example.com/v1") + '">',
      again ? Hx('SayLeftEmptyTheAddressStaysAsItIs1uki', "Left empty, the address stays as it is{}.", ai.host ? ': ' + esc(ai.host) : '') : Hx('SayAnyServiceThatSpeaksOpenAIsChatCompletionsBy0n17', "Any service that speaks {OpenAI}'s Chat Completions, by its https address up to /v1. It is kept with your key, locked. An address inside a private network is not asked."));
    if (!ai.connectable) d.innerHTML = '<form novalidate>' + top + '<p class="say">' + (fresh ? Hx('SayYouNowFollow33up', "You now follow @{}.", esc(u.handle)) + ' ' : '') + (ai.batch ? Hx('SayItNeedsNoKeyOfItsOwnReferenceBesideAnAIModel1k7n', "It needs no key of its own: reference @{} beside {an AI model} in {an intent} that can wait, and the answer comes through that maker's {batch} service for less, when the {batch} comes back: most often within the hour, always within a day. The answer says what it cost.", esc(u.handle)) : ai.sandbox ? Hx('SayItNeedsNoKeyOfItsOwnReferenceBesideAnAIModel8obh', "It needs no key of its own: reference @{} beside {an AI model} in {an intent} that needs computing, and the {model} that answers may write code and run it in its maker's own sandbox, with your key. {Mench} runs no code. The answer says how many times it ran code.", esc(u.handle)) : ai.flow ? Hx('SayItNeedsNoKeyOfItsOwnReferenceInAnIntentThatL6xpc', "It needs no key of its own: reference @{} in {an intent} that leads to other {intents}, and those are its {steps}, done in order, each answered with the {steps} before it in view. Publishing it runs it once, a schedule runs it then, and every {reply} you write to it runs it on that {reply}.", esc(u.handle)) : ai.team ? Hx('SayItNeedsNoKeyOfItsOwnReferenceInAnIntentThatL5w6d', "It needs no key of its own: reference @{} in {an intent} that leads to other {intents}. Each of those is a part, answered in {a reply} by the {model} fixed rules choose for it among the {AI models} you have connected; then the {intent} itself is answered with every part's answer in view. Every answer says what it took.", esc(u.handle)) : ai.dflt ? (ai.default ? Hx('SayItNeedsNoKeyOfItsOwnReferenceInAnIntentAndYo8gr1', "It needs no key of its own: reference @{} in {an intent} and your default AI answers. Yours is {}{}. Choose another in {}.", esc(u.handle), '<b>' + esc(ai.default.name) + '</b>', ai.default.first ? Hx('SayTheAIModelYouConnectedFirst7peb', ", the {AI model} you connected first") : '', '<a href="' + urlOf('usage') + '#defaultai" data-close>' + esc(W(APP_VIEWS.usage)) + '</a>') : Hx('SayItNeedsNoKeyOfItsOwnReferenceInAnIntentAndYo2wet', "It needs no key of its own: reference @{} in {an intent} and your default AI answers. You have none yet: the first {AI model} you connect with your own key becomes it.", esc(u.handle))) : ai.auto ? Hx('SayItNeedsNoKeyOfItsOwnReferenceInAnIntentAndOn8gz9', "It needs no key of its own: reference @{} in {an intent} and one {model} answers, the one fixed rules choose among the {AI models} you have connected. Choosing spends no tokens, and the answer says which {model} was chosen and why.", esc(u.handle)) : ai.makes ? Hx('SayItNeedsNoKeyOfItsOwnReferenceInAnIntentThatS47q9', "It needs no key of its own: reference @{} in {an intent} that says what to show, and every {AI model} you have connected that makes {} makes one, each in {a reply} of its own.", esc(u.handle), ai.makes === 'video' ? Hx('SayVideo4m90', "video") : Hx('SayPictures89pj', "pictures")) : ai.every ? Hx('SayItNeedsNoKeyOfItsOwnReferenceInAnIntentAndEv82m2', "It needs no key of its own: reference @{} in {an intent} and every {version} of every {AI model} you have connected answers it, each in {a reply} of its own.", esc(u.handle)) : ai.all ? Hx('SayItNeedsNoKeyOfItsOwnReferenceInAnIntentAndTh00zp', "It needs no key of its own: reference @{} in {an intent} and the newest {version} of every {AI model} you have connected answers it.", esc(u.handle)) : Hx('SayItCannotBeConnectedWithAKeyYetWhenItCanThisI2d93', "It cannot be connected with a key yet. When it can, this is where you will do it.")) + '</p>' + allAgents + '<div class="dlgbtns"><button type="button" class="btn" data-close>' + Hx('SayDone', "Done") + '</button></div></form>';
    else if (adding) d.innerHTML = '<form novalidate data-aiform="connect" data-app="' + esc(u.handle) + '">' + top
      + '<p class="say">' + (fresh ? Hx('SayMakeAConnectionToItWithYourOwnKeyAndItAnswer0pvw', "Make {a connection} to it with your own {} key, and it answers the {intents} where you reference {}: in public, as {a reply} written by the {model} that answered, at your key's cost. Or follow it alone, and connect it later in {Connectors}.", esc(ai.who), '<b>@' + esc(u.handle) + '</b>')
          : Hx('SayConnectItWithYourOwnKeyAndItAnswersTheIntent341c', "Connect it with your own {} key and it answers the {intents} where you reference {}: in public, as {a reply} written by the {model} that answered, at your key's cost.", esc(ai.who), '<b>@' + esc(u.handle) + '</b>')) + '</p>'
      + nameField() + addressField(false) + keyField(Tx('SayYourAPIKey11ic', "Your {} API key", ai.who)) + '<p class="err" data-msg role="alert"></p>' + allAgents
      + '<div class="dlgbtns"><button type="button" class="btn line" data-close>' + (fresh ? Hx('SayNotNowJustFollow1d7u', "Not now, just follow") : Hx('SayCancel', "Cancel")) + '</button><button class="btn" data-go>' + Hx('SayCreateTheConnection', "Create the {connection}") + '</button></div></form>';
    else {
      d.innerHTML = '<form novalidate data-aiform="edit" data-app="' + esc(u.handle) + '" data-conn="' + esc(mine.handle) + '" data-name="' + esc(mine.name) + '">' + top
        + '<p class="aiok big">' + icon('check') + '<span>' + Hx('SayYourKeyIsConnected6m9h', "Your {} key is connected", esc(ai.who)) + '<small>' + (mine.handle ? Hx('SayAsTheConnection6e81', "As the {connection} {}.", '<a href="/@' + esc(mine.handle) + '" data-glance="@' + esc(mine.handle) + '" data-close>@' + esc(mine.handle) + '</a>') + ' ' : '')
          + Hx('SayReferenceInAnIntentAndItRepliesInPublic0vb3', "Reference @{} in {an intent} and it replies in public.", esc(u.handle)) + '</small></span></p>'
        + '<p class="aiuse" data-aiuse></p><div class="aishare" data-aishare></div><div class="aivers" data-aivers><p class="dim">' + Hx('SayReadingTheVersionsYourKeyCanUse2gu8', "Reading the {versions} your key can use…") + '</p></div>'
        + '<details class="aimore"><summary>' + Hx('SayReplaceTheKey', "Replace the key") + '</summary>' + addressField(true) + keyField(Tx('SayANewAPIKey3a0j', "A new {} API key", ai.who)) + '</details><p class="err" data-msg role="alert"></p>' + allAgents
        + '<div class="dlgbtns"><button type="button" class="btn line danger" data-airemove>' + Hx('SayRemoveTheConnection', "Remove the {connection}") + '</button><button class="btn" data-go>' + Hx('SaySaveTheNewKey', "Save the new key") + '</button></div></form>';
      // Shared keys: the spaces this member made or is a member of, each a press that shares this connection with it or
      // stops. An intent that names a space it is shared with is answered with this key for that space's people, who
      // never see the key; the answer says whose key paid, and the cost is this member's.
      const shareDraw = () => get('/api/ai/shares?app=' + encodeURIComponent(u.handle)).then(r => { const box = d.querySelector('[data-aishare]'); if (!box || !r || !r.ok || !(r.spaces || []).length) return;
        box.innerHTML = '<h3>' + Hx('SayShareWithASpace', "Share with {a space}") + '</h3><p class="hint">' + Hx('SayItsPeopleAreAnsweredWithThisKeyOnTheIntentsT8wox', "Its people are answered with this key on the {intents} that name the {space}. They never see the key. Each answer says who asked and that your key paid, and its cost counts against your budgets and the {space}'s own.") + '</p>'
          + '<p class="aiws">' + r.spaces.map(w => '<button type="button" class="pfchip" data-aishare-ws="' + esc(w.handle) + '" data-app="' + esc(u.handle) + '" aria-pressed="' + (w.shared ? 'true' : 'false') + '">' + coverIcon(w.cover, 'users') + '<span>' + esc(w.name) + '</span></button>').join('') + '</p>'; }).catch(() => {});
      shareDraw();
      get('/api/ai/models?app=' + encodeURIComponent(u.handle)).then(r => {
        const box = d.querySelector('[data-aivers]'); if (!box) return;
        if (!r || !r.ok) { box.innerHTML = '<p class="err">' + esc((r && r.error) || Tx('SayTheVersionsCouldNotBeRead', "The {versions} could not be read")) + '</p>'; return; }
        const vs = r.versions || [];
        get('/api/ai/usage').then(x => { const a = x && x.ok ? x.apps.find(y => y.handle.toLowerCase() === u.handle.toLowerCase()) : null, at = d.querySelector('[data-aiuse]');
          if (at) at.innerHTML = a ? icon('gauge-high') + ' <span>' + Hx('SayWithYourKeyTokensInOut4w6w', "{} with your key: {} tokens in, {} out{}.", '' + n(a.answers) + (a.answers === 1 ? ' ' + Hx('SayAnswer3mty', "answer") : ' ' + Hx('SayAnswers40m8', "answers")), n(a.input), n(a.output), (x.currencies.filter(c => a.cost[c.cost] !== undefined).map(c => Hx('SayIn6mrr', ", {} in {}", cash(a.cost[c.cost]), esc(c.currency.name))).join(''))) + ' <a class="u" href="' + urlOf('usage') + '">' + esc(W('AIUsage')) + '</a></span>' : ''; }).catch(() => {});
        // a service whose list Mench does not mirror (@OpenRouter, an address): the member chooses the model their connection answers with, among all their key can use
        const chooser = !r.open ? '' : '<h3>' + Hx('SayTheVersionThatAnswers', "The {version} that answers") + '</h3><p class="hint">' + Hx('SayReferenceAloneAndThisVersionAnswersYourKeyCa28o8', "Reference {} alone and this {version} answers. Your key can use {} {versions}: type a part of a name to find one.", '<b>@' + esc(u.handle) + '</b>', n((r.models || []).length)) + '</p>'
          + '<div class="aipick"><input class="field" id="aimodel" list="aimodels" value="' + esc(r.model || '') + '" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="' + longest('CharactersInAName') + '" aria-label="' + Hx('SayTheVersionThatAnswers', "The {version} that answers") + '"><datalist id="aimodels">' + (r.models || []).map(x => '<option value="' + esc(x) + '">').join('') + '</datalist>'
          + '<button type="button" class="btn small" data-aimodel="' + esc(u.handle) + '">' + Hx('SayUseThisVersion', "Use this {version}") + '</button></div>'
          + (vs.length ? '<h3>' + n(vs.length) + (vs.length === 1 ? ' ' + Hx('SayVersion34jm', "{version}") : ' ' + Hx('SayVersions2h81', "{versions}")) + '</h3><p class="hint">' + Hx('SayTheVersionsThatHaveAnsweredOnMenchThroughEac1sjj', "The {versions} that have answered on {Mench} through {}, each {an entity} of its own. Reference one to choose it, or several to compare them.", '<b>@' + esc(u.handle) + '</b>') + '</p>' : '');
        box.innerHTML = r.open ? chooser + '<ul class="aivl">' + vs.map(v => '<li><a href="/@' + esc(v.handle) + '" data-glance="@' + esc(v.handle) + '">' + coverIcon(v.cover, 'robot') + '<span><b>' + esc(v.name) + '</b><small>@' + esc(v.handle) + ' · ' + esc(v.model) + '</small></span></a>' + (v.model === r.model ? '<em class="on">' + Hx('SayAnswers0v14', "answers @{}", esc(u.handle)) + '</em>' : '') + '</li>').join('') + '</ul>'
        : '<h3>' + n(vs.length) + (vs.length === 1 ? ' ' + Hx('SayVersion34jm', "{version}") : ' ' + Hx('SayVersions2h81', "{versions}")) + '</h3><p class="hint">' + Hx('SayReferenceAloneAndTheNewestVersionYourKeyCanU1cns', "Reference {} alone and the newest {version} your key can use answers{}. Reference {a version} to choose it, or several to compare them.", '<b>@' + esc(u.handle) + '</b>', (r.latest ? ': <b>@' + esc(r.latest) + '</b>' : '')) + '</p>'
          + '<ul class="aivl">' + vs.map(v => '<li' + (v.can ? '' : ' class="off"') + '><a href="/@' + esc(v.handle) + '" data-glance="@' + esc(v.handle) + '">' + coverIcon(v.cover, 'robot') + '<span><b>' + esc(v.name) + '</b><small>@' + esc(v.handle) + ' · ' + esc(v.model) + '</small></span></a>'
            + (v.handle === r.latest ? '<em class="on">' + Hx('SayAnswers0v14', "answers @{}", esc(u.handle)) + '</em>' : v.can ? '<em>' + Hx('SayYourKeyCanUseIt9vcq', "your key can use it") + '</em>' : '<em class="no">' + Hx('SayNotOfferedToYourKey0lzf', "not offered to your key") + '</em>') + '</li>').join('') + '</ul>';
      }).catch(() => {});
    }
    if (!d.open) d.showModal();
    const first = d.querySelector('form[data-aiform=connect] #aikey, [data-close], [data-go]'); if (first) first.focus();
  }
  const aiDone = (d, handle, model, changed, open) => { d.innerHTML = '<form novalidate><h2>' + icon('check') + '<span>' + Hx('SayIsConnected20we', "@{} is connected", esc(handle)) + '</span></h2><p class="say" data-aidone>' + (changed || Hx('SayYourKeyWasAcceptedAndKept60ds', "Your key was accepted and kept.")) + ' ' + (open ? Hx('SayReferencedAloneItAnswersWithOpenThisConnecti4a7t', "Referenced alone, it answers with {}. Open this {connection} again to choose another of the {versions} your key can use.", '<b>' + esc(model) + '</b>') : Hx('SayReferencedAloneItAnswersWithItsNewestVersion4c3g', "Referenced alone, it answers with its newest {version} your key can use: {}.", '<b>' + esc(model) + '</b>')) + '</p><p class="say">' + Hx('SayWriteAnIntentReferenceInItAndItsReplyAppears4pib', "Write {an intent}, reference {} in it, and its {reply} appears under your {intent}.", '<b>@' + esc(handle) + '</b>') + '</p><div class="dlgbtns"><button type="button" class="btn" data-close>' + Hx('SayDone', "Done") + '</button></div></form>'; d.querySelector('[data-close]').focus(); stepDone(); };
  document.addEventListener('submit', async e => {
    const f = e.target; if (!f.matches('[data-aiform]')) return;
    e.preventDefault();
    const d = $('aid'), msg = f.querySelector('[data-msg]'), go = f.querySelector('[data-go]'), app = f.dataset.app, key = f.key ? f.key.value.trim() : '', conn = f.dataset.conn || '', name = f.elements.label ? f.elements.label.value.trim() : '';      // (not f.name: that is the form's own name)
    if (go.disabled) return;
    msg.textContent = '';
    if (!key) { msg.textContent = f.dataset.aiform === 'connect' ? Tx('SayPasteYourKeyFirst', "Paste your key first") : Tx('SayPasteANewKeyToReplaceTheOneYouHave', "Paste a new key to replace the one you have"); return; }
    go.disabled = true; const was = go.textContent; go.textContent = key ? Tx('SayCheckingTheKey1fh7', "Checking the key…") : Tx('SaySaving9f5e', "Saving…");
    try {
      const address = f.elements.address ? f.elements.address.value.trim() : '';
      const r = await post('/api/ai/connect', { app, key, ...(conn ? { conn } : {}), ...(name ? { name } : {}), ...(address ? { address } : {}) });
      if (f.key) f.key.value = '';                           // the key is not kept on the page a moment longer than it takes to send
      if (!r.ok) { msg.textContent = r.error || Tx('SayThatDidNotWorkTryAgain4st2', "That did not work. Try again"); go.disabled = false; go.textContent = was; return; }
      aiDone(d, app, r.model, key ? '' : 'Saved.', r.open);
      // their first AI app: what it can do for them by itself, none of it on until they turn it on
      if ((r.features || []).length) { const at = d.querySelector('[data-aidone]'); if (at) at.insertAdjacentHTML('afterend', '<p class="say aifon1">' + icon('wand-magic-sparkles') + ' '
        + Hx('SayCanAlsoDoTheseForYouByItselfNoneIsOnUntilYou83zm', "{} can also do these for you by itself: {}. None is on until you turn it on, in {}.", '<b>@' + esc(app) + '</b>', r.features.map(x => '<b>' + esc(x.name) + '</b>').join(', '), '<a href="' + urlOf('usage') + '#aifeatures">' + esc(W(APP_VIEWS.usage)) + '</a>') + '</p>'); }
      // every new connection says who their default AI is, with a press to make this one it
      if (r.default && r.default.now) { const at = d.querySelector('.aifon1') || d.querySelector('[data-aidone]'), D = r.default; if (at) at.insertAdjacentHTML('afterend', '<p class="say aidfnow">' + icon('star') + ' <span>'
        + (D.mine ? Hx('SayIsYourItAnswersAnIntentThatReferences434r', "{} is your {}: it answers {an intent} that references {}.", '<b>' + esc(D.now.name) + '</b>', esc(D.name), '<b>@' + esc(D.handle) + '</b>')
          : Hx('SayYourIsStill0ka1', "Your {} is still {}.", esc(D.name), '<b>' + esc(D.now.name) + '</b>')) + '</span>'
        + (D.mine ? '' : ' <button type="button" class="btn small line" data-aidefault="' + esc(app) + '" data-aidfof="' + esc(D.handle) + '">' + Hx('SayMakeMyDefault006s', "Make {} my default", '@' + esc(app)) + '</button>') + '</p>'); }
    } catch (err) { msg.textContent = Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"); go.disabled = false; go.textContent = was; }
  });
  // Default AI, set with one press wherever an AI connection is shown (the window above, Connectors): the same setting as in AI Settings
  document.addEventListener('click', async e => {
    const b = e.target.closest('[data-aidefault]'); if (!b || b.disabled) return;
    e.preventDefault(); b.disabled = true;
    const r = await post('/api/ai/feature', { feature: b.dataset.aidfof || 'DefaultAI', to: b.dataset.aidefault }).catch(() => null);
    if (!r || !r.ok) { b.disabled = false; return toast((r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again")); }
    toast(Tx('SayIsNowYourDefaultAIModel44lg', "@{} is now your default {AI model}", b.dataset.aidefault));
    const line = b.closest('.aidfnow'); if (line) line.innerHTML = icon('star') + ' <span>' + Hx('SayIsNowYourDefaultAIModel05pz', "@{} is now your default {AI model}.", esc(b.dataset.aidefault)) + '</span>'; else render();
  });
  document.addEventListener('click', async e => {
    const open = e.target.closest('[data-aiopen]'), rm = e.target.closest('[data-airemove]'), pick = e.target.closest('[data-aimodel]');
    if (open) { e.preventDefault(); return aiOpen(open.dataset.aiopen); }
    if (pick) {                                              // the model an open service answers with: one of those the key can use
      e.preventDefault();
      const f = pick.closest('form'), box = f.querySelector('#aimodel'), msg = f.querySelector('[data-msg]'), model = box ? box.value.trim() : '';
      if (!model || pick.disabled) return;
      pick.disabled = true; msg.textContent = '';
      const r = await post('/api/ai/model', { app: pick.dataset.aimodel, model }).catch(() => null);
      pick.disabled = false;
      if (!r || !r.ok) { msg.textContent = (r && r.error) || Tx('SayThatDidNotWorkTryAgain4st2', "That did not work. Try again"); return; }
      toast(Tx('SayNowAnswersWith82mq', "@{} now answers with {}", pick.dataset.aimodel, r.model)); return aiOpen(pick.dataset.aimodel);
    }
    if (!rm) return;
    e.preventDefault();
    const f = rm.closest('form'), app = f.dataset.app;
    if (!(await sure(Tx('SayRemoveYourConnectionTo0r4t', "Remove your {connection} {} to @{}?", f.dataset.name || '', app), Tx('SayRemove', "Remove"),
      Tx('SayItStopsAnsweringYourIntentsAndItsKeyIsRemove0gi1', "It stops answering your {intents}, and its key is removed from {Mench}: revoke the key with its service too if you no longer use it. The {connection}'s {entity} stays, and so does your follow of @{}.", app)))) return;
    const r = await post('/api/ai/disconnect', { app }).catch(() => null);
    if (!r || !r.ok) { f.querySelector('[data-msg]').textContent = (r && r.error) || Tx('SayThatDidNotWorkTryAgain4st2', "That did not work. Try again"); return; }
    $('aid').close(); toast(Tx('SayIsNoLongerConnected8kxr', "@{} is no longer connected", app));
  });

  // the AI connection window: share the connection with a space, or stop. Stopping is asked once more first.
  document.addEventListener('click', async e => {
    const b = e.target.closest('[data-aishare-ws]'); if (!b || b.disabled) return;
    e.preventDefault();
    const on = b.getAttribute('aria-pressed') !== 'true';
    if (!on && !(await sure(Tx('SayStopSharingThisKeyWith9684', "Stop sharing this key with {}?", b.innerText.trim()), Tx('SayStopSharing', "Stop sharing"), Tx('SayItsPeopleAreNoLongerAnsweredWithYourKeyWhatI27xe', "Its people are no longer answered with your key. What it paid for so far stays on your {}.", W('AIUsage'))))) return;
    b.disabled = true;
    const r = await post('/api/ai/share', { app: b.dataset.app, space: b.dataset.aishareWs, on }).catch(() => null);
    b.disabled = false;
    if (!r || !r.ok) return toast((r && r.error) || Tx('SayThatDidNotWorkTryAgain4st2', "That did not work. Try again"));
    b.setAttribute('aria-pressed', r.on ? 'true' : 'false');
    toast(r.on ? Tx('SaySharedWith6c4p', "Shared with @{}", r.space) : Tx('SayNoLongerSharedWith0zz8', "No longer shared with @{}", r.space));
  });
