'use strict';
/* Who reads a reply: whoever may read the note it answers, until its writer says otherwise.

   A reply is a note of its own, and a note that names no readers is public. So a reply to a note kept to a team stood open
   to everyone, and nothing said so (Shervin, 22 December 2026, 1:27 pm: "Start a reply with the readers of the note it
   answers"). Since that day a reply carries them, written in it like any limit:

     the limits of the note        each as it stands there: ;@Team, :@Group, :#Note, with its value
     whom its work is given to     (=@ and _@, given.js) read the note whatever its limits. The reply names them ;@, to read
                                   it: =@ would give them the reply as work, and _@ would make them its admins
     who wrote it                  named ;@ where the limits leave them out: a reply has to reach whom it answers. A person
                                   alone, since an AI model and a connection read nothing
     how far it goes in a team     a note kept to a team reaches the teams under it too, but for a task, a skill and what
                                   payroll writes (teams.js). A reply to one of those is none of them, so it says it:
                                   @OnlyThisTeam, or @OnlyWhoRunsTheTeam. Said even in a reply that names its readers itself

   A reply that says itself who reads it stands as it is written. One its writer makes public is public: the window asks
   first (page/composer.js), and a program says so (`public: true`).

   Three things read this: the one door a member's note is written through (server.js, /api/posts), so a reply from the site,
   from the API and from an agent all keep it; the window of a reply, which says who will read it before it is published; and
   the comments of a task (apps/3897375.js), which have kept their task's readers since 9 December.

   The same holds for what is written inside a note (within; publish.js): the choices of a question, and the note a #hashtag
   nobody had starts. Until 22 December 2026 both were open to everyone, whoever could read the note, with the first words of
   the question in the hashtag of each choice. And a program that changes a note sends its words whole: where they leave out
   who reads it, the note stays with the readers it has (still), unless the program says it is public.

   What Mench is, in full: https://mench.com/about */
const given = require('./given');
const ledgerOrder = require('./ledgerorder');
const teams = require('./teams');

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
    const stop = await teams.stops(run, post.id);
    return [...linesOf(rows, { limits: LIMITS, mark, me, writer }), ...(stop ? [{ line: stop, name: '', stop: true }] : [])];
  }
  const LINE = r => ({ type: r.as.id, value: r.value, user_in: r.sign === '@' ? r.node.id : null, handle: r.sign === '@' ? r.node.handle : null, name: r.node.name, hashtag: r.sign === '#' ? r.node.hashtag : null });
  /** The lines of a note that is written inside another, from what the words of that other reference (publish.js, parse): the
      limits it has, whom its work is given to, and how far it goes. `author` wrote the other note, where that is not `me`. */
  async function within(refs, me, author, run) {
    const rows = refs.filter(r => r.as && !r.creates && r.node).map(LINE), t = await pub.types(run), kept = rows.filter(r => LIMITS.includes(N(r.type)) || given.TYPES().includes(N(r.type)));
    const [writer] = N(author) !== N(me.id) ? await run(`SELECT handle, name FROM mench.users WHERE id = $1`, [author]) : [];
    const lines = linesOf(kept, { limits: LIMITS, mark: markOf(t), me, writer: writer || null }).map(x => x.line), stop = lines.length ? teams.stopOf(rows) : '';
    return stop ? [...lines, stop] : lines;
  }
  /** The limits a note has and this text leaves out: what a program that changes it did not say, and that the note goes no
      further than its team, where it says so itself. Nothing where the text names a reader of its own. */
  async function still(id, text, run = q) {
    const parsed = await pub.parse(run, String(text || '')); if (pub.isLimited(parsed)) return [];
    const limit = r => LIMITS.includes(N(r.type)), { ids } = teams.held(), says = r => (parsed.refs || []).some(x => x.node && N(x.node.id) === N(r.user_in));
    const t = await pub.types(run), rows = await run(`SELECT l.type, l.value, l.user_in, u.handle, b.hashtag FROM mench.links l LEFT JOIN mench.users u ON u.id = l.user_in LEFT JOIN mench.posts b ON b.id = l.post_out
      WHERE l.post_in = $1 AND (l.type = ANY($2::bigint[]) OR l.user_in = ANY($3::bigint[])) AND l.user_out IS NULL AND num_nonnulls(l.user_in, l.post_out) = 1 ORDER BY ${ledgerOrder.LEADS('l')}`, [id, LIMITS, [ids.onlythisteam, ids.onlywhorunstheteam].map(N).filter(Boolean)]);
    return !rows.some(limit) ? [] : rows.filter(r => limit(r) || !says(r)).map(r => markOf(t)(N(r.type)) + (r.handle || r.hashtag) + said(r.value));
  }
  /** What this text of a member's still has to say of who reads it, as it is published: nothing where it names its readers
      (but that it goes no further than its team, where the note it answers does not), where it answers no note, and where
      the notes it answers are open. A note they may not open tells them nothing here. */
  async function due(text, me, run = q) {
    const parsed = await pub.parse(run, String(text || '')), says = pub.isLimited(parsed), p = teams.held(), at = r => (r.sign === '@' && r.node ? N(r.node.id) : 0);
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
    return { ok: true, id: p ? N(p.id) : 0, lines: kept.map(x => x.line), names: kept.map(x => x.name), stop: stop ? stop.line : undefined };      // (stop: what is added as it is published, where it goes no further than its team; the window counts by it)
  }
  return { of, due, to, within, still };
};
/* In SQL, whether the note `p` is a choice of a question its own writer asked: a part of that note, and no message of a chat
   and nothing to tell those it names of, whoever may read it. */
module.exports.CHOICE = p => `EXISTS (SELECT 1 FROM mench.links cn JOIN mench.links ck ON ck.post_in = cn.post_in AND ck.user_in IN (6684, 7231) AND ck.user_out IS NULL AND ck.post_out IS NULL JOIN mench.posts cq ON cq.id = cn.post_in AND cq.creator = ${p}.creator
  WHERE cn.post_out = ${p}.id AND cn.type = 4228 AND cn.user_in IS NULL AND cn.user_out IS NULL)`;
module.exports.linesOf = linesOf;
module.exports.ANSWERS = ANSWERS;
