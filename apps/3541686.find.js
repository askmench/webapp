// @ts-check
// App 3541686 on mench.com: Messages (@Messages). The conversations that hold some words. What Mench is, in full: https://mench.com/about
'use strict';
/* A search looks through all that the conversations of a member hold: whom each is with, the home and the booking it is about, and what anybody wrote there. Every word that was typed has to be found, in the names of
   it or in one message: "maya refund" finds the conversation with Maya in which somebody wrote of a refund. A word may be the beginning of a longer one, but for a very short one.

     names             the entities a conversation is with or about, by their own title fields (a guest, a home, the code of a booking), and by what they are called on Mench
     what was written  by the index every search on Mench goes by (active_intents_text_search, db/schema.sql), and then read through: the words themselves, and not the line that says how a message came, nor the numbers by which
                       an intent names others. Where a word is in so many messages that reading them all would take long (@MessagesASearchReads), the index has the last word

   A word that means the same as others, as Mench says it (apps/7256.meant.js), is found by any of them: "furnace" finds the message in which a guest wrote that the heating is off.

   Whoever is not told how the other side is reached finds nobody by it: the line that says who wrote a message is looked through only for whoever is told (@MayReadContacts). */
const mench = require('../interactions'), listOrder = require('../listorder'), { SAYS } = require('../db/keep');
const { INCLUDE, REPLY } = require('../ids'), { meant } = /** @type {any} */ (require('./7697939'));
const N = Number, MOST = require('../numbers')({ read: 'MessagesASearchReads', typed: 'CharactersInASearchOfMessages', words: 'WordsASearchOfMessagesLooksFor', short: 'LettersAWordBeginsAnotherFrom', before: 'CharactersShownBeforeWhatWasFound' });
// (MOST.short: from how many letters on a word may be the beginning of another; MOST.words: how many words are looked for; MOST.before: how much is shown before what was found, a word or two, so that it stands in a narrow list too)
const plain = (/** @type {any} */ s) => /^[ -~]*$/.test(String(s));

/** The words that are looked for, in small letters, each once, and none of one letter: an address and a number with a point in it are one word each, as they are in the index. Pure @param {any} typed @returns {string[]} */
const wordsOf = typed => [...new Set(String(typed || '').toLowerCase().match(/[^\s<>()"',;:!?&|*\\]+@[^\s<>()"',;:!?&|*\\]+\.\p{L}+|[\p{L}\p{N}]+(?:\.[\p{L}\p{N}]+)*/gu) || [])].filter(w => w.length > 1 || !plain(w)).slice(0, MOST.words);
/** What was typed as it is kept in a view: one space between two words, and no more than Mench says. Pure @param {any} typed */
const cleaned = typed => String(typed || '').replace(/[\u2060\u200b]/g, '').replace(/\s+/g, ' ').trim().slice(0, MOST.typed);
// (a word of one or two letters is found as it stands: "li" is a name, and the beginning of a hundred words. Not so in a script whose words are that short)
const begins = (/** @type {string} */ w) => w.length >= MOST.short || !plain(w);
/** Where each of these words stands in a text, or null where one does not. Pure @param {string} text @param {string[]} words @returns {number[] | null} */
function found(text, words) {
  const low = String(text || '').toLowerCase(), END = '(?![\\p{L}\\p{N}])', ways = meant.also(words), at = words.map((w, i) => { const same = ways[i].map((/** @type {string[][]} */ way) => way.map(w => '(?:' + w.join('|') + ')').join('[^\\p{L}\\p{N}]+')), m = new RegExp('(?<![\\p{L}\\p{N}])(?:' + w.replace(/[.+*?^${}()|[\]\\/]/g, '\\$&') + (begins(w) ? '' : END) + (same.length ? '|(?:' + same.join('|') + ')' + END : '') + ')', 'u').exec(low); return m ? m.index : -1; });
  return at.includes(-1) ? null : at;
}
/** The part of a text in which these words stand, on one line, as the list shows it. Pure @param {string} text @param {string[]} words @param {number} most */
function around(text, words, most) {
  const t = String(text || '').replace(/\s+/g, ' ').trim(), low = t.toLowerCase(), some = found(t, words) || words.map(w => low.indexOf(w)).filter(i => i >= 0), at = some.length ? Math.min(...some) : 0, before = MOST.before, word = t.indexOf(' ', at - before - 1) + 1, from = at <= before ? 0 : word && word <= at ? word : at - before;
  return (from ? '… ' : '') + t.slice(from, from + most) + (from + most < t.length ? ' …' : '');
}
/** The same as the index is asked, which keeps the sign of a number with it (+1 778…). Pure @param {string[]} words */
const asked = words => { const ways = meant.also(words); return words.map((w, i) => { const as = (/** @type {string} */ x) => "'" + x + "'" + (begins(w) ? ':*' : ''); const same = ways[i]; return /^\d+$/.test(w) ? '(' + [w, '+' + w, '-' + w].map(as).join(' | ') + ')' : same.length ? '(' + [as(w), ...same.map(meant.one)].join(' | ') + ')' : as(w); }).join(' & '); };
// an intent of the member's own as somebody reads it: without what it references by number, and without the lines in which an AI model's answer says what it took, or that say for which of its words an entity stands
const bare = (/** @type {any} */ body) => String(body || '').replace(/^[ \t]*[-+!?:;.,|=_~^*]?[@#]\d+(?:[ \t]+(?:[\d.,:%-]+|"[^"\n]*"))?[ \t]*$/gm, '').replace(/[-+!?:;.,|=_~^*]?[@#]\d+/g, ' ');

/* q     the database        read(body)   a message a connection brought in, taken apart (3541686.js)        chats()  the chats of members (3541686.chats.js: messageSql, besideSql)        faces(ids)   what these entities are called */
module.exports = (/** @type {any} */ { q, read, chats, faces }) => {
  // the entities whose own names hold one of these words, each with which: Map(word → Set(entity))
  async function named(/** @type {string[]} */ words, /** @type {number[]} */ fields, /** @type {number[]} */ trusted) {
    const out = new Map(words.map(w => [w, new Set()])); if (!fields.length || !trusted.length) return out;
    for (const l of await mench.links(q, { entity_in: fields, entity_out: mench.SOME, entity_creator: trusted, entity_type: INCLUDE, alone: true, if: `${SAYS('l')} AND lower(l.value) LIKE ANY(:like::text[])`, given: { like: words.map(w => '%' + w + '%') } }, 'l.entity_out AS id, l.value')) for (const w of words) if (found(l.value, [w])) /** @type {Set<number>} */ (out.get(w)).add(N(l.id));
    return out;
  }
  const HOLDS = (/** @type {string} */ what) => `to_tsvector('simple', coalesce(p.body, '')) @@ to_tsquery('simple', ${what})`;
  /** The messages that hold all of these words: Map(its number → { of: the first one of its conversation, or 0, text, who: the line that says who wrote it, all: it was not read through }) @param {string[]} words @returns {Promise<Map<number, any>>} */
  async function written(words) {
    const rows = await q(`SELECT p.id, l.intent_out AS of, CASE WHEN count(*) OVER () <= ${MOST.read} THEN p.body END AS body FROM mench.active_intents p
      LEFT JOIN mench.active_links l ON l.intent_in = p.id AND l.entity_type = ${REPLY} AND ${listOrder.WHEN('l')} AND l.entity_in IS NULL AND l.entity_out IS NULL WHERE ${HOLDS('$1')}`, [asked(words)]), out = new Map();
    for (const r of rows) { const id = N(r.id), of = N(r.of) || 0; if (r.body === null) { out.set(id, { of, all: true }); continue; }
      const x = of || r.body.includes('\n\n[') ? read(r.body) : null; out.set(id, { of, text: x ? x.words : bare(r.body), who: x ? [of ? '' : x.title, x.who].join(' ') : '' }); }
    return out;
  }
  // which conversations of the member's own, with one person or a few, these messages are in: [[the message, the conversation's key]]
  async function ownOf(/** @type {any} */ me, /** @type {string[]} */ words, /** @type {number[]} */ between) {
    const some = `SELECT p.id FROM mench.active_intents p WHERE ${HOLDS("'" + asked(words).replace(/'/g, "''") + "'")}`, out = [], m = await chats().messageSql(me, some);      // (no word holds a quotation mark)
    for (const r of await q(`${m.sql} SELECT s.id, s.who FROM msgs s`, m.args)) out.push([N(r.id), r.who.map(N).filter((/** @type {number} */ id) => id !== N(me.id)).sort((/** @type {number} */ a, /** @type {number} */ b) => a - b).join('+')]);
    if (between.length) { const b = await chats().besideSql(me, between); for (const r of await q(`${b.sql} SELECT s.id, s.who, s.under FROM msgs s WHERE ${b.if} AND s.id IN (${some})`, b.args)) out.push([N(r.id), [...r.who.map(N), N(r.under)].sort((a, b) => a - b).join('+')]); }
    return out;
  }
  /** The conversations that hold these words: Map(its first intent, or the key of one of the member's own → the newest message that does, or 0 where its names do)
      @param {any} me @param {{ rows: any[], listings: Map<number, any>, trusted: number[] }} ix what their connections brought in @param {any[]} mine their own @param {{ words: string[], fields: number[], told: (r: any) => boolean }} how
      fields: those that say what an entity is called; told: whether the member is told how the other side of this one is reached */
  async function holding(me, ix, mine, { words, fields, told }) {
    const out = new Map(), people = await faces([...new Set(mine.flatMap(r => [...r.who, r.space].filter(Boolean)))]), theirs = await named(words, fields, ix.trusted);
    const has = (/** @type {any} */ r, /** @type {string} */ w) => (r.own ? [...r.who, r.space].some(id => { const u = people.get(id); return !!u && !!found(u.name + ' ' + u.handle, [w]); }) : [r.guest, r.listing, ...r.bookings].some(id => /** @type {Set<number>} */ (theirs.get(w)).has(id)) || !!found((ix.listings.get(r.listing) || {}).name, [w]));
    // what the names of each leave to be found in a message: for most of them that is every word
    const lacks = new Map(); for (const r of [...ix.rows, ...mine]) { const look = words.filter(w => !has(r, w)), key = look.join(' '); if (!look.length) { out.set(r.own ? r.key : r.intent, 0); continue; } if (!lacks.has(key)) lacks.set(key, { look, rows: [] }); lacks.get(key).rows.push(r); }
    await Promise.all([...lacks.values()].map(async ({ look, rows }) => {
      const hits = await written(look), put = (/** @type {any} */ key, /** @type {number} */ id) => out.set(key, Math.max(out.get(key) || 0, id)); if (!hits.size) return;
      const at = new Map(rows.filter(r => !r.own).flatMap(r => [[r.intent, r], ...(r.reviews || []).map((/** @type {any} */ v) => [v.intent, r])])), own = new Map(rows.filter(r => r.own).map(r => [r.key, r])), ids = new Map([...own.values()].flatMap(r => [...(r.ids || [])].map(id => [N(id), r.key])));
      for (const [id, h] of hits) { const r = at.get(h.of || id); if (r && (h.all || found((told(r) ? h.who + ' ' : '') + h.text, look))) put(r.intent, id); const key = ids.get(id); if (key !== undefined && (h.all || found(h.text, look))) put(key, id); }
      const talks = [...own.values()].filter(r => !r.ids && ['people', 'groups', 'between'].includes(r.kind)); if (!talks.length) return;
      for (const [id, key] of await ownOf(me, look, [...new Set(talks.filter(r => r.kind === 'between').map(r => N(r.space)))])) { const h = hits.get(id); if (h && own.has(key) && (h.all || found(h.text, look))) put(key, id); }
    }));
    return out;
  }
  /** What of these messages is shown where they were found: Map(its number → { text, tag, time }) @param {number[]} ids @param {string[]} words @param {number} most */
  async function shown(ids, words, most) {
    const rows = ids.length ? await mench.intents(q, { id: ids, body: mench.SOME }, 'p.id, p.hashtag, p.body, (SELECT c.time FROM mench.interactions c WHERE c.id = p.id) AS time') : [];
    return new Map(rows.map((/** @type {any} */ r) => { const text = r.body.includes('\n\n[') ? read(r.body).words : bare(r.body); return [N(r.id), { text: around(text, words, most), tag: r.hashtag, time: r.time }]; }));
  }
  return { holding, shown };
};
Object.assign(module.exports, { bare, wordsOf, cleaned, found, around });
