  /* Context Server (apps/7694841.js): what the AI apps a member connected from outside Mench are given. The context of whatever such an app names,
     as an AI model on Mench is told it; and of what is not open to everyone, only what the member turns on here, for every app or for one of them.
     The lines such an app sends back wait here for their yes: until then they are about nothing, and no model is told them. */
  const cv = { data: null, tried: null, ask: '', key: '', open: new Set() };      // key: the app whose setting is shown, '' for every app; open: whose steps are unfolded
  // the lines that wait, each with the entity it would be about
  const cvWaits = d => !d.waits.length ? '' : '<section class="agnew"><h2 class="sec"><span>' + Hx('SayWaitForYourYes', "Wait for your yes") + '</span><b>' + n(d.waits.length) + '</b></h2><ul class="ctxl">'
    + d.waits.map(w => '<li class="ctxr"><span class="ctxt"><a href="/' + esc(w.intent) + '">' + esc(w.text) + '</a><small class="dim">' + (w.of ? Hx('SayAbout4p3r', "about {}", '<a class="u" href="/@' + esc(w.of.handle) + '">' + esc(w.of.name) + '</a>') : Hx('SayAboutAnEntityThatIsGone4tb1', "about {an entity} that is gone")) + '</small></span>'
      + '<span class="cvyn">' + (w.of ? '<button type="button" class="btn small" data-cvyes="' + esc(w.intent) + '">' + Hx('SayKeep', "Keep") + '</button>' : '') + '<button type="button" class="btn small line" data-cvno="' + esc(w.intent) + '">' + Hx('SayNo', "No") + '</button></span></li>').join('') + '</ul></section>';
  /* How an app outside Mench is connected: the steps are intents on Mench, one for each app (apps/3467947.js). What stands beside each is what the server saw: nobody signed in from there yet,
     somebody did, or the app asked Mench something, which is when it works. The page says so by itself (page/current.js) */
  const cvTest = () => Tx('SayWhatDoesMenchSayAbout2kgo', "What does {Mench} say about @{}?", ME.handle);
  function cvConnect(d, mcp) {
    const copy = (text, says) => '<button type="button" class="btn small line" data-cvcopy="' + esc(text) + '">' + icon('copy') + ' ' + says + '</button>', given = d.gives.some(g => g.on);
    const stands = (list, name) => { const works = list.filter(c => c.asked).sort((a, b) => new Date(b.asked) - new Date(a.asked))[0], ask = '<p class="cvq"><q>' + esc(cvTest()) + '</q> ' + copy(cvTest(), Hx('SayCopy', "Copy")) + '</p>';
      return works ? '<p class="cvok">' + icon('circle-check') + ' ' + Hx('SayItWorksLastAskedMenchSomething7kmx', "It works. {} last asked {Mench} something {}.", '<b>' + esc(name) + '</b>', agoWords(works.asked)) + '</p>' + (given ? '' : '<p class="hint">' + Hx('SayItIsGivenOnlyWhatEveryoneMayReadUntilYouTurn9blk', "It is given only what everyone may read, until you turn on more on this page.") + '</p>')
        : list.length ? '<p class="cvhalf" data-cvwait="' + esc(list.map(c => c.id).join(' ')) + '">' + icon('plug') + ' ' + Hx('SayIsConnectedAndHasNotAskedAnythingYetAskItInA411w', "{} is connected, and has not asked anything yet. Ask it in a new chat there:", '<b>' + esc(name) + '</b>') + '</p>' + ask + '<p class="hint">' + Hx('SayAsSoonAsItAsksMenchThisPageSaysThatItWorks5kj5', "As soon as it asks {Mench}, this page says that it works.") + '</p>'
        : '<p class="hint">' + Hx('SayNotConnectedYetOnceYouHaveSignedInFromThereT36g4', "Not connected yet. Once you have signed in from there, this page says so.") + '</p>'; };
    const row = (key, face, p, list, name) => { const works = list.some(c => c.asked); return '<details class="aghow cvapp" data-cvkey="' + esc(key) + '"' + (cv.open.has(key) || (list.length && !works) ? ' open' : '') + '><summary>' + face + '<span>' + esc(p.title) + '</span><small class="dim">' + (works ? Hx('SayWorks1ug4', "works") : list.length ? Hx('SayConnected24xn', "connected") : '') + '</small>' + icon('chevron-down') + '</summary>'
      + stands(list, name) + '<div class="text">' + rich(p.text, p.known, p.files, 'home').html + '</div></details>'; };
    return '<div class="agnew"><h2 class="sec"><span>' + Hx('SayConnectAnApp', "Connect an app") + '</span></h2><p class="ksn">' + Hx('SayTalkToClaudeChatGPTOrAnotherAIInItsOwnAppAnd9646', "Talk to Claude, {ChatGPT} or another AI in its own app, and it can ask {Mench} for the {context} of what you name, and send you a line to remember. This is the address it asks for:") + '</p>'
      + '<p class="cvaddr"><code>' + esc(mcp) + '</code> ' + copy(mcp, Hx('SayCopy', "Copy")) + '</p>' + d.outside.apps.map(a => row(a.handle, avatar(a, 's'), a.steps, a.connections, a.name)).join('') + (d.outside.other ? row('other', icon('robot'), d.outside.other, d.outside.loose, d.outside.loose.length ? d.outside.loose[0].name : '') : '')
      + '<p class="hint">' + Hx('SayKeysAndWhatEachMayDoAreIn0syf', "Keys, and what each may do, are in {}.", '<a class="u" href="' + urlOf('api') + '">' + esc(W('API')) + '</a>') + '</p></div>';
  }
  // a question asked is a view on Mench, for which no page is read again: while one is waited for, this one asks for it
  async function cvWatch() {
    if (cv.watch) return; cv.watch = true;
    try { for (let el = document.querySelector('[data-cvwait]'); el; el = document.querySelector('[data-cvwait]')) { await new Promise(r => setTimeout(r, 3000)); if (document.hidden) continue;
      const r = await ask('/api/contextserver?works=1').catch(() => null), wait = [...document.querySelectorAll('[data-cvwait]')].flatMap(x => x.dataset.cvwait.split(' ')); if (r && r.ok && r.asked.some(id => wait.includes(id))) { stale = true; await sync(); } } } finally { cv.watch = false; }
  }
  document.addEventListener('toggle', e => { const d = e.target.matches && e.target.matches('details[data-cvkey]') ? e.target : null; if (d) cv.open[d.open ? 'add' : 'delete'](d.dataset.cvkey); }, true);
  function cvHtml(d) {
    const mcp = location.origin + '/mcp', t = cv.tried, one = d.apps.find(x => x.id === d.at), theirs = !!one && !d.own, on = [...d.outside.apps.flatMap(a => a.connections), ...d.outside.loose].length > 0;      // theirs: one app, given what every app is; on: one is connected, so what it is given comes before how to connect one
    const who = d.apps.length ? '<div class="ctxwho" role="group" aria-label="' + Hx('SayWhichAppThisIsFor', "Which app this is for") + '"><button type="button" class="pfchip" data-cvapp="" aria-pressed="' + !d.at + '">' + Hx('SayEveryApp', "Every app") + '</button>'
      + d.apps.map(x => '<button type="button" class="pfchip" data-cvapp="' + esc(x.id) + '" aria-pressed="' + (d.at === x.id) + '">' + (x.agent ? icon('robot') : icon('key')) + ' ' + esc(x.name) + (x.own ? ' <small class="dim">' + Hx('SayItsOwn5eo4', "its own") + '</small>' : '') + '</button>').join('') + '</div>' : '';
    const row = g => '<div class="cvgive"><span>' + coverIcon(g.cover, g.you ? 'user' : g.line ? 'plug' : 'users') + ' <b>' + esc(g.name) + '</b><small class="dim">' + (g.you ? Hx('SayTheIntentsYouKeepToYourself5vnt', "the {intents} you keep to yourself") : g.line ? Hx('SayWhatYouConnectedAndWhatAnAIModelMayDoThere4svu', "what you connected, and what {an AI model} may do there") : g.under ? Hx('SayTheIntentsItsMembersReadAndThoseOfTheUnderIt7y1i', "the {intents} its {members} read, and those of the {} under it", n(g.under)) : Hx('SayTheIntentsItsMembersRead21pa', "the {intents} its {members} read")) + '</small></span>'
      + '<button type="button" class="lmesw" role="switch" aria-checked="' + !!g.on + '" data-cvgive="' + esc(g.handle) + '"' + (theirs ? ' disabled' : '') + ' aria-label="' + Hx('SayGive6249', "Give {}", esc(g.name)) + '"><i></i></button></div>';
    // the member, their connections and each project that is on, a switch each; the other projects in one list to choose from
    const rows = [...d.gives.filter(g => !g.space), ...d.gives.filter(g => g.space && g.on)], rest = d.gives.filter(g => g.space && !g.on);
    const more = rest.length && !theirs ? '<select class="field" data-cvmore aria-label="' + Hx('SayGiveASpaceToo', "Give {a space} too") + '"><option value="">' + Hx('SayGiveASpaceToo5g52', "Give {a space} too…") + '</option>' + rest.map(g => '<option value="' + esc(g.handle) + '">' + esc(g.name) + '</option>').join('') + '</select>' : '';
    return appHead('ContextServer') + '<div class="ags">' + (d.app.about ? '<p class="note dim">' + esc(d.app.about) + '</p>' : '') + cvWaits(d) + (on ? '' : cvConnect(d, mcp))
      + '<div class="agnew"><h2 class="sec"><span>' + Hx('SayWhatYourConnectedAppsAreGiven', "What your connected apps are given") + '</span></h2>'
        + who + (!one ? '' : '<p class="cvown">' + (d.own ? Hx('SayHasASettingOfItsOwn70a5', "{} has a setting of its own.", '<b>' + esc(one.name) + '</b>') + ' <button type="button" class="btn small line" data-cvown="off">' + Hx('SayGiveItWhatEveryAppIsGiven', "Give it what every app is given") + '</button>'
            : Hx('SayIsGivenWhatEveryAppIsGiven5jlw', "{} is given what every app is given.", '<b>' + esc(one.name) + '</b>') + ' <button type="button" class="btn small" data-cvown="on">' + Hx('SaySetItApart', "Set it apart") + '</button>') + '</p>')
        + '<p class="hint">' + Hx('SayOfWhateverItNamesWhatEveryoneMayReadAndOfThe5ib4', "Of whatever it names, what everyone may read. And of these, only what you turn on:") + '</p>' + rows.map(row).join('') + more
        + '<p class="hint">' + icon('triangle-exclamation') + ' ' + Hx('SayAnAppOutsideMenchIsNotRunByMenchWhatItDoesWi9v8u', "An app outside {Mench} is not run by {Mench}: what it does with what it is given is its own.") + '</p></div>'
      + (on ? cvConnect(d, mcp) : '')
      + '<form class="agnew" data-cvtry novalidate><h2 class="sec"><span>' + Hx('SayTryIt', "Try it") + '</span></h2>'
        + fl('cvask', Tx('SayWhatYouWouldAskTheApp', "What you would ask the app"), '<input class="field" id="cvask" name="ask" maxlength="' + longest('CharactersAnAppAsksWith') + '" autocomplete="off" value="' + esc(cv.ask) + '">', Hx('SayNameEntitiesAndIntentsInItSuchAsOrAboutNothi1veh', "Name {entities} and {intents} in it, such as @{} or #about. Nothing is sent anywhere.", esc(ME.handle)))
        + '<div class="dlgbtns"><button class="btn line">' + Hx('SaySeeWhatItWouldBeGiven', "See what it would be given") + '</button></div>'
        + (t ? (t.text ? '<pre class="ctxcard" tabindex="0">' + esc(t.text) + '</pre>' : '') + '<p class="hint">' + esc(t.note || '') + '</p>' : '') + '</form>'
      + '<div class="agnew"><h2 class="sec"><span>' + Hx('SayTakeAllOfItWithYou', "Take all of it with you") + '</span></h2><p class="ksn">' + Hx('SayWhatYouWroteOfYourselfAndWhatStandsAboutEach1g7z', "What you wrote of yourself and what stands about each {space} you are in, in one file of plain text. Each line says what it is about, its day, who wrote it and who reads it, and any {AI model} reads it as it is.") + '</p>'
        + '<div class="dlgbtns"><button type="button" class="btn line" data-cvfile>' + icon('file-arrow-down') + ' ' + Hx('SayDownloadIt', "Download it") + '</button></div></div></div>';
  }
  views.contextserver = async () => {
    if (!ME) return signInFirst();
    document.title = W('ContextServer') + ' | ' + SITE.name;
    const r = await get('/api/contextserver' + (cv.key ? '?key=' + encodeURIComponent(cv.key) : '')).catch(e => ({ ok: false, error: e.message }));
    if (!r || !r.ok) return appHead('ContextServer') + empty(Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"), (r && r.error) || '');
    cv.data = r; cv.key = r.at || '';                                        // (an app that is no longer connected: every app again)
    ready = () => cvWatch();
    return cvHtml(r);
  };
  const cvAgain = async () => { const y = window.scrollY; await render(); window.scrollTo(0, y); };
  const cvSend = async body => { const r = await post('/api/contextserver', { ...body, key: cv.key }).catch(() => null); return r && (r.ok || r.ask) ? r : { ok: false, error: (r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again") }; };
  // what is not open to everyone, for an app outside Mench: asked once more as it is turned on, never as it is turned off
  async function cvGive(handle, b) {
    const g = cv.data.gives.find(x => x.handle === handle), say = g && (g.line ? Tx('SayALineForEachServiceYouConnectedNeverAPasswor6yu9', "A line for each service you connected. Never a password or a key.") : Tx('SayThatIncludesIntentsNotEveryoneCanReadAnAppOu2zr4', "That includes {intents} not everyone can read. An app outside {Mench} is not run by {Mench}: what it does with them is its own.")); if (!g) return;
    if ((b.matches('select') || !standsAs(b)) && !(await sure(Tx('SayGiveConnectedApps2hov', "Give connected apps {}?", g.name), Tx('SayGiveIt', "Give it"), say))) { if (b.matches('select')) b.value = ''; return; }
    flipTell(b, { stays: true, to: '/api/contextserver', body: { do: 'set', of: g.handle, on: b.matches('select') || !standsAs(b), key: cv.key }, yes: () => { cv.tried = null; cvAgain(); } });
  }
  document.addEventListener('change', e => { const s = e.target.closest && e.target.closest('[data-cvmore]'); if (s && s.value && cv.data) cvGive(s.value, s); });
  document.addEventListener('click', async e => {
    if (!cv.data) return; const t = a => e.target.closest('[data-' + a + ']');
    const app = t('cvapp'), own = t('cvown'), give = t('cvgive'), yes = t('cvyes'), no = t('cvno'), copy = t('cvcopy'), file = t('cvfile');
    if (app) { cv.key = app.dataset.cvapp; cv.tried = null; return cvAgain(); }
    if (own || give || yes || no) {
      const b = own || give || yes || no; if (b.disabled) return; if (give) return cvGive(give.dataset.cvgive, b); let body;
      if (own) { if (own.dataset.cvown === 'off' && !(await sure(Tx('SayEndTheSettingOfItsOwnItIsThenGivenWhatEveryA79ny', "End the setting of its own? It is then given what every app is given."), Tx('SayEndIt', "End it")))) return; body = { do: 'own', on: own.dataset.cvown === 'on' }; }
      else body = { do: yes ? 'yes' : 'no', intent: (yes || no).dataset[yes ? 'cvyes' : 'cvno'] };
      b.disabled = true; let r = await cvSend(body); if (r.ask) { if (!(await sure(r.ask, Tx('SayTakeItAway', "Take it away")))) { b.disabled = false; return; } r = await cvSend({ ...body, confirmed: true }); }
      if (!r.ok) { b.disabled = false; return toast(r.error); } if (yes) toast(Tx('SayKept', "Kept"), '/' + r.intent, '#' + r.intent); cv.tried = null; return cvAgain();
    }
    if (!(copy || file)) return; e.preventDefault();
    if (copy) return copyText(copy.dataset.cvcopy);
    if (file.disabled) return; file.disabled = true; const r = await cvSend({ do: 'file' }); file.disabled = false; if (!r.ok) return toast(r.error);
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([r.text], { type: 'text/markdown' })); a.download = r.name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  });
  document.addEventListener('submit', async e => {
    const f = e.target.matches && e.target.matches('form[data-cvtry]') ? e.target : null; if (!f) return;
    e.preventDefault(); if (!cv.data) return;
    cv.ask = f.elements.ask.value.trim(); const r = await cvSend({ do: 'give', for: cv.ask }); if (!r.ok) return toast(r.error);
    cv.tried = r; return cvAgain();
  });
