  /* Spaces (born @Workspaces; the server's side is apps/5734145.js, and who is in a space and what that opens is spaces.js). The
     spaces a member opens, as a tree in which a whole company is set out in a few minutes.

     What is pressed shows at once. The tree is this page's own (wsSeen.list): a change is made in it, then sent, one after the
     other (spacesSave), and the answer to the last brings the tree as Mench has it. One that is refused says why, and the
     tree is read again. A move is undone from the line at the foot of the window, or with Ctrl or Cmd and Z (spacesUndo).

     The same tree stands beside the tasks. It is this code there too, from the same reading of Mench: spacesDraw draws
     whichever of the two is on the page, and only what a line says differs (spacesLine here, tasksSpace in apps/3897375.page.js).

       this file                     the tree, the box that finds and adds, a space's line and its menu
       apps/5734145.page.move.js     carrying spaces, choosing several, "Move under", the arrow keys
       apps/5734145.page.space.js     what a line opens: a space's people and its settings
       apps/5734145.page.teammate.js  the window that gives somebody an account and a place in a space */
  const ws = { open: 0, add: 0, away: false, sel: new Set(), last: 0, undo: [], n: 0, busy: 0, drop: 0, line: Promise.resolve(), made: 0, who: new Map(), lit: new Set(), boxes: new Map() };
  // The spaces whose subspaces are folded away, in Spaces and in Tasks alike: kept with the member (@FoldedSpaces, apps/5736774.keeps.js)
  let spacesFolded = null;
  function spacesShut() {
    if (spacesFolded) return spacesFolded; spacesFolded = new Set((ME && ME.kept && ME.kept.shut) || []);
    let was = []; try { was = JSON.parse(carried('mench.spaces.shut') || '[]'); } catch (e) { /* no list of ids */ } if (!spacesFolded.size && was.length) { spacesFolded = new Set(was.map(Number)); keepSoon('shut', [...spacesFolded]); }
    return spacesFolded; }
  const spacesFold = (id, shut) => { const s = spacesShut(); if (s.has(id) === !!shut) return; if (shut) s.add(id); else s.delete(id); keepSoon('shut', [...s]); };

  /* ---------- the tree, as this page has it: a list in the order it is drawn, each with the space above it in `under` ---------- */
  const spacesList = () => (wsSeen && wsSeen.list) || [];
  const spacesBy = id => spacesList().find(w => w.id === Number(id)) || null;
  const spacesAbove = w => { const out = []; for (let x = w && spacesBy(w.under); x; x = spacesBy(x.under)) out.push(x); return out; };      // nearest first
  const spacesWith = w => { const list = spacesList(), i = list.indexOf(w); let k = i + 1; while (k < list.length && list[k].depth > w.depth) k++; return i < 0 ? [] : list.slice(i, k); };      // a space, and every space under it
  const spacesNext = w => { const list = spacesList(), x = list[list.indexOf(w) + spacesWith(w).length]; return x && x.under === w.under ? x : null; };      // the one that stands after it, under the same space
  function spacesCount() {                                    // how many stand under each, and how deep they go
    const list = spacesList(); for (const w of [...list].reverse()) if (!w.shut) { const kids = list.filter(k => k.under === w.id); w.kids = kids.length; w.below = Math.max(0, ...kids.map(k => k.below + 1)); } }
  function spacesPut(w, to, before) {                         // under `to` (null: at the top), before that one or after them all
    const block = spacesWith(w), list = spacesList().filter(x => !block.includes(x)), stays = w.under === (to ? to.id : 0), deep = stays ? 0 : (to ? to.depth + 1 : 0) - w.depth, down = stays ? 0 : (to ? to.level + 1 : 1) - w.level;
    let i = before ? list.indexOf(before) : to ? list.indexOf(to) + 1 : list.length; if (!before && to) while (i < list.length && list[i].depth > to.depth) i++;
    for (const x of block) { x.depth += deep; x.level += down; }
    w.under = to ? to.id : 0; list.splice(i, 0, ...block); wsSeen.list = list; spacesCount();
  }
  /* Where this member may put a space: out of a space they run (at the top, one they run itself) and under another they run; never
     under itself or a space of its own, and no deeper than Mench allows with the spaces it brings along. Among the spaces it
     stands with, whoever runs the space above sorts them; the ones at the top of a list are sorted by whose list it is */
  const spacesMoves = w => !!w && (w.level > 1 ? !!(spacesBy(w.under) || {}).runs : !!w.runs);
  const spacesFits = (w, to) => spacesMoves(w) && (to ? !!to.runs && to.id !== w.id && to.id !== w.under && !spacesAbove(to).includes(w) && to.level + 1 + w.below <= (wsSeen.deepest || 5) : w.level > 1);
  const spacesSits = (w, to) => w.under === (to ? to.id : 0) ? !to || !!to.runs : spacesFits(w, to);

  /* ---------- what is changed: here at once, then on Mench ---------- */
  const spacesSaid = r => toast((r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"));
  function spacesTake(r, n) {                                 // the tree as the server has it, unless something was changed here since it was asked for
    if (!r || !Array.isArray(r.list) || n !== ws.n) return false;
    wsSeen = r; mySpaces.at = 0; if (spacesHeld) spacesHeld.list = spacesHeld.list.map(w => spacesBy(w.id)).filter(Boolean); return true; }
  /* Sent once the ones before it are saved, so a space is named by the handle it has by then: `body` makes what is sent, `done` is
     told the answer. A question the server asks first is put to the member (`words`: the question, and its button; or what asks it, given
     the answer, and gives back what is sent with it, or nothing). Where one is refused, the ones made after it are not sent */
  function spacesSave(body, done, words) {
    const k = ++ws.n; ws.busy++;
    const run = async () => {
      if (k <= ws.drop) return null;
      const send = more => post('/api/spaces', { ...body(), ...more, list: true }).catch(() => null);
      let r = await send(), no = false; if (r && r.ask) { const yes = typeof words === 'function' ? await words(r) : (await sure(words[0], words[1], r.ask)) && { confirmed: true }; no = !yes; r = no ? null : await send(yes); }
      if (r && r.ok) { if (done) done(r); if (spacesTake(r.now, k)) spacesDraw(); else mySpaces.at = 0; return r; }
      const n = ws.drop = ws.n; ws.undo = []; if (!no) spacesSaid(r);
      if (spacesTake(await ask('/api/spaces'), n)) spacesDraw();
      return null; };
    return (ws.line = ws.line.then(run, run).finally(() => { if (!--ws.busy && !pressed && !tk.menu && document.querySelector('.tstree')) taskAfter(); }));      // beside the tasks, their list is read again once all is saved (at the next beat, where the member goes on meanwhile: page/current.js)
  }
  window.addEventListener('beforeunload', e => { if (ws.busy) { e.preventDefault(); e.returnValue = ''; } });
  // Spaces put where they go, one after the other: [{ w, to, before }], `to` null for the top, `before` null for the last place
  function spacesGo(steps, back) {
    const undo = [], sent = [], at = x => x && spacesBy(x.id);
    for (const s of steps) {
      const w = at(s.w), to = at(s.to) || null, near = at(s.before), before = near && near !== w && near.under === (to ? to.id : 0) ? near : null; if (!w || (s.to && !to)) continue;
      const stays = w.under === (to ? to.id : 0); if (stays && spacesNext(w) === before) continue;      // it stands there
      undo.unshift({ w, to: spacesBy(w.under), before: spacesNext(w) }); sent.push({ w, to, before, stays });
      if (to && !to.kids) spacesFold(to.id, false);
      spacesPut(w, to, before); }
    if (!sent.length) return;
    if (!back) spacesKeep(() => spacesGo(undo, true));
    ws.lit = new Set(sent.map(s => s.w.id)); spacesDraw();
    const moved = sent.filter(s => !s.stays), one = moved.length === 1 ? moved[0] : null, last = moved[moved.length - 1];
    spacesSave(() => ({ do: 'move', steps: sent.map(s => ({ space: s.w.handle, ...(s.stays ? {} : { under: s.to ? s.to.handle : '' }), before: s.before ? s.before.handle : '' })) }), r => {
      if (back) return toast(Tx('SayPutBack', "Put back"));
      const said = !moved.length ? Tx('SayOrderSaved', "Order saved") : one ? (one.to ? Tx('SayIsUnder1xqf', "{} is under {}", one.w.name, one.to.name) : Tx('SayIsAtTheTop0bz6', "{} is at the top", one.w.name)) : last.to ? Tx('SaySpacesAreUnder61kn', "{} {spaces} are under {}", n(moved.length), last.to.name) : Tx('SaySpacesAreAtTheTop3158', "{} {spaces} are at the top", n(moved.length));
      const who = [r.gained && (r.gained === 1 ? Tx('Say1MorePersonHasAccess0t9i', "1 more person has access") : Tx('SayMorePeopleHaveAccess539i', "{} more people have access", n(r.gained))), r.lost && (r.lost === 1 ? Tx('Say1PersonNoLongerHasAccess1lf4', "1 person no longer has access") : Tx('SayPeopleNoLongerHaveAccess4qye', "{} people no longer have access", n(r.lost)))].filter(Boolean);
      if (moved.every(s => r.now.list.some(w => w.id === s.w.id))) spacesTold([said, ...who].join('. ')); else { ws.undo = []; toast([said, ...who].join('. ')); } }, [one ? Tx('SayMoveToTheTop2m3a', "Move {} to the top?", one.w.name) : Tx('SayMoveTheseSpacesToTheTop4f7a', "Move these {spaces} to the top?"), Tx('SayMove', "Move")]);
  }
  const spacesKeep = way => { ws.undo.push(way); if (ws.undo.length > 50) ws.undo.shift(); };
  function spacesUndo() { const way = ws.undo.pop(); if (way) way(); }
  const spacesTold = text => toast(text, spacesUndo, Tx('SayUndo', "Undo"));
  document.addEventListener('keydown', e => { if ((e.ctrlKey || e.metaKey) && !e.shiftKey && e.key.toLowerCase() === 'z' && ws.undo.length && document.querySelector('.wstree') && !/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName || '')) { e.preventDefault(); spacesUndo(); } });
  /* A space made on the spot: a name is all it needs, and its picture, its people and the rest wait for its line. Or one made of an
     entity that exists (`entity`: its handle and picture), with all that it holds. Its line stands there before the server has
     answered: the last under the space it was added to, or the first of the list */
  function spacesMake(name, to, entity) {
    const w = { id: --ws.made, handle: '', name, cover: entity ? entity.cover : '', under: 0, depth: 0, level: 1, below: 0, kids: 0, members: 1, role: 'admin', runs: true, saving: true };
    wsSeen.list = [w, ...spacesList()]; if (to) { spacesFold(to.id, false); spacesPut(w, to, null); }
    if (entity) ws.undo = []; else spacesKeep(() => { const now = spacesBy(w.id); if (now) spacesDrop(now, !now.kids && now.members < 2 && !now.staff); });      // an entity stays what it was made
    ws.lit = new Set([w.id]); spacesDraw();
    return spacesSave(() => ({ ...(entity ? { do: 'adopt', entity: entity.handle } : { do: 'new', name }), under: to ? to.handle : '' }), r => {
      const was = w.id, li = document.querySelector('.wstree > [data-wsid="' + was + '"]'); Object.assign(w, { id: r.id, handle: r.handle, name: r.name, saving: false });      // what was done to its line meanwhile holds for the space
      for (const x of spacesList()) if (x.under === was) x.under = w.id;
      for (const k of ['open', 'add', 'last']) if (ws[k] === was) ws[k] = w.id; if (ws.sel.delete(was)) ws.sel.add(w.id); if (ws.boxes.has(was)) { ws.boxes.set(w.id, ws.boxes.get(was)); ws.boxes.delete(was); }
      if (li) li.dataset.wsid = w.id; spacesDraw();
      if (entity) toast(Tx('SayIsASpace4cbd', "{} is {a space}", w.name)); else spacesTold(Tx('SaySpaceMade', "{Space} made")); }, [Tx('SayMakeASpace31cp', "Make {} {a space}?", name), Tx('SayMakeItASpace', "Make it {a space}")]);
  }
  // Put away, or brought back
  function spacesShelve(w, on, back) {
    w = spacesBy(w.id); if (!w) return; w.archived = on; if (!back) spacesKeep(() => spacesShelve(w, !on, true)); ws.lit = new Set([w.id]); spacesDraw();
    spacesSave(() => ({ do: on ? 'archive' : 'unarchive', space: w.handle }), () => back ? toast(Tx('SayPutBack', "Put back")) : spacesTold(on ? Tx('SayArchived', "Archived") : Tx('SayBackInYourSpaces', "Back in your {spaces}")));
  }
  // Taken off the lists of Mench, the spaces under it going up to where it stood. Asked first, but where one just made, with nobody else and nothing in it, is undone
  async function spacesDrop(w, undone) {
    if (!undone && !(await sure(Tx('SayDelete9whx', "Delete {}?", w.name), Tx('SayDelete', "Delete"), Tx('SayTheSpaceIsTakenOffTheListsItsMembersAreLetGo576n', "The {space} is taken off the lists, its {members} are let go, and the {spaces} under it go up to where it stood. Its {tasks} stay, without it. {Mench} keeps a history of it.")))) return;
    w = spacesBy(w.id); if (!w) return; const up = spacesBy(w.under); for (const k of spacesList().filter(x => x.under === w.id)) spacesPut(k, up, w);
    wsSeen.list = spacesList().filter(x => x !== w); spacesCount(); if (!undone) ws.undo = []; spacesDraw();
    spacesSave(() => ({ do: 'delete', space: w.handle, confirmed: true }), () => toast(undone ? Tx('SayPutBack', "Put back") : Tx('SayDeleted', "Deleted")));
  }

  /* ---------- the ⋯ of a space (@TaskSpaceMenu on Mench, the same one Tasks shows) ---------- */
  const spacesStarts = () => given('MayStartSpaces');          // whether its reader makes new ones: whoever may not finds one, asks to join it, and moves the ones they run
  const spacesCan = w => { const here = !!w.runs && !w.archived; return { edit: !!w.runs || !!w.sets, rules: here, add: here && spacesStarts() && w.level < (wsSeen.deepest || 5), move: spacesMoves(w) && !w.archived, duplicate: here && spacesStarts(), copyHandle: true, archive: here, unarchive: !!w.runs && !!w.archived, delete: !!w.runs }; };
  function spacesDo(what, w) {
    w = spacesBy(w.id); if (!w) return;
    if (what === 'edit') { mySpaces.at = 0; return act('editEntity', { k: 'entity', entity: w.handle }); }      // its own window, as for any entity; what is saved there shows on its line (page/act.js)
    if (what === 'rules') return taskRules(w);
    if (what === 'copyHandle') return copyText('@' + w.handle);
    if (what === 'pin' || what === 'unpin') return pinDo(what, { entity: w.handle });
    if (what === 'add') return spacesAdd(w);
    if (what === 'move') return spacesWhere([w]);
    if (what === 'archive' || what === 'unarchive') return spacesShelve(w, what === 'archive');
    if (what === 'delete') return spacesDrop(w);
    if (what === 'duplicate') { let id = 0; return spacesSave(() => ({ do: 'duplicate', space: w.handle }), r => { id = r.id; toast(Tx('SayDuplicatedAs6t14', "Duplicated as @{}", r.handle)); }).then(() => { const made = spacesBy(id); if (made) spacesShow(made); }); }
  }
  const spacesAdd = w => { ws.add = ws.add === w.id ? 0 : w.id; if (ws.add) spacesFold(w.id, false); if (ws.add && document.querySelector('.tasks.f2')) fold2Set('tasks', false); spacesDraw(); const i = document.querySelector('.wsaddr input'); if (ws.add && i) { i.focus({ preventScroll: true }); i.scrollIntoView({ block: 'nearest' }); } };
  // a space brought to where it is seen, whatever is folded above it
  function spacesShow(w) {
    for (const x of spacesAbove(w)) spacesFold(x.id, false); if ([w, ...spacesAbove(w)].some(x => x.archived)) ws.away = true; ws.lit = new Set([w.id]); spacesDraw();
    const li = document.querySelector('.wstree > [data-wsid="' + w.id + '"], .wsaways > [data-wsid="' + w.id + '"]'); if (!li) return;
    const r = li.getBoundingClientRect(); if (r.top < 70 || r.top > innerHeight - 90) li.scrollIntoView({ block: 'center' });
    const b = li.querySelector('[data-wsopen]'); if (b) b.focus({ preventScroll: true });
  }

  /* ---------- the box: it finds a space and asks to join it, and for whoever may start one it adds one, or makes an entity one ---------- */
  const wsBox = { items: [], at: 0, found: [], for: '', timer: 0, adding: false };      // adding: one was added since the caret came to it, so a list of names goes in one after the other
  const spacesBox = to => { const say = to ? Tx('SayNewSpaceUnder7iie', "New {space} under {}", to.name) : spacesStarts() ? Tx('SayFindASpaceOrAddOne13o8', "Find {a space}, or add one") : Tx('SayFindASpace', "Find {a space}");
    return '<div class="wsbox"><span class="wsic">' + icon(to ? 'plus' : 'search') + '</span><input type="text" data-wsq maxlength="' + longest('CharactersInANameLookedUp') + '" role="combobox" aria-expanded="false" aria-autocomplete="list" autocomplete="off" autocapitalize="words" spellcheck="false" enterkeyhint="done" placeholder="' + esc(say) + '" aria-label="' + esc(say) + '">'
      + (to ? '<button type="button" class="pmsib" data-wsaddx aria-label="' + Hx('SayClose', "Close") + '">' + icon('times') + '</button>' : '') + '<ul class="sug" role="listbox" hidden></ul></div>'; };
  const spacesBoxOf = el => el.closest('.wsaddr') ? spacesBy(ws.add) : null;      // the space its box adds to; none for the one over the list
  const spaceOfBox = el => el.dataset.wsq === 'member' ? spacesBy(el.closest('[data-wsid]').dataset.wsid) : null;      // the space whose people it adds to (apps/5734145.page.space.js)
  // What can be done with what is typed. In the box over the list, a space whose name begins so comes first, until one was added there; everywhere else a new one does
  function spacesOffers(typed, to) {
    const say = typed.trim().replace(/\s+/g, ' '), ref = say.startsWith('@'), low = spaceWords(say.replace(/^@/, '')); if (!low) return [];
    const words = w => [spaceWords(w.name), w.handle.toLowerCase()], begins = w => words(w).some(x => x.startsWith(low)), way = w => spacesAbove(w).reverse().map(x => x.name).join(' › ');
    const near = spacesList().filter(w => !w.saving && !w.archived && words(w).some(x => x.includes(low)) && (!to || spacesFits(w, to))).sort((a, b) => begins(b) - begins(a)).slice(0, nameMany())
      .map(w => ({ k: to ? 'put' : 'go', w, name: w.name, cover: w.cover, about: to ? (way(w) ? Tx('SayMoveItHereFrom58qq', "Move it here from {}", way(w)) : Tx('SayMoveItHere', "Move it here")) : way(w) || '@' + w.handle }));
    const found = wsBox.for === say ? wsBox.found : [], mine = h => spacesList().some(w => w.handle.toLowerCase() === h.toLowerCase());
    if (ref) { if (!spacesStarts()) return near; const h = say.slice(1), known = found.some(u => u.handle.toLowerCase() === h.toLowerCase());
      return [...near, ...found.filter(u => !mine(u.handle)).map(u => ({ k: 'adopt', ...u, about: '@' + u.handle + ' · ' + Tx('SayMakeItASpace', "Make it {a space}") })), ...(/^[A-Za-z0-9]{1,55}$/.test(h) && !known && !mine(h) ? [{ k: 'adopt', handle: h, name: '@' + h, cover: '', about: Tx('SayMakeItASpace', "Make it {a space}") }] : [])]; }
    const fresh = say.length > 1 && spacesStarts() ? [{ k: 'new', name: say, about: to ? '' : Tx('SayANewSpace', "A new {space}") }] : [], ask = to ? [] : found.filter(t => !mine(t.handle)).map(t => ({ k: t.asked ? 'asked' : 'join', ...t, about: t.asked ? Tx('SayAskedToJoin', "Asked to join") : '@' + t.handle + ' · ' + Tx('SayAskToJoin', "Ask to join") }));
    return to || wsBox.adding ? [...fresh, ...near, ...ask] : [...near.filter(o => begins(o.w)), ...fresh, ...near.filter(o => !begins(o.w)), ...ask];
  }
  function spacesSug(input) {
    const box = input.closest('.wsbox'), ul = box.querySelector('.sug'), typed = input.value.trim(), to = spacesBoxOf(input), who = spaceOfBox(input), items = wsBox.items = who ? spaceOffers(typed, who) : spacesOffers(typed, to); if (wsBox.at >= items.length) wsBox.at = 0;
    ul.innerHTML = items.length ? items.map((o, i) => '<li role="option" data-wsopt="' + i + '" aria-selected="' + (i === wsBox.at) + '"' + (o.k === 'asked' ? ' aria-disabled="true"' : '') + '><span class="wsic">' + (o.k === 'new' ? icon('plus') : o.k === 'mate' ? icon('user-plus') : coverIcon(o.cover, who ? 'user' : 'building')) + '</span><div><b>' + esc(o.k === 'new' || o.k === 'mate' ? Tx('SayAdd8fz4', "Add {}", o.name) : o.name) + '</b>' + (o.about ? '<span>' + esc(o.about) + '</span>' : '') + '</div></li>').join('')
      : typed && !who && !spacesStarts() && wsBox.for === typed.replace(/\s+/g, ' ') ? '<li class="tip">' + Hx('SayNoSpaceIsCalledThat2325', "No {space} is called that.") + '</li>'      // (said once the server found none either)
      : typed || who ? '' : '<li class="tip">' + (to ? Hx('SayTypeANameOrToTurnAnEntityIntoASpace9nnm', "Type a name, or @ to turn {an entity} into {a space}.") : spacesStarts() ? Hx('SayTypeANameToFindASpaceOrAddOneOrToTurnAnEntit2op2', "Type a name to find {a space} or add one, or @ to turn {an entity} into {a space}.") : Hx('SayTypeTheNameOfASpaceToFindItOrToAskToJoinIt9f30', "Type the name of {a space} to find it, or to ask to join it.")) + '</li>';
    ul.hidden = !ul.innerHTML; input.setAttribute('aria-expanded', String(!ul.hidden)); const on = ul.querySelector('[aria-selected="true"]'); if (on) on.scrollIntoView({ block: 'nearest' });
  }
  const spacesSugShut = box => { const ul = box && box.querySelector('.sug'); if (ul) { ul.hidden = true; ul.innerHTML = ''; box.querySelector('input').setAttribute('aria-expanded', 'false'); } };
  function spacesPick(input, o) {
    if (!o || o.k === 'asked') return; const to = spacesBoxOf(input), who = spaceOfBox(input); input.value = ''; Object.assign(wsBox, { found: [], for: '', at: 0 }); spacesSugShut(input.closest('.wsbox'));
    if (o.k === 'go') return spacesShow(o.w);
    if (o.k === 'mate') return void newTeammate({ space: who.handle, typed: o.name });
    wsBox.adding = o.k === 'new' || o.k === 'adopt';
    if (who) spaceAdd(who, o); else if (o.k === 'put') spacesGo([{ w: o.w, to, before: null }]); else if (o.k === 'join') spacesSave(() => ({ do: 'join', space: o.handle }), () => toast(Tx('SayAskedToJoin', "Asked to join"))); else spacesMake(o.name.replace(/^@/, ''), to, o.k === 'adopt' ? o : null);
    input.focus({ preventScroll: true });                      // ready for the next one
  }
  document.addEventListener('input', e => {
    const input = e.target.closest && e.target.closest('[data-wsq]'); if (!input) return;
    wsBox.at = 0; spacesSug(input); clearTimeout(wsBox.timer);
    const say = input.value.trim().replace(/\s+/g, ' '), who = spaceOfBox(input), ref = !!who || say.startsWith('@'), to = spacesBoxOf(input); if (ref ? say.replace('@', '').length < 1 : to || say.length < 2) return;
    wsBox.timer = setTimeout(async () => {
      const r = await ask(ref ? '/api/suggest?sign=@&of=' + (who ? 'members' : 'mine') + '&q=' + encodeURIComponent(say.replace(/^@/, '')) : '/api/spaces?find=' + encodeURIComponent(say)); if (!input.isConnected || input.value.trim().replace(/\s+/g, ' ') !== say) return;
      const kept = wsBox.items[wsBox.at], same = o => kept && o.k === kept.k && (o.handle || '') === (kept.handle || '') && o.w === kept.w;
      wsBox.found = ref ? (Array.isArray(r) ? r : []).map(u => ({ handle: u.name, name: u.title || u.name, cover: u.cover })) : (r && r.found) || []; wsBox.for = say;
      if (wsBox.at) wsBox.at = Math.max(0, (who ? spaceOffers(say, who) : spacesOffers(say, to)).findIndex(same)); if (document.activeElement === input) spacesSug(input); }, 130);
  });
  document.addEventListener('focusin', e => { if (e.target.matches && e.target.matches('[data-wsq]')) { wsBox.adding = false; spacesSug(e.target); } });
  document.addEventListener('focusout', e => { if (e.target.matches && e.target.matches('[data-wsq]')) spacesSugShut(e.target.closest('.wsbox')); });
  document.addEventListener('pointerdown', e => { if (e.target.closest && e.target.closest('.wsbox .sug')) e.preventDefault(); });      // a press on an offer leaves the caret in the box
  document.addEventListener('mousedown', e => { if (e.target.closest && e.target.closest('.wsbox .sug')) e.preventDefault(); });
  document.addEventListener('keydown', e => {
    const input = e.target.closest && e.target.closest('[data-wsq]'); if (!input || e.isComposing) return;
    const step = e.key === 'ArrowDown' ? 1 : e.key === 'ArrowUp' ? -1 : 0, k = wsBox.items.length;
    if (step && k) { e.preventDefault(); wsBox.at = (wsBox.at + step + k) % k; return spacesSug(input); }
    if (e.key === 'Enter') { e.preventDefault(); return spacesPick(input, wsBox.items[wsBox.at]); }
    if (e.key === 'Escape') { e.preventDefault(); if (input.value) { input.value = ''; return spacesSug(input); } if (input.closest('.wsaddr')) { ws.add = 0; return spacesDraw(); } spacesSugShut(input.closest('.wsbox')); input.blur(); }
  });

  /* ---------- a line, and the list of them ---------- */
  const spacesHid = w => spacesAbove(w).some(x => spacesShut().has(x.id));      // folded away with a space above it
  const spacesAway = w => !!w.archived || spacesAbove(w).some(x => x.archived);
  /* At the end of a line, two numbers, each under its picture at the head of the list: the people, and the spaces under it.
     Resting on one says what it counts */
  const spacesPeople = w => { const all = w.members === 1 ? Tx('Say1Member437x', "1 {member}") : Tx('SayMembers2ptg', "{} {members}", n(w.members)), own = w.direct === undefined ? w.members : w.direct;
    return (own < w.members ? Tx('SayInItOnlyInSpacesUnderIt8xz8', "{}: {} in it, {} only in {spaces} under it", all, n(own), n(w.members - own)) : all) + (w.staff ? '. ' + Tx('SayMoreFromItsConnections95nw', "{} more from its {connections}", n(w.staff)) : ''); };
  const spacesNums = w => { const put = spacesAway(w), under = spacesWith(w).slice(1).filter(x => put || !spacesAway(x)), k = under.length, near = under.filter(x => x.under === w.id).length;
    const cell = (num, say) => '<span class="wsnum" title="' + esc(say) + '">' + (num ? n(num) : '') + (num ? '<span class="vh"> ' + esc(say) + '</span>' : '') + '</span>';
    return cell(w.members, spacesPeople(w)) + cell(k, !k ? Tx('SayNoSpaceUnderIt', "No {space} under it") : k === near ? (k === 1 ? Tx('Say1SpaceUnderIt55vc', "1 {space} under it") : Tx('SaySpacesUnderIt5kq5', "{} {spaces} under it", n(k))) : Tx('SaySpacesUnderItOfThemRightUnderIt5r7j', "{} {spaces} under it, {} of them right under it", n(k), n(near))); };
  // One line a space: its picture, which chooses it, its name, which opens it and says by its mark whether it is open, for who runs it
  // a plus, a pen and a menu (on a phone the menu alone, so that a name keeps its room), and at the end its two numbers
  const spacesGrip = w => !spacesAway(w) && (spacesMoves(w) || spacesSits(w, spacesBy(w.under))) ? '<button type="button" class="wsgrip" data-wsgrip aria-label="' + Hx('SayMoveDragItOrUseTheArrowKeys941v', "Move {}: drag it, or use the arrow keys", esc(w.name)) + '"></button>' : '<span class="wsgrip"></span>';
  function spacesTwist(w) { const shut = spacesShut().has(w.id), name = esc(w.name);
    return w.kids ? '<button type="button" class="wstw" data-wsfold aria-expanded="' + !shut + '" aria-label="' + (shut ? Hx('SayShowTheSpacesUnder20fo', "Show the {} {spaces} under {}", n(w.kids), name) : Hx('SayHideTheSpacesUnder5myk', "Hide the {spaces} under {}", name)) + '">' + icon(shut ? 'chevron-right' : 'chevron-down') + '</button>' : '<span class="wstw"></span>'; }
  function spacesLine(w) {
    const can = spacesCan(w), open = ws.open === w.id, asks = w.asking || 0, name = esc(w.name), glyph = coverIcon(w.cover, 'building'), sel = ws.sel.has(w.id);
    const but = (attr, ic, say, cls = '') => '<button type="button" class="pmsib ' + cls + '" ' + attr + ' title="' + say + '" aria-label="' + say + '">' + ic + '</button>', mark = (ic, say) => '<span class="wsglobe" title="' + say + '">' + icon(ic) + '</span>';
    return '<div class="wsl1">' + spacesGrip(w) + spacesTwist(w)
      + (can.move ? '<label class="wsic wstick" title="' + Hx('SayChoose4co8', "Choose {}", name) + '"><input type="checkbox" data-wstick' + (sel ? ' checked' : '') + ' aria-label="' + Hx('SayChoose4co8', "Choose {}", name) + '">' + glyph + '</label>' : '<span class="wsic">' + glyph + '</span>')
      + (w.shut || w.saving ? '<span class="wst"><b>' + name + '</b></span>' : '<button type="button" class="wst" data-wsopen aria-expanded="' + open + '" title="' + (open ? Hx('SayCloseItsPeopleAndSettings', "Close its people and settings") : Hx('SayOpenItsPeopleAndSettings', "Open its people and settings")) + '"><b>' + name + '</b><i class="wscar" aria-hidden="true">' + icon('chevron-down') + '</i><small class="dim wsh">@' + esc(w.handle) + '</small></button>')
      + (w.everywhere ? mark('globe', Hx('SayThisOneStandsForTheWholePlatform', "This one stands for the whole platform")) : '')
      + (w.closed ? mark('lock', w.shut ? Hx('SayClosedToTheSpacesAboveItAndSoToYou512z', "Closed to the {spaces} above it, and so to you") : Hx('SayClosedToTheSpacesAboveIt', "Closed to the {spaces} above it")) : '')
      + (asks ? '<span class="wsasks">' + (asks === 1 ? Hx('Say1AsksToJoin5xvo', "1 asks to join") : Hx('SayAskToJoin7lqy', "{} ask to join", n(asks))) + '</span>' : '')
      + (w.saving ? '<span class="wsdos"></span>' : '<span class="wsdos">' + (can.add ? but('data-wsadd1', icon('plus'), Hx('SayAddASpaceUnder1w0s', "Add {a space} under {}", name), 'wsdo') : '') + (can.edit ? but('data-wsedit', icon('pen') || '✎', Hx('SayEdit9u9z', "Edit {}", name), 'wsdo') : '') + but('data-wsmenu aria-haspopup="menu"', icon('ellipsis') || '⋯', Hx('SayMoreFor5o70', "More for {}", name)) + '</span>') + spacesNums(w) + '</div>';
  }
  /* The list as it now stands. A line is kept as long as its space is, and drawn again only where it says something else, so what is
     open or being typed under it stays, and so does the caret. Answers whether the list is on the page. Beside the tasks (.tstree)
     a line leads to its tasks and opens nothing under it, and the archived ones stand in the place of the others in Archived */
  function spacesDraw() {
    const ul = document.querySelector('.wstree'); if (!ul || !wsSeen) return false;
    const beside = ul.matches('.tstree'), shelf = beside && tk.view === 'archived'; if (beside) tasksTree();
    const on = document.activeElement, own = on && ul.contains(on) ? on : null, at = own && { id: own.closest('[data-wsid]') && own.closest('[data-wsid]').dataset.wsid, by: [...own.attributes].map(a => a.name).find(a => a.startsWith('data-ws')) }, caret = own && own.selectionStart !== undefined && own.type === 'text' ? [own.selectionStart, own.selectionEnd] : null;
    for (const id of ws.sel) if (!spacesBy(id)) ws.sel.delete(id); if (!spacesBy(ws.open)) ws.open = 0; if (!spacesBy(ws.add)) ws.add = 0;
    const had = new Map([...document.querySelectorAll('.wstree > [data-wsid], .wsaways > [data-wsid]')].map(li => [Number(li.dataset.wsid), li])), away = spacesList().filter(spacesAway), rows = shelf ? away : spacesList().filter(w => !away.includes(w)), add = spacesBy(ws.add), foot = add && spacesWith(add).filter(w => rows.includes(w)).pop();
    const draw = (w, deep, hid) => {
      let li = had.get(w.id); if (!li) { li = document.createElement('li'); li.dataset.wsid = w.id; li.innerHTML = '<div></div>'; li.addEventListener('animationend', e => { if (e.target === li.firstElementChild) li.classList.remove('wslit'); }); }
      const html = beside ? tasksSpace(w) : spacesLine(w); if (li.wsHtml !== html && !(spacesHeld && spacesHeld.li === li)) { li.wsHtml = html; li.firstElementChild.outerHTML = html; }
      li.classList.add('wsr'); for (const [c, is] of [['open', ws.open === w.id], ['wspicked', ws.sel.has(w.id)], ['wsghost', !!w.saving], ['wsmine', !!li.querySelector('button.wsgrip')]]) li.classList.toggle(c, is);
      if (ws.lit.has(w.id)) { li.classList.remove('wslit'); void li.offsetWidth; li.classList.add('wslit'); }
      li.hidden = hid; li.style.setProperty('--d', deep); if (beside) li.classList.toggle('tsnear', hid && tasksWay(spacesBy(w.under))); else spaceDraw(w, li); return li; };
    const lay = (list, box) => { let next = box.firstElementChild; for (const li of list) if (li === next) next = next.nextElementSibling; else box.insertBefore(li, next); while (next) { const x = next.nextElementSibling; next.remove(); next = x; } };
    const tops = away.filter(w => w.archived && !spacesAbove(w).some(x => x.archived)), inAway = w => w.depth - [w, ...spacesAbove(w)].find(x => tops.includes(x)).depth, box = document.querySelector('.wsaways');
    const lines = []; for (const w of rows) { lines.push(shelf ? draw(w, inAway(w), false) : draw(w, w.depth, spacesHid(w) && !(beside && tasksWay(w)))); if (w === foot) { let li = ws.boxes.get(add.id); if (!li) { li = document.createElement('li'); li.className = 'wsr wsaddr'; li.innerHTML = spacesBox(add); ws.boxes = new Map([[add.id, li]]); } li.style.setProperty('--d', add.depth + 1); li.hidden = spacesHid(add) || spacesShut().has(add.id); lines.push(li); } }
    lay(lines, ul); ul.classList.toggle('wsany', ws.sel.size > 0);
    if (box) lay(ws.away ? away.map(w => draw(w, inAway(w), false)) : [], box);
    const say = (sel, html) => { const el = document.querySelector(sel); if (el && el.wsHtml !== html) { el.wsHtml = html; el.innerHTML = html; } }, kin = rows.filter(w => w.kids), some = kin.some(w => !spacesShut().has(w.id)), theirs = rows.filter(w => !w.shut).length;      // (one closed to them has its line, and is none of theirs: `count`, apps/5734145.js)
    say('[data-wshead]', '<span>' + (theirs === 1 ? Hx('Say1Space4p4n', "1 {space}") : Hx('SaySpaces41ne', "{} {spaces}", n(theirs))) + '</span>' + (kin.length > 1 ? '<button type="button" class="linkbtn" data-wsfolds="' + (some ? 1 : '') + '">' + (some ? Hx('SayFoldAll', "Fold all") : Hx('SayUnfoldAll', "Unfold all")) + '</button>' : '') + '<span class="wsgrow"></span>'
      + '<span class="wsnum" title="' + Hx('SayMembersWhoIsInASpaceOrInASpaceUnderItEachCou4qyi', "{Members}: who is in {a space} or in {a space} under it, each counted once") + '">' + icon('user') + '</span><span class="wsnum" title="' + Hx('SaySpacesHowManyStandUnderItAtEveryLevel4mey', "{Spaces}: how many stand under it, at every level") + '">' + pic('Workspaces', 'building') + '</span>');
    say('[data-wsawayh]', tops.length ? '<button type="button" class="linkbtn" data-wsaways aria-expanded="' + ws.away + '">' + icon(ws.away ? 'chevron-down' : 'chevron-right') + ' ' + Hx('SayArchived4p37', "Archived ({})", n(tops.length)) + '</button>' : '');
    say('[data-wsfoot]', (wsSeen.asked || []).length ? '<p class="pad dim">' + Hx('SayWaitingToBeLetIn8k14', "Waiting to be let in: {}", wsSeen.asked.map(w => esc(w.name)).join(', ')) + '</p>' : '');
    spacesBar(); ws.lit = new Set();
    // what had the focus has it still
    if (at) { const again = own.isConnected ? own : at.id && at.by ? document.querySelector('[data-wsid="' + at.id + '"] [' + at.by + ']') : null; if (again && document.activeElement !== again) { again.focus({ preventScroll: true }); if (caret && again === own) own.setSelectionRange(...caret); } }
    return true;
  }
  const spacesAt = () => { const w = spacesBy(ws.open), to = appOn('spaces', w ? '@' + w.handle : ''); if (location.pathname + location.search !== to) { history.replaceState(null, '', to); render.where = location.pathname + location.search; } };      // the address, of the space that is open now: in Spaces, or in its tab of People
  views.spaces = async arg => {
    document.title = W('Workspaces') + ' | ' + SITE.name;
    if (!ME) return signInFirst();
    const n0 = ws.n, open = spacesBy(ws.open), [r, p] = await Promise.all([get('/api/spaces'), open ? get('/api/spaces/one?space=' + encodeURIComponent(open.handle)).catch(() => null) : null]);
    if (!r || !r.ok) return appHead('Workspaces') + empty(Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"), (r && r.error) || '');
    if (!wsSeen || !ws.busy) spacesTake(r, wsSeen ? n0 : ws.n);
    if (p && open) ws.who.set(open.id, p);
    // a space opened by its address (/spaces/@Handle), as Tasks links to its people. The address goes on saying which one is open
    const asked = onOf(arg).entity.toLowerCase(), came = render.where !== location.pathname + location.search, want = came && asked ? spacesList().find(w => w.handle.toLowerCase() === asked && !w.shut) : null;
    if (came) ws.open = want ? want.id : 0; if (want) spaceLook(want); spacesAt();
    ready = () => { spacesDraw(); if (want) spacesShow(want); };
    const runs = spacesList().some(w => w.runs);
    return appHead('Workspaces') + '<div class="ws">' + spacesBox(null) + '<div class="wshead" data-wshead></div><ul class="wsl wstree"></ul><div class="wsawayh" data-wsawayh></div><ul class="wsl wsaways" data-wsaway></ul><div data-wsfoot></div>'
      + '<p class="hint pad">' + (runs ? Hx('SayDragASpaceOntoAnotherToPutItUnderItOrBetween61qj', "Drag {a space} onto another to put it under it, or between two to sort them, up to {} levels deep. Press its picture to choose several. Whoever is in {a space} opens every {space} under it.", n(wsSeen.deepest || 5)) : !spacesList().length ? (spacesStarts() ? Hx('SayYouAreInNoSpaceYetTypeANameAboveToStartOneOf185u', "You are in no {space} yet. Type a name above to start one of your own: you run it, and choose who is in it. Or type the name of one there is, and ask to be let in.") : Hx('SayYouAreInNoSpaceYetTypeTheNameOfOneAboveAndAs6baf', "You are in no {space} yet. Type the name of one above, and ask to be let in.")) : Hx('SayWhoRunsASpaceMovesItRenamesItAndChoosesWhoIs24ql', "Who runs {a space} moves it, renames it and chooses who is in it.")) + '</p><div class="tmass wsmass" data-wsmass hidden></div></div>';
  };
  views.spaces.patch = spacesDraw;      // (read again, it draws what changed in place: page/current.js)
  document.addEventListener('click', e => {
    if (!e.target.closest) return; const on = s => e.target.closest(s);
    const opt = on('[data-wsopt]'); if (opt) { e.preventDefault(); return spacesPick(opt.closest('.wsbox').querySelector('input'), wsBox.items[Number(opt.dataset.wsopt)]); }
    if (on('[data-wsaddx]')) { ws.add = 0; return spacesDraw(); }
    if (on('[data-wsaways]')) { ws.away = !ws.away; return spacesDraw(); }
    const all = on('[data-wsfolds]'); if (all) { for (const w of spacesList()) if (w.kids) spacesFold(w.id, !!all.dataset.wsfolds); return spacesDraw(); }
    const li = on('.ws [data-wsid], .tstree > [data-wsid]'), w = li && spacesBy(li.dataset.wsid); if (!w || e.defaultPrevented) return;
    if (on('[data-wsfold]')) { spacesFold(w.id, !spacesShut().has(w.id)); return spacesDraw(); }
    if (on('[data-wsadd1]')) return spacesAdd(w);
    if (on('[data-wsedit]')) return spacesDo('edit', w);
    // anywhere else on the line opens it, in Spaces
    if (on('.ws .wsl1') && !on('label, input, a, button:not([data-wsopen])') && !w.shut && !w.saving) { ws.open = ws.open === w.id ? 0 : w.id; spacesAt(); if (ws.open) spaceLook(w); spacesDraw(); }
  });
  // its menu, before anything else hears the press (as the ones of Tasks: a press beside an open menu closes it)
  document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('[data-wsmenu]'), w = b && spacesBy(b.closest('[data-wsid]').dataset.wsid); if (!w) return;
    e.preventDefault(); e.stopPropagation(); if (tk.menu && tk.menu.btn === b) return taskMenuClose();
    const pin = pinCan({ entity: w.handle }), can = { ...spacesCan(w), pin: pin === 'pin', unpin: pin === 'unpin' }, or = { add: 'plus', move: 'arrow-right', pin: 'plus', unpin: 'times' };
    dotsMenu(b, menuChoices('TaskTeamMenu').filter(x => can[x.key]).map(x => [x.key, coverIcon(x.cover, or[x.key] || 'circle-info'), x.key === 'edit' ? menuFill(x.name, [Tx('SaySpace5mps', "{space}")]) : x.name, x.key === 'delete'])); tk.menu.space = w;
  }, true);
  let wsSeen = null;
