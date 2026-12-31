  // https://mench.com/@3898679 Interface
  /* ---------- a glance: the card that opens over a reference ----------
     Resting the pointer on an @entity or a #intent anywhere (or reaching it with the keyboard) opens a small card: who or what
     it is, and its numbers. Each number is a button that opens its first eight, as everywhere else, so a reader can look
     at an entity's followers or an intent's replies without leaving the page they are reading. */
  const gl = { box: null, for: null, wait: 0, gone: 0, memo: new Map() };
  const glKnow = [], glKnown = key => { for (const f of glKnow) { const r = f(key); if (r) return r; } return null; };      // what a page that lists many of them knows already of one, by its reference in small letters: it stands in the card at once, and the rest once Mench has said it
  const glClose = () => { clearTimeout(gl.wait); clearTimeout(gl.gone); if (gl.box) { if (peekBox && gl.box.contains(document.querySelector('[data-peek][aria-expanded=true]'))) peekClose(); gl.box.remove(); gl.box = null; gl.for = null; } };
  const glHolds = () => !!gl.box && (gl.box.matches(':hover') || (!!gl.for && gl.for.matches(':hover')) || (!!peekBox && gl.box.contains(document.querySelector('[data-peek][aria-expanded=true]'))));      // a list opened from the card keeps the card
  const glLater = () => { clearTimeout(gl.gone); gl.gone = setTimeout(() => { if (!glHolds()) glClose(); }, 260); };
  const APP_HANDLES = () => new Set([...Object.keys(APP_VIEWS).map(v => appPath(v).slice(1)), ...['Post', 'Profile'].map(h => String(H(h)).toLowerCase())]);
  // what can be glanced at: a reference in a text (its link says which), and anything that names its subject in data-glance
  const glName = a => a.dataset.glance ? (a.dataset.glance[0] === '@' ? '/' + a.dataset.glance : '/' + a.dataset.glance.slice(1)) : a.getAttribute('href');
  const glKey = a => { const to = glName(a), entity = to.startsWith('/@'); return (entity ? '@' : '#') + to.slice(entity ? 2 : 1).toLowerCase(); };
  const glRef = t => { const a = t && t.closest && t.closest('a.at[href^="/@"], a.tag[href^="/"], [data-glance]'); if (!a || a.closest('.glance, .peek, #nav')) return null; return /^\/@?[A-Za-z0-9_]+$/.test(glName(a)) ? a : null; };
  // every link group an entity or an intent has with anything in it, by Mench's own names, each leading to that list
  const glGroups = (groups, hrefOf) => !groups || !groups.length ? '' : '<div class="glgroups">' + groups.map(g => '<a href="' + hrefOf(g.key) + '"><b>' + n(g.count) + '</b> ' + esc(g.name) + '</a>').join('') + '</div>';
  function glHtml(r) {
    if (!r) return '<p class="dim">' + Hx('SayThisIsNoLongerOnMench5aj9', "This is no longer on {Mench}.") + '</p>';
    if (r.closed) return '<p class="dim">' + icon('lock') + ' ' + Hx('SayIsOpenToSomeMembersOnly8bor', "#{} is open to some {members} only.", esc(r.intent)) + '</p>';
    if (r.entity) return '<a class="glhead" href="/@' + esc(r.entity) + '">' + avatar({ cover: r.cover, name: r.name, handle: r.entity }) + '<span><b>' + esc(r.name) + '</b><small>@' + esc(r.entity) + '</small></span></a>'
      + (r.bio ? '<p class="glbio">' + rich(r.bio, []).html + '</p>' : '') + glGroups(r.groups, k => '/@' + esc(r.entity) + '?tab=' + encodeURIComponent(k));
    const body = rich(r.text, r.known, undefined, undefined, undefined, undefined, r.intent), pic = (r.files || [])[0];
    return '<a class="glhead" href="/@' + esc(r.author.handle) + '">' + avatar(r.author) + '<span><b>' + esc(r.author.name || r.author.handle) + '</b><small>@' + esc(r.author.handle) + ' · ' + ago(r.time) + '</small></span></a>'
      + '<a class="gltitle" href="/' + esc(r.intent) + '"><b>' + esc(r.title) + '</b><small>#' + esc(r.intent) + '</small></a>'
      + (r.text ? '<p class="glbio">' + body.html + '</p>' : '') + (pic && pic.kind === 'photo' ? '<img class="glpic" src="' + esc(pic.url) + '" alt="" loading="lazy">' : '')
      + (r.starts && r.counts.next ? '<div class="acts gls"><span class="actg">' + seqBtn(r.intent, r.counts.next, r.shape) + '</span></div>' : '') + glGroups(r.groups, k => '/' + esc(r.intent) + '?links=' + encodeURIComponent(k));
  }
  async function glOpen(a) {
    if (gl.for === a && gl.box) return;
    glClose();
    const href = glName(a), entity = href.startsWith('/@'), name = href.slice(entity ? 2 : 1), key = glKey(a);
    if (!entity && APP_HANDLES().has(name.toLowerCase())) return;                // a link to an app's page is not an intent
    const box = document.createElement('div'); box.className = 'glance'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', (entity ? '@' : '#') + name);
    const now = glKnown(key); box.innerHTML = now ? glHtml(now) : '<p class="dim">' + Hx('SayLoading7x3t', "Loading…") + '</p>';
    const over = a.closest('dialog[open]'); (over || document.body).appendChild(box); if (over) box.style.position = 'fixed';
    gl.box = box; gl.for = a;
    const place = () => { const r = a.getBoundingClientRect(), w = box.offsetWidth, h = box.offsetHeight; let x = Math.min(window.innerWidth - w - 8, Math.max(8, r.left)), y = r.bottom + 6; if (y + h > window.innerHeight - 8 && r.top - h - 6 > 8) y = r.top - h - 6;
      box.style.left = (x + (over ? 0 : window.scrollX)) + 'px'; box.style.top = (y + (over ? 0 : window.scrollY)) + 'px'; };
    place();
    box.addEventListener('mouseenter', () => clearTimeout(gl.gone)); box.addEventListener('mouseleave', glLater);
    let hit = gl.memo.get(key);
    if (!hit || Date.now() - hit.at > 60000) { let r = null, ok = true; try { r = await get('/api/glance?' + (entity ? 'entity=' : 'intent=') + encodeURIComponent(name)); } catch (e) { ok = false; } hit = { at: ok ? Date.now() : 0, r }; if (gl.memo.size > 300) gl.memo.clear(); gl.memo.set(key, hit); }
    if (gl.box !== box) return; if (!hit.at) { if (!now) glClose(); return; }      // (not read: what was known stays)
    box.innerHTML = glHtml(hit.r);
    if (over) box.querySelectorAll('a[href]').forEach(l => { l.target = '_blank'; l.rel = 'noopener'; });      // over a window (an intent being written, a walk) nothing in the card may take the reader away from it
    place();
  }
  document.addEventListener('mouseover', e => {
    if (!window.matchMedia('(hover: hover)').matches) return;
    const a = glRef(e.target);
    if (!a) { if (gl.box && !e.target.closest('.glance, .peek') && !(gl.for && gl.for.contains(e.target))) glLater(); return; }      // the page may have been drawn again under the card, taking away the link it opened from
    clearTimeout(gl.gone); if (gl.for === a) return;
    clearTimeout(gl.wait); gl.wait = setTimeout(() => { if (a.matches(':hover') && document.contains(a)) glOpen(a); }, glKnown(glKey(a)) ? 220 : 380);
  });
  document.addEventListener('mouseout', e => { const a = glRef(e.target); if (a) { clearTimeout(gl.wait); if (gl.for === a) glLater(); } });
  // On a phone nothing can rest on a reference: holding it opens the same card, and letting go does not follow the link
  const hold = { wait: 0, x: 0, y: 0, on: null, box: null }, holdOff = () => { clearTimeout(hold.wait); hold.wait = 0; };
  document.addEventListener('pointerdown', e => { holdOff(); hold.on = null; const a = e.pointerType === 'touch' && e.isPrimary ? glRef(e.target) : null; if (!a) return;
    hold.x = e.clientX; hold.y = e.clientY; hold.wait = setTimeout(() => { hold.wait = 0; if (document.contains(a)) { hold.on = a; glOpen(a); hold.box = gl.box; } }, 420); });
  document.addEventListener('pointermove', e => { if (hold.wait && Math.hypot(e.clientX - hold.x, e.clientY - hold.y) > 10) holdOff(); });
  for (const t of ['pointerup', 'pointercancel', 'scroll']) document.addEventListener(t, holdOff, true);
  document.addEventListener('contextmenu', e => { if (hold.wait || (hold.on && hold.on.contains(e.target))) e.preventDefault(); });
  document.addEventListener('click', e => { const a = hold.on; hold.on = null;
    if (a && a.contains(e.target)) { e.preventDefault(); e.stopImmediatePropagation(); }
    else if (hold.box && hold.box === gl.box && !e.target.closest('.glance, .peek')) { e.preventDefault(); e.stopImmediatePropagation(); glClose(); } }, true);      // (a tap beside a card a finger opened closes it, and does nothing else)
  document.addEventListener('focusin', e => { if (hold.on && hold.on.contains(e.target)) return; const a = glRef(e.target); if (a && a.matches(':focus-visible')) glOpen(a); else if (gl.box && !e.target.closest('.glance, .peek')) glClose(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && gl.box && !peekBox) glClose(); });
  window.addEventListener('popstate', glClose);
  document.addEventListener('click', e => {                 // the eye at the end of a row: the same card, for a screen with nothing to hover with
    const eye = e.target.closest('[data-eye]'); if (!eye) return;
    e.preventDefault(); e.stopPropagation();
    const of = eye.parentElement.querySelector('[data-glance]'); if (!of) return;
    if (gl.for === of && gl.box) glClose(); else glOpen(of);
  }, true);
  document.addEventListener('click', e => { if (e.target.closest('[data-eye]')) return; if (gl.box && !e.target.closest('.glance, .peek')) glClose(); else if (gl.box && e.target.closest('.glance a, .glance [data-seq]')) setTimeout(glClose, 0); }, true);
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-peek]');
    if (b) { if (sel.on) return; e.preventDefault(); e.stopPropagation(); return peekOpen(b); }
    if (peekBox && !e.target.closest('.peek')) peekClose(); else if (peekBox && e.target.closest('.peek a')) peekClose();
  }, true);
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && peekBox) { const b = document.querySelector('[data-peek][aria-expanded=true]'); peekClose(); if (b) b.focus(); } });
  // inside a row that is itself a link the number cannot be a button (a button may not stand inside a link), so there it is
  // a span that behaves as one: reached with Tab, pressed with Enter or the space bar
  const peekBtn = (c, inner, label, inLink) => '<' + (inLink ? 'span role="button" tabindex="0"' : 'button type="button"') + ' class="pk" data-peek="' + esc(JSON.stringify(c)) + '" aria-haspopup="dialog" aria-expanded="false" aria-label="' + esc(label) + '" title="' + esc(label) + '">' + inner + '</' + (inLink ? 'span' : 'button') + '>';
  document.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches && e.target.matches('span[data-peek]')) { e.preventDefault(); e.stopPropagation(); peekOpen(e.target); } }, true);
  /* ---------- an information button: what an entry of a menu is ----------
     A button with an i at the end of a row (data-winfo: a handle, or "#hashtag"), in the menus of the window New and in the Left Menu Editor: resting on it, or a press, says the entry's name
     and a line or two of what it is. What the menus of New hold came with them (wi.tips, apps/44403.page.js) and is said at once. */
  const wi = { tip: null, for: null, wait: 0, tips: {} };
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
    const kept = !isIntent && wi.tips[name.toLowerCase()];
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
