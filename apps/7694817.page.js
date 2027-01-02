  /* Distill (apps/7694817.js): one of a member's models reads what they point at (an intent by its #hashtag, with the
     conversation or the document it is in; a web address; words they paste) and breaks it into facts, decisions, tasks and
     open questions, with the people, places and things they are about. It is asked only at their press: what would be read,
     about how many tokens that is and which model is asked are shown first. All of it is theirs to tick: a piece kept is an
     intent of theirs, a name kept is an entity that is on Mench already or one of their own, and what is kept references the
     entities it is about. Everything the page shows is drawn from `ds`, since the page is drawn again each time Mench
     moves. A call is read as well: a recording of it, or its words (apps/7694817.calls.js). What was said is written down as
     notes, which are kept whole, and promises, each a task for whom its member chooses. */
  const ds = { data: null, pre: null, one: null, busy: '', said: '', from: '', to: '', call: false, day: '', names: '' };      // (call: what is read is a call, of that day, with those people in it)
  const dsKind = k => k === 'fact' ? Tx('SayFact', "Fact") : k === 'decision' ? Tx('SayDecision', "Decision") : k === 'task' ? Tx('SayTask', "{Task}") : Tx('SayOpenQuestion', "Open question");
  const dsFrom = (s, call = false) => s.kind === 'intent' ? (s.intent ? '<a class="u" href="/' + esc(s.intent) + '">#' + esc(s.intent) + '</a>' : Hx('SayAnIntentThatIsGone', "{An intent} that is gone")) : ((what) => (s.intent ? '<a class="u" href="' + appOn('doc', s.intent) + '">' + what + '</a>' : '<span>' + what + '</span>'))(s.kind === 'web' ? esc(s.url) : call ? Hx('SayAllThatWasSaid', "All that was said") : Hx('SayWordsYouPasted', "Words you pasted"));      // (a document only they read: opened as one)
  // what helps to write a call down: the day it was, and who was there
  const dsCall = () => fl('dsday', Tx('SayWhenItWas', "When it was"), '<input class="field" id="dsday" name="day" type="date" value="' + esc(ds.day || dayOf(new Date())) + '">')
    + fl('dsnames', Tx('SayWhoWasThere', "Who was there"), '<input class="field" id="dsnames" name="names" maxlength="' + longest('CharactersInAPiece') + '" autocomplete="off" value="' + esc(ds.names) + '" placeholder="' + Hx('SayTheNamesOfPeopleAndCompaniesAsTheyAreWritten1wdq', "The names of people and companies, as they are written") + '">');
  const dsKept = () => { for (const k of ['day', 'names']) if ($('ds' + k)) ds[k] = $('ds' + k).value.trim(); };      // (what was typed there outlives the next drawing)
  function dsPre(p) {
    if (p.length) return '<div class="agnew kspre dspre"><h2 class="sec"><span>' + Hx('SayARecordingOf8e3q', "A recording of {}", esc(p.length)) + '</span></h2>'
      + (p.by ? '<p class="ksn">' + Hx('SayPutsItIntoWordsThenWritesDownWhatMattersAndW45iq', "{} puts it into words{}. Then {} writes down what matters and who promised what. Both are paid with your own keys.", '<b>' + esc(p.by) + '</b>', p.dollars ? ' ' + Hx('SayAbout3g68', "(about {})", cxCost(p.dollars)) : '', '<b>' + esc(p.model.name) + '</b>') + '</p>' : '<p class="err">' + Hx('SayConnectChatGPTWithYourOwnKeyFirstItPutsTheRe6tqs', "Connect {ChatGPT} with your own key first: it puts the recording into words") + '</p>')
      + dsCall() + '<p class="hint">' + icon('lock') + ' ' + Hx('SayOnlyWhatWasSaidIsKeptOfItLockedAndYouAloneCa36rb', "Only what was said is kept of it, locked, and you alone can open it. Use only a recording that everybody in it knows of.") + '</p>'
      + '<p class="err" data-msg role="alert">' + esc(ds.said) + '</p>' + (ds.busy ? '<p class="ksbusy" role="status">' + icon('spinner') + ' ' + esc(ds.busy) + '</p>' : '')
      + '<div class="dlgbtns"><button type="button" class="btn line" data-dscancel' + (ds.busy ? ' disabled' : '') + '>' + Hx('SayCancel', "Cancel") + '</button><button type="button" class="btn" data-dsgo' + (ds.busy || !p.by ? ' disabled' : '') + '>' + Hx('SayWriteItDown', "Write it down") + '</button></div></div>';
    return '<div class="agnew kspre dspre"><h2 class="sec"><span>' + Hx('SayToBeRead', "To be read") + '</span></h2>'
      + '<p class="ksn"><b>' + esc(p.title || '') + '</b></p>'
      + '<p class="ksn"><span class="dim">' + (p.kind === 'intent' ? (p.intents === 1 ? Hx('Say1Intent2zao', "1 {intent}") : Hx('SayIntents0htp', "{} {intents}", n(p.intents))) + ', ' : '') + Hx('SayCharactersAboutTokensToRead7n9n', "{} characters, about {} tokens to read", n(p.chars), n(p.tokens)) + '</span></p>'
      + '<p class="ksn">' + Hx('SayOneQuestionToPaidWithYourOwnKeyWhatItTakesIs2qux', "One question to {}, paid with your own key. What it takes is written on the {intent} it makes.", '<b>' + esc(p.model.name) + '</b>') + (p.model.dflt ? ' <span class="dim">' + Hx('SayItIsYourDefaultAIModel72o7', "It is your default {AI model}.") + '</span>' : '') + '</p>'
      + (p.kind === 'intent' ? '' : '<p class="ksn"><span class="dim">' + Hx('SayItIsKeptAsADocumentThatIsLimitedToYouSoEachP813k', "It is kept as a document that is limited to you, so each piece leads back to it.") + '</span></p>')
      + (p.cut ? '<p class="err">' + Hx('SayItIsLongerThanOneReadingTakesTheFirstCharact8j1s', "It is longer than one reading takes: the first {} characters are read, and the rest is left out.", n(p.chars)) + '</p>' : '')
      + (p.limited ? '<p class="hint">' + icon('lock') + ' ' + Hx('SayNotEveryoneCanReadThisWhatYouKeepFromItIsLim4rbc', "Not everyone can read this. What you keep from it is limited to you.") + '</p>' : '')
      + (ds.call ? dsCall() : '') + '<blockquote class="kssample">' + esc(p.sample) + (p.chars > p.sample.length ? ' …' : '') + '</blockquote>'
      + '<p class="err" data-msg role="alert">' + esc(ds.said) + '</p>' + (ds.busy ? '<p class="ksbusy" role="status">' + icon('spinner') + ' ' + esc(ds.busy) + '</p>' : '')
      + '<div class="dlgbtns"><button type="button" class="btn line" data-dscancel' + (ds.busy ? ' disabled' : '') + '>' + Hx('SayCancel', "Cancel") + '</button><button type="button" class="btn" data-dsgo' + (ds.busy ? ' disabled' : '') + '>' + Hx('SayDistillIt', "Distill it") + '</button></div></div>';
  }
  // One of the people, places and things the pieces are about: which entity it is, or a new one with a line of its member's own. What a model said of
  // it stands beside the empty line where the words it read are not open to everyone, since an entity is
  function dsWho(o, x) {
    const sure = x.found.length === 1 || (x.found[0] && x.found[0].named && !(x.found[1] && x.found[1].named)), may = x.found.length || o.mayMake;
    const pick = x.found.length ? '<select class="field" name="use-' + x.n + '" aria-label="' + esc(W('WhichSourceItIs')) + '">' + (sure ? '' : '<option value="?">' + esc(menuSay('WhichSourceItIs', 'ask')) + '</option>') + x.found.map((f, i) => '<option value="' + esc(f.handle) + '"' + (sure && !i ? ' selected' : '') + '>@' + esc(f.handle) + (f.says ? ' · ' + esc(f.says.slice(0, 70)) : '') + '</option>').join('') + (o.mayMake ? '<option value="">' + esc(menuSay('WhichSourceItIs', 'make')) + '</option>' : '') + '</select>' : '';
    return '<li class="dsp dswho' + (x.kept ? ' kept' : '') + '"><label><input type="checkbox" name="who" value="' + x.n + '"' + (x.kept ? ' checked disabled' : may ? '' : ' disabled') + '><span class="dsk">' + esc(x.kind.name) + '</span><span class="dst"><b>' + esc(x.name) + '</b>' + (x.says && (x.kept || x.found.length || o.limited || !o.mayMake) ? ' <span class="dim">' + esc(x.says) + '</span>' : '') + '</span></label>'
      + (x.kept ? '<a class="u dskept" href="/@' + esc(x.kept) + '">@' + esc(x.kept) + '</a>'
        : '<div class="dsas">' + pick + (o.mayMake ? '<input class="field" name="says-' + x.n + '" maxlength="' + longest('CharactersAboutANameFound') + '" autocomplete="off" value="' + (o.limited ? '' : esc(x.says)) + '" placeholder="' + Hx('SayWhatItIsForEveryoneToRead5av3', "What it is, for everyone to read") + '"' + (x.found.length ? ' hidden' : '') + '>' : x.found.length ? '' : '<span class="dim">' + Hx('SayNotOnMenchYetNewEntitiesAreMadeByAdministrat155o', "Not on {Mench} yet. New {entities} are made by {administrators} here.") + '</span>') + '</div>') + '</li>';
  }
  // A call written down: its notes, and who promised what, each to be made a task for whom its member says
  function dsPromise(o, p) {
    return '<li class="dsp dsprom' + (p.kept ? ' kept' : '') + '"><label><input type="checkbox" name="pick" value="' + p.n + '"' + (p.kept ? ' checked disabled' : '') + '><span class="dsk">' + esc(p.who || Tx('SaySomebody', "Somebody")) + '</span><span class="dst">' + esc(p.text) + (p.at ? ' <small class="dim">' + Hx('SayAt6d5z', "at {}", esc(p.at)) + '</small>' : '') + '</span></label>'
      + (p.kept ? '<a class="u dskept" href="' + appOn('tasks', p.kept) + '">' + Hx('SayOpenTheTask', "Open the {task}") + '</a>'
        : '<div class="dsas"><select class="field" name="to-' + p.n + '" aria-label="' + Hx('SayWhoDoesIt', "Who does it") + '"><option value="">' + Hx('SayForNobodyYet', "For nobody yet") + '</option>' + o.people.map(u => '<option value="' + esc(u.handle) + '"' + (u.handle === p.to ? ' selected' : '') + '>' + esc(u.name) + '</option>').join('') + '</select><input class="field" type="date" name="day-' + p.n + '" value="' + esc(p.by || '') + '" aria-label="' + Hx('SayByWhen', "By when") + '"></div>') + '</li>';
  }
  function dsCallOne(o) {
    const notes = o.pieces.filter(p => p.kind !== 'task'), said = o.pieces.filter(p => p.kind === 'task'), open = (notes.length && !o.notes) || said.some(p => !p.kept);
    return '<form class="agnew kspre dsone" data-dskeep="' + esc(o.intent) + '" data-dscall novalidate><h2 class="sec"><span>' + esc(o.title) + '</span></h2>'
      + '<p class="dim ksfrom">' + icon('phone') + ' ' + dsFrom(o.source, true) + ' · ' + Hx('SayWrittenDownBy54ht', "written down by {}", '<a class="u" href="/@' + esc(o.by.handle) + '">' + esc(o.by.name) + '</a>') + ' · <a class="u" href="/' + esc(o.intent) + '">' + Hx('SayWhatItTook50cb', "what it took") + '</a></p>'
      + (notes.length ? '<h3 class="dsh">' + Hx('SayWhatWasSaid', "What was said") + '</h3><ul class="dsnotes">' + notes.map(p => '<li>' + esc(p.text) + '</li>').join('') + '</ul>' + (o.notes ? '<p class="dim">' + icon('check') + ' ' + Hx('SayKept7fsg', "Kept: {}", '<a class="u" href="/' + esc(o.notes) + '">#' + esc(o.notes) + '</a>') + '</p>' : '') : '')
      + '<h3 class="dsh">' + Hx('SayWhoPromisedWhat', "Who promised what") + '</h3>' + (said.length ? '<ul class="dsps">' + said.map(p => dsPromise(o, p)).join('') + '</ul>' : '<p class="dim">' + Hx('SayNobodyPromisedAnythingInIt9pt6', "Nobody promised anything in it.") + '</p>')
      + (open ? ctxAbout(ds.data.abouts, ds.about) + '<p class="hint">' + Hx('SayEachPromiseYouTickBecomesATaskKeptForASpaceY48jb', "Each promise you tick becomes {a task}. Kept for {a space} you are in, its {members} read what was said and the {tasks}; kept for anything else, you alone do. Nobody who was in the call is written to.") + '</p>' : '')
      + '<p class="err" data-msg role="alert"></p><div class="dlgbtns"><button type="button" class="btn line" data-dsclose>' + Hx('SayClose', "Close") + '</button>' + (open ? '<button class="btn">' + (notes.length && !o.notes ? Hx('SayKeepWhatWasSaidAndWhatIsTicked7eqj', "Keep what was said, and what is ticked") : Hx('SayKeepWhatIsTicked', "Keep what is ticked")) + '</button>' : '') + '</div></form>';
  }
  function dsOne(o) {
    if (o.call) return dsCallOne(o);
    const open = o.pieces.filter(p => !p.kept).length + o.about.filter(x => !x.kept).length;
    return '<form class="agnew kspre dsone" data-dskeep="' + esc(o.intent) + '" novalidate><h2 class="sec"><span>' + esc(o.title) + '</span></h2>'
      + '<p class="dim ksfrom">' + icon(o.source.kind === 'web' ? 'globe' : o.source.kind === 'intent' ? 'comments' : 'paste') + ' ' + dsFrom(o.source) + ' · ' + Hx('SayReadBy4n9h', "read by {}", '<a class="u" href="/@' + esc(o.by.handle) + '">' + esc(o.by.name) + '</a>') + ' · <a class="u" href="/' + esc(o.intent) + '">' + Hx('SayWhatItTook50cb', "what it took") + '</a></p>'
      + (o.pieces.length ? '<ul class="dsps">' + o.pieces.map(p => '<li class="dsp' + (p.kept ? ' kept' : '') + '"><label><input type="checkbox" name="pick" value="' + p.n + '"' + (p.kept ? ' checked disabled' : '') + '><span class="dsk dsk-' + esc(p.kind) + '">' + esc(dsKind(p.kind)) + '</span><span class="dst">' + esc(p.text) + '</span></label>'
          + (p.kept ? '<a class="u dskept" href="/' + esc(p.kept) + '">' + Hx('SayKept', "Kept") + '</a>' : '') + '</li>').join('') + '</ul>'
        : '<p class="dim">' + Hx('SayItFoundNothingWorthKeepingInWhatItRead8fve', "It found nothing worth keeping in what it read.") + '</p>')
      + (o.about.length ? '<h3 class="dsh">' + Hx('SayPeoplePlacesAndThingsInIt2d2h', "People, places and things in it") + '</h3><ul class="dsps">' + o.about.map(x => dsWho(o, x)).join('') + '</ul>'
        + (o.about.some(x => !x.kept) ? '<p class="hint">' + (o.limited ? icon('lock') + ' ' + Hx('SayAnEntityIsOpenToEveryoneAndWhatWasReadHereIs0y74', "{An entity} is open to everyone, and what was read here is not. Tick only who and what may be named. The line beside it is written only as you type it.") : Hx('SayAnEntityIsOpenToEveryoneItsNameAndTheLineBes7h53', "{An entity} is open to everyone: its name, and the line beside it. What you keep about it is {an intent}, read by whom you choose below.")) + '</p>' : '') : '')
      + (open ? ctxAbout(ds.data.abouts, ds.about) : '') + (open ? (o.limited ? '<p class="hint">' + icon('lock') + ' ' + Hx('SayWhatItReadIsNotOpenToEveryoneSoWhatYouKeepIs15f8', "What it read is not open to everyone, so what you keep is limited to you.") + '</p>'
          : fl('dsalone', W('WhoCanReadIt'), '<select class="field" id="dsalone" name="alone">' + menuOpts('WhoCanReadIt', '1') + '</select>',
            Hx('SayAnAIModelIsToldWhatYouKeepOnlyWhereEverybody72rp', "{An AI model} is told what you keep only where everybody who will read the answer may read it too.")))
        + '<p class="hint">' + Hx('SayEachPieceIsKeptAsAnIntentAboutThatEntityATas7byq', "Each piece is kept as {an intent} about that {entity}; {a task} is kept as {a task}.") + (o.about.length ? ' ' + Hx('SayEachReferencesThePeoplePlacesAndThingsItIsAb4s4i', "Each references the people, places and things it is about, if you ticked them now or before.") : '') + (o.source.kind === 'intent' ? ' ' + Hx('SayEachLeadsBackToTheIntentThatWasRead0bey', "Each leads back to the {intent} that was read.") : '') + '</p>' : '')
      + '<p class="err" data-msg role="alert"></p><div class="dlgbtns"><button type="button" class="btn line" data-dsclose>' + Hx('SayClose', "Close") + '</button>' + (open ? '<button class="btn">' + Hx('SayKeepWhatIsTicked', "Keep what is ticked") + '</button>' : '') + '</div></form>';
  }
  function dsHtml(d) {
    const model = d.connected ? agModel(ds.to, d.choices, 'id="dsto" name="to" aria-label="' + Hx('SayTheModelThatReads', "The {model} that reads") + '"') : '';
    return appHead('Distill') + (d.app.about ? '<p class="note dim">' + esc(d.app.about) + '</p>' : '')
      + '<div class="ags">' + (ds.one ? dsOne(ds.one) : ds.pre ? dsPre(ds.pre) : '<form class="agnew dsnew" data-dsread novalidate><h2 class="sec"><span>' + Hx('SayDistillSomething', "Distill something") + '</span></h2>'
        + fl('dsfrom', Tx('SayWhatToRead', "What to read"), '<textarea class="field" id="dsfrom" name="from" rows="3" maxlength="' + d.most.paste + '" placeholder="' + Hx('SayTheHashtagOfAnIntentAWebAddressOrTheWordsThe3p1j', "The #{hashtag} of {an intent}, a web address, or the words themselves") + '">' + esc(ds.from) + '</textarea>',
          Hx('SayAnIntentIsReadWithTheConversationOrTheDocume0aq1', "{An intent} is read with the {conversation} or the document it is in. Nothing is asked of {a model} until you have seen what will be read."))
        + (!d.calls ? '' : '<div class="dsrec"><button type="button" class="btn small line" data-dsrec' + (d.connected && !ds.busy ? '' : ' disabled') + '>' + icon('microphone') + ' ' + Hx('SayChooseARecordingOfACall', "Choose a recording of a call") + '</button><input type="file" id="dsrec" accept="audio/*,video/*" hidden><label class="saptick"><input type="checkbox" name="call"' + (ds.call ? ' checked' : '') + '><span>' + Hx('SayTheseAreTheWordsOfACall', "These are the words of a call") + '</span></label></div>')
        + (d.connected ? fl('dsto', Tx('SayReadBy', "Read by"), model) : '<p class="hint">' + Hx('SayItReadsOnceYouHaveConnectedAnAIModelWithYour91p6', "It reads once you have connected {an AI model} with your own key in {}.", '<a href="' + urlOf('pms') + '#aimodels">' + esc(W(APP_VIEWS.pms)) + '</a>') + '</p>')
        + '<p class="err" data-msg role="alert">' + esc(ds.said) + '</p>' + (ds.busy ? '<p class="ksbusy" role="status">' + icon('spinner') + ' ' + esc(ds.busy) + '</p>' : '')
        + '<div class="dlgbtns"><button class="btn line"' + (d.connected && !ds.busy ? '' : ' disabled') + '>' + Hx('SaySeeWhatWillBeRead', "See what will be read") + '</button></div></form>')
      + '<h2 class="sec"><span>' + Hx('SayYourDistillations', "Your distillations") + '</span></h2>'
      + (d.list.length ? d.list.map(x => '<article class="agc ksd" data-dsdoc="' + esc(x.intent) + '"><div class="agh"><span class="agi">' + icon('filter') + '</span><div class="agn"><b>' + esc(x.title) + '</b>'
          + '<p class="dim ksfrom">' + icon(x.call ? 'phone' : x.source.kind === 'web' ? 'globe' : x.source.kind === 'intent' ? 'comments' : 'paste') + ' ' + dsFrom(x.source, x.call) + '</p></div></div>'
          + '<div class="agr aga"><span class="dim">' + (x.pieces === 1 ? Hx('Say1Piece2sqq', "1 piece") : Hx('SayPieces4b90', "{} pieces", n(x.pieces))) + ' · ' + Hx('SayKept5zx5', "{} kept", n(x.kept)) + ' · ' + esc(x.by.name) + '</span><span>'
          + '<button type="button" class="btn small line" data-dsopen="' + esc(x.intent) + '">' + icon('list-check') + ' ' + Hx('SayOpen', "Open") + '</button> <button type="button" class="btn small line" data-dsremove="' + esc(x.intent) + '">' + icon('xmark') + ' ' + Hx('SayTakeOffTheList', "Take off the list") + '</button></span></div></article>').join('')
        : empty(Tx('SayYouHaveDistilledNothingYet', "You have distilled nothing yet"), Tx('SayPointItAtAnIntentAWebPageOrWordsOneOfYourMod1pml', "Point it at {an intent}, a web page or words. One of your {models} reads it and hands you the pieces worth keeping.")))
      + '<p class="hint">' + Hx('SayAFileIsDistilledOnceItIsADocumentIn752o', "A file is distilled once it is a document in {}.", '<a class="u" href="' + appOn('knowledgesources', ctxFrom() && '@' + ctxFrom()) + '">' + esc(W('KnowledgeSources')) + '</a>') + '</p></div>';
  }
  views.distill = async () => {
    if (!ME) return signInFirst();
    document.title = W('Distill') + ' | ' + SITE.name;
    const r = await get('/api/distill' + (ctxFrom() ? '?of=' + encodeURIComponent(ctxFrom()) : '')).catch(e => ({ ok: false, error: e.message }));
    if (!r || !r.ok) return appHead('Distill') + empty(Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"), (r && r.error) || '');
    ds.data = r;
    return dsHtml(r);
  };
  // what was asked for on the way through its form on Mench: what will be read is shown here before a model is asked (apps/6016312.trees.js)
  const dsWalked = (body, r) => { Object.assign(ds, { from: body.from, to: body.to || '', pre: r, one: null, said: '' }); go(urlOf('distill')); };
  const dsAgain = async () => { dsKept(); const y = window.scrollY; await render(); window.scrollTo(0, y); };
  const dsSend = async body => { const r = await post('/api/distill', body).catch(() => null); if (!r || (!r.ok && !r.ask)) return { ok: false, error: (r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again") }; return r; };
  // A recording is sent, and how long it is and what it takes is shown before anybody is asked
  const dsTake = async file => {
    if (!SITE.uploads) return; if (file.size > SITE.uploads.video) { ds.said = Tx('SayThatFileIsTooLargeARecordingCanBeUpToMBItsSo4sjb', "That file is too large: a recording can be up to {} MB. Its sound alone is much smaller.", Math.round(SITE.uploads.video / 1048576)); return dsAgain(); }
    Object.assign(ds, { said: '', pre: null, one: null, call: true, busy: Tx('SaySendingTheRecording', "Sending the recording") }); await dsAgain();
    const r = await sendFile(file, part => { const p = document.querySelector('.ksbusy'); if (p && ds.busy) p.lastChild.textContent = ' ' + Tx('SaySendingTheRecording2poq', "Sending the recording: {}%", Math.round(part * 100)); }, true, true, false, true); if (!r.ok) { Object.assign(ds, { busy: '', said: r.error }); return dsAgain(); }
    ds.from = '@' + r.handle; ds.busy = Tx('SayLookingAtHowLongItIs', "Looking at how long it is"); await dsAgain(); const at = await dsSend({ do: 'read', from: ds.from, to: ds.to }); ds.busy = ''; if (!at.ok) Object.assign(ds, { from: '', said: at.error }); else ds.pre = at; return dsAgain();
  };
  const dsOpen = async tag => { const r = await get('/api/distill?intent=' + encodeURIComponent(tag)).catch(() => null); if (!r || !r.ok || !r.one) { toast((r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again")); return false; } ds.one = r.one; ds.pre = null; return true; };
  document.addEventListener('click', async e => {
    const cancel = e.target.closest('[data-dscancel]'), rec = e.target.closest('[data-dsrec]'), go = e.target.closest('[data-dsgo]'), close = e.target.closest('[data-dsclose]'), open = e.target.closest('[data-dsopen]'), rm = e.target.closest('[data-dsremove]');
    if (!ds.data || !(cancel || go || close || open || rm || rec)) return;
    e.preventDefault(); if (ds.busy) return;
    if (rec) return $('dsrec').click();
    if (cancel) { if (ds.pre && ds.pre.length) ds.from = ''; ds.pre = null; ds.said = ''; return dsAgain(); }
    if (close) { ds.one = null; return dsAgain(); }
    if (open) { if (await dsOpen(open.dataset.dsopen)) { await dsAgain(); const f = document.querySelector('form[data-dskeep]'); if (f) f.scrollIntoView({ block: 'start' }); } return; }
    if (go) {                                                // the one press that asks a model: pressed once, and said while it reads
      ds.said = ''; dsKept(); ds.busy = ds.pre.length ? Tx('SayPutsItIntoWordsWhichCanTakeSomeMinutes8bkw', "{} puts it into words, which can take some minutes", ds.pre.by) : Tx('SayIsReading1xpj', "{} is reading", ds.pre.model.name); await dsAgain();
      const r = await dsSend({ do: 'distill', from: ds.from, to: ds.to, ...(ds.call ? { call: true, day: ds.day, names: ds.names } : {}) }); ds.busy = '';
      if (!r.ok) { ds.said = r.error; return dsAgain(); }
      Object.assign(ds, { from: '', pre: null, call: false, names: '', day: '' }); await dsOpen(r.intent); return dsAgain();
    }
    if (rm.disabled) return; rm.disabled = true;
    const first = await dsSend({ do: 'remove', intent: rm.dataset.dsremove });
    if (!first.ok && !first.ask) { toast(first.error); return dsAgain(); }
    if (first.ask && !(await sure(first.ask, Tx('SayTakeItOff', "Take it off")))) { rm.disabled = false; return; }
    const r = first.ask ? await dsSend({ do: 'remove', intent: rm.dataset.dsremove, confirmed: true }) : first;
    if (ds.one && ds.one.intent === rm.dataset.dsremove) ds.one = null;
    toast(r.ok ? Tx('SayTakenOffYourList', "Taken off your list") : r.error); return dsAgain();
  });
  document.addEventListener('change', e => { if (e.target.id === 'dsrec' && e.target.files && e.target.files[0]) return void dsTake(e.target.files[0]); if (e.target.name === 'call' && e.target.closest('form[data-dsread]')) { ds.call = e.target.checked; return; } const f = e.target.closest ? e.target.closest('form[data-dskeep]') : null; if (!f) return;
    const msg = f.querySelector('[data-msg]'), use = /^use-(\d+)$/.exec(e.target.name || ''); if (msg) msg.textContent = '';      // a tick answers "tick the pieces to keep"
    if (use) { const says = f.elements['says-' + use[1]], tick = [...f.querySelectorAll('input[name="who"]')].find(i => i.value === use[1]); if (says) says.hidden = e.target.value !== ''; if (tick) tick.checked = e.target.value !== '?'; } });      // which entity it is said: ticked with it, and a new one asks for its line
  document.addEventListener('submit', async e => {
    const read = e.target.matches && e.target.matches('form[data-dsread]') ? e.target : null, keep = e.target.matches && e.target.matches('form[data-dskeep]') ? e.target : null;
    if (!read && !keep) return;
    e.preventDefault(); if (!ds.data || ds.busy) return;
    if (read) {
      ds.from = read.elements.from.value.trim(); ds.to = read.elements.to ? read.elements.to.value : ''; if (!ds.from) return read.elements.from.focus();
      ds.said = ''; ds.busy = Tx('SayLookingAtWhatWillBeRead', "Looking at what will be read"); await dsAgain();
      const r = await dsSend({ do: 'read', from: ds.from, to: ds.to }); ds.busy = '';
      if (!r.ok) ds.said = r.error; else ds.pre = r;
      return dsAgain();
    }
    const msg = keep.querySelector('[data-msg]'), btn = keep.querySelector('button.btn:not(.line)'), picks = [...keep.querySelectorAll('input[name="pick"]:checked:not(:disabled)')].map(i => Number(i.value));
    const about = [...keep.querySelectorAll('input[name="who"]:checked:not(:disabled)')].map(i => { const use = keep.elements['use-' + i.value], says = keep.elements['says-' + i.value]; return { n: Number(i.value), use: use ? use.value : '', says: says ? says.value.trim() : '' }; }), which = about.find(x => x.use === '?');
    if (!btn || btn.disabled) return; const of = keep.elements.about ? ds.about = keep.elements.about.value : '', call = keep.dataset.dscall !== undefined, field = (k, v) => (keep.elements[k + '-' + v] || { value: '' }).value;
    if (which) { msg.textContent = Tx('SayChooseWhichItIs8foo', "Choose which {} it is", ds.one.about.find(x => x.n === which.n).name); return; }
    if (!picks.length && !about.length && !(call && !ds.one.notes)) { msg.textContent = Tx('SayTickThePiecesToKeep', "Tick the pieces to keep"); return; }
    btn.disabled = true; msg.textContent = '';
    const r = await dsSend(call ? { do: 'keep', intent: keep.dataset.dskeep, notes: !ds.one.notes, picks: picks.map(v => ({ n: v, to: field('to', v), day: field('day', v) })), of } : { do: 'keep', intent: keep.dataset.dskeep, picks, about, of, alone: keep.elements.alone ? keep.elements.alone.value === '1' : true });
    if (!r.ok) { btn.disabled = false; msg.textContent = r.error; return; }
    toast([r.kept || !r.entities ? (r.kept === 1 ? Tx('Say1PieceKept6tus', "1 piece kept") : Tx('SayPiecesKept860e', "{} pieces kept", n(r.kept))) : '', r.entities ? (r.entities === 1 ? Tx('Say1EntityKept729l', "1 {entity} kept") : Tx('SayEntitiesKept2ybx', "{} {entities} kept", n(r.entities))) : ''].filter(Boolean).join(', ')); await dsOpen(keep.dataset.dskeep); return dsAgain();
  });
