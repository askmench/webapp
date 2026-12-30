  // https://mench.com/@3904759 Left Menu
  /* Putting rows in order by dragging them (the Left Menu Editor, and a site's Default Left Menu). A row is moved among the
     rows of its own list: with a mouse from anywhere on the row, with a finger by its grip (so the list still scrolls under
     a finger anywhere else), and from the keyboard with the up and down arrows on the grip. The row that is held is never
     taken out of the page: the rows it passes are put on its other side, so the pointer and the keyboard keep hold of it. A
     press that moved a row is not also a click.
       root:   what the pointer and the keys are listened to on
       rows:   a selector for a row that can be moved (`ol > li[...]`)
       box:    the box that scrolls while a row is held near its top or foot (default: the list, if it scrolls)
       edge(y, box): whether the pointer is near enough to one of them, -1 the top, 1 the foot (default: within 24px of the box's own)
       start:  called as a row is taken hold of;  moved(ol): once a row was let go somewhere else
       said(li, place, of): after a row was moved from the keyboard, to say where it is now
       can(li): whether this row may be moved now (a field the reader may not change: no)
       links: the rows are links (the menu itself): a row is carried by its link, once the pointer went further than a press does */
  function rowSorter(root, { rows, grip = '[data-lmegrip]', box = null, edge = null, start = () => {}, moved = () => {}, said = null, held = 'lmedrag', can = () => true, links = false }) {
    const sortable = el => { const li = el && el.closest ? el.closest(rows) : null; return li && can(li) ? li : null; };
    const rowsOf = ol => [...ol.children].filter(x => x.matches(rows));
    const moveTo = (li, to) => { const ol = li.parentNode, all = rowsOf(ol), cur = all.indexOf(li); if (to === cur || to < 0 || to >= all.length) return false;
      if (to > cur) for (let i = cur + 1; i <= to; i++) ol.insertBefore(all[i], li); else for (let i = cur - 1; i >= to; i--) ol.insertBefore(all[i], li.nextSibling);
      return true; };
    let drag = null, quiet = 0;
    // where the held row belongs: after every other row whose middle the pointer has passed
    const dragAt = y => { let to = 0; for (const s of rowsOf(drag.ol)) { if (s === drag.li) continue; const b = s.getBoundingClientRect(); if (y > b.top + b.height / 2) to++; } if (moveTo(drag.li, to)) drag.moved = true; };
    // held near the top or the foot of a list longer than its box, the list moves under the row
    const dragRun = () => { if (!drag || !drag.on) return; const b = drag.box.getBoundingClientRect(), step = 6 * (edge ? edge(drag.y, drag.box) : drag.y < b.top + 24 ? -1 : drag.y > b.bottom - 24 ? 1 : 0);
      if (step) { const was = drag.box.scrollTop; drag.box.scrollTop = was + step; if (drag.box.scrollTop !== was) dragAt(drag.y); }
      drag.raf = requestAnimationFrame(dragRun); };
    const end = () => { if (!drag) return; const g = drag; drag = null; cancelAnimationFrame(g.raf); g.li.classList.remove('dragging'); root.classList.remove(held);
      try { g.ol.releasePointerCapture(g.id); } catch (err) { /* it was not held, or is gone */ }
      if (g.on) quiet = Date.now();
      if (g.moved) moved(g.ol); };
    root.addEventListener('pointerdown', e => { if (drag || (e.pointerType === 'mouse' && e.button !== 0)) return;
      const li = sortable(e.target); if (!li) return; const g = e.target.closest(grip);
      if (!g && (e.pointerType !== 'mouse' || e.target.closest(links ? 'button, input, select' : 'button, a, input, select'))) return;
      const ol = li.parentNode;
      drag = { li, ol, id: e.pointerId, y0: e.clientY, y: e.clientY, on: false, moved: false, raf: 0, box: ol.scrollHeight > ol.clientHeight + 1 ? ol : (box ? box(ol) : ol) };
      if (e.pointerType !== 'mouse') { try { ol.setPointerCapture(e.pointerId); } catch (err) { /* the finger is gone already */ } } });
    root.addEventListener('pointermove', e => { if (!drag || e.pointerId !== drag.id) return;
      if (e.pointerType === 'mouse' && !(e.buttons & 1)) return end();      // the button was let go outside
      drag.y = e.clientY;
      if (!drag.on) { if (Math.abs(e.clientY - drag.y0) < (links ? 9 : 4)) return; drag.on = true; drag.li.classList.add('dragging'); root.classList.add(held); start(drag.li);
        try { drag.ol.setPointerCapture(e.pointerId); } catch (err) { /* the pointer is gone already */ } drag.raf = requestAnimationFrame(dragRun); }
      dragAt(e.clientY); });
    for (const k of ['pointerup', 'pointercancel', 'lostpointercapture']) root.addEventListener(k, e => { if (drag && e.pointerId === drag.id) end(); });
    // the click a mouse makes as it lets go of a row it carried (on a label it would check or uncheck the box) is not one
    root.addEventListener('click', e => { if (quiet && Date.now() - quiet < 400 && sortable(e.target)) { e.preventDefault(); e.stopPropagation(); } quiet = 0; }, true);
    root.addEventListener('dragstart', e => { if (sortable(e.target)) e.preventDefault(); });      // a picture in a row is not carried off by itself
    root.addEventListener('keydown', e => {
      const g = (e.key === 'ArrowUp' || e.key === 'ArrowDown') && e.target.closest ? e.target.closest(grip) : null; if (!g || !sortable(g)) return;
      e.preventDefault(); const li = sortable(g), all = rowsOf(li.parentNode), j = all.indexOf(li) + (e.key === 'ArrowUp' ? -1 : 1);
      if (!moveTo(li, j)) return; moved(li.parentNode); li.scrollIntoView({ block: 'nearest' }); g.focus();
      if (said) said(li, j + 1, all.length); });
    return { end, rowsOf, moveTo };
  }
