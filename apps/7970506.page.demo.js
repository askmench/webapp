  // https://mench.com/@7970506 Genie Home
  /* The demo (apps/7970506.demo.js): while somebody looks at homes that are made up, every page says so at its foot, beside the way to homes of their own and the way out. Each is an address the server answers (target: a press on a link without one is taken by the page itself, page/current.js) */
  function demoBar() {
    const has = $('demobar'); if (!ME || !ME.demo) { if (has) has.remove(); return; } if (has) return;
    document.body.insertAdjacentHTML('beforeend', '<aside class="demobar" id="demobar"><span>' + Hx('SayTheseHomesTheirGuestsAndTheNumbersAreMadeUp3ao3', "These homes, their {guests} and the numbers are made up.") + '</span><a class="btn small" target="_self" href="/demo/leave?join">' + Hx('SayBeginWithYourOwnHomes', "Begin with your own homes") + '</a><a class="btn small line" target="_self" href="/demo/leave">' + Hx('SayLeaveTheDemo', "Leave the demo") + '</a></aside>');
  }
