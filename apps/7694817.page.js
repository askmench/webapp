  /* Distill (apps/7694817.js; Shervin chose it on 15 December 2026 and greenlit it on 16 December): one of a member's models
     reads what they point at (a post by its #hashtag, with the conversation or the document it is in; a web address;
     words they paste) and breaks it into facts, decisions, tasks and open questions. It is asked only at their press:
     what would be read, about how many tokens that is and which model is asked are shown first. The pieces are theirs
     to tick, and each one kept is a post of theirs. Everything the page shows is drawn from `ds`, since the page is
     drawn again each time the ledger moves. */
  const ds = { data: null, pre: null, one: null, busy: '', said: '', from: '', to: '' };
  const dsKind = k => k === 'fact' ? Tx('SayFact', "Fact") : k === 'decision' ? Tx('SayDecision', "Decision") : k === 'task' ? Tx('SayTask', "Task") : Tx('SayOpenQuestion', "Open question");
  const dsFrom = s => s.kind === 'post' ? (s.post ? '<a class="u" href="/' + esc(s.post) + '">#' + esc(s.post) + '</a>' : Hx('SayAPostThatIsGone', "A post that is gone")) : s.kind === 'web' ? '<span>' + esc(s.url) + '</span>' : Hx('SayWordsYouPasted', "Words you pasted");
  function dsPre(p) {
    return '<div class="agnew kspre dspre"><h2 class="sec"><span>' + Hx('SayToBeRead', "To be read") + '</span></h2>'
      + '<p class="ksn"><b>' + esc(p.title || '') + '</b></p>'
      + '<p class="ksn"><span class="dim">' + (p.kind === 'post' ? (p.posts === 1 ? Hx('Say1Post8i4v', "1 post") : Hx('SayPosts47n1', "{} posts", n(p.posts))) + ', ' : '') + Hx('SayCharactersAboutTokensToRead7n9n', "{} characters, about {} tokens to read", n(p.chars), n(p.tokens)) + '</span></p>'
      + '<p class="ksn">' + Hx('SayOneQuestionToPaidWithYourOwnKeyWhatItTakesIs21db', "One question to {}, paid with your own key. What it takes is written on the post it makes.", '<b>' + esc(p.model.name) + '</b>') + (p.model.dflt ? ' <span class="dim">' + Hx('SayItIsYourDefaultAI0bdz', "It is your default AI.") + '</span>' : '') + '</p>'
      + (p.cut ? '<p class="err">' + Hx('SayItIsLongerThanOneReadingTakesTheFirstCharact8j1s', "It is longer than one reading takes: the first {} characters are read, and the rest is left out.", n(p.chars)) + '</p>' : '')
      + (p.limited ? '<p class="hint">' + icon('lock') + ' ' + Hx('SayNotEveryoneCanReadThisWhatYouKeepFromItIsLim4rbc', "Not everyone can read this. What you keep from it is limited to you.") + '</p>' : '')
      + '<blockquote class="kssample">' + esc(p.sample) + (p.chars > p.sample.length ? ' …' : '') + '</blockquote>'
      + '<p class="err" data-msg role="alert">' + esc(ds.said) + '</p>' + (ds.busy ? '<p class="ksbusy" role="status">' + icon('spinner') + ' ' + esc(ds.busy) + '</p>' : '')
      + '<div class="dlgbtns"><button type="button" class="btn line" data-dscancel' + (ds.busy ? ' disabled' : '') + '>' + Hx('SayCancel', "Cancel") + '</button><button type="button" class="btn" data-dsgo' + (ds.busy ? ' disabled' : '') + '>' + Hx('SayDistillIt', "Distill it") + '</button></div></div>';
  }
  function dsOne(o) {
    const open = o.pieces.filter(p => !p.kept).length;
    return '<form class="agnew kspre dsone" data-dskeep="' + esc(o.post) + '" novalidate><h2 class="sec"><span>' + esc(o.title) + '</span></h2>'
      + '<p class="dim ksfrom">' + icon(o.source.kind === 'web' ? 'globe' : o.source.kind === 'post' ? 'comments' : 'paste') + ' ' + dsFrom(o.source) + ' · ' + Hx('SayReadBy4n9h', "read by {}", '<a class="u" href="/@' + esc(o.by.handle) + '">' + esc(o.by.name) + '</a>') + ' · <a class="u" href="/' + esc(o.post) + '">' + Hx('SayWhatItTook50cb', "what it took") + '</a></p>'
      + (o.pieces.length ? '<ul class="dsps">' + o.pieces.map(p => '<li class="dsp' + (p.kept ? ' kept' : '') + '"><label><input type="checkbox" name="pick" value="' + p.n + '"' + (p.kept ? ' checked disabled' : '') + '><span class="dsk dsk-' + esc(p.kind) + '">' + esc(dsKind(p.kind)) + '</span><span class="dst">' + esc(p.text) + '</span></label>'
          + (p.kept ? '<a class="u dskept" href="/' + esc(p.kept) + '">' + Hx('SayKept', "Kept") + '</a>' : '') + '</li>').join('') + '</ul>'
        : '<p class="dim">' + Hx('SayItFoundNothingWorthKeepingInWhatItRead8fve', "It found nothing worth keeping in what it read.") + '</p>')
      + (open ? (o.limited ? '<p class="hint">' + icon('lock') + ' ' + Hx('SayWhatItReadIsNotOpenToEveryoneSoWhatYouKeepIs15f8', "What it read is not open to everyone, so what you keep is limited to you.") + '</p>'
          : fl('dsalone', Tx('SayWhoCanReadIt', "Who can read it"), '<select class="field" id="dsalone" name="alone"><option value="1" selected>' + Hx('SayOnlyYou', "Only you") + '</option><option value="0">' + Hx('SayEveryone', "Everyone") + '</option></select>',
            Hx('SayOnlyYouYourAIsAreToldAKeptFactForPostsOnlyYo4ouh', "Only you: your AIs are told a kept fact for posts only you can read. Everyone: it is told for any post of yours, and anyone can open it.")))
        + '<p class="hint">' + Hx('SayAFactOrADecisionIsKeptAsMemoryYourAIsAreTold6zbr', "A fact or a decision is kept as memory your AIs are told. A task is kept as a task. An open question is kept as a post.") + (o.source.kind === 'post' ? ' ' + Hx('SayEachLeadsBackToThePostThatWasRead07wg', "Each leads back to the post that was read.") : '') + '</p>' : '')
      + '<p class="err" data-msg role="alert"></p><div class="dlgbtns"><button type="button" class="btn line" data-dsclose>' + Hx('SayClose', "Close") + '</button>' + (open ? '<button class="btn">' + Hx('SayKeepWhatIsTicked', "Keep what is ticked") + '</button>' : '') + '</div></form>';
  }
  function dsHtml(d) {
    const model = d.connected ? agModel(ds.to, d.choices, 'id="dsto" name="to" aria-label="' + Hx('SayTheModelThatReads', "The model that reads") + '"') : '';
    return appHead('Distill') + '<div class="ags">' + (d.app.about ? '<p class="note dim">' + esc(d.app.about) + '</p>' : '')
      + (ds.one ? dsOne(ds.one) : ds.pre ? dsPre(ds.pre) : '<form class="agnew dsnew" data-dsread novalidate><h2 class="sec"><span>' + Hx('SayDistillSomething', "Distill something") + '</span></h2>'
        + fl('dsfrom', Tx('SayWhatToRead', "What to read"), '<textarea class="field" id="dsfrom" name="from" rows="3" maxlength="' + d.most.paste + '" placeholder="' + Hx('SayTheHashtagOfAPostAWebAddressOrTheWordsThemse3cl3', "The #hashtag of a post, a web address, or the words themselves") + '">' + esc(ds.from) + '</textarea>',
          Hx('SayAPostIsReadWithTheConversationOrTheDocumentI4nvu', "A post is read with the conversation or the document it is in. Nothing is asked of a model until you have seen what will be read."))
        + (d.connected ? fl('dsto', Tx('SayReadBy', "Read by"), model) : '<p class="hint">' + Hx('SayItReadsOnceYouHaveConnectedAnAIAppWithYourOw7zt8', "It reads once you have connected an AI app with your own key in {}.", '<a href="' + urlOf('pms') + '#aimodels">' + esc(W(APP_VIEWS.pms)) + '</a>') + '</p>')
        + '<p class="err" data-msg role="alert">' + esc(ds.said) + '</p>' + (ds.busy ? '<p class="ksbusy" role="status">' + icon('spinner') + ' ' + esc(ds.busy) + '</p>' : '')
        + '<div class="dlgbtns"><button class="btn line"' + (d.connected && !ds.busy ? '' : ' disabled') + '>' + Hx('SaySeeWhatWillBeRead', "See what will be read") + '</button></div></form>')
      + '<h2 class="sec"><span>' + Hx('SayYourDistillations', "Your distillations") + '</span></h2>'
      + (d.list.length ? d.list.map(x => '<article class="agc ksd" data-dsdoc="' + esc(x.post) + '"><div class="agh"><span class="agi">' + icon('filter') + '</span><div class="agn"><b>' + esc(x.title) + '</b>'
          + '<p class="dim ksfrom">' + icon(x.source.kind === 'web' ? 'globe' : x.source.kind === 'post' ? 'comments' : 'paste') + ' ' + dsFrom(x.source) + '</p></div></div>'
          + '<div class="agr aga"><span class="dim">' + (x.pieces === 1 ? Hx('Say1Piece2sqq', "1 piece") : Hx('SayPieces4b90', "{} pieces", n(x.pieces))) + ' · ' + Hx('SayKept5zx5', "{} kept", n(x.kept)) + ' · ' + esc(x.by.name) + '</span><span>'
          + '<button type="button" class="btn small line" data-dsopen="' + esc(x.post) + '">' + icon('list-check') + ' ' + Hx('SayOpen', "Open") + '</button> <button type="button" class="btn small line" data-dsremove="' + esc(x.post) + '">' + icon('xmark') + ' ' + Hx('SayTakeOffTheList', "Take off the list") + '</button></span></div></article>').join('')
        : empty(Tx('SayYouHaveDistilledNothingYet', "You have distilled nothing yet"), Tx('SayPointItAtAPostAWebPageOrWordsAboveOneOfYourM859v', "Point it at a post, a web page or words above. One of your models reads it and hands you the pieces worth keeping.")))
      + '<p class="hint">' + Hx('SayNotBuiltYetAPieceDoesNotReferenceThePeoplePl39h2', "Not built yet: a piece does not reference the people, places and things it is about as users, and a file is distilled once it is a document in {}.", '<a class="u" href="' + urlOf('knowledgesources') + '">' + esc(W('KnowledgeSources')) + '</a>') + '</p></div>';
  }
  views.distill = async () => {
    if (!ME) return signInFirst();
    document.title = W('Distill') + ' | ' + SITE.name;
    const r = await get('/api/distill').catch(e => ({ ok: false, error: e.message }));
    if (!r || !r.ok) return appHead('Distill') + empty(Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"), (r && r.error) || '');
    ds.data = r;
    return dsHtml(r);
  };
  const dsAgain = async () => { const y = window.scrollY; await render(); window.scrollTo(0, y); };
  const dsSend = async body => { const r = await post('/api/distill', body).catch(() => null); if (!r || (!r.ok && !r.ask)) return { ok: false, error: (r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again") }; return r; };
  const dsOpen = async tag => { const r = await get('/api/distill?post=' + encodeURIComponent(tag)).catch(() => null); if (!r || !r.ok || !r.one) { toast((r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again")); return false; } ds.one = r.one; ds.pre = null; return true; };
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
      ds.from = ''; ds.pre = null; await dsOpen(r.post); return dsAgain();
    }
    if (rm.disabled) return; rm.disabled = true;
    const first = await dsSend({ do: 'remove', post: rm.dataset.dsremove });
    if (!first.ok && !first.ask) { toast(first.error); return dsAgain(); }
    if (first.ask && !(await sure(first.ask, Tx('SayTakeItOff', "Take it off")))) { rm.disabled = false; return; }
    const r = first.ask ? await dsSend({ do: 'remove', post: rm.dataset.dsremove, confirmed: true }) : first;
    if (ds.one && ds.one.post === rm.dataset.dsremove) ds.one = null;
    toast(r.ok ? Tx('SayTakenOffYourList', "Taken off your list") : r.error); return dsAgain();
  });
  document.addEventListener('change', e => { const f = e.target.closest && e.target.name === 'pick' ? e.target.closest('form[data-dskeep]') : null, msg = f ? f.querySelector('[data-msg]') : null; if (msg) msg.textContent = ''; });      // a tick answers "tick the pieces to keep"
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
    if (!btn || btn.disabled) return;
    if (!picks.length) { msg.textContent = Tx('SayTickThePiecesToKeep', "Tick the pieces to keep"); return; }
    btn.disabled = true; msg.textContent = '';
    const r = await dsSend({ do: 'keep', post: keep.dataset.dskeep, picks, alone: keep.elements.alone ? keep.elements.alone.value === '1' : true });
    if (!r.ok) { btn.disabled = false; msg.textContent = r.error; return; }
    toast(r.kept === 1 ? Tx('Say1PieceKept6tus', "1 piece kept") : Tx('SayPiecesKept860e', "{} pieces kept", n(r.kept))); await dsOpen(keep.dataset.dskeep); return dsAgain();
  });
