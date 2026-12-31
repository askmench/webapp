// https://mench.com/@12273 Intents
'use strict';
/* Who reads a reply: whoever may read the intent it answers, until its writer says otherwise.

   A reply is an intent of its own, and an intent that names no readers is public. So a reply to an intent kept to a space carries that
   intent's readers, written in it like any limit:

     the limits of the intent        each as it stands there: ;@Space, :@Group, :#Intent, with its value
     whom its work is given to     (+@ and _@, given.js) read the intent whatever its limits. The reply names them ;@, to read
                                   it: +@ would give them the reply as work, and _@ would make them its admins
     who wrote it                  named ;@ where the limits leave them out: a reply has to reach whom it answers. A person
                                   alone, since an AI model and a connection read nothing
     an intent for everybody but   ;@ would keep the reply to whom it names, so nobody is named in a reply to an intent that
     some, or from some time on    says only whom it is not for, or when (limits.js). Where its own limits leave its writer out,
                                   the reply is kept to the two who speak
     how far it goes in a space     an intent kept to a space reaches the spaces under it too, but for a task, a skill and what
                                   payroll writes (spaces.js). A reply to one of those is none of them, so it says it:
                                   @OnlyThisSpace, or @OnlyWhoRunsTheSpace. So does what is written in the group of a space, which who
                                   signed up on its site does not read: @OnlyItsPeople. Said even in a reply that names its readers itself

   A reply that says itself who reads it stands as it is written. One its writer makes public is public: the window asks
   first (apps/44403.page.window.js), and a program says so (`public: true`).

   How many people that is, is counted by the same rule (count), and said wherever a reply is written.

   An AI is told an intent by the same rule (everyone, tells): only what everybody who reads its answer may read.

   Three things read who a reply is for: the one door a member's intent is written through (server.js, /api/intents), so a reply from the site,
   from the API and from an agent all keep it; the window of a reply, which says who will read it before it is published; and
   the comments of a task (apps/3897375.js), which keep their task's readers.

   The same holds for what is written inside an intent (within; publish.js): the choices of a question, and the intent a #hashtag
   nobody had starts. Open to everyone, they would say the first words of the question in the hashtag of each choice. And a
   program that changes an intent sends its words whole: where they leave out who reads it, the intent stays with the readers it
   has (still), unless the program says it is public.

   What a program writes with a member's key waits for that member (held): where its words name nobody, a new intent and a reply
   are read by the member alone until they open it, and an intent that is open to everyone is not changed. It says public, or
   names the readers in the words, where the member told it to publish.

   What Mench is, in full: https://mench.com/about */
const mench = require('./interactions'); const { may } = require('./rights');
const given = require('./given');
const listOrder = require('./listorder');
const spaces = require('./spaces');

const { INCLUDES_ANY: NAMED, REPLY, WARNING, SINGLE, MULTI, NEXT } = require('./ids'), doing = require('./limits');
const ANSWERS = [REPLY, WARNING];                                // Reply and Community Notes: the links that make an intent an answer to another. Who reads one is what its limits say, as of any intent
const N = Number;
const said = v => (v ? ' ' + String(v).replace(/\s+/g, ' ').trim().slice(0, 400) : '');

/* The lines a reply starts with, from the links of the intent it answers.
     rows     [{ type, value, entity_in, handle, name, hashtag }]: its limits, and whom its work is given to
     limits   the types that limit who reads an intent
     mark     a type's id → the mark that writes it, as Mench has it
     me       { id, handle }: who writes the reply
     writer   { handle, name } of the intent, only where its limits leave them out
     apart    they do so whoever the reply names: it is kept to the two who speak
   Each { line, name, id: the entity it names, type: how }. Nothing for an intent with no limit. Where one of its limits cannot be written again (its mark is gone
   from Mench, or what it named is), the others alone could open the reply to more people than the intent: then it is kept
   to the two who speak. */
const whomIt = rows => rows.some(r => doing.lets().includes(N(r.type)));      // whether it says whom it is for
function linesOf(rows, { limits, mark, me, writer = null, apart = false }) {
  if (!rows.some(r => limits.includes(N(r.type)))) return [];
  const says = whomIt(rows), out = new Map(), read = mark(NAMED), put = (line, name, id, type = NAMED) => { if (!out.has(line.toLowerCase())) out.set(line.toLowerCase(), { line, name, id: N(id) || 0, type: N(type) }); };
  let whole = !apart && !!read && read.endsWith('@');
  for (const r of rows) {
    const work = !limits.includes(N(r.type)), m = work ? read : mark(N(r.type)), to = r.handle || r.hashtag;
    if (work && (!says || N(r.entity_in) === N(me.id))) continue;      // whoever writes the reply reads it as its writer
    if (m && to && m.endsWith(r.handle ? '@' : '#')) put(m + to + said(work ? '' : r.value), r.handle ? r.name || r.handle : '#' + r.hashtag, r.entity_in, work ? NAMED : r.type);
    else if (!work) whole = false;
  }
  if (!whole) { out.clear(); put((read || ';@') + me.handle, me.name || me.handle, me.id); }
  if (writer) put((read || ';@') + writer.handle, writer.name || writer.handle, writer.id);
  return [...out.values()];
}

const markOf = t => id => { const x = t.byId.get(N(id)); return x && x.prefix !== null && x.prefix !== undefined ? x.prefix + x.sign : ''; };      // the mark a type of link is written with
const MAY = require('./numbers')({ asked: 'ReadersAskedOneByOne' });
module.exports = ({ q, pub, LIMITS, OPEN, GRANTED, KEPT_OUT = () => 'false', realPeople, openers, opens = async me => may(me, 'MayOpenLimitedIntents') }) => {
  /** The lines a reply of this member's to this intent starts with. @param intent { id, creator } an intent they may read */
  async function of(intent, me, run = q) {
    const mark = markOf(await pub.types(run));
    const rows = await mench.links(run, { with: { 'u?': 'entity_in', 'p?': 'intent_out' }, intent_in: intent.id, entity_type: [...LIMITS, ...given.TYPES()], entity_out: mench.NONE, if: 'num_nonnulls(l.entity_in, l.intent_out) = 1' }, 'l.entity_type AS type, l.value, l.entity_in, u.handle, u.name, p.hashtag', listOrder.LEADS('l'));
    if (!rows.some(r => LIMITS.includes(N(r.type)))) return [];
    let writer = null, apart = false;
    if (N(intent.creator) !== N(me.id)) {
      const [w] = await mench.intents(run, { with: { u: 'entity_creator' }, id: intent.id }, `u.id, u.handle, u.name, ${GRANTED('p', N(intent.creator))} AS reads, ${KEPT_OUT('p', N(intent.creator))} AS out`);
      if (w && !w.reads && (await realPeople([N(w.id)])).human.has(N(w.id))) { writer = w; apart = w.out === true; }
    }
    const stop = await spaces.stops(run, intent.id);
    return [...linesOf(rows, { limits: LIMITS, mark, me, writer, apart }), ...(stop ? [{ line: stop, name: '', stop: true }] : [])];
  }
  const LINE = r => ({ type: r.as.id, value: r.value, entity_in: r.sign === '@' ? r.node.id : null, handle: r.sign === '@' ? r.node.handle : null, name: r.node.name, hashtag: r.sign === '#' ? r.node.hashtag : null });
  /** The lines of an intent that is written inside another, from what the words of that other reference (publish.js, parse): the
      limits it has, whom its work is given to, and how far it goes. `author` wrote the other intent, where that is not `me`. */
  async function within(refs, me, author, run) {
    const rows = refs.filter(r => r.as && !r.creates && r.node).map(LINE), t = await pub.types(run), kept = rows.filter(r => LIMITS.includes(N(r.type)) || given.TYPES().includes(N(r.type)));
    const [writer] = N(author) !== N(me.id) ? await mench.entities(run, { id: author }, 'handle, name') : [], says = whomIt(kept);
    const lines = linesOf(kept, { limits: LIMITS, mark: markOf(t), me, writer: (says && writer) || null }).map(x => x.line), stop = lines.length ? spaces.stopOf(rows) : '';
    const runs = markOf(t)(given.RUNS); if (lines.length && writer && !says && runs.endsWith('@')) lines.push(runs + writer.handle);      // (;@ would keep it to them: they run it, as they do the intent it is in)
    return stop ? [...lines, stop] : lines;
  }
  /** The limits an intent has and this text leaves out: what a program that changes it did not say, what the window that changes it is given with its words (api.source), and that the intent goes no
      further than its space, where it says so itself. Nothing where the text says who may read it. Where it only says who must not, who may stays as it was. A reader who was deleted
      since is said by their number, so what was closed to them stays closed (publish.js). */
  async function still(id, text, run = q) {
    const parsed = await pub.parse(run, String(text || '')), some = pub.isLimited(parsed), lets = doing.of({ by: 'entity', out: false }); if (some && parsed.refs.some(r => r.as && r.node && lets.includes(N(r.as.id)))) return [];
    const limit = r => (some ? lets : LIMITS).includes(N(r.type)), { ids } = spaces.held(), gone = r => (parsed.gone || []).some(g => N(g.as.id) === N(r.type) && g.id === N(g.sign === '@' ? r.entity_in : r.intent_out)), says = r => (parsed.refs || []).some(x => x.node && N(x.node.id) === N(r.entity_in));
    const t = await pub.types(run), rows = await mench.links(run, { with: { 'u?': 'entity_in', 'p?': 'intent_out' }, intent_in: id, entity_out: mench.NONE, if: '(l.entity_type = ANY(:limits::bigint[]) OR l.entity_in = ANY(:x::bigint[])) AND num_nonnulls(l.entity_in, l.intent_out) = 1', given: { limits: LIMITS, x: [ids.onlythisteam, ids.onlywhorunstheteam, ids.onlyitspeople].map(N).filter(Boolean) } }, 'l.entity_type AS type, l.value, l.entity_in, l.intent_out, u.handle, p.hashtag', listOrder.LEADS('l'));
    return !rows.some(limit) ? [] : rows.filter(r => !gone(r) && (limit(r) || !says(r))).map(r => markOf(t)(N(r.type)) + (r.handle || r.hashtag || r.entity_in || r.intent_out) + said(r.value));
  }
  /** The intents a deletion opened: their words name a reader who is gone, and the link that kept them closed was taken back with that reader. A deletion leaves such a link standing
      (apps/31912.js), so there is none since. Every limit ever written is looked through, so it is asked once a night (apps/7880109.js). Their hashtags, the newest first */
  const opened = async (run = q) => (await mench.interactions(run, { with: { p: 'intent_in' }, entity_type: LIMITS, if: `((c.entity_in IS NOT NULL AND c.entity_out IS NULL AND NOT EXISTS (SELECT 1 FROM mench.active_entities u WHERE u.id = c.entity_in) AND p.body ~ ('@' || c.entity_in || '(?![0-9])')) OR (c.intent_out IS NOT NULL AND NOT EXISTS (SELECT 1 FROM mench.active_intents o WHERE o.id = c.intent_out) AND p.body ~ ('#' || c.intent_out || '(?![0-9])'))) AND ${OPEN.replace('$L', ':limits')}`, given: { limits: LIMITS } }, 'DISTINCT p.id, p.hashtag', 'p.id DESC', 500)).map(r => r.hashtag);
  /** What this text of a member's still has to say of who reads it, as it is published: nothing where it says whom it is for
      (but that it goes no further than its space, where the intent it answers does not), where it answers no intent, and where
      the intents it answers are open. An intent they may not open tells them nothing here. */
  async function due(text, me, run = q) {
    const parsed = await pub.parse(run, String(text || '')), says = parsed.refs.some(r => r.as && r.node && doing.lets().includes(N(r.as.id))), p = spaces.held(), at = r => (r.sign === '@' && r.node ? N(r.node.id) : 0);      // (one that only says who must not read it is kept to the readers of the intent besides)
    if (says && !(parsed.refs.some(r => r.as && LIMITS.includes(N(r.as.id)) && p.byId.has(at(r))) && !spaces.farOf(parsed.refs.map(at)))) return [];
    const to = [...new Set(parsed.refs.filter(r => r.sign === '#' && !r.creates && r.node && r.as && ANSWERS.includes(N(r.as.id))).map(r => N(r.node.id)))].slice(0, 20);
    if (!to.length) return [];
    const closed = await run(`SELECT p.id, p.entity_creator AS creator FROM mench.active_intents p WHERE p.id = ANY($1::bigint[]) AND NOT ${OPEN.replace('$L', '$2')} AND (p.entity_creator = $3 OR $4 OR ${GRANTED('p', '$3', me.id)}) ORDER BY p.id`, [to, LIMITS, me.id, await opens(me)]);
    const out = new Map();
    for (const c of closed) for (const x of await of(c, me, run)) if ((x.stop || !says) && !out.has(x.line.toLowerCase())) out.set(x.line.toLowerCase(), x);
    return [...out.values()];
  }
  /** What a program writes with a member's key (the API, the connector, agent to agent) waits for that member: a new intent and a
      reply whose words name nobody who reads them are read by the member alone, until they open them. Words that do name readers
      stand as a member's would (due). A change keeps the readers an intent has (still), and one that is open to everyone is not
      taken: its new words would be out at once. An intent the program says is public is not asked about here. `edit`: the id of the
      intent being changed. The lines to add, or null where the change is not taken. */
  async function held(text, me, edit, run = q) {
    if (pub.isLimited(await pub.parse(run, String(text || '')))) return edit ? [] : due(text, me, run);
    if (edit) { const lines = await still(edit, text, run); return lines.length ? lines.map(line => ({ line, stop: true })) : null; }
    return [{ line: (markOf(await pub.types(run))(NAMED) || ';@') + me.handle, name: me.name || me.handle, id: N(me.id), type: NAMED }];
  }
  /** The same, for the window of a reply to the intent of this hashtag: the lines, and whom they name. Empty for an open intent,
      for a visitor, and for an intent that is not open to them. */
  async function to(tag, me) {
    const [p] = me ? await q(`SELECT p.id, p.entity_creator AS creator FROM mench.active_intents p WHERE lower(p.hashtag) = lower($1) AND (p.entity_creator = $2 OR $3 OR ${OPEN.replace('$L', '$4')} OR ${GRANTED('p', '$2', me.id)})`, [String(tag || '').replace(/^#/, ''), me.id, await opens(me), LIMITS]) : [];
    const all = p ? await of(p, me) : [], kept = all.filter(x => !x.stop), stop = all.find(x => x.stop);
    return { ok: true, id: p ? N(p.id) : 0, lines: kept.map(x => x.line), names: kept.map(x => x.name), n: await count(all, me) || undefined, stop: stop ? stop.line : undefined };      // (stop: what is added as it is published, where it goes no further than its space; the window counts by it)
  }
  /** How many people can open a reply of this member's that starts with these lines (`of`): everybody they let in, its writer, and whoever
      may open any intent (`openers`: an administrator of the whole site, or who was given that action) (as New counts them: apps/5734145.js, reached). 0 where no number is said: the
      lines name people alone, each by name already, or let in whoever did something, who are no list. */
  async function count(lines, me, run = q) {
    const kept = lines.filter(x => !x.stop), end = lines.find(x => x.stop); if (!kept.length || kept.some(x => !x.id || x.type !== NAMED)) return 0;
    const { human } = await realPeople(kept.map(x => x.id)); if (kept.every(x => human.has(x.id))) return 0;
    return (await everyone({ by: me.id, limits: kept.map(x => WHOLE + x.id + ':').join(' '), stop: end ? spaces.farAt(end.line) : 0, also: await openers() }, run)).who.length;
  }
  /* What an AI may be told. Its answer may repeat what it was told, and is read by everybody who may read the intent it answers.
     So an intent is told where all of them may read it, and nowhere else. This is the only place that says so: every part of what
     an AI is told (the conversation, the intents an intent leads to, context, what is known of an entity) asks here. */
  const WHOLE = `${NAMED}:`;                    // more readers than this are not asked one by one
  /** The limits each of these intents has, as one text to compare: '' for an intent anybody may read. */
  async function limitsOf(ids, run = q) {
    const out = new Map(ids.map(id => [N(id), []]));
    if (ids.length) for (const r of await mench.links(run, { intent_in: ids.map(N), entity_type: LIMITS, entity_out: mench.NONE }, 'intent_in, entity_type AS type, entity_in, intent_out')) out.get(N(r.intent_in)).push(r.type + ':' + (r.entity_in || '') + ':' + (r.intent_out || ''));
    return new Map([...out].map(([id, list]) => [id, [...new Set(list)].sort().join(' ')]));
  }
  // how far each of these intents goes in the space it is kept to (spaces.js, farOf); none for one that speaks to everybody its space does
  async function noFurther(ids, run = q) {
    const { kept, own, folk } = spaces.held(), list = [...kept, ...own, ...folk], out = new Map(); if (!ids.length || !list.length) return out;
    for (const r of await mench.links(run, { intent_in: ids.map(N), entity_in: list, entity_out: mench.NONE, intent_out: mench.NONE }, 'intent_in, entity_in')) out.set(N(r.intent_in), Math.max(out.get(N(r.intent_in)) || 0, spaces.farOf([r.entity_in])));
    return out;
  }
  /** Everybody who reads an answer. `ask`: { id }, the intent that asks; { by, limits, work, about }, one still being written (its
      writer, its limits as limitsOf says them, whom its work is given to, and the entities it references, or `stop`, how far it goes); or
      { only: [members] }. `also`: who else reads it, whoever's key pays for it. Gives { open: true } where anybody may read it,
      else { who: [members], limits, stop, far: too many, as all members but some are }.
      Somebody more than those who may read it does no harm: less is told. So is whoever has not viewed yet what comes first, and will read it once they have. */
  async function everyone(ask, run = q) {
    const also = (ask.also || []).map(N);
    if (ask.only) return { who: [...new Set([...ask.only.map(N), ...also])].filter(Boolean), limits: '', stop: 0, far: false };
    await spaces.now();
    let { by = 0, limits = '', work = [], runs = [] } = ask, stop = ask.stop || spaces.farOf(ask.about || []);
    if (ask.id) {
      const names = t => `ARRAY(SELECT l.entity_in FROM mench.active_links l WHERE l.intent_in = p.id AND l.entity_type = ${t} AND l.entity_in IS NOT NULL AND l.entity_out IS NULL AND l.intent_out IS NULL)`;
      const [p] = await mench.intents(run, { id: ask.id }, `p.entity_creator AS creator, ${names(given.RUNS)} AS runs, ${names(given.WORK)} AS work`);
      by = p ? N(p.creator) : 0; work = p ? p.work : []; runs = p ? p.runs : []; limits = (await limitsOf([ask.id], run)).get(N(ask.id)) || ''; stop = (limits && (await noFurther([ask.id], run)).get(N(ask.id))) || 0;
    }
    if (!limits) return { open: true };
    // whom it leaves out reads it in no way, but for whoever runs it (server.js, LEFT_OUT): who is one of those it excludes, or all of those it excludes together
    const each = limits.split(' ').map(x => x.split(':').map(N)).filter(x => x[1]), whoIn = how => Promise.all(doing.of({ by: 'entity', out: true, all: how }).map(t => Promise.all(each.filter(x => x[0] === t).map(x => spaces.standsFor(x[1]))))), any = (await whoIn(false)).flat(), all = (await whoIn(true)).filter(l => l.length), left = w => any.some(s => s.has(w)) || all.some(l => l.every(s => s.has(w)));
    const named = [...new Set(each.filter(x => !doing.of({ by: 'entity', out: true }).includes(x[0])).map(x => x[1]))], held = spaces.held().byId, groups = named.filter(id => !held.has(id));
    const under = groups.length ? await mench.links(run, { entity_in: groups, entity_type: spaces.IN, entity_out: mench.SOME, alone: true, if: spaces.IS_IN('l') }, 'DISTINCT l.entity_out AS id', '', 2000) : [];
    const kept = named.filter(id => held.has(id)); let people = [...(await spaces.readers(kept, { only: stop > 1, folk: stop === 1 })).keys()];
    if (stop === 3) { const run = kept.map(id => spaces.runners(spaces.held(), id)); people = people.filter(w => run.some(r => r.has(w))); }
    const may = [...new Set([...[...groups, ...work.map(N), ...under.map(r => N(r.id)), ...people].filter(w => !left(w)), ...runs.map(N)])], { human } = await realPeople([...may, N(by)]);
    // whoever wrote the intent that asks is one of them where they are a person: an AI model reads nothing, so what is told for a check of its answer is what the member it answered may read
    const who = [...new Set([...(ask.id && !human.has(N(by)) ? [] : [N(by)]), ...also, ...may.filter(id => human.has(id))])].filter(Boolean);
    return { who, limits, stop, far: !each.some(x => doing.lets().includes(x[0])) || who.length > MAY.asked, beyond: who.filter(w => [by, ...also, ...work, ...runs].map(N).includes(w)) };      // (beyond: who reads it by name, whatever its limits say of a group)
  }
  /** Which of these intents all of them may read: a Set of ids. `them.spaces`, for an app outside Mench that a member connected
      (apps/7694841.js): of the intents that are not open, only those kept to these spaces or to spaces under them, and none that is
      for who runs a space alone. */
  async function tells(them, ids, run = q) {
    const may = await readBy(them, ids, run); if (!them.spaces || !may.size) return may;
    const held = spaces.held(), ok = new Set(them.spaces.map(N).flatMap(id => [id, ...spaces.under(held, id)])), lim = await limitsOf([...may], run), shut = await noFurther([...may], run);
    return new Set([...may].filter(id => { const l = lim.get(id); return !l || (shut.get(id) !== 3 && l.split(' ').every(x => x.startsWith(WHOLE) && ok.has(N(x.split(':')[1])))); }));
  }
  async function readBy(them, ids, run) {
    const want = [...new Set(ids.map(N).filter(Boolean))]; if (!want.length) return new Set();
    const may = new Set((await run(`SELECT p.id FROM mench.active_intents p WHERE p.id = ANY($1::bigint[]) AND ${OPEN.replace('$L', '$2')}`, [want, LIMITS])).map(r => N(r.id))); let rest = want.filter(id => !may.has(id));
    if (them.open || !rest.length || !(them.who || []).length) return may;
    // reader after reader, each with one question (whom a reader stands with is worked out once for a question: spaces.js), until no intent is left
    const each = async who => { for (const w of who) { if (!rest.length) break; await spaces.ready(w); rest = (await mench.intents(run, { id: rest, if: `(p.entity_creator = :w OR ${GRANTED('p', ':w', w)})`, given: { w } }, 'p.id')).map(r => N(r.id)); } for (const id of rest) may.add(id); return may; };
    if (!them.far) return each(them.who);
    // too many to ask one by one: the intents with the same limits, and those kept to a space above the one this intent is kept to, but none that goes no further than its space. Of those, the ones that each of
    // them reads who reads this one by name and may be in no group it is kept to: its writer, who runs it, who does its work, who pays
    const lim = await limitsOf(rest, run), shut = await noFurther(rest, run), [one, more] = them.limits.split(' '), space = !more && one.startsWith(WHOLE) ? spaces.held().byId.get(N(one.split(':')[1])) : null;
    const up = !space || space.site ? [] : spaces.above(spaces.held(), space.id).map(id => WHOLE + id + ':');      // (whoever signed up on a site reads the intents of its space, and none of the spaces above it)
    rest = rest.filter(id => (lim.get(id) === them.limits ? (shut.get(id) || 0) <= them.stop : (shut.get(id) || 0) < 2 && up.includes(lim.get(id))));
    return each(them.beyond || []);
  }
  return { of, due, held, to, count, within, still, opened, limitsOf, everyone, tells };
};
/* In SQL, whether the intent `p` is a choice of a question its own writer asked: a part of that intent, and no message of a chat
   and nothing to tell those it names of, whoever may read it. */
module.exports.CHOICE = p => `EXISTS (SELECT 1 FROM mench.active_links cn JOIN mench.active_links ck ON ck.intent_in = cn.intent_in AND ck.entity_in IN (${SINGLE}, ${MULTI}) AND ck.entity_out IS NULL AND ck.intent_out IS NULL JOIN mench.active_intents cq ON cq.id = cn.intent_in AND cq.entity_creator = ${p}.entity_creator
  WHERE cn.intent_out = ${p}.id AND cn.entity_type = ${NEXT} AND cn.entity_in IS NULL AND cn.entity_out IS NULL)`;
module.exports.linesOf = linesOf;
module.exports.ANSWERS = ANSWERS;
