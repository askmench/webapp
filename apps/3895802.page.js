  /* All Models, the index (Shervin, 9 December, 11:09 pm): every model on Mench in one table, ranked by total score,
     open to everyone. What is known of each is read from the ledger (apps/3895802.js); Artificial Analysis and Arena are named
     as the sources. An administrator connects the Artificial Analysis key here, and can have the sources read again. */
  const am = { sort: 'score', dir: -1, maker: '', data: null };
  // Artificial Analysis's three (Shervin, 14 December 2026, 12:07 am): "the intelligence score, the time per task score, the
  // cost per task score ... Indicate that it's a reference to that website": each column says so, and the sources below it
  const AM_AA = { iq: 1, tpt: 1, cpt: 1 };
  const AM_COLS = [['rank', () => Tx('SayRank', "Rank")], ['name', () => Tx('SayModel', "Model")], ['score', () => Tx('SayTotalScore', "Total score")], ['released', () => W('ReleasedOn')], ['arena', () => W('ArenaScore')],
    ['iq', () => W('IntelligenceIndex')], ['tpt', () => W('TimePerTask')], ['cpt', () => W('CostPerTask')],
    ['input', () => Tx('SayPricePer1MTokens1s2u', "Price per 1M tokens")]];      // (the Intelligence Index, Best Answer, cost per task, latency and output speed were taken out on 13 December: no model had any of them)
  const amMoney = v => v === null || v === undefined ? '–' : '$' + (v >= 10 ? Math.round(v * 10) / 10 : Math.round(v * 100) / 100);
  // a model's price (Shervin, 13 December 2026, 11:57 pm): $0 / $0 while it is free, with an asterisk where the free period
  // has an end, which resting on it tells, and the price after it; dashes where the price is not known
  const amPrice = m => {
    if (!m.free && (m.input === 0 && m.output === 0)) return '<span class="amfree">$0 <span class="dim">/</span> $0</span>';
    if (!m.free) return amMoney(m.input) + ' <span class="dim">/</span> ' + amMoney(m.output);
    const when = m.free.until ? new Date(m.free.until + 'T12:00:00').toLocaleDateString(undefined, { month: 'long', day: 'numeric', year: 'numeric' }) : '';
    // its promotion's own words, its day written out ("Free until December 15, 2026 (11:59 pm Pacific) ..."); else said here
    const say = m.promo ? m.promo.replace(m.free.until || '\u0000', when) : (when ? Tx('SayFreeUntil7ppb', "Free until {}.", when) : Tx('SayFree9znr', "Free.")) + (m.input || m.output ? ' ' + Tx('SayThenPer1MTokens8d26', "Then {} / {} per 1M tokens.", amMoney(m.input), amMoney(m.output)) : '');
    const star = when ? '<sup aria-hidden="true">*</sup>' : '';
    return '<span class="amfree" tabindex="0" title="' + esc(say) + '" aria-label="' + esc(say) + '">$0' + star + ' <span class="dim">/</span> $0' + star + '</span>';
  };
  const amSecs = v => v === null || v === undefined ? '–' : v >= 100 ? Math.round(v) + ' s' : (Math.round(v * 10) / 10) + ' s';
  const amCost = v => v === null || v === undefined ? '–' : '$' + (v >= 1 ? Math.round(v * 100) / 100 : v >= 0.01 ? Math.round(v * 1000) / 1000 : Math.round(v * 10000) / 10000);
