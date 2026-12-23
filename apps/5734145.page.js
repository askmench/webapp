  /* Teams (born @Workspaces; the server's side is apps/5734145.js, and who is in a team and what that opens is teams.js). The teams a
     member opens, as a tree in which a whole company is set out in a few minutes (Shervin, 18 December 2026, 5:39 am: "a user can
     hierarchically manage the Teams by dropping them into one another"; 22 December, 1:28 pm: "Rework the Teams app so I can organize
     a whole company in it in a few minutes, on a computer or a phone ... It should respond at once and save in the background").

     What is pressed shows at once. The tree is this page's own (wsSeen.list): a change is made in it, then sent, one after the
     other (teamsSave), and the answer to the last brings the tree as the ledger has it. One that is refused says why, and the
     tree is read again. A move is undone from the line at the foot of the window, or with Ctrl or Cmd and Z (teamsUndo).

     The same tree stands beside the tasks (Shervin, 22 December 2026, 5:57 pm: "I should be able to organize that hierarchy from
     either the Tasks app or the Teams app. On both apps, it should show the same hierarchical structure of my teams"). It is this
     code there too, from the same reading of the ledger: teamsDraw draws whichever of the two is on the page, and only what a
     line says differs (teamsLine here, tasksTeam in apps/3897375.page.js).

       this file                     the tree, the box that finds and adds, a team's line and its menu
       apps/5734145.page.move.js     carrying teams, choosing several, "Move under", the arrow keys
       apps/5734145.page.team.js     what a line opens: a team's people and its settings */
  const ws = { open: 0, add: 0, away: false, sel: new Set(), last: 0, undo: [], n: 0, busy: 0, drop: 0, line: Promise.resolve(), made: 0, who: new Map(), lit: new Set(), boxes: new Map() };
  // The teams whose subteams are folded away, in Teams and in Tasks alike, as this browser remembers them
  let teamsFolded = null;
  const teamsShut = () => { if (!teamsFolded) { let had = []; try { had = JSON.parse(stored('mench.teams.shut') || '[]'); } catch (e) { had = []; } teamsFolded = new Set((Array.isArray(had) ? had : []).map(Number)); } return teamsFolded; };
  const teamsFold = (id, shut) => { const s = teamsShut(); if (shut) s.add(id); else s.delete(id); store('mench.teams.shut', s.size ? JSON.stringify([...s].slice(-300)) : null); };

  /* ---------- the tree, as this page has it: a list in the order it is drawn, each with the team above it in `under` ---------- */
  const teamsList = () => (wsSeen && wsSeen.list) || [];
  const teamsBy = id => teamsList().find(w => w.id === Number(id)) || null;
  const teamsAbove = w => { const out = []; for (let x = w && teamsBy(w.under); x; x = teamsBy(x.under)) out.push(x); return out; };      // nearest first
  const teamsWith = w => { const list = teamsList(), i = list.indexOf(w); let k = i + 1; while (k < list.length && list[k].depth > w.depth) k++; return i < 0 ? [] : list.slice(i, k); };      // a team, and every team under it
  const teamsNext = w => { const list = teamsList(), x = list[list.indexOf(w) + teamsWith(w).length]; return x && x.under === w.under ? x : null; };      // the one that stands after it, under the same team
  function teamsCount() {                                    // how many stand under each, and how deep they go
    const list = teamsList(); for (const w of [...list].reverse()) if (!w.shut) { const kids = list.filter(k => k.under === w.id); w.kids = kids.length; w.below = Math.max(0, ...kids.map(k => k.below + 1)); } }
  function teamsPut(w, to, before) {                         // under `to` (null: at the top), before that one or after them all
    const block = teamsWith(w), list = teamsList().filter(x => !block.includes(x)), stays = w.under === (to ? to.id : 0), deep = stays ? 0 : (to ? to.depth + 1 : 0) - w.depth, down = stays ? 0 : (to ? to.level + 1 : 1) - w.level;
    let i = before ? list.indexOf(before) : to ? list.indexOf(to) + 1 : list.length; if (!before && to) while (i < list.length && list[i].depth > to.depth) i++;
    for (const x of block) { x.depth += deep; x.level += down; }
    w.under = to ? to.id : 0; list.splice(i, 0, ...block); wsSeen.list = list; teamsCount();
  }
  /* Where this member may put a team: out of a team they run (at the top, one they run itself) and under another they run; never
     under itself or a team of its own, and no deeper than the ledger allows with the teams it brings along. Among the teams it
     stands with, whoever runs the team above sorts them; the ones at the top of a list are sorted by whose list it is */
  const teamsMoves = w => !!w && (w.level > 1 ? !!(teamsBy(w.under) || {}).runs : !!w.runs);
  const teamsFits = (w, to) => teamsMoves(w) && (to ? !!to.runs && to.id !== w.id && to.id !== w.under && !teamsAbove(to).includes(w) && to.level + 1 + w.below <= (wsSeen.deepest || 5) : w.level > 1);
  const teamsSits = (w, to) => w.under === (to ? to.id : 0) ? !to || !!to.runs : teamsFits(w, to);

  /* ---------- what is changed: here at once, then on the ledger ---------- */
  const teamsSaid = r => toast((r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"));
  function teamsTake(r, n) {                                 // the tree as the server has it, unless something was changed here since it was asked for
    if (!r || !Array.isArray(r.list) || n !== ws.n) return false;
    wsSeen = r; proj.at = 0; if (teamsHeld) teamsHeld.list = teamsHeld.list.map(w => teamsBy(w.id)).filter(Boolean); return true; }
  /* Sent once the ones before it are saved, so a team is named by the handle it has by then: `body` makes what is sent, `done` is
     told the answer. A question the server asks first is put to the member (`words`: the question, and its button; or what asks it, given
     the answer, and gives back what is sent with it, or nothing). Where one is refused, the ones made after it are not sent */
  function teamsSave(body, done, words) {
    const k = ++ws.n; ws.busy++;
    const run = async () => {
      if (k <= ws.drop) return null;
      const send = more => post('/api/teams', { ...body(), ...more, list: true }).catch(() => null);
      let r = await send(), no = false; if (r && r.ask) { const yes = typeof words === 'function' ? await words(r) : (await sure(words[0], words[1], r.ask)) && { confirmed: true }; no = !yes; r = no ? null : await send(yes); }
      if (r && r.ok) { if (done) done(r); if (teamsTake(r.now, k)) teamsDraw(); else proj.at = 0; return r; }
      const n = ws.drop = ws.n; ws.undo = []; if (!no) teamsSaid(r);
      if (teamsTake(await ask('/api/teams'), n)) teamsDraw();
      return null; };
    return (ws.line = ws.line.then(run, run).finally(() => { if (!--ws.busy && !pressed && !tk.menu && document.querySelector('.tstree')) taskAfter(); }));      // beside the tasks, their list is read again once all is saved (at the next beat, where the member goes on meanwhile: page/current.js)
  }
  window.addEventListener('beforeunload', e => { if (ws.busy) { e.preventDefault(); e.returnValue = ''; } });
  // Teams put where they go, one after the other: [{ w, to, before }], `to` null for the top, `before` null for the last place
  function teamsGo(steps, back) {
    const undo = [], sent = [], at = x => x && teamsBy(x.id);
    for (const s of steps) {
      const w = at(s.w), to = at(s.to) || null, near = at(s.before), before = near && near !== w && near.under === (to ? to.id : 0) ? near : null; if (!w || (s.to && !to)) continue;
      const stays = w.under === (to ? to.id : 0); if (stays && teamsNext(w) === before) continue;      // it stands there
      undo.unshift({ w, to: teamsBy(w.under), before: teamsNext(w) }); sent.push({ w, to, before, stays });
      if (to && !to.kids) teamsFold(to.id, false);
      teamsPut(w, to, before); }
    if (!sent.length) return;
    if (!back) teamsKeep(() => teamsGo(undo, true));
    ws.lit = new Set(sent.map(s => s.w.id)); teamsDraw();
    const moved = sent.filter(s => !s.stays), one = moved.length === 1 ? moved[0] : null, last = moved[moved.length - 1];
    teamsSave(() => ({ do: 'move', steps: sent.map(s => ({ workspace: s.w.handle, ...(s.stays ? {} : { under: s.to ? s.to.handle : '' }), before: s.before ? s.before.handle : '' })) }), r => {
      if (back) return toast(Tx('SayPutBack', "Put back"));
      const said = !moved.length ? Tx('SayOrderSaved', "Order saved") : one ? (one.to ? Tx('SayIsUnder1xqf', "{} is under {}", one.w.name, one.to.name) : Tx('SayIsAtTheTop0bz6', "{} is at the top", one.w.name)) : last.to ? Tx('SayTeamsAreUnder5nr2', "{} teams are under {}", n(moved.length), last.to.name) : Tx('SayTeamsAreAtTheTop8s5v', "{} teams are at the top", n(moved.length));
      const who = [r.gained && (r.gained === 1 ? Tx('Say1MorePersonHasAccess0t9i', "1 more person has access") : Tx('SayMorePeopleHaveAccess539i', "{} more people have access", n(r.gained))), r.lost && (r.lost === 1 ? Tx('Say1PersonNoLongerHasAccess1lf4', "1 person no longer has access") : Tx('SayPeopleNoLongerHaveAccess4qye', "{} people no longer have access", n(r.lost)))].filter(Boolean);
      if (moved.every(s => r.now.list.some(w => w.id === s.w.id))) teamsTold([said, ...who].join('. ')); else { ws.undo = []; toast([said, ...who].join('. ')); } }, [one ? Tx('SayMoveToTheTop2m3a', "Move {} to the top?", one.w.name) : Tx('SayMoveTheseTeamsToTheTop7ybs', "Move these teams to the top?"), Tx('SayMove', "Move")]);
  }
  const teamsKeep = way => { ws.undo.push(way); if (ws.undo.length > 50) ws.undo.shift(); };
  function teamsUndo() { const way = ws.undo.pop(); if (way) way(); }
  const teamsTold = text => toast(text, teamsUndo, Tx('SayUndo', "Undo"));
  document.addEventListener('keydown', e => { if ((e.ctrlKey || e.metaKey) && !e.shiftKey && e.key.toLowerCase() === 'z' && ws.undo.length && document.querySelector('.wstree') && !/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName || '')) { e.preventDefault(); teamsUndo(); } });
  /* A team made on the spot: a name is all it needs, and its picture, its people and the rest wait for its line. Or one made of a
     source that exists (`source`: its handle and picture), with all that it holds. Its line stands there before the server has
     answered: the last under the team it was added to, or the first of the list */
  function teamsMake(name, to, source) {
    const w = { id: --ws.made, handle: '', name, cover: source ? source.cover : '', under: 0, depth: 0, level: 1, below: 0, kids: 0, members: 1, role: 'admin', runs: true, saving: true };
    wsSeen.list = [w, ...teamsList()]; if (to) { teamsFold(to.id, false); teamsPut(w, to, null); }
    if (source) ws.undo = []; else teamsKeep(() => { const now = teamsBy(w.id); if (now) teamsDrop(now, !now.kids && now.members < 2 && !now.staff); });      // a source stays what it was made
    ws.lit = new Set([w.id]); teamsDraw();
    return teamsSave(() => ({ ...(source ? { do: 'adopt', user: source.handle } : { do: 'new', name }), under: to ? to.handle : '' }), r => {
      const was = w.id, li = document.querySelector('.wstree > [data-wsid="' + was + '"]'); Object.assign(w, { id: r.id, handle: r.handle, name: r.name, saving: false });      // what was done to its line meanwhile holds for the team
      for (const x of teamsList()) if (x.under === was) x.under = w.id;
      for (const k of ['open', 'add', 'last']) if (ws[k] === was) ws[k] = w.id; if (ws.sel.delete(was)) ws.sel.add(w.id); if (ws.boxes.has(was)) { ws.boxes.set(w.id, ws.boxes.get(was)); ws.boxes.delete(was); }
      if (li) li.dataset.wsid = w.id; teamsDraw();
      if (source) toast(Tx('SayIsATeam3b0z', "{} is a team", w.name)); else teamsTold(Tx('SayTeamMade', "Team made")); }, [Tx('SayMakeATeam6sux', "Make {} a team?", name), Tx('SayMakeItATeam', "Make it a team")]);
  }
  // Put away, or brought back
  function teamsShelve(w, on, back) {
    w = teamsBy(w.id); if (!w) return; w.archived = on; if (!back) teamsKeep(() => teamsShelve(w, !on, true)); ws.lit = new Set([w.id]); teamsDraw();
    teamsSave(() => ({ do: on ? 'archive' : 'unarchive', workspace: w.handle }), () => back ? toast(Tx('SayPutBack', "Put back")) : teamsTold(on ? Tx('SayArchived', "Archived") : Tx('SayBackInYourTeams', "Back in your teams")));
  }
  // Taken off the lists of the ledger, the teams under it going up to where it stood. Asked first, but where one just made, with nobody else and nothing in it, is undone
  async function teamsDrop(w, undone) {
    if (!undone && !(await sure(Tx('SayDelete9whx', "Delete {}?", w.name), Tx('SayDelete', "Delete"), Tx('SayTheTeamIsTakenOffTheLedgersListsItsMembersAr6d5j', "The team is taken off the ledger's lists, its members are let go, and the teams under it go up to where it stood. Its tasks stay, without it. The ledger keeps the record.")))) return;
    w = teamsBy(w.id); if (!w) return; const up = teamsBy(w.under); for (const k of teamsList().filter(x => x.under === w.id)) teamsPut(k, up, w);
    wsSeen.list = teamsList().filter(x => x !== w); teamsCount(); if (!undone) ws.undo = []; teamsDraw();
    teamsSave(() => ({ do: 'delete', workspace: w.handle, confirmed: true }), () => toast(undone ? Tx('SayPutBack', "Put back") : Tx('SayDeleted', "Deleted")));
  }

  /* ---------- the ⋯ of a team (@TaskTeamMenu on the ledger, the same one Tasks shows) ---------- */
  const teamsCan = w => { const here = !!w.runs && !w.archived; return { edit: !!w.runs, add: here && w.level < (wsSeen.deepest || 5), move: teamsMoves(w) && !w.archived, duplicate: here, copyHandle: true, archive: here, unarchive: !!w.runs && !!w.archived, delete: !!w.runs }; };
  function teamsDo(what, w) {
    w = teamsBy(w.id); if (!w) return;
    if (what === 'edit') { proj.at = 0; return act('editUser', { k: 'user', user: w.handle }); }      // its own window, as for any source; what is saved there shows on its line (page/act.js)
    if (what === 'copyHandle') return copyText('@' + w.handle);
    if (what === 'add') return teamsAdd(w);
    if (what === 'move') return teamsWhere([w]);
    if (what === 'archive' || what === 'unarchive') return teamsShelve(w, what === 'archive');
    if (what === 'delete') return teamsDrop(w);
    if (what === 'duplicate') { let id = 0; return teamsSave(() => ({ do: 'duplicate', workspace: w.handle }), r => { id = r.id; toast(Tx('SayDuplicatedAs6t14', "Duplicated as @{}", r.handle)); }).then(() => { const made = teamsBy(id); if (made) teamsShow(made); }); }
  }
  const teamsAdd = w => { ws.add = ws.add === w.id ? 0 : w.id; if (ws.add) teamsFold(w.id, false); if (ws.add && document.querySelector('.tasks.f2')) fold2Set('tasks', false); teamsDraw(); const i = document.querySelector('.wsaddr input'); if (ws.add && i) { i.focus({ preventScroll: true }); i.scrollIntoView({ block: 'nearest' }); } };
  // a team brought to where it is seen, whatever is folded above it
  function teamsShow(w) {
    for (const x of teamsAbove(w)) teamsFold(x.id, false); if ([w, ...teamsAbove(w)].some(x => x.archived)) ws.away = true; ws.lit = new Set([w.id]); teamsDraw();
    const li = document.querySelector('.wstree > [data-wsid="' + w.id + '"], .wsaways > [data-wsid="' + w.id + '"]'); if (!li) return;
    const r = li.getBoundingClientRect(); if (r.top < 70 || r.top > innerHeight - 90) li.scrollIntoView({ block: 'center' });
    const b = li.querySelector('[data-wsopen]'); if (b) b.focus({ preventScroll: true });
  }

  /* ---------- the box: it finds a team, adds one, makes a source one, and asks to join ---------- */
  const wsBox = { items: [], at: 0, found: [], for: '', timer: 0, adding: false };      // adding: one was added since the caret came to it, so a list of names goes in one after the other
  const teamsBox = to => { const say = to ? Tx('SayNewTeamUnder8s1m', "New team under {}", to.name) : Tx('SayFindATeamOrAddOne2397', "Find a team, or add one");
    return '<div class="wsbox"><span class="wsic">' + icon(to ? 'plus' : 'search') + '</span><input type="text" data-wsq maxlength="60" role="combobox" aria-expanded="false" aria-autocomplete="list" autocomplete="off" autocapitalize="words" spellcheck="false" enterkeyhint="done" placeholder="' + esc(say) + '" aria-label="' + esc(say) + '">'
      + (to ? '<button type="button" class="pmsib" data-wsaddx aria-label="' + Hx('SayClose', "Close") + '">' + icon('times') + '</button>' : '') + '<ul class="sug" role="listbox" hidden></ul></div>'; };
  const teamsBoxOf = el => el.closest('.wsaddr') ? teamsBy(ws.add) : null;      // the team its box adds to; none for the one over the list
  const teamOfBox = el => el.dataset.wsq === 'member' ? teamsBy(el.closest('[data-wsid]').dataset.wsid) : null;      // the team whose people it adds to (apps/5734145.page.team.js)
  // What can be done with what is typed. In the box over the list, a team whose name begins so comes first, until one was added there; everywhere else a new one does
  function teamsOffers(typed, to) {
    const say = typed.trim().replace(/\s+/g, ' '), ref = say.startsWith('@'), low = projWords(say.replace(/^@/, '')); if (!low) return [];
    const words = w => [projWords(w.name), w.handle.toLowerCase()], begins = w => words(w).some(x => x.startsWith(low)), way = w => teamsAbove(w).reverse().map(x => x.name).join(' › ');
    const near = teamsList().filter(w => !w.saving && !w.archived && words(w).some(x => x.includes(low)) && (!to || teamsFits(w, to))).sort((a, b) => begins(b) - begins(a)).slice(0, 6)
      .map(w => ({ k: to ? 'put' : 'go', w, name: w.name, cover: w.cover, about: to ? (way(w) ? Tx('SayMoveItHereFrom58qq', "Move it here from {}", way(w)) : Tx('SayMoveItHere', "Move it here")) : way(w) || '@' + w.handle }));
    const found = wsBox.for === say ? wsBox.found : [], mine = h => teamsList().some(w => w.handle.toLowerCase() === h.toLowerCase());
    if (ref) { const h = say.slice(1), known = found.some(u => u.handle.toLowerCase() === h.toLowerCase());
      return [...near, ...found.filter(u => !mine(u.handle)).map(u => ({ k: 'adopt', ...u, about: '@' + u.handle + ' · ' + Tx('SayMakeItATeam', "Make it a team") })), ...(/^[A-Za-z0-9]{1,55}$/.test(h) && !known && !mine(h) ? [{ k: 'adopt', handle: h, name: '@' + h, cover: '', about: Tx('SayMakeItATeam', "Make it a team") }] : [])]; }
    const fresh = say.length > 1 ? [{ k: 'new', name: say, about: to ? '' : Tx('SayANewTeam', "A new team") }] : [], ask = to ? [] : found.filter(t => !mine(t.handle)).map(t => ({ k: t.asked ? 'asked' : 'join', ...t, about: t.asked ? Tx('SayAskedToJoin', "Asked to join") : '@' + t.handle + ' · ' + Tx('SayAskToJoin', "Ask to join") }));
    return to || wsBox.adding ? [...fresh, ...near, ...ask] : [...near.filter(o => begins(o.w)), ...fresh, ...near.filter(o => !begins(o.w)), ...ask];
  }
  function teamsSug(input) {
    const box = input.closest('.wsbox'), ul = box.querySelector('.sug'), typed = input.value.trim(), to = teamsBoxOf(input), who = teamOfBox(input), items = wsBox.items = who ? teamOffers(typed, who) : teamsOffers(typed, to); if (wsBox.at >= items.length) wsBox.at = 0;
    ul.innerHTML = items.length ? items.map((o, i) => '<li role="option" data-wsopt="' + i + '" aria-selected="' + (i === wsBox.at) + '"' + (o.k === 'asked' ? ' aria-disabled="true"' : '') + '><span class="wsic">' + (o.k === 'new' ? icon('plus') : coverIcon(o.cover, who ? 'user' : 'building')) + '</span><div><b>' + esc(o.k === 'new' ? Tx('SayAdd8fz4', "Add {}", o.name) : o.name) + '</b>' + (o.about ? '<span>' + esc(o.about) + '</span>' : '') + '</div></li>').join('')
      : typed || who ? '' : '<li class="tip">' + (to ? Hx('SayTypeANameOrToTurnASourceIntoATeam0m7m', "Type a name, or @ to turn a source into a team.") : Hx('SayTypeANameToFindATeamOrAddOneOrToTurnASourceI258k', "Type a name to find a team or add one, or @ to turn a source into a team.")) + '</li>';
    ul.hidden = !ul.innerHTML; input.setAttribute('aria-expanded', String(!ul.hidden)); const on = ul.querySelector('[aria-selected="true"]'); if (on) on.scrollIntoView({ block: 'nearest' });
  }
  const teamsSugShut = box => { const ul = box && box.querySelector('.sug'); if (ul) { ul.hidden = true; ul.innerHTML = ''; box.querySelector('input').setAttribute('aria-expanded', 'false'); } };
  function teamsPick(input, o) {
    if (!o || o.k === 'asked') return; const to = teamsBoxOf(input), who = teamOfBox(input); input.value = ''; Object.assign(wsBox, { found: [], for: '', at: 0 }); teamsSugShut(input.closest('.wsbox'));
    if (o.k === 'go') return teamsShow(o.w);
    wsBox.adding = o.k === 'new' || o.k === 'adopt';
    if (who) teamAdd(who, o); else if (o.k === 'put') teamsGo([{ w: o.w, to, before: null }]); else if (o.k === 'join') teamsSave(() => ({ do: 'join', workspace: o.handle }), () => toast(Tx('SayAskedToJoin', "Asked to join"))); else teamsMake(o.name.replace(/^@/, ''), to, o.k === 'adopt' ? o : null);
    input.focus({ preventScroll: true });                      // ready for the next one
  }
  document.addEventListener('input', e => {
    const input = e.target.closest && e.target.closest('[data-wsq]'); if (!input) return;
    wsBox.at = 0; teamsSug(input); clearTimeout(wsBox.timer);
    const say = input.value.trim().replace(/\s+/g, ' '), who = teamOfBox(input), ref = !!who || say.startsWith('@'), to = teamsBoxOf(input); if (ref ? say.replace('@', '').length < 1 : to || say.length < 2) return;
    wsBox.timer = setTimeout(async () => {
      const r = await ask(ref ? '/api/suggest?sign=%40&of=' + (who ? 'members' : 'mine') + '&q=' + encodeURIComponent(say.replace(/^@/, '')) : '/api/teams?find=' + encodeURIComponent(say)); if (!input.isConnected || input.value.trim().replace(/\s+/g, ' ') !== say) return;
      const kept = wsBox.items[wsBox.at], same = o => kept && o.k === kept.k && (o.handle || '') === (kept.handle || '') && o.w === kept.w;
      wsBox.found = ref ? (Array.isArray(r) ? r : []).map(u => ({ handle: u.name, name: u.title || u.name, cover: u.cover })) : (r && r.found) || []; wsBox.for = say;
      if (wsBox.at) wsBox.at = Math.max(0, (who ? teamOffers(say, who) : teamsOffers(say, to)).findIndex(same)); if (document.activeElement === input) teamsSug(input); }, 130);
  });
  document.addEventListener('focusin', e => { if (e.target.matches && e.target.matches('[data-wsq]')) { wsBox.adding = false; teamsSug(e.target); } });
  document.addEventListener('focusout', e => { if (e.target.matches && e.target.matches('[data-wsq]')) teamsSugShut(e.target.closest('.wsbox')); });
  document.addEventListener('pointerdown', e => { if (e.target.closest && e.target.closest('.wsbox .sug')) e.preventDefault(); });      // a press on an offer leaves the caret in the box
  document.addEventListener('mousedown', e => { if (e.target.closest && e.target.closest('.wsbox .sug')) e.preventDefault(); });
  document.addEventListener('keydown', e => {
    const input = e.target.closest && e.target.closest('[data-wsq]'); if (!input || e.isComposing) return;
    const step = e.key === 'ArrowDown' ? 1 : e.key === 'ArrowUp' ? -1 : 0, k = wsBox.items.length;
    if (step && k) { e.preventDefault(); wsBox.at = (wsBox.at + step + k) % k; return teamsSug(input); }
    if (e.key === 'Enter') { e.preventDefault(); return teamsPick(input, wsBox.items[wsBox.at]); }
    if (e.key === 'Escape') { e.preventDefault(); if (input.value) { input.value = ''; return teamsSug(input); } if (input.closest('.wsaddr')) { ws.add = 0; return teamsDraw(); } teamsSugShut(input.closest('.wsbox')); input.blur(); }
  });

  /* ---------- a line, and the list of them ---------- */
  const teamsHid = w => teamsAbove(w).some(x => teamsShut().has(x.id));      // folded away with a team above it
  const teamsAway = w => !!w.archived || teamsAbove(w).some(x => x.archived);
  /* At the end of a line, two numbers, each under its picture at the head of the list: the people, and the teams under it (Shervin,
     22 December 2026, 6:22 pm: "two icons for a member and a team icon at the very top, and then below those icons, you just put a
     number"). Resting on one says what it counts */
  const teamsPeople = w => { const all = w.members === 1 ? Tx('Say1Member437x', "1 member") : Tx('SayMembers2ptg', "{} members", n(w.members)), own = w.direct === undefined ? w.members : w.direct;
    return (own < w.members ? Tx('SayInItOnlyInTeamsUnderIt70wa', "{}: {} in it, {} only in teams under it", all, n(own), n(w.members - own)) : all) + (w.staff ? '. ' + Tx('SayStaffOfItsConnections1ycz', "{} staff of its connections", n(w.staff)) : ''); };
  const teamsNums = w => { const put = teamsAway(w), under = teamsWith(w).slice(1).filter(x => put || !teamsAway(x)), k = under.length, near = under.filter(x => x.under === w.id).length;
    const cell = (num, say) => '<span class="wsnum" title="' + esc(say) + '">' + (num ? n(num) : '') + (num ? '<span class="vh"> ' + esc(say) + '</span>' : '') + '</span>';
    return cell(w.members, teamsPeople(w)) + cell(k, !k ? Tx('SayNoTeamUnderIt', "No team under it") : k === near ? (k === 1 ? Tx('Say1TeamUnderIt0i8a', "1 team under it") : Tx('SayTeamsUnderIt4rq7', "{} teams under it", n(k))) : Tx('SayTeamsUnderItOfThemRightUnderIt8ebq', "{} teams under it, {} of them right under it", n(k), n(near))); };
  // One line a team: its picture, which chooses it, its name, which opens it and says by its mark whether it is open, for who runs it
  // a plus, a pen and a menu (on a phone the menu alone, so that a name keeps its room), and at the end its two numbers
  const teamsGrip = w => !teamsAway(w) && (teamsMoves(w) || teamsSits(w, teamsBy(w.under))) ? '<button type="button" class="wsgrip" data-wsgrip aria-label="' + Hx('SayMoveDragItOrUseTheArrowKeys941v', "Move {}: drag it, or use the arrow keys", esc(w.name)) + '"></button>' : '<span class="wsgrip"></span>';
  function teamsTwist(w) { const shut = teamsShut().has(w.id), name = esc(w.name);
    return w.kids ? '<button type="button" class="wstw" data-wsfold aria-expanded="' + !shut + '" aria-label="' + (shut ? Hx('SayShowTheTeamsUnder1htd', "Show the {} teams under {}", n(w.kids), name) : Hx('SayHideTheTeamsUnder0ivb', "Hide the teams under {}", name)) + '">' + icon(shut ? 'chevron-right' : 'chevron-down') + '</button>' : '<span class="wstw"></span>'; }
  function teamsLine(w) {
    const can = teamsCan(w), open = ws.open === w.id, asks = w.asking || 0, name = esc(w.name), glyph = coverIcon(w.cover, 'building'), sel = ws.sel.has(w.id);
    const but = (attr, ic, say, cls = '') => '<button type="button" class="pmsib ' + cls + '" ' + attr + ' title="' + say + '" aria-label="' + say + '">' + ic + '</button>', mark = (ic, say) => '<span class="wsglobe" title="' + say + '">' + icon(ic) + '</span>';
    return '<div class="wsl1">' + teamsGrip(w) + teamsTwist(w)
      + (can.move ? '<label class="wsic wstick" title="' + Hx('SayChoose4co8', "Choose {}", name) + '"><input type="checkbox" data-wstick' + (sel ? ' checked' : '') + ' aria-label="' + Hx('SayChoose4co8', "Choose {}", name) + '">' + glyph + '</label>' : '<span class="wsic">' + glyph + '</span>')
      + (w.shut || w.saving ? '<span class="wst"><b>' + name + '</b></span>' : '<button type="button" class="wst" data-wsopen aria-expanded="' + open + '" title="' + (open ? Hx('SayCloseItsPeopleAndSettings', "Close its people and settings") : Hx('SayOpenItsPeopleAndSettings', "Open its people and settings")) + '"><b>' + name + '</b><i class="wscar" aria-hidden="true">' + icon('chevron-down') + '</i><small class="dim wsh">@' + esc(w.handle) + '</small></button>')
      + (w.everywhere ? mark('globe', Hx('SayThisOneStandsForTheWholePlatform', "This one stands for the whole platform")) : '')
      + (w.closed ? mark('lock', w.shut ? Hx('SayClosedToTheTeamsAboveItAndSoToYou2w03', "Closed to the teams above it, and so to you") : Hx('SayClosedToTheTeamsAboveIt', "Closed to the teams above it")) : '')
      + (asks ? '<span class="wsasks">' + (asks === 1 ? Hx('Say1AsksToJoin5xvo', "1 asks to join") : Hx('SayAskToJoin7lqy', "{} ask to join", n(asks))) + '</span>' : '')
      + (w.saving ? '<span class="wsdos"></span>' : '<span class="wsdos">' + (can.add ? but('data-wsadd1', icon('plus'), Hx('SayAddATeamUnder83lz', "Add a team under {}", name), 'wsdo') : '') + (can.edit ? but('data-wsedit', icon('pen') || '✎', Hx('SayEdit9u9z', "Edit {}", name), 'wsdo') : '') + but('data-wsmenu aria-haspopup="menu"', icon('ellipsis') || '⋯', Hx('SayMoreFor5o70', "More for {}", name)) + '</span>') + teamsNums(w) + '</div>';
  }
  /* The list as it now stands. A line is kept as long as its team is, and drawn again only where it says something else, so what is
     open or being typed under it stays, and so does the caret. Answers whether the list is on the page. Beside the tasks (.tstree)
     a line leads to its tasks and opens nothing under it, and the archived ones stand in the place of the others in Archived */
  function teamsDraw() {
    const ul = document.querySelector('.wstree'); if (!ul || !wsSeen) return false;
    const beside = ul.matches('.tstree'), shelf = beside && tk.view === 'archived'; if (beside) tasksTree();
    const on = document.activeElement, own = on && ul.contains(on) ? on : null, at = own && { id: own.closest('[data-wsid]') && own.closest('[data-wsid]').dataset.wsid, by: [...own.attributes].map(a => a.name).find(a => a.startsWith('data-ws')) }, caret = own && own.selectionStart !== undefined && own.type === 'text' ? [own.selectionStart, own.selectionEnd] : null;
    for (const id of ws.sel) if (!teamsBy(id)) ws.sel.delete(id); if (!teamsBy(ws.open)) ws.open = 0; if (!teamsBy(ws.add)) ws.add = 0;
    const had = new Map([...document.querySelectorAll('.wstree > [data-wsid], .wsaways > [data-wsid]')].map(li => [Number(li.dataset.wsid), li])), away = teamsList().filter(teamsAway), rows = shelf ? away : teamsList().filter(w => !away.includes(w)), add = teamsBy(ws.add), foot = add && teamsWith(add).filter(w => rows.includes(w)).pop();
    const draw = (w, deep, hid) => {
      let li = had.get(w.id); if (!li) { li = document.createElement('li'); li.dataset.wsid = w.id; li.innerHTML = '<div></div>'; li.addEventListener('animationend', e => { if (e.target === li.firstElementChild) li.classList.remove('wslit'); }); }
      const html = beside ? tasksTeam(w) : teamsLine(w); if (li.wsHtml !== html && !(teamsHeld && teamsHeld.li === li)) { li.wsHtml = html; li.firstElementChild.outerHTML = html; }
      li.classList.add('wsr'); for (const [c, is] of [['open', ws.open === w.id], ['wspicked', ws.sel.has(w.id)], ['wsghost', !!w.saving], ['wsmine', !!li.querySelector('button.wsgrip')]]) li.classList.toggle(c, is);
      if (ws.lit.has(w.id)) { li.classList.remove('wslit'); void li.offsetWidth; li.classList.add('wslit'); }
      li.hidden = hid; li.style.setProperty('--d', deep); if (beside) li.classList.toggle('tsnear', hid && tasksWay(teamsBy(w.under))); else teamDraw(w, li); return li; };
    const lay = (list, box) => { let next = box.firstElementChild; for (const li of list) if (li === next) next = next.nextElementSibling; else box.insertBefore(li, next); while (next) { const x = next.nextElementSibling; next.remove(); next = x; } };
    const tops = away.filter(w => w.archived && !teamsAbove(w).some(x => x.archived)), inAway = w => w.depth - [w, ...teamsAbove(w)].find(x => tops.includes(x)).depth, box = document.querySelector('.wsaways');
    const lines = []; for (const w of rows) { lines.push(shelf ? draw(w, inAway(w), false) : draw(w, w.depth, teamsHid(w) && !(beside && tasksWay(w)))); if (w === foot) { let li = ws.boxes.get(add.id); if (!li) { li = document.createElement('li'); li.className = 'wsr wsaddr'; li.innerHTML = teamsBox(add); ws.boxes = new Map([[add.id, li]]); } li.style.setProperty('--d', add.depth + 1); li.hidden = teamsHid(add) || teamsShut().has(add.id); lines.push(li); } }
    lay(lines, ul); ul.classList.toggle('wsany', ws.sel.size > 0);
    if (box) lay(ws.away ? away.map(w => draw(w, inAway(w), false)) : [], box);
    const say = (sel, html) => { const el = document.querySelector(sel); if (el && el.wsHtml !== html) { el.wsHtml = html; el.innerHTML = html; } }, kin = rows.filter(w => w.kids), some = kin.some(w => !teamsShut().has(w.id));
    say('[data-wshead]', '<span>' + (rows.length === 1 ? Hx('Say1Team5zko', "1 team") : Hx('SayTeams5qh1', "{} teams", n(rows.length))) + '</span>' + (kin.length > 1 ? '<button type="button" class="linkbtn" data-wsfolds="' + (some ? 1 : '') + '">' + (some ? Hx('SayFoldAll', "Fold all") : Hx('SayUnfoldAll', "Unfold all")) + '</button>' : '') + '<span class="wsgrow"></span>'
      + '<span class="wsnum" title="' + Hx('SayMembersWhoIsInATeamOrInATeamUnderItEachCount07n6', "Members: who is in a team or in a team under it, each counted once") + '">' + icon('user') + '</span><span class="wsnum" title="' + Hx('SayTeamsHowManyStandUnderItAtEveryLevel3oir', "Teams: how many stand under it, at every level") + '">' + pic('Workspaces', 'building') + '</span>');
    say('[data-wsawayh]', tops.length ? '<button type="button" class="linkbtn" data-wsaways aria-expanded="' + ws.away + '">' + icon(ws.away ? 'chevron-down' : 'chevron-right') + ' ' + Hx('SayArchived4p37', "Archived ({})", n(tops.length)) + '</button>' : '');
    say('[data-wsfoot]', (wsSeen.asked || []).length ? '<p class="pad dim">' + Hx('SayWaitingToBeLetIn8k14', "Waiting to be let in: {}", wsSeen.asked.map(w => esc(w.name)).join(', ')) + '</p>' : '');
    teamsBar(); ws.lit = new Set();
    // what had the focus has it still
    if (at) { const again = own.isConnected ? own : at.id && at.by ? document.querySelector('[data-wsid="' + at.id + '"] [' + at.by + ']') : null; if (again && document.activeElement !== again) { again.focus({ preventScroll: true }); if (caret && again === own) own.setSelectionRange(...caret); } }
    return true;
  }
  views.workspaces = async () => {
    document.title = W('Workspaces') + ' | ' + SITE.name;
    if (!ME) return signInFirst();
    const n0 = ws.n, open = teamsBy(ws.open), [r, p] = await Promise.all([get('/api/teams'), open ? get('/api/teams/project?project=' + encodeURIComponent(open.handle)).catch(() => null) : null]);
    if (!r || !r.ok) return appHead('Workspaces') + empty(Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"), (r && r.error) || '');
    if (!wsSeen || !ws.busy) teamsTake(r, wsSeen ? n0 : ws.n);
    if (p && open) ws.who.set(open.id, p);
    // a team opened by its address (/teams?team=Handle), as Tasks links to its people
    const asked = new URLSearchParams(location.search).get('team'), want = asked ? teamsList().find(w => w.handle.toLowerCase() === asked.toLowerCase() && !w.shut) : null;
    if (asked) { history.replaceState(null, '', location.pathname); if (want) { ws.open = want.id; teamLook(want); } }
    ready = () => { teamsDraw(); if (want) teamsShow(want); };
    const runs = teamsList().some(w => w.runs);
    return appHead('Workspaces') + '<div class="ws">' + teamsBox(null) + '<div class="wshead" data-wshead></div><ul class="wsl wstree"></ul><div class="wsawayh" data-wsawayh></div><ul class="wsl wsaways" data-wsaway></ul><div data-wsfoot></div>'
      + '<p class="hint pad">' + (runs ? Hx('SayDragATeamOntoAnotherToPutItUnderItOrBetweenT3tl6', "Drag a team onto another to put it under it, or between two to sort them, up to {} levels deep. Press its picture to choose several. Whoever is in a team opens every team under it.", n(wsSeen.deepest || 5)) : Hx('SayWhoRunsATeamMovesItRenamesItAndAddsTeamsUnde0s9t', "Who runs a team moves it, renames it and adds teams under it.")) + '</p><div class="tmass wsmass" data-wsmass hidden></div></div>';
  };
  document.addEventListener('click', e => {
    if (!e.target.closest) return; const on = s => e.target.closest(s);
    const opt = on('[data-wsopt]'); if (opt) { e.preventDefault(); return teamsPick(opt.closest('.wsbox').querySelector('input'), wsBox.items[Number(opt.dataset.wsopt)]); }
    if (on('[data-wsaddx]')) { ws.add = 0; return teamsDraw(); }
    if (on('[data-wsaways]')) { ws.away = !ws.away; return teamsDraw(); }
    const all = on('[data-wsfolds]'); if (all) { for (const w of teamsList()) if (w.kids) teamsFold(w.id, !!all.dataset.wsfolds); return teamsDraw(); }
    const li = on('.ws [data-wsid], .tstree > [data-wsid]'), w = li && teamsBy(li.dataset.wsid); if (!w || e.defaultPrevented) return;
    if (on('[data-wsfold]')) { teamsFold(w.id, !teamsShut().has(w.id)); return teamsDraw(); }
    if (on('[data-wsadd1]')) return teamsAdd(w);
    if (on('[data-wsedit]')) return teamsDo('edit', w);
    // anywhere else on the line opens it, in Teams
    if (on('.ws .wsl1') && !on('label, input, a, button:not([data-wsopen])') && !w.shut && !w.saving) { ws.open = ws.open === w.id ? 0 : w.id; if (ws.open) teamLook(w); teamsDraw(); }
  });
  // its menu, before anything else hears the press (as the ones of Tasks: a press beside an open menu closes it)
  document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('[data-wsmenu]'), w = b && teamsBy(b.closest('[data-wsid]').dataset.wsid); if (!w) return;
    e.preventDefault(); e.stopPropagation(); if (tk.menu && tk.menu.btn === b) return taskMenuClose();
    const can = teamsCan(w), or = { add: 'plus', move: 'arrow-right' };
    dotsMenu(b, menuChoices('TaskTeamMenu').filter(x => can[x.key]).map(x => [x.key, coverIcon(x.cover, or[x.key] || 'circle-info'), x.key === 'edit' ? menuFill(x.name, [W('workspace').toLowerCase()]) : x.name, x.key === 'delete'])); tk.menu.team = w;
  }, true);
  let wsSeen = null;
