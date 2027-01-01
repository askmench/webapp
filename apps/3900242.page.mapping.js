  /* Mappings, a tab of Listings (apps/3900242.js): what ties listings to one another. Under the tabs of the app stands a row of its own, one for each kind (@ListingLinks) with how many
     there are, and before them all of them. A price and a calendar are linked where they are kept, and only shown here: a line is two listings, the one that leads above the
     one that follows it. One rental is the member's to say: a line is every listing of one. It is made and changed in one window (mapOpen, which Arbitrage
     opens too). The ones that look like one rental unit, since one closes while the other is booked, are offered together in a window of their own, ticked where
     they are of one size or have one price. */
  const mp = { data: null, q: '', timer: 0, stay: false }, mw = { kind: '', on: [], had: [], q: '', at: '' };
  const mpKinds = () => menuChoices('ListingLinks'), mpUrl = e => urlOf('mapping') + (e.key ? '&type=' + e.handle.toLowerCase() : '');
  const mpAt = () => { const all = mpKinds(), at = (new URLSearchParams(location.search).get('type') || '').toLowerCase(); return (at && all.find(e => e.handle.toLowerCase() === at)) || all[0]; };      // the kind its address names
  const mpOf = h => mp.data.listings.find(l => l.h === h), mpOwn = () => mpKinds().filter(e => mp.data.groups[e.key]);      // the kinds a member says
  const mpGroup = (k, h) => { const up = (mpOf(h) || {}).of; return mp.data.groups[k].find(g => g.of.includes(h) || (up && g.of.includes(up))); };      // what this listing is mapped to by one of them, itself or its multi-unit among them
  views.mapping = async () => {
    document.title = W('Mapping') + ' | ' + SITE.name;
    if (!ME) return signInFirst();
    const r = mp.stay && mp.data ? mp.data : await get('/api/listings/mapping'), not = pfNot('Mapping', 'mapping', r, Tx('SayListingsAreMappedByWhoeverMadeTheConnectionT7bcz', "{Listings} are mapped by whoever made the {connection} that brings them in, by whoever runs {a space} it is shared with, and by {members} who were given that.")); mp.stay = false;
    if (not) return not;
    if (!r.listings.length) return pfNone('Mapping');
    mp.data = r;
    ready = () => { mpDraw(); const i = $('mpq'), row = $('mpkinds'), on = row && row.querySelector('[aria-current]'); if (i) i.value = mp.q; if (on) row.scrollLeft = on.offsetLeft - row.offsetLeft + (on.offsetWidth - row.clientWidth) / 2; };      // (on a phone the row is wider than the page)
    return appHead('Mapping') + '<nav class="chips" id="mpkinds" aria-label="' + esc(W('ListingLinks')) + '"></nav><div class="tabbar2"><span class="pfsum" id="mpn"></span><button type="button" class="btn small" data-manew="">' + icon('plus') + ' ' + Hx('SayNewMapping', "New {mapping}") + '</button></div><div class="pf mp"><p class="pfrsum" id="mpsay"></p><div id="mpask"></div>'
      + '<div class="pfbarq"><div class="tfind pffind">' + icon('search') + '<input type="search" id="mpq" class="field" placeholder="' + Hx('SaySearchByNameAddressOrCity92sb', "Search by name, address or city") + '" aria-label="' + Hx('SaySearchTheListings', "Search the {listings}") + '" autocomplete="off"></div></div><div class="mplist" id="mplist"></div></div>';
  };
  // what is said of a listing under its name: its size, or its units; where it is, unless that is said over it; and what keeps it from being let
  const mpSays = (l, bare) => [l.multi ? l.units === 1 ? Tx('SayMultiUnit1Unit76yl', "{Multi-unit} · 1 unit") : Tx('SayMultiUnitUnits7ohd', "{Multi-unit} · {} units", n(l.units || 0)) : pfSize(l), bare ? '' : mpPlace(l), l.up ? Tx('SayUnitOf2cb5', "Unit of {}", l.up) : '', l.inactive ? menuSay('ListingsPMSStatus', 'inactive') : '', l.off ? Tx('SayGenieIsOff', "{Genie} is off") : ''].filter(Boolean).join(' · ');
  const mpPlace = l => [l.street, l.where].filter(Boolean).join(', '), mpBy = at => at.by.map(i => mp.data.by[i].name).join(', ');
  // what an arrow says, for whoever does not see it and for whoever asks
  const mpWay = { price: { '>': (a, b) => Tx('SayGetsThePricesOf8slb', "{} gets the prices of {}", b, a), '<': (a, b) => mpWay.price['>'](b, a), '=': (a, b, c) => Tx('SayAndGetThePricesOf22lp', "{} and {} get the prices of {}", a, b, c) },
    calendar: { '>': (a, b, c, off) => off ? Tx('SayAReservationOfClosesIsInactiveAndTheCalendar8lmw', "{A reservation} of {} closes {}. {} is inactive, and the calendar of {a listing} that is inactive is not read", a, b, a) : Tx('SayAReservationOfClosesTheOtherWayShowsOnceARes34kg', "{A reservation} of {} closes {}. The other way shows once {a reservation} of {} has closed {}", a, b, b, a), '<': (a, b, c, off) => mpWay.calendar['>'](b, a, c, off), '=': (a, b) => Tx('SayAReservationOfClosesAndTheOtherWayRound9eci', "{A reservation} of {} closes {}, and the other way round", a, b) } };
  // The lines there are: every two listings one of which follows the other, with what else they are, and every group those do not show
  function mpLines() {
    const { pairs, groups } = mp.data, own = mpOwn().map(e => e.key), both = (k, x) => { const g = mpGroup(k, x.a); return g && g === mpGroup(k, x.b) ? g : null; };
    return [...pairs.map(x => ({ of: [x.a, x.b], price: x.price, calendar: x.calendar, ...Object.fromEntries(own.map(k => [k, both(k, x)])) })), ...own.flatMap(k => groups[k].filter(g => !g.seen).map(g => ({ of: g.of, [k]: g })))]
      .sort((x, y) => mpOf(x.of[0]).t.localeCompare(mpOf(y.of[0]).t, undefined, { numeric: true, sensitivity: 'base' }));
  }
  const mpShown = (k, lines) => !k ? lines : mp.data.groups[k] ? mp.data.groups[k].map(g => ({ of: g.of, [k]: g })) : lines.filter(x => x[k]);      // the lines of one kind
  /* One line: its listings, under their address where they share one, and beside them each thing that ties them, with its name and who it comes from. Among those of one kind it says
     in words what it is. What a member said opens to be changed, and two listings nobody has said anything of can be mapped from here */
  function mpRow(x, k) {
    const ls = x.of.map(mpOf), own = mpOwn().map(e => e.key), said = own.some(o => x[o]), place = new Set(ls.map(mpPlace)).size === 1 ? mpPlace(ls[0]) : '';
    const tie = e => { const at = x[e.key]; if (!at || (k && k !== e.key)) return '';
      if (own.includes(e.key)) return '<button type="button" class="mpt" data-maof="' + esc(e.key + ' ' + x.of[0]) + '">' + icon('check') + '<span><b>' + esc(!k ? e.name : ls.length > 1 ? Tx('SayListings8f6b', "{} {listings}", n(ls.length)) : Tx('SayUnitsTogether84em', "{} units together", n(ls[0].units || 0))) + '</b><small>' + esc(k && at.by.length ? Tx('SayMappedBy7vdj', "Mapped by {}", mpBy(at)) : mpBy(at)) + '</small></span><em>' + Hx('SayEdit', "Edit") + '</em></button>';
      const say = mpWay[e.key][at.way](...(at.of || ls.map(l => l.t)), at.through, ls[at.way === '<' ? 1 : 0].inactive), from = [mpBy(at), at.through ? Tx('SayThrough22xe', "through {}", at.through) : ''].filter(Boolean).join(' · ');
      return '<div class="mpt" title="' + esc(say) + '"><i aria-hidden="true">' + { '>': '↓', '<': '↑', '=': at.through ? '=' : '↕' }[at.way] + '</i><span><b>' + esc(k ? say : e.name) + '</b>' + (k ? '' : '<span class="vh">' + esc(say) + '.</span>') + '<small>' + esc(from) + '</small></span></div>'; };
    return '<div class="mpr" data-of="' + esc(x.of.join(' ')) + '"><div class="mpls">' + (place ? '<h3>' + esc(place) + '</h3>' : '') + ls.map(l => '<div class="mpl"><button type="button" class="pflink" data-pfone="' + esc(l.h) + '">' + esc(l.t) + '</button><small>' + esc(mpSays(l, !!place)) + '</small></div>').join('') + '</div>'
      + '<div class="mpts">' + mpKinds().filter(e => e.key).map(tie).join('') + (!k && !said && ls.every(l => l.can) ? '<button type="button" class="btn line small" data-manew="' + esc(x.of.join(' ')) + '" aria-label="' + esc(Tx('SayMapAnd0rzl', "Map {} and {}", ...ls.map(l => l.t))) + '">' + Hx('SayMap', "Map") + '</button>' : '') + '</div></div>';
  }
  function mpDraw() {
    if (!mp.data || !$('mplist')) return;
    const at = mpAt(), k = at.key, own = !!mp.data.groups[k], { alike } = mp.data, lines = mpLines(), all = mpShown(k, lines), want = low(mp.q).split(/\s+/).filter(Boolean), shown = all.filter(x => { const text = low(x.of.map(mpOf).map(l => [l.t, l.up, l.street, l.where].join(' ')).join(' ')); return want.every(w => text.includes(w)); });
    $('mpkinds').innerHTML = mpKinds().map(e => '<a data-keep href="' + esc(mpUrl(e)) + '"' + (e.key === k ? ' aria-current="page"' : '') + '>' + esc(e.name) + ' <i>' + n(mpShown(e.key, lines).length) + '</i></a>').join('');
    const mine = mp.data.listings.filter(l => l.can && !l.multi && !l.off), in$ = new Set(all.flatMap(x => x.of)), many = mine.filter(l => in$.has(l.h) || in$.has(l.of)).length;      // (a multi-unit counts with its units)
    $('mpn').innerHTML = Hx('SayOfTheListingsGenieIsOnForAreMapped78qq', "{} of the {} {listings} {Genie} is on for are mapped", '<b>' + n(many) + '</b>', n(mine.length));
    $('mpsay').textContent = k ? at.about : Tx('SayPricesAndCalendarsAreLinkedWhereTheyAreKeptA1h70', "Prices and {calendars} are linked where they are kept, and read from there every hour. Which {listings} are one rental is yours to say.");
    $('mpask').innerHTML = !alike.length || (k && k !== 'unit') ? '' : '<div class="mpask"><p><b>' + (alike.length === 1 ? Hx('Say1RentalUnitLooksListedMoreThanOnce0jpr', "1 rental unit looks listed more than once") : Hx('SayRentalUnitsLookListedMoreThanOnce9mp5', "{} rental units look listed more than once", n(alike.length))) + '</b><small>' + Hx('SayOneListingClosesWhileTheOtherIsBooked6f9m', "One {listing} closes while the other is booked.") + '</small></p><button type="button" class="btn small" data-mpreview>' + Hx('SaySeeThem', "See them") + '</button></div>';
    $('mplist').innerHTML = shown.length ? shown.map(x => mpRow(x, k)).join('') : (all.length && nothingFits()) || '<div class="empty"><b>' + (all.length ? Hx('SayNoLinkedListingsFitTheseFilters', "No linked {listings} fit these filters") : own ? Hx('SayNoMappingOfThisKindYet', "No {mapping} of this kind yet") : Hx('SayNoListingIsLinkedToAnotherYet', "No {listing} is linked to another yet")) + '</b>'
      + (all.length ? '' : own ? '<p><button type="button" class="btn" data-manew="">' + icon('plus') + ' ' + Hx('SayNewMapping', "New {mapping}") + '</button></p>' : Hx('SayYourConnectionsAreAskedEveryHourWhichListing7sah', "Your {connections} are asked every hour which {listings} are linked.")) + '</div>';
  }
  narrows('mapping', { in: mp, redraw: mpDraw, keys: { q: {} } });
  // What was asked is sent, and the listings read again. true once it is done
  async function mpSend(body, says) {
    const r = await post('/api/listings/mapping', { do: 'map', ...body }).catch(() => null), again = r && r.ok ? await ask('/api/listings/mapping') : null;
    if (!r || !r.ok) { toast((r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again")); return false; }
    if (again && again.pairs) mp.data = again;
    toast(says); mpDraw(); return true;
  }
  const mpLine = l => '<span class="mpl">' + pfPic(l.pic, 'pfpic') + '<span class="mpn"><b>' + esc(l.t) + '</b><small>' + esc(mpSays(l)) + '</small></span></span>';
  // The ones that look like one rental unit, each a box: ticked where nothing speaks against it
  function mpReview() {
    const rows = mp.data.alike.map((x, i) => '<label class="mph"><input type="checkbox" value="' + i + '"' + (x.sure ? ' checked' : '') + '><span class="mpls">' + x.of.map(mpOf).map(mpLine).join('') + '</span></label>').join('');
    const d = dialog(Tx('SayWhichOfTheseAreOneRentalUnit38mg', "Which of these are one rental unit?"), pic('Mapping', 'link'), '<p class="hint">' + Hx('SayOneListingClosesWhileTheOtherIsBookedTickedA2xwr', "One {listing} closes while the other is booked. Ticked are the ones of one size or one price. Each is one line on {Arbitrage} then.") + '</p><div class="mpbox">' + rows + '</div>' + dlgEnd(Tx('SayMapTheTickedOnes', "Map the ticked ones")));
    dlgApp('Listings');
    const form = d.querySelector('form'); form.addEventListener('submit', async e => {
      e.preventDefault(); const homes = [...d.querySelectorAll('.mph input:checked')].map(b => mp.data.alike[Number(b.value)].of); if (!homes.length) return d.close();
      if (await mpSend({ kind: 'unit', homes }, homes.length === 1 ? Tx('SayMappedAsOneRentalUnit', "Mapped as one rental unit") : Tx('SayRentalUnitsMapped9in2', "{} rental units mapped", n(homes.length)))) d.close();
    });
  }
  /* The window that maps listings: of which kind, the ones chosen, each with a cross, and under them every listing that can be added, the ones that are linked to a chosen one in
     another way or stand at its address first. `mw.on` is what is chosen, and `mw.had` what was mapped by this kind before, which one chosen brings with it: so the window shows what the
     mapping will be, and saving ties what is chosen and takes out what was mapped and is chosen no more. `mw.at` is what it opened with. A multi-unit stands for its units. `kind` '' is the one
     these are mapped by */
  async function mapOpen(kind, hs = []) {
    const r = await ask('/api/listings/mapping').catch(() => null); if (!r || !r.ok || !r.listings) return toast((r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"));
    mp.data = r; Object.assign(mw, { kind: kind || mpOwn()[0].key, q: '' }); mwTake(hs); mw.at = mw.on.join(' ');
    const d = dialog(hs.length && mw.had.length ? Tx('SayEditMapping', "Edit {mapping}") : Tx('SayNewMapping', "New {mapping}"), pic('Mapping', 'link'), '<div class="makinds" role="radiogroup" aria-label="' + esc(W('ListingLinks')) + '"></div><div id="maon"></div><div class="tfind pffind">' + icon('search') + '<input class="field" type="search" id="maq" autocomplete="off" aria-label="' + Hx('SaySearchTheListings', "Search the {listings}") + '" placeholder="' + Hx('SayAddAListingNameAddressOrCity2pza', "Add {a listing}: name, address or city") + '"></div><div class="fline pkbar"></div><div id="malist" class="drlist"></div>' + dlgEnd(Tx('SaySave', "Save")));
    dlgApp('Listings');
    d.querySelector('#maq').addEventListener('input', e => { e.stopPropagation(); mw.q = e.target.value; mwList(); });      // (what is searched for is nothing to save)
    d.querySelector('form').addEventListener('submit', e => { e.preventDefault(); mwSave(d); });
    pkIn(d, () => mp.data.listings.filter(l => l.can), mwList); mwDraw();
  }
  mapOpen = windowOnce(mapOpen);
  // these listings are chosen, with what each is mapped to by this kind already
  function mwTake(hs) { mw.on = []; mw.had = []; hs.forEach(mwAdd); }
  function mwAdd(h) {
    const g = mw.had.includes(h) ? null : mpGroup(mw.kind, h); if (g) mw.had.push(...g.of.filter(x => !mw.had.includes(x)));
    for (const x of g ? g.of : [h]) if (!mw.on.includes(x)) mw.on.push(x);
    mw.on = mw.on.filter(x => !mw.on.includes(mpOf(x).of));      // a unit is in its multi-unit already
  }
  // what saving would do: the listings it ties, the ones it takes out, and whether that is anything
  function mwDoes() {
    const on = mw.on.filter(h => mpOf(h).can), whole = on.length === 1 && mw.on.length === 1 && !!mpOf(on[0]).multi, out = mw.had.filter(h => !mw.on.includes(h) && !mw.on.includes(mpOf(h).of)), more = mw.on.some(h => !mw.had.includes(h));
    return { homes: on.length > 1 || whole ? [on] : [], out, whole, does: !!out.length || (more && (mw.on.length > 1 || whole)) };
  }
  function mwDraw() {
    const d = $('dlg'), box = $('maon'); if (!box) return;
    const { whole, does } = mwDoes(), kinds = mpOwn(), at = kinds.find(e => e.key === mw.kind), k = mw.on.length;
    d.querySelector('.makinds').innerHTML = (kinds.length < 2 ? '' : kinds.map(e => '<label class="dmkind' + (e === at ? ' on' : '') + '"><input type="radio" name="makind" value="' + e.key + '"' + (e === at ? ' checked' : '') + '><span>' + coverIcon(e.cover, 'link') + '<b>' + esc(e.name) + '</b></span></label>').join('')) + '<p class="hint">' + esc(at.about) + '</p>';
    box.innerHTML = !k ? '' : '<div class="runow">' + mw.on.map(mpOf).map(l => '<div class="rul">' + mpLine(l) + (!l.can && mw.had.includes(l.h) ? '' : (say => '<button type="button" class="pmsib" data-maout="' + esc(l.h) + '" title="' + say + '" aria-label="' + say + '">' + icon('times') + '</button>')(Hx('SayTakeOut8d51', "Take {} out", esc(l.t)))) + '</div>').join('') + '</div>'
      + (whole ? '<p class="hint">' + Hx('SayAllUnitsOfBelongTogetherAddMoreListingsBelow7zq2', "All {} units of {} belong together. Add more {listings} below, or save it as it is.", n(mpOf(mw.on[0]).units || 0), esc(mpOf(mw.on[0]).t)) + '</p>' : k < 2 && !does ? '<p class="hint">' + Hx('SayAddOneMoreListingAtTheLeast8ce9', "Add one more {listing} at the least.") + '</p>' : '');
    d.dataset.dirty = does && mw.on.join(' ') !== mw.at ? '1' : ''; d.querySelector('.dlgbtns [type=submit]').disabled = !does;
    mwList();
  }
  function mwList() {
    const box = $('malist'), on = mw.on.map(mpOf), want = low(mw.q).split(/\s+/).filter(Boolean), streets = new Set(on.map(l => low(l.street)).filter(Boolean)), linked = mpKinds().filter(e => e.key && !mp.data.groups[e.key]); if (!box) return;
    const tied = l => linked.filter(e => mp.data.pairs.some(x => x[e.key] && [x.a, x.b].includes(l.h) && mw.on.includes(x.a === l.h ? x.b : x.a))), others = (k, l) => { const g = mpGroup(k, l.h); return g ? g.of.filter(h => h !== l.h && h !== l.of).map(h => mpOf(h).t) : []; };      // how it is linked to one of them already; and what it is mapped to
    const all = mp.data.listings.filter(l => l.can && pkFit(l) && !mw.on.includes(l.h) && !mw.on.includes(l.of) && want.every(w => low([l.t, l.up, l.street, l.where].join(' ')).includes(w))).map(l => ({ l, by: tied(l), here: streets.has(low(l.street)) })).sort((x, y) => y.by.length - x.by.length || y.here - x.here || !!x.l.inactive - !!y.l.inactive);
    const notes = ({ l, by, here }) => [...by.map(e => coverIcon(e.cover, 'link') + ' ' + esc(e.name)), ...mpOwn().flatMap(e => { const more = others(e.key, l); return more.length ? [coverIcon(e.cover, 'link') + ' ' + Hx('SayWith1333', "with {}", esc(more.join(', ')))] : []; }), here ? Hx('SaySameAddress', "Same address") : ''].filter(Boolean).map(x => '<small>' + x + '</small>').join('');
    box.innerHTML = all.length ? all.map(x => '<button type="button" class="rul" data-maadd="' + esc(x.l.h) + '">' + mpLine(x.l) + '<span class="ruby">' + notes(x) + '</span></button>').join('') : '<p class="hint">' + Hx('SayNoListingFitsTheseFilters', "No {listing} fits these filters") + '</p>';
  }
  async function mwSave(d) {
    const { homes, out, does } = mwDoes(); if (!does) return d.close();
    if (out.length && !(await sure(!homes.length ? Tx('SayRemoveThisMapping2xm6', "Remove this {mapping}?") : out.length === 1 ? Tx('SayTakeOutOfThisMapping61ih', "Take {} out of this {mapping}?", mpOf(out[0]).t) : Tx('SayTakeListingsOutOfThisMapping7bok', "Take {} {listings} out of this {mapping}?", n(out.length)), homes.length ? Tx('SayTakeOut', "Take out") : Tx('SayRemove', "Remove"), Tx('SayOnArbitrageEachListingTakenOutStandsByItself9pbh', "On {Arbitrage} each {listing} taken out stands by itself again, where it was chosen there.")))) { d.dataset.dirty = '1'; return; }
    if (await mpSend({ kind: mw.kind, homes, out: out.filter(h => mpOf(h).can), confirmed: out.length > 0 }, homes.length ? Tx('SaySaved', "Saved") : Tx('SayMappingRemoved', "{Mapping} removed"))) { d.close(); if (route()[0] === 'mapping') mpLit(mw.kind, homes[0]); else render(); }
  }
  // the line of the mapping that holds these listings is brought into sight, and lit for a moment
  function mpLit(kind, hs = []) {
    const g = hs.length && mpGroup(kind, hs[0]), line = g && [...document.querySelectorAll('.mpr')].find(x => { const of = x.dataset.of.split(' '); return of.length === g.of.length && of.every(h => g.of.includes(h)); });
    if (line) { line.scrollIntoView({ block: 'center' }); line.classList.add('lit'); }
  }
  document.addEventListener('change', e => { if (e.target.name !== 'makind') return; mw.kind = e.target.value; mwTake(mw.on); mwDraw(); document.querySelector('.makinds input:checked').focus(); });
  document.addEventListener('input', e => { if (e.target.id !== 'mpq') return; mp.q = e.target.value; clearTimeout(mp.timer); mp.timer = setTimeout(mpDraw, 120); });
  document.addEventListener('click', e => { if (e.target.closest && e.target.closest('#mpkinds a') && !e.metaKey && !e.ctrlKey) mp.stay = true; }, true);      // another kind is drawn from what was read (heard before the page follows the press)
  document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('[data-manew],[data-maof],[data-mpreview],[data-maadd],[data-maout]'); if (!b) return; const d = b.dataset;
    if (d.mpreview !== undefined) return mpReview();
    if (d.manew !== undefined) { const at = route()[0] === 'mapping' && mp.data ? mpAt().key : ''; return mapOpen(mp.data && mp.data.groups[at] ? at : 'unit', d.manew.split(' ').filter(Boolean)); }
    if (d.maof !== undefined) { const [kind, h] = d.maof.split(' '); return mapOpen(kind, [h]); }
    if (d.maadd !== undefined) { mwAdd(d.maadd); mw.q = ''; $('maq').value = ''; } else mw.on = mw.on.filter(h => h !== d.maout);
    mwDraw(); if (!e.detail) $('maq').focus();      // pressed from the keyboard: on to the next
  });
