  // https://mench.com/@31912 Entity Editor
  /* ---------- related: what takes its name from an entity, in the window that renames it ----------
     New comes from Intent, so whoever is about to rename Intent sees New there, and once a new name is typed, New in its
     new words, with every description, setting and intent that says it. Each is ticked, and may be unticked. All of them are saved with
     the entity, or none is (apps/31912.related.js, on the server). The texts of the site need no line here: they say a term by its entity. */
  const rel = { id: 0, had: null, plan: null, at: '', off: new Set(), on: new Set(), turn: 0, wait: 0, auto: '' };
  const relWin = () => { const f = document.querySelector('#dlg form[data-save="entity"]'); return f && Number(f.dataset.id) === rel.id ? f : null; };
  const relBox = r => '<fieldset class="relbox" data-rel>' + relBody(r) + '</fieldset>';
  // the parts of the list, each with how many lines it holds: what it is called, and whether it is open from the start
  const REL_SAY = { names: k => k === 1 ? Hx('Say1NameComesFromThisOne43vp', "1 name comes from this one") : Hx('SayNamesComeFromThisOne5nr7', "{} names come from this one", n(k)), about: k => k === 1 ? Hx('Say1DescriptionSaysIt5emf', "1 description says it") : Hx('SayDescriptionsSayIt87de', "{} descriptions say it", n(k)),
    links: k => k === 1 ? Hx('Say1SettingOrHintSaysIt5mtv', "1 setting or hint says it") : Hx('SaySettingsAndHintsSayIt5vpt', "{} settings and hints say it", n(k)), intents: k => k === 1 ? Hx('Say1IntentSaysIt5lg5', "1 {intent} says it") : Hx('SayIntentsSayIt447p', "{} {intents} say it", n(k)),
    maybe: k => k === 1 ? Hx('Say1MoreHasTheWordAndMayMeanSomethingElseByIt6zns', "1 more has the word, and may mean something else by it") : Hx('SayMoreHaveTheWordAndMayMeanSomethingElseByIt366i', "{} more have the word, and may mean something else by it", n(k)) };
  const relTexts = k => !k ? '' : '<p class="hint">' + (k === 1 ? Hx('Say1TextOfTheSiteSaysItByReferenceAndFollowsByI0ahr', "1 text of the {site} says it by reference, and follows by itself.") : Hx('SayTextsOfTheSiteSayItByReferenceAndFollowByThe3gmp', "{} texts of the {site} say it by reference, and follow by themselves.", n(k))) + '</p>';
  const relNames = l => '<p class="relnames">' + l.map(x => '<a href="/@' + esc(x.handle) + '" target="_blank" rel="noopener">' + esc(x.name) + '</a>').join('') + '</p>';
  const relTicked = r => r.sure ? !rel.off.has(r.key) : rel.on.has(r.key);
  const relLine = r => { const at = r.hashtag ? '#' + r.hashtag : '@' + r.handle, to = r.to || {}, tag = to.handle && to.handle !== r.handle ? '@' + to.handle : to.hashtag ? '#' + to.hashtag : '';
    return '<li><label><input type="checkbox" data-relkey="' + esc(r.key) + '"' + (relTicked(r) ? ' checked' : '') + '><span class="relw">'
      + (to.name ? '<b>' + esc(to.name) + '</b><small>' + esc(r.name) + (tag ? ' · ' + esc(at) + ' → ' + esc(tag) : '') + '</small>'
        : '<b>' + esc(r.name) + '</b><small>' + esc(r.say[0]) + '<del>' + esc(r.say[1]) + '</del> <ins>' + esc(r.say[2]) + '</ins>' + esc(r.say[3]) + (r.n > 1 ? ' ' + Hx('SayInPlaces36wk', "(in {} places)", n(r.n)) : '') + (tag ? ' · ' + esc(tag) : '') + '</small>') + '</span></label>'
      + '<a class="relat" href="/' + (r.hashtag ? '' : '@') + esc(r.hashtag || r.handle) + '" target="_blank" rel="noopener" title="' + esc(at) + '" aria-label="' + esc(at) + '">' + icon('arrow-up-right-from-square') + '</a></li>'; };
  function relBody(r) {
    if (r.reading) return '<p class="hint" role="status">' + icon('spinner') + ' ' + Hx('SayLookingForWhatSaysIt4gsq', "Looking for what says it…") + '</p>';
    if (!r.groups) return (r.names.length ? '<details' + (r.names.length < 13 ? ' open' : '') + '><summary>' + REL_SAY.names(r.names.length) + '</summary>' + relNames(r.names) + '</details>' : '') + relTexts(r.texts)
      + (r.names.length ? '<p class="hint">' + Hx('SayTypeAnotherNameAndEachOfThemShowsHereInTheNe3mi9', "Type another name, and each of them shows here in the new words.") + '</p>' : '');
    return '<p class="relhead">' + Hx('SayWhatChangesWithIt', "What changes with it") + '</p>' + relTexts(r.texts) + r.groups.map(g => { const on = g.rows.filter(relTicked).length;
      return '<details data-relgroup="' + g.is + '"' + (g.is === 'names' || r.groups.length === 1 ? ' open' : '') + '><summary><input type="checkbox" data-relall="' + g.is + '" aria-label="' + Hx('SayAllOfThese', "All of these") + '"' + (on === g.rows.length ? ' checked' : '') + '><span>' + REL_SAY[g.is](g.rows.length) + '</span></summary><ul class="rellist">' + g.rows.map(relLine).join('') + '</ul></details>'; }).join('')
      + ((r.others || []).length ? '<details><summary><span>' + (r.others.length === 1 ? Hx('Say1MoreIsNamedAfterItAndDoesNotHoldItsWordsCha1009', "1 more is named after it and does not hold its words: change it by hand") : Hx('SayMoreAreNamedAfterItAndDoNotHoldItsWordsChang16yz', "{} more are named after it and do not hold its words: change them by hand", n(r.others.length))) + '</span></summary>' + relNames(r.others) + '</details>' : '');
  }
  const relDraw = r => { const f = relWin(), box = f && f.querySelector('[data-rel]'); if (!box) return; const open = new Map([...box.querySelectorAll('details[data-relgroup]')].map(d => [d.dataset.relgroup, d.open])); box.innerHTML = relBody(r);
    for (const d of box.querySelectorAll('details[data-relgroup]')) { if (open.has(d.dataset.relgroup)) d.open = open.get(d.dataset.relgroup); relAll(d); } };
  const relAll = d => { const all = d.querySelector('[data-relall]'), of = [...d.querySelectorAll('[data-relkey]')], on = of.filter(x => x.checked).length; all.checked = on === of.length; all.indeterminate = on > 0 && on < of.length; };
  const relTyped = f => ({ name: f.elements.name.value.trim(), handle: f.elements.handle.value.trim().replace(/^@/, '') });
  // the window was opened on an entity: what it holds of this is drawn under its name
  function relStart(win, u, had) { clearTimeout(rel.wait); Object.assign(rel, { id: had ? Number(u.id) : 0, had, plan: null, at: '', was: { name: u.name, handle: u.handle }, auto: '', turn: rel.turn + 1 }); rel.off.clear(); rel.on.clear();
    if (had) win.querySelectorAll('details[data-relgroup]').forEach(relAll); }
  async function relRead(f) {
    const to = relTyped(f), key = to.name + '\n' + to.handle, turn = ++rel.turn;
    if (!to.name || to.name === rel.was.name) { rel.plan = null; rel.at = key; return relDraw(rel.had); }
    relDraw({ reading: true });
    const got = await get('/api/manage/entity/' + rel.id + '/related?name=' + encodeURIComponent(to.name) + '&handle=' + encodeURIComponent(to.handle)).catch(() => null);
    if (turn !== rel.turn || !relWin()) return;
    rel.plan = got; rel.at = key; relDraw(got || rel.had);
  }
  document.addEventListener('input', e => {
    const f = rel.id && e.target.closest && e.target.closest('#dlg form[data-save="entity"]'); if (!f || f !== relWin() || (e.target !== f.elements.name && e.target !== f.elements.handle)) return;
    // a handle that was made of the name goes on being so, until somebody types one
    const made = s => s.replace(/[^A-Za-z0-9 ]/g, '').split(' ').filter(Boolean).map(w => w[0].toUpperCase() + w.slice(1)).join('').slice(0, 55), h = f.elements.handle;
    if (e.target === h) rel.auto = null;
    else if (rel.auto !== null && made(rel.was.name).toLowerCase() === rel.was.handle.toLowerCase()) { rel.auto = made(e.target.value) || rel.was.handle; if (h.value !== rel.auto) { h.value = rel.auto; const keep = rel.auto; h.dispatchEvent(new Event('input', { bubbles: true })); rel.auto = keep; } }
    clearTimeout(rel.wait); rel.wait = setTimeout(() => relRead(f), 350);
  });
  document.addEventListener('change', e => { const one = e.target.dataset && e.target.dataset.relkey, all = e.target.dataset && e.target.dataset.relall; if ((!one && !all) || !rel.plan) return;
    const rows = new Map(rel.plan.groups.flatMap(g => g.rows).map(r => [r.key, r])), set = (r, on) => { if (r.sure) { if (on) rel.off.delete(r.key); else rel.off.add(r.key); } else if (on) rel.on.add(r.key); else rel.on.delete(r.key); };
    const d = e.target.closest('details'); if (all) for (const x of d.querySelectorAll('[data-relkey]')) { x.checked = e.target.checked; set(rows.get(x.dataset.relkey), x.checked); } else set(rows.get(one), e.target.checked);
    relAll(d); });
  document.addEventListener('click', e => { if (e.target.matches && e.target.matches('[data-relall]')) e.stopPropagation(); }, true);
  // What is ticked, for the save. Saved before the list for this name was drawn, it is drawn first: nothing is changed that was not shown
  async function relPicked(f) {
    if (!rel.id || f !== relWin()) return [];
    const to = relTyped(f); clearTimeout(rel.wait);
    if (to.name === rel.was.name) return [];
    if (rel.at !== to.name + '\n' + to.handle) { await relRead(f); if (rel.plan && rel.plan.groups && rel.plan.groups.length) return null; }
    return ((rel.plan || {}).groups || []).flatMap(g => g.rows).filter(relTicked).map(r => r.key);
  }
