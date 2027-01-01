  /* ---------- an order at a shop: the app @OrderSupply ----------
     Opened from the task of an order (buysIn, apps/3897375.page.js). Each thing of it stands with how many, and with the page it is bought at in the shop that is chosen. One press opens that shop with all of them in the cart, in a tab of its
     own: there whoever pressed sees the prices, and buys or not. Nothing is bought from here. Where nobody said yet where a thing is bought, the shop is searched for it, and the address of its page is pasted here, once: everybody in the
     project goes by it from then on. A shop that takes no cart by an address has its list copied. */
  const su = { r: null, shop: '', many: {}, edit: '' };
  const suShop = () => su.r.shops.find(s => s.h === su.shop), suMany = x => su.many[x.h] ?? x.many, suPage = x => x.pages[su.shop];
  // what goes into the cart: a thing with a page there, and at least one of it
  const suIn = () => su.r.things.filter(x => suMany(x) > 0 && suPage(x) && suPage(x).id).map(x => ({ id: suPage(x).id, many: suMany(x) }));
  /** the address of a shop that fills a cart with these: what stands after its ? is said once for each thing */
  const suCart = (shop, list) => { const [at, each = ''] = shop.cart.split('?'); return shop.site.replace(/\/$/, '') + at + '?' + list.map((x, i) => each.replaceAll('{{n}}', i + 1).replaceAll('{{page}}', encodeURIComponent(x.id)).replaceAll('{{many}}', x.many)).join('&'); };
  const suFind = (shop, name) => shop.site.replace(/\/$/, '') + shop.search.replaceAll('{{words}}', encodeURIComponent(name.replace(/,/g, '')));
  // the list as somebody would write it, for a shop that takes no cart
  const suList = () => su.r.things.filter(x => suMany(x) > 0).map(x => suMany(x) + ' × ' + x.name).join('\n');
  function suRow(x, shop) {
    const at = suPage(x), out = (url, says) => '<a class="linkish" href="' + esc(url) + '" target="_blank" rel="noopener noreferrer">' + says + '</a>', say = text => '<button type="button" class="linkish" data-suedit="' + esc(x.h) + '">' + text + '</button>';
    const where = at ? [out(at.url, Hx('SayItsPage', "Its page")), su.r.may.say ? say(Hx('SayAnotherPage', "Another page")) : ''] : [shop.search ? out(suFind(shop, x.name), Hx('SayFindItAt0e90', "Find it at {}", esc(shop.name))) : '', su.r.may.say ? say(Hx('SayPasteItsPage', "Paste its page")) : ''];
    return '<li' + (at || !shop.cart ? '' : ' class="sunot"') + '><span class="suic" aria-hidden="true">' + coverIcon(x.cover, 'grid') + '</span><div><b>' + esc(x.name) + '</b><small>' + where.filter(Boolean).join(' · ') + '</small>'
      + (su.edit !== x.h ? '' : '<span class="supage"><input class="field" type="url" inputmode="url" autocomplete="off" data-supage="' + esc(x.h) + '" placeholder="' + esc(shop.site) + '/…" aria-label="' + esc(Tx('SayTheAddressOfItsPageAt5t4u', "The address of its page at {}", shop.name)) + '" value="' + esc(at ? at.url : '') + '"><button type="button" class="btn small" data-susave="' + esc(x.h) + '">' + Hx('SaySave', "Save") + '</button></span>')
      + '</div><input class="field sumany" type="text" inputmode="numeric" maxlength="3" autocomplete="off" data-sumany="' + esc(x.h) + '" value="' + suMany(x) + '" aria-label="' + esc(Tx('SayHowMany6plm', "How many: {}", x.name)) + '"></li>';
  }
  function suFoot(shop) {
    const list = suIn(), all = su.r.things.filter(x => suMany(x) > 0).length;
    return !shop.cart ? '<p class="dim">' + Hx('SayTakesNoFilledCartFromElsewhereCopyTheListAnd1w4n', "{} takes no filled cart from elsewhere. Copy the list, and paste it there.", esc(shop.name)) + '</p><button type="button" class="btn" data-sucopy>' + Hx('SayCopyTheList', "Copy the list") + '</button>'
      : '<p class="dim">' + (list.length === all ? Hx('SayEverythingGoesIntoTheCartYouSeeThePricesTher3m1u', "Everything goes into the cart. You see the prices there, and nothing is bought before you pay.") : Hx('SayOfThingsGoIntoTheCartForTheOthersNobodySaidY1t4m', "{} of {} things go into the cart. For the others nobody said yet where they are bought.", list.length, all)) + '</p>'
        + (list.length ? '<a class="btn" data-sucart href="' + esc(suCart(shop, list)) + '" target="_blank" rel="noopener noreferrer">' + coverIcon(shop.cover, 'grid') + ' ' + Hx('SayFillTheCartAt48c6', "Fill the cart at {}", esc(shop.name)) + '</a>' : '');
  }
  function suDraw() {
    const shop = suShop(), box = $('subody'); if (!box || !shop) return;
    box.innerHTML = '<div class="sushops" role="group" aria-label="' + esc(W('SupplyShops')) + '">' + su.r.shops.map(s => '<button type="button" class="btn small' + (s === shop ? '' : ' line') + '" data-sushop="' + esc(s.h) + '" aria-pressed="' + (s === shop) + '">' + coverIcon(s.cover, 'grid') + ' ' + esc(s.name) + '</button>').join('') + '</div>'
      + '<ul class="sulist">' + su.r.things.map(x => suRow(x, shop)).join('') + '</ul><div class="sufoot">' + suFoot(shop) + '</div>';
  }
  const suOpen = windowOnce(async order => {
    const r = await get('/api/supplyorders?order=' + encodeURIComponent(order)); if (!r.ok) return toast(r.error || Tx('SayTryAgainInAMoment4vj6', "Try again in a moment.")); if (!r.shops.length) return toast(Tx('SayThisIsBeingPreparedTryAgainInAMinute0fki', "This is being prepared. Try again in a minute"));
    // the shop where most of it has a page already, else the first of them
    const has = s => r.things.filter(x => x.pages[s.h]).length, [best] = [...r.shops].sort((a, b) => has(b) - has(a)); Object.assign(su, { r, shop: best.h, many: {}, edit: '' });
    dialog(r.home ? Tx('SayOrderFor6pfv', "Order for {}", r.home.t) : Tx('SayOrderItAtAShop', "Order it at a shop"), pic('SupplyOrders', 'grid'), '<div id="subody"></div><p class="err" role="alert" hidden></p><div class="dlgbtns"><button type="button" class="btn line" data-close>' + Hx('SayClose', "Close") + '</button>'
      + (r.may.end && !r.done ? '<button type="button" class="btn line" data-sudone>' + icon('check') + ' ' + Hx('SayItIsOrdered', "It is ordered") + '</button>' : '') + '</div>', { supplies: r.order }); suDraw();
    // how many go into the cart is for this cart alone: nothing of it waits to be saved when the window closes
    for (const kind of ['input', 'change']) $('subody').addEventListener(kind, e => { if (e.target.dataset.sumany) { e.stopPropagation(); suCount(e.target); } });
  });
  function suCount(el) { su.many[el.dataset.sumany] = Math.max(0, Math.min(999, Math.round(Number(el.value)) || 0)); const foot = document.querySelector('#subody .sufoot'); if (foot) foot.innerHTML = suFoot(suShop()); }
  async function suSave(h) {
    const input = document.querySelector('[data-supage="' + CSS.escape(h) + '"]'), form = input && input.closest('form'), page = input ? input.value.trim() : ''; if (!form || (!page && !su.r.things.find(x => x.h === h).pages[su.shop])) return; sayIn(form, '');
    const r = await post('/api/supplyorders', { order: su.r.order, thing: h, page, shop: su.shop }); if (!r.ok) return sayIn(form, r.error || Tx('SayTryAgainInAMoment4vj6', "Try again in a moment.")); if (!form.isConnected) return;
    Object.assign(su, { r, edit: '', shop: r.shop || su.shop }); suDraw(); form.closest('dialog').dataset.dirty = '';      // (after: a field that is drawn anew says that it was changed)
  }
  document.addEventListener('click', e => {
    if (!e.target.closest) return; const open = e.target.closest('[data-suopen]'); if (open) { e.preventDefault(); return suOpen(open.dataset.suopen); } if (!su.r || !$('subody')) return;
    const at = sel => e.target.closest(sel), shop = at('[data-sushop]'), edit = at('[data-suedit]'), save = at('[data-susave]');
    if (shop) { su.shop = shop.dataset.sushop; su.edit = ''; return suDraw(); }
    if (edit) { su.edit = su.edit === edit.dataset.suedit ? '' : edit.dataset.suedit; suDraw(); const i = document.querySelector('[data-supage]'); return i && i.focus(); }
    if (save) return suSave(save.dataset.susave); if (at('[data-sucopy]')) return copyText(suList());
    if (at('[data-sudone]')) { $('dlg').close(); return late('taskSet', { task: su.r.order, state: 'Finished' }); }
  });
  document.addEventListener('keydown', e => { const h = e.key === 'Enter' && e.target.dataset && e.target.dataset.supage; if (h) { e.preventDefault(); suSave(h); } });
