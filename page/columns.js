  /* ---------- a page as wide as the window ----------
     What is in a page uses its width the same way everywhere: web/styles.css says how ("the width of a page"). Two of the ways need a hand here.
     cards: things of different heights (intents, entities, records, the boxes of a page of settings) in columns side by side. Each stands under the shortest column there is when it comes, and stays in that
     column, so one that opens or grows moves only what is under it. How many columns there are is reckoned as the sheet does, by the least a card may be (--least); with one, the cards are a list as ever.
     duo: a page of two parts beside each other (somebody and what is theirs, an intent and what was said to it, a form and what it made). The shorter stays in sight while the longer is read: --h is how high each is. */
  const cards = (html, kind = '') => '<div class="cards' + (kind && ' cards-' + kind) + '">' + html + '</div>', duo = (one, two, kind = '') => '<div class="duo' + (kind && ' duo-' + kind) + '"><div>' + one + '</div><div>' + two + '</div></div>';
  const ACROSS = '.more, .pmsmorebtn, .xend, .empty, .sample, .sec, .across';      // what goes over all the columns
  const highOf = el => Math.ceil(el.getBoundingClientRect().height), roomOf = el => { const s = getComputedStyle(el), h = el.getBoundingClientRect().height; return h && Math.ceil(h + parseFloat(s.marginTop) + parseFloat(s.marginBottom)); };
  // (what the browser says of the columns counts the ones a card stood in before the window was made narrower)
  function columnsOf(box) {
    const say = getComputedStyle(box); if (say.display !== 'grid') return 1;
    const room = box.clientWidth - parseFloat(say.paddingLeft) - parseFloat(say.paddingRight), gap = parseFloat(say.columnGap) || 0;
    return Math.max(1, Math.floor((room + gap) / (parseFloat(say.getPropertyValue('--least')) + gap)));
  }
  function lay(box) {
    const n = columnsOf(box), all = [...box.children], anew = box.dataset.n !== String(n), free = () => all.forEach(k => { k.style.gridArea = ''; delete k.dataset.c; });
    if (n < 2) { if (box.dataset.n) { delete box.dataset.n; free(); } return; }
    if (anew) { free(); box.dataset.n = n; }
    const high = all.map(roomOf), deep = Array(n).fill(1);      // measured first and placed after, so the browser reckons the page once
    all.forEach((k, i) => {
      if (!high[i]) return;
      if (k.matches(ACROSS)) { const at = Math.max(...deep); k.style.gridArea = at + ' / 1 / span ' + high[i] + ' / -1'; return void deep.fill(at + high[i]); }
      const c = k.dataset.c === undefined ? deep.indexOf(Math.min(...deep)) : Number(k.dataset.c);
      k.dataset.c = c; k.style.gridArea = deep[c] + ' / ' + (c + 1) + ' / span ' + high[i] + ' / auto'; deep[c] += high[i];
    });
  }
  const grew = 'ResizeObserver' in window ? new ResizeObserver(seen => { const boxes = new Set(); for (const { target: t } of seen) { if (t.matches('.duo > *')) t.style.setProperty('--h', highOf(t) + 'px'); const box = t.closest('.cards'); if (box) boxes.add(box); } boxes.forEach(lay); }) : null;
  // every page and every batch that is drawn: its cards are placed at once, before it is seen, and watched from then on
  function columns() {
    const main = $('main'); if (!main) return;
    main.querySelectorAll('.cards').forEach(box => { lay(box); if (grew) for (const k of box.children) grew.observe(k); });
    main.querySelectorAll('.duo > *').forEach(part => { part.style.setProperty('--h', highOf(part) + 'px'); if (grew) grew.observe(part); });
  }
  if ('MutationObserver' in window) new MutationObserver(seen => { if (seen.some(m => (m.target.closest && m.target.closest('.cards')) || [...m.addedNodes].some(x => x.querySelector && (x.matches('.cards, .duo') || x.querySelector('.cards, .duo'))))) columns(); }).observe($('main'), { childList: true, subtree: true });
