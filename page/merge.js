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
    // an app, or a user the site's code looks for by name (Shervin, 18 December 2026, 5:32 am): merged like any other, and what follows said
    if (r.app) html += '<p class="mgwarn">' + Hx('SayIsAnAppItsAddressItsPlaceInTheMenusAndEveryt29gd', "@{} is an app. Its address, its place in the menus and everything the site's code does with it follow it to @{}.", esc(a.handle), esc(b.handle))
      + (r.files ? ' ' + Hx('SayItsFilesAreNamedByItsIdTheyAreRenamedToSIdAf1abc', "Its files are named by its id, {}: they are renamed to @{}'s id after the merge, and the site says so until they are.", String(r.files), esc(b.handle)) : '') + '</p>';
    else if (r.code) html += '<p class="mgwarn">' + Hx('SayTheSitesCodeLooksForByTheHandleItWasBornWith7hha', "The site's code looks for @{} by the handle it was born with. From the merge on, that handle leads to @{}.", esc(a.handle), esc(b.handle)) + '</p>';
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
