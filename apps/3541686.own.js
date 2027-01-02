// App 3541686 on mench.com: Messages (@Messages). A member's own conversations: with a person, with a few people at once, with an AI model, with a space, with an app.
// What Mench is, in full: https://mench.com/about
'use strict';
/* One conversation for each entity they have to do with, and it holds all that passed between the two: the messages (3541686.chats.js) and what either did that
   concerns the other (3541686.actions.js), in the order it happened. Nothing is copied to make it. A chat of a few people holds their messages alone.

     what waits   what there is of theirs that came after the member's last message and after they last said it is done: a message, one that names the member in a group, an action that counts
                  (@ActionsThatCount) and still stands (a task that is not done, somebody who still asks to join, a task nobody took), and a question of an AI model. What was there before actions were
                  shown here is dealt with. What nobody did, but an AI model, an agent, a loop or the site by itself, waits only where it asks the member for something (@ActionsThatAsk): whatever else
                  they report stands in its conversation, and what a loop did with Loops, a line for each run
     pending      whether that makes the conversation pending is said by rules on Mench (`pending`, 7949897.js): a message until it is answered, what an AI model or a group said until it was looked at
     unread       what makes it pending was not looked at yet
     its marks    read, done, starred, a priority, snoozed: each a link of its own, written by the member and by nobody else (3541686.marks.js)

   The list is kept in parts (memory.js), so that only what may have changed is made again: whom they wrote with and what they asked AI models, which take longest to find, once something is written by them, to them or
   about what is theirs; what there is in each conversation, once something is written about a space of theirs too; and how each stands, once they looked at something, a rule says something else, or a snooze ends.

   A chat begun by somebody the member does not follow, and is in no space with, is a request: it stands apart until they accept it, answer, or follow. So is
   a task such a one gives them, which is not theirs until then (apps/3897375.js, strangers), and counts for nothing here either.
   Every space a member opens is a group, whether or not anything was written there yet (`bare`). What is written in one is read, and answered, by its people, by those of the spaces under it
   and by whoever opens it from above (spaces.js, groups): the group of a space above theirs shows to a member once something was written there.
   What two people of a space write to each other is read by whoever runs that space too: it is shown to them as a conversation `between` the two, where the list is of that space, or of such
   conversations alone. It waits for nobody there, and nobody answers in it from outside. */
const mench = require('../interactions');
const { INCLUDES_ANY, MENTION, SEEN_INTENT, LISTED_INTENT } = require('../ids');
const Sx = require('../say');
const together = require('../together'), { made } = require('../memory'), spaces = require('../spaces'), born = require('../born'), given = require('../given'), limits = require('../limits'), { CHOICE, ANSWERS } = require('../readers');
const marksOf = require('./3541686.marks'), { bare, stands, UNMARKED } = marksOf, { wordsAlone } = require('./44403.names');
const ROWS = require('../numbers')({ ai: 'AnswersOfAnAIAtOnce', direct: 'DirectMessagesAtOnce', shown: 'CharactersOfAMessageInTheList', about: 'CharactersOfWhatAnAgentIsFor', people: 'MembersInAChat' });
const N = Number, AT = a => `${a}.entity_out IS NULL AND ${a}.intent_out IS NULL`;
const DID = `NOT (c.entity_type = ANY($3::bigint[]) AND c.entity_out IS NULL)`;      // an interaction says that its writer did something: more than that they saw an intent, or that it was shown to them
const KINDS = { people: 'MessagesWithPeople', groups: 'MessagesWithGroups', ai: 'MessagesWithAI', spaces: 'MessagesWithSpaces', apps: 'MessagesWithApps' };      // what the rules that say what is pending call each kind
const newest = list => list.reduce((m, x) => Math.max(m, N(x) || 0), 0);

module.exports = ({ q, pool, pub, api, actions, spacesOf = spaces, social, present, CARD, LIMITS, T, stops = async () => [], loopStates = async () => new Map(), waiting = async () => [], order = async () => [], agents = async () => null, idsOf = born.idsOf, rules = require('./7949897'), now = () => Date.now(), log = () => {} }) => {
  const Say = pub.Say, marks = marksOf({ q, pool, idsOf });
  const ids$ = list => `'{${[...list].map(N).filter(Boolean).join(',')}}'::bigint[]`;

  /* The messages of the groups of a member: an intent limited to whoever wrote it and to the space, and to nobody else, and what an AI model answered to one. Shown where its writer is in the
     group: nobody writes to a space from outside. [{ id, by, space, names: it names the member }] */
  async function rooms(me) {
    const how = await spacesOf.of(me), shape = spacesOf.held(), all = spacesOf.groups(shape, me.id); if (!all.length) return [];
    const models = (await api.aiSets()).flatMap(s => s.ids.map(N)), says = ids => `EXISTS (SELECT 1 FROM mench.active_links y WHERE y.intent_in = p.id AND y.entity_in = ANY(${ids$(ids)}) AND ${AT('y')})`, runs = N(shape.ids.onlywhorunstheteam) || 0;
    const rows = (await mench.links(q, { with: { p: 'intent_in' }, entity_in: all, entity_type: INCLUDES_ANY, if: `${AT('l')} AND p.entity_creator <> l.entity_in AND NOT ${CHOICE('p')} AND NOT ${says([runs])} AND (l.entity_in = ANY(:opens::bigint[]) OR NOT ${says(shape.kept)})
          AND (SELECT count(DISTINCT o.entity_in) = 1 AND bool_and(o.entity_type = ${INCLUDES_ANY} AND (o.entity_in = p.entity_creator OR p.entity_creator = ANY(:models::bigint[]))) FROM mench.active_links o WHERE o.intent_in = p.id AND o.entity_type = ANY(:limits::bigint[]) AND NOT (o.entity_type = ${INCLUDES_ANY} AND o.entity_in = l.entity_in))`, given: { limits: LIMITS, opens: [...how.opens], models } },
        `p.id, p.entity_creator AS by, l.entity_in AS space, EXISTS (SELECT 1 FROM mench.active_links m WHERE m.intent_in = p.id AND m.entity_in = ${N(me.id)} AND m.entity_type = ${MENTION} AND ${AT('m')}) AS names, (SELECT max(a.intent_out) FROM mench.active_links a WHERE a.intent_in = p.id AND a.entity_type = ANY(${ids$(ANSWERS)}) AND a.entity_in IS NULL) AS to`))
      .map(r => ({ id: N(r.id), by: N(r.by), space: N(r.space), names: r.names === true, to: N(r.to) || 0 })), who = new Map(), robots = new Set(models);
    for (const s of new Set(rows.map(r => r.space))) who.set(s, new Set((await spacesOf.readers([s], { folk: true })).keys()));
    const out = rows.filter(r => !robots.has(r.by) && (r.by === me.id || who.get(r.space).has(r.by))), in$ = new Set(out.map(r => r.id));
    for (const r of rows.filter(r => robots.has(r.by)).sort((a, b) => a.id - b.id)) if (in$.has(r.to)) { in$.add(r.id); out.push(r); }      // (what a model answered to a task of the space is no message of its group)
    return out;
  }
  // The spaces a member runs, by a place of their own in them or in one above: what is written there between two people is theirs to read. Not those an administrator of the whole site runs
  const runs$ = async me => { const how = await spacesOf.of(me); return [...new Set([...how.in].filter(([, role]) => role === 'admin').flatMap(([id]) => [id, ...spacesOf.under(spacesOf.held(), id)]))]; };
  /* The spaces a member opens, as their own list of them goes (apps/5734145.js, order): each before those under it, `depth` levels under the first of them that they open. [{ t, depth }] */
  async function listed(me) {
    const p = spacesOf.held(), how = await spacesOf.of(me), out = [], walk = (id, depth) => { const t = p.byId.get(id), on = how.opens.has(id); if (on) out.push({ t, depth }); for (const k of t.kids) walk(k, depth + (on ? 1 : 0)); }, tops = await order(me);
    for (const id of tops.length ? tops : p.tops) walk(id, 0); return out;
  }
  // the conversations between others in those spaces: [{ who, space, last, first, n }]
  async function between(me) {
    const places = await runs$(me); if (!places.length || !spacesOf.held().marks.own) return []; const b = await api.besideSql(me, places);
    return (await q(`${b.sql} SELECT s.who, s.under AS space, max(s.id) AS last, min(s.id) AS first, count(*)::int AS n FROM msgs s WHERE ${b.if} GROUP BY s.who, s.under`, b.args)).map(r => ({ who: r.who.map(N), space: N(r.space), last: N(r.last), first: N(r.first), n: N(r.n) }));
  }

  /* Every conversation of a member: { at, wake, floor, rows, byKey, appOf }. A row: { own, key: whom it is with, by their numbers, who, kind, mine, theirs, first, count, starter, acts, item: the newest of it, last: the second
     it happened, waits, read, snoozed, … and what the member said of it (mark) } */
  const name = me => 'the conversations of ' + me.id + ' with people, models and spaces';
  const index = me => made(name(me), async () => stand(me, await made(name(me) + ': what is in each', () => gather(me), { of: t => [me.id, ...t.places] })), { of: [me.id], seen: [me.id], lasts: ix => Math.max(1, ix.wake - ix.at) });
  // whom they are with, and what there is in each
  async function gather(me) {
    const k = await actions.known(), floor = k.since || Infinity, sets = await api.aiSets(), appOf = new Map(sets.flatMap(s => s.ids.map(id => [N(id), N(s.app.id)])));
    // (what takes longest to find is kept by itself: it changes with what they write, and what is written to them, alone. What others do with these models, or in those spaces, is nothing to it)
    const part = (what, make, not = []) => made(name(me) + ': ' + what, make, { of: [me.id], not });
    const [chats, pairs, asks, room, did, lv, away, welcome, loops, others$] = await Promise.all([
      part('whom they wrote with', async () => { const m = await api.messageSql(me);
        return q(`${m.sql} SELECT s.who, max(p.id) FILTER (WHERE p.entity_creator = $1) AS mine, max(p.id) FILTER (WHERE p.entity_creator <> $1) AS theirs, min(p.id) AS first, (array_agg(p.entity_creator ORDER BY p.id))[1] AS starter, count(*)::int AS n FROM msgs s JOIN mench.active_intents p ON p.id = s.id GROUP BY s.who`, m.args); }, [...spacesOf.held().byId.keys(), ...appOf.keys()]),
      part('their talk with AI models', () => api.aiPairs(me), [...appOf.keys()]), part('what waits for their word at a model', () => waiting(me).catch(e => { log('[messages] what waits for a word could not be read: ' + e.message); return []; })),
      rooms(me), actions.toward(me), actions.levels(), social.hidden(me), api.welcomeFrom(me), born.idOf(q, 'Loops').catch(() => 0), between(me)]);
    // (an app: Loops, and a connection that asks something)
    const talks = new Map(), apps = new Set([N(loops), ...did.filter(x => x.kind === 'sides').map(x => x.by)]), byId = spacesOf.held().byId, how = await spacesOf.of(me);
    for (const [id] of how.in) for (const t of [id, ...spacesOf.under(spacesOf.held(), id)]) for (const who of byId.get(t).people.keys()) welcome.add(who);
    const stranger = id => !welcome.has(id) && !spacesOf.common(spacesOf.held(), me.id, id).length;      // (whoever is in a space with the member, or has one above theirs in common with them, is no stranger to them)
    const talk = who => { const ids = [...new Set(who.map(N))].sort((a, b) => a - b), key = ids.join('+'); let c = talks.get(key);
      if (!c) talks.set(key, c = { own: true, key, who: ids, kind: ids.length > 1 ? 'groups' : appOf.has(ids[0]) ? 'ai' : byId.has(ids[0]) ? 'spaces' : apps.has(ids[0]) ? 'apps' : 'people', mine: 0, theirs: 0, first: 0, count: 0, starter: 0, acts: [], asks: [] }); return c; };
    const say = (c, x) => { c.mine = Math.max(c.mine, N(x.mine) || 0); c.theirs = Math.max(c.theirs, N(x.theirs) || 0); c.first = c.first ? Math.min(c.first, N(x.first)) : N(x.first); c.count += N(x.n) || 0; };
    for (const r of chats) { const others = r.who.map(N).filter(id => id !== me.id); if (!others.length || (others.length === 1 && (appOf.has(others[0]) || byId.has(others[0])))) continue; const c = talk(others); say(c, r); c.starter = N(r.starter); }
    for (const [app, got] of pairs.byApp) { const c = talk([app]); say(c, { mine: got.mine, theirs: got.theirs, first: got.first, n: got.ids.size }); c.ids = got.ids; c.ran = got.ran; c.newest = got.last; }      // (newest: of an agent, what a loop of its brought may be newer than what it answered)
    for (const r of room) { const c = talk([r.space]); say(c, { [r.by === me.id ? 'mine' : 'theirs']: r.id, first: r.id, n: 1 }); (c.ids || (c.ids = new Set())).add(r.id); if (r.names && r.by !== me.id) c.names = Math.max(c.names || 0, r.id); }
    // what others did: with whoever did it, and a task nobody has with its space (one that is in none, with whoever had it last). What was done to the member in a space shows in the space's conversation too, and counts once
    const shown = x => lv.counts.has(x.kind) || lv.shows.has(x.kind);
    for (const x of did) { if (!shown(x) || away.has(x.by)) continue; const own = x.kind === 'free' && x.about || appOf.get(x.by) || x.by; if (!own || own === me.id) continue;
      talk([own]).acts.push(x); if (['placed', 'left', 'asks'].includes(x.kind) && byId.has(x.about)) talk([x.about]).acts.push({ ...x, also: true }); }
    // what waits for the member's word at an AI model: a change it proposed, an answer that broke off, a question whose price they have not said yes to
    for (const x of asks) { const c = x.by ? talk([appOf.get(x.by) || x.by]) : [...talks.values()].find(c => c.kind === 'ai' && c.ids && c.ids.has(x.id)); if (c && c.kind === 'ai') c.asks.push(x); }
    // every space they open is a group, in the order of their list; one that is put away only where something was written there
    (await listed(me)).forEach(({ t }, i) => { const had = talks.has(String(t.id)); if (had || !t.archived) { const c = talk([t.id]); c.place = i; if (!had) c.bare = true; } });
    for (const x of others$) { const ids = [...x.who, x.space].sort((a, b) => a - b), key = ids.join('+'); if (!talks.has(key)) talks.set(key, { own: true, key, who: x.who, kind: 'between', space: x.space, mine: 0, theirs: x.last, first: x.first, count: x.n, starter: 0, acts: [], asks: [] }); }
    const rows = [...talks.values()]; await marks.anew(me, rows); const said = await marks.of(me, rows);
    // of what they did, what counts and still stands
    const itself = id => appOf.has(id) || byId.has(id) || id === N(loops), loud = new Map(rows.map(c => { const s = said.get(c.key) || bare(), from = Math.max(floor, s.done, c.mine); return [c.key, c.acts.filter(x => !x.also && lv.counts.has(x.kind) && (lv.asks.has(x.kind) || !itself(x.by)) && x.id > from)]; })), still = await standing(me, [...loud.values()].flat());
    for (const c of rows) {
      const theirTask = x => x.kind === 'task' && x.by !== me.id && stranger(x.by); if (c.kind === 'people' && !c.starter && !c.mine && c.acts.length && c.acts.every(theirTask)) c.starter = c.acts[0].by;
      const top = c.acts[c.acts.length - 1], msg = Math.max(c.mine, c.theirs, c.newest || 0), asked = c.starter && !c.mine && c.starter !== me.id && c.kind !== 'spaces' && stranger(c.starter);
      Object.assign(c, { open: loud.get(c.key).filter(x => still.has(x.id) && !theirTask(x)).map(x => ({ id: x.id, of: x.intent || (x.kind === 'like' ? x.about : 0) })), asked: asked || undefined, hears: c.kind !== 'between' && c.theirs > c.mine && !asked && !(c.who.length === 1 && away.has(c.who[0])),
        item: top && top.id > msg ? top : null, top: Math.max(msg, top ? top.id : 0), theirsTop: Math.max(c.theirs, top ? top.id : 0) });
    }
    const when = await secondsOf(rows.flatMap(c => [c.top, c.hears ? c.theirs : 0])); for (const c of rows) { c.last = when.get(c.top) || 0; c.saidAt = when.get(c.theirs) || 0; }
    return { floor, rows, appOf, said, places: new Set([...how.in.keys(), ...how.opens, ...await runs$(me)]) };
  }
  // how each stands: what the member said of it, what they looked at, and what the rules on Mench make of what waits
  async function stand(me, { floor, rows: talks, appOf, said, places }) {
    const saw = await seenBy(me, talks.flatMap(c => [c.theirs, c.names, ...c.asks.map(x => x.id), ...c.open.map(x => x.of)])); await rules.look(); const at = now(), by = Object.fromEntries(Object.entries(KINDS).map(([k, of]) => [k, rules.of(of).when('pending')])); let wake = at + 3600000;
    const rows = talks.map(c => {
      const s = said.get(c.key) || bare(), seen = (id, of = id) => (saw.get(of) || 0) > id, looked = id => seen(id) || id <= s.read, crowd = c.kind === 'ai' || c.kind === 'spaces';
      const waits = [...(c.hears && (c.theirs > floor || (!crowd && !seen(c.theirs))) ? [{ id: c.theirs, seen: looked(c.theirs), of: 'message' }] : []), ...(c.names > c.mine ? [{ id: c.names, seen: looked(c.names), of: 'name' }] : []), ...c.asks.map(x => ({ id: x.id, seen: looked(x.id), of: 'ask' })), ...c.open.map(x => ({ id: x.id, seen: !!x.of && seen(x.id, x.of), of: 'act' }))];
      const st = stands(s, c.mine, waits, at), some = (...of) => st.left.filter(x => of.includes(x.of)), theirs = some('message')[0];
      const is = { unanswered: N(!!theirs), days: theirs ? Math.floor((at / 1000 - c.saidAt) / 86400) : null, unseen: N(!!theirs && !theirs.seen), named: some('name').length, asks: some('ask', 'act').length, said: N(st.hand) };
      const pending = !st.asleep && !!by[c.kind] && by[c.kind](is), unread = pending && (st.fresh || st.left.some(x => x.id > s.read && !x.seen)); if (st.asleep) wake = Math.min(wake, s.snoozed);
      return { ...c, waits: pending, read: !unread, snoozed: st.asleep, snoozeUntil: s.snoozed, woke: st.woke, starred: s.starred, priority: s.priority, begun: s.wrote > c.mine ? s.begun : '', mark: s, request: c.asked && !waits.length || undefined };
    });
    return { at, wake, floor, rows, byKey: new Map(rows.map(c => [c.key, c])), appOf, places };
  }
  // the second each interaction was written: it never changes, so what was asked once is kept
  const seconds = new Map();
  async function secondsOf(list) {
    const lack = [...new Set(list.filter(id => id && !seconds.has(id)))]; if (seconds.size > 200000) seconds.clear();
    if (lack.length) for (const r of await mench.interactions(q, { id: lack }, 'id, floor(extract(epoch FROM time))::bigint AS s')) seconds.set(N(r.id), N(r.s));
    return seconds;
  }
  // the newest view of each of these intents by a member, opened or come by in a list
  const seenBy = async (me, list) => new Map((list.some(Boolean) ? await q(`SELECT l.intent_in, max(l.id) AS id FROM mench.active_links l WHERE l.entity_in = $1 AND l.intent_in = ANY($2::bigint[]) AND l.entity_type = ANY(${ids$([SEEN_INTENT, LISTED_INTENT])}) AND ${AT('l')} AND ${UNMARKED('l.value')} GROUP BY 1`, [me.id, [...new Set(list.filter(Boolean))]]) : []).map(r => [N(r.intent_in), N(r.id)]));
  // which of these actions still wait: a task that is the member's and not done, one nobody took, somebody who still asks, a model that still does not answer, a loop that still cannot,
  // somebody who still asks to be erased, a value that still waits for their choice. Any other until the member did something about the intent it is of
  async function standing(me, list) {
    const out = new Set(), k = await actions.known(), of = spacesOf.held().byId, tasks = [...new Set(list.filter(x => x.kind === 'task' || x.kind === 'free').map(x => x.intent))], loops = list.filter(x => x.kind === 'loopfail').map(x => x.intent), rest = [...new Set(list.map(x => x.intent).filter(Boolean))];
    const [hands, states, since, off, runs, asked] = await Promise.all([
      tasks.length ? mench.links(q, { intent_in: tasks, entity_in: mench.SOME, entity_out: mench.NONE, intent_out: mench.NONE, if: given.WORKS('l') }, 'l.intent_in, l.entity_in') : [],
      tasks.length ? mench.links(q, { entity_type: LISTED_INTENT, entity_out: k.states, intent_in: tasks, if: 'l.intent_out = l.intent_in' }, 'DISTINCT ON (l.intent_in) l.intent_in, l.entity_out AS state', 'l.intent_in, l.id DESC') : [],
      rest.length ? q(`SELECT x.id, greatest((SELECT max(c.id) FROM mench.interactions c WHERE c.intent_in = x.id AND c.entity_creator = $1 AND ${DID}), (SELECT max(c.id) FROM mench.interactions c WHERE c.intent_out = x.id AND c.entity_creator = $1 AND ${DID})) AS at FROM unnest($2::bigint[]) x(id)`, [me.id, rest, [SEEN_INTENT, LISTED_INTENT]]) : [],
      list.some(x => x.kind === 'trouble') ? stops(me) : [], loops.length ? loopStates(loops) : new Map(), actions.stillAsked(list.filter(x => ['erase', 'erasing', 'sides'].includes(x.kind)))]);
    const has = new Map(), state = new Map(states.map(r => [N(r.intent_in), N(r.state)])), did = new Map(since.map(r => [N(r.id), N(r.at) || 0]));
    for (const r of hands) (has.get(N(r.intent_in)) || has.set(N(r.intent_in), []).get(N(r.intent_in))).push(N(r.entity_in));
    for (const x of list) { const left = (did.get(x.intent) || 0) <= x.id, open = !k.done.includes(state.get(x.intent));
      if (x.kind === 'task' ? left && open && (has.get(x.intent) || []).includes(x.whom) : x.kind === 'free' ? open && !(has.get(x.intent) || []).length : x.kind === 'asks' ? !!of.get(x.about) && of.get(x.about).asking.includes(x.by)
        : x.kind === 'trouble' ? x.said === 'gone' || off.some(o => o.app === x.by && o.first === x.id) : x.kind === 'loopfail' ? runs.get(x.intent) === 'trouble' : ['erase', 'erasing', 'sides'].includes(x.kind) ? asked.has(x.id) : left) out.add(x.id); }
    return out;
  }

  /* ---------- as the page shows them ---------- */
  const face = u => ({ handle: u.handle, name: u.name || u.handle, cover: u.cover || '' }), tagOf = who => who.map(u => '@' + u.handle).sort((a, b) => a.localeCompare(b)).join('+');
  const place = id => { const t = spacesOf.held().byId.get(N(id)); return t ? { handle: t.handle, name: t.name, cover: t.cover } : undefined; }, called = c => [...c.who, ...(c.space ? [c.space] : [])];      // (called: whom a conversation is opened by, "@Ana+@Bo", and of one between others the space they wrote it in)
  /** These rows of the list, dressed: whom each is with, and the newest of it, a message or an action */
  async function dress(me, rows) {
    const names = await api.messageEntities([...new Set(rows.flatMap(called))]), acts = rows.map(c => c.item).filter(Boolean), last = rows.filter(c => !c.item && c.top).map(c => c.top);
    const [cards, shown] = await Promise.all([actions.cards(me, acts), last.length ? mench.intents(q, { id: last }, CARD).then(r => present(r)) : []]);
    const did = new Map(cards.map(x => [x.id, x])), said = new Map(shown.map(c => [N(c.id), c])), itself = rows.some(c => c.kind === 'ai') ? await api.ofItself() : null, robots = new Set(itself ? (await api.aiSets()).filter(s => s.agent).map(s => N(s.app.id)) : []), spoke = await api.spokenBy(rows.filter(c => c.who.length > 1 && c.top && !c.item).map(c => N(c.top)));      // (in one with several, an answer is that of the agent it was given as)
    return rows.map(c => { const who = c.who.map(id => names.get(id)).filter(Boolean); if (!who.length) return null; const p = said.get(c.top), act = c.item && did.get(c.item.id);
      return { tag: tagOf(called(c).map(id => names.get(id)).filter(Boolean)), own: true, kind: c.kind, agent: c.kind === 'ai' && robots.has(c.who[0]) || undefined, source: '~' + c.kind, space: c.space ? place(c.space) : undefined, bare: c.bare, with: who.map(face), title: who.map(u => u.name || u.handle).join(', '), time: c.last ? new Date(c.last * 1000).toISOString() : null, done: !c.waits, read: c.read, priority: c.priority, starred: c.starred, request: c.request, begun: c.begun ? wordsAlone(c.begun).replace(/\s+/g, ' ').slice(0, ROWS.shown) : undefined,
        snoozed: c.snoozed ? new Date(c.snoozeUntil).toISOString() : undefined, last: act ? { act } : p ? { way: N(p.author.id) === me.id ? 'out' : 'in', who: c.who.length > 1 && N(p.author.id) !== me.id ? (spoke.get(N(p.id)) || p.author).name || p.author.handle : '', text: p.closed ? '' : api.messageText(c.kind === 'ai' ? { ...p, text: api.apart(itself, p.text).text } : p).replace(/\s+/g, ' ').slice(0, ROWS.shown), files: (p.files || []).length || undefined } : undefined }; });
  }
  /** What each of these rows is opened by, "@Ana+@Bo": { key → tag } */
  async function tags(rows) { const names = await api.messageEntities([...new Set(rows.flatMap(called))]); return new Map(rows.map(c => [c.key, tagOf(called(c).map(id => names.get(id)).filter(Boolean))])); }
  /** Whom an address names, "@Ana+@Bo": { who: their numbers }, or { missing: the ones Mench has nobody by }. A model of an AI app is that app */
  async function whoOf(me, key) {
    const handles = [...new Set(String(key || '').split('+').map(h => h.replace(/^@/, '').trim().toLowerCase()).filter(Boolean))].slice(0, ROWS.people - 1), got = handles.length ? await mench.entities(q, { named: handles }, 'id, handle') : [];
    if (!handles.length || got.length !== handles.length) return { missing: handles.filter(h => !got.some(f => f.handle.toLowerCase() === h)) };
    const appOf = new Map((await api.aiSets()).flatMap(s => s.ids.map(id => [N(id), N(s.app.id)]))), ids = got.map(u => N(u.id)).filter(id => id !== me.id), who = ids.length === 1 ? [appOf.get(ids[0]) || ids[0]] : ids;
    return { who: [...new Set(who)].sort((a, b) => a - b) };
  }

  /* One conversation: whom it is with, how it stands, and its newest items, the oldest first: { type: 'msg', … } and { type: 'act', … } (actions.cards), each with who can read it (`lock`) and who looked at it and
     when (`seen`). `before`: the item to go back from; `only`: 'msgs' or 'acts' */
  async function open(site, me, key, { before = '', only = '' } = {}) {
    if (!me) return null;
    const to = await whoOf(me, key); if (to.missing) return to;
    const ix = await index(me), k = to.who.join('+'), one = to.who.length === 1, p = spacesOf.held(), shape = p.byId, sets = await api.aiSets(), set = one ? sets.find(s => N(s.app.id) === to.who[0]) : null, space = one ? shape.get(to.who[0]) : null;
    const beside = !one && to.who.some(id => shape.has(id)) ? ix.byKey.get(k) : null; if (!one && to.who.some(id => shape.has(id)) && (!beside || beside.kind !== 'between')) return { missing: [] };      // (what others wrote to each other, read by whoever runs their space)
    if (beside) to.who = beside.who;
    const c = ix.byKey.get(k) || { key: k, who: to.who, kind: !k ? 'self' : !one ? 'groups' : set ? 'ai' : space ? 'spaces' : 'people', acts: [], asks: [], mine: 0, theirs: 0, count: 0, mark: bare(), read: true, waits: false }, lv = await actions.levels(), shown = x => lv.counts.has(x.kind) || lv.shows.has(x.kind);
    if (!ix.byKey.has(k) && one) c.begun = ((await marks.of(me, [c])).get(k) || c.mark).begun;      // (to somebody they never wrote to)
    const [msgs, mine] = await Promise.all([only === 'acts' ? [] : c.ids ? [...c.ids] : beside ? besideIds(me, beside) : c.count || !k ? chatIds(me, to.who) : [], !one || only === 'msgs' || c.kind === 'apps' ? [] : actions.byMe(me, set ? set.ids.map(N) : to.who)]);      // (of an app only what it did: whoever sets a loop going names @Loops in it)
    const all = [...msgs.map(id => ({ id: N(id) })), ...(only === 'msgs' ? [] : [...c.acts, ...mine.filter(shown)])].sort((a, b) => b.id - a.id), most = c.kind === 'ai' ? ROWS.ai : ROWS.direct, from = /^\d{1,18}$/.test(String(before || '')) ? N(before) : Infinity;
    const left = all.filter(x => x.id < from), page = left.slice(0, most).reverse(), names = await api.messageEntities([me.id, ...to.who, ...(beside ? [beside.space] : [])]), who = to.who.map(id => names.get(id)).filter(Boolean);
    const [talked, did] = await Promise.all([api.messagesIn(me, page.filter(x => !x.kind).map(x => x.id), to.who, c.kind), actions.cards(me, page.filter(x => x.kind))]);
    const intents = new Map(page.map(x => [x.id, x.kind ? x.intent || (x.kind === 'like' || x.kind === 'reply' ? x.about : 0) : x.id])), locks = await locksOf(me, [...new Set([...intents.values()].filter(Boolean))]);
    // whom they have a space in common with, and so writes there: whoever runs it reads it beside the two
    const shares = c.kind === 'people' && one ? spacesOf.beside(p, me.id, to.who[0]).map(id => shape.get(id)) : [], last$ = shares.length > 1 ? await lastUnder(me, to.who[0]) : 0;
    const group = space && spacesOf.groups(p, me.id).includes(space.id) ? [...(await spacesOf.readers([space.id], { folk: true })).keys()] : [], also = [...new Set(shares.flatMap(t => [...spacesOf.runners(p, t.id, false)]))].filter(id => id !== me.id && !to.who.includes(id));
    const writer = x => (x.by ? x.by.handle : ''), crowd = space ? group : ['ai', 'apps', 'between'].includes(c.kind) ? [] : to.who, looked = await looks(me, c, crowd, page, intents, also), runs = shares.length ? await api.messageEntities([...new Set(shares.flatMap(t => [...spacesOf.runners(p, t.id, false)]))]) : new Map();
    const crew = space && (await spacesOf.of(me)).opens.has(space.id) ? await crewOf(me, p, space.id) : undefined;
    const items = [...talked.map(x => ({ ...x, type: 'msg', half: c.asks.some(a => a.id === N(x.id) && a.kind === 'half') || undefined, price: c.asks.find(a => a.id === N(x.id) && a.kind === 'price') || undefined })), ...did.map(x => ({ ...x, type: 'act' }))].sort((a, b) => a.id - b.id)
      .map(x => ({ ...x, lock: locks.get(intents.get(N(x.id))), seen: (looked.get(N(x.id)) || []).filter(v => v.handle !== writer(x)) }));      // (whoever wrote it, or did it, is not said to have looked at it)
    // (what is said to an AI model or an agent answers the word before it: that word stands right above, and is not quoted once more)
    if (c.kind === 'ai' || c.kind === 'groups') items.reduce((up, x) => { if (up && x.answers && x.answers.hashtag.toLowerCase() === up.hashtag.toLowerCase()) x.answers.near = true; return x.type === 'msg' ? x : up; }, null);
    const by = set ? await api.connectedTo(me, set.app.id) : null, starter = c.asked ? (await api.messageEntities([c.starter])).get(c.starter) : null, fresh = items.find(x => !x.mine && N(x.id) > Math.max(c.mark.read, c.mine) && N(x.id) > ix.floor);
    // in a conversation of several: who of them is an agent, and whom the last word there asked and who has not answered yet
    const bots = c.kind === 'groups' ? who.filter(u => sets.some(s => s.agent && N(s.app.id) === N(u.id))).map(u => u.handle) : [], end = items[items.length - 1], at = bots.length && end && end.type === 'msg' && end.mine ? await api.askedThere(end.id) : [];
    return { ok: true, tag: tagOf(beside ? [...who, names.get(beside.space)].filter(Boolean) : who), kind: c.kind, own: true, title: who.map(u => u.name || u.handle).join(', ') || me.name || me.handle, with: who.map(face), agents: bots.length ? bots : undefined, asked: at.length ? at : undefined, me: me.id, count: all.length, only: only || undefined, items, older: left.length > most ? String(page[0].id) : '',
      begun: c.begun || undefined, keeps: !beside && (c.kind !== 'groups' || !!c.first) && !!k && !!(await marks.lists()).begun || undefined, done: !c.waits, read: c.read, look: !beside && !!c.top && c.top > c.mark.read || undefined, fresh: before || c.read ? undefined : fresh && fresh.id, priority: !!c.mark.priority, starred: !!c.mark.starred, snoozed: c.snoozed ? new Date(c.snoozeUntil).toISOString() : undefined, request: starter ? { from: starter.handle } : undefined,
      connected: set ? !!by : undefined, lent: by && by.by && !by.included ? { name: by.name, by: by.by } : undefined, goes: by && c.ids && !before ? await api.goesOn(me, set.app.id, c) : undefined, stops: set && set.agent && !by ? await api.whyNot(me, set.app.id) : undefined, later: (set && set.agent && !by && await api.answersLater(site, me, set.app.id)) || undefined, agent: set && set.agent ? await api.agentSays(site, me, set.app.id) : undefined, app: c.kind === 'apps' || undefined, space: space ? { handle: space.handle, name: space.name, reads: group.length, writes: group.length > 0, people: crew } : undefined, between: beside ? place(beside.space) : undefined,
      shares: shares.length ? [...shares].sort((a, b) => (b.id === last$) - (a.id === last$)).map(t => ({ handle: t.handle, name: t.name, runs: [...spacesOf.runners(p, t.id, false)].filter(id => id !== me.id && !to.who.includes(id)).map(id => (runs.get(id) || {}).name).filter(Boolean) })) : undefined };
  }
  // in which space the last message between two people was written, where they have several in common
  async function lastUnder(me, who) { const m = await api.messageSql(me), [r] = await q(`${m.sql} SELECT s.under FROM msgs s WHERE s.who = $4::bigint[] AND s.under IS NOT NULL ORDER BY s.id DESC LIMIT 1`, [...m.args, [me.id, who].sort((a, b) => a - b)]); return N(r && r.under) || 0; }
  const besideIds = async (me, c) => { const b = await api.besideSql(me, [c.space]); return (await q(`${b.sql} SELECT s.id FROM msgs s WHERE ${b.if} AND s.who = $5::bigint[]`, [...b.args, c.who])).map(r => N(r.id)); };
  /* Whoever is in a space, at some level of it, for whoever opens it: each with where in it they are placed, and whether they run it. The member themselves are not among them */
  async function crewOf(me, p, id) {
    const all = spacesOf.everyone(p, id), run = spacesOf.runners(p, id, false), who = [...all.keys()].filter(x => x !== me.id), names = await api.messageEntities(who);
    return who.map(x => names.get(x) && { ...face(names.get(x)), in: all.get(x) === id ? undefined : (place(all.get(x)) || {}).name, runs: run.has(x) || undefined }).filter(Boolean).sort((a, b) => !!b.runs - !!a.runs || a.name.localeCompare(b.name));
  }
  async function chatIds(me, who) {
    const m = await api.messageSql(me), all = [me.id, ...who].sort((a, b) => a - b);
    if (!who.length) return (await mench.links(q, { with: { p: 'intent_in' }, entity_in: me.id, entity_type: INCLUDES_ANY, 'p.entity_creator': me.id, if: `${AT('l')} AND NOT EXISTS (SELECT 1 FROM mench.active_links o WHERE o.intent_in = p.id AND o.entity_type = ANY(:limits::bigint[]) AND o.id <> l.id)`, given: { limits: LIMITS } }, 'p.id')).map(r => N(r.id));      // to oneself: what is limited to its writer alone
    return (await q(`${m.sql} SELECT id FROM msgs WHERE who = $4::bigint[]`, [...m.args, all])).map(r => N(r.id));
  }
  /** Who can read each of these intents: { open: true }, or { who: [the names it is limited to, without the member's own], in: [the spaces], runs: [the spaces only whoever runs them reads it in], more: its other
      limits, [{ does, name }] by what each does (limits.js), free: none of them says whom it is for } */
  async function locksOf(me, list) {
    if (!list.length) return new Map(); const p = spacesOf.held(), rows = await mench.links(q, { with: { 'u?': 'entity_in', 'p?': 'intent_out' }, intent_in: list, entity_type: LIMITS }, `l.intent_in, l.entity_type AS type, l.entity_in, coalesce(nullif(u.name, ''), u.handle, '#' || p.hashtag) AS name`, 'l.id'), some = new Set(rows.filter(r => limits.lets().includes(N(r.type))).map(r => N(r.intent_in))), out = new Map(list.map(id => [N(id), { open: true }]));
    const few = new Set(p.own.length && rows.some(r => p.byId.has(N(r.entity_in))) ? (await mench.links(q, { intent_in: list, entity_in: p.own, entity_out: mench.NONE, intent_out: mench.NONE }, 'DISTINCT intent_in')).map(r => N(r.intent_in)) : []);
    for (const r of rows) { const id = N(r.intent_in); let x = out.get(id); if (x.open) out.set(id, x = { who: [], in: [], ...(some.has(id) ? {} : { free: true }) }); const to = !p.byId.has(N(r.entity_in)) ? x.who : few.has(id) ? x.runs || (x.runs = []) : x.in; if (N(r.type) === INCLUDES_ANY && r.entity_in) { if (N(r.entity_in) !== me.id && !to.includes(r.name)) to.push(r.name); } else (x.more || (x.more = [])).push({ does: limits.does(r.type), name: r.name }); }
    return out;
  }
  /* Who looked at each of these items, and when: its own view where it is an intent (page/inview.js), or the first time whoever is in the conversation read as far as it. `also`: who
     reads it beside them, by a view alone. { id → [{ handle, name, at }] } */
  async function looks(me, c, crowd, page, intents, also = []) {
    const out = new Map(), others = crowd.filter(id => id !== me.id).slice(0, 200), all = [me.id, ...others]; if (!page.length) return out;
    const reads = c.kind === 'between' ? [] : await marks.reads(me, c, others);
    const at = [...new Set([...intents.values()].filter(Boolean))], views = (at.length ? await mench.links(q, { with: { c: 'id' }, intent_in: at, entity_in: [...all, ...also], entity_type: SEEN_INTENT, if: `${AT('l')} AND ${UNMARKED('l.value')}` }, 'l.intent_in, l.entity_in AS who, l.id, c.time', 'l.id') : []).map(r => ({ intent: N(r.intent_in), who: N(r.who), id: N(r.id), at: r.time }));
    const names = await api.messageEntities([...new Set([...reads, ...views].map(x => x.who))]);
    for (const x of page) { const first = new Map();
      for (const v of [...reads.filter(r => r.upto >= x.id), ...views.filter(v => v.intent === intents.get(x.id) && v.id > x.id)]) { const had = first.get(v.who); if (!had || v.at < had) first.set(v.who, v.at); }
      const list = [...first].map(([who, t]) => ({ ...(names.get(who) ? { handle: names.get(who).handle, name: names.get(who).name || names.get(who).handle } : {}), you: who === me.id || undefined, at: t })).filter(v => v.handle).sort((a, b) => new Date(a.at) - new Date(b.at)); if (list.length) out.set(x.id, list); }
    return out;
  }

  /* ---------- of a space, and whom to write to ---------- */
  /* What stands in the view of a space: it and every space under it, as far as the member is in their groups; whoever is in them (`crew`); and whoever opens it from above, who may be in a
     chat of theirs. Null where the member is not in that space's group */
  async function viewOf(me, handle) {
    const p = await spacesOf.now(), t = spacesOf.find(p, handle), all = t ? spacesOf.groups(p, me.id) : []; if (!t || !all.includes(t.id)) return null;
    const ids = new Set([t.id, ...spacesOf.under(p, t.id, true)].filter(id => all.includes(id))), crew = new Set(spacesOf.mates(p, me.id, ids).keys()), over = new Set(spacesOf.over(p, t.id).keys());
    // is this conversation of theirs in it: a space's group, with somebody in it, among a few people who are all in it or run it, between two of its people
    const holds = c => (c.kind === 'spaces' ? ids.has(c.who[0]) : c.kind === 'between' ? ids.has(c.space) : c.kind === 'people' ? crew.has(c.who[0]) : c.kind === 'groups' ? c.who.some(id => crew.has(id)) && c.who.every(id => crew.has(id) || over.has(id)) : false);
    return { space: t, ids, crew, holds };
  }
  /** Whom a member can write to, under the field of a new message: their teammates, those they talked with last first, the groups of their spaces, and the agents they may ask (apps/7694826.js).
      { spaces: [{ handle, name, cover, up: the space above, n: how many are in it, unread }], people: [{ handle, name, cover, in: [names], more, runs, unread }], agents: [{ handle, name, cover, about, top: shown before anything is typed: their own, those they asked lately, and the first of each group }] } */
  async function near(me) {
    if (!me) return null;
    const p = await spacesOf.now(), ix = await index(me), some = (await listed(me)).filter(({ t }) => !t.archived), mates = spacesOf.mates(p, me.id), names = await api.messageEntities([...mates.keys()]), talk = id => ix.byKey.get(String(id)) || {};
    const people = [...mates].filter(([id]) => names.has(id)).map(([id, at]) => { const c = talk(id); return { last: c.mine || c.theirs ? c.last || 0 : 0, u: { ...face(names.get(id)), in: at.slice(0, 3).map(x => p.byId.get(x).name), more: at.length > 3 ? at.length - 3 : undefined, runs: at.some(x => spacesOf.runners(p, x, false).has(id)) || undefined, unread: c.waits && c.read === false || undefined } }; })
      .sort((a, b) => b.last - a.last || a.u.name.localeCompare(b.u.name)).map(x => x.u);
    const spaces$ = some.map(({ t }) => ({ ...place(t.id), up: t.up ? (place(t.up) || {}).name : undefined, n: spacesOf.everyone(p, t.id).size, unread: talk(t.id).waits && talk(t.id).read === false || undefined }));
    const shelf = await agents(me).catch(() => null), led = new Set(), bots = ((shelf && shelf.list) || []).map(a => { const first = !!a.group && !led.has(a.group) && !!led.add(a.group); return { handle: a.handle, name: a.name, cover: a.cover, about: String(a.about || '').slice(0, ROWS.about), top: first || a.mine || a.used || undefined, was: a.used ? 0 : a.mine ? 1 : 2 }; }).sort((a, b) => a.was - b.was).map(({ was, ...a }) => a);
    return { ok: true, spaces: spaces$, people, agents: bots };
  }

  /* ---------- a member's own word on one ---------- */
  const person = me => { if (!me) throw new Say(Sx('SaySignInFirst', "Sign in first")); if (me.viaKey) throw new Say(Sx('SayOnlyAPersonSignedInOnTheSiteDoesThat', "Only a person signed in on the {site} does that")); };
  /** Read, unread, a priority, starred, snoozed, done, or pending again, each as it says. Gives whether anything changed; null where it is no conversation of theirs */
  async function act(site, me, key, what, { until = 0, upTo = 0 } = {}) {
    person(me); const to = await whoOf(me, key), c = !to.missing && (await index(me)).byKey.get(to.who.join('+')); if (!c || c.kind === 'between' || (c.kind === 'groups' && !c.first)) return null;
    const s = c.mark, top = upTo ? Math.min(upTo, c.top || 0) : c.top || 0, past = new Date(now() - 1000).toISOString(), says = { read: { ...(s.unread || s.read < top ? { read: String(Math.max(s.read, top)) } : {}), ...(c.woke ? { snoozed: past } : {}) }, unread: { read: '0', snoozed: past }, done: { done: String(top), read: String(Math.max(s.read, top)), snoozed: null },      // (what is unread waits, and what a snooze brought back: it stays pending once it was read, until it is done or answered. Done takes back that it was said to be pending, so it is done once more where it was done as far as that before)
      pending: { snoozed: past }, unsnooze: { snoozed: past }, snooze: { snoozed: new Date(until).toISOString() }, star: { starred: '1' }, unstar: { starred: '0' }, priority: { priority: '1' }, unpriority: { priority: '0' } }[what];
    if (!says) return null; if (((what === 'read' || what === 'done') && !top) || (upTo && Math.max(s.done, c.mine) >= top)) return false;
    if ((what === 'unstar' && !s.starred) || (what === 'unpriority' && !s.priority)) return false;      // (what does not change is not written)
    return !!Object.keys(says).length && await together(pool, run => marks.say(run, site, me, marks.placeOf(c), says)) > 0;
  }
  /** Whom these numbers are: Map(number → { handle, name, cover }) */
  const faces = async ids => new Map([...await api.messageEntities(ids)].map(([id, u]) => [N(id), face(u)]));
  /** What they began to write in a conversation and did not send, kept in it, or taken away where it is nothing. Gives whether it is kept: not in a chat of a few that nobody wrote in yet, which begins with no intent */
  async function begin(site, me, key, text) {
    person(me); const to = await whoOf(me, key); if (to.missing || !to.who.length) return false; const c = (await index(me)).byKey.get(to.who.join('+')) || { kind: to.who.length > 1 ? 'groups' : 'people', who: to.who, first: 0 };
    return c.kind !== 'between' && (c.kind !== 'groups' || !!c.first) && await together(pool, run => marks.say(run, site, me, marks.placeOf(c), { begun: text || null })) > 0;
  }
  return { index, dress, tags, faces, open, act, begin, whoOf, listed, viewOf, near };
};
