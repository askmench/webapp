  /* Genie Billing (apps/5733853.js). For the company chosen: last month, this month and next, each as what Genie charges
     and on what income; the rate; each property with its share of this month; the cards it is charged to, kept at
     Stripe, the default first and the backups after it; and its invoices, a row each with what came of it. Adding a card
     opens Stripe's own page: no card number is ever typed on Mench. */
  const gb = { company: '', busy: false }, gbUrl = space => appOn('geniebilling', space && '@' + space);
  const gbMoney = (v, cur) => { try { return new Intl.NumberFormat(undefined, { style: 'currency', currency: String(cur || 'USD').toUpperCase() }).format(Number(v) || 0); } catch (e) { return (Number(v) || 0).toFixed(2) + ' ' + cur; } };
  const gbSums = t => { const cs = Object.keys(t || {}); return cs.length ? cs : ['']; };
  function gbMonth(m) {
    const label = m.when === 'last' ? Hx('SayLastMonth', "Last month") : m.when === 'this' ? Hx('SayThisMonth', "This month") : Hx('SayNextMonth', "Next month"), how = m.when === 'last' ? Hx('SayFinal7vw8', "final") : m.when === 'this' ? Hx('SayForecast0oco', "forecast") : Hx('SayBookedSoFar6noz', "booked so far");
    return '<section class="gbm' + (m.when === 'this' ? ' now' : '') + '"><h3>' + label + ' <small>' + esc(m.name) + ' · ' + how + '</small></h3>' + gbSums(m.totals).map(c => {
      const t = (m.totals || {})[c]; if (!t) return '<p class="gbfee">' + esc(gbMoney(0, 'USD')) + '</p><p class="dim gbon">' + Hx('SayNoIncomeFromGenieListings00m6', "No income from {Genie} {listings}") + '</p>';
      return '<p class="gbfee">' + esc(gbMoney(t.fee, c)) + '</p><p class="dim gbon">' + Hx('SayOnEarnedBy2e57', "on {} earned by {}", esc(gbMoney(t.income, c)), t.props === 1 ? Hx('Say1GenieListing8uro', "1 {Genie} {listing}") : Hx('SayGenieListings6r1i', "{} {Genie} {listings}", n(t.props))) + '</p>'; }).join('') + '</section>';
  }
  const gbCard = (k, i, all) => '<li class="gbc"><span class="gbcb">' + esc((k.brand || '').replace(/^\w/, x => x.toUpperCase())) + '</span><span class="gbcn">•••• ' + esc(k.last4) + '</span><span class="dim">' + Hx('SayExpires7b2h', "expires {}", String(k.month).padStart(2, '0') + '/' + String(k.year).slice(-2)) + '</span>'
    + (k.default ? '<b class="gbdef">' + Hx('SayDefault', "Default") + '</b>' : '<span class="gbbk">' + Hx('SayBackup37o1', "Backup {}", n(i)) + '</span>')
    + '<span class="gbca">' + (k.default ? '' : '<button type="button" class="btn small line" data-gbcard="' + esc(k.id) + '" data-do="default">' + Hx('SayMakeDefault', "Make default") + '</button>'
      + (i > 1 ? '<button type="button" class="pmsib" data-gbcard="' + esc(k.id) + '" data-do="up" title="' + esc(Tx('SayTryItSooner', "Try it sooner")) + '" aria-label="' + esc(Tx('SayTryItSooner', "Try it sooner")) + '">' + icon('chevron-up') + '</button>' : '')
      + (i < all.length - 1 ? '<button type="button" class="pmsib" data-gbcard="' + esc(k.id) + '" data-do="down" title="' + esc(Tx('SayTryItLater', "Try it later")) + '" aria-label="' + esc(Tx('SayTryItLater', "Try it later")) + '">' + icon('chevron-down') + '</button>' : ''))
    + '<button type="button" class="pmsib danger" data-gbcard="' + esc(k.id) + '" data-do="remove" data-last4="' + esc(k.last4) + '" title="' + esc(Tx('SayRemoveTheCard', "Remove the card")) + '" aria-label="' + esc(Tx('SayRemoveTheCard', "Remove the card")) + '">' + icon('times') + '</button></span></li>';
  const gbState = st => st === 'paid' ? Hx('SayPaid', "Paid") : st === 'failed' ? Hx('SayPaymentFailed', "Payment failed") : Hx('SayUnpaid', "Unpaid");
  function gbInvoice(i, cards) {
    return '<tr>' + menuCells('BillingInvoiceColumns', { month: '<th scope="row"><a href="/' + esc(i.tag) + '">' + esc(new Date(i.month + '-15T12:00:00Z').toLocaleDateString(undefined, { month: 'long', year: 'numeric', timeZone: 'UTC' })) + '</a></th>', amount: '<td class="num">' + esc(gbMoney(i.amount, i.currency)) + '</td>',
      status: '<td><span class="gbst ' + i.state + '" title="' + esc(i.said || '') + '">' + gbState(i.state) + '</span></td>', paid: '<td>' + (i.paid ? esc(new Date(i.paid).toLocaleDateString()) : '<span class="dim">–</span>') + '</td>', card: '<td>' + (i.card ? esc(i.card.replace(/^\w/, x => x.toUpperCase())) : '<span class="dim">–</span>') + '</td>' })
      + '<td class="gbact">' + (i.state !== 'paid' && cards.length ? '<button type="button" class="btn small" data-gbpay="' + esc(i.tag) + '" data-amount="' + esc(gbMoney(i.amount, i.currency)) + '">' + Hx('SayPayNow', "Pay now") + '</button>' : '') + '</td></tr>';
  }
  views.geniebilling = async arg => {
    document.title = W('GenieBilling') + ' | ' + SITE.name;
    if (!ME) return signInFirst();
    const asked = onOf(arg).entity, card = new URLSearchParams(location.search).get('card');
    if (card) {                                                  // back from Stripe's page: the card it kept is added, and the address forgets it
      const r = await post('/api/geniebilling/card/done', { company: asked, session: card }).catch(() => null);
      history.replaceState(null, '', gbUrl(asked));
      setTimeout(() => toast(r && r.ok ? Tx('SayCardAdded', "Card added") : (r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again")), 50);
    }
    gb.company = asked || gb.company || '';
    const r = await get('/api/geniebilling' + (gb.company ? '?company=' + encodeURIComponent(gb.company) : ''));
    if (r && r.loading) { setTimeout(() => { if (route()[0] === 'geniebilling') render(); }, 4000); return appHead('GenieBilling') + '<div class="pf gb"><p class="pad dim">' + Hx('SayReadingYourListingsAndReservations5cox', "Reading your {listings} and {reservations}…") + '</p></div>'; }
    if (!r || !r.ok) return appHead('GenieBilling') + empty(Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"), (r && r.error) || '');
    const co = r.company;
    const switcher = r.companies.length > 1 ? '<p class="gbcos" role="group" aria-label="' + Hx('SaySpace', "{Space}") + '">' + r.companies.map(c => '<a data-keep class="pfchip" href="' + esc(gbUrl(c.handle)) + '" aria-pressed="' + (co && c.id === co.id) + '">' + esc(c.name) + '</a>').join('') + '</p>' : '';
    const pickAccount = a => '<button type="button" class="btn small" data-gbaccount="' + esc(a.h) + '">' + esc(a.name) + '</button>', stripeLine = !r.stripe && r.admin && r.accounts.length ? '<div class="gbwarn">' + icon('circle-info') + '<span>' + Hx('SayChooseTheStripeAccountThatSpacesPayIntoAnyOt4xqv', "Choose the {Stripe} account that {spaces} pay into. Any other account that is connected is only ever read.") + '</span>' + r.accounts.map(pickAccount).join('') + '</div>'
      : !r.stripe ? '<div class="gbwarn">' + icon('circle-xmark') + '<span>' + (r.admin ? Hx('SayGenieBillingNeedsStripeConnectTalkToGeniesSt2o3b', "{Genie Billing} needs {Stripe}: connect {Talk To Genie}'s {Stripe} account, and {spaces} can add cards and pay.") : Hx('SayCardPaymentsOpenOnceTalkToGenieConnectsItsSt5kbv', "Card payments open once {Talk To Genie} connects its {Stripe} account. What you owe is worked out already.")) + '</span>'
        + (r.admin ? '<a class="btn small" href="' + appOn('pms', '@Stripe') + '">' + Hx('SayConnectStripe05st', "Connect {Stripe}") + '</a>' : '') + '</div>'
      : !r.stripe.ready ? '<div class="gbwarn">' + icon('circle-xmark') + '<span>' + Hx('SayTheStripeConnectionCannotBeOpened2nvd', "The {Stripe} {connection} {} cannot be opened: {}", esc(r.stripe.name), esc(r.stripe.why || '')) + '</span></div>'
      : r.stripe.mode === 'test' ? '<div class="gbwarn test">' + icon('circle-info') + '<span>' + Hx('SayStripeIsConnectedWithATestKeyCardsAndPayment0niq', "{Stripe} is connected with a test key: cards and payments are pretend, and no money moves.") + '</span></div>' : '';
    if (!co) return appHead('GenieBilling') + '<div class="pf gb">' + stripeLine + empty(Tx('SayNoSpaceYet', "No {space} yet"), Tx('SayGenieBillingBillsTheSpaceYourConnectionsImpo7i2f', "{Genie Billing} bills the {space} your {connections} import for. Connect your {PMS} in {Connectors}, then turn {Genie} on for your {listings}.")) + '</div>';
    const rate = '<p class="gbrate">' + (!r.rates.commission ? Hx('SayTheLedgerSaysNoRateSoNothingIsOwedItIsTheVal7ute', "The {ledger} says no rate, so nothing is owed. It is the value of the link from {Talk To Genie} to this:") : Hx('SayGenieChargesOfTheTopLineRevenueOfEachListing5joh', "{Genie} charges {} of the top-line revenue of each {listing} it is on for: what {guests} paid for their stays before taxes (the nightly rate, cleaning and fees), for the part of the month {Genie} was on. The same rate for every {listing}, with {a PMS} or without.", '<b>' + r.rates.commission + '%</b>')) + ' <a class="u" href="/@GenieCommissionRate">' + esc(W('GenieCommissionRate')) + '</a></p>';
    const months = '<div class="gbms">' + r.months.map(gbMonth).join('') + '</div>';
    const pct = v => Math.round(v * 1000) / 10 + '%';
    const props = r.props.length ? '<details class="gbprops"' + (r.props.length <= 8 ? ' open' : '') + '><summary>' + (r.props.length === 1 ? Hx('Say1GenieListing8uro', "1 {Genie} {listing}") : Hx('SayGenieListings6r1i', "{} {Genie} {listings}", n(r.props.length))) + ' · ' + Hx('SayThisMonth5h4l', "this month") + '</summary><div class="pftable rttab"><table><thead><tr>' + menuHeads('BillingPropertyColumns', { rate: 'num', on: 'num', income: 'num', fee: 'num' }) + '</tr></thead><tbody>'
      + r.props.map(p => '<tr' + (p.on ? '' : ' class="off"') + '>' + menuCells('BillingPropertyColumns', { property: '<th scope="row"><a href="/@' + esc(p.h) + '" data-pfone="' + esc(p.h) + '">' + esc(p.title) + '</a>' + (p.on ? '' : '<small>' + Hx('SayGenieOff', "{Genie} off") + '</small>') + '</th>', through: '<td>' + esc(p.via.join(', ')) + ' <small class="dim">' + (p.kind === 'direct' ? Hx('SayNoPMS29t4', "no {PMS}") : Hx('SayPMS398e', "{PMS}")) + '</small></td>', rate: '<td class="num">' + p.rate + '%</td>', on: '<td class="num">' + pct(p.share) + '</td>',
        income: '<td class="num">' + (Object.keys(p.income).length ? Object.entries(p.income).map(([c, v]) => esc(gbMoney(v, c))).join('<br>') : '<span class="dim">–</span>') + '</td>', fee: '<td class="num">' + (Object.keys(p.fee).length ? Object.entries(p.fee).map(([c, v]) => '<b>' + esc(gbMoney(v, c)) + '</b>').join('<br>') : '<span class="dim">–</span>') + '</td>' }) + '</tr>').join('') + '</tbody></table></div></details>'
      : '<p class="pad dim">' + Hx('SayGenieIsOnForNoneOfSListingsYetTurnItOnIn5jqm', "{Genie} is on for none of {}'s {listings} yet. Turn it on in {}.", esc(co.name), '<a class="at" href="' + urlOf('listings') + '">' + esc(W('Listings')) + '</a>') + '</p>';
    const cards = '<section class="gbsec"><h2 class="sec"><span>' + icon('credit-card') + Hx('SayCards', "Cards") + '</span>' + (r.stripe && r.stripe.ready ? '<button type="button" class="btn small" data-gbadd>' + icon('plus') + '<span>' + Hx('SayAddACard', "Add a card") + '</span></button>' : '') + '</h2>'
      + (r.cardsWhy ? '<p class="pad bad">' + esc(r.cardsWhy) + '</p>' : r.cards.length ? '<ul class="gbcs">' + r.cards.map(gbCard).join('') + '</ul><p class="pad dim gbhow">' + Hx('SayAnInvoiceIsChargedToTheDefaultCardFirstThenT8x25', "{An invoice} is charged to the default card first, then to each backup in turn until one is taken.") + '</p>'
        : '<p class="pad dim">' + (r.stripe && r.stripe.ready ? Hx('SayNoCardYetAddOneYouEnterItOnStripesOwnPageAnd7cz5', "No card yet. Add one: you enter it on {Stripe}'s own page, and {Mench} never sees its number.") : Hx('SayCardsCanBeAddedOnceStripeIsConnected4t2w', "Cards can be added once {Stripe} is connected.")) + '</p>') + '</section>';
    const inv = '<section class="gbsec"><h2 class="sec"><span>' + icon('file-invoice') + Hx('SayInvoicesAndPayments', "{Invoices} and payments") + '</span></h2>'
      + (r.invoices.length ? '<div class="pftable rttab gbinv"><table><thead><tr>' + menuHeads('BillingInvoiceColumns', { amount: 'num' }) + '<th scope="col"></th></tr></thead><tbody>' + r.invoices.map(i => gbInvoice(i, r.cards)).join('') + '</tbody></table></div>'
        : '<p class="pad dim">' + Hx('SayNoInvoiceYetEachMonthsInvoiceIsMadeWhenTheMo1mjy', "No {invoice} yet. Each month's {invoice} is made when the month is over, and charged to your cards.") + '</p>') + '</section>';
    const admin = r.admin ? '<section class="gbsec gbadmin"><h2 class="sec"><span>' + icon('lock') + Hx('SayForWhoeverManagesTheBilling', "For whoever manages the billing") + '</span></h2><div class="pad"><label class="gbauto"><input type="checkbox" data-gbauto' + (r.auto ? ' checked' : '') + (r.stripe && r.stripe.ready ? '' : ' disabled') + '><span>' + Hx('SayChargeInvoicesAutomaticallyWhenTheyAreMade', "Charge {invoices} automatically when they are made") + '</span></label>'
        + '<p class="dim">' + (r.auto ? Hx('SayOnEachMonthsInvoicesAreChargedAsSoonAsTheyAr3hqh', "On: each month's {invoices} are charged as soon as they are made.") : Hx('SayOffAnInvoiceWaitsUntilItsSpaceOrAnAdministra7ms2', "Off: {an invoice} waits until its {space} or {an administrator} pays it.")) + '</p>'
        + (r.stripe ? '<p>' + Hx('SaySpacesPayIntoTheStripeAccount9klr', "{Spaces} pay into the {Stripe} account {}.", '<b>' + esc(r.stripe.name) + '</b>') + r.accounts.filter(a => !a.on).map(a => ' <button type="button" class="btn small line" data-gbaccount="' + esc(a.h) + '">' + Hx('SayChangeTo6ir0', "Change to {}", esc(a.name)) + '</button>').join('') + '</p>' : '')
        + '<p><button type="button" class="btn small line" data-gbmake>' + Hx('SayMakeLastMonthsInvoicesNow1lgx', "Make last month's {invoices} now") + '</button> <span class="dim">' + Hx('SayTheyAreMadeByThemselvesOnTheFirstOfEachMonth404n', "They are made by themselves on the first of each month. {An invoice} made already is not made twice.") + '</span></p>'
        + (r.everyone && r.everyone.length ? '<div class="pftable rttab"><table><thead><tr>' + menuHeads('BillingTeamColumns', { invoices: 'num', unpaid: 'num' }) + '</tr></thead><tbody>' + r.everyone.map(c => '<tr>' + menuCells('BillingTeamColumns', { space: '<th scope="row"><a href="' + esc(gbUrl(c.handle)) + '">' + esc(c.name) + '</a></th>', invoices: '<td class="num">' + n(c.invoices) + '</td>', unpaid: '<td class="num">' + (Object.keys(c.unpaid).length ? Object.entries(c.unpaid).map(([k, v]) => esc(gbMoney(v, k))).join(', ') : '<span class="dim">–</span>') + (c.failed ? ' <small class="bad">' + Hx('SayFailed47k7', "{} failed", n(c.failed)) + '</small>' : '') + '</td>' }) + '</tr>').join('') + '</tbody></table></div>' : '') + '</div></section>' : '';
    return appHead('GenieBilling') + '<div class="pf gb" data-gbco="' + esc(co.handle) + '">' + switcher + stripeLine + '<h2 class="gbco">' + esc(co.name) + '</h2>' + rate + months + props + cards + inv + admin + '</div>';
  };
  document.addEventListener('click', async e => {
    if (!e.target.closest) return;
    const addB = e.target.closest('[data-gbadd]'), cardB = e.target.closest('[data-gbcard]'), payB = e.target.closest('[data-gbpay]'), makeB = e.target.closest('[data-gbmake]'), accB = e.target.closest('[data-gbaccount]'), box = e.target.closest('.gb');
    if (!box || !(addB || cardB || payB || makeB || accB)) return;
    e.preventDefault(); const co = box.dataset.gbco, btn = addB || cardB || payB || makeB || accB, fail = r => { btn.disabled = false; toast((r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again")); };
    if (addB) { btn.disabled = true; const r = await post('/api/geniebilling/card/start', { company: co }).catch(() => null); if (!r || !r.url) return fail(r); location.href = r.url; return; }      // Stripe's own page, where the card is entered
    if (cardB) {
      const what = cardB.dataset.do;
      // taking a card away is asked once more
      if (what === 'remove' && !(await sure(Tx('SayRemoveTheCardEndingIn3cde', "Remove the card ending in {}?", cardB.dataset.last4), Tx('SayRemoveIt', "Remove it"), Tx('SayItIsTakenOffThisSpaceAtStripeInvoicesAreChar8hr1', "It is taken off this {space} at {Stripe}. {Invoices} are charged to the cards left.")))) return;
      btn.disabled = true; const r = await post('/api/geniebilling/card', { company: co, card: cardB.dataset.gbcard, do: what, confirmed: what === 'remove' }).catch(() => null);
      if (!r || !r.ok) return fail(r); toast(what === 'remove' ? Tx('SayCardRemoved', "Card removed") : what === 'default' ? Tx('SayDefaultCardChanged', "Default card changed") : Tx('SayOrderChanged', "Order changed")); return render();
    }
    if (payB) {
      // a payment moves money: asked once more, with the amount
      if (!(await sure(Tx('SayPayNow62fh', "Pay {} now?", payB.dataset.amount), Tx('SayPayNow', "Pay now"), Tx('SayItIsChargedToTheDefaultCardThenToEachBackupI9r9e', "It is charged to the default card, then to each backup in turn until one is taken.")))) return;
      btn.disabled = true; const r = await post('/api/geniebilling/pay', { company: co, invoice: payB.dataset.gbpay, confirmed: true }).catch(() => null);
      if (!r || !r.ok) return fail(r); toast(r.paid ? Tx('SayPaid', "Paid") : Tx('SayNotPaid67ew', "Not paid: {}", r.said || Tx('SayEveryCardWasRefused58l3', "every card was refused"))); return render();
    }
    if (accB) {
      // it decides where money goes: asked once more
      if (!(await sure(Tx('SayChargeEverySpaceThroughThisStripeAccount4lxk', "Charge every {space} through this {Stripe} account?"), Tx('SayUseThisAccount', "Use this account"), Tx('SayCardsAddedFromNowOnAreKeptThereAndInvoicesAr1f4s', "Cards added from now on are kept there, and {invoices} are paid into it. Cards added at another account stay there and have to be added again."), true))) return;
      btn.disabled = true; const r = await post('/api/geniebilling/admin', { account: accB.dataset.gbaccount, confirmed: true }).catch(() => null); if (!r || !r.ok) return fail(r); toast(Tx('SaySpacesPayIntoThisAccountNow', "{Spaces} pay into this account now")); return render();
    }
    if (makeB) { btn.disabled = true; const r = await post('/api/geniebilling/admin', { make: true }).catch(() => null); if (!r || !r.ok) return fail(r); toast(r.made === 1 ? Tx('Say1InvoiceMade45am', "1 {invoice} made") : Tx('SayInvoicesMade0jus', "{} {invoices} made", n(r.made || 0))); return render(); }
  });
  document.addEventListener('change', async e => {
    const box = e.target.closest && e.target.closest('[data-gbauto]'); if (!box) return;
    const on = box.checked;
    // turning charging on moves money by itself each month: asked once more
    if (on && !(await sure(Tx('SayChargeInvoicesAutomatically1ef1', "Charge {invoices} automatically?"), Tx('SayTurnItOn', "Turn it on"), Tx('SayEachMonthsInvoicesAreChargedToEachSpacesCard5mpd', "Each month's {invoices} are charged to each {space}'s cards as soon as they are made, with no one pressing {[Pay now]}.")))) { box.checked = false; return; }
    box.disabled = true; const r = await post('/api/geniebilling/admin', { auto: on, confirmed: on }).catch(() => null);
    if (!r || !r.ok) { box.disabled = false; box.checked = !on; return toast((r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again")); }
    toast(on ? Tx('SayAutomaticChargingIsOn', "Automatic charging is on") : Tx('SayAutomaticChargingIsOff', "Automatic charging is off")); render();
  });

