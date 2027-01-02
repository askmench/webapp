  /* ---------- Audit Data, of the Editor (apps/3900242.audit.js) ----------
     A press asks which audit skills are about the sheet that is open, and one window says all of it: how many skills read how many cells of the listings shown, with the skills to look at; then how far the reading is; then what
     was found, each with what its cell is to say, ticked. An AI model of whoever pressed reads them, a few listings to a question and three questions at once. Apply puts what stays ticked into the cells as one step, which Undo
     takes back: changes that are not saved, as if they had been typed. Only Save sends them. */
  const ea = { run: 0 };      // run: the audit that is under way. One whose window was shut says nothing more
  // the cells of a listing that are read: the columns the audit skills are about that its PMS has
  const eaOf = (x, cols) => cols.filter(i => ed.data.cols[i].by.includes(x.c));
  async function edAudit() {
    grShut(true); const part = edPart(), r = await ask('/api/listings/audit?part=' + part.key + '&genie=' + pk.genie + '&active=' + pk.pms);
    if (!r || !r.ok) return edLost(r); if (route()[0] !== 'listingeditor' || !ed.data || ed.data.part !== part.key) return;
    const at = new Map(ed.data.cols.map((c, i) => [c.p + ' ' + c.k, i])), cols = (r.cols || []).map(k => at.get(k)).filter(i => i !== undefined), rows = r.ready ? edRows().filter(x => x.v && eaOf(x, cols).length) : [], cells = rows.reduce((s, x) => s + eaOf(x, cols).length, 0);
    const run = ++ea.run, rule = new Map((r.skills || []).map(s => [s.tag, s.name])), one = (k, single, several) => (k === 1 ? single : several), once = Math.max(1, Number(r.once) || 1);
    const a = { stage: r.ready && r.skills.length && rows.length && r.connected ? 'plan' : 'none', left: rows.map(x => x.h), read: 0, missed: 0, long: 0, fails: 0, stop: false, found: [], off: new Set(), errs: [], by: '', to: '' };
    const picked = () => a.found.filter((f, i) => f.to !== undefined && !a.off.has(i)).length, reader = () => a.by || ((r.choices || []).flatMap(c => [c.app, ...c.versions]).find(v => String(v.handle).toLowerCase() === a.to.toLowerCase()) || r.dflt || {}).name || Tx('SayYourAIModel9604', "Your {AI model}");
    // the audit skills that are about this sheet, each with the fields it names and what it says, and a way to one more
    const told = () => (!r.skills || !r.skills.length ? '' : '<details class="eask"><summary>' + one(r.skills.length, Hx('SaySeeThe1AuditSkill62vw', "See the 1 audit {skill}"), Hx('SaySeeTheAuditSkills8any', "See the {} audit {skills}", n(r.skills.length))) + '</summary><ul>'
      + r.skills.map(s => '<li><a class="u" href="/' + esc(s.tag) + '" target="_blank" rel="noopener">' + esc(s.name) + '</a>' + (s.fields ? ' <small class="dim">' + esc(s.fields) + '</small>' : '') + '<p>' + esc(s.says) + '</p></li>').join('') + '</ul></details>')
      + ((r.runs || []).length || given('MayWriteSkills') ? '<p><button type="button" class="linkish" data-eanew>' + icon('plus') + ' ' + Hx('SayNewAuditSkill', "New audit {skill}") + '</button></p>' : '');
    const none = () => '<p>' + (!r.ready ? Hx('SayAuditDataReadsNothingYetWhatItTellsAnAIModel7m6t', "{Audit Data} reads nothing yet. What it tells {an AI model} waits for a yes in {}.", '<a class="u" href="' + esc(urlOf('skills')) + '">' + esc(W(APP_VIEWS.skills)) + '</a>')
      : !r.skills.length ? Hx('SayNoAuditSkillIsAboutThisPartYetOneIsASkillTha6pzv', "No audit {skill} is about this part yet. One is {a skill} that references {} and the fields it is about.", '@' + esc(H('AuditData')))
      : !r.connected ? Hx('SayConnectAnAIModelWithYourOwnKeyInItReadsYourL71z9', "Connect {an AI model} with your own key in {}: it reads your {listings} with it.", '<a class="u" href="' + esc(urlOf('pms')) + '#aimodels">' + esc(W(APP_VIEWS.pms)) + '</a>')
      : Hx('SayNoListingShownHoldsAnythingTheAuditSkillsAre0kse', "No {listing} shown holds anything the audit {skills} are about.")) + '</p>' + (r.ready ? told() : '');
    const plan = () => '<p>' + one(r.skills.length, Hx('Say1AuditSkillReadsWhatIsShownHere0ajg', "1 audit {skill} reads what is shown here:"), Hx('SayAuditSkillsReadWhatIsShownHere1jez', "{} audit {skills} read what is shown here:", '<b>' + n(r.skills.length) + '</b>')) + ' '
      + one(rows.length, Hx('Say1ListingOfItsCellsIn9yuj', "1 {listing}, {} of its cells in {}.", '<b>' + n(cells) + '</b>', esc(part.name)), Hx('SayListingsOfTheirCellsIn3wsg', "{} {listings}, {} of their cells in {}.", '<b>' + n(rows.length) + '</b>', '<b>' + n(cells) + '</b>', esc(part.name)))
      + ' <span class="dim">' + esc([pk.genie && PK_KEYS.genie.says(pk.genie), pk.pms && PK_KEYS.pms.says(pk.pms)].filter(Boolean).join(' · ')) + '</span></p>' + told()
      + fl('eato', Tx('SayReadBy', "Read by"), agModel(a.to, r.choices || [], 'id="eato" name="to"'), Hx('SayWithYourOwnKeyListingsToAQuestionWhatEachAns1yfb', "With your own key, {} {listings} to a question. What each answer took is written on it.", n(once)))
      + '<p class="hint">' + Hx('SayNothingIsChangedByTheReadingWhatItFindsIsLis5z8c', "Nothing is changed by the reading. What it finds is listed here, each with what its cell is to say. What you leave ticked goes into the cells, and only Save sends it.") + '</p>';
    // one thing that was found: what is wrong, by which skill, and what the cell becomes. One with no fix is said, and cannot be ticked
    const line = (f, i) => { const x = edRow(f.h), c = ed.data.cols[f.i], fix = f.to !== undefined;
      return '<li' + (fix ? '' : ' class="eano"') + '>' + (fix ? '<input type="checkbox" data-eaf="' + i + '"' + (a.off.has(i) ? '' : ' checked') + ' aria-label="' + esc(c.name) + '">' : '<i></i>') + '<span>' + esc(f.wrong) + (rule.has(f.skill) ? ' <small class="dim">' + esc(rule.get(f.skill)) + '</small>' : '')
        + '<span class="eato">' + (fix ? edSays({ p: f.p, name: c.name, to: f.to, was: f.was }) : '<b>' + esc(c.name) + '</b> <span class="dim">' + esc((x && edNot(x, c)) || Tx('SayNoFixSomebodyHasToLook3g4c', "No fix: somebody has to look")) + '</span>') + '</span></span></li>'; };
    const list = () => { const by = new Map(); a.found.forEach((f, i) => by.set(f.h, [...(by.get(f.h) || []), [f, i]]));
      return !by.size ? '' : '<div class="edrv">' + rows.filter(x => by.has(x.h)).map(x => '<section><h3>' + esc(x.t) + '</h3><ul>' + by.get(x.h).map(([f, i]) => line(f, i)).join('') + '</ul></section>').join('') + '</div>'; };
    const notes = () => [a.missed ? one(a.missed, Hx('Say1ListingWasNotRead2ldf', "1 {listing} was not read"), Hx('SayListingsWereNotRead0lhh', "{} {listings} were not read", n(a.missed))) : '', a.long ? one(a.long, Hx('Say1CellWasTooLongToRead2u7p', "1 cell was too long to read"), Hx('SayCellsWereTooLongToRead4i3u', "{} cells were too long to read", n(a.long))) : '', ...a.errs.map(esc)].filter(Boolean).map(t => '<p class="err">' + t + '</p>').join('');
    const going = () => '<p class="ksbusy" role="status">' + icon('spinner') + ' ' + Hx('SayIsReadingOfListings5z3z', "{} is reading: {} of {} {listings}", esc(reader()), '<b>' + n(a.read + a.missed) + '</b>', n(rows.length)) + (a.found.length ? ' · ' + one(a.found.length, Hx('Say1Found2ynj', "1 found"), Hx('SayFound1vw0', "{} found", n(a.found.length))) : '') + '</p>'
      + '<progress class="eabar" max="' + rows.length + '" value="' + (a.read + a.missed) + '"></progress>' + notes() + list();
    const done = () => { const k = a.found.length, fixes = a.found.filter(f => f.to !== undefined).length;
      return '<p>' + (!k ? (a.read ? Hx('SayNothingToChangeWhatReadDoesWhatTheAuditSkill93yf', "Nothing to change: what {} read does what the audit {skills} ask.", esc(reader())) : Hx('SayNothingWasRead1mj4', "Nothing was read."))
        : one(k, Hx('SayFound1CellToLookAt329a', "{} found 1 cell to look at.", esc(reader())), Hx('SayFoundCellsToLookAt5cwl', "{} found {} cells to look at.", esc(reader()), '<b>' + n(k) + '</b>')) + (fixes ? ' ' + Hx('SayUntickWhatYouDoNotWantTheRestGoesIntoItsCell6gp5', "Untick what you do not want. The rest goes into its cells, and only Save sends it.") : '')) + '</p>'
        + notes() + (fixes > 1 ? '<p><button type="button" class="linkish" data-eaall>' + (picked() ? Hx('SayUntickAll', "Untick all") : Hx('SayTickAll', "Tick all")) + '</button></p>' : '') + list(); };
    const foot = () => a.stage === 'plan' ? dlgEnd(one(rows.length, Tx('SayAudit1Listing5o83', "Audit 1 {listing}"), Tx('SayAuditListings37td', "Audit {} {listings}", n(rows.length))))
      : a.stage === 'run' ? '<div class="dlgbtns"><button type="button" class="btn line" data-eastop' + (a.stop ? ' disabled' : '') + '>' + Hx('SayStop', "Stop") + '</button></div>'
      : dlgEnd(a.stage === 'done' && picked() ? one(picked(), Tx('SayApply1Change8p8g', "Apply 1 change"), Tx('SayApplyChanges88fy', "Apply {} changes", n(picked()))) : '');
    const draw = () => ({ none, plan, run: going, done }[a.stage]()) + '<div id="eafoot">' + foot() + '</div>';
    const d = dialog(W('AuditData'), pic('AuditData', 'list-check'), '<div id="eain" class="eain">' + draw() + '</div>'), form = d.querySelector('form'); dlgApp('Listings');
    // what was found and is not applied yet is what would be lost by closing: the window asks first, as every window does that holds something
    const kept = () => { if ($('eain') && ea.run === run) d.dataset.dirty = a.stage !== 'plan' && a.stage !== 'none' && a.found.some(f => f.to !== undefined) ? '1' : ''; };
    const again = () => { const box = $('eain'); if (!box || ea.run !== run) return; const was = box.querySelector('.edrv'), y = was ? was.scrollTop : 0; box.innerHTML = draw(); const now = box.querySelector('.edrv'); if (now) now.scrollTop = y; kept(); };
    d.addEventListener('change', kept); d.addEventListener('input', kept);
    d.addEventListener('close', () => { d.removeEventListener('change', kept); d.removeEventListener('input', kept); if (ea.run === run) ea.run++; }, { once: true });
    // a few listings to a question, until none is left. A question that fails leaves its listings unread, and two in a row end the reading: what is wrong with the key, the budget or the hour is the same for the next
    const work = async () => { while (a.left.length && !a.stop && ea.run === run) {
      const hs = a.left.splice(0, once), was = new Map(hs.flatMap(h => { const x = edRow(h); return x ? eaOf(x, cols).map(i => [h + ' ' + i, String(edIs(x, i))]) : []; }));
      const got = await post('/api/listings/audit', { part: part.key, genie: pk.genie, active: pk.pms, to: a.to, listings: hs, now: [...ed.now.values()].filter(x => hs.includes(x.h)).map(({ h, p, k, to }) => ({ h, p, k, to })) }).catch(() => null);
      if (ea.run !== run) return;
      if (!got || !got.ok) { const why = (got && got.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"); if (!a.errs.includes(why)) a.errs.push(why); a.missed += hs.length; if (++a.fails > 1) a.stop = true; again(); continue; }
      a.fails = 0; a.read += hs.length; a.long += Number(got.long) || 0; if (got.by && got.by.name) a.by = got.by.name;
      for (const f of got.findings || []) { const i = at.get(f.p + ' ' + f.k), x = edRow(f.h); if (i !== undefined && x) a.found.push({ ...f, i, was: was.get(f.h + ' ' + i) ?? String(edIs(x, i)) }); }
      again(); } };
    const start = async () => { a.stage = 'run'; again(); await Promise.all([work(), work(), work()]); if (ea.run !== run) return; a.missed += a.left.length; a.left = []; a.stage = 'done'; again(); };
    // what stays ticked goes into its cell, where the cell still says what was read: one step of the sheet, which Undo takes back
    const apply = () => { const goes = []; let gone = 0; a.found.forEach((f, i) => { if (f.to === undefined || a.off.has(i)) return; const x = edRow(f.h); if (x && String(edIs(x, f.i)) === f.was) goes.push([x, f.i, f.to]); else gone++; });
      const did = grPut(goes), left = gone + did.not; d.dataset.dirty = ''; d.close();
      toast([!did.k ? Tx('SayNothingWasChanged', "Nothing was changed") : one(did.k, Tx('Say1ChangeIsInItsCellSaveSendsIt6r0h', "1 change is in its cell. Save sends it"), Tx('SayChangesAreInTheirCellsSaveSendsThem45rz', "{} changes are in their cells. Save sends them", n(did.k))), left ? one(left, Tx('Say1CellSaysSomethingElseByNowAndWasLeft53tx', "1 cell says something else by now, and was left"), Tx('SayCellsSaySomethingElseByNowAndWereLeft0pnu', "{} cells say something else by now, and were left", n(left))) : ''].filter(Boolean).join('. ')); };
    // one more audit skill: a skill that references the Editor and Audit Data, which no guest is ever told. Its writer adds the fields it is about
    const fresh = () => { const space = ((r.runs || [])[0] || {}).handle || ''; d.dataset.dirty = ''; d.close(); composer({ fresh: true, atStart: true, called: Tx('SayNewAuditSkill', "New audit {skill}"), text: '\n@' + H('Skill') + '\n@' + H('ListingEditor') + '\n@' + H('AuditData') + '\n@' + H('NotForGuests') + (space ? '\n;@' + space : '') }); };
    form.addEventListener('submit', e => { e.preventDefault(); if (a.stage === 'plan') start(); else if (a.stage === 'done' && picked()) apply(); });
    form.addEventListener('change', e => { const t = e.target; if (t.name === 'to') a.to = t.value; else if (t.dataset && t.dataset.eaf !== undefined) { const i = Number(t.dataset.eaf); if (t.checked) a.off.delete(i); else a.off.add(i); const f = $('eafoot'); if (f) f.innerHTML = foot(); } });
    form.addEventListener('click', e => { const on = s => e.target.closest('[data-' + s + ']');
      if (on('eastop')) { a.stop = true; again(); } else if (on('eanew')) fresh();
      else if (on('eaall')) { const all = picked() > 0; a.found.forEach((f, i) => { if (f.to !== undefined) { if (all) a.off.add(i); else a.off.delete(i); } }); again(); } });
  }
  edAudit = windowOnce(edAudit);                            // asked of the server before its window opens (page/onewindow.js)
