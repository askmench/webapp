  // https://mench.com/@2738 MENCH
  /* ---------- shell and routing ---------- */
  let appsOpen = '';                                         // an app Marketplace is to ask for as it opens (its address was typed with nothing to open on)
  // What an app opened on stood in a field of its address before every app said it the same way (appOn, page/start.js). A link that was written so still leads there, and
  // is shown as it is written now: each field, with what it holds, an entity (@) or an intent
  const WAS = { tasks: { ws: '@', task: '' }, spaces: { space: '@' }, history: { entity: '@', intent: '' }, loops: { loop: '' }, payroll: { space: '@' }, geniebilling: { company: '@' }, mydata: { chat: '' }, distill: { of: '@' }, knowledgesources: { of: '@' }, domains: { from: '' }, agreements: { by: '@' }, pms: { add: '@' }, backgroundview: { job: '@' } };
  const WAS_TABS = new Set(['payroll', 'skills']);          // the apps that had tabs of their own, before they were one
  function route() {
    const path = decodeURIComponent(location.pathname).replace(/^\/+|\/+$/g, '');
    const asks = new URLSearchParams(location.search), was = asks.get('team') || asks.get('project');      // a link written before Spaces had its name asks for a space by one of these
    if (was) { asks.delete('team'); asks.delete('project'); asks.set('space', was); history.replaceState(null, '', location.pathname + '?' + asks + location.hash); }
    if (!path) return ['home'];
    if (path.startsWith('@')) return ['entity', path.slice(1)];
    const [first, ...behind] = path.split('/'), [second] = behind, spelled = '/' + first.toLowerCase();
    if (!second) for (const v of ['doc', 'discover']) if (spelled === urlOf(v)) { appsOpen = APP_VIEWS[v]; return ['apps', '']; }      // a document is of an intent, and a walk begins at one: with none named, Marketplace asks which. Slide shows what there is to go through
    const app = PAGES.find(v => spelled === appPath(v));      // an app, at the handle Mench gives it
    if (app) {
      const on = behind.filter(Boolean), said = (asks.get('tab') || '').toLowerCase(), its = Object.keys(TAB_OF).filter(v => standsIn(v).includes(app)), goes = view => history.replaceState(null, '', (to => to + (String(asks) ? (to.includes('?') ? '&' : '?') + asks : ''))(appOn(view, on)) + location.hash);
      // one that is a tab of another, and no app by itself: the address it had leads to its tab, with what it was opened on and whatever else it said. The tabs Payroll has of its own are its views there, and
      // the one Calendar had is a tab of Reservations
      let view = app === 'calendar' && said === 'multi' ? 'multicalendar' : app, moved = view !== app || (!!TAB_OF[app] && !ALONE.has(app));
      if (moved) { asks.delete('tab'); if (said && WAS_TABS.has(view)) asks.set('view', said); }
      else if (TABS[app]) {                                  // one of its tabs: by the handle its app has today, or by one it had before, as it was born or since, which a link from then says; or what was one, and is an app by itself again, or a tab of another
        if (app === 'operations' && on.length && !said) { goes('tasks'); return route(); }      // (Tasks was its first tab: a link from then to a task, or to the tasks of a space, leads there)
        const tab = said && (its.find(v => appPath(v) === '/' + said) || its.find(v => APP_VIEWS[v].toLowerCase() === said) || its.find(v => WERE.get(said) === v)), own = !said || tab ? '' : PAGES.find(v => v !== app && !standsIn(v).includes(app) && appPath(v) === '/' + said);
        if (own) { asks.delete('tab'); goes(own); return route(); }
        view = tab || firstOf(app) || app; moved = !!tab && tab === firstOf(app);      // (the first of them needs no word in its address)
      }
      for (const [k, sign] of Object.entries(WAS[view] || {}).filter(([k]) => asks.get(k))) { const x = sign + asks.get(k).replace(/^[@#]/, ''); asks.delete(k); moved = true; if (sign) on.unshift(x); else on.push(x); }
      // a loop or a skill is an intent, which opens on its own page, and what a tab of Marketplace was opened on is a page of Marketplace itself (a connector)
      const whole = overOf(view) || view, inApps = on.length && whole === 'apps'; if (on.length && WHOLE.has(whole) && on[0][0] !== '@') { asks.delete('tab'); asks.delete('view'); history.replaceState(null, '', '/' + plainly(on[0]) + (String(asks) ? '?' + asks : '') + location.hash); return route(); }
      if (moved) { if (TAB_OF[view]) asks.delete('tab'); goes(view); }
      return [inApps ? 'apps' : view, on.join('/')];
    }
    // An intent's page and an entity's page are apps too (@Intent, @Profile): each also opens at its app's own address followed by
    // what it opens on, like every app that asks for an intent or an entity. /profile alone is the member's own; /intent alone
    // has nothing to open, so it is Marketplace asking which intent.
    if (spelled === '/' + String(H('Post')).toLowerCase()) { if (second) return ['intent', second]; appsOpen = 'Post'; return ['apps', '']; }
    if (spelled === '/' + String(H('Profile')).toLowerCase()) return second ? ['entity', second.replace(/^@/, '')] : ME ? ['entity', ME.handle] : ['login', ''];
    return ['intent', first];      // or an address an app had before: Mench knows every name of it, and views.intent goes on to where it is now (hadAddress, apps/6287.js)
  }
  // The menu has no Home: the logo at its top leads there, and on the home page itself the logo steps aside for the page's own.
  // Every entry is an entity on Mench, or an intent, and is named, drawn and addressed by it (menuDraw, below)
  /* The menu folds to its icons, and it stays as the reader left it on every page: open stays open and folded stays folded
     whichever entry is opened, Tasks and Messages among them. Only its own control changes it. A small screen shows it
     folded, or as the bar at the foot, whatever is kept. A member's is kept with them (@FoldedMenus, apps/5736774.keeps.js), the same on every
     device; a visitor's in this browser. */
  let chromeAt = '', chromeMenu = { drawn: false, fold: null, foot: null, now: [], std: [] };      // what Mench's list of the menu says of its fold and its foot, as last drawn
  const store = (k, v) => { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) { /* a browser that keeps nothing: the choice lasts the visit */ } };
  const stored = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  // Who is signed in here and their menu, as the server last said it, so that the next page begins from it (begin.js). It is kept for this very sign-in alone (MENCH_FOR), and a page nobody is signed in on throws it away
  const meKeep = () => store('mench.me', ME && /^[\w-]{16}$/.test(window.MENCH_FOR || '') ? JSON.stringify({ for: window.MENCH_FOR, entity: ME }) : null);
  function meKept() { if (window.MENCH_FOR === 'nobody') { store('mench.me', null); return null; } try { const k = JSON.parse(stored('mench.me')); return k && k.for && k.for === window.MENCH_FOR && k.entity && k.entity.id ? k.entity : null; } catch (e) { return null; } }
  let foldsHere = true;                                                    // whether this browser may still keep some from before they went with the member
  function foldKept(k) {
    if (!ME) return k === 'menu' ? stored('mench.fold') === '1' : undefined;
    if (foldsHere) { foldsHere = false; for (const [x, key] of [['menu', 'mench.fold'], ...['tasks.wide', 'tasks.slim', 'messages.wide', 'messages.slim'].map(s => [s, 'mench.side.' + s])]) { const v = carried(key); if (v !== null && foldKept(x) === undefined) foldKeep(x, v === '1'); } }
    return ((ME.kept || {}).folds || {})[k]; }
  const foldKeep = (k, f) => ME ? keepSoon('folds', { ...((ME.kept || {}).folds || {}), [k]: f }, 400) : store('mench.fold', f ? '1' : '0');
  const folded = () => !!foldKept('menu');
  /* A page is one column beside the menu, and what is left of the window stays free at its right (web/styles.css). Which apps have more is Mench's to say (WIDE, FULL and SHEETS, page/start.js). A sheet, the Editor of Listings and that of
     an intent, has the window from left to right: there the menu is its icons whatever is kept, as on a small screen, and opens over the page */
  const railSlim = () => screenIs() !== 'wide' || document.body.classList.contains('sheets');
  /* Appearance is a field of every member's profile: Device (the default), Light or Dark. The page wears the member's
     choice; choosing in the Entity Editor shows it at once, and Save keeps it. A visitor's page is as their device is set.
     The choice is also kept in this browser, so the next visit opens in it before anything loads. */
  const LOOKS = { appearancedevice: '', appearancelight: 'light', appearancedark: 'dark' };
  let lookTry = null;                                                      // a look being tried in the editor, not saved yet
  function lookSet(t) {
    if (t === 'light' || t === 'dark') document.documentElement.dataset.theme = t; else delete document.documentElement.dataset.theme;
    document.querySelectorAll('meta[name="theme-color"]').forEach(m => { m.dataset.own = m.dataset.own || m.content; m.content = t ? getComputedStyle(document.documentElement).getPropertyValue('--bg').trim() || m.dataset.own : m.dataset.own; });      // what a phone draws around the page (light first, then dark, in index.html)
  }
  function lookOwn() {
    if (lookTry !== null) return;
    const t = ME ? (ME.appearance || '') : '';
    lookSet(t); store('mench.theme', t || null);
  }
  document.addEventListener('change', e => { const r = e.target; if (!r.matches || !r.matches('[data-dph="Appearance"] input[data-look]') || !r.checked) return; lookTry = r.dataset.look; lookSet(lookTry); });
  document.addEventListener('close', e => { if (lookTry === null || !e.target.matches || !e.target.matches('dialog')) return; lookTry = null; setTimeout(async () => { const r = await get('/api/me').catch(() => null); if (r) ME = r.entity; lookOwn(); }, 300); }, true);
  /* The header font, the body font and the size of the text: a member's choices in their profile, and where they made
     none the site's own, each an option Mench says how to draw (apps/42582.fonts.js). The server puts the reader's design in
     the page as it sends it; this keeps the page in step when the member signs in or out, when a choice is saved here
     or anywhere else, and while one is tried in the editor before it is saved. */
  let designTry = null, designSeen = null, designAll = null;
  // the rules a design comes to: the same text the server writes (apps/42582.fonts.js, rules)
  const designRules = d => { const root = (d.head ? '--head:' + d.head.css + ';' : '') + (d.body ? '--font:' + d.body.css + ', system-ui, -apple-system, "Segoe UI", sans-serif;' : '') + (d.size && d.size.scale !== 1 ? '--fs:' + d.size.scale + ';' : '');
    return (d.colors || '') + (root ? ':root{' + root + '}' : '') + (d.head ? 'h1,h2,h3,h4,.text .t{font-synthesis-weight:none}.hero h2{font-family:var(--head)}' : '')
      + (d.size && d.size.scale < 1 ? '@media (pointer:coarse){input:not([type=checkbox]):not([type=radio]):not([type=range]),textarea,select{font-size:16px!important}}' : ''); };
  function designSet(d) {
    const key = JSON.stringify(d);
    if (key === designSeen) return;
    designSeen = key;
    const sheet = (id, f) => { let l = document.getElementById(id);
      if (!f || !f.href) { if (l) l.remove(); return; }
      if (!l) { l = document.createElement('link'); l.rel = 'stylesheet'; l.id = id; document.head.appendChild(l); }
      if (l.getAttribute('href') !== f.href) l.setAttribute('href', f.href); };
    sheet('design-head', d.head); sheet('design-body', d.body);
    const css = designRules(d); let st = document.getElementById('design');
    if (!css) { if (st) st.remove(); return; }
    if (!st) { st = document.createElement('style'); st.id = 'design'; document.head.appendChild(st); }
    if (st.textContent !== css) st.textContent = css;
  }
  function designOwn() {
    const pick = k => (designTry && designTry[k]) || (ME && ME.design && ME.design[k]) || (SITE.design && SITE.design[k]) || null;
    designSet({ head: pick('head'), body: pick('body'), size: pick('size'), colors: (SITE.design && SITE.design.colors) || '' });
    // a color changed on Mench while this page is open: it takes the sheet of now, where the code of the site is still the one it runs
    const main = document.querySelector('link[href^="/styles.css"]'), at = h => /^([^-]*)(-.*)?$/.exec(h), [, code, worn] = at(LEGEND.look || '');
    if (main && worn && at(main.getAttribute('href'))[1] === '/styles.css?v=' + code) for (const l of [main, ...document.querySelectorAll('link[rel="stylesheet"][href^="/app."]')]) { const has = l.getAttribute('href'), want = at(has)[1] + worn; if (has !== want) { const n = l.cloneNode(); n.setAttribute('href', want); n.onload = () => l.remove(); l.after(n); } }
  }
  // choosing a font or a size in the editor shows it at once; Save keeps it, and closing without saving puts the page back
  document.addEventListener('change', async e => { const r = e.target; if (!r.matches || !r.matches('.dpf input[type="radio"]') || !r.checked) return;
    designAll = designAll || get('/api/fonts').catch(() => null);
    const all = await designAll, o = all && all.options && all.options[r.value];
    if (!o || !r.checked) return;
    designTry = { ...(designTry || {}), [o.kind]: o }; designOwn(); });
  document.addEventListener('close', e => { if (!designTry || e.target.id !== 'dlg') return; designTry = null;      // the editor itself, not a question asked over it
    setTimeout(async () => { const [me, site] = await Promise.all([get('/api/me').catch(() => null), get('/site.json').catch(() => null)]); if (me) ME = me.entity; if (site && site.design !== undefined) SITE.design = site.design; designOwn(); }, 300); }, true);
  // what this member may change of the left menus here, as the server says it (apps/3904759.js, rights): `own`, their own; `any`, that one, a space's or the site's
  const menuMay = k => !!ME && !ME.viaKey && !!((ME.menu || {}).may || {})[k];
  function tools() {
    let box = document.querySelector('.railtools');
    if (!box) { box = document.createElement('div'); box.className = 'railtools'; ($('memberbtn') || $('intentbtn')).after(box); }
    // the control that folds the menu is an entry of Mench's list too: its name and its picture are that entity's. A list without it has no fold, and the menu stays open
    const fe = chromeMenu.fold, none = (chromeMenu.drawn && !fe) || !$('nav').children.length;      // nor where the menu has no entry to fold (a visitor's on some sites)
    if (none && !railSlim()) document.body.classList.remove('folded');
    const f = document.body.classList.contains('folded');
    // beside it, in the open menu alone, the cog: the window that changes a left menu, for whoever may change one here
    const cog = menuMay('any') ? '<button type="button" class="mcog" data-mymenu aria-label="' + Hx('SayCustomizeThisMenu', "Customize this menu") + '" title="' + Hx('SayCustomizeThisMenu', "Customize this menu") + '">' + icon('gear') + '</button>' : '';
    box.innerHTML = (none ? '' : '<button type="button" data-fold aria-expanded="' + !f + '" aria-label="' + (f ? Hx('SayOpenTheMenu', "Open the menu") : Hx('SayMinimizeTheMenuToItsIcons', "Minimize the menu to its icons")) + '" title="' + (f ? Hx('SayOpenTheMenu', "Open the menu") : Hx('SayMinimizeTheMenuToItsIcons', "Minimize the menu to its icons")) + '">'
      + (fe ? '<b class="foldic">' + coverIcon(fe.cover, 'chevron-left') + '</b><span>' + esc(fe.name) + '</span>' : icon(f ? 'chevron-right' : 'chevron-left') + '<span>' + Hx('SayMinimizeMenu285r', "Minimize Menu") + '</span>') + '</button>') + cog;
    const old = document.querySelector('.mhead .mtheme'); if (old) old.remove();      // Appearance is in the member's profile now
  }
  document.addEventListener('click', e => {
    if (!e.target.closest('[data-fold]')) return;
    if (railSlim()) return railOverSet(!railOver);
    const f = !document.body.classList.contains('folded'); foldKeep('menu', f); document.body.classList.toggle('folded', f); tools(); if (!f) sugDraw(); fold2Fit(); railFit();
  });
  /* On a tablet, and beside a sheet, the menu is its icons, and one press on its arrow opens the whole of it over the page:
     every entry with its name and number, New, New Entity and Minimize Menu always in view. Its icons stay where they
     are; the page is dimmed and waits. A press beside it, Escape, Minimize Menu or going somewhere closes it. */
  let railOver = false, railBack = () => {};
  function railOverSet(on) {
    if (railOver === on) return;
    const rail = document.querySelector('.rail'); if (on) rail.style.setProperty('--rail-x', Math.max(0, rail.getBoundingClientRect().left) + 'px');
    railOver = on; document.body.classList.toggle('railover', on); railDraw(); tools(); document.querySelector('.main').inert = on; railBack(); railBack = on ? backCloses(() => railOverSet(false)) : () => {};
    let shade = document.querySelector('.railshade'); if (shade) shade.remove();
    if (on) { shade = document.createElement('div'); shade.className = 'railshade'; shade.addEventListener('click', () => railOverSet(false)); document.body.appendChild(shade); sugDraw(); }
    const at = on ? $('nav').querySelector('[aria-current="page"]') || $('nav').firstElementChild : document.querySelector('[data-fold]'); if (at) at.focus({ preventScroll: !on });
    railFit();
  }
  document.addEventListener('keydown', e => { if (railOver && e.key === 'Escape' && !document.querySelector('dialog[open]')) { e.preventDefault(); railOverSet(false); } });
  document.addEventListener('click', e => { if (railOver && e.target.closest('.rail a, .rail [data-with], .rail [data-newentity], .rail [data-mymenu]')) setTimeout(() => railOverSet(false)); }, true); addEventListener('popstate', () => railOverSet(false));
  /* A menu taller than the window: only its entries scroll, and New, New Entity, Minimize Menu and the gear stay in
     view. The styles do that by themselves (#railkeep holds the four).
     This says which edge has entries past it, so that edge fades and the reader sees the menu goes on; and a page that is
     arrived at with its own entry past an edge brings that entry in, as a phone's bar does. A press inside the menu
     never moves it, and otherwise it stays where the reader left it. */
  let railAt = null, railPressed = false;
  function railFit(arrived) {
    const rail = document.querySelector('.rail'), keep = $('railkeep'), first = $('nav').firstElementChild, last = $('nav').lastElementChild;
    if (!rail || !keep || !last || !rail.offsetHeight) return;
    rail.style.setProperty('--logo', $('brand').offsetHeight + 'px');      // the four stop under the logo when the reader scrolls on to the widgets, however many lines the site's name takes
    const top = () => $('brand').getBoundingClientRect().bottom, foot = () => keep.getBoundingClientRect().top;
    if (arrived && railAt !== location.pathname) {
      railAt = location.pathname;
      const here = railPressed ? null : $('nav').querySelector('[aria-current="page"]');
      if (here) { const at = here.getBoundingClientRect(), past = at.bottom - foot(), before = top() - at.top; if (past > 0) rail.scrollTop += past + at.height; else if (before > 0) rail.scrollTop -= before + at.height; }      // with one entry more, so it is not the last in view
    }
    rail.classList.toggle('under', last.getBoundingClientRect().bottom > foot() + 2);
    rail.classList.toggle('over', first.getBoundingClientRect().top < top() - 2);
  }
  document.addEventListener('click', e => { railPressed = !!e.target.closest('.rail'); }, true);
  document.querySelector('.rail').addEventListener('scroll', () => railFit(), { passive: true, capture: true }); addEventListener('resize', () => railFit());
  /* The second menu, of an app that has one (Tasks' lists and spaces, Messages' conversations), folds to its icons
     like the first, each with its count. It never changes the first. It starts open where the page beside it keeps 480px,
     and always beside a first menu that is its icons; the reader's own choice is kept for each of the two, so folding or
     opening the first shows the second as they last had it that way. */
  const railWide = () => !railSlim() && !(folded() && !(chromeMenu.drawn && !chromeMenu.fold));
  const railOpen = () => railOver || railWide(), railDraw = () => document.body.classList.toggle('folded', !onPhone() && !railOpen());
  const fold2At = kind => kind + (railWide() ? '.wide' : '.slim');
  // The second menu's width: dragged by its edge, or moved with the arrow keys there, and kept on the member's profile
  // (@SecondMenuWidth), one width for each app.
  // Until a member drags it, it is as wide as Mench says, which the sheet holds (--in-tasks, --in-messages: apps/3898679.sizes.js)
  const sideSaid = kind => parseInt(getComputedStyle(document.documentElement).getPropertyValue('--in-' + kind), 10) || 240;
  const sideKept = kind => ((ME && ME.kept && ME.kept.widths) || {})[kind], sideWidth = kind => sideKept(kind) || sideSaid(kind);
  // whether the page keeps 480px beside it. Until a member sets a width, Messages' list gives way down to 240px (web/styles.css)
  const sideFits = kind => $('main').clientWidth - (sideKept(kind) || (kind === 'messages' ? Math.min(sideSaid(kind), 241) : sideSaid(kind))) >= 480;
  const fold2 = kind => foldKept(fold2At(kind)) ?? (railWide() && !sideFits(kind));
  const sideStyle = kind => sideKept(kind) ? ' style="--side-w:' + sideKept(kind) + 'px"' : '';
  const sideGrip = kind => '<div class="sgrip" data-sgrip="' + kind + '" role="separator" aria-orientation="vertical" tabindex="0" aria-label="' + Hx('SayDragOrUseTheArrowKeys1kil', "{}: drag, or use the arrow keys", (esc((word('SecondMenuWidth') || {}).name || Tx('SayWidthOfThisList', "Width of this list")))) + '" aria-valuemin="160" aria-valuemax="560" aria-valuenow="' + sideWidth(kind) + '"></div>';
  function sideSet(grip, w, keep) {
    const box = grip.parentElement, kind = grip.dataset.sgrip; w = Math.max(160, Math.min(560, box.clientWidth - 360, Math.round(w)));
    box.style.setProperty('--side-w', w + 'px'); grip.setAttribute('aria-valuenow', String(w));
    if (!keep) return;
    keepSoon('widths', { ...((ME.kept || {}).widths || {}), [kind]: w }, 400, true);
  }
  document.addEventListener('pointerdown', e => {
    const grip = e.target.closest('[data-sgrip]'); if (!grip || e.button !== 0) return;
    e.preventDefault(); grip.setPointerCapture(e.pointerId); grip.classList.add('on'); document.body.classList.add('resizing');
    const left = grip.parentElement.getBoundingClientRect().left;
    const move = ev => sideSet(grip, ev.clientX - left, false);
    const up = ev => { grip.removeEventListener('pointermove', move); grip.removeEventListener('pointerup', up); grip.removeEventListener('pointercancel', up); grip.classList.remove('on'); document.body.classList.remove('resizing'); sideSet(grip, ev.clientX - left, true); };
    grip.addEventListener('pointermove', move); grip.addEventListener('pointerup', up); grip.addEventListener('pointercancel', up);
  });
  document.addEventListener('keydown', e => {
    const grip = e.target.closest && e.target.closest('[data-sgrip]'); if (!grip || (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight')) return;
    e.preventDefault(); sideSet(grip, grip.parentElement.querySelector('.tside, .mside').offsetWidth + (e.key === 'ArrowRight' ? 16 : -16), true);
  });
  const fold2Btn = kind => { const f = fold2(kind); return '<button type="button" class="f2btn" data-fold2="' + kind + '" aria-expanded="' + !f + '" aria-label="' + (f ? Hx('SayOpenThisList', "Open this list") : Hx('SayFoldThisListToItsIcons', "Fold this list to its icons")) + '" title="' + (f ? Hx('SayOpenThisList', "Open this list") : Hx('SayFoldThisListToItsIcons', "Fold this list to its icons")) + '">' + icon(f ? 'chevron-right' : 'chevron-left') + '</button>'; };
  function fold2Set(kind, f, keep) {
    if (keep !== false) foldKeep(fold2At(kind), f);
    const box = document.querySelector(kind === 'tasks' ? '.tasks' : '.mcols'); if (box) box.classList.toggle('f2', f);
    const b = document.querySelector('[data-fold2="' + kind + '"]'); if (b) b.outerHTML = fold2Btn(kind);
  }
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-fold2]');
    if (b) { const kind = b.dataset.fold2; fold2Set(kind, !fold2(kind)); }
  }, true);
  // the second menu of the page open, shown as it is kept for the first menu's way now, or as it fits: after the first is folded or opened, and as the window changes
  function fold2Fit() { const box = document.querySelector('.tasks, .mcols'), kind = !box ? '' : box.classList.contains('tasks') ? 'tasks' : 'messages'; if (kind && box.classList.contains('f2') !== fold2(kind)) fold2Set(kind, fold2(kind), false); }
  addEventListener('resize', () => { if (railOver && (!railSlim() || onPhone())) railOverSet(false); const f = document.body.classList.contains('folded'); railDraw(); if (f !== document.body.classList.contains('folded')) tools(); fold2Fit(); });
  // The first stop of the Tab key: past the menu, to the page, which would take one press for every entry
  function skipLink() {
    if (document.querySelector('.skip')) return;
    const a = document.createElement('a'); a.className = 'skip'; a.href = '#main'; a.textContent = Tx('SaySkipToThePage', "Skip to the page"); document.body.prepend(a);
    a.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); $('main').tabIndex = -1; $('main').focus({ preventScroll: true }); });
  }
  const keySaid = born => { const k = (LEGEND.keys || []).filter(x => x.born === born).flatMap(x => x.keys).find(x => x.length === 1); return k ? ' (' + k.toUpperCase() + ')' : ''; };      // the key that opens an app, behind its name
  // The member's own picture in their menu: a photo round, as it is everywhere, or their letter where they have none. An icon or an emoji stands plain, as the icons around it
  const ownPic = () => { const c = String(ME.cover || '').trim(); return ICON_CLASS.test(c) || isEmoji(c) ? coverIcon(c) : avatar(ME); };
  // Where the strip of a phone's bar has more past its end, that end fades, as the whole menu does above it
  const stripEdge = () => { const s = $('tabstrip'); if (s) s.classList.toggle('under', s.scrollLeft + s.clientWidth < s.scrollWidth - 4); };
  document.addEventListener('scroll', e => { if (e.target.id === 'tabstrip') stripEdge(); }, { capture: true, passive: true }); addEventListener('resize', stripEdge);
  // the two pages that are for their own people too: whether one is open as its guest opens it, by the key of a stay or the code on a wall
  const AS_GUEST = { gueststay: () => /^#S/.test(location.hash) || ['preview', 'back'].some(k => new URLSearchParams(location.search).has(k)), homecodes: () => /^#\d/.test(location.hash) };
  function menuDraw(name) {
    skipLink(); if (ME && ME.demo) late('demoBar').catch(() => {});      // (homes that are made up say so on every page: apps/7970506.page.demo.js)
    /* The left menu is Mench's: every entry of it, and every button around it, is an entity placed in a list there (apps/3904759.js), so its entries, their order,
       their names and their covers are changed there. The page holds no list of its own: a Mench without one has no menu. */
    const listed = LEGEND.leftMenu || [], role = k => listed.filter(e => e.says && e.says[k]);
    const plain = e => !e.says.profile && !e.says.button && !e.says.fold && !e.says.foot;
    const opens = e => !!e.page;                              // an app with a view of its own, which a menu can lead to: the server says which have one (hasView, server.js)
    // the open page: the entry that leads to its address (an app, a pin, the member's own profile), or to its app. An app that is open on
    // something, where the menu holds it with that (Tasks with one space, whichever of its tasks is open), is that entry and not the app's own
    const openAt = decodeURIComponent(location.pathname).toLowerCase(), whole = openAt + location.search.toLowerCase(), at = e => String(e[0]).toLowerCase(), leads = e => at(e).lastIndexOf('/') > 0 && (openAt + '/').startsWith(at(e) + '/') && !(TAB_OF[name] && /[?&]tab=/.test(whole));      // (the payroll of a space is not its tasks)
    const onIt = () => (location.search && all.find(e => at(e) === whole)) || all.filter(leads).sort((a, b) => at(b).length - at(a).length)[0];
    // (a tab is its app, where the menu has that. One that is an app by itself too is the one of the two the menu has: Calendar open by itself is Tasks there, and Projects open in People is Projects)
    const app = overOf(name) || name, bornAs = v => String(APP_VIEWS[v] || '').toLowerCase(), stands = () => [app, name, ...(TAB_OF[name] || [])].find(v => all.some(y => !!y[5] && y[5] === bornAs(v))) || app, isCur = e => { const x = onIt(); return x ? at(e) === at(x) : at(e) === openAt || (!!e[5] && e[5] === bornAs(stands())); };
    const cur = e => isCur(e) ? ' aria-current="page"' : '';
    const hrefOf = e => e[0], label = e => e[3], draw = e => e[4] || icon(e[2]);
    // an entry as it is drawn: where it leads, nothing, an icon to fall back on, its name, its picture, what the open page is matched by, the entry itself
    const entry = e => [e.href, '', 'grid', e.name, coverIcon(e.cover, 'grid'), e.key || e.born, e];
    const mine = ME ? ['/@' + ME.handle, '', '', ME.name || ME.handle, ownPic(), '', role('profile')[0] || null] : null;      // the member themselves, by their own name and picture
    // a pinned entity is its picture and name, a pinned intent its hashtag, or its title where that says nothing (under the picture of the AI app it references, where it does), and one an app opens is under the picture of that app
    const viewAt = o => { try { return (o.view && viewTo(o.view)) || o.href; } catch (e) { return o.href; } };      // a pinned view leads to the page of its app, narrowed as it says (page/keptviews.js)
    const pinned = o => [viewAt(o), '', o.pin === 'entity' ? 'user' : 'hashtag', o.pin === 'intent' && !o.app ? o.name.replace(/^#/, '') : o.name, o.app ? coverIcon(o.cover, 'grid') : o.pin === 'entity' ? avatar(o) : o.cover ? coverIcon(o.cover, 'hashtag') : icon('hashtag'), '', { ...o, says: {} }];
    /* Which menu it is: the closest, with what the member pinned and sorted themselves over it. The server says it (apps/3904759.js): theirs
       (ME.menu.list), else the site's (SITE.menu.list, the same for everybody, so what its reader is not shown is left out here), and where
       there is neither, everyone's, which is Mench's own list. An entry keeps what Mench's list calls it here. Then the
       member's profile, last. */
    const theirs = (ME && ME.menu && ME.menu.list) || (SITE.menu && SITE.menu.list && SITE.menu.list.filter(a => (ME || !a.members) && opensTo(a))) || null;
    const menu = theirs ? theirs.map(o => { if (o.pin) return pinned(o); const known = listed.find(x => x.born === o.born); return entry({ ...o, key: known ? known.key : '', says: {} }); })
      : listed.filter(e => plain(e) && opens(e) && (!!ME || !e.members)).map(entry), all = [...menu, ...(mine ? [mine] : [])];      // (a visitor is not shown one Mench keeps for members)
    menuApps = new Set(menu.map(e => String((e[6] && !e[6].pin && e[6].born) || e[5] || '').toLowerCase()));
    const button = k => role('button').find(e => (k === 'member' ? !e.says.visitor && !e.says.admin : e.says[k])) || null;      // the big button under the menu: a member's, a visitor's, an administrator's second one
    // the lists at the foot that are drawn by code of their own: Who to Follow, for everybody, and AI Chats and Recently Created, for a signed-in member, on every page but the home page. Whether
    // each shows here is its menu's to say, as it is of every widget (wdgOn, page/menufoot.js)
    const atFoot = b => role('foot').find(e => String(e.born).toLowerCase() === b) || null, theirOwn = b => (ME && name !== 'home' && atFoot(b)) || null;
    chromeMenu = { drawn: true, list: menu.map(e => e[6]).filter(Boolean), fold: role('fold')[0] || null, foot: atFoot('whotofollow'), recent: theirOwn('recentlycreated'), aichats: theirOwn('aichats') };
    document.body.classList.toggle('at-home', name === 'home');
    for (const [kind, its] of [['wide', WIDE], ['full', FULL], ['sheets', SHEETS]]) document.body.classList.toggle(kind, its.has(name));
    // the entry of the page open wears its icon solid: where its classes say "far " (regular), they say "fas " (solid)
    // instead, and nothing changes for an icon that is not regular
    const drawn = e => { const h = draw(e); return isCur(e) ? h.replace(/(<i class="(?:[^"]*\s)?)far (?=[^"]*")/, '$1fas ') : h; };
    const numKey = e => e === mine ? 'myprofile' : e[6] && e[6].pin ? (e[6].pin === 'intent' ? '/' + e[6].hashtag : '/@' + e[6].handle).toLowerCase() : e[6] && e[6].born ? String(e[6].born).toLowerCase() : String(e[5] || e[0] || '').toLowerCase(), num = () => '<b class="mnum" data-mnum hidden></b>';      // (a pin, whichever app opens it, by its own address: what is new under it)
    const tip = e => e[6] && e[6].pin ? ' title="' + (e[6].app ? Hx('SayIn8hig', "{} in {}", esc(e[3]), esc(e[6].by)) : esc(e[3])) + '"' : '';      // a pin by its whole name, and which app opens it
    const keyed = e => { const k = e === mine ? '' : menuKey(e[6]); return k ? ' data-k="' + esc(k) + '"' : ''; };      // what a pin and the order of the menu know it by (page/leftmenupins.js)
    // the one big button: write when signed in, for whoever was given it (@MayUseNewButton), and sign in when not. It is what stands in its place around the menu, and is not drawn where nothing does
    const big = ME && !given('MayUseNewButton') ? null : button(ME ? 'member' : 'visitor'), bigName = big ? big.name : '';
    // whoever has that button begins with a pin in one press as well: a plus at the end of its row opens the writing window with it referenced (data-with, page/leftmenupins.js). It stands over the row, so it takes no room of its own
    const withIt = e => { const o = ME && big && e[6] && e[6].pin ? e[6] : null; return !o ? '' : '<button type="button" class="nplus" data-with="' + esc((o.pin === 'intent' ? '#' + o.hashtag : '@' + o.handle)) + '" aria-label="' + Hx('SayWith5dc0', "{} with {}", esc(bigName), esc(e[3])) + '" title="' + Hx('SayWith5dc0', "{} with {}", esc(bigName), esc(e[3])) + '">' + icon('plus') + '</button>'; };
    $('nav').innerHTML = all.map(e => '<a href="' + esc(hrefOf(e)) + '"' + tip(e) + cur(e) + keyed(e) + ' data-mkey="' + esc(numKey(e)) + '">' + drawn(e) + num(e) + '<span>' + esc(label(e)) + '</span></a>' + withIt(e)).join('');
    /* The bar at the foot of a phone is the left menu: every entry of it in its order, in a strip that moves sideways where there are more than fit, the last one in sight by half, which says so. Beside it
       stands the member's own profile, always there, and, for whoever has it in the menu, the button that writes an intent, a filled circle so that it is taken for no entry. In which order the three stand is
       Mench's to say, by what is under @PhoneBar. Each is as wide as the next, with nothing between them: the strip says how many it holds (--k), and takes as many parts of the bar. A visitor has the button that
       signs in. Last in the strip is the cog that opens the Left Menu Editor, which a wide screen keeps at the foot of its open menu. The strip stays where the reader left it from page to page; arriving on a
       page whose entry is past the edge, it opens on that entry. */
    const barRow = (e, cls) => '<a' + (cls ? ' class="' + cls + '"' : '') + ' href="' + esc(hrefOf(e)) + '" aria-label="' + esc(label(e)) + '"' + cur(e) + keyed(e) + ' data-mkey="' + esc(numKey(e)) + '">' + drawn(e) + num(e) + '</a>';
    const stripWas = $('tabstrip'), stripAt = stripWas ? stripWas.scrollLeft : -1;
    const inBar = { menu: () => '<div class="tabstrip" id="tabstrip" style="--k:' + (menu.length + (menuMay('any') ? 1 : 0)) + '">' + menu.map(e => barRow(e)).join('')
        + (menuMay('any') ? '<button type="button" class="tabcog" data-mymenu aria-label="' + Hx('SayCustomizeThisMenu', "Customize this menu") + '" title="' + Hx('SayCustomizeThisMenu', "Customize this menu") + '">' + icon('gear') + '</button>' : '') + '</div>',
      profile: () => barRow(mine, 'tabme'), button: () => (big ? '<a class="tabnew" href="#" data-compose aria-label="' + esc(bigName) + '" title="' + esc(bigName) + '"><span>' + icon('plus') + '</span></a>' : '') };
    /* A visitor's bar is the one button that signs in, and nothing else. It leads where the site's own sign-in button leads,
       its login page, on every domain alike. */
    $('tabbar').innerHTML = !ME ? '<a class="tabsignin" href="' + esc(big && big.href ? big.href : urlOf('login')) + '"' + (name === 'login' ? ' aria-current="page"' : '') + '>' + icon('user') + '<span>' + Hx('SaySignInOrJoin', "Sign in or join") + '</span></a>'
      : (LEGEND.phoneBar || []).map(k => inBar[k]()).join('');
    const strip = $('tabstrip'), here = strip ? strip.querySelector('[aria-current="page"]') : null;
    if (!strip) { /* a visitor's bar has no strip */ }
    else if (stripAt >= 0) strip.scrollLeft = stripAt;
    else if (here && strip.clientWidth) { const at = here.getBoundingClientRect().left - strip.getBoundingClientRect().left; if (at + here.offsetWidth > strip.clientWidth) strip.scrollLeft = at - (strip.clientWidth - here.offsetWidth) / 2; }
    stripEdge();
    if (!sug.all && chromeMenu.foot && wdgOn('whotofollow')) sugLoaded(); else sugDraw();
    recentDraw(); aiChatsShow(); widgetsDraw();
    if (ME) ahead();
    menuNums(); menuPaint();
    chromeAt = name; railDraw(); tools(); lookOwn(); designOwn();
    $('intentbtn').innerHTML = big ? coverIcon(big.cover, ME ? 'feather' : 'user') + '<span>' + esc(big.name) + '</span>' : '';
    $('intentbtn').href = ME ? '#' : big ? big.href : urlOf('login'); $('intentbtn').toggleAttribute('data-compose', !!ME);      // signed in, it opens the composer over the page; it has no page of its own
    $('intentbtn').setAttribute('aria-label', bigName);
    $('intentbtn').title = ME && big ? bigName + keySaid(big.born) : '';      // with the key that does the same
    $('intentbtn').hidden = (!ME && name === 'login') || !big;
    // the sign-in page stands alone, and so do the pages a space has for visitors, the page of a stay as its guest sees it and the page a code on the wall opens: no menu, no tabs. Which pages these are, Mench says (BARE, page/start.js)
    document.body.classList.toggle('bare', BARE.has(name) && (AS_GUEST[name] ? AS_GUEST[name]() : !ME));
    let ub = $('memberbtn');                                   // the second button: a new entity, in a window
    // New Entity is shown to whoever was given its button (@MayUseNewEntityButton); every member makes entities without it
    const second = button('admin'), makes = !!second && given('MayUseNewEntityButton') && opensTo(second);
    if (makes && !ub) { ub = document.createElement('button'); ub.type = 'button'; ub.id = 'memberbtn'; ub.className = 'btn line big'; ub.setAttribute('data-newentity', ''); $('intentbtn').after(ub); }
    if (ub) { ub.hidden = !makes; if (second) { ub.innerHTML = coverIcon(second.cover, 'user') + '<span>' + esc(second.name) + '</span>'; ub.setAttribute('aria-label', second.name); ub.title = second.name + keySaid(second.born); } }          // on the sign-in page itself the button would lead nowhere new
    for (const el of [$('brand'), $('mbrand')]) {            // every site wears its own name and logo
      el.innerHTML = siteLogo('b') + '<span>' + esc(SITE.name) + '</span>';
      el.classList.toggle('long', String(SITE.name).length > (el.id === 'brand' ? 9 : 11));      // in the menu, a name of ten letters is set smaller too, so it stays on one line (Atlas Camp)
    }    railFit(true); wholeHandle();      // on a phone, the handle that brings the whole menu up (page/wholemenu.js)
  }
  // On a site's home page its background picture or video fills the whole window, behind the menu and the page.
  const onPicture = name => name === 'home' || name === 'geniehome';
  function backdrop(on) {
    const box = $('backdrop'), bg = SITE.background || '';
    document.body.classList.toggle('lit', on && !!bg);
    document.body.classList.toggle('ink-dark', on && !!bg && SITE.ink === 'dark');     // a bright picture: Mench says to write over it in black
    railFit();                                               // over a picture the menu's entries scroll in a box of their own
    if (!box || !bg) return;
    let v = box.querySelector('video');
    if (on && !box.firstChild) {
      const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      box.innerHTML = /\.(mp4|webm|mov)(\?|$)/i.test(bg) ? '<video src="' + esc(bg) + (still ? '#t=0.1' : '') + '" muted loop playsinline preload="auto"' + (still ? '' : ' autoplay') + '></video>' : '<img src="' + esc(bg) + '" alt="">';
      v = box.querySelector('video');
      box.firstChild.addEventListener('error', () => { SITE.background = ''; box.innerHTML = ''; document.body.classList.remove('lit'); if (onPicture(route()[0])) render(); });   // a background that is gone
    }
    if (v && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) { if (on) v.play().catch(() => {}); else v.pause(); }
  }
