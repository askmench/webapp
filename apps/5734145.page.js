  /* Teams (Shervin, 11 December 2026, 6:57 pm; born @Workspaces; the server's side is apps/5734145.js, and who is in a team and
     what that opens is teams.js). The teams a member opens, as a tree (below, at views.workspaces): making one, asking to join
     one, letting in who asked, its people and its settings. */
  const ws = { find: '', open: 0, add: 0 };      // open: the team whose people and settings show; add: the team a new one is being typed under
  // The teams whose subteams are folded away, in Teams and in Tasks alike, as this browser remembers them
  let teamsFolded = null;
  const teamsShut = () => { if (!teamsFolded) { let had = []; try { had = JSON.parse(stored('mench.teams.shut') || '[]'); } catch (e) { had = []; } teamsFolded = new Set((Array.isArray(had) ? had : []).map(Number)); } return teamsFolded; };
  const teamsFold = (id, shut) => { const s = teamsShut(); if (shut) s.add(id); else s.delete(id); store('mench.teams.shut', s.size ? JSON.stringify([...s].slice(-300)) : null); };
  // The teams as the list was last read, by id; and whether one stands under another
  const teamsBy = id => (wsSeen && wsSeen.list || []).find(w => w.id === Number(id)) || null;
  const teamsUnder = (w, top) => { for (let x = teamsBy(w.under); x; x = teamsBy(x.under)) if (x.id === top.id) return true; return false; };
  // Whether `w` may be put under `to` (null: at the top) by this member: they run the team it leaves (at the top, the team
  // itself) and the one it joins; never under itself or its own subteams, and no deeper than the ledger allows with the
  // subteams it brings along
  const teamsMoves = w => !!w && (w.level > 1 ? !!(teamsBy(w.under) || {}).runs : !!w.runs);
  const teamsFits = (w, to) => teamsMoves(w) && (to ? !!to.runs && to.id !== w.id && to.id !== w.under && !teamsUnder(to, w) && to.level + 1 + w.below <= (wsSeen.deepest || 5) : w.level > 1);
  const wsOthers = new Map();      // by team: the staff it could take (the one Add box looks a name up among them)
  // One team's settings and people (apps/5734145.js one, apps/7687070.js projectView). Who runs it changes them; everyone in it sees them.
  function wsPanel(p) {
    if (!p) return '<div class="wspanel"><p class="dim">' + Hx('SayLoading7x3t', "Loading…") + '</p></div>';
    if (!p.ok) return '<div class="wspanel"><p class="bad">' + esc(p.error || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again")) + '</p></div>';
    const h = esc(p.project.handle), can = p.runs, dis = can ? '' : ' disabled';
    const pick = (what, list, now, label) => '<label class="wsset"><span>' + esc(label) + '</span><select data-wssetting="' + what + '" data-ws="' + h + '"' + dis + '><option value="">' + Hx('SayNoneChosen', "None chosen") + '</option>'
      + list.map(x => '<option value="' + esc(x.handle) + '"' + (now && now.handle === x.handle ? ' selected' : '') + '>' + esc(x.name) + '</option>').join('') + '</select></label>';
    // where it stands among the teams: the same as dragging its line onto another, for a keyboard
    const me = teamsBy(p.project.id), tos = teamsMoves(me) ? wsSeen.list.filter(x => x.id === me.under || teamsFits(me, x)) : [];
    const place = !teamsMoves(me) ? '' : '<label class="wsset"><span>' + Hx('SayUnder', "Under") + '</span><select data-wsunder="' + h + '"><option value="">' + Hx('SayNoTeamAtTheTop4rcy', "No team: at the top") + '</option>'
      + tos.map(x => '<option value="' + esc(x.handle) + '"' + (x.id === me.under ? ' selected' : '') + '>' + '\u00a0\u00a0'.repeat(x.depth) + esc(x.name) + '</option>').join('') + '</select></label>';
    const defaults = '<div class="wsgrp"><h3>' + Hx('SayDefaults', "Defaults") + '</h3><div class="wssets">' + place + menuChoices('TeamDefaults').map(e => e.key === 'currency' ? pick('currency', p.currencies, p.currency, e.name) : pick('language', p.languages, p.language, e.name)).join('') + '</div>'
      + '<p class="hint">' + Hx('SayPayrollPaysThisTeamsPeopleInItsCurrency5kn0', "Payroll pays this team's people in its currency.") + '</p></div>';
    const roleOf = m => can ? '<select data-wsrole="' + esc(m.handle) + '" data-ws="' + h + '" aria-label="' + Hx('SayRoleOf8h1x', "Role of {}", esc(m.name)) + '">' + menuPairs('TeamRoles').filter(([k]) => k === 'admin' || k === 'member').map(([k, name]) => '<option value="' + k + '"' + (m.role === k ? ' selected' : '') + '>' + name + '</option>').join('') + '</select>'
      : '<span class="wsrole">' + esc(menuSay('TeamRoles', m.role === 'admin' ? 'admin' : 'member')) + '</span>';
    // One list of members (Shervin, 15 December 2026, 8:25 am: "I'm not sure what the difference is between team and members ...
    // they should be the same ... a simple list where I get to see the current ones, remove them, or add new ones"): the Mench
    // members placed in the project and the team users its connections brought in, together. One box adds either.
    wsOthers.set(p.project.handle.toLowerCase(), p.others || []);
    const mine = m => ME && m.handle === ME.handle;            // one's own line: leaving is one's own to do
    const takeOut = (attr, x) => mine(x) ? '<button type="button" class="btn small line" data-wsleave="' + h + '" data-wname="' + esc(p.project.name) + '">' + Hx('SayLeave', "Leave") + '</button>' : can ? '<button type="button" class="btn small line" ' + attr + ' data-ws="' + h + '" data-name="' + esc(x.name) + '" data-wname="' + esc(p.project.name) + '">' + Hx('SayTakeOut', "Take out") + '</button>' : '';
    const from = t => t.how === 'added' || !t.via.length ? '' : '<small class="dim">' + Hx('SayFrom372w', "from {}", esc(t.via.map(v => '@' + v).join(', '))) + '</small>';
    const label = t => esc(t.name) + (p.others.filter(o => o.name.toLowerCase() === t.name.toLowerCase()).length > 1 ? ' @' + esc(t.handle) : '');
    // The teams under it, each with how many it holds; and with its own members, those of the teams under it, each said
    // with the team they are in (Shervin, 18 December 2026, 5:50 am: "show both the subteams and the members within that
    // team ... If they're only belonging to a subteam, they would still show up as a member of the parent team"). Those
    // are added and taken out in their own team, so their rows have no controls here.
    const below = p.below || [], kids = p.subteams || [];
    const subs = !kids.length ? '' : '<div class="wsgrp"><h3>' + Hx('SayTeamsUnderIt', "Teams under it") + ' <small class="dim">' + n(kids.length) + '</small></h3><div class="wssubs">'
      + kids.map(t => '<button type="button" class="pfchip" data-wsgoto="' + t.id + '">' + coverIcon(t.cover, 'building') + '<b>' + esc(t.name) + '</b><small class="dim">' + n(t.members) + '</small></button>').join('') + '</div></div>';
    const members = subs + '<div class="wsgrp"><h3>' + Hx('SayMembers', "Members") + ' <small class="dim">' + n(p.members.length + below.length) + (p.team.length ? ' ' + Hx('SayAndStaff4ud8', "and {} staff", n(p.team.length)) : '') + '</small></h3><ul class="wspeople">'
      + p.members.map(m => '<li><span class="wsic">' + coverIcon(m.cover, 'user') + '</span><a href="/@' + esc(m.handle) + '">' + esc(m.name) + '</a><small class="dim">@' + esc(m.handle) + '</small><span class="wsgrow"></span>' + roleOf(m)
        + takeOut('data-wsremove="' + esc(m.handle) + '"', m) + '</li>').join('')
      + p.team.map(t => '<li><span class="wsic">' + icon('user') + '</span><a href="/@' + esc(t.handle) + '">' + esc(t.name) + '</a>' + (t.job ? '<small class="dim">' + esc(t.job) + '</small>' : '') + '<span class="wsgrow"></span>' + from(t)
        + takeOut('data-wsteam="' + esc(t.handle) + '" data-on="false"', t) + '</li>').join('')
      + below.map(m => '<li><span class="wsic">' + coverIcon(m.cover, 'user') + '</span><a href="/@' + esc(m.handle) + '">' + esc(m.name) + '</a><small class="dim">@' + esc(m.handle) + '</small><span class="wsgrow"></span><small class="dim">' + Hx('SayIn2tg4', "in {}", esc(m.via.name)) + '</small></li>').join('') + '</ul>'
      + (p.reading ? '<p class="dim">' + Hx('SayReadingYourTeamFromYourConnections37aq', "Reading your team from your connections…") + '</p>' : '')
      + (can ? '<form class="wsform wsaddm" data-wsadd="' + h + '" autocomplete="off"><input name="member" maxlength="80" required list="wsdl-' + h + '" placeholder="' + Hx('SayAddAMemberANameOrAHandle797s', "Add a member: a name or a handle") + '" aria-label="' + Hx('SayNameOrHandleOfTheMemberToAdd', "Name or handle of the member to add") + '">'
        + '<datalist id="wsdl-' + h + '">' + p.others.map(t => '<option value="' + label(t) + '">' + esc([t.job, t.via.map(v => '@' + v).join(', ')].filter(Boolean).join(' · ')) + '</option>').join('') + '</datalist><button class="btn small">' + Hx('SayAdd', "Add") + '</button></form>' : '')
      + ((p.sources || []).length ? '<p class="hint">' + Hx('SayPlacedInItWithNoAccountOnMenchSoNotCounted1l9k', "Placed in it with no account on Mench, so not counted: {}.", p.sources.map(u => '<a href="/@' + esc(u.handle) + '">' + esc(u.name) + '</a>' + (can ? ' <button type="button" class="linkbtn" data-wsremove="' + esc(u.handle) + '" data-ws="' + h + '" data-name="' + esc(u.name) + '" data-wname="' + esc(p.project.name) + '">' + Hx('SayTakeOut', "Take out") + '</button>' : '')).join(', ')) + '</p>' : '')
      + (p.asking || []).map(u => '<p class="wsask1">' + Hx('SayAskedToJoin4yt9', "{} asked to join", '<a href="/@' + esc(u.handle) + '">' + esc(u.name) + '</a>') + ' <button type="button" class="btn small" data-wsletin="' + h + '" data-member="' + esc(u.handle) + '">' + Hx('SayLetIn', "Let in") + '</button> <button type="button" class="btn small line" data-wsdecline="' + h + '" data-member="' + esc(u.handle) + '" data-name="' + esc(u.name) + '">' + Hx('SayDecline', "Decline") + '</button></p>').join('')
      + '<p class="hint">' + Hx('SayEveryoneAddedHereOpensThisTeamsNotesItsTasks3vi8', "Everyone added here opens this team's notes, its tasks and what its connections bring in, and is on its payroll. The staff of a connection shared with it join its payroll by themselves once Genie is on for them. They have no account, and open nothing.")
      + (p.off ? ' ' + Hx('SayMoreHaveGenieOffTurnItOnIn1ad5', "{} more have Genie off: turn it on in {}.", n(p.off), '<a class="at" href="' + urlOf('people') + '">' + esc(W('People')) + '</a>') : '')
      + (kids.length ? ' ' + Hx('SayWhoeverIsAddedHereOpensEveryTeamUnderItTheMe0p6e', "Whoever is added here opens every team under it. The members of the teams under it are listed here too, and open nothing of this team but the notes kept to it; payroll pays those added here.") : '')
      + (can ? ' ' + Hx('SayItsAdministratorsChangeTheTeamItsPeopleAndIt6mci', "Its administrators change the team, its people and its payroll, and those of every team under it.") : '') + '</p></div>'
      + (p.project.canClose ? '<label class="wsclose"><input type="checkbox" data-wsclose="' + h + '"' + (p.project.closed ? ' checked' : '') + '> <span>' + Hx('SayClosedToTheTeamsAboveIt', "Closed to the teams above it") + ' <small class="dim">' + Hx('SayTheirPeopleKeepSeeingItsNameAndHowManyAreInI586y', "Their people keep seeing its name and how many are in it, and open nothing of it. For HR or pay.") + '</small></span></label>' : '');
    return '<div class="wspanel">' + (can ? defaults : '') + members + '</div>';      // its settings are shown to who can change them
  }
  // taken out of one team, they may still be in one above it (and open it from there) or under it: said, so nobody is surprised
  const stillSay = r => r && r.still && r.still.length ? '. ' + Tx('SayStillIn66hv', "Still in {}", r.still.map(t => t.name).join(', ')) : '';
  document.addEventListener('change', async e => {
    const c = e.target.closest && e.target.closest('[data-wsclose]'); if (!c) return;
    c.disabled = true; const on = c.checked, r = await post('/api/teams', { do: on ? 'close' : 'open', workspace: c.dataset.wsclose }).catch(() => null);
    if (!r || !r.ok) { c.checked = !on; c.disabled = false; return teamsSaid(r); }
    toast(on ? Tx('SayClosedToTheTeamsAboveIt', "Closed to the teams above it") : Tx('SayOpenToTheTeamsAboveIt', "Open to the teams above it")); teamsAgain();
  });
  document.addEventListener('click', async e => {
    if (!e.target.closest) return;
    const open = e.target.closest('[data-wsopen]'); if (open && !e.target.closest('a, button:not(.wsct), input')) { e.preventDefault(); const id = Number(open.dataset.wsopen); ws.open = ws.open === id ? 0 : id; return render(); }
    const rm = e.target.closest('[data-wsremove]'), out = e.target.closest('[data-wsteam]'), bye = e.target.closest('[data-wsleave]'), btn = rm || out || bye; if (!btn) return;
    e.preventDefault();
    if (bye) {
      if (!(await sure(Tx('SayLeave5rmm', "Leave {}?", bye.dataset.wname), Tx('SayLeave', "Leave"), Tx('SayYouStopOpeningItAndTheTeamsUnderItWhoeverRun1p0v', "You stop opening it and the teams under it. Whoever runs it can add you again.")))) return;
      bye.disabled = true; const r = await post('/api/teams', { do: 'leave', workspace: bye.dataset.wsleave, confirmed: true }).catch(() => null);
      if (!r || !r.ok) { bye.disabled = false; return teamsSaid(r); }
      ws.open = 0; toast(Tx('SayYouLeft5q6z', "You left {}", bye.dataset.wname) + stillSay(r)); return teamsAgain();
    }
    // taking someone out is asked once more
    if (!(await sure(Tx('SayTakeOutOf6zo0', "Take {} out of {}?", btn.dataset.name, btn.dataset.wname), Tx('SayTakeThemOut', "Take them out"), rm ? Tx('SayTheyStopOpeningItAndTheTeamsUnderItAndLeaveI2w3q', "They stop opening it and the teams under it, and leave its payroll. What they wrote stays theirs.") : Tx('SayTheyLeaveThisTeamAndItsPayrollTheirConnectio0hrt', "They leave this team and its payroll. Their connection stays shared.")))) return;
    btn.disabled = true;
    const r = await post('/api/teams', rm ? { do: 'remove', workspace: btn.dataset.ws, member: btn.dataset.wsremove, confirmed: true } : { do: 'team', workspace: btn.dataset.ws, person: btn.dataset.wsteam, on: false, confirmed: true }).catch(() => null);
    if (!r || !r.ok) { btn.disabled = false; return toast((r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again")); }
    toast(Tx('SayTakenOut', "Taken out") + stillSay(r)); teamsAgain();
  });
  document.addEventListener('change', async e => {
    if (!e.target.closest) return;
    const set = e.target.closest('[data-wssetting]'), role = e.target.closest('[data-wsrole]'), add = e.target.closest('[data-wsteamadd]'), el = set || role || add;
    if (!el || (add && !add.value)) return;
    el.disabled = true;
    const body = set ? { do: 'settings', workspace: set.dataset.ws, [set.dataset.wssetting]: set.value } : role ? { do: 'role', workspace: role.dataset.ws, member: role.dataset.wsrole, role: role.value } : { do: 'team', workspace: add.dataset.wsteamadd, person: add.value, on: true };
    const r = await post('/api/teams', body).catch(() => null);
    if (!r || !r.ok) { el.disabled = false; toast((r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again")); return render(); }
    toast(set ? Tx('SaySaved', "Saved") : role ? Tx('SayRoleChanged', "Role changed") : Tx('SayAdded', "Added")); wsSeen = null; render();
  });
  document.addEventListener('submit', async e => {
    const f = e.target.closest && e.target.closest('[data-wsadd]'); if (!f) return;
    e.preventDefault(); const b = f.querySelector('button'); b.disabled = true;
    const v = f.elements.member.value.trim(), low = v.replace(/^@/, '').toLowerCase(), others = wsOthers.get(String(f.dataset.wsadd).toLowerCase()) || [];
    const t = others.find(x => x.handle.toLowerCase() === low || v.toLowerCase().endsWith(' @' + x.handle.toLowerCase())) || others.find(x => x.name.toLowerCase() === v.toLowerCase());
    const r = await post('/api/teams', t ? { do: 'team', workspace: f.dataset.wsadd, person: t.handle, on: true } : { do: 'add', workspace: f.dataset.wsadd, member: v, role: 'member' }).catch(() => null);
    if (!r || !r.ok) { b.disabled = false; return toast((r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again")); }
    toast(Tx('SayAdded', "Added")); wsSeen = null; render();
  });
  /* Teams (Shervin, 18 December 2026, 5:39 and 5:41 am): "remove the connector section. Just focus on the Teams and make it so
     that a user can hierarchically manage the Teams by dropping them into one another, quickly adding a team that just gets
     added on the spot, having a quick edit button that opens up the modal of the user ... Make each team line a little bit
     more compact ... up to, let's say, 5 levels of hierarchy". And: "when the user is the admin of the team, they get to
     reorganize and rename. If a user is just a member ... they can just see the teams"; "make an existing user into a team
     by just referencing and using the @ sign". The server says of each team whether this member runs it (`runs`): only then
     does its line have a grip, a plus and a pen. */
  views.workspaces = async () => {
    document.title = W('Workspaces') + ' | ' + SITE.name;
    if (!ME) return signInFirst();
    const r = await get('/api/teams' + (ws.find ? '?find=' + encodeURIComponent(ws.find) : ''));
    if (!r || !r.ok) return appHead('Workspaces') + empty(Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"), (r && r.error) || '');
    wsSeen = r;
    // a team opened by its address (/teams?team=Handle), as Tasks links to its people
    const asked = new URLSearchParams(location.search).get('team'), want = asked ? r.list.find(w => w.handle.toLowerCase() === asked.toLowerCase() && !w.shut) : null;
    if (asked) { history.replaceState(null, '', location.pathname); if (want) { ws.open = want.id; for (let x = teamsBy(want.under); x; x = teamsBy(x.under)) teamsFold(x.id, false); } }
    if (ws.open && !r.list.some(w => w.id === ws.open)) ws.open = 0;
    if (ws.add && !r.list.some(w => w.id === ws.add && w.runs)) ws.add = 0;
    const openW = ws.open ? teamsBy(ws.open) : null;
    const opened = openW ? await get('/api/teams/project?project=' + encodeURIComponent(openW.handle)).catch(() => null) : null;
    const hid = w => { for (let x = teamsBy(w.under); x; x = teamsBy(x.under)) if (teamsShut().has(x.id)) return true; return false; };      // folded away with a team above it
    const say = here => Hx('SayNewTeamUnderOrHandle3fl4', "New team under {}, or @handle", esc(here.name));
    const addRow = w => '<li class="wsr wsaddr" style="--d:' + (w.depth + 1) + '"><form class="wsquick" data-wsnew data-under="' + esc(w.handle) + '" autocomplete="off"><span class="wsic">' + icon('plus') + '</span>'
      + '<input name="name" maxlength="60" required autocapitalize="words" placeholder="' + say(w) + '" aria-label="' + say(w) + '"><button class="btn small">' + Hx('SayAdd', "Add") + '</button>'
      + '<button type="button" class="pmsib" data-wsaddx aria-label="' + Hx('SayCancel', "Cancel") + '">' + icon('circle-xmark') + '</button></form></li>';
    // One line a team, drawn in by how far under other teams it is. Who runs it carries it by its grip (or from anywhere on
    // the line with a mouse) onto another team, adds a team under it with the plus, and changes its name with the pen.
    const row = w => {
      if (hid(w)) return '';
      const meta = (w.members === 1 ? Tx('Say1Member437x', "1 member") : Tx('SayMembers2ptg', "{} members", n(w.members))) + (w.staff ? ', ' + Tx('SayStaff5km7', "{} staff", n(w.staff)) : '');
      const on = ws.open === w.id, asks = w.asking || 0, shut = teamsShut().has(w.id), full = w.level >= (r.deepest || 5);
      const what = w.runs ? Tx('SaySettingsAndPeople', "Settings and people") : Tx('SayPeople', "People");
      const fold = w.kids ? '<button type="button" class="wstw" data-wsfold="' + w.id + '" aria-expanded="' + !shut + '" aria-label="' + (shut ? Hx('SayShowTheTeamsUnder1htd', "Show the {} teams under {}", n(w.kids), esc(w.name)) : Hx('SayHideTheTeamsUnder0ivb', "Hide the teams under {}", esc(w.name))) + '">' + icon(shut ? 'chevron-right' : 'chevron-down') + '</button>' : '<span class="wstw" aria-hidden="true"></span>';
      const line = '<div class="wsl1"' + (w.shut ? '' : ' data-wsopen="' + w.id + '"') + '>'
        + (teamsMoves(w) ? '<button type="button" class="wsgrip" data-wsgrip aria-label="' + Hx('SayMoveDragItOntoTheTeamItGoesUnder4pl3', "Move {}: drag it onto the team it goes under", esc(w.name)) + '"></button>' : '<span class="wsgrip" aria-hidden="true"></span>') + fold
        + '<span class="wsic">' + coverIcon(w.cover, 'building') + '</span>'
        + '<span class="wst"><b>' + esc(w.name) + '</b><small class="dim wsh">@' + esc(w.handle) + '</small><small class="dim">' + esc(meta) + (shut && w.kids ? ' · ' + esc(w.kids === 1 ? Tx('Say1TeamUnderIt0i8a', "1 team under it") : Tx('SayTeamsUnderIt4rq7', "{} teams under it", n(w.kids))) : '') + '</small></span>'
        + (w.everywhere ? '<span class="wsglobe" title="' + esc(Tx('SayThisOneStandsForTheWholePlatform', "This one stands for the whole platform")) + '">' + icon('globe') + '</span>' : '')
        + (w.closed ? '<span class="wsglobe" title="' + esc(w.shut ? Tx('SayClosedToTheTeamsAboveItAndSoToYou2w03', "Closed to the teams above it, and so to you") : Tx('SayClosedToTheTeamsAboveIt', "Closed to the teams above it")) + '">' + icon('lock') + '</span>' : '')
        + (asks ? '<span class="wsasks">' + (asks === 1 ? Hx('Say1AsksToJoin5xvo', "1 asks to join") : Hx('SayAskToJoin7lqy', "{} ask to join", n(asks))) + '</span>' : '')
        + (w.runs && !full ? '<button type="button" class="pmsib wsdo" data-wsaddunder="' + w.id + '" title="' + Hx('SayAddATeamUnderIt', "Add a team under it") + '" aria-label="' + Hx('SayAddATeamUnder83lz', "Add a team under {}", esc(w.name)) + '">' + icon('plus') + '</button>' : '')
        + (w.runs ? '<button type="button" class="pmsib wsdo" data-wsedit="' + esc(w.handle) + '" title="' + Hx('SayEdit', "Edit") + '" aria-label="' + Hx('SayEdit9u9z', "Edit {}", esc(w.name)) + '">' + icon('pen') + '</button>' : '')
        + (w.shut ? '<span class="wsct" aria-hidden="true"></span>' : '<button type="button" class="pmsib wsct" aria-expanded="' + on + '" title="' + esc(what) + '" aria-label="' + esc(what + ': ' + w.name) + '">' + icon(on ? 'chevron-up' : 'chevron-down') + '</button>')
        + '</div>';
      const body = !on ? '' : '<div class="wsbody">'
        + (w.everywhere ? '<small class="wsp wsall">' + icon('globe') + ' ' + Hx('SayThisOneStandsForTheWholePlatformATwilioAmazo8tuz', "This one stands for the whole platform. A Twilio, Amazon Web Services or PayPal connection an administrator assigns to it is used by every site, for its texts, its email and files, and its payments.") + '</small>' : '')
        + wsPanel(opened)
        + '</div>';
      return '<li class="wsr' + (on ? ' open' : '') + (teamsMoves(w) ? ' wsmine' : '') + '"' + ' data-wsid="' + w.id + '"' + ' style="--d:' + (w.depth || 0) + '">' + line + body + '</li>'
        + (ws.add === w.id ? addRow(w) : '');
    };
    const hint = Tx('SayNewTeamOrHandleToMakeASourceATeam2p6j', "New team, or @handle to make a source a team");
    const quick = '<form class="wsquick wsqtop" data-wsnew autocomplete="off"><span class="wsic">' + icon('plus') + '</span><input name="name" maxlength="60" required autocapitalize="words" placeholder="' + esc(hint) + '" aria-label="' + esc(hint) + '"><button class="btn small">' + Hx('SayAdd', "Add") + '</button></form>';
    const runsAny = r.list.some(w => w.runs), found = r.found || [];
    const yours = quick + '<div class="wstop" data-wstop hidden>' + Hx('SayDropHereToPutItAtTheTop', "Drop here to put it at the top") + '</div><ul class="wsl wstree">' + r.list.map(row).join('') + '</ul>'
      + '<p class="hint pad">' + (runsAny ? Hx('SayDragATeamYouRunOntoAnotherToPutItUnderItUpTo3yl7', "Drag a team you run onto another to put it under it, up to {} levels deep. A team counts its own members and those of the teams under it, and whoever is added to a team opens every team under it. Whoever runs a team moves it, renames it and adds teams under it, and does the same in every team under it.", n(r.deepest || 5))
        : Hx('SayWhoRunsATeamMovesItRenamesItAndAddsTeamsUnde0s9t', "Who runs a team moves it, renames it and adds teams under it.")) + '</p>';
    const join = '<h2 class="sec">' + Hx('SayJoinATeam', "Join a team") + '</h2><form class="wsform" data-wsfind autocomplete="off"><input name="find" maxlength="60" value="' + esc(ws.find) + '" placeholder="' + Hx('SaySearchTeamsByName', "Search teams by name") + '" aria-label="' + Hx('SaySearchTeamsByName', "Search teams by name") + '"><button class="btn small line">' + Hx('SaySearch', "Search") + '</button></form>'
      + (ws.find && !found.length ? '<p class="pad dim">' + Hx('SayNoTeamYouAreNotInYetIsCalledThat68qz', "No team you are not in yet is called that.") + '</p>' : '')
      + (found.length ? '<ul class="wslist found">' + found.map(w => '<li class="wsrow"><div class="wsname">' + icon('building') + '<b>' + esc(w.name) + '</b><small class="dim">@' + esc(w.handle) + '</small></div>' + (w.asked ? '<span class="wsin">' + Hx('SayAsked', "Asked") + '</span>' : '<button type="button" class="btn small" data-wsjoin="' + esc(w.handle) + '">' + Hx('SayAskToJoin', "Ask to join") + '</button>') + '</li>').join('') + '</ul>' : '')
      + (r.asked.length ? '<p class="pad dim">' + Hx('SayWaitingToBeLetIn8k14', "Waiting to be let in: {}", r.asked.map(w => esc(w.name)).join(', ')) + '</p>' : '')
      + '<p class="hint pad">' + Hx('SayWhoeverRunsATeamLetsInThoseWhoAsk67bm', "Whoever runs a team lets in those who ask.") + '</p>';
    return appHead('Workspaces') + '<div class="ws">' + yours + join + '</div>';
  };
  // after a change: the list is read again, and the teams the writing window lists are too (page/writing.js)
  const teamsAgain = () => { wsSeen = null; proj.at = 0; return render(); };
  const teamsSaid = r => toast((r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"));
  // A team put under another, or at the top (`to` null)
  async function teamsMove(w, to) {
    const r = await post('/api/teams', { do: 'move', workspace: w.handle, under: to ? to.handle : '' }).catch(() => null);
    if (!r || !r.ok) return teamsSaid(r);
    if (to) teamsFold(to.id, false);
    toast(to ? Tx('SayIsUnder1xqf', "{} is under {}", w.name, to.name) : Tx('SayIsAtTheTop0bz6', "{} is at the top", w.name)); return teamsAgain();
  }
  document.addEventListener('click', async e => {
    if (!e.target.closest) return;
    const join = e.target.closest('[data-wsjoin]'), letin = e.target.closest('[data-wsletin]'), decline = e.target.closest('[data-wsdecline]');
    const fold = e.target.closest('[data-wsfold]'), under = e.target.closest('[data-wsaddunder]'), edit = e.target.closest('[data-wsedit]'), addx = e.target.closest('[data-wsaddx]');
    if (fold) { e.preventDefault(); const id = Number(fold.dataset.wsfold); teamsFold(id, !teamsShut().has(id)); return render(); }
    if (under) { e.preventDefault(); const id = Number(under.dataset.wsaddunder); ws.add = ws.add === id ? 0 : id; teamsFold(id, false); await render(); const f = document.querySelector('.wsaddr input'); if (f) f.focus(); return; }
    if (addx) { e.preventDefault(); ws.add = 0; return render(); }
    { const to = e.target.closest('[data-wsgoto]'); if (to) { e.preventDefault(); const id = Number(to.dataset.wsgoto); for (let x = teamsBy(id); x; x = teamsBy(x.under)) if (x.id !== id) teamsFold(x.id, false); ws.open = id; return render(); } }      // a team under the one that is open: opened in its place
    // the pen: the team's own window, as for any source; what is saved there shows on its line (page/act.js)
    if (edit) { e.preventDefault(); proj.at = 0; return act('editUser', { k: 'user', user: edit.dataset.wsedit }); }
    const btn = join || letin || decline; if (!btn) return;
    e.preventDefault();
    // taking back is asked once more
    if (decline && !(await sure(Tx('SayDecline6tyl', "Decline {}?", decline.dataset.name), Tx('SayDecline', "Decline"), Tx('SayTheyAreNotLetInAndCanAskAgain0pw0', "They are not let in, and can ask again.")))) return;
    btn.disabled = true;
    const body = join ? { do: 'join', workspace: join.dataset.wsjoin } : letin ? { do: 'letin', workspace: letin.dataset.wsletin, member: letin.dataset.member }
      : { do: 'decline', workspace: decline.dataset.wsdecline, member: decline.dataset.member, confirmed: true };
    const r = await post('/api/teams', body).catch(() => null);
    if (!r || !r.ok) { btn.disabled = false; return teamsSaid(r); }
    toast(join ? Tx('SayAskedToJoin', "Asked to join") : letin ? Tx('SayLetIn', "Let in") : Tx('SayDeclined', "Declined"));
    teamsAgain();
  });
  // A team added on the spot: its line stands in the list at once, and the box is ready for the next one. A name that
  // begins with @ is a source that exists: it is made a team as it is.
  document.addEventListener('submit', async e => {
    const f = e.target.closest && e.target.closest('[data-wsnew], [data-wsfind]'); if (!f) return;
    e.preventDefault();
    if (f.matches('[data-wsfind]')) { ws.find = f.elements.find.value.trim(); return render(); }
    const typed = f.elements.name.value.trim(), ref = /^@\S+$/.test(typed), under = f.dataset.under || '', b = f.querySelector('button'); if (!typed || b.disabled) return;
    b.disabled = true;
    // its line, before the server has answered
    const ghost = document.createElement('li'); ghost.className = 'wsr wsghost'; ghost.style.setProperty('--d', under ? (f.closest('li').style.getPropertyValue('--d') || 1) : 0);
    ghost.innerHTML = '<div class="wsl1"><span class="wsgrip"></span><span class="wstw"></span><span class="wsic">' + icon('building') + '</span><span class="wst"><b>' + esc(typed) + '</b></span></div>';
    const list = document.querySelector('.wstree'); if (under) f.closest('li').before(ghost); else if (list) list.appendChild(ghost);
    const send = more => post('/api/teams', ref ? { do: 'adopt', user: typed, under, ...more } : { do: 'new', name: typed, under }).catch(() => null);
    let r = await send({});
    if (r && r.ask) { if (await sure(Tx('SayMakeATeam6sux', "Make {} a team?", typed), Tx('SayMakeItATeam', "Make it a team"), r.ask)) r = await send({ confirmed: true }); else { ghost.remove(); b.disabled = false; return; } }
    if (!r || !r.ok) { ghost.remove(); b.disabled = false; return teamsSaid(r); }
    toast(ref ? Tx('SayIsATeam3b0z', "{} is a team", typed) : Tx('SayTeamMade', "Team made"));
    await teamsAgain();
    const next = document.querySelector(under ? '.wsaddr input' : '.wsqtop input'); if (next) next.focus();
  });
  document.addEventListener('change', async e => {
    const sel = e.target.closest && e.target.closest('[data-wsunder]'); if (!sel) return;
    const w = (wsSeen && wsSeen.list || []).find(x => x.handle === sel.dataset.wsunder), to = sel.value ? wsSeen.list.find(x => x.handle === sel.value) : null; if (!w) return;
    sel.disabled = true; await teamsMove(w, to); sel.disabled = false;
  });
  /* Carrying a team onto another. With a mouse from anywhere on its line, with a finger by its grip (so the list still
     scrolls under a finger anywhere else). The team it is over says whether it would take it: no team goes under itself,
     under one of its own subteams, under a team this member does not run, or deeper than the ledger allows. Let go over
     the strip above the list, it stands at the top again. A press that carried a line is not also a click. */
  let teamsHeld = null, teamsQuiet = 0;
  const teamsDragEnd = () => { const g = teamsHeld; teamsHeld = null; if (!g) return null; cancelAnimationFrame(g.raf);
    if (g.on) { teamsQuiet = Date.now(); g.li.classList.remove('wsheld'); document.body.classList.remove('wscarry'); if (g.tag) g.tag.remove(); const top = document.querySelector('[data-wstop]'); if (top) { top.hidden = true; top.classList.remove('wsdrop'); }
      document.querySelectorAll('.wstree .wsdrop, .wstree .wsno').forEach(x => x.classList.remove('wsdrop', 'wsno')); }
    return g; };
  const teamsOver = (x, y) => { const el = document.elementFromPoint(x, y), top = el && el.closest ? el.closest('[data-wstop]') : null, li = el && el.closest ? el.closest('.wstree > .wsr[data-wsid]') : null;
    document.querySelectorAll('.wstree .wsdrop, .wstree .wsno').forEach(k => k.classList.remove('wsdrop', 'wsno')); const strip = document.querySelector('[data-wstop]'); if (strip) strip.classList.remove('wsdrop');
    teamsHeld.to = undefined;
    if (top && teamsFits(teamsHeld.w, null)) { top.classList.add('wsdrop'); teamsHeld.to = null; return; }
    const to = li && li !== teamsHeld.li ? teamsBy(li.dataset.wsid) : null; if (!to) return;
    if (teamsFits(teamsHeld.w, to)) { li.classList.add('wsdrop'); teamsHeld.to = to; } else li.classList.add('wsno'); };
  // held near the top or the foot of the window, the page moves under it
  const teamsRun = () => { if (!teamsHeld || !teamsHeld.on) return; const step = teamsHeld.y < 70 ? -8 : teamsHeld.y > innerHeight - 50 ? 8 : 0;
    if (step) { let box = teamsHeld.li.parentNode; while (box && box !== document.body && !(box.scrollHeight > box.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(box).overflowY))) box = box.parentNode;
      (box && box !== document.body ? box : document.scrollingElement).scrollTop += step; teamsOver(teamsHeld.x, teamsHeld.y); }
    teamsHeld.raf = requestAnimationFrame(teamsRun); };
  document.addEventListener('pointerdown', e => {
    if (teamsHeld || !e.target.closest || (e.pointerType === 'mouse' && e.button !== 0)) return;
    const line = e.target.closest('.wstree > .wsmine > .wsl1'); if (!line) return;
    const grip = e.target.closest('[data-wsgrip]');
    if (!grip && (e.pointerType !== 'mouse' || e.target.closest('button, a, input, select'))) return;
    const w = teamsBy(line.parentNode.dataset.wsid); if (!teamsMoves(w)) return;
    teamsHeld = { li: line.parentNode, w, id: e.pointerId, x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, on: false, to: undefined, raf: 0, tag: null };
  });
  document.addEventListener('pointermove', e => {
    if (!teamsHeld || e.pointerId !== teamsHeld.id) return;
    if (e.pointerType === 'mouse' && !(e.buttons & 1)) return void teamsDragEnd();      // the button was let go outside
    teamsHeld.x = e.clientX; teamsHeld.y = e.clientY;
    if (!teamsHeld.on) {
      if (Math.hypot(e.clientX - teamsHeld.x0, e.clientY - teamsHeld.y0) < 5) return;
      if (!document.contains(teamsHeld.li)) return void teamsDragEnd();
      teamsHeld.on = true; teamsHeld.li.classList.add('wsheld'); document.body.classList.add('wscarry');
      teamsHeld.tag = document.createElement('div'); teamsHeld.tag.className = 'wstag'; teamsHeld.tag.textContent = teamsHeld.w.name; document.body.appendChild(teamsHeld.tag);
      const top = document.querySelector('[data-wstop]'); if (top && teamsFits(teamsHeld.w, null)) top.hidden = false;
      const sel = getSelection(); if (sel) sel.removeAllRanges();
      teamsHeld.raf = requestAnimationFrame(teamsRun);
    }
    e.preventDefault();
    teamsHeld.tag.style.transform = 'translate(' + (e.clientX + 12) + 'px,' + (e.clientY + 10) + 'px)';
    teamsOver(e.clientX, e.clientY);
  }, { passive: false });
  document.addEventListener('pointerup', e => { if (!teamsHeld || e.pointerId !== teamsHeld.id) return; const g = teamsDragEnd(); if (g && g.on && g.to !== undefined) teamsMove(g.w, g.to); });
  document.addEventListener('pointercancel', e => { if (teamsHeld && e.pointerId === teamsHeld.id) teamsDragEnd(); });
  document.addEventListener('keydown', e => { if (teamsHeld && e.key === 'Escape') teamsDragEnd(); });
  document.addEventListener('click', e => { if (teamsQuiet && Date.now() - teamsQuiet < 400 && e.target.closest && e.target.closest('.wstree')) { e.preventDefault(); e.stopPropagation(); } teamsQuiet = 0; }, true);
  document.addEventListener('dragstart', e => { if (e.target.closest && e.target.closest('.wstree .wsmine > .wsl1')) e.preventDefault(); });      // a picture or a link in a line is not carried off by itself
