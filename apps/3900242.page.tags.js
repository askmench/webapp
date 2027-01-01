  /* Tags, a tab of Listings (@ListingsByTag): every tag the listings have in their PMS, with how many have it, the most used first. Pressed, one shows which. It is worked out here, of what the tab Listings reads, and narrowed by the
     same two filters as every list of listings. A tag is put on and taken off in the Checklist of Editor, which each one opens at its column */
  const lt = { all: null, q: '', open: '' };      // open: the tag whose listings are shown, ' ' for the listings that have none
  views.listingtags = async () => {
    document.title = W('ListingsByTag') + ' | ' + SITE.name;
    if (!ME) return signInFirst();
    const r = await get('/api/listings'); if (r && r.loading) return pfLoading('ListingsByTag', 'listingtags', r); if (!r || r.none || !r.listings.length) return pfNone('ListingsByTag');
    lt.all = r.listings.filter(x => !x.gone).map(x => ({ ...x, off: !x.genie, inactive: x.active !== true })); ready = ltDraw;
    return appHead('ListingsByTag') + '<div class="pf lt"><div class="pfbarq"><div class="fline" id="ltfilters"></div><div class="tfind pffind">' + icon('search') + '<input type="search" id="ltq" class="field" value="' + esc(lt.q) + '" placeholder="' + Hx('SaySearchTheTags', "Search the tags") + '" aria-label="' + Hx('SaySearchTheTags', "Search the tags") + '" autocomplete="off"></div></div><div id="ltlist"></div></div>';
  };
  // the tags of these listings, each with its listings, the most used first; and the listings that have none
  function ltTags(list) {
    const by = new Map(); for (const x of list) for (const name of x.tags) { const k = low(name), had = by.get(k) || by.set(k, { k, name, of: [] }).get(k); had.of.push(x); }
    return { tags: [...by.values()].sort((a, b) => b.of.length - a.of.length || a.name.localeCompare(b.name)), none: list.filter(x => !x.tags.length) };
  }
  function ltDraw() {
    const box = $('ltlist'); if (!box || !lt.all) return; const { tags, none } = ltTags(lt.all.filter(x => pkFit(x))), want = low(lt.q).trim(), shown = tags.filter(t => !want || t.k.includes(want)), most = tags.length ? tags[0].of.length : 1, sheet = menuEntry('EditorParts', 'checklist');
    const line = (k, name, of) => '<li' + (lt.open === k ? ' class="on"' : '') + '><button type="button" class="ltr" data-lt="' + esc(k) + '" aria-expanded="' + (lt.open === k) + '"><span class="ltn">' + name + '</span><i aria-hidden="true"><b style="width:' + Math.max(1, Math.round(of.length / most * 100)) + '%"></b></i><b>' + n(of.length) + '</b></button>'
      + (lt.open === k ? '<div class="ltof">' + of.map(x => '<button type="button" class="pfchip" data-pfone="' + esc(x.h) + '">' + esc(x.t || '@' + x.h) + '</button>').join('') + (sheet && k !== ' ' ? '<a class="pfchip" href="' + esc(urlOf('listingeditor') + '&part=' + sheet.handle.toLowerCase() + '#col=' + plainly(name)) + '">' + icon('pen') + Hx('SayChangeWhich', "Change which") + '</a>' : '') + '</div>' : '') + '</li>';
    $('ltfilters').innerHTML = pkBar(lt.all, ['genie', 'pms']);
    box.innerHTML = '<p class="lthead"><span>' + (shown.length === 1 ? Hx('Say1Tag2nsp', "1 tag") : Hx('SayTags490r', "{} tags", n(shown.length))) + '</span><span>' + esc(W('Listings')) + '</span></p>' + (shown.length ? '<ul class="ltl">' + shown.map(t => line(t.k, esc(t.name), t.of)).join('') + '</ul>' : nothingFits() || empty(Tx('SayNothingHere', "Nothing here"), Tx('SayNoTagFitsWhatYouLookFor', "No tag fits what you look for")))
      + (none.length && !want ? '<ul class="ltl none">' + line(' ', Hx('SayNoTag', "No tag"), none) + '</ul>' : '');
  }
  narrows('listingtags', { in: lt, redraw: ltDraw, keys: { q: {}, ...PK_KEYS, open: { wide: null } } });
  document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-lt]'); if (!b) return; lt.open = lt.open === b.dataset.lt ? '' : b.dataset.lt; ltDraw(); const now = document.querySelector('[data-lt="' + CSS.escape(b.dataset.lt) + '"]'); if (now) now.focus({ preventScroll: true }); });
  document.addEventListener('input', e => { if (e.target.id === 'ltq') { lt.q = e.target.value; ltDraw(); } });
  document.addEventListener('change', e => { if (document.querySelector('.pf.lt') && e.target.dataset && e.target.dataset.pk && !e.target.closest('dialog')) { pk[e.target.dataset.pk] = e.target.value; ltDraw(); } });
