  /* Inventory (apps/7929284.js), a tab of Reports: what every listing has in stock. Three views, the entities under @InventoryViews. Listings: a line for each home, with what it has; a press
     opens it, where every number is changed in its place and saved as it is left, and items are put in and taken out. Items: a line for each, added up over the listings it is in. Checks: the
     ones that were asked for, and every one that was made, with what was counted. Whoever looks after a home checks it with the form at the top (data-ivcheck), once an administrator has set what
     should be there, and needs to read no listing for it; a link with ?p=<nickname> opens that form with the home picked. A check that was asked for is made in the window of its task, too (data-ivcount). */
  const iv = { data: null, view: 'listings', q: '', stock: '', soon: new Map() };
  const ivAt = () => { const at = (new URLSearchParams(location.search).get('view') || '').toLowerCase(), all = menuChoices('InventoryViews'); return (all.find(e => e.key === at) || all[0] || { key: 'listings' }).key; };
  views.inventory = async () => {      // (as an administrator sees it, and as whoever only checks: then the checks alone)
    document.title = W('Inventory') + ' | ' + SITE.name;
    if (!ME) return signInFirst();
    pk.arb = ''; const r = await get('/api/inventory');      // (the filters every list of listings shares, but for the one of Arbitrage)
    if (!r || !r.ok || !r.ready || r.loading) return pfNot('Inventory', 'inventory', { ...(r || {}), may: true }, '');
    iv.data = r; iv.view = r.reads ? ivAt() : 'checks'; ck.asks = r.form || null;
    if (!r.reads && !r.sets && !r.reports.length) return appHead('Inventory') + '<div class="empty"><b>' + Hx('SayNothingToCountYet', "Nothing to count yet") + '</b>' + Hx('SayAnAdministratorSaysFirstWhatEachHomeShouldHa4xch', "{An administrator} says first what each home should have. Then you check here whether it is there.") + '</div>';
    const p = new URLSearchParams(location.search).get('p') || ''; if (p && ck.named !== p) Object.assign(ck, { named: p, home: await homeNamed(false, 'inventory'), items: null, open: true }); if (ck.open && r.sets) ready = () => ckOpen();
    const tabs = !r.reads ? '' : '<span class="pfchips" role="group" data-ivviews aria-label="' + esc(W('InventoryViews')) + '">' + ivViews() + '</span>';
    const does = (r.may ? (r.homes.some(x => x.items.length) ? '<button type="button" class="btn small line" data-ivask>' + Hx('SayAskForACheck', "Ask for a check") + '</button>' : '') + '<button type="button" class="btn small line" data-ivnew>' + icon('plus') + ' ' + Hx('SayNewItem', "New item") + '</button>' : '') + (r.sets ? '<button type="button" class="btn small" data-ivcheck>' + pic('InventoryReport', 'list-check') + ' ' + Hx('SayCheckInventory', "Check {inventory}") + '</button>' : '');
    return appHead('Inventory', tabs + (does ? '<span class="cnav ivdoes">' + does + '</span>' : '')) + '<div class="pf iv ex"><div class="exbox" id="ckbox" hidden></div>' + (iv.view === 'items' ? ivItems() : iv.view === 'checks' ? ivChecks() : ivListings()) + '</div>';
  };
  // the three views, each with how many it shows: the listings something is kept track of in, the items, the checks
  const ivViews = () => { const counts = { listings: iv.data.homes.filter(x => x.items.length).length, items: ivTracked().length, checks: iv.data.reports.length }, first = menuChoices('InventoryViews')[0].key;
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
    return (has.length ? '<ul class="ivl">' + has.map(ivRow).join('') + '</ul>' : '<div class="empty"><b>' + Hx('SayNothingIsKeptTrackOfYet', "Nothing is kept track of yet") + '</b>' + (iv.data.may ? Hx('SayPressNewItemNameItSuchAsBathTowelsAndChooseT3czo', "Press New item, name it, such as Bath towels, and choose the {listings} that have it. Then say how many there are, or ask somebody to check.") : Hx('SayWhoeverRunsTheSpaceChoosesTheItemsToKeepTrac9y0h', "Whoever runs the {space} chooses the items to keep track of.")) + '</div>')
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
    const all = ivTracked(); if (!all.length) return '<div class="empty"><b>' + Hx('SayNothingIsKeptTrackOfYet', "Nothing is kept track of yet") + '</b>' + (iv.data.may ? Hx('SayPressNewItemNameItSuchAsBathTowelsAndChooseT3czo', "Press New item, name it, such as Bath towels, and choose the {listings} that have it. Then say how many there are, or ask somebody to check.") : Hx('SayWhoeverRunsTheSpaceChoosesTheItemsToKeepTrac9y0h', "Whoever runs the {space} chooses the items to keep track of.")) + '</div>';
    return '<div class="ivtw"><table class="ivtab"><thead><tr>' + menuHeads('InventoryColumns', { listings: 'num', now: 'num', should: 'num', short: 'num' }) + '</tr></thead><tbody>' + all.map(t => '<tr>' + menuCells('InventoryColumns', { item: '<td><button type="button" class="ivname" data-ivitem="' + esc(t.h) + '">' + ivIcon(t) + '<b>' + esc(t.name) + '</b></button></td>',
      listings: '<td class="num">' + n(t.homes) + '</td>', now: '<td class="num">' + ivSays(t.now) + '</td>', should: '<td class="num">' + ivSays(t.should) + '</td>', short: '<td class="num' + (t.short ? ' short' : '') + '">' + (t.short ? n(ivNum(t.short)) : '–') + '</td>' }) + '</tr>').join('') + '</tbody></table></div>';
  }

  /* ---------- the checks ---------- */
  function ivChecks() {
    const list = iv.data.reports; if (!list.length) return '<div class="empty"><b>' + Hx('SayNoCheckYet', "No check yet") + '</b>' + (iv.data.may && !iv.data.sets ? Hx('SaySayFirstWhatEachListingShouldHaveWithNewItem479f', "Say first what each {listing} should have, with New item. Then whoever looks after it can check it.") : Hx('SayPressCheckInventoryChooseTheHomeAndSayHowMan5hnb', "Press Check {inventory}, choose the home, and say how many there are. The numbers stand here from then on.")) + '</div>';
    const says = x => [x.sent ? x.sent.by && (x.sent.by.name || x.sent.by.handle) : (x.people || []).map(u => u.name || u.handle).join(', '), x.sent ? tmStamp(x.sent.at) : x.done ? W(x.state) : x.due ? Tx('SayDue7pum', "due {}", dueLabel(x.due)) : W(x.state), x.author && x.author.handle && low(x.author.handle) !== low(ME.handle) ? Tx('SayAskedBy2dox', "asked by {}", x.author.name || x.author.handle) : ''].filter(Boolean).join(' · ');
    const row = x => { const inside = '<span class="ivt"><b>' + esc(x.t) + '</b><small>' + esc(says(x)) + '</small></span>' + (x.sent ? '<span class="ivcs">' + x.sent.counts.slice(0, 6).map(c => '<span class="ivc">' + esc(c.name) + ' <b>' + ivSays(c.n) + '</b></span>').join('') + (x.sent.counts.length > 6 ? '<span class="ivc more">+' + n(x.sent.counts.length - 6) + '</span>' : '') + '</span>' : '');
      return '<li class="ivrep' + (x.done ? ' ivsent' : '') + '">' + (x.task ? '<button type="button" class="ivr" data-ivtask="' + esc(x.task) + '">' + inside + '</button>' : '<a class="ivr" href="/' + esc(x.hashtag) + '">' + inside + '</a>') + (x.can && !x.done && x.mine ? '<button type="button" class="btn small" data-ivcount="' + esc(x.task) + '">' + Hx('SayCheckIt', "Check it") + '</button>' : '') + '</li>'; };
    const open = list.filter(x => !x.done).sort((a, b) => !!b.mine - !!a.mine || (a.due || '9').localeCompare(b.due || '9')), done = list.filter(x => x.done);
    return (open.length ? '<h3 class="exh">' + Hx('SayStillToBeChecked', "Still to be checked") + ' <small>' + n(open.length) + '</small></h3><ul class="ivl">' + open.map(row).join('') + '</ul>' : '') + (done.length ? (open.length ? '<h3 class="exh">' + Hx('SayChecked', "Checked") + ' <small>' + n(done.length) + '</small></h3>' : '') + '<ul class="ivl">' + done.map(row).join('') + '</ul>' : '');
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
      + '<div class="dlgbtns">' + (x.may && x.items.length ? '<button type="button" class="btn line" data-ivask="' + esc(h) + '">' + Hx('SayAskForACheck', "Ask for a check") + '</button>' : '') + (x.check && x.items.length ? '<button type="button" class="btn line" data-ivcheck="' + esc(h) + '">' + Hx('SayCheckIt', "Check it") + '</button>' : '') + '<button type="button" class="btn" data-close>' + Hx('SayDone', "Done") + '</button></div></div>');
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
    if (!(await sure(Tx('SayTakeOutOf6zo0', "Take {} out of {}?", it.name, x.t), Tx('SayTakeOff', "Take off"), Tx('SayItIsNoLongerCountedThereWhatWasCountedSoFarS8yts', "It is no longer counted there. What was counted so far stays on {Mench}.")))) return;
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
    const d = dialog(Tx('SayAskForACheck', "Ask for a check"), pic('InventoryReport', 'list-check'), '<div class="ivtwo">' + fl('ivwho', Tx('SayWhoCounts8oqr', "Who counts?"), '<select class="field" id="ivwho">' + '<option value="">' + Hx('SayChooseOne', "Choose one") + '</option>' + [...folk].sort((a, b) => (low(a.handle) === me) - (low(b.handle) === me)).map(u => '<option value="' + esc(u.handle) + '">' + esc(low(u.handle) === me ? Tx('SayYou1wlv', "{} (you)", u.name) : u.name) + '</option>').join('') + '</select>')
      + fl('ivdue', Tx('SayByWhen5jqq', "By when?"), '<input class="field" type="date" id="ivdue" min="' + pfToday() + '">') + '</div>' + fl('ivnote', Tx('SayAnythingTheyShouldKnow0521', "Anything they should know?"), '<textarea class="field" id="ivnote" rows="2" maxlength="1000"></textarea>') + ivPickHTML(homes, h ? [h] : [], Hx('SayWhichListings48dm', "Which {listings}?")) + '<p class="hint">' + Hx('SayTheyGetATaskForEachListingWhatTheyCountIsWha3psz', "They get {a task} for each {listing}. What they count is what stands here from then on.") + '</p>' + dlgEnd(Tx('SayAsk', "Ask")));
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

  /* ---------- a check ---------- */
  // A line for each item of a home, with how many there should be, how many there were, and a box to count in: in the form of the page and in the window of a task alike
  const ckLines = items => '<ul class="ivns ivform">' + items.map((i, k) => '<li class="ivn">' + ivIcon(i) + '<label class="ivnt" for="ivr' + k + '"><b>' + esc(i.name) + '</b><small>' + esc([i.should !== null ? Tx('SayShouldBe3os3', "should be {}", n(i.should)) : '', i.now !== null ? Tx('SayLastTime0cw3', "last time {}", n(i.now)) : ''].filter(Boolean).join(' · ')) + '</small></label>'
    + '<span class="ivnow"><button type="button" class="ivstep" data-ivrstep="-1" aria-label="' + esc(Tx('SayOneFewer8w0b', "One fewer {}", i.name)) + '">−</button><input class="field" id="ivr' + k + '" type="text" inputmode="decimal" autocomplete="off" maxlength="9" data-ivr="' + esc(i.h) + '" placeholder="–"><button type="button" class="ivstep" data-ivrstep="1" aria-label="' + esc(Tx('SayOneMore60db', "One more {}", i.name)) + '">+</button></span></li>').join('') + '</ul>';
  // above them: every box is given the number that should be there, or that was there last time, and only what differs is left to change
  const ckAll = items => (items.some(i => i.should !== null || i.now !== null) ? '<button type="button" class="btn small line" data-ivrall>' + icon('check') + ' ' + Hx('SayEverythingIsThere', "Everything is there") + '</button>' : '');
  const ckCounts = form => Object.fromEntries([...form.querySelectorAll('[data-ivr]')].filter(b => b.value.trim()).map(b => [b.dataset.ivr, b.value]));
  /* The form at the top of the page: which home, and what is there. It asks in the words of the tree of intents it is on Mench (forms.js), where the reader may read it */
  const ck = { home: null, items: null, open: false, named: '', note: '', asks: null, bad: '', busy: false }, ckAsk = (part, own) => { const q = ((ck.asks || [])[0] || {})[part]; return q ? esc(q.t) : own; }, ckHint = (part, own) => { const q = ((ck.asks || [])[0] || {})[part]; return q ? (q.about ? sapText(q.about) : '') : own; };
  function ckOpen(home) { const box = $('ckbox'); if (!box) return; if (home) Object.assign(ck, { home, items: null }); ck.open = true; box.hidden = false; box.innerHTML = ckForm(); if (ck.home && !ck.items) ckLoad(); if (!ck.home) { const q = box.querySelector('[data-homeq]'); if (q && !('ontouchstart' in window)) q.focus(); } box.scrollIntoView({ block: 'nearest' }); }
  function ckClose() { Object.assign(ck, { open: false, home: null, items: null, note: '', bad: '' }); const box = $('ckbox'); if (box) { box.hidden = true; box.innerHTML = ''; } }
  function ckForm() {
    return '<form class="exform" id="ckform" novalidate>' + homeField('iv', { home: ck.home, of: 'inventory', name: ckAsk('home', Hx('SayWhichHomeDoYouCheck69la', "Which home do you check?")), hint: ckHint('home', Hx('SayThoseForWhichAnAdministratorHasSaidWhatShoul7puf', "Those for which {an administrator} has said what should be there")), none: Hx('SayNothingIsSetForAnyListingOfYoursYetAnAdminis6wet', "Nothing is set for any {listing} of yours yet. {An administrator} says first what should be there") }) + '<div id="ckitems">' + ckItems() + '</div></form>';
  }
  const ckItems = () => !ck.home ? '' : ck.bad ? '<p class="exsay bad">' + esc(ck.bad) + '</p>' : !ck.items ? '<p class="hint">' + Hx('SayLookingUpWhatShouldBeThere3e40', "Looking up what should be there…") + '</p>' : '<div class="exf ckhead"><span>' + ckAsk('counts', Hx('SayHowManyOfEachAreThere9cb3', "How many of each are there?")) + '</span>' + ckAll(ck.items) + '</div>' + ckLines(ck.items)
    + '<label class="exf"><span>' + ckAsk('note', Hx('SayAnythingToAdd4lxm', "Anything to add?")) + '</span><textarea class="field" id="cknote" rows="2" maxlength="1000">' + esc(ck.note) + '</textarea><small>' + Hx('SayAnItemYouLeaveEmptyStaysAsItWas8ipo', "An item you leave empty stays as it was.") + '</small></label><p class="exsay" id="cksay" role="status" hidden></p>'
    + '<div class="exgo"><button class="btn" type="submit" id="ckgo">' + icon('check') + ' ' + Hx('SaySendThisCheck', "Send this check") + '</button><button class="btn line" type="button" data-ckclose>' + Hx('SayCancel', "Cancel") + '</button></div>';
  async function ckLoad() { const home = ck.home, r = await get('/api/inventory?home=' + encodeURIComponent(home.h)).catch(() => null); if (ck.home !== home) return; ck.items = r && r.ok ? r.items : null; ck.bad = r && r.ok ? '' : (r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"); const at = $('ckitems'); if (at) at.innerHTML = ckItems(); }
  const ckSay = (text, bad) => { const s = $('cksay'); if (s) { s.hidden = !text; s.className = 'exsay' + (bad ? ' bad' : ''); s.textContent = text || ''; } };
  async function ckSend(form) {
    if (ck.busy || !ck.items) return; const counts = ckCounts(form); if (!Object.keys(counts).length) return ckSay(Tx('SayCountAtLeastOneItem', "Count at least one item"), true);
    ck.busy = true; $('ckgo').disabled = true; ckSay(''); const home = ck.home, done = await ivPost({ do: 'check', home: home.h, counts, note: ck.note }); ck.busy = false; if ($('ckgo')) $('ckgo').disabled = false; if (!done.ok) return ckSay(done.error, true);
    toast(ckSaid(home.t, done), '/' + done.hashtag, Tx('SayOpenIt', "Open it")); ckClose(); if (location.search.includes('p=')) history.replaceState(null, '', appOn('inventory')); render();
  }
  const ckSaid = (t, done) => !done.short ? Tx('SayTheCheckOfIsSent9f96', "The check of {} is sent", t) : done.short === 1 ? Tx('SayTheCheckOfIsSent1ItemIsShort7rid', "The check of {} is sent: 1 item is short", t) : Tx('SayTheCheckOfIsSentItemsAreShort7mu6', "The check of {} is sent: {} items are short", t, n(done.short));
  document.addEventListener('homepicked', e => { if (e.target.dataset.homepick !== 'iv') return; Object.assign(ck, { home: e.detail, items: null, bad: '' }); const at = $('ckitems'); if (at) at.innerHTML = ckItems(); if (ck.home) ckLoad(); });
  document.addEventListener('input', e => { if (e.target.id === 'cknote') ck.note = e.target.value; });
  document.addEventListener('submit', e => { if (e.target.id === 'ckform') { e.preventDefault(); ckSend(e.target); } });
  document.addEventListener('click', e => {
    if (!e.target.closest) return; const step = e.target.closest('[data-ivrstep]'), all = e.target.closest('[data-ivrall]'), go = e.target.closest('[data-ivcheck]'), form = (step || all) && e.target.closest('form'), dirty = () => { const d = form.closest('dialog'); if (d) d.dataset.dirty = '1'; };
    if (step) { const el = step.parentElement.querySelector('input'); el.value = String(Math.max(0, ivNum((Number(el.value.replace(/[\s,]/g, '')) || 0) + Number(step.dataset.ivrstep)))); return dirty(); }
    if (all) { const by = new Map((form.id === 'ckform' ? ck.items : form.ivItems).map(i => [i.h, i.should ?? i.now])); for (const b of form.querySelectorAll('[data-ivr]')) if (by.get(b.dataset.ivr) !== null) b.value = String(by.get(b.dataset.ivr)); return dirty(); }
    if (e.target.closest('[data-ckclose]')) return ckClose(); if (!go) return; const h = go.dataset.ivcheck; if (!h) return ck.open && $('ckbox') && !$('ckbox').hidden ? ckClose() : ckOpen();
    const x = ivHome(h); $('dlg').close(); ckOpen({ h: x.h, t: x.t });
  });

  // The one a task asks for, in a window over it
  let ivCount = async task => {
    const r = await get('/api/inventory?report=' + encodeURIComponent(task)).catch(e => ({ ok: false, error: e.message })); if (!r || !r.ok) return toast((r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"));
    const d = dialog(Tx('SayCheck7nk3', "Check: {}", r.t), pic('InventoryReport', 'list-check'), (r.street ? '<p class="dim">' + esc(r.street) + '</p>' : '') + (r.items.length ? '<p>' + ckAll(r.items) + '</p>' : '<p>' + Hx('SayNothingIsKeptTrackOfHereAnyMore7xbm', "Nothing is kept track of here any more.") + '</p>') + ckLines(r.items)
      + fl('ivrnote', Tx('SayAnythingToAdd4lxm', "Anything to add?"), '<textarea class="field" id="ivrnote" rows="2" maxlength="1000"></textarea>', Hx('SayAnItemYouLeaveEmptyStaysAsItWas8ipo', "An item you leave empty stays as it was.")) + dlgEnd(Tx('SaySendThisCheck', "Send this check")));
    dlgApp('Inventory'); const form = d.querySelector('form'); form.ivItems = r.items; if (!r.items.length || !r.can) form.querySelector('button[type=submit]').disabled = true;
    form.addEventListener('submit', async e => {
      e.preventDefault(); const go$ = form.querySelector('button[type=submit]'); go$.disabled = true; sayIn(form, '');
      const done = await ivPost({ do: 'report', task: r.task, counts: ckCounts(form), note: $('ivrnote').value }); go$.disabled = false; if (!done.ok) return sayIn(form, done.error);
      d.close(); toast(ckSaid(r.t, done), '/' + done.hashtag, Tx('SayOpenIt', "Open it")); if ($('tdlg') && $('tdlg').open) await late('taskAfter'); else render();
    });
  };
  ivCount = windowOnce(ivCount);

  document.addEventListener('input', e => { if (e.target.matches && e.target.matches('[data-ivfind]')) { iv.q = e.target.value; const list = document.querySelector('[data-ivlist]'); if (list) list.innerHTML = ivRows(); } });
  document.addEventListener('change', e => { const t = e.target; if (!t.closest || !t.closest('[data-ivbar]')) return; if (t.dataset.ivstock !== undefined) iv.stock = t.value; else if (t.dataset.pk) pk[t.dataset.pk] = t.value; else return; ivDraw(); });
  document.addEventListener('click', async e => {
    if (!e.target.closest) return; const at = k => e.target.closest('[data-iv' + k + ']');
    if (at('open')) return ivOpen(at('open').dataset.ivopen); if (at('item')) return ivOne(at('item').dataset.ivitem);
    if (at('new')) return ivNew(); if (at('more')) return ivNew(at('more').dataset.ivmore); if (at('ask')) return ivAsk(at('ask').dataset.ivask); if (at('count')) return ivCount(at('count').dataset.ivcount); if (at('task')) return late('taskOver', at('task').dataset.ivtask);
    if (at('name')) return act('editEntity', { k: 'entity', entity: at('name').dataset.ivname, own: true });
    if (at('gone')) { const h = at('gone').dataset.ivgone; if (!(await sure(Tx('SayStopCountingEverywhere3j17', "Stop counting {} everywhere?", ivItem(h).name), Tx('SayStopCounting', "Stop counting"), Tx('SayItIsTakenOutOfEveryListingWhatWasCountedSoFa5lo0', "It is taken out of every {listing}. What was counted so far stays on {Mench}.")))) return;
      const r = await ivPost({ do: 'untrack', item: h, every: true, confirmed: true }); if (!r.ok) return toast(r.error); $('dlg').close(); render(); }
  });
