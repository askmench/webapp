  /* Inventory (apps/7929284.js), a tab of Operations: what every listing has in stock. Three views, the entities under @InventoryViews. Listings: a line for each home, with what it has; a press
     opens it, where every number is changed in its place and saved as it is left, and items are put in and taken out. Items: a line for each, added up over the listings it is in. Reports: the
     ones that were asked for, with what was counted once they were sent. Whoever is asked for one counts here or in the window of its task (data-ivcount), and needs to read no listing for it. */
  const iv = { data: null, view: 'listings', q: '', stock: '', soon: new Map() };
  const ivAt = () => { const at = (new URLSearchParams(location.search).get('view') || '').toLowerCase(), all = menuChoices('InventoryViews'); return (all.find(e => e.key === at) || all[0] || { key: 'listings' }).key; };
  views.inventory = async () => {
    document.title = W('Inventory') + ' | ' + SITE.name;
    if (!ME) return signInFirst();
    pk.arb = ''; const r = await get('/api/inventory');      // (the filters every list of listings shares, but for the one of Arbitrage)
    if (!r || !r.ok || !r.ready || r.loading) return pfNot('Inventory', 'inventory', { ...(r || {}), may: true }, '');
    iv.data = r; iv.view = r.reads ? ivAt() : 'reports';
    if (!r.reads && !r.reports.length) return appHead('Inventory') + '<div class="empty"><b>' + Hx('SayNothingToCountYet', "Nothing to count yet") + '</b>' + Hx('SayWhatYourListingsHaveInStockIsHereOnceYouConn249r', "What your {listings} have in stock is here once you connect your {PMS} in {}, or belong to {a space} its {connection} is shared with. A report somebody asks you for is here too.", '<a class="at" href="' + urlOf('pms') + '">' + esc(W('PMSImporter')) + '</a>') + '</div>';
    const tabs = !r.reads ? '' : '<span class="pfchips" role="group" data-ivviews aria-label="' + esc(W('InventoryViews')) + '">' + ivViews() + '</span>';
    const does = !r.may ? '' : '<span class="cnav">' + (r.homes.some(x => x.items.length) ? '<button type="button" class="btn small line" data-ivask>' + pic('InventoryReport', 'list-check') + ' ' + Hx('SayAskForAReport', "Ask for a report") + '</button>' : '') + '<button type="button" class="btn small" data-ivnew>' + icon('plus') + ' ' + Hx('SayNewItem', "New item") + '</button></span>';
    return appHead('Inventory', tabs + does) + '<div class="pf iv">' + (iv.view === 'items' ? ivItems() : iv.view === 'reports' ? ivReports() : ivListings()) + '</div>';
  };
  // the three views, each with how many it shows: the listings something is kept track of in, the items, the reports still to be sent
  const ivViews = () => { const counts = { listings: iv.data.homes.filter(x => x.items.length).length, items: ivTracked().length, reports: iv.data.reports.filter(x => !x.done).length }, first = menuChoices('InventoryViews')[0].key;
    return menuPairs('InventoryViews').map(([k, name]) => '<a data-keep class="pfchip' + (k === iv.view ? ' on" aria-current="page"' : '"') + ' href="' + esc(appOn('inventory', '', { view: k === first ? '' : k })) + '">' + name + ' <i>' + n(counts[k]) + '</i></a>').join(''); };
  // the items that are in at least one listing, each added up over them: { h, name, cover, homes, now, should, short }
  const ivTracked = () => { const by = new Map(iv.data.items.map(i => [i.h, { ...i, homes: 0, now: null, should: null, short: 0 }]));
    for (const x of iv.data.homes) for (const i of x.items) { const t = by.get(i.i); if (!t) continue; t.homes++; if (i.now !== null) t.now = (t.now || 0) + i.now; if (i.should !== null) t.should = (t.should || 0) + i.should; t.short += ivShort(i); }
    return [...by.values()].filter(t => t.homes); };
  const ivNum = v => Math.round(v * 100) / 100, ivShort = i => i.should !== null && i.now !== null && i.now < i.should ? ivNum(i.should - i.now) : 0, ivItem = h => iv.data.items.find(i => i.h === h) || { h, name: '@' + h, cover: '' }, ivHome = h => iv.data.homes.find(x => x.h === h);
  const ivIcon = i => '<span class="ivic" aria-hidden="true">' + coverIcon(i.cover, 'grid') + '</span>', ivSays = v => v === null ? '–' : n(v);
  const ivCounted = x => { const last = x.items.filter(i => i.at).sort((a, b) => String(b.at).localeCompare(String(a.at)))[0]; return last ? Tx('SayCountedBy6i2v', "counted {} by {}", pfDay(dayOf(new Date(last.at))), last.by || '') : ''; };

  /* ---------- by listing ---------- */
  function ivListings() {
    return '<div class="pfbarq"><div class="tfind pffind">' + icon('search') + '<input class="field" type="search" data-ivfind autocomplete="off" value="' + esc(iv.q) + '" aria-label="' + esc(Tx('SaySearchListingsAndItems', "Search {listings} and items")) + '" placeholder="' + esc(Tx('SaySearchListingsAndItems', "Search {listings} and items")) + '"></div><div class="fline pkbar" data-ivbar>' + ivBar() + '</div></div><div data-ivlist>' + ivRows() + '</div>';
  }
  const IVSTOCK = { short: x => x.items.some(ivShort), uncounted: x => x.items.some(i => i.now === null), none: x => !x.items.length };
  const ivStock = (x, k) => !k || IVSTOCK[k](x), ivFinds = x => { const hay = low([x.t, x.up, ...(x.with || []), ...x.items.map(i => ivItem(i.i).name)].join(' ')); return low(iv.q).split(/\s+/).filter(Boolean).every(w => hay.includes(w)); };
  const ivBar = () => { const all = iv.data.homes; return pfPill('data-ivstock', esc(W('InventoryStock')), menuPairs('InventoryStock', Object.fromEntries(['', ...Object.keys(IVSTOCK)].map(k => [k, all.filter(x => pkFit(x) && ivStock(x, k)).length]))), iv.stock) + pkBar(all.filter(x => ivStock(x, iv.stock)), ['genie', 'pms']); };
  function ivRows() {
    const all = iv.data.homes.filter(x => pkFit(x) && ivStock(x, iv.stock) && ivFinds(x)), has = all.filter(x => x.items.length), bare = all.filter(x => !x.items.length);
    if (!all.length) return '<p class="hint pad">' + Hx('SayNoListingFitsTheseFilters', "No {listing} fits these filters") + '</p>';
    return (has.length ? '<ul class="ivl">' + has.map(ivRow).join('') + '</ul>' : '<div class="empty"><b>' + Hx('SayNothingIsKeptTrackOfYet', "Nothing is kept track of yet") + '</b>' + (iv.data.may ? Hx('SayPressNewItemNameItSuchAsBathTowelsAndChooseT8dzt', "Press New item, name it, such as Bath towels, and choose the {listings} that have it. Then say how many there are, or ask somebody for a report.") : Hx('SayWhoeverRunsTheSpaceChoosesTheItemsToKeepTrac9y0h', "Whoever runs the {space} chooses the items to keep track of.")) + '</div>')
      + (bare.length ? '<h3 class="exh">' + esc(menuSay('InventoryStock', 'none')) + ' <small>' + n(bare.length) + '</small></h3><ul class="ivl">' + bare.map(ivRow).join('') + '</ul>' : '');
  }
  // one home in two lines at the most: its name, when it was counted, and its items, the short ones first
  function ivRow(x) {
    const items = [...x.items].sort((a, b) => (ivShort(b) > 0) - (ivShort(a) > 0) || ivItem(a.i).name.localeCompare(ivItem(b.i).name)), some = items.slice(0, 6);
    const says = [x.with ? Tx('SayWith1333', "with {}", x.with.join(', ')) : x.up, ivCounted(x), x.off ? Tx('SayGenieIsOff', "{Genie} is off") : ''].filter(Boolean).join(' · ');
    return '<li><button type="button" class="ivr" data-ivopen="' + esc(x.h) + '"><span class="ivt"><b>' + esc(x.t) + '</b>' + (says ? '<small>' + esc(says) + '</small>' : '') + '</span>'
      + '<span class="ivcs">' + some.map(i => '<span class="ivc' + (ivShort(i) ? ' short' : '') + '">' + esc(ivItem(i.i).name) + ' <b>' + ivSays(i.now) + (i.should !== null ? '/' + n(i.should) : '') + '</b></span>').join('') + (items.length > some.length ? '<span class="ivc more">+' + n(items.length - some.length) + '</span>' : '') + '</span></button></li>';
  }
  const ivDraw = () => { const put = (at, html) => { const box = document.querySelector(at); if (box) box.innerHTML = html(); }; put('[data-ivviews]', ivViews); put('[data-ivbar]', ivBar); put('[data-ivlist]', ivRows); };

  /* ---------- by item ---------- */
  function ivItems() {
    const all = ivTracked(); if (!all.length) return '<div class="empty"><b>' + Hx('SayNothingIsKeptTrackOfYet', "Nothing is kept track of yet") + '</b>' + (iv.data.may ? Hx('SayPressNewItemNameItSuchAsBathTowelsAndChooseT8dzt', "Press New item, name it, such as Bath towels, and choose the {listings} that have it. Then say how many there are, or ask somebody for a report.") : Hx('SayWhoeverRunsTheSpaceChoosesTheItemsToKeepTrac9y0h', "Whoever runs the {space} chooses the items to keep track of.")) + '</div>';
    return '<div class="ivtw"><table class="ivtab"><thead><tr>' + menuHeads('InventoryColumns', { listings: 'num', now: 'num', should: 'num', short: 'num' }) + '</tr></thead><tbody>' + all.map(t => '<tr>' + menuCells('InventoryColumns', { item: '<td><button type="button" class="ivname" data-ivitem="' + esc(t.h) + '">' + ivIcon(t) + '<b>' + esc(t.name) + '</b></button></td>',
      listings: '<td class="num">' + n(t.homes) + '</td>', now: '<td class="num">' + ivSays(t.now) + '</td>', should: '<td class="num">' + ivSays(t.should) + '</td>', short: '<td class="num' + (t.short ? ' short' : '') + '">' + (t.short ? n(ivNum(t.short)) : '–') + '</td>' }) + '</tr>').join('') + '</tbody></table></div>';
  }

  /* ---------- the reports ---------- */
  function ivReports() {
    const list = iv.data.reports; if (!list.length) return '<div class="empty"><b>' + Hx('SayNoReportWasAskedForYet', "No report was asked for yet") + '</b>' + Hx('SayAskSomebodyToCountWhatAListingHasTheyGetATas0bl4', "Ask somebody to count what {a listing} has. They get {a task} for it, and what they count is what stands here.") + '</div>';
    const row = x => '<li class="ivrep' + (x.done ? ' ivsent' : '') + '"><button type="button" class="ivr" data-ivtask="' + esc(x.task) + '"><span class="ivt"><b>' + esc(x.t) + '</b><small>'
        + esc([x.people.map(u => u.name || u.handle).join(', '), x.sent ? Tx('SaySent33yp', "sent {}", tmStamp(x.sent.at)) : x.done ? W(x.state) : x.due ? Tx('SayDue7pum', "due {}", dueLabel(x.due)) : W(x.state), x.author && x.author.handle && low(x.author.handle) !== low(ME.handle) ? Tx('SayAskedBy2dox', "asked by {}", x.author.name || x.author.handle) : ''].filter(Boolean).join(' · ')) + '</small></span>'
        + (x.sent ? '<span class="ivcs">' + x.sent.counts.slice(0, 6).map(c => '<span class="ivc">' + esc(c.name) + ' <b>' + ivSays(c.n) + '</b></span>').join('') + (x.sent.counts.length > 6 ? '<span class="ivc more">+' + n(x.sent.counts.length - 6) + '</span>' : '') + '</span>' : '') + '</button>'
        + (x.can && !x.done && x.mine ? '<button type="button" class="btn small" data-ivcount="' + esc(x.task) + '">' + Hx('SayCount', "Count") + '</button>' : '') + '</li>';
    const open = list.filter(x => !x.done).sort((a, b) => !!b.mine - !!a.mine || (a.due || '9').localeCompare(b.due || '9')), done = list.filter(x => x.done);
    return (open.length ? '<h3 class="exh">' + Hx('SayStillToBeCounted', "Still to be counted") + ' <small>' + n(open.length) + '</small></h3><ul class="ivl">' + open.map(row).join('') + '</ul>' : '') + (done.length ? '<h3 class="exh">' + Hx('SayCounted', "Counted") + ' <small>' + n(done.length) + '</small></h3><ul class="ivl">' + done.map(row).join('') + '</ul>' : '');
  }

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
  function ivOpen(h) {
    const x = ivHome(h); if (!x) return;
    const left = iv.data.items.filter(i => !x.items.some(o => o.i === i.h));
    const d = dialog(x.t, pic('Inventory'), '<div class="ivwin" data-ivwin="' + esc(h) + '"><p class="ivhead"><span>' + esc(menuSay('InventoryColumns', 'now')) + '</span><span>' + esc(menuSay('InventoryColumns', 'should')) + '</span></p><div data-ivlines>' + ivLines(x) + '</div>'
      + (x.may ? '<div class="ivadd"><input class="field" type="text" list="ivknown" maxlength="60" autocomplete="off" data-ivaddname placeholder="' + esc(Tx('SayAddAnItemSuchAsBathTowels0zxi', "Add an item, such as Bath towels")) + '" aria-label="' + esc(Tx('SayAddAnItemSuchAsBathTowels0zxi', "Add an item, such as Bath towels")) + '"><datalist id="ivknown">' + left.map(i => '<option value="' + esc(i.name) + '">').join('') + '</datalist>'
        + '<input class="field ivq" type="text" inputmode="decimal" maxlength="9" autocomplete="off" data-ivaddshould placeholder="' + esc(menuSay('InventoryColumns', 'should')) + '" aria-label="' + esc(menuSay('InventoryColumns', 'should')) + '"><button type="button" class="btn small" data-ivadd>' + Hx('SayAdd', "Add") + '</button></div>' : '') + '<p class="err" role="alert" hidden></p>'
      + '<div class="dlgbtns">' + (x.may && x.items.length ? '<button type="button" class="btn line" data-ivask="' + esc(h) + '">' + Hx('SayAskForAReport', "Ask for a report") + '</button>' : '') + '<button type="button" class="btn" data-close>' + Hx('SayDone', "Done") + '</button></div></div>');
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
  async function ivSave(el) {
    const box = el.closest('[data-ivwin]'), row = el.closest('[data-ivn]'), x = ivHome(box.dataset.ivwin), i = x && x.items.find(o => o.i === row.dataset.ivn), what = el.dataset.ivset, typed = el.value.trim(); if (!i) return;
    clearTimeout(iv.soon.get(el)); el.classList.remove('bad'); el.classList.add('saving'); ivTell(box, '');
    const r = await ivPost({ do: 'set', listing: x.h, item: i.i, what, value: typed }); el.classList.remove('saving');
    if (!r.ok) { el.classList.add('bad'); return ivTell(box, r.error); }
    i[what] = typed === '' ? null : Number(typed.replace(/[\s,]/g, '')); if (what === 'now') { i.at = i.now === null ? undefined : new Date().toISOString(); i.by = ME.name || ME.handle; const s = row.querySelector('small'); if (s) s.textContent = i.at ? Tx('SayCountedBy6i2v', "counted {} by {}", pfDay(pfToday()), i.by) : Tx('SayNotCountedYet045f', "not counted yet"); }
    row.classList.toggle('short', !!ivShort(i)); el.classList.add('saved'); setTimeout(() => el.classList.remove('saved'), 1200);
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
    if (!(await sure(Tx('SayTakeOutOf6zo0', "Take {} out of {}?", it.name, x.t), Tx('SayTakeOff', "Take off"), Tx('SayItIsNoLongerCountedThereWhatWasCountedSoFarS1ral', "It is no longer counted there. What was counted so far stays on the {ledger}.")))) return;
    const r = await ivPost({ do: 'untrack', item, listings: [x.h], confirmed: true }); if (!r.ok) return ivTell(box, r.error);
    x.items = x.items.filter(i => i.i !== item); box.querySelector('[data-ivlines]').innerHTML = ivLines(x);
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
    const d = dialog(it ? Tx('SayAddToListings49jz', "Add {} to {listings}", it.name) : Tx('SayNewItem', "New item"), it ? ivIcon(it) : pic('Inventory'), (it ? '' : fl('ivname', Tx('SayWhatIsIt3cgm', "What is it?"), '<input class="field" id="ivname" maxlength="60" autocomplete="off" autofocus placeholder="' + esc(Tx('SayBathTowels', "Bath towels")) + '">', Hx('SayItBecomesAnEntityWithAPageOfItsOwnItsNameIsO7rnb', "It becomes {an entity} with a page of its own. Its name is open to everyone, its numbers only to whoever reads the {listing}.")))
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
    const d = dialog(Tx('SayAskForAReport', "Ask for a report"), pic('InventoryReport', 'list-check'), '<div class="ivtwo">' + fl('ivwho', Tx('SayWhoCounts8oqr', "Who counts?"), '<select class="field" id="ivwho">' + '<option value="">' + Hx('SayChooseOne', "Choose one") + '</option>' + [...folk].sort((a, b) => (low(a.handle) === me) - (low(b.handle) === me)).map(u => '<option value="' + esc(u.handle) + '">' + esc(low(u.handle) === me ? Tx('SayYou1wlv', "{} (you)", u.name) : u.name) + '</option>').join('') + '</select>')
      + fl('ivdue', Tx('SayByWhen5jqq', "By when?"), '<input class="field" type="date" id="ivdue" min="' + pfToday() + '">') + '</div>' + fl('ivnote', Tx('SayAnythingTheyShouldKnow0521', "Anything they should know?"), '<textarea class="field" id="ivnote" rows="2" maxlength="1000"></textarea>') + ivPickHTML(homes, h ? [h] : [], Hx('SayWhichListings48dm', "Which {listings}?")) + '<p class="hint">' + Hx('SayTheyGetATaskForEachListingWhatTheyCountIsWha3psz', "They get {a task} for each {listing}. What they count is what stands here from then on.") + '</p>' + dlgEnd(Tx('SayAsk', "Ask")));
    dlgApp('Inventory'); const chosen = ivPick(d, homes), form = d.querySelector('form');
    form.addEventListener('submit', async e => {
      e.preventDefault(); const go$ = form.querySelector('button[type=submit]'); go$.disabled = true; sayIn(form, '');
      const r = await ivPost({ do: 'ask', who: $('ivwho').value, due: $('ivdue').value, note: $('ivnote').value, listings: chosen() }); go$.disabled = false; if (!r.ok) return sayIn(form, r.error);
      d.close(); toast([r.made === 1 ? Tx('SayAskedFor1Report7zbq', "Asked for 1 report") : r.made ? Tx('SayAskedForReports7o56', "Asked for {} reports", n(r.made)) : '', r.had === 1 ? Tx('Say1WasAskedOfThemAlready2hmt', "1 was asked of them already") : r.had ? Tx('SayWereAskedOfThemAlready3lse', "{} were asked of them already", n(r.had)) : '', r.why || ''].filter(Boolean).join('. '), appOn('inventory', '', { view: 'reports' }), menuSay('InventoryViews', 'reports')); render();
    });
  }
  // One item, in a window: where it is, and what is done with it everywhere
  function ivOne(h) {
    const it = ivItem(h), homes = iv.data.homes.filter(x => x.items.some(i => i.i === h)), may = homes.some(x => x.may);
    dialog(it.name, ivIcon(it), '<div class="ivwin"><ul class="ivwhere">' + homes.map(x => { const i = x.items.find(o => o.i === h); return '<li><button type="button" class="pflink" data-ivopen="' + esc(x.h) + '">' + esc(x.t) + '</button><b class="' + (ivShort(i) ? 'short' : '') + '">' + ivSays(i.now) + (i.should !== null ? '/' + n(i.should) : '') + '</b></li>'; }).join('') + '</ul>'
      + '<div class="dlgbtns">' + (may ? '<button type="button" class="btn line" data-ivgone="' + esc(h) + '">' + Hx('SayStopCountingIt', "Stop counting it") + '</button><button type="button" class="btn line" data-ivname="' + esc(h) + '">' + Hx('SayNameAndPicture', "Name and picture") + '</button>' + (homes.length < iv.data.homes.filter(x => x.may).length ? '<button type="button" class="btn" data-ivmore="' + esc(h) + '">' + Hx('SayAddToListings', "Add to {listings}") + '</button>' : '') : '<button type="button" class="btn" data-close>' + Hx('SayDone', "Done") + '</button>') + '</div></div>');
    dlgApp('Inventory');
  }

  /* ---------- the report itself ---------- */
  let ivCount = async task => {
    const r = await get('/api/inventory?report=' + encodeURIComponent(task)).catch(e => ({ ok: false, error: e.message })); if (!r || !r.ok) return toast((r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"));
    const d = dialog(Tx('SayCount2k2i', "Count: {}", r.t), pic('InventoryReport', 'list-check'), (r.street ? '<p class="dim">' + esc(r.street) + '</p>' : '') + (r.items.length ? '' : '<p>' + Hx('SayNothingIsKeptTrackOfHereAnyMore7xbm', "Nothing is kept track of here any more.") + '</p>') + '<ul class="ivns ivform">' + r.items.map((i, k) => '<li class="ivn">' + ivIcon(i) + '<label class="ivnt" for="ivr' + k + '"><b>' + esc(i.name) + '</b><small>' + esc([i.should !== null ? Tx('SayShouldBe3os3', "should be {}", n(i.should)) : '', i.now !== null ? Tx('SayLastTime0cw3', "last time {}", n(i.now)) : ''].filter(Boolean).join(' · ')) + '</small></label>'
      + '<span class="ivnow"><button type="button" class="ivstep" data-ivrstep="-1" aria-label="' + esc(Tx('SayOneFewer8w0b', "One fewer {}", i.name)) + '">−</button><input class="field" id="ivr' + k + '" type="text" inputmode="decimal" autocomplete="off" maxlength="9" data-ivr="' + esc(i.h) + '" placeholder="–"><button type="button" class="ivstep" data-ivrstep="1" aria-label="' + esc(Tx('SayOneMore60db', "One more {}", i.name)) + '">+</button></span></li>').join('') + '</ul>'
      + fl('ivrnote', Tx('SayAnythingToAdd4lxm', "Anything to add?"), '<textarea class="field" id="ivrnote" rows="2" maxlength="1000"></textarea>', Hx('SayAnItemYouLeaveEmptyStaysAsItWas8ipo', "An item you leave empty stays as it was.")) + dlgEnd(Tx('SaySendTheReport', "Send the report")));
    dlgApp('Inventory'); const form = d.querySelector('form'); if (!r.items.length || !r.can) form.querySelector('button[type=submit]').disabled = true;
    d.querySelector('.ivform').addEventListener('click', e => { const b = e.target.closest('[data-ivrstep]'); if (!b) return; const el = b.parentElement.querySelector('input'); el.value = String(Math.max(0, ivNum((Number(el.value.replace(/[\s,]/g, '')) || 0) + Number(b.dataset.ivrstep)))); d.dataset.dirty = '1'; });
    form.addEventListener('submit', async e => {
      e.preventDefault(); const go$ = form.querySelector('button[type=submit]'); go$.disabled = true; sayIn(form, '');
      const counts = Object.fromEntries([...form.querySelectorAll('[data-ivr]')].filter(b => b.value.trim()).map(b => [b.dataset.ivr, b.value])), done = await ivPost({ do: 'report', task: r.task, counts, note: $('ivrnote').value }); go$.disabled = false; if (!done.ok) return sayIn(form, done.error);
      d.close(); toast(Tx('SayTheReportOfIsSent7y6k', "The report of {} is sent", r.t), '/' + done.hashtag, Tx('SayOpenIt', "Open it")); if (tk.open) await taskAfter(); else render();
    });
  };
  ivCount = windowOnce(ivCount);
  // whether a task asks for a report: then its window has the button that opens the form
  const ivIsReport = t => { const h = H('InventoryReport'); return new RegExp('(^|\\s)@' + rxSafe(h) + '(?![A-Za-z0-9_])', 'im').test(String(t.text || '')); };
  const ivInTask = t => ivIsReport(t) && t.on && !taskClosed(t) ? '<p class="ivtask"><button type="button" class="btn" data-ivcount="' + esc(t.hashtag) + '">' + pic('InventoryReport', 'list-check') + ' ' + Hx('SayCountNow', "Count now") + '</button></p>' : '';

  document.addEventListener('input', e => { if (e.target.matches && e.target.matches('[data-ivfind]')) { iv.q = e.target.value; const list = document.querySelector('[data-ivlist]'); if (list) list.innerHTML = ivRows(); } });
  document.addEventListener('change', e => { const t = e.target; if (!t.closest || !t.closest('[data-ivbar]')) return; if (t.dataset.ivstock !== undefined) iv.stock = t.value; else if (t.dataset.pk) pk[t.dataset.pk] = t.value; else return; ivDraw(); });
  document.addEventListener('click', async e => {
    if (!e.target.closest) return; const at = k => e.target.closest('[data-iv' + k + ']');
    if (at('open')) return ivOpen(at('open').dataset.ivopen); if (at('item')) return ivOne(at('item').dataset.ivitem);
    if (at('new')) return ivNew(); if (at('more')) return ivNew(at('more').dataset.ivmore); if (at('ask')) return ivAsk(at('ask').dataset.ivask); if (at('count')) return ivCount(at('count').dataset.ivcount); if (at('task')) return taskOver(at('task').dataset.ivtask);
    if (at('name')) return act('editEntity', { k: 'entity', entity: at('name').dataset.ivname, own: true });
    if (at('gone')) { const h = at('gone').dataset.ivgone; if (!(await sure(Tx('SayStopCountingEverywhere3j17', "Stop counting {} everywhere?", ivItem(h).name), Tx('SayStopCounting', "Stop counting"), Tx('SayItIsTakenOutOfEveryListingWhatWasCountedSoFa4sv0', "It is taken out of every {listing}. What was counted so far stays on the {ledger}.")))) return;
      const r = await ivPost({ do: 'untrack', item: h, every: true, confirmed: true }); if (!r.ok) return toast(r.error); $('dlg').close(); render(); }
  });
