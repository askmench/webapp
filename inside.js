'use strict';
/* The notes inside a note: which of the notes it leads on to show with it, and how open.

   Shervin, 14 December 2026, 1:54 am: "if there are immediate hashtag references, their content should be visible with an
   indentation, and the user should be able to toggle each hashtag reference's content open and closed. By default, it's
   open ... more like a comprehensive menu". 22 December, 1:27 pm: "Give me one rule for what opens, kept on the ledger so a
   note's writer can change it for their note", and with it "Start notes inside a note closed in feeds" and "Show a walk one
   step at a time".

   The rule: a note is open where you came to read it, and one line where you pass it by.

     on its own page           each note inside it is open: its words, its photos, and what it leads on to as one line each
     as the only reply         open too: the one answer to the note you are reading is what you came for
     everywhere else           one line each, by title: a feed, a profile, a search, a conversation, one reply of several.
                               Five of them, and how many more there are
     a walk (@Start)           its steps are not shown before it is begun, only how many there are. Its writer can open them

   On the ledger it is @NotesInside: each place stands under it and holds the choice that counts there, @NotesOpen or
   @NotesClosed. A note that references one of the two says so for itself wherever it is read, a walk too; of both, the last one
   written holds. A press opens or closes one for its reader alone, for as long as the page is open: nothing is written.

   A note leads on to another by a plain #hashtag in its words (a Next link). What a reply answers (+#), a copy's original
   (=#) and a limit (:#) are not that, and a poll's notes are its options. A note a reader may not open comes with its
   hashtag alone. What the page does with this is embedBlock and rich in page/posts.js. What Mench is, in full:
   https://mench.com/about */
const ledgerOrder = require('./ledgerorder');
const N = Number, BORN = { open: 'notesopen', closed: 'notesclosed' };
// how many notes show as lines where a note is passed by; how many open ones of one note a list sends, and how many of all its notes; and the most of any note on its own page
const MOST = { lines: 5, open: 40, all: 600, page: 400 };
const PLAIN = { page: 'open', only: 'open', else: 'closed' };      // where the ledger does not say

/** The rule as the ledger holds it, from the menus (menus.js, NotesInside): { page, only, else }, each 'open' or 'closed'. @param {any} tree */
const ruleOf = tree => { const at = { ...PLAIN }; for (const p of ((tree || {}).notesinside || {}).kids || []) { const c = (p.kids || []).find(k => k.key === 'open' || k.key === 'closed'); if (c && p.key in at) at[p.key] = c.key; } return at; };
/** How the notes inside one note show: 'open', 'closed' (a line each) or 'steps'. said: what its writer says of it; starts: it begins a walk. */
const howOf = (place, { said = '', starts = false } = {}, rule = PLAIN) => said || (starts ? 'steps' : rule[place] || rule.else);

/* The part that reads the ledger, handed what it needs (server.js):
     q, pub, legend      a read, the names, and the menus
     idsOf               a source by the handle it was born with
     T, LIMITS, OPEN, CARD, TITLE, present, readFor, isAdmin, reader    what a card is made of, and who reads it */
module.exports = ({ q, pub, legend, idsOf, T, LIMITS, OPEN, CARD, TITLE, present, readFor, isAdmin, reader }) => {
  // what the writers of these notes say of the notes inside them, and which of them begin a walk: { said, starts }
  async function marks(ids) {
    const said = new Map(), starts = new Set(); if (!ids.length) return { said, starts };
    const at = await idsOf(q, Object.values(BORN)), says = new Map([[N(at[BORN.open]), 'open'], [N(at[BORN.closed]), 'closed']]);
    for (const r of await q(`SELECT post_in, user_in FROM mench.links WHERE post_in = ANY($1) AND type = $2 AND user_in = ANY($3) AND user_out IS NULL AND post_out IS NULL ORDER BY id`, [ids, T.mention, [T.startUser, ...[...says.keys()].filter(Boolean)]]))
      if (N(r.user_in) === T.startUser) starts.add(String(r.post_in)); else said.set(String(r.post_in), says.get(N(r.user_in)));
    return { said, starts };
  }
  /* The notes inside each of these: a map from its id to { how, list, more, steps }.
       rows     the notes, each { id, creator }, whose words their reader may read
       place    'page', 'only', 'else'; 'lines', all of them as lines (one opened where it stands); 'all', every one of them open
       at       what marks() read of them
       deep     how many levels of open notes this stands in: two at the most, since a note can lead back to itself */
  async function of(rows, place, at, deep = 0) {
    const out = new Map(), ids = rows.map(r => r.id); if (!ids.length) return out;
    const rule = ruleOf((await legend()).tree), me = reader(), whole = place !== 'only' && place !== 'else', each = new Map();
    for (const l of await q(`SELECT l.post_in, l.post_out FROM mench.links l WHERE l.post_in = ANY($1::bigint[]) AND l.type = $2 AND l.post_out IS NOT NULL AND l.post_out <> l.post_in
        AND l.user_in IS NULL AND l.user_out IS NULL ORDER BY l.post_in, ${ledgerOrder.LEADS('l')}`, [ids, T.next])) {
      const k = String(l.post_in), list = each.get(k) || []; if (!list.includes(String(l.post_out))) list.push(String(l.post_out)); each.set(k, list); }
    const open = new Set(), lines = new Set();
    for (const r of rows) {
      const k = String(r.id), all = each.get(k); if (!all) continue;
      let how = place === 'all' ? 'open' : howOf(place === 'lines' ? 'else' : place, { said: at.said.get(k), starts: at.starts.has(k) }, rule);
      if (how === 'open' && deep > 1) how = 'closed';
      const theirs = !!me && (N(r.creator) === N(me.id) || isAdmin(me));
      const list = how === 'steps' ? (theirs ? all.slice(0, MOST.page) : []) : all.slice(0, whole ? MOST.page : how === 'open' ? MOST.open : MOST.lines), into = how === 'open' ? open : lines;
      const sent = whole ? list : list.filter(id => into.has(id) || (into.size < MOST.all && !!into.add(id)));
      for (const id of sent) into.add(id);
      out.set(k, { how, list: sent, more: how === 'steps' ? 0 : all.length - sent.length, steps: how === 'steps' ? all.length : 0, by: N(r.creator) });
    }
    const read = async (set, columns) => (set.size ? q(`SELECT ${columns}, (${OPEN.replace('$L', '$2')}) AS open FROM mench.posts p WHERE p.id = ANY($1::bigint[])`, [[...set], LIMITS]) : []);
    const cards = new Map((await present(await read(open, CARD), { embeds: 'else', deep: deep + 1 })).map(c => [String(c.id), c]));
    // a note told as one line: its title, whether it says anything more (bare: it does not), and whose it is where another wrote it
    const heads = await read(lines, `p.id, p.hashtag, ${TITLE('p.body')} AS body, position(E'\\n' in btrim(p.body, E' \\n\\r')) = 0 AS bare, p.creator`), { bodies } = await readFor(heads), names = await pub.lookup(q, [...bodies.values()].map(b => b || ''), heads.map(r => r.creator)), titles = new Map(heads.map(r => [String(r.id), r]));
    const line = (id, by) => { const r = titles.get(id); if (!r) return null; const b = bodies.get(id); if (b === null) return { id: N(r.id), hashtag: r.hashtag, closed: true };
      const a = names.un.get(N(r.creator)) || {}; return { id: N(r.id), hashtag: r.hashtag, title: pub.named(String(b || ''), names).trim(), ...(r.bare ? { bare: true } : {}), ...(N(r.creator) === by ? {} : { author: { id: N(r.creator), handle: a.handle || '', name: a.name || '', cover: a.cover || '' } }) }; };
    const card = id => { const c = cards.get(id); return !c ? null : c.closed ? { id: c.id, hashtag: c.hashtag, closed: true } : { id: c.id, hashtag: c.hashtag, title: c.title, text: c.text, known: c.known, files: c.files, time: c.time, author: c.author, lang: c.lang, limited: c.limited || undefined, embeds: c.embeds, opens: c.opens, more: c.more, steps: c.steps }; };
    for (const x of out.values()) x.list = x.list.map(id => (x.how === 'open' ? card(id) : line(id, x.by))).filter(Boolean);
    return out;
  }
  return { of, marks };
};
Object.assign(module.exports, { MOST, BORN, ruleOf, howOf });
