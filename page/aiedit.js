  // https://mench.com/@7723500 AI Edit
  /* AI Edit (apps/7723500.js): from an intent's dropdown, for a member who connected an AI model. The window asks what to do (one of
     Mench's options, words of the member's own, or both), which of their models write, up to three side by side, and whether the
     intents inside the intent are written again with it. Nothing is asked of a model until they press.
     What came back stands beside the intent, part by part (page/changes.js): each changed part is chosen by a press on the words that
     are better, the intent's own or one model's, and what did not change is only shown. From there the member goes on ("now shorter"),
     writes in it by hand, saves what is left as the intent's new version, or publishes it as their reply, which leaves the intent as it
     is. A version somebody offered on an intent of theirs opens in the same window, with nothing asked of a model.
       ae.rounds   each time models were asked: { asked, cols, picks }. cols: { name, texts: { intent: words }, draft, cost, from }
       picks       for each intent, what is chosen in each of its parts: 0 its own words, 1 the first column's ... */
  const ae = { tag: '', entry: null, data: null, all: null, opt: 0, say: '', to: [''], inside: false, busy: '', said: '', rounds: [], at: -1, more: '', hand: '', turn: 0 };
  const aeTitle = () => (ae.entry && ae.entry.name) || doName('aiEdit');
  const aeCover = () => coverIcon((ae.entry || entryOf('intent', 'aiEdit')).cover, 'feather');
  const aeIntents = () => ae.inside && ae.all ? ae.all.intents : ae.data.intents;
  const aeTag = t => '<a class="u" href="/' + esc(t) + '" target="_blank" rel="noopener">#' + esc(t) + '</a>';
  const aeRound = () => ae.rounds[ae.at] || null;
  const aeAsIs = (p, c) => { const flat = t => t.replace(/[ \t]+/g, ' ').trim(); return !!c && flat(p.alts[c - 1]) === flat(p.base) && chEnds(p.alts[c - 1]) === chEnds(p.base); };      // a version that leaves this part as it is
  // taking all of a version: a part it leaves as it is stays the intent's own, and so does a line of references it says nothing of (an intent the intent leads to)
  const aeWires = t => t.split('\n').every(l => !l.trim() || /^[ \t]*[-+!?:;.,|=_~^*]{0,2}[@#][A-Za-z0-9_]+[ \t]*$/.test(l));
  const aeAll = (parts, c) => parts.map(p => p.same || aeAsIs(p, c) || (c && !p.alts[c - 1].trim() && aeWires(p.base)) ? 0 : c);
  // the columns that have another version of this intent, its parts beside them, and what is chosen
  function aeSheet(r, intent) {
    const had = r.sheets.get(intent.intent); if (had) return had;
    const cols = r.cols.filter(c => c.texts[intent.intent] !== undefined && c.texts[intent.intent].trim() !== intent.words.trim()), parts = chParts(intent.words, cols.map(c => c.texts[intent.intent]));
    const first = Math.max(0, cols.findIndex(c => c.first)) + 1, sheet = { cols, parts, picks: aeAll(parts, first) };
    r.sheets.set(intent.intent, sheet); return sheet;
  }
  const aeText = (r, intent) => { const s = aeSheet(r, intent); return s.cols.length ? chWhole(s.parts, s.picks) : intent.words; };
  // the columns something was taken from, and the intents those words came from
  const aeUsed = r => { const out = new Set(); for (const n of aeIntents()) { const s = aeSheet(r, n); s.parts.forEach((p, i) => { if (!p.same && s.picks[i]) out.add(s.cols[s.picks[i] - 1]); }); } return [...out]; };
  const aeFrom = r => [...new Set(aeUsed(r).flatMap(c => c.draft ? [c.draft] : c.from || []))];
  const aeNames = r => [...new Set(aeUsed(r).flatMap(c => c.draft ? [c.name] : c.names || []))];
  const aeRefs = t => (String(t || '').match(/(?<![A-Za-z0-9_@#\u2060])[@#][A-Za-z0-9_]+/g) || []);
  const aeGone = (r, intent) => { const now = new Set(aeRefs(aeText(r, intent)).map(x => x.toLowerCase())); return [...new Set(aeRefs(intent.words))].filter(x => !now.has(x.toLowerCase())); };

  const aeFoot = buttons => '<p class="err" data-msg role="alert">' + esc(ae.said) + '</p>' + (ae.busy ? '<p class="ksbusy" role="status">' + icon('spinner') + ' ' + esc(ae.busy) + '</p>' : '') + '<div class="dlgbtns">' + buttons + '</div>';
  const aeBtn = (at, label, line, off) => '<button type="button" class="btn' + (line ? ' line' : '') + '" ' + at + (off ? ' disabled' : '') + '>' + label + '</button>';
  // what to do, and who writes
  function aeAsk() {
    const d = ae.data, intent = d.intents[0], many = ae.to.length;
    return '<p class="say dim">' + aeTag(intent.intent) + ' ' + esc(intent.title) + '</p>'
      + '<div class="aeopts" role="group" aria-label="' + Hx('SayWhatToDoWithThis', "What to do with this") + '">' + d.options.map(o => { const off = o.replies && !d.replies;
        return '<button type="button" class="aeopt' + (ae.opt === o.id ? ' on' : '') + '" data-aeopt="' + o.id + '" aria-pressed="' + (ae.opt === o.id) + '"' + (off ? ' disabled' : '') + ' title="' + esc(off ? Tx('SayNobodyHasRepliedYet', "Nobody has replied yet") : o.about) + '">' + coverIcon(o.cover, o.cover ? '' : 'book') + '<span>' + esc(o.name) + '</span>' + (o.of ? '<small>' + esc(o.of) + '</small>' : '') + '</button>'; }).join('') + '</div>'
      + '<label class="vh" for="aesay">' + Hx('SayWhatToDoInYourOwnWords296v', "What to do, in your own words") + '</label><textarea class="field" id="aesay" rows="2" maxlength="' + d.most.say + '" placeholder="' + (d.options.length ? Hx('SayOrSayWhatToDoWithThisInYourOwnWords8rvm', "Or say what to do with this, in your own words") : Hx('SaySayWhatToDoWithThisInYourOwnWords9esj', "Say what to do with this, in your own words")) + '">' + esc(ae.say) + '</textarea>'
      + (d.mine && d.inside ? '<label class="aein"><input type="checkbox" id="aein"' + (ae.inside ? ' checked' : '') + '> <span>' + (d.inside === 1 ? Hx('SayTheIntentInsideItAsWell', "The {intent} inside it as well") : Hx('SayTheIntentsInsideItAsWell0ckl', "The {} {intents} inside it as well", n(d.inside))) + '</span></label>' : '')
      + (d.connected ? '<div class="aeto"><span class="flabel">' + (many > 1 ? Hx('SayWrittenByEachOf', "Written by each of") : Hx('SayWrittenBy', "Written by")) + '</span>'
          + ae.to.map((t, i) => '<span class="aetoone">' + agModel(t, d.choices, 'data-aeto="' + i + '" aria-label="' + Hx('SayTheModelThatWrites', "The {model} that writes") + '"') + (many > 1 ? '<button type="button" class="icbtn" data-aetoless="' + i + '" aria-label="' + Hx('SayWithoutThisModel', "Without this {model}") + '" title="' + Hx('SayWithoutThisModel', "Without this {model}") + '">' + icon('times') + '</button>' : '') + '</span>').join('')
          + (many < d.most.models ? '<button type="button" class="linkish" data-aetomore>' + icon('plus') + ' ' + Hx('SayAnotherModelBesideIt', "Another {model} beside it") + '</button>' : '')
          + '<p class="hint">' + (many > 1 ? Hx('SayOneQuestionToEachPaidWithYourOwnKeysYouChoos5vli', "One question to each, paid with your own keys. You choose the best of each.") : Hx('SayOneQuestionPaidWithYourOwnKey5sal', "One question, paid with your own key.")) + '</p></div>'
        : '<p class="hint">' + Hx('SayItWritesOnceYouHaveConnectedAnAIModelWithYou0wn9', "It writes once you have connected {an AI model} with your own key in {}.", '<a href="' + urlOf('pms') + '#aimodels">' + esc(W(APP_VIEWS.pms)) + '</a>') + '</p>')
      + aeFoot((ae.rounds.length ? aeBtn('data-aeforth', Hx('SayToTheVersionYouHad', "To the {version} you had"), true, ae.busy) : aeBtn('data-close', Hx('SayClose', "Close"), true, ae.busy))
        + (ae.busy && ae.wait && ae.wait.done ? aeBtn('data-aenow', Hx('SayShowWhatIsThere', "Show what is there")) : aeBtn('data-aego', many > 1 ? Hx('SayWriteNewVersions', "Write new {versions}") : Hx('SayWriteANewVersion', "Write a new {version}"), false, ae.busy || !d.connected)));
  }
  // one intent beside its versions: a row for each part, a press on the words that are better
  function aeTable(r, intent, many) {
    const s = aeSheet(r, intent), one = s.cols.length === 1, key = esc(intent.intent), names = [Tx('SayNow', "Now"), ...s.cols.map(c => c.name)];
    const cell = (html, p, c) => '<button type="button" class="aecell" role="radio" aria-checked="' + (s.picks[p] === c) + '" data-aepick="' + key + ':' + p + ':' + c + '"><small>' + esc(names[c]) + '</small><span>' + (html || '<i class="dim">' + Hx('SayLeftOut', "Left out") + '</i>') + '</span></button>';
    const rows = s.parts.map((p, i) => {
      if (p.same) { const t = p.base.trim(), k = chPieces(t).length; return t.length < 260 ? '<div class="aesame">' + esc(t) + '</div>' : '<details class="aesame"><summary>' + (k === 1 ? Hx('SayOneSentenceStaysAsItIs', "One sentence stays as it is") : Hx('SaySentencesStayAsTheyAre0gea', "{} sentences stay as they are", n(k))) + '</summary>' + esc(t) + '</details>'; }
      const marks = p.alts.map((t, c) => aeAsIs(p, c + 1) ? null : chMarks(p.base, t));
      return '<div class="aerow" role="radiogroup" aria-label="' + Hx('SayChooseWhatThisPartSays', "Choose what this part says") + '">' + cell(one ? marks[0][0] : esc(p.base.trim()), i, 0) + marks.map((m, c) => m ? cell(m[1], i, c + 1) : '<span class="aecell asis"><i>' + Hx('SayAsItIsNow', "As it is now") + '</i></span>').join('') + '</div>'; }).join('');
    const head = '<div class="aerow aehead">' + names.map((nm, c) => { const col = s.cols[c - 1];
      return '<button type="button" class="aeall" data-aeall="' + key + ':' + c + '" title="' + (c ? Hx('SayTakeAllOfIt', "Take all of it") : Hx('SayKeepAllOfItsOwnWords', "Keep all of its own words")) + '"><b>' + esc(nm) + '</b>' + (col && col.cost !== undefined ? '<small class="dim">' + esc(cxCost(col.cost)) + '</small>' : '') + '</button>'; }).join('') + '</div>';
    const gone = aeGone(r, intent);
    return '<section class="aeintent" style="--aecols:' + names.length + '">' + (many ? '<h3>' + esc(intent.title) + ' ' + aeTag(intent.intent) + '</h3>' : '')
      + (ae.hand === intent.intent ? '<label class="vh" for="aehand">' + Hx('SayTheNewVersion', "The new {version}") + '</label><textarea class="field aetext" id="aehand" rows="12" maxlength="19000">' + esc(aeText(r, intent)) + '</textarea><p class="aeby">' + aeBtn('data-aehanded="' + key + '"', Hx('SayDone', "Done"), true) + '</p>'
        : head + rows + '<p class="aeby"><button type="button" class="linkish" data-aehand="' + key + '">' + icon('pen') + ' ' + Hx('SayWriteInItByHand', "Write in it by hand") + '</button>'
          + (intent.kept.length ? '<span class="dim">' + Hx('SayKeptAsTheyAre9cc5', "Kept as they are: {}", esc(intent.kept.join('  '))) + '</span>' : '') + '</p><p class="aegone err" data-aegone="' + key + '">' + aeGoneSays(gone) + '</p>') + '</section>';
  }
  const aeGoneSays = gone => gone.length ? Hx('SayItNoLongerSays6373', "It no longer says {}", esc(gone.join(', '))) : '';
  function aeShow() {
    const r = aeRound(), d = ae.data, intents = aeIntents(), changed = intents.filter(x => aeSheet(r, x).cols.length), many = intents.length > 1, failed = r.cols.filter(c => c.error);
    const rounds = ae.rounds.length > 1 ? '<div class="aerounds" role="group" aria-label="' + Hx('SayTheVersionsSoFar', "The {versions} so far") + '">' + ae.rounds.map((x, i) => '<button type="button" class="aeopt' + (i === ae.at ? ' on' : '') + '" data-aeround="' + i + '" aria-pressed="' + (i === ae.at) + '">' + (i + 1) + ' <span>' + esc(x.asked) + '</span></button>').join('') + '</div>' : '';
    return '<p class="say dim">' + aeTag(d.intents[0].intent) + ' ' + (d.offered && ae.at === 0 ? Hx('SayOffersThisVersionOfYourIntentPressTheWordsYo2bg1', "{} offers this {version} of your {intent}. Press the words you want to keep.", '<b>' + esc(d.offered.by.name) + '</b>') : Hx('SayPressTheWordsYouWantToKeepInEachPart0p5m', "Press the words you want to keep, in each part.")) + '</p>' + rounds
      + failed.map(c => '<p class="err small">' + esc(c.name ? c.name + ': ' + c.error : c.error) + '</p>').join('')
      + (changed.length ? changed.map(x => aeTable(r, x, many)).join('') : '<p class="say">' + Hx('SayItWouldLeaveEveryWordAsItIs8bgu', "It would leave every word as it is.") + '</p>')
      + (many && changed.length < intents.length ? '<p class="hint">' + (intents.length - changed.length === 1 ? Hx('SayOneIntentStaysAsItIs2sga', "One {intent} stays as it is.") : Hx('SayIntentsStayAsTheyAre59gf', "{} {intents} stay as they are.", n(intents.length - changed.length))) + '</p>' : '')
      + (ae.all && ae.all.cut && ae.inside ? '<p class="hint">' + Hx('SayItLeadsToMoreIntentsThanAreWrittenAgainAtOnc61js', "It leads to more {intents} than are written again at once: these are the first {}.", n(intents.length)) + '</p>' : '')
      + (d.connected ? '<div class="aemore"><label class="vh" for="aemore">' + Hx('SayWhatShouldChangeNow', "What should change now") + '</label><input class="field" id="aemore" maxlength="' + d.most.say + '" placeholder="' + Hx('SayGoOnFromThisVersionNowShorterBringBackTheSec3f05', "Go on from this {version}: \"now shorter\", \"bring back the second paragraph\"") + '" value="' + esc(ae.more) + '" autocomplete="off">' + aeBtn('data-aeon', Hx('SayWriteAgain', "Write again"), true, ae.busy) + '</div>' : '')
      + '<p class="hint aesays">' + (d.mine ? Hx('SaySavedEveryoneReadsTheNewVersionAtTheSameAddr79zi', "Saved, everyone reads the new {version} at the same address, {AI models} too, and the words it has now stay in {}.", '<b>' + esc(doName('versions')) + '</b>') + (many || d.offered ? '' : ' ' + Hx('SayPublishedAsAReplyTheIntentStaysAsItIs4rml', "Published as {a reply}, the {intent} stays as it is.")) : Hx('SayPublishedAsYourReplyTheIntentStaysAsItIsItsW1dt1', "Published as your {reply}, the {intent} stays as it is. Its writer can take your {version} in with one press.")) + '</p>'
      + aeFoot(aeBtn('data-aeback', Hx('SayBack', "Back"), true, ae.busy)
        + (ae.busy && ae.wait && ae.wait.done ? aeBtn('data-aenow', Hx('SayShowWhatIsThere', "Show what is there"), true) : '')
        + (many || d.offered ? '' : aeBtn('data-aepub', icon('reply') + ' ' + Hx('SayPublishAsAReply', "Publish as {a reply}"), d.mine, ae.busy || !changed.length))
        + (d.mine ? aeBtn('data-aesave', icon('check') + ' ' + (many ? Hx('SaySaveAsTheirNewVersions', "Save as their new {versions}") : Hx('SaySaveAsItsNewVersion', "Save as its new {version}")), false, ae.busy || !changed.length) : ''));
  }
  function aeDraw() {
    const r = aeRound(), d = dialog(aeTitle(), aeCover(), r && !ae.asking ? aeShow() : aeAsk(), {});
    d.classList.add('wide', 'aedlg'); d.classList.toggle('aefull', !!r && !ae.asking && !(ae.busy && !ae.rounds.length)); d.dataset.dirty = ae.rounds.length ? '1' : '';
    return d;
  }
  // The window opens on the intent, or on a version somebody offered of it (`offer`: the reply that offers it)
  async function aiEditOpen(tag, entry, offer) {
    Object.assign(ae, { tag, entry: entry || null, data: null, all: null, opt: 0, say: '', to: [''], inside: false, busy: '', said: '', rounds: [], at: -1, more: '', hand: '', asking: false, wait: null, turn: ae.turn + 1 });
    const d = dialog(aeTitle(), aeCover(), '<p class="say dim">' + Hx('SayReading8m1r', "Reading #{}…", esc(tag)) + '</p>' + dlgEnd(''), {}), turn = ae.turn;
    d.addEventListener('close', () => { d.classList.remove('wide', 'aedlg', 'aefull'); ae.data = null; ae.rounds = []; ae.turn++; }, { once: true });      // the next window opens at its own width
    const r = await post('/api/aiedit', offer ? { do: 'offer', intent: offer } : { do: 'open', intent: tag }).catch(e => ({ ok: false, error: e.message }));
    if (!d.open || ae.turn !== turn) return;
    if (!r || !r.ok) { const say = d.querySelector('.say'); if (say) say.textContent = (r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"); return; }
    ae.data = r; ae.to = [r.dflt ? r.dflt.handle : ''];
    if (r.offered) { ae.rounds = [{ asked: r.offered.by.name, cols: [{ name: r.offered.by.name, draft: r.offered.intent, texts: { [r.intents[0].intent]: r.offered.text }, first: true }], sheets: new Map() }]; ae.at = 0; }
    aeDraw();
    const first = d.querySelector('.aeopt:not([disabled]), .aecell, #aesay'); if (first) first.focus({ preventScroll: true });
  }
  const aeKeep = () => { const s = $('aesay'), m = $('aemore'), h = $('aehand'); if (s) ae.say = s.value; if (m) ae.more = m.value; document.querySelectorAll('.aedlg [data-aeto]').forEach(x => { ae.to[Number(x.dataset.aeto)] = x.value; }); if (h) aeHanded(ae.hand, h.value); };
  // words written by hand are a version of the member's own, a column like the others
  function aeHanded(tag, text) {
    const r = aeRound(), intent = r && aeIntents().find(x => x.intent === tag); if (!intent || text.trim() === aeText(r, intent)) return;
    const names = aeNames(r), from = aeFrom(r), col = r.cols.find(c => c.mine) || r.cols[r.cols.push({ name: Tx('SayYours', "Yours"), mine: true, texts: {} }) - 1];
    Object.assign(col, { from: [...new Set([...(col.from || []), ...from])], names: [...new Set([...(col.names || []), ...names])] }); col.texts[tag] = text.trim();
    r.sheets.delete(tag); const s = aeSheet(r, intent); s.picks = aeAll(s.parts, s.cols.indexOf(col) + 1);
  }
  // Each model is asked for itself: what one cannot do keeps no other waiting, and what is there can be shown before the last has written
  async function aeWrite(ask, asked, so) {
    const d = $('dlg'), turn = ++ae.turn, intents = aeIntents(), to = [...new Set(ae.to)], before = so ? aeRound() : null, cols = [];
    Object.assign(ae, { said: '', busy: to.length > 1 ? Tx('SayModelsAreWriting1ncg', "{} {models} are writing…", to.length) : Tx('SayWritingANewVersionOf01s5', "Writing a new {version} of #{}…", ae.tag), wait: { done: 0 } }); aeDraw();
    const nameOf = h => { if (!h) return ae.data.dflt ? ae.data.dflt.name : ''; for (const c of ae.data.choices) { if (c.app.handle.toLowerCase() === h.toLowerCase()) return c.app.name; const v = c.versions.find(x => String(x.handle).toLowerCase() === h.toLowerCase()); if (v) return v.name; } return h; };
    const all = Promise.all(to.map(async (t, i) => {
      const r = await post('/api/aiedit', { do: 'make', intent: ae.tag, to: t, inside: ae.inside && !!ae.all, ...ask, ...(so ? { so } : {}) }).catch(() => null);
      cols[i] = r && r.ok ? { name: (r.by && r.by.name) || nameOf(t), draft: r.draft, cost: r.cost, texts: Object.fromEntries(r.intents.map(x => [x.intent, x.text])) } : { name: nameOf(t), texts: {}, error: (r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again") };
      if (ae.turn === turn && !cols[i].error && to.length > 1) { ae.wait.done++; if (ae.wait.done < to.length) { ae.busy = Tx('SayOfModelsHaveWritten1ga9', "{} of {} {models} have written…", ae.wait.done, to.length); aeKeep(); aeDraw(); } }
    }));
    await Promise.race([all, new Promise(done => { ae.wait.now = done; })]);
    if (!d.open || ae.turn !== turn) return;
    const got = cols.filter(Boolean), good = got.filter(c => !c.error); ae.busy = ''; ae.wait = null;
    if (!good.length) { ae.turn++; ae.said = got.map(c => (got.length > 1 && c.name ? c.name + ': ' : '') + c.error).join(' · ') || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"); aeDraw(); return; }
    good[0].first = true; ae.turn++;
    const was = before ? [{ name: Tx('SaySoFar', "So far"), texts: Object.fromEntries(so.map(x => [x.intent, x.text])), from: aeFrom(before), names: aeNames(before) }] : [];
    ae.rounds.push({ asked, cols: [...was, ...got], sheets: new Map() }); Object.assign(ae, { at: ae.rounds.length - 1, asking: false, more: '', hand: '' });
    aeDraw(); d.scrollTop = 0; const c = d.querySelector('.aecell'); if (c) c.focus({ preventScroll: true });
  }
  document.addEventListener('change', async e => {
    if (e.target.id !== 'aein' || !ae.data) return;
    aeKeep(); ae.inside = e.target.checked;
    if (ae.inside && !ae.all) { const turn = ae.turn, r = await post('/api/aiedit', { do: 'inside', intent: ae.tag }).catch(() => null); if (ae.turn !== turn) return; if (r && r.ok) ae.all = r; else { ae.inside = false; ae.said = (r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"); aeDraw(); } }
  });
  document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.id === 'aemore') { e.preventDefault(); const b = document.querySelector('.aedlg [data-aeon]'); if (b) b.click(); } });
  document.addEventListener('click', async e => {
    const b = e.target.closest('#dlg.aedlg button'), d = $('dlg'); if (!b || !ae.data) return;
    const at = b.dataset, redraw = () => { ae.said = ''; aeDraw(); };
    if (at.aenow !== undefined) { if (ae.wait) ae.wait.now(); return; }
    if (at.aepick || at.aeall) {
      const [tag, p, c] = (at.aepick || at.aeall).split(':'), r = aeRound(), intent = aeIntents().find(x => x.intent === tag), s = aeSheet(r, intent);
      if (at.aepick) s.picks[Number(p)] = Number(c); else s.picks = aeAll(s.parts, Number(p));
      d.querySelectorAll('[data-aepick^="' + tag + ':"]').forEach(x => { const [, i, k] = x.dataset.aepick.split(':'); x.setAttribute('aria-checked', String(s.picks[Number(i)] === Number(k))); });
      const g = d.querySelector('[data-aegone="' + tag + '"]'); if (g) g.innerHTML = aeGoneSays(aeGone(r, intent)); return;
    }
    if (ae.busy) return;
    if (at.aeopt) { aeKeep(); const id = Number(at.aeopt); ae.opt = ae.opt === id ? 0 : id; redraw(); const x = d.querySelector('[data-aeopt="' + id + '"]'); if (x) x.focus(); return; }
    if (at.aetomore !== undefined) { aeKeep(); const has = c => ae.to.some(t => [c.app.handle, ...c.versions.map(v => v.handle)].some(h => String(h).toLowerCase() === t.toLowerCase())), next = ae.data.choices.find(c => !has(c)) || ae.data.choices[0]; ae.to.push(next ? next.app.handle : ''); return redraw(); }
    if (at.aetoless) { aeKeep(); ae.to.splice(Number(at.aetoless), 1); return redraw(); }
    if (at.aeback !== undefined) { aeKeep(); ae.asking = true; return redraw(); }
    if (at.aeforth !== undefined) { aeKeep(); ae.asking = false; return redraw(); }
    if (at.aeround) { aeKeep(); ae.at = Number(at.aeround); ae.hand = ''; return redraw(); }
    if (at.aehand) { ae.hand = at.aehand; redraw(); const t = $('aehand'); if (t) t.focus(); return; }
    if (at.aehanded) { aeKeep(); ae.hand = ''; return redraw(); }
    if (at.aego !== undefined) {
      aeKeep(); const o = ae.data.options.find(x => x.id === ae.opt);
      if (!o && ae.say.trim().length < 3) { ae.said = Tx('SayChooseWhatToDoWithTheIntentOrSayItInYourOwnW94dm', "Choose what to do with the {intent}, or say it in your own words"); return aeDraw(); }
      return aeWrite({ option: ae.opt || undefined, say: ae.say }, o ? o.name + (ae.say.trim() ? ', ' + ae.say.trim() : '') : ae.say.trim());
    }
    if (at.aeon !== undefined) {
      aeKeep(); if (ae.more.trim().length < 3) { const m = $('aemore'); if (m) m.focus(); return; }
      const r = aeRound(); ae.hand = ''; return aeWrite({ say: ae.more }, ae.more.trim(), aeIntents().map(x => ({ intent: x.intent, text: aeText(r, x) })));
    }
    if (at.aesave !== undefined || at.aepub !== undefined) {
      aeKeep(); const r = aeRound(), turn = ae.turn, intents = aeIntents().map(x => ({ intent: x.intent, version: x.version, text: aeText(r, x), was: x.words })).filter(x => x.text.trim() !== x.was.trim()), tag = ae.tag;
      ae.hand = ''; ae.said = '';
      if (!intents.length) { ae.said = Tx('SayEveryPartKeepsTheIntentsOwnWordsThereIsNothi0frm', "Every part keeps the {intent}'s own words: there is nothing new to save"); return aeDraw(); }
      if (at.aesave !== undefined) {
        ae.busy = Tx('SaySaving9f5e', "Saving…"); aeDraw();
        const x = await post('/api/aiedit', { do: 'save', intents: intents.map(({ was, ...k }) => k), from: aeFrom(r) }).catch(() => null);
        if (!d.open || ae.turn !== turn) return; ae.busy = '';
        if (!x || !x.ok) { ae.said = (x && x.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"); return aeDraw(); }
        d.dataset.dirty = ''; d.close(); toast(x.failed.length ? Tx('SaySavedNotSaved4wa8', "{} saved, {} not saved", x.saved.length, x.failed.length) : x.saved.length === 1 ? Tx('SayTheNewVersionIsSaved', "The new {version} is saved") : Tx('SayNewVersionsSaved3joy', "{} new {versions} saved", x.saved.length), '/' + (x.saved[0] || tag), '#' + (x.saved[0] || tag)); return render();
      }
      // the reply as any reply is written: its words, whose names link nothing the intent links already, the line that says what it is, and the intent it answers
      const had = new Set(aeRefs(intents[0].was).map(x => x.toLowerCase())), words = intents[0].text.replace(/(?<![A-Za-z0-9_@#\u2060])([@#])([A-Za-z0-9_]+)/g, (m, sign, name) => had.has(m.toLowerCase()) ? sign + '\u2060' + name : m);
      const line = '@' + ae.data.app + ' ' + [...ae.rounds.slice(0, ae.at + 1).map(x => x.asked), aeNames(r).join(' + ')].filter(Boolean).join(', ').replace(/[@#\s]+/g, ' ').slice(0, 160).trim();
      ae.busy = Tx('SayPublishingYourReply1n4i', "Publishing your {reply}…"); aeDraw();
      const x = await post('/api/intents', { text: words + '\n' + line + '\n' + replyMark('') + tag }).catch(() => null);
      if (!d.open || ae.turn !== turn) return; ae.busy = '';
      if (!x || !x.ok) { ae.said = (x && x.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"); return aeDraw(); }
      d.dataset.dirty = ''; d.close(); toast(Tx('SayPublishedAsYourReplyTo2k92', "Published as your {reply} to #{}", tag), '/' + x.hashtag, '#' + x.hashtag); render();
    }
  });
  // On a reply that offers a new version of an intent of the reader's: a press that opens it beside the intent
  const offerOf = p => !p.offers || !ME ? '' : '<div class="trn aeoffer">' + icon('feather') + '<span>' + (p.offers.taken ? Hx('SayYouTookWordsFromThisVersionInto8pm9', "You took words from this {version} into {}.", '<a class="u" href="/' + esc(p.offers.to) + '">#' + esc(p.offers.to) + '</a>') : Hx('SayANewVersionOfYourIntent4aoq', "A new {version} of your {intent} {}", '<a class="u" href="/' + esc(p.offers.to) + '">#' + esc(p.offers.to) + '</a>')) + '</span>'
    + (p.offers.taken ? '' : '<button type="button" class="btn line small" data-aeoffer="' + esc(p.hashtag) + '" data-to="' + esc(p.offers.to) + '">' + Hx('SaySeeWhatItChanges', "See what it changes") + '</button>') + '</div>';
  document.addEventListener('click', e => { const b = e.target.closest('[data-aeoffer]'); if (!b) return; e.preventDefault(); e.stopPropagation(); aiEditOpen(b.dataset.to, null, b.dataset.aeoffer); }, true);
