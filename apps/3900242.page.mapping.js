  /* Mappings, a tab of Listings (apps/3900242.js): what ties listings to one another. Under the tabs of the app stands a row of its own, one for each kind (@ListingLinks) with how many
     there are, and before them all of them. A line is the names of two listings, or of all that one rental is, and beside them each kind as its icon, lit where it ties them. A price and a
     calendar are linked where they are kept, and only shown here. One rental is the member's to say: switched with one press for two listings, and made and changed in one window (mapOpen, which Arbitrage
     opens too). The ones that look like one rental unit, since one closes while the other is booked, are offered together in a window of their own, ticked where
     they are of one size or have one price. */
  const mp = { data: null, got: null, at: 0, q: '', timer: 0, stay: false }, mw = { kind: '', on: [], had: [], q: '', at: '' };
  const mpKinds = () => menuChoices('ListingLinks'), mpUrl = e => urlOf('mapping') + (e.key ? '&type=' + e.handle.toLowerCase() : '');
  const mpAt = () => { const all = mpKinds(), at = (new URLSearchParams(location.search).get('type') || '').toLowerCase(); return (at && all.find(e => e.handle.toLowerCase() === at)) || all[0]; };      // the kind its address names
  const mpOf = h => mp.data.listings.find(l => l.h === h), mpOwn = () => mpKinds().filter(e => mp.data.groups[e.key]);      // the kinds a member says
  const mpGroup = (k, h) => { const up = (mpOf(h) || {}).of; return mp.data.groups[k].find(g => g.of.includes(h) || (up && g.of.includes(up))); };      // what this listing is mapped to by one of them, itself or its multi-unit among them
  // what was read, with what was switched here since laid over it: a reading that began before a press never takes that press back (page/atonce.js)
  const mpTake = (got, at) => { Object.assign(mp, { got, at }); return mp.data = laid('mapping', structuredClone(got), at); }, mpShow = () => { if (mp.got) { mpTake(mp.got, mp.at); mpDraw(); } };
  views.mapping = async () => {
    document.title = W('Mapping') + ' | ' + SITE.name;
    if (!ME) return signInFirst();
    const at = Date.now(), r = mp.stay && mp.data ? mp.data : await get('/api/listings/mapping'), not = pfNot('Mapping', 'mapping', r, Tx('SayListingsAreMappedByWhoeverMadeTheConnectionT7bcz', "{Listings} are mapped by whoever made the {connection} that brings them in, by whoever runs {a space} it is shared with, and by {members} who were given that.")); mp.stay = false;
    if (not) return not;
    if (!r.listings.length) return pfNone('Mapping');
    if (r !== mp.data) mpTake(r, at);
    ready = () => { mpDraw(); const i = $('mpq'), row = $('mpkinds'), on = row && row.querySelector('[aria-current]'); if (i) i.value = mp.q; if (on) row.scrollLeft = on.offsetLeft - row.offsetLeft + (on.offsetWidth - row.clientWidth) / 2; };      // (on a phone the row is wider than the page)
    return appHead('Mapping') + '<nav class="tabs sub" id="mpkinds" aria-label="' + esc(W('ListingLinks')) + '"></nav><div class="tabbar2"><span class="pfsum" id="mpn"></span><button type="button" class="btn small" data-manew="">' + icon('plus') + ' ' + Hx('SayNewMapping', "New {mapping}") + '</button></div><div class="pf mp"><p class="pfrsum" id="mpsay"></p><div id="mpask"></div>'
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
  /* One line: the names of its listings and nothing more, two on a line, each leading to its listing and saying the rest of it to whoever rests on it. Beside them stands each kind there is, in
     the order of Mench, as its icon: lit where it ties these listings, with which way it goes where a connection says it of two. What a member says is switched there with one press (mpFlip), for two
     listings of their own; everything else opens: the window that maps (mapOpen), or what the kind says of these listings (mpTie) */
  const mpBack = { '>': '<', '<': '>' }, mpSame = (g, of) => g.of.length === of.length && of.every(h => g.of.includes(h));
  // What ties these listings, by kind: the group a member said all of them are in, and what a connection says of any two of them, each with the two it is said of
  function mpTies(of) {
    return Object.fromEntries(mpKinds().filter(e => e.key).map(e => { const own = mp.data.groups[e.key], g = own && mpGroup(e.key, of[0]);
      return [e.key, own ? (g && of.every(h => mpGroup(e.key, h) === g) ? g : null) : mp.data.pairs.filter(x => x[e.key] && of.includes(x.a) && of.includes(x.b)).map(x => ({ ...x[e.key], a: x.a, b: x.b }))]; }));
  }
  // what a connection says of two listings, in words, and where that comes from
  const mpSaid = (k, t) => { const ls = [mpOf(t.a), mpOf(t.b)]; return mpWay[k][t.way](...(t.of || ls.map(l => l.t)), t.through, ls[t.way === '<' ? 1 : 0].inactive); };
  const mpFrom = t => [mpBy(t), t.through ? Tx('SayThrough22xe', "through {}", t.through) : ''].filter(Boolean).join(' · ');
  // whether a press switches this kind for these listings then and there: two listings of their own that the member may map, and that this kind ties to nothing else
  const mpPlain = (e, of, g) => !!mp.data.groups[e.key] && of.length === 2 && of.map(mpOf).every(l => l.can && !l.multi) && (g ? mpSame(g, of) : of.every(h => !mpGroup(e.key, h)));
  function mpRow(x) {
    const ls = x.of.map(mpOf), ties = mpTies(x.of);
    const chip = e => { const at = ties[e.key], mine = !!mp.data.groups[e.key], on = mine ? !!at : at.length > 0, one = !mine && x.of.length === 2 && at.length === 1 ? at[0] : null, way = !one ? '' : one.a === x.of[0] ? one.way : mpBack[one.way] || one.way;
      const say = e.name + (!on ? Tx('SayOff27kt', ": off") : mine ? (at.by.length ? ' · ' + Tx('SayMappedBy7vdj', "Mapped by {}", mpBy(at)) : Tx('SayOn2fag', ": on")) : ' · ' + at.map(t => mpSaid(e.key, t)).join('. '));
      return '<button type="button" class="mpk' + (on ? ' on' : '') + '" data-mpk="' + esc(e.key) + '"' + (mpPlain(e, x.of, mine ? at : null) ? ' aria-pressed="' + on + '"' : '') + ' title="' + esc(say) + '" aria-label="' + esc(say) + '">' + coverIcon(on ? String(e.cover || '').replace(/(^| )far(?= |$)/, '$1fas') : e.cover, 'link')
        + (way ? '<b data-way="' + (way === '>' ? 'on' : way === '<' ? 'back' : one.through ? 'same' : 'both') + '" aria-hidden="true"></b>' : '') + '</button>'; };
    return '<div class="mpr" data-of="' + esc(x.of.join(' ')) + '"><div class="mpls">' + ls.map((l, i) => '<span class="mpl' + (l.inactive || l.off ? ' dim' : '') + '">' + (i ? icon('link') : '') + '<button type="button" class="pflink" data-pfone="' + esc(l.h) + '" title="' + esc(mpSays(l)) + '">' + esc(l.t) + '</button></span>').join('')
      + (ls.length === 1 && ls[0].multi ? '<small>' + Hx('SayUnitsTogether84em', "{} units together", n(ls[0].units || 0)) + '</small>' : '') + '</div><div class="mpts">' + mpKinds().filter(e => e.key).map(chip).join('') + '</div></div>';
  }
  function mpDraw() {
    if (!mp.data || !$('mplist')) return;
    const at = mpAt(), k = at.key, own = !!mp.data.groups[k], { alike } = mp.data, lines = mpLines(), all = mpShown(k, lines), want = low(mp.q).split(/\s+/).filter(Boolean), shown = all.filter(x => { const text = low(x.of.map(mpOf).map(l => [l.t, l.up, l.street, l.where].join(' ')).join(' ')); return want.every(w => text.includes(w)); });
    $('mpkinds').innerHTML = mpKinds().map(e => '<a data-keep href="' + esc(mpUrl(e)) + '"' + (e.key === k ? ' aria-current="page"' : '') + (e.about ? ' title="' + esc(e.about) + '"' : '') + '><span>' + coverIcon(e.cover) + ' ' + esc(e.name) + ' <i>' + n(mpShown(e.key, lines).length) + '</i></span></a>').join('');
    const mine = mp.data.listings.filter(l => l.can && !l.multi && !l.off), in$ = new Set(all.flatMap(x => x.of)), many = mine.filter(l => in$.has(l.h) || in$.has(l.of)).length;      // (a multi-unit counts with its units)
    $('mpn').innerHTML = Hx('SayOfTheListingsGenieIsOnForAreMapped78qq', "{} of the {} {listings} {Genie} is on for are mapped", '<b>' + n(many) + '</b>', n(mine.length));
    $('mpsay').textContent = k ? at.about : Tx('SayPricesAndCalendarsAreLinkedWhereTheyAreKeptA1h70', "Prices and {calendars} are linked where they are kept, and read from there every hour. Which {listings} are one rental is yours to say.");
    $('mpask').innerHTML = !alike.length || (k && k !== 'unit') ? '' : '<div class="mpask"><p><b>' + (alike.length === 1 ? Hx('Say1RentalUnitLooksListedMoreThanOnce0jpr', "1 rental unit looks listed more than once") : Hx('SayRentalUnitsLookListedMoreThanOnce9mp5', "{} rental units look listed more than once", n(alike.length))) + '</b><small>' + Hx('SayOneListingClosesWhileTheOtherIsBooked6f9m', "One {listing} closes while the other is booked.") + '</small></p><button type="button" class="btn small" data-mpreview>' + Hx('SaySeeThem', "See them") + '</button></div>';
    $('mplist').innerHTML = shown.length ? shown.map(mpRow).join('') : (all.length && nothingFits()) || '<div class="empty"><b>' + (all.length ? Hx('SayNoLinkedListingsFitTheseFilters', "No linked {listings} fit these filters") : own ? Hx('SayNoMappingOfThisKindYet', "No {mapping} of this kind yet") : Hx('SayNoListingIsLinkedToAnotherYet', "No {listing} is linked to another yet")) + '</b>'
      + (all.length ? '' : own ? '<p><button type="button" class="btn" data-manew="">' + icon('plus') + ' ' + Hx('SayNewMapping', "New {mapping}") + '</button></p>' : Hx('SayYourConnectionsAreAskedEveryHourWhichListing7sah', "Your {connections} are asked every hour which {listings} are linked.")) + '</div>';
  }
  narrows('mapping', { in: mp, redraw: mpDraw, keys: { q: {} } });
  // What was asked is sent, and the listings read again. true once it is done
  async function mpSend(body, says) {
    const r = await post('/api/listings/mapping', { do: 'map', ...body }).catch(() => null), at = Date.now(), again = r && r.ok ? await ask('/api/listings/mapping') : null;
    if (!r || !r.ok) { toast((r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again")); return false; }
    if (again && again.pairs) mpTake(again, at);
    toast(says); mpDraw(); return true;
  }
  /* What a member says of two listings is switched: it stands at once, on its line and in every number that counts it, and the server is told behind it (page/atonce.js). Refused, it is as it
     was, with the reason. Then the listings are read again, for who said it and what the server made of it */
  function mpFlip(kind, of, on) {
    const me = r => { const i = r.by.findIndex(x => ME && low(x.h) === low(ME.handle)); return i < 0 ? [] : [i]; };
    const lay = (r, what) => { const all = what === 'mapping' && r.groups && r.groups[kind], i = all ? all.findIndex(g => mpSame(g, of)) : -1; if (!all) return;
      if (on && i < 0) all.push({ of: [...of], by: me(r), seen: r.pairs.some(x => of.includes(x.a) && of.includes(x.b)) || undefined }); else if (!on && i >= 0) all.splice(i, 1); };
    return atOnce({ on: 'mapping/' + [...of].sort().join(' '), part: kind, quiet: true, show: mpShow, lay, to: '/api/listings/mapping', body: on ? { do: 'map', kind, homes: [of] } : { do: 'map', kind, homes: [], out: [of[1]], confirmed: true }, yes: mpAgain });
  }
  async function mpAgain() { if (untold()) return; const at = Date.now(), r = await ask('/api/listings/mapping'); if (r && r.ok && r.pairs && $('mplist')) { mpTake(r, at); mpDraw(); } }
  /* The icon of a kind was pressed on a line. What a member says of two listings of their own is switched then and there: on at once, and off once they said so a second time. Whatever ties
     more than those two opens in the window that maps, which shows what the mapping will be. What a connection says, and what this member may not change, is said in a window of its own */
  async function mpPress(key, of) {
    const e = mpKinds().find(x => x.key === key), ls = of.map(mpOf); if (!e || !mp.data || ls.some(l => !l)) return;
    const at = mpTies(of)[key]; if (!mp.data.groups[key] || !ls.every(l => l.can)) return mpTie(e, of);
    if (!mpPlain(e, of, at)) return mapOpen(key, of);
    if (at && !(await sure(Tx('SayTurnOffForAnd2e8t', "Turn {} off for {} and {}?", e.name, ls[0].t, ls[1].t), Tx('SayTurnOff', "Turn off"), Tx('SayOnArbitrageEachListingTakenOutStandsByItself9pbh', "On {Arbitrage} each {listing} taken out stands by itself again, where it was chosen there.")))) return;
    toast(e.name + (at ? Tx('SayOff27kt', ": off") : Tx('SayOn2fag', ": on"))); mpFlip(key, of, !at);
  }
  // What one kind says of the listings of a line, in a window: whether it ties them, which two and which way, who that comes from, and in the words of Mench what the kind is and where it is changed
  function mpTie(e, of) {
    const at = mpTies(of)[e.key], mine = !!mp.data.groups[e.key], on = mine ? !!at : at.length > 0, line = (say, from) => '<p><b>' + esc(say) + '</b>' + (from ? '<small>' + esc(from) + '</small>' : '') + '</p>';
    const says = !on ? line(e.name + Tx('SayOff27kt', ": off")) : mine ? line(e.name + Tx('SayOn2fag', ": on"), at.by.length ? Tx('SayMappedBy7vdj', "Mapped by {}", mpBy(at)) : '') : at.map(t => line(mpSaid(e.key, t), mpFrom(t))).join('');
    dialog(e.name, coverIcon(e.cover, 'link'), '<div class="mptie"><div class="mpls">' + of.map(mpOf).map(mpLine).join('') + '</div>' + says + (e.about ? '<p class="hint">' + esc(e.about) + '</p>' : '') + '</div>' + dlgEnd()); dlgApp('Listings');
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
    const at = Date.now(), r = await ask('/api/listings/mapping').catch(() => null); if (!r || !r.ok || !r.listings) return toast((r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"));
    mpTake(r, at); Object.assign(mw, { kind: kind || mpOwn()[0].key, q: '' }); mwTake(hs); mw.at = mw.on.join(' ');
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
    const b = e.target.closest && e.target.closest('[data-manew],[data-maof],[data-mpk],[data-mpreview],[data-maadd],[data-maout]'); if (!b) return; const d = b.dataset;
    if (d.mpreview !== undefined) return mpReview();
    if (d.mpk !== undefined) return void mpPress(d.mpk, b.closest('.mpr').dataset.of.split(' '));
    if (d.manew !== undefined) { const at = route()[0] === 'mapping' && mp.data ? mpAt().key : ''; return mapOpen(mp.data && mp.data.groups[at] ? at : 'unit', d.manew.split(' ').filter(Boolean)); }
    if (d.maof !== undefined) { const [kind, h] = d.maof.split(' '); return mapOpen(kind, [h]); }
    if (d.maadd !== undefined) { mwAdd(d.maadd); mw.q = ''; $('maq').value = ''; } else mw.on = mw.on.filter(h => h !== d.maout);
    mwDraw(); if (!e.detail) $('maq').focus();      // pressed from the keyboard: on to the next
  });
