// https://mench.com/@12273 Intents
// Writing intents. A member types names (@handle, #hashtag). Mench stores ids (@1, #107766), so a handle or a
// hashtag can change without breaking a reference; names are put back whenever an intent is shown.
// The grammar is the engine's. What each prefix means (":@" opens an intent only to people under that entity,
// "+#" is a public reply, and so on) is not written here: it is read from Mench's own type tree.
'use strict';
const mench = require('./interactions');
const together = require('./together'), once = require('./once');
const { INCLUDE, INTENT, ENTITY, REMOVAL, LINKS, APPS, LANGUAGES, FOLLOWS, VIEWS, MENTIONS, IDEAS, MULTI, SINGLE } = require('./ids');
const { made } = require('./memory'), { may, mayAll, shut } = require('./rights');
const Sx = require('./say');                                  // what the server says in its own words: each text an entity on Mench
const listOrder = require('./listorder');      // the one order of a list on Mench, as its followers are shown
const Mench = require('./engine/mench.js');
const { mergedInto } = require('./apps/7688806'), { whoHad } = require('./apps/31912.refnames');
const lang = require('./apps/3287.js');
const born = require('./born');
const given = require('./given');                                // who has the work of a task, and who are its administrators
const naming = require('./apps/7697939');                            // the hashtag a title makes, by fixed rules

const MOST = require('./numbers')({ text: 'CharactersInAnIntent', refs: 'ReferencesInAnIntent' }), many = (/** @type {number} */ n) => n.toLocaleString('en-US');      // how long an intent may be, and how much it may reference
const KIND = { follows: FOLLOWS, views: VIEWS, mentions: MENTIONS, ideas: IDEAS };   // the four kinds of link: each is an entity that lists its types
class Say extends Error {}                                  // something to tell the member, not a fault: answered as 400, or as the `status` it carries
class Refuse extends Say {}                                 // what is not theirs to do: answered as 403 (server.js)
class Moved extends Say {}                                  // an intent that stands in another interaction by now than the one its change began from (`begins`): whoever asked puts the two together and asks again (merge.js)
// A hashtag somebody already holds: said to the member like any refusal, and marked, so that code which can choose another
// hashtag (an AI's answer does) knows to, whatever words Mench gives the refusal today.
const taken = say => Object.assign(new Say(say), { taken: true });

/* ---------- names: Mench stores references as ids, these put the names back ---------- */
const REF = /(^|[\s(\[{"'])(\*{2,3}|_{2,3}|~~|[+\-!?:;.,|=_~^*]?)([@#])(\d+)(?![A-Za-z0-9])/g;
async function lookup(q, texts, entityIds = []) {
  const pids = new Set(), uids = new Set(entityIds.map(Number));
  for (const t of texts) for (const m of String(t || '').matchAll(REF)) (m[3] === '#' ? pids : uids).add(Number(m[4]));
  const [ps, us] = await Promise.all([
    pids.size ? mench.intents(q, { id: [...pids] }, 'id, hashtag') : [],
    uids.size ? mench.entities(q, { id: [...uids] }, 'id, handle, name, cover') : []]);
  const un = new Map(us.map(x => [Number(x.id), x])), pn = new Map(ps.map(x => [Number(x.id), x.hashtag])), was = new Map();
  const lost = [...[...uids].filter(id => !un.has(id)).map(id => ['@', id]), ...[...pids].filter(id => !pn.has(id)).map(id => ['#', id])];
  const ask = lost.filter(([sign, id]) => !((gone.get(sign + id) || {}).until > Date.now()));
  if (ask.length) {
    // an entity merged into another (apps/7688806.js): its id in an intent's words names the entity it is now
    const asked = sign => ask.filter(x => x[0] === sign).map(x => x[1]), into = await mergedInto(q, asked('@')).catch(() => new Map());
    const now = into.size ? await mench.entities(q, { id: [...new Set(into.values())] }, 'id, handle, name, cover') : [];
    for (const [id, to] of into) { const u = now.find(x => Number(x.id) === to); if (u) un.set(id, u); }
    // one removed since: the last name it had, from the last interaction that wrote it. Kept five minutes, as is that it never had one
    if (gone.size > 20000) gone.clear();
    for (const [sign, slot, type, others] of [['@', 'entity_in', ENTITY, 'c.entity_out IS NULL AND c.intent_in IS NULL'], ['#', 'intent_in', INTENT, 'c.entity_in IS NULL AND c.intent_out IS NULL']]) {
      const ids = asked(sign).filter(id => !(sign === '@' && un.has(id))); if (!ids.length) continue;
      const last = new Map((await q(`SELECT DISTINCT ON (c.${slot}) c.${slot} AS id, substr(split_part(c.value, E'\\n', 1), 2) AS name FROM mench.interactions c WHERE c.${slot} = ANY($1::bigint[]) AND c.entity_type = ${type} AND ${others} AND c.value IS NOT NULL ORDER BY c.${slot}, c.id DESC`, [ids]).catch(() => [])).map(r => [Number(r.id), r.name]));
      for (const id of ids) gone.set(sign + id, { until: Date.now() + 300000, name: last.get(id) || '' });
    }
  }
  for (const [sign, id] of lost) { const x = gone.get(sign + id); if (x && x.name && !(sign === '@' && un.has(id))) was.set(sign + id, x.name); }
  return { pn, un, was };
}
const gone = new Map();                                     // what was removed since: '@' or '#' and its id → { until, name: the last it had }
// Each reference by its name today. One to what was removed since says the last name it had, and is no reference any more
// (`seen` does not hold it), so a page shows it as words. A text to edit is read without `was`: the id stays in it.
const named = (text, { pn, un, was }, seen) => String(text || '').replace(REF, (all, lead, prefix, sign, id) => {
  const name = sign === '#' ? pn.get(Number(id)) : (un.get(Number(id)) || {}).handle, last = !name && was ? was.get(sign + Number(id)) : '';
  if (name && seen) seen.add(sign + name);                  // which names in a text are real references
  return name || last ? lead + prefix + sign + (name || last) : all;
});
// A title is one line of plain words: the marks its writer typed around them, to have them bold, a heading or a link, are left out. The page of the intent shows them (page/markdown.js)
const PAIR = /(^|[^\p{L}\p{N}*_~`])(\*{1,3}|__?|~~|`+)(?=[^\s*_~`])(.{0,600}?[^\s*_~`])\2(?![\p{L}\p{N}*_~`])/gu, unpaired = t => t.replace(PAIR, (all, lead, sign, says) => (/[\p{L}\p{N}]/u.test(says) ? lead + says : all));
const bare = text => { const t = String(text ?? ''); return !/[*_~`]|\]\(|^\s*#{1,6}[ \t]/.test(t) ? t : unpaired(unpaired(t.replace(/^\s*#{1,6}[ \t]+(\S.*?)(?:[ \t]+#+)?\s*$/, '$1').replace(/!?\[([^\][\n]{1,400})\]\((?:https?:\/\/|\/)[^\s)]*\)/gi, '$1'))); };
// The titles of these rows, each reference in one by the name it goes by today: a list that shows titles asks once for all of them
async function titled(q, rows, key = 'title') { const names = rows.some(r => r[key]) ? await lookup(q, rows.map(r => r[key] || '')) : null; if (names) for (const r of rows) if (r[key]) r[key] = bare(named(r[key], names)); return rows; }
// An intent's title, in SQL: its first line that has text and does not open with a reference by id (such a line wires the intent).
// The search index on an intent's name (db/schema.sql, active_intents_name_search) was built on the older rule, where no line that
// opens with a reference is a title. Search keeps to that expression so the index answers it; everything shown uses TITLE.
const TITLE_INDEXED = col => `btrim(substring(left(${col}, 4000) from '(?n)^(?![ \\t]*[-+!?:;.,|=_~^*]?[@#][0-9]+(?![A-Za-z0-9]))[ \\t]*([^ \\t\\n].*)$'), E' \\t\\r')`;
// TITLE_PLAIN: what an intent's words say first, for a query that itself keeps a limited intent from whoever may not read it.
// TITLE: the same, and nothing for an intent with a limit on it (see limitWith below), so a list that names intents never names
// what a limited one says: the page names it by its hashtag, or opens it for a reader who may read it. `col` is <alias>.body.
// With `me`, the list is for that reader alone, and names every intent they may open.
const TITLE_PLAIN = col => `btrim(substring(left(${col}, 4000) from '(?n)^(?![ \\t]*[-+!?:;.,|=_~^*]?[@#][0-9]+[ \\t]*$)[ \\t]*([^ \\t\\n].*)$'), E' \\t\\r')`;
const TITLE = (col, me) => {
  if (!limiter || !limiter.limits.length) return TITLE_PLAIN(col);
  const at = col.includes('.') ? col.slice(0, col.lastIndexOf('.')) : 'mench.active_intents';
  return `CASE WHEN ${me && limiter.reads ? limiter.reads(me, at) : `NOT EXISTS (SELECT 1 FROM mench.active_links lim WHERE lim.intent_in = ${at}.id AND lim.entity_type = ANY(ARRAY[${limiter.limits.map(Number).join(',')}]::bigint[]))`} THEN ${TITLE_PLAIN(col)} END`;
};

/* ---------- the type tree: kinds, their types, and the prefix each type is written with ---------- */
// The tree is read from Mench and kept in the server's memory (memory.js), which reads it again when a type changes
const types = q => made('the types of link', () => readTypes(q));
async function readTypes(q) {
  // Everything a kind or a type is called comes from its entity on Mench: name, cover, the first line of its bio.
  // The order is Mench's as well: the number on the link that lists it, and among equal numbers the newest link first.
  const heads = await mench.entities(q, { id: Object.values(KIND), given: { links: LINKS, include: INCLUDE } }, `u.id, u.handle, u.name, coalesce(u.cover, '') AS cover, coalesce(u.bio, '') AS bio, (SELECT row_number FROM (SELECT l.entity_out, row_number() OVER (ORDER BY ${listOrder.UNDER('l')}) FROM mench.active_links l WHERE l.entity_in = :links AND l.entity_type = :include AND l.intent_in IS NULL AND l.intent_out IS NULL) o WHERE o.entity_out = u.id LIMIT 1) AS place`);
  const rows = await mench.links(q, { with: { u: 'entity_out' }, entity_in: Object.values(KIND), entity_type: INCLUDE, alone: true }, `l.entity_in AS kind, l.entity_out AS id, u.handle, u.name, coalesce(u.cover, '') AS cover, coalesce(u.bio, '') AS bio`, listOrder.UNDER('l'));
  const kinds = Object.entries(KIND).map(([key, id]) => { const h = heads.find(x => Number(x.id) === id) || {};
    return { key, id, handle: h.handle || key, name: h.name || key, cover: h.cover || '', about: String(h.bio || '').split('\n')[0], place: Number(h.place || 99), types: [] }; })
    .sort((x, y) => x.place - y.place);
  const byId = new Map(), ref = { '@': new Map(), '#': new Map(), entity: new Map() }, SIGN = /^([+\-!?:;.,|=_~^*x]?)([@#])$/, prefixOf = m => (m[1] === 'x' ? '=' : m[1]), place = t => t.sign === '#' ? (t.kind === 'ideas' ? ref['#'] : null) : t.kind === 'mentions' ? ref['@'] : t.kind === 'follows' ? ref.entity : null;
  for (const r of rows) {
    const kind = kinds.find(k => k.id === Number(r.kind)), m = SIGN.exec(r.cover);     // a reference type's cover is its prefix and its sign
    const t = { id: Number(r.id), kind: kind.key, handle: r.handle, name: r.name, about: r.bio.split('\n')[0],
      prefix: m ? prefixOf(m) : null, sign: m ? m[2] : null, icon: m ? '' : r.cover };
    kind.types.push(t); byId.set(t.id, t);
    if (m && place(t)) place(t).set(t.prefix, t);                                     // in an intent, a mention (# to @) or an idea (# to #); in a profile, a follow (@ to @)
  }
  // A sign a type wore before is read as it was, where no other type wears it today: an intent written with it, and a line this code writes, go on meaning what they meant
  const worn = [...byId.values()].filter(t => t.sign && place(t));
  for (const r of worn.length ? await mench.interactions(q, { entity_in: worn.map(t => t.id), entity_type: ENTITY }, `c.entity_in AS id, split_part(c.value, E'\\n', 2) AS cover`, 'c.id DESC') : []) {
    const m = SIGN.exec(r.cover), t = byId.get(Number(r.id)); if (m && t && m[2] === t.sign && !place(t).has(prefixOf(m))) place(t).set(prefixOf(m), t);
  }
  return { at: Date.now(), kinds, byId, ref, refIds: [...new Set([...ref['@'].values(), ...ref['#'].values()].map(t => t.id))] };
}

/* ---------- reading what a member typed ---------- */
// Look up every name and id in the text, then let the engine read it against just those.
async function parse(q, text) {
  const t = await types(q), names = { '@': new Set(), '#': new Set() }, ids = { '@': new Set(), '#': new Set() };
  for (const ln of Mench.tokenize(text)) for (const s of ln.segs) {
    if (!s.ref) continue;
    if (/^[0-9]+$/.test(s.name)) { if (s.name.length <= 15) ids[s.sign].add(s.name); } else names[s.sign].add(s.name.toLowerCase());
  }
  const read = (handles, uids, tags, pids) => Promise.all([
    handles.length + uids.length ? mench.entities(q, { if: '(lower(handle) = ANY(:handles) OR id = ANY(:uids::bigint[]))', given: { handles, uids } }, 'id, handle, name, cover') : [],
    tags.length + pids.length ? q(`SELECT id, hashtag, entity_creator AS creator, ${TITLE('body')} AS title FROM mench.active_intents WHERE lower(hashtag) = ANY($1) OR id = ANY($2::bigint[])`, [tags, pids]) : []]);
  const [us, ps] = await read([...names['@']], [...ids['@']], [...names['#']], [...ids['#']]);
  // a name nobody goes by today, that an entity or an intent had before, leads to it, as its address does
  const held = new Set([...us.map(u => '@' + u.handle.toLowerCase()), ...ps.map(p => '#' + p.hashtag.toLowerCase())]), had = await whoHad(q, ['@', '#'].flatMap(s => [...names[s]].map(n => s + n)).filter(n => !held.has(n)));
  if (had.size) { const of = s => [...had].filter(([n]) => n[0] === s).map(x => x[1]), [u2, p2] = await read([], of('@'), [], of('#')); us.push(...u2); ps.push(...p2); }
  const tn = await lookup(q, ps.map(p => p.title));
  const entities = new Map(us.map(u => [Number(u.id), { id: Number(u.id), handle: u.handle, name: u.name || '', cover: u.cover || '', replaced_by: null }]));
  const intents = new Map(ps.map(p => [Number(p.id), { id: Number(p.id), hashtag: p.hashtag, creator: Number(p.creator), title: named(p.title || '', tn), replaced_by: null }]));
  const byHandle = new Map([...entities.values()].map(u => [u.handle.toLowerCase(), u])), byTag = new Map([...intents.values()].map(p => [p.hashtag.toLowerCase(), p]));
  for (const [n, id] of had) { const [by, node] = n[0] === '@' ? [byHandle, entities.get(id)] : [byTag, intents.get(id)]; if (node) by.set(n.slice(1), node); }
  const parsed = Mench.read({ entities, intents, entity: n => byHandle.get(String(n).replace(/^@/, '').toLowerCase()), intent: n => byTag.get(String(n).replace(/^#/, '').toLowerCase()) }, text);
  parsed.refs = parsed.refs.filter(s => {                    // a prefix means something only when this Mench has a type for it
    s.as = t.ref[s.sign].get(s.prefix);
    if (!s.as) { s.ref = false; s.text = s.prefix + s.sign + s.name; }
    return !!s.as;
  });
  // what the text names by its number and is there no more: it stays as it is typed, and where its mark says who reads the intent it still says so (goneReaders)
  parsed.gone = parsed.lines.flatMap(ln => ln.segs.filter(s => !s.ref && s.node === null && /^[0-9]+$/.test(s.name || '')).map(s => ({ as: t.ref[s.sign].get(s.prefix), sign: s.sign, id: Number(s.name) })).filter(g => g.as));
  for (const ln of parsed.lines) {                           // a line wires the intent only if what it opens with is still a reference
    const first = ln.segs.findIndex(s => s.ref);
    ln.structural = !ln.code && first >= 0 && ln.segs.slice(0, first).every(s => !(s.text || '').trim());
  }
  // The title is the first line that says something. A line that opens with a reference and goes on counts; a line that
  // is a reference and nothing else is passed over while another line can be the title, and stands as the title when none can.
  // So is a line that is the address of a picture, which the page shows.
  const bare = l => (l.structural && l.segs.filter(s => s.ref).length === 1 && l.segs.every(s => s.ref || !(s.text || '').trim() || l.segs.some(r => r.sign === '#' && r.value))) || PICTURE.test(l.raw.trim());
  for (const ln of parsed.lines) ln.bare = bare(ln);
  parsed.title = (parsed.lines.find(l => !l.bare && l.raw.trim()) || parsed.lines.find(l => l.raw.trim()) || { raw: '' }).raw.trim();
  return parsed;
}

// the address of a photo or a video alone on a line: the page shows it (MEDIA in page/renderers.js)
const PICTURE = /^https:\/\/\S+\.(jpe?g|png|gif|webp|mp4|webm|mov)(\?\S*)?$/i;
const baseTag = title => {
  const shown = PICTURE.exec(String(title).trim()); if (shown) return shown[1].toUpperCase();      // an intent that is a picture and nothing else: GIF, JPG
  let base = String(title).replace(/[^A-Za-z0-9 ]/g, '').split(/\s+/).filter(Boolean).map(w => w[0].toUpperCase() + w.slice(1)).join('').slice(0, 40);
  if (base.length < 3 || !/[A-Za-z]/.test(base)) base = Sx('SayIntent', "{Intent}").replace(/[^A-Za-z0-9]/g, '') + base;
  return base;
};
// An intent's hashtag (base), made from its title by the rules of apps/7697939.js; and the words it keeps coming back to, which find the
// intents that may say the same and the entities an AI may refer to. Where nothing gives it a name, its letters as they are.
const intentTag = (text, title) => { const { words, tag } = naming.nameOf(text, title); return { words, base: tag || baseTag(title) }; };
// The names of intents and of apps are one space: /name opens the app whose handle it is, or else the intent whose hashtag it is. So
// no intent takes the handle of an app (an entity placed under @apps), and no app the hashtag of an intent.
const APP_NAMED = `SELECT lower(u.handle) AS h FROM mench.active_entities u WHERE (lower(u.handle) = lower($1) OR lower(u.handle) ~ ('^' || lower($1) || '[0-9]{1,5}$'))
  AND EXISTS (SELECT 1 FROM mench.active_links al WHERE al.entity_in = ${APPS} AND al.entity_out = u.id AND al.entity_type = ${INCLUDE} AND al.intent_in IS NULL AND al.intent_out IS NULL)`;
const appNamed = async (q, name) => (await q(APP_NAMED.replace(" OR lower(u.handle) ~ ('^' || lower($1) || '[0-9]{1,5}$')", ''), [name])).length > 0;
async function freeTag(q, base) {                           // the hashtag itself if nobody has it, otherwise with the next number
  const taken = new Set((await mench.intents(q, { if: `(lower(hashtag) = lower(:base) OR lower(hashtag) ~ ('^' || lower(:base) || '[0-9]{1,5}$'))`, given: { base } }, 'lower(hashtag) AS h')).map(r => r.h));
  for (const r of await q(APP_NAMED, [base])) taken.add(r.h);      // an app's address is its handle, right after the slash where an intent's hashtag opens: one name, one of the two
  let name = base, n = 1;
  while (taken.has(name.toLowerCase())) name = base + (++n);
  return name;
}
const namesIn = (text, sign) => new Set(Mench.tokenize(String(text || '')).flatMap(l => l.segs.filter(s => s.ref && s.sign === sign).map(s => s.name.toLowerCase())));      // the names a text says with this sign
const clean = text => String(text ?? '').replace(/\r/g, '').replace(/[ \t]+$/gm, '').replace(/^\n+|\n+$/g, '');

/* ---------- the language an intent is written in ---------- */
// Mench lists the languages under @Languages, each an entity, with its two-letter code as the value of the link that
// lists it. English is the default and is never written on an intent. An intent in any other language references that
// language: where its author did not, the reference is added as its last line before the intent is written, so
// Mench holds it like any other reference. An author who references a language (English included) has said which it
// is, and nothing is added.
const DEFAULT_LANGUAGE = 'en';
// The code a language has today: the standard gave four of them a new one, and Mench's list has the older (Hebrew was iw)
const today = code => { try { const [c] = Intl.getCanonicalLocales(code); return /^[a-z]{2}$/.test(c) ? c : code; } catch (e) { return code; } };
const languages = q => made('the languages', () => readLanguages(q));
async function readLanguages(q) {
  const rows = (await mench.links(q, { with: { u: 'entity_out' }, entity_in: LANGUAGES, entity_type: INCLUDE, alone: true }, `u.id, u.handle, u.name, lower(coalesce(l.value, '')) AS code`)).map(r => ({ id: Number(r.id), handle: r.handle, name: r.name || r.handle, code: today(r.code) }));
  return { ids: new Set(rows.map(r => r.id)), byId: new Map(rows.map(r => [r.id, r])), byCode: new Map(rows.filter(r => r.code).map(r => [r.code, r])) };
}
/** The code of the language a text is written in, or null where that cannot be told (apps/3287.js) @param {Mench.Query} q @param {string} text */
const tongue = async (q, text) => lang.detect(text, new Map([...(await languages(q)).byId].map(([id, l]) => [id, l.code])));
// The text as it will be written: with its language referenced, when it is not English and names none. `code` may be
// given by whoever wrote the text (an AI says which language it answered in); otherwise the text is read (apps/3287.js).
async function spoken(q, text, parsed, code) {
  const L = await languages(q);
  if (!L.ids.size || parsed.refs.some(r => r.sign === '@' && !r.creates && r.node && L.ids.has(r.node.id))) return { text, added: null };
  const found = today(String(code || await tongue(q, text) || '').toLowerCase()), to = found && found !== DEFAULT_LANGUAGE ? L.byCode.get(found) : null;
  return to && text.length + to.handle.length + 2 <= MOST.text ? { text: text + '\n@' + to.handle, added: to } : { text, added: null };
}

/* ---------- an intent's reference links: the ones it has, and the one a reference asks for ---------- */
const num = x => x === null || x === undefined ? null : Number(x);
async function linksOf(run, intent, t) {
  return (await mench.links(run, { intent_in: intent, entity_type: t.refIds, entity_out: mench.NONE, if: 'num_nonnulls(entity_in, intent_out) = 1' }, 'id, entity_type AS type, entity_in, intent_out, num, value', listOrder.LEADS('')))
    .map(l => ({ id: Number(l.id), type: Number(l.type), entity_in: num(l.entity_in), intent_out: num(l.intent_out), num: num(l.num), value: l.value }));
}
// What a line says after the reference it opens with, every other name in it by its number, as the text itself is kept: no rename changes what the link says
const restOf = (r, parsed) => { const segs = parsed && r.value && r.sign === '@' ? parsed.lines[r.line].segs : [], at = segs.indexOf(r);
  return segs.slice(at + 1).some(s => s.ref) ? segs.slice(at + 1).map(s => (s.ref ? s.prefix + s.sign + (s.node ? s.node.id : s.name) : s.text)).join('').trim() : r.value || null; };
const wantOf = (r, intent, parsed) => ({ type: r.as.id, intent_in: intent, entity_in: r.sign === '@' ? r.node.id : null, intent_out: r.sign === '#' ? r.node.id : null, value: restOf(r, parsed) });
const keyOf = l => l.type + ':' + (l.entity_in ?? '') + ':' + (l.intent_out ?? '') + ':' + (l.value ?? '');

// What publishing this text would write, without writing anything. When it edits an intent, also what the edit adds and removes.
/* Whoever may take the key action @MayChangeIntents (rights.js) changes an intent somebody else wrote. Never a loop, nor one into a loop: it does
   what it says with the rights of whoever wrote it, so only they, and an administrator, say what that is. */
async function mayChange(run, me, id, refs) {
  if (!may(me, 'MayChangeIntents')) return false;
  if (mayAll(me)) return true;
  const loops = Number(await born.idOf(run, 'Loops').catch(() => 0)) || 0;
  return !refs.some(r => r.sign === '@' && r.node && Number(r.node.id) === loops) && !(await mench.links(run, { intent_in: id, entity_in: loops }, '1', '', 1)).length;
}
async function preview(q, text, me, edit) {
  text = clean(text);
  if (!text.trim()) return { title: '', hashtag: '', refs: [], problems: [], removes: [], editing: false };
  const t = await types(q);
  let parsed = await parse(q, text.slice(0, MOST.text));
  const said = await spoken(q, text.slice(0, MOST.text), parsed);                           // an intent not in English that names no language is given its language
  if (said.added) parsed = await parse(q, said.text);
  let current = null;
  if (edit && me) { [current] = await mench.intents(q, { id: edit }, 'id, hashtag, entity_creator AS creator'); if (!current || (Number(current.creator) !== me.id && !(await mayChange(q, me, current.id, parsed.refs)) && !(editRules.editors && await editRules.editors(q, me, current)))) current = null; }
  const before = current ? await linksOf(q, Number(current.id), t) : [], held = goneReaders(parsed, before), kept = new Set(held.map(l => l.id));
  const refs = parsed.refs.map(s => {
    const want = s.creates ? null : wantOf(s, current ? Number(current.id) : 0, parsed);
    const same = want && before.find(l => !kept.has(l.id) && keyOf(l) === keyOf(want));
    if (same) kept.add(same.id);
    return { sign: s.sign, prefix: s.prefix, type: s.as.name, about: s.as.about, as: s.as.id, creates: !!s.creates, value: s.value || '',
      id: s.creates ? null : s.node.id, name: s.creates ? s.name : s.sign === '@' ? s.node.handle : s.node.hashtag, title: s.creates ? '' : s.sign === '@' ? s.node.name : s.node.title,
      hidden: !!parsed.lines[s.line].bare && s.sign === '#', state: !current ? '' : same ? 'kept' : 'new',
      limit: !!(limiter && !s.creates && s.as && limiter.limits.includes(s.as.id)) || undefined };      // a reference that limits who reads the intent: the writer's lock shuts on it
  });
  const gone = before.filter(l => !kept.has(l.id));
  const [gu, gp] = await Promise.all([
    gone.some(l => l.entity_in) ? mench.entities(q, { id: gone.filter(l => l.entity_in).map(l => l.entity_in) }, 'id, handle') : [],
    gone.some(l => l.intent_out) ? mench.intents(q, { id: gone.filter(l => l.intent_out).map(l => l.intent_out) }, 'id, hashtag') : []]);
  const removes = gone.map(l => { const ty = t.byId.get(l.type), row = l.entity_in ? gu.find(x => Number(x.id) === l.entity_in) : gp.find(x => Number(x.id) === l.intent_out);
    return { sign: ty.sign, prefix: ty.prefix, type: ty.name, name: row ? row.handle || row.hashtag : String(l.entity_in ?? l.intent_out), value: l.value || '' }; });
  const limited = isLimited(parsed) || held.length > 0, readers = held.length || opens(parsed, before, current) ? [GONE()] : [];
  return { title: parsed.title, hashtag: current ? current.hashtag : limited ? '' : parsed.title ? await freeTag(q, intentTag(text, parsed.title).base) : '', limited: limited || undefined, problems: [...parsed.lost.map(h => Sx('SayDoesNotExistSoItStaysAsPlainText8f14', "@{} does not exist, so it stays as plain text", h)), ...readers], refs, removes, editing: !!current,
    language: said.added ? { handle: said.added.handle, name: said.added.name } : undefined };
}

/* ---------- an intent with a limit on it ---------- */
// The server names the types that limit who reads an intent, and the rule by which a reader opens one (limitWith, server.js). An intent that carries any of them (a message,
// a private task, a report, what a connection brings in) is written as it reads, like every intent: the server gives its
// words, and the values on its links, only to its author and to whoever its limits name. Its hashtag, unless its author
// chose one, is made at random, so its name, which anyone can look up, says nothing about it.
let limiter = null;
const limitWith = l => { limiter = l; };
const randomTag = () => 'S' + require('crypto').randomBytes(7).toString('hex');
const isLimited = parsed => !!limiter && parsed.refs.some(r => !r.creates && r.as && limiter.limits.includes(r.as.id));
/* Who reads an intent is what its words say, and they say it still when whom they name was deleted since: the link that names them stands, nobody stands behind it any more, and
   whoever wrote the intent reads it alone. Taken back with the next change of its words, it would leave the intent open to everyone. So such a link stays for as long as the words
   name it, by its number, which is how a text keeps a name. And a text that names nobody but a reader who is gone is not taken where it would be open: a new intent, a version brought back */
const goneReaders = (parsed, links) => links.filter(l => limiter && limiter.limits.includes(l.type) && parsed.gone.some(g => g.as.id === l.type && g.id === (g.sign === '@' ? l.entity_in : l.intent_out)));
const opens = (parsed, before, current) => !!limiter && !isLimited(parsed) && parsed.gone.some(g => limiter.limits.includes(g.as.id)) && (!current || before.some(l => limiter.limits.includes(l.type)));
// An edit of one line (`only`, below): a name in the words that no link says stays words, as it was, but for what that line speaks of
const asWords = (parsed, before, theirs, makes) => { parsed.refs = parsed.refs.filter(r => {
  const w = r.creates ? null : wantOf(r, 0, parsed), stands = w ? theirs(w) || before.some(l => l.type === w.type && l.entity_in === w.entity_in && l.intent_out === w.intent_out) : Object.hasOwn(makes, r.name.toLowerCase());
  if (!stands) { r.ref = false; r.text = r.prefix + r.sign + r.name; } return stands; }); };
const GONE = () => Sx('SayWhoThisWasForIsGoneFromMenchNameWhoReadsItIn4nr1', "Who this was for is gone from {Mench}. Name who reads it instead");

// A reference only a person adds (a conversation is done when a person says so, never an AI). The server names the entities
// that are such tags (guardWith): an intent written through an API key that would gain a reference to one is refused,
// whatever its key may otherwise do. An AI app writes as its own entity and changes no intent but its own.
let guarded = null;
const guardWith = g => { guarded = g; };
// Who else changes an intent, and what a change of it may not do (a task, and who it is given to, is changed by its creator and by whoever
// runs its space). The server names both (editWith), and nothing here knows what a task is:
//   editors(run, me, intent)                  true when this member may change the intent though they did not write it
//   guard(run, { me, intent, before, want })  throws a Say when this change may not be made: `before` the references the
//                                           intent has, `want` the ones it would have
//   check(intent, parsed)                     why the new words of this intent are not taken, or '' (a skill the site works by: skills.js)
//   words(run, { me, text, parsed, edit })   why an intent that says this is not kept, a new one too, or '' (a connector described on Mench that cannot work: apps/3900164.said.js; a skill, a loop or a form from
//                                           somebody who may not make one: apps/10957.made.js). `edit`: the number of the one that is changed, null for a new one
//   changed(intent)                           said once a change of an intent is kept
// `trusted` (given by the server's own code alone, never by a request) says the caller has settled both already.
// `only` (the same) says that an edit changes one line, which speaks of these entities (apps/4592.js): it touches the links to them, and every other link stands as it did. A name that
// the words of an old intent say and no link says stays words, and a link that they do not say stays. Or it says { entities, intents, makes, adds }, for a line that names an intent too:
// `makes` holds the title of each new one it begins, by the hashtag that is to be its, and with `adds` the line is a new one, which adds its links and takes back none (apps/3898679.listbar.js).
//   takes(run, intent)                       the key actions (rights.js) each of which would let somebody else change this one: what a refusal says they lack
//   own(run, { text, author, fresh, intent }) the words of an intent with nothing in them that names its writer as its admin, and those of an older task with who has it said as today (given.js)
//   within(refs, me, author, run)           the lines that keep an intent written inside this one to the readers of this one (readers.js)
let editRules = { editors: null, takes: null, guard: null, check: null, words: null, changed: null, own: null, within: null };
const editWith = r => { editRules = { ...editRules, ...r }; };

/* ---------- publishing: an interaction for the intent, and one for every reference ---------- */
// One intent, written inside a transaction already open (run is its connection, the writer lock already taken), so a
// poll and its options go onto Mench together or not at all. Names are read through the same
// connection, so an intent written a moment before in this transaction is found when the next one references it.
// `as` (given by an import alone, never by a request): the entity a new intent is written in the name of, when that is not its
// writer: a message a guest sent, brought in by a connection. The intent is theirs: it reads as their intent. Every link of it
// is the writer's own interaction, which is how Mench still says who brought it in. An edit never changes whose an intent is.
// What is sent again because whoever took it the first time is gone (once.js) may stand on Mench already: these words of this writer, from the last minutes, with nothing after them but what was added as they
// were written (its language, the answers typed under it). That one is given back, and nothing is written. (again: what follows an intent has followed it, apps/7931624.js)
const LATELY = 900000;
async function wroteBefore(run, by, text) {
  const parsed = await parse(run, text); if (parsed.refs.some(r => r.creates || !r.node)) return null;
  const words = Mench.canonical(parsed, s => s.node.id), [p] = await mench.intents(run, { with: { c: 'id' }, entity_creator: by, 'c.time': { over: new Date(Date.now() - LATELY) }, if: `(p.body = :words OR starts_with(p.body, :words || E'\n'))`, given: { words } }, 'p.id, p.hashtag', 'p.id DESC', 1);
  return p ? { id: Number(p.id), hashtag: p.hashtag, interactions: 0, limited: isLimited(parsed) || undefined, created: [], again: true } : null;
}
async function writeOne(run, { site, me, text, hashtag, edit, language, options, multi, as, only, begins, trusted = false, form = false, closed = false }) {      // closed: it is for a few alone (a message), and is not written where its words limit it to nobody
  text = clean(text); const line = only ? { makes: {}, adds: false, ...only, entities: Array.isArray(only) ? only : only.entities || [], intents: [...(only.intents || [])] } : null;
  if (!text.trim()) throw new Say(Sx('SayWriteSomethingFirst', "Write something first"));
  if (text.length > MOST.text) throw new Say(Sx('SayThatIsTooLongCharactersAtMost2jtm', "That is too long: {} characters at most", many(MOST.text)));
  const there = !edit && once.before() ? await wroteBefore(run, Number(as) || me.id, text) : null; if (there) return there;
  const t = await types(run);
  const add = async (c, by) => await mench.write(run, site.id, by || me.id, c.type, { entity_in: c.entity_in, intent_in: c.intent_in, intent_out: c.intent_out, num: c.num, value: c.value, replaces: c.replaces });
  // A poll: each option becomes an intent of its own, and the question references @Poll, Mench's own @SingleChoice or
  // @MultipleChoice, and each option on a line of its own, so it leads on to them in their order. A vote is a Choose
  // link, as an answer in a walk is.
  // The answers of a choice: "Remove the poll functionality ... still have the poll functionality, but in the form of
  // single choice or multiple choice ... They can either reference an existing hashtag, or they can type in something
  // new, in which case it would create a hashtag." `options` are the answers typed under a new intent that references
  // Single Choice or Multiple Choice: the #hashtag of an intent the member can open is referenced as it is; any other words
  // become an intent of their own, written with the question or not at all. The question then references each on a line of
  // its own, as an intent that leads to them does. Nothing references @Poll any more.
  if (Array.isArray(options) && options.length) {
    if (edit) throw new Say(Sx('SayTheAnswersOfAChoiceAreSetWhenItIsPublishedEd3o0v', "The answers of a choice are set when it is published. Edit the words to change what it references"));
    const typed = options.map(o => String(o || '').replace(/[\r\n]+/g, ' ').trim()).filter(Boolean);
    if (typed.length > 20) throw new Say(Sx('SayAChoiceHasTwentyAnswersAtMost', "A choice has twenty answers at most"));
    const pre = await parse(run, text), stays = isLimited(pre) && editRules.within ? await editRules.within(pre.refs, me, Number(as) || me.id, run) : [];
    const [choice] = await mench.entities(run, { id: multi ? MULTI : SINGLE }, 'handle');
    if (!choice) throw new Say(Sx('SayChoicesAreNotSetUpOnThisMenchYet5nnh', "Choices are not set up on this {Mench} yet"));
    const lines = [], seen = new Set();
    // each new answer's hashtag starts with the question's first words, so answers do not take the hashtags of plain words
    const lead = String(pre.title || '').replace(/[^A-Za-z0-9 ]+/g, ' ').trim().split(/\s+/).filter(w => w.length > 2).slice(0, 3).join(' ');
    for (const t of typed) {
      const named = /^#([A-Za-z0-9]{1,55})$/.exec(t);
      if (named) {                                            // an intent that exists, by its hashtag: referenced, never written again
        const [p] = await mench.intents(run, { named: named[1], body: mench.SOME }, 'p.hashtag');
        if (!p) throw new Say(Sx('SayIsNotAnIntentTypeWordsForANewAnswerOrTheHash6mev', "#{} is not {an intent}. Type words for a new answer, or the {hashtag} of {an intent} that exists", named[1]));
        if (seen.has(p.hashtag.toLowerCase())) throw new Say(Sx('SayTwoOfTheOptionsSayTheSameThing', "Two of the options say the same thing"));
        seen.add(p.hashtag.toLowerCase()); lines.push('#' + p.hashtag); continue;
      }
      const o = clean(t).replace(/[@#]+/g, ' ').replace(/\s+/g, ' ').trim();
      if (!o) continue;
      if (o.length > 120) throw new Say(Sx('SayAnOptionIs120CharactersAtMost8oho', "An option is 120 characters at most"));
      if (seen.has('w:' + o.toLowerCase())) throw new Say(Sx('SayTwoOfTheOptionsSayTheSameThing', "Two of the options say the same thing"));
      seen.add('w:' + o.toLowerCase());
      if (stays.length) { lines.push('#' + (await writeOne(run, { site, me, text: [o, ...stays].join('\n'), language: DEFAULT_LANGUAGE })).hashtag); continue; }      // a choice of an intent kept to some is read by whoever reads the intent, and its hashtag says nothing
      const ot = await freeTag(run, baseTag((lead ? lead + ' ' : '') + o)); await add({ type: INTENT, value: '#' + ot + '\n' + o }); lines.push('#' + ot);
    }
    // the form itself is referenced once: by the words already, or here
    const has = new RegExp('(^|[^A-Za-z0-9_@])@' + choice.handle + '(?![A-Za-z0-9_])', 'i').test(text);
    // (a form the server writes itself, a request an administrator approves or declines with one press, keeps that press: it
    // still references @Poll, which is how the page knows to offer it; `form` is something no request from a page can set)
    let press = '';
    if (form) { const pollId = await born.idOf(run, 'Poll'), [poll] = pollId ? await mench.entities(run, { id: pollId }, 'handle') : []; if (poll) press = '\n@' + poll.handle; }
    if (lines.length) text = text.replace(/\s+$/, '') + press + (has ? '' : '\n@' + choice.handle) + '\n' + lines.join('\n');
  }
  if (editRules.own && !only && /_@/.test(text)) { const [p] = edit ? await mench.intents(run, { id: edit }, 'entity_creator AS creator') : []; text = await editRules.own(run, { text, author: p ? Number(p.creator) : Number(as) || me.id, fresh: !edit, intent: Number(edit) || 0 }); }
  let parsed = await parse(run, text);
  const said = only ? { text, added: null } : await spoken(run, text, parsed, language);      // its language, referenced before it is written, when it is not English and names none
  if (said.added) { text = said.text; parsed = await parse(run, text); }
  if (parsed.refs.length > MOST.refs) throw new Say(Sx('SayThatHasTooManyReferencesAtMost3vno', "That has too many references: {} at most", many(MOST.refs)));
  let tag = String(hashtag || '').trim().replace(/^#/, '');
  if (tag && (!/^[A-Za-z0-9]{1,55}$/.test(tag) || !/[A-Za-z]/.test(tag))) throw new Say(Sx('SayAHashtagIsLettersAndDigitsOnlyWithAtLeastOne62po', "{A hashtag} is letters and digits only, with at least one letter, 55 at most"));

  {
    let current = null;
    if (edit) {
      [current] = await mench.intents(run, { id: edit }, 'id, version, hashtag, entity_creator AS creator');
      if (!current) throw new Say(Sx('SayThatIntentNoLongerExists', "That {intent} no longer exists"));
      if (Number(current.creator) !== me.id && !(await mayChange(run, me, current.id, parsed.refs)) && !trusted && !(editRules.editors && await editRules.editors(run, me, current))) { const says = Sx('SayOnlyItsAuthorOrWhoeverMayChangeAnyCanChangeA14el', "Only its author, or whoever may change any, can change {an intent}"); throw new Say(editRules.takes ? shut(me, await editRules.takes(run, current), 0, says) : says); }
      if (begins && Number(current.version) !== Number(begins)) throw new Moved(Sx('SayItWasChangedMeanwhileThisIsHowItStandsNow93i7', "It was changed meanwhile. This is how it stands now"));
    }
    const before = current ? await linksOf(run, Number(current.id), t) : [], theirs = l => !line || line.entities.includes(Number(l.entity_in)) || (!!l.intent_out && line.intents.includes(Number(l.intent_out)));      // (theirs: whether an edit may touch this link)
    if (line) asWords(parsed, before, theirs, line.makes);
    const held = goneReaders(parsed, before);
    if (!held.length && opens(parsed, before, current)) throw new Say(GONE());
    const limited = isLimited(parsed) || held.length > 0, author = current ? Number(current.creator) : Number(as) || me.id;
    if (closed && !limited) throw new Say(Sx('SayItCouldNotBeKeptToThePeopleItIsForSoItWasNot6ir2', "It could not be kept to the people it is for, so it was not written"));
    if (!tag) tag = current ? current.hashtag : limited ? randomTag() : await freeTag(run, intentTag(text, parsed.title).base);      // named from its title, as the first press of Publish names it
    const holder = (await mench.intents(run, { named: tag }, 'id'))[0];
    if (holder && (!current || Number(holder.id) !== Number(current.id))) throw taken(Sx('SayIsTakenChooseAnotherHashtag9lms', "#{} is taken. Choose another {hashtag}", tag));
    if ((!current || String(current.hashtag).toLowerCase() !== tag.toLowerCase()) && await appNamed(run, tag)) throw new Say(Sx('SayIsTheAddressOfAnAppChooseAnotherHashtag4fqb', "#{} is the address of {an app}. Choose another {hashtag}", tag));

    const made = new Map(), stays = limited && editRules.within && parsed.refs.some(r => r.creates) ? await editRules.within([...parsed.refs, ...held.map(l => ({ as: { id: l.type }, sign: l.entity_in ? '@' : '#', node: { id: l.entity_in || l.intent_out } }))], me, author, run) : [];      // a #hashtag nobody has yet becomes a new intent of its own, read by whoever reads the one it is written in
    for (const r of parsed.refs) {
      if (!r.creates) continue;
      const key = r.name.toLowerCase(), words = (line && line.makes[key]) || r.name.replace(/([a-z0-9])([A-Z])/g, '$1 $2');
      if (key === tag.toLowerCase()) throw new Say(Sx('SayAnIntentCannotReferenceItself', "{An intent} cannot reference itself"));
      if (!made.has(key)) made.set(key, { id: stays.length ? (await writeOne(run, { site, me, text: [words, ...stays].join('\n'), hashtag: r.name, language: DEFAULT_LANGUAGE })).id : await add({ type: INTENT, value: '#' + r.name + '\n' + words }), hashtag: r.name });
      r.node = made.get(key); if (line) line.intents.push(Number(r.node.id));
    }
    const plainBody = Mench.canonical(parsed, s => s.node.id);                        // every name replaced by its id
    const interaction = await add({ type: INTENT, intent_in: current ? Number(current.id) : null, replaces: current ? Number(current.version) : null, value: '#' + tag + '\n' + plainBody }, current ? 0 : author);
    const intent = current ? Number(current.id) : interaction;

    // links: keep the ones that still stand, add the new ones, take back the ones that left: a link whose words have not changed is kept as it is.
    const kept = new Set(held.map(l => l.id));
    if (current && editRules.check) { const why = editRules.check(intent, parsed); if (why) throw new Say(why); }
    if (!trusted && editRules.words) { const why = await editRules.words(run, { me, text, parsed, edit: current ? Number(current.id) : null }); if (why) throw new Say(why); }
    if (current && (!trusted || (line && line.adds)) && editRules.guard) await editRules.guard(run, { me, intent: current, before, want: [...parsed.refs.map(r => wantOf(r, intent, parsed)).filter(w => theirs(w) && !(line && line.adds && before.some(l => keyOf(l) === keyOf(w)))), ...(line ? before.filter(l => line.adds || !theirs(l)) : held)] });
    let n = 0, written = 1 + made.size;
    // a line whose value changed is one interaction: its new link says which it takes the place of. (stays: the links some line still says word for word)
    const stays$ = new Set(); for (const r of parsed.refs) { const w = keyOf(wantOf(r, intent, parsed)), l = before.find(x => !stays$.has(x.id) && keyOf(x) === w); if (l) stays$.add(l.id); }
    const turned = w => before.find(l => !kept.has(l.id) && !stays$.has(l.id) && (l.type === w.type || (!!l.entity_in && given.works(l) && given.works(w))) && l.entity_in === w.entity_in && l.intent_out === w.intent_out);      // (an older _@ that gives a task, said as +@ now, gives it still: given.js)
    // What an edit adds: the entities and intents the intent did not reference before. Whatever a new intent sets off for what it
    // references (an AI app or agent asked, a reply to an AI's intent), an edit sets off for these, and only these, so a
    // reference already there is not asked twice.
    const had = current ? { entities: new Set(before.filter(l => l.entity_in).map(l => l.entity_in)), intents: new Set(before.filter(l => l.intent_out).map(l => l.intent_out)) } : null;
    const added = { entities: [], intents: [] };
    for (const r of parsed.refs) {
      const want = { ...wantOf(r, intent, parsed), num: ++n }; if (r.sign === '#' && r.value) want.num = listOrder.sent(r.value);      // (a reply that says when it was sent has that moment for its number, and not its place in the text)
      if (!theirs(want)) continue;
      if (want.intent_out === intent) throw new Say(Sx('SayAnIntentCannotReferenceItself', "{An intent} cannot reference itself"));
      const same = before.find(l => !kept.has(l.id) && keyOf(l) === keyOf(want));
      const write = async w => add(w);
      if (same) { kept.add(same.id); if (same.num !== want.num && !only) { await write({ ...want, replaces: same.id }); written++; } }
      else {
        if (guarded && me.viaKey && want.entity_in && await guarded(want.entity_in)) throw new Say(Sx('SayOnlyAPersonSignedInOnTheSiteAddsThatReferenc35px', "Only a person signed in on the {site} adds that reference: it cannot be added through an API key"));
        const old = line && line.adds ? null : turned(want); if (old) kept.add(old.id); if (line && !line.adds) want.num = (old || before.find(l => theirs(l) && !kept.has(l.id) && !stays$.has(l.id)) || want).num;      // (the line stays where it stood, and so does its link)
        await write(old ? { ...want, replaces: old.id } : want); written++;
        if (had && want.entity_in && !had.entities.has(Number(want.entity_in)) && !added.entities.includes(Number(want.entity_in))) added.entities.push(Number(want.entity_in));
        if (had && want.intent_out && !had.intents.has(Number(want.intent_out)) && !added.intents.includes(Number(want.intent_out))) added.intents.push(Number(want.intent_out));
      }
    }
    for (const l of before) if (!kept.has(l.id) && theirs(l) && !(line && line.adds)) { await add({ type: REMOVAL, replaces: l.id }); written++; }
    const holderOf = await mench.intents(run, { named: tag, id: { not: intent } }, '1', '', 1);
    if (holderOf.length) throw taken(Sx('SayIsTakenChooseAnotherHashtag9lms', "#{} is taken. Choose another {hashtag}", tag));
    return { id: intent, hashtag: tag, interactions: written, limited: limited || undefined, created: [...made.values()].map(m => m.hashtag), language: said.added ? { handle: said.added.handle, name: said.added.name } : undefined, added: current ? added : undefined };
  }
}
// An intent, written in one transaction.
// `first`: what is written before it, in the same change, and gives back its words (the pages of the web an answer cites, apps/3467924.js). `closed`: it is for a few alone, and is not written where its words limit it to nobody (writeOne)
async function publish(pool, q, { site, me, text, hashtag, edit, language, options, multi, trusted, form, first, only, begins, closed }) {
  const out = await together(pool, async run => writeOne(run, { site, me, text: clean(String((first ? await first(run) : text) || '')), hashtag, edit, language, options, multi, trusted: trusted === true, form: form === true, only: edit ? only : undefined, begins: edit ? begins : undefined, closed: closed === true }))
    .catch(e => { throw e.code === '23505' ? taken(Sx('SayThatHashtagIsTakenChooseAnother7yzm', "That {hashtag} is taken. Choose another")) : e; });
  if (edit && editRules.changed) editRules.changed(Number(edit));
  return out;
}
// Several intents written as one: `work(write, run)` writes each with `write`, which takes what writeOne takes, and may read in the same
// transaction with `run`. All of them stand or none does, and each change of one that was there is heard once they do
async function publishTogether(pool, work) {
  const edits = [];
  const out = await together(pool, async run => { edits.length = 0; return work(async x => { const r = await writeOne(run, x); if (x.edit) edits.push(Number(x.edit)); return r; }, run); })
    .catch(e => { throw e.code === '23505' ? taken(Sx('SayThatHashtagIsTakenChooseAnother7yzm', "That {hashtag} is taken. Choose another")) : e; });
  if (editRules.changed) edits.forEach(id => editRules.changed(id));
  return out;
}

const SUGGESTS = require('./numbers')({ shown: 'NamesSuggestedWhileTyping', weighed: 'NamesWeighedWhileTyping', known: 'RankOfWhatEverybodyKnows' });
/* ---------- suggestions while typing @ or # ---------- */
// The eight best for what was typed. First the ones whose handle or hashtag begins with it, an exact one ahead of all, and right after that
// one whoever is called just what was typed, whatever their handle: most of the time they are eight, and the names and titles are not looked
// through any further. Then the ones whose name holds it, or whose title has a word that begins with it. Each reading puts them in order first and asks of the best alone whether this reader is offered them, which takes longest.
// An intent with a limit comes last by its title, and only to who wrote it or whom it names.
// (reads: SQL that is true of the intents this reader may read; names: the types of link that name a reader; among: SQL that narrows the entities looked through; skip: SQL that leaves out of the best what is not offered, the site's own texts and photos;
// last: SQL that is true of the entities that come after all others, those an AI model made and no person has used; rank: SQL, how well known an entity is, the smaller the better, apps/5736774.facts.js;
// also: the entities that go by what was typed beside their own name, and those by a name that begins so, as [{ id, just }]: NYC, of New York City)
/** Whether what has one place among what everybody knows (rank, apps/5736774.facts.js) is far better known than what has another, or none: Toyota the car maker than Toyota the city. A list that stands by name, as the countries do, holds what
    everybody knows best. Pure @param {any} place @param {any} other */
const ahead = (place, other) => { const at = v => (Number(v) > 0 ? Math.max(Number(v), 3000) : Infinity); return Number(place) > 0 && at(place) * 1.5 <= at(other); };
async function suggest(q, sign, text, me, { reads = 'true', names = [], among = '', skip = '', last = '', after = 'false', rank = 'NULL::bigint', also = [] } = {}) {
  const s = String(text || '').toLowerCase().replace(/[^a-z0-9._]/g, '').slice(0, 40), several = String(text || '').slice(0, 120).toLowerCase().match(/[\p{L}\p{N}]+/gu) || [];
  if (!s && !several.length) return [];
  const begins = s ? s.replace(/_/g, '\\_') + '%' : '', named$ = !s || (several.length > 1 && /\s/.test(String(text).trim())), holds = named$ ? '%' + several.join('%') + '%' : '%' + begins;      // (named$: words of a name or a title, as they follow each other in it, and no handle)
  if (sign === '@') {                                       // the busiest writers ahead of the rest; then what everybody knows, the best known first (@RankOfWhatEverybodyKnows), then whoever is on Mench, then what fewer know
    const ORDER = `exact DESC, starts DESC, wrote DESC, CASE WHEN rank IS NULL THEN ${SUGGESTS.known} + 1 WHEN rank > ${SUGGESTS.known} THEN rank + 1 ELSE rank END, long`;
    // (starts: a word of its name begins so, which comes before a name that has it somewhere inside a word: Nina before Dining)
    const find = (where, args, of = last && ' AND NOT ' + last, starts = 'false') => q(`SELECT u.handle, u.name, u.cover, u.rank, u.wrote FROM (SELECT * FROM (SELECT u.id, u.entity_creator, u.handle, u.name, u.cover, u.bio, lower(u.handle) = $1 AS exact, (${starts}) AS starts, length(u.handle) AS long, ${rank} AS rank, (SELECT count(*) FROM mench.active_intents p WHERE p.entity_creator = u.id) AS wrote
        FROM mench.active_entities u WHERE ${where}${among}) u ORDER BY ${ORDER}, handle LIMIT ${SUGGESTS.weighed}) u WHERE true${skip}${of} ORDER BY ${ORDER}, handle LIMIT ${SUGGESTS.shown}`, args);
    const called = String(text || '').trim().toLowerCase().slice(0, 120).replace(/[\\%_]/g, '\\$&'), half = Math.ceil(SUGGESTS.shown / 2), just = u => u.handle.toLowerCase() === s;
    const else$ = async is => { const ids = also.filter(x => x.just === is).map(x => x.id); return s && ids.length ? find(`u.id = ANY($2::bigint[])`, [s, ids]) : []; };
    const [begun, so, known$, nearly] = await Promise.all([find(`lower(u.handle) LIKE $2`, [s, begins]), s ? find(`lower(coalesce(u.name, '')) LIKE $2 AND NOT lower(u.handle) = $1`, [s, called]) : [], else$(true), else$(false)]), own = begun.find(just), very = String(text || '').trim().toLowerCase();
    // (one of that very name that is far better known comes even before the one that has it as its handle, if nobody writes as that)
    const best = own && !Number(own.wrote) ? [...so.filter(u => String(u.name).toLowerCase() === very), ...known$].filter(u => ahead(u.rank, own.rank)).sort((a, b) => Number(a.rank) - Number(b.rank)) : [], rows = [...best, ...begun.filter(just), ...so.slice(0, half), ...known$.slice(0, half), ...begun.filter(u => !just(u)), ...nearly];
    if (rows.length < SUGGESTS.shown) rows.push(...await find(`lower(coalesce(u.name, '')) LIKE $2 AND NOT lower(u.handle) LIKE $3`, [s, holds, begins], undefined, `$3 <> '' AND (lower(coalesce(u.name, '')) LIKE $3 OR lower(coalesce(u.name, '')) LIKE '% ' || $3)`));
    if (last && rows.length < SUGGESTS.shown) rows.push(...await find(`(lower(u.handle) LIKE $2 OR lower(coalesce(u.name, '')) LIKE $3)`, [s, begins, holds], ' AND ' + last));
    return rows.filter((u, i) => rows.findIndex(x => x.handle === u.handle) === i).slice(0, SUGGESTS.shown).map(u => ({ sign: '@', name: u.handle, title: u.name || '', cover: u.cover || '' }));
  }
  const find = (where, args, order = 'length(p.hashtag), p.hashtag') => q(`SELECT p.hashtag, ${TITLE_PLAIN('p.body')} AS title FROM (SELECT p.id, p.entity_creator, p.hashtag, p.body, lower(p.hashtag) = $1 AS exact, ${after} AS later FROM mench.active_intents p WHERE ${where} ORDER BY exact DESC, later, ${order} LIMIT ${SUGGESTS.weighed}) p
      WHERE ${reads}${among} ORDER BY p.exact DESC, p.later, ${order} LIMIT ${SUGGESTS.shown}`, [s, ...args]);
  const byTitle = title => `to_tsvector('simple', mench.words(p.hashtag) || ' ' || lower(p.hashtag) || ' ' || coalesce(${TITLE_INDEXED('p.body')}, '')) @@ to_tsquery('simple', $2)
      AND lower(${title}) LIKE $3 AND NOT lower(p.hashtag) LIKE $4`, words = [named$ ? several.map(w => w + ':*').join(' & ') : s + ':*', holds, begins], more = () => rows.length < SUGGESTS.shown && (s || several.join('')).length >= 2;
  const rows = await find(`lower(p.hashtag) LIKE $2`, [begins]);
  if (more()) rows.push(...await find(byTitle(TITLE('p.body')), words));
  if (more() && me) rows.push(...await find(`${byTitle(TITLE_PLAIN('p.body'))} AND ${TITLE('p.body')} IS NULL AND (p.entity_creator = $5 OR p.id IN (SELECT l.intent_in FROM mench.active_links l WHERE l.entity_in = $5 AND l.entity_type = ANY($6) AND l.intent_in IS NOT NULL AND l.entity_out IS NULL AND l.intent_out IS NULL))`, [...words, me.id, names], 'p.id DESC'));
  const best = await titled(q, rows.slice(0, SUGGESTS.shown));
  return best.map(p => ({ sign: '#', name: p.hashtag, title: (p.title || '').slice(0, 80) }));
}

module.exports = { inert: Mench.inert, namesIn, KIND, MOST, INTENT, REMOVAL, INCLUDE, Say, Refuse, Moved, REF, PICTURE, TITLE, TITLE_PLAIN, TITLE_INDEXED, LANGUAGES, intentTag, titleTag: naming.titleTag, freeTag, randomTag, clean, lookup, named, bare, titled, types, parse, preview, publish, publishTogether, writeOne, appNamed, suggest, languages, tongue, ahead, limitWith, guardWith, editWith, isLimited: parsed => isLimited(parsed) };
