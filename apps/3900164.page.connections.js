  // What keeps a connection up to date is a loop: an intent of its member's that names it and says when. New Loop on the line of a connection starts one: an intent with its lines in place, private to its writer, for them to publish.
  document.addEventListener('click', async e => {
    const b = e.target.closest('[data-pmsloop]'); if (!b) return;
    e.preventDefault();
    await composer({ fresh: true });
    const ta = $('ta'); if (!ta) return;
    // every day at 10:00 UTC, private to its writer: theirs to change before they publish it
    ta.value = Tx('SayKeepUpToDate2ii2', "Keep @{} up to date", b.dataset.pmsloop) + '\n@' + (H('Loops') || 'Loops') + ' 0 10 * * *\n@' + b.dataset.pmsloop + (ME ? '\n;@' + ME.handle : '') + '\n';
    ta.dispatchEvent(new Event('input', { bubbles: true })); ta.focus();
  });
  // (The schedule a connection kept of its own, every hour or every day, gave way to loops. Its control is not drawn any more.)
  // The look and the proof (apps/3900164.instep.js): when the app was last asked what changed and what that brought that no call had told of, and what the last
  // whole comparison came to. How often the app called (apps/3900164.doing.js). And what was changed on both sides, which waits for a choice in Tasks.
  const pmsStands = c => (c.look ? '<p class="pmsev"><span>' + (c.look.why ? icon('circle-xmark') + ' ' + Hx('SayItCouldNotBeAskedWhatChangedSince5by7', "It could not be asked what changed since {}: {}", c.look.at ? pmsAgo(c.look.at) : Hx('SayTheServerStarted0q1n', "the server started"), esc(c.look.why))
      : icon('eye') + ' ' + (c.look.at ? Hx('SayAskedEveryMinuteWhatChangedTheLastTime4ob3', "Asked every minute what changed, the last time {}.", pmsAgo(c.look.at)) : Hx('SayAskedEveryMinuteWhatChanged6fzn', "Asked every minute what changed.")) + (c.look.found ? ' ' + (c.look.found === 1 ? Hx('Say1ChangeCameInThisWayThatNoCallHadToldOf3jeg', "1 change came in this way that no call had told of.") : Hx('SayChangesCameInThisWayThatNoCallHadToldOf10tr', "{} changes came in this way that no call had told of.", n(c.look.found))) : '')) + '</span></p>' : '')
    + (c.proof ? '<p class="pmsev"><span>' + pic('PMSProofs', 'circle-check') + ' ' + (c.proof.put && c.proof.new === c.proof.put ? Hx('SayProvenRecordsComparedOneByOneWereNotHereYetA11y3', "Proven {}: {} records compared one by one, {} were not here yet and were brought in.", pmsAgo(c.proof.at), n(c.proof.read), n(c.proof.put)) : c.proof.put ? Hx('SayProvenRecordsComparedOneByOneDifferedAndWere3iby', "Proven {}: {} records compared one by one, {} differed and were put right.", pmsAgo(c.proof.at), n(c.proof.read), n(c.proof.put)) : Hx('SayProvenRecordsComparedOneByOneAndNoneDiffered1ddk', "Proven {}: {} records compared one by one, and none differed.", pmsAgo(c.proof.at), n(c.proof.read))) + '</span></p>' : '')
    + (c.calls && !c.calls.asks && c.calls.on && c.calls.last ? '<p class="pmsev"><span>' + pic('CallsOfConnections', 'bell') + ' ' + (!c.calls.count ? Hx('SayCalledForTheLastTime9ybm', "Called {} for the last time.", pmsAgo(c.calls.last)) : c.calls.count === 1 ? Hx('SayCalledOnceToday6ums', "Called once today, {}.", pmsAgo(c.calls.last)) : Hx('SayCalledTimesTodayTheLastTime759v', "Called {} times today, the last time {}.", n(c.calls.count), pmsAgo(c.calls.last)))
      + (c.calls.before ? ' ' + (c.calls.before === 1 ? Hx('SayOnceYesterday814d', "Once yesterday.") : Hx('SayTimesYesterday1ooh', "{} times yesterday.", n(c.calls.before))) : '') + '</span></p>' : '');
  // An app that calls once its member says so: the switch for it. One that cannot be asked to is set up there by hand, with an address that is this connection's alone (pmsCallsAt)
  const pmsTells = c => !c.calls || !c.calls.press ? '' : '<label class="pmsnsw"><input type="checkbox" data-pmslive="' + esc(c.handle) + '"' + (c.calls.on ? ' checked' : '') + '><span>' + Hx('SayTellsMenchTheMomentSomethingChanges6gpi', "{} tells {Mench} the moment something changes", esc(c.pms ? c.pms.name : '')) + '</span><small class="dim">'
    + (!c.calls.on ? Hx('SayUntilThenItIsAskedEverySoOftenNothingIsSetUp92e4', "Until then it is asked every so often. Nothing is set up there before you switch this on.") : c.calls.last ? '' : Hx('SayItHasNotCalledYet61s8', "It has not called yet.")) + (c.calls.on && c.calls.hand ? ' <button type="button" class="u" data-pmscallsat="' + esc(c.handle) + '" aria-haspopup="dialog">' + Hx('SayHowToSetItUp', "How to set it up") + '</button>' : '') + '</small></label>';
  const pmsCallsShow = h => dialog(Tx('SayLetTellMench06mz', "Let {} tell {Mench}", h.app), pic('CallsOfConnections', 'bell'), '<p>' + esc(h.says) + '</p><p class="wsopt"><b>' + Hx('SayTheAddressItCalls', "The address it calls") + '</b><code class="wscode" data-copy="' + esc(h.address) + '">' + esc(h.address) + '</code></p>'
    + (h.secret ? '<p class="wsopt"><b>' + Hx('SayTheSecretItSignsItsCallsWith', "The secret it signs its calls with") + '</b><code class="wscode" data-copy="' + esc(h.secret) + '">' + esc(h.secret) + '</code></p>' : '') + '<p class="hint">' + Hx('SayItIsForThisConnectionAloneShowItToNobodyElse34ng', "It is for this {connection} alone. Show it to nobody else: whoever has it can make {Mench} look at {} again.", esc(h.app)) + '</p>' + dlgEnd(''));
  let pmsCallsAt = async connection => { const r = await post('/api/pms/live', { connection, on: true }).catch(() => null); if (r && r.hand) pmsCallsShow(r.hand); else toast((r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again")); };
  pmsCallsAt = windowOnce(pmsCallsAt);                      // read before its window opens (page/onewindow.js)
  document.addEventListener('click', e => { const b = e.target.closest('[data-pmscallsat]'); if (b) { e.preventDefault(); pmsCallsAt(b.dataset.pmscallsat); } });
  const pmsAsksWhich = c => (c.changes && c.changes.asks ? '<p class="pmsev"><span>' + pic('PMSChanges', 'right-left') + ' <a href="' + urlOf('tasks') + '">' + (c.changes.asks === 1 ? Hx('Say1ValueWasChangedOnBothSidesSayWhichOneStands5vks', "1 value was changed on both sides: say which one stands.") : Hx('SayValuesWereChangedOnBothSidesSayWhichOnesStan55k5', "{} values were changed on both sides: say which ones stand.", n(c.changes.asks))) + '</a></span></p>' : '');
  // The numbers of a messaging connection: each as its service holds it now, where what it receives goes, and what of it
  // is answered on Mench. Asked for when its member opens them, since that asks the service itself, and kept while the
  // page is open. Nothing at the service changes before a switch here is pressed and confirmed.
  const pmsNums = new Map();
  // (`may`: null where it is not theirs to switch at all)
  const pmsSwitch = (c, nu, what, x, label, note, may = true) => !x || !x.can ? '' : '<label class="pmsnsw' + (!may && !x.on ? ' off' : '') + '"><input type="checkbox" data-pmsline="' + esc(c.handle) + '" data-number="' + esc(nu.number) + '" data-what="' + what + '" data-goes="' + esc(x.goes || '') + '"' + (x.on ? ' checked' : '') + (may === null || (!may && !x.on) ? ' disabled' : '') + '><span>' + label + '</span>' + (note ? '<small class="dim">' + note + '</small>' : '') + '</label>';
  // what its assistant has to answer: what of the number is answered here
  const pmsLineIn = (r, nu) => r.app === 'whatsapp' ? !!nu.chats.on : !!(nu.texts.on || nu.calls.on);
  // whom a number answers for: said where its connection serves more than one space
  const pmsAiAt = (r, nu) => (r.spaces || []).find(s => s.handle === nu.assistant.space) || (r.spaces || [])[0] || { name: '', assistants: [] };
  const pmsAiFor = (r, nu, what) => (r.spaces || []).length > 1 ? Hx('SayFor2dsa', "{} for {}", esc(what), '<b>' + esc(pmsAiAt(r, nu).name) + '</b>') : esc(what);
  const pmsAiNow = (r, nu, h) => nu.assistant.on ? Hx('SayAnswers84mt', "{} answers {}", '<b>' + esc(nu.assistant.name) + '</b>', pmsAiFor(r, nu, r.app === 'whatsapp' ? Tx('SayWhatsAppMessages1lnm', "{WhatsApp} {messages}") : nu.texts.on && nu.calls.on ? Tx('SayTextsAndCallsNobodyPicksUp3gxy', "texts, and calls nobody picks up") : nu.texts.on ? Tx('SayTexts5bph', "texts") : Tx('SayCallsNobodyPicksUp086g', "calls nobody picks up"))) + ' <button type="button" class="u" data-pmsaiset="' + h + '" data-number="' + esc(nu.number) + '">' + Hx('SayChange', "Change") + '</button>'
    : pmsLineIn(r, nu) ? '' : Hx('SayItAnswersWhatIsAnsweredOnMenchSwitchThatOnFi0ruw', "it answers what is answered on {Mench}: switch that on first");
  const pmsLines = c => {
    const r = pmsNums.get(c.handle.toLowerCase()), h = esc(c.handle);
    const head = '<p class="pmsev">' + pic('PMSLines', 'comment') + '<b>' + esc(W('PMSLines')) + '</b><span class="dim">' + (r ? (r.numbers.length === 1 ? Hx('Say1Number5b74', "1 number") : Hx('SayNumbers3wde', "{} numbers", n(r.numbers.length))) : esc(ofItself('PMSLines')).split('. ')[0] + '.') + '</span>'
      + '<button type="button" class="u" data-pmsnums="' + h + '">' + (r ? Hx('SayReadAgain', "Read again") : Hx('SayShowItsNumbers', "Show its numbers")) + '</button></p>';
    if (!r) return '<div class="pmsnum">' + head + '</div>';
    const wa = r.app === 'whatsapp', may = r.may || {}, sw = !!may.switch && !!may.read, its = r.lent ? null : sw;      // (lent: of a connection somebody else made they say who answers, and nothing else)
    return '<div class="pmsnum">' + head
      // what its member gave it decides: its numbers at read and write to switch one over, its texts or chats at read for what arrives to be written, at read and write to send
      + (r.lent ? '' : !may.switch ? '<p class="hint">' + icon('lock') + ' ' + Hx('SayToSwitchANumberOverGiveReadAndWriteAboveThat8hwp', "To switch a number over, give {} {Read and write} above: that is what lets {Mench} change where a number answers.", '<b>' + esc(W('PhoneNumbers')) + '</b>') + '</p>'
        : !may.read ? '<p class="hint">' + icon('lock') + ' ' + Hx('SayGiveReadAboveFirstWhatANumberReceivesWouldNo5egd', "Give {} {Read} above first: what a number receives would not be written here otherwise.", '<b>' + esc(r.kind || '') + '</b>') + '</p>' : '')
      + (wa && !r.lent && r.subscribed === false ? '<p class="pmsrun bad">' + icon('circle-xmark') + ' <span>' + Hx('SayMetaDoesNotCallYourAppForThisWhatsAppAccount835a', "{Meta} does not call your app{} for this {WhatsApp} account yet. In {Meta} for Developers, subscribe the app to this account with the {messages} field switched on. Until then nothing a number receives is passed on.", r.metaApp ? ' (' + esc(r.metaApp) + ')' : '') + '</span></p>' : '')
      + (r.numbers.length ? '<ul class="pmsnl">' + r.numbers.map(nu => '<li><span class="pmsnn"><b>' + esc(nu.number) + '</b>' + (nu.name && nu.name !== nu.number ? '<small class="dim">' + esc(nu.name) + '</small>' : '') + (wa && (nu.quality || nu.status) ? '<small class="dim">' + esc([nu.status, nu.quality ? Tx('SayQuality81qh', "quality {}", nu.quality) : ''].filter(Boolean).join(' · ')) + '</small>' : '') + '</span>'
          + (wa ? pmsSwitch(c, nu, 'chats', nu.chats, esc(menuSay('PhoneAnsweredHere', 'chats')), nu.chats.on ? Hx('SayItsMessagesComeHereAsTheyArrive6o7w', "its {messages} come here as they arrive") : nu.chats.goes ? Hx('SayItsMessagesNowGoTo0j64', "its {messages} now go to {}", '<b>' + esc(nu.chats.goes) + '</b>') : '', its)
            : pmsSwitch(c, nu, 'texts', nu.texts, esc(menuSay('PhoneAnsweredHere', 'texts')), nu.texts.on ? Hx('SayTheyComeHereTheMomentTheyArrive7bt6', "they come here the moment they arrive") : nu.texts.goes ? Hx('SayTheyNowGoTo0jty', "they now go to {}", '<b>' + esc(nu.texts.goes) + '</b>') : Hx('SayTheyAnswerNowhereYet5v55', "they answer nowhere yet"), its)
              + pmsSwitch(c, nu, 'calls', nu.calls, esc(menuSay('PhoneAnsweredHere', 'calls')), nu.calls.on ? Hx('SayPassedOnTo1zf6', "passed on to {}", '<b>' + esc(nu.calls.to) + '</b>') : nu.calls.goes ? Hx('SayTheyNowGoTo0jty', "they now go to {}", '<b>' + esc(nu.calls.goes) + '</b>') : Hx('SayTheyAnswerNowhereYet5v55', "they answer nowhere yet"), sw))
          + pmsSwitch(c, nu, 'assistant', { can: true, on: nu.assistant.on }, pic('PMSAssistant', 'robot') + esc(W('PMSAssistant')), pmsAiNow(r, nu, h), !!may.send && pmsLineIn(r, nu))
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
  // the window that sets who answers a number by itself, Genie AI or one of the member's own agents, with what whoever writes to it may be told
  // (`lent`: a connection of somebody else, whose agents answer there, with whoever's key that is)
  const pmsAiSays = (a, space, lent) => lent ? '<b>' + esc(a.name) + '</b>' + (a.about ? ': ' + esc(a.about) : '') + '<br>' + (!a.model ? icon('triangle-exclamation') + ' ' + Hx('SayNoAIModelOfWhoeverMadeThisConnectionAnswersF0c9u', "No {AI model} of whoever made this {connection} answers for it yet.") : Hx('SayAnswersAsItWithTheKeyOfWhoeverMadeThisConnec7j6b', "{} answers as it, with the key of whoever made this {connection}.", '<b>' + esc(a.model) + '</b>')) : a.genie ? (!a.model ? icon('triangle-exclamation') + ' ' + Hx('SayNoneOfYourAIModelsAnswersForGenieAIConnectOn22o7', "None of your {AI models} answers for {Genie AI}: connect one first, or turn {Genie Guest Replies} on in {AI Settings}.") : Hx('SayAnswersWithTheSkillsOfWithYourOwnKeyAt59z9', "Answers with the {skills} of {}, with your own key at {}.", '<b>' + esc(space || '') + '</b>', '<b>' + esc(a.model) + '</b>')
      + ' ' + (!a.homes ? icon('triangle-exclamation') + ' ' + Hx('SayGenieAIIsOnForNoHomeThereItWouldKnowNoHomeNo0umx', "{Genie AI} is on for no home there: it would know no home, no {guest} and no {skill}.") : a.told === 1 ? Hx('Say1SkillAndWhatYourConnectionsHoldOfItsHomesAn7qd1', "1 {skill}, and what your {connections} hold of its homes and stays.") : Hx('SaySkillsAndWhatYourConnectionsHoldOfItsHomesAn5a30', "{} {skills}, and what your {connections} hold of its homes and stays.", n(a.told)))) : '<b>' + esc(a.name) + '</b>' + (a.about ? ': ' + esc(a.about) : '') + '<br>'
    + (!a.model ? icon('triangle-exclamation') + ' ' + Hx('SayNoneOfYourAIModelsAnswersAsItConnectOneFirst7ka1', "None of your {AI models} answers as it: connect one first.") : Hx('SayAnswersAsItWithYourOwnKey7v8l', "{} answers as it, with your own key.", '<b>' + esc(a.model) + '</b>')) + ' '
    + (a.told ? a.told === 1 ? Hx('SayItIsTold1Skill7mpw', "It is told 1 {skill}.") : Hx('SayItIsToldSkills147p', "It is told {} {skills}.", n(a.told)) : Hx('SayItIsToldNoSkillYet5wo9', "It is told no {skill} yet."))
    + (a.skills > a.told ? ' ' + (a.skills - a.told === 1 ? Hx('Say1MoreIsKeptToYouOrToOtherSpacesItIsNotToldTo2fyg', "1 more is kept to you or to other {spaces}: it is not told to people who write here.") : Hx('SayMoreAreKeptToYouOrToOtherSpacesTheyAreNotTol8ea0', "{} more are kept to you or to other {spaces}: they are not told to people who write here.", n(a.skills - a.told))) : '');
  const pmsAiPicks = (agents, now) => agents.map(a => '<option value="' + esc(a.handle) + '"' + (a === now ? ' selected' : '') + '>' + esc(a.name) + '</option>').join('');
  function pmsAiOpen(handle, number) {
    const r = pmsNums.get(handle.toLowerCase()) || {}, nu = pmsLineOf(handle, number), wa = r.app === 'whatsapp'; if (!nu) return;
    const at = pmsAiAt(r, nu), agents = at.assistants, now = agents.find(a => a.handle === nu.assistant.agent) || agents[0], open = '<a class="btn line" href="' + urlOf('customagents') + '">' + esc(W('CustomAgents')) + '</a>';
    dialog(W('PMSAssistant') + ': ' + number, pic('PMSAssistant', 'robot'), (!now ? '<p>' + Hx('SayYouHaveNoAgentYetMakeOneFirstANameWhatItIsFo6fxz', "You have no {agent} yet. Make one first: a name, what it is for, and the {skills} that say how it answers and what it knows.") + '</p><div class="dlgbtns"><button type="button" class="btn line" data-close>' + esc(W('Back')) + '</button>' + open + '</div>'
        : (r.spaces.length > 1 ? fl('pmsaispace', Tx('SayItAnswersFor', "It answers for"), '<select class="field" id="pmsaispace" name="space">' + r.spaces.map(s => '<option value="' + esc(s.handle) + '"' + (s === at ? ' selected' : '') + '>' + esc(s.name) + '</option>').join('') + '</select>', Hx('SayThisConnectionServesMoreThanOneSpaceTheAssis0i14', "This {connection} serves more than one {space}. The assistant says that it is the one of this {space}, and knows its homes, its {skills} and its {guests} alone.")) : '')
          + fl('pmsaiagent', Tx('SayAnsweredBy', "Answered by"), '<select class="field" id="pmsaiagent" name="agent">' + pmsAiPicks(agents, now) + '</select>', '<span id="pmsaisays">' + pmsAiSays(now, at.name, r.lent) + '</span>')
          + '<ul class="hint pmsai"><li>' + (wa ? Hx('SayItAnswersWhoeverWritesAndSaysFirstThatItIsAM5bgd', "It answers whoever writes, and says first that it is a machine. It writes to nobody first.") : Hx('SayItAnswersTextsAndCallsOnceYourOwnPhoneRangAn65vz', "It answers texts, and calls once your own phone rang and nobody took it. It says first that it is a machine. It writes to nobody first, and calls nobody.")) + '</li>'
          + '<li>' + Hx('SayItKnowsAGuestByTheirNumberWhichHomeAndWhichD82o5', "It knows {a guest} by their number: which home and which days. How to get in, the address and what was paid wait for the code of their {reservation}.") + (wa ? '' : ' ' + Hx('SayOnACallItSaysNoneOfTheseAloudItSendsThemByTe3k3t', "On a call it says none of these aloud: it sends them by text.")) + '</li>'
          + '<li>' + Hx('SayOnceOneOfYouWritesInAConversationItIsSilentT2xeq', "Once one of you writes in {a conversation}, it is silent there until you give it back. Money, a complaint and danger it passes on to you.") + '</li></ul>'
          + dlgEnd(W('Save'))), { pmsaiform: handle, number });
  }
  document.addEventListener('change', e => { const s = e.target, f = (s.id === 'pmsaiagent' || s.id === 'pmsaispace') && s.closest('form[data-pmsaiform]'); if (!f) return;
    const r = pmsNums.get(f.dataset.pmsaiform.toLowerCase()) || {}, at = (r.spaces || []).find(x => !f.space || x.handle === f.space.value) || { assistants: [] }, a = at.assistants.find(x => x.handle === f.agent.value) || at.assistants[0]; if (!a) return;
    if (s.id === 'pmsaispace') f.agent.innerHTML = pmsAiPicks(at.assistants, a);
    $('pmsaisays').innerHTML = pmsAiSays(a, at.name, r.lent); });
  document.addEventListener('submit', async e => {
    const f = e.target; if (!f.matches || !(f.matches('form[data-pmsaiform]') || f.matches('form[data-pmscallsto]'))) return;
    e.preventDefault();
    const btn = f.querySelector('button[type=submit]'); if (btn.disabled) return;
    sayIn(f, ''); btn.disabled = true;
    const bad = f.matches('form[data-pmsaiform]')
      ? await pmsLineSet({ connection: f.dataset.pmsaiform, number: f.dataset.number, what: 'assistant', on: true, agent: f.agent.value, ...(f.space ? { space: f.space.value } : {}) }, Tx('SayTheAssistantAnswers3rj9', "The assistant answers {}", f.dataset.number))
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
    if (what === 'calls' && on) return dialog(Tx('SayCallsTo798v', "Calls to {}", number), pic('PMSCall', 'microphone'), '<p class="hint">' + (goes ? Hx('SayItsCallsNowGoToTheyStopGoingThereUntilYouSwi19nl', "Its calls now go to {}. They stop going there until you switch this back; what it answered at is kept, and put back then.", '<b>' + esc(goes) + '</b>') + ' ' : '') + Hx('SayACallToThisNumberIsPassedOnToThePhoneYouGive4y0b', "A call to this number is passed on to the phone you give here, which sees who is calling. When nobody answers, its assistant takes the call, or the caller is told to send a text.") + '</p>'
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
      ? (live ? (run.how ? (run.how === 'schedule' ? Hx('SayUpdatingByItself', "Updating by itself") : Hx('SayUpdating', "Updating")) : Hx('SayImporting', "Importing")) + ': ' + Hx('SayOfKindsRequestsInteractionsWritten9fi4', "{} of {} kinds, {} requests, {} {interactions} written", n(run.done), n(run.of), n(run.requests), n(run.interactions))
          + (run.again ? ' ' + Hx('SayTakenUpAgainAfterARestart8uda', "(taken up again after a restart)") : '') + (run.stopping ? ' ' + Hx('SayStoppingAfterThisPart5czz', "· stopping after this part…") : ' <button type="button" class="btn small line" data-pmsstop="' + esc(handle || '') + '">' + esc(W('PMSStop')) + '</button>')
        : run.state === 'done' ? Hx('SayFinishedAfterRequests5i94', "{} finished {}: {} after {} requests.", what, pmsAgo(run.finished), (run.interactions ? Hx('SayInteractionsWritten9m1y', "{} {interactions} written", n(run.interactions)) : Hx('SayNothingHadChangedSoNothingWasWritten8v97', "nothing had changed, so nothing was written")), n(run.requests))
        : run.state === 'stopped' ? Hx('SayStoppedAfterInteractionsWhatItWroteStaysAndT5nxd', "{} stopped {} after {} {interactions}. What it wrote stays, and the next one goes on from there.", what, pmsAgo(run.finished), n(run.interactions))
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
  const pmsEst = (k, r) => !k.can ? (k.state === 'read' && k.total ? Tx('SayCountedOnlyItIsNotBroughtIn1q1e', "Counted only: it is not brought in") : '') : !k.est ? '' : (k.est.entities || k.est.intents || k.est.links)
    ? '≈ ' + [!k.est.entities ? '' : k.est.entities === 1 ? Tx('Say1Entity3xke', "1 {entity}") : Tx('SayEntities8fr6', "{} {entities}", n(k.est.entities)), !k.est.intents ? '' : k.est.intents === 1 ? Tx('Say1Intent2zao', "1 {intent}") : Tx('SayIntents0htp', "{} {intents}", n(k.est.intents)), !k.est.links ? '' : (k.est.links === 1 ? Tx('Say1Link0ilm', "1 {link}") : Tx('SayLinks0a8w', "{} {links}", n(k.est.links))) + (pmsHeld(k.est.held, r) ? ' (' + pmsHeld(k.est.held, r) + ')' : '')].filter(Boolean).join(', ')
    : k.have ? Tx('SayOnMenchAlreadyOnlyWhatChangedIsWritten8vwh', "On {Mench} already: only what changed is written") : Tx('SayNothingToWrite', "Nothing to write");
  // What a pricing tool holds that no PMS connection of its company has brought in: it is left out, and named here so it can be looked into.
  const pmsLeft = k => !k.missing || !k.missing.length ? '' : '<p class="hint pmsfh">' + Hx('SayLeftOutNoPMSConnectionOfThisSpaceHasBroughtT0bkd', "{} left out: no {PMS} {connection} of this {space} has brought them in.", (n(k.left || k.missing.length))) + '</p><ul class="pmsf">'
    + k.missing.map(m => '<li><b>' + esc(m.name || '—') + '</b><span>' + esc([m.where, m.pms].filter(Boolean).join(' · ')) + '</span></li>').join('') + ((k.left || 0) > k.missing.length ? '<li><span>' + Hx('SayAndMore9k2r', "and {} more", (n(k.left - k.missing.length))) + '</span></li>' : '') + '</ul>';
  const pmsTicked = (handle, r) => { const off = pmsOff.get(String(handle).toLowerCase()) || new Set(); return r.kinds.filter(k => k.can && k.state === 'read' && !off.has(k.handle)); };
  const pmsSum = (handle, r) => { const ks = pmsTicked(handle, r), sum = key => ks.reduce((t, k) => t + ((k.est || {})[key] || 0), 0);
    const held = ((r && r.holders) || []).map((h, i) => ks.reduce((t, k) => t + (((k.est || {}).held || [])[i] || 0), 0));
    return ks.some(k => !k.required) ? Hx('SayWhatIsTickedComesToAboutEntitiesIntentsAndLi5lla', "What is ticked comes to about {} {entities}, {} {intents} and {} {links} on {Mench}, written as @{} and kept to its readers.", '<b>' + (n(sum('entities'))) + '</b>', '<b>' + (n(sum('intents'))) + '</b>', '<b>' + (n(sum('links'))) + '</b>', esc(handle))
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
    const said = k => [k.made ? (k.intents && k.intents !== k.made ? Tx('SayNewInIntents2wyk', "{} new (in {} {intents})", n(k.made), n(k.intents)) : Tx('SayNew704c', "{} new", n(k.made))) : '', k.matched ? Tx('SayAlreadyOnMench5ymu', "{} already on {Mench}", n(k.matched)) : '', k.changed ? Tx('SayChanged1gge', "{} changed", n(k.changed)) : '', k.same ? Tx('SayUnchanged2me5', "{} unchanged", n(k.same)) : '', k.failed ? Tx('SayFailed47k7', "{} failed", n(k.failed)) : '', k.gone ? Tx('SayNoLongerInThePMS9e0f', "{} no longer in the {PMS}", n(k.gone)) : '', k.left ? Tx('SayLeftOut4gqd', "{} left out", n(k.left)) : ''].filter(Boolean).join(', ');
    const row = k => '<div class="pmsrow' + (k.state === 'refused' || k.state === 'failed' ? ' off' : '') + '"><span class="pmsck">' + (k.state === 'done' ? icon('check') : k.state === 'reading' ? '<span class="pmsdot"></span>' : k.state === 'waiting' ? '' : icon('circle-xmark')) + '</span>'
      + '<span class="pmsk">' + coverIcon(k.cover, 'cube') + '<a href="/@' + esc(k.handle) + '" data-glance="@' + esc(k.handle) + '">' + esc(k.name) + '</a></span><span class="pmsn">' + (k.state === 'waiting' ? '' : n(k.read) + (live && k.state === 'reading' && k.total ? ' / ' + n(k.total) : '')) + '</span>'
      + '<span class="pmsw dim">' + esc(k.note || said(k) || (k.state === 'done' ? Tx('SayNothingThere', "Nothing there") : '')) + (k.opens && !live && (k.made || k.same || k.changed || k.matched) ? ' · <button type="button" class="u" data-pmsbrowse="' + esc(handle) + '" data-kind="' + esc(k.handle) + '">' + Hx('SayReadThem', "Read them") + '</button>' : '') + '</span></div>' + pmsLeft(k);
    const far = r.kinds.reduce((t, k) => t + (k.state === 'waiting' ? 0 : k.state === 'reading' ? Math.min(1, k.total ? k.read / k.total : 0) : 1), 0) / Math.max(1, r.kinds.length);
    return (live && !r.run.how ? '<p class="pmsbar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + Math.round(100 * far) + '"><i style="width:' + Math.max(2, Math.round(100 * far)) + '%"></i></p>' : '') + pmsRunLine(r.run, handle) + (live && !r.run.how ? '<p class="hint">' + Hx('SayYouCanLeaveThisPageItGoesOnByItselfConversat3prn', "You can leave this page: it goes on by itself. {Conversations} take longest, since each is asked for by itself.") + '</p>' : '') + '<div class="pmsks">' + r.kinds.map(row).join('') + '</div>'
      + (live ? '' : '<p class="hint">' + Hx('SayNewAlreadyOnMenchChangedUnchangedWrittenAsKe34nt', "{} new, {} already on {Mench}, {} changed, {} unchanged{}. Written as {}, kept to its readers.{} From here on it stays in step by itself.", '<b>' + (n(sum('made'))) + '</b>', '<b>' + (n(sum('matched'))) + '</b>', '<b>' + (n(sum('changed'))) + '</b>', '<b>' + (n(sum('same'))) + '</b>', (sum('failed') ? Hx('SayFailed08db', ", {} failed", '<b>' + (n(sum('failed'))) + '</b>') : ''), '<a href="/@' + esc(handle) + '">@' + esc(handle) + '</a>', (t ? ' ' + Hx('SayThisConnectionNowHolds7px0', "This {connection} now holds {}.", pmsHolds(t)) : '')) + '</p>');
  }
  function pmsDraw(handle, r) {
    if (!r || !r.run) return;
    const key = String(handle).toLowerCase(), had = pmsKept.get(key), box = pmsBox(handle);
    pmsKept.set(key, r);
    // (the card drew the report the page held: where the server says the same of it again, what stands is left as it is)
    if (box && !(box.dataset.of && box.dataset.of === pmsRunOf(had) && JSON.stringify(had) === JSON.stringify(r))) { box.innerHTML = pmsHtml(handle, r); box.dataset.of = pmsRunOf(r); }
    pmsSay(handle, r.run);
  }
  // which kinds a reader opened: remembered, so that they stand open when the report is drawn again
  document.addEventListener('toggle', e => {
    const d = e.target, box = d.closest && d.closest('.pmsr');
    if (!box || !d.matches('.pmsks details')) return;
    const key = box.id.replace(/^pmsr-/, ''), set = pmsOpened.get(key) || new Set();
    if (d.open) set.add(d.dataset.k); else set.delete(d.dataset.k);
    pmsOpened.set(key, set);
  }, true);
  // a kind ticked or unticked in a preview: remembered while the page is open, and the sum under the list follows
  document.addEventListener('change', e => {
    const pick = e.target;
    if (pick.matches && pick.matches('input[data-pmslive]')) {      // live updates: the PMS is given this connection's address to call, or told to stop
      return void flipTell(pick, { to: '/api/pms/live', body: { connection: pick.dataset.pmslive, on: pick.checked }, yes: r => { if (r.hand) pmsCallsShow(r.hand); } });
    }
    if (pick.matches && pick.matches('select[data-pmsevery]')) {      // the schedule of a connection: written on Mench as it is chosen
      const of = pick.dataset.pmsevery; return void flipTell(pick, { to: '/api/pms/schedule', body: { connection: of, every: pick.value }, yes: r => toast(r.every ? Tx('SayNowUpdatesByItself3la3', "@{} now updates by itself", of) : Tx('SayIsUpdatedOnlyWhenYouAsk6mhk', "@{} is updated only when you ask", of)) });
    }
    const i = e.target; if (!i.matches || !i.matches('input[data-pmstick]')) return;
    const key = i.dataset.pmstick.toLowerCase(), set = pmsOff.get(key) || new Set(), r = pmsKept.get(key);
    if (i.checked) set.delete(i.dataset.kind); else set.add(i.dataset.kind);
    pmsOff.set(key, set);
    const box = pmsBox(i.dataset.pmstick), line = box && box.querySelector('[data-pmssum]'), go = box && box.querySelector('[data-pmsimport]');
    if (r && line) line.innerHTML = pmsSum(i.dataset.pmstick, r);
    if (r && go) go.disabled = !pmsTicked(i.dataset.pmstick, r).some(k => !k.required);
  });
  const pmsTimers = new Map();                                // by connection: when its report is asked for next, while something is under way there. Each is followed by itself, so two that go on at once both are
  async function pmsReport(handle) {
    const r = await ask('/api/pms/report?connection=' + encodeURIComponent(handle));
    if (!r || !r.ok) return;
    pmsDraw(handle, r);
    const key = String(handle).toLowerCase(), live = !!(r.run && r.run.state === 'running');
    clearTimeout(pmsTimers.get(key)); pmsTimers.delete(key);
    if (live && r.run.what === 'import') pmsLive.add(key);
    if (live && pmsHere()) pmsTimers.set(key, setTimeout(() => pmsReport(handle), 2000));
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
      + (o.intent ? '<p class="hint">' + Hx('SayOnMenchAsTheIntentItsWordsAreReadThereByItsR64sx', "On {Mench} as the {intent} {}: its words are read there by its readers alone, you among them.", '<a href="/' + esc(o.intent) + '">#' + esc(o.intent) + '</a>' + (o.under && o.under.length ? Hx('SayWhichNames0671', ", which names {}", (o.under.map(pmsAt).join(', '))) : '')) + '</p></details>'
        : '<p class="hint">' + Hx('SayOnMenchAsWhatItIsCalledAndEveryValueAboveAre5lm1', "On {Mench} as {}: what it is called and every value above are {private values} there, shown here for you.", '<a href="/@' + esc(o.handle) + '">@' + esc(o.handle) + '</a>' + (o.under && o.under.length ? Hx('SayUnder5zep', ", under {}", listed(o.under.map(pmsAt))) : '')) + '</p></details>');
    const more = r.more ? '<button type="button" class="btn line small" data-pmsmore="' + esc(handle) + '" data-kind="' + esc(kind) + '" data-skip="' + ((skip || 0) + r.rows.length) + '">' + esc(W('SeeMore')) + '</button>' : '';
    if (into) { into.insertAdjacentHTML('beforebegin', r.rows.map(one).join('')); if (r.more) into.dataset.skip = (skip || 0) + r.rows.length; else into.remove(); return; }
    dialog(r.kind.name, coverIcon(r.kind.cover, 'cube'), '<p class="hint">' + icon('lock') + ' ' + Hx('SayBroughtInByNewestFirstReadByWhoeverMadeTheCo9t1n', "Brought in by @{}, newest first. Read by whoever made the {connection} and by the {members} of the {space} it imports for.", esc(handle)) + '</p><div class="pmsobjs">' + (r.rows.length ? r.rows.map(one).join('') + more : empty(Tx('SayNothingHere', "Nothing here"), Tx('SayThisConnectionHasBroughtInNoneOfThese30c9', "This {connection} has brought in none of these."))) + '</div>' + dlgEnd(''));
  }
  // Occupancy: the listings the member's pricing tools price, read from them as they stand, from the least booked over the
  // next 30 days. A tag narrows them (the pricing tool's or the PMS's), and so does Syncing Only. Each is shown beside its
  // entity on Mench, with what the PMS and the pricing tool say of it. Nothing is written.
  let pmsOcc = { tag: '', syncing: true }, pmsOccAuto = false;      // what the window was last asked; whether /connectors?occupancy=… has opened it once on this visit
  const pmsPct = v => v === null || v === undefined ? '—' : (Math.round(v * 10) / 10) + '%';
  const pmsMoney = v => v === null || v === undefined ? '' : Number(v).toLocaleString();
  const pmsDay = d => d ? new Date(d.length === 10 ? d + 'T12:00:00Z' : d).toLocaleDateString([], { dateStyle: 'medium' }) : '';
  function pmsOccRow(x, i, r) {
    const f = k => (r.fields[k] || {}).name || k, yes = v => v === 'Yes' ? icon('check') : v === 'No' ? icon('xmark') : '';
    const occ = '<span class="pmsoccn' + (x.occupancy !== null && x.market !== null && x.occupancy < x.market ? ' low' : '') + '">' + esc(pmsPct(x.occupancy)) + '</span>'
      + '<small>' + Hx('SayMarket9ovb', "market {}", esc(pmsPct(x.market))) + (x.mpi !== null ? ' ' + Hx('SayMPI0lgf', "· MPI {}", (esc(String(x.mpi)))) : '') + ' · ' + Hx('SayNext7Days807a', "next 7 days {}", esc(pmsPct(x.occupancy7))) + (x.adjusted ? ' · ' + Hx('SayAdjusted1fn7', "adjusted") : '') + '</small>';
    const who = '<a href="/@' + esc(x.listing.handle) + '" data-glance="@' + esc(x.listing.handle) + '"><b>' + esc(x.listing.title || '@' + x.listing.handle) + '</b></a> <small>@' + esc(x.listing.handle) + '</small>';
    const pms = x.listing.active || x.listing.listed ? '<span>' + esc((r.fields.Active || {}).name || '') + ' ' + (yes(x.listing.active) || esc(x.listing.active || '—')) + ' · ' + esc((r.fields.Listed || {}).name || '') + ' ' + (yes(x.listing.listed) || esc(x.listing.listed || '—')) + '</span>' : '';
    const tool = '<span>' + esc(x.app) + ': ' + (x.syncing ? Hx('SaySyncing0wlz', "syncing") : '<b class="bad">' + Hx('SayNotSyncing9s7d', "not syncing") + '</b>') + (x.hidden ? ' · ' + Hx('SayHidden3ijj', "hidden") : '') + (x.pushedAt ? ' · ' + Hx('SayPricesSent113k', "prices sent {}", esc(pmsAgo(x.pushedAt))) : '') + '</span>';
    const prices = x.base !== null || x.min !== null || x.max !== null ? '<span>' + [[f('BasePrice'), x.base], [f('MinPrice'), x.min], [f('MaxPrice'), x.max], [f('RecommendedBasePrice'), x.recommended]].filter(p => p[1] !== null).map(p => esc(p[0]) + ' ' + esc(pmsMoney(p[1]))).join(' · ') + (x.currency ? ' ' + esc(x.currency) : '') + '</span>' : '';
    const booked = '<span>' + (x.lastBooked ? Hx('SayLastBooked13e2', "Last booked {}", esc(pmsDay(x.lastBooked))) : Hx('SayNoLastReservationGiven', "No last {reservation} given")) + (x.pickup7 !== null ? ' · ' + Hx('SayBookedInTheLast7Days717h', "{} booked in the last 7 days", n(x.pickup7)) : '') + (x.pickup30 !== null ? ' · ' + Hx('SayInTheLast304uom', "{} in the last 30", n(x.pickup30)) : '') + '</span>';
    const tags = [...x.tags.map(t => ({ t, from: x.app })), ...x.pmsTags.filter(t => !x.tags.some(u => u.toLowerCase() === t.toLowerCase())).map(t => ({ t, from: 'PMS' }))];
    return '<li class="pmsocc"><span class="pmsocci">' + (i + 1) + '</span><div class="pmsoccm">' + occ + '</div><div class="pmsoccb"><div>' + who + '</div>'
      + '<div class="pmsocct">' + [pms, tool, prices, booked].filter(Boolean).join('') + '</div>'
      + (tags.length ? '<div class="pmschips">' + tags.map(t => '<button type="button" class="pmschip" data-pmsocctag="' + esc(t.t) + '" title="' + esc(t.from) + '">' + icon('tag') + esc(t.t) + '</button>').join('') + '</div>' : '') + '</div></li>';
  }
  pmsOccOpen = windowOnce(pmsOccOpen);
  async function pmsOccOpen(want, fresh) {
    pmsOcc = { tag: String(want.tag || '').trim(), syncing: want.syncing !== false };
    const r = await ask('/api/pms/occupancy?tag=' + encodeURIComponent(pmsOcc.tag) + '&syncing=' + (pmsOcc.syncing ? '1' : '0') + (fresh ? '&fresh=1' : ''));
    if (!r || !r.ok) return toast((r && r.error) || Tx('SayHowBookedTheListingsAreCouldNotBeRead', "How booked the {listings} are could not be read"));
    const conns = r.connections.map(c => '<li>' + coverIcon(c.cover, 'link') + ' <a href="/@' + esc(c.handle) + '">@' + esc(c.handle) + '</a>: '
      + (c.error ? '<span class="bad">' + esc(c.error) + '</span>' : (c.at ? Hx('SayReadFromOfThemOnMenchRead8zpi', "{} read from {}, {} of them on {Mench}, read {}", n(c.read), esc(c.app), n(c.met), esc(pmsAgo(c.at))) : Hx('SayNotReadYet218n', "not read yet")) + (c.reading ? ' · ' + Hx('SayBeingReadNow6zmn', "being read now") : '') + (c.adjusted ? ' · ' + Hx('SayItsAccountGivesAdjustedOccupancyWhichCountsB78cw', "its account gives adjusted occupancy, which counts blocked nights out") : '')) + '</li>').join('');
    const tagList = '<datalist id="pmsocctags">' + r.tags.map(t => '<option value="' + esc(t.name) + '">').join('') + '</datalist>';
    const none = pmsOcc.tag && !r.shown ? '<p class="hint">' + Hx('SayNoListingHasTheTagTheTagsTheyHave7519', "No {listing} has the tag {}{}. The tags they have:", '<b>' + esc(pmsOcc.tag) + '</b>', pmsOcc.syncing ? ' ' + Hx('SayAndIsSyncing55vh', "and is syncing") : '') + '</p><div class="pmschips">'
      + r.tags.slice(0, 60).map(t => '<button type="button" class="pmschip" data-pmsocctag="' + esc(t.name) + '">' + icon('tag') + esc(t.name) + ' <small>' + n(t.pricing + t.pms) + '</small></button>').join('') + '</div>' : '';
    dialog(W('PMSOccupancy'), pic('PMSOccupancy', 'chart-bar'), '<p class="hint">' + esc(ofItself('PMSOccupancy')) + '</p>'
      + '<div class="pmsoccq"><input class="field" type="search" name="tag" list="pmsocctags" value="' + esc(pmsOcc.tag) + '" placeholder="' + Hx('SayAnyTag', "Any tag") + '" aria-label="' + esc((r.fields.ListingTags || {}).name || Tx('SayTag', "Tag")) + '" autocomplete="off">' + tagList
      + '<label class="pmsoccs"><input type="checkbox" name="syncing"' + (pmsOcc.syncing ? ' checked' : '') + '> ' + Hx('SaySyncingOnly', "Syncing only") + '</label><button type="submit" class="btn small">' + Hx('SayShow', "Show") + '</button>'
      + '<button type="button" class="btn small line" data-pmsoccfresh title="' + Hx('SayAskEachPricingToolAgainNow', "Ask each pricing tool again now") + '">' + icon('redo') + '</button></div>'
      + '<ul class="pmsoccc">' + conns + '</ul>'
      + '<p class="pmsoccsum">' + Hx('SayOfListingsFromTheLeastBookedOverTheNext30Day7l3e', "{} of {} {listings}{}{}, from the least booked over the next 30 days.", '<b>' + n(r.shown) + '</b>', n(r.total), pmsOcc.tag ? ' ' + Hx('SayTagged1wrd', "tagged {}", '<b>' + esc(pmsOcc.tag) + '</b>') : '', pmsOcc.syncing ? ' ' + Hx('SayThatAreSyncing9i9v', "that are syncing") : '') + '</p>'
      + (none || (r.rows.length ? '<ol class="pmsoccl">' + r.rows.map((x, i) => pmsOccRow(x, i, r)).join('') + '</ol>' : ''))
      + '<p class="hint">' + icon('lock') + ' ' + Hx('SayReadFromThePricingToolsOnceADayAndKeptOnMenc5vjl', "Read from the pricing tools once a day, and kept on {Mench} for whoever reads the {listing}.") + '</p>' + dlgEnd(''), { pmsoccform: '1' });
    if (r.connections.some(c => c.reading)) pmsOccWait(pmsOcc);
  }
  // While they are being read anew it asks every few seconds whether they still are, for as long as the window is open, and shows them once they are there
  async function pmsOccWait(of) {
    for (let i = 0; i < 80; i++) {
      await new Promise(r => setTimeout(r, 3000)); const d = $('dlg'); if (pmsOcc !== of || !d || !d.open || !d.querySelector('form[data-pmsoccform]')) return;
      const r = await ask('/api/pms/occupancy?only=reading'); if (r && r.ok && !r.reading) return pmsOccOpen(of);
    }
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
  // the changes an administrator approved for it before, as Mench keeps them: who, when and what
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
    dialog(...pmsSetHead(), '<p class="hint">' + Hx('SayThisIsWhatHoldsForThisListingRightNowChangeW1amt', "This is what {} holds for this {listing} right now. Change what you want, then review it. Nothing is sent until somebody who may connect {apps} confirms the change.", esc(r.app)) + '</p>'
      + r.holds.filter(h => h.sets).map(field).join('')
      + (rest.length ? '<dl class="pmspdl">' + rest.map(h => '<dt>' + coverIcon(h.cover, '') + esc(h.name) + '</dt><dd>' + esc(pmsSaid(h.value)) + '</dd>').join('') + '</dl>' : '')
      + pmsChanged(r.changes) + dlgEnd(Tx('SayReviewTheChange', "Review the change")), { pmssetform: conn });
  }
  // the change, old beside new: nothing has been sent, and only whoever may connect apps is offered the button that sends it
  function pmsSetReview(r) {
    pmsSet.seen = Object.fromEntries(r.review.map(c => [c.key, c.from]));
    dialog(...pmsSetHead(), '<p class="hint">' + Hx('SayThisIsTheChangeAsItWouldBeSentToNothingHasBe9css', "This is the change as it would be sent to {}. Nothing has been sent.", esc(r.app)) + '</p>'
      + '<table class="pmspt"><thead><tr><td></td><th>' + esc(menuSay('ChangeColumns', 'now')) + '</th><th>' + esc(menuSay('ChangeColumns', 'after')) + '</th></tr></thead><tbody>' + r.review.map(c => '<tr><th>' + coverIcon(c.cover, '') + esc(c.name) + '</th><td>' + esc(c.from || '—') + '</td><td><b>' + esc(c.to) + '</b></td></tr>').join('') + '</tbody></table>'
      + (r.may ? '<p class="hint">' + icon('arrow-right') + ' ' + Hx('SaySendingItChangesItselfForThisListingAtOnceMe4dmj', "Sending it changes {} itself, for this {listing}, at once. {Mench} then reads the {listing} again and takes over what {} holds.", esc(r.app), esc(r.app)) + '</p>'
        : '<p class="hint">' + icon('lock') + ' ' + Hx('SayOnlyWhoeverMayConnectAppsSendsAChangeAskSome9bbm', "Only whoever may connect {apps} sends a change. Ask somebody who may to open this {listing} here and confirm it.") + '</p>')
      + '<p class="err" role="alert" hidden></p><div class="dlgbtns"><button type="button" class="btn line" data-pmssetback>' + Hx('SayChangeIt', "Change it") + '</button>' + (r.may ? '<button type="button" class="btn" data-pmssetsend>' + Hx('SaySendTo0w8o', "Send to {}", esc(r.app)) + '</button>' : '') + '</div>', {});
  }
  // what the tool took, read back from it, and what it did not
  function pmsSetSent(r) {
    const p = pmsSet;
    dialog(...pmsSetHead(), (r.took.length ? '<p class="pmsrun">' + icon('check') + '<span>' + Hx('SayTookTheChangeAndMenchHoldsItNow05up', "{} took the change, and {Mench} holds it now.", esc(r.app)) + '</span></p><ul class="pmspl">' + r.took.map(c => '<li>' + esc(c.name) + ': ' + esc(c.from || '—') + ' → <b>' + esc(c.to) + '</b></li>').join('') + '</ul>' : '')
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
  // The company a connection imports for: searched by name among the entities of Mench, and one chosen. The ones the
  // member belongs to come first; an administrator may choose any other and is placed under it; anyone else may not.
  const pmsCompanyField = () => '<div class="pmsco" data-pmsco><span class="pmscolabel">' + esc(W('PMSCompanyOf')) + '</span><input type="hidden" name="company" data-pmscoval>'
    + '<div class="pmscochosen" data-pmscochosen hidden></div>'
    + '<input class="field" type="search" data-pmscoq placeholder="' + Hx('SaySearchForTheSpaceByItsName', "Search for the {space} by its name") + '" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="' + Hx('SaySearchForTheSpaceByItsName', "Search for the {space} by its name") + '">'
    + '<div class="pmscol" data-pmscolist aria-live="polite"></div><small>' + Hx('SayWhatThisConnectionBringsInIsReadByTheMembers5h9u', "What this {connection} brings in is read by the {members} of this {space} too. Choose Personal to keep it to yourself.") + '</small></div>';
  /* The spaces a connection belongs to: one or more of those its maker opens, or none, which is theirs alone. A box for each, in
     the tree they stand in, with how many people would read what the connection brings in: the space's own and those of the spaces
     above it (spaces.js). In many spaces, a field finds one, and the ones ticked are said over the list, where a press takes one
     out. One put in the home site's space may serve every site as well: that is asked then, by itself (pmsForAll) */
  let pmsSpaceList = [];
  const pmsSpacesField = () => '<fieldset class="pmssp" data-pmssp><legend>' + esc(W('Workspaces')) + '</legend><div class="pmsspl" data-pmssplist><span class="dim">' + Hx('SayReadingYours3907', "Reading yours…") + '</span></div><small data-pmsspsay aria-live="polite"></small></fieldset>';
  // `now`: the spaces a connection belongs to already, ticked; one its maker is no longer in is listed too, so it can be taken out of it. `fresh`: it is being made now. Somebody in one space alone, which they run, connects for it, until
  // they say otherwise: whoever has just signed up with a company would find nothing of it there else
  async function pmsSpacesFill(now = [], fresh = false) {
    const at = document.querySelector('#dlg [data-pmssplist]'); if (!at) return;
    const r = await get('/api/spaces?reads=1').catch(() => null), list = r && r.ok ? r.list.filter(w => !w.shut && !w.archived) : null, alone = fresh && list && list.length === 1 && list[0].runs ? list : [], on = new Set([...now, ...alone].map(t => t.handle.toLowerCase()));
    if (list) for (const t of now) if (!list.some(w => w.handle.toLowerCase() === t.handle.toLowerCase())) list.push(t);
    if (!document.body.contains(at)) return;
    pmsSpaceList = list || []; reachHeld.clear();
    const say = Tx('SaySearchYourSpaces5g6f', "Search your {} {spaces}", n(pmsSpaceList.length));
    at.innerHTML = !list ? '<span class="dim">' + Hx('SayTheyCouldNotBeReadTheConnectionWillBeYoursAl9aq4', "They could not be read. The {connection} will be yours alone.") + '</span>'
      : !list.length ? '<span class="dim">' + Hx('SayYouBelongToNoneYetSoTheConnectionWillBeYours92lu', "You belong to none yet, so the {connection} will be yours alone.") + '</span>'
      : list.map(w => '<label class="pmsspi" style="--l:' + (w.depth || 0) + '" data-find="' + esc(spaceWords(w.name + ' ' + w.handle)) + '"><input type="checkbox" name="space" value="' + esc(w.handle) + '"' + (on.has(w.handle.toLowerCase()) ? ' checked' : '') + '>' + (coverIcon(w.cover, '') || avatar({ cover: w.cover, name: w.name })) + '<b>' + esc(w.name) + '</b>'
        + (w.under ? '<small class="pmsspup">' + esc(whoWay(w, list)) + '</small>' : '')
        + (w.reach ? '<small class="wcnt">' + icon('user') + n(w.reach.in + w.reach.above) + '</small>' : '') + '</label>').join('') + '<span class="dim" data-pmsspnone hidden></span>';
    if (alone.length && at.closest('form')) pmsFoldSay(at.closest('form'), 'spaces', esc(alone[0].name));
    if (pmsSpaceList.length > spaceMany()) at.insertAdjacentHTML('beforebegin', '<div class="wfind">' + icon('search') + '<input type="search" data-pmsspq autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="search" placeholder="' + esc(say) + '" aria-label="' + esc(say) + '"></div><div class="pmschips" data-pmsspon></div>');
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
      if (!(await sure(Tx('SayTakeOutOf6zo0', "Take {} out of {}?", name, from), Tx('SayTakeItOut', "Take it out"), [r.lost ? Tx('SayCanNoLongerReadWhatItBringsIn6ikf', "{} can no longer read what it brings in.", who) : Tx('SayWhoeverReadsWhatItBringsInStillWill1c6c', "Whoever reads what it brings in still will."), r.platform ? Tx('SayEverySiteUsesItNowThatStops8he9', "Every {site} uses it now. That stops.") : '', Tx('SayWhatItBroughtInStaysOnMench8ni5', "What it brought in stays on {Mench}.")].filter(Boolean).join(' ')))) { go.disabled = false; return; }
      r = await send(spaces, { confirmed: true });
    }
    go.disabled = false;
    if (!r || !r.ok) return sayIn(f, (r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"));
    $('dlg').close(); render(); if (r.already) return;
    toast((spaces.length ? Tx('SayBelongsTo6se6', "{} belongs to {}", name, whoList(called)) : Tx('SayIsYoursAlone63q3', "{} is yours alone", name)) + (r.gained ? '. ' + (r.gained === 1 ? Tx('Say1MorePersonReadsWhatItBringsIn67hb', "1 more person reads what it brings in") : Tx('SayMorePeopleReadWhatItBringsIn4q9e', "{} more people read what it brings in", n(r.gained))) : ''),
      async () => { const back = await send(was, { confirmed: true }); toast(back && back.ok ? Tx('SayIsAsItWas7dfy', "{} is as it was", name) : (back && back.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again")); render(); }, Tx('SayUndo', "Undo"));
    if (r.every && await pmsForAll(handle, name, r.every)) render();
  });
  let pmsCoAsked = 0;
  async function pmsCompanySearch(box) {
    const input = box.querySelector('[data-pmscoq]'), list = box.querySelector('[data-pmscolist]'), asked = ++pmsCoAsked;
    const r = await get('/api/pms/companies?q=' + encodeURIComponent(input.value.trim())).catch(() => null);
    if (asked !== pmsCoAsked || !list.isConnected) return;      // a later search has been asked since
    if (!r || !r.ok) { list.innerHTML = '<p class="hint">' + esc((r && r.error) || Tx('SayTheSpacesCouldNotBeRead', "The {spaces} could not be read")) + '</p>'; return; }
    list.innerHTML = r.companies.length ? r.companies.map(c => '<button type="button" class="pmscoi" data-pmscopick="' + esc(c.handle) + '" data-name="' + esc(c.name) + '" data-cover="' + esc(c.cover) + '" data-belongs="' + (c.belongs ? '1' : '') + '"' + (c.can ? '' : ' disabled') + '>'
        + '<span class="pmscoic">' + (coverIcon(c.cover, '') || avatar({ cover: c.cover, name: c.name })) + '</span><span><b>' + esc(c.name) + '</b> <small>@' + esc(c.handle) + '</small><small>' + (c.belongs ? Hx('SayYouBelongToIt', "You belong to it") : c.can ? Hx('SayYouAreNotUnderItYetChoosingItPlacesYouThere088v', "You are not under it yet: choosing it places you there") : Hx('SayYouDoNotBelongToItWhoeverRunsItPlacesYouUnde44lb', "You do not belong to it: whoever runs it places you under it first")) + '</small></span></button>').join('')
      : '<p class="hint">' + (r.typed ? (given('MayStartSpaces') ? Hx('SayNoSpaceIsCalledThatMakeOneInSpacesOrChoosePe0x60', "No {space} is called that. Make one in {Spaces}, or choose Personal.") : Hx('SayNoSpaceIsCalledThatChooseOneYouAreInOrPerson0zei', "No {space} is called that. Choose one you are in, or Personal.")) : Hx('SayTypeTheNameOfTheSpaceTheOnesYouBelongToAreOf9mwu', "Type the name of the {space}. The ones you belong to are offered first.")) + '</p>';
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
      + (pick.dataset.belongs ? '' : '<small>' + Hx('SayYouAreNotUnderYetSavingPlacesYouUnderIt3slf', "You are not under @{} yet. Saving places you under it.", esc(pick.dataset.pmscopick)) + '</small>');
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
    dialog(W('PMSCompanyOf') + ': ' + name, coverIcon((word('PMSCompanyOf') || {}).cover, 'user'), '<p class="hint">' + esc(ofItself('PMSCompanyOf')) + '</p>' + pmsCompanyField() + dlgEnd(W('PMSCompanyOf')), { pmscoform: handle });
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
    const anew = e.target.closest('[data-pmsrenew]'), takes = e.target.closest('[data-pmstake]'), one = (anew || takes) && [...(pmsSeen.connections || []), ...(pmsSeen.shared || [])].find(c => c.handle === (anew ? anew.dataset.pmsrenew : takes.dataset.pmstake));
    if (one && anew) return pmsOpen(one.pms.handle, { handle: one.handle, name: one.name, renew: true });
    const ends = e.target.closest('[data-pmsfinish]'), left = ends && (pmsSeen.connections || []).find(c => c.handle === ends.dataset.pmsfinish); if (left) return pmsOpen(left.pms.handle, { handle: left.handle, name: left.name, kept: left.kept });
    const redo = e.target.closest('[data-pmsagain]'); if (redo) { if (redo.disabled) return; redo.disabled = true; const r = await post('/api/pms/again', { connection: redo.dataset.pmsagain }).catch(() => null); if (!r || !r.ok) { redo.disabled = false; return toast((r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again")); } return render(); }
    const words = e.target.closest('[data-pmspaste]'); if (words) { try { await navigator.clipboard.writeText(words.parentElement.querySelector('pre').textContent); toast(Tx('SayCopied', "Copied")); } catch (err) { toast(Tx('SayCopyingIsNotAllowedHere', "Copying is not allowed here")); } return; }
    if (one && takes) return pmsTakes(one);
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
      const c = pmsSeen && pmsSeen.connections.find(x => x.handle === rm.dataset.pmsremove), held = ((c && c.totals && c.totals.kinds) || []).map(k => n(k.n) + ' ' + k.name).join(', ');      // what it brought in goes with it where that is ticked, and is asked about once more
      const so = await sure(Tx('SayRemove0tja', "Remove {}?", rm.dataset.name), W('PMSRemove'), Tx('SayItStopsSyncingAndItsCredentialsAndTokenAreRe4v35', "It stops syncing, and its {credentials} and token are removed. What it brought in stays on {Mench}."), false, held && Tx('SayRemoveWhatItBroughtInAsWell', "Remove what it brought in as well"));
      if (!so || (so === 'also' && !(await sure(Tx('SayRemoveWhatItBroughtInAsWell7x4q', "Remove what it brought in as well?"), Tx('SayRemoveAllOfIt', "Remove all of it"), Tx('SayItBroughtInWhatYouAndOthersWroteAboutThemSta6i40', "It brought in: {}. What you and others wrote about them stays, without their names. This cannot be undone.", held))))) return;
      const r = await post('/api/pms/remove', { connection: rm.dataset.pmsremove, confirmed: true, all: so === 'also' || undefined }).catch(() => null);
      if (!r || !r.ok) return toast((r && r.error) || Tx('SayItWasNotRemoved', "It was not removed"));
      toast(r.leaving ? Tx('SayWasRemovedWhatItBroughtInGoesTooWhichCanTake5ejy', "{} was removed. What it brought in goes too, which can take a while", rm.dataset.name) : Tx('SayWasRemoved6f33', "{} was removed", rm.dataset.name)); render();
    }
  });

