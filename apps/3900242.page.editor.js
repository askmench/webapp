  /* Editor, a tab of Listings (apps/3900242.editor.js): many listings changed at once, in the sheets of @EditorParts. A line is a listing, a column something its PMS keeps of it. A sheet has the whole window from left to right, beside
     the menu's icons (SHEETS, page/shell.js), and is drawn in the grid every sheet of the site is drawn in (apps/13790.page.grid.js, which says how one is used). What this one says of itself is `edSheet`.

     What was changed stands out and is kept here, through every filter and every sheet (`ed.now`), until Save, which says how many changes it sends. Nothing is written or sent before that. */
  const ed = { data: null, had: new Map(), q: '', col: '', conn: '', every: false, now: new Map(), steps: {}, waits: [], timer: 0, saving: false, wrote: 0, done: false };      // wrote: when something was last sent from here; had: each sheet that was read, by what was asked for; now: key → { h, p, k, to, was, t: the listing's name, name: the column's }
  const edParts = () => menuChoices('EditorParts'), edUrl = e => urlOf('listingeditor') + (e === edParts()[0] ? '' : '&part=' + e.handle.toLowerCase());
  const edPart = () => { const all = edParts(), at = (new URLSearchParams(location.search).get('part') || '').toLowerCase(); return (at && all.find(e => e.handle.toLowerCase() === at)) || all[0]; };      // the sheet its address names
  const edAsk = part => '/api/listings/editor?part=' + part + '&genie=' + pk.genie + '&active=' + pk.pms, edTicks = () => ed.data.part === 'checklist';
  views.listingeditor = async () => {
    document.title = W('ListingEditor') + ' | ' + SITE.name;
    if (!ME) return signInFirst();
    if (!drawnPage.startsWith('listingeditor/') && !narrowTold('listingeditor')) Object.assign(pk, { genie: 'on', pms: 'active' });      // come to from anywhere else, it opens on the listings Genie is on for that their PMS keeps active, unless its address says otherwise
    const part = edPart(), asked = edAsk(part.key), held = ed.had.get(asked), r = held || await get(asked), not = pfNot('ListingEditor', 'listingeditor', r, Tx('SayListingsAreChangedHereByWhoeverMadeTheConnec4pr5', "{Listings} are changed here by whoever made the {connection} that brings them in.")); if (not) return not;
    if (!r.rows.length) return pfNone('ListingEditor');
    const same = !!ed.data && ed.data.part === r.part; if (!same) ed.col = typedAt('col');      // (a column looked for in one sheet is none of the next, unless its address says so: a tag that was opened in the Checklist from another tab)
    if (ed.data) grSettle();      // what is still being typed goes into its cell of the sheet it was typed in, before another sheet is taken: left for later, it would land in that one
    edTake(r, asked); ready = () => edReady(same);
    return appHead('ListingEditor') + '<div class="edg fills' + (edTicks() ? ' ticks' : '') + '"><nav class="tabs sub" id="edparts" aria-label="' + esc(W('EditorParts')) + '">' + edParts().map(e => '<a data-keep href="' + esc(edUrl(e)) + '"' + (e === part ? ' aria-current="page"' : '') + ' title="' + esc(e.about) + '"><span>' + esc(e.name) + '</span></a>').join('') + '</nav>'
      + '<div class="edf" id="edfilters"></div><div class="tfind">' + icon('search') + '<input type="search" id="edq" class="field" placeholder="' + Hx('SaySearchTheListings', "Search the {listings}") + '" aria-label="' + Hx('SaySearchTheListings', "Search the {listings}") + '" autocomplete="off"></div>' + '<div class="edsave" id="edsave"></div><div id="edsay"></div>'
      + grHtml() + '</div>';
  };
  // what the server gave, a tick held as 1 like any other value
  const edLine = x => { if (Array.isArray(x.v)) x.v = Object.fromEntries(x.v.map(i => [i, 1])); return x; };
  function edTake(r, asked) { r.rows.forEach(edLine); ed.data = Object.assign(r, { asked, order: r.order || r.cols.map(grKey) }); ed.had.set(asked, r); }      // asked: what it is the answer to; order: its columns, as they stand from left to right as long as it is open
  /* ---------- what a cell holds, and whether it may be changed ---------- */
  const edKey = (r, c) => r.h + ' ' + c.p + ' ' + c.k, edWait = (r, i) => (r.w || []).find(w => w.k === i), edNone = i => ed.data.cols[i].is === 'marks' ? 0 : '';
  const edWas = (r, i) => { const w = edWait(r, i); return w ? w.to : (r.v || {})[i] ?? edNone(i); }, edIs = (r, i) => { const x = ed.now.get(edKey(r, ed.data.cols[i])); return x ? x.to : edWas(r, i); };      // what it was before it was changed here, and what it is to be
  // why it is not changed here, or '' where it may be: a unit has the amenities of its multi-unit, and none of its own
  const edNot = (r, c) => { const on = ed.data.connections[r.c]; return !c.by.includes(r.c) ? Tx('SayItsPMSHasNoSuchField75ni', "Its {PMS} has no such field") : c.p === 'Amenities' && r.up ? Tx('SayWhatItsMultiUnitSaysHoldsForIt1dkz', "What its {multi-unit} says holds for it")
    : c.ro ? Tx('SayItIsChangedAtAndOnlyShownHere9mc7', "It is changed at {}, and only shown here", on.pms) : !on.may ? Tx('SaySharedWithYouAndChangedByWhoeverMadeIt7oaf', "Shared with you, and changed by whoever made it: {}.", '@' + on.h) : !on.can.includes(c.p) ? Tx('SayItMayOnlyBeReadHere', "It may only be read here") : ''; };
  const edMay = (r, c) => c.by.includes(r.c) && !c.ro && !(c.p === 'Amenities' && r.up) && ed.data.connections[r.c].can.includes(c.p);
  const edSteps = () => ed.steps[ed.data.part] || (ed.steps[ed.data.part] = { done: [], back: [] }), edRow = h => ed.data.rows.find(r => r.h === h);
  /* ---------- the sheet ---------- */
  const edRows = () => { const want = low(ed.q).split(/\s+/).filter(Boolean), { rows, cols, connections } = ed.data;
    return grSorted(rows.filter(r => r.v && pkFit(r) && (!ed.conn || connections[r.c].h === ed.conn) && (!want.length || (hay => want.every(w => hay.includes(w)))(low([r.t, r.where, ...(edTicks() ? Object.keys(r.v).map(i => cols[i].name) : Object.values(r.v))].join(' ')))))); };
  // the columns: a field of a listing always, and of the rest the ones some listing has, unless all are asked for; in the Checklist, those whose name says what is looked for
  const edCols = () => { const held = new Set(ed.data.rows.filter(r => r.v && (!ed.conn || ed.data.connections[r.c].h === ed.conn)).map(r => r.c)), mine = new Set([...ed.now.values()].map(x => x.p + x.k)), want = low(ed.col).split(/\s+/).filter(Boolean);
    const { cols, order } = ed.data, all = new Map(cols.map((c, i) => [grKey(c), i])); for (const k of all.keys()) if (!order.includes(k)) order.push(k);      // (one that is new stands at the end, and none moves because more listings have it by now)
    return order.map(k => all.get(k)).filter(i => { const c = cols[i]; return !!c && c.by.some(b => held.has(b)) && (ed.every || c.n || (c.p === 'Listings' && !c.ro) || mine.has(c.p + c.k)) && want.every(w => low(c.name).includes(w)); }); };
  // what the grid is told of this sheet (apps/13790.page.grid.js)
  const edSheet = { all: () => ed.data.cols, rows: edRows, cols: edCols, id: r => r.h, t: r => r.t, row: h => { const r = edRow(h); return r && r.v ? r : null; }, is: edIs, may: edMay, not: edNot, steps: edSteps, save: () => edSave(), app: 'Listings', pic: () => pic('ListingEditor', 'edit'),
    put: (r, i, to) => { const c = ed.data.cols[i], key = edKey(r, c), was = ed.now.has(key) ? ed.now.get(key).was : edWas(r, i); if (String(to) === String(was)) ed.now.delete(key); else ed.now.set(key, { h: r.h, p: c.p, k: c.k, to, was, t: r.t, name: c.name }); },
    did: step => { if (step.length) ed.done = false; edBar(); },
    look(r, i) { const c = ed.data.cols[i], x = ed.now.get(edKey(r, c)), w = edWait(r, i), v = edIs((c.p === 'Amenities' && r.up && edRow(r.up)) || r, i);
      return { is: [x ? (edMoved(r, i, x) ? 'off' : 'now') : w ? (w.state === 'waiting' ? 'way' : 'off') : '', c.most && String(v).length > c.most ? 'over' : ''].filter(Boolean), h: c.is !== 'marks' ? undefined : c.by.includes(r.c) ? grTick(v) : '' }; },
    says(r, i) { const c = ed.data.cols[i], x = ed.now.get(edKey(r, c)), w = edWait(r, i), yes = b => b ? Tx('SayYes', "Yes") : Tx('SayNo', "No"), short = v => c.is === 'marks' ? yes(v) : v === '' ? '–' : grOne(v).slice(0, 80), moved = !!x && edMoved(r, i, x);
      return Object.assign([moved ? Tx('SayItSaysSomethingElseByNow40fy', "It says something else by now: {}", short(edWas(r, i))) : x ? Tx('SayItWas58bf', "It was: {}", short(x.was)) : w ? (w.state === 'refused' ? Tx('SayNotTaken7q18', "Not taken: {}", w.error || '') : w.state === 'asks' ? Tx('SaySomebodyChangedItAtThePMSTooATaskAsksYouWhic9jiu', "Somebody changed it at the {PMS} too: a task asks you which one stands") : Tx('SayOnItsWayToThePMS12o4', "On its way to the {PMS}")) : ''], { bad: moved || (!!w && w.state !== 'waiting' && !x) }); },
    line: r => '<button type="button" class="pflink" data-pfone="' + esc(r.h) + '" title="' + esc(r.t) + '" tabindex="-1">' + esc(r.t) + '</button>', kind: r => r.multi ? ' multi' : r.up ? ' unit' : '',
    corner: () => (edTicks() ? '<input type="search" id="edqc" class="field" value="' + esc(ed.col) + '" placeholder="' + Hx('SayFindAColumn', "Find a column") + '" aria-label="' + Hx('SayFindAColumn', "Find a column") + '" autocomplete="off">' : '') + '<span>' + esc(W('Listings')) + ' <small>' + n(gr.rows.length) + '</small></span>',
    head: () => edTicks() ? 154 : 44, about: c => [c.name, c.about, Tx('SayListings8f6b', "{} {listings}", n(c.n))].filter(Boolean).join('\n'), none: () => nothingFits() || empty(Tx('SayNothingHere', "Nothing here"), Tx('SayNoListingFitsTheseFilters', "No {listing} fits these filters")),
    words: { title: () => W('Listings'), one: () => Tx('SayInTheListingShown', "In the {listing} shown"), all: k => Tx('SayInAllListingsShown58lm', "In all {} {listings} shown", k), none: () => Tx('SayNoListingShownCanBeChangedHere2cf4', "No {listing} shown can be changed here."), nohit: () => Tx('SayNoListingShownSaysThat', "No {listing} shown says that"),
      lost: (k, one) => one === 1 ? Tx('Say1LineFitsNoListingHere9ul8', "1 line fits no {listing} here") : Tx('SayLinesFitNoListingHere64de', "{} lines fit no {listing} here", k) },
    live: { held: () => ed.data, line: edLine, id: r => r.h, url: at => ed.data.asked + '&wait=20&since=' + encodeURIComponent(at), cols: over => over.cols, over: x => { Object.assign(ed.data, x); }, says: (r, c, i) => { const w = edWait(r, i) || {}; return JSON.stringify([(r.v || {})[i], w.to, w.state, w.error]); }, busy: () => ed.saving, wrote: () => ed.wrote, took: () => edTook() } };
  // Somebody changed on Mench what a change that waits here began from: it stays, in red, with what the cell says by now. Where both come to the same there is no change any more
  const edMoved = (r, i, x) => String(edWas(r, i)) !== String(x.was);
  function edTook() { for (const [key, x] of ed.now) { const r = edRow(x.h), i = ed.data.cols.findIndex(c => c.p === x.p && c.k === x.k); if (r && i >= 0 && String(x.to) === String(edWas(r, i))) ed.now.delete(key); } edFilters(); edGives(); edBar(); }
  const edDraw = () => { grDraw(); edFilters(); edGives(); edBar(); };
  narrows('listingeditor', { in: ed, redraw: () => { edDraw(); edAgain(); }, keys: { q: {}, col: { typed: true, wide: null }, ...PK_KEYS, pms: { ...PK_KEYS.pms, base: 'active' }, from: { as: 'conn', says: v => menuSay('ListingsFilters', 'src') + ': ' + ((ed.data.connections.find(c => c.h === v) || {}).name || v) },
    every: { get: () => (ed.every ? '1' : ''), set: v => { ed.every = !!v; }, wide: null }, sort: { wide: null, get: () => grSort(() => edSheet).get(), set: v => grSort(() => edSheet).set(v) } } });
  function edReady(same) {
    $('edq').value = ed.q; gridOn(edSheet, same); edFilters(); edGives(); edPoll(); const on = $('edparts').querySelector('[aria-current]'); if (on) on.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    setTimeout(edAhead, 400);      // (one that was read before is drawn as it was, and told at once what is new since: grFollow)
  }
  // The sheets that are not in the window, read while nobody waits for them: whoever goes to one finds it there
  async function edAhead() { if ((navigator.connection || {}).saveData) return; for (const e of edParts()) { const asked = edAsk(e.key); if (route()[0] !== 'listingeditor' || document.hidden) return; if (ed.had.has(asked)) continue; const r = await ask(asked); if (r && r.ok && r.rows && r.part) ed.had.set(asked, r); } }
  /* ---------- what stands over the sheet ---------- */
  function edFilters() {
    const { rows, connections, cols } = ed.data, none = cols.filter(c => !c.n && c.p !== 'Listings').length, box = $('edfilters'), left = box.scrollLeft;
    if (grSay(box, pkBar(rows, ['genie', 'pms']) + (connections.length > 1 ? pfPill('data-edconn', esc(menuSay('ListingsFilters', 'src')), [['', Hx('SayAll', "All")], ...connections.map((c, i) => [c.h, esc(c.name), rows.filter(r => r.c === i && pkFit(r)).length])], ed.conn) : '')
      + (none ? '<button type="button" class="pfchip" data-edevery aria-pressed="' + ed.every + '">' + (ed.every ? Hx('SayHideTheNoListingHas13ti', "Hide the {} no {listing} has", n(none)) : Hx('SayShowTheNoListingHas87lm', "Show the {} no {listing} has", n(none))) + '</button>' : '') + '<button type="button" class="pfchip" data-edcopy>' + icon('copy') + Hx('SayCopyAsATable', "Copy as a table") + '</button>')) box.scrollLeft = left;
  }
  // what of this sheet may only be read here, and by whom it is given to be changed
  function edGives() {
    const shut = ed.data.connections.map((c, i) => ({ c, kinds: Object.keys(c.perm).filter(k => !c.can.includes(k)), on: gr.rows.some(r => r.c === i) })).filter(x => x.on && x.kinds.length), at = list => list.map(x => '@' + x.c.h).join(', '), called = list => [...new Set(list.flatMap(x => x.kinds))].map(k => ed.data.kinds[k] || edPart().name).join(', ');
    const give = shut.filter(x => x.c.own && x.kinds.some(k => x.c.perm[k] === 'read')), theirs = shut.filter(x => !x.c.may), given = x => !x.c.lent || x.kinds.some(k => x.c.lent.includes(k)), shared = shut.filter(x => x.c.may && !x.c.own && given(x)), read = shut.filter(x => x.c.may && !x.c.own && !given(x));      // (read: what of a listing they were not given to change)
    grSay($('edsay'), (give.length ? '<p class="edgive"><span>' + icon('lock') + ' ' + Hx('SayMayOnlyBeReadHere92f5', "{} may only be read here: {}.", esc(called(give)), esc(at(give))) + '</span><button type="button" class="btn small" data-edgive>' + Hx('SayLetMeChangeThem', "Let me change them") + '</button></p>' : '')
      + (theirs.length ? '<p class="edgive"><span>' + Hx('SaySharedWithYouAndChangedByWhoeverMadeIt7oaf', "Shared with you, and changed by whoever made it: {}.", esc(at(theirs))) + '</span></p>' : '')
      + (shared.length ? '<p class="edgive"><span>' + icon('lock') + ' ' + Hx('SayMayOnlyBeReadHereUntilWhoeverMadeTheConnecti7m4j', "{} may only be read here, until whoever made the {connection} lets it be changed: {}.", esc(called(shared)), esc(at(shared))) + '</span></p>' : '')
      + (read.length ? '<p class="edgive"><span>' + icon('lock') + ' ' + Hx('SayMayOnlyBeReadHere92f5', "{} may only be read here: {}.", esc(called(read)), esc(at(read))) + '</span></p>' : ''));
  }
  // Save, with how many changes it sends; beside it how far what was sent has come, and what was not taken; and before them Audit Data (apps/3900242.page.audit.js), in every sheet but the one of ticks
  function edBar() {
    const bar = $('edsave'); if (!bar || !ed.data) return; const k = ed.now.size, waits = ed.waits, sum = s => waits.filter(w => w.state === s).reduce((t, w) => t + w.n, 0), way = sum('waiting'), bad = sum('refused'), asks = sum('asks'), pms = esc(edPMS());
    const stuck = [bad ? (bad === 1 ? Hx('Say1WasNotTaken7tye', "1 was not taken") : Hx('SayWereNotTaken417e', "{} were not taken", n(bad))) : '', asks ? (asks === 1 ? Hx('Say1AsksWhichValueStands1f23', "1 asks which value stands") : Hx('SayAskWhichValueStands5jn2', "{} ask which value stands", n(asks))) : ''].filter(Boolean).join(' · ');
    grSay(bar, '<span role="status">' + [way ? Hx('SayOnTheirWayStillToGo66nm', "On their way: {} still to go", '<b>' + n(way) + '</b>') : ed.done && !k && !stuck ? icon('check') + ' ' + Hx('SaySavedIn3ipv', "Saved in {}", pms) : '', stuck ? '<button type="button" class="linkish bad" data-edbad>' + stuck + '</button>' : ''].filter(Boolean).join(' · ') + '</span>' + grSteps()
      + (edTicks() ? '' : '<button type="button" class="btn line small" data-edaudit title="' + Hx('SayAnAIModelOfYoursReadsWhatIsShownByYourAuditS3zfi', "{An AI model} of yours reads what is shown, by your audit {skills}") + '">' + pic('AuditData', 'list-check') + ' ' + esc(W('AuditData')) + '</button>')
      + (k ? '<button type="button" class="btn line small" data-edreview>' + Hx('SaySeeChanges', "See changes") + '</button>' : '') + '<button type="button" class="btn small" data-edsave' + (k && !ed.saving ? '' : ' disabled') + '>' + (ed.saving ? Hx('SaySaving9f5e', "Saving…") : !k ? Hx('SaySave', "Save") : k === 1 ? Hx('SaySave1Change9tac', "Save 1 change") : Hx('SaySaveChanges1hei', "Save {} changes", n(k))) + '</button>');
  }
  const edPMS = () => [...new Set(ed.data.connections.filter(c => c.may).map(c => c.pms))].join(', ');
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
  /* Every change there is, in every sheet, goes at once. The server looks at all of them first, and where one does not fit its field none is sent: the window says which, and the others can be saved without it.
     `but`: these stay here, unsaved */
  async function edSave(but) {
    grShut(true); const goes = edSend(but); if (!goes.length || ed.saving) return; ed.saving = true; edBar(); const r = await edTell(goes, true); ed.saving = false; ed.wrote = Date.now();
    if (!r || !r.ok) { edBar(); return edLost(r); } if (r.bad) { edBar(); return edReview(r); }
    const same = new Set(r.says.filter(x => x.same).map(x => x.h + ' ' + x.p + ' ' + x.k)), cols = new Map(ed.data.cols.map((c, i) => [c.p + ' ' + c.k, i]));
    for (const x of goes) { const key = x.h + ' ' + x.p + ' ' + x.k, now = ed.now.get(key), row = edRow(x.h), i = cols.get(x.p + ' ' + x.k); if (now && String(now.to) === String(x.to)) ed.now.delete(key); if (row && i !== undefined && !same.has(key)) row.w = [...(row.w || []).filter(w => w.k !== i), { k: i, to: x.to, state: 'waiting' }]; }      // (what was changed again meanwhile is a change of its own)
    if (r.sent) { ed.waits = [...ed.waits.filter(w => w.state !== 'waiting'), { state: 'waiting', n: r.sent }]; ed.done = true; } else toast(Tx('SayItIsSoAlreadyThereIsNothingToSend6gzm', "It is so already: there is nothing to send")); grAnew(); edBar(); clearTimeout(ed.timer); ed.timer = setTimeout(edPoll, 2500);
  }
  // Every change, what it was and what it becomes, each of which can be taken out. `got`: what the server said as they were to be saved
  async function edReview(got) {
    grShut(true); if (!ed.now.size) return; const r = got || await edTell(edSend()); if (!r || !r.ok) return edLost(r);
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
  async function edAgain() { const part = ed.data && ed.data.part, asked = part && edAsk(part), r = part ? await ask(asked) : null; if (r && r.ok && r.rows && route()[0] === 'listingeditor' && ed.data.part === part && asked === edAsk(part) && !gr.open && !gr.bar && !gr.drag) { const by = gr.sort >= 0 ? ed.data.cols[gr.sort] : null; edTake(r, asked); if (by) gr.sort = r.cols.findIndex(c => c.p === by.p && c.k === by.k); edDraw(); grFollow(); } }
  // While something is on its way the page asks how far all of it is (what each cell says comes by itself: grFollow)
  function edPoll() {
    clearTimeout(ed.timer); if (route()[0] !== 'listingeditor') return;
    ask('/api/listings/editor/waits').then(r => {
      if (!r || !r.waits) return; const on = r.waits.some(w => w.state === 'waiting'); ed.waits = r.waits; edBar();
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
    if (!e.target.closest || !document.querySelector('.edg')) return; const on = s => e.target.closest('[data-' + s + ']');
    if (on('edsave')) return void edSave(); if (on('edaudit')) return void edAudit(); if (on('edreview')) return void edReview(); if (on('edbad')) return void edBad(); if (on('edgive')) return void edGive(); if (on('edcopy')) return void grCopy().then(done => { if (done) toast(gr.rows.length === 1 ? Tx('Say1ListingCopiedPasteItIntoASpreadsheetChangeI2n71', "1 {listing} copied. Paste it into a spreadsheet, change it there, and paste it back here") : Tx('SayListingsCopiedPasteThemIntoASpreadsheetChang5etm', "{} {listings} copied. Paste them into a spreadsheet, change them there, and paste them back here", n(gr.rows.length))); }); if (on('edevery')) { ed.every = !ed.every; return edDraw(); }
  });
  document.addEventListener('input', e => { const k = { edq: 'q', edqc: 'col' }[e.target.id]; if (!k) return; ed[k] = e.target.value; clearTimeout(ed.typed); ed.typed = setTimeout(edDraw, 150); });
  document.addEventListener('change', e => {
    if (!document.querySelector('.edg') || !e.target.closest || e.target.closest('dialog')) return;
    if (e.target.dataset.edconn !== undefined) { ed.conn = e.target.value; edDraw(); } else if (e.target.dataset.pk) { pk[e.target.dataset.pk] = e.target.value; edDraw(); edAgain(); }
  });
  window.addEventListener('beforeunload', e => { if (ed.now.size) { e.preventDefault(); e.returnValue = ''; } });      // what was changed and not saved would be lost
  /* Whoever goes to another sheet, another tab or another page with changes that are not saved is told so first: Save, which sends them from where they stand, or go on without, and they stay marked until they are saved or undone.
     Nothing is saved by itself: that is what Save is for */
  function edLeaving(href) {
    const k = ed.now.size, d = document.createElement('dialog'); d.className = 'sheet'; const q = k === 1 ? Tx('Say1ChangeIsNotSavedYet83ce', "1 change is not saved yet") : Tx('SayChangesAreNotSavedYet4iiv', "{} changes are not saved yet", n(k)); d.setAttribute('aria-label', q);
    d.innerHTML = '<p class="q">' + esc(q) + '</p><p class="dim">' + Hx('SaySaveThemBeforeYouGoOnWithoutItTheyStayMarked6km3', "Save them before you go on. Without it they stay marked here, and nothing of them is sent.") + '</p><div class="row"><button type="button" class="btn line" data-no>' + Hx('SayCancel', "Cancel") + '</button><button type="button" class="btn line" data-on>' + Hx('SayGoOnWithoutSaving', "Go on without saving") + '</button><button type="button" class="btn" data-yes>' + (k === 1 ? Hx('SaySave1Change9tac', "Save 1 change") : Hx('SaySaveChanges1hei', "Save {} changes", n(k))) + '</button></div>';
    const end = () => { d.close(); d.remove(); };
    d.addEventListener('click', e => { if (e.target === d || e.target.closest('[data-no]')) end(); else if (e.target.closest('[data-on]')) { end(); ed.asked = true; go(href, true); ed.asked = false; } else if (e.target.closest('[data-yes]')) { end(); edSave(); } });
    d.addEventListener('cancel', e => { e.preventDefault(); end(); });
    document.body.appendChild(d); d.showModal(); d.querySelector('[data-yes]').focus();
  }
  document.addEventListener('click', e => {
    if (!ed.now.size || ed.asked || route()[0] !== 'listingeditor' || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey) return; const a = e.target.closest && e.target.closest('a[href]');
    if (!a || a.target === '_blank' || a.closest('dialog') || (a.closest('.edg') && !a.closest('#edparts')) || a.origin !== location.origin || a.href === location.href || a.getAttribute('aria-current') === 'page') return;
    e.preventDefault(); e.stopPropagation(); edLeaving(a.pathname + a.search + a.hash);
  }, true);
