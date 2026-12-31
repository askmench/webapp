'use strict';
/* A conversation: an intent, the intent it answers, the one that answers, and so on up to the intent it began with.

   The rule: the AI you reply to answers, told the whole conversation from its first intent on. Nobody else hears it unless
   you name them.

   Until that day a model was told the four intents above a reply and nothing before them; of its own answers it was told the
   lead with the lines that say what the answer took, and not one of its ideas; and a reply to one idea was told that idea
   alone, with neither the answer it is part of nor the question.

     up      the intents above an intent, by the links alone. A reply stands under the intent it answers (readers.js, ANSWERS). An
             idea of an answer answers nothing itself: it stands in the answer that leads to it, so a reply to an idea goes
             on from the whole answer. The same holds for the steps of a reply its writer wrote as several intents. Every message of a
             thread answers the first one and says when it was sent (listorder.js, WHEN): above it stands the one sent before it
     read    those intents, oldest first, as one member may read them, each in its own words (own), with everything it leads to,
             to the last intent (apps/7723776.context.js, down), and the pictures and videos it shows. An intent that not everybody who reads the
             answer may read is named and not told (readers.js, tells)
     fit     how much of it is told: the first intent and the last ones whole, as far as MOST.all goes, the ones between
             shortened, and past that only counted

   Read by what an answer is made from and by what is shown of it before (apps/3467924.js), and by the page of an intent, which shows the
   conversation above it. What a model is told of it is a skill on Mench, #ShowAConversationFromItsFirstIntent.
   What Mench is, in full: https://mench.com/about */
const mench = require('../interactions');
const { ANSWERS } = require('../readers'), { BEFORE } = require('../listorder'), named = require('../named');

const { NEXT } = require('../ids');
const N = Number;
// Characters: of a whole conversation, of one intent, of each intent it leads to, and of an intent told in short; how many intents back
// are read at all; how many pictures and videos are shown again, the nearest first; and how far up the links are followed
const MOST = require('../numbers')({ all: 'CharactersToldOfAConversation', intent: 'CharactersToldOfEachMessage', idea: 'CharactersToldOfAnIntentInsideAMessage',
  short: 'CharactersToldOfAMessageInShort', intents: 'MessagesToldOfAConversation', files: 'PicturesShownOfAConversation',
  videos: 'VideosShownOfAConversation', up: 'MessagesReadBack' });

/* The intents above $1, the nearest first: { id, how }. how: 'answers', the intent below it is a reply to it; 'holds', the intent
   below it is an idea or a step of it (written by the same hand, and answering nothing the whole does not answer). */
const answersOf = (intent, as) => `SELECT 1 FROM mench.active_links ${as} WHERE ${as}.intent_in = ${intent} AND ${as}.entity_type = ANY($2::bigint[]) AND ${as}.intent_out IS NOT NULL AND ${as}.entity_in IS NULL AND ${as}.entity_out IS NULL`;
// (an idea of an answer may hold others in turn, three deep at the most (apps/7880038.js): it answers nothing, and the one that holds it does)
const held = (intent, by, deep, n = 1) => `(EXISTS (${answersOf(intent, 'r' + n)})${deep ? ` OR EXISTS (SELECT 1 FROM mench.active_links h${n} JOIN mench.active_intents i${n} ON i${n}.id = h${n}.intent_in WHERE h${n}.intent_out = ${intent} AND h${n}.entity_type = ${NEXT} AND h${n}.entity_in IS NULL AND h${n}.entity_out IS NULL AND i${n}.entity_creator = ${by} AND ${held('i' + n + '.id', by, deep - 1, n + 1)})` : ''})`;
const UP = `WITH RECURSIVE up(id, how, d, seen) AS (
    SELECT $1::bigint, ''::text, 0, ARRAY[$1::bigint]
    UNION ALL
    SELECT x.id, x.how, up.d + 1, up.seen || x.id FROM up CROSS JOIN LATERAL (SELECT y.id, y.how FROM (
        (SELECT a.id, 'holds'::text AS how, 0 AS first FROM mench.active_links l JOIN mench.active_intents a ON a.id = l.intent_in JOIN mench.active_intents b ON b.id = up.id
          WHERE l.intent_out = up.id AND l.entity_type = ${NEXT} AND l.entity_in IS NULL AND l.entity_out IS NULL AND a.entity_creator = b.entity_creator AND ${held('a.id', 'b.entity_creator', 2)}
            AND NOT EXISTS (${answersOf('up.id', 'r')} AND NOT EXISTS (${answersOf('a.id', 's')} AND s.intent_out = r.intent_out))
          ORDER BY l.id LIMIT 1)
        UNION ALL
        (SELECT coalesce(${BEFORE('l')}, l.intent_out), 'answers'::text, 1
          FROM mench.active_links l WHERE l.intent_in = up.id AND l.entity_type = ANY($2::bigint[]) AND l.intent_out IS NOT NULL AND l.entity_in IS NULL AND l.entity_out IS NULL ORDER BY l.id LIMIT 1)) y
      ORDER BY y.first LIMIT 1) x
    WHERE up.d < $3 AND NOT x.id = ANY(up.seen))
  SELECT id, how FROM up WHERE d > 0 ORDER BY d`;
/** @param {Mench.Query} q @param {number} id @param {number} [most] */
const up = async (q, id, most = MOST.up) => (N(id) ? await q(UP, [N(id), ANSWERS, most]) : []).map(r => ({ id: N(r.id), how: String(r.how) }));

/* An intent's own words: its text as Mench keeps it (references by id), without the lines that say nothing of what it
   says. Those are a line that is one reference to an intent (what it answers, what it leads to, the loop it was written in), a
   line that is one limit, and a line about an entity of `quiet` (what an answer took, was told and was asked for) or with a
   value of `says` (who asked, whose key paid). One of `alone` says nothing with nothing after it (an AI model it asked), or with a mark of the site's own. A line with a
   thing of a ranking and its place, a caption, a task's due date and anything else a person could mean stays. Only an answer has a line of `says`: in an intent a person wrote, the words
   after an entity of `quiet` are theirs ("@AIRanking these three hotels"), and a number is not (a most it may cost). */
const SENT = /^\d{10}(\.\d+)?$/, LINE = /^([-+!?:;.,|=_~^*]?)([@#])(\d+)(?:[ \t]+(\S.*))?$/, ALONE = /^[ \t]*[-+!?:;.,|=_~^*]?@(\d+)(?:[ \t]+@\d+(?=\s|$).*)?[ \t]*$/gm;
function own(body, { quiet = new Set(), says = new Set(), alone = null } = {}) {
  const lines = String(body || '').replace(/\r/g, '').split('\n').map(l => ({ l, m: LINE.exec(l.trim()) })), said = m => !!(m && m[4] && says.has(m[4].trim())), answer = lines.some(x => said(x.m));
  return lines.filter(({ m }) => {
    if (!m) return true;
    const [, mark, sign, id, value] = m;
    if (sign === '#') return !!value && !SENT.test(value);      // (a message of a thread says there when it was sent)
    if (value ? said(m) || (named.marks(value) && alone && alone.has(N(id))) : /[;:.,_]/.test(mark) || (alone && alone.has(N(id)))) return false;
    return !quiet.has(N(id)) || (!answer && /\p{L}/u.test(value || ''));
  }).map(x => x.l).join('\n').replace(/\n{3,}/g, '\n\n').trim();
}
// the entities that stand alone on a line of these texts, or with a mark: [id]
const aloneIn = bodies => [...new Set(bodies.flatMap(b => [...String(b || '').replace(/\r/g, '').matchAll(ALONE)].map(m => N(m[1]))))];
const cut = (words, most) => (words.length > most ? words.slice(0, most - 1).trimEnd() + '…' : words);

/* How much of each intent is told. `intents`: oldest first, each { words, ideas: [{ words }], hidden }. The last is told whole,
   then the first, then the others from the last on up, as far as there is room; from the first that does not fit, those left
   are told in short, and past that only counted.
     { intents: [those told, each with `short` where it is, and `gap`: how many were left out right before it], left, short, whole, chars } */
function fit(intents, most = MOST) {
  const size = n => 80 + (n.hidden ? 0 : n.words.length + n.ideas.reduce((a, x) => a + x.words.length + 40, 0)), brief = n => Math.min(size(n), most.short + 80);
  const how = intents.map(() => ''), last = intents.length - 1; let room = most.all;
  const put = (i, s, as) => { how[i] = as; room -= s; };
  if (last >= 0) put(last, size(intents[last]), 'whole');
  if (last > 0) { const s = size(intents[0]); put(0, s <= room ? s : brief(intents[0]), s <= room ? 'whole' : 'short'); }
  let i = last - 1; const between = Math.min(room, most.all / 5);      // of what is told, a fifth is kept for those told in short
  for (; i > 0; i--) { const s = size(intents[i]), rest = intents.slice(1, i).reduce((a, n) => a + brief(n), 0); if (s > room - Math.min(rest, between)) break; put(i, s, 'whole'); }
  for (; i > 0; i--) { const s = brief(intents[i]); if (s > room) break; put(i, s, 'short'); }
  const out = []; let gap = 0;
  intents.forEach((n, j) => { if (!how[j]) { gap++; return; }
    const less = how[j] === 'short' && !n.hidden && (n.words.length > most.short || n.ideas.length > 0);      // (an intent as short as this is told whole anyway)
    out.push({ ...n, ...(less ? { short: true, words: cut(n.words, most.short), ideas: [] } : {}), ...(gap ? { gap } : {}) }); gap = 0; });
  const left = intents.length - out.length, short = out.filter(n => n.short).length;
  return { intents: out, left, short, whole: !left && !short, chars: out.reduce((a, n) => a + size(n), 0) };
}

/* The part that reads Mench, handed what it needs (apps/3467924.js):
     q, pub, readers     a read, the names, and which intents everybody who reads the answer may read (readers.js)
     bodies, files       the words of intents as one member may read them, and the pictures and videos they show
     down                these intents with everything they lead to (apps/7723776.context.js)
     quiet()             the entities an answer says about itself (own) */
const conversation = ({ q, pub, readers, bodies, files = async () => new Map(), down, quiet = async () => new Set(), says = new Set() }) => {
  /* The conversation above an intent, or above and with it (`from`: a draft that answers an intent is no intent yet).
       them      everybody who reads the answer (readers.js, everyone): an intent one of them may not read is not told
       also      the further intents a draft answers. An intent, or a draft, that answers several is told the conversation of the
                 first, and the others each alone, right before it
     { intents: oldest first, each { id, hashtag, by, creator, answers, words, ideas: [{ id, hashtag, words }], idea, hidden, files }, ids, depth }
     `ideas`: the intents it leads to, each with those that one leads to inside its words; `idea`: the one of them that the intent under it is
     about; `answers`: the hashtag of what it answers */
  async function read(me, id, { from = false, them = { open: true }, also = [] } = {}) {
    const links = await up(q, id), rows = from ? [{ id: N(id), how: 'answers' }, ...links] : links, depth = rows.length;
    if (!from && depth) also = (await mench.links(q, { intent_in: N(id), entity_type: ANSWERS, intent_out: mench.SOME, entity_in: mench.NONE, entity_out: mench.NONE }, 'l.intent_out AS id', 'l.id', 6)).map(r => r.id);
    // an intent that holds the one under it stands for both: { id, idea }, nearest first
    const above = [];
    rows.forEach((r, i) => { if (r.how === 'holds' && i > 0) { const under = above[above.length - 1]; above[above.length - 1] = { id: r.id, idea: under.idea || under.id }; } else above.push({ id: r.id, idea: 0 }); });
    const kept = above.length > MOST.intents ? [...above.slice(0, MOST.intents - 1), above[above.length - 1]] : above, extra = [...new Set(also.map(N))].filter(x => x && !kept.some(c => c.id === x || c.idea === x)).slice(0, 4).map(x => ({ id: x, idea: 0, beside: true }));
    const all = [...extra.reverse(), ...kept]; if (!all.length) return { intents: [], ids: [], depth: 0, passed: 0 };
    const d = await down(all.flatMap(c => [c.id, c.idea]).filter(Boolean), them, { not: from ? [] : [N(id)] }), may = [...d.rows.values()].filter(r => d.may.has(N(r.id))), open = await bodies(may, me), read = new Map();
    for (const r of may) { const b = open.get(String(r.id)) ?? open.get(N(r.id)); if (b !== null && b !== undefined) read.set(N(r.id), String(b)); }
    const names = await pub.lookup(q, [...read.values()], []), hush = { quiet: await quiet(), says }, words = (k, most) => cut(pub.named(own(read.get(k), hush), names).trim(), most), tag = k => (d.rows.get(k) || {}).hashtag || '';
    const stands = new Set(all.map(c => c.id)), told = new Set(), shows = await files([...read.keys()]), intents = []; let shown = 0, films = 0;
    // an intent under another, with those it leads to inside its words, each once and numbered by its place
    const nest = (k, place, ids) => { if (told.has(k) || stands.has(k) || !read.has(k)) return null; told.add(k); ids.push(k); let n = 0;
      return [words(k, MOST.idea), ...(d.kids.get(k) || []).map(x => { const at = (place ? place + '.' : '') + (n + 1), pad = '  '.repeat(at.split('.').length), t = nest(x, at, ids); if (t === null) return null; n++; return pad + at + ' #' + tag(x) + ': ' + t.replace(/\n(?! )/g, '\n' + pad + '  '); }).filter(Boolean)].join('\n'); };
    for (const [i, c] of all.entries()) {                    // nearest first: the pictures nearest the reply are the ones shown again
      const r = d.rows.get(c.id); if (!r) continue;
      const hidden = !read.has(c.id), next = c.beside ? null : all[i + 1], ids = [c.id], ideas = [];
      if (!hidden) for (const k of [...new Set([...(d.kids.get(c.id) || []), ...(c.idea ? [c.idea] : [])])]) { const says = nest(k, '', ids); if (says !== null) ideas.push({ id: k, hashtag: tag(k), words: says }); }
      const pics = [];
      if (!hidden) for (const k of ids) for (const f of shows.get(k) || []) {
        if (shown >= MOST.files || pics.some(x => x.handle === f.handle) || (f.kind === 'video' && films >= MOST.videos)) continue;
        pics.push(f); shown++; if (f.kind === 'video') films++; }
      intents.push({ id: c.id, hashtag: r.hashtag, by: r.handle, creator: N(r.creator), answers: next ? tag(next.idea || next.id) : '', idea: c.idea ? tag(c.idea) : '', hidden, words: hidden ? '' : words(c.id, MOST.intent), ideas, files: pics });
    }
    return { intents: intents.reverse(), ids: [...new Set([...intents.filter(n => !n.hidden).map(n => n.id), ...told])], depth, passed: above.length - kept.length };
  }
  return { up: (id, most) => up(q, id, most), read };
};
module.exports = Object.assign(conversation, { MOST, ANSWERS, up, own, aloneIn, fit, cut });
