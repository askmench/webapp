  /* The Left Menu Editor, from the cog at the foot of the open menu. Its name is the ledger's (@LeftMenuEditor). Three columns
     on a wide screen, one under the other on a phone:
       1. In your menu: everything in the menu in one list, apps, pinned entities and pinned intents, each taken out with its x.
          An entity or an intent says which app opens it, chosen there: its own page, or an app that can (Documents for #about).
       2. Apps available to add: its title, how many apps the member can add, one
          search (plain words find apps, @ finds entities, # finds intents) and under it the apps that are not in the menu,
          the App Store's featured ones first, then the site's own menu, then A to Z. The first 55 are drawn; scrolled
          to the end, 55 more come, and so on up to 250 ("they can fully browse everything"); past 250 the search finds
          the rest. A plus puts one into the first column, where it blinks. An app that opens on an intent or an entity and
          has no page of its own (Documents) asks for that first, in the same search, and can be added again and again.
          Only an app with a view is here. A connector, a skill or a loop alone is found as the entity or the intent it is,
          with @ or #: it has no plus, and its row says why.
       3. The widgets (@LeftMenuWidgets), each on or off for this member on this site.
     Every row of the three is one line of the same height: its picture, its name, an "i" that says what it is (the description
     the ledger keeps for it, on the pointer over the "i" or on a press) and, last, what its column does with it: an x, a plus,
     a switch. There are no arrows ("the overall sorting could happen on them. Maybe you just want to show some indicator upon
     hover that's sortable"): a row of the menu or of the widgets is put in order by dragging it, and a grip at its left edge
     shows that when the pointer is on the row. Nothing is written until Save menu, which saves all of it.
     Reset to default is there only while there is something to reset: what the window holds is held against the site's own
     menu at every change, and the button comes with the first difference (an entry added, taken out or moved, another app that
     opens one, a widget turned on, off or moved) and goes with the last. It asks once, then closes the window, takes back
     all that was the member's here, pins and widgets too, and their menu is the site's again, whatever that becomes. What
     they follow and block themselves, which shapes the site's menu for them until then, is on top of it no more. */
  menuEdit = windowOnce(menuEdit);                          // it reads the menu before it opens: asked for once, behind the loading window (page/onewindow.js)
  async function menuEdit() {
    if (!ME) return go(loginFor());
    const [r, pn] = await Promise.all([ask('/api/mymenu').catch(() => null), get('/api/pins').catch(() => null)]);
    if (!r || r.error) return toast((r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"));
    const can = new Map(r.apps.map(a => [a.handle.toLowerCase(), a])), pinsMost = (pn && pn.most) || 24;
    const itself = x => x.kind === 'intent' ? '#' + x.hashtag : '@' + x.handle, keyOf = x => itself(x) + (x.app ? ' @' + x.app : ''), same = (a, b) => keyOf(a).toLowerCase() === keyOf(b).toLowerCase();
    const openers = new Map(((pn && pn.apps) || []).map(a => [a.handle.toLowerCase(), a])), opener = x => x.app ? openers.get(x.app.toLowerCase()) : null;      // the apps that open on an intent or an entity
    const apps0 = (r.own || []).map((x, i) => { const a = x.pin ? null : can.get(String(x.handle).toLowerCase()); return a ? { kind: 'app', handle: a.handle, name: a.name, cover: a.cover, at: x.num || i + 1 } : null; }).filter(Boolean);
    const pins0 = ((pn && pn.pins) || []).map((p, i) => ({ kind: p.kind, handle: p.handle, hashtag: p.hashtag, name: p.kind === 'entity' ? p.name : p.hashtag, cover: p.cover || '', app: p.app || '', fits: p.fits || [], at: p.num ?? 1e9 + i }));
    // what the left menu holds as this window opens, and the site's default menu, as this member has it with nothing of their own
    // (page/shell.js): where they have no menu of their own here the window opens on the first, and it is held against the second
    const shut = m => (m || []).filter(x => x.kind !== 'app' || can.has(x.handle.toLowerCase())).map(x => ({ ...x })), std = shut(chromeMenu.std), stdWid = r.std || [];
    let list = r.own ? [...apps0, ...pins0].sort((a, b) => a.at - b.at) : shut(chromeMenu.now).map(x => pins0.find(p => same(p, x)) || x), find = '', turn = 0, hits = [], fresh = '', asks = null;      // asks: the app that waits for what it opens
    // the apps to add are drawn a batch at a time, as far as the reader scrolls, and never more than 250 at once
    const BROWSE_STEP = 55, BROWSE_MOST = 250; let browse = BROWSE_STEP, more = null;
    const wid = Object.fromEntries((r.widgets || []).map(w => [w.handle, !!w.on])), widWas = { ...wid };
    let wlist = (r.widgets || []).slice();                    // the widgets in this member's order
    const title = W('LeftMenuEditor');
    const widgetsName = W('LeftMenuWidgets');
    const d = document.createElement('dialog'); d.className = 'dlg wr sortdlg lme'; d.setAttribute('aria-label', title);
    const pic = x => '<span class="mmic">' + (opener(x) ? coverIcon(opener(x).cover, 'grid') : x.kind === 'entity' ? avatar(x) : x.kind === 'intent' ? (x.cover ? coverIcon(x.cover, 'hashtag') : icon('hashtag')) : coverIcon(x.cover, 'grid')) + '</span>';
    const say = w => { d.querySelector('[data-msg]').textContent = w; };
    // What every row is made of, whichever column it stands in. The "i": what the row is, as the ledger describes it
    // (its entity's description; an intent's own words), shown as the writing window's menus show theirs.
    const about = x => '<button type="button" class="winfo" data-winfo="' + esc(x.kind === 'intent' ? '#' + x.hashtag : x.handle) + '" aria-label="' + (x.kind === 'intent' ? Hx('SayWhatIs7if7', "What is #{}?", esc(x.hashtag)) : Hx('SayWhatIs6kxw', "What is @{}?", esc(x.handle))) + '" aria-expanded="false">' + icon('circle-info') + '</button>';
    // the grip: the dots at a row's left edge that say it can be moved, and where a finger or the arrow keys move it from
    const grip = x => '<button type="button" class="lmegrip" data-lmegrip aria-label="' + Hx('SayMoveDragItOrPressTheUpOrDownArrowKey6fj1', "Move {}: drag it, or press the up or down arrow key", esc(x.name)) + '"></button>';
    // which app opens a pinned entity or intent: its own page, or one of the apps that can
    const opensIn = x => x.kind === 'app' || !(x.fits || []).length ? '' : '<select class="lmeopen" data-lmeopen aria-label="' + Hx('SayWhatOpens484r', "What opens {}", esc(itself(x))) + '"><option value="">' + Hx('SayItsOwnPage', "Its own page") + '</option>'
      + x.fits.map(h => openers.get(h.toLowerCase())).filter(Boolean).map(a => '<option value="' + esc(a.handle) + '"' + (opener(x) === a ? ' selected' : '') + '>' + esc(a.name) + '</option>').join('') + '</select>';
    // asked once for one that was just added, and the app it was added with stays only where it can open it; and for one the site put there, which stays as the site has it
    const fit = async (x, stays) => { const f = await get('/api/pins?of=' + encodeURIComponent(itself(x))).catch(() => null); if (!f || !f.fits) return;
      const opens = !x.app || f.fits.some(h => h.toLowerCase() === x.app.toLowerCase()); x.fits = opens || !stays ? f.fits : [x.app, ...f.fits];
      if (!opens && !stays) { say(Tx('SayDoesNotOpenItIsInYourMenuWithItsOwnPage0onk', "{} does not open {}. It is in your menu with its own page", opener(x) ? opener(x).name : x.app, itself(x))); x.app = ''; }
      if (list.includes(x)) drawList(); };
    const help = label => '<button type="button" class="winfo" data-lmeinfo aria-expanded="false" aria-label="' + label + '">' + icon('circle-info') + '</button>';
    const drawList = () => {
      d.querySelector('.lmelist').innerHTML = list.map(x => '<li class="lmer' + (fresh && fresh === keyOf(x) ? ' lmenew' : '') + '" data-k="' + esc(keyOf(x)) + '">' + grip(x) + pic(x)
        + '<span class="sname"><b>' + esc(x.app && x.kind === 'intent' ? itself(x) : x.name) + '</b>' + (x.kind === 'entity' ? ' <span class="dim">@' + esc(x.handle) + '</span>' : '') + '</span>' + opensIn(x) + about(x)
        + '<button type="button" class="tdots mmx" data-mmdrop aria-label="' + Hx('SayTakeOutOfTheMenu780e', "Take {} out of the menu", esc(x.name)) + '" title="' + Hx('SayTakeOutOfTheMenu780e', "Take {} out of the menu", esc(x.name)) + '">' + icon('times') + '</button></li>').join('')
        || '<li class="mmnone">' + Hx('SayNothingInYourMenuYetPressThePlusOfAnAppYouCa2uud', "Nothing in your menu yet. Press the plus of {an app} you can add, or search for {an entity} or {an intent}.") + '</li>';
      counted();
    };
    const counted = () => { const apps = list.filter(x => x.kind === 'app').length;
      d.querySelector('[data-mmcount]').textContent = Tx('SayAppsOfAtTheMostPinsOf2dhz', "{} {apps} of {} at the most, {} pins of {}", apps, r.most, list.length - apps, pinsMost); resets(); };
    // whether what stands in the window is the site's default: the same entries in the same order, each opened by the same app, and the same widgets on, in their order
    const isStd = () => list.length === std.length && list.every((x, i) => same(x, std[i])) && wlist.length === stdWid.length && wlist.every((w, i) => w.handle === stdWid[i].handle && !!wid[w.handle] === !!stdWid[i].on);
    const stood = !r.own && isStd();                          // the window opened on the default menu, with nothing of theirs saved
    const resets = () => { const box = d.querySelector('[data-lmereset]'), same = isStd(); if (box.hidden === same) return; box.hidden = same;
      if (d.open) d.querySelector('[data-lmelive]').textContent = same ? Tx('SayThisIsSDefaultMenu1lii', "This is {}'s default menu", SITE.name) : Tx('SayChangedFromSDefaultMenuResetToDefaultIsAtThe7ld2', "Changed from {}'s default menu. {[Reset to default]} is at the foot of this window", SITE.name); };
    // an app that opens on something and has no page of its own: its plus asks for that, whichever way it was found
    const asker = x => (a => (a && a.asks ? a : null))(x.kind === 'entity' && openers.get(x.handle.toLowerCase()));
    const withWhat = a => '<b>' + esc(a.name) + '</b>' + (a.asks ? ' <span class="dim">' + (a.intent ? Hx('SayWithAnIntent6so8', "with {an intent}") : Hx('SayWithAnEntity98z1', "with {an entity}")) + '</span>' : '');
    // what can be added: apps by plain words (every app not in the menu when nothing is typed), entities after @, intents after #
    const drawFound = () => {
      const q = find.trim(), have = new Set(list.map(x => keyOf(x).toLowerCase())), out = d.querySelector('.mmfound');
      const row = (x, label) => x.bare && !asks ? '<li class="lmer lmebare" data-lmebare="' + esc(itself(x)) + '">' + pic(x) + '<span class="sname">' + label + '</span><small class="dim">' + Hx('SayNoViewOfItsOwn', "No {view} of its own") + '</small>' + about(x) + '</li>'
        : '<li class="lmer" data-add="' + esc(keyOf(x)) + '">' + pic(x) + '<span class="sname">' + label + '</span>' + about(x)
        + '<button type="button" class="tdots lmeplus" data-mmadd="' + esc(keyOf(x)) + '" aria-label="' + Hx('SayAddToYourMenu9nwz', "Add {} to your menu", esc(x.name)) + '" title="' + Hx('SayAddToYourMenu9nwz', "Add {} to your menu", esc(x.name)) + '">' + icon('plus') + '</button></li>';
      // an app waits for what it opens: which one is looked for here, by its title or its name
      const ask = !asks ? '' : '<li class="lmeask">' + coverIcon(asks.cover, 'grid') + '<span>' + (asks.intent ? Hx('SayWhichIntentDoesOpen0ifx', "Which {intent} does {} open?", '<b>' + esc(asks.name) + '</b>') : Hx('SayWhichEntityDoesOpen16zf', "Which {entity} does {} open?", '<b>' + esc(asks.name) + '</b>')) + '</span><button type="button" class="linkish" data-lmeaskno>' + Hx('SayCancel', "Cancel") + '</button></li>';
      if (asks) { out.innerHTML = ask + (hits.map(x => row(x, '<b>' + esc(x.title || x.name) + '</b> <span class="dim">' + esc(itself(x)) + '</span>')).join('') || (q.length > 1 ? '<li class="mmnone">' + Hx('SayNoEntityOrIntentByThatName', "No {entity} or {intent} by that name") + '</li>' : '')); return; }
      if (q[0] === '@' || q[0] === '#') { const left = hits.filter(x => !have.has(keyOf(x).toLowerCase()));
        out.innerHTML = left.map(x => asker(x) ? row({ kind: 'app', handle: x.handle, name: x.name, cover: x.cover }, withWhat(asker(x))) : row(x, x.kind === 'entity' ? '<b>' + esc(x.name) + '</b> <span class="dim">@' + esc(x.handle) + '</span>' : '<b>#' + esc(x.hashtag) + '</b>')).join('')
          || '<li class="mmnone">' + (q.length < 3 ? (q[0] === '@' ? Hx('SayTypeANameOrAHandleAfter1n2f', "Type a name or {a handle} after @") : Hx('SayTypeATitleOrAHashtagAfter385x', "Type a title or {a hashtag} after #")) : Hx('SayNoEntityOrIntentByThatName', "No {entity} or {intent} by that name")) + '</li>'; return; }
      const words = q.toLowerCase().split(/\s+/).filter(Boolean), first = new Set(std.map(x => String(x.handle).toLowerCase()));
      // the top: the App Store's featured apps in the order @FeaturedApps holds them, then the site's own menu, then A to Z
      const rank = a => a.featured || (first.has(a.handle.toLowerCase()) ? 1e6 : 2e6);
      const left = [...r.apps.filter(a => !have.has('@' + a.handle.toLowerCase())), ...[...openers.values()].filter(a => a.asks && !can.has(a.handle.toLowerCase()))].filter(a => words.every(w => (a.name + ' ' + a.handle).toLowerCase().includes(w)))
        .sort((a, b) => rank(a) - rank(b) || a.name.localeCompare(b.name));
      if (!words.length) d.querySelector('[data-lmeavail]').textContent = left.length ? String(left.length) : '';
      const upTo = Math.min(browse, BROWSE_MOST, left.length), at = out.scrollTop;
      out.innerHTML = left.slice(0, upTo).map(a => row({ kind: 'app', handle: a.handle, name: a.name, cover: a.cover }, withWhat(a))).join('')
        // more to come: the row at the foot loads the next batch when it is scrolled into view, or when pressed
        + (upTo < Math.min(left.length, BROWSE_MOST) ? '<li class="lmemore"><button type="button" class="linkish" data-lmemore>' + Hx('SayShowMoreMore7e95', "Show more ({} more)", Math.min(BROWSE_STEP, Math.min(left.length, BROWSE_MOST) - upTo)) + '</button></li>'
          : left.length > BROWSE_MOST ? '<li class="mmnone lmeend">' + Hx('SayTheFirstOfAreShownSearchToFindTheRest32vi', "The first {} of {} are shown. Search to find the rest.", BROWSE_MOST, left.length) + '</li>' : '')
        || '<li class="mmnone">' + (words.length ? Hx('SayNoAppWithAViewByThatNameIsLeftToAdd', "No {app} with {a view} by that name is left to add") : Hx('SayEveryAppYouCanOpenIsInYourMenu', "Every {app} you can open is in your menu")) + '</li>';
      out.scrollTop = at;
      if (more) more.disconnect();
      const foot = out.querySelector('[data-lmemore]');
      if (foot && 'IntersectionObserver' in window) { more = new IntersectionObserver(seen => { if (seen.some(x => x.isIntersecting)) { more.disconnect(); more = null; browse += BROWSE_STEP; drawFound(); } }, { root: out, rootMargin: '0px 0px 160px 0px' }); more.observe(foot); }
    };
    // a widget's row ends in its switch alone: its description is behind its "i", and its place is where it is dragged to
    const drawWidgets = () => { d.querySelector('.lmewl').innerHTML = wlist.map(w => '<li class="lmer" data-w="' + esc(w.handle) + '">' + grip(w) + '<span class="mmic">' + coverIcon(w.cover, 'grid') + '</span><span class="sname"><b>' + esc(w.name) + '</b></span>' + about({ kind: 'app', handle: w.handle })
      + '<button type="button" class="lmesw" role="switch" aria-checked="' + !!wid[w.handle] + '" data-lmew="' + esc(w.handle) + '" aria-label="' + esc(w.name) + '"><i></i></button></li>').join(''); resets(); };
    d.innerHTML = '<form method="dialog" class="sortform"><div class="dhead"><b>' + esc(title) + ' <span class="dim lmesite">' + esc(r.site) + '</span></b><button type="button" class="tdots" data-sclose aria-label="' + Hx('SayClose', "Close") + '">' + icon('times') + '</button></div>'
      + '<div class="lmebody"><div class="lmecols">'
        + '<section class="lmecol lmemenu" aria-label="' + Hx('SayInYourMenu', "In your menu") + '"><div class="lmecolh"><b>' + Hx('SayInYourMenu', "In your menu") + '</b>' + help(Hx('SayHowYourMenuIsPutInOrder', "How your menu is put in order")) + '</div>'
          + '<p class="hint lmehelp" hidden>' + Hx('SayDragARowToWhereYouWantItTheDotsAtItsLeftEdge1lhs', "Drag a row to where you want it. The dots at its left edge show when the pointer is on the row, and the up and down arrow keys move it from there. {An entity} or {an intent} says which {app} opens it: choose one in its row. Press the x of a row to take it out. Nothing is saved until you press {[Save]} menu.") + '</p>'
          + '<ol class="lmerows lmelist"></ol>'
          // under the menu's own list: how much it holds of what it may, and the entity on the ledger that keeps it
          + '<p class="dim mmsay"><span data-mmcount></span>' + (r.entity ? ' · <a class="at" href="/@' + esc(r.entity.handle) + '">@' + esc(r.entity.handle) + '</a>' : ' · ' + Hx('SaySavedAs6a5d', "Saved as {}", '<b>' + esc(r.title) + '</b>')) + '</p></section>'
        + '<section class="lmecol lmeadd" aria-label="' + Hx('SayAppsAvailableToAdd', "{Apps} available to add") + '"><div class="lmecolh"><b>' + Hx('SayAppsAvailableToAdd', "{Apps} available to add") + ' <span class="dim lmeavail" data-lmeavail></span></b>' + help(Hx('SayHowToFindAnAppToAdd', "How to find {an app} to add")) + '</div>'
          + '<p class="hint lmehelp" hidden>' + Hx('SayEveryAppWithAViewYouCanOpenThatIsNotInYourMe8qim', "Every {app} with {a view} you can open that is not in your menu yet, the {App} Store's featured {apps} first. Scroll down to see more, up to 250 of them, or type a name to search them all. Start with @ to search {entities}, or with # to search {intents}. Press the plus of one to add it to your menu, where you can drag it into place or take it out. {An app} that opens {an intent}, such as {}, asks which one. Nothing is saved until you press {[Save]} menu.", esc(W('doc'))) + '</p>'
          + '<div class="tfind mmfind lmefind">' + icon('search') + '<input type="search" class="field" data-mmfind placeholder="' + Hx('SaySearchAppsForEntitiesForIntents2kka', "Search {apps}, @ for {entities}, # for {intents}") + '" aria-label="' + Hx('SaySearchAppsForEntitiesForIntents2kka', "Search {apps}, @ for {entities}, # for {intents}") + '" autocomplete="off"></div>'
          + '<ul class="lmerows mmfound" aria-live="polite"></ul></section>'
        + '<section class="lmecol lmew" aria-label="' + esc(widgetsName) + '"><div class="lmecolh"><b>' + esc(widgetsName) + '</b>' + help(Hx('SayHowTheWidgetsWork', "How the {widgets} work")) + '</div>'
          + '<p class="hint lmehelp" hidden>' + Hx('SayShownUnderYourMenuForYouOnTurnEachOnOrOffAnd50wn', "Shown under your menu, for you, on {}. Turn each on or off, and drag them into the order you want.", esc(r.site)) + '</p>'
          + '<ol class="lmerows lmewl"></ol></section></div>'
      + '<span class="vh" role="status" aria-live="polite" data-lmelive></span></div>'
      + '<p class="err" data-msg role="status"></p>'
      // Reset to default, there while the menu is not the site's own
      + '<div class="dfoot"><span class="lmereset" data-lmereset hidden><button type="button" class="btn line" data-mmreset>' + Hx('SayResetToDefault', "Reset to default") + '</button><small class="dim">' + Hx('SayChangedFromSDefaultMenu1a01', "Changed from {}'s default menu", esc(SITE.name)) + '</small></span><span class="lmego"><button type="button" class="btn line" data-sclose>' + Hx('SayCancel', "Cancel") + '</button> <button type="button" class="btn" data-ssave>' + Hx('SaySaveMenu', "Save menu") + '</button></span></div></form>';
    document.body.appendChild(d); drawList(); drawFound(); drawWidgets(); d.showModal();
    for (const x of list) if (x.kind !== 'app' && !x.fits) fit(x, true);      // what can open an entry the site put there
    // a reset closes the window at once, with nothing in it left to put right; a menu that is saved closes it once the server has it
    const done = async body => { const b = d.querySelector('[data-ssave]'); b.disabled = true; if (body.reset) d.close();
      const res = await post('/api/mymenu', body).catch(() => null);
      if (!res || !res.ok) { const why = (res && res.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"); if (body.reset) return toast(why); b.disabled = false; return say(why); }
      if (d.open) d.close(); const me = await get('/api/me').catch(() => null); if (me && me.entity) ME = me.entity;
      wdg.at = ''; chrome(chromeAt); toast(body.reset ? Tx('SayTheDefaultMenuIsRestored', "The default menu is restored") : Tx('SayYourMenuIsSaved', "Your menu is saved")); };
    d.addEventListener('input', async e => { if (!e.target.matches('[data-mmfind]')) return; find = e.target.value; const q = find.trim(), mine = ++turn;
      browse = BROWSE_STEP; d.querySelector('.mmfound').scrollTop = 0;
      if (asks || q[0] === '@' || q[0] === '#') { hits = []; drawFound(); const words = q.replace(/^[@#]/, ''); if (words.length < 2) return;
        const f = await get('/api/search?menu=1&q=' + encodeURIComponent(words)).catch(() => null); if (mine !== turn || !f) return;
        const people = (f.entities || []).slice(0, 12).map(u => ({ kind: 'entity', handle: u.handle, name: u.name || u.handle, cover: u.cover || '', bare: u.view === false })), intents = (f.intents || []).slice(0, 12).map(p => ({ kind: 'intent', hashtag: p.hashtag, name: p.hashtag, title: p.title, cover: '', bare: p.view === false }));
        hits = asks ? [...(asks.intent ? intents : []), ...(asks.entity ? people : [])] : q[0] === '@' ? people : intents; }
      drawFound(); });
    /* Putting rows in order (rowSorter): a row of the menu or of the widgets is moved among the rows of its own list. What
       the lists hold is read back from the page when the row is let go. */
    const keep = ol => { const rowsIn = [...ol.children].filter(x => x.dataset.k || x.dataset.w);
      if (ol.classList.contains('lmewl')) { const by = new Map(wlist.map(w => [w.handle, w])); wlist = rowsIn.map(li => by.get(li.dataset.w)).filter(Boolean); }
      else { const by = new Map(list.map(x => [keyOf(x), x])); list = rowsIn.map(li => by.get(li.dataset.k)).filter(Boolean); }
      resets(); };
    const sorter = rowSorter(d, { rows: '.lmelist > li[data-k], .lmewl > li[data-w]', box: () => d.querySelector('.lmebody'), start: () => wiClose(), moved: ol => { keep(ol); say(''); },
      said: (li, at, of) => { d.querySelector('[data-lmelive]').textContent = Tx('SayIsNowOf26j8', "{} is now {} of {}", li.querySelector('.sname b').textContent, at, of); } });
    d.addEventListener('keydown', e => {
      if (e.key === 'Enter' && e.target.matches('[data-mmfind]')) { e.preventDefault(); const first = d.querySelector('[data-mmadd], [data-lmebare]'); if (first) first.click(); } });
    d.addEventListener('click', async e => {
      if (e.target.closest('[data-sclose]')) return d.close();
      if (e.target.closest('[data-lmemore]')) { browse += BROWSE_STEP; return drawFound(); }
      const info = e.target.closest('[data-lmeinfo]'); if (info) { const h = info.closest('.lmecol').querySelector('.lmehelp'); h.hidden = !h.hidden; info.setAttribute('aria-expanded', String(!h.hidden)); return; }
      const sw = e.target.closest('[data-lmew]'); if (sw) { wid[sw.dataset.lmew] = !wid[sw.dataset.lmew]; sw.setAttribute('aria-checked', String(wid[sw.dataset.lmew])); return resets(); }
      const addIt = e.target.closest('[data-mmadd], li[data-add]'), drop = e.target.closest('[data-mmdrop]'), box = d.querySelector('[data-mmfind]'), look = a => { asks = a; find = ''; hits = []; turn++; box.value = ''; say(''); drawFound(); box.focus(); };
      if (e.target.closest('[data-lmeaskno]')) return look(null);
      const bare = e.target.closest('[data-lmebare]'); if (bare) return say(Tx('SayHasNoViewOfItsOwnSoItCannotBeInALeftMenu3ft9', "{} has no {view} of its own, so it cannot be in {a left menu}", bare.dataset.lmebare));
      if (addIt) { const k = addIt.dataset.mmadd || addIt.dataset.add, app = k[0] === '@' && !asks ? can.get(k.slice(1).toLowerCase()) : null, hit = hits.find(h => keyOf(h) === k);
        const what = !app && !asks && k[0] === '@' ? asker({ kind: 'entity', handle: k.slice(1) }) : null; if (what) return look(what);      // it opens on something: that is asked for
        const x = app ? { kind: 'app', handle: app.handle, name: app.name, cover: app.cover } : hit && { ...hit, app: asks ? asks.handle : '' }; if (!x || list.some(y => same(x, y))) return;
        if (x.kind === 'app' && list.filter(y => y.kind === 'app').length >= r.most) return say(Tx('SayAMenuHoldsAppsAtTheMost4lkq', "A menu holds {} {apps} at the most", r.most));
        if (x.kind !== 'app' && list.filter(y => y.kind !== 'app').length >= pinsMost) return say(Tx('SayAMenuHoldsPinsAtTheMost4v9u', "A menu holds {} pins at the most", pinsMost));
        list.push(x); fresh = keyOf(x); drawList(); look(null); if (x.kind !== 'app') fit(x);
        // what was added is brought into view in the first column and blinks a few times
        const li = d.querySelector('li.lmenew'); if (li) li.scrollIntoView({ block: 'nearest' }); setTimeout(() => { if (fresh === keyOf(x)) fresh = ''; }, 2600); return; }
      if (drop) { const k = drop.closest('li').dataset.k; list = list.filter(x => keyOf(x) !== k); say(''); drawList(); return drawFound(); }
      // Save menu saves all of it: what is in the menu and its order, what opens each, which widgets are on, and the widgets' order.
      // Put back by hand to what the site has, it is the site's again, and follows what the site changes in it
      if (e.target.closest('[data-ssave]')) { if (isStd()) { if (!stood) return done({ reset: true }); d.close(); return toast(Tx('SayYourMenuIsSaved', "Your menu is saved")); }
        const turned = Object.fromEntries(Object.keys(wid).filter(h => wid[h] !== widWas[h]).map(h => [h, wid[h]]));
        return done({ items: list.map(keyOf), widgets: turned, widgetOrder: wlist.map(w => w.handle) }); }
      if (e.target.closest('[data-mmreset]') && await sure(Tx('SayResetToDefault10xo', "Reset to default?"), Tx('SayResetToDefault', "Reset to default"),
        Tx('SayYourLeftMenuGoesBackToSDefaultMenuItsAppsThe6v5k', "Your {left menu} goes back to {}'s default menu: its {apps}, their order and its {widgets}. What you added, took out, moved or pinned here is lost.", SITE.name)
        + (pins0.some(x => !x.app) ? ' ' + Tx('SayYourPinsStandInYourMenuOnEverySiteSoTheyGoTh0wun', "Your pins stand in your menu on every {site}, so they go there too.") : ''))) done({ reset: true });      // (pinned without an app that opens it, a pin is the member's everywhere)
    });
    d.addEventListener('change', e => { if (!e.target.matches('[data-lmeopen]')) return; const li = e.target.closest('li'), x = list.find(y => keyOf(y) === li.dataset.k); if (!x) return;
      const was = x.app; x.app = e.target.value; if (list.some(y => y !== x && same(x, y))) { x.app = was; e.target.value = was; return say(Tx('SayItIsInYourMenuSoAlready', "It is in your menu so already")); }
      say(''); li.dataset.k = keyOf(x); li.querySelector('.mmic').outerHTML = pic(x); li.querySelector('.sname b').textContent = x.app && x.kind === 'intent' ? itself(x) : x.name; resets(); });
    d.addEventListener('close', () => { sorter.end(); if (more) more.disconnect(); d.remove(); });
  }
  document.addEventListener('click', e => { if (e.target.closest('[data-mymenu]')) { e.preventDefault(); if (given('MayChangeMenus')) menuEdit(); } });      // the cog is drawn for whoever may customize the menu
  // A new space: an entity like any other, in the same window as a new entity, written by the member who makes it and
  // placed under @Space with its maker as its first member.
  function newSpace() {
    if (!ME) return go(loginFor());
    dialog(Tx('SayNewSpace', "New {space}"), pic('workspace', 'folder-open'),
      fl('nu_name', W('username'), '<input class="field" id="nu_name" name="name" maxlength="80" autocomplete="off" required>')
      + fl('nu_handle', W('entityhandle'), '<div class="tagin"><span>@</span><input id="nu_handle" name="handle" data-handle data-was="" maxlength="55" autocomplete="off" autocapitalize="off" spellcheck="false"></div><span class="hsay" role="status" aria-live="polite"></span>', Hx('SayLettersAndDigitsMadeFromTheNameWhenYouMoveOn3j0l', "Letters and digits. Made from the name when you move on from it; change it if you like."))
      + coverField('nu_cover', { cover: 'far fa-folder-open', name: '' }, true)
      + fl('nu_bio', W('EntityBio'), '<textarea class="field" id="nu_bio" name="bio" rows="3" maxlength="2000"></textarea>')
      + dlgEnd(Tx('SayMakeTheSpace', "Make the {space}")), { save: 'newspace' });
  }
  // A new entity, written by the member who makes it, in a window of its own. Opened from a list of entities it is placed
  // there too.
  function newEntity(under, from) {
    if (!ME) return;
    dialog(W('NewEntity'), pic('NewEntity', 'user'),
      fl('nu_name', W('username'), '<input class="field" id="nu_name" name="name" value="' + esc(from ? Tx('SayCopy4hip', "{} copy", from.name).slice(0, 233) : '') + '" maxlength="233" autocomplete="off" required>')
      + fl('nu_handle', W('entityhandle'), '<div class="tagin"><span>@</span><input id="nu_handle" name="handle" data-handle data-was="" maxlength="55" autocomplete="off" autocapitalize="off" spellcheck="false"></div><span class="hsay" role="status" aria-live="polite"></span>', Hx('SayLettersAndDigitsMadeFromTheNameWhenYouMoveOn3j0l', "Letters and digits. Made from the name when you move on from it; change it if you like."))
      + coverField('nu_cover', from ? { cover: from.cover, coverRef: from.coverRef, name: from.name } : { cover: '', name: '' }, true)
      + fl('nu_bio', W('EntityBio'), '<textarea class="field" id="nu_bio" name="bio" rows="3" maxlength="5000">' + esc(from ? from.bio || '' : '') + '</textarea>')
      // Duplicate: the copy takes the original's links to other entities with it
      + (from && from.handle ? '<p class="say dim">' + Hx('SaySavingAlsoCopiesEveryLinkHasToOtherEntitiesW2ici', "Saving also copies every {link} @{} has to other {entities}, with its value: who follows it, whom it follows, the lists it is in and the {entities} under it. Not copied: its views, the {intents} that reference it, its email and phone number, and {private values}.", esc(from.handle)) + '</p>' : '')
      + dlgEnd(W('NewEntity')), { save: 'newentity', of: under ? under.of : '', side: under ? under.side : '', copyof: from && from.handle ? from.handle : '' });
  }

