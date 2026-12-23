  /* Send Preview (sendpreview.js). A line under the words of the writing window, once the post references something or is
     a reply. Its window says who would answer, what each would be sent with the size of each part, and what that is taken
     to cost at list price. A post of the writer's own context has a switch: off, it is left out of this one post
     (draft.without, sent with the post as it is published and written then, typing.js). Looking asks no AI and writes
     nothing. */
  const spv = { data: null, said: '', turn: 0, busy: false };
  function spvOut() { if (!Array.isArray(draft.without)) draft.without = []; return draft.without; }
  const spvName = () => W('SendPreview');
  const spvPic = () => coverIcon((word('SendPreview') || {}).cover, 'eye');
  // the line under the words (writing.js, plan)
  // (`r.shows`: how many photos and videos an AI it asks would be shown, said when there is none too, since "attached" in the
  // words attaches nothing)
  function spvLine(r) {
    const left = spvOut().length, shows = r && r.shows !== undefined ? (r.shows ? '<span class="dim" data-spvshows>' + Hx('SayPicturesAndVideosTheAIIsShown5u7r', "Pictures and videos the AI is shown: {}", n(r.shows)) : '<span data-spvshows>' + Hx('SayTheAIIsShownNoPicture29lh', "The AI is shown no picture")) + '</span>' : '';
    return '<p class="spvgo"><button type="button" class="linkish" data-sendpreview>' + spvPic() + ' ' + esc(spvName()) + '</button>' + shows
      + (left ? '<span class="dim">' + Hx('SayOfYourContextLeftOutOfThisNote6e3f', "{} of your {context} left out of this {note}", (esc(n(left)))) + '</span>' : shows ? '' : '<span class="dim">' + Hx('SayWhatAnAIWouldBeSentForThisNoteAndWhatThatIsT0sdq', "what an AI would be sent for this {note}, and what that is taken to cost") + '</span>') + '</p>';
  }
  function spvDraw() {
    const r = spv.data; if (!r) return null;
    const tok = t => cxTokens(Number(t) || 0);
    const how = x => x.how === 'reply' ? '<span class="dim">' + Hx('SayWroteTheNoteYouReplyTo9efe', "wrote the {note} you reply to") + '</span>' : x.how === 'default' ? '<span class="dim">' + Hx('SayYourDefaultAI59x7', "your default AI") + '</span>' : x.how === 'auto' ? '<span class="dim">' + Hx('SayChosenByTheRulesForThisNote3v5e', "chosen by the rules for this {note}") + '</span>'
      : x.how === 'every' ? '<span class="dim">' + Hx('SayOneOfEveryAIModelYouConnected00zx', "one of every {AI model} you connected") + '</span>' : x.how === 'agent' && x.agent ? '<span class="dim">' + Hx('SayAnswersAs43z2', "answers as {}", esc(x.agent.name)) + '</span>'
      : x.how === 'lowest' ? '<span class="dim">' + Hx('SayTheLowestCostModelYourKeysOffer7wu7', "the lowest cost {model} your keys offer") + '</span>' : '<span class="dim">' + Hx('SayNamedInTheNote6lhi', "named in the {note}") + '</span>';
    const price = x => x.cost !== null && x.cost !== undefined ? '<b>' + Hx('SayAbout4p3r', "about {}", (esc(cxCost(x.cost)))) + '</b>' : '<span class="dim">' + Hx('SayNoListPriceOnTheLedger8f6o', "no list price on the {ledger}") + '</span>';
    const size = x => '<span class="dim">' + Hx('SayAboutTokensInUpToOut10fs', "about {} tokens in, up to {} out", (esc(tok(x.tokens.input))), (esc(tok(x.tokens.output)))) + '</span>';
    const ask = x => '<li class="spvm' + (x.stop ? ' off' : '') + '">' + coverIcon(x.app.cover, 'robot') + '<span class="spvn"><b>' + esc(x.title) + '</b>' + how(x) + (x.shared ? '<span class="dim">' + Hx('SayWithTheKeySharedWith4dph', "with the key shared with {}", esc(x.shared)) + '</span>' : '') + '</span>'
      + (x.stop ? '<span class="spvc warn">' + esc(x.stop) + '</span>' : '<span class="spvc">' + price(x) + size(x) + '</span>') + '</li>';
    const names = list => list.map(a => '<b>' + esc(a.name) + '</b>').join(', ');
    const who = (r.asks.length ? '<ul class="spvl">' + r.asks.map(ask).join('') + '</ul>' : '')
      + (r.note ? '<p class="warn">' + esc(r.note) + '</p>' : '')
      + (r.runs.length ? '<p class="say">' + Hx('SayThisNoteSetsOffWhichChoosesItsModelsAsItRuns4jil', "This {note} sets off {}, which chooses its {models} as it runs: they are not listed or costed here.", names(r.runs)) + '</p>' : '')
      + (r.more.length ? '<p class="say dim">' + Hx('SayItAlsoAsksForWhatThatAddsIsNotCountedHere2j8m', "It also asks for {}: what that adds is not counted here.", names(r.more)) + '</p>' : '')
      + (r.held.length ? '<ul class="spvh">' + r.held.map(h => '<li><b>@' + esc(h.handle) + '</b> <span>' + esc(h.why) + '</span></li>').join('') + '</ul>' : '');
    const part = p => p.key === 'rules' ? '<span>' + Hx('SayHowToAnswerOnMenchTheRulesOfTheProtocol29fu', "How to answer on Mench: the rules of the protocol") + '</span>' : p.key === 'agent' ? '<span>' + Hx('SayTheAgentWhatItIsForAndItsNotebook5m1h', "The {agent} {}: what it is for, and its notebook", esc(p.name)) + '</span>'
      : p.key === 'post' ? '<span>' + Hx('SayYourNote', "Your {note}") + '</span>' : p.key === 'thread' ? '<span>' + Hx('SayThreadMemoryWhatYouKeepOfThisConversation6tgu', "{Thread Memory}: what you keep of this {conversation}") + '</span>'
      : p.key === 'above' ? '<span>' + (p.left ? Hx('SayTheConversationItIsAReplyInNotesAndLeftOutIn241e', "The {conversation} it is {a reply} in: {} {notes}, and {} left out in the middle", esc(n(p.list.length)), esc(n(p.left))) : Hx('SayTheConversationItIsAReplyInFromItsFirstNoteO0xeq', "The {conversation} it is {a reply} in, from its first {note} on: {} {notes}", esc(n(p.list.length)))) + '</span>' : p.key === 'tree' ? '<span>' + Hx('SayTheNotesItLeadsToToTheEnd5qwh', "The {notes} it leads to, to the end: {}", (esc(n(p.n)))) + '</span>'
      : p.key === 'near' ? '<span>' + Hx('SaySourcesAndNotesMenchFindsNearYourWordsByName92dz', "{Sources} and {notes} Mench finds near your words, by name and title only: {}", (esc(n(p.users + p.posts)))) + '</span>'
      : p.key === 'asks' ? '<span>' + Hx('SayWhatItsCommandsSay25iv', "What its commands say: {}", (esc(p.list.join(', ')))) + '</span>'
      : p.key === 'shows' ? '<span>' + Hx('SayThePhotosAndVideosItShows96w6', "The photos and videos it shows: {}", (esc(n(p.n)))) + '</span>' : '<span>' + Hx('SayYourContextListedBelow97by', "Your {context}, listed below") + '</span>';
    const closed = p => (p.closed ? '<small class="dim">' + Hx('SayOfThemByNameAloneNotEveryoneWhoWillReadTheAn10mi', "{} of them by name alone: not everyone who will read the answer may read them", esc(n(p.closed))) + '</small>' : '');
    const sent = '<ul class="spvp">' + r.parts.map(p => '<li><span>' + part(p) + closed(p) + '</span><span class="asxn dim">' + Hx('SayTokens9dz0', "~{} tokens", (esc(tok(p.tokens !== undefined ? p.tokens : Math.ceil((p.chars || 0) / 4))))) + '</span></li>').join('')
      + (r.total ? '<li class="sum"><span><b>' + Hx('SayInAll', "In all") + '</b></span><span class="asxn"><b>' + Hx('SayTokens9dz0', "~{} tokens", (esc(tok(r.total.tokens)))) + '</b></span></li>' : '') + '</ul>';
    const fixed = x => x.named ? '<span class="asxfix dim">' + Hx('SayOfASourceThisNoteNames', "Of {a source} this {note} names") + '</span>' : x.space ? '<span class="asxfix dim">' + esc(x.space) + '</span>' : '<span class="asxfix dim">' + Hx('SaySetByThisSite', "Set by this site") + '</span>';
    const crow = x => '<li class="asxr' + (x.out ? ' off' : '') + '"><span class="asxk"><span>' + esc(x.kindName) + '</span></span>'
      + '<a class="asxt" href="/' + esc(x.post) + '" target="_blank" rel="noopener">' + esc(x.title) + '</a>'
      + (x.out ? '<span class="asxn dim">' + Hx('SayLeftOutOfThisNote1fo6', "left out of this {note}") + '</span>' : '<span class="asxn dim">' + Hx('SayTokens9dz0', "~{} tokens", (esc(tok(x.tokens)))) + '</span>')
      + (x.mine ? '<button type="button" class="lmesw" role="switch" aria-checked="' + !x.out + '" data-spvsw="' + esc(x.id) + '"' + (spv.busy ? ' disabled' : '') + ' aria-label="' + Hx('SayTellThisNote6hbp', "Tell this {note}: {}", esc(x.title)) + '"><i></i></button>' : fixed(x)) + '</li>';
    const rows = [...r.context.flatMap(g => g.items.map(x => ({ ...x, kindName: g.kind.name }))), ...r.left];
    const hub = r.hub ? '<a class="u" href="/' + esc(String(r.hub.handle).toLowerCase()) + '" target="_blank" rel="noopener">' + esc(r.hub.name) + '</a>' : '';
    const off = r.off ? '<p class="spvoff"><span>' + Hx('SayAskedNoneOfYourOwnContextIsToldAndNothingOfT5dyn', "Asked {}: none of your own {context} is told, and nothing of the answer is kept in thread memory.", '<b>' + esc(r.offName) + '</b>') + '</span><button type="button" class="btn small line" data-spvoff="0">' + Hx('SayTakeThatOff', "Take that off") + '</button></p>'
      : r.offHandle && rows.some(x => x.mine && !x.out) ? '<p class="spvoff"><span class="dim">' + Hx('SayToTellThisNoteNoneOfYourOwnContextAtOnceAskI041y', "To tell this {note} none of your own {context} at once, ask it") + '</span><button type="button" class="btn small line" data-spvoff="1">' + esc(r.offName) + '</button></p>' : '';
    // the connections line (acts.js; AI Settings switches it): what the member connected and what an AI may do through each
    const conn = !r.line ? '' : '<div class="spvline"><p class="asxr"><span class="asxk"><span>' + esc(W('AIConnectionsLine')) + '</span></span><span class="asxt">' + Hx('SayOfYourConnectionsALineEachTheServiceAndWhatY160t', "{} of your {connections}, a line each: the service and what your permissions allow", (esc(n(r.line.n)))) + '</span><span class="asxn dim">' + Hx('SayTokens9dz0', "~{} tokens", (esc(tok(r.line.tokens)))) + '</span></p>'
      + (r.line.list.length ? '<p class="dim small">' + r.line.list.map(c => '<b>' + esc(c.name || c.handle) + '</b> ' + esc(c.service) + (c.space ? ' (@' + esc(c.space) + ')' : '')).join(', ') + '</p>' : '')
      + (r.line.opens ? '<p class="dim small">' + Hx('SayOnlyYouReadThisNoteSoAnAIMayOpenOneOfTheseIt0obt', "Only you read this {note}, so an AI may open one of these itself when the {note} asks for it. A change still waits for your approval.") + '</p>' : '<p class="dim small">' + Hx('SayOthersCanReadThisNoteSoAnAIActsOnlyThroughAC1o8b', "Others can read this {note}, so an AI acts only through {a connection} the {note} names, and says which one would do what you ask.") + '</p>') + '</div>';
    const ctx = conn + (rows.length ? '<ul class="asxl">' + rows.map(crow).join('') + '</ul>' : r.off || r.line ? '' : '<p class="say dim">' + Hx('SayNothingOfYourContextAppliesToThisNote26c5', "Nothing of your {context} applies to this {note}.") + '</p>') + off;
    const body = r.none ? '<p class="say">' + Hx('SayAsItStandsThisNoteAsksNoAINothingWouldBeSent2shk', "As it stands, this {note} asks no AI: nothing would be sent to {a model}.") + '</p>' + (r.held.length ? '<ul class="spvh">' + r.held.map(h => '<li><b>@' + esc(h.handle) + '</b> <span>' + esc(h.why) + '</span></li>').join('') + '</ul>' : '')
      : r.stop ? '<p class="say">' + Hx('SayNothingWouldBeSentToAModel73x3', "Nothing would be sent to {a model}:") + '</p><p class="warn">' + esc(r.stop) + '</p>'
      : '<p class="say dim">' + Hx('SayWhatPublishingWouldSendAsTheNoteStandsLookin9n6n', "What publishing would send, as the {note} stands. Looking asks no AI and writes nothing.") + '</p>'
        + '<h3 class="spvt">' + Hx('SayWhoAnswers', "Who answers") + '</h3>' + who
        + '<h3 class="spvt">' + Hx('SayWhatEachIsSent', "What each is sent") + '</h3>' + sent
        + '<h3 class="spvt">' + Hx('SayYourContextForThisNote', "Your {context} for this {note}") + '</h3>' + ctx
        + '<p class="dim small">' + Hx('SayWhatYouSwitchOffHereIsLeftOutOfThisNoteOnlyA41dp', "What you switch off here is left out of this {note} only, and written when you publish. A part of a document switches its whole document.") + (hub ? ' ' + Hx('SayToSwitchSomethingOffForEveryNoteUse4ku8', "To switch something off for every {note}, use {}.", hub) : '') + '</p>'
        + '<p class="dim small">' + Hx('SayTheSizesOfThePartsCountATokenAsFourCharacter3n2c', "The sizes of the parts count a token as four characters. {A model} whose maker makes more tokens of the same text is said with its own count. A cost is that count at the list price the {ledger} holds for the {model}, with an answer taken at its usual length: what an answer did cost is said on the answer. What Mench finds near your words is found again as you publish, so it can differ.") + '</p>';
    const d = dialog(spvName(), spvPic(), body + '<p class="err" data-msg role="alert">' + esc(spv.said) + '</p>' + dlgEnd(''), {});
    d.classList.add('wide', 'spvdlg');
    return d;
  }
  async function spvRead() {
    const ta = $('ta'); if (!ta) return;
    const mine = ++spv.turn; spv.busy = true;
    const r = await post('/api/sendpreview', { text: fullText(ta.value), without: spvOut(), public: draft.pub || undefined }).catch(() => null);
    if (mine !== spv.turn) return;
    spv.busy = false;
    const d = $('dlg'); if (!d || !d.open || !d.classList.contains('spvdlg')) return;
    if (!r || !r.ok) { spv.said = (r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"); if (spv.data) spvDraw(); else { const say = d.querySelector('.say'); if (say) say.textContent = spv.said; } return; }
    spv.said = ''; spv.data = r; spvDraw();
  }
  async function sendPreviewOpen() {
    const ta = $('ta'); if (!ta || !ta.value.trim()) return;
    Object.assign(spv, { data: null, said: '' });
    const d = dialog(spvName(), spvPic(), '<p class="say dim">' + Hx('SayReadingYourNote822v', "Reading your {note}…") + '</p>' + dlgEnd(''), {});
    d.classList.add('wide', 'spvdlg');
    d.addEventListener('close', () => { d.classList.remove('wide', 'spvdlg'); spv.data = null; spv.turn++; spv.busy = false; if ($('ta')) planSoon(); }, { once: true });      // the next window opens at its own width; the line under the words says what is left out
    await spvRead();
  }
  document.addEventListener('click', async e => {
    const go = e.target.closest('[data-sendpreview]');
    if (go && go.closest('[data-write]')) { e.preventDefault(); return sendPreviewOpen(); }
    const sw = e.target.closest('[data-spvsw]'), off = e.target.closest('[data-spvoff]');
    if ((!sw && !off) || !spv.data || spv.busy) return;
    e.preventDefault();
    if (sw) {
      const id = Number(sw.dataset.spvsw), out = spvOut(), at = out.indexOf(id);
      if (at >= 0) out.splice(at, 1); else if (out.length < 40) out.push(id);
      sw.disabled = true;
    } else {
      const h = spv.data.offHandle; if (!h) return;
      if (off.dataset.spvoff === '1') insLine('@' + h); else refTake([h]);
      off.disabled = true;
    }
    await spvRead();
  });
