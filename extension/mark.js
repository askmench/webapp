// https://mench.com/@7722704 Mench for Chrome
// Mench for Chrome: the ideas of a page, marked in the page itself while the panel beside it is open. What Mench is, in full: https://mench.com/about
//
// inPage() runs inside the page (handed to chrome.scripting, so it carries all it uses). It lays yellow behind the words an idea was taken from, a
// number beside them, and a button under whatever is selected that keeps it as an idea. It speaks to the panel through one line (a port): when the
// panel is closed the line falls, and the page is as it was. Nothing of the page itself is changed: the yellow is Chrome's own (CSS highlights), and
// the numbers and the button stand in one element of ours that the page cannot look into.

// what is laid behind the words: read by Chrome from the extension, not from the page
export const behind = color => '::highlight(mench-idea) { background-color: color-mix(in srgb, ' + color('marker')[0] + ' 62%, white); color: black; } ::highlight(mench-lit) { background-color: ' + color('markerstrong')[0] + '; color: black; }';

export function inPage(says) {
  if (globalThis.menchSnap) globalThis.menchSnap.end(); if (!globalThis.CSS || !CSS.highlights || typeof Highlight !== 'function') return;
  const port = chrome.runtime.connect({ name: 'snap' }), low = s => String(s || '').toLowerCase().replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/\s+/g, ' ');
  // ---------- where some words stand ----------
  let text = '', from = [], nodes = [], read = 0;                 // the words of the page in one line, and for each letter of it the piece of the page it is in
  function look() {
    text = ''; from = []; nodes = []; read = Date.now(); let space = true;
    const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, { acceptNode: n => (/^(script|style|noscript|textarea|template|title)$/i.test(n.parentElement ? n.parentElement.localName : 'script') || !n.data.trim() ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT) });
    let block = null;
    for (let n = w.nextNode(); n && text.length < 1500000; n = w.nextNode()) {
      const b = n.parentElement.closest('p, li, h1, h2, h3, h4, h5, blockquote, td, th, dd, dt, pre, div, section, article'); if (b !== block && !space) { text += ' '; from.push(nodes.length - 1, n0(nodes.length - 1)); space = true; } block = b;
      const i = nodes.push(n) - 1;
      for (let k = 0; k < n.data.length; k++) { const c = n.data[k], s = /\s/.test(c); if (s && space) continue; text += s ? ' ' : c; from.push(i, k); space = s; }
    }
    text = text.replace(/[‘’]/g, "'").replace(/[“”]/g, '"'); const small = text.toLowerCase(); if (small.length === text.length) text = small;
  }
  const n0 = i => (i < 0 ? 0 : nodes[i].data.length), spot = at => [nodes[from[2 * at]], from[2 * at + 1]];
  // the words an idea begins with, to the end of their sentence
  function find(q) {
    const want = low(q).trim(); if (want.length < 6) return null; let at = text.indexOf(want), long = want.length;
    if (at < 0) { const some = want.split(' ').slice(0, 6).join(' '); if (some.length > 14) { at = text.indexOf(some); long = some.length; } } if (at < 0) return null;
    let end = at + long; const stop = text.slice(end - 1, end + 260).search(/[.!?]["')\]]?( |$)/); if (stop >= 0) end = end + stop; const r = document.createRange();
    try { const [a, ai] = spot(at), [b, bi] = spot(Math.min(end, from.length / 2) - 1); if (b.parentElement.closest('p, li, td, blockquote, div') !== a.parentElement.closest('p, li, td, blockquote, div')) { const [c, ci] = spot(at + long - 1); r.setStart(a, ai); r.setEnd(c, ci + 1); return r; } r.setStart(a, ai); r.setEnd(b, bi + 1); } catch (e) { return null; }
    return r;
  }
  // ---------- the numbers beside them, and the button under a selection ----------
  const host = document.createElement('mench-snap'), root = host.attachShadow({ mode: 'closed' }); host.style.cssText = 'all: initial; position: fixed; left: 0; top: 0; width: 0; height: 0; z-index: 2147483646;';
  root.innerHTML = '<style>:host{all:initial}button{all:unset;box-sizing:border-box;cursor:pointer;position:fixed;font-family:Rubik,system-ui,-apple-system,"Segoe UI",sans-serif;background:#000;color:#fff;-webkit-font-smoothing:antialiased}'
    + '.n{width:22px;height:22px;border-radius:50%;font-size:12px;font-weight:600;line-height:22px;text-align:center;box-shadow:0 0 0 2px #fff}.n.lit{background:' + says.lit + ';color:#000}button:focus-visible{outline:2px solid ' + says.blue + ';outline-offset:2px}'
    + '.keep{display:flex;align-items:center;gap:8px;height:38px;padding:0 15px 0 8px;border-radius:999px;font-size:14px;font-weight:600;white-space:nowrap;box-shadow:0 0 0 1px #ffffff40,0 6px 22px #0000004d}.keep img{width:23px;height:23px;flex:none;border-radius:50%;box-shadow:0 0 0 1px #fff}</style>';
  document.documentElement.append(host);
  let marks = [], lit = 0, pill = null, due = 0;
  const pic = document.createElement('img'); pic.src = chrome.runtime.getURL('icons/icon.svg'); pic.alt = '';
  function paint() {
    CSS.highlights.set('mench-idea', new Highlight(...marks.filter(m => m.range && m.n !== lit).map(m => m.range))); CSS.highlights.set('mench-lit', new Highlight(...marks.filter(m => m.range && m.n === lit).map(m => m.range)));
    for (const m of marks) if (m.dot) m.dot.classList.toggle('lit', m.n === lit); place();
  }
  function place() {
    let last = -99;
    for (const m of marks.filter(x => x.dot).sort((a, b) => a.range.getBoundingClientRect().top - b.range.getBoundingClientRect().top)) {
      const r = m.range.getClientRects()[0] || m.range.getBoundingClientRect(), block = m.range.startContainer.parentElement ? m.range.startContainer.parentElement.closest('p, li, td, blockquote, div') : null, left = block ? block.getBoundingClientRect().left : r.left;
      let top = r.top + (r.height - 22) / 2; if (top - last < 24 && top - last > -200) top = last + 24; last = top; const gone = !r.width || !r.height;
      m.dot.style.cssText = 'left:' + Math.round(Math.max(4, left - 34)) + 'px;top:' + Math.round(top) + 'px;' + (gone || top < -40 || top > innerHeight + 40 ? 'display:none' : '');
    }
  }
  const soon = () => { if (!due) due = requestAnimationFrame(() => { due = 0; place(); if (pill) offer(); }); };
  function show(ideas) {
    if (!read || Date.now() - read > 4000) look();
    for (const m of marks) if (m.dot) m.dot.remove(); marks = ideas.map(x => ({ n: x.n, range: find(x.q) }));
    for (const m of marks) if (m.range) { const b = m.dot = document.createElement('button'); b.className = 'n'; b.textContent = String(m.n); b.onclick = () => tell({ press: m.n }); root.append(b); }
    paint(); tell({ found: marks.filter(m => m.range).map(m => m.n) });
  }
  // what is selected, where it is words of the page and not of a field
  function chosen() {
    const s = getSelection(); if (!s || s.isCollapsed || !s.rangeCount) return null; const t = String(s).replace(/\s+/g, ' ').trim(), r = s.getRangeAt(0), at = r.commonAncestorContainer, el = at instanceof Element ? at : at.parentElement;
    return t.length < 12 || !el || el.closest('input, textarea, [contenteditable=""], [contenteditable=true]') ? null : { t, r };
  }
  function offer() {
    const c = chosen(); if (!c) { if (pill) { pill.remove(); pill = null; } return; } const all = c.r.getClientRects(), r = all[all.length - 1] || c.r.getBoundingClientRect(); if (!r.width && !r.height) return;
    if (!pill) { pill = document.createElement('button'); pill.className = 'keep'; pill.append(pic, says.keep); pill.onmousedown = e => e.preventDefault(); pill.onclick = e => { const now = chosen(); if (e.isTrusted && now) { tell({ keep: now.t.slice(0, 1200) }); getSelection().removeAllRanges(); } if (pill) { pill.remove(); pill = null; } }; root.append(pill); }
    const w = pill.offsetWidth || 150; pill.style.left = Math.round(Math.min(Math.max(8, r.right - w / 2), innerWidth - w - 12)) + 'px'; pill.style.top = Math.round(r.bottom + 48 > innerHeight ? Math.max(8, r.top - 46) : r.bottom + 8) + 'px';
  }
  const tell = m => { try { port.postMessage(m); } catch (e) { end(); } }, up = () => setTimeout(offer, 0), changed = () => { if (pill && !chosen()) { pill.remove(); pill = null; } };
  const on = [[document, 'mouseup', up], [document, 'keyup', up], [document, 'selectionchange', changed], [window, 'scroll', soon], [window, 'resize', soon]]; for (const [o, k, f] of on) o.addEventListener(k, f, { capture: true, passive: true });
  function end() { for (const [o, k, f] of on) o.removeEventListener(k, f, { capture: true }); CSS.highlights.delete('mench-idea'); CSS.highlights.delete('mench-lit'); host.remove(); if (globalThis.menchSnap && globalThis.menchSnap.port === port) delete globalThis.menchSnap; try { port.disconnect(); } catch (e) { /* it fell already */ } }
  port.onDisconnect.addListener(end);
  port.onMessage.addListener(m => {
    if (m.ideas) show(m.ideas); if (m.lit !== undefined) { lit = m.lit; paint(); }
    if (m.go) { const x = marks.find(k => k.n === m.go); lit = m.go; paint(); if (x && x.range) (x.range.startContainer.parentElement || document.body).scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); }
  });
  globalThis.menchSnap = { end, port };
}
