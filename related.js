// @ts-check
// Related: what takes its name from an entity. New Entity comes from Entities, so whoever renames Entities is shown New Entity in its new
// words, and everything else that says it, and changes them together. What Mench is, in full: https://mench.com/about
'use strict';
/* A rename reaches the site in three ways:
     - the texts of the site say a term by its entity ({space}, terms.js), so they follow by themselves;
     - an entity whose name comes from another follows it with the link @NamedAfter ("Named After"): New Entity stands under Entities. Each is a
       name somebody chose, so it is changed by whoever renames, beside the one it comes from, and never behind their back;
     - a description, the words on a link and an intent say it in passing. They are looked for among what the platform itself wrote.
   Nothing here decides by a word: a person reads each change before it is written.

     of(u)                    the names that come from this entity, and how many texts of the site say it
     plan(u, to)              what would change if it were called `to`: { texts, root, groups, others }, each line with a key of its own
     write(run, …)            the entities and links whose keys were ticked, in the transaction of the rename itself
     intents(site, me, …)       the intents that were, each saved as an edit of it once the rename is written */
const born = require('./born'), terms = require('./terms'), order = require('./ledgerorder');
const { ENTITY, INCLUDE, APPS, FORM_SETTINGS: FIELDS, NEXT } = require('./ids');
const MAY = require('./numbers')({ related: 'TextsFoundByARename', around: 'CharactersAroundAnOldName' });
const N = Number;

/* ---------- words ---------- */
const escaped = (/** @type {string} */ s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), lastOf = (/** @type {string} */ s) => s.slice(s.lastIndexOf(' ') + 1);
// what stands for something else in a text and is never read for words: a value, code, an address, a reference, and a quotation that gives
// its day (a date, a colon, the words in quotation marks), which stays as it was said
const KEPT = '\\b(?:19|20)\\d\\d: ?"[^"\\n]*"|\\{[^{}\\n]*\\}+|`[^`\\n]*`|"[A-Za-z_ ]+"\\s*:|https?:\\/\\/\\S+|[@#][A-Za-z0-9_]+';
/**
 * Every form of the old name with the new one, and the two ways of finding them: in a text, and in a handle.
 * @param {string} was @param {string} now @param {{ term?: boolean, short?: boolean, shown?: string[], keys?: string[] }} [as] `term`: a word for a kind of thing, said in any
 *   form ("a space", "spaces"). Any other name (Genie AI, Drive) is said as it is written, so only that is looked for, and what the texts of the
 *   site call it (`keys`: Mench for MENCH, Genie for Genie AI). `short`: the texts also say the last word of it alone (AI Models, "a model").
 *   `shown`: the tags that name nothing on the ledger, said for any of their kind ("#intent finds one intent"), which are a word like another
 */
function wordsOf(was, now, { term = true, short = false, shown = [], keys = [] } = {}) {
  const pairs = /** @type {[string, string][]} */ (term ? terms.swaps(was, now) : was.trim() !== now.trim() ? [[was.trim(), now.trim()]] : []), a = lastOf(was), b = lastOf(now);
  if (term && short && a !== was && a.toLowerCase() !== b.toLowerCase()) for (const p of terms.swaps(a, b)) if (!pairs.some(x => x[0] === p[0])) pairs.push(p);
  if (!pairs.length) return null;
  if (!term) for (const k of keys) { const a = k.replace(/^an? /i, ''), b = terms.say(a, () => now.trim()); if (/^[A-Za-z]/.test(a) && a !== b && !pairs.some(x => x[0] === a)) pairs.push([a, b]); }
  const to = new Map(pairs), forms = pairs.map(p => p[0]).sort((x, y) => y.length - x.length).map(escaped).join('|');
  const inText = new RegExp('(' + KEPT + ')|(?<![A-Za-z0-9]|[A-Za-z]-)(?:([Aa])n? )?([Ss]ub)?(' + forms + ')(?![A-Za-z0-9]|-[A-Za-z])', 'g');      // (never a part of a compound: space-separated)
  const run = (/** @type {string} */ s) => s.replace(/[^A-Za-z0-9]/g, ''), camel = new Map(pairs.filter(p => p[0].split(' ').every(w => /^[A-Z]/.test(w))).map(p => [run(p[0]), run(p[1])]));
  if (!term && !camel.size) camel.set(run(was), run(now));
  const inHandle = camel.size ? new RegExp('(?:(?<=^|[a-z0-9])(An?))?(' + [...camel.keys()].sort((x, y) => y.length - x.length).join('|') + ')(?![a-z])', 'g') : null;
  return { to, shown: new Set(shown), forms, pattern: '(^|[^A-Za-z0-9])([Ss]ub)?(' + forms + ')([^A-Za-z0-9]|$)', inText, inHandle, camel };
}
/** @typedef {NonNullable<ReturnType<typeof wordsOf>>} Words */
/** a text in the new words, and where it changed: [where, what it said, what it says] @param {string} text @param {Words} w */
function said(text, w) {
  /** @type {[number, string, string][]} */ const spots = [], shut = terms.apart(String(text || ''));
  const now = String(text || '').replace(w.inText, (all, kept, art, sub, form, at) => {
    let out = '';
    if (kept !== undefined) { const as = w.shown.has(kept.toLowerCase()) && w.to.get(kept.slice(1)); if (!as) return all; out = kept[0] + as.replace(/[^A-Za-z0-9]/g, ''); }
    else {
      if (shut.some(([a, b]) => at < b && at + all.length > a)) return all;
      let word = w.to.get(form) || form; if (sub) word = sub + word[0].toLowerCase() + word.slice(1);
      out = (art ? (art === 'A' ? 'A' : 'a') + terms.article(word).slice(1) + ' ' : '') + word;
    }
    spots.push([at, all, out]); return out; });
  return { now, spots };
}
/** a handle or a hashtag in the new words @param {string} handle @param {Words} w */
function tagged(handle, w) {
  for (const [a, b] of w.camel) if (handle === a.toLowerCase()) return b.toLowerCase();      // written small, whole: @tasks
  const shut = terms.apartTag(handle);
  return w.inHandle ? handle.replace(w.inHandle, (m, art, form, at) => { if (shut.some(([a, b]) => at < b && at + m.length > a)) return m; const word = w.camel.get(form) || form; return (art ? 'A' + terms.article(word).slice(1) : '') + word; }) : handle;
}
/** the first place a text changes, with a little of what stands around it: [before, was, now, after] @param {string} text @param {[number, string, string][]} spots */
function glimpse(text, spots) {
  const [at, was, now] = spots[0], line = (/** @type {string} */ s) => s.replace(/\s+/g, ' ');
  const from = Math.max(0, at - MAY.around), to = Math.min(text.length, at + was.length + MAY.around), a = text.slice(from, at), b = text.slice(at + was.length, to);
  return [(from ? '…' : '') + line(from ? a.replace(/^\S*\s/, '') : a), was, now, line(to < text.length ? b.replace(/\s\S*$/, '') : b) + (to < text.length ? '…' : '')];
}

/**
 * @param {{ q: Mench.Query, pool: any, pub: any, home: number, realPeople: (ids: any[]) => Promise<{ human: Set<number> }>, hidden: (link: any) => Promise<boolean>, saying: (born: string) => number, saidAs?: (born: string) => string[], file?: () => string, log?: (line: string) => void }} at
 *   `home`: the site the platform itself is written on. `saying`: how many texts of the site say an entity, by its birth, and `saidAs` what they call it.
 *   `file`: what a photo, a video or a sound is, in SQL over an entity `u`
 */
module.exports = ({ q, pub, home, realPeople, hidden, saying, saidAs = () => [], file = () => 'false', log = () => {} }) => {
  const typeId = async () => N(await born.idOf(q, 'NamedAfter').catch(() => 0)) || 0;
  const COLS = `u.id, u.version, u.handle, u.name, coalesce(u.cover, '') AS cover, coalesce(u.bio, '') AS bio`;
  // what the platform wrote: born on its own site, last written there, or named after another. A photo, a video or a sound is somebody's
  // own, and the texts of the site say their terms by reference
  const OURS = async () => `(EXISTS (SELECT 1 FROM mench.chains c WHERE c.id = u.id AND c.domain = ${N(home)}) OR EXISTS (SELECT 1 FROM mench.chains c WHERE c.id = u.version AND c.domain = ${N(home)})
    OR EXISTS (SELECT 1 FROM mench.links f WHERE f.entity_out = u.id AND f.type = ${await typeId()} AND f.intent_in IS NULL AND f.intent_out IS NULL)) AND NOT ${file()} AND u.handle !~ '^Say[A-Z0-9]'`;
  // the AI models, makers and versions: under the picture of its maker, what each is said to be is the platform's own words
  const models = async () => { const ai = N(await born.idOf(q, 'AIApps').catch(() => 0)); if (!ai) return new Set();
    return new Set((await q(`WITH m AS (SELECT entity_out AS id FROM mench.links WHERE entity_in = $1 AND type = ${INCLUDE} AND entity_out IS NOT NULL AND intent_in IS NULL AND intent_out IS NULL)
      SELECT id FROM m UNION SELECT l.entity_out FROM mench.links l JOIN m ON l.entity_in = m.id WHERE l.type = ${INCLUDE} AND l.entity_out IS NOT NULL AND l.intent_in IS NULL AND l.intent_out IS NULL`, [ai])).map(r => N(r.id))); };

  /** the entities named after one, in the order they stand @param {number} id @returns {Promise<any[]>} */
  async function followers(id) {
    const type = await typeId(); if (!type) return [];
    return q(`SELECT ${COLS} FROM mench.links l JOIN mench.entities u ON u.id = l.entity_out WHERE l.entity_in = $1 AND l.type = $2 AND l.intent_in IS NULL AND l.intent_out IS NULL ORDER BY ${order.UNDER('l')} LIMIT ${MAY.related}`, [id, type]);
  }
  /** the entity this one is another number of: Spaces for Space. It is the one the site's texts go by, so what comes from it comes from both @param {any} u */
  async function rootOf(u) {
    const type = await typeId(); if (!type) return null;
    const above = await q(`SELECT ${COLS} FROM mench.links l JOIN mench.entities u ON u.id = l.entity_in WHERE l.entity_out = $1 AND l.type = $2 AND l.intent_in IS NULL AND l.intent_out IS NULL`, [u.id, type]);
    const single = (/** @type {string} */ s) => { const w = lastOf(s); return (s.slice(0, s.length - w.length) + terms.one(w)).toLowerCase(); };
    return above.find(a => single(a.name || '') === single(u.name || '')) || null;
  }
  const birthOf = async (/** @type {any} */ id) => { const [r] = await q(`SELECT ${born.BORN('u')} AS born FROM mench.entities u WHERE u.id = $1`, [id]); return r ? String(r.born || '') : ''; };
  // a word for a kind of thing, which the texts say in every form, and one they also say by its last word
  const isTerm = (/** @type {string} */ birth) => [...terms.LOW.values()].some(t => t.born.toLowerCase() === birth);
  const asOf = (/** @type {string} */ birth) => ({ term: isTerm(birth), short: [...terms.LOW.values()].some(t => t.last && t.born.toLowerCase() === birth), often: [...terms.LOW].some(([k, t]) => t.born.toLowerCase() === birth && terms.OFTEN.has(k)), keys: saidAs(birth) });
  // one the platform goes by: it wrote it, or its texts say it (a company, the site itself)
  const isOurs = async (/** @type {any} */ id, /** @type {string} */ birth) => saying(birth) > 0 || (await q(`SELECT 1 FROM mench.entities u WHERE u.id = $1 AND ${await OURS()}`, [id])).length > 0;

  // "#intent", "@entity": where an intent or an entity goes by it, it is a reference and follows that one (refnames.js). Where none does, it is said for any of its kind
  async function shown(/** @type {Words} */ w) {
    const tags = [...new Set([...w.to.keys()].filter(f => /^[A-Za-z0-9]+$/.test(f)).map(f => f.toLowerCase()))];
    const held = new Set((tags.length ? await q(`SELECT '#' || lower(hashtag) AS t FROM mench.intents WHERE lower(hashtag) = ANY($1) UNION SELECT '@' || lower(handle) FROM mench.entities WHERE lower(handle) = ANY($1)`, [tags]) : []).map(r => r.t));
    return tags.flatMap(t => ['#' + t, '@' + t]).filter(t => !held.has(t));
  }

  /** what stands with this entity before anything is typed @param {any} u */
  async function of(u) {
    const root = await rootOf(u), top = root || u, rows = await followers(N(top.id)), birth = await birthOf(top.id), ours = await isOurs(top.id, birth), term = isTerm(birth);
    return { ask: ours && (term || saying(birth) > 0 || rows.length > 0 || /\s/.test(u.name || '')), texts: saying(birth), root: root ? { handle: root.handle, name: root.name } : undefined,
      names: [...(root ? [root] : []), ...rows].filter(r => N(r.id) !== N(u.id)).map(r => ({ handle: r.handle, name: r.name || r.handle })) };
  }

  /**
   * What would change if `u` were called `to.name`, at `to.handle`. A line is { key, handle | hashtag, name, … }: `to` for a name, `say` for a text
   * (what stands around the first place it changes, and how many places). `sure`: it is ticked until somebody unticks it. `others`: what is
   * named after it too and does not hold its words (Genie Billing, for Genie AI), which nobody can say but a person.
   * @param {any} u @param {{ name: string, handle: string }} to
   */
  async function plan(u, to) {
    const root = await rootOf(u), top = root || u, birth = await birthOf(top.id), as = asOf(birth), w = (await isOurs(top.id, birth)) ? wordsOf(u.name || '', to.name, as) : null;
    if (!w) return { texts: 0, groups: [], shown: [] };
    w.shown = new Set(await shown(w));
    // one common word that is no term (Save, Home) may be any word of a sentence: what says it is offered, and not ticked. A name that means nothing else (Mench, Guesty) is ticked
    const plainly = as.term || /\s/.test(u.name || '') || terms.CALLED.some(c => terms.bornOf(c).toLowerCase() === birth);
    const near = await followers(N(top.id)), mine = new Map([...(root ? [root] : []), ...near].filter(r => N(r.id) !== N(u.id)).map(r => [N(r.id), r]));
    const ours = await OURS(), [found, placed, { platform, other }] = await Promise.all([q(`SELECT ${COLS} FROM mench.entities u WHERE (u.name ~ $1 OR u.bio ~ $1) AND ${ours} ORDER BY u.id LIMIT ${MAY.related}`, [w.pattern]),
      q(`SELECT l.id, l.type, l.entity_in, l.entity_out, l.intent_in, l.intent_out, l.value, u.handle, u.name, x.handle AS up FROM mench.links l JOIN mench.entities u ON u.id = l.entity_out JOIN mench.entities x ON x.id = l.entity_in
        WHERE l.type = ${INCLUDE} AND l.intent_in IS NULL AND l.intent_out IS NULL AND l.value ~ $1 AND ${ours} ORDER BY l.id LIMIT ${MAY.related}`, [w.pattern]), intentsSaying(w, plainly)]);
    const all = new Map([...found, ...mine.values()].map(r => [N(r.id), r])), people = (await realPeople([...all.keys()])).human, ofAI = await models(), moves = to.handle.toLowerCase() !== String(u.handle).toLowerCase();
    // the handles: each has to be free, and an app's may be no intent's
    const next = new Map([...all.values()].filter(r => N(r.id) !== N(u.id)).map(r => [N(r.id), moves ? tagged(r.handle, w) : r.handle])), want = [...new Set([...next].filter(([id, h]) => h !== all.get(id).handle).map(([, h]) => h.toLowerCase()))];
    const held = new Map((want.length ? await q(`SELECT id, lower(handle) AS h FROM mench.entities WHERE lower(handle) = ANY($1)`, [want]) : []).map(r => [r.h, N(r.id)])), intents = new Set((want.length ? await q(`SELECT lower(hashtag) AS h FROM mench.intents WHERE lower(hashtag) = ANY($1)`, [want]) : []).map(r => r.h)), given = new Set([to.handle.toLowerCase()]);
    const names = [], loose = [], about = [];
    for (const r of [...all.values()].sort((a, b) => (N(b.id) === N(top.id) ? 1 : 0) - (N(a.id) === N(top.id) ? 1 : 0) || order.names(String(a.name), String(b.name)))) {
      const id = N(r.id), its = mine.has(id), name = said(r.name, w), bio = said(r.bio, w);
      if (id !== N(u.id)) {
        let handle = next.get(id) || r.handle; const low = handle.toLowerCase();
        if (low !== r.handle.toLowerCase() && ((held.has(low) && held.get(low) !== id && held.get(low) !== N(u.id)) || given.has(low) || (intents.has(low) && await isApp(id)))) handle = r.handle;
        if (name.spots.length || (its && handle !== r.handle)) { given.add(handle.toLowerCase()); (its ? names : loose).push({ key: 'n' + id, handle: r.handle, name: r.name || r.handle, to: { name: name.now, handle }, sure: its }); }
      }
      if (bio.spots.length && !people.has(id)) about.push({ key: 'a' + id, handle: r.handle, name: r.name || r.handle, say: glimpse(r.bio, bio.spots), n: bio.spots.length, sure: plainly && (!/^https?:/.test(r.cover) || ofAI.has(id)) });      // (what has a picture of its own, another company's service say, may mean something else by the word)
    }
    // the words on the links that place one entity under another. The hint of a question in a form (its field under the app that asks it) is the
    // platform's, and ticked, unless the word is one that other companies' screens say too; any other is often a person's own (a biography)
    const asks = [FIELDS, N(await born.idOf(q, 'PMSCredentials')) || 0], links = [], hints = new Set(plainly && !as.often && placed.length ? (await q(`SELECT DISTINCT entity_out FROM mench.links WHERE entity_in = ANY($1::bigint[]) AND entity_out = ANY($2::bigint[]) AND type = ${INCLUDE} AND intent_in IS NULL AND intent_out IS NULL`, [asks, placed.map(l => l.entity_out)])).map(r => N(r.entity_out)) : []);
    for (const l of placed) { const t = said(l.value, w); if (t.spots.length && !people.has(N(l.entity_out)) && !(await hidden(l))) links.push({ key: 'l' + l.id, handle: l.handle, name: l.name || l.handle, under: l.up, say: glimpse(l.value, t.spots), n: t.spots.length, sure: hints.has(N(l.entity_out)) }); }
    const told = new Set(names.map(r => r.key));
    return { texts: saying(birth), shown: [...w.shown], root: root ? { handle: root.handle, name: root.name } : undefined, others: [...mine.values()].filter(r => !told.has('n' + N(r.id))).map(r => ({ handle: r.handle, name: r.name || r.handle })),
      groups: [{ is: 'names', rows: names }, { is: 'about', rows: about }, { is: 'links', rows: links }, { is: 'intents', rows: platform }, { is: 'maybe', rows: [...loose, ...other] }].filter(g => g.rows.length) };
  }
  const isApp = async (/** @type {number} */ id) => (await q(`SELECT 1 FROM mench.links WHERE entity_in = ${APPS} AND entity_out = $1 AND type = ${INCLUDE} AND intent_in IS NULL AND intent_out IS NULL LIMIT 1`, [id])).length > 0;

  // The intents that say it, among those the platform or its administrators wrote on its own site. Those that speak of the site are ticked: what
  // references it (@MENCH: a skill, a rule) or one of its apps, and About, the tree under #about. Any other may mean something else by the word, and is only offered.
  async function intentsSaying(/** @type {Words} */ w, /** @type {boolean} */ plainly) {
    const rows = await q(`SELECT p.id, p.hashtag, p.body, p.creator FROM mench.intents p JOIN mench.chains c ON c.id = p.id WHERE p.body ~ $1 AND c.domain = $2 AND (p.creator = $2 OR p.creator IN (SELECT entity_out FROM mench.links WHERE entity_in = $3 AND entity_out IS NOT NULL AND intent_in IS NULL AND intent_out IS NULL)) ORDER BY p.id LIMIT ${MAY.related}`, [w.pattern, home, N(await born.idOf(q, 'SuperpowerOfIdeation')) || 0]);
    if (!rows.length) return { platform: [], other: [] };
    const top = (await born.intentsOf(q, ['about'])).get('about') || 0;
    const own = new Set((await q(`WITH RECURSIVE t(id, deep) AS (SELECT $2::bigint, 0 UNION SELECT l.intent_out, t.deep + 1 FROM t JOIN mench.links l ON l.intent_in = t.id AND l.type = ${NEXT} AND l.intent_out IS NOT NULL WHERE t.deep < 8)
      SELECT id FROM t UNION SELECT l.intent_in FROM mench.links l WHERE l.intent_in = ANY($3::bigint[]) AND l.entity_out IS NULL AND l.intent_out IS NULL
        AND (l.entity_in = $1 OR l.entity_in IN (SELECT entity_out FROM mench.links WHERE entity_in = ${APPS} AND type = ${INCLUDE} AND intent_in IS NULL AND intent_out IS NULL))`, [home, top, rows.map(r => r.id)])).map(r => N(r.id)));
    const platform = [], other = [];
    for (const p of rows) { const t = said(p.body, w), tag = tagged(p.hashtag, w); if (!t.spots.length) continue; const sure = plainly && own.has(N(p.id));
      (sure ? platform : other).push({ key: 'p' + p.id, hashtag: p.hashtag, name: String(p.body).split('\n').map(l => l.trim()).find(l => l && !/^[@#]\d+$/.test(l)) || '#' + p.hashtag, to: tag !== p.hashtag ? { hashtag: tag } : undefined, say: glimpse(p.body, t.spots), n: t.spots.length, sure }); }
    return { platform, other };
  }

  // of what was ticked, what the plan offers: nothing is changed that nobody was shown
  const offered = (/** @type {Set<string>} */ keys, /** @type {any} */ planned) => planned.groups.flatMap(g => g.rows).filter(r => keys.has(r.key));
  /**
   * The ticked names, descriptions and words on links, in the transaction that renames the entity. A name ticked among those that did not follow it follows
   * it from now on. Everything is worked out again from what the ledger says now, so nothing somebody changed meanwhile is written over.
   * @param {(sql: string, args?: any[]) => Promise<any[]>} run @param {{ id: number }} site @param {{ id: number }} me @param {any} u the entity as it was
   * @param {{ name: string, handle: string }} to @param {Set<string>} keys @param {any} planned what plan() said just before the ledger was locked
   */
  async function write(run, site, me, u, to, keys, planned) {
    const w = wordsOf(u.name || '', to.name, { ...asOf(await birthOf(planned.top)), shown: planned.shown }); if (!w) return { chains: 0, names: 0, texts: 0 };
    const rows = offered(keys, planned), of = (/** @type {string} */ kind) => rows.filter(r => r.key[0] === kind).map(r => N(r.key.slice(1))), names = new Map(rows.filter(r => r.key[0] === 'n').map(r => [N(r.key.slice(1)), r])), about = new Set(of('a'));
    const out = { chains: 0, names: 0, texts: 0 }, ids = [...new Set([...names.keys(), ...about])], type = await typeId();
    for (const r of ids.length ? await run(`SELECT ${COLS} FROM mench.entities u WHERE u.id = ANY($1::bigint[]) ORDER BY u.id`, [ids]) : []) {
      const id = N(r.id), n = names.get(id), name = n ? said(r.name, w).now : r.name || '', bio = about.has(id) ? said(r.bio, w).now : r.bio, handle = n && id !== N(u.id) ? n.to.handle : r.handle;
      if (name === (r.name || '') && bio === r.bio && handle === r.handle) continue;
      await run(`SELECT mench.append($1, $2, $3, p_entity_in => $4, p_voids => $5, p_value => $6)`, [site.id, me.id, ENTITY, r.id, r.version, '@' + handle + '\n' + r.cover + '\n' + name + (bio ? '\n' + bio : '')]);
      out.chains++; if (n) out.names++; if (bio !== r.bio) out.texts++;
      if (n && !n.sure && type) { await run(`SELECT mench.append($1, $2, $3, p_entity_in => $4, p_entity_out => $5)`, [site.id, me.id, type, planned.top, r.id]); out.chains++; }
    }
    const links = of('l');
    for (const l of links.length ? await run(`SELECT id, type, entity_in, entity_out, num, value FROM mench.links WHERE id = ANY($1::bigint[]) AND type = ${INCLUDE} AND intent_in IS NULL AND intent_out IS NULL ORDER BY id`, [links]) : []) {
      const t = said(l.value, w); if (!t.spots.length) continue;
      await run(`SELECT mench.append($1, $2, $3, p_entity_in => $4, p_entity_out => $5, p_num => $6, p_value => $7, p_voids => $8)`, [site.id, me.id, l.type, l.entity_in, l.entity_out, l.num, t.now, l.id]); out.chains++; out.texts++;
    }
    return out;
  }
  /** The ticked intents, each saved as an edit of it: an intent a skill's code needs a word of is refused there as anywhere, and said @param {any} pool @param {any} site @param {any} me @param {string} was @param {{ name: string }} to @param {Set<string>} keys @param {any} planned */
  async function intents(pool, site, me, was, to, keys, planned) {
    const w = wordsOf(was, to.name, { ...asOf(await birthOf(planned.top)), shown: planned.shown }), out = { chains: 0, intents: 0, left: /** @type {string[]} */ ([]) }, ids = offered(keys, planned).filter(r => r.key[0] === 'p').map(r => N(r.key.slice(1)));
    if (!w || !ids.length) return out;
    for (const p of await q(`SELECT id, hashtag, body FROM mench.intents WHERE id = ANY($1::bigint[]) ORDER BY id`, [ids])) {
      const t = said(p.body, w); if (!t.spots.length) continue; const tag = tagged(p.hashtag, w);
      try { const free = tag === p.hashtag || !(await q(`SELECT 1 FROM mench.intents WHERE lower(hashtag) = lower($1) AND id <> $2 UNION ALL SELECT 1 FROM mench.links l JOIN mench.entities u ON u.id = l.entity_out WHERE l.entity_in = ${APPS} AND l.type = ${INCLUDE} AND lower(u.handle) = lower($1)`, [tag, p.id])).length;
        const r = await pub.publish(pool, q, { site, me, text: t.now, edit: N(p.id), hashtag: free ? tag : p.hashtag, language: 'en', trusted: true }); out.chains += r.chains || 0; out.intents++; }
      catch (e) { out.left.push('#' + p.hashtag); log('#' + p.hashtag + ' was not written in the new words: ' + String(e && e.message).slice(0, 200)); }
    }
    return out;
  }
  /** plan(), with the id of the entity the names come from @param {any} u @param {{ name: string, handle: string }} to */
  const planned = async (u, to) => { const root = await rootOf(u); return { ...(await plan(u, to)), top: N((root || u).id) }; };
  return { of, plan: planned, write, intents, followers };
};
Object.assign(module.exports, { wordsOf, said, tagged, glimpse });
