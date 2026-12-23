  /* The App Store: every app the ledger lists under @apps, and the window an app that works on a note or a source opens. */
  // The apps, as a shelf of them: an icon and a name each, six to a row where there is room. What an app is called by
  // (@handle) and what it does show when the pointer rests on it, as for any user. A press opens it; an app that
  // works on a post or a user asks for that first.
  views.apps = async () => {
    const r = await get('/api/apps');
    // the groups are the ledger's (@AppStoreGroups, menus.js): each under its own name, with the first line of its description under it, in the order of the menu's followers
    const GROUP = menuChoices('AppStoreGroups').map(e => [e.key, esc(e.name), esc(e.about)]);
    appShelf = new Map(r.apps.map(x => [x.handle.toLowerCase(), x]));
    const tile = x => { const can = !!(x.href || x.open), tag = can ? 'a' : 'div', flags = [x.power ? Tx('SayNeeds6mqw', "Needs {}", x.power) : '', x.scheduled ? Tx('SayRunsOnASchedule', "Runs on a schedule") : '', x.hidden ? Tx('SayHidden', "Hidden") : ''].filter(Boolean).join(' · ');
      return '<' + tag + ' class="app' + (can ? '' : ' off') + '"' + (can ? ' href="' + esc(x.href || '/@' + x.handle) + '"' : ' tabindex="0"') + ' data-glance="@' + esc(x.handle) + '" data-appq="' + esc([x.name, x.handle, x.about || x.bio || ''].join(' ').toLowerCase()) + '"' + (x.open && (x.inputs || !x.href) ? ' data-appin="' + esc(x.handle) + '"' : '')
        + (r.admin && (x.note || flags) ? ' title="' + esc([x.note, flags].filter(Boolean).join(' · ')) + '"' : '') + '><span class="appic">' + (coverIcon(x.cover, '') || avatar({ cover: x.cover, name: x.name })) + '</span><b>' + esc(x.name) + '</b>' + '</' + tag + '>'; };
    document.title = W('apps') + ' | ' + SITE.name;
    // the featured apps first, in the order @FeaturedApps lists them, then the rest. Leaving is an app for a member only.
    // A hidden app is on no shelf, an administrator's included (Shervin, 13 December 2026: "make them a hidden app so they're not shown in the app store"). It is still an app: it opens at its address, and the ledger lists it under @HiddenApp.
    const usable = x => x.status === 'live' && (x.href || x.open), apps = r.apps.filter(x => !x.hidden && (ME || x.handle.toLowerCase() !== String(H('logout')).toLowerCase()));
    const top = apps.filter(x => x.featured && usable(x)).sort((a, b) => a.featured - b.featured), rest = apps.filter(x => !top.includes(x));
    const shelfOf = list => '<div class="shelf">' + list.map(tile).join('') + '</div>';
    // a search box at the top, ready to type in when the page opens: the apps below narrow as it is typed (Shervin, 8 December)
    const fresh = !$('appq'); if (fresh) appsQuery = '';      // a page drawn again as the ledger moves keeps what was typed; arriving starts empty
    ready = (was => () => { if (was) was(); const b = $('appq'); if (!b) return; b.value = appsQuery; appsFilter(); if (fresh || document.activeElement === document.body) b.focus({ preventScroll: true }); })(ready);
    if (appsOpen) { const want = appShelf.get(String(H(appsOpen)).toLowerCase()); appsOpen = '';      // its address had nothing to open on: the page is the Apps page, asking for it
      if (want && want.open) ready = (was => () => { if (was) was(); history.replaceState(null, '', urlOf('apps')); if (want.inputs) appAsk(want); else appEnter(want); })(ready); }
    return appHead('apps') + installBox() + '<div class="appqbox"><label class="appqin">' + pic('Search', 'search') + '<input id="appq" type="search" placeholder="' + Hx('SaySearchApps', "Search apps") + '" aria-label="' + Hx('SaySearchApps', "Search apps") + '" autocomplete="off" spellcheck="false" enterkeyhint="go"></label><p class="appnone dim" id="appnone" hidden>' + Hx('SayNoAppIsCalledThat381n', "No app is called that.") + '</p></div>'
      + (r.admin ? '<div class="sample">' + icon('lock') + ' ' + Hx('SayMembersSeeTheLiveAppsOnlyYouSeeAllThatAreNot5iob', "Members see the live apps only. You see all {} that are not hidden, and where each one stands. The {} hidden apps are listed under {}.", apps.length, r.apps.length - apps.length, '<a class=\"u\" href=\"/@' + esc(H('HiddenApp')) + '\">@' + esc(H('HiddenApp')) + '</a>') + '</div>' : '')
      + (top.length ? '<h2 class="sec"><span>' + esc(W('FeaturedApps')) + '</span><b>' + top.length + '</b></h2>' + shelfOf(top) + (r.admin || !rest.length ? '' : '<h2 class="sec"><span>' + Hx('SayMoreApps', "More apps") + '</span><b>' + rest.length + '</b></h2>') : '')
      + GROUP.map(([k, title, line]) => { const list = rest.filter(x => x.status === k); return !list.length ? '' : (r.admin ? '<h2 class="sec"><span>' + title + '</span><b>' + list.length + '</b></h2><p class="hint pad">' + line + '</p>' : '') + '<div class="shelf">' + list.map(tile).join('') + '</div>'; }).join('')
      + (r.apps.length ? '' : empty(Tx('SayNoAppsYet', "No apps yet"), Tx('SayAppsWillBeListedHereAsTheyOpen1pvy', "Apps will be listed here as they open.")));
  };
  // The Apps page's search: every word typed must be in an app's name, handle or description. A heading whose apps are
  // all hidden goes with them; Enter opens the first app left, Escape empties the box.
  let appsQuery = '';
  function appsFilter() {
    const box = $('appq'); if (!box) return;
    appsQuery = box.value; const words = appsQuery.toLowerCase().trim().split(/\s+/).filter(Boolean);
    let any = 0;
    for (const a of document.querySelectorAll('#main .shelf [data-appq]')) { const hit = words.every(w => a.dataset.appq.includes(w)); a.hidden = !hit; if (hit) any++; }
    for (const sh of document.querySelectorAll('#main .shelf')) { const vis = !!sh.querySelector('[data-appq]:not([hidden])'); sh.hidden = !vis;
      let h = sh.previousElementSibling; while (h && (h.matches('.sec') || h.matches('.hint'))) { h.hidden = !vis; h = h.previousElementSibling; } }
    const none = $('appnone'); if (none) none.hidden = any > 0;
  }
  document.addEventListener('input', e => { if (e.target.id === 'appq') appsFilter(); });
  document.addEventListener('keydown', e => {
    if (e.target.id !== 'appq') return;
    if (e.key === 'Enter') { const first = document.querySelector('#main .shelf a[data-appq]:not([hidden])'); if (first) { e.preventDefault(); first.click(); } }
    else if (e.key === 'Escape' && e.target.value) { e.preventDefault(); e.target.value = ''; appsFilter(); }
  });
  /* ---------- an app that works on a post or a user asks for it first ----------
     The ledger says what each app takes (@AppInputs): a user, a post, both, or either. Opening such an app from the shelf
     opens this window: one search box for each thing it takes, and the app opens once each has been chosen. */
  let appShelf = new Map(), ain = { turn: 0, got: {} };
  function appEnter(x) {
    const p = ain.got.post ? ain.got.post.hashtag : '', u = ain.got.user ? ain.got.user.handle : '';
    const to = String(x.open).replace('{post}', encodeURIComponent(p)).replace('{user}', encodeURIComponent(u)).replace(/\{(Followers|Followings)\}/, (m, k) => encodeURIComponent(H(k)));
    const d = $('dlg'); if (d && d.open) d.close();
    if (to.startsWith('map:')) return treeMap({ name: x.name, cover: x.cover }, p);
    if (to.startsWith('ask:')) return composer({ reply: p, text: '@' + x.handle + ' ' });
    // the windows that write a post or a user are apps (Shervin, 12 December): each opens as its window, over the page
    if (to === 'new:post') return composer();
    if (to === 'new:user') return newUser(null);
    if (to.startsWith('edit:@')) return act('editUser', { k: 'user', user: u, own: !!ME && ME.handle.toLowerCase() === u.toLowerCase() });
    if (to.startsWith('edit:')) return composer({ edit: p });
    go(to);
  }
  function appAsk(x) {
    ain = { turn: 0, got: {} };
    const either = x.inputs === 'post|user', kinds = either ? ['any'] : [...new Set(x.inputs.split(' '))];
    const label = k => k === 'any' ? Tx('SayANoteOrASource', "A note or a source") : k === 'post' ? Tx('SayANote', "A note") : Tx('SayASource', "A source"), hint = k => k === 'any' ? Tx('SayTypeATitleAHashtagANameOrAnHandle87j5', "Type a title, a #hashtag, a name or an @handle") : k === 'post' ? Tx('SayTypeItsTitleOrItsHashtag7pxs', "Type its title or its #hashtag") : Tx('SayTypeANameOrAnHandle5p3b', "Type a name or an @handle");
    const d = dialog(x.name, coverIcon(x.cover, 'cube'), '<p class="say">' + esc(x.about || '') + '</p>'
      + kinds.map(k => '<div class="ainf" data-aink="' + k + '">' + fl('ain_' + k, label(k), '<input class="field" id="ain_' + k + '" type="search" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="' + esc(hint(k)) + '" data-ainq="' + k + '">')
        + '<div class="ainres" role="listbox" aria-label="' + esc(label(k)) + '"></div></div>').join('')
      + (x.ai ? '<p class="hint">' + Hx('SayYourQuestionOpensAsAReplyToThatNoteWithRefer9r9f', "Your question opens as a reply to that note, with @{} referenced.", esc(x.handle)) + ' <a class="u" href="/@' + esc(x.handle) + '" data-ainprofile>' + Hx('SayConnectOrManage17gi', "Connect or manage @{}", esc(x.handle)) + '</a></p>' : '')
      + dlgEnd(Tx('SayOpen3uj6', "Open {}", x.name)), { appin: x.handle });
    d.querySelector('button[type=submit]').disabled = true;
  }
  const ainRow = (kind, x) => kind === 'user' ? '<button type="button" role="option" data-ainpick="user" data-v="' + esc(x.handle) + '" data-n="' + esc(x.name || x.handle) + '">' + avatar(x) + '<span><b>' + esc(x.name || x.handle) + '</b><small>@' + esc(x.handle) + '</small></span></button>'
    : '<button type="button" role="option" data-ainpick="post" data-v="' + esc(x.hashtag) + '" data-n="' + esc(x.title || '#' + x.hashtag) + '"><span class="av sq">#</span><span><b>' + esc(x.title || '#' + x.hashtag) + '</b><small>#' + esc(x.hashtag) + '</small></span></button>';
  document.addEventListener('input', async e => {
    const box = e.target.closest('[data-ainq]'); if (!box) return;
    const wrap = box.closest('.ainf'), res = wrap.querySelector('.ainres'), k = box.dataset.ainq, text = box.value.trim(), mine = ++ain.turn;
    delete ain.got[k === 'any' ? (ain.got.post ? 'post' : 'user') : k]; wrap.classList.remove('has'); ainReady();
    if (text.replace(/^[@#]/, '').length < 2) { res.innerHTML = ''; return; }
    let r = null; try { r = await get('/api/search?q=' + encodeURIComponent(text)); } catch (err) { /* nothing found */ }
    if (mine !== ain.turn || !res.isConnected) return;
    const users = k === 'post' ? [] : ((r && r.users) || []).slice(0, 5), posts = k === 'user' ? [] : ((r && r.posts) || []).slice(0, 5);
    res.innerHTML = users.map(u => ainRow('user', u)).join('') + posts.map(p => ainRow('post', p)).join('') || '<p class="dim">' + Hx('SayNothingByThatName5h6z', "Nothing by that name.") + '</p>';
  });
  function ainReady() {
    const f = document.querySelector('#dlg form[data-appin]'); if (!f) return;
    const x = appShelf.get(f.dataset.appin.toLowerCase()), need = x.inputs === 'post|user' ? [] : [...new Set(x.inputs.split(' '))];
    f.querySelector('button[type=submit]').disabled = x.inputs === 'post|user' ? !(ain.got.post || ain.got.user) : !need.every(k => ain.got[k]);
  }
  document.addEventListener('click', e => {
    const t = e.target.closest('[data-appin]'), pick = e.target.closest('[data-ainpick]');
    if (t && t.matches('.app')) { const x = appShelf.get(t.dataset.appin.toLowerCase()); if (x) { e.preventDefault(); e.stopPropagation(); if (x.inputs) appAsk(x); else if (!ME) go(loginFor()); else appEnter(x); } return; }      // (an app that asks for nothing opens at once: a window that writes)
    if (e.target.closest('[data-ainprofile]')) { const d = $('dlg'); if (d) d.close(); return; }
    if (!pick) return;
    e.preventDefault();
    const wrap = pick.closest('.ainf'), box = wrap.querySelector('[data-ainq]'), kind = pick.dataset.ainpick;
    if (wrap.dataset.aink === 'any') { delete ain.got.post; delete ain.got.user; }
    ain.got[kind] = kind === 'post' ? { hashtag: pick.dataset.v } : { handle: pick.dataset.v };
    box.value = (kind === 'post' ? '#' : '@') + pick.dataset.v; wrap.classList.add('has');
    wrap.querySelector('.ainres').innerHTML = '<p class="ainok">' + icon('check') + ' ' + esc(pick.dataset.n) + '</p>';
    ainReady();
    const next = [...document.querySelectorAll('#dlg .ainf:not(.has) [data-ainq]')][0]; (next || document.querySelector('#dlg button[type=submit]')).focus();
  }, true);
  document.addEventListener('submit', e => {
    const f = e.target; if (!f.matches('#dlg form[data-appin]')) return;
    e.preventDefault();
    const x = appShelf.get(f.dataset.appin.toLowerCase()); if (x && !f.querySelector('button[type=submit]').disabled) appEnter(x);
  });
  /* ---------- The site kept as an app (Shervin, 22 December 2026, 1:22 pm: "Let people install Mench on a phone") ----------
     The server says what the app is called and shows (sharecard.js, /manifest.webmanifest). A browser that can install it
     says so by an event, kept here until somebody presses Install. An iPhone and an iPad say nothing and do it from their
     Share menu, so there the line says how. It is one line at the top of the Apps page, and there is none where the site
     is open as an app already. */
  let installAsk = null;
  const asAnApp = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  const onApple = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
  const installLine = () => asAnApp() ? '' : installAsk ? icon('mobile-screen') + '<span>' + Hx('SayKeepOnThisDeviceAsAnApp1wiv', "Keep {} on this device as an app.", esc(SITE.name)) + '</span><button type="button" class="btn" data-install>' + Hx('SayInstall', "Install") + '</button>'
    : onApple() ? icon('mobile-screen') + '<span>' + Mx('SayKeepOnThisDeviceAsAnAppPressShareThenAddToHo5pos', "Keep {} on this device as an app: press <b>Share</b>, then <b>Add to Home Screen</b>.", esc(SITE.name)) + '</span>' : '';
  const installBox = () => '<div class="instl" id="instl"' + (installLine() ? '' : ' hidden') + '>' + installLine() + '</div>';
  const installDraw = () => { const b = $('instl'); if (b) { b.innerHTML = installLine(); b.hidden = !b.innerHTML; } };
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); installAsk = e; installDraw(); });
  addEventListener('appinstalled', () => { installAsk = null; installDraw(); });
  document.addEventListener('click', async e => { if (!installAsk || !e.target.closest('[data-install]')) return; const ask = installAsk; installAsk = null; try { await ask.prompt(); await ask.userChoice; } catch (x) { /* the browser no longer offers it */ } installDraw(); });
