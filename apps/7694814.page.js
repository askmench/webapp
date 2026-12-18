  /* Context Hub, with Context Costs (apps/7694814.js; Shervin, 15 December 2026, greenlit 16 December): everything a member's
     AIs are told beyond the post they answer, layer by layer: what the site sets, what is theirs, what they saved from
     others and what the packs they use lead to. Each item says its kind, its size, who may read an answer that was told
     it, how often it was told in the last thirty days and what that cost, and when it was last told. A switch turns one
     of their own off: it is then told to no AI that answers them, at once, and on again with the same press. The names of
     the app, of the part that counts and of each kind are the ledger's. Sizes in tokens are the characters divided by four. */
  const cx = { data: null, show: 'all', busy: new Set() };
  /* Add any post to your context (Shervin, 18 December 2026: "One press on any post: keep as memory, as knowledge, or pin
     to this conversation"). From a post's dropdown. A post of the reader's own opens to change with the line that makes it
     a memory or a document; somebody else's opens as a new post of the reader's own, to read first. Either way nothing is
     written until they press Publish. A pin is written at the press, and taken off in a second step. */
  const ax = { tag: '', entry: null, data: null, busy: false, said: '' };
  const axTitle = () => (ax.entry && ax.entry.name) || W('AddToContext') || Tx('SayAddToMyContext41o9', "Add to My Context");
  function axDraw() {
    const r = ax.data, tagLink = '<a class="u" href="/' + esc(ax.tag) + '">#' + esc(ax.tag) + '</a>';
    const kind = k => '<li class="axr"><span class="axk">' + coverIcon(k.cover, 'book-open') + '<b>' + esc(k.name) + '</b></span>'
      + '<span class="axs dim">' + (k.is ? Hx('SayThisPostIsOneAlready7dms', "This post is one already.") : r.post.mine ? Hx('SayItOpensToChangeWithOneLineAddedPressPublishT55g5', "It opens to change with one line added. Press Publish to keep it.")
        : k.key === 'memory' ? Hx('SayANewPostOfYourOwnOpensWithItsWordsReadItChan1b00', "A new post of your own opens with its words{}. Read it, change it, and press Publish.", (r.post.long ? Hx('SayCutToTheCharactersOneMemoryIsTold51jt', ", cut to the {} characters one memory is told", n(r.most.copy)) : ''))
        : Hx('SayANewPostOfYourOwnOpensThatLeadsToItSoYourAIs0d7j', "A new post of your own opens that leads to it, so your AIs read it as a part of your document. No word of it is copied.")) + '</span>'
      + (k.is ? '<span class="axdone">' + icon('check') + '</span>' : '<button type="button" class="btn small" data-axkind="' + esc(k.key) + '"' + (ax.busy ? ' disabled' : '') + '>' + Hx('SayKeep', "Keep") + '</button>') + '</li>';
    const p = r.pin, pin = !p ? '' : '<li class="axr"><span class="axk">' + coverIcon(p.cover, 'paperclip') + '<b>' + esc(p.name || Tx('SayPin', "Pin")) + '</b></span>'
      + '<span class="axs dim">' + (p.pinned ? Hx('SayPinnedToTheConversationThatStartsAt', "Pinned to the conversation that starts at") + ' ' : Hx('SayPinItToTheConversationThatStartsAt', "Pin it to the conversation that starts at") + ' ') + '<a class="u" href="/' + esc(p.root) + '">#' + esc(p.root) + '</a>' + Hx('SayOfPinned6rtz', ": {} of {} pinned.", n(p.pins), n(p.most)) + (p.on ? ' ' + Hx('SayEachAnswerInItIsToldWhatIsPinned3j45', "Each answer in it is told what is pinned.") : ' ' + Hx('SayPinsAreToldOnceThreadMemoryIsTurnedOnIn61j0', "Pins are told once Thread Memory is turned on in {}.", (esc(W('AIUsage'))))) + '</span>'
      + '<button type="button" class="btn small' + (p.pinned ? ' line' : '') + '" data-axpin="' + (p.pinned ? 'off' : 'on') + '"' + (ax.busy || (!p.pinned && p.pins >= p.most) ? ' disabled' : '') + '>' + (p.pinned ? Hx('SayUnpin', "Unpin") : Hx('SayPin', "Pin")) + '</button></li>';
    const body = '<p class="say dim">' + tagLink + ' ' + esc(r.post.title) + (r.post.limited && !r.post.mine ? ' <span class="axlim">' + icon('lock') + ' ' + Hx('SayNotEveryoneCanReadItSoWhatYouKeepOfItIsLimit6r6z', "Not everyone can read it, so what you keep of it is limited to you.") + '</span>' : '') + '</p>'
      + '<ul class="axl">' + r.kinds.map(kind).join('') + pin + '</ul><p class="err" data-msg role="alert">' + esc(ax.said) + '</p>' + dlgEnd('');
    const d = dialog(axTitle(), coverIcon(ax.entry && ax.entry.cover, 'plus'), body, {});
    d.classList.add('wide', 'axdlg');
    return d;
  }
  async function addContextOpen(tag, entry) {
    Object.assign(ax, { tag, entry, data: null, busy: false, said: '' });
    const d = dialog(axTitle(), coverIcon(entry && entry.cover, 'plus'), '<p class="say dim">' + Hx('SayReading8m1r', "Reading #{}…", esc(tag)) + '</p>' + dlgEnd(''), {});
    d.addEventListener('close', () => { d.classList.remove('wide', 'axdlg'); ax.data = null; }, { once: true });      // the next window opens at its own width
    const r = await post('/api/contexthub', { add: 'open', post: tag }).catch(e => ({ ok: false, error: e.message }));
    if (!d.open || ax.tag !== tag) return;
    if (!r || !r.ok) { const say = d.querySelector('.say'); if (say) say.textContent = (r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"); return; }
    ax.data = r; axDraw();
  }
  document.addEventListener('click', async e => {
    const keep = e.target.closest('[data-axkind]'), pin = e.target.closest('[data-axpin]');
    if ((!keep && !pin) || !ax.data || ax.busy) return;
    e.preventDefault();
    if (keep) {      // the writing window takes it from here: their own post with the line added, or a new post of theirs
      const k = ax.data.kinds.find(v => v.key === keep.dataset.axkind), mine = ax.data.post.mine, tag = ax.tag; if (!k || k.is) return;
      const d = keep.closest('dialog'); if (d) d.close();
      return mine ? composer({ edit: tag, addLine: k.line }) : composer({ text: k.text, atStart: true });
    }
    const on = pin.dataset.axpin === 'on';
    const go = async () => { ax.busy = true; ax.said = ''; axDraw();
      const r = await post('/api/contexthub', { add: 'pin', post: ax.tag, on }).catch(() => null);
      ax.busy = false; if (!ax.data) return;
      if (r && r.ok) { ax.data.pin.pins += (r.pinned ? 1 : -1) * (r.chains ? 1 : 0); ax.data.pin.pinned = r.pinned; } else ax.said = (r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again");
      axDraw(); };
    if (on) return go();
    if (await sure(Tx('SayTakeThisPostOffTheConversationItIsPinnedTo4wrf', "Take this post off the conversation it is pinned to?"), Tx('SayUnpin', "Unpin"))) return go();      // taking back is asked once more
  });
  /* Sources on an answer (Shervin, 18 December 2026: "Each answer links the context items it was told, with 'don't use this
     again' in one press"). From the dropdown of an answer an AI wrote for the reader: the posts that answer was told beyond
     the post it answered, each by its kind and name, with how much of it was told and what that cost. A post of theirs
     has the Hub's own switch: off, it is told to no answer again. Only the member who asked is shown any of it. */
  const asx = { tag: '', entry: null, data: null, busy: new Set(), said: '' };
  const asxTitle = () => (asx.entry && asx.entry.name) || W('AISources') || Tx('SaySources', "Sources");
  function asxDraw() {
    const r = asx.data, tagLink = '<a class="u" href="/' + esc(asx.tag) + '">#' + esc(asx.tag) + '</a>', hub = r.hub ? '<a class="u" href="/' + esc(String(r.hub.handle).toLowerCase()) + '">' + esc(r.hub.name) + '</a>' : '';
    const row = x => '<li class="asxr' + (x.on ? '' : ' off') + '"><span class="asxk" title="' + esc(x.kind.name) + '">' + coverIcon(x.kind.cover, 'book-open') + '<span>' + esc(x.kind.name) + '</span></span>'
      + '<a class="asxt" href="/' + esc(x.post) + '">' + esc(x.title) + '</a>'
      + '<span class="asxn dim">' + Hx('SayTokens9dz0', "~{} tokens", cxTokens(x.tokens)) + (x.cost !== null && x.cost !== undefined ? ' · ' + cxCost(x.cost) : '') + '</span>'
      + (x.mine ? '<button type="button" class="lmesw" role="switch" aria-checked="' + x.on + '" data-asxsw="' + esc(x.post) + '"' + (asx.busy.has(x.post) ? ' disabled' : '') + ' aria-label="' + Hx('SayTellMyAIs3kk9', "Tell my AIs: {}", esc(x.title)) + '"><i></i></button>'
        : '<span class="asxfix dim" title="' + Hx('SayWhatThisSiteOrATeamSetsIsToldToEveryAnswerHe1qzw', "What this site or a team sets is told to every answer here: it is not yours to switch off") + '">' + esc(x.project ? x.project.name : Tx('SaySetByThisSite', "Set by this site")) + '</span>') + '</li>';
    const body = '<p class="say dim">' + (r.sources.length || r.more ? Hx('SayBeyondThePostItAnswersAndTheConversationAbov54ul', "Beyond the post it answers and the conversation above it, {} was told these. Switch one of yours off and no answer is told it again.", tagLink) : Hx('SayWasToldNothingBeyondThePostItAnswersAndTheCo76xl', "{} was told nothing beyond the post it answers and the conversation above it.", tagLink)) + '</p>'
      + (r.sources.length ? '<ul class="asxl">' + r.sources.map(row).join('') + '</ul>' : '')
      + (r.more ? '<p class="dim small">' + Hx('SayMoreThatAreNotAmongWhatYourAIsAreToldTodayRe5t54', "{} more that are not among what your AIs are told today: removed since, no longer yours to read, or the memory of a conversation.", n(r.more)) + '</p>' : '')
      + (r.line ? '<p class="say dim">' + Hx('SayItWasAlsoToldOfYourConnectionsInALineForEach0saz', "{}: it was also told {} of your connections, in a line for each: the service, and what your permissions allow an AI there. You switch that in AI Settings.", '<b>' + esc(r.line.name) + '</b>', (esc(n(r.line.n)))) + '</p>' : '')
      + '<p class="err" data-msg role="alert">' + esc(asx.said) + '</p>'
      + (hub ? '<p class="dim small">' + Hx('SayEverythingYourAIsAreToldIsIn67xo', "Everything your AIs are told is in {}.", hub) + '</p>' : '') + dlgEnd('');
    const d = dialog(asxTitle(), coverIcon(asx.entry && asx.entry.cover, 'list-ul'), body, {});
    d.classList.add('wide', 'asxdlg');
    return d;
  }
  async function aiSourcesOpen(tag, entry) {
    Object.assign(asx, { tag, entry, data: null, said: '' }); asx.busy.clear();
    const d = dialog(asxTitle(), coverIcon(entry && entry.cover, 'list-ul'), '<p class="say dim">' + Hx('SayReading8m1r', "Reading #{}…", esc(tag)) + '</p>' + dlgEnd(''), {});
    d.addEventListener('close', () => { d.classList.remove('wide', 'asxdlg'); asx.data = null; }, { once: true });      // the next window opens at its own width
    const r = await get('/api/contexthub?sources=' + encodeURIComponent(tag)).catch(e => ({ ok: false, error: e.message }));
    if (!d.open || asx.tag !== tag) return;
    if (!r || !r.ok) { const say = d.querySelector('.say'); if (say) say.textContent = (r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"); return; }
    asx.data = r; asxDraw();
  }
  document.addEventListener('click', async e => {
    const sw = e.target.closest('[data-asxsw]'); if (!sw || !asx.data || sw.disabled) return;
    e.preventDefault();
    const x = asx.data.sources.find(v => v.post === sw.dataset.asxsw); if (!x) return;
    const on = !x.on; asx.busy.add(x.post); sw.disabled = true; asx.said = '';
    const r = await post('/api/contexthub', { post: x.post, on }).catch(() => null);
    asx.busy.delete(x.post);
    if (r && r.ok) x.on = on; else asx.said = (r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again");
    if (asx.data) asxDraw();
  });
  const cxTokens = t => (t >= 10000 ? Math.round(t / 1000) + 'K' : t >= 1000 ? (Math.round(t / 100) / 10) + 'K' : n(t));
  const cxCost = c => c === null || c === undefined ? '' : c >= 1 ? '$' + c.toFixed(2) : c >= 0.01 ? '$' + c.toFixed(3) : c > 0 ? '$' + c.toFixed(4) : '$0';
  const cxLayers = () => [['site', Tx('SaySetByThisSite', "Set by this site")], ['project', Tx('SaySetByYourTeams', "Set by your teams")], ['own', Tx('SayYours', "Yours")], ['saved', Tx('SaySavedFromOthers', "Saved from others")], ['pack', Tx('SayFromPacksYouUse', "From packs you use")]];
  const cxReads = r => r.reads === 'me' ? [icon('lock'), Tx('SayOnlyYou', "Only you"), Tx('SayToldOnlyForAPostLimitedToYouSoNoAnswerOthers5nw4', "Told only for a post limited to you, so no answer others read is fed by it")]
    : r.reads === 'some' ? [icon('lock'), Tx('SayLimited', "Limited"), Tx('SayToldOnlyForAPostWithTheSameLimitsSoTheSamePe2r2g', "Told only for a post with the same limits, so the same people read the answer")]
    : ['', Tx('SayEveryone', "Everyone"), Tx('SayOpenToEveryoneSoItIsToldForAnyPostOfYours55n6', "Open to everyone, so it is told for any post of yours")];
  const cxFlag = (f, r, d) => f === 'cut' ? [Tx('SayCutShort', "Cut short"), Tx('SayLongerThanOneAnswerIsToldOnlyItsFirstCharact676c', "Longer than one answer is told: only its first {} characters are sent", n(r.each))]
    : f === 'repeated' ? [Tx('SayRepeated', "Repeated"), Tx('SayAnotherItemOfTheSameKindSaysTheSameWords', "Another item of the same kind says the same words")]
    : f === 'lapsed' ? [Tx('SayLapsed', "Lapsed"), Tx('SayItsExpiryDateHasPassedSoItIsToldToNoAnswerSt8moc', "Its expiry date has passed, so it is told to no answer. Still true? Switch it on to keep it, or set a new date")]
    : f === 'review' ? [Tx('SayStillTrue4y7i', "Still true?"), Tx('SayItsReviewDateHasComeHaveALookThenSetANewDate51j4', "Its review date has come. Have a look, then set a new date or take the date off")]
    : [Tx('SayUnused', "Unused"), Tx('SayNotToldToAnyAnswerInTheLastDays110d', "Not told to any answer in the last {} days", d.days)];
  const cxShown = (r, show) => show === 'all' || (show === 'look' ? r.flags.length > 0 : show === 'off' ? !r.on : r.kind === show);
  // Project Context (Shervin, 15 December 2026): an item of the member's own is shared with a project they run by naming the
  // project in it. The press opens the post to change, with the project on a line of its own at its end; nothing is written
  // until they press Publish. A project's context is set by those who run it, so only those projects are offered.
  const cxCanShare = (r, d) => r.from !== 'own' ? [] : (d.projects || []).filter(p => p.runs && !(r.shared || []).some(x => x.handle === p.handle));
  function cxShare(row) {
    const d = cx.data, can = cxCanShare(row, d); if (!can.length) return;
    const q = Tx('SayShareWithATeam06si', "Share \"{}\" with a team", row.title), dl = document.createElement('dialog'); dl.className = 'sheet cxshd'; dl.setAttribute('aria-label', q);
    dl.innerHTML = '<p class="q">' + esc(q) + '</p><p class="dim">' + Hx('SayEveryMembersAIIsThenToldItForAPostOfTheirsTh8rkh', "Every member's AI is then told it for a post of theirs that names the team. It opens to change with the team on a line of its own: press Publish to share it. Who may read the post stays as it is, so one limited to you is still told to you alone.") + '</p>'
      + '<div class="cxshl">' + can.map(p => '<button type="button" class="btn line" data-cxto="' + esc(p.handle) + '">' + coverIcon(p.cover, 'folder-open') + '<span>' + esc(p.name) + '</span></button>').join('') + '</div>'
      + '<div class="row"><button type="button" class="btn line" data-no>' + Hx('SayCancel', "Cancel") + '</button></div>';
    dl.addEventListener('close', () => dl.remove());
    dl.addEventListener('click', e => { const to = e.target.closest('[data-cxto]'); if (e.target === dl || e.target.closest('[data-no]')) return dl.close(); if (!to) return; dl.close(); composer({ edit: row.post, addLine: '@' + to.dataset.cxto }); });
    document.body.appendChild(dl); dl.showModal();
  }
  /* Expiry and review dates (Shervin, 18 December 2026: "A memory or document expires or asks 'still true?' after a set
     time, and switches off when it lapses"). A date on a row of the member's own: it expires then (told to no answer from
     that day on), or it is due a look (the Hub asks, and it is told as before). The day ends where the member is. */
  const cxDay = at => new Date(at).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
  const cxUntilSays = u => (u.kind === 'expires' ? (u.past ? Tx('SayLapsed', "Lapsed") + ' ' : Tx('SayExpires', "Expires") + ' ') : (u.past ? Tx('SayDueALookSince', "Due a look since") + ' ' : Tx('SayReview', "Review") + ' ')) + esc(cxDay(u.at));
  const cxDayEnd = ymd => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(ymd || '')); return m ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]), 23, 59, 59, 999) : null; };
  const cxYmd = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  function cxUntilWin(row) {
    const u = row.until || null, kind = u ? u.kind : 'expires', tomorrow = new Date(Date.now() + 86400000), day = u && !u.past ? cxYmd(new Date(u.at)) : '';
    const body = '<p class="say dim"><a class="u" href="/' + encodeURIComponent(row.post) + '">' + esc(row.title) + '</a>' + (u ? ' · ' + cxUntilSays(u) : '') + '</p>'
      + '<div class="cxuk" role="radiogroup" aria-label="' + Hx('SayWhatHappensOnThatDay', "What happens on that day") + '">'
      + '<label><input type="radio" name="kind" value="expires"' + (kind === 'expires' ? ' checked' : '') + '><span><b>' + Hx('SayItExpires', "It expires") + '</b><small class="dim">' + Hx('SayFromTheEndOfThatDayItIsToldToNoAnswerAsIfYou4uo3', "From the end of that day it is told to no answer, as if you had switched it off. It stays in this list as lapsed.") + '</small></span></label>'
      + '<label><input type="radio" name="kind" value="review"' + (kind === 'review' ? ' checked' : '') + '><span><b>' + Hx('SayAskMeIfItIsStillTrue', "Ask me if it is still true") + '</b><small class="dim">' + Hx('SayItIsToldAsBeforeFromThatDayThisListMarksItFo13a4', "It is told as before. From that day this list marks it for a look.") + '</small></span></label></div>'
      + '<label class="vh" for="cxuday">' + Hx('SayTheDay', "The day") + '</label><input class="field" type="date" id="cxuday" name="day" min="' + cxYmd(tomorrow) + '" value="' + esc(day) + '" required>'
      + '<div class="cxuq">' + [30, 90, 180, 365].map(nd => '<button type="button" class="btn small line" data-cxudays="' + nd + '">' + Hx('SayInDays5wus', "In {} days", n(nd)) + '</button>').join('') + '</div>'
      + '<p class="err" data-msg role="alert"></p><div class="dlgbtns">' + (u ? '<button type="button" class="btn line" data-cxunone="' + esc(row.post) + '">' + Hx('SayNoDate', "No date") + '</button>' : '') + '<button type="submit" class="btn">' + Hx('SaySave', "Save") + '</button></div>';
    const d = dialog(u ? Tx('SayChangeTheDate', "Change the date") : 'Set a date', icon('calendar'), body, { cxuform: row.post });      // (the window is one form: it carries which post the date is for)
    d.classList.add('cxudlg');
    d.addEventListener('close', () => d.classList.remove('cxudlg'), { once: true });
    return d;
  }
  const cxUntilSend = async (form, body) => {
    const say = form.querySelector('[data-msg]'), btns = [...form.querySelectorAll('button')]; btns.forEach(b => { b.disabled = true; });
    const r = await post('/api/contexthub', body).catch(() => null);
    if (!r || !r.ok) { btns.forEach(b => { b.disabled = false; }); if (say) say.textContent = (r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"); return; }
    const d = form.closest('dialog'); if (d) d.close();
    toast(body.until === 'none' ? Tx('SayTheDateIsOffItIsToldAsAnyItemOfYoursIs9wuw', "The date is off: it is told as any item of yours is") : body.until === 'expires' ? Tx('SayItExpiresAtTheEndOfThatDay', "It expires at the end of that day") : Tx('SayYouWillBeAskedOnThatDay', "You will be asked on that day"));
    const fresh = await get('/api/contexthub').catch(() => null); if (fresh && fresh.ok) cx.data = fresh;
    cxDraw();
  };
  document.addEventListener('click', e => {
    const open = e.target.closest('[data-cxuntil]'), days = e.target.closest('[data-cxudays]'), none = e.target.closest('[data-cxunone]');
    if (open && cx.data) { e.preventDefault(); const row = cx.data.rows.find(x => x.post === open.dataset.cxuntil); return row && row.mine ? cxUntilWin(row) : undefined; }
    if (days) { e.preventDefault(); const f = days.closest('form'), inp = f && f.querySelector('#cxuday'); if (inp) inp.value = cxYmd(new Date(Date.now() + Number(days.dataset.cxudays) * 86400000)); return; }
    if (none) { e.preventDefault(); return cxUntilSend(none.closest('form'), { until: 'none', post: none.dataset.cxunone }); }
  });
  document.addEventListener('submit', e => {
    const f = e.target.closest('[data-cxuform]'); if (!f) return;
    e.preventDefault();
    const end = cxDayEnd(f.querySelector('#cxuday').value), kind = (f.querySelector('input[name=kind]:checked') || {}).value || 'expires', say = f.querySelector('[data-msg]');
    if (!end || end <= new Date()) { if (say) say.textContent = Tx('SayChooseADayAfterToday', "Choose a day after today"); return; }
    cxUntilSend(f, { until: kind, post: f.dataset.cxuform, at: end.toISOString() });
  });
  function cxRow(r, d) {
    const k = d.kinds.find(x => x.kind === r.kind) || { name: r.kind, cover: '', handle: '' }, reads = cxReads(r), busy = cx.busy.has(r.post);
    const told = r.told ? '<b>' + n(r.told) + '×</b> <span class="dim">' + Hx('SayTokens9dz0', "~{} tokens", cxTokens(r.toldTokens)) + (r.cost !== null ? ' · ' + cxCost(r.cost) : '') + '</span>' : '<span class="dim">' + Hx('SayNotTold', "Not told") + '</span>';
    return '<li class="cxr' + (r.on ? '' : ' off') + '" data-cxpost="' + esc(r.post) + '">'
      + (r.mine ? '<button type="button" class="lmesw" role="switch" aria-checked="' + r.on + '" data-cxsw="' + esc(r.post) + '"' + (busy ? ' disabled' : '') + ' aria-label="' + Hx('SayTellMyAIs3kk9', "Tell my AIs: {}", esc(r.title)) + '"><i></i></button>'
        : '<span class="cxfix" title="' + Hx('SaySetForEveryAnswerHereNotYoursToSwitchOff2rwh', "Set for every answer here: not yours to switch off") + '">' + icon('lock') + '</span>')
      + '<span class="cxk" data-glance="@' + esc(k.handle) + '" title="' + esc(k.name) + '">' + coverIcon(k.cover, 'book-open') + '</span>'
      + '<span class="cxt"><a class="u" href="/' + encodeURIComponent(r.post) + '">' + esc(r.title) + '</a><small class="dim">' + esc(k.name) + (r.project ? ' · ' + esc(r.project.name) : '') + (r.from !== 'own' && r.by ? ' · @' + esc(r.by) : '')
        + (r.agents || []).map(a => ' · <span title="' + Hx('SayItNamesYourAgentItIsToldWhenThatAgentAnswers89zy', "It names your agent {}: it is told when that agent answers, and to no other answer", esc(a.name)) + '">' + icon('user-gear') + Hx('SayFor6fw3', "For {}", esc(a.name)) + '</span>').join('')
        + (r.shared || []).map(p => ' · <span title="' + (p.runs ? Hx('SayItNamesWhichYouRunItIsToldToEveryMembersAIFo63i3', "It names {}, which you run: it is told to every member's AI for a post that names the team", esc(p.name)) : Hx('SayItNamesButOnlyThoseWhoRunATeamSetItsContextF02w1', "It names {}, but only those who run a team set its context: for its other members this has no force", esc(p.name))) + '">' + icon('share-nodes') + (p.runs ? Hx('SaySharedWith0fms', "Shared with {}", esc(p.name)) : Hx('SayNames3dtl', "Names {}", esc(p.name))) + '</span>').join('')
        + ' · <span title="' + Hx('SayCharactersAboutTokens28w2', "{} characters, about {} tokens", n(r.chars), n(r.tokens)) + '">' + Hx('SayTokens9dz0', "~{} tokens", cxTokens(r.tokens)) + '</span>'
        + ' · <span class="cxrd" title="' + esc(reads[2]) + '">' + reads[0] + esc(reads[1]) + '</span>'
        + r.flags.map(f => { const [name, why] = cxFlag(f, r, d); return ' <span class="cxf" title="' + esc(why) + '">' + esc(name) + '</span>'; }).join('')
        + (r.mine ? ' <button type="button" class="cxsh cxun" data-cxuntil="' + esc(r.post) + '">' + icon('calendar') + (r.until ? cxUntilSays(r.until) : Hx('SaySetADate', "Set a date")) + '</button>' : '')
        + (cxCanShare(r, d).length ? ' <button type="button" class="cxsh" data-cxshare="' + esc(r.post) + '">' + icon('share-nodes') + Hx('SayShareWithATeam', "Share with a team") + '</button>' : '') + '</small></span>'
      + '<span class="cxc cxtd">' + told + '</span>'
      + '<span class="cxc cxla dim"' + (r.last ? ' title="' + esc(new Date(r.last).toLocaleString()) + '"' : '') + '>' + (r.last ? esc(ago(r.last)) : '–') + '</span></li>';
  }
  /* Thread Memory (threadmemory.js): the conversations the member keeps a memory of, or pinned posts to. Each opens in a window:
     the summary, theirs to rewrite (their own words then stand until the next summary is due), and the posts pinned to the
     conversation, one #hashtag a line. Any conversation is opened by the hashtag of a post in it. Nothing is written before Save. */
  function cxThreads(d) {
    const T = d.thread; if (!T || !T.feature) return '';
    const row = c => { const m = c.memory;
      return '<li class="cxr cxtr" data-cxchat="' + esc(c.root) + '"><span></span><span class="cxk">' + coverIcon(T.feature.cover, 'timeline') + '</span>'
        + '<span class="cxt"><a class="u" href="/' + encodeURIComponent(c.root) + '">' + esc(c.title) + '</a><small class="dim">' + Hx('SayPosts47n1', "{} posts", n(c.posts))
          + (m ? ' · ' + Hx('SayTokens9dz0', "~{} tokens", cxTokens(m.tokens)) + ' · ' + (m.mine ? Hx('SayWrittenByYou8g6n', "written by you") : m.by ? Hx('SayWrittenBy7alu', "written by {}", esc(m.by.name)) : '') : ' · ' + Hx('SayNoSummaryYet8l3m', "no summary yet"))
          + (c.pins.length ? ' · ' + icon('thumbtack') + Hx('SayPinned7ztp', "{} pinned", n(c.pins.length)) : '')
          + ' <button type="button" class="cxsh" data-cxthread="' + esc(c.root) + '">' + icon('pen') + Hx('SayOpen', "Open") + '</button></small></span>'
        + '<span class="cxc cxtd">' + (m && m.told ? '<b>' + n(m.told) + '×</b>' + (m.cost !== null ? ' <span class="dim">' + cxCost(m.cost) + '</span>' : '') : '<span class="dim">' + Hx('SayNotTold', "Not told") + '</span>') + '</span>'
        + '<span class="cxc cxla dim">' + (m && m.at ? esc(ago(m.at)) : '–') + '</span></li>'; };
    return '<section class="cxth" id="threadmemory"><h2 class="sec cxlh"><span data-glance="@' + esc(T.feature.handle) + '">' + coverIcon(T.feature.cover, 'timeline') + ' ' + esc(T.feature.name) + '</span><b>' + n(T.chats.length) + '</b></h2>'
      + (T.feature.about ? '<p class="hint">' + esc(T.feature.about) + '</p>' : '')
      + (T.on ? '' : '<p class="hint cxoff">' + icon('toggle-off') + ' ' + Hx('SayItIsOffSoNoSummaryIsWrittenAndNoneIsToldTurn8vpl', "It is off, so no summary is written and none is told. Turn it on under AI Features in {}: each summary is one question to the model you choose there, paid with your own key.", '<a href="' + urlOf('usage') + '#aifeatures">' + esc(W(APP_VIEWS.usage)) + '</a>') + '</p>')
      + (T.chats.length ? '<ul class="cxl">' + T.chats.map(row).join('') + '</ul>' : '')
      + '<form class="cxtf" data-cxtfind novalidate><input class="field" name="post" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="81" placeholder="' + Hx('SayHashtagOfAnyPostInAConversation2nle', "#Hashtag of any post in a conversation") + '" aria-label="' + Hx('SayTheHashtagOfAnyPostInAConversation', "The hashtag of any post in a conversation") + '"><button class="btn line small">' + Hx('SayOpenItsMemory', "Open its memory") + '</button></form></section>';
  }
  function cxThreadWin(c) {
    let d = $('cxtdlg'); if (!d) { d = document.createElement('dialog'); d.id = 'cxtdlg'; d.className = 'dlg wr cxtdlg'; document.body.appendChild(d); d.addEventListener('close', () => { d.innerHTML = ''; });
      d.addEventListener('click', e => { if (e.target.closest('[data-close]')) d.close(); }); }
    const m = c.memory, name = (cx.data && cx.data.thread && cx.data.thread.feature ? cx.data.thread.feature.name : W('ThreadMemory'));
    d.setAttribute('aria-label', name + ': ' + c.title);
    d.innerHTML = '<form class="sortform" data-cxtsave="' + esc(c.root) + '" novalidate><div class="dhead"><b>' + esc(name) + '</b><button type="button" class="tdots" data-close aria-label="' + Hx('SayClose', "Close") + '">' + icon('times') + '</button></div>'
      + '<p class="say"><a class="u" href="/' + encodeURIComponent(c.root) + '" data-close>' + esc(c.title) + '</a> <span class="dim">' + Hx('SayPosts47n1', "{} posts", n(c.posts)) + '</span></p>'
      + fl('cxtsum', Tx('SayWhatIsKeptOfThisConversation', "What is kept of this conversation"), '<textarea class="field" id="cxtsum" name="text" rows="9" maxlength="3000">' + esc(m ? m.text : '') + '</textarea>',
        m ? (m.mine ? Hx('SayYourOwnWordsTheyStandUntilTheNextSummaryIsDu9sh2', "Your own words. They stand until the next summary is due, which starts from them.") : Hx('SayWrittenByChangeItAndYourWordsStandUntilTheNe1dz4', "Written by {}{}. Change it and your words stand until the next summary is due, which starts from them. Empty it and nothing is kept.", esc(m.by ? m.by.name : ''), m.at ? ', ' + esc(ago(m.at)) : ''))
          : Hx('SayNothingIsKeptYetASummaryIsWrittenOnceTheConv1a97', "Nothing is kept yet. A summary is written once the conversation is longer than five posts, or write your own here."))
      + fl('cxtpins', Tx('SayPostsPinnedToIt', "Posts pinned to it"), '<textarea class="field" id="cxtpins" name="pins" rows="3" spellcheck="false" autocapitalize="off" placeholder="' + Hx('SayHashtag4vwl', "#Hashtag") + '">' + esc(c.pins.map(x => '#' + x.post).join('\n')) + '</textarea>',
        Hx('SayOneHashtagALineSixAtMostAPinnedPostIsToldWho33rx', "One #hashtag a line, six at most. A pinned post is told whole to every answer your AI writes in this conversation."))
      + '<p class="err" data-msg role="alert"></p><div class="dlgbtns"><button type="button" class="btn line" data-close>' + Hx('SayCancel', "Cancel") + '</button><button class="btn">' + Hx('SaySave', "Save") + '</button></div></form>';
    if (!d.open) d.showModal();
  }
  // a conversation found by the hashtag of any post in it is read before its window opens: asked for once (page/onewindow.js)
  const cxThreadOpen = windowOnce(async tag => {
    const r = await get('/api/contexthub?thread=' + encodeURIComponent(String(tag).replace(/^#/, ''))).catch(() => null);
    if (!r || !r.ok) return toast((r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"));
    cxThreadWin(r.thread);
  });
  function cxHtml(d) {
    const T = d.totals, costs = d.costs || { handle: 'ContextCosts', name: W('ContextCosts'), cover: '', about: '' };
    const tile = (big, label, tip) => '<div class="cxtile"' + (tip ? ' title="' + esc(tip) + '"' : '') + '><b>' + big + '</b><span>' + esc(label) + '</span></div>';
    const chips = [['all', Tx('SayAll', "All"), d.rows.length], ...d.kinds.map(k => [k.kind, k.name, d.rows.filter(r => r.kind === k.kind).length]), ['look', Tx('SayWorthALook', "Worth a look"), T.flagged], ['off', Tx('SaySwitchedOff', "Switched off"), d.rows.filter(r => !r.on).length]];
    const shown = d.rows.filter(r => cxShown(r, cx.show));
    const head = '<li class="cxr cxhd" aria-hidden="true"><span></span><span></span><span class="cxt">' + Hx('SayItemItsSizeAndWhoReadsAnAnswerThatWasToldIt8k67', "Item, its size, and who reads an answer that was told it") + '</span><span class="cxc cxtd">' + Hx('SayToldLastDays9byr', "Told, last {} days", d.days) + '</span><span class="cxc cxla">' + Hx('SayLastTold', "Last told") + '</span></li>';
    const layers = cxLayers().map(([from, name]) => { const rows = shown.filter(r => r.from === from); return rows.length ? '<h2 class="sec cxlh"><span>' + esc(name) + '</span><b>' + n(rows.length) + '</b></h2><ul class="cxl">' + head + rows.map(r => cxRow(r, d)).join('') + '</ul>' : ''; }).join('');
    return appHead('ContextHub') + '<div class="cx">'
      + (d.app.about ? '<p class="note dim">' + esc(d.app.about) + '</p>' : '')
      + '<section class="cxsum" id="contextcosts"><h2 class="sec"><span data-glance="@' + esc(costs.handle) + '">' + coverIcon(costs.cover, 'scale-balanced') + ' ' + esc(costs.name) + '</span></h2>'
      + '<div class="cxtiles">' + tile(n(T.on) + '<small> / ' + n(T.items) + '</small>', Tx('SayItemsSwitchedOn', "Items switched on"))
        + tile('~' + cxTokens(T.tokens), Tx('SayTokensIfAllOfItWereTold', "Tokens if all of it were told"), Tx('SayTheCharactersOfEveryItemThatIsOnDividedByOne1vur', "The characters of every item that is on, divided by {}. One answer is told only what applies to its post.", d.charsAToken))
        + tile(n(T.told) + '×', Tx('SayItemsToldLastDays9ql3', "Items told, last {} days", d.days), Tx('SayAboutTokensInAll0i02', "About {} tokens in all", n(T.toldTokens)))
        + tile(T.cost === null ? '–' : cxCost(T.cost), Tx('SayTakenToHaveCost', "Taken to have cost"), Tx('SayTheTokensToldAtTheInputPriceOfTheModelThatAn8byj', "The tokens told, at the input price of the model that answered, where it is priced in US dollars. Part of what those answers cost, not added to it."))
        + '</div>'
      + '<p class="hint">' + (d.since ? Hx('SayCountedSinceASizeInTokensIsItsCharactersDivi9qo7', "Counted since {}. A size in tokens is its characters divided by {}; what a model counts differs a little.", esc(new Date(d.since).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' })), d.charsAToken)
        : Hx('SayNothingHasBeenToldSinceCountingBeganTheNextA7oqk', "Nothing has been told since counting began: the next answer one of your AIs writes is counted here. A size in tokens is its characters divided by {}.", d.charsAToken)) + '</p></section>'
      + '<div class="chips cxchips" role="group" aria-label="' + Hx('SayShow', "Show") + '">' + chips.filter(c => c[0] === 'all' || c[2] > 0 || c[0] === cx.show).map(([key, name, count]) => '<button type="button" class="pfchip" data-cxshow="' + esc(key) + '" aria-pressed="' + (cx.show === key) + '">' + esc(name) + ' <b>' + n(count) + '</b></button>').join('') + '</div>'
      + (d.rows.length ? (layers || empty(Tx('SayNothingToShowHere', "Nothing to show here"), Tx('SayChooseAnotherFilterAbove00gs', "Choose another filter above.")))
        : empty(Tx('SayYourAIsAreToldNothingBeyondEachPostYet9lq1', "Your AIs are told nothing beyond each post yet"), Tx('SayWriteAPostThatMentionsOneOfTheseAndItIsListe63zs', "Write a post that mentions one of these and it is listed here: {}", d.kinds.map(k => '@' + k.handle).join(', '))))
      + cxThreads(d)
      + '</div>';
  }
  const cxDraw = () => { const box = document.querySelector('.cx'); if (!box || !cx.data) return; const y = window.scrollY, tmp = document.createElement('div'); tmp.innerHTML = cxHtml(cx.data); const next = tmp.querySelector('.cx'); if (next) box.replaceWith(next); window.scrollTo(0, y); };
  views.contexthub = async () => {
    if (!ME) return signInFirst();
    document.title = W('ContextHub') + ' | ' + SITE.name;
    const r = await get('/api/contexthub').catch(e => ({ ok: false, error: e.message }));
    if (!r || !r.ok) return appHead('ContextHub') + empty(Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"), (r && r.error) || '');
    cx.data = r; if (cx.show !== 'all' && !r.rows.some(x => cxShown(x, cx.show))) cx.show = 'all';
    return cxHtml(r);
  };
  document.addEventListener('click', async e => {
    const show = e.target.closest('[data-cxshow]'), sw = e.target.closest('[data-cxsw]');
    const share = e.target.closest('[data-cxshare]'), th = e.target.closest('[data-cxthread]');
    if (th && cx.data) { e.preventDefault(); const c = ((cx.data.thread || {}).chats || []).find(x => x.root === th.dataset.cxthread); return c ? cxThreadWin(c) : cxThreadOpen(th.dataset.cxthread); }
    if (share && cx.data) { e.preventDefault(); const row = cx.data.rows.find(x => x.post === share.dataset.cxshare); return row ? cxShare(row) : undefined; }
    if (show && cx.data) { e.preventDefault(); cx.show = show.dataset.cxshow; return cxDraw(); }
    if (!sw || !cx.data || sw.disabled) return;
    e.preventDefault();
    const row = cx.data.rows.find(x => x.post === sw.dataset.cxsw); if (!row) return;
    const on = !row.on; cx.busy.add(row.post); sw.disabled = true;
    const r = await post('/api/contexthub', { post: row.post, on }).catch(() => null);
    cx.busy.delete(row.post);
    if (!r || !r.ok) { toast((r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again")); return cxDraw(); }
    toast(on ? Tx('SaySwitchedOnYourAIsAreToldItAgain99ot', "Switched on: your AIs are told it again") : Tx('SaySwitchedOffYourAIsAreNoLongerToldIt3jha', "Switched off: your AIs are no longer told it"));
    const fresh = await get('/api/contexthub').catch(() => null); if (fresh && fresh.ok) cx.data = fresh; else row.on = on;
    cxDraw();
  });
  document.addEventListener('submit', async e => {
    const find = e.target.matches && e.target.matches('form[data-cxtfind]') ? e.target : null, save = e.target.matches && e.target.matches('form[data-cxtsave]') ? e.target : null;
    if (find) { e.preventDefault(); const tag = find.elements.post.value.trim(); if (tag) cxThreadOpen(tag); return; }
    if (!save) return;
    e.preventDefault();
    const msg = save.querySelector('[data-msg]'), btn = save.querySelector('button.btn:not(.line)'); if (btn.disabled) return;
    btn.disabled = true; msg.textContent = '';
    const r = await post('/api/contexthub', { thread: save.dataset.cxtsave, text: save.elements.text.value, pins: save.elements.pins.value }).catch(() => null);
    if (!r || !r.ok) { btn.disabled = false; msg.textContent = (r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"); return; }
    const d = $('cxtdlg'); if (d && d.open) d.close();
    toast(r.chains ? W('Updated') : Tx('SayNothingWasChanged', "Nothing was changed"));
    const fresh = await get('/api/contexthub').catch(() => null); if (fresh && fresh.ok) { cx.data = fresh; cxDraw(); }
  });
