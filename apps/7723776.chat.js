// @ts-check
// App 7723776 on mench.com: Context (@Context). All a chat of Claude knows, at one address. What Mench is, in full: https://mench.com/about
'use strict';
/* Mench is built in many chats (@ClaudeChats), and a chat forgets what it no longer has before it. /@Handle.md of a chat is what the next one reads to go on where it stopped, as far as whoever asks may read it. After what it is for comes:

     what it knows            its working memory, whole: the newest intent that names it and @WhatAChatKnows. The chat writes it anew as it works: what it is doing, what it found out, what comes next
     what was asked there     the intents that name it and @WhatYouAsked, behind that the day and the time: whoever asked, in their own words. What is still open stands whole, the newest first; of what is done, how it begins
     what it has in hand      the steps and the tasks that name it and are not done, each with how it stands (apps/3897375.js)
     what it told the others  the notes that name it (@BetweenChats), by their titles
     what it changed last     the updates of Mench that were made there (apps/6287.updates.js)

   Nothing is told of a chat that is not an intent, an entity or a link between them, so what one chat knows every other can read, and so can whoever asked. What is kept to a few is told to them alone. */
const mench = require('../interactions'), { idsOf } = require('../born'), { MENTION, INCLUDE } = require('../ids');
const Sx = require('../say');                                  // what the server says in its own words: each text an entity on Mench
const MARKS = ['WhatAChatKnows', 'WhatYouAsked', 'BetweenChats', 'Finished'], N = Number;

/** @param {{ q: Mench.Query, makers: () => Promise<any[]>, reads: (rows: any[], me: any, only?: number[] | null) => Promise<Map<string, string | null>>, names: (texts: string[]) => Promise<(text: string) => string>, split: (text: string) => { prose: string },
      standing: (ids: number[], me: any) => Promise<Map<number, { state: string, done: boolean, said?: string }>>, comesTo: (ids: number[], me: any) => Promise<Map<number, { state: string, of: number, done: number }>>, updates: (id: number, how: 'chat') => Promise<{ hashtag: string, title: string, at: string }[]> }} at
      makers, reads, names, split: as apps/7723776.app.js has them;  standing, comesTo: how tasks and steps stand, and what an intent that leads to some comes to;  updates: what was made in a chat, the newest first */
module.exports = ({ q, makers, reads, names, split, standing, comesTo, updates }) => {
  /** whether an entity is such a chat @param {number} id */
  const is = async id => { const { claudechats } = await idsOf(q, ['ClaudeChats']); return !!claudechats && (await mench.links(q, { entity_in: N(claudechats), entity_out: N(id), entity_type: INCLUDE, alone: true }, 'l.id', '', 1)).length > 0; };
  /** The parts of the text, each a heading and what stands under it @param {{ id: number, handle: string }} u @param {any} me @param {string} where the address of the site @param {string} [born] @param {number[] | null} [only] what is kept to a few and may be told @returns {Promise<string[]>} */
  async function parts(u, me, where, born = '', only = null) {
    const at = await idsOf(q, MARKS), [knows, asked, notes, over] = MARKS.map(h => N(at[h.toLowerCase()]) || 0), marks = [knows, asked, notes, over].filter(Boolean);
    const rows = await mench.links(q, { with: { p: 'intent_in' }, entity_in: N(u.id), entity_type: MENTION, entity_out: mench.NONE, intent_out: mench.NONE, value: mench.NONE, 'p.body': mench.SOME, 'p.entity_creator': (await makers()).map(N), given: { marks } },
      `p.id, p.hashtag, p.body, p.entity_creator AS creator, (SELECT c.time FROM mench.interactions c WHERE c.id = p.version) AS at, (SELECT json_object_agg(m.entity_in, coalesce(m.value, '')) FROM mench.active_links m WHERE m.intent_in = p.id AND m.entity_in = ANY(:marks::bigint[]) AND m.entity_type = ${MENTION} AND m.entity_out IS NULL AND m.intent_out IS NULL) AS marks`, 'l.id DESC', 2000);
    const told = await reads(rows, me, only), all = rows.filter((r, i) => told.get(String(r.id)) != null && rows.findIndex(x => N(x.id) === N(r.id)) === i), called = await names(all.map(r => String(told.get(String(r.id))))), has = (/** @type {any} */ r, /** @type {number} */ id) => !!id && !!r.marks && r.marks[id] !== undefined;
    const one = (/** @type {any} */ r) => { const [title, ...rest] = called(String(told.get(String(r.id)))).split('\n'); return { title: title.trim() || '#' + r.hashtag, words: split(rest.join('\n')).prose, to: where + '/' + r.hashtag, day: new Date(r.at).toISOString().slice(0, 16).replace('T', ' ') + ' UTC' }; };
    const memory = all.find(r => has(r, knows)), asks = all.filter(r => has(r, asked)).map(r => ({ r, when: String(r.marks[asked]).trim() })).sort((a, b) => b.when.localeCompare(a.when) || N(b.r.id) - N(a.r.id)), rest = all.filter(r => r !== memory && !has(r, asked) && !has(r, notes));
    const [come, on, made] = await Promise.all([comesTo(asks.map(x => N(x.r.id)), me), standing(rest.map(r => N(r.id)), me), updates(N(u.id), 'chat').catch(() => [])]), ended = (/** @type {any} */ x) => { const c = come.get(N(x.r.id)); return c ? c.done === c.of : has(x.r, over); };
    const open = asks.filter(x => !ended(x)), done = asks.filter(ended), hand = rest.filter(r => on.has(N(r.id)) && !(/** @type {any} */ (on.get(N(r.id)))).done), said = all.filter(r => has(r, notes));
    const out = /** @type {[string, string[]][]} */ ([
      [Sx('SayWhatItKnowsWhatItIsDoingWhatItFoundOutAndWha4wo8', "What it knows: what it is doing, what it found out, and what comes next"), memory ? [one(memory)].flatMap(x => [x.title + ' (' + x.day + ')', x.words, x.to]) : []],
      [Sx('SayWhatWasAskedThereAndIsStillOpenTheNewestFirs2hpo', "What was asked there and is still open, the newest first"), open.map(x => { const i = one(x.r), c = come.get(N(x.r.id)); return '### ' + [x.when, i.title].filter(Boolean).join(': ') + (c ? ' (' + Sx('SayOf0d97', "{} of {}", c.done, c.of) + ')' : '') + (i.words ? '\n\n' + i.words : '') + '\n\n' + i.to; })],
      [Sx('SayWhatWasAskedThereAndIsDoneTheNewestFirst60sj', "What was asked there and is done, the newest first"), done.length ? [done.map(x => { const i = one(x.r); return '- ' + [x.when, i.title].filter(Boolean).join(': ') + ': ' + i.to; }).join('\n')] : []],
      [Sx('SayWhatItHasInHand', "What it has in hand"), hand.map(r => { const i = one(r), s = on.get(N(r.id)); return '- ' + i.title + (s ? ' (' + s.state + ')' : '') + ': ' + i.to + (i.words ? '\n  ' + i.words.replace(/\s*\n\s*/g, '\n  ') : ''); })],
      [Sx('SayWhatItToldTheOtherChatsTheNewestFirst4u77', "What it told the other chats, the newest first"), said.length ? [said.map(one).map(i => '- ' + i.day + ': ' + i.title + ': ' + i.to).join('\n')] : []],
      [Sx('SayWhatItChangedLast', "What it changed last"), made.length ? [made.map(c => '- ' + c.at.slice(0, 16).replace('T', ' ') + ' UTC: ' + c.title + ': ' + where + '/' + c.hashtag).join('\n')] : []]]);
    return out.filter(([, list]) => list.filter(Boolean).length).map(([head, list]) => '## ' + head + '\n\n' + list.filter(Boolean).join('\n\n'));
  }
  return { is, parts };
};
/** Each chat with when something last named it (a step it took, a note, what it was asked) and when it last wrote down what it knows, for the case of Mench Tests that holds the two against each other
    @returns {Promise<any[]>} each { handle, name, active, knows }, the two as times or null */
const kept = async (/** @type {Mench.Query} */ q) => {
  const at = await idsOf(q, ['ClaudeChats', 'WhatAChatKnows']), chats = N(at.claudechats), knows = N(at.whatachatknows); if (!chats || !knows) return [];
  const named = `FROM mench.active_links a JOIN mench.interactions c ON c.id = a.id WHERE a.entity_in = u.id AND a.entity_type = ${MENTION} AND a.intent_in IS NOT NULL AND a.entity_out IS NULL AND a.intent_out IS NULL`;
  return mench.links(q, { with: { u: 'entity_out' }, entity_in: chats, entity_type: INCLUDE, alone: true, given: { knows } },
    `u.handle, coalesce(nullif(u.name, ''), u.handle) AS name, (SELECT max(c.time) ${named}) AS active, (SELECT max(c.time) ${named} AND EXISTS (SELECT 1 FROM mench.active_links k WHERE k.intent_in = a.intent_in AND k.entity_in = :knows AND k.entity_type = ${MENTION})) AS knows`, 'u.handle');
};
Object.assign(module.exports, { kept });
