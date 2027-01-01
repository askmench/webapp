
  // https://mench.com/@3898679 Interface
  /* ---------- a handle leads to its entity ----------
     Wherever a page shows @Handle, a press on it opens that entity: in a list, on a card, in a window, in a line that says what was done. No page has to see to it. What is drawn is
     read here as it comes in, before it is seen, and a handle that is no link yet is made one. It looks as the words around it do, and is underlined under the pointer.
       - In a row that is pressed itself (a person, a quote, a space that opens) a handle that stands by itself is a press of its own. In the title of a row, or in the middle of a sentence there, a press opens the row.
       - Not in a button that does something, in what is chosen from (a menu, the names suggested), in a field or in a piece of code.
       - Pressed in a window that has something to fill in, and in a walk, the entity opens beside it, so that nothing is lost.
     Whether a word that begins with @ is a handle Mench says: the page knows it of every name that something on it leads to already, and asks the server once of any other. */
  const AT_NAMES = /(^|[^A-Za-z0-9_.@/&=#-])([+\-!?:;.,|_~^*]?)@([A-Za-z0-9][A-Za-z0-9._]{0,80})(?!_*[\p{sc=Latin}\p{sc=Greek}\p{sc=Cyrillic}\p{M}0-9])/gu;      // (it ends where its word ends, as in the words of an intent: REF_AT in page/intents.js)
  const atHeld = new Map(), atWaits = new Map(), atAsked = new Set();      // a name, in lower case → true where an entity goes by it, else when the server said none does; a name nobody knows yet → the texts that say it; the names the server was asked for
  let atSoon = 0;
  const atKnown = name => { const v = atHeld.get(name); return v === true ? true : v && Date.now() - v < 60000 ? false : undefined; };      // (somebody may take the name in a minute)
  const atOf = href => { const m = /^\/@([A-Za-z0-9_]+)(?=[/?#]|$)/.exec(String(href || '')); return m ? low(m[1]) : ''; };      // whom an address leads to
  // what a handle becomes where it stands: a link ('a'), a press of its own in a row that is pressed itself ('span'), or nothing (''). `alone`: it stands by itself in its line, as in "@Ana · 2h"
  function atAs(el, name, alone) {
    if (el.closest('.at, .tag, .btn, textarea, select, pre, .mkc, script, style, [role=option], [role=listbox], [role=menu]')) return '';
    const row = el.closest('a[href], button, label'); if (!row) return 'a';
    if (row.tagName === 'LABEL') return row.querySelector('[type=checkbox], [type=radio]') ? '' : 'a';
    if (row.tagName === 'A' ? row.origin !== location.origin || atOf(row.getAttribute('href')) === name : !row.matches('[aria-expanded], [aria-haspopup=dialog]')) return '';      // (it leads there as it is, or to another site; or the button does something)
    const title = row.querySelector('b'), small = el.closest('small, .dim, em'); return alone && ((title && !title.contains(el)) || (small && row.contains(small))) ? 'span' : '';
  }
  // a text on the page, with a link in place of each handle it says
  function atLink(t) {
    const el = t.parentElement, s = t.nodeValue, out = []; if (!el || !t.isConnected) return; let from = 0;
    for (const m of s.matchAll(AT_NAMES)) {
      const said = m[3].replace(/[._]+$/, ''), name = low(said), at = m.index + m[1].length, end = at + m[2].length + 1 + said.length, next = t.nextSibling || (el.tagName === 'MARK' ? el.nextSibling : null);
      const as = end === s.length && next && (el.tagName === 'MARK' || next.nodeName === 'MARK') && /^\w/.test(next.textContent) ? '' : atAs(el, name, /(^|[·•,→(|])\s*$/.test(s.slice(0, at)) && /^\s*($|[·•,→)|])/.test(s.slice(end))); if (!as) continue;      // (a part of a name, where what was looked for is marked in it)
      const held = atKnown(name); if (held === undefined) { atWaits.set(name, (atWaits.get(name) || new Set()).add(t)); if (!atSoon) atSoon = setTimeout(atAsk, 30); }
      if (!held) continue;
      const a = document.createElement(as); a.className = 'at'; a.dataset.leads = said; a.textContent = s.slice(at, end); if (as === 'a') { a.href = '/@' + said; a.draggable = false; } else a.dataset.glance = '@' + said;
      out.push(s.slice(from, at), a); from = end;
    }
    if (!out.length) return; out.push(s.slice(from));
    const parts = out.filter(x => x !== ''), laid = getComputedStyle(el).display; if (!laid.endsWith('flex') && !laid.endsWith('grid')) return t.replaceWith(...parts);
    const one = document.createElement('span'); one.append(...parts); t.replaceWith(one);      // (what stands side by side there stays one thing)
  }
  function atAsk() {
    atSoon = 0; for (const [x, texts] of atWaits) if (![...texts].some(t => t.isConnected)) atWaits.delete(x);      // (gone from the page since)
    const names = [...atWaits.keys()].filter(x => !atAsked.has(x)).slice(0, 100); if (!names.length) return; names.forEach(x => atAsked.add(x));
    ask('/api/handles?name=' + names.join(',')).then(r => {
      names.forEach(x => atAsked.delete(x));
      if (r) { const held = new Set(r.handles), texts = new Set(names.flatMap(x => [...(atWaits.get(x) || [])])); for (const x of names) { atWaits.delete(x); atHeld.set(x, held.has(x) || Date.now()); } texts.forEach(atLink); }
      if (atWaits.size && !atSoon) atSoon = setTimeout(atAsk, r ? 30 : 10000);      // (a server that did not answer is asked again in a while)
    });
  }
  function atRead(root) {
    const texts = []; if (root.nodeType === 3) texts.push(root); else if (root.nodeType === 1) for (const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); w.nextNode();) texts.push(w.currentNode);
    const at = texts.filter(t => t.nodeValue.includes('@')); if (!at.length) return;
    if (root.nodeType === 1) for (const a of root.querySelectorAll('[href^="/@"], [data-glance^="@"]')) { const name = atOf(a.dataset.glance ? '/' + a.dataset.glance : a.getAttribute('href')); if (name) atHeld.set(name, true); }
    at.forEach(atLink);
  }
  new MutationObserver(ms => { for (const m of ms) for (const x of m.addedNodes) atRead(x); }).observe(document.body, { childList: true, subtree: true });
  atRead(document.body);
  // It is heard before the row or the card it stands in
  document.addEventListener('click', e => {
    const at = e.target.closest && e.target.closest('[data-leads]'); if (!at) return;
    const to = '/@' + at.dataset.leads, over = at.closest('dialog[open]'), apart = e.metaKey || e.ctrlKey || e.shiftKey || (over && (over.id !== 'dlg' || over.querySelector('input:not([type=hidden]), textarea, select')));
    e.stopImmediatePropagation(); if (apart && at.href && !over) return;      // (the browser opens a link beside by itself)
    e.preventDefault(); if (apart) return void window.open(to, '_blank', 'noopener');
    if (over) over.close(); go(to);
  }, true);
  document.addEventListener('auxclick', e => { const at = e.button === 1 && e.target.closest && e.target.closest('span[data-leads]'); if (at) { e.preventDefault(); e.stopImmediatePropagation(); window.open('/@' + at.dataset.leads, '_blank', 'noopener'); } }, true);
