  /* Pricing (Shervin, 9, 18 and 22 December 2026; pricing.js, whose name this part shares until the app has its number): the homes,
     the least booked first, with their coming nights beside the market and what they ask for a night. Its tabs, columns and
     flags are lists of the ledger (@PricingTabs, @PricingColumns, @PricingFlags). It changes no price. */
  const prc = { tab: 'all' };
  const prPct = v => v === null || v === undefined ? '' : n(v) + '%';
  views.pricing = async () => {
    document.title = W('Pricing') + ' | ' + SITE.name;
    if (!ME) return signInFirst();
    const r = await get('/api/pricing');
    if (r && r.loading) return pfLoading('Pricing', 'pricing', r);
    if (!r || r.none) return pfNone('Pricing');
    if (!r.ok) return appHead('Pricing') + empty(Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"), esc(r.error || ''));
    const market = (is, was) => prPct(is) + (was === null || was === undefined ? '' : '<small' + (was - is >= 10 ? ' class="prlow"' : '') + '>' + Hx('SayMarket9ovb', "market {}", prPct(was)) + '</small>');
    const cells = { booked30: x => market(x.booked30, x.market), free: x => n(x.free), booked7: x => market(x.booked7, x.market7), base: x => x.base ? esc(pfMoney(x.base, x.cur)) + (x.recommended ? '<small' + (x.flags.includes('base') ? ' class="prlow"' : '') + '>' + Hx('SayRecommended0kbs', "recommended {}", esc(pfMoney(x.recommended, x.cur))) + '</small>' : '') : '',
      range: x => x.min || x.max ? esc(pfMoney(x.min, x.cur)) + (x.max ? '<small>' + Hx('SayTo8yns', "to {}", esc(pfMoney(x.max, x.cur))) + '</small>' : '') : '', last: x => esc(pfDay(x.last)) };
    const cols = menuChoices('PricingColumns').filter(e => cells[e.key]), rows = r.rows.filter(x => prc.tab !== 'look' || x.flags.length);
    const tabs = '<nav class="chips">' + menuChoices('PricingTabs').map(e => '<a href="#" data-prtab="' + esc(e.key) + '"' + (prc.tab === e.key ? ' aria-current="page"' : '') + '>' + esc(e.name) + (e.key === 'look' && r.look ? ' <i>' + n(r.look) + '</i>' : '') + '</a>').join('') + '</nav>';
    return appHead('Pricing') + '<div class="pf ex nu">' + tabs + '<p class="nuhead prhead"><b>' + Hx('SayOfTheNext30NightsAreBooked8vul', "{} of the next 30 nights are booked", prPct(r.booked30)) + '</b><small>'
      + [r.market === null ? '' : Hx('SayMarket51ld', "Market {}", prPct(r.market)), Hx('SayFreeNightsInHomes587m', "{} free nights in {} homes", n(r.free), n(r.homes))].filter(Boolean).join(' · ') + '</small></p>'
      + (r.error ? '<p class="nunote">' + Hx('SayYourPricingToolWasNotRead0dag', "Your pricing tool was not read: {}", esc(r.error)) + '</p>' : '')
      + (rows.length ? '<div class="nuwrap"><table class="nutable"><thead><tr><th>' + Hx('SayHome', "Home") + '</th>' + cols.map(e => '<th title="' + esc(e.about || '') + '">' + esc(e.name) + '</th>').join('') + '</tr></thead><tbody>'
        + rows.map(x => '<tr><td>' + nuHome(x) + (x.homes > 1 ? '<small>' + Hx('SayHomes9t0m', "{} homes", n(x.homes)) + '</small>' : '') + x.flags.map(f => '<span class="tdchip tdwarn" title="' + esc((menuChoices('PricingFlags').find(e => e.key === f) || {}).about || '') + '">' + esc(menuSay('PricingFlags', f)) + '</span>').join(' ') + '</td>' + cols.map(e => '<td>' + cells[e.key](x) + '</td>').join('') + '</tr>').join('') + '</tbody></table></div>'
        : '<p class="nunote">' + Hx('SayNothingNeedsALook70wm', "Nothing needs a look.") + '</p>') + '</div>';
  };
  document.addEventListener('click', e => { const t = e.target.closest && e.target.closest('[data-prtab]'); if (t) { e.preventDefault(); prc.tab = t.dataset.prtab; render(); } }, true);
