  /* ---------- writing a post ---------- */
  const BLANK = () => ({ text: '', hashtag: '', edit: null, tag: '', poll: null });
  let draft = BLANK();                                      // kept while you move around the site, so a half-written post is not lost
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
    if (!t.q) { sg.items = []; sg.open = true; sg.seq++; box.innerHTML = tip(t.sign === '@' ? Tx('SayTypeANameToFindAUser1qz8', "Type a name to find a user.") : Tx('SayTypeToFindAPostAHashtagNobodyHasYetStartsANe41x9', "Type to find a post. A hashtag nobody has yet starts a new post.")); box.hidden = false; return; }
    const mine = ++sg.seq;
    let items = []; try { items = await get('/api/suggest?sign=' + encodeURIComponent(t.sign) + '&q=' + encodeURIComponent(t.q)) || []; } catch (e) { /* no suggestions this time */ }
    const now = $('ta') && trigger($('ta'));
    if (mine !== sg.seq || !now || now.q !== t.q || now.sign !== t.sign) return;      // a newer keystroke has taken over
    sg.items = items; sg.at = 0; sg.open = true;
    const free = t.sign === '#' && /^[A-Za-z0-9]+$/.test(t.q) && /[A-Za-z]/.test(t.q) && !items.some(i => i.name.toLowerCase() === t.q.toLowerCase());
    box.innerHTML = items.map((i, k) => '<li role="option" id="sug' + k + '" data-k="' + k + '"' + (k === 0 ? ' aria-selected="true"' : '') + '>'
        + (i.sign === '@' ? avatar({ cover: i.cover, name: i.title || i.name }, 's') : '<span class="av s sq">#</span>')
        + '<div><b>' + esc(i.sign === '@' ? i.title || i.name : '#' + i.name) + '</b><span>' + esc(i.sign === '@' ? '@' + i.name : i.title) + '</span></div></li>').join('')
      + (free ? tip(Hx('SayIsFreePublishingStartsItAsANewPost7t5k', "{} is free. Publishing starts it as a new post.", '<b>#' + esc(t.q) + '</b>')) : '')
      + (!items.length && !free ? tip(t.sign === '@' ? Tx('SayNobodyByThatNameItWillStayAsPlainText2z89', "Nobody by that name. It will stay as plain text.") : Tx('SayNoPostByThatName3kjx', "No post by that name.")) : '');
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
    if (!ta.value.trim()) { planSeq++; box.innerHTML = ''; upPreview([]); $('tag').placeholder = Tx('SayChosenFromYourFirstLine0o38', "chosen from your first line"); lockSeen = []; lockSync(''); return; }
    const mine = ++planSeq;
    let r; try { r = await post('/api/preview', { text: fullText(ta.value), edit: draft.edit }); } catch (e) { return; }
    if (mine !== planSeq || !$('plan')) return;
    if (!r.ok) { box.innerHTML = '<p class="warn">' + esc(r.error || Tx('SayThePreviewDidNotLoad', "The preview did not load")) + '</p>'; return; }
    $('tag').placeholder = r.hashtag || Tx('SayChosenFromYourFirstLine0o38', "chosen from your first line");
    lockSeen = r.refs.filter(x => x.limit).map(x => ({ mark: x.prefix + x.sign + x.name, type: x.type })); lockSync(ta.value);
    upPreview(r.refs);
    const made = new Set(r.refs.filter(x => x.creates).map(x => x.name.toLowerCase())).size, links = r.refs.length;
    const added = r.refs.filter(x => x.state === 'new').length, s = (k, word) => '<b>' + k + ' ' + word + (k === 1 ? '' : 's') + '</b>';
    const line = r.editing ? Tx('SaySavingWritesANewVersionOfThePost29yk', "Saving writes a new version of the post{}.", (added || r.removes.length ? ', ' + [added ? 'adds ' + s(added, 'link') : '', r.removes.length ? 'removes ' + s(r.removes.length, 'link') : ''].filter(Boolean).join(' and ') : ' and leaves its ' + s(links, 'link') + ' as they are'))
      : Mx('SayPublishingWrites1PostToTheLedger1ls0', "Publishing writes <b>1 post</b>{} to the ledger{}.", (links ? ' ' + Hx('SayAnd6w2e', "and {}", s(links, 'link')) : ''), (made ? Hx('SayAndStarts3ghx', ", and starts {}", s(made, 'new post')) : ''));
    const item = (x, gone) => '<li' + (gone ? ' class="gone"' : '') + '><code class="mk">' + esc(x.prefix + x.sign) + '</code><div>'
      + (x.creates || gone ? '<b>' + esc(x.sign + x.name) + '</b>' : '<a href="/' + (x.sign === '@' ? '@' : '') + esc(x.name) + '" target="_blank" rel="noopener"><b>' + esc(x.sign + x.name) + '</b></a>') + ' <span class="dim">' + esc(x.type) + '</span>'
      + (gone ? '<em class="out">' + Hx('SayRemoved99zp', "removed") + '</em>' : x.creates ? '<em>' + Hx('SayNewPost1gwa', "new post") + '</em>' : x.state === 'new' ? '<em>' + Hx('SayNewLink5kxp', "new link") + '</em>' : '')
      + (x.value ? '<br><span class="val">' + esc(x.value) + '</span>' : x.title && x.title !== x.name ? '<br><span class="dim">' + esc(x.title) + '</span>' : '') + '</div>'
      + (x.id ? '<code class="dim" title="' + Hx('SayHowTheLedgerStoresIt', "How the ledger stores it") + '">' + esc(x.sign + x.id) + '</code>' : '') + '</li>';
    box.innerHTML = '<p class="sum">' + line + '</p>' + (links || r.removes.length ? '<ul class="refl">' + r.refs.map(x => item(x)).join('') + r.removes.map(x => item(x, true)).join('') + '</ul>' : '')
      + r.problems.map(p => '<p class="warn">' + esc(p) + '</p>').join('')
      + (r.language ? '<p class="hint" data-lang>' + Hx('SayThisReadsAsSoIsReferencedWhenItIsPublishedIf9tzn', "This reads as {}, so {} is referenced when it is published. If that is wrong, reference the right language yourself, or @English.", esc(r.language.name), '<b>@' + esc(r.language.handle) + '</b>') + '</p>' : '')
      + (r.refs.some(x => x.sign === '@' && x.value) ? '<p class="hint">' + Hx('SayAfterAnReferenceThatOpensALineTheRestOfThatL99du', "After an @ reference that opens a line, the rest of that line is kept with the link as well as shown in the post.") + '</p>' : '');
  }
  /* References from the writing bar (Shervin, 9 December). Four buttons beside the upload, each opening one short menu right
     under itself: the links to a user (@), the links to a post (#), the form builder (the poll among its entries) and the
     AI apps with their versions. They replace the one panel that held all four behind three dots. A form's settings are
     not in its menu: they open under the bar once the form is in the text. Every entry is read from the ledger: the marks
     from its type tree, the forms and the AI apps from its own lists. */
  let refRead = null, refHeld = null;
  // What the menus list is kept in this browser as well, so they open at once from the first press, and read afresh behind
  // them each time the page is loaded (Shervin, 10 December): only the marks and the forms' settings, nothing of the member's own.
  // Since 14 December (2:20 am: "all of the post menu, its submenu items, and the information icons need to be preloaded,
  // cached, saved, and instantly available") it is one light read, /api/writemenu, which also says what each entry of every
  // menu is: its information button shows that at once (wiOpen), and the pictures the menus show are loaded ahead (refPics).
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
  const WREF = { user: () => [icon('at'), Tx('SayToAUser', "To a user")], post: () => [icon('hashtag'), Tx('SayToAPost', "To a post")],
    form: () => { const l = (LEDGER.lists || {}).forms; return l && l.items.length ? [coverIcon(l.cover, 'input-text'), l.name] : null; },
    ai: () => { const l = (LEDGER.lists || {}).ai; return l && l.items.length ? [coverIcon(l.cover, 'robot'), l.name] : null; },
    // Projects (Shervin, 17 December 2026, 1:14 pm: "add a projects menu to the post/new post modal ... The menu opens up with
    // all their projects, where they can reference any of their projects to make that post belong to that project"). The
    // button wears the Projects app's own name and picture; the menu lists the projects the member belongs to.
    project: () => { const l = (LEDGER.lists || {}).projects; return l && ME ? [coverIcon(l.cover, 'folder'), l.name] : null; } };
  // the member's own projects, read when the window opens so the menu opens at once, and again after five minutes
  const proj = { at: 0, list: null, read: null };
  const projData = () => {
    if (proj.list && Date.now() - proj.at < 300000) return Promise.resolve(proj.list);
    if (!proj.read) proj.read = get('/api/workspaces').then(r => { proj.read = null; if (r && Array.isArray(r.list)) { proj.list = r.list.filter(w => !w.personal && w.handle); proj.at = Date.now(); } return proj.list; }, () => { proj.read = null; return proj.list; });
    return proj.list ? Promise.resolve(proj.list) : proj.read;      // an older list is shown at once, and read afresh behind it
  };
  // pressed: the project is referenced on a line of its own, and pressed again it leaves the post
  function projPick(b) { const ta = $('ta'), h = b.dataset.insline.slice(1).trim(); if (!ta) return; if (aiRefs(ta.value).has(h.toLowerCase())) refTake([h]); else insLine('@' + h); }
  const refBtns = () => Object.keys(WREF).map(k => { const b = WREF[k](); return !b ? '' : '<button type="button" class="ins wref" data-wdrop="' + k + '" aria-haspopup="true" aria-expanded="false" aria-controls="wdrop" aria-label="' + esc(b[1]) + '" title="' + esc(b[1]) + '">' + b[0] + '</button>'; }).join('');
  const wic = cover => '<span class="wic">' + coverIcon(cover, '') + '</span>';       // an entry's own picture where it can be drawn, in a place of its own so the names line up
  // An entry of the writing bar's menus (Shervin, 12 December): pointing at it opens nothing. What it is waits behind the
  // info button at its right, which says it in a line or two (the user's description, never the whole card): on the pointer
  // over that button, and on a press, so a phone has it too.
  // How long a model has been out (Shervin, 13 December 2026), on the left of the information icon, with the exact date it
  // was released on hovering over it. In days, counted from the day the ledger keeps (@ReleasedOn, UTC).
  const wage = v => { if (!v.released) return ''; const t = Date.parse(v.released + 'T00:00:00Z'); if (isNaN(t)) return '';
    // in days, months and years (13 December, 1:11 and 1:16 pm): "New" on its first day, then 1D, 2D, 3D, then 1M, 2M from a
    // month on, then 1Y, 2Y from a year on. Months and years are counted on the calendar, in UTC, as the day is kept.
    const now = new Date(), r = new Date(t), d = Math.max(0, Math.floor((Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()) - t) / 86400000));
    const months = Math.max(0, (now.getUTCFullYear() - r.getUTCFullYear()) * 12 + now.getUTCMonth() - r.getUTCMonth() - (now.getUTCDate() < r.getUTCDate() ? 1 : 0));
    const said = d < 1 ? Tx('SayNew', "New") : months < 1 ? d + 'D' : months < 12 ? months + 'M' : Math.floor(months / 12) + 'Y';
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
    // a row that stands for a post (a post pinned in the left menu) names it as "#hashtag": what it is, is its title and its own words
    const isPost = handle[0] === '#', name = isPost ? handle.slice(1) : handle;
    // an entry of the writing window's menus: what it is came with the menus (refData), so it is said at once
    const kept = !isPost && refHeld && refHeld.tips ? refHeld.tips[name.toLowerCase()] : null;
    if (kept) { tip.innerHTML = wiSay(kept[0], '@' + name, String(kept[1] || '').trim()); place(); return; }
    const key = (isPost ? '#' : '@') + name.toLowerCase(); let hit = gl.memo.get(key);
    if (!hit || Date.now() - hit.at > 60000) { let r = null, ok = true; try { r = await get('/api/glance?' + (isPost ? 'post=' : 'user=') + encodeURIComponent(name)); } catch (e) { ok = false; } hit = { at: ok ? Date.now() : 0, r }; if (gl.memo.size > 300) gl.memo.clear(); gl.memo.set(key, hit); }
    if (wi.tip !== tip) return;
    const r = hit.r, about = r && (isPost ? r.text : r.bio) ? String(isPost ? r.text : r.bio).trim() : '';
    tip.innerHTML = wiSay(isPost ? (r && r.title && r.title !== '#' + r.post ? r.title : '#' + name) : r && r.name ? r.name : '@' + name, (isPost ? '#' : '@') + name, about);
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
  // The menu of the writing window is as tall as what it holds, a submenu opened in it included, so nothing in it has to
  // be scrolled to (Shervin, 12 December 2026, 4:14 pm). Only where the screen is too short for the window with the whole
  // menu in it does the menu keep to the room there is and scroll inside itself.
  const wdropFit = () => { const box = $('wdrop'), d = box && box.closest('dialog'); if (!box || box.hidden) return;
    box.style.maxHeight = 'none';
    const rest = d ? d.scrollHeight - box.offsetHeight : 0, room = innerHeight - (d && getComputedStyle(d).height === innerHeight + 'px' ? 0 : 24) - rest;
    if (box.scrollHeight > room) box.style.maxHeight = Math.max(room, 200) + 'px'; };
  addEventListener('resize', () => wdropFit());
  /* The AI menu marks what the post references, both ways (Shervin, 13 December 2026, 1:19 pm): "every time one of those AI
     agents is selected ... show a green check mark next to that agent (indicating that agent is referenced within the text
     of the post) ... If the user ... deletes or removes that reference from the post, that check mark ... should
     automatically be removed as well ... Also, put smart logic in that."
       ticked        whatever the words of the post reference, read from the words themselves each time they change
       pressed again a ticked entry is taken out of the post
       @AllAIAgents  asks every AI app the member connected, so choosing it takes the single apps out of the post
       every model   (the entry that asks every model of every app) takes out the apps, their models and @AllAIAgents
       the reverse   an app chosen while one of those two is in the post, or a model while the second is: the member is
                     told it is included already, and chooses between asking only that one and keeping the wider one */
  const wsel = () => '<span class="wsel" hidden>' + icon('check') + '<span class="vh">' + Hx('SayReferencedInYourPost6xq2', "referenced in your post") + '</span></span>';
  const aiRefs = text => new Set((String(text || '').match(/(^|[^A-Za-z0-9_@])@[A-Za-z0-9_]+/g) || []).map(m => m.slice(m.indexOf('@') + 1).toLowerCase()));
  const aiSync = () => { const box = $('wdrop'), ta = $('ta'); if (!ta) return;
    const on = aiRefs(ta.value);
    if (box && !box.hidden && (box.dataset.kind === 'ai' || box.dataset.kind === 'form' || box.dataset.kind === 'project')) {
      box.querySelectorAll('[data-insline]').forEach(b => { const is = on.has(b.dataset.insline.slice(1).trim().toLowerCase()); b.classList.toggle('on', is); const m = b.querySelector('.wsel'); if (m) m.hidden = !is; });
      box.querySelectorAll('.wai').forEach(w => { const g = w.querySelector('.gcount'), sub = w.nextElementSibling; if (g) g.classList.toggle('has', !!sub && sub.classList.contains('gsub') && !!sub.querySelector('[data-insline].on')); });
    }
    setsSync(on, ta.value); choiceSync(on); };
  document.addEventListener('input', e => { if (e.target.id === 'ta') aiSync(); });
  /* The answers of a choice (Shervin, 13 December 2026, 1:32 pm): "Remove the poll functionality ... still have the poll
     functionality, but in the form of single choice or multiple choice. When they ... select single choice or multiple
     choice, you can give them similar options as a poll to create their next post ... They can either reference an
     existing hashtag, or they can type in something new, in which case it would create a hashtag." While a new post
     references Single Choice or Multiple Choice, a list of answers stands under the words: each is new words, which
     become a post of their own, or the #hashtag of a post that exists. When the reference leaves the words the list
     goes with it, and comes back as it was if the reference does. Which of the two forms it is says one or several. */
  // the two forms that pick among answers, as the ledger's list of forms has them today (by their ids, so a rename is followed)
  const choiceForm = multi => formsOf().find(u => Number(u.id) === (multi ? 7231 : 6684)) || { handle: multi ? 'MultipleChoice' : 'SingleChoice', name: multi ? Tx('SayMultipleChoice4fdi', "Multiple Choice") : Tx('SaySingleChoice2153', "Single Choice"), cover: '' };
  function choiceSync(on) {
    if (draft.edit) return;
    const one = choiceForm(false).handle.toLowerCase(), many = choiceForm(true).handle.toLowerCase(), kind = on.has(one) ? 'single' : on.has(many) ? 'multi' : '';
    if (kind && !draft.poll) { draft.poll = draft.pollWas || { options: ['', ''], multi: false }; draft.pollWas = null; draft.poll.multi = kind === 'multi'; redrawIns(); }
    else if (kind && draft.poll && draft.poll.multi !== (kind === 'multi')) { draft.poll.multi = kind === 'multi'; redrawIns(); }
    else if (!kind && draft.poll) { draft.pollWas = draft.poll; draft.poll = null; redrawIns(); }
  }
  const aiNote = text => { const n0 = $('wnote'); if (!n0) return; n0.textContent = text || ''; n0.hidden = !text; wdropFit(); };
  // a line of the post, added where the caret is, on a line of its own
  const insLine = line => { const ta = $('ta'); if (!ta) return; const at = ta.selectionStart, before = ta.value.slice(0, at), after = ta.value.slice(ta.selectionEnd), lead = before && !before.endsWith('\n') ? '\n' : '';
    ta.setRangeText(lead + line + (after.startsWith('\n') ? '' : '\n'), at, ta.selectionEnd, 'end');
    if (/ $/.test(line)) { const caret = at + lead.length + line.length; ta.setSelectionRange(caret, caret); }      // a setting that takes a value: the caret waits after it, on its line
    ta.dispatchEvent(new Event('input', { bubbles: true })); ta.focus(); };
  // these references, taken out of the words of the post: the line goes with one that stood alone on it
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
    const me0 = [...L.items, ...models, ...((L.commands || {}).items || [])].find(u => u.handle.toLowerCase() === low) || { handle: h, name: h };
    aiNote('');
    if (on.has(low)) return refTake([h]);                    // pressed again: out of the post
    const what = u => u === every ? Tx('SayAsksEveryModelOfEveryAIAppYouHaveConnected0ptl', "{} asks every model of every AI app you have connected.", u.name) : Tx('SayAsksEveryAIAppYouHaveConnectedEachWithItsNew3rh3', "{} asks every AI app you have connected, each with its newest model.", u.name);
    if (me0 === all || me0 === every) {
      // the wider one is chosen: what it covers leaves the post, and the member is told
      if (me0 === all && has(every)) return aiNote(Tx('SayIsInYourPostAlreadyAndIncludesThisItAsksEver92zo', "{} is in your post already and includes this: it asks every model of every AI app you have connected.", every.name));
      const gone = (me0 === every ? [...agents, ...models, all] : agents).filter(has);
      if (gone.length) refTake(gone.map(u => u.handle));
      insLine('@' + h);
      if (gone.length) aiNote(what(me0) + ' ' + Tx('SaySoLeftYourPost1pca', "So {} left your post.", namesOf(gone.map(u => u.name))));
      return;
    }
    const isAgent = agents.includes(me0), isModel = models.includes(me0), wide = (isAgent || isModel) && has(every) ? every : isAgent && has(all) ? all : null;
    if (wide) {
      const c = await pickOne(Tx('SayIsAlreadyInYourPostAndItIncludes4130', "{} is already in your post, and it includes {}", wide.name, me0.name), what(wide), Tx('SayRemoveAndAdd17zd', "Remove {} and add {}", wide.name, me0.name), Tx('SayKeepWhichIncludes6eyq', "Keep {}, which includes {}", wide.name, me0.name));
      if (c !== 'a') { if (c === 'b') aiNote(Tx('SayKeptAnswersWithTheRest5edi', "Kept {}: {} answers with the rest.", wide.name, me0.name)); return; }
      refTake([wide.handle]);
    }
    insLine('@' + h);
  }
  // The AI commands, under the AI apps of the menu (Shervin, 13 December 2026, 3:35 pm): "create a new reference list under
  // the AI agents of the new post ... This allows the user to see these special AI references that they can reference".
  // The list is the ledger's own (@AICommands, which @AIApps holds): its name heads the part, its information button says
  // what a command is, and each command under it is referenced, ticked and taken out of the post as every entry of the
  // menu is. What a command does is said by its own user, behind its information button.
  // The AI menu in two columns (Shervin, 14 December 2026, 2:20 am: "load the left and right (call them two columns) and
  // split the AI agents from the AI commands to show side by side ... a little bit more compact ... to make it fit the whole
  // width of the new post modal"): the AI apps on the left, each with its versions under it, and the AI commands on the
  // right, each column headed by its list's own name and information button. Where the window is too narrow for two, the
  // commands stand under the apps (styles.css, .wcols).
  const wcol = (l, id, rows) => !l || !rows ? '' : '<div class="wcol" role="group" aria-labelledby="' + id + '"><div class="wline whead"><span class="wht" id="' + id + '">' + wic(l.cover) + '<span>' + esc(l.name) + '</span></span>'
    + '<button type="button" class="winfo" data-winfo="' + esc(l.handle) + '" aria-label="' + Hx('SayWhatIs6kxw', "What is @{}?", esc(l.handle)) + '" aria-expanded="false">' + icon('circle-info') + '</button></div>' + rows + '</div>';
  const wcmds = l => !l || !l.items || !l.items.length ? '' : wcol(l, 'wgrph', l.items.map(u => wrow('data-insline="@' + esc(u.handle) + '"', wic(u.cover) + '<span>' + esc(u.name) + '</span>' + wsel(), u.handle)).join(''));
  const refShut = () => { wiClose(); const box = $('wdrop'); if (box) box.hidden = true; document.querySelectorAll('[data-wdrop]').forEach(b => b.setAttribute('aria-expanded', 'false')); };
  async function refDrop(btn) {
    const box = $('wdrop'), kind = btn.dataset.wdrop; if (!box) return;
    if (!box.hidden && box.dataset.kind === kind) return refShut();
    const needs = kind === 'user' || kind === 'post', d = needs ? await refData() : refHeld, mine = kind === 'project' ? await projData() : null;
    if ((needs && !d) || !$('wdrop') || !document.contains(btn)) return;
    const emo = $('emo'); if (emo) emo.hidden = true; const sets = $('wsets'); if (sets && kind !== 'form') sets.hidden = true;      // one menu at a time
    const L = LEDGER.lists || {}, pollH = H('Poll');
    let html = '';
    if (kind === 'user' || kind === 'post') html = ((d.s.kinds.find(k => k.key === (kind === 'user' ? 'mentions' : 'ideas')) || {}).types || []).filter(t => t.mark)
      .map(t => wrow('data-ins="' + esc(t.mark) + '"', '<code>' + esc(t.mark) + '</code><span>' + esc(t.name) + '</span>', t.handle)).join('');
    else if (kind === 'project') html = !mine ? '<p class="wnote">' + Hx('SayYourProjectsCouldNotBeReadTryAgain4m7s', "Your projects could not be read. Try again.") + '</p>'
      : !mine.length ? '<p class="wnote">' + Hx('SayYouAreInNoProjectYetMakeOneOrJoinOneIn5xsg', "You are in no project yet. Make one or join one in {}.", '<a href="/' + esc(String(L.projects.handle).toLowerCase()) + '">' + esc(L.projects.name) + '</a>') + '</p>'
      : wcol(L.projects, 'wgrpp', mine.map(w => wrow('data-insline="@' + esc(w.handle) + '"', wic(w.cover) + '<span>' + esc(w.name) + '</span>' + wsel(), w.handle)).join(''));
    else if (kind === 'form') html = '<p class="wnote" id="wnote" role="status" hidden></p>' + L.forms.items.filter(u => u.handle !== pollH && (SITE.paypal || ![26560, 43758].includes(Number(u.id))))      // (Poll is not a form of its own since 13 December: Single Choice and Multiple Choice have its answers)
      .map(u => wrow('data-wform="' + u.id + '" data-insline="@' + esc(u.handle) + '"', wic(u.cover) + '<span>' + esc(u.name) + '</span>' + wsel(), u.handle)).join('')
      // the PayPal forms are offered on a domain that has a PayPal connection of its own (13 December, 1:37 pm); until then it says how
      + (!SITE.paypal && L.forms.items.some(u => [26560, 43758].includes(Number(u.id))) ? '<p class="wnote wpp">' + Hx('SayThePayPalFormsAreOfferedOnceAPayPalConnectio2ym6', "The PayPal forms are offered once a PayPal connection is assigned to {} on the {} page.", esc(SITE.host || SITE.name || ''), '<a href="/projects">' + Hx('SayProjects', "Projects") + '</a>') + '</p>' : '');
    else html = '<p class="wnote" id="wnote" role="status" hidden></p><div class="wcols">' + wcol(L.ai, 'wgrpa', L.ai.items.filter(u => u.role !== 'default' || (ME && ME.aiApps)).map((u, i) => {      // Default AI is listed once the member has one: an AI app connected
      const vs = u.versions || [], id = 'wsub' + i;
      return '<div class="wai">' + wrow('data-insline="@' + esc(u.handle) + '"', wic(u.cover) + '<span>' + esc(u.name) + '</span>' + wsel(), u.handle)
        + (vs.length ? '<button type="button" class="gcount" data-gopen="' + id + '" aria-expanded="false" aria-controls="' + id + '" aria-label="' + Hx('SayTheVersionsOf6i7y', "The versions of {}", esc(u.name)) + '">' + n(vs.length) + icon('chevron-down') + '</button>' : '') + '</div>'
        + (vs.length ? '<div class="gsub" id="' + id + '" hidden>' + vs.map(v => wrow('data-insline="@' + esc(v.handle) + '"', '<span>' + esc(v.name) + '</span>' + wsel(), v.handle, wage(v))).join('') + '</div>' : ''); }).join(''))
      + wcmds(L.ai.commands) + '</div>';
    box.classList.toggle('wide', kind === 'ai');            // the AI menu takes the whole width of the window: two columns (wcol)
    box.innerHTML = html; box.dataset.kind = kind; box.hidden = false; aiSync(); wdropFit();
    document.querySelectorAll('[data-wdrop]').forEach(b => b.setAttribute('aria-expanded', String(b === btn)));
    const row = btn.closest('.row'); box.style.marginLeft = Math.max(0, Math.min(btn.offsetLeft - row.offsetLeft, row.clientWidth - box.offsetWidth)) + 'px';      // right under its button
  }
  /* The settings of a form, under the bar of the writing window (Shervin, 13 December 2026, 1:27 and 1:30 pm).
       follows the words   the panel is the settings of a form the post references. When that reference leaves the words,
                           by the menu or by deleting it, the panel goes to another form the post still references, or
                           closes. Each setting the post references is ticked, with its value where it has one.
       a switch            (a setting that takes nothing) is added when pressed, and taken out when pressed again
       takes a value       (a number, words, an address, a day ...): pressing it first asks for the value, right in the
                           panel, with OK and Cancel. Only OK adds the setting, whole, as "@Setting value" on a line of
                           its own. Pressed again it shows its value, to change it or to remove the setting. */
  const formsOf = () => (((LEDGER.lists || {}).forms || {}).items || []), setsOf = id => refHeld && refHeld.fs ? (refHeld.fs.forms || {})[String(id)] || [] : [];
  const lineOf = (text, handle) => { const m = new RegExp('^[ \\t]*@' + String(handle).replace(/[^A-Za-z0-9_]/g, '') + '(?![A-Za-z0-9_])[ \\t]*(.*)$', 'im').exec(String(text || '')); return m ? m[1].trim() : null; };
  // whole lines that begin with one of these references, taken out of the words
  const linesTake = handles => { const ta = $('ta'); if (!ta || !handles.length) return; const at = ta.selectionStart, low = handles.map(h => String(h).toLowerCase());
    ta.value = ta.value.split('\n').filter(l => { const m = /^[ \t]*@([A-Za-z0-9_]+)/.exec(l); return !(m && low.includes(m[1].toLowerCase())); }).join('\n');
    const caret = Math.min(at, ta.value.length); ta.setSelectionRange(caret, caret); ta.dispatchEvent(new Event('input', { bubbles: true })); clearTimeout(sg.timer); closeSug(); };
  function refSets(id) {
    const box = $('wsets'), u = formsOf().find(x => String(x.id) === String(id)), list = u ? setsOf(id) : [];
    if (!box) return;
    if (!u || !list.length) { box.hidden = true; box.dataset.form = ''; return; }
    const drop = $('wdrop'); if (drop && box.previousElementSibling === drop) drop.parentNode.insertBefore(box, drop);      // above the menu, so it is seen with the menu open
    box.dataset.form = String(u.id);
    box.innerHTML = '<div class="wshead">' + coverIcon(u.cover, '') + '<b>' + esc(u.name) + '</b><span class="dim">' + Hx('SayItsSettingsAddTheOnesYouWant4i55', "Its settings: add the ones you want.") + '</span><button type="button" class="ins" data-wsetsx aria-label="' + Hx('SayClose', "Close") + '">' + icon('times') + '</button></div><div class="wslist">'
      + list.map(x => wrow('data-wset="' + esc(x.handle) + '"', '<span>' + esc(x.name) + '</span>' + wsel() + '<small data-kind="' + esc(x.kind ? x.kind.name.replace(/^Data\s+/i, '') : '') + '">' + esc(x.kind ? x.kind.name.replace(/^Data\s+/i, '') : '') + '</small>', x.handle)).join('') + '</div><div class="wsval" id="wsval" hidden></div>';
    box.hidden = false; const ta = $('ta'); if (ta) setsSync(aiRefs(ta.value), ta.value);
  }
  // the panel as the words now stand
  function setsSync(on, text) {
    const box = $('wsets'); if (!box || box.hidden || !box.dataset.form) return;
    const u = formsOf().find(x => String(x.id) === box.dataset.form);
    if (!u || !on.has(u.handle.toLowerCase())) {            // its form left the post: another the post references, or nothing
      const order = [...String(text).matchAll(/(^|[^A-Za-z0-9_@])@([A-Za-z0-9_]+)/g)].map(m => m[2].toLowerCase());
      const next = formsOf().filter(x => on.has(x.handle.toLowerCase()) && setsOf(x.id).length).sort((a, b) => order.lastIndexOf(b.handle.toLowerCase()) - order.lastIndexOf(a.handle.toLowerCase()))[0];
      if (next) return refSets(next.id);
      box.hidden = true; box.dataset.form = ''; box.innerHTML = ''; wdropFit(); return;
    }
    box.querySelectorAll('[data-wset]').forEach(b => { const is = on.has(b.dataset.wset.toLowerCase()), v = is ? lineOf(text, b.dataset.wset) : null, sm = b.querySelector('small');
      b.classList.toggle('on', is); const m = b.querySelector('.wsel'); if (m) m.hidden = !is;
      if (sm) { sm.textContent = is && v ? v : sm.dataset.kind; sm.classList.toggle('val', !!(is && v)); } });
  }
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
  const setsShut = () => { const v = $('wsval'); if (v) { v.hidden = true; v.innerHTML = ''; v.dataset.set = ''; } };
  function setAsk(x) {
    const v = $('wsval'), ta = $('ta'), k = setKind(x); if (!v || !ta || !k) return;
    const had = lineOf(ta.value, x.handle), was = had === null ? '' : (k.read ? k.read(had) : had), kindName = x.kind.name.replace(/^Data\s+/i, '');
    v.dataset.set = x.handle; v.hidden = false;
    v.innerHTML = '<div data-wsvalform><label for="wsvin"><b>' + esc(x.name) + '</b><span class="dim">' + esc(x.about || x.says || kindName) + '</span></label><div class="wsrow">'
      + (k.pick ? '<select id="wsvin"><option value="yes"' + (was === 'yes' ? ' selected' : '') + '>' + Hx('SayYes', "Yes") + '</option><option value="no"' + (was === 'no' ? ' selected' : '') + '>' + Hx('SayNo', "No") + '</option></select>'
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
    const row = e.target.closest('#wsets [data-wset]');
    if (row) { const box = $('wsets'), x = setsOf(box.dataset.form).find(s => s.handle === row.dataset.wset), ta = $('ta'); if (!x || !ta) return;
      if (sg.open) closeSug();
      if (setKind(x)) return setAsk(x);                       // it takes a value: asked for first
      setsShut(); return aiRefs(ta.value).has(x.handle.toLowerCase()) ? linesTake([x.handle]) : insLine('@' + x.handle); }
    if (e.target.closest('[data-wsvx]')) return setsShut();
    const gone = e.target.closest('[data-wsvgone]');
    if (gone) { const v = $('wsval'); if (v && v.dataset.set) linesTake([v.dataset.set]); return setsShut(); }
  });
  const setOk = () => { const box = $('wsets'), v = $('wsval'), x = box && v ? setsOf(box.dataset.form).find(s => s.handle === v.dataset.set) : null; if (x) setPut(x, $('wsvin').value); };
  document.addEventListener('click', e => { if (e.target.closest('[data-wsvok]')) setOk(); });
  document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.id === 'wsvin') { e.preventDefault(); e.stopPropagation(); setOk(); } }, true);      // Enter is OK here, never Publish
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && e.target.closest && e.target.closest('#wsval')) { e.preventDefault(); e.stopPropagation(); setsShut(); } }, true);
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
    // a post asks to pick one, or any that apply, never both: the other one leaves the post
    const PICKS = ['6684', '7231'], twin = u && PICKS.includes(String(u.id)) ? formsOf().find(x => x !== u && PICKS.includes(String(x.id)) && on.has(x.handle.toLowerCase())) : null;
    if (twin) refTake([twin.handle]);
    insLine('@' + h);
    if (u) refSets(u.id);
    if (twin) aiNote(Tx('SayAPostAsksToPickOneOrToPickSeveralNotBothSoLe3iz4', "A post asks to pick one or to pick several, not both. So {} left your post.", twin.name));
  }
  // an AI app's versions open under it, from the number at its right
  const gOpen = (b, open) => { const list = $(b.getAttribute('aria-controls')); if (!list) return;
    if (open && b.closest('#wdrop')) for (const o of b.closest('#wdrop').querySelectorAll('[data-gopen][aria-expanded="true"]')) if (o !== b) gOpen(o, false);      // in the writing window's menu, one at a time
    list.hidden = !open; b.setAttribute('aria-expanded', String(open));
    if (b.closest('#wdrop')) wdropFit();
    if (open && b.closest('#wdrop')) list.scrollIntoView({ block: 'nearest' }); };
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-gopen]');
    if (b) { e.preventDefault(); return gOpen(b, b.getAttribute('aria-expanded') !== 'true'); }
    const drop = e.target.closest('[data-wdrop]');
    if (drop && drop.closest('[data-write]')) { e.preventDefault(); return refDrop(drop); }
    if (e.target.closest('[data-wsetsx]')) { const s = $('wsets'); if (s) s.hidden = true; return; }
    const box = $('wdrop'); if (!box || box.hidden) return;
    const item = e.target.closest('#wdrop [role="menuitem"]');
    if (!item) { if (document.contains(e.target) && !e.target.closest('#wdrop') && !e.target.closest('dialog.sheet') && !((box.dataset.kind === 'ai' || box.dataset.kind === 'form' || box.dataset.kind === 'project') && (e.target.id === 'ta' || e.target.closest('#wsets')))) refShut(); return; }      // (what was pressed and is gone already, a button of the settings, was inside)        // a press anywhere else closes the menu (the AI apps stay open over the words of the post, so a reference taken out there is seen unticked here)
    if (box.dataset.kind !== 'ai' && box.dataset.kind !== 'form' && box.dataset.kind !== 'project') refShut();      // the AI apps, the forms and the projects stay open: several can be chosen, one after another, each ticked while the post references it
  });

