  /* ---------- a grid that is used as any spreadsheet is ----------
     The sheet of an intent (13790.page.js) and the Editor of Listings (apps/3900242.page.editor.js) are drawn in it, one at a time (`gr.on`). In each of them

       a press on a cell      chooses it, and the field over the sheet shows all it holds. A second press, Enter, or typing changes it there. The field changes it too, and what is typed in one shows in the other as it is typed
       the field              is as high as its lower edge is dragged, or large at once by the button at its end (Ctrl+Shift+U), and stays so for this member on every device (@SheetFieldHeight). While it is large, Enter begins a new line in it
       a tick                 is put on and taken off by a press on it, or by the space bar, in all that is chosen
       several cells          are chosen by dragging, with Shift, or by the head of their column. What was copied goes into all of them, from here or from another spreadsheet; the corner of what is chosen fills what it is dragged over
       the arrow of a head    changes its column in every line shown, and sorts by it

     Only the lines and the columns in sight, and a few beside them, are in the page, and as the sheet is moved only the ones that come are drawn: one of any size opens and moves at once.

     What a sheet says of itself:

       all()          its columns: { k, p: what it is known by, both together; name, about; is: marks, words, number, whole, time or date; ro, must, most (characters) }
       rows() cols()  the lines shown and the columns shown, these as places among all of them
       id(r) t(r)     what a line is known by, and what it is called; row(id) the line known so
       is(r, i)       what a cell holds, as text; in a column of ticks 1 or 0
       put(r, i, to, had)   it holds that from now on;  did(step) a change is made: [[id, column, had, now], …]
       may(r, c) not(r, c)  may it be changed here, and why not
       look(r, i)     { is: how it stands, of GR_LOOKS; h: what is drawn, where that is not simply what it holds }
       says(r, i)     what the field says beside the name of a cell: [text, …], and bad: true where one of them asks to be seen
       line(r) kind(r)      what stands at the beginning of a line, and the class of the line;  corner() what stands over them;  about(c) what the head of a column says as it is pointed at, and called(c) what stands in it, where that is more than its name
       head() none()  how high the head is, and what is said where no line is shown
       steps()        { done, back }: what Undo and Redo go through
       live           how it follows Mench while it is open (below), where it does
       words          one, all(k), none, nohit: how the window of a column calls the lines;  app, pic: whose window that is */
  const gr = { on: null, want: null, all: [], rows: [], cols: [], wide: [], left: [], at: null, to: null, open: null, bar: null, drag: null, seen: null, turn: 0, late: false, line: new Map(), wides: {}, first: 0, tall: 0, sort: -1, dir: 1 };
  const grTouch = () => matchMedia('(pointer: coarse)').matches, GR = { LOW: 68, high: () => grTouch() ? 36 : 29, first: () => onPhone() ? 132 : 200, line: 8, side: 6 };      // LOW: the field, small; line, side: how many lines and columns are drawn beyond what is in sight
  const GR_LOOKS = { now: ' ednow', way: ' edway', off: ' edoff', over: ' edover' }, grTick = v => '<i class="edk' + (v ? ' on' : '') + '" data-edk></i>';      // changed and not saved, on its way, not taken, and longer than it may be
  // the column a sheet is in the order of, as its address keeps it (page/narrow.js): `-` before it, from the last to the first. Asked for before its columns are there, it waits for them (`want`)
  const grSort = on => ({ wide: null, get: () => (gr.on === on() && gr.sort >= 0 && gr.all[gr.sort] ? (gr.dir < 0 ? '-' : '') + grKey(gr.all[gr.sort]) : gr.want || ''), set: v => { gr.want = v; } });
  const grKey = c => c.p + c.k, grOne = v => String(v).replace(/\s*\n\s*/g, ' ⏎ ');      // on one line
  // the field and the sheet, as a page puts them among its own. gridOn(sheet) begins it, once they are there
  const grHtml = () => '<div class="edfx none" id="edfield"><div class="edname" id="edname"></div><textarea id="edfx" spellcheck="true" aria-label="' + Hx('SayWhatTheChosenCellHolds', "What the chosen cell holds") + '"></textarea><button type="button" class="edbig" data-edbig></button>'
    + '<i class="edpull" data-edpull title="' + Hx('SayDragToMakeTheFieldLargerOrSmaller', "Drag to make the field larger or smaller") + '"></i></div><div class="edbox" id="edbox"></div>';
  /* ---------- the sheet ---------- */
  function grWidth(i) {      // as wide as most of what it holds, unless it was dragged to another width
    const c = gr.all[i], own = gr.wides[c.e]; if (own) return own; if (c.is === 'marks') return 34; if (c.is !== 'words') return 88;
    const long = gr.rows.map(r => Math.min(120, String(gr.on.is(r, i)).length)).sort((a, b) => a - b), most = long[Math.floor(long.length * .9)] || 0; return Math.max(110, Math.min(most > 90 ? 230 : 390, Math.round(most * 6.7) + 20));
  }
  function grCell(r, i, k) {
    const c = gr.all[i], x = gr.on.look(r, i) || {}, v = gr.on.is(r, i);
    return '<div role="gridcell" aria-colindex="' + (k + 2) + '" class="edc' + (c.is === 'marks' ? ' tick' : c.is === 'words' ? '' : ' num') + (gr.on.may(r, c) ? '' : ' no') + (x.is || []).map(k => GR_LOOKS[k]).join('') + '" data-ed="' + i + '" style="left:' + (gr.first + gr.left[k]) + 'px;width:' + gr.wide[k] + 'px">'
      + (x.h !== undefined ? x.h : c.is === 'marks' ? grTick(v) : esc(grOne(String(v).slice(0, 160)))) + '</div>';
  }
  const grHead = k => { const i = gr.cols[k], c = gr.all[i], tick = c.is === 'marks'; return '<div role="columnheader" aria-colindex="' + (k + 2) + '" class="edth' + (tick ? ' edv' : '') + (c.ro ? ' ro' : '') + (c.look || '') + '" data-edcol="' + k + '" style="left:' + gr.left[k] + 'px;width:' + gr.wide[k] + 'px" title="' + esc(gr.on.about(c)) + '"><span>' + (gr.on.called ? gr.on.called(c) : esc(c.name)) + '</span>'
    + '<button type="button" class="edm" data-edmenu="' + i + '" tabindex="-1" aria-label="' + esc(Tx('SayChangeOrSort6xls', "Change or sort {}", c.name)) + '">' + (gr.sort === i ? (gr.dir > 0 ? '↑' : '↓') : icon('chevron-down')) + '</button>' + (tick ? '' : '<i class="edgrip" data-edgrip="' + k + '"></i>') + '</div>'; };
  const grLines = (y0, y1) => { const { x0, x1 } = gr.seen, high = GR.high(); return gr.rows.slice(y0, y1).map((r, n0) => { const y = y0 + n0; return '<div role="row" aria-rowindex="' + (y + 2) + '" class="edr' + (gr.on.kind(r) || '') + '" data-edy="' + y + '" style="top:' + y * high + 'px"><div role="rowheader" class="edl">' + gr.on.line(r) + '</div>'
    + gr.cols.slice(x0, x1).map((i, n1) => grCell(r, i, x0 + n1)).join('') + '</div>'; }).join(''); };
  function grDraw() {
    const box = $('edbox'), on = gr.on; if (!box || !on) return; const at = [box.scrollLeft, box.scrollTop], typing = document.activeElement && document.activeElement.id === 'edqc' ? [document.activeElement.selectionStart, document.activeElement.selectionEnd, document.activeElement.selectionDirection] : null, first = gr.first = GR.first(), high = GR.high(), head = on.head();
    gr.all = on.all(); gr.rows = on.rows(); gr.line = new Map(gr.rows.map((r, y) => [on.id(r), y])); gr.cols = on.cols(); gr.wide = gr.cols.map(grWidth); gr.left = []; const all = gr.wide.reduce((x, w, k) => { gr.left[k] = x; return x + w; }, 0); gr.open = null; gr.seen = null;
    box.innerHTML = !gr.rows.length ? on.none() : '<div class="edcan" role="grid" aria-multiselectable="true" aria-rowcount="' + (gr.rows.length + 1) + '" aria-colcount="' + (gr.cols.length + 1) + '" style="width:' + (first + all) + 'px;height:' + (head + gr.rows.length * high) + 'px;--edw:' + first + 'px;--edh:' + head + 'px;--edr:' + high + 'px">'
      + '<div class="edhd" role="row" aria-rowindex="1"><div class="edl" role="columnheader">' + on.corner() + '</div><div class="edths" role="presentation"></div></div><div class="edrows" role="presentation"></div>'
      + '<div class="edsel" id="edsel" hidden><i data-edfill></i></div><div class="edcur" id="edcur" hidden></div><textarea id="edin" rows="1" spellcheck="true" autocapitalize="off" autocomplete="off"></textarea></div>';
    [box.scrollLeft, box.scrollTop] = at; if (typing && $('edqc')) { $('edqc').focus({ preventScroll: true }); $('edqc').setSelectionRange(...typing); } grInput(); grBody(); grSel();
  }
  // The lines and the columns in sight. force: what they hold is another, so they are drawn anew where they stand
  function grBody(force) {
    const box = $('edbox'), list = box && box.querySelector('.edrows'); if (!list) return; const { rows, cols, left, wide, seen: had } = gr, high = GR.high(), last = cols.length;
    const y0 = Math.max(0, Math.min(rows.length - 1, Math.floor(box.scrollTop / high))), y1 = Math.min(rows.length, Math.ceil((box.scrollTop + box.clientHeight) / high)), spot = x => { let a = 0, b = last - 1; while (a < b) { const m = (a + b) >> 1; if (left[m] + wide[m] > x) b = m; else a = m + 1; } return a; };
    const x0 = spot(box.scrollLeft), x1 = Math.min(last, spot(box.scrollLeft + box.clientWidth - GR.first()) + 1), wideAs = !!had && had.x0 <= x0 && had.x1 >= x1, near = [Math.max(0, y0 - GR.line), Math.min(rows.length, y1 + GR.line)];
    if (!wideAs || near[0] >= had.y1 || near[1] <= had.y0) {
      gr.seen = { y0: near[0], y1: near[1], x0: wideAs ? had.x0 : Math.max(0, x0 - GR.side), x1: wideAs ? had.x1 : Math.min(last, x1 + GR.side) };
      if (!wideAs) grHeads(); list.innerHTML = grLines(...near); return;
    }
    if (force) { list.innerHTML = grLines(had.y0, had.y1); return; }
    if (had.y0 <= y0 && had.y1 >= y1) return;                 // (what is in sight is there already)
    while (had.y0 < near[0]) { list.firstElementChild.remove(); had.y0++; } while (had.y1 > near[1]) { list.lastElementChild.remove(); had.y1--; }
    if (near[0] < had.y0) { list.insertAdjacentHTML('afterbegin', grLines(near[0], had.y0)); had.y0 = near[0]; } if (near[1] > had.y1) { list.insertAdjacentHTML('beforeend', grLines(had.y1, near[1])); had.y1 = near[1]; }
  }
  const grHeads = () => { const at = $('edbox').querySelector('.edths'), { x0, x1 } = gr.seen || {}; if (at && gr.seen) at.innerHTML = gr.cols.slice(x0, x1).map((i, k) => grHead(x0 + k)).join(''); };
  const grSay = (el, html) => !!el && el.said !== html && (el.innerHTML = el.said = html, true);      // what stands over a sheet, drawn only where it says something else: a list of it that is open stays open
  const grHere = () => !!$('edbox') && !!gr.on, grAnew = () => { if (grHere()) { grBody(true); grSel(); } };      // what is in sight, drawn anew where it stands
  const grSpot = (y, i) => { const line = $('edbox') && $('edbox').querySelector('[data-edy="' + y + '"]'); return line && line.querySelector('[data-ed="' + i + '"]'); };      // a cell in the page, where it is in sight
  // what a cell is to hold, shown in it while it is typed in the field
  const grEcho = (o, text) => { const td = grSpot(o.y, o.i); if (td && gr.all[o.i].is !== 'marks') td.textContent = grOne(String(text).slice(0, 160)); };
  /* ---------- what is chosen ---------- */
  // where the chosen cell stands among what is shown (y, x), and from where to where the chosen ones go; null where it is not among them
  function grSpan() {
    const spot = o => { const y = o ? gr.line.get(o.h) ?? -1 : -1, x = o ? gr.cols.findIndex(i => grKey(gr.all[i]) === o.k) : -1; return y < 0 || x < 0 ? null : { y, x }; }, a = spot(gr.at), b = spot(gr.to) || a;
    return a && { ...a, y0: Math.min(a.y, b.y), y1: Math.max(a.y, b.y), x0: Math.min(a.x, b.x), x1: Math.max(a.x, b.x), ty: b.y, tx: b.x, r: gr.rows[a.y], i: gr.cols[a.x], c: gr.all[gr.cols[a.x]] };
  }
  const grEach = s => { const out = []; for (let y = s.y0; y <= s.y1; y++) for (let x = s.x0; x <= s.x1; x++) out.push([gr.rows[y], gr.cols[x]]); return out; };
  const grPlace = (el, y0, x0, y1, x1) => { Object.assign(el.style, { left: GR.first() + gr.left[x0] + 'px', top: gr.on.head() + y0 * GR.high() + 'px', width: gr.left[x1] + gr.wide[x1] - gr.left[x0] + 'px', height: (y1 - y0 + 1) * GR.high() + 'px' }); el.hidden = false; };
  function grPick(y, x, grow, still) {      // grow: as far as there, from the one that is chosen
    if (!gr.rows.length || !gr.cols.length) return; y = Math.max(0, Math.min(gr.rows.length - 1, y)); x = Math.max(0, Math.min(gr.cols.length - 1, x)); const spot = { h: gr.on.id(gr.rows[y]), k: grKey(gr.all[gr.cols[x]]) };
    if (grow && grSpan()) gr.to = spot; else gr.at = gr.to = spot; if (!still) grSeen(y, x); grSel(); if (!grTouch()) grFocus();
  }
  const grFocus = () => { const f = $('edin'); if (f && document.activeElement !== f && !document.querySelector('dialog[open]')) f.focus({ preventScroll: true }); };
  function grSeen(y, x) {      // the sheet moved as far as brings a cell in sight, beside the names and under the head
    const box = $('edbox'), top = y * GR.high(), left = gr.left[x], w = box.clientWidth - GR.first(), h = box.clientHeight - gr.on.head();
    if (top < box.scrollTop) box.scrollTop = top; else if (top + GR.high() > box.scrollTop + h) box.scrollTop = top + GR.high() - h; if (left < box.scrollLeft) box.scrollLeft = left; else if (left + gr.wide[x] > box.scrollLeft + w) box.scrollLeft = Math.min(left, left + gr.wide[x] - w); grBody();
  }
  // What is chosen, drawn over the sheet, and what the cell holds, in the field
  function grSel() {
    const s = grSpan(), sel = $('edsel'), cur = $('edcur'), f = $('edin'), bar = $('edfx'), name = $('edname'); if (!name) return;
    if (!s) { for (const x of [sel, cur]) if (x) x.hidden = true; name.innerHTML = '<small>' + Hx('SayPressACellToSeeAllItHoldsAndAgainToChangeItC0rdm', "Press a cell to see all it holds, and again to change it. Copy one, choose as many as you like, and paste it into all of them.") + '</small>'; bar.value = ''; bar.readOnly = true; return grTall(); }
    const { r, i, c } = s, on = gr.on, many = (s.y1 - s.y0 + 1) * (s.x1 - s.x0 + 1), v = on.is(r, i), not = on.not(r, c), yes = b => b ? Tx('SayYes', "Yes") : Tx('SayNo', "No"), its = on.says(r, i);
    grPlace(cur, s.y, s.x, s.y, s.x); grPlace(sel, s.y0, s.x0, s.y1, s.x1); sel.classList.toggle('one', many === 1); sel.classList.toggle('shut', !on.may(r, c));
    const says = [many > 1 ? Tx('SayCellsChosen61ey', "{} cells chosen", n(many)) : '', ...its, not, c.most ? Tx('SayOfCharacters0x5d', "{} of {} characters", String(v).length, c.most) : ''].filter(Boolean);
    name.innerHTML = '<b>' + esc(c.name) + '</b><span>' + esc(on.t(r)) + '</span>' + (says.length ? '<small' + (its.bad ? ' class="bad"' : '') + '>' + esc(says.join(' · ')) + '</small>' : '') + (grLarge() && !not && c.is === 'words' && !grTouch() ? '<small class="edhow">' + Hx('SayEnterBeginsANewLineCtrlEnterGoesOnToTheCellB44qz', "Enter begins a new line. Ctrl+Enter goes on to the cell below.") + '</small>' : '');
    if (document.activeElement !== bar) { bar.value = gr.open ? f.value : c.is === 'marks' ? yes(v) : String(v); bar.scrollTop = 0; } bar.readOnly = c.is === 'marks' || !!not;
    if (!gr.open) { grPlace(f, s.y, s.x, s.y, s.x); f.setAttribute('aria-label', [c.name, on.t(r), c.is === 'marks' ? yes(v) : String(v) || Tx('SayEmpty4l69', "empty"), ...says].join(', ')); } grTall();
  }
  /* ---------- how large the field is ---------- */
  const grMost = () => Math.max(GR.LOW, Math.round(innerHeight * (onPhone() ? .45 : .7))), grLarge = () => gr.tall > GR.LOW + 24;
  function grTall(h) {      // h: as high as this from now on; left out, it is drawn as high as it is. Nothing is chosen, or ticks alone: one line that says so
    const box = $('edfield'), big = box && box.querySelector('[data-edbig]'); if (!box) return; if (h !== undefined) gr.tall = Math.max(GR.LOW, Math.min(grMost(), Math.round(h))); const s = grSpan();
    box.classList.toggle('none', !s); box.classList.toggle('ticks', !!s && s.c.is === 'marks'); box.classList.toggle('large', grLarge()); box.style.setProperty('--edb', Math.min(grMost(), Math.max(GR.LOW, gr.tall)) + 'px');
    const large = grLarge(), says = large ? Tx('SayMakeTheFieldSmaller', "Make the field smaller") : Tx('SayMakeTheFieldLarger', "Make the field larger"), title = says + ' ' + Tx('SayCtrlShiftU2v1p', "(Ctrl+Shift+U)"); if (big.dataset.says !== says || big.title !== title || big.getAttribute('aria-expanded') !== String(large)) { big.dataset.says = says; big.title = title; big.setAttribute('aria-label', says); big.setAttribute('aria-expanded', String(large)); big.innerHTML = icon(large ? 'chevron-up' : 'chevron-down'); }
  }
  function grBig() { const to = grLarge() ? 0 : Math.round(innerHeight * (onPhone() ? .36 : .5)); grTall(to); keepSoon('field', grLarge() ? gr.tall : 0); grBody(); grSel(); const s = grSpan(); if (s) grSeen(s.y, s.x); if (grLarge() && s && !$('edfx').readOnly && !grTouch()) $('edfx').focus({ preventScroll: true }); }
  /* ---------- changing a cell ---------- */
  // what was typed or pasted, as its column holds it: a time of day as 16:00, an amount without its sign, a day as 2027-01-31, a tick as 1 or 0
  function grFit(is, text) {
    const v = String(text ?? '').replace(/\r/g, '').trim(); if (is === 'marks') return /^(1|x|yes|true|✓|✔|☑)$/i.test(v) ? 1 : 0;
    if (is === 'time') { const m = /^(\d{1,2})(?:[:.h](\d\d))?(?::\d\d)?\s*(a\.?m\.?|p\.?m\.?)?$/i.exec(v); if (!m || (!m[2] && !m[3])) return v; const h = m[3] ? Number(m[1]) % 12 + (/^p/i.test(m[3]) ? 12 : 0) : Number(m[1]); return String(h).padStart(2, '0') + ':' + (m[2] || '00'); }
    if (is === 'number' || is === 'whole') { const t = v.replace(/^[^\d.-]*(?=[\d.-])|[^\d.]*$/g, '').replace(/,(?=\d{3}(\D|$))/g, ''); return /^-?\d*\.?\d+$/.test(t) && !/[a-z]{4,}/i.test(v) ? String(Number(t)) : v; }
    if (is === 'date' && v && !/^\d{4}-\d\d-\d\d/.test(v)) { const d = new Date(v); return isNaN(d) ? v : d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
    return v;
  }
  /* Cells changed in one go: list = [[a line, a column, what it is to be]]. They are one step of Undo. Gives how many are another now, and how many may not be changed */
  function grPut(list, asIs) {      // asIs: not brought into the form its column holds
    const on = gr.on, step = []; let not = 0;
    for (const [r, i, to] of list) {
      const c = gr.all[i]; if (!r || !c || !on.may(r, c)) { not++; continue; }
      const had = on.is(r, i), now = asIs ? to : grFit(c.is, to); if (String(now) === String(had)) continue;
      on.put(r, i, now, had); step.push([on.id(r), grKey(c), had, now]);
    }
    if (step.length) { const s = on.steps(); s.done.push(step); s.back = []; } on.did(step); grBody(true); grSel(); return { k: step.length, not };
  }
  function grUndo(again) {      // the last step of this sheet taken back, or done again
    const on = gr.on, s = on.steps(), step = (again ? s.back : s.done).pop(); if (!step) return; const kept = { done: [...s.done], back: [...s.back] }, at = k => gr.all.findIndex(c => grKey(c) === k);
    grPut(step.map(([h, k, had, now]) => [on.row(h), at(k), again ? now : had]), true); Object.assign(on.steps(), { done: again ? [...kept.done, step] : kept.done, back: again ? kept.back : [...kept.back, step] });
    const y = gr.line.get(step[0][0]) ?? -1, x = gr.cols.indexOf(at(step[0][1])); if (y >= 0 && x >= 0) grPick(y, x); on.did([]);
  }
  const grSaid = (k, not) => [k === 1 ? Tx('Say1Change2x1p', "1 change") : Tx('SayChanges0z5o', "{} changes", n(k)), not ? (not === 1 ? Tx('Say1CellThereIsNotChangedHere3868', "1 cell there is not changed here") : Tx('SayCellsThereAreNotChangedHere59f8', "{} cells there are not changed here", n(not))) : ''].filter(Boolean).join('. ');
  // Undo and Redo, as a sheet puts them among its own buttons
  const grSteps = () => { const s = gr.on.steps(), step = (again, on, says) => '<button type="button" class="edib' + (again ? '' : ' back') + '" data-edundo="' + (again ? 1 : '') + '"' + (on ? '' : ' disabled') + ' title="' + says + '" aria-label="' + says + '">' + icon('redo') + '</button>'; return step(false, s.done.length, Hx('SayUndo', "Undo")) + step(true, s.back.length, Hx('SayRedo', "Redo")); };
  /* The field in the chosen cell (#edin) hears every key, whether it is seen or not: out of sight it moves what is chosen, copies and pastes, and the first letter that is typed shows it, over the cell and as large as its words need */
  function grOpen(text) {      // text: what it begins with; left out, all that the cell holds
    const s = grSpan(), f = $('edin'); if (!s || !f) return; if (!gr.on.may(s.r, s.c)) return toast(gr.on.not(s.r, s.c)); if (s.c.is === 'marks') return grFlip(); if (gr.on.opens && text === undefined && gr.on.opens(s)) return;      // (a sheet may have a way of its own to change a cell: 13790.page.js)
    gr.open = { r: s.r, i: s.i, y: s.y, x: s.x }; f.value = text === undefined ? String(gr.on.is(s.r, s.i)) : text; f.classList.add('on'); grGrow(); f.focus({ preventScroll: true }); f.setSelectionRange(f.value.length, f.value.length);
  }
  function grGrow() {      // as wide and as high as its words need, and never out of sight
    const o = gr.open, f = $('edin'), box = $('edbox'); if (!o || !f) return; const line = gr.all[o.i].is !== 'words', w = Math.max(gr.wide[o.x], line ? 0 : Math.min(460, box.clientWidth - 24)), left = Math.max(box.scrollLeft + 8, Math.min(GR.first() + gr.left[o.x], box.scrollLeft + box.clientWidth - w - 8));
    f.style.width = w + 'px'; f.style.height = 'auto'; const h = Math.min(Math.max(GR.high(), f.scrollHeight + 2), box.clientHeight * .7), top = Math.max(box.scrollTop + 4, Math.min(gr.on.head() + o.y * GR.high(), box.scrollTop + box.clientHeight - h - 8)); Object.assign(f.style, { height: h + 'px', left: left + 'px', top: top + 'px' });
    if (document.activeElement === f) $('edfx').value = f.value;
  }
  function grShut(keep, dy = 0, dx = 0, all = false) {      // all: into every cell that is chosen
    const o = gr.open, f = $('edin'); if (!o) return; gr.open = null; const v = f.value; f.value = ''; f.classList.remove('on'); f.removeAttribute('style');
    if (keep) grPut(all ? grEach(grSpan()).map(([r, i]) => [r, i, v]) : [[o.r, o.i, v]]); else grSel(); if (dy || dx) grMove(dy, dx);
  }
  // What is still being typed, in the cell or in the field over the sheet, is put into its cell: for a page about to show another sheet in the place of this one, which is where it would land otherwise
  function grSettle() { const bar = $('edfx'); if (bar && gr.bar) bar.blur(); grShut(true); }
  function grMove(dy, dx, grow, far) {
    const s = grSpan(); if (!s) return grPick(0, 0); const y = grow ? s.ty : s.y, x = grow ? s.tx : s.x; grPick(far && dy ? (dy > 0 ? gr.rows.length - 1 : 0) : y + dy, far && dx ? (dx > 0 ? gr.cols.length - 1 : 0) : x + dx, grow);
  }
  function grFlip() {      // the ticks that are chosen, all to what the first of them is not
    const s = grSpan(); if (!s) return; const to = gr.on.is(s.r, s.i) ? 0 : 1, r = grPut(grEach(s).filter(([, i]) => gr.all[i].is === 'marks').map(([r, i]) => [r, i, to])); if (!r.k && r.not) toast(gr.on.not(s.r, s.c) || grSaid(0, r.not));
  }
  function grEmpty() { const s = grSpan(); if (!s) return; const all = grEach(s), must = all.find(([, i]) => gr.all[i].must), r = grPut(all.filter(([, i]) => !gr.all[i].must).map(([r, i]) => [r, i, gr.all[i].is === 'marks' ? 0 : ''])); if (must && !r.k) toast(Tx('SayCannotBeLeftEmpty7qsc', "{} cannot be left empty", gr.all[must[1]].name)); }
  function grKeys(e) {
    const f = e.target, ctrl = e.ctrlKey || e.metaKey, k = e.key, stop = () => { e.preventDefault(); e.stopPropagation(); }; if (e.isComposing) return;
    if (ctrl && e.shiftKey && k.toLowerCase() === 'u') { stop(); grShut(true); return grBig(); }
    if (gr.open) {
      if (k === 'Escape') { stop(); grShut(false); } else if (k === 'Tab') { stop(); grShut(true, 0, e.shiftKey ? -1 : 1); }
      else if (k === 'Enter' && !e.altKey && !ctrl) { stop(); grShut(true, e.shiftKey ? -1 : 1); }
      else if (k === 'Enter') { stop(); const s = grSpan(); if (ctrl && (s.y0 !== s.y1 || s.x0 !== s.x1)) return grShut(true, 0, 0, true); f.setRangeText('\n', f.selectionStart, f.selectionEnd, 'end'); grGrow(); }
      else if (ctrl && k.toLowerCase() === 's') { stop(); grShut(true); if (gr.on.save) gr.on.save(); }
      return;
    }
    const by = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] }[k], page = Math.max(1, Math.floor(($('edbox').clientHeight - gr.on.head()) / GR.high()) - 1), s = grSpan();
    if (by) { stop(); return grMove(...by, e.shiftKey, ctrl); } if (k === 'Tab') { if (!s) return; stop(); return grMove(0, e.shiftKey ? -1 : 1); } if (k === 'PageDown' || k === 'PageUp') { stop(); return grMove(k === 'PageDown' ? page : -page, 0, e.shiftKey); }
    if (k === 'Home' || k === 'End') { stop(); if (ctrl) grPick(k === 'End' ? gr.rows.length - 1 : 0, k === 'End' ? gr.cols.length - 1 : 0, e.shiftKey); else grMove(0, k === 'End' ? 1 : -1, e.shiftKey, true); return; }
    if (ctrl && !e.altKey) {
      const c = k.toLowerCase(); if (c === 'c' || c === 'x') { if (!s) return; f.value = grClip(s); f.select(); setTimeout(() => { if (!gr.open) f.value = ''; if (c === 'x') grEmpty(); }); return; }      // the browser copies what is marked in the field, on every one the same
      const does = { s: () => gr.on.save && gr.on.save(), z: () => grUndo(e.shiftKey), y: () => grUndo(true), a: () => { grPick(0, 0, false, true); grPick(gr.rows.length - 1, gr.cols.length - 1, true, true); }, d: () => s && s.y1 > s.y0 && grPut(grEach(s).filter(([r]) => r !== gr.rows[s.y0]).map(([r, i]) => [r, i, gr.on.is(gr.rows[s.y0], i)])) }[c]; if (does) { stop(); does(); } return;
    }
    if (!s || e.altKey) return; if (k === 'Enter' || k === 'F2') { stop(); if (e.shiftKey) return grMove(-1, 0); return s.c.is === 'marks' ? (k === 'Enter' ? grMove(1, 0) : grFlip()) : grOpen(); }
    if (k === ' ' && s.c.is === 'marks') { stop(); return grFlip(); } if (k === 'Delete' || k === 'Backspace') { stop(); return grEmpty(); } if (k === 'Escape') { gr.to = gr.at; return grSel(); }
    if (k.length === 1) { if (s.c.is === 'marks') return stop(); if (!gr.on.may(s.r, s.c)) { stop(); return toast(gr.on.not(s.r, s.c)); } grOpen(''); }      // the letter that was typed begins what it holds now
  }
  function grInput() {      // what the field in the cell hears, which is made anew with the sheet
    const f = $('edin'); if (!f) return; f.addEventListener('keydown', grKeys); f.addEventListener('blur', () => { if (gr.open && !document.querySelector('dialog[open]')) grShut(true); });
    f.addEventListener('input', () => { if (!gr.open) { const v = f.value; grOpen(v); if (!gr.open) f.value = ''; } else grGrow(); });      // (words that came by voice, or by a keyboard on the screen, with no key pressed)
    f.addEventListener('paste', e => { const t = e.clipboardData ? e.clipboardData.getData('text/plain') : ''; if (gr.open || !t) return; e.preventDefault(); grPaste(t); });
  }
  // A sheet begins, once its page is there. What was chosen in it stays chosen where it is the same one (`same`)
  function gridOn(on, same) {
    const box = $('edbox'), bar = $('edfx'), field = $('edfield'); if (!same) Object.assign(gr, { at: null, to: null, sort: -1, dir: 1 }); gr.on = on; if (gr.want !== null) { const i = on.all().findIndex(c => grKey(c) === gr.want.replace(/^-/, '')); Object.assign(gr, { sort: i, dir: i >= 0 && gr.want[0] === '-' ? -1 : 1, want: null }); } gr.bar = null; gr.wides = { ...((ME.kept || {}).sheet || {}) }; gr.tall = Number((ME.kept || {}).field) || 0; grDraw(); on.did([]); grFollow();
    box.addEventListener('scroll', () => grBody(), { passive: true });
    // the mouse chooses as it goes down, and as far as it is dragged; a finger moves the sheet, and chooses as it is lifted
    const spot = e => { const td = e.target.closest('[data-ed]'), tr = td && td.closest('[data-edy]'); return tr ? [Number(tr.dataset.edy), gr.cols.indexOf(Number(td.dataset.ed))] : null; }, under = e => { const el = document.elementFromPoint(e.clientX, e.clientY); return el ? spot({ target: el }) : null; };
    box.addEventListener('pointerdown', e => {
      if (e.button || e.target.closest('#edin.on, input')) return; const grip = e.target.closest('[data-edgrip]'), fill = e.target.closest('[data-edfill]'), head = e.target.closest('[data-edcol]'), at = spot(e), mouse = e.pointerType !== 'touch';
      if (grip) { e.preventDefault(); const k = Number(grip.dataset.edgrip), x = e.clientX, w = gr.wide[k], c = gr.all[gr.cols[k]]; gr.drag = { move: ev => { gr.wides[c.e] = Math.max(60, Math.min(700, Math.round(w + ev.clientX - x))); grDraw(); }, end: () => keepSoon('sheet', { ...gr.wides }) }; return; }
      if (fill) { e.preventDefault(); const s = grSpan(); if (!s) return; const to = { ...s }; gr.drag = { move: ev => { const p = under(ev); if (!p) return; const down = Math.max(p[0] - s.y1, s.y0 - p[0]), side = Math.max(p[1] - s.x1, s.x0 - p[1]); Object.assign(to, { y0: s.y0, y1: s.y1, x0: s.x0, x1: s.x1 }); if (down >= side) { to.y0 = Math.min(s.y0, p[0]); to.y1 = Math.max(s.y1, p[0]); } else { to.x0 = Math.min(s.x0, p[1]); to.x1 = Math.max(s.x1, p[1]); }
        grPlace($('edsel'), to.y0, to.x0, to.y1, to.x1); }, end: () => { const h = s.y1 - s.y0 + 1, w = s.x1 - s.x0 + 1, from = (at, first, size) => first + ((at - first) % size + size) % size, list = []; for (let y = to.y0; y <= to.y1; y++) for (let x = to.x0; x <= to.x1; x++) if (y < s.y0 || y > s.y1 || x < s.x0 || x > s.x1) list.push([gr.rows[y], gr.cols[x], gr.on.is(gr.rows[from(y, s.y0, h)], gr.cols[from(x, s.x0, w)])]);
          if (!list.length) return grSel(); const r = grPut(list); grPick(to.y0, to.x0, false, true); grPick(to.y1, to.x1, true, true); if (r.not) toast(grSaid(r.k, r.not)); } }; return; }
      if (head && mouse && !e.target.closest('[data-edmenu]')) { e.preventDefault(); const x = Number(head.dataset.edcol); grShut(true); if (!e.shiftKey || !grSpan()) grPick(0, x, false, true); return grPick(gr.rows.length - 1, x, true, true); }
      if (!at || !mouse) return; e.preventDefault(); if (gr.bar) bar.blur(); grShut(true); grPick(...at, e.shiftKey); gr.drag = { move: ev => { const p = under(ev); if (p) grPick(...p, true); }, end: () => {} };
    });
    box.addEventListener('click', e => { const at = spot(e); if (!at) return; const s = grSpan(), here = s && s.y === at[0] && s.x === at[1]; if (e.target.closest('[data-edk]')) { if (e.shiftKey) return; if (!here || s.y0 !== s.y1 || s.x0 !== s.x1) grPick(...at); return grFlip(); } if (e.pointerType === 'touch') { grShut(true); if (here) grOpen(); else grPick(...at); } });
    box.addEventListener('dblclick', e => { if (spot(e) && !e.target.closest('[data-edk]') && !gr.open) grOpen(); });
    // the field over the sheet: what is written there shows in the chosen cell at once, and is its own as the field is left, or with Enter
    const shut = keep => { const o = gr.bar; gr.bar = null; if (o && keep && bar.value !== o.v) grPut([[o.r, o.i, bar.value]]); else if (o) { grEcho(o, gr.on.is(o.r, o.i)); grSel(); } };
    bar.addEventListener('focus', () => { const s = grSpan(); gr.bar = s && !bar.readOnly ? { r: s.r, i: s.i, y: s.y, v: bar.value } : null; }); bar.addEventListener('blur', () => shut(true)); bar.addEventListener('input', () => { if (gr.bar) grEcho(gr.bar, bar.value); });
    bar.addEventListener('keydown', e => {
      const ctrl = e.ctrlKey || e.metaKey, stop = () => { e.preventDefault(); e.stopPropagation(); }; if (e.isComposing) return;
      if (e.key === 'Escape') { stop(); if (gr.bar) bar.value = gr.bar.v; grFocus(); bar.blur(); } else if (ctrl && e.shiftKey && e.key.toLowerCase() === 'u') { stop(); grBig(); } else if (ctrl && e.key.toLowerCase() === 's') { stop(); bar.blur(); if (gr.on.save) gr.on.save(); }
      else if (e.key === 'Enter' && (ctrl || (!grLarge() && !e.shiftKey && !e.altKey))) { stop(); grFocus(); bar.blur(); grMove(1, 0); } else if (e.key === 'Enter' && e.altKey) { stop(); if (bar.readOnly) return; bar.setRangeText('\n', bar.selectionStart, bar.selectionEnd, 'end'); if (gr.bar) grEcho(gr.bar, bar.value); }
    });
    field.addEventListener('pointerdown', e => { if (!e.target.closest('[data-edpull]') || e.button) return; e.preventDefault(); const y = e.clientY, h = field.getBoundingClientRect().height; gr.drag = { move: ev => { grTall(h + ev.clientY - y); grBody(); }, end: () => { keepSoon('field', grLarge() ? gr.tall : 0); grSel(); } }; });
    field.addEventListener('dblclick', e => { if (e.target.closest('[data-edpull]')) grBig(); });
  }
  addEventListener('pointermove', e => { if (gr.drag) gr.drag.move(e); }); for (const kind of ['pointerup', 'pointercancel']) addEventListener(kind, () => { const d = gr.drag; gr.drag = null; if (d) d.end(); });
  addEventListener('resize', () => { if ($('edbox') && gr.on) { grTall(gr.tall); grBody(); grSel(); } });
  holds.push(() => ($('edbox') && (gr.open || gr.bar || gr.drag) ? 'over' : ''));      // nothing is drawn anew under a cell that is being changed
  /* ---------- changing a column, in every line shown ---------- */
  // what "+10", "-5" or "+10%" makes of a number; any other text is what it is to be
  const grMath = (v, by) => { const m = /^([+\-−])\s*(\d+(?:\.\d+)?)\s*(%?)$/.exec(by.trim()), x = Number(v); if (!m) return by.trim(); if (v === '' || !Number.isFinite(x)) return v; const d = (m[1] === '+' ? 1 : -1) * Number(m[2]); return String(Math.max(0, Math.round((m[3] ? x * (1 + d / 100) : x + d) * 100) / 100)); };
  function grColumn(i) {
    const on = gr.on, c = gr.all[i], rows = gr.rows.filter(r => on.may(r, c)), k = rows.length, words = c.is === 'words', math = c.is === 'whole' || c.is === 'number', sort = '<div class="edsorts"><button type="button" class="btn line small" data-edby="1">' + Hx('SaySortUp', "Sort up") + ' ↑</button><button type="button" class="btn line small" data-edby="-1">' + Hx('SaySortDown', "Sort down") + ' ↓</button>'
      + (gr.sort >= 0 ? '<button type="button" class="btn line small" data-edby="0">' + Hx('SayDoNotSort', "Do not sort") + '</button>' : '') + '</div>';
    const body = !k ? '<p class="hint">' + esc((gr.rows[0] && on.not(gr.rows[0], c)) || on.words.none()) + '</p>' : c.is === 'marks' ? '<div class="edsorts"><button type="button" class="btn" data-edtick="1">' + Hx('SayTickInAll02vm', "Tick in all {}", n(k)) + '</button><button type="button" class="btn line" data-edtick="0">' + Hx('SayUntickInAll1xv3', "Untick in all {}", n(k)) + '</button></div>'
      : fl('edto', k === 1 ? on.words.one() : on.words.all(n(k)), words && !c.must ? '<textarea class="field" id="edto" rows="6"></textarea>' : '<input class="field" id="edto" autocomplete="off">', math ? Hx('Say120MakesIt12010AddsTenToEach5TakesFiveOffAnd4d4y', "120 makes it 120. +10 adds ten to each, -5 takes five off, and +10% raises each by a tenth.") : Hx('SayLeftEmptyNothingChangesHere3qec', "Left empty, nothing changes here."))
        + (words ? fl('edfind', Tx('SayOrFindTheseWordsInThem', "Or find these words in them"), '<input class="field" id="edfind" autocomplete="off">') + fl('edput', Tx('SayAndPutTheseInTheirPlace62tj', "and put these in their place"), '<input class="field" id="edput" autocomplete="off">') : '');
    const d = dialog(c.name, on.pic(), (c.about ? '<p class="hint">' + esc(c.about) + '</p>' : '') + sort + body + dlgEnd(!k || c.is === 'marks' ? '' : Tx('SayChange963h', "Change {}", n(k)))); dlgApp(on.app);
    d.querySelectorAll('[data-edby]').forEach(b => b.addEventListener('click', () => { gr.dir = Number(b.dataset.edby); gr.sort = gr.dir ? i : -1; d.dataset.dirty = ''; d.close(); grDraw(); on.did([]); }));
    d.querySelectorAll('[data-edtick]').forEach(b => b.addEventListener('click', () => { d.close(); grPut(rows.map(r => [r, i, Number(b.dataset.edtick)])); }));
    d.querySelector('form').addEventListener('submit', e => {
      e.preventDefault(); const to = ($('edto') || {}).value || '', find = ($('edfind') || {}).value || '', put = ($('edput') || {}).value || '', hit = find ? rows.filter(r => String(on.is(r, i)).includes(find)) : [];
      if (find && !hit.length) return sayIn(e.target, on.words.nohit());
      d.close(); if (find) { const r = grPut(hit.map(r => [r, i, String(on.is(r, i)).split(find).join(put)])); toast(grSaid(r.k)); } else if (to.trim()) grPut(rows.map(r => [r, i, math ? grMath(String(on.is(r, i)), to) : to]));
    });
  }
  /* ---------- a sheet follows Mench ----------
     An open sheet asks what is new, with the mark of what it shows, and the question waits at the server until something is (13790.live.js). What came is put where it stands and shines for a moment. Nothing moves under whoever
     reads: no line changes its place because what it is sorted by did, and where lines or columns come or go what was in sight stays there. A cell that is in hand stays as it is until it is left. While nobody sees the page nothing
     is asked. A sheet that follows says, as `live`:

       held()        what it shows: { at: its mark, rows, … }. The lines that come are put into it;  line(x) a line as the server gives it, made what it is here;  id(r) what the server knows a line by
       url(at)       what is asked
       cols(over)    the columns, from what stands over the lines;  over(x) that is what stands over them from now on
       says(r, c, i) all that a cell holds, as text, so that two readings are told apart: its line, its column, and the place that has in the same reading
       busy()        something is being written;  wrote() when the last of it was, in milliseconds. An answer that was asked for before may not know of it, and is asked for again
       took()        it is there, and not drawn yet */
  const grRest = ms => new Promise(done => setTimeout(done, ms)), grHand = () => !!(gr.open || gr.bar || gr.drag || document.querySelector('dialog[open]'));
  async function grFollow() {
    const mine = ++gr.turn, on = gr.on, of = on.live, here = () => mine === gr.turn && gr.on === on && grHere(), free = async () => { while (here() && grHand()) await grRest(300); return here(); }; if (!of) return;
    while (here()) {
      const began = Date.now(), { at } = of.held(); if (!at || document.hidden || of.busy() || began - of.wrote() < 300) { await grRest(300); continue; }
      const r = await ask(of.url(at)); if (!here()) return;
      if (of.held().at === at && !of.busy() && of.wrote() < began) {
        if (!r || !r.at) { if (r && r.locked) return void render(); await grRest(4000); } else if (!r.same) { if (!grNews(r)) await free(); else if (gr.late && await free()) grAgain(); }
      }
      const left = 900 - (Date.now() - began); if (left > 0) await grRest(left);
    }
  }
  // The sheet drawn anew with other lines or columns, and what was in sight still there
  function grAgain() {
    const box = $('edbox'), high = GR.high(), y0 = Math.floor(box.scrollTop / high), top = y0 > 0 && gr.rows[y0], off = box.scrollTop - y0 * high; gr.late = false; grDraw();
    const y = top ? gr.line.get(gr.on.id(top)) : undefined; if (y !== undefined && y !== y0) { box.scrollTop = y * high + off; grBody(); }
  }
  // What is new, put into the sheet: { since, rows: the lines that say something else, gone, order, head }, or the whole of it, with no `since`. False where it has to wait: a window is open over the sheet, or the very cell in hand, its line or a column in sight is another or gone
  function grNews(r) {
    const on = gr.on, of = on.live, held = of.held(), id = of.id, { rows = [], since, gone, order, head, ok, at, same, ...all } = r, over = since === undefined ? all : head, came = rows.map(of.line), by = new Map(held.rows.map(x => [id(x), x])), ids = new Set(came.map(id));
    const places = since === undefined ? [...ids] : order, left = since === undefined ? [...by.keys()].filter(h => !ids.has(h)) : gone || [], was = on.all(), now = over ? of.cols(over) : was, before = new Map(was.map((c, i) => [grKey(c), i])), after = new Map(now.map((c, i) => [grKey(c), i])), cells = [], fresh = came.filter(x => !by.has(id(x))), hand = gr.open || gr.bar;
    for (const x of came) { const had = by.get(id(x)); if (had) now.forEach((c, i) => { const j = before.get(grKey(c)); if (j === undefined || of.says(had, was[j], j) !== of.says(x, c, i)) cells.push([had, grKey(c)]); }); }
    if (document.querySelector('dialog[open]') || (grHand() && gr.cols.some(i => !after.has(grKey(was[i])))) || (hand && (left.includes(id(hand.r)) || cells.some(([x, k]) => x === hand.r && k === grKey(was[hand.i]))))) return false;
    for (const x of came) { const had = by.get(id(x)); if (!had) { by.set(id(x), x); continue; } for (const k of Object.keys(had)) if (!(k in x)) delete had[k]; Object.assign(had, x); }      // (the line stays the one it is, so whatever points at it goes on doing so)
    for (const h of left) by.delete(h); if (places) held.rows = places.map(h => by.get(h)).filter(Boolean); if (over) of.over(over); held.at = at; if (of.took) of.took();
    // the columns have other places among all of them: whatever names one by its place goes with it
    const to = i => after.get(grKey(was[i])) ?? -1, shown = gr.cols.map(i => grKey(was[i])).join(' '), lines = new Set(gr.rows.map(on.id)); gr.all = on.all(); if (over) { gr.cols = gr.cols.map(to); if (gr.sort >= 0) gr.sort = to(gr.sort); if (hand) hand.i = to(hand.i); }
    const nextCols = on.cols().map(i => grKey(gr.all[i])).join(' '), nextRows = on.rows(); gr.late = shown !== nextCols || nextRows.length !== lines.size || nextRows.some(x => !lines.has(on.id(x)));
    if (gr.late && !grHand()) grAgain(); else { grHeads(); grBody(true); if (gr.bar) grEcho(gr.bar, $('edfx').value); grSel(); }
    const shine = (x, i) => { const y = gr.line.get(on.id(x)), td = gr.seen && y >= gr.seen.y0 && y < gr.seen.y1 && grSpot(y, i); if (td) td.classList.add('ednew'); }; for (const [x, k] of cells) shine(x, after.get(k)); for (const x of fresh) for (const i of gr.cols) shine(x, i); return true;
  }
  // the lines in the order of the column they are sorted by: the ones that hold nothing there last, either way
  const grSorted = all => { if (gr.sort < 0) return all; const val = r => gr.on.is(r, gr.sort), none = r => val(r) === '' || val(r) === 0; return all.slice().sort((a, b) => none(a) - none(b) || gr.dir * String(val(a)).localeCompare(String(val(b)), undefined, { numeric: true, sensitivity: 'base' })); };
  /* ---------- to a spreadsheet and back ---------- */
  const grCsv = v => /[\t\r\n"]/.test(v) ? '"' + String(v).replace(/"/g, '""') + '"' : String(v), grOut = (r, i) => grCsv(gr.all[i].is === 'marks' ? (gr.on.is(r, i) ? 'TRUE' : 'FALSE') : String(gr.on.is(r, i)));
  function grGrid(text) {      // the cells of what a spreadsheet copies: lines of cells with a tab between them, one that holds a line break in quotation marks
    const out = [[]]; let at = '', inside = false; const t = text.replace(/\r\n?/g, '\n').replace(/\n$/, '');
    for (let i = 0; i < t.length; i++) { const x = t[i]; if (inside) { if (x === '"' && t[i + 1] === '"') { at += '"'; i++; } else if (x === '"') inside = false; else at += x; } else if (x === '"' && at === '') inside = true; else if (x === '\t' || x === '\n') { out[out.length - 1].push(at); at = ''; if (x === '\n') out.push([]); } else at += x; }
    out[out.length - 1].push(at); return out;
  }
  // Where a block of h lines and w columns goes among the H and W that are chosen: into all of them where it fits them a whole number of times, one cell always; else once, from the first of them on. [[y, x, the block's y, its x]]
  function grTiles(h, w, H, W) { const ny = H % h ? h : H, nx = W % w ? w : W, out = []; for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) out.push([y, x, y % h, x % w]); return out; }
  const grClip = s => { const out = []; for (let y = s.y0; y <= s.y1; y++) { const line = []; for (let x = s.x0; x <= s.x1; x++) line.push(grOut(gr.rows[y], gr.cols[x])); out.push(line.join('\t')); } return out.join('\n'); };
  // all that is shown, with the handle of each line, for a spreadsheet: true once it is copied
  async function grCopy() {
    const { rows, cols, on } = gr, text = [[grCsv(on.words.title()), '@', ...cols.map(i => grCsv(gr.all[i].name))], ...rows.map(r => [grCsv(on.t(r)), '@' + on.id(r), ...cols.map(i => grOut(r, i))])].map(l => l.join('\t')).join('\n');
    try { await navigator.clipboard.writeText(text); return true; } catch (e) { toast(Tx('SayItCouldNotBeCopiedHere', "It could not be copied here")); return false; }
  }
  // What is pasted: a table that was copied from here, its lines found by their handles and its columns by their names; else cells, into the ones that are chosen
  function grPaste(text) {
    const grid = grGrid(text), whole = grid[0].length > 2 && grid[0][1].trim() === '@', s = grSpan(), list = [], wide = grid.reduce((w, l) => Math.max(w, l.length), 0); let lost = 0;
    if (whole) { const names = grid[0].slice(2).map(name => gr.all.findIndex(c => low(c.name) === low(name.trim()))); for (const line of grid.slice(1)) { const r = gr.on.row(String(line[1] || '').trim().replace(/^@/, '')); if (!r) { if (line.join('').trim()) lost++; continue; } names.forEach((i, x) => { if (i >= 0 && line[x + 2] !== undefined && grOut(r, i) !== grCsv(line[x + 2])) list.push([r, i, line[x + 2]]); }); } }
    else if (s) { const to = grTiles(grid.length, wide, s.y1 - s.y0 + 1, s.x1 - s.x0 + 1); for (const [y, x, gy, gx] of to) { const r = gr.rows[s.y0 + y], i = gr.cols[s.x0 + x]; if (!r || i === undefined) lost++; else if (grid[gy][gx] !== undefined) list.push([r, i, grid[gy][gx]]); } const [y, x] = to[to.length - 1]; grPick(s.y0, s.x0, false, true); grPick(s.y0 + y, s.x0 + x, true, true); }
    else return; const r = grPut(list); if (whole || r.not || lost) toast([grSaid(r.k, r.not), lost ? (whole ? gr.on.words.lost(n(lost), lost) : Tx('SayCellsHadNoPlaceLeft6qml', "{} cells had no place left", n(lost))) : ''].filter(Boolean).join('. '));
  }
  document.addEventListener('click', e => {
    if (!e.target.closest || !$('edbox') || !gr.on) return; const menu = e.target.closest('[data-edmenu]'), undo = e.target.closest('[data-edundo]');
    if (menu) { grShut(true); return void grColumn(Number(menu.dataset.edmenu)); } if (undo) { grShut(true); grUndo(!!undo.dataset.edundo); return grTouch() ? undefined : grFocus(); } if (e.target.closest('[data-edbig]')) grBig();
  });
  // with nothing in hand the keys are the sheet's: they go to its field
  document.addEventListener('keydown', e => { if (e.target === document.body && $('edin') && gr.at && !document.querySelector('dialog[open]')) { grFocus(); grKeys(Object.assign(Object.create(null), { target: $('edin'), key: e.key, ctrlKey: e.ctrlKey, metaKey: e.metaKey, shiftKey: e.shiftKey, altKey: e.altKey, preventDefault: () => e.preventDefault(), stopPropagation: () => e.stopPropagation() })); } });
