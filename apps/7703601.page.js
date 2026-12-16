  /* Supply Orders (Shervin, 16 December 2026, 12:56 am; apps/7703601.js): the form #SupplyOrderForm, as the ledger holds it,
     drawn as one page. Its first post's words at the top; then each step in the tree's order, drawn by what it asks: the
     property (found by typing its nickname, title or address among the listings Genie is on for), the delivery (one of its
     answers; the one that waits for the next checkout says the day, read from the property's reservations), a number for
     each item, the custom order written in, and the words of any other post as a heading on the way. Sent, it is one post
     as the member. Under it, the member's own orders and, for whoever runs the project, every order placed in it. */
  const spo = { project: '', listing: null, delivery: '', qty: {}, custom: '', busy: false, data: null, hot: -1 };
  views.supplyorders = async () => {
    document.title = W('SupplyOrders') + ' | ' + SITE.name;
    if (!ME) return signInFirst();
    const r = await get('/api/supplyorders' + (spo.project ? '?project=' + encodeURIComponent(spo.project) : ''));
    if (!r || !r.ok) return appHead('SupplyOrders') + empty(Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"), esc((r && r.error) || ''));
    if (!r.ready) return appHead('SupplyOrders') + empty(Tx('SayTheSupplyOrderFormIsNotOnThisSiteYet', "The supply order form is not on this site yet"), Tx('SayItIsWrittenWhenTheServerStartsTryAgainInAMin9yhi', "It is written when the server starts. Try again in a minute."));
    spo.data = r; spo.project = r.project;
    if (spo.listing) spo.listing = r.listings.find(l => l.h === spo.listing.h) || null;
    if (r.loading || (spo.listing && r.checkouts === false)) setTimeout(() => { if (route()[0] === 'supplyorders' && !spo.busy) render(); }, 4000);
    if (!r.projects.length) return appHead('SupplyOrders') + empty(Tx('SayNoTeamToOrderSuppliesForYet', "No team to order supplies for yet"),
      Tx('SayAnOrderIsForAProjectYouBelongToWhoseConnecti2aww', "An order is for a project you belong to whose connections bring its listings in. Ask whoever runs your team to add you to it in Projects.")) + spoList(r, r.mine, Tx('SayYourOrders', "Your orders"));
    return appHead('SupplyOrders') + '<div class="pf ex spo">' + spoForm(r) + spoList(r, r.mine, Tx('SayYourOrders', "Your orders"))
      + (r.all ? spoList(r, r.all, Tx('SayEveryOrderIn55ba', "Every order in {}", (r.projects.find(p => p.handle === r.project) || {}).name || '')) : '') + '</div>';
  };
  const spoText = t => esc(t || '').replace(/\n/g, '<br>');
  const spoDay = d => { if (!d) return ''; const [y, m, dd] = d.split('-').map(Number); return new Date(Date.UTC(y, m - 1, dd)).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric', timeZone: 'UTC' }); };
  const spoTotal = () => Object.values(spo.qty).reduce((a, v) => a + (Number(v) > 0 ? Number(v) : 0), 0);
  function spoForm(r) {
    const steps = r.form, out = [];
    for (const s of steps) {
      if (s.kind === 'intro') out.push('<div class="spointro">' + (s.title && low(s.title) !== low(W('SupplyOrders')) ? '<h2>' + esc(s.title) + '</h2>' : '') + (s.text ? '<p>' + spoText(s.text) + '</p>' : '') + '</div>'
        + (r.projects.length > 1 ? '<label class="spof"><span>' + Hx('SayProject', "Project") + '</span><select class="field" data-spoproj>' + r.projects.map(x => '<option value="' + esc(x.handle) + '"' + (x.handle === r.project ? ' selected' : '') + '>' + esc(x.name) + '</option>').join('') + '</select></label>' : ''));
      else if (s.kind === 'property') out.push('<div class="spof"><label for="spoq">' + esc(s.title) + '</label>' + (s.text ? '<small>' + esc(s.text) + '</small>' : '')
        + '<div class="excombo spocombo"' + (spo.listing ? ' hidden' : '') + '>' + icon('search') + '<input class="field" id="spoq" type="search" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="spolist" autocomplete="off" placeholder="' + esc(r.loading ? Tx('SayYourListingsAreBeingRead4hhx', "Your listings are being read…") : Tx('SayTypeItsNicknameOrAddress', "Type its nickname or address")) + '">'
        + '<ul id="spolist" class="exlist" role="listbox" hidden></ul></div>'
        + '<p class="exchosen" id="spochosen"' + (spo.listing ? '' : ' hidden') + '>' + (spo.listing ? spoChosen(spo.listing) : '') + '</p></div>');
      else if (s.kind === 'choice') out.push('<fieldset class="spof spowhen"><legend>' + esc(s.title) + '</legend>' + (s.text ? '<small>' + esc(s.text) + '</small>' : '')
        + '<div class="spoopts" id="spoopts">' + spoOptions(s, r) + '</div></fieldset>');
      else if (s.kind === 'note') out.push('<div class="spohead"><h3>' + esc(s.title) + '</h3>' + (s.text ? '<small>' + spoText(s.text) + '</small>' : '') + '</div>');
      else if (s.kind === 'number') {
        const v = spo.qty[s.hashtag] || '';
        out.push('\u0001<div class="spoitem' + (Number(v) > 0 ? ' on' : '') + '"><span class="sponame"><b>' + esc(s.title) + '</b>' + (s.text ? '<small>' + esc(s.text) + '</small>' : '') + '</span>'
          + '<span class="spostep"><button type="button" class="btn small line" data-spominus="' + esc(s.hashtag) + '" aria-label="' + esc(Tx('SayOneFewer8w0b', "One fewer {}", s.title)) + '">−</button>'
          + '<input class="field" type="text" inputmode="numeric" pattern="[0-9]*" maxlength="3" data-spoqty="' + esc(s.hashtag) + '" value="' + esc(String(v)) + '" placeholder="0" aria-label="' + esc(Tx('SayHowMany6war', "How many {}", s.title)) + '">'
          + '<button type="button" class="btn small line" data-spoplus="' + esc(s.hashtag) + '" aria-label="' + esc(Tx('SayOneMore60db', "One more {}", s.title)) + '">+</button></span></div>');
      } else if (s.kind === 'text') out.push('<label class="spof spocustom"><span>' + esc(s.title) + '</span>' + (s.text ? '<small>' + esc(s.text) + '</small>' : '')
        + '<textarea class="field" id="spocustom" rows="4" maxlength="2000">' + esc(spo.custom) + '</textarea></label>');
    }
    // the items side by side where the page is wide: each run of them in one grid of its own
    let html = '', run = [];
    const flush = () => { if (run.length) html += '<div class="spoitems">' + run.join('') + '</div>'; run = []; };
    for (const h of out) { if (h[0] === '\u0001') run.push(h.slice(1)); else { flush(); html += h; } }
    flush();
    return '<form class="spoform" id="spoform" novalidate>' + html
      + '<div class="spobar"><span id="spocount">' + spoCount() + '</span><p class="exsay" id="sposay" role="status" hidden></p><button class="btn" type="submit" id="spogo">' + icon('check') + ' ' + Hx('SayPlaceTheOrder', "Place the order") + '</button></div></form>';
  }
  const spoCount = () => { const n = spoTotal(), k = Object.values(spo.qty).filter(v => Number(v) > 0).length; return n ? Hx('SayItemsKinds4n5n', "{} items, {} kinds", n, k) : Hx('SayNoItemYet', "No item yet"); };
  function spoOptions(s, r) {
    return s.options.map(o => {
      const day = o.checkout ? (spo.listing ? spo.listing.next : '') : r.today;
      const sub = o.checkout ? (!spo.listing ? Tx('SayChooseThePropertyFirst', "Choose the property first") : r.checkouts === false || spo.listing.next === undefined ? Tx('SayReadingItsReservations2da7', "Reading its reservations…") : day ? spoDay(day) : Tx('SayNoUpcomingCheckoutIsBooked', "No upcoming checkout is booked")) : spoDay(day);
      const off = o.checkout && !day;
      return '<label class="spoopt' + (spo.delivery === o.hashtag && !off ? ' on' : '') + (off ? ' off' : '') + '"><input type="radio" name="spowhen" value="' + esc(o.hashtag) + '"' + (spo.delivery === o.hashtag && !off ? ' checked' : '') + (off ? ' disabled' : '') + '>'
        + '<span><b>' + esc(o.title) + '</b><small>' + esc(sub) + '</small>' + (o.text ? '<small>' + esc(o.text) + '</small>' : '') + '</span></label>';
    }).join('');
  }
  const spoChosen = l => '<span><b>' + esc(l.t) + '</b>' + (l.address ? '<small>' + esc(l.address) + '</small>' : '') + '</span><button type="button" class="btn small line" data-spoclear>' + Hx('SayChange', "Change") + '</button>';
  function spoFind(typed) {
    const r = spo.data, words = low(typed).split(/\s+/).filter(Boolean);
    if (!r || !words.length) return [];
    return r.listings.filter(l => { const hay = low([l.t, l.nick, l.title, l.address, l.parent].join(' ')); return words.every(w => hay.includes(w)); }).slice(0, 30);
  }
  function spoShow() {
    const box = $('spolist'), q = $('spoq'); if (!box || !q) return;
    const found = spoFind(q.value);
    box.hidden = !q.value.trim(); q.setAttribute('aria-expanded', String(!box.hidden));
    spo.hot = found.length ? Math.min(Math.max(spo.hot, 0), found.length - 1) : -1;
    box.innerHTML = found.length ? found.map((l, i) => '<li role="option" id="spoo' + i + '" data-spol="' + esc(l.h) + '"' + (i === spo.hot ? ' aria-selected="true" class="hot"' : '') + '><b>' + esc(l.t) + '</b><small>' + esc([l.address, l.parent].filter(Boolean).join(' · ')) + '</small></li>').join('')
      : '<li class="exnone dim">' + Hx('SayNoListingGenieIsOnForFits6347', "No listing Genie is on for fits") + '</li>';
    if (spo.hot >= 0) q.setAttribute('aria-activedescendant', 'spoo' + spo.hot); else q.removeAttribute('aria-activedescendant');
  }
  function spoRedrawWhen() {
    const r = spo.data, s = r && r.form.find(x => x.kind === 'choice'), box = $('spoopts');
    if (s && box) { if (s.options.some(o => o.hashtag === spo.delivery && o.checkout) && !(spo.listing && spo.listing.next)) spo.delivery = ''; box.innerHTML = spoOptions(s, r); }
  }
  function spoPick(h) {
    const l = spo.data && spo.data.listings.find(x => x.h === h); if (!l) return;
    spo.listing = l;
    const c = $('spochosen'), combo = document.querySelector('.spocombo');
    if (c) { c.innerHTML = spoChosen(l); c.hidden = false; }
    if (combo) combo.hidden = true;
    spoRedrawWhen(); spoSay('');
  }
  const spoSay = (text, bad) => { const s = $('sposay'); if (!s) return; s.hidden = !text; s.className = 'exsay' + (bad ? ' bad' : ''); s.innerHTML = text; };
  function spoSet(tag, v) {
    const n = Math.max(0, Math.min(999, Math.floor(Number(String(v).replace(/[^0-9]/g, '')) || 0)));
    if (n) spo.qty[tag] = n; else delete spo.qty[tag];
    const input = document.querySelector('[data-spoqty="' + CSS.escape(tag) + '"]');
    if (input) { if (String(input.value) !== String(n || '')) input.value = n || ''; input.closest('.spoitem').classList.toggle('on', n > 0); }
    const c = $('spocount'); if (c) c.innerHTML = spoCount();
  }
  async function spoSubmit() {
    if (spo.busy) return;
    const r = spo.data, custom = (($('spocustom') || {}).value || '').trim();
    spo.custom = custom;
    const miss = !spo.listing ? Tx('SayChooseTheProperty', "Choose the property") : !spo.delivery ? Tx('SayChooseWhenItShouldBeDelivered', "Choose when it should be delivered")
      : !spoTotal() && !custom ? Tx('SayEnterHowManyOfAtLeastOneItemOrWriteACustomOr62n9', "Enter how many of at least one item, or write a custom order") : '';
    if (miss) return spoSay(esc(miss), true);
    spo.busy = true; const go = $('spogo'); if (go) go.disabled = true;
    const done = await post('/api/supplyorders', { project: r.project, listing: spo.listing.h, delivery: spo.delivery, items: spo.qty, custom }).catch(() => null);
    spo.busy = false; if (go) go.disabled = false;
    if (!done || !done.ok) return spoSay(esc((done && done.error) || Tx('SayThatDidNotWorkTryAgain4st2', "That did not work. Try again")), true);
    const said = Tx('SayOrderedForToBeDelivered1awq', "Ordered for {}, to be delivered {}", spo.listing.t, done.checkout ? Tx('SayAtItsCheckoutOn3s6l', "at its checkout on {}", spoDay(done.day)) : Tx('SayToday8syn', "today"));
    Object.assign(spo, { listing: null, delivery: '', qty: {}, custom: '' });
    toast(said, '/' + done.hashtag, Tx('SayOpenIt', "Open it"));
    render(); scrollTo(0, 0);
  }
  function spoList(r, list, title) {
    if (!list || !list.length) return list === r.mine ? '<p class="pad dim spoempty">' + Hx('SayYourOrdersWillBeListedHere9sar', "Your orders will be listed here.") + '</p>' : '';
    return '<h3 class="exh">' + esc(title) + ' <small>' + n(list.length) + '</small></h3><ul class="exmine">' + list.map(x => {
      const when = x.delivery ? (x.delivery.checkout ? Tx('SayAtCheckout8uaa', "At checkout, {}", spoDay(x.delivery.day)) : spoDay(x.delivery.day)) : '';
      const who = list !== r.mine && x.author ? x.author.name || x.author.handle : '';
      return '<li><a href="/' + esc(x.hashtag) + '"><span class="ext"><b>' + esc(x.place || x.title) + '</b><small>' + esc([who, when, tmStamp(x.time)].filter(Boolean).join(' · ')) + '</small></span>'
        + '<span class="exa">' + (x.items ? Hx('SayItems5s5a', "{} items", n(x.items)) : Hx('SayCustom', "Custom")) + '</span></a></li>'; }).join('') + '</ul>';
  }
  document.addEventListener('input', e => {
    if (!e.target.closest || !e.target.closest('#spoform')) return;
    if ($('sposay') && !$('sposay').hidden) spoSay('');
    if (e.target.id === 'spoq') { spo.hot = 0; spoShow(); }
    else if (e.target.dataset.spoqty) spoSet(e.target.dataset.spoqty, e.target.value);
    else if (e.target.id === 'spocustom') spo.custom = e.target.value;
  });
  document.addEventListener('keydown', e => {
    if (e.target.id !== 'spoq') return;
    const found = spoFind(e.target.value);
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (!found.length) return; spo.hot = (spo.hot + (e.key === 'ArrowDown' ? 1 : -1) + found.length) % found.length; spoShow(); }
    else if (e.key === 'Enter') { e.preventDefault(); if (found[spo.hot]) spoPick(found[spo.hot].h); }
    else if (e.key === 'Escape') { const box = $('spolist'); if (box) box.hidden = true; e.target.setAttribute('aria-expanded', 'false'); }
  });
  document.addEventListener('click', e => {
    if (!e.target.closest || !document.querySelector('.pf.spo')) return;
    const pick = e.target.closest('[data-spol]');
    if (pick) { e.preventDefault(); return spoPick(pick.dataset.spol); }
    const plus = e.target.closest('[data-spoplus]'), minus = e.target.closest('[data-spominus]');
    if (plus) return spoSet(plus.dataset.spoplus, (spo.qty[plus.dataset.spoplus] || 0) + 1);
    if (minus) return spoSet(minus.dataset.spominus, (spo.qty[minus.dataset.spominus] || 0) - 1);
    if (e.target.closest('[data-spoclear]')) { spo.listing = null; const c = $('spochosen'), combo = document.querySelector('.spocombo'); if (c) c.hidden = true; if (combo) { combo.hidden = false; const q = $('spoq'); if (q) { q.value = ''; q.focus(); spoShow(); } } spoRedrawWhen(); return; }
    if (!e.target.closest('.spocombo')) { const box = $('spolist'); if (box) box.hidden = true; }
  });
  document.addEventListener('change', e => {
    if (!e.target.matches) return;
    if (e.target.matches('input[name="spowhen"]')) { spo.delivery = e.target.value; spoRedrawWhen(); spoSay(''); }
    else if (e.target.matches('[data-spoproj]')) { spo.project = e.target.value; spo.listing = null; spo.delivery = ''; render(); }
  });
  document.addEventListener('submit', e => { if (e.target.id === 'spoform') { e.preventDefault(); spoSubmit(); } });
