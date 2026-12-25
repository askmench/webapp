  /* All Models, the index: every model on Mench in one table, ranked by total score, open to everyone. What is known of each
     is read from the ledger (apps/3895802.js); Artificial Analysis and Arena are named as the sources. An administrator
     connects the Artificial Analysis key here, and can have the sources read again. */
  const am = { sort: 'score', dir: -1, maker: '', data: null };
  // Artificial Analysis's three: "the intelligence score, the time per task score, the cost per task score ... Indicate that
  // it's a reference to that website": each column says so, and the sources below it
  const AM_AA = { iq: 1, tpt: 1, cpt: 1 };
  // the columns are the ledger's (@ModelsColumns, menus.js), in the order of its followers, each under its own name
  const amMoney = v => v === null || v === undefined ? '–' : '$' + (v >= 10 ? Math.round(v * 10) / 10 : Math.round(v * 100) / 100);
  // a model's price: $0 / $0 while it is free, with an asterisk where the free period has an end, which resting on it
  // tells, and the price after it; dashes where the price is not known
  const amPrice = m => {
    if (!m.free && (m.input === 0 && m.output === 0)) return '<span class="amfree">$0 <span class="dim">/</span> $0</span>';
    if (!m.free) return amMoney(m.input) + ' <span class="dim">/</span> ' + amMoney(m.output);
    const when = m.free.until ? new Date(m.free.until + 'T12:00:00').toLocaleDateString(undefined, { month: 'long', day: 'numeric', year: 'numeric' }) : '';
    // its promotion's own words, its day written out ("Free until December 15, 2026 (11:59 pm Pacific) ..."); else said here
    const say = m.promo ? m.promo.replace(m.free.until || '\u0000', when) : (when ? Tx('SayFreeUntil7ppb', "Free until {}.", when) : Tx('SayFree9znr', "Free.")) + (m.input || m.output ? ' ' + Tx('SayThenPer1MTokens8d26', "Then {} / {} per 1M tokens.", amMoney(m.input), amMoney(m.output)) : '');
    const star = when ? '<sup aria-hidden="true">*</sup>' : '';
    return '<span class="amfree" tabindex="0" title="' + esc(say) + '" aria-label="' + esc(say) + '">$0' + star + ' <span class="dim">/</span> $0' + star + '</span>';
  };
  // a model its maker shut down, or will: the day, and the model that answers in its place (apps/3895802.retired.js). On its own page, and in the index
  const amDay = d => new Date(d + 'T12:00:00Z').toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' }), amNext = u => '<a class="at" href="/@' + esc(u.handle) + '">' + esc(u.name) + '</a>';
  const shutLine = s => !s ? '' : '<p class="dim">' + (s.over ? s.next ? Hx('SayItsMakerShutItDownOnAnswersWhatReferencesIt9spy', "Its maker shut it down on {}. {} answers what references it.", esc(amDay(s.day)), amNext(s.next)) : Hx('SayItsMakerShutItDownOn7yhl', "Its maker shut it down on {}.", esc(amDay(s.day)))
    : s.next ? Hx('SayItsMakerShutsItDownOnAnswersWhatReferencesIt2rv2', "Its maker shuts it down on {}. {} answers what references it from then on.", esc(amDay(s.day)), amNext(s.next)) : Hx('SayItsMakerShutsItDownOn2cv3', "Its maker shuts it down on {}.", esc(amDay(s.day)))) + '</p>';
  const amRetired = list => !list.length ? '' : '<section class="ampromo"><h2>' + pic('RetiredOn', 'calendar-xmark') + Hx('SayRetiredModels', "Retired {models}") + '</h2><p class="hint">' + Hx('SayTheirMakersShutTheseDownSoNothingIsAskedOfTh48ps', "Their makers shut these down, so nothing is asked of them. {An intent} that references one is answered by the {model} that took its place.") + '</p><ul>'
    + list.map(m => '<li><a href="/@' + esc(m.h) + '">' + esc(m.name) + '</a><span>' + (m.next ? Hx('SayShutItDownOnAnswersInItsPlace6c6v', "{} shut it down on {}. {} answers in its place.", esc(m.app.who || m.app.name), esc(amDay(m.day)), amNext(m.next)) : Hx('SayShutItDownOn9mnu', "{} shut it down on {}.", esc(m.app.who || m.app.name), esc(amDay(m.day)))) + '</span></li>').join('') + '</ul></section>';
  const amSecs = v => v === null || v === undefined ? '–' : v >= 100 ? Math.round(v) + ' s' : (Math.round(v * 10) / 10) + ' s';
  const amCost = v => v === null || v === undefined ? '–' : '$' + (v >= 1 ? Math.round(v * 100) / 100 : v >= 0.01 ? Math.round(v * 1000) / 1000 : Math.round(v * 10000) / 10000);
