  /* Editor, a tab of Listings (apps/3900242.editor.js): many listings changed at once, in three sheets (@EditorParts). A line is a listing, a column something its PMS keeps of it. A sheet has the whole window from left to right, beside
     the menu's icons (SHEETS, page/shell.js), and is used as any spreadsheet is:

       a press on a cell      chooses it, and the bar over the sheet shows all it holds. A second press, Enter, or typing changes it there; the bar changes it too
       a tick                 is put on and taken off by a press on it, or by the space bar, in all that is chosen
       several cells          are chosen by dragging, with Shift, or by the head of their column. What was copied goes into all of them, from here or from another spreadsheet; the corner of what is chosen fills what it is dragged over
       the arrow of a head    changes its column in every listing shown, and sorts by it

     What was changed stands out and is kept here, through every filter and every sheet (`ed.now`), until Save, which says how many changes it sends. Nothing is written or sent before that. */
  const ed = { data: null, q: '', col: '', conn: '', every: false, sort: -1, dir: 1, now: new Map(), steps: {}, at: null, to: null, rows: [], cols: [], wide: [], left: [], open: null, bar: null, drag: null, waits: [], timer: 0, sent: 0, saving: false, done: false };      // now: key → { h, p, k, to, was, t: the listing's name, name: the column's }
  const edParts = () => menuChoices('EditorParts'), edUrl = e => urlOf('listingeditor') + (e === edParts()[0] ? '' : '&part=' + e.handle.toLowerCase());
  const edPart = () => { const all = edParts(), at = (new URLSearchParams(location.search).get('part') || '').toLowerCase(); return (at && all.find(e => e.handle.toLowerCase() === at)) || all[0]; };      // the sheet its address names
  const edAsk = part => '/api/listings/editor?part=' + part + '&genie=' + pk.genie + '&active=' + pk.pms, edTicks = () => ed.data.part === 'checklist', edTouch = () => matchMedia('(pointer: coarse)').matches;
  const ED = { head: () => edTicks() ? 154 : 44, high: () => edTouch() ? 36 : 29, first: () => innerWidth < 690 ? 132 : 200 };      // how high the head and a line are, and how wide the first column (apps/3900242.css draws them so)
  views.listingeditor = async () => {
    document.title = W('ListingEditor') + ' | ' + SITE.name;
    if (!ME) return signInFirst();
    const part = edPart(), r = await get(edAsk(part.key)), not = pfNot('ListingEditor', 'listingeditor', r, Tx('SayListingsAreChangedHereByWhoeverMadeTheConnec4pr5', "{Listings} are changed here by whoever made the {connection} that brings them in.")); if (not) return not;
    if (!r.rows.length) return pfNone('ListingEditor');
    const col = new URLSearchParams(location.search).get('col'); if (!ed.data || ed.data.part !== r.part) Object.assign(ed, { sort: -1, at: null, to: null, col: '' }); if (col && ed.asked !== location.search) { ed.asked = location.search; ed.col = col; }      // (a tag that was opened in the Checklist from another tab)
    edTake(r); ready = edReady;
    return appHead('ListingEditor') + '<div class="edg fills' + (edTicks() ? ' ticks' : '') + '"><nav class="chips" id="edparts" aria-label="' + esc(W('EditorParts')) + '">' + edParts().map(e => '<a data-keep href="' + esc(edUrl(e)) + '"' + (e === part ? ' aria-current="page"' : '') + ' title="' + esc(e.about) + '">' + esc(e.name) + '</a>').join('') + '</nav>'
      + '<div class="tfind">' + icon('search') + '<input type="search" id="edq" class="field" placeholder="' + Hx('SaySearchTheListings', "Search the {listings}") + '" aria-label="' + Hx('SaySearchTheListings', "Search the {listings}") + '" autocomplete="off"></div>' + '<div class="edf" id="edfilters"></div><div class="edsave" id="edsave"></div><div id="edsay"></div>'
      + '<div class="edfx"><div class="edname" id="edname"></div><textarea id="edfx" rows="2" spellcheck="true" aria-label="' + Hx('SayWhatTheChosenCellHolds', "What the chosen cell holds") + '"></textarea></div><div class="edbox" id="edbox"></div></div>';
  };
  // what the server gave, a tick held as 1 like any other value
  function edTake(r) { for (const x of r.rows) if (Array.isArray(x.v)) x.v = Object.fromEntries(x.v.map(i => [i, 1])); ed.data = r; }
  /* ---------- what a cell holds, and whether it may be changed ---------- */
  const edKey = (r, c) => r.h + ' ' + c.p + ' ' + c.k, edWait = (r, i) => (r.w || []).find(w => w.k === i), edNone = i => ed.data.cols[i].is === 'marks' ? 0 : '';
  const edWas = (r, i) => { const w = edWait(r, i); return w ? w.to : (r.v || {})[i] ?? edNone(i); }, edIs = (r, i) => { const x = ed.now.get(edKey(r, ed.data.cols[i])); return x ? x.to : edWas(r, i); };      // what it was before it was changed here, and what it is to be
  // why it is not changed here, or '' where it may be: a unit has the amenities of its multi-unit, and none of its own
  const edNot = (r, c) => { const on = ed.data.connections[r.c]; return !c.by.includes(r.c) ? Tx('SayItsPMSHasNoSuchField75ni', "Its {PMS} has no such field") : c.p === 'Amenities' && r.up ? Tx('SayWhatItsMultiUnitSaysHoldsForIt1dkz', "What its {multi-unit} says holds for it")
    : c.ro ? Tx('SayItIsChangedAtAndOnlyShownHere9mc7', "It is changed at {}, and only shown here", on.pms) : !on.own ? Tx('SaySharedWithYouAndChangedByWhoeverMadeIt7oaf', "Shared with you, and changed by whoever made it: {}.", '@' + on.h) : !on.can.includes(c.p) ? Tx('SayItMayOnlyBeReadHere', "It may only be read here") : ''; };
  const edMay = (r, c) => c.by.includes(r.c) && !c.ro && !(c.p === 'Amenities' && r.up) && ed.data.connections[r.c].can.includes(c.p);
  // what was typed or pasted, as its column holds it: a time of day as 16:00, an amount without its sign, a day as 2027-01-31, a tick as 1 or 0
  function edFit(is, text) {
    const v = String(text ?? '').replace(/\r/g, '').trim(); if (is === 'marks') return /^(1|x|yes|true|✓|✔|☑)$/i.test(v) ? 1 : 0;
    if (is === 'time') { const m = /^(\d{1,2})(?:[:.h](\d\d))?(?::\d\d)?\s*(a\.?m\.?|p\.?m\.?)?$/i.exec(v); if (!m || (!m[2] && !m[3])) return v; const h = m[3] ? Number(m[1]) % 12 + (/^p/i.test(m[3]) ? 12 : 0) : Number(m[1]); return String(h).padStart(2, '0') + ':' + (m[2] || '00'); }
    if (is === 'number' || is === 'whole') { const t = v.replace(/^[^\d.-]*(?=[\d.-])|[^\d.]*$/g, '').replace(/,(?=\d{3}(\D|$))/g, ''); return /^-?\d*\.?\d+$/.test(t) && !/[a-z]{4,}/i.test(v) ? String(Number(t)) : v; }
    if (is === 'date' && v && !/^\d{4}-\d\d-\d\d/.test(v)) { const d = new Date(v); return isNaN(d) ? v : d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
    return v;
  }
  /* Cells changed in one go: list = [[a line, a column, what it is to be]]. They are one step of Undo. Gives how many are another now, and how many may not be changed */
  function edPut(list, asIs) {      // asIs: not brought into the form its column holds
    let not = 0; const step = [];
    for (const [r, i, to] of list) {
      const c = ed.data.cols[i]; if (!r || !c || !edMay(r, c)) { not++; continue; }
      const had = edIs(r, i), now = asIs ? to : edFit(c.is, to), key = edKey(r, c), was = ed.now.has(key) ? ed.now.get(key).was : edWas(r, i); if (String(now) === String(had)) continue;
      if (String(now) === String(was)) ed.now.delete(key); else ed.now.set(key, { h: r.h, p: c.p, k: c.k, to: now, was, t: r.t, name: c.name }); step.push([r.h, c.p + c.k, had, now]);
    }
    if (step.length) { const s = edSteps(); s.done.push(step); s.back = []; ed.done = false; } edBody(true); edSel(); edBar(); return { k: step.length, not };
  }
  const edSteps = () => ed.steps[ed.data.part] || (ed.steps[ed.data.part] = { done: [], back: [] });
  function edUndo(again) {      // the last step of this sheet taken back, or done again
    const s = edSteps(), step = (again ? s.back : s.done).pop(); if (!step) return; const kept = { done: [...s.done], back: [...s.back] }, at = k => ed.data.cols.findIndex(c => c.p + c.k === k);
    edPut(step.map(([h, k, had, now]) => [edRow(h), at(k), again ? now : had]), true); ed.steps[ed.data.part] = { done: again ? [...kept.done, step] : kept.done, back: again ? kept.back : [...kept.back, step] };
    const y = ed.rows.findIndex(r => r.h === step[0][0]), x = ed.cols.indexOf(at(step[0][1])); if (y >= 0 && x >= 0) edPick(y, x); edBar();
  }
  const edRow = h => ed.data.rows.find(r => r.h === h), edSaid = (k, not) => [k === 1 ? Tx('Say1Change2x1p', "1 change") : Tx('SayChanges0z5o', "{} changes", n(k)), not ? (not === 1 ? Tx('Say1CellThereIsNotChangedHere3868', "1 cell there is not changed here") : Tx('SayCellsThereAreNotChangedHere59f8', "{} cells there are not changed here", n(not))) : ''].filter(Boolean).join('. ');
  /* ---------- the sheet ---------- */
  const edRows = () => { const want = low(ed.q).split(/\s+/).filter(Boolean), { rows, cols, connections } = ed.data;
    const all = rows.filter(r => r.v && pkFit(r) && (!ed.conn || connections[r.c].h === ed.conn) && (!want.length || (hay => want.every(w => hay.includes(w)))(low([r.t, r.where, ...(edTicks() ? Object.keys(r.v).map(i => cols[i].name) : Object.values(r.v))].join(' ')))));
    if (ed.sort < 0) return all; const val = r => edIs(r, ed.sort), none = r => val(r) === '' || val(r) === 0; return all.slice().sort((a, b) => none(a) - none(b) || ed.dir * String(val(a)).localeCompare(String(val(b)), undefined, { numeric: true, sensitivity: 'base' })); };
  // the columns: a field of a listing always, and of the rest the ones some listing has, unless all are asked for; in the Checklist, those whose name says what is looked for
  const edCols = () => { const held = new Set(ed.data.rows.filter(r => r.v && (!ed.conn || ed.data.connections[r.c].h === ed.conn)).map(r => r.c)), mine = new Set([...ed.now.values()].map(x => x.p + x.k)), want = low(ed.col).split(/\s+/).filter(Boolean);
    return ed.data.cols.map((c, i) => i).filter(i => { const c = ed.data.cols[i]; return c.by.some(b => held.has(b)) && (ed.every || c.n || (c.p === 'Listings' && !c.ro) || mine.has(c.p + c.k)) && want.every(w => low(c.name).includes(w)); }); };
  const edOne = v => String(v).replace(/\s*\n\s*/g, ' ⏎ ');      // on one line
  function edWidth(i) {      // as wide as most of what it holds, unless it was dragged to another width
    const c = ed.data.cols[i], own = ed.wides[c.p + c.k]; if (own) return own; if (c.is === 'marks') return 34; if (c.is !== 'words') return 88;
    const long = ed.rows.map(r => edOne(edIs(r, i)).length).sort((a, b) => a - b), most = long[Math.floor(long.length * .9)] || 0; return Math.max(110, Math.min(most > 90 ? 230 : 390, Math.round(most * 6.7) + 20));
  }
  function edCell(r, i) {
    const c = ed.data.cols[i], x = ed.now.get(edKey(r, c)), w = edWait(r, i), v = edIs((c.p === 'Amenities' && r.up && edRow(r.up)) || r, i), way = x ? ' ednow' : w ? (w.state === 'waiting' ? ' edway' : ' edoff') : '';
    return '<td class="edc' + (c.is === 'marks' ? ' tick' : c.is === 'words' ? '' : ' num') + (edMay(r, c) ? '' : ' no') + way + (c.most && String(v).length > c.most ? ' over' : '') + '" data-ed="' + i + '">' + (c.is === 'marks' ? (c.by.includes(r.c) ? '<i class="edk' + (v ? ' on' : '') + '" data-edk></i>' : '') : esc(edOne(v).slice(0, 160))) + '</td>';
  }
  const edHead = (i, k) => { const c = ed.data.cols[i], tick = c.is === 'marks'; return '<th scope="col" class="' + (tick ? 'edv' : '') + (c.ro ? ' ro' : '') + (c.p === 'ListingTags' ? ' tag' : '') + '" data-edcol="' + k + '" title="' + esc([c.name, c.about, Tx('SayListings8f6b', "{} {listings}", n(c.n))].filter(Boolean).join('\n')) + '"><span>' + esc(c.name) + '</span>'
    + '<button type="button" class="edm" data-edmenu="' + i + '" tabindex="-1" aria-label="' + esc(Tx('SayChangeOrSort6xls', "Change or sort {}", c.name)) + '">' + (ed.sort === i ? (ed.dir > 0 ? '↑' : '↓') : icon('chevron-down')) + '</button>' + (tick ? '' : '<i class="edgrip" data-edgrip="' + k + '"></i>') + '</th>'; };
  function edDraw() {
    const box = $('edbox'); if (!ed.data || !box) return; const at = [box.scrollLeft, box.scrollTop], typing = document.activeElement && document.activeElement.id === 'edqc' ? document.activeElement.selectionStart : -1;
    ed.rows = edRows(); ed.cols = edCols(); ed.wide = ed.cols.map(edWidth); ed.left = []; const all = ed.wide.reduce((x, w, k) => { ed.left[k] = x; return x + w; }, 0), { rows, cols } = ed, first = ED.first(), find = edTicks() ? '<input type="search" id="edqc" class="field" value="' + esc(ed.col) + '" placeholder="' + Hx('SayFindAColumn', "Find a column") + '" aria-label="' + Hx('SayFindAColumn', "Find a column") + '" autocomplete="off">' : '';
    edFilters(); edGives(); if (ed.open) ed.open = null;
    box.innerHTML = !rows.length ? empty(Tx('SayNothingHere', "Nothing here"), Tx('SayNoListingFitsTheseFilters', "No {listing} fits these filters")) : '<div class="edcan" style="width:' + (first + all) + 'px;height:' + (ED.head() + rows.length * ED.high()) + 'px;--edf:' + first + 'px;--edh:' + ED.head() + 'px;--edr:' + ED.high() + 'px">'
      + '<table class="edt" style="width:' + (first + all) + 'px"><colgroup><col style="width:' + first + 'px">' + ed.wide.map(w => '<col style="width:' + w + 'px">').join('') + '</colgroup><thead><tr><th scope="col" class="edl">' + find + '<span>' + esc(W('Listings')) + ' <small>' + n(rows.length) + '</small></span></th>' + cols.map(edHead).join('') + '</tr></thead><tbody></tbody></table>'
      + '<div class="edsel" id="edsel" hidden><i data-edfill></i></div><div class="edcur" id="edcur" hidden></div><textarea id="edin" rows="1" spellcheck="true" autocapitalize="off" autocomplete="off"></textarea></div>';
    [box.scrollLeft, box.scrollTop] = at; if (typing >= 0 && $('edqc')) { $('edqc').focus({ preventScroll: true }); $('edqc').setSelectionRange(typing, typing); } edInput(); edBody(true); edSel(); edBar();
  }
  // Only the lines and the columns near what is in sight are drawn, and anew as the sheet is moved: a sheet of any size answers at once
  function edBody(force) {
    const box = $('edbox'), body = box && box.querySelector('tbody'); if (!body) return; const { rows, cols, left, wide } = ed, high = ED.high(), all = cols.length, step = (v, up) => Math.floor(v / 10) * 10 + (up ? 20 : -10);
    const y0 = Math.max(0, step(box.scrollTop / high)), y1 = Math.min(rows.length, step((box.scrollTop + box.clientHeight) / high, true)), near = x => { let k = left.findIndex((l, i) => l + wide[i] > x); if (k < 0) k = all; return k; };
    const x0 = Math.max(0, step(near(box.scrollLeft))), x1 = Math.min(all, step(near(box.scrollLeft + box.clientWidth), true)), at = [y0, y1, x0, x1].join(); if (!force && at === ed.drawn) return; ed.drawn = at;
    const gap = k => k > 0 ? '<td class="edg0" colspan="' + k + '"></td>' : '', pad = k => k > 0 ? '<tr class="edp" style="height:' + k * high + 'px"><td colspan="' + (all + 1) + '"></td></tr>' : '';
    body.innerHTML = pad(y0) + rows.slice(y0, y1).map((r, k) => '<tr data-edy="' + (y0 + k) + '"' + (r.multi ? ' class="multi"' : r.up ? ' class="unit"' : '') + '><th scope="row" class="edl"><button type="button" class="pflink" data-pfone="' + esc(r.h) + '" title="' + esc(r.t) + '" tabindex="-1">' + esc(r.t) + '</button></th>' + gap(x0) + cols.slice(x0, x1).map(i => edCell(r, i)).join('') + gap(all - x1) + '</tr>').join('') + pad(rows.length - y1);
  }
  /* ---------- what is chosen ---------- */
  // where the chosen cell stands among what is shown (y, x), and from where to where the chosen ones go; null where it is not among them
  function edSpan() {
    const spot = o => { const y = o ? ed.rows.findIndex(r => r.h === o.h) : -1, x = o ? ed.cols.findIndex(i => ed.data.cols[i].p + ed.data.cols[i].k === o.k) : -1; return y < 0 || x < 0 ? null : { y, x }; }, a = spot(ed.at), b = spot(ed.to) || a;
    return a && { ...a, y0: Math.min(a.y, b.y), y1: Math.max(a.y, b.y), x0: Math.min(a.x, b.x), x1: Math.max(a.x, b.x), ty: b.y, tx: b.x, r: ed.rows[a.y], i: ed.cols[a.x], c: ed.data.cols[ed.cols[a.x]] };
  }
  const edEach = s => { const out = []; for (let y = s.y0; y <= s.y1; y++) for (let x = s.x0; x <= s.x1; x++) out.push([ed.rows[y], ed.cols[x]]); return out; };
  const edPlace = (el, y0, x0, y1, x1) => { Object.assign(el.style, { left: ED.first() + ed.left[x0] + 'px', top: ED.head() + y0 * ED.high() + 'px', width: ed.left[x1] + ed.wide[x1] - ed.left[x0] + 'px', height: (y1 - y0 + 1) * ED.high() + 'px' }); el.hidden = false; };
  function edPick(y, x, grow, still) {      // grow: as far as there, from the one that is chosen
    if (!ed.rows.length || !ed.cols.length) return; y = Math.max(0, Math.min(ed.rows.length - 1, y)); x = Math.max(0, Math.min(ed.cols.length - 1, x)); const c = ed.data.cols[ed.cols[x]], spot = { h: ed.rows[y].h, k: c.p + c.k };
    if (grow && edSpan()) ed.to = spot; else ed.at = ed.to = spot; if (!still) edSeen(y, x); edSel(); if (!edTouch()) edFocus();
  }
  const edFocus = () => { const f = $('edin'); if (f && document.activeElement !== f && !document.querySelector('dialog[open]')) f.focus({ preventScroll: true }); };
  function edSeen(y, x) {      // the sheet moved as far as brings a cell in sight, beside the names and under the head
    const box = $('edbox'), top = y * ED.high(), left = ed.left[x], w = box.clientWidth - ED.first(), h = box.clientHeight - ED.head();
    if (top < box.scrollTop) box.scrollTop = top; else if (top + ED.high() > box.scrollTop + h) box.scrollTop = top + ED.high() - h; if (left < box.scrollLeft) box.scrollLeft = left; else if (left + ed.wide[x] > box.scrollLeft + w) box.scrollLeft = Math.min(left, left + ed.wide[x] - w); edBody();
  }
  // What is chosen, drawn over the sheet, and what the cell holds, in the bar
  function edSel() {
    const s = edSpan(), sel = $('edsel'), cur = $('edcur'), f = $('edin'), bar = $('edfx'), name = $('edname'); if (!name) return;
    if (!s) { for (const x of [sel, cur]) if (x) x.hidden = true; name.innerHTML = '<small>' + Hx('SayPressACellToSeeAllItHoldsAndAgainToChangeItC0rdm', "Press a cell to see all it holds, and again to change it. Copy one, choose as many as you like, and paste it into all of them.") + '</small>'; bar.value = ''; bar.readOnly = true; bar.parentElement.classList.add('none'); return; }
    const { r, i, c } = s, many = (s.y1 - s.y0 + 1) * (s.x1 - s.x0 + 1), v = edIs(r, i), x = ed.now.get(edKey(r, c)), w = edWait(r, i), not = edNot(r, c), yes = b => b ? Tx('SayYes', "Yes") : Tx('SayNo', "No");
    edPlace(cur, s.y, s.x, s.y, s.x); edPlace(sel, s.y0, s.x0, s.y1, s.x1); sel.classList.toggle('one', many === 1); sel.classList.toggle('shut', !edMay(r, c)); bar.parentElement.classList.remove('none');
    const says = [many > 1 ? Tx('SayCellsChosen61ey', "{} cells chosen", n(many)) : '', x ? Tx('SayItWas58bf', "It was: {}", c.is === 'marks' ? yes(x.was) : x.was === '' ? '–' : edOne(x.was).slice(0, 80)) : w ? (w.state === 'refused' ? Tx('SayNotTaken7q18', "Not taken: {}", w.error || '') : w.state === 'asks' ? Tx('SaySomebodyChangedItAtThePMSTooATaskAsksYouWhic9jiu', "Somebody changed it at the {PMS} too: a task asks you which one stands") : Tx('SayOnItsWayToThePMS12o4', "On its way to the {PMS}")) : '', not,
      c.most ? Tx('SayOfCharacters0x5d', "{} of {} characters", String(v).length, c.most) : ''].filter(Boolean);
    name.innerHTML = '<b>' + esc(c.name) + '</b><span>' + esc(r.t) + '</span>' + (says.length ? '<small' + (w && w.state !== 'waiting' && !x ? ' class="bad"' : '') + '>' + esc(says.join(' · ')) + '</small>' : '');
    if (document.activeElement !== bar) bar.value = c.is === 'marks' ? yes(v) : String(v); bar.readOnly = c.is === 'marks' || !!not;
    if (!ed.open) { edPlace(f, s.y, s.x, s.y, s.x); f.setAttribute('aria-label', [c.name, r.t, c.is === 'marks' ? yes(v) : String(v) || Tx('SayEmpty4l69', "empty"), ...says].join(', ')); }
  }
  /* ---------- changing a cell where it stands ---------- */
  /* The field in the chosen cell (#edin) hears every key, whether it is seen or not: out of sight it moves what is chosen, copies and pastes, and the first letter that is typed shows it, over the cell and as large as its words need */
  function edOpen(text) {      // text: what it begins with; left out, all that the cell holds
    const s = edSpan(), f = $('edin'); if (!s || !f) return; if (!edMay(s.r, s.c)) return toast(edNot(s.r, s.c)); if (s.c.is === 'marks') return edFlip();
    ed.open = { r: s.r, i: s.i, y: s.y, x: s.x }; f.value = text === undefined ? String(edIs(s.r, s.i)) : text; f.classList.add('on'); edGrow(); f.focus({ preventScroll: true }); f.setSelectionRange(f.value.length, f.value.length);
  }
  function edGrow() {      // as wide and as high as its words need, and never out of sight
    const o = ed.open, f = $('edin'), box = $('edbox'); if (!o || !f) return; const line = ed.data.cols[o.i].is !== 'words', w = Math.max(ed.wide[o.x], line ? 0 : Math.min(460, box.clientWidth - 24)), left = Math.max(box.scrollLeft + 8, Math.min(ED.first() + ed.left[o.x], box.scrollLeft + box.clientWidth - w - 8));
    f.style.width = w + 'px'; f.style.height = 'auto'; const h = Math.min(Math.max(ED.high(), f.scrollHeight + 2), box.clientHeight * .7), top = Math.max(box.scrollTop + 4, Math.min(ED.head() + o.y * ED.high(), box.scrollTop + box.clientHeight - h - 8)); Object.assign(f.style, { height: h + 'px', left: left + 'px', top: top + 'px' });
  }
  function edShut(keep, dy = 0, dx = 0, all = false) {      // all: into every cell that is chosen
    const o = ed.open, f = $('edin'); if (!o) return; ed.open = null; const v = f.value; f.value = ''; f.classList.remove('on'); f.removeAttribute('style');
    if (keep) edPut(all ? edEach(edSpan()).map(([r, i]) => [r, i, v]) : [[o.r, o.i, v]]); else edSel(); if (dy || dx) edMove(dy, dx);
  }
  function edMove(dy, dx, grow, far) {
    const s = edSpan(); if (!s) return edPick(0, 0); const y = grow ? s.ty : s.y, x = grow ? s.tx : s.x; edPick(far && dy ? (dy > 0 ? ed.rows.length - 1 : 0) : y + dy, far && dx ? (dx > 0 ? ed.cols.length - 1 : 0) : x + dx, grow);
  }
  function edFlip() {      // the ticks that are chosen, all to what the first of them is not
    const s = edSpan(); if (!s) return; const to = edIs(s.r, s.i) ? 0 : 1, r = edPut(edEach(s).filter(([, i]) => ed.data.cols[i].is === 'marks').map(([r, i]) => [r, i, to])); if (!r.k && r.not) toast(edNot(s.r, s.c) || edSaid(0, r.not));
  }
  function edKeys(e) {
    const f = e.target, ctrl = e.ctrlKey || e.metaKey, k = e.key, stop = () => { e.preventDefault(); e.stopPropagation(); }; if (e.isComposing) return;
    if (ed.open) {
      if (k === 'Escape') { stop(); edShut(false); } else if (k === 'Tab') { stop(); edShut(true, 0, e.shiftKey ? -1 : 1); }
      else if (k === 'Enter' && !e.altKey && !ctrl) { stop(); edShut(true, e.shiftKey ? -1 : 1); }
      else if (k === 'Enter') { stop(); const s = edSpan(); if (ctrl && (s.y0 !== s.y1 || s.x0 !== s.x1)) return edShut(true, 0, 0, true); f.setRangeText('\n', f.selectionStart, f.selectionEnd, 'end'); edGrow(); }
      else if (ctrl && k.toLowerCase() === 's') { stop(); edShut(true); edSave(); }
      return;
    }
    const by = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] }[k], page = Math.max(1, Math.floor(($('edbox').clientHeight - ED.head()) / ED.high()) - 1), s = edSpan();
    if (by) { stop(); return edMove(...by, e.shiftKey, ctrl); } if (k === 'Tab') { if (!s) return; stop(); return edMove(0, e.shiftKey ? -1 : 1); } if (k === 'PageDown' || k === 'PageUp') { stop(); return edMove(k === 'PageDown' ? page : -page, 0, e.shiftKey); }
    if (k === 'Home' || k === 'End') { stop(); if (ctrl) edPick(k === 'End' ? ed.rows.length - 1 : 0, k === 'End' ? ed.cols.length - 1 : 0, e.shiftKey); else edMove(0, k === 'End' ? 1 : -1, e.shiftKey, true); return; }
    if (ctrl && !e.altKey) {
      const c = k.toLowerCase(); if (c === 'c' || c === 'x') { if (!s) return; f.value = edClip(s); f.select(); setTimeout(() => { if (!ed.open) f.value = ''; if (c === 'x') edEmpty(); }); return; }      // the browser copies what is marked in the field, on every one the same
      const does = { s: edSave, z: () => edUndo(e.shiftKey), y: () => edUndo(true), a: () => { edPick(0, 0, false, true); edPick(ed.rows.length - 1, ed.cols.length - 1, true, true); }, d: () => s && s.y1 > s.y0 && edPut(edEach(s).filter(([r]) => r !== ed.rows[s.y0]).map(([r, i]) => [r, i, edIs(ed.rows[s.y0], i)])) }[c]; if (does) { stop(); does(); } return;
    }
    if (!s || e.altKey) return; if (k === 'Enter' || k === 'F2') { stop(); if (e.shiftKey) return edMove(-1, 0); return s.c.is === 'marks' ? (k === 'Enter' ? edMove(1, 0) : edFlip()) : edOpen(); }
    if (k === ' ' && s.c.is === 'marks') { stop(); return edFlip(); } if (k === 'Delete' || k === 'Backspace') { stop(); return edEmpty(); } if (k === 'Escape') { ed.to = ed.at; return edSel(); }
    if (k.length === 1) { if (s.c.is === 'marks') return stop(); if (!edMay(s.r, s.c)) { stop(); return toast(edNot(s.r, s.c)); } edOpen(''); }      // the letter that was typed begins what it holds now
  }
  function edEmpty() { const s = edSpan(); if (!s) return; const all = edEach(s), must = all.filter(([, i]) => ed.data.cols[i].must).length, r = edPut(all.filter(([, i]) => !ed.data.cols[i].must).map(([r, i]) => [r, i, edNone(i)])); if (must && !r.k) toast(Tx('SayCannotBeLeftEmpty7qsc', "{} cannot be left empty", s.c.name)); }
  function edInput() {      // what the field hears, which is made anew with the sheet
    const f = $('edin'); if (!f) return; f.addEventListener('keydown', edKeys); f.addEventListener('blur', () => { if (ed.open && !document.querySelector('dialog[open]')) edShut(true); });
    f.addEventListener('input', () => { if (!ed.open) { const v = f.value; edOpen(v); if (!ed.open) f.value = ''; } else edGrow(); });      // (words that came by voice, or by a keyboard on the screen, with no key pressed)
    f.addEventListener('paste', e => { const t = e.clipboardData ? e.clipboardData.getData('text/plain') : ''; if (ed.open || !t) return; e.preventDefault(); edPaste(t); });
  }
  function edReady() {
    const box = $('edbox'), bar = $('edfx'); try { ed.wides = JSON.parse(stored('mench.sheet.widths') || '{}') || {}; } catch (e) { ed.wides = {}; } $('edq').value = ed.q; ed.drawn = ''; edDraw(); edPoll();
    const on = $('edparts').querySelector('[aria-current]'); if (on) on.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    box.addEventListener('scroll', () => edBody(), { passive: true });
    // the mouse chooses as it goes down, and as far as it is dragged; a finger moves the sheet, and chooses as it is lifted
    const spot = e => { const td = e.target.closest('td[data-ed]'), tr = td && td.closest('tr[data-edy]'); return tr ? [Number(tr.dataset.edy), ed.cols.indexOf(Number(td.dataset.ed))] : null; }, under = e => { const el = document.elementFromPoint(e.clientX, e.clientY); return el ? spot({ target: el }) : null; };
    box.addEventListener('pointerdown', e => {
      if (e.button || e.target.closest('#edin.on, input')) return; const grip = e.target.closest('[data-edgrip]'), fill = e.target.closest('[data-edfill]'), head = e.target.closest('th[data-edcol]'), at = spot(e), mouse = e.pointerType !== 'touch';
      if (grip) { e.preventDefault(); const k = Number(grip.dataset.edgrip), x = e.clientX, w = ed.wide[k], c = ed.data.cols[ed.cols[k]]; ed.drag = { move: ev => { ed.wides[c.p + c.k] = Math.max(60, Math.min(700, Math.round(w + ev.clientX - x))); edDraw(); }, end: () => store('mench.sheet.widths', JSON.stringify(ed.wides)) }; return; }
      if (fill) { e.preventDefault(); const s = edSpan(); if (!s) return; const to = { ...s }; ed.drag = { move: ev => { const p = under(ev); if (!p) return; const down = Math.max(p[0] - s.y1, s.y0 - p[0]), side = Math.max(p[1] - s.x1, s.x0 - p[1]); Object.assign(to, { y0: s.y0, y1: s.y1, x0: s.x0, x1: s.x1 }); if (down >= side) { to.y0 = Math.min(s.y0, p[0]); to.y1 = Math.max(s.y1, p[0]); } else { to.x0 = Math.min(s.x0, p[1]); to.x1 = Math.max(s.x1, p[1]); }
        edPlace($('edsel'), to.y0, to.x0, to.y1, to.x1); }, end: () => { const h = s.y1 - s.y0 + 1, w = s.x1 - s.x0 + 1, from = (at, first, size) => first + ((at - first) % size + size) % size, list = []; for (let y = to.y0; y <= to.y1; y++) for (let x = to.x0; x <= to.x1; x++) if (y < s.y0 || y > s.y1 || x < s.x0 || x > s.x1) list.push([ed.rows[y], ed.cols[x], edIs(ed.rows[from(y, s.y0, h)], ed.cols[from(x, s.x0, w)])]);
          if (!list.length) return edSel(); const r = edPut(list); edPick(to.y0, to.x0, false, true); edPick(to.y1, to.x1, true, true); if (r.not) toast(edSaid(r.k, r.not)); } }; return; }
      if (head && mouse && !e.target.closest('[data-edmenu]')) { e.preventDefault(); const x = Number(head.dataset.edcol); edShut(true); if (!e.shiftKey || !edSpan()) edPick(0, x, false, true); return edPick(ed.rows.length - 1, x, true, true); }
      if (!at || !mouse) return; e.preventDefault(); edShut(true); edPick(...at, e.shiftKey); ed.drag = { move: ev => { const p = under(ev); if (p) edPick(...p, true); }, end: () => {} };
    });
    box.addEventListener('click', e => { const at = spot(e); if (!at) return; const s = edSpan(), here = s && s.y === at[0] && s.x === at[1]; if (e.target.closest('[data-edk]')) { if (e.shiftKey) return; if (!here || s.y0 !== s.y1 || s.x0 !== s.x1) edPick(...at); return edFlip(); } if (e.pointerType === 'touch') { edShut(true); if (here) edOpen(); else edPick(...at); } });
    box.addEventListener('dblclick', e => { if (spot(e) && !e.target.closest('[data-edk]') && !ed.open) edOpen(); });
    // the bar over the sheet: what is written there goes into the chosen cell as it is left, or with Enter
    const shut = keep => { const o = ed.bar; ed.bar = null; if (o && keep && bar.value !== o.v) edPut([[o.r, o.i, bar.value]]); else edSel(); };
    bar.addEventListener('focus', () => { const s = edSpan(); ed.bar = s && !bar.readOnly ? { r: s.r, i: s.i, v: bar.value } : null; }); bar.addEventListener('blur', () => shut(true));
    bar.addEventListener('keydown', e => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); if (ed.bar) bar.value = ed.bar.v; edFocus(); } else if (e.key === 'Enter' && !e.shiftKey && !e.altKey) { e.preventDefault(); edFocus(); edMove(1, 0); } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') { e.preventDefault(); bar.blur(); edSave(); } });
  }
  addEventListener('pointermove', e => { if (ed.drag) ed.drag.move(e); }); for (const kind of ['pointerup', 'pointercancel']) addEventListener(kind, () => { const d = ed.drag; ed.drag = null; if (d) d.end(); });
  addEventListener('resize', () => { if ($('edbox') && ed.data) { edBody(true); edSel(); } });
  holds.push(() => ($('edbox') && (ed.open || ed.bar || ed.drag) ? 'over' : ''));      // nothing is drawn anew under a cell that is being changed
  /* ---------- changing a column, in every listing shown ---------- */
  // what "+10", "-5" or "+10%" makes of a number; any other text is what it is to be
  const edMath = (v, by) => { const m = /^([+\-−])\s*(\d+(?:\.\d+)?)\s*(%?)$/.exec(by.trim()), x = Number(v); if (!m) return by.trim(); if (v === '' || !Number.isFinite(x)) return v; const d = (m[1] === '+' ? 1 : -1) * Number(m[2]); return String(Math.max(0, Math.round((m[3] ? x * (1 + d / 100) : x + d) * 100) / 100)); };
  function edColumn(i) {
    const c = ed.data.cols[i], rows = ed.rows.filter(r => edMay(r, c)), k = rows.length, words = c.is === 'words', math = c.is === 'whole' || c.is === 'number', sort = '<div class="edsorts"><button type="button" class="btn line small" data-edby="1">' + Hx('SaySortUp', "Sort up") + ' ↑</button><button type="button" class="btn line small" data-edby="-1">' + Hx('SaySortDown', "Sort down") + ' ↓</button>'
      + (ed.sort >= 0 ? '<button type="button" class="btn line small" data-edby="0">' + Hx('SayDoNotSort', "Do not sort") + '</button>' : '') + '</div>';
    const body = !k ? '<p class="hint">' + esc((ed.rows[0] && edNot(ed.rows[0], c)) || Tx('SayNoListingShownCanBeChangedHere2cf4', "No {listing} shown can be changed here.")) + '</p>' : c.is === 'marks' ? '<div class="edsorts"><button type="button" class="btn" data-edtick="1">' + Hx('SayTickInAll02vm', "Tick in all {}", n(k)) + '</button><button type="button" class="btn line" data-edtick="0">' + Hx('SayUntickInAll1xv3', "Untick in all {}", n(k)) + '</button></div>'
      : fl('edto', k === 1 ? Tx('SayInTheListingShown', "In the {listing} shown") : Tx('SayInAllListingsShown58lm', "In all {} {listings} shown", n(k)), words && !c.must ? '<textarea class="field" id="edto" rows="6"></textarea>' : '<input class="field" id="edto" autocomplete="off">', math ? Hx('Say120MakesIt12010AddsTenToEach5TakesFiveOffAnd4d4y', "120 makes it 120. +10 adds ten to each, -5 takes five off, and +10% raises each by a tenth.") : Hx('SayLeftEmptyNothingChangesHere3qec', "Left empty, nothing changes here."))
        + (words ? fl('edfind', Tx('SayOrFindTheseWordsInThem', "Or find these words in them"), '<input class="field" id="edfind" autocomplete="off">') + fl('edput', Tx('SayAndPutTheseInTheirPlace62tj', "and put these in their place"), '<input class="field" id="edput" autocomplete="off">') : '');
    const d = dialog(c.name, pic('ListingEditor', 'edit'), (c.about ? '<p class="hint">' + esc(c.about) + '</p>' : '') + sort + body + dlgEnd(!k || c.is === 'marks' ? '' : Tx('SayChange963h', "Change {}", n(k)))); dlgApp('Listings');
    d.querySelectorAll('[data-edby]').forEach(b => b.addEventListener('click', () => { ed.dir = Number(b.dataset.edby); ed.sort = ed.dir ? i : -1; d.dataset.dirty = ''; d.close(); edDraw(); }));
    d.querySelectorAll('[data-edtick]').forEach(b => b.addEventListener('click', () => { d.close(); edPut(rows.map(r => [r, i, Number(b.dataset.edtick)])); }));
    d.querySelector('form').addEventListener('submit', e => {
      e.preventDefault(); const to = ($('edto') || {}).value || '', find = ($('edfind') || {}).value || '', put = ($('edput') || {}).value || '', hit = find ? rows.filter(r => String(edIs(r, i)).includes(find)) : [];
      if (find && !hit.length) return sayIn(e.target, Tx('SayNoListingShownSaysThat', "No {listing} shown says that"));
      d.close(); if (find) { const r = edPut(hit.map(r => [r, i, String(edIs(r, i)).split(find).join(put)])); toast(edSaid(r.k)); } else if (to.trim()) edPut(rows.map(r => [r, i, math ? edMath(String(edIs(r, i)), to) : to]));
    });
  }
  /* ---------- to a spreadsheet and back ---------- */
  const edCsv = v => /[\t\n"]/.test(v) ? '"' + String(v).replace(/"/g, '""') + '"' : String(v), edOut = (r, i) => edCsv(ed.data.cols[i].is === 'marks' ? (edIs(r, i) ? 'TRUE' : 'FALSE') : String(edIs(r, i)));
  function edGrid(text) {      // the cells of what a spreadsheet copies: lines of cells with a tab between them, one that holds a line break in quotation marks
    const out = [[]]; let at = '', inside = false; const t = text.replace(/\r\n?/g, '\n').replace(/\n$/, '');
    for (let i = 0; i < t.length; i++) { const x = t[i]; if (inside) { if (x === '"' && t[i + 1] === '"') { at += '"'; i++; } else if (x === '"') inside = false; else at += x; } else if (x === '"' && at === '') inside = true; else if (x === '\t' || x === '\n') { out[out.length - 1].push(at); at = ''; if (x === '\n') out.push([]); } else at += x; }
    out[out.length - 1].push(at); return out;
  }
  // Where a block of h lines and w columns goes among the H and W that are chosen: into all of them where it fits them a whole number of times, one cell always; else once, from the first of them on. [[y, x, the block's y, its x]]
  function edTiles(h, w, H, W) { const ny = H % h ? h : H, nx = W % w ? w : W, out = []; for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) out.push([y, x, y % h, x % w]); return out; }
  const edClip = s => { const out = []; for (let y = s.y0; y <= s.y1; y++) { const line = []; for (let x = s.x0; x <= s.x1; x++) line.push(edOut(ed.rows[y], ed.cols[x])); out.push(line.join('\t')); } return out.join('\n'); };
  async function edCopy() {      // all that is shown, with the handle of each listing, for a spreadsheet
    const { rows, cols } = ed, text = [[W('Listings'), '@', ...cols.map(i => edCsv(ed.data.cols[i].name))], ...rows.map(r => [edCsv(r.t), '@' + r.h, ...cols.map(i => edOut(r, i))])].map(l => l.join('\t')).join('\n');
    try { await navigator.clipboard.writeText(text); toast(rows.length === 1 ? Tx('Say1ListingCopiedPasteItIntoASpreadsheetChangeI2n71', "1 {listing} copied. Paste it into a spreadsheet, change it there, and paste it back here") : Tx('SayListingsCopiedPasteThemIntoASpreadsheetChang5etm', "{} {listings} copied. Paste them into a spreadsheet, change them there, and paste them back here", n(rows.length))); } catch (e) { toast(Tx('SayItCouldNotBeCopiedHere', "It could not be copied here")); }
  }
  // What is pasted: a table that was copied from here, its lines found by their listings and its columns by their names; else cells, into the ones that are chosen
  function edPaste(text) {
    const grid = edGrid(text), whole = grid[0].length > 2 && grid[0][1].trim() === '@', s = edSpan(), list = [], wide = Math.max(...grid.map(l => l.length)); let lost = 0;
    if (whole) { const names = grid[0].slice(2).map(name => ed.data.cols.findIndex(c => low(c.name) === low(name.trim()))); for (const line of grid.slice(1)) { const r = edRow(String(line[1] || '').trim().replace(/^@/, '')); if (!r || !r.v) { if (line.join('').trim()) lost++; continue; } names.forEach((i, x) => { if (i >= 0 && line[x + 2] !== undefined && edOut(r, i) !== edCsv(line[x + 2])) list.push([r, i, line[x + 2]]); }); } }
    else if (s) { const to = edTiles(grid.length, wide, s.y1 - s.y0 + 1, s.x1 - s.x0 + 1); for (const [y, x, gy, gx] of to) { const r = ed.rows[s.y0 + y], i = ed.cols[s.x0 + x]; if (!r || i === undefined) lost++; else if (grid[gy][gx] !== undefined) list.push([r, i, grid[gy][gx]]); } const [y, x] = to[to.length - 1]; edPick(s.y0, s.x0, false, true); edPick(s.y0 + y, s.x0 + x, true, true); }
    else return; const r = edPut(list); if (whole || r.not || lost) toast([edSaid(r.k, r.not), lost ? (whole ? (lost === 1 ? Tx('Say1LineFitsNoListingHere9ul8', "1 line fits no {listing} here") : Tx('SayLinesFitNoListingHere64de', "{} lines fit no {listing} here", n(lost))) : Tx('SayCellsHadNoPlaceLeft6qml', "{} cells had no place left", n(lost))) : ''].filter(Boolean).join('. '));
  }
  /* ---------- what stands over the sheet ---------- */
  function edFilters() {
    const { rows, connections, cols } = ed.data, none = cols.filter(c => !c.n && c.p !== 'Listings').length, box = $('edfilters'), left = box.scrollLeft;
    box.innerHTML = pkBar(rows, ['genie', 'pms']) + (connections.length > 1 ? pfPill('data-edconn', esc(menuSay('ListingsFilters', 'src')), [['', Hx('SayAll', "All")], ...connections.map((c, i) => [c.h, esc(c.name), rows.filter(r => r.c === i && pkFit(r)).length])], ed.conn) : '')
      + (none ? '<button type="button" class="pfchip" data-edevery aria-pressed="' + ed.every + '">' + (ed.every ? Hx('SayHideTheNoListingHas13ti', "Hide the {} no {listing} has", n(none)) : Hx('SayShowTheNoListingHas87lm', "Show the {} no {listing} has", n(none))) + '</button>' : '') + '<button type="button" class="pfchip" data-edcopy>' + icon('copy') + Hx('SayCopyAsATable', "Copy as a table") + '</button>'; box.scrollLeft = left;
  }
  // what of this sheet may only be read here, and by whom it is given to be changed
  function edGives() {
    const shut = ed.data.connections.map((c, i) => ({ c, kinds: Object.keys(c.perm).filter(k => !c.can.includes(k)), on: ed.rows.some(r => r.c === i) })).filter(x => x.on && x.kinds.length), at = list => list.map(x => '@' + x.c.h).join(', '), called = list => [...new Set(list.flatMap(x => x.kinds))].map(k => ed.data.kinds[k] || edPart().name).join(', ');
    const give = shut.filter(x => x.c.own && x.kinds.some(k => x.c.perm[k] === 'read')), theirs = shut.filter(x => !x.c.own);
    $('edsay').innerHTML = (give.length ? '<p class="edgive"><span>' + icon('lock') + ' ' + Hx('SayMayOnlyBeReadHere92f5', "{} may only be read here: {}.", esc(called(give)), esc(at(give))) + '</span><button type="button" class="btn small" data-edgive>' + Hx('SayLetMeChangeThem', "Let me change them") + '</button></p>' : '')
      + (theirs.length ? '<p class="edgive"><span>' + Hx('SaySharedWithYouAndChangedByWhoeverMadeIt7oaf', "Shared with you, and changed by whoever made it: {}.", esc(at(theirs))) + '</span></p>' : '');
  }
  // Save, with how many changes it sends; beside it how far what was sent has come, and what was not taken
  function edBar() {
    const bar = $('edsave'); if (!bar || !ed.data) return; const k = ed.now.size, waits = ed.waits, sum = s => waits.filter(w => w.state === s).reduce((t, w) => t + w.n, 0), way = sum('waiting'), bad = sum('refused'), asks = sum('asks'), s = edSteps(), pms = esc(edPMS());
    const stuck = [bad ? (bad === 1 ? Hx('Say1WasNotTaken7tye', "1 was not taken") : Hx('SayWereNotTaken417e', "{} were not taken", n(bad))) : '', asks ? (asks === 1 ? Hx('Say1AsksWhichValueStands1f23', "1 asks which value stands") : Hx('SayAskWhichValueStands5jn2', "{} ask which value stands", n(asks))) : ''].filter(Boolean).join(' · '), step = (again, on, says) => '<button type="button" class="edib' + (again ? '' : ' back') + '" data-edundo="' + (again ? 1 : '') + '"' + (on ? '' : ' disabled') + ' title="' + says + '" aria-label="' + says + '">' + icon('redo') + '</button>';
    bar.innerHTML = '<span role="status">' + [way ? Hx('SayOnTheirWayStillToGo66nm', "On their way: {} still to go", '<b>' + n(way) + '</b>') : ed.done && !k && !stuck ? icon('check') + ' ' + Hx('SaySavedIn3ipv', "Saved in {}", pms) : '', stuck ? '<button type="button" class="linkish bad" data-edbad>' + stuck + '</button>' : ''].filter(Boolean).join(' · ') + '</span>' + step(false, s.done.length, Hx('SayUndo', "Undo")) + step(true, s.back.length, Hx('SayRedo', "Redo"))
      + (k ? '<button type="button" class="btn line small" data-edreview>' + Hx('SaySeeChanges', "See changes") + '</button>' : '') + '<button type="button" class="btn small" data-edsave' + (k && !ed.saving ? '' : ' disabled') + '>' + (ed.saving ? Hx('SaySaving9f5e', "Saving…") : !k ? Hx('SaySave', "Save") : k === 1 ? Hx('SaySave1Change9tac', "Save 1 change") : Hx('SaySaveChanges1hei', "Save {} changes", n(k))) + '</button>';
  }
  const edPMS = () => [...new Set(ed.data.connections.filter(c => c.own).map(c => c.pms))].join(', ');
  /* ---------- Save, and what it sends ---------- */
  // Where two texts part, word by word: [['', what stays], ['del', what goes], ['ins', what comes], …]. One that is all but new is said whole, as it was and as it is to be
  function edParted(from, to) {
    const a = from.split(/(\s+)/), b = to.split(/(\s+)/), out = [], put = (kind, t) => { const last = out[out.length - 1]; if (last && last[0] === kind) last[1] += t; else out.push([kind, t]); }; let i = 0, j = 0;
    while (i < a.length && i < b.length && a[i] === b[i]) i++; while (j < a.length - i && j < b.length - i && a[a.length - 1 - j] === b[b.length - 1 - j]) j++;
    const x = a.slice(i, a.length - j), y = b.slice(i, b.length - j), w = y.length + 1, whole = [['del', from], ['ins', to]]; let r = 0, c = 0, kept = (i + j) / 2; if (x.length * y.length > 1e6) return whole;
    const m = new Uint16Array((x.length + 1) * w); for (let r = x.length - 1; r >= 0; r--) for (let c = y.length - 1; c >= 0; c--) m[r * w + c] = x[r] === y[c] ? m[(r + 1) * w + c + 1] + 1 : Math.max(m[(r + 1) * w + c], m[r * w + c + 1]);
    a.slice(0, i).forEach(t => put('', t));
    while (r < x.length || c < y.length) if (r < x.length && c < y.length && x[r] === y[c]) { if (x[r].trim()) kept++; put('', x[r]); r++; c++; } else if (c >= y.length || (r < x.length && m[(r + 1) * w + c] >= m[r * w + c + 1])) put('del', x[r++]); else put('ins', y[c++]);
    a.slice(a.length - j).forEach(t => put('', t)); return kept < Math.max(a.length, b.length) / 6 ? whole : out;      // (a word and the gap after it are two of these)
  }
  function edSays(x, s) {
    if (x.p === 'Amenities' || x.p === 'ListingTags') return '<b>' + (x.to ? '+' : '−') + '</b> ' + esc(x.name);
    const from = String(s && s.from !== undefined ? s.from : x.was), to = String(x.to), near = 40, short = (t, k, last) => t.length <= (k && k !== last ? 2 * near : near) ? t : (k ? t.slice(0, near) : '') + ' … ' + (k !== last ? t.slice(-near) : '');
    const parts = !from ? [['ins', to]] : !to ? [['del', from.length > 200 ? from.slice(0, 200) + '…' : from]] : from.length < 60 && to.length < 60 && !/\n/.test(from + to) ? [['del', from], ['', ' → '], ['ins', to]] : edParted(from, to);
    return '<b>' + esc(x.name) + '</b> ' + parts.map(([kind, t], k) => kind ? '<' + kind + '>' + esc(t) + '</' + kind + '>' : esc(short(t, k, parts.length - 1))).join('') + (from && !to ? ' ' + Hx('SayEmptied30ee', "emptied") : '') + (s && s.no ? '<span class="err">' + esc(s.no) + '</span>' : '');
  }
  const edSend = (but = new Set()) => [...ed.now].filter(([key]) => !but.has(key)).map(([, { h, p, k, to }]) => ({ h, p, k, to })), edTell = (changes, confirmed) => post('/api/listings/editor', { changes, confirmed }).catch(() => null), edLost = r => toast((r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"));
  /* Every change there is, in the three sheets, goes at once. The server looks at all of them first, and where one does not fit its field none is sent: the window says which, and the others can be saved without it.
     `but`: these stay here, unsaved */
  async function edSave(but) {
    edShut(true); const goes = edSend(but); if (!goes.length || ed.saving) return; ed.saving = true; edBar(); const r = await edTell(goes, true); ed.saving = false;
    if (!r || !r.ok) { edBar(); return edLost(r); } if (r.bad) { edBar(); return edReview(r); }
    const same = new Set(r.says.filter(x => x.same).map(x => x.h + ' ' + x.p + ' ' + x.k)), cols = new Map(ed.data.cols.map((c, i) => [c.p + ' ' + c.k, i]));
    for (const x of goes) { const key = x.h + ' ' + x.p + ' ' + x.k, now = ed.now.get(key), row = edRow(x.h), i = cols.get(x.p + ' ' + x.k); if (now && String(now.to) === String(x.to)) ed.now.delete(key); if (row && i !== undefined && !same.has(key)) row.w = [...(row.w || []).filter(w => w.k !== i), { k: i, to: x.to, state: 'waiting' }]; }      // (what was changed again meanwhile is a change of its own)
    if (r.sent) { ed.waits = [...ed.waits.filter(w => w.state !== 'waiting'), { state: 'waiting', n: r.sent }]; ed.done = true; } else toast(Tx('SayItIsSoAlreadyThereIsNothingToSend6gzm', "It is so already: there is nothing to send")); if ($('edbox')) { edBody(true); edSel(); edBar(); } clearTimeout(ed.timer); ed.timer = setTimeout(edPoll, 2500);
  }
  // Every change, what it was and what it becomes, each of which can be taken out. `got`: what the server said as they were to be saved
  async function edReview(got) {
    edShut(true); if (!ed.now.size) return; const r = got || await edTell(edSend()); if (!r || !r.ok) return edLost(r);
    const said = new Map(r.says.map(s => [s.h + ' ' + s.p + ' ' + s.k, s])), pms = edPMS(), bads = () => new Set([...ed.now.keys()].filter(key => (said.get(key) || {}).no)); for (const [key, s] of said) if (s.same) ed.now.delete(key);      // it is so already
    const lines = new Map(), says = (key, x) => { if (!lines.has(key)) lines.set(key, edSays(x, said.get(key))); return lines.get(key); };      // (worked out once: a long text takes a moment)
    const draw = () => { const by = new Map(), bad = bads(), k = ed.now.size - bad.size, fields = new Map(); for (const [key, x] of [...ed.now].sort((a, b) => bad.has(b[0]) - bad.has(a[0]))) { by.set(x.h, [...(by.get(x.h) || []), [key, x]]); fields.set(x.name, (fields.get(x.name) || 0) + 1); }
      return '<p class="hint">' + (bad.size ? Hx('SayNothingIsSentYetOfThemDoNotFitChangeThemTake3awu', "Nothing is sent yet: {} of them do not fit. Change them, take them out, or save the others without them.", '<b>' + n(bad.size) + '</b>') : Hx('SayThisIsWhatSaveSendsToAndFromThereToEveryChan67im', "This is what Save sends to {}, and from there to every {channel} the {listing} is on.", esc(pms))) + '</p>' + (fields.size > 1 || ed.now.size > 5 ? '<p class="hint">' + [...fields].sort((a, b) => b[1] - a[1]).slice(0, 12).map(([name, k]) => esc(name) + ' <b>' + n(k) + '</b>').join(' · ') + (fields.size > 12 ? ' …' : '') + '</p>' : '') + '<div class="edrv">'
        + [...by.values()].map(list => '<section><h3>' + esc(list[0][1].t) + '</h3><ul>' + list.map(([key, x]) => '<li' + (bad.has(key) ? ' class="bad"' : '') + '><span>' + says(key, x) + '</span><button type="button" class="pmsib" data-edout="' + esc(key) + '" title="' + Hx('SayTakeOut', "Take out") + '" aria-label="' + Hx('SayTakeOut', "Take out") + '">' + icon('times') + '</button></li>').join('') + '</ul></section>').join('') + '</div>'
        + '<p><button type="button" class="linkish bad" data-ednone>' + Hx('SayUndoAll', "Undo all") + '</button></p>' + dlgEnd(!k ? '' : bad.size ? (k === 1 ? Tx('SaySaveTheOtherOne', "Save the other one") : Tx('SaySaveTheOther9etv', "Save the other {}", n(k))) : k === 1 ? Tx('SaySave1Change9tac', "Save 1 change") : Tx('SaySaveChanges1hei', "Save {} changes", n(k))); };
    if (!ed.now.size) { edDraw(); return toast(Tx('SayItIsSoAlreadyThereIsNothingToSend6gzm', "It is so already: there is nothing to send")); }
    const d = dialog(ed.now.size === 1 ? Tx('Say1Change2x1p', "1 change") : Tx('SayChanges0z5o', "{} changes", n(ed.now.size)), pic('ListingEditor', 'edit'), '<div id="edrvin">' + draw() + '</div>'); dlgApp('Listings');
    d.querySelector('form').addEventListener('click', async e => {
      if (e.target.closest('[data-ednone]')) { if (!(await sure(Tx('SayUndoAllChanges82jp', "Undo all {} changes?", n(ed.now.size)), Tx('SayUndoAll', "Undo all")))) return; ed.now.clear(); ed.steps = {}; d.close(); return edDraw(); }
      const out = e.target.closest('[data-edout]'); if (!out) return; ed.now.delete(out.dataset.edout); if (!ed.now.size) d.close(); else $('edrvin').innerHTML = draw(); edDraw();
    });
    d.querySelector('form').addEventListener('submit', e => { e.preventDefault(); d.close(); edSave(bads()); });
  }
  edReview = windowOnce(edReview);                          // looked at by the server before its window opens (page/onewindow.js)
  // the sheet on screen, read again: never while a cell is being changed
  async function edAgain() { const part = ed.data && ed.data.part, r = part ? await ask(edAsk(part)) : null; if (r && r.ok && r.rows && route()[0] === 'listingeditor' && ed.data.part === part && !ed.open && !ed.bar && !ed.drag) { const by = ed.sort >= 0 ? ed.data.cols[ed.sort] : null; edTake(r); if (by) ed.sort = r.cols.findIndex(c => c.p === by.p && c.k === by.k); edDraw(); } }
  // While something is on its way the page asks how it stands, and shows what was taken as it is taken
  function edPoll() {
    clearTimeout(ed.timer); if (route()[0] !== 'listingeditor') return;
    ask('/api/listings/editor/waits').then(r => {
      if (!r || !r.waits) return; const had = JSON.stringify(ed.waits), on = r.waits.some(w => w.state === 'waiting'); ed.waits = r.waits; edBar();
      if (had !== JSON.stringify(r.waits) && had !== '[]' && (!on || Date.now() - ed.sent > 8000)) { ed.sent = Date.now(); edAgain(); }
      if (on) ed.timer = setTimeout(edPoll, 4000);
    });
  }
  // What the PMS did not take, with what it said of each: let go, and what it holds stands. And what somebody changed there too, each with the task that asks which of the two stands
  function edBad() {
    const all = ed.waits.filter(w => w.state !== 'waiting'), bad = all.filter(w => w.state === 'refused');
    const d = dialog(bad.length ? Tx('SayWhatWasNotTaken', "What was not taken") : Tx('SayWhatWasChangedOnBothSides', "What was changed on both sides"), pic('ListingEditor', 'edit'), '<div class="edrv">' + all.map(w => '<section><h3>' + esc(w.t) + '</h3><ul><li class="bad"><span>' + esc(w.what) + '<span class="err">' + (w.state === 'refused' ? esc(w.error || '')
      : Hx('SaySomebodyChangedItAtThePMSBeforeYoursWasSent883r', "Somebody changed it at the {PMS} before yours was sent.") + (w.task ? ' <a class="u" href="/' + esc(w.task) + '">' + Hx('SaySayWhichOneStands', "Say which one stands") + '</a>' : '')) + '</span></span></li></ul></section>').join('') + '</div>'
      + (bad.length ? '<p class="hint">' + Hx('SayChangeThemAndSendThemAgainOrLetThemGoWhatThe3uwr', "Change them and send them again, or let them go: what the {PMS} holds stands then.") + '</p>' : '') + dlgEnd(bad.length ? Tx('SayLetThemGo', "Let them go") : '')); dlgApp('Listings');
    d.querySelector('form').addEventListener('submit', async e => { e.preventDefault(); const s = await post('/api/listings/editor', { do: 'let', listings: [...new Set(bad.map(w => w.h))] }).catch(() => null); if (!s || !s.ok) return sayIn(e.target, (s && s.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again")); d.close(); await edAgain(); edPoll(); });
  }
  // Read and write for what this sheet holds, given by whoever made the connection
  async function edGive() {
    const c = ed.data.connections.map(x => ({ h: x.h, kinds: x.own ? Object.keys(x.perm).filter(k => x.perm[k] === 'read' && !x.can.includes(k)) : [] })).filter(x => x.kinds.length), name = [...new Set(c.flatMap(x => x.kinds))].map(k => ed.data.kinds[k] || edPart().name).join(', ');
    if (!c.length || !(await sure(Tx('SayChangeTheOfFromHere88z6', "Change the {} of {} from here?", name, c.map(x => '@' + x.h).join(', ')), Tx('SayYes', "Yes"), Tx('SayItGivesThemReadAndWriteInTheConnectionsSetti2a4c', "It gives them {Read and write} in the {connection}'s settings. Nothing is sent by that alone: only Save sends what you changed."), true))) return;
    for (const x of c) { const r = await post('/api/pms/permit', { connection: x.h, set: Object.fromEntries(x.kinds.map(k => [k, 'write'])) }).catch(() => null); if (!r || !r.ok) { edLost(r); break; } }
    edAgain();
  }
  document.addEventListener('click', e => {
    if (!e.target.closest || !document.querySelector('.edg')) return; const on = s => e.target.closest('[data-' + s + ']'), menu = on('edmenu'), undo = on('edundo');
    if (menu) { edShut(true); return void edColumn(Number(menu.dataset.edmenu)); } if (undo) { edShut(true); edUndo(!!undo.dataset.edundo); return edTouch() ? undefined : edFocus(); }
    if (on('edsave')) return void edSave(); if (on('edreview')) return void edReview(); if (on('edbad')) return void edBad(); if (on('edgive')) return void edGive(); if (on('edcopy')) return void edCopy(); if (on('edevery')) { ed.every = !ed.every; return edDraw(); }
  });
  // with nothing in hand the keys are the sheet's: they go to its field
  document.addEventListener('keydown', e => { if (e.target === document.body && $('edin') && ed.at && !document.querySelector('dialog[open]')) { edFocus(); edKeys(Object.assign(Object.create(null), { target: $('edin'), key: e.key, ctrlKey: e.ctrlKey, metaKey: e.metaKey, shiftKey: e.shiftKey, altKey: e.altKey, preventDefault: () => e.preventDefault(), stopPropagation: () => e.stopPropagation() })); } });
  document.addEventListener('input', e => { const k = { edq: 'q', edqc: 'col' }[e.target.id]; if (!k) return; ed[k] = e.target.value; clearTimeout(ed.typed); ed.typed = setTimeout(edDraw, 150); });
  document.addEventListener('change', e => {
    if (!document.querySelector('.edg') || !e.target.closest || e.target.closest('dialog')) return;
    if (e.target.dataset.edconn !== undefined) { ed.conn = e.target.value; edDraw(); } else if (e.target.dataset.pk) { pk[e.target.dataset.pk] = e.target.value; edDraw(); edAgain(); }
  });
  window.addEventListener('beforeunload', e => { if (ed.now.size) { e.preventDefault(); e.returnValue = ''; } });      // what was changed and not saved would be lost
