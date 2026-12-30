  // https://mench.com/@6287 Apps
  /* ---------- the code of an app comes when it is needed ----------
     What every page shares comes with the page (/app.js, the parts of page/). What is one app's own (apps/<id>.page*.js, and its styles, apps/<id>.css) comes by itself (/app.<id>.js, /app.<id>.css), once, as the first of these asks for it:

       a page of it is opened          the app a view is written in is brought before it is drawn (viewAt)
       something it does is called     late('taskOpen', tag): the app comes, and the function is called. What late gives is a promise of what the function gives
       something it answers is pressed a button that another part drew: the app comes, and the press is given again
       its page asks for a script      come('7663199.browser'): a script of an app that is needed only now and then (apps/<id>.browser.js) comes by itself in the same way

     An app whose code says a name of another app's, and not through late, has that one come along with it: page/needs.json says which (parts.test.js says where one is missing, or needed no more).
     The server says what is where as it sends the page (PARTS, from pageparts.js): the app of each view, of each function that is called late, and of each thing that can be pressed. A page that is
     open while the site is updated may ask for the code of an app that is another since: the server says so, and the page is loaded anew, at the address it is on. */
  const PARTS = window.MENCH_PARTS || { v: {}, css: [], views: {}, calls: {}, press: {}, needs: {} }, HERE = new Map(), coming = new Map();      // HERE: the apps that have come, each with what it does for others
  const came = (id, does) => { HERE.set(id, does); };          // the last line of an app's code, as it is sent (pageparts.js)
  // the styles of an app that has some of its own come with its code, in the colors the page wears. An address that opened on the app has them in its head already (codeOf in server.js)
  const dress = id => PARTS.css.includes(id) && !document.querySelector('link[href^="/app.' + id + '.css"]') && new Promise(done => { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = '/app.' + id + '.css?v=' + PARTS.v[id] + ((LEGEND.look || '').match(/-.*$/) || [''])[0]; l.onload = l.onerror = done; document.head.appendChild(l); });
  const justNow = () => performance.now() < 20000 && (performance.getEntriesByType('navigation')[0] || {}).type === 'reload';
  function come(id) {
    if (coming.has(id)) return coming.get(id);
    const s = document.createElement('script'); s.src = '/app.' + id + '.js?v=' + PARTS.v[id] + (PARTS.t && PARTS.t[id] ? '-' + PARTS.t[id] : '');
    const worn = dress(id), got = new Promise((done, fail) => {
      s.onload = () => HERE.has(id) ? done() : fail(new Error(Tx('SayThatDidNotLoad', "That did not load")));
      s.onerror = async () => {
        coming.delete(id); s.remove();
        const r = await fetch(s.src).catch(() => null);
        if (r && r.status === 409 && !justNow() && !document.querySelector('dialog[open]')) return location.reload();      // (not where that was done a moment ago, nor under a window somebody may be writing in)
        fail(new Error(r && r.status === 409 ? Tx('SayTheSiteWasUpdatedLoadThisPageAgain8wna', "The site was updated. Load this page again") : Tx('SayTheServerDidNotAnswer', "The server did not answer")));
      };
    });
    const both = Promise.all([got, worn]); coming.set(id, both); document.head.appendChild(s); return both;
  }
  // an app, by its number, by a view of it or by something it does; with what it needs. The bar at the very top shows while one is on its way (pageBar shows it after a tenth of a second)
  async function bring(what, quiet) {
    const all = new Set(), add = id => { if (id && !all.has(id)) { all.add(id); (PARTS.needs[id] || []).forEach(add); } }; add(PARTS.views[what] || PARTS.calls[what] || (PARTS.v[what] ? what : ''));
    const ask = [...all].filter(id => !HERE.has(id)); if (!ask.length) return;
    if (!quiet) pageBar(true); try { await Promise.all(ask.map(come)); } finally { if (!quiet) pageBar(false); }
  }
  async function late(name, ...args) {
    try { await bring(name); } catch (e) { toast(e.message); throw e; }
    return HERE.get(PARTS.calls[name])[name](...args);
  }
  // The window an intent is written in (apps/44403.page.window.js) is opened from everywhere: { edit }, { reply }, { text }, or nothing. For a member it comes by itself, with what its menus list, once the page they opened stands
  const composer = o => late('writeOpen', o); let ahead = () => { ahead = () => {}; setTimeout(() => bring('refData', true).then(() => late('refData'), () => { /* it comes as it is asked for */ }), 200); };
  // the view a page is drawn by: the one of its app, which is brought first, or the home page
  async function viewAt(name) { if (!views[name]) await bring(PARTS.views[name] ? name : 'home'); return views[name] || views.home; }
  // A press on something an app answers that has not come yet. It is held, the app comes, and it is given again: by then the app hears it as it hears any other
  const answers = el => { for (let x = el instanceof Element ? el : null; x; x = x.parentElement) for (const a of x.getAttributeNames()) { const id = PARTS.press[a]; if (id && !HERE.has(id)) return id; } return ''; };
  for (const kind of ['click', 'submit', 'change']) document.addEventListener(kind, e => {
    const id = answers(e.target); if (!id) return; e.preventDefault(); e.stopImmediatePropagation(); const on = e.target;
    bring(id).then(() => { if (!on.isConnected) return; if (kind === 'submit') on.requestSubmit(e.submitter && e.submitter.isConnected ? e.submitter : undefined); else on.dispatchEvent(kind === 'click' ? new MouseEvent('click', e) : new Event(kind, { bubbles: true, cancelable: true })); }, x => toast(x.message));
  }, true);
