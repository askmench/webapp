  /* Mapping, a tab of Listings (apps/3900242.js): every two listings with a link between them, a line: the one that leads above the one that follows it, and beside
     them each kind of link in a column of its own (@ListingLinks), with an arrow for its way and who it comes from. A price and a calendar are linked where they are
     kept, and only shown here. One rental unit is the member's to say: a press maps the two, and the window of a rental unit (ruOpen, which Direct Rentals
     opens too) shows every listing of it, takes one out and maps one more. The ones that look like one, since one closes while the other is booked, are offered
     together in a window of their own, ticked where they are of one size or have one price. */
  const mp = { data: null, q: '', kind: '', timer: 0 }, ru = { h: '', q: '', changed: false };      // ru: the listing whose rental unit the window shows
  views.mapping = async () => {
    document.title = W('Mapping') + ' | ' + SITE.name;
    if (!ME) return signInFirst();
    const r = await get('/api/listings/mapping'), not = pfNot('Mapping', 'mapping', r, Tx('SayListingsAreMappedByWhoeverMadeTheConnectionT0n6t', "{Listings} are mapped by whoever made the {connection} that brings them in, and by whoever runs {a space} it is shared with."));
    if (not) return not;
    if (!r.listings.length) return appHead('Mapping') + '<div class="empty"><b>' + Hx('SayGenieIsOnForNoListingYet', "{Genie} is on for no {listing} yet") + '</b>' + Hx('SayTurnItOnInAndSeeHereHowTheyAreLinkedToOneAno8es2', "Turn it on in {} and see here how they are linked to one another.", '<a class="at" href="' + urlOf('listings') + '">' + esc(W('Listings')) + '</a>') + '</div>';
    mp.data = r;
    ready = () => { mpDraw(); const i = $('mpq'); if (i) i.value = mp.q; };
    return appHead('Mapping', '<button type="button" class="btn small" data-ruof="">' + icon('link') + ' ' + Hx('SayMapListings', "Map {listings}") + '</button>') + '<div class="pf mp"><p class="pfrsum">' + Hx('SayEachLineIsTwoLinkedListingsAndAnArrowPointsT1e94', "Each line is two linked {listings}, and an arrow points to the one that follows the other. {} and {} are read only: they are changed where they come from. {} is yours to map, here or in {}.", ...['price', 'calendar', 'unit'].map(k => '<b>' + esc(menuSay('ListingLinks', k)) + '</b>'), '<a class="at" href="' + urlOf('directrentals') + '">' + esc(W('DirectRentals')) + '</a>') + '</p><div id="mpask"></div>'
      + '<div class="pfbarq"><div class="tfind pffind">' + icon('search') + '<input type="search" id="mpq" class="field" placeholder="' + Hx('SaySearchByNameOrCity', "Search by name or city") + '" aria-label="' + Hx('SaySearchTheListings', "Search the {listings}") + '" autocomplete="off"></div><div id="mpchips"></div></div><div id="mplist"></div></div>';
  };
  const mpOf = h => mp.data.listings.find(l => l.h === h), mpKinds = () => menuChoices('ListingLinks').filter(e => e.key), mpState = l => [l.inactive ? menuSay('ListingsPMSStatus', 'inactive') : '', l.off ? Tx('SayGenieIsOff', "{Genie} is off") : ''], mpWhere = l => [l.where, l.up ? Tx('SayUnitOf2cb5', "Unit of {}", l.up) : ''], mpSays = l => [pfSize(l), ...mpWhere(l), ...mpState(l)].filter(Boolean).join(' · ');
  const mpUnit = h => mp.data.homes.find(home => home.includes(h)) || (h ? [h] : []), mpBy = at => at.by.map(i => mp.data.by[i].name).join(', ');      // the listings that are one rental unit with this one, itself among them
  // what an arrow says, for whoever does not see it and for whoever asks
  const mpWay = { price: { '>': (a, b) => Tx('SayGetsThePricesOf8slb', "{} gets the prices of {}", b, a), '<': (a, b) => mpWay.price['>'](b, a), '=': (a, b, c) => Tx('SayAndGetThePricesOf22lp', "{} and {} get the prices of {}", a, b, c) },
    calendar: { '>': (a, b, c, off) => off ? Tx('SayAReservationOfClosesIsInactiveAndTheCalendar8lmw', "{A reservation} of {} closes {}. {} is inactive, and the calendar of {a listing} that is inactive is not read", a, b, a) : Tx('SayAReservationOfClosesTheOtherWayShowsOnceARes34kg', "{A reservation} of {} closes {}. The other way shows once {a reservation} of {} has closed {}", a, b, b, a), '<': (a, b, c, off) => mpWay.calendar['>'](b, a, c, off), '=': (a, b) => Tx('SayAReservationOfClosesAndTheOtherWayRound9eci', "{A reservation} of {} closes {}, and the other way round", a, b) } };
  // one kind of link between two listings: where it comes from; or, for one rental unit, what a press does
  function mpCell(x, e) {
    const at = x[e.key], a = mpOf(x.a), b = mpOf(x.b), cell = (html, cls = '') => '<div class="mpc ' + cls + '"><span class="mpk">' + esc(e.name) + '</span>' + html + '</div>', none = say => cell('<span class="mpno" title="' + esc(say) + '" aria-label="' + esc(say) + '">–</span>');
    if (e.key !== 'unit') { if (!at) return none(Tx('SayNotLinked', "Not linked")); const say = mpWay[e.key][at.way](...(at.of || [a.t, b.t]), at.through, (at.way === '<' ? b : a).inactive); return cell('<span class="mpin" title="' + esc(say) + '"><i aria-hidden="true">' + { '>': '↓', '<': '↑', '=': at.through ? '=' : '↕' }[at.way] + '</i><span class="vh">' + esc(say) + '. </span><span>' + esc(mpBy(at)) + (at.through ? '<small>' + Hx('SayThrough22xe', "through {}", esc(at.through)) + '</small>' : '') + '</span></span>', 'on'); }
    if (at) { const k = mpUnit(x.a).length; return cell('<button type="button" class="mpin" data-ruof="' + esc(x.a) + '" title="' + esc(k > 2 ? Tx('SayOneRentalUnitOfListings3gp1', "One rental unit of {} {listings}", n(k)) : Tx('SayOneRentalUnit', "One rental unit")) + '">' + icon('check') + '<span>' + esc(mpBy(at) || Tx('SayListings8f6b', "{} {listings}", n(k))) + '</span></button>', 'on'); }
    const no = [a, b].find(l => !l.can); if (no) return none(no.multi ? Tx('SayIsAMultiUnitWhichIsSeveralRentalUnits076h', "{} is {a multi-unit}, which is several rental units", no.t) : no.off ? Tx('SayGenieIsOffFor7hhn', "{Genie} is off for {}", no.t) : Tx('SayTheSettingsOfAreNotYoursToChange4fs9', "The settings of {} are not yours to change", no.t));
    return cell('<button type="button" class="btn line small" data-mpmap="' + esc(x.a + ' ' + x.b) + '" aria-label="' + esc(Tx('SayMapAndAsTheSameRentalUnit9ulu', "Map {} and {} as the same rental unit", a.t, b.t)) + '">' + Hx('SayMap', "Map") + '</button>');
  }
  const mpRow = (x, kinds) => '<div class="mpr"><div class="mpls">' + [x.a, x.b].map(mpOf).map(l => '<div class="mpl"><button type="button" class="pflink" data-pfone="' + esc(l.h) + '">' + esc(l.t) + '</button><small title="' + esc(mpWhere(l).filter(Boolean).join(' · ')) + '">' + esc([pfSize(l), ...mpState(l)].filter(Boolean).join(' · ')) + '</small></div>').join('') + '</div>' + kinds.map(e => mpCell(x, e)).join('') + '</div>';
  function mpDraw() {
    if (!mp.data || !$('mplist')) return;
    const { pairs, alike } = mp.data, kinds = mpKinds(), want = low(mp.q).split(/\s+/).filter(Boolean), found = x => { const text = low([x.a, x.b].map(mpOf).map(l => [l.t, l.up, l.where].join(' ')).join(' ')); return want.every(w => text.includes(w)); };
    const shown = pairs.filter(x => (!mp.kind || x[mp.kind]) && found(x));
    $('mpask').innerHTML = !alike.length ? '' : '<div class="mpask"><p><b>' + (alike.length === 1 ? Hx('Say1RentalUnitLooksListedMoreThanOnce0jpr', "1 rental unit looks listed more than once") : Hx('SayRentalUnitsLookListedMoreThanOnce9mp5', "{} rental units look listed more than once", n(alike.length))) + '</b><small>' + Hx('SayOneListingClosesWhileTheOtherIsBooked6f9m', "One {listing} closes while the other is booked.") + '</small></p><button type="button" class="btn small" data-mpreview>' + Hx('SaySeeThem', "See them") + '</button></div>';
    $('mpchips').innerHTML = '<div class="fline" role="group" aria-label="' + Hx('SayFilters', "Filters") + '">' + pfPill('data-mpkind', esc(W('ListingLinks')), menuPairs('ListingLinks', { '': pairs.length, ...Object.fromEntries(kinds.map(e => [e.key, pairs.filter(x => x[e.key]).length])) }), mp.kind) + '</div>';
    $('mplist').innerHTML = !shown.length ? '<div class="empty"><b>' + (pairs.length ? Hx('SayNoLinkedListingsFitTheseFilters', "No linked {listings} fit these filters") : Hx('SayNoListingIsLinkedToAnotherYet', "No {listing} is linked to another yet")) + '</b>' + (pairs.length ? '' : Hx('SayYourConnectionsAreAskedEveryHourWhichListing7sah', "Your {connections} are asked every hour which {listings} are linked.")) + '</div>'
      : '<div class="mphd"><span>' + esc(W('Listings')) + '</span>' + kinds.map(e => '<span title="' + esc(e.about) + '">' + coverIcon(e.cover, 'link') + ' ' + esc(e.name) + '<small>' + (e.key === 'unit' ? Hx('SayYouMapIt', "You map it") : Hx('SayReadOnly', "Read only")) + '</small></span>').join('') + '</div>' + shown.map(x => mpRow(x, kinds)).join('');
  }
  // What was asked is sent, and the listings read again. true once it is done
  async function mpSend(body, says) {
    const r = await post('/api/listings/mapping', body).catch(() => null), again = r && r.ok ? await ask('/api/listings/mapping') : null;
    if (!r || !r.ok) { toast((r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again")); return false; }
    if (again && again.pairs) mp.data = again;
    toast(says); menuNumsAt = 0; menuNums(true); mpDraw(); return true;
  }
  // The ones that look like one rental unit, each a box: ticked where nothing speaks against it
  function mpReview() {
    const rows = mp.data.alike.map((x, i) => '<label class="mph"><input type="checkbox" value="' + i + '"' + (x.sure ? ' checked' : '') + '><span class="mpls">' + x.of.map(mpOf).map(ruLine).join('') + '</span></label>').join('');
    const d = dialog(Tx('SayWhichOfTheseAreOneRentalUnit38mg', "Which of these are one rental unit?"), pic('Mapping', 'link'), '<p class="hint">' + Hx('SayOneListingClosesWhileTheOtherIsBookedTickedA1wym', "One {listing} closes while the other is booked. Ticked are the ones of one size or one price. In {Direct Rentals} each is one line then.") + '</p><div class="mpbox">' + rows + '</div>' + dlgEnd(Tx('SayMapTheTickedOnes', "Map the ticked ones")));
    dlgApp('Listings');
    const form = d.querySelector('form'); form.addEventListener('submit', async e => {
      e.preventDefault(); const homes = [...d.querySelectorAll('.mph input:checked')].map(b => mp.data.alike[Number(b.value)].of); if (!homes.length) return d.close();
      if (await mpSend({ do: 'map', homes }, homes.length === 1 ? Tx('SayMappedAsOneRentalUnit', "Mapped as one rental unit") : Tx('SayRentalUnitsMapped9in2', "{} rental units mapped", n(homes.length)))) d.close();
    });
  }
  const ruLine = l => '<span class="mpl">' + pfPic(l.pic, 'pfpic') + '<span class="mpn"><b>' + esc(l.t) + '</b><small>' + esc(mpSays(l)) + '</small></span></span>';
  /* The window of one rental unit: the listings it is listed as, each with a cross that takes it out; and under them every listing that can be mapped to it, the ones
     linked to it in another way first. A press maps one, and the window stays for the next. Opened for no listing, the first press says which one it is about */
  async function ruOpen(h) {
    const r = await ask('/api/listings/mapping').catch(() => null); if (!r || !r.ok || !r.listings) return toast((r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"));
    Object.assign(mp, { data: r }); Object.assign(ru, { h, q: '', changed: false });
    const d = dialog(menuSay('ListingLinks', 'unit'), coverIcon((menuChoices('ListingLinks').find(e => e.key === 'unit') || {}).cover, 'link'), '<div id="runow"></div><div class="tfind pffind">' + icon('search') + '<input class="field" type="search" id="ruq" autocomplete="off" aria-label="' + Hx('SaySearchTheListings', "Search the {listings}") + '" placeholder="' + Hx('SayMapAnotherListingNameOrCity1n1p', "Map another {listing}: name or city") + '"></div><div id="rulist" class="drlist"></div>' + dlgEnd(''));
    dlgApp('Listings');
    d.querySelector('#ruq').addEventListener('input', e => { e.stopPropagation(); ru.q = e.target.value; ruList(); });      // (what is searched for is nothing to save)
    d.querySelector('form').addEventListener('submit', e => e.preventDefault());
    d.addEventListener('close', () => { if (ru.changed) render(); }, { once: true });
    ruDraw();
  }
  function ruDraw() {
    const now = $('runow'), unit = mpUnit(ru.h).map(mpOf).filter(Boolean); if (!now) return;
    now.innerHTML = '<p class="hint">' + (!unit.length ? Hx('SayChooseAListingAndThenTheOnesThatAreTheSameRe9bp9', "Choose {a listing}, and then the ones that are the same rental unit.") : unit.length === 1 ? Hx('SayChooseAListingThatIsTheSameRentalUnitInDirec7u8m', "Choose {a listing} that is the same rental unit. In {Direct Rentals} the two are one line then: one rent, one hydro, and what both earned added up.")
      : Hx('SayTheseAreOneRentalUnitInDirectRentalsTheyAreO6i0t', "These are one rental unit. In {Direct Rentals} they are one line: one rent, one hydro, and what they all earned added up.")) + '</p>' + (!unit.length ? '' : '<div class="runow">' + unit.map(l => '<div class="rul">' + ruLine(l) + (unit.length < 2 ? '' : (say => '<button type="button" class="pmsib" data-ruout="' + esc(l.h) + '" title="' + say + '" aria-label="' + say + '">' + icon('times') + '</button>')(Hx('SayTakeOutOfThisRentalUnit9iw2', "Take {} out of this rental unit", esc(l.t)))) + '</div>').join('') + '</div>');
    ruList();
  }
  function ruList() {
    const box = $('rulist'), unit = mpUnit(ru.h), want = low(ru.q).split(/\s+/).filter(Boolean); if (!box) return;
    const tied = l => mpKinds().filter(e => e.key !== 'unit' && mp.data.pairs.some(x => x[e.key] && [x.a, x.b].includes(l.h) && unit.includes(x.a === l.h ? x.b : x.a)));      // how it is linked to this rental unit already
    const all = mp.data.listings.filter(l => l.can && !unit.includes(l.h) && want.every(w => low([l.t, l.up, l.where].join(' ')).includes(w))).map(l => ({ l, by: tied(l), rest: mpUnit(l.h).filter(h => h !== l.h).map(h => mpOf(h)).filter(Boolean) })).sort((x, y) => y.by.length - x.by.length || !!x.l.inactive - !!y.l.inactive);
    box.innerHTML = all.length ? all.map(({ l, by, rest }) => '<button type="button" class="rul" data-ruadd="' + esc(l.h) + '">' + ruLine(l) + '<span class="ruby">' + [...by.map(e => '<small title="' + esc(e.about) + '">' + coverIcon(e.cover, 'link') + ' ' + esc(e.name) + '</small>'), rest.length ? '<small>' + Hx('SayWith1333', "with {}", esc(rest.map(o => o.t).join(', '))) + '</small>' : ''].join('') + '</span></button>').join('') : '<p class="hint">' + Hx('SayNoListingFitsTheseFilters', "No {listing} fits these filters") + '</p>';
  }
  ruOpen = windowOnce(ruOpen);
  document.addEventListener('change', e => { const d = e.target.dataset || {}; if (d.mpkind !== undefined && mp.data) { mp.kind = e.target.value; mpDraw(); } });
  document.addEventListener('input', e => { if (e.target.id !== 'mpq') return; mp.q = e.target.value; clearTimeout(mp.timer); mp.timer = setTimeout(mpDraw, 120); });
  document.addEventListener('click', async e => {
    const b = e.target.closest && e.target.closest('[data-mpmap],[data-mpreview],[data-ruof],[data-ruadd],[data-ruout]'); if (!b) return; const d = b.dataset;
    if (d.ruof !== undefined) return ruOpen(d.ruof);
    if (d.mpreview !== undefined) return mpReview();
    if (d.ruadd !== undefined && !ru.h) { ru.h = d.ruadd; ru.q = ''; $('ruq').value = ''; return ruDraw(); }
    if (d.ruout !== undefined) {
      const l = mpOf(d.ruout), rest = mpUnit(ru.h).filter(h => h !== l.h);
      if (await sure(Tx('SayTakeOutOfThisRentalUnit6q00', "Take {} out of this rental unit?", l.t), Tx('SayTakeItOut', "Take it out"), Tx('SayInDirectRentalsItIsALineOfItsOwnAgainNothing4l4n', "In {Direct Rentals} it is a line of its own again. Nothing else changes.")) && await mpSend({ do: 'part', listings: [l.h], confirmed: true }, Tx('SayIsOnItsOwnAgain8egb', "{} is on its own again", l.t))) { ru.changed = true; if (ru.h === l.h) ru.h = rest[0] || l.h; ruDraw(); }
      return; }
    const two = d.mpmap !== undefined ? d.mpmap.split(' ') : [ru.h, d.ruadd]; b.disabled = true;
    if (await mpSend({ do: 'map', homes: [two] }, Tx('SayAndAreOneRentalUnitNow652c', "{} and {} are one rental unit now", ...two.map(h => mpOf(h).t)))) { if (d.ruadd !== undefined) { ru.changed = true; ruDraw(); } } else b.disabled = false;
  });
