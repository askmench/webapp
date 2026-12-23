  /* Teams: what a line opens, one team's people and its settings (apps/5734145.js one, apps/7687070.js projectView). Who runs the
     team changes them, and everyone in it sees them. As everywhere in Teams, what is changed is sent behind the page (teamsSave),
     and the team is read again after it. */
  async function teamLook(w) { const r = await get('/api/teams/project?project=' + encodeURIComponent(w.handle)).catch(e => ({ ok: false, error: e.message })); ws.who.set(w.id, r); teamsDraw(); }
  const teamSave = (w, body, done, words) => teamsSave(body, done, words).then(() => { const now = teamsBy(w.id); if (now) return teamLook(now); });
  // taken out of one team, they may still be in one above it (and open it from there) or under it: said, so nobody is surprised
  const stillSay = r => r && r.still && r.still.length ? '. ' + Tx('SayStillIn66hv', "Still in {}", r.still.map(t => t.name).join(', ')) : '';
  function teamPanel(w, p) {
    if (!p) return '<p class="dim">' + Hx('SayLoading7x3t', "Loading…") + '</p>';
    if (!p.ok) return '<p class="bad">' + esc(p.error || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again")) + '</p>';
    const can = p.runs, face = (u, or = 'user') => '<span class="wsic">' + coverIcon(u.cover, or) + '</span><a href="/@' + esc(u.handle) + '">' + esc(u.name) + '</a>', out = (attr, u, say) => '<button type="button" class="btn small line" ' + attr + '="' + esc(u.handle) + '" data-name="' + esc(u.name) + '">' + say + '</button>';
    const mine = m => ME && m.handle === ME.handle, roles = menuPairs('TeamRoles').filter(([k]) => k === 'admin' || k === 'member');
    const role = m => can ? '<select data-wsrole="' + esc(m.handle) + '" aria-label="' + Hx('SayRoleOf8h1x', "Role of {}", esc(m.name)) + '">' + roles.map(([k, name]) => '<option value="' + k + '"' + (m.role === k ? ' selected' : '') + '>' + name + '</option>').join('') + '</select>' : '<span class="wsrole">' + esc(menuSay('TeamRoles', m.role === 'admin' ? 'admin' : 'member')) + '</span>';
    const row = (u, about, acts) => '<li>' + face(u) + (about ? '<small class="dim">' + about + '</small>' : '') + '<span class="wsgrow"></span>' + acts + '</li>', below = p.below || [];
    // One list (Shervin, 15 December 2026, 8:25 am: "a simple list where I get to see the current ones, remove them, or add new
    // ones"): the members placed in the team, the staff its connections brought in, and the people of the teams under it, each
    // of those with the team they are in, where they are added and taken out
    const inTeam = v => teamsBy(v.id) && !teamsBy(v.id).shut ? '<button type="button" class="linkbtn" data-wsgoto="' + v.id + '">' + Hx('SayIn2tg4', "in {}", esc(v.name)) + '</button>' : Hx('SayIn2tg4', "in {}", esc(v.name));
    const twice = m => !can ? '' : (m.also ? ', ' + Hx('SayAlsoIn3ogq', "also in {}", inTeam(m.also)) : '') + (m.places ? ', <button type="button" class="linkbtn" data-wsonly="' + esc(m.handle) + '" data-name="' + esc(m.name) + '" data-role="' + esc(m.role) + '">' + (m.places === 1 ? Hx('SayAlsoIn1TeamUnderIt017f', "also in 1 team under it") : Hx('SayAlsoInTeamsUnderIt85yi', "also in {} teams under it", n(m.places))) + '</button>' : '');
    const people = p.members.map(m => row(m, '@' + esc(m.handle) + twice(m), role(m) + (mine(m) ? out('data-wsleave', m, Hx('SayLeave', "Leave")) : can ? out('data-wsremove', m, Hx('SayTakeOut', "Take out")) : ''))).join('')
      + p.team.map(t => row(t, esc([t.job, t.how !== 'added' && t.via.length ? Tx('SayFrom372w', "from {}", t.via.map(v => '@' + v).join(', ')) : ''].filter(Boolean).join(' · ')), can ? out('data-wsteam', t, Hx('SayTakeOut', "Take out")) : '')).join('')
    /* Then who else there is to know of (Shervin, 22 December 2026, 6:21 pm): who opens it from a team above, and who is only in teams
       under it and so does not, each a press away from being added */
    const more = (title, about, list) => list.length ? '<h3>' + title + ' <small class="dim">' + n(list.length) + '</small></h3><p class="hint wsabout">' + about + '</p><ul class="wspeople">' + list.join('') + '</ul>' : '';
    const others = more(Hx('SayAccessFromATeamAbove', "Access from a team above"), Hx('SayTheyAreInATeamAboveThisOneSoTheyHaveAccessHe5b6x', "They are in a team above this one, so they have access here too."), (p.above || []).map(m => row(m, inTeam(m.via), m.role === 'admin' ? '<span class="wsrole">' + esc(menuSay('TeamRoles', 'admin')) + '</span>' : '')))
      + more(Hx('SayNoAccessHereYet', "No access here yet"), Hx('SayTheyAreOnlyInTeamsUnderThisOneAddedHereTheyH337q', "They are only in teams under this one. Added here, they have access to it and to every team under it."), below.map(m => row(m, m.places > 1 ? Hx('SayInTeamsUnderIt582f', "in {} teams under it", n(m.places)) : inTeam(m.via), can ? '<button type="button" class="btn small line" data-wsadd="' + esc(m.handle) + '" data-name="' + esc(m.name) + '">' + Hx('SayAdd', "Add") + '</button>' : '')));
    const asking = (p.asking || []).map(u => '<p class="wsask1">' + Hx('SayAskedToJoin4yt9', "{} asked to join", '<a href="/@' + esc(u.handle) + '">' + esc(u.name) + '</a>') + ' <button type="button" class="btn small" data-wsletin="' + esc(u.handle) + '">' + Hx('SayLetIn', "Let in") + '</button> ' + out('data-wsdecline', u, Hx('SayDecline', "Decline")) + '</p>').join('');
    const pick = (what, list, now, label) => '<label class="wsset"><span>' + esc(label) + '</span><select data-wssetting="' + what + '"><option value="">' + Hx('SayNoneChosen', "None chosen") + '</option>' + list.map(x => '<option value="' + esc(x.handle) + '"' + (now && now.handle === x.handle ? ' selected' : '') + '>' + esc(x.name) + '</option>').join('') + '</select></label>';
    const add = Tx('SayAddAMemberANameOrAHandle797s', "Add a member: a name or a handle"), sources = p.sources || [];
    return (w.everywhere ? '<p class="wsp wsall">' + icon('globe') + ' ' + Hx('SayThisOneStandsForTheWholePlatformATwilioAmazo8tuz', "This one stands for the whole platform. A Twilio, Amazon Web Services or PayPal connection an administrator assigns to it is used by every site, for its texts, its email and files, and its payments.") + '</p>' : '')
      + asking + '<h3>' + Hx('SayMembers', "Members") + ' <small class="dim">' + n(p.members.length) + (p.team.length ? ' ' + Hx('SayAndStaff4ud8', "and {} staff", n(p.team.length)) : '') + '</small></h3>'
      + (can ? '<div class="wsbox"><span class="wsic">' + icon('plus') + '</span><input type="text" data-wsq="member" maxlength="80" role="combobox" aria-expanded="false" aria-autocomplete="list" autocomplete="off" spellcheck="false" enterkeyhint="done" placeholder="' + esc(add) + '" aria-label="' + esc(add) + '"><ul class="sug" role="listbox" hidden></ul></div>' : '')
      + '<ul class="wspeople">' + people + '</ul>' + others + (p.reading ? '<p class="dim">' + Hx('SayReadingYourTeamFromYourConnections37aq', "Reading your team from your connections…") + '</p>' : '')
      + (sources.length ? '<p class="hint">' + Hx('SayPlacedInItWithNoAccountOnMenchSoNotCounted1l9k', "Placed in it with no account on Mench, so not counted: {}.", sources.map(u => '<a href="/@' + esc(u.handle) + '">' + esc(u.name) + '</a>' + (can ? ' <button type="button" class="linkbtn" data-wsremove="' + esc(u.handle) + '" data-name="' + esc(u.name) + '">' + Hx('SayTakeOut', "Take out") + '</button>' : '')).join(', ')) + '</p>' : '')
      + '<p class="hint">' + Hx('SayEveryoneAddedHereOpensItsNotesItsTasksAndWha0p0r', "Everyone added here opens its notes, its tasks and what its connections bring in, and those of every team under it, and is on its payroll.") + (p.team.length || p.off ? ' ' + Hx('SayStaffOfAConnectionHaveNoAccountAndOpenNothin9z25', "Staff of a connection have no account, and open nothing.") : '')
      + (p.off ? ' ' + Hx('SayMoreHaveGenieOffTurnItOnIn1ad5', "{} more have Genie off: turn it on in {}.", n(p.off), '<a class="at" href="' + urlOf('people') + '">' + esc(W('People')) + '</a>') : '') + '</p>'
      + (can || p.project.canClose ? '<div class="wssets">' + (can ? menuChoices('TeamDefaults').map(e => e.key === 'currency' ? pick('currency', p.currencies, p.currency, e.name) : pick('language', p.languages, p.language, e.name)).join('') : '')
        + (p.project.canClose ? '<label class="wsclose"><input type="checkbox" data-wsclose' + (p.project.closed ? ' checked' : '') + '> <span>' + Hx('SayClosedToTheTeamsAboveIt', "Closed to the teams above it") + ' <small class="dim">' + Hx('SayTheirPeopleKeepSeeingItsNameAndHowManyAreInI586y', "Their people keep seeing its name and how many are in it, and open nothing of it. For HR or pay.") + '</small></span></label>' : '') + '</div>' : '');
  }
  // drawn under its line while it is open, and again only when it says something else: a name being typed stays
  function teamDraw(w, li) {
    const had = li.querySelector(':scope > .wsbody'); if (ws.open !== w.id) { if (had) had.remove(); return; }
    const html = teamPanel(w, ws.who.get(w.id)); if (had && had.wsHtml === html) return;
    const body = had || document.createElement('div'), old = body.querySelector('[data-wsq]'), typed = old ? old.value : '', on = old && document.activeElement === old;
    body.className = 'wsbody'; body.wsHtml = html; body.innerHTML = html; if (!had) li.append(body);
    const box = body.querySelector('[data-wsq]'); if (box && typed) box.value = typed; if (box && on) box.focus({ preventScroll: true });
  }
  // Who can be added: the staff its connections could bring, and the members of Mench by their name or handle (the box is the one of page.js)
  function teamOffers(typed, w) {
    const p = ws.who.get(w.id), say = typed.trim().replace(/^@/, ''), low = projWords(say); if (!low || !p || !p.ok) return [];
    const inIt = h => p.members.some(m => m.handle.toLowerCase() === h.toLowerCase()), found = wsBox.for === typed.trim().replace(/\s+/g, ' ') ? wsBox.found : [];
    const staff = p.others.filter(t => projWords(t.name).includes(low) || t.handle.toLowerCase().includes(low)).slice(0, 5).map(t => ({ k: 'staff', ...t, about: [t.job, t.via.map(v => '@' + v).join(', ')].filter(Boolean).join(' · ') }));
    const members = found.filter(u => !inIt(u.handle)).map(u => ({ k: 'member', ...u, about: '@' + u.handle }));
    return [...members, ...staff, ...(/^[A-Za-z0-9]{2,55}$/.test(say) && !inIt(say) && ![...members, ...staff].some(o => o.handle.toLowerCase() === say.toLowerCase()) && !members.length ? [{ k: 'member', handle: say, name: '@' + say, cover: '', about: '' }] : [])];
  }
  const teamIn = (w, name) => r => toast(!r.out ? Tx('SayIsIn2g9e', "{} is in {}", name, w.name) : r.out === 1 ? Tx('SayIsInAndNoLongerIn1TeamUnderIt1fr0', "{} is in {}, and no longer in 1 team under it", name, w.name) : Tx('SayIsInAndNoLongerInTeamsUnderIt1a7z', "{} is in {}, and no longer in {} teams under it", name, w.name, n(r.out)));
  function teamAdd(w, o) { return teamSave(w, () => o.k === 'staff' ? { do: 'team', workspace: w.handle, person: o.handle, on: true } : { do: 'add', workspace: w.handle, member: o.handle, role: o.role || 'member' }, teamIn(w, o.name), r => teamPlaces(w, o, r)); }
  /* Whoever is added opens every team under this one from here. Where they are placed in some of those already, the server says which
     (apps/5734145.js, `add`), and whether these places go is asked, with how many there are, each to be read, and what goes with them
     (Shervin, 22 December 2026, 6:21 pm: "count the total number of child references that the user is in ... so that they can see
     what they are about to remove or not"). Answers what is sent with it: { below: 'out' or 'keep' }, or nothing */
  function teamPlaces(w, o, r) {
    return new Promise(done => {
      const d = document.createElement('dialog'), who = '<b>' + esc(o.name) + '</b>', here = '<b>' + esc(w.name) + '</b>', go = r.places.filter(x => !x.shut), stay = r.places.filter(x => x.shut), k = go.length, runs = go.filter(x => x.role === 'admin'), pays = go.filter(x => x.pays);
      const names = list => list.map(x => esc(x.name)).join(', '), title = o.only ? Tx('SayIsInAndInTeamsUnderIt19fd', "{} is in {} and in teams under it", o.name, w.name) : Tx('SayAddTo7dl0', "Add {} to {}", o.name, w.name);
      const way = x => { const t = teamsBy(x.id), up = t ? teamsAbove(t) : [], at = up.findIndex(y => y.id === w.id); return (at > 0 ? up.slice(0, at) : []).reverse().map(y => y.name).join(' › '); };
      const line = x => '<li><span class="wsic">' + coverIcon(x.cover, 'building') + '</span><span><b>' + esc(x.name) + '</b>' + (way(x) ? '<small>' + esc(way(x)) + '</small>' : '') + '</span><small>' + esc([x.role === 'admin' ? menuSay('TeamRoles', 'admin') : '', x.pays ? Tx('SayHasAPayroll53qy', "has a payroll") : ''].filter(Boolean).join(', ')) + '</small></li>';
      d.className = 'sheet wsplaces'; d.setAttribute('aria-label', title);
      d.innerHTML = '<p class="q">' + esc(title) + '</p><p>' + Hx('SayInHasAccessToEveryTeamUnderIt8pqk', "In {}, {} has access to every team under it.", here, who) + ' ' + (k === 1 ? Hx('SayTheyAreAlsoPlacedInUnderIt7h30', "They are also placed in {} under it.", '<b>' + Hx('Say1Team5zko', "1 team") + '</b>') : Hx('SayTheyAreAlsoPlacedInUnderIt7h30', "They are also placed in {} under it.", '<b>' + Hx('SayTeams5qh1', "{} teams", n(k)) + '</b>')) + '</p>'
        + '<ul class="wspl">' + go.map(line).join('') + '</ul>'
        + '<p class="q2">' + (k === 1 ? Hx('SayRemoveThemFromThatTeam62j6', "Remove them from that team?") : Hx('SayRemoveThemFromAllTeamsUnderIt66go', "Remove them from all {} teams under it?", n(k))) + '</p><p class="dim">' + Hx('SayTheyKeepAccessToAllOfItThrough3est', "They keep access to all of it through {}.", here)
        + (runs.length ? ' ' + (o.role === 'admin' ? '' : Hx('SayTheyAdministerRemovedTheyNoLongerDo6zpy', "They administer {}: removed, they no longer do.", names(runs))) : '') + (pays.length ? ' ' + Hx('SayTheyLeaveThePayrollOf78er', "They leave the payroll of {}.", names(pays)) : '')
        + (stay.length ? ' ' + Hx('SayIsClosedToTheTeamsAboveItSoTheirPlaceThereSt2d0v', "{} is closed to the teams above it, so their place there stays.", names(stay)) : '') + '</p>'
        + '<div class="row one"><button type="button" class="btn" data-below="out">' + (k === 1 ? Hx('SayYesRemoveThemFromIt9y7v', "Yes, remove them from it") : Hx('SayYesRemoveThemFromAll5gnl', "Yes, remove them from all {}", n(k))) + '</button>' + (o.only ? '' : '<button type="button" class="btn line" data-below="keep">' + (k === 1 ? Hx('SayNoKeepThatPlaceToo5c04', "No, keep that place too") : Hx('SayNoKeepThosePlacesToo8ew4', "No, keep those {} places too", n(k))) + '</button>') + '<button type="button" class="btn line" data-no>' + Hx('SayCancel', "Cancel") + '</button></div>';
      let said = false; const end = x => { if (said) return; said = true; d.close(); d.remove(); done(x ? { below: x } : null); };
      d.addEventListener('click', e => { const b = e.target.closest('[data-below]'); if (b) end(b.dataset.below); else if (e.target === d || e.target.closest('[data-no]')) end(''); });
      d.addEventListener('cancel', e => { e.preventDefault(); end(''); });
      document.body.appendChild(d); d.showModal(); d.querySelector('[data-no]').focus();
    });
  }
  document.addEventListener('click', async e => {
    const b = e.target.closest && e.target.closest('.wsbody :is([data-wsremove], [data-wsteam], [data-wsleave], [data-wsletin], [data-wsdecline], [data-wsgoto], [data-wsadd], [data-wsonly])'); if (!b) return;
    e.preventDefault(); const d = b.dataset, w = teamsBy(b.closest('[data-wsid]').dataset.wsid); if (!w) return;
    if (d.wsgoto) { const to = teamsBy(d.wsgoto); if (!to || to.shut) return; ws.open = to.id; teamLook(to); return teamsShow(to); }
    if (d.wsadd || d.wsonly) { b.disabled = true; return void teamAdd(w, { k: 'member', handle: d.wsadd || d.wsonly, name: d.name, role: d.role, only: !!d.wsonly }).then(() => { b.disabled = false; }); }
    if (d.wsletin) { b.disabled = true; const o = { handle: d.wsletin, name: d.name || d.wsletin }; return void teamSave(w, () => ({ do: 'letin', workspace: w.handle, member: d.wsletin }), () => toast(Tx('SayLetIn', "Let in")), r => teamPlaces(w, { ...o, name: r.name || o.name }, r)).then(() => { b.disabled = false; }); }
    // taking somebody out, and leaving, is asked once more
    const [q1, yes, note, body, said] = d.wsleave ? [Tx('SayLeave5rmm', "Leave {}?", w.name), Tx('SayLeave', "Leave"), Tx('SayYouStopOpeningItAndTheTeamsUnderItWhoeverRun1p0v', "You stop opening it and the teams under it. Whoever runs it can add you again."), { do: 'leave' }, Tx('SayYouLeft5q6z', "You left {}", w.name)]
      : d.wsdecline ? [Tx('SayDecline6tyl', "Decline {}?", d.name), Tx('SayDecline', "Decline"), Tx('SayTheyAreNotLetInAndCanAskAgain0pw0', "They are not let in, and can ask again."), { do: 'decline', member: d.wsdecline }, Tx('SayDeclined', "Declined")]
      : [Tx('SayTakeOutOf6zo0', "Take {} out of {}?", d.name, w.name), Tx('SayTakeThemOut', "Take them out"), d.wsteam ? Tx('SayTheyLeaveThisTeamAndItsPayrollTheirConnectio0hrt', "They leave this team and its payroll. Their connection stays shared.") : Tx('SayTheyStopOpeningItAndTheTeamsUnderItAndLeaveI2w3q', "They stop opening it and the teams under it, and leave its payroll. What they wrote stays theirs."),
        d.wsteam ? { do: 'team', person: d.wsteam, on: false } : { do: 'remove', member: d.wsremove }, Tx('SayTakenOut', "Taken out")];
    if (!(await sure(q1, yes, note))) return;
    const li = b.closest('li, .wsask1'); if (li) li.classList.add('wsgone'); teamSave(w, () => ({ ...body, workspace: w.handle, confirmed: true }), r => toast(said + stillSay(r))).then(() => { if (li) li.classList.remove('wsgone'); });
  });
  document.addEventListener('change', e => {
    const el = e.target.closest && e.target.closest('.wsbody [data-wssetting], .wsbody [data-wsrole], .wsbody [data-wsclose]'), w = el && teamsBy(el.closest('[data-wsid]').dataset.wsid); if (!w) return;
    const d = el.dataset, on = el.checked;
    teamSave(w, () => ({ workspace: w.handle, ...(d.wssetting ? { do: 'settings', [d.wssetting]: el.value } : d.wsrole ? { do: 'role', member: d.wsrole, role: el.value } : { do: on ? 'close' : 'open' }) }),
      () => toast(d.wssetting ? Tx('SaySaved', "Saved") : d.wsrole ? Tx('SayRoleChanged', "Role changed") : on ? Tx('SayClosedToTheTeamsAboveIt', "Closed to the teams above it") : Tx('SayOpenToTheTeamsAboveIt', "Open to the teams above it")));
  });
