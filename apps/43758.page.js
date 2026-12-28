  /* PayPal Invoice: what a member owes and what they are owed,
     each as PayPal says it stands, and the sales of the earlier platform that are closed until they are sold again (apps/43758.js). */
  const invUrl = (tab, before) => '/api/paypalinvoice?tab=' + encodeURIComponent(tab || '') + (before ? '&before=' + encodeURIComponent(before) : '');
  const invSum = s => Object.entries(s || {}).map(([c, v]) => esc(c + ' ' + Number(v).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 }))).join(' · ');
  const invRow = x => x.sale ? '<li class="agrintent invrow"><span class="invfor"><a href="/' + esc(x.hashtag) + '"><b>' + esc(x.title) + '</b></a><small class="dim">#' + esc(x.hashtag) + '</small></span><span class="invat">'
      + (x.price === null ? '<small class="dim">' + Hx('SayNoPriceYet', "No price yet") + '</small>' : '<b>' + invSum({ [x.currency]: x.price }) + '</b><button type="button" class="btn small line" data-sellagain="' + esc(x.hashtag) + '" data-name="' + esc(x.title) + '" data-price="' + invSum({ [x.currency]: x.price }) + '">' + Hx('SaySellItAgain', "Sell it again") + '</button>') + '</span></li>'
    : '<li class="agrintent invrow">' + (x.who ? '<a class="invwho" href="/@' + esc(x.who.handle) + '">' + avatar(x.who, 's') + '</a>' : '')
      + '<span class="invfor">' + (x.who ? '<a href="/@' + esc(x.who.handle) + '"><b>' + esc(x.who.name) + '</b></a>' : '') + (x.intent ? '<a class="invpost" href="/' + esc(x.intent.hashtag) + '">' + esc(x.intent.title) + '</a>' : '')
      + '<small class="dim">' + [esc(x.number), Hx('SaySent33yp', "sent {}", esc(new Date(x.at).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' }))), x.due ? Hx('SayDue7pum', "due {}", esc(pfDay(x.due, true))) : ''].filter(Boolean).join(' · ') + '</small></span>'
      + '<span class="invat"><b>' + invSum({ [x.currency]: x.total }) + '</b><small class="invstate ' + x.state + '">' + esc(menuSay('InvoiceStates', x.state)) + (x.state === 'partly' && x.left ? ': ' + Hx('SayStillOwed2xkq', "{} still owed", invSum({ [x.currency]: x.left })) : '') + '</small>'
      + (x.url ? '<a class="btn small" href="' + esc(x.url) + '" target="_blank" rel="noopener">' + Hx('SayViewAndPay', "View and pay") + '</a>' : x.paypal ? '<a class="btn small line" href="' + esc(x.paypal) + '" target="_blank" rel="noopener">' + Hx('SayOpenInPayPal7ypo', "Open in {PayPal}") + '</a>' : '') + '</span></li>';
  views.invoices = async () => {
    if (!ME) return signInFirst();
    document.title = W('PayPalInvoice') + ' | ' + SITE.name;
    const r = await get(invUrl(new URLSearchParams(location.search).get('tab')));
    if (!r || !r.tabs) return appHead('PayPalInvoice') + empty(Tx('SayThatDidNotLoad', "That did not load"), Tx('SayTryAgainInAMoment4vj6', "Try again in a moment."));
    const of = k => r.tabs.find(t => t.key === k) || { n: 0 }, on = of(r.tab), sum = invSum(on.sum);
    return appHead('PayPalInvoice')
      + '<nav class="drvtabs" aria-label="' + esc(W('InvoicesTabs')) + '">' + menuChoices('InvoicesTabs').filter(e => e.key !== 'closed' || of(e.key).n).map(e => '<a class="drvtab' + (r.tab === e.key ? ' on' : '') + '" href="' + urlOf('invoices') + '?tab=' + e.key + '"' + (r.tab === e.key ? ' aria-current="page"' : '') + '><span>' + esc(e.name) + '</span><b>' + n(of(e.key).n) + '</b></a>').join('') + '</nav>'
      + (r.tab === 'closed' ? '<p class="dim agrhow">' + Hx('SayTheseIntentsTookAPaymentOnTheEarlierPlatform5szf', "These {intents} took a payment on the earlier platform, and nobody can buy them now. Sold again, {an intent} emails {a PayPal} {invoice} for its price to each {member} who goes through it. Where there is no price, add one to the {intent} first.") + '</p>' : sum ? '<p class="agrhow invsum">' + sum + '</p>' : '')
      + (r.rows.length ? '<ul class="agrlist cards" id="invlist">' + r.rows.map(invRow).join('') + '</ul>' + (r.more ? '<p class="lvmore"><button type="button" class="btn small line" data-invmore="' + esc(r.more) + '" data-tab="' + r.tab + '">' + Hx('SayShowMore', "Show more") + '</button></p>' : '')
        : empty(Tx('SayNoInvoicesHere', "No {invoices} here"), Tx('SayAnInvoiceShowsHereOnceAMemberFinishesAPartOf06jk', "{An invoice} shows here once {a member} finishes a part of a tree that references {PayPal Invoice}, and {PayPal} says when it is paid.")))
      + (r.older ? '<p class="dim agrhow">' + Hx('SayInvoicesOfTheEarlierPlatformAreNotListedMenc166w', "{} {invoices} of the earlier platform are not listed: {Mench} kept that each was sent, and not its number, so {PayPal} cannot be asked about them.", n(r.older)) + '</p>' : '');
  };
  document.addEventListener('click', async e => {
    const b = e.target.closest('[data-sellagain]'), m = e.target.closest('[data-invmore]');
    if (b) { const tag = b.dataset.sellagain;
      if (!(await sure(Tx('SaySellAgain7xwl', "Sell “{}” again?", b.dataset.name), Tx('SaySellItAgain', "Sell it again"), b.dataset.price ? Tx('SayWhoeverGoesThroughItIsEmailedAPayPalInvoiceF470f', "Whoever goes through it is emailed {a PayPal} {invoice} for {}. The {intent} gets a new version that references {PayPal Invoice}.", b.dataset.price) : Tx('SayWhoeverGoesThroughItIsEmailedAPayPalInvoiceF9o7t', "Whoever goes through it is emailed {a PayPal} {invoice} for its price. The {intent} gets a new version that references {PayPal Invoice}.")))) return;
      b.disabled = true; const r = await post('/api/invoices/sell', { intent: tag }).catch(() => null);
      if (!r || !r.ok) { b.disabled = false; return toast((r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again")); }
      if (holds.some(f => f() === 'over')) return late('walkAgain');
      toast(Tx('SayIsOnSaleAgain67aa', "#{} is on sale again", tag), '/' + tag, Tx('SayOpenIt', "Open it")); render(); return; }
    if (m) { m.disabled = true; const r = await get(invUrl(m.dataset.tab, m.dataset.invmore)).catch(() => null); if (!r || !r.rows) { m.disabled = false; return; }
      $('invlist').insertAdjacentHTML('beforeend', r.rows.map(invRow).join('')); if (r.more) { m.dataset.invmore = r.more; m.disabled = false; } else m.parentNode.remove(); } });
