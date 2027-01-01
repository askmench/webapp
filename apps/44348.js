// @ts-check
// Documents: an intent and every intent it leads to, read as one document. What Mench is, in full: https://mench.com/about
'use strict';
const mench = require('../interactions'), spaces = require('../spaces');
const Sx = require('../say');
/* About is the intent #about, and the intents it leads to.

   What a document holds
     - the intent it is given, and every intent it leads to by a #hashtag on a line of its own, in the order their writers gave
       them. An intent named inside a sentence is a reference to press: what that one leads to is a document of its own
     - under an entity an intent references on a line of its own, where the intent also references @EntityList: the entities that one
       lists, as Mench has them now (the kinds of link, the AI models, the shelves of Connectors). For @apps, the apps
       the reader is offered
   It is read as its reader may read it. An intent they may not open is there by its hashtag alone, with nothing under it.

   The same document is a page (apps/44348.page.js), Markdown at /hashtag.md for a reader that runs no page, and, for the
   intent that stands for the site itself, the index at /llms.txt. */
const N = Number, low = s => String(s).toLowerCase(), LIST = 'SourceList';
const REF = /^[ \t]*[-+!?:;.,|=_~^*]?[@#][A-Za-z0-9_]/, ALONE = /^[ \t]*@([A-Za-z0-9_.]+)[ \t]*$/;
const plain = t => String(t || '').replace(/[\u200b\u2060]/g, '');      // a sign kept from being a reference by a character nobody sees is the sign alone, where nothing reads references
const DEEP = 4;      // how far down an index goes
const SHOWS = require('../numbers')({ list: 'EntitiesInAListOfADocument', keep: ['SecondsADocumentIsKept', 1000] });                              // the most entities one list shows; how long a visitor's reading is given again while Mench moves, in milliseconds

/**
 * q         asks the database
 * tree      an intent's whole tree as this reader may read it (api.tree)
 * cards     intents by their ids, as this reader may read them (present)
 * idsOf     entities by the handles they were born with
 * apps      the apps a reader is offered on a site: [{ handle, name, cover, about, href }]
 * include   the type of link that places an entity under another; order: the order of what stands under one, in SQL
 * leads     the type of link by which an intent leads on to another; line: that it does so on a line of its own, in SQL
 * seen      the condition, in SQL, that a reader may see an entity that is a file: (alias, reader's id) => SQL
 * pulse     Mench's pulse
 * @param {{ q: Mench.Query, tree: (site: any, tag: string, me: any, o: any) => Promise<any>, cards: (ids: any[], me: any) => Promise<any[]>, idsOf: (q: Mench.Query, handles: string[]) => Promise<Record<string, number>>,
 *   apps: (site: any, me: any) => Promise<any[]>, include: number, order: string, leads: number, line: (link: string, intent: string) => string, seen: (alias: string, reader: number) => string, pulse: () => Promise<any> }} at
 */
module.exports = ({ q, tree, cards, idsOf, apps, include, order, leads, line, seen, pulse }) => {
  /** @type {Map<string, any>} */ const kept = new Map();

  /** @param {any} site @param {string} tag @param {any} me */
  async function read(site, tag, me) {
    if (me) return make(site, tag, me);
    // a visitor's reading is the same for every visitor: made again when Mench has moved, and not more than three times a minute
    const key = N(site.id) + '/' + low(tag), at = Date.now(), now = String(await pulse()), had = kept.get(key);
    if (had && (had.pulse === now || at - had.at < SHOWS.keep)) return had.said;
    const said = make(site, tag, null); if (kept.size > 200) kept.clear();
    kept.set(key, { at, pulse: now, said }); said.catch(() => kept.delete(key));
    return said;
  }

  /** @param {any} site @param {string} tag @param {any} me */
  async function make(site, tag, me) {
    const t = await tree(site, tag, me, { own: true });
    if (!t || !t.intents.length) return null;
    const intents = t.intents.map(({ id, hashtag, depth, parent, title, text, known, files, limited, closed, next }) => ({ id, hashtag, depth, parent, title, text, known, files, limited: limited || undefined, closed, next }));
    // the entities that open a line of these intents: what each is called and its picture, for the page to draw beside the line
    const opens = p => p.closed ? [] : String(p.text).split('\n').map(l => /^[ \t]*@([A-Za-z0-9_.]+)(?=[ \t]|$)/.exec(l)).filter(m => m && p.known.some(k => k.split(' ')[0] === '@' + m[1])).map(m => ({ handle: m[1], alone: ALONE.test(m.input) }));
    const names = [...new Set(intents.flatMap(p => opens(p).map(o => low(o.handle))))], entities = {};
    const rows = names.length ? await mench.entities(q, { named: names }, `id, handle, coalesce(nullif(name, ''), handle) AS name, coalesce(cover, '') AS cover, split_part(coalesce(bio, ''), E'\\n', 1) AS about`) : [];
    for (const r of rows) entities[low(r.handle)] = { id: N(r.id), handle: r.handle, name: r.name, cover: r.cover, about: r.about };
    const ids = await idsOf(q, [LIST, 'apps']), mark = N(ids[low(LIST)]) || 0, shelf = N(ids.apps) || 0;
    // the lists: of each entity alone on its line, in an intent that asks for them
    const want = new Map();
    for (const p of intents) { const alone = opens(p).filter(o => o.alone).map(o => entities[low(o.handle)]).filter(Boolean); if (mark && alone.some(s => s.id === mark)) want.set(p, alone.filter(s => s.id !== mark)); }
    if (want.size) await spaces.now();      // (who is in a space is told to whoever opens it)
    const of = [...new Set([...want.values()].flat().map(s => s.id))], lists = new Map();
    if (of.length) for (const r of await q(`SELECT x.* FROM (SELECT l.entity_in AS list, u.id, u.handle, coalesce(nullif(u.name, ''), u.handle) AS name, coalesce(u.cover, '') AS cover, split_part(coalesce(u.bio, ''), E'\\n', 1) AS about, row_number() OVER (PARTITION BY l.entity_in ORDER BY ${order}) AS place
        FROM mench.active_links l JOIN mench.active_entities u ON u.id = l.entity_out WHERE l.entity_in = ANY($1::bigint[]) AND l.entity_type = $2 AND l.intent_in IS NULL AND l.intent_out IS NULL AND ${seen('u', me ? N(me.id) : 0)} AND NOT ${spaces.UNTOLD('l', me ? N(me.id) : 0)}) x WHERE x.place <= ${SHOWS.list} ORDER BY x.list, x.place`, [of.filter(id => id !== shelf), include])) {
      const list = lists.get(N(r.list)) || []; if (!list.some(x => low(x.handle) === low(r.handle))) list.push({ handle: r.handle, name: r.name, cover: r.cover, about: r.about }); lists.set(N(r.list), list); }
    if (shelf && of.includes(shelf)) lists.set(shelf, (await apps(site, me)).map(a => ({ handle: a.handle, name: a.name, cover: a.cover, about: a.about, href: a.href || undefined })));
    for (const [p, all] of want) { const has = all.filter(s => (lists.get(s.id) || []).length); if (has.length) p.lists = Object.fromEntries(has.map(s => [low(s.handle), lists.get(s.id)])); }
    const drop = Object.values(entities).find(s => s.id === mark);      // @EntityList has done its work once the lists stand there: it is not shown beside them
    return { root: t.root, count: t.count, more: t.more || undefined, up: await above(intents[0], me), mark: drop ? drop.handle : undefined, intents, entities: Object.fromEntries(Object.entries(entities).map(([k, { id, ...s }]) => [k, s])) };
  }
  // the documents this one is a part of: the intents that lead to the one at its top on a line of their own, as this reader may read them
  async function above(top, me) {
    if (top.closed) return [];
    const rows = await mench.links(q, { with: { p: 'intent_in' }, intent_out: top.id, entity_type: leads, entity_in: mench.NONE, entity_out: mench.NONE, if: line('l', 'p') }, 'DISTINCT l.intent_in AS id', 'l.intent_in', 6);
    return rows.length ? (await cards(rows.map(r => r.id), me)).filter(c => !c.closed && c.id !== top.id).slice(0, 3).map(c => ({ hashtag: c.hashtag, title: c.title })) : [];
  }

  /* ---------- the same as text ---------- */
  // One intent of it: its title, its words, the lists it shows, and last its own hashtag with what it references besides
  const said = (/** @type {any} */ p, /** @type {any} */ d, where = '') => {
    const says = [], refs = ['#' + p.hashtag], leads = new Set(p.next.map(h => '#' + low(h)));
    for (const l of String(p.text || '').split('\n')) {
      const t = l.trim(), m = ALONE.exec(l), list = m && p.lists ? p.lists[low(m[1])] : null;
      if (leads.has(low(t)) || (m && d.mark && p.lists && low(m[1]) === low(d.mark))) continue;      // said below as a heading of its own, or done
      if (list) says.push('', '@' + m[1] + ':', '', ...list.map(x => '- **' + x.name + '** (@' + x.handle + ')' + (x.about ? ': ' + x.about : '')), '');
      else if (REF.test(l) && /^\S+$/.test(t)) refs.push(t);
      else says.push(/^@[A-Za-z0-9_]/.test(t) ? '- ' + t : l);
    }
    // the photos and videos it shows, each by its address (one that opens for its readers alone has none here), and what it shows where that is said in words (3904406.shows.js)
    const shows = (p.files || []).filter((/** @type {any} */ f) => f.url && (!f.sealed || f.shows)).map((/** @type {any} */ f) => (f.sealed ? '@' + f.handle : (f.kind === 'photo' ? '!' : '') + '[@' + f.handle + '](' + (/^\//.test(f.url) ? where : '') + f.url + ')')
      + (f.shows ? ' ' + f.shows : '')).join('\n');
    return { says: plain(says.join('\n')).replace(/\n{3,}/g, '\n\n').trim(), shows, refs: refs.join(' ') };
  };
  /** the whole of a document as Markdown: its intents, and last where the text of each entity they name is @param {any} d @param {string} [where] */
  const markdown = (d, where = '') => d.intents.filter(p => !p.closed).map(p => { const s = said(p, d, where); return '#'.repeat(Math.min(p.depth + 1, 6)) + ' ' + plain(p.title) + '\n\n' + [s.says, s.shows, s.refs].filter(Boolean).join('\n\n'); }).join('\n\n') + '\n'
    + (where ? '\n' + Sx('SayEachEntityNamedHereHasATextOfItsOwnAtHandleM3nh7', "Each {entity} named here has a text of its own at {}/@Handle.md, and each {intent} at {}/Hashtag.md.", where, where) + '\n' : '');
  /** what a program reads first (/llms.txt): the intent at the top, and everything it leads to down to DEEP steps below it, each under the one that leads there, with where its text is. What is beyond that stands in the text of
      the one above it. About leads its readers by what they choose, so its chapters stand a few steps down @param {any} d @param {string} name @param {string} where */
  const index = (d, name, where) => {
    const [top] = d.intents, first = p => said(p, d).says.split('\n').find(l => l.trim()) || '', at = p => '[' + plain(p.title).replace(/[[\]]/g, '') + '](' + where + '/' + p.hashtag + '.md)', line = p => '- ' + at(p) + (first(p) ? ': ' + first(p) : '');
    return ['# ' + name, '> ' + first(top), line(top), ...d.intents.filter(p => !p.closed && p.depth > 0 && p.depth <= DEEP).reduce((all, p) => { if (p.depth === 1) all.push(['## ' + plain(p.title), '', line(p)]); else all[all.length - 1].push('  '.repeat(p.depth - 2) + line(p)); return all; }, /** @type {string[][]} */ ([])).map(x => x.join('\n'))].join('\n\n') + '\n';
  };
  return { read, markdown, index, forget: () => kept.clear() };
};
Object.assign(module.exports, { LIST });
