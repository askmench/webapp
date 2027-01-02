  // https://mench.com/@14980 Dropdowns
  /* ---------- managing: Mench's dropdowns, the editor, removals ----------
     An entity, an intent or a link carries a dropdown where the reader may change it. The dropdowns and their entries are
     Mench's own (the eight lists under @Dropdowns), each under its entity's name and picture; the page shows the entries
     it can carry out for this reader. An administrator may use them all, a member those they were given (Superpowers), and what is
     their own: their profile, and what they made or wrote. The server decides again when it is asked.
     History, which Mench lists in every one of them and keeps for whoever may read it, opens History on what the
     dropdown is about: every interaction that names that entity or that intent, or the interaction of that link, shown whole. */
  const TOGGLES = new Set(['subscribe', 'mute', 'block', 'reportEntity', 'reportIntent']);      // the entries that are a link of the member's own: on, or off
  const MANY = ['MayChangeEntities', 'MayPlaceEntities', 'MayRemoveEntities', 'MayChangeIntents', 'MayRemoveIntents'];      // what the Mass Editor does to many at once: whoever may do one of them has it, and the server asks for each
  const mayDo = (does, c) => does === 'copyHandle' ? !!c.entity : does === 'copyHashtag' ? !!c.intent : does === 'skillFile' ? !!c.intent && !!c.skill : does.startsWith('walk:') ? !!c.intent && !!c.walk : !!ME && (      // (walk: Slide and Discover, on an intent that a walk starts at; skillFile: a skill, for any AI agent elsewhere)
    does === 'inviteLink' || does === 'downloadData' || does === 'leaveEverywhere' ? !!c.entity && !!c.own && !!c.page :      // on a member's own profile: their invite link, their data, and signing out, on every device of theirs
    does === 'verifyWebsite' ? !!c.entity && !!c.own && !!c.page && given('MayVerifyWebsites') :      // ...and proving that a website is theirs, for whoever may
    does === 'sortFollowers' ? !!c.entity && !!c.sortable                            // the server says so on the profile: 2 to 34 follow it, and this member may
    : does === 'massEditor' ? MANY.some(given) && (!!c.entity || !!c.intent) && !!c.page        // on the page of an entity or an intent, whose lists can then be picked from
    : 
    does === 'editEntity' ? !!c.entity && (given('MayChangeEntities') || !!c.own || !!c.runs || !!c.made) && !(c.own && c.page)       // on a member's own profile the Edit Profile button does this, so the dropdown leaves it out; `runs`: a space or a site they run; `made`: they made it, which the server checks again
    : does === 'duplicate' ? (c.intent ? given('MayChangeIntents') || !!c.mine || !!c.runs : !!c.entity && given('MayPlaceEntities'))        // a copy to change before it is saved: of an intent, whoever may read its source; of an entity, whoever may place one where the other stands
    : does === 'removeEntity' ? !!c.entity && !c.own && (given('MayRemoveEntities') || !!c.made)      // whoever was given it; or whoever made it (a photo they sent), which the server checks again
    : does === 'editIntent' || does === 'removeIntent' || does === 'treeMap' ? !!c.intent && (given(does === 'removeIntent' ? 'MayRemoveIntents' : 'MayChangeIntents') || !!c.mine || (does === 'editIntent' && !!c.runs))      // (runs: it names its reader as its admin, or is a task of a space they run)
    : does === 'unlink' ? !!c.link && (c.between ? given('MayPlaceEntities') || !!c.ours : given('MayRemoveIntents') && !!c.view)      // (ours: between two entities that are theirs)
    : does === 'history' ? given('MayReadHistory') && (!!c.link || !!c.intent || !!c.entity)
    : does === 'loginAs' ? !!c.entity && !c.own && given('MayLogInAs') && !ME.viaKey           // Login As: on another entity (the server asks again)
    : does === 'linkValues' ? !!c.entity && !!c.lv && !!c.page && !ME.viaKey             // Mass Edit Links: the server says so on the entity's page (this member may take that key action, and change the entity and an intent that references it)
    : does === 'erase' ? !!c.entity && !!c.page && (!!c.own || !!c.erases) && !ME.viaKey      // Erase: a member themselves, and a person somebody who may erases (the server asks again)
    : does === 'mergeEntities' ? !!c.entity && !!c.page && !c.own && given('MayMergeEntities') && !ME.viaKey  // Merge: on another entity's page (the server asks again)
    : does === 'addContext' ? !!c.intent && !!ME && !ME.viaKey                             // Add to My Context: any member signed in on the site, on an intent they can open (the server asks again)
    : does === 'aiSources' ? !!c.intent && !!c.told && !ME.viaKey                        // What It Was Told: on an answer an AI wrote for this reader (the server says which, and asks again)
    : does === 'toList' ? !!c.intent && !!c.mine && given('MaySendToLists')             // Send to a List: whoever wrote the intent and was given that (the server asks again)
    : does === 'keepDecided' || does === 'keepOpen' || does === 'keepSkill' ? !!c.intent && (ME.places || 0) > (does === 'keepDecided' ? 1 : 0) && !ME.viaKey      // Mark as Decided: whoever runs a project; as Still Open, and Keep as a Skill: whoever is in one (apps/7880042.js, apps/7704290.keep.js; the server asks again)
    : does === 'aiEdit' ? !!c.intent && !!ME.aiApps && !ME.viaKey                       // AI Edit: a member who connected an AI app, on any intent they can open (the server asks again)
    : does === 'checkAnswer' ? !!c.intent && !!c.told && !!ME.aiApps && !ME.viaKey      // Check This Answer: on an answer an AI model wrote for this reader (the server asks again)
    : does === 'versions' ? !!c.intent && !!c.mine && !!c.edited && !ME.viaKey           // Versions: whoever wrote it, on an intent that was changed since
    : does === 'articleBegin' ? !!c.entity && !c.own && !c.human      // Its Article: about anything but a person (apps/44348.articles.js)
    : does === 'asItWas' ? !ME.viaKey && (c.intent ? !!c.mine || given('MayReadHistory') : !!c.entity && (!!c.past || !!c.own || !!c.made || !!c.runs || given('MayReadHistory')))      // As It Was: whoever may change it, and of what everybody knows any member (the server says so on its page, and decides again; apps/12759919.js)
    : does === 'linkMap' ? !!(c.intent || c.entity)      // Link Map: whoever may open it sees around it what its page lists to them (apps/11716750.js)
    : does === 'askPage' ? (!!c.intent || (!!c.entity && !c.own)) && !ME.viaKey      // Ask This Page: of whatever somebody can open, answered by an AI model of theirs (apps/7723776.page.ask.js)
    : does === 'propose' ? !ME.viaKey && (c.intent ? !c.mine && !c.runs && !given('MayChangeIntents') : !!c.entity && !!c.page && !c.own && !c.runs && !c.made && !given('MayChangeEntities'))      // Propose a Change: whoever reads an intent or an entity and may not change it (the server asks again)
    : does === 'pageMenu' ? (!!c.entity || !!c.intent) && !!c.page && !!c.cm && !ME.viaKey      // Customize Menu: on the page of an entity or an intent, for whoever may say which lists it shows (the server says who, and asks again)
    : does === 'pin' || does === 'unpin' ? (!!c.intent || !!c.entity) && !c.own && !ME.viaKey && pinCan(c) === does      // Pin to Left Menu, or out of it: whoever may change their own, on any intent and any entity but themselves, whose profile is in the menu anyway (page/leftmenupins.js; the server asks again)
    : does === 'reportIntent' ? !!c.intent && !c.mine : does === 'reportEntity' ? !!c.entity && !c.own
    : does === 'subscribe' || does === 'mute' || does === 'block' ? !!c.entity && !c.own && !!c.rel : false);
  const itemsOf = (kind, c) => { const m = (LEGEND.menus || {})[kind]; return !m ? [] : m.items.filter(i => mayDo(i.does, c)).map(i => TOGGLES.has(i.does) ? { ...i, on: !!(c.rel && c.rel[i.does]) } : i); };
  const doEntry = does => Object.values(LEGEND.menus || {}).flatMap(m => m.items || []).find(x => x.does === does) || { name: '', cover: '' }, doName = does => doEntry(does).name;      // an entry as Mench has it, whichever dropdown it stands in
  const dd = (kind, c) => {
    const m = (LEGEND.menus || {})[kind];
    if (!m || !itemsOf(kind, c).length) return '';
    return '<span class="dd"><button type="button" class="dots" data-dd="' + esc(JSON.stringify({ k: kind, ...c })) + '" aria-haspopup="menu" aria-expanded="false" aria-label="' + esc(m.name) + '" title="' + esc(m.name) + '">' + coverIcon(m.cover, 'ellipsis-h') + '</button></span>';
  };
  const entryOf = (kind, does) => (((LEGEND.menus || {})[kind] || { items: [] }).items.find(i => i.does === does)) || { name: '', cover: '' };
  let shown = null;                                         // the dropdown on screen: its button, its menu, what it acts on
  function closeDd(back) { if (!shown) return; shown.menu.remove(); shown.btn.setAttribute('aria-expanded', 'false'); if (back && shown.btn.isConnected) shown.btn.focus(); shown = null; }
  function openDd(btn) {
    const c = JSON.parse(btn.dataset.dd), m = (LEGEND.menus || {})[c.k];
    closeDd();
    if (!m) return;
    const menu = document.createElement('div');
    menu.className = 'ddmenu'; menu.setAttribute('role', 'menu'); menu.setAttribute('aria-label', m.name);
    menu.innerHTML = itemsOf(c.k, c).map(i => '<button type="button" role="menuitem' + (i.on === undefined ? '' : 'checkbox" aria-checked="' + i.on) + '" data-do="' + i.does + '"' + (/^remove/.test(i.does) || i.does === 'erase' ? ' class="bad"' : '') + '>'
      + (i.on ? icon('check') : coverIcon(i.cover, 'circle')) + '<span>' + esc(i.name) + '</span></button>').join('');
    document.body.appendChild(menu);
    const r = btn.getBoundingClientRect(), w = menu.offsetWidth, h = menu.offsetHeight;
    menu.style.left = Math.max(8, Math.min(r.right - w, innerWidth - w - 8)) + 'px';
    menu.style.top = (r.bottom + h + 8 > innerHeight && r.top - h - 6 > 0 ? r.top - h - 6 : r.bottom + 6) + 'px';
    btn.setAttribute('aria-expanded', 'true');
    shown = { btn, menu, c };
    for (const b of menu.querySelectorAll('[data-do]')) if (OPENS[b.dataset.do]) bring(OPENS[b.dataset.do], true).catch(() => { /* it is asked for again by the press */ });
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

  // The windows of this dialog that are apps of their own, by what each saves: the entity editor and a new entity (the intent
  // editor and a new intent are the writing window's, see composer). dlgApp: a window that belongs to a page's app (a
  // listing, a booking, a person, a rating) says so when it opens, so it is that app's wherever it was opened from.
  const DLG_APPS = { entity: 'EntityEditor', newentity: 'NewEntity' };
  const dlgApp = born => { const d = $('dlg'); if (!d || !d.open) return; const was = String(d.dataset.app || appPage || '').toLowerCase(); d.dataset.app = born;
    if (was !== born.toLowerCase()) appLoaded(born); };      // opened over another app's page (a listing from Search), it is its own app loaded: a view of it. On its own page, or drawn again, it is not
  // One dialog for the editor and for every confirmation. Its title is the entry that opened it, as Mench names it.
  function dialog(title, cover, body, data) {
    let d = $('dlg');
    if (!d) {
      d = document.createElement('dialog'); d.id = 'dlg'; d.className = 'dlg'; document.body.appendChild(d);
      d.addEventListener('close', () => { if (d.open) return; d.innerHTML = ''; delete d.dataset.app; });      // (a browser says it with the next picture it draws: where the next window is open by then, it is that one's words that stand in it)
      // A window with something to fill in (a new entity, the entity editor) is closed by its own buttons, not by a press beside it,
      // and asks first when something in it was changed. A window that only shows closes as before.
      const fills = () => !!d.querySelector('input:not([type=hidden]):not([type=checkbox][data-close]), textarea, select');
      const leave = async () => { if (d.dataset.dirty === '1' && !(await sure(Tx('SayCloseWithoutSaving2yf9', "Close without saving?"), Tx('SayClose', "Close"), Tx('SayWhatYouChangedHereIsNotSaved0t2n', "What you changed here is not saved.")))) return; d.dataset.dirty = ''; d.close(); };
      d.addEventListener('input', e => { if (e.isTrusted) d.dataset.dirty = '1'; });
      d.addEventListener('change', e => { if (e.isTrusted) d.dataset.dirty = '1'; });
      d.addEventListener('submit', () => { d.dataset.dirty = ''; }, true);
      d.addEventListener('cancel', e => { if (e.target !== d) return; if (fills()) { e.preventDefault(); leave(); } });
      d.addEventListener('click', e => { if (e.target.closest('[data-close]')) { e.preventDefault(); return fills() ? leave() : d.close(); } if (e.target === d && !fills()) d.close(); });
    }
    d.dataset.dirty = '';
    // A window that is an app (the entity editor, a new entity) says which, so what is written in it is written through it
    // (appNow); a window of a page's own app keeps the app it was opened as while it is drawn again (dlgApp).
    const app = DLG_APPS[(data || {}).save] || (d.open ? d.dataset.app : '') || '', arrives = !!DLG_APPS[(data || {}).save] && !(d.open && d.dataset.app === app);
    if (app) d.dataset.app = app; else delete d.dataset.app;
    d.innerHTML = '<form novalidate ' + Object.entries(data || {}).map(([k, v]) => 'data-' + k + '="' + esc(v) + '"').join(' ') + '><h2>' + cover + '<span>' + esc(title) + '</span></h2>' + body + '</form>';
    if (!d.open) d.showModal();
    if (arrives) appLoaded(app);
    const first = d.querySelector('[autofocus], input:not([type=hidden]):not([readonly]):not([disabled]), textarea, button[type=submit]');
    if (first) { first.focus(); if (first.hasAttribute('tabindex')) d.scrollTop = 0; }      // (a part of the window that only holds what is filled in is not what it is scrolled to)
    return d;
  }
  const fl = (id, label, input, hint, need) => '<label class="fl" for="' + id + '"' + (need ? ' data-need' : '') + '><span>' + esc(label) + '</span>' + input + (hint ? '<small>' + hint + '</small>' : '') + '</label>';
  const dlgEnd = (button, bad, plain) => '<p class="err" role="alert" hidden></p><div class="dlgbtns"><button type="button" class="btn line" data-close>' + (button ? Hx('SayCancel', "Cancel") : esc(W('Back'))) + '</button>'
    + (button ? '<button type="submit" class="btn' + (bad ? ' bad' : '') + '">' + (plain || '') + esc(button) + '</button>' : '') + '</div>';
  const sayIn = (form, text) => {
    const on = wayOn(text), d = form.closest('dialog'); if (on && refusal.waits) { if (d) { d.dataset.dirty = ''; d.close(); } return toast(text); }      // (what waits for a yes was sent, and the window is done)
    const p = form.querySelector('.err'); if (!p) return; p.textContent = text; p.hidden = !text; if (!on) return;      // (what was refused for lack of a superpower leads to asking for it)
    const b = document.createElement('button'); b.className = 'linkbtn'; b.type = 'button'; b.textContent = on[1]; b.addEventListener('click', on[0]); p.append('. ', b);
  };

  // Proving a website: name the domain, get the record to add, press Check
