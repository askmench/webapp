  /* Editor, a tab of Listings (apps/3900242.editor.js): many listings changed at once, as in a sheet. A line is a listing, a column something its PMS keeps of it, and the row under the tabs says which columns
     (@EditorParts). A cell is changed where it stands: what takes one line is typed over, what takes more opens in a window, and what a listing has or has not is ticked. A column's head changes it in every listing
     shown. What is copied here goes into a spreadsheet, and comes back from one the same way: the lines are found by their listings and the columns by their names, whatever was sorted or left out meanwhile.
     What was changed stands out and is kept here through every filter and every part (`ed.now`), and nothing of it is written anywhere until Review: one window with every change, what it is and what it becomes. Its
     button alone sends them */
  const ed = { data: null, q: '', conn: '', every: false, sort: -1, dir: 1, most: 100, now: new Map(), timer: 0, sent: 0 };      // now: key → { h, p, k, to, was, t: the listing's name, name: the column's }
  const edParts = () => menuChoices('EditorParts'), edUrl = e => urlOf('listingeditor') + (e === edParts()[0] ? '' : '&part=' + e.handle.toLowerCase());
  const edPart = () => { const all = edParts(), at = (new URLSearchParams(location.search).get('part') || '').toLowerCase(); return (at && all.find(e => e.handle.toLowerCase() === at)) || all[0]; };      // the part its address names
  const edAsk = part => '/api/listings/editor?part=' + part + '&genie=' + pk.genie + '&active=' + pk.pms;
  views.listingeditor = async () => {
    document.title = W('ListingEditor') + ' | ' + SITE.name;
    if (!ME) return signInFirst();
    const r = await get(edAsk(edPart().key)), not = pfNot('ListingEditor', 'listingeditor', r, Tx('SayListingsAreChangedHereByWhoeverMadeTheConnec4pr5', "{Listings} are changed here by whoever made the {connection} that brings them in.")); if (not) return not;
    if (!r.rows.length) return pfNone('ListingEditor');
    ed.data = r; ed.most = 100; if (ed.sort >= r.cols.length) ed.sort = -1;
    ready = () => { edDraw(); $('edq').value = ed.q; const row = $('edparts'), on = row.querySelector('[aria-current]'); if (on) row.scrollLeft = on.offsetLeft - row.offsetLeft + (on.offsetWidth - row.clientWidth) / 2; edPoll(); };      // (on a phone the row is wider than the page)
    return appHead('ListingEditor') + '<nav class="chips" id="edparts" aria-label="' + esc(W('EditorParts')) + '">' + edParts().map(e => '<a data-keep href="' + esc(edUrl(e)) + '"' + (e === edPart() ? ' aria-current="page"' : '') + '>' + esc(e.name) + '</a>').join('') + '</nav>'
      + '<div class="pf edg"><div class="pfbarq"><div class="tfind pffind">' + icon('search') + '<input type="search" id="edq" class="field" placeholder="' + Hx('SaySearchListingsAndWhatTheySay', "Search {listings} and what they say") + '" aria-label="' + Hx('SaySearchTheListings', "Search the {listings}") + '" autocomplete="off"></div>'
      + '<div class="pfrow" id="edfilters"></div></div><div id="edsay"></div><div id="edout"></div><div class="edbar" id="edbar" hidden></div></div>';
  };
  /* ---------- what a cell holds, and whether it may be changed ---------- */
  const edKey = (r, c) => r.h + ' ' + ed.data.kind + ' ' + c.k, edWait = (r, i) => (r.w || []).find(w => w.k === i), edHeld = (r, i) => ed.data.list ? ((r.v || []).includes(i) ? 1 : 0) : (r.v || {})[i] ?? '';
  const edWas = (r, i) => { const w = edWait(r, i); return w ? w.to : edHeld(r, i); }, edIs = (r, i) => { const x = ed.now.get(edKey(r, ed.data.cols[i])); return x ? x.to : edWas(r, i); };      // what it was before it was changed here, and what it is to be
  const edHas = (r, c) => c.by.includes(r.c) && !(ed.data.kind === 'Amenities' && r.up), edMay = (r, c) => edHas(r, c) && ed.data.connections[r.c].can;      // (a unit has the amenities of its multi-unit, and none of its own)
  const edLine = c => c.is !== 'words' || c.must, edLong = v => String(v).length > 60 || /\n/.test(v);      // what fits on one line is typed where it stands
  function edSet(r, i, to) {
    const c = ed.data.cols[i], key = edKey(r, c), was = edWas(r, i); if (!edMay(r, c)) return false;
    if (String(to) === String(was)) ed.now.delete(key); else ed.now.set(key, { h: r.h, p: ed.data.kind, k: c.k, to, was, t: r.t, name: c.name }); return true;
  }
  const edRows = () => { const want = low(ed.q).split(/\s+/).filter(Boolean), { rows, cols, connections, list } = ed.data;
    const all = rows.filter(r => r.v && pkFit(r) && (!ed.conn || connections[r.c].h === ed.conn) && (!want.length || (hay => want.every(w => hay.includes(w)))(low([r.t, r.where, ...(list ? r.v.map(i => cols[i].name) : Object.values(r.v))].join(' ')))));
    if (ed.sort < 0) return all; const val = r => edIs(r, ed.sort), none = r => val(r) === '' || val(r) === 0; return all.slice().sort((a, b) => none(a) - none(b) || ed.dir * String(val(a)).localeCompare(String(val(b)), undefined, { numeric: true, sensitivity: 'base' })); };
  const edCols = () => { const rows = ed.data.rows.filter(r => r.v && (!ed.conn || ed.data.connections[r.c].h === ed.conn)), held = new Set(rows.map(r => r.c)); return ed.data.cols.map((c, i) => i).filter(i => { const c = ed.data.cols[i]; return c.by.some(b => held.has(b)) && (ed.every || c.n || ['words', 'numbers'].includes(ed.data.part) || [...ed.now.values()].some(x => x.k === c.k)); }); };
  /* ---------- the sheet ---------- */
  function edCell(r, i) {
    const c = ed.data.cols[i], { list } = ed.data, x = ed.now.get(edKey(r, c)), w = edWait(r, i), v = edIs(r, i), over = c.most && String(v).length > c.most;
    const says = [c.name, !edHas(r, c) ? (r.up ? Tx('SayWhatItsMultiUnitSaysHoldsForIt1dkz', "What its {multi-unit} says holds for it") : Tx('SayItsPMSHasNoSuchField75ni', "Its {PMS} has no such field")) : x ? Tx('SayItWas58bf', "It was: {}", list ? (x.was ? Tx('SayYes', "Yes") : Tx('SayNo', "No")) : x.was || '–') : w ? (w.state === 'refused' ? Tx('SayNotTaken7q18', "Not taken: {}", w.error || '') : w.state === 'asks' ? Tx('SaySomebodyChangedItAtThePMSTooATaskAsksYouWhic9jiu', "Somebody changed it at the {PMS} too: a task asks you which one stands") : Tx('SayOnItsWayToThePMS12o4', "On its way to the {PMS}")) : '',
      over ? Tx('SayCharactersOfAtTheMost12o3', "{} characters, of {} at the most", String(v).length, c.most) : '', !list && edLong(v) ? String(v).slice(0, 300) : ''].filter(Boolean).join('\n');
    return '<td class="edc' + (list ? ' tick' : c.is === 'words' ? ' words' : ' num') + (!edMay(r, c) ? ' no' : '') + (x ? ' now' : w ? w.state === 'waiting' ? ' wait' : ' bad' : '') + (over ? ' over' : '') + '" data-ed="' + esc(r.h) + ' ' + i + '" tabindex="-1" title="' + esc(says) + '">' + (list ? (v ? icon('check') : '') : '<span>' + esc(String(v).split('\n').map(s => s.trim()).filter(Boolean).slice(0, 2).join(' ⏎ ')) + '</span>') + '</td>';
  }
  function edTable(rows, cols) {
    const { list, part } = ed.data, tall = list || part === 'numbers', mark = i => ed.sort === i ? '<i class="cford">' + (ed.dir > 0 ? '↑' : '↓') + '</i>' : '', many = rows.length;
    const head = '<thead><tr><th scope="col" class="cfl" data-edsort="-1">' + esc(W('Listings')) + ' <small>' + n(many) + '</small></th>' + cols.map(i => { const c = ed.data.cols[i]; return '<th scope="col" class="' + (tall ? 'cfh' : 'edh') + '" data-edcol="' + i + '" title="' + esc([c.name, c.about, Tx('SayListings8f6b', "{} {listings}", n(c.n))].filter(Boolean).join('\n')) + '">' + (tall ? '<span class="cfv">' + esc(c.name) + mark(i) + '</span>' : esc(c.name) + mark(i)) + '</th>'; }).join('') + '</tr></thead>';
    return '<div class="cfbox"><table class="cftab edtab' + (list ? ' ticks' : '') + '">' + head + '<tbody>' + rows.slice(0, ed.most).map(r => '<tr' + (r.multi ? ' class="cfmulti"' : r.up ? ' class="cfunit"' : '') + '><th scope="row" class="cfl"><button type="button" class="pflink" data-pfone="' + esc(r.h) + '" title="' + esc(r.t) + '">' + esc(r.t) + '</button></th>' + cols.map(i => edCell(r, i)).join('') + '</tr>').join('') + '</tbody></table></div>'
      + (many > ed.most ? '<div class="more"><button type="button" class="btn line" data-edmore>' + Hx('SayLoadingMore4lxg', "Loading more…") + '</button></div>' : '');
  }
  function edDraw() {
    if (!ed.data || !$('edout')) return;
    const { rows, connections, cols, kind, part, list } = ed.data, shown = edRows(), at = edCols(), box = document.querySelector('.edg .cfbox'), left = box ? box.scrollLeft : 0, none = cols.length - cols.filter(c => c.n).length, bare = !['words', 'numbers'].includes(part) && none > 0;
    $('edfilters').innerHTML = pkBar(rows, ['genie', 'pms']) + (connections.length > 1 ? pfPill('data-edconn', esc(menuSay('ListingsFilters', 'src')), [['', Hx('SayAll', "All")], ...connections.map((c, i) => [c.h, esc(c.name), rows.filter(r => r.c === i && pkFit(r)).length])], ed.conn) : '')
      + (bare ? '<button type="button" class="pfchip" data-edevery aria-pressed="' + ed.every + '">' + (ed.every ? Hx('SayHideTheNoListingHas13ti', "Hide the {} no {listing} has", n(none)) : Hx('SayShowTheNoListingHas87lm', "Show the {} no {listing} has", n(none))) + '</button>' : '') + '<button type="button" class="pfchip" data-edcopy>' + icon('copy') + Hx('SayCopyAsATable', "Copy as a table") + '</button>';
    const shut = connections.filter((c, i) => !c.can && shown.some(r => r.c === i)), give = shut.filter(c => c.own && c.perm === 'read'), theirs = shut.filter(c => !c.own), called = list => list.map(c => '@' + c.h).join(', ');
    $('edsay').innerHTML = '<p class="hint edhint">' + Hx('SayPressACellToChangeItOrTheHeadOfAColumnToChan48a8', "Press a cell to change it, or the head of a column to change it in every {listing} shown. Nothing is sent until you have reviewed it.") + '</p>'
      + (give.length ? '<p class="edgive">' + Hx('SayMayOnlyBeReadHere92f5', "{} may only be read here: {}.", esc(edPart().name), esc(called(give))) + ' <button type="button" class="btn small" data-edgive>' + Hx('SayLetMeChangeThem', "Let me change them") + '</button></p>' : '') + (theirs.length ? '<p class="edgive">' + Hx('SaySharedWithYouAndChangedByWhoeverMadeIt7oaf', "Shared with you, and changed by whoever made it: {}.", esc(called(theirs))) + '</p>' : '');
    $('edout').innerHTML = !shown.length ? empty(Tx('SayNothingHere', "Nothing here"), Tx('SayNoListingFitsTheseFilters', "No {listing} fits these filters")) : !at.length ? empty(Tx('SayNothingHere', "Nothing here"), Tx('SayNoListingShownHasAnyOfThese3di3', "No {listing} shown has any of these.")) : edTable(shown, at);
    const next = document.querySelector('.edg .cfbox'); if (next) next.scrollLeft = left; edHead(); edBar();
  }
  // Its head a second time, over the first: that one stays in sight under the page's title bar as the page scrolls, and goes sideways with the sheet. Made anew where a column has become wider
  function edHead() {
    const box = document.querySelector('.edg .cfbox'), bar = document.querySelector('#main .head'); if (!box) return; const was = $('edhead'), t = box.querySelector('table'), wide = [...t.tHead.rows[0].cells].map(th => th.getBoundingClientRect().width), at = wide.join(' ');
    if (was && was.dataset.at === at) return; if (was) was.remove();
    const h = document.createElement('div'), c = t.cloneNode(false); h.id = 'edhead'; h.className = 'edhead'; h.dataset.at = at; h.setAttribute('aria-hidden', 'true'); c.appendChild(t.tHead.cloneNode(true)); c.style.width = t.offsetWidth + 'px';
    [...c.tHead.rows[0].cells].forEach((th, i) => { th.style.cssText = 'box-sizing:border-box;width:' + wide[i] + 'px;min-width:' + wide[i] + 'px;max-width:' + wide[i] + 'px'; });
    h.style.setProperty('--cftop', (bar ? (parseFloat(getComputedStyle(bar).top) || 0) + bar.offsetHeight : 0) + 'px'); h.appendChild(c); box.before(h); h.style.marginBottom = -h.offsetHeight + 'px'; h.scrollLeft = box.scrollLeft; box.onscroll = () => { h.scrollLeft = box.scrollLeft; };
  }
  window.addEventListener('resize', () => { const h = $('edhead'); if (h) { h.dataset.at = ''; edHead(); } });
  const edRow = h => ed.data.rows.find(r => r.h === h), edAt = td => { const at = td.dataset.ed.lastIndexOf(' '); return [edRow(td.dataset.ed.slice(0, at)), Number(td.dataset.ed.slice(at + 1))]; }, edTd = (r, i) => document.querySelector('[data-ed="' + CSS.escape(r.h) + ' ' + i + '"]');
  function edShow(r, i) { const td = edTd(r, i); if (!td) return null; const held = td === document.activeElement || td.contains(document.activeElement); td.outerHTML = edCell(r, i); const now = edTd(r, i); if (held && now) now.focus(); edHead(); edBar(); return now; }      // one cell drawn again, and the keyboard stays in it
  // The bar under the sheet: what was changed and waits for Review; else how far what was sent has come, and what was not taken
  function edBar() {
    const bar = $('edbar'); if (!bar) return; const k = ed.now.size, on = new Set([...ed.now.values()].map(x => x.h)).size, waits = ed.waits || [], sum = s => waits.filter(w => w.state === s).reduce((t, w) => t + w.n, 0), way = sum('waiting'), bad = sum('refused'), asks = sum('asks');
    bar.hidden = !k && !way && !bad && !asks; if (bar.hidden) return void (bar.innerHTML = '');
    const stuck = [bad ? (bad === 1 ? Hx('Say1WasNotTaken7tye', "1 was not taken") : Hx('SayWereNotTaken417e', "{} were not taken", n(bad))) : '', asks ? (asks === 1 ? Hx('Say1AsksWhichValueStands1f23', "1 asks which value stands") : Hx('SayAskWhichValueStands5jn2', "{} ask which value stands", n(asks))) : ''].filter(Boolean).join(' · ');
    bar.innerHTML = '<span role="status">' + [k ? '<b>' + (k === 1 ? Hx('Say1Change2x1p', "1 change") : Hx('SayChanges0z5o', "{} changes", n(k))) + '</b> ' + (on === 1 ? Hx('SayIn1Listing54fo', "in 1 {listing}") : Hx('SayInListings51fd', "in {} {listings}", n(on))) : way ? Hx('SayOnTheirWayStillToGo66nm', "On their way: {} still to go", '<b>' + n(way) + '</b>') : '', stuck ? '<button type="button" class="linkish bad" data-edbad>' + stuck + '</button>' : ''].filter(Boolean).join(' · ') + '</span>'
      + (k ? '<button type="button" class="btn line small" data-edundo>' + Hx('SayUndoAll', "Undo all") + '</button><button type="button" class="btn small" data-edreview>' + Hx('SayReviewChanges', "Review changes") + '</button>' : '');
  }
  /* ---------- changing one cell ---------- */
  function edOpen(td) {
    const [r, i] = edAt(td), c = ed.data.cols[i]; if (!edMay(r, c)) return;
    if (ed.data.list) { edSet(r, i, edIs(r, i) ? 0 : 1); return edShow(r, i); }
    if (!edLine(c) || edLong(edIs(r, i))) return edWords(r, i);
    const kind = { time: 'time', date: 'date' }[c.is] || 'text'; if (td.querySelector('input')) return;
    td.innerHTML = '<input class="edin" type="' + kind + '" value="' + esc(edIs(r, i)) + '" aria-label="' + esc(r.t + ', ' + c.name) + '"' + (kind === 'text' && c.is !== 'words' ? ' inputmode="decimal"' : '') + '>';
    const f = td.firstChild; let left = false; f.focus(); if (kind === 'text') f.select();
    const done = (keep, by) => { if (left) return; left = true; if (keep) edSet(r, i, f.value.trim()); const now = edShow(r, i); if (by && now) edGo(now, ...by); };
    f.addEventListener('blur', () => done(true));
    f.addEventListener('keydown', e => { const by = { Enter: [0, e.shiftKey ? -1 : 1], Tab: [e.shiftKey ? -1 : 1, 0] }[e.key]; if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); done(false, [0, 0]); } else if (by) { e.preventDefault(); done(true, by); } });
  }
  // to the cell beside this one or under it, the first that may be changed: it is in hand, and typing begins to change it
  function edGo(td, x, y) {
    let tr = td.parentElement, at = td.cellIndex, to = td; if (!x && !y) return td.focus();
    for (let k = 0; k < 400; k++) { if (x) { at += x; } else { tr = y > 0 ? tr.nextElementSibling : tr.previousElementSibling; if (!tr) return td.focus(); } to = tr.cells[at]; if (!to || !to.dataset.ed) return td.focus(); if (!to.classList.contains('no')) break; }
    to.focus(); to.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }
  // What takes more than a line, in a window
  function edWords(r, i) {
    const c = ed.data.cols[i], v = String(edIs(r, i)), shown = edRows().filter(x => edMay(x, c)).length;
    const d = dialog(c.name, pic('ListingEditor', 'edit'), '<p class="hint">' + esc(r.t) + '</p><textarea class="field edtext" rows="14" aria-label="' + esc(c.name) + '">' + esc(v) + '</textarea><p class="hint" id="edcount"></p>'
      + (shown > 1 ? '<label class="edall"><input type="checkbox" id="edallof"> ' + Hx('SaySayTheSameInAllListingsShown1eyk', "Say the same in all {} {listings} shown", n(shown)) + '</label>' : '') + dlgEnd(Tx('SayDone', "Done")));
    dlgApp('Listings'); const t = d.querySelector('textarea'), say = () => { $('edcount').textContent = Tx('SayCharacters3bxa', "{} characters", n(t.value.length)); }; t.addEventListener('input', say); say(); t.setSelectionRange(v.length, v.length);
    d.querySelector('form').addEventListener('submit', e => { e.preventDefault(); const all = $('edallof') && $('edallof').checked, to = t.value.trim(); if (all) { for (const x of edRows()) edSet(x, i, to); } else edSet(r, i, to); d.close(); all ? edDraw() : edShow(r, i); });
  }
  /* ---------- changing a column, in every listing shown ---------- */
  // what "+10", "-5" or "+10%" makes of a number; any other text is what it is to be
  const edMath = (v, by) => { const m = /^([+\-−])\s*(\d+(?:\.\d+)?)\s*(%?)$/.exec(by.trim()), x = Number(v); if (!m) return by.trim(); if (v === '' || !Number.isFinite(x)) return v; const d = (m[1] === '+' ? 1 : -1) * Number(m[2]); return String(Math.max(0, Math.round((m[3] ? x * (1 + d / 100) : x + d) * 100) / 100)); };
  function edColumn(i) {
    const c = ed.data.cols[i], rows = edRows().filter(r => edMay(r, c)), k = rows.length, words = c.is === 'words', math = c.is === 'whole' || c.is === 'number', sort = '<div class="edsorts"><button type="button" class="btn line small" data-edby="1">' + Hx('SaySortUp', "Sort up") + ' ↑</button><button type="button" class="btn line small" data-edby="-1">' + Hx('SaySortDown', "Sort down") + ' ↓</button></div>';
    const body = !k ? '<p class="hint">' + Hx('SayNoListingShownCanBeChangedHere2cf4', "No {listing} shown can be changed here.") + '</p>' : ed.data.list ? '<div class="edsorts"><button type="button" class="btn" data-edtick="1">' + Hx('SayTickInAll02vm', "Tick in all {}", n(k)) + '</button><button type="button" class="btn line" data-edtick="0">' + Hx('SayUntickInAll1xv3', "Untick in all {}", n(k)) + '</button></div>'
      : fl('edto', k === 1 ? Tx('SayInTheListingShown', "In the {listing} shown") : Tx('SayInAllListingsShown58lm', "In all {} {listings} shown", n(k)), words && !c.must ? '<textarea class="field" id="edto" rows="6"></textarea>' : '<input class="field" id="edto" type="' + ({ time: 'time', date: 'date' }[c.is] || 'text') + '" autocomplete="off">', math ? Hx('Say120MakesIt12010AddsTenToEach5TakesFiveOffAnd4d4y', "120 makes it 120. +10 adds ten to each, -5 takes five off, and +10% raises each by a tenth.") : Hx('SayLeftEmptyNothingChangesHere3qec', "Left empty, nothing changes here."))
        + (words ? fl('edfind', Tx('SayOrFindTheseWordsInThem', "Or find these words in them"), '<input class="field" id="edfind" autocomplete="off">') + fl('edput', Tx('SayAndPutTheseInTheirPlace62tj', "and put these in their place"), '<input class="field" id="edput" autocomplete="off">') : '');
    const d = dialog(c.name, pic('ListingEditor', 'edit'), sort + body + dlgEnd(!k || ed.data.list ? '' : Tx('SayChange963h', "Change {}", n(k)))); dlgApp('Listings');
    d.querySelectorAll('[data-edby]').forEach(b => b.addEventListener('click', () => { ed.sort = i; ed.dir = Number(b.dataset.edby); d.dataset.dirty = ''; d.close(); edDraw(); }));
    d.querySelectorAll('[data-edtick]').forEach(b => b.addEventListener('click', () => { rows.forEach(r => edSet(r, i, Number(b.dataset.edtick))); d.close(); edDraw(); }));
    d.querySelector('form').addEventListener('submit', e => {
      e.preventDefault(); const to = ($('edto') || {}).value || '', find = ($('edfind') || {}).value || '', put = ($('edput') || {}).value || ''; let hit = 0;
      if (find) for (const r of rows) { const v = String(edIs(r, i)); if (v.includes(find)) { hit++; edSet(r, i, v.split(find).join(put).trim()); } }
      if (find && !hit) return sayIn(e.target, Tx('SayNoListingShownSaysThat', "No {listing} shown says that"));
      if (!find && to.trim()) for (const r of rows) edSet(r, i, math ? edMath(String(edIs(r, i)), to) : to.trim());
      d.close(); edDraw(); if (find) toast(hit === 1 ? Tx('SayChangedIn1Listing90fw', "Changed in 1 {listing}") : Tx('SayChangedInListings5y7z', "Changed in {} {listings}", n(hit)));
    });
  }
  /* ---------- to a spreadsheet and back ---------- */
  const edCsv = v => /[\t\n"]/.test(v) ? '"' + String(v).replace(/"/g, '""') + '"' : String(v);
  function edGrid(text) {      // the cells of what a spreadsheet copies: lines of cells with a tab between them, one that holds a line break in quotation marks
    const out = [[]]; let at = '', inside = false; const t = text.replace(/\r\n?/g, '\n').replace(/\n$/, '');
    for (let i = 0; i < t.length; i++) { const x = t[i]; if (inside) { if (x === '"' && t[i + 1] === '"') { at += '"'; i++; } else if (x === '"') inside = false; else at += x; } else if (x === '"' && at === '') inside = true; else if (x === '\t' || x === '\n') { out[out.length - 1].push(at); at = ''; if (x === '\n') out.push([]); } else at += x; }
    out[out.length - 1].push(at); return out;
  }
  async function edCopy() {
    const rows = edRows(), cols = edCols(), says = v => ed.data.list ? (v ? 'x' : '') : String(v), text = [[W('Listings'), '@', ...cols.map(i => ed.data.cols[i].name)], ...rows.map(r => [r.t, '@' + r.h, ...cols.map(i => says(edIs(r, i)))])].map(l => l.map(edCsv).join('\t')).join('\n');
    try { await navigator.clipboard.writeText(text); toast(rows.length === 1 ? Tx('Say1ListingCopiedPasteItIntoASpreadsheetChangeI2n71', "1 {listing} copied. Paste it into a spreadsheet, change it there, and paste it back here") : Tx('SayListingsCopiedPasteThemIntoASpreadsheetChang5etm', "{} {listings} copied. Paste them into a spreadsheet, change them there, and paste them back here", n(rows.length))); } catch (e) { toast(Tx('SayItCouldNotBeCopiedHere', "It could not be copied here")); }
  }
  // What is pasted: a table that was copied from here, its lines found by their listings and its columns by their names; else cells, from the one in hand on
  function edPaste(text, td) {
    const grid = edGrid(text), rows = edRows(), cols = edCols(), tick = v => /^(x|1|yes|true|✓|✔)$/i.test(v.trim()) ? 1 : 0, to = v => ed.data.list ? tick(v) : v.trim(), put = (r, i, v) => { const had = String(edIs(r, i)); return edSet(r, i, to(v)) && String(edIs(r, i)) !== had ? 1 : 0; };
    const whole = grid[0].length > 2 && grid[0][1].trim() === '@', names = whole ? grid[0].slice(2).map(name => ed.data.cols.findIndex(c => low(c.name) === low(name.trim()))) : []; let k = 0, lost = 0;
    if (whole) { for (const line of grid.slice(1)) { const r = edRow(String(line[1] || '').trim().replace(/^@/, '')); if (!r || !r.v) { if (line.join('').trim()) lost++; continue; } names.forEach((i, x) => { if (i >= 0 && line[x + 2] !== undefined) k += put(r, i, line[x + 2]); }); } }
    else if (td) { const [r0, i0] = edAt(td), y0 = rows.indexOf(r0), x0 = cols.indexOf(i0); grid.forEach((line, y) => line.forEach((v, x) => { const r = rows[y0 + y], i = cols[x0 + x]; if (r && i !== undefined) k += put(r, i, v); else lost++; })); } else return false;
    edDraw(); toast([k === 1 ? Tx('Say1Change2x1p', "1 change") : Tx('SayChanges0z5o', "{} changes", n(k)), lost ? (lost === 1 ? Tx('Say1LineFitsNoListingHere9ul8', "1 line fits no {listing} here") : Tx('SayLinesFitNoListingHere64de', "{} lines fit no {listing} here", n(lost))) : ''].filter(Boolean).join('. ')); return true;
  }
  /* ---------- Review: every change, and the one button that sends them ---------- */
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
  const edSend = () => [...ed.now.values()].map(({ h, p, k, to }) => ({ h, p, k, to }));
  async function edReview() {
    if (!ed.now.size) return; const r = await post('/api/listings/editor', { changes: edSend() }).catch(() => null); if (!r || !r.ok) return toast((r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"));
    const said = new Map(r.says.map(s => [s.h + ' ' + s.p + ' ' + s.k, s])), pms = [...new Set(ed.data.connections.filter(c => c.own).map(c => c.pms))].join(', ');
    for (const [key, s] of said) if (s.same) ed.now.delete(key);      // it is so already
    const lines = new Map(), says = (key, x) => { if (!lines.has(key)) lines.set(key, edSays(x, said.get(key))); return lines.get(key); };      // (worked out once: a long text takes a moment)
    const draw = () => { const by = new Map(); for (const [key, x] of ed.now) by.set(x.h, [...(by.get(x.h) || []), [key, x]]); const bad = [...ed.now.keys()].filter(key => (said.get(key) || {}).no).length, fields = new Map(); for (const x of ed.now.values()) fields.set(x.name, (fields.get(x.name) || 0) + 1);
      return '<p class="hint">' + (bad ? Hx('SayOfThemDoNotFitChangeThemOrTakeThemOut5ner', "{} of them do not fit. Change them, or take them out.", '<b>' + n(bad) + '</b>') : Hx('SayThisIsWhatChangesAtAndOnEveryChannelItFeedsR5vol', "This is what changes at {}, and on every {channel} it feeds. Read it before you send it.", esc(pms))) + '</p>' + (fields.size > 1 || ed.now.size > 5 ? '<p class="hint">' + [...fields].sort((a, b) => b[1] - a[1]).slice(0, 12).map(([name, k]) => esc(name) + ' <b>' + n(k) + '</b>').join(' · ') + (fields.size > 12 ? ' …' : '') + '</p>' : '') + '<div class="edrv">'
        + [...by.values()].map(list => '<section><h3>' + esc(list[0][1].t) + '</h3><ul>' + list.map(([key, x]) => '<li' + ((said.get(key) || {}).no ? ' class="bad"' : '') + '><span>' + says(key, x) + '</span><button type="button" class="pmsib" data-edout="' + esc(key) + '" title="' + Hx('SayTakeOut', "Take out") + '" aria-label="' + Hx('SayTakeOut', "Take out") + '">' + icon('times') + '</button></li>').join('') + '</ul></section>').join('') + '</div>'
        + dlgEnd(bad ? '' : ed.now.size === 1 ? Tx('SaySend1ChangeTo7ui2', "Send 1 change to {}", pms) : Tx('SaySendChangesTo77kw', "Send {} changes to {}", n(ed.now.size), pms)); };
    if (!ed.now.size) { edDraw(); return toast(Tx('SayItIsSoAlreadyThereIsNothingToSend6gzm', "It is so already: there is nothing to send")); }
    const d = dialog(ed.now.size === 1 ? Tx('SayReview1Change4w1p', "Review 1 change") : Tx('SayReviewChanges4jg3', "Review {} changes", n(ed.now.size)), pic('ListingEditor', 'edit'), '<div id="edrvin">' + draw() + '</div>'); dlgApp('Listings');
    d.querySelector('form').addEventListener('click', e => { const out = e.target.closest('[data-edout]'); if (!out) return; ed.now.delete(out.dataset.edout); if (!ed.now.size) d.close(); else $('edrvin').innerHTML = draw(); edDraw(); });
    d.querySelector('form').addEventListener('submit', async e => {
      e.preventDefault(); const b = d.querySelector('[type=submit]'), sent = [...ed.now]; b.disabled = true;
      const s = await post('/api/listings/editor', { changes: edSend(), confirmed: true }).catch(() => null);
      if (!s || !s.ok || s.bad) { b.disabled = false; return sayIn(e.target, (s && s.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again")); }
      for (const [key] of sent) ed.now.delete(key); d.close(); toast(s.sent === 1 ? Tx('Say1ChangeIsOnItsWay2ign', "1 change is on its way") : Tx('SayChangesAreOnTheirWay494g', "{} changes are on their way", n(s.sent))); await edAgain(); edPoll();
    });
  }
  edReview = windowOnce(edReview);                          // looked at by the server before its window opens (page/onewindow.js)
  // the part on screen, read again: never while a cell is being typed in
  async function edAgain() { const part = ed.data && ed.data.part, r = part ? await ask(edAsk(part)) : null; if (r && r.ok && r.rows && route()[0] === 'listingeditor' && ed.data.part === part && !document.querySelector('.edin')) { ed.data = r; edDraw(); } }
  // While something is on its way the page asks how it stands, and shows what was taken as it is taken
  function edPoll() {
    clearTimeout(ed.timer); if (route()[0] !== 'listingeditor') return;
    ask('/api/listings/editor/waits').then(r => {
      if (!r || !r.waits) return; const had = JSON.stringify(ed.waits || []), on = r.waits.some(w => w.state === 'waiting'); ed.waits = r.waits; edBar();
      if (had !== JSON.stringify(r.waits) && had !== '[]' && (!on || Date.now() - ed.sent > 15000)) { ed.sent = Date.now(); edAgain(); }
      if (on) ed.timer = setTimeout(edPoll, 4000);
    });
  }
  // What the PMS did not take, with what it said of each: let go, and what it holds stands. And what somebody changed there too, each with the task that asks which of the two stands
  function edBad() {
    const all = (ed.waits || []).filter(w => w.state !== 'waiting'), bad = all.filter(w => w.state === 'refused');
    const d = dialog(bad.length ? Tx('SayWhatWasNotTaken', "What was not taken") : Tx('SayWhatWasChangedOnBothSides', "What was changed on both sides"), pic('ListingEditor', 'edit'), '<div class="edrv">' + all.map(w => '<section><h3>' + esc(w.t) + '</h3><ul><li class="bad"><span>' + esc(w.what) + '<span class="err">' + (w.state === 'refused' ? esc(w.error || '')
      : Hx('SaySomebodyChangedItAtThePMSBeforeYoursWasSent883r', "Somebody changed it at the {PMS} before yours was sent.") + (w.task ? ' <a class="u" href="/' + esc(w.task) + '">' + Hx('SaySayWhichOneStands', "Say which one stands") + '</a>' : '')) + '</span></span></li></ul></section>').join('') + '</div>'
      + (bad.length ? '<p class="hint">' + Hx('SayChangeThemAndSendThemAgainOrLetThemGoWhatThe3uwr', "Change them and send them again, or let them go: what the {PMS} holds stands then.") + '</p>' : '') + dlgEnd(bad.length ? Tx('SayLetThemGo', "Let them go") : '')); dlgApp('Listings');
    d.querySelector('form').addEventListener('submit', async e => { e.preventDefault(); const s = await post('/api/listings/editor', { do: 'let', listings: [...new Set(bad.map(w => w.h))] }).catch(() => null); if (!s || !s.ok) return sayIn(e.target, (s && s.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again")); d.close(); await edAgain(); edPoll(); });
  }
  // Read and write for this part, given by whoever made the connection
  async function edGive() {
    const c = ed.data.connections.filter(x => x.own && !x.can && x.perm === 'read'), name = edPart().name; if (!c.length || !(await sure(Tx('SayChangeTheOfFromHere88z6', "Change the {} of {} from here?", name, c.map(x => '@' + x.h).join(', ')), Tx('SayYes', "Yes"), Tx('SayItGivesThemReadAndWriteInTheConnectionsSetti94ax', "It gives them {Read and write} in the {connection}'s settings. Nothing is sent by that alone: each change waits until you have reviewed it."), true))) return;
    for (const x of c) { const r = await post('/api/pms/permit', { connection: x.h, set: { [ed.data.kind]: 'write' } }).catch(() => null); if (!r || !r.ok) { toast((r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again")); break; } }
    edAgain();
  }
  document.addEventListener('click', e => {
    if (!e.target.closest || !document.querySelector('.pf.edg')) return; const on = s => e.target.closest('[data-' + s + ']'), td = on('ed'), col = on('edcol'); if (e.target.closest('.edin')) return;
    if (td) return void edOpen(td); if (col) return void edColumn(Number(col.dataset.edcol)); if (on('edsort')) { ed.sort = -1; return edDraw(); }
    if (on('edmore')) { ed.most += 200; return edDraw(); } if (on('edevery')) { ed.every = !ed.every; return edDraw(); } if (on('edcopy')) return void edCopy(); if (on('edgive')) return void edGive(); if (on('edreview')) return void edReview(); if (on('edbad')) return void edBad();
    if (on('edundo')) return void sure(Tx('SayUndoAllChanges82jp', "Undo all {} changes?", n(ed.now.size)), Tx('SayUndoAll', "Undo all")).then(yes => { if (yes) { ed.now.clear(); edDraw(); } });
  });
  document.addEventListener('keydown', e => {
    const td = e.target.matches && e.target.matches('td[data-ed]') ? e.target : null; if (!td || e.ctrlKey || e.metaKey || e.altKey) return;
    const by = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (by) { e.preventDefault(); return edGo(td, ...by); }
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); return edOpen(td); }
    if ((e.key === 'Delete' || e.key === 'Backspace') && !ed.data.list) { const [r, i] = edAt(td); e.preventDefault(); if (!ed.data.cols[i].must) { edSet(r, i, ''); edShow(r, i); } return; }
    if (e.key.length === 1 && !ed.data.list) { edOpen(td); const f = td.querySelector('.edin'); if (!f) e.preventDefault(); else if (f.type === 'text') f.value = ''; }      // the letter that was typed begins what it holds now
  });
  document.addEventListener('paste', e => {
    if (!document.querySelector('.pf.edg') || !ed.data || (e.target.closest && e.target.closest('dialog, #edq'))) return;
    const text = e.clipboardData ? e.clipboardData.getData('text/plain') : '', td = e.target.closest && e.target.closest('td[data-ed]'); if (!text || (e.target.closest && e.target.closest('.edin') && !/[\t\n]/.test(text.replace(/\n$/, '')))) return;
    e.preventDefault(); edPaste(text, td);
  });
  document.addEventListener('input', e => { if (e.target.id === 'edq') { ed.q = e.target.value; ed.most = 100; clearTimeout(ed.typed); ed.typed = setTimeout(edDraw, 150); } });
  document.addEventListener('change', e => {
    if (!document.querySelector('.pf.edg') || !e.target.closest || e.target.closest('dialog')) return;
    if (e.target.dataset.edconn !== undefined) { ed.conn = e.target.value; edDraw(); } else if (e.target.dataset.pk) { pk[e.target.dataset.pk] = e.target.value; edDraw(); edAgain(); }
  });
  window.addEventListener('beforeunload', e => { if (ed.now.size) { e.preventDefault(); e.returnValue = ''; } });      // what was changed and not sent would be lost
