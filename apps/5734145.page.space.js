  /* Spaces: what a line opens, one space's people and its settings (apps/5734145.js one, apps/7687070.js spaceView). Who runs the
     space changes them, and everyone in it sees them. As everywhere in Spaces, what is changed is sent behind the page (spacesSave),
     and the space is read again after it. */
  async function spaceLook(w) { const r = await get('/api/spaces/one?space=' + encodeURIComponent(w.handle)).catch(e => ({ ok: false, error: e.message })); ws.who.set(w.id, r); spacesDraw(); }
  const spaceSave = (w, body, done, words) => spacesSave(body, done, words).then(() => { const now = spacesBy(w.id); if (now) return spaceLook(now); });
  // taken out of one space, they may still be in one above it (and open it from there) or under it: said, so nobody is surprised
  const stillSay = r => r && r.still && r.still.length ? '. ' + Tx('SayStillIn66hv', "Still in {}", r.still.map(t => t.name).join(', ')) : '';
  function spacePanel(w, p) {
    if (!p) return '<p class="dim">' + Hx('SayLoading7x3t', "Loading…") + '</p>';
    if (!p.ok) return '<p class="bad">' + esc(p.error || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again")) + '</p>';
    const can = p.runs, face = (u, or = 'user') => '<span class="wsic">' + coverIcon(u.cover, or) + '</span><a href="/@' + esc(u.handle) + '">' + esc(u.name) + '</a>', out = (attr, u, say) => '<button type="button" class="btn small line" ' + attr + '="' + esc(u.handle) + '" data-name="' + esc(u.name) + '">' + say + '</button>';
    const mine = m => ME && m.handle === ME.handle, roles = menuPairs('TeamRoles').filter(([k]) => k === 'admin' || k === 'member');
    const role = m => can || (p.roles && !mine(m)) ? '<select data-wsrole="' + esc(m.handle) + '" aria-label="' + Hx('SayRoleOf8h1x', "Role of {}", esc(m.name)) + '">' + roles.map(([k, name]) => '<option value="' + k + '"' + (m.role === k ? ' selected' : '') + '>' + name + '</option>').join('') + '</select>' : '<span class="wsrole">' + esc(menuSay('TeamRoles', m.role === 'admin' ? 'admin' : 'member')) + '</span>';
    const row = (u, about, acts) => '<li>' + face(u) + (about ? '<small class="dim">' + about + '</small>' : '') + '<span class="wsgrow"></span>' + acts + '</li>', below = p.below || [];
    // One list: the members placed in the space, the staff its connections brought in, and the people of the spaces under it,
    // each of those with the space they are in, where they are added and taken out
    const inSpace = v => spacesBy(v.id) && !spacesBy(v.id).shut ? '<button type="button" class="linkbtn" data-wsgoto="' + v.id + '">' + Hx('SayIn2tg4', "in {}", esc(v.name)) + '</button>' : Hx('SayIn2tg4', "in {}", esc(v.name));
    const twice = m => !can ? '' : (m.also ? ', ' + Hx('SayAlso2w7a', "also {}", inSpace(m.also)) : '') + (m.places ? ', <button type="button" class="linkbtn" data-wsonly="' + esc(m.handle) + '" data-name="' + esc(m.name) + '" data-role="' + esc(m.role) + '">' + (m.places === 1 ? Hx('SayAlsoIn1SpaceUnderIt5ulf', "also in 1 {space} under it") : Hx('SayAlsoInSpacesUnderIt5eng', "also in {} {spaces} under it", n(m.places))) + '</button>' : '');
    const people = p.members.map(m => row(m, '@' + esc(m.handle) + twice(m), role(m) + (mine(m) ? out('data-wsleave', m, Hx('SayLeave', "Leave")) : can ? out('data-wsremove', m, Hx('SayTakeOut', "Take out")) : ''))).join('')
      + p.staff.map(t => row(t, esc([t.job, t.how !== 'added' && t.via.length ? Tx('SayFrom372w', "from {}", t.via.map(v => '@' + v).join(', ')) : ''].filter(Boolean).join(' · ')), can ? out('data-wsstaff', t, Hx('SayTakeOut', "Take out")) : '')).join('')
    /* Then who else there is to know of: who opens it from a space above, and who is only in spaces under it and so does not, each
       a press away from being added */
    const more = (title, about, list) => list.length ? '<h3>' + title + ' <small class="dim">' + n(list.length) + '</small></h3><p class="hint wsabout">' + about + '</p><ul class="wspeople">' + list.join('') + '</ul>' : '';
    const others = more(Hx('SayAccessFromASpaceAbove', "Access from {a space} above"), Hx('SayTheyAreInASpaceAboveThisOneSoTheyHaveAccessH8e7d', "They are in {a space} above this one, so they have access here too."), (p.above || []).map(m => row(m, inSpace(m.via), m.role === 'admin' ? '<span class="wsrole">' + esc(menuSay('TeamRoles', 'admin')) + '</span>' : '')))
      + more(Hx('SayNoAccessHereYet', "No access here yet"), Hx('SayTheyAreOnlyInSpacesUnderThisOneAddedHereThey3h4a', "They are only in {spaces} under this one. Added here, they have access to it and to every {space} under it."), below.map(m => row(m, m.places > 1 ? Hx('SayInSpacesUnderIt47ry', "in {} {spaces} under it", n(m.places)) : inSpace(m.via), can ? '<button type="button" class="btn small line" data-wsadd="' + esc(m.handle) + '" data-name="' + esc(m.name) + '">' + Hx('SayAdd', "Add") + '</button>' : '')));
    const asking = (p.asking || []).map(u => '<p class="wsask1">' + Hx('SayAskedToJoin4yt9', "{} asked to join", '<a href="/@' + esc(u.handle) + '">' + esc(u.name) + '</a>') + ' <button type="button" class="btn small" data-wsletin="' + esc(u.handle) + '">' + Hx('SayLetIn', "Let in") + '</button> ' + out('data-wsdecline', u, Hx('SayDecline', "Decline")) + '</p>').join('');
    const pick = (what, list, now, label) => '<label class="wsset"><span>' + esc(label) + '</span><select data-wssetting="' + what + '"><option value="">' + Hx('SayNoneChosen', "None chosen") + '</option>' + list.map(x => '<option value="' + esc(x.handle) + '"' + (now && now.handle === x.handle ? ' selected' : '') + '>' + esc(x.name) + '</option>').join('') + '</select></label>';
    // its time zone: none of its own, and what it then goes by; the ones the homes stand in, and the reader; and every other Mench knows (@TimeZones), by the part of the world
    const called = new Map(p.zones || []), city = z => called.get(z) || (z.split('/').slice(1).reverse().join(', ') || z).replace(/_/g, ' '), clock = z => { try { return new Date().toLocaleTimeString(undefined, { timeZone: z, hour: 'numeric', minute: '2-digit' }); } catch (e) { return ''; } };
    const zonePick = (z, label) => { const now = z.own || z.above, near = [...new Set([...(p.near || []), now, z.above, Intl.DateTimeFormat().resolvedOptions().timeZone].filter(Boolean))], parts = new Map();
      for (const x of called.keys()) if (!near.includes(x)) { const part = x.split('/')[0].replace(/_/g, ' '); parts.set(part, [...(parts.get(part) || []), x]); }
      const opts = (name, list) => !list.length ? '' : '<optgroup label="' + esc(name) + '">' + list.map(x => '<option value="' + esc(x) + '"' + (x === z.own ? ' selected' : '') + '>' + esc(city(x)) + '</option>').join('') + '</optgroup>';
      return '<label class="wsset"><span>' + esc(label) + ' <small class="dim">' + esc(clock(now)) + '</small></span><select data-wssetting="zone"><option value="">' + (z.from ? Hx('SayAsHasIt64yf', "{}, as {} has it", esc(city(z.above)), esc(z.from.name)) : Hx('SayUntilYouChooseOne5fz2', "{}, until you choose one", esc(city(z.above)))) + '</option>'
        + opts(Tx('SayTheOnesYouUseMost', "The ones you use most"), near) + [...parts].map(([name, list]) => opts(name, list)).join('') + '</select></label>'; };
    const closes = p.space.canClose && (p.space.up || p.space.closed);      // one with none above it is closed to nobody
    const add = Tx('SayAddAMemberANameOrAHandle797s', "Add {a member}: a name or {a handle}"), entities = p.entities || [];
    /* What the project decided, and what is still open in it (apps/7880042.js), each with who said it and when; and whoever runs it decides what is open with one press */
    const kept = p.settled || { decided: [], open: [] }, lines = (title, list, decide) => {      // (the newest three of each, and the others at a press)
      const one = x => '<li><span><a href="/' + esc(x.hashtag) + '">' + esc(x.title) + '</a><small class="dim">' + (x.asks ? esc(x.asks) + ' · ' : '') + esc(x.by ? x.by.name : '') + ' · ' + ago(x.time) + (x.check ? ' · ' + Hx('SayToBeCheckedSince0itz', "to be checked since {}", esc(prDay(x.check))) : '') + '</small></span>' + (decide ? '<button type="button" class="btn small line" data-wsdecide="' + esc(x.hashtag) + '">' + Hx('SayDecide', "Decide") + '</button>' : '') + '</li>', ul = some => '<ul class="wssaid">' + some.map(one).join('') + '</ul>';
      return !list.length ? '' : '<h3>' + title + ' <small class="dim">' + n(list.length) + '</small></h3>' + ul(list.slice(0, 3)) + (list.length > 3 ? '<details class="wssaidmore"><summary>' + Hx('SayMore4ihj', "{} more", n(list.length - 3)) + '</summary>' + ul(list.slice(3)) + '</details>' : ''); };
    const said = lines(Hx('SayDecided', "Decided"), kept.decided, false) + lines(Hx('SayStillOpen', "Still open"), kept.open, kept.may) || (kept.may ? '<p class="hint">' + Hx('SayWhatIsDecidedHereAndWhatIsStillOpenIsMarkedI17u8', "What is decided here, and what is still open, is marked in the menu of {a message}, an answer or {an intent}.") + '</p>' : '');
    return (w.everywhere ? '<p class="wsp wsall">' + icon('globe') + ' ' + Hx('SayThisOneStandsForTheWholePlatformATwilioAmazo8tuz', "This one stands for the whole platform. {A Twilio}, {Amazon Web Services} or {PayPal} {connection} {an administrator} assigns to it is used by every {site}, for its texts, its email and files, and its payments.") + '</p>' : '')
      + asking + said + '<h3>' + Hx('SayMembers', "{Members}") + ' <small class="dim">' + n(p.members.length) + (p.staff.length ? ' ' + Hx('SayAndStaff4ud8', "and {} staff", n(p.staff.length)) : '') + '</small>' + (can && given('MayAddTeammates') ? '<button type="button" class="btn small line" data-wsmate>' + icon('user-plus') + Hx('SayNewTeammate', "New {teammate}") + '</button>' : '') + '</h3>'
      + (can ? '<div class="wsbox"><span class="wsic">' + icon('plus') + '</span><input type="text" data-wsq="member" maxlength="' + longest('CharactersInANameLookedUp') + '" role="combobox" aria-expanded="false" aria-autocomplete="list" autocomplete="off" spellcheck="false" enterkeyhint="done" placeholder="' + esc(add) + '" aria-label="' + esc(add) + '"><ul class="sug" role="listbox" hidden></ul></div>' : '')
      + '<ul class="wspeople">' + people + '</ul>' + others + (p.reading ? '<p class="dim">' + Hx('SayReadingYourTeamFromYourConnections37aq', "Reading your team from your {connections}…") + '</p>' : '')
      + (entities.length ? '<p class="hint">' + Hx('SayPlacedInItWithNoAccountOnMenchSoNotCounted1l9k', "Placed in it with no account on {Mench}, so not counted: {}.", entities.map(u => '<a href="/@' + esc(u.handle) + '">' + esc(u.name) + '</a>' + (can ? ' <button type="button" class="linkbtn" data-wsremove="' + esc(u.handle) + '" data-name="' + esc(u.name) + '">' + Hx('SayTakeOut', "Take out") + '</button>' : '')).join(', ')) + '</p>' : '')
      + '<p class="hint">' + Hx('SayEveryoneAddedHereOpensItsIntentsItsTasksAndW3goy', "Everyone added here opens its {intents}, its {tasks} and what its {connections} bring in, and those of every {space} under it, and is on its {payroll}.") + (p.staff.length || p.off ? ' ' + Hx('SayStaffOfAConnectionHaveNoAccountAndOpenNothin9z25', "Staff of {a connection} have no account, and open nothing.") : '')
      + (p.off ? ' ' + Hx('SayMoreHaveGenieOffTurnItOnIn1ad5', "{} more have {Genie} off: turn it on in {}.", n(p.off), '<a class="at" href="' + urlOf('people') + '">' + esc(W('People')) + '</a>') : '') + '</p>'
      + (can || closes ? '<div class="wssets">' + (can ? menuChoices('TeamDefaults').map(e => e.key === 'zone' ? (p.zone ? zonePick(p.zone, e.name) : '') : e.key === 'currency' ? pick('currency', p.currencies, p.currency, e.name) : e.key === 'language' ? pick('language', p.languages, p.language, e.name) : '').join('') : '')
        + (closes ? '<label class="wsclose"><input type="checkbox" data-wsclose' + (p.space.closed ? ' checked' : '') + '> <span>' + Hx('SayClosedToTheSpacesAboveIt', "Closed to the {spaces} above it") + ' <small class="dim">' + Hx('SayTheirPeopleKeepSeeingItsNameAndHowManyAreInI586y', "Their people keep seeing its name and how many are in it, and open nothing of it. For HR or pay.") + '</small></span></label>' : '')
        + (can ? '<label class="wsclose"><input type="checkbox" data-wsshow' + (p.space.shows ? ' checked' : '') + '> <span>' + Hx('SayEverybodyMaySeeWhoIsInIt', "Everybody may see who is in it") + ' <small class="dim">' + Hx('SayWithoutThisOnlyWhoeverOpensItReadsItsListOfM06yq', "Without this, only whoever opens it reads its list of {members}.") + '</small></span></label>' : '') + '</div>' : '');
  }
  // drawn under its line while it is open, and again only when it says something else: a name being typed stays
  function spaceDraw(w, li) {
    const had = li.querySelector(':scope > .wsbody'); if (ws.open !== w.id) { if (had) had.remove(); return; }
    const html = spacePanel(w, ws.who.get(w.id)); if (had && had.wsHtml === html) return;
    const body = had || document.createElement('div'), old = body.querySelector('[data-wsq]'), typed = old ? old.value : '', on = old && document.activeElement === old;
    body.className = 'wsbody'; body.wsHtml = html; body.innerHTML = html; if (!had) li.append(body);
    const box = body.querySelector('[data-wsq]'); if (box && typed) box.value = typed; if (box && on) box.focus({ preventScroll: true });
  }
  // Who can be added: the staff its connections could bring, and the members of Mench by their name or handle (the box is the one of page.js)
  function spaceOffers(typed, w) {
    const p = ws.who.get(w.id), say = typed.trim().replace(/^@/, ''), low = spaceWords(say); if (!low || !p || !p.ok) return [];
    const inIt = h => p.members.some(m => m.handle.toLowerCase() === h.toLowerCase()), found = wsBox.for === typed.trim().replace(/\s+/g, ' ') ? wsBox.found : [];
    const staff = p.others.filter(t => spaceWords(t.name).includes(low) || t.handle.toLowerCase().includes(low)).slice(0, 5).map(t => ({ k: 'staff', ...t, about: [t.job, t.via.map(v => '@' + v).join(', ')].filter(Boolean).join(' · ') }));
    const members = found.filter(u => !inIt(u.handle)).map(u => ({ k: 'member', ...u, about: '@' + u.handle }));
    return [...members, ...staff, ...(/^[A-Za-z0-9]{2,55}$/.test(say) && !inIt(say) && ![...members, ...staff].some(o => o.handle.toLowerCase() === say.toLowerCase()) && !members.length ? [{ k: 'member', handle: say, name: '@' + say, cover: '', about: '' }] : []),
      ...(say.length > 1 && !typed.trim().startsWith('@') && given('MayAddTeammates') ? [{ k: 'mate', name: say, about: Tx('SayANewTeammateWithNoAccountYet47ko', "A new {teammate}, with no account yet") }] : [])];
  }
  const spaceIn = (w, name) => r => toast(!r.out ? Tx('SayIsIn2g9e', "{} is in {}", name, w.name) : r.out === 1 ? Tx('SayIsInAndNoLongerIn1SpaceUnderIt8y8v', "{} is in {}, and no longer in 1 {space} under it", name, w.name) : Tx('SayIsInAndNoLongerInSpacesUnderIt8q5a', "{} is in {}, and no longer in {} {spaces} under it", name, w.name, n(r.out)));
  function spaceAdd(w, o) { return spaceSave(w, () => o.k === 'staff' ? { do: 'staff', space: w.handle, person: o.handle, on: true } : { do: 'add', space: w.handle, member: o.handle, role: o.role || 'member' }, spaceIn(w, o.name), r => spacePlaces(w, o, r)); }
  /* Whoever is added opens every space under this one from here. Where they are placed in some of those already, the server says
     which (apps/5734145.js, `add`), and whether these places go is asked, with how many there are, each to be read, and what goes
     with them. Answers what is sent with it: { below: 'out' or 'keep' }, or nothing */
  function spacePlaces(w, o, r) {
    return new Promise(done => {
      const d = document.createElement('dialog'), who = '<b>' + esc(o.name) + '</b>', here = '<b>' + esc(w.name) + '</b>', go = r.places.filter(x => !x.shut), stay = r.places.filter(x => x.shut), k = go.length, runs = go.filter(x => x.role === 'admin'), pays = go.filter(x => x.pays);
      const names = list => list.map(x => esc(x.name)).join(', '), title = o.only ? Tx('SayIsInAndInSpacesUnderIt0qlc', "{} is in {} and in {spaces} under it", o.name, w.name) : Tx('SayAddTo7dl0', "Add {} to {}", o.name, w.name);
      const way = x => { const t = spacesBy(x.id), up = t ? spacesAbove(t) : [], at = up.findIndex(y => y.id === w.id); return (at > 0 ? up.slice(0, at) : []).reverse().map(y => y.name).join(' › '); };
      const line = x => '<li><span class="wsic">' + coverIcon(x.cover, 'building') + '</span><span><b>' + esc(x.name) + '</b>' + (way(x) ? '<small>' + esc(way(x)) + '</small>' : '') + '</span><small>' + esc([x.role === 'admin' ? menuSay('TeamRoles', 'admin') : '', x.pays ? Tx('SayHasAPayroll53qy', "has {a payroll}") : ''].filter(Boolean).join(', ')) + '</small></li>';
      d.className = 'sheet wsplaces'; d.setAttribute('aria-label', title);
      d.innerHTML = '<p class="q">' + esc(title) + '</p><p>' + Hx('SayInHasAccessToEverySpaceUnderIt1srz', "In {}, {} has access to every {space} under it.", here, who) + ' ' + (k === 1 ? Hx('SayTheyAreAlsoPlacedInUnderIt7h30', "They are also placed in {} under it.", '<b>' + Hx('Say1Space4p4n', "1 {space}") + '</b>') : Hx('SayTheyAreAlsoPlacedInUnderIt7h30', "They are also placed in {} under it.", '<b>' + Hx('SaySpaces41ne', "{} {spaces}", n(k)) + '</b>')) + '</p>'
        + '<ul class="wspl">' + go.map(line).join('') + '</ul>'
        + '<p class="q2">' + (k === 1 ? Hx('SayRemoveThemFromThatSpace10hx', "Remove them from that {space}?") : Hx('SayRemoveThemFromAllSpacesUnderIt90qh', "Remove them from all {} {spaces} under it?", n(k))) + '</p><p class="dim">' + Hx('SayTheyKeepAccessToAllOfItThrough3est', "They keep access to all of it through {}.", here)
        + (runs.length ? ' ' + (o.role === 'admin' ? '' : Hx('SayTheyAdministerRemovedTheyNoLongerDo6zpy', "They administer {}: removed, they no longer do.", names(runs))) : '') + (pays.length ? ' ' + Hx('SayTheyLeaveThePayrollOf78er', "They leave the {payroll} of {}.", names(pays)) : '')
        + (stay.length ? ' ' + Hx('SayIsClosedToTheSpacesAboveItSoTheirPlaceThereS9435', "{} is closed to the {spaces} above it, so their place there stays.", names(stay)) : '') + '</p>'
        + '<div class="row one"><button type="button" class="btn" data-below="out">' + (k === 1 ? Hx('SayYesRemoveThemFromIt9y7v', "Yes, remove them from it") : Hx('SayYesRemoveThemFromAll5gnl', "Yes, remove them from all {}", n(k))) + '</button>' + (o.only ? '' : '<button type="button" class="btn line" data-below="keep">' + (k === 1 ? Hx('SayNoKeepThatPlaceToo5c04', "No, keep that place too") : Hx('SayNoKeepThosePlacesToo8ew4', "No, keep those {} places too", n(k))) + '</button>') + '<button type="button" class="btn line" data-no>' + Hx('SayCancel', "Cancel") + '</button></div>';
      let said = false; const end = x => { if (said) return; said = true; d.close(); d.remove(); done(x ? { below: x } : null); };
      d.addEventListener('click', e => { const b = e.target.closest('[data-below]'); if (b) end(b.dataset.below); else if (e.target === d || e.target.closest('[data-no]')) end(''); });
      d.addEventListener('cancel', e => { e.preventDefault(); end(''); });
      document.body.appendChild(d); d.showModal(); d.querySelector('[data-no]').focus();
    });
  }
  document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('.wsbody [data-wsdecide]'); if (b) { e.preventDefault(); late('keepDecided', b.dataset.wsdecide); } });
  document.addEventListener('spacedecided', () => { const w = ws.open && spacesBy(ws.open); if (w) spaceLook(w); });
  document.addEventListener('click', async e => {
    const b = e.target.closest && e.target.closest('.wsbody :is([data-wsremove], [data-wsstaff], [data-wsleave], [data-wsletin], [data-wsdecline], [data-wsgoto], [data-wsadd], [data-wsonly])'); if (!b) return;
    e.preventDefault(); const d = b.dataset, w = spacesBy(b.closest('[data-wsid]').dataset.wsid); if (!w) return;
    if (d.wsgoto) { const to = spacesBy(d.wsgoto); if (!to || to.shut) return; ws.open = to.id; spacesAt(); spaceLook(to); return spacesShow(to); }
    if (d.wsadd || d.wsonly) { b.disabled = true; return void spaceAdd(w, { k: 'member', handle: d.wsadd || d.wsonly, name: d.name, role: d.role, only: !!d.wsonly }).then(() => { b.disabled = false; }); }
    if (d.wsletin) { b.disabled = true; const o = { handle: d.wsletin, name: d.name || d.wsletin }; return void spaceSave(w, () => ({ do: 'letin', space: w.handle, member: d.wsletin }), () => toast(Tx('SayLetIn', "Let in")), r => spacePlaces(w, { ...o, name: r.name || o.name }, r)).then(() => { b.disabled = false; }); }
    // taking somebody out, and leaving, is asked once more
    const [q1, yes, note, body, said] = d.wsleave ? [Tx('SayLeave5rmm', "Leave {}?", w.name), Tx('SayLeave', "Leave"), Tx('SayYouStopOpeningItAndTheSpacesUnderItWhoeverRu0jk9', "You stop opening it and the {spaces} under it. Whoever runs it can add you again."), { do: 'leave' }, Tx('SayYouLeft5q6z', "You left {}", w.name)]
      : d.wsdecline ? [Tx('SayDecline6tyl', "Decline {}?", d.name), Tx('SayDecline', "Decline"), Tx('SayTheyAreNotLetInAndCanAskAgain0pw0', "They are not let in, and can ask again."), { do: 'decline', member: d.wsdecline }, Tx('SayDeclined', "Declined")]
      : [Tx('SayTakeOutOf6zo0', "Take {} out of {}?", d.name, w.name), Tx('SayTakeThemOut', "Take them out"), d.wsstaff ? Tx('SayTheyLeaveThisSpaceAndItsPayrollTheirConnecti7fq3', "They leave this {space} and its {payroll}. Their {connection} stays shared.") : Tx('SayTheyStopOpeningItAndTheSpacesUnderItAndLeave353f', "They stop opening it and the {spaces} under it, and leave its {payroll}. What they wrote stays theirs."),
        d.wsstaff ? { do: 'staff', person: d.wsstaff, on: false } : { do: 'remove', member: d.wsremove }, Tx('SayTakenOut', "Taken out")];
    if (!(await sure(q1, yes, note))) return;
    const li = b.closest('li, .wsask1'); if (li) li.classList.add('wsgone'); spaceSave(w, () => ({ ...body, space: w.handle, confirmed: true }), r => toast(said + stillSay(r))).then(() => { if (li) li.classList.remove('wsgone'); });
  });
  document.addEventListener('change', e => {
    const el = e.target.closest && e.target.closest('.wsbody [data-wssetting], .wsbody [data-wsrole], .wsbody [data-wsclose], .wsbody [data-wsshow]'), w = el && spacesBy(el.closest('[data-wsid]').dataset.wsid); if (!w) return;
    const d = el.dataset, on = el.checked;
    spaceSave(w, () => ({ space: w.handle, ...(d.wssetting ? { do: 'settings', [d.wssetting]: el.value } : d.wsrole ? { do: 'role', member: d.wsrole, role: el.value } : d.wsshow !== undefined ? { do: on ? 'show' : 'hide' } : { do: on ? 'close' : 'open' }) }),
      () => toast(d.wssetting ? Tx('SaySaved', "Saved") : d.wsrole ? Tx('SayRoleChanged', "Role changed") : d.wsshow !== undefined ? Tx('SaySaved', "Saved") : on ? Tx('SayClosedToTheSpacesAboveIt', "Closed to the {spaces} above it") : Tx('SayOpenToTheSpacesAboveIt', "Open to the {spaces} above it")));
  });
  // A new space: an entity like any other, in the same window as a new entity, written by the member who makes it and
  // placed under @Space with its maker as its first member.
  async function newSpace() {
    if (!ME) return go(loginFor());
    const cover = await late('coverField', 'nu_cover', { cover: (word('PictureOfASpace') || {}).cover, name: '' }, true);
    dialog(Tx('SayNewSpace', "New {space}"), pic('workspace', 'folder-open'),
      fl('nu_name', W('username'), '<input class="field" id="nu_name" name="name" maxlength="' + longest('CharactersInTheNameOfASpace') + '" autocomplete="off" required>')
      + fl('nu_handle', W('entityhandle'), '<div class="tagin"><span>@</span><input id="nu_handle" name="handle" data-handle data-was="" maxlength="55" autocomplete="off" autocapitalize="off" spellcheck="false"></div><span class="hsay" role="status" aria-live="polite"></span>', Hx('SayLettersAndDigitsMadeFromTheNameWhenYouMoveOn3j0l', "Letters and digits. Made from the name when you move on from it; change it if you like."))
      + cover
      + fl('nu_bio', W('EntityBio'), '<textarea class="field" id="nu_bio" name="bio" rows="3" maxlength="' + longest('CharactersInADescription') + '"></textarea>')
      + dlgEnd(Tx('SayMakeTheSpace', "Make the {space}")), { save: 'newspace' });
  }
  saves.newspace = async (form, d) => {
    const r = await post('/api/spaces', { do: 'new', name: d.get('name'), handle: d.get('handle'), cover: d.get('cover'), bio: d.get('bio') }); if (!r.ok) return r.error || '';
    $('dlg').close(); toast(Tx('SayNewSpace', "New {space}"), '/@' + r.handle, '@' + r.handle); go(appOn('tasks', '@' + r.handle));
  };
