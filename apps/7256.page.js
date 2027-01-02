  /* ---------- search: results while typing, under the search box and on Explore ---------- */
  let xs = 0, xt = 0;
  /* The guide to searching: what the box understands, each line an example to press. It shows while the box is empty,
     and from the ? beside the box at any time. The marks that narrow a search are Mench's own restrictors, under
     the names Mench gives them; the examples use this site and a sequence on it. */
  // The guide is drawn at once and never waits for the server (Search has nothing to load, so it opens instantly). The names
  // beside its marks and the intent its examples use are kept in this browser from the last visit, read again in the
  // background once a visit (a light answer: nothing is counted for it), and the guide on screen is drawn again only if they
  // changed.
  const guideNames = (() => { try { const v = JSON.parse(localStorage.getItem('mench.guide') || 'null'); return v && typeof v === 'object' ? v : {}; } catch (e) { return {}; } })();
  let guideRead = null;
  function guideFresh() {
    guideRead = guideRead || (async () => {
      const was = JSON.stringify(guideNames);
      let g = null; try { g = await get('/api/searchguide'); } catch (e) { g = null; }
      if (!g || !g.ok) { guideRead = null; return; }           // not read this time: asked again the next time the guide is drawn
      for (const k of Object.keys(guideNames)) delete guideNames[k];
      Object.assign(guideNames, g.marks || {}, { intent: g.intent || '' });
      const now = JSON.stringify(guideNames);
      if (now === was) return;
      store('mench.guide', now);
      for (const el of document.querySelectorAll('.sguide')) el.outerHTML = searchGuide();
    })();
  }
  function searchGuide() {
    guideFresh();
    const site = SITE.handle || 'MENCH', other = H('AIApps'), intent = guideNames.intent, nm = mk => guideNames[mk] ? ' <span class="dim">' + esc(guideNames[mk]) + '</span>' : '';
    const row = (q, says) => '<li><button type="button" class="sgq" data-try="' + esc(q) + '"><code>' + esc(q) + '</code></button><span>' + says + '</span></li>';
    const say = Tx('SaySocialNetwork8y3i', "social network");
    return '<section class="sguide" aria-label="' + esc(W('SearchGuide')) + '"><h2>' + icon('search') + '<span>' + esc(W('SearchGuide')) + '</span></h2>'
      + '<p class="say">' + Hx('SayTypeWhatYouAreLookingForPeopleAndEntitiesCom2hb9', "Type what you are looking for. People and {entities} come first, then {intents}. Press an example to try it.") + '</p>'
      + (eg => menuChoices('SearchGuide').map(p => '<div><h3>' + menuFill(esc(p.name), [esc(SITE.name)]) + '</h3>' + (p.about ? '<p class="say">' + esc(p.about) + '</p>' : '') + '<ul>'
          + (p.kids || []).filter(k => eg[k.key]).map(k => row(eg[k.key][0], menuFill(menuRich(k.about || ''), eg[k.key][2]) + (eg[k.key][1] ? nm(eg[k.key][1]) : ''))).join('') + '</ul></div>').join(''))({      // the guide is Mench's (@SearchGuide, apps/7748583.js); the examples are made of this site's own names
        every: [say], quotes: ['"' + say + '"'], minus: [say.replace(/ (?=\S+$)/, ' -')], at: ['@' + site.toLowerCase()], hash: ['#' + (intent || Tx('SayProtocol7fhn', "protocol")).toLowerCase()],
        all: [':@' + site, ':@'], any: [';@' + site + ' ;@' + other, ';@'], none: [Tx('SayProtocol7fhn', "protocol") + ' ,@' + site, ',@'], notall: ['.@' + site + ' .@' + other, '.@'],
        ...(intent ? { intent: [':#' + intent, ':#'], intents: [Tx('SayHow9g0q', "how") + ' ;#' + intent, ';#', ['<code>;#</code>', '<code>,#</code>', '<code>.#</code>']] } : {}) })
      + '<p class="dim">' + Mx('SayEverythingCombinesExactWordsWithoutASearchNe5pt3', "Everything combines: <code>\"exact words\" -without :@{}</code>. A search never shows {an intent} you may not open.", esc(site)) + '</p></section>';
  }
  // The address of a search keeps its words after a # (page/start.js, question, says why). One that still carries them
  // after a ? (a bookmark, a link made before) is read as ever, and changed.
  const searchWords = () => { const old = new URLSearchParams(location.search).get('q'); if (old !== null) history.replaceState(history.state, '', searchAt(old)); return old !== null ? old : typedAt(); };
  // too little to look for yet: the box shows its guide
  const searchIdle = text => { const t = String(text || '').trim(); return t.replace(/^[@#]/, '').length < 2 && !/^[@#]?\d$/.test(t); };
  // While a search is read: in place of the guide, or of a search that found nothing, a block that says what is looked for;
  // above what the last search found, a line saying the same while those results wait, dimmed, for the new ones.
  const xWaiting = t => '<div class="xwait" role="status"><span class="pagespin" aria-hidden="true"></span><div><b>' + Hx('SaySearchingFor5e36', "Searching for “{}”…", esc(t)) + '</b><small class="dim">' + Hx('SayItCanTakeAFewSecondsBeforeResultsShow3tl0', "It can take a few seconds before results show.") + '</small></div></div>';
  function xState(t) { const st = $('xstate'); if (!st) return; st.hidden = !t; st.innerHTML = t ? '<span class="pagespin" aria-hidden="true"></span><span>' + Hx('SaySearchingFor5e36', "Searching for “{}”…", esc(t)) + '</span>' : ''; }
  function xTyping(text) {
    const res = $('xres'); if (!res) return;
    const t = String(text || '').trim();
    if (searchIdle(t)) { ++xs; res.classList.remove('xbusy'); xState(''); if (!res.querySelector('.sguide')) res.innerHTML = searchGuide(); return; }
    if (!res.querySelector('[data-xu], [data-xp], .sapp')) { res.classList.remove('xbusy'); xState(''); res.innerHTML = xWaiting(t); }
    else { res.classList.add('xbusy'); xState(t); }
  }
  function xShow(html, failed) {
    const res = $('xres'); if (!res) return;
    res.classList.remove('xbusy'); xState('');
    res.innerHTML = failed ? empty(Tx('SayTheSearchDidNotComeBack', "The search did not come back"), failed) : html;
  }
  const pageRing = () => '<div class="pageload small" role="status"><span class="pagespin" aria-hidden="true"></span><span class="vh">' + Hx('SayLoading', "Loading") + '</span></div>';
  // what a result was found by when it was a value on one of its links (a listing by its nickname): the field, then the value
  const sMatched = (m, words, below) => '<div class="dim clamp smatch' + (below ? ' below' : '') + '">' + (m.field ? '<span>' + esc(m.field) + '</span> ' : '') + mark(m.value, words) + '</div>';
  document.addEventListener('click', e => {      // an imported listing, booking or person found by search opens in its own window, as in its app
    const o = e.target.closest && e.target.closest('[data-sopen]');
    if (!o || e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault(); e.stopPropagation();
    const h = o.dataset.h, k = o.dataset.sopen;
    late(k === 'listing' ? 'pfListingOpen' : k === 'booking' ? 'pfBookOpen' : 'pfPersonOpen', h);
  }, true);
  let xkept = { text: null, html: '' };                     // the last search drawn, so the same one opened again shows at once
  // What a search finds comes in pages, each read when the end of the last one comes near. xPage draws one page's people and
  // intents; xTail is what follows them: the next page, pressed by itself (AUTO_MORE), or, at the end, how many were found in
  // all.
  const xFound = r => (r.apps || []).length + r.entities.length + r.intents.length;
  // the words a result is marked for: what was typed, and what means the same as it, as a whole word in any of its forms (apps/7256.meant.js)
  const xWords = (t, r) => [...wordsOf(t), ...(r.also || []).flatMap(x => x.words.map(w => (w.toLowerCase().match(/[\p{L}\p{N}]+/gu) || []).join('[^\\p{L}\\p{N}]+') + '(?:s|es|ed|ing)?(?![\\p{L}\\p{N}])'))];
  const xTail = (t, r, shown) => r.more && (r.more.u || r.more.p)
    ? '<button type="button" class="pmsmorebtn xmore" data-xmore data-q="' + esc(t) + '" data-uf="' + esc(String(r.next.u)) + '" data-pf="' + esc(String(r.next.p)) + '" data-sid="' + esc(String(r.next.sid || '')) + '" data-n="' + shown + '">' + Hx('SayLoadingMore4lxg', "Loading more…") + '</button>'
    : shown ? '<p class="xend" role="status">' + (r.deepest ? Hx('SayTheFirstResultsAreShownAddWordsOrAMarkToNarr6z9q', "The first {} results are shown. Add words or a mark to narrow the search and see the rest.", n(shown))
      : shown === 1 ? Hx('Say1ResultThatIsTheOnlyMatch2aqq', "1 result. That is the only match.") : Hx('SayResultsThatIsEveryMatch88cy', "{} results. That is every match.", n(shown))) + '</p>' : '';
  const xPage = (r, words) => r.entities.map(u => beside('<a class="intent" data-xu="' + esc(u.handle) + '" href="/@' + esc(u.handle) + '"' + (u.opens ? ' data-sopen="' + esc(u.opens) + '" data-h="' + esc(u.handle) + '"' : '') + '>' + avatar(u) + '<div><div class="who"><b>' + mark(u.name || u.handle, words) + '</b><span>@' + mark(u.handle, words) + (u.intents && !u.counts ? ' · ' + n(u.intents) + (u.intents === 1 ? ' ' + Hx('SayIntent7tbu', "{intent}") : ' ' + Hx('SayIntents4ffu', "{intents}")) : '') + '</span></div>'
        + (u.matched ? sMatched(u.matched, words) : u.bio ? '<div class="dim clamp">' + mark(u.bio, words) + '</div>' : '') + entityStats(u) + '</div></a>', dd('entity', { entity: u.handle, own: !!ME && ME.handle === u.handle, bare: u.view === false ? 1 : undefined }))).join('')
      + r.intents.map(p => '<div class="xp" data-xp="' + esc(p.hashtag) + '">' + card(p, false, 'intent') + (p.matched ? sMatched(p.matched, words, true) : '') + '</div>').join('');
  // The next page, as the end of the list comes near: put in where the button is, without what is shown already (a result
  // whose rank moved as more was read), and the button says where the page after it starts, or gives way to the count.
  document.addEventListener('click', async e => {
    const b = e.target.closest && e.target.closest('[data-xmore]');
    if (!b || b.disabled) return;
    e.preventDefault(); b.disabled = true;
    const t = b.dataset.q, mine = xs, res = b.closest('#xres');
    let r = null; try { r = await get('/api/search?full=1&q=' + encodeURIComponent(t) + '&uf=' + encodeURIComponent(b.dataset.uf) + '&pf=' + encodeURIComponent(b.dataset.pf) + '&sid=' + encodeURIComponent(b.dataset.sid || '')); } catch (err) { r = null; }
    if (!b.isConnected || mine !== xs || !res) return;
    if (!r || !r.entities) { b.disabled = false; b.textContent = Tx('SayTheNextResultsDidNotComePressToTryAgain0b6q', "The next results did not come. Press to try again."); return; }
    const had = { u: new Set([...res.querySelectorAll('[data-xu]')].map(x => x.dataset.xu.toLowerCase())), p: new Set([...res.querySelectorAll('[data-xp]')].map(x => x.dataset.xp.toLowerCase())) };
    r.entities = r.entities.filter(u => !had.u.has(u.handle.toLowerCase())); r.intents = r.intents.filter(p => !had.p.has(String(p.hashtag).toLowerCase())); r.apps = [];
    const shown = Number(b.dataset.n || 0) + xFound(r);
    b.insertAdjacentHTML('beforebegin', xPage(r, xWords(t, r)));
    if (!xFound(r) && r.more && (r.more.u || r.more.p) && Number(b.dataset.empty || 0) >= 2) r.more = { u: false, p: false };      // pages that bring nothing new: the end
    b.outerHTML = xTail(t, r, shown).replace('data-xmore ', 'data-xmore data-empty="' + (xFound(r) ? 0 : Number(b.dataset.empty || 0) + 1) + '" ');
  });
  async function exploreHtml(text) {
    const t = String(text || '').trim();
    if (searchIdle(t)) return searchGuide();
    const r = await get('/api/search?full=1&q=' + encodeURIComponent(t)), words = xWords(t, r), tm = r.terms || { phrases: [], minus: [], marks: [] };
    // how the search was read, when it was more than words
    const chips = [...tm.phrases.map(x => '<span class="via">' + Hx('SayExactly2z4e', "exactly “{}”", esc(x)) + '</span>'), ...tm.minus.map(x => '<span class="via">' + Hx('SayWithout9tkc', "without {}", esc(x)) + '</span>'),
      ...(r.also || []).map(x => '<a class="via also" href="/' + esc(r.alsoBy) + '" title="' + Hx('SaySeeWhichWordsMeanTheSame', "See which words mean the same") + '">' + Hx('SayOr6hra', "{} or {}", '<b>' + esc(x.typed) + '</b>', esc(x.words.join(', '))) + '</a>'),
      ...tm.marks.map(x => '<span class="via' + (x.found && x.type ? '' : ' bad') + '"><code>' + esc(x.mark) + '</code>' + esc(x.name) + (x.type ? ' · ' + esc(x.type) : '') + (x.found ? '' : ' ' + Hx('SayNotFound3huq', "· not found")) + '</span>')].join('');
    const lost = tm.marks.find(x => !x.found || !x.type);
    return (chips ? '<div class="sread" aria-label="' + Hx('SayHowThisSearchWasRead', "How this search was read") + '">' + chips + '</div>' : '')
      + (r.fuzzy ? '<div class="sample">' + Hx('SayNothingByThatExactNameTheseAreClose95h0', "Nothing by that exact name. These are close.") + '</div>' : '')
      // apps first, each at its address with a slash; the same entity follows among the entities, with its @
      + (r.apps || []).map(x => '<a class="intent sapp" href="' + esc(x.href) + '"><span class="sappic">' + (coverIcon(x.cover, '') || avatar({ cover: x.cover, name: x.name })) + '</span><div><div class="who"><b>' + mark(x.name, words) + '</b><span class="sappsl">/' + mark(x.handle.toLowerCase(), words) + ' · ' + esc(W('apps')) + '</span></div>'
        + (x.about ? '<div class="dim clamp">' + esc(x.about) + '</div>' : '') + '</div></a>').join('')
      + xPage(r, words)
      + (!r.entities.length && !r.intents.length && !(r.apps || []).length ? fitBox({ words: t, off: 'href="' + urlOf('explore') + '"', more: lost ? (lost.found ? Hx('SayIsNotAMarkThatNarrowsASearch2pl4', "{} is not a mark that narrows a search.", esc(lost.mark)) : Hx('SayNamesNothingOnMenchSoThereIsNothingInsideIt8a6i', "{} names nothing on {Mench}, so there is nothing inside it.", esc(lost.mark + lost.name))) : Hx('SayTryFewerOrDifferentWords4er1', "Try fewer or different words.") }) : '') + xTail(t, r, xFound(r));
  }
  views.explore = async () => {
    if (typedAt('list')) return lkView();                    // a question by the links (7256.page.links.js)
    const text = searchWords();
    ready = () => { const box = $('xq'); if (box && window.matchMedia('(pointer: fine)').matches) { box.focus(); box.setSelectionRange(box.value.length, box.value.length); } };
    document.title = W('Search') + ' | ' + SITE.name;
    // Search has nothing of its own to load, so it never waits: its box is there at once, with the guide under it. An
    // address that carries a search shows the box at once too, and what it finds is filled in when it is read (the same
    // search opened again shows what it found last time meanwhile).
    const idle = searchIdle(text), again = !idle && xkept.text === text;
    if (!idle) { const mine = ++xs, focus = ready; ready = () => { focus(); exploreHtml(text).then(html => { xkept = { text, html }; const box = $('xq'), res = $('xres'); if (mine === xs && box && res && box.value === text && res.innerHTML !== html) xShow(html); }).catch(err => { const box = $('xq'); if (mine === xs && box && box.value === text) xShow('', (err && err.message) || Tx('SayTypeAgainToTryAgain7s92', "Type again to try again.")); }); }; }
    return appHead('Search') + '<form class="note" data-search data-viewsat role="search"><input class="field" id="xq" name="q" type="search" value="' + esc(text) + '" placeholder="' + esc(W('Search')) + '" aria-label="' + esc(W('Search')) + '" autocomplete="off" autocapitalize="off" spellcheck="false">'
      + '<button type="button" class="sgbtn" data-sguide aria-expanded="false" aria-controls="xguide" aria-label="' + Hx('SayHowToSearch', "How to search") + '" title="' + Hx('SayHowToSearch', "How to search") + '">?</button>' + (ME ? '<a class="sgbtn lkopen" href="' + esc(lkAt({ list: 'guests' })) + '" aria-label="' + Hx('SayAskByTheLinks', "Ask by the links") + '" title="' + Hx('SayAskByTheLinks', "Ask by the links") + '">' + icon('circle-nodes') + '</a>' : '') + '</form>'
      + '<div id="xguide" hidden></div><div id="xstate" class="xstate" role="status" hidden></div><div id="xres" aria-live="polite">' + (idle ? searchGuide() : again ? xkept.html : xWaiting(text)) + '</div>';
  };
  document.addEventListener('click', async e => {
    const tryIt = e.target.closest('[data-try]'), help = e.target.closest('[data-sguide]');
    if (tryIt) { const box = $('xq'); if (!box) return; e.preventDefault(); box.value = tryIt.dataset.try; const g = $('xguide'); if (g) { g.hidden = true; const b = document.querySelector('[data-sguide]'); if (b) b.setAttribute('aria-expanded', 'false'); }
      box.dispatchEvent(new Event('input', { bubbles: true })); box.focus(); return; }
    if (help) { const g = $('xguide'); if (!g) return; e.preventDefault(); if (g.hidden && !g.innerHTML) g.innerHTML = await searchGuide(); g.hidden = !g.hidden; help.setAttribute('aria-expanded', String(!g.hidden)); }
  });
  document.addEventListener('submit', e => {
    if (!e.target.matches('[data-search]')) return;
    e.preventDefault();
    const text = String(new FormData(e.target).get('q') || '');
    if (e.target.querySelector('#xq')) return;              // on Explore the results already follow the typing
    go(searchAt(text));
  });
  document.addEventListener('input', e => {
    if (e.target.id === 'xq') {
      const text = e.target.value; clearTimeout(xt);
      xTyping(text);                                        // at once: the searching block in place of the guide, or the guide again
      if (searchIdle(text)) { history.replaceState(null, '', searchAt(text)); return; }
      xt = setTimeout(async () => {
        const mine = ++xs; history.replaceState(null, '', searchAt(text));
        let html; try { html = await exploreHtml(text); } catch (err) { if (mine === xs) xShow('', (err && err.message) || Tx('SayTypeAgainToTryAgain7s92', "Type again to try again.")); return; }
        if (mine === xs && $('xres')) { xShow(html); xkept = { text: text.trim(), html }; }
      }, 180);
    }
  });
