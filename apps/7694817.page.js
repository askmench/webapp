  /* Distill (apps/7694817.js): one of a member's models reads what they point at (an intent by its #hashtag, with the
     conversation or the document it is in; a web address; words they paste) and breaks it into facts, decisions, tasks and
     open questions, with the people, places and things they are about. It is asked only at their press: what would be read,
     about how many tokens that is and which model is asked are shown first. All of it is theirs to tick: a piece kept is an
     intent of theirs, a name kept is an entity that is on Mench already or one of their own, and what is kept references the
     entities it is about. Everything the page shows is drawn from `ds`, since the page is drawn again each time Mench
     moves. */
  const ds = { data: null, pre: null, one: null, busy: '', said: '', from: '', to: '' };
  const dsKind = k => k === 'fact' ? Tx('SayFact', "Fact") : k === 'decision' ? Tx('SayDecision', "Decision") : k === 'task' ? Tx('SayTask', "{Task}") : Tx('SayOpenQuestion', "Open question");
  const dsFrom = s => s.kind === 'intent' ? (s.intent ? '<a class="u" href="/' + esc(s.intent) + '">#' + esc(s.intent) + '</a>' : Hx('SayAnIntentThatIsGone', "{An intent} that is gone")) : ((what) => (s.intent ? '<a class="u" href="' + appOn('doc', s.intent) + '">' + what + '</a>' : '<span>' + what + '</span>'))(s.kind === 'web' ? esc(s.url) : Hx('SayWordsYouPasted', "Words you pasted"));      // (a document only they read: opened as one)
  function dsPre(p) {
    return '<div class="agnew kspre dspre"><h2 class="sec"><span>' + Hx('SayToBeRead', "To be read") + '</span></h2>'
      + '<p class="ksn"><b>' + esc(p.title || '') + '</b></p>'
      + '<p class="ksn"><span class="dim">' + (p.kind === 'intent' ? (p.intents === 1 ? Hx('Say1Intent2zao', "1 {intent}") : Hx('SayIntents0htp', "{} {intents}", n(p.intents))) + ', ' : '') + Hx('SayCharactersAboutTokensToRead7n9n', "{} characters, about {} tokens to read", n(p.chars), n(p.tokens)) + '</span></p>'
      + '<p class="ksn">' + Hx('SayOneQuestionToPaidWithYourOwnKeyWhatItTakesIs2qux', "One question to {}, paid with your own key. What it takes is written on the {intent} it makes.", '<b>' + esc(p.model.name) + '</b>') + (p.model.dflt ? ' <span class="dim">' + Hx('SayItIsYourDefaultAIModel72o7', "It is your default {AI model}.") + '</span>' : '') + '</p>'
      + (p.kind === 'intent' ? '' : '<p class="ksn"><span class="dim">' + Hx('SayItIsKeptAsADocumentThatIsLimitedToYouSoEachP813k', "It is kept as a document that is limited to you, so each piece leads back to it.") + '</span></p>')
      + (p.cut ? '<p class="err">' + Hx('SayItIsLongerThanOneReadingTakesTheFirstCharact8j1s', "It is longer than one reading takes: the first {} characters are read, and the rest is left out.", n(p.chars)) + '</p>' : '')
      + (p.limited ? '<p class="hint">' + icon('lock') + ' ' + Hx('SayNotEveryoneCanReadThisWhatYouKeepFromItIsLim4rbc', "Not everyone can read this. What you keep from it is limited to you.") + '</p>' : '')
      + '<blockquote class="kssample">' + esc(p.sample) + (p.chars > p.sample.length ? ' …' : '') + '</blockquote>'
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
  function dsOne(o) {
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
        + (d.connected ? fl('dsto', Tx('SayReadBy', "Read by"), model) : '<p class="hint">' + Hx('SayItReadsOnceYouHaveConnectedAnAIModelWithYour91p6', "It reads once you have connected {an AI model} with your own key in {}.", '<a href="' + urlOf('pms') + '#aimodels">' + esc(W(APP_VIEWS.pms)) + '</a>') + '</p>')
        + '<p class="err" data-msg role="alert">' + esc(ds.said) + '</p>' + (ds.busy ? '<p class="ksbusy" role="status">' + icon('spinner') + ' ' + esc(ds.busy) + '</p>' : '')
        + '<div class="dlgbtns"><button class="btn line"' + (d.connected && !ds.busy ? '' : ' disabled') + '>' + Hx('SaySeeWhatWillBeRead', "See what will be read") + '</button></div></form>')
      + '<h2 class="sec"><span>' + Hx('SayYourDistillations', "Your distillations") + '</span></h2>'
      + (d.list.length ? d.list.map(x => '<article class="agc ksd" data-dsdoc="' + esc(x.intent) + '"><div class="agh"><span class="agi">' + icon('filter') + '</span><div class="agn"><b>' + esc(x.title) + '</b>'
          + '<p class="dim ksfrom">' + icon(x.source.kind === 'web' ? 'globe' : x.source.kind === 'intent' ? 'comments' : 'paste') + ' ' + dsFrom(x.source) + '</p></div></div>'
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
  const dsAgain = async () => { const y = window.scrollY; await render(); window.scrollTo(0, y); };
  const dsSend = async body => { const r = await post('/api/distill', body).catch(() => null); if (!r || (!r.ok && !r.ask)) return { ok: false, error: (r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again") }; return r; };
  const dsOpen = async tag => { const r = await get('/api/distill?intent=' + encodeURIComponent(tag)).catch(() => null); if (!r || !r.ok || !r.one) { toast((r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again")); return false; } ds.one = r.one; ds.pre = null; return true; };
  document.addEventListener('click', async e => {
    const cancel = e.target.closest('[data-dscancel]'), go = e.target.closest('[data-dsgo]'), close = e.target.closest('[data-dsclose]'), open = e.target.closest('[data-dsopen]'), rm = e.target.closest('[data-dsremove]');
    if (!ds.data || !(cancel || go || close || open || rm)) return;
    e.preventDefault(); if (ds.busy) return;
    if (cancel) { ds.pre = null; ds.said = ''; return dsAgain(); }
    if (close) { ds.one = null; return dsAgain(); }
    if (open) { if (await dsOpen(open.dataset.dsopen)) { await dsAgain(); const f = document.querySelector('form[data-dskeep]'); if (f) f.scrollIntoView({ block: 'start' }); } return; }
    if (go) {                                                // the one press that asks a model: pressed once, and said while it reads
      ds.said = ''; ds.busy = Tx('SayIsReading1xpj', "{} is reading", ds.pre.model.name); await dsAgain();
      const r = await dsSend({ do: 'distill', from: ds.from, to: ds.to }); ds.busy = '';
      if (!r.ok) { ds.said = r.error; return dsAgain(); }
      ds.from = ''; ds.pre = null; await dsOpen(r.intent); return dsAgain();
    }
    if (rm.disabled) return; rm.disabled = true;
    const first = await dsSend({ do: 'remove', intent: rm.dataset.dsremove });
    if (!first.ok && !first.ask) { toast(first.error); return dsAgain(); }
    if (first.ask && !(await sure(first.ask, Tx('SayTakeItOff', "Take it off")))) { rm.disabled = false; return; }
    const r = first.ask ? await dsSend({ do: 'remove', intent: rm.dataset.dsremove, confirmed: true }) : first;
    if (ds.one && ds.one.intent === rm.dataset.dsremove) ds.one = null;
    toast(r.ok ? Tx('SayTakenOffYourList', "Taken off your list") : r.error); return dsAgain();
  });
  document.addEventListener('change', e => { const f = e.target.closest ? e.target.closest('form[data-dskeep]') : null; if (!f) return;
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
    if (!btn || btn.disabled) return; const of = keep.elements.about ? ds.about = keep.elements.about.value : '';
    if (which) { msg.textContent = Tx('SayChooseWhichItIs8foo', "Choose which {} it is", ds.one.about.find(x => x.n === which.n).name); return; }
    if (!picks.length && !about.length) { msg.textContent = Tx('SayTickThePiecesToKeep', "Tick the pieces to keep"); return; }
    btn.disabled = true; msg.textContent = '';
    const r = await dsSend({ do: 'keep', intent: keep.dataset.dskeep, picks, about, of, alone: keep.elements.alone ? keep.elements.alone.value === '1' : true });
    if (!r.ok) { btn.disabled = false; msg.textContent = r.error; return; }
    toast([r.kept || !r.entities ? (r.kept === 1 ? Tx('Say1PieceKept6tus', "1 piece kept") : Tx('SayPiecesKept860e', "{} pieces kept", n(r.kept))) : '', r.entities ? (r.entities === 1 ? Tx('Say1EntityKept729l', "1 {entity} kept") : Tx('SayEntitiesKept2ybx', "{} {entities} kept", n(r.entities))) : ''].filter(Boolean).join(', ')); await dsOpen(keep.dataset.dskeep); return dsAgain();
  });
