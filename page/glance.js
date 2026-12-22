  /* ---------- a glance: the card that opens over a reference ----------
     Resting the pointer on an @user or a #post anywhere (or reaching it with the keyboard) opens a small card: who or what
     it is, and its numbers. Each number is a button that opens its first eight, as everywhere else, so a reader can look
     at a user's followers or a post's replies without leaving the page they are reading. */
  const gl = { box: null, for: null, wait: 0, gone: 0, memo: new Map() };
  const glClose = () => { clearTimeout(gl.wait); clearTimeout(gl.gone); if (gl.box) { if (peekBox && gl.box.contains(document.querySelector('[data-peek][aria-expanded=true]'))) peekClose(); gl.box.remove(); gl.box = null; gl.for = null; } };
  const glHolds = () => !!gl.box && (gl.box.matches(':hover') || (!!gl.for && gl.for.matches(':hover')) || (!!peekBox && gl.box.contains(document.querySelector('[data-peek][aria-expanded=true]'))));      // a list opened from the card keeps the card
  const glLater = () => { clearTimeout(gl.gone); gl.gone = setTimeout(() => { if (!glHolds()) glClose(); }, 260); };
  const APP_HANDLES = () => new Set([...Object.keys(APP_VIEWS).map(v => urlOf(v).slice(1)), ...['Post', 'Profile'].map(h => String(H(h)).toLowerCase())]);
  // what can be glanced at: a reference in a text (its link says which), and anything that names its subject in data-glance
  const glName = a => a.dataset.glance ? (a.dataset.glance[0] === '@' ? '/' + a.dataset.glance : '/' + a.dataset.glance.slice(1)) : a.getAttribute('href');
  const glRef = t => { const a = t && t.closest && t.closest('a.at[href^="/@"], a.tag[href^="/"], [data-glance]'); if (!a || a.closest('.glance, .peek, #nav')) return null; return /^\/@?[A-Za-z0-9_]+$/.test(glName(a)) ? a : null; };
  // every link group a user or a post has with anything in it, by the ledger's own names, each leading to that list
  const glGroups = (groups, hrefOf) => !groups || !groups.length ? '' : '<div class="glgroups">' + groups.map(g => '<a href="' + hrefOf(g.key) + '"><b>' + n(g.count) + '</b> ' + esc(g.name) + '</a>').join('') + '</div>';
  function glHtml(r) {
    if (!r) return '<p class="dim">' + Hx('SayThisIsNoLongerOnTheLedger4zcr', "This is no longer on the ledger.") + '</p>';
    if (r.closed) return '<p class="dim">' + icon('lock') + ' ' + Hx('SayIsOpenToSomeMembersOnly8bor', "#{} is open to some members only.", esc(r.post)) + '</p>';
    if (r.user) return '<a class="glhead" href="/@' + esc(r.user) + '">' + avatar({ cover: r.cover, name: r.name, handle: r.user }) + '<span><b>' + esc(r.name) + '</b><small>@' + esc(r.user) + '</small></span></a>'
      + (r.bio ? '<p class="glbio">' + rich(r.bio, []).html + '</p>' : '') + glGroups(r.groups, k => '/@' + esc(r.user) + '?tab=' + encodeURIComponent(k));
    const body = rich(r.text, r.known, undefined, undefined, undefined, undefined, r.post), pic = (r.files || [])[0];
    return '<a class="glhead" href="/@' + esc(r.author.handle) + '">' + avatar(r.author) + '<span><b>' + esc(r.author.name || r.author.handle) + '</b><small>@' + esc(r.author.handle) + ' · ' + ago(r.time) + '</small></span></a>'
      + '<a class="gltitle" href="/' + esc(r.post) + '"><b>' + esc(r.title) + '</b><small>#' + esc(r.post) + '</small></a>'
      + (r.text ? '<p class="glbio">' + body.html + '</p>' : '') + (pic && pic.kind !== 'video' ? '<img class="glpic" src="' + esc(pic.url) + '" alt="" loading="lazy">' : '')
      + (r.starts && r.counts.next ? '<div class="acts gls"><span class="actg">' + seqBtn(r.post, r.counts.next, r.shape) + '</span></div>' : '') + glGroups(r.groups, k => '/' + esc(r.post) + '?links=' + encodeURIComponent(k));
  }
  async function glOpen(a) {
    if (gl.for === a && gl.box) return;
    glClose();
    const href = glName(a), user = href.startsWith('/@'), name = href.slice(user ? 2 : 1), key = (user ? '@' : '#') + name.toLowerCase();
    if (!user && APP_HANDLES().has(name.toLowerCase())) return;                // a link to an app's page is not a post
    const box = document.createElement('div'); box.className = 'glance'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', (user ? '@' : '#') + name);
    box.innerHTML = '<p class="dim">' + Hx('SayLoading7x3t', "Loading…") + '</p>';
    const over = a.closest('dialog[open]'); (over || document.body).appendChild(box); if (over) box.style.position = 'fixed';
    gl.box = box; gl.for = a;
    const place = () => { const r = a.getBoundingClientRect(), w = box.offsetWidth, h = box.offsetHeight; let x = Math.min(window.innerWidth - w - 8, Math.max(8, r.left)), y = r.bottom + 6; if (y + h > window.innerHeight - 8 && r.top - h - 6 > 8) y = r.top - h - 6;
      box.style.left = (x + (over ? 0 : window.scrollX)) + 'px'; box.style.top = (y + (over ? 0 : window.scrollY)) + 'px'; };
    place();
    box.addEventListener('mouseenter', () => clearTimeout(gl.gone)); box.addEventListener('mouseleave', glLater);
    let hit = gl.memo.get(key);
    if (!hit || Date.now() - hit.at > 60000) { let r = null, ok = true; try { r = await get('/api/glance?' + (user ? 'user=' : 'post=') + encodeURIComponent(name)); } catch (e) { ok = false; } hit = { at: ok ? Date.now() : 0, r }; if (gl.memo.size > 300) gl.memo.clear(); gl.memo.set(key, hit); }
    if (gl.box !== box) return;
    box.innerHTML = glHtml(hit.r);
    if (over) box.querySelectorAll('a[href]').forEach(l => { l.target = '_blank'; l.rel = 'noopener'; });      // over a window (a post being written, a walk) nothing in the card may take the reader away from it
    place();
  }
  document.addEventListener('mouseover', e => {
    if (!window.matchMedia('(hover: hover)').matches) return;
    const a = glRef(e.target);
    if (!a) { if (gl.box && !e.target.closest('.glance, .peek') && !(gl.for && gl.for.contains(e.target))) glLater(); return; }      // the page may have been drawn again under the card, taking away the link it opened from
    clearTimeout(gl.gone); if (gl.for === a) return;
    clearTimeout(gl.wait); gl.wait = setTimeout(() => { if (a.matches(':hover') && document.contains(a)) glOpen(a); }, 380);
  });
  document.addEventListener('mouseout', e => { const a = glRef(e.target); if (a) { clearTimeout(gl.wait); if (gl.for === a) glLater(); } });
  // On a phone nothing can rest on a reference: holding it opens the same card, and letting go does not follow the link
  // (Shervin, 22 December 2026, 1:27 pm: what a reference shows "besides its card when I rest on it")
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

