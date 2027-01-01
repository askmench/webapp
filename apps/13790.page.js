  /* ---------- the sheet of an intent: its members down the side, its columns across the top ----------
     Drawn in the grid every sheet of the site is drawn in (13790.page.grid.js). A cell that may be changed (13790.edit.js) is written as it is left: a tick or a value where an entity stands over the column, an answer where a question does.
     It shows as changed until Mench has it, and Undo writes it back. */
  const sheet = { data: null, cols: [], q: '', steps: { done: [], back: [] }, now: new Map(), going: 0, wrote: 0, told: false };      // now: the cells on their way, a line and a column → what they are to hold; wrote: when the last of them came there
  const HOW = () => ({ all: [Tx('SayWentThrough66f4', "went through"), Tx('SayWentThroughAllOf0rtv', "went through all of")], any: [Tx('SayWentThrough66f4', "went through"), Tx('SayWentThroughAnyOf568c', "went through any of")], notAll: [Tx('SayDidNotGoThrough2aza', "did not go through"), Tx('SayDidNotGoThroughAllOf6tp4', "did not go through all of")], notAny: [Tx('SayDidNotGoThrough2aza', "did not go through"), Tx('SayWentThroughNoneOf5l9m', "went through none of")],
    allU: [Tx('SayAreUnder14fh', "are under"), Tx('SayAreUnderAllOf37tf', "are under all of")], anyU: [Tx('SayAreUnder14fh', "are under"), Tx('SayAreUnderAnyOf48fx', "are under any of")], notAllU: [Tx('SayAreNotUnder81tj', "are not under"), Tx('SayAreNotUnderAllOf6njk', "are not under all of")], notAnyU: [Tx('SayAreNotUnder81tj', "are not under"), Tx('SayAreUnderNoneOf4gpy', "are under none of")] });
  function ruleOf(s) {
    if (!s.rule.length) return Tx('SayMembersWhoWentThroughThis18pi', "{Members} who went through this.");
    const how = HOW();
    return Tx('SayMembersWho63f4', "{Members} who {}.", s.rule.map(r => how[r.how][r.names.length > 1 ? 1 : 0] + ' ' + r.names.map(x => '<a class="at" href="/' + esc(x[0] === '#' ? x.slice(1) : x) + '">' + esc(x) + '</a>').join(', ')).join(', ' + Tx('SayAnd698w', "and") + ' '));
  }
  // what a cell holds, as it is typed: '' for nothing, ✓ for a mark that says no more (the server says it the same way: said, 13790.edit.js)
  const sheetSays = c => c === undefined ? '' : c === 1 ? '✓' : c.s ? '' : c.u ? c.u : [c.t, ...(c.c || [])].filter(Boolean).join(' · ');
  const sheetIs = (r, i) => { const c = sheet.cols[i], now = sheet.now.get(r.id + ' ' + c.k); if (now !== undefined) return now; return c.is === 'marks' ? (r.c[c.k] === undefined ? 0 : 1) : sheetSays(r.c[c.k]); };
  const sheetRow = h => sheet.data.rows.find(r => r.handle === h) || null;
  const sheetNot = (r, c) => { const x = r.c[c.k]; return x && x.s ? Tx('SayPrivateKeptOnMenchAndNotShownHere5dg2', "Private: kept on {Mench}, and not shown here") : x && x.own ? Tx('SayItIsAnIntentOfTheirsAndChangedWhereItStands98zb', "It is {an intent} of theirs, and changed where it stands") : c.may ? '' : c.kind === 'intent' && c.is === 'marks' ? Tx('SayItSaysWhoWentThroughIt', "It says who went through it") : Tx('SayItMayOnlyBeReadHere', "It may only be read here"); };
  const sheetRows = () => { const want = low(sheet.q).split(/\s+/).filter(Boolean); return grSorted(!want.length ? sheet.data.rows : sheet.data.rows.filter(r => { const hay = low([r.name, r.handle, ...Object.values(r.c).map(sheetSays)].join(' ')); return want.every(w => hay.includes(w)); })); };
  // what the grid is told of this sheet
  const sheetGrid = { all: () => sheet.cols, rows: sheetRows, cols: () => sheet.cols.map((c, i) => i), id: r => r.handle, t: r => r.name, row: sheetRow, is: sheetIs, may: (r, c) => !!c.may && !(r.c[c.k] && (r.c[c.k].s || r.c[c.k].own)), not: sheetNot, steps: () => sheet.steps, app: 'sheet', pic: () => pic('sheet', 'table'),
    put: (r, i, to) => { sheet.now.set(r.id + ' ' + sheet.cols[i].k, to); }, did: step => { if (step.length) sheetSend(step); else sheetBar(); },
    look(r, i) { const c = sheet.cols[i], x = r.c[c.k]; return { is: sheet.now.has(r.id + ' ' + c.k) ? ['way'] : [], h: x && x.s ? icon('lock') : x && x.u && !sheet.now.has(r.id + ' ' + c.k) ? '<a class="at" href="' + esc(x.u) + '" target="_blank" rel="noopener nofollow" tabindex="-1">' + icon('link') + '</a> ' + esc(x.u.replace(/^https?:\/\//, '')) : undefined }; },
    says: (r, i) => { const c = sheet.cols[i]; return [c.options && c.may ? Tx('SayPressItAgainToChoose', "Press it again to choose") : '']; }, opens: s => !!s.c.options && (sheetPick(s), true),
    line: r => '<a href="/@' + esc(r.handle) + '" tabindex="-1">' + avatar(r, 'xs') + ' <span>' + esc(r.name) + '</span></a>', kind: () => '', corner: () => '<span>' + n(gr.rows.length) + ' ' + (gr.rows.length === 1 ? Hx('SayMember1l2l', "{member}") : Hx('SayMembers4jv2', "{members}")) + '</span>',
    head: () => sheet.cols.some(c => c.is === 'marks') ? 154 : 52, called: c => (isEmoji(c.cover) ? esc(c.cover) + ' ' : '') + esc(c.name) + ' <small>' + n(c.sum !== undefined ? c.sum : c.count) + '</small>', about: c => c.name + (c.kind === 'intent' ? ' (#' + c.hashtag + ')' : ' (@' + c.handle + ')') + ': ' + (c.sum !== undefined ? n(c.sum) + ' ' + Tx('SayInAll35n7', "in all") : n(c.count) + ' ' + Tx('SayOf8utm', " of {}", n(sheet.data.count))),
    none: () => nothingFits() || empty(Tx('SayNothingHere', "Nothing here"), Tx('SayNobodyHereFitsThoseWords', "Nobody here fits those words")),
    words: { title: () => W('sheet'), one: () => Tx('SayOnTheLineShown', "On the line shown"), all: k => Tx('SayOnAllLinesShown7f4e', "On all {} lines shown", k), none: () => Tx('SayNoLineShownCanBeChangedHere6e47', "No line shown can be changed here."), nohit: () => Tx('SayNoLineShownSaysThat', "No line shown says that"), lost: (k, one) => one === 1 ? Tx('Say1LineFitsNobodyHere76hz', "1 line fits nobody here") : Tx('SayLinesFitNobodyHere6n8s', "{} lines fit nobody here", k) },
    live: { held: () => sheet.data, line: x => x, id: r => r.id, url: at => sheetAsk(at), cols: over => sheetCols(over), over: x => { Object.assign(sheet.data, x); sheet.cols = sheetCols(x); }, says: (r, c) => JSON.stringify(r.c[c.k]), busy: () => sheet.going > 0, wrote: () => sheet.wrote, took: () => { const at = document.querySelector('.shtop'), open = at.querySelector('details').open; if (grSay(at, sheetTop(sheet.data)) && open) at.querySelector('details').open = true; sheetBar(); } } };
  const sheetAsk = at => '/api/sheet/' + encodeURIComponent(sheet.data.hashtag) + '?wait=20&since=' + encodeURIComponent(at);
  narrows('sheet', { in: sheet, redraw: grDraw, keys: { q: {}, sort: grSort(() => sheetGrid) } });
  const sheetCols = s => s.columns.map(c => ({ ...c, k: c.key, p: '', e: c.key.slice(1), name: c.kind === 'intent' ? c.title : c.name, is: c.is || 'words' }));
  function sheetTake(s) { sheet.data = s; sheet.cols = sheetCols(s); }
  // one that nobody stands in yet is drawn as soon as somebody does
  async function sheetFirst(s) { while (sheet.data === s && route()[0] === 'sheet') { const r = document.hidden ? null : await ask(sheetAsk(s.at)); if (r && (r.rows || []).length && sheet.data === s && route()[0] === 'sheet') return render(); await grRest(1500); } }
  // what may be done with the sheet, and whether all that was changed is on Mench
  function sheetBar() {
    const bar = $('shbar'); if (!bar) return; const edits = sheet.cols.some(c => c.may);
    grSay(bar, (edits ? '<span role="status">' + (sheet.going ? Hx('SaySaving9f5e', "Saving…") : sheet.told ? icon('check') + ' ' + Hx('SaySaved', "Saved") : '') + '</span>' + grSteps() : '') + '<button type="button" class="edib" data-shcopy title="' + Hx('SayCopyAsATable', "Copy as a table") + '" aria-label="' + Hx('SayCopyAsATable', "Copy as a table") + '">' + icon('copy') + '</button>');
  }
  // Cells that were changed, written at once, and shown as Mench has them once they are there. What it did not take is said, and goes back to what it was
  async function sheetSend(step) {
    const s = sheet.data, cells = step.filter(([h]) => sheetRow(h)).map(([h, k, had, now]) => ({ m: sheetRow(h).id, k, to: now, was: had })); if (!cells.length) return; sheet.going++; sheetBar();
    const r = await post('/api/sheet', { intent: s.hashtag, changes: cells }).catch(() => null); sheet.going--; sheet.wrote = Date.now(); for (const x of cells) if (String(sheet.now.get(x.m + ' ' + x.k)) === String(x.to)) sheet.now.delete(x.m + ' ' + x.k); if (sheet.data !== s) return;
    if (!r || !r.ok) { toast((r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again")); sheet.steps.done = sheet.steps.done.filter(x => x !== step); }
    else { for (const now of r.rows) { const row = s.rows.find(x => x.id === now.id); if (row) row.c = now.c; } const at = new Map(r.columns.map(c => [c.key, c])); for (const c of sheet.cols) Object.assign(c, at.get(c.k)); sheet.told = true; if (r.nos) toast(r.nos.length === 1 ? r.nos[0].no : Tx('SayWereNotChanged3m2x', "{} were not changed. {}", n(r.nos.length), r.nos[0].no)); }
    grAnew(); sheetBar();
  }
  // What was chosen where a question leads to several: its choices over the cell, each a press. Several stay open for the next one
  function sheetPick({ r, i, c }) {
    const had = new Set((r.c[c.k] && r.c[c.k].c) || []), d = dialog(c.name, pic('sheet', 'table'), '<p class="hint">' + esc(r.name) + '</p><div class="shpicks">' + c.options.map(([, t], k) => '<label><input type="' + (c.many ? 'checkbox' : 'radio') + '" name="shpick" value="' + k + '"' + (had.has(t) ? ' checked' : '') + '><span>' + esc(t) + '</span></label>').join('') + '</div>' + dlgEnd(Tx('SaySet', "Set"))); dlgApp('sheet');
    d.querySelector('form').addEventListener('submit', e => { e.preventDefault(); const to = [...d.querySelectorAll('[name="shpick"]:checked')].map(x => c.options[Number(x.value)][1]).join(' · '); d.close(); grPut([[r, i, to]], true); grFocus(); });
  }
  document.addEventListener('click', e => { if (e.target.closest && e.target.closest('[data-shcopy]')) grCopy().then(done => { if (done) toast(Tx('SayCopiedPasteItIntoASpreadsheet0t3t', "Copied. Paste it into a spreadsheet")); }); });
  document.addEventListener('input', e => { if (e.target.id !== 'shq') return; sheet.q = e.target.value; clearTimeout(sheet.typed); sheet.typed = setTimeout(grDraw, 120); });

  // what stands over a sheet: what it is of, who stands in it, where its columns come from, and what is left out of it
  function sheetTop(s) {
    const h = s.hidden, notes = [
      s.capped ? Tx('SayOnlyTheLatestMembersAreListed5tu0', "Only the latest {} {members} are listed.", n(s.count)) : '',
      h.entities ? (h.entities === 1 ? Tx('Say1ColumnThatIsMembersOwnDetailsIsShownOnlyToW9ve9', "1 column that is {members}' own details is shown only to whoever may read {private values}.") : Tx('SayColumnsThatAreMembersOwnDetailsAreShownOnlyT32pk', "{} columns that are {members}' own details are shown only to whoever may read {private values}.", n(h.entities))) : '',
      h.intents ? (h.intents === 1 ? Tx('Say1ColumnIsAnIntentBySomeoneElseWithNothingInI3x7g', "1 column is {an intent} by someone else with nothing in it that is yours to see.") : Tx('SayColumnsAreIntentsBySomeoneElseWithNothingInT6rm8', "{} columns are {intents} by someone else with nothing in them that is yours to see.", n(h.intents))) : '',
      h.apps ? (h.apps === 1 ? Tx('SayTheColumnForAnAppIsLeftOutUntilThatAppIsRebu7p7m', "The column for {an app} is left out until that {app} is rebuilt.") : Tx('SayTheColumnsForAppsAreLeftOutUntilThoseAppsAre3rh0', "The {} columns for {apps} are left out until those {apps} are rebuilt.", n(h.apps))) : '',
      h.more ? Tx('SayMoreColumnsDoNotFitAndAreLeftOut81px', "{} more columns do not fit and are left out.", n(h.more)) : ''].filter(Boolean);
    return '<h2><a href="/' + esc(s.hashtag) + '">' + esc(s.title) + '</a></h2><details><summary>' + ruleOf(s) + '</summary>'
      + '<p>' + icon('lock') + ' ' + (s.mine ? Hx('SayOnlyYouAsItsAuthorAndWhoeverMayReadPrivateVa5lde', "Only you, as its author, and whoever may read {private values} can open this {sheet}.") : Hx('SayOnlyTheIntentsAuthorAndWhoeverMayReadPrivate9qzh', "Only the {intent}'s author, and whoever may read {private values}, can open this {sheet}."))
      + (s.pinned.length ? ' ' + Hx('SayColumnsComeFrom03vx', "Columns come from {}.", (s.pinned.map(x => '<a class="at" href="/' + esc(x) + '">' + esc(x) + '</a>').join(', '))) : s.columns.length ? ' ' + Hx('SayColumnsAreTheIntentsItLeadsToAndTheEntitiesI4tao', "Columns are the {intents} it leads to and the {entities} it mentions.") : '') + '</p>'
      + notes.map(x => '<p>' + esc(x) + '</p>').join('') + '</details>';
  }

  views.sheet = async tag => {
    const s = tag ? await get('/api/sheet/' + encodeURIComponent(tag)) : null;
    if (!s || s.locked) sheet.data = null;
    if (!s) return head(W('sheet'), true) + empty(Tx('SayDoesNotExist966y', "#{} does not exist", (tag || '')), Tx('SayTheHashtagMayHaveBeenRenamedOrRemoved8rf5', "The {hashtag} may have been renamed or removed."));
    if (s.locked) return head(W('sheet'), true) + '<div class="empty">' + icon('lock') + '<b>' + Hx('SayASheetIsForTheIntentsAuthor6yfo', "{A sheet} is for the {intent}'s author") + '</b>' + (ME ? Hx('SayItListsTheMembersOfAnIntentWithWhatEachOfThe0av6', "It lists the {members} of {an intent} with what each of them answered, so only its author and {administrators} may open it.") : Hx('SaySignInAsItsAuthorToOpenIt8fo8', "Sign in as its author to open it.")) + '</div>';
    const same = !!sheet.data && sheet.data.hashtag === s.hashtag; if (!same) Object.assign(sheet, { q: typedAt(), steps: { done: [], back: [] }, now: new Map(), told: false }); sheetTake(s);
    document.title = W('sheet') + ': ' + s.title + ' | ' + SITE.name;
    ready = () => { if (!s.count) return void sheetFirst(s); $('shq').value = sheet.q; gridOn(sheetGrid, same); };
    return head(W('sheet'), true, '<a class="btn line small" href="/' + esc(s.hashtag) + '">#' + esc(s.hashtag) + '</a>')
      + '<div class="shg fills"><div class="shtop">' + sheetTop(s) + '</div>'
      + (s.count ? '<div class="tfind">' + icon('search') + '<input type="search" id="shq" class="field" placeholder="' + Hx('SaySearchThisSheet', "Search this {sheet}") + '" aria-label="' + Hx('SaySearchThisSheet', "Search this {sheet}") + '" autocomplete="off"></div><div class="shsave" id="shbar"></div>' + grHtml()
        : empty(Tx('SayNobodyYet', "Nobody yet"), s.rule.length ? Tx('SayNoMemberFitsWhatThisIntentAsksFor91mo', "No {member} fits what this {intent} asks for.") : Tx('SayNobodyHasGoneThroughThisYet4n52', "Nobody has gone through this yet."))) + '</div>';
  };
