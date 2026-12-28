// App 3541686 on mench.com: Messages (@Messages). A member's own conversations: with a person, with a few people at once, with an AI model, with a space, with an app.
// What Mench is, in full: https://mench.com/about
'use strict';
/* One conversation for each entity they have to do with, and it holds all that passed between the two: the messages (3541686.chats.js) and what either did that
   concerns the other (3541686.actions.js), in the order it happened. Nothing is copied to make it. A chat of a few people holds their messages alone.

     waits      something of theirs that counts came after the member's last message and after they last said it is done: a message, or an action that counts
                (@ActionsThatCount) and still stands: a task that is not done, somebody who still asks to join, a task nobody took. An answer of an AI model waits
                until it was seen, here or on its own page, since nobody waits for a reply to it. What was there before actions were shown here is dealt with
     unread     what waits was not looked at yet
     its marks  read, done, unread, pending, starred, a priority and a snooze are one value, on a View Entity of whom it is with (of a chat of a few people: a View Intent of
                its first message), written by the member and by nobody else, each part an entity by its number (SAYS): read up to 4390112, done up to 4390112, starred. The next one takes the place of the
                last, and what they said before stays in the ledger's history: that is how the eye beside an item knows when it was looked at
   A chat begun by somebody the member does not follow, and is in no space with, is a request: it stands apart until they accept it, answer, or follow. */
const mench = require('../ledger');
const { INCLUDE, INCLUDES_ANY, SEEN_ENTITY, SEEN_INTENT, LISTED_INTENT } = require('../ids'), { firstId } = require('../listed');
const Sx = require('../say');
const together = require('../together'), spaces = require('../spaces'), born = require('../born'), given = require('../given'), { CHOICE } = require('../readers');
const ROWS = require('../numbers')({ ai: 'AnswersOfAnAIAtOnce', direct: 'DirectMessagesAtOnce' });
// what a member's mark on a conversation says, each an entity (named.js): "@… 4390112, @… 4390112, @…", and always first how far they read
const SAYS = require('../named')({ read: 'ConversationRead', done: 'MessagesDone', unread: 'MessagesShowUnread', pending: 'MessagesPending', starred: 'MessagesShowStarred', priority: 'MessagesShowPriority', snoozed: 'MessagesSnoozed' });
const WAS = 'in messages: ', MARK = col => `(${SAYS.at(col, 'read')} OR ${col} LIKE '${WAS}%')`, UNMARKED = col => `${MARK(col)} IS NOT TRUE`;      // (WAS: how the ledger's history says it)
const N = Number, AT = a => `${a}.entity_out IS NULL AND ${a}.intent_out IS NULL`, BARE = a => `${a}.intent_in IS NULL AND ${a}.intent_out IS NULL`;
const DID = `NOT (c.type = ANY($3::bigint[]) AND c.entity_out IS NULL)`;      // a chain says that its writer did something: more than that they saw an intent, or that it was shown to them
const FRESH = 3000;                                           // how long a member's list stands before it is read again: a page asks for it several times in a row
const newest = list => list.reduce((m, x) => Math.max(m, N(x) || 0), 0);

/** What a member's mark on a conversation says, and the words of one. Pure */
function kept(value) {
  const out = { read: 0, done: 0, unread: false, pending: false, starred: false, priority: false, snoozed: 0 }, t = String(value || ''), was = t.startsWith(WAS); if (!was && SAYS.of(t) !== 'read') return out;
  for (const part of (was ? t.slice(WAS.length) : t).split(', ')) { const [word, v] = part.split(' '), k = was ? word : SAYS.of(word); if (k in out) out[k] = k === 'read' || k === 'done' ? N(v) || 0 : k === 'snoozed' ? Date.parse(v) || 0 : true; }
  return out;
}
const written = s => [SAYS.say('read', s.read || 0), s.done && SAYS.say('done', s.done), ...['unread', 'pending', 'starred', 'priority'].filter(k => s[k]).map(k => SAYS[k]), s.snoozed && SAYS.say('snoozed', new Date(s.snoozed).toISOString())].filter(Boolean).join(', ');
/** How a conversation stands. Pure. `s`: the mark, with the number it is written under (at); `mine`: the member's last message; `waits`: what still waits of theirs, [{ id, seen }] */
function stands(s, mine, waits, now) {
  const left = waits.filter(x => x.id > Math.max(s.done, mine)), top = newest(left.map(x => x.id)), own = mine <= (s.at || 0);      // own: nothing was answered since the mark was written
  const asleep = s.snoozed > now && top <= (s.at || 0) && own, back = s.snoozed > 0 && s.snoozed <= now && own;
  const pending = !asleep && (left.length > 0 || back || ((s.pending || s.unread) && own));
  return { pending, snoozed: asleep, unread: pending && ((s.unread && own) || back || left.some(x => x.id > s.read && !x.seen)) };
}

module.exports = ({ q, pool, pub, api, actions, spacesOf = spaces, social, present, CARD, LIMITS, T, stops = async () => [], loopStates = async () => new Map(), waiting = async () => [], now = () => Date.now(), log = () => {} }) => {
  const Say = pub.Say;
  const ids$ = list => `'{${[...list].map(N).filter(Boolean).join(',')}}'::bigint[]`;

  /* The messages of a space: an intent limited to whoever wrote it and to the space, and to nobody else. Read by whoever opens the space, and shown where its writer opens it too:
     nobody writes to a space from outside. [{ id, by, space }] */
  async function rooms(me) {
    const how = await spacesOf.of(me), shape = spacesOf.held(), opens = [...new Set([...how.in].flatMap(([id]) => [id, ...spacesOf.under(shape, id)]))]; if (!opens.length) return [];
    const rows = (await mench.links(q, { with: { p: 'intent_in' }, entity_in: opens, type: INCLUDES_ANY, if: `${AT('l')} AND p.creator <> l.entity_in AND EXISTS (SELECT 1 FROM mench.links w WHERE w.intent_in = p.id AND w.entity_in = p.creator AND w.type = ${INCLUDES_ANY} AND ${AT('w')}) AND NOT EXISTS (SELECT 1 FROM mench.links o WHERE o.intent_in = p.id AND o.type = ANY(:limits::bigint[]) AND NOT (o.type = ${INCLUDES_ANY} AND o.entity_in IN (p.creator, l.entity_in))) AND NOT ${CHOICE('p')}`, given: { limits: LIMITS } }, 'p.id, p.creator AS by, l.entity_in AS space')).map(r => ({ id: N(r.id), by: N(r.by), space: N(r.space) })), who = new Map();
    for (const s of new Set(rows.map(r => r.space))) who.set(s, new Set((await spacesOf.readers([s], { only: true })).keys()));
    return rows.filter(r => r.by === me.id || who.get(r.space).has(r.by));
  }

  /* Every conversation of a member, kept for a moment: { at, rows, byKey, floor }. A row: { own, key: whom it is with, by their numbers, who, kind, mine, theirs, first, count, starter, acts, item: the
     newest of it, last: the second it happened, waits, unread, … its marks } */
  const lists = new Map();
  const forget = me => { if (me) lists.delete(me.id); else lists.clear(); };
  const hears = ids => { if (!ids) return lists.clear(); for (const id of ids) lists.delete(N(id)); };      // new chains by them, or about them (pulse.js)
  async function index(me) {
    const had = lists.get(me.id); if (had && (had.busy || now() - had.at < FRESH)) return had.busy || had;
    const work = build(me).then(got => { if (lists.size > 500) lists.clear(); lists.set(me.id, got); return got; }, e => { lists.delete(me.id); throw e; });
    lists.set(me.id, { busy: work }); return work;
  }
  async function build(me) {
    const at = now(), k = await actions.known(), floor = k.since || Infinity, m = await api.messageSql(me), sets = await api.aiSets(), appOf = new Map(sets.flatMap(s => s.ids.map(id => [N(id), N(s.app.id)])));
    const [chats, pairs, room, did, lv, away, welcome, loops, asks] = await Promise.all([
      q(`${m.sql} SELECT s.who, max(p.id) FILTER (WHERE p.creator = $1) AS mine, max(p.id) FILTER (WHERE p.creator <> $1) AS theirs, min(p.id) AS first, (array_agg(p.creator ORDER BY p.id))[1] AS starter, count(*)::int AS n FROM msgs s JOIN mench.intents p ON p.id = s.id GROUP BY s.who`, m.args),
      api.aiPairs(me), rooms(me), actions.toward(me), actions.levels(), social.hidden(me), api.welcomeFrom(me), born.idOf(q, 'Loops').catch(() => 0), waiting(me).catch(e => { log('[messages] what waits for a word could not be read: ' + e.message); return []; })]);
    // (an app: Loops, and a connection that asks something)
    const talks = new Map(), apps = new Set([N(loops), ...did.filter(x => x.kind === 'sides').map(x => x.by)]), byId = spacesOf.held().byId, how = await spacesOf.of(me);
    for (const [id] of how.in) for (const t of [id, ...spacesOf.under(spacesOf.held(), id)]) for (const who of byId.get(t).people.keys()) welcome.add(who);      // (whoever is in a space with the member is no stranger to them)
    const talk = who => { const ids = [...new Set(who.map(N))].sort((a, b) => a - b), key = ids.join('+'); let c = talks.get(key);
      if (!c) talks.set(key, c = { own: true, key, who: ids, kind: ids.length > 1 ? 'groups' : appOf.has(ids[0]) ? 'ai' : byId.has(ids[0]) ? 'spaces' : apps.has(ids[0]) ? 'apps' : 'people', mine: 0, theirs: 0, first: 0, count: 0, starter: 0, acts: [], asks: [] }); return c; };
    const say = (c, x) => { c.mine = Math.max(c.mine, N(x.mine) || 0); c.theirs = Math.max(c.theirs, N(x.theirs) || 0); c.first = c.first ? Math.min(c.first, N(x.first)) : N(x.first); c.count += N(x.n) || 0; };
    for (const r of chats) { const others = r.who.map(N).filter(id => id !== me.id); if (!others.length || (others.length === 1 && (appOf.has(others[0]) || byId.has(others[0])))) continue; const c = talk(others); say(c, r); c.starter = N(r.starter); }
    for (const [app, got] of pairs.byApp) { const c = talk([app]); say(c, { mine: got.mine, theirs: got.theirs, first: got.first, n: got.ids.size }); c.ids = got.ids; }
    for (const r of room) { const c = talk([r.space]); say(c, { [r.by === me.id ? 'mine' : 'theirs']: r.id, first: r.id, n: 1 }); (c.ids || (c.ids = new Set())).add(r.id); }
    // what others did: with whoever did it, and a task nobody has with its space. What was done to the member in a space shows in the space's conversation too, and counts once
    const shown = x => lv.counts.has(x.kind) || lv.shows.has(x.kind);
    for (const x of did) { if (!shown(x) || away.has(x.by)) continue; const own = x.kind === 'free' ? x.about : appOf.get(x.by) || x.by; if (!own || own === me.id) continue;
      talk([own]).acts.push(x); if (['placed', 'left', 'asks'].includes(x.kind) && byId.has(x.about)) talk([x.about]).acts.push({ ...x, also: true }); }
    // what waits for the member's word at an AI model: a change it proposed, an answer that broke off, a question whose price they have not said yes to
    for (const x of asks) { const c = x.by ? talk([appOf.get(x.by) || x.by]) : [...talks.values()].find(c => c.kind === 'ai' && c.ids && c.ids.has(x.id)); if (c && c.kind === 'ai') c.asks.push(x); }
    const rows = [...talks.values()], marks = await marksOf(me, rows);
    // what counts, and still stands
    const loud = new Map(rows.map(c => { const s = marks.get(c.key) || kept(''), from = Math.max(floor, s.done, c.mine); return [c.key, c.acts.filter(x => !x.also && lv.counts.has(x.kind) && x.id > from)]; })), every = [...loud.values()].flat();
    const still = await standing(me, every), about = x => x.intent || (x.kind === 'like' ? x.about : 0), saw = await seenBy(me, [...rows.map(c => c.theirs), ...rows.flatMap(c => c.asks.map(x => x.id)), ...every.map(about)]);
    for (const c of rows) {
      const s = marks.get(c.key) || { ...kept(''), at: 0 }, seen = (id, of = id) => (saw.get(of) || 0) > id, waits = loud.get(c.key).filter(x => still.has(x.id)).map(x => ({ id: x.id, seen: !!about(x) && seen(x.id, about(x)) })), asked = c.starter && !c.mine && c.starter !== me.id && !welcome.has(c.starter) && c.kind !== 'spaces';
      if (c.theirs > c.mine && !asked && !(c.who.length === 1 && away.has(c.who[0]))) { const looked = seen(c.theirs); if (c.kind === 'ai' ? c.theirs > Math.max(floor, s.read) && !looked : c.theirs > floor || !looked) waits.push({ id: c.theirs, seen: looked }); }
      for (const x of c.asks) waits.push({ id: x.id, seen: seen(x.id) || x.id <= s.read });
      const how = stands(s, c.mine, waits, at), top = c.acts[c.acts.length - 1], msg = Math.max(c.mine, c.theirs);
      Object.assign(c, { waits: how.pending, read: !how.unread, snoozed: how.snoozed, snoozeUntil: s.snoozed, starred: s.starred, priority: s.priority, mark: s, request: asked && !waits.length || undefined, asked: asked || undefined,
        item: top && top.id > msg ? top : null, top: Math.max(msg, top ? top.id : 0), theirsTop: Math.max(c.theirs, top ? top.id : 0) });
    }
    const when = await secondsOf(rows.map(c => c.top)); for (const c of rows) c.last = when.get(c.top) || 0;
    return { at, floor, rows, byKey: new Map(rows.map(c => [c.key, c])), appOf };
  }
  // the second each chain was written: it never changes, so what was asked once is kept
  const seconds = new Map();
  async function secondsOf(list) {
    const lack = [...new Set(list.filter(id => id && !seconds.has(id)))]; if (seconds.size > 200000) seconds.clear();
    if (lack.length) for (const r of await mench.chains(q, { id: lack }, 'id, floor(extract(epoch FROM time))::bigint AS s')) seconds.set(N(r.id), N(r.s));
    return seconds;
  }
  // the newest view of each of these intents by a member, opened or come by in a list
  const seenBy = async (me, list) => new Map((list.some(Boolean) ? await q(`SELECT l.intent_in, max(l.id) AS id FROM mench.links l WHERE l.entity_in = $1 AND l.intent_in = ANY($2::bigint[]) AND l.type = ANY(${ids$([SEEN_INTENT, LISTED_INTENT])}) AND ${AT('l')} AND ${UNMARKED('l.value')} GROUP BY 1`, [me.id, [...new Set(list.filter(Boolean))]]) : []).map(r => [N(r.intent_in), N(r.id)]));
  // a member's marks: { key → the state, with the chain it is written in (at) }
  async function marksOf(me, rows) {
    const out = new Map(), few = new Map(rows.filter(c => c.kind === 'groups' && c.first).map(c => [c.first, c.key]));
    for (const l of await mench.links(q, { with: { c: 'id' }, entity_out: me.id, type: SEEN_ENTITY, alone: true, if: MARK('l.value') }, `l.id, l.entity_in, l.value, ${firstId('c')} AS at`, 'l.id')) out.set(String(l.entity_in), { ...kept(l.value), at: N(l.at) });
    if (few.size) for (const l of await mench.links(q, { with: { c: 'id' }, entity_in: me.id, intent_in: [...few.keys()], type: SEEN_INTENT, if: `${AT('l')} AND ${MARK('l.value')}` }, `l.id, l.intent_in, l.value, ${firstId('c')} AS at`, 'l.id')) out.set(few.get(N(l.intent_in)), { ...kept(l.value), at: N(l.at) });
    return out;
  }
  // which of these actions still wait: a task that is the member's and not done, one nobody took, somebody who still asks, a model that still does not answer, a loop that still cannot,
  // somebody who still asks to be erased, a value that still waits for their choice. Any other until the member did something about the intent it is of
  async function standing(me, list) {
    const out = new Set(), k = await actions.known(), of = spacesOf.held().byId, tasks = [...new Set(list.filter(x => x.kind === 'task' || x.kind === 'free').map(x => x.intent))], loops = list.filter(x => x.kind === 'loopfail').map(x => x.intent), rest = [...new Set(list.map(x => x.intent).filter(Boolean))];
    const [hands, states, since, off, runs, asked] = await Promise.all([
      tasks.length ? q(`SELECT l.intent_in, l.entity_in FROM mench.links l WHERE l.intent_in = ANY($1::bigint[]) AND l.type = ANY(${ids$(given.TYPES())}) AND l.entity_in IS NOT NULL AND ${AT('l')}`, [tasks]) : [],
      tasks.length ? mench.links(q, { type: LISTED_INTENT, entity_out: k.states, intent_in: tasks, if: 'l.intent_out = l.intent_in' }, 'DISTINCT ON (l.intent_in) l.intent_in, l.entity_out AS state', 'l.intent_in, l.id DESC') : [],
      rest.length ? q(`SELECT x.id, greatest((SELECT max(c.id) FROM mench.chains c WHERE c.intent_in = x.id AND c.creator = $1 AND ${DID}), (SELECT max(c.id) FROM mench.chains c WHERE c.intent_out = x.id AND c.creator = $1 AND ${DID})) AS at FROM unnest($2::bigint[]) x(id)`, [me.id, rest, [SEEN_INTENT, LISTED_INTENT]]) : [],
      list.some(x => x.kind === 'trouble') ? stops(me) : [], loops.length ? loopStates(loops) : new Map(), actions.stillAsked(list.filter(x => x.kind === 'erase' || x.kind === 'sides'))]);
    const has = new Map(), state = new Map(states.map(r => [N(r.intent_in), N(r.state)])), did = new Map(since.map(r => [N(r.id), N(r.at) || 0]));
    for (const r of hands) (has.get(N(r.intent_in)) || has.set(N(r.intent_in), []).get(N(r.intent_in))).push(N(r.entity_in));
    for (const x of list) { const left = (did.get(x.intent) || 0) <= x.id, open = !k.done.includes(state.get(x.intent));
      if (x.kind === 'task' ? left && open && (has.get(x.intent) || []).includes(x.whom) : x.kind === 'free' ? open && !(has.get(x.intent) || []).length : x.kind === 'asks' ? !!of.get(x.about) && of.get(x.about).asking.includes(x.by)
        : x.kind === 'trouble' ? x.said === 'gone' || off.some(o => o.app === x.by && o.first === x.id) : x.kind === 'loopfail' ? runs.get(x.intent) === 'trouble' : x.kind === 'erase' || x.kind === 'sides' ? asked.has(x.id) : left) out.add(x.id); }
    return out;
  }

  /* ---------- as the page shows them ---------- */
  const face = u => ({ handle: u.handle, name: u.name || u.handle, cover: u.cover || '' }), tagOf = who => who.map(u => '@' + u.handle).sort((a, b) => a.localeCompare(b)).join('+');
  /** These rows of the list, dressed: whom each is with, and the newest of it, a message or an action */
  async function dress(me, rows) {
    const names = await api.messageEntities([...new Set(rows.flatMap(c => c.who))]), acts = rows.map(c => c.item).filter(Boolean), last = rows.filter(c => !c.item && c.top).map(c => c.top);
    const [cards, shown] = await Promise.all([actions.cards(me, acts), last.length ? mench.intents(q, { id: last }, CARD).then(r => present(r)) : []]);
    const did = new Map(cards.map(x => [x.id, x])), said = new Map(shown.map(c => [N(c.id), c])), itself = rows.some(c => c.kind === 'ai') ? await api.ofItself() : null;
    return rows.map(c => { const who = c.who.map(id => names.get(id)).filter(Boolean); if (!who.length) return null; const p = said.get(c.top), act = c.item && did.get(c.item.id);
      return { tag: tagOf(who), own: true, kind: c.kind, source: '~' + c.kind, with: who.map(face), title: who.map(u => u.name || u.handle).join(', '), time: c.last ? new Date(c.last * 1000).toISOString() : null, done: !c.waits, read: c.read, priority: c.priority, starred: c.starred, request: c.request,
        snoozed: c.snoozed ? new Date(c.snoozeUntil).toISOString() : undefined, last: act ? { act } : p ? { way: N(p.author.id) === me.id ? 'out' : 'in', who: c.who.length > 1 && N(p.author.id) !== me.id ? p.author.name || p.author.handle : '', text: p.closed ? '' : api.messageText(c.kind === 'ai' ? { ...p, text: api.apart(itself, p.text).text } : p).replace(/\s+/g, ' ').slice(0, 160), files: (p.files || []).length || undefined } : undefined }; });
  }
  /** What each of these rows is opened by, "@Ana+@Bo": { key → tag } */
  async function tags(rows) { const names = await api.messageEntities([...new Set(rows.flatMap(c => c.who))]); return new Map(rows.map(c => [c.key, tagOf(c.who.map(id => names.get(id)).filter(Boolean))])); }
  /** Whom an address names, "@Ana+@Bo": { who: their numbers }, or { missing: the ones Mench has nobody by }. A model of an AI app is that app */
  async function whoOf(me, key) {
    const handles = [...new Set(String(key || '').split('+').map(h => h.replace(/^@/, '').trim().toLowerCase()).filter(Boolean))].slice(0, 49), got = handles.length ? await mench.entities(q, { named: handles }, 'id, handle') : [];
    if (!handles.length || got.length !== handles.length) return { missing: handles.filter(h => !got.some(f => f.handle.toLowerCase() === h)) };
    const appOf = new Map((await api.aiSets()).flatMap(s => s.ids.map(id => [N(id), N(s.app.id)]))), ids = got.map(u => N(u.id)).filter(id => id !== me.id), who = ids.length === 1 ? [appOf.get(ids[0]) || ids[0]] : ids;
    return { who: [...new Set(who)].sort((a, b) => a - b) };
  }

  /* One conversation: whom it is with, how it stands, and its newest items, the oldest first: { type: 'msg', … } and { type: 'act', … } (actions.cards), each with who can read it (`lock`) and who looked at it and
     when (`seen`). `before`: the item to go back from; `only`: 'msgs' or 'acts' */
  async function open(site, me, key, { before = '', only = '' } = {}) {
    if (!me) return null;
    const to = await whoOf(me, key); if (to.missing) return to;
    const ix = await index(me), k = to.who.join('+'), one = to.who.length === 1, shape = spacesOf.held().byId, sets = await api.aiSets(), set = one ? sets.find(s => N(s.app.id) === to.who[0]) : null, space = one ? shape.get(to.who[0]) : null;
    const c = ix.byKey.get(k) || { key: k, who: to.who, kind: !k ? 'self' : !one ? 'groups' : set ? 'ai' : space ? 'spaces' : 'people', acts: [], asks: [], mine: 0, theirs: 0, count: 0, mark: { ...kept(''), at: 0 }, read: true, waits: false }, lv = await actions.levels(), shown = x => lv.counts.has(x.kind) || lv.shows.has(x.kind);
    const [msgs, mine] = await Promise.all([only === 'acts' ? [] : c.ids ? [...c.ids] : c.count || !k ? chatIds(me, to.who) : [], !one || only === 'msgs' || c.kind === 'apps' ? [] : actions.byMe(me, set ? set.ids.map(N) : to.who)]);      // (of an app only what it did: whoever sets a loop going names @Loops in it)
    const all = [...msgs.map(id => ({ id: N(id) })), ...(only === 'msgs' ? [] : [...c.acts, ...mine.filter(shown)])].sort((a, b) => b.id - a.id), most = c.kind === 'ai' ? ROWS.ai : ROWS.direct, from = /^\d{1,18}$/.test(String(before || '')) ? N(before) : Infinity;
    const left = all.filter(x => x.id < from), page = left.slice(0, most).reverse(), names = await api.messageEntities([me.id, ...to.who]), who = to.who.map(id => names.get(id)).filter(Boolean);
    const [talked, did] = await Promise.all([api.messagesIn(me, page.filter(x => !x.kind).map(x => x.id), to.who, c.kind), actions.cards(me, page.filter(x => x.kind))]);
    const intents = new Map(page.map(x => [x.id, x.kind ? x.intent || (x.kind === 'like' || x.kind === 'reply' ? x.about : 0) : x.id])), locks = await locksOf(me, [...new Set([...intents.values()].filter(Boolean))]);
    const writer = x => (x.by ? x.by.handle : ''), crowd = space ? [...(await spacesOf.readers([space.id], { only: true })).keys()] : c.kind === 'ai' || c.kind === 'apps' ? [] : to.who, looked = await looks(me, c, crowd, page, intents);
    const items = [...talked.map(x => ({ ...x, type: 'msg', half: c.asks.some(a => a.id === N(x.id) && a.kind === 'half') || undefined, price: c.asks.find(a => a.id === N(x.id) && a.kind === 'price') || undefined })), ...did.map(x => ({ ...x, type: 'act' }))].sort((a, b) => a.id - b.id)
      .map(x => ({ ...x, lock: locks.get(intents.get(N(x.id))), seen: (looked.get(N(x.id)) || []).filter(v => v.handle !== writer(x)) }));      // (whoever wrote it, or did it, is not said to have looked at it)
    const starter = c.asked ? (await api.messageEntities([c.starter])).get(c.starter) : null, fresh = items.find(x => !x.mine && N(x.id) > Math.max(c.mark.read, c.mine) && N(x.id) > ix.floor);
    return { ok: true, tag: tagOf(who), kind: c.kind, own: true, title: who.map(u => u.name || u.handle).join(', ') || me.name || me.handle, with: who.map(face), me: me.id, count: all.length, only: only || undefined, items, older: left.length > most ? String(page[0].id) : '',
      done: !c.waits, read: c.read, look: !!c.top && c.top > c.mark.read || undefined, fresh: before || c.read ? undefined : fresh && fresh.id, priority: !!c.mark.priority, starred: !!c.mark.starred, snoozed: c.snoozed ? new Date(c.snoozeUntil).toISOString() : undefined, request: starter ? { from: starter.handle } : undefined,
      connected: set ? !!(await api.connectedTo(me, set.app.id)) : undefined, app: c.kind === 'apps' || undefined, space: space ? { handle: space.handle, name: space.name } : undefined };
  }
  async function chatIds(me, who) {
    const m = await api.messageSql(me), all = [me.id, ...who].sort((a, b) => a - b);
    if (!who.length) return (await mench.links(q, { with: { p: 'intent_in' }, entity_in: me.id, type: INCLUDES_ANY, 'p.creator': me.id, if: `${AT('l')} AND NOT EXISTS (SELECT 1 FROM mench.links o WHERE o.intent_in = p.id AND o.type = ANY(:limits::bigint[]) AND o.id <> l.id)`, given: { limits: LIMITS } }, 'p.id')).map(r => N(r.id));      // to oneself: what is limited to its writer alone
    return (await q(`${m.sql} SELECT id FROM msgs WHERE who = $4::bigint[]`, [...m.args, all])).map(r => N(r.id));
  }
  /** Who can read each of these intents: { open: true }, or { who: [the names it is limited to, without the member's own], in: [the spaces], more: other limits stand on it too } */
  async function locksOf(me, list) {
    if (!list.length) return new Map(); const rows = await mench.links(q, { with: { 'u?': 'entity_in' }, intent_in: list, type: LIMITS }, `l.intent_in, l.type, l.entity_in, coalesce(nullif(u.name, ''), u.handle) AS name`, 'l.id'), out = new Map(list.map(id => [N(id), { open: true }]));
    for (const r of rows) { let x = out.get(N(r.intent_in)); if (x.open) out.set(N(r.intent_in), x = { who: [], in: [] }); const to = spacesOf.held().byId.has(N(r.entity_in)) ? x.in : x.who; if (N(r.type) === INCLUDES_ANY && r.entity_in) { if (N(r.entity_in) !== me.id && !to.includes(r.name)) to.push(r.name); } else x.more = true; }
    return out;
  }
  /* Who looked at each of these items, and when: its own view where it is an intent (page/inview.js), or the first time whoever is in the conversation read as far as it. { id → [{ handle, name, at }] } */
  async function looks(me, c, crowd, page, intents) {
    const out = new Map(), others = crowd.filter(id => id !== me.id).slice(0, 200), all = [me.id, ...others]; if (!page.length) return out;
    const reads = (c.kind === 'groups' ? (c.first ? await mench.chains(q, { intent_in: c.first, type: SEEN_INTENT, entity_in: all, if: MARK('c.value') }, 'c.entity_in AS who, c.time, c.value', 'c.id') : [])
      : await mench.chains(q, { type: SEEN_ENTITY, if: `${MARK('c.value')} AND ((c.entity_out = :me AND c.entity_in = :x) OR (c.entity_in = :id AND c.entity_out = ANY(:others::bigint[])))`, given: { me: me.id, x: c.who[0], id: c.kind === 'spaces' ? c.who[0] : me.id, others } }, 'c.entity_out AS who, c.time, c.value', 'c.id')).map(r => ({ who: N(r.who), at: r.time, upto: kept(r.value).read }));
    const at = [...new Set([...intents.values()].filter(Boolean))], views = (at.length ? await mench.links(q, { with: { c: 'id' }, intent_in: at, entity_in: all, type: SEEN_INTENT, if: `${AT('l')} AND ${UNMARKED('l.value')}` }, 'l.intent_in, l.entity_in AS who, l.id, c.time', 'l.id') : []).map(r => ({ intent: N(r.intent_in), who: N(r.who), id: N(r.id), at: r.time }));
    const names = await api.messageEntities([...new Set([...reads, ...views].map(x => x.who))]);
    for (const x of page) { const first = new Map();
      for (const v of [...reads.filter(r => r.upto >= x.id), ...views.filter(v => v.intent === intents.get(x.id) && v.id > x.id)]) { const had = first.get(v.who); if (!had || v.at < had) first.set(v.who, v.at); }
      const list = [...first].map(([who, t]) => ({ ...(names.get(who) ? { handle: names.get(who).handle, name: names.get(who).name || names.get(who).handle } : {}), you: who === me.id || undefined, at: t })).filter(v => v.handle).sort((a, b) => new Date(a.at) - new Date(b.at)); if (list.length) out.set(x.id, list); }
    return out;
  }

  /* ---------- a member's own word on one ---------- */
  const person = me => { if (!me) throw new Say(Sx('SaySignInFirst', "Sign in first")); if (me.viaKey) throw new Say(Sx('SayOnlyAPersonSignedInOnTheSiteDoesThat', "Only a person signed in on the {site} does that")); };
  /** Read, unread, a priority, starred, snoozed, done, or pending again, each as it says. Gives whether anything changed */
  async function act(site, me, key, what, { until = 0 } = {}) {
    person(me); const to = await whoOf(me, key), c = !to.missing && (await index(me)).byKey.get(to.who.join('+')); if (!c) return null;
    if (c.kind === 'groups' && !c.first) return null;
    return together(pool, async run => {
      const [had] = await mench.links(run, { with: { c: 'id' }, ...(c.kind === 'groups' ? { entity_in: me.id, intent_in: c.first, type: SEEN_INTENT, if: `${AT('l')} AND ${MARK('l.value')}` } : { entity_out: me.id, entity_in: c.who[0], type: SEEN_ENTITY, alone: true, if: MARK('l.value') }) }, `l.id, l.value, ${firstId('c')} AS at`, 'l.id + 0 DESC', 1);
      const s = kept(had && had.value), was = { ...s }, top = c.top || 0;
      // what the last mark said and no longer holds: what was answered since, and a snooze that ran out or that something new ended
      if (had && c.mine > N(had.at)) Object.assign(s, { pending: false, unread: false, snoozed: 0 }); else if (s.snoozed && s.snoozed <= now()) Object.assign(s, { snoozed: 0, pending: true }); else if (s.snoozed && !c.snoozed) s.snoozed = 0;
      if (what === 'read') { s.read = Math.max(s.read, top); if (s.unread) Object.assign(s, { unread: false, pending: true }); }      // (one marked unread by hand goes on waiting once it was read, until it is done or answered)
      else if (what === 'unread') s.unread = true;
      else if (what === 'done') Object.assign(s, { done: top, read: top, unread: false, pending: false, snoozed: 0 });
      else if (what === 'pending') Object.assign(s, { pending: true, snoozed: 0 });
      else if (what === 'star' || what === 'unstar') s.starred = what === 'star'; else if (what === 'priority' || what === 'unpriority') s.priority = what === 'priority';
      else if (what === 'snooze') Object.assign(s, { snoozed: until, unread: false }); else if (what === 'unsnooze') Object.assign(s, { snoozed: 0, pending: true }); else return null;
      if (written(s) === written(was)) return false;
      const at = c.kind === 'groups'; await mench.write(run, site.id, me.id, at ? SEEN_INTENT : SEEN_ENTITY, { ...(at ? { entity_in: me.id, intent_in: c.first } : { entity_in: c.who[0], entity_out: me.id }), value: written(s), voids: had && had.id });
      return true;
    }).finally(() => forget(me));
  }
  return { index, dress, tags, open, act, forget, moved: hears, whoOf };
};
const isMark = value => SAYS.of(value) === 'read' || String(value || '').startsWith(WAS);
Object.assign(module.exports, { kept, written, stands, WAS, MARK, isMark });
