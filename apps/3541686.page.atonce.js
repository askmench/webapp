  /* ---------- what is done in Messages shows at once ----------
     A conversation that is marked, given to somebody, answered or reacted to shows so as it is pressed: in its row, in the numbers of the tabs, over the conversation itself and beside Messages in the left menu. The server is
     told behind that (atOnce, page/atonce.js).

     The list is kept as the server gave it (msgSide.base), and so is each conversation that was opened (talks). What the page shows is made of these, with what was changed here since laid over them. So a reading that comes
     late takes nothing back, and what the server refuses is gone once both are made again without it. A list or a conversation that was read on this page before stands there with the press that opens it, and is read again
     behind it. */
  const talk = { t: null, now: null, on: '', drawn: '' };      // the open conversation: as it was read (t), as it stands now (now), and what its column shows: of which one (on), and as it was drawn (drawn)
  const talks = new Map(), sides = new Map();      // the conversations and the lists read on this page, the newest last
  const keepOf = (all, key, what, most) => { all.delete(key); all.set(key, what); if (all.size > most) all.delete(all.keys().next().value); };
  const stands = t => (t.snoozed ? 'snoozed' : t.done ? 'done' : 'pending');

  /* What a mark makes of a conversation, of its row or of the open one, as the server has it (act and mark, 3541686.js, 3541686.own.js). `x`: until when it is snoozed, or who it is given to; `open`: it is the open one, which is
     read as it shows. What somebody says is pending, or wakes, is new again where it is a guest's */
  const waitsAgain = (t, x, open) => ({ done: false, snoozed: undefined, read: !t.own && !open ? false : t.read });
  const MARKED = {
    read: () => ({ read: true }), unread: () => ({ read: false, done: false, snoozed: undefined }), done: () => ({ done: true, snoozed: undefined, read: true }), pending: waitsAgain, unsnooze: waitsAgain, snooze: (t, x) => ({ done: true, snoozed: x, read: true }),
    priority: () => ({ priority: true }), unpriority: () => ({ priority: false }), star: () => ({ starred: true }), unstar: () => ({ starred: false }), assign: (t, x) => ({ assigned: x }), unassign: () => ({ assigned: undefined }),
    mine: t => (t.a && t.a.assistant ? { a: { ...t.a, assistant: { ...t.a.assistant, answers: false, why: 'taken', who: ME.name || ME.handle } } } : {}), back: t => (t.a && t.a.assistant ? { a: { ...t.a, assistant: { ...t.a.assistant, answers: true } } } : {})
  };
  const INSTEAD = { done: 'stands', pending: 'stands', snooze: 'stands', unsnooze: 'stands', star: 'star', unstar: 'star', priority: 'flag', unpriority: 'flag', assign: 'whose', unassign: 'whose', mine: 'turn', back: 'turn' };      // which of them take the place of one another while they wait to be told

  /* The list as it stands now: every row, and the numbers that go with them. A row that is of another list now (`away`) is not shown, and one that is of this one now stands in it, also where it was pressed in another */
  function sideLay() {
    const b = msgSide.base, bx = b && b.box; if (!b) return; if (bx) keepOf(sides, b.sig, b, 12);
    const r = laid('inbox', { as: new Map(), rows: new Map(b.rows), groups: b.groups.map(g => ({ ...g })), box: bx && { ...bx, tabs: bx.tabs && { ...bx.tabs }, sources: bx.sources && bx.sources.map(x => ({ ...x })), views: bx.views && bx.views.map(v => ({ ...v })) } }, 0);
    if (r.moved && !chatState.group) r.rows = new Map([...r.rows].sort(([, p], [, s]) => (Date.parse(s.time) || 0) - (Date.parse(p.time) || 0)));
    Object.assign(msgSide, { rows: new Map([...r.rows].filter(([, t]) => !t.away)), groups: r.groups.filter(g => g.count > 0), box: r.box, more: b.more }); if (r.box) viewNums(r.box);
  }
  /* One conversation as a change makes it, and the numbers that follow. Every row says when it was asked for (`asked`), and so do the numbers, which may have come with another list: what was known by then is not laid over them
     once more. `c.had`: how each stood as it was pressed, for a list that does not hold it, and for numbers its row did not come with. A list that was asked for while the change was on its way may know of it already: its row says
     so then, or is not in it any more (`here`: it was, as it was pressed), and what came with that list is right as it is (`seen`: when it was asked for). r.as: how each stands by now, for the numbers */
  const leftAs = new Map();      // the rows that left the list, as they were then: one that is taken back comes in again where it stood
  const knewIt = (c, at) => (c.told && c.told <= at) || c.seen <= at, seenBy = (c, at) => { if (c.left && c.left <= at) c.seen = Math.min(c.seen || at, at); };
  function rowAs(r, c, tag, set) {
    const row = r.rows.get(tag), had = c.had.get(tag), asked = row ? row.asked : msgSide.base.asked, went = !row && had.here && c.sig === msgSide.sig, made = x => ({ ...x, ...set(x) }), by = (x, k, d) => { if (x && Number.isFinite(x[k])) x[k] = Math.max(0, x[k] + d); };
    if (c.counts && c.told && c.told <= asked && !(r.box && c.told > r.box.asked)) return;
    if (went || (row && had.t && stands(had.t) !== stands(made(had.t)) && stands(row) === stands(made(row)))) seenBy(c, asked);
    const here = !!r.box && !knewIt(c, r.box.asked), stood = (here && (r.as.get(tag) || (row && row.asked === r.box.asked && row))) || had.t;
    if (stood && (here || !c.by.has(tag))) {
      const now = made(stood), from = stands(stood), to = stands(now); c.by.set(tag, Number(to === 'pending') - Number(from === 'pending')); c.counts = { messages: [...c.by.values()].reduce((sum, d) => sum + d, 0) };
      if (here) { r.as.set(tag, now); if (from !== to) for (const [k, d] of [[from, -1], [to, 1]]) { by(r.box.tabs, k, d); by((r.box.sources || []).find(x => x.handle === stood.source), k, d); } }
    }
    const t = row || (went ? null : had.t); if (!t || (row && c.told && c.told <= asked)) return;
    const now = made(t), from = stands(t), to = stands(now), fits = chatState.state === 'all' || chatState.source === '~requests' || to === chatState.state, was = !row || !!t.away, out = !!t.gone || (from === to ? was : !fits);
    const v = openView(), comes = !row && !out && !t.bones && !chatState.view && !inFilters() && !knewIt(c, asked); if (!row && !comes) return;
    r.rows.set(tag, { ...now, away: out }); if (comes || now.time !== t.time) r.moved = true; if (out && !was) leftAs.set(tag, now);
    if (out !== was) { const d = out ? -1 : 1; by(r.box, 'matching', d); by(r.groups.find(g => g.key === t.group), 'count', d); if (v && here && !inFilters()) by(r.box.views.find(x => x.no === v.no), 'count', d); }
  }
  // the open conversation as a row of the list, and how a conversation stands as it is pressed: its row, the one it was before it left the list, the open one, or, of many that were picked from this list and are not read yet, as all of them stand
  const rowOfTalk = r => { const m = r.items.filter(x => x.type === 'msg').pop(); return { tag: r.tag, own: r.own, kind: r.kind, agent: !!r.agent || undefined, with: r.with, title: r.title, called: r.called, way: r.way, source: r.own ? '~' + r.kind : (r.source || {}).handle, time: m ? m.time : null, done: r.done, snoozed: r.snoozed, read: r.read, priority: r.priority, starred: r.starred, assigned: r.assigned,
    last: m ? { way: m.mine || m.way === 'out' ? 'out' : 'in', mine: m.mine || undefined, who: '', text: bareWords(m.text).slice(0, 300), files: (m.files || []).length || undefined } : undefined }; };
  const rowNow = tag => { const row = msgSide.rows.get(tag); if (row) return { t: row, here: true }; const open = talk.now && talk.now.r.tag === tag ? rowOfTalk(talk.now.r) : null, t = open || leftAs.get(tag); return { t: t || (chatState.state === 'all' ? null : { tag, bones: true, done: chatState.state !== 'pending', snoozed: chatState.state === 'snoozed' ? '-' : undefined }) }; };
  function changeOf(tags, more) {
    const on = tags.map(tag => 'talk/' + tag), past = more.part && undone.find(x => x.had && x.part === more.part && !x.left && String(x.on) === String(on)), last = tag => undone.filter(x => x.had && x.had.has(tag)).pop();      // past: the one it takes the place of (atOnce), which then never was
    return { on, sig: msgSide.sig, had: new Map(tags.map(tag => { const is = rowNow(tag); return [tag, past && last(tag) === past ? { ...is, t: past.had.get(tag).t } : is]; })), by: new Map(), quiet: true, show: () => msgSoon(), ...more };
  }
  /** One mark on one conversation, or on many (a hundred at most) */
  function talkMark(tags, what, x) {
    const c = changeOf(tags, { part: INSTEAD[what] || what, to: what === 'done' || what === 'pending' ? '/api/inbox/done' : '/api/inbox/act',
      body: { ...(tags.length === 1 ? { thread: tags[0] } : { threads: tags }), ...(what === 'done' || what === 'pending' ? { done: what === 'done' } : { do: what, until: what === 'snooze' ? x : undefined, to: what === 'assign' ? x.handle : undefined }) },
      lay: (r, kind) => { const open = talk.t && talk.t.r.tag; if (kind === 'talk' && tags.includes(r.tag)) Object.assign(r, MARKED[what](r, x, true)); if (kind === 'inbox') for (const tag of tags) rowAs(r, c, tag, t => MARKED[what](t, x, tag === open)); },
      no: what === 'read' ? () => true : undefined });      // (whoever opened a conversation asked for nothing: it is said again as it opens next)
    return atOnce(c);
  }

  /* ---------- what somebody writes ----------
     It stands at the end of its conversation as it is sent, with a clock until it is there, and the box is free for the next one. They arrive in the order they were written. What is refused, or did not arrive, comes back into
     the box it was written in, with the reason. An answer to a guest leaves for another service, and is never sent a second time by itself. */
  let wroteAt = 0; const wroteAs = new Map(), nameless = new Set();      // wroteAs: by what a message went here before it had its hashtag: it stays the same line on the page; nameless: the ones that have none yet
  const nameOf = m => m.hashtag || m.tag, bareWords = s => String(s || '').replace(/\s+/g, ' ').trim();
  function wrote(tag, item, back, { makes, ...more } = {}) {      // (makes: what it makes of its conversation where it answers nobody, { row, talk }: what is for teammates alone, apps/3541686.page.teamonly.js)
    const key = '~' + ++wroteAt, open = talk.t && talk.t.r.tag === tag ? talk.t : null, were = new Set((open ? open.r.items : []).map(nameOf)), its = bareWords(item.text), line = { type: 'msg', time: new Date().toISOString(), seen: [], ...item };
    const last = { way: 'out', mine: true, who: '', text: its.slice(0, 300), files: (item.files || []).length || undefined }, answered = { done: true, snoozed: undefined, read: true, begun: undefined, bare: undefined, request: undefined };
    const c = changeOf([tag], { ...more, key, its, were, yes: r => { if (r.hashtag) namedNow(c, r.hashtag); }, no: r => { nameless.delete(c); return back(r); },
      lay(r, kind) {
        if (kind === 'inbox') return rowAs(r, c, tag, () => (makes ? { ...makes.row, time: line.time } : { ...answered, last, time: line.time })); if (kind !== 'talk' || r.tag !== tag) return;
        Object.assign(r, makes ? makes.talk : { ...answered, fresh: undefined }); if (!r.before && r.only !== 'acts' && !(c.is && r.items.some(m => nameOf(m) === c.is))) r.items = [...r.items, { ...line, [line.way ? 'tag' : 'hashtag']: c.is || key, waits: !c.told, soon: !c.is }];
      } });
    Object.assign(chatState, { bottom: true, drop: '' }); nameless.add(c); atOnce(c); if (open && open.before) go(chatHref(open.key));      // (written under what was said earlier: on to the latest)
  }
  // One has its hashtag now, as the server said, or as the conversation was read: of a guest's it says none, and it may hold a message already while its word of that is still on its way
  const namedNow = (c, tag) => { wroteAs.set(c.is = tag, c.key); nameless.delete(c); };
  function namedIn(r) { for (const c of nameless) { const it = c.had.has(r.tag) && r.items.find(m => m.type === 'msg' && (m.mine || m.way === 'out' || (m.way === 'note' && m.by && m.by.handle === ME.handle)) && !c.were.has(nameOf(m)) && !wroteAs.has(nameOf(m)) && bareWords(m.text) === c.its); if (it) namedNow(c, nameOf(it)); } }
  // what came back stands before whatever was begun in that box since
  function backInto(key, text, r, more = {}) {
    const now = chatDraft.get(key) || '', all = [text, now].filter(s => s.trim()).join('\n\n'), box = chatBox(), at = document.querySelector('form[data-chatsend] [data-msg]'), says = (r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"); begunSay(key, all); if (chatState.key !== key) return false;
    chatState.files = [...(more.files || []), ...chatState.files]; chatState.reply = chatState.reply || more.reply || null; if (box) { box.value = all; if (box.id === 'chatbox') chatGrow(box); } drawChatFiles(); if (!at) return false; at.textContent = says; return true;
  }
  /** An answer to a guest, through the connection their conversation runs through */
  function answerTo(tag, text, way, reply) {
    const key = 'in:' + tag, box = chatBox(); if (box) box.value = ''; begunSent(key);
    wrote(tag, { way: 'out', text, who: ME.name || ME.handle, by: { handle: ME.handle, name: ME.name || ME.handle } }, r => backInto(key, text, r), { again: false, to: '/api/msg/send', body: { thread: tag, text, way, ...(reply ? { reply } : {}) } });      // (reply: the saved reply its words came from, apps/3541686.page.replies.js)
  }
  /** A message of a member's own, to a person, a few people, a space, an AI model or an agent. Its photos may still be on their way: it waits for them, and not whoever wrote it */
  function writeTo(to, text, space) {
    const quiet = rmQuiet(), key = chatState.key, goes = goesSaid(key), anew = !chatState.reply && chatState.anew === key, files = chatState.files, reply = chatState.reply, box = $('chatbox'), names = () => files.map(f => f.handle).filter(Boolean), tag = talk.t ? talk.t.r.tag : to.map(h => '@' + h).join('+'), words = saidFrom(box, text).replace(/\s+$/, ''), plain = plainIn(box); Object.assign(chatState, { files: [], reply: null, anew: '' }); box.value = ''; begunSent(key); namesShut(); meantSoon(box); rmAt.who = []; rmAt.no.clear(); rmDraw();      // (quiet: the agents its writer wants no answer from; words: with the homes and the names they hold, as they stood under the box; plain: what of them its writer said are words)
    const shown = files.map((f, i) => ({ handle: f.handle || 'sending' + i, url: f.url, kind: f.kind, says: '' }));
    wrote(tag, { id: 9e15 + wroteAt, by: ME, title: '', text: [words, ...shown.map(f => '@' + f.handle)].filter(Boolean).join('\n'), files: shown, mine: true, answers: reply ? { hashtag: reply.tag, name: reply.by, text: reply.text } : undefined }, r => { const had = askedAt.r && askedAt.key === key && askedAt.text === text, back = backInto(key, text, had ? { error: ' ' } : r, { files: files.filter(f => f.handle), reply }); if (had) askedDraw(); return back; },
      { first: files.length ? Promise.all(files.map(f => f.sent)).then(() => (files.every(f => f.handle) ? '' : Tx('SayThatFileCouldNotBeSent', "That file could not be sent"))) : askedFirst(key, text, words), to: '/api/messages', body: () => ({ to: to.length ? to : [ME.handle], text: words, files: names(), reply: reply ? reply.tag : undefined, space, ...(goes ? { goes } : {}), ...(anew ? { anew } : {}), ...(quiet.length ? { quiet } : {}), ...(plain.length ? { named: plain } : {}) }) });
    if (matchMedia('(pointer: fine)').matches) box.focus();
  }

  /* ---------- a reaction, a request, a block ---------- */
  // Somebody reacts to a message with one emoji: another takes its place, and the same once more takes it back
  function reactTo(tag, emoji) {
    const at = r => r.items.find(m => m.hashtag === tag), m = talk.now && at(talk.now.r), mine = m && (m.reactions || []).find(x => x.mine), want = mine && mine.emoji === emoji ? '' : emoji; if (!m) return;
    atOnce({ on: 'react/' + tag, part: 'mine', quiet: true, show: () => msgSoon(), to: '/api/react', body: { intent: tag, emoji: want, on: true }, lay(r, kind) {
      const i = kind === 'talk' ? r.items.findIndex(m => m.hashtag === tag) : -1; if (i < 0) return;
      const left = (r.items[i].reactions || []).map(x => (x.mine ? { ...x, mine: false, count: x.count - 1 } : { ...x })).filter(x => x.count > 0), same = want && left.find(x => x.emoji === want); if (same) Object.assign(same, { mine: true, count: same.count + 1 }); else if (want) left.push({ emoji: want, count: 1, mine: true });
      r.items[i] = { ...r.items[i], reactions: left };
    } });
  }
  // Whoever asked to talk is let in, or is blocked
  function talkAnswered(tag, who, yes) {
    const c = changeOf([tag], { to: '/api/act', body: { verb: yes ? 'acceptMessages' : 'block', entity: who, on: true }, lay(r, kind) { if (kind === 'talk' && r.tag === tag) r.request = undefined; if (kind !== 'inbox') return;
      const t = r.rows.get(tag); if (t && !(c.told && c.told <= t.asked)) { if (!t.request) seenBy(c, t.asked); r.rows.set(tag, { ...t, request: undefined, away: !yes || chatState.source === '~requests', gone: !yes || undefined }); } if (r.box && r.box.requests && !knewIt(c, r.box.asked)) r.box.requests--; } }); return atOnce(c);
  }

  /* ---------- drawn where it differs ---------- */
  // Many at once are drawn once, for all of them. `hard`: also where one of the boxes over the list is being used, since that is what was pressed
  function msgSoon(hard) { msgSide.hard = msgSide.hard || hard; if (!msgSide.soon) msgSide.soon = requestAnimationFrame(msgShow); }
  function msgShow() {
    const hard = msgSide.hard; msgSide.soon = 0; msgSide.hard = false; if (!msgSide.base) return; sideLay(); if (route()[0] === 'messages') { const on = document.activeElement; sideDraw(true, hard || !(on && on.closest && on.closest('.inpanel'))); talkDraw(); } menuPaint();
  }
  // A list that was read on this page within the hour stands there with the press, as it was, with the numbers as they are now
  function listKept() {
    const sig = inSig(), had = sides.get(sig), cur = (msgSide.base && msgSide.base.box) || null; if (!had || Date.now() - had.asked > 36e5) return false; const { tabs, views, sources, requests, asked } = cur || had.box;
    msgSide.sig = sig; msgSide.base = { ...had, box: { ...had.box, tabs, views, sources, requests, asked } }; chatState.picked.clear(); sideLay(); return true;
  }

  // A conversation by its key: read, and kept as it was read. `how`: get, or ask where it is read ahead
  const talkRead = async (key, before = '', how = get) => {
    const asked = Date.now(), only = low(chatState.key) === low(key) ? chatState.only : '', t = /^in:/i.test(key) ? await inThreadRead(key.slice(3), before, only, how) : await ownRead(key.replace(/^ai:/i, ''), before, only, how);
    if (t.r) { const was = new Map(((talks.get(low(t.key)) || { r: { items: [] } }).r.items).map(m => [nameOf(m) || m.kind, m])); t.asked = asked; t.r.items = t.r.items.map(m => asBefore(m, was.get(nameOf(m) || m.kind))); if (!before && !only) keepOf(talks, low(t.key), t, 40); } return t;
  };
  // as it was read on this page within the hour: what was new as it was open is not new any more
  const talkKept = key => { const t = talks.get(low(key)); if (!t || Date.now() - t.asked > 36e5) return null; if (t.shown) Object.assign(t.r, { fresh: undefined, look: undefined, read: true }); return t; };
  /* One that was read takes the place of the open one: its name, its address, what was begun in it, and that it was read. Gives its page. `ready` is what its page needs once it is drawn */
  function talkOpens(t) {
    if (!t.r) { talk.t = ready = null; if (t.view) setTimeout(() => go(viewUrl(t.view))); return t.says || ''; }
    const { key, r } = t, newest = nameOf(r.items[r.items.length - 1] || {}) || '-'; let look = !!r.tag && (!r.read || r.look); document.title = (r.called || r.title) + ' | ' + W('Messages'); chatSaid(key); talkAt(key); begunTake(key, r); if (inWay.key !== key) { inWay.key = key; inWay.way = ''; } if (inTr.key !== key) Object.assign(inTr, { key, to: null, map: {}, busy: false });
    if (chatState.hold !== r.tag) Object.assign(r, { read: true, look: undefined });      // (shown, it is read: said below as soon as it is on the page)
    if (look && chatState.looked === newest) look = false; else if (look) chatState.looked = newest;      // (said once as it opens, and again as something comes: not with every reading, whatever the server makes of it)
    ready = () => { talkReady(chatBrought()); if (look) inMarkRead(r.tag); if (!r.own && !inLangs.got) inLanguages().then(talkDraw); }; talk.t = t; t.shown = true; return talkHtml();
  }
  // What reads the same is made once: a row of the list, or a line of a conversation, by the row or the item it is made of, for as long as the rest of what it says is the same too (`how`)
  const saidOf = new WeakMap(), asBefore = (x, was) => { const says = JSON.stringify(x); if (was && saidOf.get(was) === says) return was; saidOf.set(x, says); return x; };      // (and what is read again and says what it said before stays the one it was)
  const madeOf = new WeakMap(), madeOnce = (x, how, make) => { let had = madeOf.get(x); if (!had || had.how !== how) madeOf.set(x, had = { how, html: make() }); return had.html; };
  // The open conversation as it stands now. `lines`: every message and every action by its mark alone, and here as it is, for one that is not on the page yet (drawIn, page/atonce.js)
  const saidOnce = { by: new Map(), n: 0, brief: null };
  const talkLine = (key, html) => { const { by, brief } = saidOnce; let had = by.get(key); if (!had || had.html !== html) { if (by.size > 2000) by.clear(); by.set(key, had = { html, v: ++saidOnce.n }); } const mark = '<li data-key="' + esc(key) + '" data-v="' + had.v + '"'; if (!brief) return mark + html.slice(3); brief.set(key, mark + html.slice(3)); return mark + '></li>'; };
  function talkHtml(lines = null) {
    const t = talk.t; namedIn(t.r); const r = laid('talk', { ...t.r, items: [...t.r.items], before: t.before, only: t.only }, t.asked); if (chatState.only && !t.only) r.items = r.items.filter(x => (x.type === 'act') === (chatState.only === 'acts')); talk.now = { ...t, r };
    saidOnce.brief = lines; try { return t.html(r, t); } finally { saidOnce.brief = null; }
  }
  // drawn again where it stands: what reads as before stays the element it is, so nothing flashes, what somebody writes stays theirs, and a menu that is open stays so
  function talkDraw() {
    const right = document.querySelector('#main .mcols .mmain'), lines = new Map(); if (!right || !talk.t || talk.on !== talk.t.key) return;
    const html = talkHtml(lines); if (html !== talk.drawn) { talk.drawn = html; drawIn(right, html, false, key => lines.get(key)); } talkReady();
  }
  function talkReady(brought = '') {
    const key = chatState.key, box = chatBox(), says = chatDraft.get(key) || brought; if (box && box.value !== says && (box !== document.activeElement || !box.value)) { box.value = says; if (brought && says === brought) { chatDraft.set(key, says); box.focus(); } }
    if (box && box.id === 'chatbox') chatGrow(box); drawChatFiles(); longFit(); if (!foundShow() && chatState.bottom) chatToEnd(); voiceDrawn(key, talk.now.r.items);
  }
  // The message a conversation was found by is what it opens on, for once: in the middle of the column, and lit up for a moment
  function foundShow() {
    const tag = chatState.found, li = tag && document.querySelector('#main .mmain li.msg:is([data-mid="' + CSS.escape(tag) + '"], [data-inmid="' + CSS.escape(tag) + '"])'); if (!li) return false;
    Object.assign(chatState, { found: '', bottom: false }); li.scrollIntoView({ block: 'center' }); li.classList.add('flash'); setTimeout(() => li.classList.remove('flash'), 2400); return true;
  }
  // What stands in the column while a conversation is read for the first time: who it is with and how it is marked, as its row says
  function talkSoon(right, key) {
    const t = msgSide.rows.get(/^in:/i.test(key) ? key.slice(3) : key.split('+').map(h => '@' + h).join('+')), src = t && ((msgSide.box || {}).sources || []).find(x => x.handle === t.source), face = !t ? '' : t.own ? t.with.slice(0, faceMany()).map(u => '<a href="/@' + esc(u.handle) + '">' + avatar(u) + '</a>').join('') : '<span class="chatav insign">' + srcFace(t, src, 'comment') + '</span>';
    const head = !t ? '' : '<div class="chathead inhead">' + backBtn() + face + '<div><b>' + esc(t.called || t.title) + '</b><small class="dim">' + esc(t.own ? '' : srcSays(t, src)) + '</small></div>' + (t.space ? '' : inMenu(t)) + '</div>';
    talkInto(right, msgSide.main = head + '<div class="pageload" role="status"><span class="pagespin" aria-hidden="true"></span><span class="vh">' + Hx('SayLoading', "Loading") + '</span></div>', t ? (t.own ? t.tag.replace(/@/g, '') : 'in:' + t.tag) : ''); talk.t = null;
  }
  /* Read ahead, as the pointer comes to rest on a conversation in the list or a finger touches it, so that it is there as it opens: what was asked for within the last half minute is not asked for again. Nobody is told that it was
     looked at: that is said as it shows */
  const talkAhead = key => { const had = talks.get(low(key)), c = navigator.connection; if (!key || low(key) === low(chatState.key) || (c && c.saveData) || talkAhead.busy === key || (had && Date.now() - had.asked < 30000)) return; talkAhead.busy = key; talkRead(key, '', ask).catch(() => null).then(() => { if (talkAhead.busy === key) talkAhead.busy = ''; }); };
  const aheadOf = e => { const li = e.target.closest && e.target.closest('#main .mside li.inrow'), tag = li && li.dataset.intag; return tag ? (tag[0] === '@' ? tag.replace(/@/g, '') : 'in:' + tag) : ''; };
  document.addEventListener('mouseover', e => { const key = aheadOf(e); clearTimeout(talkAhead.soon); if (key) talkAhead.soon = setTimeout(() => talkAhead(key), 80); });
  document.addEventListener('touchstart', e => { const key = aheadOf(e); if (key) talkAhead(key); }, { passive: true });
