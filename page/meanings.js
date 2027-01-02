  // https://mench.com/@7780728 Terminology
  /* ---------- what a word of Mench means, where it stands ----------
     A word that Mench has an entity for (intent, entity, project, loop) says what it means wherever the site itself says it: resting the pointer on it opens the card of that entity, as over a reference
     (page/glance.js), and so does holding it on a phone. Which words those are is read from Mench the first time a word is rested on: the entities under @Terminology, each by what it is called today, in one
     and in several. So a word somebody places there is explained from then on, and one that is renamed is found by its new name. What people wrote themselves is left alone (the words of an intent, a message),
     and so is whatever is pressed or typed into: MEAN_NOT. The word gets a span of its own only once it is rested on, so nothing is looked for while a page is drawn. */
  const MEAN_NOT = 'a, button, input, textarea, select, option, label, summary, h1, code, pre, nav, th, [contenteditable], [role=button], [role=tab], [role=menuitem], .text, .msg, .glance, .peek, .mw, #nav';
  const mean = { words: null, asked: null, wait: 0, hold: 0, x: 0, y: 0 };
  // an English word in one: projects, entities, addresses (what no rule gives is found by its name in several)
  const meanOne = w => (/ies$/.test(w) ? w.slice(0, -3) + 'y' : /(ss|sh|ch|x|z)es$/.test(w) ? w.slice(0, -2) : /[^s]s$/.test(w) ? w.slice(0, -1) : w);
  // which entity a word stands for: two words that are one thing (an AI model, a left menu) before one. → { handle, from, to } in the words around it, or null
  const meanFind = (words, around, k) => { const low = i => String(around[i] || '').toLowerCase(), one = w => words.get(w) || words.get(meanOne(w));
    for (const [from, to] of [[k - 1, k], [k, k + 1]]) if (around[from] && around[to]) { const h = one(low(from) + ' ' + low(to)); if (h) return { handle: h, from, to }; }
    const h = low(k).length > 2 ? one(low(k)) : ''; return h ? { handle: h, from: k, to: k } : null; };
  const meanAsk = () => mean.asked || (mean.asked = (async () => { const words = new Map(); let before = '';
    for (let turn = 0; turn < 8; turn++) { const r = await get('/api/entity/' + encodeURIComponent(H('Terminology')) + '?tab=Followers' + (before ? '&before=' + encodeURIComponent(before) : '')).catch(() => null); if (!r || !r.rows) break;
      for (const e of r.rows) if (e.handle && e.name) { const low = String(e.name).toLowerCase(); for (const w of [low, meanOne(low)]) if (!words.has(w)) words.set(w, e.handle); }
      if (!r.more || r.more === before) break; before = r.more; }
    return (mean.words = words); })());
  // the word under a point of the window, as a span that names its entity; null where nothing of Mench's own stands there
  function meanAt(x, y) {
    let node = null, at = 0;
    if (document.caretPositionFromPoint) { const p = document.caretPositionFromPoint(x, y); if (p) { node = p.offsetNode; at = p.offset; } } else if (document.caretRangeFromPoint) { const r = document.caretRangeFromPoint(x, y); if (r) { node = r.startContainer; at = r.startOffset; } }
    if (!node || node.nodeType !== 3 || !mean.words) return null; const el = node.parentElement; if (!el || el.closest(MEAN_NOT) || !el.closest('main, dialog')) return null;
    const t = node.nodeValue, parts = [], re = /[A-Za-z]+/g; let m, k = -1; while ((m = re.exec(t))) { if (m.index <= at && at <= m.index + m[0].length && k < 0) k = parts.length; parts.push({ w: m[0], a: m.index, b: m.index + m[0].length }); }
    if (k < 0) return null; const hit = meanFind(mean.words, parts.map(p => p.w), k); if (!hit) return null;
    if (hit.from !== hit.to && !/^[ \u00a0]$/.test(t.slice(parts[hit.from].b, parts[hit.to].a))) return null;      // two words with more than a space between them are two
    const r = document.createRange(); r.setStart(node, parts[hit.from].a); r.setEnd(node, parts[hit.to].b);
    if (![...r.getClientRects()].some(b => x >= b.left - 1 && x <= b.right + 1 && y >= b.top - 1 && y <= b.bottom + 1)) return null;      // (the nearest word to a point beside the text is not under it)
    const s = document.createElement('span'); s.className = 'mw'; s.dataset.glance = '@' + hit.handle; try { r.surroundContents(s); } catch (e) { return null; } return s;
  }
  document.addEventListener('mousemove', e => { clearTimeout(mean.wait); if (e.buttons || !window.matchMedia('(hover: hover)').matches || !e.target.closest || e.target.closest(MEAN_NOT)) return; const x = e.clientX, y = e.clientY;
    mean.wait = setTimeout(async () => { await meanAsk(); if (String(getSelection()).trim()) return; const s = meanAt(x, y); if (s) glOpen(s); }, 520); });
  // On a phone the word is held, as a reference is (page/glance.js, hold): the same card, and letting go presses nothing
  const meanOff = () => { clearTimeout(mean.hold); mean.hold = 0; };
  document.addEventListener('pointerdown', e => { meanOff(); if (e.pointerType !== 'touch' || !e.isPrimary || !e.target.closest || e.target.closest(MEAN_NOT) || glRef(e.target)) return; mean.x = e.clientX; mean.y = e.clientY; meanAsk();
    mean.hold = setTimeout(async () => { mean.hold = 0; await meanAsk(); const s = meanAt(mean.x, mean.y); if (!s) return; getSelection().removeAllRanges(); hold.on = s; await glOpen(s); hold.box = gl.box; }, 460); });
  document.addEventListener('pointermove', e => { if (mean.hold && Math.hypot(e.clientX - mean.x, e.clientY - mean.y) > 10) meanOff(); });
  for (const t of ['pointerup', 'pointercancel', 'scroll']) document.addEventListener(t, meanOff, true);
