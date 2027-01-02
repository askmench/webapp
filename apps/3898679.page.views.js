  // https://mench.com/@3898679 Interface
  /* ---------- the views of an app: what opens under the mark of its search box, and the window one is kept in (page/keptviews.js) ---------- */
  // the views there are for this app, the one the page is as marked, each with what it shows and whose it is; and a press that keeps the page as it is now. With none yet that window opens at once
  async function keptMenu(btn) {
    await viewsRead(); if (!btn.isConnected) return; narrowSay(); const now = viewNow(), all = viewsOf(now.app), is = viewIs(now), may = viewHas(now) && !is; if (!all.length && may) return keptAsk(0);
    const menu = document.createElement('div'); menu.className = 'ddmenu kvm'; menu.setAttribute('role', 'menu'); menu.setAttribute('aria-label', W('SavedViews'));
    menu.innerHTML = all.map(v => '<div class="kvr"><a role="menuitem" href="' + esc(viewTo(v)) + '"' + (v === is ? ' aria-current="page"' : '') + '>' + icon(v === is ? 'check' : 'bookmark') + '<span><b>' + esc(v.name) + '</b><small>' + esc([...(v.share ? [v.share.name] : []), ...v.says].join(' · ')) + '</small></span></a>'
      + pinBtn(v, 'data-kvpin="' + v.no + '"') + (v.mine ? '<button type="button" data-kvpen="' + v.no + '" title="' + Hx('SayChangeThisView', "Change this view") + '" aria-label="' + Hx('SayChangeThisView', "Change this view") + '">' + icon('pen') + '</button>' : '') + '</div>').join('')
      + (may ? '<button type="button" role="menuitem" data-kvpen="0">' + icon('plus') + '<span>' + Hx('SayKeepThisSearchUnderAName', "Keep this search under a name") + '</span></button>' : all.length ? '' : '<p class="hint">' + Hx('SaySearchHereOrChooseAFilterFirstThenKeepItUnde9wvc', "Search here or choose a filter first. Then keep it under a name, and it is a press away.") + '</p>');
    closeDd(); document.body.append(menu); const r = btn.getBoundingClientRect(), w = menu.offsetWidth, h = menu.offsetHeight; menu.style.left = Math.max(8, Math.min(r.right - w, innerWidth - w - 8)) + 'px'; menu.style.top = (r.bottom + h + 8 > innerHeight && r.top - h - 6 > 0 ? r.top - h - 6 : r.bottom + 6) + 'px';
    btn.setAttribute('aria-expanded', 'true'); shown = { btn, menu, c: {} }; const first = menu.querySelector('a, button'); if (first) first.focus({ preventScroll: true });
  }
  /* The window a view is kept in, or changed: its name, who sees it, and what it shows. One that is there already can be made to show what the page shows now */
  let keptNow = null;                                      // what the page was narrowed to as the window opened
  const keptAsk = windowOnce(keptWin);
  async function keptWin(no) {
    await viewsRead(); narrowSay(); const v = no ? savedViews.all.find(x => x.no === no) : null, now = keptNow = viewNow(), other = !!v && low(v.app) === low(now.app) && viewHas(now) && viewKey(v) !== viewKey(now), to = v && v.share ? v.share.handle : '', shares = savedViews.shares; if (no && !v) return;
    const chips = says => '<span class="kvsays">' + (says.length ? says : [Tx('SayWhatTheAddressOfThisPageSays', "What the address of this page says")]).map(x => '<span>' + esc(x) + '</span>').join('') + '</span>';
    return dialog(v ? Tx('SayChangeThisView', "Change this view") : Tx('SayKeepThisSearch', "Keep this search"), icon('bookmark'), fl('kvname', Tx('SayName', "Name"), '<input class="field" id="kvname" name="name" value="' + esc(v ? v.name : now.says.join(', ').replace(/[“”]/g, '').replace(/^./u, c => c.toUpperCase()).slice(0, savedViews.most)) + '" maxlength="' + savedViews.most + '" autocomplete="off" required>')
      + (!shares.length ? '' : fl('kvshare', Tx('SayWhoHasIt', "Who has it"), '<select class="field" id="kvshare" name="share"><option value="">' + Hx('SayYouAlone', "You alone") + '</option>' + shares.map(t => '<option value="' + esc(t.handle) + '"' + (t.handle === to ? ' selected' : '') + '>' + Hx('SayEverybodyIn9xzu', "Everybody in {}", esc(t.name)) + '</option>').join('') + '</select>', Hx('SayEachOfThemSeesWhatTheyMaySeeThemselvesNarrow03dh', "Each of them sees what they may see themselves, narrowed in the same way.")))
      + '<div class="fl"><span>' + Hx('SayWhatItShows', "What it shows") + '</span>' + chips(v ? v.says : now.says) + '</div>' + (other ? '<label class="kvnow"><input type="checkbox" name="now" value="1"><span>' + Hx('SayFromNowOnShowWhatThisPageShows2s11', "From now on, show what this page shows:") + '</span>' + chips(now.says) + '</label>' : '')
      + (v ? '<p class="viewmore"><button type="button" class="btn small line" data-kvoff="' + v.no + '">' + icon('trash') + ' ' + Hx('SayRemoveThisView', "Remove this view") + '</button><a class="btn small line" href="/' + esc(v.tag) + '" title="' + esc(Tx('SayThisViewIsAnIntentOpenItToReadWhatItSaysOrTo37lr', "This view is {an intent}: open it to read what it says, or to name it to {an AI model}")) + '">' + pic('Post', 'hashtag') + ' ' + Hx('SayOpenItsIntent', "Open its {intent}") + '</a></p>'
        : '<p class="hint">' + Hx('SayItStandsInThisSearchBoxFromThenOnNameItToAnA318h', "It stands in this search box from then on. Name it to {an AI model}, and it reads what the view shows at that moment.") + '</p>')
      + dlgEnd(Tx('SaySave', "Save")), { save: 'savedview', view: v ? v.no : 0 });
  }
  const viewsNow = all => { savedViews.all = all; viewMark(); };
  saves.savedview = async (form, d) => {
    const w = Object.fromEntries(d), no = Number(form.dataset.view) || 0, v = no ? savedViews.all.find(x => x.no === no) : null, name = String(w.name || '').trim(), share = savedViews.shares.find(t => t.handle === w.share), anew = !v || w.now ? keptNow : null; if (!name) return Tx('SayGiveTheViewAName', "Give the view a name");
    const next = { ...(v || { no: 0, mine: true }), ...(anew || {}), name, share: share && { handle: share.handle, name: share.name } }; $('dlg').close();
    atOnce({ on: 'savedview/' + (no || name), to: '/api/savedviews', body: { view: no, name, share: share ? share.handle : '', ...(anew || {}) }, show: is => viewsNow(is ? (v ? savedViews.all.map(x => (x.no === no ? next : x)) : [...savedViews.all, next]) : v ? savedViews.all.map(x => (x === next ? v : x)) : savedViews.all.filter(x => x !== next)),
      yes: r => { viewsNow(r.views); if (!no) toast(Tx('SayKept7fsg', "Kept: {}", name), '/' + r.tag, Tx('SayOpenItsIntent', "Open its {intent}")); } });
  };
  document.addEventListener('click', async e => {
    const b = e.target.closest && e.target.closest('[data-kviews], [data-kvpen], [data-kvoff], [data-kvpin]'); if (!b) return; e.preventDefault();
    if (b.dataset.kvpin) { const v = savedViews.all.find(x => x.no === Number(b.dataset.kvpin)), does = v && pinCan({ intent: v.tag }); closeDd(); return does ? pinDo(does, { intent: v.tag }) : undefined; }
    if (b.matches('[data-kviews]')) return keptMenu(b); if (b.dataset.kvpen) return keptAsk(Number(b.dataset.kvpen));
    const no = Number(b.dataset.kvoff), v = savedViews.all.find(x => x.no === no); if (!v || !(await sure(Tx('SayRemoveTheView8qhr', "Remove the view {}?", v.name), Tx('SayRemove', "Remove"), v.share ? Tx('SayItIsThereForEverybodyInAndGoesForAllOfThemWh04lf', "It is there for everybody in {}, and goes for all of them. What it shows stays where it is.", v.share.name) : Tx('SayWhatItShowsStaysWhereItIs60ta', "What it shows stays where it is.")))) return;
    $('dlg').close(); atOnce({ on: 'savedview/' + no, to: '/api/savedviews', body: { view: no, remove: true, confirmed: true }, show: is => viewsNow(is ? savedViews.all.filter(x => x.no !== no) : [...savedViews.all, v]) });
  });
