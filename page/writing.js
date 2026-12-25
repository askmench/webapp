  /* ---------- writing an intent ---------- */
  const BLANK = () => ({ text: '', hashtag: '', edit: null, tag: '', poll: null });
  let draft = BLANK();                                      // kept while you move around the site, so a half-written intent is not lost
  const TRIGGER = /(^|[\s(\[{"'])([+\-!?:;.,|=_~^*]?)([@#])([A-Za-z0-9._]{0,40})$/;
  const sg = { open: false, items: [], at: 0, from: 0, seq: 0, timer: 0 };
  const grow = ta => { ta.style.height = 'auto'; ta.style.height = Math.max(120, ta.scrollHeight + 2) + 'px'; };
  const trigger = ta => { if (ta.selectionStart !== ta.selectionEnd) return null; const upto = ta.value.slice(0, ta.selectionStart), m = TRIGGER.exec(upto); return m ? { sign: m[3], q: m[4], from: upto.length - m[4].length } : null; };
  function closeSug() { sg.open = false; sg.items = []; sg.seq++; const box = $('sug'); if (box) { box.hidden = true; box.innerHTML = ''; } }
  const tip = text => '<li class="tip">' + text + '</li>';
  async function suggest(ta) {
    const t = trigger(ta), box = $('sug');
    if (!box) return;
    if (!t) return closeSug();
    sg.from = t.from;
    if (!t.q) { sg.items = []; sg.open = true; sg.seq++; box.innerHTML = tip(t.sign === '@' ? Tx('SayTypeANameToFindAnEntity18v7', "Type a name to find {an entity}.") : Tx('SayTypeToFindAnIntentAHashtagNobodyHasYetStarts0c7s', "Type to find {an intent}. {A hashtag} nobody has yet starts a new {intent}.")); box.hidden = false; return; }
    const mine = ++sg.seq;
    let items = []; try { items = await get('/api/suggest?sign=' + encodeURIComponent(t.sign) + '&q=' + encodeURIComponent(t.q)) || []; } catch (e) { /* no suggestions this time */ }
    const now = $('ta') && trigger($('ta'));
    if (mine !== sg.seq || !now || now.q !== t.q || now.sign !== t.sign) return;      // a newer keystroke has taken over
    sg.items = items; sg.at = 0; sg.open = true;
    const free = t.sign === '#' && /^[A-Za-z0-9]+$/.test(t.q) && /[A-Za-z]/.test(t.q) && !items.some(i => i.name.toLowerCase() === t.q.toLowerCase());
    box.innerHTML = items.map((i, k) => '<li role="option" id="sug' + k + '" data-k="' + k + '"' + (k === 0 ? ' aria-selected="true"' : '') + '>'
        + (i.sign === '@' ? avatar({ cover: i.cover, name: i.title || i.name }, 's') : '<span class="av s sq">#</span>')
        + '<div><b>' + esc(i.sign === '@' ? i.title || i.name : '#' + i.name) + '</b><span>' + esc(i.sign === '@' ? '@' + i.name : i.title) + '</span></div></li>').join('')
      + (free ? tip(Hx('SayIsFreePublishingStartsItAsANewIntent3im0', "{} is free. Publishing starts it as a new {intent}.", '<b>#' + esc(t.q) + '</b>')) : '')
      + (!items.length && !free ? tip(t.sign === '@' ? Tx('SayNobodyByThatNameItWillStayAsPlainText2z89', "Nobody by that name. It will stay as plain text.") : Tx('SayNoIntentByThatName192g', "No {intent} by that name.")) : '');
    box.hidden = false;
  }
  const suggestSoon = ta => { clearTimeout(sg.timer); sg.timer = setTimeout(() => suggest(ta), 110); };
  function pick(k) {
    const ta = $('ta'), i = sg.items[k];
    if (!ta || !i) return;
    ta.setRangeText(i.name + ' ', sg.from, ta.selectionStart, 'end');
    draft.text = ta.value; closeSug(); grow(ta); planSoon(); ta.focus();
  }
  function insert(mark) {                                   // put @, # or a prefixed reference where the caret is, then offer names
    const ta = $('ta'); if (!ta) return;
    const at = ta.selectionStart, lead = at && !/[\s(\[{"']$/.test(ta.value.slice(0, at)) ? ' ' : '';
    ta.setRangeText(lead + mark, at, ta.selectionEnd, 'end');
    draft.text = ta.value; ta.focus(); grow(ta); suggest(ta);
  }
  // What publishing would write: every reference the server recognised, with the type of link it becomes.
  let planTimer = 0, planSeq = 0;
  const planSoon = () => { clearTimeout(planTimer); planTimer = setTimeout(plan, 350); };
  async function plan() {
    const box = $('plan'), ta = $('ta');
    if (!box || !ta) return;
    const c = $('count'); if (c) c.textContent = ta.value.length > 15000 ? n(ta.value.length) + ' / 20,000' : '';
    if (!ta.value.trim()) { planSeq++; setsHold(); box.innerHTML = ''; spvEnd(); spvButton(); setsSync(); upPreview([]); $('tag').placeholder = Tx('SayChosenFromYourFirstLine0o38', "chosen from your first line"); lockSeen = []; lockSync(''); return; }
    const mine = ++planSeq;
    let r; try { r = await post('/api/preview', { text: fullText(ta.value), edit: draft.edit }); } catch (e) { return; }
    if (mine !== planSeq || !$('plan')) return;
    if (!r.ok) { setsHold(); box.innerHTML = '<p class="warn">' + esc(r.error || Tx('SayThePreviewDidNotLoad', "The preview did not load")) + '</p>'; return; }
    $('tag').placeholder = r.hashtag || Tx('SayChosenFromYourFirstLine0o38', "chosen from your first line");
    lockSeen = r.refs.filter(x => x.limit).map(x => ({ mark: x.prefix + x.sign + x.name, type: x.type, name: x.sign === '@' ? x.title || x.name : '' })); lockSync(ta.value);
    upPreview(r.refs);
    const made = new Set(r.refs.filter(x => x.creates).map(x => x.name.toLowerCase())).size, links = r.refs.length;
    const added = r.refs.filter(x => x.state === 'new').length, gone = r.removes.length, lk = k => '<b>' + (k === 1 ? Hx('Say1Link0ilm', "1 {link}") : Hx('SayLinks0a8w', "{} {links}", k)) + '</b>', nw = k => '<b>' + (k === 1 ? Hx('Say1New0w0l', "1 new") : Hx('SayNew704c', "{} new", k)) + '</b>';
    const line = r.editing ? (added && gone ? Hx('SaySavingWritesANewVersionOfTheIntentAddsAndRem8jdd', "Saving writes a new {version} of the {intent}, adds {} and removes {}.", lk(added), lk(gone)) : added ? Hx('SaySavingWritesANewVersionOfTheIntentAndAdds5x76', "Saving writes a new {version} of the {intent} and adds {}.", lk(added))
        : gone ? Hx('SaySavingWritesANewVersionOfTheIntentAndRemoves4z9v', "Saving writes a new {version} of the {intent} and removes {}.", lk(gone)) : Hx('SaySavingWritesANewVersionOfTheIntentAndLeavesI3pne', "Saving writes a new {version} of the {intent} and leaves its {} as they are.", lk(links)))
      : links && made ? Mx('SayPublishingWrites1IntentAndToTheLedgerAndStar8qlb', "Publishing writes <b>1 {intent}</b> and {} to the {ledger}, and starts {}.", lk(links), nw(made)) : links ? Mx('SayPublishingWrites1IntentAndToTheLedger2spz', "Publishing writes <b>1 {intent}</b> and {} to the {ledger}.", lk(links)) : made ? Mx('SayPublishingWrites1IntentToTheLedgerAndStarts35zl', "Publishing writes <b>1 {intent}</b> to the {ledger}, and starts {}.", nw(made)) : Mx('SayPublishingWrites1IntentToTheLedger9vgm', "Publishing writes <b>1 {intent}</b> to the {ledger}.");
    const item = (x, gone) => '<li' + (gone ? ' class="gone"' : x.sign === '@' && !x.creates ? ' data-ref="' + esc(String(x.name).toLowerCase()) + '"' : '') + '><code class="mk">' + esc(x.prefix + x.sign) + '</code><div>'
      + (x.creates || gone ? '<b>' + esc(x.sign + x.name) + '</b>' : '<a href="/' + (x.sign === '@' ? '@' : '') + esc(x.name) + '" target="_blank" rel="noopener"><b>' + esc(x.sign + x.name) + '</b></a>') + ' <span class="dim">' + esc(x.type) + '</span>'
      + (gone ? '<em class="out">' + Hx('SayRemoved99zp', "removed") + '</em>' : x.creates ? '<em>' + Hx('SayNew5y6m', "new") + '</em>' : x.state === 'new' ? '<em>' + Hx('SayNewLink5kxp', "new {link}") + '</em>' : '')
      + (x.value ? '<br><span class="val">' + esc(x.value) + '</span>' : x.title && x.title !== x.name ? '<br><span class="dim">' + esc(x.title) + '</span>' : '') + '</div>'
      + (x.id ? '<code class="dim" title="' + Hx('SayHowTheLedgerStoresIt', "How the {ledger} stores it") + '">' + esc(x.sign + x.id) + '</code>' : '') + '</li>';
    setsHold();                                              // a form's settings stand inside its line of the list: kept aside while the list is written again
    box.innerHTML = '<p class="sum">' + line + '</p>' + (links || r.removes.length ? '<ul class="refl">' + r.refs.map(x => item(x)).join('') + r.removes.map(x => item(x, true)).join('') + '</ul>' : '')
      + (ME && !draft.edit ? spvLine() : '')      // what an AI model it asks would be told, before it is published (sendpreview.js)
      + r.problems.map(p => '<p class="warn">' + esc(p) + '</p>').join('')
      + (r.language ? '<p class="hint" data-lang>' + Hx('SayThisReadsAsSoIsReferencedWhenItIsPublishedIf9tzn', "This reads as {}, so {} is referenced when it is published. If that is wrong, reference the right language yourself, or {@English}.", esc(r.language.name), '<b>@' + esc(r.language.handle) + '</b>') + '</p>' : '')
      + (r.refs.some(x => x.sign === '@' && x.value) ? '<p class="hint">' + Hx('SayAfterAnReferenceThatOpensALineTheRestOfThatL3j37', "After an @ reference that opens a line, the rest of that line is kept with the link as well as shown in the {intent}.") + '</p>' : '');
    setsSync(); spvButton();
  }
  /* What the menus of the writing window's bar list (its buttons and menus: "The bar of the writing window", below).
     Every entry is read from the ledger: the marks from its type tree, the forms and the AI apps from its own lists. */
  let refRead = null, refHeld = null;
  // What the menus list is kept in this browser as well, so they open at once from the first press, and read afresh behind them
  // each time the page is loaded: only the marks and the forms' settings, nothing of the member's own. It is one light read,
  // /api/writemenu, which also says what each entry of every menu is: its information button shows that at once (wiOpen), and the
  // pictures the menus show are loaded ahead (refPics).
  const REF_KEY = 'mench.writemenu';
  const refKeep = data => { try { const j = JSON.stringify(data); if (j.length < 1500000) localStorage.setItem(REF_KEY, j); localStorage.removeItem('mench.refs'); } catch (e) { /* a browser that keeps nothing reads it each time */ } };
  const refData = () => {
    if (refRead) return refRead;
    let kept = null; try { kept = JSON.parse(localStorage.getItem(REF_KEY) || 'null'); } catch (e) { kept = null; }
    if (kept && !(kept.s && Array.isArray(kept.s.kinds) && kept.tips)) kept = null;
    if (kept && Date.now() - (Number(kept.at) || 0) < 600000) { refHeld = kept; refPics(); return (refRead = Promise.resolve(kept)); }      // read in the last ten minutes: not asked again
    const fresh = ask('/api/writemenu').then(m => {
      if (!m || !Array.isArray(m.kinds)) { if (!refHeld) refRead = null; return refHeld; }
      refHeld = { at: Date.now(), s: { kinds: m.kinds }, fs: m.fs || { forms: {} }, tips: m.tips || {} };
      refKeep(refHeld); refPics();
      refRead = Promise.resolve(refHeld); return refHeld;
    }, () => { if (!refHeld) refRead = null; return refHeld; });
    if (kept) { refHeld = kept; refPics(); return (refRead = Promise.resolve(kept)); }      // older: shown at once, and read afresh behind it
    return (refRead = fresh);
  };
  // the pictures the menus show (an AI app's logo, a form's picture), loaded ahead so a menu opens with them drawn
  const refPicsHeld = new Map();
  function refPics() {
    const L = LEDGER.lists || {}, covers = [];
    for (const l of [L.forms, L.ai, L.ai && L.ai.commands]) if (l) { covers.push(l.cover); for (const u of l.items || []) { covers.push(u.cover); for (const v of u.versions || []) covers.push(v.cover); } }
    for (const c of covers) { const u = String(c || '').trim(); if (/^(https:\/\/|\/)\S+$/.test(u) && !refPicsHeld.has(u) && refPicsHeld.size < 400) { const i = new Image(); i.decoding = 'async'; i.src = u; refPicsHeld.set(u, i); } }
  }
  /* The bar of the writing window: "Instead of having the file upload, to an entity, to an intent, emoji, and unlocked menu items
     all showing in that row, we want to have them all tucked into a multi-level menu that opens up with a plus icon ... Next
     to it ... 'reply' ... [then] 'project' and then a downwards arrow."
       +          what is added to an intent, a line each: an upload, the lock (Locked to you), a link to an entity and a link to
                  an intent (each opens its kinds of link beside it, on the pointer resting on it or on a press), an emoji
       Reply      the replies the intent asks for, two lists side by side: from people (the forms, which the ledger names
                  Human Replies) and from AI (the AI apps, each with its versions under it). What the intent references of
                  them is said on the button itself, with commas between several
       Space    for a member who is in one space or more: one of them, said on the button by its name once chosen
     The AI commands are no list of a menu: they stand in the line of the AI they change, as a form's settings stand in
     the form's (aiAsked). Everything listed is read from
     the ledger: the marks from its type tree, the forms and the AI apps from its own lists, the spaces as the member's. */
  const wLists = () => LEDGER.lists || {};
  // everything of the AI list an intent can ask: the apps, each of their versions, and the entries that ask several of them
  const aiEntries = () => { const l = wLists().ai; return l ? l.items.flatMap(u => [u, ...(u.versions || [])]) : []; };
  // the member's own spaces, read when the window opens so its button and its menu are there at once, and again after five minutes
  const mySpaces = { at: 0, list: null, read: null };
  const spaceData = () => {
    if (mySpaces.list && Date.now() - mySpaces.at < 300000) return Promise.resolve(mySpaces.list);
    if (!mySpaces.read) mySpaces.read = get('/api/spaces?reads=1').then(r => { mySpaces.read = null; if (r && Array.isArray(r.list)) { mySpaces.list = r.list.filter(w => w.handle && !w.shut && !w.archived); mySpaces.at = Date.now(); reachHeld.clear(); const ta = $('ta'); if (ta) lockSync(ta.value); } return mySpaces.list; }, () => { mySpaces.read = null; return mySpaces.list; });
    return mySpaces.list ? Promise.resolve(mySpaces.list) : mySpaces.read;      // an older list is shown at once, and read afresh behind it
  };
  // One space: pressed, it is referenced on a line of its own and any other space of theirs leaves the intent; pressed
  // again it leaves the intent. The menu closes, and the button says the space by its name.
  // (a space is chosen in the button that says who reads the intent, and the intent is kept to its members: composer.js, whoPick)
  // a button of the bar that says what is chosen, with a downwards arrow: Reply and Space
  const wpick = (kind, id, word, tip, more = '') => '<button type="button" class="wpick" data-wdrop="' + kind + '" aria-haspopup="true" aria-expanded="false" aria-controls="wdrop" title="' + esc(tip) + '"><span class="wpl" id="' + id + '">' + esc(word) + '</span>' + more + icon('chevron-down') + '</button>';
  const replySays = names => names && names.length ? Tx('SayTheRepliesThisIntentAsksFor52ri', "The {replies} this {intent} asks for: {}", names.join(', ')) : Tx('SayTheRepliesThisIntentAsksForFromPeopleOrFromA7ara', "The {replies} this {intent} asks for: from people or from AI");
  /* The bar and its menus are a tree on the ledger (menus.js): @NewMenu, the entries placed under it, and what is placed
     under each of those. Every button, every line of a menu and every headline is an entity there: it says that entity's name, wears
     its cover, and stands where it stands among its parent's followers. Renamed, sorted, unlinked or added to on the ledger, the
     bar follows (menuKids, start.js). What this code keeps is what a press does, for the entries it knows by the handle they
     were born with:
       NewNoteAdd      the plus. Under it NewNoteUpload opens the file chooser and NewNoteEmoji the emoji list; an entry
                       that holds the ledger's list of the links to an entity (@Mentions) or to an intent (@Ideas) opens those
                       kinds of link one level further
       NewNoteReply    a list for each entry under it, side by side: the forms (@HumanReplies, which the ledger names Human
                       Replies) and the AI (the entry that holds @AIApps), each with its versions
       NewNoteWho      who reads the intent: NewNotePublic, NewNoteJustMe, and the writer's own spaces where @Spaces stands
     An entry somebody placed on the ledger since is drawn too: pressed, it is referenced in the intent on a line of its own,
     and one that has entities under it opens them (a button of its own in the bar, a second level in the plus, a list in Reply). */
  const barAdd = e => '<button type="button" class="ins wplus" data-wdrop="add" aria-haspopup="true" aria-expanded="false" aria-controls="wdrop" aria-label="' + esc(e.name) + '" title="' + esc(e.name) + '">' + coverIcon(e.cover, 'plus') + '</button>';
  const replyBtn = e => { const L = wLists(); return (L.forms && L.forms.items.length) || (L.ai && L.ai.items.length) || e.kids.some(k => !k.k && k.kids.length) ? wpick('reply', 'wreplyl', e.name, replySays()) : ''; };
  // who can read the intent: Public until it is limited to its writer or to a space (composer.js, lockSync says it as the words change)
  const whoBtn = () => ME ? wpick('who', 'wwhol', W('NewNotePublic'), Tx('SayWhoCanReadThisEveryone2y0o', "Who can read this: everyone"), '<span class="wpn" id="wwhon"></span>') : '';      // (wwhon: how many people that is, for spaces)
  // an entry of the bar the ledger gained since: a button that says its name, and opens the entities placed under it
  const barMore = e => e.kids.length ? wpick('n' + e.id, 'wnl' + e.id, e.name, e.about || e.name) : '';
  const barBtn = e => e.k === 'newnoteadd' ? barAdd(e) : e.k === 'newnotereply' ? replyBtn(e) : e.k === 'newnotewho' ? whoBtn() : barMore(e);
  // (they stand together and give way to one another: what Reply and the last one say is cut short with an ellipsis before Publish is pushed to a line of its own)
  const barBtns = () => '<span class="wbar">' + menuKids('NewNoteMenu').map(barBtn).join('') + '</span>';
  // what the two buttons say: the names of what the intent references, as the words now stand, or the word for nothing chosen
  const pickedOf = (list, on) => list.filter(u => on.has(String(u.handle).toLowerCase())).map(u => String(u.name || u.handle));
  function pickSync(on) {
    const say = (id, names, none, tip) => { const l = $(id), b = l && l.closest('button'); if (!l) return;
      const text = names.join(', ');
      if (l.textContent !== (text || none)) l.textContent = text || none;
      b.classList.toggle('has', names.length > 0); b.title = tip(names); };
    say('wreplyl', [...pickedOf(formsOf(), on), ...pickedOf(aiEntries(), on)], W('NewNoteReply'), replySays);
  }
  const wic = cover => '<span class="wic">' + coverIcon(cover, '') + '</span>';       // an entry's own picture where it can be drawn, in a place of its own so the names line up
  // An entry of the writing bar's menus: pointing at it opens nothing. What it is waits behind the info button at its
  // right, which says it in a line or two (the entity's description, never the whole card): on the pointer over that button,
  // and on a press, so a phone has it too.
  // How long a model has been out, on the left of the information icon, with the exact date it was released on hovering
  // over it. In days, counted from the day the ledger keeps (@ReleasedOn, UTC).
  const wage = v => { if (!v.released) return ''; const t = Date.parse(v.released + 'T00:00:00Z'); if (isNaN(t)) return '';
    // in days, months and years: "New" on its first day, then 1D, 2D, 3D, then 1M, 2M from a month on, then 1Y, 2Y from a
    // year on. Months and years are counted on the calendar, in UTC, as the day is kept.
    const now = new Date(), r = new Date(t), d = Math.max(0, Math.floor((Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()) - t) / 86400000));
    const months = Math.max(0, (now.getUTCFullYear() - r.getUTCFullYear()) * 12 + now.getUTCMonth() - r.getUTCMonth() - (now.getUTCDate() < r.getUTCDate() ? 1 : 0));
    const said = d < 1 ? Tx('SayNew', "New") : months < 1 ? Tx('SayD76zi', "{}D", d) : months < 12 ? Tx('SayM0wz0', "{}M", months) : Tx('SayY04cy', "{}Y", Math.floor(months / 12));
    const day = new Date(v.released + 'T12:00:00Z').toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' }), tip = Tx('SayReleasedOn33cj', "Released on {}", day);
    return '<span class="wage" tabindex="0" title="' + esc(tip) + '" aria-label="' + esc(tip) + '">' + esc(said) + '</span>'; };
  const wrow = (attr, inner, handle, extra) => { const b = '<button type="button" role="menuitem" ' + attr + '>' + inner + '</button>';
    return handle ? '<div class="wline">' + b + (extra || '') + '<button type="button" class="winfo" data-winfo="' + esc(handle) + '" aria-label="' + Hx('SayWhatIs6kxw', "What is @{}?", esc(handle)) + '" aria-expanded="false">' + icon('circle-info') + '</button></div>' : b; };
  const wi = { tip: null, for: null, wait: 0 };
  const wiClose = () => { clearTimeout(wi.wait); if (wi.tip) wi.tip.remove(); if (wi.for) wi.for.setAttribute('aria-expanded', 'false'); wi.tip = null; wi.for = null; };
  async function wiOpen(b) {
    if (wi.for === b && wi.tip) return;
    wiClose();
    const handle = b.dataset.winfo, tip = document.createElement('div'); tip.className = 'wtip'; tip.setAttribute('role', 'tooltip'); tip.id = 'wtip';
    tip.innerHTML = '<p class="dim">' + Hx('SayLoading7x3t', "Loading…") + '</p>';
    (b.closest('dialog[open]') || document.body).appendChild(tip);
    wi.tip = tip; wi.for = b; b.setAttribute('aria-expanded', 'true'); b.setAttribute('aria-describedby', 'wtip');
    const place = () => { const r = b.getBoundingClientRect(), w = tip.offsetWidth, h = tip.offsetHeight; let x = Math.min(window.innerWidth - w - 8, Math.max(8, r.right - w)), y = r.bottom + 6;
      if (y + h > window.innerHeight - 8 && r.top - h - 6 > 8) y = r.top - h - 6; tip.style.left = x + 'px'; tip.style.top = y + 'px'; };
    place();
    // a row that stands for an intent (an intent pinned in the left menu) names it as "#hashtag": what it is, is its title and its own words
    const isIntent = handle[0] === '#', name = isIntent ? handle.slice(1) : handle;
    // an entry of the writing window's menus: what it is came with the menus (refData), so it is said at once
    const kept = !isIntent && refHeld && refHeld.tips ? refHeld.tips[name.toLowerCase()] : null;
    if (kept) { tip.innerHTML = wiSay(kept[0], '@' + name, String(kept[1] || '').trim()); place(); return; }
    const key = (isIntent ? '#' : '@') + name.toLowerCase(); let hit = gl.memo.get(key);
    if (!hit || Date.now() - hit.at > 60000) { let r = null, ok = true; try { r = await get('/api/glance?' + (isIntent ? 'intent=' : 'entity=') + encodeURIComponent(name)); } catch (e) { ok = false; } hit = { at: ok ? Date.now() : 0, r }; if (gl.memo.size > 300) gl.memo.clear(); gl.memo.set(key, hit); }
    if (wi.tip !== tip) return;
    const r = hit.r, about = r && (isIntent ? r.text : r.bio) ? String(isIntent ? r.text : r.bio).trim() : '';
    tip.innerHTML = wiSay(isIntent ? (r && r.title && r.title !== '#' + r.intent ? r.title : '#' + name) : r && r.name ? r.name : '@' + name, (isIntent ? '#' : '@') + name, about);
    place();
  }
  // what an information button says: the name, the reference, and a line or two of what it is
  function wiSay(title, ref, about) {
    const short = about.length > 320 ? about.slice(0, 320).replace(/\s+\S*$/, '') + '…' : about;
    return '<b>' + esc(title) + '</b><code>' + esc(ref) + '</code>' + (short ? '<p>' + esc(short) + '</p>' : '<p class="dim">' + Hx('SayNoDescriptionYet', "No description yet") + '</p>');
  }
  document.addEventListener('click', e => {                 // a press opens it, and a second press, or one anywhere else, closes it
    const b = e.target.closest('[data-winfo]');
    if (b) { e.preventDefault(); e.stopPropagation(); return wi.for === b && wi.tip ? wiClose() : wiOpen(b); }
    if (wi.tip && !e.target.closest('.wtip')) wiClose();
  }, true);
  document.addEventListener('mouseover', e => {             // on a screen with a pointer, resting on the button opens it
    if (!window.matchMedia('(hover: hover)').matches) return;
    const b = e.target.closest && e.target.closest('[data-winfo]');
    if (b) { clearTimeout(wi.wait); if (wi.for !== b) wi.wait = setTimeout(() => { if (b.matches(':hover') && document.contains(b)) wiOpen(b); }, 200); return; }
    if (wi.tip && !e.target.closest('.wtip')) { clearTimeout(wi.wait); wi.wait = setTimeout(() => { if (wi.for && !wi.for.matches(':hover') && !(wi.tip && wi.tip.matches(':hover'))) wiClose(); }, 200); }
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && wi.tip) { e.preventDefault(); e.stopPropagation(); const b = wi.for; wiClose(); if (b) b.focus(); } }, true);      // Escape closes the tip alone: the window it stands over stays open, with what was changed in it
  document.addEventListener('scroll', e => { if (wi.tip && !(e.target.closest && e.target.closest('.wtip'))) wiClose(); }, true);
  // The menu of the writing window is as tall as what it holds, a submenu opened in it included, so nothing in it has to be
  // scrolled to. Only where the screen is too short for the window with the whole menu in it does the menu keep to the room there
  // is and scroll inside itself.
  // Where even that leaves the window taller than the screen (a long intent, the answers of a choice, the panels above the bar),
  // the window scrolls: the menu then takes what the window shows under its bar, and the rest scrolls above it.
  const wdropFit = () => { const box = $('wdrop'), d = box && box.closest('dialog'); if (!box || box.hidden) return;
    box.style.maxHeight = 'none';
    const tall = innerHeight - (d && getComputedStyle(d).height === innerHeight + 'px' ? 0 : 24), rest = d ? d.scrollHeight - box.offsetHeight : 0, room = tall - rest;
    if (box.scrollHeight <= room) return;
    const row = d && d.querySelector('.write .row'), head = d && d.querySelector('.wrhead'), under = tall - (head ? head.offsetHeight : 0) - (row ? row.offsetHeight + 28 : 0) - 22;
    box.style.maxHeight = Math.max(room, Math.min(box.scrollHeight, under), 200) + 'px'; };
  addEventListener('resize', () => { if (wsub.open) subOpen(''); wdropFit(); wkeep('open'); });
  /* The bar stays where it is while one of its menus is open. The window is centred on the screen, so whatever grew in it moved
     all of it: a menu that opened pushed the bar up from under the pointer, and each reference a menu added to the words moved
     the menu by half a line, so the line pointed at was no longer the one pressed next.
       as a menu opens     the window is held where it stands and grows downwards; it goes up only as far as the screen
                           makes it, and its box (where it starts and how tall it is) is then kept (wkeep 'open')
       as the menu grows   (a list of versions, a second level under its line, an intent) the window grows downwards as far
                           as the screen lets it; beyond that the menu scrolls inside itself. Nothing above it moves (wkeep 'grow')
       while it is open    what is added above the bar (a line of the words, the answers of a choice, the settings of a
                           form, the options of an AI reply) makes the window start higher by as much; once it starts at
                           the top of the screen, or where it fills the screen (a phone), it scrolls by as much instead.
                           Either way the bar and its menu stay under the pointer; and the other way round when
                           something above the bar goes (wkeep)
       as it closes        the window is centred again, as it always was (wfree)
     And with no menu open, in a window too long for the screen: what a press on the bar or on a panel above it adds (a
     reference, then its line in the list of what publishing writes) does not push the bar out of sight. It is kept in
     view while its writer works there (wbar.near), and left alone while they write in the words or scroll.
     The height of what is written is watched while the window is open (wwatch, called as it opens). */
  const wanchor = { y: null, ro: null }, wbar = { near: false }, WEDGE = 12;
  document.addEventListener('pointerdown', e => { wbar.near = !!(e.target.closest && e.target.closest('.write .wsets, .write .row, #wdrop')); }, true);
  document.addEventListener('keydown', e => { if (e.target && e.target.id === 'ta') wbar.near = false; }, true);
  const wbarSeen = () => { const box = $('wdrop'), d = box && box.closest('dialog'), row = d && d.querySelector('.write .row'); if (!row) return;
    const over = row.getBoundingClientRect().bottom - d.getBoundingClientRect().bottom + 14; if (over > 0) d.scrollTop += over; };
  function wwatch() {
    const box = $('wdrop'), d = box && box.closest('dialog'), f = d && d.querySelector('.write'); if (wanchor.ro) { wanchor.ro.disconnect(); wanchor.ro = null; }
    if (!f || !window.ResizeObserver) return;
    wanchor.ro = new ResizeObserver(() => { const b = $('wdrop'); if (!b) return; if (!b.hidden) wkeep(); else if (wbar.near) wbarSeen(); });
    wanchor.ro.observe(f);
  }
  const wfull = d => d.getBoundingClientRect().top <= 1 && d.offsetHeight >= innerHeight - 2;      // a window that fills the screen (a phone): it has no place to keep, it scrolls
  function wkeep(how, show) {
    const box = $('wdrop'), d = box && box.closest('dialog'), row = d && d.querySelector('.write .row'); if (!d || !row || box.hidden) return;
    const at = () => row.getBoundingClientRect().top, full = wfull(d), top = () => d.getBoundingClientRect().top, low = innerHeight - WEDGE;
    if (how === 'open' || wanchor.y === null) {
      if (!full) { d.style.height = ''; d.style.marginTop = Math.max(WEDGE, Math.min(top(), low - d.offsetHeight)) + 'px'; d.style.marginBottom = 'auto'; }
      (show || box).scrollIntoView({ block: 'nearest' });
      if (!full) d.style.height = d.offsetHeight + 'px';
      wanchor.y = at(); return;
    }
    if (how === 'grow') {
      if (!full) {
        d.style.height = '';
        const over = top() + d.offsetHeight - low;
        if (over > 0) box.style.maxHeight = Math.max(160, box.offsetHeight - over) + 'px';      // the menu gives way inside itself before the window moves
        const still = top() + d.offsetHeight - low;
        if (still > 0) d.style.marginTop = Math.max(WEDGE, top() - still) + 'px';              // (only where even that is not enough)
        d.style.height = d.offsetHeight + 'px';
      }
      if (show) show.scrollIntoView({ block: 'nearest' });
      const slip = at() - wanchor.y; if (Math.abs(slip) >= 1) d.scrollTop += slip;
      if (Math.abs(at() - wanchor.y) >= 1) wanchor.y = at();      // (it could not be helped: the bar is held from where it now is)
      return;
    }
    let slip = at() - wanchor.y; if (Math.abs(slip) < 1) return;
    if (slip > 0) {                                           // something was added above the bar: the window starts higher, then scrolls
      if (!full) { const up = Math.min(slip, Math.max(0, top() - WEDGE)); if (up >= 1) { d.style.height = (d.offsetHeight + up) + 'px'; d.style.marginTop = (top() - up) + 'px'; slip -= up; } }
      if (slip >= 1) d.scrollTop += slip;
    } else {                                                  // something above the bar went: it scrolls back, then starts lower
      const back = Math.min(-slip, d.scrollTop); if (back >= 1) { d.scrollTop -= back; slip += back; }
      if (!full && slip <= -1) { d.style.marginTop = (top() - slip) + 'px'; d.style.height = Math.max(160, d.offsetHeight + slip) + 'px'; }
    }
  }
  // before a menu opens: the window is held where it stands, so what opens grows it downwards
  const wkeep0 = () => { const box = $('wdrop'), d = box && box.closest('dialog'); if (!d || (d.getBoundingClientRect().top <= 1 && d.offsetHeight >= innerHeight - 2)) return;
    d.style.marginTop = d.getBoundingClientRect().top + 'px'; d.style.marginBottom = 'auto'; };
  const wfree = () => { const box = $('wdrop'), d = box && box.closest('dialog'); wanchor.y = null;
    if (d && (d.style.marginTop || d.style.height)) { d.style.marginTop = ''; d.style.marginBottom = ''; d.style.height = ''; } };
  /* The AI menu marks what the intent references, both ways: "every time one of those AI agents is selected ... show a green
     check mark next to that agent (indicating that agent is referenced within the text of the intent) ... If the entity ...
     deletes or removes that reference from the intent, that check mark ... should automatically be removed as well ... Also,
     put smart logic in that."
       ticked        whatever the words of the intent reference, read from the words themselves each time they change
       pressed again a ticked entry is taken out of the intent
       @AllAIAgents  asks every AI app the member connected, so choosing it takes the single apps out of the intent
       every model   (the entry that asks every model of every app) takes out the apps, their models and @AllAIAgents
       the reverse   an app chosen while one of those two is in the intent, or a model while the second is: the member is
                     told it is included already, and chooses between asking only that one and keeping the wider one */
  const wsel = () => '<span class="wsel" hidden>' + icon('check') + '<span class="vh">' + Hx('SayReferencedInYourIntent0k47', "referenced in your {intent}") + '</span></span>';
  const aiRefs = text => new Set((String(text || '').match(/(^|[^A-Za-z0-9_@])@[A-Za-z0-9_]+/g) || []).map(m => m.slice(m.indexOf('@') + 1).toLowerCase()));
  const aiSync = () => { const box = $('wdrop'), ta = $('ta'); if (!ta) return;
    const on = aiRefs(ta.value);
    if (box && !box.hidden && box.dataset.kind === 'reply') { const pon = on;
      box.querySelectorAll('[data-insline]').forEach(b => { const is = pon.has(b.dataset.insline.slice(1).trim().toLowerCase()); b.classList.toggle('on', is); const m = b.querySelector('.wsel'); if (m) m.hidden = !is; });
      box.querySelectorAll('.wai').forEach(w => { const g = w.querySelector('.gcount'), sub = w.nextElementSibling; if (g) g.classList.toggle('has', !!sub && sub.classList.contains('gsub') && !!sub.querySelector('[data-insline].on')); });
    }
    hearsSync(on); setsSync(on, ta.value); choiceSync(on); pickSync(on); };
  document.addEventListener('input', e => { if (e.target.id === 'ta') aiSync(); });
  /* The answers of a choice: "Remove the poll functionality ... still have the poll functionality, but in the form of
     single choice or multiple choice. When they ... select single choice or multiple choice, you can give them similar
     options as a poll to create their next intent ... They can either reference an existing hashtag, or they can type in
     something new, in which case it would create a hashtag." While a new intent references Single Choice or Multiple
     Choice, a list of answers stands under the words: each is new words, which become an intent of their own, or the
     #hashtag of an intent that exists. When the reference leaves the words the list goes with it, and comes back as it was
     if the reference does. Which of the two forms it is says one or several. */
  // the two forms that pick among answers, as the ledger's list of forms has them today (by their ids, so a rename is followed)
  const choiceForm = multi => formsOf().find(u => Number(u.id) === (multi ? 7231 : 6684)) || { handle: multi ? 'MultipleChoice' : 'SingleChoice', name: multi ? Tx('SayMultipleChoice4fdi', "Multiple Choice") : Tx('SaySingleChoice2153', "Single Choice"), cover: '' };
  function choiceSync(on) {
    if (draft.edit) return;
    const one = choiceForm(false).handle.toLowerCase(), many = choiceForm(true).handle.toLowerCase(), kind = on.has(one) ? 'single' : on.has(many) ? 'multi' : '';
    if (kind && !draft.poll) { draft.poll = draft.pollWas || { options: ['', ''], multi: false }; draft.pollWas = null; draft.poll.multi = kind === 'multi'; redrawIns(); }
    else if (kind && draft.poll && draft.poll.multi !== (kind === 'multi')) { draft.poll.multi = kind === 'multi'; redrawIns(); }
    else if (!kind && draft.poll) { draft.pollWas = draft.poll; draft.poll = null; redrawIns(); }
  }
  const aiNote = text => { const n0 = $('wnote'); if (!n0) return; const was = n0.hidden; n0.textContent = text || ''; n0.hidden = !text; wdropFit(); if (was !== n0.hidden) wkeep('grow'); };
  // a line of the intent, added where the caret is, on a line of its own
  const insLine = line => { const ta = $('ta'); if (!ta) return; const at = ta.selectionStart, before = ta.value.slice(0, at), after = ta.value.slice(ta.selectionEnd), lead = before && !before.endsWith('\n') ? '\n' : '';
    ta.setRangeText(lead + line + (after.startsWith('\n') ? '' : '\n'), at, ta.selectionEnd, 'end');
    if (/ $/.test(line)) { const caret = at + lead.length + line.length; ta.setSelectionRange(caret, caret); }      // a setting that takes a value: the caret waits after it, on its line
    ta.dispatchEvent(new Event('input', { bubbles: true })); if (!/ $/.test(line)) { clearTimeout(sg.timer); closeSug(); } ta.focus(); };      // (chosen from a menu: no names are offered for it, they would cover the window)
  // these references, taken out of the words of the intent: the line goes with one that stood alone on it
  const refTake = handles => { const ta = $('ta'); if (!ta || !handles.length) return; const at = ta.selectionStart;
    let lines = ta.value.split('\n');
    for (const h of handles) { const re = new RegExp('(^|[^A-Za-z0-9_@])@' + h.replace(/[^A-Za-z0-9_]/g, '') + '(?![A-Za-z0-9_])', 'gi');
      lines = lines.map(l => { re.lastIndex = 0; if (!re.test(l)) return l; re.lastIndex = 0; const out = l.replace(re, '$1').replace(/[ \t]{2,}/g, ' ').replace(/[ \t]+$/, ''); return out.trim() === '' ? null : out; }).filter(l => l !== null); }
    ta.value = lines.join('\n'); const caret = Math.min(at, ta.value.length); ta.setSelectionRange(caret, caret);
    ta.dispatchEvent(new Event('input', { bubbles: true })); clearTimeout(sg.timer); closeSug(); };      // (no names are offered for a change the menu made: they would cover it)
  // one of two, asked in a sheet over the window: 'a', 'b', or null when it is left without choosing
  function pickOne(question, note, a, b) {
    return new Promise(done => {
      const d = document.createElement('dialog'); d.className = 'sheet choose'; d.setAttribute('aria-label', question);
      d.innerHTML = '<p class="q">' + esc(question) + '</p>' + (note ? '<p class="dim">' + esc(note) + '</p>' : '') + '<div class="col"><button type="button" class="btn" data-pick="a">' + esc(a) + '</button><button type="button" class="btn line" data-pick="b">' + esc(b) + '</button></div>';
      let said = false; const end = v => { if (said) return; said = true; d.close(); d.remove(); done(v); };
      d.addEventListener('click', e => { const k = e.target.closest('[data-pick]'); if (k) end(k.dataset.pick); else if (e.target === d) end(null); });
      d.addEventListener('cancel', e => { e.preventDefault(); end(null); });
      document.body.appendChild(d); d.showModal(); d.querySelector('[data-pick="b"]').focus();
    });
  }
  const namesOf = list => list.length < 2 ? list.join('') : Tx('SayAnd8uyy', "{} and {}", list.slice(0, -1).join(', '), list[list.length - 1]);
  async function aiPick(b) {
    const ta = $('ta'), L = (LEDGER.lists || {}).ai; if (!ta || !L) return;
    const h = b.dataset.insline.slice(1).trim(), low = h.toLowerCase(), on = aiRefs(ta.value), has = u => !!u && on.has(u.handle.toLowerCase());
    const all = L.items.find(u => u.role === 'all'), every = L.items.find(u => u.role === 'every'), agents = L.items.filter(u => u.role === 'agent'), models = agents.flatMap(u => u.versions || []);
    const me0 = [...L.items, ...models].find(u => u.handle.toLowerCase() === low) || { handle: h, name: h };
    aiNote('');
    if (on.has(low)) return refTake([h]);                    // pressed again: out of the intent
    const what = u => u === every ? Tx('SayAsksEveryVersionOfEveryAIModelYouHaveConnect79hd', "{} asks every {version} of every {AI model} you have connected.", u.name) : Tx('SayAsksEveryAIModelYouHaveConnectedEachWithItsN2gn5', "{} asks every {AI model} you have connected, each with its newest {version}.", u.name);
    if (me0 === all || me0 === every) {
      // the wider one is chosen: what it covers leaves the intent, and the member is told
      if (me0 === all && has(every)) return aiNote(Tx('SayIsInYourIntentAlreadyAndIncludesThisItAsksEv6we2', "{} is in your {intent} already and includes this: it asks every {version} of every {AI model} you have connected.", every.name));
      const gone = (me0 === every ? [...agents, ...models, all] : agents).filter(has);
      if (gone.length) refTake(gone.map(u => u.handle));
      insLine('@' + h);
      if (gone.length) aiNote(what(me0) + ' ' + Tx('SaySoLeftYourIntent9geo', "So {} left your {intent}.", namesOf(gone.map(u => u.name))));
      return;
    }
    const isAgent = agents.includes(me0), isModel = models.includes(me0), wide = (isAgent || isModel) && has(every) ? every : isAgent && has(all) ? all : null;
    if (wide) {
      const c = await pickOne(Tx('SayIsAlreadyInYourIntentAndItIncludes0mro', "{} is already in your {intent}, and it includes {}", wide.name, me0.name), what(wide), Tx('SayRemoveAndAdd17zd', "Remove {} and add {}", wide.name, me0.name), Tx('SayKeepWhichIncludes6eyq', "Keep {}, which includes {}", wide.name, me0.name));
      if (c !== 'a') { if (c === 'b') aiNote(Tx('SayKeptAnswersWithTheRest5edi', "Kept {}: {} answers with the rest.", wide.name, me0.name)); return; }
      refTake([wide.handle]);
    }
    insLine('@' + h);                                       // (how it answers shows with it: setsSync, as the words change)
  }
  // A list of a menu, headed by the list's own name and information button: one side of the Reply menu, the spaces.
  // (the AI commands stand in the line of the AI they change: aiAsked)
  const wcol = (l, id, rows) => !l || !rows ? '' : '<div class="wcol" role="group" aria-labelledby="' + id + '"><div class="wline whead"><span class="wht" id="' + id + '">' + wic(l.cover) + '<span>' + esc(l.name) + '</span></span>'
    + '<button type="button" class="winfo" data-winfo="' + esc(l.handle) + '" aria-label="' + Hx('SayWhatIs6kxw', "What is @{}?", esc(l.handle)) + '" aria-expanded="false">' + icon('circle-info') + '</button></div>' + rows + '</div>';
  const refShut = () => { wiClose(); clearTimeout(wsub.t); wsub.open = ''; const box = $('wdrop'), was = box && !box.hidden;
    if (box) box.hidden = true; wfree();
    document.querySelectorAll('[data-wdrop]').forEach(b => b.setAttribute('aria-expanded', 'false'));
    if (was && box.closest('.write')) { wbar.near = true; wbarSeen(); } };
  // The plus: what is added to an intent, a line each, in this order. An upload, where the site keeps files; the lock; a link
  // to an entity and a link to an intent, each with its kinds of link one level further (subOpen); an emoji.
  const wline = (attr, ic, name, more) => '<button type="button" role="menuitem" ' + attr + '><span class="wic">' + ic + '</span><span>' + esc(name) + '</span>' + (more || '') + '</button>';
  const wmore = () => '<span class="wmore">' + icon('chevron-right') + '</span>';
  const wsubOf = (kind, e) => wline('data-wsub="' + kind + '" aria-haspopup="true" aria-expanded="false" aria-controls="wsub' + kind + '"', coverIcon(e.cover, kind === 'intent' ? 'hashtag' : 'at'), e.name, wmore())
    + '<div class="wsub" id="wsub' + kind + '" role="menu" aria-label="' + esc(e.name) + '" hidden></div>';
  // what a line of the plus opens one level further: the ledger's kinds of link to an entity or to an intent, for the entry born
  // for that or one that holds that list; the entities placed under it, for an entry the ledger gained since; nothing otherwise
  const subKind = e => e.k === 'newnotetosource' || menuHolds(e, 'Mentions') ? 'entity' : e.k === 'newnotetonote' || menuHolds(e, 'Ideas') ? 'intent' : !e.k && e.kids.length ? 'n' + e.id : '';
  // a line of the plus, as its entry on the ledger says it: its name, its cover, and what a press does
  const addLine = e => e.k === 'newnoteupload' ? (SITE.uploads ? wline('data-upload title="' + esc(W('FileUpload')) + ': ' + esc(W('Image')) + ', ' + esc(W('Video')) + '"', coverIcon(e.cover, 'image'), e.name) : '')
    : e.k === 'newnoteemoji' ? wline('data-emoji', coverIcon(e.cover, 'face-smile'), e.name)
    : e.k === 'newnotegif' ? (SITE.gifs ? wline('data-gifs', coverIcon(e.cover, 'image'), e.name) : '')      // where a GIPHY connection serves the site (apps/6293.page.js)
    : subKind(e) ? wsubOf(subKind(e), e)
    : e.k ? '' : wline('data-insline="@' + esc(e.handle) + '" title="' + esc(e.about || '') + '"', coverIcon(e.cover, 'at'), e.name);      // placed on the ledger since: referenced in the intent
  const addMenu = () => '<div class="wadd" id="wadd">' + menuKids('NewNoteAdd').map(addLine).join('') + '</div>';
  // the menu of a button the ledger added to the bar: the entities placed under its entry, a line each, referenced once pressed
  const moreMenu = kind => { const e = menuKids('NewNoteMenu').find(x => 'n' + x.id === kind);
    return '<div class="wadd">' + (e ? e.kids.map(u => wline('data-insline="@' + esc(u.handle) + '" title="' + esc(u.about || '') + '"', coverIcon(u.cover, 'at'), u.name)).join('') : '') + '</div>'; };
  // The replies an intent asks for, side by side: from people on the left (the forms, under the name the ledger gives their
  // list), from AI on the right (the AI apps, each with its versions under it). Side by side on a phone too: styles.css, .wcols.
  function replyMenu() {
    const L = wLists(), pollH = H('Poll'), pay = u => [26560, 43758].includes(Number(u.id));
    // the forms, headed by their list's own name on the ledger
    const forms = e => L.forms && L.forms.items.length ? wcol({ ...L.forms, handle: e.handle || L.forms.handle, name: e.name || L.forms.name, cover: e.cover || L.forms.cover }, 'wgrpf', L.forms.items.filter(u => u.handle !== pollH && (SITE.paypal || !pay(u)))      // (Poll is not a form of its own: Single Choice and Multiple Choice have its answers)
        .map(u => wrow('data-wform="' + u.id + '" data-insline="@' + esc(u.handle) + '"', wic(u.cover) + '<span>' + esc(u.name) + '</span>' + wsel(), u.handle)).join('')
      // the PayPal forms are offered on a domain that has a PayPal connection of its own; until then it says how
      + (!SITE.paypal && L.forms.items.some(pay) ? '<p class="wnote wpp">' + Hx('SayThePayPalFormsAreOfferedOnceAPayPalConnectio2ym6', "The {PayPal} {forms} are offered once {a PayPal} {connection} is assigned to {} on the {} page.", esc(SITE.host || SITE.name || ''), '<a href="' + urlOf('spaces') + '">' + Hx('SaySpaces', "{Spaces}") + '</a>') + '</p>' : '')) : '';
    // the AI, headed by the entry that holds their list
    const ai = e => L.ai && L.ai.items.length ? wcol({ ...L.ai, handle: e.handle, name: e.name, cover: e.cover || L.ai.cover }, 'wgrpa', L.ai.items.filter(u => u.role !== 'default' || (ME && ME.aiApps)).map((u, i) => {      // Default AI is listed once the member has one: an AI app connected
      const vs = u.versions || [], id = 'wsub' + i;
      return '<div class="wai">' + wrow('data-insline="@' + esc(u.handle) + '"', wic(u.cover) + '<span>' + esc(u.name) + '</span>' + wsel(), u.handle)
        + (vs.length ? '<button type="button" class="gcount" data-gopen="' + id + '" aria-expanded="false" aria-controls="' + id + '" aria-label="' + Hx('SayTheVersionsOf6i7y', "The {versions} of {}", esc(u.name)) + '">' + n(vs.length) + icon('chevron-down') + '</button>' : '') + '</div>'
        + (vs.length ? '<div class="gsub" id="' + id + '" hidden>' + vs.map(v => wrow('data-insline="@' + esc(v.handle) + '"', '<span>' + esc(v.name) + '</span>' + wsel(), v.handle, wage(v))).join('') + '</div>' : ''); }).join('')) : '';
    // a list the ledger gained since: the entities placed under its entry, each referenced on a line of its own once pressed
    const any = e => e.kids.length ? wcol(e, 'wgrpn' + e.id, e.kids.map(u => wrow('data-wany data-insline="@' + esc(u.handle) + '"', wic(u.cover) + '<span>' + esc(u.name) + '</span>' + wsel(), u.handle)).join('')) : '';
    const col = e => e.k === 'posttype' ? forms(e) : e.k === 'newnoteaireplies' || e.k === 'aiapps' || menuHolds(e, 'AIApps') ? ai(e) : e.k ? '' : any(e);
    return '<p class="wnote" id="wnote" role="status" hidden></p><div class="wcols">' + menuKids('NewNoteReply').map(col).join('') + '</div>';
  }
  /* The spaces of the menu of who reads an intent. A press on a space keeps the intent to it alone, and the menu closes. Its box adds it
     to the ones chosen, or takes it out again, and the menu stays. The number at its right is of everyone who can open the intent
     (whoReach). In more than SPACEMANY spaces, the ones chosen stand first, then the ones this member keeps most intents to, and a
     field finds a space at any level by the words of its name or its handle; Enter takes the first one found.
     The spaces a public intent is for are chosen the same way, on a page of their own that Public, for a space opens (`pub`): the two
     lists hold the same names, and stand never in sight together, so that nobody opens to everyone what they meant to keep. */
  const SPACEMANY = 13;
  const spaceWords = t => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const whoUnder = x => (mySpaces.list || []).filter(k => k.under === x.id);
  const whoWay = (x, list = mySpaces.list || []) => { const out = []; for (let t = x; t && t.under; ) { t = list.find(y => y.id === t.under); if (t) out.unshift(t.name); } return out.join(' › '); };
  // one space, ticked where it is `on`, among the ones chosen; `flat`: out of the tree, so it says which spaces it is under
  function whoSpace(x, on, pub, flat) {
    const is = t => on.some(p => p.id === t.id), below = t => whoUnder(t).some(k => is(k) || below(k)), kids = flat ? [] : whoUnder(x), open = kids.length > 0 && below(x), way = flat ? whoWay(x) : '', r = pub ? null : x.reach, has = is(x), id = (pub ? 'wpub' : 'wspace') + x.id, sign = pub ? '+' : '';
    return '<div class="wai wspace' + (has ? ' on' : '') + '" data-whoof="' + sign + esc(x.handle) + '"><button type="button" class="wtick" role="menuitemcheckbox" tabindex="-1" aria-checked="' + has + '" data-whoadd="' + sign + esc(x.handle) + '" title="' + Hx('SayAlso4zyh', "Also {}", esc(x.name)) + '" aria-label="' + Hx('SayAlso4zyh', "Also {}", esc(x.name)) + '">' + icon('check') + '</button>'
      + '<button type="button" role="menuitemradio" aria-checked="' + has + '" data-who="' + sign + '@' + esc(x.handle) + '" title="' + esc(pub ? Tx('SayEveryoneCanReadItAndItBelongsTo6mi0', "Everyone can read it, and it belongs to {}", x.name) : r ? reachSay([x], r) : x.name) + '"><span class="wic">' + coverIcon(x.cover, 'building') + '</span><span>' + esc(x.name) + (way ? ' <small>' + esc(way) + '</small>' : '') + '</span>' + (r ? '<small class="wcnt">' + icon('user') + n(r.n) + '</small>' : '') + '</button>'
      + (kids.length ? '<button type="button" class="gcount" data-gopen="' + id + '" aria-expanded="' + open + '" aria-controls="' + id + '" title="' + Hx('SayTheSpacesUnder9bcf', "The {spaces} under {}", esc(x.name)) + '" aria-label="' + Hx('SayTheSpacesUnder9bcf', "The {spaces} under {}", esc(x.name)) + '">' + n(kids.length) + icon('chevron-down') + '</button>' : '') + '</div>'
      + (kids.length ? '<div class="gsub" id="' + id + '"' + (open ? '' : ' hidden') + '>' + kids.map(k => whoSpace(k, on, pub)).join('') + '</div>' : ''); }
  function whoSpacesList(on, pub) {
    const list = mySpaces.list || [], tops = list.filter(x => !x.under || !list.some(y => y.id === x.under)), many = list.length > SPACEMANY, now = many ? on : [], often = many ? list.filter(x => x.used && !now.includes(x)).sort((a, b) => b.used - a.used).slice(0, 5) : [], flat = x => whoSpace(x, on, pub, true);
    return now.map(flat).join('') + (often.length ? '<p class="wgh">' + Hx('SayTheOnesYouUseMost', "The ones you use most") + '</p>' + often.map(flat).join('') : '') + (now.length || often.length ? '<p class="wgh">' + Hx('SayAllYourSpaces', "All your {spaces}") + '</p>' : '') + tops.map(x => whoSpace(x, on, pub)).join(''); }
  // one page of the menu: what stands above its lines, the field that finds a space among many, and the lines
  function whoPage(id, name, over, lines) {
    const k = (mySpaces.list || []).length, say = Tx('SaySearchYourSpaces5g6f', "Search your {} {spaces}", n(k)), find = k <= SPACEMANY ? '' : '<div class="wfind">' + icon('search') + '<input type="search" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="search" placeholder="' + esc(say) + '" aria-label="' + esc(say) + '" aria-controls="' + id + 'found"></div>';
    return '<div class="wpage" id="' + id + '"' + (id === 'wforspace' ? ' hidden' : '') + '>' + (over || find ? '<div class="wtop">' + over + find + '</div>' : '') + '<div class="wfound" id="' + id + 'found" hidden></div><div class="wcol" role="group" aria-label="' + esc(name) + '">' + lines + '</div></div>'; }
  const whoPageNow = () => [...document.querySelectorAll('#wdrop .wpage')].find(x => !x.hidden) || null, whoField = page => page && page.querySelector('.wfind input');
  // The other page of the menu. The keyboard goes with it: into its field where there is one and a pointer, and otherwise to the line that leads back, or, coming back by the keyboard (`keyed`), to the line that led there
  function whoTurn(id, keyed) {
    const to = $(id), was = whoPageNow(), box = $('wdrop'); if (!to || !was || to === was) return;
    was.hidden = true; to.hidden = false; box.scrollTop = 0; wdropFit(); wkeep('grow');
    const q = !(keyed && id === 'wwho') && matchMedia('(hover: hover) and (pointer: fine)').matches && whoField(to), line = q || to.querySelector('[data-whopage="' + was.id + '"]'); if (line) line.focus({ preventScroll: true }); }
  // what is typed in a page's field: the spaces that hold every word of it, at every level, in place of the page's own lines
  const spaceFind = q => { const page = q.closest('.wpage'), found = page.querySelector('.wfound'), ta = $('ta'), pub = page.id === 'wforspace', w = whoOf(ta ? ta.value : ''), on = pub ? whoPub(w) : w.ps;
    const words = spaceWords(q.value).split(/\s+/).filter(Boolean), hit = !words.length ? [] : (mySpaces.list || []).filter(x => words.every(k => spaceWords(x.name + ' ' + x.handle).includes(k)));
    page.querySelector('.wcol').hidden = words.length > 0; found.hidden = !words.length;
    found.innerHTML = !words.length ? '' : hit.length ? hit.slice(0, 40).map(x => whoSpace(x, on, pub, true)).join('') : '<p class="wnote wnone" role="status">' + Hx('SayNoSpaceOfYoursIsNamedLike493l', "No {space} of yours is named like “{}”.", esc(q.value.trim())) + '</p>'; };
  document.addEventListener('input', e => { if (e.target.closest && e.target.closest('#wdrop .wpage .wfind')) spaceFind(e.target); });
  // the menu while it stays open: what is chosen now, said on every line
  function whoTicks(w) {
    const box = $('wdrop'); if (!box || box.hidden || box.dataset.kind !== 'who') return;
    const on = new Set([...w.ps.map(p => p.handle), ...whoPub(w).map(p => '+' + p.handle)]), free = !w.others.length && !w.ps.length;
    for (const row of box.querySelectorAll('.wspace')) { const has = on.has(row.dataset.whoof); row.classList.toggle('on', has); for (const b of row.querySelectorAll('[aria-checked]')) b.setAttribute('aria-checked', String(has)); }
    for (const [at, has] of [['[data-who="public"]', free && !w.mine && !w.pub.length], ['[data-who="me"]', free && w.mine], ['.wopen', whoPub(w).length > 0]]) for (const b of box.querySelectorAll(at)) { b.classList.toggle('on', has); if (b.hasAttribute('aria-checked')) b.setAttribute('aria-checked', String(has)); const t = b.querySelector('.wsel'), who = at === '.wopen' && b.querySelector('.wwho'); if (t) t.hidden = !has; if (who) who.textContent = whoFor(w); } }
  // Who can read the intent, one of: Public, Just me, or the member's spaces. The one the words say now is ticked. A limit typed by hand is said above them
  const whoFor = w => whoPub(w).map(x => x.name).join(', ');
  const whoRow = (attr, ic, name, tip, on, who, more) => '<button type="button" ' + attr + ' title="' + esc(tip) + '"><span class="wic">' + ic + '</span><span>' + esc(name) + '</span>'
    + '<span class="wsel"' + (on ? '' : ' hidden') + '>' + icon('check') + '</span>' + (who !== undefined ? '<small class="wwho">' + esc(who) + '</small>' : '') + (more || '') + '</button>';
  const whoOne = (to, ic, name, tip, on, who) => whoRow('role="menuitemradio" aria-checked="' + on + '" data-who="' + esc(to) + '"' + (on ? ' class="on"' : ''), ic, name, tip, on, who);
  function whoMenu(mine) {
    const ta = $('ta'), w = whoOf(ta ? ta.value : ''), list = mine || [], lines = menuKids('NewNoteWho'), turn = lines.find(e => e.k === 'newnoteforteam');
    // a reply to a limited intent: its readers are the first choice, ticked while the reply carries them (composer.js, whoLines)
    const kept = !!draft.keep && !draft.pub && draft.keep.lines.every(l => [...w.ps.map(x => ';@' + x.handle), ...w.others.map(x => x.mark), ...(w.mine ? [privLine()] : [])].some(m => m.toLowerCase() === markOfLine(l).toLowerCase()));
    const lim = w.others.length > 0 && !kept, free = !lim && !kept, pub = whoPub(w);
    // each as its entry on the ledger says it, in the order of @NewWho's followers: its name, its cover, and its description when the pointer rests on it
    const line = e => e.k === 'newnoteasanswered' ? (draft.keep ? whoOne('keep', coverIcon(e.cover, 'comment'), e.name, e.about, kept, draft.keep.names.join(', ')) : '')
      : e.k === 'newnotepublic' ? whoOne('public', coverIcon(e.cover, 'globe'), e.name, e.about, free && !w.mine && !w.ps.length && !w.pub.length)
      : e === turn && list.length ? whoRow('role="menuitem" class="wopen' + (pub.length ? ' on' : '') + '" data-whopage="wforspace" aria-haspopup="true" aria-controls="wforspace"', coverIcon(e.cover, 'users'), e.name, e.about, pub.length > 0, whoFor(w), wmore())
      : e.k === 'newnotejustme' ? whoOne('me', coverIcon(e.cover, 'lock'), e.name, e.about, free && w.mine && !w.ps.length)
      : e.k === 'workspaces' ? whoSpacesList(free ? w.ps : []) : '';
    return (lim ? '<p class="wnote">' + Hx('SayAlsoLimitedByWrittenInTheIntentPublicRemoves1l7l', "Also limited by {}, written in the {intent}. Public removes it.", esc(whoMarks(w))) + '</p>' : '')
      + whoPage('wwho', W('NewNoteWho'), '', lines.map(line).join(''))
      + (turn && list.length ? whoPage('wforspace', turn.name, '<button type="button" role="menuitem" class="wback" data-whopage="wwho" aria-label="' + Hx('SayBack', "Back") + ': ' + esc(turn.name) + '"><span class="wic">' + icon('chevron-left') + '</span><span>' + esc(turn.name) + '</span></button>', '<p class="wnote wnone">' + esc(turn.about) + '</p>' + whoSpacesList(pub, true)) : '');
  }
  async function refDrop(btn, keyed) {
    const box = $('wdrop'), kind = btn.dataset.wdrop; if (!box) return;
    if (!box.hidden && box.dataset.kind === kind) return refShut();
    const mine = kind === 'who' ? await spaceData() : null;
    if (!$('wdrop') || !document.contains(btn)) return;
    for (const id of ['emo', 'gif']) if ($(id)) $(id).hidden = true;        // one menu at a time
    clearTimeout(wsub.t); wsub.open = '';
    if (box.hidden) wkeep0();                                // the window stands where it stood before the menu opened
    box.classList.toggle('wide', kind === 'reply');          // the Reply menu takes the whole width of the window: two lists side by side (wcol)
    const more = /^n\d+$/.test(kind);                         // a button the ledger added to the bar
    box.classList.toggle('fit', kind === 'add' || more);     // the plus menu is as wide as its lines, and as those beside them once a second level is open
    box.innerHTML = kind === 'add' ? addMenu() : kind === 'reply' ? replyMenu() : more ? moreMenu(kind) : whoMenu(mine);
    box.dataset.kind = kind; box.hidden = false; setsShut();
    const ta = $('ta'); if (kind === 'add' && ta) lockSync(ta.value);
    aiSync(); wdropFit();
    document.querySelectorAll('[data-wdrop]').forEach(b => b.setAttribute('aria-expanded', String(b === btn)));
    wplace(btn); wkeep('open');
    // opened from the keyboard: the keyboard goes on inside it. Where the spaces are searched, the field takes the
    // keyboard on a screen with a pointer; on a phone it waits for a press, so its keyboard does not cover the list.
    const q = kind === 'who' && whoField(whoPageNow());
    if (q && (keyed || matchMedia('(hover: hover) and (pointer: fine)').matches)) q.focus({ preventScroll: true });
    else if (keyed) { const first = box.querySelector('[role^="menuitem"]'); if (first) first.focus(); }
  }
  // the menu stands right under its button, as far as the row lets it
  const wplace = btn => { const box = $('wdrop'), row = btn && btn.closest('.row'); if (!box || !row) return; box.style.marginLeft = '0px';
    box.style.marginLeft = Math.max(0, Math.min(btn.offsetLeft - row.offsetLeft, row.clientWidth - box.offsetWidth)) + 'px'; };
  /* The second level of the plus menu. To an entity and To an intent each open the kinds of link there are (the marks of the
     ledger's type tree), beside the lines where the window has room for both and under their own line where it has not. On a
     screen with a pointer, resting on the line opens it and resting on a line that opens nothing closes it; a press opens and
     closes it anywhere, so a phone and a keyboard have it too. One at a time. */
  const wsub = { t: 0, open: '' }, WSUBW = 236;
  async function subOpen(kind, focus) {
    const add = $('wadd'); if (!add) { wsub.open = ''; return; }
    wsub.open = kind || '';
    for (const b of add.querySelectorAll('[data-wsub]')) { const on = b.dataset.wsub === kind, list = $(b.getAttribute('aria-controls')); b.setAttribute('aria-expanded', String(on)); if (list && !on) list.hidden = true; }
    const btn = document.querySelector('[data-wdrop="add"]'), stacked = !add.classList.contains('side');
    if (!kind) { if (stacked) { wdropFit(); wkeep('grow'); } return; }
    const list = $('wsub' + kind), d = await refData(), par = add.querySelector('[data-wsub="' + kind + '"]');
    if (!list || !document.contains(list) || !par || wsub.open !== kind) return;      // closed, or another opened, meanwhile
    if (!list.dataset.filled) {
      // an entry the ledger gained since opens the entities placed under it; To an entity and To an intent, the ledger's kinds of link
      const own = /^n\d+$/.test(kind) ? ((menuKids('NewNoteAdd').find(x => 'n' + x.id === kind) || {}).kids || []) : null;
      const types = own ? [] : d ? ((d.s.kinds.find(k => k.key === (kind === 'entity' ? 'mentions' : 'ideas')) || {}).types || []).filter(t => t.mark) : [];
      list.innerHTML = own ? own.map(u => wrow('data-insline="@' + esc(u.handle) + '"', wic(u.cover) + '<span>' + esc(u.name) + '</span>', u.handle)).join('')
        : types.length ? types.map(t => wrow('data-ins="' + esc(t.mark) + '"', '<code>' + esc(t.mark) + '</code><span>' + esc(t.name) + '</span>', t.handle)).join('')
        : '<p class="wnote">' + Hx('SayTheKindsOfLinkCouldNotBeReadTryAgain2ydr', "The kinds of {link} could not be read. Try again.") + '</p>';
      if ((own || types).length) { list.dataset.filled = '1'; list.dataset.n = String((own || types).length); }
    }
    // beside the menu, over the window, where the screen has room to its right: nothing in the window moves. Where it has not
    // (a phone), under its own line, and the window grows with it. Beside the menu it is one column. It starts at its own
    // line, higher where the screen ends before it does, never higher than the menu (the bar is not covered), and scrolls
    // inside itself beyond that.
    const box = $('wdrop'), edge = box.getBoundingClientRect(), room = w => innerWidth - edge.right - 4 - w - 8 >= 0;
    const side = room(WSUBW);
    add.classList.toggle('side', side);
    list.style.left = ''; list.style.top = ''; list.style.maxHeight = '';
    list.hidden = false;
    if (side) { const line = par.getBoundingClientRect(), top = Math.max(Math.min(edge.top, line.top - 7), Math.min(line.top - 7, innerHeight - 8 - list.offsetHeight));
      list.style.left = (edge.right + 4) + 'px'; list.style.top = top + 'px'; list.style.maxHeight = Math.max(120, innerHeight - 8 - top) + 'px'; }
    else { wdropFit(); wplace(btn); wkeep('grow', list); }
    if (focus) { const first = list.querySelector('[role^="menuitem"]'); if (first) first.focus(); }
  }
  document.addEventListener('scroll', e => { if (wsub.open && $('wadd') && $('wadd').classList.contains('side') && !(e.target.closest && e.target.closest('.wsub'))) subOpen(''); }, true);      // beside the menu it stands over the window: what scrolls under it would leave it behind
  document.addEventListener('mouseover', e => {
    if (!e.target.closest || !window.matchMedia('(hover: hover)').matches) return;
    const add = e.target.closest('#wadd'); if (!add) return;
    const par = e.target.closest('[data-wsub]'), line = !e.target.closest('.wsub') && e.target.closest('#wadd > [role^="menuitem"]');
    if (par) { clearTimeout(wsub.t); if (par.getAttribute('aria-expanded') !== 'true') wsub.t = setTimeout(() => { if (par.matches(':hover')) subOpen(par.dataset.wsub); }, 120); }
    else if (line) { clearTimeout(wsub.t); if (wsub.open) wsub.t = setTimeout(() => { if (line.matches(':hover')) subOpen(''); }, 260); }
    else clearTimeout(wsub.t);                               // inside the second level: it stays
  });
  /* The settings of a form, under the bar of the writing window.
       follows the words   the panel is the settings of a form the intent references. When that reference leaves the words,
                           by the menu or by deleting it, the panel goes to another form the intent still references, or
                           closes. Each setting the intent references is ticked, with its value where it has one.
       a switch            (a setting that takes nothing) is added when pressed, and taken out when pressed again
       takes a value       (a number, words, an address, a day ...): pressing it first asks for the value, right in the
                           panel, with OK and Cancel. Only OK adds the setting, whole, as "@Setting value" on a line of
                           its own. Pressed again it shows its value, to change it or to remove the setting.
     How an AI answers is a panel of the same make (aiAsked, below). */
  const formsOf = () => (((LEDGER.lists || {}).forms || {}).items || []), setsOf = id => refHeld && refHeld.fs ? (refHeld.fs.forms || {})[String(id)] || [] : [];
  const lineOf = (text, handle) => { const m = new RegExp('^[ \\t]*@' + String(handle).replace(/[^A-Za-z0-9_]/g, '') + '(?![A-Za-z0-9_])[ \\t]*(.*)$', 'im').exec(String(text || '')); return m ? m[1].trim() : null; };
  // whole lines that begin with one of these references, taken out of the words
  const linesTake = handles => { const ta = $('ta'); if (!ta || !handles.length) return; const at = ta.selectionStart, low = handles.map(h => String(h).toLowerCase());
    ta.value = ta.value.split('\n').filter(l => { const m = /^[ \t]*@([A-Za-z0-9_]+)/.exec(l); return !(m && low.includes(m[1].toLowerCase())); }).join('\n');
    const caret = Math.min(at, ta.value.length); ta.setSelectionRange(caret, caret); ta.dispatchEvent(new Event('input', { bubbles: true })); clearTimeout(sg.timer); closeSug(); };
  // one entry of a panel: its name, the tick, and what it takes (a data type's name, or its value once it is set)
  const wsetRow = (x, pic) => { const kind = x.kind ? x.kind.name.replace(/^Data\s+/i, '') : '';
    return wrow('data-wset="' + esc(x.handle) + '"', (pic ? wic(x.cover) : '') + '<span>' + esc(x.name) + '</span>' + wsel() + '<small data-kind="' + esc(kind) + '">' + esc(kind) + '</small>', x.handle); };
  /* A form's settings stand inside the form's own line of the list of references under the words. Every
     form the intent references that has settings shows them, for as long as it is referenced, with nothing to close.
       kept             the list of references is written again each time the server reads the words (plan), so a
                        form's settings are one element kept between those times: set aside as the list is written
                        (setsHold) and put back into its form's line after (setsSync), with a value being typed still
                        in it and the keyboard where it was
       before the list  says the form (the server has not answered yet, or could not): right under the list (#wsets) */
  const formSets = new Map();                                 // a form's id → the element of its settings
  let setsTyping = null;                                      // where the keyboard was in a form's settings, as they were set aside
  function setsHold() { const hold = $('wsets'), a = document.activeElement; if (!hold) return;
    if (a && a.closest && a.closest('.wsets.wsin')) setsTyping = a;
    for (const el of formSets.values()) if (el.parentNode !== hold && document.contains(el)) hold.appendChild(el); }
  function setsSync(on, text) {
    const hold = $('wsets'), ta = $('ta'); if (!hold || !ta) return;
    if (!on) { on = aiRefs(ta.value); text = ta.value; }
    const want = formsOf().filter(x => on.has(x.handle.toLowerCase()) && setsOf(x.id).length), asked = aiAsked(on), keep = new Set([...want.map(u => String(u.id)), ...(asked ? ['ai'] : [])]);
    const lineAt = h => document.querySelector('#plan .refl li[data-ref="' + String(h).toLowerCase().replace(/[^a-z0-9_]/g, '') + '"]') || hold;
    const a = document.activeElement, typing = setsTyping || (a && a.closest && a.closest('.wsets.wsin') ? a : null); setsTyping = null;
    for (const [id, el] of formSets) if (!keep.has(id) || !document.contains(el)) { el.remove(); formSets.delete(id); }      // its form left the intent (or the window was closed): gone with it
    for (const u of want) {
      let el = formSets.get(String(u.id));
      if (!el) { el = document.createElement('div'); el.className = 'wsets wsin'; el.dataset.form = String(u.id); el.setAttribute('role', 'group'); el.setAttribute('aria-label', Tx('SayTheSettingsOf6er6', "The settings of {}", u.name));
        el.innerHTML = '<div class="wslist">' + setsOf(u.id).map(x => wsetRow(x)).join('') + '</div><div class="wsval" hidden></div>'; formSets.set(String(u.id), el); }
      const home = lineAt(u.handle);
      if (el.parentNode !== home) home.appendChild(el);
      wsetTicks(el, on, text);
    }
    if (asked) {                                              // how the AI answers, in the line of the first the intent names
      let el = formSets.get('ai'); if (!el) { el = aiPanel(); formSets.set('ai', el); }
      const home = (asked.home && $(asked.home)) || lineAt(asked.at || ''); if (el.parentNode !== home) home.appendChild(el);
      aiTicks(el, on, text, asked);
    }
    const was = hold.hidden; hold.hidden = !hold.children.length;
    if (typing && document.activeElement !== typing && document.contains(typing)) typing.focus({ preventScroll: true });
    if (was !== hold.hidden) wdropFit();
  }
  // the ticks of one panel as the words now stand, each with its value where it has one
  const wsetTicks = (box, on, text) => box.querySelectorAll('[data-wset]').forEach(b => { const is = on.has(b.dataset.wset.toLowerCase()), v = is ? lineOf(text, b.dataset.wset) : null, sm = b.querySelector('small');
    b.classList.toggle('on', is); const m = b.querySelector('.wsel'); if (m) m.hidden = !is;
    if (sm) { sm.textContent = is && v ? v : sm.dataset.kind; sm.classList.toggle('val', !!(is && v)); } });
  /* How the AI an intent asks is to answer it: the AI commands (commands.js), inside the line of that AI in the list of
     references under the words, as a form's settings stand in the form's.
       where         in the line of the first AI the intent names, and it holds for every AI the intent names: the panel says
                     which. A command with no AI beside it is answered by the writer's Default AI, and then the panel
                     stands in the line of that command
       in groups     the menu @AICommandGroups on the ledger, a button for each, which says what is chosen in it. One is
                     open at a time, and says what each of its commands does. A command the ledger places in no group
                     stands in the last
       one of two    of two commands that cannot both hold (`of`: two lengths, say), choosing one takes out the other */
  const aiSetsOf = () => { const held = refHeld && refHeld.fs && Array.isArray(refHeld.fs.ai) && refHeld.fs.ai.length ? refHeld.fs.ai : null, l = (wLists().ai || {}).commands; return held || (l && l.items) || []; };
  const hasRef = (on, h) => on.has(String(h).toLowerCase());
  // the AIs the words name, in the order they name them, and the line the panel stands in; null where the intent asks no AI.
  // The AI a reply is answered by is named by no word: the panel then stands at the top, where the window says who answers,
  // once its member asks for it or the words hold a command
  function aiAsked(on) {
    const order = [...on], cmds = aiSetsOf(); if (!cmds.length) return null;
    const names = aiEntries().filter(u => hasRef(on, u.handle)).sort((a, b) => order.indexOf(a.handle.toLowerCase()) - order.indexOf(b.handle.toLowerCase())), said = cmds.find(x => hasRef(on, x.handle)), one = names[0] || said, by = hearsBy(on);
    if (by && !names.length) return said || draft.how ? { home: 'rehow', names: [by.name] } : null;
    return one ? { at: one.handle, names: [...(by ? [by.name] : []), ...names.map(u => u.name)] } : null;
  }
  /* Who answers a reply (ai.js, whoHears). The rule: the AI you reply to answers, told the whole conversation, and nobody
     else hears it unless you name them.
       the row     every AI of the conversation is a button at the top of the window, and the ones ticked answer. The one
                   whose intent is replied to is ticked from the start. Another, ticked, is referenced in the reply; All ticks
                   every one of them. The first, with its tick taken off, leaves the reference that says a reply is answered
                   only by the AIs it names (`none`, a choice of @AIFollowUps)
       under it    who answers, in words, and the way to say how (the AI commands, aiPanel) */
  const hearsOf = () => (draft.reply && draft.hears) || null;
  const hearsBy = on => { const h = hearsOf(); return h && h.by && !h.off && !hasRef(on, h.none) && !hasRef(on, h.by.handle) ? h.by : null; };      // the one that answers without being named, as the words now stand
  const hearsAll = h => [...(h.by ? [h.by] : []), ...h.others];
  const hearsOn = (u, on) => hasRef(on, u.handle) || hearsBy(on) === u;
  // references put under the words, each on a line of its own, with the caret where it was
  const refAdd = handles => { const ta = $('ta'); if (!ta || !handles.length) return; const at = ta.selectionStart;
    ta.value = ta.value.replace(/\s+$/, '') + '\n' + handles.map(h => '@' + h).join('\n'); ta.setSelectionRange(Math.min(at, ta.value.length), Math.min(at, ta.value.length));
    ta.dispatchEvent(new Event('input', { bubbles: true })); clearTimeout(sg.timer); closeSug(); ta.focus(); };
  function hearsSync(on) {
    const el = $('rewho'), h = hearsOf(); if (!el) return;
    const all = h ? hearsAll(h) : []; el.hidden = !all.length && !(h && h.not); if (el.hidden) return;
    if (el.dataset.of !== draft.reply) { el.dataset.of = draft.reply;
      el.innerHTML = '<div class="rews" role="group" aria-label="' + Hx('SayWhoAnswersThisReply', "Who answers this {reply}") + '">' + all.map(u => '<button type="button" class="rew" data-rew="' + esc(u.handle) + '" aria-pressed="false">' + icon('check') + coverIcon(u.cover, 'robot') + '<span>' + esc(u.name) + '</span></button>').join('')
        + (all.length > 2 ? '<button type="button" class="rew all" data-rewall aria-pressed="false">' + Hx('SayAll2svz', "All {}", n(all.length)) + '</button>' : '') + '</div><p class="rewsay"><span></span> <button type="button" class="linkish" data-rehow aria-expanded="false" aria-controls="rehow">' + Hx('SayHowItAnswers', "How it answers") + '</button></p><div id="rehow"></div>'; }
    const ticked = all.filter(u => hearsOn(u, on)), who = [...ticked, ...aiEntries().filter(u => hasRef(on, u.handle) && !all.some(a => a.handle.toLowerCase() === u.handle.toLowerCase()))].map(u => u.name);
    el.querySelectorAll('[data-rew]').forEach(b => { const is = ticked.some(u => u.handle === b.dataset.rew); b.classList.toggle('on', is); b.setAttribute('aria-pressed', String(is)); });
    const every = el.querySelector('[data-rewall]'); if (every) { const is = ticked.length === all.length; every.classList.toggle('on', is); every.setAttribute('aria-pressed', String(is)); }
    const shut = !!draft.keep && !!draft.pub;      // a reply made public under an intent that is not: no AI is told what everyone who reads the answer may not read (conversation.js)
    const say = who.length ? (h.intents > 1 && !shut ? (who.length > 1 ? Tx('SayAnswerEachToldThisConversationFromItsFirstIn1vpe', "{} answer, each told this {conversation} from its first {intent} on.", namesOf(who)) : Tx('SayAnswersToldThisConversationFromItsFirstInten9ot7', "{} answers, told this {conversation} from its first {intent} on.", who[0]))
        : who.length > 1 ? Tx('SayAnswerYourReply0dp3', "{} answer your {reply}.", namesOf(who)) : Tx('SayAnswersYourReply3g71', "{} answers your {reply}.", who[0])) + (shut ? ' ' + Tx('SayYourReplyIsPublicAndTheIntentsAboveItAreNotS26di', "Your {reply} is public and the {intents} above it are not, so their words are not told.") : '')
      : h.not && !hasRef(on, h.none) ? Tx('SayWroteThatIntentConnectItWithYourOwnKeyAndItA4d1j', "{} wrote that {intent}. Connect it with your own key, and it answers your {reply}.", h.not.name) : Tx('SayNoAIAnswersThisReply9d8o', "No AI answers this {reply}.");
    const out = el.querySelector('.rewsay span'); if (out.textContent !== say) out.textContent = say;
    const how = el.querySelector('[data-rehow]'); how.hidden = !hearsBy(on) || !aiSetsOf().length || aiEntries().some(u => hasRef(on, u.handle)); how.setAttribute('aria-expanded', String(!!draft.how));
  }
  document.addEventListener('click', e => {
    const b = e.target.closest('#rewho [data-rew], #rewho [data-rewall], #rewho [data-rehow]'), ta = $('ta'), h = hearsOf(); if (!b || !ta || !h) return;
    e.preventDefault(); const on = aiRefs(ta.value);
    if (b.matches('[data-rehow]')) { draft.how = !draft.how; if (!draft.how) { const said = aiSetsOf().filter(x => hasRef(on, x.handle)).map(x => x.handle); if (said.length) return refTake(said); } aiSync(); return wdropFit(); }      // closed, it takes the commands with it: the panel says how the answer is asked for as long as one is there
    const all = hearsAll(h), off = all.filter(u => !hearsOn(u, on));
    const tick = us => { const own = us.find(u => u === h.by && !h.off && hasRef(on, h.none)); if (own) refTake([h.none]); const rest = us.filter(u => u !== own); if (rest.length) refAdd(rest.map(u => u.handle)); };
    if (b.matches('[data-rewall]')) return off.length ? tick(off) : refTake(h.others.map(u => u.handle));
    const u = all.find(x => x.handle === b.dataset.rew); if (!u) return;
    if (!hearsOn(u, on)) return tick([u]);
    if (hasRef(on, u.handle)) refTake([u.handle]);
    if (u === h.by && !h.off && !hasRef(aiRefs(ta.value), h.none)) refAdd([h.none]);
  });
  const aiGroups = () => { const cmds = aiSetsOf(), used = new Set(), take = h => { const x = cmds.find(c => c.handle.toLowerCase() === String(h).toLowerCase()); if (!x || used.has(x)) return null; used.add(x); return x; };
    const all = menuKids('AICommandGroups').map(g => ({ key: String(g.id || g.k), name: g.name, cover: g.cover, about: g.about, items: (g.kids || []).map(k => take(k.handle)).filter(Boolean) })), rest = cmds.filter(x => !used.has(x));
    if (rest.length && all.length) all[all.length - 1].items.push(...rest);
    return all.filter(g => g.items.length); };
  // a command: its name, what it does, the value it has where it takes one, and the tick
  const aiRow = x => '<button type="button" role="menuitemcheckbox" aria-checked="false" class="wsrw" data-wset="' + esc(x.handle) + '">' + wic(x.cover) + '<span class="wsn"><b>' + esc(x.name) + '</b><span>' + esc(x.about) + '</span></span><small data-kind=""></small>' + wsel() + '</button>';
  function aiPanel() {
    const el = document.createElement('div'); el.className = 'wsets wsin wsaib'; el.dataset.form = 'ai'; el.setAttribute('role', 'group'); el.setAttribute('aria-label', W('AICommandGroups'));
    el.innerHTML = '<p class="wsaih"></p><div class="wsgs">' + aiGroups().map(g => '<button type="button" class="wsg" data-wsg="' + esc(g.key) + '" aria-expanded="false" title="' + esc(g.about) + '">' + coverIcon(g.cover, 'gear') + '<span>' + esc(g.name) + '</span><b hidden></b></button>').join('') + '</div><div class="wslist" id="wsgl" hidden></div><div class="wsval" hidden></div>';
    return el;
  }
  const wsgOpen = (el, key) => { const list = el.querySelector('.wslist'), g = aiGroups().find(x => x.key === key); setsShut();
    el.dataset.open = g ? key : ''; list.hidden = !g; list.innerHTML = g ? g.items.map(aiRow).join('') : '';
    el.querySelectorAll('.wsg').forEach(b => b.setAttribute('aria-expanded', String(!!g && b.dataset.wsg === key))); };
  // the panel as the words now stand: which AIs it is about, what each group has chosen, and the ticks of the open one
  function aiTicks(el, on, text, asked) {
    const h = el.querySelector('.wsaih'), k = asked.names.length, say = !k ? Tx('SayHowYourDefaultAIAnswers2hga', "How your {Default AI} answers") : k > 3 ? Tx('SayHowTheAIModelsYouAskedAnswer7nmd', "How the {} {AI models} you asked answer", n(k)) : k > 1 ? Tx('SayHowAnswer95xd', "How {} answer", namesOf(asked.names)) : Tx('SayHowAnswers06j4', "How {} answers", asked.names[0]);
    if (h.textContent !== say) h.textContent = say;
    const by = new Map(aiGroups().map(g => [g.key, g.items]));
    el.querySelectorAll('.wsg').forEach(b => { const got = (by.get(b.dataset.wsg) || []).filter(x => hasRef(on, x.handle)).map(x => { const v = x.kind ? lineOf(text, x.handle) : ''; return x.name + (v ? ' ' + v : ''); }), t = b.querySelector('b');
      b.classList.toggle('has', got.length > 0); t.hidden = !got.length; if (t.textContent !== got.join(', ')) t.textContent = got.join(', '); });
    wsetTicks(el, on, text);
    el.querySelectorAll('.wsrw').forEach(b => b.setAttribute('aria-checked', String(b.classList.contains('on'))));
  }
  const setsIn = box => !box ? [] : box.dataset.form === 'ai' ? aiSetsOf() : setsOf(box.dataset.form);
  // what a setting takes, by the data type it is placed under: how it is asked for, and whether what was typed will do
  const SET_KINDS = {
    decimal: { type: 'text', mode: 'decimal', ok: v => /^-?\d+(\.\d+)?$/.test(v), bad: () => Tx('SayEnterANumber', "Enter a number") },
    percent: { type: 'text', mode: 'decimal', ok: v => /^\d+(\.\d+)?%?$/.test(v) && parseFloat(v) <= 100, bad: () => Tx('SayEnterAPercentageFrom0To1002pcl', "Enter a percentage, from 0 to 100"), put: v => v.replace(/%$/, '') },
    url: { type: 'url', hold: 'https://', ok: v => /^https?:\/\/[^\s.]+\.[^\s]+$/i.test(v), bad: () => Tx('SayEnterAWebAddressThatStartsWithHttps31or', "Enter a web address that starts with https://") },
    email: { type: 'email', ok: v => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v), bad: () => Tx('SayEnterAnEmailAddress', "Enter an email address") },
    phonenumber: { type: 'tel', ok: v => /^\+?[\d\s().-]{7,20}$/.test(v) && v.replace(/\D/g, '').length >= 7, bad: () => Tx('SayEnterAPhoneNumber', "Enter a phone number") },
    date: { type: 'date', ok: v => /^\d{4}-\d{2}-\d{2}$/.test(v), bad: () => Tx('SayChooseADay', "Choose a day") },
    time: { type: 'datetime-local', ok: v => /^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}/.test(v), bad: () => Tx('SayChooseADayAndATime', "Choose a day and a time"), put: v => v.replace('T', ' ').slice(0, 16), read: v => String(v).replace(' ', 'T') },
    boolean: { pick: true, ok: v => v === 'yes' || v === 'no', bad: () => Tx('SayChooseYesOrNo', "Choose yes or no") },
    text: { type: 'text', ok: v => v.length > 0 && v.length <= 200, bad: () => Tx('SayEnterUpTo200Characters76k6', "Enter up to 200 characters") } };
  const setKind = x => x && x.kind ? SET_KINDS[String(x.kind.handle || '').toLowerCase()] || SET_KINDS[String(x.kind.name || '').replace(/^Data\s+/i, '').replace(/\s+/g, '').toLowerCase()] || SET_KINDS.text : null;
  // (one value is asked for at a time, in whichever panel its setting is)
  const setsShut = () => document.querySelectorAll('.wsets .wsval').forEach(v => { v.hidden = true; v.innerHTML = ''; v.dataset.set = ''; });
  function setAsk(x, box) {
    const v = box && box.querySelector('.wsval'), ta = $('ta'), k = setKind(x); if (!v || !ta || !k) return;
    setsShut();
    const had = lineOf(ta.value, x.handle), was = had === null ? '' : (k.read ? k.read(had) : had), kindName = x.kind.name.replace(/^Data\s+/i, '');
    v.dataset.set = x.handle; v.hidden = false;
    v.innerHTML = '<div data-wsvalform><label for="wsvin"><b>' + esc(x.name) + '</b><span class="dim">' + esc(x.about || x.says || kindName) + '</span></label><div class="wsrow">'
      + (k.pick ? '<select id="wsvin">' + menuOpts('YesOrNo', was) + '</select>'
        : '<input id="wsvin" type="' + k.type + '"' + (k.mode ? ' inputmode="' + k.mode + '"' : '') + ' placeholder="' + esc(x.kind.sample || k.hold || kindName) + '" value="' + esc(was) + '" autocomplete="off">')
      + '<button type="button" class="btn small" data-wsvok>' + Hx('SayOK7q6c', "OK") + '</button><button type="button" class="btn small line" data-wsvx>' + Hx('SayCancel', "Cancel") + '</button>'
      + (had !== null ? '<button type="button" class="btn small line danger" data-wsvgone>' + Hx('SayRemove', "Remove") + '</button>' : '') + '</div><p class="err" id="wsverr" role="alert" hidden></p></div>';      // (no form of its own: it stands inside the window's form, whose Publish it must never press)
    const inp = $('wsvin'); inp.focus(); if (inp.select) inp.select(); v.scrollIntoView({ block: 'nearest' });
  }
  function setPut(x, raw) {
    const ta = $('ta'), k = setKind(x), err = $('wsverr'), val = String(raw || '').replace(/\s+/g, ' ').trim(); if (!ta || !k) return;
    if (!k.ok(val)) { if (err) { err.textContent = k.bad(); err.hidden = false; } const inp = $('wsvin'); if (inp) inp.focus(); return; }
    const out = '@' + x.handle + ' ' + (k.put ? k.put(val) : val);
    if (lineOf(ta.value, x.handle) !== null) {                // set already: its line is written again with the new value
      const re = new RegExp('^[ \\t]*@' + x.handle.replace(/[^A-Za-z0-9_]/g, '') + '(?![A-Za-z0-9_]).*$', 'im');
      ta.value = ta.value.replace(re, out); ta.dispatchEvent(new Event('input', { bubbles: true })); clearTimeout(sg.timer); closeSug();
    } else insLine(out);
    setsShut();
  }
  document.addEventListener('click', e => {
    const row = e.target.closest('.wsets [data-wset]');
    if (row) { const box = row.closest('.wsets'), x = setsIn(box).find(s => s.handle === row.dataset.wset), ta = $('ta'); if (!x || !ta) return;
      if (sg.open) closeSug();
      if (setKind(x)) return setAsk(x, box);                  // it takes a value: asked for first
      setsShut();
      const on = aiRefs(ta.value), ai = box.dataset.form === 'ai';
      if (on.has(x.handle.toLowerCase())) return ai ? refTake([x.handle]) : linesTake([x.handle]);
      const other = ai && x.of ? aiSetsOf().filter(s => s !== x && s.of === x.of && on.has(s.handle.toLowerCase())).map(s => s.handle) : []; if (other.length) refTake(other);      // one of two that cannot both hold
      return insLine('@' + x.handle); }      // (an AI command is a reference wherever it stands in the words; a form's setting is a line of its own)
    if (e.target.closest('[data-wsvx]')) return setsShut();
    const gone = e.target.closest('[data-wsvgone]');
    if (gone) { const v = gone.closest('.wsval'); if (v && v.dataset.set) linesTake([v.dataset.set]); return setsShut(); }
  });
  const setOk = () => { const v = [...document.querySelectorAll('.wsets .wsval')].find(x => !x.hidden && x.dataset.set), box = v && v.closest('.wsets'), x = box ? setsIn(box).find(s => s.handle === v.dataset.set) : null; if (x) setPut(x, $('wsvin').value); };
  document.addEventListener('click', e => { if (e.target.closest('[data-wsvok]')) setOk(); });
  document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.id === 'wsvin') { e.preventDefault(); e.stopPropagation(); setOk(); } }, true);      // Enter is OK here, never Publish
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && e.target.closest && e.target.closest('.wsets .wsval')) { e.preventDefault(); e.stopPropagation(); setsShut(); } }, true);
  // a form pressed in the menu: added and its settings opened; pressed again, taken out with the settings that were only its own
  function formPick(b) {
    const ta = $('ta'); if (!ta) return;
    const h = b.dataset.insline.slice(1).trim(), on = aiRefs(ta.value), u = formsOf().find(x => String(x.id) === String(b.dataset.wform));
    aiNote('');
    if (on.has(h.toLowerCase())) {
      const others = new Set(formsOf().filter(x => x !== u && on.has(x.handle.toLowerCase())).flatMap(x => setsOf(x.id).map(s => s.handle.toLowerCase())));
      const mine = u ? setsOf(u.id).map(s => s.handle).filter(s => on.has(s.toLowerCase()) && !others.has(s.toLowerCase())) : [];
      refTake([h]); if (mine.length) linesTake(mine);
      return;
    }
    // an intent asks to pick one, or any that apply, never both: the other one leaves the intent
    const PICKS = ['6684', '7231'], twin = u && PICKS.includes(String(u.id)) ? formsOf().find(x => x !== u && PICKS.includes(String(x.id)) && on.has(x.handle.toLowerCase())) : null;
    if (twin) refTake([twin.handle]);
    insLine('@' + h);                                       // (its settings show with it: setsSync, as the words change)
    if (twin) aiNote(Tx('SayAnIntentAsksToPickOneOrToPickSeveralNotBothS38c1', "{An intent} asks to pick one or to pick several, not both. So {} left your {intent}.", twin.name));
  }
  // an AI app's versions open under it, from the number at its right
  const gOpen = (b, open) => { const list = $(b.getAttribute('aria-controls')); if (!list) return;
    if (open && b.closest('#wdrop')) for (const o of b.closest('#wdrop').querySelectorAll('[data-gopen][aria-expanded="true"]')) if (o !== b && !($(o.getAttribute('aria-controls')) || o).contains(b)) gOpen(o, false);      // in the writing window's menu, one at a time
    list.hidden = !open; b.setAttribute('aria-expanded', String(open));
    if (b.closest('#wdrop')) { wdropFit(); wkeep('grow'); }
    if (open && b.closest('#wdrop')) list.scrollIntoView({ block: 'nearest' }); };
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-gopen]');
    if (b) { e.preventDefault(); return gOpen(b, b.getAttribute('aria-expanded') !== 'true'); }
    const drop = e.target.closest('[data-wdrop]');
    if (drop && drop.closest('[data-write]')) { e.preventDefault(); return refDrop(drop, e.detail === 0); }
    const grp = e.target.closest('[data-wsg]');              // a group of what an AI can be asked: opened, or closed again
    if (grp) { e.preventDefault(); const el = grp.closest('.wsets'), ta = $('ta'), key = grp.dataset.wsg; wsgOpen(el, el.dataset.open === key ? '' : key); if (ta) { const on = aiRefs(ta.value), asked = aiAsked(on); if (asked) aiTicks(el, on, ta.value, asked); } return wdropFit(); }
    const box = $('wdrop'); if (!box || box.hidden) return;
    const who = e.target.closest('#wdrop [data-who]');       // who can read the intent: chosen, the menu closes and the button says it
    if (who) { e.preventDefault(); const to = who.dataset.who; refShut(); whoPick(to); return; }
    const page = e.target.closest('#wdrop [data-whopage]');  // the spaces a public intent is for, and back
    if (page) { e.preventDefault(); return whoTurn(page.dataset.whopage, e.detail === 0); }
    const par = e.target.closest('#wdrop [data-wsub]');      // a line of the plus menu that opens a second level: a press opens it, and closes it
    if (par) { e.preventDefault(); clearTimeout(wsub.t); return subOpen(par.getAttribute('aria-expanded') === 'true' ? '' : par.dataset.wsub, e.detail === 0); }
    const item = e.target.closest('#wdrop [role^="menuitem"]'); if (e.target.closest('[data-whoadd], [data-whoonly]')) return;      // a space added or taken out: composer.js, and the menu stays
    // a press anywhere else closes the menu (the Reply menu stays open over the words of the intent, so a reference taken out
    // there is seen unticked here)        (what was pressed and is gone already was inside)
    if (!item) { if (document.contains(e.target) && !e.target.closest('#wdrop') && !e.target.closest('dialog.sheet') && !(box.dataset.kind === 'reply' && e.target.id === 'ta')) refShut(); return; }
    if (box.dataset.kind !== 'reply') refShut();      // the replies stay open: several can be chosen, one after another, each ticked while the intent references it
  });
  // The keyboard in a menu of the bar: the arrows go up and down its lines, right opens a second level and left leaves it,
  // and Escape closes the menu alone, back to its button: the window under it stays open, with what was written in it.
  document.addEventListener('keydown', e => {
    const box = $('wdrop'); if (!box || box.hidden || !e.target.closest) return;
    const inside = e.target.closest('#wdrop'), btn = document.querySelector('[data-wdrop][aria-expanded="true"]');
    // (wherever the keyboard is in the window: a reply just chosen gave it back to the words. The list of names under the words closes first, typing.js)
    if (e.key === 'Escape' && !sg.open && e.target.closest('[data-write]')) { e.preventDefault(); e.stopPropagation(); refShut(); if (btn && (inside || e.target === btn)) btn.focus(); return; }
    if (!inside) return;
    const sub = e.target.closest('.wsub'), par = e.target.closest('[data-wsub]');
    if (e.key === 'ArrowRight' && par) { e.preventDefault(); return subOpen(par.dataset.wsub, true); }
    if (e.key === 'ArrowLeft' && sub) { e.preventDefault(); const p = box.querySelector('[aria-controls="' + sub.id + '"]'); subOpen(''); if (p) p.focus(); return; }
    const page = e.target.closest('.wpage');
    if (page && e.target === whoField(page)) {                 // in the search of the spaces: down goes into the list, Enter takes the first one found
      const found = [...page.querySelectorAll('[data-who]')].filter(x => x.offsetParent !== null);
      if (e.key === 'Enter') { e.preventDefault(); if (found[0]) found[0].click(); }
      else if (e.key === 'ArrowDown' && found[0]) { e.preventDefault(); found[0].focus(); }
      return; }
    // a space: the space bar is its box, right goes down to the spaces under it, left back up to it. And right opens the page of the ones a public intent is for, left leaves it
    const row = e.target.closest('.wspace'), deep = row && row.querySelector('[data-gopen]'), over = row && row.parentNode.closest('.gsub');
    if (row && e.key === ' ') { e.preventDefault(); return row.querySelector('.wtick').click(); }
    if (deep && e.key === 'ArrowRight') { e.preventDefault(); gOpen(deep, true); const first = $(deep.getAttribute('aria-controls')).querySelector('[data-who]'); if (first) first.focus(); return; }
    if (over && e.key === 'ArrowLeft') { e.preventDefault(); const up = box.querySelector('[data-gopen="' + over.id + '"]'); gOpen(up, false); up.closest('.wai').querySelector('[data-who]').focus(); return; }
    if (page && (e.key === 'ArrowRight' ? e.target.closest('.wopen') : e.key === 'ArrowLeft' && page.id === 'wforspace')) { e.preventDefault(); return whoTurn(e.key === 'ArrowRight' ? 'wforspace' : 'wwho', true); }
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    const items = [...(sub || box).querySelectorAll('[role^="menuitem"]:not(.wtick)')].filter(x => x.offsetParent !== null && (sub || !x.closest('.wsub')));
    const at = items.indexOf(e.target.closest('[role^="menuitem"]')); if (at < 0 || !items.length) return;
    e.preventDefault(); items[(at + (e.key === 'ArrowDown' ? 1 : items.length - 1)) % items.length].focus();
  }, true);
