  /* Licenses. A line a listing: who holds its license, its local number and when it expires, its provincial or federal number, and
     a column for each of the three channels: on it with a license the live page shows (a check), shows only in part or not at
     all (amber), not read yet (a question mark), on it with no license (red), or not on it (a dash). Each license is what the
     listing's PMS holds: a line opens it to change where its connection may send the change to the PMS, and otherwise to read,
     with a way to the listing's page at the PMS. Synchronize reads them all again. */
  const lc = { q: '', show: '', tab: 'listings', data: null, poll: 0 };
  const lcExp = d => d ? pfDay(d, true) : '';
  const lcSoon = r => new Date(Date.parse(r.today + 'T00:00:00Z') + r.soonDays * 86400000).toISOString().slice(0, 10);
  const lcStateSaid = s => s === 'none' ? Tx('SayNoLicense', "No {license}") : s === 'soon' ? Tx('SayExpiresSoon', "Expires soon") : s === 'expired' ? Tx('SayExpired', "Expired") : s === 'cityno' ? Tx('SayNotValidAtTheCity', "Not valid at the city") : s === 'exempt' ? Tx('SayLicenseExempt', "{License} exempt") : s === 'unread' ? Tx('SayNotRead', "Not read") : Tx('SayLicensed', "Licensed");
  const lcKind = k => k === 'HomeOwners' ? Tx('SayHomeOwner', "{Home owner}") : k === 'TeamUsers' ? Tx('SayMember', "{Member}") : k === 'LicenseHolders' ? Tx('SayLicenseHolder', "{License holder}") : '';
  const lcChanSaid = c => c.state === 'off' ? Tx('SayNotLive', "Not live") : c.state === 'attention' ? Tx('SayNeedsAttention', "Needs attention") : Tx('SayLive', "Live");
  const lcPms = x => (x.from && x.from.pms) || Tx('SayThePMS0ymo', "the {PMS}");
  // a license's fields a PMS may take a change of: what each is called, and where its value is in what the PMS holds (x.pms)
  const LC_KEYS = { LicenseNumber: [() => Tx('SayLicenseNumber', "{License} number"), 'number'], BookingLicenseNumber: [() => Tx('SayBookingComLicenseNumber3eq3', "{Booking.com} {license} number"), 'booking'], BookingRegistration: [() => Tx('SayProvincialOrFederalNumber', "Provincial or federal number"), 'reg'],
    BookingLicenseExpires: [() => Tx('SayExpires', "Expires"), 'expires'], BookingLicenseHolder: [() => Tx('SayLicenseHolder', "{License holder}"), 'holder'], BookingLicenseExempt: [() => Tx('SayExemption', "Exemption"), 'exempt'] };
  // how a license shows on a channel: a mark, and what it says where the pointer rests
  function lcMark(x, c) {
    if (!c.on) return { t: '', x: '<span class="lc-c off" title="' + esc(Tx('SayNotOn5aqg', "Not on {}", c.name)) + '">–</span>' };
    const L = x.license; let cls, mark, said;
    if (x.state === 'unread') { cls = 'unk'; mark = '?'; said = Tx('SayOnItsLicenseIsNotReadFrom44vw', "On {}: its {license} is not read from {}", c.name, lcPms(x)); }
    else if (!L) { cls = 'bad'; mark = '!'; said = Tx('SayOnWithNoLicenseToShow061d', "On {}, with no {license} to show", c.name); }
    else if (c.seen) { const all = c.seen.local && c.seen.fed; cls = all ? 'good' : 'warn'; mark = all ? icon('check') : '!';
      said = all ? Tx('SayItsLivePageOnShowsTheLicense367j', "Its live page on {} shows the {license}", c.name) : Tx('SayItsLivePageOnDoesNotShow0qwt', "Its live page on {} does not show {}", c.name, [!c.seen.local ? L.local : '', !c.seen.fed ? L.fed : ''].filter(Boolean).join(', ')); }
    else { cls = 'unk'; mark = '?'; said = Tx('SayNotCheckedOnItsLivePageHasNotBeenReadYet6zzr', "Not checked on {}: its live page has not been read yet", c.name); }
    said += ' · ' + lcChanSaid(c);
    // what the PMS holds of the listing on this channel: Booking.com's exemption, Airbnb's registrations
    const g = x.pms || {};
    if (c.key === 'bookingcom' && g.exempt) { said = Tx('SayLicenseExempt', "{License} exempt") + ' · ' + (L ? said : lcChanSaid(c)); if (!L) { cls = 'ex'; mark = 'E'; } }
    if (c.key === 'airbnb' && g.airbnb && g.airbnb.length) said += ' · ' + Tx('SayAirbnbRegistration65sc', "{Airbnb} registration: {}", g.airbnb.join('; '));
    const at = ' class="lc-c ' + cls + (c.state === 'live' ? '' : ' notlive') + '" title="' + esc(said) + '" aria-label="' + esc(said) + '">'; return { t: '', v: { bad: 1, warn: 2, unk: 3, ex: 4, good: 5 }[cls], x: c.page ? '<a href="' + esc(c.page) + '" target="_blank" rel="noopener"' + at + mark + '</a>' : '<span' + at + mark + '</span>' };
  }
  const lcFits = x => {
    const s = lc.show, L = x.license;
    if (s === 'none' && x.state !== 'none') return false; if (s === 'soon' && x.state !== 'soon') return false; if ((s === 'expired' || s === 'cityno') && x.state !== s) return false;
    if (s === 'unseen' && !(L && x.channels.some(c => c.on && c.seen && !(c.seen.local && c.seen.fed)))) return false;
    if (s === 'exempt' && x.state !== 'exempt') return false; if (s === 'unread' && x.state !== 'unread') return false;
    // every listing that needs a license (all but the exempt ones), and those whose license holds
    if (s === 'required' && x.state === 'exempt') return false; if (s === 'set' && !['ok', 'soon'].includes(x.state)) return false;
    if (!lc.q) return true;
    const g = x.pms || {}, w = L && L.holder, hay = low([x.t, x.where, w && w.name, w && w.email, w && w.phone, L && L.local, L && L.also, L && L.fed, g.exempt].filter(Boolean).join(' '));
    return low(lc.q).split(/\s+/).filter(Boolean).every(w$ => hay.includes(w$));
  };
  /* The table of them is the one of every list (sapTable, apps/7938657.page.js): any column puts it in order, and a press on a line opens its license. The columns are Mench's (@LicensesColumns), and after them each channel has one */
  function lcGrid(r) {
    const s = sapOf('licenses'), rows = r.rows.filter(lcFits), chans = (r.rows[0] && r.rows[0].channels) || [], small = (t, cls = 'dim') => '<small class="' + cls + '">' + esc(t) + '</small>';
    // a listing with no number: why
    const none = x => x.state === 'unread' ? Hx('SayNotReadFromGiveItsLicensesReadInItsSettings5xn0', "Not read from {}: give its {Licenses} {Read} in its settings", esc('@' + x.from.conn))
      : x.state === 'exempt' ? Hx('SayLicenseExempt', "{License} exempt") : x.from && x.from.can ? Hx('SayNoLicenseInPressToSetIt1ton', "No {license} in {}: press to set it", esc(lcPms(x))) : Hx('SayNoLicenseIn2anp', "No {license} in {}", esc(lcPms(x)));
    const cell = {
      // its license page at the PMS, a press away
      listing: x => ({ t: x.t, x: (x.from && x.from.url ? '<a class="lcpage" href="' + esc(x.from.url) + '" target="_blank" rel="noopener" title="' + esc(Tx('SayEditItsLicenseIn3p23', "Edit its {license} in {}", lcPms(x))) + '" aria-label="' + esc(Tx('SayEditTheLicenseOfIn151l', "Edit the {license} of {} in {}", x.t, lcPms(x))) + '">' + icon('arrow-up-right-from-square') + '</a>' : '') + '<button type="button" class="linkbtn" data-lc="' + esc(x.h) + '" title="' + esc([x.t, x.where, x.room].filter(Boolean).join(' · ')) + '">' + esc(x.t) + '</button>' }),
      holder: (x, L) => !L ? null : L.holder ? { t: L.holder.name, x: esc(L.holder.name) + small(L.holder.h ? lcKind(L.holder.kind) : Tx('SayNotAmongYourMembersAndHomeOwners', "Not among your {members} and {home owners}")) } : { t: '', x: '<span class="dim">' + Hx('SayNotNamedIn0pcb', "Not named in {}", esc(lcPms(x))) + '</span>' },
      local: (x, L) => !L ? { t: '', x: '<span class="lc-none">' + none(x) + '</span>' } : !L.local ? null : { t: L.local, x: esc(L.local) + (L.also ? small(Tx('SayAlso4zyh', "Also {}", L.also)) : '') + (L.city ? small(Tx('SayCity00lq', "City: {}", L.city.state), 'lcexp' + (L.city.stands ? '' : ' past')) : '') },
      expires: (x, L) => !L || !L.localExp ? null : { t: lcExp(L.localExp), v: L.localExp, x: '<span class="lcexp' + (L.localExp < r.today ? ' past' : L.localExp <= lcSoon(r) ? ' soon' : '') + '">' + esc(lcExp(L.localExp)) + '</span>' },
      federal: (x, L) => (L && L.fed ? { t: L.fed } : null) }, cols = menuChoices('LicensesColumns').filter(e => cell[e.key]);
    s.data = { columns: [...cols.map(e => ({ key: e.key, name: e.name, how: 'said' })), ...chans.map(c => ({ key: c.key, name: c.name, how: 'mark' }))] };
    s.rows = rows.map(x => ({ h: x.h, title: x.t, is: x.state, cells: [...cols.map(e => cell[e.key](x, x.license)), ...x.channels.map(c => lcMark(x, c))] }));
    return '<p class="pfrsum">' + (rows.length === r.rows.length ? Hx('SayListings8f6b', "{} {listings}", n(rows.length)) : Hx('SayOfListingsShown0c5x', "{} of {} {listings} shown", n(rows.length), n(r.rows.length))) + '</p>'
      + (rows.length ? '<div class="sap lcgrid" data-sap="licenses"><div id="saptable">' + sapTable(s) + '</div></div>' : nothingFits() || empty(Tx('SayNothingHere', "Nothing here"), Tx('SayNoListingFits6r0d', "No {listing} fits.")));
  }
  // the map of the license holders: each with the listings they hold a license for
  function lcHolders(r) {
    const by = new Map();
    for (const x of r.rows) { if (!x.license || !x.license.holder || !lcFits(x)) continue; const w = x.license.holder, k = w.h || low(w.name); const t = by.get(k) || { who: w, rows: [] }; t.rows.push(x); by.set(k, t); }
    const list = [...by.values()].sort((a, b) => b.rows.length - a.rows.length || a.who.name.localeCompare(b.who.name));
    return list.length ? '<ul class="lcholders">' + list.map(t => '<li><div class="lchh"><b>' + esc(t.who.name) + '</b><small>' + esc([t.who.h ? lcKind(t.who.kind) : Tx('SayNotAmongYourMembersAndHomeOwners', "Not among your {members} and {home owners}"), t.who.email, t.rows.length === 1 ? Tx('Say1Listing25u1', "1 {listing}") : Tx('SayListings8f6b', "{} {listings}", n(t.rows.length))].filter(Boolean).join(' · ')) + '</small></div><ul>'
      + t.rows.map(x => '<li data-lc="' + esc(x.h) + '" tabindex="0" role="button"><span>' + esc(x.t) + '</span><small>' + esc([x.license.local, x.license.fed].filter(Boolean).join(' · ')) + '</small>' + (x.state === 'ok' ? '' : '<i class="lcst ' + (x.state === 'cityno' ? 'expired' : x.state) + '">' + esc(lcStateSaid(x.state)) + '</i>') + '</li>').join('') + '</ul></li>').join('') + '</ul>'
      : nothingFits() || empty(Tx('SayNoLicenseHolderYet', "No {license} holder yet"), Tx('SayAHolderShowsHereOnceThePMSNamesOneForAListin1fym', "A holder shows here once the {PMS} names one for {a listing}'s {license}."));
  }
  // where the licenses come from, and what each connection may do with them
  const lcSaidOf = c => c.perm === 'none' ? Hx('SayDoesNotReadLicensesGiveItsLicensesReadIn5c2z', "{} does not read {licenses}: give its {Licenses} {Read} in {}.", esc('@' + c.conn), '<a class="u" href="' + esc(urlOf('pms')) + '">' + esc(W('PMSImporter')) + '</a>')
    : c.can ? Hx('SayReadsAndWritesLicensesALicenseChangedHereIsS2wle', "{} reads and writes {licenses}: {a license} changed here is sent to {}.", esc('@' + c.conn), esc(c.pms))
    : c.writes ? Hx('SayReadsLicensesOnlyGiveItsLicensesReadAndWrite7j2c', "{} reads {licenses} only: give its {Licenses} {Read and write} in {} to change them here.", esc('@' + c.conn), '<a class="u" href="' + esc(urlOf('pms')) + '">' + esc(W('PMSImporter')) + '</a>')
    : Hx('SayReadsLicensesFromWhichTakesNoChangeOfThemFro6kw5', "{} reads {licenses} from {}, which takes no change of them from {Mench}: change {a license} in {}, then {[Synchronize]}.", esc('@' + c.conn), esc(c.pms), esc(c.pms));
  function lcHead(r) {
    const pct = r.percent === null ? '–' : r.percent + '%', srcs = r.sources || [], mine = srcs.some(c => c.own && c.perm !== 'none');
    return '<div class="rthead"><span class="rtscore big' + (r.percent === 100 ? ' hi' : r.percent >= decides('LicenseScoreThatIsLow') ? ' mid' : ' lo') + '">' + pct + '</span><p>'
      + Hx('SayOfTheListingsThatNeedOneHaveAValidLicenseInT2a80', "{} of the {} {listings} that need one have a valid {license} in their {PMS}.", '<b>' + n(r.licensed) + '</b>', n(r.total - r.exempt))
      + (r.exempt ? ' ' + (r.exempt === 1 ? Hx('Say1MoreIsLicenseExempt73es', "1 more is {license} exempt.") : Hx('SayMoreAreLicenseExempt0s9g', "{} more are {license} exempt.", '<b>' + n(r.exempt) + '</b>')) : '') + (r.expired ? ' ' + Hx('SayExpired6rt0', "{} expired.", '<b>' + n(r.expired) + '</b>') : '') + (r.cityno ? ' ' + Hx('SayNotValidAtTheCity54ev', "{} not valid at the city.", '<b>' + n(r.cityno) + '</b>') : '') + (r.soon ? ' ' + (r.soon === 1 ? Hx('Say1ExpiresWithinDays6z5q', "1 expires within {} days.", r.soonDays) : Hx('SayExpireWithinDays0pa9', "{} expire within {} days.", '<b>' + n(r.soon) + '</b>', r.soonDays)) : '')
      + (r.unseen ? ' ' + Hx('SayAreNotShownOnALivePageThatWasRead8td4', "{} are not shown on a live page that was read.", '<b>' + n(r.unseen) + '</b>') : '') + '</p>'
      + (mine ? '<button type="button" class="btn small" data-lcsync' + (r.syncing ? ' disabled' : '') + '>' + icon('rotate') + ' ' + (r.syncing ? Hx('SaySynchronizing2r9u', "Synchronizing…") : Hx('SaySynchronize', "Synchronize")) + '</button>' : '') + '</div>'
      + (srcs.length ? '<ul class="lcsrc">' + srcs.map(c => '<li class="' + (c.perm === 'none' ? 'off' : c.can ? 'rw' : 'ro') + '">' + icon(c.can ? 'pen' : c.perm === 'none' ? 'circle-xmark' : 'lock') + '<span>' + lcSaidOf(c) + (c.running ? ' <i class="dim">' + Hx('SayReadingNow', "Reading now") + '</i>' : '') + '</span></li>').join('') + '</ul>' : '');
  }
  function lcBar(r) {
    const chip = (v, label, k) => '<button type="button" class="pfchip' + (lc.show === v ? ' on' : '') + '" data-lcshow="' + v + '"' + (lc.show === v ? ' aria-pressed="true"' : '') + '>' + esc(label) + (k === undefined ? '' : ' <small>' + n(k) + '</small>') + '</button>';
    const tab = (v, label) => '<a href="#" role="tab" class="pfchip" data-lctab="' + v + '"' + (lc.tab === v ? ' aria-current="page"' : '') + '>' + esc(label) + '</a>';      // (small: the tabs of Listings stand above)
    // the tabs and the filters are Mench's (@LicensesTabs and @LicensesShow, apps/7748583.js): each entry under its own name, in the order of its menu's followers
    const count = { '': r.total, none: r.missing, soon: r.soon, expired: r.expired, cityno: r.cityno, unseen: r.unseen, exempt: r.exempt, unread: r.unread, required: r.total - r.exempt, set: r.licensed };
    return '<div class="pfrow lctabs" role="tablist">' + menuChoices('LicensesTabs').map(e => tab(e.key, e.name)).join('') + '</div>'
      + '<div class="pfbarq"><div class="fline lcchips">' + menuChoices('LicensesShow').filter(e => count[e.key] !== undefined && (e.key !== 'unread' || r.unread)).map(e => chip(e.key, e.name, count[e.key])).join('') + '</div>'
      + '<div class="tfind pffind">' + icon('search') + '<input class="field" id="lcq" type="search" value="' + esc(lc.q) + '" placeholder="' + esc(Tx('SaySearchByListingHolderOrNumber89ux', "Search by {listing}, holder or number")) + '" aria-label="' + esc(Tx('SaySearchByListingHolderOrNumber89ux', "Search by {listing}, holder or number")) + '"></div></div>';      // (Not read is offered while a license could not be read)
  }
  const lcBody = r => lcBar(r) + '<div id="lcout">' + (lc.tab === 'holders' ? lcHolders(r) : lcGrid(r)) + '</div>';
  views.licenses = async () => {
    document.title = W('Licenses') + ' | ' + SITE.name;
    if (!ME) return signInFirst();
    const r = await get('/api/licenses?day=' + pfToday());
    if (r && r.loading) return pfLoading('Licenses', 'licenses', r);
    if (!r || r.none) return pfNone('Licenses');
    lc.data = r; lcWatch(r); ready = sapSeen;
    return appHead('Licenses') + '<div class="pf rt lc">' + lcHead(r) + (r.total ? lcBody(r) : empty(Tx('SayNoListingYet', "No {listing} yet"), Tx('SayLicensesAreShownForTheListingsGenieIsOnForTh6qvc', "{Licenses} are shown for the {listings} {Genie} is on for that are active and listed in the {PMS}."))) + '</div>';
  };
  const lcRedraw = () => { const out = $('lcout'); if (out && lc.data) { out.innerHTML = lc.tab === 'holders' ? lcHolders(lc.data) : lcGrid(lc.data); sapSeen(); } };
  narrows('licenses', { in: lc, redraw: () => { const box = document.querySelector('.pf.lc'), bar = $('lcout'); if (!box || !bar) return; for (const x of box.querySelectorAll('.lctabs, .pfbarq, #lcout')) x.remove(); box.insertAdjacentHTML('beforeend', lcBody(lc.data)); sapSeen(); },
    keys: { q: {}, show: { of: 'LicensesShow', says: v => menuSay('LicensesShow', v) }, holders: { get: () => (lc.tab === 'holders' ? '1' : ''), set: v => { lc.tab = v ? 'holders' : 'listings'; }, wide: null }, sort: { wide: null, get: () => sapKeys(sapOf('licenses')).sort.get(), set: v => sapKeys(sapOf('licenses')).sort.set(v) } } });
  // while a connection reads the licenses, the page looks again every few seconds, and shows them when it is done
  function lcWatch(r) {
    clearTimeout(lc.poll);
    if (!r.syncing) return;
    lc.poll = setTimeout(async () => { if (!document.querySelector('.pf.lc')) return; const again = await ask('/api/licenses?day=' + pfToday());
      if (!again || !again.ok || again.loading) return lcWatch(r);
      if (again.syncing) return lcWatch(again);
      toast(Tx('SayLicensesSynchronized', "{Licenses} synchronized")); render(); }, 4000);
  }
  async function lcSync(b) {
    b.disabled = true;
    const got = await post('/api/licenses', { do: 'sync' }).catch(() => null);
    if (!got || !got.ok) { b.disabled = false; return toast((got && got.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again")); }
    if (!got.started.length && !got.busy.length) { b.disabled = false; return toast(Tx('SayNoneOfYourConnectionsReadsLicensesYet', "None of your {connections} reads {licenses} yet")); }
    toast(Tx('SayReadingTheLicensesAgainFrom662x', "Reading the {licenses} again from {}", [...got.started, ...got.busy].map(h => '@' + h).join(', ')));
    render();
  }
  // One listing's license: as its PMS holds it, read only, with the way to its page there; or, where its connection may send
  // a change to its PMS, the fields that PMS takes, sent there and read back
  function lcOpen(h) {
    const r = lc.data, x = r && r.rows.find(z => z.h === h); if (!x) return;
    const L = x.license, g = x.pms || {}, src = x.from, pms = lcPms(x);
    const line = (label, v) => v ? '<div class="lcline"><span>' + esc(label) + '</span><b>' + v + '</b></div>' : '';
    const said = [
      line(Tx('SayLicenseHolder', "{License holder}"), L && L.holder ? esc(L.holder.name) + (L.holder.h ? ' <small>' + esc(lcKind(L.holder.kind)) + '</small>' : ' <small>' + esc(Tx('SayNotAmongYourMembersAndHomeOwners', "Not among your {members} and {home owners}")) + '</small>') : ''),
      line(Tx('SayLicenseeEmail', "Licensee email"), L && L.holder && L.holder.email ? esc(L.holder.email) : ''), line(Tx('SayLicenseePhone', "Licensee phone"), L && L.holder && L.holder.phone ? esc(L.holder.phone) : ''),
      line(Tx('SayLocalLicenseNumber', "Local {license} number"), L && L.local ? esc(L.local) + (L.also ? ' <small>' + esc(Tx('SaySOwn3msd', "{}'s own: {}", pms, L.also)) + '</small>' : '') : ''),
      line(Tx('SayTheCitySays', "The city says"), L && L.city ? esc(L.city.state) + (L.city.holder ? ' <small>' + esc(L.city.holder) + '</small>' : '') : ''), line(Tx('SayExpires', "Expires"), L && L.localExp ? esc(lcExp(L.localExp)) : ''), line(Tx('SayProvincialOrFederalNumber', "Provincial or federal number"), L && L.fed ? esc(L.fed) : ''),
      line(Tx('SayLicense', "{License}"), g.exempt ? esc(Tx('SayLicenseExempt', "{License} exempt")) : ''), line(Tx('SayAirbnb', "{Airbnb}"), (g.airbnb || []).length ? g.airbnb.map(esc).join('<br>') : '')].join('');
    const where = !src ? '' : src.perm === 'none' ? Hx('SayDoesNotReadLicensesGiveItsLicensesReadIn5c2z', "{} does not read {licenses}: give its {Licenses} {Read} in {}.", esc('@' + src.conn), '<a class="u" href="' + esc(urlOf('pms')) + '">' + esc(W('PMSImporter')) + '</a>')
      : src.can ? Hx('SayReadFromThroughAChangeMadeHereIsSentToAndRea0203', "Read from {} through {}. A change made here is sent to {} and read back from it.", esc(pms), esc('@' + src.conn), esc(pms))
      : Hx('SayReadFromThroughWhichTakesNoChangeOfALicenseF2abh', "Read from {} through {}, which takes no change of {a license} from {Mench} here. Change it in {}, then press {[Synchronize]}.", esc(pms), esc('@' + src.conn), esc(pms));
    const body = '<div class="lcform">' + (said || '<p class="dim">' + (x.state === 'unread' ? Hx('SayNotReadYet8ehd', "Not read yet.") : Hx('SayHoldsNoLicenseForThisListing6hhx', "{} holds no {license} for this {listing}.", esc(pms))) + '</p>')
      // what this PMS takes a change of, each as it holds it now
      + (src && src.can ? (src.keys || []).filter(k => LC_KEYS[k]).map(k => fl('lc' + k, LC_KEYS[k][0](), '<input class="field" id="lc' + k + '" name="' + k + '"' + (k === 'BookingLicenseExpires' ? ' type="date"' : '') + ' value="' + esc(g[LC_KEYS[k][1]] || '') + '">')).join('') : '')
      + '<p class="hint lcwhere">' + icon(src && src.can ? 'pen' : 'lock') + ' ' + where + '</p>'
      + '<p class="lcgo">' + (src && src.url ? '<a class="btn small line" href="' + esc(src.url) + '" target="_blank" rel="noopener">' + icon('arrow-up-right-from-square') + ' ' + Hx('SayEditTheLicenseIn21m3', "Edit the {license} in {}", esc(pms)) + '</a> ' : '')
      + ((r.sources || []).some(c => c.own && c.perm !== 'none') ? '<button type="button" class="btn small line" data-lcsync>' + icon('rotate') + ' ' + Hx('SaySynchronize', "Synchronize") + '</button>' : '') + '</p></div>';
    const d = dialog(Tx('SayLicenseOf1r9l', "{License} of {}", x.t), icon('id-card'), body + (src && src.can ? dlgEnd(Tx('SaySave', "Save")) : dlgEnd('')));
    const f = d.querySelector('form'), err = d.querySelector('.err');
    if (f && src && src.can) f.addEventListener('submit', async e => { e.preventDefault();
      const set = {}; for (const k of src.keys || []) if (f.elements[k]) set[k] = f.elements[k].value.trim();
      const got = await post('/api/licenses', { listing: x.h, set }).catch(() => null);
      if (!got || !got.ok) { err.hidden = false; err.textContent = (got && got.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"); return; }
      d.dataset.dirty = ''; d.close(); toast(got.changed ? Tx('SaySentTo8q3g', "Sent to {}", pms) : Tx('SayNothingChanged', "Nothing changed")); render(); });
  }
  document.addEventListener('click', e => {
    if (!e.target.closest || !document.querySelector('.pf.lc')) return;
    const show = e.target.closest('[data-lcshow]'), tab = e.target.closest('[data-lctab]'), row = e.target.closest('[data-lc], .lcgrid tr[data-row]'), sync = e.target.closest('[data-lcsync]');
    if (sync) { e.preventDefault(); const d = sync.closest('dialog'); if (d) d.close(); return lcSync(sync); }
    if (show) { lc.show = show.dataset.lcshow; for (const b of document.querySelectorAll('[data-lcshow]')) { const on = b.dataset.lcshow === lc.show; b.classList.toggle('on', on); if (on) b.setAttribute('aria-pressed', 'true'); else b.removeAttribute('aria-pressed'); } return lcRedraw(); }
    if (tab) { e.preventDefault(); lc.tab = tab.dataset.lctab; for (const a of document.querySelectorAll('[data-lctab]')) { if (a.dataset.lctab === lc.tab) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); } return lcRedraw(); }
    if (row && !e.target.closest('a')) { e.preventDefault(); lcOpen(row.dataset.lc || row.dataset.row); }
  });
  document.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches && e.target.matches('li[data-lc]')) { e.preventDefault(); lcOpen(e.target.dataset.lc); } });
  document.addEventListener('input', e => { if (e.target.id !== 'lcq') return; lc.q = e.target.value.trim(); lcRedraw(); });

