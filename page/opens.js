  // https://mench.com/@3904955 Mench Tests
  /* ---------- how long an app takes to open ----------
     What somebody waits for is known here alone. So each time an app is opened it is taken from the press that leads there, or from when the address was opened where it is the first page of a visit, until what it shows stands: nothing turns
     in its middle any more (.pageload), as it is painted. Where that took longer than @MillisecondsAnAppMayTakeToOpen says the server is told which app, how long, and whether it was the first page, without the cookie that says who is signed in
     (unnamed, page/broke.js; apps/3904955.slow.js). Nobody waited for a page that was out of sight meanwhile, left before it stood, or open for a minute: these are not told. Nor are those of somebody who is not signed in, since how
     often they open an app is known nowhere */
  let visited = false;                                       // whether this visit had its first page
  function watchOpening(app, mine) {
    const first = !visited, nav = first ? performance.getEntriesByType('navigation')[0] : null, from = first ? (nav && nav.activationStart) || 0 : performance.now(), may = Number(decides('MillisecondsAnAppMayTakeToOpen')) || Infinity; let out = document.hidden; visited = true;
    document.addEventListener('visibilitychange', () => { out = true; }, { once: true });
    const took = () => Math.round(performance.now() - from), gone = () => out || mine !== turn || took() > 60000;
    return function stands() {
      if (gone()) return; if (document.querySelector('#main .pageload')) return void setTimeout(stands, 50);
      requestAnimationFrame(() => { const ms = took(); if (!gone() && ME && app && ms > may) unnamed('/api/slow', { app, ms, first }); });
    };
  }
