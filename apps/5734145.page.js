  /* Projects (Shervin, 11 December, 6:57 pm; apps/3900164.js; born @Workspaces). The projects a member belongs to, their personal one
     first: making one, asking to join one, letting in who asked, and which projects each of their connections belongs to.
     14 December 2026, 1:37 am: no project is "in use" any more ("Remove that functionality entirely, and instead just have a
     list of projects that I can add and choose from ... list all the projects in a tight, neat way"). A connection is given
     its projects when it is made; everyone in a project reads what its connections bring in.
     18 December 2026, 5:39 am: the app is the teams alone, as a tree (below, at views.workspaces); the table of connections left it. */
  const ws = { find: '', open: 0, shut: new Set(), add: 0 };      // open: the team whose people and settings show; shut: the teams whose subteams are folded away; add: the team a new one is being typed under
  // The teams as the list was last read, by id; and whether one stands under another
  const teamsBy = id => (wsSeen && wsSeen.list || []).find(w => w.id === Number(id)) || null;
  const teamsUnder = (w, top) => { for (let x = teamsBy(w.under); x; x = teamsBy(x.under)) if (x.id === top.id) return true; return false; };
  // Whether `w` may be put under `to` (null: at the top) by this member: both theirs to run, never under itself or its own
  // subteams, and no deeper than the ledger allows with the subteams it brings along
  const teamsFits = (w, to) => !!w && !!w.runs && (to ? !!to.runs && to.id !== w.id && to.id !== w.under && !teamsUnder(to, w) && to.level + 1 + w.below <= (wsSeen.deepest || 5) : w.level > 1);
  const wsOthers = new Map();      // by project: the team users it could take (the one Add box looks a name up among them)
  // One project's settings and people (apps/3900164.js project, apps/7687070.js projectView). Who runs it changes them; everyone in it sees them.
  function wsPanel(p) {
    if (!p) return '<div class="wspanel"><p class="dim">' + Hx('SayLoading7x3t', "Loading…") + '</p></div>';
    if (!p.ok) return '<div class="wspanel"><p class="bad">' + esc(p.error || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again")) + '</p></div>';
    const h = esc(p.project.handle), can = p.runs, dis = can ? '' : ' disabled';
    const pick = (what, list, now, label) => '<label class="wsset"><span>' + esc(label) + '</span><select data-wssetting="' + what + '" data-ws="' + h + '"' + dis + '><option value="">' + Hx('SayNoneChosen', "None chosen") + '</option>'
      + list.map(x => '<option value="' + esc(x.handle) + '"' + (now && now.handle === x.handle ? ' selected' : '') + '>' + esc(x.name) + '</option>').join('') + '</select></label>';
    // where it stands among the teams: the same as dragging its line onto another, for a keyboard
    const me = teamsBy(p.project.id), tos = me && me.runs ? wsSeen.list.filter(x => !x.personal && (x.id === me.under || teamsFits(me, x))) : [];
    const place = !me || !me.runs ? '' : '<label class="wsset"><span>' + Hx('SayUnder', "Under") + '</span><select data-wsunder="' + h + '"><option value="">' + Hx('SayNoTeamAtTheTop4rcy', "No team: at the top") + '</option>'
      + tos.map(x => '<option value="' + esc(x.handle) + '"' + (x.id === me.under ? ' selected' : '') + '>' + '\u00a0\u00a0'.repeat(x.depth) + esc(x.name) + '</option>').join('') + '</select></label>';
    const defaults = '<div class="wsgrp"><h3>' + Hx('SayDefaults', "Defaults") + '</h3><div class="wssets">' + place + pick('currency', p.currencies, p.currency, Tx('SayCurrency', "Currency")) + pick('language', p.languages, p.language, Tx('SayLanguage', "Language")) + '</div>'
      + '<p class="hint">' + Hx('SayPayrollPaysThisTeamsPeopleInItsCurrency5kn0', "Payroll pays this team's people in its currency.") + '</p></div>';
    const roleOf = m => m.role === 'maker' ? '<span class="wsrole">' + Hx('SayMadeIt', "Made it") + '</span>'
      : can ? '<select data-wsrole="' + esc(m.handle) + '" data-ws="' + h + '" aria-label="' + Hx('SayRoleOf8h1x', "Role of {}", esc(m.name)) + '"><option value="admin"' + (m.role === 'admin' ? ' selected' : '') + '>' + Hx('SayAdministrator', "Administrator") + '</option><option value="member"' + (m.role === 'member' ? ' selected' : '') + '>' + Hx('SayMember', "Member") + '</option></select>'
      : '<span class="wsrole">' + (m.role === 'admin' ? Hx('SayAdministrator', "Administrator") : Hx('SayMember', "Member")) + '</span>';
    // One list of members (Shervin, 15 December 2026, 8:25 am: "I'm not sure what the difference is between team and members ...
    // they should be the same ... a simple list where I get to see the current ones, remove them, or add new ones"): the Mench
    // members placed in the project and the team users its connections brought in, together. One box adds either.
    wsOthers.set(p.project.handle.toLowerCase(), p.others || []);
    const takeOut = (attr, x) => can ? '<button type="button" class="btn small line" ' + attr + ' data-ws="' + h + '" data-name="' + esc(x.name) + '" data-wname="' + esc(p.project.name) + '">' + Hx('SayTakeOut', "Take out") + '</button>' : '';
    const from = t => t.how === 'added' || !t.via.length ? '' : '<small class="dim">' + Hx('SayFrom372w', "from {}", esc(t.via.map(v => '@' + v).join(', '))) + '</small>';
    const label = t => esc(t.name) + (p.others.filter(o => o.name.toLowerCase() === t.name.toLowerCase()).length > 1 ? ' @' + esc(t.handle) : '');
    // The teams under it, each with how many it holds; and with its own members, those of the teams under it, each said
    // with the team they are in (Shervin, 18 December 2026, 5:50 am: "show both the subteams and the members within that
    // team ... If they're only belonging to a subteam, they would still show up as a member of the parent team"). Those
    // are added and taken out in their own team, so their rows have no controls here.
    const below = p.below || [], kids = p.subteams || [];
    const subs = !kids.length ? '' : '<div class="wsgrp"><h3>' + Hx('SayTeamsUnderIt', "Teams under it") + ' <small class="dim">' + n(kids.length) + '</small></h3><div class="wssubs">'
      + kids.map(t => '<button type="button" class="pfchip" data-wsgoto="' + t.id + '">' + coverIcon(t.cover, 'building') + '<b>' + esc(t.name) + '</b><small class="dim">' + n(t.members) + '</small></button>').join('') + '</div></div>';
    const members = subs + '<div class="wsgrp"><h3>' + Hx('SayMembers', "Members") + ' <small class="dim">' + n(p.members.length + p.team.length + below.length) + '</small></h3><ul class="wspeople">'
      + p.members.map(m => '<li><span class="wsic">' + coverIcon(m.cover, 'user') + '</span><a href="/@' + esc(m.handle) + '">' + esc(m.name) + '</a><small class="dim">@' + esc(m.handle) + '</small><span class="wsgrow"></span>' + roleOf(m)
        + (m.role !== 'maker' ? takeOut('data-wsremove="' + esc(m.handle) + '"', m) : '') + '</li>').join('')
      + p.team.map(t => '<li><span class="wsic">' + icon('user') + '</span><a href="/@' + esc(t.handle) + '">' + esc(t.name) + '</a>' + (t.job ? '<small class="dim">' + esc(t.job) + '</small>' : '') + '<span class="wsgrow"></span>' + from(t)
        + takeOut('data-wsteam="' + esc(t.handle) + '" data-on="false"', t) + '</li>').join('')
      + below.map(m => '<li><span class="wsic">' + coverIcon(m.cover, 'user') + '</span><a href="/@' + esc(m.handle) + '">' + esc(m.name) + '</a><small class="dim">@' + esc(m.handle) + '</small><span class="wsgrow"></span><small class="dim">' + Hx('SayIn2tg4', "in {}", esc(m.via.name)) + '</small></li>').join('') + '</ul>'
      + (p.reading ? '<p class="dim">' + Hx('SayReadingYourTeamFromYourConnections37aq', "Reading your team from your connections…") + '</p>' : '')
      + (can ? '<form class="wsform wsaddm" data-wsadd="' + h + '" autocomplete="off"><input name="member" maxlength="80" required list="wsdl-' + h + '" placeholder="' + Hx('SayAddAMemberANameOrAHandle797s', "Add a member: a name or a handle") + '" aria-label="' + Hx('SayNameOrHandleOfTheMemberToAdd', "Name or handle of the member to add") + '">'
        + '<datalist id="wsdl-' + h + '">' + p.others.map(t => '<option value="' + label(t) + '">' + esc([t.job, t.via.map(v => '@' + v).join(', ')].filter(Boolean).join(' · ')) + '</option>').join('') + '</datalist><button class="btn small">' + Hx('SayAdd', "Add") + '</button></form>' : '')
      + '<p class="hint">' + Hx('SayEveryoneHereSeesWhatThisTeamsConnectionsBrin7hy8', "Everyone here sees what this team's connections bring in and is on its payroll. The staff of a connection shared with it join by themselves once Genie is on for them.")
      + (p.off ? ' ' + Hx('SayMoreHaveGenieOffTurnItOnIn1ad5', "{} more have Genie off: turn it on in {}.", n(p.off), '<a class="at" href="' + urlOf('people') + '">' + esc(W('People')) + '</a>') : '')
      + (kids.length ? ' ' + Hx('SayWhoeverIsAddedHereOpensEveryTeamUnderItTheMe0p6e', "Whoever is added here opens every team under it. The members of the teams under it are listed here too, and open nothing of this team but the notes kept to it; payroll pays those added here.") : '')
      + (can ? ' ' + Hx('SayAdministratorsChangeTheTeamItsMembersAndItsP8xps', "Administrators change the team, its members and its payroll.") : '') + '</p></div>';
    return '<div class="wspanel">' + defaults + members + '</div>';
  }
  document.addEventListener('click', async e => {
    if (!e.target.closest) return;
    const open = e.target.closest('[data-wsopen]'); if (open && !e.target.closest('a, button:not(.wsct), input')) { e.preventDefault(); const id = Number(open.dataset.wsopen); ws.open = ws.open === id ? 0 : id; return render(); }
    const rm = e.target.closest('[data-wsremove]'), out = e.target.closest('[data-wsteam]'), btn = rm || out; if (!btn) return;
    e.preventDefault();
    // taking someone out is asked once more
    if (!(await sure(Tx('SayTakeOutOf6zo0', "Take {} out of {}?", btn.dataset.name, btn.dataset.wname), Tx('SayTakeThemOut', "Take them out"), rm ? Tx('SayTheyStopSeeingWhatItsConnectionsBringInAndLe9oep', "They stop seeing what its connections bring in, and leave its payroll.") : Tx('SayTheyLeaveThisTeamAndItsPayrollTheirConnectio0hrt', "They leave this team and its payroll. Their connection stays shared.")))) return;
    btn.disabled = true;
    const r = await post('/api/workspaces', rm ? { do: 'remove', workspace: btn.dataset.ws, member: btn.dataset.wsremove, confirmed: true } : { do: 'team', workspace: btn.dataset.ws, person: btn.dataset.wsteam, on: false, confirmed: true }).catch(() => null);
    if (!r || !r.ok) { btn.disabled = false; return toast((r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again")); }
    toast(Tx('SayTakenOut', "Taken out")); wsSeen = null; render();
  });
  document.addEventListener('change', async e => {
    if (!e.target.closest) return;
    const set = e.target.closest('[data-wssetting]'), role = e.target.closest('[data-wsrole]'), add = e.target.closest('[data-wsteamadd]'), el = set || role || add;
    if (!el || (add && !add.value)) return;
    el.disabled = true;
    const body = set ? { do: 'settings', workspace: set.dataset.ws, [set.dataset.wssetting]: set.value } : role ? { do: 'role', workspace: role.dataset.ws, member: role.dataset.wsrole, role: role.value } : { do: 'team', workspace: add.dataset.wsteamadd, person: add.value, on: true };
    const r = await post('/api/workspaces', body).catch(() => null);
    if (!r || !r.ok) { el.disabled = false; toast((r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again")); return render(); }
    toast(set ? Tx('SaySaved', "Saved") : role ? Tx('SayRoleChanged', "Role changed") : Tx('SayAdded', "Added")); wsSeen = null; render();
  });
  document.addEventListener('submit', async e => {
    const f = e.target.closest && e.target.closest('[data-wsadd]'); if (!f) return;
    e.preventDefault(); const b = f.querySelector('button'); b.disabled = true;
    const v = f.elements.member.value.trim(), low = v.replace(/^@/, '').toLowerCase(), others = wsOthers.get(String(f.dataset.wsadd).toLowerCase()) || [];
    const t = others.find(x => x.handle.toLowerCase() === low || v.toLowerCase().endsWith(' @' + x.handle.toLowerCase())) || others.find(x => x.name.toLowerCase() === v.toLowerCase());
    const r = await post('/api/workspaces', t ? { do: 'team', workspace: f.dataset.wsadd, person: t.handle, on: true } : { do: 'add', workspace: f.dataset.wsadd, member: v, role: 'member' }).catch(() => null);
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
    const r = await get('/api/workspaces' + (ws.find ? '?find=' + encodeURIComponent(ws.find) : ''));
    if (!r || !r.ok) return appHead('Workspaces') + empty(Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"), (r && r.error) || '');
    wsSeen = r;
    if (ws.open && !r.list.some(w => w.id === ws.open)) ws.open = 0;
    if (ws.add && !r.list.some(w => w.id === ws.add && w.runs)) ws.add = 0;
    const openW = ws.open ? teamsBy(ws.open) : null;
    const opened = openW ? await get('/api/workspaces/project?project=' + encodeURIComponent(openW.handle)).catch(() => null) : null;
    const who = u => '<a href="/@' + esc(u.handle) + '">' + esc(u.name) + '</a>';
    const hid = w => { for (let x = teamsBy(w.under); x; x = teamsBy(x.under)) if (ws.shut.has(x.id)) return true; return false; };      // folded away with a team above it
    const say = here => Hx('SayNewTeamUnderOrHandle3fl4', "New team under {}, or @handle", esc(here.name));
    const addRow = w => '<li class="wsr wsaddr" style="--d:' + (w.depth + 1) + '"><form class="wsquick" data-wsnew data-under="' + esc(w.handle) + '" autocomplete="off"><span class="wsic">' + icon('plus') + '</span>'
      + '<input name="name" maxlength="60" required autocapitalize="words" placeholder="' + say(w) + '" aria-label="' + say(w) + '"><button class="btn small">' + Hx('SayAdd', "Add") + '</button>'
      + '<button type="button" class="pmsib" data-wsaddx aria-label="' + Hx('SayCancel', "Cancel") + '">' + icon('circle-xmark') + '</button></form></li>';
    // One line a team, drawn in by how far under other teams it is. Who runs it carries it by its grip (or from anywhere on
    // the line with a mouse) onto another team, adds a team under it with the plus, and changes its name with the pen.
    const row = w => {
      if (!w.personal && hid(w)) return '';
      const all = w.members + (w.team || 0);
      const meta = w.personal ? Tx('SayJustYou271x', "just you") : all === 1 ? Tx('Say1Member437x', "1 member") : Tx('SayMembers2ptg', "{} members", n(all));
      const on = !w.personal && ws.open === w.id, asks = (w.asking || []).length, shut = ws.shut.has(w.id), full = w.level >= (r.deepest || 5);
      const what = w.runs ? Tx('SaySettingsAndPeople', "Settings and people") : Tx('SayPeople', "People");
      const fold = w.kids ? '<button type="button" class="wstw" data-wsfold="' + w.id + '" aria-expanded="' + !shut + '" aria-label="' + (shut ? Hx('SayShowTheTeamsUnder1htd', "Show the {} teams under {}", n(w.kids), esc(w.name)) : Hx('SayHideTheTeamsUnder0ivb', "Hide the teams under {}", esc(w.name))) + '">' + icon(shut ? 'chevron-right' : 'chevron-down') + '</button>' : '<span class="wstw" aria-hidden="true"></span>';
      const line = '<div class="wsl1"' + (w.personal ? '' : ' data-wsopen="' + w.id + '"') + '>'
        + (w.runs ? '<button type="button" class="wsgrip" data-wsgrip aria-label="' + Hx('SayMoveDragItOntoTheTeamItGoesUnder4pl3', "Move {}: drag it onto the team it goes under", esc(w.name)) + '"></button>' : '<span class="wsgrip" aria-hidden="true"></span>') + fold
        + (w.personal ? '<span class="wsic">' + icon('user') + '</span>' : '<span class="wsic">' + coverIcon(w.cover, 'building') + '</span>')
        + '<span class="wst"><b>' + esc(w.name) + '</b>' + (w.personal ? '' : '<small class="dim wsh">@' + esc(w.handle) + '</small>') + '<small class="dim">' + esc(meta) + (shut && w.kids ? ' · ' + esc(w.kids === 1 ? Tx('Say1TeamUnderIt0i8a', "1 team under it") : Tx('SayTeamsUnderIt4rq7', "{} teams under it", n(w.kids))) : '') + '</small></span>'
        + (w.everywhere ? '<span class="wsglobe" title="' + esc(Tx('SayThisOneStandsForTheWholePlatform', "This one stands for the whole platform")) + '">' + icon('globe') + '</span>' : '')
        + (asks ? '<span class="wsasks">' + (asks === 1 ? Hx('Say1AsksToJoin5xvo', "1 asks to join") : Hx('SayAskToJoin7lqy', "{} ask to join", n(asks))) + '</span>' : '')
        + (w.runs && !full ? '<button type="button" class="pmsib wsdo" data-wsaddunder="' + w.id + '" title="' + Hx('SayAddATeamUnderIt', "Add a team under it") + '" aria-label="' + Hx('SayAddATeamUnder83lz', "Add a team under {}", esc(w.name)) + '">' + icon('plus') + '</button>' : '')
        + (w.runs ? '<button type="button" class="pmsib wsdo" data-wsedit="' + esc(w.handle) + '" title="' + Hx('SayEdit', "Edit") + '" aria-label="' + Hx('SayEdit9u9z', "Edit {}", esc(w.name)) + '">' + icon('pen') + '</button>' : '')
        + (w.personal ? '<span class="wsct" aria-hidden="true"></span>' : '<button type="button" class="pmsib wsct" aria-expanded="' + on + '" title="' + esc(what) + '" aria-label="' + esc(what + ': ' + w.name) + '">' + icon(on ? 'chevron-up' : 'chevron-down') + '</button>')
        + '</div>';
      const body = !on ? '' : '<div class="wsbody">'
        + (w.everywhere ? '<small class="wsp wsall">' + icon('globe') + ' ' + Hx('SayThisOneStandsForTheWholePlatformATwilioAmazo8tuz', "This one stands for the whole platform. A Twilio, Amazon Web Services or PayPal connection an administrator assigns to it is used by every site, for its texts, its email and files, and its payments.") + '</small>' : '')
        + wsPanel(opened)
        + (w.asking && w.asking.length ? '<ul class="wsask">' + w.asking.map(u => '<li>' + Hx('SayAskedToJoin4yt9', "{} asked to join", who(u)) + ' <button type="button" class="btn small" data-wsletin="' + esc(w.handle) + '" data-member="' + esc(u.handle) + '">' + Hx('SayLetIn', "Let in") + '</button> <button type="button" class="btn small line" data-wsdecline="' + esc(w.handle) + '" data-member="' + esc(u.handle) + '" data-name="' + esc(u.name) + '">' + Hx('SayDecline', "Decline") + '</button></li>').join('') + '</ul>' : '')      // who asks to join, let in or declined here
        + '</div>';
      return '<li class="wsr' + (on ? ' open' : '') + (w.runs ? ' wsmine' : '') + '"' + (w.personal ? '' : ' data-wsid="' + w.id + '"') + ' style="--d:' + (w.depth || 0) + '">' + line + body + '</li>'
        + (ws.add === w.id ? addRow(w) : '');
    };
    const hint = Tx('SayNewTeamOrHandleToMakeASourceATeam2p6j', "New team, or @handle to make a source a team");
    const quick = '<form class="wsquick wsqtop" data-wsnew autocomplete="off"><span class="wsic">' + icon('plus') + '</span><input name="name" maxlength="60" required autocapitalize="words" placeholder="' + esc(hint) + '" aria-label="' + esc(hint) + '"><button class="btn small">' + Hx('SayAdd', "Add") + '</button></form>';
    const runsAny = r.list.some(w => w.runs);
    const yours = quick + '<div class="wstop" data-wstop hidden>' + Hx('SayDropHereToPutItAtTheTop', "Drop here to put it at the top") + '</div><ul class="wsl wstree">' + r.list.map(row).join('') + '</ul>'
      + '<p class="hint pad">' + (runsAny ? Hx('SayDragATeamYouRunOntoAnotherToPutItUnderItUpTo2q6x', "Drag a team you run onto another to put it under it, up to {} levels deep. A team counts its own members and those of the teams under it, and whoever is added to a team opens every team under it. Only who runs a team moves it, renames it or adds teams under it.", n(r.deepest || 5))
        : Hx('SayWhoRunsATeamMovesItRenamesItAndAddsTeamsUnde0s9t', "Who runs a team moves it, renames it and adds teams under it.")) + '</p>';
    const join = '<h2 class="sec">' + Hx('SayJoinATeam', "Join a team") + '</h2><form class="wsform" data-wsfind autocomplete="off"><input name="find" maxlength="60" value="' + esc(ws.find) + '" placeholder="' + Hx('SaySearchTeamsByName', "Search teams by name") + '" aria-label="' + Hx('SaySearchTeamsByName', "Search teams by name") + '"><button class="btn small line">' + Hx('SaySearch', "Search") + '</button></form>'
      + (ws.find && !r.found.length ? '<p class="pad dim">' + Hx('SayNoTeamYouAreNotInYetIsCalledThat68qz', "No team you are not in yet is called that.") + '</p>' : '')
      + (r.found.length ? '<ul class="wslist found">' + r.found.map(w => '<li class="wsrow"><div class="wsname">' + icon('building') + '<b>' + esc(w.name) + '</b><small class="dim">@' + esc(w.handle) + '</small></div>' + (w.asked ? '<span class="wsin">' + Hx('SayAsked', "Asked") + '</span>' : '<button type="button" class="btn small" data-wsjoin="' + esc(w.handle) + '">' + Hx('SayAskToJoin', "Ask to join") + '</button>') + '</li>').join('') + '</ul>' : '')
      + (r.asked.length ? '<p class="pad dim">' + Hx('SayWaitingToBeLetIn8k14', "Waiting to be let in: {}", r.asked.map(w => esc(w.name)).join(', ')) + '</p>' : '')
      + '<p class="hint pad">' + Hx('SayWhoeverMadeATeamLetsInThoseWhoAsk97ic', "Whoever made a team lets in those who ask.") + '</p>';
    return appHead('Workspaces') + '<div class="ws">' + yours + join + '</div>';
  };
  // after a change: the list is read again, and the teams the writing window lists are too (page/writing.js)
  const teamsAgain = () => { wsSeen = null; proj.at = 0; return render(); };
  const teamsSaid = r => toast((r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"));
  // A team put under another, or at the top (`to` null)
  async function teamsMove(w, to) {
    const r = await post('/api/workspaces', { do: 'move', workspace: w.handle, under: to ? to.handle : '' }).catch(() => null);
    if (!r || !r.ok) return teamsSaid(r);
    if (to) ws.shut.delete(to.id);
    toast(to ? Tx('SayIsUnder1xqf', "{} is under {}", w.name, to.name) : Tx('SayIsAtTheTop0bz6', "{} is at the top", w.name)); return teamsAgain();
  }
  document.addEventListener('click', async e => {
    if (!e.target.closest) return;
    const join = e.target.closest('[data-wsjoin]'), letin = e.target.closest('[data-wsletin]'), decline = e.target.closest('[data-wsdecline]');
    const fold = e.target.closest('[data-wsfold]'), under = e.target.closest('[data-wsaddunder]'), edit = e.target.closest('[data-wsedit]'), addx = e.target.closest('[data-wsaddx]');
    if (fold) { e.preventDefault(); const id = Number(fold.dataset.wsfold); if (ws.shut.has(id)) ws.shut.delete(id); else ws.shut.add(id); return render(); }
    if (under) { e.preventDefault(); const id = Number(under.dataset.wsaddunder); ws.add = ws.add === id ? 0 : id; ws.shut.delete(id); await render(); const f = document.querySelector('.wsaddr input'); if (f) f.focus(); return; }
    if (addx) { e.preventDefault(); ws.add = 0; return render(); }
    { const to = e.target.closest('[data-wsgoto]'); if (to) { e.preventDefault(); const id = Number(to.dataset.wsgoto); for (let x = teamsBy(id); x; x = teamsBy(x.under)) if (x.id !== id) ws.shut.delete(x.id); ws.open = id; return render(); } }      // a team under the one that is open: opened in its place
    // the pen: the team's own window, as for any source; what is saved there shows on its line (page/act.js)
    if (edit) { e.preventDefault(); proj.at = 0; return act('editUser', { k: 'user', user: edit.dataset.wsedit }); }
    const btn = join || letin || decline; if (!btn) return;
    e.preventDefault();
    // taking back is asked once more
    if (decline && !(await sure(Tx('SayDecline6tyl', "Decline {}?", decline.dataset.name), Tx('SayDecline', "Decline"), Tx('SayTheyAreNotLetInAndCanAskAgain0pw0', "They are not let in, and can ask again.")))) return;
    btn.disabled = true;
    const body = join ? { do: 'join', workspace: join.dataset.wsjoin } : letin ? { do: 'letin', workspace: letin.dataset.wsletin, member: letin.dataset.member }
      : { do: 'decline', workspace: decline.dataset.wsdecline, member: decline.dataset.member, confirmed: true };
    const r = await post('/api/workspaces', body).catch(() => null);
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
    const send = more => post('/api/workspaces', ref ? { do: 'adopt', user: typed, under, ...more } : { do: 'new', name: typed, under }).catch(() => null);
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
    const w = teamsBy(line.parentNode.dataset.wsid); if (!w || !w.runs) return;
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
