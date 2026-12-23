'use strict';
/* Who reads a reply: whoever may read the note it answers, until its writer says otherwise.

   A reply is a note of its own, and a note that names no readers is public. So a reply to a note kept to a space carries that
   note's readers, written in it like any limit:

     the limits of the note        each as it stands there: ;@Space, :@Group, :#Note, with its value
     whom its work is given to     (=@ and _@, given.js) read the note whatever its limits. The reply names them ;@, to read
                                   it: =@ would give them the reply as work, and _@ would make them its admins
     who wrote it                  named ;@ where the limits leave them out: a reply has to reach whom it answers. A person
                                   alone, since an AI model and a connection read nothing
     how far it goes in a space     a note kept to a space reaches the spaces under it too, but for a task, a skill and what
                                   payroll writes (spaces.js). A reply to one of those is none of them, so it says it:
                                   @OnlyThisSpace, or @OnlyWhoRunsTheSpace. Said even in a reply that names its readers itself

   A reply that says itself who reads it stands as it is written. One its writer makes public is public: the window asks
   first (page/composer.js), and a program says so (`public: true`).

   An AI is told a note by the same rule (everyone, tells): only what everybody who reads its answer may read.

   Three things read who a reply is for: the one door a member's note is written through (server.js, /api/posts), so a reply from the site,
   from the API and from an agent all keep it; the window of a reply, which says who will read it before it is published; and
   the comments of a task (apps/3897375.js), which keep their task's readers.

   The same holds for what is written inside a note (within; publish.js): the choices of a question, and the note a #hashtag
   nobody had starts. Open to everyone, they would say the first words of the question in the hashtag of each choice. And a
   program that changes a note sends its words whole: where they leave out who reads it, the note stays with the readers it
   has (still), unless the program says it is public.

   What Mench is, in full: https://mench.com/about */
const given = require('./given');
const ledgerOrder = require('./ledgerorder');
const spaces = require('./spaces');

const NAMED = 27984;                                           // Includes Any (;@): who a note names this way may read it
const ANSWERS = [31834, 42337, 1734047];                       // Public Reply, Community Notes, Private Reply: the links that make a note an answer to another
const N = Number;
const said = v => (v ? ' ' + String(v).replace(/\s+/g, ' ').trim().slice(0, 400) : '');

/* The lines a reply starts with, from the links of the note it answers.
     rows     [{ type, value, user_in, handle, name, hashtag }]: its limits, and whom its work is given to
     limits   the types that limit who reads a note
     mark     a type's id → the mark that writes it, as the ledger has it
     me       { id, handle }: who writes the reply
     writer   { handle, name } of the note, only where its limits leave them out
   Each { line, name }. Nothing for a note with no limit. Where one of its limits cannot be written again (its mark is gone
   from the ledger, or what it named is), the others alone could open the reply to more people than the note: then it is kept
   to the two who speak. */
function linesOf(rows, { limits, mark, me, writer = null }) {
  if (!rows.some(r => limits.includes(N(r.type)))) return [];
  const out = new Map(), read = mark(NAMED), put = (line, name) => { if (!out.has(line.toLowerCase())) out.set(line.toLowerCase(), { line, name }); };
  let whole = !!read && read.endsWith('@');
  for (const r of rows) {
    const work = !limits.includes(N(r.type)), m = work ? read : mark(N(r.type)), to = r.handle || r.hashtag;
    if (work && N(r.user_in) === N(me.id)) continue;           // whoever writes the reply reads it as its writer
    if (m && to && m.endsWith(r.handle ? '@' : '#')) put(m + to + said(work ? '' : r.value), r.handle ? r.name || r.handle : '#' + r.hashtag);
    else if (!work) whole = false;
  }
  if (!whole) { out.clear(); put((read || ';@') + me.handle, me.name || me.handle); }
  if (writer) put((read || ';@') + writer.handle, writer.name || writer.handle);
  return [...out.values()];
}

const markOf = t => id => { const x = t.byId.get(N(id)); return x && x.prefix !== null && x.prefix !== undefined ? x.prefix + x.sign : ''; };      // the mark a type of link is written with
module.exports = ({ q, pub, LIMITS, OPEN, GRANTED, realPeople, isAdmin = me => !!(me && me.admin) }) => {
  /** The lines a reply of this member's to this note starts with. @param post { id, creator } a note they may read */
  async function of(post, me, run = q) {
    const mark = markOf(await pub.types(run));
    const rows = await run(`SELECT l.type, l.value, l.user_in, u.handle, u.name, b.hashtag FROM mench.links l LEFT JOIN mench.users u ON u.id = l.user_in LEFT JOIN mench.posts b ON b.id = l.post_out
      WHERE l.post_in = $1 AND l.type = ANY($2::bigint[]) AND l.user_out IS NULL AND num_nonnulls(l.user_in, l.post_out) = 1 ORDER BY ${ledgerOrder.LEADS('l')}`, [post.id, [...LIMITS, ...given.TYPES()]]);
    if (!rows.some(r => LIMITS.includes(N(r.type)))) return [];
    let writer = null;
    if (N(post.creator) !== N(me.id)) {
      const [w] = await run(`SELECT u.id, u.handle, u.name, ${GRANTED('p', N(post.creator))} AS reads FROM mench.posts p JOIN mench.users u ON u.id = p.creator WHERE p.id = $1`, [post.id]);
      if (w && !w.reads && (await realPeople([N(w.id)])).human.has(N(w.id))) writer = w;
    }
    const stop = await spaces.stops(run, post.id);
    return [...linesOf(rows, { limits: LIMITS, mark, me, writer }), ...(stop ? [{ line: stop, name: '', stop: true }] : [])];
  }
  const LINE = r => ({ type: r.as.id, value: r.value, user_in: r.sign === '@' ? r.node.id : null, handle: r.sign === '@' ? r.node.handle : null, name: r.node.name, hashtag: r.sign === '#' ? r.node.hashtag : null });
  /** The lines of a note that is written inside another, from what the words of that other reference (publish.js, parse): the
      limits it has, whom its work is given to, and how far it goes. `author` wrote the other note, where that is not `me`. */
  async function within(refs, me, author, run) {
    const rows = refs.filter(r => r.as && !r.creates && r.node).map(LINE), t = await pub.types(run), kept = rows.filter(r => LIMITS.includes(N(r.type)) || given.TYPES().includes(N(r.type)));
    const [writer] = N(author) !== N(me.id) ? await run(`SELECT handle, name FROM mench.users WHERE id = $1`, [author]) : [];
    const lines = linesOf(kept, { limits: LIMITS, mark: markOf(t), me, writer: writer || null }).map(x => x.line), stop = lines.length ? spaces.stopOf(rows) : '';
    return stop ? [...lines, stop] : lines;
  }
  /** The limits a note has and this text leaves out: what a program that changes it did not say, and that the note goes no
      further than its space, where it says so itself. Nothing where the text names a reader of its own. */
  async function still(id, text, run = q) {
    const parsed = await pub.parse(run, String(text || '')); if (pub.isLimited(parsed)) return [];
    const limit = r => LIMITS.includes(N(r.type)), { ids } = spaces.held(), says = r => (parsed.refs || []).some(x => x.node && N(x.node.id) === N(r.user_in));
    const t = await pub.types(run), rows = await run(`SELECT l.type, l.value, l.user_in, u.handle, b.hashtag FROM mench.links l LEFT JOIN mench.users u ON u.id = l.user_in LEFT JOIN mench.posts b ON b.id = l.post_out
      WHERE l.post_in = $1 AND (l.type = ANY($2::bigint[]) OR l.user_in = ANY($3::bigint[])) AND l.user_out IS NULL AND num_nonnulls(l.user_in, l.post_out) = 1 ORDER BY ${ledgerOrder.LEADS('l')}`, [id, LIMITS, [ids.onlythisteam, ids.onlywhorunstheteam].map(N).filter(Boolean)]);
    return !rows.some(limit) ? [] : rows.filter(r => limit(r) || !says(r)).map(r => markOf(t)(N(r.type)) + (r.handle || r.hashtag) + said(r.value));
  }
  /** What this text of a member's still has to say of who reads it, as it is published: nothing where it names its readers
      (but that it goes no further than its space, where the note it answers does not), where it answers no note, and where
      the notes it answers are open. A note they may not open tells them nothing here. */
  async function due(text, me, run = q) {
    const parsed = await pub.parse(run, String(text || '')), says = pub.isLimited(parsed), p = spaces.held(), at = r => (r.sign === '@' && r.node ? N(r.node.id) : 0);
    if (says && !(p.kept.length + p.own.length && parsed.refs.some(r => r.as && LIMITS.includes(N(r.as.id)) && p.byId.has(at(r))) && !parsed.refs.some(r => [...p.kept, ...p.own].includes(at(r))))) return [];
    const to = [...new Set(parsed.refs.filter(r => r.sign === '#' && !r.creates && r.node && r.as && ANSWERS.includes(N(r.as.id))).map(r => N(r.node.id)))].slice(0, 20);
    if (!to.length) return [];
    const closed = await run(`SELECT p.id, p.creator FROM mench.posts p WHERE p.id = ANY($1::bigint[]) AND NOT ${OPEN.replace('$L', '$2')} AND (p.creator = $3 OR $4 OR ${GRANTED('p', '$3')}) ORDER BY p.id`, [to, LIMITS, me.id, isAdmin(me)]);
    const out = new Map();
    for (const c of closed) for (const x of await of(c, me, run)) if ((x.stop || !says) && !out.has(x.line.toLowerCase())) out.set(x.line.toLowerCase(), x);
    return [...out.values()];
  }
  /** The same, for the window of a reply to the note of this hashtag: the lines, and whom they name. Empty for an open note,
      for a visitor, and for a note that is not open to them. */
  async function to(tag, me) {
    const [p] = me ? await q(`SELECT p.id, p.creator FROM mench.posts p WHERE lower(p.hashtag) = lower($1) AND (p.creator = $2 OR $3 OR ${OPEN.replace('$L', '$4')} OR ${GRANTED('p', '$2')})`, [String(tag || '').replace(/^#/, ''), me.id, isAdmin(me), LIMITS]) : [];
    const all = p ? await of(p, me) : [], kept = all.filter(x => !x.stop), stop = all.find(x => x.stop);
    return { ok: true, id: p ? N(p.id) : 0, lines: kept.map(x => x.line), names: kept.map(x => x.name), stop: stop ? stop.line : undefined };      // (stop: what is added as it is published, where it goes no further than its space; the window counts by it)
  }
  /* What an AI may be told. Its answer may repeat what it was told, and is read by everybody who may read the note it answers.
     So a note is told where all of them may read it, and nowhere else. This is the only place that says so: every part of what
     an AI is told (the conversation, the notes a note leads to, context, what is known of a source) asks here. */
  const ASKED_MOST = 60, WHOLE = '27984:';                    // more readers than this are not asked one by one
  /** The limits each of these notes has, as one text to compare: '' for a note anybody may read. */
  async function limitsOf(ids, run = q) {
    const out = new Map(ids.map(id => [N(id), []]));
    if (ids.length) for (const r of await run(`SELECT post_in, type, user_in, post_out FROM mench.links WHERE post_in = ANY($1::bigint[]) AND type = ANY($2) AND user_out IS NULL`, [ids.map(N), LIMITS])) out.get(N(r.post_in)).push(r.type + ':' + (r.user_in || '') + ':' + (r.post_out || ''));
    return new Map([...out].map(([id, list]) => [id, [...new Set(list)].sort().join(' ')]));
  }
  // how far each of these notes goes in the space it is kept to (spaces.js): 1 no further than the space (a task, a skill), 2 to who runs it alone (payroll); none for a note that speaks to the spaces under it too
  const stopOf = about => { const { kept, own } = spaces.held(); return about.some(id => own.includes(N(id))) ? 2 : about.some(id => kept.includes(N(id))) ? 1 : 0; };
  async function noFurther(ids, run = q) {
    const { kept, own } = spaces.held(), out = new Map(); if (!ids.length || !(kept.length + own.length)) return out;
    for (const r of await run(`SELECT post_in, user_in FROM mench.links WHERE post_in = ANY($1::bigint[]) AND user_in = ANY($2::bigint[]) AND user_out IS NULL AND post_out IS NULL`, [ids.map(N), [...kept, ...own]])) out.set(N(r.post_in), Math.max(out.get(N(r.post_in)) || 0, stopOf([r.user_in])));
    return out;
  }
  /** Everybody who reads an answer. `ask`: { id }, the note that asks; { by, limits, work, about }, one still being written (its
      writer, its limits as limitsOf says them, whom its work is given to, and the sources it references); or
      { only: [members] }. `also`: who else reads it, whoever's key pays for it. Gives { open: true } where anybody may read it,
      else { who: [members], limits, stop, far: too many }.
      Somebody more than those who may read it does no harm: less is told. */
  async function everyone(ask, run = q) {
    const also = (ask.also || []).map(N);
    if (ask.only) return { who: [...new Set([...ask.only.map(N), ...also])].filter(Boolean), limits: '', stop: 0, far: false };
    await spaces.now();
    let { by = 0, limits = '', work = [] } = ask, stop = stopOf(ask.about || []);
    if (ask.id) {
      const [p] = await run(`SELECT p.creator, ARRAY(SELECT l.user_in FROM mench.links l WHERE l.post_in = p.id AND l.type = ANY($2::bigint[]) AND l.user_in IS NOT NULL AND l.user_out IS NULL AND l.post_out IS NULL) AS work FROM mench.posts p WHERE p.id = $1`, [ask.id, given.TYPES()]);
      by = p ? N(p.creator) : 0; work = p ? p.work : []; limits = (await limitsOf([ask.id], run)).get(N(ask.id)) || ''; stop = (limits && (await noFurther([ask.id], run)).get(N(ask.id))) || 0;
    }
    if (!limits) return { open: true };
    const named = [...new Set(limits.split(' ').map(x => N(x.split(':')[1])).filter(Boolean))], held = spaces.held().byId, groups = named.filter(id => !held.has(id));
    const under = groups.length ? await run(`SELECT DISTINCT user_out AS id FROM mench.links WHERE user_in = ANY($1::bigint[]) AND type = $2 AND user_out IS NOT NULL AND post_in IS NULL AND post_out IS NULL LIMIT 2000`, [groups, spaces.IN]) : [];
    const kept = named.filter(id => held.has(id)); let people = [...(await spaces.readers(kept, { only: !!stop })).keys()];
    if (stop === 2) { const run = kept.map(id => spaces.runners(spaces.held(), id)); people = people.filter(w => run.some(r => r.has(w))); }
    const may = [...new Set([...groups, ...work.map(N), ...under.map(r => N(r.id)), ...people])], { human } = await realPeople(may);
    const who = [...new Set([N(by), ...also, ...may.filter(id => human.has(id))])].filter(Boolean);
    return { who, limits, stop, far: who.length > ASKED_MOST };
  }
  /** Which of these notes all of them may read: a Set of ids. `them.spaces`, for an app outside Mench that a member connected
      (apps/7694841.js): of the notes that are not open, only those kept to these spaces or to spaces under them, and none that is
      for who runs a space alone. */
  async function tells(them, ids, run = q) {
    const may = await readBy(them, ids, run); if (!them.spaces || !may.size) return may;
    const held = spaces.held(), ok = new Set(them.spaces.map(N).flatMap(id => [id, ...spaces.under(held, id)])), lim = await limitsOf([...may], run), shut = await noFurther([...may], run);
    return new Set([...may].filter(id => { const l = lim.get(id); return !l || (shut.get(id) !== 2 && l.split(' ').every(x => x.startsWith(WHOLE) && ok.has(N(x.split(':')[1])))); }));
  }
  async function readBy(them, ids, run) {
    const want = [...new Set(ids.map(N).filter(Boolean))]; if (!want.length) return new Set();
    const may = new Set((await run(`SELECT p.id FROM mench.posts p WHERE p.id = ANY($1::bigint[]) AND ${OPEN.replace('$L', '$2')}`, [want, LIMITS])).map(r => N(r.id))); let rest = want.filter(id => !may.has(id));
    if (them.open || !rest.length || !(them.who || []).length) return may;
    if (!them.far) {                                          // reader after reader, each with one question (whom a reader stands with is worked out once for a question: spaces.js), until no note is left
      for (const w of them.who) { if (!rest.length) break; rest = (await run(`SELECT p.id FROM mench.posts p WHERE p.id = ANY($1::bigint[]) AND (p.creator = $2 OR ${GRANTED('p', '$2')})`, [rest, w])).map(r => N(r.id)); }
      for (const id of rest) may.add(id);
      return may;
    }
    // too many to ask one by one: the notes with the same limits, and those kept to a space above the one this note is kept to, but none that goes no further than its space
    const lim = await limitsOf(rest, run), shut = await noFurther(rest, run), [one, more] = them.limits.split(' '), space = !more && one.startsWith(WHOLE) ? spaces.held().byId.get(N(one.split(':')[1])) : null;
    const up = !space || space.site ? [] : spaces.above(spaces.held(), space.id).map(id => WHOLE + id + ':');      // (whoever signed up on a site reads the notes of its space, and none of the spaces above it)
    for (const id of rest) if (lim.get(id) === them.limits ? (shut.get(id) || 0) <= them.stop : !shut.has(id) && up.includes(lim.get(id))) may.add(id);
    return may;
  }
  return { of, due, to, within, still, limitsOf, everyone, tells };
};
/* In SQL, whether the note `p` is a choice of a question its own writer asked: a part of that note, and no message of a chat
   and nothing to tell those it names of, whoever may read it. */
module.exports.CHOICE = p => `EXISTS (SELECT 1 FROM mench.links cn JOIN mench.links ck ON ck.post_in = cn.post_in AND ck.user_in IN (6684, 7231) AND ck.user_out IS NULL AND ck.post_out IS NULL JOIN mench.posts cq ON cq.id = cn.post_in AND cq.creator = ${p}.creator
  WHERE cn.post_out = ${p}.id AND cn.type = 4228 AND cn.user_in IS NULL AND cn.user_out IS NULL)`;
module.exports.linesOf = linesOf;
module.exports.ANSWERS = ANSWERS;
