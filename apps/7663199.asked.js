// @ts-check
// App 7663199 on mench.com: My Data (@MyData). What its member asked for in the chats that build Mench, out of an export of Claude. What Mench is, in full: https://mench.com/about
'use strict';
/* Mench is built in chats of Claude, each an entity under @ClaudeChats. What their owner asks there each chat writes down itself (#KeepWhatYourChatKnowsOnMench). What was asked before that stands in the export of Claude alone: every message they
   wrote, with its day. My Data reads it in their browser and shows it by chat, and what they tick is written here, the oldest first: an intent a message, in their own words, limited to them. It names @WhatYouAsked with the day and the time, the
   chat, @Finished, since what was still open of it stands on a list of its own by now, and the import it came with, by which taking that back takes it back too. What stands here already, by the same minute in the same chat, is passed over, so
   the same file can be chosen again. */
const mench = require('../interactions'), { idsOf } = require('../born'), { INCLUDE, MENTION } = require('../ids'), { UNDER } = require('../listorder');
const Sx = require('../say');                                  // what the server says in its own words: each text an entity on Mench
const N = Number, LONG = 110, WHEN = /^\d{4}-\d\d-\d\d \d\d:\d\d$/;      // (LONG: a first line that is longer does not stand as a title: how it begins does, and all of it under that)

/** How a message begins, as a title, and the whole under it where that is not all of its first line. Pure @param {string} text @returns {string} */
function headed(text) {
  const [first] = text.split('\n'); if (first.length <= LONG) return text;
  const said = first.match(/[^.!?]+[.!?]+(?=\s|$)\s*/g) || []; let head = ''; for (const s of said) { if ((head + s).trim().length > LONG) break; head += s; if (head.length > 30) break; }
  return (head.trim().length > 20 ? head.trim() : first.slice(0, LONG).replace(/\s+\S*$/, '').replace(/[,;:]$/, '') + '…') + '\n\n' + text;
}

/** @param {{ q: Mench.Query, pub: any, write: (work: (run: any) => Promise<any>) => Promise<any>, messageText: (me: number, text: string, more: { lines: string[] }) => string, most: () => number }} at      write: one change, under the writer lock; messageText: a message as an intent that is limited to its member, with these lines besides; most: the characters of one, as Mench has them */
module.exports = ({ q, pub, write, messageText, most }) => {
  const at = async () => { const ids = await idsOf(q, ['ClaudeChats', 'WhatYouAsked', 'Finished']); return { chats: N(ids.claudechats) || 0, asked: N(ids.whatyouasked) || 0, finished: N(ids.finished) || 0 }; };
  /** the chats that are this member's: [{ id, handle, name }] @param {{ id: number }} me */
  async function chats(me) {
    const k = await at(); if (!k.chats || !k.asked) return [];
    return (await mench.links(q, { with: { u: 'entity_out' }, entity_in: k.chats, entity_type: INCLUDE, alone: true, 'u.entity_creator': me.id }, `u.id, u.handle, coalesce(nullif(u.name, ''), u.handle) AS name`, UNDER('l'))).map(r => ({ id: N(r.id), handle: r.handle, name: r.name }));
  }
  /** what the page needs to offer them: their chats, and the list what is ticked stands in, { name, href }; nothing where they have none @param {{ id: number }} me */
  async function offered(me) {
    const list = await chats(me), k = await at(), [u] = list.length ? await mench.entities(q, { id: k.asked }, `u.handle, coalesce(nullif(u.name, ''), u.handle) AS name`) : [];
    return u ? { chats: list, list: { name: u.name, href: '/' + u.handle.toLowerCase() } } : null;
  }
  /** what stands here already: 'chat minute', as the page tells it from the rest @param {{ id: number }} me @param {any} [run] @returns {Promise<string[]>} */
  async function held(me, run = q) {
    const k = await at(), mine = (await chats(me)).map(c => c.id); if (!mine.length) return [];
    return (await mench.links(run, { with: { c: 'intent_in' }, entity_in: k.asked, entity_type: MENTION, entity_creator: me.id, intent_in: mench.SOME, entity_out: mench.NONE, intent_out: mench.NONE, value: mench.SOME, given: { mine, mention: MENTION } },
      `l.value, ARRAY(SELECT DISTINCT o.entity_in FROM mench.active_links o WHERE o.intent_in = l.intent_in AND o.entity_type = :mention AND o.entity_in = ANY(:mine::bigint[])) AS chats`)).flatMap(r => r.chats.map((/** @type {any} */ c) => N(c) + ' ' + String(r.value).trim()));
  }
  /** how many came with each of these imports: import → how many @param {{ id: number }} me @param {number[]} imports @returns {Promise<Map<number, number>>} */
  async function came(me, imports) {
    const k = await at(); if (!imports.length || !k.asked) return new Map();
    return new Map((await mench.links(q, { entity_in: imports, entity_type: MENTION, entity_creator: me.id, intent_in: mench.SOME, entity_out: mench.NONE, intent_out: mench.NONE, by: '1', given: { asked: k.asked, mention: MENTION },
      if: 'EXISTS (SELECT 1 FROM mench.active_links o WHERE o.intent_in = l.intent_in AND o.entity_in = :asked AND o.entity_type = :mention)' }, 'l.entity_in AS imp, count(*)::int AS n')).map(r => [N(r.imp), N(r.n)]));
  }
  /** writes these, each { t: the words, chat: its number, when: its minute by the clock of the member }, as part of an import; `left`: how many may be written today @param {any} site @param {{ id: number }} me @param {number} imp @param {any[]} list @param {number} left */
  async function bring(site, me, imp, list, left) {
    const k = await at(), mine = new Set((await chats(me)).map(c => c.id)), all = (Array.isArray(list) ? list : []).slice(0, 200).map(m => ({ t: String((m && m.t) || '').trim(), chat: N(m && m.chat), when: String((m && m.when) || '') })).filter(m => m.t && mine.has(m.chat) && WHEN.test(m.when));
    if (all.some(m => m.t.length > most())) throw new pub.Say(Sx('SayAMessageIsLongerThanAnIntentHolds', "{A message} is longer than {an intent} holds"));
    return write(async run => {
      const had = new Set(await held(me, run)), todo = all.filter(m => { const key = m.chat + ' ' + m.when; if (had.has(key)) return false; had.add(key); return true; }); let interactions = 0;
      if (todo.length > left) throw new pub.Say(Sx('SayThatIsAllYouCanBringInTodayTheRestCanBeBroug2gr1', "That is all you can bring in today. The rest can be brought in tomorrow, from where it stopped"));
      for (const m of todo) {
        const res = await pub.writeOne(run, { site: { id: N(site.id) }, me: { id: me.id, admin: false }, text: messageText(me.id, headed(m.t), { lines: ['@' + k.asked + ' ' + m.when, '@' + m.chat, ...(k.finished ? ['@' + k.finished] : []), '@' + imp] }), language: 'en' });
        if (!res.limited) throw new Error('What a member asked was not limited to them'); interactions += res.interactions;      // never written in the open: the whole change is taken back
      }
      return { id: 'asked', wrote: todo.length, intents: todo.length, interactions };
    });
  }
  return { chats, offered, held, came, bring };
};
Object.assign(module.exports, { headed });
