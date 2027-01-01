  /* ---------- the line over a list ----------
     Every list on the page of an entity and of an intent has one line over it (apps/3898679.listbar.js). Plain words search the whole list as they are typed. A sign adds to it: chosen in the menu the
     line begins with, or typed (@, ;#, +#), then a name, which is completed from what there is, and behind it the value of its link. A name nobody has is a new entity, or a new intent.
     What may be added, and by which signs, comes with the list (`takes`). The words looked for stand in the page's address after a #, as in Search, so a page that is drawn again, or
     opened from its address, is searched as it was. */
  let lbNew = null, lbHand = '';                            // what was added just now, which stands first in its list and lights up; and what the line is given back, once the page is drawn
  const lb = { seq: 0, wait: 0, items: [], at: 0 };
  // what a list is asked with beside its own address: the words looked for, and what was added to it just now (an address that says no list has the first of them)
  const lbAsks = (kind, name, tab, find) => (find ? '&find=' + encodeURIComponent(find) : '') + (lbNew && lbNew.link && lbNew.of === (kind + name).toLowerCase() && (!tab || lbNew.tab === tab.toLowerCase()) ? '&first=' + lbNew.link : '');
  /* x: { kind: 'entity' or 'intent', name, id: the number of an entity, tab, list: the number of the list, called: its name, takes, find, found, count, types, only, rows: its rows as HTML, more: where it goes on, views } */
  const lbAt = x => (x.kind === 'entity' ? '/@' + esc(x.name) + '?tab=' : '/' + esc(x.name) + '?links=') + encodeURIComponent(x.tab);
  const lbApi = x => '/api/' + x.kind + '/' + encodeURIComponent(x.name) + (x.kind === 'entity' ? '?tab=' : '?links=') + encodeURIComponent(x.tab);
  const lbList = x => chipsOf(x.types, x.only, !x.find ? x.count : (x.types || []).length ? x.types.reduce((all, t) => all + t.count, 0) : x.found, lbAt(x), x.views, typedTo(x.find)) + (x.rows ? x.rows + (x.more ? moreAt(lbApi(x) + (x.only ? '&type=' + x.only : '') + lbAsks(x.kind, x.name, x.tab, x.find) + '&alone=1&before=' + x.more) : '')
    : x.find ? fitBox({ words: x.find, off: 'data-lbclear', more: x.takes ? '<button type="button" class="btn line small" data-lbplus>' + icon('plus') + Hx('SayAdd5ikr', "Add “{}”", esc(x.find)) + '</button>' : '' })
    : '<div class="empty"><b>' + Hx('SayNothingHereYet', "Nothing here yet") + '</b>' + (x.takes ? Hx('SayPressToAddTheFirst2zd2', "Press + to add the first.") : '') + '</div>');
  const lbSign = t => '<code>' + esc(t.key) + '</code>';
  function listBar(x) {
    const say = x.takes ? Tx('SaySearchOrAddToIt74ee', "Search {}, or add to it", x.called) : Tx('SaySearch3zk2', "Search {}", x.called), t = x.takes, adds = Tx('SayChooseWhatToAdd', "Choose what to add");
    return '<form class="lbar" data-lbar data-of="' + (x.kind === 'entity' ? '@' : '#') + esc(x.name) + '" data-list="' + x.list + '" data-x="' + esc(JSON.stringify({ kind: x.kind, name: x.name, id: x.id, tab: x.tab, called: x.called, count: x.count, only: x.only || null, views: !!x.views, takes: t || null })) + '" data-find="' + esc(x.find || '') + '" role="search" novalidate><div class="lbin">'
      + (t ? '<button type="button" class="lbadd" data-lbadd aria-haspopup="menu" aria-expanded="false" title="' + esc(adds) + '" aria-label="' + esc(adds) + '">' + icon('plus') + icon('chevron-down') + '</button>' : '<span class="lbadd">' + icon('search') + '</span>')
      + '<input name="q" id="lbq" type="text" value="' + esc(x.find || '') + '" placeholder="' + esc(say) + '" aria-label="' + esc(say) + '" maxlength="' + longest('CharactersInADescription') + '" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="' + (t ? 'done' : 'search') + '"' + (t ? ' role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="lbsug"' : '') + '>'
      + '<span class="lbn" role="status">' + lbCount(x) + '</span><button type="button" class="lbx" data-lbclear aria-label="' + Hx('SayClear', "Clear") + '"' + (x.find ? '' : ' hidden') + '>' + icon('times') + '</button>'
      + (t ? '<button type="submit" class="btn small" hidden>' + Hx('SayAdd', "Add") + '</button>' : '') + '</div>' + (t ? '<ul class="sug" id="lbsug" role="listbox" hidden></ul>' : '') + '<p class="err" role="alert" hidden></p></form><div id="lblist">' + lbList(x) + '</div>';
  }
  const lbCount = x => !x.find || x.found === null || x.found === undefined ? '' : Hx('SayFound1vw0', "{} found", n(x.found));
  // at the end of the lists of a page: the ones with nothing in them, for whoever may add the first
  const lbEmpties = (kind, name, list) => !list || !list.length ? '' : '<button type="button" class="lbmore" data-lbmore="' + esc(JSON.stringify(list.map(e => ({ name: e.name, cover: e.cover, href: lbAt({ kind, name, tab: e.key }) })))) + '" aria-haspopup="menu" aria-expanded="false" title="' + Hx('SayAddToAnotherList', "Add to another list") + '" aria-label="' + Hx('SayAddToAnotherList', "Add to another list") + '">' + icon('plus') + '</button>';

  const lbForm = () => document.querySelector('#main [data-lbar]'), lbOf = form => JSON.parse(form.dataset.x);
  // How many a list holds, and of which types, where that was not counted yet when it was drawn (numbersFill, apps/5736774.page.js). Gives the box of the list; none where words are looked for in it, which has numbers of its own
  function lbNumbers(count, types, only) {
    const box = $('lblist'), form = lbForm(); if (!box || !form || form.dataset.find) return null;
    const x = { ...lbOf(form), count }, had = box.querySelector('.chips'), chips = chipsOf(types, only, count, lbAt(x), x.views); form.dataset.x = JSON.stringify(x);
    if (had) had.outerHTML = chips; else box.insertAdjacentHTML('afterbegin', chips);
    return box;
  }
  // What is typed: null, words to look for; else { t: the type of link whose sign it begins with, typed: the rest }
  function lbMode(form) {
    const x = lbOf(form), v = form.q.value.replace(/^\s+/, ''), m = /^[+\-!?:;.,|=_~^*]?[@#]/.exec(v), t = m && x.takes ? x.takes.types.find(k => k.key === m[0]) : null;
    return t ? { x, t, typed: v.slice(t.key.length).replace(/^\s+/, '') } : null;
  }
  const lbSay = (form, text) => { const p = form.querySelector('.err'); p.textContent = text || ''; p.hidden = !text; };
  function lbShut(form) { const box = form && form.querySelector('.sug'); lb.seq++; lb.items = []; lb.for = null; if (box && !box.hidden) { box.hidden = true; box.innerHTML = ''; form.q.setAttribute('aria-expanded', 'false'); form.q.removeAttribute('aria-activedescendant'); } }
  // The line as it stands: whether it adds, and what its buttons do now
  function lbStands(form) {
    const m = lbMode(form), add = form.querySelector('[type=submit]'); form.classList.toggle('adds', !!m); form.querySelector('[data-lbclear]').hidden = !form.q.value;
    if (add) { add.hidden = !m || !m.typed; form.querySelector('.lbn').hidden = !!m; }
    return m;
  }
  function lbTyped(form) {
    const m = lbStands(form); lbSay(form, ''); clearTimeout(lb.wait);
    if (m) { if (form.dataset.find) lbFind(form, ''); lb.wait = setTimeout(() => lbSuggest(form), m.typed ? 130 : 0); return; }
    lbShut(form); lb.wait = setTimeout(() => lbFind(form, form.q.value.trim()), 220);
  }

  /* ---------- searching ---------- */
  async function lbFind(form, find) {
    if (form.dataset.find === find) return; form.dataset.find = find;
    const x = { ...lbOf(form), find }, mine = ++lbFind.seq, box = $('lblist'); if (!box) return; form.classList.add('busy');
    const r = await ask(lbApi(x) + (x.only ? '&type=' + x.only : '') + '&alone=1' + lbAsks(x.kind, x.name, x.tab, find));
    if (mine !== lbFind.seq || !form.isConnected) return; form.classList.remove('busy');
    if (!r) { form.dataset.find = '\0'; return lbSay(form, Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again")); }
    box.style.minHeight = Math.max(0, innerHeight - box.getBoundingClientRect().top) + 'px';      // (however little is found, the line stays where it is under the eye)
    const u = r.list || r; box.innerHTML = lbList({ ...x, types: u.types, only: x.only, found: u.found, rows: r.list ? linkRows(u) : listOf(u), more: u.more });
    form.querySelector('.lbn').innerHTML = lbCount({ find, found: u.found }); grown = false;
    history.replaceState(history.state, '', location.pathname + location.search + typedTo(find)); watchMore();
  }
  lbFind.seq = 0;

  /* ---------- adding ---------- */
  // What adding this would write, in a sentence: the line it is, and in whose words
  function lbWrites(m, name) {
    const x = m.x, of = (x.kind === 'entity' ? '@' : '#') + x.name, who = m.x.takes.sign + name, says = m.value ? ' ' + m.value : '', L = m.x.takes.by, b = t => '<b>' + esc(t) + '</b>';
    const under = (low, high) => m.value ? Hx('SayGoesUnderWith33kk', "{} goes under {}, with {}", b(low), b(high), '<code>' + esc(m.value) + '</code>') : Hx('SayGoesUnder7tyv', "{} goes under {}", b(low), b(high));
    return L === 'above' ? (m.t.press ? b(who) : under(of, who)) : L === 'under' ? under(who, of) : L === 'home' ? Hx('SayTheHomePageOfOpensOn5x3l', "The home page of {} opens on {}", b(of), b(who))
      : m.t.own ? Hx('SayAddsTo4vj8', "Adds {} to {}", '<code>' + esc(m.t.mark + name + says) + '</code>', b(of)) : Hx('SayAddsTo4vj8', "Adds {} to {}", '<code>' + esc(m.t.mark + x.name + says) + '</code>', b(who));
  }
  const lbTip = text => '<li class="tip" role="presentation">' + text + '</li>', lbOne = (form, k) => { const i = lb.items[k]; return i && i.name.toLowerCase() === ((lbMode(form) || { typed: '' }).typed.split(' ')[0] || '').toLowerCase() ? i : null; };
  function lbDraw(form) {
    const box = form.querySelector('.sug'), m = lbMode(form); if (!m) return lbShut(form);
    const at = m.x.takes.sign === '@', it = lb.items[lb.at], opt = (i, k) => '<li role="option" id="lbs' + k + '" data-lbk="' + k + '" aria-selected="' + (k === lb.at) + '"' + (i.here ? ' class="here"' : '') + '>'
      + (i.fresh ? '<span class="av s sq">' + icon('plus') + '</span><div><b>' + (at ? Hx('SayNewEntity086b', "New {entity}: {}", esc(i.name)) : Hx('SayNewIntent1uob', "New {intent}: {}", esc(i.name))) + '</b>' + (i.as ? '<span>' + esc((at ? '@' : '#') + i.as) + '</span>' : '') + '</div>'
        : (at ? avatar({ cover: i.cover, name: i.title || i.name }, 's') : '<span class="av s sq">#</span>') + '<div><b>' + esc(at ? i.title || i.name : '#' + i.name) + '</b><span>' + esc(at ? '@' + i.name : i.title) + '</span></div>' + (i.here ? '<em>' + icon('check') + Hx('SayHereAlready9dix', "here already") + '</em>' : '')) + '</li>';
    const says = !m.typed ? (at ? (m.x.takes.makes && !m.t.press ? Hx('SayTypeANameToFindAnEntityOrToMakeANewOne6t9x', "Type a name to find {an entity}, or to make a new one.") : Hx('SayTypeANameToFindAnEntity18v7', "Type a name to find {an entity}.")) : m.x.takes.fresh ? Hx('SayWriteWhatTheNewIntentIsAbout4a4l', "Write what the new {intent} is about.") : Hx('SayTypeToFindAnIntentOrToWriteANewOne251d', "Type to find {an intent}, or to write a new one."))
      : !it ? (m.t.mine ? Hx('SayNothingOfYoursIsCalledSoWhatOthersMadeIsPlac0w6d', "Nothing of yours is called so. What others made is placed by {administrators}.") : at ? Hx('SayNobodyByThatName1z9j', "Nobody by that name.") : Hx('SayNoIntentByThatName192g', "No {intent} by that name.")) : it.fresh && m.x.takes.fresh ? '' : lbWrites({ ...m, value: it.fresh ? '' : it.value }, it.fresh ? it.as || '…' : it.name);
    box.innerHTML = lb.items.map(opt).join('') + (says ? lbTip((m.t.name ? '<b>' + esc(m.t.name) + '</b> · ' : '') + says) : ''); box.hidden = false; form.q.setAttribute('aria-expanded', 'true');
    if (it) form.q.setAttribute('aria-activedescendant', 'lbs' + lb.at); else form.q.removeAttribute('aria-activedescendant');
    // as high as there is room for between the head of the page and the foot of the window, or the keyboard of a phone; and a line that is low in the window goes up as far as its names need
    const on = box.querySelector('[aria-selected=true]'), seen = (window.visualViewport || {}).height || innerHeight, head = onPhone() ? 120 : 70; box.style.maxHeight = Math.max(170, Math.min(580, seen - head - form.offsetHeight - 14)) + 'px';
    const over = box.getBoundingClientRect().bottom + 14 - seen, room = form.getBoundingClientRect().top - head;
    if (on) box.scrollTop = Math.max(Math.min(box.scrollTop, on.offsetTop - 4), on.offsetTop + on.offsetHeight + 52 - box.clientHeight);      // (what is picked stands clear of the sentence under the names)
    if (over > 0 && room > 0) window.scrollBy({ top: Math.min(over, room), behavior: 'smooth' });
  }
  async function lbSuggest(form) {
    const m = lbMode(form); if (!m || !form.isConnected) return; const mine = ++lb.seq; if (!m.typed) { lb.items = []; return lbDraw(form); }
    const r = await ask('/api/manage/add?of=' + encodeURIComponent(form.dataset.of) + '&list=' + form.dataset.list + '&type=' + m.t.id + '&q=' + encodeURIComponent(m.typed));
    if (mine !== lb.seq || !form.isConnected) return; if (r && r.error) lbSay(form, r.error);
    lb.items = r && r.items ? [...r.items, ...(r.fresh ? [{ ...r.fresh, fresh: true }] : [])] : []; lb.at = 0; lb.for = m.typed; if (document.activeElement === form.q) lbDraw(form);
  }
  // A name is completed as it is picked; one that stands there whole is added, and so is a new one
  function lbPick(form, k) {
    const i = lb.items[k], m = lbMode(form); if (!i || !m) return;
    if (i.fresh || lbOne(form, k)) return lbAdd(form, i);
    form.q.value = m.t.key + i.name + ' '; form.q.focus(); form.q.setSelectionRange(form.q.value.length, form.q.value.length); lb.items = [{ ...i, value: '' }]; lb.at = 0; lbStands(form); lbDraw(form);
  }
  async function lbAdd(form, i) {
    const m = lbMode(form), btn = form.querySelector('[type=submit]'); if (!m || btn.disabled) return; const x = m.x, value = i.fresh ? '' : m.typed.slice(i.name.length).trim();
    btn.disabled = true; form.classList.add('busy'); lbSay(form, '');
    const r = await post('/api/manage/add', { of: form.dataset.of, list: Number(form.dataset.list), type: m.t.id, ...(i.fresh ? { fresh: m.typed.trim() } : { who: i.name }), value }).catch(() => ({ error: Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again") }));
    btn.disabled = false; form.classList.remove('busy'); if (!r || !r.ok) { lbSay(form, (r && r.error) || Tx('SayThatDidNotWorkTryAgain4st2', "That did not work. Try again")); return form.q.focus(); }
    const name = x.takes.sign + (r.name || i.name), held = (r.held || []).map(h => '@' + h.handle + ': ' + h.why).join('. ');
    lbNew = { of: (x.kind + x.name).toLowerCase(), tab: x.tab.toLowerCase(), link: r.link || (r.id ? String(r.id) : ''), lit: true }; lbHand = m.t.key; lbShut(form);
    toast(held || (i.fresh || r.made ? Tx('SayIsNewAndInTheList44u9', "{} is new, and in the list", name) : Tx('SayIsInTheList5ol1', "{} is in the list", name)));
    const sp = new URLSearchParams(location.search); sp.delete('type'); history.replaceState(history.state, '', location.pathname + ([...sp].length ? '?' + sp : '')); await render();      // (of every type again, so that it is among them)
  }
  // Once the page is drawn: the line has the caret again and the sign it had, so that one can be added after the other (not on a phone, whose keyboard would cover the list), and what was added lights up
  function lbReady() {
    const form = lbForm(); if (!form) return; const hand = onPhone() ? '' : lbHand; lbHand = '';
    if (hand) { form.q.focus({ preventScroll: true }); if (hand !== ' ') { form.q.value = hand; lbStands(form); } }
    if (lbNew && lbNew.lit) { lbNew.lit = false; const row = document.querySelector('#lblist > :not(.chips, .more, .empty)'); if (row) { row.classList.add('lblit'); setTimeout(() => row.classList.remove('lblit'), 2600); } }
  }

  /* ---------- its menu, and what is pressed and typed in it ---------- */
  // the sign goes in front of what was typed already
  function lbKeyed(form, key) { const m = lbMode(form), had = m ? m.typed : form.q.value.trim(); form.q.value = key + had; form.q.focus(); form.q.setSelectionRange(form.q.value.length, form.q.value.length); lbTyped(form); }
  function lbMenu(btn, html, called) {
    closeDd(); const menu = document.createElement('div'); menu.className = 'ddmenu lbmenu'; menu.setAttribute('role', 'menu'); menu.setAttribute('aria-label', called); menu.innerHTML = html; document.body.appendChild(menu);
    const r = btn.getBoundingClientRect(), w = menu.offsetWidth, h = menu.offsetHeight, under = innerHeight - r.bottom - 14 >= Math.min(h, 260) || r.top < innerHeight / 2;
    menu.style.left = Math.max(8, Math.min(r.left, innerWidth - w - 8)) + 'px'; menu.style.maxHeight = Math.max(160, under ? innerHeight - r.bottom - 14 : r.top - 14) + 'px'; menu.style.top = (under ? r.bottom + 6 : Math.max(8, r.top - Math.min(h, r.top - 14) - 6)) + 'px';
    btn.setAttribute('aria-expanded', 'true'); shown = { btn, menu, c: {} }; menu.querySelector('button').focus({ preventScroll: true });
  }
  // (heard on the window, before the dropdowns of the page: a second press on the button of an open menu closes it)
  window.addEventListener('click', e => {
    const at = e.target.closest ? e.target : null, b = at && at.closest('[data-lbadd], [data-lbmore], .lbmenu [data-lbkey], .lbmenu [data-lbgo], [data-lbclear], [data-lbplus], [data-lbk]'); if (!b) return;
    e.preventDefault(); e.stopPropagation(); const form = lbForm();
    if (b.matches('[data-lbadd], [data-lbmore]')) {
      if (shown && shown.btn === b) return closeDd(); if (form) lbShut(form);
      if (b.hasAttribute('data-lbmore')) return lbMenu(b, JSON.parse(b.dataset.lbmore).map(l => '<button type="button" role="menuitem" data-lbgo="' + esc(l.href) + '">' + coverIcon(l.cover, 'circle') + '<span>' + esc(l.name) + '</span></button>').join(''), b.title);
      // the signs of this list; and for whoever may place any entity the whole window of a new one, with its picture and its handle. One sign alone is put in at once
      const x = lbOf(form), whole = x.id && ['above', 'under'].includes(x.takes.by) && given('MayPlaceEntities') && given('MayMakeEntities');
      if (x.takes.types.length === 1 && !whole) return lbKeyed(form, x.takes.types[0].key);
      return lbMenu(b, x.takes.types.map(t => '<button type="button" role="menuitem" data-lbkey="' + esc(t.key) + '">' + lbSign(t) + '<span><b>' + esc(t.name) + '</b>' + (t.about ? '<small>' + esc(t.about) + '</small>' : '') + '</span></button>').join('')
        + (whole ? '<button type="button" role="menuitem" data-newentity data-of="' + x.id + '" data-side="' + x.takes.by + '">' + pic('NewEntity', 'user') + '<span><b>' + esc(W('NewEntity')) + '</b><small>' + Hx('SayInAWindowWithItsPictureAndItsHandle48e1', "In a window, with its picture and its handle") + '</small></span></button>' : ''), b.title);
    }
    if (b.hasAttribute('data-lbgo')) { closeDd(); lbHand = ' '; return go(b.dataset.lbgo, true); }
    if (!form) return;
    if (b.hasAttribute('data-lbk')) return lbPick(form, Number(b.dataset.lbk));
    closeDd(); if (b.hasAttribute('data-lbclear')) { form.q.value = ''; form.q.focus(); return lbTyped(form); }
    const t = lbOf(form).takes; lbKeyed(form, b.dataset.lbkey || (t.types.find(k => k.key === t.sign) || t.types[0]).key);      // (the button of a search that found nothing takes the plain sign, or the first there is)
  }, true);
  document.addEventListener('mousedown', e => { if (e.target.closest && e.target.closest('.lbar .sug, .lbin button')) e.preventDefault(); });      // (the caret stays in the line)
  document.addEventListener('input', e => { const form = e.target.closest && e.target.closest('[data-lbar]'); if (form) lbTyped(form); });
  document.addEventListener('focusin', e => {
    const form = e.target.id === 'lbq' && e.target.closest('[data-lbar]'); if (!form) return; if (lbMode(form) && form.querySelector('.sug').hidden) lbSuggest(form);
    if (onPhone() && form.getBoundingClientRect().top > 200) setTimeout(() => form.isConnected && form.scrollIntoView({ block: 'start', behavior: 'smooth' }), 80);      // (on a phone it goes up, so that what it finds is seen over the keyboard)
  });
  document.addEventListener('focusout', e => { const form = e.target.closest && e.target.closest('[data-lbar]'); if (form && !form.contains(e.relatedTarget)) lbShut(form); });
  document.addEventListener('keydown', e => {
    const form = e.target.id === 'lbq' && e.target.closest('[data-lbar]'); if (!form || e.isComposing) return; const box = form.querySelector('.sug'), open = box && !box.hidden, many = lb.items.length;
    if (e.key === 'Escape' && (open || form.q.value)) { e.preventDefault(); e.stopPropagation(); if (open) return lbShut(form); form.q.value = ''; return lbTyped(form); }
    if (open && many && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) { e.preventDefault(); lb.at = (lb.at + (e.key === 'ArrowDown' ? 1 : many - 1)) % many; return lbDraw(form); }
    if (open && many && e.key === 'Tab' && !e.shiftKey && !lb.items[lb.at].fresh && !lbOne(form, lb.at)) { e.preventDefault(); lbPick(form, lb.at); }
  });
  // Enter, or its button: what is picked. Before the names came back they are waited for, so that nothing is made that is there
  document.addEventListener('submit', async e => {
    const form = e.target.closest && e.target.closest('[data-lbar]'); if (!form) return; e.preventDefault(); const m = lbMode(form);
    if (!m) { clearTimeout(lb.wait); return lbFind(form, form.q.value.trim()); } if (!m.typed) return;
    if (!lb.items.length || (lb.for !== m.typed && !lbOne(form, lb.at))) { clearTimeout(lb.wait); await lbSuggest(form); } if (lb.items[lb.at]) return lbPick(form, lb.at); lbDraw(form);
  });
  holds.push(() => { const form = lbForm(); return !!form && !!lbMode(form) && !!lbMode(form).typed; });      // a name that is being added is not taken away by a page that is drawn again
