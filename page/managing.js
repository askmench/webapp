  /* ---------- managing: the ledger's dropdowns, the editor, removals ----------
     A user, a post or a link carries a dropdown where the reader may change it. The dropdowns and their entries are the
     ledger's own (the eight lists under @Dropdowns), each under its user's name and picture; the page shows the entries
     it can carry out for this reader. An administrator may use them all, a member edits their own profile, an author
     edits and removes their own post. The server decides again when it is asked.
     History, which the ledger lists in every one of them and keeps for administrators, opens the ledger page on what the
     dropdown is about: every chain that names that user or that post, or the chain of that link, shown whole. */
  const EXTRA = { post: ['reportPost', 'massEditor'], postLink: ['reportPost'], postUser: ['reportPost'], user: ['subscribe', 'mute', 'block', 'reportUser', 'sortFollowers', 'massEditor'], userLink: ['reportUser'] };      // not in the ledger's dropdown lists; each is a type of link the ledger has
  const EXTRA_WORD = { reportPost: 'ReportPost', reportUser: 'ReportUser', subscribe: Tx('SaySubscribe', "Subscribe"), mute: Tx('SayMute', "Mute"), block: 'Block' };
  const SAYS = { sortFollowers: Tx('SaySortFollowers', "Sort followers"), massEditor: Tx('SayMassEditor', "Mass editor") };      // entries of the code's own, with no user on the ledger
  const LACKS = { loginAs: 'user-secret', verifyWebsite: 'check', inviteLink: 'user', downloadData: 'chevron-down', copyHandle: 'copy', copyHashtag: 'copy', sortFollowers: 'list-ul', massEditor: 'check', linkValues: 'feather', mergeUsers: 'user', reportPost: 'eye', reportUser: 'eye', subscribe: 'bell', mute: 'times', block: 'lock', treeMap: 'list-ul', aiEdit: 'feather', aiSources: 'list-ul', addContext: 'plus', duplicate: 'plus', editUser: 'feather', editPost: 'feather', unlink: 'link', removeUser: 'times', removePost: 'times', history: 'redo' };      // the picture to fall back on
  const mayDo = (does, c) => does === 'copyHandle' ? !!c.user : does === 'copyHashtag' ? !!c.post : !!ME && (
    does === 'inviteLink' || does === 'downloadData' || does === 'verifyWebsite' ? !!c.user && !!c.own && !!c.page :      // on a member's own profile: their invite link, and their data

    does === 'sortFollowers' ? !!c.user && !!c.sortable                            // the server says so on the profile: 2 to 34 follow it, and this member may
    : does === 'massEditor' ? !!ME.admin && (!!c.user || !!c.post) && !!c.page        // on the page of a user or a post, whose lists can then be picked from
    : 
    does === 'editUser' ? !!c.user && (!!ME.admin || !!c.own) && !(c.own && c.page)       // on a member's own profile the Edit Profile button does this, so the dropdown leaves it out
    : does === 'duplicate' ? (c.post ? !!ME.admin || !!c.mine : !!c.user && !!ME.admin)        // a copy to change before it is saved: of a post, whoever may read its source; of a user, whoever may make one
    : does === 'removeUser' ? !!c.user && !c.own && (!!ME.admin || !!c.made)      // an administrator; or whoever made it (a photo they sent), which the server checks again
    : does === 'editPost' || does === 'removePost' || does === 'treeMap' ? !!c.post && (!!ME.admin || !!c.mine)
    : does === 'unlink' ? !!c.link && !!ME.admin && (!!c.between || !!c.view)
    : does === 'history' ? !!ME.admin && (!!c.link || !!c.post || !!c.user)
    : does === 'loginAs' ? !!c.user && !c.own && !!ME.ideation && !ME.viaKey           // Login As: a holder of the superpower of Ideation, on another user (the server asks again)
    : does === 'linkValues' ? !!c.user && !!c.lv && !!c.page && !ME.viaKey             // Mass Edit Links: the server says so on the user's page (it may change the user and a post that references it)
    : does === 'mergeUsers' ? !!c.user && !!c.page && !c.own && !!ME.ideation && !ME.viaKey  // Merge: a holder of the superpower of Ideation, on another user's page (the server asks again; Shervin, 18 December 2026)
    : does === 'addContext' ? !!c.post && !!ME && !ME.viaKey                             // Add to My Context: any member signed in on the site, on a post they can open (the server asks again)
    : does === 'aiSources' ? !!c.post && !!c.told && !ME.viaKey                        // Sources: on an answer an AI wrote for this reader (the server says which, and asks again)
    : does === 'aiEdit' ? !!c.post && !!ME.aiApps && !ME.viaKey                       // AI Edit: a member who connected an AI app, on any post they can open (the server asks again)
    : does === 'reportPost' ? !!c.post && !c.mine : does === 'reportUser' ? !!c.user && !c.own
    : does === 'subscribe' || does === 'mute' || does === 'block' ? !!c.user && !c.own && !!c.rel : false);
  const itemsOf = (kind, c) => { const m = (LEDGER.menus || {})[kind]; if (!m) return [];
    return [...m.items, ...(EXTRA[kind] || []).map(does => ({ does, name: SAYS[does] || W(EXTRA_WORD[does]), cover: '', on: SAYS[does] ? undefined : !!(c.rel && c.rel[does]) }))].filter(i => mayDo(i.does, c)); };
  const dd = (kind, c) => {
    const m = (LEDGER.menus || {})[kind];
    if (!m || !itemsOf(kind, c).length) return '';
    return '<span class="dd"><button type="button" class="dots" data-dd="' + esc(JSON.stringify({ k: kind, ...c })) + '" aria-haspopup="menu" aria-expanded="false" aria-label="' + esc(m.name) + '" title="' + esc(m.name) + '">' + coverIcon(m.cover, 'ellipsis-h') + '</button></span>';
  };
  const entryOf = (kind, does) => (((LEDGER.menus || {})[kind] || { items: [] }).items.find(i => i.does === does)) || { name: '', cover: '' };
  let shown = null;                                         // the dropdown on screen: its button, its menu, what it acts on
  function closeDd(back) { if (!shown) return; shown.menu.remove(); shown.btn.setAttribute('aria-expanded', 'false'); if (back && shown.btn.isConnected) shown.btn.focus(); shown = null; }
  function openDd(btn) {
    const c = JSON.parse(btn.dataset.dd), m = (LEDGER.menus || {})[c.k];
    closeDd();
    if (!m) return;
    const menu = document.createElement('div');
    menu.className = 'ddmenu'; menu.setAttribute('role', 'menu'); menu.setAttribute('aria-label', m.name);
    menu.innerHTML = itemsOf(c.k, c).map(i => '<button type="button" role="menuitem' + (i.on === undefined ? '' : 'checkbox" aria-checked="' + i.on) + '" data-do="' + i.does + '"' + (/^remove/.test(i.does) ? ' class="bad"' : '') + '>'
      + (i.on ? icon('check') : coverIcon(i.cover, LACKS[i.does])) + '<span>' + esc(i.name) + '</span></button>').join('');
    document.body.appendChild(menu);
    const r = btn.getBoundingClientRect(), w = menu.offsetWidth, h = menu.offsetHeight;
    menu.style.left = Math.max(8, Math.min(r.right - w, innerWidth - w - 8)) + 'px';
    menu.style.top = (r.bottom + h + 8 > innerHeight && r.top - h - 6 > 0 ? r.top - h - 6 : r.bottom + 6) + 'px';
    btn.setAttribute('aria-expanded', 'true');
    shown = { btn, menu, c };
    menu.querySelector('button').focus({ preventScroll: true });
  }
  // The dropdown is heard before anything else, so a press on it never opens the card or the row it sits on.
  document.addEventListener('click', e => {
    const btn = e.target.closest('[data-dd]'), item = e.target.closest('.ddmenu [data-do]');
    if (btn) { e.preventDefault(); e.stopPropagation(); return shown && shown.btn === btn ? closeDd() : openDd(btn); }
    if (item && shown) { e.preventDefault(); e.stopPropagation(); const c = shown.c; closeDd(); return act(item.dataset.do, c); }
    closeDd();
  }, true);
  document.addEventListener('keydown', e => {
    if (!shown) return;
    if (e.key === 'Escape') { e.preventDefault(); return closeDd(true); }
    if (e.key === 'Tab') return closeDd();
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    e.preventDefault(); e.stopPropagation();
    const all = [...shown.menu.querySelectorAll('button')], at = all.indexOf(document.activeElement);
    all[(at + (e.key === 'ArrowDown' ? 1 : all.length - 1)) % all.length].focus();
  }, true);
  window.addEventListener('scroll', () => closeDd(), { passive: true });
  window.addEventListener('resize', () => closeDd());

  // The windows of this dialog that are apps of their own, by what each saves: the user editor and a new user (the post
  // editor and a new post are the writing window's, see composer). dlgApp: a window that belongs to a page's app (a
  // listing, a booking, a person, a rating) says so when it opens, so it is that app's wherever it was opened from.
  const DLG_APPS = { user: 'SourceEditor', newuser: 'NewSource' };
  const dlgApp = born => { const d = $('dlg'); if (!d || !d.open) return; const was = String(d.dataset.app || appPage || '').toLowerCase(); d.dataset.app = born;
    if (was !== born.toLowerCase()) appLoaded(born); };      // opened over another app's page (a listing from Search), it is its own app loaded: a view of it. On its own page, or drawn again, it is not
  // One dialog for the editor and for every confirmation. Its title is the entry that opened it, as the ledger names it.
  function dialog(title, cover, body, data) {
    let d = $('dlg');
    if (!d) {
      d = document.createElement('dialog'); d.id = 'dlg'; d.className = 'dlg'; document.body.appendChild(d);
      d.addEventListener('close', () => { d.innerHTML = ''; delete d.dataset.app; });
      // A window with something to fill in (a new user, the user editor) is closed by its own buttons, not by a press
      // beside it, and asks first when something in it was changed (Shervin, 9 December). A window that only shows closes as before.
      const fills = () => !!d.querySelector('input:not([type=hidden]):not([type=checkbox][data-close]), textarea, select');
      const leave = async () => { if (d.dataset.dirty === '1' && !(await sure(Tx('SayCloseWithoutSaving2yf9', "Close without saving?"), Tx('SayClose', "Close"), Tx('SayWhatYouChangedHereIsNotSaved0t2n', "What you changed here is not saved.")))) return; d.dataset.dirty = ''; d.close(); };
      d.addEventListener('input', e => { if (e.isTrusted) d.dataset.dirty = '1'; });
      d.addEventListener('change', e => { if (e.isTrusted) d.dataset.dirty = '1'; });
      d.addEventListener('submit', () => { d.dataset.dirty = ''; }, true);
      d.addEventListener('cancel', e => { if (e.target !== d) return; if (fills()) { e.preventDefault(); leave(); } });
      d.addEventListener('click', e => { if (e.target.closest('[data-close]')) { e.preventDefault(); return fills() ? leave() : d.close(); } if (e.target === d && !fills()) d.close(); });
    }
    d.dataset.dirty = '';
    // A window that is an app (the user editor, a new user) says which, so what is written in it is written through it
    // (appNow); a window of a page's own app keeps the app it was opened as while it is drawn again (dlgApp).
    const app = DLG_APPS[(data || {}).save] || (d.open ? d.dataset.app : '') || '', arrives = !!DLG_APPS[(data || {}).save] && !(d.open && d.dataset.app === app);
    if (app) d.dataset.app = app; else delete d.dataset.app;
    d.innerHTML = '<form novalidate ' + Object.entries(data || {}).map(([k, v]) => 'data-' + k + '="' + esc(v) + '"').join(' ') + '><h2>' + cover + '<span>' + esc(title) + '</span></h2>' + body + '</form>';
    if (!d.open) d.showModal();
    if (arrives) appLoaded(app);
    const first = d.querySelector('[autofocus], input:not([type=hidden]):not([readonly]):not([disabled]), textarea, button[type=submit]');
    if (first) first.focus();
    return d;
  }
  const fl = (id, label, input, hint) => '<label class="fl" for="' + id + '"><span>' + esc(label) + '</span>' + input + (hint ? '<small>' + hint + '</small>' : '') + '</label>';
  const dlgEnd = (button, bad, plain) => '<p class="err" role="alert" hidden></p><div class="dlgbtns"><button type="button" class="btn line" data-close>' + esc(button ? W('CancelEditing') : W('Back')) + '</button>'
    + (button ? '<button type="submit" class="btn' + (bad ? ' bad' : '') + '">' + (plain || '') + esc(button) + '</button>' : '') + '</div>';
  const sayIn = (form, text) => { const p = form.querySelector('.err'); if (p) { p.textContent = text; p.hidden = !text; } };

  // Proving a website (Shervin, 8 December): name the domain, get the record to add, press Check
