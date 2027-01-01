'use strict';
/* The intents inside an intent: which of the intents it leads on to show with it, and how open.

   and with it "Start intents inside an intent closed in feeds" and "Show a walk one step at a time".

   The rule: an intent is open where you came to read it, and one line where you pass it by.

     on its own page           each intent inside it is open: its words, its photos, and what it leads on to as one line each
     as the only reply         open too: the one answer to the intent you are reading is what you came for
     everywhere else           one line each, by title: a feed, a profile, a search, a conversation, one reply of several.
                               Five of them, and how many more there are
     a walk (@Start)           its steps are not shown before it is begun, only how many there are. Its writer can open them

   On Mench it is @IntentsInside: each place stands under it and holds the choice that counts there, @IntentsOpen or
   @IntentsClosed. An intent that references one of the two says so for itself wherever it is read, a walk too; of both, the last one
   written holds. A press opens or closes one for its reader alone, for as long as the page is open: nothing is written.

   An intent leads on to another by a plain #hashtag in its words (a Next link). What a reply answers (+#), a copy's original
   (=#) and a limit (:#) are not that, and a poll's intents are its options. An intent a reader may not open comes with its
   hashtag alone. What the page does with this is embedBlock and rich in page/intents.js. What Mench is, in full:
   https://mench.com/about */
const mench = require('../interactions'); const { may } = require('../rights');
const listOrder = require('../listorder');
const N = Number, BORN = { open: 'notesopen', closed: 'notesclosed' };
// how many intents show as lines where an intent is passed by; how many open ones of one intent a list sends, and how many of all its intents; and the most of any intent on its own page
const MOST = require('../numbers')({ lines: 'IntentsShownAsLines', open: 'IntentsShownOpen', all: 'IntentsInsideAList', page: 'IntentsInsideOnAPage' });
const PLAIN = { page: 'open', only: 'open', else: 'closed' };      // where Mench does not say

/** The rule as Mench holds it, from the menus (apps/7748583.js, NotesInside): { page, only, else }, each 'open' or 'closed'. @param {any} tree */
const ruleOf = tree => { const at = { ...PLAIN }; for (const p of ((tree || {}).notesinside || {}).kids || []) { const c = (p.kids || []).find(k => k.key === 'open' || k.key === 'closed'); if (c && p.key in at) at[p.key] = c.key; } return at; };
/** How the intents inside one intent show: 'open', 'closed' (a line each) or 'steps'. said: what its writer says of it; starts: it begins a walk. */
const howOf = (place, { said = '', starts = false } = {}, rule = PLAIN) => said || (starts ? 'steps' : rule[place] || rule.else);

/* The part that reads Mench, handed what it needs (server.js):
     q, pub, legend      a read, the names, and the menus
     idsOf               an entity by the handle it was born with
     T, LIMITS, OPEN, CARD, present, readFor, reader             what a card is made of, and who reads it
     kinds()             of which kind an intent is, read from its words (apps/7880038.js) */
module.exports = ({ q, pub, legend, idsOf, T, LIMITS, OPEN, CARD, present, readFor, kinds = async () => Object.assign(() => undefined, { its: () => 'NULL' }), reader }) => {
  // what the writers of these intents say of the intents inside them, and which of them begin a walk: { said, starts }
  async function marks(ids) {
    const said = new Map(), starts = new Set(); if (!ids.length) return { said, starts };
    const at = await idsOf(q, Object.values(BORN)), says = new Map([[N(at[BORN.open]), 'open'], [N(at[BORN.closed]), 'closed']]);
    for (const r of await mench.links(q, { intent_in: ids, entity_type: T.mention, entity_in: [T.startEntity, ...[...says.keys()].filter(Boolean)], entity_out: mench.NONE, intent_out: mench.NONE }, 'intent_in, entity_in', 'id'))
      if (N(r.entity_in) === T.startEntity) starts.add(String(r.intent_in)); else said.set(String(r.intent_in), says.get(N(r.entity_in)));
    return { said, starts };
  }
  /* The intents inside each of these: a map from its id to { how, list, more, steps }.
       rows     the intents, each { id, creator }, whose words their reader may read
       place    'page', 'only', 'else'; 'lines', all of them as lines (one opened where it stands); 'all', every one of them open
       at       what marks() read of them
       deep     how many levels of open intents this stands in: two at the most, since an intent can lead back to itself */
  async function of(rows, place, at, deep = 0) {
    const out = new Map(), ids = rows.map(r => r.id); if (!ids.length) return out;
    const rule = ruleOf((await legend()).tree), me = reader(), whole = place !== 'only' && place !== 'else', each = new Map();
    for (const l of await mench.links(q, { intent_in: ids, entity_type: T.next, intent_out: mench.SOME, entity_in: mench.NONE, entity_out: mench.NONE, if: 'l.intent_out <> l.intent_in' }, 'l.intent_in, l.intent_out', `l.intent_in, ${listOrder.LEADS('l')}`)) {
      const k = String(l.intent_in), list = each.get(k) || []; if (!list.includes(String(l.intent_out))) list.push(String(l.intent_out)); each.set(k, list); }
    const open = new Set(), lines = new Set();
    for (const r of rows) {
      const k = String(r.id), all = each.get(k); if (!all) continue;
      let how = place === 'all' ? 'open' : howOf(place === 'lines' ? 'else' : place, { said: at.said.get(k), starts: at.starts.has(k) }, rule);
      if (how === 'open' && deep > 1) how = 'closed';
      const theirs = !!me && (N(r.creator) === N(me.id) || may(me, 'MayChangeIntents'));
      const list = how === 'steps' ? (theirs ? all.slice(0, MOST.page) : []) : all.slice(0, whole ? MOST.page : how === 'open' ? MOST.open : MOST.lines), into = how === 'open' ? open : lines;
      const sent = whole ? list : list.filter(id => into.has(id) || (into.size < MOST.all && !!into.add(id)));
      for (const id of sent) into.add(id);
      out.set(k, { how, list: sent, more: how === 'steps' ? 0 : all.length - sent.length, steps: how === 'steps' ? all.length : 0, by: N(r.creator) });
    }
    const read = async (set, columns) => (set.size ? mench.intents(q, { id: [...set], given: { limits: LIMITS } }, `${columns}, (${OPEN.replace('$L', ':limits')}) AS open`) : []);
    const cards = new Map((await present(await read(open, CARD), { embeds: 'else', deep: deep + 1 })).map(c => [String(c.id), c]));
    // an intent told as one line: its title, whether it says anything more (bare: it does not), and whose it is where another wrote it. One with a limit is read whole too (TITLE_PLAIN), and told only to whoever may read it (readFor)
    const isOf = await kinds(), heads = await read(lines, `p.id, p.hashtag, ${pub.TITLE_PLAIN('p.body')} AS body, position(E'\\n' in btrim(p.body, E' \\n\\r')) = 0 AS bare, p.entity_creator AS creator, ${isOf.its('p.body')} AS whole`), { bodies } = await readFor(heads), wholes = heads.map(r => (bodies.get(String(r.id)) === null ? '' : String(r.whole || '')));
    const names = await pub.lookup(q, [...bodies.values()].map(b => b || '').concat(wholes), heads.map(r => r.creator)), titles = new Map(heads.map((r, i) => [String(r.id), { ...r, is: isOf(wholes[i], names) }]));
    const line = (id, by) => { const r = titles.get(id); if (!r) return null; const b = bodies.get(id); if (b === null) return { id: N(r.id), hashtag: r.hashtag, closed: true };
      const a = names.un.get(N(r.creator)) || {}; return { id: N(r.id), hashtag: r.hashtag, title: pub.bare(pub.named(String(b || ''), names).trim()), ...(r.is ? { is: r.is } : {}), ...(r.bare ? { bare: true } : {}), ...(N(r.creator) === by ? {} : { author: { id: N(r.creator), handle: a.handle || '', name: a.name || '', cover: a.cover || '' } }) }; };
    const card = id => { const c = cards.get(id); return !c ? null : c.closed ? { id: c.id, hashtag: c.hashtag, closed: true } : { id: c.id, hashtag: c.hashtag, title: c.title, head: c.head, text: c.text, is: c.is, left: c.left, known: c.known, edits: c.edits, files: c.files, time: c.time, author: c.author, lang: c.lang, limited: c.limited || undefined, embeds: c.embeds, opens: c.opens, more: c.more, steps: c.steps }; };
    for (const x of out.values()) x.list = x.list.map(id => (x.how === 'open' ? card(id) : line(id, x.by))).filter(Boolean);
    return out;
  }
  return { of, marks };
};
Object.assign(module.exports, { MOST, BORN, ruleOf, howOf });
