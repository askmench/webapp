  /* Merge (Shervin, 14 December 2026, 6:27 pm): from a user's dropdown, into another user that is typed in. Picking it shows
     both, what moves and what is taken back, and which of the two names, handles, pictures and descriptions the merged user
     keeps; Merge writes it (merge.js) and opens the merged user. */
  const mgCard = (u, said) => '<div class="mgcard">' + avatar({ handle: u.handle, name: u.name, cover: u.cover }) + '<div class="mgwho"><b>' + esc(u.name || u.handle) + '</b><span class="dim">@' + esc(u.handle) + '</span>'
    + (said ? '<span class="dim small">' + said + '</span>' : '') + '</div></div>';
  const mgCounts = u => Hx('SayLinksPosts5gs3', "{} links, {} posts", n(u.links), n(u.posts));
  async function mergeOpen(handle, entry) {
    const title = entry.name || Tx('SayMerge', "Merge"), cover = coverIcon(entry.cover, LACKS.mergeUsers);
    let d = dialog(title, cover, '<p class="say dim">' + Hx('SayReading1ix8', "Reading @{}…", esc(handle)) + '</p>' + dlgEnd(''), {});
    let r = null, why = '';
    try { r = await get('/api/manage/merge?from=' + encodeURIComponent(handle)); } catch (e) { why = e.message; }
    if (!d.open) return;
    if (!r || !r.ok) { const say = d.querySelector('.say'); if (say) say.textContent = (r && r.error) || why || Tx('SayNoLongerExists75oh', "@{} no longer exists", handle); return; }
    const a = r.from;
    d = dialog(title, cover,
      mgCard(a, mgCounts(a))
      + '<p class="say dim">' + Hx('SayTypeTheUserToMergeIntoEverythingHasMovesToTh0b26', "Type the user to merge @{} into. Everything @{} has moves to that user, which keeps the details you choose, and @{} ends: its handle leads there from then on.", esc(a.handle), esc(a.handle), esc(a.handle)) + '</p>'
      + '<div class="fl"><label for="mginto">' + Hx('SayMergeInto', "Merge into") + '</label><input class="field" id="mginto" autocomplete="off" spellcheck="false" placeholder="' + Hx('SayHandle1gjc', "@handle") + '"></div>'
      + '<div class="mgsug" id="mgsug" role="listbox" aria-label="' + esc(Tx('SayUsers', "Users")) + '"></div>'
      + '<div id="mgplan" aria-live="polite"></div>'
      + dlgEnd(Tx('SayMerge', "Merge"), true, pic('MergeUsers', 'check')),
      { save: 'merge', from: a.handle });
    const btn = d.querySelector('[type=submit]'); if (btn) btn.disabled = true;
    return d;
  }
  // what a merge into this user would do, shown before anything is written
  async function mergePlan(form, into) {
    const box = $('mgplan'), btn = form.querySelector('[type=submit]'), from = form.dataset.from;
    into = String(into || '').trim().replace(/^@/, '');
    delete form.dataset.into; if (btn) { btn.disabled = true; btn.lastChild.textContent = ' ' + Tx('SayMerge', "Merge"); }
    if (!box || !into) { if (box) box.innerHTML = ''; return; }
    box.innerHTML = '<p class="say dim">' + Hx('SayReading1ix8', "Reading @{}…", esc(into)) + '</p>';
    let r = null; try { r = await get('/api/manage/merge?from=' + encodeURIComponent(from) + '&into=' + encodeURIComponent(into)); } catch (e) { r = { error: e.message }; }
    if (!form.isConnected || ($('mginto') && $('mginto').value.trim().replace(/^@/, '').toLowerCase() !== into.toLowerCase())) return;
    if (!r || !r.ok) { box.innerHTML = '<p class="mgno">' + esc((r && r.error) || Tx('SayThatDidNotWorkTryAgain4st2', "That did not work. Try again")) + '</p>'; return; }
    if (!r.into) { box.innerHTML = '<p class="mgno">' + esc(r.refused || '') + '</p>'; return; }
    const a = r.from, b = r.into;
    let html = '<div class="mgpair">' + mgCard(a, Hx('SayMergedAway', "Merged away")) + '<span class="mgto" aria-hidden="true">→</span>' + mgCard(b, Hx('SayKept', "Kept")) + '</div>';
    if (r.refused) { box.innerHTML = html + '<p class="mgno">' + esc(r.refused) + '</p>'; return; }
    const parts = [Hx('SayLinks0a8w', "{} links", n(r.moves)), Hx('SayPosts47n1', "{} posts", n(a.posts))].concat(a.made ? [Hx('SayUsersItMade711y', "{} users it made", n(a.made))] : []);
    html += '<p class="say">' + Hx('SayMovesTo619g', "Moves to @{}: {}.", esc(b.handle), parts.join(', '))
      + (r.twice === 1 ? ' ' + Hx('SayOneLinkAlreadyHasIsNotDoubled70n7', "One link @{} already has is not doubled.", esc(b.handle)) : r.twice ? ' ' + Hx('SayLinksAlreadyHasAreNotDoubled0u29', "{} links @{} already has are not doubled.", n(r.twice), esc(b.handle)) : '')
      + (r.between === 1 ? ' ' + Hx('SayTheLinkBetweenTheTwoIsTakenOff595m', "The link between the two is taken off.") : r.between ? ' ' + Hx('SayLinksBetweenTheTwoAreTakenOff5lga', "{} links between the two are taken off.", n(r.between)) : '') + '</p>';
    if (a.signsIn) html += '<p class="mgwarn">' + Hx('SaySignsInWithItsOwnEmailOrPhoneNumberFromNowOn0g03', "@{} signs in with its own email or phone number. From now on, those sign in as @{}.", esc(a.handle), esc(b.handle)) + '</p>';
    // which details the merged user keeps: only where the two differ, the kept user's by default unless it has none
    const fields = [['name', Tx('SayName', "Name"), x => esc(x || '')], ['handle', Tx('SayHandle', "Handle"), x => '@' + esc(x)], ['cover', Tx('SayPicture', "Picture"), x => x ? coverIcon(x, 'user') : ''], ['bio', Tx('SayDescription', "Description"), x => esc(String(x || '').slice(0, 160))]];
    const rows = fields.filter(([f]) => (a[f] || '') !== (b[f] || '') && (a[f] || '')).map(([f, label, show]) => {
      const pickA = !(b[f] || '');
      return '<div class="mgrow"><span class="mgf">' + esc(label) + '</span>'
        + '<label class="mgopt"><input type="radio" name="mg_' + f + '" value="into"' + (pickA ? '' : ' checked') + (b[f] ? '' : ' disabled') + '><span>' + (b[f] ? show(b[f]) : '<i class="dim">' + Hx('SayNone9j2t', "none") + '</i>') + '</span></label>'
        + '<label class="mgopt"><input type="radio" name="mg_' + f + '" value="from"' + (pickA ? ' checked' : '') + '><span>' + show(a[f]) + '</span></label></div>';
    });
    if (rows.length) html += '<fieldset class="mgkeep"><legend>' + Hx('SayWhatTheMergedUserKeeps', "What the merged user keeps") + '</legend>' + rows.join('') + '</fieldset>';
    html += '<p class="dim small">' + Hx('SayAMergeCannotBeUndone3kbs', "A merge cannot be undone.") + '</p>';
    box.innerHTML = html;
    form.dataset.into = b.handle;
    if (btn) { btn.disabled = false; btn.lastChild.textContent = ' ' + Tx('SayMergeInto75gw', "Merge into @{}", b.handle); }
  }
  let mgWait = 0, mgTurn = 0;
  document.addEventListener('input', e => {
    if (!e.target || e.target.id !== 'mginto') return;
    const form = e.target.closest('form'), v = e.target.value.trim().replace(/^@/, ''), list = $('mgsug'), mine = ++mgTurn;
    clearTimeout(mgWait);
    if (form.dataset.into && form.dataset.into.toLowerCase() !== v.toLowerCase()) mergePlan(form, '');
    if (!list) return;
    if (!v) { list.innerHTML = ''; return; }
    mgWait = setTimeout(async () => {
      const got = await ask('/api/suggest?sign=%40&q=' + encodeURIComponent(v));
      if (mine !== mgTurn || !got) return;
      list.innerHTML = got.filter(x => x.name.toLowerCase() !== form.dataset.from.toLowerCase()).slice(0, 6).map(x => '<button type="button" class="mgpick" role="option" data-mgpick="' + esc(x.name) + '">'
        + avatar({ handle: x.name, name: x.title, cover: x.cover }, 's') + '<span><b>' + esc(x.title || x.name) + '</b> <span class="dim">@' + esc(x.name) + '</span></span></button>').join('');
    }, 150);
  });
  // Enter in the box shows what merging into the handle typed would do; it never merges by itself
  document.addEventListener('keydown', e => {
    if (e.key !== 'Enter' || !e.target || e.target.id !== 'mginto') return;
    e.preventDefault();
    const form = e.target.closest('form'), v = e.target.value.trim().replace(/^@/, '');
    $('mgsug').innerHTML = '';
    if (v && (!form.dataset.into || form.dataset.into.toLowerCase() !== v.toLowerCase())) mergePlan(form, v);
  });
  document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('[data-mgpick]');
    if (!b) return;
    const form = b.closest('form'), box = $('mginto');
    if (box) box.value = '@' + b.dataset.mgpick;
    $('mgsug').innerHTML = '';
    mergePlan(form, b.dataset.mgpick);
  });
  // Merge: the first press on a handle typed and not picked shows what it would do; a press on Merge into @… writes it
  async function mergeSave(form, btn) {
    const typed = (($('mginto') || {}).value || '').trim().replace(/^@/, '');
    if (!form.dataset.into || form.dataset.into.toLowerCase() !== typed.toLowerCase()) { btn.disabled = false; $('mgsug').innerHTML = ''; return mergePlan(form, typed); }
    const keep = {};
    for (const f of ['name', 'handle', 'cover', 'bio']) { const on = form.querySelector('input[name="mg_' + f + '"]:checked'); if (on) keep[f] = on.value; }
    const r = await post('/api/manage/merge/' + encodeURIComponent(form.dataset.from), { into: form.dataset.into, keep, confirmed: true });
    if (!r || !r.ok) { btn.disabled = false; return sayIn(form, (r && r.error) || Tx('SayThatDidNotWorkTryAgain4st2', "That did not work. Try again")); }
    $('dlg').dataset.dirty = ''; $('dlg').close();
    toast(Tx('SayMergedInto1m8w', "Merged @{} into @{}", form.dataset.from, r.into));
    go('/@' + r.into);
  }
  /* The users that share an email or a phone number, merged group by group into the one with the most links (Shervin, 13
     December 2026: "so I can approve their merger into their most prominent user"; 15 December: "make sure they're unified
     and unique"). Every group of two or three is ticked, and a larger one is not (more often a shared line than one person); one unticked stays as it is. The button asks first, then sends the ticked groups
     twenty at a time and says how far it has got; a user that may not be merged is named with why. */
  const mgGroupsBar = x => '<div class="mgbar"><button type="button" class="btn bad" data-mergegroups>' + icon('check') + '<span>' + Hx('SayMergeTheTickedGroups', "Merge the ticked groups") + '</span></button>'
    + '<span class="dim small" data-mgticked>' + Hx('SayGroupsTickedUsers3j4n', "{} groups ticked, {} users", n(x.users.filter(k => k <= 3).length), n(x.users.filter(k => k <= 3).reduce((a, b) => a + b, 0))) + '</span>'
    + (x.users.some(k => k > 3) ? '<p class="dim small mgbig">' + Hx('SayGroupsOfFourOrMoreUsersStartUntickedManyPeop9pl2', "Groups of four or more users start unticked: many people sharing one number or address is more often a shared line than one person. Tick one to merge it.") + '</p>' : '')
    + '<p class="mgprog" data-mgprog aria-live="polite" hidden></p></div>';
  const mgTicked = () => [...document.querySelectorAll('[data-mgkeep]')].filter(i => i.checked);
  const mgSay = () => { const t = mgTicked(), out = document.querySelector('[data-mgticked]'); if (out) out.textContent = Tx('SayGroupsTickedUsers3j4n', "{} groups ticked, {} users", n(t.length), n(t.reduce((a, i) => a + Number(i.dataset.mgsize || 0), 0))); };
  document.addEventListener('change', e => {
    if (!e.target || !e.target.matches) return;
    if (e.target.matches('[data-mgall]')) { document.querySelectorAll('[data-mgkeep]').forEach(i => { i.checked = e.target.checked; }); return mgSay(); }
    if (e.target.matches('[data-mgkeep]')) mgSay();
  });
  document.addEventListener('click', async e => {
    const b = e.target.closest && e.target.closest('[data-mergegroups]');
    if (!b) return;
    const ticked = mgTicked(), users = ticked.reduce((a, i) => a + Number(i.dataset.mgsize || 0), 0), prog = document.querySelector('[data-mgprog]');
    if (!ticked.length) return toast(Tx('SayTickAGroupFirst', "Tick a group first"));
    if (!(await sure(Tx('SayMergeGroupsOfUsersIntoTheUserEachKeeps6i0t', "Merge {} groups of users into the user each keeps?", n(ticked.length)), Tx('SayMerge', "Merge"),
      Tx('SayUsersAreMergedIntoTheUsersWithTheMostLinksTh6krs', "{} users are merged into the {} users with the most links: their links, posts and the users they made move, and each kept user has each email and phone number once. A merge cannot be undone.", n(users - ticked.length), n(ticked.length))))) return;
    b.disabled = true; document.querySelectorAll('[data-mgkeep], [data-mgall]').forEach(i => { i.disabled = true; });
    const keeps = ticked.map(i => Number(i.dataset.mgkeep)), refused = [];
    let done = 0, merged = 0;
    const show = t => { if (prog) { prog.hidden = false; prog.textContent = t; } };
    show(Tx('SayMergingOfGroups1lrz', "Merging: {} of {} groups", n(0), n(keeps.length)));
    for (let i = 0; i < keeps.length; i += 20) {
      let r = null; try { r = await post('/api/manage/mergegroups/run', { keeps: keeps.slice(i, i + 20), confirmed: true }); } catch (err) { r = null; }
      if (!r || !r.ok) { show(Tx('SayStoppedAfterOfGroups17ln', "Stopped after {} of {} groups: {}", n(done), n(keeps.length), (r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"))); b.disabled = false; return; }
      done += Math.min(20, keeps.length - i); merged += r.merged;
      for (const g of r.groups) for (const x of g.refused) refused.push('@' + x.handle + ': ' + x.why);
      show(Tx('SayMergingOfGroups1lrz', "Merging: {} of {} groups", n(done), n(keeps.length)));
    }
    show(Tx('SayDoneUsersMergedInGroups0lbt', "Done: {} users merged in {} groups.", n(merged), n(keeps.length)) + (refused.length ? ' ' + Tx('SayNotMerged8w8k', "Not merged: {}", refused.slice(0, 20).join('; ') + (refused.length > 20 ? ' …' : '')) : ''));
    toast(Tx('SayUsersMerged7ccq', "{} users merged", n(merged)));
    setTimeout(() => render(), refused.length ? 6000 : 1500);
  });
