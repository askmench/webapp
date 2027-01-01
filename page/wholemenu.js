  // https://mench.com/@3904759 Left Menu
  /* ---------- on a phone, the whole menu pulls up from the bar ----------
     The bar at the foot stays as it is: the entries in their strip, the profile, the plus. Where not all of the entries are in
     sight there at once, a small handle stands on its middle, to pull or to press; a swipe up on the bar does the same. It
     brings the whole menu over the page, within a thumb's reach: every entry with its name and what waits there, two side by
     side in the menu's order, the page that is open marked, then New Entity; and at its foot a field that goes anywhere.
     Typing narrows the entries, and finds the other apps, people, listings and intents; Enter goes to the first, or to Search
     where there is none. Pulled down, a press beside it, Escape, or going somewhere puts it away. The bar stays in reach all
     the while. Where the bar shows every entry there is nothing more to bring up: no handle, and a swipe up does nothing. */
  const whole = { open: false, hits: [], turn: 0, late: 0, id: null, on: false, y: 0, x: 0, from: 0, at: 0, went: 0, seen: 0, moved: 0, bar: false, back: () => {} };
  // Whether there is more to the menu than the bar shows: the last entry ends past the strip, wherever that was moved to. (The cog behind them is no entry. A visitor's bar has no strip, and in a wider window none of it has a width)
  const wholeCan = () => { const s = $('tabstrip'), all = s ? s.querySelectorAll('a') : [], last = all[all.length - 1]; return !!last && last.offsetLeft + last.offsetWidth - all[0].offsetLeft > s.clientWidth + 4; };
  // An Android phone's own Back closes what was opened over the page before it leaves the page
  const backCloses = shut => { if (!window.CloseWatcher) return () => {}; const w = new CloseWatcher(); w.onclose = shut; return () => { w.onclose = null; w.destroy(); }; };
  function wholeHandle() {                                   // the handle, there while the bar cannot show every entry; the menu drawn again while it is up
    let h = $('tabpull');
    if (!wholeCan()) { if (h) h.remove(); if (whole.open) wholeSet(false); return; }
    if (!h) { h = document.createElement('button'); h.type = 'button'; h.id = 'tabpull'; h.className = 'tabpull'; h.innerHTML = '<i></i>'; h.setAttribute('aria-controls', 'msheet'); h.setAttribute('aria-label', Tx('SayWholeMenu', "Whole menu")); $('tabbar').before(h); }
    h.setAttribute('aria-expanded', String(whole.open)); if (whole.open) wholeDraw();
  }
  const wholeWord = () => { const f = $('msfind'); return f ? f.value.trim() : ''; };
  function wholeMake() {
    let s = $('msheet'); if (s) return s;
    const w = document.createElement('div'), says = Hx('SayGoToAnAppAListingAPerson5egz', "Go to an app, {a listing}, a person"); w.className = 'mswrap'; w.id = 'mswrap';
    w.innerHTML = '<div class="msshade"></div><nav class="msheet" id="msheet" aria-label="' + Hx('SayWholeMenu', "Whole menu") + '"><button type="button" class="msgrab" aria-label="' + Hx('SayClose', "Close") + '"><i></i></button><div class="mslist" id="mslist"></div><div class="msfoot"><label class="msgo">' + icon('search')
      + '<input type="search" id="msfind" enterkeyhint="go" autocomplete="off" autocapitalize="off" spellcheck="false" aria-controls="mslist" placeholder="' + says + '" aria-label="' + says + '"></label><button type="button" class="msgear" data-mymenu aria-label="' + Hx('SayCustomizeThisMenu', "Customize this menu") + '">' + icon('gear') + '</button></div></nav>';
    $('tabbar').before(w); s = $('msheet'); void s.offsetHeight; return s;      // measured once where it waits, so that it slides from there
  }
  // How well a name answers what was typed: one of its words opens with it (2), it holds it (1), or neither (0); the best first, else as they stood
  const wholeFit = (name, w) => { const said = String(name || '').toLowerCase(); return !w || said.startsWith(w) || said.split(/\s+/).some(x => x.startsWith(w)) ? 2 : w.length > 1 && said.includes(w) ? 1 : 0; };
  const wholeBest = rows => rows.map((x, i) => ({ ...x, i })).sort((x, y) => y.fit - x.fit || x.i - y.i);
  // The entries as the menu has them, narrowed; under them, what the site finds
  function wholeDraw() {
    const s = wholeMake(), list = $('mslist'), typed = wholeWord(), w = typed.toLowerCase(), top = list.scrollTop, make = $('memberbtn'), all = [...$('nav').querySelectorAll('a')];
    const withIts = (row, b) => (b && b.matches('.nplus') ? '<div class="mspin">' + row + b.outerHTML + '</div>' : row);      // a pin has its plus here too
    const rows = wholeBest(all.map(a => ({ a, fit: wholeFit(a.lastElementChild.textContent, w) })).filter(x => x.fit)).map(x => withIts(x.a.outerHTML.replace(/>(#?[A-Za-z0-9_]+)<\/span><\/a>$/, (all, tag) => '>' + tag.replace(/([a-z0-9])(?=[A-Z])/g, '$1<wbr>') + '</span></a>'), x.a.nextElementSibling));      // (a hashtag that takes a second line breaks between its words)
    if (make && !make.hidden && !w) rows.push('<button type="button" data-newentity>' + make.innerHTML + '</button>');
    const here = new Set(all.map(a => a.getAttribute('href').toLowerCase())), found = w ? wholeBest(whole.hits.filter(x => !here.has(x.href.toLowerCase())).map(x => ({ ...x, fit: wholeFit(x.name, w) }))) : [];
    const row = x => '<a href="' + esc(x.href) + '"' + (x.opens ? ' data-sopen="' + esc(x.opens) + '" data-h="' + esc(x.h) + '"' : '') + '>' + x.pic + '<span>' + esc(x.name) + (x.says ? ' <small class="dim">' + esc(x.says) + '</small>' : '') + '</span></a>';
    list.innerHTML = (rows.length ? '<div class="msgrid">' + rows.join('') + '</div>' : '') + (found.length ? '<div class="msfound">' + found.map(row).join('') + '</div>' : '')
      + (w ? '<div class="msfound">' + row({ href: searchAt(typed), pic: icon('search'), name: Tx('SaySearchFor5m40', "Search for “{}”", typed) }) + '</div>' : '');
    const first = w && list.querySelector('a'); if (first) first.classList.add('first');      // where Enter goes
    s.querySelector('.msgear').hidden = !menuMay('any'); list.scrollTop = w ? 0 : top; menuPaint(); wholeEdge();
  }
  // an edge with more past it fades, as in the menu of a wide window
  const wholeEdge = () => { const l = $('mslist'); if (!l) return; l.classList.toggle('over', l.scrollTop > 4); l.classList.toggle('under', l.scrollTop + l.clientHeight < l.scrollHeight - 4); };
  document.addEventListener('scroll', e => { if (e.target.id === 'mslist') wholeEdge(); }, { capture: true, passive: true });
  async function wholeFind() {
    const w = wholeWord(), mine = ++whole.turn; if (w.length < 2) { whole.hits = []; return; }
    const r = await ask('/api/search?go=1&q=' + encodeURIComponent(w)).catch(() => null); if (mine !== whole.turn || !whole.open || !r || !r.entities) return;
    const apps = new Set(r.apps.map(a => a.handle.toLowerCase()));
    whole.hits = [...r.apps.map(a => ({ href: a.href, name: a.name, pic: coverIcon(a.cover, 'grid') })), ...r.entities.filter(u => !apps.has(u.handle.toLowerCase())).map(u => ({ href: '/@' + u.handle, h: u.handle, opens: u.opens, name: u.name, says: u.opens ? '' : '@' + u.handle, pic: avatar(u, 's') })),
      ...r.intents.map(p => ({ href: '/' + p.hashtag, name: p.title || p.hashtag, says: '#' + p.hashtag, pic: icon('hashtag') }))];
    wholeDraw();
  }
  function wholeSet(on, byKey) {
    if (on ? !wholeCan() : !$('msheet')) return; const s = wholeMake(), w = $('mswrap'), f = $('msfind'), was = whole.open;
    if (on && !was) { f.value = ''; whole.hits = []; whole.turn++; $('mslist').scrollTop = 0; wholeDraw(); }
    whole.open = on; w.classList.remove('pulling'); s.style.transform = ''; s.previousElementSibling.style.opacity = ''; w.classList.toggle('on', on); document.querySelector('.shell').inert = on;
    whole.back(); whole.back = on ? backCloses(() => wholeSet(false)) : () => {}; if (!on) f.blur(); wholeKeys(); wholeHandle();
    const at = !byKey ? null : on ? s.querySelector('.mslist [aria-current="page"]') || s.querySelector('.mslist a') : $('tabpull'); if (at) at.focus({ preventScroll: true });
  }
  // While the field is written in, the menu stands on the phone's keys: the window does not shrink for them, only what is seen of it does
  function wholeKeys() {
    const w = $('mswrap'), v = window.visualViewport; if (!w || !v) return;
    const keys = whole.open && v.scale < 1.05 ? Math.round($('tabbar').getBoundingClientRect().bottom - v.offsetTop - v.height) : 0, up = keys > 80;
    w.classList.toggle('typing', up); w.style.top = up ? Math.round(v.offsetTop) + 'px' : ''; w.style.bottom = up ? keys + 'px' : ''; wholeEdge();
  }
  if (window.visualViewport) for (const k of ['resize', 'scroll']) window.visualViewport.addEventListener(k, wholeKeys);
  document.addEventListener('input', e => { if (e.target.id !== 'msfind') return; if (!wholeWord()) { whole.hits = []; whole.turn++; } wholeDraw(); clearTimeout(whole.late); whole.late = setTimeout(wholeFind, 220); });
  document.addEventListener('keydown', e => {
    if (!whole.open || document.querySelector('dialog[open]')) return; const f = $('msfind'), inField = e.target === f;
    if (e.key === 'Escape') { e.preventDefault(); if (inField && f.value) { f.value = ''; whole.hits = []; whole.turn++; wholeDraw(); } else wholeSet(false, true); }
    else if (e.key === 'Enter' && inField) { const first = $('mslist').querySelector('.first'); if (first) { e.preventDefault(); first.click(); } }
  });
  /* The pull. A finger that goes up from the handle or the bar brings the menu with it, one that goes down from its top edge or
     the bar takes it away; let go, it goes on where it was heading. A move sideways on the bar is the strip's own. */
  // Where a pull ends: a flick goes where it was thrown; else it opens once three tenths of it are up, and closes once a third is
  // down. Under the bar there is little screen left, so there a short pull down is enough. at: how far down it is; h: how tall
  const wholeEnds = ({ open, bar, at, went }, h) => Math.abs(went) > .35 ? went < 0 : at < (open && bar ? 12 : h * (open ? .35 : .7));
  document.addEventListener('pointerdown', e => {
    if (e.button || whole.id !== null || !e.target.closest || !(whole.open ? e.target.closest('.msgrab, #tabbar') : e.target.closest('#tabpull, #tabbar') && wholeCan())) return;
    Object.assign(whole, { id: e.pointerId, on: false, y: e.clientY, x: e.clientX, went: 0, seen: e.timeStamp, bar: !!e.target.closest('#tabbar') });
  });
  document.addEventListener('pointermove', e => {
    if (whole.id !== e.pointerId) return; const dy = e.clientY - whole.y, dx = e.clientX - whole.x, s = wholeMake(), w = $('mswrap');
    if (!whole.on) {
      if (Math.abs(dx) > 9 && Math.abs(dx) >= Math.abs(dy)) { whole.id = null; return; }
      if (Math.abs(dy) < 8 || whole.open === dy < 0) return;
      if (!whole.open) { $('msfind').value = ''; whole.hits = []; wholeDraw(); }
      Object.assign(whole, { on: true, y: e.clientY, from: whole.open ? 0 : s.offsetHeight, at: whole.open ? 0 : s.offsetHeight }); w.classList.add('pulling');
      const held = e.target.closest('#tabpull, #tabbar, .msgrab'); try { if (held) held.setPointerCapture(e.pointerId); } catch (x) { /* the finger is gone already */ }
    }
    const h = s.offsetHeight, was = whole.at; whole.at = Math.max(0, Math.min(h, whole.from + e.clientY - whole.y)); whole.went = (whole.at - was) / Math.max(1, e.timeStamp - whole.seen); whole.seen = e.timeStamp;
    s.style.transform = 'translateY(' + whole.at + 'px)'; s.previousElementSibling.style.opacity = String(1 - whole.at / h);
  });
  for (const end of ['pointerup', 'pointercancel']) document.addEventListener(end, e => {
    if (whole.id !== e.pointerId) return; whole.id = null; if (!whole.on) return; whole.on = false; whole.moved = Date.now();
    wholeSet(wholeEnds(whole, $('msheet').offsetHeight));
  });
  document.addEventListener('click', e => {
    const on = q => e.target.closest && e.target.closest(q);
    if (Date.now() - whole.moved < 350 && on('#tabpull, #tabbar, .msgrab')) { e.preventDefault(); e.stopImmediatePropagation(); return; }      // the end of a pull is no press
    if (on('#tabpull')) wholeSet(!whole.open, e.detail === 0); else if (on('.msgrab, .msshade')) wholeSet(false, e.detail === 0);
    else if (whole.open && on('#msheet a, #msheet [data-with], #msheet [data-newentity], #msheet [data-mymenu], #tabbar a, #tabbar button')) setTimeout(() => wholeSet(false));      // it goes somewhere: the menu has done its work
  }, true);
  addEventListener('popstate', () => { if (whole.open) wholeSet(false); }); addEventListener('resize', () => { if (!whole.open || !wholeCan()) wholeHandle(); });      // a wider window may show them all, and a narrower one no more
