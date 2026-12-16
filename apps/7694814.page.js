  /* Context Hub, with Context Costs (apps/7694814.js; Shervin, 15 December 2026, greenlit 16 December): everything a member's
     AIs are told beyond the post they answer, layer by layer: what the site sets, what is theirs, what they saved from
     others and what the packs they use lead to. Each item says its kind, its size, who may read an answer that was told
     it, how often it was told in the last thirty days and what that cost, and when it was last told. A switch turns one
     of their own off: it is then told to no AI that answers them, at once, and on again with the same press. The names of
     the app, of the part that counts and of each kind are the ledger's. Sizes in tokens are the characters divided by four. */
  const cx = { data: null, show: 'all', busy: new Set() };
  const cxTokens = t => (t >= 10000 ? Math.round(t / 1000) + 'K' : t >= 1000 ? (Math.round(t / 100) / 10) + 'K' : n(t));
  const cxCost = c => c === null || c === undefined ? '' : c >= 1 ? '$' + c.toFixed(2) : c >= 0.01 ? '$' + c.toFixed(3) : c > 0 ? '$' + c.toFixed(4) : '$0';
  const cxLayers = () => [['site', Tx('SaySetByThisSite', "Set by this site")], ['project', Tx('SaySetByYourProjects', "Set by your projects")], ['own', Tx('SayYours', "Yours")], ['saved', Tx('SaySavedFromOthers', "Saved from others")], ['pack', Tx('SayFromPacksYouUse', "From packs you use")]];
  const cxReads = r => r.reads === 'me' ? [icon('lock'), Tx('SayOnlyYou', "Only you"), Tx('SayToldOnlyForAPostLimitedToYouSoNoAnswerOthers5nw4', "Told only for a post limited to you, so no answer others read is fed by it")]
    : r.reads === 'some' ? [icon('lock'), Tx('SayLimited', "Limited"), Tx('SayToldOnlyForAPostWithTheSameLimitsSoTheSamePe2r2g', "Told only for a post with the same limits, so the same people read the answer")]
    : ['', Tx('SayEveryone', "Everyone"), Tx('SayOpenToEveryoneSoItIsToldForAnyPostOfYours55n6', "Open to everyone, so it is told for any post of yours")];
  const cxFlag = (f, r, d) => f === 'cut' ? [Tx('SayCutShort', "Cut short"), Tx('SayLongerThanOneAnswerIsToldOnlyItsFirstCharact676c', "Longer than one answer is told: only its first {} characters are sent", n(r.each))]
    : f === 'repeated' ? [Tx('SayRepeated', "Repeated"), Tx('SayAnotherItemOfTheSameKindSaysTheSameWords', "Another item of the same kind says the same words")]
    : [Tx('SayUnused', "Unused"), Tx('SayNotToldToAnyAnswerInTheLastDays110d', "Not told to any answer in the last {} days", d.days)];
  const cxShown = (r, show) => show === 'all' || (show === 'look' ? r.flags.length > 0 : show === 'off' ? !r.on : r.kind === show);
  // Project Context (Shervin, 15 December 2026): an item of the member's own is shared with a project they run by naming the
  // project in it. The press opens the post to change, with the project on a line of its own at its end; nothing is written
  // until they press Publish. A project's context is set by those who run it, so only those projects are offered.
  const cxCanShare = (r, d) => r.from !== 'own' ? [] : (d.projects || []).filter(p => p.runs && !(r.shared || []).some(x => x.handle === p.handle));
  function cxShare(row) {
    const d = cx.data, can = cxCanShare(row, d); if (!can.length) return;
    const q = Tx('SayShareWithAProject2716', "Share \"{}\" with a project", row.title), dl = document.createElement('dialog'); dl.className = 'sheet cxshd'; dl.setAttribute('aria-label', q);
    dl.innerHTML = '<p class="q">' + esc(q) + '</p><p class="dim">' + Hx('SayEveryMembersAIIsThenToldItForAPostOfTheirsTh6ohv', "Every member's AI is then told it for a post of theirs that names the project. It opens to change with the project on a line of its own: press Publish to share it. Who may read the post stays as it is, so one limited to you is still told to you alone.") + '</p>'
      + '<div class="cxshl">' + can.map(p => '<button type="button" class="btn line" data-cxto="' + esc(p.handle) + '">' + coverIcon(p.cover, 'folder-open') + '<span>' + esc(p.name) + '</span></button>').join('') + '</div>'
      + '<div class="row"><button type="button" class="btn line" data-no>' + Hx('SayCancel', "Cancel") + '</button></div>';
    dl.addEventListener('close', () => dl.remove());
    dl.addEventListener('click', e => { const to = e.target.closest('[data-cxto]'); if (e.target === dl || e.target.closest('[data-no]')) return dl.close(); if (!to) return; dl.close(); composer({ edit: row.post, addLine: '@' + to.dataset.cxto }); });
    document.body.appendChild(dl); dl.showModal();
  }
  function cxRow(r, d) {
    const k = d.kinds.find(x => x.kind === r.kind) || { name: r.kind, cover: '', handle: '' }, reads = cxReads(r), busy = cx.busy.has(r.post);
    const told = r.told ? '<b>' + n(r.told) + '×</b> <span class="dim">' + Hx('SayTokens9dz0', "~{} tokens", cxTokens(r.toldTokens)) + (r.cost !== null ? ' · ' + cxCost(r.cost) : '') + '</span>' : '<span class="dim">' + Hx('SayNotTold', "Not told") + '</span>';
    return '<li class="cxr' + (r.on ? '' : ' off') + '" data-cxpost="' + esc(r.post) + '">'
      + (r.mine ? '<button type="button" class="lmesw" role="switch" aria-checked="' + r.on + '" data-cxsw="' + esc(r.post) + '"' + (busy ? ' disabled' : '') + ' aria-label="' + Hx('SayTellMyAIs3kk9', "Tell my AIs: {}", esc(r.title)) + '"><i></i></button>'
        : '<span class="cxfix" title="' + Hx('SaySetForEveryAnswerHereNotYoursToSwitchOff2rwh', "Set for every answer here: not yours to switch off") + '">' + icon('lock') + '</span>')
      + '<span class="cxk" data-glance="@' + esc(k.handle) + '" title="' + esc(k.name) + '">' + coverIcon(k.cover, 'book-open') + '</span>'
      + '<span class="cxt"><a class="u" href="/' + encodeURIComponent(r.post) + '">' + esc(r.title) + '</a><small class="dim">' + esc(k.name) + (r.project ? ' · ' + esc(r.project.name) : '') + (r.from !== 'own' && r.by ? ' · @' + esc(r.by) : '')
        + (r.shared || []).map(p => ' · <span title="' + (p.runs ? Hx('SayItNamesWhichYouRunItIsToldToEveryMembersAIFo4pxp', "It names {}, which you run: it is told to every member's AI for a post that names the project", esc(p.name)) : Hx('SayItNamesButOnlyThoseWhoRunAProjectSetItsConte457x', "It names {}, but only those who run a project set its context: for its other members this has no force", esc(p.name))) + '">' + icon('share-nodes') + (p.runs ? Hx('SaySharedWith0fms', "Shared with {}", esc(p.name)) : Hx('SayNames3dtl', "Names {}", esc(p.name))) + '</span>').join('')
        + ' · <span title="' + Hx('SayCharactersAboutTokens28w2', "{} characters, about {} tokens", n(r.chars), n(r.tokens)) + '">' + Hx('SayTokens9dz0', "~{} tokens", cxTokens(r.tokens)) + '</span>'
        + ' · <span class="cxrd" title="' + esc(reads[2]) + '">' + reads[0] + esc(reads[1]) + '</span>'
        + r.flags.map(f => { const [name, why] = cxFlag(f, r, d); return ' <span class="cxf" title="' + esc(why) + '">' + esc(name) + '</span>'; }).join('')
        + (cxCanShare(r, d).length ? ' <button type="button" class="cxsh" data-cxshare="' + esc(r.post) + '">' + icon('share-nodes') + Hx('SayShareWithAProject', "Share with a project") + '</button>' : '') + '</small></span>'
      + '<span class="cxc cxtd">' + told + '</span>'
      + '<span class="cxc cxla dim"' + (r.last ? ' title="' + esc(new Date(r.last).toLocaleString()) + '"' : '') + '>' + (r.last ? esc(ago(r.last)) : '–') + '</span></li>';
  }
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
    const share = e.target.closest('[data-cxshare]');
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
