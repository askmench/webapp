// Writing posts. A member types names (@handle, #hashtag). The ledger stores ids (@1, #107766), so a handle or a
// hashtag can change without breaking a reference; names are put back whenever a post is shown.
// The grammar is the engine's. What each prefix means (":@" opens a post only to people under that user,
// "+#" is a public reply, and so on) is not written here: it is read from the ledger's own type tree.
'use strict';
const { made } = require('./memory');
const Sx = require('./say');                                  // what the server says in its own words: each text a user on the ledger
const ledgerOrder = require('./ledgerorder');      // the one order of a list on the ledger, as its followers are shown
const Mench = require('./engine/mench.js');
const { mergedInto } = require('./merge');
const lang = require('./lang.js');
const born = require('./born');

const KIND = { follows: 32292, views: 31777, mentions: 13550, ideas: 4486 };   // the four kinds of link: each is a user that lists its types
const GROUPS = 3470452, INCLUDE = 4230, POST = 12273, USER = 12274, VOID = 44395, LINKS = 31770;           // LINKS: @links, the user that lists the four kinds in their order
class Say extends Error {}                                  // something to tell the member, not a fault
// A hashtag somebody already holds: said to the member like any refusal, and marked, so that code which can choose another
// hashtag (an AI's answer does) knows to, whatever words the ledger gives the refusal today.
const taken = say => Object.assign(new Say(say), { taken: true });

/* ---------- names: the ledger stores references as ids, these put the names back ---------- */
const REF = /(^|[\s(\[{"'])([+\-!?:;.,|=_~^*]?)([@#])(\d+)(?![A-Za-z0-9])/g;
async function lookup(q, texts, userIds = []) {
  const pids = new Set(), uids = new Set(userIds.map(Number));
  for (const t of texts) for (const m of String(t || '').matchAll(REF)) (m[3] === '#' ? pids : uids).add(Number(m[4]));
  const [ps, us] = await Promise.all([
    pids.size ? q('SELECT id, hashtag FROM mench.posts WHERE id = ANY($1)', [[...pids]]) : [],
    uids.size ? q('SELECT id, handle, name, cover FROM mench.users WHERE id = ANY($1)', [[...uids]]) : []]);
  const un = new Map(us.map(x => [Number(x.id), x])), pn = new Map(ps.map(x => [Number(x.id), x.hashtag])), was = new Map();
  const lost = [...[...uids].filter(id => !un.has(id)).map(id => ['@', id]), ...[...pids].filter(id => !pn.has(id)).map(id => ['#', id])];
  const ask = lost.filter(([sign, id]) => !((gone.get(sign + id) || {}).until > Date.now()));
  if (ask.length) {
    // a user merged into another (merge.js): its id in a post's words names the user it is now
    const asked = sign => ask.filter(x => x[0] === sign).map(x => x[1]), into = await mergedInto(q, asked('@')).catch(() => new Map());
    const now = into.size ? await q('SELECT id, handle, name, cover FROM mench.users WHERE id = ANY($1)', [[...new Set(into.values())]]) : [];
    for (const [id, to] of into) { const u = now.find(x => Number(x.id) === to); if (u) un.set(id, u); }
    // one removed since: the last name it had, from the last chain that wrote it. Kept five minutes, as is that it never had one
    if (gone.size > 20000) gone.clear();
    for (const [sign, slot, type, others] of [['@', 'user_in', USER, 'c.user_out IS NULL AND c.post_in IS NULL'], ['#', 'post_in', POST, 'c.user_in IS NULL AND c.post_out IS NULL']]) {
      const ids = asked(sign).filter(id => !(sign === '@' && un.has(id))); if (!ids.length) continue;
      const last = new Map((await q(`SELECT DISTINCT ON (c.${slot}) c.${slot} AS id, substr(split_part(c.value, E'\\n', 1), 2) AS name FROM mench.chains c WHERE c.${slot} = ANY($1::bigint[]) AND c.type = ${type} AND ${others} AND c.value IS NOT NULL ORDER BY c.${slot}, c.id DESC`, [ids]).catch(() => [])).map(r => [Number(r.id), r.name]));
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
// A post's title, in SQL: its first line that has text and does not open with a reference by id (such a line wires the post).
// The search index on a post's name (db/schema.sql, posts_name_search) was built on the older rule, where no line that
// opens with a reference is a title. Search keeps to that expression so the index answers it; everything shown uses TITLE.
const TITLE_INDEXED = col => `btrim(substring(left(${col}, 4000) from '(?n)^(?![ \\t]*[-+!?:;.,|=_~^*]?[@#][0-9]+(?![A-Za-z0-9]))[ \\t]*([^ \\t\\n].*)$'), E' \\t\\r')`;
// TITLE_PLAIN: what a post's words say first, for a query that itself keeps a limited post from whoever may not read it.
// TITLE: the same, and nothing for a post with a limit on it (see limitWith below), so a list that names posts never names
// what a limited one says: the page names it by its hashtag, or opens it for a reader who may read it. `col` is <alias>.body.
const TITLE_PLAIN = col => `btrim(substring(left(${col}, 4000) from '(?n)^(?![ \\t]*[-+!?:;.,|=_~^*]?[@#][0-9]+[ \\t]*$)[ \\t]*([^ \\t\\n].*)$'), E' \\t\\r')`;
const TITLE = col => {
  if (!limiter || !limiter.limits.length) return TITLE_PLAIN(col);
  const at = col.includes('.') ? col.slice(0, col.lastIndexOf('.')) : 'mench.posts';
  return `CASE WHEN EXISTS (SELECT 1 FROM mench.links lim WHERE lim.post_in = ${at}.id AND lim.type = ANY(ARRAY[${limiter.limits.map(Number).join(',')}]::bigint[])) THEN NULL ELSE ${TITLE_PLAIN(col)} END`;
};

/* ---------- the type tree: kinds, their types, and the prefix each type is written with ---------- */
// The tree is read from the ledger and kept in the server's memory (memory.js), which reads it again when a type changes
const types = q => made('the types of link', () => readTypes(q));
async function readTypes(q) {
  // Everything a kind or a type is called comes from its user on the ledger: name, cover, the first line of its bio.
  // The order is the ledger's as well: the number on the link that lists it, and among equal numbers the newest link first.
  const heads = await q(`SELECT u.id, u.handle, u.name, coalesce(u.cover, '') AS cover, coalesce(u.bio, '') AS bio,
      (SELECT row_number FROM (SELECT l.user_out, row_number() OVER (ORDER BY ${ledgerOrder.UNDER('l')}) FROM mench.links l
         WHERE l.user_in = $2 AND l.type = $3 AND l.post_in IS NULL AND l.post_out IS NULL) o WHERE o.user_out = u.id LIMIT 1) AS place
    FROM mench.users u WHERE u.id = ANY($1)`, [Object.values(KIND), LINKS, INCLUDE]);
  const rows = await q(`SELECT l.user_in AS kind, l.user_out AS id, u.handle, u.name, coalesce(u.cover, '') AS cover, coalesce(u.bio, '') AS bio,
      (SELECT g.name FROM mench.links gl JOIN mench.users g ON g.id = gl.user_in
         JOIN mench.links gg ON gg.user_out = g.id AND gg.user_in = $2 AND gg.type = $3 AND gg.post_in IS NULL AND gg.post_out IS NULL
        WHERE gl.user_out = l.user_out AND gl.type = $3 AND gl.post_in IS NULL AND gl.post_out IS NULL ORDER BY ${ledgerOrder.UNDER('gg')} LIMIT 1) AS grp
    FROM mench.links l JOIN mench.users u ON u.id = l.user_out
    WHERE l.user_in = ANY($1) AND l.type = $3 AND l.post_in IS NULL AND l.post_out IS NULL ORDER BY ${ledgerOrder.UNDER('l')}`, [Object.values(KIND), GROUPS, INCLUDE]);
  const kinds = Object.entries(KIND).map(([key, id]) => { const h = heads.find(x => Number(x.id) === id) || {};
    return { key, id, handle: h.handle || key, name: h.name || key, cover: h.cover || '', about: String(h.bio || '').split('\n')[0], place: Number(h.place || 99), types: [] }; })
    .sort((x, y) => x.place - y.place);
  const byId = new Map(), ref = { '@': new Map(), '#': new Map(), user: new Map() };
  for (const r of rows) {
    const kind = kinds.find(k => k.id === Number(r.kind)), m = /^([+\-!?:;.,|=_~^*x]?)([@#])$/.exec(r.cover);     // a reference type's cover is its prefix and its sign
    const t = { id: Number(r.id), kind: kind.key, handle: r.handle, name: r.name, group: r.grp || '', about: r.bio.split('\n')[0],
      prefix: m ? (m[1] === 'x' ? '=' : m[1]) : null, sign: m ? m[2] : null, icon: m ? '' : r.cover };
    kind.types.push(t); byId.set(t.id, t);
    if (m && kind.key === 'mentions' && t.sign === '@') ref['@'].set(t.prefix, t);        // in a post: # to @
    if (m && kind.key === 'ideas' && t.sign === '#') ref['#'].set(t.prefix, t);           // in a post: # to #
    if (m && kind.key === 'follows' && t.sign === '@') ref.user.set(t.prefix, t);         // in a profile: @ to @
  }
  return { at: Date.now(), kinds, byId, ref, refIds: [...ref['@'].values(), ...ref['#'].values()].map(t => t.id) };
}

/* ---------- reading what a member typed ---------- */
// Look up every name and id in the text, then let the engine read it against just those.
async function parse(q, text) {
  const t = await types(q), names = { '@': new Set(), '#': new Set() }, ids = { '@': new Set(), '#': new Set() };
  for (const ln of Mench.tokenize(text)) for (const s of ln.segs) {
    if (!s.ref) continue;
    if (/^[0-9]+$/.test(s.name)) { if (s.name.length <= 15) ids[s.sign].add(s.name); } else names[s.sign].add(s.name.toLowerCase());
  }
  const [us, ps] = await Promise.all([
    names['@'].size + ids['@'].size ? q(`SELECT id, handle, name, cover FROM mench.users WHERE lower(handle) = ANY($1) OR id = ANY($2::bigint[])`, [[...names['@']], [...ids['@']]]) : [],
    names['#'].size + ids['#'].size ? q(`SELECT id, hashtag, creator, ${TITLE('body')} AS title FROM mench.posts WHERE lower(hashtag) = ANY($1) OR id = ANY($2::bigint[])`, [[...names['#']], [...ids['#']]]) : []]);
  const tn = await lookup(q, ps.map(p => p.title));
  const users = new Map(us.map(u => [Number(u.id), { id: Number(u.id), handle: u.handle, name: u.name || '', cover: u.cover || '', voided_by: null }]));
  const posts = new Map(ps.map(p => [Number(p.id), { id: Number(p.id), hashtag: p.hashtag, creator: Number(p.creator), title: named(p.title || '', tn), voided_by: null }]));
  const byHandle = new Map([...users.values()].map(u => [u.handle.toLowerCase(), u])), byTag = new Map([...posts.values()].map(p => [p.hashtag.toLowerCase(), p]));
  const parsed = Mench.read({ users, posts, user: n => byHandle.get(String(n).replace(/^@/, '').toLowerCase()), post: n => byTag.get(String(n).replace(/^#/, '').toLowerCase()) }, text);
  parsed.refs = parsed.refs.filter(s => {                    // a prefix means something only when this ledger has a type for it
    s.as = t.ref[s.sign].get(s.prefix);
    if (!s.as) { s.ref = false; s.text = s.prefix + s.sign + s.name; }
    return !!s.as;
  });
  for (const ln of parsed.lines) {                           // a line wires the post only if what it opens with is still a reference
    const first = ln.segs.findIndex(s => s.ref);
    ln.structural = !ln.code && first >= 0 && ln.segs.slice(0, first).every(s => !(s.text || '').trim());
  }
  // The title is the first line that says something. A line that opens with a reference and goes on counts; a line that
  // is a reference and nothing else is passed over while another line can be the title, and stands as the title when none can.
  const bare = l => l.structural && l.segs.filter(s => s.ref).length === 1 && l.segs.every(s => s.ref || !(s.text || '').trim());
  for (const ln of parsed.lines) ln.bare = bare(ln);
  parsed.title = (parsed.lines.find(l => !l.bare && l.raw.trim()) || parsed.lines.find(l => l.raw.trim()) || { raw: '' }).raw.trim();
  return parsed;
}

const baseTag = title => {
  let base = String(title).replace(/[^A-Za-z0-9 ]/g, '').split(/\s+/).filter(Boolean).map(w => w[0].toUpperCase() + w.slice(1)).join('').slice(0, 40);
  if (base.length < 3 || !/[A-Za-z]/.test(base)) base = 'Note' + base;
  return base;
};
// What a post is about, in a few words, for its hashtag. Read from the whole post, not only its first line: the words
// that carry it are the ones its title uses and the ones it keeps coming back to. References, addresses, numbers and the
// small words of the language are passed over. The words come back in the order the post first uses them.
const SMALL = new Set(`a about above after again against all am an and any are as at be because been before being below between both but by can could did do does doing down during each few for from further had has have having he her here hers herself him himself his how i if in into is it its itself just let me more most my myself no nor not now of off on once only or other our ours ourselves out over own same she should so some such than that the their theirs them themselves then there these they this those through to too under until up very was we were what when where which while who whom why will with would you your yours yourself yourselves
  also get got one two three new want wants need needs make makes made like really thing things way ways lot lots much many going still even ever every us im ive dont cant please thanks thank hello hi hey using use used
  first last next best good great big small little long short old looking look looks think thinks thought share shared sharing know known knows see seen say said says tell told feel feels find found give given gives take taken takes come comes go goes went try tried tries help helps start started starts
  today tomorrow yesterday week weeks day days year years time times people everyone someone anyone anybody somebody something anything nothing below near around include includes including got getting put keep keeps kept let lets may might must shall yes yeah okay ok`.split(/\s+/));
function intentWords(text, title) {
  const strip = t => String(t || '').replace(/https?:\/\/\S+/g, ' ').replace(/(^|[^A-Za-z0-9])[-+!?:;.,|=_~^*]?[@#][A-Za-z0-9]+/g, '$1 ');
  const wordsOf = t => (strip(t).match(/[A-Za-z][A-Za-z0-9']{2,}/g) || []).map(w => w.replace(/'s$|'/g, '')).filter(w => w.length > 2 && !SMALL.has(w.toLowerCase()));
  // one word in its forms (train, trained, training) is one word here; it is written as the post writes it most
  const stem = w => { let k = w.toLowerCase(); if (k.length > 5 && k.endsWith('ing')) k = k.slice(0, -3); else if (k.length > 4 && k.endsWith('ed')) k = k.slice(0, -2); else if (k.endsWith('ies')) k = k.slice(0, -3) + 'y'; else if (k.length > 3 && k.endsWith('s') && !k.endsWith('ss')) k = k.slice(0, -1); return k.replace(/e$/, ''); };
  const score = new Map(), first = new Map(), forms = new Map();
  let at = 0;
  const count = (w, weight) => { const k = stem(w); score.set(k, (score.get(k) || 0) + weight); if (!first.has(k)) { first.set(k, at++); forms.set(k, new Map()); } const f = forms.get(k), low = w.toLowerCase(); f.set(low, (f.get(low) || 0) + 1); };
  for (const w of wordsOf(title)) count(w, 3);
  for (const w of wordsOf(String(text || '').split('\n').slice(1).join('\n').slice(0, 6000))) count(w, 1);
  const top = [...score.keys()].sort((a, b) => score.get(b) - score.get(a) || first.get(a) - first.get(b)).slice(0, 3).sort((a, b) => first.get(a) - first.get(b));
  return top.map(k => [...forms.get(k).entries()].sort((a, b) => b[1] - a[1])[0][0]);
}
// The hashtag of a post, made from its title alone, with no AI and no tokens (Shervin, 10 December: "use simple logic to
// detect the hashtag from the title text"). One way of naming for every post, so the same intent comes out under the same
// name: the title's own words in its own order, without the small words that only hold a sentence together, each word
// capitalised as written (GST stays GST), up to 40 characters of whole words. Words that say what the writer wants are
// kept (find, share, need, help, plan); a title that opens by asking for something says it in one word: "Does anyone know a
// reliable cleaner…" is Find…, "Can someone help me move…" is Help…, "How do I register…" is How…, "I want to learn…" is Learn….
const TITLE_SMALL = new Set(`a an the i me my mine myself we us our ours ourselves you your yours yourself yourselves he him his she her hers it its they them their theirs this that these those
  anyone anybody someone somebody everyone everybody am is are was were be been being do does did have has had will would shall should can could may might must
  of to in on at by for with from into onto about as than via per near around and or but nor so if then please pls plz thanks thank thx hi hey hello just really very any some there here
  im ive id ill youre were weve theyre thats whats theres its`.split(/\s+/));
const TITLE_OPENS = [
  [/^(?:hi|hey|hello)(?:\s+(?:all|everyone|everybody|folks|guys|team|there))?[\s,!.:-]+/, ''],
  [/^(?:(?:does|do)\s+)?(?:anyone|anybody|someone|somebody|you\s+guys|y'?all|you)\s+(?:know|recommend|have|got)(?:\s+of)?\b/, 'find'],
  [/^(?:(?:i'?m|i\s+am|we'?re|we\s+are)\s+)?(?:looking|searching)\s+for\b/, 'find'],
  [/^(?:in\s+search\s+of|seeking)\b/, 'find'],
  [/^(?:is|are)\s+there\b/, 'find'],
  [/^(?:can|could|would|will)\s+(?:someone|anyone|somebody|anybody|you)\s+(?:please\s+)?(?:recommend|suggest)\b/, 'find'],
  [/^(?:can|could|would|will)\s+(?:someone|anyone|somebody|anybody|you)\s+(?:please\s+)?(?:help|assist)(?:\s+(?:me|us))?(?:\s+(?:with|to))?\b/, 'help'],
  [/^how\s+(?:do|can|should|would|could|to)(?:\s+(?:i|we|you|one))?\b/, 'how'],
  [/^(?:what'?s|what\s+is|what\s+are|which\s+is|which\s+are)\s+the\s+best\b/, 'best'],
  [/^(?:i|we)(?:\s+really)?\s+(?:want|need|would\s+like|'?d\s+like|wanna|have|got)\s+to\b/, ''],
  [/^let'?s\b/, ''],
  [/^please\b/, '']];
function titleTag(title) {
  let t = String(title || '').normalize('NFKD').replace(/[\u0300-\u036f]/g, '')                       // café is cafe
    .replace(/https?:\/\/\S+/g, ' ').replace(/(^|[^A-Za-z0-9])[-+!?:;.,|=_~^*]?[@#][A-Za-z0-9]+/g, '$1 ')      // no addresses, no references
    .replace(/[\u2018\u2019]/g, "'").replace(/\s+/g, ' ').trim();
  for (let turn = 0; turn < 3; turn++) {                    // "Hi all, does anyone know…": the greeting, then the asking
    const low = t.toLowerCase(), hit = TITLE_OPENS.find(([re]) => re.test(low));
    if (!hit) break;
    const m = low.match(hit[0]); t = (hit[1] ? hit[1] + ' ' : '') + t.slice(m[0].length).replace(/^[\s,:;.!?-]+/, '');
    if (hit[1]) break;
  }
  const words = t.replace(/'s\b/gi, '').replace(/'/g, '').replace(/([A-Za-z0-9])-([A-Za-z0-9])/g, (m, a, b) => a + b.toUpperCase()).match(/[A-Za-z0-9]+/g) || [];
  let tag = '';
  for (const w of words) {
    if (TITLE_SMALL.has(w.toLowerCase())) continue;
    const next = tag + w[0].toUpperCase() + w.slice(1);
    if (next.length > 40) break;
    tag = next;
  }
  return tag.length >= 3 && /[A-Za-z]/.test(tag) ? tag : '';
}
// The hashtag (base) comes from the title; the words (what the post keeps coming back to) are for finding the posts that
// may say the same, and the users and posts an AI may refer to. A title with nothing to name it by (a picture, or words
// in another alphabet) is named from those words, then from its letters as they are.
const intentTag = (text, title) => {
  const words = intentWords(text, title);
  let tag = titleTag(title);
  if (!tag) for (const w of words) { const next = tag + w[0].toUpperCase() + w.slice(1); if (next.length > 40) break; tag = next; }
  return { words, base: tag.length >= 3 ? tag : baseTag(title) };
};
// The names of posts and of apps are one space (Shervin, 9 December): /name opens the app whose handle it is, or else the
// post whose hashtag it is. So no post takes the handle of an app (a user placed under @apps), and no app the hashtag of a post.
const APPS = 6287;
const APP_NAMED = `SELECT lower(u.handle) AS h FROM mench.users u WHERE (lower(u.handle) = lower($1) OR lower(u.handle) ~ ('^' || lower($1) || '[0-9]{1,5}$'))
  AND EXISTS (SELECT 1 FROM mench.links al WHERE al.user_in = ${APPS} AND al.user_out = u.id AND al.type = ${INCLUDE} AND al.post_in IS NULL AND al.post_out IS NULL)`;
const appNamed = async (q, name) => (await q(APP_NAMED.replace(" OR lower(u.handle) ~ ('^' || lower($1) || '[0-9]{1,5}$')", ''), [name])).length > 0;
async function freeTag(q, base) {                           // the hashtag itself if nobody has it, otherwise with the next number
  const taken = new Set((await q(`SELECT lower(hashtag) AS h FROM mench.posts WHERE lower(hashtag) = lower($1) OR lower(hashtag) ~ ('^' || lower($1) || '[0-9]{1,5}$')`, [base])).map(r => r.h));
  for (const r of await q(APP_NAMED, [base])) taken.add(r.h);      // an app's address is its handle, right after the slash where a post's hashtag opens: one name, one of the two
  let name = base, n = 1;
  while (taken.has(name.toLowerCase())) name = base + (++n);
  return name;
}
const clean = text => String(text ?? '').replace(/\r/g, '').replace(/[ \t]+$/gm, '').replace(/^\n+|\n+$/g, '');

/* ---------- the language a post is written in ---------- */
// The ledger lists the languages under @Languages, each a user, with its two-letter code as the value of the link that
// lists it. English is the default and is never written on a post. A post in any other language references that
// language: where its author did not, the reference is added as its last line before the post is written, so the
// ledger holds it like any other reference. An author who references a language (English included) has said which it
// is, and nothing is added.
const LANGUAGES = 3287, DEFAULT_LANGUAGE = 'en', CODE = { he: 'iw', id: 'in', yi: 'ji', jv: 'jw' };      // the ledger's list keeps the older codes for these four
const languages = q => made('the languages', () => readLanguages(q));
async function readLanguages(q) {
  const rows = await q(`SELECT u.id, u.handle, u.name, lower(coalesce(l.value, '')) AS code FROM mench.links l JOIN mench.users u ON u.id = l.user_out
    WHERE l.user_in = $1 AND l.type = $2 AND l.post_in IS NULL AND l.post_out IS NULL`, [LANGUAGES, INCLUDE]);
  return { ids: new Set(rows.map(r => Number(r.id))), byId: new Map(rows.map(r => [Number(r.id), { id: Number(r.id), handle: r.handle, name: r.name || r.handle, code: r.code }])),
    byCode: new Map(rows.filter(r => r.code).map(r => [r.code, { id: Number(r.id), handle: r.handle, name: r.name || r.handle, code: r.code }])) };
}
// The text as it will be written: with its language referenced, when it is not English and names none. `code` may be
// given by whoever wrote the text (an AI says which language it answered in); otherwise the text is read (lang.js).
async function spoken(q, text, parsed, code) {
  const L = await languages(q);
  if (!L.ids.size || parsed.refs.some(r => r.sign === '@' && !r.creates && r.node && L.ids.has(r.node.id))) return { text, added: null };
  const found = String(code || lang.detect(text) || '').toLowerCase(), to = found && found !== DEFAULT_LANGUAGE ? L.byCode.get(CODE[found] || found) : null;
  return to && text.length + to.handle.length + 2 <= 20000 ? { text: text + '\n@' + to.handle, added: to } : { text, added: null };
}

/* ---------- a post's reference links: the ones it has, and the one a reference asks for ---------- */
const num = x => x === null || x === undefined ? null : Number(x);
async function linksOf(run, post, t) {
  return (await run(`SELECT id, type, user_in, post_out, num, value FROM mench.links
    WHERE post_in = $1 AND type = ANY($2) AND user_out IS NULL AND num_nonnulls(user_in, post_out) = 1 ORDER BY ${ledgerOrder.LEADS('')}`, [post, t.refIds]))
    .map(l => ({ id: Number(l.id), type: Number(l.type), user_in: num(l.user_in), post_out: num(l.post_out), num: num(l.num), value: l.value }));
}
const wantOf = (r, post) => ({ type: r.as.id, post_in: post, user_in: r.sign === '@' ? r.node.id : null, post_out: r.sign === '#' ? r.node.id : null, value: r.value || null });
const keyOf = l => l.type + ':' + (l.user_in ?? '') + ':' + (l.post_out ?? '') + ':' + (l.value ?? '');

// What publishing this text would write, without writing anything. When it edits a post, also what the edit adds and removes.
async function preview(q, text, me, edit) {
  text = clean(text);
  if (!text.trim()) return { title: '', hashtag: '', refs: [], problems: [], removes: [], editing: false };
  const t = await types(q);
  let parsed = await parse(q, text.slice(0, 20000));
  const said = await spoken(q, text.slice(0, 20000), parsed);                           // a post not in English that names no language is given its language
  if (said.added) parsed = await parse(q, said.text);
  let current = null;
  if (edit && me) { [current] = await q(`SELECT id, hashtag, creator FROM mench.posts WHERE id = $1`, [edit]); if (!current || (Number(current.creator) !== me.id && !me.admin && !(editRules.editors && await editRules.editors(q, me, current)))) current = null; }
  const before = current ? await linksOf(q, Number(current.id), t) : [], kept = new Set();
  const refs = parsed.refs.map(s => {
    const want = s.creates ? null : wantOf(s, current ? Number(current.id) : 0);
    const same = want && before.find(l => !kept.has(l.id) && keyOf(l) === keyOf(want));
    if (same) kept.add(same.id);
    return { sign: s.sign, prefix: s.prefix, type: s.as.name, about: s.as.about, group: s.as.group, creates: !!s.creates, value: s.value || '',
      id: s.creates ? null : s.node.id, name: s.creates ? s.name : s.sign === '@' ? s.node.handle : s.node.hashtag, title: s.creates ? '' : s.sign === '@' ? s.node.name : s.node.title,
      hidden: !!parsed.lines[s.line].bare && s.sign === '#', state: !current ? '' : same ? 'kept' : 'new',
      limit: !!(limiter && !s.creates && s.as && limiter.limits.includes(s.as.id)) || undefined };      // a reference that limits who reads the post: the writer's lock shuts on it
  });
  const gone = before.filter(l => !kept.has(l.id));
  const [gu, gp] = await Promise.all([
    gone.some(l => l.user_in) ? q(`SELECT id, handle FROM mench.users WHERE id = ANY($1)`, [gone.filter(l => l.user_in).map(l => l.user_in)]) : [],
    gone.some(l => l.post_out) ? q(`SELECT id, hashtag FROM mench.posts WHERE id = ANY($1)`, [gone.filter(l => l.post_out).map(l => l.post_out)]) : []]);
  const removes = gone.map(l => { const ty = t.byId.get(l.type), row = l.user_in ? gu.find(x => Number(x.id) === l.user_in) : gp.find(x => Number(x.id) === l.post_out);
    return { sign: ty.sign, prefix: ty.prefix, type: ty.name, name: row ? row.handle || row.hashtag : String(l.user_in ?? l.post_out), value: l.value || '' }; });
  const limited = isLimited(parsed);
  return { title: parsed.title, hashtag: current ? current.hashtag : limited ? '' : parsed.title ? await freeTag(q, intentTag(text, parsed.title).base) : '', limited: limited || undefined, problems: parsed.problems, refs, removes, editing: !!current,
    language: said.added ? { handle: said.added.handle, name: said.added.name } : undefined };
}

/* ---------- a post with a limit on it ---------- */
// The server names the types that limit who reads a post (limitWith, server.js). A post that carries any of them (a message,
// a private task, a report, what a connection brings in) is written as it reads, like every post: the server gives its
// words, and the values on its links, only to its author and to whoever its limits name. Its hashtag, unless its author
// chose one, is made at random, so its name, which anyone can look up, says nothing about it.
let limiter = null;
const limitWith = l => { limiter = l; };
const randomTag = () => 'S' + require('crypto').randomBytes(7).toString('hex');
const isLimited = parsed => !!limiter && parsed.refs.some(r => !r.creates && r.as && limiter.limits.includes(r.as.id));

// A reference only a person adds (Shervin, 9 December: a conversation is done when a person says so, never an AI). The
// server names the users that are such tags (guardWith): a post written through an API key that would gain a reference
// to one is refused, whatever its key may otherwise do. An AI app writes as its own user and changes no post but its own.
let guarded = null;
const guardWith = g => { guarded = g; };
// Who else changes a post, and what a change of it may not do (Shervin, 9 December: a task is changed by its creator and
// by the members it names with _@, and who a task is given to is changed only by the people it is given to). The server
// names both (editWith), and nothing here knows what a task is:
//   editors(run, me, post)                  true when this member may change the post though they did not write it
//   guard(run, { me, post, before, want })  throws a Say when this change may not be made: `before` the references the
//                                           post has, `want` the ones it would have
//   check(post, parsed)                     why the new words of this post are not taken, or '' (a skill the site works by: skills.js)
//   changed(post)                           said once a change of a post is kept
// `trusted` (given by the server's own code alone, never by a request) says the caller has settled both already.
//   own(run, { text, author })              the words of a note with nothing in them that names its writer as its admin (given.js)
//   within(refs, me, author, run)           the lines that keep a note written inside this one to the readers of this one (readers.js)
let editRules = { editors: null, guard: null, check: null, changed: null, own: null, within: null };
const editWith = r => { editRules = { ...editRules, ...r }; };

/* ---------- publishing: one post chain, one link chain for every reference ---------- */
// One post, written inside a transaction already open (run is its connection, the writer lock already taken), so a
// poll and its options go onto the ledger together or not at all. Names are read through the same
// connection, so a post written a moment before in this transaction is found when the next one references it.
// `as` (Shervin, 9 December; given by an import alone, never by a request): the user a new post is written in the name of,
// when that is not its writer: a message a guest sent, brought in by a connection. The post is theirs: it reads as their
// post. Every link of it is the writer's own chain, which is how the ledger still says who
// brought it in. An edit never changes whose a post is.
async function writeOne(run, { site, me, text, hashtag, edit, language, options, multi, as, trusted = false, form = false }) {
  text = clean(text);
  if (!text.trim()) throw new Say(Sx('SayWriteSomethingFirst', "Write something first"));
  if (text.length > 20000) throw new Say(Sx('SayThatIsTooLong20000CharactersAtMost0rbs', "That is too long: 20,000 characters at most"));
  const t = await types(run);
  const add = async (c, by) => Number((await run(`SELECT mench.append($1, $2, $3, p_user_in => $4, p_post_in => $5, p_post_out => $6, p_num => $7, p_value => $8, p_voids => $9) AS id`,
    [site.id, by || me.id, c.type, c.user_in ?? null, c.post_in ?? null, c.post_out ?? null, c.num ?? null, c.value ?? null, c.voids ?? null]))[0].id);
  // A poll (Shervin, 8 December): each option becomes a post of its own, and the question references @Poll, the ledger's
  // own @SingleChoice or @MultipleChoice, and each option on a line of its own, so it leads on to them in their order.
  // A vote is a Choose link, as an answer in a walk is.
  // The answers of a choice (Shervin, 13 December 2026, 1:32 pm): "Remove the poll functionality ... still have the poll
  // functionality, but in the form of single choice or multiple choice ... They can either reference an existing hashtag,
  // or they can type in something new, in which case it would create a hashtag." `options` are the answers typed under a
  // new post that references Single Choice or Multiple Choice: the #hashtag of a post the member can open is referenced
  // as it is; any other words become a post of their own, written with the question or not at all. The question then
  // references each on a line of its own, as a post that leads to them does. Nothing references @Poll any more.
  if (Array.isArray(options) && options.length) {
    if (edit) throw new Say(Sx('SayTheAnswersOfAChoiceAreSetWhenItIsPublishedEd3o0v', "The answers of a choice are set when it is published. Edit the words to change what it references"));
    const typed = options.map(o => String(o || '').replace(/[\r\n]+/g, ' ').trim()).filter(Boolean);
    if (typed.length > 20) throw new Say(Sx('SayAChoiceHasTwentyAnswersAtMost', "A choice has twenty answers at most"));
    const pre = await parse(run, text), stays = isLimited(pre) && editRules.within ? await editRules.within(pre.refs, me, Number(as) || me.id, run) : [];
    const [choice] = await run(`SELECT handle FROM mench.users WHERE id = $1`, [multi ? 7231 : 6684]);
    if (!choice) throw new Say(Sx('SayChoicesAreNotSetUpOnThisLedgerYet', "Choices are not set up on this ledger yet"));
    const lines = [], seen = new Set();
    // each new answer's hashtag starts with the question's first words, so answers do not take the hashtags of plain words
    const lead = String(pre.title || '').replace(/[^A-Za-z0-9 ]+/g, ' ').trim().split(/\s+/).filter(w => w.length > 2).slice(0, 3).join(' ');
    for (const t of typed) {
      const named = /^#([A-Za-z0-9]{1,55})$/.exec(t);
      if (named) {                                            // a post that exists, by its hashtag: referenced, never written again
        const [p] = await run(`SELECT p.hashtag FROM mench.posts p WHERE lower(p.hashtag) = lower($1) AND p.body IS NOT NULL`, [named[1]]);
        if (!p) throw new Say(Sx('SayIsNotANoteTypeWordsForANewAnswerOrTheHashtag6jm2', "#{} is not a note. Type words for a new answer, or the hashtag of a note that exists", named[1]));
        if (seen.has(p.hashtag.toLowerCase())) throw new Say(Sx('SayTwoOfTheOptionsSayTheSameThing', "Two of the options say the same thing"));
        seen.add(p.hashtag.toLowerCase()); lines.push('#' + p.hashtag); continue;
      }
      const o = clean(t).replace(/[@#]+/g, ' ').replace(/\s+/g, ' ').trim();
      if (!o) continue;
      if (o.length > 120) throw new Say(Sx('SayAnOptionIs120CharactersAtMost8oho', "An option is 120 characters at most"));
      if (seen.has('w:' + o.toLowerCase())) throw new Say(Sx('SayTwoOfTheOptionsSayTheSameThing', "Two of the options say the same thing"));
      seen.add('w:' + o.toLowerCase());
      if (stays.length) { lines.push('#' + (await writeOne(run, { site, me, text: [o, ...stays].join('\n'), language: DEFAULT_LANGUAGE })).hashtag); continue; }      // a choice of a note kept to some is read by whoever reads the note, and its hashtag says nothing
      const ot = await freeTag(run, baseTag((lead ? lead + ' ' : '') + o)); await add({ type: POST, value: '#' + ot + '\n' + o }); lines.push('#' + ot);
    }
    // the form itself is referenced once: by the words already, or here
    const has = new RegExp('(^|[^A-Za-z0-9_@])@' + choice.handle + '(?![A-Za-z0-9_])', 'i').test(text);
    // (a form the server writes itself, a request an administrator approves or declines with one press, keeps that press: it
    // still references @Poll, which is how the page knows to offer it; `form` is something no request from a page can set)
    let press = '';
    if (form) { const pollId = await born.idOf(run, 'Poll'), [poll] = pollId ? await run(`SELECT handle FROM mench.users WHERE id = $1`, [pollId]) : []; if (poll) press = '\n@' + poll.handle; }
    if (lines.length) text = text.replace(/\s+$/, '') + press + (has ? '' : '\n@' + choice.handle) + '\n' + lines.join('\n');
  }
  if (editRules.own && /_@/.test(text)) { const [p] = edit ? await run(`SELECT creator FROM mench.posts WHERE id = $1`, [edit]) : []; text = await editRules.own(run, { text, author: p ? Number(p.creator) : Number(as) || me.id }); }
  let parsed = await parse(run, text);
  const said = await spoken(run, text, parsed, language);                               // its language, referenced before it is written, when it is not English and names none
  if (said.added) { text = said.text; parsed = await parse(run, text); }
  if (parsed.refs.length > 500) throw new Say(Sx('SayThatHasTooManyReferences500AtMost2we8', "That has too many references: 500 at most"));
  let tag = String(hashtag || '').trim().replace(/^#/, '');
  if (tag && (!/^[A-Za-z0-9]{1,55}$/.test(tag) || !/[A-Za-z]/.test(tag))) throw new Say(Sx('SayAHashtagIsLettersAndDigitsOnlyWithAtLeastOne62po', "A hashtag is letters and digits only, with at least one letter, 55 at most"));

  {
    let current = null;
    if (edit) {
      [current] = await run(`SELECT id, version, hashtag, creator FROM mench.posts WHERE id = $1`, [edit]);
      if (!current) throw new Say(Sx('SayThatNoteNoLongerExists', "That note no longer exists"));
      if (Number(current.creator) !== me.id && !me.admin && !trusted && !(editRules.editors && await editRules.editors(run, me, current))) throw new Say(Sx('SayOnlyItsAuthorOrAnAdministratorCanChangeANote', "Only its author or an administrator can change a note"));
    }
    const limited = isLimited(parsed), author = current ? Number(current.creator) : Number(as) || me.id;
    if (!tag) tag = current ? current.hashtag : limited ? randomTag() : await freeTag(run, intentTag(text, parsed.title).base);      // named from its title, as the first press of Publish names it
    const holder = (await run(`SELECT id FROM mench.posts WHERE lower(hashtag) = lower($1)`, [tag]))[0];
    if (holder && (!current || Number(holder.id) !== Number(current.id))) throw taken(Sx('SayIsTakenChooseAnotherHashtag9lms', "#{} is taken. Choose another hashtag", tag));
    if ((!current || String(current.hashtag).toLowerCase() !== tag.toLowerCase()) && await appNamed(run, tag)) throw new Say(Sx('SayIsTheAddressOfAnAppChooseAnotherHashtag4fqb', "#{} is the address of an app. Choose another hashtag", tag));

    const made = new Map(), stays = limited && editRules.within && parsed.refs.some(r => r.creates) ? await editRules.within(parsed.refs, me, author, run) : [];      // a #hashtag nobody has yet becomes a new post of its own, read by whoever reads the one it is written in
    for (const r of parsed.refs) {
      if (!r.creates) continue;
      const key = r.name.toLowerCase(), words = r.name.replace(/([a-z0-9])([A-Z])/g, '$1 $2');
      if (key === tag.toLowerCase()) throw new Say(Sx('SayANoteCannotReferenceItself', "A note cannot reference itself"));
      if (!made.has(key)) made.set(key, { id: stays.length ? (await writeOne(run, { site, me, text: [words, ...stays].join('\n'), hashtag: r.name, language: DEFAULT_LANGUAGE })).id : await add({ type: POST, value: '#' + r.name + '\n' + words }), hashtag: r.name });
      r.node = made.get(key);
    }
    const plainBody = Mench.canonical(parsed, s => s.node.id);                        // every name replaced by its id
    const chain = await add({ type: POST, post_in: current ? Number(current.id) : null, voids: current ? Number(current.version) : null, value: '#' + tag + '\n' + plainBody }, current ? 0 : author);
    const post = current ? Number(current.id) : chain;

    // links: keep the ones that still stand, add the new ones, void the ones that left: a link whose words have not changed is kept as it is.
    const before = current ? await linksOf(run, post, t) : [], kept = new Set();
    if (current && editRules.check) { const why = editRules.check(post, parsed); if (why) throw new Say(why); }
    if (current && !trusted && editRules.guard) await editRules.guard(run, { me, post: current, before, want: parsed.refs.map(r => wantOf(r, post)) });
    let n = 0, written = 1 + made.size;
    // What an edit adds (Shervin, 13 December 2026, 11:36 pm: "make sure that everything works consistently whether in
    // creation or in editing, so that things get triggered as expected"): the users and posts the post did not reference
    // before. Whatever a new post sets off for what it references (an AI app or agent asked, a reply to an AI's post), an
    // edit sets off for these, and only these, so a reference already there is not asked twice.
    const had = current ? { users: new Set(before.filter(l => l.user_in).map(l => l.user_in)), posts: new Set(before.filter(l => l.post_out).map(l => l.post_out)) } : null;
    const added = { users: [], posts: [] };
    for (const r of parsed.refs) {
      const want = { ...wantOf(r, post), num: ++n };
      if (want.post_out === post) throw new Say(Sx('SayANoteCannotReferenceItself', "A note cannot reference itself"));
      const same = before.find(l => !kept.has(l.id) && keyOf(l) === keyOf(want));
      const write = async w => add(w);
      if (same) { kept.add(same.id); if (same.num !== n) { await write({ ...want, voids: same.id }); written++; } }
      else {
        if (guarded && me.viaKey && want.user_in && await guarded(want.user_in)) throw new Say(Sx('SayOnlyAPersonSignedInOnTheSiteAddsThatReferenc35px', "Only a person signed in on the site adds that reference: it cannot be added through an API key"));
        await write(want); written++;
        if (had && want.user_in && !had.users.has(Number(want.user_in)) && !added.users.includes(Number(want.user_in))) added.users.push(Number(want.user_in));
        if (had && want.post_out && !had.posts.has(Number(want.post_out)) && !added.posts.includes(Number(want.post_out))) added.posts.push(Number(want.post_out));
      }
    }
    for (const l of before) if (!kept.has(l.id)) { await add({ type: VOID, voids: l.id }); written++; }
    const holderOf = await run(`SELECT 1 FROM mench.posts WHERE lower(hashtag) = lower($1) AND id <> $2 LIMIT 1`, [tag, post]);
    if (holderOf.length) throw taken(Sx('SayIsTakenChooseAnotherHashtag9lms', "#{} is taken. Choose another hashtag", tag));
    return { id: post, hashtag: tag, chains: written, limited: limited || undefined, created: [...made.values()].map(m => m.hashtag), language: said.added ? { handle: said.added.handle, name: said.added.name } : undefined, added: current ? added : undefined };
  }
}
// A post, written in one transaction. (For a day, 8 December, several posts could be written here at once as a thread;
// Shervin retired that on 9 December: posts are joined by referencing each other with hashtags, as the protocol has it.)
async function publish(pool, q, { site, me, text, hashtag, edit, language, options, multi, trusted, form }) {
  const client = await pool.connect();
  const run = async (sql, args) => (await client.query(sql, args)).rows;
  try {
    await client.query('BEGIN');
    await client.query('SELECT pg_advisory_xact_lock(64167)');                       // the ledger's writer lock, taken first so the checks stay true
    const out = await writeOne(run, { site, me, text: clean(String(text || '')), hashtag, edit, language, options, multi, trusted: trusted === true, form: form === true });
    await client.query('COMMIT');
    if (edit && editRules.changed) editRules.changed(Number(edit));
    return out;
  } catch (e) {
    await client.query('ROLLBACK').catch(() => {});
    if (e.code === '23505') throw taken(Sx('SayThatHashtagIsTakenChooseAnother7yzm', "That hashtag is taken. Choose another"));
    throw e;
  } finally { client.release(); }
}

/* ---------- suggestions while typing @ or # ---------- */
async function suggest(q, sign, text, me, openSql, limits, skip = '') {      // skip: more SQL on the users offered (the server keeps the site's own texts out)
  const s = String(text || '').toLowerCase().replace(/[^a-z0-9._]/g, '').slice(0, 40);
  if (!s) return [];
  const like = s.replace(/[_]/g, '\\_');
  // an exact handle first, then handles that start with what was typed, the busiest authors ahead of the rest
  if (sign === '@') return (await q(`SELECT u.handle, u.name, u.cover FROM mench.users u WHERE (lower(u.handle) LIKE $1 OR lower(u.name) LIKE $2)${skip}
      ORDER BY (lower(u.handle) = $3) DESC, (lower(u.handle) LIKE $1) DESC, (SELECT count(*) FROM mench.posts p WHERE p.creator = u.id) DESC, length(u.handle), u.handle LIMIT 8`, [like + '%', '%' + like + '%', s]))
    .map(u => ({ sign: '@', name: u.handle, title: u.name || '', cover: u.cover || '' }));
  // posts: the best sixty by name first, then only the ones this reader may see (checking every match would be slow)
  const rows = await q(`SELECT p.hashtag, p.title FROM (
      SELECT p.id, p.creator, p.hashtag, ${TITLE('p.body')} AS title, (lower(p.hashtag) = $3) AS exact, (lower(p.hashtag) LIKE $1) AS starts
        FROM mench.posts p WHERE lower(p.hashtag) LIKE $1 OR ($6 AND lower(${TITLE('p.body')}) LIKE $2)
       ORDER BY exact DESC, starts DESC, length(p.hashtag), p.hashtag LIMIT 60) p
    WHERE (${openSql.replace('$L', '$4')} OR p.creator = $5)
    ORDER BY p.exact DESC, p.starts DESC, length(p.hashtag), p.hashtag LIMIT 8`, [like + '%', '%' + like + '%', s, limits, me ? me.id : 0, s.length >= 2]);
  const names = await lookup(q, rows.map(r => r.title));
  return rows.map(p => ({ sign: '#', name: p.hashtag, title: named(p.title || '', names).slice(0, 80) }));
}

module.exports = { KIND, POST, VOID, INCLUDE, Say, REF, TITLE, TITLE_PLAIN, TITLE_INDEXED, LANGUAGES, intentTag, titleTag, freeTag, clean, lookup, named, types, parse, preview, publish, writeOne, appNamed, suggest, languages, limitWith, guardWith, editWith, isLimited: parsed => isLimited(parsed) };
