  /* Payout Monitor (born @Reconciliation, apps/7930782.js): what is still to come of one reservation, and of one listing, in the window of each (apps/3900264.page.js, apps/3900242.page.js), which leaves room for it. It says what Payout Monitor
     says (GET /api/reconciliation/owed): how much, how it stands, by which skill it is due, or none comes. Whoever may not read what the host is paid for it sees no such part */
  const rnBoxStay = s => '<p class="rnbx"><b>' + esc(rnMoney(s.stand === 'paid' ? s.cents : s.stand === 'never' ? 0 : s.left, s.cur)) + '</b><span class="rn-' + s.stand + '">' + (s.note !== undefined ? Hx('SaySettled2151', "settled: {}", esc(s.note)) : rnStand(s)) + '</span></p>'
    + (s.rule && s.stand !== 'paid' ? '<p class="hint">' + (s.stand === 'never' ? Hx('SayNoPayoutComesByTheSkill4b6t', "No payout comes, by the {skill} {}", rnSkill(s.rule)) : Hx('SayItIsDueByTheSkill1nfn', "It is due by the {skill} {}", rnSkill(s.rule))) + '</p>' : '')
    + (s.did && s.stand !== 'paid' ? '<p class="hint">' + rnDid(s.did) + '</p>' : '')
    + '<p class="pfbtns"><button type="button" class="btn small line" data-rnstay="' + esc(s.h) + '">' + pic('Reconciliation') + '<span>' + Hx('SayOpenItsPayout', "Open its payout") + '</span></button></p>';
  function rnBoxListing(x) {
    const its = menuChoices('PayoutStands').filter(e => x.when[e.key] && x.when[e.key].n);
    return (its.length ? '<p class="pfchips rnsws">' + its.map(e => '<a class="pfchip rnsw-' + e.key + '" href="' + esc(appOn('reconciliation', '', { owed: e.key + '@' + x.h })) + '">' + esc(e.name) + ' <b>' + x.when[e.key].own.map(o => esc(rnMoney(o.cents, o.cur))).join(' + ') + '</b> <i>' + n(x.when[e.key].n) + '</i></a>').join('') + '</p>' : '<p class="dim">' + (x.days === 'all' ? Hx('SayNothingIsStillToComeOfItsReservations1z0y', "Nothing is still to come of its {reservations}.") : Hx('SayNothingIsStillToComeOfItsReservationsOfTheLa1wmt', "Nothing is still to come of its {reservations} of the last {} days, and of the ones ahead.", n(x.days))) + '</p>')
      + (x.before ? '<p class="hint">' + (x.before === 1 ? Hx('Say1OlderReservationHasABalanceLeftToo6vl7', "1 older {reservation} has a balance left too.") : Hx('SayOlderReservationsHaveABalanceLeftToo4smi', "{} older {reservations} have a balance left too.", n(x.before))) + '</p>' : '');
  }
  async function rnBox(what, h) {
    const r = await ask('/api/reconciliation/owed?' + what + '=' + encodeURIComponent(h)).catch(() => null), box = $('rnbox'); if (!box || box.dataset.rnbox !== h || !r || !r.ok || r.none) return;
    box.innerHTML = '<h3>' + pic('Reconciliation') + ' ' + esc(W('Reconciliation')) + '</h3>' + (r.stay ? rnBoxStay(r.stay) : rnBoxListing(r.listing)); box.hidden = false;
  }
