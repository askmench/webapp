  /* Multi Calendar: "multiple calendars of all the properties that are Genie-activated on the calendar, so that we can see
     all their existing reservations: the ones that are currently staying, and the ones that would be future check-in ...
     highlighted in a different color ... per each reservation, start to end. When I click, it would open up a modal of the
     reservation data with quick link shortcuts": its guest's chat, its property, its guest. The calendar Reservations drew,
     moved here: a row for each property Genie is on for (a multi-unit at the head of its units), a column for each day, each
     confirmed reservation a bar from its check-in to its check-out. Green: staying now. Blue: still to come. Gray: checked
     out. Hatched: nights with no reservation of its own that its PMS has blocked, a linked listing's among them. It opens
     three days back, so a stay begun lately shows where it began. The rows are narrowed on the page by where each listing
     stands with its PMS (active, listed) and by its tags; what a member chose is kept for them on Mench (apps/5736774.keeps.js). */
  const mc = { from: '', days: 30, shut: new Set(), last: null, seq: 0, f: null };
  const mcFrom = () => mc.from || pfShift(pfToday(), -3), mcQuery = () => 'from=' + encodeURIComponent(mcFrom()) + '&days=' + mc.days;
  const mcKey = () => '<p class="mckey" aria-label="' + Hx('SayWhatTheColorsSay', "What the colors say") + '"><span class="pfbar2 now"><span>' + Hx('SayStayingNow', "Staying now") + '</span></span><span class="pfbar2 ahead"><span>' + Hx('SayStillToCome', "Still to come") + '</span></span><span class="pfbar2 past"><span>' + Hx('SayCheckedOut', "Checked out") + '</span></span><span class="pfbar2 blk"><span>' + Hx('SayBlocked', "Blocked") + '</span></span></p>';
  views.multicalendar = async () => { document.title = menuSay('ReservationsViews', 'multicalendar') + ' | ' + W('Reservations') + ' | ' + SITE.name; return mcView('MultiCalendar', 'multicalendar', ''); };
  // The same calendar wherever it is shown: a tab of Reservations, and a tab of Calendar.
  // `handle` and `view` are the app it is shown in; `tabs` is what that app puts between its name and the calendar.
  const mcBox = inner => '<div class="pf mcal">' + mcKey() + '<div id="mcfilters">' + mcChips() + '</div><div id="mcout">' + inner + '</div></div>';
  // What it is narrowed to: as the member left it, on whichever device
  const mcF = () => mc.f || (mc.f = { pms: 'active', listed: '', tags: [], ...((ME && ME.kept && ME.kept.calendar) || {}) });
  // Among the active ones stands a listing its PMS has turned off since, for as long as somebody stays there in these days
  const mcOn = l => !l.inactive || l.bars.length > 0;
  // Does a row fit? `but`: whatever that one filter says, to count what each of its choices would leave
  function mcFits(l, but = '') {
    const f = mcF();
    return (but === 'pms' || !f.pms || (f.pms === 'active' ? mcOn(l) : !!l.inactive)) && (but === 'listed' || !f.listed || (f.listed === 'listed') === !l.unlisted) && (but === 'tags' || !f.tags.length || f.tags.some(t => l.tags.includes(t)));
  }
  // the calendar as it is narrowed: a multi-unit stands at the head of its units wherever one of them fits
  function mcShown(r) {
    const fits = r.lanes.filter(l => mcFits(l)), heads = new Set(fits.map(l => l.ph).filter(Boolean)), had = new Set(fits);
    return { ...r, lanes: r.lanes.filter(l => had.has(l) || (l.multi && heads.has(l.h))) };
  }
  // The line of filters, as Listings has it: the number beside a choice is how many listings it leaves, a tag chosen is a chip that is pressed to let it go
  function mcChips() {
    const r = mc.last; if (!r || !r.lanes || !r.tags) return '';
    const f = mcF(), of = (but, fit) => r.lanes.filter(l => mcFits(l, but) && fit(l)).length, name = k => esc(menuSay('ListingsFilters', k));
    const tags = r.tags.filter(t => !f.tags.includes(t.id)).map(t => [String(t.id), esc(t.name), of('tags', l => l.tags.includes(t.id))]);
    return '<div class="fline mcline" data-viewsat role="group" aria-label="' + Hx('SayFilters', "Filters") + '">'
      + pfPill('data-mcsel="pms"', name('pms'), menuPairs('ListingsPMSStatus', { active: of('pms', mcOn), inactive: of('pms', l => !!l.inactive) }).filter(x => x[0] !== 'deleted'), f.pms, 'active')
      + pfPill('data-mcsel="listed"', name('listed'), menuPairs('ListingsListed', { listed: of('listed', l => !l.unlisted), unlisted: of('listed', l => !!l.unlisted) }), f.listed)
      + (tags.length ? pfPill('data-mcsel="tag"', name('tag'), [['', f.tags.length ? Hx('SayAddATag', "Add a tag") : Hx('SayAll', "All")], ...tags], '') : '')
      + r.tags.filter(t => f.tags.includes(t.id)).map(t => '<button type="button" class="pfchip on" data-mctag="' + t.id + '" aria-label="' + esc(Tx('SayLetGoOfTheTag87e5', "Let go of the tag {}", t.name)) + '">' + esc(t.name) + icon('times') + '</button>').join('')
      + (f.pms !== 'active' || f.listed || f.tags.length ? '<button type="button" class="pfchip clear" data-mcclear>' + icon('times') + Hx('SayClearFilters', "Clear filters") + '</button>' : '') + '</div>';
  }
  // drawn again from what was last read, where it stood
  function mcDraw() {
    const out = $('mcout'), chips = $('mcfilters'); if (!out || !mc.last) return;
    const left = (out.querySelector('.pfcal') || {}).scrollLeft || 0, line = ((chips && chips.querySelector('.fline')) || {}).scrollLeft || 0, held = ((document.activeElement || {}).dataset || {}).mcsel;
    if (chips) { chips.innerHTML = mcChips(); const now = chips.querySelector('.fline'); if (now) now.scrollLeft = line; const again = held && chips.querySelector('[data-mcsel="' + held + '"]'); if (again) again.focus({ preventScroll: true }); }
    out.innerHTML = mcGrid(mc.last); const cal = out.querySelector('.pfcal'); if (cal) cal.scrollLeft = left;
  }
  const mcGrid = r => { const s = mcShown(r); return s.lanes.length || !r.lanes.length ? pfCal(s, mc, 'mc') : nothingFits() || empty(Tx('SayNoListingFitsTheseFilters', "No {listing} fits these filters"), ''); };
  // The days and the filters stand in its address (page/narrow.js). What an address brings is shown and not kept: a link somebody sent changes nothing of how the member left it
  const mcPut = change => { mc.f = { ...mcF(), ...change }; }, mcSays = (k, menu) => v => menuSay('ListingsFilters', k) + ': ' + menuSay(menu, v);
  narrows('multicalendar', { in: mc, redraw: () => mcSet({}), keys: { from: { wide: null, is: v => /^\d{4}-\d\d-\d\d$/.test(v) }, days: { get: () => String(mc.days), set: v => { mc.days = Number(v); }, base: '30', wide: null, is: v => ['14', '30', '60'].includes(v) },
    pms: { get: () => mcF().pms, set: v => mcPut({ pms: v }), base: 'active', is: v => ['active', 'inactive'].includes(v), says: mcSays('pms', 'ListingsPMSStatus') }, listed: { get: () => mcF().listed, set: v => mcPut({ listed: v }), is: v => ['listed', 'unlisted'].includes(v), says: mcSays('listed', 'ListingsListed') },
    tag: { get: () => mcF().tags.join('-'), set: v => mcPut({ tags: v ? v.split('-').map(Number) : [] }), is: v => /^\d+(-\d+)*$/.test(v), says: v => menuSay('ListingsFilters', 'tag') + ': ' + v.split('-').map(id => (((mc.last || {}).tags || []).find(t => t.id === Number(id)) || {}).name || id).join(', ') } } });
  function mcSet(change) {
    mc.f = { ...mcF(), ...change }; keepSoon('calendar', mc.f);
    mcDraw();
  }
  async function mcView(handle, view, tabs) {
    if (!ME) return signInFirst();
    const r = await get('/api/multicalendar?' + mcQuery());
    if (r && r.loading) return pfLoading(handle, view, r);
    if (!r || r.none) return pfNone(handle);
    if (!r.ok) return appHead(handle) + tabs + empty(Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"), r.error || '');
    mc.last = r;
    return appHead(handle) + tabs + mcBox(mcGrid(r));
  }
  async function mcLoad() {
    const seq = ++mc.seq, r = await ask('/api/multicalendar?' + mcQuery());
    if (seq !== mc.seq || !r || !$('mcout')) return;
    if (r.loading) { setTimeout(() => { if (seq === mc.seq) mcLoad(); }, 1200); return; }
    if (!r.ok) return toast(r.error || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"));
    mc.last = r; mcDraw();
  }
  document.addEventListener('change', e => {
    if (e.target.matches('[data-mcdays]')) { mc.days = Number(e.target.value) || 30; return mcLoad(); }
    const k = (e.target.dataset || {}).mcsel, v = e.target.value; if (!k) return;
    if (k !== 'tag') mcSet({ [k]: v }); else if (v) mcSet({ tags: [...mcF().tags, Number(v)] });
  });
  // A block, pressed: why the nights are blocked, and the way on to the reservation that blocks them
  function mcBlockOpen(key) {
    const i = key.lastIndexOf(':'), l = mc.last && mc.last.lanes.find(x => x.h === key.slice(0, i)), b = l && l.blocks[Number(key.slice(i + 1))]; if (!b) return;
    const said = pfBlockSaid(b), about = (menuEntry('MultiCalendarBlocks', b.why) || {}).about || '';
    dialog(said.why, icon('calendar'), '<p class="pfrsum"><b>' + esc(said.when) + '</b> · <a href="/@' + esc(l.h) + '" data-pfone="' + esc(l.h) + '">' + esc(l.t) + '</a></p>' + (about ? '<p class="hint">' + esc(about) + '</p>' : '') + (said.note ? '<p>' + esc(said.note) + '</p>' : '')
      + (b.of ? '<p class="pfrsum"><a href="/@' + esc(b.oh) + '" data-pfone="' + esc(b.oh) + '">' + esc(b.of) + '</a>' + (b.guest ? ' · ' + esc(b.guest) : '') + (b.in ? ' · ' + esc(pfDay(b.in)) + ' → ' + esc(pfDay(b.out)) : '') + '</p>' : '')
      + (b.stay ? '<p class="pfbtns"><button type="button" class="btn small" data-pfbook="' + esc(b.stay) + '">' + icon('calendar') + '<span>' + Hx('SayOpenTheReservation', "Open the {reservation}") + '</span></button></p>' : '')
      + (b.why === 'hand' && b.a && b.z ? '<p class="pfbtns"><button type="button" class="btn small line" data-pfcfree="' + esc(l.h) + '" data-a="' + esc(b.a) + '" data-z="' + esc(pfShift(b.z, 1)) + '">' + icon('calendar') + '<span>' + Hx('SayOpenTheseNights', "Open these nights") + '</span></button></p>' : ''));
    dlgApp('MultiCalendar');
  }
  document.addEventListener('click', e => {
    const shift = e.target.closest('[data-mcshift]'), today = e.target.closest('[data-mctoday]'), fold = e.target.closest('[data-mcfold]'), foldAll = e.target.closest('[data-mcfoldall]'), block = e.target.closest('[data-mcblock]'), tag = e.target.closest('[data-mctag]');
    if (shift) { mc.from = pfShift(mcFrom(), Number(shift.dataset.mcshift) * Math.max(7, Math.round(mc.days / 2))); return mcLoad(); }
    if (today) { mc.from = ''; return mcLoad(); }
    if (block) return mcBlockOpen(block.dataset.mcblock);
    if (tag) return mcSet({ tags: mcF().tags.filter(t => t !== Number(tag.dataset.mctag)) });
    if (e.target.closest('[data-mcclear]')) return mcSet({ pms: 'active', listed: '', tags: [] });
    if ((fold || foldAll) && mc.last) {                         // a multi-unit's group opens and closes on the page, from what was last read
      if (fold) mc.shut.has(fold.dataset.mcfold) ? mc.shut.delete(fold.dataset.mcfold) : mc.shut.add(fold.dataset.mcfold);
      else { mc.shut.clear(); if (foldAll.dataset.mcfoldall === '1') for (const l of mc.last.lanes || []) if (l.multi) mc.shut.add(l.h); }
      mcDraw();
    }
  });
