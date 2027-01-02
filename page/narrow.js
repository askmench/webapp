  // https://mench.com/@3898679 Interface
  /* ---------- what a page is narrowed to ----------
     The words somebody looks for on a page, and the filters they chose there, are in its address: loaded again, or sent to somebody else, it opens on the same. An app says once, as its code comes, what narrows each page of it:

       narrows('listings', { in: pf.l, redraw: pfListDraw, keys: { q: {}, tag: { says: v => … }, genie: { base: 'on', says: v => … } } })

       in, redraw   where the values are kept, each under its key, and what shows the page as they are now (left out: the page is read again)
                  (a page that opens at several addresses, such as Skills and the tab of Marketplace, is said once with all of them: narrows(['apps', 'skills'], …))
       a key      as the address calls it. What is said of one, where it is not as usual:
                    as, in       what it is kept as, and where;  get, set: how it is read and written, where that is no word
                    base         what the page begins with, which the address leaves out (''); undefined as long as it is not known: the address says it then. always: the address says it all the same
                    typed        typed by hand, so it stands after the # of an address, which no browser sends to the host (typedAt, page/start.js). `q`, the words of the search box, always is
                    is           whether what an address says of it is one of its values, where that has to be known before it is used
                    says         the filter and what it is set to, in words: "Genie status: On"
                    of           the menu its choices are of, by the handle it was born with: a view keeps what is chosen as the entity of that choice (apps/3898679.views.js)
                    wide         what of it leaves nothing out (''); null where it hides nothing, such as an order
                    when         whether it is in play on the page as it is now, where that is not always so
                    own          the app says it in its address itself: it is here for the red box alone

     What the address says is taken before a page asks for anything (narrowTake, in render), and what is typed or chosen is said there a moment later, in place of what it said (narrowSay): the way back stays as it was.
     A page gone to by an address that says none of it is as it was left. By the way back it is as that address says. One that begins anew each time it is opened asks narrowTold() first, whether its address says any of it.

     Where nothing is left to show, nothingFits() says so in a red box, so that nobody takes it for an empty list: the words that were looked for, each filter that is on, and a press that takes each of them off. A page that keeps
     them in its address by itself, such as Reviews, has the same box by fitBox(). */
  const NARROWS = new Map(), narrowed = { view: '', at: '', back: false, soon: 0, told: () => {} };      // told: what goes by what the address says, once it was said there (the mark of a search box, page/keptviews.js)
  // (an app whose code came only as its page was drawn: what its address says is taken there and then, or once all of the code that just came has run)
  function narrows(views, on) {
    const its = { ...on, keys: Object.entries(on.keys).map(([k, x]) => ({ k, as: k, in: on.in, typed: k === 'q', base: '', wide: '', when: () => true, ...x })) };
    for (const view of [].concat(views)) { NARROWS.set(view, its); if (narrowed.view === view) { const take = () => narrowTake(view, true); if (document.currentScript) queueMicrotask(take); else take(); } }
  }
  const narrowHas = x => String((x.get ? x.get() : x.in[x.as]) ?? ''), narrowPut = (x, v) => { if (x.set) x.set(v); else x.in[x.as] = v; }, narrowBase = x => (typeof x.base === 'function' ? x.base() : x.base), narrowHere = () => location.pathname + location.search + location.hash;
  const narrowSaid = x => { const v = x.typed ? typedAt(x.k) || null : new URLSearchParams(location.search).get(x.k); return x.own || v === null || v.length > 300 || (x.is && v && !x.is(v)) ? null : v; }, narrowTold = view => NARROWS.get(view).keys.some(x => narrowSaid(x) !== null);
  // (anew: once more, whatever was taken before: a page that wiped what it had, as Messages does whenever it is arrived at)
  function narrowTake(name, anew) {
    const on = NARROWS.get(name), at = narrowHere(), moved = anew || narrowed.view !== name || narrowed.at !== at, back = narrowed.back; Object.assign(narrowed, { view: name, at, back: false }); if (!on || !moved || (!back && !narrowTold(name))) return;
    for (const x of on.keys.filter(x => !x.own)) { const v = narrowSaid(x) ?? narrowBase(x); if (v !== undefined) narrowPut(x, v); }
  }
  function narrowSay() {
    clearTimeout(narrowed.soon); const on = NARROWS.get(route()[0]); if (!on || NARROWS.get(narrowed.view) !== on) return;      // (not while another page is on its way)
    const had = new URLSearchParams(location.search), sp = new URLSearchParams(had), typed = [];
    for (const x of on.keys.filter(x => !x.own)) { const v = x.when() ? narrowHas(x) : '', base = x.when() ? narrowBase(x) : ''; if (x.typed) { if (v.trim()) typed.push(x.k + '=' + plainly(v.trim())); } else if (base === undefined && !v) continue; else if (v === String(base) && !x.always) sp.delete(x.k); else sp.set(x.k, v); }
    const hash = typed.length ? '#' + typed.join('&') : /^#[a-z]+=/.test(location.hash) ? '' : location.hash; if (String(sp) === String(had) && hash === location.hash) return;
    history.replaceState(history.state, '', location.pathname + (String(sp) ? '?' + sp : '') + hash); narrowed.at = narrowHere(); render.where = location.pathname + location.search;
  }
  // (a moment after the last of them, so that typing writes the address once and not with every letter)
  const narrowSoon = () => { clearTimeout(narrowed.soon); narrowed.soon = setTimeout(() => { narrowSay(); narrowed.told(); }, 250); };
  for (const what of ['input', 'change', 'click', 'keyup', 'close']) window.addEventListener(what, narrowSoon, true);
  window.addEventListener('popstate', () => { narrowed.back = true; }, true);

  // whether anything is typed or chosen beyond what the page begins with
  const narrowIs = (view = route()[0]) => ((NARROWS.get(view) || {}).keys || []).some(x => x.wide !== null && x.when() && narrowHas(x).trim() !== String(narrowBase(x) ?? ''));
  /* The red box itself, for a page that keeps what narrows it in its own way. words: what was looked for; on: the filters that are on, each [its name and what it is set to, how it is taken off]; `off` and `all`: how the words are taken off, and
     everything. Each of these is what stands in the tag that is pressed: 'href="…" data-keep' makes it a link, anything else a button. more: what else is said, such as how many are out of sight, as HTML */
  function fitBox({ words = '', off = '', on = [], all = '', more = '' }) {
    const press = (at, inside, cls = '') => { const tag = /^href=/.test(at) ? 'a' : 'button'; return '<' + tag + (tag === 'a' ? '' : ' type="button"') + (cls ? ' class="' + cls + '"' : '') + ' ' + at + '>' + inside + '</' + tag + '>'; }, k = on.length;
    return '<div class="nofit" role="alert">' + icon('triangle-exclamation') + '<div><b>' + (words ? Hx('SayNoSearchResultsFoundFor410x', "No search results found for “{}”", esc(words)) : k === 1 ? Hx('SayNothingFitsTheFilter47wk', "Nothing fits the filter “{}”", esc(on[0][0])) : Hx('SayNothingFitsTheFiltersThatAreOn0wsi', "Nothing fits the {} filters that are on", n(k))) + '</b>'
      + (more ? '<p>' + more + '</p>' : '') + (words && k ? '<p>' + (k === 1 ? Hx('SayAFilterIsOnToo7y8j', "A filter is on too:") : Hx('SayFiltersAreOnToo5vpl', "{} filters are on too:", n(k))) + '</p>' : '')
      + (k && (words || k > 1) ? '<p class="nofitx">' + on.map(([name, at]) => press(at + ' title="' + Hx('SayRemoveThisFilter', "Remove this filter") + '"', esc(name) + ' ' + icon('times'))).join('') + '</p>' : '') + '</div>'
      + '<span>' + (words ? press(off, Hx('SayRemoveTheSearch', "Remove the search"), 'btn') : '') + (!k ? '' : words ? press(all, Hx('SayShowEverything', "Show everything"), 'btn') : press(all, k === 1 ? Hx('SayRemoveThisFilter', "Remove this filter") : Hx('SayRemoveAllFilters', "Remove all filters"), 'btn')) + '</span></div>';
  }
  // ...and for a page that said what narrows it: '' where nothing does
  function nothingFits(view = route()[0], more = '') {
    const on = NARROWS.get(view), held = on ? on.keys.filter(x => x.wide !== null && x.when() && narrowHas(x).trim() !== x.wide) : [], words = held.find(x => x.typed), rest = held.filter(x => !x.typed && x.says), at = k => 'data-narrowoff="' + esc(k) + '"';
    return words || rest.length ? fitBox({ words: words ? narrowHas(words).trim() : '', off: words ? at(words.k) : '', on: rest.map(x => [x.says(narrowHas(x)), at(x.k)]), all: at('*'), more }) : '';
  }
  document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('[data-narrowoff]'), on = b && NARROWS.get(route()[0]); if (!on) return; const k = b.dataset.narrowoff, gone = on.keys.filter(x => x.wide !== null && x.when() && (k === '*' || k === x.k)), box = $('main').querySelector('input[type="search"]');
    for (const x of gone) narrowPut(x, x.wide); if (box && gone.some(x => x.k === 'q')) box.value = ''; if (on.redraw) on.redraw(); else render(); narrowSay(); if (box && !matchMedia('(pointer: coarse)').matches) box.focus({ preventScroll: true });
  });
