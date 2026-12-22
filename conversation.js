'use strict';
/* A conversation: a note, the note it answers, the one that answers, and so on up to the note it began with.

   Shervin, 22 December 2026, 1:27 pm: "Make talking with an AI model through replies feel like one conversation that never
   loses its thread ... What does the model know at the fifth reply? ... A reply to one idea inside an answer, to a team's
   answer or to a ranking: who answers, and about what? ... Give me one rule for who answers and what they're told."

   The rule: the AI you reply to answers, told the whole conversation from its first note on. Nobody else hears it unless
   you name them.

   Until that day a model was told the four notes above a reply and nothing before them; of its own answers it was told the
   lead with the lines that say what the answer took, and not one of its ideas; and a reply to one idea was told that idea
   alone, with neither the answer it is part of nor the question.

     up      the notes above a note, by the links alone. A reply stands under the note it answers (readers.js, ANSWERS). An
             idea of an answer answers nothing itself: it stands in the answer that leads to it, so a reply to an idea goes
             on from the whole answer. The same holds for the steps of a reply its writer wrote as several notes
     read    those notes, oldest first, as one member may read them, each in its own words (own), with the ideas or the steps
             it leads to and the pictures and videos it shows. A limited note is told to an answer that is limited too, as a
             tree is (ai.js, treeOf): what a model is told, an answer everyone reads could tell
     fit     how much of it is told: the first note and the last ones whole, as far as MOST.all goes, the ones between
             shortened, and past that only counted

   Read by what an answer is made from and by Send Preview (ai.js), by Thread Memory, whose summary stands in for what does
   not fit, and by the page of a note, which shows the conversation above it. What a model is told of it is a skill on the
   ledger, #ShowAConversationFromItsFirstNote. What Mench is, in full: https://mench.com/about */
const { ANSWERS } = require('./readers');
const ledgerOrder = require('./ledgerorder');

const N = Number, NEXT = 4228;
// Characters: of a whole conversation, of one note, of one idea or step, and of a note told in short; how many ideas of one
// note; how many notes back are read at all; how many pictures and videos are shown again, the nearest first; and how far up the links are followed
const MOST = { all: 30000, note: 8000, idea: 1500, short: 320, ideas: 12, notes: 40, files: 8, videos: 1, up: 400 };

/* The notes above $1, the nearest first: { id, how }. how: 'answers', the note below it is a reply to it; 'holds', the note
   below it is an idea or a step of it (written by the same hand, and answering nothing the whole does not answer). */
const answersOf = (note, as) => `SELECT 1 FROM mench.links ${as} WHERE ${as}.post_in = ${note} AND ${as}.type = ANY($2::bigint[]) AND ${as}.post_out IS NOT NULL AND ${as}.user_in IS NULL AND ${as}.user_out IS NULL`;
const UP = `WITH RECURSIVE up(id, how, d, seen) AS (
    SELECT $1::bigint, ''::text, 0, ARRAY[$1::bigint]
    UNION ALL
    SELECT x.id, x.how, up.d + 1, up.seen || x.id FROM up CROSS JOIN LATERAL (SELECT y.id, y.how FROM (
        (SELECT a.id, 'holds'::text AS how, 0 AS first FROM mench.links l JOIN mench.posts a ON a.id = l.post_in JOIN mench.posts b ON b.id = up.id
          WHERE l.post_out = up.id AND l.type = ${NEXT} AND l.user_in IS NULL AND l.user_out IS NULL AND a.creator = b.creator AND EXISTS (${answersOf('a.id', 'r')})
            AND NOT EXISTS (${answersOf('up.id', 'r')} AND NOT EXISTS (${answersOf('a.id', 's')} AND s.post_out = r.post_out))
          ORDER BY l.id LIMIT 1)
        UNION ALL
        (SELECT l.post_out, 'answers'::text, 1 FROM mench.links l WHERE l.post_in = up.id AND l.type = ANY($2::bigint[]) AND l.post_out IS NOT NULL AND l.user_in IS NULL AND l.user_out IS NULL ORDER BY l.id LIMIT 1)) y
      ORDER BY y.first LIMIT 1) x
    WHERE up.d < $3 AND NOT x.id = ANY(up.seen))
  SELECT id, how FROM up WHERE d > 0 ORDER BY d`;
/** @param {Mench.Query} q @param {number} id @param {number} [most] */
const up = async (q, id, most = MOST.up) => (N(id) ? await q(UP, [N(id), ANSWERS, most]) : []).map(r => ({ id: N(r.id), how: String(r.how) }));

/* A note's own words: its text as the ledger keeps it (references by id), without the lines that say nothing of what it
   says. Those are a line that is one reference to a note (what it answers, what it leads to, the loop it was written in), a
   line that is one limit, and a line about a source of `quiet` (what an answer took, was told and was asked for) or with a
   value of `says` (who asked, whose key paid). A line with a thing of a ranking and its place, a caption, a task's due date
   and anything else a person could mean stays. Only an answer has a line of `says`: in a note a person wrote, the words
   after a source of `quiet` are theirs ("@AIRanking these three hotels"), and a number is not (a most it may cost). */
const LINE = /^([-+!?:;.,|=_~^*]?)([@#])(\d+)(?:[ \t]+(\S.*))?$/;
function own(body, { quiet = new Set(), says = new Set() } = {}) {
  const lines = String(body || '').replace(/\r/g, '').split('\n').map(l => ({ l, m: LINE.exec(l.trim()) })), said = m => !!(m && m[4] && says.has(m[4].trim())), answer = lines.some(x => said(x.m));
  return lines.filter(({ m }) => {
    if (!m) return true;
    const [, mark, sign, id, value] = m;
    if (sign === '#') return !!value;
    if (value ? said(m) : /[;:.,_]/.test(mark)) return false;
    return !quiet.has(N(id)) || (!answer && /\p{L}/u.test(value || ''));
  }).map(x => x.l).join('\n').replace(/\n{3,}/g, '\n\n').trim();
}
const cut = (words, most) => (words.length > most ? words.slice(0, most - 1).trimEnd() + '…' : words);

/* How much of each note is told. `notes`: oldest first, each { words, ideas: [{ words }], hidden }. The last is told whole,
   then the first, then the others from the last on up, as far as there is room; from the first that does not fit, those left
   are told in short, and past that only counted.
     { notes: [those told, each with `short` where it is, and `gap`: how many were left out right before it], left, short, whole, chars } */
function fit(notes, most = MOST) {
  const size = n => 80 + (n.hidden ? 0 : n.words.length + n.ideas.reduce((a, x) => a + x.words.length + 40, 0)), brief = n => Math.min(size(n), most.short + 80);
  const how = notes.map(() => ''), last = notes.length - 1; let room = most.all;
  const put = (i, s, as) => { how[i] = as; room -= s; };
  if (last >= 0) put(last, size(notes[last]), 'whole');
  if (last > 0) { const s = size(notes[0]); put(0, s <= room ? s : brief(notes[0]), s <= room ? 'whole' : 'short'); }
  let i = last - 1; const between = Math.min(room, most.all / 5);      // of what is told, a fifth is kept for those told in short
  for (; i > 0; i--) { const s = size(notes[i]), rest = notes.slice(1, i).reduce((a, n) => a + brief(n), 0); if (s > room - Math.min(rest, between)) break; put(i, s, 'whole'); }
  for (; i > 0; i--) { const s = brief(notes[i]); if (s > room) break; put(i, s, 'short'); }
  const out = []; let gap = 0;
  notes.forEach((n, j) => { if (!how[j]) { gap++; return; }
    const less = how[j] === 'short' && !n.hidden && (n.words.length > most.short || n.ideas.length > 0);      // (a note as short as this is told whole anyway)
    out.push({ ...n, ...(less ? { short: true, words: cut(n.words, most.short), ideas: [] } : {}), ...(gap ? { gap } : {}) }); gap = 0; });
  const left = notes.length - out.length, short = out.filter(n => n.short).length;
  return { notes: out, left, short, whole: !left && !short, chars: out.reduce((a, n) => a + size(n), 0) };
}

/* The part that reads the ledger, handed what it needs (ai.js):
     q, pub, openBody    a read, the names, and a note's words as one member may read them
     OPEN, LIMITS, GRANT what makes a note open, and the type that names who may read a limited one
     filesOf             the pictures and videos a note shows
     quiet()             the sources an answer says about itself (own) */
const conversation = ({ q, pub, openBody, OPEN, LIMITS, GRANT, filesOf = async () => [], quiet = async () => new Set(), says = new Set() }) => {
  const SEEN = `((${OPEN.replace('$L', '$2').replace(/p\.id/g, 'b.id')}) OR b.creator = $3 OR EXISTS (SELECT 1 FROM mench.links gr WHERE gr.post_in = b.id AND gr.type IN (${GRANT}, 27984) AND gr.user_in = $3 AND gr.user_out IS NULL AND gr.post_out IS NULL))`;
  /* The conversation above a note, or above and with it (`from`: a draft that answers a note is no note yet).
       limited   is what will be read by others than this member limited too? else a limited note's words are not told
       also      the further notes a draft answers. A note, or a draft, that answers several is told the conversation of the
                 first, and the others each alone, right before it
     { notes: oldest first, each { id, hashtag, by, creator, answers, words, ideas: [{ id, hashtag, words }], idea, hidden, files }, ids, depth }
     `idea` on a note: the idea or the step of it that the note under it is about; `answers`: the hashtag of what it answers */
  async function read(me, id, { from = false, limited = false, also = [] } = {}) {
    const links = await up(q, id), rows = from ? [{ id: N(id), how: 'answers' }, ...links] : links, depth = rows.length;
    if (!from && depth) also = (await q(`SELECT l.post_out AS id FROM mench.links l WHERE l.post_in = $1 AND l.type = ANY($2::bigint[]) AND l.post_out IS NOT NULL AND l.user_in IS NULL AND l.user_out IS NULL ORDER BY l.id LIMIT 6`, [N(id), ANSWERS])).map(r => r.id);
    // a note that holds the one under it stands for both: { id, idea }, nearest first
    const chain = [];
    rows.forEach((r, i) => { if (r.how === 'holds' && i > 0) { const under = chain[chain.length - 1]; chain[chain.length - 1] = { id: r.id, idea: under.id }; } else chain.push({ id: r.id, idea: 0 }); });
    const kept = chain.length > MOST.notes ? [...chain.slice(0, MOST.notes - 1), chain[chain.length - 1]] : chain, extra = [...new Set(also.map(N))].filter(x => x && !kept.some(c => c.id === x || c.idea === x)).slice(0, 4).map(x => ({ id: x, idea: 0, beside: true }));
    const all = [...extra.reverse(), ...kept]; if (!all.length) return { notes: [], ids: [], depth: 0, passed: 0 };
    const leads = new Map();
    for (const l of await q(`SELECT l.post_in AS up, l.post_out AS id FROM mench.links l WHERE l.post_in = ANY($1::bigint[]) AND l.type = ${NEXT} AND l.post_out IS NOT NULL AND l.user_in IS NULL AND l.user_out IS NULL ORDER BY l.post_in, ${ledgerOrder.LEADS('l')}`, [all.map(c => c.id)])) {
      const at = leads.get(N(l.up)) || []; if (at.length < MOST.ideas && !at.includes(N(l.id))) at.push(N(l.id)); leads.set(N(l.up), at); }
    const want = [...new Set([...all.flatMap(c => [c.id, c.idea]), ...[...leads.values()].flat()].filter(Boolean))];
    const found = new Map((await q(`SELECT b.id, b.hashtag, b.body, b.creator, u.handle, (${OPEN.replace('$L', '$2').replace(/p\.id/g, 'b.id')}) AS open, ${SEEN} AS seen FROM mench.posts b JOIN mench.users u ON u.id = b.creator WHERE b.id = ANY($1::bigint[])`, [want, LIMITS, me ? me.id : 0])).map(r => [N(r.id), r]));
    const bodies = new Map();
    for (const [k, r] of found) if (r.open || (limited && r.seen)) { const b = await openBody({ id: r.id, body: r.body, creator: r.creator }, me); if (b !== null && b !== undefined) bodies.set(k, String(b)); }
    const names = await pub.lookup(q, [...bodies.values()], []), hush = { quiet: await quiet(), says }, words = (k, most) => cut(pub.named(own(bodies.get(k), hush), names).trim(), most), tag = k => (found.get(k) || {}).hashtag || '';
    const notes = []; let shown = 0, films = 0;
    for (const [i, c] of all.entries()) {                    // nearest first: the pictures nearest the reply are the ones shown again
      const r = found.get(c.id); if (!r) continue;
      const hidden = !bodies.has(c.id), kids = [...new Set([...(leads.get(c.id) || []), ...(c.idea ? [c.idea] : [])])].filter(k => from || k !== N(id)), next = c.beside ? null : all[i + 1];
      const files = [];
      if (!hidden) for (const k of [c.id, ...kids]) if (shown < MOST.files && bodies.has(k)) for (const f of await filesOf(k)) {
        if (shown >= MOST.files || files.some(x => x.handle === f.handle) || (f.kind === 'video' && films >= MOST.videos)) continue;
        files.push(f); shown++; if (f.kind === 'video') films++; }
      notes.push({ id: c.id, hashtag: r.hashtag, by: r.handle, creator: N(r.creator), answers: next ? tag(next.idea || next.id) : '', idea: c.idea ? tag(c.idea) : '', hidden, words: hidden ? '' : words(c.id, MOST.note),
        ideas: hidden ? [] : kids.filter(k => bodies.has(k)).map(k => ({ id: k, hashtag: tag(k), words: words(k, MOST.idea) })), files });
    }
    return { notes: notes.reverse(), ids: [...new Set([...notes.filter(n => !n.hidden).flatMap(n => [n.id, ...n.ideas.map(x => x.id)])])], depth, passed: chain.length - kept.length };
  }
  return { up: (id, most) => up(q, id, most), read };
};
module.exports = Object.assign(conversation, { MOST, ANSWERS, up, own, fit, cut });
