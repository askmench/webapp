  // https://mench.com/@3898679 Interface
  /* ---------- a search kept under a name ----------
     What somebody narrowed a page to, by words and by filters, they can keep under a name and have again with a press: a view. It is an intent (apps/3898679.views.js), theirs alone or of everybody in a space, and an AI model that is told of it
     reads what it shows at that moment. Messages has views of its own, which are tabs there.

     The mark at the end of a search box keeps the page as it is, and opens what was kept (apps/3898679.page.views.js). It stands in the box, so nothing moves as it comes, and wherever a page draws its box anew it is there again. It is blue where the
     page is narrowed, and filled where the page is as one of the views says. A page with filters and no search box says where the mark stands: data-viewsat.

     A view is what the address of its page says, in the words the address has for it: { app, on, more, typed }, what the page is opened on, each filter, and what was typed (after the #). What that is in words is said by `narrows` (page/narrow.js); a page
     that keeps its filters in its own way says it with viewWords('channels', () => ['Channel: Airbnb']). */
  const VIEWS_AT = '[data-viewsat], .tfind, .appqin', inWordsOf = new Map(), viewWords = (view, says) => { inWordsOf.set(view, says); }, savedViews = { all: [], shares: [], most: 40, got: null, at: 0, mark: 0, btn: null };
  // the views there are for this member, in every app: asked once a page that could have one stands, and again once they wrote something since, or five minutes later
  function viewsRead() {
    const v = savedViews; if (v.got && Date.now() - v.at < 300000 && v.mark === nums.mark) return v.got; const began = Date.now(); Object.assign(v, { at: began, mark: nums.mark });
    return v.got = ask('/api/savedviews').then(r => { if (r && r.ok && !changedSince(began)) { Object.assign(v, { all: r.views, shares: r.shares, most: r.most }); viewMark(); } }, () => { v.got = null; });
  }
  const typedNow = () => Object.fromEntries([...location.hash.matchAll(/[#&]([A-Za-z]\w*)=([^&]*)/g)].map(m => { try { return [m[1], decodeURIComponent(m[2])]; } catch (e) { return [m[1], '']; } }).filter(([, v]) => v));
  function viewNow() {
    const [name, arg] = route(), { entity, intent } = onOf(arg), on = NARROWS.get(name), more = Object.fromEntries(new URLSearchParams(location.search)), typed = typedNow(); if (overOf(name)) delete more.tab;      // (which tab of another app this one is, its own address says)
    const says = on ? on.keys.filter(x => x.says && x.wide !== null && x.when() && narrowHas(x).trim() !== String(narrowBase(x) ?? '')).map(x => x.says(narrowHas(x))) : (inWordsOf.get(name) || (() => []))();
    const menus = Object.fromEntries((on ? on.keys : []).filter(x => x.of && more[x.k]).map(x => [x.k, x.of]));      // (of which menu a filter's choice is: the server keeps it as the entity of that choice, apps/3898679.views.js)
    return { app: APP_VIEWS[name] || '', on: [entity && '@' + entity, !STAYS.has(name) && intent].filter(Boolean), more, typed, says: [...says, ...(typed.q ? ['“' + typed.q + '”'] : [])], ...(Object.keys(menus).length ? { menus } : {}) };
  }
  // whether there is something to keep, and whether two are the same: what an address calls an entity is the same in capitals and without
  const viewHas = v => !!(v.on.length || Object.keys(v.typed).length || Object.keys(v.more).some(k => k !== 'tab')), viewKey = v => JSON.stringify([v.on.map(low), ...[v.more, v.typed].map(o => Object.entries(o).map(([k, x]) => [k, low(x)]).sort())]);
  const viewsOf = app => savedViews.all.filter(v => low(v.app) === low(app)), viewIs = now => viewsOf(now.app).find(v => viewKey(v) === viewKey(now));
  // where a view leads: the page of its app, at the address that says what it shows. '' where that app has no page here
  function viewTo(v) {
    const name = Object.keys(APP_VIEWS).find(k => low(APP_VIEWS[k]) === low(v.app)); if (!name) return ''; const to = new URL(appOn(name, v.on), location.origin); for (const [k, x] of Object.entries(v.more)) to.searchParams.set(k, x);
    const typed = Object.entries(v.typed).map(([k, x]) => k + '=' + plainly(x)).join('&'); return to.pathname + to.search + (typed && '#' + typed);
  }
  // The mark, in the box that is on the page now: made where there is none, and said anew
  function viewMark() {
    const main = $('main'), name = route()[0], box = ME && APP_VIEWS[name] && !(views[name] || {}).tabs ? main.querySelector(VIEWS_AT) : null; let b = main.querySelector('.kvb'); if (b && b.parentElement !== box) { b.remove(); b = null; } savedViews.btn = null; if (!box) return;
    if (!b) { box.insertAdjacentHTML('beforeend', '<button type="button" class="kvb" data-kviews aria-haspopup="menu" aria-expanded="false">' + icon('bookmark') + '</button>'); b = box.querySelector('.kvb'); box.classList.add('kvbox'); if (!savedViews.got) setTimeout(viewsRead, 1200); } savedViews.btn = b;
    const now = viewNow(), is = viewIs(now), on = !is && (NARROWS.has(name) ? narrowIs(name) : viewHas({ ...now, on: [] })), has = viewsOf(now.app).length, say = is ? is.name : on ? Tx('SayKeepThisSearchUnderAName', "Keep this search under a name") : Tx('SayViewsSearchesKeptUnderAName3ebc', "Views: searches kept under a name");
    b.classList.toggle('on', on); b.classList.toggle('is', !!is); box.classList.toggle('kvw', on || !!is || has > 0); if (b.title !== say) { b.title = say; b.setAttribute('aria-label', say); }
  }
  // (said anew once the address says what was just typed or chosen; and a page that draws its box anew has the mark in it before anybody sees the box without it)
  narrowed.told = viewMark; new MutationObserver(() => { const b = savedViews.btn; if (!b || !b.isConnected) viewMark(); }).observe($('main'), { childList: true, subtree: true });

  // On the page of an intent that is a view: a press that opens the app it is a view of, as it says. Its line is read as the server reads it (apps/3898679.views.js)
  function viewBar(p) {
    const is = low(H('SavedViews')); if (!(p.known || []).some(k => low(k).split(' ')[0] === '@' + is)) return ''; const m = /^@(\w+) ((?:[A-Za-z]\w*~?\/\S* ?)+)$/m.exec(p.text || ''), name = m && Object.keys(APP_VIEWS).find(k => low(H(APP_VIEWS[k])) === low(m[1])); if (!name) return '';
    const v = { app: APP_VIEWS[name], on: [], more: {}, typed: {} }; for (const w of m[2].trim().split(' ')) { const [, k, sign, said] = /^(\w+)(~?)\/(.*)$/.exec(w), ref = /^\(([@#])(\w+)\)$/.exec(said); try { const x = ref ? (k === 'on' && ref[1] === '@' ? '@' : '') + ref[2] : decodeURIComponent(said); if (k === 'on') v.on.push(x); else v[sign ? 'typed' : 'more'][k] = x; } catch (e) { /* as somebody wrote it by hand */ } }
    return '<div class="drvbar"><a class="drvchip on" href="' + esc(viewTo(v)) + '">' + pic(APP_VIEWS[name], 'bookmark') + '<span>' + Hx('SayOpenItIn92ed', "Open it in {}", esc(W(APP_VIEWS[name]))) + '</span></a></div>';
  }
