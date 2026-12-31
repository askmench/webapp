  /* ---------- whom to write to ----------
     Every space of the member is a group, and whoever is in one is a teammate: both stand one press away, and so do the agents they may ask (apps/7694826.js): their own, those they asked lately and the first of each group, and all of them
     as somebody types. The agent of the site comes before them all. Over the list as folds, beside it while no conversation is open, and under the field
     of a new message, where they narrow as somebody types. With a space chosen over the list, they are that space's: it and those under it, and whoever is in them. */
  const nearAt = { space: null, r: null, at: 0 }, NEAR = { spaces: 'messages.spaces', people: 'messages.people', agents: 'messages.agents' };
  async function nearRead() {
    const space = chatState.space, fresh = nearAt.space === space && nearAt.r && Date.now() - nearAt.at < 60000; if (fresh) return;
    if (nearAt.space !== space) nearAt.r = null;
    const r = await ask('/api/inbox/people?space=' + encodeURIComponent(space)).catch(() => null); if (space !== chatState.space) return;
    if (r && r.ok) Object.assign(nearAt, { space, r, at: Date.now() }); nearDraw();
  }
  const nearDot = u => (u.unread ? '<i class="indot" aria-label="' + esc(Tx('SayUnread', "Unread")) + '"></i>' : ''), nearIn = u => { const of = ((nearAt.r || {}).of || {}).name, at = (u.in || []).filter(x => x !== of); return at.join(', ') + (at.length && u.more ? ' +' + n(u.more) : ''); };      // (where they are placed, but for the space that was chosen)
  const nearHead = t => (t.n === 1 ? Tx('Say1Person17jk', "1 person") : Tx('SayPeople4zq0', "{} people", n(t.n)));
  // a space is square, as an organisation is, and a person round
  const nearRow = (u, kind, more) => '<li><a class="nrow" href="' + esc(chatHref(u.handle)) + '" data-near="' + esc(u.handle) + '">' + avatar(u, kind === 'spaces' ? 's org' : 's') + '<b>' + esc(u.name) + '</b><small>' + esc(more) + '</small>' + nearDot(u) + '</a></li>';
  const nearAgent = a => nearRow(a, 'agents', a.about || ''), nearSpace = t => nearRow(t, 'spaces', [nearHead(t), t.up].filter(Boolean).join(' · ')), nearMate = u => nearRow(u, 'people', nearIn(u));
  const nearName = kind => (kind === 'spaces' ? menuSay('MessagesWith', 'spaces') : kind === 'agents' ? W('CustomAgents') : Tx('SayTeammates', "Teammates"));
  const nearBots = r => (r.agents || []).filter(a => a.top), nearAll = r => ((r.agents || []).length ? '<p class="nall"><a class="u" href="' + esc(urlOf('customagents')) + '">' + Hx('SayAllAgents04yz', "All {} {agents}", n(r.agents.length)) + '</a></p>' : '');
  // the agent the site chose (apps/7694826.greet.js): it is there for whatever they want to ask, so it stands over everybody else
  const nearFirst = r => (r.first ? '<section class="nsec nfirst"><ul class="nlist">' + nearAgent(r.first) + '</ul></section>' : '');
  // the folds over the list: open where a space is chosen, until the member folds them
  const nearOpen = kind => { const kept = foldKept(NEAR[kind]); return kept === undefined ? !!chatState.space : !kept; };
  function nearFolds() {
    const r = nearAt.space === chatState.space && nearAt.r; if (!r) return '';
    const of = { ...r, agents: nearBots(r) }, fold = (kind, row, more = '') => (!of[kind].length ? '' : '<section class="nsec"><button type="button" class="nhead" data-nearfold="' + kind + '" aria-expanded="' + nearOpen(kind) + '">' + icon(nearOpen(kind) ? 'chevron-down' : 'chevron-right') + '<span>' + esc(nearName(kind)) + '</span><b>' + n(r[kind].length) + '</b></button>'
      + (nearOpen(kind) ? '<ul class="nlist">' + of[kind].map(row).join('') + '</ul>' + more : '') + '</section>');
    return nearFirst(r) + fold('spaces', nearSpace) + fold('people', nearMate) + fold('agents', nearAgent, nearAll(r));
  }
  // beside the list, while no conversation is open
  const msgNone = () => {
    const r = nearAt.space === chatState.space && nearAt.r, col = (kind, row, list = r[kind], more = '') => (!list.length ? '' : '<section><h3><span>' + esc(nearName(kind)) + '</span><b>' + n(r[kind].length) + '</b></h3><ul class="nlist">' + list.map(row).join('') + '</ul>' + more + '</section>');
    if (!r || !(r.spaces.length + r.people.length + (r.agents || []).length)) return '<div class="mnone">' + icon('comment') + '<b>' + Hx('SayYourConversations', "Your {conversations}") + '</b><span class="dim">' + Hx('SayOpenOneToSeeAllThatPassedBetweenYouWhatWasSa7kg3', "Open one to see all that passed between you: what was said, and what was done. A lock beside {a message} or an action says who can read it, and an eye who looked at it and when.") + '</span></div>';
    return '<div class="npane"><h2>' + (r.of ? avatar(r.of, 'org') + '<span>' + esc(r.of.name) + '</span>' : '<span>' + Hx('SayWriteToSomebody', "Write to somebody") + '</span>') + '</h2><p class="dim">' + (r.of ? Hx('SayWriteToItToASpaceUnderItOrToAnybodyInThemThe7vor', "Write to it, to {a space} under it, or to anybody in them. The {conversations} that belong to it are in the list.") : Hx('SayYourTeammatesYourSpacesAndTheAgentsWhatYouWr93me', "Your teammates, your {spaces} and the {agents}: what you write to {a space} is read by whoever is in it, and what you write to {an agent} by you alone."))
      + '</p>' + nearFirst(r) + '<div class="ncols">' + col('people', nearMate) + col('spaces', nearSpace) + (r.agents ? col('agents', nearAgent, nearBots(r), nearAll(r)) : '') + '</div></div>';
  };
  function nearDraw() {
    const into = document.querySelector('#main .mside .indir'), html = nearFolds(); if (into && into.said !== html) into.innerHTML = into.said = html;
    const right = document.querySelector('#main .mcols:not(.open) .mmain'); if (right && !msgSide.at) { const pane = msgNone(); if (right.said !== pane) { right.said = pane; right.innerHTML = msgSide.main = msgSide.shown = pane; } }
    nearFind();
  }
  /* A new message: whom it is for is typed, or pressed among those it narrows to, teammates first. One pressed alone opens the conversation; beside others already named it is added to them */
  const nearTyped = () => { const box = $('chatto'), v = box ? box.value : '', cut = Math.max(v.lastIndexOf(' '), v.lastIndexOf(',')) + 1; return { before: v.slice(0, cut), word: v.slice(cut).replace(/^@/, '').toLowerCase() }; };
  function nearFind() {
    const at = $('chatnear'), form = at && at.closest('form'); if (!at || form.hidden) return;
    const { before, word } = nearTyped(), r = nearAt.r || { people: [], spaces: [] }, fits = u => !word || (u.name + ' ' + u.handle).toLowerCase().split(/[\s_]+/).some(w => w.startsWith(word)), have = new Set(before.toLowerCase().split(/[\s,]+/).map(h => h.replace(/^@/, '')));
    const people = r.people.filter(u => fits(u) && !have.has(u.handle.toLowerCase())), html = people.map(nearMate).join('') + (before.trim() ? '' : r.spaces.filter(fits).map(nearSpace).join('') + (r.agents || []).filter(a => (word ? fits(a) : a.top)).slice(0, 40).map(nearAgent).join(''));      // (a message is for people, or for one space, or for one agent)
    if (at.said !== html) at.innerHTML = at.said = html;
  }
  document.addEventListener('input', e => { if (e.target.id === 'chatto') nearFind(); });
  document.addEventListener('click', e => {
    const f = e.target.closest && e.target.closest('[data-nearfold]'); if (f) { foldKeep(NEAR[f.dataset.nearfold], f.getAttribute('aria-expanded') === 'true'); return nearDraw(); }
    const one = e.target.closest && e.target.closest('#chatnear [data-near]'), { before } = one ? nearTyped() : {}; if (!one || !before.trim() || e.metaKey || e.ctrlKey) return;
    e.preventDefault(); e.stopPropagation(); const box = $('chatto'); box.value = before + '@' + one.dataset.near + ' '; box.focus(); nearFind();
  }, true);
