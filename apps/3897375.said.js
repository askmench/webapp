// App 3897375 on mench.com: Tasks (@tasks). A message that becomes a task, in one press.
// What Mench is, in full: https://mench.com/about
'use strict';
/* A guest writes that the heating is off, a colleague that the linen is short: whoever reads it makes a task of it with one press, and everything the message knows is in it already.

     its title        what the home is called there, then the first of the message's own words. No AI reads them
     its words        the message, as a quote
     the home, the stay   of a guest's conversation, what that is about; of a member's message, the home it names
     its photos       only that there are some. They stay with the message, and open for whoever may read that
     its project      the one that looks after that home and is nearest to its people (3900242.homes.js), or else the first the message is kept to. In none, it is its writer's alone
     the message      the task answers it (+#). So the message knows its task and the task its message, and a second press opens the task there is

   It is given to nobody and has no date: both are one press in its window, which opens over the conversation. Who reads it is said by the task itself, as of any task, and never by the message: a project may read
   the words that were quoted to it and not the conversation they are from. Who wrote them is not said in it, since a guest's name is not everybody's to know: the booking says it to whoever may read it there.

   `fix`: it becomes a repair of that home instead, as if its words had been written into the form of the app Fix (report, apps/7938657.js), with the same way back to the message. */
const mench = require('../interactions'), spaces = require('../spaces'), { REPLY, MENTION, INCLUDES_ANY, INCLUDE } = require('../ids');
const Sx = require('../say');
const N = Number, MOST = require('../numbers')({ title: 'CharactersInTheTitleOfAnAnswer', home: 'CharactersOfAHomeInTheTitleOfATask' });

/** What a message says first, in at most so many letters: whole sentences from the first of three words or more on ("Hi Maya!" says nothing yet), as many as fit, or the beginning of that one. Pure
    @param {string} words @param {number} most */
function begins(words, most) {
  const all = String(words || '').split(/\n+|(?<=[.!?…。！？])\s+/).map(s => s.replace(/\s+/g, ' ').trim()).filter(Boolean), from = all.findIndex(s => s.split(' ').length > 2 || s.length > 30); if (!all.length) return '';
  let out = all[Math.max(0, from)]; if (out.length > most) return out.slice(0, most + 1).replace(/\s+\S*$/, '').slice(0, most) + '…';
  for (const s of all.slice(Math.max(0, from) + 1)) { if (out.length + s.length + 1 > most) break; out += ' ' + s; }
  return out.replace(/[\s.,;:]+$/, '');
}
/** The words of the task, a line for each thing it names. `title`: what is to be done, where somebody said that already, and else what the message says first. Pure @param {{ words: string, title?: string, home?: { h: string, t: string } | null, stay?: string, message?: string }} m @param {number} most */
const written = ({ words, title: does = '', home = null, stay = '', message = '' }, most) => {
  const title = begins(does || words, home ? most - Math.min(MOST.home, home.t.length) - 2 : most), quote = String(words || '').trim().split('\n').map(l => ('> ' + l.trim()).trimEnd());
  return [(home ? home.t.slice(0, MOST.home).trim() + ': ' : '') + title, '', ...(title === String(words || '').trim() ? [] : [...quote, '']), ...(home ? ['@' + home.h] : []), ...(stay ? ['@' + stay] : []), ...(message ? ['+#' + message] : [])].join('\n');
};

/* thread(site, me, tag, before)  a conversation a connection brought in, as its reader is told it (3541686.js)   card(me, tag)  an intent this member may open, as a card, or null   homes  3900242.homes.js
   todo()  the entity that makes an intent a task   again()  the ways a task repeats (3897375.repeats.js)   titled(rows)  the names in their titles   opens(me)  in SQL, whether the member may open the intent `p`   bookings()  what every booking a connection brought in is placed under   fixes(site, me, about)  writes a repair: { home, words, says }   loops()  what makes an intent a loop, which a task may answer as well, as it may the task before it (3897375.repeats.js)   conns(me)  the connections the member reads */
module.exports = ({ q, Say, Refuse, tasks, thread, card, homes, todo, again = async () => [], titled = async () => {}, TITLE = 'p.body', opens, bookings, loops, conns, fixes = null }) => {
  /** The task each of these messages became, as far as this member may open it: { message's hashtag, small: task's hashtag } @param {any} me @param {string[]} tags */
  async function of(me, tags) {
    const K = await todo(); if (!me || !tags.length || !K) return {};
    const rows = await q(`SELECT lower(m.hashtag) AS m, p.hashtag AS t FROM mench.active_intents m JOIN mench.active_links l ON l.intent_out = m.id AND l.entity_type = ${REPLY} AND l.entity_in IS NULL AND l.entity_out IS NULL
      JOIN mench.active_intents p ON p.id = l.intent_in WHERE lower(m.hashtag) = ANY($1::text[]) AND EXISTS (SELECT 1 FROM mench.active_links t WHERE t.intent_in = p.id AND t.entity_in = $2 AND t.entity_type = ${MENTION} AND t.entity_out IS NULL AND t.intent_out IS NULL)
      AND ${opens(me)} ORDER BY p.id DESC`, [tags.map(t => String(t).toLowerCase()).slice(0, 300), K]);
    return Object.fromEntries(rows.map(r => [r.m, r.t]));
  }
  /** What a message says, which entities it is about, and which projects it is kept to @param {any} site @param {any} me @param {{ message?: any, thread?: any, before?: any }} body */
  async function message(site, me, body) {
    const tag = String(body.message || '').replace(/^#/, '').trim(), of = String(body.thread || '').replace(/^#/, '').trim(), gone = () => new Say(Sx('SayThatMessageIsNotThereAnyMore', "That {message} is not there any more"));
    if (of) { const t = await thread(site, me, of, body.before), m = t && t.ok ? t.items.find(x => x.type === 'msg' && x.tag.toLowerCase() === tag.toLowerCase()) : null; if (!m) throw gone(); return { tag: m.tag, words: m.text, files: (m.files || []).length, about: t.about.map(x => x.handle), kept: [] }; }
    const c = tag ? await card(me, tag) : null; if (!c || c.closed) throw gone();
    const kept = await mench.links(q, { intent_in: c.id, entity_type: INCLUDES_ANY, entity_in: mench.SOME }, 'entity_in AS id'), named = (c.known || []).filter(k => k[0] === '@').map(k => k.slice(1).split(' ')[0]);
    return { tag: c.hashtag, words: [c.head || c.title, c.text].filter(Boolean).join('\n').split('\n').filter(l => !/^\s*[-+!?:;.,|=_~^*]?[@#][A-Za-z0-9_.]+\s*$/.test(l)).join('\n').trim(), about: named, kept: kept.map(l => N(l.id)) };
  }
  /** POST /api/tasks/message { message, thread, before, fix }: { ok, hashtag, had } */
  async function make(site, me, body) {
    if (!me) throw new Refuse(Sx('SaySignInFirst', "Sign in first"));
    return makeOf(site, me, await message(site, me, body), { fix: !!body.fix });
  }
  /** The same of what is at hand already: m: { tag: the message, or '', words, about: the handles of the home and the stay, kept }, and, where somebody said it, what is to be done (`title`). `fix`: a report of what is wrong in the home. For the answer Genie AI wrote to a guest (7704294.js) */
  async function makeOf(site, me, m, { title = '', fix = false } = {}) {
    const had = m.tag ? (await of(me, [m.tag]))[m.tag.toLowerCase()] : ''; if (had) return { ok: true, hashtag: had, had: true };
    if (m.files) m.words = [m.words, m.files === 1 ? Sx('Say1PictureOrFile8qwm', "(1 picture or file)") : Sx('SayPicturesOrFiles3e86', "({} pictures or files)", m.files)].filter(Boolean).join('\n'); if (!m.words) throw new Say(Sx('SayThatMessageHasNoWordsToMakeATaskOf', "That {message} has no words to make {a task} of"));
    const rows = m.about.length ? await mench.entities(q, { named: m.about }, 'id, handle') : [], ids = rows.map(r => N(r.id)), home = ids.length ? await homes.among(me, ids) : null, list = await bookings();
    if (fix) { if (!home || !fixes) throw new Say(Sx('SayItIsAboutNoHomeThatSomebodyLooksAfterHere', "It is about no home that somebody looks after here")); const r = await fixes(site, me, { home: home.h, words: [title, m.words].filter(Boolean).join('\n'), says: m.tag ? '+#' + m.tag : '' }); return { ok: true, hashtag: r.hashtag }; }
    const [stay] = list && ids.length ? await mench.links(q, { entity_in: list, entity_out: ids, entity_type: INCLUDE, alone: true }, 'entity_out AS id', '', 1) : [], held = await spaces.now(), theirs = new Set((await spaces.told(me)).map(t => N(t.id)));
    const at = home && home.at.length ? home.at[0] : m.kept.find(id => theirs.has(id)), space = at ? (held.byId.get(N(at)) || {}).handle : '';
    const r = await tasks.create(site, me, { text: written({ words: m.words, title, home, stay: stay ? (rows.find(x => N(x.id) === N(stay.id)) || {}).handle : '', message: m.tag }, MOST.title), space: space || '', private: true });
    return { ok: true, hashtag: r.hashtag };
  }
  /** A task, as its window is told it, with `kin`: the tasks that were made of it, and the one it was made of, such as a claim and the report it is about. Each answers the other, and none is the next one of a task that repeats: [{ h, title }] @param {any} me @param {any} t */
  async function kin(me, t) {
    if (!me || !t || !t.id) return t; const to = `l.entity_type = ${REPLY} AND l.entity_in IS NULL AND l.entity_out IS NULL`, has = (id, n) => `EXISTS (SELECT 1 FROM mench.active_links h WHERE h.intent_in = ${id} AND h.entity_in = ANY($${n}::bigint[]) AND h.entity_type = ${MENTION} AND h.entity_out IS NULL AND h.intent_out IS NULL)`;
    const rows = await q(`SELECT p.hashtag AS h, ${TITLE} AS title FROM (SELECT l.intent_out AS at, l.intent_out AS of FROM mench.active_links l WHERE l.intent_in = $1 AND ${to} UNION SELECT l.intent_in, l.intent_out FROM mench.active_links l WHERE l.intent_out = $1 AND ${to}) x
      JOIN mench.active_intents p ON p.id = x.at WHERE p.body IS NOT NULL AND ${has('p.id', 2)} AND NOT ${has('x.of', 3)} AND ${opens(me)} ORDER BY p.id LIMIT 8`, [t.id, [await todo()], await again()]);
    await titled(rows); return rows.length ? { ...t, kin: rows.map(r => ({ h: r.h, title: r.title || '#' + r.h })) } : t;
  }
  /** Where the message a task was made of stands: the conversation of the connection that brought it in, the one with whoever wrote it, or its own page. A task, as its window is told it, with `from`: the key of that conversation (chat), or the intent's hashtag (at) @param {any} me @param {any} t */
  async function from(me, t) {
    if (!me || !t || !t.id || !/(^|\s)\+#/.test(String(t.text || ''))) return t;
    const [m] = await mench.links(q, { with: { p: 'intent_out', u: 'p.entity_creator' }, intent_in: t.id, entity_type: REPLY, entity_in: mench.NONE, entity_out: mench.NONE, if: `${opens(me)} AND NOT EXISTS (SELECT 1 FROM mench.active_links o WHERE o.intent_in = p.id AND o.entity_in = ANY(:x::bigint[]) AND o.entity_type = ${MENTION})`, given: { x: [(await loops()) || 0, (await todo()) || 0] } }, `p.hashtag, p.entity_creator AS creator, u.handle, (SELECT h.hashtag FROM mench.active_links a JOIN mench.active_intents h ON h.id = a.intent_out WHERE a.intent_in = p.id AND a.entity_type = ${REPLY} AND a.entity_in IS NULL AND a.entity_out IS NULL ORDER BY a.id LIMIT 1) AS head`, 'l.id', 1); if (!m) return t;
    const brought = (await conns(me)).some(c => [c.id, ...(c.kin || [])].map(N).includes(N(m.creator)));
    return { ...t, from: brought ? { chat: 'in:' + (m.head || m.hashtag) } : N(m.creator) === N(me.id) ? { at: m.hashtag } : { chat: m.handle } };
  }
  /** The messages of a conversation, each that became a task with it @param {any} me @param {any} r @param {string} key what holds the hashtag of one */
  const told = async (me, r, key) => { const msgs = r && r.ok ? (r.items || []).filter(x => x[key] && (x.type === undefined || x.type === 'msg')) : []; if (!msgs.length) return r; const at = await of(me, msgs.map(x => x[key])); for (const x of msgs) if (at[x[key].toLowerCase()]) x.became = at[x[key].toLowerCase()]; return r; };
  return { make, makeOf, of, told, from, kin, message };
};
Object.assign(module.exports, { begins, written });
