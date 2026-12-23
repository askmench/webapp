  /* The Left Menu window: one editor for every left menu. It opens from the cog at the foot of the open menu, and from a site's own settings.

       at the top    whose menu it is: the member's own, everyone's on this site, or a team's; and who sees it, in one line
       at the left   the menu itself, as wide and as tall in its rows as the real one. A row is dragged into place, or taken
                     out by its x. It can be seen as somebody else has it, before anything is saved, and as it looks
                     minimized or on a phone
       at the right  everything a menu can hold, by kind (@AppKinds): the apps, then the widgets, each on or off. A plus puts
                     one in, a check takes it out, and a row is dragged into the menu at the place wanted. The search reads
                     what an app does as well as its name, and finds people, teams and notes
       at the foot   Reset, which goes back one step (leftmenu.js), how much was changed, Undo, and Save menu

     On a phone it is one column: the menu, with the library in a sheet over it. Every choice of the window is the ledger's
     (menus.js: LeftMenuWhose, LeftMenuSeenAs, LeftMenuViews, LeftMenuLibrary). Nothing is written before Save menu. */
  menuEdit = windowOnce(menuEdit);                          // it reads the menu before it opens: asked for once, behind the loading window (page/onewindow.js)
  async function menuEdit(start = {}) {
    if (!ME) return go(loginFor());
    const on$ = start.site || '', bring = w => ask('/api/leftmenu?' + new URLSearchParams({ of: w.of || '', team: w.team || '', site: on$ })), lost = () => Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again");
    let r = await bring(start); if (!r || r.error) return toast((r && r.error) || lost());
    // `now` is the menu as it stands in the window, `was` how it opened, `past` each step before `now`
    let now, was, past, find = '', kind = 'all', hits = [], turn = 0, view = 'open', as = 'it', who = '', seen = null, fresh = '';
    const low = k => String(k).toLowerCase(), sign = m => JSON.stringify([m.list.map(x => x.key), m.widgets.map(w => [w.handle, w.on])]), dirty = () => sign(now) !== was;
    const take = got => { r = got; now = { list: r.list, widgets: r.widgets }; was = sign(now); past = []; as = 'it'; who = ''; seen = null; fresh = ''; };
    take(r);
    const d = document.createElement('dialog'); d.className = 'dlg wr lm'; d.setAttribute('aria-label', W('LeftMenu'));
    const $d = q => d.querySelector(q), say = w => { $d('[data-lmsay]').textContent = w || ''; }, tell = w => { $d('[data-lmlive]').textContent = w; }, apps = () => new Map(r.apps.map(a => [low('@' + a.handle), a])), inIt = k => now.list.some(x => low(x.key) === low(k));
    /* ---- what a row is made of ---- */
    const art = x => '<span class="lmp">' + (x.pin === 'user' ? avatar(x) : x.pin === 'post' ? icon('hashtag') : coverIcon(x.cover, 'grid')) + '</span>';
    const info = x => '<button type="button" class="winfo" data-winfo="' + esc(x.pin === 'post' ? x.key : x.key.slice(1)) + '" aria-label="' + Hx('SayWhatIs68fz', "What is {}?", esc(x.name)) + '" aria-expanded="false">' + icon('circle-info') + '</button>';
    const grip = x => '<button type="button" class="lmegrip" data-lmegrip aria-label="' + Hx('SayMoveDragItOrPressTheUpOrDownArrowKey6fj1', "Move {}: drag it, or press the up or down arrow key", esc(x.name)) + '"></button>';
    const marks = a => (a && a.gated ? '<i class="lmk" title="' + Hx('SayOnlyAdministratorsAreShownThisEntry', "Only administrators are shown this entry") + '">' + icon('lock') + '</i>' : '') + (a && a.hidden ? '<i class="lmk" title="' + Hx('SayHiddenFromApps59xo', "Hidden from Apps") + '">' + icon('eye-slash') + '</i>' : '');
    const out = (x, does) => '<button type="button" class="tdots lmx" ' + does + ' aria-label="' + Hx('SayTakeOutOfTheMenu780e', "Take {} out of the menu", esc(x.name)) + '" title="' + Hx('SayTakeOutOfTheMenu780e', "Take {} out of the menu", esc(x.name)) + '">' + icon('times') + '</button>';
    const ofW = w => ({ key: '@' + w.handle, name: w.name, cover: w.cover });
    /* ---- the menu, at the left ---- */
    const drawMenu = () => {
      const other = as !== 'it' && seen, list = other ? seen.list : now.list, all = apps(), box = $d('.lmm'), top = box.scrollTop, on = other ? now.widgets.filter(w => seen.widgets.includes(w.handle)) : now.widgets.filter(w => w.on);
      box.dataset.view = view; box.classList.toggle('lmread', !!other || view === 'phone');
      const row = x => '<li class="lmi' + (low(x.key) === low(fresh) ? ' lmnew' : '') + '" data-k="' + esc(x.key) + '"' + (x.held ? ' data-held' : '') + ' title="' + esc(x.name) + '">' + (other || x.held ? '' : grip(x)) + art(x) + '<span class="lmn">' + esc(x.name) + '</span>' + (other ? '' : marks(all.get(low(x.key))) + info(x) + (x.held ? '' : out(x, 'data-lmout'))) + '</li>';
      const wid = w => '<li class="lmi lmwi" data-w="' + esc(w.handle) + '">' + (other ? '' : grip(w)) + art(ofW(w)) + '<span class="lmn">' + esc(w.name) + '</span>' + (other ? '' : info(ofW(w)) + out(w, 'data-lmoff')) + '</li>';
      const why = !other ? '' : seen.from === 'own' ? Hx('SayHasAMenuOfTheirOwnHereSoTheyKeepIt6zct', "{} has a menu of their own here, so they keep it.", esc(seen.name)) : [seen.from === 'team' && seen.given.length ? Hx('SayFromTheMenuOf4dps', "From the menu of {}.", esc(seen.given.join(', '))) : '', seen.added.length ? Hx('SayTheyRunSoItsEntriesComeAfterTheOnesTheyHave2xn2', "They run {}, so its entries come after the ones they have.", esc(seen.added.join(', '))) : ''].filter(Boolean).join(' ');
      const brand = '<div class="lmbrand">' + avatar({ cover: r.site.cover, name: r.site.name }, 'b') + '<span>' + esc(r.site.name) + '</span></div>', none = '<li class="lmnone">' + (other ? Hx('SayNothingTheySeeNoEntryHere8z0s', "Nothing: they see no entry here.") : Hx('SayNothingInThisMenuYetPressThePlusOfAnAppToAdd6akh', "Nothing in this menu yet. Press the plus of an app to add it.")) + '</li>';
      box.innerHTML = (why ? '<p class="lmwhy">' + why + '</p>' : '') + (view !== 'phone' ? brand + '<ol class="lmrows lmlist">' + (list.map(row).join('') || none) + '</ol>' + (on.length ? '<ol class="lmrows lmwl">' + on.map(wid).join('') + '</ol>' : '')
        : '<div class="lmphone"><div class="lmpage">' + brand + '</div><div class="lmsheet"><i></i><ul>' + list.map(x => '<li>' + art(x) + '<span class="lmn">' + esc(x.name) + '</span></li>').join('') + '</ul></div><div class="lmbar"><b>' + icon('plus') + '</b><span>' + icon('user') + '</span><div>' + list.map(x => '<span>' + art(x) + '</span>').join('') + '</div></div></div>');
      box.scrollTop = top;
      $d('.lmas').hidden = r.of === 'own'; $d('[data-lmwho]').hidden = as !== 'person'; $d('[data-lmteam]').hidden = as !== 'team';
      for (const b of d.querySelectorAll('[data-lmview]')) b.setAttribute('aria-pressed', String(b.dataset.lmview === view));
    };
    /* ---- the library, at the right ---- */
    const inKinds = () => { const all = apps(), used = new Set(r.kinds.flatMap(k => k.apps)), rest = r.apps.filter(a => !used.has(a.handle)).sort((a, b) => a.name.localeCompare(b.name));
      return [...r.kinds.map(k => ({ id: k.handle, name: k.name, rows: k.apps.map(h => all.get(low('@' + h))).filter(Boolean) })), { id: 'rest', name: menuSay('LeftMenuLibrary', 'rest'), rows: rest }, { id: 'widgets', name: menuSay('LeftMenuLibrary', 'widgets'), about: (menuEntry('LeftMenuLibrary', 'widgets') || {}).about, widgets: r.widgets.map(w => now.widgets.find(x => x.handle === w.handle)) }].filter(g => (g.rows || g.widgets).length); };
    const adds = (x, more = '') => { const on = inIt(x.key); return '<li class="lma" data-a="' + esc(x.key) + '">' + art(x) + '<span class="lmn">' + esc(x.name) + marks(x) + '</span>' + more + info(x)
      + '<button type="button" class="lmadd" data-lmadd aria-pressed="' + on + '"' + (x.held ? ' disabled' : '') + ' aria-label="' + (on ? Hx('SayTakeOutOfTheMenu780e', "Take {} out of the menu", esc(x.name)) : Hx('SayAddToTheMenu5gjc', "Add {} to the menu", esc(x.name))) + '">' + icon(on ? 'check' : 'plus') + '</button></li>'; };
    const ofApp = a => ({ key: '@' + a.handle, name: a.name, cover: a.cover, gated: a.gated, hidden: a.hidden, held: a.held, about: a.about }), turns = (w, more = '') => '<li class="lma" data-aw="' + esc(w.handle) + '">' + art(ofW(w)) + '<span class="lmn">' + esc(w.name) + '</span>' + more + info(ofW(w)) + '<button type="button" class="lmesw" role="switch" aria-checked="' + w.on + '" data-lmturn aria-label="' + esc(w.name) + '"><i></i></button></li>';
    // the words typed, where they stand in what an app says of itself, with a little of what is around them
    const words = () => find.trim().toLowerCase().replace(/^[@#]/, '').split(/\s+/).filter(Boolean);
    const where = (text, ws) => { const t = String(text || ''), at = Math.min(...ws.map(w => t.toLowerCase().indexOf(w)).filter(i => i >= 0)); if (!Number.isFinite(at)) return esc(t); const lead = innerWidth <= 690 ? 6 : 25, from = at < lead + 20 ? 0 : t.lastIndexOf(' ', at - lead) + 1, cut = (from ? '… ' : '') + t.slice(from, from + 160);
      return ws.reduce((h, w) => h.replace(new RegExp('(' + esc(w).replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')(?![^<]*>)', 'gi'), '<mark>$1</mark>'), esc(cut)); };
    const drawLib = () => {
      const box = $d('.lmlib'), top = box.scrollTop, ws = words(), all = inKinds(), count = r.apps.length;
      $d('.lmchips').innerHTML = ws.length ? '' : [{ id: 'all', name: menuSay('LeftMenuLibrary', 'all'), n: count }, ...all.map(g => ({ ...g, n: (g.rows || g.widgets).length }))].map(g => '<button type="button" data-lmkind="' + esc(g.id) + '" aria-pressed="' + (g.id === kind) + '">' + esc(g.name) + ' <em>' + n(g.n) + '</em></button>').join('');
      $d('[data-lmcount]').textContent = '';
      if (ws.length) {      // found by what they are called or by what they do: the names first
        const fits = x => { const t = (x.name + ' ' + x.key + ' ' + (x.about || '')).toLowerCase(); return ws.every(w => t.includes(w)); }, best = x => (x.name.toLowerCase().startsWith(ws[0]) ? 0 : ws.every(w => x.name.toLowerCase().includes(w)) ? 1 : 2), does = x => '<span class="lmd">' + where(x.about, ws) + '</span>';
        const got = r.apps.map(ofApp).filter(fits).sort((a, b) => best(a) - best(b)), wid = now.widgets.filter(w => fits({ ...ofW(w), about: w.about })), have = apps();
        const people = r.of === 'own' && !r.may.pins ? [] : hits.filter(h => !have.has(low(h.key))), told = x => '<span class="lmd">' + (x.team === undefined ? esc(x.about || x.key) : x.team === 1 ? Hx('SayATeamOf1526g', "A team of 1") : Hx('SayATeamOf8r53', "A team of {}", n(x.team))) + '</span>';
        $d('[data-lmcount]').textContent = Tx('SayOf0d97', "{} of {}", n(got.length), n(count));
        const part = (key, rows) => rows ? '<section class="lmg"><h3>' + esc(menuSay('LeftMenuLibrary', key)) + '</h3><ul class="lmfound">' + rows + '</ul></section>' : '';
        box.innerHTML = '<div class="lmcols one">' + (part('found', got.map(x => adds(x, does(x))).join('')) + part('widgets', wid.map(w => turns(w, does(w))).join('')) + part('people', people.map(x => adds(x, told(x))).join('')) || '<p class="lmnone">' + Hx('SayNothingByThoseWords', "Nothing by those words") + '</p>') + '</div>';
      } else {              // by kind, each kind whole, in the column that is the shortest so far
        const shown = all.filter(g => kind === 'all' || g.id === kind), wide = Math.max(1, Math.min(3, Math.floor((box.clientWidth || 700) / 250))), rows = g => (g.rows ? g.rows.map(a => adds(ofApp(a))) : g.widgets.map(w => turns(w)));
        const cols = Array.from({ length: wide }, () => ({ n: 0, html: '' }));
        if (shown.length === 1 && wide > 1) { const l = rows(shown[0]), each = Math.max(8, Math.ceil(l.length / wide)); cols.forEach((c, i) => { c.html = '<ul>' + l.slice(i * each, (i + 1) * each).join('') + '</ul>'; }); }
        else for (const g of shown) { const l = rows(g), c = cols.reduce((a, b) => (b.n < a.n ? b : a)); c.n += l.length + 1.4; c.html += '<section class="lmg"><h3>' + esc(g.name) + (g.about ? '<small>, ' + esc(g.about.charAt(0).toLowerCase() + g.about.slice(1)) + '</small>' : '') + '</h3><ul>' + l.join('') + '</ul></section>'; }
        box.innerHTML = '<div class="lmcols">' + cols.map(c => '<div>' + c.html + '</div>').join('') + '</div>';
      }
      box.scrollTop = top;
    };
    /* ---- the head and the foot ---- */
    const site$ = '<span class="lmsn">' + esc(r.site.name) + ',</span>', to = () => r.back.from === 'everyone' ? Tx('SayResetToEveryonesMenu3liy', "Reset to everyone's menu") : r.back.from === 'team' ? (r.back.team ? Tx('SayResetToTheMenuOf4rwt', "Reset to the menu of {}", r.back.team) : Tx('SayResetToTheMenuOfYourTeams', "Reset to the menu of your teams")) : Tx('SayResetToSMenu2l4x', "Reset to {}'s menu", r.site.name);
    const teamsIn = (now$, first) => '<option value="">' + esc(first) + '</option>' + r.may.teams.map(t => '<option value="' + esc(t.handle) + '"' + (t.handle === now$ ? ' selected' : '') + '>' + '\u2003'.repeat(t.deep) + esc(t.name) + (t.has ? ' \u2022' : '') + '</option>').join('');
    const drawHead = () => {
      const can = { own: r.may.own, site: r.may.site, team: r.may.teams.length > 0 }, tabs = menuPairs('LeftMenuWhose', {}, { site: [site$] }).filter(([k]) => can[k]);
      $d('.lmwhose').innerHTML = tabs.map(([k, name]) => k !== 'team' ? '<button type="button" data-lmof="' + k + '" aria-pressed="' + (r.of === k) + '">' + (k === 'site' ? avatar({ cover: r.site.cover, name: r.site.name }, 's') : '') + '<span>' + name + '</span></button>'
        : '<label' + (r.of === 'team' ? ' class="on"' : '') + '><span>' + (r.of === 'team' ? esc(r.team.name) : name) + '</span>' + icon('chevron-down') + '<select data-lmofteam aria-label="' + name + '">' + teamsIn(r.team && r.team.handle, menuSay('LeftMenuWhose', 'team')) + '</select></label>').join('');
      $d('.lmsays').textContent = r.of !== 'team' ? (menuEntry('LeftMenuWhose', r.of) || {}).about || '' : (r.team.people === 1 ? Tx('SayWhatThe1PersonOfSeesHere3y5t', "What the 1 person of {} sees here", r.team.name) : Tx('SayWhatThePeopleOfSeeHere7kz4', "What the {} people of {} see here", n(r.team.people), r.team.name)) + (r.team.mine === 'admin' ? '. ' + Tx('SayYouRunItYouKeepTheMenuYouHaveAndWhatThisAdds52x5', "You run it: you keep the menu you have, and what this adds comes after") : '');
    };
    const drawFoot = () => { const many = past.length, on = dirty();
      for (const b of d.querySelectorAll('[data-lmsave]')) b.disabled = !on; for (const b of d.querySelectorAll('[data-lmreset]')) { b.textContent = to(); b.disabled = !r.saved && !on; }
      for (const b of d.querySelectorAll('.lmchanges')) b.innerHTML = many ? (many === 1 ? Hx('Say1Change2x1p', "1 change") : Hx('SayChanges0z5o', "{} changes", n(many))) + ' · <button type="button" class="linkish" data-lmundo>' + Hx('SayUndo', "Undo") + '</button>' : ''; };
    // drawn again after each change; the keyboard stays where it was, on the same button of the same row, or of the row that took its place
    const draw = () => { const f = document.activeElement, li = f && d.contains(f) ? f.closest('li') : null, attr = li && ['data-k', 'data-w', 'data-a', 'data-aw'].find(a => li.hasAttribute(a)), key = attr && li.getAttribute(attr), cls = f && f.className.split(' ').find(c => ['lmx', 'lmegrip', 'lmadd', 'lmesw', 'winfo'].includes(c)), i = li ? [...li.parentNode.children].indexOf(li) : -1, ol = li && li.closest('.lmlist, .lmwl') ? '.' + li.parentNode.className.split(' ').pop() : '';
      drawMenu(); drawLib(); drawFoot(); if (!li || !cls) return;
      const same = [...d.querySelectorAll('[' + attr + ']')].find(x => x.getAttribute(attr) === key) || (ol && $d(ol) ? $d(ol).children[Math.min(i, $d(ol).children.length - 1)] : null), b = same && (same.querySelector('.' + cls) || same.querySelector('button')); if (b) b.focus({ preventScroll: true }); };
    /* ---- changing it ---- */
    const change = (next, said) => { past.push(now); now = { ...now, ...next }; say(''); if (as !== 'it') look(); draw(); if (said) tell(said); };
    const put = (x, at = now.list.length) => {
      if (inIt(x.key)) return; const pin = !!x.pin, most = pin ? r.pinsMost : r.most;
      if (now.list.filter(y => !!y.pin === pin).length >= most) return say(pin ? Tx('SayAMenuHoldsPinsAtTheMost4v9u', "A menu holds {} pins at the most", most) : Tx('SayAMenuHoldsAppsAtTheMost4lkq', "A menu holds {} apps at the most", most));
      fresh = x.key; change({ list: [...now.list.slice(0, at), { key: x.key, name: x.name, cover: x.cover, pin: x.pin }, ...now.list.slice(at)] }, Tx('SayIsInTheMenu0fyo', "{} is in the menu", x.name));
      const li = $d('.lmnew'); if (li) li.scrollIntoView({ block: 'nearest' }); setTimeout(() => { if (fresh === x.key) fresh = ''; }, 2600);
    };
    const drop = key => { const x = now.list.find(y => low(y.key) === low(key)); if (x && !x.held) change({ list: now.list.filter(y => y !== x) }, Tx('SayIsOutOfTheMenu6v5e', "{} is out of the menu", x.name)); };
    const turnW = (handle, on) => { const w = now.widgets.find(x => x.handle === handle); if (!w || w.on === on) return; const rest = now.widgets.filter(x => x !== w); change({ widgets: [...rest.filter(x => x.on), { ...w, on }, ...rest.filter(x => !x.on)] }, on ? Tx('SayIsOn8q5y', "{} is on", w.name) : Tx('SayIsOff40ax', "{} is off", w.name)); };      // the ones that are on come first, one just turned on last among them
    // what somebody else would have, asked of the server with the menu as it stands in the window
    async function look() { const mine = ++turn, body = as === 'team' ? (who ? 'team:' + who : '') : as === 'person' ? (who ? '@' + who : '') : as; if (as === 'it' || !body) { seen = null; return drawMenu(); }
      const got = await post('/api/leftmenu', { of: r.of, team: r.team && r.team.handle, site: on$, as: body, items: now.list.map(x => x.key), widgets: now.widgets.map(w => [w.handle, w.on]) }).catch(() => null);
      if (mine !== turn) return; if (!got || !got.ok) { seen = null; say((got && got.error) || lost()); } else { seen = got; say(''); } drawMenu(); }
    const leave = async () => !dirty() || await sure(Tx('SayLeaveWithoutSaving7pf4', "Leave without saving?"), Tx('SayLeave', "Leave"), past.length === 1 ? Tx('Say1ChangeToThisMenuIsNotSaved6jg2', "1 change to this menu is not saved.") : Tx('SayChangesToThisMenuAreNotSaved8g7m', "{} changes to this menu are not saved.", n(Math.max(1, past.length))));
    const shut = async () => { if (await leave()) d.close(); };
    async function turnTo(w) { if (!(await leave())) return drawHead(); const got = await bring(w); if (!got || got.error) { drawHead(); return say((got && got.error) || lost()); } take(got); say(''); drawHead(); draw(); }
    async function done(body) { for (const b of d.querySelectorAll('[data-lmsave], [data-lmreset]')) b.disabled = true;
      const got = await post('/api/leftmenu', { of: r.of, team: r.team && r.team.handle, site: on$, ...body }).catch(() => null); if (!got || !got.ok) { drawFoot(); return say((got && got.error) || lost()); }
      d.close(); const [me, site] = await Promise.all([get('/api/me').catch(() => null), get('/site.json').catch(() => null)]); if (me && me.user) ME = me.user; if (site) SITE.menu = site.menu;
      const held = body.reset ? { list: r.back.list, on: r.back.widgets.filter(w => w[1]).length } : { list: now.list, on: now.widgets.filter(w => w.on).length };      // the settings of a site it was opened from say what it holds now
      for (const b of r.of === 'site' ? document.querySelectorAll('dialog [data-mymenu="' + CSS.escape(r.site.handle) + '"]') : []) b.previousElementSibling.textContent = dpHeld(held.list.filter(x => !x.pin).length, held.on);
      wdg.at = ''; chrome(chromeAt); menuNums(true); toast(body.reset ? Tx('SayTheMenuIsReset', "The menu is reset") : Tx('SayTheMenuIsSaved', "The menu is saved")); }

    d.innerHTML = '<form method="dialog" class="lmf"><div class="lmh"><b>' + esc(W('LeftMenu')) + '</b><div class="lmwhose" role="group" aria-label="' + esc(W('LeftMenuWhose')) + '"></div><span class="lmsays dim"></span><button type="button" class="btn lmsave1" data-lmsave>' + Hx('SaySave', "Save") + '</button><button type="button" class="tdots" data-lmclose aria-label="' + Hx('SayClose', "Close") + '">' + icon('times') + '</button></div>'
      + '<div class="lmb"><section class="lml" aria-label="' + Hx('SayTheMenu', "The menu") + '"><div class="lmtop"><label class="lmas"><span class="dim">' + esc(W('LeftMenuSeenAs')) + '</span><select data-lmas>' + menuOpts('LeftMenuSeenAs', 'it') + '</select></label><span class="lmviews" role="group" aria-label="' + esc(W('LeftMenuViews')) + '">' + menuChoices('LeftMenuViews').map(e => '<button type="button" data-lmview="' + e.key + '" title="' + esc(e.name) + '" aria-label="' + esc(e.name) + '">' + coverIcon(e.cover) + '</button>').join('') + '</span>'
        + '<select data-lmteam hidden aria-label="' + esc(menuSay('LeftMenuWhose', 'team')) + '">' + teamsIn('', menuSay('LeftMenuWhose', 'team')) + '</select><span class="lmper" data-lmwho hidden><input class="field" type="search" data-lmperson placeholder="' + Hx('SayANameOrAHandle', "A name or a handle") + '" aria-label="' + Hx('SayANameOrAHandle', "A name or a handle") + '" autocomplete="off"><ul class="lmpeople"></ul></span></div><div class="lmm"></div>'
        + '<div class="lmsmall"><span class="lmchanges dim"></span><button type="button" class="linkish" data-lmreset></button></div><button type="button" class="btn lmmore" data-lmlib>' + icon('plus') + '<span>' + Hx('SayAddAnAppOrAWidget', "Add an app or a widget") + '</span></button></section>'
      + '<section class="lmr" aria-label="' + esc(W('LeftMenuLibrary')) + '"><button type="button" class="lmgrab" data-lmlib aria-label="' + Hx('SayClose', "Close") + '"></button><label class="lmfind">' + icon('search') + '<input type="search" data-lmfind placeholder="' + Hx('SayFindAnAppAPersonATeamOrANote2i0t', "Find an app, a person, a team or a note") + '" aria-label="' + Hx('SayFindAnAppAPersonATeamOrANote2i0t', "Find an app, a person, a team or a note") + '" autocomplete="off"><span class="dim" data-lmcount></span></label><div class="lmchips" role="group"></div><div class="lmlib"></div></section></div>'
      + '<p class="err" data-lmsay role="status"></p><div class="dfoot lmfoot"><button type="button" class="btn line" data-lmreset></button><span><span class="lmchanges dim"></span><button type="button" class="btn line" data-lmclose>' + Hx('SayCancel', "Cancel") + '</button><button type="button" class="btn" data-lmsave>' + Hx('SaySaveMenu', "Save menu") + '</button></span></div><span class="vh" role="status" aria-live="polite" data-lmlive></span></form>';
    document.body.appendChild(d); drawHead(); d.showModal(); draw();
    const sorter = rowSorter(d, { rows: '.lmlist > li[data-k], .lmwl > li[data-w]', can: li => !d.querySelector('.lmread') && !li.hasAttribute('data-held'), box: () => $d('.lmm'), start: () => wiClose(),
      moved: ol => { const at = [...ol.children]; if (ol.classList.contains('lmwl')) { const on = at.map(li => now.widgets.find(w => w.handle === li.dataset.w)); change({ widgets: [...on, ...now.widgets.filter(w => !on.includes(w))] }); } else change({ list: at.map(li => now.list.find(x => x.key === li.dataset.k)) }); },
      said: (li, at, of) => tell(Tx('SayIsNowOf26j8', "{} is now {} of {}", li.querySelector('.lmn').textContent, at, of)) });
    /* A row of the library carried into the menu, with a mouse or a pen (a finger scrolls the library, and presses the plus): a line in the menu says where it goes. */
    let carry = null; const endCarry = () => { if (!carry) return; const c = carry; carry = null; if (c.ghost) c.ghost.remove(); if (c.line) c.line.remove(); d.classList.remove('lmcarry'); return c; };
    const aim = (x, y) => { const box = $d('.lmm'), b = box.getBoundingClientRect(), ol = $d('.lmlist'); if (!ol || x > b.right + 24 || x < b.left - 24 || y < b.top || y > b.bottom) { if (carry.line) carry.line.remove(); carry.at = -1; return; }
      if (y > b.bottom - 34) box.scrollTop += 8; else if (y < b.top + 34) box.scrollTop -= 8;
      const rows = [...ol.children].filter(li => li.dataset.k); let at = rows.findIndex(li => { const q = li.getBoundingClientRect(); return y < q.top + q.height / 2; }); if (at < 0) at = rows.length;
      carry.line = carry.line || Object.assign(document.createElement('li'), { className: 'lmline' }); if (rows[at] !== carry.line.nextElementSibling || !carry.line.isConnected) ol.insertBefore(carry.line, rows[at] || null); carry.at = at; };
    d.addEventListener('pointerdown', e => { const li = e.target.closest('.lma[data-a]'); if (!li || e.pointerType === 'touch' || e.button !== 0 || e.target.closest('button') || innerWidth <= 690) return; const x = found(li.dataset.a); if (x && !inIt(x.key)) carry = { x, li, x0: e.clientX, y0: e.clientY, at: -1, id: e.pointerId }; });
    d.addEventListener('pointermove', e => { if (!carry || e.pointerId !== carry.id) return; if (!(e.buttons & 1)) return endCarry();
      if (!carry.ghost) { if (Math.hypot(e.clientX - carry.x0, e.clientY - carry.y0) < 5) return; wiClose(); if (view === 'phone' || as !== 'it') { view = view === 'phone' ? 'open' : view; as = 'it'; seen = null; $d('[data-lmas]').value = 'it'; drawMenu(); } carry.ghost = document.createElement('div'); carry.ghost.className = 'lmghost'; carry.ghost.innerHTML = art(carry.x) + '<span>' + esc(carry.x.name) + '</span>'; d.appendChild(carry.ghost); d.classList.add('lmcarry'); }
      e.preventDefault(); carry.ghost.style.transform = 'translate(' + (e.clientX + 6) + 'px,' + (e.clientY - 16) + 'px)'; aim(e.clientX, e.clientY); });
    let let$ = 0; d.addEventListener('pointerup', e => { if (!carry || e.pointerId !== carry.id) return; const c = endCarry(); if (!c.ghost) return; let$ = Date.now(); if (c.at >= 0) put(c.x, c.at); }); d.addEventListener('pointercancel', endCarry);
    const found = key => { const a = apps().get(low(key)); return a ? ofApp(a) : hits.find(h => low(h.key) === low(key)); };
    const toggle = key => { const x = found(key); if (!x) return; if (inIt(key)) drop(key); else put(x); };
    d.addEventListener('dragstart', e => e.preventDefault());
    d.addEventListener('cancel', e => { if (e.target !== d) return; e.preventDefault(); if (d.classList.contains('lmlibon')) d.classList.remove('lmlibon'); else shut(); });
    d.addEventListener('submit', e => e.preventDefault());
    d.addEventListener('input', async e => {
      if (e.target.matches('[data-lmfind]')) { find = e.target.value; const q = find.trim(), mine = ++turn; hits = []; $d('.lmlib').scrollTop = 0; drawLib(); if (q.length < 2) return;
        const f = await ask('/api/leftmenu?find=' + encodeURIComponent(q)); if (mine !== turn || !f || !f.found) return; hits = f.found; drawLib(); }
      if (e.target.matches('[data-lmperson]')) { const q = e.target.value.trim(), mine = ++turn, ul = $d('.lmpeople'); if (q.length < 2) { ul.innerHTML = ''; return; }
        const f = await ask('/api/leftmenu?find=' + encodeURIComponent(q.replace(/^@/, ''))); if (mine !== turn) return; ul.innerHTML = ((f && f.found) || []).filter(u => u.pin === 'user' && u.team === undefined).slice(0, 6).map(u => '<li><button type="button" data-lmsee="' + esc(u.key.slice(1)) + '">' + avatar(u, 's') + '<span>' + esc(u.name) + '</span> <small class="dim">' + esc(u.key) + '</small></button></li>').join(''); }
    });
    d.addEventListener('change', e => { const t = e.target;
      if (t.matches('[data-lmofteam]')) return t.value ? turnTo({ of: 'team', team: t.value }) : drawHead();
      if (t.matches('[data-lmas]')) { as = t.value; who = ''; seen = null; if (as === 'team') $d('[data-lmteam]').value = ''; if (as === 'person') { $d('[data-lmperson]').value = ''; $d('.lmpeople').innerHTML = ''; } drawMenu(); if (as === 'person') $d('[data-lmperson]').focus(); else look(); }
      if (t.matches('[data-lmteam]')) { who = t.value; look(); } });
    d.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.matches('[data-lmfind]')) { e.preventDefault(); const b = [...d.querySelectorAll('.lmfound [data-lmadd][aria-pressed="false"]')][0]; if (b) toggle(b.closest('li').dataset.a); }
      if (e.key === 'Enter' && e.target.matches('[data-lmperson]')) { e.preventDefault(); const b = $d('[data-lmsee]'); if (b) b.click(); }
      if ((e.key === 'Delete' || e.key === 'Backspace') && e.target.matches('.lmegrip')) { const li = e.target.closest('li'); e.preventDefault(); if (li.dataset.k) drop(li.dataset.k); else turnW(li.dataset.w, false); } });
    d.addEventListener('click', async e => { const at = q => e.target.closest(q); if (Date.now() - let$ < 300 && !at('button')) return;
      if (at('[data-lmclose]')) return shut();
      if (at('[data-lmlib]')) { d.classList.toggle('lmlibon'); return drawLib(); }
      const of = at('[data-lmof]'), li = at('li'); if (of) return of.dataset.lmof === r.of ? null : turnTo({ of: of.dataset.lmof });
      if (at('[data-lmview]')) { view = at('[data-lmview]').dataset.lmview; return drawMenu(); }
      if (at('[data-lmkind]')) { kind = at('[data-lmkind]').dataset.lmkind; $d('.lmlib').scrollTop = 0; drawLib(); const b = $d('[data-lmkind="' + CSS.escape(kind) + '"]'); if (b) b.focus(); return; }
      if (at('[data-lmundo]')) { now = past.pop() || now; if (as !== 'it') look(); draw(); const b = [...d.querySelectorAll('[data-lmundo]')].find(x => x.offsetParent); return b ? b.focus() : null; }
      if (at('[data-lmsee]')) { who = at('[data-lmsee]').dataset.lmsee; $d('[data-lmperson]').value = at('[data-lmsee]').querySelector('span:not(.av)').textContent; $d('.lmpeople').innerHTML = ''; return look(); }
      if (at('[data-lmout]')) return drop(li.dataset.k); if (at('[data-lmoff]')) return turnW(li.dataset.w, false);
      if (at('[data-winfo]') || at('.wtip')) return;
      if (li && li.dataset.aw) return turnW(li.dataset.aw, !now.widgets.find(w => w.handle === li.dataset.aw).on);
      if (li && li.dataset.a && !(at('[data-lmadd]') && at('[data-lmadd]').disabled)) return toggle(li.dataset.a);
      if (at('[data-lmsave]')) return done({ items: now.list.map(x => x.key), widgets: now.widgets.map(w => [w.handle, w.on]) });
      if (at('[data-lmreset]')) { if (!r.saved) return change({ list: r.back.list, widgets: r.back.widgets.map(([h, on]) => ({ ...now.widgets.find(w => w.handle === h), on })) });      // nothing of its own is saved: there is nothing to take back on the ledger
        if (await sure(to() + '?', Tx('SayReset', "Reset"), Tx('SayItsEntriesTheirOrderAndItsWidgetsGoWhatPeopl0gm1', "Its entries, their order and its widgets go. What people pinned in menus of their own stays."))) done({ reset: true }); }
    });
    const fit = () => drawLib(); addEventListener('resize', fit); d.addEventListener('close', () => { sorter.end(); endCarry(); removeEventListener('resize', fit); d.remove(); });
  }
  // the cog, for whoever may change a menu here; and the line about a site's left menu in its settings, which opens the window on that site's
  document.addEventListener('click', e => { const b = e.target.closest('[data-mymenu]'); if (!b) return; e.preventDefault(); if (b.dataset.mymenu) menuEdit({ of: 'site', site: b.dataset.mymenu }); else if (menuMine()) menuEdit(); });
  // A new workspace: a user like any other, in the same window as a new user, written by the member who makes it and
  // placed under @workspace with its maker as its first member.
  function newWorkspace() {
    if (!ME) return go(loginFor());
    const ws = W('workspace');
    dialog(Tx('SayNew7rbo', "New {}", ws.toLowerCase()), pic('workspace', 'folder-open'),
      fl('nu_name', W('username'), '<input class="field" id="nu_name" name="name" maxlength="80" autocomplete="off" required>')
      + fl('nu_handle', W('userhandle'), '<div class="tagin"><span>@</span><input id="nu_handle" name="handle" data-handle data-was="" maxlength="55" autocomplete="off" autocapitalize="off" spellcheck="false"></div><span class="hsay" role="status" aria-live="polite"></span>', Tx('SayLettersAndDigitsMadeFromTheNameWhenYouMoveOn3j0l', "Letters and digits. Made from the name when you move on from it; change it if you like."))
      + coverField('nu_cover', { cover: 'far fa-folder-open', name: '' }, true)
      + fl('nu_bio', W('UserBio'), '<textarea class="field" id="nu_bio" name="bio" rows="3" maxlength="2000"></textarea>')
      + dlgEnd(Tx('SayMakeThe4tsq', "Make the {}", ws.toLowerCase())), { save: 'newworkspace' });
  }
  // A new user, written by the member who makes it, in a window of its own. Opened from a list of users it is placed
  // there too.
  function newUser(under, from) {
    if (!ME) return;
    dialog(W('NewSource'), pic('NewSource', 'user'),
      fl('nu_name', W('username'), '<input class="field" id="nu_name" name="name" value="' + esc(from ? (from.name + ' copy').slice(0, 233) : '') + '" maxlength="233" autocomplete="off" required>')
      + fl('nu_handle', W('userhandle'), '<div class="tagin"><span>@</span><input id="nu_handle" name="handle" data-handle data-was="" maxlength="55" autocomplete="off" autocapitalize="off" spellcheck="false"></div><span class="hsay" role="status" aria-live="polite"></span>', Tx('SayLettersAndDigitsMadeFromTheNameWhenYouMoveOn3j0l', "Letters and digits. Made from the name when you move on from it; change it if you like."))
      + coverField('nu_cover', from ? { cover: from.cover, coverRef: from.coverRef, name: from.name } : { cover: '', name: '' }, true)
      + fl('nu_bio', W('UserBio'), '<textarea class="field" id="nu_bio" name="bio" rows="3" maxlength="5000">' + esc(from ? from.bio || '' : '') + '</textarea>')
      // Duplicate: the copy takes the original's links to other users with it
      + (from && from.handle ? '<p class="say dim">' + Hx('SaySavingAlsoCopiesEveryLinkHasToOtherSourcesWi2olp', "Saving also copies every link @{} has to other sources, with its value: who follows it, whom it follows, the lists it is in and the sources under it. Not copied: its views, the notes that reference it, its email and phone number, and private values.", esc(from.handle)) + '</p>' : '')
      + dlgEnd(W('NewSource')), { save: 'newuser', of: under ? under.of : '', side: under ? under.side : '', copyof: from && from.handle ? from.handle : '' });
  }

