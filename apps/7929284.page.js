  /* Inventory (apps/7929284.js), a tab of Operations: what every home has in stock. Three views, the entities under @InventoryViews. Checks, which it opens on: the reports that are pending, those that were asked for and
     those where something is short, and behind a press the ones that are settled (apps/7938657.page.reports.js). Listings: a line for each home, with what it has; a press opens it, where every number is changed in its place and saved
     as it is left, and items are put in and taken out. Items: a line for each, added up over the listings it is in. Whoever looks after a home checks it in a window (ckOpen), opened from the button of the page, by a
     link with ?p=<nickname>, or from a task about that home, once an administrator has set what should be there; they need to read no listing for it. */
  const iv = { data: null, view: 'checks', q: '', stock: '', soon: new Map() };
  const ivAt = () => { const at = (new URLSearchParams(location.search).get('view') || '').toLowerCase(); return (menuChoices('InventoryViews').find(e => e.key === at) || { key: 'checks' }).key; };
  // (the listings are narrowed by their own filters, and the checks as the list of every report is: sapKeys, apps/7938657.page.js)
  function ivNarrows() {
    const s = sapOf('inventory'), at = v => (iv.data && !iv.data.reads ? 'checks' : ivAt()) === v, own = () => at('listings'), checks = sapKeys(s, () => at('checks'));
    narrows('inventory', { in: iv, redraw: () => (own() ? ivDraw() : sapAgain(s)), keys: { ...checks, q: { get: () => (own() ? iv.q : s.find), set: v => { if (own()) iv.q = v; else s.find = v; }, when: () => !at('items') }, stock: { of: 'InventoryStock', when: own, is: v => !!IVSTOCK[v], says: v => W('InventoryStock') + ': ' + menuSay('InventoryStock', v) }, genie: { ...PK_KEYS.genie, when: own }, pms: { ...PK_KEYS.pms, when: own } } });
  }
  views.inventory = async () => {      // (as an administrator sees it, and as whoever only checks: then the checks alone)
    if (!NARROWS.has('inventory')) ivNarrows();
    document.title = W('Inventory') + ' | ' + SITE.name;
    if (!ME) return signInFirst();
    pk.arb = ''; const r = await get('/api/inventory');      // (the filters every list of listings shares, but for the one of Arbitrage)
    if (!r || !r.ok || !r.ready || r.loading) return pfNot('Inventory', 'inventory', { ...(r || {}), may: true }, '');
    iv.data = r; iv.view = r.reads ? ivAt() : 'checks'; const open = r.reports.filter(x => !x.done), done = r.reports.filter(x => x.done), checks = iv.view === 'checks'; repNamed('inventory', r.sets);
    if (!r.reads && !r.sets && !r.reports.length) return appHead('Inventory') + empty(Tx('SayNothingToCountYet', "Nothing to count yet"), Tx('SayAnAdministratorSaysFirstWhatEachHomeShouldHa4xch', "{An administrator} says first what each home should have. Then you check here whether it is there."));
    const tabs = !r.reads ? '' : '<span class="pfchips" role="group" data-ivviews aria-label="' + esc(W('InventoryViews')) + '">' + ivViews() + '</span>';
    const does = (r.may ? (r.homes.some(x => x.items.length) ? '<button type="button" class="btn small line" data-ivask>' + Hx('SayAskForACheck', "Ask for a check") + '</button>' : '') + '<button type="button" class="btn small line" data-ivnew>' + icon('plus') + ' ' + Hx('SayNewItem', "New item") + '</button>' : '') + (r.sets ? repNew('inventory', Tx('SayCheckInventory', "Check {inventory}")) : '');
    return appHead('Inventory', tabs + (checks ? repBar('inventory', { pending: open.length, settled: done.length }, '') : '') + (does ? '<span class="cnav ivdoes">' + does + '</span>' : '')) + (checks ? '<div class="pf iv ex sap" data-sap="inventory">' + ivChecks(repDone() ? done : open) : '<div class="pf iv ex">' + (iv.view === 'items' ? ivItems() : ivListings())) + '</div>';
  };
  // the three views, each with how many it shows: the listings something is kept track of in, the items, the checks that are pending
  const ivViews = () => { const counts = { listings: iv.data.homes.filter(x => x.items.length).length, items: ivTracked().length, checks: iv.data.reports.filter(x => !x.done).length };
    return menuPairs('InventoryViews').map(([k, name]) => '<a data-keep class="pfchip' + (k === iv.view ? ' on" aria-current="page"' : '"') + ' href="' + esc(appOn('inventory', '', { view: k === 'checks' ? '' : k })) + '">' + name + (counts[k] ? ' <i>' + n(counts[k]) + '</i>' : '') + '</a>').join(''); };
  // the items that are in at least one listing, each added up over them: { h, name, cover, homes, now, should, short }
  const ivTracked = () => { const by = new Map(iv.data.items.map(i => [i.h, { ...i, homes: 0, now: null, should: null, short: 0 }]));
    for (const x of iv.data.homes) for (const i of x.items) { const t = by.get(i.i); if (!t) continue; t.homes++; if (i.now !== null) t.now = (t.now || 0) + i.now; if (i.should !== null) t.should = (t.should || 0) + i.should; t.short += ivShort(i); }
    return [...by.values()].filter(t => t.homes); };
  const ivNum = v => Math.round(v * 100) / 100, ivShort = i => i.should !== null && i.now !== null && i.now < i.should ? ivNum(i.should - i.now) : 0, ivItem = h => iv.data.items.find(i => i.h === h) || { h, name: '@' + h, cover: '' }, ivHome = h => iv.data.homes.find(x => x.h === h);
  const ivIcon = i => '<span class="ivic" aria-hidden="true">' + coverIcon(i.cover, 'grid') + '</span>', ivSays = v => v === null ? '–' : n(v);
  const ivCounted = x => { const last = x.items.filter(i => i.at).sort((a, b) => String(b.at).localeCompare(String(a.at)))[0]; return last ? Tx('SayCountedBy6i2v', "counted {} by {}", pfDay(dayOf(new Date(last.at))), last.by || '') : ''; };

  /* ---------- by listing ---------- */
  function ivListings() {
    return '<div class="pfbarq"><div class="fline pkbar" data-ivbar>' + ivBar() + '</div><div class="tfind pffind">' + icon('search') + '<input class="field" type="search" data-ivfind autocomplete="off" value="' + esc(iv.q) + '" aria-label="' + esc(Tx('SaySearchListingsAndItems', "Search {listings} and items")) + '" placeholder="' + esc(Tx('SaySearchListingsAndItems', "Search {listings} and items")) + '"></div></div><div data-ivlist>' + ivRows() + '</div>';
  }
  const IVSTOCK = { short: x => x.items.some(ivShort), uncounted: x => x.items.some(i => i.now === null), none: x => !x.items.length };
  const ivStock = (x, k) => !k || IVSTOCK[k](x), ivFinds = x => { const hay = low([x.t, x.up, ...(x.with || []), ...x.items.map(i => ivItem(i.i).name)].join(' ')); return low(iv.q).split(/\s+/).filter(Boolean).every(w => hay.includes(w)); };
  const ivBar = () => { const all = iv.data.homes; return pfPill('data-ivstock', esc(W('InventoryStock')), menuPairs('InventoryStock', Object.fromEntries(['', ...Object.keys(IVSTOCK)].map(k => [k, all.filter(x => pkFit(x) && ivStock(x, k)).length]))), iv.stock) + pkBar(all.filter(x => ivStock(x, iv.stock)), ['genie', 'pms']); };
  function ivRows() {
    const all = iv.data.homes.filter(x => pkFit(x) && ivStock(x, iv.stock) && ivFinds(x)), has = all.filter(x => x.items.length), bare = all.filter(x => !x.items.length);
    if (!all.length) return nothingFits() || '<p class="hint pad">' + Hx('SayNoListingFitsTheseFilters', "No {listing} fits these filters") + '</p>';
    return (has.length ? '<ul class="ivl">' + has.map(ivRow).join('') + '</ul>' : '<div class="empty"><b>' + Hx('SayNothingIsKeptTrackOfYet', "Nothing is kept track of yet") + '</b>' + (iv.data.may ? Hx('SayPressNewItemNameItSuchAsBathTowelsAndChooseT3czo', "Press New item, name it, such as Bath towels, and choose the {listings} that have it. Then say how many there are, or ask somebody to check.") : Hx('SayWhoeverRunsTheSpaceChoosesTheItemsToKeepTrac9y0h', "Whoever runs the {space} chooses the items to keep track of.")) + '</div>')
      + (bare.length ? '<h3 class="exh">' + esc(menuSay('InventoryStock', 'none')) + ' <small>' + n(bare.length) + '</small></h3><ul class="ivl">' + bare.map(ivRow).join('') + '</ul>' : '');
  }
  // one home in two lines at the most: its name, when it was counted, and its items, the short ones first
  function ivRow(x) {
    const items = [...x.items].sort((a, b) => (ivShort(b) > 0) - (ivShort(a) > 0) || ivItem(a.i).name.localeCompare(ivItem(b.i).name)), some = items.slice(0, Number(decides('ItemsShownOfAHome')));
    const says = [x.with ? Tx('SayWith1333', "with {}", x.with.join(', ')) : x.up, ivCounted(x), x.off ? Tx('SayGenieIsOff', "{Genie} is off") : ''].filter(Boolean).join(' · ');
    return '<li><button type="button" class="ivr" data-ivopen="' + esc(x.h) + '"><span class="ivt"><b>' + esc(x.t) + '</b>' + (says ? '<small>' + esc(says) + '</small>' : '') + '</span>'
      + '<span class="ivcs">' + some.map(i => '<span class="ivc' + (ivShort(i) ? ' short' : '') + '">' + esc(ivItem(i.i).name) + ' <b>' + ivSays(i.now) + (i.should !== null ? '/' + n(i.should) : '') + '</b></span>').join('') + (items.length > some.length ? '<span class="ivc more">+' + n(items.length - some.length) + '</span>' : '') + '</span></button></li>';
  }
  const ivDraw = () => { const put = (at, html) => { const box = document.querySelector(at); if (box) box.innerHTML = html(); }; put('[data-ivviews]', ivViews); put('[data-ivbar]', ivBar); put('[data-ivlist]', ivRows); };

  /* ---------- by item ---------- */
  function ivItems() {
    const all = ivTracked(); if (!all.length) return '<div class="empty"><b>' + Hx('SayNothingIsKeptTrackOfYet', "Nothing is kept track of yet") + '</b>' + (iv.data.may ? Hx('SayPressNewItemNameItSuchAsBathTowelsAndChooseT3czo', "Press New item, name it, such as Bath towels, and choose the {listings} that have it. Then say how many there are, or ask somebody to check.") : Hx('SayWhoeverRunsTheSpaceChoosesTheItemsToKeepTrac9y0h', "Whoever runs the {space} chooses the items to keep track of.")) + '</div>';
    return '<div class="ivtw"><table class="ivtab"><thead><tr>' + menuHeads('InventoryColumns', { listings: 'num', now: 'num', should: 'num', short: 'num' }) + '</tr></thead><tbody>' + all.map(t => '<tr>' + menuCells('InventoryColumns', { item: '<td><button type="button" class="ivname" data-ivitem="' + esc(t.h) + '">' + ivIcon(t) + '<b>' + esc(t.name) + '</b></button></td>',
      listings: '<td class="num">' + n(t.homes) + '</td>', now: '<td class="num">' + ivSays(t.now) + '</td>', should: '<td class="num">' + ivSays(t.should) + '</td>', short: '<td class="num' + (t.short ? ' short' : '') + '">' + (t.short ? n(ivNum(t.short)) : '–') + '</td>' }) + '</tr>').join('') + '</tbody></table></div>';
  }

  /* ---------- the checks ---------- */
  // a line for each: how it stands there, the home, what was counted, by whom or who is asked, when, who has it, and its status
  function ivChecks(list) {
    const many = Number(decides('ItemsShownOfAHome')), chips = x => '<span class="ivcs">' + [...x.counts].sort((a, b) => ivFew(b) - ivFew(a)).slice(0, many).map(c => '<span class="ivc' + (ivFew(c) ? ' short' : '') + '">' + esc(c.name) + ' <b>' + ivSays(c.n) + (c.should !== null ? '/' + n(c.should) : '') + '</b></span>').join('') + (x.counts.length > many ? '<span class="ivc more">+' + n(x.counts.length - many) + '</span>' : '') + '</span>';
    const what = x => { const t = x.title.startsWith(x.t + ': ') ? x.title.slice(x.t.length + 2) : x.title; return t.slice(0, 1).toUpperCase() + t.slice(1); }, names = list => list.map(u => u.name || u.handle).join(', ');
    const s = repRows('inventory', 'InventoryReportColumns', { what: 'title', listing: 'entity', counted: 'said', by: 'by', at: 'time', given: 'given', state: 'state', does: 'does' }, list, x => ({ title: x.title, what: { t: what(x) }, listing: { t: x.t }, counted: x.counts ? { x: chips(x) } : null, by: x.author ? { t: x.author.name || x.author.handle, h: x.author.handle } : null,
      at: { w: x.at }, given: x.people.length ? { t: names(x.people), h: x.people.length === 1 ? x.people[0].handle : undefined } : null, state: repState(x.state), does: !x.made && x.can && !x.done && x.mine ? { x: '<button type="button" class="btn small" data-ivcount="' + esc(x.task) + '">' + Hx('SayCheckIt', "Check it") + '</button>' } : null }));
    return repList(s, [Tx('SayNoInventoryReportIsPending', "No {inventory} report is pending"), iv.data.may && !iv.data.sets ? Tx('SaySayFirstWhatEachListingShouldHaveWithNewItem479f', "Say first what each {listing} should have, with New item. Then whoever looks after it can check it.") : iv.data.sets ? Tx('SayPressCheckInventoryChooseTheHomeAndSayWhatIs3fgj', "Press Check {inventory}, choose the home, and say what is there and what is not. What is missing stands here until somebody has seen to it.") : '']);
  }
  const ivFew = c => c.should !== null && c.n !== null && c.n < c.should;

  /* ---------- one listing, in a window ---------- */
  const ivBox = (x, i, what, may) => { const it = ivItem(i.i), v = i[what], name = Tx('SayOf0d97', "{} of {}", menuSay('InventoryColumns', what), it.name);
    return may ? '<input class="field" type="text" inputmode="decimal" autocomplete="off" maxlength="9" data-ivset="' + what + '" value="' + (v === null ? '' : esc(String(v))) + '" placeholder="–" aria-label="' + esc(name) + '">' : '<b>' + ivSays(v) + '</b>'; };
  function ivLine(x, i) {
    const it = ivItem(i.i), step = (k, sign, name) => '<button type="button" class="ivstep" data-ivstep="' + k + '" aria-label="' + esc(name) + '">' + sign + '</button>';
    return '<li class="ivn' + (ivShort(i) ? ' short' : '') + '" data-ivn="' + esc(i.i) + '">' + ivIcon(it) + '<span class="ivnt"><b>' + esc(it.name) + '</b><small>' + esc(i.at ? Tx('SayCountedBy6i2v', "counted {} by {}", pfDay(dayOf(new Date(i.at))), i.by || '') : Tx('SayNotCountedYet045f', "not counted yet")) + '</small></span>'
      + '<span class="ivnow">' + (x.may ? step(-1, '−', Tx('SayOneFewer8w0b', "One fewer {}", it.name)) : '') + ivBox(x, i, 'now', x.may) + (x.may ? step(1, '+', Tx('SayOneMore60db', "One more {}", it.name)) : '') + '</span><span class="ivof" aria-hidden="true">/</span><span class="ivsh">' + ivBox(x, i, 'should', x.may) + '</span>'
      + (x.may ? '<button type="button" class="pfx" data-ivout aria-label="' + esc(Tx('SayTakeOut8d51', "Take {} out", it.name)) + '" title="' + esc(Tx('SayTakeOut8d51', "Take {} out", it.name)) + '">' + icon('times') + '</button>' : '') + '</li>';
  }
  const ivLines = x => x.items.length ? '<ul class="ivns">' + [...x.items].sort((a, b) => ivItem(a.i).name.localeCompare(ivItem(b.i).name)).map(i => ivLine(x, i)).join('') + '</ul>' : '<p class="dim pad">' + Hx('SayNothingIsKeptTrackOfHereYet4reg', "Nothing is kept track of here yet.") + '</p>';
  // what is short in a home, as an order of supplies that only has to be sent (sapOpen, apps/7938657.page.js)
  const ivOrder = x => { const many = Object.fromEntries(x.items.map(i => [i.i, Math.ceil(ivShort(i))]).filter(i => i[1] > 0)); return !Object.keys(many).length ? '' : '<button type="button" class="btn line" data-report="supplyorders" data-home="' + esc(JSON.stringify({ h: x.h, t: x.t })) + '" data-many="' + esc(JSON.stringify(many)) + '">' + Hx('SayOrderWhatIsShort', "Order what is short") + '</button>'; };
  function ivOpen(h) {
    const x = ivHome(h); if (!x) return;
    const left = iv.data.items.filter(i => !x.items.some(o => o.i === i.h));
    const d = dialog(x.t, pic('Inventory'), '<div class="ivwin" data-ivwin="' + esc(h) + '"><p class="ivhead"><span>' + esc(menuSay('InventoryColumns', 'now')) + '</span><span>' + esc(menuSay('InventoryColumns', 'should')) + '</span></p><div data-ivlines>' + ivLines(x) + '</div>'
      + (x.may ? '<div class="ivadd"><input class="field" type="text" list="ivknown" maxlength="' + longest('CharactersInTheNameOfAnItem') + '" autocomplete="off" data-ivaddname placeholder="' + esc(Tx('SayAddAnItemSuchAsBathTowels0zxi', "Add an item, such as Bath towels")) + '" aria-label="' + esc(Tx('SayAddAnItemSuchAsBathTowels0zxi', "Add an item, such as Bath towels")) + '"><datalist id="ivknown">' + left.map(i => '<option value="' + esc(i.name) + '">').join('') + '</datalist>'
        + '<input class="field ivq" type="text" inputmode="decimal" maxlength="9" autocomplete="off" data-ivaddshould placeholder="' + esc(menuSay('InventoryColumns', 'should')) + '" aria-label="' + esc(menuSay('InventoryColumns', 'should')) + '"><button type="button" class="btn small" data-ivadd>' + Hx('SayAdd', "Add") + '</button></div>' : '') + '<p class="err" role="alert" hidden></p>'
      + '<div class="dlgbtns">' + (x.may && x.items.length ? '<button type="button" class="btn line" data-ivask="' + esc(h) + '">' + Hx('SayAskForACheck', "Ask for a check") + '</button>' : '') + (x.check && x.items.length ? '<button type="button" class="btn line" data-report="inventory" data-home="' + esc(JSON.stringify({ h: x.h, t: x.t })) + '">' + Hx('SayCheckIt', "Check it") + '</button>' : '') + '<span data-ivorder>' + ivOrder(x) + '</span>'
      + '<button type="button" class="btn" data-close>' + Hx('SayDone', "Done") + '</button></div></div>');
    dlgApp('Inventory');
    // each number is saved as it is left, so nothing here waits to be saved when the window closes
    const box = d.querySelector('.ivwin'); for (const kind of ['input', 'change']) box.addEventListener(kind, e => { e.stopPropagation(); if (kind === 'change' && e.target.dataset.ivset) ivSave(e.target); });
    box.addEventListener('keydown', e => { if (e.key !== 'Enter') return; if (e.target.dataset.ivset) { e.preventDefault(); e.target.blur(); } else if (e.target.matches('[data-ivaddname], [data-ivaddshould]')) { e.preventDefault(); ivAdd(box); } });
    box.addEventListener('click', e => { const s = e.target.closest('[data-ivstep]'), out = e.target.closest('[data-ivout]'); if (s) return ivStep(s); if (out) return ivTake(box, out.closest('[data-ivn]').dataset.ivn); if (e.target.closest('[data-ivadd]')) ivAdd(box); });
    d.addEventListener('close', ivBehind, { once: true });
  }
  // the page behind a window says what was changed in it
  const ivBehind = () => { if (route()[0] === 'inventory' && iv.data && iv.view === 'listings') ivDraw(); else if (route()[0] === 'inventory') render(); };
  const ivTell = (box, text) => { const p = box.querySelector('.err'); if (p) { p.textContent = text || ''; p.hidden = !text; } };
  const ivPost = async body => { const r = await post('/api/inventory', body).catch(() => null); return r && r.ok ? r : { ok: false, error: (r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again") }; };
  // A number counts as it is left: how many there are, whether that is too few, and who counted them. What the server refuses stays in its field, marked, and counts no more
  function ivSave(el) {
    const box = el.closest('[data-ivwin]'), row = el.closest('[data-ivn]'), x = ivHome(box.dataset.ivwin), i = x && x.items.find(o => o.i === row.dataset.ivn), what = el.dataset.ivset, typed = el.value.trim(); if (!i) return;
    clearTimeout(iv.soon.get(el)); el.classList.remove('bad'); ivTell(box, ''); const was = { ...i }, now = typed === '' ? null : Number(typed.replace(/[\s,]/g, '')), small = row.querySelector('small'), said = small && small.textContent;
    atOnce({ on: 'inventory/' + x.h, part: what + '/' + i.i, to: '/api/inventory', body: { do: 'set', listing: x.h, item: i.i, what, value: typed }, no: r => { el.classList.add('bad'); ivTell(box, (r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again")); return true; },
      yes: () => { el.classList.add('saved'); setTimeout(() => el.classList.remove('saved'), 1200); }, show: is => {
        if (is && Number.isNaN(now)) return; i[what] = is ? now : was[what]; if (what === 'now') { Object.assign(i, is ? { at: now === null ? undefined : new Date().toISOString(), by: ME.name || ME.handle } : { at: was.at, by: was.by }); if (small) small.textContent = !is ? said : i.at ? Tx('SayCountedBy6i2v', "counted {} by {}", pfDay(pfToday()), i.by) : Tx('SayNotCountedYet045f', "not counted yet"); }
        row.classList.toggle('short', !!ivShort(i)); const at = box.querySelector('[data-ivorder]'); if (at) at.innerHTML = ivOrder(x); } });
  }
  // one more or one fewer: the number moves at once, and is saved a moment after the last press
  function ivStep(b) {
    const el = b.closest('.ivnow').querySelector('input'), v = Math.max(0, ivNum((Number(el.value.replace(/[\s,]/g, '')) || 0) + Number(b.dataset.ivstep))); el.value = String(v);
    clearTimeout(iv.soon.get(el)); iv.soon.set(el, setTimeout(() => ivSave(el), 600));
  }
  async function ivAdd(box) {
    const x = ivHome(box.dataset.ivwin), name = box.querySelector('[data-ivaddname]'), should = box.querySelector('[data-ivaddshould]'), b = box.querySelector('[data-ivadd]'); if (!name.value.trim()) return name.focus();
    b.disabled = true; ivTell(box, ''); const r = await ivPost({ do: 'track', name: name.value, should: should.value, listings: [x.h] }); b.disabled = false; if (!r.ok) return ivTell(box, r.error);
    if (!iv.data.items.some(i => i.h === r.item)) iv.data.items.push({ h: r.item, name: r.name, cover: r.cover || '' });
    const had = x.items.find(i => i.i === r.item), say = should.value.trim() === '' ? null : Number(should.value.replace(/[\s,]/g, '')); if (had) { if (say !== null) had.should = say; } else x.items.push({ i: r.item, should: say, now: null });
    name.value = ''; should.value = ''; box.querySelector('[data-ivlines]').innerHTML = ivLines(x); name.focus();
  }
  async function ivTake(box, item) {
    const x = ivHome(box.dataset.ivwin), it = ivItem(item);
    if (!(await sure(Tx('SayTakeOutOf6zo0', "Take {} out of {}?", it.name, x.t), Tx('SayTakeOff', "Take off"), Tx('SayItIsNoLongerCountedThereWhatWasCountedSoFarS8yts', "It is no longer counted there. What was counted so far stays on {Mench}.")))) return;
    const was = x.items; atOnce({ on: 'inventory/' + x.h, to: '/api/inventory', body: { do: 'untrack', item, listings: [x.h], confirmed: true }, no: r => { ivTell(box, (r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again")); return true; },
      show: is => { x.items = is ? was.filter(i => i.i !== item) : was; const at = box.querySelector('[data-ivlines]'); if (at) at.innerHTML = ivLines(x); } });
  }

  /* ---------- choosing listings, in the windows below ---------- */
  // the list, searched and filtered, each a box to tick; `on`: the ones ticked as it opens. A press on the first line ticks every one that is shown
  const ivPickHTML = (homes, on, about) => '<div class="ivpick"><p class="fl"><span>' + about + '</span></p><div class="tfind pffind">' + icon('search') + '<input class="field" type="search" data-ivpfind aria-label="' + esc(Tx('SaySearchTheListings', "Search the {listings}")) + '" placeholder="' + esc(Tx('SaySearchTheListings', "Search the {listings}")) + '"></div><div class="fline pkbar"></div><div class="drlist"><label class="drc ivall"><input type="checkbox" data-ivall><span><b>' + Hx('SayAllOfThese', "All of these") + '</b></span><small data-ivshown></small></label>'
    + homes.map(x => '<label class="drc" data-c="' + esc(x.h) + '"><input type="checkbox" value="' + esc(x.h) + '"' + (on.includes(x.h) ? ' checked' : '') + '><span>' + esc(x.t) + (x.with ? '<small>' + Hx('SayWith1333', "with {}", esc(x.with.join(', '))) + '</small>' : '') + '</span><small>' + (x.items.length === 1 ? Hx('Say1Item5a1j', "1 item") : x.items.length ? Hx('SayItems5s5a', "{} items", n(x.items.length)) : '') + '</small></label>').join('') + '</div><p class="hint" data-ivhow></p></div>';
  function ivPick(d, homes) {
    const by = new Map(homes.map(x => [x.h, x])), find = d.querySelector('[data-ivpfind]'), rows = [...d.querySelectorAll('.drc[data-c]')], all = d.querySelector('[data-ivall]'), told = () => { const k = rows.filter(l => l.querySelector('input').checked).length, shown = rows.filter(l => !l.hidden); d.querySelector('[data-ivhow]').textContent = k === 1 ? Tx('Say1ListingChosen4fsa', "1 {listing} chosen.") : Tx('SayListingsChosen8aab', "{} {listings} chosen.", n(k)); all.checked = shown.length > 0 && shown.every(l => l.querySelector('input').checked); d.querySelector('[data-ivshown]').textContent = n(shown.length); };
    const draw = () => { const want = low(find.value).split(/\s+/).filter(Boolean); for (const l of rows) { const x = by.get(l.dataset.c), hay = low([x.t, x.up, ...(x.with || [])].join(' ')); l.hidden = !pkFit(x) || !want.every(w => hay.includes(w)); } told(); };
    find.addEventListener('input', e => { e.stopPropagation(); draw(); }); all.addEventListener('change', () => { for (const l of rows) if (!l.hidden) l.querySelector('input').checked = all.checked; told(); }); d.querySelector('.drlist').addEventListener('change', told); pkIn(d, () => homes, draw); draw();
    return () => rows.filter(l => l.querySelector('input').checked).map(l => l.dataset.c);
  }
  // A new item, or one there is (`item`), for more listings: its name, how many there should be in each, and the listings
  function ivNew(item = '') {
    const it = item ? ivItem(item) : null, homes = iv.data.homes.filter(x => x.may && !(it && x.items.some(i => i.i === item)));
    const d = dialog(it ? Tx('SayAddToListings49jz', "Add {} to {listings}", it.name) : Tx('SayNewItem', "New item"), it ? ivIcon(it) : pic('Inventory'), (it ? '' : fl('ivname', Tx('SayWhatIsIt3cgm', "What is it?"), '<input class="field" id="ivname" maxlength="' + longest('CharactersInTheNameOfAnItem') + '" autocomplete="off" autofocus placeholder="' + esc(Tx('SayBathTowels', "Bath towels")) + '">', Hx('SayItBecomesAnEntityWithAPageOfItsOwnItsNameIsO7rnb', "It becomes {an entity} with a page of its own. Its name is open to everyone, its numbers only to whoever reads the {listing}.")))
      + fl('ivshould', Tx('SayHowManyShouldThereBeInEachListing1fnp', "How many should there be in each {listing}?"), '<input class="field ivq" id="ivshould" type="text" inputmode="decimal" maxlength="9" autocomplete="off" placeholder="–">') + ivPickHTML(homes, [], Hx('SayWhichListingsHaveIt1ldc', "Which {listings} have it?")) + dlgEnd(Tx('SaySave', "Save")));
    dlgApp('Inventory'); const chosen = ivPick(d, homes), form = d.querySelector('form');
    form.addEventListener('submit', async e => {
      e.preventDefault(); const go$ = form.querySelector('button[type=submit]'); go$.disabled = true; sayIn(form, '');
      const r = await ivPost({ do: 'track', ...(it ? { item } : { name: $('ivname').value }), should: $('ivshould').value, listings: chosen() }); go$.disabled = false; if (!r.ok) return sayIn(form, r.error);
      d.close(); toast(r.homes === 1 ? Tx('SayIsKeptTrackOfIn1MoreListing47zl', "{} is kept track of in 1 more {listing}", r.name) : Tx('SayIsKeptTrackOfInMoreListings8rdw', "{} is kept track of in {} more {listings}", r.name, n(r.homes))); render();
    });
  }
  // Asking somebody to count: who, by when, and which listings
  function ivAsk(h = '') {
    const homes = iv.data.homes.filter(x => x.may && x.items.length), folk = iv.data.people, me = low(ME.handle);
    if (!folk.length) return toast(Tx('SayShareTheConnectionOfYourListingsWithASpaceFi65kf', "Share the {connection} of your {listings} with {a space} first: its people can then be asked"));
    const d = dialog(Tx('SayAskForACheck', "Ask for a check"), pic('InventoryReport', 'list-check'), '<div class="ivtwo">' + fl('ivwho', Tx('SayWhoCounts8oqr', "Who counts?"), '<select class="field" id="ivwho">' + '<option value="">' + Hx('SayChooseOne', "Choose one") + '</option>' + [...folk].sort((a, b) => (low(a.handle) === me) - (low(b.handle) === me)).map(u => '<option value="' + esc(u.handle) + '">' + esc(low(u.handle) === me ? Tx('SayYou1wlv', "{} (you)", u.name) : u.name) + '</option>').join('') + '</select>')
      + fl('ivdue', Tx('SayByWhen5jqq', "By when?"), '<input class="field" type="date" id="ivdue" min="' + pfToday() + '">') + '</div>' + fl('ivnote', Tx('SayAnythingTheyShouldKnow0521', "Anything they should know?"), '<textarea class="field" id="ivnote" rows="2" maxlength="' + longest('CharactersInAMessage') + '"></textarea>') + ivPickHTML(homes, h ? [h] : [], Hx('SayWhichListings48dm', "Which {listings}?")) + '<p class="hint">' + Hx('SayTheyGetATaskForEachListingWhatTheyCountIsWha3psz', "They get {a task} for each {listing}. What they count is what stands here from then on.") + '</p>' + dlgEnd(Tx('SayAsk', "Ask")));
    dlgApp('Inventory'); const chosen = ivPick(d, homes), form = d.querySelector('form');
    form.addEventListener('submit', async e => {
      e.preventDefault(); const go$ = form.querySelector('button[type=submit]'); go$.disabled = true; sayIn(form, '');
      const r = await ivPost({ do: 'ask', who: $('ivwho').value, due: $('ivdue').value, note: $('ivnote').value, listings: chosen() }); go$.disabled = false; if (!r.ok) return sayIn(form, r.error);
      d.close(); toast([r.made === 1 ? Tx('SayAskedFor1Check7jz0', "Asked for 1 check") : r.made ? Tx('SayAskedForChecks9xes', "Asked for {} checks", n(r.made)) : '', r.had === 1 ? Tx('Say1WasAskedOfThemAlready2hmt', "1 was asked of them already") : r.had ? Tx('SayWereAskedOfThemAlready3lse', "{} were asked of them already", n(r.had)) : '', r.why || ''].filter(Boolean).join('. '), appOn('inventory', '', { view: 'checks' }), menuSay('InventoryViews', 'checks')); render();
    });
  }
  // One item, in a window: where it is, and what is done with it everywhere
  function ivOne(h) {
    const it = ivItem(h), homes = iv.data.homes.filter(x => x.items.some(i => i.i === h)), may = homes.some(x => x.may);
    dialog(it.name, ivIcon(it), '<div class="ivwin"><ul class="ivwhere">' + homes.map(x => { const i = x.items.find(o => o.i === h); return '<li><button type="button" class="pflink" data-ivopen="' + esc(x.h) + '">' + esc(x.t) + '</button><b class="' + (ivShort(i) ? 'short' : '') + '">' + ivSays(i.now) + (i.should !== null ? '/' + n(i.should) : '') + '</b></li>'; }).join('') + '</ul>'
      + '<div class="dlgbtns">' + (may ? '<button type="button" class="btn line" data-ivgone="' + esc(h) + '">' + Hx('SayStopCountingIt', "Stop counting it") + '</button><button type="button" class="btn line" data-ivname="' + esc(h) + '">' + Hx('SayNameAndPicture', "Name and picture") + '</button>' + (homes.length < iv.data.homes.filter(x => x.may).length ? '<button type="button" class="btn" data-ivmore="' + esc(h) + '">' + Hx('SayAddToListings', "Add to {listings}") + '</button>' : '') : '<button type="button" class="btn" data-close>' + Hx('SayDone', "Done") + '</button>') + '</div></div>');
    dlgApp('Inventory');
  }

  /* ---------- a check, in a window ---------- */
  /* Which home, and of each of its items whether it is there: all of it, none of it, or how many. It asks in the words of the tree of intents it is on Mench (apps/6016312.trees.js), where the reader may read it. `task`: the one that asks for it, whose home is no
     question then */
  const ck = { home: null, items: null, task: '', asks: null, bad: '', busy: false }, ckAsk = (part, own) => { const q = ((ck.asks || [])[0] || {})[part]; return q ? esc(q.t) : own; }, ckHint = (part, own) => { const q = ((ck.asks || [])[0] || {})[part]; return q ? (q.about ? sapText(q.about) : '') : own; };
  const ckFull = i => i.should ?? (i.now || 1);      // all of it is there: as many as there should be, or as there were last time
  const ckLine = (i, k) => '<li class="ivn" data-ckitem="' + k + '">' + ivIcon(i) + '<label class="ivnt" for="ivr' + k + '"><b>' + esc(i.name) + '</b><small>' + esc([i.should !== null ? Tx('SayShouldBe3os3', "should be {}", n(i.should)) : '', i.now !== null ? Tx('SayLastTime0cw3', "last time {}", n(i.now)) : ''].filter(Boolean).join(' · ')) + '</small></label>'
    + '<span class="ckis" role="group" aria-label="' + esc(i.name) + '"><button type="button" class="pfchip" data-ckis="all" aria-pressed="false">' + icon('check') + ' ' + Hx('SayThere', "There") + '</button><button type="button" class="pfchip" data-ckis="none" aria-pressed="false">' + icon('times') + ' ' + Hx('SayNotThere', "Not there") + '</button></span>'
    + '<span class="ivnow"><button type="button" class="ivstep" data-ivrstep="-1" aria-label="' + esc(Tx('SayOneFewer8w0b', "One fewer {}", i.name)) + '">−</button><input class="field" id="ivr' + k + '" type="text" inputmode="decimal" autocomplete="off" maxlength="9" data-ivr="' + esc(i.h) + '" placeholder="–" aria-label="' + Hx('SayHowMany6war', "How many {}", esc(i.name)) + '"><button type="button" class="ivstep" data-ivrstep="1" aria-label="' + esc(Tx('SayOneMore60db', "One more {}", i.name)) + '">+</button></span></li>';
  const ckItems = () => !ck.home ? '' : ck.bad ? '<p class="exsay bad">' + esc(ck.bad) + '</p>' : !ck.items ? '<p class="hint">' + Hx('SayLookingUpWhatShouldBeThere3e40', "Looking up what should be there…") + '</p>' : !ck.items.length ? '<p>' + Hx('SayNothingIsKeptTrackOfHereAnyMore7xbm', "Nothing is kept track of here any more.") + '</p>'
    : '<div class="ckhead"><span>' + ckAsk('counts', Hx('SayHowManyOfEachAreThere9cb3', "How many of each are there?")) + '</span><button type="button" class="btn small line" data-ivrall>' + icon('check') + ' ' + Hx('SayEverythingIsThere', "Everything is there") + '</button></div><ul class="ivns ivform">' + ck.items.map(ckLine).join('') + '</ul>'
      + '<label class="exf"><span>' + ckAsk('note', Hx('SayAnythingToAdd4lxm', "Anything to add?")) + '</span><textarea class="field" id="cknote" rows="2" maxlength="' + longest('CharactersInAMessage') + '"></textarea><small>' + Hx('SayAnItemYouLeaveEmptyStaysAsItWas8ipo', "An item you leave empty stays as it was.") + '</small></label>';
  const ckField = () => ck.task ? '' : homeField('iv', { home: ck.home, of: 'inventory', name: ckAsk('home', Hx('SayWhichHomeDoYouCheck69la', "Which home do you check?")), hint: ckHint('home', Hx('SayThoseForWhichAnAdministratorHasSaidWhatShoul7puf', "Those for which {an administrator} has said what should be there")), none: Hx('SayNothingIsSetForAnyListingOfYoursYetAnAdminis6wet', "Nothing is set for any {listing} of yours yet. {An administrator} says first what should be there") });
  function ckWin(title) {
    const d = dialog(title, pic('Inventory', 'list-check'), '<div class="ex ckwin" tabindex="-1" autofocus>' + ckField() + '<div id="ckitems">' + ckItems() + '</div></div>' + repEnd(Hx('SaySendThisCheck', "Send this check"), ckTold()), { ckgo: 1 }); dlgApp('Inventory');
    d.addEventListener('close', () => Object.assign(ck, { home: null, items: null, task: '', bad: '' }), { once: true }); return d;
  }
  async function ckOpen(home = null) {
    const is = home ? await homeIs(home, false, 'inventory') : null; Object.assign(ck, { home: is, items: null, task: '', bad: '' }); if (is) await ckLoad(); const d = ckWin(Tx('SayCheckInventory', "Check {inventory}")); if (!is) hpFocus(d);
  }
  // the one a task asks for
  const ivCount = windowOnce(async task => {
    const r = await get('/api/inventory?report=' + encodeURIComponent(task)).catch(e => ({ ok: false, error: e.message })); if (!r || !r.ok) return toast((r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"));
    Object.assign(ck, { home: { h: r.h, t: r.t }, items: r.items, task: r.task, asks: r.asks || null, bad: r.can ? '' : Tx('SayOnlyWhoeverThisCheckIsAskedOfSendsIt', "Only whoever this check is asked of sends it") }); ckWin(Tx('SayCheck7nk3', "Check: {}", r.t));
  });
  async function ckLoad() { const home = ck.home, r = await get('/api/inventory?home=' + encodeURIComponent(home.h)).catch(() => null); if (ck.home !== home) return; Object.assign(ck, { items: r && r.ok ? r.items : null, asks: (r && r.asks) || ck.asks, bad: r && r.ok ? '' : (r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again") }); ckDraw(); }
  const ckForm = () => document.querySelector('[data-ckgo]'), ckBoxes = () => [...document.querySelectorAll('[data-ckgo] [data-ivr]')], ckNum = b => { const v = b.value.replace(/[\s,]/g, ''); return v === '' ? null : Number(v); };
  const ckDraw = () => { const at = $('ckitems'); if (at) { at.innerHTML = ckItems(); ckSays(); } };
  // how many were looked at, and of those how many are short
  function ckTold() { const all = ck.items || [], said = ckBoxes().map((b, k) => [ckNum(b), all[k]]).filter(([v, i]) => v !== null && i), few = said.filter(([v, i]) => i.should !== null && v < i.should).length; return !all.length ? '' : Hx('SayOfCounted85o8', "{} of {} counted", n(said.length), n(all.length)) + (few ? ' · <b class="short">' + Hx('SayShort1dtr', "{} short", n(few)) + '</b>' : ''); }
  function ckSays() { const f = ckForm(); if (!f) return; const at = f.querySelector('.repsaid'); if (at) at.innerHTML = ckTold(); sayIn(f, ''); for (const [k, b] of ckBoxes().entries()) { const v = ckNum(b), i = ck.items[k], li = b.closest('li'); if (!i) continue; li.classList.toggle('short', v !== null && i.should !== null && v < i.should); li.querySelector('[data-ckis=all]').setAttribute('aria-pressed', v !== null && v > 0 && v >= ckFull(i)); li.querySelector('[data-ckis=none]').setAttribute('aria-pressed', v === 0); } }
  async function ckSend(form) {
    if (ck.busy) return; const counts = Object.fromEntries(ckBoxes().filter(b => b.value.trim()).map(b => [b.dataset.ivr, b.value])); if (!ck.home) return sayIn(form, Tx('SayChooseTheListing', "Choose the {listing}")); if (!Object.keys(counts).length) return sayIn(form, Tx('SayCountAtLeastOneItem', "Count at least one item"));
    ck.busy = true; const end = repBusy(form), t = ck.home.t, done = await ivPost({ ...(ck.task ? { do: 'report', task: ck.task } : { do: 'check', home: ck.home.h }), counts, note: $('cknote').value }); ck.busy = false; end(); if (!done.ok) return sayIn(form, done.error);
    repSent(form, !done.short ? Tx('SayTheCheckOfIsSentNothingIsShort8hzh', "The check of {} is sent: nothing is short", t) : done.short === 1 ? Tx('SayTheCheckOfIsSent1ItemIsShort7rid', "The check of {} is sent: 1 item is short", t) : Tx('SayTheCheckOfIsSentItemsAreShort7mu6', "The check of {} is sent: {} items are short", t, n(done.short)), done.hashtag); if ($('tdlg') && $('tdlg').open) late('taskAfter');
  }
  document.addEventListener('homepicked', e => { if (e.target.dataset.homepick !== 'iv') return; Object.assign(ck, { home: e.detail, items: null, bad: '' }); ckDraw(); if (ck.home) ckLoad(); });
  document.addEventListener('input', e => { if (e.target.dataset && e.target.dataset.ivr) ckSays(); });
  document.addEventListener('submit', e => { if (e.target.dataset && e.target.dataset.ckgo) { e.preventDefault(); ckSend(e.target); } });
  document.addEventListener('click', e => {
    const f = e.target.closest && e.target.closest('[data-ckgo]'); if (!f || !ck.items) return; const step = e.target.closest('[data-ivrstep]'), is = e.target.closest('[data-ckis]'), all = e.target.closest('[data-ivrall]'), li = e.target.closest('[data-ckitem]'), box = li && li.querySelector('[data-ivr]'), i = li && ck.items[Number(li.dataset.ckitem)]; if (!step && !is && !all) return;
    if (step) box.value = String(Math.max(0, ivNum((ckNum(box) || 0) + Number(step.dataset.ivrstep)))); else if (is) { const v = is.dataset.ckis === 'all' ? String(ckFull(i)) : '0'; box.value = is.getAttribute('aria-pressed') === 'true' ? '' : v; } else for (const [k, b] of ckBoxes().entries()) b.value = String(ckFull(ck.items[k]));
    f.closest('dialog').dataset.dirty = '1'; ckSays();
  });

  document.addEventListener('input', e => { if (e.target.matches && e.target.matches('[data-ivfind]')) { iv.q = e.target.value; const list = document.querySelector('[data-ivlist]'); if (list) list.innerHTML = ivRows(); } });
  document.addEventListener('change', e => { const t = e.target; if (!t.closest || !t.closest('[data-ivbar]')) return; if (t.dataset.ivstock !== undefined) iv.stock = t.value; else if (t.dataset.pk) pk[t.dataset.pk] = t.value; else return; ivDraw(); });
  document.addEventListener('click', async e => {
    if (!e.target.closest) return; const at = k => e.target.closest('[data-iv' + k + ']');
    if (at('open')) return ivOpen(at('open').dataset.ivopen); if (at('item')) return ivOne(at('item').dataset.ivitem);
    if (at('new')) return ivNew(); if (at('more')) return ivNew(at('more').dataset.ivmore); if (at('ask')) return ivAsk(at('ask').dataset.ivask); if (at('count')) return ivCount(at('count').dataset.ivcount);
    if (at('name')) return act('editEntity', { k: 'entity', entity: at('name').dataset.ivname, own: true });
    if (at('gone')) { const h = at('gone').dataset.ivgone; if (!(await sure(Tx('SayStopCountingEverywhere3j17', "Stop counting {} everywhere?", ivItem(h).name), Tx('SayStopCounting', "Stop counting"), Tx('SayItIsTakenOutOfEveryListingWhatWasCountedSoFa5lo0', "It is taken out of every {listing}. What was counted so far stays on {Mench}.")))) return;
      const r = await ivPost({ do: 'untrack', item: h, every: true, confirmed: true }); if (!r.ok) return toast(r.error); $('dlg').close(); render(); }
  });
