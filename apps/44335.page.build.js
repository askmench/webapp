  /* The tree builder, in the window of Tree Map: the tree as an outline with only the open path shown, one intent under another. Of each,
     what it asks, its parts in their order, and new ones: written a line each, pasted as a list, or the #hashtag of an intent that is
     there. Nothing is written until Publish, and then all of it at once (apps/44335.js). Until then the draft is kept while the page is
     open: it is this page's, and goes with it */
  let tbd = null, tbdHead = null; const tbdKept = new Map();      // { root, by: hashtag → as read, forms, most, more, draft: { made, changes, n }, path, typed: what stands in each add box, checks }; and the window's own title
  const tbdSame = (a, b) => (a || []).join(' ').toLowerCase() === (b || []).join(' ').toLowerCase();
  const tbdMade = id => String(id).charAt(0) === '*';
  const tbdId = x => tbdMade(x) ? x : String(x).toLowerCase();
  const tbdAt = id => tbdMade(id) ? tbd.draft.made[id] : tbd.by.get(tbdId(id));
  const tbdParts = id => tbdMade(id) ? tbd.draft.made[id].parts : (tbd.draft.changes[tbdId(id)] || tbdAt(id) || {}).parts || [];
  const tbdForm = id => tbdMade(id) ? tbd.draft.made[id].form : (tbd.draft.changes[tbdId(id)] || tbdAt(id) || {}).form || '';
  const tbdMay = id => tbdMade(id) || !!(tbdAt(id) || {}).may;
  const tbdTitle = id => { const p = tbdAt(id); return tbdMade(id) ? p.words.split('\n')[0].trim() || Tx('SayANewPart', "A new part") : !p || p.closed ? '#' + (p ? p.hashtag : id) : p.title || '#' + p.hashtag; };
  const tbdPicks = id => { const f = tbd.forms.find(x => x.handle === tbdForm(id)); return !!f && (f.asks === 'single' || f.asks === 'multi'); };
  // what it says beyond its title, without the lines that are listed under it: its parts and what it asks
  const tbdSays = id => { const p = tbdAt(id); if (tbdMade(id)) return p.words.split('\n').slice(1).join('\n').trim();
    const listed = new Set([...(p.parts || []).map(x => '#' + x), ...tbd.forms.map(f => '@' + f.handle)].map(x => x.toLowerCase()));
    return String(p.text || '').split('\n').filter(x => !listed.has(x.trim().toLowerCase())).join('\n').trim(); };

  const tbdDrafted = d => Object.keys(d.made).length + Object.keys(d.changes).length > 0;
  function tbdKeep() { if (tbdDrafted(tbd.draft)) tbdKept.set(tbd.root.toLowerCase(), tbd.draft); else tbdKept.delete(tbd.root.toLowerCase()); }
  window.addEventListener('beforeunload', e => { if (tbdKept.size) { e.preventDefault(); e.returnValue = ''; } });      // (leaving the page would lose what is drafted)
  // What was drafted here before, set on the tree as it is now: a change of an intent that changed since is set aside and said
  function tbdRead() {
    const kept = tbdKept.get(tbd.root.toLowerCase()) || null;
    const draft = { made: {}, changes: {}, n: (kept && kept.n) || 0 }, aside = [];
    for (const [id, c] of Object.entries((kept && kept.changes) || {})) {
      const p = tbd.by.get(id);
      if (p && p.may && tbdSame(c.was, p.parts) && c.wasForm === (p.form || '')) draft.changes[id] = c; else aside.push(p ? p.hashtag : id);
    }
    const reach = list => list.forEach(k => { if (tbdMade(k) && kept.made && kept.made[k] && !draft.made[k]) { draft.made[k] = kept.made[k]; reach(kept.made[k].parts); } });
    Object.values(draft.changes).forEach(c => reach(c.parts));
    return { draft, aside };
  }
  function tbdChange(id) {
    if (tbdMade(id)) return tbd.draft.made[id];
    const k = tbdId(id), p = tbd.by.get(k);
    return tbd.draft.changes[k] || (tbd.draft.changes[k] = { was: [...p.parts], wasForm: p.form || '', parts: [...p.parts], form: p.form || '' });
  }
  // A change that says what was there already is no change, and a new part nothing leads to any more is let go
  function tbdTidy() {
    for (const [k, c] of Object.entries(tbd.draft.changes)) if (tbdSame(c.parts, c.was) && c.form === c.wasForm) delete tbd.draft.changes[k];
    const met = new Set(), reach = list => list.forEach(x => { if (tbdMade(x) && !met.has(x) && tbd.draft.made[x]) { met.add(x); reach(tbd.draft.made[x].parts); } });
    Object.values(tbd.draft.changes).forEach(c => reach(c.parts));
    for (const k of Object.keys(tbd.draft.made)) if (!met.has(k)) delete tbd.draft.made[k];
    tbdKeep();
  }
  // Lines written or pasted, each a new part, or an intent that is there by its #hashtag
  function tbdAdd(id, text) {
    const lines = String(text || '').split('\n').map(x => x.replace(/^\s*(?:[-•*·]|\d{1,3}[.)])\s+/, '').trim()).filter(Boolean);
    if (!lines.length) return false;
    const c = tbdChange(id);
    for (const line of lines) {
      const there = /^#([A-Za-z0-9]{1,55})$/.exec(line);
      if (there) { if (!c.parts.some(x => tbdId(x) === there[1].toLowerCase())) c.parts.push((tbd.by.get(there[1].toLowerCase()) || { hashtag: there[1] }).hashtag); continue; }
      const key = '*' + (++tbd.draft.n);
      tbd.draft.made[key] = { words: line, form: '', parts: [] };
      c.parts.push(key);
    }
    tbdTidy();
    return true;
  }

  // `back`: where the builder was before the composer was opened over an intent, to open there again
  async function treeBuild(tag, back) {
    const d = dialog(tbdHead ? tbdHead.name : W('TreeMap'), coverIcon(tbdHead ? tbdHead.cover : '', 'circle'), '<div data-tb><p class="say dim">' + Hx('SayReadingTheTree0b5u', "Reading the tree…") + '</p></div>' + dlgEnd(''), {});
    d.classList.add('wide'); d.dataset.tb = tag;
    let t = null; try { t = await get('/api/treemap/build?intent=' + encodeURIComponent(tag)); } catch (e) { t = { ok: false, error: e.message }; }
    const box = d.open && d.dataset.tb === tag && d.querySelector('[data-tb]'); if (!box) return;
    if (!t || !t.intents) { box.innerHTML = '<p class="say">' + esc((t && t.error) || Tx('SayNoLongerExists83fo', "#{} no longer exists.", tag)) + '</p>'; return; }
    tbd = { root: t.root, by: new Map(t.intents.map(p => [p.hashtag.toLowerCase(), p])), forms: t.forms, most: t.most, more: t.more, path: [t.root.toLowerCase()], typed: {}, checks: null };
    const { draft, aside } = tbdRead(); tbd.draft = draft; tbd.aside = aside;
    if (back && back.path[0] === tbd.path[0]) { tbd.path = back.path.filter(id => tbdAt(id)); tbd.typed = back.typed; }
    tbdKeep(); tbdDraw();
  }

  const tbdChanges = () => { const c = Object.keys(tbd.draft.changes).length, m = Object.keys(tbd.draft.made).length;
    return !c && !m ? Hx('SayNothingIsDraftedOpenAPartToChangeItOrAddOne0v41', "Nothing is drafted. Open a part to change it, or add one.") : Hx('SayNotPublishedYetChangedNewKeptWhileThisPageIs8r3a', "Not published yet. {} changed, {} new. Kept while this page is open.", '' + n(c), '' + n(m)); };
  function tbdDraw(focus) {
    const box = $('dlg') && $('dlg').querySelector('[data-tb]'); if (!box || !tbd) return;
    const drafted = Object.keys(tbd.draft.changes).length > 0;
    box.innerHTML = '<p class="say" data-tb-status>' + tbdChanges() + '</p>'
      + (tbd.aside && tbd.aside.length ? '<p class="say">' + Hx('SaySetAsideSinceTheyChanged38cz', "Set aside, since they changed: {}", tbd.aside.map(x => '#' + esc(x)).join(', ')) + '</p>' : '')
      + (tbd.more ? '<p class="say">' + Hx('SayTheTreeGoesOnPastWhatIsReadHereWhatIsPastItI51jx', "The tree goes on past what is read here. What is past it is changed by its own Edit.") + '</p>' : '')
      + '<p class="treebtns tbdbtns"><button type="button" class="btn line small" data-tb-back>' + Hx('SayBackToTheTree', "Back to the tree") + '</button>'
      + '<button type="button" class="btn line small" data-tb-check>' + Hx('SayCheck', "Check") + '</button>'
      + '<button type="button" class="btn line small" data-tb-drop' + (drafted ? '' : ' disabled') + '>' + Hx('SayDiscardDraft', "Discard {draft}") + '</button>'
      + '<button type="button" class="btn small" data-tb-publish' + (drafted ? '' : ' disabled') + '>' + Hx('SayPublish', "Publish") + '</button></p>'
      + tbdChecked()
      + '<ul class="tbd">' + tbdItem(tbd.path[0], 0, null, 0, 1) + '</ul>';
    const to = focus && box.querySelector(focus); if (to) to.focus();
  }
  function tbdItem(id, depth, parent, i, of) {
    const made = tbdMade(id), p = tbdAt(id), key = tbdId(id), open = tbd.path[depth] === key;
    const fo = p && !p.closed ? tbd.forms.find(x => x.handle === tbdForm(id)) : null, moves = parent !== null && tbdMay(parent);
    const row = '<div class="tbdrow"><button type="button" class="tbdopen" data-tb-open="' + esc(key) + '" data-tb-depth="' + depth + '" aria-expanded="' + open + '">'
      + icon(open ? 'chevron-down' : 'chevron-right') + (p && p.closed ? ' ' + icon('lock') : '') + (fo ? ' <span class="tbdform" title="' + esc(fo.name) + '">' + coverIcon(fo.cover, 'circle') + '</span>' : '')
      + ' <b>' + esc(p ? tbdTitle(id) : '#' + id) + '</b> <span class="dim">' + (made ? Hx('SayNew5y6m', "new") : p ? '#' + esc(p.hashtag) : Hx('SayAdded9xsm', "added"))
      + (p && p.got ? ' · ' + Hx('SayGotHere19c3', "{} got here", '' + n(p.got)) : '') + (tbd.draft.changes[key] ? ' · ' + Hx('SayChanged31lo', "changed") : '') + '</span></button>'
      + (moves ? '<span class="tbdmove">' + (i > 0 ? '<button type="button" class="tbdb" data-tb-up="' + i + '" data-tb-of="' + esc(parent) + '" aria-label="' + Hx('SayMoveUp', "Move up") + '" title="' + Hx('SayMoveUp', "Move up") + '">' + icon('chevron-up') + '</button>' : '')
        + (i < of - 1 ? '<button type="button" class="tbdb" data-tb-down="' + i + '" data-tb-of="' + esc(parent) + '" aria-label="' + Hx('SayMoveDown', "Move down") + '" title="' + Hx('SayMoveDown', "Move down") + '">' + icon('chevron-down') + '</button>' : '')
        + '<button type="button" class="tbdb" data-tb-out="' + i + '" data-tb-of="' + esc(parent) + '" aria-label="' + Hx('SayTakeOutOfTheList', "Take out of the list") + '" title="' + Hx('SayTakeOutOfTheList', "Take out of the list") + '">' + icon('times') + '</button></span>' : '')
      + '</div>';
    return '<li>' + row + (open ? tbdBody(id, depth) : '') + '</li>';
  }
  function tbdBody(id, depth) {
    const made = tbdMade(id), p = tbdAt(id), key = tbdId(id);
    if (!p) return '<div class="tbdbody"><p class="dim">' + Hx('SayItsWordsAreShownOnceItIsPublishedWithThisTre7nme', "Its words are shown once it is published with this tree.") + '</p></div>';
    if (p.closed) return '<div class="tbdbody"><p class="dim">' + Hx('SayThatIntentIsNotOpenToYou', "That {intent} is not open to you") + '</p></div>';
    const may = tbdMay(id), form = tbdForm(id), parts = tbdParts(id);
    const words = made ? '<textarea class="field" data-tb-words="' + esc(key) + '" rows="3" aria-label="' + Hx('SayItsWords', "Its words") + '">' + esc(p.words) + '</textarea>'
      : (tbdSays(id) ? '<div class="text">' + rich(tbdSays(id), p.known).html + '</div>' : '') + (may ? '<p><button type="button" class="btn line small" data-tb-edit="' + esc(p.hashtag) + '">' + Hx('SayEditItsWords', "Edit its words") + '</button></p>' : '');
    const asks = !may ? '' : '<label class="fl tbdask"><span>' + Hx('SayWhatItAsks', "What it asks") + '</span><select class="field" data-tb-form="' + esc(key) + '"><option value="">' + Hx('SayNothingItIsOnlyRead9clp', "Nothing, it is only read") + '</option>'
      + tbd.forms.map(f => '<option value="' + esc(f.handle) + '"' + (f.handle === form ? ' selected' : '') + '>' + esc(f.name) + '</option>').join('') + '</select></label>';
    const others = (p.others || []).length ? '<p class="dim">' + Hx('SayAlsoPointsToNamedInASentence826v', "Also {points} to {}, named in a sentence", p.others.map(h => '<a href="/' + esc(h) + '" data-tree-go>#' + esc(h) + '</a>').join(', ')) + '</p>' : '';
    const seen = tbd.path.slice(0, depth + 1);
    const list = parts.length ? '<ul class="tbd">' + parts.map((x, i) => seen.includes(tbdId(x))
      ? '<li><p class="dim tbdagain">' + icon('redo') + ' #' + esc(x) + ' ' + Hx('SayIsAboveOnThisPath0tzl', "is above, on this path") + '</p></li>' : tbdItem(x, depth + 1, key, i, parts.length)).join('') + '</ul>' : '';
    const add = !may ? '' : '<div class="tbdadd"><textarea class="field" data-tb-add="' + esc(key) + '" rows="2" aria-label="' + Hx('SayAddParts', "Add parts") + '" placeholder="' + Hx('SayAddALineForEachNewPartOrTheHashtagOfOneThatI995q', "Add: a line for each new part, or the #hashtag of one that is there") + '">' + esc(tbd.typed[key] || '') + '</textarea>'
      + '<div class="tbdsug" data-tb-sug></div><button type="button" class="btn line small" data-tb-addgo="' + esc(key) + '">' + icon('plus') + ' ' + Hx('SayAdd', "Add") + '</button></div>';
    return '<div class="tbdbody' + (depth > 3 ? ' flat' : '') + '">' + words + asks + others + list + add + '</div>';
  }

  // What would trip whoever walks it: each with the path to where it is
  function tbdCheck() {
    const found = [], met = new Set();
    const walk = (id, path, parent) => {
      const k = tbdId(id), p = tbdAt(id);
      if (met.has(k) || !p || p.closed) return;
      met.add(k);
      const at = [...path, k], parts = tbdParts(id), others = tbdMade(id) ? [] : p.others || [], say = what => found.push({ path: at, title: tbdTitle(id), what });
      if (tbdMade(id) ? !p.words.trim() : p.blank) say(Tx('SayItHasNoWords6xn3', "It has no words."));
      if (tbdPicks(id) && !parts.length && !others.length) say(Tx('SayItAsksToPickAndThereIsNothingToPickFrom48pi', "It asks to pick, and there is nothing to pick from."));
      if (tbdPicks(id) && parts.length > tbd.most) say(Tx('SayChoicesOnOnePageAReaderPicksBetterFromOrFewe3llx', "{} choices on one page. A reader picks better from {} or fewer.", n(parts.length), n(tbd.most)));
      const titles = parts.map(x => tbdAt(x) ? tbdTitle(x).toLowerCase() : tbdId(x));
      if (new Set(titles).size < titles.length) say(Tx('SayTwoOfItsPartsSayTheSame8sjx', "Two of its parts say the same."));
      if (parent && tbdPicks(parent) && !tbdForm(id) && parts.length + others.length === 1 && !tbdSays(id)) say(Tx('SayItOnlySaysTheChoiceAgainBeforeTheNextOneAPag0p6x', "It only says the choice again before the next one: a page with nothing new."));
      if (!tbdMade(id) && p.limited && parent && !tbdMade(parent) && !tbdAt(parent).limited) say(Tx('SayNotEverybodyWhoReadsTheOneAboveItCanOpenIt41up', "Not everybody who reads the one above it can open it."));
      parts.forEach(x => walk(x, at, id));
    };
    walk(tbd.path[0], [], null);
    return found;
  }
  const tbdChecked = () => !tbd.checks ? '' : !tbd.checks.length ? '<p class="say">' + icon('check') + ' ' + Hx('SayNothingHereWouldTripAReader6nf9', "Nothing here would trip a reader.") + '</p>'
    : '<ul class="tbdchecks">' + tbd.checks.map((c, i) => '<li><button type="button" class="linkbtn" data-tb-go="' + i + '">' + esc(c.title) + '</button> <span class="dim">' + esc(c.what) + '</span></li>').join('') + '</ul>';

  async function tbdPublish(btn) {
    const d = tbd.draft, ref = x => tbdMade(x) ? { new: x } : x, made = {};
    for (const [k, v] of Object.entries(d.made)) made[k] = { words: v.words, form: v.form, parts: v.parts.map(ref) };
    const changes = Object.entries(d.changes).map(([k, c]) => ({ hashtag: tbd.by.get(k).hashtag, v: tbd.by.get(k).v, was: c.was, parts: c.parts.map(ref), form: c.form }));
    const out = Object.values(d.changes).reduce((s, c) => s + c.was.filter(x => !c.parts.some(y => tbdId(y) === tbdId(x))).length, 0), m = Object.keys(made).length;
    if (Object.values(made).some(x => !x.words.trim())) return toast(Tx('SayEveryNewPartNeedsItsWords', "Every new part needs its words"));
    // who will read what is new, said before it is written: as with a reply, a part is read by whoever reads what it stands under
    let open = 0;
    const count = list => list.forEach(x => { if (tbdMade(x) && d.made[x]) { open++; count(d.made[x].parts); } });
    for (const [k, c] of Object.entries(d.changes)) if (!tbd.by.get(k).limited) count(c.parts);
    const who = !m ? '' : ' ' + (open === m ? Tx('SayEveryoneCanReadWhatIsNew6poh', "Everyone can read what is new.") : open ? Tx('SayEveryoneCanReadOfTheNewOnes7b8q', "Everyone can read {} of the new ones.", n(open)) : Tx('SayWhatIsNewIsReadByWhoeverReadsTheOneItStandsU8njc', "What is new is read by whoever reads the one it stands under."));
    if (!(await sure(Tx('SayPublishThisDraft6iul', "Publish this {draft}?"), Tx('SayPublish', "Publish"), Tx('SayChangedAndNewWrittenAtOnce5obh', "{} changed and {} new, written at once.", n(changes.length), n(m)) + who + (out ? ' ' + Tx('SayTakenOutOfAListAndStillOnMench3xyo', "Taken out of a list, and still on {Mench}: {}.", n(out)) : ''), true))) return;
    btn.disabled = true;
    let r = null; try { r = await post('/api/treemap/publish', { root: tbd.root, changes, made }); } catch (e) { r = { ok: false, error: e.message }; }
    if (!r || !r.ok) { btn.disabled = false; const err = $('dlg') && $('dlg').querySelector('.err'); if (err) { err.textContent = (r && r.error) || Tx('SayTheServerDidNotAnswer', "The server did not answer"); err.hidden = false; err.scrollIntoView({ block: 'nearest' }); } return; }
    tbdKept.delete(tbd.root.toLowerCase());
    toast(Tx('SayPublished', "Published"), '/' + tbd.root, Tx('SayOpen', "Open"));
    treeBuild(tbd.root);
  }

  const tbdOn = () => { const d = $('dlg'); return d && tbd && d.dataset.tb !== undefined && d.querySelector('[data-tb]') ? d : null; };
  const tbdClean = () => { const d = $('dlg'); if (d) d.dataset.dirty = ''; };      // the draft is kept here: closing loses nothing, so nothing is asked
  document.addEventListener('click', async e => {
    const start = e.target.closest('[data-tree-build]');
    if (start) { e.preventDefault(); return treeBuild(start.dataset.treeBuild); }
    if (!tbdOn()) return;
    const at = sel => e.target.closest(sel);
    let b;
    if ((b = at('[data-tb-open]'))) {
      const depth = Number(b.dataset.tbDepth), id = b.dataset.tbOpen;
      if (depth === 0) return;
      const was = tbd.path[depth] === id; tbd.path = tbd.path.slice(0, depth); if (!was) tbd.path.push(id);
      return tbdDraw('[data-tb-open="' + CSS.escape(id) + '"]');
    }
    if ((b = at('[data-tb-up]') || at('[data-tb-down]'))) {
      const i = Number(b.dataset.tbUp !== undefined ? b.dataset.tbUp : b.dataset.tbDown), j = b.dataset.tbUp !== undefined ? i - 1 : i + 1, c = tbdChange(b.dataset.tbOf);
      [c.parts[i], c.parts[j]] = [c.parts[j], c.parts[i]]; const moved = tbdId(c.parts[j]); tbdTidy(); tbd.checks = null;
      return tbdDraw('[data-tb-open="' + CSS.escape(moved) + '"]');
    }
    if ((b = at('[data-tb-out]'))) { const c = tbdChange(b.dataset.tbOf); c.parts.splice(Number(b.dataset.tbOut), 1); tbdTidy(); tbd.checks = null; return tbdDraw(); }
    if ((b = at('[data-tb-addgo]'))) {
      const id = b.dataset.tbAddgo, ta = $('dlg').querySelector('[data-tb-add="' + CSS.escape(id) + '"]');
      if (ta && tbdAdd(id, ta.value)) { delete tbd.typed[id]; tbd.checks = null; tbdDraw('[data-tb-add="' + CSS.escape(id) + '"]'); }
      return;
    }
    if ((b = at('[data-tb-pick]'))) {
      const ta = b.closest('.tbdadd').querySelector('textarea'), rows = ta.value.split('\n'); rows[rows.length - 1] = '#' + b.dataset.tbPick;
      ta.value = rows.join('\n') + '\n'; tbd.typed[ta.dataset.tbAdd] = ta.value; b.parentNode.innerHTML = ''; return ta.focus();
    }
    if (at('[data-tb-back]')) { delete $('dlg').dataset.tb; return treeMap(tbd.root, { name: W('TreeMap'), cover: '' }); }
    if (at('[data-tb-check]')) { tbd.checks = tbdCheck(); return tbdDraw('[data-tb-check]'); }
    if ((b = at('[data-tb-go]'))) { tbd.path = tbd.checks[Number(b.dataset.tbGo)].path.slice(); const k = tbd.path[tbd.path.length - 1]; return tbdDraw('[data-tb-open="' + CSS.escape(k) + '"]'); }
    if (at('[data-tb-drop]')) {
      if (await sure(Tx('SayDiscardTheDraft2icc', "Discard the {draft}?"), Tx('SayDiscard', "Discard"), Tx('SayWhatWasDraftedAndNotPublishedIsGone7x7v', "What was drafted and not published is gone."))) { tbd.draft = { made: {}, changes: {}, n: 0 }; tbd.checks = null; tbdKeep(); tbdDraw(); }
      return;
    }
    if ((b = at('[data-tb-publish]'))) return tbdPublish(b);
    // Its words are changed where any intent's are: this window closes first, one at a time, and opens again where it was after
    if ((b = at('[data-tb-edit]'))) {
      const root = tbd.root, back = { path: tbd.path.slice(), typed: { ...tbd.typed } };
      tbdKeep(); $('dlg').close();
      await composer({ edit: b.dataset.tbEdit });
      const w = $('wr');
      if (w && w.open) w.addEventListener('close', () => treeBuild(root, back), { once: true }); else treeBuild(root, back);
      return;
    }
    // a reference in an intent's words leads where it leads anywhere, and the window is left
    if ((b = at('[data-tb] a[href^="/"]')) && !e.metaKey && !e.ctrlKey && !e.shiftKey && !b.target) { e.preventDefault(); $('dlg').close(); go(b.getAttribute('href')); }
  });
  let tbdSeq = 0;
  document.addEventListener('input', e => {
    if (!tbdOn()) return;
    const words = e.target.closest('[data-tb-words]'), add = e.target.closest('[data-tb-add]');
    if (words) { tbd.draft.made[words.dataset.tbWords].words = words.value; tbdKeep(); tbd.checks = null; const s = $('dlg').querySelector('[data-tb-status]'); if (s) s.innerHTML = tbdChanges(); return tbdClean(); }
    if (!add) return;
    tbd.typed[add.dataset.tbAdd] = add.value; tbdClean();
    const last = add.value.split('\n').pop().trim(), sug = add.parentNode.querySelector('[data-tb-sug]'), mine = ++tbdSeq;
    if (!/^#[A-Za-z0-9]{2,}$/.test(last)) { if (sug) sug.innerHTML = ''; return; }
    setTimeout(async () => {
      if (mine !== tbdSeq) return;
      let items = []; try { items = await get('/api/suggest?sign=%23&q=' + encodeURIComponent(last.slice(1))) || []; } catch (x) { /* no suggestions this time */ }
      if (mine === tbdSeq && sug.isConnected) sug.innerHTML = items.slice(0, 6).map(x => '<button type="button" class="tbdpick" data-tb-pick="' + esc(x.name) + '"><b>#' + esc(x.name) + '</b> <span class="dim">' + esc(x.title || '') + '</span></button>').join('');
    }, 160);
  });
  document.addEventListener('change', e => {
    const sel = tbdOn() && e.target.closest('[data-tb-form]'); if (!sel) return;
    const id = sel.dataset.tbForm; tbdChange(id).form = sel.value; tbdTidy(); tbd.checks = null; tbdClean(); tbdDraw('[data-tb-form="' + CSS.escape(id) + '"]');
  });
