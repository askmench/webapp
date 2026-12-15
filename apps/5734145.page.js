  /* Projects (Shervin, 11 December, 6:57 pm; apps/3900164.js; born @Workspaces). The projects a member belongs to, their personal one
     first: making one, asking to join one, letting in who asked, and which projects each of their connections belongs to.
     14 December 2026, 1:37 am: no project is "in use" any more ("Remove that functionality entirely, and instead just have a
     list of projects that I can add and choose from ... list all the projects in a tight, neat way"). A connection is given
     its projects when it is made, and here after; everyone in a project reads what its connections bring in. */
  const ws = { find: '', open: '' };
  const wsOthers = new Map();      // by project: the team users it could take (the one Add box looks a name up among them)
  // One project's settings and people (apps/3900164.js project, apps/7687070.js projectView). Who runs it changes them; everyone in it sees them.
  function wsPanel(p) {
    if (!p) return '<div class="wspanel"><p class="dim">' + Hx('SayLoading7x3t', "Loading…") + '</p></div>';
    if (!p.ok) return '<div class="wspanel"><p class="bad">' + esc(p.error || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again")) + '</p></div>';
    const h = esc(p.project.handle), can = p.runs, dis = can ? '' : ' disabled';
    const pick = (what, list, now, label) => '<label class="wsset"><span>' + esc(label) + '</span><select data-wssetting="' + what + '" data-ws="' + h + '"' + dis + '><option value="">' + Hx('SayNoneChosen', "None chosen") + '</option>'
      + list.map(x => '<option value="' + esc(x.handle) + '"' + (now && now.handle === x.handle ? ' selected' : '') + '>' + esc(x.name) + '</option>').join('') + '</select></label>';
    const defaults = '<div class="wsgrp"><h3>' + Hx('SayDefaults', "Defaults") + '</h3><div class="wssets">' + pick('currency', p.currencies, p.currency, Tx('SayCurrency', "Currency")) + pick('language', p.languages, p.language, Tx('SayLanguage', "Language")) + '</div>'
      + '<p class="hint">' + Hx('SayPayrollPaysThisProjectsPeopleInItsCurrency9o1p', "Payroll pays this project's people in its currency.") + '</p></div>';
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
    const members = '<div class="wsgrp"><h3>' + Hx('SayMembers', "Members") + ' <small class="dim">' + n(p.members.length + p.team.length) + '</small></h3><ul class="wspeople">'
      + p.members.map(m => '<li><span class="wsic">' + coverIcon(m.cover, 'user') + '</span><a href="/@' + esc(m.handle) + '">' + esc(m.name) + '</a><small class="dim">@' + esc(m.handle) + '</small><span class="wsgrow"></span>' + roleOf(m)
        + (m.role !== 'maker' ? takeOut('data-wsremove="' + esc(m.handle) + '"', m) : '') + '</li>').join('')
      + p.team.map(t => '<li><span class="wsic">' + icon('user') + '</span><a href="/@' + esc(t.handle) + '">' + esc(t.name) + '</a>' + (t.job ? '<small class="dim">' + esc(t.job) + '</small>' : '') + '<span class="wsgrow"></span>' + from(t)
        + takeOut('data-wsteam="' + esc(t.handle) + '" data-on="false"', t) + '</li>').join('') + '</ul>'
      + (p.reading ? '<p class="dim">' + Hx('SayReadingYourTeamFromYourConnections37aq', "Reading your team from your connections…") + '</p>' : '')
      + (can ? '<form class="wsform wsaddm" data-wsadd="' + h + '" autocomplete="off"><input name="member" maxlength="80" required list="wsdl-' + h + '" placeholder="' + Hx('SayAddAMemberANameOrAHandle797s', "Add a member: a name or a handle") + '" aria-label="' + Hx('SayNameOrHandleOfTheMemberToAdd', "Name or handle of the member to add") + '">'
        + '<datalist id="wsdl-' + h + '">' + p.others.map(t => '<option value="' + label(t) + '">' + esc([t.job, t.via.map(v => '@' + v).join(', ')].filter(Boolean).join(' · ')) + '</option>').join('') + '</datalist><button class="btn small">' + Hx('SayAdd', "Add") + '</button></form>' : '')
      + '<p class="hint">' + Hx('SayEveryoneHereSeesWhatThisProjectsConnectionsB0ifw', "Everyone here sees what this project's connections bring in and is on its payroll. The team users of a connection shared with it join by themselves once Genie is on for them.")
      + (p.off ? ' ' + Hx('SayMoreHaveGenieOffTurnItOnIn1ad5', "{} more have Genie off: turn it on in {}.", n(p.off), '<a class="at" href="' + urlOf('people') + '">' + esc(W('People')) + '</a>') : '')
      + (can ? ' ' + Hx('SayAdministratorsChangeTheProjectItsMembersAndI07fg', "Administrators change the project, its members and its payroll.") : '') + '</p></div>';
    return '<div class="wspanel">' + defaults + members + '</div>';
  }
  document.addEventListener('click', async e => {
    if (!e.target.closest) return;
    const open = e.target.closest('[data-wsopen]'); if (open && !e.target.closest('a, button[data-wsletin], button[data-wsdecline]')) { e.preventDefault(); ws.open = ws.open === open.dataset.wsopen ? '' : open.dataset.wsopen; return render(); }
    const rm = e.target.closest('[data-wsremove]'), out = e.target.closest('[data-wsteam]'), btn = rm || out; if (!btn) return;
    e.preventDefault();
    // taking someone out is asked once more
    if (!(await sure(Tx('SayTakeOutOf6zo0', "Take {} out of {}?", btn.dataset.name, btn.dataset.wname), Tx('SayTakeThemOut', "Take them out"), rm ? Tx('SayTheyStopSeeingWhatItsConnectionsBringInAndLe9oep', "They stop seeing what its connections bring in, and leave its payroll.") : Tx('SayTheyLeaveThisProjectAndItsPayrollTheirConnec065n', "They leave this project and its payroll. Their connection stays shared.")))) return;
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
  views.workspaces = async () => {
    document.title = W('Workspaces') + ' | ' + SITE.name;
    if (!ME) return signInFirst();
    const r = await get('/api/workspaces' + (ws.find ? '?find=' + encodeURIComponent(ws.find) : ''));
    if (!r || !r.ok) return appHead('Workspaces') + empty(Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"), (r && r.error) || '');
    wsSeen = r;
    // a project opened for its settings: its people and roles, its default currency and language, and its team (Shervin, 14 December 2026, 4:37 and 4:44 pm)
    if (ws.open && !r.list.some(w => w.handle === ws.open && !w.personal)) ws.open = '';
    const opened = ws.open ? await get('/api/workspaces/project?project=' + encodeURIComponent(ws.open)).catch(() => null) : null;
    const who = u => '<a href="/@' + esc(u.handle) + '">' + esc(u.name) + '</a>';
    // One line a project (Shervin, 15 December 2026, 8:12 am: "each project listed on only one line ... simply do an expand and
    // minimize, where you naturally expand into the settings"): its picture, its name, how many members and connections, who
    // asks to join, and a chevron on the right. Opened, it shows its people, its settings and team, and who asks to join.
    const row = w => {
      const all = w.members + (w.team || 0);      // its members and the team users of its connections, one list (15 December 2026)
      const meta = [w.personal ? Tx('SayJustYou271x', "just you") : all === 1 ? Tx('Say1Member437x', "1 member") : Tx('SayMembers2ptg', "{} members", n(all)),
        w.connections === 1 ? Tx('Say1Connection6h2b', "1 connection") : Tx('SayConnections8lre', "{} connections", n(w.connections))];
      const on = !w.personal && ws.open === w.handle, asks = (w.asking || []).length;
      const what = w.runs ? Tx('SaySettingsAndPeople', "Settings and people") : Tx('SayPeople', "People");
      const line = '<div class="wsl1"' + (w.personal ? '' : ' data-wsopen="' + esc(w.handle) + '"') + '>'
        + (w.personal ? '<span class="wsic">' + icon('user') + '</span>' : '<span class="wsic">' + coverIcon(w.cover, 'building') + '</span>')
        + '<span class="wst"><b>' + esc(w.name) + '</b>' + (w.personal ? '' : '<small class="dim wsh">@' + esc(w.handle) + '</small>') + '<small class="dim">' + esc(meta.join(' · ')) + '</small></span>'
        + (w.everywhere ? '<span class="wsglobe" title="' + esc(Tx('SayThisOneStandsForTheWholePlatform', "This one stands for the whole platform")) + '">' + icon('globe') + '</span>' : '')
        + (asks ? '<span class="wsasks">' + (asks === 1 ? Hx('Say1AsksToJoin5xvo', "1 asks to join") : Hx('SayAskToJoin7lqy', "{} ask to join", n(asks))) + '</span>' : '')
        + (w.personal ? '<span class="wsct" aria-hidden="true"></span>' : '<button type="button" class="pmsib wsct" aria-expanded="' + on + '" title="' + esc(what) + '" aria-label="' + esc(what + ': ' + w.name) + '">' + icon(on ? 'chevron-up' : 'chevron-down') + '</button>')
        + '</div>';
      const body = !on ? '' : '<div class="wsbody">'
        + (w.people && w.people.length > 1 ? '<small class="wsp dim">' + w.people.slice(0, 12).map(who).join(', ') + (w.members > 12 ? ' ' + Hx('SayAndMore9k2r', "and {} more", n(w.members - 12)) : '') + '</small>' : '')
        + (w.everywhere ? '<small class="wsp wsall">' + icon('globe') + ' ' + Hx('SayThisOneStandsForTheWholePlatformATwilioAmazo8tuz', "This one stands for the whole platform. A Twilio, Amazon Web Services or PayPal connection an administrator assigns to it is used by every site, for its texts, its email and files, and its payments.") + '</small>' : '')
        + wsPanel(opened)
        + (w.asking && w.asking.length ? '<ul class="wsask">' + w.asking.map(u => '<li>' + Hx('SayAskedToJoin4yt9', "{} asked to join", who(u)) + ' <button type="button" class="btn small" data-wsletin="' + esc(w.handle) + '" data-member="' + esc(u.handle) + '">' + Hx('SayLetIn', "Let in") + '</button> <button type="button" class="btn small line" data-wsdecline="' + esc(w.handle) + '" data-member="' + esc(u.handle) + '" data-name="' + esc(u.name) + '">' + Hx('SayDecline', "Decline") + '</button></li>').join('') + '</ul>' : '')      // who asks to join, let in or declined here
        + '</div>';
      return '<li class="wsr' + (on ? ' open' : '') + '">' + line + body
        + '</li>';
    };
    const yours = '<h2 class="sec">' + Hx('SayYourProjects', "Your projects") + '</h2><ul class="wsl">' + r.list.map(row).join('') + '</ul>'
      + '<p class="hint pad">' + Hx('SayAConnectionBelongsToTheProjectsItIsSharedWit42sk', "A connection belongs to the projects it is shared with, chosen when it is made or below. Everyone in a project reads what its connections bring in. Your personal project holds the connections you shared with no one.") + '</p>';
    const make = '<h2 class="sec">' + Hx('SayNewProject', "New project") + '</h2><form class="wsform" data-wsnew autocomplete="off"><input name="name" maxlength="60" required placeholder="' + Hx('SayItsNameYourCompanyATeamOrAClient1wqf', "Its name: your company, a team or a client") + '" aria-label="' + Hx('SayNameOfTheNewProject', "Name of the new project") + '"><button class="btn small">' + icon('plus') + Hx('SayMakeIt', "Make it") + '</button></form>';
    const join = '<h2 class="sec">' + Hx('SayJoinAProject', "Join a project") + '</h2><form class="wsform" data-wsfind autocomplete="off"><input name="find" maxlength="60" value="' + esc(ws.find) + '" placeholder="' + Hx('SaySearchProjectsByName', "Search projects by name") + '" aria-label="' + Hx('SaySearchProjectsByName', "Search projects by name") + '"><button class="btn small line">' + Hx('SaySearch', "Search") + '</button></form>'
      + (ws.find && !r.found.length ? '<p class="pad dim">' + Hx('SayNoProjectYouAreNotInYetIsCalledThat2ilt', "No project you are not in yet is called that.") + '</p>' : '')
      + (r.found.length ? '<ul class="wslist found">' + r.found.map(w => '<li class="wsrow"><div class="wsname">' + icon('building') + '<b>' + esc(w.name) + '</b><small class="dim">@' + esc(w.handle) + '</small></div>' + (w.asked ? '<span class="wsin">' + Hx('SayAsked', "Asked") + '</span>' : '<button type="button" class="btn small" data-wsjoin="' + esc(w.handle) + '">' + Hx('SayAskToJoin', "Ask to join") + '</button>') + '</li>').join('') + '</ul>' : '')
      + (r.asked.length ? '<p class="pad dim">' + Hx('SayWaitingToBeLetIn8k14', "Waiting to be let in: {}", r.asked.map(w => esc(w.name)).join(', ')) + '</p>' : '')
      + '<p class="hint pad">' + Hx('SayWhoeverMadeAProjectLetsInThoseWhoAsk1ez9', "Whoever made a project lets in those who ask.") + '</p>';
    const shared = r.list.filter(w => !w.personal);
    const conns = r.canShare && r.connections.length ? '<h2 class="sec">' + Hx('SayYourConnections', "Your connections") + '</h2><table class="wsconns"><thead><tr><th scope="col">' + Hx('SayConnection', "Connection") + '</th><th scope="col">' + Hx('SaySharedWith', "Shared with") + '</th><th scope="col"><span class="sr">' + Hx('SayShare', "Share") + '</span></th></tr></thead><tbody>'
      + r.connections.map(c => {
        const inIt = new Set(c.workspaces.map(w => w.handle)), more = shared.filter(w => !inIt.has(w.handle));
        return '<tr><th scope="row">' + esc(c.name) + (c.app ? ' <small class="dim">' + esc(c.app) + '</small>' : '') + '</th><td>' + c.workspaces.map(w => '<span class="pfchip wsin">' + esc(w.name) + (w.handle === 'personal' ? '' : '<button type="button" data-wsunshare="' + esc(w.handle) + '" data-conn="' + esc(c.handle) + '" data-cname="' + esc(c.name) + '" data-wname="' + esc(w.name) + '" aria-label="' + Hx('SayTakeItOutOf0tpq', "Take it out of {}", esc(w.name)) + '">' + icon('circle-xmark') + '</button>') + '</span>').join(' ') + '</td>'
          + '<td>' + (more.length ? '<select data-wsshare="' + esc(c.handle) + '" aria-label="' + Hx('SayShareWithAProject8j0b', "Share {} with a project", esc(c.name)) + '"><option value="">' + Hx('SayShareWith24qx', "Share with…") + '</option>' + more.map(w => '<option value="' + esc(w.handle) + '">' + esc(w.name) + '</option>').join('') + '</select>' : '') + '</td></tr>';
      }).join('') + '</tbody></table><p class="hint pad">' + Hx('SayAConnectionSharedWithAProjectIsReadByAllItsM5w1c', "A connection shared with a project is read by all its members. Taken out of the last one, it is yours alone again.") + '</p>' : '';
    return appHead('Workspaces') + '<div class="ws">' + yours + conns + make + join + '</div>';
  };
  document.addEventListener('click', async e => {
    if (!e.target.closest) return;
    const join = e.target.closest('[data-wsjoin]'), letin = e.target.closest('[data-wsletin]'), decline = e.target.closest('[data-wsdecline]'), unshare = e.target.closest('[data-wsunshare]');
    const btn = join || letin || decline || unshare; if (!btn) return;
    e.preventDefault();
    const fail = r => { btn.disabled = false; toast((r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again")); };
    // taking back is asked once more
    if (decline && !(await sure(Tx('SayDecline6tyl', "Decline {}?", decline.dataset.name), Tx('SayDecline', "Decline"), Tx('SayTheyAreNotLetInAndCanAskAgain0pw0', "They are not let in, and can ask again.")))) return;
    if (unshare && !(await sure(Tx('SayTakeOutOf6zo0', "Take {} out of {}?", unshare.dataset.cname, unshare.dataset.wname), Tx('SayTakeItOut', "Take it out"), Tx('SayItsMembersStopReadingWhatItBringsInNothingIt97ea', "Its members stop reading what it brings in. Nothing it brought in is removed.")))) return;
    btn.disabled = true;
    const body = join ? { do: 'join', workspace: join.dataset.wsjoin } : letin ? { do: 'letin', workspace: letin.dataset.wsletin, member: letin.dataset.member }
      : decline ? { do: 'decline', workspace: decline.dataset.wsdecline, member: decline.dataset.member, confirmed: true } : { do: 'unshare', workspace: unshare.dataset.wsunshare, connection: unshare.dataset.conn, confirmed: true };
    const r = await post('/api/workspaces', body).catch(() => null);
    if (!r || !r.ok) return fail(r);
    toast(join ? Tx('SayAskedToJoin', "Asked to join") : letin ? Tx('SayLetIn', "Let in") : decline ? Tx('SayDeclined', "Declined") : Tx('SayTakenOut', "Taken out"));
    wsSeen = null; render();
  });
  document.addEventListener('submit', async e => {
    const f = e.target.closest && e.target.closest('[data-wsnew], [data-wsfind]'); if (!f) return;
    e.preventDefault();
    if (f.matches('[data-wsfind]')) { ws.find = f.elements.find.value.trim(); return render(); }
    const b = f.querySelector('button'); b.disabled = true;
    const r = await post('/api/workspaces', { do: 'new', name: f.elements.name.value }).catch(() => null);
    if (!r || !r.ok) { b.disabled = false; return toast((r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again")); }
    toast(Tx('SayProjectMade', "Project made")); wsSeen = null; render();
  });
  document.addEventListener('change', async e => {
    const sel = e.target.closest && e.target.closest('[data-wsshare]'); if (!sel || !sel.value) return;
    sel.disabled = true;
    const r = await post('/api/workspaces', { do: 'share', connection: sel.dataset.wsshare, workspace: sel.value }).catch(() => null);
    if (!r || !r.ok) { sel.disabled = false; sel.value = ''; return toast((r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again")); }
    toast(Tx('SayShared', "Shared")); wsSeen = null; render();
  });

