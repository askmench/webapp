  // What keeps a connection up to date is a loop: an intent of its member's that names it and says when, which the Loops app
  // lists with every run and what it came to. The card names the loops that update it, says what the last run came to, and
  // starts a new one: an intent with its lines in place, private to its writer, for them to publish.
  const pmsLoops = (c, loops) => !c.updates ? '' : '<p class="pmsev">' + pic('Loops', 'clock-rotate-left') + '<a class="u" href="' + urlOf('loops') + '"><b>' + esc(W('Loops')) + '</b></a>'
    + (loops.length ? loops.map(l => '<a class="tag" href="/' + esc(l.hashtag) + '">#' + esc(l.hashtag) + '</a><span class="dim">' + esc(l.ok ? l.says || l.cron : l.cron) + (l.paused ? ' · ' + Hx('SayPaused96st', "paused") : '') + (l.last ? ' · ' + esc(pmsAgo(l.last.at)) + ': ' + (l.last.state === 'none' && !l.last.said ? Hx('SayNothingToAddOrChange3v3k', "nothing to add or change") : l.last.state === 'trouble' ? Hx('SayNotDone8zc0', "not done: {}", esc(l.last.said)) : l.last.state === 'open' ? Hx('SayUnderWay6dc1', "under way: {}", esc(l.last.said)) : esc(l.last.said)) : '') + '</span>').join('')
      : '<span class="dim">' + Hx('SayNoLoopKeepsItUpToDateYetOnItsLineStartsOne9zk8', "No {loop} keeps it up to date yet. {} on its line starts one.", esc(W('NewLoop'))) + '</span>') + '</p>';
  document.addEventListener('click', async e => {
    const b = e.target.closest('[data-pmsloop]'); if (!b) return;
    e.preventDefault();
    draft = BLANK(); await composer();
    const ta = $('ta'); if (!ta) return;
    // every day at 10:00 UTC, private to its writer: theirs to change before they publish it
    ta.value = Tx('SayKeepUpToDate2ii2', "Keep @{} up to date", b.dataset.pmsloop) + '\n@' + (H('Loops') || 'Loops') + ' 0 10 * * *\n@' + b.dataset.pmsloop + (ME ? '\n;@' + ME.handle : '') + '\n';
    ta.dispatchEvent(new Event('input', { bubbles: true })); ta.focus();
  });
  // (The schedule a connection kept of its own, every hour or every day, gave way to loops. Its control is not drawn any more.)
  // Both ways: whether the PMS calls the moment something changes there, switched by the connection's member; and what was
  // changed on Mench that the PMS has not taken yet.
  const pmsBoth = c => !c.updates || (!c.calls && !c.changes) ? '' : '<p class="pmsev">'
    + (c.calls ? pic('PMSWebhook', 'lightbulb') + '<b>' + esc(W('PMSWebhook')) + '</b><span class="dim">'
      + (c.calls.asks && c.lines ? (!c.calls.on ? Hx('SayOffNewTextsAndCallsComeWhenYouPress6vch', "Off: new texts and calls come when you press {}.", esc(W('PMSUpdate'))) : c.calls.last ? Hx('SayOnAskedForNewTextsAndCallsEveryMinuteTheLast0g2g', "On: asked for new texts and calls every minute, the last time {}. {} threads with something new since the server started.", pmsAgo(c.calls.last), String(c.calls.read)) : Hx('SayOnAskedForNewTextsAndCallsEveryMinute4r6f', "On: asked for new texts and calls every minute."))
        : c.calls.asks && !c.calls.mail ? (!c.calls.on ? Hx('SayOffChangesComeWithItsLoopOrWhenYouPress6rot', "Off: changes come with its {loop}, or when you press {}.", esc(W('PMSUpdate'))) : c.calls.last ? Hx('SayOnAskedWhatChangedEveryMinuteTheLastTimeChan7ewl', "On: asked what changed every minute, the last time {}. {} changes brought in since the server started.", pmsAgo(c.calls.last), String(c.calls.read)) : Hx('SayOnAskedWhatChangedEveryMinute73wb', "On: asked what changed every minute."))
        : c.calls.asks ? (!c.calls.on ? Hx('SayOffNewMailComesWhenYouPress8up9', "Off: new mail comes when you press {}.", esc(W('PMSUpdate'))) : c.calls.last ? Hx('SayOnAskedForNewMailEveryMinuteTheLastTimeThrea2pvo', "On: asked for new mail every minute, the last time {}. {} threads with new mail since the server started.", pmsAgo(c.calls.last), String(c.calls.read)) : Hx('SayOnAskedForNewMailEveryMinute7amm', "On: asked for new mail every minute."))
        : !c.calls.on ? Hx('SayOffChangesComeWithItsLoopOrWhenYouPress6rot', "Off: changes come with its {loop}, or when you press {}.", esc(W('PMSUpdate')))
        : c.calls.last ? Hx('SayCallsSinceTheServerStartedTheLast2ob2', "{} calls since the server started, the last {}.", String(c.calls.count), pmsAgo(c.calls.last))
        : Hx('SayOnCallsTheMomentSomethingChangesThere1y6n', "On: {} calls the moment something changes there.", esc(c.pms ? c.pms.name : ''))) + '</span>' : '')
    + (c.changes && (c.changes.waiting || c.changes.refused) ? '<span>' + pic('PMSChanges', 'right-left') + ' ' + Hx('SayChangedHereWaitingToBeSentNotTaken0565', "Changed here: {} waiting to be sent, {} not taken.", String(c.changes.waiting), String(c.changes.refused)) + '</span>' : '') + '</p>';
  // The numbers of a messaging connection: each as its service holds it now, where what it receives goes, and what of it
  // is answered on Mench. Asked for when its member opens them, since that asks the service itself, and kept while the
  // page is open. Nothing at the service changes before a switch here is pressed and confirmed.
  const pmsNums = new Map();
  const pmsSwitch = (c, nu, what, x, label, note, may = true) => !x || !x.can ? '' : '<label class="pmsnsw' + (!may && !x.on ? ' off' : '') + '"><input type="checkbox" data-pmsline="' + esc(c.handle) + '" data-number="' + esc(nu.number) + '" data-what="' + what + '" data-goes="' + esc(x.goes || '') + '"' + (x.on ? ' checked' : '') + (!may && !x.on ? ' disabled' : '') + '><span>' + label + '</span>' + (note ? '<small class="dim">' + note + '</small>' : '') + '</label>';
  const pmsLines = c => {
    const r = pmsNums.get(c.handle.toLowerCase()), h = esc(c.handle);
    const head = '<p class="pmsev">' + pic('PMSLines', 'comment') + '<b>' + esc(W('PMSLines')) + '</b><span class="dim">' + (r ? (r.numbers.length === 1 ? Hx('Say1Number5b74', "1 number") : Hx('SayNumbers3wde', "{} numbers", n(r.numbers.length))) : esc((word('PMSLines') || {}).about || '').split('. ')[0] + '.') + '</span>'
      + '<button type="button" class="u" data-pmsnums="' + h + '">' + (r ? Hx('SayReadAgain', "Read again") : Hx('SayShowItsNumbers', "Show its numbers")) + '</button></p>';
    if (!r) return '<div class="pmsnum">' + head + '</div>';
    const wa = r.app === 'whatsapp', may = r.may || {}, sw = !!may.switch && !!may.read;
    return '<div class="pmsnum">' + head
      // what its member gave it decides: its numbers at read and write to switch one over, its texts or chats at read for what arrives to be written, at read and write to send
      + (!may.switch ? '<p class="hint">' + icon('lock') + ' ' + Hx('SayToSwitchANumberOverGiveReadAndWriteAboveThat8hwp', "To switch a number over, give {} {Read and write} above: that is what lets {Mench} change where a number answers.", '<b>' + esc(W('PhoneNumbers')) + '</b>') + '</p>'
        : !may.read ? '<p class="hint">' + icon('lock') + ' ' + Hx('SayGiveReadAboveFirstWhatANumberReceivesWouldNo5egd', "Give {} {Read} above first: what a number receives would not be written here otherwise.", '<b>' + esc(r.kind || '') + '</b>') + '</p>' : '')
      + (wa && r.subscribed === false ? '<p class="pmsrun bad">' + icon('circle-xmark') + ' <span>' + Hx('SayMetaDoesNotCallYourAppForThisWhatsAppAccount835a', "{Meta} does not call your app{} for this {WhatsApp} account yet. In {Meta} for Developers, subscribe the app to this account with the {messages} field switched on. Until then nothing a number receives is passed on.", r.metaApp ? ' (' + esc(r.metaApp) + ')' : '') + '</span></p>' : '')
      + (r.numbers.length ? '<ul class="pmsnl">' + r.numbers.map(nu => '<li><span class="pmsnn"><b>' + esc(nu.number) + '</b>' + (nu.name && nu.name !== nu.number ? '<small class="dim">' + esc(nu.name) + '</small>' : '') + (wa && (nu.quality || nu.status) ? '<small class="dim">' + esc([nu.status, nu.quality ? Tx('SayQuality81qh', "quality {}", nu.quality) : ''].filter(Boolean).join(' · ')) + '</small>' : '') + '</span>'
          + (wa ? pmsSwitch(c, nu, 'chats', nu.chats, esc(menuSay('PhoneAnsweredHere', 'chats')), nu.chats.on ? Hx('SayItsMessagesComeHereAsTheyArrive6o7w', "its {messages} come here as they arrive") : nu.chats.goes ? Hx('SayItsMessagesNowGoTo0j64', "its {messages} now go to {}", '<b>' + esc(nu.chats.goes) + '</b>') : '', sw)
              + pmsSwitch(c, nu, 'assistant', { can: true, on: nu.assistant.on }, pic('PMSAssistant', 'robot') + esc(W('PMSAssistant')), nu.assistant.on ? Hx('SayAnswersWith49le', "answers with {}", '<a class="u" href="' + urlOf('customagents') + '"><b>' + esc(nu.assistant.name) + '</b></a>') + ' <button type="button" class="u" data-pmsaiset="' + h + '" data-number="' + esc(nu.number) + '">' + Hx('SayChange', "Change") + '</button>' : '', !!may.send)
            : pmsSwitch(c, nu, 'texts', nu.texts, esc(menuSay('PhoneAnsweredHere', 'texts')), nu.texts.on ? Hx('SayTheyComeHereTheMomentTheyArrive7bt6', "they come here the moment they arrive") : nu.texts.goes ? Hx('SayTheyNowGoTo0jty', "they now go to {}", '<b>' + esc(nu.texts.goes) + '</b>') : Hx('SayTheyAnswerNowhereYet5v55', "they answer nowhere yet"), sw)
              + pmsSwitch(c, nu, 'calls', nu.calls, esc(menuSay('PhoneAnsweredHere', 'calls')), nu.calls.on ? Hx('SayPassedOnTo1zf6', "passed on to {}", '<b>' + esc(nu.calls.to) + '</b>') : nu.calls.goes ? Hx('SayTheyNowGoTo0jty', "they now go to {}", '<b>' + esc(nu.calls.goes) + '</b>') : Hx('SayTheyAnswerNowhereYet5v55', "they answer nowhere yet"), sw))
          + '</li>').join('') + '</ul>' : '<p class="hint">' + Hx('SayThisAccountHoldsNoNumber8hp9', "This account holds no number.") + '</p>')
      + (!wa ? '<p class="hint">' + Hx('SayTextsAndCallsAreReadFromTwilioWhetherANumber0db8', "Texts and calls are read from {Twilio} whether a number is answered here or not: they follow within a minute. Answering a number on {Mench} brings them the moment they arrive, and lets it pass calls on to a phone.") + '</p>' : '') + '</div>';
  };
  async function pmsReadNums(handle, quiet) {
    const r = await get('/api/msg/lines?connection=' + encodeURIComponent(handle)).catch(() => null);
    if (!r || !r.ok) { if (!quiet) toast((r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again")); return false; }
    pmsNums.set(handle.toLowerCase(), r); return true;
  }
  const pmsLineOf = (handle, number) => ((pmsNums.get(handle.toLowerCase()) || {}).numbers || []).find(x => x.number === number) || null;
  async function pmsLineSet(body, done) {
    const r = await post('/api/msg/line', body).catch(() => null);
    if (!r || !r.ok) return (r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again");
    toast(done); await pmsReadNums(body.connection, true); render();
    return '';
  }
  // the window that sets which of the member's custom agents answers a number, with what whoever writes to it may be told
  const pmsAiSays = a => '<b>' + esc(a.name) + '</b>' + (a.about ? ': ' + esc(a.about) : '') + '<br>'
    + (!a.model ? icon('triangle-exclamation') + ' ' + Hx('SayNoneOfYourAIModelsAnswersAsItConnectOneFirst7ka1', "None of your {AI models} answers as it: connect one first.") : Hx('SayAnswersAsItWithYourOwnKey7v8l', "{} answers as it, with your own key.", '<b>' + esc(a.model) + '</b>')) + ' '
    + (a.told ? a.told === 1 ? Hx('SayItIsTold1Skill7mpw', "It is told 1 {skill}.") : Hx('SayItIsToldSkills147p', "It is told {} {skills}.", n(a.told)) : Hx('SayItIsToldNoSkillYet5wo9', "It is told no {skill} yet."))
    + (a.skills > a.told ? ' ' + (a.skills - a.told === 1 ? Hx('Say1MoreIsKeptToYouOrToOtherSpacesItIsNotToldTo2fyg', "1 more is kept to you or to other {spaces}: it is not told to people who write here.") : Hx('SayMoreAreKeptToYouOrToOtherSpacesTheyAreNotTol8ea0', "{} more are kept to you or to other {spaces}: they are not told to people who write here.", n(a.skills - a.told))) : '');
  function pmsAiOpen(handle, number) {
    const agents = (pmsNums.get(handle.toLowerCase()) || {}).assistants || [], nu = pmsLineOf(handle, number); if (!nu) return;
    const now = agents.find(a => a.handle === nu.assistant.agent) || agents[0], open = '<a class="btn line" href="' + urlOf('customagents') + '">' + esc(W('CustomAgents')) + '</a>';
    dialog(W('PMSAssistant') + ': ' + number, pic('PMSAssistant', 'robot'), '<p class="hint">' + esc((word('PMSAssistant') || {}).about || '') + '</p>'
      + (!now ? '<p>' + Hx('SayYouHaveNoAgentYetMakeOneFirstANameWhatItIsFo6fxz', "You have no {agent} yet. Make one first: a name, what it is for, and the {skills} that say how it answers and what it knows.") + '</p><div class="dlgbtns"><button type="button" class="btn line" data-close>' + esc(W('Back')) + '</button>' + open + '</div>'
        : fl('pmsaiagent', Tx('SayAnsweredBy', "Answered by"), '<select class="field" id="pmsaiagent" name="agent">' + agents.map(a => '<option value="' + esc(a.handle) + '"' + (a === now ? ' selected' : '') + '>' + esc(a.name) + '</option>').join('') + '</select>', '<span id="pmsaisays">' + pmsAiSays(now) + '</span>')
          + '<p class="hint">' + Hx('SayAnyoneMayWriteToThisNumberAndMayBeToldWhatTh3vq9', "Anyone may write to this number, and may be told what those {skills} say. It answers for the business alone: {WhatsApp} does not allow a general-purpose AI.") + '</p>'
          + dlgEnd(W('Save'))), { pmsaiform: handle, number });
  }
  document.addEventListener('change', e => { const s = e.target, f = s.id === 'pmsaiagent' && s.closest('form[data-pmsaiform]'); if (!f) return;
    const a = ((pmsNums.get(f.dataset.pmsaiform.toLowerCase()) || {}).assistants || []).find(x => x.handle === s.value); if (a) $('pmsaisays').innerHTML = pmsAiSays(a); });
  document.addEventListener('submit', async e => {
    const f = e.target; if (!f.matches || !(f.matches('form[data-pmsaiform]') || f.matches('form[data-pmscallsto]'))) return;
    e.preventDefault();
    const btn = f.querySelector('button[type=submit]'); if (btn.disabled) return;
    sayIn(f, ''); btn.disabled = true;
    const bad = f.matches('form[data-pmsaiform]')
      ? await pmsLineSet({ connection: f.dataset.pmsaiform, number: f.dataset.number, what: 'assistant', on: true, agent: f.agent.value }, Tx('SayTheAssistantAnswers3rj9', "The assistant answers {}", f.dataset.number))
      : await pmsLineSet({ connection: f.dataset.pmscallsto, number: f.dataset.number, what: 'calls', on: true, to: f.to.value.trim(), confirmed: true }, Tx('SayCallsToAreAnsweredOnMench00am', "Calls to {} are answered on {Mench}", f.dataset.number));
    btn.disabled = false;
    if (bad) return sayIn(f, bad);
    $('dlg').close();
  });
  document.addEventListener('click', async e => {
    const show = e.target.closest('[data-pmsnums]'), set = e.target.closest('[data-pmsaiset]');
    if (set) return pmsAiOpen(set.dataset.pmsaiset, set.dataset.number);
    if (!show || show.disabled) return;
    show.disabled = true; const ok = await pmsReadNums(show.dataset.pmsnums); show.disabled = false;
    if (ok) render();
  });
  // a switch of one number: asked about first, since it changes where the number answers at its service
  document.addEventListener('change', async e => {
    const box = e.target; if (!box.matches || !box.matches('input[data-pmsline]')) return;
    const on = box.checked, what = box.dataset.what, number = box.dataset.number, h = box.dataset.pmsline, goes = box.dataset.goes || '';
    box.checked = !on;                                       // it shows what is so: turned once the service has taken the change
    if (what === 'assistant' && on) return pmsAiOpen(h, number);
    if (what === 'calls' && on) return dialog(Tx('SayCallsTo798v', "Calls to {}", number), pic('PMSCall', 'microphone'), '<p class="hint">' + (goes ? Hx('SayItsCallsNowGoToTheyStopGoingThereUntilYouSwi19nl', "Its calls now go to {}. They stop going there until you switch this back; what it answered at is kept, and put back then.", '<b>' + esc(goes) + '</b>') + ' ' : '') + Hx('SayACallToThisNumberIsPassedOnToThePhoneYouGive4doq', "A call to this number is passed on to the phone you give here, which sees who is calling. When nobody answers, the caller is told to send a text.") + '</p>'
      + fl('pmscallto', Tx('SayPassItsCallsOnTo', "Pass its calls on to"), '<input class="field" id="pmscallto" name="to" type="tel" inputmode="tel" autocomplete="tel" placeholder="+1 604 555 0123" required>', Hx('SayAPhoneNumberWithItsCountryCode0bey', "A phone number, with its country code."))
      + dlgEnd(Tx('SayAnswerOnMench1igd', "Answer on {Mench}")), { pmscallsto: h, number });
    const things = what === 'texts' ? Tx('SayTexts5bph', "texts") : what === 'calls' ? Tx('SayCalls42c1', "calls") : Tx('SayMessages9p5q', "{messages}");
    const yes = on ? (!goes || await sure(Tx('SayAnswerTheOfOnMench6qsf', "Answer the {} of {} on {Mench}?", things, number), Tx('SaySwitchOver', "Switch over"), Tx('SayTheyNowGoToThatStopsUntilYouSwitchThisBack47rr', "They now go to {}. That stops until you switch this back.", goes)))
      : await sure(what === 'assistant' ? Tx('SayStopTheAssistantOf8u4r', "Stop the assistant of {}?", number) : Tx('SayGiveTheOfBack43pn', "Give the {} of {} back?", things, number), what === 'assistant' ? Tx('SayStopIt', "Stop it") : Tx('SaySwitchBack', "Switch back"),
        what === 'assistant' ? Tx('SayPeopleWhoWriteToItAreAnsweredByAPersonAgain75s6', "People who write to it are answered by a person again.") : what === 'chats' ? Tx('SayItsMessagesGoWhereTheyWentBeforeItWasAnswere3sha', "Its {messages} go where they went before it was answered on {Mench}. Its assistant stops.") : Tx('SayTheyGoWhereTheyWentBeforeTheyWereAnsweredOnM3a8c', "They go where they went before they were answered on {Mench}."));
    if (!yes) return;
    box.disabled = true;
    const bad = await pmsLineSet({ connection: h, number, what, on, confirmed: true }, on ? Tx('SayIsAnsweredOnMench61k1', "{} is answered on {Mench}", number) : what === 'assistant' ? Tx('SayTheAssistantHasStopped', "The assistant has stopped") : Tx('SayIsSwitchedBack704k', "{} is switched back", number));
    box.disabled = false;
    if (bad) toast(bad);
  });
  const pmsEvery = (c, options) => !c.updates || !options.length ? '' : '<p class="pmsev"><label>' + pic('PMSUpdateSchedule', 'clock') + '<span>' + esc(W('PMSUpdateSchedule')) + '</span><select class="field" data-pmsevery="' + esc(c.handle) + '">'
    + '<option value=""' + (c.every ? '' : ' selected') + '>' + Hx('SayOnlyWhenIAsk1qtf', "Only when I ask") + '</option>' + options.map(o => '<option value="' + esc(o.handle) + '"' + (c.every === o.handle ? ' selected' : '') + '>' + esc(o.name) + '</option>').join('') + '</select></label>'
    + '<span class="dim">' + (c.every ? Hx('SayItUpdatesByItselfWhatChangedInThePMSIsWritte3xhg', "It updates by itself: what changed in the {PMS} is written, nothing else.") : Hx('SayItIsUpdatedOnlyWhenYouPressOrImportAgain5ule', "It is updated only when you press {} or import again.", (esc(W('PMSUpdate'))))) + (c.checked ? ' ' + Hx('SayLastLookedAt4lk4', "Last looked at {}.", pmsAgo(c.checked)) : '') + '</span></p>';
  const pmsRunLine = (run, handle) => {
    const live = run.state === 'running', mark = live ? '<span class="pmsdot"></span>' : icon(run.state === 'done' ? 'check' : 'circle-xmark'), what = run.how ? Hx('SayUpdate', "Update") : Hx('SayImport', "Import");
    const text = run.what === 'import'
      ? (live ? (run.how ? (run.how === 'schedule' ? Hx('SayUpdatingByItself', "Updating by itself") : Hx('SayUpdating', "Updating")) : Hx('SayImporting', "Importing")) + ': ' + Hx('SayOfKindsRequestsChainsWritten0a63', "{} of {} kinds, {} requests, {} {chains} written", n(run.done), n(run.of), n(run.requests), n(run.chains))
          + (run.again ? ' ' + Hx('SayTakenUpAgainAfterARestart8uda', "(taken up again after a restart)") : '') + (run.stopping ? ' ' + Hx('SayStoppingAfterThisPart5czz', "· stopping after this part…") : ' <button type="button" class="btn small line" data-pmsstop="' + esc(handle || '') + '">' + esc(W('PMSStop')) + '</button>')
        : run.state === 'done' ? Hx('SayFinishedAfterRequests5i94', "{} finished {}: {} after {} requests.", what, pmsAgo(run.finished), (run.chains ? Hx('SayChainsWritten810d', "{} {chains} written", n(run.chains)) : Hx('SayNothingHadChangedSoNothingWasWritten8v97', "nothing had changed, so nothing was written")), n(run.requests))
        : run.state === 'stopped' ? Hx('SayStoppedAfterChainsWhatItWroteStaysAndTheNext4eaj', "{} stopped {} after {} {chains}. What it wrote stays, and the next one goes on from there.", what, pmsAgo(run.finished), n(run.chains))
        : esc(run.error || Tx('SayTheImportStopped', "The import stopped")))
      : (live ? Hx('SayReadingOfKindsRequestsSoFar4hf4', "Reading: {} of {} kinds, {} requests so far", n(run.done), n(run.of), n(run.requests))
        : run.state === 'done' ? Hx('SayPreviewFinishedAfterRequestsNothingWasWritte60m5', "Preview finished {} after {} requests. Nothing was written.", pmsAgo(run.finished), n(run.requests))
        : esc(run.error || Tx('SayThePreviewStopped', "The preview stopped")));
    return '<p class="pmsrun' + (run.state === 'failed' ? ' bad' : '') + '">' + mark + '<span>' + text + '</span></p>';
  };
  const pmsCopy = r => r.name + ': ' + Tx('SayPreview962j', "preview") + '\n' + r.kinds.map(k => k.name + ': ' + (k.state === 'read' ? (k.exact ? k.total : Tx('SayAtLeast9gu3', "at least {}", k.total)) + (k.note ? ' (' + k.note + ')' : '') : k.note || k.state)
    + (k.est ? ' · ' + Tx('SayWouldWriteAboutEntitiesIntentsAndLinks6c4g', "would write about {} {entities}, {} {intents} and {} {links}", k.est.entities, k.est.intents, k.est.links) + (pmsHeld(k.est.held, r) ? ' (' + pmsHeld(k.est.held, r) + ')' : '') : '')
    + (k.fields.length ? '\n  ' + Tx('SayFieldsOfRead6juy', "fields (of {} read): {}", k.sampled, k.fields.map(f => f.path + ' ' + f.filled).join(', ')) : '')).join('\n');
  // about what a kind would write: entities, intents and links, as the import counts them
  // who holds what a run brings in, as its report names them: "@Site, @Company and @Member"
  const pmsHolders = r => { const hs = ((r && r.holders) || []).map(h => h.handle ? '@' + h.handle : h.name).filter(Boolean); return listed(hs) || Tx('SayItsHolders41tr', "its holders"); };
  // how many links go to each of them: "43 each to …" when they are the same number, as they are for anything new
  const pmsHeld = (held, r) => { const hs = (r && r.holders) || [], ns = (held || []).slice(0, hs.length); if (!ns.some(Boolean)) return '';
    return !ns.every(x => x === ns[0]) ? ns.map((x, i) => Tx('SayTo22du', "{} to {}", n(x), hs[i].handle ? '@' + hs[i].handle : hs[i].name)).join(', ') : ns.length > 1 ? Tx('SayEachTo5ibc', "{} each to {}", n(ns[0]), pmsHolders(r)) : Tx('SayTo22du', "{} to {}", n(ns[0]), pmsHolders(r)); };
  const pmsEst = (k, r) => !k.can ? (k.state === 'read' && k.total ? Tx('SayCountedOnlyItsImportIsNotBuiltYet7376', "Counted only: its import is not built yet") : '') : !k.est ? '' : (k.est.entities || k.est.intents || k.est.links)
    ? '≈ ' + [!k.est.entities ? '' : k.est.entities === 1 ? Tx('Say1Entity3xke', "1 {entity}") : Tx('SayEntities8fr6', "{} {entities}", n(k.est.entities)), !k.est.intents ? '' : k.est.intents === 1 ? Tx('Say1Intent2zao', "1 {intent}") : Tx('SayIntents0htp', "{} {intents}", n(k.est.intents)), !k.est.links ? '' : (k.est.links === 1 ? Tx('Say1Link0ilm', "1 {link}") : Tx('SayLinks0a8w', "{} {links}", n(k.est.links))) + (pmsHeld(k.est.held, r) ? ' (' + pmsHeld(k.est.held, r) + ')' : '')].filter(Boolean).join(', ')
    : k.have ? Tx('SayOnTheLedgerAlreadyOnlyWhatChangedIsWritten3dv1', "On the {ledger} already: only what changed is written") : Tx('SayNothingToWrite', "Nothing to write");
  // What a pricing tool holds that no PMS connection of its company has brought in: it is left out, and named here so it can be looked into.
  const pmsLeft = k => !k.missing || !k.missing.length ? '' : '<p class="hint pmsfh">' + Hx('SayLeftOutNoPMSConnectionOfThisSpaceHasBroughtT0bkd', "{} left out: no {PMS} {connection} of this {space} has brought them in.", (n(k.left || k.missing.length))) + '</p><ul class="pmsf">'
    + k.missing.map(m => '<li><b>' + esc(m.name || '—') + '</b><span>' + esc([m.where, m.pms].filter(Boolean).join(' · ')) + '</span></li>').join('') + ((k.left || 0) > k.missing.length ? '<li><span>' + Hx('SayAndMore9k2r', "and {} more", (n(k.left - k.missing.length))) + '</span></li>' : '') + '</ul>';
  const pmsTicked = (handle, r) => { const off = pmsOff.get(String(handle).toLowerCase()) || new Set(); return r.kinds.filter(k => k.can && k.state === 'read' && !off.has(k.handle)); };
  const pmsSum = (handle, r) => { const ks = pmsTicked(handle, r), sum = key => ks.reduce((t, k) => t + ((k.est || {})[key] || 0), 0);
    const held = ((r && r.holders) || []).map((h, i) => ks.reduce((t, k) => t + (((k.est || {}).held || [])[i] || 0), 0));
    return ks.some(k => !k.required) ? Hx('SayWhatIsTickedComesToAboutEntitiesIntentsAndLi6f10', "What is ticked comes to about {} {entities}, {} {intents} and {} {links} on the {ledger}, written as @{} and kept to its readers.", '<b>' + (n(sum('entities'))) + '</b>', '<b>' + (n(sum('intents'))) + '</b>', '<b>' + (n(sum('links'))) + '</b>', esc(handle))
      + (pmsHeld(held, r) ? ' ' + Hx('SayOfThoseLinksPlaceWhatItBringsInUnderTheConne78em', "Of those {links}, {} place what it brings in under the {connection}.", '<b>' + (esc(pmsHeld(held, r))) + '</b>') : '') : Tx('SayNothingIsTicked0ba2', "Nothing is ticked."); };
  function pmsHtml(handle, r) {
    if (r.run.what === 'import') return pmsImportHtml(handle, r);
    const open = pmsOpened.get(String(handle).toLowerCase()) || new Set(), off = pmsOff.get(String(handle).toLowerCase()) || new Set(), done = r.run.state === 'done';
    const row = k => { const count = k.state === 'read' ? (k.exact ? '' : '≥ ') + n(k.total) : k.state === 'reading' ? '…' : k.state === 'waiting' ? '' : '—';
      const tick = '<span class="pmsck">' + (k.can && k.state === 'read' ? '<input type="checkbox" data-pmstick="' + esc(handle) + '" data-kind="' + esc(k.handle) + '"' + (off.has(k.handle) ? '' : ' checked') + ' aria-label="' + Hx('SayImport4ffu', "Import {}", esc(k.name)) + '">' : '') + '</span>';
      const head = tick + '<span class="pmsk">' + coverIcon(k.cover, 'cube') + '<a href="/@' + esc(k.handle) + '" data-glance="@' + esc(k.handle) + '">' + esc(k.name) + '</a></span><span class="pmsn">' + count + '</span><span class="pmsw dim">' + esc([k.note, k.state === 'read' ? pmsEst(k, r) : ''].filter(Boolean).join(' · ')) + '</span>';
      return k.fields.length ? '<details data-k="' + esc(k.handle) + '"' + (open.has(k.handle) ? ' open' : '') + '><summary>' + head + '</summary><p class="hint pmsfh">' + Hx('SayFilledInTheRead5t2s', "{} filled in the {} read:", '' + n(k.fields.length) + (k.fields.length === 1 ? ' ' + Hx('SayField94rn', "field") : ' ' + Hx('SayFields0sva', "fields")), n(k.sampled)) + '</p><ul class="pmsf">' + k.fields.map(f => '<li><code>' + esc(f.path) + '</code><span>' + Hx('SayOf0d97', "{} of {}", n(f.filled), n(k.sampled)) + '</span></li>').join('') + '</ul>' + pmsLeft(k) + '</details>'
        : '<div class="pmsrow' + (k.state === 'refused' || k.state === 'failed' ? ' off' : '') + '">' + head + '</div>'; };
    return pmsRunLine(r.run, handle) + '<div class="pmsks">' + r.kinds.filter(k => !k.required).map(row).join('') + '</div>'
      + (done ? '<div class="pmsgo"><p class="hint" data-pmssum="' + esc(handle) + '">' + pmsSum(handle, r) + '</p><button type="button" class="btn" data-pmsimport="' + esc(handle) + '"' + (pmsTicked(handle, r).some(k => !k.required) ? '' : ' disabled') + '>' + pic('PMSImport', 'arrow-right') + esc(W('PMSImport')) + '</button></div>'
        + '<p class="hint">' + Hx('SayEverythingIsTickedUntickWhatYouDoNotWantAndW5me7', "Everything is ticked: untick what you do not want, and what stays ticked is brought in, in full. Counts and the names of fields only were kept: no value.") + ' <button type="button" class="u" data-pmscopy="' + esc(handle) + '">' + Hx('SayCopyThisReport', "Copy this report") + '</button></p>' : '');
  }
  // An import as far as it has come: each kind with what was read, written new, found already there, changed and left as it was.
  function pmsImportHtml(handle, r) {
    const live = r.run.state === 'running', sum = key => r.kinds.reduce((t, k) => t + (k[key] || 0), 0), t = r.totals;
    const said = k => [k.made ? (k.intents && k.intents !== k.made ? Tx('SayNewInIntents2wyk', "{} new (in {} {intents})", n(k.made), n(k.intents)) : Tx('SayNew704c', "{} new", n(k.made))) : '', k.matched ? Tx('SayAlreadyOnTheLedger82oh', "{} already on the {ledger}", n(k.matched)) : '', k.changed ? Tx('SayChanged1gge', "{} changed", n(k.changed)) : '', k.same ? Tx('SayUnchanged2me5', "{} unchanged", n(k.same)) : '', k.failed ? Tx('SayFailed47k7', "{} failed", n(k.failed)) : '', k.gone ? Tx('SayNoLongerInThePMS9e0f', "{} no longer in the {PMS}", n(k.gone)) : '', k.left ? Tx('SayLeftOut4gqd', "{} left out", n(k.left)) : ''].filter(Boolean).join(', ');
    const row = k => '<div class="pmsrow' + (k.state === 'refused' || k.state === 'failed' ? ' off' : '') + '"><span class="pmsck">' + (k.state === 'done' ? icon('check') : k.state === 'reading' ? '<span class="pmsdot"></span>' : k.state === 'waiting' ? '' : icon('circle-xmark')) + '</span>'
      + '<span class="pmsk">' + coverIcon(k.cover, 'cube') + '<a href="/@' + esc(k.handle) + '" data-glance="@' + esc(k.handle) + '">' + esc(k.name) + '</a></span><span class="pmsn">' + (k.state === 'waiting' ? '' : n(k.read) + (live && k.state === 'reading' && k.total ? ' / ' + n(k.total) : '')) + '</span>'
      + '<span class="pmsw dim">' + esc(k.note || said(k) || (k.state === 'done' ? Tx('SayNothingThere', "Nothing there") : '')) + (k.opens && !live && (k.made || k.same || k.changed || k.matched) ? ' · <button type="button" class="u" data-pmsbrowse="' + esc(handle) + '" data-kind="' + esc(k.handle) + '">' + Hx('SayReadThem', "Read them") + '</button>' : '') + '</span></div>' + pmsLeft(k);
    return pmsRunLine(r.run, handle) + '<div class="pmsks">' + r.kinds.map(row).join('') + '</div>'
      + (live ? '' : '<p class="hint">' + Hx('SayNewAlreadyOnTheLedgerChangedUnchangedWritten0e03', "{} new, {} already on the {ledger}, {} changed, {} unchanged{}. Written as {}, kept to its readers.{} From here on it stays in step by itself.", '<b>' + (n(sum('made'))) + '</b>', '<b>' + (n(sum('matched'))) + '</b>', '<b>' + (n(sum('changed'))) + '</b>', '<b>' + (n(sum('same'))) + '</b>', (sum('failed') ? Hx('SayFailed08db', ", {} failed", '<b>' + (n(sum('failed'))) + '</b>') : ''), '<a href="/@' + esc(handle) + '">@' + esc(handle) + '</a>', (t ? ' ' + Hx('SayThisConnectionNowHolds7px0', "This {connection} now holds {}.", pmsHolds(t)) : '')) + '</p>');
  }
  function pmsDraw(handle, r) {
    if (!r || !r.run) return;
    pmsKept.set(String(handle).toLowerCase(), r);
    const box = pmsBox(handle);
    if (box) box.innerHTML = pmsHtml(handle, r);
    pmsSay(handle, r.run);
  }
  // which kinds a reader opened: remembered, so the same ones stand open when the report is drawn again
  document.addEventListener('toggle', e => {
    const d = e.target, box = d.closest && d.closest('.pmsr');
    if (!box || !d.matches('.pmsks details')) return;
    const key = box.id.replace(/^pmsr-/, ''), set = pmsOpened.get(key) || new Set();
    if (d.open) set.add(d.dataset.k); else set.delete(d.dataset.k);
    pmsOpened.set(key, set);
  }, true);
  // a kind ticked or unticked in a preview: remembered while the page is open, and the sum under the list follows
  document.addEventListener('change', async e => {
    const pick = e.target;
    if (pick.matches && pick.matches('input[data-pmslive]')) {      // live updates: the PMS is given this connection's address to call, or told to stop
      pick.disabled = true;
      const r = await post('/api/pms/live', { connection: pick.dataset.pmslive, on: pick.checked }).catch(() => null);
      if (!r || !r.ok) toast((r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"));
      return render();
    }
    if (pick.matches && pick.matches('select[data-pmsevery]')) {      // the schedule of a connection: written on the ledger as it is chosen
      const r = await post('/api/pms/schedule', { connection: pick.dataset.pmsevery, every: pick.value }).catch(() => null);
      if (!r || !r.ok) { toast((r && r.error) || Tx('SayTheScheduleWasNotSet', "The schedule was not set")); return render(); }
      toast(r.every ? Tx('SayNowUpdatesByItself3la3', "@{} now updates by itself", pick.dataset.pmsevery) : Tx('SayIsUpdatedOnlyWhenYouAsk6mhk', "@{} is updated only when you ask", pick.dataset.pmsevery)); return render();
    }
    const i = e.target; if (!i.matches || !i.matches('input[data-pmstick]')) return;
    const key = i.dataset.pmstick.toLowerCase(), set = pmsOff.get(key) || new Set(), r = pmsKept.get(key);
    if (i.checked) set.delete(i.dataset.kind); else set.add(i.dataset.kind);
    pmsOff.set(key, set);
    const box = pmsBox(i.dataset.pmstick), line = box && box.querySelector('[data-pmssum]'), go = box && box.querySelector('[data-pmsimport]');
    if (r && line) line.innerHTML = pmsSum(i.dataset.pmstick, r);
    if (r && go) go.disabled = !pmsTicked(i.dataset.pmstick, r).some(k => !k.required);
  });
  async function pmsReport(handle) {
    const r = await ask('/api/pms/report?connection=' + encodeURIComponent(handle));
    if (!r || !r.ok) return;
    pmsDraw(handle, r);
    clearTimeout(pmsTimer);
    const key = String(handle).toLowerCase(), live = !!(r.run && r.run.state === 'running');
    if (live && r.run.what === 'import') pmsLive.add(key);
    if (live && pmsHere()) pmsTimer = setTimeout(() => pmsReport(handle), 2000);
    else if (pmsLive.delete(key) && pmsHere()) render();      // an import just ended: the page is drawn again with what the connection now holds
  }
  // What a connection brought in of one kind, opened for its member: thirty at a time, each with every value it holds.
  pmsBrowse = windowOnce(pmsBrowse);                        // read before its window opens (page/onewindow.js)
  async function pmsBrowse(handle, kind, skip, into) {
    const r = await ask('/api/pms/objects?connection=' + encodeURIComponent(handle) + '&kind=' + encodeURIComponent(kind) + '&skip=' + (skip || 0));
    if (!r || !r.ok) return toast((r && r.error) || Tx('SayTheyCouldNotBeRead', "They could not be read"));
    const chips = (list, title) => list.length ? '<div class="pmschips">' + list.map(o => '<a class="pmschip" href="/@' + esc(o.handle) + '" data-glance="@' + esc(o.handle) + '">' + coverIcon(o.cover, 'cube') + esc(title ? o.title || o.name : o.name) + '</a>').join('') + '</div>' : '';
    const one = o => '<details class="pmso"><summary><b>' + esc(o.title || (o.intent ? '#' + o.intent : '@' + o.handle)) + '</b>' + (o.sub ? '<small>' + esc(o.sub) + '</small>' : '') + '</summary>'
      + (o.intent && o.text ? '<div class="pmswords">' + esc(o.text) + '</div>' : '') + '<dl>'
      + o.values.map(v => '<dt>' + coverIcon(v.cover, '') + esc(v.name) + '</dt><dd>' + esc(v.value) + '</dd>').join('') + '</dl>' + chips(o.chosen) + chips(o.tied, true)
      + (r.sets && !o.intent ? '<p class="pmsset"><button type="button" class="btn small" data-pmsset="' + esc(handle) + '" data-listing="' + esc(o.handle) + '" data-title="' + esc(o.title || '@' + o.handle) + '" data-kind="' + esc(kind) + '">' + pic('PMSChangePrices', 'chart-bar') + esc(W('PMSChangePrices')) + '</button></p>' : '')
      + (o.intent ? '<p class="hint">' + Hx('SayOnTheLedgerAsTheIntentItsWordsAreReadThereBy9fmu', "On the {ledger} as the {intent} {}: its words are read there by its readers alone, you among them.", '<a href="/' + esc(o.intent) + '">#' + esc(o.intent) + '</a>' + (o.under && o.under.length ? Hx('SayWhichNames0671', ", which names {}", (o.under.map(pmsAt).join(', '))) : '')) + '</p></details>'
        : '<p class="hint">' + Hx('SayOnTheLedgerAsWhatItIsCalledAndEveryValueAbov4wav', "On the {ledger} as {}: what it is called and every value above are {private values} there, shown here for you.", '<a href="/@' + esc(o.handle) + '">@' + esc(o.handle) + '</a>' + (o.under && o.under.length ? Hx('SayUnder5zep', ", under {}", listed(o.under.map(pmsAt))) : '')) + '</p></details>');
    const more = r.more ? '<button type="button" class="btn line small" data-pmsmore="' + esc(handle) + '" data-kind="' + esc(kind) + '" data-skip="' + ((skip || 0) + r.rows.length) + '">' + esc(W('SeeMore')) + '</button>' : '';
    if (into) { into.insertAdjacentHTML('beforebegin', r.rows.map(one).join('')); if (r.more) into.dataset.skip = (skip || 0) + r.rows.length; else into.remove(); return; }
    dialog(r.kind.name, coverIcon(r.kind.cover, 'cube'), '<p class="hint">' + icon('lock') + ' ' + Hx('SayBroughtInByNewestFirstReadByWhoeverMadeTheCo9t1n', "Brought in by @{}, newest first. Read by whoever made the {connection} and by the {members} of the {space} it imports for.", esc(handle)) + '</p><div class="pmsobjs">' + (r.rows.length ? r.rows.map(one).join('') + more : empty(Tx('SayNothingHere', "Nothing here"), Tx('SayThisConnectionHasBroughtInNoneOfThese30c9', "This {connection} has brought in none of these."))) + '</div>' + dlgEnd(''));
  }
  // Test Cases: Run Again checks every case afresh; Copy What Failed puts the cases that did not pass, each with what it
  // found, on the clipboard as plain text, for whoever will put them right.
  let tcFresh = false, tcKept = null;
  document.addEventListener('click', async e => {
    const again = e.target.closest('[data-tcagain]'), copy = e.target.closest('[data-tccopy]');
    if (again) { if (again.disabled) return; again.disabled = true; tcFresh = true; return render(); }
    if (copy && tcKept) {
      const lines = tcKept.groups.flatMap(g => g.cases.filter(c => !c.ok).map(c => '- ' + g.name + ' › ' + c.name + ' (@' + c.handle + '): ' + c.says));
      const text = SITE.name + ', ' + W('TestCases') + ', ' + new Date(tcKept.at).toISOString() + ': ' + Tx('SayOfDoNotPass5ool', "{} of {} do not pass", tcKept.failed, tcKept.total) + '\n' + lines.join('\n');
      try { await navigator.clipboard.writeText(text); toast(Tx('SayCopied', "Copied")); } catch (err) { toast(Tx('SayCopyingIsNotAllowedHere', "Copying is not allowed here")); }
    }
  });
  // Occupancy: the listings the member's pricing tools price, read from them as they stand, from the least booked over the
  // next 30 days. A tag narrows them (the pricing tool's or the PMS's), and so does Syncing Only. Each is shown beside its
  // entity on the ledger, with what the PMS and the pricing tool say of it. Nothing is written.
  let pmsOcc = { tag: '', syncing: true }, pmsOccAuto = false;      // what the window was last asked; whether /connectors?occupancy=… has opened it once on this visit
  const pmsPct = v => v === null || v === undefined ? '—' : (Math.round(v * 10) / 10) + '%';
  const pmsMoney = v => v === null || v === undefined ? '' : Number(v).toLocaleString();
  const pmsDay = d => d ? new Date(d.length === 10 ? d + 'T12:00:00Z' : d).toLocaleDateString([], { dateStyle: 'medium' }) : '';
  function pmsOccRow(x, i, r) {
    const f = k => (r.fields[k] || {}).name || k, yes = v => v === 'Yes' ? icon('check') : v === 'No' ? icon('xmark') : '';
    const occ = '<span class="pmsoccn' + (x.occupancy !== null && x.market !== null && x.occupancy < x.market ? ' low' : '') + '">' + esc(pmsPct(x.occupancy)) + '</span>'
      + '<small>' + Hx('SayMarket9ovb', "market {}", esc(pmsPct(x.market))) + (x.mpi !== null ? ' ' + Hx('SayMPI0lgf', "· MPI {}", (esc(String(x.mpi)))) : '') + ' · ' + Hx('SayNext7Days807a', "next 7 days {}", esc(pmsPct(x.occupancy7))) + (x.adjusted ? ' · ' + Hx('SayAdjusted1fn7', "adjusted") : '') + '</small>';
    const who = x.listing ? '<a href="/@' + esc(x.listing.handle) + '" data-glance="@' + esc(x.listing.handle) + '"><b>' + esc(x.listing.title || x.name || '@' + x.listing.handle) + '</b></a> <small>@' + esc(x.listing.handle) + '</small>'
      : '<b>' + esc(x.name || '—') + '</b> <small class="bad">' + Hx('SayNotOnTheLedgerNoPMSConnectionOfItsSpaceBroug6b05', "not on the {ledger}: no {PMS} {connection} of its {space} brought it in") + '</small>';
    const pms = x.listing && (x.listing.active || x.listing.listed) ? '<span>' + esc((r.fields.Active || {}).name || '') + ' ' + (yes(x.listing.active) || esc(x.listing.active || '—')) + ' · ' + esc((r.fields.Listed || {}).name || '') + ' ' + (yes(x.listing.listed) || esc(x.listing.listed || '—')) + '</span>' : '';
    const tool = '<span>' + esc(x.app) + ': ' + (x.syncing ? Hx('SaySyncing0wlz', "syncing") : '<b class="bad">' + Hx('SayNotSyncing9s7d', "not syncing") + '</b>') + (x.hidden ? ' · ' + Hx('SayHidden3ijj', "hidden") : '') + (x.pushedAt ? ' · ' + Hx('SayPricesSent113k', "prices sent {}", esc(pmsAgo(x.pushedAt))) : '') + '</span>';
    const prices = x.base !== null || x.min !== null || x.max !== null ? '<span>' + [[f('BasePrice'), x.base], [f('MinPrice'), x.min], [f('MaxPrice'), x.max], [f('RecommendedBasePrice'), x.recommended]].filter(p => p[1] !== null).map(p => esc(p[0]) + ' ' + esc(pmsMoney(p[1]))).join(' · ') + (x.currency ? ' ' + esc(x.currency) : '') + '</span>' : '';
    const booked = '<span>' + (x.lastBooked ? Hx('SayLastBooked13e2', "Last booked {}", esc(pmsDay(x.lastBooked))) : Hx('SayNoLastReservationGiven', "No last {reservation} given")) + (x.pickup7 !== null ? ' · ' + Hx('SayBookedInTheLast7Days717h', "{} booked in the last 7 days", n(x.pickup7)) : '') + (x.pickup30 !== null ? ' · ' + Hx('SayInTheLast304uom', "{} in the last 30", n(x.pickup30)) : '') + '</span>';
    const tags = [...x.tags.map(t => ({ t, from: x.app })), ...x.pmsTags.filter(t => !x.tags.some(u => u.toLowerCase() === t.toLowerCase())).map(t => ({ t, from: 'PMS' }))];
    return '<li class="pmsocc"><span class="pmsocci">' + (i + 1) + '</span><div class="pmsoccm">' + occ + '</div><div class="pmsoccb"><div>' + who + (x.listing && x.name && x.name !== x.listing.title ? ' <small>' + Hx('SayCallsIt9yv3', "{} calls it {}", esc(x.app), esc(x.name)) + '</small>' : '') + '</div>'
      + '<div class="pmsocct">' + [pms, tool, prices, booked].filter(Boolean).join('') + '</div>'
      + (tags.length ? '<div class="pmschips">' + tags.map(t => '<button type="button" class="pmschip" data-pmsocctag="' + esc(t.t) + '" title="' + esc(t.from) + '">' + icon('tag') + esc(t.t) + '</button>').join('') + '</div>' : '') + '</div></li>';
  }
  pmsOccOpen = windowOnce(pmsOccOpen);
  async function pmsOccOpen(want, fresh) {
    pmsOcc = { tag: String(want.tag || '').trim(), syncing: want.syncing !== false };
    const r = await ask('/api/pms/occupancy?tag=' + encodeURIComponent(pmsOcc.tag) + '&syncing=' + (pmsOcc.syncing ? '1' : '0') + (fresh ? '&fresh=1' : ''));
    if (!r || !r.ok) return toast((r && r.error) || Tx('SayHowBookedTheListingsAreCouldNotBeRead', "How booked the {listings} are could not be read"));
    const conns = r.connections.map(c => '<li>' + coverIcon(c.cover, 'link') + ' <a href="/@' + esc(c.handle) + '">@' + esc(c.handle) + '</a>: '
      + (c.error ? '<span class="bad">' + esc(c.error) + '</span>' : Hx('SayReadFromOfThemOnTheLedgerRead5jlp', "{} read from {}, {} of them on the {ledger}, read {}", n(c.read), esc(c.app), n(c.met), esc(pmsAgo(c.at))) + (c.adjusted ? ' · ' + Hx('SayItsAccountGivesAdjustedOccupancyWhichCountsB78cw', "its account gives adjusted occupancy, which counts blocked nights out") : '')) + '</li>').join('');
    const tagList = '<datalist id="pmsocctags">' + r.tags.map(t => '<option value="' + esc(t.name) + '">').join('') + '</datalist>';
    const none = pmsOcc.tag && !r.shown ? '<p class="hint">' + Hx('SayNoListingHasTheTagTheTagsTheyHave7519', "No {listing} has the tag {}{}. The tags they have:", '<b>' + esc(pmsOcc.tag) + '</b>', pmsOcc.syncing ? ' ' + Hx('SayAndIsSyncing55vh', "and is syncing") : '') + '</p><div class="pmschips">'
      + r.tags.slice(0, 60).map(t => '<button type="button" class="pmschip" data-pmsocctag="' + esc(t.name) + '">' + icon('tag') + esc(t.name) + ' <small>' + n(t.pricing + t.pms) + '</small></button>').join('') + '</div>' : '';
    dialog(W('PMSOccupancy'), pic('PMSOccupancy', 'chart-bar'), '<p class="hint">' + esc((word('PMSOccupancy') || {}).about || '') + '</p>'
      + '<div class="pmsoccq"><input class="field" type="search" name="tag" list="pmsocctags" value="' + esc(pmsOcc.tag) + '" placeholder="' + Hx('SayAnyTag', "Any tag") + '" aria-label="' + esc((r.fields.ListingTags || {}).name || Tx('SayTag', "Tag")) + '" autocomplete="off">' + tagList
      + '<label class="pmsoccs"><input type="checkbox" name="syncing"' + (pmsOcc.syncing ? ' checked' : '') + '> ' + Hx('SaySyncingOnly', "Syncing only") + '</label><button type="submit" class="btn small">' + Hx('SayShow', "Show") + '</button>'
      + '<button type="button" class="btn small line" data-pmsoccfresh title="' + Hx('SayAskEachPricingToolAgainNow', "Ask each pricing tool again now") + '">' + icon('redo') + '</button></div>'
      + '<ul class="pmsoccc">' + conns + '</ul>'
      + '<p class="pmsoccsum">' + Hx('SayOfListingsFromTheLeastBookedOverTheNext30Day7l3e', "{} of {} {listings}{}{}, from the least booked over the next 30 days.", '<b>' + n(r.shown) + '</b>', n(r.total), pmsOcc.tag ? ' ' + Hx('SayTagged1wrd', "tagged {}", '<b>' + esc(pmsOcc.tag) + '</b>') : '', pmsOcc.syncing ? ' ' + Hx('SayThatAreSyncing9i9v', "that are syncing") : '') + '</p>'
      + (none || (r.rows.length ? '<ol class="pmsoccl">' + r.rows.map((x, i) => pmsOccRow(x, i, r)).join('') + '</ol>' : ''))
      + '<p class="hint">' + icon('lock') + ' ' + Hx('SayReadFromThePricingToolsJustNowOrInTheLastTen0ipn', "Read from the pricing tools just now or in the last ten minutes, and written nowhere. {A listing}'s name and status open here for you from the {connection} that brought it in.") + '</p>' + dlgEnd(''), { pmsoccform: '1' });
  }
  document.addEventListener('submit', e => {
    const f = e.target; if (!f.matches('form[data-pmsoccform]')) return;
    e.preventDefault();
    pmsOccOpen({ tag: f.elements.tag.value, syncing: f.elements.syncing.checked });
  });
  document.addEventListener('click', e => {
    const open = e.target.closest('[data-pmsocc]'), tag = e.target.closest('[data-pmsocctag]'), fresh = e.target.closest('[data-pmsoccfresh]');
    if (open) { if (open.disabled) return; open.disabled = true; pmsOccOpen(pmsOcc).finally(() => { open.disabled = false; }); return; }
    if (tag) { e.preventDefault(); return pmsOccOpen({ tag: tag.dataset.pmsocctag, syncing: pmsOcc.syncing }); }
    if (fresh) { e.preventDefault(); const f = fresh.closest('form'); fresh.disabled = true; return pmsOccOpen({ tag: f ? f.elements.tag.value : pmsOcc.tag, syncing: f ? f.elements.syncing.checked : pmsOcc.syncing }, true); }
  });
  // A pricing tool's settings for one listing: asked for when the window opens, and changed in two steps. The first shows
  // what the tool holds right now; the second shows the change, old beside new, and only there, by an administrator, is
  // it sent. Then the tool is read again and the window says what it took.
  let pmsSet = null;                                          // the listing whose settings are open: { conn, listing, title, kind, set, typed, seen }
  const pmsSaid = v => /^\d{4}-\d\d-\d\dT\d\d:\d\d/.test(v) ? new Date(v).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' }) : v;
  const pmsSetHead = () => [W('PMSChangePrices') + ': ' + pmsSet.title, pic('PMSChangePrices', 'chart-bar')];
  // the changes an administrator approved for it before, as the ledger keeps them: who, when and what
  const pmsChanged = list => !list || !list.length ? '' : '<details class="pmsph"><summary>' + pic('PMSPriceChanges', 'list-check') + '<span>' + esc(W('PMSPriceChanges')) + '</span><b>' + n(list.length) + '</b></summary>'
    + list.map(c => '<div class="pmsphi"><small>' + (c.by && c.by.handle ? '<a class="u" href="/@' + esc(c.by.handle) + '" data-glance="@' + esc(c.by.handle) + '">@' + esc(c.by.handle) + '</a> · ' : '') + pmsAgo(c.at) + '</small>' + c.lines.map(l => '<p>' + esc(l) + '</p>').join('') + '</div>').join('') + '</details>';
  pmsSetOpen = windowOnce(pmsSetOpen);
  async function pmsSetOpen(conn, listing, title, kind, typed) {
    const r = await post('/api/pms/settings', { connection: conn, listing }).catch(() => null);
    if (!r || !r.ok) return toast((r && r.error) || Tx('SayItsSettingsCouldNotBeAskedFor', "Its settings could not be asked for"));
    pmsSet = { conn, listing, title, kind, typed: typed || {} };
    const was = h => (typed && typed[h.key] !== undefined ? typed[h.key] : h.value);
    const field = (h, i) => h.sets === 'flag'
      ? fl('pmsp' + i, h.name, '<select class="field" id="pmsp' + i + '" name="' + esc(h.key) + '" data-was="' + esc(h.value) + '">' + (h.value ? '' : '<option value=""></option>') + ['Yes', 'No'].map(o => '<option' + (was(h) === o ? ' selected' : '') + '>' + o + '</option>').join('') + '</select>')
      : fl('pmsp' + i, h.name, '<input class="field" id="pmsp' + i + '" name="' + esc(h.key) + '" inputmode="decimal" autocomplete="off" maxlength="12" value="' + esc(was(h)) + '" data-was="' + esc(h.value) + '">');
    const rest = r.holds.filter(h => !h.sets && h.value);
    dialog(...pmsSetHead(), '<p class="hint">' + Hx('SayThisIsWhatHoldsForThisListingRightNowChangeW43iz', "This is what {} holds for this {listing} right now. Change what you want, then review it. Nothing is sent until {an administrator} confirms the change.", esc(r.app)) + '</p>'
      + r.holds.filter(h => h.sets).map(field).join('')
      + (rest.length ? '<dl class="pmspdl">' + rest.map(h => '<dt>' + coverIcon(h.cover, '') + esc(h.name) + '</dt><dd>' + esc(pmsSaid(h.value)) + '</dd>').join('') + '</dl>' : '')
      + pmsChanged(r.changes) + dlgEnd(Tx('SayReviewTheChange', "Review the change")), { pmssetform: conn });
  }
  // the change, old beside new: nothing has been sent, and only an administrator is offered the button that sends it
  function pmsSetReview(r) {
    pmsSet.seen = Object.fromEntries(r.review.map(c => [c.key, c.from]));
    dialog(...pmsSetHead(), '<p class="hint">' + Hx('SayThisIsTheChangeAsItWouldBeSentToNothingHasBe9css', "This is the change as it would be sent to {}. Nothing has been sent.", esc(r.app)) + '</p>'
      + '<table class="pmspt"><thead><tr><td></td><th>' + esc(menuSay('ChangeColumns', 'now')) + '</th><th>' + esc(menuSay('ChangeColumns', 'after')) + '</th></tr></thead><tbody>' + r.review.map(c => '<tr><th>' + coverIcon(c.cover, '') + esc(c.name) + '</th><td>' + esc(c.from || '—') + '</td><td><b>' + esc(c.to) + '</b></td></tr>').join('') + '</tbody></table>'
      + (r.may ? '<p class="hint">' + icon('arrow-right') + ' ' + Hx('SaySendingItChangesItselfForThisListingAtOnceMe611w', "Sending it changes {} itself, for this {listing}, at once. {Mench} then reads the {listing} again, and the {ledger} takes what {} holds.", esc(r.app), esc(r.app)) + '</p>'
        : '<p class="hint">' + icon('lock') + ' ' + Hx('SayOnlyAnAdministratorSendsAChangeAskOneToOpenT1m76', "Only {an administrator} sends a change. Ask one to open this {listing} here and confirm it.") + '</p>')
      + '<p class="err" role="alert" hidden></p><div class="dlgbtns"><button type="button" class="btn line" data-pmssetback>' + Hx('SayChangeIt', "Change it") + '</button>' + (r.may ? '<button type="button" class="btn" data-pmssetsend>' + Hx('SaySendTo0w8o', "Send to {}", esc(r.app)) + '</button>' : '') + '</div>', {});
  }
  // what the tool took, read back from it, and what it did not
  function pmsSetSent(r) {
    const p = pmsSet;
    dialog(...pmsSetHead(), (r.took.length ? '<p class="pmsrun">' + icon('check') + '<span>' + Hx('SayTookTheChangeAndTheLedgerHoldsItNow9gje', "{} took the change, and the {ledger} holds it now.", esc(r.app)) + '</span></p><ul class="pmspl">' + r.took.map(c => '<li>' + esc(c.name) + ': ' + esc(c.from || '—') + ' → <b>' + esc(c.to) + '</b></li>').join('') + '</ul>' : '')
      + (r.kept.length ? '<p class="pmsrun bad">' + icon('circle-xmark') + '<span>' + (r.unread ? Hx('SayItWasSentButCouldNotBeReadAfterwardsPressUpd3r3b', "It was sent, but {} could not be read afterwards. Press {[Update]} on the {connection} to bring in what it holds.", esc(r.app)) : Hx('SayDidNotTakeThis835n', "{} did not take this:", esc(r.app))) + '</span></p><ul class="pmspl">'
        + r.kept.map(c => r.unread ? '<li>' + Hx('SayWasAskedFor339f', "{}: {} was asked for", esc(c.name), esc(c.to)) + '</li>' : '<li>' + Hx('SayWasAskedForAndItHolds5w8d', "{}: {} was asked for, and it holds {}", esc(c.name), esc(c.to), (esc(c.holds || '—'))) + '</li>').join('') + '</ul>' : '')
      + (r.errors && r.errors.length ? '<p class="hint">' + Hx('SaySaid29zt', "{} said: {}", esc(r.app), (esc(r.errors.join(' · ')))) + '</p>' : '') + pmsChanged(r.changes)
      + '<div class="dlgbtns"><button type="button" class="btn line" data-pmsbrowse="' + esc(p.conn) + '" data-kind="' + esc(p.kind) + '">' + Hx('SayBackToTheListings', "Back to the {listings}") + '</button></div>', {});
  }
  document.addEventListener('submit', async e => {
    const f = e.target; if (!f.matches('form[data-pmssetform]') || !pmsSet) return;
    e.preventDefault();
    const go = f.querySelector('button[type=submit]'); if (go.disabled) return;
    const set = {}, typed = {};
    for (const i of f.querySelectorAll('[data-was]')) { const v = i.value.trim(); typed[i.name] = v; if (v !== i.dataset.was) set[i.name] = v; }
    if (!Object.keys(set).length) return sayIn(f, Tx('SayNothingIsChangedYet', "Nothing is changed yet"));
    if (Object.values(set).some(v => !v)) return sayIn(f, Tx('SayAPriceCannotBeLeftEmpty', "A price cannot be left empty"));
    sayIn(f, ''); go.disabled = true;
    const r = await post('/api/pms/settings', { connection: pmsSet.conn, listing: pmsSet.listing, set }).catch(() => null);
    go.disabled = false;
    if (!r || !r.ok) return sayIn(f, (r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"));
    if (!r.review.length) return sayIn(f, Tx('SayNothingWouldChangeItAlreadyHoldsThis6v6z', "Nothing would change: it already holds this"));
    pmsSet.set = set; pmsSet.typed = typed;
    pmsSetReview(r);
  });
  document.addEventListener('click', async e => {
    const open = e.target.closest('[data-pmsset]'), back = e.target.closest('[data-pmssetback]'), send = e.target.closest('[data-pmssetsend]');
    if (open) { if (open.disabled) return; open.disabled = true; await pmsSetOpen(open.dataset.pmsset, open.dataset.listing, open.dataset.title, open.dataset.kind); open.disabled = false; return; }
    if (back && pmsSet) return pmsSetOpen(pmsSet.conn, pmsSet.listing, pmsSet.title, pmsSet.kind, pmsSet.typed);
    if (send && pmsSet) {
      if (send.disabled) return; send.disabled = true;
      const f = send.closest('form'), p = pmsSet, r = await post('/api/pms/settings', { connection: p.conn, listing: p.listing, set: p.set, seen: p.seen, confirmed: true }).catch(() => null);
      if (!r || !r.ok) { send.disabled = false; return sayIn(f, (r && r.error) || Tx('SayThatDidNotReachTheServerOpenThisListingAgain0y3h', "That did not reach the server. Open this {listing} again to see what it holds now")); }
      pmsSetSent(r);
    }
  });
  // The company a connection imports for: searched by name among the entities of the ledger, and one chosen. The ones the
  // member belongs to come first; an administrator may choose any other and is placed under it; anyone else may not.
  const pmsCompanyField = () => '<div class="pmsco" data-pmsco><span class="pmscolabel">' + esc(W('PMSCompanyOf')) + '</span><input type="hidden" name="company" data-pmscoval>'
    + '<div class="pmscochosen" data-pmscochosen hidden></div>'
    + '<input class="field" type="search" data-pmscoq placeholder="' + Hx('SaySearchForTheSpaceByItsName', "Search for the {space} by its name") + '" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="' + Hx('SaySearchForTheSpaceByItsName', "Search for the {space} by its name") + '">'
    + '<div class="pmscol" data-pmscolist aria-live="polite"></div><small>' + Hx('SayWhatThisConnectionBringsInIsReadByTheMembers5h9u', "What this {connection} brings in is read by the {members} of this {space} too. Choose Personal to keep it to yourself.") + '</small></div>';
  /* The spaces a connection belongs to: one or more of those its maker opens, or none, which is theirs alone. A box for each, in
     the tree they stand in, with how many people would read what the connection brings in: the space's own and those of the spaces
     above it (spaces.js). In many spaces, a field finds one, and the ones ticked are said over the list, where a press takes one
     out. The home site's space stands for the whole platform, and says so. */
  let pmsSpaceList = [];
  const pmsSpacesField = () => '<fieldset class="pmssp" data-pmssp><legend>' + esc(W('Workspaces')) + '</legend><div class="pmsspl" data-pmssplist><span class="dim">' + Hx('SayReadingYours3907', "Reading yours…") + '</span></div><small data-pmsspsay aria-live="polite"></small></fieldset>';
  // `now`: the spaces a connection belongs to already, ticked; one its maker is no longer in is listed too, so it can be taken out of it
  async function pmsSpacesFill(now = []) {
    const at = document.querySelector('#dlg [data-pmssplist]'); if (!at) return;
    const r = await get('/api/spaces?reads=1').catch(() => null), on = new Set(now.map(t => t.handle.toLowerCase())), list = r && r.ok ? r.list.filter(w => !w.shut && !w.archived) : null;
    if (list) for (const t of now) if (!list.some(w => w.handle.toLowerCase() === t.handle.toLowerCase())) list.push(t);
    if (!document.body.contains(at)) return;
    pmsSpaceList = list || []; reachHeld.clear();
    const say = Tx('SaySearchYourSpaces5g6f', "Search your {} {spaces}", n(pmsSpaceList.length));
    at.innerHTML = !list ? '<span class="dim">' + Hx('SayTheyCouldNotBeReadTheConnectionWillBeYoursAl9aq4', "They could not be read. The {connection} will be yours alone.") + '</span>'
      : !list.length ? '<span class="dim">' + Hx('SayYouBelongToNoneYetSoTheConnectionWillBeYours92lu', "You belong to none yet, so the {connection} will be yours alone.") + '</span>'
      : list.map(w => '<label class="pmsspi" style="--l:' + (w.depth || 0) + '" data-find="' + esc(spaceWords(w.name + ' ' + w.handle)) + '"><input type="checkbox" name="space" value="' + esc(w.handle) + '"' + (on.has(w.handle.toLowerCase()) ? ' checked' : '') + '>' + (coverIcon(w.cover, '') || avatar({ cover: w.cover, name: w.name })) + '<b>' + esc(w.name) + '</b>'
        + (w.under ? '<small class="pmsspup">' + esc(whoWay(w, list)) + '</small>' : '') + (w.everywhere ? '<small class="pmsspall">' + icon('globe') + ' ' + Hx('SayTheWholePlatformUsesIt3rqu', "the whole platform uses it") + '</small>' : '')
        + (w.reach ? '<small class="wcnt">' + icon('user') + n(w.reach.in + w.reach.above) + '</small>' : '') + '</label>').join('') + '<span class="dim" data-pmsspnone hidden></span>';
    if (pmsSpaceList.length > SPACEMANY) at.insertAdjacentHTML('beforebegin', '<div class="wfind">' + icon('search') + '<input type="search" data-pmsspq autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="search" placeholder="' + esc(say) + '" aria-label="' + esc(say) + '"></div><div class="pmschips" data-pmsspon></div>');
    pmsSpacesOn();
  }
  // what the boxes say now: the ones ticked, over a long list, and who would read what the connection brings in
  function pmsSpacesOn() {
    const f = document.querySelector('#dlg [data-pmssp]'); if (!f) return;
    const ps = [...f.querySelectorAll('input[name=space]:checked')].map(i => pmsSpaceList.find(w => w.handle === i.value)).filter(Boolean), box = f.querySelector('[data-pmsspon]'), all = reachFor(ps, true, pmsSpacesOn), r = all && { ...all, n: all.n - all.site, site: 0 };      // (a site administrator reads a connection as anyone does: by a space they open)
    if (box) box.innerHTML = ps.map(w => '<button type="button" class="pmschip" data-pmsspoff="' + esc(w.handle) + '" title="' + Hx('SayTakeOut', "Take out") + '">' + (coverIcon(w.cover, '') || avatar({ cover: w.cover, name: w.name })) + esc(w.name) + icon('times') + '</button>').join('');
    f.querySelector('[data-pmsspsay]').textContent = !ps.length ? Tx('SayOnlyYouReadWhatItBringsInTickASpaceAndItsPeo2roo', "Only you read what it brings in. Tick {a space}, and its people do too, with those of the {spaces} above it.")
      : !r ? '' : r.n < 2 ? Tx('SayOnlyYouReadWhatItBringsIn', "Only you read what it brings in") : r.n === r.in ? Tx('SayPeopleReadWhatItBringsIn9m09', "{} people read what it brings in", n(r.n)) : Tx('SayPeopleReadWhatItBringsIn9de8', "{} people read what it brings in: {}", n(r.n), reachParts(r, ps.length === 1 ? ps[0].name : ''));
  }
  document.addEventListener('change', e => { if (e.target.matches && e.target.matches('#dlg [data-pmssp] input[name=space]')) pmsSpacesOn(); });
  document.addEventListener('click', e => { const b = e.target.closest('#dlg [data-pmsspoff]'), i = b && [...b.closest('[data-pmssp]').querySelectorAll('input[name=space]')].find(x => x.value === b.dataset.pmsspoff); if (i) i.click(); });
  // the field over a long list: every space that holds what is typed, at any level, each with the spaces it is under; Enter ticks the first
  document.addEventListener('input', e => {
    if (!e.target.matches || !e.target.matches('#dlg [data-pmsspq]')) return;
    const at = e.target.closest('[data-pmssp]').querySelector('[data-pmssplist]'), words = spaceWords(e.target.value).split(/\s+/).filter(Boolean), none = at.querySelector('[data-pmsspnone]'); let left = 0;
    at.classList.toggle('finding', words.length > 0);
    for (const l of at.querySelectorAll('.pmsspi')) { l.hidden = !words.every(w => l.dataset.find.includes(w)); if (!l.hidden) left++; }
    none.hidden = left > 0; none.textContent = left ? '' : Tx('SayNoSpaceOfYoursIsNamedLike493l', "No {space} of yours is named like “{}”.", e.target.value.trim());
  });
  document.addEventListener('keydown', e => { if (e.key !== 'Enter' || !e.target.matches || !e.target.matches('#dlg [data-pmsspq]')) return; e.preventDefault(); const first = e.target.value.trim() && e.target.closest('[data-pmssp]').querySelector('.pmsspi:not([hidden]) input'); if (first) first.click(); });
  // The spaces of a connection made before, chosen again from its row: the same boxes, with the ones it belongs to ticked
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-pmsspaces]'); if (!b) return;
    const c = pmsSeen && pmsSeen.connections.find(x => x.handle === b.dataset.pmsspaces); if (!c) return;
    dialog(c.name, coverIcon(c.cover, 'link'), pmsSpacesField() + dlgEnd(W('Save')), { pmsspacesform: c.handle });
    const go = document.querySelector('#dlg form[data-pmsspacesform] button[type=submit]'); if (go) go.disabled = true;      // nothing is saved before the boxes say what is so
    pmsSpacesFill(c.spaces || []).then(() => { if (go && document.querySelector('#dlg form[data-pmsspacesform] input[name=space]')) go.disabled = false; });
  });
  document.addEventListener('submit', async e => {
    const f = e.target; if (!f.matches || !f.matches('form[data-pmsspacesform]')) return;
    e.preventDefault();
    const go = f.querySelector('button[type=submit]'); if (go.disabled) return;
    const handle = f.dataset.pmsspacesform, c = pmsSeen && pmsSeen.connections.find(x => x.handle === handle), name = c ? c.name : handle, was = ((c && c.spaces) || []).map(t => t.handle), spaces = [...f.querySelectorAll('input[name="space"]:checked')].map(i => i.value), called = spaces.map(h => (pmsSpaceList.find(w => w.handle === h) || { name: h }).name);
    const send = (to, more) => post('/api/spaces', { do: 'place', connection: handle, spaces: to, ...more }).catch(() => null);
    sayIn(f, ''); go.disabled = true;
    let r = await send(spaces);
    if (r && r.leaves && r.leaves.length) {      // a space it leaves is asked about before anything is written: who can no longer read it, and what else stops
      const from = r.leaves.map(t => t.name).join(', '), left = r.lost - r.names.length;
      const who = whoList([...r.names, ...(!left ? [] : !r.names.length ? [left === 1 ? Tx('Say1Person17jk', "1 person") : Tx('SayPeople4zq0', "{} people", n(left))] : [left === 1 ? Tx('Say1Other8u7v', "1 other") : Tx('SayOthers21qn', "{} others", n(left))])]);
      if (!(await sure(Tx('SayTakeOutOf6zo0', "Take {} out of {}?", name, from), Tx('SayTakeItOut', "Take it out"), [r.lost ? Tx('SayCanNoLongerReadWhatItBringsIn6ikf', "{} can no longer read what it brings in.", who) : Tx('SayWhoeverReadsWhatItBringsInStillWill1c6c', "Whoever reads what it brings in still will."), r.platform ? Tx('SayEverySiteUsesItNowThatStops8he9', "Every {site} uses it now. That stops.") : '', Tx('SayWhatItBroughtInStaysOnTheLedger15zg', "What it brought in stays on the {ledger}.")].filter(Boolean).join(' ')))) { go.disabled = false; return; }
      r = await send(spaces, { confirmed: true });
    }
    go.disabled = false;
    if (!r || !r.ok) return sayIn(f, (r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"));
    $('dlg').close(); render(); if (r.already) return;
    toast((spaces.length ? Tx('SayBelongsTo6se6', "{} belongs to {}", name, whoList(called)) : Tx('SayIsYoursAlone63q3', "{} is yours alone", name)) + (r.gained ? '. ' + (r.gained === 1 ? Tx('Say1MorePersonReadsWhatItBringsIn67hb', "1 more person reads what it brings in") : Tx('SayMorePeopleReadWhatItBringsIn4q9e', "{} more people read what it brings in", n(r.gained))) : ''),
      async () => { const back = await send(was, { confirmed: true }); toast(back && back.ok ? Tx('SayIsAsItWas7dfy', "{} is as it was", name) : (back && back.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again")); render(); }, Tx('SayUndo', "Undo"));
  });
  let pmsCoAsked = 0;
  async function pmsCompanySearch(box) {
    const input = box.querySelector('[data-pmscoq]'), list = box.querySelector('[data-pmscolist]'), asked = ++pmsCoAsked;
    const r = await get('/api/pms/companies?q=' + encodeURIComponent(input.value.trim())).catch(() => null);
    if (asked !== pmsCoAsked || !list.isConnected) return;      // a later search has been asked since
    if (!r || !r.ok) { list.innerHTML = '<p class="hint">' + esc((r && r.error) || Tx('SayTheSpacesCouldNotBeRead', "The {spaces} could not be read")) + '</p>'; return; }
    list.innerHTML = r.companies.length ? r.companies.map(c => '<button type="button" class="pmscoi" data-pmscopick="' + esc(c.handle) + '" data-name="' + esc(c.name) + '" data-cover="' + esc(c.cover) + '" data-belongs="' + (c.belongs ? '1' : '') + '"' + (c.can ? '' : ' disabled') + '>'
        + '<span class="pmscoic">' + (coverIcon(c.cover, '') || avatar({ cover: c.cover, name: c.name })) + '</span><span><b>' + esc(c.name) + '</b> <small>@' + esc(c.handle) + '</small><small>' + (c.belongs ? Hx('SayYouBelongToIt', "You belong to it") : c.can ? Hx('SayYouAreNotUnderItYetChoosingItPlacesYouThere088v', "You are not under it yet: choosing it places you there") : Hx('SayYouDoNotBelongToItAnAdministratorPlacesYouUn7trb', "You do not belong to it: {an administrator} places you under it first")) + '</small></span></button>').join('')
      : '<p class="hint">' + (r.typed ? Hx('SayNoSpaceIsCalledThatMakeOneInSpacesOrChoosePe0x60', "No {space} is called that. Make one in {Spaces}, or choose Personal.") : Hx('SayTypeTheNameOfTheSpaceTheOnesYouBelongToAreOf9mwu', "Type the name of the {space}. The ones you belong to are offered first.")) + '</p>';
  }
  document.addEventListener('input', e => {
    const input = e.target.closest && e.target.closest('[data-pmscoq]'); if (!input) return;
    clearTimeout(input._t); input._t = setTimeout(() => pmsCompanySearch(input.closest('[data-pmsco]')), 220);
  });
  document.addEventListener('focusin', e => { const input = e.target.closest && e.target.closest('[data-pmscoq]'); if (input && !input.closest('[data-pmsco]').querySelector('[data-pmscolist]').innerHTML) pmsCompanySearch(input.closest('[data-pmsco]')); });
  document.addEventListener('click', e => {
    const pick = e.target.closest('[data-pmscopick]'), clear = e.target.closest('[data-pmscoclear]'), box = (pick || clear) && (pick || clear).closest('[data-pmsco]');
    if (!box) return;
    const chosen = box.querySelector('[data-pmscochosen]'), input = box.querySelector('[data-pmscoq]'), list = box.querySelector('[data-pmscolist]'), val = box.querySelector('[data-pmscoval]');
    if (clear) { val.value = ''; chosen.hidden = true; chosen.innerHTML = ''; input.hidden = false; list.hidden = false; input.focus(); return; }
    if (pick.disabled) return;
    val.value = pick.dataset.pmscopick;
    chosen.innerHTML = '<span class="pmschip">' + (coverIcon(pick.dataset.cover, '') || avatar({ cover: pick.dataset.cover, name: pick.dataset.name })) + '<b>' + esc(pick.dataset.name) + '</b>@' + esc(pick.dataset.pmscopick) + '</span> <button type="button" class="u" data-pmscoclear>' + Hx('SayChange', "Change") + '</button>'
      + (pick.dataset.belongs ? '' : '<small>' + Hx('SayYouAreNotUnderYetSavingPlacesYouUnderItAsAnA89yb', "You are not under @{} yet. Saving places you under it, as {an administrator} may.", esc(pick.dataset.pmscopick)) + '</small>');
    chosen.hidden = false; input.hidden = true; list.hidden = true;
    const form = box.closest('form'); if (form) sayIn(form, '');      // what was missing is there now
  });
  // Choose the company of a connection made before one was asked for.
  // Before a preview: everything the PMS offers, each ticked, with all or none in one press. Only what stays ticked is
  // previewed, and then imported. The account itself is not listed: it is always brought in.
  function pmsChoose(handle) {
    const c = ((pmsSeen && pmsSeen.connections) || []).find(x => x.handle.toLowerCase() === String(handle).toLowerCase()), p = c && c.pms ? ((pmsSeen.pmss || []).find(x => x.handle === c.pms.handle) || {}) : {}, kinds = p.kinds || [];
    if (kinds.length < 2) return pmsPreview(handle, null);      // nothing to choose between: a pricing tool is read for its listings alone
    dialog(W('PMSPreview') + ': ' + (c.name || handle), pic('PMSPreview', 'eye'), '<p class="hint">' + Hx('SayTickWhatToPreviewAndImportFromItsAccountDeta1upe', "Tick what to preview and import from {}. Its account details are always brought in.", esc(c.pms.name)) + '</p>'
      + '<p class="pmspickall"><button type="button" class="btn line small" data-pmsall="1">' + Hx('SaySelectAll', "Select all") + '</button><button type="button" class="btn line small" data-pmsall="0">' + Hx('SayNone', "None") + '</button><span class="dim" data-pmscount></span></p>'
      + '<div class="pmspick">' + kinds.map(k => '<label class="pmspk"><input type="checkbox" name="kind" value="' + esc(k.handle) + '" checked>' + coverIcon(k.cover, 'cube') + '<span><b>' + esc(k.name) + '</b>' + (k.about ? '<small>' + esc(k.about) + '</small>' : '') + '</span></label>').join('') + '</div>'
      + dlgEnd(W('PMSPreview')), { pmspick: handle });
    pmsChosen($('dlg').querySelector('form'));
  }
  const pmsChosen = f => { const all = f.querySelectorAll('input[name=kind]'), on = f.querySelectorAll('input[name=kind]:checked').length, out = f.querySelector('[data-pmscount]'); if (out) out.textContent = Tx('SayOfChosen4zi0', "{} of {} chosen", on, all.length); if (on) sayIn(f, ''); };
  async function pmsPreview(handle, kinds) {
    const r = await post('/api/pms/preview', kinds ? { connection: handle, kinds } : { connection: handle }).catch(() => null);
    if (!r || !r.ok) return (r && r.error) || Tx('SayThePreviewDidNotStart', "The preview did not start");
    pmsOff.delete(String(handle).toLowerCase());                 // a new preview starts with everything it reads ticked
    pmsOpenUp(handle); pmsSay(handle, r.run);                    // a preview opens what stands under the connection's line
    const box = pmsBox(handle); if (box) box.innerHTML = pmsRunLine(r.run, handle);
    pmsReport(handle);
    return '';
  }
  document.addEventListener('change', e => { const i = e.target; if (i.matches && i.matches('form[data-pmspick] input[name=kind]')) pmsChosen(i.closest('form')); });
  document.addEventListener('submit', async e => {
    const f = e.target; if (!f.matches('form[data-pmspick]')) return;
    e.preventDefault();
    const go = f.querySelector('button[type=submit]'); if (go.disabled) return;
    const kinds = [...f.querySelectorAll('input[name=kind]:checked')].map(i => i.value);
    if (!kinds.length) return sayIn(f, Tx('SayTickAtLeastOneThingToPreview', "Tick at least one thing to preview"));
    go.disabled = true;
    const bad = await pmsPreview(f.dataset.pmspick, kinds);
    go.disabled = false;
    if (bad) return sayIn(f, bad);
    $('dlg').close();
  });
  function pmsCompanyOpen(handle, name) {
    dialog(W('PMSCompanyOf') + ': ' + name, coverIcon((word('PMSCompanyOf') || {}).cover, 'user'), '<p class="hint">' + esc((word('PMSCompanyOf') || {}).about || '') + '</p>' + pmsCompanyField() + dlgEnd(W('PMSCompanyOf')), { pmscoform: handle });
    const q = document.querySelector('#dlg [data-pmscoq]'); if (q) q.focus();
  }
  document.addEventListener('submit', async e => {
    const f = e.target; if (!f.matches('form[data-pmscoform]')) return;
    e.preventDefault();
    const go = f.querySelector('button[type=submit]'); if (go.disabled) return;
    if (!f.company.value) return sayIn(f, Tx('SaySearchForTheSpaceAndChooseIt', "Search for the {space} and choose it"));
    sayIn(f, ''); go.disabled = true;
    const r = await post('/api/pms/company', { connection: f.dataset.pmscoform, company: f.company.value }).catch(() => null);
    if (!r || !r.ok) { sayIn(f, (r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again")); go.disabled = false; return; }
    $('dlg').close(); toast(Tx('SayImportsFor0flz', "@{} imports for @{}", f.dataset.pmscoform, r.company.handle)); render();
  });
  // AI Usage, a range of the member's own: the custom choice opens two dates, and showing them puts them in the address,
  // where the page reads its range from
  document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('[data-ucustom]'); if (!b) return;
    const f = document.querySelector('form[data-udates]'); if (!f) return;
    f.hidden = !f.hidden; b.setAttribute('aria-expanded', String(!f.hidden));
    if (!f.hidden) f.querySelector('input').focus();
  });
  document.addEventListener('submit', e => {
    const f = e.target; if (!f.matches || !f.matches('form[data-udates]')) return;
    e.preventDefault();
    const from = f.from.value, to = f.to.value;
    if (!from || !to) return toast(Tx('SayChooseBothDates', "Choose both dates"));
    if (from > to) return toast(Tx('SayTheFirstDateComesBeforeTheSecond', "The first date comes before the second"));
    go(urlOf('usage') + '?from=' + from + '&to=' + to, true);
  });
  // The shelf of connectors: every connector the ledger lists, of every group, drawn as the apps are. The filter opens
  // on All Connectors and narrows to a group; the box finds one by its name; 24 show at a time, with the next page a
  // press away. The pointer on one fades it under a plus: pressing it opens its window to add a connection. The ones
  // Mench reads from today come first, then by name.
  const CN_PAGE = 24;
  let cnAll = [], cnGroups = [], cnQ = '', cnG = '', cnP = 0;
  function cnSet(r, ag, aiG) {
    const by = new Map(), groups = [];
    const put = (g, it) => { const had = by.get(it.key); if (had) { if (g && !had.groups.includes(g.handle)) had.groups.push(g.handle); return; } by.set(it.key, { ...it, groups: g ? [g.handle] : [], find: (it.name + ' ' + it.handle + (g ? ' ' + g.name : '')).toLowerCase() }); };
    const ai = g => { for (const a of (ag ? ag.agents : [])) put(g, { key: 'a:' + a.handle, handle: a.handle, name: a.name, cover: a.cover, ai: true, connectable: !!a.key.can, rank: a.key.can ? 0 : 2, about: '' }); };
    for (const g of (r && r.groups) || []) {
      if (g.born === 'aimodels') { if (ag) { groups.push(g); ai(g); } continue; }
      groups.push(g);
      for (const h of g.apps) { const p = r.pmss.find(x => x.handle === h); if (p) put(g, { key: 'p:' + p.handle, handle: p.handle, name: p.name, cover: p.cover, ai: false, connectable: !!p.connectable, rank: p.reads ? 0 : p.connectable ? 1 : 2, about: p.about || '' }); }
    }
    if (ag && !groups.some(g => g.born === 'aimodels')) { groups.unshift(aiG); ai(aiG); }
    for (const p of (r && r.pmss) || []) put(null, { key: 'p:' + p.handle, handle: p.handle, name: p.name, cover: p.cover, ai: false, connectable: !!p.connectable, rank: p.reads ? 0 : p.connectable ? 1 : 2, about: p.about || '' });      // one no group lists
    cnAll = [...by.values()].sort((x, y) => x.rank - y.rank || x.name.localeCompare(y.name, undefined, { sensitivity: 'base' }));
    cnGroups = groups.map(g => ({ handle: g.handle, name: g.name, n: cnAll.filter(x => x.groups.includes(g.handle)).length })).filter(g => g.n);
    if (cnG && !cnGroups.some(g => g.handle === cnG)) cnG = '';
  }
  const cnBar = () => '<div class="cnbar">'
    + (cnGroups.length > 1 ? '<label class="cnpick">' + icon('link') + '<select id="cng" aria-label="' + Hx('SayShowWhichConnectors', "Show which {connectors}") + '"><option value="">' + Hx('SayAllConnectors44cw', "All {Connectors}") + ' (' + n(cnAll.length) + ')</option>' + cnGroups.map(g => '<option value="' + esc(g.handle) + '"' + (g.handle === cnG ? ' selected' : '') + '>' + esc(g.name) + ' (' + n(g.n) + ')</option>').join('') + '</select>' + icon('chevron-down') + '</label>' : '')
    + '<label class="appqin cnqin">' + pic('Search', 'search') + '<input id="cnq" type="search" placeholder="' + Hx('SaySearchConnectors', "Search {connectors}") + '" aria-label="' + Hx('SaySearchConnectors', "Search {connectors}") + '" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="search"></label></div>';
  function cnShelf() {
    const words = cnQ.toLowerCase().trim().split(/\s+/).filter(Boolean);
    const hits = cnAll.filter(x => (!cnG || x.groups.includes(cnG)) && words.every(w => x.find.includes(w)));
    const pages = Math.max(1, Math.ceil(hits.length / CN_PAGE)); cnP = Math.min(Math.max(0, cnP), pages - 1);
    const add = Tx('SayAddConnection076m', "Add {Connection}"), ask = Tx('SayRequestConnection4jej', "Request {Connection}"), not = Tx('SayCannotBeConnectedYet', "Cannot be connected yet");
    const say = x => (!x.connectable ? not : x.ai || x.rank === 0 ? add : ask) + ': ' + x.name;      // (rank 0: Mench reads from it today)
    const tile = x => '<button type="button" class="app cnt' + (x.connectable ? '' : ' off') + '" ' + (!x.connectable ? 'data-pmswait' : x.ai ? 'data-aiopen' : 'data-pmsopen') + '="' + esc(x.handle) + '" title="' + esc(say(x)) + '" aria-label="' + esc(say(x)) + '">'
      + '<span class="appic">' + (coverIcon(x.cover, '') || avatar({ cover: x.cover, name: x.name })) + (x.connectable ? '<span class="cnplus" aria-hidden="true">' + icon('plus') + '</span>' : '') + '</span><b>' + esc(x.name) + '</b></button>';
    if (!hits.length) return '<p class="appnone dim cnnone">' + Hx('SayNoConnectorIsCalledThat3b99', "No {connector} is called that.") + '</p>';
    return '<div class="shelf cnshelf">' + hits.slice(cnP * CN_PAGE, (cnP + 1) * CN_PAGE).map(tile).join('') + '</div>'
      + (pages > 1 ? '<nav class="cnpages" aria-label="' + Hx('SayPagesOfConnectors', "Pages of {connectors}") + '"><button type="button" class="btn small line" data-cnpage="-1"' + (cnP ? '' : ' disabled') + '>' + icon('chevron-left') + '<span>' + Hx('SayPrevious', "Previous") + '</span></button>'
        + '<span class="dim" aria-live="polite">' + Hx('SayPageOf3lh9', "Page {} of {}", n(cnP + 1), n(pages)) + ' · ' + n(hits.length) + '</span>'
        + '<button type="button" class="btn small line" data-cnpage="1"' + (cnP < pages - 1 ? '' : ' disabled') + '><span>' + Hx('SayNext', "Next") + '</span>' + icon('chevron-right') + '</button></nav>' : '');
  }
  const cnDraw = () => { const at = $('cnshelf'); if (at) at.innerHTML = cnShelf(); };
  // The group a connector belongs to (the first that lists it), by its key on the shelf; '' for one no group lists.
  const cnGroupOf = key => { const it = cnAll.find(x => x.key === key); return (it && it.groups[0]) || ''; };
  // Rows of connections, group by group in the filter's order; one whose connector no group lists comes last, under "Other".
  // A group's name is grey text; where the filter is on the page it is a button that sets the filter to that group.
  function cnByGroup(rows) {
    const by = new Map(cnGroups.map(g => [g.handle, []])), rest = [], pick = cnGroups.length > 1;
    for (const x of rows) (by.get(x.group) || rest).push(x);
    const part = (handle, name, of) => !of.length ? '' : '<section class="cnxg">'
      + (handle && pick ? '<button type="button" class="cnxgh" data-cngo="' + esc(handle) + '" title="' + Hx('SayShowTheAbove26gd', "Show the {} above", esc(name)) + '">' + esc(name) + '<b>' + n(of.length) + '</b></button>'
        : '<p class="cnxgh">' + esc(name) + '<b>' + n(of.length) + '</b></p>')
      + '<div class="pmscs cnx">' + of.map(x => x.html).join('') + '</div></section>';
    return cnGroups.map(g => part(g.handle, g.name, by.get(g.handle))).join('') + part('', Tx('SayOtherConnectors582j', "Other {Connectors}"), rest);
  }
  // a connector's picture that does not load (its maker's icon is fetched from the maker's own address): its first letter stands in, as for an app with no picture
  document.addEventListener('error', e => { const t = e.target, tile = t && t.tagName === 'IMG' && t.classList.contains('cvi') ? t.closest('.cnt') : null; if (!tile) return; const b = tile.querySelector('b'); t.outerHTML = avatar({ cover: '', name: b ? b.textContent : '' }); }, true);
  // once the page stands: what was typed is in its box again, and the box is ready to type in
  const cnReady = focus => () => { const b = $('cnq'); if (!b) return; b.value = cnQ; const d = $('dlg'); if (focus && !(d && d.open) && document.activeElement === document.body && matchMedia('(hover: hover)').matches) b.focus({ preventScroll: true }); };      // (not on a phone, where its keyboard would cover the shelf)
  document.addEventListener('input', e => { if (e.target.id !== 'cnq') return; cnQ = e.target.value; cnP = 0; cnDraw(); });
  document.addEventListener('change', e => { if (e.target.id !== 'cng') return; cnG = e.target.value; cnP = 0; cnDraw(); });
  // a group's name over its live connections: the filter above is set to that group, and brought into view
  document.addEventListener('click', e => {
    const go = e.target.closest && e.target.closest('[data-cngo]'), pick = $('cng');
    if (!go || !pick || !cnGroups.some(g => g.handle === go.dataset.cngo)) return;
    e.preventDefault();
    cnG = go.dataset.cngo; cnP = 0; pick.value = cnG; cnDraw();
    const bar = document.querySelector('.cnbar');
    if (bar) bar.scrollIntoView({ block: 'start', behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  });
  document.addEventListener('click', e => {
    const pg = e.target.closest && e.target.closest('[data-cnpage]');
    if (pg) { e.preventDefault(); cnP += Number(pg.dataset.cnpage) || 0; cnDraw(); const bar = document.querySelector('.cnbar'); if (bar && bar.getBoundingClientRect().top < 0) bar.scrollIntoView({ block: 'start' }); return; }
    const wait = e.target.closest && e.target.closest('.cnt[data-pmswait]');
    if (wait) { e.preventDefault(); pmsWait(wait.dataset.pmswait); }
  });
  // An app the ledger lists that cannot be connected yet: what it is and what it waits for, in the ledger's own words
  function pmsWait(handle) {
    const p = pmsSeen && pmsSeen.pmss.find(x => x.handle === handle);
    if (!p) return;
    dialog(p.name, coverIcon(p.cover, 'link'), '<p class="say">' + esc(p.about || Tx('SayCannotBeConnectedYet', "Cannot be connected yet")) + '</p>'
      + '<p class="hint">' + icon('link') + ' <a href="/@' + esc(p.handle) + '" data-glance="@' + esc(p.handle) + '">@' + esc(p.handle) + '</a></p>' + dlgEnd(), {});
  }
  // (finish: a connection that was asked for before its connector was built, { handle, name }: it keeps its name and its spaces, and is given what its app asks for now)
  function pmsOpen(handle, finish) {
    const p = pmsSeen && pmsSeen.pmss.find(x => x.handle === handle);
    if (!p || !p.connectable) return;
    const verb = p.reads ? W('PMSConnect') : Tx('SayRequest', "Request");      // an app with no connector yet is asked for
    dialog(verb + ' ' + p.name, coverIcon(p.cover, 'link'),
      '<p class="hint">' + esc(p.where || p.about) + '</p>'
      + (p.reads ? '' : '<p class="hint pmsinitsay">' + pic('ConnectorRequests', 'clock') + ' <span>' + (p.asked
        ? Hx('SayHasBeenRequestedAndItsConnectorIsNotBuiltYet9a8y', "{} has been requested and its {connector} is not built yet. Your request joins the others: this {connection} starts working once it is built.", esc(p.name))
        : Hx('SayIsNotConnectedToMenchYetYoursWouldBeTheFirst5j04', "{} is not connected to {Mench} yet. Yours would be the first request: it goes to {an administrator} to review and have its {connector} built. This {connection} then starts working.", esc(p.name))) + '</span></p>')
      + (finish ? '<p class="hint">' + icon('link') + ' ' + Hx('SayThisFinishesWhichKeepsItsNameAndItsSpaces413i', "This finishes {}, which keeps its name and its {spaces}.", '<b>' + esc(finish.name) + '</b>') + '</p>' : fl('pmsname', Tx('SayNameOfThisConnection', "Name of this {connection}"), '<input class="field" id="pmsname" name="name" maxlength="60" placeholder="' + (p.example ? esc(p.example) : esc(p.name) + ' ' + Hx('SayCanada', "Canada")) + '" autocomplete="off" required>', Hx('SayYouCanConnectSeveralAccountsOfOneAppTheNameT2ecf', "You can connect several accounts of one app: the name tells them apart."))
        + pmsSpacesField()
      + '<p class="hint">' + icon('home') + ' ' + Hx('SayItWillBelongToPlacedUnderWhatYouTickedAboveA4a5v', "It will belong to {}: placed under @{}, what you ticked above and you. Everything it imports is placed under the {connection} itself.", (esc(pmsSiteOf().name)), (esc(pmsSiteOf().handle))) + '</p>')
      + (p.signs ? '<p class="hint pmsret">' + icon('link') + ' <span>' + Hx('SayReturnAddressToListInItsApplicationAuthorize5jmg', "Return address to list in its application (authorized redirect URI): {}", '<code>' + (esc(/^https?:/.test(p.returns) ? p.returns : location.origin + p.returns)) + '</code>') + '</span></p>' : '')
      + p.asks.map((a, i) => fl('pmsv' + i, a.name, '<input class="field" id="pmsv' + i + '" name="v' + i + '" data-field="' + esc(a.handle) + '" type="' + (a.secret ? 'password' : 'text') + '" maxlength="' + (Number(a.most) || 400) + '" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false"' + (a.optional ? '' : ' required') + '>', esc(a.about) + (a.optional ? ' ' + Hx('SayOptional72u3', "Optional.") : ''))).join('')
      // a mailbox asks how far back to go: a day, a week, or a month at the most
      + (p.back ? '<fieldset class="pmsback"><legend>' + esc(W('HowFarBack')) + '</legend>' + p.back.map(d => '<label><input type="radio" name="back" value="' + d + '" required><span>' + (esc(menuSay('HowFarBack', d)) || Hx('SayDays8xns', "{} days", esc(d))) + '</span></label>').join('') + '<small>' + (p.lines ? Hx('SayTextsAndCallsSinceThenAreBroughtInWhenItIsCo5pif', "Texts and calls since then are brought in when it is connected. What comes after follows by itself.") : !p.mail ? Hx('SayEverythingSinceThenIsBroughtInOnceYouHaveSig0via', "Everything since then is brought in once you have signed in, and what is ahead for a year. What changes follows by itself.") : Hx('SayMailSinceThenIsBroughtInOnceYouHaveSignedInN0ga1', "Mail since then is brought in once you have signed in. New mail then follows by itself.")) + '</small></fieldset>' : '')
      + (p.reads && p.kinds && p.kinds.length ? '<fieldset class="pmsel pmself"><legend>' + Hx('SayWhatShouldItSync552j', "What should it sync?") + '</legend><small class="dim">' + Hx('SayEachStartsAtTheMostMenchCanDoWithItReadAndWr1kiz', "Each starts at the most {Mench} can do with it: read and write where it can change it at the app, read where it can only read. Lower any of them now, or at any time later. Once connected, it is brought in and kept in step by itself.") + '</small>'
        + p.kinds.map(k => '<label class="pmselr"><span class="pmseli">' + coverIcon(k.cover, 'cube') + '</span><span class="pmseln"><b>' + esc(k.name) + '</b><small>' + esc(k.about || '') + '</small></span>' + pmsPermPick(k, k.sends ? 'write' : 'read', 'name="perm" data-kind="' + esc(k.handle) + '"') + '</label>').join('') + '</fieldset>' : '')
      + (p.signs ? '<p class="hint">' + icon('lock') + ' ' + (!p.mail ? Hx('SayKeptAsAPrivateValueAsSoonAsItIsSentYouAreThe0zzw', "Kept as {a private value} as soon as it is sent. You are then taken to {} to sign in: no password of it is ever seen here. What you gave it to read is brought in as soon as you are back, and kept in step from there on.", esc(p.name)) : p.kinds && p.kinds.some(k => k.sends)
          ? Hx('SayKeptAsAPrivateValueAsSoonAsItIsSentYouAreThe1jnt', "Kept as {a private value} as soon as it is sent. You are then taken to {} to sign in as the mailbox: no password of it is ever seen here. With {Read and write}, {an AI model} you ask can propose an email, and it is sent from the mailbox only once you approve it; with {Read} it is only read. Nothing in it is changed or removed.", esc(p.name))
          : Hx('SayKeptAsAPrivateValueAsSoonAsItIsSentYouAreThe2zxc', "Kept as {a private value} as soon as it is sent. You are then taken to {} to sign in as the mailbox: no password of it is ever seen here, and it is read only, never sent from or changed.", esc(p.name))) + '</p>' : p.reads ? '<p class="hint">' + icon('lock') + ' ' + Hx('SayTriedWithFirstThenKeptAsAPrivateValueWhatYou3we5', "Tried with {} first, then kept as {a private value}. What you gave it to read is then brought in, and kept in step from there on.", esc(p.name)) + '</p>'
        : '<p class="hint">' + icon('lock') + ' ' + Hx('SayWhatYouEnterIsKeptAsAPrivateValueAsSoonAsItI7uqd', "What you enter is kept as {a private value} as soon as it is sent, for when the {connector} is built. It is not tried with {} until then, so a mistake in it will not show before.", esc(p.name)) + '</p>')
      + dlgEnd(verb), { pmsform: p.handle, ...(finish ? { finish: finish.handle } : {}) });
    if (!finish) pmsSpacesFill();
  }
  document.addEventListener('submit', async e => {
    const f = e.target; if (!f.matches('form[data-pmsform]')) return;
    e.preventDefault();
    const go = f.querySelector('button[type=submit]'); if (go.disabled) return;
    const values = {}; for (const i of f.querySelectorAll('[data-field]')) values[i.dataset.field] = i.value.trim();
    const finish = f.dataset.finish || '', name = finish ? '' : f.elements.name.value.trim();
    if (!finish && !name) return sayIn(f, Tx('SayGiveTheConnectionAName', "Give the {connection} a name"));
    const spaces = [...f.querySelectorAll('input[name="space"]:checked')].map(i => i.value);      // none ticked: the member's own
    if ([...f.querySelectorAll('[data-field][required]')].some(i => !i.value.trim())) return sayIn(f, Tx('SayFillInEveryField', "Fill in every field"));
    const pms = pmsSeen && pmsSeen.pmss.find(x => x.handle === f.dataset.pmsform), called = pms ? pms.name : f.dataset.pmsform;
    sayIn(f, ''); go.disabled = true; const was = go.textContent; go.textContent = pms && !pms.reads ? Tx('SaySendingYourRequest1lgj', "Sending your request…") : Tx('SayCheckingWith3wj2', "Checking with {}…", called);
    try {
      const back = f.querySelector('input[name=back]:checked');
      if (f.querySelector('input[name=back]') && !back) { go.disabled = false; go.textContent = was; return sayIn(f, Tx('SaySayHowFarBackToGo', "Say how far back to go")); }
      const permissions = {}; for (const sel of f.querySelectorAll('select[name=perm]')) permissions[sel.dataset.kind] = sel.value;      // what it may do with each kind its app holds
      const today = new Date(), day = today.getFullYear() + '-' + String(today.getMonth() + 1).padStart(2, '0') + '-' + String(today.getDate()).padStart(2, '0');      // the member's own day: a first request is reviewed the day it was made
      const r = await post('/api/pms/connect', { pms: f.dataset.pmsform, ...(finish ? { finish } : { name, spaces }), values, permissions, day, ...(back ? { back: Number(back.value) } : {}) });
      for (const i of f.querySelectorAll('[data-field]')) i.value = '';      // what was typed is not kept on the page a moment longer than it takes to send
      if (!r.ok) { sayIn(f, r.error || Tx('SayThatDidNotWorkTryAgain4st2', "That did not work. Try again")); go.disabled = false; go.textContent = was; return; }
      if (r.signin) { go.textContent = Tx('SayTakingYouToSignIn7rel', "Taking you to sign in…"); location.href = r.signin; return; }      // on to the app's maker, to sign in there: it sends the member back to Connectors
      if (r.connection && r.reads !== false) pmsWide.add(String(r.connection).toLowerCase());      // its details stand open, so what is being brought in shows as it goes
      $('dlg').close(); toast(r.reads === false ? (r.first ? Tx('SayIsInitiatingAnAdministratorWasEmailedYourReq26c7', "@{} is initiating. {An administrator} was emailed your request for {}, and decides it in {a task}", r.connection, called) : Tx('SayIsInitiatingItStartsWorkingOnceTheConnectorF89ao', "@{} is initiating. It starts working once the {connector} for {} is built", r.connection, called)) : Tx('SayIsConnected20we', "@{} is connected", r.connection) + (r.account ? ' ' + Tx('SayTo8yns', "to {}", r.account) : '')); render();
    } catch (err) { sayIn(f, Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again")); go.disabled = false; go.textContent = was; }
  });
  document.addEventListener('click', async e => {
    const open = e.target.closest('[data-pmsopen]'), look = e.target.closest('[data-pmspreview]'), rm = e.target.closest('[data-pmsremove]'), copy = e.target.closest('[data-pmscopy]');
    const go = e.target.closest('[data-pmsimport]'), halt = e.target.closest('[data-pmsstop]'), read = e.target.closest('[data-pmsbrowse]'), more = e.target.closest('[data-pmsmore]'), fresh = e.target.closest('[data-pmsupdate]');
    if (fresh) {
      if (fresh.disabled) return; fresh.disabled = true;
      const r = await post('/api/pms/update', { connection: fresh.dataset.pmsupdate }).catch(() => null);
      fresh.disabled = false;
      if (!r || !r.ok) return toast((r && r.error) || Tx('SayTheUpdateDidNotStart', "The update did not start"));
      pmsOpenUp(fresh.dataset.pmsupdate); pmsSay(fresh.dataset.pmsupdate, r.run);
      const box = pmsBox(fresh.dataset.pmsupdate); if (box) box.innerHTML = pmsRunLine(r.run, fresh.dataset.pmsupdate);
      return pmsReport(fresh.dataset.pmsupdate);
    }
    if (open) return pmsOpen(open.dataset.pmsopen);
    const sign = e.target.closest('[data-pmssignin]');
    if (sign) { if (sign.disabled) return; sign.disabled = true; const r = await post('/api/pms/signin', { connection: sign.dataset.pmssignin }).catch(() => null); if (r && r.ok && r.needs) { sign.disabled = false; return pmsOpen(r.needs, { handle: r.connection, name: r.name }); } if (!r || !r.ok || !r.signin) { sign.disabled = false; return toast((r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again")); } location.href = r.signin; return; }
    const co = e.target.closest('[data-pmscompany]'); if (co) return pmsCompanyOpen(co.dataset.pmscompany, co.dataset.name || co.dataset.pmscompany);
    if (read) return pmsBrowse(read.dataset.pmsbrowse, read.dataset.kind, 0);
    if (more) { if (more.disabled) return; more.disabled = true; await pmsBrowse(more.dataset.pmsmore, more.dataset.kind, Number(more.dataset.skip) || 0, more); more.disabled = false; return; }
    if (go) {
      const had = pmsKept.get(go.dataset.pmsimport.toLowerCase()); if (!had || go.disabled) return;
      const kinds = pmsTicked(go.dataset.pmsimport, had).map(k => k.handle);      // what it will write is said beside the button, and an import can be stopped: it is not asked twice
      go.disabled = true;
      const r = await post('/api/pms/import', { connection: go.dataset.pmsimport, kinds }).catch(() => null);
      if (!r || !r.ok) { go.disabled = false; return toast((r && r.error) || Tx('SayTheImportDidNotStart', "The import did not start")); }
      const box = pmsBox(go.dataset.pmsimport); if (box) box.innerHTML = pmsRunLine(r.run, go.dataset.pmsimport);
      return pmsReport(go.dataset.pmsimport);
    }
    if (halt) { halt.disabled = true; const r = await post('/api/pms/stop', { connection: halt.dataset.pmsstop }).catch(() => null); if (!r || !r.ok) toast((r && r.error) || Tx('SayItCouldNotBeStopped', "It could not be stopped")); return pmsReport(halt.dataset.pmsstop); }
    if (copy) { const had = pmsKept.get(copy.dataset.pmscopy.toLowerCase()); if (had) { try { await navigator.clipboard.writeText(pmsCopy(had)); toast(Tx('SayCopied', "Copied")); } catch (err) { toast(Tx('SayCopyingIsNotAllowedHere', "Copying is not allowed here")); } } return; }
    if (look) { if (!look.disabled) pmsChoose(look.dataset.pmspreview); return; }
    const every = e.target.closest('[data-pmsall]');
    if (every) { for (const i of every.closest('form').querySelectorAll('input[name=kind]')) i.checked = every.dataset.pmsall === '1'; pmsChosen(every.closest('form')); return; }
    if (rm) {
      if (!(await sure(Tx('SayRemove0tja', "Remove {}?", rm.dataset.name), W('PMSRemove'), Tx('SayItStopsSyncingAndItsCredentialsAndTokenAreVo4air', "It stops syncing, and its {credentials} and token are voided. What it brought in stays on the {ledger}.")))) return;
      const r = await post('/api/pms/remove', { connection: rm.dataset.pmsremove, confirmed: true }).catch(() => null);
      if (!r || !r.ok) return toast((r && r.error) || Tx('SayItWasNotRemoved', "It was not removed"));
      toast(Tx('SayWasRemoved6f33', "{} was removed", rm.dataset.name)); render();
    }
  });

