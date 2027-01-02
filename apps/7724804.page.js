  /* What an intent that asks an AI model would be answered with (apps/7724804.js, apps/3467924.js previewDraft): one row under the words of the writing window,
     read again when they rest. It says which entities each model will be told of and how many of their intents, how far those are followed
     (@ContextDepth, written into the intent as a line when it is chosen here), and what is held back; the button that publishes says what that is
     taken to cost. Opened, it says who answers and what each part comes to. Looking asks no AI and writes nothing.
     A press on the x of one of them takes it away: nothing of it is told for this intent and for what its writer asks after it there, its writer among them, and the words stay as they are (apps/7723776.goesby.js). `off`: what was pressed away so, or null while nothing was */
  const spv = { data: null, before: null, key: '', open: false, timer: 0, turn: 0, error: '', off: null };
  const spvKey = () => { const ta = $('ta'); return ta ? JSON.stringify([fullText(ta.value), draft.reply || '', !!draft.pub, spv.off]) : ''; };
  const spvSaid = () => (spv.off ? { off: spv.off, adds: [] } : undefined);      // what goes with the intent as it is published
  // the row, drawn with the plan of the intent (writing.js, plan), and read where the words changed since
  function spvLine() { if (spv.key !== spvKey()) { clearTimeout(spv.timer); spv.timer = setTimeout(spvRead, spv.data ? 900 : 250); } return '<div data-spv>' + spvInner() + '</div>'; }
  const spvDraw = () => { const box = document.querySelector('[data-spv]'); if (box) box.innerHTML = spvInner(); spvButton(); };
  // the button says the price, where one is known: "Publish, about $0.04". What somebody else pays for is no part of it, and is said beside that model
  function spvButton() {
    const b = $('pub'), r = spv.data; if (!b || b.disabled || !b.form || b.form.dataset.named === '1') return;
    const cost = !r || r.none || r.stop ? 0 : (r.asks || []).reduce((t, x) => t + (x.stop || x.given || x.included || x.shared ? 0 : Number(x.cost) || 0), 0);
    b.innerHTML = cost ? Hx('SayAbout6exk', "{}, about {}", esc(pubWord()), esc(cxCost(cost))) : esc(pubWord());
  }
  function spvInner() {
    const r = spv.data; if (!r || (r.none && !(r.held || []).length)) return '';
    const held = (r.held || []).map(h => '<li><b>@' + esc(h.handle) + '</b> <span>' + esc(h.why) + '</span></li>').join('');
    if (r.none || r.stop) return (r.stop ? '<p class="warn">' + esc(r.stop) + '</p>' : '') + (held ? '<ul class="spvh">' + held + '</ul>' : '');
    const less = x => (x.asks ? Hx('SayAskOffTheRecordWithNothingAboutYou4ujw', "Ask off the record: with nothing about you") : Hx('SayTellItNothingOf57ri', "Tell it nothing of {}", esc(x.name)));
    const chip = x => '<span class="ctxu spvu"><a href="' + ctxAt('@' + x.handle) + '" target="_blank" rel="noopener"><span>' + (x.asks ? Hx('SayYou8pmq', "you") : esc(x.name)) + '</span> <small class="dim">' + ctxNs(x.intents, x.of) + '</small></a><button type="button" data-spvoff="' + esc(x.handle) + '" aria-label="' + less(x) + '" title="' + less(x) + '">' + icon('times') + '</button></span>';
    const gone = x => '<button type="button" class="ctxu spvgone" data-spvon="' + esc(x.handle) + '" title="' + (x.asks ? Hx('SayItIsToldNothingAboutYouAndLooksNothingUpPres0ykl', "It is told nothing about you, and looks nothing up. Press to be told about again") : Hx('SayItIsToldNothingOfPressToPutItBack2jjd', "It is told nothing of {}. Press to put it back", esc(x.name))) + '">' + (x.asks ? pic('OffTheRecord', 'eye-slash') + '<span>' + esc(W('OffTheRecord')) + '</span>' : icon('eye-slash') + '<s>' + esc(x.name) + '</s>') + '</button>';
    const depth = r.depth && r.depth.choices.length ? '<select class="field spvd" data-spvdepth aria-label="' + esc(r.depth.name) + '" title="' + esc(r.depth.about) + '">' + r.depth.choices.map((c, i) => '<option value="' + esc(c.handle) + '"' + (i + 1 === r.depth.now ? ' selected' : '') + '>' + esc(c.name) + '</option>').join('') + '</select>' : '';
    const pics = ((r.parts || []).find(p => p.key === 'shows') || { n: 0 }).n;      // (the word "attached" attaches nothing: with none, it is said)
    const was = spv.before, had = was ? '<p class="spvwas">' + answeredSays(was) + ': <a class="at" href="/' + esc(was.tag) + '" target="_blank" rel="noopener">' + esc(was.text.split('\n')[0]) + '</a></p>' : '';      // (the same was asked before: the answer is a press away, before it is asked once more)
    return had + '<div class="spvrow"><button type="button" class="linkish" data-spvmore aria-expanded="' + spv.open + '">' + icon(spv.open ? 'chevron-up' : 'chevron-down') + ' ' + Hx('SayWhatTheyAreTold', "What they are told") + '</button><span class="spvs">' + (r.context || []).map(chip).join('') + ((r.goes || {}).off || []).map(gone).join('') + '</span>' + depth + '<span class="dim">' + Hx('SayAboutTokens8r9c', "about {} tokens", cxTokens(Number((r.total || {}).tokens) || 0)) + ' · ' + (pics ? ctxPics(pics) : Hx('SayNoPictureOrVideo0dbv', "no picture or video")) + '</span></div>'
      + (r.note ? '<p class="warn">' + esc(r.note) + '</p>' : '') + (held ? '<ul class="spvh">' + held + '</ul>' : '') + (spv.open ? spvMore(r) : '');
  }
  function spvMore(r) {
    const tok = t => cxTokens(Number(t) || 0), names = list => list.map(a => '<b>' + esc(a.name) + '</b>').join(', ');
    const how = x => '<span class="dim">' + (x.how === 'reply' ? Hx('SayWroteTheIntentYouReplyTo19g5', "wrote the {intent} you reply to") : x.how === 'default' ? Hx('SayYourDefaultAIModel02gj', "your default {AI model}") : x.how === 'auto' ? Hx('SayChosenByTheRulesForThisIntent7mnj', "chosen by the rules for this {intent}") : x.how === 'every' ? Hx('SayOneOfEveryAIModelYouConnected00zx', "one of every {AI model} you connected")
      : x.how === 'agent' && x.agent ? Hx('SayAnswersAs43z2', "answers as {}", esc(x.agent.name)) : x.how === 'lowest' ? Hx('SayTheLowestCostModelYourKeysOffer7wu7', "the lowest cost {model} your keys offer") : Hx('SayNamedInTheIntent2z8t', "named in the {intent}")) + '</span>';
    const ask = x => '<li class="spvm' + (x.stop ? ' off' : '') + '">' + coverIcon(x.app.cover, 'robot') + '<span class="spvn"><b>' + esc(x.title) + '</b>' + how(x) + (x.shared ? '<span class="dim">' + Hx('SayWithTheKeySharedWith4dph', "with the key shared with {}", esc(x.shared)) + '</span>' : x.included ? '<span class="dim">' + Hx('SayInWhatGenieCosts65gw', "in what {Genie} costs") + '</span>' : x.given ? '<span class="dim">' + Hx('SayPaysForItAndCanReadIt83vl', "{} pays for it, and can read it", esc(x.given)) + '</span>' : '') + '</span>'
      + (x.stop ? '<span class="spvc warn">' + esc(x.stop) + '</span>' : '<span class="spvc">' + (x.cost !== null && x.cost !== undefined ? '<b>' + Hx('SayAbout4p3r', "about {}", esc(cxCost(x.cost))) + '</b>' : '<span class="dim">' + Hx('SayNoListPriceOnMench1mzx', "no list price on {Mench}") + '</span>') + '<span class="dim">' + Hx('SayAboutTokensInOut3y7e', "about {} tokens in, {} out", esc(tok(x.tokens.input)), esc(tok(x.tokens.output))) + '</span></span>') + '</li>';
    const part = p => p.key === 'rules' ? Hx('SayHowToAnswerOnMenchAndTheToolsAModelMayUse5jvn', "How to answer on {Mench}, and the tools {a model} may use") : p.key === 'agent' ? Hx('SayTheAgentWhatItIsForAndItsNotebook5m1h', "The {agent} {}: what it is for, and its {notebook}", esc(p.name)) : p.key === 'intent' ? Hx('SayYourIntent', "Your {intent}")
      : p.key === 'above' ? (p.left ? Hx('SayTheConversationItIsAReplyInIntentsAndLeftOut8usg', "The {conversation} it is {a reply} in: {} {intents}, and {} left out in the middle", esc(n(p.list.length)), esc(n(p.left))) : Hx('SayTheConversationItIsAReplyInFromItsFirstInten8qey', "The {conversation} it is {a reply} in, from its first {intent} on: {} {intents}", esc(n(p.list.length))))
      : p.key === 'tree' ? Hx('SayTheIntentsItLeadsToToTheLast0p02', "The {intents} it leads to, to the last: {}", esc(n(p.n))) : p.key === 'context' ? Hx('SayTheEntitiesItReferencesAndTheIntentsAboutThe0hsl', "The {entities} it references, and the {intents} about them: {}", esc(n(p.n))) : p.key === 'line' ? esc(W('AIConnectionsLine')) + ': ' + n(p.n) : p.key === 'asks' ? Hx('SayWhatItsCommandsSay25iv', "What its commands say: {}", esc(p.list.join(', '))) : Hx('SayThePhotosAndVideosItShows96w6', "The photos and videos it shows: {}", esc(n(p.n)));
    const closed = p => (p.closed ? '<small class="dim">' + Hx('SayOfThemByNameAloneNotEveryoneWhoWillReadTheAn10mi', "{} of them by name alone: not everyone who will read the answer may read them", esc(n(p.closed))) + '</small>' : '');
    return '<div class="spvmore">' + (r.asks.length ? '<ul class="spvl">' + r.asks.map(ask).join('') + '</ul>' : '')
      + (r.runs.length ? '<p class="say">' + Hx('SayThisIntentSetsOffWhichChoosesItsModelsAsItRu8viu', "This {intent} sets off {}, which chooses its {models} as it runs: they are not listed or costed here.", names(r.runs)) + '</p>' : '') + (r.more.length ? '<p class="say dim">' + Hx('SayItAlsoAsksForWhatThatAddsIsNotCountedHere2j8m', "It also asks for {}: what that adds is not counted here.", names(r.more)) + '</p>' : '')
      + '<ul class="spvp">' + r.parts.map(p => '<li><span>' + part(p) + closed(p) + '</span><span class="dim">' + Hx('SayTokens9dz0', "~{} tokens", esc(tok(p.tokens !== undefined ? p.tokens : Math.ceil((p.chars || 0) / 4)))) + '</span></li>').join('') + '</ul>'
      + '<p class="dim small">' + Hx('SayAnEntityThisIntentReferencesBringsTheIntents3bgs', "{An entity} this {intent} references brings the {intents} about it. To leave one out, press the x beside it. A cost is the list price of the {model}, by what its last answers here took. Looking something up on the web adds to it.") + '</p></div>';
  }
  async function spvRead() {
    const key = spvKey(), mine = ++spv.turn; if (!key) return; spv.key = key;
    const r = await post('/api/sendpreview', { text: fullText($('ta').value), public: draft.pub || undefined, goes: spvSaid() }).catch(() => null);
    if (mine !== spv.turn || !$('ta')) return; spv.data = r && r.ok ? r : null; spvDraw();
    const b = spv.data && !draft.edit && !draft.reply && (spv.data.asks || []).some(x => !x.stop) ? await post('/api/ai/before', { text: fullText($('ta').value) }).catch(() => null) : null; if (mine !== spv.turn || !$('ta') || !(b && b.before) && !spv.before) return; spv.before = b && b.before || null; spvDraw();
  }
  const spvEnd = () => { clearTimeout(spv.timer); Object.assign(spv, { data: null, before: null, key: '', open: false, off: null, turn: spv.turn + 1 }); };      // the window closed: the next intent starts with none
  document.addEventListener('click', e => { if (!e.target.closest('[data-spvmore]')) return; e.preventDefault(); spv.open = !spv.open; spvDraw(); });
  // one of them pressed away, or put back
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-spvoff], [data-spvon]'), ta = $('ta'); if (!b || !ta || !spv.data) return; e.preventDefault(); const d = b.dataset, h = d.spvoff || d.spvon, was = ((spv.data.goes || {}).off || []).map(x => x.handle);
    spv.off = d.spvoff ? [...was, h] : was.filter(x => x !== h); spvRead();
  });
  // how far, chosen here: a line of the intent, in place of another choice of the same
  document.addEventListener('change', e => { const s = e.target.closest && e.target.closest('[data-spvdepth]'); if (!s || !spv.data) return; refTake(spv.data.depth.choices.map(c => c.handle)); insLine('@' + s.value); });
