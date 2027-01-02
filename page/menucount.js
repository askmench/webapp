  // https://mench.com/@7950527 Numbers in the Left Menu
  /* ---------- the number beside each entry of the left menu (apps/7950527.js) ----------
     The server says what each entry counts, by the handle its app was born with; the page asks for the entries it drew and draws each number at
     the entry's right edge (on the icon's corner when the menu is folded; in a phone's bar only what is new). It asks as a page is drawn, at once
     after whatever it writes (post, page/start.js), and as soon as Mench moved, which it hears within a second or within five (sync, page/current.js): the
     server counts again only what may have changed, and says when to ask once more. So no number waits for the page to be loaded again. Every number is the same gray. A 0 is not shown, beside an entry
     or a tab: a number is there where there is something. A number that could not be read shows nothing. A large number is
     shortened, whole where the pointer rests. `kinds` says what each is: 'new' what waits, 'total' how many there are, 'share' a share of a hundred, in
     percent, 'dollars' a sum in US dollars; `made` what one is made of, in words, where its reader says so; `means` what it counts, in words, and `said` the mark of those words: the server says them again once one of them changed.
     `at`: when each was asked for, or, where the server gave it as it was while it counts it anew (`late`), when it was before. What was changed here since then, a task finished or a conversation done, is counted on top of it at once
     (counts, page/atonce.js). */
  const numsNone = () => ({ counts: {}, kinds: {}, made: {}, means: {}, said: '', at: {} });
  let menuNumsGot = numsNone(), menuNumsWho = 0;
  const numNow = k => { const g = menuNumsGot, v = g.counts[k]; return Number.isFinite(v) ? undone.reduce((sum, c) => sum + (c.counts && c.counts[k] && (!c.told || c.told > (g.at[k] || 0)) ? c.counts[k] : 0), v) : v; };
  const nums = { busy: false, more: false, next: 0, mark: 0, first: 0 };      // asked for just now; asked for again meanwhile; the clock for the next time; when the member last did something, as the server knew it when it last answered, and when it first did
  // these numbers as the server gave them last: a page that waits says them, and hears once one of what its member has to do is another (page/current.js). None while they are asked for
  const numsWaiting = () => (nums.busy ? {} : Object.fromEntries([...new Set([...document.querySelectorAll('[data-mkey]')].map(a => a.dataset.mkey))].filter(k => Number.isFinite(menuNumsGot.counts[k])).map(k => [k, menuNumsGot.counts[k]])));
  const partNums = {};                                       // the numbers of the tabs that are parts of the app in front (page/start.js), as its page read them last: { a tab's key: its number }
  function menuPaint() {
    const g = menuNumsGot, says = (el, what, v) => { if (el[what] === v) return; el[what] = v; if (el.closest('#main .apptabs')) wider = true; }; let wider = false;      // (only what is another one is written: this follows every press)
    document.querySelectorAll('[data-mkey]').forEach(a => {
      const k = a.dataset.mkey, b = a.querySelector('[data-mnum]'); if (!b) return;
      const v = ME ? numNow(k) : null; if ('whileany' in a.dataset) says(a, 'hidden', !Number.isFinite(v));      // (a tab that is there only while it has something, which its number says: none at all, not even 0, where there is nothing. WHILE_ANY, page/start.js)
      const isNew = g.kinds[k] === 'new', share = g.kinds[k] === 'share' ? '%' : '', usd = g.kinds[k] === 'dollars', inBar = !!a.closest('#tabbar');
      says(b, 'hidden', !Number.isFinite(v) || !v || (inBar && !isNew));
      if (b.hidden) return;
      says(b, 'textContent', inBar && v > 99 ? '99+' : k[0] === '/' ? n(v) : share ? v + share : usd ? shortUSD(v) : shortNum(v)); b.classList.toggle('new', isNew); b.classList.toggle('usd', usd);
      // where the pointer rests: what the number is, in words, and the whole number
      const means = g.means[k] || (k[0] === '/' && g.means['/']) || '', said = (means ? means + ': ' : '') + (usd ? wholeUSD(v) : Number(v).toLocaleString() + share) + (g.made[k] ? ' (' + g.made[k] + ')' : '');
      if (b.title !== said) { b.title = said; b.setAttribute('aria-label', said); }
    });
    document.querySelectorAll('#main .apptabs [data-part]').forEach(b => { const v = partNums[b.dataset.part]; says(b, 'hidden', !Number.isFinite(v) || !v); if (!b.hidden) { says(b, 'textContent', shortNum(v)); b.title = v.toLocaleString(); } const a = b.closest('[data-whileany]'); if (a) says(a, 'hidden', !Number.isFinite(v)); });
    const row = document.querySelector('#main .apptabs'); if (wider || (row && row.dataset.at === undefined)) tabInSight();
  }
  async function menuNums() {
    if (!ME) return;
    if (menuNumsWho !== ME.id) { menuNumsGot = numsNone(); menuNumsWho = ME.id; }
    if (nums.busy) { nums.more = true; return; }              // one question at a time: what changed meanwhile is asked about as soon as this one is answered
    const keys = [...new Set([...document.querySelectorAll('[data-mkey]')].map(a => a.dataset.mkey).filter(Boolean))];
    if (!keys.length) return;
    clearTimeout(nums.next); nums.busy = true; nums.more = false;
    const who = ME.id, at = Date.now(), r = await ask('/api/menucounts?for=' + keys.map(encodeURIComponent).join(',') + '&day=' + pfToday() + '&said=' + menuNumsGot.said);
    nums.busy = false;
    // (what is written one thing after another is counted after each, with as long a rest as the counting took)
    nums.next = setTimeout(() => { if (!document.hidden) menuNums(); }, nums.more ? Math.min(1000, Date.now() - at) : (r && r.again) || 60000);
    if (!r || !r.counts || !ME || ME.id !== who) return;
    Object.assign(menuNumsGot.counts, r.counts); for (const k of Object.keys(r.counts)) if (!(r.late || []).includes(k)) menuNumsGot.at[k] = at; Object.assign(menuNumsGot.kinds, r.kinds || {}); Object.assign(menuNumsGot.made, r.made || {}); if (r.means) Object.assign(menuNumsGot, { means: r.means, said: r.said });
    menuPaint(); nums.mark = r.mark || 0; nums.first = nums.first || nums.mark; footAgain(); waitNums();
  }
  document.addEventListener('visibilitychange', () => { if (!document.hidden) menuNums(); });      // back at a page that was out of sight
  // the page was just drawn: each tab of its app, and whatever else on it says one of these numbers, says it, the ones known at once and the rest once they are asked for
  function tabsDrawn() {
    const said = [...document.querySelectorAll('#main [data-mkey]')]; if (!said.length && !document.querySelector('#main .apptabs')) return;
    menuPaint(); if (said.some(a => !(a.dataset.mkey in menuNumsGot.counts))) menuNums(); partsDrawn();
  }
  /* The parts of an app are counted by its own page. Where an app that stands among them is the one open (Projects, in People), that page may not have been drawn yet: the app is asked then how many each of
     its parts holds, once. It comes behind the page that is open, and so is there for the next press */
  const partsRead = { people: () => bring('pfPeopleNums', true).then(() => late('pfPeopleNums')) }, partsDue = new Set();
  function partsDrawn() {
    const app = overOf(route()[0]), of = partsRead[app]; if (!of || partsDue.has(app) || [...document.querySelectorAll('#main .apptabs [data-part]')].every(b => b.dataset.part in partNums)) return;
    partsDue.add(app); of().then(menuPaint, () => partsDue.delete(app));      // (no answer: asked again as the next page is drawn. One that is said to have no number is not asked about again)
  }
  // Where that row is wider than the page the open tab stands in its middle, and again as the numbers widen it, until the reader moves the row
  function tabInSight() {
    const row = document.querySelector('#main .apptabs'), on = row && row.querySelector('[aria-current]'); if (!on || (row.dataset.at && Math.abs(row.scrollLeft - row.dataset.at) > 1)) return;
    row.scrollLeft = on.offsetLeft - row.offsetLeft + (on.offsetWidth - row.clientWidth) / 2; row.dataset.at = row.scrollLeft;
  }
