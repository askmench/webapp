  /* ---------- the tabs of Messages: what is pending, done and snoozed, and the views a member has ----------
     A view is a tab too: an intent whose title is its name, and whose lines say every filter as its writer chose it (apps/3541686.views.js). They come with the list, each { no, tag, name, count, gone, mine, share, and
     what it says }. The plus after the tabs makes one, the pen on the open one changes it or takes it away, where it is the member's own; one that somebody made for everybody in a space of theirs says whose it is as it
     is pointed at. The address says the number of a view and never its name: words somebody typed go in no address. */
  const viewsHad = () => (msgSide.box && msgSide.box.views) || [], openView = () => (chatState.view && viewsHad().find(v => v.no === chatState.view)) || null;
  const asMade = v => { const by = new Map(String(v.by || '').split(',').map(x => x.split(':'))); return { ...Object.fromEntries(Object.keys(narrow()).map(k => [k, v[k] || by.get(k) || ''])), state: v.state || 'pending' }; };
  // the list as the open tab has it by itself, before anything more is chosen
  const plainList = () => { const v = openView(); return v ? asMade(v) : { ...narrow(), state: chatState.state }; };
  // the tab the address names, and the address of the open one
  const tabAsked = () => { const no = Number(new URLSearchParams(location.search).get('view')) || 0, v = no && viewsHad().find(x => x.no === no); return { state: no ? 'pending' : partAt('messages'), ...(v ? asMade(v) : {}), view: no }; };
  const viewUrl = no => appOn('messages', '', { view: no }), listUrl = () => (chatState.view ? viewUrl(chatState.view) : partUrl('messages', partsOf('messages').find(e => e.key === chatState.state) || partsOf('messages')[0]));
  // The tab the address names is the open one from here on. The filters go along between the first three; a view has its own, and leaving it leaves them. Gives whether it is another
  function tabTo() {
    const to = tabAsked(); if (to.view === chatState.view && (to.view || to.state === chatState.state)) return false;
    Object.assign(chatState, to.view || chatState.view ? narrow() : {}, to); return true;
  }
  // What came with the list says the number of each tab, and what each view is. One that was asked for by its number alone is narrowed as it says from here on. One that is none of theirs is no tab: what is pending stands there
  function viewsTake(box) {
    for (const [k, count] of Object.entries(box.tabs || {})) partNums[k] = count; for (const v of box.views || []) partNums['view' + v.no] = v.gone ? NaN : v.count;
    if (!chatState.view || !box.views) return; const was = openView(), v = box.views.find(x => x.no === chatState.view);
    if (v && was && JSON.stringify(asMade(was)) === JSON.stringify(asMade(v))) return;
    Object.assign(chatState, v ? asMade(v) : { ...narrow(), state: 'pending', view: 0 }); if (was) setTimeout(msgRedraw); else if (v) { narrowTake('messages', true); if (narrowIs('messages')) { msgSide.sig = ''; setTimeout(() => { msgSide.sig = ''; msgRedraw(); }); } } if (!v && !msgSide.at) history.replaceState(history.state, '', urlOf('messages'));      // (changed or taken away on another device meanwhile: the list is read as it is now)
  }
  // A conversation stands elsewhere now, said at once: its row leaves the list, but where the list holds every one, and the tabs count it where it is
  function rowTo(tag, state, until) {
    const row = msgSide.rows.get(tag), bx = msgSide.box || {}, was = !row ? '' : row.snoozed ? 'snoozed' : row.done ? 'done' : 'pending', v = openView(); if (!row) return;
    Object.assign(row, { done: state !== 'pending', snoozed: until }); if (was === state) return;
    for (const [k, by] of [[was, -1], [state, 1]]) if (bx.tabs) partNums[k] = bx.tabs[k] = Math.max(0, (bx.tabs[k] || 0) + by);
    if (chatState.state === 'all' || chatState.state === state) return;
    msgSide.rows.delete(tag); bx.matching = Math.max(0, (bx.matching || 0) - 1); if (v && !v.gone && !inFilters()) partNums['view' + v.no] = v.count = Math.max(0, v.count - 1);
  }
  /* Asked by the row of tabs as it is drawn (tabRow, page/renderers.js): which of the three is open, and what stands after them. While the page is on its way from another one, what its address says is the open one */
  const tabNow = () => (String(drawnPage || '').startsWith('messages/') ? chatState : tabAsked()), tabBtn = (what, ic, says) => '<button type="button" class="tabact" ' + what + ' title="' + says + '" aria-label="' + says + '">' + icon(ic) + '</button>';
  views.messages.tabs = { at: () => (tabNow().view ? '' : tabNow().state), more: () => { const at = tabNow().view;
    return viewsHad().map(v => '<a data-keep href="' + esc(viewUrl(v.no)) + '"' + (v.no === at ? ' aria-current="page"' : '') + (v.share ? ' title="' + esc(Tx('SayATabOfEverybodyIn67x2', "A tab of everybody in {}", v.share.name)) + '"' : '') + '><span>' + esc(v.name) + '<i data-part="view' + v.no + '" hidden></i></span></a>' + (v.no === at && v.mine ? tabBtn('data-viewpen="' + v.no + '"', 'pen', Hx('SayChangeThisView', "Change this view")) : '')).join('') + tabBtn('data-viewnew', 'plus', Hx('SayMakeAViewOfYourOwn', "Make a view of your own")); } };
  // that row drawn again, where it says something else now
  function tabsInto() {
    const row = document.querySelector('#main .mside') && document.querySelector('#main .apptabs'), html = row && tabRow('messages'); if (!row) return;
    if (row.said !== html) { const next = document.createElement('div'); next.innerHTML = row.said = html; row.replaceChildren(...next.firstChild.childNodes); delete row.dataset.at; }
    menuPaint();
  }
  /* The window a view is made in, or changed: its name, whose tab it is, and every filter there is, as the list is narrowed now. The plus beside an open view makes another and not the same one again, so it begins with
     nothing chosen. `now`: the button under the filters, which keeps them as they are, under a name that says them until another is written */
  const viewAsk = (no, now) => windowOnce(viewWin)(no, now);
  async function viewWin(no, now) {
    const v = no ? viewsHad().find(x => x.no === no) : null, says = now ? [...document.querySelectorAll('#main .inchips [data-inoff]')].map(b => b.textContent.trim()).join(', ') : '';
    const has = await ask('/api/inbox/choices'); if (!has || !has.ok) return toast((has && has.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"));
    const kin = menuChoices('MessagesWith').filter(e => e.key !== 'requests').map(e => ({ handle: '~' + e.key })), chosen = v || now || !chatState.view ? chatState : { ...narrow(), state: 'pending' }, to = v && v.share ? v.share.handle : '', shares = has.shares || [];
    // (whoever runs a space can make it a tab of everybody in it. One that stays theirs alone is not asked about where there is no such space)
    const whose = !shares.length ? '' : fl('viewshare', Tx('SayWhoseTabItIs', "Whose tab it is"), '<select class="field" id="viewshare" name="share"><option value="">' + Hx('SayMineAlone', "Mine alone") + '</option>' + shares.map(t => '<option value="' + esc(t.handle) + '"' + (t.handle === to ? ' selected' : '') + '>' + Hx('SayEverybodyIn9xzu', "Everybody in {}", esc(t.name)) + '</option>').join('') + '</select>', Hx('SayEachSeesTheirOwnConversationsInItNarrowedAsY2mdi', "Each sees their own {conversations} in it, narrowed as you say here."));
    return dialog(v ? Tx('SayChangeThisView', "Change this view") : Tx('SayNewView', "New view"), icon('filter'), fl('viewname', Tx('SayName', "Name"), '<input class="field" id="viewname" name="name" value="' + esc(v ? v.name : says.slice(0, has.most)) + '" maxlength="' + has.most + '" autocomplete="off" required>', v ? '' : Hx('SayWhatItShowsInAWordOrTwoItStandsBesideYourTab6o6p', "What it shows, in a word or two. It stands beside your tabs."))
      + whose + '<div class="inpanel">' + inFields(inChoices({ ...has, sources: [...kin, ...has.sources] }), chosen) + '</div>' + (v ? '<p class="viewmore"><button type="button" class="btn small line" data-viewoff="' + v.no + '">' + icon('trash') + ' ' + Hx('SayRemoveThisView', "Remove this view") + '</button><a class="btn small line" href="/' + esc(v.tag) + '" title="' + esc(Tx('SayThisViewIsAnIntentOpenItToReadWhatItSaysOrTo37lr', "This view is {an intent}: open it to read what it says, or to name it to {an AI model}")) + '">' + pic('Post', 'hashtag') + ' ' + Hx('SayOpenItsIntent', "Open its {intent}") + '</a></p>' : '')
      + dlgEnd(v ? Tx('SaySave', "Save") : Tx('SayMakeTheView', "Make the view")), { save: 'msgview', view: v ? v.no : 0 });
  }
  saves.msgview = async (form, d) => {
    const w = Object.fromEntries(d), no = Number(form.dataset.view) || 0; if (!String(w.name || '').trim()) return Tx('SayGiveTheViewAName', "Give the view a name");
    const r = await post('/api/inbox/view', { ...w, by: byLists(w), view: no }); if (!r.ok) return r.error || '';
    $('dlg').close(); chatState.panel = false; if (msgSide.box) msgSide.box.views = viewsHad().filter(x => x.no !== r.view);      // (what it said before holds no more: the list is asked for by its number, and says it anew)
    if (no) msgRedraw(); else go(viewUrl(r.view));
  };
  document.addEventListener('change', e => { const t = e.target; if (t.matches && t.matches('#dlg [data-infilter="date"]')) t.closest('form').querySelector('.inbetween').hidden = t.value !== 'between'; });
  document.addEventListener('click', async e => {
    const b = e.target.closest && e.target.closest('[data-viewnew], [data-viewpen], [data-viewoff]'); if (!b) return; e.preventDefault();
    if (!b.dataset.viewoff) return viewAsk(Number(b.dataset.viewpen) || 0, b.dataset.viewnew === 'now');
    const no = Number(b.dataset.viewoff), v = viewsHad().find(x => x.no === no); if (!v || !(await sure(Tx('SayRemoveTheView8qhr', "Remove the view {}?", v.name), Tx('SayRemove', "Remove"), v.share ? Tx('SayItIsATabOfEverybodyInAndGoesForAllOfThemItsC9t2d', "It is a tab of everybody in {}, and goes for all of them. Its {conversations} stay where they are.", v.share.name) : Tx('SayItsConversationsStayWhereTheyAre34xs', "Its {conversations} stay where they are.")))) return;
    const r = await post('/api/inbox/view', { view: no, remove: true, confirmed: true }).catch(() => null); if (!r || !r.ok) return toast((r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"));
    $('dlg').close(); msgSide.box.views = viewsHad().filter(x => x.no !== no); go(urlOf('messages'));
  });
