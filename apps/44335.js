// Tree Map builds a tree as well as showing it: the whole tree of an intent with what each intent asks, its parts and new ones,
// changed in the page and written all at once, as one. What it does is said at the address in apps/44335.md.
// What Mench is, in full: https://mench.com/about
'use strict';
/* A part of an intent is the #hashtag its words give a line of its own: that is how a document and a walk have it too. The builder
   moves those lines and nothing else, and the line that says what the intent asks (@SingleChoice and the others, as Mench lists
   them under @HumanReplies). What a sentence names stays where it is. The words of an intent that is new are what was typed for it.

   No intent is written until the whole draft is published, and then all of it or none (server.js, writeTogether). Each intent the
   draft changes is written as its author would write it in the composer, under the same rules; one that changed since the tree was
   opened stops the publish, and so does one that leads somewhere its words do not name, which a change of its words would take away.
   A tree can be new from its first intent on: then that one, `top`, is one of the new ones, and who reads it reads all of them.
   Until it is published the draft waits on Mench (44335.drafts.js), and an AI model can write the first of it (44335.ai.js). */
const Mench = require('../engine/mench.js'), mench = require('../interactions'), { may } = require('../rights');
const ID = require('../ids'), N = Number;
const Sx = require('../say');                                  // what the server says in its own words: each text an entity on Mench
const MAY = require('../numbers')({ choices: 'ChoicesOnOnePage', drafted: 'IntentsInOneDraft' });

const PART = /^[ \t]*#([A-Za-z0-9]{1,55})[ \t\r]*$/, ALONE = /^[ \t]*@([A-Za-z0-9_]{1,55})[ \t\r]*$/;
/** the text of an intent, line by line: which lines are its parts, and which one says what it asks
    @param {string} text @param {(name: string) => boolean} isForm */
function read(text, isForm) {
  const lines = Mench.tokenize(String(text || '')), parts = [], form = { line: -1, name: '' };
  lines.forEach((l, i) => {
    if (l.code) return;
    const p = PART.exec(l.raw), f = p ? null : ALONE.exec(l.raw);
    if (p) parts.push({ line: i, name: p[1] });
    else if (f && form.line < 0 && isForm(f[1])) Object.assign(form, { line: i, name: f[1] });
  });
  return { lines: lines.map(l => l.raw), parts, form };
}
/** the text with its parts and what it asks set as said, every other line as it was: the parts fill the lines the parts had, in
    order, more of them follow the last, and a line too many goes
    @param {string} text @param {{ parts: string[], form: string }} set @param {(name: string) => boolean} isForm */
function rebuild(text, { parts, form }, isForm) {
  const was = read(text, isForm), out = was.lines.map(l => /** @type {string | null} */ (l)), places = was.parts.map(p => p.line);
  places.forEach((at, i) => { out[at] = i < parts.length ? '#' + parts[i] : null; });
  const more = parts.slice(places.length).map(p => '#' + p);
  if (more.length) { if (places.length) out[places[places.length - 1]] = [out[places[places.length - 1]], ...more].filter(x => x !== null).join('\n'); }
  const extra = places.length ? [] : more;
  if (was.form.line >= 0) out[was.form.line] = form ? '@' + form : null;
  else if (form) {
    if (places.length) { const first = places[0]; out[first] = ['@' + form, out[first]].filter(x => x !== null).join('\n'); }
    else extra.unshift('@' + form);
  }
  return [...out.filter(x => x !== null), ...extra].join('\n').replace(/\s+$/, '');
}
/** the words of a new intent, with what it asks and its parts under them @param {{ words: string, form: string, parts: string[], kept: string[] }} x */
const compose = ({ words, form, parts, kept }) => [String(words).replace(/\s+$/, ''), ...(form ? ['@' + form] : []), ...parts.map(p => '#' + p), ...kept].join('\n');

/**
 * @param {any} at
 *   q               the database
 *   pub             publish.js
 *   idsOf           born.idsOf
 *   tree            api.tree: the tree of an intent as a reader is shown it
 *   source          api.source: what its author typed, with names, to whoever may change it
 *   bodiesFor       the words each reader may read, by number
 *   forms           what @HumanReplies lists: [{ id, handle, name, cover }]
 *   asks            { id of a form: what it asks } (apps/44328.js)
 *   within          readers.within: the limits an intent written inside another carries
 *   write           server.js, writeTogether: several intents written as one, under the rules of one
 *   opened          (root, ids) → how often each page was opened by people who are not signed in (apps/44328.opened.js)
 */
module.exports = ({ q, pub, idsOf, tree, source, bodiesFor, forms, asks, within, write, opened = async () => new Map() }) => {
  const { Say, Refuse, parse } = pub;
  const known = async () => { const all = (await forms()).filter(f => asks[f.id]); return { list: all.map(f => ({ handle: f.handle, name: f.name, cover: f.cover, asks: asks[f.id] })), ids: new Map(all.map(f => [String(f.id), f.handle])), handles: new Map(all.map(f => [f.handle.toLowerCase(), f.handle])) }; };
  const changes = (me, p, loops) => N(p.creator) === me.id || (may(me, 'MayChangeIntents') && !loops.has(String(p.id)));      // (one that runs is changed by its author, or by its own Edit where publish.js lets)
  const tagged = s => String(s ?? '').replace(/^#/, '').trim();

  // The tree for whoever builds it: what each intent asks, its parts, which of them this member may change, how many people got to each, and how often visitors opened it
  async function page(site, me, tag) {
    const t = await tree(site, tag, me);
    if (!t || !t.intents.length || t.intents[0].closed) return null;
    const open = t.intents.filter(p => !p.closed), ids = open.map(p => String(p.id)), f = await known();
    const rows = ids.length ? await mench.intents(q, { id: ids }, 'p.id, p.version, p.entity_creator AS creator, p.body') : [];
    const bodies = await bodiesFor(rows, me), row = new Map(rows.map(r => [String(r.id), r]));
    const loopsId = N((await idsOf(q, ['Loops']).catch(() => ({}))).loops) || 0;
    const loops = new Set(loopsId && ids.length ? (await mench.links(q, { intent_in: ids, entity_in: loopsId, entity_out: mench.NONE, intent_out: mench.NONE }, 'intent_in')).map(r => String(r.intent_in)) : []);
    const root = t.intents[0];
    if (!changes(me, row.get(String(root.id)) || { creator: 0, id: root.id }, loops)) throw new Refuse(Sx('SayOnlyItsAuthorOrWhoeverMayChangeAnyIntentCanB8568', "Only its author, or whoever may change any {intent}, can build its tree"));
    const tagOf = new Map(open.map(p => [String(p.id), p.hashtag])), isForm = n => f.ids.has(String(n));
    const got = new Map(ids.length ? (await mench.links(q, { entity_type: [ID.START, ID.WENT, ID.SKIP], intent_out: root.id, intent_in: ids, entity_in: mench.SOME, by: 'l.intent_in' }, 'l.intent_in AS id, count(DISTINCT l.entity_in) AS n')).map(r => [String(r.id), N(r.n)]) : []);
    const seen = await opened(root.id, ids);
    const intents = t.intents.map(p => {
      if (p.closed) return { hashtag: p.hashtag, parent: p.parent, depth: p.depth, closed: true };
      const r = row.get(String(p.id)), body = bodies.get(String(p.id)), own = r && body !== null && body !== undefined ? read(body, isForm) : null;
      // (a part its words name and the tree does not have, past how far it was read, leaves the intent to its own Edit: the list here would drop it)
      const parts = own ? own.parts.map(x => tagOf.get(String(x.name))) : [], whole = parts.every(Boolean);
      return { hashtag: p.hashtag, parent: p.parent, depth: p.depth, title: p.title, text: p.text, known: p.known, limited: p.limited || undefined, got: got.get(String(p.id)) || 0, seen: seen.get(String(p.id)) || undefined, blank: (!!own && !String(body).trim()) || undefined,      // (one only ever named: nobody has written its words)
        may: !!own && whole && changes(me, r, loops) || undefined, v: r ? String(r.version) : undefined,
        parts: parts.filter(Boolean), form: own && own.form.name ? f.ids.get(String(own.form.name)) : '',
        others: (p.next || []).filter(h => !parts.includes(h)) };
    });
    return { ok: true, root: root.hashtag, count: intents.length, more: t.more || undefined, forms: f.list, most: MAY.choices, intents };
  }

  /** the draft a page sends, checked for its shape @param {any} body @param {Map<string, string>} handles */
  function draft(body, handles) {
    const no = () => new Say(Sx('SayThatWasNotReadable', "That was not readable"));
    const made = new Map(), changed = [], seen = new Set();
    const form = x => { const h = String(x || '').replace(/^@/, ''); if (!h) return ''; const known = handles.get(h.toLowerCase()); if (!known) throw no(); return known; };
    const parts = list => { if (!Array.isArray(list) || list.length > MAY.drafted) throw no(); return list.map(x => {
      if (x && typeof x === 'object') { const key = String(x.new || ''); if (!key || seen.has(key)) throw no(); seen.add(key); return { new: key }; }
      const h = tagged(x); if (!/^[A-Za-z0-9]{1,55}$/.test(h)) throw no(); return h; }); };
    const given = Object.entries(body && typeof body.made === 'object' && body.made || {});
    if (!Array.isArray(body && body.changes)) throw no();
    if (given.length + body.changes.length > MAY.drafted) throw new Say(Sx('SayThatIsTooManyAtOncePublishSomeOfThemFirst5og9', "That is too many at once. Publish some of them first"));
    const top = body.top ? String(body.top) : ''; if (top && !given.some(([k]) => k === top)) throw no();
    for (const [key, x] of given) {
      const words = String((x && x.words) || '').replace(/\r\n?/g, '\n').trim();
      if (!words) throw new Say(Sx('SayEveryNewPartNeedsItsWords', "Every new part needs its words"));
      made.set(key, { words, form: form(x.form), parts: parts(x.parts || []) });
    }
    for (const x of body.changes) {
      const hashtag = tagged(x && x.hashtag);
      if (!/^[A-Za-z0-9]{1,55}$/.test(hashtag) || !Array.isArray(x.was)) throw no();
      if (changed.some(c => c.hashtag.toLowerCase() === hashtag.toLowerCase())) throw no();
      changed.push({ hashtag, v: String(x.v || ''), was: x.was.map(tagged), parts: parts(x.parts), form: form(x.form) });
    }
    // every new part is under the first intent of a new tree or one the draft changes, itself or through other new ones: nothing is written that leads nowhere
    const reached = new Set(), go = list => list.forEach(p => { if (typeof p === 'object' && !reached.has(p.new)) { if (!made.has(p.new)) throw no(); reached.add(p.new); go(made.get(p.new).parts); } });
    if (top) { if (seen.has(top)) throw no(); go([{ new: top }]); } changed.forEach(c => go(c.parts));
    if (reached.size !== made.size) throw no();
    return { made, changed, top };
  }

  // The whole draft, written as one
  async function publish(site, me, body) {
    const f = await known(), isForm = n => f.handles.has(String(n).toLowerCase()), { made, changed, top } = draft(body, f.handles);
    if (!changed.length && !top) return { ok: true, interactions: 0, made: [], changed: [] };
    const stale = tag => new Say(Sx('SayChangedSinceYouOpenedTheTreeOpenItAgainAndYo9ne1', "#{} changed since you opened the tree. Open it again, and your draft is kept", tag));
    const tags = new Set(), parents = [];
    for (const c of changed) {
      const [v] = await mench.intents(q, { named: c.hashtag }, 'p.id, p.version, p.hashtag, p.entity_creator AS creator');
      const s = v ? await source(site, c.hashtag, me) : null;
      if (!s) throw new Refuse(Sx('SayYouCannotChange0fja', "You cannot change #{}", c.hashtag));
      if (String(v.version) !== c.v) throw stale(s.hashtag);
      const was = read(s.text, isForm), now = was.parts.map(p => p.name.toLowerCase());
      if (now.join() !== c.was.map(x => x.toLowerCase()).join()) throw stale(s.hashtag);
      // every intent it leads to is named in its words: one that is not would be taken away by changing them
      const parsed = await parse(q, s.text), said = new Set(parsed.refs.filter(r => r.sign === '#' && !r.creates && r.node).map(r => N(r.node.id)));
      const leads = await mench.links(q, { intent_in: s.id, entity_type: ID.NEXT, entity_in: mench.NONE, entity_out: mench.NONE }, 'intent_out');
      if (leads.some(l => l.intent_out !== null && !said.has(N(l.intent_out)))) throw new Say(Sx('SayPointsSomewhereItsWordsDoNotNameChangeItByIt2taz', "#{} {points} somewhere its words do not name. Change it by its Edit", s.hashtag));
      c.parts.forEach(p => { if (typeof p === 'string') tags.add(p); });
      parents.push({ ...c, id: s.id, hashtag: s.hashtag, author: N(v.creator), text: s.text, parsed });
    }
    for (const x of made.values()) x.parts.forEach(p => { if (typeof p === 'string') tags.add(p); });
    const theirs = new Map();
    for (const tag of tags) {
      const [p] = await mench.intents(q, { named: tag }, 'p.hashtag');
      if (!p) throw new Say(Sx('SayIsNotAnIntent42j8', "#{} is not {an intent}", tag));
      theirs.set(tag.toLowerCase(), p.hashtag);
    }
    // the words as they will be, but for the hashtags the new ones have not been given yet: what the rules of writing are asked about
    const named = parts => parts.filter(p => typeof p === 'string').map(p => theirs.get(p.toLowerCase()));
    const checks = [...parents.map(p => ({ edit: String(p.id), text: rebuild(p.text, { parts: named(p.parts), form: p.form }, isForm) })),
      ...[...made.values()].map(x => ({ edit: null, text: compose({ words: x.words, form: x.form, parts: named(x.parts), kept: [] }) }))];
    return write(site, me, checks, async (one, run) => {
      for (const p of parents) { const [now] = await mench.intents(run, { id: p.id }, 'p.version'); if (!now || String(now.version) !== p.v) throw stale(p.hashtag); }
      const done = [];
      const add = async (key, kept) => {                       // a new part and all under it, the deepest first, so that each names its own by their hashtags
        const x = made.get(key), parts = [];
        for (const p of x.parts) parts.push(typeof p === 'string' ? theirs.get(p.toLowerCase()) : await add(p.new, kept));
        const r = await one(compose({ words: x.words, form: x.form, parts, kept }), { key });
        done.push(r); return r.hashtag;
      };
      for (const p of parents) {
        // a part written under an intent that is kept to some is read by whoever reads that intent, as one typed inside its words is
        const kept = p.parts.some(x => typeof x === 'object') ? await within(p.parsed.refs, me, p.author, run) : [];
        const parts = [];
        for (const x of p.parts) parts.push(typeof x === 'string' ? theirs.get(x.toLowerCase()) : await add(x.new, kept));
        const text = rebuild(p.text, { parts, form: p.form }, isForm);
        done.push(await one(text, { edit: String(p.id), hashtag: p.hashtag }));
      }
      const root = top ? await add(top, body.only ? [';@' + N(me.id)] : []) : undefined;      // (a new tree is open to everybody, or kept to who wrote it, all of it alike)
      return { ok: true, root, interactions: done.reduce((n, r) => n + r.interactions, 0), made: done.filter(r => !r.edit).map(r => r.hashtag), changed: parents.map(p => p.hashtag) };
    });
  }
  /** A tree that is not there yet: what the builder needs to begin one */
  const begin = async () => ({ ok: true, root: '*1', count: 0, forms: (await known()).list, most: MAY.choices, intents: [] });
  return { page, begin, known, publish };
};
Object.assign(module.exports, { read, rebuild, compose });
