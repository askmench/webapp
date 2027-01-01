// https://mench.com/@3904759 Left Menu
// The left menu, pressed through in Safari on an iPhone. What Mench is, in full: https://mench.com/about
//
//   node tools/iphone.js begin <the address of a driver> [the number of a simulator]      a session with Safari on that iPhone, kept for the next line
//   node tools/iphone.js press <the address of a site> <a file its log is written to>      a new Mench (the app Fork) that nobody joined yet: its first person signs up, and so becomes its administrator
//
// What a person does with the menu on a phone is done here with a finger, on the screen of an iPhone as Apple's simulator draws it: the bar at the foot, its strip moved sideways, a page opened from it, the whole menu
// pulled up, and the window that changes it. GitHub does this every night (.github/workflows/iphone.yml), and Mench Tests says what did not work (@TestMenuOnAnIPhone). Safari is spoken to as every browser can be, by
// the WebDriver of the W3C, so the same runs in Chrome: node tools/iphone.js begin http://127.0.0.1:9515 chrome
'use strict';
const ELEMENT = 'element-6066-11e4-a52e-4f735466cecf', WAIT = 20000, MANY = 9 /* apps in a menu: more than the widest iPhone has room for, seven and a half */, sleep = ms => new Promise(r => setTimeout(r, ms));

// What the driver says where the iPhone, and not the page, is what is missing (the W3C's own codes). It is no fault of the menu: nothing more is tried, and nothing is said of it
const GONE = new Set(['invalid session id', 'session not created', 'no such window']), gone = e => Object.assign(e, { gone: true });
// The ways to a press, the surest first: what the driver is told goes down, and whether it is lifted by a request of its own
const WAYS = [{ as: 'mouse', apart: true }, { as: 'touch', apart: true }, { as: 'touch', apart: false }];

/** A browser, by the address of its driver and the session that was begun there @param {{ at: string, id?: string, is?: any, wants?: any, beat?: number }} held `wants`: what it has to be, where a session is begun; `beat`: how long it is waited between two looks at what the page felt */
async function browser({ at, id, is, wants, beat = 150 }) {
  const ask = async (method, path, body, wait = 180000) => { let x; try { x = await (await fetch(at + path, { method, headers: { 'content-type': 'application/json' }, body: method === 'POST' ? JSON.stringify(body || {}) : undefined, signal: AbortSignal.timeout(wait) })).json(); } catch (e) { throw gone(new Error('the iPhone does not answer: ' + e.message)); }
    if (x.value && x.value.error) { const e = new Error(x.value.error + ': ' + String(x.value.message).split('\n')[0]); throw GONE.has(x.value.error) ? gone(e) : e; } return x.value; };
  const begin = async () => { ({ sessionId: id, capabilities: is } = await ask('POST', '/session', { capabilities: { alwaysMatch: wants } })); }, on = (method, path, body, wait) => ask(method, '/session/' + id + path, body, wait); if (!id) await begin();
  const run = (js, ...args) => on('POST', '/execute/sync', { script: js, args });
  /** what `js` says, once it says something */
  const until = async (what, js, ...args) => { const t0 = Date.now(); for (let last = null; ;) { try { const v = await run(js, ...args); if (v) return v; last = null; } catch (e) { if (e.gone) throw e; last = e; } if (Date.now() - t0 > WAIT) throw new Error(what + (last ? ' (' + last.message + ')' : '')); await sleep(200); } };
  /* A press. Each driver has a way of its own to it, so the first one is given on a sheet laid over the page, where it does nothing, in one way after the other until the page felt the whole of it: a finger that goes down and comes
     up, and a click. Safari's makes a touch of what it is told a mouse does, and lifts the finger only where that is asked for by itself. It also puts it higher by as much as the page is scrolled: so a page stands at its top first */
  const last = { at: '', felt: /** @type {any[]} */ ([]) }; let way = null, tried = 0;
  const given = async ({ as, apart }, p) => {
    const at = { x: Math.round(p.x), y: Math.round(p.y) }, act = (...actions) => on('POST', '/actions', { actions: [{ type: 'pointer', id: 'finger', parameters: { pointerType: as }, actions }] }, 40000), up = { type: 'pointerUp', button: 0 }, down = [{ type: 'pointerMove', duration: 0, origin: 'viewport', ...at }, { type: 'pointerDown', button: 0 }, { type: 'pause', duration: 60 }];
    last.at = at.x + ',' + at.y; last.felt = []; await run(READS.feel); try { if (apart) { await act(...down); await act(up); } else await act(...down, up); } finally { await on('DELETE', '/actions', null, 40000).catch(e => { if (e.gone) throw e; }); }
    for (let i = 0; i < 10; i++) { const felt = await run(READS.felt); if (!felt) return true; last.felt = felt; if (felt.some(f => f.what === 'click')) return true; await sleep(beat); } return false; };      // (nothing is kept of it: another page stands there by now)
  const tap = async p => {
    while (!way) { const how = WAYS[tried++]; if (!how) throw gone(new Error('the iPhone takes no finger in any way that is known')); await run(READS.cover); try { if (await given(how, { x: 150, y: 300 })) way = how; } catch (e) { if (e.gone) throw e; } finally { await run(READS.bare).catch(() => {}); } }
    if (!(await given(way, p))) throw gone(new Error('the iPhone gave no whole press at ' + last.at + ': what was felt is ' + (last.felt.map(f => f.what).join(', ') || 'nothing'))); };      // (the page cannot be blamed for what it was not told)
  /* Nearly all of it is played by the page itself, with what a finger would say to it, at the place where the finger would be and on whatever stands there. Safari's driver waits for ever at a finger that moves, and sooner or later
     at one that presses, and then nothing more can be asked of it: so the iPhone's own finger (`tap`) comes last */
  const poke = async p => { last.at = Math.round(p.x) + ',' + Math.round(p.y); await run(READS.feel); await run(READS.poke, p); last.felt = await run(READS.felt) || []; };
  const pull = async (places, ms) => { last.at = places.map(p => Math.round(p.x) + ',' + Math.round(p.y)).join(' '); await run(READS.feel); await run(READS.pull, places, ms); await until('the pull did not end', 'return window.PULLED'); last.felt = await run(READS.felt) || []; };
  return { at, get id() { return id; }, get is() { return is; }, wants, run, until, tap, poke, pull, last, get way() { return way; }, again: async () => { await on('DELETE', '', null, 30000).catch(() => {}); await begin(); }, go: url => on('POST', '/url', { url }), cookie: (name, value) => on('POST', '/cookie', { cookie: { name, value, path: '/', httpOnly: true, secure: false } }), picture: () => on('GET', '/screenshot'), end: () => on('DELETE', '', null, 30000) };
}

// what is read of the page as it stands. `bar`: the bar and its strip; each entry by where it leads, and how much of it is in sight; `fits`: whether there is room for all of them at once
const READS = {
  // what the page feels of a finger, from now on and until it is read
  feel: `if (!window.FELT) { for (const t of ['pointerdown', 'pointermove', 'pointerup', 'pointercancel', 'click']) document.addEventListener(t, e => { if (window.FELT.length < 60) window.FELT.push({ what: t, x: Math.round(e.clientX), y: Math.round(e.clientY), on: e.target.id || e.target.getAttribute('class') || e.target.tagName }); }, { capture: true, passive: true }); } window.FELT = []; if (scrollY) scrollTo(0, 0); return true;`,
  // a sheet over all of it, and the page without it
  cover: "const d = document.createElement('div'); d.id = 'laidover'; d.style.cssText = 'position: fixed; inset: 0; z-index: 2147483647; background: #fff'; document.body.append(d); return true;",
  bare: "const d = document.getElementById('laidover'); if (d) d.remove(); return true;",
  // a press on what stands at a place
  poke: `const [p] = arguments, on = document.elementFromPoint(p.x, p.y) || document.body, how = { bubbles: true, cancelable: true, composed: true, clientX: p.x, clientY: p.y, button: 0 }, by = { ...how, pointerId: 9, pointerType: 'touch', isPrimary: true };
    on.dispatchEvent(new PointerEvent('pointerdown', { ...by, buttons: 1 })); on.dispatchEvent(new PointerEvent('pointerup', by)); on.dispatchEvent(new MouseEvent('click', { ...how, detail: 1 })); return true;`,
  // a finger that goes down at the first place, over the others, and up, within so many milliseconds
  pull: `const [places, ms] = arguments, legs = places.length - 1, t0 = performance.now(), say = (what, p) => (document.elementFromPoint(p.x, p.y) || document.body).dispatchEvent(new PointerEvent(what, { bubbles: true, cancelable: true, composed: true, pointerId: 9, pointerType: 'touch', isPrimary: true, button: what === 'pointermove' ? -1 : 0, buttons: what === 'pointerup' ? 0 : 1, clientX: p.x, clientY: p.y }));
    window.PULLED = false; say('pointerdown', places[0]); const go = () => { const t = Math.min(1, (performance.now() - t0) / ms) * legs, i = Math.min(legs - 1, Math.floor(t)), a = places[i], b = places[i + 1]; say('pointermove', { x: a.x + (b.x - a.x) * (t - i), y: a.y + (b.y - a.y) * (t - i) }); if (t < legs) setTimeout(go, 16); else { say('pointerup', b); window.PULLED = true; } }; setTimeout(go, 16); return true;`,
  felt: 'return window.FELT || null;',
  // the first of these that is in sight, brought into the middle of what it scrolls in where it is not
  box: `const all = [...document.querySelectorAll(arguments[0])].filter(e => e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden' && !e.disabled), e = all[0]; if (!e) return null; let r = e.getBoundingClientRect(); if (r.top < 0 || r.bottom > innerHeight) { e.scrollIntoView({ block: 'center' }); r = e.getBoundingClientRect(); }
    return { x: r.left + r.width / 2, y: r.top + r.height / 2, left: r.left, right: r.right, top: r.top, bottom: r.bottom, tall: innerHeight, says: (e.closest('li') || e).textContent.trim() };`,
  bar: `const bar = document.getElementById('tabbar'), strip = document.getElementById('tabstrip'); if (!bar || !strip || !strip.children.length) return null;
    const b = bar.getBoundingClientRect(), s = strip.getBoundingClientRect(), side = e => e.getBoundingClientRect().left, view = window.visualViewport ? visualViewport.height : innerHeight, seen = e => { const r = e.getBoundingClientRect(); return Math.max(0, Math.min(r.right, s.right, innerWidth) - Math.max(r.left, s.left)) / r.width; };
    return { foot: Math.round(view - b.bottom), wide: innerWidth, over: document.documentElement.scrollWidth - innerWidth, from: s.left, always: [...bar.children].filter(e => e !== strip && e.offsetWidth).sort((a, b) => side(a) - side(b)).map(e => ({ own: /^\\/@/.test(e.getAttribute('href')), makes: e.hasAttribute('data-compose'), left: side(e), right: e.getBoundingClientRect().right, w: e.getBoundingClientRect().width })), moved: strip.scrollLeft,
      room: strip.scrollWidth - strip.clientWidth, fits: [...strip.querySelectorAll('a')].reduce((n, e) => n + e.getBoundingClientRect().width, 0) < s.width + 4, handle: !!document.getElementById('tabpull'), cut: [...strip.children].map(seen).find(v => v > 0 && v < .98) || 1, icons: [...strip.querySelectorAll('a')].map(e => ({ href: e.getAttribute('href'), w: e.getBoundingClientRect().width, seen: Math.round(seen(e) * 100) / 100, x: e.getBoundingClientRect().left + e.offsetWidth / 2, y: e.getBoundingClientRect().top + e.offsetHeight / 2, here: e.getAttribute('aria-current') === 'page' })) };`,
  sheet: `const s = document.getElementById('msheet'), w = document.getElementById('mswrap'); if (!s || !w || !w.classList.contains('on')) return null; const r = s.getBoundingClientRect(); if (Math.abs(r.bottom - innerHeight) > innerHeight / 3 || getComputedStyle(s).visibility === 'hidden') return null;
    return { top: r.top, left: r.left, right: r.right, wide: innerWidth, rows: [...s.querySelectorAll('.mslist a')].map(e => { const b = e.getBoundingClientRect(); return { href: e.getAttribute('href'), name: e.textContent.trim(), x: b.left + b.width / 2, y: b.top + b.height / 2 }; }) };`,
  page: "const m = document.getElementById('main'); return location.pathname === arguments[0] && m && m.firstElementChild && !m.querySelector('.pageload') ? { at: location.pathname, over: document.documentElement.scrollWidth - innerWidth } : null;"
};

/** What is done, one after the other. Each gives what it found, in a few words, or throws what is wrong @param {any} b @param {string} base */
const steps = (b, base) => {
  let own = null;      // the menu a new member is given, as it stood before anything was changed
  const need = (ok, wrong) => { if (!ok) throw new Error(wrong); }, bar = () => b.until('there is no bar at the foot with the entries of the menu', READS.bar), box = async (what, css) => b.until('there is no ' + what, READS.box, css), still = async (what, css) => { for (let at = await box(what, css), i = 0; ; i++) { await sleep(150); const now = await box(what, css); if (i > 20 || Math.abs(now.x - at.x) + Math.abs(now.y - at.y) < 1) return now; at = now; } },      // (what slides in is pressed once it stands)
    tap = async (what, css) => b.poke(await still(what, css));
  const sheet = () => b.until('the whole menu did not come up', READS.sheet), gone = () => b.until('the whole menu did not go away', "return !document.querySelector('#mswrap.on')"), dialog = () => b.until('no window opened', "return !!document.querySelector('dialog[open]')"), shut = () => b.until('the window stayed open', "return !document.querySelector('dialog[open]')");
  // a finger that goes up from the bar; and the cog, the last in the strip, which opens the window of the Left Menu whether or not every app is in sight
  const up = async () => { const { x, top } = await box('bar', '#tabbar'); await b.pull([{ x, y: top + 12 }, { x, y: top - 120 }, { x, y: top - 320 }], 260); }, strip = to => b.run("const s = document.getElementById('tabstrip'); s.scrollLeft = arguments[0] ? s.scrollWidth : 0", to), cog = async () => { await strip(true); await sleep(300); await tap('cog in the bar', '#tabstrip .tabcog'); await dialog(); await strip(false); await sleep(600); };
  // an app in the bar, pressed by `how`
  const opens = async how => { const m = await bar(), to = m.icons.find(i => i.seen > .98 && !i.here && /^\/[a-z]/.test(i.href)); need(to, 'no app is whole in sight'); await how(to); const p = await b.until(to.href + ' did not open', READS.page, to.href); need(p.over <= 0, to.href + ' runs ' + p.over + ' pixels past the edge of the screen');
    await b.until(to.href + ' is not marked in the bar', "return !!document.querySelector('#tabstrip a[aria-current=page][href=\"' + arguments[0] + '\"]')", to.href); return to.href; };
  return [
    { what: 'The bar stands at the foot: the apps from the left, then your own page, and New at the far right, each as wide as the next', does: async () => { const m = await bar(), [you, make] = m.always; own = own || m.icons.map(i => i.href);
      need(Math.abs(m.foot) <= 2, 'the bar stands ' + m.foot + ' pixels from the foot of the screen'); need(m.always.length === 2 && you.own && make.makes, 'beside the apps stand not your own page and New, in this order, but ' + m.always.length + ' things: ' + JSON.stringify(m.always)); need(m.from < you.left, 'the apps do not begin at the left');
      need(make.right <= m.wide, 'New is cut off'); const wide = [...m.icons, ...m.always].map(i => i.w), most = Math.max(...wide), least = Math.min(...wide); need(most - least < 2, 'one is ' + least + ' pixels wide and another ' + most); need(m.over <= 0, 'the page runs ' + m.over + ' pixels past the edge of the screen'); return m.icons.length + ' apps'; } },
    { what: 'A press on an app opens its page and marks it', does: () => opens(b.poke) },
    { what: 'In the window of the Left Menu apps are put in, more than the bar shows at once, and the menu is saved', does: async () => { const had = (await bar()).icons, was = own || had.map(i => i.href); await cog(); await tap('button that adds to the menu', 'dialog[open] .lmmore'); await sleep(700);
      for (let i = Math.max(1, MANY - had.length); i; i--) { await tap('app to put in', 'dialog[open] .lma [data-lmadd][aria-pressed="false"]'); await sleep(500); }
      need(await b.run("const r = document.querySelector('dialog[open]').getBoundingClientRect(); return r.left >= -1 && r.right <= innerWidth + 1"), 'the window is wider than the screen'); await tap('button Save', 'dialog[open] [data-lmsave]'); await shut();
      const now = await b.until('what was put in is not in the bar', "const a = [...document.querySelectorAll('#tabstrip a')].map(e => e.getAttribute('href')); return a.length > arguments[0] ? a : null", was.length); await sleep(500); need(!(await bar()).fits, 'all ' + now.length + ' of them are in sight'); return now.filter(h => !was.includes(h)).join(' ') + ' in'; } },
    { what: 'The last one in sight is cut in half, and the strip moves on to the others', does: async () => { const m = await bar(); if (m.room <= 0) return 'all of them fit'; need(m.cut > .25 && m.cut < .8, 'of the last one in sight ' + Math.round(m.cut * 100) + '% shows');      // (an app, or the cog behind them)
      // (moved by the page itself, as a pull is)
      await b.run("document.getElementById('tabstrip').scrollLeft = 9999"); await sleep(600); const now = await bar(), end = await b.run("const s = document.getElementById('tabstrip'); return s.getBoundingClientRect().right - s.lastElementChild.getBoundingClientRect().right"); need(now.moved > m.moved && Math.abs(end) < 2, 'moved to its end, the strip does not show the last one whole'); await b.run("document.getElementById('tabstrip').scrollLeft = 0"); await sleep(400); return Math.round(m.cut * 100) + '% of it shows, and the strip moved ' + Math.round(now.moved) + ' pixels'; } },
    { what: 'The handle on the bar brings up the whole menu, every app by its name', does: async () => { const m = await bar(), had = m.icons.length; if (m.fits) return 'every app is in sight'; await tap('handle on the bar', '#tabpull'); const s = await sheet(); need(s.rows.length >= had, 'it lists ' + s.rows.length + ' entries, and the bar has ' + had); need(s.rows.every(r => r.name), 'an entry has no name'); need(s.left >= -1 && s.right <= s.wide + 1, 'it is wider than the screen');
      const to = s.rows.find(r => /^\/[a-z]/.test(r.href) && r.y > s.top); await sleep(500); const again = (await sheet()).rows.find(r => r.href === to.href); await b.poke(again); await b.until(to.href + ' did not open from it', READS.page, to.href); await gone(); return s.rows.length + ' entries, and ' + to.href + ' opened from it'; } },
    { what: 'A finger pulls it up from the bar, and down again', does: async () => { if ((await bar()).fits) return 'every app is in sight'; await up(); await sheet(); await sleep(500); const grab = await box('handle of the whole menu', '#msheet .msgrab'); const foot = Math.min(grab.y + 380, grab.tall - 8); await b.pull([grab, { x: grab.x, y: (grab.y + foot) / 2 }, { x: grab.x, y: foot }], 260); await gone(); await sleep(500); return 'up and down'; } },      // (right after a pull a press on the handle is taken for its end)
    { what: 'What is pinned has a plus in the whole menu, which begins an intent with it', does: async () => { const pinned = String(await b.run("const r = new XMLHttpRequest(); r.open('POST', '/api/pins', false); r.setRequestHeader('content-type', 'application/json'); r.send(JSON.stringify({ add: '@MENCH' })); return r.responseText")); need(/"ok":true/.test(pinned), 'it was not pinned: ' + pinned.slice(0, 120));
      await b.go(base + '/marketplace'); if ((await bar()).fits) return 'every app is in sight'; await tap('handle on the bar', '#tabpull'); await sheet(); await sleep(500); await tap('plus beside what is pinned', '#msheet .mspin [data-with]'); await dialog(); await gone();
      const says = String(await b.until('the window to write in does not name it', "const t = document.querySelector('dialog[open] textarea'); return t && /[@#]/.test(t.value) ? t.value : null")).trim(); await sleep(400); await tap('x of that window', 'dialog[open] [data-close]'); await shut(); return says + ' stands in the window'; } },
    { what: 'Reset to default takes them out again, and while every app is in sight the bar has no handle and nothing comes up from it', does: async () => { const was = JSON.stringify(own || (await bar()).icons.map(i => i.href)), is = "return JSON.stringify([...document.querySelectorAll('#tabstrip a')].map(e => e.getAttribute('href'))) === arguments[0]";
      if (!(await b.run(is, was))) { if ((await bar()).fits) await cog(); else { await tap('handle on the bar', '#tabpull'); await sheet(); await sleep(500); await tap('button that changes the menu', '#msheet .msgear'); await dialog(); await sleep(600); }
        await tap('button Reset to default', 'dialog[open] [data-lmreset]'); await tap('question whether you are sure', 'dialog.sheet[open] [data-yes]'); await shut(); await b.until('the menu is not as it was', is, was); await sleep(500); }
      const m = await bar(); need(m.fits !== m.handle, m.fits ? 'every app is in sight, and there is a handle all the same' : 'not every app is in sight, and there is no handle'); if (!m.fits) return 'as it was, and ' + m.icons.length + ' apps are more than the bar shows';
      await up(); await sleep(700); need(!(await b.run("return !!document.querySelector('#mswrap.on')")), 'every app is in sight, and the whole menu came up all the same'); return 'as it was, and all ' + m.icons.length + ' in sight'; } },
    { what: 'The next page begins with the menu, and no page runs past the edge of the screen', does: async () => { for (const at of ['/marketplace', '/tasks', '/messages']) { await b.go(base + at); const p = await b.until(at + ' did not open', "const m = document.getElementById('main'); return m && m.firstElementChild && !m.querySelector('.pageload') ? { over: document.documentElement.scrollWidth - innerWidth } : null"); need(p.over <= 0, at + ' runs ' + p.over + ' pixels past the edge of the screen'); await bar(); }
      need(await b.run("try { return !!localStorage.getItem('mench.me') } catch (e) { return false }"), 'the browser keeps nothing for the next page to begin from'); return 'three pages'; } },
    { what: 'A press of the iPhone\'s own finger opens an app too', does: () => opens(b.tap) }
  ];
};
/** Does them (or `all`) and says of each what it found. One that fails is done once more, on the page opened anew: what was held up for a moment is not broken, and only what fails twice is. One at which the iPhone stops answering
    was not tried (`ok` is null): that is no fault of the menu, and the next one is done once `anew` has the iPhone back. `failed` is told of each time, while the page still shows it @param {any} b @param {string} base */
async function press(b, base, { log = () => {}, all = steps(b, base), failed = async () => {}, anew = async () => {} } = {}) {
  const out = [];
  for (const [i, s] of all.entries()) {
    const r = { n: i + 1, what: s.what, ok: /** @type {boolean | null} */ (false), says: '' }, first = []; out.push(r);
    try {
      while (!r.ok && first.length < 2) try { r.says = (await s.does() || '') + (first.length ? ' (the second time. The first: ' + first[0] + ')' : ''); r.ok = true; } catch (e) {
        if (e.gone) throw e; first.push(r.says = e.message); await failed(r, first.length).catch(() => {}); await b.go(base + '/marketplace').catch(x => { if (x.gone) throw x; }); }
    } catch (e) { if (!e.gone) throw e; r.ok = null; r.says = e.message; }
    log((r.ok ? 'ok   ' : r.ok === null ? 'lost ' : 'NOT  ') + r.n + ' ' + r.what + ': ' + r.says);
    if (r.ok === null && i < all.length - 1 && !(await anew().then(() => true, e => { log('The iPhone did not come back: ' + e.message); return false; }))) { for (const t of all.slice(i + 1)) out.push({ n: out.length + 1, what: t.what, ok: null, says: 'not tried' }); break; }
  }
  return out;
}
/** One line GitHub keeps with a run, in the words it takes: `how` is error or notice @param {string} tool the file that says it */
const noted = tool => (how, title, says) => { const safe = t => String(t).replace(/%/g, '%25').replace(/\r/g, '%0D').replace(/\n/g, '%0A'); return '::' + how + ' file=' + tool + ',title=' + safe(title).replace(/:/g, '%3A').replace(/,/g, '%2C') + '::' + safe(says); };
/** What is said of the menu, as GitHub keeps it with the run: one line for each step that failed, or one that all that was tried works, where more than half of it was. Mench Tests finds them by the file they name (nights in
    apps/6287.updates.js), so a run that says neither tried nothing @param {{ what: string, ok: boolean | null, says: string }[]} done */
const told = done => { const line = noted('tools/iphone.js'), wrong = done.filter(r => r.ok === false), well = done.filter(r => r.ok);
  return wrong.length ? wrong.map(r => line('error', r.what, r.says)) : well.length * 2 > done.length ? [line('notice', 'The left menu on an iPhone', well.length + ' of ' + done.length + ' things a finger does with it work' + (well.length < done.length ? ', and the iPhone was lost at the others' : ''))] : []; };
module.exports = { browser, steps, press, noted, told, READS, ELEMENT };

/* ---------- by itself ---------- */
// The session is begun by itself, so that a night on which the simulator does not answer is told from one on which the menu does not do as it should
if (require.main === module) (async () => {
  const fs = require('fs'), os = require('os'), path = require('path'), [does, one, two] = process.argv.slice(2), HELD = path.join(os.tmpdir(), 'mench.iphone.json'), OUT = path.join(os.tmpdir(), 'iphone');
  if (does === 'begin' && one) {
    const wants = two === 'chrome' ? { browserName: 'chrome', 'goog:chromeOptions': { args: ['--headless=new', '--no-sandbox'], mobileEmulation: { deviceMetrics: { width: 390, height: 844, pixelRatio: 2, touch: true, mobile: true } } } } : { browserName: 'safari', platformName: 'iOS', 'safari:useSimulator': true, ...(two ? { 'safari:deviceUDID': two } : {}) };
    for (let i = 1; ; i++) try { const { at, id, is } = await browser({ at: one, wants }); fs.writeFileSync(HELD, JSON.stringify({ at, id, is, wants })); return console.log('In ' + [is.browserName, is.browserVersion, is.platformName, is['safari:deviceName']].filter(Boolean).join(' ') + '.'); } catch (e) { console.log('No session: ' + e.message); if (i === 4) throw e; await sleep(20000); }
  }
  if (does !== 'press' || !two) { console.error('node tools/iphone.js begin <the address of a driver> [a simulator], then node tools/iphone.js press <the address of a site> <the file its log is written to>'); process.exit(1); }
  const b = await browser(JSON.parse(fs.readFileSync(HELD, 'utf8'))), first = process.env.MENCH_COOKIE ? { cookie: process.env.MENCH_COOKIE } : (await require('./proof').people(one, two).join('first@example.com', 'First Person', 'FirstPerson')).head, [name, value] = first.cookie.split(/=(.*)/s); fs.mkdirSync(OUT, { recursive: true });
  const felt = () => b.last.felt.map(f => f.what + ' ' + f.x + ',' + f.y + ' ' + f.on).slice(0, 12).join('; ') || 'nothing that is known', there = async () => { await b.go(one + '/about'); await b.cookie(name, value); await b.go(one + '/marketplace'); }; await there();
  const done = await press(b, one, { log: l => { console.log(l); if (b.last.at) console.log('       the finger' + (b.way ? ' (' + b.way.as + (b.way.apart ? ', lifted by itself' : '') + ')' : '') + ': ' + b.last.at + ', felt as ' + felt()); }, anew: async () => { await b.again(); await there(); }, failed: async (r, time) => { console.log('       ' + r.n + '.' + time + ' ' + r.says + '. The finger: ' + b.last.at + ', felt as ' + felt() + '. The bar: ' + JSON.stringify(await b.run(READS.bar))); fs.writeFileSync(path.join(OUT, r.n + '.' + time + '.png'), Buffer.from(await b.picture(), 'base64')); } }); await b.end().catch(() => {});
  for (const l of told(done)) console.log(l); process.exit(done.some(r => r.ok === false) ? 1 : 0);
})().catch(e => { console.error(e.message); process.exit(e.gone && process.argv[2] === 'press' ? 0 : 1); });
