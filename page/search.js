  /* ---------- search: results while typing, under the search box and on Explore ---------- */
  // the words of a search that a result is marked for: what is in quotes and what stands alone, not what was excluded or what narrows it
  const wordsOf = text => (String(text).toLowerCase().replace(/^[@#]\s*/, '').replace(/(^|\s)-"[^"]*"/g, ' ').replace(/(^|\s)-\S+/g, ' ').replace(/(^|\s)[:;.,][@#][a-z0-9]+/g, ' ').match(/[\p{L}\p{N}]+/gu) || []).slice(0, 10);
  function mark(text, words) {                              // the typed words, marked where a word of the text starts with one
    text = String(text || '');
    if (!words.length) return esc(text);
    const re = new RegExp('(^|[^\\p{L}\\p{N}])(' + words.join('|') + ')', 'giu');
    let out = '', at = 0, m;
    while ((m = re.exec(text))) { const from = m.index + m[1].length; out += esc(text.slice(at, from)) + '<mark>' + esc(m[2]) + '</mark>'; at = from + m[2].length; if (!m[0]) re.lastIndex++; }
    return out + esc(text.slice(at));
  }
  let xs = 0, xt = 0;
  /* The guide to searching: what the box understands, each line an example to press. It shows while the box is empty,
     and from the ? beside the box at any time. The marks that narrow a search are the ledger's own restrictors, under
     the names the ledger gives them; the examples use this site and a sequence on it. */
  // The guide is drawn at once and never waits for the server (Shervin, 10 December, 4:18 pm: Search has nothing to load, so
  // it opens instantly). The names beside its marks and the post its examples use are kept in this browser from the last
  // visit, read again in the background once a visit (a light answer: nothing is counted for it), and the guide on screen
  // is drawn again only if they changed. Until 10 December it waited for the stats and About, which count the whole ledger.
  const guideNames = (() => { try { const v = JSON.parse(localStorage.getItem('mench.guide') || 'null'); return v && typeof v === 'object' ? v : {}; } catch (e) { return {}; } })();
  let guideRead = null;
  function guideFresh() {
    guideRead = guideRead || (async () => {
      const was = JSON.stringify(guideNames);
      let g = null; try { g = await get('/api/searchguide'); } catch (e) { g = null; }
      if (!g || !g.ok) { guideRead = null; return; }           // not read this time: asked again the next time the guide is drawn
      for (const k of Object.keys(guideNames)) delete guideNames[k];
      Object.assign(guideNames, g.marks || {}, { post: g.post || '' });
      const now = JSON.stringify(guideNames);
      if (now === was) return;
      store('mench.guide', now);
      for (const el of document.querySelectorAll('.sguide')) el.outerHTML = searchGuide();
    })();
  }
  function searchGuide() {
    guideFresh();
    const site = SITE.handle || 'MENCH', other = ((LEDGER.lists || {}).ai || {}).handle || site, post = guideNames.post, nm = mk => guideNames[mk] ? ' <span class="dim">' + esc(guideNames[mk]) + '</span>' : '';
    const row = (q, says) => '<li><button type="button" class="sgq" data-try="' + esc(q) + '"><code>' + esc(q) + '</code></button><span>' + says + '</span></li>';
    return '<section class="sguide" aria-label="' + Hx('SayHowToSearch', "How to search") + '"><h2>' + icon('search') + '<span>' + Hx('SayHowToSearch', "How to search") + '</span></h2>'
      + '<p class="say">' + Hx('SayTypeWhatYouAreLookingForPeopleAndSourcesCome3ro7', "Type what you are looking for. People and sources come first, then posts. Press an example to try it.") + '</p>'
      + '<h3>' + Hx('SayWords', "Words") + '</h3><ul>'
      + row('social network', Tx('SayEveryWordMustBeThereInAnyOrder5k9k', "Every word must be there, in any order."))
      + row('"social network"', Tx('SayInQuotesTheseExactWordsSideBySide157i', "In quotes: these exact words, side by side."))
      + row('social -network', Mx('SayAMinusLeavesOutWhateverHoldsThatWordItWorksO36rj', "A minus leaves out whatever holds that word. It works on quotes too: <code>-\"two words\"</code>."))
      + '</ul><h3>' + Hx('SayOneKindOnly', "One kind only") + '</h3><ul>'
      + row('@' + site.toLowerCase(), Tx('SayStartsWithPeopleAndSourcesOnly00wx', "Starts with @: people and sources only."))
      + row('#' + (post || 'ledger').toLowerCase(), Tx('SayStartsWithPostsOnly6zw4', "Starts with #: posts only."))
      + '</ul><h3>' + Hx('SayInsideAPartOf2vj9', "Inside a part of {}", esc(SITE.name)) + '</h3><p class="say">' + Hx('SayAPostIsLimitedToSomeReadersWithAMarkInFrontO3c0g', "A post is limited to some readers with a mark in front of a name. The same marks narrow a search to what belongs to that name.") + '</p><ul>'
      + row(':@' + site, Tx('SayOnlyWhatBelongsToThisUserThePeopleUnderItAnd6dpz', "Only what belongs to this user: the people under it, and the posts that reference it or that they wrote. Name several and all must hold.") + nm(':@'))
      + row(';@' + site + ' ;@' + other, Tx('SayWhatBelongsToAnyOfThem3n1o', "What belongs to any of them.") + nm(';@'))
      + row('ledger ,@' + site, Tx('SayLeaveOutWhatBelongsToIt4z73', "Leave out what belongs to it.") + nm(',@'))
      + row('.@' + site + ' .@' + other, Tx('SayLeaveOutOnlyWhatBelongsToAllOfThem34b2', "Leave out only what belongs to all of them.") + nm('.@'))
      + (post ? row(':#' + post, Tx('SayOnlyThePostsJoinedToThisPostTheOnesItLeadsTo9o3o', "Only the posts joined to this post: the ones it leads to, and the ones that reply to it or reference it.") + nm(':#'))
        + row('how ;#' + post, Hx('SayWithAndAPostNarrowsASearchAsAUserDoesAnyNone79x7', "With {}, {} and {} a post narrows a search as a user does: any, none, not all.", '<code>;#</code>', '<code>,#</code>', '<code>.#</code>') + nm(';#')) : '')
      + '</ul><p class="dim">' + Mx('SayEverythingCombinesExactWordsWithoutASearchNe1q04', "Everything combines: <code>\"exact words\" -without :@{}</code>. A search never shows a post you may not open.", esc(site)) + '</p></section>';
  }
  // too little to look for yet: the box shows its guide
  const searchIdle = text => { const t = String(text || '').trim(); return t.replace(/^[@#]/, '').length < 2 && !/^[@#]?\d$/.test(t); };
  // While a search is read (Shervin, 16 December 2026, 2:33 am: "As soon as I start typing, an indicator should load up instead
  // of that instructions page, indicating that it's trying to fetch, and it could take some time before it shows results"):
  // in place of the guide, or of a search that found nothing, a block that says what is looked for; above what the last search
  // found, a line saying the same while those results wait, dimmed, for the new ones.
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
    if (k === 'listing') pfListingOpen(h); else if (k === 'booking') pfBookOpen(h); else pfPersonOpen(h);
  }, true);
  let xkept = { text: null, html: '' };                     // the last search drawn, so the same one opened again shows at once
  // What a search finds comes in pages, each read when the end of the last one comes near (Shervin, 16 December 2026, 2:33 am:
  // "auto-loads the results continuously ... until you hit the end of the results, in which case you indicate that the number
  // of results shown is the total matches"). xPage draws one page's people and posts; xTail is what follows them: the next
  // page, pressed by itself (AUTO_MORE), or, at the end, how many were found in all.
  const xFound = r => (r.apps || []).length + r.users.length + r.posts.length;
  const xTail = (t, r, shown) => r.more && (r.more.u || r.more.p)
    ? '<button type="button" class="pmsmorebtn xmore" data-xmore data-q="' + esc(t) + '" data-uf="' + esc(String(r.next.u)) + '" data-pf="' + esc(String(r.next.p)) + '" data-sid="' + esc(String(r.next.sid || '')) + '" data-n="' + shown + '">' + Hx('SayLoadingMore4lxg', "Loading more…") + '</button>'
    : shown ? '<p class="xend" role="status">' + (r.deepest ? Hx('SayTheFirstResultsAreShownAddWordsOrAMarkToNarr6z9q', "The first {} results are shown. Add words or a mark to narrow the search and see the rest.", n(shown))
      : shown === 1 ? Hx('Say1ResultThatIsTheOnlyMatch2aqq', "1 result. That is the only match.") : Hx('SayResultsThatIsEveryMatch88cy', "{} results. That is every match.", n(shown))) + '</p>' : '';
  const xPage = (r, words) => r.users.map(u => beside('<a class="post" data-xu="' + esc(u.handle) + '" href="/@' + esc(u.handle) + '"' + (u.opens ? ' data-sopen="' + esc(u.opens) + '" data-h="' + esc(u.handle) + '"' : '') + '>' + avatar(u) + '<div><div class="who"><b>' + mark(u.name || u.handle, words) + '</b><span>@' + mark(u.handle, words) + (u.posts && !u.counts ? ' · ' + n(u.posts) + (u.posts === 1 ? ' ' + Hx('SayPost90sz', "post") : ' ' + Hx('SayPosts0hxy', "posts")) : '') + '</span></div>'
        + (u.matched ? sMatched(u.matched, words) : u.bio ? '<div class="dim clamp">' + mark(u.bio, words) + '</div>' : '') + userStats(u) + '</div></a>', dd('user', { user: u.handle, own: !!ME && ME.handle === u.handle }))).join('')
      + r.posts.map(p => '<div class="xp" data-xp="' + esc(p.hashtag) + '">' + card(p, false, 'post') + (p.matched ? sMatched(p.matched, words, true) : '') + '</div>').join('');
  // The next page, as the end of the list comes near: put in where the button is, without what is shown already (a result
  // whose rank moved as more was read), and the button says where the page after it starts, or gives way to the count.
  document.addEventListener('click', async e => {
    const b = e.target.closest && e.target.closest('[data-xmore]');
    if (!b || b.disabled) return;
    e.preventDefault(); b.disabled = true;
    const t = b.dataset.q, mine = xs, res = b.closest('#xres');
    let r = null; try { r = await get('/api/search?full=1&q=' + encodeURIComponent(t) + '&uf=' + encodeURIComponent(b.dataset.uf) + '&pf=' + encodeURIComponent(b.dataset.pf) + '&sid=' + encodeURIComponent(b.dataset.sid || '')); } catch (err) { r = null; }
    if (!b.isConnected || mine !== xs || !res) return;
    if (!r || !r.users) { b.disabled = false; b.textContent = Tx('SayTheNextResultsDidNotComePressToTryAgain0b6q', "The next results did not come. Press to try again."); return; }
    const had = { u: new Set([...res.querySelectorAll('[data-xu]')].map(x => x.dataset.xu.toLowerCase())), p: new Set([...res.querySelectorAll('[data-xp]')].map(x => x.dataset.xp.toLowerCase())) };
    r.users = r.users.filter(u => !had.u.has(u.handle.toLowerCase())); r.posts = r.posts.filter(p => !had.p.has(String(p.hashtag).toLowerCase())); r.apps = [];
    const shown = Number(b.dataset.n || 0) + xFound(r);
    b.insertAdjacentHTML('beforebegin', xPage(r, wordsOf(t)));
    if (!xFound(r) && r.more && (r.more.u || r.more.p) && Number(b.dataset.empty || 0) >= 2) r.more = { u: false, p: false };      // pages that bring nothing new: the end
    b.outerHTML = xTail(t, r, shown).replace('data-xmore ', 'data-xmore data-empty="' + (xFound(r) ? 0 : Number(b.dataset.empty || 0) + 1) + '" ');
  });
  async function exploreHtml(text) {
    const t = String(text || '').trim();
    if (searchIdle(t)) return searchGuide();
    const r = await get('/api/search?full=1&q=' + encodeURIComponent(t)), words = wordsOf(t), tm = r.terms || { phrases: [], minus: [], marks: [] };
    // how the search was read, when it was more than words
    const chips = [...tm.phrases.map(x => '<span class="via">' + Hx('SayExactly2z4e', "exactly “{}”", esc(x)) + '</span>'), ...tm.minus.map(x => '<span class="via">' + Hx('SayWithout9tkc', "without {}", esc(x)) + '</span>'),
      ...tm.marks.map(x => '<span class="via' + (x.found && x.type ? '' : ' bad') + '"><code>' + esc(x.mark) + '</code>' + esc(x.name) + (x.type ? ' · ' + esc(x.type) : '') + (x.found ? '' : ' ' + Hx('SayNotFound3huq', "· not found")) + '</span>')].join('');
    const lost = tm.marks.find(x => !x.found || !x.type);
    return (chips ? '<div class="sread" aria-label="' + Hx('SayHowThisSearchWasRead', "How this search was read") + '">' + chips + '</div>' : '')
      + (r.fuzzy ? '<div class="sample">' + Hx('SayNothingByThatExactNameTheseAreClose95h0', "Nothing by that exact name. These are close.") + '</div>' : '')
      // apps first, each at its address with a slash; the same user follows among the users, with its @ (Shervin, 8 December)
      + (r.apps || []).map(x => '<a class="post sapp" href="' + esc(x.href) + '"><span class="sappic">' + (coverIcon(x.cover, '') || avatar({ cover: x.cover, name: x.name })) + '</span><div><div class="who"><b>' + mark(x.name, words) + '</b><span class="sappsl">/' + mark(x.handle.toLowerCase(), words) + ' · ' + esc(W('apps')) + '</span></div>'
        + (x.about ? '<div class="dim clamp">' + esc(x.about) + '</div>' : '') + '</div></a>').join('')
      + xPage(r, words)
      + (!r.users.length && !r.posts.length && !(r.apps || []).length ? empty(Tx('SayNoResults', "No results"), lost ? (lost.found ? Tx('SayIsNotAMarkThatNarrowsASearch2pl4', "{} is not a mark that narrows a search.", esc(lost.mark)) : Tx('SayNamesNothingOnTheLedgerSoThereIsNothingInsid1vzo', "{} names nothing on the ledger, so there is nothing inside it.", (esc(lost.mark + lost.name)))) : Tx('SayNothingMatchesTryFewerOrDifferentWords701d', "Nothing matches “{}”. Try fewer or different words.", t)) : '') + xTail(t, r, xFound(r));
  }

