  /* ---------- shell and routing ---------- */
  let appsOpen = '';                                         // an app the Apps page is to ask for as it opens (its address was typed with nothing to open on)
  // What an app opened on stood in a field of its address before every app said it the same way (appOn, page/start.js). A link that was written so still leads there, and
  // is shown as it is written now: each field, with what it holds, an entity (@) or an intent
  const WAS = { tasks: { ws: '@', task: '' }, spaces: { space: '@' }, ledger: { entity: '@', intent: '' }, loops: { loop: '' }, payroll: { space: '@' }, geniebilling: { company: '@' }, mydata: { chat: '' }, distill: { of: '@' }, knowledgesources: { of: '@' }, domains: { from: '' }, agreements: { by: '@' }, pms: { add: '@' }, backgroundview: { job: '@' } };
  const WAS_TABS = new Set(['payroll']);                    // the apps that had tabs of their own, before they were one
  // The page of these stays the page it is, whichever entity or intent it is opened on: a list that shows another part of itself, or opens one of its lines
  const STAYS = new Set(['tasks', 'spaces', 'ledger', 'expenses', 'payroll', 'geniebilling', 'mydata', 'backgroundview']);
  function route() {
    const path = decodeURIComponent(location.pathname).replace(/^\/+|\/+$/g, '');
    const asks = new URLSearchParams(location.search), was = asks.get('team') || asks.get('project');      // a link written before Spaces had its name asks for a space by one of these
    if (was) { asks.delete('team'); asks.delete('project'); asks.set('space', was); history.replaceState(null, '', location.pathname + '?' + asks + location.hash); }
    if (!path) return ['home'];
    if (path.startsWith('@')) return ['entity', path.slice(1)];
    const [first, ...behind] = path.split('/'), [second] = behind, spelled = '/' + first.toLowerCase();
    if (spelled === urlOf('doc') && !second) { appsOpen = 'doc'; return ['apps', '']; }      // a document is of an intent: with none named, the Apps page asks which
    const app = PAGES.find(v => spelled === appPath(v));      // an app, at the handle the ledger gives it
    if (app) {
      const on = behind.filter(Boolean), said = (asks.get('tab') || '').toLowerCase(), its = Object.keys(TAB_OF).filter(v => standsIn(v).includes(app)), goes = view => history.replaceState(null, '', (to => to + (String(asks) ? (to.includes('?') ? '&' : '?') + asks : ''))(appOn(view, on)) + location.hash);
      // one that is a tab of another, and no app by itself: the address it had leads to its tab, with what it was opened on and whatever else it said. The tabs Payroll has of its own are its views there, and
      // the one Calendar had is a tab of Reservations
      let view = app === 'calendar' && said === 'multi' ? 'multicalendar' : app, moved = view !== app || (!!TAB_OF[app] && !ALONE.has(app));
      if (moved) { asks.delete('tab'); if (said && WAS_TABS.has(view)) asks.set('view', said); }
      else if (its.length) {                                  // one of its tabs: by the handle its app has today, or by the one it was born with, which a link from before says; or what was one, and is an app by itself again
        const tab = said && (its.find(v => appPath(v) === '/' + said) || its.find(v => APP_VIEWS[v].toLowerCase() === said)), own = !said || tab ? '' : PAGES.find(v => v !== app && !TAB_OF[v] && appPath(v) === '/' + said);
        if (own) { asks.delete('tab'); goes(own); return route(); }
        view = tab || firstOf(app) || app; moved = !!tab && tab === firstOf(app);      // (the first of them needs no word in its address)
      }
      for (const [k, sign] of Object.entries(WAS[view] || {}).filter(([k]) => asks.get(k))) { const x = sign + asks.get(k).replace(/^[@#]/, ''); asks.delete(k); moved = true; if (sign) on.unshift(x); else on.push(x); }
      // in Apps, a loop or a skill is an intent, which opens on its own page, and what a tab was opened on is a page of Apps itself (a connector)
      const inApps = on.length && (overOf(view) || view) === 'apps'; if (inApps && on[0][0] !== '@') { asks.delete('tab'); history.replaceState(null, '', '/' + plainly(on[0]) + (String(asks) ? '?' + asks : '') + location.hash); return route(); }
      if (moved) { if (TAB_OF[view]) asks.delete('tab'); goes(view); }
      return [inApps ? 'apps' : view, on.join('/')];
    }
    if (spelled === '/doc') { history.replaceState(null, '', appOn('doc', second) + location.search + location.hash); return route(); }      // Documents' old address still leads to it
    // An intent's page and an entity's page are apps too (@Intent, @Profile): each also opens at its app's own address followed by
    // what it opens on, like every app that asks for an intent or an entity. /profile alone is the member's own; /intent alone
    // has nothing to open, so it is the Apps page asking which intent.
    if (spelled === '/notifications') { const work = asks.get('tab') && menuChoices('MessagesTabs').find(e => e.key === 'work'); history.replaceState(null, '', work ? partUrl('messages', work) : urlOf('messages')); return route(); }      // what others did stands in the conversation with each of them, and what is at work in the other tab of Messages
    if (['/teams', '/projects', '/workspaces'].includes(spelled)) { history.replaceState(null, '', appOn('spaces', second) + location.search + location.hash); return route(); }      // the addresses Spaces had before still lead to it
    if (['/contexthub', '/contextstore', '/contextcosts'].includes(spelled)) { const own = ME ? '@' + ME.handle : ''; history.replaceState(null, '', appOn('context', own)); return ['context', own]; }      // what those showed is on each entity's own Context
    if (spelled === '/aiusage') return ['usage', second || ''];      // AI Settings' old address still leads to it
    if (spelled === '/' + String(H('Post')).toLowerCase()) { if (second) return ['intent', second]; appsOpen = 'Post'; return ['apps', '']; }
    if (spelled === '/' + String(H('Profile')).toLowerCase()) return second ? ['entity', second.replace(/^@/, '')] : ME ? ['entity', ME.handle] : ['login', ''];
    return ['intent', first];
  }
  // The menu has no Home: the logo at its top leads there, and on the home page itself the logo steps aside for the page's own.
  // Every entry stands for an entity on the ledger and is named, drawn and addressed by it: Search is @Search, the stats page
  // is @stats, leaving is @logout. [the page in this code, the entity on the ledger, an icon of the small free set]
  const NAV = [['explore', 'Search', 'search'], ['messages', 'Messages', 'comment'], ['saved', 'saved', 'bookmark'], ['tasks', 'tasks', 'check'], ['apps', 'apps', 'grid']];      // the stats are an app among the others      // Feed is in Apps only, for now; a member who follows it has it in their menu
  const OUT = ['logout', 'logout', 'arrow-left'];
  /* The menu folds to its icons, and it stays as the reader left it on every page: open stays open and folded stays folded
     whichever entry is opened, Tasks and Messages among them. Only its own control changes it. A small screen shows it
     folded, or as the bar at the foot, whatever is kept. A member's is kept with them (@FoldedMenus, keeps.js), the same on every
     device; a visitor's in this browser. */
  let chromeAt = '', chromeMenu = { ledgers: false, fold: null, foot: null, now: [], std: [] };      // what the ledger's list of the menu says of its fold and its foot, as last drawn
  const store = (k, v) => { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) { /* a browser that keeps nothing: the choice lasts the visit */ } };
  const stored = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  let foldsHere = true;                                                    // whether this browser may still keep some from before they went with the member
  function foldKept(k) {
    if (!ME) return k === 'menu' ? stored('mench.fold') === '1' : undefined;
    if (foldsHere) { foldsHere = false; for (const [x, key] of [['menu', 'mench.fold'], ...['tasks.wide', 'tasks.slim', 'messages.wide', 'messages.slim'].map(s => [s, 'mench.side.' + s])]) { const v = carried(key); if (v !== null && foldKept(x) === undefined) foldKeep(x, v === '1'); } }
    return ((ME.kept || {}).folds || {})[k]; }
  const foldKeep = (k, f) => ME ? keepSoon('folds', { ...((ME.kept || {}).folds || {}), [k]: f }, 400) : store('mench.fold', f ? '1' : '0');
  const folded = () => !!foldKept('menu');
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
     none the site's own, each an option the ledger says how to draw (fonts.js). The server puts the reader's design in
     the page as it sends it; this keeps the page in step when the member signs in or out, when a choice is saved here
     or anywhere else, and while one is tried in the editor before it is saved. */
  let designTry = null, designSeen = null, designAll = null;
  // the rules a design comes to: the same text the server writes (fonts.js, rules)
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
    // a color changed on the ledger while this page is open: it takes the sheet of now, where the code of the site is still the one it runs
    const now = document.querySelector('link[href^="/styles.css"]'), want = LEDGER.look && '/styles.css?v=' + LEDGER.look, code = h => h.split('=')[1].split('-')[0];
    if (now && want && now.getAttribute('href') !== want && code(now.getAttribute('href')) === code(want)) { const l = now.cloneNode(); l.setAttribute('href', want); l.onload = () => now.remove(); now.after(l); }
  }
  // choosing a font or a size in the editor shows it at once; Save keeps it, and closing without saving puts the page back
  document.addEventListener('change', async e => { const r = e.target; if (!r.matches || !r.matches('.dpf input[type="radio"]') || !r.checked) return;
    designAll = designAll || get('/api/fonts').catch(() => null);
    const all = await designAll, o = all && all.options && all.options[r.value];
    if (!o || !r.checked) return;
    designTry = { ...(designTry || {}), [o.kind]: o }; designOwn(); });
  document.addEventListener('close', e => { if (!designTry || e.target.id !== 'dlg') return; designTry = null;      // the editor itself, not a question asked over it
    setTimeout(async () => { const [me, site] = await Promise.all([get('/api/me').catch(() => null), get('/site.json').catch(() => null)]); if (me) ME = me.entity; if (site && site.design !== undefined) SITE.design = site.design; designOwn(); }, 300); }, true);
  function tools() {
    let box = document.querySelector('.railtools');
    if (!box) { box = document.createElement('div'); box.className = 'railtools'; ($('memberbtn') || $('intentbtn')).after(box); }
    // the control that folds the menu is an entry of the ledger's list too: its name and its picture are that entity's. A list without it has no fold, and the menu stays open
    const fe = chromeMenu.fold, none = chromeMenu.ledgers && !fe;
    if (none) document.body.classList.remove('folded');
    const f = document.body.classList.contains('folded');
    // beside it, in the open menu alone, the cog: a member's own menu for this site, for whoever may customize it for now:
    // everyone else has the site's own menu
    const cog = given('MayChangeMenus') && !ME.viaKey ? '<button type="button" class="mcog" data-mymenu aria-label="' + Hx('SayCustomizeThisMenu', "Customize this menu") + '" title="' + Hx('SayCustomizeThisMenu', "Customize this menu") + '">' + icon('gear') + '</button>' : '';
    box.innerHTML = (none ? '' : '<button type="button" data-fold aria-expanded="' + !f + '" aria-label="' + (f ? Hx('SayOpenTheMenu', "Open the menu") : Hx('SayMinimizeTheMenuToItsIcons', "Minimize the menu to its icons")) + '" title="' + (f ? Hx('SayOpenTheMenu', "Open the menu") : Hx('SayMinimizeTheMenuToItsIcons', "Minimize the menu to its icons")) + '">'
      + (fe ? '<b class="foldic">' + coverIcon(fe.cover, 'chevron-left') + '</b><span>' + esc(fe.name) + '</span>' : icon(f ? 'chevron-right' : 'chevron-left') + '<span>' + Hx('SayMinimizeMenu285r', "Minimize Menu") + '</span>') + '</button>') + cog;
    const old = document.querySelector('.mhead .mtheme'); if (old) old.remove();      // Appearance is in the member's profile now
  }
  document.addEventListener('click', e => {
    if (e.target.closest('[data-fold]')) { const f = !document.body.classList.contains('folded'); foldKeep('menu', f); document.body.classList.toggle('folded', f); tools(); if (!f) sugDraw(); fold2Fit(); return; }
  });
  /* The second menu, of an app that has one (Tasks' lists and spaces, Messages' conversations), folds to its icons
     like the first, each with its count. It never changes the first. Beside an open first menu it starts folded, and
     beside a folded one it starts open; the reader's own choice is kept for each of the two, so folding or opening the
     first shows the second as they last had it that way. */
  const railOpen = () => innerWidth > 960 && !(folded() && !(chromeMenu.ledgers && !chromeMenu.fold));      // at 960 and under the first menu is its icons whatever is kept
  const fold2At = kind => kind + (railOpen() ? '.wide' : '.slim'), fold2 = kind => foldKept(fold2At(kind)) ?? railOpen();
  // The second menu's width: dragged by its edge, or moved with the arrow keys there, and kept on the member's profile
  // (@SecondMenuWidth), one width for each app.
  const SIDE_DEFAULT = { tasks: 216, messages: 340 };
  const sideKept = kind => ((ME && ME.kept && ME.kept.widths) || {})[kind], sideWidth = kind => sideKept(kind) || SIDE_DEFAULT[kind];
  const sideStyle = kind => sideKept(kind) ? ' style="--side-w:' + sideKept(kind) + 'px"' : '';
  const sideGrip = kind => '<div class="sgrip" data-sgrip="' + kind + '" role="separator" aria-orientation="vertical" tabindex="0" aria-label="' + Hx('SayDragOrUseTheArrowKeys1kil', "{}: drag, or use the arrow keys", (esc((word('SecondMenuWidth') || {}).name || Tx('SayWidthOfThisList', "Width of this list")))) + '" aria-valuemin="160" aria-valuemax="560" aria-valuenow="' + sideWidth(kind) + '"></div>';
  function sideSet(grip, w, keep) {
    const box = grip.parentElement, kind = grip.dataset.sgrip; w = Math.max(160, Math.min(560, Math.round(w)));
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
    e.preventDefault(); sideSet(grip, Number(grip.getAttribute('aria-valuenow')) + (e.key === 'ArrowRight' ? 16 : -16), true);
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
  // the second menu of the page open, shown as it is kept for the first menu's way now: after the first is folded or opened, and when the window crosses the width where the first becomes its icons
  function fold2Fit() { const kind = document.querySelector('.tasks') ? 'tasks' : document.querySelector('.mcols') ? 'messages' : ''; if (kind) fold2Set(kind, fold2(kind), false); }
  let railWas = null; addEventListener('resize', () => { const o = railOpen(); if (o !== railWas) { railWas = o; fold2Fit(); } });
  function chrome(name) {
    /* The left menu is the ledger's: every entry and every button of it is an entity placed under @LeftMenu, in its order,
       and what the link that places one says decides whose menu it is in (leftmenu.js). So the menu is changed on the
       ledger: its entries, their order, their names and their covers. The page holds no list of its own; NAV is what it
       falls back on only where a ledger has no such list. */
    const listed = LEDGER.leftMenu || [], role = k => listed.filter(e => e.says && e.says[k]);
    const plain = e => !e.says.profile && !e.says.button && !e.says.fold && !e.says.foot;
    const opens = e => !!e.page;                              // an app with a view of its own, which a menu can lead to: the server says which have one (hasView, server.js)
    const ledgers = listed.some(e => plain(e) && !e.says.follow && opens(e));
    const hrefOf = e => e[0].startsWith('/') ? e[0] : urlOf(e[0]);
    // the open page: the entry that leads to its address (an app, a pin, the member's own profile), or to its app. An app that is open on
    // something, where the menu holds it with that (Tasks with one space, whichever of its tasks is open), is that entry and not the app's own
    const openAt = decodeURIComponent(location.pathname).toLowerCase(), whole = openAt + location.search.toLowerCase(), at = e => String(e[0]).toLowerCase(), leads = e => at(e).lastIndexOf('/') > 0 && (openAt + '/').startsWith(at(e) + '/') && !(TAB_OF[name] && /[?&]tab=/.test(whole));      // (the payroll of a space is not its tasks)
    const onIt = () => (location.search && all.find(e => at(e) === whole)) || all.filter(leads).sort((a, b) => at(b).length - at(a).length)[0];
    // (a tab is its app; and Tasks open by itself is Operations, where the menu has that alone)
    const app = overOf(name) || name, bornAs = v => String(APP_VIEWS[v] || '').toLowerCase(), isCur = e => { const x = onIt(); return x ? at(e) === at(x) : e[0] === app || at(e) === openAt || (!!e[5] && e[5] === bornAs(TAB_OF[app] && !all.some(y => y[5] === bornAs(app)) ? TAB_OF[app] : app)); };
    const cur = e => isCur(e) ? ' aria-current="page"' : '';
    const label = e => e[1] ? W(e[1]) : e[3], draw = e => e[4] || (e[1] ? pic(e[1], e[2]) : icon(e[2]));
    // What a member follows and blocks themselves shapes the site's menu for them, until they have a menu of their own here or
    // the default menu by their own choice (the server then says nothing of either: menuWhole in server.js)
    const theirs = { add: (ME && ME.menu && ME.menu.add) || [], hide: (ME && ME.menu && ME.menu.hide) || [] }, bornOf = e => String(e[1]).toLowerCase();
    // an app the site follows is in the menu of everyone there who can open it: not a visitor's when it asks for a sign-in,
    // and an administrator's alone while it sits under a superpower
    const sites = ((SITE.menu && SITE.menu.add) || []).filter(a => (ME || !a.members) && opensTo(a));
    // an entry as it is drawn: where it leads, no name of this code's (the ledger's own is shown), an icon to fall back on, its name, its picture, what the open page is matched by, the entry itself
    const spare = Object.fromEntries(NAV.map(x => [String(x[1]).toLowerCase(), x[2]]));      // the picture drawn where an entry's own cover cannot be: the one this page drew for it before the list was the ledger's
    const entry = e => [e.href, '', 'grid', e.name, coverIcon(e.cover, spare[e.key] || 'grid'), e.key || e.born, e];
    const profile = role('profile')[0], mine = ME ? ['/@' + ME.handle, '', 'user', ME.name || ME.handle, profile ? coverIcon(profile.cover, 'user') : '', '', profile || null] : null;
    /* The member's own menu on this site: where they made one, from the cog at the foot of the open menu, it is the menu:
       the apps they chose, in their order, then their profile. The big button, the fold and the list at the foot stay as
       the ledger has them. An entry keeps what the ledger's own list calls it here. */
    const own = ME && ME.menu && Array.isArray(ME.menu.own) && ME.menu.own.length ? ME.menu.own : null;
    // a pinned entity is its picture and name, a pinned intent its hashtag (the picture of the AI app it references, where it
    // references one), and one that an app opens the picture of that app; each stands in the menu where it was put, among the apps
    const pinned = o => [o.href, '', o.pin === 'entity' ? 'user' : 'hashtag', o.pin === 'intent' && !o.app ? o.hashtag : o.name, o.app ? coverIcon(o.cover, 'grid') : o.pin === 'entity' ? avatar(o) : o.cover ? coverIcon(o.cover, 'hashtag') : icon('hashtag'), '', { ...o, says: {} }];
    /* The site's menu, as it is shaped on the ledger: an app the site blocks is left out, and an entry that is had by following is
       in the menu of everyone on a site that follows it. `add` and `out`: what one member follows and blocks, on top of it. */
    const siteMenu = (add, out) => {
      const hide = new Set([...((SITE.menu && SITE.menu.hide) || []), ...out]), follows = new Set([...sites, ...add].map(a => a.born)); let menu, all;
      if (ledgers) {
        // an entry of everyone's menu is offered to whoever can open it: a visitor is not offered one the ledger keeps for members. An entry had by
        // following is in the menu of whoever follows it (a site's follows are already held to who may open the app, above)
        const shown = e => opens(e) && !hide.has(e.born) && (e.says.follow ? follows.has(e.born) : (!!ME || !e.members));
        // An app the site follows is in its menu whether or not the ledger's list names it (Talk To Genie's own menu is made
        // by links from its entity to the apps): after the list's entries, before the profile
        const extra = sites.filter(a => !hide.has(a.born) && !listed.some(e => e.born === a.born)).map(a => entry({ ...a, key: '', says: {} }));
        menu = [...listed.filter(e => plain(e) && shown(e)).map(entry), ...extra];
        // the member's own profile stands where the ledger places it among the entries
        all = listed.flatMap(e => e.says.profile ? [...extra, ...(mine ? [mine] : [])] : plain(e) && shown(e) ? [entry(e)] : []);
        if (!listed.some(e => e.says.profile)) all.push(...extra);
        /* A site that put its menu in order, in its Default Left Menu: its entries in that order, an entry it does not name
           after them as they came, then the member's profile, as with a member's own menu. Which entries there are is still
           what the site follows and blocks. */
        const order = SITE.menu && Array.isArray(SITE.menu.order) && SITE.menu.order.length ? new Map(SITE.menu.order.map((b, i) => [String(b).toLowerCase(), i])) : null;
        if (order) {
          const rank = (e, i) => { const b = String((e[6] && e[6].born) || e[5] || '').toLowerCase(); return order.has(b) ? order.get(b) : 1e6 + i; };
          menu = menu.map((e, i) => [rank(e, i), e]).sort((x, y) => x[0] - y[0]).map(x => x[1]);
          all = [...menu, ...(mine ? [mine] : [])];
        }
        // the apps the site put in it with what they open on (Documents with #about): each at its place, and one with none after the entries
        const stand = ((SITE.menu && SITE.menu.pins) || []).filter(o => (ME || !o.members) && opensTo(o));
        for (const o of stand) menu.splice(o.num ? Math.min(o.num - 1, menu.length) : menu.length, 0, pinned(o));
        if (stand.length) all = [...menu, ...(mine ? [mine] : [])];
      } else {
        const seen = new Set(), added = [...sites, ...add].filter(a => !hide.has(a.born) && !NAV.some(e => bornOf(e) === a.born) && !seen.has(a.born) && seen.add(a.born)).map(a => [a.href, '', 'grid', a.name, coverIcon(a.cover, 'grid'), a.born]);
        menu = [...NAV.filter(e => !hide.has(bornOf(e))), ...added];
        all = ME ? [...menu, mine] : menu.filter(x => x[0] !== 'saved' && x[0] !== 'messages' && x[0] !== 'tasks');
      }
      return { menu, all };
    };
    // the default: the site's menu as this member has it with nothing of their own. The Left Menu Editor holds theirs against it, and Reset to default gives it back
    const std = siteMenu([], []); let { menu, all } = theirs.add.length || theirs.hide.length ? siteMenu(theirs.add, theirs.hide) : std;
    if (own) {
      menu = own.map(o => { if (o.pin) return pinned(o); const known = listed.find(x => x.born === o.born); return entry({ ...o, key: known ? known.key : '', says: {} }); });
      all = [...menu, ...(mine ? [mine] : [])];
    }
    // with the site's menu, a member's pins come after its entries, but for one the site has in it
    const loose = !own && ME && ME.menu && Array.isArray(ME.menu.pins) ? ME.menu.pins.map(pinned).filter(e => !menu.some(x => at(x) === at(e))) : [];
    if (loose.length) { menu = [...menu, ...loose]; all = [...all, ...loose]; }
    menuApps = new Set(menu.map(e => String((e[6] && !e[6].pin && e[6].born) || e[5] || e[1] || '').toLowerCase()));
    const button = k => role('button').find(e => (k === 'member' ? !e.says.visitor && !e.says.admin : e.says[k])) || null;      // the big button under the menu: a member's, a visitor's, an administrator's second one
    // the list at the foot: an entry that says "site" is offered only on a site that follows it (Who to Follow, on the four sites that adopted it)
    const adopted = new Set(((SITE.menu && SITE.menu.add) || []).map(a => a.born)), footOf = role('foot').find(e => !['recentlycreated', 'aichats'].includes(String(e.born).toLowerCase())) || null;
    // `now`: the entries drawn, as what a member's own menu starts from; `std`: those of the default
    const held = m => m.map(e => e[6]).filter(Boolean).map(o => ({ kind: o.pin || 'app', handle: o.handle || '', hashtag: o.hashtag, name: o.pin === 'intent' ? o.hashtag : o.name, cover: o.cover || '', app: o.app || '' }));
    // Recently Created is a list at the foot too, of its own: for a signed-in member, on every page but the home page, until
    // the site or the member leaves it out
    const recentOf = role('foot').find(e => String(e.born).toLowerCase() === 'recentlycreated') || null, off = new Set([...((SITE.menu && SITE.menu.hide) || []), ...theirs.hide]);
    chromeMenu = { ledgers, fold: role('fold')[0] || null, foot: footOf && (!footOf.says.site || adopted.has(footOf.born)) ? footOf : null, now: held(menu), std: held(std.menu), recent: recentOf && ME && name !== 'home' && !off.has(recentOf.born) ? recentOf : null,
      aichats: (c => c && ME && name !== 'home' && !off.has(c.born) ? c : null)(role('foot').find(e => String(e.born).toLowerCase() === 'aichats')) };      // AI Chats: a list at the foot of its own too, above Recently Created
    document.body.classList.toggle('at-home', name === 'home');
    // Every page keeps the site's one width, so nothing moves left or right from page to page. Only a sheet takes the whole
    // screen, over everything, with its back arrow to return; Focus is a window over the page.
    document.body.classList.remove('wide');
    document.body.classList.toggle('full', name === 'sheet');
    // the entry of the page open wears its icon solid: where its classes say "far " (regular), they say "fas " (solid)
    // instead, and nothing changes for an icon that is not regular
    const drawn = e => { const h = draw(e); return isCur(e) ? h.replace(/(<i class="(?:[^"]*\s)?)far (?=[^"]*")/, '$1fas ') : h; };
    const numKey = e => e === mine ? 'myprofile' : e[6] && e[6].born ? String(e[6].born).toLowerCase() : String(e[5] || e[0] || '').toLowerCase(), num = e => e[6] && e[6].pin && e[6].app ? '' : '<b class="mnum" data-mnum hidden></b>';      // (an app with what it opens on has none)
    const tip = e => e[6] && e[6].app ? ' title="' + Hx('SayIn8hig', "{} in {}", esc(e[3]), esc(e[6].by)) + '"' : '';      // which app opens it
    $('nav').innerHTML = all.map(e => '<a href="' + esc(hrefOf(e)) + '"' + tip(e) + cur(e) + ' data-mkey="' + esc(numKey(e)) + '">' + drawn(e) + num(e) + '<span>' + esc(label(e)) + '</span></a>').join('');
    // the one big button: write when signed in, sign in when not. On a ledger that lists the menu, it is the entry the list marks as the button
    const big = ledgers ? button(ME ? 'member' : 'visitor') : null, bigName = big ? big.name : ME ? W('NewIdea') : W('login');
    /* The bar at the foot of a phone is the left menu. First, and always there, the button that writes an intent, "in a
       very clear plus way that's different from the menu"; then the member's own profile, always there too; then every
       entry of the menu in its order, in a strip that moves sideways: "the top 5 are shown. The 6th one needs to be kind
       of half shown to indicate that there is more". A visitor has the button that signs in where the plus is. Last in
       the strip is the cog that opens the Left Menu Editor, which a wide screen keeps at the foot of its open menu. The
       strip stays where the reader left it from page to page; arriving on a page whose entry is past the edge, it opens
       on that entry. */
    const barRow = (e, cls) => '<a' + (cls ? ' class="' + cls + '"' : '') + ' href="' + esc(hrefOf(e)) + '" aria-label="' + esc(label(e)) + '"' + cur(e) + ' data-mkey="' + esc(numKey(e)) + '">' + drawn(e) + num(e) + '</a>';
    const stripWas = $('tabstrip'), stripAt = stripWas ? stripWas.scrollLeft : -1;
    /* A visitor's bar is the one button that signs in, and nothing else. It leads where the site's own sign-in button leads,
       its login page, on every domain alike. */
    $('tabbar').innerHTML = !ME ? '<a class="tabsignin" href="' + esc(big && big.href ? big.href : urlOf('login')) + '"' + (name === 'login' ? ' aria-current="page"' : '') + '>' + icon('user') + '<span>' + Hx('SayLogInOrSignUp', "Log in or sign up") + '</span></a>'
      : '<a class="tabnew" href="#" data-compose aria-label="' + esc(bigName) + '" title="' + esc(bigName) + '">' + icon('plus') + '</a>' + barRow(mine, 'tabme')
      + '<div class="tabstrip" id="tabstrip">' + all.filter(e => e !== mine).map(e => barRow(e)).join('')
      + (!ME.viaKey && given('MayChangeMenus') ? '<button type="button" class="tabcog" data-mymenu aria-label="' + Hx('SayCustomizeThisMenu', "Customize this menu") + '" title="' + Hx('SayCustomizeThisMenu', "Customize this menu") + '">' + icon('gear') + '</button>' : '') + '</div>';
    const strip = $('tabstrip'), here = strip ? strip.querySelector('[aria-current="page"]') : null;
    if (!strip) { /* a visitor's bar has no strip */ }
    else if (stripAt >= 0) strip.scrollLeft = stripAt;
    else if (here && strip.clientWidth) { const at = here.getBoundingClientRect().left - strip.getBoundingClientRect().left; if (at + here.offsetWidth > strip.clientWidth) strip.scrollLeft = at - (strip.clientWidth - here.offsetWidth) / 2; }
    if (!sug.all && (chromeMenu.foot || !ledgers)) sugLoad(); else sugDraw();
    recentDraw(); aiChatsDraw(); widgetsDraw();
    if (ME && !refRead) setTimeout(() => { if (!refRead) refData(); }, 200);      // the writing window's menus, read once the page has settled, so they open at once      // a site that does not offer the list does not ask for it
    menuNums(); menuPaint();
    chromeAt = name; document.body.classList.toggle('folded', folded()); tools(); lookOwn(); designOwn();
    $('intentbtn').innerHTML = big ? coverIcon(big.cover, ME ? 'feather' : 'user') + '<span>' + esc(big.name) + '</span>' : ME ? pic('NewIdea', 'feather') + '<span>' + esc(W('NewIdea')) + '</span>' : pic('login', 'user') + '<span>' + esc(W('login')) + '</span>';
    $('intentbtn').href = ME ? '#' : big ? big.href : urlOf('login'); $('intentbtn').toggleAttribute('data-compose', !!ME);      // signed in, it opens the composer over the page; it has no page of its own
    $('intentbtn').setAttribute('aria-label', bigName);
    $('intentbtn').title = ME ? bigName + ' (N)' : '';      // the key that does the same
    $('intentbtn').hidden = (!ME && name === 'login') || (ledgers && !big);      // a ledger that lists the menu and no button has none
    document.body.classList.toggle('bare', name === 'login' && !ME);      // the sign-in page stands alone: no menu, no tabs
    let ub = $('memberbtn');                                   // the second button: a new entity, in a window
    // The New Entity button is every signed-in member's. An app the ledger places under a superpower is its holders' alone.
    const second = ledgers ? button('admin') : null, secondName = second ? second.name : W('NewEntity');
    const makes = !!ME && (!second || !second.gated || !!ME.ideation);
    if (makes && !ub) { ub = document.createElement('button'); ub.type = 'button'; ub.id = 'memberbtn'; ub.className = 'btn line big'; ub.setAttribute('data-newentity', ''); $('intentbtn').after(ub); }
    if (ub) { ub.hidden = !makes || (ledgers && !second); ub.innerHTML = (second ? coverIcon(second.cover, 'user') : pic('NewEntity', 'user')) + '<span>' + esc(secondName) + '</span>'; ub.setAttribute('aria-label', secondName); ub.title = secondName + ' (U)'; }          // on the sign-in page itself the button would lead nowhere new
    for (const el of [$('brand'), $('mbrand')]) {            // every site wears its own name and logo
      el.innerHTML = avatar({ cover: SITE.logo, name: SITE.name }, 'b') + '<span>' + esc(SITE.name) + '</span>';
      el.classList.toggle('long', String(SITE.name).length > (el.id === 'brand' ? 9 : 11));      // in the menu, a name of ten letters is set smaller too, so it stays on one line (Atlas Camp)
    }
  }
  // On a site's home page its background picture or video fills the whole window, behind the three columns.
  function backdrop(on) {
    const box = $('backdrop'), bg = SITE.background || '';
    document.body.classList.toggle('lit', on && !!bg);
    document.body.classList.toggle('ink-dark', on && !!bg && SITE.ink === 'dark');     // a bright picture: the ledger says to write over it in black
    if (!box || !bg) return;
    let v = box.querySelector('video');
    if (on && !box.firstChild) {
      const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      box.innerHTML = /\.(mp4|webm|mov)(\?|$)/i.test(bg) ? '<video src="' + esc(bg) + (still ? '#t=0.1' : '') + '" muted loop playsinline preload="auto"' + (still ? '' : ' autoplay') + '></video>' : '<img src="' + esc(bg) + '" alt="">';
      v = box.querySelector('video');
      box.firstChild.addEventListener('error', () => { SITE.background = ''; box.innerHTML = ''; document.body.classList.remove('lit'); if (route()[0] === 'home') render(); });   // a background that is gone
    }
    if (v && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) { if (on) v.play().catch(() => {}); else v.pause(); }
  }
