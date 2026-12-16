  /* Duplicate Contacts (Shervin, 16 December 2026, 4:07 am; apps/7704966.js): the users that share an email address or a
     phone number, ten groups a page. Each group says what it shares at its top. The user with the most activity is kept and
     the others are merged into it; an administrator changes who is kept, or what happens to a user (merged, set apart as not
     a duplicate, or left for later), then presses Merge. That is written, and the next ten are read. Nothing is written
     before the press, and Enter never presses it. */
  const dc = { data: null, keep: [], does: {}, later: new Set(), busy: false, said: null };
  const DC_LATER = 300;                                      // the most users left for later that the page names when it reads
  const DC_MANY = 4;                                         // from this many users on, a group is more often one line many people use than one person: its users start on Later (as the first list of them did, 15 December 2026)
  // what happens to a user of a group before anything is chosen: merged into the user kept; set apart where it may not be merged away; left for later in a group of many, or with nobody to keep
  const dcStart = (g, u, keep) => (!keep || g.users.length >= DC_MANY ? 'later' : u.away ? 'apart' : 'merge');
  const dcDay = t => { try { return new Date(t).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' }); } catch (e) { return ''; } };
  views.duplicatecontacts = async () => {
    document.title = W('DuplicateContacts') + ' | ' + SITE.name;
    if (!ME) return signInFirst();
    const r = await get('/api/duplicatecontacts' + (dc.later.size ? '?later=' + [...dc.later].slice(-DC_LATER).join(',') : ''));
    if (!r || r.signin) return signInFirst();
    if (r.locked) return appHead('DuplicateContacts') + empty(Tx('SayForAdministrators', "For administrators"), Tx('SayMergingUsersIsForMembersWhoHoldTheSuperpower6bpu', "Merging users is for members who hold the superpower of Ideation."));
    // What was chosen stays chosen while a group holds the same users: the page may be read again under the reader (a
    // name on the ledger changed, a press was refused), and what he set must be what is sent.
    const sig = g => g.users.map(u => u.id).sort((a, b) => a - b).join(','), had = new Map(((dc.data && dc.data.groups) || []).map((g, gi) => [sig(g), { keep: dc.keep[gi], does: dc.does }]));
    const does = {};
    dc.keep = r.groups.map(g => {
      const was = had.get(sig(g)), keep = was && g.users.some(u => u.id === was.keep && !u.into) ? was.keep : g.keep;
      for (const u of g.users) { const d = was && was.does[u.id]; does[u.id] = d && !(d === 'merge' && (u.away || !keep)) ? d : dcStart(g, u, keep); }
      return keep;
    });
    dc.data = r; dc.does = does;
    const said = dcSaid(dc.said); dc.said = null;
    if (!r.groups.length) return appHead('DuplicateContacts') + '<div class="pf dc">' + said + (r.left.groups
      ? '<div class="empty"><b>' + Hx('SayOnlyWhatYouLeftForLaterRemains', "Only what you left for later remains") + '</b>' + Hx('SayGroupsLeftForLater9kfe', "Groups left for later: {}", n(r.left.groups))
        + '<p><button type="button" class="btn" data-dcall>' + Hx('SayLookAtThemNow', "Look at them now") + '</button></p></div>'
      : empty(Tx('SayNoDuplicateContacts', "No duplicate contacts"), Tx('SayNoTwoUsersShareAnEmailAddressOrAPhoneNumberT3ajt', "No two users share an email address or a phone number. This app has nothing left to do, and can be retired."))) + '</div>';
    return appHead('DuplicateContacts') + '<div class="pf dc">'
      + '<p class="dcintro">' + Hx('SayUsersThatShareAnEmailAddressOrAPhoneNumberIn5lka', "Users that share an email address or a phone number. In each group the user with the most activity is kept and the others are merged into it. Change who is kept, or what happens to a user: Merge, Not a duplicate (a different person, who is not offered again) or Later. Then press the button at the foot. Nothing is written before that.") + ' '
        + Hx('SayAMergeCannotBeUndone3kbs', "A merge cannot be undone.") + '</p>'
      + '<p class="dcleft">' + Hx('SayGroupsLeft0olk', "Groups left: {}", '<b>' + n(r.left.groups) + '</b>') + ' · ' + Hx('SayUsersInThem8ueh', "Users in them: {}", '<b>' + n(r.left.users) + '</b>')
        + (r.left.later ? ' · ' + Hx('SayLeftForLaterNotShown74p7', "Left for later, not shown: {}", '<b>' + n(r.left.later) + '</b>') + ' <button type="button" class="dclink" data-dcall>' + Hx('SayShowThem', "Show them") + '</button>' : '') + '</p>'
      + said + r.groups.map(dcGroup).join('') + '<div class="dcgo" id="dcfoot">' + dcFoot() + '</div></div>';
  };
  // what the last press could not do: users the rules of a merge kept as they are, and users that were no longer where they were shown
  const dcSaid = d => (!d || !((d.refused && d.refused.length) || d.missing) ? '' : '<div class="dcnote" role="status">'
    + (d.refused && d.refused.length ? '<b>' + Hx('SayNotMerged', "Not merged") + '</b><ul>' + d.refused.map(x => '<li><span class="dim">@' + esc(x.handle) + ' → @' + esc(x.into) + '</span> ' + esc(x.why) + '</li>').join('') + '</ul>' : '')
    + (d.missing ? '<p>' + Hx('SayUsersThatWereNoLongerInTheGroupTheyWereShown83u7', "Users that were no longer in the group they were shown in, left as they are: {}", n(d.missing)) + '</p>' : '') + '</div>');
  const dcKind = s => (s.kind === 'email' ? Tx('SaySameEmailAddress', "Same email address") : s.kind === 'phone' ? Tx('SaySamePhoneNumber', "Same phone number") : Tx('SaySame9pzk', "Same {}", s.field));
  // one group: what its users share, said at its top, then each user
  function dcGroup(g, gi) {
    const tip = Hx('SayAPrivateValueShownToYouBecauseYouMayReadIt0jjg', "A private value, shown to you because you may read it");
    const share = g.share.map(s => '<span class="dcs"><b>' + esc(dcKind(s)) + '</b><span class="dcval" title="' + tip + '">' + icon('lock') + ' ' + esc(s.value) + '</span>'
      + (s.users < g.users.length ? '<small>' + Hx('SayOfThe5kov', "{} of the {}", n(s.users), n(g.users.length)) + '</small>' : '') + '</span>').join('');
    const all = g.users.length > 2 && dc.keep[gi] ? '<span class="dcall">' + Hx('SayAllOthers1t7z', "All others:") + ' <button type="button" class="dclink" data-dcset="merge">' + Hx('SayMerge', "Merge") + '</button>'
      + '<button type="button" class="dclink" data-dcset="apart">' + Hx('SayNotDuplicates', "Not duplicates") + '</button><button type="button" class="dclink" data-dcset="later">' + Hx('SayLater', "Later") + '</button></span>' : '';
    return '<section class="dcg" data-dcg="' + gi + '"><header class="dch"><div class="dcsh">' + share + '</div><span class="dcc">' + Hx('SayUsers3t75', "{} users", n(g.users.length)) + '</span>' + all + (g.users.length >= DC_MANY ? '<p class="dcmany">' + icon('circle-info') + ' ' + Hx('SayFourOrMoreUsersShareThisWhichIsMoreOftenOneL391y', "Four or more users share this, which is more often one line that different people use than one person. Nothing happens to them until you choose.") + '</p>' : '') + '</header>'
      + '<ul class="dcl">' + g.users.map(u => dcUser(g, gi, u)).join('') + '</ul></section>';
  }
  function dcUser(g, gi, u) {
    const kept = dc.keep[gi] === u.id, does = dc.does[u.id];
    const facts = [Hx('SayLinks28rn', "Links: {}", n(u.links)), Hx('SayPosts2mgm', "Posts: {}", n(u.posts))].concat(u.since ? [Hx('SaySince9o0d', "Since {}", esc(dcDay(u.since)))] : [])
      .concat(u.by ? [Hx('SayMadeBy1vsd', "Made by {}", '<a class="at" href="/@' + esc(u.by.handle) + '" target="_blank" rel="noopener">@' + esc(u.by.handle) + '</a>')] : []);
    const vals = u.values.map(v => '<span class="dcv' + (v.shared ? ' on' : '') + '">' + esc(v.value) + '</span>').join('');
    const why = u.me ? Tx('SayThisIsYouYouAreNotMergedAway6hsj', "This is you: you are not merged away") : u.away || u.into || '';
    const choice = (key, label, off) => '<button type="button" class="dcb" data-dcdo="' + key + '" aria-pressed="' + (does === key) + '"' + (off ? ' disabled' : '') + '>' + label + '</button>';
    return '<li class="dcu' + (kept ? ' kept' : ' does-' + does) + '" data-dcu="' + u.id + '">'
      + '<label class="dck"><input type="radio" name="dck' + gi + '" value="' + u.id + '"' + (kept ? ' checked' : '') + (u.into ? ' disabled' : '') + '><span>' + Hx('SayKeep', "Keep") + '</span></label>'
      + '<a class="dcw" href="/@' + esc(u.handle) + '" target="_blank" rel="noopener">' + avatar(u, 's') + '<span><b>' + esc(u.name) + '</b><small>@' + esc(u.handle) + '</small></span></a>'
      + '<div class="dcm"><span>' + facts.join(' · ') + '</span>' + (vals ? '<span class="dcvs">' + icon('lock') + vals + '</span>' : '')
        + (why ? '<span class="dcwhy">' + icon('circle-info') + ' ' + esc(why) + '</span>' : '') + '</div>'
      + '<div class="dcd">' + (kept ? '<span class="dckept">' + icon('check') + ' ' + Hx('SayKept', "Kept") + '</span>'
        : '<span class="dcseg" role="group" aria-label="' + esc(Tx('SayWhatHappensTo1cm1', "What happens to @{}", u.handle)) + '">' + choice('merge', Hx('SayMerge', "Merge"), !!u.away || !dc.keep[gi]) + choice('apart', Hx('SayNotADuplicate', "Not a duplicate")) + choice('later', Hx('SayLater', "Later")) + '</span>') + '</div></li>';
  }
  // what a press would do, counted from the page as it stands
  function dcTally() {
    const t = { merge: 0, apart: 0, later: 0 };
    dc.data.groups.forEach((g, gi) => { for (const u of g.users) { if (u.id === dc.keep[gi]) continue; const d = dc.does[u.id]; if (d === 'merge' && dc.keep[gi]) t.merge++; else if (d === 'apart') t.apart++; else t.later++; } });
    return t;
  }
  function dcFoot() {
    const t = dcTally();
    const sum = [t.merge ? Hx('SayToMerge4pjb', "To merge: {}", '<b>' + n(t.merge) + '</b>') : '', t.apart ? Hx('SayNotDuplicates62xc', "Not duplicates: {}", '<b>' + n(t.apart) + '</b>') : '', t.later ? Hx('SayForLater6r8r', "For later: {}", '<b>' + n(t.later) + '</b>') : ''].filter(Boolean).join(' · ');
    const label = t.merge === 1 ? Hx('SayMerge1User502t', "Merge 1 user") : t.merge ? Hx('SayMergeUsers7lt3', "Merge {} users", n(t.merge)) : t.apart ? Hx('SaySetApart7ctw', "Set {} apart", n(t.apart)) : Hx('SayShowTheNextOnes', "Show the next ones");
    return '<p class="dcsum" id="dcsum" role="status">' + sum + '</p><button type="button" class="btn" id="dcgo">' + (t.merge || t.apart ? icon('check') + ' ' : '') + '<span>' + label + '</span></button>';
  }
  // one group drawn again after a change in it, and the count at the foot with it; what was pressed keeps the focus
  function dcRedraw(gi, focus) {
    const sec = document.querySelector('.dc [data-dcg="' + gi + '"]'), foot = $('dcfoot');
    if (sec) sec.outerHTML = dcGroup(dc.data.groups[gi], gi);
    if (foot) foot.innerHTML = dcFoot();
    const again = focus && document.querySelector('.dc [data-dcg="' + gi + '"] ' + focus);
    if (again) again.focus({ preventScroll: true });
  }
  async function dcSubmit() {
    if (dc.busy || !dc.data) return;
    const groups = [], later = [];
    dc.data.groups.forEach((g, gi) => {
      const keep = dc.keep[gi] || 0, merge = [], apart = [];
      for (const u of g.users) { if (u.id === keep) continue; const d = dc.does[u.id]; if (d === 'merge' && keep) merge.push(u.id); else if (d === 'apart') apart.push(u.id); else later.push(u.id); }
      if (merge.length || apart.length) groups.push({ keep: merge.length ? keep : 0, merge, apart });
    });
    const next = () => { for (const id of later) dc.later.add(id); window.scrollTo(0, 0); render(); };
    if (!groups.length) return next();                       // everything left for later: the next ones
    dc.busy = true;
    const go = $('dcgo'), label = go && go.querySelector('span'), had = label ? label.textContent : '';
    if (go) go.disabled = true;
    if (label) label.textContent = Tx('SayWriting3lrb', "Writing…");
    let done = null, why = '';
    try { done = await post('/api/duplicatecontacts', { confirmed: true, groups }); } catch (e) { why = e.message; }
    dc.busy = false;
    if (!done || !done.ok) {
      if (go) go.disabled = false;
      if (label) label.textContent = had;
      const s = $('dcsum'); if (s) { s.className = 'dcsum bad'; s.textContent = (done && done.error) || why || Tx('SayThatDidNotWorkTryAgain4st2', "That did not work. Try again"); }
      if (done && done.error && !done.ok) setTimeout(() => { if (route()[0] === 'duplicatecontacts' && !dc.busy) render(); }, 2500);      // what the ledger holds changed: read it again
      return;
    }
    dc.said = done;
    toast([done.merged ? Tx('SayMerged7t6o', "Merged: {}", n(done.merged)) : '', done.apart ? Tx('SaySetApart3g4w', "Set apart: {}", n(done.apart)) : '', Tx('SayGroupsLeft0olk', "Groups left: {}", n(done.left.groups))].filter(Boolean).join(' · '));
    next();
  }
  document.addEventListener('change', e => {
    const r = e.target.matches && e.target.matches('.dc .dck input[type=radio]') ? e.target : null;
    if (!r || !dc.data) return;
    const gi = Number(r.closest('[data-dcg]').dataset.dcg), g = dc.data.groups[gi], id = Number(r.value), was = g.users.find(u => u.id === dc.keep[gi]);
    dc.keep[gi] = id;
    if (was) dc.does[was.id] = dcStart(g, was, id);            // the user kept until now is one of the others again
    dcRedraw(gi, '[data-dcu="' + id + '"] .dck input');
  });
  document.addEventListener('click', e => {
    if (!e.target.closest || !dc.data || !document.querySelector('.pf.dc')) return;
    const b = e.target.closest('.dc [data-dcdo]'), set = e.target.closest('.dc [data-dcset]');
    if (b && !b.disabled) {
      const id = Number(b.closest('[data-dcu]').dataset.dcu), gi = Number(b.closest('[data-dcg]').dataset.dcg);
      dc.does[id] = b.dataset.dcdo;
      return dcRedraw(gi, '[data-dcu="' + id + '"] [data-dcdo="' + b.dataset.dcdo + '"]');
    }
    if (set) {
      const gi = Number(set.closest('[data-dcg]').dataset.dcg), g = dc.data.groups[gi], to = set.dataset.dcset;
      for (const u of g.users) if (u.id !== dc.keep[gi]) dc.does[u.id] = to === 'merge' && u.away ? 'apart' : to;
      return dcRedraw(gi, '[data-dcset="' + to + '"]');
    }
    if (e.target.closest('#dcgo')) return dcSubmit();
    if (e.target.closest('.dc [data-dcall]')) { dc.later.clear(); return render(); }
  });
