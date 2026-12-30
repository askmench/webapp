  /* Leads, a tab of People: whom a member wants to win (apps/5699101.leads.js on the server). It needs no PMS: whoever is in it was added by hand or came from a list, and is an intent. The search box and the
     line of filters stand where the other tabs have theirs. A file is read here, in the browser, so only the rows somebody saw are sent. */
  const pl = { kind: '', stage: 'open', rows: [], total: 0, more: false, kinds: {}, stages: {}, any: false, ready: true, space: null, list: null };      // space: where the last ones were kept; list: the list whose window is open
  const plUrl = skip => '/api/people/leads?q=' + encodeURIComponent(pf.p.q) + '&kind=' + encodeURIComponent(pl.kind) + '&stage=' + pl.stage + '&skip=' + skip;
  const plSend = async body => { const r = await post('/api/people/leads', body).catch(() => null); return r && r.ok ? r : { ok: false, error: (r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again") }; };
  const plMany = c => c === 1 ? Tx('Say1Lead4onv', "1 {lead}") : Tx('SayLeads2k0i', "{} {leads}", n(c)), plKind = k => k === 'HomeOwners' ? Tx('SayHomeOwner', "{Home owner}") : k === 'Guests' ? Tx('SayGuest', "{Guest}") : Tx('SayTeammate', "{Teammate}");
  const plSite = link => { try { return new URL(link).hostname.replace(/^www\./, ''); } catch (e) { return link; } };
  const plTake = (r, more) => { const has = !!r && !!r.ready; Object.assign(pl, { ready: has, rows: has ? (more ? [...pl.rows, ...r.rows] : r.rows) : [], total: has ? r.total : 0, more: has && r.more, kinds: (has && r.kinds) || {}, stages: (has && r.stages) || {}, any: has && r.any }); partNums.Leads = has ? r.open : undefined; };
  const plOthers = () => pfPeopleNums().then(menuPaint);      // the numbers of the other tabs, which another question answers
  async function plPage() { plTake(await get(plUrl(0))); plOthers(); return pfPeopleFrame(plFilters(), plList()); }
  async function plLoad(more) {
    const s = pf.p, seq = ++s.seq, r = await ask(plUrl(more ? pl.rows.length : 0)); if (seq !== s.seq || !r || !$('pfplist')) return;
    plTake(r, more); const at = $('pfpline'), left = at.firstChild ? at.firstChild.scrollLeft : 0; at.innerHTML = plFilters(); if (at.firstChild) at.firstChild.scrollLeft = left; $('pfplist').innerHTML = plList(); menuPaint();
  }
  function plFilters() {
    if (!pl.any) return ''; const kinds = { '': Object.values(pl.kinds).reduce((a, b) => a + b, 0), ...pl.kinds };
    return '<div class="fline" role="group" aria-label="' + Hx('SayFilters', "Filters") + '">' + menuPairs('LeadKinds', kinds).map(([k, name, many]) => '<button type="button" class="pfchip" data-plkind="' + k + '" aria-pressed="' + (pl.kind === k) + '">' + name + (many ? ' <i>' + n(many) + '</i>' : '') + '</button>').join('')
      + pfPill('data-plshow', Hx('SayStage', "Stage"), [...menuPairs('LeadsShown', pl.stages), ...menuPairs('LeadStages', pl.stages)], pl.stage, 'open') + '</div>';
  }
  const plBtns = () => '<span class="pfpbulk"><button type="button" class="btn small" data-pladd>' + icon('plus') + '<span>' + Hx('SayAddALead', "Add {a lead}") + '</span></button><button type="button" class="btn small line" data-plimport>' + icon('file-import') + '<span>' + Hx('SayImportAList', "Import a list") + '</span></button></span>';
  function plList() {
    if (!pl.ready) return empty(Tx('SayIsNotOnThisSiteYet0ibr', "{} is not on this {site} yet", W('Leads')), Tx('SayItIsWrittenWhenTheServerStartsTryAgainInAMin9yhi', "It is written when the server starts. Try again in a minute."));
    if (!pl.any) { const way = (does, ic, name, says) => '<button type="button" class="plway" data-' + does + '>' + icon(ic) + '<b>' + name + '</b><small>' + says + '</small></button>';      // nobody in it yet: the ways to begin
      return '<section class="plstart"><h2>' + Hx('SayWhomWouldYouLikeToWinNext013y', "Whom would you like to win next?") + '</h2><p>' + Hx('SayTeammatesHomeOwnersAndGuestsYouWantToReachHo5an1', "{Teammates}, {home owners} and {guests} you want to reach: how each stands, and when to write or call next.") + '</p><div class="plways">'
        + way('plimport', 'file-import', Hx('SayImportAList', "Import a list"), Hx('SayACSVOrExcelFileOfPeopleYouKnowOfAlreadyYouSe8x66', "A CSV or Excel file of people you know of already. You see what is read before anybody is added.")) + way('pladd', 'user-plus', Hx('SayAddOneByHand', "Add one by hand"), Hx('SaySomebodyYouMetAPageYouFoundOrANumberOnASign1b01', "Somebody you met, a page you found, or a number on a sign.")) + '</div></section>'; }
    const bar = '<div class="pfbulk"><span><b>' + esc(plMany(pl.total)) + '</b></span>' + plBtns() + '</div>';
    return bar + (pl.rows.length ? '<ul class="pfps">' + pl.rows.map(plRow).join('') + '</ul>' + (pl.more ? '<p class="pfmore"><button type="button" class="btn small line" data-pfpmore>' + Hx('SayShowMore', "Show more") + '</button></p>' : '')
      : '<div class="empty"><b>' + Hx('SayNoLeadFitsThat', "No {lead} fits that") + '</b><button type="button" class="btn small line" data-plall>' + Hx('SayShowAllLeads', "Show all {leads}") + '</button></div>');
  }
  const plRow = x => '<li class="pfpl"><button type="button" class="pfp" data-pllead="' + esc(x.h) + '">' + pfFace(x.name) + '<span class="pfm"><b>' + esc(x.name) + '</b><small>' + esc([plKind(x.kind), x.place, x.phone, x.email, x.link && plSite(x.link)].filter(Boolean).join(' · ')) + '</small>' + (x.details ? '<small>' + esc(x.details.replace(/\n+/g, ' · ')) + '</small>' : '') + '</span>'
    + (x.next ? '<span class="plnext' + (x.due ? ' due' : '') + '" title="' + esc(menuSay('LeadFields', 'next')) + '">' + icon('calendar-day') + esc(pfDay(x.next)) + '</span>' : '<span></span>') + '</button>' + plStage(x, 'data-plstage="' + esc(x.h) + '" aria-label="' + esc(Tx('SayStageOf4t5p', "Stage of {}", x.name)) + '"') + '</li>';
  const plStage = (x, more) => '<select class="plstage" data-now="' + esc(x.stage) + '" ' + more + '>' + menuOpts('LeadStages', x.stage) + '</select>';

  /* ---------- one of them ---------- */
  const PL_IS = { email: 'type="email" inputmode="email" autocapitalize="off" spellcheck="false" maxlength="254"', phone: 'type="tel" inputmode="tel" maxlength="60"', link: 'type="url" inputmode="url" maxlength="1000"', next: 'type="date"' };
  const plKinds = now => fl('pl_kind', Tx('SayTheyWouldBe', "They would be"), '<select class="field" id="pl_kind" name="kind"' + (now ? '' : ' autofocus') + '>' + (now ? '' : '<option value="">' + Hx('SayChoose', "Choose") + '</option>') + menuPairs('LeadKinds').filter(([k]) => k).map(([k]) => '<option value="' + k + '"' + (k === now ? ' selected' : '') + '>' + esc(plKind(k)) + '</option>').join('') + '</select>');
  const plFields = (x = {}, off = '') => menuPairs('LeadFields').map(([k]) => fl('pl_' + k, menuSay('LeadFields', k), k === 'details' ? '<textarea class="field" id="pl_details" name="details" rows="4"' + off + '>' + esc(x.details || '') + '</textarea>'
    : '<input class="field" id="pl_' + k + '" name="' + k + '" ' + (PL_IS[k] || 'type="text" maxlength="200"') + ' autocomplete="off" value="' + esc(x[k] || '') + '"' + off + '>')).join('');
  // where they are kept: a space the member opens, or themselves alone. The one chosen last is offered first
  const plWhere = r => { const now = pl.space === '' || r.spaces.some(s => s.h === pl.space) ? pl.space : r.first;
    return fl('pl_space', Tx('SaySpace', "{Space}"), '<select class="field" id="pl_space" name="space">' + r.spaces.map(s => '<option value="' + esc(s.h) + '"' + (s.h === now ? ' selected' : '') + '>' + '\u2003'.repeat(s.deep) + esc(s.name) + '</option>').join('') + '<option value=""' + (now ? '' : ' selected') + '>' + Hx('SayOnlyMe', "Only me") + '</option></select>', Hx('SayWhoeverIsInThisSpaceReadsThemAndNobodyElse4es5', "Whoever is in this {space} reads them, and nobody else.")); };
  async function plAsks() { const r = await ask('/api/people/leads?view=form'); if (r && r.ok && r.ready) return r; toast(r && r.ok ? Tx('SayItIsWrittenWhenTheServerStartsTryAgainInAMin9yhi', "It is written when the server starts. Try again in a minute.") : (r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again")); return null; }
  const plTyped = form => ({ kind: (form.querySelector('[name=kind]') || {}).value, values: Object.fromEntries([...form.querySelectorAll('[name]')].filter(i => menuEntry('LeadFields', i.name)).map(i => [i.name, i.value])) });
  const plWindow = d => { dlgApp('People'); d.classList.add('pldlg'); d.addEventListener('close', () => d.classList.remove('pldlg', 'wide'), { once: true }); return d.querySelector('form'); };
  // a window's own save: its button waits for the answer, and what went wrong is said in the window
  const plSave = (form, save) => form.addEventListener('submit', async e => { e.preventDefault(); const go = form.querySelector('[type=submit]'), d = $('dlg'); if (go.disabled) return; go.disabled = true; sayIn(form, ''); const wrong = await save(); go.disabled = false; if (wrong) { d.dataset.dirty = '1'; sayIn(form, wrong); } });
  plNew = windowOnce(plNew);
  async function plNew() {
    const r = await plAsks(); if (!r) return; const form = plWindow(dialog(Tx('SayAddALead', "Add {a lead}"), icon('user-plus'), '<div class="plform">' + plKinds(pl.kind) + plFields() + '</div>' + plWhere(r) + dlgEnd(Tx('SayAdd', "Add"))));
    plSave(form, async () => { const x = plTyped(form), space = form.querySelector('[name=space]').value; if (!x.kind) return Tx('SayChooseWhatTheyWouldBe', "Choose what they would be"); const got = await plSend({ do: 'add', space, ...x }); if (!got.ok) return got.error;
      pl.space = space; $('dlg').close(); toast(got.made ? Tx('SayIsAdded5mom', "{} is added", got.name) : Tx('SayIsHereAlready7a5w', "{} is here already", got.name)); if (!got.made) return void plOpen(got.lead); plLoad(false); });
  }
  plOpen = windowOnce(plOpen);
  async function plOpen(h) {
    const r = await ask('/api/people/leads?lead=' + encodeURIComponent(h)); if (!r || !r.ok) return toast((r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again")); const x = r.lead, tel = String(x.phone || '').replace(/[^\d+]/g, '');
    const way = (href, ic, name) => '<a class="btn small line" href="' + esc(href) + '"' + (/^https?:/.test(href) ? ' target="_blank" rel="noopener noreferrer"' : '') + '>' + icon(ic) + '<span>' + name + '</span></a>', mate = x.kind === 'TeamUsers' && x.stage !== 'won' && given('MayAddTeammates');
    const ways = (tel ? way('tel:' + tel, 'phone', Hx('SayCall', "Call")) + way('sms:' + tel, 'comment', Hx('SayText', "Text")) : '') + (x.email ? way('mailto:' + x.email, 'envelope', Hx('SayEmail', "Email")) : '') + (x.link ? way(x.link, 'arrow-up-right-from-square', Hx('SayOpenThePage', "Open the page")) : '')
      + (mate ? '<button type="button" class="btn small line" data-plmate>' + icon('user-plus') + '<span>' + Hx('SayMakeThemATeammate', "Make them {a teammate}") + '</span></button>' : '');
    const facts = [x.by && Hx('SayBroughtInBy6df4', "Brought in by {}", '<a href="/@' + esc(x.by.h) + '">' + esc(x.by.name) + '</a>') + ', ' + esc(pfDay(x.time.slice(0, 10))), x.from && esc(x.from), x.alone ? Hx('SayOnlyYouReadThis', "Only you read this") : x.spaces.map(s => esc(s.name)).join(', '), x.became && Hx('SayNow9vsu', "Now {}", '<a href="/@' + esc(x.became.h) + '">' + esc(x.became.name) + '</a>')].filter(Boolean);
    const form = plWindow(dialog(x.name, icon('user'), (ways ? '<p class="pfbtns">' + ways + '</p>' : '') + '<div class="plform" tabindex="-1" autofocus>' + plKinds(x.kind) + fl('pl_stage', Tx('SayStage', "Stage"), '<select class="field" id="pl_stage">' + menuOpts('LeadStages', x.stage) + '</select>') + plFields(x, x.mine ? '' : ' readonly') + '</div>'
      + '<p class="plfoot">' + facts.join(' · ') + '</p><p class="plfoot pldoes"><a href="/' + esc(x.h) + '">' + Hx('SayTalkAboutIt', "Talk about it") + '</a>' + (x.mine ? '<button type="button" class="linkbtn" data-plremove>' + Hx('SayRemove', "Remove") + '</button>' : '') + '</p>' + dlgEnd(Tx('SaySave', "Save"))));
    if (!x.mine) $('pl_kind').disabled = true; const was = JSON.stringify(plTyped(form));
    // the stage is anybody's to say who reads it; the words are changed by whoever brought it in, and whoever runs its space
    plSave(form, async () => { const t = plTyped(form), stage = $('pl_stage').value; if (x.mine && JSON.stringify(t) !== was) { const got = await plSend({ do: 'change', lead: x.h, ...t }); if (!got.ok) return got.error; }
      if (stage !== x.stage) { const got = await plSend({ do: 'stage', leads: [x.h], stage }); if (!got.ok) return got.error; } $('dlg').close(); plLoad(false); });
    form.addEventListener('click', async e => {
      if (e.target.closest('[data-plmate]')) return void late('newTeammate', { typed: { name: x.name, email: x.email || '', phone: x.phone || '' }, done: async made => { await plSend({ do: 'stage', leads: [x.h], stage: 'won', became: (made || {}).handle }); if ($('pfplist')) plLoad(false); } });
      if (e.target.closest('[data-plremove]') && await sure(Tx('SayRemove0tja', "Remove {}?", x.name), Tx('SayRemove', "Remove"), Tx('SayItLeavesTheLeadsWithWhatWasSaidUnderIt9sbz', "It leaves the {leads}, with what was said under it."))) { const got = await plSend({ do: 'remove', leads: [x.h], confirmed: true }); if (!got.ok) return sayIn(form, got.error); $('dlg').dataset.dirty = ''; $('dlg').close(); toast(Tx('SayIsRemoved588l', "{} is removed", x.name)); plLoad(false); }
    });
  }

  /* ---------- a list of them ----------
     Three steps in one window: the file; which of its columns holds what, and whom that makes; and what became of each row. */
  const PL_JOINS = { name: ' ', place: ', ', details: '\n' };      // the fields several columns fill together
  const PL_FORMS = { email: /^[^\s@]+@[^\s@]+\.[^\s@]+$/, link: /^https?:\/\/\S+$/i, next: /^(\d{4}-\d{1,2}-\d{1,2}|\d{1,2}\/\d{1,2}\/\d{4})\b/, phone: /^\+?[\d\s().-]{7,24}$/ };      // and the ones a column is known for by the form of what it holds
  const plNorm = s => String(s || '').normalize('NFKD').replace(/[^\p{L}\p{N}]+/gu, '').toLowerCase(), plWords = s => new Set(String(s || '').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(Boolean)), plIn = (a, b) => [...a].every(w => b.has(w));
  const plAsked = () => menuPairs('LeadFields').map(([k]) => ({ key: k, name: menuSay('LeadFields', k) }));
  /* One sheet of the file: its head, the row of the first ten that says the most of the names asked for, and which of its columns holds what. A column called as a field is it; then one whose cells have the form of
     an email address, a web address, a day or a phone number; then one whose name shares its words with a single field that is left (First Name and
     Last Name both with Name); and the first with words in it is the name, where none was. Everybody sees which is read as what, and can change it, before anything is sent */
  function plSheet(at, sheet) {
    const all = plAsked(), names = new Map(all.map(a => [plNorm(a.name), a.key])), rows = at.sheets[sheet].rows; at.sheet = sheet; at.head = 0; let most = 0; rows.slice(0, 10).forEach((r, i) => { const hits = r.filter(c => names.has(plNorm(c))).length; if (hits > most) { most = hits; at.head = i; } });
    const seen = new Set(), wide = Math.max(...rows.map(x => x.length)), held = Array.from({ length: wide }, (_, i) => rows.slice(at.head + 1, at.head + 51).map(x => x[i]).filter(Boolean)), fits = (k, i) => !PL_FORMS[k] || held[i].filter(v => PL_FORMS[k].test(v)).length * 2 > held[i].length;
    at.map = Array(wide).fill(''); const turn = (pick, free = k => !seen.has(k)) => at.map.forEach((k, i) => { const now = k ? '' : pick(i); if (now && free(now)) { seen.add(now); at.map[i] = now; } });
    turn(i => names.get(plNorm(rows[at.head][i]))); const called = new Set(seen), left = k => (PL_JOINS[k] ? !called.has(k) : !seen.has(k)); turn(i => Object.keys(PL_FORMS).find(k => !seen.has(k) && held[i].length && fits(k, i)));
    turn(i => { const w = plWords(rows[at.head][i]), fit = w.size ? all.filter(a => left(a.key) && fits(a.key, i)).filter(a => { const x = plWords(a.name); return plIn(x, w) || plIn(w, x); }) : []; return fit.length === 1 ? fit[0].key : ''; }, left);
    if (!seen.has('name')) { const i = at.map.findIndex((k, c) => !k && held[c].some(v => /\p{L}/u.test(v))); if (i >= 0) at.map[i] = 'name'; }
  }
  // whom the rows under the head name, each by the number its row has in the file. What a column brings to the details says which column it was
  const plRows = at => { const s = at.sheets[at.sheet], head = s.rows[at.head], own = plNorm(menuSay('LeadFields', 'details'));
    return s.rows.map((cells, i) => { const values = {}; at.map.forEach((k, c) => { if (!k || !cells[c]) return; const v = k === 'details' && head[c] && plNorm(head[c]) !== own ? head[c] + ': ' + cells[c] : cells[c]; values[k] = values[k] ? values[k] + (PL_JOINS[k] || ' ') + v : v; }); return { n: s.at[i], values }; }).slice(at.head + 1).filter(x => Object.keys(x.values).length); };
  const plGood = x => ['name', 'email', 'phone', 'place', 'link'].some(k => x.values[k]);
  const plWhy = why => ({ large: Tx('SayThatFileIsTooLargeItMayHoldMBAtMost9ij6', "That file is too large. It may hold {} MB at most", n(Math.round(pl.list.r.most.bytes / 1048576))), kind: Tx('SayThatIsNeitherACSVNorAnExcelFile1yw0', "That is neither a CSV nor an Excel file"), olddoc: Tx('SayThatIsAnOlderExcelFileXlsSaveItAsXlsxOrAsCSV5mdb', "That is an older Excel file (.xls). Save it as .xlsx or as CSV, and choose it again"), empty: Tx('SayThatFileHoldsNothing', "That file holds nothing") })[why] || Tx('SayThatFileCouldNotBeRead', "That file could not be read");
  const plStep1 = at => '<label class="pldrop" data-pldrop>' + icon('file-arrow-up') + '<span><b>' + Hx('SayChooseACSVOrExcelFile3m6y', "Choose a CSV or Excel file") + '</b><small>' + Hx('SayOrDropItHereOrPasteTheRowsYouCopied7y7y', "Or drop it here, or paste the rows you copied") + '</small></span><input type="file" id="pl_file" accept=".csv,.tsv,.txt,.xlsx,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"></label>'
    + (at.busy ? '<p class="say" role="status">' + esc(at.busy) + '</p>' : '<p class="say">' + Hx('SayItsFirstRowNamesTheColumnsTheseAreReadInAnyO64ad', "Its first row names the columns. These are read, in any order: {}. You can say yourself which column is which.", '<b>' + plAsked().map(a => esc(a.name)).join(', ') + '</b>') + '</p><p class="pfbtns"><button type="button" class="btn small line" data-pltemplate>' + icon('download') + '<span>' + Hx('SayDownloadAnEmptyCSVFile9qyo', "Download an empty CSV file") + '</span></button></p>');
  function plStep2(at) {
    const rows = plRows(at), good = rows.filter(plGood), lost = rows.length - good.length, all = plAsked(), s = at.sheets[at.sheet], head = s.rows[at.head], first = i => s.rows.slice(at.head + 1).map(c => c[i]).find(Boolean) || '', over = good.length > at.r.most.list; at.good = over ? 0 : good.length;
    return '<p class="plfrom">' + icon('table') + '<span><b>' + esc(at.name) + '</b><small>' + (rows.length === 1 ? Hx('Say1Row2vij', "1 row") : Hx('SayRows005l', "{} rows", n(rows.length))) + '</small></span><button type="button" class="btn small line" data-plback>' + Hx('SayChooseAnother', "Choose another") + '</button></p>'
      + (at.sheets.length > 1 ? fl('pl_sheet', Tx('SayWhichSheetOfTheFile', "Which sheet of the file"), '<select class="field" id="pl_sheet">' + at.sheets.map((x, i) => '<option value="' + i + '"' + (i === at.sheet ? ' selected' : '') + '>' + esc(x.name) + '</option>').join('') + '</select>') : '')
      + '<h3>' + Hx('SayWhichColumnIsWhich', "Which column is which") + '</h3><ul class="plmap">' + at.map.map((k, i) => '<li' + (k ? '' : ' class="off"') + '><span><b>' + esc(head[i] || Tx('SayColumn1o62', "Column {}", n(i + 1))) + '</b><small>' + esc(first(i).slice(0, 80)) + '</small></span><select class="field" data-plas="' + i + '" aria-label="' + esc(head[i] || '') + '"><option value="">' + Hx('SayLeaveItOut', "Leave it out") + '</option>'
        + all.map(a => '<option value="' + a.key + '"' + (a.key === k ? ' selected' : '') + '>' + esc(a.name) + '</option>').join('') + '</select></li>').join('') + '</ul>'
      + (good.length ? '<h3>' + Hx('SayTheFirstOfThem', "The first of them") + '</h3><ul class="plpre">' + good.slice(0, 3).map(x => '<li><b>' + esc(x.values.name || x.values.place || (x.values.link && plSite(x.values.link)) || x.values.email || x.values.phone) + '</b><small>' + esc(['place', 'phone', 'email', 'link', 'next', 'details'].map(k => x.values[k]).filter(Boolean).join(' · ').slice(0, 220)) + '</small></li>').join('') + '</ul>' : '')
      + '<p class="' + (at.good ? 'say' : 'err') + '">' + (over ? Hx('SayAListMayHoldLeadsAtMostBringThisOneInAsSever0y2j', "A list may hold {} {leads} at most. Bring this one in as several", n(at.r.most.list)) : !good.length ? Hx('SayNoRowOfThisListSaysWhoItIsOrHowToReachThem5lvu', "No row of this list says who it is, or how to reach them") : esc(plMany(good.length)) + (lost ? '. ' + (lost === 1 ? Hx('Say1RowSaysNobodyAndIsLeftOut1esf', "1 row says nobody and is left out") : Hx('SayRowsSayNobodyAndAreLeftOut2yvt', "{} rows say nobody and are left out", n(lost))) : '')) + '</p>'
      + (at.good ? '<div class="plform">' + plKinds(at.kind) + plWhere(at.r) + '</div>' : '');
  }
  function plStep3(at) {
    const g = at.got, some = list => list.slice(0, 100).map(x => '<li>' + Hx('SayRow9nao', "Row {}", n(x.n)) + ': ' + esc(x.why || x.what) + '</li>').join('') + (list.length > 100 ? '<li>' + Hx('SayAndMore9k2r', "and {} more", n(list.length - 100)) + '</li>' : ''), going = at.sent < at.all && !at.bad;
    return (going ? '<p class="say" role="status">' + Hx('SayOfImported89ej', "{} of {} imported", n(at.sent), n(at.all)) + '</p><span class="pfbar" aria-hidden="true"><i style="width:' + Math.round(at.sent / Math.max(1, at.all) * 100) + '%"></i></span>'
      : (at.bad ? '<p class="err" role="alert">' + esc(at.bad) + '</p><p class="say">' + Hx('SayOfAreImportedPressImportAgainForTheRestNobod5682', "{} of {} are imported. Press Import again for the rest: nobody is added twice.", n(at.sent), n(at.all)) + '</p>' : '')
        + '<p class="say">' + Hx('SayAdded501j', "{} added", '<b>' + esc(plMany(g.made.length)) + '</b>') + (g.had ? '. ' + (g.had === 1 ? Hx('Say1WasHereAlready9od0', "1 was here already") : Hx('SayWereHereAlready2mm3', "{} were here already", n(g.had))) : '') + '</p>'
        + (g.left.length ? '<h3>' + (g.left.length === 1 ? Hx('Say1RowLeftOut1bea', "1 row left out") : Hx('SayRowsLeftOut7g1u', "{} rows left out", n(g.left.length))) + '</h3><ul class="plwhy">' + some(g.left) + '</ul>' : '') + (g.notes.length ? '<h3>' + Hx('SayNotBroughtIn', "Not brought in") + '</h3><ul class="plwhy">' + some(g.notes) + '</ul>' : '')
        + (g.made.length ? '<p class="pfbtns"><button type="button" class="btn small line" data-plundo>' + icon('rotate-left') + '<span>' + Hx('SayTakeThisListOutAgain', "Take this list out again") + '</span></button></p>' : ''));
  }
  function plDraw() {
    const at = pl.list, d = $('dlg'), box = d && d.querySelector('.plwin'); if (!at || !box) return; for (const k of ['kind', 'space']) { const i = $('pl_' + k); if (i) { at[k] = i.value; if (k === 'space') pl.space = i.value; } } box.innerHTML = at.got ? plStep3(at) : at.sheets ? plStep2(at) : plStep1(at);
    const go = d.querySelector('[type=submit]'), back = d.querySelector('.dlgbtns [data-close]'), whole = at.got && at.sent >= at.all; go.hidden = !at.sheets || !!whole; go.disabled = !at.good || (!!at.got && !at.bad); go.textContent = Tx('SayImport4ffu', "Import {}", at.good ? plMany(at.got ? at.all - at.sent : at.good) : ''); back.textContent = whole ? Tx('SayDone', "Done") : Tx('SayCancel', "Cancel"); d.dataset.dirty = '';
  }
  plImport = windowOnce(plImport);
  async function plImport() {
    const r = await plAsks(); if (!r) return; const at = pl.list = { r, kind: pl.kind, name: '', sheets: null, busy: '', got: null, good: 0 }, d = dialog(Tx('SayImportLeads', "Import {leads}"), icon('file-import'), '<div class="plwin"></div>' + dlgEnd(Tx('SayImport', "Import"))), form = plWindow(d); d.classList.add('wide');
    d.addEventListener('close', () => { if (pl.list === at) pl.list = null; }, { once: true }); form.addEventListener('submit', e => { e.preventDefault(); plGo(form); }); plDraw();
  }
  // a file that was chosen, or the cells somebody pasted: its sheets
  async function plRead(file, name) {
    const at = pl.list; if (!at || at.busy || at.got) return; const form = $('dlg').querySelector('form'), bad = text => { if (pl.list !== at) return; at.busy = ''; plDraw(); sayIn(form, text); }; sayIn(form, ''); if (file.size > at.r.most.bytes) return bad(plWhy('large')); at.busy = Tx('SayReading9m0g', "Reading {}", name); at.sheets = null; plDraw();
    try { const [lib, K] = await Promise.all([come('7663199.browser').then(() => window.MenchData), come('7694820.browser').then(() => window.MenchKnowledge)]), got = await K.tables(file, lib); if (pl.list !== at) return; if (got.why) return bad(plWhy(got.why));
      const names = new Set(plAsked().map(a => plNorm(a.name))); at.busy = ''; at.name = name; at.sheets = got.sheets; plSheet(at, Math.max(0, got.sheets.findIndex(s => s.rows.slice(0, 10).some(r => r.some(c => names.has(plNorm(c))))))); plDraw(); }
    catch (e) { bad(e && e.code === 'inflate' ? Tx('SayThisBrowserCannotUnpackThatFileTryANewerBrow83ke', "This browser cannot unpack that file. Try a newer browser") : Tx('SayThatFileCouldNotBeRead', "That file could not be read")); }
  }
  // the rows, some at a time, in their order. Where some did not go, the rest waits for another press
  async function plGo(form) {
    const at = pl.list; if (!at || !at.sheets || !at.good || (at.got && !at.bad)) return; sayIn(form, '');
    if (!at.got) { const kind = $('pl_kind').value, space = $('pl_space').value; if (!kind) { sayIn(form, Tx('SayChooseWhatTheyWouldBe', "Choose what they would be")); return $('pl_kind').focus(); } Object.assign(at, { kind, space, rows: plRows(at).filter(plGood), got: { made: [], had: 0, left: [], notes: [] }, sent: 0 }); at.all = at.rows.length; pl.space = space; } at.bad = ''; plDraw();
    while (at.sent < at.all) { const some = at.rows.slice(at.sent, at.sent + at.r.most.rows), r = await plSend({ do: 'import', kind: at.kind, space: at.space, rows: some, from: at.name }); if (!r.ok) { at.bad = r.error; break; }
      at.got.had += r.had; for (const k of ['made', 'left', 'notes']) at.got[k].push(...r[k]); at.sent += some.length; if (pl.list === at) plDraw(); }
    if (pl.list === at) plDraw(); if (at.got.made.length) { pl.kind = ''; pl.stage = 'open'; if ($('pfplist')) plLoad(false); }
  }
  async function plUndo(b) {
    const at = pl.list, form = $('dlg').querySelector('form'); if (!at || !(await sure(Tx('SayRemove0tja', "Remove {}?", plMany(at.got.made.length)), Tx('SayRemove', "Remove"), Tx('SayEverybodyThisListAddedLeavesTheLeadsAgain8k78', "Everybody this list added leaves the {leads} again.")))) return; b.disabled = true; let gone = 0;
    while (at.got.made.length) { const r = await plSend({ do: 'remove', leads: at.got.made.slice(0, 200), confirmed: true }); if (!r.ok) { b.disabled = false; sayIn(form, r.error); break; } gone += r.removed; at.got.made.splice(0, 200); } if (!at.got.made.length) $('dlg').close(); toast(gone === 1 ? Tx('SayIsRemoved588l', "{} is removed", plMany(1)) : Tx('SayAreRemoved5t0v', "{} are removed", plMany(gone))); if ($('pfplist')) plLoad(false);
  }
  document.addEventListener('click', e => {
    if (!e.target.closest) return; const of = k => e.target.closest('[data-pl' + k + ']'), one = of('lead'), kind = of('kind'), at = pl.list, undo = of('undo');
    if (one) return void plOpen(one.dataset.pllead); if (of('add')) return void plNew(); if (of('import')) return void plImport(); if (undo) return void plUndo(undo);
    if (kind) { pl.kind = kind.dataset.plkind; return void plLoad(false); } if (of('all')) { pl.kind = ''; pl.stage = 'all'; pf.p.q = ''; const i = $('pfpq'); if (i) i.value = ''; return void plLoad(false); }
    if (at && of('back')) { Object.assign(at, { sheets: null, good: 0 }); return plDraw(); }
    if (at && of('template')) { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['\ufeff' + plAsked().map(x => (/[",\n]/.test(x.name) ? '"' + x.name.replace(/"/g, '""') + '"' : x.name)).join(',') + '\r\n'], { type: 'text/csv' })); a.download = W('Leads').replace(/[^\p{L}\p{N}]+/gu, ' ').trim() + '.csv'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); }
  });
  document.addEventListener('change', async e => {
    const t = e.target, at = pl.list; if (t.dataset && t.dataset.plshow !== undefined) { pl.stage = t.value; return void plLoad(false); }
    if (t.dataset && t.dataset.plstage) { t.disabled = true; const r = await plSend({ do: 'stage', leads: [t.dataset.plstage], stage: t.value }); t.disabled = false; if (!r.ok) { t.value = t.dataset.now; return toast(r.error); } t.dataset.now = t.value; return void plLoad(false); }
    if (!at || !t.closest || !t.closest('.plwin')) return; if (t.id === 'pl_kind') sayIn(t.form, ''); if (t.id === 'pl_file') { if (t.files[0]) plRead(t.files[0], t.files[0].name); } else if (t.id === 'pl_sheet') { plSheet(at, Number(t.value)); plDraw(); }
    else if (t.dataset.plas) { const i = Number(t.dataset.plas), k = t.value; at.map = at.map.map((x, c) => (c === i ? k : x === k && !PL_JOINS[k] ? '' : x)); plDraw(); const again = document.querySelector('[data-plas="' + i + '"]'); if (again) again.focus(); }
  });
  document.addEventListener('paste', e => { const at = pl.list, text = e.clipboardData && e.clipboardData.getData('text/plain'); if (!at || at.sheets || !text || !/[\t,;\n]/.test(text)) return; e.preventDefault(); plRead(new File([text], 'pasted.csv', { type: 'text/plain' }), Tx('SayPastedRows', "Pasted rows")); });
  for (const kind of ['dragover', 'dragleave', 'drop']) document.addEventListener(kind, e => { const box = pl.list && e.target.closest && e.target.closest('[data-pldrop]'); if (!box) return; e.preventDefault(); box.classList.toggle('over', kind === 'dragover'); if (kind === 'drop' && e.dataTransfer.files[0]) plRead(e.dataTransfer.files[0], e.dataTransfer.files[0].name); });
