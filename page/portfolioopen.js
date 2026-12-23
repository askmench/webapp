  async function pfListingOpen(h) {
    dialog(Tx('SayOpening961o', "Opening…"), '', '<p class="hint">' + Hx('SayOpeningTheListing0lgk', "Opening the listing…") + '</p>');
    dlgApp('Listings');      // its app's window, wherever it was opened from (a search result, another window)
    const r = await ask('/api/listings/one?listing=' + encodeURIComponent(h));
    if (r && r.loading) { setTimeout(() => { if ($('dlg') && $('dlg').open) pfListingOpen(h); }, 1500); return; }
    if (!r || !r.ok || !r.listing) return dialog(Tx('SayNotFound', "Not found"), '', '<p class="hint">' + esc((r && r.error) || Tx('SayThatListingCouldNotBeOpened4pow', "That listing could not be opened.")) + '</p>');
    const pfAgo$ = t => { const a = ago(t); return a === 'now' ? Tx('SayJustNow7at0', "just now") : Tx('SayAgo072k', "{} ago", a); };
    const act = (on, name, says) => '<li><span class="pfon' + (on ? ' on' : '') + '">' + icon(on ? 'circle-check' : 'circle-xmark') + '</span><b>' + name + '</b><span>' + says + '</span></li>';
    const x = r.listing, g = x.genie, sec = (title, body) => '<section class="pfsec"><h3>' + title + '</h3>' + body + '</section>', yn = v => v === true || v === false ? esc(menuSay('YesOrNo', v ? 'yes' : 'no')) : '–';
    const rows = menuPairs('ListingFacts', { where: esc(x.where), kind: x.type === 'multi' ? Hx('SayMultiUnitUnits7ohd', "Multi-unit · {} units", n(x.units)) : x.type === 'sub' && x.parent ? Hx('SayUnitOf2cb5', "Unit of {}", '<button type="button" class="pflink" data-pfone="' + esc(x.parent.h) + '">' + esc(x.parent.t) + '</button>') : esc(x.ptype), active: yn(x.active), listed: yn(x.listed), genie: g ? (g.via ? Hx('SayOnThroughItsMultiUnit17g9', "On, through its multi-unit") : Hx('SayOn', "On")) : Hx('SayOff', "Off"), sleeps: [x.guests !== null ? Tx('SayGuests4wwl', "{} guests", x.guests) : '', x.beds !== null ? Tx('SayBd3l67', "{} bd", x.beds) : '', x.baths !== null ? Tx('SayBa0gvp', "{} ba", x.baths) : ''].filter(Boolean).map(esc).join(' · '), price: x.price !== null ? esc(Tx('SayANight0z88', "{} a night", pfMoney(x.price, x.cur))) : '', channels: esc(x.ch.join(', ')), tags: esc(x.tags.join(', ')), source: esc(x.src.join(', ')) }).map(k => [k[1], k[2]]).filter(k => k[1]);
    dialog(x.t || '@' + x.h, '', pfX() + '<div class="pfwho">' + pfPic(x.pic, 'pfpic') + '<div>' + (x.full ? '<b>' + esc(x.full) + '</b>' : '') + '<small class="dim">@' + esc(x.h) + '</small></div></div>'
      + (x.gone ? '<p class="hint">' + icon('trash') + '<b>' + pfGone(x.gone) + '</b> ' + '<span>' + Hx('SayItKeepsEverythingItHeldAndIsLeftOutOfEveryLi991d', "It keeps everything it held, and is left out of every list.") + '</span></p>' : '')
      + '<p class="pfbtns"><a class="btn small" href="/@' + esc(x.h) + '">' + icon('arrow-up-right-from-square') + '<span>' + Hx('SayOpenTheListingsSource57qu', "Open the listing's source") + '</span></a>' + pfEditBtn(x.h)
      + '<button type="button" class="btn small line" data-pfonebook="' + esc(x.h) + '" data-name="' + esc(x.t) + '">' + icon('calendar') + '<span>' + Hx('SayItsBookings', "Its bookings") + '</span></button></p>'
      + '<dl class="pfdl">' + rows.map(k => '<dt>' + k[0] + '</dt><dd>' + k[1] + '</dd>').join('') + '</dl>'
      + sec(Hx('SayActivatedOn', "Activated on"), '<ul class="pfact">' + act(!!g, Hx('SayGenie', "Genie"), g ? (g.via ? Hx('SayOnThroughItsMultiUnit17g9', "On, through its multi-unit") : Hx('SayOn', "On")) + (g.by ? ' · ' + esc(g.by.name) : '') + (g.at ? ' · ' + esc(pfAgo$(g.at)) : '') : Hx('SayOff', "Off"))
        + (r.activated || []).map(c => act(c.on, esc(c.name) + (c.app && c.app !== c.name ? ' <small class="dim">' + esc(c.app) + '</small>' : ''),
          !c.has ? Hx('SayThisListingIsNotOnIt', "This listing is not on it") : [c.sync !== null ? (c.sync ? Hx('SaySendingPrices', "Sending prices") : Hx('SayNotSendingPrices', "Not sending prices")) : '', c.active !== null ? (c.active ? Hx('SayActive', "Active") : Hx('SayInactive', "Inactive")) : '', c.listed !== null ? (c.listed ? Hx('SayListed', "Listed") : Hx('SayNotListed', "Not listed")) : '',
            c.sync === null && c.active === null ? Hx('SayOnIt', "On it") : '', c.at ? Hx('SayRecorded5lwn', "recorded {}", esc(pfAgo$(c.at))) : ''].filter(Boolean).join(' · '))).join('') + '</ul>')
      + (r.units.length ? sec(Hx('SayItsUnits', "Its units"), '<ul class="pftk">' + r.units.map(u => '<li><button type="button" class="pflink" data-pfone="' + esc(u.h) + '">' + esc(u.t || '@' + u.h) + '</button><small class="dim">' + (u.active === false ? Hx('SayInactiveInThePMS6syx', "Inactive in the PMS") : '') + '</small></li>').join('') + '</ul>') : '')
      + (r.fields.length ? sec(Hx('SayEverythingItsProfileHolds', "Everything its profile holds"), pfFields(r.fields)) : ''));
  }
  document.addEventListener('click', e => {                    // before the page's own links: a listing named anywhere opens its window
    const one = e.target.closest('[data-pfone]'), book = e.target.closest('[data-pfonebook]');
    if (book) { e.preventDefault(); e.stopPropagation(); Object.assign(pf.r, { view: 'list', q: '', sort: '', f: { listing: { h: book.dataset.pfonebook, name: book.dataset.name || '' } }, keep: true }); const d = book.closest('dialog'); if (d && d.close) d.close(); if (route()[0] === 'reservations') { pf.r.keep = false; return pfResRedraw(); } return go(urlOf('reservations')); }
    if (!one || e.metaKey || e.ctrlKey || (one.matches('li') && e.target.closest('button, a:not([data-pfone]), input, select'))) return;
    e.preventDefault(); e.stopPropagation(); pfListingOpen(one.dataset.pfone);
  }, true);
  async function pfBookOpen(h) {
    dialog(Tx('SayOpening961o', "Opening…"), '', '<p class="hint">' + Hx('SayOpeningTheBooking7s89', "Opening the booking…") + '</p>');
    dlgApp('Reservations');      // its app's window, wherever it was opened from (a search result, another window)
    const r = await ask('/api/reservations/one?booking=' + encodeURIComponent(h));
    if (!r || !r.ok || !r.booking) return dialog(Tx('SayNotFound', "Not found"), '', '<p class="hint">' + esc((r && r.error) || Tx('SayThatBookingCouldNotBeOpened3wx1', "That booking could not be opened.")) + '</p>');
    const b = r.booking;
    dialog((b.guest || b.code) + (b.code && b.guest ? ' · ' + b.code : ''), '', pfX() + '<p class="pfrsum"><b>' + esc(pfDay(b.in, true)) + ' → ' + esc(pfDay(b.out, true)) + '</b>' + (b.listing ? ' · <a href="/@' + esc(b.listing.h) + '" data-pfone="' + esc(b.listing.h) + '">' + esc(b.listing.t) + '</a>' : '') + (b.status ? ' · ' + esc(b.status) : '') + (b.ch ? ' · ' + esc(b.ch) : '') + '</p>'
      // its guest's chat, its property and its guest, at hand (Shervin, 13 December, 7:23 pm)
      + '<p class="pfbtns">' + ((r.chats || [])[0] ? '<a class="btn small" href="' + esc(chatHref('in:' + r.chats[0].tag)) + '">' + pic('Messages', 'comments') + '<span>' + Hx('SayOpenTheGuestsChat0tm3', "Open the guest's chat") + '</span></a>' : '<span class="btn small line" aria-disabled="true">' + pic('Messages', 'comments') + '<span>' + Hx('SayNoChatBroughtInForItYet', "No chat brought in for it yet") + '</span></span>')
      + (b.listing ? '<button type="button" class="btn small line" data-pfone="' + esc(b.listing.h) + '">' + pic('Listings', 'house') + '<span>' + Hx('SayOpenTheProperty', "Open the property") + '</span></button>' : '')
      + (b.gh ? '<button type="button" class="btn small line" data-pfperson="' + esc(b.gh) + '">' + icon('user') + '<span>' + Hx('SayOpenTheGuest', "Open the guest") + '</span></button>' : '') + pfEditBtn(b.h)
      + '<button type="button" class="btn small line" data-pfnew data-from="' + esc(b.h) + '">' + icon('copy') + '<span>' + Hx('SayDuplicate', "Duplicate") + '</span></button></p>' + pfFields(r.fields));
  }
