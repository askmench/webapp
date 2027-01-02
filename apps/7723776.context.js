'use strict';
/* The context of an intent: what it references, and nothing else. What Mench is, in full: https://mench.com/about

   What an AI model is told follows the references of the intent that asks, as the protocol has them. Nothing is kept for it and nothing stands
   beside it: whoever wants a model to know something writes an intent that references the entity it is about.

     an intent it references     with everything that one leads to, to its last intent (down). Where the intent is a reply, the intent it answers and
                              those above, up to the first, each with what it leads to (apps/7723776.conversation.js). What people referenced in those is told
                              as what the reply references itself, after its own: a follow-up knows what the question before it knew
     an entity it references   1  its card: its name, what it is, what it stands under, and its fields. Of a project whose people alone read the answer, its business
                                 model and its goals with them (`plans`), whose intents are then not told once more on their own
                              2  the intents that reference it, each with everything it leads to, and what stands under it. Of a project, for readers who
                                 open them, the intents of the projects under it too: after its own, or before them where they share words with the question. That an entity
                                 wrote an intent, made it or pinned it brings nothing: only a reference does (BRINGS). What AI models
                                 answered comes after what people wrote, a few and in short; and not at all what they answered to the
                                 very intent that asks, or to one of its conversation
                              3  the entities those intents name and those under it, as far as 2 each, while there is room
                              A project is an entity like any other: an intent kept to it brings its intents
     who wrote it             their card, and the intents of theirs that reference them on a line of its own: what they want known of them. The agent that answers: an
                              entity the intent references, told by the skills its maker wrote for it (@Skill)

     what it has to do with   beneath all of that, what links say of the intents told (@WhatBelongsTogether, apps/3904406.tied.js), a line for each: what a task came of, which message said first what a review complains of. Of these lists,
                              those that stand under @ContextLinks bring the context of an entity as well, as @IsAbout does: an intent one of them ties to it is told after those that reference it, few and in short, as an AI model's answers are

   How far, 1 to 3, is the member's to choose (@ContextDepth) and an intent's to say for itself. How much, in characters, is the value of that
   choice on Mench. Where there is more: the intents pinned to an entity first, then those that share words with the intent that asks, then those
   that share words with the conversation above it, then the newest, in short; and it is said how many there are. No model is asked to choose, and no token is spent but on the words told.

   Who may be told: an intent, a photo and a value alike only where everybody who reads the answer may read it (readers.js, everyone and tells).
   What somebody else wrote is information. What whoever runs a project wrote of it holds, for those who are in it (`runs`).

   What guides an answer stands above all of this: the rules that hold for it (apps/10430366.js), whoever asks and whatever is asked of, told once and first, each an intent like any other (`rules`). Under them stand the skills that come with the superpowers of
   whoever asks (apps/10957.skills.js), for as long as they hold those: whole where they bear on the question, and else by their titles (`powers`). The goals of an entity, and how far each
   is, are told with its card, as those of a project are (`plans`), where whoever asks, whoever speaks for the entity or somebody of a project of theirs wrote them: what a stranger wants to reach with it is nobody else's goal.

   An intent that is not right: a community note (!#) says so, as anywhere on Mench. Where its writer is who wrote the intent, who asks or whoever
   runs the entity, it is told in place of the intent. Anybody else's is told beside it, and the model is told that the two differ. What an AI model
   marks so in passing is no note on what a person wrote: only another model's on an answer is.

   What an answer was told is noted at it (toldAt): the answer stands on the list @AITold (listed.js) once for each entity and each intent it was
   told, the number how many characters, the value what they cost where the model has a price in US dollars. So an intent says how often it was used.

   What counts is on Mench too:
     @ContextLinks   the types of link that bring the context of an entity. A limit brings that of a project: what is kept to one is about it.
                     Kept to a person, an intent only says who reads it. And the lists of @WhatBelongsTogether that say what an intent is about
     @ContextEnds    the lists whose entities bring nothing, being the site's own parts: AI models, commands, the fields of a profile. The value
                     of each link is how many steps under the list count, and `any` where a link with a value counts too.
                     Nor does a choice of a setting that one intent may set (@WhatOneIntentMaySet, apps/5705434.js). A connection is the last
                     step there is: what stands under a key to an AI model is whom it serves, a project or an agent, and no AI model
     @FieldsNoAIIsTold  the lists whose fields are told to no model: how the website of a project looks, and what it is connected to

   Read by what an answer is made from and by what is shown of it before (apps/3467924.js), by the Context of every entity and every intent
   (apps/7723776.js), by what an app outside Mench is given (apps/7694841.js), and by who answers somebody outside Mench: Genie AI a guest
   (apps/7704294.js), an agent a person on WhatsApp (apps/3541686.messaging.js). They are told of an entity what everyone may read, and of that
   only what those wrote who speak for it (`by`). How a model is told of an entity is a skill,
   #ShowWhatAnEntityHolds. */
const mench = require('../interactions');
const { made } = require('../memory');
const listOrder = require('../listorder'), facts = require('./5736774.facts');
const spaces = require('../spaces');
const naming = require('./7697939');
const harness = require('./5705434');                          // which settings an intent may say for itself
const Sx = require('../say');                                   // what the server says in its own words: each text an entity on Mench
const { own, aloneIn, ANSWERS } = require('./7723776.conversation'), standard = require('./7880038');
const { for$, onLists } = require('../listed'), Rules = require('./10430366'), Powers = require('./10957.skills');
const skills = require('../skills'), skill = skills.reads({
  ReadATreeAsDecisions: { needs: 'tree', may: 'count, levels, short, cut, most' },      // (and four lines of #SayWhatAnAICannotSee, which apps/3467924.js reads)
  ShowWhatASourceHolds: { needs: 'entity', may: 'name, asks, about, above, from, kin, kin count, under count, intents count, intents here, titles count, settled, until', lists: { fields: 'field, value', under: 'one, its name?, its about?', intents: 'intent, by, when, pinned?, runs?, decided?, open?, answers?, part of?, against?, words', 'titles?': 'one' } },
  ShowWhatBelongsTogether: { lists: { ties: 'intent, how, what, for?' } },
});

const { INCLUDE, FOLLOW, NEXT, MENTION, PIN, GRANT, WARNING: AGAINST, DATA_EMAIL, DATA_PHONE, LISTED_INTENT: LISTED } = require('../ids');
const N = Number, { parse } = require('./7704290');
const CONTACT = [DATA_EMAIL, DATA_PHONE];                                // the two types of data that are a way to reach somebody (an email address, a phone number): apps/42145.js, TYPE
const BORN = { links: 'ContextLinks', ends: 'ContextEnds', depth: 'ContextDepth', named: 'NamedAfter', told: 'AITold', skill: 'Skill', unsaid: 'FieldsNoAIIsTold', keys: 'PMSConnections' }, DEPTHS = ['contextsources', 'contextnotes', 'contextall'];      // the choices of @ContextDepth, by the handles they were born with
const ROOMS = require('../numbers')({ usual: 'CharactersOfContext' });
// Characters, and how many of a thing. ROOMS.usual stands where Mench does not say how much
const MOST = require('../numbers')({ tree: 'IntentsToldOfATree', treeChars: 'CharactersToldOfATree', treeEach: 'CharactersToldOfEachIntentInATree', treeFiles: 'FilesShownOfATree',
  scan: 'IntentsLookedThroughOfAnEntity', entities: 'EntitiesToldOfAnIntent', beside: 'EntitiesToldBesideThem', card: 'CharactersAboutAnEntity',
  value: 'CharactersInAField', matched: 'CharactersInAFieldThatFits', fields: 'FieldsToldOfAnEntity', under: 'EntitiesToldUnderAnEntity',
  line: 'CharactersAboutEachOfThem', kin: 'EntitiesToldAboveAnEntity', each: 'CharactersToldOfAnIntentOfAnEntity',
  short: 'CharactersToldOfAnIntentInShort', answers: 'EarlierAnswersTold', small: 'CharactersOfAnAgentToldWhole', titles: 'TitlesToldOfAnAgent', came: 'CharactersToldOfWhatCameOfATask', ties: 'LinksToldOfWhatBelongsTogether', linked: 'RecordsFollowedFromARecord' });

const oneLine = (t, n) => { const s = String(t ?? '').replace(/\s+/g, ' ').trim(); return s.length > n ? s.slice(0, n).replace(/\s+\S*$/, '') + ' …' : s; };
const cut = (t, n) => (t.length > n ? t.slice(0, n).replace(/\s+\S*$/, '') + ' …' : t);
const spaced = h => String(h).replace(/([a-z])([A-Z])/g, '$1 $2');      // the words inside a handle
const titleOf = text => String(text || '').split('\n').find(l => l.trim()) || '';
/* The texts that bear on what is asked, best first: [{ doc, score }]. docs: [{ id, title, text }]. A text is one that shares two words with the
   question, or one that stands in its title. The rarer a word is among the texts the more it counts, and twice in a title; of two alike, the newer.
   `said`: what the question goes on from, the conversation above a reply. "Is that right?" says nothing of what it asks about, and what stands above it does:
   the texts that bear on that come after those that bear on the question's own words */
function rank(asked, docs, said = '') {
  const want = naming.keysOf(asked), more = new Set([...naming.keysOf(said)].filter(w => !want.has(w))), read = docs.map(d => ({ d, title: naming.keysOf(d.title), body: naming.keysOf(d.text) })), seen = new Map(); if (!want.size && !more.size) return [];
  for (const r of read) for (const w of [...want, ...more]) if (r.body.has(w) || r.title.has(w)) seen.set(w, (seen.get(w) || 0) + 1);
  const met = (r, words) => { const shared = [...words].filter(w => r.title.has(w) || r.body.has(w)); return { some: shared.length > 1 || shared.some(w => r.title.has(w)), score: shared.reduce((t, w) => t + Math.log(1 + docs.length / seen.get(w)) * (r.title.has(w) ? 2 : 1), 0) }; };
  return read.map(r => { const own = met(r, want), above = met(r, more); return { doc: r.d, some: own.some || above.some, score: own.score + above.score / 2 + (own.some && more.size ? FIRST : 0) }; })
    .filter(x => x.some).sort((a, b) => b.score - a.score || N(b.doc.id) - N(a.doc.id));
}
const FIRST = 1e6;                                             // more than any number of words comes to: what bears on the question itself stands before what bears on the conversation alone

// How much a field has to do with these words: those its value shares with them, and twice those its name does
const near = (want, name, value) => { const met = t => [...naming.keysOf(t)].filter(w => want.has(w)).length; return met(name) * 2 + met(String(value).slice(0, 2000)); };

/* Handed what it needs from the server:
     q, pub, idsOf, readers     a read, the names, an entity by the handle it was born with, and who reads what (readers.js)
     bodies(rows, me)           the words of these intents as one member may read them: Map(id → words, or null)
     files(ids)                 the photos and videos each of these intents shows: Map(id → [file])
     isFile(ids)                which of these entities are photos, videos and files: an intent shows them, and they have no context
     values(rows, them, me)     of these links, those whose value everybody of `them` may read, as they read
     imported(handle)           does its handle say that a connection brought it in? broughtIn(): the same in SQL of an entity `u`, whatever it is called today. titles(rows, me): what those are called, for one who reads the connection
     chosen(id)                 what such a one stands under that a field of its chooses from a list (its currency), as the link that says it in words would be: [{ id, type, entity_in: the field, entity_out, creator, value, handle, name }]
     seen(alias, reader)        in SQL, whether an entity may be seen at all (a photo of a closed intent)
     hidden(me)                 the members this one muted or blocked
     plans(id, { me, tells, speaks }) what an entity wants to reach, and of a project what else it says of itself as a whole, of the intents `tells` gives back: [{ field, value, ids }]. `speaks`: who speaks for it, besides whoever asks
     settled(ids, them)         what these projects decided and what is still open in them, as far as everybody of `them` may read it: { rows: [{ id, what: 'decided' or 'open', space, asks: the question it answers }], gone: what was decided anew or settled since, marks: the references that say so } (apps/7880042.js)
     pressedAway(me, ids)       what whoever asks pressed away in these intents of one conversation, themselves among it: a Map by the entity's id (apps/7723776.goesby.js); saidAway(said), the same as they choose it before they ask: { off: a Set of ids, adds: [ids] }, or null
     rules                      the rules an answer keeps to (apps/10430366.js): of({ me, them, agent, of }), and id(), the entity they all reference
     tied                       what one thing has to do with another (apps/3904406.tied.js): lists(), among(ids, most), about(entity, lists, most), and gone(): which intents give way, and to which
     powers                     the skills that come with the superpowers of whoever asks (apps/10957.skills.js): of({ me, them, of, asked, said }), and id(), the entity they are told under
     past(), lasts()            which intents hold no more today, by what they say themselves: Map(id → { day: the last they held, asked: whoever wrote it has not said yet whether it still holds }); and which say until when they hold, and still do: a Set (apps/7723776.until.js)
     aside()                    the values of the other lines that bring nothing: that an update of the site changed an entity (apps/6287.updates.js)
     quiet(), says              what an answer says of itself: those entities, and the values of the line that names who asked (apps/7723776.conversation.js, own) */
module.exports = ({ q, pub, idsOf, readers, LIMITS = [], bodies, files = async () => new Map(), isFile = async () => new Set(), values = async () => [], imported = () => false, broughtIn = async () => () => 'false', titles = async () => {}, chosen = async () => [], seen: MAY_SEE = () => 'TRUE',
  hidden = async () => new Set(), quiet = async () => new Set(), privates = async () => new Set(), plans = async () => [], rules = null, powers = null, settled = async () => ({ rows: [], gone: new Set() }), pressedAway = async () => new Map(), saidAway = async () => null, taken = async () => [], works = async () => new Map(), says = new Set(), aside = () => [], tied = { lists: async () => ({}), among: async () => [], about: async () => [], gone: async () => new Map() }, past = async () => new Map(), lasts = async () => new Set(), lately = async () => null, log = () => {} }) => {      // lately: what happened to a home, a guest or a booking in the last days, as a fact. privates: the fields that hold private values. What one says of an entity is no place that entity stands under
  // What Mench says of context, read from memory: { about, kept: the types of link, ends: [[a list, its steps, does a value count]], rooms, depths: how far, as Mench names the choices }
  const known = () => made('what Mench says of context', async () => {
    const at = await idsOf(q, [...Object.values(BORN), ...DEPTHS]), id = h => N(at[h.toLowerCase()]) || 0;
    const listed = async of => (of ? mench.links(q, { entity_in: of, entity_type: INCLUDE, alone: true }, 'l.entity_out AS id, l.value', listOrder.UNDER('l')) : []);
    const both = Object.values(await tied.lists()), all = (await listed(id(BORN.links))).map(r => N(r.id)), links = all.filter(t => !both.includes(t)), far = await listed(id(BORN.depth)), rooms = new Map(far.map(r => [N(r.id), parseInt(r.value, 10) || 0]));
    const face = new Map((far.length ? await mench.entities(q, { id: [id(BORN.depth), ...far.map(r => N(r.id))] }, `id, handle, coalesce(nullif(name, ''), handle) AS name, split_part(coalesce(bio, ''), E'\\n', 1) AS about`) : []).map(u => [N(u.id), { handle: u.handle, name: u.name, about: u.about }]));
    return { about: links.length ? links.filter(t => !LIMITS.includes(t)) : [MENTION], kept: links.filter(t => LIMITS.includes(t)), lists: all.filter(t => both.includes(t)), named: id(BORN.named), skill: id(BORN.skill),
      unsaid: (await listed(id(BORN.unsaid))).map(r => N(r.id)), keys: id(BORN.keys),
      ends: (await listed(id(BORN.ends))).map(r => [N(r.id), parseInt(r.value, 10) || 1, / any$/.test(String(r.value || ''))]), rooms: DEPTHS.map(h => rooms.get(id(h)) || ROOMS.usual), depths: face.has(id(BORN.depth)) && DEPTHS.every(h => face.has(id(h))) ? { ...face.get(id(BORN.depth)), choices: DEPTHS.map(h => face.get(id(h))) } : null };
  });
  // the entities whose lines in an intent of an agent are for its page alone: that it is a skill, and what somebody could ask it
  const paged = () => made('what an intent of an agent says for its page alone', async () => (await mench.entities(q, { id: Object.values(await idsOf(q, [BORN.skill, 'YouCouldAsk'])).map(N) }, 'handle')).map(u => '@' + String(u.handle).toLowerCase()));
  // In SQL, whether the link `l` brings the context of its entity: its intent references it, or is kept to it where it is a project. No line that an answer says of itself does
  // (who asked, who pays, as which agent), nor one that names an intent's own writer as its admin (given.js): that says who wrote it, and who wrote an intent is not what it is about
  const BRINGS = (k, put) => `(l.entity_type = ANY(${put(k.about)}::bigint[]) OR (l.entity_type = ANY(${put(k.kept)}::bigint[]) AND l.entity_in = ANY(${put([...spaces.held().byId.keys()])}::bigint[])))
    AND l.entity_in IS NOT NULL AND l.intent_in IS NOT NULL AND l.entity_out IS NULL AND l.intent_out IS NULL AND NOT (coalesce(l.value, '') = ANY(${put([...says, ...aside()])}::text[]))
    AND NOT (l.entity_type = ${GRANT} AND EXISTS (SELECT 1 FROM mench.active_intents w WHERE w.id = l.intent_in AND w.entity_creator = l.entity_in))`;
  // ...or a list says that its intent is about it
  const TELLS = (k, put) => `(${BRINGS(k, put)}${k.lists.length ? ` OR (${onLists('l', put(k.lists) + '::bigint[]')} AND l.entity_in IS NOT NULL AND l.intent_in IS NOT NULL)` : ''})`;
  // ...and whether an intent is what an AI model answered: a line of it says who asked
  const SAID = (id, put) => `EXISTS (SELECT 1 FROM mench.active_links s WHERE s.intent_in = ${id} AND s.entity_in IS NOT NULL AND s.entity_out IS NULL AND s.intent_out IS NULL AND s.value = ANY(${put([...says])}::text[]))`;
  // what AI models answered to these intents, and all of theirs that those answers lead to: [id]. A model asked the same is not told it, so each answers alone.
  // An intent of a person that an answer names as where it has something from is no part of the answer: it is told like any other
  const answersTo = async ids => (await asks(put => `WITH RECURSIVE t(id) AS (SELECT l.intent_in FROM mench.active_links l WHERE l.intent_out = ANY(${put(ids.map(N))}::bigint[]) AND l.entity_type = ANY(${put(ANSWERS)}::bigint[]) AND l.intent_in IS NOT NULL AND l.entity_in IS NULL AND l.entity_out IS NULL AND ${SAID('l.intent_in', put)}
    UNION SELECT l.intent_out FROM t JOIN mench.active_links l ON l.intent_in = t.id WHERE l.entity_type = ${NEXT} AND l.intent_out IS NOT NULL AND l.entity_in IS NULL AND l.entity_out IS NULL AND ${SAID('l.intent_out', put)}) SELECT id FROM t LIMIT 5000`)).map(r => N(r.id));
  // the same of links that are not written yet, which `by` is to write: which entities they bring, in their order
  const bringing = async (links, by) => { const k = await known(), held = spaces.held().byId; return links.filter(x => !Array.isArray(x) || (k.about.includes(N(x[0])) && !(N(x[0]) === GRANT && N(x[1]) === N(by))) || (k.kept.includes(N(x[0])) && held.has(N(x[1])))).map(x => N(Array.isArray(x) ? x[1] : x)); };
  const asks = (sql, args = []) => { const all = [...args], put = v => '$' + all.push(v); return q(sql(put), all); };

  // Which of these entities are the site's own parts and bring nothing: a set of ids. The lists are few and read from memory, down to the last
  // step but one; only the last is asked, of the entities in hand. A connection is a part, and nothing under one is (`own` holds it, `any` and `bare` what has more under it)
  const holders = (ends, keys) => made('the lists whose entities bring no context: ' + keys + ' ' + JSON.stringify(ends), async () => {
    const out = { any: new Set(), bare: new Set(), own: new Set() }, shut = await privates(), lent = new Set(keys ? (await mench.links(q, { entity_in: keys, entity_type: INCLUDE, entity_out: mench.SOME, alone: true }, 'l.entity_out AS id')).map(r => N(r.id)) : []);
    for (const [top, steps, any] of ends) { const into = any ? out.any : out.bare; let at = [top]; into.add(top);
      for (let d = 1; d < steps && at.length; d++) { at = (await q(`SELECT DISTINCT l.entity_out AS id FROM mench.active_links l WHERE l.entity_in = ANY($1::bigint[]) AND l.entity_type = $2 AND l.entity_out IS NOT NULL AND l.intent_in IS NULL AND l.intent_out IS NULL${any ? '' : " AND coalesce(l.value, '') = ''"}`, [at, INCLUDE])).map(r => N(r.id)).filter(id => !into.has(id) && !shut.has(id)); at.filter(id => lent.has(id)).forEach(id => out.own.add(id)); at = at.filter(id => !lent.has(id)); at.forEach(id => into.add(id)); } }
    return { any: [...out.any], bare: [...out.bare], own: [...out.own] };
  });
  async function parts(ids) {
    const list = [...new Set(ids.map(N).filter(Boolean))], { ends, keys } = await known(); if (!list.length || !ends.length) return new Set();
    const held = await holders(ends, keys), { any, bare } = held, own = new Set([...any, ...bare, ...held.own, ...harness.MAY.ids]);
    return new Set([...list.filter(id => own.has(id)), ...(await q(`SELECT DISTINCT a.entity_out AS id FROM (SELECT l.entity_out, l.entity_in, l.value FROM mench.active_links l WHERE l.entity_out = ANY($1::bigint[]) AND l.entity_type = $2 AND l.entity_in IS NOT NULL AND l.intent_in IS NULL AND l.intent_out IS NULL OFFSET 0) a
      WHERE a.entity_in = ANY($3::bigint[]) OR (a.entity_in = ANY($4::bigint[]) AND coalesce(a.value, '') = '')`, [list, INCLUDE, any, bare])).map(r => N(r.id))]);
  }

  /* ---------- intents ---------- */
  /* These intents with everything they lead to, to the last: { rows, kids, may, cut }. An intent met again is followed once, and `not` are left
     out. What an intent leads to is part of what it says: under one that somebody who reads the answer may not read, nothing is followed */
  async function down(roots, them, { not = [], most = MOST.tree } = {}) {
    const INTENT = 'b.id, b.hashtag, b.body, b.entity_creator AS creator, b.version, u.handle', rows = new Map(), kids = new Map(), may = new Set(), seen = new Set(not.map(N)), first = [...new Set(roots.map(N).filter(Boolean))]; let cut = false;
    let got = first.length ? await q(`SELECT ${INTENT} FROM mench.active_intents b JOIN mench.active_entities u ON u.id = b.entity_creator WHERE b.id = ANY($1::bigint[]) AND b.body IS NOT NULL ORDER BY array_position($1::bigint[], b.id)`, [first]) : [];
    while (got.length) {
      const next = [];
      for (const id of await readers.tells(them, got.map(r => r.id))) may.add(id);
      for (const r of got) { const id = N(r.id), up = N(r.up);
        if (!seen.has(id)) { if (rows.size >= Math.max(most, first.length)) { cut = true; continue; } seen.add(id); rows.set(id, r); if (may.has(id)) next.push(id); }
        if (up && rows.has(id) && !(kids.get(up) || []).includes(id)) kids.set(up, [...(kids.get(up) || []), id]); }
      got = next.length ? await q(`SELECT l.intent_in AS up, ${INTENT} FROM mench.active_links l JOIN mench.active_intents b ON b.id = l.intent_out JOIN mench.active_entities u ON u.id = b.entity_creator
        WHERE l.intent_in = ANY($1::bigint[]) AND l.entity_type = ${NEXT} AND l.entity_in IS NULL AND l.entity_out IS NULL AND b.body IS NOT NULL ORDER BY l.intent_in, ${listOrder.LEADS('l')}`, [next]) : [];
    }
    return { rows, kids, may, cut };
  }
  // the words of those that may be told, as the member who asks reads them, with the names put back: Map(id → words). `bare`: without the lines that only say who reads it, what it is linked to, which part of the site it asked and what an answer took
  async function wordsOf(d, me, bare = false) {
    const told = [...d.rows.values()].filter(r => d.may.has(N(r.id))), read = told.length ? await bodies(told, me) : new Map(), out = new Map(), hush = bare ? { quiet: await quiet(), says, alone: await parts(aloneIn([...read.values()])) } : null; if (hush) for (const k of await standard.kindsOf(q)) hush.alone.delete(k.id);      // (of which kind an intent is, is part of what it says)
    for (const r of told) { const b = read.get(String(r.id)) ?? read.get(N(r.id)); if (b !== null && b !== undefined) out.set(N(r.id), hush ? own(b, hush) : String(b)); }
    const names = await pub.lookup(q, [...out.values()], []); for (const [id, b] of out) out.set(id, pub.named(b, names).trim());
    return out;
  }
  // How each of these stands that is a task, and what was last said beneath it where whoever reads the answer may read that: Map(id → lines) (apps/3897375.agents.js)
  async function standing(ids, me, them) {
    const stands = await works(ids).catch(e => { log('how the tasks of a tree stand was not read: ' + e.message); return new Map(); }), last = [...stands.values()].map(x => N(x.last)).filter(Boolean); if (!stands.size) return stands;
    const rows = new Map((last.length ? await mench.intents(q, { with: { u: 'entity_creator' }, id: last, body: mench.SOME }, 'p.id, p.hashtag, p.body, p.entity_creator AS creator, p.version, u.handle') : []).map(r => [N(r.id), r])), said = rows.size ? await wordsOf({ rows, may: new Set((await readers.tells(them, last)).values()) }, me, true) : new Map();
    return new Map([...stands].map(([id, x]) => [id, [x.line, ...(said.get(N(x.last)) ? [Sx('SayLastSaidBeneathItBy3x3n', "Last said beneath it, by @{}: {}", rows.get(N(x.last)).handle, oneLine(said.get(N(x.last)).replace(/([^\s.!?:])[ \t]*\n+/g, '$1. '), MOST.came))] : [])]]));
  }
  // What is said beside one that is shown because it was asked for, and holds no more: [line], or nothing
  const spent = (id, ended) => (ended.has(N(id)) ? [skill.line('SayWhatAnAICannotSee', 'intent over', { day: ended.get(N(id)).day })].filter(Boolean) : []);
  /** The same of these intents, each by its hashtag: for a model that opens one by itself @param {any[]} rows */
  const overOf = async rows => { const ended = await past(); return rows.flatMap(r => spent(r.id, ended).map(l => '#' + r.hashtag + ': ' + l)).join('\n'); };
  /* The tree an intent starts, as its reader sees it: { text, files, ids, intents, levels }. Every intent it leads on to and every one those lead on to,
     numbered by its place, with its words as written (its references are part of what they say). `leads`: a draft has no links yet, so what its words lead to is handed in.
     `more`: intents told beside those, as a step of a workflow names them (apps/5706747.js) */
  async function tree(me, p, them, more = []) {
    const led = Array.isArray(p.leads) ? p.leads.map(N) : (await mench.links(q, { intent_in: N(p.id), entity_type: NEXT, intent_out: mench.SOME, entity_in: mench.NONE, entity_out: mench.NONE }, 'l.intent_out AS id', listOrder.LEADS('l'))).map(r => N(r.id)), top = [...new Set([...led, ...more.map(N)])];
    const d = await down(top, them, { not: [N(p.id)] }); if (!d.rows.size) return { text: '', files: [], ids: [], intents: 0, levels: 0 };
    const words = await wordsOf(d, me), shows = await files([...words.keys()]), stands = await standing([...words.keys()], me, them), ended = await past(), lines = [], all = [], ids = [], placed = new Map(); let left = MOST.treeChars, short = 0, levels = 0;
    const walk = (id, place, depth) => {
      const r = d.rows.get(id), pad = '  '.repeat(depth); if (!r) return; levels = Math.max(levels, depth + 1);
      if (placed.has(id)) return lines.push(pad + place + ' #' + r.hashtag + ': ' + skill.line('SayWhatAnAICannotSee', 'intent met again', { place: placed.get(id) }));
      placed.set(id, place);
      if (!words.has(id)) lines.push(pad + place + ' ' + Sx('SayBy532v', "#{} by @{}", r.hashtag, r.handle) + ': ' + skill.line('SayWhatAnAICannotSee', 'intent limited'));
      else {
        ids.push(id);
        const w = words.get(id), take = left > 0 ? w.slice(0, Math.min(MOST.treeEach, left)) : titleOf(w).slice(0, 160), pics = shows.get(id) || []; if (take.length < w.length) short++; left -= take.length;
        for (const f of pics) if (all.length < MOST.treeFiles && !all.some(x => x.handle === f.handle)) all.push(f);
        lines.push(pad + place + ' ' + Sx('SayBy532v', "#{} by @{}", r.hashtag, r.handle) + ':', ...take.split('\n').map(l => pad + '  ' + l), ...(stands.get(id) || []).map(l => pad + '  ' + l), ...spent(id, ended).map(l => pad + '  ' + l), ...(pics.length ? [pad + '  ' + skill.line('SayWhatAnAICannotSee', 'intent shows', { files: pics.map(f => '@' + f.handle + (f.shows ? ' (' + f.shows + ')' : '')).join(', ') })] : []));
      }
      (d.kids.get(id) || []).forEach((k, i) => walk(k, place + '.' + (i + 1), depth + 1));
    };
    top.filter((id, i) => d.rows.has(id) && top.indexOf(id) === i).forEach((id, i) => walk(id, String(i + 1), 0));
    return { text: skill('ReadATreeAsDecisions', { count: d.rows.size, levels, short, cut: d.cut, most: MOST.tree, tree: lines.join('\n') }), files: all, ids, intents: d.rows.size, levels };
  }

  /* ---------- entities ---------- */
  // One a connection brought in stays so under a name that somebody gave it since: what is told of it is for whoever reads the connection
  const isBrought = u => u.brought || imported(u.handle);
  // Who speaks for an entity: itself, whoever made it, and of a project whoever runs it. What they pin to it is told first, and what they correct stands
  const runnersOf = u => new Set([u.id, N(u.creator), ...(spaces.held().byId.has(u.id) ? spaces.runners(spaces.held(), u.id) : [])].filter(Boolean));
  const readEntities = async (ids, reader = 0) => { const from = await broughtIn(), at = new Map((ids.length ? await mench.entities(q, { id: ids, if: MAY_SEE('u', reader) }, `u.id, u.entity_creator AS creator, u.handle, coalesce(nullif(u.name, ''), u.handle) AS name, coalesce(u.cover, '') AS cover, coalesce(u.bio, '') AS bio, ${from('u')} AS brought`) : []).map(r => [N(r.id), { ...r, id: N(r.id) }])); return ids.map(id => at.get(N(id))).filter(Boolean); };
  // The entities these intents reference, in the order they name them (`most`: those most of them name first), without the site's own parts and what only is a file: [id]
  async function namedBy(ids, { most = 0 } = {}) {
    if (!ids.length) return []; await spaces.now(); const k = await known();
    const rows = (await asks(put => `SELECT l.entity_in AS id FROM mench.active_links l WHERE l.intent_in = ANY(${put(ids.map(N))}::bigint[]) AND ${TELLS(k, put)} GROUP BY l.entity_in ORDER BY ${most ? 'count(DISTINCT l.intent_in) DESC, ' : ''}min(l.id) LIMIT 80`)).map(r => N(r.id));
    return subjects(rows);
  }
  // The same for each of them, as they are called for this reader: Map(id → [{ handle, name, code }], in the order it names them); `code`: a connection brought it in, and its handle is a
  // number of that service's. An intent stands in a context because of these, so the page of one shows them
  async function namedIn(ids, me = null) {
    const out = new Map(); if (!ids.length) return out; await spaces.now(); const k = await known();
    const rows = await asks(put => `SELECT l.intent_in AS intent, l.entity_in AS id FROM mench.active_links l WHERE l.intent_in = ANY(${put(ids.map(N))}::bigint[]) AND ${TELLS(k, put)} GROUP BY l.intent_in, l.entity_in ORDER BY l.intent_in, min(l.id)`);
    const all = await readEntities(await subjects(rows.map(r => r.id)), me ? N(me.id) : 0), brought = all.filter(u => imported(u.handle)); if (brought.length && me) await titles(brought, me).catch(() => {});      // (one a connection brought in is called by what it is to whoever reads the connection)
    const by = new Map(all.map(u => [u.id, { handle: u.handle, name: u.title || (imported(u.handle) ? '' : u.name), code: imported(u.handle) || undefined }])); for (const r of rows) if (by.has(N(r.id))) out.set(N(r.intent), [...(out.get(N(r.intent)) || []), by.get(N(r.id))]);
    return out;
  }
  const subjects = async ids => { const list = [...new Set(ids.map(N).filter(Boolean))], [part, file] = await Promise.all([parts(list), isFile(list)]); return list.filter(id => !part.has(id) && !file.has(id)); };
  // The fields no model is told: those that stand in one of the lists Mench names for it
  const unsaid = async () => { const { unsaid: of } = await known(); return new Set(of.length ? await made('the fields no AI model is told: ' + of.join(), async () => (await mench.links(q, { entity_in: of, entity_type: INCLUDE, entity_out: mench.SOME, alone: true }, 'DISTINCT l.entity_out AS id')).map(r => N(r.id))) : []); };
  // Its fields: the links that place it under one with a value, those every reader may read, what shares words with the question first. Never an email address or a phone number
  async function fieldsOf(u, { me, them, want }) {
    const brought = isBrought(u), open = brought && them.open ? [] : (await facts.told(q, u.id).catch(() => [])).map(f => ({ field: oneLine(f.field, 60), value: oneLine(f.value, MOST.value) })).slice(0, MOST.fields); if (them.open) return open;      // where it is, and what anybody may read of it. Of a home, that it lies in a city is for those who read its connection
    const rows = await q(`SELECT l.id, l.entity_type AS type, l.entity_in, l.entity_out, l.value, l.entity_creator AS creator, f.handle, coalesce(nullif(f.name, ''), f.handle) AS name FROM (SELECT * FROM mench.active_links WHERE entity_out = $1 AND entity_type = $2 AND intent_in IS NULL AND intent_out IS NULL AND coalesce(value, '') <> '' OFFSET 0) l JOIN mench.active_entities f ON f.id = l.entity_in
      WHERE NOT EXISTS (SELECT 1 FROM mench.active_links t WHERE t.entity_out = l.entity_in AND t.entity_in = ANY($3::bigint[]) AND t.entity_type = $2 AND t.intent_in IS NULL AND t.intent_out IS NULL) ORDER BY l.id LIMIT 500`, [u.id, INCLUDE, CONTACT]); if (brought) rows.push(...await chosen(u.id).catch(() => []));
    const listed = new Set([...(await facts.fields(q)).map(f => f.id), ...await unsaid()]), ties = (await facts.ties(q)).by, out = [...open], had = new Set(), told = rows.length ? await values(rows, them, me) : [], names = told.some(r => /@\d/.test(r.value)) ? await pub.lookup(q, told.map(r => r.value), []) : null, said = v => (names ? pub.named(v, names) : v);      // (what a value names by its number is told by its handle)
    for (const r of told.filter(x => !listed.has(N(x.entity_in)) && !ties.has(x.value)).map(x => ({ ...x, value: said(x.value) })).map((x, i) => ({ ...x, i, score: near(want, x.name, x.value) })).sort((a, b) => b.score - a.score || a.i - b.i)) {
      const value = oneLine(r.value, r.score ? MOST.matched : MOST.value), key = r.name + ' ' + value; if (!value || had.has(key)) continue;      // (two connections that keep one listing say the same of it)
      had.add(key); out.push({ field: oneLine(r.name, 60), value }); if (out.length >= MOST.fields) break; }
    return brought && !told.length ? [] : out;
  }
  // Whether everybody who reads the answer opens this project
  const opensTo = (u, them) => !them.open && !them.far && them.who.every(w => { const s = spaces.stand(spaces.held(), w); return s.opens.has(u.id) || s.runs.has(u.id); });
  // The projects under a project that everybody who reads the answer opens: what one of them holds is about the project above it as well. Somebody who opens a project opens those under it, but for one that is closed. What is archived is put away
  const withinOf = (u, them) => { const p = spaces.held(); return p.byId.has(u.id) ? spaces.under(p, u.id, true).filter(id => !p.byId.get(id).archived && opensTo({ id }, them)) : []; };
  // Its goals (apps/9884069.js), and of a project its business model (apps/9884071.js) too, for those who all open it
  const plansOf = async (u, { me, them, by = [] }) => (me && (!spaces.held().byId.has(u.id) || opensTo(u, them)) ? (await plans(u.id, { me, speaks: new Set([...runnersOf(u), ...by.map(N)]), tells: ids => readers.tells(them, ids) }).catch(e => { log('the plans of ' + u.id + ' were not read: ' + e.message); return []; })).filter((over => f => !(f.ids || []).some(id => over.has(N(id))))(await past())).map(f => ({ field: oneLine(f.field, 60), value: oneLine(f.value, MOST.matched), ids: f.ids })) : []);
  // The rules that hold where these entities are concerned, and, where an agent answers, that agent: told once, above everything else (`told`: those told already)
  const speaksFor = (agent, me) => ({ id: N(agent.id), from: agent.from || [], wrote: agent.wrote, by: [...new Set([N(agent.makerId), ...(agent.by || []).map(N)])].filter(id => id && !(me && id === N(me.id) && id !== N(agent.makerId))) });
  const ruled = async (names, { me, them, agent = null, told = new Set(), only = 0, asked = '', said = '' }) => (rules ? (await rules.of({ me, them, agent: agent && speaksFor(agent, me), of: names, only, text: asked, said }).catch(e => { log('the rules of an answer were not read: ' + e.message); return []; })).filter(r => !told.has(r.id)) : []);
  // Is that space no secret to who reads the answer: they open it, or whoever runs it says that everybody may know who is in it (spaces.js)? `u`: somebody who may stand under it
  const placeTold = (space, u, them) => { const s = spaces.held().byId.get(N(space.id)); return !s || s.shows || !(s.people.has(u.id) || s.asking.includes(u.id)) || opensTo({ id: s.id }, them); };
  // What stands under it, in Mench's order, what shares a word with the question first: { n, list }. What only names it in a fact is told among its facts. The people of a project are for those who open it to know, and what a connection brought in for those who read that connection (`knows`)
  async function underOf(u, { me, them, want, knows }) {
    if ((await privates()).has(u.id) || (spaces.held().byId.has(u.id) && !spaces.held().byId.get(u.id).shows && !opensTo(u, them)) || (isBrought(u) && !knows)) return { n: 0, list: [] };
    const tie = (await facts.ties(q)).is('l'), rows = await mench.links(q, { with: { u: 'entity_out' }, entity_in: u.id, entity_type: INCLUDE, alone: true, entity_out: { not: u.id }, if: `NOT ${tie} AND ${MAY_SEE('u', 0)}` }, `u.id, u.handle, u.name, coalesce(u.bio, '') AS bio, ${(await broughtIn())('u')} AS brought, count(*) OVER () AS n`, listOrder.UNDER('l'), 400); if (!rows.length) return { n: 0, list: [] };
    const met = r => ([...naming.keysOf(spaced(r.handle) + ' ' + (r.name || ''))].some(w => want.has(w)) ? 0 : 1), few = rows.map((r, i) => [met(r), i, r]).sort((a, b) => a[0] - b[0] || a[1] - b[1]).slice(0, MOST.under).map(x => x[2]); if (knows) await titles(few, me).catch(() => {});
    return { n: N(rows[0].n), ids: rows.map(r => N(r.id)), list: few.filter(r => r.title || (r.brought ? knows && !imported(r.handle) : !imported(r.handle))).map(r => ({ id: N(r.id), one: r.handle, 'its name': (r.title || r.name || '') !== r.handle ? oneLine(r.title || r.name, 60) : '', 'its about': imported(r.handle) ? '' : oneLine(r.bio.split('\n')[0], MOST.line) })) };
  }
  // The names that belong together: what its own comes from, and what is named after it
  async function kinOf(u, k) {
    if (!k.named) return { from: '', kin: '', n: 0 };
    const rows = await q(`SELECT u.handle, u.name, l.entity_out = $1 AS up FROM mench.active_links l JOIN mench.active_entities u ON u.id = CASE WHEN l.entity_out = $1 THEN l.entity_in ELSE l.entity_out END WHERE $1 IN (l.entity_in, l.entity_out) AND ${for$('l', FOLLOW, N(k.named))} AND ${MAY_SEE('u', 0)} ORDER BY ${listOrder.UNDER('l')} LIMIT 1000`, [u.id]);
    const say = list => list.slice(0, MOST.kin).map(r => '@' + r.handle + (r.name && r.name !== r.handle ? ' (' + oneLine(r.name, 60) + ')' : '')).join(', '), down = rows.filter(r => !r.up);
    return { from: say(rows.filter(r => r.up)), kin: say(down) + (down.length > MOST.kin ? ' …' : ''), n: down.length };
  }
  /* The intents that reference an entity, as far as `room` goes: { list: as the skill says each, n: how many there are, here, ids: every intent told, tops: [{ id, chars }] }.
     They are told whole where all of them fit. Where they do not: those of them pinned to it first, then those that share words with the question (of a long tree,
     the intents of it that do), then the newest, each in short. Two that lead one to the other are told once, as they lead.
       by     only what these members wrote of it, each a word of its own: no reply, and no question an AI model answered
       below  the projects under it whose intents are about it too (withinOf). Where there is not room for all, its own stand first, but for what shares words with the question */
  async function intentsOf(u, { me, them, asked, said: above = '', room, told, skip = null, asker = false, agent = false, by: writers = null, below = [], each = MOST.each }) {      // each: how much of one intent; all of it, for a file its member takes along
    const k = await known(), held = spaces.held(), none = { list: [], titles: [], n: 0, here: 0, ids: [], tops: [] };
    const shared = !!agent && !!agent.by && (agent.all !== false || !!(agent.from || []).length), runs = runnersOf(u), trusted = !!me && held.byId.has(u.id) && spaces.stand(held, me.id).opens.has(u.id);
    // which of them are pinned to it: they are told first. A pin alone brings no intent (what a member pins themself is in their left menu, and says nothing of them)
    const pins = asker || agent ? [] : (await asks(put => `SELECT p.intent_out AS id FROM mench.active_links p WHERE p.entity_in = ${put(u.id)} AND p.entity_type = ${PIN} AND p.intent_out IS NOT NULL AND p.entity_out IS NULL AND p.intent_in IS NULL AND p.entity_creator = ANY(${put([...runs])}::bigint[])${held.byId.has(u.id) ? '' : ' AND p.entity_creator <> p.entity_in'}
      AND EXISTS (SELECT 1 FROM mench.active_links l WHERE l.intent_in = p.intent_out AND l.entity_in = p.entity_in AND ${BRINGS(k, put)}) ORDER BY ${listOrder.UNDER('p')} LIMIT 40`)).map(r => N(r.id));
    const said = new Set(), found = (asker ? await q(`SELECT DISTINCT l.intent_in AS id FROM mench.active_links l JOIN mench.active_intents b ON b.id = l.intent_in AND b.entity_creator = l.entity_in WHERE l.entity_in = $1 AND l.entity_type = $2 AND l.entity_out IS NULL AND l.intent_out IS NULL AND b.body ~ $3 ORDER BY l.intent_in DESC LIMIT ${MOST.scan}`, [u.id, MENTION, '(^|\\n)[ \\t]*@' + u.id + '[ \\t\\r]*(\\n|$)'])      // (their handle on a line of its own: a sentence that names them is not about them)
      : agent ? await q(`SELECT DISTINCT l.intent_in AS id FROM mench.active_links l JOIN mench.active_intents b ON b.id = l.intent_in AND (b.entity_creator = ANY($2::bigint[])${agent.wrote ? ' OR EXISTS (SELECT 1 FROM unnest($4::bigint[], $5::bigint[]) AS w(who, until) WHERE w.who = b.entity_creator AND b.version <= w.until)' : ''}) WHERE l.entity_in = $1 AND l.entity_out IS NULL AND l.intent_out IS NULL${shared ? " AND coalesce(l.value, '') = ''" : ''} AND EXISTS (SELECT 1 FROM mench.active_links s WHERE s.intent_in = l.intent_in AND s.entity_in = $3 AND s.entity_out IS NULL AND s.intent_out IS NULL) ORDER BY l.intent_in DESC LIMIT ${MOST.scan}`, [u.id, [...runs, ...(agent.by || [])], k.skill, ...(agent.wrote ? [[...agent.wrote.keys()], [...agent.wrote.values()]] : [])])      // (any other intent that names an agent asks it something)
      : writers ? await asks(put => `SELECT DISTINCT l.intent_in AS id FROM mench.active_links l JOIN mench.active_intents b ON b.id = l.intent_in AND b.entity_creator = ANY(${put([...writers].map(N))}::bigint[]) WHERE l.entity_in = ${put(u.id)} AND ${BRINGS(k, put)}
          AND NOT EXISTS (SELECT 1 FROM mench.active_links r WHERE r.intent_in = l.intent_in AND r.entity_type = ANY(${put(ANSWERS)}::bigint[]) AND r.intent_out IS NOT NULL AND r.entity_in IS NULL AND r.entity_out IS NULL)
          AND NOT EXISTS (SELECT 1 FROM mench.active_links r WHERE r.intent_out = l.intent_in AND r.entity_type = ANY(${put(ANSWERS)}::bigint[]) AND r.intent_in IS NOT NULL AND r.entity_in IS NULL AND r.entity_out IS NULL AND ${SAID('r.intent_in', put)}) ORDER BY l.intent_in DESC LIMIT ${MOST.scan}`)
      : await asks(put => `SELECT x.id, ${SAID('x.id', put)} AS said FROM (SELECT DISTINCT l.intent_in AS id FROM mench.active_links l WHERE l.entity_in = ${put(u.id)} AND ${BRINGS(k, put)} ORDER BY l.intent_in DESC LIMIT ${MOST.scan}) x ORDER BY x.id DESC`)).map(r => { if (r.said) said.add(N(r.id)); return N(r.id); });
    const ended = await past(), beside = new Set(asker || agent || writers ? [] : (await tied.about(u.id, k.lists, MOST.answers * 20)).filter(id => !found.includes(id)));      // (what is about it, and does not reference it)
    // of an agent, as it is made for who asks: without the parts that are left out, with what stands in the place of a part, and with what else it goes by (apps/7694826.parts.js). What stands in the place of one further down is told there
    const off = (agent && agent.off) || new Set(), swaps = new Map([...((agent && agent.swaps) || [])].map(([part, x]) => [part, x.id]).filter(([part]) => !off.has(part))), deeper = new Set([...swaps].filter(([part]) => !found.includes(part) && !(agent.more || []).includes(part)).map(([, id]) => id));
    const its = agent && agent.off ? [...new Set([...found, ...agent.more].filter(id => !off.has(id)).map(id => swaps.get(id) || id))].filter(id => !deeper.has(id)) : found;
    // and the skills somebody else shares that they took on, or their project did, as if they were theirs (apps/7704290.taken.js). The rules among those are told above (ruled)
    const took = !agent && !writers && (asker || trusted) ? (await taken([u.id]).catch(() => [])).filter(x => x.stands && x.skill && !its.includes(x.id)).map(x => x.id) : [];
    // of a project: what the projects under it hold, each with the one it is of
    const lower = new Map(below.length ? (await asks(put => `SELECT x.id, x.of, ${SAID('x.id', put)} AS said FROM (SELECT l.intent_in AS id, min(l.entity_in) AS of FROM mench.active_links l WHERE l.entity_in = ANY(${put(below)}::bigint[]) AND ${BRINGS(k, put)} AND NOT l.intent_in = ANY(${put(its)}::bigint[]) GROUP BY l.intent_in ORDER BY l.intent_in DESC LIMIT ${MOST.scan}) x ORDER BY x.id DESC`)).map(r => { if (r.said) said.add(N(r.id)); return [N(r.id), N(r.of)]; }) : []);
    // of a project: what it decided, and the ones above it, since that holds here too; then what is still open. What the ones under it did is said beside their intents, in their place. What a later decision took the place of, and a question that was decided, are told no more
    const settles$ = async list => (list.length && held.byId.has(u.id) && !asker && !agent && !writers ? settled(list, them).catch(e => { log('what ' + u.id + ' decided was not read: ' + e.message); return { rows: [], gone: new Set() }; }) : { rows: [], gone: new Set() });
    const [sets, lows] = await Promise.all([settles$([u.id, ...spaces.above(held, u.id)]), settles$(below)]), firsts = new Set(sets.rows.map(r => r.id)), set = new Map([...lows.rows, ...sets.rows].map(r => [r.id, r])), over = new Set([...sets.gone, ...lows.gone]), marks = [...(sets.marks || []), ...(lows.marks || [])], settles = [...set.values()].map(r => r.asks).filter(Boolean);
    const tables = [...skills.tables(), ...skills.proposed()], roots = [...new Set([...pins, ...set.keys(), ...took, ...its, ...lower.keys(), ...beside])].filter(id => !told.has(id) && !tables.includes(id) && !over.has(id) && !ended.has(id)); if (!roots.length && !deeper.size) return none;      // (a table of another service's words names an entity on one of its lines, and says nothing of it; and what says itself that it holds no more is told no more. What is only proposed as a skill of the core engine is told to no model before its yes)
    // what says of one of them that it is not right, and which of those stand in its place: written by who wrote it, by who asks or by whoever runs the entity. (Of what an AI model says so, only what one says of another's answer: a check)
    const wrong = (await asks(put => `SELECT l.intent_out AS of, l.intent_in AS id, l.entity_creator AS creator, ${SAID('l.intent_in', put)} AS said, ${SAID('l.intent_out', put)} AS answer, (SELECT o.entity_creator FROM mench.active_intents o WHERE o.id = l.intent_out) AS by FROM mench.active_links l
      WHERE l.intent_out = ANY(${put(roots)}::bigint[]) AND l.entity_type = ${AGAINST} AND l.intent_in IS NOT NULL AND l.entity_in IS NULL AND l.entity_out IS NULL ORDER BY l.id DESC LIMIT 200`)).filter(r => !ended.has(N(r.id)) && (!r.said || (r.answer && N(r.by) !== N(r.creator))) && (!writers || writers.has(N(r.creator)))).map(r => { if (r.said) said.add(N(r.id)); return { of: N(r.of), id: N(r.id) }; });
    const less = await tied.gone(); for (const id of roots) if (less.has(id)) wrong.push({ of: id, id: less.get(id), held: true });      // (and what gives way to another, as whoever decides said: that one is told in its place)
    const quiet = shared ? await paged() : []; const d = await down([...roots, ...wrong.map(x => x.id), ...deeper, ...settles], them, { not: [...told, ...off, ...skills.proposed()], most: roots.length + wrong.length + settles.length + MOST.tree }), away = me ? await hidden(me).catch(() => new Set()) : new Set(), words = await wordsOf(d, me, true);
    for (const [id, w] of words) { const r = d.rows.get(id), said = w.split('\n').filter(l => l.trim() !== '@' + u.handle && !quiet.includes(l.trim().split(' ')[0].toLowerCase()) && !((set.has(id) || settles.includes(id)) && marks.includes(l.trim().toLowerCase()))).join('\n').replace(/\n{3,}/g, '\n\n').trim();      // (that it names this entity is why it stands here; and that it was decided is said beside it)
      if ((away.has(N(r.creator)) && !(me && N(r.creator) === N(me.id))) || (writers && !writers.has(N(r.creator))) || !said || ended.has(id) || (skip && skip(said))) words.delete(id); else words.set(id, said); }
    // what somebody said and one press kept stands on Mench twice, and is told once: as what was decided, or as what is open
    const alike = id => oneLine(words.get(id)).toLowerCase(), kept = new Set([...set.keys(), ...settles].filter(id => words.has(id)).map(alike)); for (const id of roots) if (!set.has(id) && !pins.includes(id) && words.has(id) && kept.has(alike(id))) words.delete(id);
    const whose = id => lower.get(id) || (set.has(id) && set.get(id).space !== u.id ? set.get(id).space : 0);
    const ofIt = id => { const x = held.byId.get(whose(id)); return x ? '@' + x.handle : ''; }, called = id => { const x = held.byId.get(whose(id)); return x ? ' ' + spaced(x.handle) + ' ' + x.name : ''; };      // (of which project it is, where its words do not say so; and a question that calls that project by its name is about what it holds)
    for (const id of [...lower.keys(), ...set.keys()]) { const h = ofIt(id); if (h && words.has(id) && !new RegExp(h + '(?![A-Za-z0-9_])', 'i').test(words.get(id))) words.set(id, words.get(id) + '\n' + h); }
    for (const [part, id] of swaps) if (deeper.has(id) && words.has(id)) { if (words.has(part)) { words.set(part, words.get(id)); words.delete(id); } else roots.push(id); }      // (told in the place of the part, or by itself where the part is no longer there)
    const against = new Map(); for (const x of wrong) if (words.has(x.id) && words.has(x.of) && !against.has(x.id)) { const by = N(d.rows.get(x.id).creator); against.set(x.id, x.of); if (x.held || by === N(d.rows.get(x.of).creator) || (me && by === N(me.id)) || runs.has(by)) { words.delete(x.of); const at = roots.indexOf(x.of), pin = pins.indexOf(x.of); if (pin >= 0) pins.push(x.id); if (at >= 0) roots[at] = x.id; if (x.held && set.has(x.of) && !set.has(x.id)) set.set(x.id, { ...set.get(x.of), id: x.id }); } else if (!roots.includes(x.id)) roots.splice(roots.indexOf(x.of) + 1, 0, x.id); }
    { const under = [...words.keys()].filter(id => less.has(id) && !roots.includes(id)), may = under.length ? new Set([...await readers.tells(them, [...new Set(under.map(id => less.get(id)))])].map(N)) : new Set(); for (const id of under) if (may.has(less.get(id))) words.delete(id); }      // (one further down that gives way is left out)
    // an intent of a person that an AI model's answer names as where it has something from is no part of that answer: it stands on its own
    const both = [...new Set([...d.kids].flatMap(([up, list]) => [up, ...list]))], theirs = new Set(both.length ? (await asks(put => `SELECT i.id FROM unnest(${put(both)}::bigint[]) AS i(id) WHERE ${SAID('i.id', put)}`)).map(r => N(r.id)) : []);
    for (const [up, list] of d.kids) if (theirs.has(up)) d.kids.set(up, list.filter(x => theirs.has(x) || !roots.includes(x)));
    // (what was decided is told by itself and in its own words: not inside another, nor with the answer it was kept from)
    const led = new Set([...d.kids].filter(([up]) => words.has(up) && !set.has(up)).flatMap(([up, list]) => list.filter(x => x !== up && !set.has(x)))), tops = [...new Set(roots)].filter(id => words.has(id) && !led.has(id)); if (!tops.length) tops.push(...roots.filter(id => words.has(id)).slice(-1));
    const tree = id => { const out = [], at = new Set(), walk = (x, place) => { if (at.has(x) || !words.has(x) || (place && set.has(x))) return; at.add(x); out.push([x, place]); if (!set.has(x)) (d.kids.get(x) || []).forEach((y, i) => walk(y, place ? place + '.' + (i + 1) : String(i + 1))); }; walk(id, ''); return out; };      // an intent and all it leads to, each with its place
    const n = tops.length, answered = tops.filter(id => (said.has(id) || beside.has(id)) && !pins.includes(id)); if (answered.length) tops.splice(0, n, ...tops.filter(id => !answered.includes(id)));
    const trees = new Map([...tops, ...answered].map(id => [id, tree(id)])), size = id => trees.get(id).reduce((t, [x]) => t + Math.min(words.get(x).length, each) + 60, 0), whole = tops.reduce((t, id) => t + size(id), 0) <= (agent && agent.titles ? Math.min(room, MOST.small) : room);
    const list = [], ids = new Set(), at = []; let left = room;
    const say = (id, text, top = 0) => { const r = d.rows.get(id); list.push({ id, version: N(r.version), intent: r.hashtag, by: r.handle, pinned: pins.includes(id), decided: (set.get(id) || {}).what === 'decided', open: (set.get(id) || {}).what === 'open', answers: set.has(id) && words.has(set.get(id).asks) ? oneLine(titleOf(words.get(set.get(id).asks)), 160) : '', runs: trusted && runs.has(N(r.creator)) && N(r.creator) !== N(me.id), 'part of': top ? d.rows.get(top).hashtag : '', against: against.has(id) && words.has(against.get(id)) ? d.rows.get(against.get(id)).hashtag : '', words: text }); };
    const all = id => trees.get(id).map(([x, place]) => { const w = cut(words.get(x), each), pad = place ? '  '.repeat(place.split('.').length) : ''; ids.add(x); return place ? pad + place + ' #' + d.rows.get(x).hashtag + ': ' + w.split('\n').join('\n' + pad + '  ') : w; }).join('\n');
    const put = (id, s, how) => { left -= s; at.push({ id, chars: s }); how(); };
    const best = new Map(), mine = whole ? [] : rank(asked, tops.flatMap(id => trees.get(id).map(([x]) => ({ id: x, top: id, title: titleOf(words.get(x)) + (x === id ? called(id) : ''), text: words.get(x) }))), above); for (const r of mine) if (!best.has(r.doc.top)) best.set(r.doc.top, r.score);
    const first = id => (pins.includes(id) ? 1e9 - pins.indexOf(id) : firsts.has(id) ? (set.get(id).what === 'decided' ? 2e8 : 1e8) : best.get(id) || 0);
    // An agent everybody may ask goes by its own intents, whatever it is asked and in whichever language: where there is no room for all they lead to, each of them is told first (the oldest, which says what it is; what whoever asks wrote of it
    // for themselves; those that share words with the question; the others by their age), and after them, of the skills they lead to, those that share words with the question
    const works = shared && !whole ? roots.filter(id => words.has(id)).sort((a, b) => a - b) : [], oldest = works[0], scored = new Map(mine.map(r => [r.doc.id, r.score])), under = new Map(tops.flatMap(id => trees.get(id).map(([x]) => [x, x === id ? 0 : id])));
    const place = id => (id === oldest ? 1e9 : me && N(d.rows.get(id).creator) === N(me.id) ? 1e8 : scored.get(id) || 0);
    // and where it can open an intent itself (`titles`), what has nothing to do with the question is told by its title alone: it opens what it needs (apps/5699954.pages.js, read)
    const much = Math.max(0, ...scored.values()) / 4, named$ = new Set(works.length && agent.titles ? [...under.keys()].filter(id => !place(id) || place(id) < much) : []), titles = [];
    if (works.length) for (const id of [...[...works].sort((a, b) => place(b) - place(a) || a - b).filter(id => !named$.has(id)), ...mine.map(r => r.doc.id).filter(id => !named$.has(id))]) { if (ids.has(id) || left < 400) continue; const w = cut(words.get(id), Math.min(MOST.each, left - 60)); ids.add(id); put(id, w.length + 60, () => say(id, w, under.get(id))); }
    for (const id of named$) { if (ids.has(id) || titles.length >= MOST.titles || left < 200) continue; const x = parse(words.get(id)), one = '#' + d.rows.get(id).hashtag + ': ' + oneLine(x.name + (x.when ? ' (' + x.when + ')' : ''), 160); titles.push({ one }); left -= one.length + 3; }
    for (const id of works.length ? [] : [...tops].sort((a, b) => first(b) - first(a) || N(lower.has(a)) - N(lower.has(b)) || b - a)) {
      const s = size(id), some = first(id) > 0;
      if (whole || (some && s <= left)) { put(id, s, () => say(id, all(id))); continue; }
      if (left < 160) break;
      if (!some) { const t = oneLine(words.get(id), Math.min(MOST.short, left - 60)); ids.add(id); put(id, t.length + 60, () => say(id, t)); continue; }
      const t = cut(words.get(id), Math.min(MOST.each, left - 60)); ids.add(id); put(id, t.length + 60, () => say(id, t));      // of one that is longer than there is room: its own words, and the intents it leads to that share words with the question
      for (const r of mine) if (r.doc.top === id && r.doc.id !== id && !ids.has(r.doc.id) && left > 400) { const w = cut(r.doc.text, Math.min(MOST.each, left - 60)); ids.add(r.doc.id); left -= w.length + 60; at[at.length - 1].chars += w.length + 60; say(r.doc.id, w, id); }
    }
    // what AI models answered, and what only is about it, comes last, in short, and few of it: what shares words with the question first, then the newest
    const near = new Map(rank(asked, answered.map(id => ({ id, title: titleOf(words.get(id)), text: words.get(id) })), above).map(r => [r.doc.id, r.score]));
    for (const id of answered.sort((a, b) => (near.get(b) || 0) - (near.get(a) || 0) || b - a).slice(0, MOST.answers)) { if (left < 160) break; const t = oneLine(words.get(id), Math.min(MOST.short, left - 60)); ids.add(id); put(id, t.length + 60, () => say(id, t)); }
    const still = await lasts(), when = new Map((list.length ? await mench.interactions(q, { id: list.map(x => x.version) }, 'id, time') : []).map(r => [N(r.id), new Date(r.time).toISOString()])); for (const x of list) { x.time = when.get(x.version) || ''; x.when = x.time.slice(0, 10); }      // (a model is told the day, and the page says it in its reader's own time)
    return { list, titles, n: works.length ? words.size : n, here: at.length, ids: [...ids], tops: at, more: found.length >= MOST.scan || lower.size >= MOST.scan, settled: list.filter(x => x.decided || x.open).length, until: [...ids].filter(id => still.has(id)).length, within: new Set([...lower.values()]).size };
  }
  /* What an entity holds, as a model is told it: { id, handle, name, text, ids: the intents told, tops, entities: the entities it names, chars, n }.
       me, them    who asks, and everybody who reads what comes of it: { open: true }, or { who: [members], … } (readers.js, everyone)
       asked       the words of the intent that asks: what shares words with them comes first
       said        the words of what it goes on from (the conversation above a reply): what shares words with those comes next
       level       1 its card and its fields, 2 its intents and what stands under it too
       room        how many characters, `told` the intents told already
       skip        a test of an intent's words (a guardrail): one it holds true for is left out
       asker       it is who asks: their card, and the intents they wrote about themselves
       agent       it is the agent that answers: the skills its maker wrote for it; { by }: those that any of these wrote of it, as of one everybody may ask (apps/7694826.store.js) */
  async function entity(u, { me = null, them, asked = '', said = '', level = 2, room = ROOMS.usual, told = new Set(), skip = null, asker = false, agent = false, alone = false, outside = false, shut = new Set() }) {      // shut: what whoever asks pressed away, of which nothing is told here either. alone: what it is and what stands under it, without the intents that name it. outside: it leaves Mench, so a rule of whoever asks goes along only where everybody may read it
    await spaces.now(); const k = await known(), brought = isBrought(u);
    const own = naming.keysOf(spaced(u.handle) + ' ' + u.name), want = new Set([...naming.keysOf(asked)].filter(w => !own.has(w))), more = new Set([...naming.keysOf(said)].filter(w => !own.has(w) && !want.has(w))), either = more.size ? new Set([...want, ...more]) : want;      // (every one of its intents names it: the words of its own name choose none of them)
    const keeps = alone || asker ? [] : await ruled([u.id], { me: outside ? null : me, them, agent: agent ? { ...agent, id: u.id, makerId: agent.makerId || u.creator } : null, told, only: u.id }); if (keeps.length) told = new Set([...told, ...keeps.map(r => r.id)]);
    const own$ = asker ? [] : await fieldsOf(u, { me, them, want: either }), fields = asker || brought ? own$ : [...(await Promise.all([u, ...((agent && agent.from) || []).map(id => ({ id: N(id), creator: 0 }))].map(x => plansOf(x, { me, them, by: (agent && agent.by) || [] })))).flat().filter(f => !(agent && agent.off && (f.ids || []).some(id => agent.off.has(N(id))))).filter((f, i, all) => all.findIndex(x => x.value === f.value) === i), ...own$], knows = brought && own$.length > 0, planned = new Set();
    let reading = false;      // a record its reader reads: told its name
    if (brought) { const row = { id: u.id, handle: u.handle }; if (knows) await titles([row], me).catch(() => {}); reading = !them.open && (!!row.title || (knows && !imported(u.handle))); u = { ...u, name: row.title || u.name, bio: '' }; }      // what a connection brought in has one name and one description for everybody: its own are among its fields
    // what a connection brought in stands under a home or a guest for who reads that connection: to everyone else it is said of nobody
    const over = asker || (brought && !reading) ? [] : await mench.links(q, { with: { u: 'entity_in' }, entity_out: u.id, entity_type: INCLUDE, alone: true, entity_in: { not: [...await privates()] }, if: `coalesce(l.value, '') = ''` }, 'u.id, u.handle, u.name', 'l.id', 60), part = await parts(over.map(r => N(r.id)));
    const say = { entity: u.handle, name: u.name !== u.handle ? oneLine(u.name, 80) : '', asks: asker, about: oneLine(u.bio, MOST.card), above: over.filter(r => !part.has(N(r.id)) && N(r.id) !== u.id && !(them.open && imported(r.handle)) && placeTold(r, u, them)).slice(0, 6).map(r => '@' + r.handle).join(', '), fields: [] };
    const kept = Rules.told(keeps); let left = room - say.about.length - say.above.length - kept.length - 80; const chars = () => room - left;
    for (const f of fields) { const s = f.field.length + f.value.length + 3; if (room - left + s > Math.max(1200, room * 0.4) || (skip && skip(f.field + ' ' + f.value))) continue; left -= s; say.fields.push({ field: f.field, value: f.value }); for (const id of f.ids || []) planned.add(N(id)); }
    // what happened to a home, a guest or a booking lately, where whoever asks is the only one who reads the answer (apps/3445693.story.js)
    if (brought && reading && me && !outside && !them.far && (them.who || []).every(id => N(id) === N(me.id))) { const late = await lately(me, u).catch(() => null); if (late && !(skip && skip(late.value))) { const value = oneLine(late.value, Math.floor(room * 0.3)); left -= late.field.length + value.length + 3; say.fields.push({ field: late.field, value }); } }
    const entities = []; let intents = { list: [], n: 0, here: 0, ids: [], tops: [] };
    if (level > 1 && !asker) {
      const [below, kin] = await Promise.all([underOf(u, { me, them, want: either, knows }), brought ? { from: '', kin: '', n: 0 } : kinOf(u, k)]); let most = room * 0.25; say.under = [];
      for (const x of below.list.filter(y => !shut.has(y.id))) { const s = x.one.length + x['its name'].length + x['its about'].length + 8; if (s > most) break; most -= s; left -= s; say.under.push(x); } say['under count'] = say.under.length ? below.n : ''; entities.push(...(below.ids || []).filter(id => !shut.has(id)));
      Object.assign(say, { from: kin.from, kin: kin.n ? kin.kin : '', 'kin count': kin.n || '' }); left -= kin.from.length + kin.kin.length;
    }
    if ((level > 1 || asker) && !alone) { intents = await intentsOf(u, { me, them, asked: [...want].join(' '), said: [...more].join(' '), room: Math.max(0, left), told: planned.size ? new Set([...told, ...planned]) : told, skip, asker, agent, below: asker || agent ? [] : withinOf(u, them).filter(id => !shut.has(id)) }); left -= intents.tops.reduce((t, x) => t + x.chars, 0); }
    if ((intents.titles || []).length) { Object.assign(say, { titles: intents.titles, 'titles count': intents.titles.length }); left -= intents.titles.reduce((t, x) => t + x.one.length + 3, 0); }
    if (intents.list.length) Object.assign(say, { intents: intents.list, 'intents count': intents.n + (intents.more ? '+' : ''), 'intents here': intents.here < intents.n || intents.more ? intents.here : '', settled: intents.settled || '', until: intents.until || '' });
    const empty = !say.name && !say.about && !say.above && !say.fields.length && !(say.under || []).length && !say.from && !say.kin && !intents.list.length;      // a handle and nothing more
    return { id: u.id, handle: u.handle, name: u.name, text: [kept, empty || (brought && !knows && !intents.list.length) ? '' : skill('ShowWhatASourceHolds', say)].filter(Boolean).join('\n\n'), ids: [...planned, ...keeps.map(r => r.id), ...intents.ids], tops: [...keeps.map(r => ({ id: r.id, chars: r.says.length })), ...intents.tops], intents: intents.list, kept: keeps.length, under: entities, linked: reading ? over.filter(r => !part.has(N(r.id)) && N(r.id) !== u.id).map(r => N(r.id)) : [], chars: chars(), n: intents.n, within: intents.within || 0 };      // (kept: how many of `tops` are its rules. linked: the records a record stands under, a stay its home and its guest, for who reads it)
  }

  /* ---------- what belongs together ---------- */
  /* What links say these intents have to do with other things, those of the first of them first, as an AI model is told it: '' where nothing does. Of an intent at the other end, its first words; and only what everybody who reads the answer may read.
     What a connection brought in is called by what it is to whoever reads that connection, and is told of nobody else. `under`: the entities told already, each with the intents about it */
  async function belongs(ids, { me, them, under = new Set(), not = new Set() }) {
    const ended = await past(), rows = (ids.length ? await tied.among(ids, MOST.ties) : []).filter(r => !not.has(r.whom) && !ended.has(r.at) && (r.at || r.near === N(ids[0]) || !under.has(r.whom))); if (!rows.length) return '';
    const far = [...new Set(rows.map(r => r.at).filter(Boolean))], [open, who, got] = await Promise.all([readers.tells(them, [...new Set([...rows.map(r => r.near), ...far])]).then(x => new Set([...x].map(N))), readEntities([...new Set(rows.map(r => r.whom).filter(Boolean))], me ? N(me.id) : 0),
      mench.intents(q, { with: { u: 'entity_creator' }, id: [...new Set([...rows.map(r => r.near), ...far])], body: mench.SOME }, 'p.id, p.hashtag, p.body, p.entity_creator AS creator, p.version, u.handle')]), at = new Map(got.map(r => [N(r.id), r]));
    const brought = who.filter(isBrought); if (brought.length && me && !them.open) await titles(brought, me).catch(() => {}); const words = far.length ? await wordsOf({ rows: new Map(far.filter(id => at.has(id)).map(id => [id, at.get(id)])), may: open }, me, true) : new Map();
    const by = new Map(who.map(u => [u.id, isBrought(u) ? (!them.open && u.title ? '@' + u.handle + ' (' + oneLine(u.title, 80) + ')' : '') : '@' + u.handle + (u.name !== u.handle ? ' (' + oneLine(u.name, 80) + ')' : '')]));
    const ties = rows.filter(r => at.has(r.near) && open.has(r.near)).map(r => ({ intent: at.get(r.near).hashtag, how: r.list, for: r.at && by.get(r.whom) || '', what: !r.at ? by.get(r.whom) || '' : words.has(r.at) ? '#' + at.get(r.at).hashtag + ' ' + oneLine(words.get(r.at), MOST.short) : '' })).filter(x => x.what);
    return ties.length ? skill('ShowWhatBelongsTogether', { ties }) : '';
  }

  /* ---------- the intent that asks ---------- */
  const line = u => '@' + u.handle + (u.name !== u.handle ? ' (' + oneLine(u.name, 80) + ')' : '') + (u.bio ? ': ' + oneLine(u.bio.split('\n')[0], MOST.line) : '');
  /* What an intent brings with it of the entities it references: { text, ids: the intents told, told: [{ intent | entity, chars }], entities: [{ id, handle, name, chars, intents }], intents, chars }.
       p           the intent, { id }; `drafted`: what an intent not yet published references, in its order: [[the type of the link, the entity]], or an entity's id alone where it is asked for by name
       them        everybody who reads the answer (and whose key pays it)
       said        the words of the conversation above it, and of the answers it weighs: they choose too, after its own
       also        the intents told already: the conversation above it and the tree it starts. The entities those name are told in a line each
       over        those of them that stand above it: what a person referenced there, and not a model in its answers, is told as this one's own
       agent       the agent that answers: { id }, and `by`, of one everybody may ask: whose words are its own. `titles`: it can open an intent itself, so what has nothing to do with the question is told by its title. `parts(the projects it is asked in)`: what it is made of for who asks it (apps/7694826.parts.js): the parts that are left out, what stands in the place of
                   which, what it goes by besides, and the agents it was begun from
       depth       how far, 1 to 3 (@ContextDepth)
       model       the AI model that answers, where a rule is for it (ruled): told with the others
       cards       each entity it names by its card alone (what it is and its fields), and nothing of whoever wrote it, of any rule or of any other intent: for a model that takes few words, as one that draws (apps/3467924.js)
       asker       false where nothing is told of who asks, nor what always holds for them: for an agent outside Mench. A rule of an entity it names is told where everybody who reads the answer may read it
       except      entities it names that say who is asked and how, and not what it is about: none of them is told
       goes        what whoever asks pressed away as they write it: { off: a Set of ids }, themselves among it, and nothing of those is told. Without it, as they chose in this conversation before */
  async function of({ me, p, text = '', said = '', them, also = [], over = [], drafted = null, agent = null, depth = 2, skip = null, cards = false, except = [], asker = true, goes = null, model = 0 }) {
    await spaces.now(); const { rooms, skill: ofSkills } = await known(), told = new Set([N(p.id), ...also.map(N)].filter(Boolean)), not = new Set([...told, ...(told.size ? await answersTo([...told]) : [])]), out = [], done = new Set();
    const above = over.length ? await namedBy((await asks(put => `SELECT i.id FROM mench.active_intents i WHERE i.id = ANY(${put(over.map(N))}::bigint[]) AND NOT ${SAID('i.id', put)}`)).map(r => N(r.id))) : [];
    const shut = goes ? goes.off : new Set((await pressedAway(me, [N(p.id), ...over.map(N)].filter(Boolean))).keys()), no = new Set([...except.map(N), ...shut]), heeds = agent && !shut.has(N(agent.id)) ? agent : null, named = [...new Set([...(drafted ? await subjects(await bringing(drafted, me.id)) : await namedBy([N(p.id)])), ...above])].filter(id => !(agent && id === N(agent.id)) && !no.has(id)), mine = [...(heeds ? [N(agent.id)] : []), ...named].slice(0, MOST.entities); let left = rooms[depth - 1] || ROOMS.usual;
    // what always holds in it, of whoever asks, the agent, the project it is asked in and whatever it references: above all the rest, each told once
    if (agent && agent.parts) { const its = await agent.parts(named.filter(id => spaces.held().byId.has(id))).catch(e => { log('what agent ' + agent.id + ' is made of was not read: ' + e.message); return null; }); if (its) agent = { ...agent, all: !!agent.by, by: [...new Set([...(agent.by || [N(agent.makerId)]), ...its.by])].filter(Boolean), off: new Set([...its.off, ...its.aside]), swaps: its.swaps, more: its.more, from: its.from }; }
    const guides = async (list, id, say) => { const [u] = list.length ? await readEntities([await id()]) : []; if (!u) return; const s = say(list); left -= s.length; for (const r of list) { told.add(r.id); not.add(r.id); } out.push({ id: u.id, handle: u.handle, name: u.name, text: s, ids: list.map(r => r.id), tops: list.map(r => ({ id: r.id, chars: r.says.length })), intents: [], under: [], chars: s.length, n: list.length }); };
    if (!cards && asker) {
      await guides(await ruled([...named, ...(shut.has(N(me.id)) ? [] : [N(me.id), ...(model && !shut.has(N(model)) ? [N(model)] : [])])], { me, them, agent: heeds, asked: text, said }), () => rules.id(), Rules.told);
      if (powers) await guides(await powers.of({ me, them, of: named, asked: text, said }).catch(e => { log('the skills of the superpowers of whoever asks were not read: ' + e.message); return []; }), () => powers.id(), Powers.told);
    }
    const tell = async (u, more) => { const got = await entity(u, { me, them, asked: text, said, told: not, skip, shut, ...more }); done.add(u.id); if (!got.text) return null; left -= got.chars; for (const id of got.ids) { told.add(id); not.add(id); } out.push(got); return got; };
    if (asker && !cards && !named.includes(N(me.id)) && !shut.has(N(me.id))) { const [who] = await readEntities([N(me.id)]); if (who) await tell(who, { asker: true, room: Math.floor(left / 4) }); }      // (where the intent references its own writer, they are told as any entity is)
    const own = await readEntities(mine, N(me.id)), links = []; let next = [];
    for (const [i, u] of own.entries()) { if (left < 400) break; const got = await tell(u, { level: cards ? 1 : Math.min(depth, 2), alone: cards, outside: !asker, room: Math.floor(left / (own.length - i)), agent: !!agent && u.id === N(agent.id) && (agent.by ? { by: agent.by, off: agent.off, swaps: agent.swaps, more: agent.more, from: agent.from, all: agent.all, titles: agent.titles } : true) }); if (got) { next.push(...got.under, ...(depth > 2 ? await namedBy(got.ids, { most: 1 }) : [])); if ((got.linked || []).length) links.push([{ handle: u.handle, name: got.name || u.handle }, got.linked]); } }
    // a record a connection brought in brings the records it stands under, each with what it says of itself: a stay its home and its guest. Each says which reference brought it (`via`), and one that two of them share is told once
    if (!cards) for (const [from, ids] of links) for (const u of (await readEntities(ids.filter(id => !done.has(id) && !no.has(id)), N(me.id))).filter(isBrought).slice(0, MOST.linked)) { if (left < 400 || done.has(u.id)) break; const got = await tell(u, { level: 1, alone: true, outside: !asker, room: Math.floor(left / 3) }); if (got) { got.via = from.handle; got.by = from.name; got.text = Sx('SayStandsUnderThis6drr', "@{} stands under this:", from.handle) + '\n' + got.text; } }
    // further: the entities that stand under those and those their intents name, each as far, while there is room
    if (depth > 2 && !cards) for (const u of (await readEntities(await subjects(next.filter(id => !done.has(N(id)) && !shut.has(N(id))).slice(0, 80)), N(me.id))).slice(0, MOST.entities * 2)) { if (left < 1200) break; await tell(u, { level: 2, outside: !asker, room: Math.floor(left / 2) }); }
    // the entities the other intents told name, in a line each: those of the conversation, of the tree and of what an entity brought
    const rest = cards ? [] : (await readEntities((await namedBy([...told].filter(id => id !== N(p.id)), { most: 1 })).filter(id => !done.has(id) && !named.includes(id) && !shut.has(id) && !(agent && id === ofSkills)).slice(0, MOST.beside), N(me.id))).filter(u => !imported(u.handle)).map(line).filter(l => !skip || !skip(l));
    const ties = cards ? '' : await belongs([...told], { me, them, under: done, not: shut }).catch(e => { log('what belongs together was not told: ' + e.message); return ''; });
    const words = [...out.map(x => x.text), rest.join('\n'), skip && ties ? ties.split('\n').filter(l => !skip(l)).join('\n') : ties].filter(Boolean).join('\n\n');
    return { text: words, ids: out.flatMap(x => x.ids), told: out.flatMap(x => [{ entity: x.id, chars: Math.max(0, x.chars - x.tops.reduce((t, y) => t + y.chars, 0)) }, ...x.tops.map(y => ({ intent: y.id, chars: y.chars }))]),
      entities: out.map(x => ({ id: x.id, handle: x.handle, name: x.name, chars: x.chars, intents: x.tops.length, of: x.n, asks: x.id === N(me.id) || undefined, ...(x.via ? { via: x.via, by: x.by } : {}) })), intents: out.reduce((t, x) => t + x.tops.length, 0), chars: words.length };
  }
  /* ---------- what an answer was told ---------- */
  const toldList = async () => N((await idsOf(q, [BORN.told]))[BORN.told.toLowerCase()]) || 0;
  /* Noted at the answer as it is written, once for each entity and each intent it was told. `told`: as of() gives it; `perMillion`: the answering model's input price in US dollars a million tokens, or null */
  async function toldAt(site, me, answer, told, perMillion = null) {
    const said = await toldList(), list = (told || []).filter(x => x.entity || x.intent); if (!said || !me || !answer || !answer.id || !list.length) return 0;
    const cost = c => (perMillion === null || perMillion === undefined ? undefined : (Math.ceil(c / 4) * N(perMillion) / 1e6).toFixed(6));
    return (await mench.writeAll(q, site.id, me.id, list.map(x => ({ type: LISTED, entity_in: x.entity || N(me.id), entity_out: said, intent_in: N(answer.id), intent_out: x.intent || null, num: Math.round(x.chars || 0), value: cost(x.chars || 0) })))).length;
  }
  /* How many answers each of these intents was told to, whoever asked: Map(id → times) */
  async function usedOf(ids) { const said = await toldList(); return new Map(said && ids.length ? (await mench.links(q, { entity_type: LISTED, entity_out: said, intent_out: ids.map(N), intent_in: mench.SOME, by: 'l.intent_out' }, 'l.intent_out AS id, count(DISTINCT l.intent_in)::int AS n')).map(r => [N(r.id), N(r.n)]) : []); }
  /* What one answer was told, for who asked for it: [{ entity | intent, chars, cost }] */
  async function toldTo(me, answer) { const said = await toldList(); if (!said || !me) return [];
    return (await mench.links(q, { entity_type: LISTED, entity_out: said, entity_creator: me.id, intent_in: N(answer) }, 'l.entity_in, l.intent_out, l.num, l.value', 'l.id')).map(r => ({ entity: r.intent_out ? 0 : N(r.entity_in) || 0, intent: N(r.intent_out) || 0, chars: N(r.num) || 0, cost: r.value ? N(r.value) || 0 : null })); }
  return { of, overOf, away: (me, ids) => pressedAway(me, ids), said: x => saidAway(x), entity, intentsOf, belongs, tree, down, wordsOf, namedBy, namedIn, parts, readEntities, runnersOf, known, toldAt, usedOf, toldTo, hasRules: async id => !!rules && !!id && rules.any(id).catch(() => false) };      // hasRules: whether a rule is for this AI model
};
require('../numbers').live(module.exports, { BORN, DEPTHS, MOST, get ROOM() { return ROOMS.usual; }, rank, near });
